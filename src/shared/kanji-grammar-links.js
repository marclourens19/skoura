(function exposeKanjiGrammarLinks(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KanjiGrammarLinks = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createKanjiGrammarLinks() {
  "use strict";

  // Which Grammar units, lessons and points write each kanji, and which kanji
  // each unit brings in. Everything comes from the lessons' furigana markup
  // ([漢字|かんじ]), the same text Grammar draws, so the links can never drift
  // from the lessons. A kanji belongs to the first unit whose lessons write
  // it; a unit's test and the Exam Practice papers may only use kanji their
  // units, or earlier ones, have brought in.

  const KANJI = /[一-鿿]/gu;
  const FURIGANA_BASE = /\[([^\]|]+)\|/g;

  // The kanji under furigana anywhere in a lesson, test or paper, in the
  // order they are written.
  function kanjiIn(value) {
    const found = [];
    for (const match of JSON.stringify(value ?? "").matchAll(FURIGANA_BASE)) {
      (match[1].match(KANJI) || []).forEach((character) => {
        if (!found.includes(character)) found.push(character);
      });
    }
    return found;
  }

  // lessonsData is grammar-lessons-data.js: { UNITS, LESSONS, UNIT_TESTS }.
  function build(lessonsData) {
    const units = Array.isArray(lessonsData?.UNITS) ? lessonsData.UNITS : [];
    const lessons = Array.isArray(lessonsData?.LESSONS) ? lessonsData.LESSONS : [];
    const tests = Array.isArray(lessonsData?.UNIT_TESTS) ? lessonsData.UNIT_TESTS : [];
    const byKanji = new Map();
    const unitRows = units.map((unit, index) => {
      const number = index + 1;
      const fresh = [];
      lessons.filter((lesson) => lesson.unit === unit.id).forEach((lesson) => {
        kanjiIn(lesson).forEach((character) => {
          let row = byKanji.get(character);
          if (!row) {
            row = { character, firstUnit: number, firstLessonId: lesson.id, units: [], lessonIds: [], pointIds: [] };
            byKanji.set(character, row);
            fresh.push(character);
          }
          if (!row.units.includes(number)) row.units.push(number);
          if (!row.lessonIds.includes(lesson.id)) row.lessonIds.push(lesson.id);
          (lesson.pointIds || []).forEach((id) => { if (!row.pointIds.includes(id)) row.pointIds.push(id); });
        });
      });
      const test = tests.find((entry) => entry.unit === unit.id);
      return { id: unit.id, number, title: unit.title, kanji: fresh, testKanji: test ? kanjiIn(test) : [] };
    });
    const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));

    function forKanji(character) {
      return byKanji.get(String(character)) || null;
    }

    function firstUnit(character) {
      return forKanji(character)?.firstUnit || 0;
    }

    // The kanji Grammar first writes in the lessons whose main point (the
    // first of its pointIds) is this one. Review lessons list many points, so
    // only the main one counts.
    function kanjiForPoint(pointId) {
      return [...byKanji.values()]
        .filter((row) => lessonById.get(row.firstLessonId)?.pointIds?.[0] === pointId)
        .map((row) => row.character);
    }

    // Kanji in a unit's test, or a paper covering units up to `lastUnit`,
    // that no lesson in those units has written yet.
    function kanjiAhead(value, lastUnit) {
      return kanjiIn(value).filter((character) => !(firstUnit(character) > 0 && firstUnit(character) <= lastUnit));
    }

    return Object.freeze({
      units: unitRows,
      // Every kanji Grammar writes, in the order the units first write them.
      order: [...byKanji.keys()],
      forKanji,
      firstUnit,
      kanjiForPoint,
      kanjiAhead
    });
  }

  return Object.freeze({ kanjiIn, build });
});
