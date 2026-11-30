"use strict";

// The Kanji course spoken by VOICEVOX, as the lessons and reviews say it:
//   SKOURA_VOICEVOX_DIR=<engine folder> node tests/kanji-voicevox-check.js [samples folder]
// Starts the engine (四国めたん, Skoura's voice), then:
// 1. says every word and every word's example sentence the way the app does
//    (kanji-word-notes-data.js spokenText: a word as written unless VOICEVOX
//    would misread it, a sentence as written) and checks each gives audio of
//    a sensible length;
// 2. checks VOICEVOX reads each word as its kana, and each sentence as its
//    furigana: anything else is a misreading the learner would hear;
// 3. for each word, checks its written form is read right unless it is in
//    SPOKEN_FROM_KANA, and counts where saying the kana would have cost pitch.
// With a samples folder, it also saves a few WAV files to listen to.
// Not part of npm test: it needs the engine (vendor/voicevox, about 1 GB).

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const net = require("net");
const { SPEAKER, engineExecutable } = require("../src/main/voicevox");
const foundation = require("../src/shared/kanji-foundation-data");
const srs = require("../src/shared/kanji-srs");
const notes = require("../src/shared/kanji-word-notes-data");

const directory = process.env.SKOURA_VOICEVOX_DIR || path.resolve(__dirname, "../vendor/voicevox");
const samples = process.argv[2] ? path.resolve(process.argv[2]) : "";
const executable = engineExecutable(directory);
if (!executable || !fs.existsSync(executable)) {
  process.stderr.write(`No VOICEVOX engine at ${directory}. Set SKOURA_VOICEVOX_DIR.\n`);
  process.exit(2);
}

// What the app says, as in kanji-home-controller.js.
const spokenWord = (item) => notes.spokenText(item.word, srs.visibleWord(item.word));
const kanaOf = (kana) => String(kana || "").replace(/～/g, "");
const furigana = (markup) => String(markup || "").replace(/\[[^|\]]*\|([^\]]*)\]/g, "$1").replace(/[{}]/g, "");
const writtenMarkup = (markup) => String(markup || "").replace(/\[([^|\]]*)\|[^\]]*\]/g, "$1").replace(/[{}]/g, "");
// The sentence as the app says it (kanji-word-notes-data.js spokenSentence).
const spokenSentence = (markup) => notes.spokenSentence(markup);
// A sentence's sounds, to compare what VOICEVOX says with the furigana:
// hiragana, kana only, ー as the vowel before it, long vowels as said
// (せんせえ), and the particles は, へ and を as わ, え and お. A word misread
// as わ (はは as わわ) can't show here, which is why words are checked on
// their own, strictly.
const VOWELS = { a: "あかさたなはまやらわがざだばぱゃ", i: "いきしちにひみりぎじぢびぴ", u: "うくすつぬふむゆるぐずづぶぷゅっ", e: "えけせてねへめれげぜでべぺ", o: "おこそとのほもよろをごぞどぼぽょ" };
const vowelOf = (c) => Object.keys(VOWELS).find((v) => VOWELS[v].includes(c));
const sounds = (text) => {
  let out = "";
  for (const c of String(text).replace(/[ァ-ヶ]/g, (k) => String.fromCharCode(k.charCodeAt(0) - 0x60))) {
    if (c === "ー") out += { a: "あ", i: "い", u: "う", e: "え", o: "お" }[vowelOf(out.slice(-1))] || "";
    else if (/[ぁ-ゖ]/.test(c)) out += c;
  }
  return out
    .replace(/([おこそとのほもよろごぞどぼぽょ])う/g, "$1お")
    .replace(/([えけせてねへめれげぜでべぺ])い/g, "$1え")
    .replace(/は/g, "わ").replace(/へ/g, "え").replace(/を/g, "お").replace(/ぢ/g, "じ").replace(/づ/g, "ず");
};
const writtenWord = (text) => String(text || "").replace(/～/g, "");

