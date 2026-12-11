"use strict";

// The notebook's rules (src/shared/notes-model.js): every operation, every
// limit, and every repair made to a damaged or hand-edited notebook.

const assert = require("node:assert/strict");
const model = require("../src/shared/notes-model.js");

const NOW = Date.UTC(2026, 11, 8, 9, 0, 0);
const LATER = NOW + 60 * 1000;
const opts = { now: NOW };

// Readable fixed ids: the name in lower case, padded to the 16-character
// minimum.
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");
let counter = 0;
const nextId = () => `gen${String(counter += 1).padStart(13, "0")}`;

// Every operation must leave what it was given untouched.
function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) freeze(value[key]);
  }
  return value;
}

function throwsCode(fn, code) {
  assert.throws(fn, (error) => error instanceof model.NotesModelError && error.code === code);
}

// A small tree:  A (A1, A2 (A2a)), B ; plus a plan P under B.
function sample() {
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: id("A"), title: "Grammar", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("B"), title: "Kanji", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("A1"), parentId: id("A"), title: "The て-form", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("A2"), parentId: id("A"), title: "は or が?", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("A2a"), parentId: id("A2"), title: "Examples", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("P"), parentId: id("B"), kind: "plan", title: "Ready for SJP-5", now: NOW }).notebook;
  return freeze(nb);
}

// The notebook as it would come back from disk must already be normal.
function assertClean(nb) {
  const { notebook, repairs } = model.normaliseNotebook(JSON.parse(JSON.stringify(nb)), opts);
  assert.deepEqual(repairs, []);
  assert.deepEqual(notebook, JSON.parse(JSON.stringify(nb)));
}

// ---- IDs, dates, titles, icons ------------------------------------------------

{
  const ids = new Set();
  for (let index = 0; index < 2000; index += 1) {
    const fresh = model.newId();
    assert.ok(model.isId(fresh), fresh);
    assert.ok(fresh.length >= 16);
    ids.add(fresh);
  }
  assert.equal(ids.size, 2000, "ids never repeat");
  for (const bad of ["", "short", "../../etc/passwd_", "a/b\\c_____________", "x".repeat(65), "Upper_case_______", "page.json_______", null, 12345678901234567]) {
    assert.equal(model.isId(bad), false, String(bad));
  }

  assert.equal(model.isDate("2026-12-08"), true);
  assert.equal(model.isDate("2028-02-29"), true);
  for (const bad of ["2026-02-29", "2026-13-01", "2026-12-32", "2026-1-1", "1999-12-31", "12/08/2026", null]) {
    assert.equal(model.isDate(bad), false, String(bad));
  }
  assert.equal(model.journalTitle("2026-12-07"), "Monday 7 December 2026");
  assert.equal(model.journalTitle("2026-12-08"), "Tuesday 8 December 2026");
  throwsCode(() => model.journalTitle("2026-02-30"), "bad-input");
  assert.equal(model.weekdayKanji("2026-12-07"), "月");
  assert.equal(model.weekdayKanji("2026-12-13"), "日");
  assert.equal(model.weekdayKanji("2026-02-30"), null);
  assert.equal(model.iconGlyph({ kind: "journal", date: "2026-12-08", title: "Tuesday 8 December 2026", icon: null }), "火", "a journal day shows its weekday's kanji");
  assert.equal(model.iconGlyph({ kind: "journal", date: "2026-12-08", title: "Tuesday", icon: { glyph: "旅" } }), "旅");

  assert.equal(model.iconGlyph({ title: "The て-form", icon: { glyph: "て" } }), "て");
  assert.equal(model.iconGlyph({ title: "  (1) Counting", icon: null }), "1");
  assert.equal(model.iconGlyph({ title: "は or が?" }), "は");
  assert.equal(model.iconGlyph({ title: "?!" }), model.DEFAULT_GLYPH);
}

// ---- Adding pages ---------------------------------------------------------------

{
  const nb = sample();
  assert.deepEqual(model.children(nb, null), [id("A"), id("B")]);
  assert.deepEqual(model.children(nb, id("A")), [id("A1"), id("A2")]);
  assert.equal(nb.pages[id("A1")].parentId, id("A"));
  assert.equal(nb.pages[id("A")].parentId, null);
  assert.deepEqual(nb.pages[id("A")].doc, model.emptyDoc());
  assert.equal(nb.pages[id("A")].createdAt, NOW);
  assert.deepEqual(nb.pages[id("P")].plan, { examDate: null, rows: [], view: "table", sort: null });
  assert.deepEqual(model.plans(nb), [id("P")]);
  assertClean(nb);

  // At an index; past the end goes last.
  let next = model.addPage(nb, { id: id("C"), index: 1, title: "Vocab", now: NOW }).notebook;
  assert.deepEqual(model.children(next, null), [id("A"), id("C"), id("B")]);
  next = model.addPage(next, { id: id("D"), index: 99, now: NOW }).notebook;
  assert.deepEqual(model.children(next, null), [id("A"), id("C"), id("B"), id("D")]);
  assert.equal(next.pages[id("D")].title, "");

  // A fresh random id when none is given.
  const made = model.addPage(nb, { title: "x", now: NOW });
  assert.ok(model.isId(made.id));
  assert.ok(made.notebook.pages[made.id]);

  // Titles are one clean line, at most 200 characters (counted as characters).
  const long = model.addPage(nb, { id: id("L"), title: `  a\n\tb\u0000c  ${"語".repeat(300)}`, now: NOW }).notebook;
  assert.ok(long.pages[id("L")].title.startsWith("a b c "));
  assert.equal(Array.from(long.pages[id("L")].title).length, model.LIMITS.titleLength);

  throwsCode(() => model.addPage(nb, { id: id("A"), now: NOW }), "bad-id");
  throwsCode(() => model.addPage(nb, { id: "../escape", now: NOW }), "bad-id");
  throwsCode(() => model.addPage(nb, { parentId: id("nope"), now: NOW }), "not-found");
  throwsCode(() => model.addPage(nb, { kind: "journal", now: NOW }), "bad-input");
  throwsCode(() => model.addPage(nb, { kind: "spreadsheet", now: NOW }), "bad-input");
}

// ---- The 10,000-page limit ------------------------------------------------------

