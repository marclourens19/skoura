// The Kana Test's pages. The rules and the saved
// record are in src/shared/kana-test.js; this file shows them:
// - "Already know kana? [Take Kana Test]", one line at the foot of Kana's
//   settings (the gear), the button counting down while every script still
//   to pass is cooling down after a fail;
// - test mode: the Kana page becomes "Take the Kana Test", with a card for
//   each script in Grammar's unit-card style, until "Back to practice";
// - a test running, on Kana practice's screen, and its results.
// Kana's own practice data is never touched here: only a fail's "Practice
// these" starts an ordinary practice round of the missed kana.

const kanaTestRules = window.KanaTest;
const KANA_TEST_SCRIPT_NAMES = Object.freeze({ hiragana: "Hiragana", katakana: "Katakana" });
// A few kana from each part of the test, for the top of each card.
const KANA_TEST_GLYPHS = Object.freeze({
  hiragana: [["あ", "indigo"], ["が", "teal"], ["きゃ", "amber"], ["っ", "plum"]],
  katakana: [["ア", "indigo"], ["ガ", "teal"], ["キャ", "amber"], ["ティ", "terracotta"], ["ー", "plum"]]
});
// Why a test ended early, for its results.
const KANA_TEST_END_REASONS = Object.freeze({
  ended: "Ending early counts as a fail.",
  left: "You left Skoura a second time, so the test counts as a fail.",
  view: "Leaving the test counts as a fail."
});
const KANA_TEST_CHECK_PATH = "M5 12.5l4.5 4.5L19 7.5";
let kanaTestTicker = null;

// The saved record, normalised. A test still marked as running when Skoura
// starts was cut short (closed, crashed, the PC slept) and is a fail; it is
// settled once, here, before anything is shown.
function loadKanaTestRecord() {
  return kanaTestRules.normalise(loadJson(KANA_TEST_KEY, null));
}
function saveKanaTestRecord(record) {
  saveJson(KANA_TEST_KEY, kanaTestRules.normalise(record));
}
(function settleKanaTestAtStart() {
  const { record, settled } = kanaTestRules.settleInterrupted(loadJson(KANA_TEST_KEY, null), Date.now());
  if (settled) saveKanaTestRecord(record);
})();

function kanaTestModeOn() {
  return loadKanaTestRecord().testMode;
}

function kanaTestNode(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function kanaTestCheckIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("class", "grammar-icon");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", KANA_TEST_CHECK_PATH);
  svg.append(path);
  return svg;
}

