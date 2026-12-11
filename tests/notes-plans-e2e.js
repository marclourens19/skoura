"use strict";

// Study plans, in Skoura's real page with a real notes store in a
// throwaway profile: the Study plans list, a plan's Exam date and Progress,
// and its table of tasks. A task is ticked, named in place, given a
// section, a due date and a status; the table sorts by due date or status
// without changing the saved order; a task is deleted and comes back with
// Undo; a new task left unnamed isn't kept. The grid works from the keys
// alone. Everything is there after a restart.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-plans");
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown"];
const id = (name) => `${name}`.toLowerCase().padEnd(16, "_");
const KEYS = { Enter: 13, Escape: 27, Tab: 9, Delete: 46, Home: 36, End: 35, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, " ": 32 };

const PAGE_HELPERS = `
  window.t = {
    async until(test, what, ms = 8000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (test()) return true;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      throw new Error("Timed out: " + what);
    },
    q(selector) { return document.querySelector("#notesView " + selector); },
    all(selector) { return [...document.querySelectorAll("#notesView " + selector)]; },
    row(label) {
      return this.all('[role="treeitem"]').find((row) => row.querySelector(".notes-row-label")?.textContent === label);
    },
    place(kind) { return this.q('[data-place="' + kind + '"]'); },
    title() { return this.q(".notes-title")?.textContent; },
    tasks() {
      return this.all(".notes-plan-row").map((row) => [
        row.querySelector(".is-task .notes-plan-text")?.textContent,
        row.querySelector(".notes-plan-cell.is-section")?.textContent,
        row.querySelector(".notes-plan-cell.is-due")?.textContent,
        row.querySelector(".notes-plan-cell.is-status")?.textContent,
        row.classList.contains("is-done")
      ].join("|"));
    },
    cell(task, column) {
      const row = this.all(".notes-plan-row").find((each) => each.querySelector(".notes-plan-text")?.textContent === task);
      return row?.querySelector('[data-column="' + column + '"]');
    },
    focused() {
      const active = document.activeElement;
      if (!active?.dataset?.column) return active?.className || "";
      return active.closest("tr").querySelector(".notes-plan-text")?.textContent + ":" + active.dataset.column;
    },
    prop(name) {
      const row = this.all(".notes-prop").find((each) => each.querySelector("dt")?.textContent.trim() === name);
      return row?.querySelector("dd")?.textContent.trim();
    },
    menu() { return [...document.querySelectorAll(".notes-menu [role^=menuitem]")].map((item) => item.textContent.trim() + (item.getAttribute("aria-checked") === "true" ? "*" : "")); },
    choose(label) { [...document.querySelectorAll(".notes-menu [role^=menuitem]")].find((item) => item.textContent.trim() === label).click(); },
    note() {
      const note = this.q(".notes-note");
      return note && !note.hidden ? note.textContent : "";
    }
  };
  true;
`;

function serve(folder) {
  const store = createNotesStore({ directory: folder });
  for (const channel of CHANNELS) ipcMain.removeHandler(channel);
  ipcMain.handle("notes-load-notebook", () => store.loadNotebook());
  ipcMain.handle("notes-save-notebook", (_event, notebook) => store.saveNotebook(notebook));
  ipcMain.handle("notes-load-page", (_event, pageId) => store.loadPage(pageId));
  ipcMain.handle("notes-save-page", (_event, page) => store.savePage(page));
  ipcMain.handle("notes-delete-page", (_event, pageId) => store.deletePage(pageId));
  ipcMain.handle("notes-export-markdown", () => ({ ok: false, canceled: true }));
  return store;
}

async function seed(folder) {
  const now = Date.now() - 3600000;
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: id("trip"), title: "My trip", now }).notebook;
  nb = model.addPage(nb, { id: id("plan"), kind: "plan", title: "Ready for SJP-5", now }).notebook;
  nb = model.setExamDate(nb, id("plan"), "2027-07-05", { now });
  nb = model.addTask(nb, id("plan"), { task: "Finish Unit 7", section: "grammar", due: "2026-12-14", status: "done" }, { id: id("r1"), now }).notebook;
  nb = model.addTask(nb, id("plan"), { task: "First 40 kanji", section: "kanji", due: "2026-12-31", status: "doing" }, { id: id("r2"), now }).notebook;
  nb = model.addTask(nb, id("plan"), { task: "Practice exam", section: "exam", due: "2026-12-20" }, { id: id("r3"), now }).notebook;
  const store = createNotesStore({ directory: folder });
  for (const pageId of Object.keys(nb.pages)) await store.savePage({ ...nb.pages[pageId], doc: model.emptyDoc() });
  await store.saveNotebook(nb);
  await store.flush();
}

