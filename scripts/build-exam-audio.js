"use strict";

// Makes the N5 practice tests' listening audio ahead of time, so the exam
// plays at once with no wait between lines.
//
//   npm run exam-audio            make the clips that are missing
//   npm run exam-audio -- --all   make every clip again
//
// Every spoken step of every practice test (n5-exam-engine.js,
// listeningScript and listeningIntro, and the sound check) is said by the
// VOICEVOX engine in vendor/voicevox, exactly as the app says it
// (src/main/voicevox.js), brought to an even loudness, encoded as Opus by
// Chromium's WebCodecs and written as an Ogg file in assets/exam-audio. The
// list of clips and their lengths goes to src/shared/n5-exam-audio-data.js.
// A clip's name comes from its voice and words (clipKey), so a changed line
// gets a new clip and tests/n5-exam-unit.js notices any that are missing.
//
// The audio is VOICEVOX's: each character's terms allow it to be shipped
// with a credit, which the listening cover and the licence notices give.

const { app, BrowserWindow } = require("electron");
const { spawn, execFile } = require("child_process");
const fs = require("fs");
const path = require("path");
const { createVoicevoxEngine } = require("../src/main/voicevox.js");
const exam = require("../src/shared/n5-exam-engine.js");
const data = require("../src/shared/n5-exam-data.js");
const { readWav, oggOpus, encode: encodeOpus } = require("./lib/audio-clips.js");

const ROOT = path.join(__dirname, "..");
const argument = (name) => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : null;
};
// Or, for lines kept outside this repository:
//   electron scripts/build-exam-audio.js --steps lines.json --out folder
// says each { voice, say } in lines.json into folder/<clipKey>.ogg, with
// their lengths in folder/lengths.json. Nothing in this repository changes.
const STEPS_FILE = argument("--steps");
const OUT = STEPS_FILE ? path.resolve(argument("--out") || "") : path.join(ROOT, "assets", "exam-audio");
const MANIFEST = path.join(ROOT, "src", "shared", "n5-exam-audio-data.js");
const LENGTHS_FILE = path.join(OUT, "lengths.json");
const ALL = process.argv.includes("--all");
if (STEPS_FILE && !argument("--out")) throw new Error("--steps needs --out <folder>.");
// Loud enough to hear clearly, never clipped: every clip is brought to this peak.
const PEAK = 0.7;
const BITRATE = 32000;

// ---- Which lines -------------------------------------------------------------

function wantedClips() {
  const clips = new Map();
  const add = (step) => {
    if (!step.say) return;
    const key = exam.clipKey(step.voice, step.say);
    const known = clips.get(key);
    if (known && (known.voice !== step.voice || known.say !== step.say)) throw new Error(`Two lines share the clip name ${key}.`);
    clips.set(key, { voice: step.voice, say: step.say });
  };
  if (STEPS_FILE) {
    const steps = JSON.parse(fs.readFileSync(STEPS_FILE, "utf8"));
    if (!Array.isArray(steps)) throw new Error("The steps file must be a list of { voice, say }.");
    const voices = new Set([exam.NARRATOR, ...Object.values(exam.SPEAKERS)]);
    steps.forEach((step) => {
      if (!voices.has(step?.voice) || typeof step.say !== "string" || !step.say) throw new Error(`A step has no known voice or words: ${JSON.stringify(step).slice(0, 80)}`);
      add(step);
    });
    return clips;
  }
  add(exam.SOUND_CHECK);
  exam.mondaiOf("listening").forEach((mondai) => exam.listeningIntro(mondai).forEach(add));
  data.PAPERS.forEach((paper) => exam.sectionItems(paper, "listening").forEach((item) => exam.listeningScript(item).forEach(add)));
  return clips;
}

function level(samples) {
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  if (peak < 0.001) return samples;
  const gain = PEAK / peak;
  return samples.map((value) => value * gain);
}

// ---- The run -----------------------------------------------------------------------

