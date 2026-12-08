"use strict";

// Shared plumbing for every test that starts Electron.
//
// Each Electron test runs against a throwaway profile under the system temp
// folder. The profile doubles as the process working directory, so anything
// Chromium or Windows writes to a relative path (for example the spell-check
// user dictionary folder that once appeared in the repository root) lands in
// the profile and is deleted with it. The profile is created and removed by a
// plain Node parent process, because Chromium keeps files in the profile open
// until the Electron process has fully exited.

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const PROFILE_ENV = "SKOURA_TEST_PROFILE";
const PROFILE_PREFIX = "skoura-";
const appDir = path.resolve(__dirname, "..", "..");

function createProfile(label) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `${PROFILE_PREFIX}${label}-`));
}

// Only direct children of the temp folder named like a test profile qualify.
function isTestProfile(directory) {
  const resolved = path.resolve(directory);
  return path.dirname(resolved) === path.resolve(os.tmpdir())
    && path.basename(resolved).startsWith(PROFILE_PREFIX);
}

function sleep(milliseconds) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
}

// Windows can keep a just-exited Electron profile locked for a few seconds
// (helper processes shutting down, virus scanners), so removal retries.
function removeProfile(directory) {
  if (!isTestProfile(directory)) {
    throw new Error(`Refusing to remove a folder that is not a Skoura test profile: ${directory}`);
  }
  for (let attempt = 1; ; attempt += 1) {
    try {
      fs.rmSync(directory, { recursive: true, force: true });
      return;
    } catch (error) {
      if (!["EBUSY", "ENOTEMPTY", "EPERM"].includes(error.code) || attempt === 40) throw error;
      sleep(500);
    }
  }
}

// Called at the top of an Electron test, before the app is ready.
// Pages start with the terms of use already agreed, as Welcome would save
// them, so tests reach the app behind the terms lock. A test of the lock
// itself passes { acceptTerms: false }.
function useIsolatedProfile(app, label, { acceptTerms = true } = {}) {
  const directory = process.env[PROFILE_ENV] || createProfile(label);
  app.setPath("userData", directory);
  process.chdir(directory);
  if (acceptTerms) {
    app.whenReady().then(() => {
      const { session } = require("electron");
      const filePath = path.join(__dirname, "accept-terms-preload.js");
      if (typeof session.defaultSession.registerPreloadScript === "function") {
        session.defaultSession.registerPreloadScript({ type: "frame", filePath });
      } else {
        session.defaultSession.setPreloads([...session.defaultSession.getPreloads(), filePath]);
      }
    });
  }
  // Test pages never need spell checking, and Chromium's Windows spell checker
  // is the component that writes outside the profile in restricted hosts.
  app.on("session-created", (session) => session.setSpellCheckerEnabled(false));
  // The pictures reach pages through Skoura's skoura-picture: protocol, as in
  // the app (src/main/picture-store.js): from the bundle SKOURA_PICTURE_BUNDLE
  // names, or else the git-ignored picture folder.
  const { protocol } = require("electron");
  const { SCHEME, createPictureStore, pictureResponder } = require("../../src/main/picture-store");
  protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true } }]);
  app.whenReady().then(() => {
    const { session } = require("electron");
    session.defaultSession.setSpellCheckerEnabled(false);
    const pictures = require("../../src/shared/pictures");
    const store = createPictureStore({
      bundlePath: process.env.SKOURA_PICTURE_BUNDLE ? path.resolve(process.env.SKOURA_PICTURE_BUNDLE) : "",
      folder: path.join(appDir, pictures.FOLDER),
      folderFiles: pictures.availableFiles(),
      useFolder: true
    });
    session.defaultSession.protocol.handle(SCHEME, pictureResponder(store));
  });
  return directory;
}

function entriesOf(directory) {
  return new Set(fs.readdirSync(directory));
}

// Runs one Electron test script in its own throwaway profile and removes the
// profile afterwards. Fails if the run left anything new in the repository root.
function runElectronTest({ script, args = [], label, timeout = 120000, capture = false }) {
  const electronPath = require("electron");
  const profile = createProfile(label);
  const rootBefore = entriesOf(appDir);
  const environment = { ...process.env, [PROFILE_ENV]: profile };
  delete environment.ELECTRON_RUN_AS_NODE;
  let result;
  try {
    result = spawnSync(electronPath, [path.resolve(appDir, script), ...args], {
      cwd: profile,
      env: environment,
      encoding: "utf8",
      stdio: capture ? "pipe" : "inherit",
      timeout
    });
  } finally {
    try {
      removeProfile(profile);
    } catch (error) {
      process.stderr.write(`Could not delete the test profile ${profile}: ${error.message}
`);
    }
  }
  const strays = [...entriesOf(appDir)].filter((name) => !rootBefore.has(name));
  if (strays.length) {
    throw new Error(`${path.basename(script)} left unexpected entries in the repository root: ${strays.join(", ")}`);
  }
  if (result.error) {
    throw new Error(`${path.basename(script)} could not finish: ${result.error.message}`);
  }
  return { status: result.status, stdout: result.stdout || "", stderr: result.stderr || "", profile };
}

module.exports = { PROFILE_ENV, createProfile, removeProfile, isTestProfile, useIsolatedProfile, runElectronTest };
