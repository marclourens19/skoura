"use strict";

// Guards the isolation every Electron test relies on: the profile and the
// working directory are the same throwaway folder under the system temp
// directory, relative writes stay inside it, spell checking is off, and the
// folder is gone once the run ends.

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {
  createProfile,
  removeProfile,
  isTestProfile,
  runElectronTest
} = require("./support/electron-profile");

const appDir = path.resolve(__dirname, "..");

// Path guard: only direct children of the temp folder named like a profile can be removed.
assert.equal(isTestProfile(path.join(os.tmpdir(), "skoura-e2e-abc123")), true);
assert.equal(isTestProfile(os.tmpdir()), false, "The temp folder itself is never a profile.");
assert.equal(isTestProfile(appDir), false, "The repository is never a profile.");
assert.equal(isTestProfile(os.homedir()), false, "The home folder is never a profile.");
assert.equal(isTestProfile(path.join(os.tmpdir(), "other-project")), false, "Unrelated temp folders are never profiles.");
assert.equal(isTestProfile(path.join(os.tmpdir(), "skoura-e2e-abc123", "nested")), false);
assert.throws(() => removeProfile(appDir), /Refusing to remove/);

const scratch = createProfile("profile-guard");
assert.ok(fs.existsSync(scratch));
assert.equal(path.dirname(scratch), path.resolve(os.tmpdir()));
removeProfile(scratch);
assert.equal(fs.existsSync(scratch), false, "removeProfile deletes the folder.");

// End to end: run a real Electron process through the runner.
const rootBefore = fs.readdirSync(appDir).sort();
const result = runElectronTest({
  script: "tests/support/profile-probe.js",
  label: "profile-probe",
  timeout: 30000,
  capture: true
});
assert.equal(result.status, 0, `The probe failed: ${result.stderr}`);
const report = JSON.parse(result.stdout.trim().split(/\r?\n/).pop());
const sameFolder = (left, right) => path.resolve(left).toLowerCase() === path.resolve(right).toLowerCase();
assert.ok(isTestProfile(result.profile), "The runner creates its profile under the temp folder.");
assert.ok(sameFolder(report.userData, result.profile), "Electron user data is the throwaway profile.");
assert.ok(sameFolder(report.cwd, result.profile), "The working directory is the throwaway profile.");
assert.equal(report.spellChecker, false, "Spell checking is disabled in test sessions.");
assert.equal(fs.existsSync(result.profile), false, "The profile and its relative writes are deleted after the run.");
assert.deepEqual(fs.readdirSync(appDir).sort(), rootBefore, "The repository root is unchanged by the run.");

process.stdout.write("Electron test profile isolation passed (temp profile, working directory, spell checker, cleanup, clean repository root)\n");
