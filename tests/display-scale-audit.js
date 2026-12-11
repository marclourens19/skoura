"use strict";

const assert = require("assert");
const path = require("path");
const { pathToFileURL } = require("url");

const scaleArgument = process.argv.find((argument) => argument.startsWith("--scale="));

if (!process.versions.electron) {
  const { runElectronTest } = require("./support/electron-profile");
  const scales = [1, 1.25, 1.5, 2];
  for (const scale of scales) {
    const result = runElectronTest({
      script: __filename,
      args: [`--scale=${scale}`],
      label: `scale-${scale}`,
      timeout: 30000
    });
    assert.equal(result.status, 0, `Display scale ${scale * 100}% failed.`);
  }
  process.stdout.write("Windows display-scale audit passed at 100%, 125%, 150%, and 200%\n");
  process.exit(0);
}

const { app, BrowserWindow, screen } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const scale = Number(scaleArgument?.split("=")[1]) || 1;
app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("no-sandbox");
app.commandLine.appendSwitch("force-device-scale-factor", String(scale));
useIsolatedProfile(app, `scale-${scale}`);

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// The size of the real application window. The audit measures layout at this
// viewport whatever the host display is: a small virtual display (the CI runner's
// is 1024x768) makes the OS clamp the window to its work area, which at 200% is
// 504x315 CSS pixels, far below the application's own 1000x640 minimum.
const VIEWPORT = { width: 1180, height: 760 };

