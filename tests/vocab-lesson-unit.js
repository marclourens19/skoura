"use strict";

// The Vocab lesson (S4): what a word shows (tags, parts, kanji), the Use
// drills checked with Grammar's judges, the player's state, saving what it
// reports to the shared word record (src/shared/vocab-lesson-player.js,
// WordProgress.recordLesson), and the Skoura Vocab deck (vocab-decks.js).
const assert = require("assert");
const player = require("../src/shared/vocab-lesson-player");
// Historical placements remain fixtures for the previously authored exercises.
const course = require("../src/shared/vocab-course").LEGACY;
const content = require("../src/shared/vocab-lessons-data");
const grammar = require("../src/shared/n5-grammar-data");
const engine = require("../src/shared/grammar-lessons-engine");
const words = require("../src/shared/word-progress");
const home = require("../src/shared/vocab-home");
const decks = require("../src/shared/vocab-decks");

const word = (id) => {
  const record = course.wordById(id);
  assert.ok(record, `${id} exists`);
  return record;
};
const affixes = player.affixIndex(course.LESSONS.flatMap((lesson) => lesson.words).map(course.wordById));
const lookups = { wordById: course.wordById, pointById: grammar.pointById, affixes };
const specFor = (lessonId, options) => player.lessonSpec(course.lessonById(lessonId), course.lessonContent(content, lessonId), lookups, options);

// ---- What a word shows: tags, parts, kanji ---------------------------------------

{
  // Furigana markup, with the ～ of an affix outside the brackets.
  assert.equal(player.wordMarkup(word("nihongo")), "[日本語|にほんご]");
  assert.equal(player.wordMarkup(word("n5-go-2")), "～[語|ご]");
  assert.equal(player.wordMarkup(word("n5-nan")), "[何|なん]～");
  assert.equal(player.wordMarkup(word("vocab-ogenkide")), "お[元気|げんき]で");
  assert.equal(player.wordMarkup(word("n5-hai")), "はい");

  // Verb groups: from the content, or from the reading where it's certain.
  assert.equal(player.verbGroup(word("n5-chigau"), null), "う-verb", "違う ends in う");
  assert.equal(player.verbGroup(word("kuru"), null), "irregular");
  assert.equal(player.verbGroup(word("taberu"), null), "", "食べる could be either from its reading");
  assert.equal(player.verbGroup(word("taberu"), { group: "る-verb" }), "る-verb", "the content says");
  assert.equal(player.verbGroup(word("nihon"), null), "", "not a verb");
  assert.deepEqual(player.tags(word("n5-chigau"), null), ["Verb", "う-verb (group 1)"]);
  assert.deepEqual(player.tags(word("n5-kawaii"), null), ["い-adjective"], "the adjective type is its part of speech");
  assert.deepEqual(player.tags(word("n5-hai"), { partOfSpeech: "Expression" }), ["Expression"], "content replaces a catch-all label");

  // Word parts: a course prefix or suffix whose reading matches.
  const parts = (id, entry = null) => player.parts(word(id), entry, lookups).map((piece) => [piece.markup, piece.wordId]);
  assert.deepEqual(parts("nihongo"), [["[日本|にほん]", "nihon"], ["～[語|ご]", "n5-go-2"]]);
  assert.deepEqual(parts("n5-eigo"), [["[英|えい]", ""], ["～[語|ご]", "n5-go-2"]], "a base that isn't a word keeps its reading");
  assert.deepEqual(parts("n5-gaikokujin"), [["[外国|がいこく]", "n5-gaikoku"], ["～[人|じん]", "n5-jin"]]);
  assert.deepEqual(parts("vocab-okuni"), [["お～", "n5-o"], ["[国|くに]", "n5-kuni"]], "a prefix comes first");
  assert.deepEqual(parts("hito"), [], "a word on its own has no parts");
  assert.deepEqual(parts("n5-go-2"), [], "nor does an affix");
  assert.deepEqual(parts("n5-ryuugakusei"), [], "生 is not a course suffix");
  assert.deepEqual(parts("n5-ryuugakusei", { parts: [{ ja: "[留学|りゅうがく]", en: "studying abroad" }, { ja: "[生|せい]", en: "student" }] }),
    [["[留学|りゅうがく]", ""], ["[生|せい]", ""]], "the content's own parts");
  // 大人 reads おとな, not ～じん or ～にん, so it isn't 大 + ～人.
  assert.deepEqual(parts("n5-otona"), [], "readings must match");
  // Every placed word works out its parts without failing.
  course.LESSONS.forEach((lesson) => lesson.words.forEach((id) => assert.ok(Array.isArray(player.parts(word(id), null, lookups)))));

  const notice = player.noticeFor(word("vocab-nihonjin"), null, lookups);
  assert.deepEqual(notice.kanji, ["日", "本", "人"]);
  assert.equal(notice.empty, false);
  assert.equal(player.noticeFor(word("vocab-konnichiwa"), null, lookups).empty, true, "a kana word with no note has nothing to notice");
  assert.equal(player.noticeFor(word("vocab-konnichiwa"), content.WORDS["vocab-konnichiwa"], lookups).empty, false, "a note is something");
}

