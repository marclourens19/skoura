"use strict";

// Notes in every backup path: the whole notebook as one bundle (for a backup
// file), restoring it with the old notes kept until the rest has worked,
// daily copies with shared pictures, "Delete all local data", a restore
// stopped half way, and Markdown export to disk.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");
const model = require("../src/shared/notes-model.js");
const { createNotesStore, checkBundle } = require("../src/main/notes-store.js");
const { createNotesBackups, KEEP_DAYS } = require("../src/main/notes-backups.js");
const { exportNotebook, exportPage } = require("../src/main/notes-export.js");

const NOW = Date.UTC(2026, 11, 8, 9);
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");

async function tempFolder() {
  return fs.mkdtemp(path.join(os.tmpdir(), "skoura-notes-backups-"));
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

// A real 4 x 4 PNG, different for each seed, shaped as Skoura keeps one
// (a restore leaves out anything else).
function pngChunk(type, body) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(body.length);
  const typed = Buffer.concat([Buffer.from(type, "latin1"), body]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(typed) >>> 0);
  return Buffer.concat([length, typed, crc]);
}

function picture(seed) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(4, 0);
  header.writeUInt32BE(4, 4);
  header[8] = 8;
  header[9] = 2;
  const rows = Buffer.alloc(4 * 13);
  for (let row = 0; row < 4; row += 1) rows.write(String(seed).padEnd(12, ".").slice(0, 12), row * 13 + 1, "latin1");
  const bytes = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", zlib.deflateSync(rows)),
    pngChunk("IEND", Buffer.alloc(0))
  ]);
  return { name: `${crypto.createHash("sha256").update(bytes).digest("hex")}.png`, bytes };
}

const textDoc = (value) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: value }] }] });
const imageDoc = (name) => ({ type: "doc", content: [{ type: "image", attrs: { src: `skoura-note-file:${name}`, alt: "" } }] });

function sampleNotebook(label = "first") {
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: id("grammar"), title: `Grammar ${label}`, now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("te"), parentId: id("grammar"), title: "The て-form", now: NOW }).notebook;
  nb = model.setDoc(nb, id("te"), textDoc(`食べる → 食べて (${label})`), { now: NOW });
  return nb;
}

async function saveAll(notes, nb) {
  for (const page of Object.values(nb.pages)) assert.equal((await notes.savePage(page)).ok, true);
  assert.equal((await notes.saveNotebook(nb)).ok, true);
}

async function addPicture(notesDir, pic) {
  await fs.mkdir(path.join(notesDir, "attachments"), { recursive: true });
  await fs.writeFile(path.join(notesDir, "attachments", pic.name), pic.bytes);
}

