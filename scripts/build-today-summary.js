"use strict";

// Builds src/shared/today-summary.js: what Today's Vocab and Kanji lines need
// from the two courses, so Skoura doesn't load either section to draw Today.
//
//   VOCAB_CARD_IDS  the Skoura N5 deck's words that have a card, in course
//                   order (as Vocab Home counts the deck);
//   KANJI_ITEMS     Kanji's course in teaching order, each item with only what
//                   its daily plan reads: id, type, level, and the radicals
//                   (for a kanji) or kanji (for a word) it waits for.
//
//   npm run build:today-summary          writes the file
//   node scripts/build-today-summary.js --check
//                                        fails if the committed file is out
//                                        of date with the courses

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const SHARED = path.join(root, "src", "shared");
const OUTPUT = path.join(SHARED, "today-summary.js");

function summary() {
  const course = require(path.join(SHARED, "vocab-course.js"));
  const deckCards = require(path.join(SHARED, "vocab-deck-cards.js"));
  const kanji = require(path.join(SHARED, "kanji-foundation-data.js"));
  const kanjiSrs = require(path.join(SHARED, "kanji-srs.js"));
  // As Vocab Home makes its deck (vocab-home-controller.js).
  const deckWords = new Set();
  course.LESSONS.forEach((lesson) => lesson.words.forEach((id) => { if (course.wordById(id)) deckWords.add(id); }));
  const VOCAB_CARD_IDS = [...deckWords].filter((id) => deckCards.cardFor(id));
  const KANJI_ITEMS = kanjiSrs.courseFor(kanji.ENTRIES).items.map((item) => ({
    id: item.id,
    type: item.type,
    level: item.level,
    ...(item.radicalIds ? { radicalIds: item.radicalIds } : {}),
    ...(item.kanjiIds ? { kanjiIds: item.kanjiIds } : {})
  }));
  return { VOCAB_CARD_IDS, KANJI_ITEMS };
}

function script(value) {
  return `// Built by scripts/build-today-summary.js from the Vocab and Kanji courses:
// run npm run build:today-summary after changing either.
// What Today's Vocab and Kanji lines need, without loading either section.
(function exposeTodaySummary(root, api) {
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.TodaySummary = api;
})(typeof globalThis !== "undefined" ? globalThis : this, Object.freeze(JSON.parse(${JSON.stringify(JSON.stringify(value))})));
`;
}

const text = script(summary());
if (process.argv.includes("--check")) {
  if (!fs.existsSync(OUTPUT) || fs.readFileSync(OUTPUT, "utf8") !== text) {
    throw new Error(`Out of date: ${path.relative(root, OUTPUT)}. Run npm run build:today-summary.`);
  }
  console.log("Today's summary is up to date with the Vocab and Kanji courses.");
} else {
  fs.writeFileSync(OUTPUT, text);
  console.log(`Wrote ${path.relative(root, OUTPUT)}.`);
}
