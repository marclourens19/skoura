// Daily routine controller: the first-run prompt and the Daily routine section
// of the Settings page. A routine is a small preset set of ordinary daily tasks (see
// src/shared/routine-presets.js), and changing or turning it off only touches
// those tasks. Loaded after today-controller.js, whose task list it updates.

function routineElement(tag, className = "", text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null) node.textContent = text;
  return node;
}

function probeRoutineAnki() {
  if (!window.desktop?.ankiConnectProbe) return Promise.resolve(false);
  return window.desktop.ankiConnectProbe()
    .then((reply) => reply?.available === true)
    .catch(() => false);
}

function buildRoutineLevelPicker(name) {
  const field = routineElement("fieldset", "routine-field");
  field.append(routineElement("legend", "routine-field-label", "Level"));
  const levelOptions = routineElement("div", "routine-level-options");
  const inputs = routinePresets.LEVELS.map((level) => {
    const available = routinePresets.levelAvailable(level.id);
    const option = routineElement("label", "routine-option");
    const input = routineElement("input");
    input.type = "radio";
    input.name = name;
    input.value = level.id;
    input.disabled = !available;
    option.append(
      input,
      routineElement("strong", "", level.label),
      routineElement("small", "", available ? level.description : "Coming soon")
    );
    levelOptions.append(option);
    return input;
  });
  field.append(levelOptions);
  return {
    field,
    read: () => inputs.find((input) => input.checked)?.value,
    write(level) {
      inputs.forEach((input) => { input.checked = input.value === level; });
    }
  };
}

// First launch supplies the level picker from its first step. Settings keeps
// the same picker alongside the other routine options.
// Settings passes ankiFromSetting: there the Anki answer is the "Use Anki with
// Skoura" switch in Connections, so the chooser leaves out its own Anki box.
function buildRoutineChooser(container, idPrefix, { levelPicker = null, onChange = null, ankiFromSetting = false } = {}) {
  const levels = levelPicker ?? buildRoutineLevelPicker(`${idPrefix}Level`);
  const aboutField = routineElement("fieldset", "routine-field routine-about");
  aboutField.append(routineElement("legend", "routine-field-label", "About you"));
  const makeCheck = (key, title, detail) => {
    const option = routineElement("label", "routine-check is-switch");
    const input = routineElement("input");
    input.type = "checkbox";
    input.id = `${idPrefix}${key}`;
    const titleNode = routineElement("strong", "", title);
    titleNode.id = `${input.id}Label`;
    const detailNode = routineElement("small", "", detail);
    detailNode.id = `${input.id}Detail`;
    input.setAttribute("aria-labelledby", titleNode.id);
    input.setAttribute("aria-describedby", detailNode.id);
    const copy = routineElement("span");
    copy.append(titleNode, detailNode);
    input.className = "startup-toggle";
    input.setAttribute("role", "switch");
    option.append(copy, input);
    aboutField.append(option);
    return input;
  };
  const knowsKana = makeCheck("KnowsKana", "I already know hiragana and katakana", "Kana drills are left out of your routine.");
  const usesAnki = makeCheck("UsesAnki", "I use Anki", "Adds a daily goal for new words in Anki.");
  if (ankiFromSetting) usesAnki.closest("label").hidden = true;

  const tierField = routineElement("fieldset", "routine-field");
  tierField.append(routineElement("legend", "routine-field-label", "Daily time"));
  const tierOptions = routineElement("div", "routine-tier-options");
  const previews = new Map();
  const tierInputs = routinePresets.TIERS.map((tier) => {
    const option = routineElement("label", "routine-option");
    const input = routineElement("input");
    input.type = "radio";
    input.name = `${idPrefix}Tier`;
    input.value = tier.id;
    const idBase = `${idPrefix}Tier${tier.label}`;
    const title = routineElement("small", "", tier.label);
    title.id = `${idBase}Label`;
    const time = routineElement("span", "routine-tier-time");
    time.append(routineElement("strong", "", String(tier.minutes)), " min a day");
    time.id = `${idBase}Time`;
    const spoken = routineElement("span", "sr-only");
    spoken.id = `${idBase}Preview`;
    input.setAttribute("aria-labelledby", `${title.id} ${time.id}`);
    input.setAttribute("aria-describedby", spoken.id);
    option.append(input, title, time, spoken);
    tierOptions.append(option);
    previews.set(tier.id, spoken);
    return input;
  });
  tierField.append(tierOptions);

  const read = () => ({
    level: levels.read(),
    tier: tierInputs.find((input) => input.checked)?.value || null,
    knowsKana: knowsKana.checked,
    usesAnki: ankiFromSetting ? ankiEnabled() : usesAnki.checked
  });

  function refreshPreview() {
    const draft = read();
    routinePresets.TIERS.forEach((tier) => {
      const lines = routinePresets.previewRoutine({ ...draft, tier: tier.id });
      const spoken = previews.get(tier.id);
      spoken.textContent = lines.length
        ? `Adds: ${lines.map((line) => `${line.label} ${line.amount}`).join("; ")}.`
        : "";
    });
    onChange?.(draft);
  }

  // Set once the learner changes the Anki box, so a slow AnkiConnect check
  // never overrides their own answer.
  let ankiTouched = false;
  usesAnki.addEventListener("change", () => { ankiTouched = true; });
  levels.field.addEventListener("change", refreshPreview);
  [...tierInputs, knowsKana, usesAnki].forEach((input) => {
    input.addEventListener("change", refreshPreview);
  });
  container.replaceChildren(...(levelPicker ? [tierField, aboutField] : [levels.field, aboutField, tierField]));

  return {
    read,
    write(choice) {
      const source = routinePresets.normaliseChoice(choice) || routinePresets.DEFAULT_CHOICE;
      levels.write(source.level);
      tierInputs.forEach((input) => { input.checked = input.value === source.tier; });
      knowsKana.checked = source.knowsKana;
      usesAnki.checked = source.usesAnki;
      ankiTouched = false;
      refreshPreview();
    },
    // Pre-ticks "I use Anki" when AnkiConnect answers, unless already decided.
    noteAnkiAvailable(available) {
      if (!available || ankiTouched || usesAnki.checked) return;
      usesAnki.checked = true;
      refreshPreview();
    }
  };
}

