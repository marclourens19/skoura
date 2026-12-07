// Lightweight Anki capture path. This stays available for Today and background polling;
// the large Stats controller and vocabulary interpretation UI load only on demand.
function classifyAnkiRatings(ratings) {
  const againCount = ratings.filter((rating) => rating === 1).length;
  const hardCount = ratings.filter((rating) => rating === 2).length;
  const lastDifficulty = Math.max(ratings.lastIndexOf(1), ratings.lastIndexOf(2));
  const recovered = lastDifficulty >= 0 && ratings.slice(lastDifficulty + 1).some((rating) => rating >= 3);
  const last = ratings.at(-1);
  if (last === 1 || againCount >= 2 || hardCount >= 2 || (againCount && !recovered)) {
    return "needs-attention";
  }
  if ((againCount || hardCount) && recovered) return "improving";
  if (ratings.length && ratings.every((rating) => rating >= 3)) return "comfortable";
  return "developing";
}

function buildAnkiCardSummaries(detail) {
  const metadata = new Map((detail.cards || []).map((card) => [Number(card.cardId), card]));
  const grouped = new Map();
  (detail.reviews || []).forEach((review) => {
    const cardId = Number(review.cardId);
    if (!Number.isFinite(cardId)) return;
    if (!grouped.has(cardId)) grouped.set(cardId, []);
    grouped.get(cardId).push(review);
  });

  return [...grouped.entries()].map(([cardId, reviews]) => {
    reviews.sort((left, right) => Number(left.reviewId) - Number(right.reviewId));
    const card = metadata.get(cardId) || {};
    const ratings = reviews.map((review) => Number(review.ease)).filter((ease) => ease >= 1 && ease <= 4);
    const responseTimes = reviews.map((review) => Math.max(0, Number(review.answerTimeMs) || 0));
    const reviewTypes = reviews.map((review) => Number(review.reviewType));
    const intervals = reviews.map((review) => Number(review.interval) || 0);
    const previousIntervals = reviews.map((review) => Number(review.previousInterval) || 0);
    const factors = reviews.map((review) => Number(review.factor) || 0);
    const reviewIds = reviews.map((review) => Number(review.reviewId)).filter(Number.isFinite);
    const totalResponseMs = reviews.reduce((sum, review) => sum + Math.max(0, Number(review.answerTimeMs) || 0), 0);
    const lapseCount = reviews.filter((review) => Number(review.reviewType) === 1 && Number(review.ease) === 1).length;
    const matureLapseCount = reviews.filter((review) => (
      Number(review.reviewType) === 1
      && Number(review.ease) === 1
      && Number(review.previousInterval) >= 21
    )).length;
    return {
      cardId,
      display: String(card.display || `Card ${cardId}`).slice(0, 180),
      answer: String(card.answer || "").slice(0, 180),
      fields: card.fields && typeof card.fields === "object" && !Array.isArray(card.fields)
        ? Object.fromEntries(Object.entries(card.fields).slice(0, 30).map(([name, value]) => [
          String(name || "").slice(0, 120),
          String(value || "").slice(0, 500)
        ]))
        : {},
      media: Array.isArray(card.media)
        ? card.media.filter((item) => item?.type && item?.filename).slice(0, 8).map((item) => ({
          type: String(item.type),
          filename: String(item.filename).slice(0, 240)
        }))
        : [],
      deckName: String(card.deckName || "Unknown deck").slice(0, 160),
      modelName: String(card.modelName || "").slice(0, 120),
      tags: Array.isArray(card.tags) ? card.tags.map(String).slice(0, 20) : [],
      retrievability: Number.isFinite(Number(card.retrievability)) ? Number(card.retrievability) : null,
      stability: Number.isFinite(Number(card.stability)) ? Number(card.stability) : null,
      difficulty: Number.isFinite(Number(card.difficulty)) ? Number(card.difficulty) : null,
      lifetimeLapses: Math.max(0, Number(card.lapses) || 0),
      lifetimeReps: Math.max(0, Number(card.reps) || 0),
      ratings,
      responseTimes,
      reviewTypes,
      intervals,
      previousIntervals,
      factors,
      reviewIds,
      attempts: reviews.length,
      totalResponseMs,
      averageResponseMs: reviews.length ? Math.round(totalResponseMs / reviews.length) : 0,
      previousInterval: Number(reviews[0]?.previousInterval) || 0,
      interval: Number(reviews.at(-1)?.interval) || 0,
      firstRating: ratings[0] || 0,
      firstResponseMs: responseTimes[0] || 0,
      firstReviewType: Number(reviews[0]?.reviewType),
      lapseCount,
      matureLapseCount,
      status: lapseCount ? "needs-attention" : classifyAnkiRatings(ratings)
    };
  }).sort((left, right) => {
    const order = { "needs-attention": 0, improving: 1, developing: 2, comfortable: 3 };
    return order[left.status] - order[right.status] || right.attempts - left.attempts;
  });
}