{
  let nb = model.createNotebook();
  const pages = {};
  const root = [];
  for (let index = 0; index < model.LIMITS.pages; index += 1) {
    const pageId = `p${String(index).padStart(15, "0")}`;
    pages[pageId] = { id: pageId, kind: "page", title: "", icon: null, links: {}, tags: [], parentId: null,
      trashedAt: null, createdAt: NOW, editedAt: NOW, doc: model.emptyDoc() };
    root.push(pageId);
  }
  nb = { ...nb, pages, order: { root } };
  assert.equal(model.pageCount(nb), 10000);
  throwsCode(() => model.addPage(nb, { now: NOW }), "limit");
  throwsCode(() => model.journalPage(nb, "2026-12-08", opts), "limit");
  throwsCode(() => model.duplicate(nb, root[0], opts), "limit");
  // A notebook over the limit still loads whole: nothing is dropped.
  pages.extra___________ = { ...pages[root[0]], id: "extra___________" };
  const loaded = model.normaliseNotebook({ ...nb, pages, order: { root: [...root, "extra___________"] } }, opts);
  assert.equal(model.pageCount(loaded.notebook), 10001);
}

// ---- Rename, icon, tags, lesson, text ------------------------------------------

{
  const nb = sample();
  const renamed = model.rename(nb, id("A1"), "  The te-form \n", { now: LATER });
  assert.equal(renamed.pages[id("A1")].title, "The te-form");
  assert.equal(renamed.pages[id("A1")].editedAt, LATER);
  assert.equal(nb.pages[id("A1")].title, "The て-form", "the old notebook is untouched");
  assert.equal(renamed.pages[id("A2")], nb.pages[id("A2")], "untouched pages are shared");

  let next = model.setIcon(nb, id("A1"), "て", { now: LATER });
  assert.deepEqual(next.pages[id("A1")].icon, { glyph: "て" });
  next = model.setIcon(next, id("A1"), "漢", opts);
  assert.deepEqual(next.pages[id("A1")].icon, { glyph: "漢" });
  next = model.setIcon(next, id("A1"), "A", opts);
  next = model.setIcon(next, id("A1"), "７", opts);
  next = model.setIcon(next, id("A1"), null, opts);
  assert.equal(next.pages[id("A1")].icon, null);
  // が written as か + a combining mark is one character once composed.
  next = model.setIcon(nb, id("A1"), "が", opts);
  assert.deepEqual(next.pages[id("A1")].icon, { glyph: "が" });
  // One of the bundled icons, kept by name.
  next = model.setIcon(nb, id("A1"), { symbol: "book-open" }, opts);
  assert.deepEqual(next.pages[id("A1")].icon, { symbol: "book-open" });
  assert.equal(model.iconSymbol(next.pages[id("A1")]), "book-open");
  assert.equal(model.iconGlyph(next.pages[id("A1")]), "T", "an icon page still has a letter to fall back on");
  assert.equal(model.normalisePage({ ...next.pages[id("A1")], icon: { symbol: "Book Open!" } }, { now: LATER }).icon, null, "an odd icon name is dropped");
  for (const bad of [{ symbol: "../x" }, { symbol: "a".repeat(49) }, { symbol: "" }, {}, "★", "😀", "ab", "", " ", "!", "→", "🇯🇵", 7]) {
    throwsCode(() => model.setIcon(nb, id("A1"), bad, opts), "bad-input");
  }

  const tagged = model.setTags(nb, id("A1"), ["verbs", " Verbs ", "Unit 7", "", "x".repeat(60)], opts);
  assert.deepEqual(tagged.pages[id("A1")].tags, ["verbs", "Unit 7", "x".repeat(40)]);
  throwsCode(() => model.setTags(nb, id("A1"), Array.from({ length: 21 }, (_, n) => `t${n}`), opts), "limit");
  throwsCode(() => model.setTags(nb, id("A1"), "verbs", opts), "bad-input");

  const lesson = { type: "grammar-lesson", id: "45", label: "Lesson 45 · Linking Actions with て" };
  const linked = model.setLesson(nb, id("A1"), lesson, opts);
  assert.deepEqual(linked.pages[id("A1")].links.lesson, lesson);
  const noLabel = model.setLesson(nb, id("A1"), { type: "kanji", id: "日" }, opts);
  assert.deepEqual(noLabel.pages[id("A1")].links.lesson, { type: "kanji", id: "日", label: "日" });
  assert.deepEqual(model.setLesson(linked, id("A1"), null, opts).pages[id("A1")].links, {});
  throwsCode(() => model.setLesson(nb, id("A1"), { type: "website", id: "x" }, opts), "bad-input");
  throwsCode(() => model.setLesson(nb, id("A1"), { type: "kanji", id: "  " }, opts), "bad-input");

  const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "食べる → 食べて" }] }] };
  const written = model.setDoc(nb, id("A1"), doc, { now: LATER });
  assert.deepEqual(written.pages[id("A1")].doc, doc);
  assert.equal(written.pages[id("A1")].editedAt, LATER);
  throwsCode(() => model.setDoc(nb, id("A1"), "<p>html</p>", opts), "bad-input");
  throwsCode(() => model.setDoc(nb, id("A1"), { type: "paragraph" }, opts), "bad-input");
  throwsCode(() => model.setDoc(nb, id("A1"), { type: "doc", content: "x" }, opts), "bad-input");
  const huge = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "あ".repeat(700000) }] }] };
  assert.ok(model.docBytes(huge) > model.LIMITS.docBytes);
  throwsCode(() => model.setDoc(nb, id("A1"), huge, opts), "limit");
  const justFits = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "a".repeat(2 * 1024 * 1024 - 100) }] }] };
  assert.ok(model.docBytes(justFits) <= model.LIMITS.docBytes);
  model.setDoc(nb, id("A1"), justFits, opts);
  // The text written already is used for the size, as given.
  throwsCode(() => model.setDoc(nb, id("A1"), doc, { ...opts, text: JSON.stringify(huge) }), "limit");
  assert.deepEqual(model.setDoc(nb, id("A1"), doc, { ...opts, text: JSON.stringify(doc) }).pages[id("A1")].doc, doc);
  // Bytes counted as UTF-8 writes them, pairs and lone halves too.
  for (const text of ["abc", "é", "食べる", "😀x", "\ud800x", "x\udc00", "a\ud83d", "🇯🇵 日本"]) {
    const sample = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
    assert.equal(model.docBytes(sample), Buffer.byteLength(JSON.stringify(sample), "utf8"), `bytes of ${JSON.stringify(text)}`);
  }

  for (const op of [
    () => model.rename(nb, id("zz"), "x", opts),
    () => model.setIcon(nb, id("zz"), "x", opts),
    () => model.setTags(nb, id("zz"), [], opts),
    () => model.setLesson(nb, id("zz"), null, opts),
    () => model.setDoc(nb, id("zz"), model.emptyDoc(), opts),
    () => model.move(nb, id("zz"), null),
    () => model.setFavorite(nb, id("zz"), true),
    () => model.trash(nb, id("zz"), opts),
    () => model.duplicate(nb, id("zz"), opts)
  ]) throwsCode(op, "not-found");
}

// ---- Moving ---------------------------------------------------------------------