const freePort = () => new Promise((resolve) => {
  const server = net.createServer();
  server.listen(0, "127.0.0.1", () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

(async () => {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const engine = spawn(executable, ["--host", "127.0.0.1", "--port", String(port), "--disable_mutable_api"], { cwd: directory, stdio: "ignore", windowsHide: true });
  const stop = () => { try { process.platform === "win32" ? spawn("taskkill", ["/pid", String(engine.pid), "/T", "/F"], { stdio: "ignore" }) : engine.kill(); } catch (error) { /* already gone */ } };
  process.on("exit", stop);
  const started = Date.now();
  for (;;) {
    try { if ((await fetch(`${base}/version`)).ok) break; } catch (error) { /* not up yet */ }
    if (Date.now() - started > 120000) throw new Error("the engine did not start in 2 minutes");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const version = await (await fetch(`${base}/version`)).text();
  const query = async (text) => (await fetch(`${base}/audio_query?text=${encodeURIComponent(text)}&speaker=${SPEAKER.id}`, { method: "POST" })).json();
  const synthesise = async (text) => {
    const body = await query(text);
    const response = await fetch(`${base}/synthesis?speaker=${SPEAKER.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!response.ok) throw new Error(`synthesis ${response.status}`);
    return { audio: Buffer.from(await response.arrayBuffer()), body };
  };
  // A WAV's length in seconds, from its header.
  const seconds = (wav) => {
    const rate = wav.readUInt32LE(28);
    const dataAt = wav.indexOf("data");
    return dataAt > 0 ? wav.readUInt32LE(dataAt + 4) / rate : 0;
  };
  const moraCount = (body) => body.accent_phrases.reduce((sum, phrase) => sum + phrase.moras.length + (phrase.pause_mora ? 1 : 0), 0);
  // The reading and the accent of each phrase, as "ひとつき/2".
  const shape = (body) => body.accent_phrases.map((phrase) => `${phrase.moras.map((mora) => mora.text).join("")}/${phrase.accent}`).join(" ");
  const reading = (body) => body.accent_phrases.map((phrase) => phrase.moras.map((mora) => mora.text).join("")).join("");
  const katakanaToHiragana = (text) => text.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  // VOICEVOX writes long vowels as it says them (せんせえ, よおび); so does this.
  const said = (kana) => katakanaToHiragana(kana)
    .replace(/([おこそとのほもよろごぞどぼぽょ])う/g, "$1お")
    .replace(/([えけせてねへめれげぜでべぺ])い/g, "$1え");

  const course = srs.buildCourse(foundation.ENTRIES);
  const words = course.items.filter((item) => item.type === "word");
  const lines = new Map();
  words.forEach((item) => {
    lines.set(spokenWord(item), `word ${item.text}`);
    (item.word.alternateReadings || []).forEach((kana) => lines.set(kanaOf(kana), `other reading of ${item.text}`));
    const note = notes.noteFor(item.word.id);
    if (note?.sentence?.ja) lines.set(spokenSentence(note.sentence.ja), `sentence for ${item.text}`);
  });

  // 1. Every line gives audio of a sensible length: about 0.06 to 0.4 s a
  // mora, or up to 0.6 s for a one-mora word (the silence at each end).
  const failures = [];
  let total = 0;
  for (const [line, where] of lines) {
    try {
      const { audio, body } = await synthesise(line);
      const length = seconds(audio);
      const perMora = length / Math.max(1, moraCount(body));
      total += length;
      if (!(length > 0.2 && perMora > 0.06 && perMora < (moraCount(body) === 1 ? 0.6 : 0.4))) failures.push(`${where}: "${line}" lasts ${length.toFixed(2)} s for ${moraCount(body)} morae`);
    } catch (error) {
      failures.push(`${where}: "${line}" failed: ${error.message}`);
    }
  }

  // 2. What the learner hears is the right reading.
  const heardWrong = [];
  for (const item of words) {
    const heard = said(reading(await query(spokenWord(item))));
    if (heard !== said(kanaOf(item.word.kana))) heardWrong.push(`${item.text} (${item.word.kana}): said as ${heard}`);
  }
  // A sentence is heard right when its sounds are its furigana's.
  const sentencesHeardWrong = [];
  for (const item of words) {
    const ja = notes.noteFor(item.word.id)?.sentence?.ja;
    if (!ja) continue;
    const heard = sounds(reading(await query(spokenSentence(ja))));
    const meant = sounds(furigana(ja));
    if (heard !== meant) sentencesHeardWrong.push(`${writtenMarkup(ja)}: said as ${heard}, furigana ${meant}`);
  }

  // 3. The written form against the kana, word by word.
  const writtenMisreadNotListed = [];
  const listedButReadRight = [];
  let pitchSaved = 0;
  for (const item of words) {
    const expected = said(kanaOf(item.word.kana));
    const fromKana = await query(kanaOf(item.word.kana));
    const fromWritten = await query(writtenWord(item.text));
    const listed = notes.SPOKEN_FROM_KANA.has(item.word.id);
    if (said(reading(fromWritten)) !== expected) {
      if (!listed) writtenMisreadNotListed.push(`${item.text} (${item.word.kana}): written form read as ${said(reading(fromWritten))}`);
    } else if (listed) listedButReadRight.push(`${item.text} (${item.word.kana})`);
    else if (shape(fromKana) !== shape(fromWritten)) pitchSaved += 1;
  }

  if (samples) {
    fs.mkdirSync(samples, { recursive: true });
    const byText = (text) => words.find((item) => item.text === text);
    const pick = ["一月", "日本", "雨", "八", "母", "電話", "月曜日"].map((text) => [`${text}.wav`, spokenWord(byText(text))]);
    const sentence = notes.noteFor(byText("一月")?.word.id)?.sentence?.ja;
    if (sentence) pick.push(["sentence-一月.wav", spokenSentence(sentence)]);
    const mother = notes.noteFor(byText("母")?.word.id)?.sentence?.ja;
    if (mother) pick.push(["sentence-母.wav", spokenSentence(mother)]);
    // How the old way, every word from its kana, sounded: 雨 got 飴's pitch,
    // and はち was read わち.
    pick.push(["before-雨-from-kana.wav", "あめ"], ["before-八-from-kana.wav", "はち"]);
    for (const [file, text] of pick) fs.writeFileSync(path.join(samples, file), (await synthesise(text)).audio);
  }

  process.stdout.write(`${JSON.stringify({
    engine: version,
    voice: `${SPEAKER.character} (${SPEAKER.style})`,
    lines: lines.size,
    words: words.length,
    audioMinutes: Number((total / 60).toFixed(1)),
    failures,
    heardWrong,
    sentencesHeardWrong,
    writtenMisreadNotListed,
    listedButReadRight,
    wordsWithBetterPitchAsWritten: pitchSaved
  }, null, 2)}\n`);
  stop();
  process.exit(failures.length || heardWrong.length || sentencesHeardWrong.length || writtenMisreadNotListed.length ? 1 : 0);
})().catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  process.exit(1);
});
