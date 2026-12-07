"use strict";

// Vocab's speaker buttons play on the first click (a learner pressed them up
// to five times before hearing anything). Usage:
//   node tests/run-electron-test.js tests/vocab-audio-e2e.js [--cards 50]
//
// In a throwaway profile, with the real VOICEVOX engine (vendor/voicevox)
// behind the voice bridge, started cold as the app starts it:
// 1. Deck cards are studied as a learner studies them: each card flipped,
//    its Word and then its Sentence button clicked once. Each click must
//    start sound within half a second, from the card's own clip
//    (assets/vocab-audio) in the voice chosen in Settings (the first half
//    of the cards 四国めたん, the rest 玄野武宏), without asking the engine
//    for anything.
// 2. Practice's Listening words, in the female and then the male voice:
//    the same.
// 3. A line with no clip (Settings' sample line), clicked once while the
//    engine is still cold: it plays when the engine is ready, not never.
// Nothing is kept: the profile is removed afterwards.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawn, execFile } = require("node:child_process");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createVoicevoxEngine } = require("../src/main/voicevox");
const lines = require("../scripts/lib/vocab-audio-lines.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "vocab-audio");

const argument = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : fallback;
};
// Up to 48: the daily limit is 50 new cards, and autoplay needs two more.
const CARDS = Math.min(48, Number(argument("--cards", 48)));
const FIRST_SOUND = 500;

