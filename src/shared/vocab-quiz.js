(function exposeVocabQuiz(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const api = factory(isNode ? require("./grammar-lessons-engine") : root.GrammarLessonsEngine,
    isNode ? require("./vocab-lesson-player") : root.VocabLessonPlayer);
  if (isNode) module.exports = api;
  else root.VocabQuiz = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabQuiz(grammar, player) {
  "use strict";

  const PASS_PERCENT = 80;
  const passMark = (total) => Math.ceil(total * PASS_PERCENT / 100);
  const plain = grammar.plainText;

  // Every question is one of Grammar's: choose a reply ("choice", a gap
  // exercise) or put the pieces in order ("order"). Nothing is typed, so the
  // English to build and the pieces to build it from are always on screen.
  function choiceQuestion(entry, lessonId) {
    const exercise = entry.exercise;
    return { id: `choice-${entry.id}`, wordIds: [entry.id], lessonId, type: "choice", exercise,
      prompt: exercise.situation ? exercise.prompt : `Choose the phrase that fits: ${exercise.translation}` };
  }
  function orderQuestion(id, lessonId, wordIds, prompt, exercise) {
    return { id: `order-${id}`, wordIds, lessonId, type: "order", prompt,
      exercise: { id, type: "order", pointIds: [], also: [], ...exercise } };
  }
  const entryOrder = (entry, lessonId) => orderQuestion(entry.id, lessonId, [entry.id], "Put the pieces in order", entry.exercise);

  function dialogueQuestion(id, lessonId, wordIds, prompt, sentence, answers, feedback) {
    return { id: `dialogue-${id}`, lessonId, wordIds, type: "choice", format: "Complete the exchange", prompt,
      exercise: { id, type: "gap", pointIds: [], situation: true, prompt, sentence, tiles: answers,
        blanks: [{ answers: [answers[0]], feedback: Object.fromEntries(answers.slice(1).map((text, i) => [text, feedback[i]])) }],
        correct: feedback[feedback.length - 1], explain: "Think about who needs attention, who helped and who is replying." } };
  }

  function lessonQuestions(lesson, content, lookups) {
    if (!content) return [];
    const spec = player.lessonSpec(lesson, content, lookups);
    // The hand-written Greetings quiz. The course splits Greetings into two
    // lessons (Hellos and introductions; Thanks and goodbyes): each keeps
    // the questions on its own phrases, topped up to ten.
    if (["first-sentences-greetings", "first-sentences-thanks-goodbyes"].includes(lesson.id)) {
      const byId = new Map(spec.words.map((entry) => [entry.id, entry]));
      const choices = ["vocab-ohayou-gozaimasu", "vocab-konnichiwa", "vocab-konbanwa", "vocab-kochirakoso", "vocab-sayounara", "vocab-ogenkide"]
        .map((id) => (byId.has(id) ? choiceQuestion(byId.get(id), lesson.id) : null));
      const attention = dialogueQuestion("attention-thanks", lesson.id, ["vocab-sumimasen", "vocab-arigatou-gozaimasu"],
        "First get Ken’s attention. After he returns your notebook, thank him. Which pair says your two lines in order?",
        "You: ____",
        ["すみません。ありがとうございます。", "ありがとうございます。すみません。", "すみません。どういたしまして。"],
        ["This gives thanks before the help. Get his attention first, then thank him after he helps.", "どういたしまして replies to someone’s thanks. You received the help, so give thanks instead.", "すみません gets attention; ありがとうございます gives thanks after the help."]);
      const welcome = dialogueQuestion("welcome-see-you", lesson.id, ["vocab-douitashimashite", "vocab-dewa-mata"],
        "You lent Ken a pen. Reply to his thank you, then say ‘until next time’ as you leave. Choose your two lines.",
        "ケン: ありがとうございます。\nYou: ____。",
        ["どういたしまして。では、また。", "ありがとうございます。では、また。", "どういたしまして。はじめまして。"],
        ["Ken is thanking you. Reply with どういたしまして rather than thanking him back for this favour.", "はじめまして opens a first meeting. You are parting now, so choose では、また.", "どういたしまして answers his thanks; では、また looks forward to meeting again."]);
      const introduction = orderQuestion("introduction", lesson.id, ["vocab-hajimemashite", "vocab-yoroshiku-onegaishimasu"],
        "You are Ken, meeting a new classmate. Build your introduction.", {
          translation: "Nice to meet you. I’m Ken. Pleased to meet you.",
          tiles: ["はじめまして。", "ケンです。", "よろしくおねがいします。"],
          decoys: ["こんにちは。", "どういたしまして。"],
          correct: "はじめまして opens the introduction, name + です tells them who you are, and よろしくおねがいします closes it.",
          explain: "An introduction opens with はじめまして, gives your name with です, and closes with よろしくおねがいします." });
      const farewell = orderQuestion("farewell", lesson.id, ["vocab-sayounara", "vocab-ogenkide"],
        "A classmate is moving away for a year. Say goodbye, then wish them well.", {
          translation: "Goodbye. Take care.",
          tiles: ["さようなら。", "お[元気|げんき]で。"],
          decoys: ["はじめまして。", "おはようございます。"],
          correct: "Your farewell ends the conversation, and お元気で wishes them well while you are apart.",
          explain: "はじめまして opens a first meeting and おはようございます is a morning greeting. Say さようなら, then お元気で." });
      const own = [choices[0], choices[1], introduction, choices[2], attention, choices[3], welcome, choices[4], choices[5], farewell]
        .filter((question) => question && question.wordIds.every((id) => byId.has(id)));
      for (let extra = 0; own.length < 10 && spec.words.length; extra += 1) {
        const entry = spec.words[extra % spec.words.length];
        own.push({ ...choiceQuestion(entry, lesson.id), id: `extra-${extra}-${entry.id}` });
      }
      return own.slice(0, 10);
    }
    const questions = spec.words.map((entry) => entry.exercise.type === "order"
      ? entryOrder(entry, lesson.id) : choiceQuestion(entry, lesson.id));
    let extra = 0;
    while (questions.length < 10 && spec.words.length) {
      const entry = spec.words[extra++ % spec.words.length];
      const question = entry.exercise.type === "order" ? entryOrder(entry, lesson.id) : choiceQuestion(entry, lesson.id);
      questions.push({ ...question, id: `extra-${extra}-${entry.id}` });
    }
    return questions.slice(0, 10);
  }

  // Round-robin sampling keeps every lesson represented in a unit test.
  function unitQuestions(unit, lessonContent, lookups) {
    const pools = unit.lessons.map((lesson) => lessonQuestions(lesson, lessonContent(lesson.id), lookups));
    if (pools.some((pool) => !pool.length)) return [];
    const result = [];
    for (let round = 0; result.length < 20; round += 1) {
      pools.forEach((pool) => {
        if (result.length >= 20) return;
        const question = pool[round % pool.length];
        result.push({ ...question, id: `${question.lessonId}:${question.id}:${round}` });
      });
    }
    return result;
  }

  // An answer is the chosen reply's text for a choice, or the placed piece
  // indexes for an order question.
  function createRun(questions) {
    let index = 0;
    const answers = [];
    const current = () => ({ question: questions[index], index, total: questions.length, answer: answers[index] || null, finished: index >= questions.length });
    function answer(value) {
      const view = current();
      if (view.finished || view.answer) return null;
      const question = view.question;
      const order = question.type === "order";
      if (order && (!Array.isArray(value) || !value.length)) return null;
      const judged = player.judge(question.exercise, order ? value : [value]);
      const result = { ...judged, verdict: judged.correct ? "correct" : "wrong",
        order: order ? [...value] : null, givenText: order ? plain(judged.givenText) : plain(value) };
      answers.push(result);
      return result;
    }
    function next() { if (answers[index]) index += 1; return current(); }
    function score() {
      const correct = answers.filter((answer) => answer.correct).length;
      return { correct, total: questions.length,
        percent: questions.length ? Math.round(correct * 100 / questions.length) : 0,
        passed: index >= questions.length && correct >= passMark(questions.length),
        rows: questions.map((question, at) => ({ question, result: answers[at] || null })) };
    }
    return Object.freeze({ current, answer, next, score });
  }

  // Every attempt, newest last, so Profile can show scores over time. Only
  // the latest 50 are kept.
  function normaliseHistory(value) {
    const count = (number) => Math.max(0, Math.round(Number(number) || 0));
    return (Array.isArray(value) ? value : [])
      .filter((row) => row && typeof row === "object" && count(row.at) > 0 && count(row.total) > 0)
      .map((row) => ({ at: count(row.at), correct: Math.min(count(row.correct), count(row.total)), total: count(row.total), passed: row.passed === true }))
      .slice(-50);
  }
  function normaliseProgress(value) {
    const source = value && typeof value === "object" ? value : {};
    const result = { version: 1, lessons: {}, units: {} };
    ["lessons", "units"].forEach((kind) => Object.entries(source[kind] || {}).forEach(([id, item]) => {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(id) || !item || typeof item !== "object") return;
      result[kind][id] = Object.fromEntries(["attempts", "bestPercent", "lastCorrect", "lastTotal", "lastAt", "passedAt"].map((field) => [field, Math.max(0, Number(item[field]) || 0)]));
      result[kind][id].history = normaliseHistory(item.history);
    }));
    return result;
  }
  function recordResult(progress, kind, id, score, now) {
    const result = normaliseProgress(progress);
    const collection = result[kind === "unit" ? "units" : "lessons"];
    const previous = collection[id] || {};
    collection[id] = { attempts: (previous.attempts || 0) + 1, bestPercent: Math.max(previous.bestPercent || 0, score.percent),
      lastCorrect: score.correct, lastTotal: score.total, lastAt: now, passedAt: previous.passedAt || (score.passed ? now : 0),
      history: normaliseHistory([...(previous.history || []), { at: now, correct: score.correct, total: score.total, passed: Boolean(score.passed) }]) };
    return result;
  }
  return Object.freeze({ PASS_PERCENT, passMark, lessonQuestions, unitQuestions, createRun, normaliseProgress, recordResult });
});
