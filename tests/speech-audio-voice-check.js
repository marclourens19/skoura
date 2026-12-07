"use strict";

// Checks the clips in assets/speech-audio say the right words, with the
// VOICEVOX engine in vendor/voicevox:
//
//   electron tests/speech-audio-voice-check.js        every clip's reading and
//                                                    length, every kana's
//                                                    voicing, and 300 clips' sound
//   electron tests/speech-audio-voice-check.js --all  every clip's sound too (slow)
// (npm run test:speech-audio runs it after tests/speech-audio-e2e.js)
//
// For every line (scripts/lib/speech-audio-lines.js):
// 1. VOICEVOX's reading of what the clip was made from matches the line's
//    furigana (or, for Grammar's lines VOICEVOX reads otherwise, is what the
//    app says live; these are counted), and never says a speaker's label:
//    no reading starts with A or B said as letters (エー, ビー) where the
//    furigana don't;
// 2. the clip lasts as long as VOICEVOX says that line lasts, so no clip
//    holds another line's audio;
// 3. every kana clip is voiced, not breathed: at least VOICED_KANA seconds of
//    pitched sound, at speaking level;
// 4. for a sample (or --all), the clip sounds like VOICEVOX saying the line
//    now: their loudness, in 20 ms steps, rises and falls together.
// Not part of npm test: it needs the engine. tests/speech-audio-unit.js
// checks that every line has its clip.

const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { isSingleKana, voiceSingleKana } = require("../src/main/voicevox.js");
const { readWav } = require("../scripts/lib/audio-clips.js");
const { startEngine } = require("../scripts/lib/voicevox-client.js");
const { sayLine, level } = require("../scripts/lib/clip-builder.js");
const vocabLines = require("../scripts/lib/vocab-audio-lines.js");
const lines = require("../scripts/lib/speech-audio-lines.js");
const speechAudio = require("../src/shared/speech-audio.js");

const ROOT = path.join(__dirname, "..");
const ALL = process.argv.includes("--all");
const SAMPLE = 300;
// The audio query's sum of mora lengths runs up to 0.07 s longer than what
// VOICEVOX synthesizes for some lines (measured 7 Dec); another line's audio
// would be off by far more.
const LENGTH_SLACK = (seconds) => Math.max(0.1, seconds * 0.03);
const MATCH = 0.9;
// A kana is heard as a voice, not a breath, with this much pitched sound.
// Kana are short by design (voiceSingleKana v3): the
// approved clips hold 0.10-0.14 s; a breathed one holds next to none.
const VOICED_KANA = 0.08;
const LOUD_KANA = 0.3;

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

// Seconds of pitched (voiced) sound: 20 ms frames loud enough to count whose
// autocorrelation finds a pitch between 70 and 450 Hz.
function voicedSeconds(samples, rate) {
  const frame = Math.round(rate * 0.02);
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  let voiced = 0;
  for (let at = 0; at + frame * 2 < samples.length; at += frame) {
    let energy = 0;
    for (let index = 0; index < frame; index += 1) energy += samples[at + index] ** 2;
    if (Math.sqrt(energy / frame) < 0.06 * Math.max(peak, 0.05)) continue;
    let best = 0;
    for (let lag = Math.floor(rate / 450); lag <= Math.floor(rate / 70); lag += 1) {
      let top = 0;
      let a = 0;
      let b = 0;
      for (let index = 0; index < frame; index += 1) {
        const x = samples[at + index];
        const y = samples[at + index + lag];
        top += x * y;
        a += x * x;
        b += y * y;
      }
      best = Math.max(best, top / Math.sqrt(a * b + 1e-12));
    }
    if (best > 0.6) voiced += 0.02;
  }
  return { voiced, peak };
}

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

const grammarOnly = (line) => [...line.places].every((place) => place.startsWith("grammar"));
// A or B said as a letter.
const LETTER_SOUND = /^(?:エー|エエ|ビー|ビイ)/u;

