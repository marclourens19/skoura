"use strict";

// Unit 1's lessons, line by line:
//   SKOURA_VOICEVOX_DIR=<engine folder> node tests/vocab-unit1-voice-check.js [report.json]
// 1. Every line with romaji: the romaji says what the kana and furigana say.
// 2. Every Japanese line, said by VOICEVOX as the app says it (the written
//    text, in the voice its speaker is cast in): heard as its furigana says.
// 3. Every conversation's cast: who speaks in which voice.
// Without an engine (no SKOURA_VOICEVOX_DIR or vendor/voicevox), only 1 and
// 3 run. Not part of npm test: it needs the engine.

const fs = require("fs");
const path = require("path");
const net = require("net");
const { spawn, execFile } = require("child_process");
const engineMod = require("../src/shared/grammar-lessons-engine");
const scenes = require("../src/shared/vocab-scene-lessons-data");
const unit = require("../src/shared/vocab-scene-lessons/unit-01");
const { SPEAKERS, engineExecutable } = require("../src/main/voicevox");
const srs = require("../src/shared/kanji-srs");

const lessonIds = Object.keys(unit.LESSONS);
const reportFile = process.argv[2] || "";

// Every object with Japanese, with where it is and who says it.
const lines = [];
const conversations = [];
function walk(value, lesson, where) {
  if (Array.isArray(value)) {
    // Each moment of a conversation, as the app casts it (castLines).
    const said = value.filter((item) => item && typeof item === "object" && (item.ja || item.context) && (item.label || item.who));
    scenes.momentsOf(said).forEach((speakers) => { if (speakers.length >= 2) conversations.push({ lesson, where, speakers }); });
    value.forEach((item, index) => walk(item, lesson, `${where}[${index}]`));
    return;
  }
  if (!value || typeof value !== "object") return;
  if (typeof value.ja === "string") lines.push({ lesson, where, ja: value.ja, romaji: value.romaji || "", speaker: value.label || value.who || "" });
  Object.entries(value).forEach(([key, child]) => walk(child, lesson, `${where}.${key}`));
}
lessonIds.forEach((id, index) => walk(unit.LESSONS[id], index + 1, id));

