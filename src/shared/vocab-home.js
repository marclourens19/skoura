(function exposeVocabHome(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const spelling = isNode ? require("./vocab-spelling.js") : root.VocabSpelling;
  const api = factory(spelling);
  if (isNode) module.exports = api;
  else root.VocabHome = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabHome(spelling) {
  "use strict";

  // What the Vocab home and unit pages show, worked out from the course
  // (VocabCourse) and the shared word record. Pure: the caller passes
  // status(wordId) → { met, knows, learned, readsKanji }
  // (WordProgressView.status in the app), so the same rows can be checked
  // in Node.
  //
  // A lesson counts as done once the lesson player has finished it, which
  // marks every word in it learned. Words met elsewhere (the Practice drill,
  // or a lesson left half way) show as met but don't finish a lesson.
  //
  // Units and lessons open as Grammar's do. Unit 1 is open; each later unit
  // opens once every lesson in the unit before it is done and its unit test
  // is passed (testPassed(unitId), which the unit tests will record). Inside
  // an open unit, lessons open one at a time. A lesson is completed when it
  // is open and done; only completed lessons count towards a unit and add
  // their words to the dictionary.

  // The Grammar lesson colours, in the same cycle (grammar-lessons-engine.js).
  const COLOURS = Object.freeze(["indigo", "terracotta", "green", "plum", "teal", "amber"]);
  const colourFor = (position) => COLOURS[(Math.max(1, position) - 1) % COLOURS.length];

  function lessonRow(lesson, position, status, unlocked = true) {
    let met = 0;
    let known = 0;
    let learned = 0;
    lesson.words.forEach((id) => {
      const state = status(id) || {};
      if (state.met || state.learned) met += 1;
      if (state.knows) known += 1;
      if (state.learned) learned += 1;
    });
    const total = lesson.words.length;
    const done = learned === total;
    return Object.freeze({
      lesson, position, colour: colourFor(position), total, met, known, done, started: met > 0,
      learnedIds: Object.freeze(lesson.words.filter((id) => Boolean(status(id)?.learned))),
      unlocked, completed: unlocked && done
    });
  }

  // One row per unit, in course order. state: "locked", "done" (every lesson
  // completed), "progress" (some words met) or "new". unlockAll opens every
  // unit and lesson. previewUnitId opens the lessons of a single open unit.
  function unitRows(course, status, { testPassed = () => false, independent = false, unlockAll = false, previewUnitId = "" } = {}) {
    const rows = [];
    course.UNITS.forEach((unit, unitIndex) => {
      const previous = rows[unitIndex - 1];
      const unitOpen = independent || unlockAll || !previous || (previous.done && Boolean(testPassed(previous.unit.id)));
      const previewLessons = unlockAll || unit.id === previewUnitId;
      const lessons = [];
      unit.lessons.forEach((lesson, index) => {
        const open = unitOpen && (previewLessons || index === 0 || lessons[index - 1].completed);
        lessons.push(lessonRow(lesson, index + 1, status, open));
      });
      const sum = (key) => lessons.reduce((total, row) => total + row[key], 0);
      const lessonsDone = lessons.filter((row) => row.completed).length;
      const met = sum("met");
      const done = lessonsDone === lessons.length;
      const grammar = spelling.grammarUnit(unit.grammarUnit || unit.afterGrammarUnit);
      rows.push({
        unit,
        topicCourse: Boolean(course.CORE_LESSONS),
        number: unit.number,
        kind: unit.kind,
        // The Grammar unit it pairs with, or for a topic unit the one before it.
        grammarNumber: grammar?.number || 0,
        grammarUnitId: grammar?.id || "",
        lessons,
        optionalLessons: (unit.optionalLessons || []).map((lesson, index) => lessonRow(lesson, index + 1, status, true)),
        total: sum("total"),
        met,
        known: sum("known"),
        lessonsDone,
        done,
        unlocked: unitOpen,
        testPassed: Boolean(testPassed(unit.id)),
        // A locked unit waits for the unit before it.
        waitsForUnit: unitOpen ? 0 : unitIndex,
        state: !unitOpen ? "locked" : done ? "done" : met > 0 ? "progress" : "new",
        current: false
      });
    });
    const next = nextLesson(rows);
    if (next) next.unitRow.current = true;
    return rows.map((row) => Object.freeze(row));
  }

  function collectionRows(course, status) {
    return unitRows({ ...course, UNITS: course.COLLECTIONS || [] }, status, { independent: true });
  }

  // The first open lesson in course order that isn't completed, or null
  // when there is none: the course is finished, or a unit test is waiting.
  function nextLesson(rows) {
    for (const unitRow of rows) {
      const lessonRow = unitRow.lessons.find((row) => row.unlocked && !row.completed);
      if (lessonRow) return { unitRow, lessonRow };
    }
    return null;
  }

  // Every word from completed lessons, in teaching order, with where it was
  // taught: what the dictionary shows. As in Grammar and Kanji, a word joins
  // the dictionary only once the lesson that teaches it is completed: open
  // in the course and every word done. A word done elsewhere (an earlier
  // course layout, a lesson still part way) waits for its lesson.
  function learnedWords(rows) {
    return rows.flatMap((unitRow) => [...unitRow.lessons, ...(unitRow.optionalLessons || [])]
      .filter((row) => row.completed)
      .flatMap((lessonRow) => lessonRow.lesson.words.map((id) => Object.freeze({ id, unitRow, lessonRow }))));
  }

  // What the Dictionary and Practice show: every word met in the Skoura N5
  // deck (studied at least once; isSeen says so), plus any from a completed
  // lesson, in course order and each once, with where it's taught. Give it
  // rows with every lesson open (unitRows with unlockAll).
  function seenWords(rows, isSeen = () => false) {
    const shown = new Set();
    return rows.flatMap((unitRow) => [...unitRow.lessons, ...(unitRow.optionalLessons || [])]
      .flatMap((lessonRow) => lessonRow.lesson.words
        .filter((id) => (lessonRow.completed || isSeen(id)) && !shown.has(id) && shown.add(id))
        .map((id) => Object.freeze({ id, unitRow, lessonRow }))));
  }

  // Dictionary categories, from each word's part of speech.
  const CATEGORIES = Object.freeze([
    { id: "nouns", label: "Nouns and pronouns" },
    { id: "verbs", label: "Verbs" },
    { id: "adjectives", label: "Adjectives" },
    { id: "numbers", label: "Numbers and counters" },
    { id: "time", label: "Time words" },
    { id: "expressions", label: "Expressions" },
    { id: "other", label: "Other" }
  ].map((category) => Object.freeze(category)));

  function categoryOf(word) {
    const part = String(word?.partOfSpeech || "");
    if (/^Verb/u.test(part)) return "verbs";
    if (/adjective/u.test(part)) return "adjectives";
    if (/^Number/u.test(part)) return "numbers";
    if (/^Time/u.test(part)) return "time";
    if (/^(?:Noun|Pronoun)/u.test(part)) return "nouns";
    if (/^Expression/u.test(part)) return "expressions";
    return "other";
  }

  // A word matches a search by its spelling, reading, romaji or meaning.
  function matchesSearch(word, query) {
    const text = String(query || "").trim().toLowerCase();
    if (!text) return true;
    return [word.expression, word.kana, ...(word.romaji || []), ...(word.meanings || [])]
      .some((value) => String(value || "").toLowerCase().includes(text));
  }

  // Words worth showing on a card: short ones first, ones written in kanji
  // before kana, and never a pattern like ～時 or a lone kana such as に,
  // which reads as a particle. Two words that look the same show once. Ties
  // keep teaching order.
  function rankWords(ids, unit, wordById) {
    const seen = new Set();
    return ids
      .map((id, index) => {
        const word = wordById(id);
        if (!word) return null;
        const written = spelling.spellInUnit(word, unit);
        const text = spelling.plain(written);
        const length = [...text].length;
        const score = (/[～〜]/u.test(text) ? 100 : 0)
          + (length === 1 && !written.inKanji ? 20 : 0)
          + (length > 4 ? 10 + length : length)
          - (written.inKanji ? 0.5 : 0);
        return { id, index, score, text };
      })
      .filter(Boolean)
      .sort((left, right) => left.score - right.score || left.index - right.index)
      .filter((entry) => !seen.has(entry.text) && seen.add(entry.text))
      .map((entry) => entry.id);
  }

  // Up to `count` sample words for a unit card: one from each lesson in turn.
  function unitSamples(unit, wordById, count = 4) {
    const ranked = unit.lessons.map((lesson) => rankWords(lesson.words, unit, wordById)
      .filter((id) => !/[～〜]/u.test(wordById(id).expression)));
    const picked = [];
    const shown = new Set();
    for (let round = 0; picked.length < count && ranked.some((list) => list.length > round); round += 1) {
      ranked.forEach((list, lessonIndex) => {
        const id = list[round];
        const text = id && spelling.plain(spelling.spellInUnit(wordById(id), unit));
        if (picked.length < count && id && !shown.has(text)) {
          shown.add(text);
          picked.push({ id, lessonIndex });
        }
      });
    }
    return picked;
  }

  function lessonSamples(lesson, unit, wordById, count = 3) {
    return rankWords(lesson.words, unit, wordById).slice(0, count);
  }

  return Object.freeze({ COLOURS, CATEGORIES, colourFor, lessonRow, unitRows, collectionRows, nextLesson, learnedWords, seenWords, categoryOf, matchesSearch, rankWords, unitSamples, lessonSamples });
});
