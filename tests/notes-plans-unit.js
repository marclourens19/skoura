"use strict";

// Study plans in the notes model: a plan page's table of tasks. Adding,
// changing, ticking, removing and putting back a task; the exam date; how
// the table is shown and sorted; progress; and what a stored plan becomes
// when it is read back.

const assert = require("node:assert/strict");
const model = require("../src/shared/notes-model.js");

const NOW = Date.UTC(2026, 11, 9, 9);
const LATER = NOW + 60000;
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");
let checks = 0;
const check = (run) => { run(); checks += 1; };
const throwsCode = (run, code) => assert.throws(run, (error) => error instanceof model.NotesModelError && error.code === code, `expected ${code}`);

let nb = model.createNotebook();
nb = model.addPage(nb, { id: id("plan"), kind: "plan", title: "Ready for SJP-5", now: NOW }).notebook;
nb = model.addPage(nb, { id: id("page"), title: "Notes", now: NOW }).notebook;
const plan = (book) => book.pages[id("plan")].plan;

// ---- A new plan ---------------------------------------------------------------
check(() => assert.deepEqual(plan(nb), { examDate: null, rows: [], view: "table", sort: null }));
check(() => assert.deepEqual(model.planProgress(plan(nb)), { done: 0, total: 0 }));

// ---- Adding tasks ---------------------------------------------------------------
let made = model.addTask(nb, id("plan"), { task: "  Finish Unit 8\n", section: "grammar", due: "2026-12-21" }, { id: id("t1"), now: LATER });
nb = made.notebook;
check(() => assert.equal(made.rowId, id("t1")));
check(() => assert.deepEqual(plan(nb).rows[0], { id: id("t1"), task: "Finish Unit 8", section: "grammar", due: "2026-12-21", status: "todo", ref: null }, "a task's text is one clean line"));
check(() => assert.equal(nb.pages[id("plan")].editedAt, LATER, "adding a task edits the plan"));
nb = model.addTask(nb, id("plan"), { task: "First 40 kanji", section: "kanji", due: "2026-12-31", status: "doing" }, { id: id("t2"), now: LATER }).notebook;
nb = model.addTask(nb, id("plan"), { task: "Practice exam", section: "exam", ref: { type: "exam", id: "n5-mock-1", label: "Practice exam 1" } }, { id: id("t3"), now: LATER }).notebook;
nb = model.addTask(nb, id("plan"), { task: "All hiragana" }, { id: id("t0"), index: 0, now: LATER }).notebook;
check(() => assert.deepEqual(plan(nb).rows.map((row) => row.id), [id("t0"), id("t1"), id("t2"), id("t3")], "a task can go in at a place"));
check(() => assert.deepEqual(plan(nb).rows[3].ref, { type: "exam", id: "n5-mock-1", label: "Practice exam 1" }));
check(() => assert.equal(model.addTask(nb, id("plan"), {}, { id: id("t9") }).notebook.pages[id("plan")].plan.rows[4].task, "", "a new task may start empty"));

// Bad input is refused, and nothing changes.
const frozen = JSON.stringify(nb);
check(() => throwsCode(() => model.addTask(nb, id("plan"), { section: "music" }), "bad-input"));
check(() => throwsCode(() => model.addTask(nb, id("plan"), { due: "2026-02-30" }), "bad-input"));
check(() => throwsCode(() => model.addTask(nb, id("plan"), { status: "later" }), "bad-input"));
check(() => throwsCode(() => model.addTask(nb, id("plan"), { ref: { type: "film", id: "x" } }), "bad-input"));
check(() => throwsCode(() => model.addTask(nb, id("plan"), {}, { id: id("t1") }), "bad-id"));
check(() => throwsCode(() => model.addTask(nb, id("page"), {}), "not-a-plan"));
check(() => throwsCode(() => model.addTask(nb, id("nope"), {}), "not-found"));
check(() => assert.equal(JSON.stringify(nb), frozen, "a refused change leaves the notebook as it was"));

// ---- Changing and ticking --------------------------------------------------------
nb = model.updateTask(nb, id("plan"), id("t1"), { task: "Finish Unit 8: lessons 46-50", due: null }, { now: LATER });
check(() => assert.deepEqual(plan(nb).rows[1], { id: id("t1"), task: "Finish Unit 8: lessons 46-50", section: "grammar", due: null, status: "todo", ref: null }, "only the fields given change"));
nb = model.tickTask(nb, id("plan"), id("t0"), true);
check(() => assert.equal(plan(nb).rows[0].status, "done", "ticking marks it Done"));
check(() => assert.deepEqual(model.planProgress(plan(nb)), { done: 1, total: 4 }));
nb = model.tickTask(nb, id("plan"), id("t2"), false);
check(() => assert.equal(plan(nb).rows[2].status, "todo", "unticking puts it back To do"));
nb = model.updateTask(nb, id("plan"), id("t2"), { status: "doing" });
check(() => throwsCode(() => model.updateTask(nb, id("plan"), id("zz"), { task: "x" }), "not-found"));
check(() => throwsCode(() => model.updateTask(nb, id("plan"), id("t2"), "Done"), "bad-input"));

