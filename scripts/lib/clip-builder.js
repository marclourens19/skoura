"use strict";

// Makes pre-made VOICEVOX clips for a list of lines: Vocab's
// (scripts/build-vocab-audio.js) and everyone else's
// (scripts/build-speech-audio.js). Runs inside Electron (WebCodecs encodes
// the Opus).
//
// Each line is said by the VOICEVOX engine in vendor/voicevox as the app
// would say it live (src/main/voicevox.js), unless VOICEVOX reads its kanji
// otherwise than the furigana: then it is given the furigana in katakana
// (vocab-audio-lines.js sayFor). A single kana is voiced as the app voices
// it live (voiceSingleKana). Each clip is brought to the level the live voice
// plays at (renderer/japanese-voice.js levelFor), encoded as Opus and written
// as an Ogg file; the clips and their lengths go to a manifest
// (src/shared/*-audio-data.js).
//
// WAV already said is kept in a cache folder (git-ignored), so a run after a
// line changes only says what changed.
//
// The audio is VOICEVOX's: each character's terms allow it to be shipped
// with a credit, which Settings and the licence notices give.

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { isSingleKana, voiceSingleKana, SINGLE_KANA_VOICING_VERSION } = require("../../src/main/voicevox.js");
const { readWav, oggOpus, encode } = require("./audio-clips.js");
const { startEngine } = require("./voicevox-client.js");
const { sayFor } = require("./vocab-audio-lines.js");

const BITRATE = 32000;
// renderer/japanese-voice.js levelFor: a quiet clip (a short word) is
// brought up to speaking level, never past it, and never more than 3 times;
// a single kana (Kana's sounds, often very quiet) up to 6 times.
const SPEAKING_PEAK = 0.45;

function level(samples, { most = 3 } = {}) {
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  const gain = peak > 0.01 && peak < SPEAKING_PEAK ? Math.min(most, SPEAKING_PEAK / peak) : 1;
  return gain === 1 ? samples : samples.map((value) => value * gain);
}

// What VOICEVOX is given for a line: sayFor (or the build's own say), or with lenient: true, the
// line as the app says it live where neither it nor its kana reads as the
// furigana (Grammar's lines, whose readings have been checked; noted, not
// failed).
async function sayLine(engine, line, lenient, say = sayFor) {
  const query = (text) => engine.query(line.voice, text);
  try {
    return await say(line, query);
  } catch (error) {
    if (!lenient) throw error;
    return { say: line.text, query: await query(line.text), fromKana: false, asIs: error.message };
  }
}

// The line as WAV, from the cache or the engine, at the line's speed.
async function wavFor(engine, line, { cache, notes, lenient, say }) {
  const said = await sayLine(engine, line, lenient, say);
  if (said.fromKana) notes.push(`${line.key} "${line.text}": VOICEVOX reads it ${said.misread}, so the clip says ${said.say}`);
  if (said.asIs) notes.push(`${line.key} "${line.text}": said as written (${said.asIs})`);
  const single = isSingleKana(said.say);
  const parts = [JSON.stringify(engine.version), line.voice, line.speed, said.say];
  // A single kana's voicing has changed since some clips were made.
  if (single && SINGLE_KANA_VOICING_VERSION > 1) parts.push(`single-kana ${SINGLE_KANA_VOICING_VERSION}`);
  const id = crypto.createHash("sha1").update(parts.join("\n")).digest("hex");
  const cached = path.join(cache, `${id}.wav`);
  if (fs.existsSync(cached)) return fs.readFileSync(cached);
  const query = said.query;
  if (single) voiceSingleKana(query, line.voice);
  query.speedScale = line.speed;
  const wav = await engine.synthesize(line.voice, query);
  fs.mkdirSync(cache, { recursive: true });
  fs.writeFileSync(cached, wav);
  return wav;
}

