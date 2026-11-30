(function exposeVocabSpelling(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VocabSpelling = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabSpelling() {
  "use strict";

  // How Vocab writes a word: in kanji from the start, as its record spells
  // it, with furigana always on top. Nothing waits for Grammar to write a
  // kanji first.
  //
  // GRAMMAR_UNITS lists the 18 Grammar unit ids in Grammar's order, so a
  // Vocab unit can name the Grammar unit it pairs with by number.
  // tests/content-integrity.js checks it matches grammar-lessons-data.js.
  const GRAMMAR_UNITS = Object.freeze([
    "first-sentences", "pointing-and-asking", "everyday-actions", "plans-habits-places", "the-past",
    "describing-things", "te-form", "te-iru", "casual-speech", "casual-past", "comparing-changing",
    "wants-plans-advice", "guessing-explaining", "describing-sentences", "giving-receiving",
    "linking-contrasting", "must-dont-have-to", "someone-until-too-much"
  ].map((id, index) => Object.freeze({ id, number: index + 1 })));

  const KANJI = /[㐀-鿿豈-﫿]/u;

  function grammarUnit(id) {
    return GRAMMAR_UNITS.find((unit) => unit.id === id) || null;
  }

  // Words Vocab writes the way beginners usually see them, though the shared
  // word record keeps another valid spelling (Kanji teaches 上げる as "to
  // raise", for one). From the Japanese review of the Skoura N5 deck.
  const WRITTEN = Object.freeze({
    "n5-aru": ["ある"],
    "n5-aru-2": ["ある"],
    "n5-iru": ["いる"],
    "n5-ageru": ["あげる"],
    "n5-hoka": ["ほか"],
    "n5-asagohan": [{ base: "朝", reading: "あさ" }, "ご", { base: "飯", reading: "はん" }],
    "n5-hirugohan": [{ base: "昼", reading: "ひる" }, "ご", { base: "飯", reading: "はん" }],
    "n5-bangohan": [{ base: "晩", reading: "ばん" }, "ご", { base: "飯", reading: "はん" }],
    "n5-gohan": ["ご", { base: "飯", reading: "はん" }]
  });

  // The word as Vocab shows it: { segments, inKanji }. segments are drawn
  // by VocabPresentation.renderWord with furigana on.
  function spell(word) {
    if (!word) return { segments: [], inKanji: false };
    const written = WRITTEN[word.id];
    if (written) return { segments: written, inKanji: written.some((part) => typeof part !== "string" || KANJI.test(part)) };
    const expression = String(word.expression || word.kana || "");
    const segments = Array.isArray(word.segments) && word.segments.length ? word.segments : [expression];
    return { segments, inKanji: KANJI.test(expression) };
  }

  // The same in a Vocab course unit. Every unit writes a word the same way;
  // the unit is taken so callers need not change if that ever differs.
  function spellInUnit(word) {
    return spell(word);
  }

  // The text a reader sees, without furigana.
  function plain(spelling) {
    return spelling.segments.map((segment) => (typeof segment === "string" ? segment : segment.base)).join("");
  }

  return Object.freeze({ GRAMMAR_UNITS, WRITTEN, grammarUnit, spell, spellInUnit, plain });
});
