"use strict";

// Skoura's own notifications while the screen guard is on (an exam sitting or
// a Kana Test on screen): they wait, and are shown in order once it's off
// (src/main/notification-hold.js). main.js sends every notification through it.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createNotificationHold } = require("../src/main/notification-hold.js");

const shown = [];
const changes = [];
const hold = createNotificationHold({ present: (options) => { shown.push(options.title); return options.title !== "refused"; }, onChange: (on) => changes.push(on), max: 3 });

assert.equal(hold.show({ title: "before" }), true, "shown at once while the guard is off");
assert.equal(hold.show({ title: "refused" }), false, "and the system's answer is passed on");
assert.deepEqual(shown, ["before", "refused"]);

hold.set(true);
assert.equal(hold.on, true);
for (const title of ["a", "b", "c", "d"]) assert.equal(hold.show({ title }), true, "held counts as handled");
assert.deepEqual(shown, ["before", "refused"], "nothing is shown while the guard is on");
assert.equal(hold.waiting, 3, "at most max wait");
hold.set(true);
assert.deepEqual(changes, [true], "turning on twice is heard once");

hold.set(false);
assert.deepEqual(shown, ["before", "refused", "a", "b", "c"], "shown in order once the guard is off");
assert.equal(hold.waiting, 0);
assert.deepEqual(changes, [true, false]);
hold.set(false);
assert.deepEqual(changes, [true, false], "turning off twice is heard once");
hold.set("yes");
assert.equal(hold.on, false, "only true turns it on");

// main.js: every notification goes through the hold, and the guard drives it.
const main = fs.readFileSync(path.join(__dirname, "../src/main/main.js"), "utf8");
assert.match(main, /createExamShield\(\{ BrowserWindow, onChange: screenGuardChanged \}\)/, "the shield tells the hold when it turns on or off");
assert.match(main, /const screenGuardChanged = \(on\) => notificationHold\.set\(on\);/);
assert.match(main, /present: \(options\) => presentNotification\(Notification, options, showMainWindow\)/);
assert.equal((main.match(/presentNotification\(Notification/g) || []).length, 1, "nothing else shows a notification past the hold");
const handler = main.slice(main.indexOf('handleTrusted("show-notification"'), main.indexOf('handleTrusted("show-notification"') + 300);
assert.match(handler, /return showNotification\(/, "reminders go through the hold");

console.log("Notification hold tests passed (held while the guard is on, shown in order after, at most max, every notification through it).");