{
  const nb = sample();
  let next = model.move(nb, id("A2"), id("B"), 0);
  assert.deepEqual(model.children(next, id("A")), [id("A1")]);
  assert.deepEqual(model.children(next, id("B")), [id("A2"), id("P")]);
  assert.equal(next.pages[id("A2")].parentId, id("B"));
  assert.deepEqual(model.children(next, id("A2")), [id("A2a")], "sub-pages go along");
  assert.equal(next.pages[id("A2")].editedAt, NOW, "moving is not editing");
  assertClean(next);

  // To the top, at the end; then reorder inside one list.
  next = model.move(nb, id("A1"), null);
  assert.deepEqual(model.children(next, null), [id("A"), id("B"), id("A1")]);
  assert.equal(next.pages[id("A1")].parentId, null);
  next = model.move(next, id("A1"), null, 0);
  assert.deepEqual(model.children(next, null), [id("A1"), id("A"), id("B")]);
  // A list that empties is removed (except the root's).
  next = model.move(nb, id("A2a"), null);
  assert.equal(next.order[id("A2")], undefined);
  assertClean(next);

  throwsCode(() => model.move(nb, id("A"), id("A")), "into-itself");
  throwsCode(() => model.move(nb, id("A"), id("A2")), "into-itself");
  throwsCode(() => model.move(nb, id("A"), id("A2a")), "into-itself");
  throwsCode(() => model.move(nb, id("A"), id("missing")), "not-found");

  const withDay = model.journalPage(nb, "2026-12-08", { now: NOW, id: id("J") }).notebook;
  throwsCode(() => model.move(withDay, id("A1"), id("J")), "journal");
  throwsCode(() => model.move(withDay, id("J"), null), "journal");
  throwsCode(() => model.addPage(withDay, { parentId: id("J"), now: NOW }), "journal");

  const binned = model.trash(nb, id("B"), opts);
  throwsCode(() => model.move(binned, id("A1"), id("B")), "in-trash");
  throwsCode(() => model.move(binned, id("P"), null), "in-trash");
  throwsCode(() => model.addPage(binned, { parentId: id("P"), now: NOW }), "in-trash");
}

// ---- Favorites ------------------------------------------------------------------

{
  const nb = sample();
  let next = model.setFavorite(nb, id("A1"), true);
  next = model.setFavorite(next, id("P"), true);
  next = model.setFavorite(next, id("A1"), true);
  assert.deepEqual(next.favorites, [id("P"), id("A1")], "favoring again moves it last, never twice");
  next = model.setFavorite(next, id("P"), false);
  assert.deepEqual(next.favorites, [id("A1")]);
  assert.deepEqual(nb.favorites, []);
}

// ---- Trash, restore, delete forever ----------------------------------------------

{
  let nb = model.setFavorite(sample(), id("A2a"), true);
  nb = freeze(model.setFavorite(nb, id("B"), true));
  const binned = model.trash(nb, id("A2"), { now: LATER });
  assert.deepEqual(model.children(binned, id("A")), [id("A1")]);
  assert.deepEqual(binned.trash, [{ id: id("A2"), trashedAt: LATER, parentId: id("A"), index: 1 }]);
  assert.deepEqual(model.children(binned, id("A2")), [id("A2a")], "its sub-pages stay with it");
  assert.equal(model.isInTrash(binned, id("A2")), true);
  assert.equal(model.isInTrash(binned, id("A2a")), true);
  assert.equal(model.isInTrash(binned, id("A1")), false);
  assert.deepEqual(binned.favorites, [id("B")], "favorites inside it are dropped");
  assert.equal(binned.pages[id("A2")].trashedAt, LATER);
  throwsCode(() => model.rename(binned, id("A2a"), "x", opts), "in-trash");
  throwsCode(() => model.trash(binned, id("A2"), opts), "in-trash");
  assertClean(binned);

  // Restore puts it back exactly where it was.
  const back = model.restore(binned, id("A2"));
  assert.deepEqual(model.children(back, id("A")), [id("A1"), id("A2")]);
  assert.deepEqual(back.trash, []);
  assert.equal(back.pages[id("A2")].trashedAt, null);
  assert.equal(model.isInTrash(back, id("A2a")), false);
  assertClean(back);

  // A top-level page goes back to its old index too.
  const topBack = model.restore(model.trash(nb, id("A"), opts), id("A"));
  assert.deepEqual(model.children(topBack, null), [id("A"), id("B")]);

  // If its old parent is in the Trash too, or gone, it restores to the top.
  let both = model.trash(binned, id("A"), { now: LATER + 1 });
  assert.deepEqual(model.trashList(both).map((entry) => entry.id), [id("A"), id("A2")], "newest first");
  both = model.restore(both, id("A2"));
  assert.deepEqual(model.children(both, null), [id("B"), id("A2")]);
  assert.equal(both.pages[id("A2")].parentId, null);
  assertClean(both);

  throwsCode(() => model.restore(nb, id("A")), "not-in-trash");
  throwsCode(() => model.restore(binned, id("A2a")), "not-in-trash");

  // Delete forever: only from the Trash; the page and all under it.
  throwsCode(() => model.deleteForever(nb, id("A2")), "not-in-trash");
  const deleted = model.deleteForever(binned, id("A2"));
  assert.deepEqual(deleted.ids.sort(), [id("A2"), id("A2a")].sort());
  assert.equal(deleted.notebook.pages[id("A2")], undefined);
  assert.equal(deleted.notebook.pages[id("A2a")], undefined);
  assert.equal(deleted.notebook.order[id("A2")], undefined);
  assert.deepEqual(deleted.notebook.trash, []);
  assertClean(deleted.notebook);

  // A sub-page trashed on its own stays in the Trash when its parent is
  // deleted forever, and then restores to the top.
  let split = model.trash(nb, id("A2a"), opts);
  split = model.trash(split, id("A2"), opts);
  split = model.deleteForever(split, id("A2")).notebook;
  assert.deepEqual(split.trash.map((entry) => entry.id), [id("A2a")]);
  assert.equal(model.isInTrash(split, id("A2a")), true);
  assertClean(split);
  split = model.restore(split, id("A2a"));
  assert.deepEqual(model.children(split, null), [id("A"), id("B"), id("A2a")]);
  assertClean(split);
}

// ---- Duplicate ------------------------------------------------------------------

