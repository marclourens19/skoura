"use strict";
const assert = require("assert");
const api = require("../src/shared/vocab-quiz");
// Historical placements remain fixtures for the previously authored exercises.
const course = require("../src/shared/vocab-course").LEGACY;
const data = require("../src/shared/vocab-lessons-data");
const grammar = require("../src/shared/n5-grammar-data");
const grammarEngine = require("../src/shared/grammar-lessons-engine");
const lookups = { wordById: course.wordById, pointById: grammar.pointById };
const content = (id) => course.lessonContent(data, id);
const greetings = course.lessonById("first-sentences-greetings");
const questions = api.lessonQuestions(greetings, content(greetings.id), lookups);
assert.equal(questions.length, 10);
assert.equal(api.passMark(10), 8);
assert.equal(questions.filter((question) => question.type === "order").length, 2, "two build-the-sentence questions, nothing typed");
assert.ok(questions.every((question) => ["choice", "order"].includes(question.type)), "every question is chosen or built from pieces");
assert.equal(questions.filter((question) => question.format === "Complete the exchange").length, 2);
assert.deepEqual([...new Set(questions.flatMap((question) => question.wordIds))].sort(), [...greetings.words].sort(), "all twelve phrases are assessed");
const inOrder = (question) => question.exercise.tiles.map((_, index) => index);
for (const question of questions.filter((item) => item.type === "order")) {
  const { exercise } = question;
  assert.ok(exercise.translation && exercise.decoys.length >= 2, `${question.id} shows the English and has wrong pieces`);
  const check = api.createRun([question]);
  assert.equal(check.answer([]), null, "an empty line can't be checked");
  assert.equal(check.answer(inOrder(question)).correct, true, `${question.id} accepts its pieces in order`);
  const reversed = api.createRun([question]).answer(inOrder(question).reverse());
  assert.equal(reversed.correct, false, `${question.id} rejects the pieces reversed`);
  assert.ok(reversed.answerText && reversed.givenText, "a miss shows the answer and what was built");
  const decoy = api.createRun([question]).answer([...inOrder(question).slice(0, -1), exercise.tiles.length]);
  assert.equal(decoy.correct, false, `${question.id} rejects a wrong piece`);
  assert.match(decoy.message, /doesn't belong/u);
}
for (const scene of data.GUIDES[greetings.id].sections) {
  const task = scene.practice;
  if (!task) continue;
  assert.ok(task.translation && task.tiles.length && task.decoys.length && !task.answers && !task.targets, scene.key + " practice is a piece builder");
  const exercise = { pointIds: [], ...task, type: "order", also: [] };
  assert.equal(grammarEngine.judgeOrder(exercise, task.tiles.map((_, index) => index)).correct, true, scene.key + " taught pieces in order");
  assert.equal(grammarEngine.judgeOrder(exercise, [task.tiles.length]).correct, false, scene.key + " a wrong piece");
}
const attention = questions.find(q => q.id === "dialogue-attention-thanks");
const checkDialogue = api.createRun([attention]);
assert.equal(checkDialogue.answer(attention.exercise.tiles[1]).correct, false, "reversed conversational actions are explained");
assert.match(checkDialogue.current().answer.message, /attention first/u);

function finish(wrong) {
  const run = api.createRun(questions);
  for (let index = 0; index < questions.length; index += 1) {
    const question = run.current().question;
    const miss = index < wrong;
    const input = question.type === "order" ? (miss ? inOrder(question).reverse() : inOrder(question)) : question.exercise.tiles[miss ? 1 : 0];
    const result = run.answer(input);
    assert.ok(result);
    assert.equal(run.answer(input), null, "an answered question can't count twice");
    run.next();
  }
  return run.score();
}
const passed = finish(2);
assert.equal(passed.correct, 8);
assert.equal(passed.passed, true);
assert.equal(finish(3).passed, false);
let progress = api.recordResult(null, "lesson", greetings.id, passed, 100);
progress = api.recordResult(progress, "lesson", greetings.id, finish(3), 200);
assert.equal(progress.lessons[greetings.id].passedAt, 100, "failed retakes preserve the earlier pass");
assert.equal(progress.lessons[greetings.id].attempts, 2);
assert.equal(progress.lessons[greetings.id].bestPercent, 80);
assert.deepEqual(api.normaliseProgress(JSON.parse(JSON.stringify(progress))), progress);
assert.deepEqual(progress.lessons[greetings.id].history, [
  { at: 100, correct: 8, total: 10, passed: true },
  { at: 200, correct: finish(3).correct, total: 10, passed: false }
], "every attempt is kept in order");
let many = null;
for (let attempt = 1; attempt <= 55; attempt += 1) many = api.recordResult(many, "unit", "vocab-meeting-people", { correct: 1, total: 2, percent: 50, passed: false }, attempt);
assert.equal(many.units["vocab-meeting-people"].history.length, 50, "only the latest 50 attempts are kept");
assert.equal(many.units["vocab-meeting-people"].history[0].at, 6);
const unit = api.unitQuestions(course.UNITS[0], content, lookups);
assert.equal(unit.length, 20);
assert.equal(new Set(unit.map((question) => question.lessonId)).size, course.UNITS[0].lessons.length);
assert.ok(unit.some((question) => question.type === "order"));
assert.ok(unit.every((question) => ["choice", "order"].includes(question.type)));
assert.deepEqual(api.unitQuestions(course.UNITS[1], content, lookups), [], "unwritten content cannot grant a pass");
assert.deepEqual(api.lessonQuestions(greetings, null, lookups), []);
assert.equal(api.createRun(questions).score().passed, false, "an abandoned run cannot pass");
console.log("Vocab quiz unit tests passed.");
