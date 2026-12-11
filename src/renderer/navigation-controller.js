// View navigation controller: owns sidebar transitions and feature activation/deactivation.
// Each view maps to its panel element and its sidebar button. Toggling every
// view from these tables keeps a new view (like Profile) from being missed in
// one of the many per-view branches the app used to repeat by hand.
const VIEW_PANELS = {
  dashboard: "dashboardView",
  notes: "notesView",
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
  notes: "notesNav",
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
// Feature pages own their scroll position: the application shell itself
// never scrolls. If anything moves it (focus brought into view in a page,
// say), it goes straight back, once that scroll has been laid out anyway.
window.addEventListener("scroll", () => {
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
}, { passive: true });

let showViewCall = 0;
async function showView(view) {
  // Notes is closed while a test runs (notes-lock.js).
  if (view === "notes" && notesLockedForTest()) return;
  const call = ++showViewCall;
  if (!VIEW_PANELS[view] || (view === "anki-stats" && !ankiEnabled()) || (view === "kana" && !kanaShown())) view = "dashboard";
  if (view !== "kanji" && !elements.kanjiView.hidden && activeKanjiTask) {
    leaveKanjiAccountabilityTask();
  }
  const needsClips = SPEAKING_VIEWS.includes(view) && !speechClipsReady();
  if (needsClips || ["notes", "anki-stats", "vocab", "kanji", "profile", "exam"].includes(view)) {
    await Promise.all([ensureFeatureForView(view), needsClips ? ensureSpeechClips() : null]);
    if (call !== showViewCall) return;
  }
  // Scroll resets happen here, before any page is shown or hidden, while
  // the layout is still up to date: after the swap each one made the browser
  // lay out the new page at once, before it was drawn (up to 200 ms on a
  // long history), and again after.
  // (The application shell itself never scrolls: see the listener above.)
  // Profile and Settings open at the top: their page goes back to the top as
  // it is left, so nothing needs measuring when it is shown again.
  const leaving = Object.keys(VIEW_PANELS).find((name) => !elements[VIEW_PANELS[name]].hidden);
  if (leaving !== view && leaving === "profile") elements.profileScroll.scrollTop = 0;
  if (leaving !== view && leaving === "settings") elements.settingsScroll.scrollTop = 0;
  // A focus practice round belongs to its own view. Any other view ends it
  // first, so the sidebar always comes back.
  FocusPractice.releaseFor(view);
  // Kanji saves its record as it is left; going between other sections
  // leaves it alone (it was saving 200 K characters on every switch).
  const leavingKanji = view !== "kanji" && !elements.kanjiView.hidden;
  if (view !== "reading" && !elements.readingView.hidden) readingShelf.deactivate();
  if (view !== "notes" && !elements.notesView.hidden) rendererControllers.get("notes")?.deactivate();
  Object.entries(VIEW_PANELS).forEach(([name, ref]) => {
    elements[ref].hidden = name !== view;
  });
  Object.entries(VIEW_NAVS).forEach(([name, ref]) => {
    const active = name === view;
    elements[ref].classList.toggle("active", active);
    if (active) elements[ref].setAttribute("aria-current", "page");
    else elements[ref].removeAttribute("aria-current");
  });
  if (leavingKanji && rendererControllers.has("kanji")) {
    rendererControllers.get("kanji").deactivate?.();
  }

  if (view === "notes") {
    suspendPractice();
    rendererControllers.get("notes").activate();
  } else if (view === "dashboard") {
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
    // Nothing is studied between saving the milestones and drawing them.
    withAchievementFacts(() => {
      writeMilestonesEarned();
      renderProfileStats();
    });
    // Opened again from Profile itself (it went to the top as it was left).
    if (leaving === "profile") elements.profileScroll.scrollTop = 0;
    requestAnimationFrame(updateProfileScrollbar);
  } else if (view === "settings") {
    suspendPractice();
    if (leaving === "settings") elements.settingsScroll.scrollTop = 0;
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
  leaveKanjiAccountabilityTask();
  showView("dashboard");
});

elements.notesNav.addEventListener("click", () => {
  if (notesLockedForTest()) return;
  leaveKanaSession();
  leaveKanjiAccountabilityTask();
  showView("notes");
});

// "Notes" inside the sections: a Grammar lesson, a kanji's entry, a Vocab
// card's answer side and a book each have one quiet button that opens the
// learner's page about that thing in Notes, or makes it. ref is a Skoura
// link ({ type, id, label }, as skoura-refs.js opens them). Notes is closed
// while a test is running, so the button does nothing then, and hides.
function notesLockedForTest() {
  return Boolean(window.NotesLock?.active || window.ScreenGuard?.active);
}

// A test starting with Notes showing (a Today hand-off, say) leaves it.
window.NotesLock?.onChange((locked) => {
  if (locked && !elements.notesView.hidden) void showView("dashboard");
});

async function openNotesFor(ref) {
  if (notesLockedForTest()) return null;
  leaveKanaSession();
  leaveKanjiAccountabilityTask();
  await showView("notes");
  if (elements.notesView.hidden) return null;
  return rendererControllers.get("notes")?.openFor(ref) ?? null;
}

// The button itself: a Settings button with the Notes icon. tooltip says
// what it opens ("Open this lesson's page in Notes"); before is called
// first (a dialog closing, say).
// Grammar's Dictionary and Resources: a pattern's page in the Grammar log
// page, or the Grammar log page itself (notes-area.js).
async function openNotesGrammar(run) {
  if (notesLockedForTest()) return null;
  leaveKanaSession();
  leaveKanjiAccountabilityTask();
  await showView("notes");
  if (elements.notesView.hidden) return null;
  const notes = rendererControllers.get("notes");
  return notes ? run(notes) : null;
}
const openNotesGrammarPoint = (point) => openNotesGrammar((notes) => notes.addGrammarPoint(point));
const openNotesGrammarLog = () => openNotesGrammar((notes) => notes.openGrammarLog());

function notesSectionButton(ref, { tooltip, before = null, className = "" } = {}) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `button settings-button notes-section-button${className ? ` ${className}` : ""}`;
  button.dataset.tooltip = tooltip;
  button.setAttribute("aria-label", tooltip);
  const icon = document.createElement("img");
  icon.src = "../assets/icons/notes.png";
  icon.alt = "";
  icon.draggable = false;
  button.append(icon, document.createTextNode("Notes"));
  button.addEventListener("click", () => {
    if (notesLockedForTest()) return;
    before?.();
    openNotesFor(typeof ref === "function" ? ref() : ref);
  });
  return button;
}

