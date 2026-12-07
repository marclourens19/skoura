// View navigation controller: owns sidebar transitions and feature activation/deactivation.
// Each view maps to its panel element and its sidebar button. Toggling every
// view from these tables keeps a new view (like Profile) from being missed in
// one of the many per-view branches the app used to repeat by hand.
const VIEW_PANELS = {
  dashboard: "dashboardView",
  "anki-stats": "ankiStatsView",
  kana: "kanaView",
  vocab: "vocabView",
  kanji: "kanjiView",
  reading: "readingView",
  exam: "examView",
  grammar: "grammarView",
  profile: "profileView",
  settings: "settingsView"
};
const VIEW_NAVS = {
  dashboard: "dashboardNav",
  "anki-stats": "ankiStatsNav",
  kana: "kanaNav",
  vocab: "vocabNav",
  kanji: "kanjiNav",
  reading: "readingNav",
  exam: "examNav",
  grammar: "grammarNav",
  profile: "profileNav",
  settings: "openSettings"
};

// Each call takes a number. A view that has to load its feature first can
// finish after a later call (Profile, then Kanji straight away); the later
// call wins, so the earlier one stops once its feature has loaded.
let showViewCall = 0;
async function showView(view) {
  const call = ++showViewCall;
  if (!VIEW_PANELS[view] || (view === "anki-stats" && !ankiEnabled()) || (view === "kana" && !kanaShown())) view = "dashboard";
  if (view !== "kanji" && !elements.kanjiView.hidden && activeKanjiTask) {
    leaveKanjiAccountabilityTask();
  }
  if (["anki-stats", "vocab", "kanji", "profile", "exam"].includes(view)) {
    await ensureFeatureForView(view);
    if (call !== showViewCall) return;
  }
  // A focus practice round belongs to its own view. Any other view ends it
  // first, so the sidebar always comes back.
  FocusPractice.releaseFor(view);
  if (view !== "reading" && !elements.readingView.hidden) readingShelf.deactivate();
  Object.entries(VIEW_PANELS).forEach(([name, ref]) => {
    elements[ref].hidden = name !== view;
  });
  // Feature pages own their scroll position. Never allow focus restoration in
  // a hidden page to move the fixed application shell itself.
  document.scrollingElement?.scrollTo?.(0, 0);
  window.scrollTo(0, 0);
  Object.entries(VIEW_NAVS).forEach(([name, ref]) => {
    const active = name === view;
    elements[ref].classList.toggle("active", active);
    if (active) elements[ref].setAttribute("aria-current", "page");
    else elements[ref].removeAttribute("aria-current");
  });
  if (view !== "vocab" && rendererControllers.has("vocab-drill")) {
    const vocabController = rendererControllers.get("vocab-drill");
    vocabController.deactivate?.();
    vocabController.pauseTimer?.();
  }
  if (view !== "kanji" && rendererControllers.has("kanji")) {
    rendererControllers.get("kanji").deactivate?.();
  }

  if (view === "dashboard") {
    suspendPractice();
    renderDashboard();
    requestAnimationFrame(updateDashboardScrollbar);
  } else if (view === "anki-stats") {
    suspendPractice();
    const statsController = rendererControllers.get("anki-stats");
    statsController.render();
    statsController.activate();
    requestAnimationFrame(updateAnkiStatsScrollbar);
  } else if (view === "vocab") {
    suspendPractice();
    // A fresh visit from navigation begins on My decks; Practice and the
    // Dictionary are its other tabs.
    setVocabMode("decks");
  } else if (view === "kana") {
    rendererControllers.get("kana").activate();
  } else if (view === "kanji") {
    suspendPractice();
    const kanjiController = rendererControllers.get("kanji");
    kanjiController.render?.();
    kanjiController.activate?.();
  } else if (view === "reading") {
    suspendPractice();
    void readingShelf.activate();
  } else if (view === "exam") {
    suspendPractice();
    rendererControllers.get("exam").activate();
  } else if (view === "grammar") {
    suspendPractice();
    // Lessons are the primary destination. The dictionary, the learner's
    // notebook and resources remain explicit tabs.
    setGrammarMode("lessons");
    requestAnimationFrame(updateGrammarScrollbar);
  } else if (view === "profile") {
    suspendPractice();
    writeN5Journey();
    writeMilestoneEvidence();
    writeMilestonesEarned();
    renderProfileStats();
    elements.profileScroll.scrollTop = 0;
    requestAnimationFrame(updateProfileScrollbar);
  } else if (view === "settings") {
    suspendPractice();
    elements.settingsScroll.scrollTop = 0;
    rendererControllers.get("routine").render();
    const settingsController = rendererControllers.get("settings");
    settingsController.render();
    settingsController.activate();
    requestAnimationFrame(updateSettingsScrollbar);
  }
}

function leaveKanaSession() {
  if (!elements.kanaView.hidden) {
    if (activeKanaTask && !activeKanaTask.completed) {
      pauseAccountabilityTimer("kana");
    } else {
      cancelKanaAccountabilityTimer();
    }
  }
}

