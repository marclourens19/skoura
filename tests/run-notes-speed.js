"use strict";

// Runs the Notes speed test on a throwaway profile. When only its budgets
// were missed (every other check passed), it runs once more from a cold
// start: another program busy on the PC can slow a single run, while a real
// slowdown misses on both. Anything else that fails, fails at once.
//
//   node tests/run-notes-speed.js [--times]

const { runElectronTest } = require("./support/electron-profile");

// The speed test's exit code for "only budgets missed".
const BUDGET_MISSED = 3;
const SCRIPT = "tests/notes-speed-e2e.js";
const args = process.argv.slice(2);

function run() {
  return runElectronTest({ script: SCRIPT, args, label: "notes-speed-e2e", timeout: 240000 }).status ?? 1;
}

try {
  let status = run();
  if (status === BUDGET_MISSED) {
    process.stdout.write("Running the speed test once more from a cold start.\n\n");
    status = run();
    if (status === BUDGET_MISSED) process.stdout.write("Notes speed e2e failed: the budgets were missed on both runs.\n");
  }
  process.exit(status === 0 ? 0 : 1);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