app.disableHardwareAcceleration();
app.setPath("userData", fs.mkdtempSync(path.join(os.tmpdir(), "skoura-speech-audio-check-")));
app.whenReady().then(async () => {
  let engine = null;
  const problems = [];
  try {
    const wanted = lines.speechLines();
    const step = ALL ? 1 : Math.max(1, Math.floor(wanted.length / SAMPLE));
    engine = await startEngine();
    const page = path.join(app.getPath("userData"), "check.html");
    fs.writeFileSync(page, "<!doctype html><title>speech audio check</title>");
    const window = new BrowserWindow({ show: false });
    await window.loadFile(page);
    let fromKana = 0;
    let asIs = 0;
    let heard = 0;
    let kana = 0;
    let quietestKana = Infinity;
    let worstLength = 0;
    let worstMatch = 1;
    const started = Date.now();
    for (const [index, line] of wanted.entries()) {
      const where = `${line.key} "${line.text}" (${line.uses[0]})`;
      const file = path.join(ROOT, speechAudio.FOLDER, `${line.key}.ogg`);
      if (!speechAudio.has(line.key) || !fs.existsSync(file)) { problems.push(`${where}: no clip`); continue; }
      let said;
      try {
        said = await sayLine(engine, line, grammarOnly(line), lines.sayForSpeech);
      } catch (error) {
        problems.push(`${where}: ${error.message}`);
        continue;
      }
      if (said.fromKana) {
        fromKana += 1;
        // Said from its kana, a particle is still "wa" or "e", as in the text.
        const asWritten = await engine.query(line.voice, line.text);
        if (lines.particleSounds(said.query) < lines.particleSounds(asWritten)) problems.push(`${where}: said from "${said.say}", a particle loses its "wa" or "e"`);
      }
      if (said.asIs) asIs += 1;
      const sound = vocabLines.querySound(said.query);
      if (LETTER_SOUND.test(sound) && !LETTER_SOUND.test(vocabLines.soundKana(line.reading))) problems.push(`${where}: VOICEVOX would say a label (${sound})`);
      const query = said.query;
      const single = isSingleKana(said.say);
      if (single) voiceSingleKana(query, line.voice);
      query.speedScale = line.speed;
      const expected = vocabLines.queryLength(query);
      const length = speechAudio.CLIPS[line.key];
      const off = Math.abs(length - expected);
      worstLength = Math.max(worstLength, off / Math.max(expected, 0.01));
      if (off > LENGTH_SLACK(expected)) problems.push(`${where}: the clip lasts ${length} s, but VOICEVOX says it in ${expected.toFixed(2)} s`);
      if (single) {
        const clip = await decode(window, file);
        const { voiced, peak } = voicedSeconds(clip.samples, clip.sampleRate);
        kana += 1;
        quietestKana = Math.min(quietestKana, voiced);
        if (voiced < VOICED_KANA) problems.push(`${where}: only ${voiced.toFixed(2)} s voiced: it comes out as breath`);
        if (peak < LOUD_KANA) problems.push(`${where}: too quiet (peak ${peak.toFixed(2)})`);
      }
      if (index % step === 0) {
        const fresh = readWav(await engine.synthesize(line.voice, query));
        const clip = await decode(window, file);
        const match = correlation(envelope(clip.samples, clip.sampleRate), envelope(level(fresh.samples), fresh.sampleRate));
        const lengths = [clip.samples.length / clip.sampleRate, fresh.samples.length / fresh.sampleRate];
        heard += 1;
        worstMatch = Math.min(worstMatch, match);
        if (match < MATCH) problems.push(`${where}: doesn't sound like VOICEVOX saying it (match ${match.toFixed(2)})`);
        if (Math.abs(lengths[0] - lengths[1]) > 0.03) problems.push(`${where}: decodes to ${lengths[0].toFixed(2)} s; VOICEVOX's is ${lengths[1].toFixed(2)} s`);
      }
      if ((index + 1) % 1000 === 0) process.stdout.write(`${index + 1}/${wanted.length} checked (${((Date.now() - started) / 60000).toFixed(1)} min)\n`);
    }
    window.destroy();
    console.log(`${wanted.length} clips: readings checked against the furigana (${fromKana} said from the furigana, as VOICEVOX misreads the kanji; ${asIs} Grammar lines said as the app says them live), none says a label; lengths within ${(worstLength * 100).toFixed(1)}% of VOICEVOX's; ${kana} kana all voiced (the least ${quietestKana.toFixed(2)} s); ${heard} heard against VOICEVOX now, the least alike at ${worstMatch.toFixed(3)}.`);
  } catch (error) {
    problems.push(error.stack || error.message);
  }
  engine?.stop?.();
  if (problems.length) {
    console.error(`Speech audio check FAILED (${problems.length}):\n  ${problems.slice(0, 80).join("\n  ")}`);
    app.exit(1);
  } else {
    console.log("Speech audio check passed.");
    app.exit(0);
  }
});
