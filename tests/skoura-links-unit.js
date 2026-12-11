// The catalogue of what a note can link to in Skoura, and its search: built
// from Skoura's real Grammar, Kanji and Vocab data, as the app builds it.
const assert = require("assert");
const Links = require("../src/shared/skoura-links.js");
const engine = require("../src/shared/grammar-lessons-engine.js");
const data = require("../src/shared/grammar-lessons-data.js");
const kanjiData = require("../src/shared/kanji-foundation-data.js");
const course = require("../src/shared/vocab-course.js");

let checks = 0;
function check(ok, message) {
  assert.ok(ok, message);
  checks += 1;
}

const unitIds = new Set(data.UNITS.map((unit) => unit.id));
const lessons = engine.loadLessons(data.LESSONS, { warn: () => {}, knownUnit: (id) => unitIds.has(id) });
const tested = new Set(data.UNIT_TESTS.filter((test) => test.questions?.length).map((test) => test.unit));
const units = engine.groupByUnit(lessons, data.UNITS)
  .map((group, index) => ({ unit: group.unit, number: index + 1 }))
  .filter((row) => row.unit)
  .map(({ unit, number }) => ({ id: unit.id, number, title: unit.title, description: unit.description, hasTest: tested.has(unit.id) }));
const words = [...new Set(course.LESSONS.flatMap((lesson) => lesson.words))]
  .map((id) => course.wordById(id))
  .filter(Boolean)
  .map((word) => ({
    id: word.id, expression: word.expression, kana: word.kana, romaji: word.romaji, meanings: word.meanings,
    segments: word.segments.map((segment) => (typeof segment === "string" ? { base: segment, reading: "" } : segment))
  }));
const sources = {
  grammar: {
    lessons: lessons.map((lesson, index) => ({
      id: lesson.id, position: index + 1, title: lesson.title, description: lesson.description, glyph: lesson.glyph || "",
      level: lesson.level, minutes: lesson.minutes, romaji: lesson.romaji || "", colour: engine.lessonColour(index + 1)
    })),
    units
  },
  kana: [
    { script: "hiragana", id: "basic-k", label: "ka", kana: ["か", "き", "く", "け", "こ"] },
    { script: "katakana", id: "basic-s", label: "sa", kana: ["サ", "シ", "ス", "セ", "ソ"] }
  ],
  kanji: kanjiData.ENTRIES.map((entry) => ({ character: entry.character, meanings: entry.meanings, on: entry.onReadings, kun: entry.kunReadings })),
  words,
  books: [{ id: 300001, title: "ねこの いちにち", reading: "ねこの いちにち" }],
  exam: true
};
const entries = Links.build(sources);
const count = (type) => entries.filter((entry) => entry.type === type).length;

// ---- What is in it --------------------------------------------------------------------

check(count("grammar-lesson") === lessons.length && lessons.length > 50, `every Grammar lesson (${count("grammar-lesson")})`);
check(count("grammar-unit") === units.length && count("grammar-test") === units.filter((unit) => unit.hasTest).length, "every unit, and every unit test");
check(count("kanji") === kanjiData.ENTRIES.length, `every kanji (${count("kanji")})`);
check(count("word") === words.length && words.length > 1000, `every word in the course (${count("word")})`);
check(count("kana-row") === 2 && count("book") === 1 && count("exam") === 1, "kana rows, books and the Exam");
check(new Set(entries.map(Links.key)).size === entries.length, "no two entries share a key");
check(Object.isFrozen(entries) && entries.every(Object.isFrozen), "the catalogue can't be changed");

const te = entries.find((entry) => entry.type === "grammar-lesson" && entry.id === "te-linking");
check(te && /^Lesson \d+ · Linking Actions with て$/.test(te.label), `a lesson is named as Grammar numbers it (${te?.label})`);
check(te.card && te.card.colour && te.card.glyph && /^Lesson \d+ · N5$/.test(te.card.eyebrow) && te.card.description, "a lesson's card has its colour, glyph, eyebrow and description");
const eat = entries.find((entry) => entry.type === "kanji" && entry.id === "食");
check(eat && eat.card.meanings.includes("eat") && eat.card.on.length, "a kanji's card has its meanings and readings");
const taberu = entries.find((entry) => entry.type === "word" && entry.label === "食べる");
check(taberu && taberu.card.kana === "たべる" && taberu.card.segments.some((segment) => segment.reading === "たべる"), "a word's card has its reading and furigana");
const kaRow = entries.find((entry) => entry.type === "kana-row" && entry.id === "hiragana:basic-k");
check(kaRow && kaRow.label === "Hiragana か row", `a kana row is named by its first kana (${kaRow?.label})`);
const test = entries.find((entry) => entry.type === "grammar-test");
check(/^Unit \d+ test$/.test(test.label), `a unit test is named by its unit (${test.label})`);

