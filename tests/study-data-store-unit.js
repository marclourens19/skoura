"use strict";

// The study records on disk, one file per record (src/main/study-data-store.js):
// saving only what changed, the queue, moving the single data file in (and
// again after a downgrade), backups of the whole set as one point in time,
// restore, Delete all data and the size limit. The robustness tests (a save
// cut short at every step, damaged files, a full disk, a held file) are in
// study-data-store-robustness.js.

const assert = require("node:assert/strict");
const fs = require("fs/promises");
const fsSync = require("fs");
const os = require("os");
const path = require("path");
const { createStudyDataStore, STORE_SCHEMA } = require("../src/main/study-data-store");
const { createAutoBackups, readRecord } = require("../src/main/auto-backups");
const { seedTenYearLearner } = require("./support/ten-year-learner");

const MAX_BYTES = 64 * 1024 * 1024;

async function setup(root, name) {
  const userData = path.join(root, name);
  await fs.mkdir(userData, { recursive: true });
  const directory = path.join(userData, "study-data");
  const singleFile = path.join(userData, "study-desk-data.json");
  const make = (options = {}) => createStudyDataStore({ directory, singleFile, maxBytes: MAX_BYTES, ...options });
  return { userData, directory, singleFile, make };
}

// Every write the store makes, by file name.
function countingIo() {
  const writes = [];
  const io = { ...fs, writeFile: (file, text, encoding) => { writes.push({ name: path.basename(file), bytes: Buffer.byteLength(text) }); return fs.writeFile(file, text, encoding); } };
  return { io, writes };
}

const listing = async (directory) => (await fs.readdir(directory)).sort();
const recordFiles = async (directory) => (await listing(directory)).filter((name) => name.endsWith(".txt"));

async function basics(root) {
  const p = await setup(root, "basics");
  const { io, writes } = countingIo();
  const store = p.make({ io });
  assert.deepEqual(await store.open(), { ok: true, data: {}, from: "new", damaged: false }, "a new profile opens empty");
  assert.equal(fsSync.existsSync(p.directory), false, "and writes nothing until a save");

  let result = await store.save({ "skoura-settings": "{\"theme\":\"dark\"}", "skoura-vocab-srs-v1": "{\"cards\":{}}", "odd key/with:marks": "x" });
  assert.equal(result.ok, true);
  assert.deepEqual(store.data(), { "skoura-settings": "{\"theme\":\"dark\"}", "skoura-vocab-srs-v1": "{\"cards\":{}}", "odd key/with:marks": "x" });
  assert.equal((await recordFiles(p.directory)).length, 3, "one file per record");
  assert.ok((await recordFiles(p.directory)).some((name) => /^k-[0-9a-f]{24}\./.test(name)), "a key that isn't plain gets a hashed file name");
  const index = JSON.parse(await fs.readFile(path.join(p.directory, "index.json"), "utf8"));
  assert.equal(index.schema, STORE_SCHEMA);
  assert.deepEqual(Object.keys(index.records).sort(), ["odd key/with:marks", "skoura-settings", "skoura-vocab-srs-v1"]);

  // Only what changed is written: one record file and the index.
  writes.length = 0;
  result = await store.save({ "skoura-vocab-srs-v1": "{\"cards\":{\"a\":1}}", "skoura-settings": "{\"theme\":\"dark\"}" });
  assert.equal(result.ok, true);
  assert.deepEqual(writes.map((write) => write.name.replace(/\.[a-z0-9]+\.(txt|tmp)$/, ".$1")), ["skoura-vocab-srs-v1.txt", "index.tmp"], "an unchanged record isn't written");
  writes.length = 0;
  assert.equal((await store.save({ "skoura-settings": "{\"theme\":\"dark\"}" })).unchanged, true, "nothing changed: nothing written");
  assert.deepEqual(writes, []);

  // Removing a record.
  assert.equal((await store.save({ "odd key/with:marks": null })).ok, true);
  assert.equal("odd key/with:marks" in store.data(), false);
  // Files the current and previous index don't name are gone.
  assert.equal((await recordFiles(p.directory)).length, 3, "two current records, plus the deck's file one save back");

  // A key named like a Windows device (CON, nul.backup, COM1) gets a hashed
  // file name, never the device's.
  assert.equal((await store.save({ CON: "1", "nul.backup": "2", com1: "3" })).ok, true);
  const devices = (await recordFiles(p.directory)).filter((name) => /^(con|nul|com1)\b/i.test(name));
  assert.deepEqual(devices, [], "no record file is named after a device");
  assert.deepEqual([store.data().CON, store.data()["nul.backup"], store.data().com1], ["1", "2", "3"]);
  await store.save({ CON: null, "nul.backup": null, com1: null });

  // Read back in a new store, as at the next start.
  const again = p.make();
  const opened = await again.open();
  assert.equal(opened.from, "index");
  assert.deepEqual(opened.data, store.data());

  // Values that aren't text, and keys that aren't keys, are left out.
  assert.equal((await again.save({ number: 5, "": "x", ["k".repeat(201)]: "x", fine: "yes" })).ok, true);
  assert.deepEqual(Object.keys(again.data()).sort(), ["fine", "skoura-settings", "skoura-vocab-srs-v1"]);
}

