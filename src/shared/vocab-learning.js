(function initVocabLearning(root, factory) {
  const foundations = typeof module === "object" && module.exports
    ? require("./vocab-foundations.js")
    : root.VocabFoundations;
  const api = factory(foundations);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VocabLearning = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabLearning(foundations) {
  "use strict";

  // Turns the N5 collection from a weighted question bank into a real learning
  // path: every word sits in one of three honest states derived from its own
  // stats, new words are met (studied with their reading and meaning) before
  // they are ever drilled, and the learner can see how much of the collection
  // they have genuinely moved along.

  const STATES = Object.freeze({ NEW: "new", LEARNING: "learning", KNOWN: "known" });

  // A word is NEW until the learner has actually met it (studied it in the
  // introduce step) or answered it at least once, KNOWN once it clears the
  // existing mastery bar (5+ correct at 80%+), and LEARNING in between. Keying
  // "new" off metAt/answers rather than mere selection means a word the learner
  // has genuinely seen is never presented as new again, including for existing
  // users whose words predate the introduce step. Mastery reuses
  // foundations.isStrong so "known" means exactly what "strong" does elsewhere.
  function wordState(stats) {
    const clean = foundations.normaliseWordStats(stats);
    if (foundations.isStrong(clean)) return STATES.KNOWN;
    const answered = clean.correct + clean.incorrect;
    if (clean.metAt > 0 || answered > 0) return STATES.LEARNING;
    return STATES.NEW;
  }

  // Collection order: the N5 data carries a stable `sourceIndex`, so a learner
  // always meets words in the same deliberate order rather than at random.
  function byCollectionOrder(left, right) {
    const leftIndex = Number.isFinite(Number(left?.sourceIndex)) ? Number(left.sourceIndex) : 0;
    const rightIndex = Number.isFinite(Number(right?.sourceIndex)) ? Number(right.sourceIndex) : 0;
    return leftIndex - rightIndex;
  }

  // Summarises a set of words into path progress. `statsFor(id)` returns the
  // stored stats for a word (or undefined). Returns counts per state plus the
  // fraction of the collection that is at least in progress and fully known.
  function collectionProgress(words, statsFor) {
    const list = Array.isArray(words) ? words : [];
    const counts = { new: 0, learning: 0, known: 0 };
    list.forEach((word) => {
      counts[wordState(statsFor(word.id))] += 1;
    });
    const total = list.length;
    const started = counts.learning + counts.known;
    return {
      total,
      counts,
      knownRatio: total ? counts.known / total : 0,
      startedRatio: total ? started / total : 0
    };
  }

  // The next `count` still-new words in collection order: the words the
  // introduce step should present before any drilling happens.
  function nextIntroductions(words, statsFor, count) {
    const limit = Math.max(0, Math.floor(Number(count) || 0));
    if (!limit) return [];
    return (Array.isArray(words) ? words : [])
      .filter((word) => wordState(statsFor(word.id)) === STATES.NEW)
      .sort(byCollectionOrder)
      .slice(0, limit);
  }

  // Splits a session's chosen word ids into the ones that still need meeting
  // (introduce first) and the ones already introduced (drill directly). Order
  // within each group follows the collection so the path stays coherent.
  function planSession(wordIds, wordsById, statsFor) {
    const ids = Array.isArray(wordIds) ? wordIds : [];
    const words = ids.map((id) => wordsById(id)).filter(Boolean);
    const toIntroduce = [];
    const toReview = [];
    words.forEach((word) => {
      if (wordState(statsFor(word.id)) === STATES.NEW) toIntroduce.push(word);
      else toReview.push(word);
    });
    toIntroduce.sort(byCollectionOrder);
    return {
      introduce: toIntroduce.map((word) => word.id),
      review: toReview.map((word) => word.id)
    };
  }

  return {
    STATES,
    wordState,
    collectionProgress,
    nextIntroductions,
    planSession
  };
});
