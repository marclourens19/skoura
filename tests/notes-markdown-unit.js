"use strict";

// Notes to Markdown (src/shared/notes-markdown.js): every block, furigana as
// 漢字（かんじ）, Skoura links as their label, escaping, safe file names, and
// the whole notebook as a folder of files.

const assert = require("node:assert/strict");
const md = require("../src/shared/notes-markdown.js");
const model = require("../src/shared/notes-model.js");

const NOW = Date.UTC(2026, 11, 8, 9);
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");
const PIC = `${"a".repeat(64)}.png`;
const text = (value, marks) => (marks ? { type: "text", text: value, marks } : { type: "text", text: value });
const para = (...content) => ({ type: "paragraph", content });
const page = (doc, extra = {}) => ({ title: "Page", kind: "page", tags: [], links: {}, doc: { type: "doc", content: doc }, ...extra });
const body = (doc, options) => md.pageToMarkdown(page(doc), options).split("\n").slice(2).join("\n").trim();

// ---- Blocks ----------------------------------------------------------------------

assert.equal(body([para(text("Hello"))]), "Hello");
assert.equal(body([{ type: "heading", attrs: { level: 1 }, content: [text("Heading")] }]), "## Heading");
assert.equal(body([{ type: "heading", attrs: { level: 2 }, content: [text("Sub")] }]), "### Sub");
assert.equal(body([para(text("a"), text("b", [{ type: "strong" }]), text("c", [{ type: "em" }]), text("d", [{ type: "code" }]), text("e", [{ type: "strike" }]))]),
  "a**b***c*`d`~~e~~");
assert.equal(body([para(text("under", [{ type: "underline" }]), text(" marked", [{ type: "highlight" }]))]), "under marked",
  "underline and highlight have no Markdown; the text stays");
assert.equal(body([para(text("site", [{ type: "link", attrs: { href: "https://example.com/a b" } }]))]), "[site](https://example.com/a%20b)");
assert.equal(body([para(text("bad", [{ type: "link", attrs: { href: "javascript:alert(1)" } }]))]), "bad", "only web and mail links are kept");
assert.equal(body([para(text("line one"), { type: "hard_break" }, text("line two"))]), "line one  \nline two");
assert.equal(body([{ type: "horizontal_rule" }]), "---");
const todo = (checked, label, ...nested) => ({ type: "todo_item", attrs: { checked }, content: [para(text(label)), ...nested] });
assert.equal(body([{ type: "todo_list", content: [todo(false, "Buy kanji book"), todo(true, "Kana")] }]),
  "- [ ] Buy kanji book\n- [x] Kana");
assert.equal(body([{ type: "todo_list", content: [
  todo(false, "Week 1", { type: "todo_list", content: [todo(true, "Hiragana", { type: "todo_list", content: [todo(false, "か行")] })] })
] }]), "- [ ] Week 1\n  - [x] Hiragana\n    - [ ] か行", "to-dos nest");
assert.equal(body([{ type: "todo_list", content: [{ type: "todo_item", attrs: { checked: false }, content: [para()] }] }]), "- [ ]",
  "an empty to-do keeps its box");
assert.equal(body([{ type: "blockquote", content: [para(text("quoted")), para(text("more"))] }]), "> quoted\n>\n> more");
assert.equal(body([{ type: "callout", content: [para(text("Careful"))] }]), "> Careful");
assert.equal(body([{ type: "bullet_list", content: [
  { type: "list_item", content: [para(text("one")), { type: "ordered_list", attrs: { order: 3 }, content: [
    { type: "list_item", content: [para(text("three"))] },
    { type: "list_item", content: [para(text("four"))] }
  ] }] },
  { type: "list_item", content: [para(text("two"))] }
] }]), "- one\n  3. three\n  4. four\n- two");
assert.equal(body([{ type: "toggle", content: [para(text("Why?")), para(text("Because."))] }]), "- Why?\n  Because.");

// ---- Japanese --------------------------------------------------------------------------

assert.equal(body([para(text("る-verbs: "), { type: "ruby", attrs: { rt: "た" }, content: [text("食")] }, text("べる"))]),
  "る-verbs: 食（た）べる");
assert.equal(body([para({ type: "ruby", attrs: { rt: "" }, content: [text("日本")] })]), "日本", "no reading, no brackets");
assert.equal(body([para({ type: "ruby", attrs: { rt: "かんじ" }, content: [text("漢字")] }, text("です"))]), "漢字（かんじ）です");

// ---- Skoura links and pictures ------------------------------------------------------------

const lesson = { type: "grammar-lesson", id: "45", label: "Lesson 45 · Linking Actions with て" };
assert.equal(body([para(text("See "), { type: "skoura_link", attrs: { ref: lesson } })]), "See Lesson 45 · Linking Actions with て");
assert.equal(body([{ type: "lesson_card", attrs: { ref: lesson } }]), "Lesson 45 · Linking Actions with て");
assert.equal(body([{ type: "image", attrs: { src: `skoura-note-file:${PIC}`, alt: "My notes" } }], { picture: (name) => `pictures/${name}` }),
  `![My notes](pictures/${PIC})`);
assert.equal(body([{ type: "image", attrs: { src: "https://example.com/x.png" } }], { picture: (name) => name }), "",
  "only the learner's own pictures are exported");