{
  counter = 0;
  let nb = model.setLesson(sample(), id("A2"), { type: "grammar-lesson", id: "12", label: "Lesson 12" }, opts);
  nb = freeze(model.setFavorite(nb, id("A2"), true));
  const copied = model.duplicate(nb, id("A2"), { now: LATER, newId: nextId });
  assert.equal(copied.ids.length, 2);
  assert.deepEqual(model.children(copied.notebook, id("A")), [id("A1"), id("A2"), copied.id]);
  const top = copied.notebook.pages[copied.id];
  assert.equal(top.title, "は or が? (copy)");
  assert.equal(top.parentId, id("A"));
  assert.equal(top.createdAt, LATER);
  assert.deepEqual(top.links.lesson, nb.pages[id("A2")].links.lesson);
  const [childId] = model.children(copied.notebook, copied.id);
  assert.equal(copied.notebook.pages[childId].title, "Examples");
  assert.equal(copied.notebook.pages[childId].parentId, copied.id);
  assert.deepEqual(copied.notebook.favorites, [id("A2")], "a copy isn't a favorite");
  assertClean(copied.notebook);

  // A copied plan's rows get their own ids.
  const planned = { ...nb, pages: { ...nb.pages, [id("P")]: { ...nb.pages[id("P")], plan: {
    examDate: "2027-07-04", view: "board", sort: null,
    rows: [{ id: id("row1"), task: "Finish Unit 8", section: "grammar", due: "2026-12-21", status: "doing", ref: null }]
  } } } };
  const planCopy = model.duplicate(planned, id("P"), { now: LATER, newId: nextId });
  const rows = planCopy.notebook.pages[planCopy.id].plan.rows;
  assert.equal(rows[0].task, "Finish Unit 8");
  assert.notEqual(rows[0].id, id("row1"));
  assertClean(planCopy.notebook);

  throwsCode(() => model.duplicate(nb, id("A2"), { now: NOW, newId: () => id("A") }), "bad-id");
  const fixed = () => id("same");
  throwsCode(() => model.duplicate(nb, id("A2"), { now: NOW, newId: fixed }), "bad-id");
}

// ---- Journal --------------------------------------------------------------------

{
  const nb = sample();
  const made = model.journalPage(nb, "2026-12-08", { now: NOW, id: id("J8") });
  assert.equal(made.created, true);
  const page = made.notebook.pages[id("J8")];
  assert.equal(page.kind, "journal");
  assert.equal(page.date, "2026-12-08");
  assert.equal(page.title, "Tuesday 8 December 2026");
  assert.deepEqual(made.notebook.journal, { "2026-12-08": id("J8") });
  assert.deepEqual(model.children(made.notebook, null), [id("A"), id("B")], "journal pages stay out of the tree");
  assertClean(made.notebook);

  const again = model.journalPage(freeze(made.notebook), "2026-12-08", opts);
  assert.equal(again.created, false);
  assert.equal(again.id, id("J8"));
  assert.equal(again.notebook, made.notebook);
  throwsCode(() => model.journalPage(nb, "2026-12-32", opts), "bad-input");
  throwsCode(() => model.duplicate(made.notebook, id("J8"), opts), "journal");

  // Trash and restore a day.
  const binned = model.trash(made.notebook, id("J8"), opts);
  assert.deepEqual(binned.journal, {});
  assert.equal(model.isInTrash(binned, id("J8")), true);
  assertClean(binned);
  const back = model.restore(binned, id("J8"));
  assert.deepEqual(back.journal, { "2026-12-08": id("J8") });
  assert.equal(back.pages[id("J8")].kind, "journal");
  assertClean(back);

  // If the day has a new page meanwhile, the old one comes back as an
  // ordinary page at the top, so neither is lost.
  const replaced = model.journalPage(binned, "2026-12-08", { now: LATER, id: id("J8b") }).notebook;
  const kept = model.restore(replaced, id("J8"));
  assert.equal(kept.journal["2026-12-08"], id("J8b"));
  assert.equal(kept.pages[id("J8")].kind, "page");
  assert.equal(kept.pages[id("J8")].date, undefined);
  assert.equal(kept.pages[id("J8")].title, "Tuesday 8 December 2026");
  assert.deepEqual(model.children(kept, null), [id("A"), id("B"), id("J8")]);
  assertClean(kept);

  // Deleting a day forever clears it from the journal.
  const gone = model.deleteForever(binned, id("J8")).notebook;
  assert.deepEqual(gone.journal, {});
  assert.equal(gone.pages[id("J8")], undefined);
}

// ---- Reading helpers ---------------------------------------------------------------

{
  const nb = sample();
  assert.deepEqual(model.ancestors(nb, id("A2a")), [id("A"), id("A2")]);
  assert.deepEqual(model.ancestors(nb, id("A")), []);
  assert.deepEqual(model.branch(nb, id("A")), [id("A"), id("A1"), id("A2"), id("A2a")]);
  throwsCode(() => model.getPage(nb, "../x"), "not-found");
  assert.deepEqual(model.plans(model.trash(nb, id("B"), opts)), [], "trashed plans aren't listed");
}

// ---- Normalise on load: repairs ---------------------------------------------------------

function page(pageId, extra = {}) {
  return { id: pageId, kind: "page", title: pageId.replace(/_+$/, ""), icon: null, links: {}, tags: [],
    parentId: null, trashedAt: null, createdAt: NOW, editedAt: NOW, doc: model.emptyDoc(), ...extra };
}

function load(raw) {
  return model.normaliseNotebook(raw, { now: NOW, newId: nextId });
}

{
  // Nothing at all, or the wrong thing, loads as an empty notebook.
  for (const raw of [undefined, null, "notebook", 42, []]) {
    const { notebook, repairs } = load(raw);
    assert.deepEqual(notebook, model.createNotebook());
    assert.equal(repairs.length, 1);
  }
  assert.deepEqual(load({}).notebook, model.createNotebook());
  assert.deepEqual(load(model.createNotebook()).repairs, []);

  // A newer Skoura's notebook loads, and says so.
  const newer = load({ ...model.createNotebook(), version: 2 });
  assert.equal(newer.notebook.version, 2);
  assert.match(newer.repairs.join(), /newer Skoura/);
}

