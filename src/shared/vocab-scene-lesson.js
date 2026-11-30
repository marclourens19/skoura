(function exposeVocabSceneLesson(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const matching = isNode ? require("./answer-matching.js") : root.AnswerMatching;
  const api = factory(matching);
  if (isNode) module.exports = api;
  else root.VocabSceneLesson = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabSceneLesson(matching) {
  "use strict";

  // Runs the lesson check of a scene lesson (vocab-scene-lessons-data.js),
  // as a Duolingo lesson runs, and works out its results and what the lesson
  // adds to Anki. Pure: the caller passes the lesson content and lookups.

  if (!matching?.readingVerdict) throw new Error("Scene lessons need AnswerMatching.");

  // Grammar's markup as plain text: [漢字|かんじ] → 漢字, {x} → x.
  const plain = (markup) => String(markup ?? "").replace(/\[([^|\]]*)\|[^\]]*\]/gu, "$1").replace(/[{}]/gu, "");

  function phrases(content) {
    return content.scenes.flatMap((scene) => scene.phrases);
  }

  function phraseById(content, id) {
    return phrases(content).find((phrase) => phrase.id === id) || null;
  }

  // A typed reading, for typing questions to come: kana or romaji, and wa
  // for the は of a greeting (こんにちわ, でわ、また). Says which other
  // lesson phrase it was when it wasn't this one.
  function readings(value) {
    const text = String(value ?? "");
    return /わ/u.test(text) ? [text, text.replace(/わ/gu, "は")] : [text];
  }

  function matches(word, value) {
    return readings(value).some((text) => matching.readingMatches(word, text));
  }

  function judgeTyped(prompt, value, { wordById, content }) {
    const word = wordById(prompt.id);
    if (matches(word, value)) return { correct: true, matched: prompt.id };
    const verdict = matching.readingVerdict(word, value);
    const other = phrases(content).map((phrase) => phrase.id)
      .find((id) => id !== prompt.id && matches(wordById(id), value)) || "";
    return { correct: false, matched: other, empty: verdict === "empty" };
  }

  // The check's questions: one per word, then the Use it task.
  function questionsOf(content) {
    return [...content.check.map((question) => ({ ...question, key: question.id })), useQuestion(content)];
  }

  // A lesson's Use it task as a put-it-in-order question.
  function useQuestion(content) {
    const use = content.use;
    return { id: "use", key: "use", type: "order", final: true, prompt: use.prompt, en: use.translation, tiles: use.tiles, decoys: use.decoys };
  }

  // A put-it-in-order question as Grammar's order exercise.
  function orderExercise(question) {
    return { id: `check-${question.id}`, pointIds: [], tiles: [...question.tiles], decoys: [...(question.decoys || [])], translation: question.en, type: "order", also: [] };
  }

  // The check run. Nothing counts until it's checked. A miss goes to the end
  // and comes back until it's right, as in a Duolingo lesson, so the check
  // ends with every question answered right once. A unit test passes its own
  // questions and no retries: each question is answered once.
  // options: { judgeOrder (GrammarLessonsEngine.judgeOrder), questions?, retries? }
  function createCheckRun(content, { judgeOrder, questions: given = null, retries = true }) {
    const questions = given || questionsOf(content);
    const queue = questions.map((question) => ({ question, attempt: 1 }));
    const answers = [];
    let index = 0;

    function current() {
      const item = queue[index] || null;
      const right = new Set(answers.filter((answer) => answer.correct).map((answer) => answer.key));
      return Object.freeze({
        index,
        count: queue.length,
        total: questions.length,
        // How far through: the questions answered right so far.
        right: right.size,
        question: item?.question || null,
        attempt: item?.attempt || 0,
        retry: (item?.attempt || 0) > 1,
        answer: answers.find((answer) => answer.position === index) || null,
        // The first time a retry comes up: Duolingo's "fix your mistakes".
        firstRetry: Boolean(item && item.attempt > 1 && !queue.slice(0, index).some((entry) => entry.attempt > 1)),
        finished: index >= queue.length
      });
    }

    // given: a word id (gap), a choice index (meaning), tile indexes in
    // order (order), or true / false for a phrase said out loud (say).
    // Returns the answer, or null when there's nothing to check.
    function answer(given) {
      const view = current();
      const question = view.question;
      if (!question || view.answer) return null;
      let result;
      if (question.type === "gap") {
        if (!question.choices.includes(given)) return null;
        result = { correct: given === question.id, choice: given };
      } else if (question.type === "say") {
        // Said out loud, then revealed: the learner says whether they had it.
        if (typeof given !== "boolean") return null;
        result = { correct: given, said: given };
      } else if (question.type === "meaning") {
        if (!Number.isInteger(given) || !question.choices[given]) return null;
        result = { correct: given === question.answer, choice: given };
      } else {
        if (!Array.isArray(given) || !given.length) return null;
        const judged = judgeOrder(orderExercise(question), [...given]);
        if (!judged) return null;
        result = { correct: Boolean(judged.correct), order: [...given], judged };
      }
      const recorded = Object.freeze({ position: index, id: question.id, key: question.key || question.id, attempt: view.attempt, ...result });
      answers.push(recorded);
      if (!result.correct && retries) queue.push({ question, attempt: view.attempt + 1 });
      return recorded;
    }

    function next() {
      if (!current().answer) return false;
      index += 1;
      return true;
    }

    return Object.freeze({ current, answer, next, answers: () => answers.slice() });
  }

  // Each word's result: right first time, right on the second try, or still
  // to work on (it took more tries than that). The Use it task isn't a word.
  function results(content, answers) {
    const rows = content.check.map((question) => {
      const tries = answers.filter((answer) => answer.id === question.id);
      const right = tries.find((answer) => answer.correct);
      const outcome = right?.attempt === 1 ? "first" : right?.attempt === 2 ? "second" : "work";
      return Object.freeze({ id: question.id, outcome });
    });
    const count = (outcome) => rows.filter((row) => row.outcome === outcome).length;
    const use = answers.filter((answer) => answer.id === "use");
    return Object.freeze({ rows, total: rows.length, first: count("first"), second: count("second"), work: count("work"),
      useFirstTry: Boolean(use[0]?.correct) });
  }

  // ---- Unit tests ------------------------------------------------------------------

  // A seeded shuffle, so a retake draws a different set but a test is stable.
  function shuffled(list, seed) {
    let state = (seed * 2654435761) >>> 0 || 1;
    const random = () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const out = [...list];
    for (let index = out.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [out[index], out[swap]] = [out[swap], out[index]];
    }
    return out;
  }

  // A unit test: up to 20 questions from every lesson in turn, from the
  // unit's own test (bank: { [lessonId]: questions }) where it has one, or
  // else from the lessons' checks and Use it tasks. Saying a phrase out loud is left out: a test
  // with a pass mark needs answers the app can check. Each question keeps its
  // lesson's content (from) for its feedback.
  // lessons: [{ id, content }] in course order.
  const UNIT_TEST_SIZE = 20;
  function unitTestQuestions(lessons, { seed = 1, size = UNIT_TEST_SIZE, bank = null } = {}) {
    const pools = lessons.map(({ id, content }, at) => shuffled((bank ? bank[id] || [] : [
      ...content.check.filter((question) => question.type !== "say"),
      useQuestion(content)
    ]).map((question) => ({ ...question, key: `${id}:${question.id}`, lessonId: id, from: content })), seed + at));
    const picked = [];
    for (let round = 0; picked.length < size && pools.some((pool) => pool.length > round); round += 1) {
      pools.forEach((pool) => { if (pool[round] && picked.length < size) picked.push(pool[round]); });
    }
    return shuffled(picked, seed + 101);
  }

  // A unit test's score: each question answered once.
  function unitScore(questions, answers, passMark) {
    const rows = questions.map((question) => {
      const answer = answers.find((item) => item.key === question.key) || null;
      return Object.freeze({ question, answer, correct: Boolean(answer?.correct) });
    });
    const correct = rows.filter((row) => row.correct).length;
    return Object.freeze({ rows, total: rows.length, correct, passMark, passed: correct >= passMark,
      percent: rows.length ? Math.round((correct / rows.length) * 100) : 0 });
  }

  // What Send to Anki adds: a meaning card for every word and a "say it"
  // card for each word the lesson has you say. Words fixed on a second try
  // or still to work on are flagged; in Anki they get the tag skoura::missed.
  function ankiPlan(content, result) {
    const all = phrases(content);
    const say = all.filter((phrase) => phrase.role === "say").map((phrase) => phrase.id);
    const flagged = (result?.rows || []).filter((row) => row.outcome !== "first").map((row) => row.id);
    return Object.freeze({
      words: all.map((phrase) => phrase.id),
      say,
      cards: all.length + say.length,
      flagged
    });
  }

  return Object.freeze({ plain, phrases, phraseById, judgeTyped, questionsOf, useQuestion, orderExercise, createCheckRun, results,
    UNIT_TEST_SIZE, unitTestQuestions, unitScore, ankiPlan });
});
