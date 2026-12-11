"use strict";

// The notebook on disk (src/main/notes-store.js): atomic writes, a write
// killed half way, a full disk, damaged files, path tricks in ids, oversized
// saves, the order of saves, and rebuilding the notebook from its pages.

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const model = require("../src/shared/notes-model.js");
const { createNotesStore, createFileQueue, MAX_PAGE_BYTES } = require("../src/main/notes-store.js");

const NOW = Date.UTC(2026, 11, 8, 9, 0, 0);
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");

async function tempFolder() {
  return fs.mkdtemp(path.join(os.tmpdir(), "skoura-notes-store-"));
}

async function exists(file) {
  try {
    await fs.stat(file);
    return true;
  } catch {
    return false;
  }
}

async function listAll(directory) {
  const out = [];
  async function walk(folder, prefix) {
    let entries = [];
    try {
      entries = await fs.readdir(folder, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const name = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await walk(path.join(folder, entry.name), name);
      else out.push(name);
    }
  }
  await walk(directory, "");
  return out.sort();
}

function store(directory, extra = {}) {
  return createNotesStore({ directory: path.join(directory, "notes"), now: () => NOW, renameDelays: [1, 1, 1], ...extra });
}

function textDoc(text) {
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}

// A notebook with a tree, a sub-page, a trashed page, a journal day and a
// favorite, plus the full pages (with text) it is made of.
function sampleNotebook() {
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: id("grammar"), title: "Grammar", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("te"), parentId: id("grammar"), title: "The て-form", glyph: "て", now: NOW + 1 }).notebook;
  nb = model.addPage(nb, { id: id("wa"), parentId: id("grammar"), title: "は or が?", now: NOW + 2 }).notebook;
  nb = model.addPage(nb, { id: id("plan"), kind: "plan", title: "Ready for SJP-5", now: NOW + 3 }).notebook;
  nb = model.addPage(nb, { id: id("old"), title: "Old ideas", now: NOW + 4 }).notebook;
  nb = model.setDoc(nb, id("te"), textDoc("食べる → 食べて"), { now: NOW + 5 });
  nb = model.setFavorite(nb, id("te"), true);
  nb = model.journalPage(nb, "2026-12-07", { id: id("day7"), now: NOW + 6 }).notebook;
  nb = model.trash(nb, id("old"), { now: NOW + 7 });
  return nb;
}

async function saveAll(notes, nb) {
  for (const pageId of Object.keys(nb.pages)) {
    assert.deepEqual((await notes.savePage(nb.pages[pageId])).ok, true, pageId);
  }
  assert.equal((await notes.saveNotebook(nb)).ok, true);
}

function withoutDocs(nb) {
  return JSON.parse(JSON.stringify({
    ...nb,
    pages: Object.fromEntries(Object.entries(nb.pages).map(([key, page]) => [key, model.pageDetails(page)]))
  }));
}

