"use strict";

const assert = require("assert");
const vocabulary = require("../src/shared/n5-vocabulary-data");
const foundations = require("../src/shared/vocab-foundations");
const kanji = require("../src/shared/kanji-foundation-data");
const grammar = require("../src/shared/n5-grammar-data");
const grammarPractice = require("../src/shared/grammar-practice-engine");
const grammarLessons = require("../src/shared/grammar-lessons-engine");
const grammarLessonsData = require("../src/shared/grammar-lessons-data");
const grammarExams = require("../src/shared/grammar-exam-engine");
const grammarExamData = require("../src/shared/grammar-exam-data");
const kanjiSrs = require("../src/shared/kanji-srs");
const kanjiMnemonics = require("../src/shared/kanji-mnemonics-data");
const kanjiGrammarLinks = require("../src/shared/kanji-grammar-links");
const kanjiWordNotes = require("../src/shared/kanji-word-notes-data");

const hasKanji = (value) => /[\u3400-\u9fff\uf900-\ufaff]/u.test(String(value));
const unique = (items) => new Set(items).size === items.length;

assert.equal(vocabulary.WORDS.length, 720, "the N5 vocabulary reference must keep all 720 entries");
assert.ok(unique(vocabulary.WORDS.map((word) => word.id)), "vocabulary ids must remain unique");
const vocabularyThemeIds = new Set(vocabulary.THEMES.map((theme) => theme.id));
for (const word of vocabulary.WORDS) {
  assert.ok(word.id && word.expression && word.kana, `vocabulary entry ${word.id || "(missing id)"} needs its display forms`);
  assert.ok(Array.isArray(word.romaji) && word.romaji.length, `${word.id} needs an accepted romaji reading`);
  assert.ok(Array.isArray(word.meanings) && word.meanings.length, `${word.id} needs an English meaning`);
  assert.ok(word.categoryIds.every((id) => vocabularyThemeIds.has(id)), `${word.id} refers to an unknown category`);
  if (hasKanji(word.expression)) {
    assert.ok(word.segments.some((segment) => segment && typeof segment === "object" && segment.reading), `${word.id} needs furigana data`);
  }
}
assert.ok(vocabulary.THEMES.every((theme) => foundations.wordsForSource(`category:${theme.id}`).length > 0), "every vocabulary category must contain words");
assert.equal(vocabulary.GENKI_SETS.length, 12, "the Genki I browser must keep lessons 1 through 12");
assert.ok(foundations.GENKI_SOURCES.every((source) => foundations.wordsForSource(source.id).length > 0), "every displayed Genki I set must contain words");

assert.equal(kanji.ENTRIES.length, 104, "the versioned N5 Kanji Foundation must keep all 104 N5 kanji");
assert.ok(unique(kanji.ENTRIES.map((entry) => entry.id)), "kanji ids must remain unique");
assert.ok(unique(kanji.ENTRIES.map((entry) => entry.character)), "kanji characters must remain unique");
const kanjiCategoryIds = new Set(kanji.CATEGORIES.map((category) => category.id));
for (const entry of kanji.ENTRIES) {
  assert.ok(entry.meanings.length, `${entry.character} needs at least one meaning`);
  assert.ok(entry.onReadings.length || entry.kunReadings.length, `${entry.character} needs at least one reading`);
  assert.ok(entry.categoryIds.length && entry.categoryIds.every((id) => kanjiCategoryIds.has(id)), `${entry.character} refers to an unknown category`);
  assert.ok(entry.words.length, `${entry.character} needs at least one example word`);
  assert.ok(entry.words.every((word) => word.expression.includes(entry.character)), `${entry.character} example words must contain the character`);
}
assert.ok(kanji.CATEGORIES.every((category) => kanji.entriesForSource(`category:${category.id}`).length > 0), "every kanji category must contain characters");

// Stroke counts and JLPT levels: every kanji has both, and every one is N5.
for (const entry of kanji.ENTRIES) {
  assert.ok(Number.isInteger(entry.strokes) && entry.strokes >= 1 && entry.strokes <= 20, `${entry.character} needs its stroke count`);
  assert.equal(entry.jlpt, "N5", `${entry.character} must be an N5 kanji`);
}
assert.deepEqual(["一", "四", "書", "駅", "聞", "新"].map((character) => kanji.entryByCharacter(character).strokes), [1, 5, 10, 14, 14, 13], "spot-checked stroke counts");

// Readings. Every example word reads its kanji with one of the kanji's
// readings (a voiced or doubled sound counts, as in 学校, がっこう), unless
// the word is read as a whole and is listed here after checking.
const WHOLE_WORD_READINGS = new Set([
  "二日", "二十歳", "二十日", "七日", "八日", "八百屋", "日本", "今日", "明日", "時計", "明後日", "今年", "今朝",
  "二人", "大人", "お父さん", "伯父さん", "お母さん", "伯母さん", "下手", "上手", "小川",
  // A spelling with two words names the one read whole: 一日 ついたち.
  "一日:ついたち"
]);
const toHiragana = (text) => String(text).replace(/[ァ-ヶ]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) - 0x60));
const VOICED = { か: "が", き: "ぎ", く: "ぐ", け: "げ", こ: "ご", さ: "ざ", し: "じ", す: "ず", せ: "ぜ", そ: "ぞ", た: "だ", ち: "ぢ", つ: "づ", て: "で", と: "ど", は: "ば", ひ: "び", ふ: "ぶ", へ: "べ", ほ: "ぼ" };
const HALF_VOICED = { は: "ぱ", ひ: "ぴ", ふ: "ぷ", へ: "ぺ", ほ: "ぽ" };
function soundsOf(reading) {
  const forms = new Set([reading]);
  if (VOICED[reading[0]]) forms.add(VOICED[reading[0]] + reading.slice(1));
  if (HALF_VOICED[reading[0]]) forms.add(HALF_VOICED[reading[0]] + reading.slice(1));
  [...forms].forEach((form) => { if (form.length > 1 && "つくちき".includes(form.slice(-1))) forms.add(`${form.slice(0, -1)}っ`); });
  return [...forms];
}
const kanjiSounds = (entry) => [...entry.onReadings, ...entry.kunReadings].flatMap(soundsOf);
for (const entry of kanji.ENTRIES) {
  for (const word of entry.words) {
    const text = kanji.visibleWord(word);
    assert.ok(WHOLE_WORD_READINGS.has(text) || WHOLE_WORD_READINGS.has(`${text}:${word.kana}`) || kanjiSounds(entry).some((sound) => toHiragana(word.kana).includes(sound)),
      `${entry.character}: ${text} (${word.kana}) uses none of its readings; fix the readings or list the word as read whole`);
  }
  const story = kanjiMnemonics.kanjiMnemonic(entry.character);
  assert.ok(story && [...entry.onReadings, ...entry.kunReadings].includes(story.reading), `${entry.character}'s reading mnemonic is for one of its readings`);
  assert.ok(entry.words.some((word) => [word.kana, ...(word.alternateReadings || [])].some((kana) => soundsOf(story.reading).some((sound) => toHiragana(kana).includes(sound)))),
    `${entry.character}'s taught reading ${story.reading} is used by one of its words`);
}