// ---- Exam date --------------------------------------------------------------------
nb = model.setExamDate(nb, id("plan"), "2027-07-05", { now: LATER });
check(() => assert.equal(plan(nb).examDate, "2027-07-05"));
check(() => assert.equal(model.setExamDate(nb, id("plan"), null).pages[id("plan")].plan.examDate, null, "the exam date can be cleared"));
check(() => throwsCode(() => model.setExamDate(nb, id("plan"), "5 July"), "bad-input"));

// ---- View and sorting ---------------------------------------------------------------
const before = nb.pages[id("plan")].editedAt;
const sorted = model.setPlanView(nb, id("plan"), { sort: "due" });
check(() => assert.equal(sorted.pages[id("plan")].plan.sort, "due"));
check(() => assert.equal(sorted.pages[id("plan")].editedAt, before, "sorting isn't an edit"));
check(() => assert.equal(model.setPlanView(nb, id("plan"), { view: "board" }).pages[id("plan")].plan.view, "board"));
check(() => throwsCode(() => model.setPlanView(nb, id("plan"), { sort: "name" }), "bad-input"));
check(() => throwsCode(() => model.setPlanView(nb, id("plan"), { view: "list" }), "bad-input"));
// t0 no due (done), t1 no due (todo), t2 2026-12-31 (doing), t3 no due (todo).
nb = model.updateTask(nb, id("plan"), id("t3"), { due: "2026-12-14" });
check(() => assert.deepEqual(model.sortedTasks(plan(nb), "due").map((row) => row.id), [id("t3"), id("t2"), id("t0"), id("t1")], "by due date, undated last, ties in order"));
check(() => assert.deepEqual(model.sortedTasks(plan(nb), "status").map((row) => row.id), [id("t1"), id("t3"), id("t2"), id("t0")], "by status: To do, Doing, Done"));
check(() => assert.deepEqual(model.sortedTasks(plan(nb), null).map((row) => row.id), [id("t0"), id("t1"), id("t2"), id("t3")], "unsorted: the learner's order"));
check(() => assert.deepEqual(plan(nb).rows.map((row) => row.id), [id("t0"), id("t1"), id("t2"), id("t3")], "sorting never changes the saved order"));

// ---- Removing, and Undo ---------------------------------------------------------------
const removed = model.removeTask(nb, id("plan"), id("t2"), { now: LATER });
check(() => assert.deepEqual(plan(removed.notebook).rows.map((row) => row.id), [id("t0"), id("t1"), id("t3")]));
check(() => assert.equal(removed.index, 2));
check(() => assert.equal(removed.row.task, "First 40 kanji"));
const back = model.restoreTask(removed.notebook, id("plan"), removed.row, removed.index);
check(() => assert.deepEqual(plan(back).rows, plan(nb).rows, "Undo puts the task back as and where it was"));
check(() => throwsCode(() => model.restoreTask(back, id("plan"), removed.row, 0), "bad-input"));
check(() => throwsCode(() => model.removeTask(nb, id("plan"), id("zz")), "not-found"));

// ---- A plan in the Trash can't be changed -----------------------------------------------
const binned = model.trash(nb, id("plan"), { now: LATER });
check(() => throwsCode(() => model.addTask(binned, id("plan"), {}), "in-trash"));

// ---- The limit ---------------------------------------------------------------------------
let full = model.addPage(model.createNotebook(), { id: id("full"), kind: "plan", now: NOW }).notebook;
full = { ...full, pages: { ...full.pages, [id("full")]: { ...full.pages[id("full")], plan: { ...full.pages[id("full")].plan,
  rows: Array.from({ length: model.LIMITS.planRows }, (_, index) => ({ id: `row${String(index).padStart(13, "0")}`, task: "x", section: null, due: null, status: "todo", ref: null })) } } } };
check(() => throwsCode(() => model.addTask(full, id("full"), {}), "limit"));

// ---- Read back ---------------------------------------------------------------------------
const stored = JSON.parse(JSON.stringify(nb));
stored.pages[id("plan")].plan.sort = "colour";
stored.pages[id("plan")].plan.rows[0].ref = { type: "film", id: "x" };
const read = model.normaliseNotebook(stored, { withoutDocs: true }).notebook;
check(() => assert.equal(read.pages[id("plan")].plan.sort, null, "an unknown sort is dropped"));
check(() => assert.equal(read.pages[id("plan")].plan.rows[0].ref, null, "a link that isn't a Skoura link is dropped"));
check(() => assert.deepEqual(read.pages[id("plan")].plan.rows.slice(1), plan(nb).rows.slice(1), "the rest comes back as it was"));

console.log(`Notes plans tests passed (${checks} checks).`);
