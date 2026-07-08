// backend/modules/publicLoadSite.js
// Navigates to the public HCMS site, logs in, and handles MFA if required.
// Automation pauses at MFA and resumes once the user submits their code via
// the frontend modal → POST /api/submit-code → automationState.submitCode().

const automationState = require('../Automationstate')

module.exports = async function publicLoadSite(page, record, contacts, _lastResult, sendUpdate) {
  const email    = contacts.test.email
  const password = contacts.test.password

  // ── 1. Navigate ────────────────────────────────────────────────────────
  sendUpdate('Navigating to public HCMS site...')
  automationState.setStatus('RUNNING', 'Loading public site')

  await page.goto('https://stage.ld.hcms.mto.gov.on.ca/')
  await page.waitForLoadState('networkidle')

  await page.getByText('Login / Register').click()
  await page.waitForLoadState('networkidle')

  // ── 2. Fill credentials ─────────────────────────────────────────────────
  sendUpdate('Entering login credentials...')

  await page.getByRole('textbox', { name: 'Email' }).fill(email)
  await page.getByRole('textbox', { name: 'Password' }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  // ── 3. Trigger email MFA ────────────────────────────────────────────────
  sendUpdate('Login submitted — requesting email verification code...')
  await page.getByRole('button', { name: 'Send me an email' }).click()

  // ── 4. Check if MFA input appears ──────────────────────────────────────
  // Selector found → MFA is required, collect the code.
  // Selector times out → session already authenticated, continue.
  let mfaRequired = false
  try {
    await page.waitForSelector(
      '#idTxtBx_SAOTCC_OTC, input[name="otc"], input[name="verificationCode"]',
      { timeout: 20000 }
    )
    mfaRequired = true
  } catch {
    sendUpdate('No MFA prompt detected — session already authenticated.')
  }

  // ── 5. Pause and wait for user code ─────────────────────────────────────
  if (mfaRequired) {
    automationState.setStatus('WAITING_FOR_CODE', 'Email verification code required')

    // This sentinel is detected by the frontend SSE reader, which shows the MFA modal.
    sendUpdate('WAITING_FOR_CODE')
    sendUpdate('Automation paused — enter the verification code sent to your email.')

    let code
    try {
      code = await automationState.waitForCode()
    } catch (err) {
      automationState.setStatus('ERROR', err.message)
      throw err
    }

    automationState.setStatus('RUNNING', 'Code received, resuming...')
    sendUpdate('Verification code received — resuming automation...')

    // ── 6. Enter code and continue ───────────────────────────────────────
    await page.getByRole('textbox', { name: 'Enter Code' }).fill(code)
    await page.getByRole('button', { name: 'Verify' }).click()
    await page.waitForLoadState('networkidle')

    await page.getByRole('button', { name: 'Require a code each time' }).click()
    await page.waitForLoadState('networkidle')

    sendUpdate('Authentication complete.')
  }
}