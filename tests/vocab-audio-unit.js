"use strict";

// Vocab's clips made ahead (npm run vocab-audio, assets/vocab-audio):
// every Deck card's word and sentence, and every word Practice's Listening
// rounds say, in either voice, has its clip; each clip is a whole Ogg Opus
// file as long as the manifest says; nothing is left over; and the app asks
// for exactly the voice, speed and text the clips were made for. What each
// clip says is checked against VOICEVOX by tests/vocab-audio-voice-check.js
// (it needs the engine). No engine runs here.

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const vocabAudio = require("../src/shared/vocab-audio.js");
const lines = require("../scripts/lib/vocab-audio-lines.js");
const deckCards = require("../src/shared/vocab-deck-cards.js");
const folder = path.join(ROOT, vocabAudio.FOLDER);
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

// ---- The reading check the build and the audit use.
assert.ok(lines.readsRight("きょうはいいてんきです。", "キョオワイイテンキデス"), "the particle は may be heard as ワ");
assert.ok(lines.readsRight("はは", "ハハ"), "and は in a word as ハ");
assert.ok(lines.readsRight("がっこうへいきます", lines.soundKana("ガッコーエイキマス")), "the particle へ as エ");
assert.ok(!lines.readsRight("ひま", "イトマ"), "a misread kanji fails");
assert.ok(lines.readsRight("ディーブイディー", "ディイブイディイ"), "ー is its vowel");
assert.ok(!lines.readsRight("DVD", "ディイブイディイ"), "letters are never taken as read right");
assert.equal(lines.queryLength({ prePhonemeLength: 0.1, postPhonemeLength: 0.1, speedScale: 0.5, accent_phrases: [{ moras: [{ consonant_length: 0.05, vowel_length: 0.1 }], pause_mora: { vowel_length: 0.2 } }] }), 1.1);
assert.equal(lines.queryLength({ prePhonemeLength: 0, postPhonemeLength: 0, speedScale: 1, accent_phrases: [{ moras: [{ vowel_length: 0.1 }], is_interrogative: true }] }), 0.25, "a question's rising end counts");

// ---- Which lines: the card rule, and Practice at the app's pace.
const wanted = lines.vocabLines();
assert.equal(deckCards.CARDS.length, 1261, "the Skoura N5 deck");
const cardLines = wanted.filter((line) => line.uses.some((use) => use.startsWith("card ")));
const practiceLines = wanted.filter((line) => line.uses.some((use) => use.startsWith("practice ")));
deckCards.CARDS.forEach((card) => {
  for (const part of ["word", "sentence"]) {
    assert.ok(cardLines.some((line) => line.uses.includes(`card ${card.wordId} ${part}`)), `${card.wordId}: no ${part} line`);
  }
  assert.ok(cardLines.some((line) => line.text === deckCards.sentenceText(card)), `${card.wordId}: the sentence clip says the card's sentence`);
});
assert.ok(cardLines.every((line) => line.speed === 0.9), "every card line is at 90% speed");
for (const voice of ["female", "male"]) {
  deckCards.CARDS.forEach((card) => {
    for (const part of ["word", "sentence"]) {
      assert.ok(cardLines.some((line) => line.voice === voice && line.uses.includes(`card ${card.wordId} ${part}`)), `${card.wordId}: no ${part} line in the ${voice} voice`);
    }
  });
}
for (const voice of ["female", "male"]) {
  assert.ok(practiceLines.filter((line) => line.voice === voice && line.speed === 1).length >= 1200, `Practice's words in the ${voice} voice`);
}
assert.ok(wanted.every((line) => line.reading && !/[A-Za-z]/.test(line.reading)), "every line has a kana reading to check it by");

