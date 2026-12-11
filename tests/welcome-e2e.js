"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
// This test checks the terms lock itself, so its profile starts without them.
useIsolatedProfile(app, "welcome", { acceptTerms: false });

async function run() {
  const win = new BrowserWindow({
    show: false, width: 1180, height: 790,
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  win.webContents.on("console-message", (event) => { if (event.level === "error") console.error("renderer:", event.message); });
  const open = () => win.loadFile(path.resolve(__dirname, "../src/index.html"));
  // Reports which check failed, rather than Electron's generic script error.
  const evaluate = async (source) => {
    const result = await win.webContents.executeJavaScript(`Promise.resolve().then(() => ${source})
      .then((value) => ({ value }), (error) => ({ error: String(error?.message || error) }))`);
    if (result.error) throw new Error(result.error);
    return result.value;
  };
  await open();
  // Real Escape presses, before any click: Chromium lets a page refuse a
  // dialog's cancel only once per user activation, so the key itself has to
  // be stopped or Welcome closes and leaves the app locked (found in 0.2.3's
  // release check). Three presses, nothing else in between.
  await evaluate(`new Promise((resolve) => {
    const wait = () => elements.routineSetupDialog.open ? resolve() : requestAnimationFrame(wait);
    wait();
  })`);
  win.webContents.focus();
  for (let press = 0; press < 3; press += 1) {
    win.webContents.sendInputEvent({ type: "keyDown", keyCode: "Escape" });
    win.webContents.sendInputEvent({ type: "keyUp", keyCode: "Escape" });
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  assert.equal(await evaluate(`elements.routineSetupDialog.open && !elements.welcomeIntro.hidden
    && document.querySelector(".desktop-shell").inert`), true, "Escape pressed first, three times, leaves Welcome open on its first step");
  await evaluate(`(async () => {
    const check = (condition, label) => { if (!condition) throw new Error(label); };
    const nextFrame = () => new Promise(requestAnimationFrame);
    const shell = document.querySelector(".desktop-shell");
    // The step bar: which step is current, out of how many.
    const count = () => {
      const steps = [...elements.welcomeProgress.querySelectorAll("li:not([hidden])")];
      const current = steps.findIndex((step) => step.getAttribute("aria-current") === "step");
      return "Step " + (current + 1) + " of " + steps.length;
    };
    const sameSize = (nodes) => new Set(nodes.map((node) => {
      const box = node.getBoundingClientRect();
      return Math.round(box.width) + "x" + Math.round(box.height);
    })).size === 1;
    const dialogBox = () => {
      const box = elements.routineSetupDialog.getBoundingClientRect();
      return Math.round(box.width) + "x" + Math.round(box.height);
    };
    if (!elements.routineSetupDialog.open) await nextFrame();
    check(elements.routineSetupDialog.open && !elements.welcomeIntro.hidden
      && elements.welcomeIntroTitle.textContent === "Welcome to Skoura Alpha v0.3", "Fresh launch opens Welcome on Skoura Alpha v0.3");
    check(count() === "Step 1 of 4", "Welcome counts four steps");
    const features = [...elements.welcomeIntro.querySelectorAll(".welcome-feature")];
    check(features.length === 10 && sameSize(features)
      && features.map((card) => card.querySelector("strong").textContent).join() === "Today,Notes,Anki Stats,Kana,Grammar,Vocab,Kanji,Reading,Exam,Profile",
      "Welcome lists every section on ten cards of one size, in the sidebar's order");
    check(features.every((card) => !card.dataset.colour && getComputedStyle(card).backgroundColor === getComputedStyle(elements.routineSetupDialog).backgroundColor),
      "The cards are plain, with no colour tints");
    check(elements.welcomeIntro.querySelector(".welcome-notice").textContent.includes("report it to the Skoura team on GitHub")
      && elements.welcomeReportBug.textContent === "Report on GitHub", "Welcome warns about alpha mistakes and asks for bug reports on GitHub");
    const opened = [];
    const realDesktop = window.desktop;
    window.desktop = { ...(realDesktop || {}), openExternal: async (url) => { opened.push(url); return { ok: true }; } };
    elements.welcomeReportBug.click();
    window.desktop = realDesktop;
    check(opened[0] === "https://github.com/marclourens19/skoura/issues", "Report on GitHub opens the Skoura issues page");
    check(getComputedStyle(shell).visibility === "hidden" && !document.documentElement.classList.contains("welcome-pending"),
      "Only the Welcome card shows: the app behind it is hidden");
    const firstSize = dialogBox();
    check(accountability.tasks.length === 0 && !accountability.onboarded, "Welcome does not add tasks");
    check(shell.inert, "The rest of Skoura cannot be used before the terms are agreed");
    elements.routineSetupDialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    check(elements.routineSetupDialog.open && !elements.welcomeIntro.hidden, "Escape cannot close Welcome before the terms are agreed");

    elements.welcomeIntroNext.click();
    await nextFrame();
    check(!elements.welcomeTerms.hidden && document.activeElement === elements.welcomeTermsTitle && count() === "Step 2 of 4",
      "Next opens the terms step");
    check(dialogBox() === firstSize, "The Welcome card keeps its size between steps");
    check(elements.welcomeAgreeContinue.disabled && !elements.welcomeAgree.checked, "Agree and continue waits for the box to be ticked");
    elements.welcomeAgreeContinue.click();
    check(!elements.welcomeTerms.hidden && loadJson(TERMS_KEY, null) === null && shell.inert, "Nothing is agreed without ticking the box");
    elements.routineSetupDialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    check(!elements.welcomeIntro.hidden && elements.routineSetupDialog.open, "Escape on the terms goes back one step");
    elements.welcomeIntroNext.click();
    elements.welcomeOpenTerms.click();
    await nextFrame();
    check(elements.legalDialog.open && elements.legalDialogTitle.textContent === "Skoura terms of use", "The terms of use open from Welcome");
    elements.legalDialog.close();
    elements.welcomeOpenPrivacy.click();
    await nextFrame();
    check(elements.legalDialog.open && elements.legalDialogTitle.textContent === "How Skoura handles your data", "The privacy policy opens from Welcome");
    elements.legalDialog.close();
    elements.welcomeAgree.click();
    check(!elements.welcomeAgreeContinue.disabled, "Ticking the box allows Agree and continue");
    elements.welcomeAgreeContinue.click();
    await nextFrame();
    check(loadJson(TERMS_KEY, null)?.version === "alpha-0.4" && !shell.inert, "Agreeing saves the terms version and unlocks Skoura");
    check(!elements.welcomeGuide.hidden && count() === "Step 3 of 4" && dialogBox() === firstSize
      && elements.welcomeGuide.querySelectorAll(".welcome-guide li").length === 5, "The guide follows the terms");
    check(elements.welcomeGuide.textContent.includes("Pick a level and Skoura fills Today with a daily plan, or add your own tasks"),
      "The guide says Skoura gives daily tasks for the chosen level, or you make your own");
    elements.welcomeGuideNext.click();
    await nextFrame();
    check(!elements.routineSetupIntro.hidden && count() === "Step 4 of 4" && dialogBox() === firstSize
      && elements.routineSetupIntroTitle.textContent === "Choose your level", "The level and routine step comes last");
    const picker = elements.routineSetupLevels;
    const options = [...picker.querySelectorAll(".routine-option")];
    const inputs = options.map((option) => option.querySelector("input"));
    check(elements.routineSetupChoices.hidden, "Welcome opens on the Level step");
    check(inputs.map((input) => input.value).join(",") === "N5,N4,N3,N2,N1", "Welcome lists all five levels, SJP-5 to SJP-1");
    check(inputs[0].checked && !inputs[0].disabled && options[0].querySelector("strong").textContent === "SJP-5" && options[0].querySelector("small").textContent === "Beginner",
      "SJP-5 Beginner is selected");
    check(options.slice(1).every((option) => option.querySelector("input").disabled && option.querySelector("small").textContent === "Coming soon"),
      "Each future level is disabled and marked Coming soon");
    inputs[1].click();
    check(inputs[0].checked && !inputs[1].checked, "Clicking an unreleased level keeps N5 selected");
    renderRoutineSettings();
    const settingsOptions = [...elements.routineSettingsChooser.querySelectorAll(".routine-level-options .routine-option")];
    check(options.every((option, index) => {
      const welcomeStyle = getComputedStyle(option);
      const settingsStyle = getComputedStyle(settingsOptions[index]);
      return ["borderTopStyle", "borderTopLeftRadius", "paddingTop"].every(
        (property) => welcomeStyle[property] === settingsStyle[property]
      );
    }), "Welcome levels have the Settings shape");
    check(getComputedStyle(options[0]).backgroundColor === getComputedStyle(settingsOptions[0]).backgroundColor,
      "The selected level is the app's light blue");
    const startButtons = [elements.routineSetupAccept, elements.routineSetupDecline].map((button) => Math.round(button.getBoundingClientRect().width));
    check(startButtons[0] === startButtons[1], "Both ways to start have buttons of one width");
    check(options.every((option) => Math.abs(option.offsetTop - options[0].offsetTop) <= 1), "All five levels share a row on desktop");
    check(Math.abs(elements.routineSetupDialog.getBoundingClientRect().width - 880) <= 1, "Welcome has its desktop width");
    const levelRow = picker.getBoundingClientRect();
    const optionsRow = document.querySelector(".routine-welcome-options").getBoundingClientRect();
    const frame = elements.routineSetupDialog.getBoundingClientRect();
    check(levelRow.bottom <= optionsRow.top && optionsRow.bottom <= frame.bottom, "The level selector and both choices fit without overlapping");
    check(elements.routineSetupDecline.textContent === "Set up my own routine"
      && elements.routineSetupAccept.textContent === "Create an SJP-5 routine", "Both routine choices appear directly below the level selector");
    elements.routineSetupAccept.click();
    await new Promise(requestAnimationFrame);
    check(!elements.routineSetupChoices.hidden && document.activeElement === elements.routineSetupChoicesTitle,
      "The N5 action opens the routine picker directly");
    elements.routineSetupBack.click();
    await new Promise(requestAnimationFrame);
    check(!elements.routineSetupIntro.hidden && document.activeElement === elements.routineSetupAccept, "Back returns to the welcome choices");
    elements.routineSetupDecline.click();
    await new Promise(requestAnimationFrame);
    check(!elements.routineSetupDialog.open && !elements.dashboardView.hidden, "Setting it up myself opens Today");
    check(document.activeElement === elements.addTask, "Add task receives focus on Today");
    check(loadJson(ACCOUNTABILITY_KEY, {}).onboarded === true && accountability.tasks.length === 0 && !accountability.routine,
      "Manual setup completes Welcome without adding a routine");
  })()`);

  await open();
  assert.ok(await evaluate("!elements.routineSetupDialog.open && accountability.onboarded && !document.querySelector('.desktop-shell').inert"),
    "Welcome stays dismissed after relaunch");
  // Someone set up before the terms existed agrees to them on the next launch.
  await evaluate("localStorage.removeItem(TERMS_KEY)");
  await open();
  await evaluate(`(async () => {
    const check = (condition, label) => { if (!condition) throw new Error(label); };
    if (!elements.routineSetupDialog.open) await new Promise(requestAnimationFrame);
    check(elements.routineSetupDialog.open && !elements.welcomeIntro.hidden && document.querySelector(".desktop-shell").inert,
      "A set-up learner without the terms is asked to agree first");
    const steps = [...elements.welcomeProgress.querySelectorAll("li:not([hidden])")].map((step) => step.dataset.progress).join(",");
    check(steps === "intro,terms", "They only see the welcome and the terms");
    elements.welcomeIntroNext.click();
    elements.welcomeAgree.click();
    elements.welcomeAgreeContinue.click();
    check(!elements.routineSetupDialog.open && !document.querySelector(".desktop-shell").inert && accountability.onboarded,
      "Agreeing closes Welcome and keeps their setup");
  })()`);
  win.setSize(780, 620);
  win.webContents.setZoomFactor(1.30);
  await evaluate(`(async () => {
    const check = (condition, label) => { if (!condition) throw new Error(label); };
    const body = elements.routineSetupChoices.parentElement;
    async function checkCompactLayout(button) {
      await new Promise(requestAnimationFrame);
      const dialog = elements.routineSetupDialog.getBoundingClientRect();
      check(dialog.top >= 0 && dialog.bottom <= innerHeight + 1 && body.scrollWidth <= body.clientWidth + 1,
        "The welcome fits at compact size with larger text");
      button.scrollIntoView({ block: "nearest" });
      const action = button.getBoundingClientRect();
      check(action.top >= dialog.top && action.bottom <= dialog.bottom + 1, button.textContent + " is reachable at compact size");
    }
    accountability.onboarded = false;
    // As a fresh learner: Anki not decided yet, so "I use Anki" starts unticked.
    ankiInUse = null;
    offerRoutineSetup();
    await checkCompactLayout(elements.routineSetupDecline);
    await checkCompactLayout(elements.routineSetupAccept);
    elements.routineSetupAccept.click();
    await checkCompactLayout(elements.routineSetupConfirm);
    check(!elements.routineSetupChooser.querySelector('input[name="routineSetupLevel"]') && !document.getElementById("routineSetupUsesAnki").checked,
      "N5 is already selected and Anki is optional");
    document.querySelector('input[name="routineSetupTier"][value="intensive"]').click();
    document.getElementById("routineSetupKnowsKana").click();
    document.getElementById("routineSetupUsesAnki").click();
    check(elements.routineSetupPreview.textContent.includes("Grammar2 lessons") && elements.routineSetupPreview.textContent.includes("Anki20 new words"),
      "The Today preview updates from the chosen tier and options");
    elements.routineSetupDialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    check(!elements.routineSetupIntro.hidden && !accountability.routine, "Escape returns to the welcome choices and keeps the draft unsaved");
    elements.routineSetupAccept.click();
    check(document.querySelector('input[name="routineSetupTier"]:checked').value === "intensive", "Returning to the routine keeps its draft");

    const realSave = saveJson;
    saveJson = (key, value) => key === ACCOUNTABILITY_KEY ? false : realSave(key, value);
    elements.routineSetupConfirm.click();
    await Promise.resolve();
    saveJson = realSave;
    check(!accountability.onboarded && !accountability.routine && accountability.tasks.length === 0
      && elements.routineSetupStatus.textContent.includes("couldn’t save"), "A failed save adds no tasks and can be retried");
    elements.routineSetupConfirm.click();
    elements.routineSetupConfirm.click();
    await new Promise(requestAnimationFrame);
    const saved = loadJson(ACCOUNTABILITY_KEY, {});
    const expected = routinePresets.previewRoutine(saved.routine).length;
    check(saved.onboarded && saved.routine.level === "N5" && saved.routine.tier === "intensive" && saved.routine.usesAnki && saved.tasks.length === expected,
      "A retry saves the welcome and one copy of the chosen routine together");
    const ankiTask = accountability.tasks.find((task) => task.type === "anki");
    check(ankiTask.cardGoal === 20 && ankiTask.ankiMode === "new-words" && ankiTask.durationMinutes === null, "Today has a real new-word goal");
    openTaskEditor(ankiTask);
    check(elements.taskAnkiMode.value === "new-words" && elements.taskCardGoalUnit.textContent === "new words",
      "The task editor preserves the new-word goal");
    check(!elements.routineSetupDialog.open && !elements.dashboardView.hidden, "Saving the plan opens Today");
  })()`);
  await open();
  assert.ok(await evaluate("!elements.routineSetupDialog.open && accountability.routine?.tier === 'intensive'"), "The saved routine survives relaunch");

  // Welcome never shows a scroll bar: every step fits, from Skoura's smallest
  // window to a large screen.
  win.webContents.setZoomFactor(1);
  for (const [width, height] of [[1000, 610], [1366, 768], [1920, 1080]]) {
    await evaluate("localStorage.clear()");
    win.setContentSize(width, height);
    await open();
    await evaluate(`(async () => {
      const check = (condition, label) => { if (!condition) throw new Error(label); };
      const frame = () => new Promise(requestAnimationFrame);
      if (!elements.routineSetupDialog.open) await frame();
      const body = elements.routineSetupDialog.querySelector(".routine-setup-body");
      const fits = async (step) => {
        await frame();
        check(getComputedStyle(body).scrollbarWidth === "none", "${width}x${height} " + step + ": Welcome has no scroll bar");
        check(body.scrollHeight <= body.clientHeight + 1 && body.scrollWidth <= body.clientWidth + 1,
          "${width}x${height} " + step + ": Welcome scrolls by " + (body.scrollHeight - body.clientHeight) + "px");
      };
      await fits("welcome");
      elements.welcomeIntroNext.click(); await fits("terms");
      elements.welcomeAgree.click(); elements.welcomeAgreeContinue.click(); await fits("guide");
      elements.welcomeGuideNext.click(); await fits("level");
      elements.routineSetupAccept.click(); await fits("routine");
      document.querySelector('input[name="routineSetupTier"][value="intensive"]').click();
      document.getElementById("routineSetupKnowsKana").click();
      document.getElementById("routineSetupUsesAnki").click();
      await fits("intensive routine");
    })()`);
  }
  console.log("Welcome setup review passed.");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 45000).unref();
