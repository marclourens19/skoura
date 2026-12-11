"use strict";

// The answer log: one row per answer given in Kana, Vocab, Kanji and Grammar,
// in a SQLite file beside the Anki history (study-history.sqlite3 in the
// learner's data folder). Profile's retention curves and per-item growth read
// it; the renderer's other records only hold running totals.
//
// Each row: when, section, JLPT level, item id, right or wrong, response time,
// mode (direction or kind of question), days since the item was last answered,
// a Kanji review's stage before and after, and for a wrong Kana answer what
// was typed (so mix-ups can be counted).
//
// Raw rows are kept for RAW_DAYS. Older rows are rolled into weekly counts per
// item and mode (item_weeks), then deleted, so the file stays small. The
// items table keeps each item's first and last answer for ever, so the gap
// since an item was last seen is right even after its rows are rolled up.

const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const levels = require("../shared/jlpt-level.js");
const rollup = require("../shared/study-rollup.js");

const SCHEMA_VERSION = 1;
const RAW_DAYS = 120;
const DAY_MS = 86400000;
const MAX_BATCH = 500;
// Old rows rolled into weeks at a time (rollUpOldAnswers): a few ms a step
// (on ten years of answers, rolling them all at once took over 8 s).
const ROLL_UP_STEP = 250;
const SECTIONS = Object.freeze(["kana", "vocab", "kanji", "grammar"]);
const MODE = /^[a-z0-9-]{1,32}$/;
const MAX_RESPONSE_MS = 10 * 60 * 1000;
// Item ids are app ids ("n5-kanji-65e5", "hiragana:あ", "vocab-hon"): short,
// printable, no control characters.
const ITEM = /^[^\u0000-\u001f\u007f]{1,80}$/u;

function localDateKey(ms) {
  const date = new Date(ms);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function wholeOrNull(value, low, high) {
  const number = Number(value);
  if (value === null || value === undefined || value === "" || !Number.isFinite(number)) return null;
  const rounded = Math.round(number);
  return rounded >= low && rounded <= high ? rounded : null;
}

// One answer from the renderer, checked, or null when it cannot be stored.
function cleanAnswer(raw, now) {
  if (!raw || typeof raw !== "object") return null;
  const section = String(raw.section || "");
  if (!SECTIONS.includes(section)) return null;
  const level = levels.normaliseLevel(raw.level, null);
  if (!level || !levels.sectionAllowsLevel(section, level)) return null;
  const item = String(raw.item ?? "");
  if (!ITEM.test(item)) return null;
  const at = Math.round(Number(raw.at));
  if (!(at > 0) || at > now + DAY_MS) return null;
  const mode = MODE.test(String(raw.mode || "")) ? String(raw.mode) : "answer";
  const ok = raw.ok === true;
  const given = !ok && typeof raw.given === "string" && raw.given.trim()
    ? raw.given.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 40)
    : null;
  return {
    at,
    section,
    level,
    item,
    ok: ok ? 1 : 0,
    ms: wholeOrNull(raw.ms, 0, MAX_RESPONSE_MS) || 0,
    mode,
    stageFrom: wholeOrNull(raw.stageFrom, 0, 9),
    stageTo: wholeOrNull(raw.stageTo, 0, 9),
    given
  };
}

class StudyLog {
  constructor(filename, { now = () => Date.now() } = {}) {
    this.filename = path.resolve(filename);
    this.now = now;
    fs.mkdirSync(path.dirname(this.filename), { recursive: true });
    this.db = new DatabaseSync(this.filename);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;");
    this.createSchema();
  }

  createSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS answers (
        id INTEGER PRIMARY KEY,
        at INTEGER NOT NULL,
        section TEXT NOT NULL,
        level TEXT NOT NULL,
        item TEXT NOT NULL,
        ok INTEGER NOT NULL,
        ms INTEGER NOT NULL DEFAULT 0,
        mode TEXT NOT NULL,
        gap_days REAL,
        stage_from INTEGER,
        stage_to INTEGER,
        given TEXT
      );
      CREATE TABLE IF NOT EXISTS items (
        section TEXT NOT NULL,
        item TEXT NOT NULL,
        first_at INTEGER NOT NULL,
        last_at INTEGER NOT NULL,
        answers INTEGER NOT NULL DEFAULT 0,
        correct INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (section, item)
      );
      CREATE TABLE IF NOT EXISTS item_weeks (
        week TEXT NOT NULL,
        section TEXT NOT NULL,
        level TEXT NOT NULL,
        item TEXT NOT NULL,
        mode TEXT NOT NULL,
        answers INTEGER NOT NULL DEFAULT 0,
        correct INTEGER NOT NULL DEFAULT 0,
        ms_sum INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (week, section, level, item, mode)
      );
      CREATE INDEX IF NOT EXISTS idx_answers_at ON answers(at);
      CREATE INDEX IF NOT EXISTS idx_answers_item ON answers(section, item, at);
    `);
    this.db.prepare("INSERT OR IGNORE INTO metadata (key, value) VALUES ('schema', ?)").run(String(SCHEMA_VERSION));
  }

  meta(key) {
    return this.db.prepare("SELECT value FROM metadata WHERE key = ?").get(key)?.value ?? null;
  }

  setMeta(key, value) {
    this.db.prepare("INSERT INTO metadata (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
      .run(key, String(value));
  }

  // Stores a batch of answers, oldest first. Returns { ok, added, skipped }.
  addAnswers(list) {
    const now = this.now();
    const rows = (Array.isArray(list) ? list : []).slice(0, MAX_BATCH)
      .map((raw) => cleanAnswer(raw, now))
      .filter(Boolean)
      .sort((left, right) => left.at - right.at);
    const skipped = Math.min(Array.isArray(list) ? list.length : 0, MAX_BATCH) - rows.length;
    if (!rows.length) return { ok: true, added: 0, skipped };

    const lastSeen = this.db.prepare("SELECT last_at FROM items WHERE section = ? AND item = ?");
    const insert = this.db.prepare(`INSERT INTO answers
      (at, section, level, item, ok, ms, mode, gap_days, stage_from, stage_to, given)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const upsertItem = this.db.prepare(`INSERT INTO items (section, item, first_at, last_at, answers, correct)
      VALUES (?, ?, ?, ?, 1, ?)
      ON CONFLICT(section, item) DO UPDATE SET
        first_at = MIN(items.first_at, excluded.first_at),
        last_at = MAX(items.last_at, excluded.last_at),
        answers = items.answers + 1,
        correct = items.correct + excluded.correct`);
    this.db.exec("BEGIN");
    try {
      rows.forEach((row) => {
        const previous = lastSeen.get(row.section, row.item)?.last_at;
        const gap = previous && row.at >= previous ? Math.round((row.at - previous) / DAY_MS * 1000) / 1000 : null;
        insert.run(row.at, row.section, row.level, row.item, row.ok, row.ms, row.mode, gap, row.stageFrom, row.stageTo, row.given);
        upsertItem.run(row.section, row.item, row.at, row.at, row.ok);
      });
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
    this.rollUpOldAnswers(now);
    return { ok: true, added: rows.length, skipped };
  }

  // Rolls rows older than RAW_DAYS into weekly counts, at most once a day,
  // a step of rows at a time, oldest first: each step adds its rows to their
  // weeks and removes them in one transaction, and the next step waits until
  // the main process is free (setImmediate), so a long history (a first
  // roll-up, or one after months away) never holds up the app. The day counts
  // as rolled once a step finds no more. Returns the rows this call rolled up.
  rollUpOldAnswers(now = this.now(), { force = false, step = ROLL_UP_STEP } = {}) {
    const today = localDateKey(now);
    if (this.nextRollUpStep || (!force && this.meta("rolledOn") === today)) return 0;
    const rolled = this.rollUpStep(now - RAW_DAYS * DAY_MS, step);
    if (rolled < step) {
      this.setMeta("rolledOn", today);
    } else {
      this.nextRollUpStep = setImmediate(() => {
        this.nextRollUpStep = null;
        this.rollUpOldAnswers(now, { force: true, step });
      });
    }
    return rolled;
  }

