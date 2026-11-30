"use strict";
// Temporary: lists the speech voices Chromium sees after a first speak(). Deleted after use.
const path = require("path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "voices");
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false });
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  const voices = await win.webContents.executeJavaScript(`new Promise((resolve) => {
    const read = () => speechSynthesis.getVoices().map((v) => v.name + " | " + v.lang + " | local " + v.localService);
    const start = Date.now();
    speechSynthesis.onvoiceschanged = () => resolve({ via: "voiceschanged", ms: Date.now() - start, voices: read() });
    const utterance = new SpeechSynthesisUtterance(" ");
    utterance.volume = 0;
    speechSynthesis.speak(utterance);
    setTimeout(() => resolve({ via: "timeout", voices: read(), speaking: speechSynthesis.speaking, pending: speechSynthesis.pending }), 6000);
  })`);
  console.log(JSON.stringify(voices, null, 1));
  app.exit(0);
});
setTimeout(() => app.exit(2), 30000).unref();