{
  // Pages: bad ids, unknown kinds, mismatched keys, damaged fields.
  const raw = {
    version: 1,
    pages: {
      [id("ok")]: page(id("ok"), { title: "  two\nlines ", tags: ["a", "A", 5, ""], icon: { glyph: "😀" } }),
      "../../evil": page("../../evil"),
      [id("kind")]: page(id("kind"), { kind: "database" }),
      [id("key")]: page(id("other"), { title: "Mismatched" }),
      [id("doc")]: page(id("doc"), { doc: "<p>html</p>", createdAt: "soon", editedAt: 5 }),
      [id("future")]: page(id("future"), { createdAt: NOW + 10 * 86400000, editedAt: NOW + 10 * 86400000 }),
      [id("link")]: page(id("link"), { links: { lesson: { type: "grammar-lesson", id: "45", label: "Lesson 45" }, other: 1 } }),
      [id("badlink")]: page(id("badlink"), { links: { lesson: { type: "nope", id: "1" } } }),
      [id("str")]: "not a page"
    },
    order: { root: [id("ok"), id("kind"), id("key"), id("doc"), id("future"), id("link"), id("badlink")] }
  };
  const { notebook, repairs } = load(raw);
  assert.deepEqual(Object.keys(notebook.pages).sort(),
    [id("badlink"), id("doc"), id("future"), id("key"), id("link"), id("ok")].sort());
  const ok = notebook.pages[id("ok")];
  assert.equal(ok.title, "two lines");
  assert.deepEqual(ok.tags, ["a"]);
  assert.equal(ok.icon, null);
  assert.equal(notebook.pages[id("key")].id, id("key"));
  assert.deepEqual(notebook.pages[id("doc")].doc, model.emptyDoc());
  assert.equal(notebook.pages[id("doc")].createdAt, NOW);
  assert.equal(notebook.pages[id("future")].createdAt, NOW, "a time far in the future is damage");
  assert.deepEqual(notebook.pages[id("link")].links, { lesson: { type: "grammar-lesson", id: "45", label: "Lesson 45" } });
  assert.deepEqual(notebook.pages[id("badlink")].links, {});
  assert.deepEqual(notebook.order.root, [id("ok"), id("key"), id("doc"), id("future"), id("link"), id("badlink")]);
  assert.ok(repairs.length >= 5);
  for (const line of repairs) assert.equal(typeof line, "string");
  // Loading the repaired notebook again needs no repairs.
  assert.deepEqual(load(JSON.parse(JSON.stringify(notebook))).repairs, []);
}

{
  // Order lists: entries without pages, duplicates, missing pages, lists for
  // pages that don't exist, journal pages in the tree.
  const raw = {
    pages: {
      [id("a")]: page(id("a")),
      [id("b")]: page(id("b")),
      [id("c")]: page(id("c"), { parentId: id("a") }),
      [id("d")]: page(id("d"), { parentId: id("gone") }),
      [id("e")]: page(id("e")),
      [id("j")]: page(id("j"), { kind: "journal", date: "2026-12-07" })
    },
    order: {
      root: [id("a"), id("ghost"), id("b"), id("a"), id("j")],
      [id("b")]: [id("e"), id("b")],
      [id("a")]: [id("e")],
      [id("gone")]: [id("x")]
    },
    journal: { "2026-12-07": id("j") }
  };
  const { notebook, repairs } = load(raw);
  assert.deepEqual(notebook.order.root, [id("a"), id("b"), id("d")]);
  assert.deepEqual(notebook.order[id("b")], [id("e")], "first list to claim a page keeps it");
  assert.deepEqual(notebook.order[id("a")], [id("c")], "a page missing from the tree goes back under its remembered parent");
  assert.equal(notebook.order[id("gone")], undefined);
  assert.equal(notebook.pages[id("e")].parentId, id("b"));
  assert.equal(notebook.pages[id("d")].parentId, null);
  assert.deepEqual(notebook.journal, { "2026-12-07": id("j") });
  assert.ok(repairs.length >= 6);
  assert.deepEqual(load(JSON.parse(JSON.stringify(notebook))).repairs, []);
}

{
  // Cycles: a → b → a with no way to the top, and a page that lists itself.
  const raw = {
    pages: { [id("a")]: page(id("a")), [id("b")]: page(id("b")), [id("c")]: page(id("c")), [id("s")]: page(id("s")) },
    order: { root: [id("c")], [id("a")]: [id("b")], [id("b")]: [id("a")], [id("s")]: [id("s")] }
  };
  const { notebook, repairs } = load(raw);
  const reachable = new Set();
  const walk = (key) => (notebook.order[key] || []).forEach((child) => { reachable.add(child); walk(child); });
  walk("root");
  assert.deepEqual([...reachable].sort(), [id("a"), id("b"), id("c"), id("s")].sort(), "every page reaches the top");
  assert.match(repairs.join("\n"), /inside its own sub-pages/);
  assert.deepEqual(load(JSON.parse(JSON.stringify(notebook))).repairs, []);
}

{
  // Trash: entries without pages, twice-listed entries, a page both in the
  // tree and the trash, damaged fields.
  const raw = {
    pages: {
      [id("t")]: page(id("t")),
      [id("u")]: page(id("u")),
      [id("both")]: page(id("both")),
      [id("kid")]: page(id("kid"))
    },
    order: { root: [id("both")], [id("t")]: [id("kid")] },
    trash: [
      { id: id("t"), trashedAt: NOW - 1000, parentId: id("both"), index: 0 },
      { id: id("t"), trashedAt: NOW, parentId: null, index: 0 },
      { id: id("ghost"), trashedAt: NOW },
      { id: id("both"), trashedAt: NOW },
      { id: id("u"), trashedAt: "yesterday", parentId: "../x", index: -4 },
      "junk"
    ],
    favorites: [id("kid"), id("both"), id("both"), id("ghost")]
  };
  const { notebook, repairs } = load(raw);
  assert.deepEqual(notebook.trash, [
    { id: id("t"), trashedAt: NOW - 1000, parentId: id("both"), index: 0 },
    { id: id("u"), trashedAt: NOW, parentId: null, index: 0 }
  ]);
  assert.deepEqual(notebook.order.root, [id("both")]);
  assert.deepEqual(notebook.order[id("t")], [id("kid")]);
  assert.equal(model.isInTrash(notebook, id("kid")), true);
  assert.equal(notebook.pages[id("t")].trashedAt, NOW - 1000);
  assert.equal(notebook.pages[id("t")].parentId, id("both"));
  assert.deepEqual(notebook.favorites, [id("both")], "favorites must be live pages, once each");
  assert.ok(repairs.length >= 6);
  assert.deepEqual(load(JSON.parse(JSON.stringify(notebook))).repairs, []);
}

{
  // Journal: bad dates, entries pointing at the wrong page, two pages for one
  // day, a journal page with no date.
  const raw = {
    pages: {
      [id("j1")]: page(id("j1"), { kind: "journal", date: "2026-12-07", title: "" }),
      [id("j2")]: page(id("j2"), { kind: "journal", date: "2026-12-07" }),
      [id("j3")]: page(id("j3"), { kind: "journal", date: "2026-12-06" }),
      [id("nodate")]: page(id("nodate"), { kind: "journal", date: "07/12/2026" }),
      [id("p")]: page(id("p"))
    },
    order: { root: [id("p")] },
    journal: { "2026-12-07": id("j1"), "2026-02-30": id("j3"), "2026-12-05": id("p"), "2026-12-01": id("j3") }
  };
  const { notebook, repairs } = load(raw);
  assert.deepEqual(notebook.journal, { "2026-12-07": id("j1"), "2026-12-06": id("j3") });
  assert.equal(notebook.pages[id("j1")].title, "Monday 7 December 2026", "an untitled day gets its date as title");
  assert.equal(notebook.pages[id("j2")].kind, "page", "the second page for a day is kept as a page");
  assert.equal(notebook.pages[id("nodate")].kind, "page");
  assert.deepEqual(notebook.order.root.sort(), [id("p"), id("j2"), id("nodate")].sort());
  assert.ok(repairs.length >= 4);
  assert.deepEqual(load(JSON.parse(JSON.stringify(notebook))).repairs, []);
}