async function captureAnkiSession(session, reason) {
  const endedAt = Date.now();
  let detail = { available: false, reason: "AnkiConnect was not available." };
  if (window.desktop?.ankiConnectSessionReviews && session.origin !== "remote") {
    try {
      detail = await window.desktop.ankiConnectSessionReviews(session.startedAt, endedAt);
    } catch {
      detail = { available: false, reason: "AnkiConnect could not be reached." };
    }
  }

  // Ending the session must not depend on Anki's reply being usable: a reply
  // that cannot be read still saves the session, marked as not tracked.
  let cards = [];
  if (detail?.available) {
    try {
      cards = buildAnkiCardSummaries(detail);
    } catch {
      detail = { available: false, reason: "AnkiConnect sent card details Skoura could not read." };
    }
  }
  const attempts = detail?.available
    ? cards.reduce((sum, card) => sum + card.attempts, 0)
    : Math.max(0, Number(session.reviewedCards) || 0);
  const successfulAttempts = detail?.available
    ? cards.reduce((sum, card) => sum + card.ratings.filter((rating) => rating > 1).length, 0)
    : 0;
  const firstPassCount = detail?.available
    ? cards.filter((card) => Number(card.firstRating || card.ratings?.[0]) > 1).length
    : 0;
  const totalResponseMs = cards.reduce((sum, card) => sum + card.totalResponseMs, 0);

  return {
    id: `anki-session-${session.startedAt}-${Math.random().toString(36).slice(2, 7)}`,
    taskId: session.taskId,
    dateKey: session.dateKey,
    startedAt: session.startedAt,
    endedAt,
    durationSeconds: Math.max(
      0,
      Math.floor(
        Number.isFinite(Number(session.activeElapsedMs))
          ? Number(session.activeElapsedMs) / 1000
          : (endedAt - session.startedAt) / 1000
      )
    ),
    completionReason: reason,
    tracked: Boolean(detail?.available),
    trackingReason: detail?.available ? "" : String(detail?.reason || "AnkiConnect was unavailable."),
    truncated: Boolean(detail?.truncated),
    attempts,
    uniqueCards: cards.length,
    successfulAttempts,
    successRate: attempts && detail?.available ? Math.round(successfulAttempts / attempts * 100) : null,
    firstPassCount,
    firstPassRate: cards.length && detail?.available ? Math.round(firstPassCount / cards.length * 100) : null,
    averageResponseMs: attempts && detail?.available ? Math.round(totalResponseMs / attempts) : null,
    cards
  };
}

function buildAutomaticAnkiSession(capture) {
  const detail = {
    reviews: Array.isArray(capture.reviews) ? capture.reviews : [],
    cards: Array.isArray(capture.cards) ? capture.cards : []
  };
  const cards = buildAnkiCardSummaries(detail);
  const attempts = cards.reduce((sum, card) => sum + card.attempts, 0);
  const successfulAttempts = cards.reduce(
    (sum, card) => sum + card.ratings.filter((rating) => rating > 1).length,
    0
  );
  const firstPassCount = cards.filter((card) => Number(card.firstRating) > 1).length;
  const totalResponseMs = cards.reduce((sum, card) => sum + card.totalResponseMs, 0);
  const startedAt = Number(capture.startedAt) || Number(detail.reviews[0]?.reviewId) || Date.now();
  const endedAt = Number(capture.lastReviewAt) || Number(detail.reviews.at(-1)?.reviewId) || startedAt;

  return {
    id: capture.id,
    origin: "automatic",
    dateKey: localDateKey(new Date(startedAt)),
    startedAt,
    endedAt,
    durationSeconds: Math.max(1, Math.floor((endedAt - startedAt) / 1000)),
    completionReason: "automatic",
    tracked: true,
    trackingReason: "",
    truncated: false,
    attempts,
    uniqueCards: cards.length,
    successfulAttempts,
    successRate: attempts ? Math.round(successfulAttempts / attempts * 100) : null,
    firstPassCount,
    firstPassRate: cards.length ? Math.round(firstPassCount / cards.length * 100) : null,
    averageResponseMs: attempts ? Math.round(totalResponseMs / attempts) : null,
    cards
  };
}

function captureMetadataForReviews(detail, reviews) {
  const ids = new Set(reviews.map((review) => Number(review.cardId)));
  return (detail.cards || []).filter((card) => ids.has(Number(card.cardId)));
}

