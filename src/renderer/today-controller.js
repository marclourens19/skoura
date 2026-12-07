// Today controller: tasks, reminders, active task sessions, and background lifecycle.
// The daily routine setup (first-run prompt and Settings) lives in routine-controller.js.

// A task counts as done when its completion box is ticked or its log has
// reached target. Either is a legitimate signal the day's work happened.
function taskIsDone(task, dateKey) {
  const key = completionKey(task.id, dateKey);
  if (accountability.completions[key]) return true;
  return logbook.isLogMet(accountability.logs[key]);
}

function taskDisposition(taskId, dateKey) {
  return accountability.taskDispositions[completionKey(taskId, dateKey)] || null;
}

// The task's standing for a day: done, deliberately skipped, moved to another
// day, or still to do. A disposition only applies while the task is not done.
function taskResolution(task, dateKey) {
  if (taskIsDone(task, dateKey)) return "done";
  const disposition = taskDisposition(task.id, dateKey);
  if (disposition?.status === "skipped") return "skipped";
  if (disposition?.status === "rescheduled") return "rescheduled";
  return "pending";
}

function setTaskDisposition(taskId, dateKey, status, movedTo) {
  accountabilityStore.setDisposition(completionKey(taskId, dateKey), status, movedTo);
  saveAccountability();
  renderDashboard();
}

function clearTaskDisposition(taskId, dateKey) {
  accountabilityStore.clearDisposition(completionKey(taskId, dateKey));
  saveAccountability();
  renderDashboard();
}

// "Skip today" leaves the task in place but marks it a deliberate choice.
function skipTask(task, dateKey) {
  setTaskDisposition(task.id, dateKey, "skipped");
}

// Moves a task from one day to a specific other day: a one-time task actually
// shifts its stored date so it reappears there, while a recurring task keeps
// recurring and is only marked as moved. Either way the day it left records a
// deliberate "rescheduled" disposition rather than looking like a miss.
function moveTaskToDate(task, fromDateKey, targetDateKey) {
  const recurring = ["daily", "weekdays", "weekends", "weekly"].includes(task.repeat);
  if (!recurring) accountabilityStore.setTaskDate(task.id, targetDateKey);
  setTaskDisposition(task.id, fromDateKey, "rescheduled", targetDateKey);
}

// "Reschedule to tomorrow" is just a move to the next day.
function rescheduleTask(task, dateKey) {
  moveTaskToDate(task, dateKey, localDateKey(new Date(dateFromKey(dateKey).getTime() + 86400000)));
}

// The neutral meta line a set-aside task shows in place of its goal text.
function describeDisposition(task, dateKey, resolution) {
  if (resolution === "rescheduled") {
    const movedTo = taskDisposition(task.id, dateKey)?.movedTo;
    const label = movedTo
      ? dateFromKey(movedTo).toLocaleDateString(undefined, { month: "short", day: "numeric" })
      : "another day";
    return `Rescheduled to ${label}`;
  }
  return "Skipped today";
}

// Tasks whose only presence on a day is a disposition (e.g. a one-time task
// rescheduled away) so they still show as resolved on the day they were moved.
// A routine task retired by a routine change has left those days altogether.
function disposedTasksForDate(dateKey, alreadyListed) {
  const listed = new Set(alreadyListed.map((task) => task.id));
  const suffix = `::${dateKey}`;
  return Object.keys(accountability.taskDispositions)
    .filter((key) => key.endsWith(suffix))
    .map((key) => key.slice(0, key.length - suffix.length))
    .filter((id) => !listed.has(id))
    .map((id) => accountability.tasks.find((task) => task.id === id))
    .filter((task) => task && !(task.retiredOn && dateKey >= task.retiredOn)
      && taskTypeShown(task.type));
}

// Every task that belongs on a day: the tasks that occur then, and any
// one-time task that was moved away (so the day it left still shows the
// deliberate move).
function collectTasksForDate(dateKey) {
  const listed = tasksForDate(dateKey);
  return [...listed, ...disposedTasksForDate(dateKey, listed)];
}

// Ensures every task carries an explicit `order` so the learner's chosen
// sequence is stable and persisted. Runs once: as soon as any task is missing
// an order, the whole list is numbered by its existing creation order, which
// preserves the sequence users already see.
function ensureTaskOrder() {
  if (accountabilityStore.ensureTaskOrder()) saveAccountability();
}

// Anki tasks are hidden, not removed, while the learner has Anki turned off
// (Settings › Connections), and kana tasks while Kana is mastered and hidden
// (Settings › Show Kana): they come back when it is on again.
function tasksForDate(dateKey) {
  ensureTaskOrder();
  return accountability.tasks
    .filter((task) => taskOccursOn(task, dateKey) && taskTypeShown(task.type))
    .sort((left, right) => (left.order - right.order) || (left.createdAt - right.createdAt));
}

// Single choke point for "this is done" — the kana and Anki session timers both
// come through here rather than writing completions directly.
function setTaskComplete(taskId, dateKey, complete, detail = {}) {
  const key = completionKey(taskId, dateKey);
  if (complete) accountabilityStore.markComplete(key, detail);
  else accountabilityStore.clearCompletion(key);
  if (complete) closeTimedSessionFor(taskId, dateKey);
  else reopenTimedSessionFor(taskId, dateKey);
  saveAccountability();
  renderDashboard();
  if (complete) offerNextTask(taskId, dateKey);
}

// Undo reverses the evidence that made the task complete. A target-based log
// would otherwise immediately re-complete the row after its checkbox cleared,
// so its met log is removed as part of the same explicit undo.
function undoTaskCompletion(task, dateKey) {
  accountabilityStore.undoCompletion(completionKey(task.id, dateKey));
  reopenTimedSessionFor(task.id, dateKey);
  saveAccountability();
  dismissHandoff();
  renderDashboard();
}

// A timed Kana, Vocab or Kanji task ticked off before its timer ran out (by
// hand, or by a log) ends its session, so the section's Daily task chip stops
// counting and nothing stays "Busy" behind it. Undo puts the session back,
// paused, while no other timed task has started meanwhile. A timer that ran
// out marks its own session complete first, so it is left as it is.
const TIMED_TASK_KINDS = ["kana", "vocab", "kanji"];
const closedTimedSessions = new Map();

function closeTimedSessionFor(taskId, dateKey) {
  TIMED_TASK_KINDS.forEach((kind) => {
    const session = activeSessionStore.get(kind);
    if (!session || session.completed || session.taskId !== taskId || session.dateKey !== dateKey) return;
    closedTimedSessions.set(completionKey(taskId, dateKey), { kind, session: { ...session } });
    cancelAccountabilityTimer(kind);
  });
}

// A timed session still running for a task Today already calls done (ticked
// off before this fix, or on another day's page) is closed on the next draw,
// so the section's Daily task chip never counts down a finished task.
function settleFinishedTimedSessions() {
  TIMED_TASK_KINDS.forEach((kind) => {
    const session = activeSessionStore.get(kind);
    if (!session || session.completed || !session.taskId || !session.dateKey) return;
    const task = collectTasksForDate(session.dateKey).find((item) => item.id === session.taskId);
    if (task && taskResolution(task, session.dateKey) === "done") cancelAccountabilityTimer(kind);
  });
}

function reopenTimedSessionFor(taskId, dateKey) {
  const key = completionKey(taskId, dateKey);
  const closed = closedTimedSessions.get(key);
  closedTimedSessions.delete(key);
  if (!closed || dateKey !== localDateKey()) return;
  const busy = TIMED_TASK_KINDS.some((kind) => activeSessionStore.get(kind) && !activeSessionStore.get(kind).completed);
  if (busy || activeSessionStore.get(closed.kind)) return;
  activeSessionStore.start(closed.kind, closed.session);
  activeSessionStore.markPaused(closed.kind, Date.now());
  // A session that had not started yet starts with the next round, as before.
  if (!closed.session.startedAt && closed.kind === "vocab") foundationPickerStartsTask = true;
  if (!closed.session.startedAt && closed.kind === "kanji") kanjiPickerStartsTask = true;
  saveActiveSessions(true);
}

// Starts a task the way its dashboard Start button would, so the handoff prompt
// and the button share one path. The handoff only ever offers a task that is
// not already running, so the resume branches live on the button itself.
function startTask(task, dateKey) {
  if (task.type === "anki") {
    startAnkiTask(task, dateKey);
  } else if (task.type === "vocab") {
    openVocabDeckTask();
  } else if (task.type === "kanji" && task.kanjiMode !== "practice") {
    openKanjiDailyTask();
  } else if (task.type === "kanji") {
    startKanjiAccountabilityTask(task, dateKey);
  } else if (task.type === "grammar") {
    startGrammarTask();
  } else {
    startKanaAccountabilityTask(task, dateKey);
  }
}

// A Grammar task opens the next lesson the learner can take, or the unit test
// that is waiting, never a locked lesson. Grammar tasks are ticked off by hand.
async function startGrammarTask() {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  await showView("grammar");
  try {
    const lessons = await ensureGrammarLessonsFeature();
    await setGrammarMode("lessons");
    lessons.openNextStep();
  } catch {
    // The Grammar page already says when lessons could not load.
  }
}

// A Kanji reviews-and-lessons task opens Kanji Home, where the Today card
// says what to do first. It ticks itself off from there (see below).
async function openKanjiDailyTask() {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  await ensureKanjiFeature();
  await showView("kanji");
  rendererControllers.get("kanji")?.setMode("home");
}

// A Vocab task opens the Skoura N5 deck on Vocab Home, where Study Now
// starts today's cards. It ticks itself off from there (see below).
async function openVocabDeckTask() {
  leaveKanaSession();
  leaveVocabAccountabilityTask();
  await showView("vocab");
  setVocabMode("decks");
}

// Today's deck counts with the learner's limits (Vocab Home's own), once the
// Vocab feature has loaded: the first render asks for it and draws again after.
let vocabDeckRequested = false;
function vocabDeckToday() {
  const home = rendererControllers.get("vocab-home");
  if (!home?.todayCounts) {
    if (!vocabDeckRequested) {
      vocabDeckRequested = true;
      ensureVocabFeature().then(renderDashboard).catch(() => {});
    }
    return null;
  }
  const counts = home.todayCounts();
  const store = window.VocabSrs ? VocabSrs.normalise(loadJson(VOCAB_SRS_KEY, null)) : null;
  const today = localDateKey();
  const studiedToday = Boolean(store?.log.some((entry) => localDateKey(new Date(entry.at)) === today));
  return { ...counts, studiedToday };
}

function vocabDeckText(counts) {
  if (!counts) return "";
  const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  const parts = [counts.due && plural(counts.due, "review"), counts.learn && `${counts.learn} learning`, counts.new && plural(counts.new, "new word")].filter(Boolean);
  return parts.length ? parts.join(", ") : "Done for today";
}

// Called when a deck card is answered: once nothing is left for today, the
// day's Vocab tasks tick themselves off.
function completeVocabDeckTasks() {
  const counts = vocabDeckToday();
  if (!counts || !counts.studiedToday || counts.due || counts.learn || counts.new) return;
  const today = localDateKey();
  tasksForDate(today)
    .filter((task) => task.type === "vocab" && taskResolution(task, today) === "pending")
    .forEach((task) => setTaskComplete(task.id, today, true, { method: "automatic", evidence: "Vocab deck done for today" }));
}

// What today's Kanji reviews and lessons come to, from the saved record. The
// course needs the Kanji feature, which loads on demand: the first render asks
// for it and draws again after.
let kanjiPlanRequested = false;
function kanjiDailyPlan() {
  if (!window.KanjiFoundation) {
    if (!kanjiPlanRequested) {
      kanjiPlanRequested = true;
      ensureKanjiFeature().then(renderDashboard).catch(() => {});
    }
    return null;
  }
  const srs = savedKanjiSrs();
  const now = Date.now();
  const plan = KanjiSrs.todaysPlan(KanjiSrs.courseFor(window.KanjiFoundation.ENTRIES), srs, now);
  const today = srs.log[KanjiSrs.dateKey(now)];
  return { ...plan, studiedToday: Boolean(today && (today.reviews || today.lessons)), vacation: Boolean(srs.vacationSince) };
}

function kanjiPlanText(plan) {
  if (!plan) return "";
  if (plan.vacation) return "Kanji is on vacation";
  const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  if (plan.reviews && plan.lessons) return `${plural(plan.reviews, "review")}, then ${plural(plan.lessons, "lesson")}`;
  if (plan.reviews) return `${plural(plan.reviews, "review")} waiting`;
  if (plan.lessons) return `${plural(plan.lessons, "lesson")} left today`;
  return "Nothing waiting right now";
}

// Called by Kanji Home after a lesson batch or reviews end: once nothing is
// left for today, and something was done today, today's Kanji tasks tick off.
function completeKanjiDailyTasks() {
  const today = localDateKey();
  const plan = kanjiDailyPlan();
  if (!plan || plan.next !== "done" || !plan.studiedToday) return;
  tasksForDate(today)
    .filter((task) => task.type === "kanji" && task.kanjiMode !== "practice" && taskResolution(task, today) === "pending")
    .forEach((task) => setTaskComplete(task.id, today, true, { method: "automatic", evidence: "Kanji reviews and lessons done for today" }));
}