// ---- Finding a link again ---------------------------------------------------------------

const find = Links.finder(entries);
check(find({ type: "grammar-lesson", id: "te-linking", label: "An old name" }) === te, "a link finds its lesson by id, whatever name it kept");
check(find({ type: "grammar-lesson", id: "no-such-lesson", label: "Lesson 99" }) === null, "a lesson Skoura no longer has is found as gone");
check(find({ type: "kanji", id: "食" }) === eat && find({ type: "word", id: "食" }) === null, "the type matters as well as the id");
check(find({ type: "book", id: "300001" })?.label === "ねこの いちにち" && find({ type: "exam", id: "n5" })?.label === "Exam", "books and the Exam are found");

// ---- Searching ------------------------------------------------------------------------

const first = (query, options) => Links.search(entries, query, options)[0];
const has = (query, predicate, options) => Links.search(entries, query, options).some(predicate);
check(has("linking actions", (entry) => entry === te), "English finds a lesson by its title");
check(first("食べる", { types: ["word"] }) === taberu, "kanji finds the word written with it");
check(has("たべる", (entry) => entry === taberu), "kana finds a word");
check(has("taberu", (entry) => entry === taberu), "romaji finds a word");
check(has("タベル", (entry) => entry === taberu), "katakana finds what hiragana finds");
check(first("食", { types: ["kanji"] }) === eat && has("eat", (entry) => entry === eat), "a kanji is found by itself and by its meaning");
check(has("konnichiwa", (entry) => entry.label === "こんにちは"), "こんにちは is found as people type it in romaji");
check(first("unit 1 test")?.type === "grammar-test", "a unit test by name");
check(first("ka row")?.id === "hiragana:basic-k" && has("サシスセソ", (entry) => entry.id === "katakana:basic-s"), "a kana row by its romaji or its kana");
check(first("exam")?.type === "exam", "the Exam");
check(Links.search(entries, "食べ", { types: ["grammar-lesson"] }).every((entry) => entry.type === "grammar-lesson"), "a search can keep to one kind (for a card)");
check(Links.search(entries, "a", { limit: 5 }).length === 5, "a search gives at most what it is asked for");
check(Links.search(entries, "zzqqxx").length === 0, "nothing for nonsense");
check(Links.search(entries, "   ", { limit: 3 }).length === 3, "everything (up to the limit) when nothing is typed");
check(Links.search(entries, "Lesson 45")[0]?.label.startsWith("Lesson 45 ·"), "a lesson by its number");

// ---- Lesson markup ----------------------------------------------------------------------

check(JSON.stringify(Links.parts("[前|まえ]に{見る}")) === JSON.stringify([{ text: "前", reading: "まえ" }, { text: "に見る", reading: "" }]), "lesson markup becomes text with furigana");
check(Links.plain("[前|まえ]に{見る}") === "前に見る" && Links.spoken("[前|まえ]に") === "まえに", "and plain text, and how it is said");
check(Links.kanaOf("taberu") === "たべる" && Links.kanaOf("konnichiwa") === "こんにちわ" && Links.kanaOf("kitte") === "きって", "romaji to kana for searching");

// ---- A new page about one thing ------------------------------------------------------------

const start = (entry) => JSON.stringify(Links.pageStart(entry));
check(start(te) === JSON.stringify({ title: "Linking Actions with て", glyph: "て" }), `a lesson's page: its title, and its own glyph (${start(te)})`);
check(start(eat) === JSON.stringify({ title: "食", glyph: "食" }), "a kanji's page: the kanji");
check(start(taberu) === JSON.stringify({ title: "食べる", glyph: "食" }), "a word's page: the word, and its first character");
const book = find({ type: "book", id: "300001" });
check(start(book) === JSON.stringify({ title: "ねこの いちにち", glyph: "ね" }), "a book's page: its title");
check(entries.filter((entry) => entry.type === "grammar-lesson").every((entry) => {
  const made = Links.pageStart(entry);
  return made.title && !/[[\]{}|]/.test(made.title) && /^[\p{L}\p{N}]$/u.test(made.glyph);
}), "every lesson's page has a plain title and one letter, kana or kanji for its icon");
check(start(null) === JSON.stringify({ title: "", glyph: "" }), "nothing for nothing");

console.log(`Skoura links unit passed (${checks} checks).`);
