"use strict";

// Every line Vocab says aloud, worked out exactly as the app works it out,
// for scripts/build-vocab-audio.js (which makes their clips) and the audits
// (tests/vocab-audio-unit.js, tests/vocab-audio-voice-check.js).
//
//   Deck card (vocab-home-controller.js audioButton): the Word and Sentence
//   buttons, at 90% speed in the voice chosen in Settings → Reading & audio
//   (四国めたん or 玄野武宏): voices "female" and "male", speedScale 0.9.
//   Practice, Listening rounds (vocab-practice-controller.js spokenFor): the
//   word as its unit writes it, in the voice chosen in Settings → Reading &
//   audio, at the app's own pace: voices "female" and "male", speedScale 1.
//
// Each line has the text the app passes to the voice (its clip's name comes
// from it), the reading its furigana give, and what VOICEVOX is given to say:
// the text itself, or its reading in katakana where VOICEVOX would misread
// the kanji (decided by the build and the audit, with sayFor).

const path = require("path");

const shared = (name) => require(path.join(__dirname, "..", "..", "src", "shared", name));
const course = shared("vocab-course.js");
const spelling = shared("vocab-spelling.js");
const deckCards = shared("vocab-deck-cards.js");
const player = shared("vocab-lesson-player.js");
const speech = shared("japanese-speech.js");
const home = shared("vocab-home.js");
const practice = shared("vocab-practice.js");
const vocabAudio = shared("vocab-audio.js");

const CARD = Object.freeze({ voices: Object.freeze(["female", "male"]), speed: 0.9 });
const PRACTICE = Object.freeze({ voices: Object.freeze(["female", "male"]), speed: 1 });

// Grammar's markup ([漢字|かんじ], {…}) as its furigana read it.
const readingOf = (markup) => String(markup ?? "").replace(/\[([^|\]]*)\|([^\]]*)\]/gu, "$2").replace(/[{}]/gu, "");

// Where each word is taught, as Practice places it once every word is learned.
function practicePlaces() {
  const everything = () => ({ met: true, knows: true, learned: true, readsKanji: true });
  const rows = [
    ...home.unitRows(course, everything, { testPassed: () => true, unlockAll: true }),
    ...home.collectionRows(course, everything)
  ];
  const places = new Map();
  practice.groupLearned(home.seenWords(rows, () => true)).forEach((unit) => unit.lessons.forEach((lesson) => lesson.ids.forEach((id) => {
    places.set(id, unit.unitRow);
  })));
  return places;
}

