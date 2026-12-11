"use strict";

// Everything the app says outside Vocab, made ahead (npm run speech-audio,
// assets/speech-audio): every Grammar listen button at both its speeds,
// Kanji's words, readings and example sentences, Kana's sounds and the
// Settings sample, in both voices, has its clip (its own, or Vocab's); no
// clip says a speaker's label; each clip is a whole Ogg Opus file as long as
// the manifest says; nothing is left over; and the app asks for exactly the
// voice, speed and text the clips were made for. What each clip says is
// checked against VOICEVOX by tests/speech-audio-voice-check.js (it needs the
// engine). No engine runs here.

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const speechAudio = require("../src/shared/speech-audio.js");
const vocabAudio = require("../src/shared/vocab-audio.js");
const japaneseSpeech = require("../src/shared/japanese-speech.js");
const grammarSpeech = require("../src/shared/grammar-speech.js");
const lines = require("../scripts/lib/speech-audio-lines.js");
const { courseSpeech } = require("../scripts/lib/grammar-course.js");
const kanaData = require("../src/shared/kana-data.js");
const folder = path.join(ROOT, speechAudio.FOLDER);
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

const wanted = lines.speechLines();
const VOICES = ["female", "male"];
// Either set's clip: the app asks speech-audio.js, which looks in Vocab's first.
const clipOf = (voice, speed, text) => speechAudio.clipFor(voice, speed, text);
const madeHere = new Set(wanted.map((line) => line.key));
const covered = (voice, speed, text) => madeHere.has(speechAudio.keyFor(voice, speed, text)) || vocabAudio.has(vocabAudio.keyFor(voice, speed, text));

// ---- The speeds: as renderer/japanese-voice.js turns a rate into VOICEVOX's speedScale.
const voiceSource = read("src/renderer/japanese-voice.js");
assert.match(voiceSource, /const RATE = 0\.9;/);
const speedFor = vm.runInNewContext(`const RATE = 0.9; ${/const speedFor = [^\n]+/.exec(voiceSource)[0]}; speedFor`);
const grammarSource = read("src/renderer/grammar-lessons-controller.js");
const LISTEN_RATE = Number(/const LISTEN_RATE = ([0-9.]+);/.exec(grammarSource)[1]);
const LISTEN_SLOW_RATE = Number(/const LISTEN_SLOW_RATE = ([0-9.]+);/.exec(grammarSource)[1]);
assert.deepEqual(lines.GRAMMAR.speeds, [speedFor(LISTEN_RATE), speedFor(LISTEN_SLOW_RATE)], "Grammar's two speeds");
assert.deepEqual(lines.GRAMMAR.speeds, [1, 0.72]);