// ---- Use drills: every Unit 1 drill accepts its own answer -------------------------------

{
  let drills = 0;
  course.UNITS[0].lessons.forEach((lesson) => {
    const spec = specFor(lesson.id);
    assert.ok(spec.hasContent, `${lesson.id} has content`);
    spec.words.forEach(({ id, exercise }) => {
      assert.ok(exercise, `${id} has a drill`);
      drills += 1;
      if (exercise.type === "order") {
        const right = exercise.tiles.map((_, index) => index);
        assert.equal(player.judge(exercise, right).correct, true, `${id}: the tiles in order are right`);
        assert.equal(engine.plainText(player.judge(exercise, right).answerText), course.plainMarkup(content.WORDS[id].use.ja), `${id}: the answer is the sentence`);
        if (exercise.tiles.length > 2) assert.equal(player.judge(exercise, [...right].reverse()).correct, false, `${id}: reversed is wrong`);
        if (exercise.decoys.length) assert.equal(player.judge(exercise, [...right.slice(0, -1), exercise.tiles.length]).correct, false, `${id}: a decoy is wrong`);
      } else {
        const [answer, ...others] = exercise.tiles;
        assert.equal(player.judge(exercise, [answer]).correct, true, `${id}: the word fills its gap`);
        others.forEach((other) => assert.equal(player.judge(exercise, [other]).correct, false, `${id}: ${other} does not`));
        assert.equal(new Set(exercise.tiles.map(engine.plainText)).size, exercise.tiles.length, `${id}: the choices look different`);
        assert.ok(engine.parseMarkup(exercise.sentence).ok, `${id}: the gap sentence is valid markup`);
      }
      assert.ok(engine.parseMarkup(content.WORDS[id].example.ja).ok, `${id}: the example is valid markup`);
      if (exercise.pointIds.length) assert.ok(exercise.pattern, `${id}: the drill shows its Grammar pattern`);
    });
  });
  assert.equal(drills, course.UNITS[0].lessons.reduce((sum, lesson) => sum + lesson.words.length, 0), "one drill per Unit 1 word");

  const exercise = player.exerciseFor("n5-neko", content.WORDS["n5-neko"].use, lookups);
  assert.equal(exercise.rule, "Topic + は + comment.", "a miss shows the first point's pattern");
  const wrong = player.judge(exercise, [3, 2, 1, 0]);
  assert.equal(wrong.correct, false);
  assert.match(wrong.message, /different order|goes last/, "Grammar's judge explains an order mistake");
}

// ---- The player: reveal, known, the test, finishing ---------------------------------

const eventsOf = (list) => list.map(({ wordId, event }) => `${wordId}:${event}`);
const rightAnswer = (exercise) => (exercise.type === "order" ? exercise.tiles.map((_, index) => index) : [exercise.tiles[0]]);

{
  // Countries: every word has lesson content.
  const spec = specFor("first-sentences-countries");
  const play = player.createPlayer(spec);
  // Showing a meaning meets the word, once.
  assert.deepEqual(eventsOf(play.reveal("nihon")), ["nihon:met"]);
  assert.deepEqual(play.reveal("nihon"), [], "a second reveal changes nothing");
  assert.deepEqual(play.reveal("not-a-word"), []);
  assert.equal(play.isRevealed("nihon"), true);
  // "I already know this word" marks it known and leaves its drill out of
  // the test until the test starts; it can be taken back.
  assert.deepEqual(eventsOf(play.markKnown("vocab-nihonjin")), ["vocab-nihonjin:known"]);
  assert.equal(play.isKnown("vocab-nihonjin"), true);
  assert.equal(play.isRevealed("vocab-nihonjin"), true, "a known word shows its meaning");
  let view = play.current();
  assert.deepEqual([view.count, view.index, view.wordId, view.started, view.finished], [spec.lesson.words.length - 1, 0, "nihon", false, false]);
  assert.deepEqual(eventsOf(play.unmarkKnown("vocab-nihonjin")), ["vocab-nihonjin:unknown"]);
  assert.equal(play.current().count, spec.lesson.words.length, "taken back, its drill returns");
  play.markKnown("vocab-nihonjin");
  assert.deepEqual(play.next(), [], "the test waits for an answer");
  assert.deepEqual(play.finish(), [], "and can't be finished early");

  // A miss comes back once at the end.
  view = play.current();
  const gap = view.entry.exercise;
  const missed = play.answer([gap.tiles[1]]);
  assert.equal(missed.result.correct, false);
  assert.deepEqual(eventsOf(missed.events), ["nihon:wrong"]);
  assert.equal(play.current().count, spec.lesson.words.length, "the miss is added at the end");
  assert.equal(play.current().started, true);
  assert.deepEqual(play.answer([gap.tiles[0]]).events, [], "an answered drill can't be answered again");
  play.markKnown("n5-jin");
  assert.equal(play.current().count, spec.lesson.words.length, "once started, the test keeps its drills");
  play.unmarkKnown("n5-jin");
  play.next();
  let finishing = [];
  while (!play.current().finished) {
    view = play.current();
    if (!view.answer) assert.equal(play.answer(rightAnswer(view.entry.exercise)).result.correct, true, `${view.wordId} answered right`);
    finishing = play.next();
  }
  assert.deepEqual(eventsOf(finishing), spec.lesson.words.map((id) => `${id}:done`), "the last answer finishes the lesson");
  assert.deepEqual(play.finish(), [], "finishing happens once");
  assert.deepEqual(play.next(), []);
  const summary = play.summary();
  assert.deepEqual([summary.words, summary.known, summary.drilled, summary.firstTry], [spec.lesson.words.length, 1, spec.lesson.words.length - 1, spec.lesson.words.length - 2]);
  const nihon = summary.rows.find((row) => row.id === "nihon");
  assert.deepEqual([nihon.firstTry, nihon.secondTry], [false, true], "right on the second try");
}

