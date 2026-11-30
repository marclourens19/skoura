"use strict";

function firstGradedReview(rows) {
  let first = null;
  for (const row of Array.isArray(rows) ? rows : []) {
    const id = Number(row?.id);
    const ease = Number(row?.ease);
    if (!Number.isFinite(id) || ![1, 2, 3, 4].includes(ease) || (first && first.id <= id)) continue;
    first = { id, type: Number(row.type) };
  }
  return first;
}

function countUniqueReviewsInRange(reviewsByCard, startedAt, endedAt) {
  const uniqueCardIds = new Set();
  let attempts = 0;
  if (!reviewsByCard || typeof reviewsByCard !== "object") {
    return { uniqueCards: 0, attempts: 0, cardIds: [] };
  }

  Object.entries(reviewsByCard).forEach(([cardId, rows]) => {
    if (!Array.isArray(rows)) return;
    rows.forEach((row) => {
      const reviewId = Number(row?.id);
      if (!Number.isFinite(reviewId) || reviewId < startedAt || reviewId > endedAt + 2000) return;
      uniqueCardIds.add(Number(cardId));
      attempts += 1;
    });
  });

  return {
    uniqueCards: uniqueCardIds.size,
    attempts,
    cardIds: [...uniqueCardIds]
  };
}

module.exports = { countUniqueReviewsInRange, firstGradedReview };
