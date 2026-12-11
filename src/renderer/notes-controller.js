// Notes in Skoura's own window: the Notes view and its place beside Skoura's
// sidebar. Loaded on demand by ensureNotesFeature(). The Notes area itself
// (notes-area.js) also runs in the Notes window; this file is Skoura's side.
//
// One sidebar at a time: showing the page list folds Skoura's sidebar to its
// rail; opening Skoura's sidebar (its toggle or Ctrl+B) folds the page list
// away; hiding the page list leaves the rail as it is. Leaving Notes gives
// the sidebar back to the learner's own choice, which Notes never changes.
// The page list's own open or closed state is remembered.
//
// Leaving Notes for another section saves the page at once; so does Skoura
// quitting, sleeping or hiding its window (the main process asks first).
//
// Notes beside Skoura: while Notes is in its own window, this view shows one
// card (Bring it back, Show it) and a section's Notes button opens its page
// there. When that window closes, this view opens the page it was on.
let notesArea = null;
let stopHearingSidebar = null;
let notesAway = false;
let notesAwayCard = null;

function notesAwayView() {
  const wrap = document.createElement("div");
  wrap.className = "notes-away";
  const card = document.createElement("div");
  card.className = "kh-card notes-away-card";
  const icon = document.createElement("img");
  icon.className = "notes-away-icon";
  icon.src = "../assets/icons/notes.png";
  icon.alt = "";
  icon.draggable = false;
  const title = document.createElement("h2");
  title.textContent = "Notes is open in its own window.";
  const text = document.createElement("p");
  text.textContent = "Your pages are there, beside Skoura.";
  const row = document.createElement("div");
  row.className = "notes-away-actions";
  const back = document.createElement("button");
  back.type = "button";
  back.className = "button kh-button-outline notes-away-back";
  back.textContent = "Bring it back";
  back.addEventListener("click", () => window.desktop?.notesWindow?.close());
  const show = document.createElement("button");
  show.type = "button";
  show.className = "button kh-button-outline notes-away-show";
  show.textContent = "Show it";
  show.addEventListener("click", () => window.desktop?.notesWindow?.open());
  row.append(back, show);
  card.append(icon, title, text, row);
  wrap.append(card);
  return wrap;
}

// Notes' window opened or closed. Opened: the card shows at once and this
// view's copy saves, then stops saving (the main process takes the window's
// saves only, from then on). Closed: the copy is read again from what the
// window saved, then shows. One change at a time, in order.
let notesSettling = Promise.resolve();
function setNotesAway(away) {
  if (notesAway === away) return notesSettling;
  notesAway = away;
  setNotesBeside(away);
  if (away) showNotesAway();
  notesSettling = notesSettling
    .then(() => (notesArea ? (away ? notesArea.pause() : notesArea.resume()) : null))
    .catch(() => {})
    .then(() => { if (!away && !notesAway) showNotesAway(); });
  return notesSettling;
}

// Closes Notes' own window (it saves first) and waits until this view has
// read the notes again. Settings does this before restoring a backup or
// deleting all data.
async function closeNotesBeside() {
  await window.desktop?.notesWindow?.close();
  await notesSettling;
}

function showNotesAway() {
  if (!notesArea) return;
  elements.notesView.classList.toggle("is-away", notesAway);
  const area = elements.notesView.querySelector(".notes-area");
  if (area) area.inert = notesAway;
  if (notesAway) {
    if (!elements.notesView.hidden) holdSidebar(null);
    if (elements.notesView.contains(document.activeElement)) notesAwayCard.querySelector(".notes-away-show")?.focus();
  } else if (!elements.notesView.hidden) {
    holdSidebar(notesPagesOpen ? true : shownSidebarCollapsed());
  }
}

// Opens Notes beside Skoura (or brings its window forward). This view stops
// saving first, so only the window writes from then on.
async function openNotesBeside() {
  await setNotesAway(true);
  try {
    const opened = await window.desktop?.notesWindow?.open();
    if (!opened?.ok) throw new Error("Notes' window didn't open.");
  } catch {
    await setNotesAway(false);
  }
}

window.desktop?.notesWindow?.onChange(({ open }) => { setNotesAway(open); });
// What can be linked, for Notes' window: from this window's own data.
window.desktop?.notesWindow?.answerCatalogue(() => notesHost.linkCatalogue());
// A link clicked in Notes' window opens here.
window.desktop?.notesWindow?.onOpenLink((ref) => { notesHost?.openSkouraLink(ref); });