{
  // Plans: rows of every kind of damage.
  counter = 0;
  const raw = {
    pages: {
      [id("plan")]: page(id("plan"), { kind: "plan", plan: {
        examDate: "2027-07-05", view: "gantt",
        rows: [
          { id: id("r1"), task: "Finish Unit 8", section: "grammar", due: "2026-12-21", status: "doing", ref: null },
          { id: id("r1"), task: "Same id", section: "cooking", due: "tomorrow", status: "maybe" },
          "junk",
          { task: "No id" }
        ]
      } }),
      [id("plan2")]: page(id("plan2"), { kind: "plan", plan: "broken" })
    },
    order: { root: [id("plan"), id("plan2")] }
  };
  const { notebook } = load(raw);
  const plan = notebook.pages[id("plan")].plan;
  assert.equal(plan.examDate, "2027-07-05");
  assert.equal(plan.view, "table");
  assert.equal(plan.rows.length, 3);
  assert.deepEqual(plan.rows[0], { id: id("r1"), task: "Finish Unit 8", section: "grammar", due: "2026-12-21", status: "doing", ref: null });
  assert.deepEqual(plan.rows[1], { id: "gen0000000000001", task: "Same id", section: null, due: null, status: "todo", ref: null });
  assert.equal(plan.rows[2].task, "No id");
  assert.deepEqual(notebook.pages[id("plan2")].plan, { examDate: null, rows: [], view: "table", sort: null });

  const many = { pages: { [id("big")]: page(id("big"), { kind: "plan", plan: {
    rows: Array.from({ length: 1200 }, (_, n) => ({ id: `row${String(n).padStart(13, "0")}`, task: `t${n}` }))
  } }) }, order: { root: [id("big")] } };
  assert.equal(load(many).notebook.pages[id("big")].plan.rows.length, model.LIMITS.planRows);
}

{
  // Whatever loads, every operation then works on it without crashing.
  const nasty = load({
    pages: { [id("a")]: page(id("a")), [id("b")]: page(id("b")) },
    order: { root: [id("a"), id("a")], [id("a")]: [id("b")], [id("b")]: [id("a")] },
    trash: [{ id: id("b") }],
    favorites: "all",
    journal: []
  }).notebook;
  let next = model.addPage(nasty, { parentId: id("a"), now: NOW, id: id("new") }).notebook;
  next = model.trash(next, id("a"), opts);
  next = model.restore(next, id("a"));
  assertClean(next);
}

{
  // The notebook file keeps each page's details without its text.
  const nb = sample();
  const details = model.pageDetails(nb.pages[id("A1")]);
  assert.equal(details.doc, undefined);
  assert.equal(details.title, "The て-form");
  const stored = { ...nb, pages: Object.fromEntries(Object.entries(nb.pages).map(([key, value]) => [key, model.pageDetails(value)])) };
  const { notebook, repairs } = model.normaliseNotebook(JSON.parse(JSON.stringify(stored)), { now: NOW, withoutDocs: true });
  assert.deepEqual(repairs, []);
  assert.deepEqual(notebook, JSON.parse(JSON.stringify(stored)));
  // Without that option a page with no text is repaired with an empty one.
  assert.equal(model.normalisePage(details, { now: NOW }).doc.type, "doc");
}

{
  // Which pages show their sub-pages in the page list: remembered with the
  // notebook, changed only by setOpen, and never an edit.
  const nb = freeze(sample());
  assert.deepEqual(nb.open, [], "a new notebook shows no sub-pages");
  let next = model.setOpen(nb, id("A"), true);
  next = model.setOpen(next, id("A2"), true);
  next = model.setOpen(next, id("A"), true);
  assert.deepEqual(next.open, [id("A2"), id("A")], "opening again keeps it once");
  assert.equal(next.pages[id("A")].editedAt, NOW, "opening isn't an edit");
  next = model.setOpen(next, id("A2"), false);
  assert.deepEqual(next.open, [id("A")]);
  assert.deepEqual(nb.open, [], "what it was given is untouched");
  throwsCode(() => model.setOpen(nb, id("zz"), true), "not-found");
  const binned = freeze(model.trash(model.setOpen(nb, id("A2"), true), id("A"), opts));
  throwsCode(() => model.setOpen(binned, id("A2"), true), "in-trash");
  assert.deepEqual(model.restore(binned, id("A")).open, [id("A2")], "a restored page opens as it was");
  assert.deepEqual(model.deleteForever(binned, id("A")).notebook.open, [], "pages deleted forever leave the list");

  // On load: only pages that are in the tree, once each, with no repair note.
  const journal = model.journalPage(nb, "2026-12-08", { id: id("J"), now: NOW }).notebook;
  const stored = JSON.parse(JSON.stringify({ ...journal, open: [id("A"), id("A"), id("ghost"), id("J"), 7, null] }));
  const { notebook, repairs } = model.normaliseNotebook(stored, { now: NOW });
  assert.deepEqual(notebook.open, [id("A")]);
  assert.deepEqual(repairs, []);
  assert.deepEqual(model.normaliseNotebook({ ...stored, open: "all" }, { now: NOW }).notebook.open, []);
  const older = JSON.parse(JSON.stringify(nb));
  delete older.open;
  assert.deepEqual(model.normaliseNotebook(older, { now: NOW }).notebook.open, [], "a notebook saved without the list loads with none open");
}

