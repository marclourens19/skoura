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
  // Open Welcome after the initial view has finished, so it can hand off to
  // Kana or Today without a second navigation replacing the learner's choice.
  offerRoutineSetup();
  await resolveAnkiInUse();
  // Kana mastered before the routine knew: its kana drill is retired now.
  await retireKanaRoutineTask();
  await runBackgroundWork();
}

initialiseRuntime();
