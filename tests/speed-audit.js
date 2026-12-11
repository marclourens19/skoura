"use strict";

// Skoura stays quick for a learner with ten years of study
// (support/ten-year-learner.js), in the real app on a throwaway profile.
//
// It counts work instead of timing it, so a hot or busy computer gives the
// same answer as a cool one. For each action (start-up, the first and a
// later visit to every section, rating a Vocab card, answering a kana,
// ticking a Today task) it counts:
//   parses / stringifies  whole records read or written as text (JSON of
//                         10,000 characters or more)
//   stored                characters written to the page's storage
//   sent                  characters sent to the main process to be saved
//   layouts               layouts the page did (the window is hidden, so
//                         nearly all of them were forced by the code)
//   formatters            date formatters made (Intl.DateTimeFormat, and
//                         Date's toLocale… calls, which make one each time)
//   scripts               feature code loaded, in KB
// Long tasks (over 50 ms) are printed, not failed: they are times.
//
// The budgets below are what Skoura does today. A change that does more
// work than its budget fails; a change that does less should lower it.
// --print shows the table only.
//
// Run: npm run test:speed (tests/run-speed-audit.js, which allows it ten
// minutes); it is the last part of npm test.

const fs = require("fs");
const path = require("path");
const { app, BrowserWindow } = require("electron");
const { PROFILE_ENV } = require("./support/electron-profile");
const { seedTenYearLearner } = require("./support/ten-year-learner");
const { check, delay, until, js, cdp, start, report } = require("./support/notes-app");

// What each action does today, on the ten-year learner:
//   [parses, stringifies, stored, sent, layouts, formatters, scripts KB]
// Counts must not grow at all; characters may grow 5% (the data shifts a
// little with the date) and layouts by 5 or 30%, whichever is more (a
// frame lands in the count now and then, more often on busy pages).
const MEASURED = {
  // index.html's scripts and those Today loads as it is first drawn: Today
  // draws Vocab's and Kanji's lines from today-summary.js, so neither
  // section loads, nor speech's clip lists or Kanji's stroke order.
  // (2 KB of it sends only the records that changed.)
  "start-up": [null, null, null, null, null, null, 1319],
  "dashboard (first)": [0, 0, 0, 0, 1, 15, 0],
  // Sections that speak load the clip lists on their first visit.
  "kana (first)": [0, 0, 0, 0, 2, 0, 627],
  "vocab (first)": [0, 0, 0, 0, 4, 10, 1901],
  // Kanji's first visit tidies its record once and saves it.
  "kanji (first)": [1, 1, 207379, 207379, 4, 14, 305],
  // Grammar's lessons load on its first visit (one JSON.parse).
  "grammar (first)": [1, 0, 0, 0, 4, 0, 2934],
  "reading (first)": [0, 0, 0, 0, 2, 0, 0],
  "exam (first)": [0, 0, 0, 0, 4, 0, 370],
  // Notes draws its page list over a few frames, each moving a scroll bar.
  // (9 KB of it reads a picture's size before decoding it and keeps the
  // notebook within what the store saves.)
  "notes (first)": [0, 0, 0, 0, 15, 0, 1606],
  "profile (first)": [3, 0, 0, 0, 4, 6, 0],
  "dashboard (again)": [0, 0, 0, 0, 1, 15, 0],
  "kana (again)": [0, 0, 0, 0, 1, 0, 0],
  "vocab (again)": [0, 0, 0, 0, 2, 5, 0],
  "kanji (again)": [0, 0, 0, 0, 2, 14, 0],
  "grammar (again)": [0, 0, 0, 0, 2, 0, 0],
  "reading (again)": [0, 0, 0, 0, 1, 0, 0],
  "exam (again)": [0, 0, 0, 0, 2, 0, 0],
  "notes (again)": [0, 0, 0, 0, 14, 0, 0],
  "profile (again)": [3, 0, 0, 0, 2, 1, 0],
  // The kept deck record is written once with the save that follows; the
  // third rating also ticks Today's Vocab task. A save sends only the
  // records that changed (it sent all 8.1M characters before).
  "vocab rating": [0, 2, 5060418, 5060418, 2, 16, 0],
  "daily snapshot": [4, 2, 2774705, 2774705, 0, 0, 0],
  // Kanji saves when an item's last question is answered, which depends on
  // the order the questions come in.
  "kanji answer": [0, 1, 211080, 211080, 4, 0, 0],
  "kana answer": [0, 0, 341, 341, 3, 0, 0],
  "today tick": [0, 1, 2681054, 2681054, 1, 16, 0],
  "today untick": [0, 1, 2680842, 2680842, 16, 15, 0]
};
const MEASURES = ["parses", "stringifies", "stored", "sent", "layouts", "formatters", "scripts"];
const BUDGET = Object.fromEntries(Object.entries(MEASURED).map(([action, values]) => [action, Object.fromEntries(
  values.map((value, index) => [MEASURES[index], value]).filter(([, value]) => value !== null).map(([measure, value]) => [
    measure,
    measure === "stored" || measure === "sent" ? Math.ceil(value * 1.05) : measure === "layouts" ? Math.max(value + 5, Math.ceil(value * 1.3)) : value
  ]))]));
