"use strict";

// Grammar's old log in the notes (src/shared/notes-grammar-log.js): each
// entry becomes one page in a "Grammar log" page, once; the Dictionary adds
// patterns there; and a page in it is never taken for a lesson's own page.

const assert = require("node:assert/strict");
const Model = require("../src/shared/notes-model.js");
const Log = require("../src/shared/notes-grammar-log.js");
const GrammarLog = require("../src/shared/grammar-log.js");

let checks = 0;
const check = (value, label) => { assert.ok(value, label); checks += 1; };
const equal = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks += 1; };

const NOW = Date.UTC(2026, 11, 9, 12);
const NOV = (day) => Date.UTC(2026, 10, day, 9);
const LESSON = { type: "grammar-lesson", id: "tai-want", label: "Lesson 30 · I want to" };
const options = {
  now: NOW,
  lessonFor: (entry) => (Log.patternCore(entry.pattern) === "たい" ? LESSON : null),
  sourceLabel: GrammarLog.sourceLabel
};
const entry = (id, pattern, extra = {}) => ({
  id, pattern, example: "", note: "", source: "other", confidence: "fuzzy", createdAt: NOV(1), updatedAt: NOV(1), ...extra
});
const text = (doc) => (doc.content || []).map((block) => (block.content || []).map((node) => node.text).join(""));
const LOG = [
  entry("g-1", "〜ながら", { example: "音楽を聞きながら、勉強します。", note: "Two things at once.\nThe main action goes last.", source: "tae-kim", createdAt: NOV(2), updatedAt: NOV(3) }),
  entry("g-2", "〜てから", { example: "ごはんを食べてから、出かけます。", source: "genki", confidence: "solid", createdAt: NOV(3), updatedAt: NOV(3) }),
  entry("g-3", "〜たい", { example: "日本に行きたいです。", source: "skoura-lesson", confidence: "solid", createdAt: NOV(1), updatedAt: NOV(5) }),
  entry("g-4", "〜でしょう", { example: "あしたは雨でしょう。", source: "other", createdAt: NOV(4), updatedAt: NOV(4) })
];

// ---- The move ------------------------------------------------------------------------------------
{
  const result = Log.move(Model.createNotebook(), LOG, options);
  const nb = Model.normaliseNotebook(result.notebook).notebook;
  equal(result.moved, 4, "every entry moves");
  equal(result.added.length, 5, "the Grammar log page and one page each");
  const folder = nb.pages[result.folderId];
  check(folder.title === "Grammar log" && folder.icon.glyph === "録" && folder.origin === "grammar-log", "the Grammar log page, with its own icon");
  equal(nb.order.root, [result.folderId], "at the top of the page list");
  const kids = Model.children(nb, result.folderId).map((id) => nb.pages[id]);
  equal(kids.map((page) => page.title), ["〜たい", "〜ながら", "〜てから", "〜でしょう"], "one page each, oldest first");
  equal(kids.map((page) => page.icon.glyph), ["た", "な", "て", "で"], "each pattern's first letter is its icon");
  equal(kids.map((page) => page.tags), [["solid"], ["fuzzy"], ["solid"], ["fuzzy"]], "fuzzy or solid is a tag");
  equal(kids.map((page) => page.origin), ["grammar-log:g-3", "grammar-log:g-1", "grammar-log:g-2", "grammar-log:g-4"], "each page remembers its entry");
  equal(kids[0].links.lesson, LESSON, "learned in a Skoura lesson: the lesson is its Lesson property");
  check(!kids[1].links.lesson && !kids[2].links.lesson, "a guide or a book is not a Skoura link");
  check(kids[1].createdAt === NOV(2) && kids[1].editedAt === NOV(3), "the entry's own times are kept");
  equal(text(result.docs[kids[1].id]), ["Learned from: Tae Kim's Guide", "音楽を聞きながら、勉強します。", "Two things at once.", "The main action goes last."],
    "where it was learned, the example, then the note, one line a block");
  equal(result.docs[kids[1].id].content[0].content[0].marks, [{ type: "strong" }], "\"Learned from:\" is bold");
  equal(text(result.docs[kids[2].id]), ["Learned from: Genki", "ごはんを食べてから、出かけます。"], "an empty note adds nothing");
  equal(text(result.docs[kids[0].id]), ["日本に行きたいです。"], "the lesson link stands for where it was learned");
  equal(text(result.docs[kids[3].id]), ["あしたは雨でしょう。"], "\"Somewhere else\" says nothing");
  equal(nb.grammarLog.pageId, result.folderId, "the record names the Grammar log page");
  equal([...nb.grammarLog.entries].sort(), ["g-1", "g-2", "g-3", "g-4"], "and every entry moved");
  check(Model.isDoc(result.docs[result.folderId]) && text(result.docs[result.folderId])[0].startsWith("One page for each grammar pattern"), "the Grammar log page says what it holds");

  // A second start moves nothing.
  const again = Log.move(nb, LOG, options);
  check(again.moved === 0 && again.added.length === 0 && again.notebook === nb, "a second start copies nothing");

  // A page sent to the Trash, or deleted from it, doesn't come back.
  const trashed = Model.trash(nb, kids[1].id, { now: NOW });
  check(Log.move(trashed, LOG, options).moved === 0, "a moved page in the Trash isn't moved again");
  const gone = Model.deleteForever(trashed, kids[1].id).notebook ?? Model.deleteForever(trashed, kids[1].id);
  check(Log.move(gone, LOG, options).moved === 0, "nor one deleted for good");

  // A new entry later (a restored backup) joins the same page.
  const later = Log.move(nb, [...LOG, entry("g-5", "〜ましょう", { createdAt: NOV(6), updatedAt: NOV(6) })], options);
  check(later.moved === 1 && later.added.length === 1 && Model.children(later.notebook, result.folderId).length === 5, "a new entry joins the Grammar log page");
  equal(later.notebook.grammarLog.entries.length, 5, "and the record");

  // The Grammar log page in the Trash: a new one is made.
  const folderGone = Model.trash(nb, result.folderId, { now: NOW });
  const fresh = Log.move(folderGone, [entry("g-6", "〜けど")], options);
  check(fresh.folderId !== result.folderId && fresh.added.length === 2, "with the Grammar log page in the Trash, a new one is made");

  // The record survives a save and a load.
  const saved = Model.normaliseNotebook(JSON.parse(JSON.stringify(nb)), { withoutDocs: true }).notebook;
  equal(saved.grammarLog.entries.length, 4, "the record is kept on disk");
  check(saved.pages[kids[0].id].origin === "grammar-log:g-3", "and so is each page's entry");
}

