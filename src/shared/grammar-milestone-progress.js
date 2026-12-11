(function exposeGrammarMilestoneProgress(root, factory) {
  const common = typeof module === "object" && module.exports;
  const api = factory(
    common ? require("./grammar-lessons-engine") : root.GrammarLessonsEngine,
    common ? require("./grammar-lessons-summary") : root.GrammarLessonsSummary,
    common ? require("./grammar-exam-engine") : root.GrammarExamEngine
  );
  if (common) module.exports = api;
  else root.GrammarMilestoneProgress = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (lessons, summary, exams) => {
  "use strict";

  // The course from its summary (grammar-lessons-summary.js, built from the
  // lessons by scripts/build-grammar-lessons.js), so neither Profile nor
  // Today loads the lessons themselves.
  const lessonData = summary;
  // In unlock order, as the engine's loadLessons gives them.
  const path = Object.freeze([...summary.LESSONS].sort((left, right) => left.order - right.order));
  const hasOwnTest = (id) => summary.UNIT_QUESTIONS[id] > 0;
  const fixedIds = new Set(summary.FIXED_PAPER_IDS);
  const paperTarget = 3;

  function measure({ lessonProgress, examProgress } = {}) {
    const progress = lessons.normaliseProgress(lessonProgress);
    const completed = path.map(({ id }) => progress.lessons[id]).filter((record) => record?.completed);
    const first = progress.lessons[path[0]?.id];
    const units = lessonData.UNITS.map(({ id }) => {
      const record = progress.units[id];
      return {
        current: Number(Boolean(record?.passed)),
        target: Number(hasOwnTest(id)),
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
    const overview = lessons.unitOverview(lessonData.UNITS, path, progress, { hasTest: hasOwnTest });
    const next = lessons.suggestNext(overview);
    const done = path.filter(({ id }) => progress.lessons[id]?.completed).length;
    const unit = next.unit ? { number: next.unit.number, title: next.unit.unit?.title || "" } : null;
    if (next.type === "lesson") return { type: "lesson", lesson: { number: next.lesson.position, title: next.lesson.lesson.title }, unit, done, total: path.length };
    if (next.type === "test") return { type: "test", unit, done, total: path.length };
    return { type: "done", done, total: path.length };
  }

  // The next step as the Grammar lessons page gives it (its nextForTask),
  // for Today's Grammar task: a unit has a test when its test asks any
  // questions, its lessons' quiz questions included.
  function taskStep(lessonProgress) {
    const progress = lessons.normaliseProgress(lessonProgress);
    const overview = lessons.unitOverview(lessonData.UNITS, path, progress, { hasTest: (id) => summary.UNIT_TEST_LENGTH[id] > 0 });
    const next = lessons.suggestNext(overview);
    if (next.type === "lesson") {
      return { type: "lesson", lessonId: next.lesson.lesson.id, position: next.lesson.position, title: lessons.plainText(next.lesson.lesson.title) };
    }
    if (next.type === "test") return { type: "test", unitKey: next.unit.key, unitNumber: next.unit.number };
    return { type: "done" };
  }

  return Object.freeze({ measure, nextStep, taskStep });
});
