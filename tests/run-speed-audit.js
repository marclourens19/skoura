"use strict";

// Runs the speed audit (tests/speed-audit.js) on a throwaway profile, with
// more time than other tests get: it opens Skoura on ten years of study, and
// a Profile visit there currently takes over a minute, longer on a warm
// laptop. The audit counts work, so a slow computer never fails it; only
// this hang guard is about time.
//
//   node tests/run-speed-audit.js [--print] [--keys]

const { runElectronTest } = require("./support/electron-profile");

try {
  const result = runElectronTest({ script: "tests/speed-audit.js", args: process.argv.slice(2), label: "speed-audit", timeout: 600000 });
  process.exit(result.status === 0 ? 0 : 1);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
