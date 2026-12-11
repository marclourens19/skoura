"use strict";

// Writing in a Notes page, typed the way a learner types: real key presses
// and a Japanese IME's composition, sent through the browser's own input
// (the DevTools protocol), into Skoura's real page saving to a real notes
// store in a throwaway profile.
//
// Markdown keys make each block, in half-width and full-width forms; the
// formatting keys mark text; Ctrl+B makes bold in a note and leaves the
// sidebar alone; Tab and Shift+Tab nest lists and to-dos three levels deep,
// with Japanese typed at each level; Enter on an empty item and Backspace at
// an item's start move it out; the tick and the toggle's chevron answer
// clicks and Ctrl+Enter; undo and redo; and the page comes back exactly
// after a save and a restart.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-blocks");
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown"];
const NOW = Date.now();
const PAGE = "blocks__________";

const PAGE_HELPERS = `
  window.t = {
    async until(test, what, ms = 6000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (test()) return true;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      throw new Error("Timed out: " + what);
    },
    q(selector) { return document.querySelector("#notesView " + selector); },
    editor() { return document.querySelector("#notesView .notes-editor-text"); },
    view() { return this.editor().pmViewDesc.node; },
    doc() { return this.editor()?.pmViewDesc?.node?.toJSON() ?? null; },
    // The page's blocks in short: one line per block, nested items indented.
    outline() {
      const lines = [];
      const walk = (node, depth) => {
        const pad = "  ".repeat(depth);
        const name = node.type;
        if (name === "bullet_list" || name === "ordered_list" || name === "todo_list") {
          node.content.forEach((item) => {
            const mark = name === "ordered_list" ? "1." : name === "bullet_list" ? "-" : (item.attrs.checked ? "[x]" : "[ ]");
            const [line, ...rest] = item.content;
            lines.push(pad + mark + " " + text(line));
            rest.forEach((child) => walk(child, depth + 1));
          });
        } else if (name === "heading") lines.push(pad + "#".repeat(node.attrs.level) + " " + text(node));
        else if (name === "blockquote") lines.push(pad + "> " + node.content.map(text).join(" / "));
        else if (name === "horizontal_rule") lines.push(pad + "---");
        else if (name === "toggle") lines.push(pad + (node.attrs.open ? "v " : "> ") + node.content.map(text).join(" / "));
        else lines.push(pad + text(node));
      };
      const text = (node) => (node.content || []).map((child) => child.text ?? text(child)).join("");
      this.doc().content.forEach((node) => walk(node, 0));
      return lines.join("\\n");
    },
    // The marks on each run of text in the last paragraph.
    runs() {
      const last = [...this.doc().content].reverse().find((node) => node.type === "paragraph");
      return (last.content || []).map((run) => run.text + (run.marks ? "[" + run.marks.map((mark) => mark.type).join("+") + "]" : "")).join("|");
    },
    markers() {
      const depth = (list) => { let d = 0; for (let node = list.parentElement; node; node = node.parentElement) if (/^(UL|OL)$/.test(node.tagName)) d += 1; return d; };
      return [...this.editor().querySelectorAll("ul, ol")].map((list) => list.tagName + depth(list) + ":" + getComputedStyle(list).listStyleType).join(" ");
    },
    center(selector, index = 0) {
      const box = this.editor().querySelectorAll(selector)[index].getBoundingClientRect();
      return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) };
    },
    // Pastes HTML into the page, as from another note.
    paste(html) {
      const data = new DataTransfer();
      data.setData("text/html", html);
      data.setData("text/plain", "");
      this.editor().dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    },
    caretAtEnd() {
      this.editor().focus();
      const range = document.createRange();
      range.selectNodeContents(this.editor());
      range.collapse(false);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    }
  };
  true;
`;

const disk = { saves: 0 };