async function queue(root) {
  const p = await setup(root, "queue");
  let release;
  let held;
  let hold = false;
  const io = {
    ...fs,
    writeFile: async (file, text, encoding) => {
      if (hold && file.endsWith(".txt")) await new Promise((resolve) => { release = resolve; held(); });
      return fs.writeFile(file, text, encoding);
    }
  };
  const store = p.make({ io });
  await store.open();
  await store.save({ a: "1" });
  hold = true;
  const holding = new Promise((resolve) => { held = resolve; });
  const first = store.save({ a: "2" });
  await holding;
  // While the first save writes, two more arrive: they go together next.
  const second = store.save({ b: "1" });
  const third = store.save({ b: "2", c: "1" });
  hold = false;
  release();
  const results = await Promise.all([first, second, third]);
  assert.ok(results.every((result) => result.ok), "every save lands");
  assert.equal(results[1], results[2], "the two waiting saves were written together");
  assert.deepEqual(store.data(), { a: "2", b: "2", c: "1" });
  assert.deepEqual(store.waitingKeys(), []);
}

async function movingIn(root) {
  const p = await setup(root, "moving");
  const single = { schema: 1, savedAt: "2026-12-01T09:00:00.000Z", data: { "skoura-settings": "{\"theme\":\"light\"}", "japanese-accountability-v1": "{\"completions\":{}}" } };
  const text = JSON.stringify(single);
  await fs.writeFile(p.singleFile, text, "utf8");
  const before = fsSync.statSync(p.singleFile).mtimeMs;
  const store = p.make();
  const opened = await store.open();
  assert.equal(opened.ok, true);
  assert.equal(opened.moved, true, "the single file is moved in");
  assert.deepEqual(opened.data, single.data);
  assert.equal(await fs.readFile(p.singleFile, "utf8"), text, "and left exactly as it was");
  assert.equal(fsSync.statSync(p.singleFile).mtimeMs, before);

  // Next start: the store is newer, so the file isn't moved again.
  await store.save({ "skoura-settings": "{\"theme\":\"dark\"}" });
  const next = p.make();
  const reopened = await next.open();
  assert.equal(reopened.from, "index");
  assert.equal(reopened.moved, undefined);
  assert.equal(reopened.data["skoura-settings"], "{\"theme\":\"dark\"}");

  // Put back to 0.2.x and used: it saved the single file after the store's
  // last save. That is moved in again, whole (a record it no longer has goes).
  const downgraded = { schema: 1, savedAt: new Date(Date.parse(next.savedAt()) + 60000).toISOString(), data: { "skoura-settings": "{\"theme\":\"system\"}", "kana-progress": "[1,2]" } };
  await fs.writeFile(p.singleFile, JSON.stringify(downgraded), "utf8");
  const afterDowngrade = p.make();
  const back = await afterDowngrade.open();
  assert.equal(back.moved, true);
  assert.deepEqual(back.data, downgraded.data, "what was done in 0.2.x is kept");

  // The next start after that doesn't move it in again.
  const settled = await p.make().open();
  assert.equal(settled.from, "index");
  assert.equal(settled.moved, undefined);

  // The clock set back: the store's saves are dated before the single file,
  // which still isn't moved in again (that would bring old data back).
  const early = p.make({ now: () => new Date(Date.parse(downgraded.savedAt) - 86400000 * 30) });
  await early.open();
  assert.equal((await early.save({ "kana-progress": "[1,2,3]" })).ok, true);
  assert.ok(Date.parse(early.savedAt()) < Date.parse(downgraded.savedAt), "the store's save is dated before the file");
  const afterClock = await p.make().open();
  assert.equal(afterClock.moved, undefined, "the file isn't moved in again");
  assert.equal(afterClock.data["kana-progress"], "[1,2,3]");

  // A single file that matches the store exactly is still remembered as moved.
  const q0 = await setup(root, "moving-same");
  const sameData = { schema: 1, savedAt: "2026-12-02T09:00:00.000Z", data: { a: "1" } };
  const q0store = q0.make();
  await q0store.open();
  await q0store.save({ a: "1" });
  await fs.writeFile(q0.singleFile, JSON.stringify(sameData), "utf8");
  assert.equal((await q0.make().open()).moved, true);
  assert.equal((await q0.make().open()).moved, undefined, "and only once");

  // A damaged or newer single file is never moved in.
  const q = await setup(root, "moving-damaged");
  await fs.writeFile(q.singleFile, "{\"schema\":1,\"data\":{\"a\":", "utf8");
  assert.deepEqual((await q.make().open()).data, {});
  const r = await setup(root, "moving-newer");
  await fs.writeFile(r.singleFile, JSON.stringify({ schema: 9, savedAt: "2026-12-01T09:00:00.000Z", data: { a: "1" } }), "utf8");
  assert.deepEqual((await r.make().open()).data, {});
  assert.ok(fsSync.existsSync(r.singleFile), "and is left alone");
}