// The Grammar lesson a Grammar task leads to, for its meta line. The lessons
// load on demand, so the first render asks for them and draws again after.
let grammarPreviewRequested = false;
function grammarNextStepText() {
  const lessons = window.GrammarLessonsController;
  if (!lessons) {
    if (!grammarPreviewRequested) {
      grammarPreviewRequested = true;
      ensureGrammarLessonsFeature().then(renderDashboard).catch(() => {});
    }
    return "";
  }
  const next = lessons.nextStep();
  if (next.type === "lesson") return `Next: Lesson ${next.position}, ${next.title}`;
  if (next.type === "test") return `Next: the Unit ${next.unitNumber} test`;
  return "Every lesson is done";
}

// Today's tasks in the order they appear on the dashboard: the daily routine
// first, then the learner's own tasks.
function todaysTaskQueue(dateKey) {
  const tasks = tasksForDate(dateKey);
  return [
    ...tasks.filter(routinePresets.isRoutineTask),
    ...tasks.filter((task) => !routinePresets.isRoutineTask(task))
  ];
}

// The next task worth handing off to: the first still-unfinished, startable
// task for the day that is neither the one just completed nor already running.
function nextHandoffTask(completedTaskId, dateKey) {
  return todaysTaskQueue(dateKey).find((task) => (
    task.id !== completedTaskId
    && STARTABLE_TASK_TYPES.includes(task.type)
    && taskResolution(task, dateKey) === "pending"
    && activeAnkiSession?.taskId !== task.id
    && activeKanaTask?.taskId !== task.id
    && activeVocabTask?.taskId !== task.id
    && activeKanjiTask?.taskId !== task.id
  )) || null;
}

let pendingHandoff = null;
let handoffTimer = null;

function dismissHandoff() {
  pendingHandoff = null;
  clearTimeout(handoffTimer);
  handoffTimer = null;
  elements.taskHandoff.hidden = true;
}

// Offers the next planned task after one finishes, in place. Nothing navigates
// and no running practice is stopped: the learner chooses to move on or to keep
// going. Auto-clears after a while so a finished, ignored prompt never lingers.
function offerNextTask(completedTaskId, dateKey) {
  if (dateKey !== localDateKey()) return;
  const next = nextHandoffTask(completedTaskId, dateKey);
  const completed = todaysTaskQueue(dateKey).find((task) => task.id === completedTaskId);
  pendingHandoff = { task: next, completedTask: completed || null, completedTaskId, dateKey };
  elements.taskHandoffDone.textContent = completed ? `${completed.title} complete` : "Task complete";
  elements.taskHandoffNext.textContent = next
    ? `Next up: ${next.title}`
    : "All planned tasks are done for today.";
  elements.taskHandoffStart.hidden = !next;
  if (next) {
    elements.taskHandoffStart.textContent = ["kanji", "grammar"].includes(next.type) ? "Open" : "Start";
  }
  elements.taskHandoff.hidden = false;
  clearTimeout(handoffTimer);
  handoffTimer = window.setTimeout(dismissHandoff, 30000);
}

function makeTaskIcon(task, extraClass = "") {
  const icon = document.createElement("span");
  icon.className = `accountability-icon${extraClass ? ` ${extraClass}` : ""}`;
  const image = document.createElement("img");
  image.alt = "";
  if (task.type === "anki") {
    icon.classList.add("is-anki", "anki-brand-mark");
    image.className = "anki-app-icon";
    image.src = "../assets/icons/anki.png";
  } else if (task.type === "kana") {
    icon.classList.add("is-kana-blitz", "kana-blitz-mark");
    image.className = "kana-blitz-icon";
    image.src = "../assets/icons/kana-blitz.png";
  } else if (task.type === "vocab") {
    icon.classList.add("is-vocab");
    image.className = "vocab-app-icon";
    image.src = "../assets/icons/vocab.png";
  } else if (task.type === "kanji") {
    icon.classList.add("is-kanji", "kanji-brand-mark");
    image.className = "kanji-app-icon";
    image.src = "../assets/icons/kanji.png";
  } else if (task.type === "grammar") {
    icon.classList.add("is-grammar", "grammar-brand-mark");
    image.className = "grammar-app-icon";
    image.src = "../assets/icons/grammar.png";
  } else {
    icon.classList.add("is-general-study");
    image.className = "general-study-app-icon";
    image.src = "../assets/icons/general-study.png";
  }
  icon.append(image);
  return icon;
}

const STARTABLE_TASK_TYPES = ["kana", "vocab", "kanji", "grammar", "anki"];

// Small line icons for Today: drawn with the text colour, never filled.
const TODAY_ICON_PATHS = {
  check: "M5 12.5l4.2 4.2L19 7",
  more: "M5.5 12h.01M12 12h.01M18.5 12h.01",
  plus: "M12 5v14M5 12h14",
  chevron: "M9 6l6 6-6 6"
};

function todayIcon(name, className = "") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("class", `today-icon is-${name}${className ? ` ${className}` : ""}`);
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", TODAY_ICON_PATHS[name]);
  svg.append(path);
  return svg;
}

function todayNode(tag, className = "", text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null) node.textContent = text;
  return node;
}

// Whether a task's practice is running now, and whether another one is (which
// keeps Start from launching a second session).
function taskRunState(task) {
  const running = task.type === "anki"
    ? activeAnkiSession?.taskId === task.id
    : task.type === "vocab"
      ? activeVocabTask?.taskId === task.id
      : task.type === "kana"
        ? activeKanaTask?.taskId === task.id
        : task.type === "kanji"
          ? activeKanjiTask?.taskId === task.id
          : false;
  const anotherAnkiSessionRunning = Boolean(activeAnkiSession && !running);
  const anotherPracticeTaskRunning = Boolean(
    (task.type !== "kana" && activeKanaTask && !activeKanaTask.completed)
    || (task.type !== "vocab" && activeVocabTask && !activeVocabTask.completed)
    || (task.type !== "kanji" && activeKanjiTask && !activeKanjiTask.completed)
  );
  return { running, busy: anotherAnkiSessionRunning || anotherPracticeTaskRunning };
}

function formatDoneTime(timestamp) {
  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return "";
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// The short line under a finished task: when it was done, plus the amount
// when the evidence gives one ("Done at 12:15 · 11 min"). The full evidence
// stays in the tooltip.
function describeCompletion(task, dateKey, logEntry, targetHint) {
  const detail = accountability.completionDetails[completionKey(task.id, dateKey)];
  const time = formatDoneTime(detail?.completedAt);
  const parts = [time ? `Done at ${time}` : "Done"];
  const evidence = String(detail?.evidence || "");
  const minutes = evidence.match(/^(\d+) active minutes/);
  const cards = evidence.match(/^(\d+) unique cards/);
  if (detail?.source === "log" || (!detail && logbook.isLogMet(logEntry))) {
    parts.push(`logged ${describeLogProgress(task, logEntry) || targetHint || "the target"}`);
  } else if (minutes) {
    parts.push(`${minutes[1]} min`);
  } else if (cards) {
    parts.push(`${cards[1]} ${Number(cards[1]) === 1 ? "card" : "cards"}`);
  }
  if (detail?.method === "automatic") parts.push("ticked off for you");
  return { text: parts.join(" · "), title: evidence };
}

// One open task menu at a time. It closes on Escape, Tab, a click elsewhere,
// or when an item runs.
let openTaskMenu = null;

function closeTaskMenu({ restoreFocus = false } = {}) {
  if (!openTaskMenu) return;
  const { menu, button } = openTaskMenu;
  openTaskMenu = null;
  menu.hidden = true;
  menu.classList.remove("opens-up");
  button.setAttribute("aria-expanded", "false");
  button.closest(".accountability-task")?.classList.remove("has-open-menu");
  if (restoreFocus) button.focus();
}

function openTaskMenuFor(button, menu) {
  closeTaskMenu();
  menu.hidden = false;
  button.setAttribute("aria-expanded", "true");
  button.closest(".accountability-task")?.classList.add("has-open-menu");
  openTaskMenu = { button, menu };
  // Opens upward when the page has no room below the button.
  const frame = elements.dashboardScroll.getBoundingClientRect();
  const below = frame.bottom - button.getBoundingClientRect().bottom;
  menu.classList.toggle("opens-up", below < menu.offsetHeight + 12);
  menu.querySelector('[role="menuitem"]')?.focus();
}

function handleTaskMenuKeydown(event) {
  const items = [...event.currentTarget.querySelectorAll('[role="menuitem"]')];
  const index = items.indexOf(document.activeElement);
  let target = null;
  if (event.key === "ArrowDown") target = items[(index + 1) % items.length];
  else if (event.key === "ArrowUp") target = items[(index - 1 + items.length) % items.length];
  else if (event.key === "Home") target = items[0];
  else if (event.key === "End") target = items[items.length - 1];
  else if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeTaskMenu({ restoreFocus: true });
    return;
  } else if (event.key === "Tab") {
    closeTaskMenu();
    return;
  } else return;
  event.preventDefault();
  target?.focus();
}

document.addEventListener("pointerdown", (event) => {
  if (!openTaskMenu) return;
  if (openTaskMenu.menu.contains(event.target) || openTaskMenu.button.contains(event.target)) return;
  closeTaskMenu();
});

// After an action redraws the list, focus returns to the same task's menu
// button, or to the list heading when the task left the day.
function focusTaskAfterRender(taskId) {
  const row = [...elements.dashboardTaskList.querySelectorAll(".accountability-task")]
    .find((node) => node.dataset.taskId === taskId);
  (row?.querySelector(".task-more") || elements.taskListTitle).focus?.({ preventScroll: false });
}

function makeTaskMenuItem(className, label, handler, { ariaLabel = "", keepTask = true, taskId = "" } = {}) {
  const item = todayNode("button", className, label);
  item.type = "button";
  item.setAttribute("role", "menuitem");
  item.tabIndex = -1;
  if (ariaLabel) item.setAttribute("aria-label", ariaLabel);
  item.addEventListener("click", () => {
    const wasOpen = Boolean(openTaskMenu);
    closeTaskMenu();
    handler();
    if (wasOpen && keepTask && taskId) focusTaskAfterRender(taskId);
  });
  return item;
}

