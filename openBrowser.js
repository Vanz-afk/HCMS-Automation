const { chromium } = require('playwright');

(async () => {
// wait a few seconds for dev server
await new Promise(r => setTimeout(r, 5000));

const browser = await chromium.launch({
headless: false
});

const page = await browser.newPage();
await page.goto("http://localhost:5173");

// keep process alive until browser closes
await page.waitForEvent('close').catch(()=>{});
})();