function setNotesPagesOpen(open, { animate = true } = {}) {
  notesArea.setPagesOpen(open, { animate });
  if (open && !notesAway) holdSidebar(true);
  if (notesPagesOpen !== open) {
    notesPagesOpen = open;
    saveSettings();
  }
}

function activateNotes() {
  if (!notesArea) {
    notesArea = NotesArea.create(elements.notesView, {
      host: notesHost,
      pagesOpen: notesPagesOpen,
      onPagesToggle: (open) => setNotesPagesOpen(open),
      beside: window.desktop?.notesWindow ? { open: () => openNotesBeside() } : null
    });
    window.desktop?.notes?.onSaveNow?.(() => notesArea.saveNow());
    elements.notesView.querySelectorAll(".notes-scrollbar").forEach(useSkouraScrollbar);
    notesAwayCard = notesAwayView();
    elements.notesView.append(notesAwayCard);
    window.desktop?.notesWindow?.state().then((state) => {
      if (state?.open) setNotesAway(true);
    }, () => {});
  }
  if (notesAway) {
    holdSidebar(null);
    showNotesAway();
  } else {
    holdSidebar(notesPagesOpen ? true : shownSidebarCollapsed());
  }
  notesArea.setPagesOpen(notesPagesOpen, { animate: false });
  stopHearingSidebar?.();
  stopHearingSidebar = onSidebarChange((collapsed) => {
    if (!notesAway && !collapsed && notesArea.pagesOpen()) setNotesPagesOpen(false);
  });
}

// Skoura's own scroll bar on the page list and the page. It follows the
// scrolling part's size, and also what is inside it as that grows or
// shrinks (typing, opening another page).
function useSkouraScrollbar(track) {
  const scroller = track.previousElementSibling;
  const update = createScrollbarController(scroller, track, track.firstElementChild,
    () => !elements.notesView.hidden && track.isConnected, track.dataset.label);
  let queued = false;
  const soon = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  };
  const sizes = new ResizeObserver(soon);
  const watch = () => {
    sizes.disconnect();
    sizes.observe(scroller);
    [...scroller.children].forEach((child) => sizes.observe(child));
    soon();
  };
  new MutationObserver(watch).observe(scroller, { childList: true });
  watch();
}

// Asks Notes' window to open a page, and brings it forward.
function notesInWindow(kind, value) {
  return Promise.resolve(window.desktop?.notesWindow?.relay(kind, value)).then(() => null, () => null);
}

function deactivateNotes() {
  notesArea?.saveNow();
  stopHearingSidebar?.();
  stopHearingSidebar = null;
  holdSidebar(null);
}

// Ctrl+\ shows or hides the page list while Notes is showing.
document.addEventListener("keydown", (event) => {
  if (!event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.code !== "Backslash") return;
  if (!notesArea || notesAway || elements.notesView.hidden || document.querySelector("dialog[open]")) return;
  event.preventDefault();
  if (!event.repeat) setNotesPagesOpen(!notesArea.pagesOpen());
});

// Ctrl+K searches the notes while Notes is showing.
document.addEventListener("keydown", (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.code !== "KeyK") return;
  if (!notesArea || notesAway || elements.notesView.hidden || document.querySelector("dialog[open]")) return;
  event.preventDefault();
  if (!event.repeat) notesArea.search();
});

registerRendererController("notes", {
  elements: ownRendererElements({ prefixes: ["notes"] }),
  render: () => {},
  activate: activateNotes,
  deactivate: deactivateNotes,
  // A section's Notes button: the page about that lesson, kanji, word or
  // book (navigation-controller.js shows Notes first).
  // While Notes is in its own window, these open there.
  openFor: (ref) => (notesAway ? notesInWindow("openFor", ref)
    : notesArea ? notesArea.openFor(ref) : Promise.resolve(null)),
  // Grammar's Dictionary: a pattern's page in the Grammar log page, and the
  // Grammar log page itself.
  addGrammarPoint: (point) => (notesAway ? notesInWindow("addGrammarPoint", point)
    : notesArea ? notesArea.addGrammarPoint(point) : Promise.resolve(null)),
  openGrammarLog: () => (notesAway ? notesInWindow("openGrammarLog", null)
    : notesArea ? notesArea.openGrammarLog() : Promise.resolve(null))
});
