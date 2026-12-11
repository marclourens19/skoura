// Renderer bootstrap. All feature controllers and lifecycle handlers are loaded before this file.
const REQUIRED_RENDERER_CONTROLLERS = [
  "today", "routine", "kana", "grammar", "profile", "settings"
];
REQUIRED_RENDERER_CONTROLLERS.forEach((name) => {
  if (!rendererControllers.has(name)) throw new Error(`Renderer controller did not register: ${name}`);
});
if (!["kana-romaji", "romaji-kana", "audio-kana"].includes(selectedDirection)) {
  selectedDirection = "kana-romaji";
}
document.querySelectorAll(".script-option").forEach((button) => {
  const active = button.dataset.script === selectedScript;
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", active);
});
document.querySelectorAll(".direction-option").forEach((button) => {
  const active = button.dataset.direction === selectedDirection;
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", active);
});
applyTheme(selectedTheme);
applyJlptLevel(selectedJlptLevel);
initialiseKanaPractice();
const requestedInitialView = new URLSearchParams(window.location.search).get("view");

if (window.desktop?.onBackgroundTick) {
  window.desktop.onBackgroundTick(() => {
    runBackgroundWork();
  });
} else {
  automaticAnkiPollInterval = setInterval(runBackgroundWork, AUTOMATIC_ANKI_POLL_MS);
}
window.desktop?.onSystemSuspend?.(handleSystemSuspend);
window.desktop?.onSystemResume?.(handleSystemResume);

async function initialiseRuntime() {
  await restorePersistedActiveSessions();
  await showView(["anki-stats", "vocab", "kanji", "grammar"].includes(requestedInitialView)
    ? requestedInitialView
    : "dashboard");
  // The Anki history loads once Today is drawn, then Today draws again:
  // its streak counts Anki days, and an older history still in local storage
  // moves into the database at start-up. (It used to come with Vocab, which
  // Today no longer loads.)
  ensureAnkiHistoryReady().then(renderDashboard).catch(() => {});
  // Open Welcome after the initial view has finished, so it can hand off to
  // Kana or Today without a second navigation replacing the learner's choice.
  offerRoutineSetup();
  // Grammar's old log moves into the notes once (feature-loader.js).
  moveGrammarLogIntoNotes();
  await resolveAnkiInUse();
  // Kana mastered before the routine knew: its kana drill is retired now.
  await retireKanaRoutineTask();
  await runBackgroundWork();
}

initialiseRuntime();