const printOnly = process.argv.includes("--print");
// --keys also lists, for each action, the stored keys it wrote.
const showKeys = process.argv.includes("--keys");
const SRC = path.join(__dirname, "..", "src");

const seeded = seedTenYearLearner(process.env[PROFILE_ENV]);
start();

// Counts in the page, from the first line of its own script on.
const COUNTERS = String.raw`(() => {
  if (window.__work) return true;
  const work = window.__work = { parses: 0, stringifies: 0, stored: 0, sent: 0, formatters: 0, longTasks: [], keys: {} };
  const BIG = 10000;
  const parse = JSON.parse;
  JSON.parse = function (text, ...rest) {
    if (typeof text === "string" && text.length >= BIG) work.parses += 1;
    return parse.call(this, text, ...rest);
  };
  const stringify = JSON.stringify;
  JSON.stringify = function (...args) {
    const text = stringify.apply(this, args);
    if (typeof text === "string" && text.length >= BIG) work.stringifies += 1;
    return text;
  };
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    work.stored += String(value).length;
    work.keys[key] = (work.keys[key] || 0) + String(value).length;
    return setItem.call(this, key, value);
  };
  const Format = Intl.DateTimeFormat;
  Intl.DateTimeFormat = new Proxy(Format, {
    construct(target, args) { work.formatters += 1; return Reflect.construct(target, args); },
    apply(target, self, args) { work.formatters += 1; return Reflect.apply(target, self, args); }
  });
  for (const name of ["toLocaleDateString", "toLocaleTimeString", "toLocaleString"]) {
    const original = Date.prototype[name];
    Date.prototype[name] = function (...args) { work.formatters += 1; return original.apply(this, args); };
  }
  new PerformanceObserver((list) => list.getEntries().forEach((entry) => work.longTasks.push(Math.round(entry.duration))))
    .observe({ type: "longtask", buffered: true });
  return true;
})()`;

// What is sent to be saved is counted where the page builds it.
const COUNT_SENDS = String.raw`(() => {
  if (window.__sendsCounted) return true;
  window.__sendsCounted = true;
  const build = persistPayload;
  window.persistPayload = function () {
    const payload = build();
    window.__work.sent += Object.values(payload.changes || payload.data).reduce((sum, text) => sum + (text === null ? 0 : text.length), 0);
    return payload;
  };
  return true;
})()`;

const scriptKb = (sources) => Math.round(sources.reduce((sum, source) => {
  try { return sum + fs.statSync(path.join(SRC, source)).size; } catch { return sum; }
}, 0) / 1024);

