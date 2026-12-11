"use strict";

// Making, changing and moving a page's blocks from the keyboard alone: real
// key presses sent through the browser's own input (the DevTools protocol)
// into Skoura's real page, saving to a real notes store in a throwaway
// profile.
//
// "/" makes every kind of block, filtered by typing and chosen with the
// arrows and Enter; Escape and a name that matches nothing leave the "/" as
// text; on a line with text the new block goes in below. Ctrl+/ opens the
// block menu: Turn into turns any block into any other (a list keeps its
// nesting), Move up and down, Duplicate and Delete. Alt+Shift+Up and Down
// move blocks and Ctrl+D copies one. One Undo takes back each change. The +
// button and a right click open the same menus, and nothing can be dragged.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-block-menu");
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown"];
const NOW = Date.now();
const PAGE = "blockmenu_______";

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
        else if (name === "callout") lines.push(pad + "! " + node.content.map(text).join(" / "));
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
    // Puts the caret just after the first place the words are.
    caretAfter(words) {
      const walker = document.createTreeWalker(this.editor(), NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const at = node.data.indexOf(words);
        if (at < 0) continue;
        this.editor().focus();
        getSelection().collapse(node, at + words.length);
        return true;
      }
      return false;
    },
    slash() {
      const menu = document.querySelector(".notes-slash");
      if (!menu || menu.hidden) return null;
      return {
        names: [...menu.querySelectorAll("[role=option] strong")].map((name) => name.textContent),
        active: menu.querySelector("[role=option][aria-selected=true] strong")?.textContent ?? null
      };
    },
    menu() {
      const menu = document.querySelector(".notes-menu");
      if (!menu) return null;
      const items = [...menu.querySelectorAll("button")];
      return {
        label: menu.getAttribute("aria-label"),
        items: items.map((item) => item.querySelector(".notes-menu-name").textContent + (item.getAttribute("aria-disabled") === "true" ? " (off)" : "") + (item.getAttribute("aria-checked") === "true" ? " (ticked)" : "")),
        focused: document.activeElement?.closest(".notes-menu") ? document.activeElement.querySelector(".notes-menu-name")?.textContent : null
      };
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
  nb = model.addPage(nb, { id: PAGE, title: "Block menu", now: NOW - 3600 * 1000 }).notebook;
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
  const CODES = {
    Enter: 13, Tab: 9, Backspace: 8, Escape: 27, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40,
    " ": 32, "-": 189, ".": 190, "/": 191, "#": 51, "*": 56
  };
  const CODE_NAMES = { "/": "Slash", "-": "Minus", ".": "Period", " ": "Space" };
  const MODS = { alt: 1, ctrl: 2, shift: 8 };
  // One key press. A printable key types its text; modifiers: "ctrl+shift".
  async function key(name, mods = "") {
    const modifiers = mods.split("+").filter(Boolean).reduce((sum, mod) => sum + MODS[mod], 0);
    const letter = name.length === 1 && /[a-z]/i.test(name);
    const keyCode = CODES[name] ?? (letter || /[0-9]/.test(name) ? name.toUpperCase().charCodeAt(0) : 0);
    const code = letter ? `Key${name.toUpperCase()}` : CODE_NAMES[name] ?? name;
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
  async function click({ x, y }, button = "left") {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button, clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button, clickCount: 1 });
    await frame();
  }
  async function hover({ x, y }) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await frame();
  }
  return { win, js, key, type, click, hover };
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
  let { js, key, type, click, hover } = skoura;
  const outline = () => js(`return t.outline();`);
  const slash = () => js(`return t.slash();`);
  const menu = () => js(`return t.menu();`);
  const caretAfter = async (words) => {
    assert.ok(await js(`return t.caretAfter(${JSON.stringify(words)});`), `"${words}" is on the page`);
    await js(`await new Promise((r) => setTimeout(r, 60)); return true;`);
  };
  // One block made from the "/" menu on an empty line: "/", a filter, Enter.
  const make = async (filter) => {
    await key("/");
    if (filter) await type(filter);
    await key("Enter");
  };

  await js(`t.editor().focus(); return true;`);

  // ---- The "/" menu ------------------------------------------------------------------
  await key("/");
  let now = await slash();
  check(now && now.names.join("|") === "Text|Heading|Sub-heading|Bulleted list|Numbered list|To-do|Callout|Toggle|Quote|Divider|Page|Picture|Link a lesson|Lesson card|Word card|Kanji card|Furigana" && now.active === "Text",
    `"/" opens the menu of every block, Text first (${JSON.stringify(now)})`);
  now = await js(`const menu = document.querySelector(".notes-slash"); const box = menu.getBoundingClientRect(); const caret = getSelection().getRangeAt(0).getBoundingClientRect();
    return { label: [...menu.querySelectorAll(".notes-slash-label")].map((label) => label.textContent).join("|"), foot: menu.querySelector(".notes-slash-foot").textContent,
      below: Math.round(box.top - caret.bottom), above: Math.round(caret.top - box.bottom), top: Math.round(box.top), room: innerHeight - caret.bottom >= box.height + 14, roomAbove: caret.top >= box.height + 14, expanded: t.editor().getAttribute("aria-expanded"), controls: t.editor().getAttribute("aria-controls") === menu.id,
      focusStays: document.activeElement === t.editor() };`);
  // Just under the caret; just over it when the window has no room below;
  // at the window's top when it has room on neither side (a smaller screen
  // shrinks the test's window).
  const placed = now.room ? now.below >= 0 && now.below < 30 : now.roomAbove ? now.above >= 0 && now.above < 30 : now.top === 8;
  check(now.label === "Basic blocks|Skoura" && now.foot === "Type to filter · Esc to close" && placed && now.expanded === "true" && now.controls && now.focusStays,
    `it opens just under the caret (over it, or at the top, without room), in groups, says how to use it, and the caret stays in the page (${JSON.stringify(now)})`);
  await key("ArrowDown");
  await key("ArrowDown");
  now = await slash();
  check(now.active === "Sub-heading", `Down moves through it (${now.active})`);
  for (let i = 0; i < 3; i += 1) await key("ArrowUp");
  now = await slash();
  check(now.active === "Furigana", `Up from the top goes round to the end (${now.active})`);
  await key("Escape");
  now = { menu: await slash(), outline: await outline() };
  check(now.menu === null && now.outline === "/", `Escape closes it and the "/" stays as text (${JSON.stringify(now)})`);
  await key("Backspace");
  await type("/zz");
  now = { menu: await slash(), outline: await outline() };
  check(now.menu === null && now.outline === "/zz", `a name that matches nothing closes it, leaving what was typed (${JSON.stringify(now)})`);
  for (let i = 0; i < 3; i += 1) await key("Backspace");
  await type("/lis");
  now = await slash();
  check(now.names.join("|") === "Bulleted list|Numbered list" && now.active === "Bulleted list", `typing filters it (${now.names})`);
  await type("t");
  await key("Escape");
  for (let i = 0; i < 5; i += 1) await key("Backspace");
  now = await outline();
  check(now === "", `and the page is empty again (${JSON.stringify(now)})`);

  // ---- Every block, made from the keyboard ------------------------------------------------
  await make("hea");
  await type("Verbs");
  await key("Enter");
  await make("sub");
  await type("Groups");
  await key("Enter");
  await make("bul");
  await type("eat");
  await key("Enter");
  await type("drink");
  await key("Enter");
  await key("Tab");
  await type("sip");
  await key("Enter");
  await key("Enter");
  await key("Enter");
  await make("num");
  await type("first");
  await key("Enter");
  await key("Enter");
  await make("to-do");
  await type("homework");
  await key("Enter");
  await key("Enter");
  await make("call");
  await type("Remember");
  await key("Enter");
  await key("Enter");
  await make("tog");
  await type("Details");
  await key("Enter");
  await type("hidden");
  await key("Enter");
  await key("Enter");
  await make("quo");
  await type("Words");
  await key("Enter");
  await key("Enter");
  await make("div");
  await make("te");
  await type("End");
  now = await outline();
  const made = "# Verbs\n## Groups\n- eat\n- drink\n  - sip\n1. first\n[ ] homework\n! Remember\nv Details / hidden\n> Words\n---\nEnd";
  check(now === made, `"/" made every kind of block, from the keyboard alone:\n${now}`);
  now = await js(`return [...t.editor().children].map((node) => node.tagName + (node.className ? "." + node.className.split(" ")[0] : "")).join(",");`);
  check(now === "H2,H3,UL,OL,UL.notes-todos,ASIDE.notes-callout,DIV.notes-toggle,BLOCKQUOTE,HR,P", `each is drawn as its block (${now})`);

  // A "/" on a line with text puts the new block below it.
  await wait(700);
  await type(" /quo");
  await key("Enter");
  await type("below");
  now = await outline();
  check(now === `${made.slice(0, -3)}End \n> below`, `on a line with text, the block goes in below it:\n${now}`);
  let undos = 0;
  while ((await outline()) !== made && undos < 8) {
    await key("z", "ctrl");
    undos += 1;
  }
  check((await outline()) === made, `Undo takes it all back (${undos} presses)`);

  // The hint on an empty line, while the caret is on it.
  await key("Enter");
  now = await js(`const hint = t.editor().querySelector(".notes-empty-hint"); return hint ? hint.dataset.hint : null;`);
  check(now === "Type / for blocks, @ to link a lesson", `an empty line says what "/" and "@" do (${now})`);
  await key("Backspace");

  // ---- The block menu: Turn into, from the keyboard ------------------------------------
  await caretAfter("eat");
  await key("/", "ctrl");
  now = await menu();
  check(now && now.label === "Block" && now.items.join("|") === "Turn into|Move up (off)|Move down|Duplicate|Delete" && now.focused === "Turn into",
    `Ctrl+/ opens the block menu, Move up off for a list's first item (${JSON.stringify(now)})`);
  now = await js(`return [...t.editor().querySelectorAll(".is-picked")].map((node) => node.tagName + ":" + node.textContent).join();`);
  check(now === "LI:eat", `the block it is for is outlined (${now})`);
  await key("Enter");
  now = await menu();
  check(now && now.label === "Turn into" && now.items.join("|") === "Text|Heading|Sub-heading|Bulleted list (ticked)|Numbered list|To-do|Callout|Toggle|Quote",
    `Enter on Turn into lists what it can become, the list ticked (${JSON.stringify(now)})`);
  await key("ArrowDown");
  await key("ArrowDown");
  await key("ArrowDown");
  await key("ArrowDown");
  await key("Enter");
  now = await outline();
  check(now.includes("\n1. eat\n1. drink\n  - sip\n1. first"), `a bulleted list turns numbered and keeps its nesting:\n${now}`);
  now = await js(`return { menu: !!document.querySelector(".notes-menu"), picked: !!t.editor().querySelector(".is-picked"), focus: document.activeElement === t.editor() };`);
  check(!now.menu && !now.picked && now.focus, `the menu closes and the caret is back in the page (${JSON.stringify(now)})`);
  await key("z", "ctrl");
  now = await outline();
  check(now === made, `one Undo turns it back:\n${now}`);

  // Every block turns into every other, with the keyboard.
  const turns = ["Text", "Heading", "Sub-heading", "Bulleted list", "Numbered list", "To-do", "Callout", "Toggle", "Quote"];
  const shown = { Text: "Remember", Heading: "# Remember", "Sub-heading": "## Remember", "Bulleted list": "- Remember", "Numbered list": "1. Remember", "To-do": "[ ] Remember", Callout: "! Remember", Toggle: "v Remember", Quote: "> Remember" };
  let at = "Callout";
  for (const goal of [...turns.filter((name) => name !== "Callout"), "Callout"]) {
    await caretAfter("Remember");
    await key("/", "ctrl");
    await key("Enter");
    const list = (await menu()).items;
    const from = list.findIndex((item) => item.endsWith("(ticked)"));
    check(list[from] === `${at} (ticked)`, `Turn into ticks what it is now: ${at} (${list})`);
    for (let i = 0; i < turns.indexOf(goal); i += 1) await key("ArrowDown");
    await key("Enter");
    now = await outline();
    check(now.split("\n")[7] === shown[goal], `${at} turns into ${goal}:\n${now}`);
    at = goal;
  }
  now = await outline();
  check(now === made, `and after going through them all it is a callout again, the page as it was:\n${now}`);

  // ---- Moving, copying and deleting ------------------------------------------------------
  await caretAfter("Remember");
  await key("ArrowUp", "alt+shift");
  await key("ArrowUp", "alt+shift");
  now = await outline();
  check(now.split("\n").slice(4, 9).join("|") === "  - sip|! Remember|1. first|[ ] homework|v Details / hidden", `Alt+Shift+Up moves the callout up past two blocks:\n${now}`);
  now = await js(`return getSelection().anchorNode.parentElement.closest("aside") !== null;`);
  check(now, "and the caret goes with it");
  await key("ArrowDown", "alt+shift");
  await key("ArrowDown", "alt+shift");
  now = await outline();
  check(now === made, `Alt+Shift+Down moves it back:\n${now}`);
  await caretAfter("drink");
  await key("ArrowUp", "alt+shift");
  now = await outline();
  check(now.includes("\n- drink\n  - sip\n- eat\n"), `in a list, an item moves with what is under it:\n${now}`);
  await key("ArrowUp", "alt+shift");
  now = await outline();
  check(now.includes("\n- drink\n  - sip\n- eat\n"), `and stops at the top of its list:\n${now}`);
  await key("ArrowDown", "alt+shift");
  await caretAfter("Verbs");
  await key("ArrowUp", "alt+shift");
  check((await outline()) === made, "the first block can't go higher");

  // The block menu's Move down, Duplicate and Delete.
  await caretAfter("Words");
  await key("/", "ctrl");
  await key("ArrowDown");
  await key("ArrowDown");
  now = await menu();
  check(now.focused === "Move down", `the arrows go down the block menu (${now.focused})`);
  await key("Enter");
  now = await outline();
  check(now.endsWith("v Details / hidden\n---\n> Words\nEnd"), `Move down moves the quote below the divider:\n${now}`);
  await key("ArrowUp", "alt+shift");
  await key("d", "ctrl");
  now = await outline();
  check(now.endsWith("> Words\n> Words\n---\nEnd"), `Ctrl+D copies it:\n${now}`);
  await type("!");
  now = await outline();
  check(now.endsWith("> Words\n> Words!\n---\nEnd"), `and the caret is in the copy:\n${now}`);
  await key("/", "ctrl");
  await key("End");
  now = await menu();
  check(now.focused === "Delete" && now.items.join("|") === "Turn into|Move up|Move down|Duplicate|Delete", `End goes to Delete (${JSON.stringify(now)})`);
  await key("Enter");
  now = await outline();
  check(now === made, `Delete takes the copy away:\n${now}`);
  await caretAfter("Groups");
  await key("ArrowDown");
  await key("/", "ctrl");
  await key("ArrowDown");
  await key("ArrowDown");
  await key("ArrowDown");
  await key("Enter");
  now = await outline();
  check(now.includes("## Groups\n- eat\n- eat\n- drink"), `Duplicate in the block menu copies a list item:\n${now}`);
  await key("/", "ctrl");
  await key("End");
  await key("Enter");
  check((await outline()) === made, "and Delete takes it away");

  // A divider: Turn into is off, moving works.
  await caretAfter("Words");
  await key("ArrowDown");
  now = await js(`return t.editor().querySelector("hr.ProseMirror-selectednode") !== null;`);
  check(now, "Down from the quote chooses the divider");
  await key("/", "ctrl");
  now = await menu();
  check(now.items.join("|") === "Turn into (off)|Move up|Move down|Duplicate|Delete", `a divider can't be turned into text, but can move (${now.items})`);
  await key("Escape");
  now = await js(`return { menu: !!document.querySelector(".notes-menu"), focus: document.activeElement === t.editor() };`);
  check(!now.menu && now.focus, `Escape closes the block menu and goes back to the page (${JSON.stringify(now)})`);
  await key("ArrowUp", "alt+shift");
  now = await outline();
  check(now.endsWith("v Details / hidden\n---\n> Words\nEnd"), `Alt+Shift+Up moves the divider:\n${now}`);
  await key("z", "ctrl");
  check((await outline()) === made, "and Undo puts it back");

  // ---- The + button and a right click ----------------------------------------------------------
  await caretAfter("first");
  now = await js(`const plus = document.querySelector(".notes-plus"); const line = getSelection().getRangeAt(0).getBoundingClientRect(); const box = plus.getBoundingClientRect();
    return { shown: !plus.hidden, label: plus.getAttribute("aria-label"), level: Math.abs((box.top + box.height / 2) - (line.top + line.height / 2)) < 8, left: box.right < t.editor().getBoundingClientRect().left };`);
  check(now.shown && now.label === "Add a block" && now.level && now.left, `the + button sits left of the caret's line (${JSON.stringify(now)})`);
  const homework = await js(`const node = [...t.editor().querySelectorAll("li")].find((li) => li.textContent === "homework"); const box = node.getBoundingClientRect(); return { x: Math.round(box.left + 30), y: Math.round(box.top + box.height / 2) };`);
  await hover(homework);
  now = await js(`const plus = document.querySelector(".notes-plus").getBoundingClientRect(); return Math.round(plus.top + plus.height / 2);`);
  check(Math.abs(now - homework.y) < 10, `and moves to the line the pointer is on (${now} vs ${homework.y})`);
  const plusAt = await js(`const box = document.querySelector(".notes-plus").getBoundingClientRect(); return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) };`);
  await click(plusAt);
  now = { menu: await slash(), outline: await outline() };
  check(now.menu && now.menu.active === "Text" && now.outline.includes("[ ] homework\n[ ] /\n"), `clicking it opens the "/" menu on a new line under that line (${JSON.stringify(now)})`);
  await key("Escape");
  now = await outline();
  check(now.includes("[ ] homework\n[ ] \n"), `Escape takes the "/" away again:\n${now}`);
  await key("/", "ctrl");
  await key("End");
  await key("Enter");
  now = await outline();
  check(now === made, `and the block menu's Delete takes the empty item away:
${now}`);
  const words = await js(`const box = t.editor().querySelector("blockquote").getBoundingClientRect(); return { x: Math.round(box.left + 20), y: Math.round(box.top + box.height / 2) };`);
  await click(words, "right");
  now = await menu();
  check(now && now.label === "Block" && now.focused === "Turn into", `a right click opens the block menu (${JSON.stringify(now)})`);
  now = await js(`return [...t.editor().querySelectorAll(".is-picked")].map((node) => node.tagName).join();`);
  check(now === "BLOCKQUOTE", `for the block under the pointer (${now})`);
  await key("Escape");

  // ---- Saved, and the same after a restart --------------------------------------------------
  await js(`t.caretAtEnd(); return true;`);
  await askToSave(skoura.win);
  await settle();
  const typed = await js(`return t.doc();`);
  check(JSON.stringify(readPage().doc) === JSON.stringify(typed), "what was made is what is saved");
  skoura.win.destroy();
  store = serve(folder);
  skoura = await openSkoura(root, problems);
  ({ js } = skoura);
  check((await js(`return t.outline();`)) === made, "after a restart the page is the same");
  const draggable = await js(`return [...document.querySelectorAll("#notesView *, .notes-slash *, .notes-plus")].filter((node) => node.draggable || node.getAttribute("draggable") === "true").length;`);
  check(draggable === 0, "nothing can be dragged, the + button and menus included");
  check(problems.length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  skoura.win.destroy();
  await store.flush();
  process.stdout.write(`Notes block menu e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
