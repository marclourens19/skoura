"use strict";

// Notes stays quick with a big notebook: 2,000 pages, a page of 5,000
// blocks and 300 pictures, in the real Skoura on a throwaway profile.
//
// Budgets: Skoura's start-up doesn't touch the notes at all; opening Notes
// 300 ms; switching page 100 ms; work per key 16 ms at the 95th percentile
// (the input's handling plus layout, as the editor was chosen on); search
// 100 ms; saving never holds up typing. Long pages lay out only the blocks
// on screen (content-visibility), so this also checks that find-in-page,
// going to a far block and the caret still work there.
//
// Run: npm run test:notes-speed (tests/run-notes-speed.js), on a quiet PC
// that has cooled down: a laptop's times swing a lot as it heats up, so it
// isn't part of npm test. --times prints every measurement.

const fs = require("fs");
const path = require("path");
const { app, ipcMain } = require("electron");
const { PROFILE_ENV } = require("./support/electron-profile");
const { seedBigNotebook, FAR_MARKER } = require("./support/notes-big");

// bigPage: the page of 5,000 blocks is drawn whole when it opens (the
// editor builds every block), so it has its own budget. input: a Japanese
// word from the IME, or the first key after a pause, never waits longer
// than a long task (50 ms); steady typing is held to key.
const BUDGET = { open: 300, switchPage: 100, bigPage: 1000, key: 16, input: 50, search: 100, saveBlock: 50 };
const showTimes = process.argv.includes("--times");

// The notebook is on disk before Skoura starts.
const made = seedBigNotebook(process.env[PROFILE_ENV]);

// Every Notes channel the main process answers, timed, to see when Skoura
// first touches the notes.
const calls = [];
const handle = ipcMain.handle.bind(ipcMain);
ipcMain.handle = (channel, listener) => handle(channel, async (...args) => {
  const started = Date.now();
  try {
    return await listener(...args);
  } finally {
    if (/^notes-(?!lock)/.test(channel)) calls.push({ channel, at: started, ms: Date.now() - started });
  }
});

const {
  check, failures, delay, until, js, cdp, press, type, start, skouraWindow, report
} = require("./support/notes-app");
// The exit code for "only budgets missed": tests/run-notes-speed.js has it too.
const BUDGET_MISSED = 3;

const launched = Date.now();
// How late the main process is to run what it was asked to: its own lag.
const lags = [];
let lagTick = Date.now();
setInterval(() => {
  const now = Date.now();
  lags.push({ at: now, late: now - lagTick - 50 });
  lagTick = now;
}, 50).unref?.();
start();
// A missed budget, with every other check passing, ends with its own exit
// code: tests/run-notes-speed.js then runs the whole test once more from a
// cold start, as another program busy on the PC can slow one run.
let missedBudgets = 0;
function timed(ok, message) {
  if (!ok) missedBudgets += 1;
  check(ok, message);
}
app.on("will-quit", () => {
  const failed = failures();
  if (failed && failed === missedBudgets) {
    process.stdout.write(`\n${failed} budget${failed === 1 ? "" : "s"} missed; every other check passed.\n`);
    app.exit(BUDGET_MISSED);
    return;
  }
  process.exitCode = report("Notes speed e2e");
});

// English as keys, Japanese as IME words.
const keysOf = (text) => [...text];
const TYPED = [
  [...keysOf(" I ate "), "すし", ...keysOf(" at the "), "えき", ...keysOf(" today.")],
  [...keysOf(" Then "), "でんしゃ", ...keysOf(" home and read a "), "ほん", "."],
  [...keysOf(" Words: "), "たべる", ...keysOf(", "), "のむ", ...keysOf(", "), "みる", ...keysOf(" and more.")]
];

const sorted = (list) => list.slice().sort((a, b) => a - b);
const quantile = (list, q) => sorted(list)[Math.min(list.length - 1, Math.floor(list.length * q))];
const ms = (value) => `${Math.round(value)} ms`;
const tell = (line) => { if (showTimes) process.stdout.write(`     ${line}\n`); };