function kanaTestDate(at) {
  return new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

// How long a test takes at most: every item's full ten seconds.
function kanaTestMinutes(script) {
  return Math.ceil(kanaTestRules.longestTestMs(script) / 60000);
}

// What a card's status line says.
function kanaTestStatusText(state, now) {
  if (state.status === "passed") return `Passed · ${kanaTestDate(state.passedAt)}`;
  if (state.status === "cooling") return `Try again in ${kanaTestRules.countdown(state.until, now)}`;
  return "Not taken";
}

function makeKanaTestCard(script, record, now) {
  const state = kanaTestRules.scriptStatus(record, script, now);
  const items = kanaTestRules.itemsFor(script);
  const name = KANA_TEST_SCRIPT_NAMES[script];
  const item = kanaTestNode("li", "grammar-unit-item");
  // Cooling down after a fail: Grammar's locked card (dashed, sand, no hover).
  const look = { passed: "is-complete", cooling: "is-locked", ready: "is-open" }[state.status];
  const card = kanaTestNode("article", `grammar-unit-card kana-test-card ${look}`);
  card.dataset.kanaTestScript = script;
  card.dataset.kanaTestStatus = state.status;
  const titleId = `kanaTestTitle-${script}`;
  card.setAttribute("aria-labelledby", titleId);

  const top = kanaTestNode("div", "grammar-unit-card-top");
  const head = kanaTestNode("div", "grammar-unit-card-head");
  head.append(kanaTestNode("span", "grammar-pill", name));
  if (state.status === "passed") {
    const badge = kanaTestNode("span", "grammar-unit-badge is-done");
    badge.append(kanaTestCheckIcon(), kanaTestNode("span", "", "Passed"));
    head.append(badge);
  }
  const glyphs = kanaTestNode("div", "grammar-unit-glyphs");
  glyphs.setAttribute("aria-hidden", "true");
  KANA_TEST_GLYPHS[script].forEach(([text, colour]) => {
    const glyph = kanaTestNode("span", "grammar-unit-glyph", text);
    glyph.lang = "ja";
    glyph.dataset.length = String(text.length);
    glyph.dataset.colour = colour;
    glyph.classList.toggle("is-todo", state.status !== "passed");
    glyphs.append(glyph);
  });
  top.append(head, glyphs);

  const body = kanaTestNode("div", "grammar-unit-card-body");
  const title = kanaTestNode("h3", "grammar-unit-card-title", `${name} test`);
  title.id = titleId;
  const parts = script === "katakana"
    ? "every katakana, the voiced ones, combinations, the extra sounds for loanwords and 10 words"
    : "every hiragana, the voiced ones, combinations and 10 words";
  body.append(title, kanaTestNode("p", "grammar-unit-card-description",
    `${items.length} items: ${parts}. Up to ${kanaTestMinutes(script)} minutes.`));

  const foot = kanaTestNode("div", "grammar-unit-card-foot");
  const status = kanaTestNode("span", "grammar-unit-count kana-test-status", kanaTestStatusText(state, now));
  status.id = `kanaTestStatus-${script}`;
  status.dataset.kanaTestStatusFor = script;
  const start = kanaTestNode("button", "button button-primary kana-test-start", `Start ${script} test`);
  start.type = "button";
  start.dataset.kanaTestStart = script;
  start.disabled = state.status !== "ready";
  start.setAttribute("aria-describedby", status.id);
  start.addEventListener("click", () => startKanaTest(script));
  foot.append(status, start);
  body.append(foot);
  card.append(top, body);
  item.append(card);
  return item;
}

// The gear's button: hidden once kana is known, disabled with a countdown
// while every script still to pass is cooling down, and hidden in test mode
// (the learner is already there).
function renderKanaKnowButton(record = loadKanaTestRecord(), now = Date.now()) {
  const state = kanaTestRules.knowButton(record, now);
  elements.kanaKnowSetting.hidden = !state.shown || record.testMode;
  elements.kanaKnowButton.disabled = state.disabled;
  elements.kanaKnowButton.textContent = state.until
    ? `Try again in ${kanaTestRules.countdown(state.until, now)}`
    : "Take Kana Test";
}

// Shows test mode or normal practice on the Kana setup page.
function applyKanaTestMode({ focus = false } = {}) {
  const record = loadKanaTestRecord();
  const on = record.testMode;
  elements.kanaView.dataset.kanaTestMode = on ? "on" : "off";
  elements.kanaSetupEyebrow.textContent = on ? "Kana" : "Practice";
  elements.kanaSetupTitle.textContent = on ? "Take the Kana Test" : "Kana";
  elements.kanaPageDescription.textContent = on
    ? "Prove you know all of them."
    : KANA_MODE_DESCRIPTIONS[kanaMode];
  elements.kanaSectionTabs.hidden = on;
  elements.kanaTestBack.hidden = !on;
  elements.kanaTestPanel.hidden = !on;
  elements.kanaPracticePanel.hidden = on || kanaMode !== "practice";
  elements.kanaMasteryPanel.hidden = on || kanaMode !== "mastery";
  elements.kanaHistoryPanel.hidden = on || kanaMode !== "history";
  if (on) {
    const now = Date.now();
    elements.kanaTestCards.replaceChildren(...kanaTestRules.SCRIPTS.map((script) => makeKanaTestCard(script, record, now)));
    requestAnimationFrame(() => window.updateKanaTestScrollbar?.());
  }
  renderKanaKnowButton(record);
  updateKanaTestTicker(record);
  if (focus) {
    const target = on ? elements.kanaSetupTitle : elements.kanaSettingsButton;
    if (on) target.tabIndex = -1;
    requestAnimationFrame(() => target.focus({ preventScroll: true }));
  }
}

function setKanaTestMode(on) {
  saveKanaTestRecord(kanaTestRules.setTestMode(loadKanaTestRecord(), on));
  if (!on) setKanaMode("practice");
  applyKanaTestMode({ focus: true });
}

// Countdowns tick once a second while one shows; when one runs out, the page
// is drawn again so the button or card can be used.
function updateKanaTestTicker(record = loadKanaTestRecord()) {
  const now = Date.now();
  const cooling = kanaTestRules.SCRIPTS.some((script) => kanaTestRules.nextTryAt(record, script, now) !== null);
  if (cooling && !kanaTestTicker) {
    kanaTestTicker = window.setInterval(tickKanaTest, 1000);
  } else if (!cooling && kanaTestTicker) {
    window.clearInterval(kanaTestTicker);
    kanaTestTicker = null;
  }
}

function tickKanaTest() {
  const record = loadKanaTestRecord();
  const now = Date.now();
  const button = kanaTestRules.knowButton(record, now);
  const shownDisabled = elements.kanaKnowButton.disabled;
  const cardChanged = kanaTestRules.SCRIPTS.some((script) => {
    const card = elements.kanaTestCards.querySelector(`[data-kana-test-script="${script}"]`);
    return card && card.dataset.kanaTestStatus !== kanaTestRules.scriptStatus(record, script, now).status;
  });
  // A countdown ran out (or the record changed): draw everything again.
  if (cardChanged || button.disabled !== shownDisabled || record.testMode !== (elements.kanaView.dataset.kanaTestMode === "on")) {
    applyKanaTestMode();
    return;
  }
  renderKanaKnowButton(record, now);
  kanaTestRules.SCRIPTS.forEach((script) => {
    const status = elements.kanaTestCards.querySelector(`[data-kana-test-status-for="${script}"]`);
    if (status) status.textContent = kanaTestStatusText(kanaTestRules.scriptStatus(record, script, now), now);
  });
  updateKanaTestTicker(record);
}

// ---- A test running ----------------------------------------------------------
// Kana practice's typing screen in focus mode (the sidebar hidden): one kana
// (then, last, one word) at a time, a rōmaji box and ten seconds. Enter
// gives the answer and moves on; there's no feedback, no going back and no
// skipping, and a blank or late answer is wrong. The answers stay here, in
// memory; the record keeps only the outcome.

const kanaTestById = (id) => document.getElementById(id);
const kanaTestScreen = {
  flow: kanaTestById("kanaTestFlow"),
  page: kanaTestById("kanaTestPage"),
  end: kanaTestById("kanaTestEnd"),
  pill: kanaTestById("kanaTestPill"),
  clock: kanaTestById("kanaTestClock"),
  progress: kanaTestById("kanaTestProgress"),
  fill: kanaTestById("kanaTestTrack").firstElementChild,
  ask: kanaTestById("kanaTestAsk"),
  prompt: kanaTestById("kanaTestPrompt"),
  form: kanaTestById("kanaTestForm"),
  input: kanaTestById("kanaTestInput"),
  hint: kanaTestById("kanaTestHint"),
  resultPill: kanaTestById("kanaTestResultPill"),
  resultMeta: kanaTestById("kanaTestResultMeta"),
  resultTitle: kanaTestById("kanaTestResultTitle"),
  resultRate: kanaTestById("kanaTestResultRate"),
  resultScore: kanaTestById("kanaTestResultScore"),
  resultPercent: kanaTestById("kanaTestResultPercent"),
  resultNeeded: kanaTestById("kanaTestResultNeeded"),
  resultTime: kanaTestById("kanaTestResultTime"),
  missed: kanaTestById("kanaTestMissed"),
  noMisses: kanaTestById("kanaTestNoMisses"),
  unreached: kanaTestById("kanaTestUnreached"),
  done: kanaTestById("kanaTestDone"),
  practiseMissed: kanaTestById("kanaTestPracticeMissed")
};

// The test on screen: { script, items (in test order), index, answers
// ({ [itemId]: typed }), startedAt, deadline }. Null when none is running.
let kanaTestRun = null;
// The results on screen, until Done or Practice these.
let kanaTestOutcome = null;
let kanaTestClockTimer = null;

const kanaTestFocus = FocusPractice.create({
  name: "kana-test",
  view: "kana",
  root: kanaTestScreen.flow,
  // Another view taking over (a Today hand-off, a notification) ends the test
  // as a fail, as closing Skoura does.
  onLeaveRound: () => {
    if (kanaTestRun) finishKanaTest({ endedEarly: true, show: false, reason: "view" });
    leaveKanaTestResults({ focus: false });
  },
  onStateChange: (state) => {
    kanaTestScreen.flow.hidden = state === "setup";
    elements.kanaView.classList.toggle("is-kana-test-focus", state !== "setup");
    // The screen guard is on only while items are on screen; the results can
    // be screenshotted and copied.
    ScreenGuard.set("kana-test", state === "practice", { text: "The test is hidden while Skoura isn't the active window." });
    // Notes is closed until the results show (notes-lock.js).
    void NotesLock.set("kana-test", state === "practice");
  },
  onSummaryEscape: () => kanaTestScreen.done.click()
});

// ---- No cheating -------------------------------------------
// Leaving Skoura while items are on screen: the first time, the test waits
// behind a warning and that item starts again when the learner carries on;
// the second time, it ends as a fail (shared/leave-watch.js). The same rule
// as the SJP-5 exam, so nothing surprises a learner who takes both: the PC
// going to sleep is a leave too (5 Dec, was a fail at once), nothing counts
// while the warning is up, and the warning is the exam's (a title, the
// rule, one full-width "I understand" button). End test asks first.
const kanaTestLeave = LeaveWatch.create();
LeaveWatch.listen(window, {
  onLeave: (reason) => kanaTestLeft(reason),
  onReturn: () => kanaTestLeave.returned()
});

function kanaTestLeft(reason) {
  const run = kanaTestRun;
  if (!run) return;
  const leave = kanaTestLeave.left(reason);
  if (!leave) return;
  saveKanaTestRecord(kanaTestRules.recordLeave(loadKanaTestRecord(), run.script).record);
  if (leave.ended) {
    finishKanaTest({ endedEarly: true, reason: "left" });
    return;
  }
  // The clock stops and the item is hidden until Continue.
  kanaTestLeave.pause();
  window.clearInterval(kanaTestClockTimer);
  kanaTestClockTimer = null;
  showKanaTestOverlay("warning");
}

// The question over the test: the exam's own confirmation box
// (exam.css .n5-exam-overlay, .n5-exam-confirm). The item underneath is
// hidden while it shows.
function showKanaTestOverlay(kind) {
  const run = kanaTestRun;
  if (!run) return;
  hideKanaTestOverlay();
  run.overlay = kind;
  kanaTestScreen.page.classList.add("is-asking");
  const warning = kind === "warning";
  // The warning is the exam's (exam-controller.js, leaveWarningNode): solid,
  // a title, the rule, and one full-width button.
  const overlay = kanaTestNode("div", `n5-exam-overlay kana-test-overlay${warning ? " is-leave-warning" : ""}`);
  const box = kanaTestNode("div", "n5-exam-confirm");
  box.setAttribute("role", "alertdialog");
  box.setAttribute("aria-modal", "true");
  const text = kanaTestNode("p", "", warning
    ? "This is your one warning. If you leave Skoura again during the test, it ends and counts as a fail. This item starts again with its full 10 seconds."
    : "End the test? It counts as a fail, and you can take it again in an hour.");
  text.id = "kanaTestOverlayText";
  if (warning) {
    const title = kanaTestNode("h2", "n5-exam-confirm-title", "You left Skoura");
    title.id = "kanaTestOverlayTitle";
    box.setAttribute("aria-labelledby", "kanaTestOverlayTitle");
    box.setAttribute("aria-describedby", "kanaTestOverlayText");
    box.append(title);
  } else {
    box.setAttribute("aria-labelledby", "kanaTestOverlayText");
  }
  const actions = kanaTestNode("div", `n5-exam-confirm-actions${warning ? " is-single" : ""}`);
  const action = (id, label, className, onClick) => {
    const button = kanaTestNode("button", className, label);
    button.id = id;
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
  };
  if (warning) {
    actions.append(action("kanaTestContinue", "I understand, continue the test", "button exam-button-primary", continueKanaTest));
  } else {
    actions.append(
      action("kanaTestKeepGoing", "Keep going", "button button-secondary", keepGoingKanaTest),
      action("kanaTestConfirmEnd", "End test", "button exam-button-primary", () => finishKanaTest({ endedEarly: true, reason: "ended" }))
    );
  }
  box.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      // Only the warning's own button closes it.
      event.preventDefault();
      event.stopPropagation();
      if (!warning) keepGoingKanaTest();
    } else if (event.key === "Tab") {
      // Focus stays in the box, as the exam's does.
      const buttons = [...actions.querySelectorAll("button")];
      const at = buttons.indexOf(document.activeElement);
      event.preventDefault();
      buttons[(at + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length].focus();
    }
  });
  box.append(text, actions);
  overlay.append(box);
  kanaTestScreen.page.append(overlay);
  kanaTestFocus.announce(warning ? `You left Skoura. ${text.textContent}` : text.textContent);
  kanaTestFocus.focus(actions.querySelector("button"));
}

