"use strict";

// The study records on disk when things go wrong (src/main/study-data-store.js).
// What must always hold: a save lands whole, across all its records, or not
// at all; the next start always finds a whole set of records (the last save,
// or the one before it); a save that couldn't be written is never lost from
// the queue; and nothing throws into the app.

const assert = require("node:assert/strict");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { createStudyDataStore } = require("../src/main/study-data-store");

const MAX_BYTES = 64 * 1024 * 1024;
const QUICK_RETRIES = [1, 1, 1];

async function setup(root, name) {
  const userData = path.join(root, name);
  await fs.mkdir(userData, { recursive: true });
  const directory = path.join(userData, "study-data");
  const singleFile = path.join(userData, "study-desk-data.json");
  const make = (options = {}) => createStudyDataStore({ directory, singleFile, maxBytes: MAX_BYTES, retryDelays: QUICK_RETRIES, ...options });
  return { userData, directory, singleFile, make };
}

const MUTATIONS = ["writeFile", "rename", "rm", "unlink", "mkdir"];

// The file system as a process that is killed at its nth change once armed:
// that change and every later one fail, as if the power went.
function dyingIo() {
  let count = 0;
  let dieAt = Infinity;
  let dead = false;
  const io = { ...fs };
  MUTATIONS.forEach((name) => {
    io[name] = async (...args) => {
      count += 1;
      if (dead || count >= dieAt) {
        dead = true;
        throw Object.assign(new Error("the process was killed"), { code: "EKILLED" });
      }
      return fs[name](...args);
    };
  });
  return { io, steps: () => count, arm: (step) => { count = 0; dieAt = step; } };
}

const before = { "skoura-vocab-srs-v1": "deck-1", "japanese-accountability-v1": "today-1", "skoura-settings": "settings-1", "kana-progress": "kana-1" };
// One save that changes two records, adds one and removes one.
const change = { "skoura-vocab-srs-v1": "deck-2", "japanese-accountability-v1": "today-2", "skoura-daily-snapshot-v1": "snapshot-1", "kana-progress": null };
const after = { "skoura-vocab-srs-v1": "deck-2", "japanese-accountability-v1": "today-2", "skoura-settings": "settings-1", "skoura-daily-snapshot-v1": "snapshot-1" };

async function cutShortAtEveryStep(root) {
  // How many changes to the disk one save makes.
  const counting = await setup(root, "count");
  const seeded = counting.make();
  await seeded.open();
  await seeded.save(before);
  const probe = dyingIo();
  const measured = counting.make({ io: probe.io });
  await measured.open();
  probe.arm(Infinity);
  await measured.save(change);
  const steps = probe.steps();
  assert.ok(steps >= 5, `a save takes several steps (${steps})`);

  const outcomes = { before: 0, after: 0 };
  for (let dieAt = 1; dieAt <= steps + 1; dieAt += 1) {
    const p = await setup(root, `cut-${dieAt}`);
    const seed = p.make();
    await seed.open();
    assert.equal((await seed.save(before)).ok, true);
    // The kill comes at this save's nth change to the disk.
    const killed = dyingIo();
    const victim = p.make({ io: killed.io });
    await victim.open();
    killed.arm(dieAt);
    const result = await victim.save(change).catch((error) => ({ ok: false, error: error.message }));
    if (dieAt <= steps) assert.equal(killed.steps() >= dieAt, true, `cut at step ${dieAt}: the kill came during the save`);
    // The next start: a whole set, either before the save or after it.
    const next = p.make();
    const reopened = await next.open();
    assert.equal(reopened.ok, true, `cut at step ${dieAt}: the next start opens`);
    const isBefore = sameSet(reopened.data, before);
    const isAfter = sameSet(reopened.data, after);
    assert.ok(isBefore || isAfter, `cut at step ${dieAt}: the records are all from before or all from after the save, never mixed: ${JSON.stringify(reopened.data)}`);
    outcomes[isAfter ? "after" : "before"] += 1;
    if (result.ok) assert.ok(isAfter, `cut at step ${dieAt}: a save reported done is on disk`);
    // And the store goes on working from there.
    assert.equal((await next.save({ "skoura-settings": "settings-2" })).ok, true);
    const last = await p.make().open();
    assert.equal(last.data["skoura-settings"], "settings-2");
  }
  assert.ok(outcomes.before > 0 && outcomes.after > 0, `cuts landed both before and after the commit (${JSON.stringify(outcomes)})`);
  return steps;
}

const sorted = (data) => Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b)));
const sameSet = (left, right) => JSON.stringify(sorted(left)) === JSON.stringify(sorted(right));

