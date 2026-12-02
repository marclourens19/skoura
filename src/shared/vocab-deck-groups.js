(function exposeVocabDeckGroups(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const course = isNode ? require("./vocab-course.js") : root.VocabCourse;
  const api = factory(course);
  if (isNode) module.exports = api;
  else root.VocabDeckGroups = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckGroups(course) {
  "use strict";

  // The Skoura N5 deck's word groups: the batches its cards are written in
  //. Each is a unit,
  // or a run of a big unit's lessons, in course order; together they hold
  // every word once. A group's cards live in vocab-deck-cards/<id>.js.
  const GROUPS = Object.freeze([
    ["u01", 1, null, 3], ["u02", 2, null, 4], ["u03", 3, null, 5],
    ["u04a", 4, [1, 8], 6], ["u04b", 4, [9, 14], 7],
    ["u05", 5, null, 8], ["u06", 6, null, 9], ["u07", 7, null, 10],
    ["u08a", 8, [1, 5], 11], ["u08b", 8, [6, 10], 12],
    ["u09a", 9, [1, 5], 13], ["u09b", 9, [6, 10], 14],
    ["u10", 10, null, 15], ["u11", 11, null, 16], ["u12", 12, null, 17],
    ["u13", 13, null, 18], ["u14", 14, null, 19], ["u15", 15, null, 20],
    ["u16a", 16, [1, 7], 21], ["u16b", 16, [8, 12], 22]
  ].map(([id, unit, lessons, session]) => Object.freeze({ id, unit, lessons, session })));

  // Each word once, in course order, in the group of its first lesson.
  const placed = new Map();
  const groupWords = new Map(GROUPS.map((group) => [group.id, []]));
  if (course) {
    course.UNITS.forEach((unit) => unit.lessons.forEach((lesson, index) => {
      const group = GROUPS.find((item) => item.unit === unit.number
        && (!item.lessons || (index + 1 >= item.lessons[0] && index + 1 <= item.lessons[1])));
      lesson.words.forEach((id) => {
        if (placed.has(id) || !course.wordById(id) || !group) return;
        placed.set(id, group.id);
        groupWords.get(group.id).push(id);
      });
    }));
  }

  function byId(id) {
    return GROUPS.find((group) => group.id === id) || null;
  }

  function title(group) {
    const unit = course?.UNITS.find((item) => item.number === group.unit);
    const name = unit ? `Unit ${unit.number} ${unit.title}` : `Unit ${group.unit}`;
    return group.lessons ? `${name}, Lessons ${group.lessons[0]}–${group.lessons[1]}` : name;
  }

  return Object.freeze({
    GROUPS,
    byId,
    bySession: (session) => GROUPS.find((group) => group.session === Number(session)) || null,
    title,
    wordsOf: (id) => Object.freeze([...(groupWords.get(id) || [])]),
    groupOf: (wordId) => placed.get(wordId) || null
  });
});
