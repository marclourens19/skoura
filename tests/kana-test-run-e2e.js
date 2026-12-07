"use strict";

// A Kana Test running: Kana practice's typing screen in
// focus mode, ten seconds an item, no feedback and no going back; then the
// results. Covers a fail one short of the line and its "Practice these"
// (exactly the missed kana), a pass right on the line, a time-out and a late
// answer, ending early, a full pass that masters Kana, a reload and another
// view taking over mid-test. The test never writes Kana's practice data.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "kana-test-run");

const HOUR = 60 * 60 * 1000;
const KEY = "skoura-kana-test-v1";

async function run() {
  const root = path.resolve(__dirname, "..");
  const win = new BrowserWindow({
    show: false, width: 1180, height: 800,
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  const evaluate = (code) => win.webContents.executeJavaScript(code);
  const wait = (ms) => evaluate(`new Promise((resolve) => setTimeout(resolve, ${ms}))`);
  const load = async () => {
    await win.loadFile(path.join(root, "src", "index.html"));
    await wait(300);
  };
  const seed = (code) => evaluate(`(() => {
    const now = Date.now();
    const HOUR = ${HOUR};
    localStorage.clear();
    const record = ${code};
    Object.entries(record).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)));
    window.saveJson = () => {};
    window.saveAccountability = () => {};
    return true;
  })()`);
  const routine = `{ onboarded: true, tasks: [], completions: {}, routine: { level: "N5", tier: "light", knowsKana: true, usesAnki: false } }`;
  const visible = (expression) => `(() => { const node = ${expression}; return Boolean(node) && !node.hidden && getComputedStyle(node).display !== "none"; })()`;
  const openKana = () => evaluate(`(async () => { await showView("kana"); await new Promise((resolve) => setTimeout(resolve, 100)); return true; })()`);
  const start = (script) => evaluate(`(() => { elements.kanaTestCards.querySelector('[data-kana-test-start="${script}"]').click(); return true; })()`);
  const saved = () => evaluate(`JSON.parse(localStorage.getItem("${KEY}"))`);
  const practiceData = () => evaluate(`JSON.stringify([localStorage.getItem(PROGRESS_KEY), localStorage.getItem(KANA_HISTORY_KEY)])`);
  // Answers the items on screen, from the current one: wrong(index) says which
  // to get wrong (index counts from the test's first item). Stops after
  // `count` items, or at the end.
  const answer = (script, wrong, count = 999) => evaluate(`(() => {
    const items = KanaTest.itemsFor("${script}");
    const wrong = ${wrong};
    const input = document.getElementById("kanaTestInput");
    const form = document.getElementById("kanaTestForm");
    let given = 0;
    let guard = 0;
    while (given < ${count} && !document.getElementById("kanaTestPage").hidden) {
      if ((guard += 1) > 300) throw new Error("stuck at " + document.getElementById("kanaTestProgress").textContent);
      const index = Number(document.getElementById("kanaTestProgress").textContent.split(" ")[0]) - 1;
      const prompt = document.getElementById("kanaTestPrompt").textContent;
      const item = items.find((candidate) => candidate.prompt === prompt);
      // A word is typed in another accepted spelling, to show those count.
      input.value = wrong(index) ? "qqq" : item.kind === "word" ? item.answers[item.answers.length - 1] : item.reading;
      form.requestSubmit();
      given += 1;
    }
    return given;
  })()`);
  const screen = () => evaluate(`(() => ({
    flow: ${visible("document.getElementById('kanaTestFlow')")},
    page: ${visible("document.getElementById('kanaTestPage')")},
    results: ${visible("document.getElementById('kanaTestResults')")},
    setup: ${visible("elements.kanaSetupPage")},
    focusMode: document.querySelector(".desktop-shell").classList.contains("is-focus-practice"),
    pill: document.getElementById("kanaTestPill").textContent,
    progress: document.getElementById("kanaTestProgress").textContent,
    clock: document.getElementById("kanaTestClock").textContent,
    low: document.querySelector(".kana-test-clock").classList.contains("is-low"),
    prompt: document.getElementById("kanaTestPrompt").textContent,
    hint: document.getElementById("kanaTestHint").textContent,
    feedback: ${visible("elements.kanaFeedback")},
    title: document.getElementById("kanaTestResultTitle").textContent,
    rate: document.getElementById("kanaTestResultRate").textContent,
    score: document.getElementById("kanaTestResultScore").textContent,
    percent: document.getElementById("kanaTestResultPercent").textContent,
    needed: document.getElementById("kanaTestResultNeeded").textContent,
    missed: [...document.querySelectorAll("#kanaTestMissed li")].map((li) => li.querySelector("strong").textContent + "=" + li.querySelector("small").textContent),
    noMisses: ${visible("document.getElementById('kanaTestNoMisses')")},
    unreached: ${visible("document.getElementById('kanaTestUnreached')")} ? document.getElementById("kanaTestUnreached").textContent : "",
    practise: ${visible("document.getElementById('kanaTestPracticeMissed')")},
    donePrimary: document.getElementById("kanaTestDone").classList.contains("button-primary"),
    testMode: elements.kanaView.dataset.kanaTestMode,
    knowShown: !elements.kanaKnowSetting.hidden,
    knowText: elements.kanaKnowButton.textContent,
    active: document.activeElement?.id || ""
  }))()`);
  let state;
  // A page to seed from.
  await load();

  // 1. A fail one short of the line: 12 of hiragana's 114 wrong is 102 right,
  //    and 103 are needed.
  await seed(`{ "japanese-accountability-v1": ${routine}, "${KEY}": { version: 1, testMode: true } }`);
  await load();
  await openKana();
  const before = await practiceData();
  await start("hiragana");
  // Focus moves on the next frame; a hidden window draws about once a second.
  await wait(1200);
  state = await screen();
  assert.deepEqual(
    [state.flow, state.page, state.setup, state.focusMode, state.pill, state.progress, /^0:(10|09)$/.test(state.clock), state.hint],
    [true, true, false, true, "Hiragana", "1 of 114", true, "Type the rōmaji, then press Enter."],
    "the test screen, in focus mode"
  );
  assert.equal(state.active, "kanaTestInput", "the answer box has focus");
  let record = await saved();
  assert.ok(record.scripts.hiragana.running?.startedAt > 0, "saved as running at the start");
  // A wrong answer shows nothing and moves on.
  await answer("hiragana", "() => true", 1);
  state = await screen();
  assert.deepEqual([state.progress, state.feedback, state.clock], ["2 of 114", false, "0:10"], "no feedback; the next item gets its own ten seconds");
  await answer("hiragana", "(index) => index < 12");
  await wait(1200);
  state = await screen();
  assert.deepEqual(
    [state.results, state.focusMode, state.title, state.score, state.percent, state.needed],
    [true, false, "Not passed this time", "102 / 114", "89%", "103"],
    "fail: the results"
  );
  assert.match(state.rate, /^102 of 114 right, and 103 were needed\. You can take the hiragana test again in an hour\.$/);
  assert.equal(state.missed.length, 12, "every missed item listed");
  assert.ok(state.missed.every((entry) => /^[ぁ-ゖ]+=[a-z]+$/.test(entry)), "each with its kana and the right answer");
  assert.deepEqual([state.practise, state.donePrimary, state.active], [true, false, "kanaTestPracticeMissed"], "Practice these, with Done beside it");
  record = await saved();
  assert.deepEqual([record.scripts.hiragana.running, record.scripts.hiragana.passedAt, record.scripts.hiragana.lastFailedAt > 0], [null, null, true], "recorded as a fail");
  assert.equal(await practiceData(), before, "the test wrote no practice data");
  // Practice these: an ordinary round of exactly the missed kana.
  const missedKeys = await evaluate(`[...document.querySelectorAll("#kanaTestMissed li strong")].map((node) => "hiragana:" + node.textContent).sort()`);
  await evaluate(`document.getElementById("kanaTestPracticeMissed").click(); true`);
  await wait(150);
  const round = await evaluate(`({ keys: [...kanaRound.keys].sort(), practice: kanaFocus.state, script: selectedScript, selected: [...selectedKeys].sort(), focusOwner: FocusPractice.owner, flow: !document.getElementById("kanaTestFlow").hidden })`);
  assert.deepEqual(round, { keys: missedKeys, practice: "practice", script: "hiragana", selected: missedKeys, focusOwner: "kana", flow: false }, "a practice round of just the missed kana");
  record = await saved();
  assert.equal(record.testMode, false, "a fail folds test mode back into the gear");
  await evaluate(`elements.kanaEndSession.click(); true`);
  await wait(100);

  // 2. A pass right on the line: 11 wrong is 103 of 114. Words in another
  //    accepted spelling count.
  await seed(`{ "japanese-accountability-v1": ${routine}, "${KEY}": { version: 1, testMode: true } }`);
  await load();
  await openKana();
  await start("hiragana");
  await answer("hiragana", "(index) => index < 11");
  await wait(100);
  state = await screen();
  assert.deepEqual([state.title, state.score, state.percent, state.practise, state.donePrimary], ["Hiragana passed", "103 / 114", "90%", false, true], "pass on the line");
  assert.equal(state.rate, "103 of 114 right. The pass is kept for good.");
  record = await saved();
  assert.ok(record.scripts.hiragana.passedAt > 0, "the pass is saved");
  assert.equal(record.testMode, true, "test mode stays for katakana");
  // Done: back to the test page, the card passed.
  await evaluate(`document.getElementById("kanaTestDone").click(); true`);
  await wait(1200);
  state = await screen();
  assert.deepEqual([state.flow, state.setup, state.testMode, state.active], [false, true, "on", "kanaSetupTitle"], "back on the test page");
  assert.match(await evaluate(`elements.kanaTestCards.querySelector('[data-kana-test-script="hiragana"]').textContent`), /Passed/);

  // 3. Katakana: a late answer (typed right, Enter never pressed) and a
  //    time-out are both wrong; then End test ends it as a fail.
  await start("katakana");
  await wait(100);
  await evaluate(`(() => {
    const prompt = document.getElementById("kanaTestPrompt").textContent;
    document.getElementById("kanaTestInput").value = KanaTest.itemsFor("katakana").find((item) => item.prompt === prompt).reading;
    return true;
  })()`);
  await wait(7600);
  state = await screen();
  assert.deepEqual([state.progress, state.low], ["1 of 127", true], "the last three seconds show red");
  await wait(2900);
  state = await screen();
  assert.equal(state.progress, "2 of 127", "the time ran out and the test moved on");
  await wait(10400);
  state = await screen();
  assert.equal(state.progress, "3 of 127", "a blank time-out moves on too");
  await answer("katakana", "() => false", 3);
  await evaluate(`document.getElementById("kanaTestEnd").click(); document.getElementById("kanaTestConfirmEnd").click(); true`);
  await wait(100);
  state = await screen();
  assert.deepEqual([state.title, state.score, state.missed.length, state.unreached, state.noMisses], ["Test ended", "3 / 127", 2, "122 not reached.", false], "ended early: a fail, the two misses listed");
  assert.equal(state.rate, "Ending early counts as a fail. You can take the katakana test again in an hour.");
  record = await saved();
  assert.deepEqual([record.scripts.katakana.lastFailedAt > 0, record.scripts.hiragana.passedAt > 0], [true, true], "katakana failed, hiragana still passed");
  // Done: practice again, the gear counting down katakana's hour.
  await evaluate(`document.getElementById("kanaTestDone").click(); true`);
  await wait(1200);
  state = await screen();
  assert.deepEqual([state.flow, state.testMode, state.knowShown, state.active], [false, "off", true, "kanaSettingsButton"], "back to practice");
  assert.match(state.knowText, /^Try again in (1:00:00|59:\d\d)$/);
  assert.equal(await evaluate(`KanaTest.canStart(JSON.parse(localStorage.getItem("${KEY}")), "katakana", Date.now())`), false, "katakana can't start again yet");

  // 4. Passing the last script masters Kana: test mode ends, and leaving the
  //    results goes to Today with Kana hidden (kana-mastered-e2e.js).
  await seed(`{ "japanese-accountability-v1": ${routine}, "${KEY}": { version: 1, testMode: true, scripts: { hiragana: { passedAt: now - HOUR } } } }`);
  await load();
  await openKana();
  await start("katakana");
  await answer("katakana", "() => false");
  await wait(100);
  state = await screen();
  assert.deepEqual([state.title, state.score, state.noMisses, state.missed.length], ["Katakana passed", "127 / 127", true, 0]);
  assert.equal(state.rate, "127 of 127 right. Both tests are passed, so Kana is marked as mastered.");
  await evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); true`);
  await wait(1200);
  state = await screen();
  assert.deepEqual([state.flow, state.testMode, state.knowShown], [false, "off", false], "Esc leaves the results; Kana mastered, no button");
  assert.deepEqual(await evaluate(`[elements.kanaView.hidden, elements.dashboardView.hidden, elements.kanaNav.hidden]`), [true, false, true], "Kana hidden, Today shown");
  record = await saved();
  assert.equal(record.testMode, false);

  // 5. A reload mid-test is a fail.
  await seed(`{ "japanese-accountability-v1": ${routine}, "${KEY}": { version: 1, testMode: true } }`);
  await load();
  await openKana();
  await start("hiragana");
  await answer("hiragana", "() => false", 5);
  await load();
  record = await saved();
  assert.deepEqual([record.scripts.hiragana.running, record.scripts.hiragana.lastFailedAt > 0], [null, true], "reloading counts as a fail");
  state = await screen();
  assert.deepEqual([state.flow, state.focusMode], [false, false]);

  // 6. Another view taking over mid-test (a Today hand-off) ends it as a
  //    fail and gives the sidebar back.
  await seed(`{ "japanese-accountability-v1": ${routine}, "${KEY}": { version: 1, testMode: true } }`);
  await load();
  await openKana();
  await start("hiragana");
  await answer("hiragana", "() => false", 2);
  await evaluate(`(async () => { await showView("dashboard"); return true; })()`);
  await wait(100);
  record = await saved();
  assert.deepEqual([record.scripts.hiragana.running, record.scripts.hiragana.lastFailedAt > 0, record.testMode], [null, true, false], "leaving for another view is a fail");
  state = await screen();
  assert.deepEqual([state.flow, state.focusMode], [false, false]);

  console.log("Kana Test run tests passed (fail one short, Practice these, pass on the line, late answer, time-outs, End test, mastered, reload, another view).");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 120000).unref();
