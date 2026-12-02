(function exposeGrammarExamEngine(root, factory) {
  const lessons = typeof module === "object" && module.exports
    ? require("./grammar-lessons-engine.js")
    : root.GrammarLessonsEngine;
  const api = factory(lessons);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.GrammarExamEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createGrammarExamEngine(lessons) {
  "use strict";

  if (!lessons?.parseMarkup) throw new Error("Grammar exams need the grammar lessons engine.");

  // A paper: nine gap questions, four star questions and one passage with
  // four gaps, numbered 1 to 17 in that order, like the grammar section of
  // the JLPT N5. The real test gives grammar about a minute a question.
  const SHAPE = Object.freeze({ gaps: 9, stars: 4, passageGaps: 4 });
  const SECONDS_PER_QUESTION = 60;
  // A fixed paper is passed at 70 percent: 12 of 17.
  const PASS_PERCENT = 70;
  const RANDOM_ID = "random";
  const STORAGE_VERSION = 1;
  const KINDS = Object.freeze(["gap", "star", "passage"]);
  const STAR = "★";
  const SLOT = "＿＿";
  const GAP = "（　）";
  const PASSAGE_GAP = /〈([1-4])〉/g;
  const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  // The instructions on the paper, in Japanese as on the real test, with an
  // English line under each.
  const SECTIONS = Object.freeze({
    gap: Object.freeze({
      title: "もんだい１",
      instruction: "（　）に [何|なに]を [入|い]れますか。１・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
      english: "Choose what goes in the gap."
    }),
    star: Object.freeze({
      title: "もんだい２",
      instruction: "★に [入|はい]る ものは どれですか。１・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
      english: "Put the four pieces in order. Which one lands on the ★?"
    }),
    passage: Object.freeze({
      title: "もんだい３",
      // As on the official N5 sample paper, where the gap numbers are boxed.
      instruction: "〈14〉 から 〈17〉 に [何|なに]を [入|い]れますか。１・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
      english: "Read the text, then choose what goes in each numbered gap."
    })
  });

  // ---- Validation -------------------------------------------------------------

  const isText = (value) => typeof value === "string" && value.trim().length > 0;

  function checkMarkup(errors, label, value) {
    if (!isText(value)) {
      errors.push(`${label} is missing`);
      return;
    }
    const parsed = lessons.parseMarkup(value);
    if (!parsed.ok) errors.push(`${label}: ${parsed.error}`);
  }

  function checkChoices(errors, label, choices, answer) {
    if (!Array.isArray(choices) || choices.length !== 4) {
      errors.push(`${label} needs exactly 4 choices`);
      return;
    }
    choices.forEach((choice, index) => checkMarkup(errors, `${label} choice ${index + 1}`, choice));
    const keys = choices.map((choice) => lessons.plainText(choice));
    if (new Set(keys).size !== keys.length) errors.push(`${label} repeats a choice`);
    if (!Number.isInteger(answer) || answer < 0 || answer > 3) errors.push(`${label} answer must point at one of its choices`);
  }

  function checkCommon(errors, label, question, knownPoint) {
    if (!ID_PATTERN.test(String(question?.id))) errors.push(`${label} needs a lowercase id`);
    if (!Array.isArray(question?.pointIds) || !question.pointIds.length) errors.push(`${label} needs at least one grammar point`);
    else question.pointIds.forEach((id) => { if (!knownPoint(id)) errors.push(`${label} refers to unknown grammar point "${id}"`); });
    if (!isText(question?.explain)) errors.push(`${label} needs an explanation`);
    else {
      // Explanations are markup too: every kanji carries its furigana.
      const parsed = lessons.parseMarkup(question.explain);
      if (!parsed.ok) errors.push(`${label} explanation: ${parsed.error}`);
      else if (parsed.runs.some((run) => run.segments.some((segment) => typeof segment === "string" && /[一-鿿々]/.test(segment)))) {
        errors.push(`${label} explanation has kanji without furigana`);
      }
    }
  }

  function validateGap(question, knownPoint) {
    const label = `gap ${question?.id}`;
    const errors = [];
    checkCommon(errors, label, question, knownPoint);
    checkMarkup(errors, `${label} sentence`, question?.sentence);
    if (String(question?.sentence).split(GAP).length !== 2) errors.push(`${label} needs exactly one （　）`);
    checkChoices(errors, label, question?.choices, question?.answer);
    if (!isText(question?.translation)) errors.push(`${label} needs a translation`);
    return errors;
  }

  function validateStar(question, knownPoint) {
    const label = `star ${question?.id}`;
    const errors = [];
    checkCommon(errors, label, question, knownPoint);
    checkMarkup(errors, `${label} sentence`, question?.sentence);
    const sentence = String(question?.sentence);
    if (sentence.split(SLOT).length !== 4 || sentence.split(STAR).length !== 2) errors.push(`${label} needs three ＿＿ and one ★`);
    checkChoices(errors, label, question?.pieces, 0);
    if (!isText(question?.translation)) errors.push(`${label} needs a translation`);
    return errors;
  }

  function validatePassage(passage, knownPoint) {
    const label = `passage ${passage?.id}`;
    const errors = [];
    if (!ID_PATTERN.test(String(passage?.id))) errors.push(`${label} needs a lowercase id`);
    checkMarkup(errors, `${label} intro`, passage?.intro);
    checkMarkup(errors, `${label} text`, passage?.text);
    const gaps = [...String(passage?.text).matchAll(PASSAGE_GAP)].map((match) => Number(match[1]));
    if (gaps.join(",") !== "1,2,3,4") errors.push(`${label} needs the gaps 〈1〉 to 〈4〉 in order`);
    if (!Array.isArray(passage?.questions) || passage.questions.length !== SHAPE.passageGaps) {
      errors.push(`${label} needs ${SHAPE.passageGaps} questions`);
    } else {
      passage.questions.forEach((question, index) => {
        const questionLabel = `${label} question ${index + 1}`;
        checkCommon(errors, questionLabel, question, knownPoint);
        checkChoices(errors, questionLabel, question.choices, question.answer);
      });
    }
    return errors;
  }

  function validatePaper(paper, knownPoint) {
    const errors = [];
    if (!ID_PATTERN.test(String(paper?.id)) || paper?.id === RANDOM_ID) errors.push(`paper ${paper?.id} needs its own lowercase id`);
    if (!isText(paper?.title)) errors.push(`paper ${paper?.id} needs a title`);
    if (paper?.gaps?.length !== SHAPE.gaps) errors.push(`paper ${paper?.id} needs ${SHAPE.gaps} gap questions`);
    if (paper?.stars?.length !== SHAPE.stars) errors.push(`paper ${paper?.id} needs ${SHAPE.stars} star questions`);
    (paper?.gaps || []).forEach((question) => errors.push(...validateGap(question, knownPoint)));
    (paper?.stars || []).forEach((question) => errors.push(...validateStar(question, knownPoint)));
    errors.push(...validatePassage(paper?.passage, knownPoint));
    return errors;
  }

  // Loads the papers and the bank, skipping (with a warning) anything
  // malformed, and any id used twice.
  function loadExams(data, { knownPoint = () => true, warn = () => {} } = {}) {
    const seen = new Set();
    const fresh = (ids, label) => {
      const repeated = ids.find((id) => seen.has(id));
      if (repeated) {
        warn(`Skipped ${label}: the id "${repeated}" is used twice`);
        return false;
      }
      ids.forEach((id) => seen.add(id));
      return true;
    };
    const idsOf = (paper) => [paper.id, ...(paper.gaps || []), ...(paper.stars || []), paper.passage, ...(paper.passage?.questions || [])].map((item) => item?.id);
    const papers = (Array.isArray(data?.PAPERS) ? data.PAPERS : []).filter((paper) => {
      const errors = validatePaper(paper, knownPoint);
      if (errors.length) {
        warn(`Skipped exam paper "${paper?.id}": ${errors.join("; ")}`);
        return false;
      }
      return fresh(idsOf(paper), `exam paper "${paper.id}"`);
    });
    const keep = (list, validate, kind) => (Array.isArray(list) ? list : []).filter((item) => {
      const errors = validate(item, knownPoint);
      if (errors.length) {
        warn(`Skipped exam ${kind} "${item?.id}": ${errors.join("; ")}`);
        return false;
      }
      return fresh([item.id, ...(item.questions || []).map((question) => question.id)], `exam ${kind} "${item.id}"`);
    });
    const bank = {
      gaps: keep(data?.BANK?.gaps, validateGap, "gap"),
      stars: keep(data?.BANK?.stars, validateStar, "star"),
      passages: keep(data?.BANK?.passages, validatePassage, "passage")
    };
    return { papers, bank };
  }

  // ---- Papers -----------------------------------------------------------------

  // A star question's four choices: its pieces in a fixed shuffled order
  // (never the right order), and which choice lands on the ★.
  function starChoices(question) {
    const pieces = question.pieces;
    const order = lessons.choiceOrder({ id: question.id, choices: pieces }, 7);
    if (order.every((index, position) => index === position)) order.push(order.shift());
    const starSlot = String(question.sentence).split(/(＿＿|★)/).filter((part) => part === SLOT || part === STAR).indexOf(STAR);
    return { choices: order.map((index) => pieces[index]), answer: order.indexOf(starSlot), starSlot };
  }

  // The questions of a paper as numbered items, each with four choices and
  // the index of the right one.
  function paperItems(paper) {
    const items = [];
    paper.gaps.forEach((question) => items.push({ kind: "gap", question, choices: question.choices, answer: question.answer }));
    paper.stars.forEach((question) => {
      const { choices, answer } = starChoices(question);
      items.push({ kind: "star", question, choices, answer });
    });
    paper.passage.questions.forEach((question, index) => items.push({ kind: "passage", question, passage: paper.passage, gap: index + 1, choices: question.choices, answer: question.answer }));
    return items.map((item, index) => ({ ...item, id: item.question.id, number: index + 1 }));
  }

  function paperSeconds(paper) {
    return paperItems(paper).length * SECONDS_PER_QUESTION;
  }

  function pick(list, count, random) {
    const pool = [...list];
    const chosen = [];
    while (chosen.length < count && pool.length) chosen.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
    return chosen;
  }

  // A random paper: the same shape, drawn from every paper and the bank.
  function drawRandomPaper(loaded, random = Math.random) {
    const gaps = [...loaded.papers.flatMap((paper) => paper.gaps), ...loaded.bank.gaps];
    const stars = [...loaded.papers.flatMap((paper) => paper.stars), ...loaded.bank.stars];
    const passages = [...loaded.papers.map((paper) => paper.passage), ...loaded.bank.passages];
    if (gaps.length < SHAPE.gaps || stars.length < SHAPE.stars || !passages.length) return null;
    return {
      id: RANDOM_ID,
      title: "Random paper",
      gaps: pick(gaps, SHAPE.gaps, random),
      stars: pick(stars, SHAPE.stars, random),
      passage: pick(passages, 1, random)[0]
    };
  }

  // ---- Scoring ----------------------------------------------------------------

  // answers: { [number]: choiceIndex } for the questions answered.
  function scorePaper(items, answers) {
    const rows = items.map((item) => {
      const given = answers?.[item.number];
      const answered = Number.isInteger(given) && given >= 0 && given < item.choices.length;
      return { item, given: answered ? given : null, correct: answered && given === item.answer };
    });
    const byKind = Object.fromEntries(KINDS.map((kind) => {
      const kindRows = rows.filter((row) => row.item.kind === kind);
      return [kind, { correct: kindRows.filter((row) => row.correct).length, total: kindRows.length }];
    }));
    const correct = rows.filter((row) => row.correct).length;
    const missed = rows.filter((row) => !row.correct);
    return {
      correct,
      total: items.length,
      percent: items.length ? Math.round(correct / items.length * 100) : 0,
      unanswered: rows.filter((row) => row.given === null).length,
      byKind,
      rows,
      missedPointIds: [...new Set(missed.map((row) => row.item.question.pointIds[0]))]
    };
  }

  function passMark(total) {
    return lessons.passMark(total, PASS_PERCENT);
  }

  // How ready a score looks, for a question type or a whole paper. The real
  // JLPT scales its scores, so this is a guide, not a prediction.
  function readiness(correct, total) {
    if (!total) return "not-yet";
    const percent = correct / total * 100;
    if (percent >= 80) return "comfortable";
    if (percent >= 60) return "borderline";
    return "not-yet";
  }

  // ---- Progress ---------------------------------------------------------------

  const count = (value) => Math.max(0, Math.floor(Number(value) || 0));
  const stamp = (value) => (Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 0);

  // Every attempt, newest last, so Profile can show scores over time. Only
  // the latest HISTORY_LIMIT are kept.
  const HISTORY_LIMIT = 50;
  function normaliseHistory(value) {
    return (Array.isArray(value) ? value : [])
      .filter((row) => row && typeof row === "object" && stamp(row.at) > 0 && count(row.total) > 0)
      .map((row) => ({ at: stamp(row.at), correct: Math.min(count(row.correct), count(row.total)), total: count(row.total), passed: row.passed === true }))
      .slice(-HISTORY_LIMIT);
  }

  function normaliseRecord(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const bestTotal = count(source.bestTotal);
    const lastTotal = count(source.lastTotal);
    return {
      passed: Boolean(source.passed),
      firstPassedAt: stamp(source.firstPassedAt),
      lastTakenAt: stamp(source.lastTakenAt),
      attempts: count(source.attempts),
      bestCorrect: Math.min(count(source.bestCorrect), bestTotal),
      bestTotal,
      lastCorrect: Math.min(count(source.lastCorrect), lastTotal),
      lastTotal,
      history: normaliseHistory(source.history)
    };
  }

  function normaliseProgress(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const papers = {};
    const rows = source.papers && typeof source.papers === "object" && !Array.isArray(source.papers) ? source.papers : {};
    Object.entries(rows).slice(0, 50).forEach(([id, record]) => {
      if (ID_PATTERN.test(id)) papers[id] = normaliseRecord(record);
    });
    return { version: STORAGE_VERSION, kana: Boolean(source.kana), papers };
  }

  function recordFor(progress, paperId) {
    return normaliseRecord(progress?.papers?.[paperId]);
  }

  // A fixed paper is passed once its score reaches the pass mark and stays
  // passed. The random paper is practice: it keeps scores but never passes.
  function recordAttempt(progressValue, paperId, score, { now = Date.now() } = {}) {
    const progress = normaliseProgress(progressValue);
    const record = recordFor(progress, paperId);
    record.attempts += 1;
    record.lastTakenAt = now;
    record.lastCorrect = score.correct;
    record.lastTotal = score.total;
    if (!record.bestTotal || score.correct / score.total > record.bestCorrect / record.bestTotal) {
      record.bestCorrect = score.correct;
      record.bestTotal = score.total;
    }
    const passedNow = paperId !== RANDOM_ID && score.correct >= passMark(score.total);
    if (passedNow) {
      record.passed = true;
      record.firstPassedAt ||= now;
    }
    record.history = normaliseHistory([...record.history, { at: now, correct: score.correct, total: score.total, passed: passedNow }]);
    progress.papers[paperId] = record;
    return progress;
  }

  // Markup with every furigana group replaced by its reading, for papers
  // shown in kana only, as on the real test.
  function kanaOnly(markup) {
    return String(markup ?? "").replace(/\[([^\]|]+)\|([^\]]+)\]/g, "$2");
  }

  return Object.freeze({
    SHAPE,
    SECONDS_PER_QUESTION,
    PASS_PERCENT,
    RANDOM_ID,
    STORAGE_VERSION,
    KINDS,
    STAR,
    SLOT,
    GAP,
    SECTIONS,
    loadExams,
    starChoices,
    paperItems,
    paperSeconds,
    drawRandomPaper,
    scorePaper,
    passMark,
    readiness,
    normaliseProgress,
    recordFor,
    recordAttempt,
    kanaOnly
  });
});