{
  // Every word known: there is nothing to test, and the lesson finishes
  // from its button.
  const spec = specFor("first-sentences-languages-school-age", { known: course.lessonById("first-sentences-languages-school-age").words });
  const play = player.createPlayer(spec);
  assert.ok(spec.words.every((entry) => play.isRevealed(entry.id)), "words already known show their meaning");
  const view = play.current();
  assert.deepEqual([view.empty, view.useLater, view.count], [true, false, 0]);
  assert.equal(play.finish().length, spec.words.length);
  assert.equal(play.current().finished, true);
  assert.equal(play.summary().known, spec.words.length);
}

{
  // A lesson without content shows its words from the word data, says the
  // test comes later, and still finishes.
  const spec = specFor("numbers-zero-ten");
  assert.equal(spec.hasContent, false);
  assert.ok(spec.words.every((entry) => !entry.exercise && !entry.entry));
  const play = player.createPlayer(spec);
  const view = play.current();
  assert.deepEqual([view.useLater, view.empty, view.count], [true, false, 0]);
  assert.deepEqual(play.answer([0]).events, [], "nothing to answer");
  assert.deepEqual(eventsOf(play.finish()), spec.lesson.words.map((id) => `${id}:done`));
  assert.equal(play.summary().hasContent, false);
}

// ---- Saving: events into the shared record, and the home rows --------------------------

{
  let record = words.emptyRecord();
  const apply = (events, at) => events.forEach(({ wordId, event }) => words.recordLesson(record, wordId, event, at));
  const lesson = course.lessonById("first-sentences-greetings");
  const play = player.createPlayer(specFor(lesson.id));
  apply(play.reveal("vocab-hajimemashite"), 100);
  apply(play.markKnown("vocab-hajimemashite"), 110);
  assert.deepEqual(words.wordStatus(record, "vocab-hajimemashite"), {
    met: true, knows: true, learned: false, markedKnown: true, useCorrect: 0, useWrong: 0, kanjiStage: 0, readsKanji: false
  }, "a known word is met and known, not yet learned");
  assert.equal(words.wordStatus(record, "vocab-yoroshiku-onegaishimasu").met, false, "a word not shown isn't met");
  // Left half way: the lesson isn't completed and the next stays locked.
  let rows = home.unitRows(course, (id) => words.wordStatus(record, id));
  assert.equal(rows[0].lessons[0].completed, false);
  assert.equal(rows[0].lessons[1].unlocked, false);

  while (!play.current().finished) {
    const view = play.current();
    if (!view.answer) apply(play.answer(rightAnswer(view.entry.exercise)).events, 200);
    apply(play.next(), 300);
  }
  assert.equal(words.wordStatus(record, "vocab-konnichiwa").useCorrect, 1, "a drill answer is saved");
  assert.equal(words.lessonPart(record, "vocab-konnichiwa").doneAt, 300);
  assert.equal(words.lessonPart(record, "vocab-hajimemashite").metAt, 100, "the first meeting is kept");
  assert.equal(words.wordStatus(record, "vocab-yoroshiku-onegaishimasu").met, true, "finishing meets every word");
  rows = home.unitRows(course, (id) => words.wordStatus(record, id));
  assert.equal(rows[0].lessons[0].completed, true, "finishing completes the lesson");
  assert.equal(rows[0].lessons[1].unlocked, true, "and opens the next");
  assert.equal(home.learnedWords(rows).length, lesson.words.length, "its words reach the dictionary");

  // The record round-trips through normalise, and unknown takes known back.
  record = words.normalise(JSON.parse(JSON.stringify(record)));
  assert.equal(words.wordStatus(record, "vocab-hajimemashite").knows, true);
  words.recordLesson(record, "vocab-hajimemashite", "unknown", 400);
  assert.equal(words.wordStatus(record, "vocab-hajimemashite").knows, false);
  assert.equal(words.wordStatus(record, "vocab-hajimemashite").learned, true, "still learned");
  assert.equal(words.recordLesson(record, "vocab-hajimemashite", "nonsense", 500), false);
}

// ---- Skoura N5 Vocab: the deck lessons add their words to -------------------------------

