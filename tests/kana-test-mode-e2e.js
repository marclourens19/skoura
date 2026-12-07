"use strict";

// The Kana Test's pages: "Already know kana? [Take Kana
// test]", one line in Kana's settings; test mode with a card per script,
// Back to practice, countdowns that tick and run out, and test mode kept
// across a restart. Kana's own practice data is never written. The parts
// are the app's own: a Settings button in the gear (white, blue only on
// hover), Kanji's Home button for Back to practice, and an Exam › About card
// for the rules, spaced exactly as Exam's.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "kana-test-mode");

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
  // Saves values (functions of the renderer's own clock, as code) before a load.
  const seed = (code) => evaluate(`(() => {
    const now = Date.now();
    const HOUR = ${HOUR};
    localStorage.clear();
    const record = ${code};
    Object.entries(record).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)));
    // The page being left must not write its own state over the seed.
    window.saveJson = () => {};
    window.saveAccountability = () => {};
    return true;
  })()`);
  const routine = (knowsKana) => `{ onboarded: true, tasks: [], completions: {}, routine: { level: "N5", tier: "light", knowsKana: ${knowsKana}, usesAnki: false } }`;
  const visible = (expression) => `(() => { const node = ${expression}; return Boolean(node) && !node.hidden && getComputedStyle(node).display !== "none"; })()`;
  const page = () => evaluate(`(() => ({
    testMode: elements.kanaView.dataset.kanaTestMode,
    title: elements.kanaSetupTitle.textContent,
    description: elements.kanaPageDescription.textContent,
    tabs: ${visible("elements.kanaSectionTabs")},
    back: ${visible("elements.kanaTestBack")},
    testPanel: ${visible("elements.kanaTestPanel")},
    practicePanel: ${visible("elements.kanaPracticePanel")},
    masteryPanel: ${visible("elements.kanaMasteryPanel")},
    knowShown: !elements.kanaKnowSetting.hidden,
    knowDisabled: elements.kanaKnowButton.disabled,
    knowText: elements.kanaKnowButton.textContent,
    cards: [...elements.kanaTestCards.querySelectorAll("[data-kana-test-script]")].map((card) => ({
      script: card.dataset.kanaTestScript,
      status: card.querySelector(".kana-test-status").textContent,
      start: card.querySelector("[data-kana-test-start]").textContent,
      disabled: card.querySelector("[data-kana-test-start]").disabled
    })),
    saved: JSON.parse(localStorage.getItem("${KEY}") || "null")
  }))()`);
  const openKana = () => evaluate(`(async () => { await showView("kana"); await new Promise((resolve) => setTimeout(resolve, 100)); return true; })()`);
  const openGear = () => evaluate(`(() => { if (elements.kanaSettingsPanel.hidden) elements.kanaSettingsButton.click(); return !elements.kanaSettingsPanel.hidden; })()`);

  // 1. Never taken: the gear ends with "Already know kana? [Take Kana
  //    test]", ready to press; the Kana page is normal practice.
  await load();
  await seed(`{ "japanese-accountability-v1": ${routine(false)} }`);
  await load();
  await openKana();
  assert.equal(await openGear(), true, "the gear opens");
  let state = await page();
  assert.deepEqual(
    { testMode: state.testMode, title: state.title, tabs: state.tabs, back: state.back, testPanel: state.testPanel, practicePanel: state.practicePanel, knowShown: state.knowShown, knowDisabled: state.knowDisabled, knowText: state.knowText },
    { testMode: "off", title: "Kana", tabs: true, back: false, testPanel: false, practicePanel: true, knowShown: true, knowDisabled: false, knowText: "Take Kana test" },
    "never taken"
  );
  assert.equal(await evaluate(visible("elements.kanaKnowButton")), true, "the button is in the open gear");
  assert.deepEqual(await evaluate(`(() => {
    const label = document.querySelector("#kanaKnowLabel").getBoundingClientRect();
    const button = elements.kanaKnowButton.getBoundingClientRect();
    return { text: document.querySelector("#kanaKnowLabel").textContent, oneLine: label.top < button.bottom && button.top < label.bottom && label.right <= button.left };
  })()`), { text: "Already know kana?", oneLine: true }, "the words, then the button, on one line");
  // Sized and coloured at rest as Settings' buttons (Copy version: white,
  // dark text, blue only on hover), and Back to practice as Kanji's Home
  // button.
  const sameLook = await evaluate(`(() => {
    const look = (node) => { const style = getComputedStyle(node); return [style.minHeight, style.fontSize, style.fontWeight, style.borderRadius, style.paddingTop, style.paddingLeft, style.borderTopWidth, style.backgroundColor, style.color, style.borderTopColor].join(" "); };
    return {
      know: look(elements.kanaKnowButton) === look(document.querySelector("#copyVersion")),
      back: look(elements.kanaTestBack) === look(document.querySelector("#kanjiHeaderBack")) && Boolean(elements.kanaTestBack.querySelector("svg.study-icon"))
    };
  })()`);
  assert.deepEqual(sameLook, { know: true, back: true }, "the app's own buttons");
  const practiceBefore = await evaluate(`JSON.stringify([localStorage.getItem(PROGRESS_KEY), localStorage.getItem(KANA_HISTORY_KEY)])`);

  // 2. Pressing it: test mode.
  await evaluate("elements.kanaKnowButton.click(); true");
  await wait(100);
  state = await page();
  assert.deepEqual(
    { testMode: state.testMode, title: state.title, description: state.description, tabs: state.tabs, back: state.back, testPanel: state.testPanel, practicePanel: state.practicePanel, knowShown: state.knowShown },
    { testMode: "on", title: "Take the Kana Test", description: "Prove you know all of them.", tabs: false, back: true, testPanel: true, practicePanel: false, knowShown: false },
    "test mode"
  );
  assert.deepEqual(state.cards, [
    { script: "hiragana", status: "Not taken", start: "Start hiragana test", disabled: false },
    { script: "katakana", status: "Not taken", start: "Start katakana test", disabled: false }
  ]);
  assert.equal(state.saved.testMode, true, "test mode is saved");
  assert.equal(await evaluate("elements.kanaSettingsPanel.hidden"), true, "the gear closed");
  const cardText = await evaluate("elements.kanaTestCards.textContent");
  assert.match(cardText, /114 items/);
  assert.match(cardText, /127 items/);
  assert.match(cardText, /Up to 19 minutes/);
  assert.match(await evaluate("elements.kanaTestPanel.textContent"), /Leaving SkouraStay in Skoura while an item is on screen\. Leaving it \(another window, a notification, the tray icon, minimising, the lock screen or sleep\) once gives a warning; a second time ends the test as a fail\. Turn on Do not disturb before you start\./, "the rules are shown, in the SJP-5 exam's words");
  assert.match(await evaluate("elements.kanaTestPanel.textContent"), /Ending earlyEnding the test or closing Skoura counts as a fail\./, "sleep isn't an early end any more: it's a leave");
  assert.equal(await evaluate(`elements.kanaTestPanel.querySelectorAll(".kana-test-rules.exam-about-card .settings-row").length`), 8, "as an Exam › About card with its rows");
  // Spaced as Exam's About cards: a column with 10px gaps, and no browser
  // margin on the headings.
  assert.deepEqual(await evaluate(`(() => {
    const card = getComputedStyle(elements.kanaTestPanel.querySelector(".kana-test-rules"));
    const margins = [...elements.kanaTestPanel.querySelectorAll("h2, h3")].map((node) => getComputedStyle(node).marginTop + " " + getComputedStyle(node).marginBottom);
    return { layout: card.display + " " + card.flexDirection + " " + card.rowGap, margins: [...new Set(margins)] };
  })()`), { layout: "flex column 10px", margins: ["0px 0px"] }, "spaced as Exam › About");

  // Switching tabs in code (Mastery) keeps test mode's panels as they are.
  await evaluate(`setKanaMode("mastery"); true`);
  state = await page();
  assert.deepEqual([state.testPanel, state.masteryPanel, state.practicePanel, state.tabs], [true, false, false, false], "tabs stay hidden in test mode");
  await evaluate(`setKanaMode("practice"); true`);

  // 3. A restart keeps test mode.
  await evaluate("window.saveJson = () => {}; true");
  await load();
  await openKana();
  state = await page();
  assert.deepEqual([state.testMode, state.title, state.testPanel, state.tabs], ["on", "Take the Kana Test", true, false], "test mode survives a restart");

  // 4. Back to practice. (Focus moves on the next frame; a hidden window
  //    draws about once a second.)
  await evaluate("elements.kanaTestBack.click(); true");
  await wait(1200);
  state = await page();
  assert.deepEqual(
    { testMode: state.testMode, title: state.title, tabs: state.tabs, back: state.back, testPanel: state.testPanel, practicePanel: state.practicePanel, knowShown: state.knowShown, saved: state.saved.testMode },
    { testMode: "off", title: "Kana", tabs: true, back: false, testPanel: false, practicePanel: true, knowShown: true, saved: false },
    "back to practice"
  );
  assert.equal(await evaluate("document.activeElement === elements.kanaSettingsButton"), true, "focus returns to the gear");
  assert.equal(await evaluate(`JSON.stringify([localStorage.getItem(PROGRESS_KEY), localStorage.getItem(KANA_HISTORY_KEY)])`), practiceBefore, "Kana's practice data untouched");

  // 5. Hiragana failed 10 minutes ago: its card counts down and can't start;
  //    katakana can, so the gear's button still works.
  await seed(`{ "japanese-accountability-v1": ${routine(false)}, "${KEY}": { version: 1, testMode: true, scripts: { hiragana: { lastFailedAt: now - 10 * 60000 } } } }`);
  await load();
  await openKana();
  state = await page();
  assert.equal(state.cards[0].disabled, true);
  assert.match(state.cards[0].status, /^Try again in (50:00|49:5\d)$/);
  // A failed card is locked, Grammar's way: dashed, and nothing on it reacts
  // to the mouse.
  const lockedLook = () => evaluate(`(() => {
    const card = elements.kanaTestCards.querySelector('[data-kana-test-script="hiragana"]');
    const start = card.querySelector(".kana-test-start");
    const box = start.getBoundingClientRect();
    return { locked: card.classList.contains("is-locked"), border: getComputedStyle(card).borderTopStyle + " " + getComputedStyle(card).borderTopColor, button: getComputedStyle(start).backgroundColor, x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) };
  })()`);
  const atRest = await lockedLook();
  win.webContents.sendInputEvent({ type: "mouseMove", x: atRest.x, y: atRest.y });
  await wait(1200);
  const hovered = await lockedLook();
  win.webContents.sendInputEvent({ type: "mouseMove", x: 2, y: 2 });
  assert.equal(atRest.locked, true, "the failed card is locked");
  assert.match(atRest.border, /^dashed /);
  assert.deepEqual([hovered.border, hovered.button], [atRest.border, atRest.button], "no hover on a locked card or its button");
  // The open katakana card still answers the mouse (so the check above means
  // something).
  const openButton = () => evaluate(`(() => { const start = elements.kanaTestCards.querySelector('[data-kana-test-start="katakana"]'); const box = start.getBoundingClientRect(); return { colour: getComputedStyle(start).backgroundColor, x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) }; })()`);
  const openRest = await openButton();
  win.webContents.sendInputEvent({ type: "mouseMove", x: openRest.x, y: openRest.y });
  await wait(1200);
  assert.notEqual((await openButton()).colour, openRest.colour, "an open Start still has its hover");
  win.webContents.sendInputEvent({ type: "mouseMove", x: 2, y: 2 });
  assert.deepEqual([state.cards[1].status, state.cards[1].disabled], ["Not taken", false]);
  await evaluate("elements.kanaTestBack.click(); true");
  state = await page();
  assert.deepEqual([state.knowShown, state.knowDisabled, state.knowText], [true, false, "Take Kana test"], "one script left to take");

  // 6. Both cooling: the button is disabled with the soonest countdown, and
  //    it ticks.
  await seed(`{ "japanese-accountability-v1": ${routine(false)}, "${KEY}": { version: 1, scripts: { hiragana: { lastFailedAt: now - 7 * 60000 - 50000 }, katakana: { lastFailedAt: now - 2 * 60000 } } } }`);
  await load();
  await openKana();
  state = await page();
  assert.equal(state.knowDisabled, true);
  assert.match(state.knowText, /^Try again in 52:1\d$/, "the soonest retry (hiragana)");
  const first = state.knowText;
  await wait(2100);
  state = await page();
  assert.notEqual(state.knowText, first, "the countdown ticks");

  // 7. The countdown runs out: the button and the card come back by themselves.
  await seed(`{ "japanese-accountability-v1": ${routine(false)}, "${KEY}": { version: 1, scripts: { hiragana: { lastFailedAt: now - HOUR + 2500 }, katakana: { passedAt: now - HOUR } } } }`);
  await load();
  await openKana();
  state = await page();
  assert.deepEqual([state.knowDisabled, /Try again in 0:0[1-3]$/.test(state.knowText)], [true, true], "seconds left");
  await wait(3600);
  state = await page();
  assert.deepEqual([state.knowDisabled, state.knowText], [false, "Take Kana test"], "the wait is over");
  await evaluate("elements.kanaKnowButton.click(); true");
  state = await page();
  assert.deepEqual(state.cards.map((card) => [card.status.replace(/ · .*/, ""), card.disabled]), [["Not taken", false], ["Passed", true]], "hiragana ready, katakana passed");
  assert.equal(await evaluate(`Boolean(elements.kanaTestCards.querySelector('[data-kana-test-script="katakana"] .grammar-unit-badge.is-done'))`), true, "a passed card says so");

  // 8. Both passed: kana is mastered; the button is gone and test mode can't
  //    come back, even from a damaged record that says it's on. (Mastered
  //    Kana is hidden unless Show Kana is on: kana-mastered-e2e.js.)
  await seed(`{ "japanese-accountability-v1": ${routine(true)}, "kana-game-settings-v2": { showKana: true }, "${KEY}": { version: 1, testMode: true, scripts: { hiragana: { passedAt: now - HOUR }, katakana: { passedAt: now - HOUR } } } }`);
  await load();
  await openKana();
  state = await page();
  assert.deepEqual([state.knowShown, state.testMode, state.testPanel, state.practicePanel], [false, "off", false, true], "known: no button, no test mode");

  // 9. No pointer anywhere else: not on Today, not under the Kana tabs, even
  //    for a learner who said in Welcome that they know kana.
  await seed(`{ "japanese-accountability-v1": ${routine(true)} }`);
  await load();
  await evaluate(`(async () => { await showView("dashboard"); return true; })()`);
  assert.equal(await evaluate(`/Know kana already|Already know kana|Kana test/i.test(elements.dashboardView.innerText)`), false, "nothing on Today");
  await openKana();
  assert.equal(await evaluate(`/Already know kana/.test(elements.kanaSetupPage.innerText)`), false, "nothing under the tabs");

  // 10. A test still running at start-up (Skoura closed mid-test) is a fail.
  await seed(`{ "japanese-accountability-v1": ${routine(false)}, "${KEY}": { version: 1, testMode: true, scripts: { katakana: { running: { startedAt: now - 60000, seed: 9, leaves: 1 } } } } }`);
  await load();
  state = await page();
  assert.equal(state.saved.scripts.katakana.running, null, "nothing left running");
  assert.ok(state.saved.scripts.katakana.lastFailedAt > 0, "recorded as a fail");
  await openKana();
  state = await page();
  assert.match(state.cards[1].status, /^Try again in/, "and cooling down");
  assert.equal(state.cards[1].disabled, true);

  // 11. A damaged record shows as never taken.
  await seed(`{ "japanese-accountability-v1": ${routine(false)}, "${KEY}": "broken" }`);
  await load();
  await openKana();
  state = await page();
  assert.deepEqual([state.testMode, state.knowShown, state.knowDisabled], ["off", true, false]);

  console.log("Kana Test mode tests passed (gear button, test mode, restart, Back to practice, countdowns, nothing on Today or under the tabs, interrupted test).");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 90000).unref();