(async () => {
  // ---- The whole notebook as one bundle, and back -----------------------------------
  {
    const dir = await tempFolder();
    const notesDir = path.join(dir, "notes");
    const notes = createNotesStore({ directory: notesDir, now: () => NOW });
    const nb = sampleNotebook();
    await saveAll(notes, nb);
    const pic = picture(1);
    await addPicture(notesDir, pic);
    await fs.writeFile(path.join(notesDir, "attachments", "not-a-picture.exe"), "x");

    const exported = await notes.exportBundle();
    assert.equal(exported.ok, true);
    const { bundle } = exported;
    assert.equal(bundle.version, 1);
    assert.deepEqual(Object.keys(bundle.pages).sort(), [id("grammar"), id("te")]);
    assert.deepEqual(bundle.pages[id("te")].doc, nb.pages[id("te")].doc);
    assert.equal(bundle.notebook.pages[id("te")].doc, undefined, "the notebook part holds no page text");
    assert.deepEqual(Object.keys(bundle.attachments), [pic.name], "only real pictures go in");
    assert.deepEqual(Buffer.from(bundle.attachments[pic.name], "base64"), pic.bytes);

    // A bundle survives a trip through a JSON file.
    const fromFile = JSON.parse(JSON.stringify(bundle));
    const checked = checkBundle(fromFile, { now: NOW });
    assert.equal(checked.ok, true);
    assert.deepEqual(checked.summary, { pages: 2, pictures: 1, picturesLeftOut: 0 });

    // Restore a different notebook over it; the old one waits until finish().
    const other = sampleNotebook("second");
    const otherBundle = { version: 1, notebook: model.normaliseNotebook(JSON.parse(JSON.stringify(other)), { now: NOW }).notebook, pages: other.pages, attachments: {} };
    const swap = await notes.replaceWith(JSON.parse(JSON.stringify(otherBundle)));
    assert.equal(swap.ok, true);
    assert.deepEqual(swap.summary, { pages: 2, pictures: 0, picturesLeftOut: 0 });
    assert.equal((await notes.savePage(other.pages[id("te")])).ok, false, "no saves while a restore is open");
    const aside = (await fs.readdir(dir)).filter((name) => name.startsWith("notes.before-restore-"));
    assert.equal(aside.length, 1, "the old notes are kept aside");
    // undo(): the old notes come back exactly.
    assert.deepEqual(await swap.undo(), { ok: true });
    assert.deepEqual((await fs.readdir(dir)).sort(), ["notes"]);
    const back = await notes.loadPage(id("te"));
    assert.equal(back.page.doc.content[0].content[0].text, "食べる → 食べて (first)");
    assert.ok(await exists(path.join(notesDir, "attachments", pic.name)));
    assert.equal((await notes.savePage(nb.pages[id("te")])).ok, true, "saving works again after undo");

    // finish(): the restored notes stay, the old ones go.
    const again = await notes.replaceWith(JSON.parse(JSON.stringify(otherBundle)));
    assert.deepEqual(await again.finish(), { ok: true });
    assert.deepEqual((await fs.readdir(dir)).sort(), ["notes"]);
    const loaded = await notes.loadNotebook();
    assert.deepEqual(loaded.repairs, []);
    assert.equal(loaded.notebook.pages[id("grammar")].title, "Grammar second");
    assert.equal((await notes.loadPage(id("te"))).page.doc.content[0].content[0].text, "食べる → 食べて (second)");
    assert.equal(await exists(path.join(notesDir, "attachments")), false, "a restore replaces, it doesn't merge");
    assert.equal((await notes.savePage(other.pages[id("te")])).ok, true, "saving works again after finish");
  }

  // ---- Checking a bundle before anything changes ----------------------------------------
  {
    const nb = sampleNotebook();
    const good = picture(2);
    const base = { version: 1, notebook: nb, pages: nb.pages, attachments: { [good.name]: good.bytes.toString("base64") } };
    for (const bad of [null, "notes", [], { version: 0 }, { version: "1" }]) assert.equal(checkBundle(bad).ok, false);
    assert.match(checkBundle({ ...base, version: 2 }).error, /newer Skoura/);
    assert.match(checkBundle({ ...base, notebook: { ...nb, version: model.VERSION + 1 } }).error, /newer Skoura/);

    // A picture whose bytes don't match its name, or with a strange name, is left out.
    const lying = { ...base, attachments: {
      [good.name]: good.bytes.toString("base64"),
      [`${"b".repeat(64)}.png`]: Buffer.from("other").toString("base64"),
      "../../evil.png": "eA==",
      [`${"c".repeat(64)}.exe`]: "eA==",
      [`${"d".repeat(64)}.png`]: 42
    } };
    const checked = checkBundle(lying, { now: NOW });
    assert.deepEqual([...checked.attachments.keys()], [good.name]);
    assert.equal(checked.summary.picturesLeftOut, 4);

    // A picture Skoura could never have kept is left out too: a crafted
    // backup can't bring in hidden data, or a picture too big to draw, that
    // adding a picture in Notes would have refused (notes-pictures.js).
    const named = (bytes, type) => `${crypto.createHash("sha256").update(bytes).digest("hex")}.${type}`;
    const pngOf = (width, height, extra = []) => {
      const header = Buffer.alloc(13);
      header.writeUInt32BE(width, 0);
      header.writeUInt32BE(height, 4);
      header[8] = 8;
      header[9] = 2;
      return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk("IHDR", header),
        ...extra, pngChunk("IDAT", zlib.deflateSync(Buffer.alloc(13))), pngChunk("IEND", Buffer.alloc(0))]);
    };
    const segment = (marker, body) => {
      const head = Buffer.from([0xff, marker, 0, 0]);
      head.writeUInt16BE(body.length + 2, 2);
      return Buffer.concat([head, body]);
    };
    // A JPEG laid out as Skoura's encoder writes one; `before` goes after its JFIF header.
    const jpegOf = (width, height, before = [], after = Buffer.alloc(0)) => {
      const frame = Buffer.from([8, 0, 0, 0, 0, 1, 1, 0x11, 0]);
      frame.writeUInt16BE(height, 1);
      frame.writeUInt16BE(width, 3);
      return Buffer.concat([Buffer.from([0xff, 0xd8]), segment(0xe0, Buffer.from("JFIF\0\x01\x01\0\0\x01\0\x01\0\0", "latin1")),
        ...before, segment(0xdb, Buffer.alloc(65)), segment(0xc0, frame), segment(0xc4, Buffer.alloc(29)),
        segment(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56]), Buffer.from([0xff, 0xd9]), after]);
    };
    const keptPng = pngOf(2400, 10);
    const keptJpeg = jpegOf(10, 2400);
    const profiled = jpegOf(30, 20, [segment(0xe2, Buffer.from("ICC_PROFILE\0\x01\x01 a colour profile", "latin1"))]);
    const crafted = [
      ["text in a PNG", pngOf(30, 20, [pngChunk("tEXt", Buffer.from("Author\0Someone", "latin1"))]), "png"],
      ["Exif in a PNG", pngOf(30, 20, [pngChunk("eXIf", Buffer.from("MM\0*GPS", "latin1"))]), "png"],
      ["data after a PNG's end", Buffer.concat([pngOf(30, 20), Buffer.from("hidden")]), "png"],
      ["a PNG over 2,400 px", pngOf(2401, 10), "png"],
      ["a PNG bomb", pngOf(20000, 20000), "png"],
      ["Exif in a JPEG", jpegOf(30, 20, [segment(0xe1, Buffer.from("Exif\0\0GPSLatitude 51.5074 N", "latin1"))]), "jpg"],
      ["a comment in a JPEG", jpegOf(30, 20, [segment(0xfe, Buffer.from("a comment"))]), "jpg"],
      ["an APP2 that isn't a profile", jpegOf(30, 20, [segment(0xe2, Buffer.from("FPXR\0 hidden", "latin1"))]), "jpg"],
      ["data after a JPEG's end", jpegOf(30, 20, [], Buffer.from("hidden")), "jpg"],
      ["a JPEG over 2,400 px", jpegOf(2401, 10), "jpg"],
      ["a PNG named .jpg", pngOf(30, 20), "jpg"],
      ["a GIF", Buffer.from("GIF89a\x0a\0\x0a\0\0\0\0;", "latin1"), "gif"],
      ["not a picture", Buffer.from("not a picture"), "png"]
    ];
    const craftedBundle = { ...base, attachments: Object.fromEntries([
      ...[keptPng, keptJpeg, profiled].map((bytes, index) => [named(bytes, index ? "jpg" : "png"), bytes.toString("base64")]),
      ...crafted.map(([, bytes, type]) => [named(bytes, type), bytes.toString("base64")])
    ]) };
    const sifted = checkBundle(craftedBundle, { now: NOW });
    assert.deepEqual([...sifted.attachments.keys()].sort(), [named(keptPng, "png"), named(keptJpeg, "jpg"), named(profiled, "jpg")].sort(),
      "only pictures as Skoura keeps them are restored");
    assert.equal(sifted.summary.picturesLeftOut, crafted.length);
    for (const [label, bytes, type] of crafted) {
      const one = checkBundle({ ...base, attachments: { [named(bytes, type)]: bytes.toString("base64") } }, { now: NOW });
      assert.equal(one.attachments.size, 0, `${label} is left out`);
    }

    // A page with an entry but no place in the notebook is put back; a page
    // in the notebook with no entry keeps its details with an empty text;
    // a damaged text becomes an empty one.
    const extra = { ...nb.pages[id("te")], id: id("extra"), title: "Only in pages" };
    const partial = {
      version: 1,
      notebook: { ...nb, pages: { [id("grammar")]: model.pageDetails(nb.pages[id("grammar")]), [id("te")]: model.pageDetails(nb.pages[id("te")]) } },
      pages: { [id("te")]: { ...nb.pages[id("te")], doc: "<p>html</p>" }, [id("extra")]: extra, "../escape": extra },
      attachments: {}
    };
    const repaired = checkBundle(partial, { now: NOW });
    assert.equal(repaired.ok, true);
    assert.deepEqual(Object.keys(repaired.pages).sort(), [id("extra"), id("grammar"), id("te")]);
    assert.equal(repaired.pages[id("extra")].title, "Only in pages");
    assert.deepEqual(repaired.pages[id("te")].doc, model.emptyDoc());
    assert.deepEqual(repaired.pages[id("grammar")].doc, model.emptyDoc());
    assert.ok(repaired.notebook.order[id("grammar")].includes(id("extra")), "it goes back under the parent it remembers");

    // An empty bundle is a valid (empty) notebook.
    assert.deepEqual(checkBundle({ version: 1 }).summary, { pages: 0, pictures: 0, picturesLeftOut: 0 });
  }

  // ---- A restore stopped half way --------------------------------------------------------
  {
    const dir = await tempFolder();
    const notesDir = path.join(dir, "notes");
    await saveAll(createNotesStore({ directory: notesDir, now: () => NOW }), sampleNotebook());

    // Stopped after the new folder was half written: it is removed.
    await fs.mkdir(path.join(dir, "notes.restoring-1-2", "pages"), { recursive: true });
    let notes = createNotesStore({ directory: notesDir, now: () => NOW });
    assert.equal((await notes.loadNotebook()).notebook.pages[id("grammar")].title, "Grammar first");
    assert.deepEqual((await fs.readdir(dir)).sort(), ["notes"]);

    // Stopped after the old notes were moved aside, before the new ones
    // were renamed in: the old ones come back.
    await fs.rename(notesDir, path.join(dir, "notes.before-restore-3-4"));
    await fs.mkdir(path.join(dir, "notes.restoring-3-4"));
    notes = createNotesStore({ directory: notesDir, now: () => NOW });
    assert.equal((await notes.loadNotebook()).notebook.pages[id("grammar")].title, "Grammar first");
    assert.deepEqual((await fs.readdir(dir)).sort(), ["notes"]);

    // Stopped after the swap, before finish(): the restored notes stay and
    // the old copy is cleared.
    await fs.mkdir(path.join(dir, "notes.before-restore-5-6"));
    notes = createNotesStore({ directory: notesDir, now: () => NOW });
    await notes.loadNotebook();
    assert.deepEqual((await fs.readdir(dir)).sort(), ["notes"]);
  }

  // ---- A restore whose writing fails leaves the old notes whole ------------------------------
  {
    const dir = await tempFolder();
    const notesDir = path.join(dir, "notes");
    const nb = sampleNotebook();
    await saveAll(createNotesStore({ directory: notesDir, now: () => NOW }), nb);
    const before = await listAll(notesDir);
    let writes = 0;
    const failing = { ...fs, writeFile: async (...args) => {
      writes += 1;
      if (writes === 2) throw Object.assign(new Error("no space"), { code: "ENOSPC" });
      return fs.writeFile(...args);
    } };
    const notes = createNotesStore({ directory: notesDir, io: failing, now: () => NOW });
    const result = await notes.replaceWith({ version: 1, notebook: sampleNotebook("x"), pages: sampleNotebook("x").pages, attachments: {} });
    assert.equal(result.ok, false);
    assert.deepEqual(await listAll(notesDir), before);
    assert.deepEqual((await fs.readdir(dir)).sort(), ["notes"]);
    assert.equal((await notes.loadNotebook()).notebook.pages[id("grammar")].title, "Grammar first");
    assert.equal((await notes.savePage(nb.pages[id("te")])).ok, true, "saving works again");
  }

  // ---- Delete all local data --------------------------------------------------------------------
  {
    const dir = await tempFolder();
    const notesDir = path.join(dir, "notes");
    const notes = createNotesStore({ directory: notesDir, now: () => NOW });
    const nb = sampleNotebook();
    await saveAll(notes, nb);
    await addPicture(notesDir, picture(3));
    const late = notes.savePage({ ...nb.pages[id("te")], title: "late" });
    assert.deepEqual(await notes.removeAll(), { ok: true });
    await late;
    assert.equal(await exists(notesDir), false);
    assert.equal((await notes.savePage(nb.pages[id("te")])).ok, false, "nothing is written until the page reloads");
    assert.equal(await exists(notesDir), false);
    notes.resume();
    const fresh = await notes.loadNotebook();
    assert.deepEqual(fresh.notebook, model.createNotebook());
    assert.equal((await notes.savePage(nb.pages[id("te")])).ok, true, "after the reload, saving starts again");
  }

  // ---- Daily copies ---------------------------------------------------------------------------------
  {
    const dir = await tempFolder();
    const notesDir = path.join(dir, "notes");
    const backupsDir = path.join(dir, "backups");
    let today = new Date(2026, 11, 1, 10);
    const backups = createNotesBackups({ backupsDir, notesDir, now: () => today });
    const notes = createNotesStore({ directory: notesDir, now: () => NOW });
    notes.setBeforeWrite(() => backups.takeDailyBackup());

    // No notes yet: no copy.
    let nb = sampleNotebook("day 1");
    await saveAll(notes, nb);
    assert.deepEqual(await backups.list(), [], "the first save of all has nothing to copy yet");

    // Each later day: the notes as they stood before its first change.
    const pics = [];
    for (let day = 2; day <= 10; day += 1) {
      today = new Date(2026, 11, day, 10);
      const pic = picture(day);
      pics.push(pic);
      nb = model.rename(nb, id("grammar"), `Grammar day ${day}`, { now: NOW });
      await notes.savePage(nb.pages[id("grammar")]);
      await notes.saveNotebook(nb);
      await addPicture(notesDir, pic);
    }
    const days = await backups.list();
    assert.equal(days.length, KEEP_DAYS);
    assert.deepEqual(days, ["2026-12-10", "2026-12-09", "2026-12-08", "2026-12-07", "2026-12-06", "2026-12-05", "2026-12-04"]);
    const tenth = await backups.readBundle("2026-12-10");
    assert.equal(tenth.ok, true);
    assert.equal(tenth.bundle.notebook.pages[id("grammar")].title, "Grammar day 9", "the copy holds the notes from before the day's first change");
    assert.equal(Object.keys(tenth.bundle.attachments).length, 8, "every picture the notes had that day");

    // Pictures are kept once and shared; ones no kept day has are removed.
    const shared = await fs.readdir(path.join(backupsDir, "notes-attachments"));
    assert.equal(shared.length, 8);
    assert.ok(!shared.includes(pics[8].name), "a picture added after the last copy isn't there yet");
    const oldest = await backups.readBundle("2026-12-04");
    assert.equal(Object.keys(oldest.bundle.attachments).length, 2);

    // Saves later the same day take no new copy.
    const before = await listAll(backupsDir);
    await notes.savePage(nb.pages[id("te")]);
    assert.deepEqual(await listAll(backupsDir), before);

    // A day's copy restores through the same checked path.
    const swap = await notes.replaceWith(oldest.bundle);
    assert.equal(swap.ok, true);
    await swap.finish();
    assert.equal((await notes.loadNotebook()).notebook.pages[id("grammar")].title, "Grammar day 3");
    assert.equal((await fs.readdir(path.join(notesDir, "attachments"))).length, 2);

    // Only plain dates; a day without notes says so.
    assert.equal((await backups.readBundle("../notes")).ok, false);
    assert.equal((await backups.readBundle("2026-11-01")).missing, true);

    // A copy stopped half way is cleared by the next prune.
    await fs.mkdir(path.join(backupsDir, "notes-2026-12-11.123-1.tmp"));
    await backups.prune();
    assert.ok(!(await fs.readdir(backupsDir)).some((name) => name.endsWith(".tmp")));

    // After "Delete all local data" removed the backups folder, no copy is
    // taken again that day.
    await fs.rm(backupsDir, { recursive: true, force: true });
    today = new Date(2026, 11, 11, 10);
    backups.forgetToday();
    await notes.savePage(nb.pages[id("te")]);
    assert.equal(await exists(backupsDir), false);
  }

  // ---- A copy that fails never stops a save ---------------------------------------------------------
  {
    const dir = await tempFolder();
    const notesDir = path.join(dir, "notes");
    const notes = createNotesStore({ directory: notesDir, now: () => NOW });
    await saveAll(notes, sampleNotebook());
    const broken = createNotesBackups({
      backupsDir: path.join(dir, "backups"),
      notesDir,
      io: { ...fs, copyFile: async () => { throw new Error("disk error"); } },
      now: () => new Date(2026, 11, 9)
    });
    notes.setBeforeWrite(() => broken.takeDailyBackup());
    assert.equal((await notes.savePage(sampleNotebook().pages[id("te")])).ok, true);
    assert.deepEqual(await broken.list(), []);
  }

  // ---- Markdown export to disk ---------------------------------------------------------------------------
  {
    const dir = await tempFolder();
    const pic = picture(9);
    let nb = sampleNotebook();
    nb = model.setDoc(nb, id("grammar"), imageDoc(pic.name), { now: NOW });
    const bundle = { version: 1, notebook: nb, pages: nb.pages, attachments: { [pic.name]: pic.bytes.toString("base64") } };
    const out = path.join(dir, "out");
    await fs.mkdir(out);
    const first = await exportNotebook(bundle, out, { now: new Date(2026, 11, 8) });
    assert.equal(first.ok, true);
    assert.equal(first.pages, 2);
    assert.equal(first.pictures, 1);
    assert.deepEqual(await listAll(out), [
      "Skoura Notes 2026-12-08/Grammar first.md",
      "Skoura Notes 2026-12-08/Grammar first/The て-form.md",
      `Skoura Notes 2026-12-08/pictures/${pic.name}`
    ]);
    // A second export never writes over the first.
    const second = await exportNotebook(bundle, out, { now: new Date(2026, 11, 8) });
    assert.equal(path.basename(second.folder), "Skoura Notes 2026-12-08 (2)");
    assert.deepEqual(await fs.readFile(path.join(out, "Skoura Notes 2026-12-08", "pictures", pic.name)), pic.bytes);

    // One page, with its picture in a folder beside it.
    const file = path.join(dir, "Grammar.md");
    const one = await exportPage(bundle, id("grammar"), file);
    assert.equal(one.ok, true);
    assert.equal(one.pictures, 1);
    assert.match(await fs.readFile(file, "utf8"), new RegExp(`!\\[\\]\\(Grammar%20pictures/${pic.name}\\)`));
    assert.ok(await exists(path.join(dir, "Grammar pictures", pic.name)));
    // Again to the same file (Windows' Save dialog asked to replace it): it
    // goes beside it as "Grammar (2).md", and the first is left as it was.
    const firstText = await fs.readFile(file, "utf8");
    await fs.writeFile(path.join(dir, "Mine.md"), "the learner's own file");
    const twice = await exportPage(bundle, id("grammar"), file);
    assert.equal(twice.ok, true);
    assert.equal(twice.name, "Grammar (2).md");
    assert.equal(twice.file, path.join(dir, "Grammar (2).md"));
    assert.equal(await fs.readFile(file, "utf8"), firstText, "a page export never writes over a file");
    assert.match(await fs.readFile(twice.file, "utf8"), new RegExp(`!\\[\\]\\(Grammar%20\\(2\\)%20pictures/${pic.name}\\)`));
    assert.ok(await exists(path.join(dir, "Grammar (2) pictures", pic.name)), "the picture folder is never written over");
    // A file that isn't an export is never written over either.
    const mine = await exportPage(bundle, id("grammar"), path.join(dir, "Mine.md"));
    assert.equal(mine.name, "Mine (2).md");
    assert.equal(await fs.readFile(path.join(dir, "Mine.md"), "utf8"), "the learner's own file");
    assert.equal((await exportPage(bundle, "../x", file)).ok, false);
  }

  // ---- Wiring --------------------------------------------------------------------------------------------------
  {
    const root = path.join(__dirname, "..");
    const main = await fs.readFile(path.join(root, "src", "main", "main.js"), "utf8");
    const preload = await fs.readFile(path.join(root, "src", "main", "preload.js"), "utf8");
    // Restoring is Skoura's window only; export works from either window.
    for (const channel of ["notes-restore-begin", "notes-restore-end"]) {
      assert.ok(main.includes(`handleTrusted("${channel}"`), `${channel} goes through handleTrusted`);
      assert.ok(preload.includes(`"${channel}"`), `${channel} is in the preload`);
    }
    for (const channel of ["notes-export-markdown"]) {
      assert.ok(main.includes(`handleNotes("${channel}"`), `${channel} goes through handleNotes`);
      assert.ok(preload.includes(`"${channel}"`), `${channel} is in the preload`);
    }
    const clear = main.slice(main.indexOf("async function clearAllLocalData"), main.indexOf("function requestAnkiStore"));
    assert.match(clear, /notesStore\.removeAll\(\)/, "Delete all local data removes the notes");
    assert.match(clear, /notesBackups\.forgetToday\(\)/);
    assert.match(main, /backup\.notes = notes\.bundle/, "an exported backup file carries the notes");
    assert.match(main, /takeNotesFromBackup\(await fs\.readFile/, "an imported backup's notes stay in the main process");
    // The day's first change to the notes keeps their copy, then the study
    // data's, so the day is listed in Settings.
    assert.match(main, /notesStore\.setBeforeWrite\(async \(\) => \{\s*await notesBackups\.takeDailyBackup\(\);\s*const backup = await autoBackups\.takeDailyBackup\(\);/);
  }

  process.stdout.write("Notes backup tests passed (bundle, restore and undo, daily copies, delete all, Markdown export).\n");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