{
  // The page open last, with its caret and scroll: remembered with the
  // notebook so Notes reopens where the learner was. Never an edit.
  const nb = freeze(sample());
  assert.equal(nb.last, null, "a new notebook remembers no page");
  const next = freeze(model.setLast(nb, { id: id("A2"), anchor: 14, head: 9, top: 320.7 }));
  assert.deepEqual(next.last, { id: id("A2"), anchor: 14, head: 9, top: 0 }, "only whole numbers are kept");
  assert.deepEqual(model.setLast(nb, { id: id("A2"), anchor: -3, head: "5", top: 40 }).last, { id: id("A2"), anchor: 0, head: 0, top: 40 });
  assert.equal(next.pages[id("A2")].editedAt, NOW, "remembering isn't an edit");
  assert.equal(nb.last, null, "what it was given is untouched");
  assert.equal(model.setLast(next, null).last, null, "null forgets it");
  throwsCode(() => model.setLast(nb, { id: id("zz") }), "not-found");
  const binned = freeze(model.trash(nb, id("A"), opts));
  throwsCode(() => model.setLast(binned, { id: id("A2") }), "in-trash");
  const gone = model.deleteForever(model.trash(next, id("A"), opts), id("A")).notebook;
  assert.equal(gone.last, null, "a page deleted forever is forgotten");

  // On load: a page that is gone or in the Trash is dropped, with no repair note.
  const stored = JSON.parse(JSON.stringify(next));
  assert.deepEqual(model.normaliseNotebook(stored, { now: NOW }).notebook.last, next.last);
  for (const last of [{ id: id("ghost") }, "A", 7, { anchor: 3 }]) {
    const { notebook, repairs } = model.normaliseNotebook({ ...stored, last }, { now: NOW });
    assert.equal(notebook.last, null);
    assert.deepEqual(repairs, []);
  }
  const trashed = JSON.parse(JSON.stringify(model.trash(next, id("A"), opts)));
  assert.equal(model.normaliseNotebook(trashed, { now: NOW }).notebook.last, null, "a page in the Trash isn't reopened");
  const older = JSON.parse(JSON.stringify(nb));
  delete older.last;
  assert.equal(model.normaliseNotebook(older, { now: NOW }).notebook.last, null);
}

// ---- The page about one thing in Skoura --------------------------------------------

{
  const eat = { type: "kanji", id: "食", label: "食" };
  let nb = sample();
  assert.equal(model.pageFor(nb, eat), null, "no page is about it yet");
  nb = model.setLesson(nb, id("A1"), eat, opts);
  nb = model.setLesson(nb, id("B"), eat, { now: LATER });
  assert.equal(model.pageFor(nb, eat), id("B"), "the most recently edited page about it");
  assert.equal(model.pageFor(nb, { type: "kanji", id: "食" }), id("B"), "found without its label");
  assert.equal(model.pageFor(nb, { type: "word", id: "食" }), null, "the kind matters as well as the id");
  nb = model.trash(nb, id("B"), opts);
  assert.equal(model.pageFor(nb, eat), id("A1"), "a page in the Trash isn't it");
  nb = model.trash(nb, id("A"), opts);
  assert.equal(model.pageFor(nb, eat), null, "nor is one under a page in the Trash");
  let books = model.setLesson(sample(), id("A2"), { type: "book", id: "300001", label: "ねこの いちにち" }, opts);
  assert.equal(model.pageFor(books, { type: "book", id: 300001 }), id("A2"), "a number id finds a page that keeps it as text");
  books = model.setLesson(books, id("P"), { type: "book", id: "300002", label: "Plan" }, opts);
  assert.equal(model.pageFor(books, { type: "book", id: "300002" }), null, "a study plan isn't a page about a thing");
  assert.equal(model.pageFor(books, null), null);
  assert.equal(model.pageFor(books, { type: "book" }), null);
}

// ---- The learner's own sections ---------------------------------------------
{
  let nb = freeze(sample());
  const made = model.addSection(nb, "  Kanji   study  ", { id: id("S") });
  nb = freeze(made.notebook);
  assert.equal(made.id, id("S"));
  assert.deepEqual(nb.sections, [{ id: id("S"), name: "Kanji study" }], "a section keeps its name, spaces tidied");
  assert.deepEqual(model.children(nb, id("S")), [], "a new section is empty");
  assert.ok(model.isSection(nb, id("S")) && !model.isSection(nb, id("A")));
  assert.equal(model.addSection(nb, "", { id: id("S2") }).notebook.sections[1].name, "Untitled section", "a section with no name still has one");
  throwsCode(() => model.addSection(nb, "Again", { id: id("S") }), "bad-id");
  throwsCode(() => model.addSection(nb, "A page's id", { id: id("A") }), "bad-id");

  // Pages go in at its top level and remember it.
  nb = freeze(model.addPage(nb, { id: id("S1"), parentId: id("S"), title: "Radicals", now: NOW }).notebook);
  assert.deepEqual(model.children(nb, id("S")), [id("S1")]);
  assert.equal(nb.pages[id("S1")].parentId, null, "a page at a section's top has no parent page");
  assert.equal(nb.pages[id("S1")].section, id("S"), "it remembers its section");
  assert.equal(model.topKey(nb.pages[id("S1")]), id("S"));
  assert.equal(nb.pages[id("S1")].blank, true, "a new page is blank");

  // Moving into a section, out of one, and under a page in one.
  nb = freeze(model.move(nb, id("A"), id("S"), 0));
  assert.deepEqual(model.children(nb, id("S")), [id("A"), id("S1")], "a branch moves into a section");
  assert.deepEqual(model.children(nb, null), [id("B")]);
  assert.equal(nb.pages[id("A")].section, id("S"));
  assert.equal(nb.pages[id("A1")].section, undefined, "only top-level pages name the section");
  const out = model.move(nb, id("A"), null);
  assert.equal(out.pages[id("A")].section, undefined, "moving out forgets the section");
  assert.deepEqual(model.children(out, null), [id("B"), id("A")]);
  const under = model.move(nb, id("B"), id("S1"));
  assert.equal(under.pages[id("B")].parentId, id("S1"));
  assert.equal(under.pages[id("B")].section, undefined);

  // Trash and back, to the section.
  let trashed = freeze(model.trash(nb, id("S1"), opts));
  assert.equal(trashed.trash.at(-1).section, id("S"), "the Trash remembers the section");
  assert.deepEqual(model.children(trashed, id("S")), [id("A")]);
  assert.deepEqual(model.children(model.restore(trashed, id("S1")), id("S")), [id("A"), id("S1")], "restoring goes back into the section");
  assert.equal(model.restore(trashed, id("S1")).pages[id("S1")].section, id("S"));

  // A duplicate sits beside its page, in the section.
  const copied = model.duplicate(nb, id("S1"), { now: NOW, newId: nextId });
  assert.deepEqual(model.children(copied.notebook, id("S")), [id("A"), id("S1"), copied.id]);
  assert.equal(copied.notebook.pages[copied.id].section, id("S"));

  // Renaming, reordering, removing.
  nb = freeze(model.addSection(nb, "Reading", { id: id("R") }).notebook);
  assert.equal(model.renameSection(nb, id("R"), "Books").sections[1].name, "Books");
  assert.deepEqual(model.shiftSection(nb, id("R"), -1).sections.map((each) => each.id), [id("R"), id("S")]);
  assert.equal(model.shiftSection(nb, id("S"), -1), nb, "the first can't go higher");
  throwsCode(() => model.renameSection(nb, id("X"), "Nope"), "not-found");
  trashed = freeze(model.trash(nb, id("S1"), opts));
  const removed = freeze(model.removeSection(trashed, id("S")));
  assert.deepEqual(removed.sections.map((each) => each.id), [id("R")]);
  assert.equal(removed.order[id("S")], undefined);
  assert.deepEqual(model.children(removed, null), [id("B"), id("A")], "its pages go to the end of Pages; nothing is deleted");
  assert.equal(removed.pages[id("A")].section, undefined);
  assert.equal(removed.trash.at(-1).section, undefined, "a trashed page from it restores to Pages");
  assert.deepEqual(model.children(model.restore(removed, id("S1")), null), [id("B"), id("A"), id("S1")]);

  // The limit.
  let full = model.createNotebook();
  for (let index = 0; index < model.LIMITS.sections; index += 1) full = model.addSection(full, `S${index}`).notebook;
  throwsCode(() => model.addSection(full, "One more"), "limit");

  // A stored notebook keeps its sections and repairs what doesn't fit.
  const stored = JSON.parse(JSON.stringify(nb));
  delete stored.order[id("S")];
  const back = model.normaliseNotebook(stored, { now: NOW });
  assert.deepEqual(model.children(back.notebook, id("S")), [id("A"), id("S1")], "pages missing from a section's list go back to it");
  assert.deepEqual(back.notebook.sections, nb.sections);
  const lost = JSON.parse(JSON.stringify(nb));
  lost.sections = lost.sections.filter((each) => each.id !== id("S"));
  const repaired = model.normaliseNotebook(lost, { now: NOW });
  assert.deepEqual(model.children(repaired.notebook, null), [id("B"), id("A"), id("S1")], "a lost section's pages go to Pages");
  assert.equal(repaired.notebook.pages[id("A")].section, undefined);
  const odd = model.normaliseNotebook({ ...JSON.parse(JSON.stringify(nb)), sections: [{ id: "BAD" }, { id: id("A"), name: "a page" }, null] }, { now: NOW });
  assert.equal(odd.notebook.sections.length, 0, "sections without a usable id are dropped");
  assert.ok(odd.repairs.some((line) => line.includes("section")));
  assert.deepEqual(model.normaliseNotebook(nb, { now: NOW }).repairs, [], "a good notebook needs no repairs");
}

