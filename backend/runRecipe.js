// backend/runRecipe.js 
// Written by Jackson Rawes, 2026-03-09

// Takes a recipe (array of module name strings) and a record.
// Loads each module from modules/ folder, launches a Chrome browser,
// and runs each module function in sequence on the same page.

const path = require('path') // Node's built in path module for handling file paths 

/*
We already have playwright installed in backend/node_modules, so we can just require it here and use it in our modules without having to install it separately for each module.

We're running Chromium cause its the most popular browser and has the best support for automation, 
but Playwright also supports Firefox and WebKit if you want to switch it up since you're so "Quirky"

We want to run a fresh browser for each flow so we use {channels: 'chromium'} when we launch the browser, 
this way we don't have to worry about cookies or local storage from previous runs interfering with our current run.
PS. This one is for Hiten since he really likes to clear caches :)
*/
const { chromium } = require('playwright') // Playwright for browser automation

require('dotenv/config') // for .env credentials (EMAIL, PASSWORD, etc.)...remember .env is in .gitignore so it won't be pushed to GitHub, but you need to create it yourself with the right credentials for the scripts to work!

//Woah, theres no send method defined here!
//Very observant HCMS coop! Go ahaead and clear your cache and refresh the page
//You can find the send function in server.js, its just a function that sends events to the frontend using Server-Sent Events (SSE). 
//We use SSE to send live updates to the frontend about the progress of our scripts, 
//so we can display them in the terminal in real time.

//runRecipe doesn't care about what the send function actually does, it just calls it to send updates to the frontend.
//server.js passes its own send() in as the third argument (sendUpdate), so all the messages from inside here
//flow right back up through the SSE connection to the browser terminal panel.

// BUG FIX: the entire function body was at module scope (loose code outside any function).
// That means recipe, record, and sendUpdate were undefined when the file was first require()'d,
// and `await` was being used outside an async function which is a syntax error in older Node versions.
// Everything below is now correctly wrapped inside `async function runRecipe(...)`.
async function runRecipe(recipe, record, sendUpdate, EMAIL, PASSWORD) {

    sendUpdate(`Loading ${recipe.length} modules: [${recipe.join(', ')}]`) //Send an event to the frontend to update the terminal

    const moduleFunctions = recipe.map(moduleName => {
        const modulePath = path.join(__dirname, 'modules', `${moduleName}.js`) //Construct the path to the module file
        try {
            return {name: moduleName, fn: require(modulePath)} //Dynamically require the module and get the function
        } catch (error) {
            throw new Error(`Error loading module ${moduleName} from ${modulePath}: ${error.message}`)} //If there's an error...well then throw an error...duh
        })

    sendUpdate(`All modules loaded. Launching browser...`) //Confirmation message

    //Headless means don't pull up a visual browser window...abstraction is great :)
    //Change true > false if you want to see the browser in action (not recommended for production since it uses more resources, but feel free to mess around :) )
    //const executablePath = chromePaths.find(p => fs.existsSync(p))
    const browser = await chromium.launch({ headless: false })
    const page = await browser.newPage()
    page.setDefaultTimeout(180000)

    //Now we'll use try/finally to make sure we close the browser even if there's an error in one of the modules.
    try{
        let lastResult = null //This will hold the result of the last module, which we can pass to the next module in the recipe if needed (some modules might need info from previous modules, like an application number or something)
        for (const {name, fn} of moduleFunctions) {
            sendUpdate(`Running module: ${name}...`) //Send an event to the frontend to update the terminal
            lastResult = await fn(page, record, EMAIL, PASSWORD, lastResult) //Run the module function, passing in the page, record, aswell as the Email (if needed), Password (if needed), and lastResult (if needed),
            sendUpdate(`Module ${name} completed.`) //Confirmation message
        }
        return lastResult //Return the last result (e.g. application number from grabAppNumber.js) back up to server.js
    }finally{
        await browser.close() //Close the browser when we're done (or if there's an error)
        sendUpdate(`Browser closed. Flow complete.`) //Final confirmation message
    }

}

// BUG FIX: module.exports was inside the try/finally block, meaning it only ran if the browser
// was already open. If module loading failed before we even got to chromium.launch(), exports
// would never be set and server.js would get `undefined` back from require('./runRecipe').
module.exports = {runRecipe}
