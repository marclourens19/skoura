"use strict";

// Ten years of daily study, written through Skoura's own stores, must stay
// well inside what the app can save. The page's storage holds about 50
// million characters (measured in Electron 45.5 on a file:// page, as Skoura
// runs). This test fails if the records that grow with every study day come
// to more than a quarter of that, so a change that makes one of them balloon
// is caught here instead of years later on a learner's computer.

const assert = require("node:assert/strict");
const StudySnapshot = require("../src/shared/study-snapshot.js");
const NotesModel = require("../src/shared/notes-model.js");
const { MAX_NOTEBOOK_BYTES, MAX_PAGE_BYTES } = require("../src/main/notes-store.js");
const { blocks: noteBlocks, sequence } = require("./support/notes-big.js");
const { studyYears } = require("./support/ten-year-learner.js");

const STORAGE_CHARS = 50 * 1000 * 1000;
const BUDGET = STORAGE_CHARS / 4;
const YEARS = 10;
const DAYS = 365 * YEARS;
const DAY = 24 * 60 * 60 * 1000;
const START = Date.parse("2027-01-04T08:00:00Z");
const size = (value) => JSON.stringify(value).length;
const dateKeyOf = (time) => new Date(time).toISOString().slice(0, 10);

// Ten years of daily study, the same every run (support/ten-year-learner.js).
const { vocab, accountability, snapshot, kanji } = studyYears({ start: START, days: DAYS });

const sizes = {
  vocab: size(vocab),
  today: size(accountability),
  snapshot: size(snapshot),
  kanji: size(kanji)
};
const total = Object.values(sizes).reduce((sum, value) => sum + value, 0);
const millions = (value) => `${(value / 1e6).toFixed(2)}M`;

assert.ok(Object.keys(snapshot.days).length <= StudySnapshot.MAX_DAYS, "the daily snapshot stops at its cap");
assert.ok(vocab.log.length > 20000, "the simulation really studied for ten years");
assert.ok(sizes.vocab < 4e6, `Vocab's record after ${YEARS} years is ${millions(sizes.vocab)} characters (limit 4M)`);
assert.ok(sizes.today < 6e6, `Today's task record after ${YEARS} years is ${millions(sizes.today)} characters (limit 6M)`);
assert.ok(sizes.snapshot < 3.5e6, `the daily snapshot is ${millions(sizes.snapshot)} characters (limit 3.5M)`);
assert.ok(sizes.kanji < 1e6, `Kanji's record is ${millions(sizes.kanji)} characters (limit 1M)`);
assert.ok(total < BUDGET,
  `${YEARS} years of study come to ${millions(total)} characters, over a quarter of Skoura's storage (${millions(BUDGET)})`);