  // The oldest rows (by time, then as stored), added up by week first, so
  // each week's line is written once; then those same rows are removed.
  rollUpStep(cutoff, step) {
    const old = this.db.prepare(`SELECT rowid AS id, at, section, level, item, mode, ok, ms FROM answers
      WHERE at < ? ORDER BY at, rowid LIMIT ?`).all(cutoff, step);
    if (!old.length) return 0;
    const weeks = new Map();
    const weekOfDay = new Map();
    old.forEach((row) => {
      const day = localDateKey(row.at);
      if (!weekOfDay.has(day)) weekOfDay.set(day, rollup.isoWeek(day));
      const key = JSON.stringify([weekOfDay.get(day), row.section, row.level, row.item, row.mode]);
      const week = weeks.get(key) || weeks.set(key, { answers: 0, correct: 0, ms: 0 }).get(key);
      week.answers += 1;
      week.correct += row.ok;
      week.ms += row.ms;
    });
    const add = this.db.prepare(`INSERT INTO item_weeks (week, section, level, item, mode, answers, correct, ms_sum)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(week, section, level, item, mode) DO UPDATE SET
        answers = item_weeks.answers + excluded.answers,
        correct = item_weeks.correct + excluded.correct,
        ms_sum = item_weeks.ms_sum + excluded.ms_sum`);
    const last = old[old.length - 1];
    this.db.exec("BEGIN");
    try {
      weeks.forEach((week, key) => add.run(...JSON.parse(key), week.answers, week.correct, week.ms));
      this.db.prepare("DELETE FROM answers WHERE at <= ? AND (at < ? OR rowid <= ?)").run(last.at, last.at, last.id);
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
    return old.length;
  }

  // Counts only, for diagnostics and tests; no study content.
  counts() {
    const one = (sql) => Number(this.db.prepare(sql).get()?.count) || 0;
    return {
      answers: one("SELECT COUNT(*) AS count FROM answers"),
      items: one("SELECT COUNT(*) AS count FROM items"),
      itemWeeks: one("SELECT COUNT(*) AS count FROM item_weeks")
    };
  }

  // The raw answers between two times, oldest first, for Profile's views.
  answersBetween(from, to) {
    return this.db.prepare(`SELECT at, section, level, item, ok, ms, mode, gap_days AS gapDays,
      stage_from AS stageFrom, stage_to AS stageTo, given FROM answers WHERE at >= ? AND at < ? ORDER BY at`)
      .all(Math.round(Number(from) || 0), Math.round(Number(to) || 0))
      .map((row) => ({ ...row }));
  }

  // Only what the Ledger needs for answer speed: time, section, level, ms.
  answerTimesBetween(from, to) {
    return this.db.prepare("SELECT at, section, level, ms FROM answers WHERE at >= ? AND at < ? AND ms > 0 ORDER BY at")
      .all(Math.round(Number(from) || 0), Math.round(Number(to) || 0))
      .map((row) => ({ ...row }));
  }

  clear() {
    this.db.exec("DELETE FROM answers; DELETE FROM items; DELETE FROM item_weeks; DELETE FROM metadata WHERE key = 'rolledOn';");
  }

  close() {
    if (this.nextRollUpStep) clearImmediate(this.nextRollUpStep);
    this.nextRollUpStep = null;
    try { this.db.close(); } catch { /* already closed */ }
  }
}

module.exports = { StudyLog, cleanAnswer, SCHEMA_VERSION, RAW_DAYS, MAX_BATCH, ROLL_UP_STEP, SECTIONS };
