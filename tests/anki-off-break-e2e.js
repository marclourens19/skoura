"use strict";

// Trying to break "Use Anki with Skoura" (Settings › Connections): Welcome's
// three ways in, a rapidly flipped switch, a running Anki session, a routine
// change that is cancelled, damaged saved settings, ways round the hidden
// page (start-up view, showView, a page already open), hidden tasks that were
// moved or skipped, reminders, a saved Anki timer, other settings saving over
// it, the capture, the history database failing, milestones, and the task
// dialog's keyboard order. After every attempt the switch, the saved answer,
// the sidebar and Today must all agree.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "anki-off-break");

const SETTINGS = "kana-game-settings-v2";
const ACCOUNTABILITY = "japanese-accountability-v1";
const ACTIVE = "japanese-active-sessions-v1";

async function run() {
  const root = path.resolve(__dirname, "..");
  const indexFile = path.join(root, "src", "index.html");
  const win = new BrowserWindow({
    show: false, width: 1180, height: 800,
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  const evaluate = (code) => win.webContents.executeJavaScript(code);
  const settle = (ms = 250) => evaluate(`new Promise((resolve) => setTimeout(resolve, ${ms}))`);
  const load = async (query) => {
    await win.loadFile(indexFile, query ? { query } : undefined);
    await settle(350);
  };
  // Seeds local storage (raw strings are written as they are, to damage them).
  const seed = async (record) => {
    await evaluate(`(() => {
      // The page being left must not save over the seed as it unloads.
      saveJson = () => true;
      saveActiveSessions = () => {};
      localStorage.clear();
      const record = ${JSON.stringify(record)};
      Object.entries(record).forEach(([key, value]) => localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value)));
    })()`);
  };
  // The switch, the saved answer, the sidebar and Anki Stats agree.
  const consistent = () => evaluate(`(() => {
    const saved = (() => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY))?.useAnki; } catch { return "unreadable"; } })();
    const on = ankiEnabled();
    const navShown = getComputedStyle(elements.ankiStatsNav).display !== "none";
    const rowsShown = getComputedStyle(elements.settingsAnkiDesktopHealth).display !== "none"
      && getComputedStyle(elements.settingsAnkiConnectHealth).display !== "none";
    return {
      on,
      agrees: elements.settingsUseAnki.checked === on && navShown === on && rowsShown === on
        && (ankiInUse === null || saved === ankiInUse) && !elements.settingsUseAnki.disabled
    };
  })()`);
  const flip = (on) => evaluate(`(async () => {
    elements.settingsUseAnki.checked = ${on};
    elements.settingsUseAnki.dispatchEvent(new Event("change"));
    for (let i = 0; i < 40 && elements.settingsUseAnki.disabled; i += 1) await new Promise((resolve) => setTimeout(resolve, 25));
    await new Promise((resolve) => setTimeout(resolve, 50));
  })()`);
  let checks = 0;
  const check = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks += 1; };

  await load();
  const today = await evaluate("localDateKey()");
  const yesterday = await evaluate("shiftDateKey(localDateKey(), -1)");
  const ankiTask = (extra = {}) => ({ id: "own-anki", title: "Anki reviews", type: "anki", ankiMode: "open", date: yesterday, repeat: "daily", createdAt: 1, order: 0, ...extra });
  const kanaTask = { id: "own-kana", title: "Kana", type: "kana", date: today, repeat: "daily", createdAt: 2, order: 1 };
  const onboarded = (tasks = [kanaTask], extra = {}) => ({ [ACCOUNTABILITY]: { onboarded: true, tasks, completions: {}, ...extra } });

  // ---- Welcome -------------------------------------------------------------
  // 1. "Set up my own routine" keeps Anki on (a fresh install, nothing saved).
  await seed({});
  await load();
  const ownRoutine = await evaluate(`(async () => {
    const before = ankiInUse;
    document.querySelector("#routineSetupDecline").click();
    await new Promise((resolve) => setTimeout(resolve, 300));
    return { before, after: ankiInUse, saved: JSON.parse(localStorage.getItem(SETTINGS_KEY)).useAnki, welcomeOpen: elements.routineSetupDialog.open };
  })()`);
  check(ownRoutine, { before: null, after: true, saved: true, welcomeOpen: false }, "Building their own Today keeps Anki on");
  check((await consistent()), { on: true, agrees: true }, "…and everything agrees");

  // 2. Undecided while Welcome is still open: the start-up check leaves the
  // answer to Welcome, even after a restart.
  await seed({});
  await load();
  await load();
  check(await evaluate("({ inUse: ankiInUse, welcome: elements.routineSetupDialog.open })"), { inUse: null, welcome: true }, "Welcome decides, not the start-up check");

  // 3. A routine without "I use Anki" turns Anki off; with it, on plus an Anki task.
  for (const ticked of [false, true]) {
    await seed({});
    await load();
    const result = await evaluate(`(async () => {
      document.querySelector("#routineSetupAccept").click();
      const box = document.querySelector("#routineSetupUsesAnki");
      if (box.checked !== ${ticked}) box.click();
      document.querySelector("#routineSetupConfirm").click();
      await new Promise((resolve) => setTimeout(resolve, 400));
      return { inUse: ankiInUse, anki: tasksForDate(localDateKey()).filter((task) => task.type === "anki").length };
    })()`);
    check(result, { inUse: ticked, anki: ticked ? 1 : 0 }, `Welcome's routine with "I use Anki" ${ticked ? "ticked" : "unticked"}`);
    check((await consistent()).agrees, true, "…and everything agrees");
  }

  // 4. Someone who turned Anki off, then sees Welcome again (an old challenge
  // retired) and skips the routine, keeps their "off".
  await seed({ [SETTINGS]: { useAnki: false }, [ACCOUNTABILITY]: { onboarded: false, tasks: [], completions: {} } });
  await load();
  await evaluate(`(async () => { document.querySelector("#routineSetupDecline").click(); await new Promise((r) => setTimeout(r, 300)); })()`);
  check(await consistent(), { on: false, agrees: true }, "A saved off survives skipping Welcome's routine");

  // ---- The switch ----------------------------------------------------------
  // 5. Flipped twenty times as fast as events arrive: it ends in one clean state.
  await seed(onboarded([ankiTask(), kanaTask]));
  await load();
  await evaluate(`(async () => {
    await showView("settings");
    for (let i = 0; i < 20; i += 1) {
      elements.settingsUseAnki.click();
      elements.settingsUseAnki.dispatchEvent(new Event("change"));
    }
    for (let i = 0; i < 80 && elements.settingsUseAnki.disabled; i += 1) await new Promise((resolve) => setTimeout(resolve, 25));
    await new Promise((resolve) => setTimeout(resolve, 100));
  })()`);
  const rapid = await consistent();
  check(rapid.agrees, true, `A rapidly flipped switch settles in one state ${JSON.stringify(rapid)}`);
  check(await evaluate(`tasksForDate(localDateKey()).some((task) => task.type === "anki")`), rapid.on, "Today's Anki task follows the settled answer");
  check(await evaluate(`accountability.tasks.some((task) => task.id === "own-anki")`), true, "Flipping never deletes the Anki task");

  // 6. A running Anki session blocks turning Anki off, and the switch says so.
  await seed({ [SETTINGS]: { useAnki: true }, ...onboarded([ankiTask(), kanaTask]) });
  await load();
  await evaluate(`(() => { beginAnkiSession(accountability.tasks.find((task) => task.id === "own-anki"), localDateKey(), "today"); })()`);
  await flip(false);
  check(await evaluate(`({ on: ankiInUse, session: Boolean(activeAnkiSession), status: elements.settingsUseAnkiDetail.textContent })`),
    { on: true, session: true, status: "Finish or cancel the Anki session on Today first." }, "Anki stays on while its session runs");
  check((await consistent()).agrees, true, "…and the switch snaps back");
  await evaluate("stopAnkiSession(); true");
  await flip(false);
  check(await consistent(), { on: false, agrees: true }, "Once the session ends, Anki can go off");

  // 7. A routine Anki task done today: turning off asks first. Cancel keeps
  // everything; accepting retires the task and keeps today's completion.
  await seed({ [SETTINGS]: { useAnki: true }, ...onboarded([]) });
  await load();
  const routineTask = await evaluate(`(async () => {
    await applyRoutine({ level: "N5", tier: "light", knowsKana: false, usesAnki: true });
    const task = accountability.tasks.find((item) => item.type === "anki");
    accountability.completions[completionKey(task.id, localDateKey())] = true;
    saveAccountability();
    await showView("settings");
    elements.settingsUseAnki.checked = false;
    elements.settingsUseAnki.dispatchEvent(new Event("change"));
    for (let i = 0; i < 40 && !elements.routineConfirmDialog.open; i += 1) await new Promise((resolve) => setTimeout(resolve, 25));
    const asked = elements.routineConfirmDialog.open;
    const busy = elements.settingsUseAnki.disabled;
    elements.routineConfirmCancel.click();
    await new Promise((resolve) => setTimeout(resolve, 100));
    return { id: task.id, asked, busy, afterCancel: ankiInUse, stillToday: tasksForDate(localDateKey()).some((item) => item.id === task.id) };
  })()`);
  check({ ...routineTask, id: undefined }, { id: undefined, asked: true, busy: true, afterCancel: true, stillToday: true }, "Turning off asks before taking a finished routine task off Today");
  check((await consistent()).agrees, true, "…and a cancel leaves the switch on");
  await evaluate(`(async () => {
    elements.settingsUseAnki.checked = false;
    elements.settingsUseAnki.dispatchEvent(new Event("change"));
    for (let i = 0; i < 40 && !elements.routineConfirmDialog.open; i += 1) await new Promise((resolve) => setTimeout(resolve, 25));
    elements.routineConfirmAccept.click();
    for (let i = 0; i < 40 && elements.settingsUseAnki.disabled; i += 1) await new Promise((resolve) => setTimeout(resolve, 25));
  })()`);
  check(await evaluate(`({
    on: ankiInUse,
    usesAnki: accountability.routine.usesAnki,
    retired: Boolean(accountability.tasks.find((task) => task.id === ${JSON.stringify(routineTask.id)})?.retiredOn),
    kept: accountability.completions[completionKey(${JSON.stringify(routineTask.id)}, localDateKey())] === true
  })`), { on: false, usesAnki: false, retired: true, kept: true }, "Accepting retires the routine's Anki task and keeps today's completion");
  check((await consistent()).agrees, true, "…and everything agrees");

  // 8. An error while changing the routine leaves the switch showing the truth.
  await seed({ [SETTINGS]: { useAnki: true }, ...onboarded([]) });
  await load();
  await evaluate(`(async () => {
    await applyRoutine({ level: "N5", tier: "light", knowsKana: false, usesAnki: true });
    await showView("settings");
    window.__realApply = applyRoutine;
    applyRoutine = async () => { throw new Error("disk full"); };
  })()`);
  await flip(false);
  check(await evaluate(`({ on: ankiInUse, status: elements.settingsUseAnkiDetail.textContent })`),
    { on: true, status: "Skoura couldn’t change this. Try again." }, "A failed change keeps Anki on and says so");
  check((await consistent()).agrees, true, "…and the switch shows on");
  await evaluate("applyRoutine = window.__realApply; true");

  // ---- Damaged or odd saved data -------------------------------------------
  // 9. Odd useAnki values are treated as undecided, never as an answer.
  for (const odd of ["false", 0, 1, null, {}, []]) {
    await seed({ [SETTINGS]: { useAnki: odd }, ...onboarded([ankiTask(), kanaTask]) });
    await load();
    check(await consistent(), { on: true, agrees: true }, `useAnki ${JSON.stringify(odd)} with an Anki task counts as using Anki`);
  }
  await seed({ [SETTINGS]: { useAnki: "true" }, ...onboarded() });
  await load();
  check(await consistent(), { on: false, agrees: true }, `useAnki "true" with no sign of Anki is decided off`);

  // 10. Settings that are not JSON at all, or not an object: Skoura still starts.
  for (const broken of ["{not json", "[]", "42", "null"]) {
    await seed({ [SETTINGS]: broken, ...onboarded([ankiTask(), kanaTask]) });
    await load();
    check(await evaluate("Boolean(document.querySelector('#dashboardView')) && typeof ankiEnabled === 'function' && ankiEnabled()"), true, `Settings saved as ${broken} still loads with Anki on`);
  }

  // 11. Changing other settings (theme, sidebar) never loses the Anki answer.
  await seed({ [SETTINGS]: { useAnki: false }, ...onboarded() });
  await load();
  await evaluate(`(() => { applyTheme("dark"); selectedTheme = "dark"; saveSettings(); setSidebarCollapsed(true); saveSettings(); })()`);
  await load();
  check(await consistent(), { on: false, agrees: true }, "Other settings save around the Anki answer");

  // ---- Ways round the hidden page ------------------------------------------
  // 12. Starting on Anki Stats (the tray's --anki-stats) with Anki off opens Today.
  await seed({ [SETTINGS]: { useAnki: false }, ...onboarded() });
  await load({ view: "anki-stats" });
  check(await evaluate("({ stats: !elements.ankiStatsView.hidden, today: !elements.dashboardView.hidden })"), { stats: false, today: true }, "The Anki Stats start view opens Today while off");

  // 13. showView, a click on the hidden button, and turning off while Anki Stats is open.
  const roundabout = await evaluate(`(async () => {
    await showView("anki-stats");
    const direct = !elements.ankiStatsView.hidden;
    elements.ankiStatsNav.click();
    await new Promise((resolve) => setTimeout(resolve, 200));
    const clicked = !elements.ankiStatsView.hidden;
    decideAnkiInUse(true);
    await showView("anki-stats");
    const openWhenOn = !elements.ankiStatsView.hidden;
    decideAnkiInUse(false);
    await new Promise((resolve) => setTimeout(resolve, 200));
    return { direct, clicked, openWhenOn, leftWhenOff: elements.ankiStatsView.hidden && !elements.dashboardView.hidden };
  })()`);
  check(roundabout, { direct: false, clicked: false, openWhenOn: true, leftWhenOff: true }, "No way into Anki Stats while off");

  // ---- Today ---------------------------------------------------------------
  // 14. Hidden Anki tasks stay hidden even when skipped or moved; the day's
  // counts, the up-next pick and the handoff never name one.
  await seed({
    [SETTINGS]: { useAnki: false },
    [ACCOUNTABILITY]: {
      onboarded: true,
      tasks: [ankiTask(), { ...ankiTask(), id: "once-anki", repeat: "none", date: today, order: 2 }, kanaTask],
      completions: {},
      taskDispositions: { [`own-anki::${today}`]: { kind: "skipped" }, [`once-anki::${today}`]: { kind: "rescheduled", movedTo: await evaluate("shiftDateKey(localDateKey(), 2)") } }
    }
  });
  await load();
  const todayOff = await evaluate(`(async () => {
    renderDashboard();
    const rows = [...document.querySelectorAll(".accountability-task")].map((row) => row.dataset.taskId);
    const listed = collectTasksForDate(localDateKey()).map((task) => task.id);
    setTaskComplete("own-kana", localDateKey(), true, { method: "manual", evidence: "test" });
    const handoff = elements.taskHandoffNext.textContent;
    dismissHandoff();
    return { rows, listed, queue: todaysTaskQueue(localDateKey()).map((task) => task.id), handoff,
      header: document.querySelector("#dashboardTaskHeader")?.textContent.includes("1 of 1") };
  })()`);
  check(todayOff, { rows: ["own-kana"], listed: ["own-kana"], queue: ["own-kana"], handoff: "All planned tasks are done for today.", header: true },
    "Moved and skipped Anki tasks stay hidden, and the day counts without them");

  // 15. Reminders never fire for a hidden Anki task; they do once Anki is back on.
  await seed({ [SETTINGS]: { useAnki: false }, ...onboarded([ankiTask({ notificationEnabled: true, notificationTime: "00:00" }), kanaTask]) });
  await load();
  const reminders = await evaluate(`(() => {
    const sent = [];
    window.desktop = { ...(window.desktop || {}), notify: (title, body) => { sent.push(body); return true; } };
    checkScheduledNotifications();
    const whileOff = [...sent];
    decideAnkiInUse(true);
    checkScheduledNotifications();
    return { whileOff, afterOn: sent };
  })()`);
  check(reminders, { whileOff: [], afterOn: ["Anki reviews"] }, "Anki reminders wait while Anki is off");

  // 16. A saved Anki timer (a crash, or a restored backup) with Anki off is
  // dropped at start-up, not shown.
  await seed({
    [SETTINGS]: { useAnki: false },
    ...onboarded([ankiTask(), kanaTask]),
    [ACTIVE]: { anki: { taskId: "own-anki", dateKey: today, title: "Anki reviews", startedAt: Date.now() - 60000, activeElapsedMs: 60000, lastTickAt: Date.now() - 1000, completed: false, origin: "today" } }
  });
  await load();
  check(await evaluate(`({ session: activeAnkiSession, shown: !elements.ankiSession.hidden, saved: JSON.parse(localStorage.getItem(${JSON.stringify(ACTIVE)}) || "{}").anki || null })`),
    { session: null, shown: false, saved: null }, "A saved Anki timer is dropped while Anki is off");
  // …but with Anki on, the same timer comes back (the normal case still works).
  await seed({
    [SETTINGS]: { useAnki: true },
    ...onboarded([ankiTask(), kanaTask]),
    [ACTIVE]: { anki: { taskId: "own-anki", dateKey: today, title: "Anki reviews", startedAt: Date.now() - 60000, activeElapsedMs: 60000, lastTickAt: Date.now() - 1000, completed: false, origin: "today" } }
  });
  await load();
  check(await evaluate("Boolean(activeAnkiSession) && !elements.ankiSession.hidden"), true, "With Anki on, a saved timer still resumes");
  await evaluate("stopAnkiSession(); true");

  // 17. The task dialog: no Anki tile while off, and the arrow keys skip it.
  await seed({ [SETTINGS]: { useAnki: false }, ...onboarded() });
  await load();
  const dialog = await evaluate(`(() => {
    openTaskEditor();
    const tiles = elements.taskTypeTiles;
    tiles.querySelector('[data-type="kana"]').focus();
    tiles.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    const afterKana = document.activeElement?.dataset.type;
    tiles.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    tiles.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    const wrapped = document.activeElement?.dataset.type;
    const visible = [...tiles.querySelectorAll("[data-type]")].filter((tile) => getComputedStyle(tile).display !== "none").map((tile) => tile.dataset.type);
    elements.taskDialog.close();
    decideAnkiInUse(true);
    openTaskEditor();
    const visibleOn = [...tiles.querySelectorAll("[data-type]")].filter((tile) => getComputedStyle(tile).display !== "none").length;
    elements.taskDialog.close();
    return { afterKana, wrapped, visible, visibleOn };
  })()`);
  check(dialog, { afterKana: "vocab", wrapped: "kana", visible: ["kana", "vocab", "grammar", "kanji", "general"], visibleOn: 6 }, "The Anki tile is out of the dialog and its keyboard order while off");

  // ---- Behind the scenes ---------------------------------------------------
  // 18. The capture never asks Anki while off, and turning on starts from now
  // (reviews done while off stay unread).
  await seed({ [SETTINGS]: { useAnki: false }, ...onboarded(), "japanese-anki-capture-state-v1": { lastCheckedAt: 1000 } });
  await load();
  const capture = await evaluate(`(async () => {
    let asked = 0;
    window.desktop = { ...(window.desktop || {}), ankiConnectSessionReviews: async () => { asked += 1; return { available: true, reviews: [] }; } };
    nextAutomaticAnkiPollAt = 0;
    await pollAutomaticAnkiReviews();
    const whileOff = asked;
    const before = Date.now();
    decideAnkiInUse(true);
    const cursor = ankiCaptureState.lastCheckedAt;
    await pollAutomaticAnkiReviews();
    return { whileOff, cursorFromNow: cursor >= before, askedOnce: asked === 1 };
  })()`);
  check(capture, { whileOff: 0, cursorFromNow: true, askedOnce: true }, "Capture stays quiet while off and resumes from now");

  // 19. The history database failing during the start-up check is survived.
  await seed(onboarded());
  await load();
  const failing = await evaluate(`(async () => {
    ankiInUse = null;
    window.desktop = { ...(window.desktop || {}), loadAnkiHistory: async () => { throw new Error("database locked"); }, ankiConnectProbe: async () => ({ available: true }) };
    await resolveAnkiInUse();
    const withAnkiOpen = ankiInUse;
    ankiInUse = null;
    window.desktop.loadAnkiHistory = async () => ({ error: "unreadable" });
    window.desktop.ankiConnectProbe = async () => { throw new Error("no answer"); };
    await resolveAnkiInUse();
    return { withAnkiOpen, withNothing: ankiInUse };
  })()`);
  check(failing, { withAnkiOpen: true, withNothing: false }, "A failing history database falls back to AnkiConnect, then off");

  // 20. Anki milestones are not judged while Anki is off.
  check(await evaluate(`(() => { decideAnkiInUse(false); return achievementGroupsReady().includes("anki"); })()`), false, "No Anki milestones while off");

  // 21. Settings › Daily routine: no Anki box there, and its routine follows the switch.
  await seed({ [SETTINGS]: { useAnki: false }, ...onboarded([]) });
  await load();
  const settingsRoutine = await evaluate(`(async () => {
    await showView("settings");
    const box = document.querySelector("#routineSettingsUsesAnki");
    const boxHidden = getComputedStyle(box.closest("label")).display === "none";
    elements.routineSettingsSave.click();
    for (let i = 0; i < 40 && !accountability.routine; i += 1) await new Promise((resolve) => setTimeout(resolve, 25));
    const off = accountability.tasks.filter((task) => task.type === "anki" && !task.retiredOn).length;
    elements.settingsUseAnki.checked = true;
    elements.settingsUseAnki.dispatchEvent(new Event("change"));
    for (let i = 0; i < 40 && elements.settingsUseAnki.disabled; i += 1) await new Promise((resolve) => setTimeout(resolve, 25));
    return { boxHidden, off, on: accountability.tasks.filter((task) => task.type === "anki" && !task.retiredOn).length, usesAnki: accountability.routine.usesAnki,
      status: elements.settingsUseAnkiDetail.textContent };
  })()`);
  check(settingsRoutine, { boxHidden: true, off: 0, on: 1, usesAnki: true, status: "On. Your routine has an Anki task again." }, "Settings' routine follows the Anki switch");
  check((await consistent()).agrees, true, "…and everything agrees");

  // 22. Restarts keep every answer exactly.
  for (const answer of [true, false]) {
    await seed({ [SETTINGS]: { useAnki: answer }, ...onboarded([ankiTask(), kanaTask]) });
    await load();
    await load();
    check(await consistent(), { on: answer, agrees: true }, `A saved ${answer ? "on" : "off"} survives restarts`);
  }

  console.log(`Anki on/off break-it review passed (${checks} checks).`);
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 180000).unref();
