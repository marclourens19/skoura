"use strict";

// "Use Anki with Skoura" (Settings › Connections). Off hides Anki everywhere
// (Anki Stats, its Settings rows, Anki tasks and tiles on Today, the
// routine's Anki task) and keeps everything saved; on brings it all back.
// Someone set up before the switch existed keeps Anki when anything shows
// they used it, and has it turned off when nothing does.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "anki-off");

async function run() {
  const root = path.resolve(__dirname, "..");
  const win = new BrowserWindow({
    show: false, width: 1180, height: 800,
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  const evaluate = (code) => win.webContents.executeJavaScript(code);
  const load = async () => {
    await win.loadFile(path.join(root, "src", "index.html"));
    await evaluate("new Promise((resolve) => setTimeout(resolve, 300))");
  };
  const seed = (record) => evaluate(`(() => {
    localStorage.clear();
    const record = ${JSON.stringify(record)};
    Object.entries(record).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)));
  })()`);
  const today = await (async () => { await load(); return evaluate("localDateKey()"); })();
  const ownAnkiTask = { id: "own-anki", title: "Anki reviews", type: "anki", ankiMode: "open", date: today, repeat: "daily", createdAt: 1, order: 0 };
  const kanaTask = { id: "own-kana", title: "Kana", type: "kana", date: today, repeat: "daily", createdAt: 2, order: 1 };

  // 1. An Anki task on Today counts as using Anki: it stays on.
  await seed({ "japanese-accountability-v1": { onboarded: true, tasks: [ownAnkiTask, kanaTask], completions: {} } });
  await load();
  const before = await evaluate(`(() => ({
    inUse: ankiInUse,
    nav: !elements.ankiStatsNav.hidden,
    rows: !elements.settingsAnkiDesktopHealth.hidden && !elements.settingsAnkiConnectHealth.hidden,
    switchOn: elements.settingsUseAnki.checked,
    today: tasksForDate(localDateKey()).map((task) => task.id)
  }))()`);
  assert.deepEqual(before, { inUse: true, nav: true, rows: true, switchOn: true, today: ["own-anki", "own-kana"] });

  // 2. Turning it off hides Anki everywhere and keeps everything saved.
  const off = await evaluate(`(async () => {
    await showView("settings");
    elements.settingsUseAnki.checked = false;
    elements.settingsUseAnki.dispatchEvent(new Event("change"));
    await new Promise((resolve) => setTimeout(resolve, 200));
    await showView("anki-stats");
    const stats = !elements.ankiStatsView.hidden;
    await showView("dashboard");
    openTaskEditor();
    const tile = elements.taskTypeTiles.querySelector('[data-type="anki"]');
    const tileShown = Boolean(tile) && !tile.hidden && getComputedStyle(tile).display !== "none";
    elements.taskDialog?.close?.();
    return {
      inUse: ankiInUse,
      saved: JSON.parse(localStorage.getItem(SETTINGS_KEY)).useAnki,
      nav: getComputedStyle(elements.ankiStatsNav).display !== "none",
      rows: getComputedStyle(elements.settingsAnkiDesktopHealth).display !== "none"
        || getComputedStyle(elements.settingsAnkiConnectHealth).display !== "none",
      stats,
      today: tasksForDate(localDateKey()).map((task) => task.id),
      kept: accountability.tasks.some((task) => task.id === "own-anki"),
      quickAnki: Boolean(document.querySelector('[data-template="anki-flashcards"]')),
      tileShown,
      status: elements.settingsUseAnkiDetail.textContent
    };
  })()`);
  assert.deepEqual(off, {
    inUse: false, saved: false, nav: false, rows: false, stats: false,
    today: ["own-kana"], kept: true, quickAnki: false, tileShown: false,
    status: "Off. Anki Stats and Anki tasks are hidden. Your saved Anki history is kept."
  });

  // 3. The answer is kept after a restart, even with an Anki task saved.
  await load();
  assert.deepEqual(await evaluate("({ inUse: ankiInUse, nav: !elements.ankiStatsNav.hidden })"), { inUse: false, nav: false });

  // 4. Turning it on brings the task and Anki Stats back.
  const on = await evaluate(`(async () => {
    elements.settingsUseAnki.checked = true;
    elements.settingsUseAnki.dispatchEvent(new Event("change"));
    await new Promise((resolve) => setTimeout(resolve, 200));
    await showView("anki-stats");
    return {
      inUse: ankiInUse,
      saved: JSON.parse(localStorage.getItem(SETTINGS_KEY)).useAnki,
      stats: !elements.ankiStatsView.hidden,
      today: tasksForDate(localDateKey()).map((task) => task.id)
    };
  })()`);
  assert.deepEqual(on, { inUse: true, saved: true, stats: true, today: ["own-anki", "own-kana"] });

  // 5. The routine follows the answer: its Anki task leaves Today and comes back.
  await seed({
    "kana-game-settings-v2": { useAnki: true },
    "japanese-accountability-v1": { onboarded: true, tasks: [], completions: {} }
  });
  await load();
  const routine = await evaluate(`(async () => {
    await applyRoutine({ level: "N5", tier: "light", knowsKana: false, usesAnki: true });
    const ankiToday = () => tasksForDate(localDateKey()).filter((task) => task.type === "anki").length;
    const withAnki = { inUse: ankiInUse, anki: ankiToday() };
    await showView("settings");
    elements.settingsUseAnki.checked = false;
    elements.settingsUseAnki.dispatchEvent(new Event("change"));
    await new Promise((resolve) => setTimeout(resolve, 200));
    const routineOff = {
      inUse: ankiInUse,
      usesAnki: accountability.routine.usesAnki,
      current: accountability.tasks.filter((task) => task.type === "anki" && !task.retiredOn).length,
      settingsBox: document.querySelector("#routineSettingsUsesAnki")?.closest("label")?.hidden
    };
    elements.settingsUseAnki.checked = true;
    elements.settingsUseAnki.dispatchEvent(new Event("change"));
    await new Promise((resolve) => setTimeout(resolve, 200));
    return { withAnki, routineOff, back: { usesAnki: accountability.routine.usesAnki, anki: ankiToday() } };
  })()`);
  assert.deepEqual(routine, {
    withAnki: { inUse: true, anki: 1 },
    routineOff: { inUse: false, usesAnki: false, current: 0, settingsBox: true },
    back: { usesAnki: true, anki: 1 }
  });

  // 6. Someone set up before the switch, with no sign of Anki anywhere, has it
  // turned off once Skoura has looked (no history database, no AnkiConnect).
  await seed({ "japanese-accountability-v1": { onboarded: true, tasks: [kanaTask], completions: {} } });
  await load();
  const quiet = await evaluate(`(async () => {
    await resolveAnkiInUse();
    return { inUse: ankiInUse, saved: JSON.parse(localStorage.getItem(SETTINGS_KEY)).useAnki, nav: !elements.ankiStatsNav.hidden };
  })()`);
  assert.deepEqual(quiet, { inUse: false, saved: false, nav: false });

  console.log("Anki on/off review passed.");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 60000).unref();