// The lines, one per voice, speed and text (a text two cards share is said once).
function vocabLines() {
  const lines = new Map();
  const add = (voice, speed, text, markup, use, kana = "") => {
    const key = vocabAudio.keyFor(voice, speed, text);
    const known = lines.get(key);
    if (known) {
      if (known.text !== text || known.voice !== voice || known.speed !== speed) throw new Error(`Two lines share the clip name ${key}: "${known.text}" and "${text}".`);
      // One clip can't say two readings (～時 as じ and as とき).
      const reading = /[A-Za-zＡ-Ｚａ-ｚ]/u.test(readingOf(markup)) && kana ? kana : readingOf(markup);
      if (reading !== known.reading) throw new Error(`"${text}" is read ${known.reading} (${known.uses[0]}) and ${reading} (${use}): give the card a wordSay.`);
      known.uses.push(use);
      return;
    }
    // Letters (DVD, Tシャツ) have no furigana: a word's own kana stands in.
    const reading = /[A-Za-zＡ-Ｚａ-ｚ]/u.test(readingOf(markup)) && kana ? kana : readingOf(markup);
    lines.set(key, { key, voice, speed, text, reading, uses: [use] });
  };
  deckCards.CARDS.forEach((card) => {
    const word = course.wordById(card.wordId);
    const written = spelling.spell(word);
    const wordText = deckCards.wordText(card, spelling.plain(written));
    // A word's own reading: wordSay where the card gives one (it is kana).
    const wordMarkup = card.wordSay ? card.wordSay : player.wordMarkup({ ...word, segments: written.segments });
    CARD.voices.forEach((voice) => {
      add(voice, CARD.speed, wordText, wordMarkup, `card ${card.wordId} word`, word.kana);
      add(voice, CARD.speed, deckCards.sentenceText(card), card.markup, `card ${card.wordId} sentence`);
    });
  });
  practicePlaces().forEach((unitRow, id) => {
    const word = course.wordById(id);
    // renderer/vocab-practice-controller.js spokenFor: the card's wordSay first.
    const say = deckCards.cardFor(id)?.wordSay;
    const markup = say || player.wordMarkup({ ...word, segments: spelling.spellInUnit(word, unitRow.unit).segments });
    PRACTICE.voices.forEach((voice) => add(voice, PRACTICE.speed, speech.spokenText(markup), markup, `practice ${id}`, word.kana));
  });
  return [...lines.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

// ---- Does VOICEVOX read it right? ------------------------------------------------

const toKatakana = (text) => String(text).replace(/[ぁ-ゖ]/gu, (char) => String.fromCharCode(char.charCodeAt(0) + 0x60));
const VOWEL = {};
for (const [vowel, row] of Object.entries({
  ア: "アカガサザタダナハバパマヤャラワァ", イ: "イキギシジチヂニヒビピミリィ", ウ: "ウクグスズツヅヌフブプムユュルゥヴ",
  エ: "エケゲセゼテデネヘベペメレェ", オ: "オコゴソゾトドノホボポモヨョロヲォ"
})) for (const char of row) VOWEL[char] = vowel;

// Kana as it sounds: katakana, ー spelled out, おう/えい as long vowels,
// ヲ as オ, ヅ/ヂ as ズ/ジ, anything else (punctuation, ～) gone.
function soundKana(text) {
  const kana = toKatakana(text).replace(/[^ァ-ヴー0-9]/gu, "").replace(/ヲ/gu, "オ").replace(/ヅ/gu, "ズ").replace(/ヂ/gu, "ジ");
  let out = "";
  for (const char of kana) {
    const before = out.at(-1);
    if (char === "ー" && VOWEL[before]) out += VOWEL[before];
    else if (char === "ウ" && VOWEL[before] === "オ") out += "オ";
    else if (char === "イ" && VOWEL[before] === "エ") out += "エ";
    else out += char;
  }
  return out;
}

// VOICEVOX's reading, from its audio query: the moras' kana.
function querySound(query) {
  return soundKana((query?.accent_phrases ?? []).map((phrase) => (phrase.moras || []).map((mora) => mora.text).join("")).join(""));
}

// The furigana's reading against VOICEVOX's. Kana markup doesn't mark the
// particles, so ハ may be heard as ワ and ヘ as エ; digits match any kana.
function readsRight(reading, heard) {
  if (/[A-Za-zＡ-Ｚａ-ｚ]/u.test(reading)) return false;
  const expected = soundKana(reading);
  const pattern = expected.split(/([0-9]+)/u).map((part, index) => (index % 2
    ? "[ァ-ヴ]+?"
    : [...part].map((char) => (char === "ハ" ? "(?:ハ|ワ)" : char === "ヘ" ? "(?:ヘ|エ)" : char.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"))).join(""))).join("");
  return new RegExp(`^${pattern}$`, "u").test(heard);
}

// What VOICEVOX is given for a line: its text, or, where VOICEVOX reads the
// text otherwise than the furigana, the furigana in katakana (so a hiragana
// は isn't heard as the particle). query(text) is the engine's audio query.
async function sayFor(line, query) {
  const first = await query(line.text);
  const heard = querySound(first);
  if (readsRight(line.reading, heard)) return { say: line.text, query: first, heard, fromKana: false };
  const kana = toKatakana(line.reading).replace(/[\s　]+/gu, "");
  const second = await query(kana);
  const heardKana = querySound(second);
  if (readsRight(line.reading, heardKana)) return { say: kana, query: second, heard: heardKana, fromKana: true, misread: heard };
  throw new Error(`VOICEVOX reads "${line.text}" as ${heard} (and its kana as ${heardKana}), but its furigana say ${soundKana(line.reading)}`);
}

// How long VOICEVOX's audio for a query lasts, in seconds, at its speedScale.
function queryLength(query) {
  let seconds = Number(query.prePhonemeLength) || 0;
  (query.accent_phrases || []).forEach((phrase) => {
    [...(phrase.moras || []), ...(phrase.pause_mora ? [phrase.pause_mora] : [])].forEach((mora) => {
      seconds += (Number(mora.consonant_length) || 0) + (Number(mora.vowel_length) || 0);
    });
    // A question (？) ends on a rising mora VOICEVOX adds when it speaks:
    // 0.15 s long.
    if (phrase.is_interrogative) seconds += 0.15;
  });
  seconds += Number(query.postPhonemeLength) || 0;
  return seconds / (Number(query.speedScale) || 1);
}

module.exports = { CARD, PRACTICE, vocabLines, readingOf, soundKana, querySound, readsRight, sayFor, queryLength };
