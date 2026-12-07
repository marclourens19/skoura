"use strict";

// Trying to break the Kana Test: double-pressing Start and
// starting a second test, Enter pressed after the time ran out, pasting and
// dropping into the answer box, odd input, leaving during End test's
// question, sleeping during the warning, reloading behind the warning, the
// clock set back during a cooldown and a restart, a kana Today timer running
// when kana becomes mastered, Show Kana flipped fast, and damaged records.
// After every attempt the record, the cog, test mode, focus mode, the screen
// guard, the sidebar and Today must all agree.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow, clipboard } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "kana-test-break");

const KEY = "skoura-kana-test-v1";
const HOUR = 60 * 60 * 1000;

async function run() {
  const root = path.resolve(__dirname, "..");
  const win = new BrowserWindow({
    show: false, width: 1180, height: 800,
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  // A script that throws reports where, with the renderer's console.
  const evaluate = (code) => win.webContents.executeJavaScript(code).catch((error) => {
    throw new Error([error.message, ...errors, "--- in ---", code.slice(0, 300)].join("\n"));
  });
  const wait = (ms) => evaluate(`new Promise((resolve) => setTimeout(resolve, ${ms}))`);
  const load = async () => {
    await win.loadFile(path.join(root, "src", "index.html"));
    await wait(400);
    // The main process's guard, recorded (no preload in this window).
    await evaluate(`window.guardCalls = []; window.desktop = { examGuard: async (on) => { guardCalls.push(on); return { ok: true, on }; } }; true`);
  };
  const today = async () => evaluate("localDateKey()");
  // Seeds local storage: the page being left must not save over it.
  const seed = async (record) => {
    await evaluate(`(() => {
      saveJson = () => true;
      saveActiveSessions = () => {};
      localStorage.clear();
      const record = ${JSON.stringify(record)};
      Object.entries(record).forEach(([key, value]) => localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value)));
      return true;
    })()`);
    await load();
  };
  const ownKana = (day) => ({ id: "own-kana", title: "My kana", type: "kana", date: day, repeat: "daily", durationMinutes: 10, createdAt: 1, order: 0 });
  const accountability = (day) => ({ onboarded: true, tasks: [ownKana(day)], completions: {} });
  const openKana = () => evaluate(`(async () => { await showView("kana"); await new Promise((r) => setTimeout(r, 100)); return true; })()`);
  const start = (script = "hiragana") => evaluate(`(() => { elements.kanaTestCards.querySelector('[data-kana-test-start="${script}"]').click(); return true; })()`);
  const item = () => evaluate(`(() => {
    const prompt = document.getElementById("kanaTestPrompt").textContent;
    const found = kanaTestRun.items[kanaTestRun.index];
    return { id: found.id, prompt, reading: found.reading, answers: found.answers, progress: document.getElementById("kanaTestProgress").textContent };
  })()`);
  const submit = (typed) => evaluate(`(() => {
    document.getElementById("kanaTestInput").value = ${JSON.stringify(typed)};
    document.getElementById("kanaTestForm").requestSubmit();
    return true;
  })()`);
  const endTest = () => evaluate(`(() => {
    if (!kanaTestRun) return false;
    document.getElementById("kanaTestEnd").click();
    document.getElementById("kanaTestConfirmEnd")?.click();
    return true;
  })()`);
  const done = () => evaluate(`(() => { document.getElementById("kanaTestDone").click(); return true; })()`);
  const blur = () => evaluate(`window.dispatchEvent(new Event("blur")); true`);
  const focus = () => evaluate(`window.dispatchEvent(new Event("focus")); true`);

  // Everything that has to agree, by name; the names that don't.
  const disagreements = () => evaluate(`(() => {
    const record = loadKanaTestRecord();
    const now = Date.now();
    const button = KanaTest.knowButton(record, now);
    const running = KanaTest.SCRIPTS.filter((script) => record.scripts[script].running);
    const shown = kanaShown();
    const inTest = Boolean(kanaTestRun);
    const checks = {
      // The run on screen and the record's running test are the same one.
      running: inTest ? running.length === 1 && running[0] === kanaTestRun.script : running.length === 0,
      // The cog's button: hidden once mastered and in test mode.
      cog: elements.kanaKnowSetting.hidden === (!button.shown || record.testMode),
      cogText: !button.until || elements.kanaKnowButton.textContent.startsWith("Try again in"),
      testMode: elements.kanaView.dataset.kanaTestMode === (record.testMode ? "on" : "off"),
      // Focus mode (no sidebar) while items show, as any practice round;
      // Kana in the sidebar with kanaShown().
      focusMode: document.querySelector(".desktop-shell").classList.contains("is-focus-practice") === (inTest && kanaTestFocus.state === "practice"),
      sidebar: elements.kanaNav.hidden === !shown,
      mastered: kanaMastered() === KanaTest.known(record),
      today: tasksForDate(localDateKey()).some((task) => task.id === "own-kana") === shown,
      kanaView: shown || elements.kanaView.hidden,
      // The screen guard: on only while items show.
      guard: document.documentElement.classList.contains("is-exam-guarded") === (inTest && kanaTestFocus.state === "practice"),
      // No kana timer for a hidden kana task.
      timer: shown || !activeSessionStore.get("kana")
    };
    // On the results, Kana is still as it was until Done (or leaving them):
    // that is when a final pass hides it.
    const settling = Boolean(kanaTestOutcome) ? ["testMode", "sidebar", "kanaView", "timer", "today"] : [];
    return Object.keys(checks).filter((name) => !checks[name] && !settling.includes(name));
  })()`);
  const agree = async (label) => {
    assert.deepEqual(await disagreements(), [], `${label}: everything agrees`);
  };
  const saved = () => evaluate(`JSON.parse(localStorage.getItem("${KEY}"))`);
  let day = await (async () => { await load(); return today(); })();
  let now;

  // 1. Double-pressing Start, and starting another test while one runs.
  await seed({ "japanese-accountability-v1": accountability(day), [KEY]: { version: 1, testMode: true } });
  await openKana();
  await agree("test mode");
  await evaluate(`(() => {
    const button = elements.kanaTestCards.querySelector('[data-kana-test-start="hiragana"]');
    button.click();
    button.click();
    startKanaTest("katakana");
    startKanaTest("hiragana");
    return true;
  })()`);
  now = await item();
  assert.equal(now.progress, "1 of 114", "one test, on its first item");
  assert.equal(await evaluate("kanaTestRun.script"), "hiragana");
  now = await saved();
  assert.deepEqual([Boolean(now.scripts.hiragana.running), Boolean(now.scripts.katakana?.running)], [true, false], "only hiragana is running");
  await agree("double Start");

  // 2. Enter pressed after the time ran out, before the clock's next tick,
  //    is late: blank, however right.
  now = await item();
  await submit(now.reading);
  assert.equal(await evaluate(`kanaTestRun.answers[${JSON.stringify(now.id)}]`), now.reading, "on time counts");
  now = await item();
  await evaluate(`(() => {
    window.clearInterval(kanaTestClockTimer);
    kanaTestRun.deadline = performance.now() - 1;
    document.getElementById("kanaTestInput").value = ${JSON.stringify(now.reading)};
    document.getElementById("kanaTestForm").requestSubmit();
    return true;
  })()`);
  assert.equal(await evaluate(`kanaTestRun.answers[${JSON.stringify(now.id)}]`), "", "a late Enter is blank");
  assert.equal((await item()).progress, "3 of 114");
  await agree("late Enter");

  // 3. Nothing can be pasted or dropped into the answer box; typing works.
  clipboard.writeText("ka");
  await evaluate(`document.getElementById("kanaTestInput").focus(); document.getElementById("kanaTestInput").value = ""; true`);
  win.webContents.paste();
  await wait(200);
  assert.equal(await evaluate(`document.getElementById("kanaTestInput").value`), "", "a real paste puts nothing in the box");
  now = await evaluate(`(() => {
    const input = document.getElementById("kanaTestInput");
    return ["paste", "drop"].map((type) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      return event.defaultPrevented;
    });
  })()`);
  assert.deepEqual(now, [true, true], "paste and drop are refused");
  win.webContents.insertText("ka");
  await wait(200);
  assert.equal(await evaluate(`document.getElementById("kanaTestInput").value`), "ka", "typing still works");
  clipboard.clear();

  // 4. Odd input: spaces, capitals and full-width letters are the same
  //    answer; kana typed into the box (a Japanese keyboard left on) is not.
  for (const [shape, right] of [["spaced", true], ["capitals", true], ["full-width", true], ["ideographic space", true], ["kana", false], ["blank", false]]) {
    now = await item();
    const typed = {
      spaced: `  ${now.reading} `,
      capitals: now.reading.toUpperCase(),
      "full-width": [...now.reading].map((ch) => String.fromCharCode(ch.charCodeAt(0) + 0xfee0)).join(""),
      "ideographic space": `${now.reading}　`,
      kana: now.prompt,
      blank: "   "
    }[shape];
    await submit(typed);
    const counted = await evaluate(`KanaTest.isCorrect(kanaTestRun.items.find((candidate) => candidate.id === ${JSON.stringify(now.id)}), kanaTestRun.answers[${JSON.stringify(now.id)}])`);
    assert.equal(counted, right, `${shape} input (${JSON.stringify(typed)})`);
  }
  await agree("odd input");

  // 5. Leaving while End test's question is up warns instead; the guard
  //    stays on behind the warning; the PC sleeping behind the warning
  //    doesn't count (nothing counts while it's up, as in the SJP-5 exam),
  //    and sleeping after Continue ends the test.
  await evaluate(`document.getElementById("kanaTestEnd").click(); true`);
  await blur();
  assert.deepEqual(await evaluate(`[...document.querySelectorAll("#kanaTestPage .kana-test-overlay button")].map((b) => b.textContent)`), ["I understand, continue the test"], "the warning replaces the question");
  assert.equal(await evaluate(`document.documentElement.classList.contains("is-exam-guarded")`), true, "the guard stays on behind the warning");
  await agree("warning");
  await focus();
  await evaluate(`kanaTestLeft("sleep"); true`);
  now = await saved();
  assert.deepEqual([now.scripts.hiragana.running?.leaves, now.scripts.hiragana.lastFailedAt || 0], [1, 0], "sleep behind the warning doesn't count");
  assert.equal(await evaluate(`Boolean(document.querySelector("#kanaTestPage .kana-test-overlay"))`), true, "the warning stays");
  await agree("sleep behind the warning");
  await evaluate(`document.getElementById("kanaTestContinue").click(); true`);
  await wait(200);
  await evaluate(`kanaTestLeft("sleep"); true`);
  now = await saved();
  assert.deepEqual([now.scripts.hiragana.running, now.scripts.hiragana.lastFailedAt > 0], [null, true], "sleep after Continue is the second leave: a fail");
  assert.match(await evaluate(`document.getElementById("kanaTestResultRate").textContent`), /^You left Skoura a second time/);
  await agree("sleep after the warning");
  // Leaving on the results counts for nothing.
  await blur();
  await focus();
  await agree("leaving on the results");
  await done();
  await wait(100);
  await agree("after a fail");

  // 6. Reloading behind the warning is a fail at the next start, and the
  //    learner comes back to a cooling card.
  await seed({ "japanese-accountability-v1": accountability(day), [KEY]: { version: 1, testMode: true } });
  await openKana();
  await start();
  await submit("a");
  await blur();
  assert.equal((await saved()).scripts.hiragana.running.leaves, 1, "the leave is saved");
  await load();
  now = await saved();
  assert.deepEqual([now.scripts.hiragana.running, now.scripts.hiragana.lastFailedAt > 0], [null, true], "the reload is a fail");
  await openKana();
  assert.equal(await evaluate(`elements.kanaTestCards.querySelector('[data-kana-test-start="hiragana"]').disabled`), true, "hiragana cools down");
  await agree("reload behind the warning");

  // 7. The clock set back three hours during the cooldown: still locked,
  //    with the wait from the fail; no way to start; and after a restart.
  const failedAt = now.scripts.hiragana.lastFailedAt;
  now = await evaluate(`(() => {
    const realNow = Date.now;
    Date.now = () => realNow() - 3 * ${HOUR};
    applyKanaTestMode();
    startKanaTest("hiragana");
    const result = {
      running: Boolean(kanaTestRun),
      disabled: elements.kanaTestCards.querySelector('[data-kana-test-start="hiragana"]').disabled,
      until: KanaTest.nextTryAt(loadKanaTestRecord(), "hiragana", Date.now())
    };
    Date.now = realNow;
    applyKanaTestMode();
    return result;
  })()`);
  assert.deepEqual([now.running, now.disabled, now.until], [false, true, failedAt + HOUR], "the clock set back doesn't shorten the wait");
  await load();
  await openKana();
  now = await evaluate(`({ disabled: elements.kanaTestCards.querySelector('[data-kana-test-start="hiragana"]').disabled, katakana: elements.kanaTestCards.querySelector('[data-kana-test-start="katakana"]').disabled })`);
  assert.deepEqual(now, { disabled: true, katakana: false }, "after a restart: hiragana still cools down, katakana can start");
  await agree("restart during the cooldown");

  // 8. A kana task's timer running on Today when the last test is passed:
  //    the timer stops with Kana hidden, and the task stays saved.
  await seed({ "japanese-accountability-v1": accountability(day), [KEY]: { version: 1, testMode: true, scripts: { hiragana: { passedAt: Date.now() - HOUR } } } });
  await evaluate(`(async () => {
    const task = accountability.tasks.find((candidate) => candidate.id === "own-kana");
    startKanaAccountabilityTask(task, localDateKey());
    await new Promise((r) => setTimeout(r, 100));
    return true;
  })()`);
  assert.equal(await evaluate(`Boolean(activeSessionStore.get("kana"))`), true, "the kana timer is running");
  await start("katakana");
  await evaluate(`(() => {
    let guard = 0;
    while (kanaTestRun && kanaTestRun.script === "katakana") {
      if ((guard += 1) > 300) throw new Error("stuck");
      document.getElementById("kanaTestInput").value = kanaTestRun.items[kanaTestRun.index].reading;
      document.getElementById("kanaTestForm").requestSubmit();
    }
    return true;
  })()`);
  await wait(100);
  assert.equal(await evaluate(`document.getElementById("kanaTestResultTitle").textContent`), "Katakana passed");
  await agree("the results of the final pass");
  await done();
  await wait(1200);
  now = await evaluate(`({ timer: Boolean(activeSessionStore.get("kana")), kept: accountability.tasks.some((task) => task.id === "own-kana"), today: !elements.dashboardView.hidden })`);
  assert.deepEqual(now, { timer: false, kept: true, today: true }, "the timer stopped, the task kept, Today shown");
  await agree("mastered with a kana timer running");

  // 8b. The same, but leaving the final results for another section from
  //     the sidebar instead of Done: that section shows, and Kana hides.
  await seed({ "japanese-accountability-v1": accountability(day), [KEY]: { version: 1, testMode: true, scripts: { hiragana: { passedAt: Date.now() - HOUR } } } });
  await openKana();
  await start("katakana");
  await evaluate(`(() => {
    let guard = 0;
    while (kanaTestRun) {
      if ((guard += 1) > 300) throw new Error("stuck");
      document.getElementById("kanaTestInput").value = kanaTestRun.items[kanaTestRun.index].reading;
      document.getElementById("kanaTestForm").requestSubmit();
    }
    return true;
  })()`);
  await wait(100);
  await evaluate(`(() => { elements.grammarNav.click(); return true; })()`);
  await wait(1200);
  now = await evaluate(`({ grammar: !elements.grammarView.hidden, dashboard: !elements.dashboardView.hidden, kana: !elements.kanaView.hidden, nav: !elements.kanaNav.hidden, outcome: Boolean(kanaTestOutcome) })`);
  assert.deepEqual(now, { grammar: true, dashboard: false, kana: false, nav: false, outcome: false }, "Grammar opens, Kana hidden");
  await agree("leaving the final results by the sidebar");

  // 9. Show Kana flipped fast: wherever it stops, everything agrees, and the
  //    saved setting is the switch's.
  await evaluate(`(async () => { await showView("settings"); return true; })()`);
  for (const flips of [5, 6]) {
    await evaluate(`(() => {
      for (let i = 0; i < ${flips}; i += 1) {
        elements.settingsShowKana.checked = !elements.settingsShowKana.checked;
        elements.settingsShowKana.dispatchEvent(new Event("change"));
      }
      return true;
    })()`);
    await wait(150);
    now = await evaluate(`({ on: elements.settingsShowKana.checked, saved: JSON.parse(localStorage.getItem(SETTINGS_KEY)).showKana, shown: kanaShown() })`);
    assert.equal(now.on, now.saved, "the switch is what's saved");
    assert.equal(now.shown, now.on, "Kana follows the switch");
    await agree(`Show Kana flipped ${flips} times`);
  }
  // Mastered stays mastered, and the cog's button never comes back.
  await evaluate(`(async () => { elements.settingsShowKana.checked = true; elements.settingsShowKana.dispatchEvent(new Event("change")); await showView("kana"); return true; })()`);
  assert.deepEqual(await evaluate(`[kanaMastered(), elements.kanaKnowSetting.hidden, elements.kanaView.dataset.kanaTestMode]`), [true, true, "off"]);
  await agree("Show Kana on, on the Kana page");

  // 10. Damaged records: the page still works and everything agrees.
  const damaged = [
    "not json",
    "null",
    "[1,2,3]",
    { version: 99, testMode: "yes", scripts: "none" },
    { testMode: true, scripts: { romaji: { passedAt: Date.now() }, hiragana: { passedAt: "yesterday", lastFailedAt: -5, running: { startedAt: "now", leaves: 9 } } } },
    { testMode: true, scripts: { hiragana: { passedAt: Date.now(), running: { startedAt: Date.now(), seed: 1, leaves: 0 } }, katakana: { lastFailedAt: Date.now() - 10, running: { startedAt: Date.now(), seed: 2, leaves: 1 } } } }
  ];
  for (const record of damaged) {
    await seed({ "japanese-accountability-v1": accountability(day), [KEY]: record });
    await openKana();
    await agree(`damaged record ${JSON.stringify(record).slice(0, 60)}`);
    now = await evaluate(`(() => {
      const record = loadKanaTestRecord();
      return { running: KanaTest.SCRIPTS.some((script) => record.scripts[script].running), extra: Object.keys(record.scripts).sort().join() };
    })()`);
    assert.deepEqual(now, { running: false, extra: "hiragana,katakana" }, "nothing left running, only the two scripts");
  }

  assert.deepEqual(errors, [], "no console errors");
  console.log("Kana Test break-it tests passed (double Start, late Enter, paste and drop, odd input, leaving during End test, sleep behind the warning and after it, reload behind the warning, the clock set back, a restart in the cooldown, a kana timer at mastery, Show Kana flipped fast, damaged records; everything agrees after each).");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 180000).unref();