// ---- A crash between the pages and the notebook ----------------------------------------------------
{
  const result = Log.move(Model.createNotebook(), LOG, options);
  // The notebook was lost; the pages were put back from their files.
  const rebuilt = Model.normaliseNotebook({ pages: Object.fromEntries(result.added.map((id) => [id, Model.pageDetails(result.notebook.pages[id])])) },
    { withoutDocs: true }).notebook;
  check(!rebuilt.grammarLog, "the record was lost");
  check(Log.pending(rebuilt, LOG).length === 0, "the pages still say which entries moved");
  check(Log.folderOf(rebuilt) === result.folderId, "and which is the Grammar log page");
  const again = Log.move(rebuilt, LOG, options);
  check(again.moved === 0 && again.added.length === 0, "so nothing is copied twice");
  equal([...again.notebook.grammarLog.entries].sort(), ["g-1", "g-2", "g-3", "g-4"], "and the record is written again from the pages");
  check(again.notebook.grammarLog.pageId === result.folderId, "naming the Grammar log page");
  check(Log.move(again.notebook, LOG, options).notebook === again.notebook, "after which there is nothing to do");
}

// ---- Odd entries -----------------------------------------------------------------------------------
{
  const odd = [
    entry("same", "は"), entry("same", "が"),
    { id: "", pattern: "" },
    entry("cut", "〜"),
    entry("tag", "〜ている", { confidence: "expert", source: "wikipedia", createdAt: "soon", updatedAt: -5 }),
    entry("html", "<b>も</b>", { example: "<img src=x onerror=alert(1)>", note: "javascript:alert(1)" }),
    entry("future", "〜よ", { createdAt: NOW + 10 * 86400000, updatedAt: NOW + 20 * 86400000 }),
    entry("long", "の", { note: "あ".repeat(1000) })
  ];
  const result = Log.move(Model.createNotebook(), odd, options);
  const nb = Model.normaliseNotebook(result.notebook).notebook;
  const pages = Model.children(nb, result.folderId).map((id) => nb.pages[id]);
  equal(pages.length, 6, "an entry listed twice moves once; one with no pattern not at all");
  check(pages.some((page) => page.title === "〜" && !page.icon), "a pattern with no letter has no icon of its own");
  const tag = pages.find((page) => page.title === "〜ている");
  check(tag.tags[0] === "fuzzy" && tag.createdAt === NOW && tag.editedAt === NOW, "an unknown feeling is fuzzy; bad times become the move's");
  equal(text(result.docs[tag.id]), [""], "an unknown source says nothing: the page starts empty");
  const html = pages.find((page) => page.title === "<b>も</b>");
  equal(text(result.docs[html.id]), ["<img src=x onerror=alert(1)>", "javascript:alert(1)"], "anything that looks like code stays plain text");
  check(result.docs[html.id].content.every((block) => block.type === "paragraph" && block.content.every((node) => node.type === "text" && !node.marks)), "with no links or marks");
  const future = pages.find((page) => page.title === "〜よ");
  check(future.createdAt === NOW && future.editedAt === NOW, "a time in the future becomes the move's");
  check(Model.docBytes(result.docs[pages.find((page) => page.title === "の").id]) < Model.LIMITS.docBytes, "a long note fits");
  check(Log.move(Model.createNotebook(), [], options).added.length === 0, "an empty log makes nothing, not even the Grammar log page");
  check(Log.move(Model.createNotebook(), "garbage", options).added.length === 0, "nor does a damaged one");
}

