(function initAnkiSessionReview(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AnkiSessionReview = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // What one Anki session says about the learner, for the session page in
  // Anki Stats: the cards they struggled with and why, the cards that came
  // easily, and a few plain suggestions for next time. Reads the card
  // summaries anki-capture.js saves (ratings, answer times, lapses, tags).

  const SLOW_MS = 10000;       // a first answer this slow is worth another look
  const QUICK_MS = 4000;       // a Good answer this quick counts as easy
  const LEECH_LAPSES = 4;      // forgotten this often over the card's life
  const MATURE_DAYS = 21;      // Anki calls a card with a 21-day interval mature
  const RECENT_SESSIONS = 7;   // sessions the recall comparison averages over
  const COMPARE_POINTS = 5;    // a change smaller than this is "about the same"
  // Tags that say nothing about the topic of a card.
  const IGNORED_TAGS = new Set(["leech", "marked", "duplicate", "skoura"]);

  const ratingsOf = (card) => (Array.isArray(card?.ratings) ? card.ratings : [])
    .map(Number).filter((rating) => rating >= 1 && rating <= 4);
  const firstRatingOf = (card) => Number(card?.firstRating) || ratingsOf(card)[0] || 0;
  const firstTimeOf = (card) => {
    const times = Array.isArray(card?.responseTimes) ? card.responseTimes : [];
    return Math.max(0, Number(card?.firstResponseMs) || Number(times[0]) || 0);
  };

  function seconds(ms) {
    const value = Math.max(0, Number(ms) || 0) / 1000;
    return value < 10 ? `${value.toFixed(1)}s` : `${Math.round(value)}s`;
  }

  function median(values) {
    const sorted = values.filter((value) => value > 0).sort((a, b) => a - b);
    if (!sorted.length) return 0;
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function plural(count, one, many = `${one}s`) {
    return `${count.toLocaleString("en-GB")} ${count === 1 ? one : many}`;
  }

  // Why a card was hard this session, strongest reason first.
  function struggleReasons(card, slowMs) {
    const ratings = ratingsOf(card);
    const again = ratings.filter((rating) => rating === 1).length;
    const hard = ratings.filter((rating) => rating === 2).length;
    const first = firstRatingOf(card);
    const reasons = [];
    let score = 0;
    if (again >= 2) { reasons.push(`Forgot it ${again} times`); score += again * 3; }
    else if (again === 1) { reasons.push("Forgot it"); score += 3; }
    if (!again && (first === 2 || hard >= 2)) { reasons.push(hard >= 2 ? `Pressed Hard ${hard} times` : "Hard to recall"); score += 1 + hard; }
    if (Number(card?.matureLapseCount) > 0
      || (again && Number(card?.previousInterval) >= MATURE_DAYS)) {
      reasons.push("Forgot a card you knew well");
      score += 2;
    }
    const lifetime = Number(card?.lifetimeLapses) || 0;
    if (lifetime >= LEECH_LAPSES) { reasons.push(`Forgotten ${lifetime} times in all`); score += 2; }
    const time = firstTimeOf(card);
    if (time >= slowMs && first >= 3 && !again) { reasons.push(`Took ${seconds(time)} to recall`); score += 1; }
    return { reasons, score };
  }

  function review(session, { recentSessions = [] } = {}) {
    const cards = Array.isArray(session?.cards) ? session.cards.filter((card) => ratingsOf(card).length) : [];
    const firstAnswers = { again: 0, hard: 0, good: 0, easy: 0 };
    cards.forEach((card) => {
      const key = [null, "again", "hard", "good", "easy"][firstRatingOf(card)];
      if (key) firstAnswers[key] += 1;
    });
    const typical = median(cards.map(firstTimeOf));
    const slowMs = Math.max(SLOW_MS, typical * 2);

    const struggled = [];
    const easy = [];
    cards.forEach((card) => {
      const { reasons, score } = struggleReasons(card, slowMs);
      if (reasons.length) {
        struggled.push({ card, reasons, score, ratings: ratingsOf(card), firstMs: firstTimeOf(card) });
        return;
      }
      const ratings = ratingsOf(card);
      const time = firstTimeOf(card);
      if (ratings.length === 1 && ratings[0] === 4) {
        easy.push({ card, reason: "Marked Easy on the first try", ratings, firstMs: time, order: 0 });
      } else if (ratings.length === 1 && ratings[0] === 3 && time > 0
        && time <= Math.min(QUICK_MS, Math.max(1500, typical * 0.6))) {
        easy.push({ card, reason: `Recalled in ${seconds(time)}`, ratings, firstMs: time, order: 1 });
      }
    });
    struggled.sort((a, b) => b.score - a.score || b.firstMs - a.firstMs);
    easy.sort((a, b) => a.order - b.order || a.firstMs - b.firstMs);

    const recall = cards.length
      ? Math.round((cards.length - firstAnswers.again) / cards.length * 100)
      : null;
    return {
      cards: cards.length,
      firstAnswers,
      recall,
      typicalMs: typical,
      struggled,
      easy,
      tips: tipsFor({ session, cards, struggled, recall, slowMs, recentSessions })
    };
  }

  function recentAverage(session, recentSessions) {
    const startedAt = Number(session?.startedAt) || 0;
    const earlier = recentSessions
      .filter((other) => other && other.id !== session?.id && other.tracked !== false
        && Number(other.startedAt) < startedAt && Number.isFinite(Number(other.firstPassRate))
        && Number(other.uniqueCards) > 0)
      .sort((a, b) => Number(b.startedAt) - Number(a.startedAt))
      .slice(0, RECENT_SESSIONS);
    if (earlier.length < 2) return null;
    return Math.round(earlier.reduce((sum, other) => sum + Number(other.firstPassRate), 0) / earlier.length);
  }

  // A tag shared by a good share of the struggled cards points at a topic.
  function sharedTag(struggled) {
    if (struggled.length < 2) return null;
    const counts = new Map();
    struggled.forEach(({ card }) => {
      new Set((Array.isArray(card.tags) ? card.tags : [])
        .map((tag) => String(tag).trim()).filter((tag) => tag && !IGNORED_TAGS.has(tag.toLowerCase())))
        .forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1));
    });
    const [tag, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] || [];
    return tag && count >= 2 && count >= struggled.length / 3 ? { tag, count } : null;
  }

  function tipsFor({ session, cards, struggled, recall, slowMs, recentSessions }) {
    if (!cards.length) return [];
    const tips = [];
    const average = recentAverage(session, recentSessions);
    if (Number.isFinite(recall) && Number.isFinite(average)) {
      const change = recall - average;
      tips.push(change >= COMPARE_POINTS
        ? `You recalled ${recall}% first time, up from your recent average of ${average}%. Keep this pace.`
        : change <= -COMPARE_POINTS
          ? `You recalled ${recall}% first time, below your recent average of ${average}%. A shorter session, or fewer new cards a day, can bring it back up.`
          : `You recalled ${recall}% first time, about the same as your recent average of ${average}%.`);
    } else if (Number.isFinite(recall) && recall < 80) {
      tips.push(`You recalled ${recall}% first time. Below 80% often means too many new cards at once, so try adding fewer each day.`);
    }

    const forgotten = struggled.filter(({ card }) => ratingsOf(card).includes(1));
    if (!struggled.length) {
      tips.push("Nothing gave you trouble this time. Every card came back on the first try.");
    } else {
      tips.push(`Read over the ${plural(struggled.length, "card")} you struggled with before your next session, and say each answer out loud before you turn it over.`);
    }
    const topic = sharedTag(struggled);
    if (topic) {
      tips.push(`${topic.count} of the cards you struggled with are tagged “${topic.tag}”. That topic could use some extra practice.`);
    }
    const leech = struggled.find(({ card }) => Number(card.lifetimeLapses) >= LEECH_LAPSES);
    if (leech) {
      tips.push(`“${leech.card.display}” keeps slipping away (forgotten ${Number(leech.card.lifetimeLapses)} times). A memory hook or a clearer card can help it stick.`);
    }
    const slow = struggled.filter(({ reasons }) => reasons.some((reason) => reason.startsWith("Took ")));
    if (slow.length >= 2) {
      tips.push(`${plural(slow.length, "card")} took you more than ${seconds(slowMs)} to recall. They’re not secure yet, so they may come back sooner.`);
    }
    if (forgotten.length && !leech && !topic && forgotten.length === struggled.length && forgotten.length <= 3) {
      tips.push("Anki will show the cards you forgot again soon, so don’t worry about catching up.");
    }
    return tips.slice(0, 4);
  }

  return { review, seconds, firstRatingOf, ratingsOf };
});
