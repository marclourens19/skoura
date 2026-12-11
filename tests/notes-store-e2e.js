"use strict";

// Notes through Skoura's real preload: the page saves and loads its notebook
// and pages with window.desktop.notes, across the process boundary, into the
// store's folder in a throwaway profile. Checked: a first load is empty; a
// page and the notebook save and load back exactly (Japanese included); a
// path trick is refused; a deleted page can't be saved again; the files on
// disk are where they should be and nowhere else.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-store");

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  const notesStore = createNotesStore({ directory: folder });
  // The same channels the main process registers, minus its trust check,
  // which needs the packaged entry page.
  ipcMain.handle("notes-load-notebook", () => notesStore.loadNotebook());
  ipcMain.handle("notes-save-notebook", (_event, notebook) => notesStore.saveNotebook(notebook));
  ipcMain.handle("notes-load-page", (_event, id) => notesStore.loadPage(id));
  ipcMain.handle("notes-save-page", (_event, page) => notesStore.savePage(page));
  ipcMain.handle("notes-delete-page", (_event, id) => notesStore.deletePage(id));
  // The preload asks for these as it starts.
  ipcMain.on("store-hydrate-sync", (event) => { event.returnValue = null; });
  ipcMain.on("picture-files-sync", (event) => { event.returnValue = []; });

  const win = new BrowserWindow({
    show: false,
    width: 1000,
    height: 700,
    webPreferences: { contextIsolation: true, preload: path.join(root, "src", "main", "preload.js"), backgroundThrottling: false }
  });
  // A blank page: only the preload and the model are needed, not the app.
  await win.loadURL("about:blank");
  const js = (code) => win.webContents.executeJavaScript(code);
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };

  check(await js(`typeof window.desktop.notes.savePage === "function" && Object.isFrozen(window.desktop.notes)`),
    "the page has the notes calls, and can't replace them");

  const first = await js(`window.desktop.notes.loadNotebook()`);
  check(first.ok && Object.keys(first.notebook.pages).length === 0, "a first load is an empty notebook");
  check(!fs.existsSync(folder), "loading makes no folder");

  // The page builds a notebook with the model, as Notes will.
  await js(fs.readFileSync(path.join(root, "src", "shared", "notes-model.js"), "utf8"));
  const outcome = await js(`(async () => {
    const NOW = Date.UTC(2026, 11, 8, 9);
    const made = NotesModel.addPage(NotesModel.createNotebook(), { title: "The て-form", glyph: "て", now: NOW });
    const nb = NotesModel.setDoc(made.notebook, made.id, { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "食べる → 食べて" }] }] }, { now: NOW });
    const page = await window.desktop.notes.savePage(nb.pages[made.id]);
    const notebook = await window.desktop.notes.saveNotebook(nb);
    const loadedNotebook = await window.desktop.notes.loadNotebook();
    const loadedPage = await window.desktop.notes.loadPage(made.id);
    const trick = await window.desktop.notes.loadPage("../../study-desk-data");
    const trickSave = await window.desktop.notes.savePage({ ...nb.pages[made.id], id: "..\\..\\escape" });
    const deleted = await window.desktop.notes.deletePage(made.id);
    const late = await window.desktop.notes.savePage(nb.pages[made.id]);
    return { id: made.id, page, notebook, loadedNotebook, loadedPage, trick, trickSave, deleted, late, expected: nb.pages[made.id] };
  })()`);

  check(outcome.page.ok && outcome.notebook.ok, `the page and the notebook save (${JSON.stringify([outcome.page, outcome.notebook])})`);
  check(outcome.loadedNotebook.ok && outcome.loadedNotebook.notebook.pages[outcome.id].title === "The て-form",
    "the notebook loads back with the page's title");
  check(outcome.loadedNotebook.notebook.pages[outcome.id].doc === undefined, "the notebook file holds no page text");
  assert.deepEqual(outcome.loadedPage.page, outcome.expected);
  checks += 1;
  check(!outcome.trick.ok && !outcome.trickSave.ok, "path tricks are refused both ways");
  check(outcome.deleted.ok && !outcome.late.ok, "a deleted page can't be saved again");

  const onDisk = [];
  const walk = (dir, prefix) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const name = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(path.join(dir, entry.name), name);
      else onDisk.push(name);
    }
  };
  walk(folder, "");
  assert.deepEqual(onDisk.sort(), ["notebook.json"], "only the notebook is left; the deleted page's file is gone");
  checks += 1;
  const escaped = ["escape.json", "study-desk-data.json"].filter((name) =>
    fs.existsSync(path.join(app.getPath("userData"), name)) || fs.existsSync(path.join(path.dirname(app.getPath("userData")), name)));
  check(escaped.length === 0, "nothing was written outside the notes folder");

  win.destroy();
  process.stdout.write(`Notes store e2e passed (${checks} checks).\n`);
}

app.whenReady()
  .then(run)
  .then(() => app.exit(0))
  .catch((error) => {
    console.error(error);
    app.exit(1);
  });