{
  const empty = decks.normalise(null);
  assert.deepEqual(empty, { version: 1, decks: { "skoura-vocab": { name: "Skoura N5 Vocab", createdAt: 0, cards: {} } } }, "Skoura N5 Vocab is always there");
  assert.equal(decks.normalise({ decks: { "skoura-vocab": { name: "Skoura Vocab" } } }).decks["skoura-vocab"].name, "Skoura N5 Vocab", "the old name is replaced");
  assert.deepEqual(decks.normalise({ decks: { "skoura-vocab": { cards: { "bad id!": {}, hon: { addedAt: "5", lessonId: "Nope" } } }, "Bad Deck": {} } }).decks,
    { "skoura-vocab": { name: "Skoura N5 Vocab", createdAt: 0, cards: { hon: { addedAt: 5, lessonId: "", say: false, flagged: false, anki: "waiting" } } } }, "bad ids and decks are dropped");
  const record = decks.normalise(null);
  const greetings = course.lessonById("first-sentences-greetings");
  const replies = course.lessonById("first-sentences-replies");
  assert.equal(decks.hasLesson(record, greetings), false);
  assert.equal(decks.addLesson(record, greetings, 1000), greetings.words.length);
  assert.equal(decks.hasLesson(record, greetings), true);
  assert.equal(decks.addLesson(record, greetings, 2000), 0, "adding again adds nothing");
  assert.equal(record.decks["skoura-vocab"].cards["vocab-konnichiwa"].addedAt, 1000, "a card keeps when it was added");
  assert.equal(record.decks["skoura-vocab"].createdAt, 1000);
  assert.equal(decks.waitingCount(record), greetings.words.length, "new cards wait to go to Anki");
  // Sending again adds a "say it" card and a flag, and never removes either.
  decks.addLesson(record, greetings, 2500, { say: ["vocab-konnichiwa"], flagged: ["vocab-konbanwa"] });
  decks.addLesson(record, greetings, 2600);
  assert.deepEqual([record.decks["skoura-vocab"].cards["vocab-konnichiwa"].say, record.decks["skoura-vocab"].cards["vocab-konbanwa"].flagged, record.decks["skoura-vocab"].cards["vocab-konbanwa"].say], [true, true, false]);
  // A word already in the deck keeps its card when its lesson is added.
  record.decks["skoura-vocab"].cards["n5-hai"] = { addedAt: 1500, lessonId: "first-sentences-replies" };
  assert.deepEqual(decks.missingWords(record, replies), replies.words.filter((id) => id !== "n5-hai"));
  assert.equal(decks.addLesson(record, replies, 3000), replies.words.length - 1);
  const summary = decks.summary(decks.normalise(JSON.parse(JSON.stringify(record))), course.LESSONS);
  assert.deepEqual([summary.name, summary.cards, summary.lessons.map((row) => [row.lesson.id, row.cards])],
    ["Skoura N5 Vocab", greetings.words.length + replies.words.length, [[greetings.id, greetings.words.length], [replies.id, replies.words.length]]],
    "the summary counts cards by lesson, in course order");
  // My decks says what Anki has: per lesson, and what's still waiting.
  assert.equal(summary.waiting, summary.cards, "nothing sent yet: every card waits");
  decks.markSent(record, greetings.words);
  const after = decks.summary(record, course.LESSONS);
  assert.deepEqual([after.waiting, after.lessons.map((row) => row.sent)], [replies.words.length, [greetings.words.length, 0]], "sent words count per lesson");
}

// The first lesson teaches all its existing words exactly once in scenes,
// and both checks and final recall explain every wrong choice specifically.
{
  const guide = content.GUIDES["first-sentences-greetings"];
  const ids = course.lessonById("first-sentences-greetings").words;
  assert.deepEqual(guide.sections.flatMap((scene) => scene.words.map((item) => item.id)).sort(), [...ids].sort());
  const taught = new Set();
  guide.sections.forEach((scene) => {
    scene.words.forEach((item) => {
      taught.add(item.id);
      assert.ok(item.meaning && item.reading && item.cue && item.note);
      assert.ok(engine.parseMarkup(item.note).ok);
    });
    assert.ok(engine.parseMarkup(scene.dialogue.ja).ok);
    scene.checks.forEach((check) => {
      assert.ok(check.choices.includes(check.answer));
      assert.ok(check.choices.every((id) => taught.has(id)), "quick checks only ask about taught phrases");
      check.choices.forEach((id, index) => {
        if (id !== check.answer) assert.ok(check.feedback[index]?.length > 20);
      });
    });
  });
  ids.forEach((id) => {
    const use = content.WORDS[id].use;
    const exercise = player.exerciseFor(id, use, lookups);
    assert.equal(exercise.situation, true);
    assert.equal(exercise.prompt, use.prompt);
    assert.equal(player.judge(exercise, [exercise.tiles[0]]).message, use.correct);
    use.choices.forEach((choice, index) => {
      assert.equal(player.judge(exercise, [exercise.tiles[index + 1]]).message, use.feedback[choice]);
    });
  });
  assert.equal(content.GUIDES["first-sentences-countries"], undefined, "other lessons keep the general format");
}

// ---- Scene lessons: Unit 1's two lessons, the check, results and the Anki plan ----

