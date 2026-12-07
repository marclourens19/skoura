(function initMilestoneCatalogue(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.MilestoneCatalogue = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const INITIAL_CONTENT_VERSION = "n5-1";
  // Reference, stable app ID, title, family, tier, evidence, delivery session, release.
  // Promote a planned entry only alongside its evaluator and required evidence.
  // Bump the rule or content version when revising that criterion or its cohort.
  const KANA = [
    ["KA001", "vowel-foundation", "Vowel Foundation", "hiragana", 1, "existing", 4, "released"],
    ["KA002", "hiragana-core", "Hiragana Core", "hiragana", 2, "existing", 4, "released"],
    ["KA003", "hiragana-complete", "Hiragana Complete", "hiragana", 3, "existing", 4, "released"],
    ["KA004", "katakana-complete", "Katakana Complete", "katakana", 3, "existing", 4, "released"],
    ["KA027", "kana-katakana-vowels", "Katakana vowel foundation", "katakana", 1, "derive", 4, "released"],
    ["KA028", "kana-katakana-core", "Katakana basic set", "katakana", 2, "derive", 4, "released"],
    ["KA050", "kana-both-scripts", "Both scripts retained", "both-scripts", 1, "derive", 4, "released"],
    ["KA058", "kana-focus-recovery", "Focused practice paid off", "recovery", 1, "track", 10, "released"],
  ];

  // Vocab is the Skoura N5 deck. The rules
  // that counted the old lessons' words, lessons and rechecks are retired: an
  // award already earned stays in the learner's history.
  const VOCAB = [
    ["VO101", "vocab-deck-first-card", "First card studied", "deck-start", 1, "derive", 16, "released"],
    ["VO102", "vocab-deck-week", "A week of reviews", "deck-week", 1, "derive", 16, "released"],
    ["VO103", "vocab-mature-50", "50 words Mature", "deck-mature", 1, "derive", 16, "released"],
    ["VO104", "vocab-mature-100", "100 words Mature", "deck-mature", 2, "derive", 16, "released"],
    ["VO105", "vocab-mature-250", "250 words Mature", "deck-mature", 3, "derive", 16, "released"],
    ["VO106", "vocab-mature-500", "500 words Mature", "deck-mature", 4, "derive", 16, "released"],
    ["VO107", "vocab-mature-1000", "1,000 words Mature", "deck-mature", 5, "derive", 16, "released"],
    ["VO108", "vocab-deck-known-all", "Every word Known", "deck-known", 1, "derive", 16, "released"],
    ["VO001", "vocab-first-50", "First Fifty", "word-retention", 2, "existing", 5, "retired", 2],
    ["VO004", "vocab-complete", "Vocabulary Complete", "word-retention", 8, "existing", 5, "retired", 2],
    ["VO007", "vocab-retained-10", "10 words retained", "word-retention", 1, "derive", 5, "retired"],
    ["VO009", "vocab-retained-100", "100 words retained", "word-retention", 3, "derive", 5, "retired"],
    ["VO010", "vocab-retained-250", "250 words retained", "word-retention", 4, "derive", 5, "retired"],
    ["VO011", "vocab-retained-500", "500 words retained", "word-retention", 5, "derive", 5, "retired"],
    ["VO012", "vocab-retained-750", "750 words retained", "word-retention", 6, "derive", 5, "retired"],
    ["VO013", "vocab-retained-1000", "1000 words retained", "word-retention", 7, "derive", 5, "retired"],
    ["VO014", "vocab-first-lesson-completed", "First lesson completed", "lesson-completion", 1, "derive", 5, "retired"],
    ["VO031", "vocab-unit-1-completed", "Unit 1 Meeting people completed", "unit-completion", 1, "derive", 5, "retired"],
    ["VO033", "vocab-unit-2-completed", "Unit 2 In the classroom completed", "unit-completion", 2, "content", 11],
    ["VO035", "vocab-unit-3-completed", "Unit 3 Numbers and money completed", "unit-completion", 3, "content", 12],
    ["VO037", "vocab-unit-4-completed", "Unit 4 Time and schedules completed", "unit-completion", 4, "content", 13],
    ["VO039", "vocab-unit-5-completed", "Unit 5 People and family completed", "unit-completion", 5, "content", 14],
    ["VO041", "vocab-unit-6-completed", "Unit 6 At home completed", "unit-completion", 6, "content", 15],
    ["VO043", "vocab-unit-7-completed", "Unit 7 My daily routine completed", "unit-completion", 7, "content", 16],
    ["VO045", "vocab-unit-8-completed", "Unit 8 Food and drinks completed", "unit-completion", 8, "content", 17],
    ["VO047", "vocab-unit-9-completed", "Unit 9 Shopping and clothes completed", "unit-completion", 9, "content", 18],
    ["VO049", "vocab-unit-10-completed", "Unit 10 Around town completed", "unit-completion", 10, "content", 19],
    ["VO051", "vocab-unit-11-completed", "Unit 11 Getting around completed", "unit-completion", 11, "content", 20],
    ["VO053", "vocab-unit-12-completed", "Unit 12 School and work completed", "unit-completion", 12, "content", 21],
    ["VO055", "vocab-unit-13-completed", "Unit 13 Free time and plans completed", "unit-completion", 13, "content", 22],
    ["VO057", "vocab-unit-14-completed", "Unit 14 Body and health completed", "unit-completion", 14, "content", 23],
    ["VO059", "vocab-unit-15-completed", "Unit 15 Weather and nature completed", "unit-completion", 15, "content", 24],
    ["VO061", "vocab-unit-16-completed", "Unit 16 Feelings and conversations completed", "unit-completion", 16, "content", 25],
    ["VO088", "vocab-delayed-recall", "Returned words retained", "recovery", 1, "track", 10, "retired"],
    ["VO092", "vocab-all-units-completed", "All vocabulary units completed", "course-completion", 1, "content", 26],
  ];

  const KANJI = [
    ["KJ001", "kanji-first-five", "First Five Known", "known-kanji", 1, "existing", 6, "released"],
    ["KJ002", "kanji-first-twenty-five", "Twenty-Five Known", "known-kanji", 2, "existing", 6, "released"],
    ["KJ003", "kanji-first-fifty", "Fifty Known", "known-kanji", 3, "existing", 6, "released"],
    ["KJ004", "kanji-foundation-complete", "Every N5 Kanji Known", "known-kanji", 5, "existing", 6, "released"],
    ["KJ005", "kanji-course-finished", "N5 Kanji Finished", "course-completion", 1, "existing", 6, "released"],
    ["KJ007", "kanji-first-seventy-five", "75 course kanji Known", "known-kanji", 4, "derive", 6, "released"],
    ["KJ022", "kanji-first-finished", "First kanji at Finished IX", "finished-kanji", 1, "derive", 6, "released"],
    ["KJ023", "kanji-level-1-passed", "Kanji level 1 passed", "level-completion", 1, "derive", 6, "released"],
    ["KJ026", "kanji-level-2-passed", "Kanji level 2 passed", "level-completion", 2, "derive", 6, "released"],
    ["KJ029", "kanji-level-3-passed", "Kanji level 3 passed", "level-completion", 3, "derive", 6, "released"],
    ["KJ032", "kanji-level-4-passed", "Kanji level 4 passed", "level-completion", 4, "derive", 6, "released"],
    ["KJ035", "kanji-level-5-passed", "Kanji level 5 passed", "level-completion", 5, "derive", 6, "released"],
    ["KJ050", "kanji-first-review-session", "One complete review session", "review-completion", 1, "derive", 6, "released"],
    ["KJ053", "kanji-lapse-recovery", "Recovered after a lapse", "recovery", 1, "track", 10, "released"],
  ];

  const GRAMMAR = [
    ["GR003", "grammar-ten-secure", "Ten Secure Patterns", "secure-patterns", 2, "existing", 7, "released"],
    ["GR004", "grammar-foundation-secure", "N5 Grammar Foundation", "secure-patterns", 6, "existing", 7, "released"],
    ["GR009", "grammar-first-lesson-passed", "Lesson 1 The Topic Particle は", "first-lesson", 1, "derive", 7, "released"],
    ["GR124", "grammar-unit-1-passed", "Unit 1 First sentences passed", "unit-completion", 1, "derive", 7, "released"],
    ["GR126", "grammar-unit-2-passed", "Unit 2 Pointing, asking and agreeing passed", "unit-completion", 2, "derive", 7, "released"],
    ["GR128", "grammar-unit-3-passed", "Unit 3 Everyday actions passed", "unit-completion", 3, "derive", 7, "released"],
    ["GR130", "grammar-unit-4-passed", "Unit 4 Plans, habits and places passed", "unit-completion", 4, "derive", 7, "released"],
    ["GR132", "grammar-unit-5-passed", "Unit 5 The past passed", "unit-completion", 5, "derive", 7, "released"],
    ["GR134", "grammar-unit-6-passed", "Unit 6 Describing things passed", "unit-completion", 6, "derive", 7, "released"],
    ["GR136", "grammar-unit-7-passed", "Unit 7 The て-form passed", "unit-completion", 7, "derive", 7, "released"],
    ["GR138", "grammar-unit-8-passed", "Unit 8 Doing and being with ている passed", "unit-completion", 8, "derive", 7, "released"],
    ["GR140", "grammar-unit-9-passed", "Unit 9 Casual speech passed", "unit-completion", 9, "derive", 7, "released"],
    ["GR142", "grammar-unit-10-passed", "Unit 10 The casual past passed", "unit-completion", 10, "derive", 7, "released"],
    ["GR144", "grammar-unit-11-passed", "Unit 11 Comparing and changing passed", "unit-completion", 11, "derive", 7, "released"],
    ["GR146", "grammar-unit-12-passed", "Unit 12 Wants, plans and advice passed", "unit-completion", 12, "derive", 7, "released"],
    ["GR148", "grammar-unit-13-passed", "Unit 13 Guessing and explaining passed", "unit-completion", 13, "derive", 7, "released"],
    ["GR150", "grammar-unit-14-passed", "Unit 14 Describing with whole sentences passed", "unit-completion", 14, "derive", 7, "released"],
    ["GR152", "grammar-unit-15-passed", "Unit 15 Giving and receiving passed", "unit-completion", 15, "derive", 7, "released"],
    ["GR154", "grammar-unit-16-passed", "Unit 16 Linking and contrasting passed", "unit-completion", 16, "derive", 7, "released"],
    ["GR156", "grammar-unit-17-passed", "Unit 17 Must and don't have to passed", "unit-completion", 17, "derive", 7, "released"],
    ["GR158", "grammar-unit-18-passed", "Unit 18 Someone, until, too much passed", "unit-completion", 18, "derive", 7, "released"],
    ["GR160", "grammar-one-secure", "First Secure Grammar Point", "secure-patterns", 1, "derive", 7, "released"],
    ["GR161", "grammar-twenty-five-secure", "25 grammar points Secure", "secure-patterns", 3, "derive", 7, "released"],
    ["GR162", "grammar-fifty-secure", "50 grammar points Secure", "secure-patterns", 4, "derive", 7, "released"],
    ["GR164", "grammar-hundred-secure", "100 grammar points Secure", "secure-patterns", 5, "derive", 7, "released"],
    ["GR193", "grammar-three-fixed-papers", "3 fixed papers passed", "fixed-papers", 1, "derive", 7, "released"],
    ["GR205", "grammar-weak-points-rebuilt", "Weak points rebuilt", "recovery", 1, "track", 10, "released"],
    ["GR210", "grammar-all-lessons-completed", "Every grammar lesson completed", "course-completion", 1, "derive", 7, "released"],
  ];

  const READING = [
    ["RD001", "reading-first-book", "Finish your first book", "books-finished", 1, "derive", 27, "released"],
    ["RD002", "reading-five-books", "Finish 5 different books", "books-finished", 2, "derive", 27, "released"],
    ["RD003", "reading-first-level-zero", "Finish your first Level 1 book", "level-zero", 1, "derive", 27, "released"],
    ["RD004", "reading-ten-books", "Finish 10 different books", "books-finished", 3, "derive", 27, "released"],
    ["RD005", "reading-twenty-five-books", "Finish 25 different books", "books-finished", 4, "derive", 27, "released"],
    ["RD006", "reading-five-level-s", "Finish 5 Starter books", "level-s", 1, "derive", 27, "released"],
    ["RD007", "reading-five-level-zero", "Finish 5 Level 1 books", "level-zero", 2, "derive", 27, "released"],
    ["RD008", "reading-first-level-one", "Finish your first Level 2 book", "level-one", 1, "derive", 27, "released"],
  ];

  const JOURNEY = [
    ["N5001", "n5-first-kana-session", "First SJP-5 kana session", "first-kana-session", 1, "derive", 8, "released"],
    ["N5002", "n5-first-vocab-session", "First SJP-5 vocabulary session", "first-vocab-session", 1, "derive", 8, "released"],
    ["N5003", "n5-first-kanji-session", "First SJP-5 kanji session", "first-kanji-session", 1, "derive", 8, "released"],
    ["N5004", "n5-first-grammar-session", "First SJP-5 grammar session", "first-grammar-session", 1, "derive", 8, "released"],
    ["N5005", "n5-four-sections-started", "All four sections started", "four-sections", 1, "derive", 8, "released"],
    ["N5006", "n5-study-days-5", "5 SJP-5 study days", "study-days", 1, "derive", 8, "released"],
    ["N5007", "n5-study-days-15", "15 SJP-5 study days", "study-days", 2, "derive", 8, "released"],
    ["N5008", "n5-study-days-30", "30 SJP-5 study days", "study-days", 3, "derive", 8, "released"],
    ["N5009", "n5-study-days-60", "60 SJP-5 study days", "study-days", 4, "derive", 8, "released"],
    ["N5010", "n5-study-days-100", "100 SJP-5 study days", "study-days", 5, "derive", 8, "released"],
    ["N5011", "n5-balanced-week", "A balanced SJP-5 week", "balanced-week", 1, "derive", 8, "released"],
    ["N5012", "n5-returned-to-study", "Returned to SJP-5", "return", 1, "track", 10, "released"],
    ["N5018", "n5-foundation-completed", "SJP-5 foundation completed", "foundation-completion", 1, "content", 26],
  ];

  const sections = { kana: KANA, vocab: VOCAB, kanji: KANJI, grammar: GRAMMAR, reading: READING, journey: JOURNEY };
  const entries = Object.freeze(Object.entries(sections).flatMap(([section, rows]) => rows.map(([
    reference, id, title, family, tier, readiness, deliverySession, status = "planned",
    ruleVersion = 1, contentVersion = INITIAL_CONTENT_VERSION
  ]) => Object.freeze({
    reference, id, title, level: "N5", section, family, tier, readiness, deliverySession,
    status, ruleVersion, contentVersion
  }))));
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const byReference = new Map(entries.map((entry) => [entry.reference, entry]));

  return Object.freeze({
    entries,
    INITIAL_CONTENT_VERSION,
    find: (id) => byId.get(id),
    forReference: (reference) => byReference.get(reference)
  });
});
