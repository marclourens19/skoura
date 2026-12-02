"use strict";

const assert = require("assert");
const path = require("path");
const { pathToFileURL } = require("url");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { ankiStatsFixture } = require("./support/anki-stats-fixture");

app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("no-sandbox");
useIsolatedProfile(app, "ui-audit");

async function run() {
  const window = new BrowserWindow({
    show: false,
    width: 1180,
    height: 760,
    backgroundThrottling: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  const url = `${pathToFileURL(path.resolve(__dirname, "../src/index.html")).href}?view=dashboard`;
  await window.loadURL(url);
  await window.webContents.executeJavaScript(`
    localStorage.setItem("japanese-accountability-v1", JSON.stringify({
      onboarded: true,
      tasks: [{
        id: "ui-routine-task",
        title: "Practise N5 Vocab for 10 Minutes",
        type: "vocab",
        date: "2020-01-01",
        repeat: "daily",
        durationMinutes: 10,
        notes: "1. Start this task and choose today's new words.",
        routinePreset: "steady",
        notificationEnabled: false,
        createdAt: 0
      }, {
        id: "ui-kana-task",
        title: "Kana speed drill",
        type: "kana",
        date: "2020-01-01",
        repeat: "daily",
        durationMinutes: 10,
        notes: "Practise the selected kana carefully.",
        log: { target: 10, unit: "minutes" },
        notificationEnabled: false,
        createdAt: 1
      }], completions: {}, notified: {}, logs: {},
      routine: { level: "N5", tier: "steady", knowsKana: true, usesAnki: false }
    }));
    localStorage.setItem("japanese-grammar-log-v1", JSON.stringify({ entries: [
      { id: "audit-1", pattern: "～ている", example: "日本語を勉強しています。", note: "An action in progress", source: "genki", confidence: "solid", createdAt: 1, updatedAt: 2 },
      { id: "audit-2", pattern: "～たい", example: "日本へ行きたいです。", note: "Something you want to do", source: "tae-kim", confidence: "fuzzy", createdAt: 1, updatedAt: 1 }
    ] }));
    // Enough completed lessons that every lesson opens.
    localStorage.setItem("japanese-grammar-lessons-v1", JSON.stringify({ version: 1, lessons: Object.fromEntries(
      ["wa-topic", "desu", "ka-question", "no-possession", "ko-so-a-do", "kore-kono", "koko-soko-asoko", "dare-no", "mo-also", "janai", "ne-yo", "o-go-prefix", "masu-masen", "verb-groups", "wo-object", "de-place", "ni-he", "time-ni", "masen-ka", "frequency", "word-order", "aru-iru", "position-words", "douyatte-kata", "counters"].map((id) => [id, { completed: true, attempts: 1, bestCorrect: 5, bestTotal: 5 }])
    ), units: Object.fromEntries(["first-sentences", "pointing-and-asking", "everyday-actions"].map((id) => [id, { attempts: 1, passed: true }])) }));
    localStorage.setItem("japanese-anki-stats-v1", ${JSON.stringify(JSON.stringify(ankiStatsFixture()))});    localStorage.setItem("kana-game-history-v1", JSON.stringify({ sessions: [
      { at: Date.now() - 86400000, answers: 20, correct: 16, incorrect: 4, totalResponseMs: 60000, script: "hiragana" },
      { at: Date.now(), answers: 25, correct: 23, incorrect: 2, totalResponseMs: 50000, script: "hiragana" }
    ] }));
  `);
  await window.reload();
  await new Promise((resolve) => setTimeout(resolve, 160));

  const sizes = [
    { name: "normal-light", width: 1180, height: 760, theme: "light", zoom: 1 },
    { name: "minimum-dark", width: 1000, height: 640, theme: "dark", zoom: 1 },
    { name: "large-text-light", width: 1180, height: 760, theme: "light", zoom: 1.4 }
  ];
  // "anki-stats-setup" is Anki Stats with nothing saved: the first-run setup
  // card and checklist instead of the weekly picture.
  const views = ["dashboard", "anki-stats", "anki-stats-sessions", "anki-stats-setup", "kana", "vocab", "grammar", "kanji", "profile", "settings"];
  const dialogs = [
    { name: "privacy", open: 'document.querySelector("#openPrivacy").click()' },
    { name: "task editor", open: 'showView("dashboard"); document.querySelector("#addTask").click()' },
    { name: "kanji detail", open: 'showView("kanji"); rendererControllers.get("kanji").setMode("library"); KanjiHome.openItemDetail(KanjiHome.course.byId.get(KanjiSrs.kanjiItemId("日")))' },
    { name: "vocab settings", open: 'showView("vocab"); setVocabMode("review"); document.querySelector("#vocabOpenSettings").click()' },
    { name: "vocab set picker", open: 'showView("vocab"); setVocabMode("practice"); openFoundationPicker()' },
    { name: "grammar dictionary entry", open: 'showView("grammar"); setGrammarMode("library"); openGrammarDetail("kono")' }
  ];
  // Grammar lessons: the lessons home with a locked unit, a unit page with
  // locked tiles and the test in the grid, each lesson page, a wrong answer
  // with its feedback, and the results. Each step runs after the last.
  const lessonScreens = [
    { name: "lesson library", run: `
      const shipped = window.__shippedLessons || window.GrammarLessonsData;
      window.__shippedLessons = shipped;
      window.GrammarLessonsData = { ...shipped, LESSONS: [...shipped.LESSONS, ...[4, 5, 6, 7, 8, 9].map((number) => ({
        ...shipped.LESSONS[0], id: "audit-" + number, order: 1000 + number, title: "Audit lesson " + number,
        // Three join Unit 1 and three have no unit, so both lock.
        unit: number < 7 ? shipped.LESSONS[0].unit : undefined
      }))] };
      GrammarLessonsController.showLibrary();
      if (!document.querySelector(".grammar-unit-card.is-locked")) throw new Error("no locked unit card");` },
    { name: "unit page", run: `
      GrammarLessonsController.showUnit("first-sentences");
      if (!document.querySelector(".grammar-lesson-tile.is-locked") || !document.querySelector(".grammar-unit-test")) throw new Error("no locked tile or unit test");` },
    { name: "lesson 1 page", run: `
      window.GrammarLessonsData = window.__shippedLessons;
      GrammarLessonsController.openLesson("ko-so-a-do");
      if (!document.querySelector(".grammar-lesson-distance")) throw new Error("no distance diagram");` },
    { name: "lesson quiz wrong answer", run: `
      GrammarLessonsController.takeQuiz("ko-so-a-do");
      const question = window.__shippedLessons.LESSONS.find((lesson) => lesson.id === "ko-so-a-do").practice.questions[0];
      [...document.querySelectorAll(".grammar-quiz-card .grammar-lesson-choice")].find((button) => Number(button.dataset.answerIndex) !== question.answer).click();
      if (!document.querySelector(".desktop-shell.is-focus-practice")) throw new Error("the quiz is not in focus mode");` },
    { name: "lesson quiz results", run: `
      for (const question of window.__shippedLessons.LESSONS.find((lesson) => lesson.id === "ko-so-a-do").practice.questions.slice(1)) {
        document.querySelector("#grammarQuizNext").click();
        document.querySelector('.grammar-quiz-card .grammar-lesson-choice[data-answer-index="' + question.answer + '"]').click();
      }
      document.querySelector("#grammarQuizNext").click();
      if (!document.querySelector(".grammar-quiz-summary .grammar-quiz-review-item")) throw new Error("results did not open with a review");` },
    { name: "practice particle", run: `
      const shipped = window.__shippedLessons || window.GrammarLessonsData;
      window.__shippedLessons = shipped;
      window.GrammarLessonsData = { ...shipped, LESSONS: shipped.LESSONS.map((lesson) => lesson.id === "masen-ka" ? { ...lesson, exercises: lesson.exercises.filter((exercise) => exercise.type === "particle") } : lesson) };
      if (!GrammarLessonsController.practise("masen-ka")) throw new Error("practice did not start");
      [...document.querySelectorAll(".grammar-practice-tile")].find((button) => button.textContent === "で").click();` },
    { name: "practice order", run: `
      const shipped = window.__shippedLessons || window.GrammarLessonsData;
      window.__shippedLessons = shipped;
      window.GrammarLessonsData = { ...shipped, LESSONS: shipped.LESSONS.map((lesson) => lesson.id === "masen-ka" ? { ...lesson, exercises: lesson.exercises.filter((exercise) => exercise.type === "order") } : lesson) };
      if (!GrammarLessonsController.practise("masen-ka")) throw new Error("practice did not start");
      [...document.querySelectorAll(".grammar-practice-bank .grammar-practice-tile")].reverse().forEach((button) => button.click());
      document.querySelector("#grammarPracticeCheck").click();` },
    { name: "practice fix", run: `
      const shipped = window.__shippedLessons || window.GrammarLessonsData;
      window.__shippedLessons = shipped;
      window.GrammarLessonsData = { ...shipped, LESSONS: shipped.LESSONS.map((lesson) => lesson.id === "masen-ka" ? { ...lesson, exercises: lesson.exercises.filter((exercise) => exercise.type === "fix") } : lesson) };
      if (!GrammarLessonsController.practise("masen-ka")) throw new Error("practice did not start");
      document.querySelector(".grammar-practice-part").click();
      document.querySelector(".grammar-quiz-card .grammar-lesson-choice").click();
      window.GrammarLessonsData = window.__shippedLessons;` },
    { name: "unit test", run: `
      if (!GrammarLessonsController.takeUnitTest("first-sentences")) throw new Error("the unit test is locked");
      document.querySelector(".grammar-quiz-card .grammar-lesson-choice, .grammar-quiz-card .grammar-practice-tile, .grammar-quiz-card .grammar-practice-part").click();` },
    { name: "lesson 2 page", run: 'GrammarLessonsController.openLesson("kore-kono");' },
    { name: "lesson 3 page", run: 'GrammarLessonsController.openLesson("koko-soko-asoko");' },
    { name: "topic lesson page", run: 'GrammarLessonsController.openLesson("wa-topic");' },
    { name: "desu lesson page", run: 'GrammarLessonsController.openLesson("desu");' },
    { name: "question lesson page", run: 'GrammarLessonsController.openLesson("ka-question");' },
    { name: "no lesson page", run: 'GrammarLessonsController.openLesson("no-possession");' },
    { name: "whose lesson page", run: 'GrammarLessonsController.openLesson("dare-no");' },
    { name: "also lesson page", run: 'GrammarLessonsController.openLesson("mo-also");' },
    { name: "polite verbs lesson page", run: 'if (!GrammarLessonsController.openLesson("masu-masen")) throw new Error("locked");' },
    { name: "verb groups lesson page", run: 'if (!GrammarLessonsController.openLesson("verb-groups")) throw new Error("locked");' },
    { name: "object lesson page", run: 'if (!GrammarLessonsController.openLesson("wo-object")) throw new Error("locked");' },
    { name: "place lesson page", run: 'if (!GrammarLessonsController.openLesson("de-place")) throw new Error("locked");' },
    { name: "destination lesson page", run: 'if (!GrammarLessonsController.openLesson("ni-he")) throw new Error("locked");' },
    { name: "time lesson page", run: 'if (!GrammarLessonsController.openLesson("time-ni")) throw new Error("locked");' },
    { name: "invitation lesson page", run: 'if (!GrammarLessonsController.openLesson("masen-ka")) throw new Error("locked");' },
    { name: "frequency lesson page", run: 'if (!GrammarLessonsController.openLesson("frequency")) throw new Error("locked");' },
    { name: "word order lesson page", run: 'if (!GrammarLessonsController.openLesson("word-order")) throw new Error("locked");' },
    { name: "existence lesson page", run: 'if (!GrammarLessonsController.openLesson("aru-iru")) throw new Error("locked");' },
    { name: "position lesson page", run: 'if (!GrammarLessonsController.openLesson("position-words")) throw new Error("locked");' },
    { name: "unit review lesson page", run: 'if (!GrammarLessonsController.openLesson("unit-review")) throw new Error("locked");' },
    { name: "negative lesson page", run: 'GrammarLessonsController.openLesson("janai");' },
    { name: "endings lesson page", run: 'GrammarLessonsController.openLesson("ne-yo");' }
  ];
  let checks = 0;

  for (const size of sizes) {
    window.webContents.setZoomFactor(size.zoom);
    window.setSize(size.width, size.height);
    await new Promise((resolve) => setTimeout(resolve, 80));
    for (const view of views) {
      // Each view switch is awaited: Vocab, Kanji, Anki Stats and Profile load
      // their code first, and a slow load that finished late would otherwise
      // hide the view measured after it.
      await window.webContents.executeJavaScript(`(async () => {
        if (document.querySelector("dialog[open]")) document.querySelector("dialog[open]").close();
        applyTheme(${JSON.stringify(size.theme)});
        if (window.__savedAnkiSessions) {
          ankiStatsStore.replaceFromHistory({ sessions: window.__savedAnkiSessions, total: window.__savedAnkiSessions.length });
          window.__savedAnkiSessions = null;
        }
        const view = ${JSON.stringify(view)};
        if (view === "anki-stats-setup") {
          window.__savedAnkiSessions = ankiStats.sessions;
          ankiStatsStore.replaceFromHistory({ sessions: [], total: 0 });
          await showView("anki-stats");
        } else if (view === "anki-stats-sessions") {
          await showView("anki-stats");
          document.querySelector("#ankiSessionList .anki-history-item").click();
        } else {
          await showView(view);
        }
        if (view === "grammar") setGrammarMode("log");
      })()`);
      await new Promise((resolve) => setTimeout(resolve, 80));
      if (view === "kanji") {
        await window.webContents.executeJavaScript(`(async () => {
          await showView("kanji");
          rendererControllers.get("kanji").setMode("home");
          await new Promise(requestAnimationFrame);
        })()`);
      }
      const metrics = await window.webContents.executeJavaScript(`(() => {
        const visible = (node) => {
          const style = getComputedStyle(node);
          return !node.classList.contains("sr-only")
            && style.display !== "none" && style.visibility !== "hidden" && node.getClientRects().length;
        };
        const panel = document.querySelector(".view-panel:not([hidden])");
        const panelRect = panel.getBoundingClientRect();
        // Shapes and text inside an inline SVG chart have no CSS box, so their
        // client and scroll widths are meaningless. The <svg> itself is checked.
        const insideSvg = (node) => node instanceof SVGElement && !(node instanceof SVGSVGElement);
        const overflowing = [...panel.querySelectorAll("*")].filter((node) =>
          visible(node) && !insideSvg(node) && node.scrollWidth > node.clientWidth + 2 && getComputedStyle(node).overflowX !== "auto"
        ).slice(0, 15).map((node) => ({
          tag: node.tagName, id: node.id, className: String(node.className).slice(0, 100),
          clientWidth: node.clientWidth, scrollWidth: node.scrollWidth
        }));
        const outside = [...panel.querySelectorAll("*")].filter((node) => {
          if (!visible(node)) return false;
          const rect = node.getBoundingClientRect();
          return rect.left < panelRect.left - 2 || rect.right > panelRect.right + 2;
        }).slice(0, 15).map((node) => {
          const rect = node.getBoundingClientRect();
          return { tag: node.tagName, id: node.id, className: String(node.className).slice(0, 100), left: rect.left, right: rect.right };
        });
        return {
          view: panel.id,
          rootScroll: { windowY: window.scrollY, documentTop: document.scrollingElement.scrollTop },
          desktopTop: document.querySelector(".desktop-shell").getBoundingClientRect().top,
          bodyScroll: { width: document.body.scrollWidth, height: document.body.scrollHeight },
          viewport: { width: innerWidth, height: innerHeight },
          panel: { width: panel.clientWidth, scrollWidth: panel.scrollWidth, height: panel.clientHeight, scrollHeight: panel.scrollHeight },
          overflowing,
          outside,
          sidebarItems: [...document.querySelectorAll(".sidebar-item")].map((node) => ({
            width: node.offsetWidth,
            height: node.offsetHeight,
            top: node.getBoundingClientRect().top,
            bottom: node.getBoundingClientRect().bottom
          })),
          accountGap: document.querySelector(".sidebar-bottom").getBoundingClientRect().top
            - document.querySelector("#kanjiNav").getBoundingClientRect().bottom,
          accountBottomSpace: innerHeight
            - document.querySelector("#openSettings").getBoundingClientRect().bottom,
          missingButtonTypes: [...document.querySelectorAll("button:not([type])")].length
        };
      })()`);
      const context = `${size.name} ${view}`;
      assert.ok(metrics.bodyScroll.width <= metrics.viewport.width, `${context}: document is wider than the window`);
      assert.ok(metrics.bodyScroll.height <= metrics.viewport.height, `${context}: document is taller than the window`);
      assert.ok(metrics.panel.scrollWidth <= metrics.panel.width, `${context}: view has horizontal overflow ${JSON.stringify({ panel: metrics.panel, overflowing: metrics.overflowing, outside: metrics.outside })}`);
      assert.deepEqual(metrics.overflowing, [], `${context}: child content is clipped horizontally ${JSON.stringify(metrics.overflowing)}`);
      assert.equal(metrics.missingButtonTypes, 0, `${context}: every button needs an explicit type`);
      assert.deepEqual(metrics.rootScroll, { windowY: 0, documentTop: 0 }, `${context}: the application shell moved with document focus`);
      assert.ok(Math.abs(metrics.desktopTop) <= 1, `${context}: fixed desktop shell is not anchored to the viewport`);
      assert.equal(new Set(metrics.sidebarItems.map((item) => item.width)).size, 1, `${context}: sidebar widths differ`);
      assert.equal(new Set(metrics.sidebarItems.map((item) => item.height)).size, 1, `${context}: sidebar heights differ`);
      assert.ok(metrics.sidebarItems.every((item) => item.top >= 0 && item.bottom <= metrics.viewport.height), `${context}: a navigation item is outside the viewport`);
      assert.ok(metrics.accountGap >= 0, `${context}: Account overlaps the Practice navigation`);
      assert.ok(metrics.accountBottomSpace >= 0 && metrics.accountBottomSpace <= 28, `${context}: Account is not anchored to the bottom (${metrics.accountBottomSpace}px)`);
      if (view.startsWith("anki-stats")) {
        const ankiState = await window.webContents.executeJavaScript(`({
          activity: !document.querySelector("#ankiActivity").hidden,
          journal: !document.querySelector("#ankiSessionsSection").hidden,
          recap: !document.querySelector("#ankiStatsDetail").hidden,
          setup: !document.querySelector("#ankiStatsSetup").hidden,
          checklist: !document.querySelector("#ankiStatsTroubleshoot").hidden
        })`);
        const expected = view === "anki-stats"
          ? { activity: true, journal: true, recap: false, setup: false, checklist: false }
          : view === "anki-stats-sessions"
            ? { activity: false, journal: false, recap: true, setup: false, checklist: false }
            : { activity: false, journal: false, recap: false, setup: true, checklist: true };
        assert.deepEqual(ankiState, expected, `${context}: Anki Stats showed the wrong state`);
        checks += 1;
      }
      if (view === "kanji") {
        // A Kanji practice round runs full window, as Kana's does: the
        // sidebar and Kanji header go, the focus bar stays on screen, the
        // prompt sits clear of it, the answer box is in view, and ending the
        // round brings the sidebar back.
        const kanjiFocus = await window.webContents.executeJavaScript(`(async () => {
          const frame = () => new Promise(requestAnimationFrame);
          // Two kanji learned in a lesson, chosen and started from the set up.
          const srsBefore = JSON.stringify(kanjiData.srs);
          KanjiSrs.LEVELS[0].slice(0, 2).forEach((character) => {
            kanjiData.srs.items[KanjiSrs.kanjiItemId(character)] = { stage: 1, dueAt: Date.now() + 3600000, learnedAt: 1, reviewedAt: 0, knownAt: 0, correct: 0, incorrect: 0 };
          });
          rendererControllers.get("kanji").setMode("practice");
          await frame();
          document.querySelector("#kanjiPracticeGroups [data-kanji-action='select']").click();
          document.querySelector("#kanjiPracticeStart").click();
          await frame();
          await frame();
          const bar = document.querySelector("#kanjiPracticeRound .kana-focus-header").getBoundingClientRect();
          const prompt = document.querySelector("#kanjiPracticePrompt").getBoundingClientRect();
          const answer = document.querySelector("#kanjiPracticeInput").getBoundingClientRect();
          const result = {
            sidebarGone: document.querySelector(".desktop-shell").classList.contains("is-focus-practice")
              && getComputedStyle(document.querySelector(".app-sidebar")).display === "none",
            headerGone: getComputedStyle(document.querySelector(".kanji-header")).display === "none",
            barOnScreen: bar.height > 0 && bar.top >= 0,
            promptClearance: prompt.top - bar.bottom,
            answerInView: answer.bottom <= innerHeight
          };
          document.querySelector("#kanjiPracticeEnd").click();
          await frame();
          kanjiData.srs = JSON.parse(srsBefore);
          saveKanjiData();
          rendererControllers.get("kanji").setMode("home");
          await frame();
          result.sidebarBack = !document.querySelector(".desktop-shell").classList.contains("is-focus-practice");
          return result;
        })()`);
        assert.equal(kanjiFocus.sidebarGone, true, `${context}: a Kanji practice round must hide the sidebar ${JSON.stringify(kanjiFocus)}`);
        assert.equal(kanjiFocus.headerGone, true, `${context}: a Kanji practice round must hide the Kanji header`);
        assert.equal(kanjiFocus.barOnScreen, true, `${context}: the Kanji focus bar is off screen`);
        assert.ok(kanjiFocus.promptClearance >= 8, `${context}: the Kanji prompt overlaps the focus bar (${kanjiFocus.promptClearance}px)`);
        assert.equal(kanjiFocus.answerInView, true, `${context}: the Kanji answer area is off screen`);
        // Home in each of its states: new, mid-course, a level-up waiting,
        // everything Known and everything Finished. Nothing is clipped and
        // every arrow button keeps its label on one line.
        const kanjiHomeStates = await window.webContents.executeJavaScript(`(async () => {
          const srsBefore = JSON.stringify(kanjiData.srs);
          const course = KanjiHome.course;
          const record = (stage) => ({ stage, dueAt: stage >= 9 ? 0 : Date.now() + (stage % 2 ? -1000 : 86400000), learnedAt: Date.now() - 86400000, reviewedAt: 0, knownAt: 0, correct: 1, incorrect: 0 });
          const states = {
            new: () => {},
            mid: (srs) => course.items.filter((item) => item.level === 1).forEach((item, index) => { srs.items[item.id] = record(1 + (index % 4)); }),
            levelUp: (srs) => { course.items.filter((item) => item.level === 1 && item.type !== "word").forEach((item) => { srs.items[item.id] = record(5); }); srs.levelSeen = 1; },
            known: (srs) => course.items.forEach((item, index) => { srs.items[item.id] = record(5 + (index % 3)); }),
            finished: (srs) => course.items.forEach((item) => { srs.items[item.id] = record(9); })
          };
          const results = {};
          for (const [name, fill] of Object.entries(states)) {
            const srs = KanjiSrs.emptySrs();
            srs.log[KanjiSrs.dateKey(Date.now())] = { reviews: name === "new" ? 0 : 4, correct: 3, lessons: 0 };
            fill(srs);
            kanjiData.srs = srs;
            KanjiHome.render();
            await new Promise(requestAnimationFrame);
            const mount = document.querySelector("#kanjiHomeMount");
            results[name] = {
              cards: mount.querySelectorAll(".kh-dashboard > .kh-card").length,
              clipped: [...mount.querySelectorAll("*")].filter((node) => node.getClientRects().length && !(node instanceof SVGElement)
                && node.scrollWidth > node.clientWidth + 2 && getComputedStyle(node).overflowX !== "auto")
                .map((node) => String(node.className).slice(0, 60)),
              // Buttons keep their own height: none stretches into empty space.
              tall: [...mount.querySelectorAll(".kh-arrow-button, .kh-locked-bar")].filter((node) => node.getClientRects().length && node.offsetHeight > 52)
                .map((node) => node.textContent + " " + node.offsetHeight),
              wrapped: [...mount.querySelectorAll(".kh-arrow-button > span")].filter((node) => node.getClientRects().length > 1 || node.offsetHeight > 26)
                .map((node) => node.textContent)
            };
          }
          kanjiData.srs = JSON.parse(srsBefore);
          saveKanjiData();
          KanjiHome.render();
          return results;
        })()`);
        Object.entries(kanjiHomeStates).forEach(([name, state]) => {
          assert.deepEqual(state.clipped, [], `${context}: Kanji Home (${name}) clips content ${JSON.stringify(state.clipped)}`);
          assert.deepEqual(state.wrapped, [], `${context}: Kanji Home (${name}) wraps a button label ${JSON.stringify(state.wrapped)}`);
          assert.deepEqual(state.tall, [], `${context}: Kanji Home (${name}) stretches a button ${JSON.stringify(state.tall)}`);
        });
        assert.equal(kanjiHomeStates.new.cards, kanjiHomeStates.mid.cards, `${context}: a new learner's Kanji Home shows every card`);
        // The header's controls (the tabs and the gear) stay together on one
        // row, as Grammar's do, however the header wraps.
        const kanjiHeaderRow = await window.webContents.executeJavaScript(`(() => {
          const tabs = document.querySelector("#kanjiView .kanji-mode-tabs").getBoundingClientRect();
          const gear = document.querySelector("#kanjiSettingsButton").getBoundingClientRect();
          return { tabsMiddle: Math.round(tabs.top + tabs.height / 2), gearMiddle: Math.round(gear.top + gear.height / 2), gearRight: gear.right, panelRight: document.querySelector("#kanjiView").getBoundingClientRect().right };
        })()`);
        assert.ok(Math.abs(kanjiHeaderRow.tabsMiddle - kanjiHeaderRow.gearMiddle) <= 4, `${context}: the Kanji gear wrapped away from the tabs ${JSON.stringify(kanjiHeaderRow)}`);
        assert.ok(kanjiHeaderRow.gearRight <= kanjiHeaderRow.panelRight + 1, `${context}: the Kanji gear is outside the page`);
        checks += 1;
        assert.equal(kanjiFocus.sidebarBack, true, `${context}: ending a Kanji round must bring the sidebar back`);
        checks += 6;
      }
      checks += 12;
    }

    // Vocab's home-frame tabs: My decks and the Dictionary (the Lessons and
    // Portfolio tabs were removed on 26 November 2026). Nothing is clipped or
    // leaves the page, buttons keep their own size with their label on one
    // line, the four tabs keep theirs on one line, and the only scroll box is
    // the page's own, drawn with Skoura's scrollbar.
    const vocabScreens = await window.webContents.executeJavaScript(`(async () => {
      // The screens draw synchronously and layout is read straight away, so
      // no frame waits: a hidden window's frames are slow.
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      await showView("vocab");
      const screens = {
        decks: () => setVocabMode("decks"),
        dictionary: () => setVocabMode("dictionary")
      };
      const results = {};
      for (const [name, open] of Object.entries(screens)) {
        open();
        const view = document.querySelector("#vocabView");
        const page = document.querySelector({ decks: "#vocabDecksPage", dictionary: "#vocabDictionaryPage" }[name]);
        const pageRect = page.getBoundingClientRect();
        const shown = [...page.querySelectorAll("*")].filter((node) => node.getClientRects().length && !(node instanceof SVGElement)
          && !node.classList.contains("sr-only"));
        const scroll = document.querySelector("#vocabHomeScroll");
        results[name] = {
          drawn: shown.length > 3,
          clipped: shown.filter((node) => node.scrollWidth > node.clientWidth + 2 && getComputedStyle(node).overflowX !== "auto")
            .map((node) => String(node.className).slice(0, 60)).slice(0, 8),
          outside: shown.filter((node) => {
            const rect = node.getBoundingClientRect();
            return rect.left < pageRect.left - 2 || rect.right > pageRect.right + 2;
          }).map((node) => String(node.className).slice(0, 60)).slice(0, 8),
          // A button is as wide as its label: never the whole width of a
          // wide row, and never taller than one line of text needs. The
          // exception is Grammar's own: a tile's start button.
          stretched: [...page.querySelectorAll("button")].filter((button) => button.getClientRects().length
            && !button.classList.contains("grammar-unit-open")
            // The next lesson's start button spans its tile, as Grammar's does.
            && !button.classList.contains("grammar-lesson-tile-start")
            && ((button.parentElement.clientWidth > 360 && button.offsetWidth >= button.parentElement.clientWidth - 2) || button.offsetHeight > 60))
            .map((button) => button.textContent.trim() + " " + button.offsetWidth + "x" + button.offsetHeight),
          wrappedButtons: [...page.querySelectorAll(".button, .grammar-text-button, .vh-back")].filter((button) => {
            const label = [...button.childNodes].find((child) => child.nodeType === 3 || child.tagName === "SPAN");
            if (!label) return false;
            const range = document.createRange();
            range.selectNodeContents(label);
            return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
          }).map((button) => button.textContent.trim()),
          wrappedTabs: [...view.querySelectorAll('[role="tab"]')].filter((tab) => {
            const range = document.createRange();
            range.selectNodeContents(tab);
            return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
          }).map((tab) => tab.textContent.trim()),
          scrollBoxes: shown.filter((node) => ["auto", "scroll"].includes(getComputedStyle(node).overflowY))
            .map((node) => String(node.className).slice(0, 60)),
          nativeScrollbar: getComputedStyle(scroll).scrollbarWidth !== "none",
          headerInPanel: document.querySelector(".vocab-page-header").getBoundingClientRect().right <= view.getBoundingClientRect().right + 1
        };
      }
      setVocabMode("decks");
      return results;
    })()`);
    Object.entries(vocabScreens).forEach(([name, state]) => {
      const where = `${size.name} Vocab ${name}`;
      assert.equal(state.drawn, true, `${where}: nothing was drawn`);
      assert.deepEqual(state.clipped, [], `${where}: content is clipped ${JSON.stringify(state.clipped)}`);
      assert.deepEqual(state.outside, [], `${where}: content leaves the page ${JSON.stringify(state.outside)}`);
      assert.deepEqual(state.stretched, [], `${where}: a button stretches ${JSON.stringify(state.stretched)}`);
      assert.deepEqual(state.wrappedButtons, [], `${where}: a button label wraps ${JSON.stringify(state.wrappedButtons)}`);
      assert.deepEqual(state.wrappedTabs, [], `${where}: a tab label wraps ${JSON.stringify(state.wrappedTabs)}`);
      assert.deepEqual(state.scrollBoxes, [], `${where}: a small box scrolls ${JSON.stringify(state.scrollBoxes)}`);
      assert.equal(state.nativeScrollbar, false, `${where}: the page shows a native scrollbar`);
      assert.equal(state.headerInPanel, true, `${where}: the header leaves the page`);
      checks += 9;
    });

    // Focus practice: every state of Kana fits the window, the Start button
    // and the answer area stay on screen, and the sidebar is gone only while
    // a round runs.
    const focusPractice = await window.webContents.executeJavaScript(`(async () => {
      const frame = () => new Promise(requestAnimationFrame);
      const inView = (node) => {
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.top >= -1 && rect.left >= -1
          && rect.bottom <= innerHeight + 1 && rect.right <= innerWidth + 1;
      };
      const clipped = (root) => [...root.querySelectorAll("*")].filter((node) => {
        const style = getComputedStyle(node);
        return node.getClientRects().length && !node.classList.contains("sr-only")
          && style.overflowX !== "auto" && node.scrollWidth > node.clientWidth + 2;
      }).map((node) => node.id || String(node.className).slice(0, 60)).slice(0, 8);
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      await showView("kana");
      await frame();
      const shell = document.querySelector(".desktop-shell");
      const setup = {
        start: inView(document.querySelector("#kanaStart")),
        gear: inView(document.querySelector("#kanaSettingsButton")),
        firstTile: inView(document.querySelector("#kanaTables .kana-cell")),
        clipped: clipped(document.querySelector("#kanaSetupPage"))
      };
      document.querySelector("#kanaSettingsButton").click();
      await frame();
      const panel = document.querySelector("#kanaSettingsPanel");
      const gearPanel = { inView: inView(panel), clipped: clipped(panel) };
      document.querySelector("#kanaSettingsButton").click();
      document.querySelector("#kanaStart").click();
      await frame();
      const practice = {
        focusMode: shell.classList.contains("is-focus-practice"),
        sidebarHidden: getComputedStyle(document.querySelector(".app-sidebar")).display === "none",
        prompt: inView(document.querySelector("#kanaPrompt")),
        input: inView(document.querySelector("#answerInput")),
        end: inView(document.querySelector("#kanaEndSession")),
        timer: inView(document.querySelector("#timerDisplay")),
        clipped: clipped(document.querySelector("#kanaPracticePage"))
      };
      const input = document.querySelector("#answerInput");
      input.value = "q";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await frame();
      const wrong = {
        reveal: inView(document.querySelector("#kanaReveal")),
        input: inView(document.querySelector("#answerInput")),
        clipped: clipped(document.querySelector("#kanaPracticePage"))
      };
      input.value = currentKana.answers[0];
      input.dispatchEvent(new Event("input", { bubbles: true }));
      selectedDirection = "romaji-kana";
      chooseKana();
      await frame();
      const choices = [...document.querySelectorAll("#choiceGrid .practice-choice")];
      const choice = { allInView: choices.length === 4 && choices.every(inView), clipped: clipped(document.querySelector("#kanaPracticePage")) };
      selectedDirection = "kana-romaji";
      document.querySelector("#kanaEndSession").click();
      await frame();
      const summary = {
        sidebarBack: !shell.classList.contains("is-focus-practice"),
        done: inView(document.querySelector("#kanaSummaryDone")),
        clipped: clipped(document.querySelector("#kanaSummaryPage"))
      };
      document.querySelector("#kanaSummaryDone").click();
      return { setup, gearPanel, practice, wrong, choice, summary };
    })()`);
    {
      const context = `${size.name} kana focus practice`;
      const { setup, gearPanel, practice, wrong, choice, summary } = focusPractice;
      assert.ok(setup.start && setup.gear && setup.firstTile, `${context}: setup controls are off screen ${JSON.stringify(setup)}`);
      assert.deepEqual(setup.clipped, [], `${context}: setup content is clipped`);
      assert.ok(gearPanel.inView, `${context}: the settings panel leaves the window`);
      assert.deepEqual(gearPanel.clipped, [], `${context}: settings panel content is clipped`);
      assert.ok(practice.focusMode && practice.sidebarHidden, `${context}: practice does not hide the sidebar`);
      assert.ok(practice.prompt && practice.input && practice.end && practice.timer, `${context}: practice controls are off screen ${JSON.stringify(practice)}`);
      assert.deepEqual(practice.clipped, [], `${context}: practice content is clipped`);
      assert.ok(wrong.reveal && wrong.input, `${context}: the corrected answer is off screen ${JSON.stringify(wrong)}`);
      assert.deepEqual(wrong.clipped, [], `${context}: wrong-answer state is clipped`);
      assert.ok(choice.allInView, `${context}: a choice answer is off screen`);
      assert.deepEqual(choice.clipped, [], `${context}: choice answers are clipped`);
      assert.ok(summary.sidebarBack && summary.done, `${context}: summary is off screen or kept focus mode ${JSON.stringify(summary)}`);
      assert.deepEqual(summary.clipped, [], `${context}: summary content is clipped`);
      checks += 13;
    }

    const levelMenuMetrics = await window.webContents.executeJavaScript(`(() => {
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      const trigger = document.querySelector("#levelTrigger");
      const menu = document.querySelector("#levelMenu");
      if (trigger.getAttribute("aria-expanded") !== "true") trigger.click();
      const sidebar = document.querySelector(".app-sidebar");
      const levelName = document.querySelector("#levelTriggerValue");
      const levelHint = document.querySelector("#levelTriggerHint");
      const menuRect = menu.getBoundingClientRect();
      const sidebarRect = sidebar.getBoundingClientRect();
      const edgeNode = document.elementFromPoint(
        Math.min(menuRect.right - 4, innerWidth - 2),
        menuRect.top + Math.min(18, menuRect.height / 2)
      );
      const metrics = {
        open: !menu.hidden && trigger.getAttribute("aria-expanded") === "true",
        sidebarOverflow: getComputedStyle(sidebar).overflow,
        sidebarRight: sidebarRect.right,
        menuRight: menuRect.right,
        viewportWidth: innerWidth,
        edgeVisible: edgeNode === menu || menu.contains(edgeNode),
        levelNameFits: levelName.scrollWidth <= levelName.clientWidth + 1,
        levelNameSingleLine: levelName.getBoundingClientRect().height <= parseFloat(getComputedStyle(levelName).lineHeight) + 1,
        levelHintFits: getComputedStyle(levelHint).display === "none" || levelHint.scrollWidth <= levelHint.clientWidth + 1
      };
      trigger.click();
      return metrics;
    })()`);
    const levelContext = `${size.name} Japanese level menu`;
    assert.equal(levelMenuMetrics.open, true, `${levelContext}: menu did not open`);
    assert.equal(levelMenuMetrics.sidebarOverflow, "visible", `${levelContext}: sidebar clips the menu`);
    assert.ok(levelMenuMetrics.menuRight > levelMenuMetrics.sidebarRight + 20, `${levelContext}: menu is compressed into the sidebar`);
    assert.ok(levelMenuMetrics.menuRight <= levelMenuMetrics.viewportWidth, `${levelContext}: menu leaves the viewport`);
    assert.equal(levelMenuMetrics.edgeVisible, true, `${levelContext}: menu edge is covered or clipped`);
    assert.equal(levelMenuMetrics.levelNameFits, true, `${levelContext}: N5 Foundation is truncated`);
    assert.equal(levelMenuMetrics.levelNameSingleLine, true, `${levelContext}: N5 Foundation wraps onto two lines`);
    assert.equal(levelMenuMetrics.levelHintFits, true, `${levelContext}: level hint is truncated`);
    checks += 8;

    // The sidebar fold: the level label is never cut off beside the toggle, and
    // the folded rail keeps every destination, the level mark and the toggle
    // whole, on screen and equal in size, with the level menu still opening out
    // over the page. Measured with the width transition paused.
    const railMetrics = await window.webContents.executeJavaScript(`(async () => {
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      const shell = document.querySelector(".desktop-shell");
      const sidebar = document.querySelector(".app-sidebar");
      const toggle = document.querySelector("#sidebarToggle");
      const label = document.querySelector("#levelPickerLabel");
      const inside = (node, box) => {
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.left >= box.left - .5 && rect.right <= box.right + .5
          && rect.top >= box.top - .5 && rect.bottom <= box.bottom + .5;
      };
      shell.style.transition = "none";
      showView("dashboard");
      setSidebarCollapsed(false);
      const expandedSidebar = sidebar.getBoundingClientRect();
      const expanded = {
        labelFits: label.scrollWidth <= label.clientWidth + 1,
        toggleInside: inside(toggle, expandedSidebar),
        toggleClearOfLabel: toggle.getBoundingClientRect().left >= label.getBoundingClientRect().right
      };
      setSidebarCollapsed(true);
      // The rail clips its content only while it folds (SIDEBAR_FOLD_MS).
      await new Promise((resolve) => setTimeout(resolve, SIDEBAR_FOLD_MS + 40));
      const box = sidebar.getBoundingClientRect();
      const viewportBox = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
      const items = [...sidebar.querySelectorAll(".sidebar-item")];
      const trigger = document.querySelector("#levelTrigger");
      const parts = [toggle, trigger, ...items];
      const iconsWhole = parts.every((node) => inside(node.querySelector("svg, .level-mark, .sidebar-icon"), node.getBoundingClientRect()));
      trigger.click();
      const menu = document.querySelector("#levelMenu");
      const menuRect = menu.getBoundingClientRect();
      const edgeNode = document.elementFromPoint(Math.min(menuRect.right - 4, innerWidth - 2), menuRect.top + Math.min(18, menuRect.height / 2));
      const collapsed = {
        width: box.width,
        partsInsideRail: parts.every((node) => inside(node, box)),
        partsOnScreen: parts.every((node) => inside(node, viewportBox)),
        iconsWhole,
        itemWidths: new Set(items.map((node) => node.offsetWidth)).size,
        itemHeights: new Set(items.map((node) => node.offsetHeight)).size,
        accountBottomSpace: innerHeight - document.querySelector("#openSettings").getBoundingClientRect().bottom,
        sidebarScrolls: sidebar.scrollHeight > sidebar.clientHeight + 1,
        bodyFits: document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight,
        panelFits: (() => { const panel = document.querySelector(".view-panel:not([hidden])"); return panel.scrollWidth <= panel.clientWidth; })(),
        menuOpen: !menu.hidden,
        menuOverflowVisible: getComputedStyle(sidebar).overflow === "visible",
        menuOutsideRail: menuRect.right > box.right + 20,
        menuOnScreen: menuRect.right <= innerWidth,
        menuEdgeVisible: edgeNode === menu || menu.contains(edgeNode)
      };
      trigger.click();
      setSidebarCollapsed(false);
      shell.style.transition = "";
      return { expanded, collapsed };
    })()`);
    const railContext = `${size.name} sidebar fold`;
    assert.equal(railMetrics.expanded.labelFits, true, `${railContext}: Japanese level label is cut off beside the toggle`);
    assert.equal(railMetrics.expanded.toggleInside, true, `${railContext}: toggle leaves the expanded sidebar`);
    assert.equal(railMetrics.expanded.toggleClearOfLabel, true, `${railContext}: toggle overlaps the level label`);
    // Zoomed layouts can round the 72px track by a fraction of a pixel.
    assert.ok(Math.abs(railMetrics.collapsed.width - 72) <= 1, `${railContext}: rail is not 72px wide (${railMetrics.collapsed.width})`);
    assert.equal(railMetrics.collapsed.partsInsideRail && railMetrics.collapsed.partsOnScreen, true, `${railContext}: a rail control is clipped ${JSON.stringify(railMetrics.collapsed)}`);
    assert.equal(railMetrics.collapsed.iconsWhole, true, `${railContext}: a rail icon is cut off`);
    assert.equal(railMetrics.collapsed.itemWidths + railMetrics.collapsed.itemHeights, 2, `${railContext}: rail items differ in size`);
    assert.ok(railMetrics.collapsed.accountBottomSpace >= 0 && railMetrics.collapsed.accountBottomSpace <= 28, `${railContext}: Account is not anchored to the bottom`);
    assert.equal(railMetrics.collapsed.sidebarScrolls, false, `${railContext}: rail needs a scrollbar`);
    assert.equal(railMetrics.collapsed.bodyFits && railMetrics.collapsed.panelFits, true, `${railContext}: the page overflows beside the rail`);
    assert.equal(railMetrics.collapsed.menuOpen && railMetrics.collapsed.menuOverflowVisible, true, `${railContext}: level menu does not open from the rail`);
    assert.equal(railMetrics.collapsed.menuOutsideRail && railMetrics.collapsed.menuOnScreen && railMetrics.collapsed.menuEdgeVisible, true, `${railContext}: level menu is clipped by the rail ${JSON.stringify(railMetrics.collapsed)}`);
    checks += 12;

    for (const dialogCase of dialogs) {
      const metrics = await window.webContents.executeJavaScript(`(() => {
        let error = "";
        try {
          document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
          ${dialogCase.open};
        } catch (caught) {
          error = String(caught?.stack || caught);
        }
        const dialog = document.querySelector("dialog[open]");
        const rect = dialog?.getBoundingClientRect();
        const close = dialog?.querySelector(".dialog-close, .dialog-heading > .icon-button, .picker-header > button");
        const closeRect = close?.getBoundingClientRect();
        return {
          open: Boolean(dialog),
          error,
          rect: rect ? { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left } : null,
          viewport: { width: innerWidth, height: innerHeight },
          horizontalOverflow: dialog ? dialog.scrollWidth > dialog.clientWidth + 2 : true,
          closeRect: closeRect ? { width: closeRect.width, height: closeRect.height } : null,
          saveVisible: dialog?.id === "taskDialog" ? (() => {
            const save = dialog.querySelector("[type=submit]").getBoundingClientRect();
            return save.top >= rect.top && save.bottom <= rect.bottom;
          })() : null
        };
      })()`);
      const context = `${size.name} ${dialogCase.name}`;
      assert.equal(metrics.error, "", `${context}: ${metrics.error}`);
      assert.equal(metrics.open, true, `${context}: dialog did not open`);
      assert.ok(metrics.rect.top >= 0 && metrics.rect.left >= 0, `${context}: dialog starts outside the viewport`);
      assert.ok(metrics.rect.right <= metrics.viewport.width && metrics.rect.bottom <= metrics.viewport.height, `${context}: dialog ends outside the viewport`);
      assert.equal(metrics.horizontalOverflow, false, `${context}: dialog has horizontal overflow`);
      assert.ok(metrics.closeRect, `${context}: dialog needs a consistent close control`);
      assert.ok(Math.abs(metrics.closeRect.width - 36) <= 1 && Math.abs(metrics.closeRect.height - 36) <= 1, `${context}: close control must be 36 by 36 pixels`);
      if (metrics.saveVisible !== null) {
        assert.equal(metrics.saveVisible, true, `${context}: Save task must stay visible without scrolling`);
        checks += 1;
      }
      checks += 7;
    }

    await window.webContents.executeJavaScript(`(async () => {
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      showView("grammar");
      await setGrammarMode("lessons");
    })()`);
    for (const screen of lessonScreens) {
      const metrics = await window.webContents.executeJavaScript(`(() => {
        let error = "";
        try {
          ${screen.run}
        } catch (caught) {
          error = String(caught?.stack || caught);
        }
        const visible = (node) => getComputedStyle(node).display !== "none" && node.getClientRects().length
          && !node.classList.contains("sr-only") && !node.closest(".sr-only, [hidden]");
        // A quiz has its own page and scroller: the question stage, or the results.
        const quizPage = document.querySelector("#grammarQuiz:not([hidden])");
        const page = quizPage || document.querySelector("#grammarLessonsPage");
        const frame = quizPage
          ? quizPage.querySelector("#grammarQuizResults:not([hidden])") || quizPage.querySelector("#grammarQuizStage")
          : document.querySelector("#grammarScroll");
        const frameRect = frame.getBoundingClientRect();
        const nodes = [...page.querySelectorAll("*")].filter(visible);
        const clipped = nodes.filter((node) => node.scrollWidth > node.clientWidth + 2
          && getComputedStyle(node).overflowX !== "auto" && !node.closest("ruby"))
          .slice(0, 8).map((node) => node.id || String(node.className) || node.tagName);
        const escaping = nodes.filter((node) => {
          const rect = node.getBoundingClientRect();
          return rect.left < frameRect.left - 2 || rect.right > frameRect.right + 2;
        }).slice(0, 8).map((node) => node.id || String(node.className) || node.tagName);
        const clippedText = [...page.querySelectorAll(".grammar-lesson-choice, .grammar-lesson-tile-start, .grammar-lesson-stage-step, .button")]
          .filter(visible).filter((node) => node.scrollHeight > node.clientHeight + 2)
          .slice(0, 8).map((node) => node.id || node.textContent.trim().slice(0, 30));
        const actions = [...page.querySelectorAll("button")].filter(visible);
        const lastAction = actions.at(-1);
        lastAction?.scrollIntoView({ block: "nearest" });
        const actionRect = lastAction?.getBoundingClientRect();
        const reachable = Boolean(actionRect) && actionRect.top >= frameRect.top - 1 && actionRect.bottom <= frameRect.bottom + 1;
        frame.scrollTop = 0;
        return {
          error,
          clipped,
          escaping,
          clippedText,
          reachable,
          frameOverflow: frame.scrollWidth - frame.clientWidth,
          rootScroll: document.scrollingElement.scrollTop,
          bodyFits: document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight
        };
      })()`);
      const context = `${size.name} ${screen.name}`;
      assert.equal(metrics.error, "", `${context}: ${metrics.error}`);
      assert.deepEqual(metrics.clipped, [], `${context}: content is clipped horizontally`);
      assert.deepEqual(metrics.escaping, [], `${context}: content leaves the page`);
      assert.deepEqual(metrics.clippedText, [], `${context}: a control clips its text`);
      assert.ok(metrics.frameOverflow <= 1, `${context}: the page scrolls sideways by ${metrics.frameOverflow}px`);
      assert.equal(metrics.reachable, true, `${context}: the last action cannot be scrolled into view`);
      assert.equal(metrics.rootScroll, 0, `${context}: the application shell moved`);
      assert.equal(metrics.bodyFits, true, `${context}: the document is larger than the window`);
      checks += 8;
    }

    // A dictionary entry shows everything at once, with no scrollbar, at the
    // normal and minimum window sizes. Large text may scroll, still without one.
    if (size.zoom === 1) {
      for (const pointId of ["copula-desu", "kono", "topic-wa"]) {
        const entry = await window.webContents.executeJavaScript(`(async () => {
          document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
          showView("grammar");
          openGrammarDetail(${JSON.stringify(pointId)});
          await new Promise((resolve) => setTimeout(resolve, 120));
          const shell = document.querySelector(".grammar-detail-shell");
          const result = { overflow: shell.scrollHeight - shell.clientHeight, scrollbar: getComputedStyle(shell).scrollbarWidth };
          document.querySelector("#grammarDetailDialog").close();
          return result;
        })()`);
        assert.ok(entry.overflow <= 1, `${size.name} ${pointId} dictionary entry scrolls by ${entry.overflow}px`);
        assert.equal(entry.scrollbar, "none", `${size.name} ${pointId} dictionary entry shows a scrollbar`);
        checks += 2;
      }
    }

    // The first-run setup and the Settings page chooser
    // stay inside the window, clip nothing, and keep every action reachable.
    for (const screen of ["level choice", "routine choices", "settings routine"]) {
      const metrics = await window.webContents.executeJavaScript(`(() => {
        document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
        if (${JSON.stringify(screen)} === "settings routine") {
          document.querySelector("#openSettings").click();
        } else {
          accountability.onboarded = false;
          offerRoutineSetup();
          accountability.onboarded = true;
          if (${JSON.stringify(screen)} === "routine choices") document.querySelector("#routineSetupAccept").click();
        }
        // The Settings page is measured against its scroll frame.
        const dialog = ${JSON.stringify(screen)} === "settings routine"
          ? document.querySelector("#settingsScroll")
          : document.querySelector("dialog[open]");
        const region = ${JSON.stringify(screen)} === "settings routine"
          ? document.querySelector("#routineSettingsChooser").closest(".settings-group")
          : dialog.querySelector(".routine-setup-body > div:not([hidden])");
        const visible = (node) => getComputedStyle(node).display !== "none" && node.getClientRects().length
          && !node.classList.contains("sr-only") && !node.closest(".sr-only");
        const clipped = [...region.querySelectorAll("*")].filter((node) => visible(node)
          && node.scrollWidth > node.clientWidth + 2 && getComputedStyle(node).overflowX !== "auto")
          .slice(0, 8).map((node) => node.id || String(node.className) || node.tagName);
        const regionRect = region.getBoundingClientRect();
        const escaping = [...region.querySelectorAll("*")].filter((node) => {
          if (!visible(node)) return false;
          const rect = node.getBoundingClientRect();
          return rect.left < regionRect.left - 2 || rect.right > regionRect.right + 2;
        }).slice(0, 8).map((node) => node.id || String(node.className) || node.tagName);
        const lastButton = [...region.querySelectorAll("button")].filter(visible).at(-1);
        lastButton?.scrollIntoView({ block: "nearest" });
        const dialogRect = dialog.getBoundingClientRect();
        const lastAction = lastButton?.getBoundingClientRect();
        const tiers = [...region.querySelectorAll(".routine-tier-options > .routine-option")].map((node) => node.getBoundingClientRect());
        const rect = dialog.getBoundingClientRect();
        return {
          rect: { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left },
          viewport: { width: innerWidth, height: innerHeight },
          horizontalOverflow: dialog.scrollWidth > dialog.clientWidth + 2 || region.scrollWidth > region.clientWidth + 2,
          clipped,
          escaping,
          lastActionReachable: Boolean(lastAction) && lastAction.bottom <= dialogRect.bottom + 1 && lastAction.top >= dialogRect.top - 1,
          tiersShareRows: tiers.length === 0 || tiers.every((tier) => Math.abs(tier.top - tiers[0].top) <= 1 && Math.abs(tier.height - tiers[0].height) <= 1)
        };
      })()`);
      const context = `${size.name} ${screen}`;
      assert.ok(metrics.rect.top >= 0 && metrics.rect.left >= 0, `${context}: dialog starts outside the viewport`);
      assert.ok(metrics.rect.right <= metrics.viewport.width && metrics.rect.bottom <= metrics.viewport.height, `${context}: dialog ends outside the viewport`);
      assert.equal(metrics.horizontalOverflow, false, `${context}: dialog has horizontal overflow`);
      assert.deepEqual(metrics.clipped, [], `${context}: content is clipped horizontally`);
      assert.deepEqual(metrics.escaping, [], `${context}: content leaves its section`);
      assert.equal(metrics.lastActionReachable, true, `${context}: the last action cannot be scrolled into view`);
      assert.equal(metrics.tiersShareRows, true, `${context}: tier options are uneven`);
      checks += 7;
    }
    await window.webContents.executeJavaScript(`document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close())`);
  }

  window.webContents.setZoomFactor(1);
  window.setSize(1180, 760);
  await new Promise((resolve) => setTimeout(resolve, 100));

  // On a 1536 by 960 window (1920 by 1200 at 125%) the whole task editor fits
  // without scrolling, even for its tallest layout: an edited Anki task that
  // counts unique cards and has a reminder.
  const waitForViewport = async (width, height) => {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const viewport = await window.webContents.executeJavaScript("({ width: innerWidth, height: innerHeight })");
      if (Math.abs(viewport.width - width) <= 1 && Math.abs(viewport.height - height) <= 1) return viewport;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return window.webContents.executeJavaScript("({ width: innerWidth, height: innerHeight })");
  };
  const [auditWidth, auditHeight] = window.getSize();
  const auditViewport = await window.webContents.executeJavaScript("({ width: innerWidth, height: innerHeight })");
  window.setContentSize(1536, 960);
  await waitForViewport(1536, 960);
  const taskEditorFit = await window.webContents.executeJavaScript(`(async () => {
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    applyTheme("light");
    showView("dashboard");
    document.querySelector("#addTask").click();
    const type = document.querySelector("#taskType");
    type.value = "anki";
    type.dispatchEvent(new Event("change", { bubbles: true }));
    const mode = document.querySelector("#taskAnkiMode");
    mode.value = "cards";
    mode.dispatchEvent(new Event("change", { bubbles: true }));
    const reminder = document.querySelector("#taskNotificationEnabled");
    reminder.checked = true;
    reminder.dispatchEvent(new Event("change", { bubbles: true }));
    document.querySelector("#deleteTask").hidden = false;
    await new Promise((resolve) => setTimeout(resolve, 120));
    const form = document.querySelector("#taskForm");
    const result = {
      viewport: { width: innerWidth, height: innerHeight },
      fieldsShown: ["#taskAnkiModeField", "#taskCardGoalField"]
        .every((selector) => !document.querySelector(selector).hidden),
      overflow: form.scrollHeight - form.clientHeight,
      dialogWidth: document.querySelector("#taskDialog").getBoundingClientRect().width,
      errorsInline: !document.querySelector(".info-tip .field-error")
    };
    // Explanations sit behind (i) buttons; an open one stays inside the
    // window and does not make the form scroll.
    const tipButton = document.querySelector('.info-tip-button[aria-describedby="taskCompletionRule"]');
    const tipPanel = document.querySelector("#taskCompletionRule");
    const hiddenAtRest = tipPanel.hidden && tipButton.getAttribute("aria-expanded") === "false";
    tipButton.click();
    await new Promise(requestAnimationFrame);
    const tipRect = tipPanel.getBoundingClientRect();
    result.tip = {
      hiddenAtRest,
      open: !tipPanel.hidden && tipButton.getAttribute("aria-expanded") === "true",
      text: tipPanel.textContent.startsWith("Completion rule:"),
      inside: tipRect.left >= 0 && tipRect.top >= 0 && tipRect.right <= innerWidth && tipRect.bottom <= innerHeight,
      overflow: form.scrollHeight - form.clientHeight,
      buttonSize: [tipButton.offsetWidth, tipButton.offsetHeight]
    };
    tipButton.click();
    document.querySelector("#deleteTask").hidden = true;
    document.querySelector("#taskDialog").close();
    return result;
  })()`);
  assert.deepEqual(taskEditorFit.viewport, { width: 1536, height: 960 }, "task editor fit check needs a 1536 by 960 page");
  assert.equal(taskEditorFit.fieldsShown, true, `task editor fit check did not show the tallest layout ${JSON.stringify(taskEditorFit)}`);
  assert.ok(taskEditorFit.overflow <= 1, `task editor scrolls at 1536 by 960 ${JSON.stringify(taskEditorFit)}`);
  assert.ok(taskEditorFit.dialogWidth >= 640 && taskEditorFit.dialogWidth <= 720, `task editor should stay compact at 1536 by 960 ${JSON.stringify(taskEditorFit)}`);
  assert.equal(taskEditorFit.errorsInline, true, "validation errors must stay inline, not behind an (i) button");
  assert.deepEqual(taskEditorFit.tip, {
    hiddenAtRest: true, open: true, text: true, inside: true, overflow: 0, buttonSize: [20, 20]
  }, `task editor (i) help is not working ${JSON.stringify(taskEditorFit.tip)}`);
  checks += 6;
  // Later checks measure layouts at the audit's normal size, so wait until the
  // page really is back at that size.
  window.setSize(auditWidth, auditHeight);
  const restoredViewport = await waitForViewport(auditViewport.width, auditViewport.height);
  assert.ok(
    Math.abs(restoredViewport.width - auditViewport.width) <= 1 && Math.abs(restoredViewport.height - auditViewport.height) <= 1,
    `window did not return to the audit size after the task editor fit check ${JSON.stringify({ auditViewport, restoredViewport })}`
  );
  checks += 1;
  const taskGroups = await window.webContents.executeJavaScript(`(() => {
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    showView("dashboard");
    renderDashboard();
    const columns = [...document.querySelectorAll(".task-group-column")];
    const rows = [...(columns[0]?.querySelectorAll(".accountability-task") || [])].map((row) => {
      const rect = row.getBoundingClientRect();
      return { id: row.dataset.taskId, top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
    });
    return { titles: columns.map((column) => column.querySelector(".task-group-title")?.textContent), rows };
  })()`);
  assert.deepEqual(taskGroups.titles, ["To do"], "dashboard audit expects one To do list");
  assert.deepEqual(taskGroups.rows.map((row) => row.id), ["ui-routine-task", "ui-kana-task"], "the daily routine must come before personal tasks");
  assert.ok(taskGroups.rows[1].top >= taskGroups.rows[0].bottom, "task rows must be stacked");
  assert.ok(Math.abs(taskGroups.rows[0].left - taskGroups.rows[1].left) <= 2, "task rows must share the same left edge");
  assert.ok(Math.abs(taskGroups.rows[0].right - taskGroups.rows[1].right) <= 2, "task rows must share the same width");
  checks += 5;

  const taskActionAlignment = await window.webContents.executeJavaScript(`(() => {
    const row = document.querySelector(".accountability-task");
    const actions = row.querySelector(".accountability-actions");
    const rowRect = row.getBoundingClientRect();
    const actionRect = actions.getBoundingClientRect();
    return {
      rightInset: rowRect.right - actionRect.right,
      rightPadding: Number.parseFloat(getComputedStyle(row).paddingRight),
      sameRow: actionRect.top < rowRect.top + rowRect.height / 2
    };
  })()`);
  assert.ok(
    Math.abs(taskActionAlignment.rightInset - taskActionAlignment.rightPadding) <= 2,
    `task actions must be anchored to the row's right padding: ${JSON.stringify(taskActionAlignment)}`
  );
  assert.equal(taskActionAlignment.sameRow, true, "task actions must stay beside the task details");
  checks += 2;

  const completedMovement = await window.webContents.executeJavaScript(`(() => {
    const key = completionKey("ui-kana-task", localDateKey());
    accountability.completions[key] = true;
    renderDashboard();
    const labelsAfterComplete = [...document.querySelectorAll(".task-group-title")].map((node) => node.textContent);
    const completedRow = document.querySelector(".is-completed-group .accountability-task.is-complete");
    completedRow.querySelector("input[type=checkbox]").click();
    const labelsAfterReopen = [...document.querySelectorAll(".task-group-title")].map((node) => node.textContent);
    return { labelsAfterComplete, hadCompletedRow: Boolean(completedRow), labelsAfterReopen };
  })()`);
  assert.deepEqual(completedMovement.labelsAfterComplete, ["To do", "Done"], "the Done section must come last");
  assert.equal(completedMovement.hadCompletedRow, true, "completed task did not move to the Done section");
  assert.deepEqual(completedMovement.labelsAfterReopen, ["To do"], "an empty Done section should be removed");
  checks += 3;

  const emptyState = await window.webContents.executeJavaScript(`(() => {
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    accountability.tasks = [];
    selectedDashboardDate = localDateKey();
    showView("dashboard");
    renderDashboard();
    const container = document.querySelector("#dashboardTaskList").getBoundingClientRect();
    const intro = document.querySelector(".dashboard-empty-intro strong").getBoundingClientRect();
    const tiles = [...document.querySelectorAll(".dashboard-empty .dashboard-quick-tile")].map((tile) => tile.getBoundingClientRect());
    return {
      horizontalOffset: Math.abs((container.left + container.right) / 2 - (intro.left + intro.right) / 2),
      tiles: tiles.length,
      tilesInside: tiles.every((rect) => rect.left >= container.left - .5 && rect.right <= container.right + .5),
      headerHidden: document.querySelector("#dashboardTaskHeader").hidden
    };
  })()`);
  assert.ok(emptyState.horizontalOffset <= 2, "dashboard empty state title is not horizontally centred");
  assert.equal(emptyState.tiles, 6, "the empty day offers five quick-add tiles and Your own task");
  assert.equal(emptyState.tilesInside, true, "quick-add tiles must stay inside the task card");
  assert.equal(emptyState.headerHidden, true, "an empty day hides the progress header");
  checks += 4;

  const practiceParity = await window.webContents.executeJavaScript(`(async () => {
    const read = (view) => {
      const panel = document.querySelector(".view-panel:not([hidden])");
      const card = panel.querySelector(".game-card:not([hidden])");
      const stats = panel.querySelector(".stats-panel");
      const picker = [...panel.querySelectorAll(".picker-button, .vocab-quick-toggle")]
        .find((node) => !node.hidden && node.getClientRects().length);
      const options = panel.querySelector(".practice-options");
      const cardRect = card.getBoundingClientRect();
      const statsRect = stats.getBoundingClientRect();
      const optionsRect = options.getBoundingClientRect();
      const cardStyle = getComputedStyle(card);
      const statsStyle = getComputedStyle(stats);
      const statsLastChildRect = stats.lastElementChild.getBoundingClientRect();
      const legendTags = [...stats.querySelectorAll(".practice-path-tag")];
      return {
        view,
        card: { left: cardRect.left, right: cardRect.right, radius: cardStyle.borderRadius, shadow: cardStyle.boxShadow },
        stats: {
          left: statsRect.left,
          right: statsRect.right,
          width: statsRect.width,
          height: statsRect.height,
          trailingSpace: statsRect.bottom - statsLastChildRect.bottom,
          paddingBottom: parseFloat(statsStyle.paddingBottom),
          alignSelf: statsStyle.alignSelf,
          radius: statsStyle.borderRadius,
          shadow: statsStyle.boxShadow,
          legendRows: new Set(legendTags.map((tag) => Math.round(tag.getBoundingClientRect().top))).size
        },
        controls: [picker].map((node) => ({ height: node.getBoundingClientRect().height, radius: getComputedStyle(node).borderRadius })),
        optionLeft: optionsRect.left,
        optionRight: optionsRect.right
      };
    };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    await showView("vocab");
    setVocabMode("practice");
    await new Promise((resolve) => setTimeout(resolve, 40));
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    // Kanji Practice is laid out like Kana's now; its round has its own check above.
    return [read("vocab")];
  })()`);
  const baselinePractice = practiceParity[0];
  for (const practice of practiceParity) {
    assert.equal(practice.card.radius, "22px", `${practice.view}: practice card radius drifted`);
    assert.equal(practice.stats.radius, "22px", `${practice.view}: stats panel radius drifted`);
    assert.equal(practice.card.shadow, "none", `${practice.view}: practice card must not use a glow or shadow`);
    assert.equal(practice.stats.shadow, "none", `${practice.view}: stats panel must not use a glow or shadow`);
    assert.ok(Math.abs(practice.stats.width - baselinePractice.stats.width) <= 1, `${practice.view}: stats rail width differs from Vocab`);
    assert.equal(practice.stats.alignSelf, "flex-start", `${practice.view}: stats rail must remain content-sized`);
    assert.ok(practice.stats.trailingSpace <= practice.stats.paddingBottom + 2, `${practice.view}: stats rail has unused lower space ${JSON.stringify(practiceParity)}`);
    assert.equal(practice.stats.legendRows, 1, `${practice.view}: progress legend must stay on one row ${JSON.stringify(practiceParity)}`);
    assert.ok(Math.abs(practice.card.left - baselinePractice.card.left) <= 1, `${practice.view}: practice card left edge differs from Vocab ${JSON.stringify(practiceParity)}`);
    assert.ok(Math.abs(practice.card.right - baselinePractice.card.right) <= 1, `${practice.view}: practice card right edge differs from Vocab ${JSON.stringify(practiceParity)}`);
    const controlsAligned = Math.abs(practice.optionRight - practice.card.right) <= 1;
    assert.ok(controlsAligned, `${practice.view}: practice controls do not align to the intended card edge ${JSON.stringify(practiceParity)}`);
    assert.ok(practice.controls.every((control) => Math.abs(control.height - 49) <= 1 && control.radius === "11px"), `${practice.view}: the picker control does not use the shared size`);
    checks += 12;
  }

  const sectionTabParity = await window.webContents.executeJavaScript(`(async () => {
    const cases = [
      ["vocab", async () => { await showView("vocab"); setVocabMode("review"); }],
      ["kanji", async () => { await showView("kanji"); rendererControllers.get("kanji").setMode("library"); }],
      ["grammar", async () => { await showView("grammar"); setGrammarMode("resources"); }]
    ];
    const result = [];
    for (const [name, activate] of cases) {
      await activate();
      const tablist = document.querySelector(".view-panel:not([hidden]) .section-tabs");
      const tabs = [...tablist.querySelectorAll(".section-tab")];
      const active = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
      result.push({
        name,
        radius: getComputedStyle(tablist).borderRadius,
        tabHeights: tabs.map((tab) => tab.getBoundingClientRect().height),
        tabRadii: tabs.map((tab) => getComputedStyle(tab).borderRadius),
        activeShadow: getComputedStyle(active).boxShadow,
        activeBorder: getComputedStyle(active).borderTopWidth,
        activeFill: getComputedStyle(active).backgroundColor !== getComputedStyle(tablist).backgroundColor
          && getComputedStyle(active).backgroundColor !== "rgba(0, 0, 0, 0)"
      });
    }
    return result;
  })()`);
  // Grammar has its own look, a filled tab in the header, and Kanji and
  // Vocab share it; the other sections share one tab style.
  const grammarStyleTabs = ["grammar", "kanji", "vocab"];
  sectionTabParity.filter((tabs) => grammarStyleTabs.includes(tabs.name)).forEach((tabs) => {
    assert.equal(tabs.radius, "13px", `${tabs.name}: section tablist radius drifted`);
    assert.ok(tabs.tabHeights.every((height) => Math.abs(height - 36) <= 1), `${tabs.name}: section tabs differ in height`);
    assert.ok(tabs.tabRadii.every((radius) => radius === "9px"), `${tabs.name}: section tab radii differ`);
    assert.equal(tabs.activeShadow, "none", `${tabs.name}: active section tab must not glow`);
    assert.ok(tabs.activeFill, `${tabs.name}: the active section tab must be filled`);
    checks += 5;
  });
  // Vocab's header is laid out exactly as Grammar's: the title, description
  // and the tab row sit at the same heights.
  const headerParity = await window.webContents.executeJavaScript(`(async () => {
    const measure = async (view, open) => {
      await showView(view);
      await open();
      const header = document.querySelector("#" + view + "View .page-header");
      const box = (selector) => Math.round(header.querySelector(selector).getBoundingClientRect().top);
      return { h1: box("h1"), p: box(".page-heading p"), tabs: box('[role="tablist"]'), align: getComputedStyle(header).alignItems, gap: getComputedStyle(header).gap };
    };
    return {
      // Grammar keeps a lesson where it was left, so start from its units page.
      grammar: await measure("grammar", async () => { await setGrammarMode("lessons"); GrammarLessonsController.showLibrary(); document.querySelector("#grammarScroll").scrollTop = 0; }),
      vocab: await measure("vocab", () => setVocabMode("units"))
    };
  })()`);
  assert.deepEqual(headerParity.vocab, headerParity.grammar, `Vocab's header must sit as Grammar's ${JSON.stringify(headerParity)}`);
  checks += 1;

  // Profile: the stat cards never overlap, nothing inside a card spills out
  // of it or over another control, and the calendar stays a grid of even
  // squares inside its card.
  for (const size of sizes) {
    window.webContents.setZoomFactor(size.zoom);
    window.setSize(size.width, size.height);
    await new Promise((resolve) => setTimeout(resolve, 80));
    const profileLayout = await window.webContents.executeJavaScript(`(async () => {
      applyTheme(${JSON.stringify(size.theme)});
      await showView("profile");
      selectProfileTab("statistics");
      await new Promise(requestAnimationFrame);
      const rect = (node) => node.getBoundingClientRect();
      const overlap = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const cards = [...document.querySelectorAll("#profileStats .profile-stat-card")];
      const cardRects = cards.map(rect);
      const spills = [];
      cards.forEach((card, index) => {
        const box = cardRects[index];
        card.querySelectorAll("h2, p, button, svg, table, dl, ul, .profile-stat-range").forEach((node) => {
          const inner = rect(node);
          if (!inner.width && !inner.height) return;
          if (node.closest(".profile-retention-scroll") && node !== node.closest(".profile-retention-scroll")) return;
          if (inner.left < box.left - 1 || inner.right > box.right + 1 || inner.top < box.top - 1 || inner.bottom > box.bottom + 1) {
            spills.push(card.id + " " + (node.className?.baseVal ?? node.className) + " " + node.tagName);
          }
        });
      });
      const controlClashes = [];
      document.querySelectorAll("#profileStats .profile-stat-controls").forEach((row) => {
        const groups = [...row.children].map(rect);
        groups.forEach((a, i) => groups.slice(i + 1).forEach((b) => { if (overlap(a, b)) controlClashes.push(row.closest("section").id); }));
      });
      // The calendar is on Overview.
      selectProfileTab("overview");
      await new Promise(requestAnimationFrame);
      const card = rect(document.querySelector("#profileCalendarCard"));
      const cells = [...document.querySelectorAll("#profileHeatmap .profile-heat-cell")].map(rect);
      const heatmap = rect(document.querySelector(".profile-heatmap"));
      return {
        cards: cards.length,
        cardsOverlap: cardRects.some((a, i) => cardRects.slice(i + 1).some((b) => overlap(a, b))),
        spills: spills.slice(0, 6),
        controlClashes,
        pageScrollsSideways: document.querySelector("#profileScroll").scrollWidth > document.querySelector("#profileScroll").clientWidth + 1,
        cells: cells.length,
        smallest: Math.min(...cells.map((box) => box.width)),
        square: cells.every((box) => Math.abs(box.width - box.height) <= 1),
        heatmapInside: heatmap.left >= card.left && heatmap.right <= card.right
      };
    })()`);
    assert.equal(profileLayout.cards, 10, `${size.name}: Profile needs its ten stat cards`);
    assert.equal(profileLayout.cardsOverlap, false, `${size.name}: Profile cards overlap ${JSON.stringify(profileLayout)}`);
    assert.deepEqual(profileLayout.spills, [], `${size.name}: something spills out of a Profile card`);
    assert.deepEqual(profileLayout.controlClashes, [], `${size.name}: Profile switches overlap`);
    assert.equal(profileLayout.pageScrollsSideways, false, `${size.name}: Profile scrolls sideways`);
    assert.ok(profileLayout.cells >= 26 * 7 - 6, `${size.name}: Profile heatmap is missing days ${JSON.stringify(profileLayout)}`);
    assert.ok(profileLayout.smallest >= 8, `${size.name}: Profile heatmap cells are too small to see ${JSON.stringify(profileLayout)}`);
    assert.equal(profileLayout.square, true, `${size.name}: Profile heatmap cells must stay square`);
    assert.equal(profileLayout.heatmapInside, true, `${size.name}: Profile heatmap left its card`);
    checks += 9;
  }

  const libraryParity = await window.webContents.executeJavaScript(`(async () => {
    const read = (prefix) => {
      const heading = document.querySelector("." + prefix + "-library-heading");
      const categories = document.querySelector("." + prefix + "-library-categories");
      const panel = document.querySelector("." + prefix + "-library-panel");
      const category = categories.querySelector("." + prefix + "-library-category");
      const panelStyle = getComputedStyle(panel);
      return {
        prefix,
        headingRadius: getComputedStyle(heading).borderRadius,
        categoriesRadius: getComputedStyle(categories).borderRadius,
        panelRadius: panelStyle.borderRadius,
        panelPadding: panelStyle.padding,
        categoryHeight: category.getBoundingClientRect().height,
        categoryRadius: getComputedStyle(category).borderRadius,
        categoryLabel: category.textContent.trim(),
        categoryFont: getComputedStyle(category).fontFamily,
        fontsStatus: document.fonts.status
      };
    };
    await showView("vocab"); setVocabMode("library");
    return [read("vocab")];
  })()`);
  libraryParity.forEach((library) => {
    assert.equal(library.headingRadius, "18px", `${library.prefix}: library heading radius drifted`);
    assert.equal(library.categoriesRadius, "18px", `${library.prefix}: library category panel radius drifted`);
    assert.equal(library.panelRadius, "18px", `${library.prefix}: library content panel radius drifted`);
    assert.equal(library.panelPadding, "22px 24px 24px", `${library.prefix}: library panel padding drifted`);
    assert.ok(Math.abs(library.categoryHeight - 48) <= 1, `${library.prefix}: library category height drifted ${JSON.stringify(library)}`);
    assert.equal(library.categoryRadius, "10px", `${library.prefix}: library category radius drifted`);
    checks += 6;
  });

  // Kanji's Dictionary follows Grammar's: the same search box and category
  // chips (grammar.css .grammar-search and .grammar-library-category).
  const kanjiDictionary = await window.webContents.executeJavaScript(`(async () => {
    await showView("kanji"); rendererControllers.get("kanji").setMode("library");
    const input = document.querySelector("#kanjiDictionarySearch");
    const chip = document.querySelector(".kh-dictionary-categories .kh-category");
    return {
      inputHeight: input.getBoundingClientRect().height,
      inputRadius: getComputedStyle(input).borderRadius,
      chipHeight: chip.getBoundingClientRect().height,
      chipRadius: getComputedStyle(chip).borderRadius,
      cards: document.querySelectorAll(".kh-dictionary-card").length,
      started: Object.keys(kanjiData.srs.items).length
    };
  })()`);
  assert.ok(Math.abs(kanjiDictionary.inputHeight - 50) <= 1, `kanji dictionary: search height drifted ${JSON.stringify(kanjiDictionary)}`);
  assert.equal(kanjiDictionary.inputRadius, "13px", "kanji dictionary: search radius drifted");
  assert.ok(Math.abs(kanjiDictionary.chipHeight - 36) <= 1, `kanji dictionary: category height drifted ${JSON.stringify(kanjiDictionary)}`);
  assert.equal(kanjiDictionary.chipRadius, "999px", "kanji dictionary: categories must be pills");
  assert.equal(kanjiDictionary.cards, kanjiDictionary.started, "kanji dictionary: only started items are listed");
  checks += 5;

  const settingsIconThemes = await window.webContents.executeJavaScript(`(() => {
    const mark = document.querySelector(".settings-brand-mark");
    applyTheme("dark");
    const darkMask = getComputedStyle(mark, "::after");
    const dark = {
      display: darkMask.display,
      width: parseFloat(darkMask.width),
      height: parseFloat(darkMask.height),
      drawn: mark.querySelector("img").getBoundingClientRect().width,
      background: darkMask.backgroundColor,
      row: getComputedStyle(document.querySelector(".app-sidebar")).backgroundColor
    };
    applyTheme("light");
    const light = { display: getComputedStyle(mark, "::after").display };
    return { dark, light };
  })()`);
  assert.equal(settingsIconThemes.dark.display, "block", "dark mode must cover the white Settings icon centre");
  // The artwork's white opening is just under 30% of its drawn width.
  const maskFits = (size) => size >= settingsIconThemes.dark.drawn * .3 - .25 && size <= settingsIconThemes.dark.drawn * .3 + 1.5;
  assert.ok(maskFits(settingsIconThemes.dark.width), `Settings icon dark centre mask is the wrong width ${JSON.stringify(settingsIconThemes.dark)}`);
  assert.ok(maskFits(settingsIconThemes.dark.height), `Settings icon dark centre mask is the wrong height ${JSON.stringify(settingsIconThemes.dark)}`);
  assert.equal(settingsIconThemes.dark.background, settingsIconThemes.dark.row, "Settings icon centre must match the dark sidebar behind it");
  assert.equal(settingsIconThemes.light.display, "none", "light mode must retain the approved white Settings icon centre");
  checks += 5;

  // On a common laptop screen Welcome and its routine preview fit without scrolling.
  window.webContents.setZoomFactor(1);
  for (const [width, height] of [[1536, 960], [1366, 768]]) {
    window.setContentSize(width, height);
    await waitForViewport(width, height);
    for (const screen of ["level choice", "routine choices"]) {
      const routineDialog = await window.webContents.executeJavaScript(`(() => {
        document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
        accountability.onboarded = false;
        offerRoutineSetup();
        accountability.onboarded = true;
        if (${JSON.stringify(screen)} === "routine choices") document.querySelector("#routineSetupAccept").click();
        const body = document.querySelector("#routineSetupDialog .routine-setup-body");
        return { overflow: body.scrollHeight - body.clientHeight, width: document.querySelector("#routineSetupDialog").getBoundingClientRect().width, viewport: [innerWidth, innerHeight] };
      })()`);
      assert.ok(routineDialog.overflow <= 1, `${width}x${height} ${screen}: routine setup dialog scrolls by ${routineDialog.overflow}px ${JSON.stringify(routineDialog)}`);
      assert.ok(Math.abs(routineDialog.width - 880) <= 1,
        `${width}x${height} ${screen}: dialog is ${routineDialog.width}px wide`);
      checks += 2;
    }
  }
  await window.webContents.executeJavaScript(`document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close())`);

  process.stdout.write(`UI audit passed (${checks} checks across light, dark, minimum, and large-text layouts)\n`);
  window.destroy();
}

app.whenReady().then(run).then(() => app.exit(0)).catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});

// A hang guard, not a speed target: the audit walks every view at several
// sizes in both themes, which on a busy machine takes well over a minute.
setTimeout(() => app.exit(2), 120000).unref();
