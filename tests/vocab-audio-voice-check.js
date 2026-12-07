"use strict";

// Says Vocab's clips (assets/vocab-audio) say the right words, with the
// VOICEVOX engine in vendor/voicevox:
//
//   electron tests/vocab-audio-voice-check.js          every clip's reading and
//                                                     length, and 300 clips' sound
//   electron tests/vocab-audio-voice-check.js --all    every clip's sound too (slow)
// (npm run test:vocab-audio runs it after tests/vocab-audio-e2e.js)
//
// For every line Vocab says (scripts/lib/vocab-audio-lines.js):
// 1. VOICEVOX's reading of what the clip was made from matches the card's
//    furigana (where it reads the kanji otherwise, the clip says the
//    furigana, and that reading must match);
// 2. the clip lasts as long as VOICEVOX says that line lasts (its audio
//    query), so no clip holds another line's audio;
// 3. for a sample (or --all), the clip sounds like VOICEVOX saying the line
//    now: their loudness, in 20 ms steps, rises and falls together.
// Not part of npm test: it needs the engine. tests/vocab-audio-unit.js checks
// that every line has its clip.

const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { isSingleKana, voiceSingleKana } = require("../src/main/voicevox.js");
const { readWav } = require("../scripts/lib/audio-clips.js");
const { startEngine } = require("../scripts/lib/voicevox-client.js");
const lines = require("../scripts/lib/vocab-audio-lines.js");
const vocabAudio = require("../src/shared/vocab-audio.js");

const ROOT = path.join(__dirname, "..");
const ALL = process.argv.includes("--all");
const SAMPLE = 300;
// VOICEVOX's audio is whole frames, so a clip may differ from the query's
// sum of sound lengths by a few milliseconds a sound.
const LENGTH_SLACK = (seconds) => Math.max(0.06, seconds * 0.03);
const MATCH = 0.9;

function envelope(samples, sampleRate) {
  const step = Math.round(0.02 * sampleRate);
  const out = [];
  for (let at = 0; at + step <= samples.length; at += step) {
    let sum = 0;
    for (let index = at; index < at + step; index += 1) sum += samples[index] * samples[index];
    out.push(Math.sqrt(sum / step));
  }
  return out;
}

function correlation(a, b) {
  const length = Math.min(a.length, b.length);
  if (length < 2) return 0;
  const mean = (values) => values.slice(0, length).reduce((sum, value) => sum + value, 0) / length;
  const [ma, mb] = [mean(a), mean(b)];
  let top = 0;
  let sa = 0;
  let sb = 0;
  for (let index = 0; index < length; index += 1) {
    top += (a[index] - ma) * (b[index] - mb);
    sa += (a[index] - ma) ** 2;
    sb += (b[index] - mb) ** 2;
  }
  return sa && sb ? top / Math.sqrt(sa * sb) : 0;
}

// The clip's samples, decoded by Chromium as the app plays it.
async function decode(window, file) {
  const b64 = fs.readFileSync(file).toString("base64");
  const decoded = await window.webContents.executeJavaScript(`(async () => {
    const bytes = Uint8Array.from(atob(${JSON.stringify(b64)}), (c) => c.charCodeAt(0));
    const context = new OfflineAudioContext(1, 1, 48000);
    const buffer = await context.decodeAudioData(bytes.buffer);
    const samples = buffer.getChannelData(0);
    let text = "";
    const raw = new Uint8Array(samples.buffer);
    for (let index = 0; index < raw.length; index += 1) text += String.fromCharCode(raw[index]);
    return { sampleRate: buffer.sampleRate, data: btoa(text) };
  })()`);
  const raw = Buffer.from(decoded.data, "base64");
  return { sampleRate: decoded.sampleRate, samples: new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4) };
}

app.disableHardwareAcceleration();
app.setPath("userData", fs.mkdtempSync(path.join(os.tmpdir(), "skoura-vocab-audio-check-")));
app.whenReady().then(async () => {
  let engine = null;
  const problems = [];
  try {
    const wanted = lines.vocabLines();
    const step = ALL ? 1 : Math.max(1, Math.floor(wanted.length / SAMPLE));
    engine = await startEngine();
    const page = path.join(app.getPath("userData"), "check.html");
    fs.writeFileSync(page, "<!doctype html><title>vocab audio check</title>");
    const window = new BrowserWindow({ show: false });
    await window.loadFile(page);
    let fromKana = 0;
    let heard = 0;
    let worstLength = 0;
    let worstMatch = 1;
    const started = Date.now();
    for (const [index, line] of wanted.entries()) {
      const where = `${line.key} "${line.text}" (${line.uses[0]})`;
      const file = path.join(ROOT, vocabAudio.FOLDER, `${line.key}.ogg`);
      if (!vocabAudio.has(line.key) || !fs.existsSync(file)) { problems.push(`${where}: no clip`); continue; }
      let said;
      try {
        said = await lines.sayFor(line, (text) => engine.query(line.voice, text));
      } catch (error) {
        problems.push(`${where}: ${error.message}`);
        continue;
      }
      if (said.fromKana) fromKana += 1;
      const query = said.query;
      if (isSingleKana(said.say)) voiceSingleKana(query, line.voice);
      query.speedScale = line.speed;
      const expected = lines.queryLength(query);
      const length = vocabAudio.CLIPS[line.key];
      const off = Math.abs(length - expected);
      worstLength = Math.max(worstLength, off / Math.max(expected, 0.01));
      if (off > LENGTH_SLACK(expected)) problems.push(`${where}: the clip lasts ${length} s, but VOICEVOX says it in ${expected.toFixed(2)} s`);
      if (index % step === 0) {
        const fresh = readWav(await engine.synthesize(line.voice, query));
        const clip = await decode(window, file);
        const match = correlation(envelope(clip.samples, clip.sampleRate), envelope(fresh.samples, fresh.sampleRate));
        const lengths = [clip.samples.length / clip.sampleRate, fresh.samples.length / fresh.sampleRate];
        heard += 1;
        worstMatch = Math.min(worstMatch, match);
        if (match < MATCH) problems.push(`${where}: doesn't sound like VOICEVOX saying it (match ${match.toFixed(2)})`);
        if (Math.abs(lengths[0] - lengths[1]) > 0.03) problems.push(`${where}: decodes to ${lengths[0].toFixed(2)} s; VOICEVOX's is ${lengths[1].toFixed(2)} s`);
      }
      if ((index + 1) % 500 === 0) process.stdout.write(`${index + 1}/${wanted.length} checked (${((Date.now() - started) / 60000).toFixed(1)} min)\n`);
    }
    window.destroy();
    console.log(`${wanted.length} clips: readings checked against the furigana (${fromKana} said from the furigana, as VOICEVOX misreads the kanji), lengths within ${(worstLength * 100).toFixed(1)}% of VOICEVOX's; ${heard} heard against VOICEVOX now, the least alike at ${worstMatch.toFixed(3)}.`);
  } catch (error) {
    problems.push(error.stack || error.message);
  }
  engine?.stop?.();
  if (problems.length) {
    console.error(`Vocab audio check FAILED (${problems.length}):\n  ${problems.slice(0, 80).join("\n  ")}`);
    app.exit(1);
  } else {
    console.log("Vocab audio check passed.");
    app.exit(0);
  }
});
