"use strict";

// Every speaker button outside Vocab plays on the first click, from a
// pre-made clip, in both voices. Usage:
//   node tests/run-electron-test.js tests/speech-audio-e2e.js
//
// In a throwaway profile, with the real VOICEVOX engine (vendor/voicevox)
// behind the voice bridge, left cold:
// 1. Grammar's first lesson, as a learner uses it: each listen button
//    clicked once (its clip at the app's pace), then again (slower, its
//    0.72 clip); a dialogue's second speaker in the other voice.
// 2. Kanji: a word lesson's listen button, its readings and its sentences.
// 3. Kana: every sound as Listen to kana says it, always in 玄野武宏's voice
//    (whichever voice Settings has), even with a Windows Japanese voice there.
// 4. Settings → Reading & audio: the sample button, in each voice.
// 5. A sample of every place's lines (Grammar's lessons, quick checks, Exam
//    Practice and Dictionary, Kanji's words, readings and sentences), in
//    each voice at each speed.
// 6. A dialogue with labels ("A: … B: …", as Kanji borrows from Grammar):
//    each line's clip, no label, the second speaker in the other voice.
// Each click must start sound within half a second from a clip, and the
// engine is never asked for anything: it never even starts.
// Nothing is kept: the profile is removed afterwards.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawn, execFile } = require("node:child_process");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createVoicevoxEngine } = require("../src/main/voicevox");
const lines = require("../scripts/lib/speech-audio-lines.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "speech-audio");

const FIRST_SOUND = 500;
const rateFor = (speed) => (speed === 1 ? 0.9 : 0.65);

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
  ipcMain.handle("test-voice-prepare", (_event, voice) => { engineCalls.push(`prepare ${voice}`); return engine.prepare(voice); });
  ipcMain.handle("test-voice-preload", (_event, request) => { engineCalls.push(...request.lines.map((line) => `preload ${line}`)); return engine.preload(request.lines, request); });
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
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`, true);

  await js(`
    window.__sounds = [];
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
    window.__waitFor = async (test, ms = 8000) => { for (let waited = 0; waited < ms; waited += 20) { if (test()) return true; await __wait(20); } return false; };
    // One click, then the time until sound starts (or null).
    window.__click = async (node, limit = 3000) => {
      const before = window.__sounds.length;
      const at = performance.now();
      node.click();
      for (let waited = 0; waited < limit; waited += 10) {
        if (window.__sounds.length > before) return { ms: Math.round(window.__sounds[before].at - at), src: window.__sounds[before].src || "live", kind: window.__sounds[before].kind };
        await window.__wait(10);
      }
      return null;
    };
    // A button that does what a place does.
    window.__button = (say) => { const node = document.createElement("button"); node.addEventListener("click", say); return node; };
    // Every sound since a mark, until it's quiet.
    window.__heard = async (from, quiet = 2500) => {
      let count = -1;
      while (count !== window.__sounds.length) { count = window.__sounds.length; await __wait(quiet); }
      return window.__sounds.slice(from).map((sound) => sound.src || sound.kind);
    };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    return true;
  `);
  assert.equal(await js("return JapaneseVoice.available()"), true, "the voice is on");
  assert.equal(engine.status().state, "idle", "the engine hasn't started: every click is a cold one");
  // The clip lists aren't loaded for Today, only before a section that
  // speaks is shown (feature-loader.js ensureSpeechClips).
  assert.equal(await js("return Boolean(window.SpeechAudio || window.VocabAudio)"), false, "Today loads no clip lists");
  assert.ok(await js("await showView('kana'); await showView('dashboard'); return SpeechAudio.count() > 10000 && VocabAudio.count() > 5000"), "opening a section that speaks loads both clip lists");
  const results = [];
  const record = (place, voice, speed, click) => results.push({ place, voice, speed, click });
  // A clip of either set, in this voice at this speed.
  const fromClip = (click, voice, speed) => click && click.kind === "clip" && new RegExp(`assets/(speech|vocab)-audio/${voice}-${Math.round(speed * 100)}-[0-9a-f]{8}\\.ogg$`).test(click.src);

  // ---- 1. Grammar's first lesson, clicked through.
  const grammar = await js(`
    JapaneseVoice.setVoice("female");
    await showView("grammar");
    await __waitFor(() => window.GrammarLessonsData?.LESSONS);
    for (let tries = 0; tries < 60 && !document.querySelector("#grammarView .grammar-listen"); tries += 1) {
      const buttons = [...document.querySelectorAll("#grammarView button")];
      (buttons.find((button) => /^Start/.test(button.textContent.trim())) || buttons.find((button) => /First sentences/.test(button.textContent)))?.click();
      await __wait(250);
    }
    const buttons = [...document.querySelectorAll("#grammarView .grammar-listen")];
    const out = [];
    for (const button of buttons) {
      // Heard to the end: only then does the next click play it slower
      // (grammar-lessons-controller.js playListen's finish).
      const normal = await __click(button);
      await __waitFor(() => !button.classList.contains("is-playing"), 20000);
      await __wait(30);
      const slower = await __click(button);
      // Heard to the end too, so the next click is back to normal speed.
      await __waitFor(() => !button.classList.contains("is-playing"), 30000);
      await __wait(30);
      out.push({ normal, slower });
    }
    // The opening dialogue, heard to the end: A in the chosen voice, B in the other.
    const mark = __sounds.length;
    buttons[0].click();
    const dialogue = await __heard(mark);
    JapaneseVoice.stop();
    return { count: buttons.length, out, dialogue };
  `);
  assert.ok(grammar.count >= 5, `Grammar lesson 1's listen buttons (${grammar.count})`);
  grammar.out.forEach((pair) => {
    record("grammar lesson", "female", 1, pair.normal);
    record("grammar lesson (slower)", "female", 0.72, pair.slower);
  });
  assert.ok(grammar.dialogue.length >= 2 && grammar.dialogue.some((src) => /\/female-100-/.test(src)) && grammar.dialogue.some((src) => /\/male-100-/.test(src)), `a dialogue in both voices: ${grammar.dialogue.join(", ")}`);

  // ---- 2. Kanji: a word lesson.
  const kanji = await js(`
    document.querySelector("#kanjiNav").click();
    await __waitFor(() => window.KanjiHome && document.querySelector("#kanjiHomeStartLessons"));
    const at = Date.now() - 86400000;
    KanjiHome.course.items.filter((item) => item.level === 1 && item.type !== "word").forEach((item) => {
      kanjiData.srs.items[item.id] = { stage: 5, dueAt: at + 30 * 86400000, learnedAt: at, reviewedAt: at, knownAt: at, correct: 4, incorrect: 0, migrated: false };
    });
    saveKanjiData();
    KanjiHome.render(); await __wait(30);
    document.querySelector("#kanjiHomeStartLessons").click(); await __wait(30);
    for (let guard = 0; KanjiHome.screen() === "lesson" && !document.querySelector(".kh-lesson-hero.is-word") && guard < 100; guard += 1) {
      document.querySelector("#kanjiLessonNext").click(); await __wait(30);
    }
    const out = [];
    const clickAll = async (selector) => {
      for (const node of document.querySelectorAll(selector)) { out.push(await __click(node)); await __wait(60); JapaneseVoice.stop(); }
    };
    await clickAll("#kanjiLessonListen");
    document.querySelector("#kanjiLessonTab-reading")?.click(); await __wait(30);
    await clickAll(".kh-reading-values .kh-listen");
    document.querySelector("#kanjiLessonTab-context")?.click();
    await __waitFor(() => document.querySelector(".kh-sentence .kh-listen"));
    await clickAll(".kh-sentence .kh-listen");
    return out;
  `);
  assert.ok(kanji.length >= 3, `Kanji's word lesson buttons (${kanji.length})`);
  kanji.forEach((click) => record("kanji lesson", "female", 1, click));

  // ---- 3. Kana, every sound, as Listen to kana says it.
  const kana = [...new Set(lines.speechLines().filter((line) => line.places.has("kana")).map((line) => line.text))];
  assert.equal(kana.length, 104);
  for (const chosen of ["female", "male"]) {
    const out = await js(`
      JapaneseVoice.setVoice(${JSON.stringify(chosen)});
      const out = [];
      for (const kana of ${JSON.stringify(kana)}) {
        out.push(await __click(__button(() => JapaneseVoice.speak(kana, { rate: 0.9, voice: "male", system: true }))));
        JapaneseVoice.stop();
      }
      return out;
    `);
    out.forEach((click) => record(`kana (${chosen} chosen)`, "male", 1, click));
  }

  // ---- 4. Settings → Reading & audio: the sample button.
  for (const voice of ["female", "male"]) {
    const click = await js(`
      JapaneseVoice.setVoice(${JSON.stringify(voice)});
      const button = document.querySelector("#japaneseVoiceTest");
      const heard = await __click(button);
      JapaneseVoice.stop();
      return heard;
    `);
    record("settings sample", voice, 1, click);
  }

  // ---- 5. A sample of every place's lines, each voice, each speed.
  const all = lines.speechLines();
  const byPlace = new Map();
  all.forEach((line) => line.places.forEach((place) => {
    if (!byPlace.has(place)) byPlace.set(place, []);
    byPlace.get(place).push(line);
  }));
  for (const [place, placeLines] of byPlace) {
    const step = Math.max(1, Math.floor(placeLines.length / 30));
    const sample = placeLines.filter((_, index) => index % step === 0);
    const out = await js(`
      const out = [];
      for (const line of ${JSON.stringify(sample.map((line) => ({ text: line.text, voice: line.voice, speed: line.speed })))}) {
        JapaneseVoice.setVoice(line.voice);
        const rate = line.speed === 1 ? 0.9 : 0.65;
        out.push(await __click(__button(() => JapaneseVoice.speak(line.text, { rate }))));
        JapaneseVoice.stop();
      }
      return out;
    `);
    out.forEach((click, index) => record(place, sample[index].voice, sample[index].speed, click));
  }

  // ---- 6. A dialogue with labels: line by line, no label.
  const dialogue = all.find((line) => line.uses.some((use) => /^kanji sentence .* line 2$/.test(use)));
  assert.ok(dialogue, "Kanji borrows a dialogue from Grammar");
  const labelled = await js(`
    JapaneseVoice.setVoice("female");
    const lesson = (GrammarLessonsData.LESSONS || []);
    const texts = [];
    const visit = (value) => { if (!value || typeof value !== "object") return; if (typeof value.ja === "string" && /^A[:：]/.test(value.ja)) texts.push(value.ja); else Object.values(value).forEach(visit); };
    lesson.forEach(visit);
    const said = KanjiWordNotes.spokenSentence(texts.find((text) => KanjiWordNotes.spokenSentence(text).includes(${JSON.stringify(dialogue.text)})));
    const mark = __sounds.length;
    const first = await __click(__button(() => JapaneseVoice.speak(said)));
    const heard = await __heard(mark);
    JapaneseVoice.stop();
    return { said, first, heard };
  `);
  assert.match(labelled.said, /^A[:：]/, "the line as Kanji gives it still has its labels");
  record("labelled dialogue", "female", 1, labelled.first);
  assert.equal(labelled.heard.length, 2, `two lines heard: ${labelled.heard.join(", ")}`);
  assert.ok(/\/female-100-/.test(labelled.heard[0]) && /\/male-100-/.test(labelled.heard[1]), "A in the chosen voice, B in the other");

  // ---- Every click: sound within half a second, from its clip; no engine.
  const silent = results.filter((result) => !result.click);
  assert.deepEqual(silent.map((result) => result.place), [], "every first click makes a sound");
  const slow = results.filter((result) => result.click.ms > FIRST_SOUND);
  assert.deepEqual(slow.map((result) => `${result.place}: ${result.click.ms} ms`), [], `every first click sounds within ${FIRST_SOUND} ms`);
  const wrong = results.filter((result) => !fromClip(result.click, result.voice, result.speed));
  assert.deepEqual(wrong.map((result) => `${result.place} (${result.voice}, ${result.speed}): ${result.click.src}`), [], "from a clip, in the chosen voice, at the place's speed");
  assert.deepEqual(engineCalls, [], "the engine is never asked for anything");
  assert.equal(engine.status().state, "idle", "the engine never even starts");
  engine.stop();
  assert.deepEqual(errors, [], `renderer errors: ${errors.join(" | ")}`);

  const times = results.map((result) => result.click.ms).sort((a, b) => a - b);
  const count = (pattern) => results.filter((result) => pattern.test(result.place)).length;
  console.log(`Speech audio e2e passed: ${results.length} first clicks (Grammar ${count(/^grammar/)}, Kanji ${count(/^kanji/)}, Kana ${count(/^kana/)}, Settings ${count(/^settings/)}, labelled dialogue 1), each from its clip in ${times[0]}–${times.at(-1)} ms (median ${times[Math.floor(times.length / 2)]} ms), both voices; a dialogue's labels never said; the engine never started.`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  console.error(error.stack || error.message);
  app.exit(1);
});