async function run() {
  const directory = process.env.SKOURA_VOICEVOX_DIR || path.join(__dirname, "..", "vendor", "voicevox");
  assert.ok(fs.existsSync(path.join(directory, "run.exe")), `no VOICEVOX engine in ${directory}`);
  const engine = createVoicevoxEngine({
    directory,
    spawn,
    fileExists: (file) => fs.existsSync(file),
    killTree: (pid) => execFile("taskkill", ["/pid", String(pid), "/T", "/F"], { windowsHide: true }, () => {})
  });
  const engineCalls = [];
  ipcMain.handle("test-voice-status", () => engine.status());
  ipcMain.handle("test-voice-prepare", (_event, voice) => engine.prepare(voice));
  ipcMain.handle("test-voice-preload", (_event, request) => engine.preload(request.lines, request));
  ipcMain.handle("test-voice-synthesize", async (_event, request) => {
    engineCalls.push(request.text);
    const result = await engine.synthesize(request.text, request);
    return result.ok ? { ok: true, audio: new Uint8Array(result.audio) } : result;
  });

  const win = new BrowserWindow({
    show: false, width: 1280, height: 900,
    webPreferences: { contextIsolation: true, backgroundThrottling: false, preload: path.join(__dirname, "support", "voice-bridge-preload.js") }
  });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  // A click as a learner makes it (a user gesture).
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`, true);

  // Every sound the page starts: a clip (an Audio element) or the live
  // voice (Web Audio), with when it started.
  await js(`
    window.__sounds = [];
    // The voice's Audio elements aren't in the page, so their "playing" is
    // heard on each element as it's played.
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      this.addEventListener("playing", () => window.__sounds.push({ kind: "clip", src: this.src, at: performance.now() }), { once: true });
      return play.apply(this, args);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) { window.__sounds.push({ kind: "live", at: performance.now() }); return start.apply(this, args); };
    window.desktop = { ...(window.desktop || {}), ...window.voiceBridge };
    await JapaneseVoice.refresh();
    window.__wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    window.__press = (key) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    // One click, then the time until sound starts (or null).
    window.__click = async (node, limit) => {
      const before = window.__sounds.length;
      const at = performance.now();
      node.click();
      for (let waited = 0; waited < limit; waited += 10) {
        if (window.__sounds.length > before) return { ms: Math.round(window.__sounds[before].at - at), sound: window.__sounds[before] };
        await window.__wait(10);
      }
      return null;
    };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    return true;
  `);
  assert.equal(await js("return JapaneseVoice.available()"), true, "the voice is on");
  assert.equal(await js("return window.voiceBridge && JapaneseVoice.voice()"), "female");
  const status = engine.status();
  assert.equal(status.state, "idle", "the engine hasn't started: the first click is a cold one");

  // ---- 1. Deck cards, studied.
  await js(`await showView('vocab'); await __wait(600); return true`);
  assert.ok(await js("return VocabAudio.count() > 5000"), "Vocab loads its clips");
  await js(`
    saveJson(VOCAB_DECK_SETTINGS_KEY, { newPerDay: 50, maxReviews: 9999, retention: 0.9, autoplay: false, cardFont: "rounded" });
    setVocabMode("dictionary");
    setVocabMode("decks");
    document.querySelector("#vocabDeckStudy").click();
    await __wait(200);
    return true;
  `);
  const clicks = [];
  for (let index = 0; index < CARDS; index += 1) {
    const voice = index < CARDS / 2 ? "female" : "male";
    const result = await js(`
      JapaneseVoice.setVoice(${JSON.stringify(voice)});
      if (!document.querySelector("#vocabStudyCard")) return { done: true };
      __press(" ");
      await __wait(30);
      const buttons = [...document.querySelectorAll("#vocabStudyCard .vh-audio")];
      if (buttons.length !== 2) return { problem: "not two audio buttons" };
      const out = [];
      for (const button of buttons) {
        if (button.disabled) { out.push({ label: button.textContent, problem: "disabled" }); continue; }
        const heard = await __click(button, 3000);
        out.push({ label: button.textContent, heard });
        // Let it finish, as a learner listens.
        await __wait(heard ? 150 : 0);
        JapaneseVoice.stop();
      }
      __press("4");
      await __wait(30);
      return { out };
    `);
    if (result.done) break;
    assert.ok(!result.problem, result.problem);
    clicks.push(...result.out.map((click) => ({ ...click, voice })));
  }
  assert.ok(clicks.length >= Math.min(CARDS, 1261) * 2 - 1, `clicked ${clicks.length} buttons`);
  const silent = clicks.filter((click) => !click.heard);
  assert.deepEqual(silent, [], "every first click makes a sound");
  const slow = clicks.filter((click) => click.heard.ms > FIRST_SOUND);
  assert.deepEqual(slow, [], `every first click sounds within ${FIRST_SOUND} ms`);
  assert.deepEqual(clicks.filter((click) => !(click.heard.sound.kind === "clip" && new RegExp(`assets/vocab-audio/${click.voice}-90-[0-9a-f]{8}\\.ogg$`).test(click.heard.sound.src))).map((click) => click.heard.sound.src || click.heard.sound.kind), [], "from the card's own clip, at 90% in the chosen voice");
  assert.ok(clicks.some((click) => click.voice === "female") && clicks.some((click) => click.voice === "male"), "in both voices");
  assert.deepEqual(engineCalls, [], "the engine is never asked for a card's audio");
  // Deck settings' "Say the word aloud when the answer shows": on, turning
  // a card over says its word (from its clip); off, it says nothing.
  const flipSays = (autoplay) => js(`
    saveJson(VOCAB_DECK_SETTINGS_KEY, { ...loadJson(VOCAB_DECK_SETTINGS_KEY, {}), autoplay: ${autoplay} });
    JapaneseVoice.stop();
    if (!document.querySelector("#vocabStudyCard")) return { problem: "no card" };
    const before = __sounds.length;
    const at = performance.now();
    __press(" ");
    await __wait(${FIRST_SOUND});
    const sound = __sounds[before];
    JapaneseVoice.stop();
    __press("3");
    await __wait(30);
    return sound ? { ms: Math.round(sound.at - at), src: sound.src || sound.kind } : { silent: true };
  `);
  const autoOn = await flipSays(true);
  assert.ok(!autoOn.problem && !autoOn.silent && /assets\/vocab-audio\/male-90-/.test(autoOn.src), `autoplay on says the word: ${JSON.stringify(autoOn)}`);
  const autoOff = await flipSays(false);
  assert.ok(autoOff.silent, `autoplay off says nothing: ${JSON.stringify(autoOff)}`);
  assert.deepEqual(engineCalls, [], "nor for autoplay");
  const times = clicks.map((click) => click.heard.ms).sort((a, b) => a - b);
  const cardSummary = `${clicks.length} card clicks, sound after ${times[0]}–${times.at(-1)} ms (median ${times[Math.floor(times.length / 2)]} ms)`;

  // ---- 2. Practice's Listening words, in each voice.
  const practiceWords = lines.vocabLines().filter((line) => line.uses[0].startsWith("practice") && line.voice === "female").filter((_, index) => index % 50 === 0).map((line) => line.text);
  const practiceSummary = [];
  for (const voice of ["female", "male"]) {
    const heard = await js(`
      JapaneseVoice.setVoice(${JSON.stringify(voice)});
      const out = [];
      for (const text of ${JSON.stringify(practiceWords)}) {
        const node = document.createElement("button");
        node.addEventListener("click", () => JapaneseVoice.speak(text));
        const result = await __click(node, 3000);
        out.push({ text, result });
        JapaneseVoice.stop();
      }
      return out;
    `);
    const bad = heard.filter((item) => !item.result || item.result.ms > FIRST_SOUND || item.result.sound.kind !== "clip" || !item.result.sound.src.includes(`/${voice}-100-`));
    assert.deepEqual(bad, [], `Practice's words play their ${voice} clip on the first click`);
    practiceSummary.push(`${heard.length} ${voice}`);
  }
  assert.deepEqual(engineCalls, [], "nor for Practice's words");
  await js(`JapaneseVoice.setVoice("female"); return true`);

  // ---- 3. A line with no clip, clicked once with the engine still cold.
  // (The Settings sample has a clip of its own now: scripts/build-speech-audio.js.)
  const NO_CLIP = "あしたは、いっしょにこうえんをさんぽしましょう。";
  assert.equal(engine.status().state, "idle", "nothing so far started the engine");
  assert.equal(await js(`return JapaneseVoice.hasClip(${JSON.stringify(NO_CLIP)})`), false, "a line no clip says");
  const cold = await js(`
    const node = document.createElement("button");
    node.addEventListener("click", () => JapaneseVoice.speak(${JSON.stringify(NO_CLIP)}));
    return __click(node, 120000);
  `);
  assert.ok(cold, "a cold engine's first line plays from one click");
  assert.equal(cold.sound.kind, "live");
  assert.deepEqual(engineCalls, [NO_CLIP], "asked once");

  engine.stop();
  assert.deepEqual(errors, [], `renderer errors: ${errors.join(" | ")}`);
  console.log(`Vocab audio e2e passed: ${cardSummary}; autoplay said the word after ${autoOn.ms} ms (and nothing when off); Practice words ${practiceSummary.join(" and ")}, each on the first click; a line without a clip on a cold engine played after ${cold.ms} ms from one click.`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  console.error(error.stack || error.message);
  app.exit(1);
});
