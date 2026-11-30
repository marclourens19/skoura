"use strict";

// The Vocab home (S3): how a word is spelled at a point in the course
// (src/shared/vocab-spelling.js) and the rows the Units home and unit pages
// draw (src/shared/vocab-home.js).
const assert = require("assert");
const spelling = require("../src/shared/vocab-spelling");
const home = require("../src/shared/vocab-home");
// Historical placements remain fixtures for the previously authored exercises.
const course = require("../src/shared/vocab-course").LEGACY;

const word = (id) => {
  const record = course.wordById(id);
  assert.ok(record, `${id} exists`);
  return record;
};
const plainIn = (id, grammarUnitId) => spelling.plain(spelling.spell(word(id), grammarUnitId));

// ---- Spelling: kanji from the start, furigana always on ---------------------------

{
  assert.equal(spelling.GRAMMAR_UNITS.length, 18, "one row per Grammar unit");
  assert.deepEqual(spelling.GRAMMAR_UNITS.map((unit) => unit.number), Array.from({ length: 18 }, (_, index) => index + 1));
  assert.equal(spelling.grammarUnit("the-past").number, 5);
  assert.equal(spelling.grammarUnit("nope"), null);

  // A kanji word shows in kanji with the record's furigana, in every unit,
  // even before Grammar writes that kanji (行 first appears in Grammar Unit 5).
  ["first-sentences", "everyday-actions", "the-past"].forEach((unitId) => {
    const iku = spelling.spellInUnit(word("iku"), course.unitById(unitId));
    assert.equal(iku.inKanji, true);
    assert.deepEqual(iku.segments, word("iku").segments, "the kanji form keeps the record's furigana");
    assert.equal(spelling.plain(iku), "行く");
  });
  assert.equal(spelling.plain(spelling.spell(word("n5-ichi"))), "一", "numbers are in kanji in Unit 2");
  assert.ok(spelling.spell(word("n5-ichi")).segments.some((segment) => typeof segment === "object" && segment.reading), "with furigana");

  // Kana words are unchanged.
  assert.deepEqual(spelling.spell(word("n5-hai")), { segments: word("n5-hai").segments, inKanji: false });
  assert.deepEqual(spelling.spell(null), { segments: [], inKanji: false });

  // Every placed kanji word carries furigana over each kanji.
  course.UNITS.forEach((unit) => unit.lessons.forEach((lesson) => lesson.words.forEach((id) => {
    const shown = spelling.spellInUnit(word(id), unit);
    // Vocab's beginner spellings (ある, ご飯; the Japanese review) are spelled
    // with the same reading as the record.
    if (spelling.WRITTEN[id]) {
      const read = shown.segments.map((segment) => (typeof segment === "string" ? segment : segment.reading)).join("");
      assert.equal(read, word(id).kana, `${id}'s beginner spelling reads as its record`);
    } else assert.equal(spelling.plain(shown), word(id).expression, `${id} is written as its record spells it`);
    shown.segments.filter((segment) => typeof segment === "string")
      .forEach((segment) => assert.ok(!/[㐀-鿿]/u.test(segment), `${id} has a kanji without furigana`));
  })));
}

// ---- Home rows and locking ----------------------------------------------------------

const statusFrom = (states) => (id) => states[id] || {};
// Finishing a lesson in the player marks its words learned (and met).
const meet = (states, lesson, extra = {}) => lesson.words.forEach((id) => { states[id] = { met: true, learned: true, ...extra }; });