app.whenReady().then(async () => {
  const main = await until(() => BrowserWindow.getAllWindows().find((win) => win.webContents.getURL().includes("index.html")), "Skoura's window");
  const page = main.webContents;
  // Counting starts before Skoura's own script runs.
  page.on("did-start-navigation", () => {});
  await cdp(page, "Page.enable");
  await cdp(page, "Page.addScriptToEvaluateOnNewDocument", { source: COUNTERS });
  page.reload();
  await delay(300);
  await until(() => !page.isLoading() && js(page, "return Boolean(document.getElementById('notesNav')) && Boolean(window.__work);"), "Skoura's page", 30000);
  await cdp(page, "Performance.enable");
  await js(page, "await window.desktop.setKeepRunningInTray(false); return true;");
  await until(() => js(page, "return document.getElementById('routineSetupDialog')?.open;"), "the Welcome", 4000).catch(() => {});
  await js(page, "document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close()); return true;");
  await js(page, `return ${COUNT_SENDS};`);
  // The 30-second background check (Anki, reminders, a new day) would land
  // in whichever action happens to be running then.
  await js(page, "clearInterval(automaticAnkiPollInterval); return true;");

  const layouts = async () => {
    const { metrics } = await cdp(page, "Performance.getMetrics");
    return metrics.find((metric) => metric.name === "LayoutCount").value;
  };
  const lazy = () => js(page, "return [...document.querySelectorAll('script[data-lazy-feature]')].map((script) => script.dataset.lazyFeature);");
  const rows = [];
  // Runs `code` in the page, waits for saves to go out (they wait 400 ms),
  // and records the work done meanwhile.
  async function measure(name, code, { settle = 300 } = {}) {
    // Work still waiting from the action before (a save waits 400 ms, the
    // daily snapshot 4 s) is done first, so it isn't counted here.
    await js(page, "flushStudySnapshot(); await flushPersistToDisk(); return true;");
    await delay(100);
    await js(page, "const work = window.__work; Object.assign(work, { parses: 0, stringifies: 0, stored: 0, sent: 0, formatters: 0, longTasks: [], keys: {} }); return true;");
    const scriptsBefore = new Set(await lazy());
    const layoutsBefore = await layouts();
    await js(page, code);
    await delay(settle);
    // A save the action started goes out now rather than when the hidden
    // window's slowed timers get to it, so it is always counted here.
    await js(page, "if (persistTimer !== null) await flushPersistToDisk(); return true;");
    const work = await js(page, "return { ...window.__work, longTasks: window.__work.longTasks.slice(), keys: { ...window.__work.keys } };");
    const loaded = (await lazy()).filter((source) => !scriptsBefore.has(source));
    const row = {
      name,
      parses: work.parses,
      stringifies: work.stringifies,
      stored: work.stored,
      sent: work.sent,
      layouts: (await layouts()) - layoutsBefore,
      formatters: work.formatters,
      scripts: scriptKb(loaded),
      loaded,
      longTasks: work.longTasks,
      keys: work.keys
    };
    rows.push(row);
    return row;
  }

  // ---- Start-up ------------------------------------------------------------------
  // index.html's scripts, and those Today loads as it is first drawn.
  await delay(1000);
  const startScripts = [...fs.readFileSync(path.join(SRC, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)].map((found) => found[1]);
  const startLazy = await lazy();
  rows.push({ name: "start-up", parses: null, stringifies: null, stored: null, sent: null, layouts: null, formatters: null,
    scripts: scriptKb([...startScripts, ...startLazy]), loaded: startLazy, longTasks: await js(page, "return window.__work.longTasks.slice();"),
    keys: Object.fromEntries(startLazy.map((source) => [source, scriptKb([source])])) });

  // ---- Every section, a first visit and a later one --------------------------------
  const sections = ["dashboard", "kana", "vocab", "kanji", "grammar", "reading", "exam", "notes", "profile"];
  const visit = (view) => `document.getElementById(${JSON.stringify(`${view}Nav`)}).click(); await new Promise((done) => setTimeout(done, 300)); document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()); return true;`;
  for (const round of ["first", "again"]) {
    for (const view of sections) {
      // From Today each time, so every visit starts the same way.
      if (view !== "dashboard") await js(page, visit("dashboard"));
      await delay(300);
      // Grammar's lessons load in the background as it opens; they count
      // toward the visit.
      const ready = view === "grammar" ? "for (let wait = 0; !window.GrammarLessonsController && wait < 100; wait += 1) await new Promise((done) => setTimeout(done, 50));" : "";
      await measure(`${view} (${round})`, visit(view).replace("return true;", `${ready} return true;`));
    }
  }

  // ---- Rating a Vocab card ----------------------------------------------------------
  await js(page, `${visit("vocab")}`);
  await js(page, "document.querySelector('#vocabDeckStudy').click(); await new Promise((done) => setTimeout(done, 300)); return true;");
  const due = await js(page, "return Boolean(document.querySelector('#vocabStudyCard'));");
  check(due, "the ten-year learner has Vocab cards due today");
  const press = (key) => `document.dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(key)}, bubbles: true }));`;
  for (let card = 0; card < 3 && due; card += 1) {
    await js(page, `${press(" ")} return true;`);
    await delay(200);
    await measure(`vocab rating ${card + 1}`, `${press("3")} return true;`);
  }
  // The daily snapshot a burst of answers leads to (it waits 4 s, then
  // measures every section).
  if (due) await measure("daily snapshot", "flushStudySnapshot(); return true;");
  await js(page, "document.querySelector('#vocabHeaderBack')?.click(); return true;");

  // ---- Answering a Kanji review -----------------------------------------------------
  await js(page, visit("kanji"));
  await js(page, "document.querySelector('#kanjiHomeStartReviews')?.click(); await new Promise((done) => setTimeout(done, 300)); return true;");
  const quizzing = await js(page, "return window.KanjiHome?.screen() === 'quiz';");
  check(quizzing, "the ten-year learner has Kanji reviews due today");
  for (let answer = 0; answer < 3 && quizzing; answer += 1) {
    // The right answer, then on to the next question.
    await measure(`kanji answer ${answer + 1}`, String.raw`
      const course = KanjiSrs.courseFor(window.KanjiFoundation.ENTRIES);
      const question = KanjiHome.question();
      const answers = KanjiSrs.answersFor(course.byId.get(question.id));
      const input = document.querySelector("#kanjiQuizInput");
      input.value = question.ask === "meaning" ? answers.meanings[0].split(";")[0].replace(/\s*\([^)]*\)/g, "").trim() : answers.readings[0];
      document.querySelector(".kh-quiz-form").requestSubmit();
      await new Promise((done) => setTimeout(done, 50));
      document.querySelector(".kh-quiz-form").requestSubmit();
      return true;`);
  }

  // ---- Answering a kana -------------------------------------------------------------
  await js(page, visit("kana"));
  await js(page, "document.querySelector('#kanaStart').click(); await new Promise((done) => setTimeout(done, 300)); return true;");
  const kanaReady = await js(page, "return typeof currentKana !== 'undefined' && Boolean(currentKana);");
  check(kanaReady, "a kana round starts");
  for (let answer = 0; answer < 3 && kanaReady; answer += 1) {
    await measure(`kana answer ${answer + 1}`, String.raw`
      const kana = currentKana;
      const typed = kana.answers.find((answer) => !kana.answers.some((other) => other !== answer && other.startsWith(answer))) || kana.answers[0];
      const input = document.querySelector("#answerInput");
      input.value = typed;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      return true;`);
  }
  await js(page, "document.querySelector('#kanaFocusExit, [data-focus-exit]')?.click(); return true;");

  // ---- Ticking a Today task ---------------------------------------------------------
  await js(page, visit("dashboard"));
  const task = await js(page, "return tasksForDate(localDateKey())[0]?.id || null;");
  check(task, "Today has the routine's tasks");
  if (task) {
    await measure("today tick", `setTaskComplete(${JSON.stringify(task)}, localDateKey(), true, { method: "manual", source: "manual" }); return true;`);
    await measure("today untick", `setTaskComplete(${JSON.stringify(task)}, localDateKey(), false); return true;`);
  }

  // ---- The table ----------------------------------------------------------------------
  const cell = (value, width) => String(value ?? "–").padStart(width);
  process.stdout.write(`\nTen-year learner: ${(seeded.characters / 1e6).toFixed(2)}M characters of study data\n\n`);
  process.stdout.write(`${"action".padEnd(18)}${cell("parses", 8)}${cell("strfy", 7)}${cell("stored", 11)}${cell("sent", 11)}${cell("layouts", 9)}${cell("fmts", 7)}${cell("KB", 6)}  long tasks (ms)\n`);
  for (const row of rows) {
    process.stdout.write(`${row.name.padEnd(18)}${cell(row.parses, 8)}${cell(row.stringifies, 7)}${cell(row.stored, 11)}${cell(row.sent, 11)}${cell(row.layouts, 9)}${cell(row.formatters, 7)}${cell(row.scripts, 6)}  ${row.longTasks.join(" ")}\n`);
  }
  process.stdout.write("\n");
  if (showKeys) {
    for (const row of rows) {
      const keys = Object.entries(row.keys).sort((a, b) => b[1] - a[1]).map(([key, size]) => `${key} ${size}`);
      if (keys.length) process.stdout.write(`${row.name}: ${keys.join(", ")}\n`);
    }
    process.stdout.write("\n");
  }

  // Start-up, Today and Profile use the course's summary, never Grammar's
  // lessons themselves (scripts/build-grammar-lessons.js).
  rows.filter((row) => /^(start-up|dashboard|profile)/.test(row.name)).forEach((row) => {
    check(!row.loaded.some((source) => /grammar-lessons-(data|checked)/.test(source)), `${row.name} loads no Grammar lessons`);
  });
  // Start-up and Today draw Vocab's and Kanji's lines from today-summary.js
  // (scripts/build-today-summary.js): neither section loads, nor speech's
  // clip lists or Kanji's stroke order, until a section that needs them opens.
  rows.filter((row) => /^(start-up|dashboard)/.test(row.name)).forEach((row) => {
    const heavy = row.loaded.filter((source) => /vocab-|kanji-(foundation|controller|home|practice|strokes)|n5-vocabulary|speech-audio|deck-/.test(source));
    check(!heavy.length, `${row.name} loads only what Today needs${heavy.length ? ` (also ${heavy.join(", ")})` : ""}`);
  });
  // A save sends only the records it changed: never more than was stored.
  rows.filter((row) => row.sent !== null).forEach((row) => {
    check(row.sent <= row.stored, `${row.name} sends only what changed (${row.sent} of ${row.stored} stored)`);
  });
  if (!printOnly) {
    for (const row of rows) {
      const budget = BUDGET[row.name.replace(/ \d+$/, "")];
      if (!budget) continue;
      for (const [measureName, limit] of Object.entries(budget)) {
        check(row[measureName] <= limit, `${row.name}: ${measureName} ${row[measureName]} (budget ${limit})`);
      }
    }
  }
  app.quit();
}).catch((error) => {
  process.stdout.write(`speed audit could not finish: ${error.stack || error}\n`);
  check(false, "the run finished");
  app.quit();
});

app.on("will-quit", () => report("Speed audit"));
