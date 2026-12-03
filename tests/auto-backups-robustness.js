"use strict";

// Automatic backups when the PC's clock, time zone or folders change under
// them (src/main/auto-backups.js). Skoura can only know the date from the PC
// clock, so what must always hold is: nothing crashes or throws into a save,
// the copy just taken is never thrown away, nothing is overwritten, and a
// copy dated after today is flagged so the learner isn't misled.
const assert = require("assert");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { createAutoBackups, KEEP_BACKUPS } = require("../src/main/auto-backups");
const { writeAtomicJsonFile } = require("../src/main/lifecycle");

const MAX_BYTES = 1024 * 1024;
const at = (year, month, day, hour = 9) => new Date(year, month - 1, day, hour, 0, 0);
const dataRecord = (label) => ({ schema: 1, savedAt: new Date().toISOString(), data: { "skoura-progress": JSON.stringify({ label }) } });

async function setup(root, name = "profile") {
  const userData = path.join(root, name);
  await fs.mkdir(userData, { recursive: true });
  const dataFile = path.join(userData, "study-desk-data.json");
  const directory = path.join(userData, "backups");
  const clock = { now: at(2026, 12, 4) };
  const backups = createAutoBackups({ directory, dataFile, maxBytes: MAX_BYTES, schema: 1, now: () => clock.now });
  const save = async (label) => {
    const result = await backups.takeDailyBackup();
    assert.equal((await writeAtomicJsonFile(dataFile, dataRecord(label), MAX_BYTES)).ok, true);
    return result;
  };
  await writeAtomicJsonFile(dataFile, dataRecord("start"), MAX_BYTES);
  return { userData, dataFile, directory, clock, backups, save };
}

const dates = async (backups) => (await backups.list()).map((item) => item.date);

async function clockTests(root) {
  // A week of normal use, 4 to 10 December.
  const p = await setup(root, "clock");
  for (let day = 4; day <= 10; day += 1) {
    p.clock.now = at(2026, 12, day);
    await p.save(`dec-${day}`);
  }
  assert.equal((await p.backups.list()).length, KEEP_BACKUPS);

  // The clock is set back to 1 November. The copy taken then holds the newest
  // data, so it must survive even though its date sorts oldest.
  p.clock.now = at(2026, 11, 1);
  const back = await p.save("nov-1");
  assert.deepEqual(back, { ok: true, date: "2026-11-01" });
  let listed = await p.backups.list();
  assert.ok(listed.some((item) => item.date === "2026-11-01"), "the copy taken after the clock went back is kept");
  assert.equal(listed.length, KEEP_BACKUPS + 1, "the 7 dated later are kept too: nothing is lost");
  assert.ok(listed.filter((item) => item.date > "2026-11-01").every((item) => item.afterToday === true), "copies dated after today are flagged");
  assert.equal(listed.find((item) => item.date === "2026-11-01").afterToday, false);

  // The next day with the clock still wrong: the newer copy replaces the
  // older wrong-clock one, and the folder doesn't grow.
  p.clock.now = at(2026, 11, 2);
  await p.save("nov-2");
  listed = await p.backups.list();
  assert.deepEqual(listed.map((item) => item.date).slice(-1), ["2026-11-02"]);
  assert.ok(!listed.some((item) => item.date === "2026-11-01"));
  assert.equal(listed.length, KEEP_BACKUPS + 1);

  // The clock is put right on 11 December: back to the newest 7.
  p.clock.now = at(2026, 12, 11);
  await p.save("dec-11");
  assert.deepEqual(await dates(p.backups), ["2026-12-11", "2026-12-10", "2026-12-09", "2026-12-08", "2026-12-07", "2026-12-06", "2026-12-05"]);
  assert.ok((await p.backups.list()).every((item) => item.afterToday === false));

  // The clock jumps a year ahead for one day, then back.
  p.clock.now = at(2027, 12, 12);
  assert.deepEqual(await p.save("future"), { ok: true, date: "2027-12-12" });
  p.clock.now = at(2026, 12, 12);
  assert.deepEqual(await p.save("dec-12"), { ok: true, date: "2026-12-12" });
  listed = await p.backups.list();
  assert.equal(listed.length, KEEP_BACKUPS);
  assert.equal(listed[0].date, "2027-12-12");
  assert.equal(listed[0].afterToday, true, "the year-ahead copy is flagged once the clock is right");
  assert.ok(listed.some((item) => item.date === "2026-12-12"), "today's copy is kept");

  // Moving the clock back within the same day, or across midnight and back,
  // never takes a second copy for a day or overwrites one.
  const before = await fs.readFile(path.join(p.directory, "study-desk-2026-12-12.json"), "utf8");
  p.clock.now = at(2026, 12, 12, 23);
  assert.deepEqual(await p.save("late"), { skipped: "already today" });
  p.clock.now = at(2026, 12, 13, 0);
  assert.equal((await p.save("after-midnight")).ok, true);
  p.clock.now = at(2026, 12, 12, 23);
  assert.deepEqual(await p.save("back-before-midnight"), { skipped: "already today" });
  assert.equal(await fs.readFile(path.join(p.directory, "study-desk-2026-12-12.json"), "utf8"), before, "a day's copy is never overwritten");

  // Odd but valid clocks don't break the names.
  for (const odd of [at(1999, 1, 1), at(2099, 12, 31)]) {
    p.clock.now = odd;
    const result = await p.save("odd");
    assert.ok(result.ok === true || result.skipped, `a clock at ${odd.getFullYear()} is handled`);
  }
  assert.ok((await p.backups.list()).every((item) => item.ok));

  // A clock the system can't read (an invalid date) never throws into a save.
  p.clock.now = new Date(Number.NaN);
  const invalid = await p.backups.takeDailyBackup();
  assert.equal(invalid.ok, false);
  assert.ok((await p.backups.list()).every((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.date)), "no oddly named file is written");
}