(async () => {
  // ---- First run: an empty notebook and no folder ---------------------------------
  {
    const dir = await tempFolder();
    const notes = store(dir);
    const loaded = await notes.loadNotebook();
    assert.equal(loaded.ok, true);
    assert.deepEqual(loaded.notebook, model.createNotebook());
    assert.deepEqual(loaded.repairs, []);
    assert.deepEqual(loaded.damaged, []);
    assert.equal(await exists(path.join(dir, "notes")), false, "opening Notes makes no folder until something is saved");
  }

  // ---- Save and load back exactly -------------------------------------------------
  {
    const dir = await tempFolder();
    const nb = sampleNotebook();
    let notes = store(dir);
    await saveAll(notes, nb);
    assert.deepEqual(await listAll(path.join(dir, "notes")), [
      "notebook.json",
      ...Object.keys(nb.pages).map((pageId) => `pages/${pageId}.json`).sort()
    ]);
    const onDisk = JSON.parse(await fs.readFile(path.join(dir, "notes", "notebook.json"), "utf8"));
    for (const page of Object.values(onDisk.pages)) assert.equal(page.doc, undefined, "the notebook file holds no page text");

    notes = store(dir);
    const loaded = await notes.loadNotebook();
    assert.deepEqual(loaded.repairs, []);
    assert.deepEqual(loaded.notebook, withoutDocs(nb));
    const page = await notes.loadPage(id("te"));
    assert.equal(page.ok, true);
    assert.deepEqual(page.page, JSON.parse(JSON.stringify(nb.pages[id("te")])));
    assert.deepEqual(await notes.loadPage(id("nothere")), { ok: false, missing: true });
  }

  // ---- A write killed half way leaves the old file whole ---------------------------
  {
    const dir = await tempFolder();
    const nb = sampleNotebook();
    await saveAll(store(dir), nb);
    const file = path.join(dir, "notes", "pages", `${id("te")}.json`);
    const before = await fs.readFile(file, "utf8");

    // The write stops after part of the text, as a crash or power cut would.
    const crashing = {
      ...fs,
      open: async (target, flags) => {
        const handle = await fs.open(target, flags);
        return {
          writeFile: async (text) => {
            await handle.writeFile(text.slice(0, 20));
            throw Object.assign(new Error("The process was stopped."), { code: "EIO" });
          },
          sync: () => handle.sync(),
          close: () => handle.close()
        };
      }
    };
    const notes = store(dir, { io: crashing });
    const result = await notes.savePage({ ...nb.pages[id("te")], doc: textDoc("half a save") });
    assert.equal(result.ok, false);
    assert.equal(await fs.readFile(file, "utf8"), before, "the old page is whole");
    assert.deepEqual((await listAll(path.join(dir, "notes", "pages"))).filter((name) => name.endsWith(".tmp")), [],
      "the half-written temporary file is removed");

    // A crash that left a temporary file behind: cleared on the next start,
    // and the real files are untouched.
    await fs.writeFile(`${file}.123-456-1.tmp`, "{\"half", "utf8");
    await fs.writeFile(path.join(dir, "notes", "notebook.json.9-9-9.tmp"), "{", "utf8");
    const restarted = store(dir);
    const loaded = await restarted.loadNotebook();
    assert.deepEqual(loaded.repairs, []);
    assert.deepEqual((await listAll(path.join(dir, "notes"))).filter((name) => name.endsWith(".tmp")), []);
    assert.equal(await fs.readFile(file, "utf8"), before);
  }

  // ---- The rename fails: the old file stays; a brief lock is ridden out --------------
  {
    const dir = await tempFolder();
    const nb = sampleNotebook();
    await saveAll(store(dir), nb);
    const file = path.join(dir, "notes", "pages", `${id("wa")}.json`);
    const before = await fs.readFile(file, "utf8");

    const refusing = { ...fs, rename: async () => { throw Object.assign(new Error("Access denied"), { code: "EACCES" }); } };
    const failed = await store(dir, { io: refusing }).savePage({ ...nb.pages[id("wa")], title: "Changed" });
    assert.equal(failed.ok, false);
    assert.equal(await fs.readFile(file, "utf8"), before);
    assert.deepEqual((await listAll(path.join(dir, "notes"))).filter((name) => name.endsWith(".tmp")), []);

    // An antivirus scanner holds the file for a moment: the save still lands.
    let refusals = 2;
    const busy = { ...fs, rename: async (from, to) => {
      if (refusals > 0) {
        refusals -= 1;
        throw Object.assign(new Error("busy"), { code: "EBUSY" });
      }
      return fs.rename(from, to);
    } };
    const landed = await store(dir, { io: busy }).savePage({ ...nb.pages[id("wa")], title: "Changed" });
    assert.equal(landed.ok, true);
    assert.equal(JSON.parse(await fs.readFile(file, "utf8")).title, "Changed");
  }

  // ---- A full disk: the save reports it and nothing is lost ---------------------------
  {
    const dir = await tempFolder();
    const nb = sampleNotebook();
    await saveAll(store(dir), nb);
    const file = path.join(dir, "notes", "pages", `${id("te")}.json`);
    const before = await fs.readFile(file, "utf8");
    const full = { ...fs, open: async (target, flags) => {
      const handle = await fs.open(target, flags);
      return {
        writeFile: async () => { throw Object.assign(new Error("no space"), { code: "ENOSPC" }); },
        sync: () => handle.sync(),
        close: () => handle.close()
      };
    } };
    const result = await store(dir, { io: full }).savePage({ ...nb.pages[id("te")], doc: textDoc("new text") });
    assert.deepEqual(result, { ok: false, error: "The disk is full." });
    assert.equal(await fs.readFile(file, "utf8"), before);
    // The page can try again once there is room.
    const retried = await store(dir).savePage({ ...nb.pages[id("te")], doc: textDoc("new text") });
    assert.equal(retried.ok, true);
  }

  // ---- Damaged files ------------------------------------------------------------------
  {
    const dir = await tempFolder();
    const nb = sampleNotebook();
    await saveAll(store(dir), nb);
    const pages = path.join(dir, "notes", "pages");

    // A page file that doesn't parse is moved aside, never deleted.
    await fs.writeFile(path.join(pages, `${id("wa")}.json`), "{ \"id\": \"wa", "utf8");
    let notes = store(dir);
    const broken = await notes.loadPage(id("wa"));
    assert.equal(broken.ok, false);
    assert.equal(broken.damaged, true);
    assert.equal(await exists(path.join(pages, `${id("wa")}.json`)), false);
    assert.equal(await fs.readFile(path.join(dir, "notes", "damaged", broken.movedTo), "utf8"), "{ \"id\": \"wa");
    // The rest of the notebook keeps working.
    assert.equal((await notes.loadNotebook()).ok, true);
    assert.equal((await notes.loadPage(id("te"))).ok, true);

    // A page file that parses but isn't a page.
    await fs.writeFile(path.join(pages, `${id("plan")}.json`), "[1,2,3]", "utf8");
    assert.equal((await notes.loadPage(id("plan"))).damaged, true);

    // A damaged notebook.json is moved aside and rebuilt from the pages.
    await fs.writeFile(path.join(dir, "notes", "notebook.json"), "\u0000\u0000garbage", "utf8");
    notes = store(dir);
    const rebuilt = await notes.loadNotebook();
    assert.equal(rebuilt.ok, true);
    assert.ok(rebuilt.damaged.some((name) => name.startsWith("notebook.json.")));
    assert.match(rebuilt.repairs.join("\n"), /rebuilt from its pages/);
    const tree = rebuilt.notebook;
    assert.deepEqual(model.children(tree, null), [id("grammar")], "the damaged plan page is not in the tree");
    assert.deepEqual(model.children(tree, id("grammar")), [id("te")]);
    assert.deepEqual(tree.journal, { "2026-12-07": id("day7") });
    assert.deepEqual(tree.trash.map((entry) => entry.id), [id("old")]);
    assert.equal(model.isInTrash(tree, id("old")), true);
    assert.equal(tree.pages[id("te")].title, "The て-form");
    // The rebuilt notebook was saved, so the next start needs no repairs.
    const again = await store(dir).loadNotebook();
    assert.deepEqual(again.repairs, []);
    assert.deepEqual(again.notebook, tree);
    // Restoring the trashed page puts it back at the top.
    const restored = model.restore(tree, id("old"));
    assert.deepEqual(model.children(restored, null), [id("grammar"), id("old")]);
  }

  // ---- notebook.json lost, or a page saved without its notebook --------------------------
  {
    const dir = await tempFolder();
    const nb = sampleNotebook();
    await saveAll(store(dir), nb);
    await fs.unlink(path.join(dir, "notes", "notebook.json"));
    const rebuilt = await store(dir).loadNotebook();
    assert.deepEqual(rebuilt.damaged, []);
    assert.deepEqual(Object.keys(rebuilt.notebook.pages).sort(), Object.keys(nb.pages).sort());
    assert.deepEqual(model.children(rebuilt.notebook, id("grammar")), [id("te"), id("wa")]);

    // A crash between saving a new page and saving the notebook: the page's
    // file is found and put back.
    const added = model.addPage(nb, { id: id("new"), parentId: id("grammar"), title: "Counting things", now: NOW + 9 }).notebook;
    const notes = store(dir);
    await notes.saveNotebook(nb);
    await notes.savePage(added.pages[id("new")]);
    const found = await store(dir).loadNotebook();
    assert.match(found.repairs.join("\n"), /put back/);
    assert.deepEqual(model.children(found.notebook, id("grammar")), [id("te"), id("wa"), id("new")]);
  }

  // ---- Path tricks in ids -----------------------------------------------------------------
  {
    const dir = await tempFolder();
    const notes = store(dir);
    const outside = path.join(dir, "escaped.json");
    const tricks = [
      "../escaped", "..\\escaped", "../../../../escaped", `${path.join(dir, "escaped")}`, "pages/../../escaped____",
      "C:\\Windows\\win.ini", "notebook", "notebook________", "ESCAPED_________", "con", "a".repeat(65), "", null, 42, {}
    ];
    for (const trick of tricks) {
      if (trick !== "notebook________") {
        assert.equal((await notes.loadPage(trick)).ok, false, String(trick));
        assert.equal((await notes.deletePage(trick)).ok, false, String(trick));
      }
      const saved = await notes.savePage({ ...model.createNotebook(), id: trick, kind: "page", doc: model.emptyDoc() });
      if (trick === "notebook________") assert.equal(saved.ok, true, "an id that only looks like a file name is a normal page");
      else assert.equal(saved.ok, false, String(trick));
    }
    assert.equal(await exists(outside), false);
    assert.deepEqual(await listAll(dir), ["notes/pages/notebook________.json"], "nothing was written anywhere else");
  }

  // ---- Oversized and non-JSON saves -----------------------------------------------------
  {
    const dir = await tempFolder();
    const notes = store(dir);
    const nb = sampleNotebook();
    const page = nb.pages[id("te")];
    const huge = { ...page, doc: textDoc("あ".repeat(800000)) };
    assert.equal((await notes.savePage(huge)).ok, false);
    const fits = { ...page, doc: textDoc("a".repeat(model.LIMITS.docBytes - 200)) };
    assert.equal((await notes.savePage(fits)).ok, true);
    // A page sent as its JSON text is checked the same way.
    assert.equal((await notes.savePage(JSON.stringify({ ...page, doc: textDoc("As text") }))).ok, true);
    assert.equal((await notes.loadPage(id("te"))).page.doc.content[0].content[0].text, "As text");
    assert.equal((await notes.savePage(JSON.stringify(huge))).ok, false);
    assert.equal((await notes.savePage(JSON.stringify({ ...page, kind: "spreadsheet" }))).ok, false);
    assert.equal((await notes.savePage(JSON.stringify({ ...page, doc: "<p>html</p>" }))).ok, false);
    assert.equal((await notes.savePage("{")).ok, false);
    assert.equal((await notes.savePage("x".repeat(MAX_PAGE_BYTES + 1))).ok, false);
    assert.equal((await notes.saveNotebook("[1, 2")).ok, false);
    assert.equal((await notes.savePage({ ...page, doc: "<p>html</p>" })).ok, false);
    assert.equal((await notes.savePage({ ...page, doc: { type: "doc", content: [{ big: 10n }] } })).ok, false);
    const looped = { ...page, doc: { type: "doc", content: [] } };
    looped.doc.content.push(looped.doc);
    assert.equal((await notes.savePage(looped)).ok, false);
    assert.equal((await notes.savePage("a page")).ok, false);
    assert.equal((await notes.savePage(null)).ok, false);
    assert.equal((await notes.savePage({ ...page, kind: "spreadsheet" })).ok, false);

    // Only JSON reaches the disk: a Date becomes text, functions and
    // undefined are dropped by the round trip.
    const odd = { ...page, title: "Dated", extra: { when: new Date(NOW) } };
    assert.equal((await notes.savePage(odd)).ok, true);
    const written = JSON.parse(await fs.readFile(path.join(dir, "notes", "pages", `${id("te")}.json`), "utf8"));
    assert.equal(written.extra, undefined, "unknown fields are not kept");

    const bigNotebook = { ...nb, pages: { ...nb.pages } };
    for (let index = 0; index < 1200; index += 1) {
      const pageId = `bulk${String(index).padStart(12, "0")}`;
      bigNotebook.pages[pageId] = { ...model.pageDetails(page), id: pageId, title: "x".repeat(200), tags: Array(20).fill("t".repeat(40)).map((tag, n) => `${n}${tag}`.slice(0, 40)) };
      bigNotebook.order = { ...bigNotebook.order, root: [...bigNotebook.order.root, pageId] };
    }
    assert.equal((await notes.saveNotebook(bigNotebook)).ok, true, "a large but allowed notebook saves");
    const tooBig = { ...nb, padding: "x".repeat(17 * 1024 * 1024) };
    assert.deepEqual(await notes.saveNotebook(tooBig), { ok: false, error: "too large" });
  }

  // ---- Saves of one page run in order; a newer waiting save replaces an older one ---------
  {
    const dir = await tempFolder();
    const nb = sampleNotebook();
    let writes = 0;
    let release;
    let gate = new Promise((resolve) => { release = resolve; });
    const slow = { ...fs, open: async (target, flags) => {
      const handle = await fs.open(target, flags);
      return {
        writeFile: async (text) => {
          writes += 1;
          await gate;
          return handle.writeFile(text);
        },
        sync: () => handle.sync(),
        close: () => handle.close()
      };
    } };
    const notes = store(dir, { io: slow });
    const page = nb.pages[id("te")];
    const saves = [1, 2, 3, 4, 5].map((n) => notes.savePage({ ...page, doc: textDoc(`version ${n}`) }));
    await new Promise((resolve) => setTimeout(resolve, 30));
    release();
    const results = await Promise.all(saves);
    assert.ok(results.every((result) => result.ok), "every caller hears that its text is saved");
    assert.equal(writes, 2, "the first save, then only the newest of the four that waited");
    const file = path.join(dir, "notes", "pages", `${id("te")}.json`);
    assert.equal(JSON.parse(await fs.readFile(file, "utf8")).doc.content[0].content[0].text, "version 5");

    // Two pages save independently.
    gate = Promise.resolve();
    const both = await Promise.all([
      notes.savePage({ ...page, doc: textDoc("te") }),
      notes.savePage({ ...nb.pages[id("wa")], doc: textDoc("wa") })
    ]);
    assert.ok(both.every((result) => result.ok));

    // flush() waits for saves already asked for.
    let slowRelease;
    gate = new Promise((resolve) => { slowRelease = resolve; });
    const lastSave = notes.savePage({ ...page, doc: textDoc("last words") });
    const flushed = notes.flush();
    setTimeout(slowRelease, 20);
    await flushed;
    // Read straight after flush: the waiting save is already on disk.
    assert.equal(JSON.parse(await fs.readFile(file, "utf8")).doc.content[0].content[0].text, "last words");
    assert.equal((await lastSave).ok, true);
  }

  // ---- Delete: a queued save can't bring a page back --------------------------------------
  {
    const dir = await tempFolder();
    const nb = sampleNotebook();
    const notes = store(dir);
    await saveAll(notes, nb);
    const file = path.join(dir, "notes", "pages", `${id("old")}.json`);
    const late = notes.savePage({ ...nb.pages[id("old")], title: "late" });
    assert.deepEqual(await notes.deletePage(id("old")), { ok: true });
    await late;
    assert.equal(await exists(file), false);
    assert.equal((await notes.savePage(nb.pages[id("old")])).ok, false, "a save after deleting is refused");
    assert.equal(await exists(file), false);
    assert.deepEqual(await notes.deletePage(id("old")), { ok: true }, "deleting twice is fine");
  }

  // ---- A notebook from a newer Skoura is never written over ---------------------------------
  {
    const dir = await tempFolder();
    await fs.mkdir(path.join(dir, "notes", "pages"), { recursive: true });
    const future = { ...model.createNotebook(), version: model.VERSION + 1, futureThing: { keep: true } };
    const text = JSON.stringify(future);
    await fs.writeFile(path.join(dir, "notes", "notebook.json"), text, "utf8");
    const notes = store(dir);
    const loaded = await notes.loadNotebook();
    assert.equal(loaded.ok, true);
    assert.equal(loaded.readOnly, true);
    assert.equal((await notes.saveNotebook(loaded.notebook)).ok, false);
    assert.equal(await fs.readFile(path.join(dir, "notes", "notebook.json"), "utf8"), text);
  }

  // ---- The queue on its own -------------------------------------------------------------------
  {
    const order = [];
    const queue = createFileQueue(async (value) => {
      order.push(value);
      await new Promise((resolve) => setTimeout(resolve, 5));
      return { ok: true, value };
    });
    const first = queue.write("a");
    const second = queue.write("b");
    const third = queue.write("c");
    assert.deepEqual(await Promise.all([first, second, third]), [{ ok: true, value: "a" }, { ok: true, value: "c" }, { ok: true, value: "c" }]);
    assert.deepEqual(order, ["a", "c"]);
    const failing = createFileQueue(async () => { throw new Error("broken disk"); });
    assert.deepEqual(await failing.write("x"), { ok: false, error: "broken disk" });
    await queue.stop();
    assert.equal((await queue.write("d")).ok, false);
  }

  // ---- Wiring: the main process and the preload --------------------------------------------
  {
    const root = path.join(__dirname, "..");
    const main = await fs.readFile(path.join(root, "src", "main", "main.js"), "utf8");
    const preload = await fs.readFile(path.join(root, "src", "main", "preload.js"), "utf8");
    for (const channel of ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page"]) {
      // Skoura's window or Notes' own window, each checked by sender; a
      // write only from the one that has the notes (handleNotesWrite).
      const reads = ["notes-load-notebook", "notes-load-page"].includes(channel);
      assert.ok(main.includes(`${reads ? "handleNotes" : "handleNotesWrite"}("${channel}"`), `${channel} goes through ${reads ? "handleNotes" : "handleNotesWrite"}`);
      assert.ok(preload.includes(`"${channel}"`), `${channel} is in the preload`);
      assert.ok(!main.includes(`ipcMain.handle("${channel}"`), `${channel} never skips the trust check`);
    }
    assert.match(main, /notesStore\.flush\(\)/, "saves finish before Skoura quits");
    const handleNotes = main.slice(main.indexOf("function handleNotes("), main.indexOf("function handleNotesWindow("));
    assert.match(handleNotes, /!isTrustedIpcSender\(event\) && !isNotesWindowSender\(event\)/, "handleNotes answers only Skoura's page or Notes' own page");
    const writes = main.slice(main.indexOf("function mayWriteNotes("), main.indexOf("function handleNotesWindow("));
    assert.match(writes, /notesWindow\.isOpen\(\) \? isNotesWindowSender\(event\) : isTrustedIpcSender\(event\)/, "only one place writes the notes at a time");
    assert.match(writes, /handleNotes\(channel, \(event, \.\.\.args\) => \{\s*if \(!mayWriteNotes\(event\)\) return NOTES_ELSEWHERE;/, "every write asks who has the notes");
    assert.match(writes, /if \(notesRestoredBy && event\.sender === notesRestoredBy\) return NOTES_RESTORED;/, "and a page that just restored the notes writes nothing until it reloads");
    const trusted = main.slice(main.indexOf("function isTrustedIpcSender("), main.indexOf("function isNotesWindowSender("));
    assert.match(trusted, /notesWindow\.isSender\(event\?\.sender\)\) return false/, "Notes' window is never Skoura's trusted page");
  }

  process.stdout.write("Notes store tests passed.\n");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
