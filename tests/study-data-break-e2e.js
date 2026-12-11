"use strict";

// Breaking the study records' saving in the real app, on the ten-year
// learner (src/main/study-data-store.js, persistence.js). Run by
// tests/run-study-data-break.js, which starts Skoura on one throwaway profile
// for each phase:
//
//   --first-run   a profile written by an earlier version (one data file):
//                 its records move in, the file is left untouched; saves send
//                 and write only what changed; an earlier version's backup
//                 and an automatic backup restore through the new saving
//   --kill        a save is held after its record is written, and the runner
//                 kills Skoura there
//   --after-kill  the records open whole; a full disk and a held file: the
//                 "couldn't save" note behaves as before, nothing is lost
//   --hand-over   Skoura is running when it is started again (--second): the
//                 second start hands over and touches nothing; then Delete
//                 all data leaves nothing behind

const crypto = require("crypto");
const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const { spawn } = require("child_process");
const { app, BrowserWindow, session } = require("electron");
const { PROFILE_ENV } = require("./support/electron-profile");
const { check, until, delay, js, start, skouraWindow, report } = require("./support/notes-app");

const phase = (process.argv.find((arg) => arg.startsWith("--")) || "--first-run").slice(2);
const profile = process.env[PROFILE_ENV];
const STORE = path.join(profile, "study-data");
const SINGLE = path.join(profile, "study-desk-data.json");
const DECK = "skoura-vocab-srs-v1";
const sha = (file) => crypto.createHash("sha1").update(fs.readFileSync(file)).digest("hex");
// Read before Skoura starts, so nothing of its own can have touched it.
const singleBefore = fs.existsSync(SINGLE) ? { sha: sha(SINGLE), record: JSON.parse(fs.readFileSync(SINGLE, "utf8")) } : null;

start();
if (phase === "second") {
  // main.js finds Skoura running, hands this start over and quits; nothing
  // else may happen here.
  return;
}

// The records as the index on disk names them, each checked; null if any
// is missing or doesn't match.
function onDisk() {
  try {
    const index = JSON.parse(fs.readFileSync(path.join(STORE, "index.json"), "utf8"));
    const data = {};
    for (const [key, entry] of Object.entries(index.records)) {
      const text = fs.readFileSync(path.join(STORE, entry.file), "utf8");
      if (crypto.createHash("sha1").update(text, "utf8").digest("hex") !== entry.sha1) return null;
      data[key] = text;
    }
    return { index, data };
  } catch {
    return null;
  }
}
const answersIn = (text) => (text ? JSON.parse(text).log.length : 0);
const diskAnswers = () => answersIn(onDisk()?.data[DECK]);
const pageAnswers = "return readRecord(VOCAB_SRS_KEY, VocabSrs.normalise).log.length;";

// What the page sends to be saved: every record ("data"), or the records
// that changed ("changes").
const WATCH_SENDS = String.raw`
  if (!window.__sends) {
    window.__sends = [];
    const build = persistPayload;
    window.persistPayload = function () {
      const payload = build();
      window.__sends.push({ kind: payload.changes ? "changes" : "data", keys: Object.keys(payload.changes || payload.data), chars: Object.values(payload.changes || payload.data).reduce((sum, text) => sum + (text ? text.length : 0), 0) });
      return payload;
    };
  }
  return true;`;

// Rates `count` Vocab cards Good.
const rate = (count) => String.raw`
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
  await showView("vocab");
  const settings = loadJson(VOCAB_DECK_SETTINGS_KEY, {});
  if (settings.newPerDay !== 50) saveJson(VOCAB_DECK_SETTINGS_KEY, { ...settings, newPerDay: 50, maxReviews: 9999 });
  setVocabMode("dictionary");
  setVocabMode("decks");
  document.querySelector("#vocabDeckStudy").click();
  const press = (key) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  for (let card = 0; card < ${count}; card += 1) {
    if (!document.querySelector("#vocabStudyCard")) return card;
    press(" ");
    press("3");
    await new Promise((done) => setTimeout(done, 0));
  }
  return ${count};`;