function leaveVocabAccountabilityTask() {
  if (elements.vocabView.hidden || !activeVocabTask) return;
  if (!activeVocabTask.completed) {
    pauseAccountabilityTimer("vocab");
  } else {
    cancelVocabAccountabilityTimer();
  }
}

function leaveKanjiAccountabilityTask() {
  if (elements.kanjiView.hidden || !activeKanjiTask) return;
  if (!activeKanjiTask.startedAt && !rendererControllers.get("kanji")?.hasSession?.()) {
    cancelKanjiAccountabilityTimer();
  } else if (!activeKanjiTask.completed) {
    pauseAccountabilityTimer("kanji");
  } else {
    cancelKanjiAccountabilityTimer();
  }
  rendererControllers.get("kanji")?.deactivate?.();
}

elements.dashboardNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  leaveKanjiAccountabilityTask();
  showView("dashboard");
});

elements.ankiStatsNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  leaveKanjiAccountabilityTask();
  showView("anki-stats");
});

elements.vocabNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveKanjiAccountabilityTask();
  if (activeVocabTask?.startedAt && !activeVocabTask.completed) {
    resumeVocabAccountabilityTask();
  } else {
    showView("vocab");
  }
});

elements.kanaNav.addEventListener("click", () => {
  leaveVocabAccountabilityTask();
  leaveKanjiAccountabilityTask();
  if (activeKanaTask?.startedAt && !activeKanaTask.completed) {
    resumeKanaAccountabilityTask();
  } else {
    showView("kana");
  }
});

elements.kanjiNav.addEventListener("click", async () => {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  if (activeKanjiTask?.startedAt && !activeKanjiTask.completed) {
    resumeKanjiAccountabilityTask();
  } else {
    await showView("kanji");
  }
});

elements.readingNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  leaveKanjiAccountabilityTask();
  showView("reading");
});

elements.examNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  leaveKanjiAccountabilityTask();
  showView("exam");
});

elements.grammarNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  leaveKanjiAccountabilityTask();
  showView("grammar");
});

elements.profileNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  leaveKanjiAccountabilityTask();
  showView("profile");
});

elements.openSettings.addEventListener("click", () => {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  leaveKanjiAccountabilityTask();
  showView("settings");
});

// Sidebar fold: the toggle (and Ctrl+B) folds the sidebar into a slim icon rail
// and back. Every destination stays one click away, with its name kept for
// screen readers and shown as a tooltip. Focus practice hides the sidebar
// separately (focus-practice.js), so leaving a round brings back whichever
// state the learner chose.
const SIDEBAR_FOLD_MS = 260;
let sidebarFoldTimer = 0;

function labelSidebarRail() {
  document.querySelectorAll(".app-sidebar .sidebar-item").forEach((item) => {
    const label = item.querySelector(":scope > span:not(.sidebar-icon)");
    if (label) item.dataset.tooltip = label.textContent.trim();
  });
  elements.levelTrigger.dataset.tooltip = `Japanese level: ${elements.levelTriggerValue.textContent.trim()}`;
}

function applySidebarCollapsed(collapsed, { animate = false } = {}) {
  const sidebar = document.querySelector(".app-sidebar");
  const toggle = document.querySelector("#sidebarToggle");
  // Clip the sidebar only while its width animates. At rest it must not clip,
  // because the level menu opens wider than the sidebar.
  clearTimeout(sidebarFoldTimer);
  sidebar.classList.toggle("is-folding", animate);
  if (animate) sidebarFoldTimer = setTimeout(() => sidebar.classList.remove("is-folding"), SIDEBAR_FOLD_MS);
  if (collapsed) document.documentElement.dataset.sidebar = "collapsed";
  else delete document.documentElement.dataset.sidebar;
  const action = collapsed ? "Show sidebar" : "Hide sidebar";
  toggle.setAttribute("aria-label", action);
  toggle.setAttribute("aria-expanded", String(!collapsed));
  toggle.dataset.tooltip = `${action} (Ctrl+B)`;
  labelSidebarRail();
}

function setSidebarCollapsed(collapsed) {
  if (collapsed === sidebarCollapsed) return;
  closeLevelMenu(false);
  sidebarCollapsed = collapsed;
  applySidebarCollapsed(collapsed, { animate: true });
  saveSettings();
}

function toggleSidebar() {
  setSidebarCollapsed(!sidebarCollapsed);
}

document.querySelector("#sidebarToggle").addEventListener("click", toggleSidebar);

document.addEventListener("keydown", (event) => {
  if (!event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
  if (event.code !== "KeyB" && event.key.toLowerCase() !== "b") return;
  // The sidebar is gone during a focus practice round and behind any open
  // dialog, so there is nothing to fold.
  if (document.querySelector(".desktop-shell.is-focus-practice, dialog[open]")) return;
  event.preventDefault();
  if (!event.repeat) toggleSidebar();
});

applySidebarCollapsed(sidebarCollapsed);