assert.equal(body([{ type: "image", attrs: { src: "skoura-note-file:../../x.png" } }], { picture: (name) => name }), "");
assert.deepEqual(md.picturesIn({ type: "doc", content: [{ type: "image", attrs: { src: `skoura-note-file:${PIC}` } },
  { type: "bullet_list", content: [{ type: "list_item", content: [{ type: "image", attrs: { src: `skoura-note-file:${PIC}` } }] }] }] }), [PIC]);

// ---- Escaping: text stays text -----------------------------------------------------------------

assert.equal(body([para(text("# not a heading"))]), "\\# not a heading");
assert.equal(body([para(text("- not a list"))]), "\\- not a list");
assert.equal(body([para(text("1. not a list"))]), "1\\. not a list");
assert.equal(body([para(text("> not a quote"))]), "\\> not a quote");
assert.equal(body([para(text("*stars* and _under_ [link](x) <b>"))]), "\\*stars\\* and \\_under\\_ \\[link\\](x) \\<b\\>");
assert.equal(body([para(text("a|b`c\\d"))]), "a\\|b\\`c\\\\d");

// ---- Unknown blocks keep their text ---------------------------------------------------------------

assert.equal(body([{ type: "future_block", content: [para(text("kept"))] }]), "kept");
assert.equal(body([{ type: "future_inline_block", content: [text("also kept")] }]), "also kept");
assert.equal(body([null, "junk", { type: "paragraph" }]), "");

// ---- The page head ----------------------------------------------------------------------------------

assert.equal(md.pageToMarkdown(page([para(text("Body"))], {
  title: "The て-form", tags: ["verbs", "Unit 7"], links: { lesson }
})), "# The て-form\n\nLesson: Lesson 45 · Linking Actions with て  \nTags: verbs, Unit 7\n\nBody\n");
assert.equal(md.pageToMarkdown(page([], { title: "" })), "# Untitled\n");
assert.equal(md.pageToMarkdown(page([], {
  title: "Ready for SJP-5",
  kind: "plan",
  plan: { examDate: "2027-07-05", view: "table", rows: [
    { id: id("r1"), task: "Finish Unit 8", section: "grammar", due: "2026-12-21", status: "doing" },
    { id: id("r2"), task: "Kana | both", section: null, due: null, status: "todo" }
  ] }
})), [
  "# Ready for SJP-5",
  "",
  "Exam: 2027-07-05",
  "",
  "| Task | Section | Due | Status |",
  "| --- | --- | --- | --- |",
  "| Finish Unit 8 | Grammar | 2026-12-21 | Doing |",
  "| Kana \\| both |  |  | To do |",
  ""
].join("\n"));

// ---- File names ----------------------------------------------------------------------------------------

assert.equal(md.safeName("は or が?"), "は or が");
assert.equal(md.safeName("a/b\\c:d*e\"f<g>h|i"), "a b c d e f g h i");
assert.equal(md.safeName("  trailing dots...  "), "trailing dots");
assert.equal(md.safeName(""), "Untitled");
assert.equal(md.safeName("..."), "Untitled");
assert.equal(md.safeName("CON"), "CON_");
assert.equal(md.safeName("nul.txt"), "nul.txt_");
assert.equal(Array.from(md.safeName("語".repeat(200))).length, 80);
const taken = new Set();
assert.deepEqual(["Notes", "notes", "Notes"].map((name) => md.uniqueName(name, taken)), ["Notes", "notes (2)", "Notes (3)"]);

// ---- The whole notebook -------------------------------------------------------------------------------------

{
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: id("grammar"), title: "Grammar", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("te"), parentId: id("grammar"), title: "The て-form", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("te2"), parentId: id("grammar"), title: "the て-form", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("journal"), title: "Journal", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("gone"), title: "Old", now: NOW }).notebook;
  nb = model.addPage(nb, { id: id("gonekid"), parentId: id("gone"), title: "Old child", now: NOW }).notebook;
  nb = model.setDoc(nb, id("te"), { type: "doc", content: [{ type: "image", attrs: { src: `skoura-note-file:${PIC}`, alt: "" } }] }, { now: NOW });
  nb = model.journalPage(nb, "2026-12-07", { id: id("day7"), now: NOW }).notebook;
  nb = model.setDoc(nb, id("day7"), { type: "doc", content: [{ type: "image", attrs: { src: `skoura-note-file:${PIC}`, alt: "" } }] }, { now: NOW });
  nb = model.trash(nb, id("gone"), { now: NOW });
  const { files, pictures } = md.notebookToFiles(nb, nb.pages);
  assert.deepEqual(files.map((file) => file.path), [
    "Grammar.md",
    "Grammar/The て-form.md",
    "Grammar/the て-form (2).md",
    "Journal (2).md",
    "Journal/2026-12-07 Monday 7 December 2026.md"
  ], "sub-pages in their page's folder; the Journal folder's name is kept for the journal; nothing from the Trash");
  assert.deepEqual(pictures, [PIC]);
  assert.match(files[1].text, new RegExp(`!\\[\\]\\(\\.\\./pictures/${PIC}\\)`), "a sub-page reaches the pictures one folder up");
  assert.match(files[4].text, new RegExp(`\\(\\.\\./pictures/${PIC}\\)`));
}

process.stdout.write("Notes Markdown tests passed.\n");