function makeDashboardTask(task, dateKey, options = {}) {
  const { reorderable = false, groupIds = [], upNext = false } = options;
  const isToday = dateKey === localDateKey();
  const logEntry = accountability.logs[completionKey(task.id, dateKey)];
  const completed = taskIsDone(task, dateKey);
  const resolution = taskResolution(task, dateKey);
  const setAside = resolution === "skipped" || resolution === "rescheduled";
  const row = document.createElement("article");
  row.className = `accountability-task${completed ? " is-complete" : ""}${setAside ? " is-set-aside" : ""}${reorderable ? " is-reorderable" : ""}${upNext ? " is-up-next" : ""}`;
  row.dataset.taskId = task.id;
  if (reorderable) attachTaskReorder(row, task, groupIds);

  const checkbox = document.createElement("label");
  checkbox.className = "accountability-checkbox";
  const checkboxInput = document.createElement("input");
  checkboxInput.type = "checkbox";
  checkboxInput.checked = completed;
  checkboxInput.setAttribute("aria-label", `Mark ${task.title} complete`);
  checkboxInput.addEventListener("change", () => {
    if (checkboxInput.checked) {
      setTaskComplete(task.id, dateKey, true, {
        method: "manual",
        evidence: "Checked off manually."
      });
    } else {
      undoTaskCompletion(task, dateKey);
    }
  });
  const checkmark = document.createElement("span");
  checkmark.className = "accountability-checkmark";
  checkmark.append(todayIcon("check"));
  checkbox.append(checkboxInput, checkmark);

  const icon = makeTaskIcon(task);

  const copy = todayNode("div", "accountability-copy");
  const title = todayNode("strong", "", task.title);
  if (upNext) title.append(todayNode("span", "task-up-next-badge", "Up next"));
  if (task.autoGenerated) title.append(todayNode("span", "task-suggested-badge", "Suggested"));
  const meta = document.createElement("span");
  const targetHint = task.log && Number(task.log.target) > 0
    ? `Goal: ${task.log.target} ${pluralizeUnit(task.log.unit, task.log.target)}`
    : null;
  const baseMeta = describeLogProgress(task, logEntry) || targetHint || taskMeta(task);
  if (completed) {
    const done = describeCompletion(task, dateKey, logEntry, targetHint);
    meta.textContent = done.text;
    if (done.title) meta.title = done.title;
  } else if (setAside) {
    meta.textContent = describeDisposition(task, dateKey, resolution);
  } else if (task.type === "grammar" && isToday) {
    const next = grammarNextStepText();
    meta.textContent = next ? `${baseMeta} · ${next}` : baseMeta;
  } else if (task.type === "vocab" && isToday) {
    // Today's line says what the deck has waiting.
    const deck = vocabDeckText(vocabDeckToday());
    meta.textContent = deck ? baseMeta.replace("Today's cards", deck) : baseMeta;
  } else if (task.type === "kanji" && task.kanjiMode !== "practice" && isToday) {
    // Today's line says what is actually waiting in place of the general rule.
    const plan = kanjiPlanText(kanjiDailyPlan());
    meta.textContent = plan ? baseMeta.replace("Reviews, then lessons", plan) : baseMeta;
  } else {
    meta.textContent = baseMeta;
  }
  copy.append(title, meta);

  // A slim progress bar under the copy for any task carrying a log target, so
  // partial credit is visible at a glance and not just in the meta text.
  if (task.log && !completed) {
    const ratio = logbook.logRatio(logEntry);
    if (ratio > 0) {
      const track = todayNode("div", "task-log-track");
      const fill = document.createElement("span");
      fill.style.width = `${Math.round(ratio * 100)}%`;
      track.append(fill);
      copy.append(track);
    }
  }

  const actions = todayNode("div", "accountability-actions");
  if (STARTABLE_TASK_TYPES.includes(task.type) && isToday && !completed && !setAside) {
    const { running, busy } = taskRunState(task);
    const start = todayNode("button", `task-start${upNext || running ? "" : " is-quiet"}`);
    start.type = "button";
    start.textContent = running
      ? task.type === "anki" ? "Running" : "Resume"
      : busy ? "Busy" : task.type === "grammar" || task.type === "vocab" || (task.type === "kanji" && task.kanjiMode !== "practice") ? "Open" : "Start";
    start.disabled = busy || (running && task.type === "anki");
    start.setAttribute("aria-label", `${start.textContent} ${task.title}`);
    start.addEventListener("click", () => {
      if (running && task.type === "vocab") resumeVocabAccountabilityTask();
      else if (running && task.type === "kana") resumeKanaAccountabilityTask();
      else if (running && task.type === "kanji") resumeKanjiAccountabilityTask();
      else startTask(task, dateKey);
    });
    actions.append(start);
  }

  // Everything else lives in the task's menu: notes, logging, moving the task
  // to tomorrow, skipping it, undo and editing.
  const menuId = `taskMenu-${task.id.replace(/[^\w-]/g, "")}`;
  const more = todayNode("button", "task-more");
  more.type = "button";
  more.setAttribute("aria-label", `More for ${task.title}`);
  more.setAttribute("aria-haspopup", "menu");
  more.setAttribute("aria-expanded", "false");
  more.setAttribute("aria-controls", menuId);
  more.append(todayIcon("more"));
  const menu = todayNode("div", "task-menu");
  menu.id = menuId;
  menu.hidden = true;
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", task.title);
  menu.addEventListener("keydown", handleTaskMenuKeydown);
  more.addEventListener("click", () => {
    if (openTaskMenu?.menu === menu) closeTaskMenu();
    else openTaskMenuFor(more, menu);
  });
  more.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" && menu.hidden) {
      event.preventDefault();
      openTaskMenuFor(more, menu);
    }
  });

  let notesPanel = null;
  const item = (className, label, handler, extra = {}) => makeTaskMenuItem(className, label, handler, { taskId: task.id, ...extra });
  if (task.notes) {
    notesPanel = todayNode("div", "accountability-notes", task.notes);
    notesPanel.id = `${menuId}-notes`;
    notesPanel.hidden = true;
    const notesToggle = item("task-notes-toggle", "Show notes", () => {
      const open = notesPanel.hidden;
      notesPanel.hidden = !open;
      notesToggle.textContent = open ? "Hide notes" : "Show notes";
      notesToggle.classList.toggle("is-open", open);
      notesToggle.setAttribute("aria-label", `${open ? "Hide" : "Show"} notes for ${task.title}`);
      requestAnimationFrame(updateDashboardScrollbar);
    }, { ariaLabel: `Show notes for ${task.title}` });
    notesToggle.setAttribute("aria-controls", notesPanel.id);
    menu.append(notesToggle);
  }
  // A Log item on any task carrying a target, so quantities (minutes, cards,
  // pages) are recorded instead of thrown away by a bare checkbox.
  if (task.log && isToday && !setAside) {
    menu.append(item("task-log", logbook.normaliseAmount(logEntry?.amount) > 0 ? "Update log" : "Log progress",
      () => openLogDialog(task, dateKey), { keepTask: false }));
  }
  // Moving and skipping turn an unchecked task into a deliberate choice
  // rather than a lingering failure; a set-aside task can be put back.
  if (isToday && !completed) {
    if (setAside) {
      menu.append(item("task-disposition task-restore", "Put back on today’s list",
        () => clearTaskDisposition(task.id, dateKey), { ariaLabel: `Restore ${task.title} to the plan` }));
    } else {
      menu.append(
        item("task-disposition task-move", "Move to tomorrow", () => rescheduleTask(task, dateKey),
          { ariaLabel: `Move ${task.title} to tomorrow` }),
        item("task-disposition task-skip", "Skip today", () => skipTask(task, dateKey),
          { ariaLabel: `Skip ${task.title} today` })
      );
    }
  }
  if (completed) {
    menu.append(item("task-disposition task-undo", "Mark as not done", () => undoTaskCompletion(task, dateKey),
      { ariaLabel: `Undo completion of ${task.title}` }));
  }
  menu.append(item("task-edit", "Edit task", () => openTaskEditor(task), { keepTask: false }));
  actions.append(more, menu);

  // The reorder handle (added by attachTaskReorder) is the row's first child, so
  // the rest of the row follows it.
  row.append(checkbox, icon, copy, actions);
  if (notesPanel) row.append(notesPanel);
  return row;
}

// Reassigns the group's own order slots to its tasks in the new sequence, so a
// reorder within one group never disturbs tasks in another.
function applyGroupReorder(orderedIds) {
  accountabilityStore.reorderTasks(orderedIds);
  saveAccountability();
  renderDashboard();
}

// Adds a drag handle and wires drag-and-drop reordering for a personal task row.
function attachTaskReorder(row, task, groupIds) {
  row.draggable = true;
  row.dataset.taskId = task.id;

  const reorder = document.createElement("div");
  reorder.className = "task-reorder";
  const grip = document.createElement("span");
  grip.className = "task-reorder-grip";
  grip.setAttribute("aria-hidden", "true");
  grip.textContent = "⠿";
  reorder.append(grip);

  row.addEventListener("dragstart", (event) => {
    event.dataTransfer.setData("text/plain", task.id);
    event.dataTransfer.effectAllowed = "move";
    row.classList.add("is-dragging");
  });
  row.addEventListener("dragend", () => row.classList.remove("is-dragging"));
  row.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    row.classList.add("is-drop-target");
  });
  row.addEventListener("dragleave", () => row.classList.remove("is-drop-target"));
  row.addEventListener("drop", (event) => {
    event.preventDefault();
    row.classList.remove("is-drop-target");
    const draggedId = event.dataTransfer.getData("text/plain");
    if (draggedId && draggedId !== task.id) applyGroupReorder(taskEngine.dropId(groupIds, draggedId, task.id));
  });

  row.prepend(reorder);
}

// Meta text that surfaces partial credit: "40 / 60 minutes" once anything is
// logged, rather than the generic goal text.
function describeLogProgress(task, logEntry) {
  if (!task.log) return null;
  const amount = logbook.normaliseAmount(logEntry?.amount);
  if (amount <= 0) return null;
  const target = Number(task.log.target) || 0;
  const unit = pluralizeUnit(task.log.unit || "done", target || amount);
  return target > 0 ? `${amount} / ${target} ${unit}` : `${amount} ${unit}`;
}

// "1 video" vs "2 videos": units that are already plural nouns (minutes, cards,
// pages) are left alone; anything singular gets an "s" appended unless the
// count itself is exactly 1.
function pluralizeUnit(unit, count) {
  if (!unit) return unit;
  if (unit.endsWith("s")) return unit;
  return count === 1 ? unit : `${unit}s`;
}

let logDialogTask = null;
let logDialogDateKey = null;

// Opens the amount entry dialog for a task's log. Pre-fills the current amount
// so "Update log" corrects a figure rather than starting over.
function openLogDialog(task, dateKey) {
  logDialogTask = task;
  logDialogDateKey = dateKey;
  const target = Number(task.log?.target) || 0;
  // "How many X" reads naturally in the plural regardless of the answer, so
  // fall back to a forced plural (count 2) when there is no target to pluralize by.
  const unit = pluralizeUnit(task.log?.unit || "amount", target || 2);
  const current = logbook.normaliseAmount(accountability.logs[completionKey(task.id, dateKey)]?.amount);
  elements.logDialogTitle.textContent = task.title;
  elements.logDialogHint.textContent = target > 0
    ? `How many ${unit}? Today’s target is ${target}. Log what you actually did; partial counts.`
    : `How many ${unit} did you do?`;
  elements.logAmountLabel.textContent = unit.charAt(0).toUpperCase() + unit.slice(1);
  elements.logAmount.value = current > 0 ? String(current) : "";
  elements.logAmount.max = "";
  if (typeof elements.logDialog.showModal === "function") elements.logDialog.showModal();
  requestAnimationFrame(() => elements.logAmount.focus());
}

function saveLogFromDialog() {
  if (!logDialogTask) return;
  const task = logDialogTask;
  const dateKey = logDialogDateKey;
  const amount = logbook.normaliseAmount(elements.logAmount.value);
  const key = completionKey(task.id, dateKey);
  const wasMet = logbook.isLogMet(accountability.logs[key]);
  if (amount > 0) {
    accountabilityStore.setLog(key, logbook.makeLogEntry(amount, task.log?.unit, task.log?.target, Date.now()));
  } else {
    accountabilityStore.clearLog(key);
  }
  logDialogTask = null;
  logDialogDateKey = null;
  const nowMet = logbook.isLogMet(accountability.logs[key]);
  if (nowMet) {
    const target = Number(task.log?.target) || amount;
    setTaskComplete(task.id, dateKey, true, {
      method: "automatic",
      source: "log",
      evidence: `Logged ${amount} of ${target} ${pluralizeUnit(task.log?.unit || "item", target)}.`
    });
  } else if (wasMet && accountability.completionDetails[key]?.source === "log") {
    setTaskComplete(task.id, dateKey, false);
  } else {
    saveAccountability();
    renderDashboard();
  }
}
// "Do a bit more" opens the quick-add tiles under a finished day. It closes
// again when the learner moves to another day.
let dashboardQuickAddOpen = false;

function selectDashboardDate(dateKey) {
  if (dateKey === selectedDashboardDate) return;
  selectedDashboardDate = dateKey;
  dashboardQuickAddOpen = false;
  closeTaskMenu();
  renderDashboard();
}

// How a day went, for its cell in the week strip: every active task done, some
// done, none done on a past day, still planned, or no tasks at all. Skipped
// and moved tasks are deliberate, so they never count against a day.
function dayStatus(dateKey, today) {
  const tasks = collectTasksForDate(dateKey);
  if (!tasks.length) return { state: "none", ratio: 0 };
  const active = tasks.map((task) => taskResolution(task, dateKey))
    .filter((resolution) => resolution !== "skipped" && resolution !== "rescheduled");
  if (!active.length) return { state: "none", ratio: 0 };
  const done = active.filter((resolution) => resolution === "done").length;
  const ratio = done / active.length;
  if (done === active.length) return { state: "done", ratio };
  if (dateKey > today) return { state: "planned", ratio };
  if (dateKey === today || done > 0) return { state: "partial", ratio };
  return { state: "missed", ratio };
}

const DAY_STATUS_TEXT = {
  done: "all done",
  partial: "partly done",
  planned: "tasks planned",
  missed: "not done",
  none: "nothing planned"
};

function weekStartKey(dateKey) {
  return shiftDateKey(dateKey, -((dateFromKey(dateKey).getDay() + 6) % 7));
}

function renderWeekStrip(today) {
  const start = weekStartKey(selectedDashboardDate);
  const keys = Array.from({ length: 7 }, (_, index) => shiftDateKey(start, index));
  const first = dateFromKey(keys[0]);
  const last = dateFromKey(keys[6]);
  const showYear = keys[0].slice(0, 4) !== today.slice(0, 4) || keys[6].slice(0, 4) !== today.slice(0, 4);
  const format = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: showYear ? "numeric" : undefined });
  elements.dashboardDateLabel.textContent = typeof format.formatRange === "function"
    ? format.formatRange(first, last)
    : `${format.format(first)} to ${format.format(last)}`;

  elements.dashboardWeekDays.replaceChildren(...keys.map((dateKey) => {
    const date = dateFromKey(dateKey);
    const status = dayStatus(dateKey, today);
    const selected = dateKey === selectedDashboardDate;
    const cell = todayNode("button", `dashboard-day is-${status.state}${selected ? " is-selected" : ""}${dateKey === today ? " is-today" : ""}${dateKey > today ? " is-future" : ""}`);
    cell.type = "button";
    cell.dataset.date = dateKey;
    cell.tabIndex = selected ? 0 : -1;
    cell.setAttribute("aria-pressed", String(selected));
    if (dateKey === today) cell.setAttribute("aria-current", "date");
    const longDate = date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
    cell.setAttribute("aria-label", `${dateKey === today ? "Today, " : ""}${longDate}, ${DAY_STATUS_TEXT[status.state]}`);
    const mark = todayNode("span", "dashboard-day-mark");
    mark.setAttribute("aria-hidden", "true");
    if (status.state === "done") mark.append(todayIcon("check"));
    if (status.state === "partial") mark.style.setProperty("--day-progress", `${Math.round(status.ratio * 360)}deg`);
    cell.append(
      todayNode("span", "dashboard-day-name", dateKey === today ? "Today" : date.toLocaleDateString(undefined, { weekday: "short" })),
      todayNode("strong", "dashboard-day-number", String(date.getDate())),
      mark
    );
    cell.addEventListener("click", () => selectDashboardDate(dateKey));
    return cell;
  }));
}