const kana = (markup) => {
  const parsed = engineMod.parseMarkup(markup);
  if (!parsed.ok) return null;
  return parsed.runs.flatMap((run) => run.segments).map((segment) => (typeof segment === "string" ? segment : segment.reading)).join("");
};
const toHiragana = (text) => String(text).replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const VOWELS = { a: "あかさたなはまやらわがざだばぱゃぁ", i: "いきしちにひみりぎじぢびぴぃ", u: "うくすつぬふむゆるぐずづぶぷゅっぅ", e: "えけせてねへめれげぜでべぺぇ", o: "おこそとのほもよろをごぞどぼぽょぉ" };
const vowelOf = (c) => Object.keys(VOWELS).find((v) => VOWELS[v].includes(c));
// The sounds of a kana string: kana only, ー as its vowel, long vowels as
// said, particles は へ を as わ え お.
function sounds(text) {
  let out = "";
  for (const c of toHiragana(text)) {
    if (c === "ー") out += { a: "あ", i: "い", u: "う", e: "え", o: "お" }[vowelOf(out.slice(-1))] || "";
    else if (/[ぁ-ゖ]/.test(c)) out += c;
  }
  // Long vowels folded until nothing changes, so おはよう。ううん reads the
  // same whether the engine hears よー or よう before the next う.
  for (let before = ""; before !== out;) {
    before = out;
    out = out
      .replace(/([おこそとのほもよろごぞどぼぽょ])う/g, "$1お")
      .replace(/([えけせてねへめれげぜでべぺ])い/g, "$1え");
  }
  return out
    .replace(/([あかさたなはまやらわがざだばぱゃ])あ/g, "$1あ")
    .replace(/は/g, "わ").replace(/へ/g, "え").replace(/を/g, "お").replace(/ぢ/g, "じ").replace(/づ/g, "ず");
}
// Romaji as kana: macrons as long vowels, the particle spellings kept as
// sounds (wa, e, o), apostrophes and hyphens dropped.
function romajiKana(romaji) {
  const text = String(romaji).toLowerCase()
    .replace(/ō/g, "ou").replace(/ū/g, "uu").replace(/ā/g, "aa").replace(/ē/g, "ee").replace(/ī/g, "ii")
    .replace(/[^a-z' ]/g, " ").replace(/n'/g, "nn").replace(/'/g, "");
  return text.split(/\s+/).filter(Boolean).map((word) => srs.romajiToHiragana(word, { final: true })).join("");
}

// 1. Romaji against kana.
const romajiProblems = [];
const unparsed = [];
lines.forEach((line) => {
  const reading = kana(line.ja);
  if (reading === null) { unparsed.push(`L${line.lesson} ${line.ja}`); return; }
  if (!line.romaji) return;
  const fromRomaji = romajiKana(line.romaji);
  if (/[a-z]/.test(fromRomaji)) { romajiProblems.push(`L${line.lesson} ${line.romaji}: romaji not read as kana (${fromRomaji})`); return; }
  if (sounds(fromRomaji) !== sounds(reading)) romajiProblems.push(`L${line.lesson} ${engineMod.plainText(line.ja)} | ${line.romaji} | kana ${sounds(reading)} vs romaji ${sounds(fromRomaji)}`);
});

// 3. Casts.
const casts = conversations.map((conversation) => {
  const cast = scenes.castVoices(conversation.speakers, "female");
  return { lesson: conversation.lesson, cast: [...cast].map(([name, voice]) => `${name}=${voice ? SPEAKERS[voice]?.character : "(chosen)"}`).join(", ") };
});

const directory = process.env.SKOURA_VOICEVOX_DIR || path.resolve(__dirname, "../vendor/voicevox");
const executable = engineExecutable(directory);
const haveEngine = executable && fs.existsSync(executable);

(async () => {
  const misheard = [];
  let spoken = 0;
  if (haveEngine) {
    const port = await new Promise((resolve) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port: p } = s.address(); s.close(() => resolve(p)); }); });
    const base = `http://127.0.0.1:${port}`;
    const child = spawn(executable, ["--host", "127.0.0.1", "--port", String(port)], { cwd: directory, stdio: "ignore", windowsHide: true });
    const stop = () => execFile("taskkill", ["/pid", String(child.pid), "/T", "/F"], () => {});
    process.on("exit", stop);
    for (let i = 0; i < 240; i += 1) { try { if ((await fetch(`${base}/version`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
    // Each line in the voice its speaker would have in its conversation.
    const voiceFor = new Map();
    conversations.forEach((conversation) => {
      const cast = scenes.castVoices(conversation.speakers, "female");
      cast.forEach((voice, name) => { if (voice && !voiceFor.has(name)) voiceFor.set(name, voice); });
    });
    const seen = new Set();
    for (const line of lines) {
      // As the app says it (shared/japanese-speech.js).
      const text = require("../src/shared/japanese-speech").spokenText(line.ja.replace("{name}", "マイ"));
      const reading = kana(line.ja);
      if (!text.trim() || reading === null || seen.has(text) || line.ja.includes("{name}")) continue;
      seen.add(text);
      const voice = voiceFor.get(scenes.speakerName(line.speaker)) || "female";
      const query = await (await fetch(`${base}/audio_query?text=${encodeURIComponent(text)}&speaker=${SPEAKERS[voice].id}`, { method: "POST" })).json();
      const heard = sounds(query.accent_phrases.map((phrase) => phrase.moras.map((mora) => mora.text).join("")).join(""));
      spoken += 1;
      if (heard !== sounds(reading)) misheard.push(`L${line.lesson} ${text} | heard ${heard} | furigana ${sounds(reading)}`);
    }
    stop();
  }
  const report = { lines: lines.length, conversations: conversations.length, unparsed, romajiProblems, engine: haveEngine, spoken, misheard, casts };
  if (reportFile) fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
  process.stdout.write(`${JSON.stringify({ lines: report.lines, conversations: report.conversations, unparsed: unparsed.length, romajiProblems: romajiProblems.length, spoken, misheard: misheard.length }, null, 2)}\n`);
  setTimeout(() => process.exit(0), 300);
})();
