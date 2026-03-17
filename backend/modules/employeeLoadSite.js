// backend/modules/employeeLoadSite.js
// Written by Xander Dutfield / extracted from createSignPermit.spec.ts

// Load the employee-side page to start the permit applications

// SHARED MODULE: this is the first module in every Employee-Side recipe

module.exports = async function employeeLoadSite(page, record, contacts) {
  // var first_name = contacts["test"]["firstName"];
  // var last_name = contacts["test"]["lastName"];
  var email = contacts["test"]["email"];
  var password = contacts["test"]["password"];

  // Load page
  await page.goto('https://intra.stage.hcms.mto.gov.on.ca/');
  // Wait for it to finish
  await page.waitForLoadState('networkidle');

  // Check if we need to be signed in
  if (await page.getByText('Record New Entry').isVisible({timeout: 30000})) {
    // For whatever reason,
    // ;
    // broke, so instead ive just included a filler line:
    page.getByText('Record New Entry');
  } else {
    // Log in with microsoft
    await page.locator('#i0116').fill(email); // What are the odds this gets nuked later
    await page.getByRole('button', { name: 'Next' }).click();
    await page.locator('#i0118').fill(password);  
    await page.getByRole('button', { name: 'Sign in' }).click();
  };

  // Page is properly loaded, do the rest
  await page.getByText('Record New Entry').click();
  await page.getByText('Enter Permit Application').click();
  await page.getByText('Continue to apply for the permit ').click();

/*
                                                                            ###PROJECT INFORMATION PAGE###
*/

  //Grab today's date and fill in the date fields
  const today = new Date().toLocaleDateString('en-CA');
  await page.locator('#CoverPage_DateReceived').fill(today);
  await page.locator('#CoverPage_DateAcknowledged').fill(today);
}