// Arrow keys move between the days of the strip; Enter or Space opens one.
elements.dashboardWeekDays.addEventListener("keydown", (event) => {
  const cells = [...elements.dashboardWeekDays.querySelectorAll(".dashboard-day")];
  const index = cells.indexOf(document.activeElement);
  if (index === -1) return;
  let target = null;
  if (event.key === "ArrowRight") target = cells[Math.min(cells.length - 1, index + 1)];
  else if (event.key === "ArrowLeft") target = cells[Math.max(0, index - 1)];
  else if (event.key === "Home") target = cells[0];
  else if (event.key === "End") target = cells[cells.length - 1];
  else return;
  event.preventDefault();
  cells.forEach((cell) => { cell.tabIndex = cell === target ? 0 : -1; });
  target.focus();
});

// The same streak Profile shows: days in a row with a finished practice
// session or a completed Today task, where yesterday still counts until today
// ends. Vocab and Kanji history is read from storage when those sections have
// not loaded yet.
function todayStreakDays(today) {
  const vocabSessions = vocabData?.foundation?.sessions ?? loadJson(VOCAB_PRACTICE_KEY, null)?.foundation?.sessions;
  const kanjiSessions = loadJson(KANJI_PRACTICE_KEY, null)?.sessions;
  const practices = [
    { name: "Kana Practice", sessions: kanaHistory.sessions },
    { name: "Vocabulary Practice", sessions: vocabSessions },
    { name: "Kanji Practice", sessions: kanjiSessions },
    { name: "Grammar Lessons", sessions: grammarPracticeData.sessions },
    { name: "Anki Review", sessions: ankiStats.sessions },
    { name: "Kanji Lessons and Reviews", sessions: KanjiSrs.studyDays(savedKanjiSrs()) }
  ].map((practice) => ({ ...practice, sessions: Array.isArray(practice.sessions) ? practice.sessions : [] }));
  const evidence = profileInsights.collectEvidence({
    practices,
    completions: accountability.completions,
    completionDetails: accountability.completionDetails
  });
  return profileInsights.consistencySummary(evidence, today).streakDays;
}

function dayHeading(dateKey, today) {
  const difference = Math.round((dateFromKey(dateKey) - dateFromKey(today)) / 86400000);
  if (difference === 0) return "today";
  if (difference === 1) return "tomorrow";
  if (difference === -1) return "yesterday";
  return dateFromKey(dateKey).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
}

function renderDashboard() {
  settleFinishedTimedSessions();
  const today = localDateKey();
  const dateKey = selectedDashboardDate;
  const isToday = dateKey === today;
  const isPast = dateKey < today;
  const tasks = collectTasksForDate(dateKey);
  const resolutionOf = (task) => taskResolution(task, dateKey);
  const doneTasks = tasks.filter((task) => resolutionOf(task) === "done");
  const setAsideTasks = tasks.filter((task) => resolutionOf(task) === "skipped" || resolutionOf(task) === "rescheduled");
  const pendingTasks = tasks.filter((task) => resolutionOf(task) === "pending");
  // Skipped and moved tasks are deliberate choices, so they leave the active
  // count rather than dragging completion down like a missed task.
  const activeCount = tasks.length - setAsideTasks.length;
  const percent = activeCount ? Math.round(doneTasks.length / activeCount * 100) : 0;
  const allDone = isToday && activeCount > 0 && doneTasks.length === activeCount;
  if (!allDone) dashboardQuickAddOpen = false;

  elements.dashboardFullDate.textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
  renderWeekStrip(today);
  const streak = todayStreakDays(today);

  // The finished-day banner, with the streak when there is one to keep going.
  elements.dashboardDone.hidden = !allDone;
  if (allDone) {
    elements.dashboardDoneTitle.textContent = streak >= 2 ? `That’s ${streak} days in a row.` : "Nice work today.";
    const minutes = taskEngine.remainingWorkEstimate(doneTasks).minutes;
    const rounded = minutes >= 15 ? Math.round(minutes / 5) * 5 : minutes;
    elements.dashboardDoneSummary.textContent = `${doneTasks.length} ${doneTasks.length === 1 ? "task" : "tasks"}, about ${taskEngine.formatDurationMinutes(rounded)} of Japanese. Come back tomorrow to keep it going.`;
    elements.dashboardDoMore.setAttribute("aria-expanded", String(dashboardQuickAddOpen));
  }

  // The card heading: the day, how much is done, and roughly what is left.
  const heading = dayHeading(dateKey, today);
  elements.taskListTitle.textContent = allDone
    ? "Done today"
    : isToday ? "Today’s tasks"
      : ["tomorrow", "yesterday"].includes(heading) ? `${heading[0].toUpperCase()}${heading.slice(1)}’s tasks`
        : `Tasks for ${heading}`;
  elements.dashboardTaskHeader.hidden = !tasks.length;
  elements.dashboardTaskHeader.classList.toggle("is-all-done", allDone);
  const setAsideNote = setAsideTasks.length ? ` · ${setAsideTasks.length} set aside` : "";
  if (allDone) {
    elements.dashboardProgressText.textContent = `${doneTasks.length} of ${activeCount} done`;
    elements.taskListHint.textContent = `${setAsideNote} · Undo is in each task’s menu`;
  } else if (!activeCount) {
    elements.dashboardProgressText.textContent = "Nothing left to do";
    elements.taskListHint.textContent = setAsideNote;
  } else {
    elements.dashboardProgressText.textContent = `${doneTasks.length} of ${activeCount} done`;
    const remaining = isToday ? taskEngine.describeRemainingWork(taskEngine.remainingWorkEstimate(pendingTasks)) : null;
    elements.taskListHint.textContent = `${setAsideNote}${remaining ? ` · ${remaining.charAt(0).toLowerCase()}${remaining.slice(1)}` : ""}`;
  }
  elements.dashboardProgressBar.style.width = `${percent}%`;

  closeTaskMenu();
  elements.dashboardTaskList.replaceChildren();
  if (!tasks.length) {
    elements.dashboardTaskList.append(makeDashboardEmpty(dateKey, today));
  } else {
    // One To do list: the daily routine keeps its preset order first, then the
    // learner's own tasks, which can be reordered on today. Up next is the
    // first task Start can open.
    const queue = [
      ...pendingTasks.filter(routinePresets.isRoutineTask),
      ...pendingTasks.filter((task) => !routinePresets.isRoutineTask(task))
    ];
    const upNextId = isToday
      ? queue.find((task) => STARTABLE_TASK_TYPES.includes(task.type) && !taskRunState(task).busy)?.id || ""
      : "";
    const personalIds = queue.filter((task) => !routinePresets.isRoutineTask(task)).map((task) => task.id);
    appendTaskGroup("To do", queue, dateKey, {
      reorderable: (task) => isToday && !routinePresets.isRoutineTask(task),
      groupIds: personalIds,
      upNextId
    });
    appendTaskGroup("Set aside", setAsideTasks, dateKey);
    appendTaskGroup("Done", doneTasks, dateKey, { headless: allDone && !setAsideTasks.length });
    if (allDone && dashboardQuickAddOpen) elements.dashboardTaskList.append(makeQuickAdd(dateKey, { title: "Add something quick" }));
    else if (!isPast && !pendingTasks.length && !allDone) elements.dashboardTaskList.append(makeQuickAdd(dateKey, { title: "Add something" }));
  }
  requestAnimationFrame(updateDashboardScrollbar);
}

// A labelled group of task rows ("To do · 2"). Empty groups are left out so no
// blank section remains.
function appendTaskGroup(label, groupTasks, dateKey, { reorderable = () => false, groupIds = [], upNextId = "", headless = false } = {}) {
  if (!groupTasks.length) return;
  const column = todayNode("section", `task-group-column is-${label.toLowerCase().replace(/\s+/g, "-")}-group`);
  column.classList.toggle("is-completed-group", label === "Done");
  const titleId = `taskGroup-${label.toLowerCase().replace(/\s+/g, "-")}`;
  column.setAttribute("aria-labelledby", headless ? "taskListTitle" : titleId);
  if (!headless) {
    const header = todayNode("h3", "task-group-header");
    header.id = titleId;
    header.append(todayNode("span", "task-group-title", label), todayNode("span", "task-group-count", String(groupTasks.length)));
    column.append(header);
  }
  groupTasks.forEach((task) => column.append(makeDashboardTask(task, dateKey, {
    reorderable: reorderable(task),
    groupIds,
    upNext: task.id === upNextId
  })));
  elements.dashboardTaskList.append(column);
}

// Adds a template as a one-time task on the chosen day, at the end of the
// learner's own tasks.
function addTaskFromTemplate(template, dateKey) {
  const task = taskEngine.taskFromTemplate(template, dateKey, { repeat: "none" });
  // The short name, the same one the task dialog fills in.
  task.title = template.label;
  task.order = accountability.tasks.reduce((max, item) => Math.max(max, Number(item.order) || 0), -1) + 1;
  accountabilityStore.addTasks([task]);
  saveAccountability();
  dashboardQuickAddOpen = false;
  renderDashboard();
  focusTaskAfterRender(task.id);
}

function makeQuickAdd(dateKey, { title = "" } = {}) {
  const today = localDateKey();
  const when = dayHeading(dateKey, today);
  const section = todayNode("section", "dashboard-quick-add");
  section.id = "dashboardQuickAdd";
  if (title) {
    const heading = todayNode("h3", "task-group-header", null);
    heading.id = "dashboardQuickAddTitle";
    heading.append(todayNode("span", "task-group-title", title));
    section.setAttribute("aria-labelledby", heading.id);
    section.append(heading);
  } else {
    section.setAttribute("aria-label", "Quick add");
  }
  const grid = todayNode("div", "dashboard-quick-grid");
  taskEngine.TASK_TEMPLATES.filter((template) => taskTypeShown(template.type)).forEach((template) => {
    const tile = todayNode("button", "dashboard-quick-tile");
    tile.type = "button";
    tile.dataset.template = template.id;
    tile.setAttribute("aria-label", `Add ${template.label} to ${when}`);
    const copy = todayNode("span", "dashboard-quick-copy");
    copy.append(todayNode("strong", "", template.label), todayNode("span", "", template.summary || ""));
    const plus = todayNode("span", "dashboard-quick-plus");
    plus.append(todayIcon("plus"));
    tile.append(makeTaskIcon(template), copy, plus);
    tile.addEventListener("click", () => addTaskFromTemplate(template, dateKey));
    grid.append(tile);
  });
  const own = todayNode("button", "dashboard-quick-tile is-own");
  own.type = "button";
  own.dataset.template = "own";
  const ownCopy = todayNode("span", "dashboard-quick-copy");
  ownCopy.append(todayNode("strong", "", "Your own task"), todayNode("span", "", "Name it, set a goal"));
  own.append(ownCopy, todayIcon("chevron", "dashboard-quick-chevron"));
  own.addEventListener("click", () => openTaskEditor());
  grid.append(own);
  section.append(grid);
  return section;
}

function makeDashboardEmpty(dateKey, today) {
  const isPast = dateKey < today;
  const when = dayHeading(dateKey, today);
  const empty = todayNode("div", "dashboard-empty");
  const intro = todayNode("div", "dashboard-empty-intro");
  const icon = todayNode("img", "dashboard-empty-icon");
  icon.src = "../assets/icons/dashboard.png";
  icon.alt = "";
  const title = todayNode("strong", "", isPast
    ? "Nothing was planned for this day"
    : dateKey === today ? "Nothing planned for today" : `Nothing planned for ${when} yet`);
  const copy = todayNode("p", "", isPast
    ? "Pick another day in the week above, or plan one with Add task."
    : "Add a task in one click, or set up a daily routine so each day fills itself.");
  intro.append(icon, title, copy);
  empty.append(intro);
  if (isPast) return empty;
  empty.append(makeQuickAdd(dateKey));
  if (!accountability.routine) {
    const banner = todayNode("div", "dashboard-routine-banner");
    const bannerCopy = todayNode("div", "dashboard-routine-copy");
    bannerCopy.append(todayNode("strong", "", "Same tasks every day?"), todayNode("span", "", "Set up a routine once and it’s ready each morning."));
    const setUp = todayNode("button", "button button-secondary dashboard-routine-button", "Set up a routine");
    setUp.type = "button";
    setUp.addEventListener("click", () => showView("settings"));
    banner.append(bannerCopy, setUp);
    empty.append(banner);
  }
  return empty;
}

// The task editor's "What" tiles. They drive the hidden #taskType select, so
// the saved task shape is unchanged.
const TASK_TYPE_CHOICES = [
  { type: "kana", label: "Kana drill" },
  { type: "anki", label: "Anki cards" },
  { type: "vocab", label: "Vocab" },
  { type: "grammar", label: "Grammar" },
  { type: "kanji", label: "Kanji" },
  { type: "general", label: "Other" }
];
const TASK_GOAL_PRESETS = [5, 10, 15, 30];