// One more answer in the deck's log, kept and saved the way a rating is
// (readRecord / writeRecord), for when the deck has no card left today.
const addAnswer = String.raw`
  const deck = readRecord(VOCAB_SRS_KEY, VocabSrs.normalise);
  deck.log.push({ ...deck.log.at(-1), at: Date.now() });
  return writeRecord(VOCAB_SRS_KEY, deck) ? 1 : 0;`;

// Every record the page keeps, as local storage holds it.
const pageRecords = "return Object.fromEntries(PERSIST_KEYS.map((key) => [key, localStorage.getItem(key)]).filter(([, text]) => text !== null));";
// A save the page has waiting goes out first; a record changed without
// being sent would still differ.
async function diskMatchesPage(page, label) {
  const flushed = await js(page, "return await flushPersistToDisk();");
  check(flushed?.ok, `${label}: the page's waiting save goes through${flushed?.ok ? "" : ` (${JSON.stringify(flushed)})`}`);
  const local = await js(page, "writeKeptRecords(); " + pageRecords);
  const disk = onDisk();
  const keys = [...new Set([...Object.keys(local), ...Object.keys(disk?.data || {})])];
  const differ = disk ? keys.filter((key) => disk.data[key] !== local[key]) : ["(no whole index)"];
  check(!differ.length, `${label}: the records on disk are exactly the page's${differ.length ? ` (differ: ${differ.join(", ")})` : ""}`);
}

async function ready() {
  const main = await skouraWindow();
  const page = main.webContents;
  await js(page, "await showView('vocab'); return true;");
  await js(page, WATCH_SENDS);
  return { main, page };
}

async function reloaded(main) {
  const page = main.webContents;
  await until(() => !page.isLoading() && js(page, "return Boolean(document.getElementById('notesNav')) && typeof readRecord === 'function';"), "Skoura's page again", 30000);
  await js(page, "document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close()); await window.desktop.setKeepRunningInTray(false); await showView('vocab'); return true;");
  await js(page, WATCH_SENDS);
}

// The file system's writes into the study records' folder, as a test sets them.
let storeWrites = null;
const realWriteFile = fsp.writeFile;
fsp.writeFile = function (file, ...rest) {
  if (storeWrites && typeof file === "string" && path.resolve(file).startsWith(STORE + path.sep)) return storeWrites(file, ...rest);
  return realWriteFile.call(this, file, ...rest);
};

