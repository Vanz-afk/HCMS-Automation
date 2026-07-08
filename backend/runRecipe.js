// backend/runRecipe.js
// Loads a recipe (array of module name strings) and runs each module in sequence
// on a shared Playwright page. sendUpdate streams progress back to server.js via SSE.
//
// Module signature: async (page, record, contacts, lastResult, sendUpdate) => any
// lastResult is the return value of the previous module (null for the first).

const path = require('path')
const { chromium } = require('playwright')

async function runRecipe(recipe, record, contacts, sendUpdate, sharedBrowser = null) {
    sendUpdate(`Loading ${recipe.length} modules: [${recipe.join(', ')}]`)

    const moduleFunctions = recipe.map(moduleName => {
        const modulePath = path.join(__dirname, 'modules', `${moduleName}.js`)
        try {
            return { name: moduleName, fn: require(modulePath) }
        } catch (error) {
            throw new Error(`Failed to load module "${moduleName}": ${error.message}`)
        }
    })

    // Use the shared browser passed from server.js so the SSO session carries across tabs.
    // If called standalone (no shared browser), launch a fresh one.
    const ownBrowser = sharedBrowser === null
    const browser = ownBrowser ? await chromium.launch({ headless: false }) : sharedBrowser

    sendUpdate(ownBrowser
        ? 'All modules loaded. Launching browser...'
        : 'All modules loaded. Opening new tab in shared browser...')

    const page = await browser.newPage()
    page.setDefaultTimeout(180000)

    try {
        let lastResult = null
        for (const { name, fn } of moduleFunctions) {
            sendUpdate(`Running module: ${name}...`)
            lastResult = await fn(page, record, contacts, lastResult, sendUpdate)
            sendUpdate(`Module ${name} completed.`)
        }
        return lastResult
    } finally {
        await page.close()
        if (ownBrowser) {
            await browser.close()
            sendUpdate('Browser closed. Flow complete.')
        } else {
            sendUpdate('Tab closed. Flow complete.')
        }
    }
}

module.exports = { runRecipe }
