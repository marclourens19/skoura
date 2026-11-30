(function initNotificationHealth(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.NotificationHealth = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createNotificationHealth() {
  "use strict";

  // Turns what the environment reports about notifications into one honest,
  // human-readable status so a learner can trust (or fix) their reminders
  // without guessing. `ok` drives the indicator colour; `short` is the status
  // pill; label and detail are shown verbatim. Kept pure so every branch is
  // unit-testable.
  //
  // state = {
  //   hasDesktop,          // running in the desktop shell (main-process notifications)
  //   supported,           // desktop reported OS notification support
  //   hasWebNotification,  // the Notification API exists (browser fallback)
  //   permission           // "granted" | "denied" | "default"
  // }
  function notificationHealth(state) {
    const source = state && typeof state === "object" ? state : {};
    if (source.hasDesktop) {
      return source.supported
        ? {
          ok: true,
          short: "On",
          label: "Reminders are on",
          detail: "Task reminders appear as desktop notifications. Send a test to see one."
        }
        : {
          ok: false,
          short: "Off",
          label: "Reminders are turned off",
          detail: "Windows reports notifications are off for Skoura. Turn them on in Windows notification settings."
        };
    }
    if (!source.hasWebNotification) {
      return {
        ok: false,
        short: "Unavailable",
        label: "Reminders are unavailable",
        detail: "This environment does not support desktop notifications."
      };
    }
    if (source.permission === "granted") {
      return {
        ok: true,
        short: "On",
        label: "Reminders are on",
        detail: "Notifications are allowed. Send a test to see one."
      };
    }
    if (source.permission === "denied") {
      return {
        ok: false,
        short: "Blocked",
        label: "Reminders are blocked",
        detail: "Notifications are blocked. Allow them in your browser settings, then check again."
      };
    }
    return {
      ok: false,
      short: "Not set up",
      label: "Reminders are not enabled yet",
      detail: "Send a test reminder to allow notifications for Skoura."
    };
  }

  return { notificationHealth };
});
