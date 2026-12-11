"use strict";

// Daily copies of the learner's notes, beside the daily copies of the study
// data (auto-backups.js), in the same backups folder:
//
//   notes-YYYY-MM-DD/      notebook.json, pages/<id>.json and pictures.json
//                          (the names of the pictures the notes had that day)
//   notes-attachments/     the pictures themselves. A picture never changes
//                          once stored (it is named by its own hash), so each
//                          is kept once and shared by every day that has it,
//                          and removed when no kept day has it any more.
//
// A day's copy is taken before the first change to the notes that day, so it
// holds the notes as they stood when the day began. The newest KEEP_DAYS are
// kept. Each copy is made in a temporary folder and renamed into place, so a
// crash never leaves half a day behind.

const fs = require("fs/promises");
const path = require("path");
const { localDay, KEEP_BACKUPS } = require("./auto-backups");
const {
  checkBundle,
  ATTACHMENT_PATTERN,
  BUNDLE_VERSION,
  NOTEBOOK_FILE,
  PAGES_DIR,
  ATTACHMENTS_DIR,
  MAX_NOTEBOOK_BYTES,
  MAX_PAGE_BYTES
} = require("./notes-store");
const model = require("../shared/notes-model.js");

const KEEP_DAYS = KEEP_BACKUPS;
const DAY_FOLDER = /^notes-(\d{4}-\d{2}-\d{2})$/;
const SHARED_PICTURES = "notes-attachments";
const PICTURE_LIST = "pictures.json";

