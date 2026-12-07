(function initLeaveWatch(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const api = factory();
  if (isNode) module.exports = api;
  if (root) root.LeaveWatch = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // Leaving Skoura during a test: one warning, then the test ends. Made for
  // the Kana Test and kept apart from it so the official exam can use the
  // same rule.
  //
  // What counts as leaving: the window losing focus to anything outside
  // Skoura (another app, the Snipping Tool, the lock screen), and the page
  // being hidden (minimised). Skoura's own dialogs live in the page and don't
  // take the window's focus, and Windows' notification pop-ups don't take
  // focus either, so neither counts. The PC going to sleep is reported apart
  // ("sleep"): the Kana Test treats it as quitting, not leaving.
  //
  // One leave is one trip away: blur then minimise is still one, until the
  // learner is back. Leaves only count while watching (items on screen); the
  // test stops watching while its own warning or question is up.

  const WARNINGS = 1;

  // { warnings }: leaves allowed before the one that ends the test.
  function create({ warnings = WARNINGS } = {}) {
    let watching = false;
    let leaves = 0;
    let away = false;
    return Object.freeze({
      // A new test; leaves already used (from a saved attempt) carry over.
      start(used = 0) {
        watching = true;
        away = false;
        leaves = Math.max(0, Math.floor(Number(used) || 0));
      },
      stop() {
        watching = false;
        away = false;
      },
      pause() {
        watching = false;
      },
      resume() {
        watching = true;
        away = false;
      },
      // A leaving event. Returns null when it doesn't count, or { leaves,
      // reason, ended } (ended: this leave ends the test).
      left(reason = "blur") {
        if (!watching || away) return null;
        away = true;
        leaves += 1;
        return { leaves, reason, ended: leaves > warnings };
      },
      // Back in Skoura. Returns whether the learner had been away.
      returned() {
        const was = away;
        away = false;
        return was;
      },
      get leaves() { return leaves; },
      get watching() { return watching; },
      get away() { return away; }
    });
  }

  // The page's side: calls onLeave(reason) for "blur" (the window lost
  // focus), "hidden" (minimised or hidden) and "sleep" (the PC is going to
  // sleep, from the main process), and onReturn() when the window has focus
  // again. Returns a function that stops listening.
  function listen(win, { onLeave = () => {}, onReturn = () => {} } = {}) {
    const doc = win.document;
    const blur = () => onLeave("blur");
    const focus = () => onReturn();
    const visibility = () => {
      if (doc.visibilityState === "hidden") onLeave("hidden");
    };
    win.addEventListener("blur", blur);
    win.addEventListener("focus", focus);
    doc.addEventListener("visibilitychange", visibility);
    let sleeping = true;
    win.desktop?.onSystemSuspend?.(() => { if (sleeping) onLeave("sleep"); });
    return () => {
      win.removeEventListener("blur", blur);
      win.removeEventListener("focus", focus);
      doc.removeEventListener("visibilitychange", visibility);
      // ipcRenderer listeners can't be taken back through the bridge.
      sleeping = false;
    };
  }

  return Object.freeze({ WARNINGS, create, listen });
});
