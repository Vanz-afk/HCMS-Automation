// backend/automationState.js
// Singleton state manager for public-side automation with MFA pause/resume.
//
// Usage pattern:
//   1. publicLoadSite detects MFA page → calls setStatus + waitForCode()
//   2. SSE stream notifies frontend with "WAITING_FOR_CODE"
//   3. User submits code via POST /api/submit-code
//   4. Server calls automationState.submitCode(code) → resolves the Promise
//   5. publicLoadSite receives the code and continues

const state = {
  status: 'IDLE', // IDLE | RUNNING | WAITING_FOR_CODE | COMPLETED | ERROR
  message: '',
  _mfaResolver: null,
  _mfaRejecter: null,
  _mfaTimeout: null
}

const MFA_TIMEOUT_MS = 5 * 60 * 1000 // 5 minutes

module.exports = {

  getStatus() {
    return { status: state.status, message: state.message }
  },

  setStatus(status, message = '') {
    state.status = status
    state.message = message
  },

  /**
   * Returns a Promise that resolves when submitCode() is called.
   * Rejects after MFA_TIMEOUT_MS if no code is submitted.
   * Call this to pause automation and wait for the user's MFA input.
   */
  waitForCode() {
    return new Promise((resolve, reject) => {
      state._mfaResolver = resolve
      state._mfaRejecter = reject

      state._mfaTimeout = setTimeout(() => {
        state._mfaResolver = null
        state._mfaRejecter = null
        state._mfaTimeout = null
        reject(new Error('MFA code entry timed out after 5 minutes'))
      }, MFA_TIMEOUT_MS)
    })
  },

  /**
   * Called by /api/submit-code to hand the user's code back to automation.
   * Returns true if there was a pending request, false otherwise.
   */
  submitCode(code) {
    if (!state._mfaResolver) return false

    clearTimeout(state._mfaTimeout)
    const resolve = state._mfaResolver

    state._mfaResolver = null
    state._mfaRejecter = null
    state._mfaTimeout = null

    resolve(code)
    return true
  },

  isWaitingForCode() {
    return state._mfaResolver !== null
  },

  reset() {
    if (state._mfaTimeout) clearTimeout(state._mfaTimeout)
    if (state._mfaRejecter) state._mfaRejecter(new Error('Automation reset'))
    state.status = 'IDLE'
    state.message = ''
    state._mfaResolver = null
    state._mfaRejecter = null
    state._mfaTimeout = null
  }
}