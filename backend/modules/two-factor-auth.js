const { spawn } = require("child_process"); // Use require for standard JS
const path = require("path");

function runPython() {
  return new Promise((resolve, reject) => {
    // 1. Remove "python" from the command. Run the .exe directly.
    // 2. Use path.resolve to ensure the path is correct regardless of where you run the script.
    const exePath = path.resolve(__dirname, "modules", "publicPortal2fa.exe");
    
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

// How to export it in standard JavaScript:
module.exports = { runPython };