// --- Applying a routine -----------------------------------------------------

let resolveRoutineConfirm = null;

function settleRoutineConfirm(accepted) {
  const resolve = resolveRoutineConfirm;
  resolveRoutineConfirm = null;
  if (elements.routineConfirmDialog.open) elements.routineConfirmDialog.close();
  resolve?.(accepted);
}

function confirmRoutineChange(change, keepsRoutine) {
  const done = change.completedToday;
  // One finished task per line (the sheet text keeps line breaks); the
  // subtitle already says their completions stay in the history.
  const titles = done.map((task) => `• ${task.title}`).join("\n");
  const action = keepsRoutine ? "Changing the routine" : "Turning off the routine";
  elements.routineConfirmTitle.textContent = keepsRoutine ? "Change today’s routine tasks?" : "Turn off the routine?";
  elements.routineConfirmDescription.textContent = done.length === 1
    ? `You've already finished this routine task today. ${action} takes it off today’s list:\n${titles}`
    : `You've already finished ${done.length} routine tasks today. ${action} takes them off today’s list:\n${titles}`;
  elements.routineConfirmAccept.textContent = keepsRoutine ? "Change routine" : "Turn off routine";
  elements.routineConfirmDialog.showModal();
  return new Promise((resolve) => { resolveRoutineConfirm = resolve; });
}