{
  const empty = home.unitRows(course, statusFrom({}));
  assert.equal(empty.length, 26);
  assert.deepEqual(empty.map((row) => row.number), Array.from({ length: 26 }, (_, index) => index + 1));
  assert.equal(empty.reduce((sum, row) => sum + row.total, 0), 1249, "the rows hold all 1249 words");
  // A new learner: Unit 1 open with only its first lesson; every later unit
  // locked, waiting for the one before it.
  assert.equal(empty[0].state, "new");
  assert.equal(empty[0].unlocked, true);
  assert.deepEqual(empty[0].lessons.map((row) => row.unlocked), empty[0].lessons.map((_, index) => index === 0));
  empty.slice(1).forEach((row, index) => {
    assert.equal(row.state, "locked", `${row.unit.id} starts locked`);
    assert.equal(row.waitsForUnit, index + 1);
    assert.ok(row.lessons.every((lessonRow) => !lessonRow.unlocked));
  });
  assert.equal(empty[0].current, true, "a new learner starts at Unit 1");
  assert.equal(home.nextLesson(empty).lessonRow.lesson.id, course.UNITS[0].lessons[0].id);

  // Pairing: Unit 1 pairs with Grammar Unit 1; Unit 2 (Numbers) is a topic
  // after Grammar Unit 1; Unit 26 pairs with Grammar Unit 18.
  assert.equal(empty[0].grammarNumber, 1);
  assert.equal(empty[1].kind, "topic");
  assert.equal(empty[1].grammarNumber, 1);
  assert.equal(empty[25].grammarNumber, 18);
  assert.equal(empty.filter((row) => row.kind === "topic").length, 8);

  // Lesson colours follow Grammar's cycle.
  const colourCycle = ["indigo", "terracotta", "green", "plum", "teal", "amber"];
  assert.deepEqual(empty[0].lessons.map((row) => row.colour), empty[0].lessons.map((_, index) => colourCycle[index % colourCycle.length]));

  // Words met but never finished in a lesson (the old drill, or a lesson
  // left half way) don't complete it.
  const halfWay = {};
  course.UNITS[0].lessons[0].words.forEach((id) => { halfWay[id] = { met: true }; });
  const started = home.unitRows(course, statusFrom(halfWay));
  assert.equal(started[0].lessons[0].met, started[0].lessons[0].total);
  assert.equal(started[0].lessons[0].completed, false);
  assert.equal(started[0].lessons[1].unlocked, false);

  // Lessons open one at a time: finishing lesson 1 opens lesson 2.
  const states = {};
  meet(states, course.UNITS[0].lessons[0]);
  let rows = home.unitRows(course, statusFrom(states));
  assert.equal(rows[0].lessons[0].completed, true);
  assert.equal(rows[0].lessons[1].unlocked, true);
  assert.equal(rows[0].lessons[2].unlocked, false);
  assert.equal(rows[0].lessonsDone, 1);
  assert.equal(rows[0].state, "progress");
  assert.equal(home.nextLesson(rows).lessonRow.lesson.id, course.UNITS[0].lessons[1].id);

  // Words met out of order (in the old drill, say) don't complete a lesson
  // that isn't open yet.
  meet(states, course.UNITS[0].lessons[3]);
  rows = home.unitRows(course, statusFrom(states));
  assert.equal(rows[0].lessons[3].done, true);
  assert.equal(rows[0].lessons[3].completed, false);
  assert.equal(rows[0].lessonsDone, 1);

  // Every lesson of Unit 1 done: the unit is done, but Unit 2 stays locked
  // until the Unit 1 test is passed, and nothing is up next meanwhile.
  course.UNITS[0].lessons.forEach((lesson) => meet(states, lesson));
  rows = home.unitRows(course, statusFrom(states));
  assert.equal(rows[0].done, true);
  assert.equal(rows[0].state, "done");
  assert.equal(rows[1].state, "locked");
  assert.equal(home.nextLesson(rows), null, "the unit test is what's waiting");

  const passed = new Set(["first-sentences"]);
  rows = home.unitRows(course, statusFrom(states), { testPassed: (id) => passed.has(id) });
  assert.equal(rows[0].testPassed, true);
  assert.equal(rows[1].unlocked, true);
  assert.equal(rows[1].state, "new");
  assert.equal(rows[1].lessons[0].unlocked, true);
  assert.equal(rows[2].state, "locked");
  assert.equal(rows[1].current, true);
  assert.equal(home.nextLesson(rows).unitRow.unit.id, "numbers");

  // A passed test alone opens nothing: the unit's lessons must be done too.
  const onlyTest = home.unitRows(course, statusFrom({}), { testPassed: () => true });
  assert.equal(onlyTest[1].state, "locked");

  // Everything met and every test passed: no next lesson.
  const all = {};
  course.LESSONS.forEach((lesson) => meet(all, lesson));
  const finished = home.unitRows(course, statusFrom(all), { testPassed: () => true });
  assert.equal(home.nextLesson(finished), null);
  assert.ok(finished.every((row) => row.state === "done" && !row.current));
}

