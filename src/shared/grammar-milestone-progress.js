(function exposeGrammarMilestoneProgress(root, factory) {
  const common = typeof module === "object" && module.exports;
  const api = factory(
    common ? require("./grammar-lessons-engine") : root.GrammarLessonsEngine,
    common ? require("./grammar-lessons-data") : root.GrammarLessonsData,
    common ? require("./grammar-exam-engine") : root.GrammarExamEngine,
    common ? require("./grammar-exam-data") : root.GrammarExamData
  );
  if (common) module.exports = api;
  else root.GrammarMilestoneProgress = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (lessons, lessonData, exams, examData) => {
  "use strict";

  const unitIds = new Set(lessonData.UNITS.map((unit) => unit.id));
  const path = lessons.loadLessons(lessonData.LESSONS, { knownUnit: (id) => unitIds.has(id) });
  const unitTests = lessons.loadUnitTests(lessonData.UNIT_TESTS, path);
  const fixedIds = new Set(exams.loadExams(examData).papers.map((paper) => paper.id));
  const paperTarget = 3;

  function measure({ lessonProgress, examProgress } = {}) {
    const progress = lessons.normaliseProgress(lessonProgress);
    const completed = path.map(({ id }) => progress.lessons[id]).filter((record) => record?.completed);
    const first = progress.lessons[path[0]?.id];
    const units = lessonData.UNITS.map(({ id }) => {
      const record = progress.units[id];
      return {
        current: Number(Boolean(record?.passed)),
        target: Number(Boolean(unitTests.get(id)?.length)),
        completedAt: record?.passed ? record.firstPassedAt : 0
      };
    });
    const papers = exams.normaliseProgress(examProgress).papers;
    const passed = [...fixedIds].map((id) => papers[id]).filter((record) => record?.passed);
    return {
      firstLesson: {
        current: Number(Boolean(first?.completed)),
        target: Number(path.length > 0),
        completedAt: first?.completed ? first.firstCompletedAt : 0
      },
      units,
      everyLesson: {
        current: completed.length,
        target: path.length,
        completedAt: path.length > 0 && completed.length === path.length && completed.every((record) => record.firstCompletedAt > 0)
          ? Math.max(...completed.map((record) => record.firstCompletedAt)) : 0
      },
      fixedPapers: {
        current: passed.length,
        target: fixedIds.size >= paperTarget ? paperTarget : 0,
        // An older pass without a date could have been one of the first three.
        completedAt: passed.every((record) => record.firstPassedAt > 0)
          ? passed.map((record) => record.firstPassedAt).sort((a, b) => a - b)[paperTarget - 1] || 0 : 0
      }
    };
  }

  // What the Grammar course suggests next, as its lessons home does: the
  // next open lesson, or a unit test that is ready. For Profile.
  function nextStep(lessonProgress) {
    const progress = lessons.normaliseProgress(lessonProgress);
    const overview = lessons.unitOverview(lessonData.UNITS, path, progress, { hasTest: (id) => Boolean(unitTests.get(id)?.length) });
    const next = lessons.suggestNext(overview);
    const done = path.filter(({ id }) => progress.lessons[id]?.completed).length;
    const unit = next.unit ? { number: next.unit.number, title: next.unit.unit?.title || "" } : null;
    if (next.type === "lesson") return { type: "lesson", lesson: { number: next.lesson.position, title: next.lesson.lesson.title }, unit, done, total: path.length };
    if (next.type === "test") return { type: "test", unit, done, total: path.length };
    return { type: "done", done, total: path.length };
  }

  return Object.freeze({ measure, nextStep });
});
