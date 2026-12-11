"use strict";

// The learner's notebook on disk, in its own "notes" folder beside the study
// data. Inside it:
//
//   notebook.json      the tree, favorites, journal, trash, and every page's
//                      details (title, icon, tags…) without its text, so the
//                      page list opens without reading every page
//   pages/<id>.json    one file per page: its details and its text
//   damaged/           files that could not be read, kept, never deleted,
//                      so nothing is lost
//   attachments/       the learner's own pictures, named by the SHA-256 of
//                      their bytes (notes-pictures.js made them); one a page
//                      no longer shows is deleted at start-up, never while
//                      saving
//
// Notes don't go in local storage: that is mirrored as one file written whole
// on every save, which suits small study records, not a notebook that grows.
//
// Only the main process writes here. Every write goes to a temporary file in
// the same folder, is flushed to the disk, then renamed over the old file, so
// a crash or power cut mid-write leaves the old file whole. Saves of one file
// run one at a time in order; a newer save waiting for the same file replaces
// the older one.
//
// Everything the page sends is checked: ids must be the notebook's random ids
// (never a path), sizes stay within the limits, and only plain JSON is kept.

const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const model = require("../shared/notes-model.js");
const { isKeptPicture } = require("./notes-pictures");
const markdown = require("../shared/notes-markdown.js");
const { removeTemporaryFiles } = require("./lifecycle");

// The notebook file holds every page's details; 10,000 pages fit well inside.
// Notes refuses a change that would pass it (notes-area.js), so a save never
// meets it.
const MAX_NOTEBOOK_BYTES = model.LIMITS.notebookBytes;
// A page file is its text (at most 2 MB) plus its details.
const MAX_PAGE_BYTES = model.LIMITS.docBytes + 256 * 1024;
const NOTEBOOK_FILE = "notebook.json";
const PAGES_DIR = "pages";
const DAMAGED_DIR = "damaged";
const ATTACHMENTS_DIR = "attachments";
// The learner's own pictures, named by the SHA-256 of their bytes, so a
// picture is stored once however many pages show it, and never changes.
const ATTACHMENT_PATTERN = /^[0-9a-f]{64}\.(png|jpg|webp|gif)$/;
const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;
// The shape of the whole notebook in a backup file: { version, notebook,
// pages, attachments }.
const BUNDLE_VERSION = 1;

const RETRYABLE_RENAME_CODES = new Set(["EPERM", "EBUSY", "EACCES"]);
const RENAME_RETRY_DELAYS_MS = [20, 50, 100, 200, 400, 800];

// Plain JSON only: whatever arrives is turned into text and back, so nothing
// but JSON values can reach the disk. Returns { text, value } or an error.
// A page or the notebook may come as its JSON text, which crosses from the
// page far quicker than the same object; it is checked just the same.
function asJson(value, maxBytes) {
  if (typeof value === "string") {
    // A text is never shorter in UTF-8 than in characters.
    if (value.length > maxBytes) return { error: "too large" };
    try {
      value = JSON.parse(value);
    } catch {
      return { error: "That isn't plain data." };
    }
  }
  let text;
  try {
    text = JSON.stringify(value);
  } catch {
    return { error: "That isn't plain data." };
  }
  if (typeof text !== "string") return { error: "Nothing to save." };
  if (Buffer.byteLength(text, "utf8") > maxBytes) return { error: "too large" };
  return { text, value: JSON.parse(text) };
}

// Writes to one file, one at a time, in order. Each value is the whole file,
// so only the newest waiting one is kept: callers whose save was replaced get
// the result of the newer write that covers them. drain() waits for every
// save asked for so far; stop() drops a waiting save and waits for the one
// running, after which nothing more is written.
function createFileQueue(write) {
  let active = null;
  let waiting = null;
  let stopped = false;

  function pump() {
    if (active || stopped || !waiting) return;
    const { value, callers } = waiting;
    waiting = null;
    active = Promise.resolve()
      .then(() => write(value))
      .catch((error) => ({ ok: false, error: error?.message || String(error) }))
      .then((result) => {
        active = null;
        callers.forEach((resolve) => resolve(result));
        pump();
      });
  }

  return {
    write(value) {
      if (stopped) return Promise.resolve({ ok: false, error: "This page was deleted." });
      return new Promise((resolve) => {
        if (waiting) {
          waiting.value = value;
          waiting.callers.push(resolve);
        } else {
          waiting = { value, callers: [resolve] };
        }
        pump();
      });
    },
    async drain() {
      while (active || (waiting && !stopped)) await (active || Promise.resolve());
    },
    async stop() {
      stopped = true;
      if (waiting) {
        waiting.callers.forEach((resolve) => resolve({ ok: false, error: "This page was deleted." }));
        waiting = null;
      }
      while (active) await active;
    }
  };
}