elements.ankiStatsNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveKanjiAccountabilityTask();
  showView("anki-stats");
});

elements.vocabNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveKanjiAccountabilityTask();
  showView("vocab");
});

elements.kanaNav.addEventListener("click", () => {
  leaveKanjiAccountabilityTask();
  if (activeKanaTask?.startedAt && !activeKanaTask.completed) {
    resumeKanaAccountabilityTask();
  } else {
    showView("kana");
  }
});

elements.kanjiNav.addEventListener("click", async () => {
  leaveKanaSession();
  if (activeKanjiTask?.startedAt && !activeKanjiTask.completed) {
    resumeKanjiAccountabilityTask();
  } else {
    await showView("kanji");
  }
});

elements.readingNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveKanjiAccountabilityTask();
  showView("reading");
});

elements.examNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveKanjiAccountabilityTask();
  showView("exam");
});

elements.grammarNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveKanjiAccountabilityTask();
  showView("grammar");
});

elements.profileNav.addEventListener("click", () => {
  leaveKanaSession();
  leaveKanjiAccountabilityTask();
  showView("profile");
});

elements.openSettings.addEventListener("click", () => {
  leaveKanaSession();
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
    if (item.getAttribute("aria-disabled") === "true") return;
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
  labelSidebarToggle(collapsed);
  labelSidebarRail();
}

// While Notes shows, Ctrl+B in a note's text makes bold, so the tooltip says
// where it folds the sidebar.
function labelSidebarToggle(collapsed) {
  const action = collapsed ? "Show sidebar" : "Hide sidebar";
  const keys = sidebarHeld !== null ? "Ctrl+B outside a note's text" : "Ctrl+B";
  document.querySelector("#sidebarToggle").dataset.tooltip = `${action} (${keys})`;
}

// Notes keeps one sidebar open at a time: while it shows, it holds the
// sidebar (holdSidebar), and the toggle and Ctrl+B change only that held
// state, never the learner's saved choice, which comes back when Notes lets
// go. Notes hears each change (onSidebarChange) to fold its page list away.
let sidebarHeld = null;
const sidebarListeners = new Set();

// Sharing the screen with Notes' window (half and half), a window under
// 900 px shows the rail: the same kind of hold, under Notes' own. The
// learner can still open the sidebar; their saved choice comes back when
// Notes closes or the window widens. (Only then: a large text size alone
// keeps the sidebar as the learner left it.)
const NARROW_WINDOW = window.matchMedia("(max-width: 899px)");
let sidebarNarrowHeld = null;
let besideNotesWindow = false;

function shownSidebarCollapsed() {
  return sidebarHeld ?? sidebarNarrowHeld ?? sidebarCollapsed;
}

function setSidebarCollapsed(collapsed) {
  if (collapsed === shownSidebarCollapsed()) return;
  closeLevelMenu(false);
  if (sidebarHeld !== null) {
    sidebarHeld = collapsed;
  } else if (sidebarNarrowHeld !== null) {
    sidebarNarrowHeld = collapsed;
  } else {
    sidebarCollapsed = collapsed;
    saveSettings();
  }
  applySidebarCollapsed(collapsed, { animate: true });
  sidebarListeners.forEach((listener) => listener(collapsed));
}

function toggleSidebar() {
  setSidebarCollapsed(!shownSidebarCollapsed());
}

// held: true folds the sidebar to its rail, false opens it, null gives it
// back to the learner's saved choice.
function holdSidebar(held) {
  const before = shownSidebarCollapsed();
  sidebarHeld = held;
  const after = shownSidebarCollapsed();
  if (after !== before) {
    closeLevelMenu(false);
    applySidebarCollapsed(after, { animate: true });
  } else {
    labelSidebarToggle(after);
  }
}

function holdSidebarWhenNarrow() {
  const narrow = besideNotesWindow && NARROW_WINDOW.matches;
  if (narrow === (sidebarNarrowHeld !== null)) return;
  const before = shownSidebarCollapsed();
  sidebarNarrowHeld = narrow ? true : null;
  const after = shownSidebarCollapsed();
  if (after === before) return;
  closeLevelMenu(false);
  applySidebarCollapsed(after, { animate: false });
  sidebarListeners.forEach((listener) => listener(after));
}
NARROW_WINDOW.addEventListener("change", holdSidebarWhenNarrow);

// Notes' own window opened (true) or closed (false).
function setNotesBeside(beside) {
  besideNotesWindow = Boolean(beside);
  holdSidebarWhenNarrow();
}

function onSidebarChange(listener) {
  sidebarListeners.add(listener);
  return () => sidebarListeners.delete(listener);
}

document.querySelector("#sidebarToggle").addEventListener("click", toggleSidebar);

document.addEventListener("keydown", (event) => {
  if (!event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
  if (event.code !== "KeyB" && event.key.toLowerCase() !== "b") return;
  // In a note's text Ctrl+B means bold.
  if (event.target instanceof Element && event.target.closest(".notes-editor-text")) return;
  // The sidebar is gone during a focus practice round and behind any open
  // dialog, so there is nothing to fold.
  if (document.querySelector(".desktop-shell.is-focus-practice, dialog[open]")) return;
  event.preventDefault();
  if (!event.repeat) toggleSidebar();
});

applySidebarCollapsed(shownSidebarCollapsed());
