(function initLogbook(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.Logbook = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // Quantitative logging: a task's target can be an amount (minutes, cards,
  // pages, videos), so a boolean checkbox throws away every number worth
  // keeping. A log entry records how much was actually done against a target,
  // which is what makes partial credit possible.
  //
  // Partial credit matters: logging 40 of 60 immersion minutes must register as
  // 40 minutes, not a 0 the learner will resent.

  function normaliseAmount(value) {
    const amount = Number(value);
    return Number.isFinite(amount) && amount > 0 ? amount : 0;
  }

  function makeLogEntry(amount, unit, target, loggedAt) {
    const cleanTarget = Number(target);
    return {
      amount: normaliseAmount(amount),
      unit: typeof unit === "string" && unit ? unit : "count",
      target: Number.isFinite(cleanTarget) && cleanTarget > 0 ? cleanTarget : 0,
      loggedAt: Number.isFinite(Number(loggedAt)) ? Number(loggedAt) : Date.now()
    };
  }

  function normaliseLogEntry(value) {
    if (!value || typeof value !== "object") return null;
    return makeLogEntry(value.amount, value.unit, value.target, value.loggedAt);
  }

  // 0..1 fraction of the target reached. With no target, any positive amount
  // reads as fully done and nothing as not started.
  function logRatio(entry) {
    const clean = normaliseLogEntry(entry);
    if (!clean) return 0;
    if (clean.target > 0) return Math.max(0, Math.min(1, clean.amount / clean.target));
    return clean.amount > 0 ? 1 : 0;
  }

  // A log "meets" its task once it reaches the target (or, targetless, once any
  // amount is recorded). This is what lets a day's completion be driven by real
  // quantities rather than a manual checkbox.
  function isLogMet(entry) {
    const clean = normaliseLogEntry(entry);
    if (!clean) return false;
    return clean.target > 0 ? clean.amount >= clean.target : clean.amount > 0;
  }

  return {
    normaliseAmount,
    makeLogEntry,
    normaliseLogEntry,
    logRatio,
    isLogMet
  };
});
