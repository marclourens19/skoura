(function exposeVocabMilestoneProgress(root, factory) {
  const common = typeof module === "object" && module.exports;
  const api = factory(
    common ? require("./vocab-course") : root.VocabCourse,
    common ? require("./vocab-foundations") : root.VocabFoundations,
    common ? require("./word-progress") : root.WordProgress,
    common ? require("./vocab-scene-lessons-data") : root.VocabSceneLessonsData,
    common ? require("./vocab-lessons-data") : root.VocabLessonsData
  );
  if (common) module.exports = api;
  else root.VocabMilestoneProgress = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (course, foundations, words, scenes, authored) => {
  "use strict";

  const canonicalIds = [...new Set(course.LESSONS.flatMap((lesson) => lesson.words))]
    .filter((id) => course.wordById(id));
  const sceneReady = (lesson) => Boolean(scenes.lessonById(lesson.id));
  const olderLessonReady = (lesson) => Boolean(course.lessonContent(authored, lesson.id));
  const playableLessons = course.CORE_LESSONS.filter((lesson) => lesson.words.length
    && (sceneReady(lesson) || olderLessonReady(lesson)));
  const meetingPeople = course.UNITS.find((unit) => unit.id === "vocab-meeting-people");
  const unitLessons = meetingPeople?.lessons || [];
  // This mirrors the unit test's two playable formats and prevents a preview
  // or a pass imported from a different course layout from standing in for lessons.
  const unitReady = unitLessons.length > 0 && unitLessons.every((lesson) => lesson.words.length > 0)
    && (unitLessons.every(sceneReady) || unitLessons.every(olderLessonReady));

  function measure({ wordRecord, recall, quizProgress } = {}) {
    // Two copies of a saved recall record are merged, not added. The lesson's
    // self-marked "known" flag never enters this verified recall count.
    const stats = words.vocabWordsWithRecord(recall, wordRecord);
    const mastered = canonicalIds.filter((id) => foundations.isStrong(stats[id])).length;
    const completed = (lesson) => lesson.words.every((id) => words.learnedWord(wordRecord, id));
    const firstLesson = {
      current: Number(playableLessons.some(completed)),
      target: Number(playableLessons.length > 0)
    };
    const unitOne = { current: 0, target: 0 };
    if (unitReady) {
      const lessonsDone = unitLessons.filter(completed).length;
      const passedAt = quizProgress?.units?.[meetingPeople.id]?.passedAt;
      const passed = Number.isFinite(passedAt) && passedAt > 0;
      unitOne.current = lessonsDone + Number(lessonsDone === unitLessons.length && passed);
      unitOne.target = unitLessons.length + 1;
    }
    return { mastered, total: canonicalIds.length, firstLesson, unitOne };
  }

  return Object.freeze({ measure });
});
