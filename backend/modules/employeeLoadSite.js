// backend/modules/employeeLoadSite.js
// Loads the employee-side HCMS portal, signs in if needed, and navigates to
// the permit application entry flow. First module in every Employee-Side recipe.

module.exports = async function employeeLoadSite(page, record, contacts) {
  const { email, password } = contacts.test

  //await page.goto('https://intra.stage.ld.hcms.mto.gov.on.ca/')
  await page.goto('https://intra.stage.hcms.mto.gov.on.ca/')
  await page.waitForLoadState('networkidle')

  // Sign in only if the session has expired (Record New Entry not visible)
  if (!await page.getByText('Record New Entry').isVisible({ timeout: 30000 })) {
    await page.locator('#i0116').fill(email)
    await page.getByRole('button', { name: 'Next' }).click()
    await page.locator('#i0118').fill(password)
    await page.getByRole('button', { name: 'Sign in' }).click()
  }

  await page.getByText('Record New Entry').click()
  await page.getByText('Enter Permit Application').click()
  await page.getByText('Continue to apply for the permit ').click()

  // Fill today's date into the project information fields
  const today = new Date().toLocaleDateString('en-CA')
  await page.locator('#CoverPage_DateReceived').fill(today)
  await page.locator('#CoverPage_DateAcknowledged').fill(today)
}

