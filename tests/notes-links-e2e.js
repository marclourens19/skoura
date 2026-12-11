"use strict";

// Links from a Notes page into Skoura, in Skoura's real window with a real
// notes store in a throwaway profile.
//
// "@" opens Skoura's links and finds them by English, kana, kanji and
// romaji; Enter puts in a chip. The "/" menu's Skoura choices make a link
// or a lesson, word or kanji card. Every kind of link opens its place: a
// lesson, a unit, a unit's test, a kana row, a kanji, a word, a book and the
// Exam. A lesson renamed since shows its new name and still opens; one
// Skoura no longer has shows the name it kept, struck through, and opens
// nothing.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-links");
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown"];
const NOW = Date.now();
const PAGE = "links___________";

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
    // Where to click: scrolled into view first when it is off screen (a
    // smaller screen shrinks the test's window).
    center(selector, index = 0) {
      const target = this.editor().querySelectorAll(selector)[index];
      target.scrollIntoView({ block: "nearest" });
      const box = target.getBoundingClientRect();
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
    // The paragraph-level shape of the page, with marks and furigana, for
    // comparing with a fixture's expected result.
    shape() {
      const walk = (node) => {
        const out = { type: node.type };
        if (node.attrs && Object.keys(node.attrs).length) out.attrs = node.attrs;
        if (node.marks) out.marks = node.marks.map((mark) => mark.type + (mark.attrs?.href ? ":" + mark.attrs.href : ""));
        if (node.text !== undefined) out.text = node.text;
        if (node.content) out.content = node.content.map(walk);
        return out;
      };
      return this.doc().content.map(walk);
    },
    styleOf(selector, words, property) {
      const node = [...this.editor().querySelectorAll(selector)].find((each) => each.textContent.includes(words));
      return node ? getComputedStyle(node)[property] : null;
    },
    selectWords(words) {
      const walker = document.createTreeWalker(this.editor(), NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const at = node.data.indexOf(words);
        if (at < 0) continue;
        this.editor().focus();
        getSelection().setBaseAndExtent(node, at, node, at + words.length);
        return true;
      }
      return false;
    },
    furigana() {
      const box = document.querySelector(".notes-furigana");
      if (!box) return null;
      const [base, reading] = box.querySelectorAll("input");
      return {
        label: box.getAttribute("aria-label"), base: base.value, reading: reading.value,
        focused: document.activeElement === base ? "Kanji" : document.activeElement === reading ? "Reading" : document.activeElement?.textContent || null,
        remove: !box.querySelector(".settings-button").hidden
      };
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
    // A key pressed in the page itself.
    press(key) {
      this.editor().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    },
    chips() {
      return [...this.editor().querySelectorAll(".notes-skoura-link")].map((chip) => chip.textContent + (chip.classList.contains("is-broken") ? " (gone)" : ""));
    },
    shown() {
      return [...document.querySelectorAll("main .view-panel, .view-panel")].filter((panel) => !panel.hidden).map((panel) => panel.id).join(",");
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
// Every request for something on the web while a window is open.
const webRequests = [];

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

// A page with a link of every kind, one whose lesson has been renamed since,
// one to a lesson Skoura no longer has, and a card of each kind.
const L = (type, id, label) => ({ type: "skoura_link", attrs: { ref: { type, id, label } } });
const P = (...parts) => ({ type: "paragraph", content: parts.map((part) => (typeof part === "string" ? { type: "text", text: part } : part)) });
const C = (kind, type, id, label) => ({ type: kind, attrs: { ref: { type, id, label } } });
const LINKS = [
  ["grammar-lesson", "wa-topic", "An old name for it"],
  ["grammar-unit", "first-sentences", "Unit 1"],
  ["grammar-test", "first-sentences", "Unit 1 test"],
  ["kana-row", "hiragana:basic-k", "Hiragana か row"],
  ["kanji", "食", "食"],
  ["word", "taberu", "食べる"],
  ["book", "300001", "ねこの いちにち"],
  ["exam", "n5", "Exam"],
  ["grammar-lesson", "gone-lesson", "Lesson 99 · A removed lesson"],
  // Not open yet in a new profile, nor is its unit.
  ["grammar-lesson", "te-linking", "Lesson 45"]
];
const DOC = {
  type: "doc",
  content: [
    ...LINKS.map(([type, id, label]) => P("Go to ", L(type, id, label), ".")),
    C("lesson_card", "grammar-lesson", "te-linking", "Lesson 45"),
    C("word_card", "word", "taberu", "食べる"),
    C("kanji_card", "kanji", "食", "食"),
    C("lesson_card", "grammar-lesson", "gone-lesson", "Lesson 99"),
    P()
  ]
};

async function seed(folder) {
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: PAGE, title: "Links", now: NOW - 3600 * 1000 }).notebook;
  const store = createNotesStore({ directory: folder });
  await store.savePage({ ...nb.pages[PAGE], doc: DOC });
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
  win.webContents.session.webRequest.onBeforeRequest({ urls: ["http://*/*", "https://*/*", "ftp://*/*"] }, (details, answer) => {
    webRequests.push(details.url);
    answer({ cancel: true });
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
    // One book on the shelf, with a 1×1 picture for its pages.
    const picture = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
    window.desktop = {
      ...(window.desktop || {}), notes: window.notesTestStore,
      listReadingBooks: async () => [{ id: 300001, title: "ねこの いちにち", titleRuby: [["ねこの いちにち"]], level: "S", pages: 2, cover: picture }],
      loadReadingPage: async () => picture
    };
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
  async function hover({ x, y }) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await frame();
  }
  return { win, js, key, type, typeWide, compose, click, hover };
}

async function run() {
  const root = path.resolve(__dirname, "..");
  const folder = path.join(app.getPath("userData"), "notes");
  await seed(folder);
  const store = serve(folder);
  const problems = [];
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const readPage = () => JSON.parse(fs.readFileSync(path.join(folder, "pages", `${PAGE}.json`), "utf8"));
  const skoura = await openSkoura(root, problems);
  const { js, key, type, typeWide, click } = skoura;
  const catalogueIn = () => js(`await t.until(() => t.chips().some((chip) => chip.endsWith("(gone)")), "Skoura's links", 20000); return true;`);
  const backToNotes = async () => {
    await js(`document.querySelector("#notesNav").click(); await t.until(() => t.editor() && !document.querySelector("#notesView").hidden, "Notes again"); return true;`);
    await catalogueIn();
  };
  let now;

  // ---- What the page shows ----------------------------------------------------------------
  await catalogueIn();
  const chips = await js(`return t.chips();`);
  check(chips[0] === "Lesson 1 · The Topic Particle は", `a renamed lesson shows the name Skoura has for it now (${chips[0]})`);
  check(chips[1] === "Unit 1 · First sentences" && chips[2] === "Unit 1 test", `a unit and its test (${chips.slice(1, 3)})`);
  check(chips.slice(3, 8).join("|") === "Hiragana か row|食|食べる|ねこの いちにち|Exam", `a kana row, a kanji, a word, a book and the Exam (${chips.slice(3, 8)})`);
  check(chips[8] === "Lesson 99 · A removed lesson (gone)", `a lesson Skoura no longer has keeps its name, as gone (${chips[8]})`);
  now = await js(`const chip = t.editor().querySelectorAll(".notes-skoura-link")[8]; const style = getComputedStyle(chip);
    return { title: chip.title, line: style.textDecorationLine, disabled: chip.getAttribute("aria-disabled"), icons: [...t.editor().querySelectorAll(".notes-skoura-link img")].map((img) => img.getAttribute("src").split("/").pop()).join(","),
      drag: [...t.editor().querySelectorAll(".notes-skoura-link, .notes-card, .notes-skoura-link img, .notes-card img")].every((node) => node.draggable === false) };`);
  check(now.title === "This lesson isn't in Skoura any more" && now.line === "line-through" && now.disabled === "true", `drawn struck through, saying why (${JSON.stringify(now)})`);
  check(now.icons === "grammar.png,grammar.png,grammar.png,kana-blitz.png,kanji.png,vocab.png,reading.png,exam.png,grammar.png,grammar.png", `each chip has its section's icon (${now.icons})`);
  check(now.drag, "no chip, card or icon can be dragged");
  now = await js(`return [...t.editor().querySelectorAll(".notes-card")].map((card) => ({ card: card.dataset.card, colour: card.dataset.colour || "", gone: card.classList.contains("is-broken"),
    title: card.querySelector(".grammar-lesson-hero-title, .grammar-library-point-pattern, .notes-card-quiet")?.textContent || "",
    more: card.querySelector(".grammar-library-point-meaning, .notes-card-open")?.textContent || "", picture: card.querySelectorAll("img:not(.notes-link-icon)").length }));`);
  check(now[0].card === "lesson_card" && now[0].title === "Linking Actions with て" && now[0].colour && now[0].more === "Open lesson→", `a lesson card is the lesson's own hero, in its colour (${JSON.stringify(now[0])})`);
  check(now[1].card === "word_card" && now[1].title.startsWith("食べる") && now[1].more === "to eat", `a word card has the word, its furigana and meaning (${JSON.stringify(now[1])})`);
  check(now[2].card === "kanji_card" && now[2].title === "食" && now[2].more.includes("eat"), `a kanji card has the kanji and its meaning (${JSON.stringify(now[2])})`);
  check(now[3].gone && now[3].title === "Lesson 99" && now.every((card) => card.picture === 0), `a card for a removed lesson is drawn as gone, and no card has a picture (${JSON.stringify(now[3])})`);

  // ---- Every kind of link opens its place --------------------------------------------------
  const PLACES = [
    [0, "grammarView", `document.querySelector("#grammarLessonTitle")?.textContent.includes("The Topic Particle")`, "the lesson"],
    [1, "grammarView", `document.querySelector("#grammarUnitTitle")?.textContent.includes("First sentences")`, "the unit's page"],
    [2, "grammarView", `(() => { const card = document.getElementById("grammarUnitTestTitle-first-sentences")?.getBoundingClientRect(); return card && card.top >= 0 && card.bottom <= innerHeight && document.querySelector("#grammarUnitTitle")?.textContent.includes("First sentences"); })()`, "the unit's page, at its test"],
    [3, "kanaView", `!document.querySelector("#kanaSetupPage").hidden && document.activeElement?.dataset.keys === "hiragana:か,hiragana:き,hiragana:く,hiragana:け,hiragana:こ"`, "Kana's setup, at the か row"],
    [4, "kanjiView", `document.querySelector("#kanjiItemDialogGlyph")?.textContent === "食" && document.querySelector("#kanjiItemDialogGlyph").closest("dialog").open`, "the kanji's entry"],
    [5, "vocabView", `!document.querySelector("#vocabDictionaryPage").hidden && (document.querySelector('#vocabDictionaryPage [data-word-id="taberu"]') || document.querySelector("#vocabDictionaryPage").textContent.includes("isn't in your dictionary yet"))`, "the word in the Dictionary"],
    [6, "readingView", `document.querySelector("#readingBookTitle")?.textContent.includes("ねこの いちにち") && !document.querySelector("#readingBook").hidden`, "the book"],
    [7, "examView", `true`, "the Exam"],
    [9, "grammarView", `(() => { const card = document.getElementById("grammarUnitCardTitle-te-form")?.getBoundingClientRect(); return card && card.top >= 0 && card.bottom <= innerHeight && document.getElementById("grammarUnitCardTitle-te-form").closest("article").matches(".is-locked"); })()`, "Grammar's home at its locked unit, for a locked lesson"]
  ];
  for (const [index, view, test, what] of PLACES) {
    const at = await js(`return t.center(".notes-skoura-link", ${index});`);
    await click(at);
    await js(`await t.until(() => !document.querySelector("#${view}").hidden && (${test}), "${what}", 10000); return true;`);
    check(true, `a ${chips[index]} link opens ${what}`);
    if (index === 4) await js(`document.querySelector("#kanjiItemDialogGlyph").closest("dialog").close(); return true;`);
    await backToNotes();
  }
  await click(await js(`return t.center(".notes-skoura-link", 8);`));
  await js(`await new Promise((r) => setTimeout(r, 400)); return true;`);
  check((await js(`return !document.querySelector("#notesView").hidden;`)), "a link to a removed lesson opens nothing");
  await click(await js(`return t.center(".notes-card", 0);`));
  await js(`await t.until(() => !document.querySelector("#grammarView").hidden && (() => { const card = document.getElementById("grammarUnitCardTitle-te-form")?.getBoundingClientRect(); return card && card.top >= 0 && card.bottom <= innerHeight && document.getElementById("grammarUnitCardTitle-te-form").closest("article").matches(".is-locked"); })(), "Grammar from the card", 10000); return true;`);
  check(true, "a lesson card opens its place in Grammar");
  await backToNotes();
  // Enter on a chosen card opens it too. Up from the last line chooses the
  // card above it, then the one above that.
  await js(`t.caretAtEnd(); return true;`);
  await key("ArrowUp");
  await key("ArrowUp");
  now = await js(`return document.querySelector("#notesView .notes-card.ProseMirror-selectednode")?.dataset.card ?? null;`);
  check(now === "kanji_card", `a card can be chosen from the keyboard (${now})`);
  // Chosen, it still can't be dragged, nor anything in it.
  now = await js(`const card = document.querySelector("#notesView .notes-card.ProseMirror-selectednode");
    return [card, card.querySelector(".grammar-library-point-pattern"), card.querySelector("img")].map((part) => {
      const drag = new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() });
      part.dispatchEvent(drag);
      return drag.defaultPrevented;
    });`);
  check(now.every(Boolean), `a drag on a chosen card is cancelled (${now})`);
  // The key is sent from inside the page: this window is off screen and
  // unfocused, and the focus it is given for each key from outside moves
  // the page's selection off a chosen card first.
  await js(`t.press("Enter"); return true;`);
  await js(`await t.until(() => document.querySelector("#kanjiItemDialogGlyph")?.textContent === "食" && document.querySelector("#kanjiItemDialogGlyph").closest("dialog").open, "the kanji from Enter", 10000);
    document.querySelector("#kanjiItemDialogGlyph").closest("dialog").close(); return true;`);
  check(true, "Enter on a chosen card opens it");
  await backToNotes();
  // Backspace takes a chosen card out, and Undo puts it back.
  const cards = () => js(`return [...t.editor().querySelectorAll(".notes-card")].map((card) => card.dataset.card).join(",");`);
  await js(`t.caretAtEnd(); return true;`);
  await key("ArrowUp");
  await key("ArrowUp");
  await js(`t.press("Backspace"); return true;`);
  check((await cards()) === "lesson_card,word_card,lesson_card", `Backspace takes out the chosen card (${await cards()})`);
  await key("z", "ctrl");
  check((await cards()) === "lesson_card,word_card,kanji_card,lesson_card", `and Undo puts it back (${await cards()})`);

  // ---- The "@" menu -----------------------------------------------------------------------
  const menu = () => js(`return t.slash() && { ...t.slash(), label: document.querySelector(".notes-slash").getAttribute("aria-label"),
    groups: [...document.querySelectorAll(".notes-slash-label")].map((label) => label.textContent).join("|"), foot: document.querySelector(".notes-slash-foot").textContent };`);
  const lastLine = () => js(`const last = t.doc().content.at(-1); return (last.content || []).map((part) => part.text ?? (part.attrs?.ref ? "[" + part.attrs.ref.type + ":" + part.attrs.ref.id + "]" : "")).join("");`);
  // Down through the menu to a choice by its name.
  const pick = async (name) => {
    for (let i = 0; i < 40 && (await menu())?.active !== name; i += 1) await key("ArrowDown");
    check((await menu())?.active === name, `${name} can be reached in the menu`);
    await key("Enter");
  };
  await js(`t.caretAtEnd(); return true;`);
  await key("@");
  now = await menu();
  check(now && now.label === "Skoura links" && now.groups === "Lessons|Units and tests|Kana|Kanji|Words|Books|Exam" && now.foot === "Type to search Skoura · Esc to close",
    `"@" opens Skoura's links in groups, with nothing typed (${JSON.stringify(now)})`);
  await type("linking actions");
  now = await menu();
  check(/^Lesson \d+ · Linking Actions with て$/.test(now.active), `English finds a lesson (${now.active})`);
  await key("Enter");
  check((await menu()) === null && (await lastLine()) === "[grammar-lesson:te-linking] ", `Enter puts in its chip, and a space after it (${await lastLine()})`);
  await key("@");
  await typeWide("たべる");
  now = await menu();
  check(now.names.includes("食べる") && now.groups.includes("Words"), `kana finds a word (${JSON.stringify(now)})`);
  await pick("食べる");
  await key("@");
  await type("taberu");
  check((await menu()).names.includes("食べる"), "romaji finds it too");
  await key("Escape");
  check((await menu()) === null && (await lastLine()).endsWith("@taberu"), `Escape leaves what was typed (${await lastLine()})`);
  for (let i = 0; i < 7; i += 1) await key("Backspace");
  await key("@");
  await typeWide("食");
  now = await menu();
  check(now.groups.includes("Kanji") && now.names.includes("食"), `kanji finds the kanji (${JSON.stringify(now)})`);
  await js(`const option = [...document.querySelectorAll(".notes-slash [role=option]")].find((each) => each.querySelector("strong").textContent === "食" && each.querySelector("img").getAttribute("src").endsWith("kanji.png")); option.click(); return true;`);
  check((await lastLine()) === "[grammar-lesson:te-linking] [word:taberu] [kanji:食] ", `a click chooses too (${await lastLine()})`);
  await key("@");
  await type("zzqqxx");
  check((await menu()) === null && (await lastLine()).endsWith("@zzqqxx"), "a search that finds nothing closes the menu, leaving the text");
  for (let i = 0; i < 7; i += 1) await key("Backspace");

  // ---- Cards from the "/" menu --------------------------------------------------------------
  await key("Enter");
  await type("/word");
  check((await menu()).active === "Word card", "\"/\" has Word card");
  await key("Enter");
  now = await menu();
  check(now && now.groups === "Words", `it asks which word, from words only (${JSON.stringify(now)})`);
  await typeWide("たべる");
  await key("Enter");
  now = await js(`return t.doc().content.slice(-2).map((node) => node.type + (node.attrs?.ref ? ":" + node.attrs.ref.id : ""));`);
  check(now.join() === "word_card:taberu,paragraph", `a word card goes in, with a line after it for the caret (${now})`);
  await type("/lesson");
  check((await menu()).active === "Lesson card", "\"/\" has Lesson card");
  await key("Enter");
  await type("linking actions");
  await key("Enter");
  await type("/kanji c");
  check((await menu()).active === "Kanji card", "\"/\" has Kanji card");
  await key("Enter");
  check((await menu()).groups === "Kanji", "it asks which kanji, from kanji only");
  await typeWide("食");
  await key("Enter");
  await type("/link");
  check((await menu()).active === "Link a lesson", "\"/\" has Link a lesson");
  await key("Enter");
  check((await menu())?.label === "Skoura links", "which opens the \"@\" menu");
  await type("exam");
  await key("Enter");
  now = await js(`return t.doc().content.slice(-4).map((node) => node.type + (node.attrs?.ref ? ":" + node.attrs.ref.id : "") + (node.content ? ":" + node.content.map((part) => part.attrs?.ref?.id ?? part.text).join("") : ""));`);
  check(now.join() === "word_card:taberu,lesson_card:te-linking,kanji_card:食,paragraph:n5 ", `a lesson card, a kanji card and an Exam link (${now})`);

  // ---- Saved as they are ------------------------------------------------------------------------
  await js(`await new Promise((r) => setTimeout(r, 1500)); return true;`);
  await store.flush();
  const saved = readPage().doc;
  const refs = [];
  JSON.stringify(saved, (name, value) => { if (name === "ref") refs.push(`${value.type}:${value.id}:${value.label}`); return value; });
  check(refs.includes("grammar-lesson:wa-topic:An old name for it"), "a renamed lesson's link is kept as it was, so nothing is lost if it comes back");
  check(refs.includes("grammar-lesson:gone-lesson:Lesson 99 · A removed lesson") && refs.includes("kanji:食:食") && refs.includes("exam:n5:Exam"), "the page keeps every link with its name");

  check(problems.length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  skoura.win.destroy();
  await store.flush();
  process.stdout.write(`Notes links e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