async function damagedFiles(root) {
  const cases = [
    ["a record cut short", async (directory, file) => { const text = await fs.readFile(file, "utf8"); await fs.writeFile(file, text.slice(0, 3)); }],
    ["a record of the right length but zeros (power cut before the data reached the disk)", async (directory, file) => { const size = (await fs.stat(file)).size; await fs.writeFile(file, Buffer.alloc(size)); }],
    ["a record gone", async (directory, file) => { await fs.rm(file); }],
    ["the index cut short", async (directory) => { const index = path.join(directory, "index.json"); const text = await fs.readFile(index, "utf8"); await fs.writeFile(index, text.slice(0, text.length - 9)); }],
    ["the index gone", async (directory) => { await fs.rm(path.join(directory, "index.json")); }]
  ];
  for (const [label, damage] of cases) {
    const p = await setup(root, `damaged-${cases.findIndex(([name]) => name === label)}`);
    const store = p.make();
    await store.open();
    await store.save({ a: "one", b: "one" });
    await store.save({ a: "two-and-longer" });
    const index = JSON.parse(await fs.readFile(path.join(p.directory, "index.json"), "utf8"));
    await damage(p.directory, path.join(p.directory, index.records.a.file));
    const next = p.make();
    const opened = await next.open();
    assert.equal(opened.ok, true, `${label}: the next start opens`);
    assert.equal(opened.from, "previous", `${label}: from one save back`);
    assert.deepEqual(opened.data, { a: "one", b: "one" }, `${label}: a whole set`);
    // index.json is written again from there, and the next start reads it.
    const after = await p.make().open();
    assert.equal(after.from, "index", `${label}: the index is mended`);
    assert.deepEqual(after.data, { a: "one", b: "one" });
  }

  // Both indexes damaged: the single file, if there is one, else nothing
  // (reported), and saving works again.
  const p = await setup(root, "damaged-both");
  const store = p.make();
  await store.open();
  await store.save({ a: "1" });
  await store.save({ a: "2" });
  await fs.writeFile(path.join(p.directory, "index.json"), "not json");
  await fs.writeFile(path.join(p.directory, "index.previous.json"), "{}");
  const empty = await p.make().open();
  assert.deepEqual([empty.ok, empty.damaged, empty.data], [true, true, {}]);
  await fs.writeFile(p.singleFile, JSON.stringify({ schema: 1, savedAt: "2026-12-01T09:00:00.000Z", data: { a: "from the file" } }));
  const fromFile = p.make();
  const opened = await fromFile.open();
  assert.equal(opened.moved, true);
  assert.deepEqual(opened.data, { a: "from the file" });

  // An index naming a file outside the folder is damaged, not followed.
  const q = await setup(root, "damaged-path");
  const quiet = q.make();
  await quiet.open();
  await quiet.save({ a: "1" });
  const indexFile = path.join(q.directory, "index.json");
  const index = JSON.parse(await fs.readFile(indexFile, "utf8"));
  index.records.a.file = "..\\..\\study-desk-data.json";
  await fs.writeFile(indexFile, JSON.stringify(index));
  assert.equal((await q.make().open()).damaged, true);
}

async function fullDisk(root) {
  const p = await setup(root, "full-disk");
  let full = false;
  const io = {
    ...fs,
    writeFile: (file, text, encoding) => (full ? Promise.reject(Object.assign(new Error("no space left on device"), { code: "ENOSPC" })) : fs.writeFile(file, text, encoding))
  };
  const store = p.make({ io });
  await store.open();
  await store.save({ a: "1", b: "1" });
  full = true;
  const failed = await store.save({ a: "2" });
  assert.equal(failed.ok, false, "a full disk is reported");
  assert.deepEqual(store.data(), { a: "1", b: "1" }, "what the store gives is still what is on disk");
  assert.deepEqual(store.waitingKeys(), ["a"], "the change waits");
  assert.deepEqual((await p.make().open()).data, { a: "1", b: "1" }, "the disk holds the last save, whole");
  assert.deepEqual((await fs.readdir(p.directory)).filter((name) => name.endsWith(".tmp")), [], "nothing half made is left");
  full = false;
  // The next save, whatever it carries, takes the waiting change with it.
  assert.equal((await store.save({ b: "2" })).ok, true);
  assert.deepEqual(store.data(), { a: "2", b: "2" });
  assert.deepEqual((await p.make().open()).data, { a: "2", b: "2" });
  // Or a save with nothing new, to try again.
  full = true;
  await store.save({ a: "3" });
  full = false;
  assert.equal((await store.save({})).ok, true);
  assert.equal(store.data().a, "3");
}

async function heldFiles(root) {
  // A virus scanner holds the index for a moment: the renames try again.
  const p = await setup(root, "held");
  let failures = 0;
  const io = {
    ...fs,
    rename: (from, to) => {
      if (failures > 0) {
        failures -= 1;
        return Promise.reject(Object.assign(new Error("resource busy"), { code: failures % 2 ? "EBUSY" : "EPERM" }));
      }
      return fs.rename(from, to);
    }
  };
  const store = p.make({ io });
  await store.open();
  await store.save({ a: "1" });
  failures = 2;
  assert.equal((await store.save({ a: "2" })).ok, true, "a file held for a moment is waited for");
  assert.deepEqual((await p.make().open()).data, { a: "2" });
  // Held for good: the save fails, the last one stays whole, and the change
  // waits for the next save.
  failures = 1000;
  assert.equal((await store.save({ a: "3" })).ok, false);
  assert.deepEqual((await p.make().open()).data, { a: "2" });
  failures = 0;
  assert.equal((await store.save({})).ok, true);
  assert.deepEqual((await p.make().open()).data, { a: "3" });
  // A record the reader can't open at start: one save back.
  const q = await setup(root, "held-at-start");
  const first = q.make();
  await first.open();
  await first.save({ a: "1" });
  await first.save({ a: "2" });
  const index = JSON.parse(await fs.readFile(path.join(q.directory, "index.json"), "utf8"));
  const locked = { ...fs, readFile: (file, ...rest) => (path.basename(file) === index.records.a.file ? Promise.reject(Object.assign(new Error("in use"), { code: "EBUSY" })) : fs.readFile(file, ...rest)) };
  const opened = await q.make({ io: locked }).open();
  assert.deepEqual([opened.ok, opened.from, opened.data], [true, "previous", { a: "1" }]);
}

(async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "skoura-study-data-robust-"));
  try {
    const steps = await cutShortAtEveryStep(root);
    await damagedFiles(root);
    await fullDisk(root);
    await heldFiles(root);
    console.log(`Study records robustness tests passed (a save cut short at each of its ${steps} steps, damaged files, a full disk, held files)`);
  } finally {
    await fs.rm(root, { recursive: true, force: true }).catch(() => {});
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
