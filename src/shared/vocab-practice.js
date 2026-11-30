(function exposeVocabPractice(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const foundations = isNode ? require("./vocab-foundations.js") : root.VocabFoundations;
  const matching = isNode ? require("./answer-matching.js") : root.AnswerMatching;
  const api = factory(foundations, matching);
  if (isNode) module.exports = api;
  else root.VocabPractice = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabPractice(foundations, matching) {
  "use strict";

  // Vocab Practice, the rules under the Practice tab
  // (renderer/vocab-practice-controller.js draws it the way Kanji Practice
  // looks). Pure, so it can be checked in Node:
  //   - the setup's saved choices,
  //   - the learned words grouped by unit and lesson, for the setup's tiles,
  //   - a round run as Kana runs one: endless ("until I end the session"),
  //     every selected word once, or a fixed number of questions; each next
  //     word weighted towards the ones answered wrong or slowly, and a missed
  //     word coming back a few questions later,
  //   - the answer check, and the word stats an answer adds to.
  if (!foundations?.answerVerdict) throw new Error("Vocab foundations did not load.");
  if (!matching?.readingVerdict) throw new Error("Answer matching did not load.");

  // What the prompt is: the word written down, or the word said aloud.
  const KINDS = Object.freeze(["word", "listening"]);
  // What to answer: its English meaning, the Japanese word for an English
  // meaning (for a listening prompt, the word heard), or either at random.
  const ASKS = Object.freeze(["meaning", "japanese", "both"]);
  const ROUND_LENGTHS = Object.freeze(["endless", "all", "10", "20", "50"]);
  // Kanji's fonts, chosen in the gear as Kanji Practice's is.
  const FONTS = Object.freeze(["rounded", "gothic", "ud", "mincho", "textbook"]);
  const DEFAULT_SETTINGS = Object.freeze({
    kind: "word",
    ask: "meaning",
    unit: "",
    selected: Object.freeze([]),
    roundLength: "endless",
    pressEnter: false,
    font: "rounded"
  });

  function normaliseSettings(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    return {
      kind: KINDS.includes(source.kind) ? source.kind : DEFAULT_SETTINGS.kind,
      ask: ASKS.includes(source.ask) ? source.ask : DEFAULT_SETTINGS.ask,
      unit: typeof source.unit === "string" ? source.unit.slice(0, 80) : "",
      selected: [...new Set((Array.isArray(source.selected) ? source.selected : [])
        .filter((id) => typeof id === "string" && /^[\w-]{1,80}$/.test(id)))],
      roundLength: ROUND_LENGTHS.includes(String(source.roundLength)) ? String(source.roundLength) : DEFAULT_SETTINGS.roundLength,
      pressEnter: source.pressEnter === true,
      font: FONTS.includes(source.font) ? source.font : DEFAULT_SETTINGS.font
    };
  }

  // ---- The setup ----------------------------------------------------------------

  // VocabHome.learnedWords rows ({ id, unitRow, lessonRow }), grouped by unit
  // and then lesson in teaching order. A word taught twice shows once, in
  // the first lesson that teaches it.
  function groupLearned(learned) {
    const units = [];
    const seen = new Set();
    (learned || []).forEach(({ id, unitRow, lessonRow }) => {
      if (seen.has(id)) return;
      seen.add(id);
      let unit = units.find((entry) => entry.unitRow.unit.id === unitRow.unit.id);
      if (!unit) {
        unit = { id: unitRow.unit.id, unitRow, lessons: [] };
        units.push(unit);
      }
      let lesson = unit.lessons.find((entry) => entry.lessonRow.lesson.id === lessonRow.lesson.id);
      if (!lesson) {
        lesson = { id: lessonRow.lesson.id, lessonRow, ids: [] };
        unit.lessons.push(lesson);
      }
      lesson.ids.push(id);
    });
    return units.map((unit) => ({ ...unit, ids: unit.lessons.flatMap((lesson) => lesson.ids) }));
  }

  // Kana's column toggle: "true" when every word is selected, "mixed" for
  // some, "false" for none.
  function selectionState(ids, selected) {
    const chosen = selected instanceof Set ? selected : new Set(selected || []);
    const count = ids.filter((id) => chosen.has(id)).length;
    if (!count) return "false";
    return count === ids.length ? "true" : "mixed";
  }

  // ---- The round, as Kana runs one --------------------------------------------

  // Kana's adaptive weight: a word never answered comes up often, and a
  // word missed or answered slowly comes up more than one answered well.
  function adaptiveWeight(stats) {
    const answers = (Number(stats?.correct) || 0) + (Number(stats?.incorrect) || 0);
    if (!answers) return 2;
    const errorRate = 1 - (Number(stats.correct) || 0) / answers;
    const averageMs = (Number(stats.totalResponseMs) || 0) / answers;
    return 0.6 + errorRate * 4 + Math.min(averageMs / 4000, 2);
  }

  function weightedPick(ids, statsFor, random) {
    const weighted = ids.map((id) => ({ id, weight: adaptiveWeight(statsFor(id)) }));
    let target = random() * weighted.reduce((total, row) => total + row.weight, 0);
    for (const row of weighted) {
      target -= row.weight;
      if (target <= 0) return row.id;
    }
    return weighted[weighted.length - 1].id;
  }

  function createRound(ids, roundLength) {
    const unique = [...new Set(ids || [])];
    const length = ROUND_LENGTHS.includes(String(roundLength)) ? String(roundLength) : "endless";
    return {
      ids: unique,
      length: length === "endless" || length === "all" ? length : Number(length),
      remaining: new Set(unique),
      retries: [],
      number: 0,
      asked: 0,
      currentId: null,
      answered: false,
      correct: 0,
      incorrect: 0,
      totalResponseMs: 0,
      results: {},
      missed: []
    };
  }

  // A missed word comes back `delay` questions later (sooner, if it was
  // already waiting).
  function queueRetry(round, id, delay) {
    const dueAt = round.number + delay;
    const waiting = round.retries.find((row) => row.id === id);
    if (waiting) waiting.dueAt = Math.min(waiting.dueAt, dueAt);
    else round.retries.push({ id, dueAt });
    round.retries.sort((left, right) => left.dueAt - right.dueAt);
  }

  function takeDueRetry(round) {
    const index = round.retries.findIndex((row) => row.dueAt <= round.number
      && (round.ids.length === 1 || row.id !== round.currentId));
    return index < 0 ? null : round.retries.splice(index, 1)[0].id;
  }

  // With nothing new left, the next missed word comes up even if it isn't
  // due, so an "every word once" round never ends with one still waiting.
  function takeEarliestRetry(round) {
    if (!round.retries.length) return null;
    const index = Math.max(0, round.retries.findIndex((row) => row.id !== round.currentId));
    return round.retries.splice(index, 1)[0].id;
  }

  // The next word, or null when an "every word once" round is done.
  function nextWord(round, { statsFor = () => null, random = Math.random } = {}) {
    if (!round.ids.length) return null;
    let next = takeDueRetry(round);
    if (!next && round.length === "all") {
      const unseen = round.ids.filter((id) => round.remaining.has(id));
      const candidates = unseen.length > 1 ? unseen.filter((id) => id !== round.currentId) : unseen;
      next = candidates.length ? weightedPick(candidates, statsFor, random) : takeEarliestRetry(round);
    } else if (!next) {
      const candidates = round.ids.length > 1 ? round.ids.filter((id) => id !== round.currentId) : round.ids;
      next = weightedPick(candidates, statsFor, random);
    }
    if (!next) return null;
    round.remaining.delete(next);
    round.currentId = next;
    round.number += 1;
    round.answered = false;
    return next;
  }

  // Scores the word on screen. Only the first attempt at a card counts.
  function recordAnswer(round, correct, responseMs) {
    const id = round.currentId;
    if (!id || round.answered) return false;
    round.answered = true;
    round.asked += 1;
    const ms = Math.max(0, Number(responseMs) || 0);
    round.totalResponseMs += ms;
    const result = round.results[id] || { correct: 0, incorrect: 0 };
    if (correct) {
      round.correct += 1;
      result.correct += 1;
    } else {
      round.incorrect += 1;
      result.incorrect += 1;
      if (!round.missed.includes(id)) round.missed.push(id);
      if (round.ids.length > 1) queueRetry(round, id, 3);
    }
    round.results[id] = result;
    return true;
  }

  // The number of questions the round has, or 0 for an endless one.
  function roundTotal(round) {
    if (round.length === "endless") return 0;
    if (round.length !== "all") return round.length;
    const showing = round.currentId && !round.answered ? 1 : 0;
    return round.asked + showing + round.remaining.size + round.retries.length;
  }

  // An endless round ends only when the learner chooses End session.
  function isFinished(round) {
    if (round.length === "endless") return false;
    if (round.length !== "all") return round.asked >= round.length;
    return !round.remaining.size && !round.retries.length;
  }

  function summary(round) {
    const answers = round.correct + round.incorrect;
    return {
      answers,
      correct: round.correct,
      incorrect: round.incorrect,
      accuracy: answers ? Math.round((round.correct / answers) * 100) : 0,
      averageMs: answers ? Math.round(round.totalResponseMs / answers) : 0,
      coverage: Object.keys(round.results).length,
      setSize: round.ids.length,
      missed: [...round.missed]
    };
  }

  // A word's Vocab stats (WordProgress's know part) after one answer.
  function recordStats(stats, correct, responseMs, now) {
    const next = foundations.normaliseWordStats(stats);
    next.shown += 1;
    next.lastSeenAt = Math.max(0, Number(now) || 0);
    next.totalResponseMs += Math.max(0, Number(responseMs) || 0);
    if (correct) next.correct += 1;
    else next.incorrect += 1;
    return next;
  }

  // ---- Checking an answer ----------------------------------------------------------

  const JAPANESE = /[ぁ-ゖァ-ヺ一-鿿々]/u;

  // As Kanji's check: none up to three letters, one up to five, two up to
  // seven, then one more per seven letters.
  function typoAllowance(length) {
    if (length <= 3) return 0;
    if (length <= 5) return 1;
    if (length <= 7) return 2;
    return 2 + Math.floor(length / 7);
  }

  function editDistance(left, right) {
    const rows = Array.from({ length: left.length + 1 }, (_, index) => [index]);
    for (let column = 1; column <= right.length; column += 1) rows[0][column] = column;
    for (let i = 1; i <= left.length; i += 1) {
      for (let j = 1; j <= right.length; j += 1) {
        const cost = left[i - 1] === right[j - 1] ? 0 : 1;
        rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
    return rows[left.length][right.length];
  }

  const sameMeaning = (option, typed) => option === typed || `${option}s` === typed || option === `${typed}s`;
  const compact = (value) => String(value || "").normalize("NFKC").replace(/[\s、。,.!?！？～〜・]/gu, "");

  // { verdict } is "empty", "correct", "close" (a meaning with a small typo,
  // with the spelling it matched), "wrong", or "nudge" for a slip that
  // counts neither way: an answer of the wrong kind, or another word with the
  // same meaning. `others` are the round's other words.
  function checkAnswer(word, ask, value, { others = [] } = {}) {
    const typed = String(value || "").trim();
    if (!word || !typed) return { verdict: "empty" };
    if (ask === "meaning") {
      if (JAPANESE.test(typed)) return { verdict: "nudge", reason: "kind" };
      const answer = foundations.normaliseMeaning(typed);
      if (!answer) return { verdict: "empty" };
      const options = foundations.meaningOptions(word);
      if (options.some((option) => sameMeaning(option, answer))) return { verdict: "correct" };
      // A typo never lets through another word's meaning.
      if (others.some((other) => other.id !== word.id && foundations.meaningOptions(other).some((option) => sameMeaning(option, answer)))) {
        return { verdict: "wrong" };
      }
      const index = options.findIndex((option) => editDistance(answer, option) <= typoAllowance(option.length));
      if (index < 0) return { verdict: "wrong" };
      return { verdict: "close", match: options[index] };
    }
    const reading = matching.readingVerdict(word, typed);
    if (reading === "correct") return { verdict: "correct" };
    // Typed with an IME that turned it into the word's own spelling.
    if ([word.expression, ...(word.alternatives || [])].filter(Boolean).some((spelling) => compact(spelling) === compact(typed))) {
      return { verdict: "correct" };
    }
    if (!JAPANESE.test(typed) && /[a-z]/i.test(typed) && reading !== "partial") {
      const english = foundations.normaliseMeaning(typed);
      if (foundations.meaningOptions(word).includes(english)) return { verdict: "nudge", reason: "kind" };
    }
    const meanings = new Set(foundations.meaningOptions(word));
    const twin = others.find((other) => other.id !== word.id
      && matching.readingVerdict(other, typed) === "correct"
      && foundations.meaningOptions(other).some((option) => meanings.has(option)));
    if (twin) return { verdict: "nudge", reason: "twin", other: twin };
    return { verdict: "wrong" };
  }

  return Object.freeze({
    KINDS,
    ASKS,
    ROUND_LENGTHS,
    FONTS,
    DEFAULT_SETTINGS,
    normaliseSettings,
    groupLearned,
    selectionState,
    adaptiveWeight,
    createRound,
    nextWord,
    recordAnswer,
    roundTotal,
    isFinished,
    summary,
    recordStats,
    checkAnswer
  });
});
