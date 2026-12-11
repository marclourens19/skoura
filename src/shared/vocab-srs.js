(function exposeVocabSrs(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VocabSrs = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabSrs() {
  "use strict";

  // The Skoura N5 deck's scheduler: spaced repetition with the FSRS memory
  // model.
  //
  // Each card the learner has seen keeps three things FSRS estimates from
  // their answers: difficulty D (1 to 10), stability S (days until recall
  // would fall to 90%) and, from those and the time since the last review,
  // retrievability R (the chance of recalling it now). The learner's rating
  // after each answer (1 Again, 2 Hard, 3 Good, 4 Easy) updates D and S, and
  // the next review is set where R would fall to the desired retention.
  //
  // A card moves through four stages:
  //   new         not yet introduced
  //   learning    short steps (1m, 10m) the day it is introduced
  //   review      longer intervals, set by FSRS
  //   relearning  after a lapse (Again on a review): a 10m step, then
  //               back to review with its lowered stability
  //
  // Pure: the renderer passes in the saved record, the settings and the
  // time, and saves what comes back. Nothing here touches storage or the DOM.

  // FSRS-5 default parameters (the open-source fsrs-rs defaults).
  const W = Object.freeze([0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575,
    0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621]);
  const DECAY = -0.5;
  const FACTOR = 19 / 81; // so that R = 0.9 when t = S
  const MINUTE = 60 * 1000;
  const DAY = 24 * 60 * MINUTE;

  // The deck options' starting values (the guide's suggestions for a
  // Japanese vocabulary deck).
  const DEFAULTS = Object.freeze({
    desiredRetention: 0.9,
    learningSteps: Object.freeze([1, 10]), // minutes
    relearningSteps: Object.freeze([10]), // minutes
    maximumInterval: 36500, // days
    learnAheadMinutes: 20,
    easyInterval: 4, // days: Easy on a new or learning card, as Anki's default
    dayStartsAtHour: 4 // a study day runs 4am to 4am, as Anki's does
  });

  const RATING = Object.freeze({ again: 1, hard: 2, good: 3, easy: 4 });
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  // ---- The memory model ------------------------------------------------------

  function retrievability(elapsedDays, stability) {
    return Math.pow(1 + FACTOR * Math.max(0, elapsedDays) / stability, DECAY);
  }

  // Days until R falls to the desired retention.
  function intervalFor(stability, desiredRetention) {
    return stability / FACTOR * (Math.pow(desiredRetention, 1 / DECAY) - 1);
  }

  const initialStability = (rating) => Math.max(0.1, W[rating - 1]);
  const initialDifficulty = (rating) => clamp(W[4] - Math.exp(W[5] * (rating - 1)) + 1, 1, 10);

  function nextDifficulty(difficulty, rating) {
    const delta = -W[6] * (rating - 3);
    const damped = difficulty + delta * (10 - difficulty) / 9;
    // Mean reversion towards the difficulty of an Easy first answer.
    return clamp(W[7] * initialDifficulty(4) + (1 - W[7]) * damped, 1, 10);
  }

  // After a successful review (Hard, Good or Easy).
  function recallStability(difficulty, stability, r, rating) {
    const hardPenalty = rating === 2 ? W[15] : 1;
    const easyBonus = rating === 4 ? W[16] : 1;
    return stability * (1 + Math.exp(W[8]) * (11 - difficulty) * Math.pow(stability, -W[9])
      * (Math.exp((1 - r) * W[10]) - 1) * hardPenalty * easyBonus);
  }

  // After a lapse (Again on a review). Never more than before.
  function forgetStability(difficulty, stability, r) {
    const next = W[11] * Math.pow(difficulty, -W[12]) * (Math.pow(stability + 1, W[13]) - 1) * Math.exp((1 - r) * W[14]);
    return Math.min(next, stability);
  }

  // Reviews on the same day (learning steps): a short-term update.
  function shortTermStability(stability, rating) {
    return Math.max(0.1, stability * Math.exp(W[17] * (rating - 3 + W[18])));
  }

  // ---- Days ---------------------------------------------------------------

  // The study day a time falls in, counted in whole days, starting at 4am.
  function dayNumber(time, options = DEFAULTS) {
    const date = new Date(time - options.dayStartsAtHour * 60 * MINUTE);
    return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
  }

  // The time a study day begins (local), so a review "due on day n" opens then.
  function dayStart(day, options = DEFAULTS) {
    const date = new Date(day * DAY);
    return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), options.dayStartsAtHour).getTime();
  }

  // A small, steady spread on longer intervals so cards learned together
  // don't all come back on the same day. Seeded by the card and its review
  // count, so the time shown on a button is the time it gets.
  function fuzz(days, seedText) {
    if (days < 2.5) return Math.round(days);
    let hash = 2166136261;
    for (const char of seedText) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    const unit = ((hash >>> 0) % 10000) / 10000; // 0 to 1
    const spread = days < 7 ? 1 : days < 20 ? Math.max(1, days * 0.15) : Math.max(1, days * 0.05);
    return Math.max(2, Math.round(days - spread + unit * spread * 2));
  }

  // ---- Answering a card --------------------------------------------------------

  const blank = () => ({ state: "new", difficulty: 0, stability: 0, due: 0, step: 0, reps: 0, lapses: 0, last: 0, interval: 0 });

  // What a rating would do to a card now. Returns the new card and the time
  // until it comes back (ms), without changing the one passed in.
  function answer(cardIn, ratingName, now, settings = {}, id = "") {
    const options = { ...DEFAULTS, ...settings };
    const rating = RATING[ratingName];
    const card = { ...blank(), ...(cardIn || {}) };
    const before = card.state;
    const elapsedDays = card.last ? (now - card.last) / DAY : 0;
    const sameDay = card.last && dayNumber(card.last, options) === dayNumber(now, options);
    const r = card.stability ? retrievability(elapsedDays, card.stability) : 0;

    // Memory state.
    if (before === "new") {
      card.stability = initialStability(rating);
      card.difficulty = initialDifficulty(rating);
    } else if (sameDay || before === "learning" || before === "relearning") {
      card.difficulty = nextDifficulty(card.difficulty, rating);
      card.stability = sameDay ? shortTermStability(card.stability, rating)
        : rating === 1 ? forgetStability(card.difficulty, card.stability, r)
          : recallStability(card.difficulty, card.stability, r, rating);
    } else {
      const difficulty = nextDifficulty(card.difficulty, rating);
      card.stability = rating === 1 ? forgetStability(card.difficulty, card.stability, r)
        : recallStability(card.difficulty, card.stability, r, rating);
      card.difficulty = difficulty;
    }

    // Schedule.
    const reviewDays = (stability) => clamp(
      fuzz(intervalFor(stability, options.desiredRetention), `${id}:${card.reps}`), 1, options.maximumInterval);
    const steps = before === "review" || before === "relearning" ? options.relearningSteps : options.learningSteps;
    const toStep = (minutes, state, step) => {
      card.state = state;
      card.step = step;
      card.interval = 0;
      return minutes * MINUTE;
    };
    const toReview = (days) => {
      card.state = "review";
      card.step = 0;
      card.interval = days;
      return null; // set below, on a day boundary
    };
    let wait;
    if (before === "review") {
      if (rating === 1) {
        card.lapses += 1;
        wait = toStep(steps[0], "relearning", 0);
      } else {
        // Hard is never longer than Good, and Easy is always the longest.
        const goodDays = reviewDays(recallStability(card.difficulty, cardIn.stability, r, 3));
        let days = reviewDays(card.stability);
        if (rating === 2) days = Math.min(days, goodDays);
        if (rating === 3) days = Math.max(days, Math.min(options.maximumInterval, (cardIn.interval || 0) + 1));
        if (rating === 4) days = Math.max(days, goodDays + 1);
        wait = toReview(clamp(days, 1, options.maximumInterval));
      }
    } else {
      // new, learning or relearning: walk the steps.
      const at = before === "new" ? 0 : card.step;
      const state = before === "new" ? "learning" : before;
      if (rating === 1) wait = toStep(steps[0], state, 0);
      else if (rating === 2) {
        // Hard repeats the step: halfway to the next one on the first step.
        const minutes = at === 0 && steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[at];
        wait = toStep(Math.round(minutes), state, at);
      } else if (rating === 3 && at + 1 < steps.length) wait = toStep(steps[at + 1], state, at + 1);
      else if (rating === 4 && before !== "relearning") {
        // Easy graduates at once to the easy interval (4 days), and always
        // beyond the day Good would graduate to.
        const goodGraduates = at + 1 >= steps.length;
        const goodDays = goodGraduates ? reviewDays(before === "new" ? initialStability(3) : shortTermStability(cardIn.stability, 3)) : 0;
        wait = toReview(clamp(Math.max(options.easyInterval, goodDays + 1), 1, options.maximumInterval));
      }
      else wait = toReview(reviewDays(card.stability));
    }

    if (card.state === "review") {
      const day = dayNumber(now, options) + card.interval;
      card.due = dayStart(day, options);
      wait = card.due - now;
    } else card.due = now + wait;
    card.reps += 1;
    card.last = now;
    return { card, wait, from: before };
  }

  // What each button would do, for the times shown above them.
  function preview(card, now, settings, id) {
    return Object.fromEntries(Object.keys(RATING).map((name) => [name, answer(card, name, now, settings, id)]));
  }

  // "1m", "10m", "1h", "3d", "1.5mo", "2y": the time above a button.
  function label(ms) {
    const minutes = ms / MINUTE;
    if (minutes < 1) return "<1m";
    if (minutes < 60) return `${Math.round(minutes)}m`;
    const hours = minutes / 60;
    if (hours < 23.5) return `${Math.round(hours)}h`;
    const days = Math.round(hours / 24);
    if (days < 30) return `${days}d`;
    const months = days / 30.4;
    if (months < 12) return `${Math.round(months * 10) / 10}mo`;
    return `${Math.round(days / 365 * 10) / 10}y`;
  }

  // The time shown above a button for one of preview()'s results: the
  // number of days for a review (it opens at the start of that day), the
  // wait for a learning step.
  function when(result) {
    if (result.card.state === "review") return label(result.card.interval * DAY);
    const text = label(result.wait);
    return text.endsWith("m") && !text.startsWith("<") ? `<${text}` : text;
  }

  // ---- The saved record --------------------------------------------------------

  // { version: 1, cards: { "<word id>": card }, log: [entry] }
  //   entry: { id, rating (1-4), at, from ("new" | "learning" | "review" |
  //            "relearning"), interval (days, for reviews), took (ms from
  //            the card showing to the answer, when known) }
  function normalise(record) {
    const out = { version: 1, cards: {}, log: [] };
    if (!record || typeof record !== "object") return out;
    Object.entries(record.cards || {}).forEach(([id, card]) => {
      if (card && ["learning", "review", "relearning"].includes(card.state)) out.cards[id] = { ...blank(), ...card };
    });
    if (Array.isArray(record.log)) out.log = record.log.filter((entry) => entry && entry.id && entry.rating >= 1 && entry.rating <= 4);
    return out;
  }

  // Records an answer: the card's new state and a log line. Returns the
  // same record, changed. took is how long the answer took, in ms; a card
  // left open for minutes counts as MAX_TOOK, so a break doesn't skew pace.
  const MAX_TOOK = 60 * 1000;
  function record(store, id, ratingName, now, settings, took) {
    const result = answer(store.cards[id], ratingName, now, settings, id);
    store.cards[id] = result.card;
    const entry = { id, rating: RATING[ratingName], at: now, from: result.from, interval: result.card.interval };
    if (Number.isFinite(took) && took > 0) entry.took = Math.min(Math.round(took), MAX_TOOK);
    store.log.push(entry);
    return result;
  }

  // ---- Today's queue and counts ---------------------------------------------------

  // ids: the deck's card ids in course order (only words with a card).
  // limits: { newPerDay, maxReviews }.
  function today(store, ids, now, limits, settings = {}) {
    const options = { ...DEFAULTS, ...settings };
    const day = dayNumber(now, options);
    const endOfDay = dayStart(day + 1, options);
    const doneToday = store.log.filter((entry) => dayNumber(entry.at, options) === day);
    const newDone = new Set(doneToday.filter((entry) => entry.from === "new").map((entry) => entry.id)).size;
    const reviewsDone = doneToday.filter((entry) => entry.from === "review").length;
    const learning = [];
    const reviews = [];
    const fresh = [];
    ids.forEach((id) => {
      const card = store.cards[id];
      if (!card) fresh.push(id);
      else if (card.state === "review") { if (card.due < endOfDay) reviews.push(id); }
      else if (card.due < endOfDay) learning.push(id);
    });
    reviews.sort((a, b) => store.cards[a].due - store.cards[b].due);
    learning.sort((a, b) => store.cards[a].due - store.cards[b].due);
    const reviewRoom = Math.max(0, limits.maxReviews - reviewsDone);
    const newRoom = Math.max(0, limits.newPerDay - newDone);
    return {
      day,
      learning,
      reviews: reviews.slice(0, reviewRoom),
      fresh: fresh.slice(0, newRoom),
      counts: { new: Math.min(newRoom, fresh.length), learn: learning.length, due: Math.min(reviewRoom, reviews.length) }
    };
  }

  // The next card to show, or null: learning cards that are due, then due
  // reviews, then new cards (reviews before new); then learning cards due
  // within the learn-ahead limit when nothing else is left.
  function nextCard(store, ids, now, limits, settings = {}) {
    const options = { ...DEFAULTS, ...settings };
    const queue = today(store, ids, now, limits, options);
    const dueNow = queue.learning.filter((id) => store.cards[id].due <= now);
    if (dueNow.length) return { id: dueNow[0], queue };
    if (queue.reviews.length) return { id: queue.reviews[0], queue };
    if (queue.fresh.length) return { id: queue.fresh[0], queue };
    const ahead = queue.learning.filter((id) => store.cards[id].due <= now + options.learnAheadMinutes * MINUTE);
    if (ahead.length) return { id: ahead[0], queue };
    return { id: null, queue };
  }

  // When the next card opens after today's queue is empty: a learning card
  // later today, or the first review on a later day.
  function nextDue(store, ids) {
    const dues = ids.map((id) => store.cards[id]).filter(Boolean).map((card) => card.due);
    return dues.length ? Math.min(...dues) : null;
  }

  // ---- Statistics for Home --------------------------------------------------------

  // Reviews opening on each of the next 7 days (today first).
  function forecast(store, ids, now, settings = {}) {
    const options = { ...DEFAULTS, ...settings };
    const day = dayNumber(now, options);
    const days = Array.from({ length: 7 }, (_, index) => ({ at: dayStart(day + index, options), count: 0 }));
    ids.forEach((id) => {
      const card = store.cards[id];
      if (!card || card.state !== "review") return;
      const offset = Math.max(0, dayNumber(card.due, options) - day);
      if (offset < 7) days[offset].count += 1;
    });
    return days;
  }

  // Correct reviews (Hard, Good or Easy on a review) over the past 7 days,
  // the 7 before and the past 30 (the deck's true retention), how many
  // reviews in each, how many were forgotten (Again on a review) in the
  // past 30 days, and how many answers today and yesterday.
  function reviewStats(store, now, settings = {}) {
    const options = { ...DEFAULTS, ...settings };
    const day = dayNumber(now, options);
    const share = (from, to) => {
      const reviews = store.log.filter((entry) => entry.from === "review" && dayNumber(entry.at, options) > day - to && dayNumber(entry.at, options) <= day - from);
      return reviews.length ? reviews.filter((entry) => entry.rating > 1).length / reviews.length : null;
    };
    const on = (offset) => store.log.filter((entry) => dayNumber(entry.at, options) === day - offset).length;
    const reviewsIn = (days) => store.log.filter((entry) => entry.from === "review" && dayNumber(entry.at, options) > day - days);
    return {
      week: share(0, 7), previousWeek: share(7, 14), month: share(0, 30),
      weekReviews: reviewsIn(7).length, monthReviews: reviewsIn(30).length,
      forgotten: reviewsIn(30).filter((entry) => entry.rating === 1).length,
      today: on(0), yesterday: on(1)
    };
  }

  // The words studied on each of the last 7 days (today first): how many
  // different words, how many answers of each rating (1 Again to 4 Easy),
  // the average time an answer took (ms, null when none were timed) and the
  // time studied (ms; an answer from before answers were timed counts as
  // UNTIMED_ANSWER).
  const UNTIMED_ANSWER = 8000;
  function history(store, now, settings = {}, length = 7) {
    // Calendar days (midnight to midnight), as Kanji, Profile and the rest of
    // the app count them; only scheduling keeps Anki's 4am study day.
    const options = { ...DEFAULTS, ...settings, dayStartsAtHour: 0 };
    const day = dayNumber(now, options);
    const days = Array.from({ length }, (_, index) => ({ at: dayStart(day - index, options), words: 0, answers: 0, ratings: [0, 0, 0, 0], pace: null, time: 0, ids: new Set(), took: [] }));
    store.log.forEach((entry) => {
      const offset = day - dayNumber(entry.at, options);
      if (offset < 0 || offset >= length) return;
      const slot = days[offset];
      slot.ids.add(entry.id);
      slot.answers += 1;
      slot.ratings[entry.rating - 1] += 1;
      if (Number.isFinite(entry.took)) slot.took.push(entry.took);
      slot.time += Number.isFinite(entry.took) ? entry.took : UNTIMED_ANSWER;
    });
    return days.map(({ ids, took, ...slot }) => ({ ...slot, words: ids.size, timed: took.length, pace: took.length ? took.reduce((sum, value) => sum + value, 0) / took.length : null }));
  }

  // Average time an answer took (ms) over the past 7 days, or null.
  function weekPace(store, now, settings = {}) {
    const days = history(store, now, settings);
    const timed = days.reduce((sum, slot) => sum + slot.timed, 0);
    return timed ? days.reduce((sum, slot) => sum + (slot.pace || 0) * slot.timed, 0) / timed : null;
  }

  // Where a word stands: new (not studied yet), learning (in its learning or
  // relearning steps), young (a review under 21 days apart), mature (21
  // days or more) or known (KNOWN_DAYS or more: it has stayed mature long
  // enough that the learner knows it). Each has its colour in Vocab.
  const MATURE_DAYS = 21;
  const KNOWN_DAYS = 60;
  function stageOf(card) {
    if (!card || card.state === "new") return "new";
    if (card.state !== "review") return "learning";
    if (card.interval >= KNOWN_DAYS) return "known";
    return card.interval >= MATURE_DAYS ? "mature" : "young";
  }

  // How many words are at each stage.
  function stages(store, allIds) {
    const counts = { new: 0, learning: 0, young: 0, mature: 0, known: 0 };
    allIds.forEach((id) => { counts[stageOf(store.cards[id])] += 1; });
    return counts;
  }

  // ---- For Profile ---------------------------------------------------------------

  // Stage numbers for the answer log (0 to 9 there): new 0 to known 4.
  const STAGE_NUMBER = Object.freeze({ new: 0, learning: 1, young: 2, mature: 3, known: 4 });

  // Where the deck stands, in the shape the daily snapshot keeps for Vocab:
  // every stage, how many words have been studied (met) and how many are
  // Mature or Known (strong: Profile's "known" for Vocab).
  function figures(store, allIds) {
    const counts = stages(store, allIds);
    return {
      total: allIds.length,
      met: allIds.length - counts.new,
      strong: counts.mature + counts.known,
      ...counts
    };
  }

  // The deck's answers as one study session per local date, in the shape
  // Profile reads for every section: answers, right (Hard, Good or Easy) and
  // wrong (Again), the measured answer time, and the time studied (an answer
  // from before answers were timed counts as UNTIMED_ANSWER, as on Home).
  const pad = (value) => String(value).padStart(2, "0");
  const localDate = (time) => {
    const date = new Date(time);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };
  function daySessions(store, level = "N5") {
    const days = new Map();
    (Array.isArray(store?.log) ? store.log : []).forEach((entry) => {
      const at = Number(entry?.at);
      if (!Number.isFinite(at) || at <= 0 || !(entry.rating >= 1 && entry.rating <= 4)) return;
      const dateKey = localDate(at);
      const day = days.get(dateKey) || { id: `vocab-deck-${dateKey}`, level, mode: "deck", completed: true, dateKey, startedAt: at, endedAt: at, answers: 0, correct: 0, incorrect: 0, totalResponseMs: 0, timedAnswers: 0, studiedMs: 0 };
      day.startedAt = Math.min(day.startedAt, at);
      day.endedAt = Math.max(day.endedAt, at);
      day.answers += 1;
      if (entry.rating > 1) day.correct += 1; else day.incorrect += 1;
      const took = Number(entry.took);
      if (Number.isFinite(took) && took > 0) {
        day.totalResponseMs += took;
        day.timedAnswers += 1;
      }
      day.studiedMs += Number.isFinite(took) && took > 0 ? took : UNTIMED_ANSWER;
      days.set(dateKey, day);
    });
    return [...days.values()]
      .sort((a, b) => b.startedAt - a.startedAt)
      .map(({ studiedMs, ...day }) => ({ ...day, at: day.startedAt, elapsedSeconds: Math.round(studiedMs / 1000) }));
  }

  // Reviews only (cards already learned, not new or learning ones) per local
  // date, with how many were remembered (Hard, Good or Easy): the deck's true
  // retention, as Vocab's Memory card counts it. For Profile's Retention.
  function reviewDays(store) {
    const days = new Map();
    (Array.isArray(store?.log) ? store.log : []).forEach((entry) => {
      const at = Number(entry?.at);
      if (entry?.from !== "review" || !Number.isFinite(at) || at <= 0) return;
      const dateKey = localDate(at);
      const day = days.get(dateKey) || { dateKey, answers: 0, correct: 0 };
      day.answers += 1;
      if (entry.rating > 1) day.correct += 1;
      days.set(dateKey, day);
    });
    return [...days.values()].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }

  // Every card waiting for its next showing, for Profile's Upcoming reviews:
  // reviews and cards in their learning steps, as { kind: "vocab", dueAt }.
  function dues(store) {
    return Object.values(store?.cards || {})
      .filter((card) => card && card.state !== "new" && Number(card.due) > 0)
      .map((card) => ({ kind: "vocab", dueAt: Number(card.due) }));
  }

  // What the deck's milestones measure, and when each was first reached, from
  // the log (so a milestone found already met carries its real date):
  // words studied, words Mature or Known now, words Known now, the longest
  // run of days studied in a row, and the first time the deck held N Mature
  // words, every word Known, and a seven-day run.
  const MATURE_STEPS = Object.freeze([50, 100, 250, 500, 1000]);
  const WEEK_RUN = 7;
  function milestoneFacts(store, allIds) {
    const counts = stages(store, allIds);
    const ids = new Set(allIds);
    const log = (Array.isArray(store?.log) ? store.log : [])
      .filter((entry) => ids.has(entry?.id) && Number(entry.at) > 0)
      .sort((a, b) => a.at - b.at);
    const interval = new Map();
    let mature = 0;
    let known = 0;
    const matureAt = {};
    let knownAllAt = 0;
    log.forEach((entry) => {
      const before = interval.get(entry.id) || 0;
      const after = Number(entry.interval) || 0;
      mature += Number(after >= MATURE_DAYS) - Number(before >= MATURE_DAYS);
      known += Number(after >= KNOWN_DAYS) - Number(before >= KNOWN_DAYS);
      interval.set(entry.id, after);
      MATURE_STEPS.forEach((step) => { if (mature >= step && !matureAt[step]) matureAt[step] = entry.at; });
      if (allIds.length && known >= allIds.length && !knownAllAt) knownAllAt = entry.at;
    });
    // Runs of days studied in a row (local dates), and when the first full week ended.
    const days = [...new Set(log.map((entry) => localDate(entry.at)))].sort();
    const lastAt = new Map(log.map((entry) => [localDate(entry.at), entry.at]));
    let run = 0;
    let bestRun = 0;
    let weekAt = 0;
    days.forEach((day, index) => {
      const previous = days[index - 1];
      const next = previous ? new Date(`${previous}T12:00:00`) : null;
      if (next) next.setDate(next.getDate() + 1);
      run = next && localDate(next.getTime()) === day ? run + 1 : 1;
      bestRun = Math.max(bestRun, run);
      if (run >= WEEK_RUN && !weekAt) weekAt = lastAt.get(day);
    });
    return {
      studied: allIds.length - counts.new,
      mature: counts.mature + counts.known,
      known: counts.known,
      total: allIds.length,
      bestRun,
      firstAt: log[0]?.at || 0,
      matureAt,
      knownAllAt,
      weekAt
    };
  }

  // The deck's own settings (Vocab Home's cog), from what was saved: new
  // words a day, the most reviews a day, the desired retention, whether a
  // card says its word when the answer shows, and the font of the word and
  // sentence on cards, each one of its choices or its default. Defaults
  // follow the guide: 10 new a day, reviews never hidden, 90% retention.
  // Today reads them as well, to count the day's cards.
  const DECK_SETTING_CHOICES = Object.freeze({
    newPerDay: Object.freeze([0, 5, 10, 15, 20, 30, 50]),
    maxReviews: Object.freeze([50, 100, 200, 500, 9999]),
    retention: Object.freeze([0.8, 0.85, 0.9, 0.95]),
    cardFont: Object.freeze(["rounded", "gothic", "ud", "mincho", "textbook"])
  });
  const DECK_SETTING_DEFAULTS = Object.freeze({ newPerDay: 10, maxReviews: 9999, retention: 0.9, autoplay: true, cardFont: "rounded" });
  function deckSettings(saved) {
    const value = saved && typeof saved === "object" ? saved : {};
    const pick = (key) => DECK_SETTING_CHOICES[key].includes(Number(value[key])) ? Number(value[key]) : DECK_SETTING_DEFAULTS[key];
    const pickText = (key) => DECK_SETTING_CHOICES[key].includes(value[key]) ? value[key] : DECK_SETTING_DEFAULTS[key];
    return {
      newPerDay: pick("newPerDay"),
      maxReviews: pick("maxReviews"),
      retention: pick("retention"),
      autoplay: typeof value.autoplay === "boolean" ? value.autoplay : DECK_SETTING_DEFAULTS.autoplay,
      cardFont: pickText("cardFont")
    };
  }

  return Object.freeze({
    DECK_SETTING_CHOICES, DECK_SETTING_DEFAULTS, deckSettings,
    DEFAULTS, RATING, W, STAGE_NUMBER, figures, daySessions, reviewDays, dues, milestoneFacts, MATURE_STEPS,
    retrievability, intervalFor, dayNumber, dayStart, label, when,
    answer, preview, normalise, record, today, nextCard, nextDue, forecast, reviewStats, history, weekPace, UNTIMED_ANSWER, stages, stageOf, MATURE_DAYS, KNOWN_DAYS, MAX_TOOK
  });
});