// The name and notes a tile filled in. Picking another type replaces them only
// while the learner has left them as they were.
let taskFormAutofill = { title: "", notes: "" };
// Whether the goal uses the "Other" minutes field instead of a preset chip.
let taskDurationCustom = false;

function setRadioChips(container, isChecked) {
  const chips = [...container.querySelectorAll('[role="radio"]')];
  const checked = chips.find(isChecked) || null;
  chips.forEach((chip) => {
    const on = chip === checked;
    chip.setAttribute("aria-checked", String(on));
    chip.classList.toggle("is-selected", on);
    chip.tabIndex = on || (!checked && chip === chips[0]) ? 0 : -1;
  });
}

// Arrow keys move the choice within a chip or tile group, like radio buttons.
function handleRadioChipKeys(event) {
  const group = event.currentTarget;
  const chips = [...group.querySelectorAll('[role="radio"]')].filter((chip) => !chip.hidden);
  const index = chips.indexOf(document.activeElement);
  if (index === -1) return;
  let target = null;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") target = chips[(index + 1) % chips.length];
  else if (event.key === "ArrowLeft" || event.key === "ArrowUp") target = chips[(index - 1 + chips.length) % chips.length];
  else if (event.key === "Home") target = chips[0];
  else if (event.key === "End") target = chips[chips.length - 1];
  else return;
  event.preventDefault();
  target.click();
  target.focus();
}

function renderTaskTypeTiles() {
  // The Anki tile only shows while Anki is on (Settings › Connections), the
  // Kana drill tile while Kana is shown (taskTypeShown).
  const update = () => elements.taskTypeTiles.querySelectorAll(".task-type-tile").forEach((tile) => { tile.hidden = !taskTypeShown(tile.dataset.type); });
  if (elements.taskTypeTiles.childElementCount) return update();
  elements.taskTypeTiles.append(...TASK_TYPE_CHOICES.map((choice) => {
    const tile = todayNode("button", "task-type-tile");
    tile.type = "button";
    tile.dataset.type = choice.type;
    tile.setAttribute("role", "radio");
    tile.append(makeTaskIcon({ type: choice.type }), todayNode("span", "", choice.label));
    tile.addEventListener("click", () => chooseTaskType(choice.type));
    return tile;
  }));
  update();
}

function applyTypeDefaults(type) {
  const template = taskEngine.templateForType(type);
  const name = elements.taskName.value.trim();
  const notes = elements.taskNotes.value.trim();
  const nameUntouched = !name || name === taskFormAutofill.title;
  const notesUntouched = !notes || notes === taskFormAutofill.notes;
  const nextTitle = template?.label || "";
  const nextNotes = template?.notes || "";
  if (nameUntouched) elements.taskName.value = nextTitle;
  if (notesUntouched) elements.taskNotes.value = nextNotes;
  taskFormAutofill = {
    title: nameUntouched ? nextTitle : taskFormAutofill.title,
    notes: notesUntouched ? nextNotes : taskFormAutofill.notes
  };
  if (template?.type === "anki") elements.taskAnkiMode.value = template.ankiMode || "open";
  if (template?.type === "kanji") elements.taskKanjiMode.value = template.kanjiMode || "daily";
  if (Number.isFinite(template?.durationMinutes)) {
    elements.taskDuration.value = template.durationMinutes;
    taskDurationCustom = !TASK_GOAL_PRESETS.includes(template.durationMinutes);
  }
  setFieldError(elements.taskName, elements.taskNameError, false);
}

function chooseTaskType(type) {
  elements.taskType.value = type;
  if (!editingTaskId) applyTypeDefaults(type);
  updateTaskTypeFields();
}

function syncDurationChips() {
  const minutes = Number(elements.taskDuration.value);
  if (!taskDurationCustom && !TASK_GOAL_PRESETS.includes(minutes)) taskDurationCustom = true;
  setRadioChips(elements.taskDurationField, (chip) => (
    taskDurationCustom ? chip.dataset.minutes === "other" : Number(chip.dataset.minutes) === minutes
  ));
  elements.taskDurationOther.hidden = !taskDurationCustom;
}

function syncNotesToggle() {
  const open = !elements.taskNotesField.hidden;
  elements.taskNotesToggle.hidden = open;
  elements.taskNotesToggle.setAttribute("aria-expanded", String(open));
  elements.taskNotesToggle.lastChild.textContent = elements.taskNotes.value.trim()
    ? " Show step-by-step notes"
    : " Add step-by-step notes";
}

function setTaskNotesOpen(open) {
  elements.taskNotesField.hidden = !open;
  syncNotesToggle();
}

// "Add to today", "Add to tomorrow", "Add to Tue 20 Oct" or "Save changes".
function updateTaskWhen() {
  const repeat = elements.taskRepeat.value;
  const dateKey = elements.taskDate.value;
  const valid = taskEngine.isValidDateKey(dateKey);
  setRadioChips(elements.taskRepeatChips, (chip) => chip.dataset.repeat === repeat);
  elements.taskDateLead.textContent = repeat === "none" ? "On" : "Starting";
  // New tasks offer Weekends; a task saved earlier as "every week" keeps its
  // chip while it is being edited.
  const weekly = elements.taskRepeatChips.querySelector('[data-repeat="weekly"]');
  weekly.hidden = repeat !== "weekly";
  weekly.textContent = valid
    ? `Every ${dateFromKey(dateKey).toLocaleDateString(undefined, { weekday: "long" })}`
    : "Every week";
  if (editingTaskId) {
    elements.saveTask.textContent = "Save changes";
    return;
  }
  const today = localDateKey();
  elements.saveTask.textContent = !valid || dateKey === today
    ? "Add to today"
    : dateKey === shiftDateKey(today, 1)
      ? "Add to tomorrow"
      : `Add to ${dateFromKey(dateKey).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}`;
}

function updateTaskTypeFields() {
  const type = elements.taskType.value;
  const isKana = type === "kana";
  const isVocab = type === "vocab";
  const isKanji = type === "kanji";
  const isAnki = type === "anki";
  const dailyKanji = isKanji && elements.taskKanjiMode.value !== "practice";
  // A Vocab task is the deck's cards for the day, with no timer.
  const timed = isKana || (isKanji && !dailyKanji);
  const timedAnki = isAnki && elements.taskAnkiMode.value === "limit";
  const countedAnki = isAnki && taskEngine.isAnkiCountMode(elements.taskAnkiMode.value);
  const newAnkiWords = elements.taskAnkiMode.value === "new-words";

  setRadioChips(elements.taskTypeTiles, (tile) => tile.dataset.type === type);
  elements.taskAnkiModeField.hidden = !isAnki;
  setRadioChips(elements.taskAnkiModeField, (chip) => chip.dataset.ankiMode === elements.taskAnkiMode.value);
  elements.taskKanjiModeField.hidden = !isKanji;
  setRadioChips(elements.taskKanjiModeField, (chip) => chip.dataset.kanjiMode === elements.taskKanjiMode.value);
  elements.taskGoalLabel.textContent = isAnki ? "Session" : "Goal";
  elements.taskDurationField.hidden = !(timed || timedAnki);
  elements.taskDuration.required = timed || timedAnki;
  elements.taskDurationLabel.textContent = timed ? "Practice goal" : "Stop after";
  syncDurationChips();
  elements.taskCardGoalField.hidden = !countedAnki;
  elements.taskCardGoal.required = countedAnki;
  elements.taskCardGoalUnit.textContent = newAnkiWords ? "new words" : "unique cards";
  elements.taskGoalNote.hidden = !(type === "grammar" || type === "general" || isVocab);
  elements.taskGoalNote.textContent = type === "grammar"
    ? "One lesson. Open takes you to your next lesson."
    : isVocab
      ? "Today's cards in the Skoura N5 deck: reviews first, then new words. Set new words a day in Vocab's cog."
      : "Tick it off yourself when you finish.";
  elements.taskCompletionRule.textContent = timed
    ? `Completion rule: the timer starts ${isKana ? "when you start a round" : "after you choose a practice set"}. It counts only while ${isKana ? "a Kana round is on screen" : "Kanji Practice is open"}, focused, and active. Inactivity, sleep, restarts, and time away are excluded. Reaching the goal checks off the task but does not stop practice.`
    : countedAnki
      ? newAnkiWords
        ? "Completion rule: AnkiConnect counts each word’s first study once. Skoura checks off the task when you reach the goal, or you can mark it done yourself."
        : "Completion rule: each distinct card reviewed after Start counts once through AnkiConnect. Skoura and Anki must remain running. Reaching the goal checks off the task automatically."
      : timedAnki
        ? "Completion rule: active computer time counts even while Skoura is in the system tray. Sleep and inactivity are excluded. Reaching the time goal checks off the task but does not close Anki."
        : isAnki
          ? "Completion rule: the session runs until you choose Done. Stopping the session early saves its history but does not check off the task."
          : dailyKanji
            ? "Completion rule: Open takes you to Kanji Home. The task ticks itself off once your reviews are done and today's lessons are taken."
          : isVocab
            ? "Completion rule: Open takes you to the Skoura N5 deck. The task ticks itself off once today's reviews and new words are done."
          : type === "grammar"
            ? "Completion rule: Open takes you to your next Grammar lesson, never a locked one. Tick the task off when you finish."
            : "Completion rule: check this task off yourself, or meet its progress-log target when one is provided.";
  if (countedAnki) reportCardGoalSupport();
  requestAnimationFrame(updateTaskScrollbar);
}

function updateReminderRule() {
  elements.taskNotificationTime.disabled = !elements.taskNotificationEnabled.checked;
  elements.taskNotificationEnabled.closest(".task-reminder")?.classList.toggle("is-on", elements.taskNotificationEnabled.checked);
}

// Unique-card goals depend on the optional AnkiConnect add-on, so say up front whether
// it is actually answering rather than letting the session stall later. The
// note lives behind the goal's (i) button, which turns red when there is a problem.
async function reportCardGoalSupport() {
  const note = elements.taskCardGoalNote;
  const setWarning = (warning) => elements.taskCardGoalInfo.classList.toggle("is-warning", warning);
  if (!window.desktop?.ankiConnectProbe) {
    note.textContent = "Counting cards needs the desktop app.";
    setWarning(true);
    return;
  }
  note.textContent = "Checking for AnkiConnect…";
  setWarning(false);
  const probe = await window.desktop.ankiConnectProbe();
  if (elements.taskCardGoalField.hidden) return;
  setWarning(!probe?.available);
  note.textContent = probe?.available
    ? elements.taskAnkiMode.value === "new-words"
      ? "AnkiConnect is answering. First-time study counts once per Anki note."
      : "AnkiConnect is answering. Each distinct card counts once, even if Anki shows it again."
    : "AnkiConnect is not answering. Open Anki with the add-on installed, or mark the task done yourself.";
}

function openTaskEditor(task = null) {
  editingTaskId = task?.id || null;
  closeTaskMenu();
  elements.taskDialogTitle.textContent = task ? "Edit task" : "Add a task";
  elements.taskDialogIntro.textContent = task ? "Change anything, then save." : "Pick what to study, then when.";
  renderTaskTypeTiles();
  taskFormAutofill = { title: "", notes: "" };
  elements.taskName.value = task?.title || "";
  elements.taskNotes.value = task?.notes || "";
  // A new task starts on the first type Today shows.
  elements.taskType.value = task?.type || TASK_TYPE_CHOICES.find((choice) => taskTypeShown(choice.type)).type;
  // A new task on a past day would only ever show as missed, so it starts on
  // today instead.
  elements.taskDate.value = task?.date || (selectedDashboardDate < localDateKey() ? localDateKey() : selectedDashboardDate);
  elements.taskRepeat.value = task?.repeat || "none";
  elements.taskDuration.value = task?.durationMinutes || 10;
  taskDurationCustom = !TASK_GOAL_PRESETS.includes(Number(elements.taskDuration.value));
  elements.taskAnkiMode.value = task?.ankiMode || "open";
  elements.taskKanjiMode.value = task?.kanjiMode === "practice" ? "practice" : "daily";
  elements.taskCardGoal.value = task?.cardGoal || 20;
  elements.taskNotificationEnabled.checked = Boolean(task?.notificationEnabled);
  elements.taskNotificationTime.value = task?.notificationTime || "18:00";
  if (!task) applyTypeDefaults(elements.taskType.value);
  updateReminderRule();
  elements.taskTestReminderStatus.textContent = "";
  elements.deleteTask.hidden = !task;
  setFieldError(elements.taskName, elements.taskNameError, false);
  setFieldError(elements.taskDate, elements.taskDateError, false);
  setTaskNotesOpen(Boolean(task?.notes));
  updateTaskTypeFields();
  updateTaskWhen();
  elements.taskDialog.showModal();
  elements.taskForm.scrollTop = 0;
  requestAnimationFrame(updateTaskScrollbar);
  elements.taskName.focus();
}

function setFieldError(input, message, visible) {
  input.classList.toggle("is-invalid", visible);
  input.setAttribute("aria-invalid", String(visible));
  message.hidden = !visible;
}

function clearTaskFieldError(event) {
  if (event.currentTarget === elements.taskName) {
    setFieldError(elements.taskName, elements.taskNameError, false);
  } else {
    setFieldError(elements.taskDate, elements.taskDateError, false);
  }
}

