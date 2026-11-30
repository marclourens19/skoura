"use strict";

const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const { localDateKey } = require("../../shared/anki-analysis");
const { formatSessionTitle, dayPartOf } = require("../../shared/anki-stats-store");

const SCHEMA_VERSION = 1;
const SESSION_SEQUENCE_PREFIX = "session-sequence:";

function json(value, fallback) {
  try {
    const parsed = JSON.parse(String(value));
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function jsonText(value, fallback) {
  return JSON.stringify(value ?? fallback);
}

function finite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function optionalFinite(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function bool(value) {
  return value ? 1 : 0;
}

class AnkiDatabase {
  constructor(filename) {
    this.filename = path.resolve(filename);
    fs.mkdirSync(path.dirname(this.filename), { recursive: true });
    this.db = new DatabaseSync(this.filename);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL;");
    this.createSchema();
  }

  createSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS metadata (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        task_id TEXT,
        origin TEXT,
        title TEXT NOT NULL,
        date_key TEXT,
        started_at INTEGER NOT NULL,
        ended_at INTEGER,
        duration_seconds INTEGER NOT NULL DEFAULT 0,
        completion_reason TEXT,
        tracked INTEGER NOT NULL DEFAULT 0,
        tracking_reason TEXT,
        truncated INTEGER NOT NULL DEFAULT 0,
        attempts INTEGER NOT NULL DEFAULT 0,
        unique_cards INTEGER NOT NULL DEFAULT 0,
        successful_attempts INTEGER NOT NULL DEFAULT 0,
        success_rate REAL,
        first_pass_count INTEGER NOT NULL DEFAULT 0,
        first_pass_rate REAL,
        average_response_ms REAL
      );
      CREATE TABLE IF NOT EXISTS cards (
        card_id INTEGER PRIMARY KEY,
        display TEXT NOT NULL,
        answer TEXT,
        fields_json TEXT NOT NULL DEFAULT '{}',
        media_json TEXT NOT NULL DEFAULT '[]',
        deck_name TEXT NOT NULL,
        model_name TEXT,
        retrievability REAL,
        stability REAL,
        difficulty REAL,
        lifetime_lapses INTEGER NOT NULL DEFAULT 0,
        lifetime_reps INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS card_tags (
        card_id INTEGER NOT NULL REFERENCES cards(card_id) ON DELETE CASCADE,
        tag TEXT NOT NULL,
        PRIMARY KEY (card_id, tag)
      );
      CREATE TABLE IF NOT EXISTS session_cards (
        session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        card_id INTEGER NOT NULL REFERENCES cards(card_id),
        position INTEGER NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        total_response_ms INTEGER NOT NULL DEFAULT 0,
        average_response_ms INTEGER NOT NULL DEFAULT 0,
        previous_interval INTEGER NOT NULL DEFAULT 0,
        interval INTEGER NOT NULL DEFAULT 0,
        first_rating INTEGER NOT NULL DEFAULT 0,
        first_response_ms INTEGER NOT NULL DEFAULT 0,
        first_review_type INTEGER,
        lapse_count INTEGER NOT NULL DEFAULT 0,
        mature_lapse_count INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'developing',
        PRIMARY KEY (session_id, card_id)
      );
      CREATE TABLE IF NOT EXISTS reviews (
        session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        card_id INTEGER NOT NULL REFERENCES cards(card_id),
        sequence INTEGER NOT NULL,
        review_id INTEGER,
        review_at INTEGER NOT NULL,
        ease INTEGER NOT NULL DEFAULT 0,
        answer_time_ms INTEGER NOT NULL DEFAULT 0,
        review_type INTEGER,
        interval INTEGER NOT NULL DEFAULT 0,
        previous_interval INTEGER NOT NULL DEFAULT 0,
        factor INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (session_id, card_id, sequence)
      );
      CREATE TABLE IF NOT EXISTS weakness_state (
        card_id INTEGER PRIMARY KEY REFERENCES cards(card_id) ON DELETE CASCADE,
        data_version INTEGER NOT NULL,
        classification TEXT NOT NULL,
        weakness_score REAL NOT NULL,
        evidence_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS summary_cache (
        cache_key TEXT PRIMARY KEY,
        data_version INTEGER NOT NULL,
        value_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON sessions(started_at DESC);
      CREATE INDEX IF NOT EXISTS idx_reviews_review_at ON reviews(review_at DESC);
      CREATE INDEX IF NOT EXISTS idx_reviews_card_id ON reviews(card_id, review_at DESC);
      CREATE INDEX IF NOT EXISTS idx_reviews_session_id ON reviews(session_id, sequence);
      CREATE INDEX IF NOT EXISTS idx_cards_deck_name ON cards(deck_name COLLATE NOCASE);
      CREATE INDEX IF NOT EXISTS idx_card_tags_tag ON card_tags(tag COLLATE NOCASE, card_id);
      CREATE INDEX IF NOT EXISTS idx_weakness_score ON weakness_state(weakness_score DESC);
    `);
    this.db.prepare("INSERT OR IGNORE INTO metadata(key, value) VALUES ('schema_version', ?)")
      .run(String(SCHEMA_VERSION));
    this.db.prepare("INSERT OR IGNORE INTO metadata(key, value) VALUES ('data_version', '0')").run();
  }

  transaction(work) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = work();
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  dataVersion() {
    return Math.max(0, Number(this.db.prepare("SELECT value FROM metadata WHERE key = 'data_version'").get()?.value) || 0);
  }

  bumpDataVersion() {
    const version = this.dataVersion() + 1;
    this.db.prepare("UPDATE metadata SET value = ? WHERE key = 'data_version'").run(String(version));
    this.db.prepare("DELETE FROM summary_cache").run();
    return version;
  }

  sessionCount() {
    return Number(this.db.prepare("SELECT COUNT(*) AS count FROM sessions").get().count) || 0;
  }

  // "Evening review", then "Evening review 2" for a second one that evening.
  // The count is kept per day and part of the day, so a deleted session's
  // number is not given out again.
  nextSessionTitle(startedAt) {
    const dateKey = localDateKey(new Date(Number(startedAt)));
    const key = `${SESSION_SEQUENCE_PREFIX}${dateKey}:${dayPartOf(startedAt).id}`;
    const { value } = this.db.prepare(`
      INSERT INTO metadata(key, value) VALUES (?, '1')
      ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1
      RETURNING value
    `).get(key);
    return formatSessionTitle(startedAt, Number(value));
  }

  upsertSessionRecord(session, nameNewSession = false) {
    if (!session || typeof session !== "object" || !Number.isFinite(Number(session.startedAt))) return null;
    const id = String(session.id || `anki-session-${Number(session.startedAt)}`);
    const title = nameNewSession
      ? this.db.prepare("SELECT title FROM sessions WHERE id = ?").get(id)?.title ?? this.nextSessionTitle(session.startedAt)
      : String(session.title || "Anki review").slice(0, 180);
    this.db.prepare(`
      INSERT INTO sessions (
        id, task_id, origin, title, date_key, started_at, ended_at, duration_seconds,
        completion_reason, tracked, tracking_reason, truncated, attempts, unique_cards,
        successful_attempts, success_rate, first_pass_count, first_pass_rate, average_response_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        task_id=excluded.task_id, origin=excluded.origin, title=excluded.title,
        date_key=excluded.date_key, started_at=excluded.started_at, ended_at=excluded.ended_at,
        duration_seconds=excluded.duration_seconds, completion_reason=excluded.completion_reason,
        tracked=excluded.tracked, tracking_reason=excluded.tracking_reason,
        truncated=excluded.truncated, attempts=excluded.attempts,
        unique_cards=excluded.unique_cards, successful_attempts=excluded.successful_attempts,
        success_rate=excluded.success_rate, first_pass_count=excluded.first_pass_count,
        first_pass_rate=excluded.first_pass_rate, average_response_ms=excluded.average_response_ms
    `).run(
      id,
      session.taskId ? String(session.taskId) : null,
      session.origin ? String(session.origin) : null,
      title,
      session.dateKey ? String(session.dateKey) : null,
      finite(session.startedAt),
      optionalFinite(session.endedAt),
      Math.max(0, Math.floor(finite(session.durationSeconds))),
      session.completionReason ? String(session.completionReason) : null,
      bool(session.tracked),
      session.trackingReason ? String(session.trackingReason).slice(0, 500) : null,
      bool(session.truncated),
      Math.max(0, Math.floor(finite(session.attempts))),
      Math.max(0, Math.floor(finite(session.uniqueCards))),
      Math.max(0, Math.floor(finite(session.successfulAttempts))),
      optionalFinite(session.successRate),
      Math.max(0, Math.floor(finite(session.firstPassCount))),
      optionalFinite(session.firstPassRate),
      optionalFinite(session.averageResponseMs)
    );

    this.db.prepare("DELETE FROM reviews WHERE session_id = ?").run(id);
    this.db.prepare("DELETE FROM session_cards WHERE session_id = ?").run(id);
    const cardRows = Array.isArray(session.cards) ? session.cards : [];
    cardRows.forEach((card, position) => this.upsertCardRecord(id, card, position, session));
    return { id, title };
  }

  upsertCardRecord(sessionId, card, position, session) {
    const cardId = Number(card?.cardId);
    if (!Number.isSafeInteger(cardId)) return;
    const now = Math.max(finite(session?.endedAt), finite(session?.startedAt), Date.now());
    this.db.prepare(`
      INSERT INTO cards (
        card_id, display, answer, fields_json, media_json, deck_name, model_name,
        retrievability, stability, difficulty, lifetime_lapses, lifetime_reps, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(card_id) DO UPDATE SET
        display=excluded.display, answer=excluded.answer, fields_json=excluded.fields_json,
        media_json=excluded.media_json, deck_name=excluded.deck_name,
        model_name=excluded.model_name, retrievability=excluded.retrievability,
        stability=excluded.stability, difficulty=excluded.difficulty,
        lifetime_lapses=MAX(cards.lifetime_lapses, excluded.lifetime_lapses),
        lifetime_reps=MAX(cards.lifetime_reps, excluded.lifetime_reps), updated_at=excluded.updated_at
    `).run(
      cardId,
      String(card.display || `Card ${cardId}`).slice(0, 180),
      String(card.answer || "").slice(0, 180),
      jsonText(card.fields && typeof card.fields === "object" ? card.fields : {}, {}),
      jsonText(Array.isArray(card.media) ? card.media.slice(0, 8) : [], []),
      String(card.deckName || "Unknown deck").slice(0, 160),
      String(card.modelName || "").slice(0, 120),
      optionalFinite(card.retrievability),
      optionalFinite(card.stability),
      optionalFinite(card.difficulty),
      Math.max(0, Math.floor(finite(card.lifetimeLapses))),
      Math.max(0, Math.floor(finite(card.lifetimeReps))),
      now
    );

    this.db.prepare("DELETE FROM card_tags WHERE card_id = ?").run(cardId);
    const insertTag = this.db.prepare("INSERT OR IGNORE INTO card_tags(card_id, tag) VALUES (?, ?)");
    [...new Set((Array.isArray(card.tags) ? card.tags : []).map(String).filter(Boolean).slice(0, 100))]
      .forEach((tag) => insertTag.run(cardId, tag.slice(0, 180)));

    this.db.prepare(`
      INSERT INTO session_cards (
        session_id, card_id, position, attempts, total_response_ms, average_response_ms,
        previous_interval, interval, first_rating, first_response_ms, first_review_type,
        lapse_count, mature_lapse_count, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      sessionId, cardId, position,
      Math.max(0, Math.floor(finite(card.attempts))),
      Math.max(0, Math.floor(finite(card.totalResponseMs))),
      Math.max(0, Math.floor(finite(card.averageResponseMs))),
      Math.floor(finite(card.previousInterval)),
      Math.floor(finite(card.interval)),
      Math.floor(finite(card.firstRating)),
      Math.max(0, Math.floor(finite(card.firstResponseMs))),
      optionalFinite(card.firstReviewType),
      Math.max(0, Math.floor(finite(card.lapseCount))),
      Math.max(0, Math.floor(finite(card.matureLapseCount))),
      String(card.status || "developing")
    );

    const arrays = {
      ratings: Array.isArray(card.ratings) ? card.ratings : [],
      responseTimes: Array.isArray(card.responseTimes) ? card.responseTimes : [],
      reviewTypes: Array.isArray(card.reviewTypes) ? card.reviewTypes : [],
      intervals: Array.isArray(card.intervals) ? card.intervals : [],
      previousIntervals: Array.isArray(card.previousIntervals) ? card.previousIntervals : [],
      factors: Array.isArray(card.factors) ? card.factors : [],
      reviewIds: Array.isArray(card.reviewIds) ? card.reviewIds : []
    };
    const reviewCount = Math.max(card.attempts || 0, ...Object.values(arrays).map((items) => items.length));
    const insertReview = this.db.prepare(`
      INSERT INTO reviews (
        session_id, card_id, sequence, review_id, review_at, ease, answer_time_ms,
        review_type, interval, previous_interval, factor
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (let sequence = 0; sequence < reviewCount; sequence += 1) {
      const reviewId = optionalFinite(arrays.reviewIds[sequence]);
      insertReview.run(
        sessionId, cardId, sequence, reviewId,
        reviewId || Math.max(0, finite(session?.startedAt) + sequence),
        Math.floor(finite(arrays.ratings[sequence])),
        Math.max(0, Math.floor(finite(arrays.responseTimes[sequence]))),
        optionalFinite(arrays.reviewTypes[sequence]),
        Math.floor(finite(arrays.intervals[sequence])),
        Math.floor(finite(arrays.previousIntervals[sequence])),
        Math.floor(finite(arrays.factors[sequence]))
      );
    }
  }

  upsertSession(session, nameNewSession = false) {
    const saved = this.transaction(() => {
      const record = this.upsertSessionRecord(session, nameNewSession);
      if (record) this.bumpDataVersion();
      return record;
    });
    return { ok: Boolean(saved), session: saved, sessions: this.sessionCount(), dataVersion: this.dataVersion() };
  }

  replaceHistory(value) {
    const sessions = Array.isArray(value?.sessions) ? value.sessions : [];
    this.transaction(() => {
      this.db.exec("DELETE FROM reviews; DELETE FROM session_cards; DELETE FROM weakness_state; DELETE FROM card_tags; DELETE FROM cards; DELETE FROM sessions; DELETE FROM summary_cache;");
      sessions.forEach((session) => this.upsertSessionRecord(session));
      this.db.prepare("DELETE FROM metadata WHERE key GLOB ?").run(SESSION_SEQUENCE_PREFIX + "*");
      const setSequence = this.db.prepare("INSERT INTO metadata(key, value) VALUES (?, ?)");
      for (const [dateKey, sequence] of Object.entries(value?.sessionSequences || {})) {
        // A day ("2026-11-20", older backups) or a day and part of it ("2026-11-20:evening").
        if (/^\d{4}-\d{2}-\d{2}(:(late|morning|afternoon|evening))?$/.test(dateKey)
          && Number.isSafeInteger(sequence) && sequence > 0) {
          setSequence.run(SESSION_SEQUENCE_PREFIX + dateKey, String(sequence));
        }
      }
      this.bumpDataVersion();
    });
    return { ok: true, sessions: this.sessionCount(), dataVersion: this.dataVersion() };
  }

  renameSession(id, title) {
    const clean = String(title || "").trim().replace(/\s+/g, " ").slice(0, 80);
    if (!clean) return { ok: false, error: "A session title is required." };
    const result = this.transaction(() => {
      const changed = this.db.prepare("UPDATE sessions SET title = ? WHERE id = ?").run(clean, String(id)).changes;
      if (changed) this.bumpDataVersion();
      return changed;
    });
    return { ok: Boolean(result), dataVersion: this.dataVersion() };
  }

  deleteSession(id) {
    const result = this.transaction(() => {
      const changed = this.db.prepare("DELETE FROM sessions WHERE id = ?").run(String(id)).changes;
      if (changed) {
        this.db.prepare("DELETE FROM cards WHERE card_id NOT IN (SELECT DISTINCT card_id FROM session_cards)").run();
        this.bumpDataVersion();
      }
      return changed;
    });
    return { ok: Boolean(result), sessions: this.sessionCount(), dataVersion: this.dataVersion() };
  }

  listSessions({ limit = 200, offset = 0 } = {}) {
    const safeLimit = Math.max(1, Math.min(1000, Math.floor(finite(limit, 200))));
    const safeOffset = Math.max(0, Math.floor(finite(offset)));
    const sessions = this.db.prepare(`
      SELECT id, task_id, origin, title, date_key, started_at, ended_at,
             duration_seconds, completion_reason, tracked, tracking_reason,
             truncated, attempts, unique_cards, successful_attempts, success_rate,
             first_pass_count, first_pass_rate, average_response_ms
      FROM sessions ORDER BY started_at DESC LIMIT ? OFFSET ?
    `).all(safeLimit, safeOffset).map((row) => this.sessionFromRow(row));
    return {
      exists: true,
      sessions,
      total: this.sessionCount(),
      dataVersion: this.dataVersion(),
      hasMore: safeOffset + sessions.length < this.sessionCount()
    };
  }

  sessionFromRow(row) {
    return {
      id: row.id,
      taskId: row.task_id || undefined,
      origin: row.origin || undefined,
      title: row.title,
      dateKey: row.date_key || undefined,
      startedAt: Number(row.started_at),
      endedAt: optionalFinite(row.ended_at),
      durationSeconds: Number(row.duration_seconds) || 0,
      completionReason: row.completion_reason || undefined,
      tracked: Boolean(row.tracked),
      trackingReason: row.tracking_reason || "",
      truncated: Boolean(row.truncated),
      attempts: Number(row.attempts) || 0,
      uniqueCards: Number(row.unique_cards) || 0,
      successfulAttempts: Number(row.successful_attempts) || 0,
      successRate: optionalFinite(row.success_rate),
      firstPassCount: Number(row.first_pass_count) || 0,
      firstPassRate: optionalFinite(row.first_pass_rate),
      averageResponseMs: optionalFinite(row.average_response_ms)
    };
  }

  getSession(id) {
    const row = this.db.prepare("SELECT * FROM sessions WHERE id = ?").get(String(id));
    if (!row) return null;
    const session = this.sessionFromRow(row);
    const cardRows = this.db.prepare(`
      SELECT sc.*, c.display, c.answer, c.fields_json, c.media_json, c.deck_name,
             c.model_name, c.retrievability, c.stability, c.difficulty,
             c.lifetime_lapses, c.lifetime_reps
      FROM session_cards sc JOIN cards c ON c.card_id = sc.card_id
      WHERE sc.session_id = ? ORDER BY sc.position
    `).all(String(id));
    const reviewRows = this.db.prepare(`
      SELECT * FROM reviews WHERE session_id = ? ORDER BY card_id, sequence
    `).all(String(id));
    const reviewsByCard = new Map();
    reviewRows.forEach((review) => {
      const key = Number(review.card_id);
      if (!reviewsByCard.has(key)) reviewsByCard.set(key, []);
      reviewsByCard.get(key).push(review);
    });
    const tagsForCard = this.db.prepare("SELECT tag FROM card_tags WHERE card_id = ? ORDER BY tag");
    session.cards = cardRows.map((card) => {
      const reviews = reviewsByCard.get(Number(card.card_id)) || [];
      return {
        cardId: Number(card.card_id),
        display: card.display,
        answer: card.answer || "",
        fields: json(card.fields_json, {}),
        media: json(card.media_json, []),
        deckName: card.deck_name,
        modelName: card.model_name || "",
        tags: tagsForCard.all(Number(card.card_id)).map((item) => item.tag),
        retrievability: optionalFinite(card.retrievability),
        stability: optionalFinite(card.stability),
        difficulty: optionalFinite(card.difficulty),
        lifetimeLapses: Number(card.lifetime_lapses) || 0,
        lifetimeReps: Number(card.lifetime_reps) || 0,
        ratings: reviews.map((review) => Number(review.ease) || 0),
        responseTimes: reviews.map((review) => Number(review.answer_time_ms) || 0),
        reviewTypes: reviews.map((review) => optionalFinite(review.review_type)),
        intervals: reviews.map((review) => Number(review.interval) || 0),
        previousIntervals: reviews.map((review) => Number(review.previous_interval) || 0),
        factors: reviews.map((review) => Number(review.factor) || 0),
        reviewIds: reviews.map((review) => optionalFinite(review.review_id)).filter(Number.isFinite),
        attempts: Number(card.attempts) || reviews.length,
        totalResponseMs: Number(card.total_response_ms) || 0,
        averageResponseMs: Number(card.average_response_ms) || 0,
        previousInterval: Number(card.previous_interval) || 0,
        interval: Number(card.interval) || 0,
        firstRating: Number(card.first_rating) || 0,
        firstResponseMs: Number(card.first_response_ms) || 0,
        firstReviewType: optionalFinite(card.first_review_type),
        lapseCount: Number(card.lapse_count) || 0,
        matureLapseCount: Number(card.mature_lapse_count) || 0,
        status: card.status || "developing"
      };
    });
    return session;
  }

  exportHistory() {
    const ids = this.db.prepare("SELECT id FROM sessions ORDER BY started_at DESC").all();
    const sequences = this.db.prepare("SELECT key, value FROM metadata WHERE key GLOB ?")
      .all(SESSION_SEQUENCE_PREFIX + "*");
    return {
      sessions: ids.map(({ id }) => this.getSession(id)),
      sessionSequences: Object.fromEntries(sequences.map(({ key, value }) =>
        [key.slice(SESSION_SEQUENCE_PREFIX.length), Number(value)]))
    };
  }

  migrateLegacyJson(filename) {
    if (this.sessionCount() || !filename || !fs.existsSync(filename)) return { migrated: false };
    try {
      const parsed = json(fs.readFileSync(filename, "utf8"), null);
      const history = parsed?.data && Array.isArray(parsed.data.sessions)
        ? parsed.data
        : parsed;
      if (!history || !Array.isArray(history.sessions)) return { migrated: false, error: "Legacy Anki history is invalid." };
      const result = this.replaceHistory(history);
      const backup = `${filename}.migrated-backup`;
      if (!fs.existsSync(backup)) fs.renameSync(filename, backup);
      return { migrated: true, sessions: result.sessions, backup };
    } catch (error) {
      return { migrated: false, error: error.message };
    }
  }

  getCachedSummary(cacheKey, dataVersion = this.dataVersion()) {
    const row = this.db.prepare("SELECT value_json FROM summary_cache WHERE cache_key = ? AND data_version = ?")
      .get(String(cacheKey), Number(dataVersion));
    return row ? json(row.value_json, null) : null;
  }

  setCachedSummary(cacheKey, dataVersion, value) {
    this.db.prepare(`
      INSERT INTO summary_cache(cache_key, data_version, value_json, created_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(cache_key) DO UPDATE SET
        data_version=excluded.data_version, value_json=excluded.value_json, created_at=excluded.created_at
    `).run(String(cacheKey), Number(dataVersion), jsonText(value, {}), Date.now());
  }

  replaceWeaknessState(dataVersion, cards) {
    this.transaction(() => {
      this.db.prepare("DELETE FROM weakness_state").run();
      const insert = this.db.prepare(`
        INSERT INTO weakness_state(card_id, data_version, classification, weakness_score, evidence_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      (Array.isArray(cards) ? cards : []).forEach((card) => {
        if (!Number.isSafeInteger(Number(card.cardId))) return;
        insert.run(
          Number(card.cardId), Number(dataVersion), String(card.classification || "developing"),
          finite(card.score), jsonText({
            misses: finite(card.misses), hard: finite(card.hard), slow: finite(card.slow),
            lapses: finite(card.lapses), matureLapses: finite(card.matureLapses),
            troubleDates: Array.isArray(card.troubleDates) ? card.troubleDates : []
          }, {}), Date.now()
        );
      });
    });
  }

  tableCounts() {
    const count = (table) => Number(this.db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count) || 0;
    return {
      sessions: count("sessions"), cards: count("cards"), reviews: count("reviews"),
      tags: count("card_tags"), weakness: count("weakness_state"), dataVersion: this.dataVersion()
    };
  }

  close() {
    this.db.close();
  }
}

module.exports = { AnkiDatabase, SCHEMA_VERSION };
