// Focus practice: the shared Set up -> Practise -> Summary structure for the
// practice sections. A section supplies its own content and rules; this file
// owns the parts that must behave the same everywhere:
// - switching between the three states and moving keyboard focus with them,
// - app-level focus mode (the sidebar disappears while a round runs),
// - the live region that announces each prompt and result,
// - number keys 1 to 9 for multiple-choice answers,
// - the gear settings popover on the setup screen.
// A round ends only when the learner chooses to end it (the section's own
// End session button), or when another view takes over.
// See "Focus practice" in docs/ARCHITECTURE.md for the markup it expects.

const focusPracticeSessions = new Map();
let focusPracticeOwner = null;

// Focus mode is one app-level state, not a per-section style, so the sidebar
// is hidden and restored the same way whichever section owns the round.
function setFocusPracticeOwner(owner) {
  focusPracticeOwner = owner || null;
  const shell = document.querySelector(".desktop-shell");
  const sidebar = document.querySelector(".app-sidebar");
  shell?.classList.toggle("is-focus-practice", Boolean(focusPracticeOwner));
  if (focusPracticeOwner) shell?.setAttribute("data-focus-practice", focusPracticeOwner);
  else shell?.removeAttribute("data-focus-practice");
  if (sidebar) sidebar.inert = Boolean(focusPracticeOwner);
}

function createFocusPractice({
  name,
  view,
  root,
  onLeaveRound = () => {},
  onStateChange = () => {},
  onSummaryEscape = null,
  carry = []
}) {
  if (!name || !root) throw new Error("Focus practice needs a name and a root element.");
  const pages = Object.fromEntries(["setup", "practice", "summary"].map((state) => (
    [state, root.querySelector(`[data-practice-state="${state}"]`)]
  )));
  if (!pages.setup || !pages.practice || !pages.summary) {
    throw new Error(`Focus practice "${name}" is missing a setup, practice or summary page.`);
  }
  const live = root.querySelector("[data-practice-live]");
  let state = "setup";

  function moveCarriedElements() {
    const slot = root.querySelector(`[data-practice-carry-slot="${state}"]`);
    if (!slot) return;
    carry.forEach((element) => {
      if (element && element.parentElement !== slot) slot.append(element);
    });
  }

  function focusTarget(target) {
    const element = typeof target === "string" ? root.querySelector(target) : target;
    const fallback = pages[state].querySelector("[data-practice-autofocus]")
      || pages[state].querySelector("h1, h2");
    const focusable = element || fallback;
    if (!focusable) return;
    if (!focusable.matches("button, input, select, textarea, [tabindex]")) focusable.tabIndex = -1;
    requestAnimationFrame(() => {
      if (!pages[state].hidden && !document.querySelector("dialog[open]")) {
        focusable.focus({ preventScroll: false });
      }
    });
  }

  function show(next, { focus = null } = {}) {
    if (!pages[next]) throw new Error(`Unknown focus practice state: ${next}`);
    const previous = state;
    state = next;
    Object.entries(pages).forEach(([key, page]) => { page.hidden = key !== state; });
    root.dataset.focusState = state;
    if (state === "practice") setFocusPracticeOwner(name);
    else if (focusPracticeOwner === name) setFocusPracticeOwner(null);
    moveCarriedElements();
    onStateChange(state, previous);
    if (focus !== false) focusTarget(focus);
  }

  function announce(message) {
    if (!live || !message) return;
    live.textContent = "";
    // A fresh text node in a later task makes screen readers repeat a message
    // that happens to match the previous one ("Correct." twice in a row).
    window.setTimeout(() => { live.textContent = String(message); }, 30);
  }

  // Leaves the round without a summary, for navigation the learner did not
  // start from inside the round (a Today hand-off, a notification).
  function release() {
    if (state === "setup") return;
    onLeaveRound();
    show("setup", { focus: false });
  }

  function handleKeydown(event) {
    if (root.hidden || pages[state].hidden || event.defaultPrevented) return;
    // A modal (a <dialog>, or an in-page alertdialog such as the exam's
    // hand-in confirmation) takes the keys; number keys don't answer behind it.
    if (document.querySelector("dialog[open], [role='alertdialog'][aria-modal='true']")) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (state === "practice") {
      const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
      // A held key repeats; it answers one card, not the ones after it.
      if (typing || event.repeat || !/^[0-9]$/.test(event.key)) return;
      const choice = pages.practice.querySelector(`[data-choice-index="${event.key}"]:not([disabled]):not([hidden])`);
      if (choice) {
        event.preventDefault();
        choice.click();
      }
    } else if (state === "summary" && event.key === "Escape" && onSummaryEscape) {
      event.preventDefault();
      onSummaryEscape();
    }
  }

  document.addEventListener("keydown", handleKeydown);

  const session = Object.freeze({
    name,
    view,
    root,
    show,
    announce,
    release,
    focus: focusTarget,
    get state() { return state; }
  });
  focusPracticeSessions.set(name, session);
  moveCarriedElements();
  return session;
}

// The gear on a setup screen: a button that opens a small settings panel.
// Esc or a click outside closes it and returns focus to the gear.
function bindFocusPracticePopover(button, panel) {
  const setOpen = (open, { returnFocus = false } = {}) => {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    if (open) {
      // The panel scrolls rather than run past the bottom of the window,
      // however low the gear sits (large text pushes it down).
      panel.style.maxHeight = "";
      const room = innerHeight - panel.getBoundingClientRect().top - 12;
      if (room > 0 && panel.scrollHeight > room) panel.style.maxHeight = `${Math.max(160, room)}px`;
      requestAnimationFrame(() => panel.querySelector("button, input, select")?.focus());
    } else if (returnFocus) {
      button.focus();
    }
  };
  button.addEventListener("click", () => setOpen(panel.hidden));
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false, { returnFocus: true });
  });
  document.addEventListener("pointerdown", (event) => {
    if (panel.hidden || panel.contains(event.target) || button.contains(event.target)) return;
    setOpen(false);
  });
  panel.addEventListener("focusout", (event) => {
    if (panel.hidden || !event.relatedTarget) return;
    if (!panel.contains(event.relatedTarget) && event.relatedTarget !== button) setOpen(false);
  });
  setOpen(false);
  return { close: () => setOpen(false), get open() { return !panel.hidden; } };
}

// Called by showView before another view appears, so focus mode can never
// outlive the section that started it.
function releaseFocusPracticeFor(view) {
  focusPracticeSessions.forEach((session) => {
    if (session.view !== view) session.release();
  });
  if (focusPracticeOwner && !focusPracticeSessions.has(focusPracticeOwner)) setFocusPracticeOwner(null);
}

window.FocusPractice = Object.freeze({
  create: createFocusPractice,
  bindPopover: bindFocusPracticePopover,
  releaseFor: releaseFocusPracticeFor,
  get owner() { return focusPracticeOwner; }
});