async function newerStore(root) {
  const p = await setup(root, "newer");
  await fs.mkdir(p.directory, { recursive: true });
  const index = JSON.stringify({ schema: STORE_SCHEMA + 1, savedAt: "2026-12-01T09:00:00.000Z", records: {} });
  await fs.writeFile(path.join(p.directory, "index.json"), index, "utf8");
  const store = p.make();
  const opened = await store.open();
  assert.equal(opened.ok, false);
  assert.equal(opened.newer, true, "a store from a newer Skoura is read as such");
  assert.equal((await store.save({ a: "1" })).ok, false, "and never written over");
  assert.equal(await fs.readFile(path.join(p.directory, "index.json"), "utf8"), index);
}

async function backups(root) {
  const p = await setup(root, "backups");
  const clock = { now: new Date(2026, 11, 10, 9) };
  const store = p.make();
  const auto = createAutoBackups({ directory: path.join(p.userData, "backups"), readCurrent: () => store.snapshotText(), maxBytes: MAX_BYTES, schema: 1, now: () => clock.now });
  store.setBeforeWrite(() => auto.takeDailyBackup());
  await store.open();
  // The first save of all: nothing to back up yet.
  await store.save({ a: "1", b: "1" });
  assert.deepEqual(await auto.list(), []);
  // The next day's first save copies the set as it stood before it.
  clock.now = new Date(2026, 11, 11, 9);
  await store.save({ a: "2" });
  await store.save({ b: "2" });
  const listed = await auto.list();
  assert.deepEqual(listed.map((item) => item.date), ["2026-12-11"]);
  const copy = await auto.read("2026-12-11");
  assert.deepEqual(copy.data, { a: "1", b: "1" }, "the whole set, as one point in time before the day's first save");
  // Still the single file's shape, which 0.2.x reads.
  const text = await fs.readFile(path.join(p.userData, "backups", "study-desk-2026-12-11.json"), "utf8");
  assert.deepEqual(readRecord(text, 1).data, { a: "1", b: "1" });
  assert.deepEqual(readRecord(store.snapshotText(), 1).data, { a: "2", b: "2" });

  // Restoring a backup: the whole set is replaced (a record it hasn't goes).
  await store.save({ c: "new" });
  assert.equal((await store.replaceAll(copy.data)).ok, true);
  assert.deepEqual(store.data(), { a: "1", b: "1" });
  assert.deepEqual((await p.make().open()).data, { a: "1", b: "1" });
}

