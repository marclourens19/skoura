"use strict";

// Automatic local backups (src/main/auto-backups.js), on a real temporary
// folder: one copy a day taken before the day's first save, the newest 7
// kept, damaged files skipped with a clear message, only plain dates read,
// and "Delete all local data" removing the folder. Also checks main.js wires
// it into the save queue, the deletion and trusted IPC.
const assert = require("assert");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { createAutoBackups, readRecord, localDay, KEEP_BACKUPS } = require("../src/main/auto-backups");
const { writeAtomicJsonFile } = require("../src/main/lifecycle");

const MAX_BYTES = 64 * 1024;
const DAMAGED = "This backup is damaged, so it can't be restored.";

function record(day, extra = {}) {
  return { schema: 1, savedAt: `${day}T21:14:00.000Z`, data: { "skoura-progress": JSON.stringify({ day }), ...extra } };
}

async function run() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "skoura-auto-backups-"));
  try {
    const dataFile = path.join(root, "study-desk-data.json");
    const directory = path.join(root, "backups");
    let clock = new Date(2026, 11, 1, 9, 0, 0);
    const backups = createAutoBackups({ directory, dataFile, maxBytes: MAX_BYTES, schema: 1, now: () => clock });
    const saveDay = async (day) => {
      const result = await backups.takeDailyBackup();
      assert.equal((await writeAtomicJsonFile(dataFile, record(day), MAX_BYTES)).ok, true);
      return result;
    };

    // A first launch has no data file yet: nothing to copy, no folder.
    assert.deepEqual(await backups.takeDailyBackup(), { skipped: "no data file yet" });
    await assert.rejects(fs.stat(directory), "no backups folder before there is data");

    // A damaged data file is never copied.
    await fs.writeFile(dataFile, "{ not json", "utf8");
    assert.deepEqual(await backups.takeDailyBackup(), { skipped: "no valid data file" });
    await fs.writeFile(dataFile, JSON.stringify({ schema: 9, data: {} }), "utf8");
    assert.deepEqual(await backups.takeDailyBackup(), { skipped: "no valid data file" }, "a file from a newer version is not copied");
    await assert.rejects(fs.stat(directory));

    // Ten days of study. Each day's copy is the file as it stood before that
    // day's first save, so it holds the previous day's data.
    await writeAtomicJsonFile(dataFile, record("2026-11-30"), MAX_BYTES);
    const days = [];
    for (let offset = 0; offset < 10; offset += 1) {
      clock = new Date(2026, 11, 1 + offset, 9, 0, 0);
      const today = localDay(clock);
      days.push(today);
      const first = await saveDay(today);
      assert.deepEqual(first, { ok: true, date: today }, `the first save on ${today} takes a backup`);
      clock = new Date(2026, 11, 1 + offset, 22, 0, 0);
      assert.deepEqual(await saveDay(today), { skipped: "already today" }, "a later save the same day takes none");
    }
    const listed = await backups.list();
    assert.equal(listed.length, KEEP_BACKUPS, "only the newest 7 are kept");
    assert.deepEqual(listed.map((item) => item.date), days.slice(-KEEP_BACKUPS).reverse(), "newest first");
    assert.ok(listed.every((item) => item.ok && item.keys === 1 && typeof item.savedAt === "string"));
    const newest = await backups.read(days.at(-1));
    assert.equal(newest.ok, true);
    assert.deepEqual(JSON.parse(newest.data["skoura-progress"]), { day: days.at(-2) }, "the copy holds the data from before that day's first save");
    assert.equal(newest.savedAt, `${days.at(-2)}T21:14:00.000Z`);

    // A new instance (the next launch) finds today's backup on disk and
    // doesn't take another.
    const relaunched = createAutoBackups({ directory, dataFile, maxBytes: MAX_BYTES, schema: 1, now: () => clock });
    assert.deepEqual(await relaunched.takeDailyBackup(), { skipped: "already today" });

    // Pruning only ever removes Skoura's own dated copies.
    await fs.writeFile(path.join(directory, "notes.txt"), "mine", "utf8");
    clock = new Date(2026, 11, 11, 9, 0, 0);
    await saveDay(localDay(clock));
    assert.equal(await fs.readFile(path.join(directory, "notes.txt"), "utf8"), "mine");
    assert.equal((await backups.list()).length, KEEP_BACKUPS);

    // A damaged backup is listed with a clear message and can't be read; the
    // others are unaffected.
    const damagedDay = (await backups.list())[2].date;
    await fs.writeFile(path.join(directory, `study-desk-${damagedDay}.json`), "{\"schema\":1,\"data\":", "utf8");
    const withDamage = await backups.list();
    const damaged = withDamage.find((item) => item.date === damagedDay);
    assert.deepEqual(damaged, { date: damagedDay, ok: false, error: DAMAGED, afterToday: false });
    assert.equal(withDamage.filter((item) => item.ok).length, KEEP_BACKUPS - 1);
    assert.deepEqual(await backups.read(damagedDay), { ok: false, error: DAMAGED });
    await fs.writeFile(path.join(directory, `study-desk-${damagedDay}.json`), JSON.stringify({ schema: 1, data: { key: 5 } }), "utf8");
    assert.deepEqual(await backups.read(damagedDay), { ok: false, error: DAMAGED }, "a value that isn't a string is damage too");

    // Only a plain date picks a file.
    for (const bad of ["../study-desk-data", "..\\..\\secret", "2026-12-1", "2026-12-01.json", "", null, 20261201]) {
      assert.deepEqual(await backups.read(bad), { ok: false, error: "That isn't an automatic backup." }, `rejects ${JSON.stringify(bad)}`);
    }
    assert.deepEqual(await backups.read("2020-01-01"), { ok: false, error: "That backup is no longer there." });

    // readRecord is the one shape check for both sides.
    assert.equal(readRecord("[]", 1), null);
    assert.equal(readRecord(JSON.stringify({ schema: 1, data: [] }), 1), null);
    assert.deepEqual(readRecord(JSON.stringify({ schema: 1, data: { a: "1" } }), 1), { schema: 1, savedAt: null, data: { a: "1" } });

    // "Delete all local data" removes the folder. The first save after it,
    // the same day, doesn't start the folder again; the next day's does.
    await backups.removeAll();
    await assert.rejects(fs.stat(directory), "the backups folder is gone");
    assert.deepEqual(await backups.list(), []);
    await writeAtomicJsonFile(dataFile, { schema: 1, savedAt: null, data: {} }, MAX_BYTES);
    assert.deepEqual(await backups.takeDailyBackup(), { skipped: "already today" });
    await assert.rejects(fs.stat(directory));
    clock = new Date(2026, 11, 12, 9, 0, 0);
    assert.equal((await backups.takeDailyBackup()).ok, true);

    // A disk that refuses the copy never throws into the save, and leaves no
    // temporary file behind.
    const removed = [];
    const failingIo = {
      ...fs,
      stat: fs.stat,
      readFile: fs.readFile,
      readdir: fs.readdir,
      mkdir: fs.mkdir,
      writeFile: async () => { throw Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" }); },
      rename: fs.rename,
      rm: async (file, options) => { removed.push(file); return fs.rm(file, options); }
    };
    const failing = createAutoBackups({ directory: path.join(root, "full"), dataFile, maxBytes: MAX_BYTES, schema: 1, io: failingIo, now: () => clock });
    const refused = await failing.takeDailyBackup();
    assert.equal(refused.ok, false);
    assert.match(refused.error, /ENOSPC/);
    assert.ok(removed.some((file) => file.endsWith(".tmp")), "the temporary copy is cleaned up");

    // An oversized data file is skipped rather than copied.
    const tiny = createAutoBackups({ directory: path.join(root, "tiny"), dataFile, maxBytes: 8, schema: 1, now: () => clock });
    assert.deepEqual(await tiny.takeDailyBackup(), { skipped: "no valid data file" });
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }

  // main.js: the copy is made from the study records as they stand, inside
  // their save queue before a save writes (study-data-store-unit.js checks
  // the store's side), "Delete all local data" removes the folder, and the
  // page reaches the backups only through trusted IPC.
  const main = (await fs.readFile(path.join(__dirname, "../src/main/main.js"), "utf8")).replace(/\r\n/g, "\n");
  const wiring = main.slice(main.indexOf("const autoBackups = createAutoBackups("), main.indexOf("// The learner's notebook"));
  assert.ok(wiring.includes("readCurrent: () => studyData.snapshotText()"), "the copy is made from the study records");
  assert.ok(/studyData\.setBeforeWrite\(async \(\) => \{\n\s+const backup = await autoBackups\.takeDailyBackup\(\)/.test(wiring), "the save queue takes the daily backup");
  const clearAll = main.slice(main.indexOf("async function clearAllLocalData()"), main.indexOf("function requestAnkiStore"));
  assert.ok(clearAll.includes("autoBackups.removeAll()"), "Delete all local data removes the backups");
  assert.ok(clearAll.includes("studyData.removeAll()"), "and the study records");
  assert.ok(clearAll.indexOf("studyData.pause()") < clearAll.indexOf("autoBackups.removeAll()"), "saving is paused before the backups are removed");
  for (const channel of ["auto-backups-list", "auto-backup-read"]) {
    assert.ok(main.includes(`handleTrusted("${channel}"`), `${channel} goes through handleTrusted`);
    assert.ok(!main.includes(`ipcMain.handle("${channel}"`), `${channel} is never an untrusted handler`);
  }
  const preload = await fs.readFile(path.join(__dirname, "../src/main/preload.js"), "utf8");
  assert.ok(preload.includes('ipcRenderer.invoke("auto-backups-list")') && preload.includes('ipcRenderer.invoke("auto-backup-read"'));

  // Saves that overlap on the day's first save share one attempt: every one
  // reports the copy, exactly one valid file is made, and no temp file is
  // left. Overlapping attempts used to collide on one temporary name.
  const raceRoot = await fs.mkdtemp(path.join(os.tmpdir(), "skoura-auto-backups-race-"));
  try {
    const raceData = path.join(raceRoot, "study-desk-data.json");
    await fs.writeFile(raceData, JSON.stringify(record("2026-12-02")), "utf8");
    const raced = createAutoBackups({ directory: path.join(raceRoot, "backups"), dataFile: raceData, maxBytes: MAX_BYTES, schema: 1, now: () => new Date(2026, 11, 3, 9) });
    const outcomes = await Promise.all(Array.from({ length: 25 }, () => raced.takeDailyBackup()));
    assert.ok(outcomes.every((outcome) => outcome.ok === true), JSON.stringify(outcomes).slice(0, 400));
    assert.deepEqual(await fs.readdir(path.join(raceRoot, "backups")), ["study-desk-2026-12-03.json"]);
    assert.equal((await raced.read("2026-12-03")).ok, true);
    assert.deepEqual(await raced.takeDailyBackup(), { skipped: "already today" }, "later saves that day cost nothing");
  } finally {
    await fs.rm(raceRoot, { recursive: true, force: true });
  }

  // A backup holding "__proto__" as a key is read as plain data.
  const protoRoot = await fs.mkdtemp(path.join(os.tmpdir(), "skoura-auto-backups-proto-"));
  try {
    await fs.mkdir(path.join(protoRoot, "backups"));
    await fs.writeFile(path.join(protoRoot, "backups", "study-desk-2026-12-01.json"), '{"schema":1,"data":{"__proto__":"{}","polluted":"yes"}}', "utf8");
    const proto = await createAutoBackups({ directory: path.join(protoRoot, "backups"), dataFile: path.join(protoRoot, "d.json"), maxBytes: MAX_BYTES, schema: 1 }).read("2026-12-01");
    assert.equal(proto.ok, true);
    assert.equal(Object.prototype.hasOwnProperty.call(proto.data, "__proto__"), true);
    assert.equal({}.polluted, undefined, "no prototype was changed");
  } finally {
    await fs.rm(protoRoot, { recursive: true, force: true });
  }

  // The privacy notice says so.
  const privacy = (await fs.readFile(path.join(__dirname, "../docs/PRIVACY.md"), "utf8")).replace(/\s+/g, " ");
  assert.ok(privacy.includes("automatic copy of your data from each of the last 7 days"), "the privacy notice describes the backups");
  assert.ok(privacy.includes("never leave this PC") && privacy.includes("Delete all local data** removes them too"));

  process.stdout.write("Automatic backup tests passed (daily copy, 7 kept, damaged files, path guard, delete all)\n");
}

run().catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  process.exitCode = 1;
});
