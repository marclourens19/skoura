"use strict";

// A learner taking the whole Kanji course in the real app, on a moving clock:
// node tests/run-kanji-walkthrough.js [accuracy] [sessions per day] [--show] [--pace=ms] [--skip=share]
// --show opens the window to watch, --pace waits that many ms after each
// step, and --skip leaves out that share of days (plus the odd longer break).
// Every lesson page is opened, every review is typed into the quiz box, and
// each answer is right with the given chance (0.875 by default). It reports
// how many days each level, all kanji Known and every item Known take, and
// anything wrong on the way: text such as "undefined" or raw {r:…} markup on
// a page, a right answer the quiz refuses, a wrong one it takes, or a
// renderer error. Not part of npm test: it takes several minutes.

const path = require("path");
const { pathToFileURL } = require("url");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("disable-software-rasterizer");
app.commandLine.appendSwitch("no-sandbox");
useIsolatedProfile(app, "kanji-walkthrough");

const accuracy = Number(process.argv.find((arg) => /^0?\.\d+$/.test(arg)) || 0.875);
const sessions = Number(process.argv.find((arg) => /^[1-4]$/.test(arg)) || 2);
const option = (name, fallback) => { const arg = process.argv.find((item) => item.startsWith(`--${name}=`)); return arg ? Number(arg.split("=")[1]) : fallback; };
const show = process.argv.includes("--show");
// --keep leaves the finished course open (on the run's last day) to explore,
// until the window is closed.
const keep = process.argv.includes("--keep");
const pace = option("pace", 0);
const skipShare = option("skip", 0);

