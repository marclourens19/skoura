"use strict";

// Usage: node tests/run-electron-test.js tests/<name>.js
// Starts one Electron test in a throwaway profile (see support/electron-profile.js).

const path = require("path");
const { runElectronTest } = require("./support/electron-profile");

const [script, ...args] = process.argv.slice(2);
if (!script) {
  process.stderr.write("Usage: node tests/run-electron-test.js <electron-test-script> [arguments]\n");
  process.exit(2);
}

try {
  // A hang guard, not a speed target: hidden test windows paint about once
  // a second, and the longest audits run close to three minutes.
  const result = runElectronTest({ script, args, label: path.basename(script, ".js"), timeout: 240000 });
  process.exit(result.status ?? 1);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