function hideKanaTestOverlay() {
  kanaTestScreen.page.querySelector(".kana-test-overlay")?.remove();
  kanaTestScreen.page.classList.remove("is-asking");
  if (kanaTestRun) kanaTestRun.overlay = null;
}

// After the warning: the same item, with its full ten seconds.
function continueKanaTest() {
  if (!kanaTestRun) return;
  hideKanaTestOverlay();
  kanaTestLeave.resume();
  showKanaTestItem();
}

// The clock kept running behind the question; the test carries on where it is.
function keepGoingKanaTest() {
  if (!kanaTestRun) return;
  hideKanaTestOverlay();
  kanaTestFocus.focus(kanaTestScreen.input);
}

function askEndKanaTest() {
  if (!kanaTestRun || kanaTestRun.overlay) return;
  showKanaTestOverlay("end");
}

function startKanaTest(script) {
  // One test at a time: a second press (or another card) does nothing.
  if (kanaTestRun) return;
  const now = Date.now();
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const record = kanaTestRules.start(loadKanaTestRecord(), script, now, seed);
  if (!record) {
    applyKanaTestMode();
    return;
  }
  // Saved as running at once: closing Skoura from here on is a fail.
  saveKanaTestRecord(record);
  kanaSettingsPopover.close();
  kanaTestRun = { script, items: kanaTestRules.testOrder(script, seed), index: 0, answers: {}, startedAt: now, deadline: 0, overlay: null };
  kanaTestScreen.pill.textContent = KANA_TEST_SCRIPT_NAMES[script];
  kanaTestFocus.show("practice", { focus: false });
  kanaTestLeave.start();
  showKanaTestItem();
}