function openDeleteTaskDialog() {
  const task = accountability.tasks.find((item) => item.id === editingTaskId);
  if (!task) return;
  elements.deleteTaskName.textContent = task.title;
  elements.deleteTaskDialog.showModal();
}

function closeDeleteTaskDialog() {
  if (elements.deleteTaskDialog.open) elements.deleteTaskDialog.close();
}

// A session pointing at a task that has left today's list would tick nothing,
// so deleting a task or retiring a routine task stops its running session.
function stopSessionsForTask(taskId) {
  if (activeAnkiSession?.taskId === taskId) stopAnkiSession();
  if (activeKanaTask?.taskId === taskId) cancelKanaAccountabilityTimer();
  if (activeVocabTask?.taskId === taskId) cancelVocabAccountabilityTimer();
  if (activeKanjiTask?.taskId === taskId) cancelKanjiAccountabilityTimer();
}

function deleteEditingTask() {
  const task = accountability.tasks.find((item) => item.id === editingTaskId);
  if (!task) return;
  stopSessionsForTask(task.id);
  accountabilityStore.deleteTask(task.id);
  saveAccountability();
  closeDeleteTaskDialog();
  closeTaskEditor();
  renderDashboard();
}

function closeTaskEditor() {
  elements.taskDialog.close();
  editingTaskId = null;
}

async function requestNotificationAccess() {
  if (window.desktop?.notify) return true;
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  return (await Notification.requestPermission()) === "granted";
}

function sendDesktopNotification(title, body) {
  if (window.desktop?.notify) {
    return window.desktop.notify(title, body);
  }
  if (!("Notification" in window) || Notification.permission !== "granted") return false;
  new Notification(title, { body });
  return true;
}

// Shared by the task editor and Settings so a learner can confirm reminders
// actually reach them before trusting a scheduled time. Reports back through a
// live-region node so the outcome is announced, not just shown.
async function sendTestReminder(statusNode) {
  if (statusNode) statusNode.textContent = "Sending a test reminder…";
  const allowed = await requestNotificationAccess();
  if (!allowed) {
    if (statusNode) {
      statusNode.textContent =
        "Notifications are not allowed yet. Enable them in your system settings, then try again.";
    }
    return false;
  }
  const shown = await sendDesktopNotification(
    "Skoura test reminder",
    "Reminders are working. This is how a task reminder will look."
  );
  if (statusNode) {
    statusNode.textContent =
      shown === false
        ? "Your system reported notifications are turned off for Skoura."
        : "Sent. Look for the notification from Skoura.";
  }
  return shown !== false;
}

let lastNotifiedPruneDate = null;

// The dedup map is keyed by date, so it grows by one entry per reminder per
// day forever unless something drops old entries. Runs at most once per day.
function pruneNotifiedHistory(today) {
  if (lastNotifiedPruneDate === today) return false;
  lastNotifiedPruneDate = today;
  const cutoff = localDateKey(new Date(Date.now() - 14 * 24 * 60 * 60 * 1000));
  return accountabilityStore.pruneNotifiedBefore(cutoff);
}

function checkScheduledNotifications() {
  const now = new Date();
  const today = localDateKey(now);
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const pruned = pruneNotifiedHistory(today);
  let changed = pruned;
  tasksForDate(today).forEach((task) => {
    if (!task.notificationEnabled || !task.notificationTime || task.notificationTime > time) return;
    const key = completionKey(task.id, today);
    if (accountability.completions[key] || logbook.isLogMet(accountability.logs[key])) return;
    // "Due or overdue" instead of an exact-minute equality means a reminder
    // crossed during sleep is delivered after resume rather than silently lost.
    const notifiedKey = `${task.id}::${today}::${task.notificationTime}`;
    if (accountability.notified[notifiedKey]) return;
    accountabilityStore.markNotified(notifiedKey);
    changed = true;
    sendDesktopNotification("Japanese study reminder", task.title);
  });
  if (changed) saveAccountability();
}

function formatClock(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

const ANKI_ORIGIN_TEXT = {
  opened: "Anki is open on this computer.",
  "launch-failed": "Anki is installed but would not open — start it yourself and keep this running.",
  remote: "Studying on your phone or another device."
};

async function refreshActivityState() {
  if (!window.desktop?.activityState) {
    lastActivityState = {
      idleSeconds: 0,
      windowVisible: !document.hidden,
      windowFocused: document.hasFocus()
    };
    return lastActivityState;
  }
  try {
    lastActivityState = await window.desktop.activityState();
  } catch {}
  return lastActivityState;
}

function activeTimerCanAdvance(kind, session, now = Date.now()) {
  if (systemSuspended) return false;
  if (kind === "anki") {
    if (session.origin === "remote") return true;
    return Number(lastActivityState.idleSeconds) < SYSTEM_IDLE_LIMIT_SECONDS;
  }
  if (kind === "vocab") {
    return (
      !elements.vocabView.hidden
      && vocabMode === "practice"
      && !elements.vocabPracticePage.hidden
      && document.hasFocus()
      && !document.querySelector("dialog[open]")
      && now - Number(session.lastActivityAt || 0) <= KANA_INACTIVITY_LIMIT_MS
    );
  }
  if (kind === "kanji") {
    return (
      !elements.kanjiView.hidden
      && !elements.kanjiPracticePage.hidden
      && document.hasFocus()
      && !document.querySelector("dialog[open]")
      && now - Number(session.lastActivityAt || 0) <= KANA_INACTIVITY_LIMIT_MS
    );
  }
  return (
    !elements.kanaView.hidden
    && !elements.kanaPracticePage.hidden
    && document.hasFocus()
    && !document.querySelector("dialog[open]")
    && now - Number(session.lastActivityAt || 0) <= KANA_INACTIVITY_LIMIT_MS
  );
}

function advanceActiveStudyTime(session, kind) {
  const now = Date.now();
  const elapsed = studyTimer.advance(session, activeTimerCanAdvance(kind, session, now), now);
  saveActiveSessions();
  return elapsed;
}

function notePracticeTaskActivity() {
  activeSessionStore.noteActivity(Date.now());
  saveActiveSessions();
}

document.addEventListener("pointerdown", notePracticeTaskActivity, { capture: true });
document.addEventListener("keydown", notePracticeTaskActivity, { capture: true });

function stopAnkiSession() {
  clearInterval(ankiSessionInterval);
  clearInterval(ankiCardPollInterval);
  ankiSessionInterval = null;
  ankiCardPollInterval = null;
  activeSessionStore.clear("anki");
  saveActiveSessions(true);
  elements.ankiSession.hidden = true;
  elements.ankiSession.classList.remove("is-complete");
  elements.ankiSessionCards.hidden = true;
  elements.ankiSessionDone.disabled = false;
  elements.ankiSessionCancel.disabled = false;
}

function renderAnkiSessionCards() {
  const session = activeAnkiSession;
  if (!session) return;
  const readout = elements.ankiSessionCards;

  if (!session.connectAvailable) {
    // Only worth saying anything when the session actually depends on it.
    readout.hidden = !session.cardGoal;
    if (session.cardGoal) readout.textContent = "waiting for AnkiConnect";
    return;
  }
  readout.hidden = false;
  readout.textContent = session.cardGoal
    ? `${ankiSessionCount(session)} / ${session.cardGoal} ${ankiSessionCountUnit(session)}`
    : `${session.reviewedCards} unique cards`;
}

function ankiSessionCount(session) {
  return session.countsNewWords ? session.reviewedNewWords : session.reviewedCards;
}

function ankiSessionCountUnit(session) {
  return session.countsNewWords ? "new words" : "unique cards";
}

// Poll once per interval for the active session, including new words when the
// task asks for them.
async function pollAnkiCards() {
  const session = activeAnkiSession;
  // One request at a time: a slow Anki must not collect a queue of overlapping
  // polls, each asking it for the same work.
  if (!session || ankiCardPollRunning || !window.desktop?.ankiConnectSessionUniqueCards) return;

  ankiCardPollRunning = true;
  let reading = null;
  try {
    reading = await window.desktop.ankiConnectSessionUniqueCards(session.startedAt, Date.now(), session.countsNewWords === true);
  } catch {
    // Handled below exactly like AnkiConnect being unavailable.
  } finally {
    ankiCardPollRunning = false;
  }
  // The session may have ended or been replaced while that request was in flight.
  if (activeAnkiSession !== session || session.completed) return;

  const countingResumed = activeSessionStore.recordAnkiCardReading(reading);
  if (!session.connectAvailable) {
    renderAnkiSessionCards();
    return;
  }
  if (countingResumed && session.cardGoal) {
    elements.ankiSessionStatus.textContent = `Counting ${ankiSessionCountUnit(session)} through AnkiConnect.`;
  }
  saveActiveSessions();
  renderAnkiSessionCards();

  if (session.cardGoal && ankiSessionCount(session) >= session.cardGoal) {
    completeAnkiSession("cards");
  }
}

// Elapsed time is accumulated only while the computer is active. System sleep,
// lock-screen inactivity and relaunch gaps do not count toward a study goal.
function updateAnkiSession() {
  if (!activeAnkiSession) return;
  const elapsed = advanceActiveStudyTime(activeAnkiSession, "anki");
  const limit = activeAnkiSession.limitSeconds;
  const paused = !activeTimerCanAdvance("anki", activeAnkiSession);

  if (limit === null) {
    elements.ankiSessionTime.textContent = paused
      ? `${formatClock(elapsed)} elapsed · paused while inactive`
      : `${formatClock(elapsed)} elapsed`;
    return;
  }

  const remaining = Math.max(0, limit - elapsed);
  elements.ankiSessionTime.textContent = paused
    ? `${formatClock(remaining)} left · paused while inactive`
    : `${formatClock(remaining)} left`;
  if (remaining === 0) completeAnkiSession("limit");
}

async function completeAnkiSession(reason) {
  if (!activeAnkiSession || activeAnkiSession.completed) return;
  const running = activeSessionStore.markCompleted("anki");
  const { taskId, dateKey, title } = running;

  elements.ankiSessionDone.disabled = true;
  elements.ankiSessionCancel.disabled = true;
  elements.ankiSessionStatus.textContent = "Saving this session’s Anki results…";
  const savedSession = await captureAnkiSession(running, reason);
  ankiStatsStore.addSession(savedSession);
  saveAnkiStats(savedSession);
  ankiCaptureState.lastCheckedAt = Math.max(
    Number(ankiCaptureState.lastCheckedAt) || 0,
    Number(savedSession.endedAt) || Date.now()
  );
  // A later passive review belongs to a new automatic session, even when it
  // happens shortly after this explicitly tracked task.
  ankiCaptureState.current = null;
  saveAnkiCaptureState();

  if (reason !== "cancel") {
    const elapsedMinutes = Math.max(1, Math.round((Number(running.activeElapsedMs) || 0) / 60000));
    const evidence = reason === "cards"
      ? `${ankiSessionCount(running)} ${ankiSessionCountUnit(running)} counted through AnkiConnect.`
      : reason === "limit"
        ? `${elapsedMinutes} active minutes completed in Anki.`
        : running.countsNewWords
          ? "New-word session marked done by you."
          : `${running.reviewedCards || 0} unique cards reviewed in a session marked done by you.`;
    setTaskComplete(taskId, dateKey, true, {
      method: reason === "cards" || reason === "limit" ? "automatic" : "manual",
      source: "anki-session",
      evidence,
      minutes: elapsedMinutes
    });
  }
  stopAnkiSession();
  renderDashboard();
  renderAnkiStatsIfLoaded();

  const body = {
    limit: `Your time on “${title}” is up and the task is ticked off. Anki is still open.`,
    cards: `You reached your goal on “${title}” and the task is ticked off. Anki is still open.`
  }[reason] || `“${title}” is ticked off. Nice work.`;
  if (reason !== "cancel") sendDesktopNotification("Anki task complete", body);
}

function beginAnkiSession(task, dateKey, origin) {
  stopAnkiSession();
  const limited = task.ankiMode === "limit";
  const counted = taskEngine.isAnkiCountMode(task.ankiMode);
  activeSessionStore.start("anki", {
    taskId: task.id,
    dateKey,
    title: task.title,
    limitSeconds: limited ? Math.max(1, Number(task.durationMinutes) || 10) * 60 : null,
    cardGoal: counted ? Math.max(1, Math.min(9999, Number(task.cardGoal) || 20)) : null,
    countsNewWords: task.ankiMode === "new-words",
    reviewedNewWords: 0,
    reviewedCards: 0,
    reviewAttempts: 0,
    connectAvailable: false,
    startedAt: Date.now(),
    activeElapsedMs: 0,
    lastTickAt: Date.now(),
    origin,
    completed: false
  });
  saveActiveSessions(true);
  mountAnkiSessionUi();
}

function mountAnkiSessionUi() {
  const session = activeAnkiSession;
  if (!session || session.completed) return;
  clearInterval(ankiSessionInterval);
  clearInterval(ankiCardPollInterval);
  activeSessionStore.prepareAnkiMount(Date.now());

  elements.ankiSessionTitle.textContent = session.title;
  elements.ankiSessionStatus.textContent = ANKI_ORIGIN_TEXT[session.origin] || ANKI_ORIGIN_TEXT.remote;
  elements.ankiSessionDone.textContent = session.limitSeconds !== null || session.cardGoal
    ? "Finish early"
    : "Done";
  elements.ankiSession.hidden = false;
  renderAnkiSessionCards();

  updateAnkiSession();
  ankiSessionInterval = setInterval(updateAnkiSession, 500);

  // Poll regardless of mode: on a timed or open session the count is useful
  // information, and it lets the readout appear if Anki is opened later.
  if (window.desktop?.ankiConnectSessionUniqueCards) {
    pollAnkiCards();
    ankiCardPollInterval = setInterval(pollAnkiCards, 5000);
  } else if (session.cardGoal) {
    elements.ankiSessionStatus.textContent = "Automatic counting needs the desktop app. Mark the task done when you finish.";
  }
  renderDashboard();
  saveActiveSessions(true);
}

async function startAnkiTask(task, dateKey) {
  pendingAnkiTask = { task, dateKey };

  if (!window.desktop?.ankiLaunch) {
    openAnkiPrompt("Anki cannot be opened from here", "Open your deck in Anki, then start your session here.");
    return;
  }

  const result = await window.desktop.ankiLaunch();
  if (!result?.found) {
    openAnkiPrompt(
      "Anki isn’t on this computer",
      task.ankiMode === "new-words"
        ? "Open Anki on your other device, then start the session here. Mark the task done once you’ve studied your new words."
        : "Open Anki on your phone or another device, then start your session here."
    );
    return;
  }

  pendingAnkiTask = null;
  beginAnkiSession(task, dateKey, result.launched ? "opened" : "launch-failed");
}

function openAnkiPrompt(title, body) {
  elements.ankiPromptTitle.textContent = title;
  elements.ankiPromptBody.textContent = body;
  elements.ankiPromptLocate.hidden = !window.desktop?.ankiLocate;
  elements.ankiPromptDialog.showModal();
}

function closeAnkiPrompt() {
  elements.ankiPromptDialog.close();
  pendingAnkiTask = null;
}

elements.ankiSessionDone.addEventListener("click", () => completeAnkiSession("manual"));

elements.ankiSessionCancel.addEventListener("click", () => {
  if (!activeAnkiSession) return;
  // A stopped session remains useful history, but does not tick the task off.
  completeAnkiSession("cancel");
});

elements.ankiPromptStart.addEventListener("click", () => {
  const pending = pendingAnkiTask;
  elements.ankiPromptDialog.close();
  pendingAnkiTask = null;
  if (pending) beginAnkiSession(pending.task, pending.dateKey, "remote");
});

elements.ankiPromptCancel.addEventListener("click", closeAnkiPrompt);
elements.ankiPromptDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeAnkiPrompt();
});