{
  const scenesData = require("../src/shared/vocab-scene-lessons-data");
  const scene = require("../src/shared/vocab-scene-lesson");
  const topic = require("../src/shared/vocab-course");
  const lookups = { wordById: topic.wordById };
  const lessonIds = ["first-sentences-greetings", "first-sentences-thanks-goodbyes"];
  assert.deepEqual(Object.keys(scenesData.LESSONS).slice(0, 2), lessonIds, "Greetings is split in two scene lessons");
  assert.deepEqual(Object.keys(scenesData.LESSONS), topic.LESSONS.filter((item) => item.unitNumber === 1).map((item) => item.id), "all of Unit 1 is written, in order");
  assert.deepEqual(lessonIds.map((id) => topic.lessonById(id).index), [0, 1], "the first two lessons of Unit 1");
  assert.deepEqual(lessonIds.flatMap((id) => topic.lessonById(id).words).sort(), [...topic.LEGACY.lessonById("first-sentences-greetings").words].sort(), "between them, the twelve Greetings phrases");
  for (const lessonId of lessonIds) {
    const lesson = topic.lessonById(lessonId);
    const content = scenesData.lessonById(lessonId);
    const ids = [...lesson.words].sort();
    assert.deepEqual(scene.phrases(content).map((phrase) => phrase.id).sort(), ids, `${lessonId}: each word is in one scene, once`);
    assert.deepEqual(content.check.map((question) => question.id).sort(), ids, `${lessonId}: each word has one check question`);
    const sceneSituations = content.scenes.flatMap((item) => item.lines.map((line) => line.context || "")).filter(Boolean);
    let said = 0;
    content.check.forEach((question) => {
      const phrase = scene.phraseById(content, question.id);
      if (phrase.role === "recognise") assert.equal(question.type, "meaning", `${question.id}: a recognise-it word is asked for its meaning`);
      else assert.ok(["gap", "say", "order"].includes(question.type) && question.situation, `${question.id}: a say-it word is used, with a situation for its Anki card`);
      if (question.type === "say") said += 1;
      if (question.context) assert.ok(!sceneSituations.includes(question.context), `${question.id}: a new situation, not the scene's own`);
      if (question.type === "meaning") assert.ok(question.choices[question.answer], `${question.id}: the answer is a choice`);
      if (question.type === "gap") {
        assert.equal(question.choices[0], question.id, `${question.id}: the first choice is the answer`);
        assert.ok(question.choices.every((id) => topic.lessonById(lessonIds[0]).words.includes(id) || topic.lessonById(lessonIds[1]).words.includes(id)), `${question.id}: the choices are Greetings phrases`);
        assert.deepEqual(Object.keys(question.feedback || {}).sort(), question.choices.slice(1).sort(), `${question.id}: every wrong choice is explained`);
        assert.equal(question.lines.filter((line) => line.ja.includes("{_}")).length, 1, `${question.id}: one gap`);
        question.lines.forEach((line) => line.ja.split("{_}").forEach((part) => assert.ok(engine.parseMarkup(part).ok, `markup parses: ${part}`)));
      }
    });
    assert.ok(said >= 2, `${lessonId}: some say-it phrases are said out loud`);
    assert.ok(content.use.tiles.length >= 3 && content.use.decoys.length >= 2, `${lessonId}: the last task is a bigger one`);
    [...content.scenes.flatMap((item) => item.lines.flatMap((line) => [line.who || "", line.ja || ""])), ...content.use.tiles, ...content.use.decoys, content.use.reply]
      .forEach((markup) => assert.ok(engine.parseMarkup(markup).ok, `markup parses: ${markup}`));
  }
  const greetings = scenesData.lessonById(lessonIds[0]);
  assert.ok(greetings.scenes.some((item) => item.lines.some((line) => line.narration && /bow/u.test(line.narration))), "the bow is mentioned");
  assert.ok(greetings.use.tiles.includes("〇〇です。"), "〇〇 is where the learner's name goes");

  // Typed answers, for typing questions to come: kana or romaji, wa for は.
  const first = greetings.check[0];
  assert.deepEqual(scene.judgeTyped(first, "おはようございます", { ...lookups, content: greetings }), { correct: true, matched: first.id });
  assert.equal(scene.judgeTyped(first, "ohayō gozaimasu", { ...lookups, content: greetings }).correct, true, "romaji with a macron");
  assert.deepEqual(scene.judgeTyped(first, "konbanwa", { ...lookups, content: greetings }), { correct: false, matched: "vocab-konbanwa", empty: false });
  assert.equal(scene.judgeTyped({ id: "vocab-konnichiwa" }, "こんにちわ", { ...lookups, content: greetings }).correct, true, "わ for the は read wa");

  // The check: nothing counts until checked; a miss goes to the end and comes
  // back until it's right; the bigger task is the last question.
  const run = scene.createCheckRun(greetings, { judgeOrder: engine.judgeOrder });
  const total = greetings.check.length + 1;
  assert.deepEqual([run.current().total, run.current().count, run.current().question.type], [total, total, "say"]);
  assert.equal(run.answer("yes"), null, "a phrase said out loud is answered yes or no");
  assert.equal(run.answer(false).correct, false, "Not yet is a miss");
  assert.equal(run.answer(true), null, "one answer per question");
  assert.equal(run.current().count, total + 1, "the miss goes to the end");
  const answerRight = (question) => (question.type === "say" ? true : question.type === "gap" ? question.id : question.type === "meaning" ? question.answer : question.tiles.map((_, index) => index));
  let missedMeaning = false;
  for (let guard = 0; guard < 60 && !run.current().finished; guard += 1) {
    const view = run.current();
    if (view.answer) { run.next(); continue; }
    if (view.firstRetry) assert.equal(view.question.id, first.id, "the retries come after every new question");
    if (view.question.type === "gap") assert.equal(run.answer("not-a-choice"), null, "only its own choices count");
    // こちらこそ wrong twice, then right: it keeps coming back.
    if (view.question.id === "vocab-kochirakoso" && view.attempt < 3) { run.answer((view.question.answer + 1) % 3); missedMeaning = true; continue; }
    run.answer(answerRight(view.question));
  }
  assert.ok(missedMeaning && run.current().finished, "the check ends once every question is right");
  assert.equal(run.answers().at(-1).id, "vocab-kochirakoso", "the last miss was last to come back");
  const result = scene.results(greetings, run.answers());
  assert.deepEqual([result.first, result.second, result.work, result.useFirstTry], [4, 1, 1, true], "first try, second try, a few tries");
  const plan = scene.ankiPlan(greetings, result);
  assert.deepEqual([plan.words.length, plan.say.length, plan.cards], [6, 5, 11], "a meaning card for each word and a say-it card for each word to say");
  assert.deepEqual(plan.flagged.sort(), ["vocab-kochirakoso", "vocab-ohayou-gozaimasu"], "anything not right first time is flagged");
}