function showKanaTestItem() {
  const run = kanaTestRun;
  const item = run.items[run.index];
  const total = run.items.length;
  const word = item.kind === "word";
  const firstWord = word && run.items[run.index - 1]?.kind !== "word";
  kanaTestScreen.prompt.textContent = item.prompt;
  kanaTestScreen.prompt.dataset.length = String([...item.prompt].length);
  kanaTestScreen.ask.textContent = word ? "How is this word read?" : "What sound is this?";
  kanaTestScreen.hint.textContent = word ? "Type the whole word in rōmaji, then press Enter." : "Type the rōmaji, then press Enter.";
  kanaTestScreen.input.value = "";
  kanaTestScreen.progress.textContent = `${run.index + 1} of ${total}`;
  kanaTestScreen.fill.style.width = `${Math.round((run.index / total) * 100)}%`;
  run.deadline = performance.now() + kanaTestRules.ITEM_SECONDS * 1000;
  renderKanaTestClock();
  window.clearInterval(kanaTestClockTimer);
  kanaTestClockTimer = window.setInterval(renderKanaTestClock, 200);
  // Behind End test's question the clock runs on, but the question keeps
  // the focus and the screen reader's attention.
  if (run.overlay) return;
  kanaTestFocus.announce(`${firstWord ? "Now words. " : ""}${run.index + 1} of ${total}. ${item.prompt}`);
  kanaTestFocus.focus(kanaTestScreen.input);
}