async function deleteAll(root) {
  const p = await setup(root, "delete");
  let release;
  let held;
  const holding = new Promise((resolve) => { held = resolve; });
  const io = {
    ...fs,
    writeFile: async (file, text, encoding) => {
      if (file.endsWith(".txt") && text === "slow") await new Promise((resolve) => { release = resolve; held(); });
      return fs.writeFile(file, text, encoding);
    }
  };
  const store = p.make({ io });
  await store.open();
  await store.save({ a: "1", b: "1" });
  const writing = store.save({ a: "slow" });
  await holding;
  const queued = store.save({ b: "queued" });
  const paused = store.pause();
  assert.equal((await queued).ok, false, "a save waiting when deleting starts is dropped");
  release();
  assert.equal((await writing).ok, true, "a save already writing finishes");
  await paused;
  assert.equal((await store.save({ c: "1" })).ok, false, "nothing is saved while deleting");
  await store.removeAll();
  assert.deepEqual(await listing(p.directory), ["index.json"], "only an empty index is left");
  assert.deepEqual(store.data(), {});
  store.resume();
  assert.deepEqual((await p.make().open()).data, {}, "the next start finds nothing");
  assert.equal((await store.save({ d: "1" })).ok, true, "and saving works again");
}

async function sizeLimit(root) {
  const p = await setup(root, "size");
  const store = createStudyDataStore({ directory: p.directory, singleFile: p.singleFile, maxBytes: 1000 });
  await store.open();
  assert.equal((await store.save({ a: "x".repeat(600) })).ok, true);
  const tooMuch = await store.save({ b: "y".repeat(600) });
  assert.deepEqual(tooMuch, { ok: false, error: "too large" }, "all records together are held to the limit");
  assert.deepEqual(Object.keys(store.data()), ["a"]);
  assert.equal((await recordFiles(p.directory)).length, 1, "and nothing of it was written");
  // Making room lets the waiting record go with the next save.
  assert.equal((await store.save({ a: "small" })).ok, true);
  assert.deepEqual(store.data(), { a: "small", b: "y".repeat(600) });
}

async function tenYears(root) {
  const p = await setup(root, "ten-years");
  seedTenYearLearner(p.userData);
  const { io, writes } = countingIo();
  const store = p.make({ io });
  const opened = await store.open();
  assert.equal(opened.moved, true, "the ten-year learner's file moves in");
  const single = JSON.parse(await fs.readFile(p.singleFile, "utf8"));
  assert.deepEqual(opened.data, single.data);
  // A Vocab answer changes the deck's record (2.4 MB of the 8 MB).
  const deck = single.data["skoura-vocab-srs-v1"];
  const changed = deck.replace(/\}$/, ",\"x\":1}");
  writes.length = 0;
  const times = [];
  for (let index = 0; index < 5; index += 1) {
    const began = process.hrtime.bigint();
    assert.equal((await store.save({ "skoura-vocab-srs-v1": index % 2 ? deck : changed })).ok, true);
    times.push(Number(process.hrtime.bigint() - began) / 1e6);
  }
  const written = writes.reduce((sum, write) => sum + write.bytes, 0) / 5;
  const whole = Buffer.byteLength(JSON.stringify(single));
  assert.ok(written < Buffer.byteLength(deck) * 1.01, `a save writes the deck's record and the index only (${Math.round(written / 1024)} KB of ${Math.round(whole / 1024)} KB)`);
  times.sort((a, b) => a - b);
  console.log(`  ten-year learner: a Vocab answer writes ${Math.round(written / 1024)} KB, not ${Math.round(whole / 1024)} KB; median save ${times[2].toFixed(1)} ms`);
}

(async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "skoura-study-data-"));
  try {
    await basics(root);
    await queue(root);
    await movingIn(root);
    await newerStore(root);
    await backups(root);
    await deleteAll(root);
    await sizeLimit(root);
    await tenYears(root);
    console.log("Study records store tests passed (only changes written, queue, moving in, downgrade, backups, restore, delete all, size limit)");
  } finally {
    await fs.rm(root, { recursive: true, force: true }).catch(() => {});
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
