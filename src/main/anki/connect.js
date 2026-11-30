"use strict";

const http = require("http");
const path = require("path");
const { countUniqueReviewsInRange, firstGradedReview } = require("./review-count");

// AnkiConnect is an optional third-party Anki add-on that serves a small HTTP
// API from inside Anki. Everything here degrades to "unavailable" so the app
// works identically without it. 127.0.0.1 rather than localhost: the add-on
// listens on IPv4, and "localhost" can resolve to ::1 first.
const ANKI_CONNECT_HOST = "127.0.0.1";
const ANKI_CONNECT_PORT = 8765;
const ANKI_CONNECT_TIMEOUT_MS = 1500;
// The timeout above only fires while the socket is idle. This one bounds the
// whole request, so a reply that keeps trickling in still ends.
const ANKI_CONNECT_DEADLINE_MS = 15000;
const ANKI_CONNECT_MAX_BYTES = 4 * 1024 * 1024;
const ANKI_CONNECT_BATCH_SIZE = 100;
// cardsInfo returns each card's rendered question and answer HTML plus its
// note type's CSS, so a batch from a heavy template is far larger per card.
const ANKI_CONNECT_CARDS_INFO_BATCH_SIZE = 20;
const ANKI_CONNECT_MOD_TIME_BATCH_SIZE = 500;
const ANKI_CONNECT_MAX_SESSION_CARDS = 5000;
const ANKI_CONNECT_TOO_LARGE = "AnkiConnect sent a reply too large to read.";

function chunk(items, size) {
  const batches = [];
  for (let index = 0; index < items.length; index += size) {
    batches.push(items.slice(index, index + size));
  }
  return batches;
}

function plainAnkiText(value) {
  return String(value || "")
    .replace(/\[sound:[^\]]+\]/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/{{c\d+::(.*?)(?:::[^}]*)?}}/gi, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

