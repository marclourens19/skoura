"use strict";

// Every line the app says aloud outside Vocab, worked out as the app works it
// out, for scripts/build-speech-audio.js (which makes their clips) and the
// audits (tests/speech-audio-unit.js, tests/speech-audio-voice-check.js).
// Vocab's own lines are scripts/lib/vocab-audio-lines.js; a line both say
// (a Kanji word Vocab's Practice also says) uses Vocab's clip.
//
//   Grammar (grammar-lessons-controller.js listenSlot / playListen): every
//   listen button in the lessons, the quick checks, practice and unit tests
//   once answered, Exam Practice's review and the Dictionary (an entry's own
//   example and the lesson examples listed under it), one line per speaker.
//   Each at the app's pace (rate 0.9, speedScale 1) and, for the second
//   click, slower (rate 0.65, speedScale 0.72).
//   Kanji (kanji-home-controller.js listen): words, readings and example
//   sentences (the word's own, and those borrowed from Grammar's lessons),
//   at the app's pace.
//   Kana (kana-controller.js spokenKana): each sound, in katakana, at the
//   app's pace, in 玄野武宏's voice only (Kana always uses it).
//   Settings → Reading & audio: the sample line.
//
// Each line but Kana's is made in both voices of Settings → Reading & audio (Grammar's
// second speaker is the other voice, so both are needed anyway). A dialogue
// is said line by line without its labels ("A:", "Ｂ：", 田中：), exactly as
// renderer/japanese-voice.js speak splits it (japanese-speech.js
// speakerLines), so no clip ever says a label.

const path = require("path");

const shared = (name) => require(path.join(__dirname, "..", "..", "src", "shared", name));
const japaneseSpeech = shared("japanese-speech.js");
const grammarSpeech = shared("grammar-speech.js");
const lessonsEngine = shared("grammar-lessons-engine.js");
const lessonsData = shared("grammar-lessons-data.js");
const grammar = shared("n5-grammar-data.js");
const foundation = shared("kanji-foundation-data.js");
const srs = shared("kanji-srs.js");
const notes = shared("kanji-word-notes-data.js");
const kanaData = shared("kana-data.js");
const vocabAudio = shared("vocab-audio.js");
const { courseSpeech } = require("./grammar-course.js");
const vocabLinesModule = require("./vocab-audio-lines.js");

const VOICES = Object.freeze(["female", "male"]);
// Kana's sounds are always 玄野武宏 (renderer/kana-controller.js KANA_VOICE).
const KANA_VOICE = "male";
// renderer/japanese-voice.js speedFor: a rate as VOICEVOX's speedScale.
const RATE = 0.9;
const speedFor = (rate) => Math.min(2, Math.max(0.5, Math.round((rate / RATE) * 100) / 100));
const GRAMMAR = Object.freeze({ speeds: Object.freeze([speedFor(0.9), speedFor(0.65)]) });
const APP_PACE = speedFor(RATE);
const SETTINGS_SAMPLE = Object.freeze({ text: "こんにちは。いっしょに日本語を勉強しましょう。", reading: "こんにちは。いっしょににほんごをべんきょうしましょう。" });

// Grammar's markup as its furigana read it.
const readingOf = (markup) => String(markup ?? "").replace(/\[([^|\]]*)\|([^\]]*)\]/gu, "$2").replace(/[{}]/gu, "");
const kanaOf = (kana) => String(kana || "").replace(/～/g, "");
// kana-controller.js spokenKana.
const spokenKana = (character) => String(character).replace(/[ぁ-ゖ]/gu, (letter) => String.fromCharCode(letter.charCodeAt(0) + 0x60));

const unitIds = new Set(lessonsData.UNITS.map((unit) => unit.id));
const loadedLessons = () => lessonsEngine.loadLessons(lessonsData.LESSONS, { warn() {}, knownUnit: (id) => unitIds.has(id) });

// grammar-controller.js renderGrammarDetailLessons: up to three lesson
// examples under a Dictionary entry, single lines, shortest first.
function dictionaryExamples(lessons, point) {
  const asRead = (markup) => String(markup || "").replace(/\[([^|\]]+)\|([^\]]+)\]/g, "$2").replace(/[{}\s　。、！？!?.,]/g, "");
  const seen = new Set([asRead(point.furigana?.example)]);
  return lessonsEngine.examplesForPoint(lessons, point.id)
    .map(({ example }) => ({ ja: example.ja, en: example.en, say: example.say, plain: lessonsEngine.plainText(example.ja) }))
    .filter((example) => {
      const key = asRead(example.ja);
      if (seen.has(key) || example.plain.includes("\n")) return false;
      seen.add(key);
      return true;
    })
    .sort((left, right) => (left.plain.length + left.en.length) - (right.plain.length + right.en.length))
    .slice(0, 3);
}

