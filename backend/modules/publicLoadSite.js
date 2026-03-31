// Offshoot of createEncroachmentSignPermit.spec.ts
// Xander 2026-03-31

/*
                                                                            ###ADDITIONAL REQUIREMENTS###
*/
// Python 3.13 installed
// open cmd, and enter the following:
// pip install pywin32
// publicPortal2fa.py is in the tests folder (should be next to this spec.ts)

// When running the test using Playwright, add --workers=1 to the end


const { spawn } = require("child_process"); // Use require for standard JS
const path = require("path");

function runPython() {
  return new Promise((resolve, reject) => {
    // 1. Remove "python" from the command. Run the .exe directly.
    // 2. Use path.resolve to ensure the path is correct regardless of where you run the script.
    const exePath = path.resolve(__dirname, "publicPortal2fa.exe");
    
    const child = spawn(exePath, ["100"]);

    let output = "";
    let errorOutput = "";

    child.stdout.on("data", (data) => {
      output += data.toString();
    });

    child.stderr.on("data", (data) => {
      errorOutput += data.toString();
    });

    // Handle system errors (like file not found)
    child.on("error", (err) => {
      reject(new Error(`Failed to start: ${err.message}`));
    });

    child.on("close", (code) => {
      if (code === 0) {
        resolve(output.trim());
      } else {
        reject(new Error(`Exit Code ${code}: ${errorOutput}`));
      }
    });
  });
}

module.exports = async function publicLoadSite(page, record, contacts) {
  // var first_name = contacts["test"]["firstName"];
  // var last_name = contacts["test"]["lastName"];
  var email = contacts["test"]["email"];
  var password = contacts["test"]["password"];

  // Load page
  await page.goto('https://stage.hcms.mto.gov.on.ca/PermitWizard');
  // Wait for it to finish
  // await page.waitForLoadState('networkidle');

  // Check if we need to be signed in
  if (await page.getByRole('button', { name: ' Apply for this permit' }).isVisible({timeout: 30000})) {
    // For whatever reason,
    // ;
    // broke, so instead ive just included a filler line:
    let a = 1;
  } else {
    // Log in with microsoft
    await page.locator('#identifier').fill(email); // What are the odds this gets nuked later
    await page.locator('#credentials\\.passcode').fill(password);  
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('button', { name: 'Send me an email' }).click();
    
    let TwoFactorCode = "";
    await runPython()
    .then((result) => {
      console.log("Python output:", result);
      TwoFactorCode = result
      ;
    })
    .catch((err) => {
      throw new Error(err);
    });

    console.log(TwoFactorCode)

    await page.locator('#credentials\\.passcode').fill(TwoFactorCode);
    await page.getByRole('button', { name: 'Verify' }).click();
    
    // if (await page.getByRole('button', { name: 'Next' }).isVisible({timeout: 30000})) {
    //   let a = 1;
    // } else {
    //   await page.getByRole('button', { name: 'Skip entering in the code' }).click();
    // }
  };
}