elements.ankiPromptLocate.addEventListener("click", async () => {
  if (!window.desktop?.ankiLocate) return;
  const located = await window.desktop.ankiLocate();
  if (!located?.ok) return;
  const pending = pendingAnkiTask;
  elements.ankiPromptDialog.close();
  pendingAnkiTask = null;
  if (!pending) return;
  // Retry now that a location is remembered.
  startAnkiTask(pending.task, pending.dateKey);
});

// A long install path keeps only its last few folders, so the row stays one
// line and the start of the path (usually the Windows account folder) is left
// to the tooltip.
function shortAnkiPath(path) {
  const parts = String(path || "").split(/[\/]/).filter(Boolean);
  return parts.length > 4 ? `…\${parts.slice(-4).join("\\")}` : String(path || "");
}

function setSettingsPill(pill, text, state) {
  pill.textContent = text;
  pill.dataset.state = state;
}

async function refreshAnkiPathStatus() {
  const desktopRow = elements.settingsAnkiDesktopHealth;
  const connectRow = elements.settingsAnkiConnectHealth;
  if (!window.desktop?.ankiStatus) {
    setSettingsPill(elements.settingsAnkiDesktopLabel, "Desktop app only", "warning");
    elements.settingsAnkiDesktopDetail.textContent = "Opening Anki is only available in the desktop app.";
    elements.ankiPathStatus.hidden = true;
    setSettingsPill(elements.settingsAnkiConnectLabel, "Desktop app only", "warning");
    elements.settingsAnkiConnectDetail.textContent = "Card-level stats need the desktop app.";
    return;
  }
  const status = await window.desktop.ankiStatus();
  const found = Boolean(status?.found);
  desktopRow.classList.toggle("is-ok", found);
  desktopRow.classList.toggle("is-warning", !found);
  setSettingsPill(elements.settingsAnkiDesktopLabel, found ? "Found" : "Not found", found ? "ok" : "warning");
  elements.settingsAnkiDesktopDetail.textContent = found
    ? "Review tasks can open Anki for you."
    : "Find Anki on this PC, or time your reviews when you use Anki on another device.";
  elements.ankiPathStatus.hidden = !found;
  elements.ankiPathStatus.classList.remove("is-error");
  elements.ankiPathStatus.textContent = found ? shortAnkiPath(status.path) : "";
  elements.ankiPathStatus.title = found ? String(status.path) : "";
  elements.ankiLocate.textContent = found ? "Change location…" : "Locate Anki…";
  elements.openAnkiWebsite.hidden = found;

  if (!window.desktop?.ankiConnectProbe) {
    setSettingsPill(elements.settingsAnkiConnectLabel, "Unavailable", "warning");
    elements.settingsAnkiConnectDetail.textContent = "This build cannot check for AnkiConnect.";
    return;
  }
  setSettingsPill(elements.settingsAnkiConnectLabel, "Checking…", "checking");
  const probe = await window.desktop.ankiConnectProbe();
  const available = Boolean(probe?.available);
  connectRow.classList.toggle("is-ok", available);
  connectRow.classList.toggle("is-warning", !available);
  setSettingsPill(elements.settingsAnkiConnectLabel, available ? "Connected" : "Not responding", available ? "ok" : "warning");
  elements.settingsAnkiConnectDetail.textContent = available
    ? `Connected (API v${probe.version}). Card-level stats and unique-card goals work.`
    : "Needed for card-level stats and unique-card goals. Open Anki with the add-on installed, then check again.";
  requestAnimationFrame(updateSettingsScrollbar);
}

elements.ankiLocate.addEventListener("click", async () => {
  if (!window.desktop?.ankiLocate) return;
  const located = await window.desktop.ankiLocate();
  if (located?.error) {
    elements.ankiPathStatus.hidden = false;
    elements.ankiPathStatus.classList.add("is-error");
    elements.ankiPathStatus.textContent = located.error;
    return;
  }
  if (located?.canceled) return;
  refreshAnkiPathStatus();
});

// Kana, Vocab and Kanji each drive an identically-shaped countdown timer
// against a different running session. Rather than hand-duplicating
// cancel/update/begin per kind (the shape this had before, and the exact trap
// that already bit the scrollbar code once), the machinery below is written
// once. It reaches the session through activeSessionStore and its interval and
// elements through this small per-kind config, the same "kind" idiom
// activeTimerCanAdvance/advanceActiveStudyTime already use. Every existing
// function name (cancelKanaAccountabilityTimer, resumeVocabAccountabilityTask,
// etc.) still exists below as a thin wrapper, so nothing else in the file has
// to change.
const ACCOUNTABILITY_TIMER_KINDS = {
  kana: {
    getInterval: () => taskCountdownInterval,
    setInterval: (id) => { taskCountdownInterval = id; },
    countdown: () => elements.taskCountdown,
    countdownTime: () => elements.taskCountdownTime,
    completeNotification: {
      title: "Kana task complete",
      body: "Your timed Kana Practice goal is complete. You can keep practicing."
    }
  },
  vocab: {
    getInterval: () => vocabTaskCountdownInterval,
    setInterval: (id) => { vocabTaskCountdownInterval = id; },
    countdown: () => elements.vocabTaskCountdown,
    countdownTime: () => elements.vocabTaskCountdownTime,
    completeNotification: {
      title: "Vocab task complete",
      body: "Your timed Vocab Practice goal is complete. You can keep practicing."
    }
  },
  kanji: {
    getInterval: () => kanjiTaskCountdownInterval,
    setInterval: (id) => { kanjiTaskCountdownInterval = id; },
    countdown: () => elements.kanjiTaskCountdown,
    countdownTime: () => elements.kanjiTaskCountdownTime,
    completeNotification: {
      title: "Kanji task complete",
      body: "Your timed Kanji Practice goal is complete. You can keep practicing."
    }
  }
};

function cancelAccountabilityTimer(kind) {
  const timer = ACCOUNTABILITY_TIMER_KINDS[kind];
  clearInterval(timer.getInterval());
  timer.setInterval(null);
  activeSessionStore.clear(kind);
  if (kind === "vocab") foundationPickerStartsTask = false;
  if (kind === "kanji") kanjiPickerStartsTask = false;
  saveActiveSessions(true);
  timer.countdown().hidden = true;
  timer.countdown().classList.remove("complete");
}

function updateAccountabilityTimer(kind) {
  const timer = ACCOUNTABILITY_TIMER_KINDS[kind];
  const task = activeSessionStore.get(kind);
  if (!task?.startedAt) return;
  const elapsed = advanceActiveStudyTime(task, kind);
  const remaining = studyTimer.remaining(task, elapsed);
  const minutes = Math.floor(remaining / 60);
  const seconds = String(remaining % 60).padStart(2, "0");
  timer.countdown().hidden = false;
  const paused = !activeTimerCanAdvance(kind, task);
  timer.countdownTime().textContent = paused
    ? `${minutes}:${seconds} remaining · paused while inactive`
    : `${minutes}:${seconds} remaining`;

  if (remaining === 0 && !task.completed) {
    activeSessionStore.markCompleted(kind);
    clearInterval(timer.getInterval());
    timer.setInterval(null);
    const practiceName = kind === "vocab" ? "Vocab Practice" : kind === "kanji" ? "Kanji Practice" : "Kana Practice";
    const completedMinutes = Math.max(1, Math.round(Number(task.durationSeconds || 0) / 60));
    setTaskComplete(task.taskId, task.dateKey, true, {
      method: "automatic",
      source: `${kind}-timer`,
      evidence: `${completedMinutes} active minutes completed in ${practiceName}. Inactive and sleeping time was excluded.`,
      minutes: completedMinutes
    });
    timer.countdown().classList.add("complete");
    timer.countdownTime().textContent = "Goal complete · keep practicing";
    saveActiveSessions(true);
    sendDesktopNotification(timer.completeNotification.title, timer.completeNotification.body);
  }
}

// Clears any existing interval and starts a fresh one immediately (rather
// than waiting 500ms for the first tick) — used both when a timer first
// starts and when resuming into a view that was left mid-session.
function restartAccountabilityInterval(kind) {
  const timer = ACCOUNTABILITY_TIMER_KINDS[kind];
  clearInterval(timer.getInterval());
  updateAccountabilityTimer(kind);
  timer.setInterval(setInterval(() => updateAccountabilityTimer(kind), 500));
}

function beginAccountabilityTimer(kind) {
  const timer = ACCOUNTABILITY_TIMER_KINDS[kind];
  if (!activeSessionStore.beginTimer(kind, Date.now())) return;
  timer.countdown().classList.remove("complete");
  restartAccountabilityInterval(kind);
  saveActiveSessions(true);
}

// Stops the interval without ending the task — the "I navigated away but
// this can still be resumed" pause, as opposed to cancelAccountabilityTimer's
// full clear.
function pauseAccountabilityTimer(kind) {
  const timer = ACCOUNTABILITY_TIMER_KINDS[kind];
  clearInterval(timer.getInterval());
  timer.setInterval(null);
  activeSessionStore.markPaused(kind, Date.now());
  saveActiveSessions(true);
  timer.countdown().hidden = true;
}

function cancelKanaAccountabilityTimer() {
  cancelAccountabilityTimer("kana");
}

function updateKanaAccountabilityTimer() {
  updateAccountabilityTimer("kana");
}

function beginKanaAccountabilityTimer() {
  beginAccountabilityTimer("kana");
}

function startKanaAccountabilityTask(task, dateKey) {
  cancelAccountabilityTimer("kana");
  activeSessionStore.start("kana", studyTimer.createTaskSession(task, dateKey));
  saveActiveSessions(true);
  showView("kana");
}

// Start on the Kana setup screen begins the task timer, or picks a paused one
// back up. It then counts only while a round is on screen.
function beginOrResumeKanaTaskTimer() {
  if (!activeKanaTask || activeKanaTask.completed) return;
  if (!activeKanaTask.startedAt) {
    beginKanaAccountabilityTimer();
    return;
  }
  activeSessionStore.prepareResume("kana", Date.now());
  restartAccountabilityInterval("kana");
  saveActiveSessions(true);
}

function resumeKanaAccountabilityTask() {
  if (!activeKanaTask || activeKanaTask.completed) return;
  activeSessionStore.prepareResume("kana", Date.now());
  showView("kana");
  restartAccountabilityInterval("kana");
  saveActiveSessions(true);
}

function cancelVocabAccountabilityTimer() {
  cancelAccountabilityTimer("vocab");
}

function updateVocabAccountabilityTimer() {
  updateAccountabilityTimer("vocab");
}

function beginVocabAccountabilityTimer() {
  beginAccountabilityTimer("vocab");
}

