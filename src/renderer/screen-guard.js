// The screen guard: on while a certification sitting's questions or a Kana
// Test's items are on screen. Screenshots, Snipping Tool crops and screen
// recordings show black, and the copy, cut, select-all, print and save keys
// do nothing (main/exam-shield.js, through desktop.examGuard). The page
// itself refuses copying, cutting, dragging, selecting and its menu, and goes
// black whenever Skoura isn't the active window, as when the Snipping Tool
// opens over it.
//
// Made for the certification exam (the class names are the exam's) and
// shared with the Kana Test: each turns it on and off under its own name,
// and it stays on while either wants it.

(function exposeScreenGuard(root) {
  const owners = new Map();
  const cover = document.createElement("div");
  cover.className = "exam-guard-cover";
  cover.hidden = true;
  cover.setAttribute("aria-hidden", "true");
  const coverText = document.createElement("p");
  cover.append(coverText);
  document.body.append(cover);

  const active = () => owners.size > 0;
  const refuseWhileGuarded = (event) => {
    if (active()) event.preventDefault();
  };
  ["copy", "cut", "contextmenu", "dragstart", "selectstart"].forEach((type) => document.addEventListener(type, refuseWhileGuarded, true));
  root.addEventListener("blur", () => { if (active()) cover.hidden = false; });
  root.addEventListener("focus", () => { cover.hidden = true; });

  // text: what the black cover says while Skoura isn't the active window.
  function set(owner, on, { text = "Hidden while Skoura isn't the active window." } = {}) {
    const was = active();
    if (on) owners.set(owner, text);
    else owners.delete(owner);
    const now = active();
    if (now) coverText.textContent = [...owners.values()].at(-1);
    if (was === now) return now;
    document.documentElement.classList.toggle("is-exam-guarded", now);
    if (now) root.getSelection()?.removeAllRanges();
    cover.hidden = !now || document.hasFocus();
    // Read each time: the tests put their own desktop in place.
    void root.desktop?.examGuard?.(now)?.catch?.(() => {});
    return now;
  }

  root.ScreenGuard = Object.freeze({
    set,
    get active() { return active(); },
    owns: (owner) => owners.has(owner)
  });
})(window);