// Grammar's furigana over a single course kanji is one of that kanji's
// readings, with okurigana allowed after it ([後|うし]ろ for うしろ). 来 changes
// its reading as it conjugates (来ます, 来ない), so it is left out.
const grammarText = JSON.stringify([grammarLessonsData, grammarExamData, grammar.POINTS]);
for (const match of grammarText.matchAll(/\[([^\]|]+)\|([^\]]+)\]([ぁ-ん]*)/g)) {
  const [, base, reading, after] = match;
  const entry = [...base].length === 1 ? kanji.entryByCharacter(base) : null;
  if (!entry || base === "来") continue;
  const fits = kanjiSounds(entry).some((sound) => reading.startsWith(sound) || (sound.startsWith(reading) && after.startsWith(sound.slice(reading.length))));
  assert.ok(fits, `Grammar reads ${base} as ${reading}, which is not one of its Kanji readings`);
}

assert.equal(grammar.POINTS.length, 149, "the N5 Grammar Foundation must keep all 149 distinct uses");
assert.ok(unique(grammar.POINTS.map((point) => point.id)), "grammar ids must remain unique");
assert.ok(unique(grammar.POINTS.map((point) => point.pattern)), "grammar patterns must remain distinct at this teaching granularity");
const grammarCategoryIds = new Set(grammar.CATEGORIES.map((category) => category.id));
for (const point of grammar.POINTS) {
  assert.ok(point.pattern && point.reading && point.meaning && point.formation && point.note, `${point.id} needs complete teaching content`);
  assert.ok(point.example.japanese && point.example.english, `${point.id} needs a bilingual example`);
  assert.ok(grammarCategoryIds.has(point.categoryId), `${point.id} refers to an unknown category`);
}
assert.ok(grammar.CATEGORIES.every((category) => grammar.categoryCount(category.id) > 0), "every grammar category must contain points");

// ---- Grammar lessons ----------------------------------------------------------
// Every lesson must pass the same validation the app runs on load, and the
// Japanese must carry furigana that agrees with the vocabulary data.
const lessonWarnings = [];
const lessons = grammarLessons.loadLessons(grammarLessonsData.LESSONS, { warn: (message) => lessonWarnings.push(message) });
assert.deepEqual(lessonWarnings, [], "every grammar lesson must be valid");
assert.equal(lessons.length, grammarLessonsData.LESSONS.length, "no grammar lesson may be skipped");
assert.ok(unique(lessons.map((lesson) => lesson.id)) && unique(lessons.map((lesson) => lesson.order)), "lesson ids and orders must be unique");
const lessonText = JSON.stringify(grammarLessonsData.LESSONS);
assert.ok(!lessonText.includes(String.fromCharCode(0x2014)), "lesson text must not use em dashes");
const unitIds = new Set(grammarLessonsData.UNITS.map((unit) => unit.id));
assert.ok(unique(grammarLessonsData.UNITS.map((unit) => unit.id)), "unit ids must be unique");
assert.ok(lessons.every((lesson) => unitIds.has(lesson.unit)), "every lesson must belong to a unit");
assert.ok(!/genki/i.test(JSON.stringify(grammarLessonsData)), "lessons must not name a textbook");
assert.deepEqual(
  new Set(lessons.flatMap((lesson) => lesson.practice.questions.map((question) => question.format))),
  new Set(grammarLessons.FORMATS),
  "the lessons must exercise every quiz format"
);