// ---- Unit tests drawn from scene lessons -------------------------------------------

{
  const scenesData = require("../src/shared/vocab-scene-lessons-data");
  const scene = require("../src/shared/vocab-scene-lesson");
  const lessons = Object.entries(scenesData.LESSONS).map(([id, content]) => ({ id, content }));
  const first = scene.unitTestQuestions(lessons, { seed: 1 });
  assert.ok(first.length <= scene.UNIT_TEST_SIZE && first.length > 0);
  assert.ok(first.every((question) => question.type !== "say"), "a test leaves out saying out loud: it needs answers the app can check");
  assert.equal(new Set(first.map((question) => question.key)).size, first.length, "no question twice");
  assert.deepEqual([...new Set(first.map((question) => question.lessonId))].sort(), lessons.map((lesson) => lesson.id).sort(), "every lesson is in the test");
  assert.ok(first.every((question) => question.from === scenesData.lessonById(question.lessonId)), "each question keeps its lesson for its feedback");
  assert.deepEqual(scene.unitTestQuestions(lessons, { seed: 1 }).map((question) => question.key), first.map((question) => question.key), "the same seed, the same test");
  assert.notDeepEqual(scene.unitTestQuestions(lessons, { seed: 2 }).map((question) => question.key), first.map((question) => question.key), "a retake draws a different order");
  // Twenty from a big unit, in turn from every lesson.
  const big = Array.from({ length: 8 }, (_, at) => ({ id: `lesson-${at}`, content: lessons[at % 2].content }));
  const twenty = scene.unitTestQuestions(big, { seed: 3 });
  assert.equal(twenty.length, 20, "twenty questions");
  assert.equal(new Set(twenty.map((question) => question.lessonId)).size, 8, "from every lesson");
  // Each answered once: a miss isn't asked again; 16 of 20 passes.
  const run = scene.createCheckRun(null, { judgeOrder: engine.judgeOrder, questions: twenty, retries: false });
  const right = (question) => (question.type === "gap" ? question.id : question.type === "meaning" ? question.answer : question.tiles.map((_, index) => index));
  const wrong = (question) => (question.type === "gap" ? question.choices[1] : question.type === "meaning" ? (question.answer + 1) % question.choices.length : question.tiles.map((_, index) => index).reverse());
  twenty.forEach((question, index) => { run.answer(index < 4 ? wrong(question) : right(question)); run.next(); });
  assert.equal(run.current().finished, true, "no retries in a test");
  const passed = scene.unitScore(twenty, run.answers(), 16);
  assert.deepEqual([passed.correct, passed.total, passed.passed, passed.percent], [16, 20, true, 80], "16 of 20 passes");
  assert.equal(scene.unitScore(twenty, run.answers().slice(0, 15), 16).passed, false, "unanswered questions don't count");
}

// ---- The scene-lesson checker -----------------------------------------------------