function upsertAutomaticAnkiCapture(reviews, cards) {
  if (!reviews.length) return;
  const ordered = [...reviews].sort((left, right) => Number(left.reviewId) - Number(right.reviewId));
  let current = ankiCaptureState.current;
  const firstAt = Number(ordered[0].reviewId);
  const continuesCurrent = current
    && firstAt - Number(current.lastReviewAt) <= AUTOMATIC_ANKI_SESSION_GAP_MS
    && localDateKey(new Date(firstAt)) === localDateKey(new Date(Number(current.startedAt)));

  if (!continuesCurrent) {
    current = {
      id: `anki-auto-${firstAt}`,
      startedAt: firstAt,
      lastReviewAt: firstAt,
      reviews: [],
      cards: []
    };
  }
  if (!Array.isArray(current.reviews)) current.reviews = [];
  if (!Array.isArray(current.cards)) current.cards = [];

  const knownReviewIds = new Set((current.reviews || []).map((review) => Number(review.reviewId)));
  ordered.forEach((review) => {
    if (!knownReviewIds.has(Number(review.reviewId))) current.reviews.push(review);
  });
  const metadata = new Map((current.cards || []).map((card) => [Number(card.cardId), card]));
  cards.forEach((card) => metadata.set(Number(card.cardId), card));
  current.cards = [...metadata.values()];
  current.lastReviewAt = Math.max(
    Number(current.lastReviewAt) || 0,
    ...ordered.map((review) => Number(review.reviewId) || 0)
  );
  ankiCaptureState.current = current;

  const saved = buildAutomaticAnkiSession(current);
  ankiStatsStore.upsertSession(saved);
  saveAnkiStats(saved);
  saveAnkiCaptureState();
  renderAnkiStatsIfLoaded();
}

function processAutomaticAnkiReviews(detail, reviews) {
  let group = [];
  const flush = () => {
    if (!group.length) return;
    upsertAutomaticAnkiCapture(group, captureMetadataForReviews(detail, group));
    group = [];
  };
  [...reviews]
    .sort((left, right) => Number(left.reviewId) - Number(right.reviewId))
    .forEach((review) => {
      const previous = group.at(-1);
      if (
        previous
        && (
          Number(review.reviewId) - Number(previous.reviewId) > AUTOMATIC_ANKI_SESSION_GAP_MS
          || localDateKey(new Date(Number(review.reviewId)))
            !== localDateKey(new Date(Number(previous.reviewId)))
        )
      ) {
        flush();
      }
      group.push(review);
    });
  flush();
}

async function pollAutomaticAnkiReviews() {
  const now = Date.now();
  if (
    automaticAnkiPollRunning
    || !ankiEnabled()
    || activeAnkiSession
    || !window.desktop?.ankiConnectSessionReviews
    || now < nextAutomaticAnkiPollAt
  ) return;
  automaticAnkiPollRunning = true;
  const endedAt = now;
  // The very first check reads back to the start of today, so reviews done
  // in Anki before Skoura was first opened still become today's session.
  const startOfToday = new Date(endedAt);
  startOfToday.setHours(0, 0, 0, 0);
  const previousCheck = Math.max(
    endedAt - 31 * 86400000,
    Number(ankiCaptureState.lastCheckedAt) || startOfToday.getTime()
  );
  try {
    const detail = await window.desktop.ankiConnectSessionReviews(previousCheck, endedAt);
    if (!detail?.available) {
      nextAutomaticAnkiPollAt = endedAt + AUTOMATIC_ANKI_RETRY_MS;
      return;
    }
    // A truncated reply is complete only up to completeThrough. The cursor
    // stops there, so the remaining reviews are read on the next poll.
    const completeThrough = detail.truncated
      ? Math.max(previousCheck, Math.min(endedAt, Number(detail.completeThrough) || 0))
      : endedAt;
    const newReviews = (detail.reviews || []).filter((review) => (
      Number(review.reviewId) > previousCheck
      && Number(review.reviewId) <= completeThrough
    ));
    if (newReviews.length) processAutomaticAnkiReviews(detail, newReviews);
    ankiCaptureState.lastCheckedAt = completeThrough;
    const nextDelay = !elements.ankiStatsView.hidden
      ? AUTOMATIC_ANKI_VISIBLE_MS
      : (newReviews.length || completeThrough < endedAt ? AUTOMATIC_ANKI_POLL_MS : AUTOMATIC_ANKI_IDLE_MS);
    nextAutomaticAnkiPollAt = endedAt + nextDelay;
    saveAnkiCaptureState();
  } catch {
    // Anki may be closed. The cursor is deliberately not advanced so reviews
    // completed before the next successful poll can still be captured.
    nextAutomaticAnkiPollAt = endedAt + AUTOMATIC_ANKI_RETRY_MS;
  } finally {
    automaticAnkiPollRunning = false;
  }
}

