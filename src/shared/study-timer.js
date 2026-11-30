(function initStudyTimer(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StudyTimer = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  function createTaskSession(task, dateKey, now = Date.now()) {
    return {
      taskId: task.id,
      dateKey,
      durationSeconds: Math.max(1, Number(task.durationMinutes) || 10) * 60,
      startedAt: null,
      activeElapsedMs: 0,
      lastTickAt: now,
      lastActivityAt: now,
      completed: false
    };
  }

  function advance(session, canAdvance, now = Date.now()) {
    const previous = Number(session.lastTickAt) || now;
    const delta = Math.max(0, Math.min(now - previous, 30000));
    session.lastTickAt = now;
    if (canAdvance) {
      session.activeElapsedMs = Math.max(0, Number(session.activeElapsedMs) || 0) + delta;
    }
    return Math.floor(Math.max(0, Number(session.activeElapsedMs) || 0) / 1000);
  }

  function remaining(session, elapsedSeconds) {
    return Math.max(0, Math.max(1, Number(session.durationSeconds) || 1) - elapsedSeconds);
  }

  return { createTaskSession, advance, remaining };
});
