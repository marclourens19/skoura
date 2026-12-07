"use strict";

// For tests/vocab-audio-e2e.js: the voice half of the app's bridge
// (src/main/preload.js), served by a real VOICEVOX engine in the test's main
// process. The test page copies it onto window.desktop once the app has loaded.
const { contextBridge, ipcRenderer } = require("electron");

const voice = (value) => (/^(fe)?male[23]?$/.test(String(value)) ? String(value) : "female");
contextBridge.exposeInMainWorld("voiceBridge", {
  voiceStatus: () => ipcRenderer.invoke("test-voice-status"),
  voicePrepare: (who) => ipcRenderer.invoke("test-voice-prepare", who === undefined ? undefined : voice(who)),
  voicePreload: (lines, speed, who) => ipcRenderer.invoke("test-voice-preload", { lines: Array.isArray(lines) ? lines.map(String) : [], speed: Number(speed) || 1, voice: voice(who) }),
  voiceSynthesize: (text, speed, who) => ipcRenderer.invoke("test-voice-synthesize", { text: String(text ?? ""), speed: Number(speed) || 1, voice: voice(who) })
});