// The seconds left for this item, and the item ends when they run out.
function renderKanaTestClock() {
  const run = kanaTestRun;
  if (!run) return;
  const left = Math.max(0, Math.ceil((run.deadline - performance.now()) / 1000));
  kanaTestScreen.clock.textContent = `0:${String(left).padStart(2, "0")}`;
  kanaTestScreen.clock.parentElement.classList.toggle("is-low", left <= 3);
  if (left === 0) answerKanaTestItem(null);
}

// typed: what was in the box when Enter was pressed, or null when the time
// ran out (late counts as blank, whatever was typed).
function answerKanaTestItem(typed) {
  const run = kanaTestRun;
  if (!run) return;
  const item = run.items[run.index];
  run.answers[item.id] = typed ?? "";
  run.index += 1;
  if (run.index >= run.items.length) finishKanaTest();
  else showKanaTestItem();
}

// Marks the test and saves its outcome: a pass, or a fail and the hour's
// wait. Ending early is a fail whatever the score so far. reason (an early
// end): "ended" (End test), "left" (left Skoura twice), or "view"
// (another view took over).
function finishKanaTest({ endedEarly = false, show = true, reason = "ended" } = {}) {
  const run = kanaTestRun;
  if (!run) return;
  hideKanaTestOverlay();
  kanaTestRun = null;
  kanaTestLeave.stop();
  window.clearInterval(kanaTestClockTimer);
  kanaTestClockTimer = null;
  const now = Date.now();
  const result = kanaTestRules.mark(run.items, run.answers);
  const passed = !endedEarly && result.passed;
  saveKanaTestRecord(kanaTestRules.finish(loadKanaTestRecord(), run.script, now, { passed }));
  kanaTestOutcome = {
    script: run.script,
    items: run.items,
    answered: new Set(Object.keys(run.answers)),
    result,
    passed,
    endedEarly,
    reason: endedEarly ? reason : null,
    seconds: Math.max(0, Math.round((now - run.startedAt) / 1000))
  };
  if (!show) return;
  renderKanaTestResults();
  kanaTestFocus.show("summary", { focus: kanaTestScreen.practiseMissed.hidden ? kanaTestScreen.done : kanaTestScreen.practiseMissed });
  kanaTestFocus.announce(`${kanaTestScreen.resultTitle.textContent}. ${kanaTestScreen.resultRate.textContent}`);
}