async function run() {
  const window = new BrowserWindow({ show, width: 1280, height: 860, title: "Skoura · Kanji course run-through", webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const errors = [];
  window.webContents.on("console-message", (event) => {
    if (event.level === "error") { errors.push(event.message); process.stdout.write(`RENDERER ERROR: ${event.message}
`); }
    else if (String(event.message).startsWith("[walk]")) process.stdout.write(`${event.message.slice(7)}\n`);
  });
  await window.loadURL(`${pathToFileURL(path.resolve(__dirname, "../src/index.html")).href}?view=dashboard`);
  await new Promise((resolve) => setTimeout(resolve, 200));

  const report = await window.webContents.executeJavaScript(`
    (async () => {
      const ACCURACY = ${accuracy};
      const PACE = ${pace};
      const SKIP = ${skipShare};
      const HOURS = ${JSON.stringify(sessions === 1 ? [19] : sessions === 3 ? [8, 14, 20] : sessions === 4 ? [7, 12, 17, 21] : [8, 20])};
      const DAY = 86400000;
      const start = new Date(2027, 0, 4, 0, 0).getTime();
      let fake = start;
      Date.now = () => fake;
      let seed = 12345;
      const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
      const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
      // With a pace, each step waits so the page can be watched.
      const step = () => new Promise((resolve) => setTimeout(resolve, PACE));
      const banner = document.createElement("div");
      banner.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:99999;padding:8px 14px;border-radius:12px;background:rgba(20,20,30,.85);color:#fff;font:600 13px system-ui;pointer-events:none";
      if (PACE) document.body.append(banner);
      const setBanner = (text) => { banner.textContent = text; };
      const waitFor = async (check, message) => {
        for (let guard = 0; guard < 400; guard += 1) { if (check()) return; await new Promise((resolve) => setTimeout(resolve, 10)); }
        throw new Error(message);
      };
      const log = (text) => console.log("[walk] " + text);
      const problems = new Map();
      const problem = (kind, detail) => {
        const key = kind + ": " + detail;
        if (!problems.has(key)) log("PROBLEM " + key);
        problems.set(key, (problems.get(key) || 0) + 1);
      };
      const BAD_TEXT = /undefined|NaN|\\[object|\\{(?:r|k|rd):|null\\b/;
      const checkText = (where, root) => {
        const text = root?.innerText || "";
        const bad = text.match(BAD_TEXT);
        if (bad) problem("bad text", where + " shows " + JSON.stringify(text.slice(Math.max(0, bad.index - 40), bad.index + 40)));
      };

      document.querySelector("#kanjiNav").click();
      await waitFor(() => window.KanjiHome && document.querySelector("#kanjiHomeStartLessons"), "Kanji Home did not draw");
      const course = KanjiHome.course;
      const stats = { lessons: 0, reviews: 0, questions: 0, wrong: 0, lessonPages: 0 };
      const firstDay = { level: {}, allLessons: 0, kanjiKnown: 0, allKnown: 0 };
      const seen = new Set();

      const home = async () => {
        const back = document.querySelector("#kanjiSummaryHome");
        if (back) back.click();
        KanjiHome.render();
        await tick();
        const done = document.querySelector("#kanjiLevelUpDone");
        if (done) { checkText("level-up card", done.closest("section") || done.parentElement); done.click(); await tick(); }
      };

      // One quiz to the end. Each question is right with the chance ACCURACY;
      // a right answer must be marked right, a wrong one wrong.
      const takeQuiz = async (kind) => {
        for (let guard = 0; KanjiHome.screen() === "quiz" && guard < 4000; guard += 1) {
          const question = KanjiHome.question();
          const item = course.byId.get(question.id);
          const answers = KanjiSrs.answersFor(item);
          const right = random() < ACCURACY;
          const input = document.querySelector("#kanjiQuizInput");
          // A learner types the meaning without its bracketed example: "person
          // from a country", not "person from a country (日本人)".
          const typedMeaning = answers.meanings[0].split(";")[0].replace(/\\s*\\([^)]*\\)/g, "").trim();
          input.value = right ? (question.ask === "meaning" ? typedMeaning : answers.readings[0]) : (question.ask === "meaning" ? "xylophone" : "ぬぬ");
          document.querySelector(".kh-quiz-form").requestSubmit();
          await tick();
          await step();
          stats.questions += 1;
          if (!right) stats.wrong += 1;
          const marked = input.classList.contains("is-correct") ? "correct" : input.classList.contains("is-wrong") ? "wrong" : "other";
          if (right && marked !== "correct") problem("right answer refused", (item.text || item.character) + " " + question.ask + " " + JSON.stringify(input.value) + " → " + marked + " " + JSON.stringify(document.querySelector("#kanjiQuizFeedback")?.innerText || ""));
          if (!right && marked !== "wrong") problem("wrong answer taken", (item.text || item.character) + " " + question.ask);
          checkText(kind + " question", document.querySelector("#kanjiHomePage"));
          document.querySelector(".kh-quiz-form").requestSubmit();
          await tick();
        }
        if (KanjiHome.screen() === "quiz") problem("stuck", kind + " quiz never ended");
        checkText(kind + " summary", document.querySelector("#kanjiHomePage"));
      };

      const takeLessons = async () => {
        for (let guard = 0; guard < 20; guard += 1) {
          await home();
          const button = document.querySelector("#kanjiHomeStartLessons");
          if (!button || button.disabled) return;
          button.click();
          await tick();
          if (KanjiHome.screen() !== "lesson") return;
          for (let pages = 0; KanjiHome.screen() === "lesson" && pages < 200; pages += 1) {
            const title = document.querySelector("#kanjiLessonTitle")?.textContent || "";
            const glyph = document.querySelector(".kh-lesson-hero-text")?.textContent || "";
            const page = document.querySelector("#kanjiHomePage");
            checkText("lesson " + glyph + " " + title, page);
            if (!seen.has(glyph)) {
              seen.add(glyph);
              const text = page.innerText;
              if (!title.trim()) problem("lesson", glyph + " has no title");
              if (/No course words use this kanji yet/.test(text)) problem("lesson", glyph + " lists no words");
            }
            stats.lessonPages += 1;
            document.querySelector("#kanjiLessonNext").click();
            await tick();
            await step();
          }
          await takeQuiz("lesson");
          stats.lessons = Object.keys(kanjiData.srs.items).length;
        }
      };

      let breakDays = 0;
      const skipped = [];
      for (let day = 0; day < 500; day += 1) {
        // Skipped days: a share of single days, and now and then a longer break.
        if (breakDays > 0) { breakDays -= 1; skipped.push(day + 1); continue; }
        if (SKIP && day > 0 && random() < SKIP) {
          if (random() < 0.15) breakDays = 2 + Math.floor(random() * 4);
          skipped.push(day + 1);
          log("day " + (day + 1) + ": skipped" + (breakDays ? " (a " + (breakDays + 1) + "-day break)" : ""));
          continue;
        }
        for (const hour of HOURS) {
          const known = KanjiSrs.courseStatus(course, kanjiData.srs);
          setBanner("Day " + (day + 1) + " · " + String(hour).padStart(2, "0") + ":00 · level " + KanjiSrs.currentLevel(course, kanjiData.srs) + " · " + known.kanjiKnown + "/" + known.kanjiTotal + " kanji Known · " + stats.questions + " answers · " + (stats.questions ? Math.round(100 - (100 * stats.wrong) / stats.questions) : 0) + "% right");
          fake = start + day * DAY + hour * 3600000 + 10 * 60000;
          await home();
          checkText("home", document.querySelector("#kanjiHomePage"));
          const reviews = document.querySelector("#kanjiHomeStartReviews");
          if (reviews && !reviews.disabled) {
            const due = KanjiSrs.dueReviews(course, kanjiData.srs, fake).length;
            reviews.click();
            await tick();
            await takeQuiz("review");
            stats.reviews += due;
          }
          await takeLessons();
          const level = KanjiSrs.currentLevel(course, kanjiData.srs);
          if (!firstDay.level[level]) { firstDay.level[level] = day + 1; log("day " + (day + 1) + ": level " + level); }
        }
        const status = KanjiSrs.courseStatus(course, kanjiData.srs);
        if (status.allLearned && !firstDay.allLessons) { firstDay.allLessons = day + 1; log("day " + (day + 1) + ": every lesson taken"); }
        if (status.kanjiKnown === status.kanjiTotal && !firstDay.kanjiKnown) { firstDay.kanjiKnown = day + 1; log("day " + (day + 1) + ": all " + status.kanjiTotal + " kanji Known"); }
        if (status.learned && !firstDay.learned) { firstDay.learned = day + 1; log("day " + (day + 1) + ": N5 learned (90% of items Known)"); }
        if (status.allKnown && !firstDay.allKnown) { firstDay.allKnown = day + 1; log("day " + (day + 1) + ": every item Known"); break; }
        if ((day + 1) % 20 === 0) log("day " + (day + 1) + ": " + status.known + "/" + status.total + " items Known, " + status.kanjiKnown + " kanji Known, " + stats.questions + " questions so far");
      }
      const saved = JSON.parse(localStorage.getItem(KANJI_PRACTICE_KEY) || "{}").srs || {};
      const log2 = Object.values(saved.log || {});
      return {
        accuracy: ACCURACY,
        skippedDays: skipped.length,
        hours: HOURS,
        firstDay,
        stats: { ...stats, itemsTotal: course.items.length, studyDays: log2.length, itemAccuracy: log2.reduce((s, r) => s + r.correct, 0) / Math.max(1, log2.reduce((s, r) => s + r.reviews, 0)) },
        problems: [...problems.entries()]
      };
    })()
  `);
  report.rendererErrors = [...new Set(errors)].slice(0, 20);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  // A watched run leaves the finished Home up for a moment.
  if (keep) {
    await window.webContents.executeJavaScript(`(async () => {
      document.querySelector("#kanjiSummaryHome")?.click();
      KanjiHome.render();
      document.querySelector("#kanjiLevelUpDone")?.click();
      KanjiHome.render();
      document.querySelector("#kanjiHomeScroll")?.scrollTo(0, 0);
      return true;
    })()`);
    window.setTitle("Skoura · after the full Kanji course (close to finish)");
    window.show();
    await new Promise((resolve) => window.on("closed", resolve));
  } else if (show) await new Promise((resolve) => setTimeout(resolve, 20000));
  app.exit(0);
}

app.whenReady().then(run).catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
