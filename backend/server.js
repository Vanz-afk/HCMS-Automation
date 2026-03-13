// Written by Jackson Rawes, 2026-02-20

//=================================================================
//server.js — The backend HTTP server
//All this does is sit and wait for requests from react
//Keep in mind vite is running on port 5173 and the backend runs on 3001. Browsers block cross-port requests (CORS)
//"So how do we fix this Jackson"...I'm getting there, jeeze relax
//We use a proxy in vite.config.js to forward requests from 5173 to 3001, so we can make requests to the backend without CORS issues
//This is only for development, in production you would have a different setup (like nginx or something)...But since this is running locally (and I'm lazy) we really don't care! 
//=================================================================

const http = require('http') //Node's built in HTTP module, no need to install anything extra
const fs = require('fs') //File system module
const path = require('path') //Path module for file operations
const recipeTree = require('./tree.json'); //Load the recipe tree
const { lookupRecipe } = require('./lookupRecipe') //Function to look up the recipe for a given record
const { runRecipe } = require('./runRecipe') //Function to run a given recipe with a given record

// Load environment variables
const EMAIL = process.env.TEST_EMAIL;
const PASSWORD = process.env.TEST_PASSWORD;

//===================================================================
/*
Lecture time!

What actually is a server? Well its exactly what it sounds like...a program that serves requests. 
In this case, we are creating a simple HTTP server using Node's built in http module. This server 
will listen for incoming HTTP requests and respond to them.

In our case, our server (let's call him Jerry) will take a function that runs on every incoming request

Below is some pretty scary syntax, but don't worry about it too much. The important part is that we have a function that takes in a request (req) and a response (res) object.
The => is just a fancy way of writing a function in JavaScript, and the (req, res) are the parameters that the function takes in.
*/
//===================================================================

