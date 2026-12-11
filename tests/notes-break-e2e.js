"use strict";

// Trying to break Notes in the real app (src/main/main.js) on a throwaway
// profile. Run by tests/run-notes-break.js, which starts Skoura once for
// each phase, all on the same profile, in this order:
//
//   --fuzz        thousands of random edits (keys, text, undo, marks, lists,
//                 IME, page switches), then a reload must show exactly what
//                 was on screen, and the disk must hold it too; very long
//                 words without spaces, right-to-left and emoji text; IME
//                 at the start and end of every kind of block, through a
//                 save and across a page switch; 0-byte, oversized and
//                 decompression-bomb pictures
//   --kill        typing and adding pages without a pause; the runner kills
//                 Skoura at a random moment (three times)
//   --after-kill  the notes open whole: every word typed before the last
//                 save seen on disk is there, in order, nothing after it is
//                 half there, and every page in the list reads
//   --damage      page files cut short, emptied or garbled, a page file that
//                 names another page, and a garbled notebook file: Notes
//                 opens, rebuilds its list from the pages, puts the damaged
//                 files aside and never writes over them
//   --disk        a full disk and a held file while typing; Notes' window
//                 opened and closed fast while both windows are typed in
//   --clock       the clock moved back and forward: a daily copy for each
//                 day, each listed in Settings and restored through it in
//                 turn, bringing back exactly that day's pages
//   --full        a notebook close to the size the store keeps: a change
//                 that would pass it is refused, with a note, and nothing
//                 is lost; a page's own text, Trash and small changes still
//                 save
//
// The random edits are replayable: the seed is printed, and NOTES_BREAK_SEED
// runs it again (NOTES_BREAK_OPS sets how many).

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { app } = require("electron");
const {
  check, failures, delay, until, js, cdp, type, notesWindows, start, skouraWindow, savedNotebook, report
} = require("./support/notes-app");
const { sequence } = require("./support/notes-big");
const Model = require("../src/shared/notes-model.js");

const phase = (process.argv.find((arg) => arg.startsWith("--")) || "--fuzz").slice(2);
const J = JSON.stringify;

// The run's throwaway profile, which some phases set up before Skoura
// reads it.
const PROFILE = process.env[require("./support/electron-profile").PROFILE_ENV] || "";
const NOTES = path.join(PROFILE, "notes");
const EXPECTED = path.join(PROFILE, "notes-break-expected.json");
const expected = () => (fs.existsSync(EXPECTED) ? JSON.parse(fs.readFileSync(EXPECTED, "utf8")) : {});
const remember = (more) => fs.writeFileSync(EXPECTED, J({ ...expected(), ...more }));
const FULL_TITLE = "A long study plan";

// ---- The clock ----------------------------------------------------------------------
// The main process's clock is moved by replacing Date, which every module
// reads when it runs; the page's own clock is moved the same way inside it.
const RealDate = Date;
let clockOffset = 0;
function moveMainClock(ms) {
  clockOffset = ms;
  if (globalThis.Date !== RealDate) return;
  class MovedDate extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super(RealDate.now() + clockOffset);
    }
    static now() { return RealDate.now() + clockOffset; }
  }
  globalThis.Date = MovedDate;
}
const DAY = 24 * 60 * 60 * 1000;

if (phase === "damage") damageBeforeStart();
if (phase === "full") seedNearlyFull();

start();
app.on("will-quit", () => { process.exitCode = report(`Notes break-it, ${phase}`); });

// ---- In the page --------------------------------------------------------------------

const HELPERS = String.raw`
  window.bk = {
    editor: () => document.querySelector("#notesView .notes-editor-text"),
    doc() { return this.editor()?.pmViewDesc?.node?.toJSON() ?? null; },
    text() { return this.editor()?.textContent ?? ""; },
    title: () => document.querySelector('#notesView .notes-crumb[aria-current="page"]')?.textContent ?? null,
    rows: () => [...document.querySelectorAll("#notesView .notes-page-row")],
    row(title) { return this.rows().find((row) => row.querySelector(".notes-row-label")?.textContent === title) || null; },
    saveLine: () => document.querySelector("#notesView .notes-save")?.textContent || "",
    note() {
      const note = document.querySelector("#notesView .notes-note");
      return note && !note.hidden ? note.textContent : "";
    },
    hideNote() { const note = document.querySelector("#notesView .notes-note"); if (note) note.hidden = true; },
    problem: () => document.querySelector("#notesView .notes-empty-card h2")?.textContent || "",
    caret(node, offset) {
      const t = this.editor();
      t.focus();
      const range = document.createRange();
      range.setStart(node, offset);
      range.collapse(true);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      return true;
    },
    caretEnd() {
      const t = this.editor();
      t.focus();
      const range = document.createRange();
      range.selectNodeContents(t);
      range.collapse(false);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      return true;
    },
    file(base64, name, type) {
      const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
      return new File([bytes], name, { type });
    },
    paste(files) {
      const data = new DataTransfer();
      files.forEach((file) => data.items.add(file));
      const event = new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true });
      this.editor().dispatchEvent(event);
      return event.defaultPrevented;
    }
  };
  if (!window.__breakErrors) {
    window.__breakErrors = [];
    addEventListener("error", (event) => window.__breakErrors.push(String(event.message)));
    addEventListener("unhandledrejection", (event) => window.__breakErrors.push(String(event.reason?.stack || event.reason)));
  }
  return true;`;

