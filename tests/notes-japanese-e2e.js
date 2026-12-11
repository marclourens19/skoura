"use strict";

// Japanese in a Notes page, from the keyboard and a Japanese IME, into
// Skoura's real page saving to a real notes store in a throwaway profile.
//
// Furigana is added to selected kanji with Ctrl+Shift+F or "/" Furigana,
// changed and removed in the same box, and opens from a click on its
// reading. Japanese runs are drawn 1.1 times the English size and marked
// as Japanese; bold Japanese is Skoura's deep blue. Then a paste corpus
// (tests/fixtures/notes-paste: a news article, a Word document, a Skoura
// lesson and hostile HTML) is pasted and must become exactly what its
// .expected.json says, with nothing in it run or loaded.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { createNotesStore } = require("../src/main/notes-store");
const model = require("../src/shared/notes-model.js");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "notes-japanese");
app.on("window-all-closed", () => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CHANNELS = ["notes-load-notebook", "notes-save-notebook", "notes-load-page", "notes-save-page", "notes-delete-page", "notes-export-markdown"];
const NOW = Date.now();
const PAGE = "japanese________";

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

async function seed(folder) {
  let nb = model.createNotebook();
  nb = model.addPage(nb, { id: PAGE, title: "Japanese", now: NOW - 3600 * 1000 }).notebook;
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
  const fixtures = path.join(__dirname, "fixtures", "notes-paste");
  await seed(folder);
  let store = serve(folder);
  const problems = [];
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const readPage = () => JSON.parse(fs.readFileSync(path.join(folder, "pages", `${PAGE}.json`), "utf8"));
  const settle = async () => { await wait(300); await store.flush(); };
  let skoura = await openSkoura(root, problems);
  let { js, key, type, typeWide, compose, click } = skoura;
  const text = () => js(`return t.editor().textContent;`);
  const box = () => js(`return t.furigana();`);
  const rubies = () => js(`return [...t.editor().querySelectorAll("ruby")].map((ruby) => ruby.querySelector("span").textContent + "|" + ruby.querySelector("rt").textContent).join(" ");`);
  const select = async (words) => {
    assert.ok(await js(`return t.selectWords(${JSON.stringify(words)});`), `"${words}" is on the page`);
    await js(`await new Promise((r) => setTimeout(r, 60)); return true;`);
  };
  const FURIGANA = ["f", "ctrl+shift"];

  await js(`t.editor().focus(); return true;`);

  // ---- Japanese runs ------------------------------------------------------------------
  await type("I ate ");
  await compose(["た", "たべ", "食べ"], "食べた");
  await type(" today");
  let now = await text();
  check(now === "I ate 食べた today", `a Japanese IME types into the page (${now})`);
  now = await js(`return [...t.editor().querySelectorAll(".notes-ja")].map((run) => run.lang + ":" + run.textContent).join(" ");`);
  check(now === "ja:食べた", `the Japanese run is marked as Japanese (${now})`);
  now = await js(`return { ja: t.styleOf(".notes-ja", "食べた", "fontSize"), line: t.styleOf("p", "today", "fontSize") };`);
  check(now.ja === "17.6px" && now.line === "16px", `and drawn 1.1 times the English size (${JSON.stringify(now)})`);

  // ---- Furigana from the keyboard ----------------------------------------------------------
  await select("食");
  await key(...FURIGANA);
  now = await box();
  check(now && now.label === "Add furigana" && now.base === "食" && now.reading === "" && now.focused === "Reading" && !now.remove,
    `Ctrl+Shift+F on selected kanji opens the box with the kanji filled in, ready for the reading (${JSON.stringify(now)})`);
  await typeWide("た");
  await key("Enter");
  now = { box: await box(), rubies: await rubies(), text: await js(`return t.doc().content[0].content.map((n) => n.type === "ruby" ? "[" + n.content[0].text + "|" + n.attrs.rt + "]" : n.text).join("");`) };
  check(!now.box && now.rubies === "食|た" && now.text === "I ate [食|た]べた today", `Enter puts the reading over it (${JSON.stringify(now)})`);
  now = await js(`const ruby = t.editor().querySelector("ruby"); return { lang: ruby.lang, base: getComputedStyle(ruby).fontSize, reading: getComputedStyle(ruby.querySelector("rt")).fontSize, focus: document.activeElement === t.editor() };`);
  check(now.lang === "ja" && now.base === "17.6px" && now.reading === "8.8px" && now.focus, `as real furigana, sized as in lessons, and the caret is back in the page (${JSON.stringify(now)})`);

  await select("食");
  await key(...FURIGANA);
  now = await box();
  check(now && now.label === "Change furigana" && now.base === "食" && now.reading === "た" && now.remove, `in furigana, Ctrl+Shift+F opens it to change (${JSON.stringify(now)})`);
  await key("a", "ctrl");
  await typeWide("しょく");
  await key("Enter");
  check((await rubies()) === "食|しょく", "and the new reading is kept");
  await key(...FURIGANA);
  await key("Escape");
  now = { box: await box(), rubies: await rubies(), focus: await js(`return document.activeElement === t.editor();`) };
  check(!now.box && now.rubies === "食|しょく" && now.focus, `Escape closes the box and changes nothing (${JSON.stringify(now)})`);
  await select("食");
  await key(...FURIGANA);
  await key("Tab");
  now = await box();
  check(now.focused === "Remove", `Tab goes on to Remove (${now.focused})`);
  await key("Enter");
  now = { rubies: await rubies(), text: await text() };
  check(now.rubies === "" && now.text === "I ate 食べた today", `Remove takes the reading off and keeps the kanji (${JSON.stringify(now)})`);
  await key("z", "ctrl");
  now = { rubies: await rubies(), text: await text(), focus: await js(`return document.activeElement?.className;`) };
  check(now.rubies === "食|しょく", `Undo brings it back (${JSON.stringify(now)})`);
  await key("y", "ctrl");
  check((await rubies()) === "", "and Redo takes it off again");

  await select("today");
  await key(...FURIGANA);
  await key("Enter");
  now = await js(`const box = document.querySelector(".notes-furigana"); return box && box.querySelectorAll("input")[1].getAttribute("aria-invalid");`);
  check(now === "true", `with no reading there is nothing to add, and the box says so (${now})`);
  await key("Escape");

  // "/" Furigana on an empty line.
  await js(`t.caretAtEnd(); return true;`);
  await key("Enter");
  await type("/furi");
  now = await js(`const menu = document.querySelector(".notes-slash"); return { labels: [...menu.querySelectorAll(".notes-slash-label")].map((l) => l.textContent), names: t.slash().names };`);
  check(now.labels.join("|") === "Skoura" && now.names.join("|") === "Furigana", `"/" finds Furigana under Skoura (${JSON.stringify(now)})`);
  await key("Enter");
  now = await box();
  check(now && now.label === "Add furigana" && now.base === "" && now.focused === "Kanji", `and opens the box empty, at the kanji (${JSON.stringify(now)})`);
  await typeWide("漢字");
  await key("Tab");
  await typeWide("かんじ");
  await key("Enter");
  now = { rubies: await rubies(), last: await js(`return t.doc().content.at(-1).content.map((n) => n.type + ":" + (n.attrs?.rt || n.text)).join();`) };
  check(now.rubies === "漢字|かんじ" && now.last === "ruby:かんじ", `the furigana goes in where the "/" was (${JSON.stringify(now)})`);

  // Clicking a reading opens its box.
  const reading = await js(`const rt = [...t.editor().querySelectorAll("rt")].find((r) => r.textContent === "かんじ"); const b = rt.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) };`);
  await click(reading);
  now = await box();
  check(now && now.label === "Change furigana" && now.base === "漢字" && now.reading === "かんじ", `clicking a reading opens its box (${JSON.stringify(now)})`);
  await key("Escape");

  // ---- Bold Japanese is Skoura's deep blue ---------------------------------------------------
  await select("べた");
  await key("b", "ctrl");
  await select("today");
  await key("b", "ctrl");
  now = await js(`const probe = document.createElement("span"); probe.style.color = "var(--study-primary-strong)"; t.editor().append(probe); const blue = getComputedStyle(probe).color; probe.remove();
    const ja = [...t.editor().querySelectorAll("strong .notes-ja, .notes-ja strong")].find((n) => n.textContent.includes("べた"));
    const en = [...t.editor().querySelectorAll("strong")].find((n) => n.textContent === "today");
    return { blue, ja: ja && getComputedStyle(ja).color, en: getComputedStyle(en).color, text: getComputedStyle(t.editor()).color };`);
  check(now.ja === now.blue && now.en === now.text && now.blue !== now.text, `bold Japanese is the deep blue, bold English stays the text colour (${JSON.stringify(now)})`);

  // ---- Saved, and the same after a restart --------------------------------------------------
  await askToSave(skoura.win);
  await settle();
  const typed = await js(`return t.doc();`);
  check(JSON.stringify(readPage().doc) === JSON.stringify(typed), "the furigana is saved with the page");
  skoura.win.destroy();
  store = serve(folder);
  skoura = await openSkoura(root, problems);
  ({ js, key, type, typeWide, compose, click } = skoura);
  check(JSON.stringify(await js(`return t.doc();`)) === JSON.stringify(typed), "and is the same after a restart");
  check((await rubies()) === "漢字|かんじ", "drawn as furigana again");

  // ---- The paste corpus ------------------------------------------------------------------------
  const names = fs.readdirSync(fixtures).filter((name) => name.endsWith(".html")).sort();
  check(names.join() === "hostile.html,news-article.html,skoura-lesson.html,word-document.html", `the corpus has its four kinds (${names})`);
  for (const name of names) {
    await js(`t.editor().focus(); return true;`);
    await key("a", "ctrl");
    await key("Backspace");
    check((await text()) === "", `the page is empty before ${name}`);
    webRequests.length = 0;
    const html = fs.readFileSync(path.join(fixtures, name), "utf8");
    await js(`t.paste(${JSON.stringify(html)}); await new Promise((r) => setTimeout(r, 400)); return true;`);
    const shape = await js(`return t.shape();`);
    const expectedFile = path.join(fixtures, name.replace(/\.html$/, ".expected.json"));
    if (process.env.NOTES_PASTE_WRITE === "1") fs.writeFileSync(expectedFile, `${JSON.stringify(shape, null, 2)}\n`);
    const expected = JSON.parse(fs.readFileSync(expectedFile, "utf8"));
    check(JSON.stringify(shape) === JSON.stringify(expected), `${name} becomes what its .expected.json says:\n${JSON.stringify(shape, null, 2)}`);
    now = await js(`return { ran: window.__pasteRan ?? null, pictures: t.editor().querySelectorAll("img").length, frames: document.querySelectorAll("iframe, object, embed").length };`);
    check(now.ran === null && now.pictures === 0 && now.frames === 0, `nothing in ${name} ran, and no picture or frame came in (${JSON.stringify(now)})`);
    await wait(300);
    check(webRequests.length === 0, `nothing in ${name} was fetched from the web (${webRequests.join(", ")})`);
  }

  check(problems.length === 0, `no console warnings or errors:\n${problems.join("\n")}`);
  skoura.win.destroy();
  await store.flush();
  process.stdout.write(`Notes Japanese e2e passed (${checks} checks).\n`);
}

app.whenReady().then(run).then(() => app.exit(0), (error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