// ---- Reading the stored log ------------------------------------------------------------------------
{
  const stored = { entries: [
    { pattern: "〜まで", example: "五時まで", createdAt: NOV(1) },
    { pattern: "〜まで", example: "五時まで", createdAt: NOV(1) },
    { id: 42, pattern: "〜から" },
    null, "text", { id: "x" },
    { id: "  spaced  id ", pattern: "〜ね" }
  ] };
  const first = Log.readLog(stored, GrammarLog.normaliseEntry);
  const second = Log.readLog(JSON.parse(JSON.stringify(stored)), GrammarLog.normaliseEntry);
  equal(first.map((item) => item.id), second.map((item) => item.id), "an entry stored without an id gets the same one every start");
  check(first[0].id.startsWith("unnamed-") && first[0].id === first[1].id, "named from what it holds, so a copy is the same entry");
  equal(first.slice(2).map((item) => item.id), ["42", "spaced id"], "stored ids are kept");
  equal(first.length, 4, "anything that isn't an entry is left out");
  check(Log.move(Model.createNotebook(), first, options).moved === 3, "a stored copy moves once");
  equal(Log.readLog([{ id: "a", pattern: "は" }], GrammarLog.normaliseEntry).length, 1, "a bare list is read too");
  equal(Log.readLog(undefined, GrammarLog.normaliseEntry), [], "no log reads as none");
}

// ---- The Dictionary ----------------------------------------------------------------------------------
{
  const point = { pattern: "〜たい", example: "すしが食べたいです。", meaning: "Want to", note: "Attach to the masu stem", lesson: LESSON };
  const made = Log.addPoint(Model.createNotebook(), point, { now: NOW });
  const nb = made.notebook;
  const folder = Log.folderOf(nb);
  check(folder && made.added[0] === folder && made.added[1] === made.id, "with no Grammar log page, one is made first");
  const page = nb.pages[made.id];
  check(page.parentId === folder && page.title === "〜たい" && page.icon.glyph === "た" && page.tags[0] === "fuzzy", "the pattern's page, in it");
  equal(page.links.lesson, LESSON, "with the lesson that teaches it");
  check(!page.origin, "it is the learner's own page");
  equal(text(made.docs[made.id]), ["すしが食べたいです。", "Want to. Attach to the masu stem."], "the Dictionary's example and meaning to start from");
  check(Log.pointPage(nb, "たい") === made.id && Log.pointPage(nb, "～ たい") === made.id, "found again with or without 〜");
  equal([...Log.patterns(nb)], ["たい"], "the Dictionary knows it is there");
  const second = Log.addPoint(nb, { pattern: "〜ね", example: "", meaning: "", note: "" }, { now: NOW });
  check(second.added.length === 1 && nb.pages[folder] && second.notebook.pages[second.id].parentId === folder, "the next one goes in the same page");
  check(Log.pointPage(Model.trash(nb, made.id, { now: NOW }), "たい") === null, "a page in the Trash doesn't count");
  check(Log.ensureFolder(nb).added.length === 0, "the Grammar log page is made once");
}

// ---- A lesson's own page ---------------------------------------------------------------------------
{
  let nb = Log.move(Model.createNotebook(), LOG, options).notebook;
  check(Model.pageFor(nb, LESSON) === null, "a moved page isn't taken for the lesson's own page");
  nb = Log.addPoint(nb, { pattern: "〜たいです", lesson: LESSON }, { now: NOW + 1 }).notebook;
  check(Model.pageFor(nb, LESSON) === null, "nor is a page the Dictionary added there");
  const own = Model.addPage(nb, { title: "Lesson 30", lesson: LESSON, now: NOW + 2 });
  check(Model.pageFor(own.notebook, LESSON) === own.id, "the lesson's own page still is");
  const copy = Model.duplicate(nb, Log.pointPage(nb, "ながら"), { now: NOW + 3 });
  check(!copy.notebook.pages[copy.id].origin, "a copy of a moved page is the learner's own");
  check(Log.pending(copy.notebook, LOG).length === 0, "and doesn't change what moved");
}

// ---- Examples for the Grammar log page's list --------------------------------------------------------
{
  check(Log.exampleOf(Log.entryDoc({ learnedFrom: "Genki", example: "日本に行きたい", note: "want" })) === "日本に行きたい", "the list shows the example, not where it was learned");
  check(Log.exampleOf(Log.entryDoc({ note: "Only English" })) === "", "a page with no Japanese shows none");
  check(Log.exampleOf({ type: "doc", content: [{ type: "heading", content: [{ type: "text", text: "見出し" }] }, { type: "paragraph", content: [{ type: "text", text: "本文です" }] }] }) === "本文です", "the first Japanese line of text");
  check(Log.exampleOf(null) === "", "no text, no example");
}

process.stdout.write(`Notes grammar log unit tests passed (${checks} checks).\n`);
