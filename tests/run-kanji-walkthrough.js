"use strict";

// Usage: node tests/run-kanji-walkthrough.js [accuracy] [sessions per day]
// Runs tests/kanji-course-walkthrough.js in a throwaway profile, with room
// for the many minutes a whole course takes.

const { runElectronTest } = require("./support/electron-profile");

try {
  const result = runElectronTest({ script: "tests/kanji-course-walkthrough.js", args: process.argv.slice(2), label: "kanji-walkthrough", timeout: 3600000 });
  process.exit(result.status ?? 1);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