async function runWorker() {
  const window = new BrowserWindow({
    show: false,
    width: VIEWPORT.width,
    height: VIEWPORT.height,
    backgroundThrottling: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  const hostDisplay = () => {
    const { size, workAreaSize, scaleFactor } = screen.getPrimaryDisplay();
    return JSON.stringify({ bounds: window.getBounds(), content: window.getContentBounds(), size, workAreaSize, scaleFactor });
  };
  await window.loadURL(`${pathToFileURL(path.resolve(__dirname, "../src/index.html")).href}?view=dashboard`);
  await window.webContents.executeJavaScript(`
    localStorage.setItem("japanese-accountability-v1", JSON.stringify({
      onboarded: true, tasks: [], completions: {}, notified: {}, logs: {}, routine: null
    }));
  `);
  await window.reload();
  await wait(100);
  // Enabled once the page has loaded: setting it before the first load crashed
  // Electron 43 when tried.
  const emulate = () => window.webContents.enableDeviceEmulation({
    screenPosition: "desktop",
    screenSize: VIEWPORT,
    viewPosition: { x: 0, y: 0 },
    viewSize: VIEWPORT,
    deviceScaleFactor: 0,
    scale: 1
  });
  emulate();
  // Emulation lands asynchronously, and on a busy runner it was sometimes
  // lost altogether. Wait until the page reports the emulated size, asking
  // again every second.
  for (let attempt = 1; attempt <= 120; attempt += 1) {
    await wait(50);
    const size = await window.webContents.executeJavaScript("({ width: innerWidth, height: innerHeight })");
    if (size.width === VIEWPORT.width && size.height === VIEWPORT.height) break;
    if (attempt % 20 === 0) emulate();
  }

  const runtimeScale = await window.webContents.executeJavaScript("devicePixelRatio");
  assert.ok(Math.abs(runtimeScale - scale) <= .02, `Expected ${scale} device scale, received ${runtimeScale}.`);
  const viewport = await window.webContents.executeJavaScript("({ width: innerWidth, height: innerHeight })");
  assert.deepEqual(viewport, VIEWPORT, `The audit viewport ${JSON.stringify(viewport)} differs from the application window: ${hostDisplay()}`);

  // Enough completed lessons that every grammar lesson opens. Set before the
  // lessons first load, which happens when Grammar is opened.
  await window.webContents.executeJavaScript(`localStorage.setItem("japanese-grammar-lessons-v1", JSON.stringify({ version: 1, lessons: Object.fromEntries(
    ["wa-topic", "desu", "ka-question", "no-possession", "ko-so-a-do", "kore-kono", "koko-soko-asoko", "dare-no", "mo-also", "janai", "ne-yo", "masu-masen", "verb-groups", "wo-object", "de-place", "ni-he", "time-ni", "masen-ka", "frequency", "word-order", "aru-iru", "position-words"].map((id) => [id, { completed: true, attempts: 1, bestCorrect: 5, bestTotal: 5 }])
  ), units: Object.fromEntries(["first-sentences", "pointing-and-asking", "everyday-actions"].map((id) => [id, { attempts: 1, passed: true }])) }))`);
  // The audit fails if a lesson it opens is still locked.
  const lessonOpened = (id) => `(() => { if (!GrammarLessonsController.openLesson("${id}")) throw new Error("${id} is locked"); })()`;
  // Profile is audited with a little real history so the calendar and the
  // charts are drawn rather than their empty states.
  await window.webContents.executeJavaScript(`kanaHistory.sessions = [2, 1, 0].map((daysAgo) => ({
    at: Date.now() - daysAgo * 86400000, answers: 20, correct: 17, incorrect: 3, totalResponseMs: 40000
  }))`);
  // Kana is audited in each focus practice state: Set up, a round (sidebar
  // hidden) with a corrected answer showing, and the summary. Grammar lessons
  // are checked on the lessons home, a unit page, each lesson page, and a wrong
  // answer.
  const viewScripts = {
    "kana-practice": "showView(\"kana\").then(() => { document.querySelector(\"#kanaStart\").click(); const input = document.querySelector(\"#answerInput\"); input.value = \"q\"; input.dispatchEvent(new Event(\"input\")); })",
    "kana-summary": "document.querySelector(\"#kanaEndSession\").click()",
    "grammar-lessons": "showView(\"grammar\").then(() => setGrammarMode(\"lessons\")).then(() => GrammarLessonsController.showLibrary())",
    "grammar-unit": "GrammarLessonsController.showUnit(\"pointing-and-asking\")",
    "grammar-lesson-1": lessonOpened("ko-so-a-do"),
    "grammar-lesson-feedback": "GrammarLessonsController.takeQuiz(\"ko-so-a-do\") && document.querySelector(\".grammar-quiz-card .grammar-lesson-choice\").click()",
    "grammar-lesson-2": lessonOpened("kore-kono"),
    "grammar-lesson-3": lessonOpened("ka-question"),
    "grammar-lesson-topic": lessonOpened("wa-topic"),
    "grammar-lesson-desu": lessonOpened("desu"),
    "grammar-lesson-negative": lessonOpened("janai"),
    "grammar-lesson-endings": lessonOpened("ne-yo"),
    // Vocab: My decks and the Dictionary. (The Lessons and Portfolio tabs
    // were removed on 26 November 2026.)
    "vocab-decks": "showView(\"vocab\").then(() => setVocabMode(\"decks\"))",
    "vocab-dictionary": "setVocabMode(\"dictionary\")"
  };
  for (const view of ["dashboard", "kana", "kana-practice", "kana-summary", "grammar", "kanji", "profile", "settings",
    "grammar-lessons", "grammar-unit", "grammar-lesson-1", "grammar-lesson-feedback", "grammar-lesson-2", "grammar-lesson-3", "grammar-lesson-topic", "grammar-lesson-desu", "grammar-lesson-negative", "grammar-lesson-endings",
    "vocab-decks", "vocab-dictionary"]) {
    await window.webContents.executeJavaScript(viewScripts[view] || `showView(${JSON.stringify(view)})`);
    await wait(35);
    const metrics = await window.webContents.executeJavaScript(`(() => {
      const panel = document.querySelector(".view-panel:not([hidden])");
      const rect = panel.getBoundingClientRect();
      return {
        bodyWidth: document.body.scrollWidth,
        bodyHeight: document.body.scrollHeight,
        viewportWidth: innerWidth,
        viewportHeight: innerHeight,
        panelRight: rect.right,
        panelBottom: rect.bottom,
        panelScrollWidth: panel.scrollWidth,
        panelClientWidth: panel.clientWidth,
        panelScrollHeight: panel.scrollHeight,
        panelClientHeight: panel.clientHeight,
        lessonOverflow: (() => {
          const frame = panel.id === "grammarView" ? document.querySelector("#grammarScroll")
            : panel.id === "vocabView" ? document.querySelector("#vocabHomeScroll") : null;
          return frame ? frame.scrollWidth - frame.clientWidth : 0;
        })(),
        shellHeight: document.querySelector(".desktop-shell").scrollHeight,
        sidebarHeight: document.querySelector(".app-sidebar").scrollHeight,
        mainHeight: document.querySelector(".app-shell").scrollHeight,
        kanaState: document.querySelector("#kanaView").dataset.focusState,
        tallestChildren: [...panel.querySelectorAll("*")]
          .map((node) => ({ name: node.id || node.className || node.tagName, bottom: node.getBoundingClientRect().bottom }))
          .sort((left, right) => right.bottom - left.bottom)
          .slice(0, 5)
      };
    })()`);
    assert.ok(metrics.bodyWidth <= metrics.viewportWidth, `${view} widened the ${scale * 100}% window: ${JSON.stringify(metrics)} ${hostDisplay()}`);
    assert.ok(metrics.bodyHeight <= metrics.viewportHeight, `${view} heightened the ${scale * 100}% window: ${JSON.stringify(metrics)}`);
    assert.ok(metrics.panelRight <= metrics.viewportWidth && metrics.panelBottom <= metrics.viewportHeight, `${view} left the viewport at ${scale * 100}%: ${JSON.stringify(metrics)} ${hostDisplay()}`);
    if (view.startsWith("kana")) {
      assert.equal(metrics.kanaState, { kana: "setup", "kana-practice": "practice", "kana-summary": "summary" }[view], `${view} did not reach its state`);
    }
    assert.ok(metrics.panelScrollWidth <= metrics.panelClientWidth, `${view} clipped horizontally at ${scale * 100}%: ${JSON.stringify(metrics)} ${hostDisplay()}`);
    assert.ok(metrics.lessonOverflow <= 1, `${view} scrolls sideways at ${scale * 100}%: ${JSON.stringify(metrics)}`);
  }

  // The folded sidebar: the rail and the page beside it fit at this scale, a
  // practice round still hides it, and the summary brings it back folded.
  const railChecks = {
    dashboard: "setSidebarCollapsed(true); showView(\"dashboard\")",
    "kana-practice": "showView(\"kana\").then(() => document.querySelector(\"#kanaStart\").click())",
    "kana-summary": "document.querySelector(\"#kanaEndSession\").click()"
  };
  for (const [view, open] of Object.entries(railChecks)) {
    await window.webContents.executeJavaScript(`document.querySelector(".desktop-shell").style.transition = "none"; ${open}`);
    await wait(35);
    const rail = await window.webContents.executeJavaScript(`(() => {
      const sidebar = document.querySelector(".app-sidebar");
      const panel = document.querySelector(".view-panel:not([hidden])");
      const controls = [...sidebar.querySelectorAll("#sidebarToggle, #levelTrigger, .sidebar-item")].map((node) => node.getBoundingClientRect());
      return {
        collapsed: document.documentElement.dataset.sidebar === "collapsed",
        sidebarShown: getComputedStyle(sidebar).display !== "none",
        sidebarWidth: sidebar.getBoundingClientRect().width,
        controlsOnScreen: controls.every((rect) => rect.left >= 0 && rect.right <= sidebar.getBoundingClientRect().right + .5 && rect.top >= 0 && rect.bottom <= innerHeight),
        bodyFits: document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight,
        panelFits: panel.scrollWidth <= panel.clientWidth && panel.getBoundingClientRect().right <= innerWidth
      };
    })()`);
    const context = `${view} with the folded sidebar at ${scale * 100}%: ${JSON.stringify(rail)}`;
    assert.equal(rail.collapsed, true, context);
    assert.equal(rail.sidebarShown, view !== "kana-practice", context);
    if (rail.sidebarShown) {
      assert.ok(Math.abs(rail.sidebarWidth - 72) <= 1, context);
      assert.equal(rail.controlsOnScreen, true, context);
    }
    assert.equal(rail.bodyFits && rail.panelFits, true, context);
  }
  await window.webContents.executeJavaScript(`setSidebarCollapsed(false); document.querySelector(".desktop-shell").style.transition = ""`);

  const dialogs = [
    'showView("dashboard"); openCalendar()',
    'accountability.onboarded = false; offerRoutineSetup(); accountability.onboarded = true',
    'showView("grammar"); setGrammarMode("library"); openGrammarDetail("kono")',
    'accountability.onboarded = false; offerRoutineSetup(); accountability.onboarded = true; document.querySelector("#routineSetupAccept").click()'
  ];
  for (const open of dialogs) {
    const metrics = await window.webContents.executeJavaScript(`(async () => {
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      await new Promise(requestAnimationFrame);
      ${open};
      await new Promise(requestAnimationFrame);
      const dialog = document.querySelector("dialog[open]");
      const rect = dialog?.getBoundingClientRect();
      return {
        open: Boolean(dialog),
        top: rect?.top,
        left: rect?.left,
        right: rect?.right,
        bottom: rect?.bottom,
        width: innerWidth,
        height: innerHeight,
        clipped: dialog ? dialog.scrollWidth > dialog.clientWidth + 2 : true
      };
    })()`);
    assert.equal(metrics.open, true, `Dialog did not open at ${scale * 100}%.`);
    assert.ok(metrics.top >= 0 && metrics.left >= 0 && metrics.right <= metrics.width && metrics.bottom <= metrics.height, `Dialog left the viewport at ${scale * 100}%.`);
    assert.equal(metrics.clipped, false, `Dialog clipped at ${scale * 100}%.`);
  }

  // Half the screen beside Notes' window: Skoura may be as narrow as 640,
  // where its sidebar folds to the rail and every section still fits.
  document: {
    const half = { width: 640, height: 680 };
    await window.webContents.executeJavaScript("setNotesBeside(true)");
    window.webContents.enableDeviceEmulation({ screenPosition: "desktop", screenSize: half, viewPosition: { x: 0, y: 0 }, viewSize: half, deviceScaleFactor: 0, scale: 1 });
    for (let attempt = 1; attempt <= 120; attempt += 1) {
      await wait(50);
      if (await window.webContents.executeJavaScript("innerWidth === 640 && document.documentElement.dataset.sidebar === 'collapsed'")) break;
    }
    for (const view of ["dashboard", "kana", "grammar", "grammar-lessons", "grammar-lesson-1", "vocab-decks", "vocab-dictionary", "kanji", "reading", "exam", "profile", "settings"]) {
      await window.webContents.executeJavaScript(viewScripts[view] || `showView(${JSON.stringify(view)})`);
      await wait(60);
      const fit = await window.webContents.executeJavaScript(`(() => {
        const panel = document.querySelector(".view-panel:not([hidden])");
        const frame = panel.id === "grammarView" ? document.querySelector("#grammarScroll") : panel.id === "vocabView" ? document.querySelector("#vocabHomeScroll") : null;
        return {
          width: innerWidth,
          rail: document.documentElement.dataset.sidebar === "collapsed",
          body: document.body.scrollWidth,
          right: panel.getBoundingClientRect().right,
          panel: panel.scrollWidth - panel.clientWidth,
          frame: frame ? frame.scrollWidth - frame.clientWidth : 0
        };
      })()`);
      const context = `${view} at half the screen (640) at ${scale * 100}%: ${JSON.stringify(fit)}`;
      assert.equal(fit.width, half.width, context);
      assert.equal(fit.rail, true, context);
      assert.ok(fit.body <= fit.width && fit.right <= fit.width + .5 && fit.panel <= 0 && fit.frame <= 1, context);
    }
  }
  process.stdout.write(`${scale * 100}% display scale passed (devicePixelRatio ${runtimeScale})\n`);
  window.destroy();
}

app.whenReady().then(runWorker).then(() => app.exit(0)).catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});

setTimeout(() => app.exit(2), 25000).unref();