// ---- Notes: its own folder, outside the page's storage ---------------------------
// Ten years of a keen learner: a journal entry most days, a page every few
// days (most in sections, some tagged), a study plan of 30 tasks a month,
// old pages put in Trash now and then. notebook.json holds every page's
// details and must stay far inside what the store will save; each page's
// text has its own file. Each year is written from the same start (a model
// call copies the notebook, so one notebook of ten years would take long),
// then the years are put together and read back as the store reads them.
const notes = (() => {
  const bytes = (value) => Buffer.byteLength(JSON.stringify(value), "utf8");
  const noteRandom = sequence(23);
  let base = NotesModel.createNotebook();
  const sectionIds = [];
  for (const name of ["Grammar", "Vocab", "Kanji", "Reading", "Listening", "Exam"]) {
    const made = NotesModel.addSection(base, name);
    base = made.notebook;
    sectionIds.push(made.id);
  }
  const years = [];
  let notebook = base;
  let pageBytes = 0;
  let largestPage = 0;
  const keepText = (id, doc) => {
    const size = bytes({ ...NotesModel.pageDetails(notebook.pages[id]), doc });
    pageBytes += size;
    largestPage = Math.max(largestPage, size);
  };
  const ordinary = [];
  for (let day = 0; day < DAYS; day += 1) {
    const now = START + day * DAY;
    if (day && day % 365 === 0) {
      years.push(notebook);
      notebook = base;
    }
    if (noteRandom() < 0.8) {
      const made = NotesModel.journalPage(notebook, dateKeyOf(now), { now });
      notebook = made.notebook;
      keepText(made.id, noteBlocks(3 + Math.floor(noteRandom() * 8), noteRandom));
    }
    if (day % 3 === 0) {
      const number = ordinary.length;
      const made = NotesModel.addPage(notebook, {
        title: `${["Notes on", "Words from", "Questions about", "練習:"][number % 4]} lesson ${number % 120} の まとめ`,
        parentId: number % 5 ? sectionIds[number % sectionIds.length] : null,
        now
      });
      notebook = made.notebook;
      if (number % 4 === 0) notebook = NotesModel.setTags(notebook, made.id, ["grammar", "復習", `week ${number % 52}`], { now });
      ordinary.push(made.id);
      keepText(made.id, noteBlocks(8 + Math.floor(noteRandom() * 30), noteRandom));
    }
    if (day % 30 === 0) {
      const made = NotesModel.addPage(notebook, { title: `Plan for month ${day / 30 + 1}`, kind: "plan", now });
      notebook = made.notebook;
      for (let row = 0; row < 30; row += 1) {
        notebook = NotesModel.addTask(notebook, made.id, {
          task: `${["Lesson", "Word list", "Kanji set", "Book"][row % 4]} ${row + 1}: 「${["食べる", "飲む", "見る"][row % 3]}」 and its forms`,
          section: NotesModel.PLAN_SECTIONS[row % NotesModel.PLAN_SECTIONS.length],
          due: dateKeyOf(now + row * DAY),
          status: row < 25 ? "done" : "todo"
        }, { now }).notebook;
      }
    }
    if (day % 90 === 89 && notebook.pages[ordinary[ordinary.length - 10]]) notebook = NotesModel.trash(notebook, ordinary[ordinary.length - 10], { now });
  }
  years.push(notebook);
  const joined = { ...base, pages: {}, order: {}, journal: {}, trash: [] };
  for (const year of years) {
    Object.assign(joined.pages, year.pages);
    Object.assign(joined.journal, year.journal);
    joined.trash.push(...year.trash);
    for (const [key, ids] of Object.entries(year.order)) joined.order[key] = [...(joined.order[key] || []), ...ids];
  }
  const read = NotesModel.normaliseNotebook(joined, { now: START + DAYS * DAY, withoutDocs: true });
  assert.deepEqual(read.repairs, [], "ten years of notes read back as written");
  notebook = read.notebook;
  const notebookBytes = bytes(notebook);

  // As many pages as a notebook may hold, each with a title and a few tags
  // in Japanese: still inside the cap.
  const full = NotesModel.createNotebook();
  const many = {};
  for (let index = 0; index < NotesModel.LIMITS.pages; index += 1) {
    const id = NotesModel.newId();
    many[id] = {
      id, kind: "page", title: `第${index}課のノート: 食べ物と飲み物の言葉`, icon: null, links: {},
      tags: ["文法", "復習", "N5"], parentId: null, trashedAt: null, createdAt: START, editedAt: START, blank: false
    };
  }
  const filled = NotesModel.normaliseNotebook({ ...full, pages: many, order: { ...full.order, root: Object.keys(many) } }, { now: START, withoutDocs: true });
  return { pages: NotesModel.pageCount(notebook), notebookBytes, pageBytes, largestPage, fullBytes: bytes(filled.notebook), fullPages: Object.keys(filled.notebook.pages).length };
})();
const megabytes = (value) => `${(value / 1024 / 1024).toFixed(2)} MB`;
assert.ok(notes.pages > 3500, `the notes simulation really wrote for ten years (${notes.pages} pages)`);
assert.ok(notes.notebookBytes < MAX_NOTEBOOK_BYTES / 4,
  `Notes' notebook.json after ${YEARS} years is ${megabytes(notes.notebookBytes)}, over a quarter of what it may be (${megabytes(MAX_NOTEBOOK_BYTES)})`);
assert.ok(notes.largestPage < MAX_PAGE_BYTES, `a page's file is ${megabytes(notes.largestPage)}`);
assert.equal(notes.fullPages, NotesModel.LIMITS.pages, "a notebook with every page it may hold keeps them all");
assert.ok(notes.fullBytes < MAX_NOTEBOOK_BYTES,
  `a notebook of ${NotesModel.LIMITS.pages} pages is ${megabytes(notes.fullBytes)}, over what the store saves (${megabytes(MAX_NOTEBOOK_BYTES)})`);

console.log(`Storage growth test passed (${YEARS} years: ${millions(total)} of ${millions(STORAGE_CHARS)} characters; `
  + `Vocab ${millions(sizes.vocab)}, Today ${millions(sizes.today)}, snapshot ${millions(sizes.snapshot)}, Kanji ${millions(sizes.kanji)}; `
  + `Notes ${notes.pages} pages: notebook.json ${megabytes(notes.notebookBytes)} of ${megabytes(MAX_NOTEBOOK_BYTES)}, page files ${megabytes(notes.pageBytes)}, `
  + `${NotesModel.LIMITS.pages} pages ${megabytes(notes.fullBytes)})`);
