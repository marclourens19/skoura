"use strict";

// Kana mastered. Passing both Kana Tests masters kana and
// hides Kana like Anki turned off: the sidebar item, showView("kana"), kana
// tasks and the Kana drill tiles on Today. The routine's kana drill is
// retired; nothing is deleted. Settings › "Show Kana" brings Kana back for
// practice and Kana stays mastered. Profile says Mastered, with the day and
// a bar all Mastered; Exam's Course Progress ticks Kana. Milestones not yet
// earned in a hidden section (Kana mastered and hidden, Anki off) leave the
// totals, In progress and the subject buttons, and come back with the
// section; earned ones never go.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "kana-mastered");

const KEY = "skoura-kana-test-v1";
const HOUR = 60 * 60 * 1000;
// N5's milestones, and the nine about kana (eight Kana ones and the
// Journey's first kana session).
const ALL = 78;
const KANA = 9;

async function run() {
  const root = path.resolve(__dirname, "..");
  const win = new BrowserWindow({
    show: false, width: 1180, height: 800,
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  // A script that throws reports where, from the renderer's console.
  const evaluate = (code) => win.webContents.executeJavaScript(code).catch((error) => {
    throw new Error([error.message, ...errors, "--- in ---", code.slice(0, 300)].join("\n"));
  });
  const wait = (ms) => evaluate(`new Promise((resolve) => setTimeout(resolve, ${ms}))`);
  const load = async () => {
    await win.loadFile(path.join(root, "src", "index.html"));
    await wait(400);
  };
  const seed = (code) => evaluate(`(() => {
    const now = Date.now();
    const HOUR = ${HOUR};
    localStorage.clear();
    const record = ${code};
    Object.entries(record).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)));
    return true;
  })()`);
  await load();
  const today = await evaluate("localDateKey()");
  const ownKana = { id: "own-kana", title: "My kana", type: "kana", date: today, repeat: "daily", durationMinutes: 10, createdAt: 1, order: 0 };
  const ownVocab = { id: "own-vocab", title: "My vocab", type: "vocab", date: today, repeat: "daily", durationMinutes: 10, createdAt: 2, order: 1 };
  const accountability = (routine) => JSON.stringify({ onboarded: true, tasks: [ownKana, ownVocab], completions: {}, ...(routine ? { routine } : {}) });
  const routineWithKana = { level: "N5", tier: "light", knowsKana: false, usesAnki: false };
  // Kana earned before: Katakana vowels and the Journey's first kana session.
  const ledger = JSON.stringify({ earned: { "kana-katakana-vowels": { at: Date.now() - 5 * 24 * HOUR, estimated: false, basis: "recorded" }, "n5-first-kana-session": { at: Date.now() - 6 * 24 * HOUR, estimated: false, basis: "recorded" } } });

  // Everything the session hides or shows, in one read.
  const look = () => evaluate(`(async () => {
    const shown = (node) => Boolean(node) && !node.hidden && getComputedStyle(node).display !== "none";
    const day = localDateKey();
    await showView("dashboard");
    await new Promise((resolve) => setTimeout(resolve, 50));
    openTaskEditor();
    const tile = elements.taskTypeTiles.querySelector('[data-type="kana"]');
    const form = { tile: shown(tile), type: elements.taskType.value };
    elements.taskDialog?.close?.();
    const quick = Boolean(makeQuickAdd(day).querySelector('[data-template="kana-drill"]'));
    await showView("kana");
    const kanaOpens = !elements.kanaView.hidden;
    await showView("dashboard");
    const milestones = profileMilestoneState("N5");
    const section = (item) => profileMilestoneSection(item);
    return {
      mastered: kanaMastered(),
      shown: kanaShown(),
      nav: shown(elements.kanaNav),
      kanaOpens,
      today: tasksForDate(day).map((task) => task.id).filter((id) => id.startsWith("own-")),
      routineKana: tasksForDate(day).filter((task) => task.routinePreset && task.type === "kana").length,
      form,
      quick,
      settingsRow: shown(elements.settingsShowKanaRow),
      settingsOn: elements.settingsShowKana.checked,
      settingsText: elements.settingsShowKanaDetail.textContent,
      saved: JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}").showKana,
      total: milestones.items.length,
      earned: milestones.earned.map((item) => item.id).sort(),
      kanaProgress: milestones.progress.filter((item) => section(item) === "kana").length,
      kanaItems: milestones.items.filter((item) => section(item) === "kana").length
    };
  })()`);
  // Profile: the Kana subject card, the Overview's count, and the Milestones
  // page's count and subject buttons.
  const profile = () => evaluate(`(async () => {
    await showView("profile");
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (typeof profileMilestonesOpen !== "undefined" && profileMilestonesOpen) closeProfileMilestones();
    renderProfileStats();
    const card = document.getElementById("profileSubject-kana")?.closest(".profile-subject");
    const overview = document.querySelector(".profile-milestones-count")?.textContent || "";
    openProfileMilestones();
    const page = document.querySelector(".profile-milestone-summary .grammar-library-total")?.textContent || "";
    const subjects = Object.fromEntries([...document.querySelectorAll("[data-profile-milestone-subject]")]
      .map((button) => [button.dataset.profileMilestoneSubject, button.querySelector(".grammar-library-category-count").textContent]));
    closeProfileMilestones();
    return {
      figure: card?.querySelector(".profile-subject-figures > div")?.textContent || "",
      bar: [...(card?.querySelectorAll(".profile-stage-part") || [])].map((part) => part.dataset.tone + " " + part.style.width),
      tiles: [...(card?.querySelectorAll(".profile-stage-tile") || [])].map((tile) => tile.textContent),
      dates: card?.querySelector(".profile-subject-total")?.textContent || "",
      next: card?.querySelector(".profile-subject-next")?.textContent || "",
      open: [...(card?.querySelectorAll("button") || [])].map((button) => button.textContent),
      overview,
      page,
      subjects
    };
  })()`);
  // Exam's Course Progress: the kana box.
  const course = () => evaluate(`(async () => {
    await showView("exam");
    for (let i = 0; i < 200 && !document.querySelector('.exam-certification-part[data-part="kana"]'); i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    rendererControllers.get("exam").refreshHome?.();
    const box = document.querySelector('.exam-certification-part[data-part="kana"]');
    const result = {
      done: box.classList.contains("is-done"),
      count: box.querySelector(".vh-stage-bottom strong").textContent,
      share: box.querySelector(".vh-stage-share").textContent,
      label: box.getAttribute("aria-label")
    };
    await showView("dashboard");
    return result;
  })()`);
  const showKana = (on) => evaluate(`(async () => {
    await showView("settings");
    elements.settingsShowKana.checked = ${on};
    elements.settingsShowKana.dispatchEvent(new Event("change"));
    await new Promise((resolve) => setTimeout(resolve, 100));
    return true;
  })()`);
  const ledgerNow = () => evaluate(`JSON.parse(localStorage.getItem(MILESTONES_EARNED_KEY)).earned`);
  let now;

  // 1. One script passed hides nothing; Course Progress counts it.
  await seed(`{ "japanese-accountability-v1": ${accountability(routineWithKana)}, "${KEY}": { version: 1, scripts: { hiragana: { passedAt: now - HOUR } } }, "${"skoura-milestones-earned-v1"}": ${ledger} }`);
  await load();
  await evaluate(`applyRoutine(${JSON.stringify(routineWithKana)}).then(() => true)`);
  now = await look();
  assert.deepEqual(
    [now.mastered, now.shown, now.nav, now.kanaOpens, now.today, now.routineKana, now.form, now.quick, now.settingsRow],
    [false, true, true, true, ["own-kana", "own-vocab"], 1, { tile: true, type: "kana" }, true, false],
    "a partial pass hides nothing"
  );
  assert.deepEqual([now.total, now.kanaItems], [ALL, KANA], "every milestone counts");
  now = await course();
  assert.deepEqual([now.done, now.count, now.share], [false, "1/2", "Complete"], "one script counted");

  // 2. Passing katakana masters kana. Done goes to Today, and Kana is hidden.
  //    The routine's kana drill, already done today, is retired without
  //    asking; its completion stays in the history.
  await evaluate(`(() => {
    const drill = tasksForDate(localDateKey()).find((task) => task.routinePreset && task.type === "kana");
    setTaskComplete(drill.id, localDateKey(), true);
    window.drillId = drill.id;
    return true;
  })()`);
  await evaluate(`(async () => { await showView("kana"); saveKanaTestRecord(KanaTest.setTestMode(loadKanaTestRecord(), true)); applyKanaTestMode(); return true; })()`);
  await evaluate(`(() => { elements.kanaTestCards.querySelector('[data-kana-test-start="katakana"]').click(); return true; })()`);
  await evaluate(`(() => {
    const items = KanaTest.itemsFor("katakana");
    let guard = 0;
    while (!document.getElementById("kanaTestPage").hidden) {
      if ((guard += 1) > 300) throw new Error("stuck");
      const item = items.find((candidate) => candidate.prompt === document.getElementById("kanaTestPrompt").textContent);
      document.getElementById("kanaTestInput").value = item.reading;
      document.getElementById("kanaTestForm").requestSubmit();
    }
    return true;
  })()`);
  await wait(100);
  assert.equal(await evaluate(`document.getElementById("kanaTestResultRate").textContent`), "127 of 127 right. Both tests are passed, so Kana is marked as mastered.");
  // While the results show, Kana stays (the learner is reading them).
  assert.equal(await evaluate(`!elements.kanaView.hidden && !document.getElementById("kanaTestResults").hidden`), true, "the results stay on screen");
  await evaluate(`document.getElementById("kanaTestDone").click(); true`);
  await wait(1200);
  now = await evaluate(`({
    dashboard: !elements.dashboardView.hidden,
    kana: !elements.kanaView.hidden,
    focus: document.querySelector(".desktop-shell").classList.contains("is-focus-practice"),
    nav: !elements.kanaNav.hidden,
    testMode: JSON.parse(localStorage.getItem("${KEY}")).testMode,
    routine: accountability.routine.knowsKana,
    asked: elements.routineConfirmDialog.open,
    history: accountability.completions[completionKey(drillId, localDateKey())] === true,
    kept: accountability.tasks.filter((task) => task.type === "kana").map((task) => [task.id.startsWith("own-") ? task.id : "routine", Boolean(task.retiredOn)])
  })`);
  assert.deepEqual(
    [now.dashboard, now.kana, now.focus, now.nav, now.testMode, now.routine, now.asked, now.history],
    [true, false, false, false, false, true, false, true],
    "Done: Today, the sidebar back without Kana, test mode over, the routine knows kana"
  );
  assert.deepEqual(now.kept, [["own-kana", false], ["routine", true]], "nothing deleted: the own task kept, the routine drill retired");
  now = await look();
  assert.deepEqual(
    [now.mastered, now.shown, now.nav, now.kanaOpens, now.today, now.routineKana, now.form, now.quick],
    [true, false, false, false, ["own-vocab"], 0, { tile: false, type: "vocab" }, false],
    "mastered: Kana hidden everywhere, a new task starts on the next type shown (Anki is off here)"
  );
  assert.deepEqual([now.settingsRow, now.settingsOn, now.settingsText], [true, false, "You've mastered kana, so Kana is hidden. Turn this on to use it for practice."], "Show Kana appears, off");
  assert.deepEqual([now.total, now.kanaItems, now.kanaProgress, now.earned], [ALL - KANA + 2, 2, 0, ["kana-katakana-vowels", "n5-first-kana-session"]], "unearned kana milestones leave; earned ones stay");
  now = await profile();
  assert.equal(now.figure, "Mastered");
  assert.match(now.dates, /^Kana Test passed .+ \d{4}$/);
  assert.deepEqual(now.bar, ["green 100%"], "the bar is all Mastered");
  assert.match(now.tiles.join("|"), /^Not practiced0\|Building0\|Developing0\|Mastered\d+$/);
  assert.deepEqual([now.next, now.open], ["", []], "no practice line, no way into hidden Kana");
  assert.equal(now.overview, `2 of ${ALL - KANA + 2} earned`);
  assert.equal(now.page, `2 of ${ALL - KANA + 2} earned`);
  assert.equal(now.subjects.kana, "1", "Kana's button stays for what was earned in it");
  now = await course();
  assert.deepEqual([now.done, now.count, now.share], [true, "2/2", "✓"], "Course Progress: ticked");
  assert.equal(await evaluate(`CertificationEligibility.check({ earned: () => null, vocabStore: null, cardIds: [], testedOut: { hiragana: true, katakana: true } }).parts.find((part) => part.id === "kana").done`), true, "eligibility counts the tests");

  // 3. A restart keeps it all.
  await load();
  now = await look();
  assert.deepEqual([now.mastered, now.shown, now.nav, now.today, now.settingsRow, now.total], [true, false, false, ["own-vocab"], true, ALL - KANA + 2], "after a restart");

  // 4. Show Kana brings Kana back for practice; Kana stays mastered, and the
  //    milestones come back.
  await showKana(true);
  now = await look();
  assert.deepEqual(
    [now.mastered, now.shown, now.nav, now.kanaOpens, now.today, now.routineKana, now.form, now.quick, now.saved],
    [true, true, true, true, ["own-kana", "own-vocab"], 0, { tile: true, type: "kana" }, true, true],
    "Show Kana: Kana back, still mastered, the routine drill stays retired"
  );
  assert.deepEqual([now.settingsOn, now.settingsText, now.total, now.kanaItems], [true, "You've mastered kana. Kana is shown for practice.", ALL, KANA], "every milestone counts again");
  now = await evaluate(`(async () => {
    await showView("kana");
    return { testMode: elements.kanaView.dataset.kanaTestMode, practice: !elements.kanaPracticePanel.hidden, know: !elements.kanaKnowSetting.hidden };
  })()`);
  assert.deepEqual(now, { testMode: "off", practice: true, know: false }, "Kana opens on practice, no test button");
  now = await profile();
  assert.deepEqual([now.figure, now.open], ["Mastered", ["Open Kana"]], "Profile still says mastered, with a way in");
  assert.equal(now.overview, `2 of ${ALL} earned`);
  await load();
  now = await look();
  assert.deepEqual([now.shown, now.nav, now.settingsOn], [true, true, true], "Show Kana is kept after a restart");

  // 5. Turning it off hides Kana again, even from the Kana page.
  await evaluate(`(async () => { await showView("kana"); return true; })()`);
  await evaluate(`(() => { elements.settingsShowKana.checked = false; elements.settingsShowKana.dispatchEvent(new Event("change")); return true; })()`);
  await wait(100);
  assert.deepEqual(await evaluate(`({ kana: !elements.kanaView.hidden, dashboard: !elements.dashboardView.hidden })`), { kana: false, dashboard: true }, "off from the Kana page goes to Today");
  now = await look();
  assert.deepEqual([now.shown, now.nav, now.total], [false, false, ALL - KANA + 2]);

  // 6. Anki off too, then each turned back on. (N5 has no Anki milestones
  //    yet, so Anki off moves no totals; the switch still answers.)
  await evaluate(`(async () => {
    await showView("settings");
    elements.settingsUseAnki.checked = false;
    elements.settingsUseAnki.dispatchEvent(new Event("change"));
    await new Promise((resolve) => setTimeout(resolve, 200));
    return true;
  })()`);
  now = await look();
  assert.deepEqual([await evaluate("ankiEnabled()"), now.shown, now.total, now.earned.length], [false, false, ALL - KANA + 2, 2], "Anki off and Kana mastered");
  assert.deepEqual(await evaluate(`[...profileHiddenSections()].sort()`), ["anki", "kana"]);
  await showKana(true);
  now = await look();
  assert.deepEqual([now.total, await evaluate(`[...profileHiddenSections()]`)], [ALL, ["anki"]], "Kana back, Anki still off");
  await evaluate(`(async () => {
    elements.settingsUseAnki.checked = true;
    elements.settingsUseAnki.dispatchEvent(new Event("change"));
    await new Promise((resolve) => setTimeout(resolve, 200));
    return true;
  })()`);
  now = await look();
  assert.deepEqual([now.total, await evaluate(`[...profileHiddenSections()]`)], [ALL, []], "both back");

  // 7. Earned milestones never go: the ledger still holds them.
  const earnedNow = await ledgerNow();
  assert.ok(earnedNow["kana-katakana-vowels"] && earnedNow["n5-first-kana-session"], "the ledger keeps what was earned");

  // 8. Mastered with no routine at all: nothing to retire, Kana still hides.
  await seed(`{ "japanese-accountability-v1": ${accountability(null)}, "${KEY}": { version: 1, scripts: { hiragana: { passedAt: now - HOUR }, katakana: { passedAt: now - HOUR } } } }`);
  await load();
  now = await look();
  assert.deepEqual([now.mastered, now.shown, now.nav, now.today, now.settingsRow, await evaluate("accountability.routine || null")], [true, false, false, ["own-vocab"], true, null], "no routine");

  // 9. Mastered before this version, with a routine still drilling kana:
  //    the drill is retired at start-up.
  await seed(`{ "japanese-accountability-v1": ${accountability(null)} }`);
  await load();
  await evaluate(`applyRoutine(${JSON.stringify(routineWithKana)}).then(() => true)`);
  assert.equal((await look()).routineKana, 1, "the routine drills kana");
  await evaluate(`localStorage.setItem("${KEY}", JSON.stringify({ version: 1, scripts: { hiragana: { passedAt: Date.now() - ${HOUR} }, katakana: { passedAt: Date.now() - ${HOUR} } } })); true`);
  await load();
  await wait(300);
  now = await look();
  assert.deepEqual([await evaluate("accountability.routine.knowsKana"), now.routineKana, now.nav], [true, 0, false], "retired at start-up");

  assert.deepEqual(errors, [], "no console errors");
  console.log("Kana mastered tests passed (partial pass hides nothing, mastering hides Kana and retires the routine drill, Show Kana brings it back and keeps mastered, restarts, Profile Mastered, Course Progress ticked, milestones with Kana and Anki hidden and back, earned kept).");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 120000).unref();
