"use strict";

// Electron fixture for tests/electron-profile.js. It reports where the process
// is isolated and writes through a relative path, the way a stray Chromium or
// Windows component would.

const fs = require("fs");
const { app, session } = require("electron");
const { useIsolatedProfile } = require("./electron-profile");

app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("no-sandbox");
useIsolatedProfile(app, "probe");

app.whenReady().then(() => {
  fs.mkdirSync("Microsoft/Spelling/neutral", { recursive: true });
  fs.writeFileSync("Microsoft/Spelling/neutral/relative-write.txt", "stray");
  process.stdout.write(`${JSON.stringify({
    cwd: process.cwd(),
    userData: app.getPath("userData"),
    spellChecker: session.defaultSession.isSpellCheckerEnabled()
  })}\n`);
  app.exit(0);
}).catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});

setTimeout(() => app.exit(2), 15000).unref();