// Waits in the page for a condition, then for the frame that shows it.
// Waits until the frame that first shows the condition has been painted: a
// message posted from that frame's animation callbacks is handled once the
// frame's layout and paint are done.
const shownAfter = (condition) => `await new Promise((resolve) => {
    const painted = () => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => resolve();
      channel.port2.postMessage(0);
    };
    const tick = (inFrame) => {
      if (!(${condition})) requestAnimationFrame(() => tick(true));
      else if (inFrame) painted();
      else requestAnimationFrame(painted);
    };
    tick(false);
  });`;

// Skoura finishes starting up (its own work, not Notes') before anything is
// timed: no long task in the page for 1.5 s.
async function quiet(contents) {
  await js(contents, `window.quietLong = []; new PerformanceObserver((list) => list.getEntries().forEach((entry) => window.quietLong.push(performance.now()))).observe({ type: "longtask" }); return true;`);
  await until(() => js(contents, "return !window.quietLong.some((at) => performance.now() - at < 1500) && performance.now() > 1500;"), "Skoura to settle", 30000).catch(() => {});
}

async function run() {
  const main = await skouraWindow();
  const m = main.webContents;
  main.show();
  main.focus();
  await quiet(m);

  // ---- Start-up: Notes isn't read until it is opened -------------------------------
  const startup = await js(m, `return {
    editor: performance.getEntriesByType("resource").some((entry) => /notes-(editor|area)/.test(entry.name)),
    area: typeof window.NotesArea !== "undefined"
  };`);
  check(!calls.length, `Skoura starts without reading the notes (${calls.length ? calls.map((call) => call.channel).join(", ") : "nothing read"}; window ready ${ms(Date.now() - launched)} after launch)`);
  check(!startup.editor && !startup.area, "Notes' code isn't loaded until Notes is opened");

  // ---- Opening Notes ---------------------------------------------------------------------
  const openNotes = async () => {
    const from = Date.now();
    const took = await js(m, `const started = performance.now();
      document.getElementById("notesNav").click();
      ${shownAfter(`document.querySelector("#notesView .notes-editor-text .notes-callout, #notesView .notes-editor-text p") && document.querySelector('#notesView [role="treeitem"]')`)}
      return performance.now() - started;`);
    const openCalls = calls.filter((call) => call.at >= from && (call.channel === "notes-load-notebook" || call.channel === "notes-load-page"));
    tell(`open: ${ms(took)}; main process: ${openCalls.map((call) => `${call.channel} ${call.ms} ms`).join(", ")}`);
    return took;
  };
  const opened = await openNotes();
  timed(opened <= BUDGET.open, `opening Notes on a 2,000-page notebook takes ${ms(opened)} (budget ${BUDGET.open} ms)`);

  // ---- Switching page ------------------------------------------------------------------------
  const rows = await js(m, `return [...document.querySelectorAll('#notesView .notes-row[role="treeitem"], #notesView [role="treeitem"] .notes-row')]
    .map((row) => row.closest('[role="treeitem"]')?.querySelector(".notes-row-name, .notes-row-title")?.textContent || row.textContent.trim())
    .filter((name) => /^(Notes on|Words from|Questions about|Practice:)/.test(name)).slice(0, 14);`);
  check(rows.length >= 10, `pages to switch between in the list (${rows.length})`);
  const switchAll = async () => {
    const switchFrom = Date.now();
    const switches = [];
    for (const name of rows) {
      await js(m, `window.pageLag = []; window.pageLagStop?.(); let last = performance.now(); const timer = setInterval(() => { const now = performance.now(); window.pageLag.push(now - last - 20); last = now; }, 20); window.pageLagStop = () => clearInterval(timer); return true;`);
      const mainFrom = Date.now();
      const took = await js(m, `const row = [...document.querySelectorAll("#notesView .notes-row")].find((each) => each.textContent.includes(${JSON.stringify(name)}));
        const started = performance.now();
        row.click();
        ${shownAfter(`document.querySelector('#notesView .notes-crumb[aria-current="page"]')?.textContent.includes(${JSON.stringify(name)}) && document.querySelector("#notesView .notes-editor-text")?.textContent.length > 0`)}
        return performance.now() - started;`);
      switches.push(took);
      const pageLate = await js(m, "window.pageLagStop(); return Math.max(0, ...window.pageLag);");
      const mainLate = Math.max(0, ...lags.filter((lag) => lag.at >= mainFrom).map((lag) => lag.late));
      tell(`switch to "${name}": ${ms(took)} (page late up to ${ms(pageLate)}, main process late up to ${ms(mainLate)})`);
    }
    tell(`main process during switches: ${calls.filter((call) => call.at >= switchFrom && call.ms > 20).map((call) => `${call.channel} ${call.ms} ms at +${call.at - switchFrom}`).join("; ") || "nothing slow"} (since launch ${switchFrom - launched} ms)`);
    return switches;
  };
  const switches = await switchAll();
  timed(Math.max(...switches) <= BUDGET.switchPage, `switching page takes at most ${ms(Math.max(...switches))} (median ${ms(quantile(switches, 0.5))}; budget ${BUDGET.switchPage} ms)`);

  // ---- The page of 5,000 blocks ---------------------------------------------------------------
  const bigOpen = await js(m, `const row = [...document.querySelectorAll("#notesView .notes-row")].find((each) => each.textContent.includes(${JSON.stringify(made.bigTitle)}));
    const started = performance.now();
    row.click();
    ${shownAfter(`document.querySelector('#notesView .notes-crumb[aria-current="page"]')?.textContent.includes(${JSON.stringify(made.bigTitle)}) && document.querySelector("#notesView .notes-editor-text")?.childElementCount >= 5000`)}
    return performance.now() - started;`);
  tell(`open the 5,000-block page: ${ms(bigOpen)}`);
  timed(bigOpen <= BUDGET.bigPage, `opening the 5,000-block page takes ${ms(bigOpen)} (budget ${BUDGET.bigPage} ms)`);
  const visibility = await js(m, `const first = document.querySelector("#notesView .notes-editor-text > *");
    return getComputedStyle(first).contentVisibility;`);
  check(visibility === "auto", `blocks off the screen skip layout (content-visibility: ${visibility})`);

  // Steady typing: an English key straight after another. The rest is a
  // Japanese word from the IME, or the first key after a pause or a jump,
  // when the editor also catches up with the page around the caret.
  function typingWithin({ work, long }) {
    const english = (typed) => typed.length === 1 && typed < "\u0080";
    const isSteady = ([, typed, afterPause], at) => at > 0 && !afterPause && english(typed) && english(work[at - 1][1]);
    const steady = work.filter(isSteady).map(([took]) => took);
    const other = work.filter((entry, at) => !isSteady(entry, at)).map(([took]) => took);
    const p95 = steady.length ? quantile(steady, 0.95) : NaN;
    const slowest = Math.max(...other);
    return { steady, other, p95, slowest };
  }

  // Work per key: the input's handling plus layout, at the end and at the top.
  async function keyWork(where) {
    await js(m, `const text = document.querySelector("#notesView .notes-editor-text");
      text.focus();
      return true;`);
    await press(m, where === "end" ? "End" : "Home", 2);
    await delay(1000);
    await js(m, `window.keyWork = [];
      window.longTasks = [];
      const channel = new MessageChannel();
      let started = 0;
      let typed = "";
      let lastInput = 0;
      let afterPause = false;
      channel.port1.onmessage = () => { void document.body.offsetHeight; window.keyWork.push([performance.now() - started, typed, afterPause]); };
      window.keyListener?.();
      const listener = (event) => {
        started = performance.now();
        afterPause = started - lastInput > 500;
        lastInput = started;
        typed = event.data || "";
        channel.port2.postMessage(0);
      };
      document.addEventListener("beforeinput", listener, true);
      window.keyListener = () => document.removeEventListener("beforeinput", listener, true);
      window.longObserver?.disconnect();
      window.longObserver = new PerformanceObserver((list) => list.getEntries().forEach((entry) => window.longTasks.push(entry.duration)));
      window.longObserver.observe({ type: "longtask" });
      return true;`);
    // A learner's typing: English a key at a time, Japanese a word at a time
    // from the IME. Each key after the page has drawn its last frame (as the
    // editor was measured when it was chosen), with pauses long enough for
    // the page to save between sentences: typing goes on while it saves.
    for (const sentence of TYPED) {
      for (const piece of sentence) {
        await type(m, piece);
        await js(m, "await new Promise((resolve) => { requestAnimationFrame(() => setTimeout(resolve, 0)); setTimeout(resolve, 200); }); return true;");
      }
      await delay(900);
    }
    return js(m, `window.keyListener();
      window.longObserver.disconnect();
      return { work: window.keyWork, long: window.longTasks };`);
  }
  for (const where of ["end", "top"]) {
    const { work, long } = await keyWork(where);
    const { steady, other, p95, slowest } = typingWithin({ work, long });
    tell(`typing at the ${where}: ${work.map(([took, typed]) => `${typed}:${took.toFixed(0)}`).join(" ")}`);
    tell(`steady keys at the ${where}: median ${(steady.length ? quantile(steady, 0.5) : NaN).toFixed(1)} ms, p95 ${p95.toFixed(1)} ms; words and first keys up to ${ms(slowest)}; long tasks ${long.map((value) => Math.round(value)).join(", ") || "none"}`);
    timed(steady.length >= 50 && p95 <= BUDGET.key, `typing at the ${where} of the 5,000-block page: work per key p95 ${p95.toFixed(1)} ms (budget ${BUDGET.key} ms)`);
    timed(other.length >= 8 && slowest <= BUDGET.input, `a Japanese word, or the first key after a pause, takes at most ${ms(slowest)} there (budget ${BUDGET.input} ms)`);
    timed(!long.some((value) => value > BUDGET.saveBlock), `saving while typing at the ${where} never holds the page more than ${BUDGET.saveBlock} ms (longest ${long.length ? ms(Math.max(...long)) : "none"})`);
  }
  const saved = await until(() => {
    const id = made.bigId;
    const page = JSON.parse(fs.readFileSync(path.join(process.env[PROFILE_ENV], "notes", "pages", `${id}.json`), "utf8"));
    const words = JSON.stringify(page.doc);
    return words.includes("でんしゃ home and read a ほん.") ? page.doc.content.length : null;
  }, "the big page saved", 10000).catch(() => null);
  check(saved >= 5000, `the typing was saved, every block kept (${saved})`);

  // ---- Far blocks still work as blocks --------------------------------------------------------
  // Find in page reaches a block that was never laid out.
  await js(m, `document.querySelector("#notesView .notes-scroll").scrollTop = 0; return true;`);
  const found = await new Promise((resolve) => {
    const done = (event, result) => {
      if (!result.finalUpdate) return;
      m.removeListener("found-in-page", done);
      resolve(result.matches);
    };
    m.on("found-in-page", done);
    m.findInPage("とおいところ");
    setTimeout(() => resolve(-1), 5000);
  });
  m.stopFindInPage("keepSelection");
  check(found === 1, `find in page reaches a far block (${found} match)`);

  // Going there: the block comes into view and takes the caret.
  const far = await js(m, `const block = [...document.querySelectorAll("#notesView .notes-editor-text > p")].find((each) => each.textContent === ${JSON.stringify(FAR_MARKER)});
    block.scrollIntoView({ block: "center" });
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const box = block.getBoundingClientRect();
    const view = document.querySelector("#notesView .notes-scroll").getBoundingClientRect();
    return { x: box.right - 4, y: box.top + box.height / 2, inView: box.top >= view.top && box.bottom <= view.bottom, height: box.height };`);
  check(far.inView && far.height > 10, `scrolling to a far block shows it, laid out (${Math.round(far.height)} px high)`);
  await cdp(m, "Input.dispatchMouseEvent", { type: "mousePressed", x: far.x, y: far.y, button: "left", clickCount: 1 });
  await cdp(m, "Input.dispatchMouseEvent", { type: "mouseReleased", x: far.x, y: far.y, button: "left", clickCount: 1 });
  await delay(200);
  await type(m, "!");
  await delay(200);
  const typedFar = await js(m, `return [...document.querySelectorAll("#notesView .notes-editor-text > p")].some((each) => each.textContent === ${JSON.stringify(`${FAR_MARKER}!`)});`);
  check(typedFar, "a click in a far block puts the caret there, and typing lands in it");

  // The caret keeps its place moving through blocks that were skipped.
  await press(m, "Home", 2);
  await delay(200);
  const top = await js(m, `const scroller = document.querySelector("#notesView .notes-scroll");
    const first = document.querySelector("#notesView .notes-editor-text > *");
    const box = first.getBoundingClientRect();
    return { scrolled: scroller.scrollTop, firstShown: box.top >= scroller.getBoundingClientRect().top - 1, top: box.top, view: scroller.getBoundingClientRect().top };`);
  tell(`Ctrl+Home: ${JSON.stringify(top)}`);
  check(top.firstShown, `Ctrl+Home brings the first block into view (${Math.round(top.top - top.view)} px below the top of the page view)`);
  await press(m, "End", 2);
  await delay(300);
  for (let at = 0; at < 3; at += 1) await press(m, "ArrowUp");
  await type(m, "#");
  await delay(200);
  const moved = await js(m, `const blocks = [...document.querySelectorAll("#notesView .notes-editor-text > *")];
    const at = blocks.findIndex((each) => each.textContent.includes("#"));
    const box = blocks[at]?.getBoundingClientRect();
    const view = document.querySelector("#notesView .notes-scroll").getBoundingClientRect();
    return { at, count: blocks.length, inView: Boolean(box) && box.bottom > view.top && box.top < view.bottom };`);
  check(moved.at >= moved.count - 6 && moved.inView, `Ctrl+End then up three lines types near the end, in view (block ${moved.at + 1} of ${moved.count})`);

  // ---- Search ---------------------------------------------------------------------------------
  // Once every page is read in, each search answers quickly.
  await until(() => js(m, `const input = document.querySelector(".notes-find input");
    if (!input) {
      notesArea.search();
      return false;
    }
    input.value = "とおいところ";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return document.querySelectorAll('.notes-find [role="option"]').length > 0;`), "every page read for search", 60000);
  const searchAll = async () => {
    const searches = [];
    for (const query of ["のりかえ", "polite form", "Practice", "えいが", "zzzz", "食べる", "kanji to review", "Questions about"]) {
      const took = await js(m, `const input = document.querySelector(".notes-find input");
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
        const before = document.querySelector(".notes-find [role=listbox], .notes-find-list")?.textContent;
        const started = performance.now();
        input.value = ${JSON.stringify(query)};
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
        return performance.now() - started;`);
      searches.push(took);
      tell(`search "${query}": ${ms(took)}`);
    }
    return searches;
  };
  const searches = await searchAll();
  timed(Math.max(...searches) <= BUDGET.search, `search over 2,000 pages answers within ${ms(Math.max(...searches))} (budget ${BUDGET.search} ms)`);
  await press(m, "Escape");

  // ---- Pictures --------------------------------------------------------------------------------
  // The tidy-up a few seconds after start-up keeps every picture in use.
  await delay(9000);
  const kept = fs.readdirSync(path.join(process.env[PROFILE_ENV], "notes", "attachments")).length;
  check(kept === made.pictureNames.length, `all ${made.pictureNames.length} pictures are kept by the tidy-up (${kept})`);
}

app.whenReady()
  .then(run)
  .catch((error) => check(false, `ran to the end: ${error.stack || error}`))
  .finally(() => setTimeout(() => app.quit(), 300));