// Moves Today to `choice`, or turns the routine off when it is null. Asks
// first when that would take routine tasks already done today off today's
// list. Returns the applied change, or null when the learner kept things as
// they were.
async function applyRoutine(choice, { onboarding = false, askFirst = true } = {}) {
  ensureTaskOrder();
  const today = localDateKey();
  const routine = routinePresets.normaliseChoice(choice);
  const firstOrder = accountability.tasks.reduce((max, task) => Math.max(max, Number(task.order) || 0), -1) + 1;
  const change = routinePresets.planRoutineChange(
    accountability,
    routine ? routinePresets.buildRoutineTasks(routine, today, firstOrder) : [],
    today
  );
  if (askFirst && change.completedToday.length && !(await confirmRoutineChange(change, Boolean(routine)))) return null;
  if (onboarding) {
    // Store the tasks and the completed welcome together. A failed save
    // leaves the learner on the same screen with their choices intact.
    const draft = { ...accountability, tasks: accountability.tasks.map((task) => ({ ...task })) };
    const store = window.AccountabilityStore.createAccountabilityStore(draft);
    store.applyRoutineChange(routine, change, today);
    if (!saveRoutineWelcome(draft)) return null;
    change.leavingToday.forEach((task) => stopSessionsForTask(task.id));
  } else {
    change.leavingToday.forEach((task) => stopSessionsForTask(task.id));
    accountabilityStore.applyRoutineChange(routine, change, today);
    saveAccountability();
  }
  renderDashboard();
  return change;
}

elements.routineConfirmCancel.addEventListener("click", () => settleRoutineConfirm(false));
elements.routineConfirmAccept.addEventListener("click", () => settleRoutineConfirm(true));
elements.routineConfirmDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  settleRoutineConfirm(false);
});
elements.routineConfirmDialog.addEventListener("close", () => settleRoutineConfirm(false));

// --- First launch: Welcome ----------------------------------------------------
// Four steps: what Skoura Alpha is, the terms of use and privacy policy, a
// short guide, then the level and how to fill Today. Until the learner agrees
// to the terms, the rest of Skoura is inert and Welcome cannot be dismissed.
// Someone who set Skoura up before the terms existed (or before a new version
// of them) sees only the first two steps.

// Change this whenever docs/TERMS.md or docs/PRIVACY.md changes in a way the
// learner has to agree to again.
const TERMS_VERSION = "alpha-0.4";

let routineSetupChooser = null;
let routineSetupSaving = false;
let welcomeTermsOnly = false;

function termsAccepted() {
  return loadJson(TERMS_KEY, null)?.version === TERMS_VERSION;
}

// Everything behind Welcome stays out of reach (clicks, keys and focus) until
// the terms are agreed. Welcome and the documents it opens sit outside it.
function lockAppUntilTermsAccepted() {
  const shell = document.querySelector(".desktop-shell");
  if (shell) shell.inert = !termsAccepted();
}

const WELCOME_STEPS = () => [
  { id: "intro", panel: elements.welcomeIntro, heading: elements.welcomeIntroTitle },
  { id: "terms", panel: elements.welcomeTerms, heading: elements.welcomeTermsTitle },
  { id: "guide", panel: elements.welcomeGuide, heading: elements.welcomeGuideTitle },
  { id: "level", panel: elements.routineSetupIntro, heading: elements.routineSetupIntroTitle },
  { id: "choices", panel: elements.routineSetupChoices, heading: elements.routineSetupChoicesTitle }
];

function currentWelcomeStep() {
  return WELCOME_STEPS().find((step) => !step.panel.hidden)?.id || "intro";
}