// ---- Where VOICEVOX misreads a kanji: that word in kana, particles left as
// hiragana (は stays "wa"); digits in a reading are numbers, not dropped.
assert.deepEqual(lines.kanaForKanji("日本で一番大きいまちはとうきょうです。", "にほんでいちばんおおきいまちはとうきょうです。"), [
  "ニホンで一番大きいまちはとうきょうです。",
  "日本でイチバンオオきいまちはとうきょうです。",
  "ニホンでイチバンオオきいまちはとうきょうです。"
]);
assert.deepEqual(lines.kanaForKanji("毎日薬を飲まなくてはなりません。", "まいにちくすりをのまなくてはなりません。").slice(0, 1), ["マイニチクスリを飲まなくてはなりません。"]);
assert.deepEqual(lines.kanaForKanji("こんにちは。", "こんにちは。"), [], "no kanji, nothing to swap");
assert.deepEqual(lines.kanaForKanji("日本です。", "にっぽんだ。"), [], "a reading that doesn't line up gives nothing");
assert.equal(lines.particleSounds({ accent_phrases: [{ moras: [{ text: "マ" }, { text: "チ" }, { text: "ワ" }] }, { moras: [{ text: "エ" }] }] }), 2);
{
  const all = lines.speechLines();
  const sentence = all.find((line) => line.text === "２時間べんきょうしました。");
  assert.equal(sentence.reading, "2じかんべんきょうしました。", "full-width digits in a reading are ASCII, so the check reads them as a number");
  assert.ok(sentence.sentence && !all.find((line) => line.text === "ス").sentence, "sentences are marked; a kana is not");
}
assert.equal(lines.APP_PACE, speedFor(0.9));
const kanaSource = read("src/renderer/kana-controller.js");
assert.match(kanaSource, /const KANA_SPEECH_RATE = 0\.9;/, "Kana at the app's pace");
assert.match(kanaSource, /voice\?\.speak\(spokenKana\(currentKana\.character\), KANA_SPEECH\)/);
const kanjiSource = read("src/renderer/kanji-home-controller.js");
assert.ok(kanjiSource.includes("return voice()?.button(said, { label: label || said, className:"), "Kanji's buttons at the app's pace");
assert.ok(!/voice\(\)\?\.button\([^\n]*rate/.test(kanjiSource), "with no rate of their own");
assert.match(kanjiSource, /voice\(\)\.speak\(spokenWord\(item\.word\), \{ onEnd:/, "Kanji's word after a right reading, at the app's pace");
assert.ok(read("src/renderer/settings-controller.js").includes(`window.JapaneseVoice?.speak("${lines.SETTINGS_SAMPLE.text}");`), "the Settings sample");
// Grammar says each line in its speaker's voice: both voices are made for every line.
assert.match(grammarSource, /voice: line\.speaker === "B" \? other : "",/);

// ---- Every line each place says has a clip, in both voices.
const missing = [];
const need = (where, speed, text) => VOICES.forEach((voice) => {
  // A dialogue is said line by line, as the voice splits it.
  const parts = japaneseSpeech.speakerLines(text);
  const said = parts.some((part) => part.speaker) ? parts.map((part) => part.body) : [text];
  said.forEach((part) => { if (grammarSpeech.hasJapanese(part) && !covered(voice, speed, part.trim())) missing.push(`${where} (${voice}, ${speed}): ${part}`); });
});
let grammarLines = 0;
courseSpeech().forEach((entry) => entry.lines.forEach((line) => {
  grammarLines += 1;
  lines.GRAMMAR.speeds.forEach((speed) => need(entry.where, speed, line.text));
}));
assert.ok(grammarLines > 3500, `Grammar's lines (${grammarLines})`);
// Kana: always 玄野武宏.
assert.match(kanaSource, /const KANA_VOICE = "male";/);
assert.match(kanaSource, /const KANA_SPEECH = { rate: KANA_SPEECH_RATE, voice: KANA_VOICE, system: true };/);
assert.equal(lines.KANA_VOICE, "male");
new Set(kanaData.ALL_KANA.map((item) => lines.spokenKana(item.character))).forEach((kana) => {
  if (!covered("male", lines.APP_PACE, kana)) missing.push(`kana ${kana} (male)`);
});
need("settings", lines.APP_PACE, lines.SETTINGS_SAMPLE.text);
assert.deepEqual(missing.slice(0, 20), [], `${missing.length} line(s) have no clip`);
const places = new Map();
wanted.forEach((line) => line.places.forEach((place) => places.set(place, (places.get(place) || 0) + 1)));
for (const place of ["grammar-lessons", "grammar-checks", "grammar-exams", "grammar-dictionary", "kanji-readings", "kanji-sentences", "kana", "settings"]) {
  assert.ok(places.get(place) > 0, `no clips for ${place}`);
}
assert.equal(wanted.filter((line) => line.places.has("kana")).length, 104, "104 kana sounds");
assert.ok(wanted.filter((line) => line.places.has("kana")).every((line) => line.voice === "male"), "in 玄野武宏's voice");

// ---- No clip ever says a speaker's label.
const labelled = wanted.filter((line) => japaneseSpeech.hasLabels(line.text) || /(^|[\s。！？」])[A-Za-zＡ-Ｚａ-ｚ][ \t　]*[:：「]/u.test(line.text) || /[A-Za-zＡ-Ｚａ-ｚ]/u.test(line.text));
assert.deepEqual(labelled.map((line) => `${line.text} (${line.uses[0]})`), [], "a clip would say a label (or a Latin letter)");
// The Kanji dialogues borrowed from Grammar are said line by line.
const dialogues = wanted.filter((line) => line.uses.some((use) => /^kanji sentence .* line 2$/.test(use)));
assert.ok(dialogues.length > 0, "Kanji's Grammar dialogues are split");

// ---- Every line has its clip, and nothing else is there. The clips are not
// in git (npm run speech-audio makes them; VOICEVOX needed): with no
// assets/speech-audio folder at all only the list is checked here, and the
// installer build stops instead (scripts/lib/clip-check.js).
const made = fs.existsSync(folder);
const unlisted = wanted.filter((line) => !speechAudio.has(line.key));
assert.deepEqual(unlisted.slice(0, 20).map((line) => `${line.key} ${line.text} (${line.uses[0]})`), [], `${unlisted.length} lines without a clip in the list: run npm run speech-audio`);
const absent = made ? wanted.filter((line) => !fs.existsSync(path.join(folder, `${line.key}.ogg`))) : [];
assert.deepEqual(absent.slice(0, 20).map((line) => `${line.key} ${line.text} (${line.uses[0]})`), [], `${absent.length} lines without a clip: run npm run speech-audio`);
assert.deepEqual(Object.keys(speechAudio.CLIPS).filter((key) => !madeHere.has(key)), [], "clips in the list that no line uses");
assert.ok(/^assets\/speech-audio\/\r?$/m.test(read(".gitignore")), "assets/speech-audio is git-ignored");
assert.ok(read("scripts/lib/clip-check.js").includes('folder: "assets/speech-audio"'), "the installer build checks the speech clips");
if (made) assert.deepEqual(fs.readdirSync(folder).filter((file) => !madeHere.has(file.replace(/\.ogg$/, ""))), [], "files in assets/speech-audio that no line uses");
assert.ok(wanted.every((line) => !vocabAudio.has(line.key)), "a clip Vocab has is not made twice");
const first = wanted[0];
assert.equal(clipOf(first.voice, first.speed, first.text), `../${speechAudio.FOLDER}/${first.key}.ogg`);

// The installer carries them; the app loads the list (after Vocab's, before
// the code that reads it) as a section that speaks opens, not at start-up.
const builder = read("scripts/electron-builder.config.cjs");
assert.ok(builder.includes('"assets/**/*"') && !builder.includes("assets/speech-audio"), "assets/speech-audio ships in the installer");
const loader = read("src/renderer/feature-loader.js");
const clipScripts = /const SPEECH_CLIP_SCRIPTS = \[([^\]]+)\]/.exec(loader)?.[1].match(/"[^"]+"/g).map((file) => JSON.parse(file)) || [];
assert.ok(clipScripts.indexOf("shared/vocab-audio.js") < clipScripts.indexOf("shared/speech-audio-data.js")
  && clipScripts.indexOf("shared/speech-audio-data.js") < clipScripts.indexOf("shared/speech-audio.js"), "the list loads after Vocab's, before its code");
assert.ok(!read("src/index.html").includes("shared/speech-audio"), "not at start-up");

// ---- Each clip is a whole Ogg Opus file, as long as the list says.
function oggLength(buffer) {
  assert.equal(buffer.toString("ascii", 0, 4), "OggS");
  assert.equal(buffer.toString("ascii", 28, 36), "OpusHead");
  const preSkip = buffer.readUInt16LE(28 + 10);
  const last = buffer.lastIndexOf(Buffer.from("OggS"));
  assert.ok(buffer[last + 5] & 0x04, "the file ends with its last page");
  const granule = Number(buffer.readBigUInt64LE(last + 6));
  return (granule - preSkip) / 48000;
}
let bytes = 0;
let seconds = 0;
const byVoice = { female: 0, male: 0 };
for (const line of made ? wanted : []) {
  const file = fs.readFileSync(path.join(folder, `${line.key}.ogg`));
  const length = oggLength(file);
  assert.ok(Math.abs(length - speechAudio.CLIPS[line.key]) <= 0.02, `${line.key} lasts ${length.toFixed(2)} s, not ${speechAudio.CLIPS[line.key]} s`);
  assert.ok(length > 0.2 && length < 60, `${line.key}: ${length} s`);
  bytes += file.length;
  byVoice[line.voice] += file.length;
  seconds += length;
}

const mb = (value) => (value / 1024 / 1024).toFixed(1);
process.stdout.write(made
  ? `Speech audio tests passed (${wanted.length} clips, ${(seconds / 60).toFixed(1)} minutes, ${mb(bytes)} MB: female ${mb(byVoice.female)}, male ${mb(byVoice.male)})\n`
  : `Speech audio tests passed for the list (${wanted.length} clips); the clips are not made here (npm run speech-audio)\n`);