function writeManifest(lengths) {
  const keys = [...lengths.keys()].sort();
  const lines = keys.map((key) => `    ${JSON.stringify(key)}: ${lengths.get(key)}`).join(",\n");
  fs.writeFileSync(MANIFEST, `(function exposeN5ExamAudio(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.N5ExamAudio = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createN5ExamAudio() {
  "use strict";

  // The N5 practice tests' listening clips in assets/exam-audio, made by
  // scripts/build-exam-audio.js from VOICEVOX; don't edit by hand. Each
  // clip's name comes from n5-exam-engine.js clipKey, with its length in
  // seconds.
  const FOLDER = "assets/exam-audio";
  const CLIPS = Object.freeze({
${lines}
  });

  return Object.freeze({ FOLDER, CLIPS, has: (key) => Object.prototype.hasOwnProperty.call(CLIPS, key) });
});
`);
}

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  let engine = null;
  try {
    const clips = wantedClips();
    fs.mkdirSync(OUT, { recursive: true });
    let previous = {};
    try {
      previous = STEPS_FILE ? JSON.parse(fs.readFileSync(LENGTHS_FILE, "utf8")) : require(MANIFEST).CLIPS;
    } catch {
      previous = {};
    }
    const lengths = new Map();
    const todo = [];
    clips.forEach((clip, key) => {
      const file = path.join(OUT, `${key}.ogg`);
      if (!ALL && fs.existsSync(file) && previous[key]) lengths.set(key, previous[key]);
      else todo.push([key, clip]);
    });
    if (todo.length) {
      engine = createVoicevoxEngine({
        directory: path.join(ROOT, "vendor", "voicevox"),
        spawn,
        fileExists: (file) => fs.existsSync(file),
        killTree: process.platform === "win32" ? (pid) => execFile("taskkill", ["/pid", String(pid), "/T", "/F"], { windowsHide: true }, () => {}) : undefined,
        log: (message) => console.warn(message)
      });
      if (!(await engine.prepare())) throw new Error("The VOICEVOX engine in vendor/voicevox did not start.");
      // WebCodecs needs a page served from a file, not a data: URL.
      const page = path.join(app.getPath("temp"), "skoura-exam-audio.html");
      fs.writeFileSync(page, "<!doctype html><title>exam audio</title>");
      const window = new BrowserWindow({ show: false });
      await window.loadFile(page);
      let serial = 1;
      for (const [key, clip] of todo) {
        const reply = await engine.synthesize(clip.say, { speed: 1, voice: clip.voice });
        if (!reply.ok) throw new Error(`VOICEVOX could not say "${clip.say}" (${clip.voice}): ${reply.error}`);
        const wav = readWav(reply.audio);
        const samples = level(wav.samples);
        const packets = await encodeOpus(window, samples, wav.sampleRate, BITRATE);
        fs.writeFileSync(path.join(OUT, `${key}.ogg`), oggOpus(packets, { sampleRate: wav.sampleRate, frames: samples.length, serial: serial += 1 }));
        lengths.set(key, Math.round((samples.length / wav.sampleRate) * 100) / 100);
        process.stdout.write(`made ${key}  ${clip.say}\n`);
      }
      window.destroy();
      fs.rmSync(page, { force: true });
    }
    // Clips no line uses any more are removed.
    fs.readdirSync(OUT).filter((file) => file.endsWith(".ogg") && !clips.has(file.slice(0, -4))).forEach((file) => {
      fs.rmSync(path.join(OUT, file));
      process.stdout.write(`removed ${file}\n`);
    });
    if (STEPS_FILE) fs.writeFileSync(LENGTHS_FILE, `${JSON.stringify(Object.fromEntries([...lengths].sort()), null, 2)}\n`);
    else writeManifest(lengths);
    const bytes = fs.readdirSync(OUT).reduce((sum, file) => sum + fs.statSync(path.join(OUT, file)).size, 0);
    const seconds = [...lengths.values()].reduce((sum, value) => sum + value, 0);
    console.log(`Exam audio ready: ${lengths.size} clips (${todo.length} made), ${(seconds / 60).toFixed(1)} minutes, ${(bytes / 1024 / 1024).toFixed(2)} MB`);
    engine?.stop?.();
    app.exit(0);
  } catch (error) {
    console.error(error.message);
    engine?.stop?.();
    app.exit(1);
  }
});
