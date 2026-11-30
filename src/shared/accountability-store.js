(function initAccountabilityStore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AccountabilityStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // The single writer for the saved accountability record (tasks, completions,
  // logs, dispositions, reminder bookkeeping, the daily routine and the
  // first-run flag). Renderer code still reads `accountability` directly, but
  // every runtime change goes through the store made here, so the saved shape
  // only ever changes in this file. Saving stays with the caller
  // (saveAccountability), which keeps one save per learner action exactly as
  // before.
  function createAccountabilityStore(record, { isLogMet = () => false } = {}) {
    function findTask(taskId) {
      return record.tasks.find((task) => task.id === taskId) || null;
    }

    function addTasks(tasks) {
      record.tasks.push(...tasks);
    }

    function replaceTask(task) {
      record.tasks = record.tasks.map((item) => item.id === task.id ? task : item);
    }

    // Removes a task together with every per-day record keyed to it.
    function deleteTask(taskId) {
      record.tasks = record.tasks.filter((item) => item.id !== taskId);
      [record.completions, record.completionDetails, record.logs, record.notified, record.taskDispositions].forEach((byKey) => {
        Object.keys(byKey).forEach((key) => {
          if (key.startsWith(`${taskId}::`)) delete byKey[key];
        });
      });
    }

    function setTaskDate(taskId, dateKey) {
      const stored = findTask(taskId);
      if (stored) stored.date = dateKey;
    }

    // Numbers the whole list by creation order as soon as any task is missing an
    // explicit order, which preserves the sequence the learner already sees.
    // Returns true when it renumbered, so the caller knows to save.
    function ensureTaskOrder() {
      if (record.tasks.every((task) => Number.isFinite(task.order))) return false;
      [...record.tasks]
        .sort((left, right) => (Number(left.createdAt) || 0) - (Number(right.createdAt) || 0))
        .forEach((task, index) => { task.order = index; });
      return true;
    }

    // Reassigns the group's own order slots to its tasks in the new sequence, so
    // a reorder within one group never disturbs tasks in another.
    function reorderTasks(orderedIds) {
      const groupTasks = orderedIds.map((id) => findTask(id)).filter(Boolean);
      const slots = groupTasks.map((task) => Number(task.order) || 0).sort((left, right) => left - right);
      groupTasks.forEach((task, index) => { task.order = slots[index]; });
    }

    function markComplete(key, detail = {}, now = Date.now()) {
      record.completions[key] = true;
      record.completionDetails[key] = {
        method: detail.method === "automatic" ? "automatic" : "manual",
        source: String(detail.source || (detail.method === "automatic" ? "session" : "checkbox")).slice(0, 24),
        evidence: String(detail.evidence || "Checked off manually.").slice(0, 240),
        completedAt: Math.max(0, Number(detail.completedAt) || now)
      };
      // Minutes are kept only when a timer measured them (a task's session
      // timer or an Anki session), never guessed for a ticked box.
      const minutes = Math.round(Number(detail.minutes) || 0);
      if (minutes > 0) record.completionDetails[key].minutes = minutes;
    }

    function clearCompletion(key) {
      delete record.completions[key];
      delete record.completionDetails[key];
    }

    // An explicit undo also drops a log that met its target, which would
    // otherwise re-complete the row straight away.
    function undoCompletion(key) {
      clearCompletion(key);
      if (isLogMet(record.logs[key])) delete record.logs[key];
    }

    function setLog(key, entry) {
      record.logs[key] = entry;
    }

    function clearLog(key) {
      delete record.logs[key];
    }

    function setDisposition(key, status, movedTo, now = Date.now()) {
      record.taskDispositions[key] = movedTo
        ? { status, movedTo, at: now }
        : { status, at: now };
    }

    function clearDisposition(key) {
      delete record.taskDispositions[key];
    }

    function markNotified(key) {
      record.notified[key] = true;
    }

    // Reminder keys look like `taskId::dateKey::time`. Drops the ones dated
    // before the cutoff and returns true when anything was removed.
    function pruneNotifiedBefore(cutoffDateKey) {
      let pruned = false;
      Object.keys(record.notified).forEach((key) => {
        const notifiedDate = key.split("::")[1];
        if (notifiedDate && notifiedDate < cutoffDateKey) {
          delete record.notified[key];
          pruned = true;
        }
      });
      return pruned;
    }

    // Applies a change planned by RoutinePresets.planRoutineChange and saves
    // the new routine choice (null when it is turned off). Only routine tasks
    // change: kept ones take the new tier, retired ones stop from today but
    // keep their history, and every per-day record is left in place.
    function applyRoutineChange(routine, change, todayKey) {
      const keep = new Map(change.keep.map((entry) => [entry.id, entry.routinePreset]));
      const retire = new Set(change.retire);
      const remove = new Set(change.remove);
      record.tasks = record.tasks
        .filter((task) => !remove.has(task.id))
        .map((task) => {
          if (retire.has(task.id)) return { ...task, retiredOn: todayKey };
          if (keep.has(task.id)) return { ...task, routinePreset: keep.get(task.id) };
          return task;
        });
      record.tasks.push(...change.add);
      reorderTasks(change.orderedIds);
      record.routine = routine;
    }

    // The first-run routine prompt has been answered.
    function markOnboarded() {
      record.onboarded = true;
      delete record.challengeRetired;
    }

    // Adopt the routine from the successfully saved welcome draft.
    function applyWelcome(draft) {
      record.tasks = draft.tasks;
      record.routine = draft.routine;
      markOnboarded();
    }

    return Object.freeze({
      addTasks,
      replaceTask,
      deleteTask,
      setTaskDate,
      ensureTaskOrder,
      reorderTasks,
      markComplete,
      clearCompletion,
      undoCompletion,
      setLog,
      clearLog,
      setDisposition,
      clearDisposition,
      markNotified,
      pruneNotifiedBefore,
      applyRoutineChange,
      markOnboarded,
      applyWelcome
    });
  }

  return { createAccountabilityStore };
});
