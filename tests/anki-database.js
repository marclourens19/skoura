"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { AnkiDatabase } = require("../src/main/anki/database");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "skoura-anki-db-"));
const file = path.join(root, "anki-history.sqlite3");
const legacy = path.join(root, "anki-history.json");

function sampleSession(id = "session-1", startedAt = 1700000000000) {
  return {
    id,
    title: "Core deck review",
    dateKey: "2023-11-14",
    startedAt,
    endedAt: startedAt + 60000,
    durationSeconds: 60,
    completionReason: "automatic",
    tracked: true,
    attempts: 2,
    uniqueCards: 1,
    successfulAttempts: 1,
    firstPassCount: 0,
    firstPassRate: 0,
    averageResponseMs: 2400,
    cards: [{
      cardId: 42,
      display: "秋",
      answer: "autumn",
      fields: { Expression: "秋", Meaning: "autumn" },
      media: [{ type: "audio", filename: "aki.mp3" }],
      deckName: "Kaishi 1.5k",
      modelName: "Vocabulary",
      tags: ["n5", "season"],
      lifetimeLapses: 2,
      lifetimeReps: 8,
      ratings: [1, 3],
      responseTimes: [3000, 1800],
      reviewTypes: [1, 2],
      intervals: [1, 3],
      previousIntervals: [30, 1],
      factors: [2500, 2500],
      reviewIds: [startedAt + 1000, startedAt + 4000],
      attempts: 2,
      totalResponseMs: 4800,
      averageResponseMs: 2400,
      previousInterval: 30,
      interval: 3,
      firstRating: 1,
      firstResponseMs: 3000,
      firstReviewType: 1,
      lapseCount: 1,
      matureLapseCount: 1,
      status: "needs-attention"
    }]
  };
}

