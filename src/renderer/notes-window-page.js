// Notes beside Skoura: the page of Notes' own window (notes.html). Only the
// notes run here. What can be linked and opening a link come from Skoura's
// own window, through the main process; the theme follows Skoura's.
(function startNotesWindow(root) {
  "use strict";

  const bridge = root.desktop;
  const holder = document.getElementById("notesView");

  function followTheme(theme) {
    if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
    else delete document.documentElement.dataset.theme;
  }
  bridge.notesWindow.theme().then(followTheme, () => {});
  bridge.notesWindow.onTheme(followTheme);

  const twoDigits = (number) => String(number).padStart(2, "0");
  const todayKey = (date = new Date()) => `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;

  const host = root.NotesHost.create({
    store: bridge.notes,
    openSkouraLink: (ref) => bridge.notesWindow.openLink(ref),
    linkCatalogue: async () => {
      const answer = await bridge.notesWindow.linkCatalogue();
      if (!answer?.ok || !Array.isArray(answer.entries)) throw new Error("Skoura's lessons aren't ready yet.");
      return answer.entries;
    },
    todayStudy: () => ({ date: todayKey() }),
    lock: { isOn: () => false, onChange: () => () => {} }
  });

  // The page list starts folded. » opens it beside the page, which moves
  // over to make room; a window too narrow for both shows the list across
  // the whole window (notes.css), and then choosing a page folds it away.
  const NARROW = root.matchMedia("(max-width: 599px)");
  const over = () => NARROW.matches;
  const area = root.NotesArea.create(holder, {
    host,
    pagesOpen: false,
    inWindow: true,
    onPagesToggle: (open) => setPagesOpen(open),
    onShow: () => {
      if (over() && area?.pagesOpen()) setPagesOpen(false);
    }
  });

  // The keyboard goes with it: to « when it opens, to » when it folds.
  function setPagesOpen(open) {
    const hadFocus = holder.contains(document.activeElement);
    area.setPagesOpen(open);
    const into = holder.querySelector(open ? ".notes-pages-hide" : ".notes-pages-show");
    if (hadFocus && into && !into.hidden && !holder.contains(document.activeElement)) into.focus();
    else if (open && into) into.focus();
  }

  bridge.notes.onSaveNow(() => area.saveNow());

  // Skoura's window asks for a page (a section's Notes button).
  bridge.notesWindow.onOpenPage(async (kind, value) => {
    await area.ready();
    if (kind === "openFor") area.openFor(value);
    else if (kind === "addGrammarPoint") area.addGrammarPoint(value);
    else if (kind === "openGrammarLog") area.openGrammarLog();
  });

  // Skoura's own slim scroll bars, as in Skoura's window.
  holder.querySelectorAll(".notes-scrollbar").forEach((track) => {
    const scroller = track.previousElementSibling;
    const update = createScrollbarController(scroller, track, track.firstElementChild,
      () => track.isConnected, track.dataset.label);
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
  });

  const dialogOpen = () => Boolean(document.querySelector("dialog[open]"));
  document.addEventListener("keydown", (event) => {
    const ctrl = event.ctrlKey || event.metaKey;
    // Ctrl+\ shows or hides the page list; Ctrl+K searches.
    if (ctrl && !event.altKey && !event.shiftKey && (event.code === "Backslash" || event.code === "KeyK")) {
      if (dialogOpen()) return;
      event.preventDefault();
      if (event.repeat) return;
      if (event.code === "KeyK") area.search();
      else setPagesOpen(!area.pagesOpen());
      return;
    }
    // Escape folds the page list away when it is over the page.
    if (event.key !== "Escape" || event.defaultPrevented || !over() || !area.pagesOpen() || dialogOpen()) return;
    if (document.querySelector(".notes-menu")) return;
    const active = document.activeElement;
    if (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) return;
    event.preventDefault();
    setPagesOpen(false);
  });

  // A click on the page folds the page list away when it is over it.
  holder.addEventListener("pointerdown", (event) => {
    if (!over() || !area.pagesOpen()) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest(".notes-pages, .notes-menu, dialog")) return;
    setPagesOpen(false);
  });
})(window);