// grammar-lessons-controller.js sentencesForKanji: lesson sentences that
// write a kanji or word, short ones, each once.
function sentencesForKanji(lessons, character, limit) {
  const found = [];
  const seen = new Set();
  const visit = (value) => {
    if (found.length >= limit || !value || typeof value !== "object") return;
    if (typeof value.ja === "string" && typeof value.en === "string") {
      const plain = value.ja.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1").replace(/[^\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/gu, "");
      const written = value.ja.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1");
      const writesIt = [...value.ja.matchAll(/\[([^\]|]+)\|/g)].some((match) => match[1].includes(character))
        || ([...character].length > 1 && /\p{Script=Han}/u.test(character) && written.includes(character));
      if (writesIt && plain.length <= 32 && !seen.has(plain)) {
        seen.add(plain);
        found.push(value);
      }
      return;
    }
    Object.values(value).forEach(visit);
  };
  lessons.forEach(visit);
  return found;
}

// The lines: one per voice, speed and text (a text two places share is said once).
function speechLines() {
  const lines = new Map();
  const vocab = new Map(vocabLinesModule.vocabLines().map((line) => [line.key, line]));
  const sound = (text) => vocabLinesModule.soundKana(text);
  const add = (place, speed, text, written, use, voices = VOICES, sentence = false) => {
    const said = String(text ?? "").trim();
    // Full-width digits as ASCII: the reading check (vocab-audio-lines.js
    // readsRight) lets an ASCII digit match any kana, and drops anything else.
    const reading = String(written ?? "").replace(/[０-９]/gu, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0xfee0));
    if (!said || !grammarSpeech.hasJapanese(said)) return;
    voices.forEach((voice) => {
      const key = vocabAudio.keyFor(voice, speed, said);
      // Vocab has this clip: it plays (speech-audio.js clipFor), if it reads the same.
      const shared = vocab.get(key);
      if (shared) {
        if (sound(shared.reading) !== sound(reading) && !/[A-Za-zＡ-Ｚａ-ｚ0-9０-９]/u.test(reading)) {
          throw new Error(`"${said}" (${use}) is read ${reading}, but Vocab's clip (${shared.uses[0]}) says ${shared.reading}.`);
        }
        return;
      }
      const known = lines.get(key);
      if (known) {
        if (sound(known.reading) !== sound(reading)) throw new Error(`"${said}" is read ${known.reading} (${known.uses[0]}) and ${reading} (${use}).`);
        if (known.uses.length < 8) known.uses.push(use);
        known.places.add(place);
        return;
      }
      lines.set(key, { key, voice, speed, text: said, reading, sentence, uses: [use], places: new Set([place]) });
    });
  };
  // A text as the voice is given it: a dialogue line by line, labels out
  // (renderer/japanese-voice.js partsOf). The reading comes from the markup,
  // split the same way.
  const addSaid = (place, speed, text, markup, use) => {
    const parts = japaneseSpeech.speakerLines(text);
    if (!parts.some((part) => part.speaker)) return add(place, speed, text, readingOf(markup), use, VOICES, true);
    const marked = japaneseSpeech.speakerLines(markup);
    parts.forEach((part, index) => add(place, speed, part.body, readingOf(marked[index]?.body ?? part.body), `${use} line ${index + 1}`, VOICES, true));
  };

  // ---- Grammar: every listen button, at both speeds.
  const addGrammar = (place, where, markup, say) => {
    grammarSpeech.speechLines(markup, say).forEach((line, index) => GRAMMAR.speeds.forEach((speed) => (
      addSaid(place, speed, line.text, line.reading, `${where}${index ? ` line ${index + 1}` : ""}`))));
  };
  const lessons = loadedLessons();
  courseSpeech().forEach((entry) => {
    const place = entry.where.startsWith("dictionary") ? "grammar-dictionary"
      : / (quiz|practice) /.test(entry.where) || entry.where.startsWith("unit test") ? "grammar-checks"
        : entry.where.startsWith("lesson") ? "grammar-lessons" : "grammar-exams";
    entry.lines.forEach((line, index) => GRAMMAR.speeds.forEach((speed) => (
      addSaid(place, speed, line.text, line.reading, `${entry.where}${index ? ` line ${index + 1}` : ""}`))));
  });
  grammar.POINTS.forEach((point) => dictionaryExamples(lessons, point).forEach((example, index) => (
    addGrammar("grammar-dictionary", `dictionary ${point.id} example ${index + 1}`, example.ja, example.say))));

  // ---- Kanji: words, readings, example sentences.
  const course = srs.buildCourse(foundation.ENTRIES);
  const spokenWord = (word) => notes.spokenText(word, srs.visibleWord(word));
  const words = course.items.filter((item) => item.type === "word");
  words.forEach((item) => {
    const { word } = item;
    add("kanji-words", APP_PACE, spokenWord(word), kanaOf(word.kana), `kanji word ${item.text}`);
    // The lesson's Reading: the word's own reading said as the word is; another from its kana.
    [word.kana, ...(word.alternateReadings || [])].filter(Boolean).forEach((value) => {
      add("kanji-readings", APP_PACE, value === word.kana ? spokenWord(word) : kanaOf(value), kanaOf(value), `kanji reading ${value} of ${item.text}`);
      // The detail page's reading chips: each reading from its kana.
      add("kanji-readings", APP_PACE, kanaOf(value), kanaOf(value), `kanji reading chip ${value} of ${item.text}`);
    });
    const own = notes.noteFor(word.id)?.sentence?.ja;
    if (own) addSaid("kanji-sentences", APP_PACE, notes.spokenSentence(own), own, `kanji sentence for ${item.text}`);
  });
  // Grammar's sentences that write a kanji or word (kanji-home-controller.js
  // makeExampleSentences): every kanji, word and foundation entry.
  const texts = new Set([
    ...course.items.map((item) => (item.type === "word" ? item.text : item.character)),
    ...foundation.ENTRIES.map((entry) => entry.character)
  ].filter(Boolean));
  texts.forEach((text) => {
    const isWord = words.some((item) => item.text === text);
    if (isWord && [...String(text).replace(/^～/, "")].length < 2) return;
    sentencesForKanji(lessons, String(text), 3).forEach((row) => (
      addSaid("kanji-sentences", APP_PACE, notes.spokenSentence(row.ja), row.ja, `kanji sentence from Grammar for ${text}`)));
  });

  // ---- Kana: each sound.
  new Set(kanaData.ALL_KANA.map((item) => item.character)).forEach((character) => {
    const said = spokenKana(character);
    add("kana", APP_PACE, said, said, `kana ${character}`, [KANA_VOICE]);
  });

  // ---- Settings → Reading & audio: the sample.
  add("settings", APP_PACE, SETTINGS_SAMPLE.text, SETTINGS_SAMPLE.reading, "settings sample");

  return [...lines.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

// ---- What VOICEVOX is given --------------------------------------------------

const toKatakana = (text) => String(text).replace(/[ぁ-ゖ]/gu, (char) => String.fromCharCode(char.charCodeAt(0) + 0x60));
const mora = (query) => (query?.accent_phrases ?? []).map((phrase) => (phrase.moras || []).map((m) => m.text).join("")).join("");
// How often VOICEVOX says a particle's sound (は as ワ, へ as エ).
const particleSounds = (query) => (mora(query).match(/[ワエ]/gu) || []).length;

const squash = (text) => String(text).replace(/[\s　]+/gu, "");

// The text with runs of kanji (and digits) swapped for their stretch of the
// reading, in katakana; the kana between runs anchor them. One form per run
// (only that word in kana: a misread word is usually one), then every run.
// None where the reading doesn't line up with the text.
function kanaForKanji(text, reading) {
  const runs = String(text).split(/([\p{Script=Han}々〆ヶ０-９0-9]+)/u);
  if (runs.length < 3) return [];
  const pattern = runs.map((run, index) => (index % 2 ? "(.+?)" : run.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"))).join("");
  const match = squash(reading).match(new RegExp(`^${pattern}$`, "u"));
  if (!match) return [];
  const swapped = (which) => runs.map((run, index) => (index % 2 && which(index) ? toKatakana(match[(index + 1) / 2]) : run)).join("");
  const kanji = runs.map((run, index) => index).filter((index) => index % 2);
  return [...kanji.map((only) => swapped((index) => index === only)), swapped(() => true)];
}

// A sentence's text, or where VOICEVOX reads a kanji otherwise than its
// furigana: the text with the misread word in katakana (particles stay
// hiragana, so は is still "wa"), then every kanji in katakana, then the
// whole reading in hiragana, then Vocab's katakana (vocab-audio-lines.js
// sayFor). A form is taken only if it reads as the furigana and says no
// particle as "ha" or "he" that the text says as "wa" or "e". A word or a
// kana is Vocab's sayFor.
async function sayForSpeech(line, query) {
  if (!line.sentence) return vocabLinesModule.sayFor(line, query);
  const first = await query(line.text);
  const heard = vocabLinesModule.querySound(first);
  if (vocabLinesModule.readsRight(line.reading, heard)) return { say: line.text, query: first, heard, fromKana: false };
  const particles = particleSounds(first);
  const forms = [...kanaForKanji(line.text, line.reading), squash(line.reading)];
  for (const say of [...new Set(forms)]) {
    if (say === line.text) continue;
    const next = await query(say);
    const heardNext = vocabLinesModule.querySound(next);
    if (vocabLinesModule.readsRight(line.reading, heardNext) && particleSounds(next) >= particles) {
      return { say, query: next, heard: heardNext, fromKana: true, misread: heard };
    }
  }
  const fallback = await vocabLinesModule.sayFor(line, query);
  if (fallback.fromKana && particleSounds(fallback.query) < particles) {
    throw new Error(`VOICEVOX says a particle of "${line.text}" as written kana (${mora(fallback.query)}), not as the text's ${mora(first)}`);
  }
  return fallback;
}

module.exports = { sayForSpeech, kanaForKanji, particleSounds, VOICES, KANA_VOICE, GRAMMAR, APP_PACE, SETTINGS_SAMPLE, speedFor, speechLines, readingOf, spokenKana, dictionaryExamples, sentencesForKanji };