async function firstRun() {
  check(singleBefore && !fs.existsSync(STORE), "the profile was written by an earlier version: one data file, no study records folder");
  const { main, page } = await ready();
  const disk = onDisk();
  check(disk, "the records moved in");
  // The page may have saved its start-up changes already; today's automatic
  // backup, below, is the set as it moved in.
  check(disk && Object.keys(singleBefore.record.data).every((key) => typeof disk.data[key] === "string"), "every record moved in");
  check(disk?.index.single === singleBefore.record.savedAt, "the index remembers which save of the data file it moved in");
  check(sha(SINGLE) === singleBefore.sha, "the data file is left exactly as it was");
  const before = await js(page, pageAnswers);
  check(before === answersIn(singleBefore.record.data[DECK]), `the page holds the learner's ${before} answers`);

  // An earlier version's backup (no notes in it), made now.
  await js(page, "window.__oldBackup = await buildBackup(); delete window.__oldBackup.notes; return true;");

  // Saves send and write only what changed.
  check(await js(page, rate(3)) === 3, "three cards rated");
  const saved = await js(page, "return await flushPersistToDisk();");
  check(saved?.ok, "the save went through");
  const sends = await js(page, "return window.__sends;");
  check(sends.length > 0 && sends.every((send) => send.kind === "changes"), `every save sent only changes (${sends.map((send) => send.kind).join(", ")})`);
  const sentKeys = [...new Set(sends.flatMap((send) => send.keys))];
  check(sentKeys.includes(DECK) && sentKeys.length <= 4, `only the records the answers changed were sent (${sentKeys.join(", ")})`);
  check(diskAnswers() === before + 3, "the three answers are on disk");
  await diskMatchesPage(page, "after the answers");
  check(sha(SINGLE) === singleBefore.sha, "the data file is still untouched");
  const recordFiles = fs.readdirSync(STORE).filter((name) => name.endsWith(".txt")).length;
  check(recordFiles <= Object.keys(onDisk().data).length + 4, `old record files are removed (${recordFiles} files)`);

  // Today's automatic backup is the whole set as it was before the first save.
  const today = await js(page, "return localDateKey();");
  const listed = await js(page, "return await window.desktop.listAutoBackups();");
  check(listed?.ok && listed.backups.some((backup) => backup.date === today), "today's automatic backup was taken");
  const auto = await js(page, `return await window.desktop.readAutoBackup(${JSON.stringify(today)});`);
  const autoDiffer = auto?.ok ? [...new Set([...Object.keys(auto.data), ...Object.keys(singleBefore.record.data)])].filter((key) => auto.data[key] !== singleBefore.record.data[key]) : ["(unreadable)"];
  check(!autoDiffer.length, `and holds the whole set from before the day's first save: every record exactly as it moved in${autoDiffer.length ? ` (differ: ${autoDiffer.join(", ")})` : ""}`);

  // The earlier version's backup restores through the new saving.
  const restored = await js(page, "const { restore, error } = readBackup(JSON.stringify(window.__oldBackup)); if (error) return error; const result = await applyBackupRestore(restore); return result.ok;");
  check(restored === true, `an earlier version's backup restores (${restored})`);
  page.reload();
  await reloaded(main);
  check(await js(page, pageAnswers) === before, "the page holds the backup's answers");
  check(diskAnswers() === before, "and so does the disk");
  await diskMatchesPage(page, "after restoring a backup");

  // An automatic backup restores the same way.
  check(await js(page, rate(2)) === 2, "two more cards rated");
  await js(page, "return await flushPersistToDisk();");
  check(diskAnswers() === before + 2, "they are on disk");
  const autoRestored = await js(page, `
    const backup = await window.desktop.readAutoBackup(${JSON.stringify(today)});
    const { restore, error } = readBackup(JSON.stringify(automaticBackupPayload(backup)));
    if (error) return error;
    const result = await applyBackupRestore(restore, { keep: AUTO_BACKUP_KEEPS });
    return result.ok;`);
  check(autoRestored === true, `the automatic backup restores (${autoRestored})`);
  page.reload();
  await reloaded(main);
  check(await js(page, pageAnswers) === before && diskAnswers() === before, "page and disk hold the automatic backup's answers");
  await diskMatchesPage(page, "after restoring an automatic backup");
  check(sha(SINGLE) === singleBefore.sha, "the data file was never written");
  if (report("Study records break-it, first run")) return;
  main.close();
}

async function kill() {
  const { page } = await ready();
  check(await js(page, rate(2)) === 2, "two cards rated");
  check((await js(page, "return await flushPersistToDisk();"))?.ok, "and saved");
  const confirmed = diskAnswers();
  await js(page, "writeKeptRecords(); return true;");
  session.defaultSession.flushStorageData();
  await delay(500);
  fs.writeFileSync(path.join(profile, "confirmed-answers.txt"), String(confirmed));
  // The next save writes its record, then holds before the index: the
  // runner kills Skoura there.
  storeWrites = (file, ...rest) => {
    if (file.endsWith(".tmp")) {
      process.stdout.write("SAVE HELD\n");
      return new Promise(() => {});
    }
    return realWriteFile(file, ...rest);
  };
  check(await js(page, rate(1)) === 1, "one more card rated");
  await js(page, "void flushPersistToDisk(); return true;");
  await delay(60000);
  check(false, "Skoura was killed during the save");
  report("Study records break-it, killed");
}