function showWelcomeStep(id, focusTarget = null) {
  const steps = WELCOME_STEPS();
  const target = steps.find((step) => step.id === id) || steps[0];
  steps.forEach((step) => { step.panel.hidden = step !== target; });
  // The step bar: the routine choices belong to the level step. Someone set
  // up before the terms existed only has the first two steps.
  const counted = welcomeTermsOnly ? ["intro", "terms"] : ["intro", "terms", "guide", "level"];
  const current = counted.indexOf(target.id === "choices" ? "level" : target.id);
  elements.welcomeProgress.querySelectorAll("[data-progress]").forEach((item) => {
    const index = counted.indexOf(item.dataset.progress);
    item.hidden = index < 0;
    item.classList.toggle("is-done", index >= 0 && index < current);
    item.classList.toggle("is-current", index === current);
    if (index === current) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  elements.welcomeProgress.dataset.count = String(counted.length);
  elements.welcomeProgress.setAttribute("aria-label", `Welcome, step ${current + 1} of ${counted.length}`);
  elements.routineSetupDialog.setAttribute("aria-labelledby", target.heading.id);
  elements.routineSetupStatus.textContent = "";
  target.panel.parentElement.scrollTop = 0;
  requestAnimationFrame(() => {
    if (elements.routineSetupDialog.open && !target.panel.hidden) (focusTarget || target.heading).focus({ preventScroll: true });
  });
}

// Kept for the routine steps: false shows the level step, true the choices.
function showRoutineSetupScreen(choosingRoutine, returnFocus = false) {
  showWelcomeStep(choosingRoutine ? "choices" : "level", returnFocus ? elements.routineSetupAccept : null);
}

function prepareRoutineChooser() {
  if (routineSetupChooser) return;
  const levels = buildRoutineLevelPicker("routineSetupLevel");
  elements.routineSetupLevels.append(levels.field);
  routineSetupChooser = buildRoutineChooser(elements.routineSetupChooser, "routineSetup", {
    levelPicker: levels,
    onChange: (choice) => {
      const level = routinePresets.LEVELS.find(({ id }) => id === choice.level);
      elements.routineSetupAccept.textContent = `Create an ${level.label} routine`;
      elements.routineSetupLevelName.textContent = `${level.label} · ${level.description}`;
      renderRoutinePreview(choice, elements.routineSetupPreview, elements.routineSetupTotal);
    }
  });
}

// Opens Welcome on a fresh install, for anyone who was part way through the
// retired 30-day challenge (see RoutinePresets.upgradeAccountability), and for
// anyone who has not agreed to the current terms. Returns true when it opened.
function offerRoutineSetup() {
  const needsTerms = !termsAccepted();
  const needsSetup = accountability.onboarded === false;
  lockAppUntilTermsAccepted();
  if (elements.routineSetupDialog.open) return false;
  if ((!needsTerms && !needsSetup) || typeof elements.routineSetupDialog.showModal !== "function") {
    showWelcomePage(false);
    return false;
  }
  welcomeTermsOnly = needsTerms && !needsSetup;
  elements.routineSetupRetiredNote.hidden = accountability.challengeRetired !== true;
  elements.welcomeAgree.checked = false;
  elements.welcomeAgreeContinue.disabled = true;
  elements.welcomeTermsBack.hidden = false;
  prepareRoutineChooser();
  routineSetupChooser.write({ ...routinePresets.DEFAULT_CHOICE, usesAnki: ankiInUse === true });
  if (ankiInUse === null) probeRoutineAnki().then((available) => routineSetupChooser.noteAnkiAvailable(available));
  // Someone who agreed but closed Skoura before choosing picks up at the level.
  showWelcomeStep(needsTerms ? "intro" : "level");
  elements.routineSetupDialog.showModal();
  showWelcomePage(false);
  return true;
}

// While Welcome is open, only its card shows, on a plain page in the
// learner's light or dark theme: the open dialog hides the app behind it
// (today.css). This class does the same in the moment before Welcome first
// opens, and is removed as soon as it has opened or isn't needed.
function showWelcomePage(pending) {
  document.documentElement.classList.toggle("welcome-pending", Boolean(pending));
}

// Skoura's GitHub issues: Welcome's "Report on GitHub" and Settings' Report a problem.
const SKOURA_ISSUES_URL = "https://github.com/marclourens19/skoura/issues";

function acceptTerms() {
  if (!elements.welcomeAgree.checked) return;
  const saved = saveJson(TERMS_KEY, { version: TERMS_VERSION, acceptedAt: new Date().toISOString() });
  if (!saved) {
    elements.routineSetupStatus.textContent = "Skoura couldn’t save your agreement. Try again.";
    return;
  }
  lockAppUntilTermsAccepted();
  if (welcomeTermsOnly) {
    returnDialogFocusTo(elements.routineSetupDialog, null);
    elements.routineSetupDialog.close();
    return;
  }
  showWelcomeStep("guide");
}

function saveRoutineWelcome(draft) {
  window.AccountabilityStore.createAccountabilityStore(draft).markOnboarded();
  if (!saveJson(ACCOUNTABILITY_KEY, draft)) {
    elements.routineSetupStatus.textContent = "Skoura couldn’t save your setup. Try again.";
    elements.routineSetupStatus.scrollIntoView({ block: "nearest" });
    return false;
  }
  accountabilityStore.applyWelcome(draft);
  return true;
}

async function finishRoutineSetup() {
  returnDialogFocusTo(elements.routineSetupDialog, elements.addTask);
  elements.routineSetupDialog.close();
  await showView("dashboard");
  elements.addTask.focus({ preventScroll: true });
}

function skipRoutineSetup() {
  if (!termsAccepted()) return;
  if (!saveRoutineWelcome({ ...accountability })) return;
  // Building their own Today keeps Anki on (Anki Stats and Anki tasks), so
  // it is there if they use it. Only an earlier "off" from Settings stands.
  if (ankiInUse !== false) decideAnkiInUse(true);
  void finishRoutineSetup();
}

function returnToRoutineSetupWelcome() {
  showRoutineSetupScreen(false, true);
}

elements.welcomeIntroNext.addEventListener("click", () => showWelcomeStep("terms"));
elements.welcomeTermsBack.addEventListener("click", () => showWelcomeStep("intro", elements.welcomeIntroNext));
elements.welcomeOpenTerms.addEventListener("click", () => openLegalDocument("terms"));
elements.welcomeOpenPrivacy.addEventListener("click", () => openLegalDocument("privacy"));
elements.welcomeAgree.addEventListener("change", () => {
  elements.welcomeAgreeContinue.disabled = !elements.welcomeAgree.checked;
});
elements.welcomeAgreeContinue.addEventListener("click", acceptTerms);
elements.welcomeReportBug.addEventListener("click", () => {
  void window.desktop?.openExternal?.(SKOURA_ISSUES_URL);
});
elements.welcomeQuit.addEventListener("click", async () => {
  elements.welcomeQuit.disabled = true;
  try {
    await window.desktop?.quitApp?.();
  } finally {
    elements.welcomeQuit.disabled = false;
  }
});
elements.welcomeGuideBack.addEventListener("click", () => showWelcomeStep("terms", elements.welcomeAgreeContinue));
elements.welcomeGuideNext.addEventListener("click", () => showWelcomeStep("level"));
elements.welcomeLevelBack.addEventListener("click", () => showWelcomeStep("guide", elements.welcomeGuideNext));
elements.routineSetupAccept.addEventListener("click", () => showRoutineSetupScreen(true));
elements.routineSetupDecline.addEventListener("click", skipRoutineSetup);
elements.routineSetupBack.addEventListener("click", returnToRoutineSetupWelcome);
elements.routineSetupConfirm.addEventListener("click", async () => {
  if (routineSetupSaving) return;
  routineSetupSaving = true;
  elements.routineSetupConfirm.disabled = true;
  elements.routineSetupBack.disabled = true;
  elements.routineSetupStatus.textContent = "";
  try {
    const choice = routineSetupChooser.read();
    if (await applyRoutine(choice, { onboarding: true })) {
      decideAnkiInUse(choice.usesAnki);
      await finishRoutineSetup();
    }
  } catch {
    elements.routineSetupStatus.textContent = "Skoura couldn’t set up your routine. Try again.";
  } finally {
    routineSetupSaving = false;
    elements.routineSetupConfirm.disabled = false;
    elements.routineSetupBack.disabled = false;
  }
});
// Escape goes back one step. It never closes Welcome: the terms have to be
// agreed to, and the last step offers its own way to skip the routine.
function welcomeStepBack() {
  if (routineSetupSaving) return;
  const step = currentWelcomeStep();
  if (step === "choices") returnToRoutineSetupWelcome();
  else if (step === "level") showWelcomeStep("guide", elements.welcomeGuideNext);
  else if (step === "guide") showWelcomeStep("terms", elements.welcomeAgreeContinue);
  else if (step === "terms") showWelcomeStep("intro", elements.welcomeIntroNext);
}
// The key itself is stopped here, before it becomes a close request.
// Chromium lets a page refuse a dialog's "cancel" only once per click or key
// press, so Escape pressed first (or twice in a row) would otherwise close
// Welcome and leave the app locked behind it.
elements.routineSetupDialog.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || event.isComposing) return;
  event.preventDefault();
  welcomeStepBack();
});
elements.routineSetupDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  welcomeStepBack();
});
// And if Welcome closes some other way before the terms are agreed, it opens
// again rather than leaving a locked app with nothing to click.
elements.routineSetupDialog.addEventListener("close", () => {
  if (!termsAccepted()) requestAnimationFrame(() => offerRoutineSetup());
});