// Travelling across time zones: the same moment is a different date in
// Tokyo and Los Angeles. Each process run takes its own dated copy, and none
// is overwritten. Electron reads the zone at start-up, like these processes.
async function timeZoneTests(root) {
  const userData = path.join(root, "zones");
  await fs.mkdir(userData, { recursive: true });
  const dataFile = path.join(userData, "study-desk-data.json");
  await writeAtomicJsonFile(dataFile, dataRecord("zones"), MAX_BYTES);
  const run = (tz, iso) => {
    const script = `
      const { createAutoBackups } = require(${JSON.stringify(path.resolve(__dirname, "../src/main/auto-backups"))});
      const backups = createAutoBackups({ directory: ${JSON.stringify(path.join(userData, "backups"))}, dataFile: ${JSON.stringify(dataFile)}, maxBytes: ${MAX_BYTES}, schema: 1, now: () => new Date(${JSON.stringify(iso)}) });
      backups.takeDailyBackup().then((result) => process.stdout.write(JSON.stringify(result)));
    `;
    const child = spawnSync(process.execPath, ["-e", script], { env: { ...process.env, TZ: tz }, encoding: "utf8" });
    assert.equal(child.status, 0, child.stderr);
    return JSON.parse(child.stdout);
  };
  // 23:30 UTC on 3 December: already 4 December in Tokyo.
  assert.deepEqual(run("Asia/Tokyo", "2026-12-03T23:30:00Z"), { ok: true, date: "2026-12-04" });
  assert.deepEqual(run("America/Los_Angeles", "2026-12-03T23:30:00Z"), { ok: true, date: "2026-12-03" });
  // Flying back to Tokyo the same moment: 4 December is already taken.
  assert.deepEqual(run("Asia/Tokyo", "2026-12-03T23:45:00Z"), { skipped: "already today" });
  // The widest gap there is: UTC+14 and UTC-11 on the same moment.
  assert.deepEqual(run("Pacific/Kiritimati", "2026-12-05T10:30:00Z"), { ok: true, date: "2026-12-06" });
  const tokyoCopy = await fs.readFile(path.join(userData, "backups", "study-desk-2026-12-04.json"), "utf8");
  await writeAtomicJsonFile(dataFile, dataRecord("changed since"), MAX_BYTES);
  assert.deepEqual(run("Pacific/Pago_Pago", "2026-12-05T10:30:00Z"), { skipped: "already today" }, "a date already taken elsewhere is skipped, not overwritten");
  assert.equal(await fs.readFile(path.join(userData, "backups", "study-desk-2026-12-04.json"), "utf8"), tokyoCopy);
  const names = (await fs.readdir(path.join(userData, "backups"))).sort();
  assert.deepEqual(names, ["study-desk-2026-12-03.json", "study-desk-2026-12-04.json", "study-desk-2026-12-06.json"]);
}