async function afterKill() {
  const confirmed = Number(fs.readFileSync(path.join(profile, "confirmed-answers.txt"), "utf8"));
  const { main, page } = await ready();
  const disk = onDisk();
  check(disk, "after the kill, the records open whole");
  const onDiskNow = diskAnswers();
  check(onDiskNow === confirmed || onDiskNow === confirmed + 1, `the deck on disk is the save before the kill or the one held (${onDiskNow}, confirmed ${confirmed})`);
  check(await js(page, pageAnswers) >= confirmed, "the page holds every answer that was saved");
  const named = new Set(Object.values(disk.index.records).map((entry) => entry.file));
  try {
    Object.values(JSON.parse(fs.readFileSync(path.join(STORE, "index.previous.json"), "utf8")).records).forEach((entry) => named.add(entry.file));
  } catch {}
  check(fs.readdirSync(STORE).filter((name) => name.endsWith(".txt") && !named.has(name)).length === 0, "the record the killed save wrote is removed");
  check(fs.readdirSync(STORE).filter((name) => name.endsWith(".tmp")).length === 0, "nothing half made is left");
  check(await js(page, addAnswer) === 1, "an answer made after starting again");
  check((await js(page, "return await flushPersistToDisk();"))?.ok, "saving works again");
  await diskMatchesPage(page, "after the kill");

  // A full disk: one failed save stays quiet, the next shows the note, and
  // the answer goes to disk once there is room; nothing is lost.
  const notice = "return !elements.saveFailureNotice.hidden;";
  const kept = diskAnswers();
  storeWrites = () => Promise.reject(Object.assign(new Error("ENOSPC: no space left on device, write"), { code: "ENOSPC" }));
  check(await js(page, addAnswer) === 1, "an answer made with the disk full");
  check((await js(page, "return await flushPersistToDisk();"))?.ok === false, "the save fails");
  check(await js(page, notice) === false, "one failed save shows no note");
  check((await js(page, "return await flushPersistToDisk();"))?.ok === false, "the save fails again");
  check(await js(page, notice) === true, "a save that keeps failing shows the note");
  check(diskAnswers() === kept && onDisk(), "the disk still holds the last save, whole");
  storeWrites = null;
  check((await js(page, "return await flushPersistToDisk();"))?.ok, "with room again, the save goes through");
  check(await js(page, notice) === false, "and the note goes");
  check(diskAnswers() === kept + 1, "the answer made with the disk full is on disk");
  await diskMatchesPage(page, "after the full disk");

  // A file held by another program (a virus scanner, a backup tool): the
  // save waits, fails quietly, and the next try saves everything.
  const beforeHeld = diskAnswers();
  const heldIndex = fs.readFileSync(path.join(STORE, "index.json"), "utf8");
  const holder = spawn("powershell.exe", ["-NoProfile", "-Command",
    `$f = [System.IO.File]::Open('${path.join(STORE, "index.json").replace(/'/g, "''")}', 'Open', 'Read', 'None'); Write-Output HELD; Start-Sleep -Seconds 4; $f.Close()`], { stdio: ["ignore", "pipe", "inherit"] });
  let holderOut = "";
  holder.stdout.on("data", (chunk) => { holderOut += chunk; });
  const holderDone = new Promise((resolve) => holder.on("exit", resolve));
  await until(() => holderOut.includes("HELD"), "the index held", 15000);
  check(await js(page, addAnswer) === 1, "an answer made with the index held");
  check((await js(page, "return await flushPersistToDisk();"))?.ok === false, "the save can't replace the held index");
  check(await js(page, notice) === false, "one failed save shows no note");
  await holderDone;
  check(fs.readFileSync(path.join(STORE, "index.json"), "utf8") === heldIndex, "the held index was left as it was");
  await until(() => diskAnswers() === beforeHeld + 1, "the retry after the file is let go", 20000);
  check(true, "once the file is let go, the retry saves the answer");
  check(await js(page, notice) === false, "and no note was shown");
  await diskMatchesPage(page, "after the held file");
  if (report("Study records break-it, after the kill")) return;
  main.close();
}

