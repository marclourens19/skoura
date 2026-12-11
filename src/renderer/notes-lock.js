// Notes is closed while a marked test or quiz runs (main/notes-lock.js holds
// the lock, so a crash or a reload doesn't open it again). Each test turns
// it on under its own name before its cover or first question shows, and
// off when its results show, as with the screen guard:
// NotesLock.set("kana-test", true).
//
// While it is on: Notes' own window is closed and can't be opened, the
// sidebar's Notes is greyed out with a tooltip saying why, the sections'
// Notes buttons hide, and Notes can't be shown (navigation-controller.js).

(function exposeNotesLock(root) {
  const LOCKED_TEXT = "Notes is closed until the test ends.";
  const owners = new Set();
  // What the main process says: a test of this page, or one from before a
  // crash or reload that isn't settled yet.
  let held = false;
  const listeners = new Set();
  const active = () => owners.size > 0 || held;
  let shown = null;

  function show() {
    const now = active();
    if (now === shown) return;
    shown = now;
    document.documentElement.classList.toggle("is-notes-locked", now);
    const nav = document.getElementById("notesNav");
    if (nav) {
      if (now) {
        nav.setAttribute("aria-disabled", "true");
        nav.dataset.tooltip = LOCKED_TEXT;
      } else {
        nav.removeAttribute("aria-disabled");
        nav.dataset.tooltip = nav.querySelector(":scope > span:not(.sidebar-icon)")?.textContent.trim() || "Notes";
      }
    }
    listeners.forEach((listener) => listener(now));
  }

  const heard = (reply) => {
    if (reply && typeof reply.locked === "boolean") held = reply.locked;
    show();
    return active();
  };

  // Resolves once the main process has the change (and Notes' window is gone).
  function set(owner, on) {
    if (on) owners.add(owner);
    else owners.delete(owner);
    show();
    const lock = root.desktop?.notesLock;
    if (!lock) return Promise.resolve(active());
    return Promise.resolve(lock.set(owner, on)).then(heard, () => active());
  }

  root.desktop?.notesLock?.onChange?.(heard);
  // This page has just loaded: nothing of its own is running yet.
  const ready = Promise.resolve(root.desktop?.notesLock?.settle?.()).then(heard, () => active());

  root.NotesLock = Object.freeze({
    set,
    ready,
    text: LOCKED_TEXT,
    get active() { return active(); },
    owns: (owner) => owners.has(owner),
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  });
})(window);