// The kana a fail's "Practice these" drills: the missed kana Kana practice
// has (not the loanword sounds or the words), in test order.
function kanaTestDrillKeys(outcome) {
  return outcome.result.missed.filter((id) => outcome.answered.has(id) && kanaFromKey(id));
}

function renderKanaTestResults() {
  const outcome = kanaTestOutcome;
  const { script, result, passed, endedEarly } = outcome;
  const name = KANA_TEST_SCRIPT_NAMES[script];
  const needed = kanaTestRules.neededToPass(result.total);
  kanaTestScreen.resultPill.textContent = `${name} test`;
  kanaTestScreen.resultMeta.textContent = kanaTestDate(Date.now());
  kanaTestScreen.resultTitle.textContent = passed ? `${name} passed` : endedEarly ? "Test ended" : "Not passed this time";
  const record = loadKanaTestRecord();
  kanaTestScreen.resultRate.textContent = passed
    ? `${result.correct} of ${result.total} right. ${kanaTestRules.known(record)
      ? "Both tests are passed, so Kana is marked as mastered."
      : "The pass is kept for good."}`
    : endedEarly
      ? `${KANA_TEST_END_REASONS[outcome.reason] || KANA_TEST_END_REASONS.ended} You can take the ${script} test again in an hour.`
      : `${result.correct} of ${result.total} right, and ${needed} were needed. You can take the ${script} test again in an hour.`;

  const scoreValue = kanaTestNode("span", "kana-results-score-value", String(result.correct));
  const scoreOf = kanaTestNode("span", "kana-results-score-of", ` / ${result.total}`);
  kanaTestScreen.resultScore.replaceChildren(scoreValue, scoreOf);
  kanaTestScreen.resultPercent.textContent = `${result.percent}%`;
  kanaTestScreen.resultNeeded.textContent = String(needed);
  kanaTestScreen.resultTime.textContent = formatTime(outcome.seconds);

  // Every item answered wrong, with the right answer, in test order; items
  // an early end never reached are counted, not listed.
  const byId = new Map(outcome.items.map((item) => [item.id, item]));
  const missed = result.missed.filter((id) => outcome.answered.has(id)).map((id) => byId.get(id));
  const unreached = outcome.items.length - outcome.answered.size;
  kanaTestScreen.missed.hidden = !missed.length;
  kanaTestScreen.noMisses.hidden = Boolean(missed.length || unreached);
  kanaTestScreen.missed.replaceChildren(...missed.map((item) => {
    const entry = document.createElement("li");
    const kana = kanaFromKey(item.id);
    if (kana) entry.dataset.colour = kanaColour(kana);
    const character = kanaTestNode("strong", "", item.prompt);
    character.lang = "ja";
    entry.append(character, kanaTestNode("small", "", item.reading));
    entry.setAttribute("aria-label", `${item.prompt}, ${item.reading}`);
    return entry;
  }));
  kanaTestScreen.unreached.hidden = !unreached;
  kanaTestScreen.unreached.textContent = `${unreached} not reached.`;

  const drill = !passed && kanaTestDrillKeys(outcome).length > 0;
  kanaTestScreen.practiseMissed.hidden = !drill;
  kanaTestScreen.done.classList.toggle("button-primary", !drill);
  kanaTestScreen.done.classList.toggle("button-secondary", drill);
}