{
  const { checkSceneLessons } = require("../scripts/check-scene-lessons");
  const scenesData = require("../src/shared/vocab-scene-lessons-data");
  assert.deepEqual(checkSceneLessons(), [], "the written lessons pass");
  const lesson = JSON.parse(JSON.stringify(scenesData.lessonById("first-sentences-greetings")));
  const broken = (change) => {
    const copy = JSON.parse(JSON.stringify(lesson));
    change(copy);
    return checkSceneLessons({ lessons: { "first-sentences-greetings": copy }, unitFiles: [] }).join("\n");
  };
  assert.match(broken((copy) => copy.check.pop()), /one check question per word/u);
  assert.match(broken((copy) => { copy.check.find((q) => q.type === "gap").context = copy.scenes[1].lines[0].context; }), /new situation/u);
  assert.match(broken((copy) => { delete copy.check.find((q) => q.type === "gap").feedback; }), /every wrong choice is explained/u);
  assert.match(broken((copy) => { copy.check.find((q) => q.type === "gap").choices[1] = "vocab-dewa-mata"; }), /isn't taught by this lesson/u);
  assert.match(broken((copy) => { copy.check.find((q) => q.id === "vocab-kochirakoso").type = "gap"; }), /recognise-it word is asked for its meaning/u);
  assert.match(broken((copy) => { copy.scenes[0].lines[0].ja = "先生、おはようございます。"; }), /kanji without furigana/u);
  assert.match(broken((copy) => { copy.use.decoys = ["こちらこそ。"]; }), /two or more decoys/u);
  assert.match(broken((copy) => { copy.check.forEach((q) => { if (q.type === "say") q.type = "gap"; }); }), /said out loud/u);

  // The review rules, on Lesson 2.
  const thanksId = "first-sentences-thanks-goodbyes";
  const thanks = JSON.parse(JSON.stringify(scenesData.lessonById(thanksId)));
  const quickChecks = (copy) => copy.sections.flatMap((section) => section.blocks).filter((block) => block.type === "check");
  const brokenThanks = (change) => {
    const copy = JSON.parse(JSON.stringify(thanks));
    change(copy);
    return checkSceneLessons({ lessons: { [thanksId]: copy }, unitFiles: [] }).join("\n");
  };
  assert.equal(brokenThanks(() => {}), "", "Lesson 2 passes as written");
  assert.match(brokenThanks((copy) => { copy.check[0].situation = quickChecks(copy)[0].prompt; }), /the check needs a new situation/u, "a check question isn't a quick check again");
  assert.match(brokenThanks((copy) => { copy.check.find((q) => q.type === "meaning").feedback = {}; }), /feedback by choice index/u, "each wrong meaning is explained");
  assert.match(brokenThanks((copy) => {
    const [first, second] = quickChecks(copy);
    second.choices[1].feedback = first.choices[1].feedback;
  }), /in its own words/u, "no stock explanation");
  assert.match(brokenThanks((copy) => { quickChecks(copy).find((block) => block.listen && block.prompt.includes("{")).listen = "さよう"; }), /listen must be the line/u, "listen plays the quoted line");
  assert.match(brokenThanks((copy) => {
    const question = copy.check.find((q) => q.type === "meaning");
    question.prompt = "Your teacher waves: {さようなら}、みなさん. What is she saying?";
    delete question.heard;
  }), /needs heard/u, "a longer line is heard whole");
  assert.match(brokenThanks((copy) => { copy.scenes[0].lines[0].ja = "{すみません}。ペンをどうぞ。"; }), /を, which Grammar teaches in Unit 3/u, "grammar first");
  assert.match(brokenThanks((copy) => { copy.scenes[0].lines[0].ja = "{すみません}。[駅|えき]はどこですか。"; }), /こ・そ・あ・ど words, which Grammar teaches in Unit 2/u);
  assert.match(checkSceneLessons({ lessons: {}, unitFiles: [], tests: { 1: { [thanksId]: [{ id: "vocab-sayounara", type: "meaning", prompt: "{さようなら}", choices: ["A", "B", "C"], answer: 0 }] } } }).join("\n"),
    /unit 1 test .*every wrong choice is explained/u, "the unit test is held to the same rules");
}

{
  const scenesData = require("../src/shared/vocab-scene-lessons-data");
  // Each named person in Unit 1's lessons speaks in a man's or a woman's
  // voice, as the lessons describe them; You and unnamed roles use the voice
  // chosen in Settings.
  {
    const speakers = new Map();
    const walk = (value) => {
      if (Array.isArray(value)) return value.forEach(walk);
      if (!value || typeof value !== "object") return;
      const speaker = value.label || value.who;
      if (speaker && value.ja) speakers.set(scenesData.speakerName(speaker), scenesData.voiceOf(speaker));
      Object.values(value).forEach(walk);
    };
    Object.values(require("../src/shared/vocab-scene-lessons/unit-01.js").LESSONS).forEach(walk);
    const female = ["マイ", "ユキ", "リン", "ミンジュ", "ソフィ", "[田中|たなか]", "[佐藤|さとう]", "[先生|せんせい]", "Neighbour", "Your landlady"];
    const male = ["ケン", "ノア", "トム", "ジャック", "ハルト", "Your classmate"];
    female.forEach((name) => assert.equal(speakers.get(name), "female", `${name} speaks in a woman's voice`));
    male.forEach((name) => assert.equal(speakers.get(name), "male", `${name} speaks in a man's voice`));
    assert.equal(speakers.get("You"), "", "the learner's lines use the chosen voice");
    assert.equal(scenesData.voiceOf("マイ · Mai, outside an evening event"), "female");
    assert.equal(scenesData.voiceOf("ケン · Ken, a new classmate"), "male");
    assert.equal(scenesData.voiceOf("Staff"), "female", "staff are women, as the lessons call them");
    assert.equal(scenesData.voiceOf("Pupils"), "", "a role the lessons give no gender uses the chosen voice");

    // Every conversation in lessons 1-8: each person in it has a voice of
    // their own (three women's, two men's), a named person's of their
    // gender, so a learner hears who's talking, whichever voice is chosen.
    const conversations = [];
    const gather = (value) => {
      if (Array.isArray(value)) {
        // Each moment of a conversation, as the app casts it (castLines).
        const lines = value.filter((item) => item && typeof item === "object" && (item.ja || item.context) && (item.label || item.who));
        scenesData.momentsOf(lines).forEach((moment) => { if (moment.length >= 2) conversations.push(moment); });
        return value.forEach(gather);
      }
      if (value && typeof value === "object") Object.values(value).forEach(gather);
    };
    Object.values(require("../src/shared/vocab-scene-lessons/unit-01.js").LESSONS).forEach(gather);
    assert.ok(conversations.length > 50, `the lessons' conversations are found (${conversations.length})`);
    let checked = 0;
    ["female", "male"].forEach((chosen) => conversations.forEach((speakers) => {
      const cast = scenesData.castVoices(speakers, chosen);
      const people = [...cast.keys()].filter((name) => scenesData.CAST[name] || cast.get(name));
      const voices = people.map((name) => cast.get(name));
      assert.equal(new Set(voices).size, voices.length, `${people.join(", ")} each have their own voice (${voices.join(", ")})`);
      people.filter((name) => scenesData.CAST[name]).forEach((name) => {
        assert.equal(cast.get(name).startsWith("male") ? "male" : "female", scenesData.voiceOf(name), `${name} keeps a ${scenesData.voiceOf(name)} voice`);
      });
      if (cast.has("You") && cast.get("You").replace(/[23]$/u, "") !== chosen) {
        assert.ok(voices.filter((voice) => voice.replace(/[23]$/u, "") === chosen).length >= (chosen === "female" ? 3 : 2), "You leave the chosen kind only when its voices are all taken");
      }
      checked += 1;
    }));
    assert.deepEqual([...scenesData.castVoices(["[佐藤|さとう] · Sato", "マイ · Mai", "[田中|たなか] · Tanaka"])], [["[佐藤|さとう]", "female2"], ["マイ", "female"], ["[田中|たなか]", "female3"]], "three women, three women's voices");
    assert.deepEqual([...scenesData.castVoices(["You", "ジャック", "ノア"], "male")], [["ジャック", "male"], ["ノア", "male2"], ["You", "female"]], "two men take both men's voices, so You speak in a woman's");
    assert.equal(scenesData.castVoices(["8:00 · At the school gate", "9:30 · At the bakery"]).get("8:00"), "", "a label that isn't a person uses the chosen voice");
    assert.ok(checked > 100);

    // A scene of several moments is cast moment by moment: in Three goodbyes
    // You keep the chosen voice beside Yuki, the teacher and the neighbour,
    // and the pupils aren't in the teachers' voice.
    const goodbyes = scenesData.lessonById("first-sentences-thanks-goodbyes").scenes.find((scene) => scene.key === "goodbyes");
    const goodbyeVoices = scenesData.castLines(goodbyes.lines, "female");
    goodbyes.lines.forEach((line, index) => {
      if (line.who === "You") assert.equal(goodbyeVoices[index], "female", "You speak in the chosen voice in every goodbye");
      if (line.who === "Pupils") assert.equal(goodbyeVoices[index], "male", "the pupils aren't in the teachers' voice");
    });
  }

  // Unit 1 is built from noun sentences and fixed expressions (Genki's
  // Lesson 1 way): no verb forms or question words before Grammar teaches
  // them, beyond the set phrases the lessons teach whole.
  {
    const plain = [];
    const collect = (value, lesson) => {
      if (Array.isArray(value)) return value.forEach((item) => collect(item, lesson));
      if (!value || typeof value !== "object") return;
      ["ja", "reply", "heard"].forEach((key) => { if (typeof value[key] === "string") plain.push([lesson, engine.plainText(value[key])]); });
      if (Array.isArray(value.tiles)) value.tiles.forEach((tile) => typeof tile === "string" && plain.push([lesson, engine.plainText(tile)]));
      Object.values(value).forEach((child) => collect(child, lesson));
    };
    Object.values(require("../src/shared/vocab-scene-lessons/unit-01.js").LESSONS).forEach((lesson, index) => collect(lesson, index + 1));
    assert.ok(plain.length > 300, `Unit 1's Japanese is found (${plain.length})`);
    const SET_PHRASES = /おはようございます|ありがとうございます|おねがいします|しつれいします|しつれいしました|すみません|違います|紹介します|じゃありません/gu;
    const UNTAUGHT = /ます|ません|ました|どちら|こちらです|あります|話せ|勉強|ている|たい[。？]/u;
    const untaught = plain.filter(([, text]) => UNTAUGHT.test(text.replace(SET_PHRASES, ""))).map(([lesson, text]) => `L${lesson} ${text}`);
    assert.deepEqual(untaught, [], "Unit 1 uses no verb forms or question words before Grammar teaches them");
  }
}

process.stdout.write("Vocab lesson unit tests passed.\n");
