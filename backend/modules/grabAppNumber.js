// backend/modules/grabAppNumber.js
// Written by Jackson Rawes / extracted from createSignPermit.spec.ts

// After the application is submitted, the system redirects to a Details
// page that shows the assigned application number. This module waits for
// that number to appear and returns it so server.js can log it.

// SHARED MODULE: this is the last module in every recipe.

module.exports = async function grabAppNumber(page, record) {

  // Wait for the application number element to appear on the Details page.
  // 60 second timeout because the system can be slow after submission.
  const appNumberLocator = page.locator('dt:has-text("Application number") + dd')
  await appNumberLocator.waitFor({ timeout: 60000 })

  // Grab the application number
  const appNumber = (await appNumberLocator.textContent())?.trim()

  console.log('Application number created:', appNumber)

  // Returning the value lets runRecipe.js pass it back to server.js,
  // which sends it to the frontend terminal as the final confirmation message
  return appNumber

}