// Lock and hide the app straight away, before the first view has loaded, so
// nothing shows or can be used in the moment before Welcome opens.
lockAppUntilTermsAccepted();
if (!termsAccepted() || accountability.onboarded === false) showWelcomePage(true);

// --- Settings: Daily routine --------------------------------------------------

let routineSettingsChooser = null;

const ROUTINE_TASK_ICONS = {
  kana: "kana-blitz.png",
  vocab: "vocab.png",
  grammar: "grammar.png",
  kanji: "kanji.png",
  anki: "anki.png"
};

function setRoutineSettingsStatus(message) {
  elements.routineSettingsStatus.textContent = message || "";
}

// "Each day on Today": the tasks the chosen options would add, with the total
// time and any separate targets, such as grammar lessons or new Anki words.
function renderRoutinePreview(choice, list, total) {
  const lines = routinePresets.previewRoutine(choice);
  list.replaceChildren(...lines.map((line) => {
    const item = routineElement("li");
    const icon = routineElement("img", "settings-routine-icon");
    icon.src = `../assets/icons/${ROUTINE_TASK_ICONS[line.type] || "general-study.png"}`;
    icon.alt = "";
    item.append(icon, routineElement("span", "", line.label), routineElement("strong", "", line.amount));
    return item;
  }));
  const minutes = lines.reduce((total, line) => total + (/ min$/.test(line.amount) ? parseInt(line.amount, 10) : 0), 0);
  // Counted goals only (lessons, new Anki words); the Vocab deck's and Kanji's
  // daily cards set their own amount, so they are not added up here.
  const lessons = lines.filter((line) => !/ min$/.test(line.amount) && /^\d/.test(line.amount)).map((line) => line.amount);
  const counted = [minutes ? `${minutes} min` : "", ...lessons].filter(Boolean);
  total.textContent = counted.length ? `${counted.join(" + ")} total` : "Today’s cards";
}