function serve(folder) {
  const store = createNotesStore({ directory: folder });
  for (const channel of CHANNELS) ipcMain.removeHandler(channel);
  ipcMain.handle("notes-load-notebook", () => store.loadNotebook());
  ipcMain.handle("notes-save-notebook", (_event, notebook) => store.saveNotebook(notebook));
  ipcMain.handle("notes-load-page", (_event, pageId) => store.loadPage(pageId));
  ipcMain.handle("notes-save-page", (_event, page) => { disk.saves += 1; return store.savePage(page); });
  ipcMain.handle("notes-delete-page", (_event, pageId) => store.deletePage(pageId));
  ipcMain.handle("notes-export-markdown", () => ({ ok: true }));
  return store;
}

let ticket = 0;
function askToSave(win) {
  ticket += 1;
  const mine = ticket;
  return new Promise((resolve) => {
    const answer = (_event, value) => {
      if (value !== mine) return;
      ipcMain.removeListener("notes-save-now-done", answer);
      resolve(true);
    };
    ipcMain.on("notes-save-now-done", answer);
    win.webContents.send("notes-save-now", mine);
  });
}

async function seed(folder) {
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: PAGE, title: "Blocks", now: NOW - 3600 * 1000 }).notebook;
  const store = createNotesStore({ directory: folder });
  await store.savePage({ ...nb.pages[PAGE], doc: model.emptyDoc() });
  await store.saveNotebook(nb);
  await store.flush();
}