// The app asks for what the clips were made for.
const home = read("src/renderer/vocab-home-controller.js");
assert.match(home, /const AUDIO_RATE = 0\.81;/, "the card's rate (0.81 of the usual 0.9 = speedScale 0.9)");
assert.match(home, /const voice = \{ rate: AUDIO_RATE \};/, "the card speaks in the voice chosen in Settings");
assert.match(home, /JapaneseVoice\?\.speak\?\.\(text, voice\)/);
assert.match(home, /JapaneseVoice\?\.prefetch\?\.\(\[text\], voice\)/, "the card's clips load as it's drawn");
assert.match(home, /audioButton\("Word", cardWordText\(card\)\), audioButton\("Sentence", root\.VocabDeckCards\.sentenceText\(card\)\)/);
assert.match(home, /return deckCards\.wordText\(card, spelling\.plain\(spelling\.spell\(course\.wordById\(card\.wordId\)\)\)\);/);
assert.match(home, /if \(card && deckSettings\(\)\.autoplay\) root\.JapaneseVoice\?\.speak\?\.\(cardWordText\(card\), \{ rate: AUDIO_RATE \}\);/, "autoplay says the Word button's line");
const practiceSource = read("src/renderer/vocab-practice-controller.js");
assert.ok(practiceSource.includes("root.JapaneseVoice?.speak(spokenFor(round.current.id));"), "Practice says the word in the chosen voice at the usual pace");
assert.match(practiceSource, /const say = root\.VocabDeckCards\?\.cardFor\?\.\(id\)\?\.wordSay;\s+if \(say\) return say;/, "Practice says a word as its card reads it");
// Words written alike but read differently each have their own clip.
for (const [a, b] of [["n5-ji", "n5-toki"], ["n5-jin", "n5-nin"], ["n5-kyuu", "n5-ku"], ["n5-juu", "n5-wotoo"], ["n5-juu-2", "n5-chuu"], ["vocab-ka-tuesday", "kanji-foundation-hi"], ["n5-kata", "vocab-hou"]]) {
  const clip = (id) => practiceLines.find((line) => line.voice === "female" && line.uses.includes(`practice ${id}`));
  assert.ok(clip(a) && clip(b) && clip(a).key !== clip(b).key && clip(a).reading !== clip(b).reading, `${a} and ${b} are said apart`);
}
const voiceSource = read("src/renderer/japanese-voice.js");
assert.match(voiceSource, /const RATE = 0\.9;/);
const speedFor = vm.runInNewContext(`const RATE = 0.9; ${/const speedFor = [^\n]+/.exec(voiceSource)[0]}; speedFor`);
assert.equal(speedFor(0.81), lines.CARD.speed);
assert.equal(speedFor(0.9), lines.PRACTICE.speed);
// The clip lists load before a section that speaks is shown (Kanji and
// Grammar use Vocab's clips too): Vocab's list, then everyone else's, each
// before the code that reads it, once, and never with Today at start-up.
const page = read("src/index.html");
const loader = read("src/renderer/feature-loader.js");
const clipScripts = /const SPEECH_CLIP_SCRIPTS = \[([^\]]+)\]/.exec(loader)?.[1].match(/"[^"]+"/g).map((file) => JSON.parse(file)) || [];
assert.deepEqual(clipScripts, ["shared/vocab-audio-data.js", "shared/vocab-audio.js", "shared/speech-audio-data.js", "shared/speech-audio.js"], "the app loads the clip lists in order");
assert.deepEqual(JSON.parse(/const SPEAKING_VIEWS = (\[[^\]]+\])/.exec(loader)[1]), ["kana", "vocab", "kanji", "grammar", "exam", "settings"], "with every section that speaks");
assert.ok(clipScripts.every((file) => !page.includes(file)) && page.includes('<script src="renderer/japanese-voice.js"></script>'), "not at start-up");
assert.ok(loader.split('"shared/vocab-audio.js"').length === 2, "and only once");

// The installer carries them.
const builder = read("scripts/electron-builder.config.cjs");
assert.ok(builder.includes('"assets/**/*"') && !builder.includes("assets/vocab-audio"), "assets/vocab-audio ships in the installer");

// ---- Every line has its clip, and nothing else is there. The clips are not
// in git (npm run vocab-audio makes them; VOICEVOX needed): with no
// assets/vocab-audio folder at all only the list is checked here, and the
// installer build stops instead (scripts/lib/clip-check.js).
const made = fs.existsSync(folder);
const unlisted = wanted.filter((line) => !vocabAudio.has(line.key));
assert.deepEqual(unlisted.map((line) => `${line.key} ${line.text} (${line.uses[0]})`), [], "lines without a clip in the list: run npm run vocab-audio");
const missing = made ? wanted.filter((line) => !fs.existsSync(path.join(folder, `${line.key}.ogg`))) : [];
assert.deepEqual(missing.map((line) => `${line.key} ${line.text} (${line.uses[0]})`), [], "lines without a clip: run npm run vocab-audio");
const keys = new Set(wanted.map((line) => line.key));
assert.deepEqual(Object.keys(vocabAudio.CLIPS).filter((key) => !keys.has(key)), [], "clips in the list that no line uses");
if (made) assert.deepEqual(fs.readdirSync(folder).filter((file) => !keys.has(file.replace(/\.ogg$/, ""))), [], "files in assets/vocab-audio that no line uses");
assert.equal(vocabAudio.clipFor(cardLines[0].voice, cardLines[0].speed, cardLines[0].text), `../${vocabAudio.FOLDER}/${cardLines[0].key}.ogg`);
// The clips stay out of git; the installer build and its check stop without them.
assert.ok(/^assets\/vocab-audio\/\r?$/m.test(read(".gitignore")), "assets/vocab-audio is git-ignored");
assert.ok(read("scripts/lib/clip-check.js").includes('folder: "assets/vocab-audio"'), "the installer build checks Vocab's clips");

// ---- Each clip is a whole Ogg Opus file, as long as the list says.
function oggLength(buffer) {
  assert.equal(buffer.toString("ascii", 0, 4), "OggS");
  assert.equal(buffer.toString("ascii", 28, 36), "OpusHead");
  const preSkip = buffer.readUInt16LE(28 + 10);
  // The last page: its granule is where the audio ends.
  const last = buffer.lastIndexOf(Buffer.from("OggS"));
  assert.ok(buffer[last + 5] & 0x04, "the file ends with its last page");
  const granule = Number(buffer.readBigUInt64LE(last + 6));
  return (granule - preSkip) / 48000;
}
let bytes = 0;
let seconds = 0;
for (const line of made ? wanted : []) {
  const file = fs.readFileSync(path.join(folder, `${line.key}.ogg`));
  const length = oggLength(file);
  assert.ok(Math.abs(length - vocabAudio.CLIPS[line.key]) <= 0.02, `${line.key} lasts ${length.toFixed(2)} s, not ${vocabAudio.CLIPS[line.key]} s`);
  assert.ok(length > 0.2 && length < 15, `${line.key}: ${length} s`);
  bytes += file.length;
  seconds += length;
}

process.stdout.write(made
  ? `Vocab audio tests passed (${wanted.length} clips, ${(seconds / 60).toFixed(1)} minutes, ${(bytes / 1024 / 1024).toFixed(1)} MB)\n`
  : `Vocab audio tests passed for the list (${wanted.length} clips); the clips are not made here (npm run vocab-audio)\n`);