function createNotesBackups({ backupsDir, notesDir, io = fs, now = () => new Date() }) {
  const sharedPictures = path.join(backupsDir, SHARED_PICTURES);
  let backedUpDay = null;
  let running = null;
  let temporaryCount = 0;

  const today = () => localDay(now());

  async function names(folder) {
    try {
      return await io.readdir(folder);
    } catch {
      return [];
    }
  }

  async function days() {
    return (await names(backupsDir))
      .map((name) => DAY_FOLDER.exec(name)?.[1])
      .filter(Boolean)
      .sort()
      .reverse();
  }

  async function fileExists(file) {
    try {
      return (await io.stat(file)).isFile();
    } catch {
      return false;
    }
  }

  async function copyDay(day) {
    const target = path.join(backupsDir, `notes-${day}`);
    try {
      await io.stat(target);
      return { skipped: "already today" };
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
    const notebookFile = path.join(notesDir, NOTEBOOK_FILE);
    const pageNames = (await names(path.join(notesDir, PAGES_DIR)))
      .filter((name) => name.endsWith(".json") && model.isId(name.slice(0, -5)));
    if (!(await fileExists(notebookFile)) && !pageNames.length) return { skipped: "no notes yet" };

    temporaryCount += 1;
    const temporary = path.join(backupsDir, `notes-${day}.${process.pid}-${temporaryCount}.tmp`);
    try {
      await io.mkdir(path.join(temporary, PAGES_DIR), { recursive: true });
      if (await fileExists(notebookFile)) await io.copyFile(notebookFile, path.join(temporary, NOTEBOOK_FILE));
      for (const name of pageNames) {
        await io.copyFile(path.join(notesDir, PAGES_DIR, name), path.join(temporary, PAGES_DIR, name));
      }
      const pictures = (await names(path.join(notesDir, ATTACHMENTS_DIR))).filter((name) => ATTACHMENT_PATTERN.test(name)).sort();
      if (pictures.length) await io.mkdir(sharedPictures, { recursive: true });
      for (const name of pictures) {
        const kept = path.join(sharedPictures, name);
        if (!(await fileExists(kept))) await io.copyFile(path.join(notesDir, ATTACHMENTS_DIR, name), kept);
      }
      await io.writeFile(path.join(temporary, PICTURE_LIST), JSON.stringify(pictures), "utf8");
      await io.rename(temporary, target);
    } catch (error) {
      await io.rm(temporary, { recursive: true, force: true }).catch(() => {});
      throw error;
    }
    await prune();
    return { ok: true, date: day };
  }

  async function picturesOf(day) {
    try {
      const list = JSON.parse(await io.readFile(path.join(backupsDir, `notes-${day}`, PICTURE_LIST), "utf8"));
      return Array.isArray(list) ? list.filter((name) => typeof name === "string" && ATTACHMENT_PATTERN.test(name)) : [];
    } catch {
      return [];
    }
  }

  // The newest KEEP_DAYS days stay; pictures no kept day has go.
  async function prune() {
    const all = await days();
    for (const day of all.slice(KEEP_DAYS)) {
      await io.rm(path.join(backupsDir, `notes-${day}`), { recursive: true, force: true });
    }
    const used = new Set();
    for (const day of all.slice(0, KEEP_DAYS)) (await picturesOf(day)).forEach((name) => used.add(name));
    for (const name of await names(sharedPictures)) {
      if (!used.has(name)) await io.rm(path.join(sharedPictures, name), { force: true });
    }
    // Copies stopped half way by a crash.
    for (const name of await names(backupsDir)) {
      if (/^notes-\d{4}-\d{2}-\d{2}\..+\.tmp$/.test(name)) await io.rm(path.join(backupsDir, name), { recursive: true, force: true });
    }
  }

  // Once a day, before the notes first change. Never stops a save: a copy
  // that fails is tried again on the next save.
  function takeDailyBackup() {
    const day = today();
    if (backedUpDay === day) return Promise.resolve({ skipped: "already today" });
    if (!running) {
      running = copyDay(day)
        .then((result) => {
          backedUpDay = day;
          return result;
        })
        .catch((error) => ({ ok: false, error: error?.message || String(error) }))
        .finally(() => { running = null; });
    }
    return running;
  }

  // The days that have notes, newest first.
  async function list() {
    return days();
  }

  // A day's notes in the backup file's shape, for restoring.
  async function readBundle(day) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day))) return { ok: false, error: "That isn't a backup day." };
    const folder = path.join(backupsDir, `notes-${day}`);
    const readJson = async (file, max) => {
      const stats = await io.stat(file);
      if (stats.size > max) throw new Error("A file in that backup is too large.");
      return JSON.parse(await io.readFile(file, "utf8"));
    };
    try {
      await io.stat(folder);
    } catch {
      return { ok: false, missing: true };
    }
    try {
      let notebook = {};
      try {
        notebook = await readJson(path.join(folder, NOTEBOOK_FILE), MAX_NOTEBOOK_BYTES);
      } catch {
        notebook = {};
      }
      const pages = {};
      for (const name of await names(path.join(folder, PAGES_DIR))) {
        const id = name.slice(0, -5);
        if (!name.endsWith(".json") || !model.isId(id)) continue;
        try {
          pages[id] = await readJson(path.join(folder, PAGES_DIR, name), MAX_PAGE_BYTES);
        } catch {
          // A damaged page in the copy is left out; the rest restores.
        }
      }
      const attachments = {};
      for (const name of await picturesOf(day)) {
        try {
          attachments[name] = (await io.readFile(path.join(sharedPictures, name))).toString("base64");
        } catch {
          // A picture missing from the copy is left out.
        }
      }
      const bundle = { version: BUNDLE_VERSION, notebook, pages, attachments };
      const checked = checkBundle(bundle);
      if (!checked.ok) return checked;
      return { ok: true, bundle, summary: checked.summary };
    } catch (error) {
      return { ok: false, error: error?.message || String(error) };
    }
  }

  // After "Delete all local data" removed the backups folder: no copy is
  // taken again today, so the deleted notes can't come back from one.
  function forgetToday() {
    backedUpDay = today();
  }

  return { takeDailyBackup, list, readBundle, prune, forgetToday };
}

module.exports = { createNotesBackups, KEEP_DAYS, SHARED_PICTURES, PICTURE_LIST };