function withoutTexts(notebook) {
  const pages = {};
  for (const [id, page] of Object.entries(notebook.pages)) pages[id] = model.pageDetails(page);
  return { ...notebook, pages };
}

// Checks a whole notebook from a backup before anything on disk changes.
// The notebook's page details are kept; each page's text comes from its own
// entry. A page with an entry but no place in the notebook is put back. A
// picture whose bytes don't match its name is left out, and so is one that
// isn't a picture Skoura could have kept (notes-pictures.js isKeptPicture):
// one too big to draw, or carrying hidden data, comes only from a crafted
// file, never from Skoura's own backups.
function checkBundle(raw, { now = Date.now() } = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "There are no notes in it." };
  if (!Number.isInteger(raw.version) || raw.version < 1) return { ok: false, error: "Its notes are damaged." };
  if (raw.version > BUNDLE_VERSION) return { ok: false, error: "Its notes were saved by a newer Skoura." };
  const rawPages = raw.pages && typeof raw.pages === "object" && !Array.isArray(raw.pages) ? raw.pages : {};
  const rawNotebook = raw.notebook && typeof raw.notebook === "object" ? raw.notebook : {};
  const fromEntries = {};
  for (const [id, value] of Object.entries(rawPages)) {
    const page = model.isId(id) ? model.normalisePage(value, { id, now, withoutDoc: true }) : null;
    if (page) fromEntries[id] = page;
  }
  const listed = rawNotebook.pages && typeof rawNotebook.pages === "object" ? rawNotebook.pages : {};
  const combined = { ...rawNotebook, pages: { ...fromEntries } };
  for (const [id, value] of Object.entries(listed)) {
    combined.pages[id] = value && typeof value === "object" ? { ...value, doc: undefined } : value;
  }
  const { notebook } = model.normaliseNotebook(combined, { now, withoutDocs: true });
  if (notebook.version > model.VERSION) return { ok: false, error: "Its notes were saved by a newer Skoura." };
  const pages = {};
  for (const id of Object.keys(notebook.pages)) {
    const doc = rawPages[id]?.doc;
    pages[id] = { ...notebook.pages[id], doc: model.isDoc(doc) ? JSON.parse(JSON.stringify(doc)) : model.emptyDoc() };
  }
  const attachments = new Map();
  let left = 0;
  const rawAttachments = raw.attachments && typeof raw.attachments === "object" ? raw.attachments : {};
  for (const [name, base64] of Object.entries(rawAttachments)) {
    if (!ATTACHMENT_PATTERN.test(name) || typeof base64 !== "string" || base64.length > MAX_ATTACHMENT_BYTES * 1.4) {
      left += 1;
      continue;
    }
    const bytes = Buffer.from(base64, "base64");
    const hash = crypto.createHash("sha256").update(bytes).digest("hex");
    if (bytes.length > MAX_ATTACHMENT_BYTES || `${hash}${name.slice(64)}` !== name || !isKeptPicture(bytes, name.slice(65))) {
      left += 1;
      continue;
    }
    attachments.set(name, bytes);
  }
  const count = Object.keys(notebook.pages).length;
  return {
    ok: true,
    notebook,
    pages,
    attachments,
    summary: { pages: count, pictures: attachments.size, picturesLeftOut: left }
  };
}