function cardMediaReferences(card) {
  const fields = card?.fields && typeof card.fields === "object" ? card.fields : {};
  const found = new Map();
  const add = (type, rawFilename) => {
    const filename = String(rawFilename || "").trim().replace(/^["']|["']$/g, "");
    if (
      !filename
      || filename.length > 240
      || filename.includes("/")
      || filename.includes("\\")
      || filename.includes("..")
    ) return;
    const key = `${type}:${filename.toLowerCase()}`;
    if (!found.has(key)) found.set(key, { type, filename });
  };
  Object.values(fields).slice(0, 30).forEach((field) => {
    const html = String(field?.value || "");
    for (const match of html.matchAll(/\[sound:([^\]]+)\]/gi)) add("audio", match[1]);
    for (const match of html.matchAll(/<img[^>]+src\s*=\s*["']([^"']+)["'][^>]*>/gi)) add("image", match[1]);
  });
  return [...found.values()].slice(0, 8);
}

function cardDisplayText(card) {
  const fields = card?.fields && typeof card.fields === "object" ? card.fields : {};
  const entries = Object.entries(fields);
  const preferred = ["word", "expression", "vocabulary", "japanese", "kanji", "front"];
  for (const name of preferred) {
    const match = entries.find(([key]) => key.toLowerCase() === name);
    const text = plainAnkiText(match?.[1]?.value);
    if (text) return text;
  }
  for (const [, field] of entries) {
    const text = plainAnkiText(field?.value);
    if (text) return text;
  }
  return `Card ${card?.cardId || ""}`.trim();
}

function cardAnswerText(card) {
  const fields = card?.fields && typeof card.fields === "object" ? card.fields : {};
  const entries = Object.entries(fields);
  const preferred = ["meaning", "english", "definition", "answer", "back", "reading"];
  for (const name of preferred) {
    const match = entries.find(([key]) => key.toLowerCase() === name);
    const text = plainAnkiText(match?.[1]?.value);
    if (text) return text;
  }
  const prompt = cardDisplayText(card);
  for (const [, field] of entries.slice(1)) {
    const text = plainAnkiText(field?.value);
    if (text && text !== prompt) return text;
  }
  return "";
}

function cardFieldValues(card) {
  const fields = card?.fields && typeof card.fields === "object" ? card.fields : {};
  const result = {};
  Object.entries(fields).slice(0, 30).forEach(([name, field]) => {
    const cleanName = String(name || "").trim().slice(0, 120);
    const cleanValue = plainAnkiText(field?.value).slice(0, 500);
    if (cleanName && cleanValue) result[cleanName] = cleanValue;
  });
  return result;
}

function cardMemoryMetric(card, shortName, longName) {
  const candidates = [
    card?.[longName],
    card?.[`prop:${shortName}`],
    card?.memoryState?.[longName],
    card?.memoryState?.[shortName]
  ];
  const value = candidates.map(Number).find(Number.isFinite);
  return Number.isFinite(value) ? value : null;
}

const ANKI_MEDIA_MIME = Object.freeze({
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".flac": "audio/flac",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp"
});

// Options exist so tests can point the client at a fake AnkiConnect with small
// limits. The app uses the defaults.
function createAnkiConnect(options = {}) {
  const host = options.host || ANKI_CONNECT_HOST;
  const port = options.port || ANKI_CONNECT_PORT;
  const timeoutMs = options.timeoutMs || ANKI_CONNECT_TIMEOUT_MS;
  const deadlineMs = options.deadlineMs || ANKI_CONNECT_DEADLINE_MS;
  const maxBytes = options.maxBytes || ANKI_CONNECT_MAX_BYTES;
  const maxSessionCards = options.maxSessionCards || ANKI_CONNECT_MAX_SESSION_CARDS;
  const now = options.now || Date.now;

  // Always settles exactly once, with { result } or { error }. Callers wait on
  // this from the Today screen and the background capture, so a reply that is
  // too large, cut off or endless has to end the request rather than leave it
  // pending forever.
  function ankiConnectRequest(action, params = {}) {
    return new Promise((resolve) => {
      let settled = false;
      let deadline = null;
      const finish = (reply) => {
        if (settled) return;
        settled = true;
        clearTimeout(deadline);
        resolve(reply);
      };
      const payload = JSON.stringify({ action, version: 6, params });
      const request = http.request(
        {
          host,
          port,
          method: "POST",
          path: "/",
          headers: {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(payload)
          },
          // No connection pooling: Anki restarts, and a pooled socket to a gone
          // AnkiConnect would fail the next poll for no real reason.
          agent: false,
          timeout: timeoutMs
        },
        (response) => {
          const abandon = (message) => {
            finish({ error: message });
            request.destroy();
          };
          if (Number(response.headers["content-length"]) > maxBytes) {
            abandon(ANKI_CONNECT_TOO_LARGE);
            return;
          }
          const chunks = [];
          let received = 0;
          response.on("data", (data) => {
            if (settled) return;
            received += data.length;
            if (received > maxBytes) {
              abandon(ANKI_CONNECT_TOO_LARGE);
              return;
            }
            chunks.push(data);
          });
          response.on("end", () => {
            try {
              const parsed = JSON.parse(Buffer.concat(chunks, received).toString("utf8"));
              if (!parsed || typeof parsed !== "object" || !("result" in parsed)) {
                finish({ error: "Unexpected reply from AnkiConnect." });
                return;
              }
              if (parsed.error) finish({ error: String(parsed.error) });
              else finish({ result: parsed.result });
            } catch {
              finish({ error: "AnkiConnect sent a reply that was not JSON." });
            }
          });
          // A connection dropped mid-reply never emits "end". "close" without a
          // complete body covers both the deprecated "aborted" event and
          // Anki quitting partway through.
          response.on("error", () => finish({ error: "AnkiConnect stopped partway through its reply." }));
          response.on("close", () => {
            if (!response.complete) finish({ error: "AnkiConnect stopped partway through its reply." });
          });
        }
      );
      request.on("timeout", () => {
        finish({ error: "unavailable" });
        request.destroy();
      });
      request.on("error", (error) => {
        finish({ error: error.code === "ECONNREFUSED" ? "unavailable" : error.message });
      });
      deadline = setTimeout(() => {
        finish({ error: "AnkiConnect took too long to answer." });
        request.destroy();
      }, deadlineMs);
      request.end(payload);
    });
  }

  async function ratedCardIds(startedAt, endedAt) {
    const durationDays = Math.ceil(Math.max(0, endedAt - startedAt) / 86400000);
    const lookbackDays = Math.max(1, Math.min(31, durationDays + 1));
    const found = await ankiConnectRequest("findCards", { query: `rated:${lookbackDays}` });
    if (found.error) return { error: found.error };
    if (!Array.isArray(found.result)) return { error: "AnkiConnect returned an unexpected card list." };
    return { cardIds: found.result.map(Number).filter(Number.isFinite) };
  }

  // rated:N works in whole days, so it also returns every card answered
  // earlier today and yesterday. Answering a card always moves its
  // modification time forward, so a card Anki last changed before `since`
  // holds no review after it and its review history need not be read.
  // cardsModTime is a small reply; getReviewsOfCards returns each card's whole
  // history. AnkiConnect builds without cardsModTime keep every card.
  async function cardsChangedSince(cardIds, since) {
    const changed = [];
    for (const cards of chunk(cardIds, ANKI_CONNECT_MOD_TIME_BATCH_SIZE)) {
      const reply = await ankiConnectRequest("cardsModTime", { cards });
      if (!Array.isArray(reply.result) || reply.result.length !== cards.length) {
        return cardIds.map((cardId) => ({ cardId, mod: null }));
      }
      cards.forEach((cardId, index) => {
        // Seconds, compared with millisecond review ids: one second of slack
        // covers the rounding.
        const mod = Number(reply.result[index]?.mod);
        if (!Number.isFinite(mod)) changed.push({ cardId, mod: null });
        else if (mod * 1000 >= since - 1000) changed.push({ cardId, mod });
      });
    }
    return changed;
  }

  // A batch that is still too large is split in half until it fits. A single
  // card that cannot fit keeps its reviews and is shown without its details.
  async function cardDetails(ids) {
    let reply = await ankiConnectRequest("cardsInfo", {
      cards: ids,
      fields: ["prop:r", "prop:s", "prop:d"],
      retrieved_info_mode: "ALL"
    });
    if (reply.error && reply.error !== ANKI_CONNECT_TOO_LARGE) {
      reply = await ankiConnectRequest("cardsInfo", { cards: ids });
    }
    if (reply.error !== ANKI_CONNECT_TOO_LARGE) return reply;
    if (ids.length === 1) return { result: [] };
    const middle = Math.ceil(ids.length / 2);
    const first = await cardDetails(ids.slice(0, middle));
    if (first.error) return first;
    const second = await cardDetails(ids.slice(middle));
    if (second.error) return second;
    return {
      result: [
        ...(Array.isArray(first.result) ? first.result : []),
        ...(Array.isArray(second.result) ? second.result : [])
      ]
    };
  }

  async function ankiSessionReviews(startedAt, endedAt) {
    const found = await ratedCardIds(startedAt, endedAt);
    if (found.error) return { available: false, reason: found.error };
    const changed = await cardsChangedSince(found.cardIds, startedAt);
    const reviews = [];

    for (const cards of chunk(changed.map(({ cardId }) => cardId), ANKI_CONNECT_BATCH_SIZE)) {
      const reply = await ankiConnectRequest("getReviewsOfCards", { cards });
      if (reply.error) return { available: false, reason: reply.error };
      if (!reply.result || typeof reply.result !== "object") continue;

      Object.entries(reply.result).forEach(([cardId, rows]) => {
        if (!Array.isArray(rows)) return;
        rows.forEach((row) => {
          const reviewId = Number(row?.id);
          if (!Number.isFinite(reviewId) || reviewId < startedAt || reviewId > endedAt + 2000) return;
          reviews.push({
            reviewId,
            cardId: Number(cardId),
            ease: Number(row.ease) || 0,
            interval: Number(row.ivl) || 0,
            previousInterval: Number(row.lastIvl) || 0,
            factor: Number(row.factor) || 0,
            answerTimeMs: Math.max(0, Number(row.time) || 0),
            reviewType: Number(row.type) || 0
          });
        });
      });
    }

    reviews.sort((left, right) => left.reviewId - right.reviewId);
    // Card details are the expensive part, so one reply describes at most
    // maxSessionCards cards. The cut falls between reviews in time order and
    // completeThrough says how far the reply is complete, so a large backlog
    // is read over several calls instead of being dropped.
    const reviewedCardIds = new Set();
    let kept = reviews.length;
    for (let index = 0; index < reviews.length; index += 1) {
      const { cardId } = reviews[index];
      if (reviewedCardIds.has(cardId)) continue;
      if (reviewedCardIds.size === maxSessionCards) {
        kept = index;
        break;
      }
      reviewedCardIds.add(cardId);
    }
    const truncated = kept < reviews.length;
    reviews.length = kept;

    const cards = [];
    for (const ids of chunk([...reviewedCardIds], ANKI_CONNECT_CARDS_INFO_BATCH_SIZE)) {
      const reply = await cardDetails(ids);
      if (reply.error) return { available: false, reason: reply.error };
      if (!Array.isArray(reply.result)) continue;
      reply.result.forEach((card) => {
        cards.push({
          cardId: Number(card.cardId),
          noteId: Number(card.note),
          deckName: String(card.deckName || "Unknown deck").slice(0, 160),
          modelName: String(card.modelName || "").slice(0, 120),
          display: cardDisplayText(card),
          answer: cardAnswerText(card),
          fields: cardFieldValues(card),
          media: cardMediaReferences(card),
          interval: Number(card.interval) || 0,
          lapses: Number(card.lapses) || 0,
          reps: Number(card.reps) || 0,
          retrievability: cardMemoryMetric(card, "r", "retrievability"),
          stability: cardMemoryMetric(card, "s", "stability"),
          difficulty: cardMemoryMetric(card, "d", "difficulty"),
          tags: []
        });
      });
    }

    const noteIds = [...new Set(cards.map((card) => card.noteId).filter(Number.isFinite))];
    const noteMetadata = new Map();
    for (const ids of chunk(noteIds, ANKI_CONNECT_BATCH_SIZE)) {
      const reply = await ankiConnectRequest("notesInfo", { notes: ids });
      if (reply.error) break;
      if (!Array.isArray(reply.result)) continue;
      reply.result.forEach((note) => {
        noteMetadata.set(Number(note.noteId), {
          tags: Array.isArray(note.tags)
            ? note.tags.map((tag) => String(tag).slice(0, 80)).slice(0, 20)
            : [],
          modelName: String(note.modelName || "").slice(0, 120)
        });
      });
    }
    cards.forEach((card) => {
      const note = noteMetadata.get(card.noteId);
      if (!note) return;
      card.tags = note.tags;
      if (!card.modelName) card.modelName = note.modelName;
    });

    return {
      available: true,
      truncated,
      ...(truncated ? { completeThrough: reviews.at(-1).reviewId } : {}),
      reviews,
      cards
    };
  }

  async function ankiMediaData(filenameValue) {
    const filename = String(filenameValue || "").trim();
    const extension = path.extname(filename).toLowerCase();
    if (
      !filename
      || filename.length > 240
      || filename.includes("/")
      || filename.includes("\\")
      || filename.includes("..")
      || !ANKI_MEDIA_MIME[extension]
    ) return { available: false, reason: "Unsupported media file." };
    const reply = await ankiConnectRequest("retrieveMediaFile", { filename });
    if (reply.error === ANKI_CONNECT_TOO_LARGE) {
      return { available: false, reason: "Media file is too large to preview safely." };
    }
    if (reply.error) return { available: false, reason: reply.error };
    if (typeof reply.result !== "string" || !reply.result) {
      return { available: false, reason: "Media was not available from Anki." };
    }
    const estimatedBytes = Math.floor(reply.result.length * 0.75);
    if (estimatedBytes > 3 * 1024 * 1024) {
      return { available: false, reason: "Media file is too large to preview safely." };
    }
    return {
      available: true,
      filename,
      type: ANKI_MEDIA_MIME[extension],
      dataUrl: `data:${ANKI_MEDIA_MIME[extension]};base64,${reply.result}`
    };
  }

  // The Today card count polls every few seconds while an Anki task runs, and
  // AnkiConnect answers on Anki's interface thread. Each card's in-session
  // review ids are remembered against its modification time, so a poll only
  // reads the history of cards Anki changed since the previous one.
  let sessionCardCache = { startedAt: null, cards: new Map() };

  // A word is an Anki note. Its first graded learning answer must be in the
  // current session, and an older answer on any sibling card rules it out.
  async function countNewWords(cardIds, startedAt) {
    if (!cardIds.length) return { newWords: 0 };
    const seen = new Set(cardIds);
    const noteCards = [];
    for (const cards of chunk(cardIds, ANKI_CONNECT_BATCH_SIZE)) {
      const reply = await ankiConnectRequest("cardsToNotes", { cards });
      if (reply.error || !Array.isArray(reply.result)) {
        return { error: reply.error || "AnkiConnect could not identify the new words." };
      }
      noteCards.push(...reply.result);
    }
    const siblingsByNote = new Map();
    for (const notes of chunk([...new Set(noteCards)], ANKI_CONNECT_BATCH_SIZE)) {
      const reply = await ankiConnectRequest("notesInfo", { notes });
      if (reply.error || !Array.isArray(reply.result)) {
        return { error: reply.error || "AnkiConnect could not read the new words." };
      }
      for (const note of reply.result) {
        const cards = Array.isArray(note.cards) ? note.cards.map(Number) : [];
        if (cards.some((card) => seen.has(card))) {
          siblingsByNote.set(note.noteId, cards.filter((card) => !seen.has(card)));
        }
      }
    }
    const earlierCards = new Set();
    for (const cards of chunk([...new Set([...siblingsByNote.values()].flat())], ANKI_CONNECT_BATCH_SIZE)) {
      const reply = await ankiConnectRequest("getReviewsOfCards", { cards });
      if (reply.error || !reply.result || typeof reply.result !== "object") {
        return { error: reply.error || "AnkiConnect could not read the word’s review history." };
      }
      for (const card of cards) {
        const first = firstGradedReview(reply.result[card]);
        if (first && first.id < startedAt) earlierCards.add(card);
      }
    }
    const newWords = [...siblingsByNote.values()].filter((cards) => !cards.some((card) => earlierCards.has(card))).length;
    return { newWords };
  }

  async function ankiUniqueCardsReviewed(startedAt, endedAt, { newWords = false } = {}) {
    const found = await ratedCardIds(startedAt, endedAt);
    if (found.error) return { available: false, reason: found.error };
    if (sessionCardCache.startedAt !== startedAt) {
      sessionCardCache = { startedAt, cards: new Map() };
    }
    const sessionCache = sessionCardCache;
    const cache = sessionCache.cards;
    const changed = await cardsChangedSince(found.cardIds, startedAt);
    const modByCard = new Map(changed
      .filter(({ cardId, mod }) => {
        const known = cache.get(cardId);
        return !known || !known.settled || known.mod !== mod;
      })
      .map(({ cardId, mod }) => [cardId, mod]));

    for (const cards of chunk([...modByCard.keys()], ANKI_CONNECT_BATCH_SIZE)) {
      const readAt = now();
      const reply = await ankiConnectRequest("getReviewsOfCards", { cards });
      if (reply.error) return { available: false, reason: reply.error };
      if (!reply.result || typeof reply.result !== "object") continue;
      Object.entries(reply.result).forEach(([cardId, rows]) => {
        const mod = modByCard.get(Number(cardId));
        cache.set(Number(cardId), {
          mod,
          // A second review within the same clock second as this read would
          // leave the modification time unchanged, so the cached rows are
          // trusted only once that second has passed.
          settled: Number.isFinite(mod) && readAt >= (mod + 2) * 1000,
          first: firstGradedReview(rows),
          rows: Array.isArray(rows)
            ? rows.filter((row) => Number(row?.id) >= startedAt).map((row) => ({ id: Number(row.id) }))
            : []
        });
      });
    }

    const reviewsByCard = {};
    changed.forEach(({ cardId }) => {
      const known = cache.get(cardId);
      if (known) reviewsByCard[cardId] = known.rows;
    });
    const counted = countUniqueReviewsInRange(reviewsByCard, startedAt, endedAt);
    const report = { available: true, ...counted };
    if (!newWords) return report;

    const candidates = counted.cardIds.filter((id) => {
      const first = cache.get(id)?.first;
      return first?.type === 0 && first.id >= startedAt && first.id <= endedAt + 2000;
    }).sort((a, b) => a - b);
    const key = candidates.join(",");
    if (sessionCache.newWords?.key !== key) {
      const result = await countNewWords(candidates, startedAt);
      if (result.error) return { available: false, reason: result.error };
      sessionCache.newWords = { key, count: result.newWords };
    }
    return {
      ...report,
      newWords: sessionCache.newWords.count
    };
  }

  return { ankiConnectRequest, ankiSessionReviews, ankiUniqueCardsReviewed, ankiMediaData };
}

module.exports = { createAnkiConnect, cardMediaReferences, ANKI_CONNECT_TOO_LARGE };