const vocabularyReadings = new Map();
for (const word of vocabulary.WORDS) {
  for (const segment of word.segments) {
    if (!segment || typeof segment !== "object") continue;
    if (!vocabularyReadings.has(segment.base)) vocabularyReadings.set(segment.base, new Set());
    vocabularyReadings.get(segment.base).add(segment.reading);
  }
}
// A reading also agrees with the vocabulary when it splits off a word's kana
// ending: [食|た]べる matches 食べる, read たべる.
const kanaOnly = /^[぀-ヿ]+$/u;
const vocabularyWords = vocabulary.WORDS.map((word) => ({ expression: word.expression, kana: word.kana.replace(/\s*\(.*?\)/gu, "") }));
function vocabularyAgrees(base, reading) {
  if (vocabularyReadings.get(base)?.has(reading)) return true;
  return vocabularyWords.some(({ expression, kana }) => {
    if (!expression.startsWith(base)) return false;
    const ending = expression.slice(base.length);
    return (!ending || kanaOnly.test(ending)) && kana === reading + ending;
  });
}
// Readings for words the vocabulary data does not split the same way. Each
// was checked by hand; add a new one only after checking it too.
const REVIEWED_READINGS = new Set([
  "高|たか", "待|ま", "食|た", "飯|はん", "君|きみ", "軽|かる", "山田|やまだ", "見|み", "座|すわ", "富士山|ふじさん", "手洗|てあら", "田中|たなか", "乗|の",
  "静|しず", "会社員|かいしゃいん", "教師|きょうし", "大学生|だいがくせい", "安|やす", "月|つき", "聞|き",
  "日本人|にほんじん", "東京|とうきょう", "行|い", "読|よ", "運動|うんどう", "走|はし", "七時|しちじ", "時|じ", "文|ぶん", "起|お", "歩|ある",
  "来|く", "来|き", "来|こ",
  "上|うえ", "下|した", "中|なか", "外|そと", "前|まえ", "後|うし", "右|みぎ", "左|ひだり", "横|よこ", "隣|となり", "近|ちか", "間|あいだ",
  "土曜日|どようび", "映画|えいが", "一緒|いっしょ", "荷物|にもつ", "持|も", "猫|ねこ", "机|つくえ", "庭|にわ", "犬|いぬ", "寝|ね", "歯|は", "磨|みが",
  // Dictionary examples
  "子|こ", "趣味|しゅみ", "人|にん", "本|ぼん", "本|ぽん", "方|かた", "三|みっ", "枚|まい",
  "彼|かれ", "遅|おく", "九時|くじ", "空気|くうき", "安全|あんぜん", "試験|しけん", "簡単|かんたん", "思|おも", "週末|しゅうまつ", "十分|じゅっぷん", "五時|ごじ", "止|や", "茶|ちゃ", "方|ほう", "何|なん", "京都|きょうと", "六時|ろくじ", "描|か", "留学|りゅうがく", "終|お"
]);
// Kanji whose reading changes as the verb conjugates (来る, 来ます, 来ない).
const CONJUGATED_READINGS = new Set(["来"]);
// Kanji read differently in different words: 何 (何ですか, 何か),
// 入 (入れる, 入る), 遅 (遅れる, 遅い), the counters 人 (三人) and 本 (三本), and 方 (ほう, 読み方).
const WORD_READINGS = new Set(["何", "入", "遅", "人", "本", "方"]);
const lessonReadings = new Map();
const speakerLabel = /^[AB]: /;
// Every furigana reading in any lesson text agrees with the vocabulary data
// (or the hand-checked list), and each kanji is read one way across lessons.
function checkReadings(label, markup) {
  const parsed = grammarLessons.parseMarkup(markup);
  assert.ok(parsed.ok, `${label}: ${parsed.error}`);
  for (const run of parsed.runs) {
    for (const segment of run.segments) {
      if (typeof segment === "string") continue;
      const key = `${segment.base}|${segment.reading}`;
      assert.ok(vocabularyAgrees(segment.base, segment.reading) || REVIEWED_READINGS.has(key), `${label}: check the furigana ${key}`);
      const previous = lessonReadings.get(segment.base);
      assert.ok(!previous || previous === segment.reading || CONJUGATED_READINGS.has(segment.base) || WORD_READINGS.has(segment.base), `${label}: ${segment.base} is read two ways across lessons`);
      lessonReadings.set(segment.base, segment.reading);
    }
  }
}
// Japanese sentences and answers are Japanese only: no romaji reading aid.
function checkJapanese(label, markup) {
  checkReadings(label, markup);
  const lines = grammarLessons.plainText(markup).split("\n").map((line) => line.replace(speakerLabel, ""));
  assert.ok(lines.every((line) => !/[A-Za-z]/.test(line)), `${label} must be Japanese only, with no romaji`);
}
function eachString(value, visit, label) {
  if (typeof value === "string") visit(label, value);
  else if (Array.isArray(value)) value.forEach((item, index) => eachString(item, visit, `${label}[${index}]`));
  // `say` is what the voice is given, never shown, so it has no furigana
  // (scripts/check-grammar-content.js checks it instead).
  else if (value && typeof value === "object") Object.entries(value).forEach(([key, item]) => { if (key !== "say") eachString(item, visit, `${label}.${key}`); });
}
const hasJapanese = (value) => /[぀-ヿ㐀-鿿]/u.test(String(value));
for (const lesson of lessons) {
  assert.ok(lesson.pointIds.every((id) => grammar.pointById(id)), `${lesson.id} must link real dictionary entries`);
  eachString({ title: lesson.title, cardTitle: lesson.cardTitle, glyph: lesson.glyph, intro: lesson.intro, lead: lesson.lead, sections: lesson.sections, practice: lesson.practice, closing: lesson.closing, takeaway: lesson.takeaway }, checkReadings, lesson.id);
  const allSections = [...lesson.sections, ...(lesson.closing || []), { blocks: lesson.lead || [] }];
  allSections.forEach((section, sectionIndex) => section.blocks.forEach((block, blockIndex) => {
    const label = `${lesson.id} section ${sectionIndex + 1} block ${blockIndex + 1}`;
    if (block.type === "examples") {
      block.items.forEach((item, index) => {
        checkJapanese(`${label} example ${index + 1}`, item.ja);
        assert.ok(grammarLessons.highlightedText(item.ja).length, `${label} example ${index + 1} must highlight its key words`);
      });
    }
    if (block.type === "table") {
      block.rows.filter((row) => row.pointIds).forEach((row, index) => {
        checkJapanese(`${label} row ${index + 1}`, row.cells[0]);
        assert.ok(grammarLessons.highlightedText(row.cells[0]).length, `${label} row ${index + 1} must highlight its key words`);
      });
    }
    if (block.type === "distance") block.items.forEach((item, index) => checkJapanese(`${label} item ${index + 1}`, item.symbol));
    if (block.type === "sounds") block.items.forEach((item, index) => checkJapanese(`${label} item ${index + 1}`, item.kana));
    if (block.type === "breakdown") {
      checkJapanese(`${label} sentence`, block.sentence.ja);
      assert.ok(grammarLessons.highlightedText(block.sentence.ja).length, `${label} sentence must highlight its key words`);
    }
    if (block.type === "cards") block.items.filter((item) => item.example).forEach((item, index) => checkJapanese(`${label} card ${index + 1}`, item.example.ja));
  }));
  for (const question of lesson.practice.questions) {
    if (question.sentence) checkJapanese(`${question.id} sentence`, question.sentence);
    // An answer written in Japanese must be Japanese only. An English answer,
    // which may quote a Japanese word ("The noun after の ..."), is fine.
    question.choices.filter((choice) => hasJapanese(choice.text) && !/^[A-Za-z"]/.test(grammarLessons.plainText(choice.text)))
      .forEach((choice, index) => checkJapanese(`${question.id} choice ${index + 1}`, choice.text));
    assert.ok(lesson.pointIds.includes(question.pointIds[0]), `${question.id} must test a point its lesson teaches`);
  }
}

// Practice exercises: Japanese pieces are Japanese only, and every exercise
// practises a point its lesson teaches. The finished sentence of a particle
// or ordering exercise reads as Japanese too.
for (const lesson of lessons) {
  for (const exercise of lesson.exercises || []) {
    const label = exercise.id;
    assert.ok(lesson.pointIds.includes(exercise.pointIds[0]), `${label} must practise a point its lesson teaches`);
    eachString(exercise, checkReadings, label);
    if (exercise.type === "particle") {
      checkJapanese(`${label} sentence`, exercise.sentence.split(grammarLessons.BLANK).join(""));
      const filled = exercise.sentence.split(grammarLessons.BLANK).map((piece, index) => piece + (exercise.blanks[index]?.answers[0] ?? "")).join("");
      checkJapanese(`${label} answer`, filled);
    }
    if (exercise.type === "order") {
      [...exercise.tiles, ...(exercise.decoys || [])].forEach((tile, index) => checkJapanese(`${label} tile ${index + 1}`, tile));
      if (exercise.tiles.some((tile) => /。$/.test(grammarLessons.plainText(tile)))) {
        assert.ok(/。$/.test(grammarLessons.plainText(exercise.tiles.at(-1))), `${label}: the last tile must end the sentence`);
      }
    }
    if (exercise.type === "fix") {
      exercise.parts.forEach((part, index) => checkJapanese(`${label} part ${index + 1}`, part));
      exercise.choices.forEach((choice, index) => checkJapanese(`${label} fix ${index + 1}`, choice.text));
    }
  }
}

// Unit tests: valid, Japanese only in Japanese answers, the same readings as
// the lessons, and enough questions for a full test on every lesson.
const unitTestWarnings = [];
const unitTests = grammarLessons.loadUnitTests(grammarLessonsData.UNIT_TESTS, lessons, { warn: (message) => unitTestWarnings.push(message) });
assert.deepEqual(unitTestWarnings, [], "every unit test question must be valid");
assert.equal(unitTests.size, grammarLessonsData.UNITS.length, "every unit needs a test");
assert.ok(!JSON.stringify(grammarLessonsData.UNIT_TESTS).includes(String.fromCharCode(0x2014)), "unit tests must not use em dashes");
for (const [unitId, questions] of unitTests) {
  const settings = grammarLessons.unitTestSettings(grammarLessonsData.UNIT_TESTS, unitId);
  const pool = grammarLessons.unitTestPool(unitId, lessons, questions, settings);
  assert.ok(pool.reduce((sum, group) => sum + group.questions.length, 0) >= settings.length, `${unitId} needs at least ${settings.length} questions to draw from`);
  assert.ok(pool.every((group) => questions.some((question) => question.lesson === group.lesson.id)), `${unitId} needs its own questions for every lesson`);
  // A test draws from the whole pool, so the same question must not appear
  // twice in it, under two ids.
  const asked = new Map();
  pool.flatMap((group) => group.questions).filter((question) => question.prompt && question.choices).forEach((question) => {
    const key = [question.prompt, question.sentence || "", question.choices[question.answer].text].map(grammarLessons.plainText).join("|");
    assert.ok(!asked.has(key), `${question.id} repeats ${asked.get(key)} in the ${unitId} test pool`);
    asked.set(key, question.id);
  });
  for (const question of questions) {
    eachString(question, checkReadings, question.id);
    if (question.sentence) checkJapanese(`${question.id} sentence`, question.sentence);
    question.choices.filter((choice) => hasJapanese(choice.text) && !/^[A-Za-z"]/.test(grammarLessons.plainText(choice.text)))
      .forEach((choice, index) => checkJapanese(`${question.id} choice ${index + 1}`, choice.text));
  }
}
// A kanji never lands in the middle of another word: おも[白|しろ]い spells
// 面白い with half a kanji, and あし[食|た] breaks あした. The kana before the
// kanji plus its reading must not start a vocabulary word written another way.
(function checkSplitWords() {
  const words = vocabularyWords.map(({ expression, kana }) => ({ expression, kana: kana.replace(/[～〜]/gu, "") })).filter(({ kana }) => kana.length >= 3);
  const text = JSON.stringify(grammarLessonsData) + JSON.stringify(grammar.POINTS);
  for (const [, before, base, reading, after] of text.matchAll(/([ぁ-ゖ]{2,4})\[([^\][|"\n]+)\|([ぁ-ゖ]+)\]([ぁ-ゖ]{0,4})/gu)) {
    for (let length = 2; length <= before.length; length += 1) {
      const head = before.slice(-length);
      const split = words.find(({ expression, kana }) => !expression.startsWith(head + base) && kana.startsWith(head + reading) && (head + reading + after).startsWith(kana));
      assert.ok(!split, `${head}[${base}|${reading}] splits the word ${split?.expression}`);
    }
  }
})();
// Example people are invented, never the learner's own details.
assert.ok(!/joshua|ジョシュア|south africa/i.test(JSON.stringify(grammarLessonsData)), "lessons must use invented names and places");
// An English question that ends with a quoted Japanese sentence ends "…です?",
// not "…です。?" (unless it is asking about the 。 itself).
(() => {
  const doubled = [];
  JSON.stringify(grammarLessonsData, (key, value) => {
    if (key === "prompt" && typeof value === "string" && /[A-Za-z]/.test(value) && /。\?$/.test(value) && !/ends with 。\?$/.test(value)) doubled.push(value);
    return value;
  });
  assert.deepEqual(doubled, [], "quiz prompts must not end with 。?");
})();

// A card label is English: a label of bare kana sits above the card like a
// furigana reading and is easy to misread as one.
(function checkEyebrows(value, label) {
  if (Array.isArray(value)) value.forEach((item, index) => checkEyebrows(item, label + "[" + index + "]"));
  else if (value && typeof value === "object") {
    if (typeof value.eyebrow === "string") assert.ok(/[A-Za-z]/.test(value.eyebrow), label + ": card label \"" + value.eyebrow + "\" must be English");
    Object.entries(value).forEach(([key, item]) => checkEyebrows(item, label + "." + key));
  }
})(grammarLessonsData.LESSONS, "lessons");

// Every kanji in a lesson carries furigana.
const kanjiCharacter = /[一-鿿々]/;
function checkAllFurigana(label, markup) {
  const parsed = grammarLessons.parseMarkup(markup);
  if (!parsed.ok) return;
  const bare = parsed.runs.flatMap((run) => run.segments).filter((segment) => typeof segment === "string" && kanjiCharacter.test(segment));
  assert.deepEqual(bare, [], `${label}: every kanji needs furigana`);
}
for (const lesson of lessons) eachString(lesson, checkAllFurigana, lesson.id);
for (const [unitId, questions] of unitTests) eachString(questions, checkAllFurigana, unitId);
// Unit titles and descriptions are markup as well.
for (const unit of grammarLessonsData.UNITS) {
  eachString({ title: unit.title, description: unit.description }, (label, markup) => {
    assert.ok(grammarLessons.parseMarkup(markup).ok, `${label} is valid markup`);
    checkAllFurigana(label, markup);
  }, unit.id);
}

// Every dictionary entry carries furigana too: the same text, with every
// kanji covered and read the way the lessons read it.
for (const point of grammar.POINTS) {
  const id = point.id;
  for (const [field, text] of [["pattern", point.pattern], ["formation", point.formation], ["note", point.note], ["example", point.example.japanese]]) {
    const markup = point.furigana[field];
    assert.equal(grammarLessons.plainText(markup), text, `${id} ${field} furigana must match its text`);
    checkAllFurigana(`${id} ${field}`, markup);
    checkReadings(`${id} ${field}`, markup);
  }
}

// Exam Practice papers: valid, the right shape, Japanese only with the same
// furigana readings as the lessons, every kanji covered, and every question
// testing a point the units teach.
(function checkExamPapers() {
  const warnings = [];
  const exams = grammarExams.loadExams(grammarExamData, { knownPoint: (id) => Boolean(grammar.pointById(id)), warn: (message) => warnings.push(message) });
  assert.deepEqual(warnings, [], "every exam paper and bank question must be valid");
  assert.equal(exams.papers.length, grammarExamData.PAPERS.length, "no exam paper may be skipped");
  assert.ok(exams.papers.length >= 3, "Exam Practice needs at least three papers");
  const text = JSON.stringify(grammarExamData);
  assert.ok(!text.includes(String.fromCharCode(0x2014)), "exam papers must not use em dashes");
  assert.ok(!/genki|joshua|ジョシュア|south africa/i.test(text), "exam papers must not name a textbook or the learner");
  const taught = new Set(lessons.flatMap((lesson) => lesson.pointIds));
  const gaps = [...exams.papers.flatMap((paper) => paper.gaps), ...exams.bank.gaps];
  const stars = [...exams.papers.flatMap((paper) => paper.stars), ...exams.bank.stars];
  const passages = [...exams.papers.map((paper) => paper.passage), ...exams.bank.passages];
  const questions = [...gaps, ...stars, ...passages.flatMap((passage) => passage.questions)];
  questions.forEach((question) => assert.ok(question.pointIds.every((id) => taught.has(id)), `${question.id} must test a point the units teach`));
  const japaneseOnly = (label, markup) => {
    checkReadings(label, markup);
    checkAllFurigana(label, markup);
    const lines = grammarLessons.plainText(markup).split("\n");
    assert.ok(lines.every((line) => !/[A-Za-z]/.test(line)), `${label} must be Japanese only, with no romaji`);
  };
  gaps.forEach((question) => {
    japaneseOnly(`${question.id} sentence`, question.sentence);
    question.choices.forEach((choice, index) => japaneseOnly(`${question.id} choice ${index + 1}`, choice));
    japaneseOnly(`${question.id} answer`, question.sentence.replace(grammarExams.GAP, question.choices[question.answer]));
  });
  // No gap sentence appears twice across the papers and the bank, so a random
  // paper never repeats a question.
  const gapSentences = new Map();
  gaps.forEach((question) => {
    const key = grammarLessons.plainText(question.sentence).replace(/\s/g, "");
    assert.ok(!gapSentences.has(key), `${question.id} repeats ${gapSentences.get(key)}`);
    gapSentences.set(key, question.id);
  });
  stars.forEach((question) => {
    japaneseOnly(`${question.id} sentence`, question.sentence);
    question.pieces.forEach((piece, index) => japaneseOnly(`${question.id} piece ${index + 1}`, piece));
    const { choices, answer } = grammarExams.starChoices(question);
    assert.notDeepEqual(choices, question.pieces, `${question.id} must not list its pieces in the right order`);
    assert.ok(question.pieces.includes(choices[answer]), `${question.id} answer must be one of its pieces`);
  });
  passages.forEach((passage) => {
    japaneseOnly(`${passage.id} intro`, passage.intro);
    japaneseOnly(`${passage.id} text`, passage.text);
    passage.questions.forEach((question) => question.choices.forEach((choice, index) => japaneseOnly(`${question.id} choice ${index + 1}`, choice)));
  });
  Object.values(grammarExams.SECTIONS).forEach((section) => japaneseOnly(`${section.title} instruction`, section.instruction));
  // The instructions use the official JLPT N5 sample paper's wording
  //; the passage gaps are numbered
  // 14 to 17, after nine gap and four star questions.
  assert.equal(grammarLessons.plainText(grammarExams.SECTIONS.gap.instruction), "（　）に 何を 入れますか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。");
  assert.equal(grammarLessons.plainText(grammarExams.SECTIONS.star.instruction), "★に 入る ものは どれですか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。");
  assert.equal(grammarLessons.plainText(grammarExams.SECTIONS.passage.instruction), "〈14〉 から 〈17〉 に 何を 入れますか。１・２・３・４から いちばん いい ものを 一つ えらんで ください。");
  assert.equal(grammarExams.SHAPE.gaps + grammarExams.SHAPE.stars + 1, 14, "the passage's first gap is question 14");
  // The answers are spread over the four choices, as on a real paper.
  for (const paper of exams.papers) {
    const positions = new Set(grammarExams.paperItems(paper).map((item) => item.answer));
    assert.equal(positions.size, 4, `${paper.id} must use every answer position`);
  }
  // A unit paper ("covers": "Units 3 and 4") uses only the kanji its units, or
  // earlier ones, have introduced, so it never shows a kanji not yet taught.
  // The units are counted by shared/kanji-grammar-links.js, as the Kanji
  // section and the unit pages count them.
  const links = kanjiGrammarLinks.build(grammarLessonsData);
  for (const paper of exams.papers.filter((entry) => entry.group === "unit")) {
    const lastUnit = Number(String(paper.covers).match(/(\d+)$/)?.[1]);
    assert.ok(lastUnit > 0, `${paper.id} must say which units it covers`);
    assert.deepEqual(links.kanjiAhead(paper, lastUnit), [], `${paper.id} uses kanji before its units teach them`);
  }
})();

// Kanji and Grammar link to each other. Each kanji belongs to the first unit
// whose lessons write it, a unit's test uses only kanji its unit or earlier
// ones brought in, and every course kanji Grammar writes points back from the
// grammar point whose lesson introduces it.
(function checkKanjiGrammarLinks() {
  const links = kanjiGrammarLinks.build(grammarLessonsData);
  assert.equal(links.units.length, grammarLessonsData.UNITS.length, "every Grammar unit has its kanji row");
  const introduced = links.units.flatMap((unit) => unit.kanji);
  assert.ok(unique(introduced), "a kanji is new in one unit only");
  // Every kanji a unit introduces opens an entry: the course's, or a planned
  // reference entry for an extra kanji, with its level, strokes and meaning.
  const kanjiExtra = require("../src/shared/kanji-extra-data");
  introduced.filter((character) => !kanji.entryByCharacter(character)).forEach((character) => {
    const entry = kanjiExtra.entryByCharacter(character);
    assert.ok(entry, `${character} needs an entry in kanji-extra-data.js`);
    assert.ok(/^N[1-4]$/.test(entry.jlpt) && entry.strokes > 0 && entry.meanings.length, `${character}'s extra entry needs a level, strokes and a meaning`);
  });
  assert.ok(kanjiExtra.ENTRIES.every((entry) => !kanji.entryByCharacter(entry.character)), "an extra kanji isn't also a course kanji");
  assert.deepEqual(introduced, links.order, "units bring in kanji in the order the lessons first write them");
  links.units.forEach((unit) => {
    const test = grammarLessonsData.UNIT_TESTS.find((entry) => entry.unit === unit.id);
    assert.deepEqual(links.kanjiAhead(test, unit.number), [], `the Unit ${unit.number} test uses kanji before a lesson teaches them`);
    unit.kanji.forEach((character) => assert.equal(links.firstUnit(character), unit.number, `${character} belongs to Unit ${unit.number}`));
  });
  for (const entry of kanji.ENTRIES) {
    const row = links.forKanji(entry.character);
    // Kanji Grammar does not write yet sit wherever their difficulty puts them.
    if (!row) continue;
    assert.ok(row.lessonIds.length && row.pointIds.length, `${entry.character} links to the lessons and points that write it`);
    assert.ok(row.pointIds.every((id) => grammar.pointById(id)), `${entry.character} links only to real grammar points`);
    assert.ok(row.units[0] === row.firstUnit && row.units.every((number) => number >= row.firstUnit), `${entry.character}'s units start at its first unit`);
    const firstLesson = grammarLessonsData.LESSONS.find((lesson) => lesson.id === row.firstLessonId);
    assert.ok(links.kanjiForPoint(firstLesson.pointIds[0]).includes(entry.character), `${entry.character} points back from the grammar point that introduces it`);
  }
  // Grammar is the Kanji levels' crutch: every course kanji Grammar Units 1
  // to 3 write is learned by level 4, and the commonest Unit 1 kanji (人 日
  // 本 生) in level 1.
  links.order.filter((character) => kanjiSrs.levelOf(character) && links.firstUnit(character) <= 3)
    .forEach((character) => assert.ok(kanjiSrs.levelOf(character) <= 4, `${character} (Unit ${links.firstUnit(character)}) is learned by level 4`));
  [..."人日本生"].forEach((character) => assert.equal(kanjiSrs.levelOf(character), 1, `${character} is in level 1`));
})();

// Word notes: every course word has a meaning and a
// reading explanation and an example sentence. The sentence is valid markup,
// puts furigana on every kanji, marks the word with {…}, and writes only
// kanji the learner knows by the word's level.
(() => {
  const NOTED_LEVELS = [1, 2, 3, 4, 5];
  const course = kanjiSrs.buildCourse(kanji.ENTRIES);
  const words = course.items.filter((item) => item.type === "word");
  const ids = new Set(words.map((item) => item.word.id));
  Object.keys(kanjiWordNotes.NOTES).forEach((id) => assert.ok(ids.has(id), `word note ${id} belongs to a course word`));
  words.filter((item) => NOTED_LEVELS.includes(item.level)).forEach((item) => {
    const note = kanjiWordNotes.noteFor(item.word.id);
    assert.ok(note && note.meaning && note.reading && note.sentence?.ja && note.sentence?.en, `${item.text} has its word notes`);
    assert.ok(grammarLessons.parseMarkup(note.sentence.ja).ok, `${item.text}'s sentence is valid markup`);
    assert.ok(/\{[^}]+\}/.test(note.sentence.ja), `${item.text}'s sentence marks the word`);
    assert.ok(!/[一-鿿]/u.test(note.sentence.ja.replace(/\[[^\]]*\]/g, "")), `${item.text}'s sentence gives every kanji furigana`);
    const written = note.sentence.ja.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1");
    (written.match(/[一-鿿]/gu) || []).forEach((character) => assert.ok(kanjiSrs.levelOf(character) && kanjiSrs.levelOf(character) <= item.level,
      `${item.text}'s sentence writes ${character}, which the learner hasn't met by level ${item.level}`));
  });
})();

// A word's kanji show the sense they have in it, as its note says (audit K21).
assert.equal(kanjiWordNotes.senseOf("nihon", "本"), "origin", "本 is origin in 日本");
assert.equal(kanjiWordNotes.senseOf("n5-hitotsu", "一"), "one", "a note's \"一 is one\" gives one");
assert.equal(kanjiWordNotes.senseOf("n5-gaikokujin", "国"), "", "a kanji inside a longer word in the note isn't matched");

// Every course verb names its group, and usage patterns write only the
// word's own kanji (everything else in kana), audit K12.
{
  const srsApi = require("../src/shared/kanji-srs");
  const course = srsApi.buildCourse(kanji.ENTRIES);
  course.items.filter((item) => item.type === "word" && /^Verb/.test(item.word.partOfSpeech || "")).forEach((item) => {
    assert.ok(kanjiWordNotes.usageOf(item.word.id)?.group, `${item.text} has a verb group`);
  });
  Object.entries(kanjiWordNotes.USAGE).forEach(([id, usage]) => {
    const item = course.byId.get(`word:${id}`);
    assert.ok(item, `usage for ${id} belongs to a course word`);
    const extra = [...usage.pattern].filter((character) => /[一-鿿]/u.test(character) && !item.text.includes(character));
    assert.deepEqual(extra, [], `${item.text}'s pattern writes only its own kanji`);
  });
}

// The Vocab course: 1249 words in 26 units, each placed once.
let vocabCourseLessonCount = 0;
{
  const vocabSupplement = require("../src/shared/vocab-supplement-data");
  const vocabCourseData = require("../src/shared/vocab-course-data");
  const vocabCourse = require("../src/shared/vocab-course");
  const vocabLessons = require("../src/shared/vocab-lessons-data");
  const placed = vocabCourse.LESSONS.flatMap((lesson) => lesson.words);

  assert.deepEqual(vocabCourse.validateCourse(), [], "the Vocab course data is sound");
  vocabCourseLessonCount = vocabCourse.LESSONS.length;
  assert.equal(vocabCourseData.UNITS.length, 16, "the Vocab course has 16 topic units");
  // The merged placement: every optional word is in a unit, so no collections.
  assert.equal(vocabCourse.COLLECTIONS.length, 0, "Beyond N5 is merged into the units");
  assert.equal(vocabCourse.CORE_LESSONS.length, 136, "136 lessons on one path");
  assert.equal(placed.length, 1261, "all 1261 records are placed once");
  assert.ok(unique(placed), "no word is placed twice");
  placed.forEach((id) => assert.ok(vocabCourse.wordById(id), `placed word ${id} has a record`));
  const placedSet = new Set(placed);
  vocabulary.WORDS.forEach((word) => assert.ok(placedSet.has(word.id), `N5 word ${word.id} is placed`));
  vocabCourseData.KANJI_ONLY_WORDS.forEach((id) => {
    assert.ok(vocabCourse.wordById(id), `Kanji-only word ${id} exists`);
    assert.ok(!placedSet.has(id), `Kanji-only word ${id} is not placed`);
  });
  assert.equal(vocabCourseData.KANJI_ONLY_WORDS.length, 0, "the seven helper words are placed in the units");

  // 541 additional records: 498 in the supplement, 43 reused from the Kanji course.
  const newIds = placed.filter((id) => !vocabulary.WORDS.some((word) => word.id === id));
  assert.equal(newIds.length, 541, "the course places 541 additional records beyond the base reference");
  assert.equal(vocabSupplement.WORDS.length, 498, "the supplement holds the 498 words no other file has");
  assert.equal(newIds.filter((id) => id.startsWith("kanji-foundation-")).length, 43, "43 records are reused from the Kanji course");
  assert.ok(unique([...vocabulary.WORDS, ...vocabSupplement.WORDS, ...kanji.SUPPLEMENTAL_WORDS].map((word) => word.id)), "word ids are unique across the word files");
  assert.ok(vocabSupplement.WORDS.every((word) => /^vocab-[a-z0-9-]+$/.test(word.id)), "supplement ids start with vocab-");
  newIds.forEach((id) => {
    const word = vocabCourse.wordById(id);
    assert.ok(word.kana && word.expression, `new word ${id} has a reading`);
    assert.ok(word.meanings.length && word.meanings.every(Boolean), `new word ${id} has a meaning`);
    assert.ok(word.romaji.length, `new word ${id} has a romaji reading`);
    assert.ok(word.partOfSpeech, `new word ${id} has a part of speech`);
  });
  vocabSupplement.WORDS.forEach((word) => assert.ok(["g", "x", "p", "g1"].includes(word.source), `${word.id} names its source`));
  placed.map((id) => vocabCourse.wordById(id)).filter((word) => hasKanji(word.expression)).forEach((word) => {
    assert.ok(word.segments.some((segment) => segment && typeof segment === "object" && segment.reading), `${word.id} has furigana segments`);
    assert.equal(word.segments.map((segment) => typeof segment === "string" ? segment : segment.base).join(""), word.expression, `${word.id}'s segments spell the word`);
  });
  // New words stay out of the Kanji course's word lists.
  const kanjiCourseWords = new Set(kanji.ENTRIES.flatMap((entry) => entry.words.map((word) => word.id)));
  assert.ok(vocabSupplement.WORDS.every((word) => !kanjiCourseWords.has(word.id)), "supplement words do not change the Kanji course");

  // Vocabulary topics have their own order.
  assert.ok(vocabCourseData.UNITS.every((unit) => unit.kind === "topic" && !unit.grammarUnit && !unit.afterGrammarUnit));
  assert.ok(vocabCourse.LESSONS.every((lesson) => lesson.words.length <= 12));
  assert.ok(vocabCourse.CORE_LESSONS.every((lesson) => lesson.words.length >= 6));

  // The word-record fixes stay applied.
  const fixes = require("./fixtures/word-record-fixes.json");
  Object.entries(fixes).forEach(([id, fix]) => {
    const word = vocabulary.WORDS.find((entry) => entry.id === id);
    if (fix.expr) assert.equal(word.expression, fix.expr, `${id} is spelled ${fix.expr}`);
    if (fix.kana) assert.equal(word.kana, fix.kana.split("・")[0], `${id} reads ${fix.kana}`);
    if (fix.pos) assert.equal(word.partOfSpeech, fix.pos, `${id} is a ${fix.pos}`);
    assert.ok(!/\(/.test(word.kana), `${id}'s reading holds only the reading`);
  });

  // Lesson content: the shipped data, then the validator on a good and a bad entry.
  assert.deepEqual(vocabCourse.validateContent(vocabLessons, grammarLessonsData), [], "Vocab lesson content is sound");
  const single = { wholeLessons: false };
  const good = {
    example: { ja: "[私|わたし]の{[猫|ねこ]}です。", en: "It's my cat.", pointIds: ["no-possession", "copula-desu"], words: ["watashi"] },
    note: "Written ねこ in kana just as often.",
    use: { type: "gap", ja: "[私|わたし]の{[猫|ねこ]}です。", en: "It's my cat.", pointIds: ["no-possession", "copula-desu"], words: ["watashi"], choices: ["n5-kasa", "hon"] }
  };
  assert.deepEqual(vocabCourse.validateContent({ WORDS: { "n5-neko": good } }, grammarLessonsData, single), [], "a well-formed entry passes");
  const order = {
    example: { ja: "{[日本語|にほんご]}の[先生|せんせい]です。", en: "She's a Japanese teacher.", pointIds: ["no-possession", "copula-desu"], words: ["sensei"] },
    parts: ["nihon", "n5-go-2"],
    use: { type: "order", ja: "[私|わたし]は{[日本語|にほんご]}の[学生|がくせい]です。", en: "I'm a student of Japanese.", pointIds: ["no-possession", "topic-wa"], words: ["watashi", "gakusei"],
      tiles: ["[私|わたし]は", "[日本語|にほんご]の", "[学生|がくせい]", "です。"], decoys: ["か"] }
  };
  assert.deepEqual(vocabCourse.validateContent({ WORDS: { nihongo: order } }, grammarLessonsData, single), [], "an order item with word parts passes");
  // A sentence may write the kanji of a course word it lists.
  const listedKanji = { ...good, example: { ...good.example, ja: "{[猫|ねこ]}は[傘|かさ]じゃないです。", pointIds: ["topic-wa", "copula-negative"], words: ["n5-kasa"] } };
  assert.deepEqual(vocabCourse.validateContent({ WORDS: { "n5-neko": listedKanji } }, grammarLessonsData, single), [], "a listed word's kanji may be written");
  const bad = {
    audio: "neko.mp3",
    picture: "neko.png",
    check: [{ format: "reading" }],
    example: { ja: "[駅|えき]に猫がいます。", en: "", pointIds: ["existence-iru"], words: ["n5-eki"] },
    parts: ["n5-kasa", "n5-kasa"]
  };
  const badUse = {
    ...good,
    use: { type: "order", ja: "{[猫|ねこ]}です。", en: "It's a cat.", pointIds: ["copula-desu"], words: [], tiles: ["[猫|ねこ]", "です"], also: [[0, 0]] }
  };
  const badGap = { ...good, use: { ...good.use, choices: ["n5-neko", "n5-eki"] } };
  const problems = vocabCourse.validateContent({ WORDS: { "n5-neko": bad, "kanji-foundation-kazan": good } }, grammarLessonsData, single).join("\n");
  [/audio field/, /picture field/, /check field/, /needs en/, /kanji without furigana: 猫/, /writes 駅/, /must highlight/, /grammar existence-iru/, /uses n5-eki/,
    /parts spell/, /needs one use item/, /kanji-foundation-kazan has content but is not placed/]
    .forEach((pattern) => assert.match(problems, pattern, `the validator reports ${pattern}`));
  const useProblems = vocabCourse.validateContent({ WORDS: { "n5-neko": badUse, hon: badGap } }, grammarLessonsData, single).join("\n");
  [/tiles in order must spell/, /accepted order 1/, /gap item highlights the word itself/, /choice n5-eki is not a word met/]
    .forEach((pattern) => assert.match(useProblems, pattern, `the validator reports ${pattern}`));
  assert.match(vocabCourse.validateContent({ WORDS: { "n5-neko": good } }, grammarLessonsData).join("\n"), /content for 1 of its 12 words/,
    "shipped content writes a lesson in full or not at all");
}

// Vocab names the Grammar unit each unit pairs with by number, from its own
// copy of Grammar's unit order (vocab-spelling.js). The copy must match.
{
  const vocabSpelling = require("../src/shared/vocab-spelling");
  assert.deepEqual(vocabSpelling.GRAMMAR_UNITS.map((unit) => unit.id), grammarLessonsData.UNITS.map((unit) => unit.id),
    "vocab-spelling.js lists the Grammar units in Grammar's order");
  require("../src/shared/vocab-course-data").UNITS.forEach((unit) => {
    assert.ok(typeof unit.description === "string" && unit.description.length >= 20 && unit.description.length <= 110,
      `Vocab unit ${unit.id} has a one-line description`);
  });
}

// English in Vocab, Kanji and Exam. These parts of the
// app are written in British English (Grammar alone is American, checked by
// scripts/check-grammar-content.js). Mistakes the content pass found, so they
// can't come back:
//   - a word written twice ("and so on on the desk");
//   - an American spelling (color, memorize, kilometer, skillful) or, in a
//     sentence or explanation, an American word (elementary school, sweater,
//     movie). A card's meaning may still list both, as in "lift, elevator";
//   - a word-list meaning capitalised like a name ("Music", "Yen"), written
//     "ok", or "day of month" without "the".
{
  const deckCards = require("../src/shared/vocab-deck-cards");
  const kanjiExtra = require("../src/shared/kanji-extra-data");
  const examData = require("../src/shared/n5-exam-data");
  const SKIP_KEYS = new Set(["id", "wordId", "picture", "imageSource", "learnMore", "url", "audio", "group", "markup"]);
  const texts = [];
  const collect = (area, value, where, sentence) => {
    if (typeof value === "string") texts.push({ area, where, text: value, sentence });
    else if (Array.isArray(value)) value.forEach((item, index) => collect(area, item, `${where}[${index}]`, sentence));
    else if (value && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) if (!SKIP_KEYS.has(key)) collect(area, item, `${where}.${key}`, sentence);
    }
  };
  for (const card of deckCards.CARDS) {
    texts.push({ area: "Vocab", where: `${card.wordId} meaning`, text: card.meaning, sentence: false });
    texts.push({ area: "Vocab", where: `${card.wordId} English`, text: card.english, sentence: true });
  }
  for (const word of vocabulary.WORDS) word.meanings.forEach((meaning) => texts.push({ area: "Word list", where: word.id, text: meaning, sentence: false }));
  for (const entry of [...kanji.ENTRIES, ...kanjiExtra.ENTRIES]) collect("Kanji", entry.meanings, entry.character, false);
  collect("Kanji", kanjiMnemonics.KANJI, "mnemonics", true);
  collect("Kanji", kanjiWordNotes.NOTES, "word notes", true);
  collect("Exam", examData.PAPERS, "papers", true);

  const REPEAT_ALLOWED = new Set(["that that", "had had", "ha ha"]);
  const AMERICAN_SPELLING = /\b(?:colors?|colored|favorites?|centers?|theaters?|neighbors?|neighborhoods?|traveling|traveled|traveler|canceled|canceling|gray|mom|recogniz\w*|organiz\w*|realiz\w*|apologiz\w*|memoriz\w*|skillful\w*|unskillful|(?:kilo|centi)?meters?|liters?)\b/i;
  const AMERICAN_WORD = /\b(?:elementary school|sixth grade|sweaters?|movies?|apartments?|elevators?|subway|eggplants?|cookies?|vacation|parking lot|sidewalk|trash|garbage|candy)\b/i;
  const NAMES = new Set(["Japan", "Japanese", "English", "Chinese", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
  const problems = [];
  for (const { area, where, text, sentence } of texts) {
    const english = text.replace(/\[[^\]|]+\|[^\]]+\]/g, "§").replace(/[　-ヿ一-鿿＀-￯]+/g, "§");
    if (!/[A-Za-z]{2}/.test(english)) continue;
    for (const match of english.matchAll(/\b([A-Za-z]+) \1\b/gi)) {
      if (!REPEAT_ALLOWED.has(match[0].toLowerCase())) problems.push(`${area} ${where}: "${match[0]}" (a word written twice)`);
    }
    const spelling = english.match(AMERICAN_SPELLING);
    if (spelling) problems.push(`${area} ${where}: "${spelling[0]}" (write British spelling here)`);
    const word = sentence && english.match(AMERICAN_WORD);
    if (word) problems.push(`${area} ${where}: "${word[0]}" (use the British word here)`);
    if (area === "Word list") {
      if (/^[A-Z][a-z]+$/.test(text) && !NAMES.has(text)) problems.push(`${area} ${where}: "${text}" is capitalised like a name`);
      if (/\bok\b/.test(text)) problems.push(`${area} ${where}: write "OK", not "ok"`);
      if (/\bday of month\b/.test(text)) problems.push(`${area} ${where}: write "day of the month"`);
    }
  }
  assert.deepEqual(problems, [], `English in Vocab, Kanji and Exam:\n  ${problems.join("\n  ")}`);
}

process.stdout.write(`Content integrity tests passed (720 vocabulary, ${vocabCourseLessonCount} Vocab lessons, ${kanji.ENTRIES.length} kanji, 149 grammar points, ${lessons.length} grammar lessons)\n`);