// Leaves the results. After a fail, test mode folds back into the gear (its
// button counting down); after a pass, the test page shows the other test,
// or practice once Kana is mastered.
function leaveKanaTestResults({ focus = true } = {}) {
  const outcome = kanaTestOutcome;
  kanaTestOutcome = null;
  if (kanaTestFocus.state !== "setup") kanaTestFocus.show("setup", { focus: false });
  if (!outcome) return;
  // A fail goes back to practice. So does mastering kana, for whenever Show
  // Kana brings the section back; Kana then hides (settleKanaMastered,
  // routine-controller.js) and Today shows.
  const mastered = outcome.passed && kanaMastered();
  if (!outcome.passed || mastered) {
    saveKanaTestRecord(kanaTestRules.setTestMode(loadKanaTestRecord(), false));
    setKanaMode("practice");
  }
  applyKanaTestMode({ focus: focus && !(mastered && !kanaShown()) });
  if (mastered) void settleKanaMastered();
}

kanaTestScreen.form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!kanaTestRun || kanaTestRun.overlay) return;
  // Enter pressed once the time has run out, before the clock's next tick,
  // is late: blank, as if the clock had got there first.
  answerKanaTestItem(performance.now() >= kanaTestRun.deadline ? null : kanaTestScreen.input.value);
});
// Answers are typed: nothing can be pasted or dropped into the box.
["paste", "drop"].forEach((type) => kanaTestScreen.input.addEventListener(type, (event) => {
  if (kanaTestRun) event.preventDefault();
}));
kanaTestScreen.end.addEventListener("click", askEndKanaTest);
kanaTestScreen.done.addEventListener("click", () => leaveKanaTestResults());
// A normal practice round of just the missed kana: the selection becomes
// those kana, and the round records as any other.
kanaTestScreen.practiseMissed.addEventListener("click", () => {
  const outcome = kanaTestOutcome;
  if (!outcome) return;
  const keys = kanaTestDrillKeys(outcome);
  leaveKanaTestResults({ focus: false });
  setKanaScript(outcome.script);
  changeKanaSelection(() => {
    selectedKeys.clear();
    keys.forEach((key) => selectedKeys.add(key));
  });
  startKanaRound();
});

elements.kanaKnowButton.addEventListener("click", () => {
  if (elements.kanaKnowButton.disabled) return;
  kanaSettingsPopover.close();
  setKanaTestMode(true);
});
elements.kanaTestBack.addEventListener("click", () => setKanaTestMode(false));
// Another Skoura window or a restored backup may change the record.
window.addEventListener("storage", (event) => {
  if (event.key === KANA_TEST_KEY) applyKanaTestMode();
});

applyKanaTestMode();