// ---- Dictionary: words from completed lessons --------------------------------------

{
  assert.deepEqual(home.learnedWords(home.unitRows(course, statusFrom({}))), [], "a new learner's dictionary is empty");
  const states = {};
  meet(states, course.UNITS[0].lessons[0]);
  meet(states, course.UNITS[0].lessons[2]);
  const learned = home.learnedWords(home.unitRows(course, statusFrom(states)));
  assert.deepEqual(learned.map((entry) => entry.id), course.UNITS[0].lessons[0].words, "only completed lessons add words");
  assert.ok(learned.every((entry) => entry.unitRow.number === 1 && entry.lessonRow.position === 1));

  // Categories come from the part of speech; every placed word has one.
  const ids = course.LESSONS.flatMap((lesson) => lesson.words);
  const known = new Set(home.CATEGORIES.map((category) => category.id));
  ids.forEach((id) => assert.ok(known.has(home.categoryOf(word(id))), `${id} has a category`));
  assert.equal(home.categoryOf(word("iku")), "verbs");
  assert.equal(home.categoryOf(word("watashi")), "nouns");
  assert.equal(home.categoryOf(word("n5-ichi")), "numbers");
  assert.ok(home.CATEGORIES.every((category) => ids.some((id) => home.categoryOf(word(id)) === category.id)), "no category is empty");

  // Search: spelling, reading, romaji or meaning.
  assert.ok(home.matchesSearch(word("iku"), "行"));
  assert.ok(home.matchesSearch(word("iku"), "いく"));
  assert.ok(home.matchesSearch(word("iku"), "iku"));
  assert.ok(home.matchesSearch(word("iku"), "GO"));
  assert.ok(home.matchesSearch(word("iku"), "  "));
  assert.ok(!home.matchesSearch(word("iku"), "cat"));
}

// ---- Sample words ----------------------------------------------------------------

{
  course.UNITS.forEach((unit) => {
    const samples = home.unitSamples(unit, course.wordById);
    assert.ok(samples.length >= Math.min(4, unit.lessons.reduce((sum, lesson) => sum + lesson.words.length, 0)) - 1, `${unit.id} has sample words`);
    assert.ok(samples.length <= 4);
    const texts = samples.map(({ id }) => spelling.plain(spelling.spellInUnit(word(id), unit)));
    assert.equal(new Set(texts).size, texts.length, `${unit.id} samples look different`);
    texts.forEach((text) => {
      assert.ok(!/[～〜]/u.test(text), `${unit.id} sample ${text} is a pattern`);
      assert.ok([...text].length <= 6, `${unit.id} sample ${text} is short`);
    });
    samples.forEach(({ id, lessonIndex }) => assert.ok(unit.lessons[lessonIndex].words.includes(id), `${id} comes from lesson ${lessonIndex + 1}`));
    // One from each lesson before a second from any.
    const eligibleLessons = unit.lessons.filter(lesson => lesson.words.some(id => !/[～〜]/u.test(word(id).expression)));
    const fromLessons = samples.slice(0, Math.min(eligibleLessons.length, 4)).map((sample) => sample.lessonIndex);
    assert.equal(new Set(fromLessons).size, fromLessons.length, `${unit.id} samples spread over its lessons`);
    unit.lessons.forEach((lesson) => {
      const ids = home.lessonSamples(lesson, unit, course.wordById);
      assert.ok(ids.length >= 1 && ids.length <= 3);
      ids.forEach((id) => assert.ok(lesson.words.includes(id)));
    });
  });
  // A lone kana that reads as a particle is never chosen while a longer word is there.
  course.UNITS.forEach((unit) => unit.lessons.forEach((lesson) => {
    const longer = lesson.words.some((id) => !/^[ぁ-ゖァ-ヺー]$/u.test(spelling.plain(spelling.spellInUnit(word(id), unit))));
    if (!longer) return;
    home.lessonSamples(lesson, unit, course.wordById).forEach((id) => {
      assert.ok(!/^[ぁ-ゖァ-ヺー]$/u.test(spelling.plain(spelling.spellInUnit(word(id), unit))), `${lesson.id} shows a lone kana`);
    });
  }));
}

console.log("Vocab home unit tests passed.");
