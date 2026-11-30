(function initAnkiAnalysis(root, factory) {
  const timeline = typeof module === "object" && module.exports
    ? require("./anki-timeline.js")
    : root.AnkiTimeline;
  const api = factory(timeline);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AnkiAnalysis = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createAnkiAnalysis(timeline) {
  "use strict";

  function localDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return [year, month, day].join("-");
  }

  function firstCardRating(card) {
    const saved = Number(card?.firstRating);
    if (saved >= 1 && saved <= 4) return saved;
    const first = Number(card?.ratings?.[0]);
    return first >= 1 && first <= 4 ? first : 0;
  }
  
  function firstCardResponse(card) {
    const saved = Number(card?.firstResponseMs);
    if (Number.isFinite(saved) && saved >= 0) return saved;
    const first = Number(card?.responseTimes?.[0]);
    if (Number.isFinite(first) && first >= 0) return first;
    return Math.max(0, Number(card?.averageResponseMs) || 0);
  }
  
  function analyzeAnkiPerformance(sessions) {
    const trackedSessions = sessions.filter((session) => session?.tracked && Array.isArray(session.cards));
    const encounters = [];
    const ratings = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const cards = new Map();
    const dailyReviewCounts = Object.create(null);
    const seenReviews = new Set();
    const addReviews = (date, count) => {
      if (count > 0) dailyReviewCounts[date] = (dailyReviewCounts[date] || 0) + count;
    };
  
    trackedSessions.forEach((session) => {
      const sessionDate = session.dateKey || localDateKey(new Date(Number(session.startedAt)));
      let recordedAttempts = 0;
      session.cards.forEach((card) => {
        // Review IDs are timestamps. Keep retries, place reviews after
        // midnight on the right day, and count overlapping captures once.
        const reviewIds = Array.isArray(card.reviewIds) ? card.reviewIds : [];
        let datedAttempts = 0;
        for (const id of reviewIds) {
          const timestamp = Number(id);
          const reviewedAt = new Date(timestamp);
          if (timestamp <= 0 || !Number.isFinite(reviewedAt.getTime())) continue;
          datedAttempts += 1;
          const key = `${card.cardId}:${timestamp}`;
          if (seenReviews.has(key)) continue;
          seenReviews.add(key);
          addReviews(localDateKey(reviewedAt), 1);
        }
        const attempts = Math.max(datedAttempts, Number(card.attempts) || 0, card.ratings?.length || 0);
        recordedAttempts += attempts;
        addReviews(sessionDate, attempts - datedAttempts);

        const firstRating = firstCardRating(card);
        if (!firstRating) return;
        const firstResponseMs = firstCardResponse(card);
        const firstResponseKnown = Number.isFinite(Number(card.firstResponseMs))
          || Number.isFinite(Number(card.responseTimes?.[0]));
        const lapseCount = Math.max(0, Number(card.lapseCount) || 0);
        const matureLapseCount = Math.max(0, Number(card.matureLapseCount) || 0);
        const firstMiss = firstRating === 1;
        const firstHard = firstRating === 2;
        const slowPass = firstResponseKnown && firstRating > 1 && firstResponseMs > 10000;
        const troubled = firstMiss || firstHard || slowPass || lapseCount > 0;
        const deckName = String(card.deckName || "Unknown deck");
        const cardId = Number(card.cardId);
        const key = Number.isFinite(cardId) ? `card:${cardId}` : `${deckName}:${card.display}`;
        encounters.push({
          session, card, firstRating, firstResponseMs, firstMiss, firstHard,
          slowPass, lapseCount, matureLapseCount, troubled, sessionDate, cardKey: key
        });
  
        (card.ratings || []).forEach((rating) => {
          const value = Number(rating);
          if (ratings[value] !== undefined) ratings[value] += 1;
        });
  
        if (!cards.has(key)) {
          cards.set(key, {
            cardId,
            display: String(card.display || "Unknown card"),
            answer: String(card.answer || ""),
            deckName,
            modelName: String(card.modelName || ""),
            fields: card.fields && typeof card.fields === "object" && !Array.isArray(card.fields)
              ? { ...card.fields }
              : {},
            media: Array.isArray(card.media) ? card.media.slice(0, 8) : [],
            tags: new Set(Array.isArray(card.tags) ? card.tags : []),
            reviewHistory: [],
            lastReviewedAt: 0,
            interval: Number(card.interval) || 0,
            previousInterval: Number(card.previousInterval) || 0,
            troubleDates: new Set(),
            troubleSessions: new Set(),
            reviewDates: new Set(),
            dailyResults: new Map(),
            encounters: 0,
            passes: 0,
            misses: 0,
            hard: 0,
            slow: 0,
            lapses: 0,
            matureLapses: 0,
            recoveries: 0,
            lifetimeLapses: Math.max(0, Number(card.lifetimeLapses) || 0),
            lifetimeReps: Math.max(0, Number(card.lifetimeReps) || 0),
            retrievability: Number.isFinite(Number(card.retrievability)) ? Number(card.retrievability) : null,
            stability: Number.isFinite(Number(card.stability)) ? Number(card.stability) : null,
            difficulty: Number.isFinite(Number(card.difficulty)) ? Number(card.difficulty) : null,
            score: 0
          });
        }
        const summary = cards.get(key);
        summary.reviewDates.add(sessionDate);
        summary.dailyResults.set(
          sessionDate,
          Boolean(summary.dailyResults.get(sessionDate)) || troubled
        );
        summary.encounters += 1;
        summary.passes += firstRating > 1 ? 1 : 0;
        (Array.isArray(card.tags) ? card.tags : []).forEach((tag) => summary.tags.add(tag));
        if (!summary.answer && card.answer) summary.answer = String(card.answer);
        if (!summary.modelName && card.modelName) summary.modelName = String(card.modelName);
        if (card.fields && typeof card.fields === "object" && !Array.isArray(card.fields)) {
          summary.fields = { ...summary.fields, ...card.fields };
        }
        if (Array.isArray(card.media)) {
          const media = new Map(summary.media.map((item) => [`${item.type}:${item.filename}`, item]));
          card.media.forEach((item) => {
            if (!item?.type || !item?.filename) return;
            media.set(`${item.type}:${item.filename}`, {
              type: String(item.type),
              filename: String(item.filename)
            });
          });
          summary.media = [...media.values()].slice(0, 8);
        }
        const reviewedAt = Number(session.endedAt) || Number(session.startedAt) || 0;
        summary.lastReviewedAt = Math.max(summary.lastReviewedAt, reviewedAt);
        summary.interval = Number(card.interval) || summary.interval;
        summary.previousInterval = Number(card.previousInterval) || summary.previousInterval;
        summary.reviewHistory.push({
          date: sessionDate,
          reviewedAt,
          firstRating,
          firstResponseMs,
          troubled,
          lapseCount,
          interval: Number(card.interval) || 0,
          previousInterval: Number(card.previousInterval) || 0
        });
        summary.reviewHistory = summary.reviewHistory
          .sort((left, right) => left.reviewedAt - right.reviewedAt)
          .slice(-40);
        if (Number.isFinite(Number(card.retrievability))) summary.retrievability = Number(card.retrievability);
        if (Number.isFinite(Number(card.stability))) summary.stability = Number(card.stability);
        if (Number.isFinite(Number(card.difficulty))) summary.difficulty = Number(card.difficulty);
        summary.lifetimeLapses = Math.max(summary.lifetimeLapses, Number(card.lifetimeLapses) || 0);
        summary.lifetimeReps = Math.max(summary.lifetimeReps, Number(card.lifetimeReps) || 0);
        if (troubled) {
          summary.troubleDates.add(sessionDate);
          summary.troubleSessions.add(session.id);
        }
        summary.misses += firstMiss ? 1 : 0;
        summary.hard += firstHard ? 1 : 0;
        summary.slow += slowPass ? 1 : 0;
        summary.lapses += lapseCount;
        summary.matureLapses += matureLapseCount;
        summary.recoveries += firstMiss && Number(card.ratings?.at(-1)) > 1 ? 1 : 0;
      });
      addReviews(sessionDate, (Number(session.attempts) || 0) - recordedAttempts);
    });
  
    const rankedCards = [...cards.values()].map((card) => {
      const repeatDays = Math.max(0, card.troubleDates.size - 1);
      const recentDays = [...card.dailyResults.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .slice(-2);
      card.verifiedRecovered = card.troubleDates.size >= 1
        && recentDays.length === 2
        && recentDays.every(([, troubled]) => !troubled);
      card.score = card.lapses * 5
        + card.matureLapses * 2
        + card.misses * 3
        + card.hard * 1.25
        + card.slow
        + repeatDays * 4;
      // "Recurring" is deliberately cross-day. Two failed sessions on one day
      // are useful evidence of same-day difficulty, but not a longitudinal
      // weakness and must not be labelled "recurring across days" in the UI.
      card.recurring = !card.verifiedRecovered && card.troubleDates.size >= 2;
      card.sameDayRecoveryOnly = card.recoveries > 0 && card.troubleDates.size < 2;
      card.classification = card.verifiedRecovered
        ? "recovered"
        : card.recurring
        ? "recurring-weakness"
        : card.matureLapses || card.lifetimeLapses >= 2
          ? "long-term-memory-gap"
          : card.misses
            ? "first-pass-miss"
            : card.hard || card.slow
              ? "fragile-recall"
              : "developing";
      return card;
    }).filter((card) => card.score > 0)
      .sort((left, right) => right.score - left.score || right.troubleDates.size - left.troubleDates.size);
  
    const dailyEncounterMap = new Map();
    [...encounters]
      .sort((left, right) => Number(left.session.startedAt) - Number(right.session.startedAt))
      .forEach((item) => {
        const key = `${item.cardKey}::${item.sessionDate}`;
        if (!dailyEncounterMap.has(key)) dailyEncounterMap.set(key, item);
      });
    const dailyEncounters = [...dailyEncounterMap.values()];
    // One bucket per study day, counting the first answer to each card, so the
    // timeline survives the worker's compaction of the raw encounter arrays.
    const evidenceTimeline = timeline.buildEvidenceTimeline(dailyEncounters.map((item) => ({
      date: item.sessionDate,
      passed: item.firstRating > 1,
      troubled: item.troubled,
      miss: item.firstMiss,
      hard: item.firstHard,
      slow: item.slowPass
    })));
    const firstPasses = dailyEncounters.filter((item) => item.firstRating > 1).length;
    const firstMisses = dailyEncounters.filter((item) => item.firstMiss).length;
    const hardRecalls = dailyEncounters.filter((item) => item.firstHard).length;
    const slowPasses = dailyEncounters.filter((item) => item.slowPass).length;
    const lapses = encounters.reduce((sum, item) => sum + item.lapseCount, 0);
    const matureLapses = encounters.reduce((sum, item) => sum + item.matureLapseCount, 0);
    const recurringCards = rankedCards.filter((card) => card.recurring);
    const ratingTotal = Object.values(ratings).reduce((sum, count) => sum + count, 0);
  
    return {
      trackedSessions,
      encounters,
      dailyEncounters,
      firstPasses,
      firstPassRate: dailyEncounters.length ? Math.round(firstPasses / dailyEncounters.length * 100) : null,
      firstMisses,
      hardRecalls,
      slowPasses,
      lapses,
      matureLapses,
      recurringCards,
      rankedCards,
      trackedCards: [...cards.values()],
      ratings,
      ratingTotal,
      evidenceTimeline,
      dailyReviewCounts
    };
  }

  return { localDateKey, firstCardRating, firstCardResponse, analyzeAnkiPerformance };
});
