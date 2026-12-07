"use strict";

// The leave rule shared by the Kana Test and (later) the official exam:
// one warning, then the end; one trip away is one leave; nothing counts
// while not watching.

const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const LeaveWatch = require("../src/shared/leave-watch.js");

assert.equal(LeaveWatch.WARNINGS, 1);
assert.ok(Object.isFrozen(LeaveWatch));

{
  const watch = LeaveWatch.create();
  assert.equal(watch.left("blur"), null, "nothing counts before the test starts");
  watch.start();
  assert.deepEqual(watch.left("blur"), { leaves: 1, reason: "blur", ended: false }, "the first leave warns");
  assert.equal(watch.left("hidden"), null, "blur then minimise is one trip away");
  assert.equal(watch.returned(), true);
  assert.equal(watch.returned(), false, "back only once");
  assert.deepEqual(watch.left("hidden"), { leaves: 2, reason: "hidden", ended: true }, "the second ends the test");
}

{
  // Paused (the warning or a question is up): leaving doesn't count; resume
  // counts again from where it was.
  const watch = LeaveWatch.create();
  watch.start();
  watch.left();
  watch.pause();
  watch.returned();
  assert.equal(watch.left(), null, "not while paused");
  watch.resume();
  assert.equal(watch.away, false);
  assert.deepEqual(watch.left(), { leaves: 2, reason: "blur", ended: true });
  watch.stop();
  assert.equal(watch.left(), null, "not after the test");
}

{
  // A saved attempt's leaves carry over; damage counts as none.
  const watch = LeaveWatch.create();
  watch.start(1);
  assert.equal(watch.left().ended, true);
  watch.start("x");
  assert.equal(watch.left().ended, false);
  const lenient = LeaveWatch.create({ warnings: 2 });
  lenient.start();
  lenient.left(); lenient.returned();
  assert.equal(lenient.left().ended, false);
  lenient.returned();
  assert.equal(lenient.left().ended, true);
}

{
  // The page's side: blur, hidden and sleep leave; focus returns; stopping
  // takes the page's listeners away.
  const win = new EventEmitter();
  win.addEventListener = win.on;
  win.removeEventListener = win.off;
  const doc = new EventEmitter();
  doc.addEventListener = doc.on;
  doc.removeEventListener = doc.off;
  doc.visibilityState = "visible";
  win.document = doc;
  let suspend = null;
  win.desktop = { onSystemSuspend: (callback) => { suspend = callback; } };
  const seen = [];
  const stop = LeaveWatch.listen(win, { onLeave: (reason) => seen.push(reason), onReturn: () => seen.push("back") });
  win.emit("blur");
  win.emit("focus");
  doc.emit("visibilitychange");
  doc.visibilityState = "hidden";
  doc.emit("visibilitychange");
  suspend();
  assert.deepEqual(seen, ["blur", "back", "hidden", "sleep"]);
  stop();
  win.emit("blur");
  suspend();
  assert.deepEqual(seen, ["blur", "back", "hidden", "sleep"], "nothing after stopping");
}

console.log("Leave watch tests passed.");