function writeManifest(file, { globalName, comment }, lengths) {
  const keys = [...lengths.keys()].sort();
  const body = keys.map((key) => `    ${JSON.stringify(key)}: ${lengths.get(key)}`).join(",\n");
  fs.writeFileSync(file, `(function expose${globalName}(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.${globalName} = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function create${globalName}() {
  "use strict";

${comment.map((line) => `  // ${line}`).join("\n")}
  const CLIPS = Object.freeze({
${body}
  });

  return Object.freeze({ CLIPS });
});
`);
}

// Every n-th line, so a sample has each kind in each voice.
function sampleOf(all, count) {
  const step = Math.max(1, Math.floor(all.length / count));
  return all.filter((_, index) => index % step === 0).slice(0, count);
}

const argument = (name) => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : null;
};

// Runs a build: options give the lines, where the clips and the manifest
// go, the cache, how lines are grouped for the sample's size report, and
// the label for messages. Command line: --all (make every clip again),
// --sample N (N clips into a temporary folder, with the projected size),
// --only <pattern> (make only lines whose text or use matches; the rest are
// kept), --into <folder> (with --only: write those clips there instead,
// leaving the manifest alone).
function runBuild({ app, BrowserWindow, name, lines, out, manifest, manifestInfo, cache, kindOf, lenient = false, say = sayFor }) {
  const ALL = process.argv.includes("--all");
  const SAMPLE = Number(argument("--sample")) || 0;
  const ONLY = argument("--only");
  const INTO = argument("--into");
  const OUT = SAMPLE ? fs.mkdtempSync(path.join(os.tmpdir(), `skoura-${name}-sample-`)) : INTO ? path.resolve(INTO) : out;
  app.disableHardwareAcceleration();
  app.setPath("userData", fs.mkdtempSync(path.join(os.tmpdir(), `skoura-${name}-`)));
  app.whenReady().then(async () => {
    let engine = null;
    try {
      const wanted = lines();
      const wantedKeys = new Set(wanted.map((line) => line.key));
      const only = ONLY ? new RegExp(ONLY, "u") : null;
      const chosen = only ? wanted.filter((line) => only.test(line.text) || line.uses.some((use) => only.test(use))) : wanted;
      const todoLines = SAMPLE ? sampleOf(chosen, SAMPLE) : chosen;
      fs.mkdirSync(OUT, { recursive: true });
      let previous = {};
      try {
        previous = require(manifest).CLIPS;
      } catch {
        previous = {};
      }
      const lengths = new Map(Object.entries(previous).filter(([key]) => fs.existsSync(path.join(out, `${key}.ogg`))));
      const todo = [];
      todoLines.forEach((line) => {
        const file = path.join(OUT, `${line.key}.ogg`);
        const remake = ALL || SAMPLE || INTO || (only && process.argv.includes("--remake"));
        if (!remake && fs.existsSync(file) && previous[line.key]) lengths.set(line.key, previous[line.key]);
        else todo.push(line);
      });
      const notes = [];
      const problems = [];
      const bytesByKind = new Map();
      if (todo.length) {
        engine = await startEngine();
        // WebCodecs needs a page served from a file, not a data: URL.
        const page = path.join(app.getPath("userData"), `${name}.html`);
        fs.writeFileSync(page, `<!doctype html><title>${name}</title>`);
        const window = new BrowserWindow({ show: false });
        await window.loadFile(page);
        let serial = 1;
        let done = 0;
        const started = Date.now();
        for (const line of todo) {
          let said;
          try {
            said = await wavFor(engine, line, { cache, notes, say, lenient: typeof lenient === "function" ? lenient(line) : lenient });
          } catch (error) {
            problems.push(`${line.key} (${line.uses.join(", ")}): ${error.message}`);
            continue;
          }
          const wav = readWav(said);
          const samples = level(wav.samples, { most: isSingleKana(line.text) ? 6 : 3 });
          const packets = await encode(window, samples, wav.sampleRate, BITRATE);
          const ogg = oggOpus(packets, { sampleRate: wav.sampleRate, frames: samples.length, serial: serial += 1 });
          fs.writeFileSync(path.join(OUT, `${line.key}.ogg`), ogg);
          lengths.set(line.key, Math.round((samples.length / wav.sampleRate) * 100) / 100);
          const kind = kindOf(line);
          const [count, bytes] = bytesByKind.get(kind) || [0, 0];
          bytesByKind.set(kind, [count + 1, bytes + ogg.length]);
          done += 1;
          if (done % 100 === 0 || done === todo.length) {
            const minutes = (Date.now() - started) / 60000;
            const left = (minutes / done) * (todo.length - done);
            process.stdout.write(`${done}/${todo.length} made (${minutes.toFixed(1)} min, about ${left.toFixed(0)} min left)\n`);
          }
          // Every 500 clips, the manifest is written, so a stopped run keeps its clips.
          if (!SAMPLE && !INTO && done % 500 === 0) writeManifest(manifest, manifestInfo, new Map([...lengths].filter(([key]) => wantedKeys.has(key))));
        }
        window.destroy();
      }
      if (SAMPLE) {
        // Each kind's average clip, times how many of that kind there are.
        const totals = new Map();
        wanted.forEach((line) => totals.set(kindOf(line), (totals.get(kindOf(line)) || 0) + 1));
        let projected = 0;
        totals.forEach((count, kind) => {
          const [made, bytes] = bytesByKind.get(kind) || [0, 0];
          const average = made ? bytes / made : 0;
          projected += average * count;
          console.log(`${kind}: ${count} clips, about ${(average / 1024).toFixed(1)} KB each (from ${made})`);
        });
        console.log(`All ${wanted.length} clips: about ${(projected / 1024 / 1024).toFixed(1)} MB. Sample in ${OUT}`);
      } else if (INTO) {
        console.log(`${todo.length - problems.length} clips in ${OUT}`);
      } else {
        // Clips no line uses any more are removed.
        const keys = wantedKeys;
        if (!only) {
          fs.readdirSync(OUT).filter((file) => file.endsWith(".ogg") && !keys.has(file.slice(0, -4))).forEach((file) => {
            fs.rmSync(path.join(OUT, file));
            process.stdout.write(`removed ${file}\n`);
          });
        }
        const kept = new Map([...lengths].filter(([key]) => keys.has(key)));
        writeManifest(manifest, manifestInfo, kept);
        const bytes = fs.readdirSync(OUT).filter((file) => file.endsWith(".ogg")).reduce((sum, file) => sum + fs.statSync(path.join(OUT, file)).size, 0);
        const seconds = [...kept.values()].reduce((sum, value) => sum + value, 0);
        console.log(`${manifestInfo.title} ready: ${kept.size} clips (${todo.length} made), ${(seconds / 60).toFixed(1)} minutes, ${(bytes / 1024 / 1024).toFixed(2)} MB`);
      }
      if (notes.length) console.log(`Notes (${notes.length}):\n  ${notes.join("\n  ")}`);
      if (problems.length) console.error(`No clip for ${problems.length} line(s): VOICEVOX can't say them as their furigana read:\n  ${problems.join("\n  ")}`);
      engine?.stop?.();
      app.exit(problems.length ? 1 : 0);
    } catch (error) {
      console.error(error.stack || error.message);
      engine?.stop?.();
      app.exit(1);
    }
  });
}

module.exports = { BITRATE, SPEAKING_PEAK, level, sayLine, wavFor, writeManifest, sampleOf, runBuild };