function createNotesStore({
  directory,
  io = fs,
  now = () => Date.now(),
  renameDelays = RENAME_RETRY_DELAYS_MS
}) {
  const notebookFile = path.join(directory, NOTEBOOK_FILE);
  const pagesDir = path.join(directory, PAGES_DIR);
  const damagedDir = path.join(directory, DAMAGED_DIR);
  const attachmentsDir = path.join(directory, ATTACHMENTS_DIR);
  const pageFile = (id) => path.join(pagesDir, `${id}.json`);
  let temporaryCount = 0;
  // A notebook saved by a newer Skoura is never written over: it may hold
  // things this version would drop.
  let newerOnDisk = false;
  let folderReady = null;
  // While the notes are restored or deleted, nothing is written.
  let suspended = false;
  // Called before every write; the daily backup uses it to copy the notes
  // as they stood before the first change of the day.
  let beforeWrite = null;

  // Made on the first save, not on load: a learner who never opens Notes
  // gets no folder.
  function ensureFolders() {
    if (!folderReady) {
      folderReady = io.mkdir(pagesDir, { recursive: true }).catch((error) => {
        folderReady = null;
        throw error;
      });
    }
    return folderReady;
  }

  async function renameWithRetry(from, to) {
    for (let attempt = 0; ; attempt += 1) {
      try {
        await io.rename(from, to);
        return;
      } catch (error) {
        if (attempt >= renameDelays.length || !RETRYABLE_RENAME_CODES.has(error?.code)) throw error;
        await new Promise((resolve) => setTimeout(resolve, renameDelays[attempt]));
      }
    }
  }

  // Temporary file, flushed to the disk, then renamed over the real one.
  async function writeAtomic(target, text) {
    if (suspended) return { ok: false, error: "Saving is paused while the notes are replaced." };
    if (beforeWrite) await beforeWrite().catch(() => {});
    if (suspended) return { ok: false, error: "Saving is paused while the notes are replaced." };
    await ensureFolders();
    temporaryCount += 1;
    const temporary = `${target}.${process.pid}-${now()}-${temporaryCount}.tmp`;
    let handle = null;
    try {
      handle = await io.open(temporary, "w");
      await handle.writeFile(text, typeof text === "string" ? "utf8" : undefined);
      await handle.sync();
      await handle.close();
      handle = null;
      await renameWithRetry(temporary, target);
      return { ok: true, bytes: typeof text === "string" ? Buffer.byteLength(text, "utf8") : text.length };
    } catch (error) {
      if (handle) await handle.close().catch(() => {});
      await io.unlink(temporary).catch(() => {});
      return { ok: false, error: error?.code === "ENOSPC" ? "The disk is full." : (error?.message || String(error)) };
    }
  }

  // A file that can't be read is moved aside, never deleted.
  async function moveToDamaged(file) {
    try {
      await io.mkdir(damagedDir, { recursive: true });
      const name = `${path.basename(file)}.${now()}`;
      await io.rename(file, path.join(damagedDir, name));
      return name;
    } catch {
      return null;
    }
  }

  async function readJson(file, maxBytes) {
    let stats;
    try {
      stats = await io.stat(file);
    } catch (error) {
      if (error?.code === "ENOENT") return { missing: true };
      return { error: error?.message || String(error) };
    }
    if (!stats.isFile()) return { damaged: true };
    if (stats.size > maxBytes) return { damaged: true, tooLarge: true };
    try {
      return { value: JSON.parse(await io.readFile(file, "utf8")) };
    } catch (error) {
      if (error instanceof SyntaxError) return { damaged: true };
      return { error: error?.message || String(error) };
    }
  }

  const pageWriters = new Map();
  // Pages deleted forever while Skoura runs: a late save can't bring one back.
  const deletedIds = new Set();
  function pageWriter(id) {
    if (!pageWriters.has(id)) pageWriters.set(id, createFileQueue((text) => writeAtomic(pageFile(id), text)));
    return pageWriters.get(id);
  }
  const notebookWriter = createFileQueue((text) => writeAtomic(notebookFile, text));

  // ---- Pages ----------------------------------------------------------------

  async function loadPage(id) {
    if (!model.isId(id)) return { ok: false, error: "Not a page id." };
    const read = await readJson(pageFile(id), MAX_PAGE_BYTES);
    if (read.missing) return { ok: false, missing: true };
    if (read.error) return { ok: false, error: read.error };
    const page = read.damaged ? null : model.normalisePage(read.value, { id, now: now() });
    if (!page) {
      const moved = await moveToDamaged(pageFile(id));
      return { ok: false, damaged: true, movedTo: moved };
    }
    return { ok: true, page };
  }

  async function savePage(raw) {
    const json = asJson(raw, MAX_PAGE_BYTES);
    if (json.error) return { ok: false, error: json.error };
    const id = json.value?.id;
    if (!model.isId(id)) return { ok: false, error: "Not a page id." };
    if (deletedIds.has(id)) return { ok: false, error: "This page was deleted." };
    if (!model.isDoc(json.value.doc)) return { ok: false, error: "A page's text must be an editor document." };
    if (model.docBytes(json.value.doc) > model.LIMITS.docBytes) return { ok: false, error: "too large" };
    const page = model.normalisePage(json.value, { id, now: now() });
    if (!page) return { ok: false, error: "That isn't a page." };
    return pageWriter(id).write(JSON.stringify(page));
  }

  // Waits for any save of the page to finish first, so a queued save can't
  // bring the file back.
  async function deletePage(id) {
    if (!model.isId(id)) return { ok: false, error: "Not a page id." };
    deletedIds.add(id);
    const writer = pageWriter(id);
    await writer.stop();
    try {
      await io.unlink(pageFile(id));
      return { ok: true };
    } catch (error) {
      if (error?.code === "ENOENT") return { ok: true };
      return { ok: false, error: error?.message || String(error) };
    } finally {
      pageWriters.delete(id);
    }
  }

  // ---- The notebook ---------------------------------------------------------

  async function pageIdsOnDisk() {
    let names = [];
    try {
      names = await io.readdir(pagesDir);
    } catch {
      return [];
    }
    return names
      .filter((name) => name.endsWith(".json"))
      .map((name) => name.slice(0, -5))
      .filter((id) => model.isId(id));
  }

  // When notebook.json is lost or damaged, the tree is rebuilt from the page
  // files: each page knows its parent, whether it is in the Trash, and (for a
  // journal page) its day. Sub-pages are listed oldest first.
  async function rebuildFromPages(damaged) {
    const pages = {};
    for (const id of await pageIdsOnDisk()) {
      const loaded = await loadPage(id);
      if (loaded.ok) pages[id] = model.pageDetails(loaded.page);
      else if (loaded.damaged) damaged.push(loaded.movedTo || `${id}.json`);
    }
    const order = { root: [] };
    const trash = [];
    const journal = {};
    const ids = Object.keys(pages).sort((left, right) =>
      pages[left].createdAt - pages[right].createdAt || (left < right ? -1 : 1));
    for (const id of ids) {
      const page = pages[id];
      if (page.trashedAt) {
        trash.push({ id, trashedAt: page.trashedAt, parentId: page.parentId, index: Number.MAX_SAFE_INTEGER });
      } else if (page.kind === "journal") {
        journal[page.date] = id;
      } else {
        const key = page.parentId && pages[page.parentId] ? page.parentId : "root";
        (order[key] ||= []).push(id);
      }
    }
    return { version: model.VERSION, pages, order, favorites: [], journal, trash };
  }

  async function loadNotebook() {
    const damaged = [];
    const repairs = [];
    let raw = null;
    const read = await readJson(notebookFile, MAX_NOTEBOOK_BYTES);
    if (read.error) return { ok: false, error: read.error };
    if (read.damaged) {
      const moved = await moveToDamaged(notebookFile);
      damaged.push(moved || NOTEBOOK_FILE);
    } else if (!read.missing) {
      raw = read.value;
    }
    let rebuilt = false;
    if (!raw) {
      // A first run has no files at all; anything else is rebuilt.
      if ((await pageIdsOnDisk()).length) {
        raw = await rebuildFromPages(damaged);
        rebuilt = true;
        repairs.push("The notebook was rebuilt from its pages.");
      } else {
        raw = model.createNotebook();
      }
    }
    const normal = model.normaliseNotebook(raw, { now: now(), withoutDocs: true });
    newerOnDisk = normal.notebook.version > model.VERSION;
    repairs.push(...normal.repairs);
    // A page file whose page isn't in the notebook (a crash between saving
    // a new page and saving the notebook) is kept and put back.
    let notebook = normal.notebook;
    if (!rebuilt) {
      const found = {};
      for (const id of await pageIdsOnDisk()) {
        if (notebook.pages[id]) continue;
        const loaded = await loadPage(id);
        if (loaded.ok) {
          found[id] = model.pageDetails(loaded.page);
          repairs.push(`Page ${id} had a file but wasn't in the notebook; it was put back.`);
        } else if (loaded.damaged) {
          damaged.push(loaded.movedTo || `${id}.json`);
        }
      }
      if (Object.keys(found).length) {
        notebook = model.normaliseNotebook({ ...notebook, pages: { ...notebook.pages, ...found } },
          { now: now(), withoutDocs: true }).notebook;
      }
    }
    if (rebuilt || repairs.length) {
      const saved = await saveNotebook(notebook);
      if (!saved.ok && !newerOnDisk) repairs.push(`The repaired notebook could not be saved yet: ${saved.error}`);
    }
    return { ok: true, notebook, repairs, damaged, readOnly: newerOnDisk };
  }

  async function saveNotebook(raw) {
    if (newerOnDisk) return { ok: false, error: "This notebook was saved by a newer Skoura." };
    const json = asJson(raw, MAX_NOTEBOOK_BYTES);
    if (json.error) return { ok: false, error: json.error };
    const value = json.value;
    if (value && typeof value === "object" && value.pages && typeof value.pages === "object") {
      for (const id of Object.keys(value.pages)) {
        if (value.pages[id] && typeof value.pages[id] === "object") delete value.pages[id].doc;
      }
    }
    const { notebook } = model.normaliseNotebook(value, { now: now(), withoutDocs: true });
    if (notebook.version > model.VERSION) return { ok: false, error: "This notebook was saved by a newer Skoura." };
    return notebookWriter.write(JSON.stringify(notebook));
  }

  // Left behind by a crash mid-write. Run once, before anything is saved.
  // A restore stopped half way: the half-made new folder goes, and if the
  // old notes were already moved aside but not replaced, they come back.
  async function cleanUp() {
    const parent = path.dirname(directory);
    const base = path.basename(directory);
    let siblings = [];
    try {
      siblings = await io.readdir(parent);
    } catch {
      siblings = [];
    }
    for (const name of siblings.filter((item) => item.startsWith(`${base}.restoring-`))) {
      await io.rm(path.join(parent, name), { recursive: true, force: true }).catch(() => {});
    }
    const asides = siblings.filter((item) => item.startsWith(`${base}.before-restore-`)).sort();
    let present = true;
    try {
      await io.stat(directory);
    } catch {
      present = false;
    }
    if (!present && asides.length) {
      await renameWithRetry(path.join(parent, asides.pop()), directory).catch(() => {});
    }
    for (const name of asides) {
      await io.rm(path.join(parent, name), { recursive: true, force: true }).catch(() => {});
    }
    await removeTemporaryFiles(notebookFile, io);
    let names = [];
    try {
      names = await io.readdir(pagesDir);
    } catch {
      return;
    }
    await Promise.all(names
      .filter((name) => name.endsWith(".tmp"))
      .map((name) => io.unlink(path.join(pagesDir, name)).catch(() => {})));
  }

  // ---- The learner's pictures -------------------------------------------------

  // Pictures kept or used since start-up: the clean-up never deletes them,
  // even if a page using them wasn't saved yet when it looked.
  const keptThisRun = new Set();

  // A prepared picture (notes-pictures.js): its name is the hash of its
  // bytes, checked again here. Kept once; an existing one isn't rewritten.
  async function savePicture(name, bytes) {
    if (!ATTACHMENT_PATTERN.test(String(name)) || !Buffer.isBuffer(bytes) || !bytes.length || bytes.length > MAX_ATTACHMENT_BYTES) {
      return { ok: false, error: "That isn't a picture." };
    }
    if (crypto.createHash("sha256").update(bytes).digest("hex") !== name.slice(0, 64)) return { ok: false, error: "That isn't a picture." };
    keptThisRun.add(name);
    const file = path.join(attachmentsDir, name);
    try {
      await io.stat(file);
      return { ok: true, name };
    } catch {
      // Not kept yet.
    }
    if (suspended) return { ok: false, error: "Saving is paused while the notes are replaced." };
    await io.mkdir(attachmentsDir, { recursive: true });
    const written = await writeAtomic(file, bytes);
    return written.ok ? { ok: true, name } : written;
  }

  // A kept picture's bytes, or null.
  async function readPicture(name) {
    if (!ATTACHMENT_PATTERN.test(String(name))) return null;
    try {
      return await io.readFile(path.join(attachmentsDir, name));
    } catch {
      return null;
    }
  }

  // Deletes the pictures no page shows any more, pages in the Trash
  // included. If any page can't be read, nothing is deleted.
  async function cleanPictures() {
    const names = await attachmentNames();
    if (!names.length) return { ok: true, removed: 0 };
    const used = new Set();
    for (const id of await pageIdsOnDisk()) {
      const read = await readJson(pageFile(id), MAX_PAGE_BYTES);
      if (read.missing) continue;
      if (read.error || read.damaged || !model.isDoc(read.value?.doc)) return { ok: false, error: "A page could not be read, so no picture was removed." };
      markdown.picturesIn(read.value.doc).forEach((name) => used.add(name));
    }
    let removed = 0;
    for (const name of names) {
      if (used.has(name) || keptThisRun.has(name) || suspended) continue;
      await io.unlink(path.join(attachmentsDir, name)).then(() => { removed += 1; }, () => {});
    }
    return { ok: true, removed };
  }

  // ---- The whole notebook at once: backups, restore, delete -------------------

  async function attachmentNames(folder = attachmentsDir) {
    try {
      return (await io.readdir(folder)).filter((name) => ATTACHMENT_PATTERN.test(name)).sort();
    } catch {
      return [];
    }
  }

  // Everything, as one plain object: for a backup file. Waits for saves
  // already asked for, so the backup holds the latest text.
  async function exportBundle() {
    await flush();
    const loaded = await loadNotebook();
    if (!loaded.ok) return loaded;
    if (loaded.readOnly) return { ok: false, error: "These notes were saved by a newer Skoura." };
    const pages = {};
    for (const id of Object.keys(loaded.notebook.pages)) {
      const page = await loadPage(id);
      // A page whose file is gone keeps its details with an empty text.
      pages[id] = page.ok ? page.page : { ...loaded.notebook.pages[id], doc: model.emptyDoc() };
    }
    const attachments = {};
    for (const name of await attachmentNames()) {
      attachments[name] = (await io.readFile(path.join(attachmentsDir, name))).toString("base64");
    }
    return { ok: true, bundle: { version: BUNDLE_VERSION, notebook: loaded.notebook, pages, attachments } };
  }

  // Swaps in a whole checked notebook: written to a new folder first, then
  // the folders are renamed, so a failure part way leaves the old notes
  // whole. Saving stays paused until finish() or undo() is called.
  async function replaceWith(rawBundle) {
    const checked = checkBundle(rawBundle, { now: now() });
    if (!checked.ok) return checked;
    await suspend();
    const stamp = `${now()}-${process.pid}`;
    const incoming = `${directory}.restoring-${stamp}`;
    const previous = `${directory}.before-restore-${stamp}`;
    let hadPrevious = false;
    try {
      await io.rm(incoming, { recursive: true, force: true });
      await io.mkdir(path.join(incoming, PAGES_DIR), { recursive: true });
      const details = withoutTexts(checked.notebook);
      await io.writeFile(path.join(incoming, NOTEBOOK_FILE), JSON.stringify(details), "utf8");
      for (const [id, page] of Object.entries(checked.pages)) {
        await io.writeFile(path.join(incoming, PAGES_DIR, `${id}.json`), JSON.stringify(page), "utf8");
      }
      if (checked.attachments.size) {
        await io.mkdir(path.join(incoming, ATTACHMENTS_DIR), { recursive: true });
        for (const [name, bytes] of checked.attachments) {
          await io.writeFile(path.join(incoming, ATTACHMENTS_DIR, name), bytes);
        }
      }
      try {
        await renameWithRetry(directory, previous);
        hadPrevious = true;
      } catch (error) {
        if (error?.code !== "ENOENT") throw error;
      }
      await renameWithRetry(incoming, directory);
    } catch (error) {
      await io.rm(incoming, { recursive: true, force: true }).catch(() => {});
      if (hadPrevious) await renameWithRetry(previous, directory).catch(() => {});
      resume();
      return { ok: false, error: `The notes could not be restored: ${error?.message || error}` };
    }
    let settled = false;
    return {
      ok: true,
      summary: checked.summary,
      // Keeps the restored notes and removes the old ones.
      async finish() {
        if (settled) return { ok: true };
        settled = true;
        if (hadPrevious) await io.rm(previous, { recursive: true, force: true }).catch(() => {});
        resume();
        return { ok: true };
      },
      // Puts the old notes back, when the rest of the restore failed.
      async undo() {
        if (settled) return { ok: true };
        settled = true;
        try {
          await io.rm(directory, { recursive: true, force: true });
          if (hadPrevious) await renameWithRetry(previous, directory);
          return { ok: true };
        } catch (error) {
          return { ok: false, error: error?.message || String(error) };
        } finally {
          resume();
        }
      }
    };
  }

  // No saves while the notes are swapped or deleted: one already writing
  // finishes, anything later is refused until resume().
  async function suspend() {
    suspended = true;
    while (inFlight.size) await Promise.allSettled([...inFlight]);
    await Promise.all([notebookWriter, ...pageWriters.values()].map((writer) => writer.drain()));
  }

  // After a restore or a delete the folder on disk is new: forget what was
  // known about the old one.
  function resume() {
    suspended = false;
    newerOnDisk = false;
    folderReady = null;
    deletedIds.clear();
    pageWriters.clear();
  }

  // Delete all local data: every note, picture and damaged file goes.
  // Saving stays paused until the page reloads (resume()).
  async function removeAll() {
    await suspend();
    await io.rm(directory, { recursive: true, force: true });
    return { ok: true };
  }

  // Every call still running, so flush() can wait for saves that are being
  // checked and haven't reached their file's queue yet.
  const inFlight = new Set();

  // Waits for every save already asked for; used before Skoura quits.
  async function flush() {
    while (inFlight.size) await Promise.allSettled([...inFlight]);
    const writers = [notebookWriter, ...pageWriters.values()];
    await Promise.all(writers.map((writer) => writer.drain()));
  }

  // Temporary files are cleared once, before the first read or write.
  let started = null;
  const ready = () => (started ||= cleanUp().catch(() => {}));
  const afterStart = (fn) => (...args) => {
    const call = ready().then(() => fn(...args));
    inFlight.add(call);
    const forget = () => inFlight.delete(call);
    call.then(forget, forget);
    return call;
  };

  return {
    loadNotebook: afterStart(loadNotebook),
    saveNotebook: afterStart(saveNotebook),
    loadPage: afterStart(loadPage),
    savePage: afterStart((raw) => {
      // Pictures a saved page shows are never cleaned up this run.
      if (model.isDoc(raw?.doc)) markdown.picturesIn(raw.doc).forEach((name) => keptThisRun.add(name));
      return savePage(raw);
    }),
    savePicture: afterStart(savePicture),
    readPicture: (name) => ready().then(() => readPicture(name)),
    cleanPictures: () => ready().then(() => cleanPictures()),
    deletePage: afterStart(deletePage),
    // Not counted as a call in flight: it waits for those itself.
    exportBundle: () => ready().then(() => exportBundle()),
    replaceWith: (bundle) => ready().then(() => replaceWith(bundle)),
    removeAll: () => ready().then(() => removeAll()),
    resume,
    attachmentNames: () => attachmentNames(),
    setBeforeWrite(hook) { beforeWrite = typeof hook === "function" ? hook : null; },
    directory,
    flush
  };
}

module.exports = {
  createNotesStore,
  createFileQueue,
  checkBundle,
  withoutTexts,
  ATTACHMENT_PATTERN,
  BUNDLE_VERSION,
  NOTEBOOK_FILE,
  PAGES_DIR,
  ATTACHMENTS_DIR,
  MAX_NOTEBOOK_BYTES,
  MAX_PAGE_BYTES,
  MAX_ATTACHMENT_BYTES
};