async function handOver() {
  const { main, page } = await ready();
  main.hide();
  const answers = await js(page, pageAnswers);
  process.stdout.write("READY\n");
  await until(() => fs.existsSync(path.join(profile, "second-done.txt")), "the second start", 120000);
  await until(() => main.isVisible(), "Skoura's window shown by the second start", 10000);
  check(true, "the second start showed the running Skoura's window");
  check(BrowserWindow.getAllWindows().filter((win) => win.webContents.getURL().includes("index.html")).length === 1, "still one Skoura window");
  check(await js(page, pageAnswers) === answers, "nothing changed in the page");
  check(await js(page, addAnswer) === 1, "an answer made after the second start");
  check((await js(page, "return await flushPersistToDisk();"))?.ok, "and saved");
  await diskMatchesPage(page, "after the second start");

  // Delete all data: no record, backup or data file is left, nor where
  // Notes' own window was last placed.
  const notesPlace = path.join(profile, "notes-window-state.json");
  fs.writeFileSync(notesPlace, JSON.stringify({ x: 40, y: 40, width: 600, height: 700, maximized: false }));
  await js(page, String.raw`
    window.__beforeDelete = true;
    elements.deleteAllDataAcknowledgement.value = "DELETE";
    elements.deleteAllDataAcknowledgement.dispatchEvent(new Event("input", { bubbles: true }));
    elements.confirmDeleteAllData.click();
    return true;`);
  // The empty index, or (if the reloaded page saved already) the empty index
  // one save back.
  const previousEmpty = () => {
    try {
      return Object.keys(JSON.parse(fs.readFileSync(path.join(STORE, "index.previous.json"), "utf8")).records).length === 0;
    } catch {
      return false;
    }
  };
  const emptied = await until(() => !fs.existsSync(SINGLE) && onDisk()
    && ((Object.keys(onDisk().data).length === 0 && fs.readdirSync(STORE).every((name) => name.startsWith("index"))) || previousEmpty()),
  "the records deleted", 20000).then(() => true, () => false);
  check(emptied, `Delete all data leaves an empty index and no record files (${fs.readdirSync(STORE).join(", ")})`);
  check(!fs.existsSync(SINGLE), "the earlier version's data file is gone");
  check(!fs.existsSync(notesPlace), "where Notes' window was placed is gone");
  check(!fs.existsSync(path.join(profile, "backups")) || fs.readdirSync(path.join(profile, "backups")).length === 0, "the automatic backups are gone");
  await until(() => js(page, "return !window.__beforeDelete;").catch(() => false), "the page reloaded after deleting", 20000);
  await reloaded(main);
  // The reloaded page starts as a new learner's would (it saves its own
  // start-up records); nothing of the learner's comes back.
  const after = onDisk();
  const learner = ["skoura-vocab-srs-v1", "japanese-kanji-practice-v1", "skoura-daily-snapshot-v1", "kana-game-progress-v1"].filter((key) => after?.data[key] && key !== DECK);
  check(after && diskAnswers() === 0 && !learner.length, `nothing of the learner's is back on disk after the reload${learner.length ? ` (${learner.join(", ")})` : ""}`);
  await diskMatchesPage(page, "after Delete all data");
  check(await js(page, pageAnswers) === 0, "the page starts empty");
  if (report("Study records break-it, hand-over and delete")) return;
  app.quit();
}

const phases = { "first-run": firstRun, kill, "after-kill": afterKill, "hand-over": handOver };
app.whenReady().then(() => phases[phase]()).catch((error) => {
  process.stdout.write(`study records break-it could not finish: ${error.stack || error}\n`);
  check(false, "the run finished");
  report("Study records break-it");
});