async function openSkoura(root, problems) {
  const win = new BrowserWindow({
    show: true, x: -6000, y: 0, width: 1366, height: 900, skipTaskbar: true, focusable: false,
    webPreferences: { contextIsolation: true, preload: path.join(__dirname, "support", "notes-tree-preload.js"), backgroundThrottling: false }
  });
  win.webContents.on("console-message", (event) => {
    if (event.level === "warning" || event.level === "error") problems.push(`${event.level}: ${event.message}`);
  });
  const dbg = win.webContents.debugger;
  dbg.attach("1.3");
  const send = (method, params = {}) => Promise.race([dbg.sendCommand(method, params), wait(20000).then(() => { throw new Error(`${method} timed out`); })]);
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  const page = path.join(root, "src", "index.html");
  await win.loadFile(page, { query: { view: "dashboard" } });
  await js(`localStorage.setItem("skoura-terms-v1", JSON.stringify({ version: "alpha-0.4" })); return true;`);
  await win.loadFile(page, { query: { view: "dashboard" } });
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await win.webContents.executeJavaScript(PAGE_HELPERS);
  await js(`
    accountability.onboarded = true;
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    window.desktop = { ...(window.desktop || {}), notes: window.notesTestStore };
    document.querySelector("#notesNav").click();
    await t.until(() => t.row("My trip"), "the page list");
    return true;`);
  const frame = () => js(`await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 120); }); return true;`);
  async function click({ x, y }) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    await frame();
  }
  async function key(name) {
    const code = KEYS[name];
    const text = name === "Enter" ? "\r" : name === " " ? " " : undefined;
    await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key: name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, text, unmodifiedText: text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code });
    await frame();
  }
  async function typeText(value) {
    for (const char of value) {
      await send("Input.insertText", { text: char });
    }
    await frame();
  }
  const at = async (code) => js(`const box = (${code}).getBoundingClientRect(); return { x: Math.round(box.left + Math.min(40, box.width / 2)), y: Math.round(box.top + box.height / 2) };`);
  return { win, js, click, key, typeText, at };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const onDisk = () => JSON.parse(fs.readFileSync(path.join(folder, "notebook.json"), "utf8"));
  const saved = () => onDisk().pages[id("plan")].plan;
  async function until(test, what, ms = 8000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      try { if (test()) return true; } catch { /* not written yet */ }
      await wait(50);
    }
    throw new Error(`Timed out: ${what}`);
  }

  fs.mkdirSync(folder, { recursive: true });
  await seed(folder);
  serve(folder);
  const problems = [];
  let { win, js, click, key, typeText, at } = await openSkoura(root, problems);

  // ---- The Study plans list ---------------------------------------------------------
  await click(await at(`t.place("plans")`));
  let now = await js(`await t.until(() => t.q(".notes-plan-list-row"), "the plans"); return {
    rows: t.all(".notes-plan-list-row").map((row) => row.querySelector("strong").textContent + "|" + row.querySelector("small").textContent), make: (() => {
      const make = t.all("button").find((each) => each.textContent === "Create study plan");
      if (!make) return false;
      const title = t.q(".notes-place-title-row .notes-title").getBoundingClientRect();
      const box = make.getBoundingClientRect();
      const list = t.q(".notes-plan-list").getBoundingClientRect();
      return make.closest(".notes-place-title-row") && Math.abs((box.top + box.bottom) / 2 - (title.top + title.bottom) / 2) < 4 && Math.abs(box.right - list.right) < 2;
    })() };`);
  check(now.rows.length === 1 && now.rows[0] === "Ready for SJP-5|1 of 3 done · Exam 5 July 2027", `Study plans lists each plan with its progress and exam (${now.rows})`);
  check(now.make, "Create study plan sits at the right, in line with the Study plans title");

  // ---- A plan page ----------------------------------------------------------------------
  await click(await at(`t.q(".notes-plan-list-row")`));
  now = await js(`await t.until(() => t.title() === "Ready for SJP-5" && t.q(".notes-plan-row"), "the plan"); return {
    exam: t.prop("Exam date"), progress: t.prop("Progress"), bar: t.q(".notes-plan-progress [role=progressbar]").getAttribute("aria-valuenow"),
    heads: t.all(".notes-plan-th").map((th) => th.textContent).join(","), tasks: t.tasks(), editor: Boolean(t.q(".notes-blocks")),
    views: t.all(".notes-plan-head .kh-segment").map((each) => each.textContent + (each.getAttribute("aria-pressed") === "true" ? "*" : "")).join(","),
    done: getComputedStyle(t.q(".notes-plan-row.is-done .notes-plan-text")).textDecorationLine,
    pills: t.all(".notes-plan-row .notes-plan-cell.is-status > *").map((each) => each.className).join(",") };`);
  check(now.exam === "5 July 2027" && now.progress === "1 of 3 done" && now.bar === "1", `Exam date and Progress (${now.exam}, ${now.progress})`);
  check(now.heads === "Task,Section,Due,Status,Task menu", `the table's columns (${now.heads})`);
  check(now.tasks.join("/") === "Finish Unit 7|Grammar|14 Dec|Done|true/First 40 kanji|Kanji|31 Dec|Doing|false/Practice exam|Exam|20 Dec|To do|false", `the tasks (${now.tasks.join(" / ")})`);
  check(now.done === "line-through", "a done task is struck through");
  check(now.pills === "grammar-pill is-primary,grammar-pill is-soft,notes-plan-todo", "Done is a blue pill, Doing sand, To do plain");
  check(!now.editor && now.views === "Table*,Board,Calendar", "a plan shows its table (not text), with Table chosen");

  // ---- Ticking --------------------------------------------------------------------------------
  await click(await at(`t.cell("Practice exam", "task").querySelector(".notes-plan-tick")`));
  now = await js(`await t.until(() => t.prop("Progress") === "2 of 3 done", "the tick"); return { tasks: t.tasks()[2], editing: Boolean(t.q(".notes-plan-input")) };`);
  check(now.tasks === "Practice exam|Exam|20 Dec|Done|true" && !now.editing, "the round tick marks a task Done, without starting to type");
  await until(() => saved().rows[2].status === "done", "the tick saved");
  check(saved().rows[2].status === "done", "a tick is saved");

  // ---- The keys --------------------------------------------------------------------------------
  await js(`t.cell("Finish Unit 7", "task").focus(); return true;`);
  await key("ArrowRight");
  check(await js(`return t.focused();`) === "Finish Unit 7:section", "→ moves to the next cell");
  await key("ArrowDown");
  check(await js(`return t.focused();`) === "First 40 kanji:section", "↓ moves down a row");
  await key("End");
  check(await js(`return t.focused();`) === "First 40 kanji:more", "End goes to the row's end");
  await key("Home");
  check(await js(`return t.focused();`) === "First 40 kanji:task", "Home goes to the row's start");
  now = await js(`return t.all("[data-key]").filter((each) => each.tabIndex === 0).length;`);
  check(now === 1, "only one cell takes Tab");
  await key(" ");
  now = await js(`await t.until(() => t.prop("Progress") === "3 of 3 done", "Space ticks"); return t.focused();`);
  check(now === "First 40 kanji:task", "Space ticks the task and the cell keeps the keyboard");
  await key(" ");
  await js(`await t.until(() => t.prop("Progress") === "2 of 3 done", "Space unticks"); return true;`);
  check(await js(`return t.tasks()[1];`) === "First 40 kanji|Kanji|31 Dec|To do|false", "Space again puts it back To do");

  // Enter names it in place; Escape leaves it as it was.
  await key("Enter");
  now = await js(`await t.until(() => t.q(".notes-plan-input"), "the task field"); return t.q(".notes-plan-input").value;`);
  check(now === "First 40 kanji", "Enter on a task starts typing its name");
  await js(`t.q(".notes-plan-input").select(); return true;`);
  await typeText("First 50 kanji");
  await key("Escape");
  check(await js(`return t.tasks()[1].split("|")[0];`) === "First 40 kanji", "Escape leaves the name as it was");
  await key("Enter");
  await js(`t.q(".notes-plan-input").select(); return true;`);
  await typeText("First 50 kanji");
  await key("Enter");
  now = await js(`await t.until(() => t.tasks()[1].startsWith("First 50 kanji"), "the new name"); return t.focused();`);
  check(now === "First 50 kanji:task", "Enter keeps the name; the cell keeps the keyboard");
  await until(() => saved().rows[1].task === "First 50 kanji", "the name saved");
  check(true, "a new name is saved");

  // Section and Status from their menus.
  await key("ArrowRight");
  await key("Enter");
  now = await js(`await t.until(() => t.menu().length, "the section menu"); return t.menu().join(",");`);
  check(now === "Grammar,Kana,Vocab,Kanji*,Reading,Exam,None", `the section menu, the current one ticked (${now})`);
  await js(`t.choose("Vocab"); return true;`);
  await js(`await t.until(() => t.tasks()[1].split("|")[1] === "Vocab", "Vocab"); return true;`);
  check(await js(`return t.focused();`) === "First 50 kanji:section", "after the menu, the cell has the keyboard again");
  await key("ArrowRight");
  await key("ArrowRight");
  await key("Enter");
  now = await js(`await t.until(() => t.menu().length, "the status menu"); return t.menu().join(",");`);
  check(now === "To do*,Doing,Done", `the status menu (${now})`);
  await js(`t.choose("Doing"); return true;`);
  await js(`await t.until(() => t.tasks()[1].split("|")[3] === "Doing", "Doing"); return true;`);
  await until(() => saved().rows[1].section === "vocab" && saved().rows[1].status === "doing", "section and status saved");
  check(true, "section and status are saved");

  // A due date in the date field.
  await key("ArrowLeft");
  await key("Enter");
  now = await js(`await t.until(() => t.q(".notes-plan-input.is-date"), "the date field"); return t.q(".notes-plan-input.is-date").value;`);
  check(now === "2026-12-31", "Enter on a due date opens a date field with it");
  await js(`const input = t.q(".notes-plan-input.is-date"); input.value = "2027-01-15"; input.dispatchEvent(new Event("input", { bubbles: true })); return true;`);
  await key("Enter");
  now = await js(`await t.until(() => t.tasks()[1].split("|")[2] === "15 Jan 2027", "the new date"); return t.focused();`);
  check(now === "First 50 kanji:due", "a chosen date shows (with its year, being next year's)");
  await until(() => saved().rows[1].due === "2027-01-15", "the date saved");
  check(true, "a due date is saved");

  // ---- Sorting ---------------------------------------------------------------------------------------
  await click(await at(`t.q('.notes-plan-sort[data-sort="due"]')`));
  now = await js(`await t.until(() => t.q('[aria-sort="ascending"]'), "sorted"); return t.tasks().map((row) => row.split("|")[0]).join(",");`);
  check(now === "Finish Unit 7,Practice exam,First 50 kanji", `sorted by due date (${now})`);
  await until(() => saved().sort === "due", "the sort saved");
  check(saved().rows.map((row) => row.task).join(",") === "Finish Unit 7,First 50 kanji,Practice exam", "sorting keeps the saved order");
  await click(await at(`t.q('.notes-plan-sort[data-sort="status"]')`));
  now = await js(`await t.until(() => t.q('.is-status[aria-sort="ascending"]'), "by status"); return t.tasks().map((row) => row.split("|")[3]).join(",");`);
  check(now === "Doing,Done,Done", `sorted by status (${now})`);
  await click(await at(`t.q('.notes-plan-sort[data-sort="status"]')`));
  now = await js(`await t.until(() => !t.q('[aria-sort="ascending"]'), "unsorted"); return t.tasks().map((row) => row.split("|")[0]).join(",");`);
  check(now === "Finish Unit 7,First 50 kanji,Practice exam", "clicking the sorted heading again shows your own order");

  // ---- New task ------------------------------------------------------------------------------------------
  await click(await at(`t.q(".notes-plan-add")`));
  now = await js(`await t.until(() => document.activeElement?.classList.contains("notes-plan-input"), "a new task to name"); return t.tasks().length;`);
  check(now === 4, "New task adds a row ready to name");
  await typeText("Read five books");
  await key("Enter");
  now = await js(`await t.until(() => t.tasks()[3]?.startsWith("Read five books"), "the new task"); return t.tasks()[3];`);
  check(now === "Read five books|None|Add date|To do|false", `a new task (${now})`);
  await click(await at(`t.q(".notes-plan-add")`));
  await js(`await t.until(() => document.activeElement?.classList.contains("notes-plan-input"), "another"); return true;`);
  await key("Escape");
  now = await js(`await t.until(() => t.tasks().length === 4, "the empty one gone"); return t.tasks().length;`);
  check(now === 4, "a new task left without a name isn't kept");
  await until(() => saved().rows.length === 4 && saved().rows[3].task === "Read five books", "the new task saved");
  check(true, "the new task is saved");

  // ---- Delete and Undo -------------------------------------------------------------------------------------
  await js(`t.cell("First 50 kanji", "status").focus(); return true;`);
  await key("Delete");
  now = await js(`await t.until(() => t.tasks().length === 3, "deleted"); await t.until(() => t.note(), "the note"); return { note: t.note(), focused: t.focused() };`);
  check(/Task deleted/.test(now.note) && /First 50 kanji/.test(now.note), `Delete removes the task and says so (${now.note})`);
  check(now.focused === "Practice exam:task", `the next task gets the keyboard (${now.focused})`);
  await until(() => saved().rows.length === 3, "the delete saved");
  await js(`t.all(".notes-note button").find((each) => /Undo/.test(each.textContent)).click(); await t.until(() => t.tasks().length === 4, "back"); return true;`);
  check(await js(`return t.tasks()[1];`) === "First 50 kanji|Vocab|15 Jan 2027|Doing|false", "Undo puts it back where it was, as it was");
  await until(() => saved().rows.length === 4 && saved().rows[1].task === "First 50 kanji", "the undo saved");
  // The row menu.
  await click(await at(`t.cell("Read five books", "more")`));
  now = await js(`await t.until(() => t.menu().length, "the row menu"); return t.menu().join(",");`);
  check(now === "Rename,Mark done,Delete task", `a task's menu (${now})`);
  await js(`t.choose("Delete task"); await t.until(() => t.tasks().length === 3, "deleted from the menu"); return true;`);
  check(true, "Delete task from the row menu");

  // ---- Exam date ------------------------------------------------------------------------------------------------
  await click(await at(`t.q(".notes-plan-exam-button")`));
  await js(`await t.until(() => t.q(".notes-plan-exam .notes-plan-input"), "the exam field"); const input = t.q(".notes-plan-exam .notes-plan-input"); input.value = "2027-12-05"; return true;`);
  await key("Enter");
  now = await js(`await t.until(() => t.prop("Exam date") === "5 December 2027", "the new exam date"); return t.prop("Exam date");`);
  check(now === "5 December 2027", "the exam date is changed in place");
  await until(() => saved().examDate === "2027-12-05", "the exam date saved");
  check(true, "the exam date is saved");

  // ---- A new study plan ------------------------------------------------------------------------------------------
  await click(await at(`t.place("plans")`));
  await js(`await t.until(() => t.q(".notes-plan-new"), "the plans"); return true;`);
  await click(await at(`t.q(".notes-plan-new")`));
  await js(`await t.until(() => document.activeElement?.classList.contains("notes-rename"), "naming the plan"); return true;`);
  await typeText("Kanji plan");
  await key("Enter");
  now = await js(`await t.until(() => t.title() === "Kanji plan" && t.q(".notes-plan-none"), "the new plan"); return {
    none: t.q(".notes-plan-none").textContent, exam: t.prop("Exam date"), progress: t.prop("Progress"),
    icon: t.row("Kanji plan").querySelector(".notes-glyph .notes-line")?.dataset.icon || t.row("Kanji plan").querySelector(".notes-glyph")?.className };`);
  check(now.none === "No tasks yet. Add the first one below." && now.exam === "Add a date" && now.progress === "No tasks yet", "a new plan starts empty, with no exam date");
  await until(() => Object.values(onDisk().pages).some((page) => page.kind === "plan" && page.title === "Kanji plan"), "the new plan saved");
  check(true, "the new plan is saved");

  // ---- After a restart ---------------------------------------------------------------------------------------------------
  win.destroy();
  serve(folder);
  ({ win, js, click, key, typeText, at } = await openSkoura(root, problems));
  await click(await at(`t.row("Ready for SJP-5")`));
  now = await js(`await t.until(() => t.title() === "Ready for SJP-5" && t.q(".notes-plan-row"), "the plan again"); return { tasks: t.tasks().join("/"), exam: t.prop("Exam date"), progress: t.prop("Progress") };`);
  check(now.tasks === "Finish Unit 7|Grammar|14 Dec|Done|true/First 50 kanji|Vocab|15 Jan 2027|Doing|false/Practice exam|Exam|20 Dec|Done|true", `after a restart, the tasks are as left (${now.tasks})`);
  check(now.exam === "5 December 2027" && now.progress === "2 of 3 done", "and the exam date and progress");

  win.destroy();
  check(problems.filter((line) => !/Failed to load resource: net::ERR_FILE_NOT_FOUND/.test(line)).length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  process.stdout.write(`Notes plans e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