// ---- Moving several pages at once ----------------------------------------------
{
  const nb = freeze(sample());
  let next = model.place(nb, [id("B"), id("A2")], { parent: id("A1") });
  assert.deepEqual(model.children(next, id("A1")), [id("B"), id("A2")], "into a page, in the order given");
  assert.deepEqual(model.children(next, id("A")), [id("A1")]);
  assert.deepEqual(model.children(next, id("A2")), [id("A2a")], "each keeps its sub-pages");
  next = model.place(nb, [id("A2")], { parent: id("A"), before: id("A1") });
  assert.deepEqual(model.children(next, id("A")), [id("A2"), id("A1")], "before a sibling");
  next = model.place(nb, [id("B")], { parent: null, before: id("A") });
  assert.deepEqual(model.children(next, null), [id("B"), id("A")], "reordered at the top");
  next = model.place(nb, [id("A1"), id("B")], { parent: id("A"), after: id("A2") });
  assert.deepEqual(model.children(next, id("A")), [id("A2"), id("A1"), id("B")], "after a sibling, from two places");
  next = model.place(nb, [id("A"), id("A2a")], { parent: id("B") });
  assert.deepEqual(model.children(next, id("B")), [id("P"), id("A")], "a page inside a moving page goes with it");
  assert.deepEqual(model.children(next, id("A2")), [id("A2a")]);
  assert.equal(model.place(nb, [id("A")], { parent: id("B"), before: id("A") }), nb, "next to itself changes nothing");
  throwsCode(() => model.place(nb, [id("A")], { parent: id("A2a") }), "into-itself");
  throwsCode(() => model.place(nb, [id("A")], { parent: id("A") }), "into-itself");
  throwsCode(() => model.place(nb, [id("A")], { parent: null, before: id("P") }), "not-found");
  const withSection = freeze(model.addSection(nb, "Mine", { id: id("S") }).notebook);
  next = model.place(withSection, [id("B"), id("A1")], { parent: id("S") });
  assert.deepEqual(model.children(next, id("S")), [id("B"), id("A1")], "into a section");
  assert.equal(next.pages[id("A1")].section, id("S"));
  assert.equal(next.pages[id("A1")].parentId, null);
}

// ---- Blank pages -------------------------------------------------------------------
{
  assert.equal(model.isBlank(model.emptyDoc()), true);
  assert.equal(model.isBlank({ type: "doc", content: [{ type: "paragraph" }, { type: "paragraph", content: [] }] }), true);
  assert.equal(model.isBlank({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "a" }] }] }), false);
  assert.equal(model.isBlank({ type: "doc", content: [{ type: "horizontal_rule" }] }), false);
  const kept = model.normalisePage({ id: id("A"), kind: "page", blank: false, doc: model.emptyDoc() }, { now: NOW });
  assert.equal(kept.blank, false, "the blank mark is kept");
  assert.equal(model.normalisePage({ id: id("A"), kind: "page", blank: "yes", doc: model.emptyDoc() }, { now: NOW }).blank, undefined);
}

// ---- The notebook's size as saved ---------------------------------------------------
{
  const exact = (nb) => Buffer.byteLength(JSON.stringify(nb), "utf8");
  let nb = sample();
  assert.equal(model.notebookBytes(nb), exact(nb), "the size is the saved JSON's, in UTF-8");
  assert.equal(model.notebookBytes(model.createNotebook()), exact(model.createNotebook()), "an empty notebook too");
  // Japanese, emoji and odd ids are counted as they are written.
  nb = model.rename(nb, id("A"), "文法 😀 \"quoted\" \\ back");
  nb = model.setTags(nb, id("B"), ["漢字", "🎌"]);
  const odd = { ...nb, pages: { ...nb.pages, ["odd\u00e9id\"" + "x".repeat(10)]: { title: "x" } } };
  assert.equal(model.notebookBytes(nb), exact(nb));
  assert.equal(model.notebookBytes(odd), exact(odd), "an id that needs escaping is counted as written");
  // Measured again after a change touches only that page.
  for (let round = 0; round < 50; round += 1) nb = model.rename(nb, id("A1"), "て".repeat(round));
  assert.equal(model.notebookBytes(nb), exact(nb), "still exact after many changes");
  assert.equal(model.LIMITS.notebookBytes, 16 * 1024 * 1024, "the limit is the store's 16 MB");
}

process.stdout.write("Notes model tests passed.\n");