async function folderTests(root) {
  // A Windows user name or folder with spaces and Japanese characters.
  const p = await setup(root, "ジョシュ の Skoura データ");
  p.clock.now = at(2026, 12, 4);
  assert.equal((await p.save("unicode")).ok, true);
  p.clock.now = at(2026, 12, 5);
  assert.equal((await p.save("unicode-2")).ok, true);
  const original = await p.backups.read("2026-12-05");
  assert.equal(original.ok, true);

  // The whole data folder moved (a new PC, a restored Windows profile): the
  // backups travel with it, since nothing in them names a path.
  const moved = path.join(root, "moved", "AppData Roaming", "nipponquest-study-desk");
  await fs.mkdir(path.dirname(moved), { recursive: true });
  await fs.rename(p.userData, moved);
  const there = createAutoBackups({ directory: path.join(moved, "backups"), dataFile: path.join(moved, "study-desk-data.json"), maxBytes: MAX_BYTES, schema: 1, now: () => at(2026, 12, 5) });
  assert.deepEqual((await there.list()).map((item) => item.date), ["2026-12-05", "2026-12-04"]);
  assert.deepEqual((await there.read("2026-12-05")).data, original.data, "a moved backup reads back the same");
  for (const file of await fs.readdir(path.join(moved, "backups"))) {
    const text = await fs.readFile(path.join(moved, "backups", file), "utf8");
    assert.ok(!text.includes(root.replace(/\\/g, "\\\\")) && !text.includes(root), "a backup holds no folder path");
  }
  // The old place is gone: the running instance there copes.
  assert.deepEqual(await p.backups.list(), []);
  p.clock.now = at(2026, 12, 6);
  assert.deepEqual(await p.backups.takeDailyBackup(), { skipped: "no data file yet" });

  // The learner deletes or renames the backups folder while Skoura runs: the
  // next day starts it again.
  const q = await setup(root, "deleted-folder");
  q.clock.now = at(2026, 12, 4);
  await q.save("one");
  await fs.rename(q.directory, path.join(q.userData, "my old backups"));
  assert.deepEqual(await q.backups.list(), []);
  q.clock.now = at(2026, 12, 5);
  assert.equal((await q.save("two")).ok, true);
  assert.deepEqual(await dates(q.backups), ["2026-12-05"]);
  assert.ok((await fs.readdir(path.join(q.userData, "my old backups"))).length === 1, "the renamed folder is left alone");

  // A file sits where the backups folder should be: the save goes on, and the
  // list reports a problem instead of crashing.
  const r = await setup(root, "file-in-the-way");
  await fs.writeFile(r.directory, "not a folder", "utf8");
  r.clock.now = at(2026, 12, 4);
  const blocked = await r.save("blocked");
  assert.equal(blocked.ok, false, "the backup reports the problem");
  assert.equal(JSON.parse(JSON.parse(await fs.readFile(r.dataFile, "utf8")).data["skoura-progress"]).label, "blocked", "the learner's save still happened");
  await assert.rejects(r.backups.list(), "the list fails cleanly; main.js turns it into a message");

  // A folder named like a backup is listed as damaged and never read; it
  // doesn't stop the copy for another day.
  const s = await setup(root, "folder-named-like-a-backup");
  await fs.mkdir(path.join(s.directory, "study-desk-2026-12-03.json"), { recursive: true });
  assert.deepEqual(await s.backups.list(), [{ date: "2026-12-03", ok: false, error: "This backup is damaged, so it can't be restored.", afterToday: false }]);
  assert.deepEqual(await s.backups.read("2026-12-03"), { ok: false, error: "This backup is damaged, so it can't be restored." });
  s.clock.now = at(2026, 12, 4);
  assert.equal((await s.save("next")).ok, true);

  // A backup copied in from elsewhere (another PC) is read like any other;
  // what it may hold is still checked by readBackup in the page.
  const t = await setup(root, "copied-in");
  await fs.mkdir(t.directory, { recursive: true });
  await fs.writeFile(path.join(t.directory, "study-desk-2026-12-01.json"), JSON.stringify(dataRecord("other-pc")), "utf8");
  assert.equal((await t.backups.read("2026-12-01")).ok, true);
}

async function run() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "skoura-auto-backups-robust-"));
  try {
    await clockTests(root);
    await timeZoneTests(root);
    await folderTests(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
  process.stdout.write("Automatic backup robustness tests passed (clock back and forward, time zones, moved and odd folders)\n");
}

run().catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  process.exitCode = 1;
});
