"use strict";

// While an exam sitting or a Kana Test is on screen (the screen guard is on),
// Skoura's own notifications wait, so nothing it shows tempts a click that
// counts as leaving Skoura; they are shown, in order, once the guard is off.
// At most `max` wait (the rest are dropped: reminders are marked as sent by
// the page, and none of them is urgent).
//
// present(options) shows one now and returns whether it was shown.
// onChange(on) is told when the guard turns on or off (main.js greys the
// tray menu's extras).
function createNotificationHold({ present, onChange = () => {}, max = 10 }) {
  let on = false;
  const held = [];
  return Object.freeze({
    show(options) {
      if (!on) return present(options);
      if (held.length < max) held.push(options);
      return true;
    },
    set(next) {
      next = next === true;
      if (next === on) return;
      on = next;
      onChange(on);
      if (!on) held.splice(0).forEach((options) => present(options));
    },
    get on() { return on; },
    get waiting() { return held.length; }
  });
}

module.exports = { createNotificationHold };