const KEYS = {
  Enter: { key: "Enter", code: "Enter", keyCode: 13, text: "\r" },
  Backspace: { key: "Backspace", code: "Backspace", keyCode: 8 },
  Delete: { key: "Delete", code: "Delete", keyCode: 46 },
  Tab: { key: "Tab", code: "Tab", keyCode: 9 },
  ArrowLeft: { key: "ArrowLeft", code: "ArrowLeft", keyCode: 37 },
  ArrowRight: { key: "ArrowRight", code: "ArrowRight", keyCode: 39 },
  ArrowUp: { key: "ArrowUp", code: "ArrowUp", keyCode: 38 },
  ArrowDown: { key: "ArrowDown", code: "ArrowDown", keyCode: 40 },
  Home: { key: "Home", code: "Home", keyCode: 36 },
  End: { key: "End", code: "End", keyCode: 35 },
  Escape: { key: "Escape", code: "Escape", keyCode: 27 },
  z: { key: "z", code: "KeyZ", keyCode: 90 },
  y: { key: "y", code: "KeyY", keyCode: 89 },
  b: { key: "b", code: "KeyB", keyCode: 66 },
  i: { key: "i", code: "KeyI", keyCode: 73 }
};
const CTRL = 2;
const SHIFT = 8;
async function key(contents, name, modifiers = 0) {
  const { key: k, code, keyCode, text } = KEYS[name];
  const typed = text && !modifiers;
  await cdp(contents, "Input.dispatchKeyEvent", { type: typed ? "keyDown" : "rawKeyDown", key: k, code, windowsVirtualKeyCode: keyCode, modifiers, ...(typed ? { text, unmodifiedText: text } : {}) });
  await cdp(contents, "Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: keyCode, modifiers });
}
// A word typed with an IME: what is being composed, then the choice,
// confirmed with Enter (which Windows sends as key 229).
async function compose(contents, steps, commit, { pause = 0 } = {}) {
  for (const text of steps) {
    await cdp(contents, "Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length });
    await delay(pause || 16);
  }
  await cdp(contents, "Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 229, nativeVirtualKeyCode: 229 });
  await cdp(contents, "Input.insertText", { text: commit });
  await cdp(contents, "Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  await delay(16);
}

// Skoura's window, with Notes showing.
async function ready() {
  const main = await skouraWindow();
  const m = main.webContents;
  main.show();
  main.focus();
  const began = RealDate.now();
  await showNotes(m, phase === "full" ? 60000 : 15000);
  if (phase === "full") process.stdout.write(`     Notes showed in ${RealDate.now() - began} ms\n`);
  return { main, m };
}
async function showNotes(m, timeout = 15000) {
  await js(m, HELPERS);
  await js(m, "document.getElementById('notesNav').click(); return true;");
  await until(() => js(m, "return Boolean(bk.editor() || document.querySelector('#notesView .notes-empty-actions button') || bk.problem() || bk.rows().length);"), "Notes showing", timeout);
  await js(m, "return await notesArea.ready();");
}
async function reload(m) {
  m.reload();
  await delay(300);
  await until(() => !m.isLoading() && js(m, "return Boolean(document.getElementById('notesNav'));"), "Skoura's page again");
  await js(m, "document.getElementById('routineSetupDialog')?.close(); return true;");
  await showNotes(m);
}
async function openPage(m, title) {
  await until(() => js(m, `const row = bk.row(${J(title)});
    if (!row) return false;
    if (bk.title() !== ${J(title)}) { row.click(); return false; }
    return Boolean(bk.editor());`), `the page "${title}"`);
  await delay(60);
}
async function addPage(m, title) {
  await js(m, `[...document.querySelectorAll("#notesView .notes-add")].find((row) => row.textContent.includes("Add a page")).click(); return true;`);
  await until(() => js(m, "return document.activeElement?.tagName === 'INPUT' && Boolean(document.activeElement.closest('#notesView'));"), "the new page's name");
  await type(m, title);
  await key(m, "Enter");
  await until(() => js(m, `return bk.title() === ${J(title)} && Boolean(bk.editor());`), `"${title}" made`);
}
// The page's file on disk, by title.
function diskPage(title) {
  const id = Object.values(savedNotebook().pages).find((page) => page.title === title)?.id;
  if (!id) return null;
  try {
    return JSON.parse(fs.readFileSync(path.join(NOTES, "pages", `${id}.json`), "utf8"));
  } catch {
    return null;
  }
}
const words = (node) => {
  const out = [];
  const walk = (each) => {
    if (each?.text) out.push(each.text);
    (each?.content || []).forEach(walk);
  };
  walk(node);
  return out.join("");
};
const diskText = (title) => words(diskPage(title)?.doc);
const saveNow = (m) => js(m, "await notesArea.saveNow(); return true;");
const pageErrors = (m) => js(m, "return window.__breakErrors.splice(0);");
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

// ---- Fuzzing ---------------------------------------------------------------------------

const SNIPPETS = [
  "a", "word ", "漢字", "かな", "テスト", "。", "、", "😀", "👨‍👩‍👧", "🇯🇵", "👍🏽", "مرحبا ", "שלום ", "é", "ｶﾀｶﾅ",
  "x".repeat(40), "# ", "## ", "- ", "1. ", "[] ", "> ", "---", "**b**", " ", "*i* ", "１．"
];
const FUZZ_PAGES = ["Fuzz one", "Fuzz two", "Fuzz three"];

async function fuzz(m) {
  const seed = Number(process.env.NOTES_BREAK_SEED) || (RealDate.now() % 100000);
  const total = Number(process.env.NOTES_BREAK_OPS) || 3000;
  process.stdout.write(`     fuzz seed ${seed}, ${total} edits (NOTES_BREAK_SEED=${seed} replays it)\n`);
  const random = sequence(seed);
  const pick = (list) => list[Math.floor(random() * list.length)];
  for (const title of FUZZ_PAGES) await addPage(m, title);
  let page = FUZZ_PAGES[2];
  const counts = {};
  for (let op = 0; op < total; op += 1) {
    await js(m, "if (document.activeElement !== bk.editor()) bk.caretEnd(); return true;");
    const roll = random();
    let did;
    if (roll < 0.34) {
      did = "text";
      await type(m, pick(SNIPPETS));
    } else if (roll < 0.44) {
      did = "enter";
      await key(m, "Enter");
    } else if (roll < 0.56) {
      did = "backspace";
      await key(m, "Backspace");
    } else if (roll < 0.61) {
      did = "delete";
      await key(m, "Delete");
    } else if (roll < 0.75) {
      did = "arrow";
      await key(m, pick(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]), random() < 0.2 ? SHIFT : 0);
    } else if (roll < 0.78) {
      did = "home-end";
      await key(m, pick(["Home", "End"]));
    } else if (roll < 0.82) {
      did = "undo";
      for (let n = 1 + Math.floor(random() * 3); n > 0; n -= 1) await key(m, "z", CTRL);
    } else if (roll < 0.84) {
      did = "redo";
      await key(m, pick(["y", "z"]), pick(["y", "z"]) === "y" ? CTRL : CTRL | SHIFT);
    } else if (roll < 0.87) {
      did = "mark";
      await key(m, pick(["b", "i"]), CTRL);
    } else if (roll < 0.9) {
      did = "indent";
      await key(m, "Tab", random() < 0.5 ? SHIFT : 0);
    } else if (roll < 0.93) {
      did = "select-type";
      for (let n = 1 + Math.floor(random() * 6); n > 0; n -= 1) await key(m, pick(["ArrowLeft", "ArrowRight"]), SHIFT);
      if (random() < 0.5) await type(m, pick(SNIPPETS));
      else await key(m, "Backspace");
    } else if (roll < 0.955) {
      did = "ime";
      await compose(m, ["k", "か", "かん", "かんじ"], pick(["漢字", "感じ", "かんじ"]));
    } else if (roll < 0.97) {
      did = "save-pause";
      await delay(700);
    } else if (roll < 0.985) {
      did = "switch";
      page = pick(FUZZ_PAGES);
      await openPage(m, page);
      await js(m, "bk.caretEnd(); return true;");
    } else {
      did = "burst";
      for (let n = 0; n < 12; n += 1) await type(m, pick(SNIPPETS));
    }
    counts[did] = (counts[did] || 0) + 1;
    if (op % 500 === 499) {
      const errors = await pageErrors(m);
      check(!errors.length, `after ${op + 1} edits the page has thrown nothing${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
    }
  }
  process.stdout.write(`     ${Object.entries(counts).map(([name, n]) => `${name} ${n}`).join(", ")}\n`);

  // What the screen shows, page by page, once saved.
  await saveNow(m);
  const shown = {};
  for (const title of FUZZ_PAGES) {
    await openPage(m, title);
    shown[title] = J(await js(m, "return bk.doc();"));
  }
  await saveNow(m);
  await until(() => FUZZ_PAGES.every((title) => J(diskPage(title)?.doc) === shown[title]), "the disk to hold every page", 8000).catch(() => {});
  for (const title of FUZZ_PAGES) {
    check(J(diskPage(title)?.doc) === shown[title], `"${title}" (${shown[title].length} characters of JSON) is on disk exactly as shown`);
  }
  await reload(m);
  for (const title of FUZZ_PAGES) {
    await openPage(m, title);
    const again = J(await js(m, "return bk.doc();"));
    check(again === shown[title], `after a reload "${title}" shows exactly what it showed${again === shown[title] ? "" : `\n       before ${shown[title].slice(0, 300)}\n       after  ${again.slice(0, 300)}`}`);
  }
  const lone = FUZZ_PAGES.filter((title) => LONE_SURROGATE.test(J(diskPage(title)?.doc || "")) || LONE_SURROGATE.test(words(diskPage(title)?.doc)));
  check(!lone.length, `no half an emoji is saved (${lone.join(", ") || "none"})`);
  remember({ fuzz: shown });
}

// ---- Very long words, right-to-left and emoji -----------------------------------------

async function textExtremes(main, m) {
  await addPage(m, "Long words");
  const width = await js(m, "return { scroll: document.querySelector('#notesView .notes-editor-text').getBoundingClientRect().width, page: document.documentElement.scrollWidth, view: document.documentElement.clientWidth };");
  const long = "長".repeat(3000) + "a".repeat(6000);
  const url = `https://example.com/${"path/".repeat(400)}end`;
  await js(m, "bk.caretEnd(); return true;");
  await type(m, long);
  await key(m, "Enter");
  await type(m, `# ${"見出し".repeat(800)}`);
  await key(m, "Enter");
  await type(m, `- ${"項目".repeat(1500)}`);
  await key(m, "Enter");
  await key(m, "Enter");
  await type(m, url);
  await key(m, "Enter");
  const mixed = "مرحبا بالعالم 日本語 שלום עולם 123 English 👨‍👩‍👧‍👦🇯🇵👍🏽 é ‏rtl‎";
  await type(m, mixed);
  await delay(200);
  const after = await js(m, `const t = bk.editor();
    const scroller = t.closest(".notes-scroll") || t.parentElement;
    let widest = 0;
    for (const block of t.children) widest = Math.max(widest, block.getBoundingClientRect().right);
    return {
      scroll: t.getBoundingClientRect().width,
      right: t.getBoundingClientRect().right,
      widest,
      page: document.documentElement.scrollWidth,
      view: document.documentElement.clientWidth,
      sideways: scroller.scrollWidth - scroller.clientWidth
    };`);
  check(Math.abs(after.scroll - width.scroll) < 1 && after.page <= after.view, `a 9,000-character word, a long heading, list item and address don't widen the page (${Math.round(width.scroll)} -> ${Math.round(after.scroll)} px wide; page ${after.page} of ${after.view})`);
  check(after.widest <= after.right + 1 && after.sideways <= 1, `nothing sticks out past the page or scrolls it sideways (${Math.round(after.widest)} of ${Math.round(after.right)} px, ${after.sideways} px sideways)`);

  // The title: at most 200 characters, and the page list stays its width.
  const listWidth = await js(m, "return document.querySelector('#notesView .notes-tree, #notesView .notes-pages')?.getBoundingClientRect().width || 0;");
  await js(m, "bk.rows().find((row) => row.querySelector('.notes-row-label')?.textContent === 'Long words').closest('[role=\"treeitem\"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true })); return true;");
  await until(() => js(m, "return document.activeElement?.tagName === 'INPUT' && Boolean(document.activeElement.closest('#notesView'));"), "the title being renamed");
  await js(m, "document.activeElement.select(); return true;");
  await type(m, "題".repeat(500));
  await key(m, "Enter");
  await delay(200);
  const named = await js(m, "return { title: bk.title(), list: document.querySelector('#notesView .notes-tree, #notesView .notes-pages')?.getBoundingClientRect().width || 0, page: document.documentElement.scrollWidth, view: document.documentElement.clientWidth };");
  check(named.title === "題".repeat(200), `a 500-character title is kept to 200 (${named.title?.length})`);
  check(Math.abs(named.list - listWidth) < 1 && named.page <= named.view, `and the page list stays ${Math.round(listWidth)} px wide (${Math.round(named.list)})`);

  // Kept exactly, found by search, and read back after a reload.
  await saveNow(m);
  const title = "題".repeat(200);
  const shown = J(await js(m, "return bk.doc();"));
  await until(() => J(diskPage(title)?.doc) === shown, "the long page saved", 8000).catch(() => {});
  check(J(diskPage(title)?.doc) === shown, "the long, right-to-left and emoji text is saved exactly");
  check(!LONE_SURROGATE.test(J(diskPage(title))), "with no half an emoji");
  await reload(m);
  await openPage(m, title);
  check(J(await js(m, "return bk.doc();")) === shown, "and shows exactly the same after a reload");
  // Moving through it with the keyboard throws nothing.
  await js(m, "bk.caretEnd(); return true;");
  for (let n = 0; n < 60; n += 1) await key(m, n % 3 ? "ArrowLeft" : "Backspace", n % 7 === 0 ? SHIFT : 0);
  await saveNow(m);
  check(!LONE_SURROGATE.test(J(await js(m, "return bk.doc();"))), "deleting backwards through emoji and right-to-left text leaves no half an emoji");
  const errors = await pageErrors(m);
  check(!errors.length, `nothing thrown on long and mixed text${errors.length ? `: ${errors.join(" | ")}` : ""}`);
  remember({ longTitle: title });
}

// ---- IME at the edges of blocks ------------------------------------------------------

async function imeEdges(main, m) {
  await addPage(m, "IME edges");
  await js(m, "bk.caretEnd(); return true;");
  const settle = () => delay(80);
  // The caret was set on the page's text directly: let the editor take it in
  // before typing, or a "# " typed at once can miss its shortcut.
  await settle();
  const lines = [
    ["# ", "Heading"], ["", "Plain line"], ["- ", "Bullet"], ["1. ", "Numbered"], ["[] ", "Task"], ["> ", "Quoted"]
  ];
  for (const [mark, text] of lines) {
    await type(m, mark);
    await settle();
    await type(m, text);
    await settle();
    await key(m, "Enter");
    await settle();
    // Out of a list or quote: Enter on its empty line.
    if (mark && mark !== "# ") {
      await key(m, "Enter");
      await settle();
    }
  }
  await type(m, "Last line");
  await delay(100);
  const blocks = await js(m, `return [...bk.editor().querySelectorAll("h1, h2, p")].map((block) => block.textContent).filter(Boolean);`);
  check(J(blocks) === J(["Heading", "Plain line", "Bullet", "Numbered", "Task", "Quoted", "Last line"]), `a page with a block of every kind (${blocks.join(" | ")})`);
  const outlineBefore = await js(m, "return bk.doc().content.map((node) => node.type);");

  // In each block: at its start, then at its end.
  for (const text of blocks) {
    for (const where of ["start", "end"]) {
      await js(m, `const block = [...bk.editor().querySelectorAll("h1, h2, p")].find((each) => each.textContent.replace(/仮名/g, "") === ${J(text)});
        const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        const node = ${where === "start" ? "nodes[0]" : "nodes.at(-1)"};
        return bk.caret(node, ${where === "start" ? "0" : "node.length"});`);
      await delay(60);
      await compose(m, ["k", "か", "かめ", "かめい"], "仮名");
    }
  }
  await delay(100);
  const after = await js(m, `return [...bk.editor().querySelectorAll("h1, h2, p")].map((block) => block.textContent).filter(Boolean);`);
  check(J(after) === J(blocks.map((text) => `仮名${text}仮名`)), `a word typed with an IME lands at the start and end of every block, once (${after.join(" | ")})`);
  check(J(await js(m, "return bk.doc().content.map((node) => node.type);")) === J(outlineBefore), "and no block is split, joined or changed");

  // A composition that goes on past a save, and one that goes on for 4 s.
  await js(m, "bk.caretEnd(); return true;");
  await key(m, "Enter");
  await compose(m, ["に", "にほ", "にほん", "にほんご"], "日本語", { pause: 900 });
  await type(m, "。");
  await saveNow(m);
  await until(() => diskText("IME edges").endsWith("日本語。"), "the slow composition saved", 6000).catch(() => {});
  check(diskText("IME edges").endsWith("日本語。") && !/[にほんご]{2}日本語/.test(diskText("IME edges")), `a composition held through saves is saved once, whole (${diskText("IME edges").slice(-12)})`);

  // Leaving the page in the middle of a composition.
  await cdp(m, "Input.imeSetComposition", { text: "とちゅう", selectionStart: 4, selectionEnd: 4 });
  await delay(50);
  await openPage(m, FUZZ_PAGES[0]);
  await openPage(m, "IME edges");
  const left = await js(m, "return bk.text();");
  const count = (left.match(/とちゅう/g) || []).length;
  check(count <= 1, `leaving the page mid-composition keeps the word at most once (${count})`);
  await saveNow(m);
  await until(() => diskText("IME edges") === left, "the page saved as shown", 6000).catch(() => {});
  check(diskText("IME edges") === left, "and the disk holds what the page shows");
  const errors = await pageErrors(m);
  check(!errors.length, `nothing thrown by the IME${errors.length ? `: ${errors.join(" | ")}` : ""}`);
  remember({ ime: left });
}

// ---- Pictures that aren't, or are far too big ----------------------------------------

function bombPng(side) {
  const chunk = (kind, data) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(kind, "latin1"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(side, 0);
  header.writeUInt32BE(side, 4);
  header[8] = 1;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(Buffer.alloc((1 + side / 8) * side), { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

async function pictures(main, m) {
  await addPage(m, "Pictures");
  await js(m, "bk.caretEnd(); return true;");
  const tries = [
    ["an empty file", Buffer.alloc(0), "empty.png"],
    ["a file of 21 MB", Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(21 * 1024 * 1024)]), "huge.png"],
    ["a 48 KB picture of 20,000 x 20,000", bombPng(20000), "bomb.png"],
    ["a file that only says it is a PNG", Buffer.from("not a picture at all"), "fake.png"]
  ];
  for (const [label, bytes, name] of tries) {
    await js(m, "bk.hideNote(); return true;");
    const began = RealDate.now();
    const taken = await js(m, `return bk.paste([bk.file(${J(bytes.toString("base64"))}, ${J(name)}, "image/png")]);`);
    const said = await until(() => js(m, "return bk.note();"), `a note about ${label}`, 15000).catch(() => "");
    const took = RealDate.now() - began;
    const imgs = await js(m, "return bk.editor().querySelectorAll('img').length;");
    check(taken && said && imgs === 0, `${label} is refused with a note, and nothing is added (${said.replace(/\s+/g, " ").trim()}; ${took} ms)`);
  }
  // Skoura stays quick through it all.
  const began = RealDate.now();
  await js(m, "return 1;");
  check(RealDate.now() - began < 1000, "and Skoura answers at once afterwards");
  const errors = await pageErrors(m);
  check(!errors.length, `nothing thrown by the pictures${errors.length ? `: ${errors.join(" | ")}` : ""}`);
}

// ---- Killed while saving ----------------------------------------------------------------

const KILL_PAGE = "Killed while typing";
const run = Number(process.env.NOTES_BREAK_RUN || 1);
const killWord = (n) => `k${run}w${String(n).padStart(4, "0")}`;

async function typeUntilKilled(main, m) {
  if (run === 1) await addPage(m, KILL_PAGE);
  else await openPage(m, KILL_PAGE);
  await js(m, "bk.caretEnd(); return true;");
  await type(m, " ");
  process.stdout.write("TYPING\n");
  // The newest word seen on disk, said as it is seen, for the runner.
  let seen = 0;
  const watcher = setInterval(() => {
    const text = diskText(KILL_PAGE);
    for (let n = seen + 1; text.includes(killWord(n)); n += 1) seen = n;
    process.stdout.write(`DISK ${seen}\n`);
  }, 100);
  // Typing without a pause (runs 1 and 3), or with a page added every 10
  // words (run 2), so the kill can land while a page is being made.
  for (let n = 1; n < 100000; n += 1) {
    await type(m, `${killWord(n)} `);
    process.stdout.write(`TYPED ${n}\n`);
    await delay(25 + (n % 3) * 15);
    if (run === 2 && n % 10 === 0) {
      await addPage(m, `Added ${run}-${n}`);
      await openPage(m, KILL_PAGE);
      await js(m, "bk.caretEnd(); return true;");
    }
  }
  clearInterval(watcher);
}

async function afterKill(main, m) {
  const atLeast = Number(process.env.NOTES_BREAK_SAVED || 0);
  check(!(await js(m, "return bk.problem();")), "after the kill Notes opens");
  const leftovers = fs.readdirSync(path.join(NOTES, "pages")).filter((name) => name.endsWith(".tmp"));
  await delay(500);
  const stillThere = fs.readdirSync(path.join(NOTES, "pages")).filter((name) => leftovers.includes(name));
  check(!stillThere.length, `half-written files from the kill are cleared away (${leftovers.length} found, ${stillThere.length} left)`);
  check(!fs.existsSync(path.join(NOTES, "damaged")) || !fs.readdirSync(path.join(NOTES, "damaged")).length, "and no file is damaged");
  const text = diskText(KILL_PAGE);
  const found = [...text.matchAll(new RegExp(`k${run}w(\\d{4})`, "g"))].map((match) => Number(match[1]));
  const inOrder = found.every((n, at) => n === at + 1);
  check(inOrder, `every word of run ${run} on disk is there once, in order, with none missing (${found.length} words)`);
  check(found.length >= atLeast, `nothing saved before the kill is lost (${found.length} words; ${atLeast} were seen saved)`);
  // Typing that never pauses is still saved every few seconds.
  const typedBefore = Number(process.env.NOTES_BREAK_TYPED_EARLIER || 0);
  check(found.length >= typedBefore, `at most the last 4 s of typing is lost, even typing without a pause (${found.length} words kept; ${typedBefore} were typed 4 s before the kill)`);
  const half = text.replace(new RegExp(`k${run}w\\d{4}`, "g"), "").match(new RegExp(`k${run}w\\d{0,3}(?!\\d)`));
  check(!half || text.trimEnd().endsWith(half[0]), "a word cut short can only be the last one");
  for (let earlier = 1; earlier < run; earlier += 1) {
    const kept = expected()[`kill${earlier}`];
    check(text.includes(kept), `run ${earlier}'s words are all still there`);
  }
  remember({ [`kill${run}`]: [...text.matchAll(new RegExp(`k${run}w\\d{4}`, "g"))].map((match) => match[0]).join(" ") });
  // Every page in the list reads, and shows what was saved.
  const notebook = savedNotebook();
  const unread = [];
  for (const page of Object.values(notebook.pages)) {
    const answer = await js(m, `return await window.desktop.notes.loadPage(${J(page.id)});`);
    if (!answer?.ok && !answer?.missing) unread.push(page.title);
  }
  check(!unread.length, `every one of the ${Object.keys(notebook.pages).length} pages in the list reads (${unread.join(", ") || "all"})`);
  await openPage(m, KILL_PAGE);
  check((await js(m, "return bk.text();")) === text, "and the page shows exactly what is on disk");
  const fuzzed = expected().fuzz || {};
  const changed = Object.keys(fuzzed).filter((title) => J(diskPage(title)?.doc) !== fuzzed[title]);
  check(!changed.length, `the pages written before are untouched (${changed.join(", ") || "all"})`);
}

// ---- Damaged files --------------------------------------------------------------------

// Before Skoura starts: one page file cut short, one emptied, one garbled,
// one that names another page, and the notebook file garbled.
function damageBeforeStart() {
  const notebook = JSON.parse(fs.readFileSync(path.join(NOTES, "notebook.json"), "utf8"));
  const byTitle = (title) => Object.values(notebook.pages).find((page) => page.title === title).id;
  const file = (title) => path.join(NOTES, "pages", `${byTitle(title)}.json`);
  const cut = fs.readFileSync(file("Fuzz one"), "utf8");
  fs.writeFileSync(file("Fuzz one"), cut.slice(0, Math.floor(cut.length / 2)));
  fs.writeFileSync(file("Fuzz two"), "");
  fs.writeFileSync(file("Pictures"), crypto.randomBytes(300));
  // "IME edges" claims to be "Fuzz three".
  const ime = JSON.parse(fs.readFileSync(file("IME edges"), "utf8"));
  fs.writeFileSync(file("IME edges"), J({ ...ime, id: byTitle("Fuzz three") }));
  fs.writeFileSync(path.join(NOTES, "notebook.json"), "{\"version\":1,\"pages\":{\"broken");
  remember({ damaged: { cut: byTitle("Fuzz one"), empty: byTitle("Fuzz two"), garbled: byTitle("Pictures"), claims: byTitle("IME edges") } });
}

async function afterDamage(main, m) {
  const ids = expected().damaged;
  check(!(await js(m, "return bk.problem();")), "with its notebook file garbled, Notes still opens");
  const rows = await js(m, "return bk.rows().map((row) => row.querySelector('.notes-row-label').textContent);");
  check(rows.includes(KILL_PAGE) && rows.includes("Fuzz three"), `its list is rebuilt from the pages (${rows.length} pages)`);
  const aside = fs.existsSync(path.join(NOTES, "damaged")) ? fs.readdirSync(path.join(NOTES, "damaged")) : [];
  check(aside.some((name) => name.startsWith("notebook.json")), `the garbled notebook file is put aside, not deleted (${aside.join(", ")})`);
  for (const [what, id] of Object.entries(ids)) {
    if (what === "claims") continue;
    check(aside.some((name) => name.startsWith(`${id}.json`)), `the ${what} page file is put aside`);
  }
  // The undamaged pages read exactly as before.
  const kept = expected();
  await openPage(m, "Fuzz three");
  check(J(await js(m, "return bk.doc();")) === kept.fuzz["Fuzz three"], "an undamaged page shows exactly what it held");
  await openPage(m, KILL_PAGE);
  check((await js(m, "return bk.text();")).includes(kept.kill3 || kept.kill1), "and the page typed in while Skoura was killed too");
  // A damaged page in the list (if the rebuilt list still names it) says
  // so, and typing elsewhere never writes over its file.
  const damagedRows = rows.filter((title) => title === "Fuzz one" || title === "Fuzz two");
  for (const title of damagedRows) {
    await until(() => js(m, `const row = bk.row(${J(title)}); if (bk.title() !== ${J(title)}) row?.click(); return bk.title() === ${J(title)};`), `"${title}" opened`);
    await delay(300);
    const shows = await js(m, "return document.querySelector('#notesView .notes-scroll, #notesView')?.textContent || '';");
    check(/couldn't be read|can't be shown/.test(shows) && !(await js(m, "return Boolean(bk.editor()?.isContentEditable);")), `"${title}" says its text couldn't be read, and can't be typed in`);
  }
  // The page file that named another page.
  await saveNow(m);
  const errors = await pageErrors(m);
  check(!errors.length, `nothing thrown by damaged files${errors.length ? `: ${errors.join(" | ")}` : ""}`);
  // Nothing is written over what was put aside.
  const before = aside.map((name) => crypto.createHash("sha1").update(fs.readFileSync(path.join(NOTES, "damaged", name))).digest("hex"));
  await openPage(m, KILL_PAGE);
  await js(m, "bk.caretEnd(); return true;");
  await type(m, " after the damage");
  await saveNow(m);
  await delay(800);
  const later = aside.map((name) => crypto.createHash("sha1").update(fs.readFileSync(path.join(NOTES, "damaged", name))).digest("hex"));
  check(J(before) === J(later), "the files put aside are never written over");
  await until(() => diskText(KILL_PAGE).endsWith("after the damage"), "typing after the damage saved", 6000).catch(() => {});
  check(diskText(KILL_PAGE).endsWith("after the damage"), "and Notes saves as before");
}

// ---- A full disk, a held file, two windows ------------------------------------------

async function diskAndWindows(main, m) {
  const fsp = require("fs/promises");
  const realOpen = fsp.open;
  const realRename = fsp.rename;
  const inNotes = (file) => String(file).includes(`${path.sep}notes${path.sep}`);
  await openPage(m, KILL_PAGE);
  await js(m, "bk.caretEnd(); return true;");

  // The disk fills up.
  fsp.open = async (file, ...rest) => {
    if (inNotes(file)) throw Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" });
    return realOpen.call(fsp, file, ...rest);
  };
  await type(m, " written on a full disk");
  await saveNow(m);
  const failed = await until(() => js(m, "return /Not saved/.test(bk.saveLine()) ? bk.saveLine() : null;"), "the save line to say Not saved", 6000).catch(() => "");
  check(failed, `a full disk: the bar says "${failed}"`);
  check(!diskText(KILL_PAGE).endsWith("full disk"), "and nothing is written");
  await type(m, " and more");
  fsp.open = realOpen;
  await until(() => diskText(KILL_PAGE).endsWith("written on a full disk and more"), "the retry once there is room", 10000).catch(() => {});
  check(diskText(KILL_PAGE).endsWith("written on a full disk and more"), "once there is room again it is saved by itself, nothing lost");
  check(!(await js(m, "return /Not saved/.test(bk.saveLine());")), "and the bar no longer says Not saved");

  // A file held open (an antivirus or backup tool) for 3 s.
  let heldUntil = RealDate.now() + 3000;
  fsp.rename = async (from, to, ...rest) => {
    if (inNotes(to) && RealDate.now() < heldUntil) throw Object.assign(new Error("EPERM: operation not permitted"), { code: "EPERM" });
    return realRename.call(fsp, from, to, ...rest);
  };
  await type(m, " while the file was held");
  await saveNow(m);
  await until(() => diskText(KILL_PAGE).endsWith("while the file was held"), "the save once the file is let go", 12000).catch(() => {});
  fsp.rename = realRename;
  check(diskText(KILL_PAGE).endsWith("while the file was held"), "a held file: saved once it is let go");
  heldUntil = 0;

  // Notes' window opened and closed fast, typed in on both sides.
  const typed = [];
  for (let round = 1; round <= 6; round += 1) {
    await js(m, "document.querySelector('#notesView .notes-page-beside').click(); return true;");
    if (round % 2) await js(m, "document.querySelector('#notesView .notes-page-beside')?.click(); return true;");
    const win = await until(() => notesWindows()[0], "Notes' window");
    const n = win.webContents;
    await until(() => !win.isDestroyed() && !n.isLoading() && js(n, "return Boolean(document.querySelector('.notes-editor-text'));"), "Notes' window page");
    check(notesWindows().length === 1, `round ${round}: one Notes window, however often it is asked for`);
    await js(n, HELPERS.replace(/#notesView /g, ""));
    await until(() => js(n, `return bk.title() === ${J(KILL_PAGE)};`), "the window on the same page", 8000).catch(() => {});
    await js(n, "bk.caretEnd(); return true;");
    const there = ` window${round}`;
    await type(n, there);
    typed.push(there);
    if (round % 3 === 0) await delay(700);
    win.close();
    await until(() => !notesWindows().length, "the window closed");
    await until(() => js(m, `return !document.getElementById("notesView").classList.contains("is-away") && !notesArea.isPaused() && bk.text().includes(${J(there)});`), `Skoura's Notes back with "${there}"`, 10000).catch(() => {});
    await js(m, "bk.caretEnd(); return true;");
    const here = ` skoura${round}`;
    await type(m, here);
    typed.push(here);
  }
  await saveNow(m);
  const expectedEnd = typed.join("");
  await until(() => diskText(KILL_PAGE).endsWith(expectedEnd), "every word from both windows saved", 8000).catch(() => {});
  check(diskText(KILL_PAGE).endsWith(expectedEnd), `six rounds of opening, typing in and closing Notes' window: every word kept, in order (${diskText(KILL_PAGE).slice(-60)})`);
  const errors = await pageErrors(m);
  check(!errors.length, `nothing thrown${errors.length ? `: ${errors.join(" | ")}` : ""}`);
  remember({ beforeClock: diskText(KILL_PAGE) });
}

// ---- The clock, and every daily copy restored -----------------------------------------

async function clockAndBackups(main, m) {
  const days = [];
  const typeOn = async (word) => {
    await openPage(m, KILL_PAGE);
    await js(m, "bk.caretEnd(); return true;");
    await type(m, word);
    await saveNow(m);
    await until(() => diskText(KILL_PAGE).endsWith(word), `"${word}" saved`, 8000);
  };
  const dailyCopies = () => (fs.existsSync(path.join(PROFILE, "backups")) ? fs.readdirSync(path.join(PROFILE, "backups")).filter((name) => /^notes-\d{4}-\d{2}-\d{2}$/.test(name)).sort() : []);
  // Three days on: each day's first save keeps the notes as they stood.
  for (const [offset, word] of [[1, " dayone"], [2, " daytwo"], [3, " daythree"]]) {
    moveMainClock(offset * DAY);
    await js(m, `if (!window.__realDate) { window.__realDate = Date; }
      const Real = window.__realDate;
      const offset = ${offset * DAY};
      window.Date = class extends Real { constructor(...args) { if (args.length) super(...args); else super(Real.now() + offset); } static now() { return Real.now() + offset; } };
      return true;`);
    const before = diskText(KILL_PAGE);
    await typeOn(word);
    days.push({ day: new RealDate(RealDate.now() + offset * DAY), before });
  }
  const copies = dailyCopies();
  check(copies.length >= 3, `a daily copy for each day the clock moved to (${copies.join(", ")})`);
  const editedLine = await js(m, "return bk.saveLine();");
  check(/^Edited/.test(editedLine) && !/NaN|-\d|undefined/.test(editedLine), `the bar reads sensibly with the clock moved (${editedLine})`);

  // The clock back a week: saving still works, and no copy is lost.
  moveMainClock(-7 * DAY);
  await js(m, `const Real = window.__realDate; const offset = ${-7 * DAY};
    window.Date = class extends Real { constructor(...args) { if (args.length) super(...args); else super(Real.now() + offset); } static now() { return Real.now() + offset; } };
    return true;`);
  await typeOn(" weekback");
  const line = await js(m, "return bk.saveLine();");
  check(/^Edited/.test(line) && !/NaN|-\d|undefined/.test(line), `with the clock set back, the bar still reads sensibly (${line})`);
  check(copies.every((name) => dailyCopies().includes(name)), "and the later days' copies are all kept");
  moveMainClock(0);
  await js(m, "if (window.__realDate) window.Date = window.__realDate; return true;");

  // Each day's copy restored in turn, through Settings: the day chosen
  // from the list, then Restore pressed in the dialog that describes it.
  const restoreDay = async (day) => {
    const listed = await js(m, `const answer = await window.desktop.listAutoBackups(); return answer.ok ? answer.backups.map((backup) => backup.date) : [];`);
    if (!listed.includes(day)) return { notListed: listed };
    await js(m, `document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      await chooseAutomaticBackup(${J(day)});
      return true;`);
    const said = await until(() => js(m, "return document.getElementById('restoreBackupDialog')?.open ? elements.restoreBackupDescription.textContent : null;"), "the restore dialog", 8000).catch(() => null);
    if (!said) return { noDialog: true };
    await js(m, "window.__beforeRestore = true; elements.confirmRestoreBackup.click(); return true;");
    return { said };
  };
  const reloaded = async () => {
    await until(() => !m.isLoading() && js(m, "return !window.__beforeRestore && Boolean(document.getElementById('notesNav'));"), "Skoura's page reloaded after the restore", 20000);
    await delay(300);
    await js(m, "document.getElementById('routineSetupDialog')?.close(); return true;");
    await showNotes(m);
  };
  // The copy's own pages, by title: what restoring it must bring back.
  const pagesIn = (name) => {
    const folder = path.join(PROFILE, "backups", name);
    const notebook = JSON.parse(fs.readFileSync(path.join(folder, "notebook.json"), "utf8"));
    return Object.fromEntries(Object.values(notebook.pages).map((page) => {
      try {
        return [page.title, words(JSON.parse(fs.readFileSync(path.join(folder, "pages", `${page.id}.json`), "utf8")).doc)];
      } catch {
        return [page.title, null];
      }
    }));
  };
  for (const name of copies.slice().reverse()) {
    const day = name.slice("notes-".length);
    const inCopy = pagesIn(name);
    const result = await restoreDay(day);
    await reloaded();
    const differ = Object.entries(inCopy).filter(([title, text]) => text !== null && diskText(title) !== text).map(([title]) => title);
    const extra = Object.values(savedNotebook().pages).map((page) => page.title).filter((title) => !(title in inCopy));
    if (extra.length) differ.push(`not in the copy: ${extra.join(", ")}`);
    check(!differ.length,
      `restoring ${day}'s copy brings back exactly that day's ${Object.keys(inCopy).length} pages${differ.length ? ` (differ: ${differ.join(", ")}; restore said ${J(result)})` : ""}`);
    if (inCopy[KILL_PAGE]) {
      await openPage(m, KILL_PAGE);
      check((await js(m, "return bk.text();")) === inCopy[KILL_PAGE], `and shows it (ends "${inCopy[KILL_PAGE].slice(-24)}")`);
    }
  }
  const errors = await pageErrors(m);
  check(!errors.length, `nothing thrown${errors.length ? `: ${errors.join(" | ")}` : ""}`);
}

// ---- Close to the store's limit --------------------------------------------------------

// Before Skoura starts: a fresh notes folder holding about 15.6 MB of page
// details (study plans of 1,000 long tasks), just short of the 16 MB kept.
function seedNearlyFull() {
  fs.rmSync(NOTES, { recursive: true, force: true });
  fs.mkdirSync(path.join(NOTES, "pages"), { recursive: true });
  let notebook = Model.createNotebook();
  const planIds = [];
  const task = (n) => `${"復習する".repeat(48)} ${n}`.slice(0, 200);
  const rowsOf = (plan, count) => Array.from({ length: count }, (_, row) => ({
    id: `r${String(plan).padStart(3, "0")}x${String(row).padStart(12, "0")}`,
    task: task(row), section: Model.PLAN_SECTIONS[0], due: null, status: "todo", ref: null
  }));
  const withRows = (nb, id, rows) => ({ ...nb, pages: { ...nb.pages, [id]: { ...nb.pages[id], plan: { ...nb.pages[id].plan, rows } } } });
  // Full plans while they fit, then one with as many tasks as fit, so the
  // notebook ends about 150 KB short of the limit.
  const room = Model.LIMITS.notebookBytes - 150 * 1024;
  for (let plan = 0; ; plan += 1) {
    const made = Model.addPage(notebook, { title: plan ? `${FULL_TITLE} ${plan}` : FULL_TITLE, kind: "plan" });
    planIds.push(made.id);
    const full = withRows(made.notebook, made.id, rowsOf(plan, 1000));
    if (Model.notebookBytes(full) <= room) {
      notebook = full;
      continue;
    }
    let low = 0;
    let high = 1000;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (Model.notebookBytes(withRows(made.notebook, made.id, rowsOf(plan, middle))) <= room) low = middle;
      else high = middle - 1;
    }
    notebook = withRows(made.notebook, made.id, rowsOf(plan, low));
    break;
  }
  const small = Model.addPage(notebook, { title: "A small page" });
  notebook = small.notebook;
  const kept = Model.normaliseNotebook(notebook, { withoutDocs: true }).notebook;
  for (const id of Object.keys(kept.pages)) {
    fs.writeFileSync(path.join(NOTES, "pages", `${id}.json`), J(Model.normalisePage({ ...kept.pages[id], doc: Model.emptyDoc() }, { id })));
  }
  fs.writeFileSync(path.join(NOTES, "notebook.json"), J(kept));
  remember({ full: { plans: planIds.length, bytes: Buffer.byteLength(J(kept)) } });
}

async function nearlyFull(main, m) {
  const seeded = expected().full;
  check(seeded.bytes > Model.LIMITS.notebookBytes - 1024 * 1024 && seeded.bytes <= Model.LIMITS.notebookBytes, `a notebook of ${(seeded.bytes / 1024 / 1024).toFixed(1)} MB opens`);
  const rowOf = (title) => `bk.rows().find((row) => row.querySelector(".notes-row-label")?.textContent === ${J(title)}).closest('[role="treeitem"]')`;
  // Duplicating a plan of 1,000 tasks would pass the limit.
  await until(() => js(m, `return Boolean(bk.row(${J(FULL_TITLE)}));`), "the plan in the list");
  const pagesBefore = Object.keys(savedNotebook().pages).length;
  await js(m, `bk.hideNote(); ${rowOf(FULL_TITLE)}.dispatchEvent(new KeyboardEvent("keydown", { key: "d", ctrlKey: true, bubbles: true })); return true;`);
  const said = await until(() => js(m, "return bk.note();"), "a note", 6000).catch(() => "");
  check(/Notes is full/.test(said), `duplicating a long plan is refused: "${said.replace(/\s+/g, " ").trim()}"`);
  await delay(800);
  const rows = await js(m, "return bk.rows().length;");
  check(rows === pagesBefore && Object.keys(savedNotebook().pages).length === pagesBefore, `no copy is made, on screen or on disk (${rows} pages)`);
  check(!(await js(m, "return /Not saved/.test(bk.saveLine());")), "and nothing fails to save");

  // Writing in a page still works: a page's text isn't in the notebook file.
  await openPage(m, "A small page");
  await js(m, "bk.caretEnd(); return true;");
  await type(m, "Text still saves.");
  await saveNow(m);
  await until(() => diskText("A small page") === "Text still saves.", "the small page saved", 6000).catch(() => {});
  check(diskText("A small page") === "Text still saves.", "a page's own text still saves when the notebook is nearly full");

  // Moving a plan to Trash and deleting it forever makes room.
  const id = Object.values(savedNotebook().pages).find((page) => page.title === FULL_TITLE).id;
  await js(m, `${rowOf(FULL_TITLE)}.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true })); return true;`);
  // "Delete ...? It goes to the Trash": Delete.
  await until(() => js(m, `const yes = [...document.querySelectorAll("#notesView button")].find((each) => each.textContent.trim() === "Delete" && each.offsetParent);
    if (yes) yes.click();
    return Boolean(yes);`), "the Delete question", 6000).catch(() => {});
  await until(() => js(m, `return !bk.row(${J(FULL_TITLE)});`), "the plan in Trash", 6000).catch(() => {});
  await saveNow(m);
  const answer = await until(async () => {
    const notebook = savedNotebook();
    return notebook.trash.some((entry) => entry.id === id) ? notebook : null;
  }, "the plan in Trash on disk", 6000).catch(() => null);
  check(answer, `a plan moved to Trash is saved${answer ? "" : ` (row still there: ${await js(m, `return Boolean(bk.row(${J(FULL_TITLE)}));`)}; note: ${await js(m, "return bk.note();")}; bar: ${await js(m, "return bk.saveLine();")})`}`);
  await js(m, `bk.hideNote(); ${rowOf("A small page")}.dispatchEvent(new KeyboardEvent("keydown", { key: "d", ctrlKey: true, bubbles: true })); return true;`);
  await delay(500);
  const copied = await js(m, "return bk.rows().filter((row) => row.textContent.includes('A small page')).length;");
  check(copied === 2, `a small page can still be duplicated (${copied} now)`);
  await saveNow(m);
  const errors = await pageErrors(m);
  check(!errors.length, `nothing thrown${errors.length ? `: ${errors.join(" | ")}` : ""}`);
}

// ---- The phases ------------------------------------------------------------------------

async function main() {
  const { main: win, m } = await ready();
  m.on("render-process-gone", (event, details) => check(false, `Skoura's page crashed (${details?.reason})`));
  if (phase === "fuzz") {
    await fuzz(m);
    await textExtremes(win, m);
    await imeEdges(win, m);
    await pictures(win, m);
    await saveNow(m);
  } else if (phase === "kill") {
    await typeUntilKilled(win, m);
  } else if (phase === "after-kill") {
    await afterKill(win, m);
  } else if (phase === "damage") {
    await afterDamage(win, m);
  } else if (phase === "disk") {
    await diskAndWindows(win, m);
  } else if (phase === "clock") {
    await clockAndBackups(win, m);
  } else if (phase === "full") {
    await nearlyFull(win, m);
  }
  if (failures()) process.stdout.write(`\n${failures()} failed so far.\n`);
}

main().catch((error) => {
  check(false, `the ${phase} phase ran to the end (${error.stack || error})`);
}).finally(() => {
  app.quit();
});