// Shows the saved routine and resets the controls to it each time Settings
// opens, so the chooser never holds an unsaved draft from an earlier visit.
function renderRoutineSettings() {
  const routine = routinePresets.normaliseChoice(accountability.routine);
  elements.routineSettingsState.textContent = routine ? "On" : "Off";
  elements.routineSettingsState.dataset.state = routine ? "ok" : "off";
  elements.routineSettingsSummary.textContent = routine
    ? `Now: ${routinePresets.describeRoutine(routine).title}.`
    : "Adds these tasks to Today. You can change it any time.";
  if (!routineSettingsChooser) {
    routineSettingsChooser = buildRoutineChooser(elements.routineSettingsChooser, "routineSettings", {
      ankiFromSetting: true,
      onChange: (choice) => renderRoutinePreview(choice, elements.routineSettingsPreview, elements.routineSettingsTotal)
    });
  }
  routineSettingsChooser.write(routine || routinePresets.DEFAULT_CHOICE);
  elements.routineSettingsSave.textContent = routine ? "Update routine" : "Set up routine";
  elements.routineSettingsOff.hidden = !routine;
}

elements.routineSettingsSave.addEventListener("click", async () => {
  const hadRoutine = Boolean(accountability.routine);
  const change = await applyRoutine(routineSettingsChooser.read());
  if (change) {
    const count = change.orderedIds.length;
    const unchanged = !change.add.length && !change.retire.length && !change.remove.length;
    setRoutineSettingsStatus(unchanged
      ? "Your routine already matches these choices."
      : `${hadRoutine ? "Routine updated" : "Routine set up"}. Today has ${count} routine ${count === 1 ? "task" : "tasks"}.`);
  }
  renderRoutineSettings();
  elements.routineSettingsSave.focus();
});