const server = http.createServer((req, res) => {

  //===================================================================
  //I'm back! Miss me?
  //I also have to explain CORS to you. Even though this project is all locally hosted (your computer is both the client and the server),
  //The browser still sees port 5173 (Vite) and port 3001 (our server) as different origins, and by default, browsers block requests from one origin to another for security reasons. 
  //This is called CORS (Cross-Origin Resource Sharing). We're going to bypass this by explicitly allowing requests from our frontend to our backend using a proxy in vite.config.js. 
  //This way, when we make a request to our backend from the frontend, it will be forwarded to the correct port without any CORS issues.
  //===================================================================

  res.setHeader('Access-Control-Allow-Origin', '*') //Allow requests from any origin (not recommended for production, but again this is locally hosted so security is a "mute point")
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE') //Allow these HTTP methods
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type') //Allow these headers (Content-Type allows us to send JSON data in the body of our requests)

  //The browser still doesn't completely trust us, our frontend is posting to our backend (HA!) on different ports
  //Before sending real POST, the browser sends a "preflight request"
  //It's basically asking "If I were to send a POST with JSON and custom headers...would that be allowed"
  //We politely respond with "OK" (200)
  if (req.method === 'OPTIONS') {
    res.writeHead(200) //"Relax browser"
    res.end()
    return
  }

  //===================================================================
  // CHECK IF APPLICATION CONTACT EXISTS
  //===================================================================
  if (req.method === 'GET' && req.url === '/api/check-application-contact') {
    try {
      const envPath = path.join(__dirname, '.env')
      
      if (!fs.existsSync(envPath)) {
        res.writeHead(404)
        res.end('Application contact not configured')
        return
      }

      const envContent = fs.readFileSync(envPath, 'utf8')
      const hasTestEmail = envContent.includes('TEST_EMAIL=') && envContent.split('TEST_EMAIL=')[1].split('\n')[0].trim()
      const hasTestPassword = envContent.includes('TEST_PASSWORD=') && envContent.split('TEST_PASSWORD=')[1].split('\n')[0].trim()
      const hasTestFirstName = envContent.includes('TEST_FIRST_NAME=') && envContent.split('TEST_FIRST_NAME=')[1].split('\n')[0].trim()
      const hasTestLastName = envContent.includes('TEST_LAST_NAME=') && envContent.split('TEST_LAST_NAME=')[1].split('\n')[0].trim()

      if (hasTestEmail && hasTestPassword && hasTestFirstName && hasTestLastName) {
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ exists: true }))
      } else {
        res.writeHead(404)
        res.end('Application contact not configured')
      }
    } catch(err) {
      res.writeHead(500)
      res.end(`Error checking application contact: ${err.message}`)
    }
    return
  }

  //===================================================================
  // SAVE APPLICATION CONTACT
  //===================================================================
  if (req.method === 'POST' && req.url === '/api/save-application-contact') {
    let body = []
    req.on('data', chunk => body.push(chunk))

    req.on('end', () => {
      let contactData
      try {
        contactData = JSON.parse(Buffer.concat(body).toString())
      } catch(err) {
        res.writeHead(400)
        res.end('Invalid JSON')
        return
      }

      const { firstName, lastName, email, password } = contactData

      if (!firstName || !lastName || !email || !password) {
        res.writeHead(400)
        res.end('Missing required fields: firstName, lastName, email, password')
        return
      }

      try {
        const envPath = path.join(__dirname, '.env')
        
        let envContent = ''
        if (fs.existsSync(envPath)) {
          envContent = fs.readFileSync(envPath, 'utf8')
        }

        const lines = envContent.split('\n')
        const updatedLines = lines.filter(line => {
          const key = line.split('=')[0]
          return !key.startsWith('TEST_FIRST_NAME') &&
                 !key.startsWith('TEST_LAST_NAME') &&
                 !key.startsWith('TEST_EMAIL') &&
                 !key.startsWith('TEST_PASSWORD')
        })

        updatedLines.push(`TEST_FIRST_NAME=${firstName}`)
        updatedLines.push(`TEST_LAST_NAME=${lastName}`)
        updatedLines.push(`TEST_EMAIL=${email}`)
        updatedLines.push(`TEST_PASSWORD=${password}`)

        fs.writeFileSync(envPath, updatedLines.join('\n'), 'utf8')

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: true, message: 'Application contact saved successfully.' }))
      } catch(err) {
        res.writeHead(500)
        res.end(`Error updating .env file: ${err.message}`)
      }
    })

    return
  }

  //===================================================================
  //GOD DOES THIS GUY EVER SHUT UP?
  //Nope :)
  //Anyway, we don't want to deal with POSTing to the server then later GETing events back 
  //(Remember the server is going to send live updates to the frontend using Server-Sent Events, so we don't need to store events in memory or a database or anything like that)
  //The beauty of HTTP is that it doesn't force you to respond in one simple blob (file), you can write more later, then finish!
  //===================================================================

  if (req.method === 'POST' && req.url === '/api/save-contact') {
    let body = []
    req.on('data', chunk => body.push(chunk))

    req.on('end', () => {
      let contactData
      try {
        contactData = JSON.parse(Buffer.concat(body).toString())
      } catch(err) {
        res.writeHead(400)
        res.end('Invalid JSON')
        return
      }

      const { role, firstName, lastName, email } = contactData

      if (!role || !firstName || !lastName || !email) {
        res.writeHead(400)
        res.end('Missing required fields: role, firstName, lastName, email')
        return
      }

      try {
        const envPath = path.join(__dirname, '.env')
        
        let envContent = ''
        if (fs.existsSync(envPath)) {
          envContent = fs.readFileSync(envPath, 'utf8')
        }

        const rolePrefix = role === 'RPO' ? 'RPO' : role === 'Tenant' ? 'TENANT' : 'AGENT'
        
        const lines = envContent.split('\n')
        const updatedLines = lines.filter(line => {
          const key = line.split('=')[0]
          return !key.startsWith(`${rolePrefix}_FIRST_NAME`) &&
                 !key.startsWith(`${rolePrefix}_LAST_NAME`) &&
                 !key.startsWith(`${rolePrefix}_EMAIL`)
        })

        updatedLines.push(`${rolePrefix}_FIRST_NAME=${firstName}`)
        updatedLines.push(`${rolePrefix}_LAST_NAME=${lastName}`)
        updatedLines.push(`${rolePrefix}_EMAIL=${email}`)

        fs.writeFileSync(envPath, updatedLines.join('\n'), 'utf8')

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: true, message: `Contact information for ${role} saved successfully.` }))
      } catch(err) {
        res.writeHead(500)
        res.end(`Error updating .env file: ${err.message}`)
      }
    })

    return
  }

  if (req.method === 'POST' && req.url === '/api/process') {

    let body = []
    req.on('data', chunk => body.push(chunk)) //fancy way of just doing a lambda expression


    req.on('end', () => {

      let records //our data 
      try {
        records = JSON.parse(Buffer.concat(body).toString()) //BUG FIX: was ArrayBuffer.concat — that doesn't exist in Node. Buffer.concat() is the correct way to join chunks.
      } catch(err) {
        res.writeHead(400)
        res.end('Invalid JSON')
        return
      }

      //for debugging later
      console.log('\n========== NEW SUBMISSION ==========')
      console.log(JSON.stringify(records, null, 2))
      console.log('=====================================\n')

      //Normally a POST request would just close here, instead we set SSE headers and keep the connection open to send live updates to the frontend
      //"Wait what's SSE" I hear you cry...all it does is keep the connection open and allows us to send updates to the frontend whenever we want by writing to the response object (res.write)
      //This is how our live updates will occur!

      res.writeHead(200, {
        'Content-Type': 'text/event-stream', //Tell the client this is an SSE stream
        'Cache-Control': 'no-cache', //Don't cache this response
        'Connection': 'keep-alive' //Keep the connection open
      })

      //HELPFUL NOTE!
      //When writing an SSE message to the frontend, format is:
      //data: message\n\n
      //That \n\n is super important as it's what "fires off" the message

      const send = (msg) => res.write(`data: ${msg}\n\n`) //wow who knew bash syntax would come in handy in JavaScript! This is a template literal that allows us to easily format our SSE messages
      const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms)) //Helper function to sleep for a certain amount of milliseconds (this will be replaced with playwright calls later)

      //===================================================================
      //PROCESSING
      //All of our actions are going to be wrapped in a cute little async function so we can use await
      //Eventually, Playwright logic will go in here, for now, I'm simulating work by sleeping
      //===================================================================
      ;(async () => { //This is some gross syntax. It's saying: "im creating an async function and calling it immediately, and the semicolon at the beginning is just to prevent any weird issues with JavaScript's automatic semicolon insertion"
        
        send(`Starting - ${records.length} record(s) to process`)
        await sleep(400)

        for (let i = 0; i < records.length; i++) {
          const record = records[i]

          send(`Processing record ${i + 1} of ${records.length}: ${record.Type} - ${record.SubType}`)
          
          //STEP 1: Walk the tree and find the recipe for this record
          const localRecipe = lookupRecipe(record)
          if (!localRecipe) { //safeguard in case we can't find a recipe for this record, we don't want to just crash and burn, we'll just skip it and move on to the next one
            send(`No recipe found for record ${i + 1}, skipping...`)
            continue //go next if we can't find it
          }

          //STEP 2: Run the recipe for however many times specified in record.Amount
          for(let j=0; j < record.Amount; j++) {
            try{
              // BUG FIX: was missing `await` — runRecipe is an async function that launches a browser
              // and runs Playwright automation. Without await, Node fires it off and immediately moves
              // to the next iteration of the loop, running all files simultaneously instead of one
              // at a time. The catch block also never worked because you can't catch a rejected
              // Promise without awaiting it first.
              await runRecipe(localRecipe, record, send, EMAIL, PASSWORD)
            }
            catch(err) {
              send(`Error processing record ${i + 1}, file ${j + 1}: ${err.message}`)
              continue //If there's an error in the recipe, skip to the next one (we don't want one error to crash the whole server)
            }
          }

        }

        send('All records processed!')
        //TODO: Compile a list of files that DO NOT have a status set, send those file numbers to the frontend so they can be downloaded in a nice zip file or something

        send('DONE') // "DONE" is the magic word — the frontend watches for this exact string and closes the stream when it sees it
        res.end() //End the response (close the SSE connection)

      })()

    }) // <-- closes req.on('end', () => {

    return
  }

  res.writeHead(404)
  res.end('Not found')

}) // <-- closes http.createServer((req, res) => {

const PORT = 3001
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
  console.log('Waiting for submissions...')

})
