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
app.commandLine.appendSwitch("force-renderer-accessibility");
useIsolatedProfile(app, "accessibility");

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function sendKey(window, keyCode) {
  const electronKey = {
    ArrowDown: "Down",
    ArrowUp: "Up",
    ArrowLeft: "Left",
    ArrowRight: "Right"
  }[keyCode] || keyCode;
  window.webContents.sendInputEvent({ type: "keyDown", keyCode: electronKey });
  window.webContents.sendInputEvent({ type: "keyUp", keyCode: electronKey });
  await wait(35);
}

// Enter presses a focused button on its character event, as a real key does.
async function sendEnter(window) {
  window.webContents.sendInputEvent({ type: "keyDown", keyCode: "Enter" });
  window.webContents.sendInputEvent({ type: "char", keyCode: String.fromCharCode(13) });
  window.webContents.sendInputEvent({ type: "keyUp", keyCode: "Enter" });
  await wait(35);
}

async function run() {
  const window = new BrowserWindow({
    show: false,
    width: 1180,
    height: 760,
    backgroundThrottling: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  await window.loadURL(`${pathToFileURL(path.resolve(__dirname, "../src/index.html")).href}?view=dashboard`);
  await window.webContents.executeJavaScript(`
    // Unit 1 complete, so Unit 2's lessons are open.
    localStorage.setItem("japanese-grammar-lessons-v1", JSON.stringify({ version: 1, lessons: Object.fromEntries(
      ["wa-topic", "desu", "ka-question", "no-possession"].map((id) => [id, { completed: true, attempts: 1, bestCorrect: 10, bestTotal: 10 }])
    ), units: { "first-sentences": { attempts: 1, passed: true } } }));
    localStorage.setItem("japanese-accountability-v1", JSON.stringify({
      onboarded: true, tasks: [], completions: {}, notified: {}, logs: {}, routine: null
    }));
  `);
  await window.reload();
  // Wait until the page has finished starting (the level options are built
  // once settings-controller.js has run) rather than a fixed time.
  for (let tries = 0; ; tries += 1) {
    const ready = await window.webContents.executeJavaScript(
      'document.readyState === "complete" && document.querySelectorAll("#levelOptions .level-option").length > 0'
    );
    if (ready) break;
    assert.ok(tries < 200, "the app did not finish starting within 10 seconds");
    await wait(50);
  }
  await wait(120);
  let checks = 0;

  // Custom level listbox: the alpha exposes only its real N5 foundation, with
  // no keyboard stops for unavailable future levels.
  await window.webContents.executeJavaScript('document.querySelector("#levelTrigger").focus()');
  await sendKey(window, "ArrowDown");
  let state = await window.webContents.executeJavaScript(`({
    open: !document.querySelector("#levelMenu").hidden,
    expanded: document.querySelector("#levelTrigger").getAttribute("aria-expanded"),
    active: document.activeElement?.dataset.level
  })`);
  assert.deepEqual(state, { open: true, expanded: "true", active: "N5" });
  checks += 3;
  await sendKey(window, "End");
  state = await window.webContents.executeJavaScript(`({
    active: document.activeElement?.dataset.level,
    disabled: document.activeElement?.getAttribute("aria-disabled")
  })`);
  assert.deepEqual(state, { active: "N5", disabled: null });
  checks += 2;
  await sendKey(window, "Escape");
  state = await window.webContents.executeJavaScript(`({
    closed: document.querySelector("#levelMenu").hidden,
    triggerFocused: document.activeElement === document.querySelector("#levelTrigger")
  })`);
  assert.deepEqual(state, { closed: true, triggerFocused: true });
  checks += 2;

  // Calendar grid: open from the keyboard and move by day, week, and month.
  await window.webContents.executeJavaScript('document.querySelector("#todayButton").focus()');
  await sendKey(window, "Space");
  state = await window.webContents.executeJavaScript(`({
    open: document.querySelector("#calendarDialog").open,
    role: document.activeElement?.getAttribute("role"),
    date: document.activeElement?.dataset.date,
    activeId: document.activeElement?.id,
    activeTag: document.activeElement?.tagName,
    rows: document.querySelectorAll("#calendarGrid [role=row]").length
  })`);
  assert.equal(state.open, true);
  assert.equal(state.role, "gridcell", JSON.stringify(state));
  assert.equal(state.rows, 6);
  const startingDate = state.date;
  checks += 3;
  await sendKey(window, "ArrowRight");
  await sendKey(window, "ArrowDown");
  state = await window.webContents.executeJavaScript("document.activeElement.dataset.date");
  const dayDifference = Math.round((new Date(`${state}T12:00:00`) - new Date(`${startingDate}T12:00:00`)) / 86400000);
  assert.equal(dayDifference, 8);
  checks += 1;
  const monthBefore = await window.webContents.executeJavaScript('document.querySelector("#calendarMonthLabel").textContent');
  await sendKey(window, "PageDown");
  const monthAfter = await window.webContents.executeJavaScript('document.querySelector("#calendarMonthLabel").textContent');
  assert.notEqual(monthAfter, monthBefore);
  checks += 1;
  assert.equal(await window.webContents.executeJavaScript('document.activeElement?.getAttribute("role")'), "gridcell");
  await sendKey(window, "Space");
  assert.equal(await window.webContents.executeJavaScript('document.querySelector("#calendarDialog").open'), false);
  checks += 1;

  // Load lazy features, then verify automatic activation and roving tab stops.
  await window.webContents.executeJavaScript(`(async () => {
    // A fresh profile starts with Anki off; this audit covers Anki Stats too.
    decideAnkiInUse(true);
    showView("vocab");
    await ensureFeatureForView("vocab");
    showView("anki-stats");
    await ensureFeatureForView("anki-stats");
    showView("grammar");
    showView("profile");
  })()`);
  await wait(120);
  const tablistResults = await window.webContents.executeJavaScript(`(async () => {
    const results = [];
    for (const tablist of document.querySelectorAll('[role="tablist"]')) {
      const label = tablist.getAttribute("aria-label");
      if (label === "Grammar section") await showView("grammar");
      else if (label === "Vocabulary section") await showView("vocab");
      else if (label === "Kana section") await showView("kana");
      else if (label === "Kanji section") await showView("kanji");
      else if (label === "Profile view") await showView("profile");
      else if (label === "Exam section") { await showView("exam"); await ensureFeatureForView("exam"); }
      const tabs = [...tablist.querySelectorAll(':scope > [role="tab"]')];
      const selected = tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];
      selected.focus();
      selected.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
      const next = tabs[(tabs.indexOf(selected) + 1) % tabs.length];
      results.push({
        label,
        focused: document.activeElement === next,
        selected: next.getAttribute("aria-selected") === "true",
        oneTabStop: tabs.filter((tab) => tab.tabIndex === 0).length === 1
      });
      // Put the group back as it was, so later checks start where they expect.
      selected.click();
    }
    return results;
  })()`);
  assert.ok(tablistResults.length >= 4, "Every app tab group should be represented.");
  tablistResults.forEach((result) => {
    assert.ok(result.label, "Every tab group needs a name.");
    assert.equal(result.focused, true, `${result.label} did not move focus: ${JSON.stringify(result)}`);
    assert.equal(result.selected, true, `${result.label} did not activate its focused tab.`);
    assert.equal(result.oneTabStop, true, `${result.label} needs one tab stop.`);
    checks += 4;
  });

  // Anki Stats: the session menu opens from its button with focus on the
  // first item, arrow keys move between items, and Escape closes it with focus
  // back on the button. The chart range buttons report their pressed state.
  window.webContents.focus();
  const ankiMenu = await window.webContents.executeJavaScript(`(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    ankiStatsStore.replaceFromHistory({ sessions: ${JSON.stringify(ankiStatsFixture().sessions)}, total: 9 });
    await refreshLifetimeAnkiPerformance(true);
    await showView("anki-stats");
    document.querySelector("#ankiSessionList .anki-history-item").click();
    await frame();
    const button = document.querySelector("#ankiSessionMenuButton");
    button.focus();
    button.click();
    await frame();
    await frame();
    return {
      expanded: button.getAttribute("aria-expanded"),
      focusedFirst: document.activeElement?.id === "renameAnkiSession"
    };
  })()`);
  assert.deepEqual(ankiMenu, { expanded: "true", focusedFirst: true }, `Anki session menu did not open with focus: ${JSON.stringify(ankiMenu)}`);
  await sendKey(window, "ArrowDown");
  assert.equal(await window.webContents.executeJavaScript('document.activeElement?.id'), "deleteAnkiSession");
  await sendKey(window, "Escape");
  const ankiMenuClosed = await window.webContents.executeJavaScript(`({
    hidden: document.querySelector("#ankiSessionMenu").hidden,
    refocused: document.activeElement?.id === "ankiSessionMenuButton",
    rangePressed: [...document.querySelectorAll(".anki-stats-view .anki-range-button")].map((node) => node.getAttribute("aria-pressed")).join()
  })`);
  assert.deepEqual(ankiMenuClosed, { hidden: true, refocused: true, rangePressed: "true,false" }, `Anki session menu did not close cleanly: ${JSON.stringify(ankiMenuClosed)}`);
  checks += 3;
  // Escape leaves the session page for the list, with focus on that session;
  // Enter opens it again with focus on its title.
  const openId = await window.webContents.executeJavaScript("selectedAnkiStatsSessionId");
  await sendKey(window, "Escape");
  const backToList = await window.webContents.executeJavaScript(`({
    detailHidden: document.querySelector("#ankiStatsDetail").hidden,
    listShown: !document.querySelector("#ankiSessionsSection").hidden,
    focusedRow: document.activeElement?.dataset.ankiSessionId === ${JSON.stringify(openId)}
  })`);
  assert.deepEqual(backToList, { detailHidden: true, listShown: true, focusedRow: true }, `Escape did not return to the session list: ${JSON.stringify(backToList)}`);
  await sendEnter(window);
  const reopened = await window.webContents.executeJavaScript(`({
    detailShown: !document.querySelector("#ankiStatsDetail").hidden,
    titleFocused: document.activeElement?.id === "ankiDetailTitle"
  })`);
  assert.deepEqual(reopened, { detailShown: true, titleFocused: true });
  checks += 5;
  // Later checks (Profile, Welcome) expect no Anki history and Anki off.
  await window.webContents.executeJavaScript(`(async () => {
    decideAnkiInUse(false);
    ankiStatsStore.replaceFromHistory({ sessions: [], total: 0 });
    await refreshLifetimeAnkiPerformance(true);
  })()`);

  // The vocabulary quick setup is a keyboard-addressable popover, not a hover menu.
  await window.webContents.executeJavaScript(`(async () => {
    await showView("vocab");
    setVocabMode("practice");
    await new Promise(requestAnimationFrame);
    if (!foundationSession) startFoundationSession();
    await new Promise(requestAnimationFrame);
    document.querySelector("#vocabFoundationQuickToggle").focus();
  })()`);
  await sendKey(window, "ArrowDown");
  state = await window.webContents.executeJavaScript(`({
    open: !document.querySelector("#vocabFoundationQuickMenu").hidden,
    focused: document.activeElement === document.querySelector("#vocabFoundationQuickSource"),
    activeId: document.activeElement?.id,
    role: document.querySelector("#vocabFoundationQuickMenu").getAttribute("role")
  })`);
  assert.deepEqual(state, { open: true, focused: true, activeId: "vocabFoundationQuickSource", role: "dialog" });
  checks += 3;
  await sendKey(window, "Escape");
  assert.equal(await window.webContents.executeJavaScript('document.activeElement === document.querySelector("#vocabFoundationQuickToggle")'), true);
  checks += 1;

  // Every button on Vocab's My decks and Dictionary pages has a name. (The
  // Lessons and Portfolio tabs were removed on 26 November 2026.)
  const unnamedVocabButtons = await window.webContents.executeJavaScript(`(() => {
    const pages = [];
    setVocabMode("decks");
    pages.push(...document.querySelectorAll("#vocabDecksPage button"));
    setVocabMode("dictionary");
    pages.push(...document.querySelectorAll("#vocabDictionaryPage button"));
    setVocabMode("decks");
    return pages.filter((button) => !(button.getAttribute("aria-label") || button.textContent.trim())).map((button) => button.outerHTML.slice(0, 80));
  })()`);
  assert.deepEqual(unnamedVocabButtons, [], "Every Vocab Home and Dictionary button has a name");
  checks += 1;

  // Every modal has a programmatic name, receives focus, traps Tab, and restores it.
  const dialogIds = await window.webContents.executeJavaScript(`[
    ...document.querySelectorAll("dialog")
  ].map((dialog) => dialog.id)`);
  for (const id of dialogIds) {
    state = await window.webContents.executeJavaScript(`(async () => {
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      await new Promise((resolve) => setTimeout(resolve, 80));
      const opener = document.querySelector("#levelTrigger");
      opener.focus();
      const dialog = document.querySelector(${JSON.stringify(`#${id}`)});
      const owner = dialog.closest(".view-panel");
      if (owner) {
        document.querySelectorAll(".view-panel").forEach((panel) => { panel.hidden = panel !== owner; });
      }
      dialog.showModal();
      await new Promise(requestAnimationFrame);
      return {
        named: Boolean(dialog.getAttribute("aria-label") || dialog.getAttribute("aria-labelledby")),
        focusInside: dialog.contains(document.activeElement),
        activeId: document.activeElement?.id,
        hiddenAncestor: Boolean(dialog.closest("[hidden]")),
        display: getComputedStyle(dialog).display,
        openDialogs: [...document.querySelectorAll("dialog[open]")].map((openDialog) => openDialog.id),
        open: dialog.open
      };
    })()`);
    assert.equal(state.named, true, `${id} has no accessible name.`);
    assert.equal(state.focusInside, true, `${id} is not keyboard ready: ${JSON.stringify(state)}`);
    assert.equal(state.open, true, `${id} did not open.`);
    checks += 3;
    await sendKey(window, "Tab");
    assert.equal(await window.webContents.executeJavaScript(`document.querySelector(${JSON.stringify(`#${id}`)}).contains(document.activeElement)`), true, `${id} let Tab escape.`);
    checks += 1;
    // From the last control Tab wraps to the first, and Shift+Tab from the
    // first wraps to the last (accessibility.js), never out of the dialog.
    const ends = `(() => { const dialog = document.querySelector(${JSON.stringify(`#${id}`)});
      const stops = [...dialog.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]")].filter((node) => node.tabIndex >= 0 && !node.disabled && !node.closest("[hidden], [inert]") && node.getClientRects().length > 0 && (node.type !== "radio" || node.checked || !dialog.querySelector('input[type="radio"][name="' + node.name + '"]:checked')));
      return { dialog, first: stops[0], last: stops.at(-1) }; })()`;
    const hasStops = await window.webContents.executeJavaScript(`(() => { const e = ${ends}; if (!e.last) return false; e.last.focus(); return document.activeElement === e.last; })()`);
    if (hasStops) {
      await sendKey(window, "Tab");
      assert.equal(await window.webContents.executeJavaScript(`(() => { const e = ${ends}; return document.activeElement === e.first; })()`), true, `${id}: Tab from the last control doesn't wrap to the first.`);
      window.webContents.sendInputEvent({ type: "keyDown", keyCode: "Tab", modifiers: ["shift"] });
      window.webContents.sendInputEvent({ type: "keyUp", keyCode: "Tab", modifiers: ["shift"] });
      await wait(35);
      assert.equal(await window.webContents.executeJavaScript(`(() => { const e = ${ends}; return document.activeElement === e.last; })()`), true, `${id}: Shift+Tab from the first control doesn't wrap to the last.`);
      checks += 2;
    }
    await window.webContents.executeJavaScript(`document.querySelector(${JSON.stringify(`#${id}`)}).close()`);
    await wait(90);
    const restoredFocus = await window.webContents.executeJavaScript(`({
      restored: document.activeElement === document.querySelector("#levelTrigger"),
      activeId: document.activeElement?.id
    })`);
    assert.equal(restoredFocus.restored, true, `${id} did not restore focus: ${JSON.stringify(restoredFocus)}`);
    checks += 1;
  }

  // Every custom track exposes the same scrollbar semantics. Exercise one end to end.
  const scrollbarState = await window.webContents.executeJavaScript(`(() => {
    const tracks = [...document.querySelectorAll(".settings-scrollbar")];
    return tracks.map((track) => ({
      id: track.id,
      role: track.getAttribute("role"),
      named: Boolean(track.getAttribute("aria-label")),
      controlled: Boolean(document.getElementById(track.getAttribute("aria-controls")))
    }));
  })()`);
  assert.ok(scrollbarState.length >= 10);
  scrollbarState.forEach((track) => {
    assert.equal(track.role, "scrollbar", `${track.id} has the wrong role.`);
    assert.equal(track.named, true, `${track.id} needs a name.`);
    assert.equal(track.controlled, true, `${track.id} needs a controlled scroll frame.`);
    checks += 3;
  });
  window.setSize(1000, 640);
  await window.webContents.executeJavaScript(`
    showView("dashboard");
    document.querySelector("#openSettings").click();
    document.querySelector("#settingsScroll").firstElementChild.style.minHeight = "1300px";
    updateSettingsScrollbar();
    document.querySelector("#settingsScrollbar").focus();
  `);
  // Dispatch directly to the focused custom control. Electron's offscreen
  // sendInputEvent occasionally routes End to the page after a resize,
  // making this assertion timing-dependent even though the control works.
  await window.webContents.executeJavaScript(`document.querySelector("#settingsScrollbar").dispatchEvent(
    new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true })
  )`);
  assert.ok(await window.webContents.executeJavaScript('document.querySelector("#settingsScroll").scrollTop > 0'));
  await window.webContents.executeJavaScript(`document.querySelector("#settingsScrollbar").dispatchEvent(
    new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true })
  )`);
  assert.equal(await window.webContents.executeJavaScript('document.querySelector("#settingsScroll").scrollTop'), 0);
  checks += 2;
  await window.webContents.executeJavaScript('document.querySelector("#settingsScroll").firstElementChild.style.minHeight = ""; showView("dashboard")');

  // Reduced motion is reflected in both CSS and the JavaScript scrolling path.
  await window.webContents.debugger.attach("1.3");
  await window.webContents.debugger.sendCommand("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }]
  });
  state = await window.webContents.executeJavaScript(`({
    matches: matchMedia("(prefers-reduced-motion: reduce)").matches,
    transition: getComputedStyle(document.querySelector(".level-chevron")).transitionDuration,
    sidebarFold: getComputedStyle(document.querySelector(".desktop-shell")).transitionDuration,
    scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior
  })`);
  assert.equal(state.matches, true);
  assert.ok(parseFloat(state.transition) <= .001, `Reduced transition was ${state.transition}.`);
  assert.ok(parseFloat(state.sidebarFold) <= .001, `The sidebar still animates with reduced motion: ${state.sidebarFold}.`);
  assert.equal(state.scrollBehavior, "auto");
  checks += 4;

  // The routine chooser uses native radio groups: one tab stop each, arrow
  // keys move the selection and skip the unavailable level, and every radio
  // and checkbox is named, with each tier described by the tasks it adds.
  await window.webContents.executeJavaScript(`(async () => {
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    await new Promise((resolve) => setTimeout(resolve, 80));
    accountability.onboarded = false;
    offerRoutineSetup();
    accountability.onboarded = true;
    document.querySelector("#routineSetupAccept").click();
    await new Promise(requestAnimationFrame);
    document.querySelector('#routineSetupChooser input[name="routineSetupTier"]:checked').focus();
  })()`);
  await sendKey(window, "ArrowRight");
  state = await window.webContents.executeJavaScript(`({
    focused: document.activeElement?.value,
    checked: document.querySelector('#routineSetupChooser input[name="routineSetupTier"]:checked')?.value,
    tabStops: [...document.querySelectorAll('#routineSetupChooser input[name="routineSetupTier"]')]
      .filter((input) => input.checked).length
  })`);
  assert.deepEqual(state, { focused: "steady", checked: "steady", tabStops: 1 });
  checks += 3;
  assert.equal(await window.webContents.executeJavaScript('document.querySelectorAll("#routineSetupChooser input[name=routineSetupLevel]").length'), 0,
    "The plan keeps the N5 level already chosen on the first screen.");
  checks += 1;
  await window.webContents.executeJavaScript('document.querySelector("#routineSetupKnowsKana").focus()');
  await sendKey(window, "Space");
  assert.equal(await window.webContents.executeJavaScript('document.querySelector("#routineSetupKnowsKana").checked'), true);
  checks += 1;
  const routineTree = await window.webContents.debugger.sendCommand("Accessibility.getFullAXTree");
  const routineControls = routineTree.nodes
    .filter((node) => ["radio", "switch"].includes(node.role?.value) && !node.ignored)
    .map((node) => ({ role: node.role.value, name: node.name?.value || "", description: node.description?.value || "" }));
  for (const expected of ["I already know hiragana and katakana", "I use Anki", "Light 15 min a day", "Steady 30 min a day", "Intensive 60 min a day"]) {
    assert.ok(routineControls.some((control) => control.name === expected), `Routine control is missing its name: ${expected} ${JSON.stringify(routineControls)}`);
    checks += 1;
  }
  const lightTier = routineControls.find((control) => control.name === "Light 15 min a day");
  assert.equal(lightTier.description, "Adds: Vocab deck today’s cards.", "A tier radio must describe the tasks it adds.");
  assert.ok(routineControls.every((control) => control.name), "Every routine radio and checkbox needs a name.");
  checks += 2;
  await window.webContents.executeJavaScript('document.querySelector("#routineSetupDialog").close()');
  await wait(90);

  // Task editor (i) help buttons: named buttons whose help text is their
  // description, opened by keyboard focus or Space, and closed by Escape without
  // closing the dialog.
  await window.webContents.executeJavaScript(`(async () => {
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    showView("dashboard");
    document.querySelector("#addTask").click();
    const type = document.querySelector("#taskType");
    type.value = "kana";
    type.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise(requestAnimationFrame);
    document.querySelector("#closeTaskDialog").focus();
  })()`);
  // Focus events only fire in a focused page, as the real app window is.
  window.webContents.focus();
  await wait(40);
  // Tab from Close lands on the What help button, before the type tiles.
  await sendKey(window, "Tab");
  const tipState = () => window.webContents.executeJavaScript(`(() => {
    const button = document.querySelector('.info-tip-button[aria-describedby="taskCompletionRule"]');
    return {
      expanded: button.getAttribute("aria-expanded"),
      panelShown: !document.querySelector("#taskCompletionRule").hidden,
      focused: document.activeElement === button,
      dialogOpen: document.querySelector("#taskDialog").open
    };
  })()`);
  assert.deepEqual(await tipState(), { expanded: "true", panelShown: true, focused: true, dialogOpen: true }, `Focusing an (i) button must show its help. ${JSON.stringify(await tipState())}`);
  await sendKey(window, "Escape");
  assert.deepEqual(await tipState(), { expanded: "false", panelShown: false, focused: true, dialogOpen: true }, "Escape must close the help, keep focus, and leave the dialog open.");
  await sendKey(window, "Space");
  assert.deepEqual(await tipState(), { expanded: "true", panelShown: true, focused: true, dialogOpen: true }, "Space must open the help.");
  await sendKey(window, "Space");
  assert.deepEqual(await tipState(), { expanded: "false", panelShown: false, focused: true, dialogOpen: true }, "Space again must close the help.");
  checks += 4;
  // Open the notes field so its label is in the tree too.
  await window.webContents.executeJavaScript('document.querySelector("#taskNotesToggle").click()');
  await wait(40);
  const tipTree = await window.webContents.debugger.sendCommand("Accessibility.getFullAXTree");
  const tipButtons = tipTree.nodes
    .filter((node) => node.role?.value === "button" && !node.ignored && node.description?.value)
    .map((node) => ({ name: node.name.value, description: node.description?.value || "" }));
  for (const [name, text] of [
    ["How this task gets ticked off", "Completion rule: the timer starts"],
    ["About reminders", "Fully quitting Skoura stops reminders"]
  ]) {
    const button = tipButtons.find((candidate) => candidate.name === name);
    assert.ok(button && button.description.includes(text), `(i) button ${name} must describe its help text ${JSON.stringify(tipButtons)}`);
    checks += 1;
  }
  const fieldNames = tipTree.nodes
    .filter((node) => ["textbox", "switch", "radiogroup", "radio"].includes(node.role?.value) && !node.ignored)
    .map((node) => `${node.role.value}:${(node.name?.value || "").replace(/\s+/g, " ").trim().toLowerCase()}`);
  // Every task field keeps a visible label as its name.
  for (const name of ["textbox:name", "radiogroup:what", "radio:kana drill", "radiogroup:practice goal", "radiogroup:when", "radio:just once", "switch:remind me", "textbox:step-by-step notes"]) {
    assert.ok(fieldNames.some((field) => field === name || field.startsWith(name + " ")), `Task field ${name} must keep its label ${JSON.stringify(fieldNames)}`);
    checks += 1;
  }
  await window.webContents.executeJavaScript('document.querySelector("#taskDialog").close()');
  await wait(40);

  // Profile: a named region per stat card, text alternatives for every
  // chart, a Retention table with headers, and a study calendar that is one
  // tab stop moved by day (up and down) and week (left and right).
  const profileState = await window.webContents.executeJavaScript(`(async () => {
    await showView("profile");
    selectProfileTab("statistics");
    kanaHistory.sessions = [3, 2, 1].map((daysAgo, index) => ({
      at: Date.now() - daysAgo * 86400000, answers: 20, correct: 14 + index * 2, incorrect: 6 - index * 2, totalResponseMs: 40000
    }));
    renderProfileStats();
    await new Promise(requestAnimationFrame);
    const regions = [...document.querySelectorAll("#profileStats section[aria-labelledby]")].map((section) => (
      document.getElementById(section.getAttribute("aria-labelledby"))?.textContent.trim() || ""
    ));
    const charts = [...document.querySelectorAll('#profileStats [role="img"]')];
    const stateRows = [...document.querySelectorAll("#profileCountsCard .profile-state-row")];
    return {
      regions,
      chartCount: charts.length,
      // Item Counts is a list, each section's bar named with its counts.
      stateRowsNamed: stateRows.length > 0 && stateRows.every((row) => /Known [\\d,]+$/.test(row.getAttribute("aria-label") || "")),
      chartsNamed: charts.every((chart) => (chart.getAttribute("aria-label") || "").length > 10),
      retentionTable: Boolean(document.querySelector("#profileRetentionCard table caption"))
        && document.querySelectorAll('#profileRetentionCard th[scope="row"]').length === 5
        && document.querySelectorAll('#profileRetentionCard th[scope="col"]').length === 6,
      switchesNamed: [...document.querySelectorAll("#profileStats .profile-stat-range")].every((group) => group.getAttribute("role") === "group" && group.getAttribute("aria-label")),
      // The calendar is on Overview.
      tabStops: (selectProfileTab("overview"), document.querySelectorAll('#profileHeatmap [tabindex="0"]').length)
    };
  })()`);
  assert.deepEqual(profileState.regions, ["Today", "Study activity", "Upcoming reviews", "Items by progress", "Newly learned items", "Retention",
    "Answer accuracy", "Answers by hour", "Stages", "Answer speed"], `Profile cards need named regions: ${JSON.stringify(profileState.regions)}`);
  assert.equal(profileState.chartsNamed, true, "Every Profile chart needs a text alternative.");
  assert.ok(profileState.chartCount >= 2, JSON.stringify(profileState));
  assert.equal(profileState.stateRowsNamed, true, "Every Item Counts bar must be named with its counts.");
  assert.equal(profileState.retentionTable, true, "Retention must be a table with a caption and row and column headers.");
  assert.equal(profileState.switchesNamed, true, "Every Profile range switch must be a named group.");
  assert.equal(profileState.tabStops, 1, "The Profile calendar must be a single tab stop.");
  checks += 5;
  const today = await window.webContents.executeJavaScript("localDateKey()");
  const shift = (days) => window.webContents.executeJavaScript(`profileInsights.shiftDateKey(${JSON.stringify(today)}, ${days})`);
  const heatmapFocus = () => window.webContents.executeJavaScript(`({
    date: document.activeElement?.dataset.profileDate,
    selected: document.activeElement?.getAttribute("aria-selected"),
    tabStops: document.querySelectorAll('#profileHeatmap [tabindex="0"]').length,
    detail: document.querySelector("#profileDayDetail").textContent,
    label: document.activeElement?.getAttribute("aria-label")
  })`);
  await window.webContents.executeJavaScript('document.querySelector(\'#profileHeatmap [tabindex="0"]\').focus()');
  await sendKey(window, "ArrowLeft");
  state = await heatmapFocus();
  assert.equal(state.date, await shift(-7), `ArrowLeft should move back one week: ${JSON.stringify(state)}`);
  assert.equal(state.selected, "true");
  assert.equal(state.tabStops, 1);
  checks += 3;
  await sendKey(window, "ArrowUp");
  state = await heatmapFocus();
  assert.equal(state.date, await shift(-8), "ArrowUp should move back one day.");
  assert.ok(state.label.includes("no study recorded") || /minutes?, /.test(state.label), "Each day names its study figures.");
  checks += 2;
  await sendKey(window, "End");
  state = await heatmapFocus();
  const yesterdayLabel = await window.webContents.executeJavaScript(
    `profileDateLabel(${JSON.stringify(await shift(-1))}, { weekday: "long", month: "long" })`
  );
  await sendKey(window, "ArrowUp");
  const afterUp = await heatmapFocus();
  assert.equal(state.date, today, "End should move to today.");
  assert.ok(afterUp.detail.startsWith(`${yesterdayLabel}:`), `The day line follows the selected day: ${afterUp.detail}`);
  assert.ok(/: 0 minutes, 20 answers, \d+% correct$/.test(afterUp.label), `Yesterday's kana session is named: ${afterUp.label}`);
  checks += 3;
  const profileTree = await window.webContents.debugger.sendCommand("Accessibility.getFullAXTree");
  const profileRoles = new Set(profileTree.nodes.filter((node) => !node.ignored).map((node) => node.role?.value));
  for (const role of ["grid", "row", "gridcell", "region", "image"]) {
    assert.ok(profileRoles.has(role), `Profile is missing the ${role} role in the Narrator tree.`);
    checks += 1;
  }
  const unnamedProfileNodes = profileTree.nodes.filter((node) => !node.ignored
    && ["button", "image", "region"].includes(node.role?.value) && !node.name?.value);
  assert.deepEqual(unnamedProfileNodes.map((node) => node.role.value), [], "Profile exposes unnamed controls or charts.");
  checks += 1;

  // Grammar lessons: a real Enter opens a lesson and focuses its title, the
  // numbered sections are named regions, and Enter on Take quiz opens the
  // quiz in focus mode with its first answer focused. There, number keys
  // answer, the feedback is a live status that the Next button also
  // describes, and Enter moves on.
  window.webContents.focus();
  await window.webContents.executeJavaScript(`(async () => {
    await showView("grammar");
    await setGrammarMode("lessons");
    GrammarLessonsController.showUnit("pointing-and-asking");
    // showUnit focuses the unit title on the next frame; let that land
    // first, as it would before a keyboard user reaches the lesson.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    document.querySelector('[data-lesson-start="ko-so-a-do"]').focus();
  })()`);
  const lessonFocus = () => window.webContents.executeJavaScript(`({
    id: document.activeElement?.id || "",
    className: String(document.activeElement?.className || ""),
    question: document.querySelector("#grammarQuiz:not([hidden]) #grammarQuizProgress")?.textContent || ""
  })`);
  const settle = async (check) => {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const value = await lessonFocus();
      if (check(value)) return value;
      await wait(50);
    }
    return lessonFocus();
  };
  await sendEnter(window);
  state = await settle((value) => value.id === "grammarLessonTitle");
  assert.equal(state.id, "grammarLessonTitle", `Opening a lesson must focus its title: ${JSON.stringify(state)}`);
  checks += 1;
  const pageTree = await window.webContents.debugger.sendCommand("Accessibility.getFullAXTree");
  const pageNodes = pageTree.nodes.filter((node) => !node.ignored);
  const regionNames = pageNodes.filter((node) => node.role?.value === "region").map((node) => node.name?.value || "");
  assert.ok(["1. The golden rule", "2. Three endings", "8. Practice", "9. Lesson quiz"].every((start) => regionNames.some((name) => name.startsWith(start))),
    `Each numbered section must be a named region: ${JSON.stringify(regionNames)}`);
  assert.ok(pageNodes.some((node) => node.role?.value === "image" && (node.name?.value || "").includes("Me: こ")), "The distance diagram needs a text alternative.");
  const unnamedPageNodes = pageNodes.filter((node) => ["button", "list", "group", "table", "region", "image"].includes(node.role?.value) && !node.name?.value);
  assert.deepEqual(unnamedPageNodes.map((node) => node.role.value), [], `Lesson controls, lists and regions need names: ${JSON.stringify(unnamedPageNodes.map((node) => [node.role.value, node.backendDOMNodeId]))}`);
  checks += 3;

  await window.webContents.executeJavaScript('document.querySelector("#grammarLessonQuizStart").focus()');
  await sendEnter(window);
  state = await settle((value) => value.className.includes("grammar-lesson-choice"));
  assert.ok(state.question === "Question 1 of 10", `Enter on Take quiz must open the quiz on its first answer: ${JSON.stringify(state)}`);
  checks += 1;
  const wrongKey = await window.webContents.executeJavaScript(`(() => {
    const question = GrammarLessonsData.LESSONS.find((lesson) => lesson.id === "ko-so-a-do").practice.questions[0];
    return [...document.querySelectorAll(".grammar-quiz-card .grammar-lesson-choice")].find((button) => Number(button.dataset.answerIndex) !== question.answer).dataset.choiceIndex;
  })()`);
  await sendKey(window, wrongKey);
  state = await settle((value) => value.id === "grammarQuizNext");
  assert.equal(state.id, "grammarQuizNext", `A number key must answer and move focus to Next: ${JSON.stringify(state)}`);
  checks += 1;
  const quizTree = await window.webContents.debugger.sendCommand("Accessibility.getFullAXTree");
  const quizNodes = quizTree.nodes.filter((node) => !node.ignored);
  const nextNode = quizNodes.find((node) => node.role?.value === "button" && node.name?.value === "Next question");
  assert.ok(nextNode && (nextNode.description?.value || "").startsWith("Not quite"), `Next must be described by the feedback: ${JSON.stringify(nextNode?.description)}`);
  const answerNames = quizNodes.filter((node) => node.role?.value === "button" && /^\d: /.test(node.name?.value || "")).map((node) => node.name.value);
  assert.ok(answerNames.length === 4 && answerNames.some((name) => name.endsWith(", your answer")), `Answers need numbered names: ${JSON.stringify(answerNames)}`);
  assert.ok(quizNodes.some((node) => node.role?.value === "status"), "The answer feedback must be a status.");
  assert.ok(!quizNodes.some((node) => node.role?.value === "link" || (node.role?.value === "button" && node.name?.value === "Today")),
    "The sidebar must leave the accessibility tree during a quiz.");
  const unnamedQuizNodes = quizNodes.filter((node) => ["button", "list", "group", "region"].includes(node.role?.value) && !node.name?.value);
  assert.deepEqual(unnamedQuizNodes.map((node) => node.role.value), [], `Quiz controls and groups need names: ${JSON.stringify(unnamedQuizNodes.map((node) => [node.role.value, node.backendDOMNodeId]))}`);
  const feedbackLive = await window.webContents.executeJavaScript(`(() => {
    const feedback = document.querySelector("#grammarQuizFeedback");
    return [feedback.getAttribute("role"), feedback.getAttribute("aria-live"), feedback.getAttribute("aria-atomic"), feedback.textContent.includes("The rule:")];
  })()`);
  assert.deepEqual(feedbackLive, ["status", "polite", "true", true], "Wrong-answer feedback must be announced and state the rule.");
  checks += 6;
  await sendEnter(window);
  state = await settle((value) => value.className.includes("grammar-lesson-choice") && value.question === "Question 2 of 10");
  assert.ok(state.question === "Question 2 of 10" && state.className.includes("grammar-lesson-choice"),
    `Enter must move to the next question and focus its first answer: ${JSON.stringify(state)}`);
  checks += 1;
  // End with answers asks once; the second press ends.
  await window.webContents.executeJavaScript('(() => { const end = document.querySelector("#grammarQuizEnd"); end.click(); if (end.dataset.confirm) end.click(); })()');
  state = await settle((value) => value.id === "grammarLessonQuizStart");
  assert.equal(state.id, "grammarLessonQuizStart", `End quiz must return focus to Take quiz: ${JSON.stringify(state)}`);
  checks += 1;

  // Practise: Enter on Practise starts it with a particle tile focused, a
  // number key answers and moves focus to Next, and every control is named.
  await window.webContents.executeJavaScript(`(() => {
    const shipped = GrammarLessonsData;
    const masenKa = shipped.LESSONS.find((lesson) => lesson.id === "masen-ka");
    window.__a11yShipped = shipped;
    window.GrammarLessonsData = { ...shipped, LESSONS: shipped.LESSONS.map((lesson) => (lesson.id === "ko-so-a-do" ? { ...lesson, exercises: masenKa.exercises } : lesson)) };
    GrammarLessonsController.openLesson("ko-so-a-do", { atPractice: true });
  })()`);
  state = await settle((value) => value.id === "grammarLessonPracticeStart");
  assert.equal(state.id, "grammarLessonPracticeStart", `Opening a lesson at its practice must focus Practice: ${JSON.stringify(state)}`);
  await sendEnter(window);
  state = await settle((value) => value.className.includes("grammar-practice-tile"));
  assert.ok(state.className.includes("grammar-practice-tile"), `Practice must start on the first particle tile: ${JSON.stringify(state)}`);
  const tileKey = await window.webContents.executeJavaScript(`[...document.querySelectorAll(".grammar-practice-tile")].find((button) => button.textContent === "に").dataset.choiceIndex`);
  await sendKey(window, tileKey);
  state = await settle((value) => value.id === "grammarPracticeCheck");
  assert.equal(state.id, "grammarPracticeCheck", `A number key must place a particle and move focus to Check: ${JSON.stringify(state)}`);
  await sendEnter(window);
  state = await settle((value) => value.id === "grammarQuizNext");
  assert.equal(state.id, "grammarQuizNext", `Enter on Check must check the gap and move focus to Next: ${JSON.stringify(state)}`);
  const practiceTree = await window.webContents.debugger.sendCommand("Accessibility.getFullAXTree");
  const practiceNodes = practiceTree.nodes.filter((node) => !node.ignored);
  assert.ok(practiceNodes.some((node) => node.role?.value === "button" && /^Gap 1: に/.test(node.name?.value || "")), "A filled gap must say what it holds.");
  assert.ok(practiceNodes.some((node) => node.role?.value === "group" && node.name?.value === "Particles"), "The particle tiles must be a named group.");
  const unnamedPracticeNodes = practiceNodes.filter((node) => ["button", "group"].includes(node.role?.value) && !node.name?.value);
  assert.deepEqual(unnamedPracticeNodes.map((node) => node.role.value), [], "Practice controls need names.");
  checks += 6;
  await window.webContents.executeJavaScript(`(() => {
    const end = document.querySelector("#grammarQuizEnd");
    end.click();
    if (end.dataset.confirm) end.click();
    window.GrammarLessonsData = window.__a11yShipped;
  })()`);
  await window.webContents.executeJavaScript('GrammarLessonsController.showLibrary()');

  // Kana focus practice: the whole flow works from the keyboard, focus moves
  // with each state, and results are announced through a live region.
  // Enter activates buttons and submits forms only with its "char" event.
  const pressEnter = async () => {
    window.webContents.sendInputEvent({ type: "keyDown", keyCode: "Enter" });
    window.webContents.sendInputEvent({ type: "char", keyCode: String.fromCharCode(13) });
    window.webContents.sendInputEvent({ type: "keyUp", keyCode: "Enter" });
    await wait(40);
  };
  const typeText = async (text) => {
    for (const character of text) {
      window.webContents.sendInputEvent({ type: "keyDown", keyCode: character });
      window.webContents.sendInputEvent({ type: "char", keyCode: character });
      window.webContents.sendInputEvent({ type: "keyUp", keyCode: character });
      await wait(25);
    }
    await wait(40);
  };
  // A hidden test window only runs animation frames while a script is
  // executing, so each probe lets pending focus moves land first.
  const kanaState = () => window.webContents.executeJavaScript(`(async () => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return {
    state: kanaFocus.state,
    active: document.activeElement?.id || document.activeElement?.tagName,
    live: document.querySelector("#kanaLive").textContent,
    asked: kanaRound?.asked ?? null,
    cardState: kanaCardState,
    current: currentKana ? kanaKey(currentKana) : null,
    focusMode: document.querySelector(".desktop-shell").classList.contains("is-focus-practice"),
    answer: currentKana?.answers[0] || null
  }; })()`);
  window.webContents.focus();
  await wait(60);
  await window.webContents.executeJavaScript(`(async () => {
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    document.querySelector("#kanaRoundLength").value = "endless";
    document.querySelector("#kanaPressEnter").checked = false;
    await showView("dashboard");
    document.querySelector("#kanaNav").click();
  })()`);
  await wait(120);
  let kana = await kanaState();
  assert.equal(kana.state, "setup");
  assert.equal(kana.active, "kanaStart", `Kana Set up focuses Start, so Enter begins a round ${JSON.stringify(kana)}`);
  checks += 2;

  // The gear opens with Enter and closes with Esc, returning focus to it.
  await window.webContents.executeJavaScript('document.querySelector("#kanaSettingsButton").focus()');
  await pressEnter();
  await wait(40);
  const gearOpen = await window.webContents.executeJavaScript(`(async () => ({
    frame: await new Promise(requestAnimationFrame) && null,
    expanded: document.querySelector("#kanaSettingsButton").getAttribute("aria-expanded"),
    inside: document.querySelector("#kanaSettingsPanel").contains(document.activeElement)
  }))()`);
  assert.deepEqual(gearOpen, { frame: null, expanded: "true", inside: true }, `The settings gear opens its panel and moves focus into it ${JSON.stringify(gearOpen)}`);
  await sendKey(window, "Escape");
  const gearClosed = await window.webContents.executeJavaScript(`({
    expanded: document.querySelector("#kanaSettingsButton").getAttribute("aria-expanded"),
    focused: document.activeElement === document.querySelector("#kanaSettingsButton")
  })`);
  assert.deepEqual(gearClosed, { expanded: "false", focused: true }, "Esc closes the settings panel and returns focus to the gear");
  checks += 2;

  await window.webContents.executeJavaScript('document.querySelector("#kanaStart").focus()');
  await pressEnter();
  await wait(80);
  kana = await kanaState();
  assert.equal(kana.state, "practice");
  assert.equal(kana.focusMode, true);
  assert.equal(kana.active, "answerInput", "Practice focuses the answer box");
  assert.ok(kana.live.includes("What sound is this?"), `The prompt is announced: ${kana.live}`);
  checks += 4;

  await typeText(kana.answer);
  kana = await kanaState();
  assert.equal(kana.asked, 1, "A typed correct answer is judged without pressing Enter");
  assert.ok(kana.live.startsWith("Correct."), `A correct answer is announced: ${kana.live}`);
  checks += 2;

  // A miss keeps the card and the focus in the answer box until the learner
  // types the right answer; nothing has to be clicked.
  await typeText("q");
  kana = await kanaState();
  const missedCard = kana.current;
  assert.equal(kana.cardState, "missed");
  assert.equal(kana.active, "answerInput", "After a miss, focus stays in the answer box");
  assert.ok(kana.live.startsWith("Incorrect."), `A wrong answer is announced with the correct one: ${kana.live}`);
  checks += 3;
  await typeText(kana.answer);
  kana = await kanaState();
  assert.notEqual(kana.current, missedCard, "Typing the right answer moves on");
  assert.equal(kana.active, "answerInput");
  checks += 2;

  await sendKey(window, "Escape");
  kana = await kanaState();
  assert.equal(kana.state, "practice", "Esc does not end a session; End session does");
  checks += 1;

  await window.webContents.executeJavaScript('document.querySelector("#kanaEndSession").focus()');
  await pressEnter();
  await wait(80);
  kana = await kanaState();
  assert.equal(kana.state, "summary");
  assert.equal(kana.focusMode, false, "The sidebar returns for the summary");
  assert.equal(kana.active, "kanaSummaryDone", "The summary focuses Done");
  assert.ok(kana.live.startsWith("Round complete."), `The result is announced: ${kana.live}`);
  checks += 4;
  await sendKey(window, "Escape");
  await wait(80);
  kana = await kanaState();
  assert.equal(kana.state, "setup", "Esc on the summary returns to Set up");
  assert.equal(kana.active, "kanaStart");
  checks += 2;

  const kanaNames = await window.webContents.executeJavaScript(`({
    tiles: [...document.querySelectorAll("#kanaTables .kana-cell")].every((cell) =>
      cell.getAttribute("aria-label") && ["true", "false"].includes(cell.getAttribute("aria-pressed")))
      && [...document.querySelectorAll("#kanaTables .kana-column-toggle")].every((pill) => pill.getAttribute("aria-label")
        && ["true", "false", "mixed"].includes(pill.getAttribute("aria-pressed"))),
    gear: document.querySelector("#kanaSettingsButton").getAttribute("aria-label"),
    live: document.querySelector("#kanaLive").getAttribute("aria-live"),
    input: document.querySelector("#answerInput").labels[0]?.textContent
  })`);
  assert.deepEqual(kanaNames, { tiles: true, gear: "Kana settings", live: "polite", input: "Type the romaji" });
  checks += 1;

  // This is the semantic tree Narrator consumes. Keep key roles and names intact.
  await window.webContents.executeJavaScript(`
    document.querySelector("#todayButton").focus();
    document.querySelector("#todayButton").click();
  `);
  await wait(40);
  const tree = await window.webContents.debugger.sendCommand("Accessibility.getFullAXTree");
  const roles = new Set(tree.nodes.map((node) => node.role?.value).filter(Boolean));
  for (const role of ["dialog", "grid", "row", "gridcell", "button"]) {
    assert.ok(roles.has(role), `Narrator tree is missing ${role}.`);
    checks += 1;
  }
  const unnamedInteractive = tree.nodes.filter((node) =>
    ["button", "tab", "combobox", "checkbox", "scrollbar"].includes(node.role?.value)
    && !node.name?.value
  );
  assert.deepEqual(unnamedInteractive, [], "Narrator tree contains unnamed controls.");
  checks += 1;
  const liveState = await window.webContents.executeJavaScript(`({
    timerIsLive: Boolean(document.querySelector("#ankiSessionTime").closest("[aria-live]")),
    kanaPromptIsLive: document.querySelector("#kanaPrompt").hasAttribute("aria-live"),
    vocabPromptIsLive: document.querySelector("#vocabFoundationPrompt").hasAttribute("aria-live"),
    atomicStatuses: [...document.querySelectorAll('[role="status"][aria-live]')]
      .every((node) => node.getAttribute("aria-atomic") === "true" || node.id === "ankiConnectionPill")
  })`);
  assert.deepEqual(liveState, {
    timerIsLive: false,
    kanaPromptIsLive: false,
    vocabPromptIsLive: false,
    atomicStatuses: true
  });
  checks += 4;

  // Sidebar fold: the toggle is a named, keyboard-reachable disclosure with a
  // visible focus ring, and the folded rail keeps every destination's plain
  // name for Narrator (the tooltip text is not added to it) while showing the
  // name as a tooltip on keyboard focus. Reduced motion is still emulated, so
  // tooltips appear without their delay.
  const flushFrames = () => window.webContents.executeJavaScript(
    "new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))"
  );
  window.webContents.focus();
  await window.webContents.executeJavaScript(`
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    showView("dashboard");
    setSidebarCollapsed(false);
    document.querySelector("#levelTrigger").focus();
  `);
  window.webContents.sendInputEvent({ type: "keyDown", keyCode: "Tab", modifiers: ["shift"] });
  window.webContents.sendInputEvent({ type: "keyUp", keyCode: "Tab", modifiers: ["shift"] });
  await wait(35);
  await flushFrames();
  const sidebarToggleState = () => window.webContents.executeJavaScript(`(() => {
    const toggle = document.querySelector("#sidebarToggle");
    const style = getComputedStyle(toggle);
    return {
      focused: document.activeElement === toggle,
      ring: toggle.matches(":focus-visible") && style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 1.5,
      expanded: toggle.getAttribute("aria-expanded"),
      collapsed: document.documentElement.dataset.sidebar === "collapsed"
    };
  })()`);
  let toggleState = await sidebarToggleState();
  assert.deepEqual(toggleState, { focused: true, ring: true, expanded: "true", collapsed: false }, `Shift+Tab from the level picker must reach the sidebar toggle with a focus ring ${JSON.stringify(toggleState)}`);
  await sendKey(window, "Space");
  await flushFrames();
  toggleState = await sidebarToggleState();
  assert.deepEqual(toggleState, { focused: true, ring: true, expanded: "false", collapsed: true }, `Space on the toggle must fold the sidebar and keep focus on it ${JSON.stringify(toggleState)}`);
  checks += 2;

  const railTree = await window.webContents.debugger.sendCommand("Accessibility.getFullAXTree");
  const railButtons = railTree.nodes
    .filter((node) => node.role?.value === "button" && !node.ignored)
    .map((node) => ({
      name: node.name?.value || "",
      expanded: node.properties?.find((property) => property.name === "expanded")?.value?.value
    }));
  const railToggle = railButtons.find((button) => button.name === "Show sidebar");
  assert.ok(railToggle && railToggle.expanded === false, `The folded toggle must read "Show sidebar", collapsed ${JSON.stringify(railButtons)}`);
  for (const name of ["Today", "Kana", "Vocab", "Kanji", "Grammar", "Profile", "Settings"]) {
    assert.ok(railButtons.some((button) => button.name === name), `Rail destination ${name} lost its exact name ${JSON.stringify(railButtons)}`);
  }
  // Anki is off for this learner, so Anki Stats is out of the rail entirely.
  assert.ok(!railButtons.some((button) => button.name === "Anki Stats"), "Anki Stats must leave the rail while Anki is off");
  // The level label is uppercase through CSS, and Chromium carries that into the name.
  assert.ok(railButtons.some((button) => button.name.toLowerCase() === "japanese level sjp-5 japanese"), `The folded level picker lost its name ${JSON.stringify(railButtons)}`);
  checks += 10;

  await sendKey(window, "Tab");
  await sendKey(window, "Tab");
  await flushFrames();
  const railTooltip = await window.webContents.executeJavaScript(`(() => {
    const item = document.activeElement;
    const tip = getComputedStyle(item, "::after");
    return { id: item.id, text: tip.content, visible: tip.visibility === "visible" && Number(tip.opacity) === 1 };
  })()`);
  assert.deepEqual(railTooltip, { id: "dashboardNav", text: '"Today" / ""', visible: true }, `Keyboard focus on a rail destination must show its name ${JSON.stringify(railTooltip)}`);
  checks += 1;

  // Ctrl+B is announced on the toggle and folds the sidebar back.
  window.webContents.sendInputEvent({ type: "keyDown", keyCode: "B", modifiers: ["control"] });
  window.webContents.sendInputEvent({ type: "keyUp", keyCode: "B", modifiers: ["control"] });
  await wait(35);
  const shortcutState = await window.webContents.executeJavaScript(`({
    collapsed: document.documentElement.dataset.sidebar === "collapsed",
    shortcut: document.querySelector("#sidebarToggle").getAttribute("aria-keyshortcuts"),
    focusKept: document.activeElement?.id
  })`);
  assert.deepEqual(shortcutState, { collapsed: false, shortcut: "Control+B", focusKept: "dashboardNav" });
  checks += 3;

  process.stdout.write(`Accessibility audit passed (${checks} keyboard, focus, motion, and Narrator-tree checks)\n`);
  window.destroy();
}

app.whenReady().then(run).then(() => app.exit(0)).catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});

// A hang guard, not a speed target. The run takes about two minutes in a
// hidden window, where each animation frame takes about a second.
setTimeout(() => app.exit(2), 180000).unref();