async function openSkoura(root, problems) {
  const win = new BrowserWindow({
    // Shown, so it draws frames as a composing IME needs, but off every
    // screen and never focused.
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
    await t.until(() => t.editor(), "the page");
    return true;`);
  const frame = () => js(`await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 200); }); return true;`);

  // Windows key codes; "#", ">" and "*" are shifted keys on an English keyboard.
  const CODES = { Enter: 13, Tab: 9, Backspace: 8, " ": 32, "-": 189, ".": 190, "[": 219, "]": 221, "?": 191, "#": 51, ">": 190, "*": 56 };
  const MODS = { alt: 1, ctrl: 2, shift: 8 };
  // One key press. A printable key types its text; modifiers: "ctrl+shift".
  async function key(name, mods = "") {
    const modifiers = mods.split("+").filter(Boolean).reduce((sum, mod) => sum + MODS[mod], 0);
    const letter = name.length === 1 && /[a-z]/i.test(name);
    const keyCode = CODES[name] ?? (letter || /[0-9]/.test(name) ? name.toUpperCase().charCodeAt(0) : 0);
    const code = letter ? `Key${name.toUpperCase()}` : name === " " ? "Space" : name;
    const typed = name.length === 1 && !(modifiers & (MODS.ctrl | MODS.alt));
    const shown = modifiers & MODS.shift && letter ? name.toUpperCase() : name;
    const text = name === "Enter" && !modifiers ? "\r" : typed ? shown : undefined;
    await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key: shown, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, modifiers, text, unmodifiedText: text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: shown, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, modifiers });
    await frame();
  }
  // Typed one key at a time, as on an English keyboard.
  async function type(text) {
    for (const char of text) await key(char);
  }
  // A Japanese keyboard's direct input: full-width characters arrive as text.
  async function typeWide(text) {
    for (const char of text) {
      await send("Input.insertText", { text: char });
      await frame();
    }
  }
  // An IME composition: each step as it shows while composing, then the
  // choice confirmed with Enter (which Windows sends as key 229).
  async function compose(steps, commit) {
    for (const text of steps) {
      await send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length });
      await frame();
    }
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 229, nativeVirtualKeyCode: 229 });
    await send("Input.insertText", { text: commit });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await frame();
  }
  async function click({ x, y }) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    await frame();
  }
  return { win, js, key, type, typeWide, compose, click };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  await seed(folder);
  let store = serve(folder);
  const problems = [];
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const readPage = () => JSON.parse(fs.readFileSync(path.join(folder, "pages", `${PAGE}.json`), "utf8"));
  const settle = async () => { await wait(300); await store.flush(); };
  let skoura = await openSkoura(root, problems);
  let { js, key, type, typeWide, compose, click } = skoura;
  const outline = () => js(`return t.outline();`);

  await js(`t.editor().focus(); return true;`);

  // ---- Markdown keys -----------------------------------------------------------------
  await type("# Verbs");
  await key("Enter");
  await type("## Groups");
  await key("Enter");
  await type("> A quote");
  await key("Enter");
  await key("Enter");
  let now = await outline();
  check(now === "# Verbs\n## Groups\n> A quote\n", `"# ", "## " and "> " make a Heading, a Sub-heading and a quote; Enter twice leaves the quote:\n${now}`);
  now = await js(`return [...t.editor().children].map((node) => node.tagName).join(",");`);
  check(now === "H2,H3,BLOCKQUOTE,P", `they show as h2, h3 and a quote (${now})`);

  await type("---");
  now = await js(`return { outline: t.outline(), hr: t.editor().querySelectorAll("hr").length };`);
  check(now.hr === 1 && now.outline.endsWith("> A quote\n---\n"), `"---" makes a divider, with a line after it:\n${now.outline}`);

  await type("some **bold** text");
  now = await js(`return t.runs();`);
  check(now === "some |bold[strong]| text", `**bold** turns bold as it's typed (${now})`);
  await key("Enter");

  // Full-width keys, as a Japanese keyboard types them.
  await typeWide("＃　");
  await typeWide("見出し");
  await key("Enter");
  await typeWide("［］　");
  await typeWide("宿題");
  await key("Enter");
  await key("Enter");
  now = await outline();
  check(now.endsWith("some bold text\n# 見出し\n[ ] 宿題\n"), `full-width ＃ and ［］ work too:\n${now}`);

  // Backspace right after a Markdown key takes the block back to text.
  await type("- ");
  await key("Backspace");
  now = await js(`return { outline: t.outline(), last: t.doc().content.at(-1) };`);
  check(now.last.type === "paragraph" && now.last.content?.[0]?.text === "- ", `Backspace undoes a Markdown key, leaving what was typed (${JSON.stringify(now.last)})`);
  await key("Backspace");
  await key("Backspace");

  // ---- Formatting keys ---------------------------------------------------------------
  const sidebarBefore = await js(`return document.documentElement.dataset.sidebar ?? "open";`);
  await type("a ");
  await key("b", "ctrl"); await type("b"); await key("b", "ctrl");
  await key("i", "ctrl"); await type("i"); await key("i", "ctrl");
  await key("u", "ctrl"); await type("u"); await key("u", "ctrl");
  await key("s", "ctrl+shift"); await type("s"); await key("s", "ctrl+shift");
  await key("e", "ctrl"); await type("c"); await key("e", "ctrl");
  await key("h", "ctrl+shift"); await type("h"); await key("h", "ctrl+shift");
  await type(" z");
  now = await js(`return { runs: t.runs(), sidebar: document.documentElement.dataset.sidebar ?? "open",
    tooltip: document.querySelector("#sidebarToggle").dataset.tooltip };`);
  check(now.runs === "a |b[strong]|i[em]|u[underline]|s[strike]|c[code]|h[highlight]| z",
    `Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Shift+S, Ctrl+E and Ctrl+Shift+H mark text, on and off (${now.runs})`);
  check(now.sidebar === sidebarBefore, `Ctrl+B in a note makes bold and leaves the sidebar as it was (${sidebarBefore} → ${now.sidebar})`);
  check(/^(Hide|Show) sidebar \(Ctrl\+B outside a note's text\)$/.test(now.tooltip), `the sidebar button says where Ctrl+B folds it (${now.tooltip})`);
  const marks = await js(`return [...t.editor().lastElementChild.children].map((node) => node.tagName).join(",");`);
  check(marks === "STRONG,EM,U,S,CODE,MARK", `each mark shows as its own tag (${marks})`);

  // ---- Undo and redo -------------------------------------------------------------------
  await key("Enter");
  // Typing after a pause is a step of its own to undo.
  await wait(600);
  await type("undo me");
  await key("z", "ctrl");
  const undone = await js(`return t.doc().content.at(-1);`);
  check(!JSON.stringify(undone).includes("undo me"), `Ctrl+Z takes back what was typed (${JSON.stringify(undone)})`);
  await wait(600);
  await key("y", "ctrl");
  now = await js(`return t.doc().content.at(-1).content?.[0]?.text;`);
  check(now === "undo me", `Ctrl+Y puts it back (${now})`);
  await key("z", "ctrl");
  await key("z", "ctrl+shift");
  now = await js(`return t.doc().content.at(-1).content?.[0]?.text;`);
  check(now === "undo me", `Ctrl+Shift+Z redoes too (${now})`);
  for (let index = 0; index < 7; index += 1) await key("Backspace");

  // ---- A numbered list three levels deep, Japanese at every level ----------------------
  await type("1. ");
  await compose(["t", "た", "たべ", "たべr", "たべる"], "食べる");
  check((await js(`return t.doc().content.at(-1).content.length;`)) === 1, "confirming the IME's choice with Enter doesn't start a new item");
  await key("Enter");
  await key("Tab");
  await compose(["n", "の", "のm", "のむ"], "飲む");
  await key("Enter");
  await key("Tab");
  await compose(["い", "いk", "いく"], "行く");
  await key("Enter");
  await compose(["k", "き", "きた"], "来た");
  await key("Enter");
  await key("Tab", "shift");
  await type("back to two");
  await key("Enter");
  await key("Enter");
  await type("2nd");
  now = await outline();
  check(now.endsWith([
    "1. 食べる",
    "  1. 飲む",
    "    1. 行く",
    "    1. 来た",
    "  1. back to two",
    "1. 2nd"
  ].join("\n")), `Tab nests, Shift+Tab and Enter on an empty item come back out, and Japanese goes in at each level:\n${now}`);
  now = await js(`return t.markers();`);
  check(now.endsWith("OL0:decimal OL1:lower-alpha OL2:lower-roman"), `numbers step 1. a. i. (${now})`);
  now = await js(`return [...t.editor().querySelectorAll(":scope > ol > li")].length;`);
  check(now === 2, `the numbering carries on after the nested part: "2nd" is item 2 (${now} items)`);

  // Backspace at an item's start moves it out one level; Tab on a first item stays.
  await key("Enter");
  await key("Tab");
  await type("x");
  await key("Backspace");
  now = await js(`return t.outline().split("\\n").slice(-2).join("|");`);
  check(now === "1. 2nd|  1. ", `a nested empty item (${now})`);
  await key("Backspace");
  now = await js(`return t.outline().split("\\n").slice(-2).join("|");`);
  check(now === "1. 2nd|1. ", `Backspace at its start brings it out a level (${now})`);
  await key("Backspace");
  now = await js(`return t.outline().split("\\n").slice(-2).join("|");`);
  check(now === "1. 2nd|", `Backspace again makes it text (${now})`);
  const focusBefore = await js(`return document.activeElement === t.editor();`);
  await key("Tab");
  check(focusBefore && (await js(`return document.activeElement !== t.editor();`)), "outside a list Tab moves on, as everywhere in Skoura");
  await js(`t.caretAtEnd(); return true;`);

  // ---- Bullets and to-dos nest too -----------------------------------------------------------
  await type("- ");
  await compose(["は", "はな", "はなす"], "話す");
  await key("Enter"); await key("Tab");
  await type("two");
  await key("Enter"); await key("Tab");
  await type("three");
  await key("Enter"); await key("Enter"); await key("Enter"); await key("Enter");
  now = await js(`return { markers: t.markers(), outline: t.outline() };`);
  check(now.outline.endsWith("- 話す\n  - two\n    - three\n"), `bullets nest and Enter on empty items walks back out:\n${now.outline}`);
  check(now.markers.endsWith("UL0:disc UL1:circle UL2:square"), `bullets step • ◦ ▪ (${now.markers})`);

  await type("[] ");
  await compose(["か", "かう"], "買う");
  await key("Enter"); await key("Tab");
  await compose(["よ", "よむ"], "読む");
  await key("Enter"); await key("Tab");
  await type("deep");
  now = await outline();
  check(now.endsWith("[ ] 買う\n  [ ] 読む\n    [ ] deep"), `to-dos nest three levels:\n${now}`);
  const ticks = await js(`return t.editor().querySelectorAll(".notes-check").length;`);
  await click(await js(`return t.center(".notes-check", ${ticks - 2});`));
  await key("Enter", "ctrl");
  now = await js(`return [...t.editor().querySelectorAll(".notes-check")].slice(-3).map((tick) => tick.getAttribute("aria-checked")).join(",");`);
  check(now === "false,true,true", `clicking a tick and Ctrl+Enter tick to-dos (${now})`);
  now = await js(`const done = [...t.editor().querySelectorAll(".notes-todo-text > p")].at(-1); return getComputedStyle(done).textDecorationLine;`);
  check(now === "line-through", `a done to-do is crossed out (${now})`);
  await key("Enter");
  now = await js(`return t.outline().split("\\n").at(-1);`);
  check(now === "    [ ] ", `a new to-do starts unticked (${now})`);
  await key("Enter"); await key("Enter"); await key("Enter");

  // ---- Toggle: its chevron opens and folds; folding isn't an edit ------------------------------
  await js(`t.paste('<div class="notes-toggle" data-open="true"><span class="notes-toggle-mark"></span>'
    + '<div class="notes-toggle-body"><p>Why?</p><p>Because.</p></div></div>'); return true;`);
  now = await outline();
  check(now.endsWith("v Why? / Because."), `a toggle pasted from another note stays a toggle:
${now}`);
  await wait(900);
  await settle();
  const editedBefore = readPage().editedAt;
  const savesBefore = disk.saves;
  await wait(20);
  await click(await js(`return t.center(".notes-toggle-mark");`));
  now = await js(`return { open: t.q(".notes-toggle").dataset.open, inside: getComputedStyle(t.q(".notes-toggle-body > p:last-child")).display,
    expanded: t.q(".notes-toggle-mark").getAttribute("aria-expanded") };`);
  check(now.open === "false" && now.inside === "none" && now.expanded === "false", `the chevron folds the toggle away (${JSON.stringify(now)})`);
  await wait(900);
  await store.flush();
  const folded = readPage();
  check(disk.saves > savesBefore && JSON.stringify(folded.doc).includes('"open":false'), "a folded toggle is kept");
  check(folded.editedAt === editedBefore, "folding a toggle isn't an edit: the page's Edited time stays");
  await click(await js(`return t.center(".notes-toggle-mark");`));
  now = await js(`return t.q(".notes-toggle").dataset.open;`);
  check(now === "true", "clicking again opens it");

  // ---- Save, reload, and it is exactly the same ------------------------------------------------
  await js(`t.caretAtEnd(); return true;`);
  await askToSave(skoura.win);
  await settle();
  const typed = await js(`return t.doc();`);
  const saved = readPage();
  check(JSON.stringify(saved.doc) === JSON.stringify(typed), "what was typed is what is saved");
  skoura.win.destroy();
  store = serve(folder);
  skoura = await openSkoura(root, problems);
  ({ js } = skoura);
  const reloaded = await js(`return t.doc();`);
  check(JSON.stringify(reloaded) === JSON.stringify(typed), "after a restart the page is exactly as typed, three-level lists and Japanese included");
  now = await js(`return t.markers();`);
  check(now.includes("OL0:decimal OL1:lower-alpha OL2:lower-roman") && now.endsWith("UL0:disc UL1:circle UL2:square UL0:none UL1:none UL2:none"), `and draws the same (${now})`);

  const draggable = await js(`return [...document.querySelectorAll("#notesView *")].filter((node) => node.draggable || node.getAttribute("draggable") === "true").length;`);
  check(draggable === 0, "nothing in a page can be dragged");
  check(problems.length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  skoura.win.destroy();
  await store.flush();
  process.stdout.write(`Notes blocks e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