elements.routineSettingsOff.addEventListener("click", async () => {
  if (await applyRoutine(null)) {
    setRoutineSettingsStatus("Routine turned off. Your own tasks and past completions are unchanged.");
  }
  renderRoutineSettings();
  elements.routineSettingsSave.focus();
});

// --- Using Anki -----------------------------------------------------------------
// One answer, saved in settings as useAnki: Settings › Connections › "Use Anki
// with Skoura", or "I use Anki" in Welcome. Off hides Anki everywhere: Anki
// Stats, its rows in Settings, and Anki tasks and tiles on Today
// (tasksForDate and the task form ask ankiEnabled()). Skoura stops reading
// reviews from Anki. Nothing saved is deleted, so turning it on again brings
// the history and the tasks back. The routine follows the answer: its Anki
// task is retired when Anki goes off and comes back when it goes on.

function setAnkiStatus(message) {
  elements.settingsUseAnkiDetail.textContent = message || (ankiEnabled()
    ? "Shows Anki Stats and Anki tasks, and saves your reviews while Anki is open."
    : "Off. Anki Stats and Anki tasks are hidden. Your saved Anki history is kept.");
}

function applyAnkiVisibility() {
  const on = ankiEnabled();
  elements.ankiStatsNav.hidden = !on;
  elements.settingsUseAnki.checked = on;
  elements.settingsAnkiDesktopHealth.hidden = !on;
  elements.settingsAnkiConnectHealth.hidden = !on;
  elements.quitSkouraDetail.textContent = on
    ? "Stops reminders and Anki tracking until you open Skoura again."
    : "Stops reminders until you open Skoura again.";
  if (!elements.backgroundStatus.classList.contains("is-error") && !elements.keepRunningInTray.disabled) {
    elements.backgroundStatus.textContent = backgroundMessage(elements.keepRunningInTray.checked);
  }
  if (!on && !elements.ankiStatsView.hidden) void showView("dashboard");
}

// Saves an answer without touching the routine: Welcome has just built the
// routine from the same answer.
function decideAnkiInUse(on) {
  const wasOff = ankiInUse === false;
  ankiInUse = Boolean(on);
  // Reviews done while Anki was off stay unread: capture starts again from now.
  if (ankiInUse && wasOff) {
    ankiCaptureState.lastCheckedAt = Date.now();
    saveAnkiCaptureState();
    nextAutomaticAnkiPollAt = 0;
  }
  saveSettings();
  applyAnkiVisibility();
  setAnkiStatus("");
  renderDashboard();
}

// The Settings switch. Returns true when the answer changed.
async function setAnkiInUse(on) {
  if (on === ankiInUse) return false;
  if (!on && activeAnkiSession) {
    setAnkiStatus("Finish or cancel the Anki session on Today first.");
    return false;
  }
  const routine = routinePresets.normaliseChoice(accountability.routine);
  let routineChanged = false;
  if (routine && routine.usesAnki !== on) {
    const change = await applyRoutine({ ...routine, usesAnki: on });
    if (!change) return false;
    routineChanged = change.add.length > 0 || change.retire.length > 0 || change.remove.length > 0;
  }
  decideAnkiInUse(on);
  if (routineChanged) {
    setAnkiStatus(on ? "On. Your routine has an Anki task again." : "Off. Your routine's Anki task is off Today. Your saved Anki history is kept.");
  }
  if (typeof renderRoutineSettings === "function" && !elements.settingsView.hidden) renderRoutineSettings();
  return true;
}