async function startVocabAccountabilityTask(task, dateKey) {
  await ensureVocabFeature();
  cancelAccountabilityTimer("vocab");
  activeSessionStore.start("vocab", studyTimer.createTaskSession(task, dateKey));
  foundationPickerStartsTask = true;
  saveActiveSessions(true);
  await showView("vocab");
  setVocabMode("practice");
  openFoundationPicker();
}

async function resumeVocabAccountabilityTask() {
  if (!activeVocabTask || activeVocabTask.completed) return;
  await ensureVocabFeature();
  activeSessionStore.prepareResume("vocab", Date.now());
  await showView("vocab");
  setVocabMode("practice");
  if (!foundationSession) {
    foundationPickerStartsTask = true;
    openFoundationPicker();
    return;
  }
  restartAccountabilityInterval("vocab");
  saveActiveSessions(true);
}

function cancelKanjiAccountabilityTimer() {
  cancelAccountabilityTimer("kanji");
}

function updateKanjiAccountabilityTimer() {
  updateAccountabilityTimer("kanji");
}

function beginKanjiAccountabilityTimer() {
  beginAccountabilityTimer("kanji");
}

// Start on the Kanji Practice setup begins the task timer, or picks a paused
// one back up, as Kana's does.
function beginOrResumeKanjiTaskTimer() {
  if (!activeKanjiTask || activeKanjiTask.completed) return;
  kanjiPickerStartsTask = false;
  if (!activeKanjiTask.startedAt) {
    beginKanjiAccountabilityTimer();
    return;
  }
  activeSessionStore.prepareResume("kanji", Date.now());
  restartAccountabilityInterval("kanji");
  saveActiveSessions(true);
}

async function startKanjiAccountabilityTask(task, dateKey) {
  await ensureKanjiFeature();
  cancelAccountabilityTimer("kanji");
  activeSessionStore.start("kanji", studyTimer.createTaskSession(task, dateKey));
  kanjiPickerStartsTask = true;
  saveActiveSessions(true);
  await showView("kanji");
  rendererControllers.get("kanji")?.startTaskSelection?.();
}

async function resumeKanjiAccountabilityTask() {
  if (!activeKanjiTask || activeKanjiTask.completed) return;
  await ensureKanjiFeature();
  activeSessionStore.prepareResume("kanji", Date.now());
  await showView("kanji");
  rendererControllers.get("kanji")?.resumeTask?.();
  if (activeKanjiTask.startedAt) restartAccountabilityInterval("kanji");
  else kanjiPickerStartsTask = true;
  saveActiveSessions(true);
}

async function restorePersistedActiveSessions() {
  const now = Date.now();
  await refreshActivityState();

  // An Anki session keeps timing after a relaunch; practice sessions wait for
  // the learner to return. See activeSessionStore.restore.
  // With Anki turned off, a saved Anki timer (from a crash or a restored
  // backup) is dropped rather than shown on Today: its task is hidden.
  if (activeSessionStore.restore("anki", now)) {
    if (ankiEnabled()) mountAnkiSessionUi();
    else stopAnkiSession();
  }
  // Likewise a saved kana timer while Kana is mastered and hidden.
  if (activeSessionStore.restore("kana", now) && !kanaShown()) cancelAccountabilityTimer("kana");
  activeSessionStore.restore("vocab", now);
  activeSessionStore.restore("kanji", now);

  saveActiveSessions(true);
  renderDashboard();
}

let runtimeDateKey = localDateKey();

async function runBackgroundWork() {
  const currentDateKey = localDateKey();
  if (currentDateKey !== runtimeDateKey) {
    const previousDateKey = runtimeDateKey;
    runtimeDateKey = currentDateKey;
    // If Today was following the old current day, follow midnight to the new
    // one. A learner deliberately inspecting another date is left where they
    // are. Active sessions retain their original task date and evidence.
    if (selectedDashboardDate === previousDateKey) selectedDashboardDate = currentDateKey;
    renderDashboard();
  }
  await refreshActivityState();
  checkScheduledNotifications();
  await pollAutomaticAnkiReviews();
  if (activeAnkiSession) updateAnkiSession();
  if (activeKanaTask?.startedAt && !activeKanaTask.completed) updateKanaAccountabilityTimer();
  if (activeVocabTask?.startedAt && !activeVocabTask.completed) updateVocabAccountabilityTimer();
  if (activeKanjiTask?.startedAt && !activeKanjiTask.completed) updateKanjiAccountabilityTimer();
}

function handleSystemSuspend() {
  systemSuspended = true;
  rendererControllers.get("vocab-drill")?.deactivate?.();
  rendererControllers.get("kanji")?.deactivate?.();
  activeSessionStore.markSuspended(Date.now());
  saveActiveSessions(true);
}

function handleSystemResume() {
  systemSuspended = false;
  activeSessionStore.markResumed(Date.now());
  refreshActivityState();
  saveActiveSessions(true);
  rendererControllers.get("vocab-drill")?.activate?.();
  if (!elements.kanjiView.hidden) rendererControllers.get("kanji")?.activate?.();
}

window.addEventListener("pagehide", () => saveActiveSessions(true));

// The arrows move a week at a time and keep the same weekday selected.
elements.previousDay.addEventListener("click", () => selectDashboardDate(shiftDateKey(selectedDashboardDate, -7)));
elements.nextDay.addEventListener("click", () => selectDashboardDate(shiftDateKey(selectedDashboardDate, 7)));

elements.dashboardPlanTomorrow.addEventListener("click", () => {
  selectDashboardDate(shiftDateKey(localDateKey(), 1));
  elements.taskListTitle.focus();
});
elements.dashboardDoMore.addEventListener("click", () => {
  dashboardQuickAddOpen = !dashboardQuickAddOpen;
  renderDashboard();
  if (dashboardQuickAddOpen) elements.dashboardTaskList.querySelector(".dashboard-quick-tile")?.focus();
});

elements.todayButton.addEventListener("click", openCalendar);
elements.closeCalendar.addEventListener("click", closeCalendar);
elements.calendarDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeCalendar();
});
elements.calendarGrid.addEventListener("keydown", handleCalendarGridKeydown);
elements.previousCalendarMonth.addEventListener("click", () => {
  calendarViewDate = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() - 1, 1, 12);
  calendarRovingDateKey = localDateKey(calendarViewDate);
  renderCalendar(true);
});
elements.nextCalendarMonth.addEventListener("click", () => {
  calendarViewDate = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() + 1, 1, 12);
  calendarRovingDateKey = localDateKey(calendarViewDate);
  renderCalendar(true);
});
elements.calendarToday.addEventListener("click", () => {
  selectedDashboardDate = localDateKey();
  closeCalendar();
  renderDashboard();
});

elements.addTask.addEventListener("click", () => openTaskEditor());
elements.taskHandoffStart.addEventListener("click", () => {
  if (!pendingHandoff?.task) return;
  const { task, dateKey } = pendingHandoff;
  dismissHandoff();
  startTask(task, dateKey);
});
elements.taskHandoffUndo.addEventListener("click", () => {
  if (!pendingHandoff?.completedTask) return dismissHandoff();
  undoTaskCompletion(pendingHandoff.completedTask, pendingHandoff.dateKey);
});
elements.taskHandoffDismiss.addEventListener("click", dismissHandoff);
elements.closeTaskDialog.addEventListener("click", closeTaskEditor);
elements.cancelTask.addEventListener("click", closeTaskEditor);

elements.logForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  saveLogFromDialog();
  elements.logDialog.close();
});
elements.logCancel?.addEventListener("click", () => {
  logDialogTask = null;
  logDialogDateKey = null;
  elements.logDialog.close();
});
elements.logDialog?.addEventListener("cancel", () => {
  logDialogTask = null;
  logDialogDateKey = null;
});
elements.taskDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeTaskEditor();
});
elements.taskType.addEventListener("change", updateTaskTypeFields);
elements.taskAnkiMode.addEventListener("change", updateTaskTypeFields);
elements.taskTypeTiles.addEventListener("keydown", handleRadioChipKeys);
[elements.taskAnkiModeField, elements.taskKanjiModeField, elements.taskDurationField, elements.taskRepeatChips].forEach((group) => {
  group.addEventListener("keydown", handleRadioChipKeys);
});
elements.taskAnkiModeField.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-anki-mode]");
  if (!chip) return;
  elements.taskAnkiMode.value = chip.dataset.ankiMode;
  updateTaskTypeFields();
});
elements.taskKanjiModeField.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-kanji-mode]");
  if (!chip) return;
  elements.taskKanjiMode.value = chip.dataset.kanjiMode;
  updateTaskTypeFields();
});
elements.taskDurationField.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-minutes]");
  if (!chip) return;
  taskDurationCustom = chip.dataset.minutes === "other";
  if (!taskDurationCustom) elements.taskDuration.value = chip.dataset.minutes;
  syncDurationChips();
  if (taskDurationCustom) {
    elements.taskDuration.focus();
    elements.taskDuration.select();
  }
});
elements.taskRepeatChips.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-repeat]");
  if (!chip) return;
  elements.taskRepeat.value = chip.dataset.repeat;
  updateTaskWhen();
});
elements.taskDate.addEventListener("change", updateTaskWhen);
elements.taskDate.addEventListener("input", updateTaskWhen);
elements.taskNotesToggle.addEventListener("click", () => {
  setTaskNotesOpen(true);
  elements.taskNotes.focus();
  requestAnimationFrame(updateTaskScrollbar);
});
elements.taskNotificationEnabled.addEventListener("change", () => {
  updateReminderRule();
});
elements.taskTestReminder.addEventListener("click", async () => {
  elements.taskTestReminder.disabled = true;
  try {
    await sendTestReminder(elements.taskTestReminderStatus);
  } finally {
    elements.taskTestReminder.disabled = false;
  }
});
elements.taskName.addEventListener("input", clearTaskFieldError);
elements.taskDate.addEventListener("change", clearTaskFieldError);

elements.taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = elements.taskName.value.trim();
  const missingName = !title;
  const missingDate = !elements.taskDate.value;
  setFieldError(elements.taskName, elements.taskNameError, missingName);
  setFieldError(elements.taskDate, elements.taskDateError, missingDate);
  if (missingName || missingDate) {
    (missingName ? elements.taskName : elements.taskDate).focus();
    return;
  }

  const existing = accountability.tasks.find((task) => task.id === editingTaskId);
  const notes = elements.taskNotes.value.trim();
  const task = {
    id: existing?.id || `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    notes: notes || null,
    type: elements.taskType.value,
    date: elements.taskDate.value,
    repeat: elements.taskRepeat.value,
    durationMinutes: (
      elements.taskType.value === "kana"
      || (elements.taskType.value === "kanji" && elements.taskKanjiMode.value === "practice")
      || (elements.taskType.value === "anki" && elements.taskAnkiMode.value === "limit")
    )
      ? Math.max(1, Math.min(240, Number(elements.taskDuration.value) || 10))
      : null,
    ankiMode: elements.taskType.value === "anki" ? elements.taskAnkiMode.value : null,
    kanjiMode: elements.taskType.value === "kanji" ? elements.taskKanjiMode.value : null,
    cardGoal: elements.taskType.value === "anki" && taskEngine.isAnkiCountMode(elements.taskAnkiMode.value)
      ? Math.max(1, Math.min(9999, Number(elements.taskCardGoal.value) || 20))
      : null,
    // Editing a task through this form has no field for these; preserve
    // them from the existing record rather than silently dropping a deck
    // recommendation, the "Suggested" origin, or the daily routine marker and
    // retirement date that keep routine changes away from the learner's tasks.
    recommendedDeck: elements.taskType.value === "anki" ? (existing?.recommendedDeck || null) : null,
    autoGenerated: Boolean(existing?.autoGenerated),
    planDefault: Boolean(existing?.planDefault),
    routinePreset: existing?.routinePreset || null,
    retiredOn: existing?.retiredOn || null,
    notificationEnabled: elements.taskNotificationEnabled.checked,
    notificationTime: elements.taskNotificationTime.value || "18:00",
    createdAt: existing?.createdAt || Date.now(),
    // A new task joins at the end of the learner's sequence; editing keeps its
    // place. ensureTaskOrder() has already numbered any pre-existing tasks.
    order: Number.isFinite(existing?.order)
      ? existing.order
      : accountability.tasks.reduce((max, item) => Math.max(max, Number(item.order) || 0), -1) + 1
  };

  if (task.notificationEnabled) {
    task.notificationEnabled = await requestNotificationAccess();
  }

  if (existing) accountabilityStore.replaceTask(task);
  else accountabilityStore.addTasks([task]);
  saveAccountability();
  closeTaskEditor();
  renderDashboard();
  checkScheduledNotifications();
});

elements.deleteTask.addEventListener("click", openDeleteTaskDialog);
elements.cancelDeleteTask.addEventListener("click", closeDeleteTaskDialog);
elements.confirmDeleteTask.addEventListener("click", deleteEditingTask);
elements.deleteTaskDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDeleteTaskDialog();
});

registerRendererController("today", {
  elements: ownRendererElements({
    prefixes: ["dashboard", "task", "calendar", "log", "ankiSession"],
    names: ["previousDay", "nextDay", "todayButton", "addTask", "deleteTask", "saveTask"]
  }),
  render: renderDashboard,
  activate: renderDashboard,
  deactivate: () => {
    pauseAccountabilityTimer("kana");
    pauseAccountabilityTimer("vocab");
  }
});
