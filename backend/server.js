// backend/server.js
// HTTP server (port 3001). Handles contact management, automation queue processing,
// and MFA code relay. The frontend at port 5173 reaches this via the Vite proxy.

const http = require('http')
const fs   = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const { lookupRecipe } = require('./lookupRecipe')
const { runRecipe }    = require('./runRecipe')
const { readContacts, getContactStatus, saveContact } = require('./contactManager')
const automationState  = require('./Automationstate')

// ── Helpers ──────────────────────────────────────────────────────────────────

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', chunk => chunks.push(chunk))
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString()))
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
    req.on('error', reject)
  })
}

// ── Server ───────────────────────────────────────────────────────────────────

const server = http.createServer(async (req, res) => {
  // CORS — all requests are local-only, but the browser enforces origins across ports
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    res.writeHead(200)
    res.end()
    return
  }

  // ── GET /api/contact-status ────────────────────────────────────────────────
  if (req.method === 'GET' && req.url === '/api/contact-status') {
    try {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(getContactStatus()))
    } catch (err) {
      res.writeHead(500)
      res.end(`Error getting contact status: ${err.message}`)
    }
    return
  }

  // ── GET /api/contacts ──────────────────────────────────────────────────────
  if (req.method === 'GET' && req.url === '/api/contacts') {
    try {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(readContacts()))
    } catch (err) {
      res.writeHead(500)
      res.end(`Error getting contacts: ${err.message}`)
    }
    return
  }

  // ── POST /api/contacts/:type ───────────────────────────────────────────────
  if (req.method === 'POST' && req.url.startsWith('/api/contacts/')) {
    const contactType = req.url.replace('/api/contacts/', '')
    let body
    try {
      body = await readBody(req)
    } catch {
      res.writeHead(400); res.end('Invalid JSON'); return
    }
    try {
      const saved = saveContact(contactType, body)
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ success: true, data: saved }))
    } catch (err) {
      res.writeHead(400); res.end(err.message)
    }
    return
  }

  // ── GET /api/automation-status ────────────────────────────────────────────
  if (req.method === 'GET' && req.url === '/api/automation-status') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(automationState.getStatus()))
    return
  }

  // ── POST /api/submit-code ─────────────────────────────────────────────────
  if (req.method === 'POST' && req.url === '/api/submit-code') {
    let body
    try {
      body = await readBody(req)
    } catch {
      res.writeHead(400); res.end('Invalid JSON'); return
    }

    const { code } = body
    if (!code || typeof code !== 'string' || !code.trim()) {
      res.writeHead(400); res.end('Missing or empty "code" field'); return
    }

    const accepted = automationState.submitCode(code.trim())
    if (!accepted) {
      res.writeHead(409); res.end('No pending MFA request — automation is not waiting for a code')
      return
    }

    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ success: true, message: 'Code accepted, automation resuming.' }))
    return
  }

  // ── POST /api/process ─────────────────────────────────────────────────────
  // Main endpoint: receives the queue as JSON, runs each record through the recipe
  // tree, and streams live status updates back via SSE.
  if (req.method === 'POST' && req.url === '/api/process') {
    let records
    try {
      records = await readBody(req)
    } catch {
      res.writeHead(400); res.end('Invalid JSON'); return
    }

    console.log('\n========== NEW SUBMISSION ==========')
    console.log(JSON.stringify(records, null, 2))
    console.log('=====================================\n')

    // SSE — keep connection open and stream updates
    res.writeHead(200, {
      'Content-Type':  'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection':    'keep-alive'
    })

    const send  = (msg) => res.write(`data: ${msg}\n\n`)
    const sleep = (ms)  => new Promise(resolve => setTimeout(resolve, ms))

    automationState.reset()
    automationState.setStatus('RUNNING', 'Processing queue')

    ;(async () => {
      send(`Starting — ${records.length} record(s) to process`)
      await sleep(400)

      const contacts     = readContacts()
      const createdFiles = []

      // One shared browser for the entire queue so the SSO session (and MFA cookie)
      // carries across all tabs — the user only needs to approve MFA once per batch.
      send('Launching shared browser for this batch...')
      const sharedBrowser = await chromium.launch({ headless: false })
      send('Shared browser ready. Starting queue...')

      try {
        for (let i = 0; i < records.length; i++) {
          const record = records[i]
          send(`Processing record ${i + 1} of ${records.length}: ${record.Type} — ${record.SubType}`)

          const localRecipe = lookupRecipe(record)
          if (!localRecipe) {
            send(`No recipe found for record ${i + 1}, skipping...`)
            continue
          }

          for (let j = 0; j < record.Amount; j++) {
            try {
              const appNumber = await runRecipe(localRecipe, record, contacts, send, sharedBrowser)
              if (appNumber) {
                createdFiles.push({
                  applicationNumber: appNumber,
                  Site:    record.Site,
                  Type:    record.Type,
                  SubType: record.SubType,
                  Status:  record.Status
                })
                send(`Created file: ${appNumber}`)
              }
            } catch (err) {
              send(`Error on record ${i + 1}, file ${j + 1}: ${err.message}`)
            }
          }
        }
      } finally {
        await sharedBrowser.close()
        send('Shared browser closed.')
      }

      // Sort and write report
      createdFiles.sort((a, b) => a.applicationNumber.localeCompare(b.applicationNumber))

      const textOutput = createdFiles.map(file =>
        `Application Number: ${file.applicationNumber}\n` +
        `Site:    ${file.Site}\n` +
        `Type:    ${file.Type}\n` +
        `SubType: ${file.SubType}\n` +
        `Status:  ${file.Status}\n` +
        `-------------------------------------`
      ).join('\n\n')

      const logsDir  = path.join(__dirname, 'logs')
      const outputPath = path.join(logsDir, `created_files_${Date.now()}.txt`)
      fs.mkdirSync(logsDir, { recursive: true })
      fs.writeFileSync(outputPath, textOutput, 'utf8')
      send(`Summary report saved: ${outputPath}`)

      automationState.setStatus('COMPLETED')
      send('All records processed!')
      send('DONE')
      res.end()
    })()
    return
  }

  res.writeHead(404)
  res.end('Not found')
})

const PORT = 3001
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
  console.log('Waiting for submissions...')
})