// Someone set up before the choice existed, with nothing in local storage to
// go by: their Anki history database, then AnkiConnect, decide. Welcome asks
// a learner who has not been through it yet.
async function resolveAnkiInUse() {
  // An answer worked out at start-up from what is saved (or a damaged saved
  // value) is written down, so the saved settings always say it.
  if (ankiInUse !== null) {
    if (settings?.useAnki !== ankiInUse) saveSettings();
    return;
  }
  let total = 0;
  try {
    const stored = await window.desktop?.loadAnkiHistory?.({ limit: 1, offset: 0 });
    total = Number(stored?.total) || 0;
  } catch {}
  if (ankiInUse !== null) return;
  if (!total && (accountability.onboarded === false || !termsAccepted())) return;
  const available = total > 0 || await probeRoutineAnki();
  if (ankiInUse !== null) return;
  decideAnkiInUse(available);
}

// The switch is disabled while a change is applied (a routine change can ask
// first), and always ends showing the answer actually saved.
elements.settingsUseAnki.addEventListener("change", async () => {
  const wanted = elements.settingsUseAnki.checked;
  elements.settingsUseAnki.disabled = true;
  try {
    await setAnkiInUse(wanted);
  } catch {
    setAnkiStatus("Skoura couldn’t change this. Try again.");
  } finally {
    elements.settingsUseAnki.checked = ankiEnabled();
    elements.settingsUseAnki.disabled = false;
  }
});

applyAnkiVisibility();
setAnkiStatus("");

// --- Kana mastered ----------------------------------------------------------------
// Passing both Kana Tests masters kana. Kana then hides like Anki turned off
// (kanaShown() in state.js): its sidebar item, kana tasks and tiles on Today.
// Settings › Reading & audio › "Show Kana" brings it back for practice; Kana
// stays mastered. The routine's kana drill is retired for good (the routine
// becomes "knows kana"), without asking: a kana drill done today stays in the
// history. Nothing saved is deleted.

function applyKanaVisibility() {
  const mastered = kanaMastered();
  const shown = kanaShown();
  elements.kanaNav.hidden = !shown;
  elements.settingsShowKanaRow.hidden = !mastered;
  elements.settingsShowKana.checked = mastered && showKanaWhenMastered;
  elements.settingsShowKanaDetail.textContent = shown
    ? "You've mastered kana. Kana is shown for practice."
    : "You've mastered kana, so Kana is hidden. Turn this on to use it for practice.";
  // A kana task's timer can't run on for a task Today no longer shows.
  if (!shown && activeSessionStore.get("kana")) cancelAccountabilityTimer("kana");
  if (!shown && !elements.kanaView.hidden) void showView("dashboard");
}

async function retireKanaRoutineTask() {
  const routine = routinePresets.normaliseChoice(accountability.routine);
  if (!routine || routine.knowsKana || !kanaMastered()) return false;
  return Boolean(await applyRoutine({ ...routine, knowsKana: true }, { askFirst: false }));
}

// Called once kana is mastered (the final pass's Done). At start-up
// bootstrap.js retires the drill, once everything has loaded.
async function settleKanaMastered() {
  await retireKanaRoutineTask();
  applyKanaVisibility();
  renderDashboard();
}

elements.settingsShowKana.addEventListener("change", () => {
  showKanaWhenMastered = elements.settingsShowKana.checked;
  saveSettings();
  applyKanaVisibility();
  renderDashboard();
});

applyKanaVisibility();

registerRendererController("routine", {
  elements: ownRendererElements({ prefixes: ["routine"] }),
  render() {
    setRoutineSettingsStatus("");
    renderRoutineSettings();
  }
});