try {
  const database = new AnkiDatabase(file);
  const saved = database.upsertSession(sampleSession());
  assert.equal(saved.ok, true);
  assert.deepEqual(database.tableCounts(), {
    sessions: 1, cards: 1, reviews: 2, tags: 2, weakness: 0, dataVersion: 1
  });
  const indexes = new Set(database.db.prepare(
    "SELECT name FROM sqlite_schema WHERE type = 'index' AND name LIKE 'idx_%'"
  ).all().map((row) => row.name));
  [
    "idx_sessions_started_at", "idx_reviews_review_at", "idx_reviews_card_id",
    "idx_reviews_session_id", "idx_cards_deck_name", "idx_card_tags_tag",
    "idx_weakness_score"
  ].forEach((name) => assert.ok(indexes.has(name), `Missing SQLite index: ${name}`));
  const listed = database.listSessions({ limit: 20 });
  assert.equal(listed.total, 1);
  assert.equal(listed.sessions[0].cards, undefined, "Session lists must not hydrate card history.");
  const detail = database.getSession("session-1");
  assert.equal(detail.cards[0].display, "秋");
  assert.deepEqual(detail.cards[0].ratings, [1, 3]);
  assert.deepEqual(detail.cards[0].tags, ["n5", "season"]);

  database.setCachedSummary("lifetime-v1", database.dataVersion(), { firstPassRate: 50 });
  assert.deepEqual(database.getCachedSummary("lifetime-v1"), { firstPassRate: 50 });
  database.replaceWeaknessState(database.dataVersion(), [{
    cardId: 42, classification: "long-term-memory-gap", score: 10,
    misses: 1, hard: 0, slow: 0, lapses: 1, matureLapses: 1, troubleDates: ["2023-11-14"]
  }]);
  assert.equal(database.tableCounts().weakness, 1);
  const renamed = database.renameSession("session-1", "Autumn repair");
  assert.equal(renamed.ok, true);
  assert.equal(database.getSession("session-1").title, "Autumn repair");
  assert.equal(database.getCachedSummary("lifetime-v1"), null, "A data-version change invalidates cached summaries.");
  database.upsertSession(sampleSession("session-2", 1700000100000));
  const firstPage = database.listSessions({ limit: 1, offset: 0 });
  const secondPage = database.listSessions({ limit: 1, offset: 1 });
  assert.equal(firstPage.sessions.length, 1);
  assert.equal(firstPage.hasMore, true);
  assert.equal(secondPage.sessions.length, 1);
  assert.notEqual(firstPage.sessions[0].id, secondPage.sessions[0].id);
  database.setCachedSummary("delete-check", database.dataVersion(), { privateDerivedValue: true });
  database.replaceHistory({ sessions: [] });
  assert.equal(database.tableCounts().sessions, 0, "Clearing history removes every saved session.");
  assert.equal(database.tableCounts().reviews, 0, "Clearing history removes every review row.");
  assert.equal(database.tableCounts().weakness, 0, "Clearing history removes derived weakness state.");
  assert.equal(database.db.prepare("SELECT COUNT(*) AS count FROM summary_cache").get().count, 0,
    "Clearing history removes cached derived summaries.");
  database.close();

  const firstDay = new Date(2026, 10, 20, 23, 40).getTime();
  const nextDay = new Date(2026, 10, 21, 0, 5).getTime();
  let namingDb = new AnkiDatabase(path.join(root, "named.sqlite3"));
  const automatic = { ...sampleSession("automatic", firstDay), origin: "automatic" };
  assert.equal(namingDb.upsertSession(automatic, true).session.title, "Late-night review");
  const task = { ...sampleSession("task", firstDay + 120000), taskId: "vocab-task", title: "Review vocabulary" };
  assert.equal(namingDb.upsertSession(task, true).session.title, "Late-night review 2");
  assert.equal(namingDb.getSession(task.id).taskId, "vocab-task");
  namingDb.renameSession(automatic.id, "Evening review");
  const updated = namingDb.upsertSession({ ...automatic, attempts: 3 }, true);
  assert.equal(updated.session.title, "Evening review");
  assert.equal(namingDb.getSession(automatic.id).attempts, 3);
  namingDb.deleteSession(task.id);
  assert.equal(namingDb.upsertSession(sampleSession("next-day", nextDay), true).session.title,
    "Late-night review");
  const legacySession = sampleSession("old", firstDay);
  namingDb.upsertSession(legacySession);
  assert.equal(namingDb.upsertSession(legacySession, true).session.title, "Core deck review");
  const broken = sampleSession("broken", firstDay);
  broken.cards[0].fields = { circular: broken };
  assert.throws(() => namingDb.upsertSession(broken, true), /circular/);
  assert.equal(namingDb.getSession("broken"), null);
  namingDb.close();

  namingDb = new AnkiDatabase(path.join(root, "named.sqlite3"));
  assert.equal(namingDb.upsertSession(sampleSession("after-reopen", firstDay + 300000), true).session.title,
    "Late-night review 3", "A deleted number stays used after reopening the database.");
  const backup = namingDb.exportHistory();
  namingDb.close();
  const restored = new AnkiDatabase(path.join(root, "restored-names.sqlite3"));
  restored.replaceHistory(backup);
  assert.equal(restored.getSession(automatic.id).title, "Evening review");
  assert.equal(restored.upsertSession(sampleSession("after-restore", firstDay + 420000), true).session.title,
    "Late-night review 4");
  restored.close();

  fs.writeFileSync(legacy, JSON.stringify({ schema: 1, data: { sessions: [sampleSession("legacy-1")] } }));
  const migratedDb = new AnkiDatabase(path.join(root, "migrated.sqlite3"));
  const migration = migratedDb.migrateLegacyJson(legacy);
  assert.equal(migration.migrated, true);
  assert.equal(migratedDb.sessionCount(), 1);
  assert.ok(fs.existsSync(`${legacy}.migrated-backup`));
  assert.equal(fs.existsSync(legacy), false);
  assert.equal(migratedDb.deleteSession("legacy-1").ok, true);
  assert.equal(migratedDb.tableCounts().cards, 0, "Deleting the final session removes orphaned cards.");
  migratedDb.close();

  process.stdout.write("Anki SQLite tests passed (migration, normalized rows, indexes, cache, CRUD and daily session names)\n");
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
