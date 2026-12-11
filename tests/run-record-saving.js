"use strict";

// Runs tests/record-saving-e2e.js twice on one throwaway profile: once to
// answer and close the window at once, then again to check that everything
// answered is still there.

const path = require("path");
const { spawnSync } = require("child_process");
const { PROFILE_ENV, createProfile, removeProfile } = require("./support/electron-profile");

const appDir = path.resolve(__dirname, "..");
const script = path.join(appDir, "tests", "record-saving-e2e.js");
const profile = createProfile("record-saving");
const environment = { ...process.env, [PROFILE_ENV]: profile };
delete environment.ELECTRON_RUN_AS_NODE;

function run(phase) {
  const result = spawnSync(require("electron"), [script, phase], { cwd: profile, env: environment, encoding: "utf8", stdio: "inherit", timeout: 240000 });
  if (result.error) throw new Error(`record-saving-e2e.js ${phase} could not finish: ${result.error.message}`);
  return result.status;
}

let status = 1;
try {
  status = run("--answer");
  if (status === 0) status = run("--check");
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  status = 1;
} finally {
  try {
    removeProfile(profile);
  } catch (error) {
    process.stderr.write(`Could not delete the test profile ${profile}: ${error.message}\n`);
  }
}
process.exit(status === 0 ? 0 : 1);
