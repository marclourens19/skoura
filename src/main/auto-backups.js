"use strict";

// Automatic local backups of the data file (study-desk-data.json).
//
// On the first save of each day, before that save is written, the data file
// as it stands is copied to <userData>/backups/study-desk-YYYY-MM-DD.json
// (the local date it was taken). The newest 7 are kept. A copy is only taken
// of a file that reads back as valid, so a damaged file never pushes a good
// backup out. Nothing here goes online, and "Delete all local data" removes
// the folder.
//
// The Anki history (SQLite) and the terms acceptance are not in the data
// file, so they are not in these backups either; a restore keeps them.
const fs = require("fs/promises");
const path = require("path");

const KEEP_BACKUPS = 7;
const BACKUP_NAME = /^study-desk-(\d{4}-\d{2}-\d{2})\.json$/;
const BACKUP_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAMAGED = "This backup is damaged, so it can't be restored.";
// Makes every temporary file name unique, even within one millisecond.
let temporaryCount = 0;

function localDay(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// The data file's shape: { schema, savedAt, data: { key: string } }.
function readRecord(text, maxSchema) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  if (!Number.isInteger(parsed.schema) || parsed.schema < 1 || parsed.schema > maxSchema) return null;
  const data = parsed.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  if (!Object.values(data).every((value) => typeof value === "string")) return null;
  return { schema: parsed.schema, savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : null, data };
}

// readCurrent, if given, gives the data as it stands, in the data file's
// shape (the study records' snapshotText), in place of reading dataFile.
function createAutoBackups({ directory, dataFile, readCurrent = null, maxBytes, schema, io = fs, now = () => new Date() }) {
  // The day a backup was last taken (or found), so most saves cost nothing.
  let backedUpDay = null;

  const fileFor = (date) => path.join(directory, `study-desk-${date}.json`);

  async function readFileChecked(file) {
    const stats = await io.stat(file);
    if (!stats.isFile() || stats.size > maxBytes) return null;
    return readRecord(await io.readFile(file, "utf8"), schema);
  }

  async function backupDates() {
    let names;
    try {
      names = await io.readdir(directory);
    } catch (error) {
      if (error?.code === "ENOENT") return [];
      throw error;
    }
    return names.map((name) => BACKUP_NAME.exec(name)?.[1]).filter(Boolean).sort().reverse();
  }

  // Removes all but the newest KEEP_BACKUPS by date, and never the copy just
  // taken: if the PC's clock was set back, that copy holds the newest data
  // even though its date sorts oldest (so the folder holds at most one more).
  // Other files are left alone.
  async function prune(justTaken) {
    const dates = await backupDates();
    const removable = dates.slice(KEEP_BACKUPS).filter((date) => date !== justTaken);
    await Promise.all(removable.map((date) => io.rm(fileFor(date), { force: true })));
  }

  // Today's date by the PC's clock, or null if the clock can't be read or
  // gives a date that doesn't fit a backup name.
  function today() {
    const date = now();
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
    const day = localDay(date);
    return BACKUP_DATE.test(day) ? day : null;
  }

  // Called just before each write of the data file. Never throws: a backup
  // that can't be taken must not stop the learner's save. Calls that overlap
  // share one attempt, so two can never race over the same day's file.
  let inFlight = null;
  function takeDailyBackup() {
    if (!inFlight) inFlight = takeDailyBackupOnce().finally(() => { inFlight = null; });
    return inFlight;
  }

  async function takeDailyBackupOnce() {
    const day = today();
    if (!day) return { ok: false, error: "The PC's clock can't be read, so no backup was taken." };
    if (backedUpDay === day) return { skipped: "already today" };
    try {
      const target = fileFor(day);
      try {
        await io.stat(target);
        backedUpDay = day;
        return { skipped: "already today" };
      } catch (error) {
        if (error?.code !== "ENOENT") throw error;
      }
      let text;
      if (readCurrent) {
        text = await readCurrent();
        if (typeof text !== "string") return { skipped: "no data file yet" };
        if (Buffer.byteLength(text, "utf8") > maxBytes) return { skipped: "no valid data file" };
      } else {
        try {
          const stats = await io.stat(dataFile);
          if (!stats.isFile() || stats.size > maxBytes) return { skipped: "no valid data file" };
          text = await io.readFile(dataFile, "utf8");
        } catch (error) {
          if (error?.code === "ENOENT") return { skipped: "no data file yet" };
          throw error;
        }
      }
      if (!readRecord(text, schema)) return { skipped: "no valid data file" };
      await io.mkdir(directory, { recursive: true });
      temporaryCount += 1;
      const temporary = `${target}.${process.pid}-${Date.now()}-${temporaryCount}.tmp`;
      try {
        await io.writeFile(temporary, text, "utf8");
        await io.rename(temporary, target);
      } catch (error) {
        await io.rm(temporary, { force: true }).catch(() => {});
        throw error;
      }
      backedUpDay = day;
      await prune(day);
      return { ok: true, date: day };
    } catch (error) {
      return { ok: false, error: error?.message || String(error) };
    }
  }

  // Newest first. A damaged backup is listed with a clear message, so the
  // learner can see it exists but can't pick it. afterToday marks a copy
  // dated later than the PC's clock says it is now (the clock was changed).
  async function list() {
    const dates = await backupDates();
    const now = today();
    return Promise.all(dates.map(async (date) => {
      const afterToday = Boolean(now) && date > now;
      try {
        const record = await readFileChecked(fileFor(date));
        if (!record) return { date, ok: false, error: DAMAGED, afterToday };
        return { date, ok: true, savedAt: record.savedAt, keys: Object.keys(record.data).length, afterToday };
      } catch {
        return { date, ok: false, error: DAMAGED, afterToday };
      }
    }));
  }

  // Only a plain date picks a file, so no other path can be read.
  async function read(date) {
    if (typeof date !== "string" || !BACKUP_DATE.test(date)) return { ok: false, error: "That isn't an automatic backup." };
    try {
      const record = await readFileChecked(fileFor(date));
      if (!record) return { ok: false, error: DAMAGED };
      return { ok: true, date, savedAt: record.savedAt, data: record.data };
    } catch (error) {
      if (error?.code === "ENOENT") return { ok: false, error: "That backup is no longer there." };
      return { ok: false, error: DAMAGED };
    }
  }

  // "Delete all local data". Today counts as done, so the first save after
  // deleting doesn't start the folder again with a copy of the emptied file.
  async function removeAll() {
    await io.rm(directory, { recursive: true, force: true });
    backedUpDay = today();
  }

  return { takeDailyBackup, list, read, removeAll, directory };
}

module.exports = { createAutoBackups, readRecord, localDay, KEEP_BACKUPS };
