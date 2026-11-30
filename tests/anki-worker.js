"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { AnkiStoreClient } = require("../src/main/anki/store-client");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "skoura-anki-worker-"));
const client = new AnkiStoreClient({
  databasePath: path.join(root, "anki-history.sqlite3"),
  legacyJsonPath: path.join(root, "anki-history.json")
});

function session(index, rating = 3) {
  const startedAt = 1700000000000 + index * 86400000;
  return {
    id: `worker-${index}`,
    title: `Review ${index}`,
    dateKey: new Date(startedAt).toISOString().slice(0, 10),
    startedAt,
    endedAt: startedAt + 1000,
    tracked: true,
    attempts: 1,
    uniqueCards: 1,
    cards: [{
      cardId: 900 + index,
      display: `Card ${index}`,
      deckName: "Worker deck",
      tags: ["worker-test"],
      ratings: [rating],
      responseTimes: [rating === 3 ? 1200 : 6000],
      reviewTypes: [rating === 1 ? 1 : 2],
      intervals: [rating === 1 ? 1 : 20],
      previousIntervals: [rating === 1 ? 30 : 10],
      factors: [2500],
      reviewIds: [startedAt + 500],
      attempts: 1,
      firstRating: rating,
      firstResponseMs: rating === 3 ? 1200 : 6000,
      lapseCount: rating === 1 ? 1 : 0,
      matureLapseCount: rating === 1 ? 1 : 0,
      status: rating === 1 ? "needs-attention" : "comfortable"
    }]
  };
}

(async () => {
  try {
    await client.request("initialise");
    await client.request("upsert", { session: session(0, 1) });
    await client.request("upsert", { session: session(1, 3) });
    const first = await client.request("analysis");
    assert.equal(first.cached, false);
    assert.equal(first.analysis.ratingTotal, 2);
    assert.equal(Object.values(first.analysis.dailyReviewCounts).reduce((total, count) => total + count, 0), 2);
    assert.equal(first.analysis.trackedSessions.length, 2);
    assert.ok(Array.isArray(first.analysis.trackedCards));
    assert.ok(first.analysis.rankedCards[0].troubleDates instanceof Set);
    const second = await client.request("analysis");
    assert.equal(second.cached, true, "An unchanged data version must reuse its worker cache.");
    assert.deepEqual(second.analysis.dailyReviewCounts, first.analysis.dailyReviewCounts);
    assert.ok(second.analysis.rankedCards[0].troubleDates instanceof Set, "Cached Set values must be revived.");
    const counts = await client.request("counts");
    assert.equal(counts.weakness, first.analysis.rankedCards.length);
    const startedAt = new Date(2026, 10, 20, 23, 50).getTime();
    const writes = [2, 3].map((index) => client.request("upsert", {
      session: { ...session(index), startedAt, endedAt: startedAt + 1000 }, nameNewSession: true
    }));
    const named = await Promise.all(writes);
    assert.deepEqual(named.map((result) => result.session.title),
      ["Late-night review", "Late-night review 2"]);
    process.stdout.write("Anki worker tests passed (interpretation, weakness state, version cache and concurrent naming)\n");
  } finally {
    await client.close();
    await assert.rejects(client.request("counts"), /closed/, "requests after a clean shutdown fail immediately");
    fs.rmSync(root, { recursive: true, force: true });
  }
})().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
