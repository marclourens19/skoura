"use strict";

// The Kana Test's no-cheating rules: the screen guard on
// only while items are on screen (the exam's guard, shared through
// renderer/screen-guard.js), copying, selecting and the page's menu refused,
// typing still working; leaving Skoura once warns and restarts the item,
// twice ends the test as a fail, one trip away counting once; End test
// asking first; the PC going to sleep counting as a leave, as in the
// SJP-5 exam (5 Dec); the warning in the exam's own form.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "kana-test-guard");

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
    // The main process's guard, recorded (no preload in this window).
    await evaluate(`window.guardCalls = []; window.desktop = { examGuard: async (on) => { guardCalls.push(on); return { ok: true, on }; } }; true`);
  };
  const fresh = async () => {
    await evaluate(`(() => {
      localStorage.clear();
      localStorage.setItem("japanese-accountability-v1", JSON.stringify({ onboarded: true, tasks: [], completions: {}, routine: { level: "N5", tier: "light", knowsKana: true, usesAnki: false } }));
      localStorage.setItem("${KEY}", JSON.stringify({ version: 1, testMode: true }));
      window.saveJson = () => {};
      return true;
    })()`);
    await load();
    await evaluate(`(async () => { await showView("kana"); return true; })()`);
  };
  const start = (script = "hiragana") => evaluate(`(() => { elements.kanaTestCards.querySelector('[data-kana-test-start="${script}"]').click(); return true; })()`);
  const answerOne = (right) => evaluate(`(() => {
    const item = KanaTest.itemsFor("hiragana").find((c) => c.prompt === document.getElementById("kanaTestPrompt").textContent);
    document.getElementById("kanaTestInput").value = ${right} ? item.reading : "qqq";
    document.getElementById("kanaTestForm").requestSubmit();
    return true;
  })()`);
  const blur = () => evaluate(`window.dispatchEvent(new Event("blur")); true`);
  const focus = () => evaluate(`window.dispatchEvent(new Event("focus")); true`);
  const minimise = () => evaluate(`(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.visibilityState;
    return true;
  })()`);
  const state = () => evaluate(`(() => {
    const cover = document.querySelector(".exam-guard-cover");
    const overlay = document.querySelector("#kanaTestPage .kana-test-overlay");
    const stage = document.querySelector("#kanaTestPage .kana-stage");
    return {
      guarded: document.documentElement.classList.contains("is-exam-guarded"),
      calls: guardCalls.join(),
      cover: !cover.hidden && getComputedStyle(cover).backgroundColor,
      coverText: cover.textContent,
      page: !document.getElementById("kanaTestPage").hidden,
      results: !document.getElementById("kanaTestResults").hidden,
      overlay: overlay ? overlay.querySelector("p").textContent : "",
      overlayTitle: overlay?.querySelector(".n5-exam-confirm-title")?.textContent || "",
      solid: overlay ? overlay.classList.contains("is-leave-warning") && getComputedStyle(overlay).backgroundColor.split(",").length === 3 : false,
      fullWidth: (() => { const box = overlay?.querySelector(".n5-exam-confirm"); const b = box?.querySelector("button"); if (!box || !b) return false; const s = getComputedStyle(box); return Math.abs(b.getBoundingClientRect().width - (box.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight))) < 1; })(),
      buttons: overlay ? [...overlay.querySelectorAll("button")].map((b) => b.textContent) : [],
      stageHidden: getComputedStyle(stage).visibility === "hidden",
      progress: document.getElementById("kanaTestProgress").textContent,
      clock: document.getElementById("kanaTestClock").textContent,
      prompt: document.getElementById("kanaTestPrompt").textContent,
      title: document.getElementById("kanaTestResultTitle").textContent,
      rate: document.getElementById("kanaTestResultRate").textContent,
      active: document.activeElement?.id || "",
      saved: JSON.parse(localStorage.getItem("${KEY}"))
    };
  })()`);
  const refused = (selector) => evaluate(`(() => {
    const node = document.querySelector(${JSON.stringify(selector)});
    return ["copy", "cut", "contextmenu", "dragstart", "selectstart"].map((type) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      node.dispatchEvent(event);
      return event.defaultPrevented;
    });
  })()`);
  let now;

  await load();

  // 1. The guard: off on the test page, on while items show, and the
  //    learner can still type.
  await fresh();
  now = await state();
  assert.deepEqual([now.guarded, now.calls], [false, ""], "no guard before the test");
  await start();
  await wait(1200);
  now = await state();
  assert.deepEqual([now.guarded, now.calls], [true, "true"], "the guard is on while items show");
  assert.deepEqual(await refused("#kanaTestPrompt"), [true, true, true, true, true], "copy, cut, the menu, dragging and selecting are refused");
  assert.equal(now.active, "kanaTestInput");
  win.webContents.insertText("ka");
  await wait(200);
  assert.equal(await evaluate(`document.getElementById("kanaTestInput").value`), "ka", "typing still works under the guard");

  // 2. Leaving once: the page goes black, the test waits behind a warning
  //    with the item hidden, and the clock stops.
  await answerOne(true);
  const before = await state();
  await blur();
  now = await state();
  assert.equal(now.cover, "rgb(0, 0, 0)", "black while Skoura isn't the active window");
  assert.equal(now.coverText, "The test is hidden while Skoura isn't the active window.");
  assert.equal(now.overlayTitle, "You left Skoura");
  assert.equal(now.overlay, "This is your one warning. If you leave Skoura again during the test, it ends and counts as a fail. This item starts again with its full 10 seconds.");
  assert.deepEqual([now.buttons, now.stageHidden, now.progress], [["I understand, continue the test"], true, before.progress], "a warning, the item hidden");
  assert.deepEqual([now.solid, now.fullWidth], [true, true], "the exam's warning: solid, one full-width button");
  assert.equal(now.saved.scripts.hiragana.running.leaves, 1, "the leave is saved with the attempt");
  // Minimising on the same trip away is the same leave.
  await minimise();
  now = await state();
  assert.equal(now.page, true, "blur then minimise counts once");
  const frozen = now.clock;
  await wait(2200);
  now = await state();
  assert.equal(now.clock, frozen, "the clock stops behind the warning");
  // Leaving again while the warning shows doesn't count either.
  await focus();
  await blur();
  await focus();
  now = await state();
  assert.deepEqual([now.cover, now.page, now.overlay !== ""], [false, true, true], "back: the cover lifts, the warning stays");
  // Continue: the same item, with its full ten seconds.
  await evaluate(`document.getElementById("kanaTestContinue").click(); true`);
  await wait(1200);
  now = await state();
  assert.deepEqual([now.overlay, now.stageHidden, now.prompt, now.progress, now.active], ["", false, before.prompt, before.progress, "kanaTestInput"], "the same item again");
  assert.match(now.clock, /^0:(10|09)$/);

  // 3. Leaving a second time ends the test as a fail, and the guard goes off.
  await answerOne(true);
  await blur();
  await focus();
  now = await state();
  assert.deepEqual([now.results, now.title], [true, "Test ended"], "the second leave ends the test");
  assert.equal(now.rate, "You left Skoura a second time, so the test counts as a fail. You can take the hiragana test again in an hour.");
  assert.deepEqual([now.guarded, now.calls, now.saved.scripts.hiragana.running, now.saved.scripts.hiragana.lastFailedAt > 0], [false, "true,false", null, true], "recorded as a fail, the guard off");
  // (Dragging is refused everywhere in Skoura: accessibility.js.)
  const afterwards = await refused("#kanaTestResultTitle");
  assert.deepEqual([afterwards[0], afterwards[1], afterwards[2], afterwards[4]], [false, false, false, false], "the results can be copied and selected");

  // 4. End test asks first. Esc keeps going; the clock runs on behind the
  //    question and the item stays hidden.
  await fresh();
  await start();
  await wait(100);
  await answerOne(false);
  await evaluate(`document.getElementById("kanaTestEnd").click(); true`);
  await wait(1200);
  now = await state();
  assert.equal(now.overlay, "End the test? It counts as a fail, and you can take it again in an hour.");
  assert.deepEqual([now.buttons, now.active, now.stageHidden], [["Keep going", "End test"], "kanaTestKeepGoing", true], "Keep going has the focus");
  assert.equal(await evaluate(`document.getElementById("kanaTestInput").value = "a"; document.getElementById("kanaTestForm").requestSubmit(); document.getElementById("kanaTestProgress").textContent`), "2 of 114", "no answers behind the question");
  await wait(10400);
  now = await state();
  assert.deepEqual([now.progress, now.overlay !== "", now.active], ["3 of 114", true, "kanaTestKeepGoing"], "the item's time ran out behind the question; the question keeps the focus");
  await evaluate(`document.getElementById("kanaTestKeepGoing").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); true`);
  await wait(1200);
  now = await state();
  assert.deepEqual([now.overlay, now.stageHidden, now.active, now.page], ["", false, "kanaTestInput", true], "Esc keeps going");
  // Leaving while End test's question is up warns, in its place.
  await evaluate(`document.getElementById("kanaTestEnd").click(); true`);
  await blur();
  now = await state();
  assert.deepEqual(now.buttons, ["I understand, continue the test"], "the warning replaces the question");
  await focus();
  await evaluate(`document.getElementById("kanaTestContinue").click(); document.getElementById("kanaTestEnd").click(); document.getElementById("kanaTestConfirmEnd").click(); true`);
  await wait(100);
  now = await state();
  assert.deepEqual([now.results, now.title, now.rate], [true, "Test ended", "Ending early counts as a fail. You can take the hiragana test again in an hour."], "End test ends it as a fail");
  assert.equal(now.saved.scripts.hiragana.lastFailedAt > 0, true);

  // 5. The PC going to sleep is a leave, as in the SJP-5 exam: the warning
  //    the first time, the end the second (closing Skoura and a crash are
  //    settled at start-up: kana-test-run-e2e.js).
  await fresh();
  await start();
  await wait(100);
  await answerOne(true);
  await evaluate(`kanaTestLeft("sleep"); true`);
  now = await state();
  assert.deepEqual([now.results, now.overlayTitle, now.saved.scripts.hiragana.running.leaves], [false, "You left Skoura", 1], "sleep is a leave: the warning");
  // Escape doesn't close the warning.
  await evaluate(`document.getElementById("kanaTestContinue").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); true`);
  now = await state();
  assert.equal(now.overlayTitle, "You left Skoura", "only its button closes the warning");
  await focus();
  await evaluate(`document.getElementById("kanaTestContinue").click(); true`);
  await wait(200);
  await evaluate(`kanaTestLeft("sleep"); true`);
  now = await state();
  assert.deepEqual([now.results, now.rate, now.guarded], [true, "You left Skoura a second time, so the test counts as a fail. You can take the hiragana test again in an hour.", false], "a second sleep ends it");

  // 6. Skoura's own dialogs stay inside the page: opening one blurs nothing,
  //    so it can't count as leaving.
  await fresh();
  await start();
  await wait(100);
  const blurred = await evaluate(`(() => {
    let blurs = 0;
    window.addEventListener("blur", () => { blurs += 1; }, { once: true });
    const dialog = document.createElement("dialog");
    document.body.append(dialog);
    dialog.showModal();
    dialog.close();
    dialog.remove();
    return blurs;
  })()`);
  now = await state();
  assert.deepEqual([blurred, now.overlay, now.page], [0, "", true], "a dialog is not leaving");
  await evaluate(`document.getElementById("kanaTestEnd").click(); document.getElementById("kanaTestConfirmEnd").click(); true`);

  console.log("Kana Test guard tests passed (screen guard on items only, copy and menu refused, typing works, one leave warns and restarts the item, two fail, End test asks, sleep is a leave, dialogs aren't leaving).");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 120000).unref();
