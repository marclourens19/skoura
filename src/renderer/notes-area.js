// The Notes area: the page list on the left and the page on the right.
//
// Runs in Skoura's own window (inside #notesView) and in the Notes window, so
// it reaches nothing of Skoura's but what it is given: the Notes host and a
// few callbacks from the page that holds it.
//
//   NotesArea.create(root, { host, pagesOpen, onPagesToggle })
//     pagesOpen      whether the page list starts open
//     onPagesToggle  called with true or false when the learner shows or
//                    hides the page list (« and »); the holder decides
//   area.setPagesOpen(open, { animate })   show or hide the page list
//   area.pagesOpen()                       whether it is open now
//   area.saveNow()                         save everything still waiting;
//                                          resolves when it is on disk
//   area.openFor(ref)                      open the page about one lesson,
//                                          kanji, word or book, or make it;
//                                          resolves with its id or null
//
// Every change goes through the notes model and is saved by itself: changes
// in the page list at once, typing 600 ms after it stops, and anything still
// waiting when the learner leaves the page or Skoura asks (quitting, sleep,
// closing the window). A new page's own file is saved before the notebook,
// so a crash between the two can't lose the page (the store puts it back).
// Pages keep their details in their own files too, so a lost notebook can be
// rebuilt from them. A save that fails is tried again until it works.

(function exposeNotesArea(root) {
  "use strict";

  const { el, button, lineIcon, glyph, symbol, pageGlyph, openMenu, closeMenu, createNote } = root.NotesUi;
  const Model = root.NotesModel;
  const GrammarLog = root.NotesGrammarLog;
  const Journal = root.NotesJournal;
  const Plan = root.NotesPlan;
  const Search = root.NotesSearch;
  // Pages the index reads from disk at start-up, between pauses.
  const INDEX_BATCH = 25;
  const NOTES_ICON = "../assets/icons/notes.png";
  const PLACES = Object.freeze({
    journal: { name: "Journal", icon: "journal" },
    plans: { name: "Study plans", icon: "plan" },
    trash: { name: "Trash", icon: "trash" }
  });
  // The section icon a Skoura link shows, by what it points at.
  const linkIcon = (type) => `../assets/icons/${root.SkouraLinks.ICONS[type] || "notes"}.png`;
  // Page icons to choose from, after the title's own letters.
  const ICON_CHOICES = Array.from("文語漢読書話聞見日本学習記復試練字音あアA1");
  const ICON_GRID = 21;
  const iconLabel = (name) => name.replace(/-/g, " ");
  const SAVE_AFTER_MS = 600;
  // Typing that never pauses that long is still saved this often, so a
  // crash or a power cut loses at most the last few seconds.
  const SAVE_WHILE_TYPING_MS = 2000;
  const RETRY_SECONDS = 3;
  // "Saving…" shows only for a save that takes a moment, so quick saves
  // while typing don't make the bar flicker.
  const SAVING_SHOWS_AFTER_MS = 250;
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];

  function foldButton(className, label, icon) {
    const element = button(`sidebar-toggle ${className}`);
    element.setAttribute("aria-label", label);
    element.dataset.tooltip = `${label} (Ctrl+\\)`;
    element.append(lineIcon(icon, ""));
    return element;
  }

  // A square button in the page's top bar, with a tooltip under it.
  function toolButton(className, label, icon) {
    const element = button(`notes-tool ${className}`);
    element.setAttribute("aria-label", label);
    element.dataset.tooltip = label;
    element.append(lineIcon(icon));
    return element;
  }

  // ---- When a page was edited --------------------------------------------------

  const twoDigits = (number) => String(number).padStart(2, "0");
  const clock = (date) => `${date.getHours()}:${twoDigits(date.getMinutes())}`;
  const dayStart = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

  function dayName(time, now) {
    const date = new Date(time);
    const days = Math.round((dayStart(new Date(now)) - dayStart(date)) / 86400000);
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    const name = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
    return date.getFullYear() === new Date(now).getFullYear() ? name : `${name} ${date.getFullYear()}`;
  }

  // The bar: "Edited just now", "Edited 5 minutes ago", "Edited today, 9:41",
  // "Edited yesterday", "Edited 2 November".
  function editedLine(time, now = Date.now()) {
    const minutes = Math.floor((now - time) / 60000);
    if (minutes < 1) return "Edited just now";
    if (minutes < 60) return `Edited ${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    const day = dayName(time, now);
    if (day === "Today") return `Edited today, ${clock(new Date(time))}`;
    return `Edited ${day === "Yesterday" ? "yesterday" : day}`;
  }

  // The Edited property: "Today, 9:41", "Yesterday, 20:15", "2 November, 8:05".
  function editedWhen(time, now = Date.now()) {
    const day = dayName(time, now);
    return /\d{4}$/.test(day) ? day : `${day}, ${clock(new Date(time))}`;
  }

  // beside: { open() } in Skoura's own window, to open Notes beside Skoura.
  // inWindow: true in that window, where the page list folds over the page.
  // onShow: called when another page or place comes on screen.
  function create(rootElement, { host, pagesOpen = true, onPagesToggle = () => {}, beside = null, inWindow = false, onShow = () => {} } = {}) {
    if (!host || typeof host.todayStudy !== "function") throw new TypeError("The Notes area needs the Notes host.");

    // Skoura's own slim scroll bar beside a scrolling part, in place of the
    // system one. The holder brings it to life (Skoura's window does it in
    // notes-controller.js); until then it stays hidden.
    const scrollbar = (id, label) => {
      const track = el("div", "settings-scrollbar notes-scrollbar");
      track.id = id;
      track.hidden = true;
      track.dataset.label = label;
      track.append(el("div", "settings-scrollbar-thumb"));
      return track;
    };

    const area = el("div", `notes-area${inWindow ? " is-window" : ""}`);
    const pages = el("nav", "notes-pages");
    pages.setAttribute("aria-label", "Your notes");
    const pagesHead = el("div", "notes-pages-head");
    const hide = foldButton("notes-pages-hide", "Hide pages", "hidePages");
    pagesHead.append(el("span", "notes-pages-label", "Your notes"), hide);
    pages.append(pagesHead);
    const pagesTrack = scrollbar("notesPagesScrollbar", "Page list position");

    const page = el("section", "notes-page");
    page.setAttribute("aria-label", "Page");
    const bar = el("div", "notes-bar");
    const show = foldButton("notes-pages-show", "Show pages", "showPages");
    const crumbs = el("nav", "notes-crumbs");
    crumbs.setAttribute("aria-label", "Where you are");
    const saveLine = el("span", "notes-save");
    saveLine.setAttribute("role", "status");
    const tools = el("div", "notes-tools");
    const besideButton = toolButton("notes-page-beside", "Open beside Skoura", "beside");
    if (inWindow) besideButton.hidden = true;
    else if (!beside) {
      besideButton.setAttribute("aria-disabled", "true");
      besideButton.dataset.tooltip = "Open beside Skoura: coming soon";
    }
    const star = toolButton("notes-page-star", "Add to Favorites", "star");
    const more = toolButton("notes-page-more", "More", "dots");
    more.setAttribute("aria-haspopup", "menu");
    tools.append(besideButton, star, more);
    bar.append(show, crumbs, saveLine, tools);
    const scroll = el("div", "notes-scroll");
    const scrollFrame = el("div", "notes-scroll-frame");
    scrollFrame.append(scroll, scrollbar("notesPageScrollbar", "Page position"));
    page.append(bar, scrollFrame);

    area.append(pages, page);
    rootElement.replaceChildren(area);
    const note = createNote(area);

    // ---- The page list folds ------------------------------------------------

    let open = Boolean(pagesOpen);
    function setPagesOpen(next, { animate = true } = {}) {
      open = Boolean(next);
      area.classList.toggle("is-animating", animate);
      area.classList.toggle("is-pages-hidden", !open);
      pages.inert = !open;
      show.hidden = open;
      hide.setAttribute("aria-expanded", String(open));
      show.setAttribute("aria-expanded", String(open));
    }
    hide.addEventListener("click", () => onPagesToggle(false));
    show.addEventListener("click", () => onPagesToggle(true));
    setPagesOpen(open, { animate: false });

    // ---- The notebook -------------------------------------------------------

    let notebook = null;
    let readOnly = false;
    // Every page's text, for search: read from the page files at start-up,
    // kept up to date as pages are typed in and saved.
    let index = Search.createIndex();
    let indexRun = 0;
    let finding = null;
    // What the page shows: { kind: "page", id, from }, { kind: "journal",
    // date, mode: "day" | "month", month: "yyyy-mm" }, or { kind: "plans" |
    // "trash" }. from is the list a page was opened from.
    let current = null;
    // The page on screen: its parts, its editor once its text has loaded,
    // and whether the editor has changes not yet taken for saving.
    let shown = null;
    // Where the caret and the scroll were in each page left this time.
    const places = new Map();

    // Skoura's catalogue of what can be linked, asked for once a page is
    // open and kept: links and cards draw from it, and the "@" menu
    // searches it.
    const catalogue = { entries: null, find: null, loading: null };
    function loadCatalogue() {
      if (!catalogue.loading) {
        catalogue.loading = host.linkCatalogue().then((entries) => {
          catalogue.entries = entries;
          catalogue.find = root.SkouraLinks.finder(entries);
          shown?.editor?.links.redraw();
          // Only a Lesson chip has a name to bring up to date.
          if (shown?.props && notebook?.pages[shown.id]?.links?.lesson) drawProps(notebook.pages[shown.id]);
          return entries;
        }, (error) => {
          catalogue.loading = null;
          throw error;
        });
      }
      return catalogue.loading;
    }
    const links = Object.freeze({
      find: (ref) => (catalogue.find ? catalogue.find(ref) : undefined),
      open: (ref) => host.openSkouraLink(ref),
      icon: linkIcon
    });
    const menuLinks = Object.freeze({ entries: () => catalogue.entries, load: loadCatalogue, icon: linkIcon });

    // ---- The learner's pictures ------------------------------------------------
    //
    // A file is read here first: turned the right way up (as a phone took
    // it), at most 2,400 px on its long side, as PNG or JPEG. The main
    // process then decodes and encodes it again whatever arrives, so only
    // the picture itself is kept.

    const PICTURE_LONG_SIDE = 2400;
    const PICTURE_MAX_BYTES = 20 * 1024 * 1024;
    async function pictureBytes(file) {
      let bitmap = null;
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      } catch {
        // Not one the page can read: the main process will say so.
        return new Uint8Array(await file.arrayBuffer());
      }
      try {
        const scale = Math.min(1, PICTURE_LONG_SIDE / Math.max(bitmap.width, bitmap.height));
        const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
        const context = canvas.getContext("2d");
        context.imageSmoothingQuality = "high";
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const photo = file.type === "image/jpeg";
        const blob = await canvas.convertToBlob(photo ? { type: "image/jpeg", quality: 0.92 } : { type: "image/png" });
        return new Uint8Array(await blob.arrayBuffer());
      } finally {
        bitmap.close();
      }
    }
    const pictureCalls = Object.freeze({
      async add(file) {
        if (!(file instanceof Blob) || !/^image\//.test(file.type)) return { ok: false, error: "That file isn't a picture." };
        if (file.size > PICTURE_MAX_BYTES) return { ok: false, error: "That picture is bigger than 20 MB." };
        // Its size is read from its header before anything decodes it: a
        // small file can hold a picture far too large to decode. One whose
        // header can't be read goes to the main process as it is, which
        // reads it again and says what it is.
        const bytes = new Uint8Array(await file.arrayBuffer());
        const size = root.PictureSize.read(bytes);
        if (root.PictureSize.tooLarge(size)) return { ok: false, error: root.PictureSize.TOO_LARGE };
        return host.store.addPicture(size ? await pictureBytes(file) : bytes);
      },
      notice: ({ title, text }) => note.show({ title, text })
    });
    // The "/" menu's Picture: Windows' file picker, then each picture chosen.
    function choosePictures() {
      const target = shown;
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/png,image/jpeg,image/webp,image/gif,image/bmp";
      input.multiple = true;
      input.hidden = true;
      input.addEventListener("change", () => {
        const files = [...(input.files || [])];
        input.remove();
        if (files.length && shown === target && target?.editor) target.editor.blocks.pictures(files);
      }, { once: true });
      input.addEventListener("cancel", () => {
        input.remove();
        target?.editor?.focus();
      }, { once: true });
      area.append(input);
      target?.editor?.blocks.closeSlash?.();
      input.click();
    }

    // The pages a page shows inside it, as blocks (the editor's sub-pages).
    const subpageLinks = Object.freeze({
      find: (id) => (isLivePage(id) ? { title: notebook.pages[id].title } : null),
      glyph: (id) => pageGlyph(notebook.pages[id] || null),
      open: (id) => {
        if (isLivePage(id)) open_(id, "pages");
      },
      remove: (id) => {
        if (isLivePage(id)) trashPage([id], "pages");
      }
    });

    // Keeps the page on screen showing the pages inside it: a block for each
    // (but the Grammar log page, which lists its patterns its own way).
    function syncSubpages() {
      const editor = shown?.editor;
      if (!editor || readOnly || !isLivePage(shown.id)) return;
      if (GrammarLog.folderOf(notebook) === shown.id) return;
      editor.subpages.sync(Model.children(notebook, shown.id));
      editor.subpages.redraw();
    }

    // The "/" menu's Page: a page inside this one, its block where the "/"
    // was, and the new page opened to name it.
    function newSubpage() {
      const target = shown;
      if (!target?.editor) return;
      act(() => {
        const parentId = target.id;
        let next = notebook;
        if (!next.open.includes(parentId)) next = Model.setOpen(next, parentId, true);
        const made = Model.addPage(next, { parentId });
        fits(made.notebook);
        notebook = made.notebook;
        target.editor.blocks.subpage(made.id);
        target.editor.settle();
        capture();
        current = { kind: "page", id: made.id, from: "pages" };
        change(notebook, { added: [made.id] });
        focusTitle();
      });
    }

    const titleOf = (id) => notebook.pages[id]?.title || "Untitled";

    function isLivePage(id) {
      return Boolean(id && notebook.pages[id]) && notebook.pages[id].kind !== "journal" && !Model.isInTrash(notebook, id);
    }

    // ---- Saving -------------------------------------------------------------
    //
    // What still has to reach the disk. A save takes all of it; one that
    // fails puts back whatever nothing newer has replaced, and tries again.

    // forget: pages deleted forever, whose files go once the notebook that
    // no longer has them is saved.
    const pending = { added: new Set(), copies: [], details: new Set(), docs: new Map(), texts: new Map(), forget: new Set(), notebook: false };

    // A page as the JSON text the store is sent: it crosses to Skoura's main
    // process far quicker than the same object. text: the doc, if written.
    function pageJson(details, doc, text) {
      return `${JSON.stringify(details).slice(0, -1)},"doc":${typeof text === "string" ? text : JSON.stringify(doc)}}`;
    }
    let chain = Promise.resolve();
    // The pages whose files the save running now is writing.
    const writing = new Set();
    let scrolledTo = 0;
    // The text of the page Notes opens on, read with the notebook.
    let early = null;
    let typingTimer = 0;
    let retryTimer = 0;
    // Paused while Notes is open in its own window: this copy then never
    // saves (the window's is the one that counts) until it reads the
    // notebook again.
    let paused = false;
    let savingTimer = 0;
    let saveState = "saved";
    let tooLong = null;

    function hasPending() {
      return pending.notebook || pending.forget.size > 0 || pending.added.size > 0 || pending.copies.length > 0 || pending.details.size > 0 || pending.docs.size > 0;
    }

    function want({ added = [], copies = [], details = [] } = {}) {
      added.forEach((id) => pending.added.add(id));
      pending.copies.push(...copies);
      for (const id of details) {
        // The page on screen saves its file with its text instead.
        if (shown?.id === id && shown.editor) shown.detailsChanged = true;
        else pending.details.add(id);
      }
      pending.notebook = true;
    }

    // Takes the page's text (and where the caret is) for the next save.
    function capture() {
      if (paused || !notebook || readOnly || !shown?.editor) return;
      shown.editor.settle();
      remember();
      if (!shown.edited && !shown.detailsChanged) return;
      const { id } = shown;
      const doc = shown.editor.json();
      // Written out once here, then saved as written.
      const text = JSON.stringify(doc);
      if (shown.edited) {
        try {
          notebook = withoutText(Model.setDoc(notebook, id, doc, { text }), id);
        } catch (error) {
          if (!(error instanceof Model.NotesModelError)) throw error;
          if (error.code === "limit") {
            if (tooLong !== id) note.show({ title: "Not saved", text: error.message });
            tooLong = id;
            setSaveState("failed");
            return;
          }
          // A page that has just left the tree still keeps its text.
        }
      }
      tooLong = null;
      shown.edited = false;
      shown.detailsChanged = false;
      // A new journal day is kept once something is written in it.
      if (draft?.id === id) {
        if (Model.isBlank(doc)) return;
        draft = null;
        shown.kept?.remove();
        shown.kept = null;
        if (shown.journalHead) drawJournalTools();
      }
      pending.docs.set(id, doc);
      pending.texts.set(id, text);
      pending.notebook = true;
      index.set(id, doc, { later: true });
      // A plain page icon shows lines once the page has text.
      const blank = Model.isBlank(doc);
      const page = notebook.pages[id];
      if (page && page.blank !== blank) {
        notebook = { ...notebook, pages: { ...notebook.pages, [id]: { ...page, blank } } };
        tree.render({ notebook, current });
        if (current?.kind === "page" && current.id === id) {
          crumbs.querySelector('[aria-current="page"] .notes-glyph')?.replaceWith(pageGlyph(notebook.pages[id], "tiny"));
        }
      }
    }

    // The notebook keeps every page's details, never its text.
    function withoutText(next, id) {
      next.pages[id] = Model.pageDetails(next.pages[id]);
      return next;
    }

    // Remembers where the learner is in the page on screen.
    // `top` is given when the scroll was just set: asking the page would lay
    // it all out at once.
    function remember(top) {
      if (!shown?.editor || !notebook) return;
      const place = { ...shown.editor.selection(), top: Math.round(top ?? scroll.scrollTop) };
      scrolledTo = place.top;
      places.set(shown.id, place);
      if (!isLivePage(shown.id)) return;
      const last = notebook.last;
      if (last && last.id === shown.id && last.anchor === place.anchor && last.head === place.head && last.top === place.top) return;
      notebook = Model.setLast(notebook, { id: shown.id, ...place });
      pending.notebook = true;
    }

    // When the typing not yet saved began (the page's own clock, which the
    // system clock moving can't upset).
    let typingSince = 0;
    function saveSoon() {
      clearTimeout(typingTimer);
      const now = performance.now();
      if (!typingSince) typingSince = now;
      const wait = Math.max(0, Math.min(SAVE_AFTER_MS, typingSince + SAVE_WHILE_TYPING_MS - now));
      typingTimer = setTimeout(() => saveNow(), wait);
    }

    function saveNow() {
      clearTimeout(typingTimer);
      typingTimer = 0;
      typingSince = 0;
      capture();
      return flush();
    }

    // Another page was opened: it is drawn first, then what the last one
    // left is saved, so the new page never waits on a save.
    let flushQueued = false;
    function flushAfterPaint() {
      if (flushQueued) return;
      flushQueued = true;
      const go = () => {
        if (!flushQueued) return;
        flushQueued = false;
        flush();
      };
      requestAnimationFrame(() => setTimeout(go, 0));
      // A hidden or minimised window paints nothing: the save still goes.
      setTimeout(go, 50);
    }

    function flush() {
      clearTimeout(retryTimer);
      if (paused) return chain;
      chain = chain.then(runSave).catch(() => {});
      return chain;
    }

    async function must(call) {
      let result = null;
      try {
        result = await call;
      } catch {
        result = null;
      }
      if (!result?.ok && !result?.missing) throw new Error(result?.error || "Not saved.");
      return result;
    }

    async function runSave() {
      if (paused || !notebook || readOnly) return;
      capture();
      if (!hasPending()) return;
      const work = {
        added: [...pending.added],
        copies: pending.copies.splice(0),
        details: [...pending.details].filter((id) => !pending.docs.has(id)),
        docs: new Map(pending.docs),
        texts: new Map(pending.texts),
        forget: [...pending.forget]
      };
      pending.texts.clear();
      pending.forget.clear();
      pending.added.clear();
      pending.details.clear();
      pending.docs.clear();
      pending.notebook = false;
      writing.clear();
      [...work.added, ...work.copies.map(([, to]) => to), ...work.docs.keys(), ...work.details].forEach((id) => writing.add(id));
      clearTimeout(savingTimer);
      savingTimer = setTimeout(() => setSaveState("saving"), SAVING_SHOWS_AFTER_MS);
      const { store } = host;
      try {
        for (const id of work.added) {
          const made = notebook.pages[id];
          if (!made) continue;
          const doc = work.docs.get(id) || Model.emptyDoc();
          await must(store.savePage(pageJson(Model.pageDetails(made), doc, work.texts.get(id))));
          index.set(id, doc);
        }
        for (const [from, to] of work.copies) {
          const copy = notebook.pages[to];
          if (!copy) continue;
          const source = await must(store.loadPage(from));
          const doc = source.ok ? source.page.doc : Model.emptyDoc();
          await must(store.savePage({ ...Model.pageDetails(copy), doc }));
          index.set(to, doc);
        }
        for (const [id, doc] of work.docs) {
          const latest = notebook.pages[id];
          if (latest) await must(store.savePage(pageJson(Model.pageDetails(latest), doc, work.texts.get(id))));
        }
        await must(store.saveNotebook(JSON.stringify(withoutDraft(notebook))));
        // The notebook no longer has them, so their files can go.
        for (const id of work.forget) await store.deletePage(id).catch(() => null);
        for (const id of work.details) {
          const latest = notebook.pages[id];
          if (!latest) continue;
          const stored = await must(store.loadPage(id));
          if (stored.ok) await must(store.savePage({ ...stored.page, ...Model.pageDetails(latest) }));
        }
        clearTimeout(savingTimer);
        setSaveState(tooLong ? "failed" : "saved");
      } catch {
        clearTimeout(savingTimer);
        work.forget.forEach((id) => pending.forget.add(id));
        work.added.forEach((id) => pending.added.add(id));
        pending.copies.unshift(...work.copies);
        work.details.forEach((id) => pending.details.add(id));
        for (const [id, doc] of work.docs) {
          if (pending.docs.has(id)) continue;
          pending.docs.set(id, doc);
          if (work.texts.has(id)) pending.texts.set(id, work.texts.get(id));
        }
        pending.notebook = true;
        setSaveState("failed");
        retryTimer = setTimeout(flush, RETRY_SECONDS * 1000);
      } finally {
        writing.clear();
      }
    }

    // Whether a page's file is still being written (a new page, a copy, its
    // text): it is read once that lands. Any other save, even one held up by
    // the day's first backup, doesn't keep a page from opening.
    function fileOnItsWay(id) {
      return writing.has(id) || pending.added.has(id) || pending.docs.has(id) || pending.details.has(id)
        || pending.copies.some(([, to]) => to === id);
    }

    // ---- The save line in the bar ---------------------------------------------

    let tickTimer = 0;
    function setSaveState(next) {
      saveState = next;
      drawSaveLine();
    }

    function drawSaveLine() {
      clearInterval(tickTimer);
      saveLine.classList.toggle("is-problem", saveState === "failed");
      if (saveState === "failed") {
        const again = button("notes-save-again", "try again");
        again.addEventListener("click", () => {
          tooLong = null;
          saveNow();
        });
        saveLine.replaceChildren("Not saved: ", again);
        return;
      }
      if (saveState === "saving") {
        saveLine.replaceChildren("Saving…");
        return;
      }
      const showing = notebook?.pages[current?.kind === "page" ? current.id : journalPageShown()];
      saveLine.replaceChildren(showing ? editedLine(showing.editedAt) : "");
      if (!showing) return;
      tickTimer = setInterval(drawSaveLine, 30000);
      if (shown?.id === current.id && shown.editedValue) shown.editedValue.textContent = editedWhen(showing.editedAt);
    }

    // A change that would make the notebook bigger than the store keeps (a
    // great many tags, or very long study plans copied again and again) is
    // refused before anything happens, so Notes never holds what it can't
    // save. A change that makes it smaller always goes through.
    function fits(next) {
      if (next === notebook || !notebook) return;
      const after = Model.notebookBytes(next);
      if (after > Model.LIMITS.notebookBytes && after > Model.notebookBytes(notebook)) {
        throw new Model.NotesModelError("full", "Delete forever the pages you no longer need (and empty the Trash), then try again.");
      }
    }

    function change(next, work, { soon = false } = {}) {
      fits(next);
      notebook = next;
      draw();
      want(work);
      if (soon) saveSoon();
      else flush();
    }

    // Runs one learner action: refused while the notebook is read-only, and
    // a rule it breaks (a limit, say) is said in the note, not thrown. The
    // page's typing is taken first, while the page is still where it was.
    function act(run) {
      if (!notebook) return;
      if (readOnly) {
        note.show({ title: "Can't change these notes", text: "They were saved by a newer Skoura." });
        return;
      }
      capture();
      const was = current;
      try {
        run();
      } catch (error) {
        if (!(error instanceof Model.NotesModelError)) throw error;
        // A refused change leaves Notes where it was.
        if (current !== was) {
          current = was;
          draw();
        }
        note.show({ title: error.code === "full" ? "Notes is full" : "That didn't work", text: error.message });
      }
    }

    // ---- What the learner does in the page list -------------------------------

    function open_(id, from = "pages") {
      if (current?.kind === "page" && current.id === id && current.from === from) return;
      capture();
      current = { kind: "page", id, from };
      draw();
      flushAfterPaint();
    }

    function addPage(parentId) {
      act(() => {
        let next = notebook;
        if (parentId && !Model.isSection(next, parentId) && !next.open.includes(parentId)) next = Model.setOpen(next, parentId, true);
        const made = Model.addPage(next, { parentId });
        current = { kind: "page", id: made.id, from: "pages" };
        change(made.notebook, { added: [made.id] });
        if (open) tree.rename(made.id, "pages");
        else focusTitle();
      });
    }

    // The page about one thing in Skoura (a lesson, kanji, word or book), as
    // a section's Notes button asks for it: the page linked to it, shown in
    // the page list with its folders opened; or, when there is none, a new
    // page at the end of the list, titled with the thing's name, its Lesson
    // property set and its glyph as its icon, ready to write in. Resolves
    // with the page's id, or null when nothing could be opened.
    async function openFor(ref) {
      await ready;
      if (!notebook || !ref?.type || ref.id == null) return null;
      const want = { type: ref.type, id: String(ref.id), label: ref.label || String(ref.id) };
      let id = Model.pageFor(notebook, want);
      if (!id && readOnly) {
        note.show({ title: "Can't change these notes", text: "They were saved by a newer Skoura." });
        return null;
      }
      // The catalogue gives the name Skoura has now; without it, the name
      // the section passed is used.
      let entry = null;
      if (!id) {
        try {
          await loadCatalogue();
          entry = catalogue.find(want);
        } catch {
          entry = null;
        }
        // The learner may have made it while the catalogue loaded.
        id = Model.pageFor(notebook, want);
      }
      if (id) return showFound(id);
      const start = root.SkouraLinks.pageStart(entry);
      let made = null;
      act(() => {
        made = Model.addPage(notebook, {
          title: start.title || want.label,
          glyph: start.glyph,
          lesson: entry ? { ...want, label: entry.label } : want
        });
        current = { kind: "page", id: made.id, from: "pages" };
        change(made.notebook, { added: [made.id] });
        if (shown?.id === made.id) shown.writeNow = true;
      });
      // A refused page (Notes is full) was never made.
      return made && notebook.pages[made.id] ? made.id : null;
    }

    // Shows a page a section asked for, its folders opened in the page list,
    // ready to write in.
    function showFound(id, { writeNow = true } = {}) {
      capture();
      let next = notebook;
      for (const above of Model.ancestors(next, id)) {
        if (!next.open.includes(above)) next = Model.setOpen(next, above, true);
      }
      const already = shown?.id === id && shown.editor;
      current = { kind: "page", id, from: "pages" };
      let opened = next !== notebook;
      if (opened) {
        try {
          change(next, {});
        } catch (error) {
          if (!(error instanceof Model.NotesModelError)) throw error;
          // Too full even to open its folders: the page shows anyway.
          opened = false;
        }
      }
      if (!opened) {
        draw();
        flushAfterPaint();
      }
      if (!writeNow) return id;
      if (already) shown.editor.view.focus();
      else if (shown?.id === id) shown.writeNow = true;
      return id;
    }

    // New pages that come with their text (src/shared/notes-grammar-log.js):
    // saved before they show, so the page opens on its text. made:
    // { notebook, id, added, docs }.
    async function addWithText(made, { writeNow = true } = {}) {
      let next = made.notebook;
      for (const above of Model.ancestors(next, made.id)) {
        if (!next.open.includes(above)) next = Model.setOpen(next, above, true);
      }
      made.added.forEach((id) => {
        pending.docs.set(id, made.docs[id]);
        pending.texts.delete(id);
      });
      notebook = next;
      want({ added: made.added });
      await flush();
      current = { kind: "page", id: made.id, from: "pages" };
      draw();
      flush();
      if (writeNow && shown?.id === made.id) shown.writeNow = true;
      return made.id;
    }

    function refuseReadOnly() {
      note.show({ title: "Can't change these notes", text: "They were saved by a newer Skoura." });
      return null;
    }

    // Grammar's Dictionary adds a pattern to the Grammar log page: its page
    // there when it has one, or a new one with the Dictionary's example and
    // meaning to start from. point: { pattern, example, meaning, note,
    // lesson }. Resolves with the page's id, or null.
    async function addGrammarPoint(point) {
      await ready;
      if (!notebook || !point?.pattern) return null;
      const found = GrammarLog.pointPage(notebook, point.pattern);
      if (found) return showFound(found);
      if (readOnly) return refuseReadOnly();
      // The lesson's name as Skoura has it now.
      let lesson = point.lesson || null;
      if (lesson) {
        try {
          await loadCatalogue();
          const entry = catalogue.find(lesson);
          if (entry) lesson = { ...lesson, label: entry.label };
        } catch {
          // The name the Dictionary passed stays.
        }
      }
      // The learner may have made it meanwhile.
      const meanwhile = GrammarLog.pointPage(notebook, point.pattern);
      if (meanwhile) return showFound(meanwhile);
      let made = null;
      act(() => {
        made = GrammarLog.addPoint(notebook, { ...point, lesson });
      });
      return made ? addWithText(made) : null;
    }

    // The Grammar log page, made when there isn't one.
    async function openGrammarLog() {
      await ready;
      if (!notebook) return null;
      const found = GrammarLog.folderOf(notebook);
      if (found) return showFound(found, { writeNow: false });
      if (readOnly) return refuseReadOnly();
      let made = null;
      act(() => {
        made = GrammarLog.ensureFolder(notebook);
      });
      return made ? addWithText(made, { writeNow: false }) : null;
    }

    // Deleting asks first; the pages then go to the Trash, from where they
    // can come back (and the note under the page offers Undo). ids: one
    // page's id or several.
    async function trashPage(ids, from) {
      const list = [].concat(ids).filter((id) => notebook?.pages[id] && !Model.isInTrash(notebook, id));
      if (!list.length) return;
      if (readOnly) return act(() => {});
      const all = new Set(list);
      const tops = list.filter((id) => !Model.ancestors(notebook, id).some((above) => all.has(above)));
      const inside = tops.reduce((sum, id) => sum + Model.branch(notebook, id).length - 1, 0);
      const many = tops.length > 1;
      const sure = await root.NotesUi.confirm(area, {
        title: many ? `Delete ${tops.length} pages?` : `Delete “${titleOf(tops[0])}”?`,
        subtitle: many
          ? "Are you sure? They go to the Trash, and you can bring them back from there."
          : "Are you sure? It goes to the Trash, and you can bring it back from there.",
        text: inside ? `The ${inside === 1 ? "page" : `${inside} pages`} inside ${many ? "them" : "it"} ${inside === 1 ? "goes" : "go"} too.` : "",
        accept: "Delete",
        cancel: "Keep it"
      });
      if (!sure) {
        if (notebook?.pages[tops[0]]) tree.focus(tops[0], from);
        return;
      }
      act(() => {
        const live = tops.filter((id) => notebook.pages[id] && !Model.isInTrash(notebook, id));
        if (!live.length) return;
        const before = notebook;
        const rows = [...pages.querySelectorAll('[role="treeitem"]')].filter((row) => row.dataset.from === from);
        const gone = new Set(live.flatMap((id) => Model.branch(before, id)));
        const at = rows.findIndex((row) => gone.has(row.dataset.id));
        const neighbour = [...rows.slice(at + 1), ...rows.slice(0, Math.max(0, at)).reverse()].find((row) => !gone.has(row.dataset.id));
        if (current?.kind === "page" && gone.has(current.id)) {
          const parent = before.pages[live[0]].parentId;
          current = parent && !gone.has(parent) ? { kind: "page", id: parent, from: "pages" } : null;
        }
        let next = before;
        for (const id of live) next = Model.trash(next, id);
        tree.choose([]);
        change(next, { details: live });
        if (neighbour) tree.focus(neighbour.dataset.id, neighbour.dataset.from);
        note.show({
          title: "Moved to Trash",
          text: live.length > 1 ? `${live.length} pages` : titleOf(live[0]),
          undo: () => undoTrash(live, before.favorites)
        });
      });
    }

    // Undo puts the pages back where they were, Favorites included.
    function undoTrash(ids, favoritesBefore) {
      act(() => {
        // A blank day on screen gives its date back to the page returning.
        if (draft && ids.some((id) => notebook.pages[id]?.kind === "journal" && notebook.pages[id].date === draft.date)) dropDraft();
        let next = notebook;
        const back = [];
        for (const id of ids.slice().reverse()) {
          if (!next.trash.some((entry) => entry.id === id)) continue;
          next = Model.restore(next, id);
          back.push(...Model.branch(next, id));
        }
        if (!back.length) return;
        const returned = new Set(back);
        const favorites = favoritesBefore.filter((item) => next.favorites.includes(item) || returned.has(item));
        favorites.push(...next.favorites.filter((item) => !favorites.includes(item)));
        change({ ...next, favorites }, { details: ids });
        tree.focus(ids[0], "pages");
      });
    }

    // Moves pages to a place in the page list: target { parent, before,
    // after } as Model.place takes it. The parent page opens to show them.
    function placePages(ids, target, { focus = true } = {}) {
      act(() => {
        let next = Model.place(notebook, ids, target);
        if (next === notebook) return;
        const parent = target.parent;
        if (parent && !Model.isSection(next, parent) && !next.open.includes(parent)) next = Model.setOpen(next, parent, true);
        change(next, { details: ids });
        if (focus) tree.focus(ids[0], "pages");
      });
    }

    function moveTo(ids, from, returnTo = null) {
      if (!notebook) return;
      const list = [].concat(ids).filter((id) => notebook.pages[id]);
      if (!list.length) return;
      capture();
      root.NotesMove.open(area, {
        notebook,
        ids: list,
        onMove(parentId) {
          placePages(list, { parent: parentId }, { focus: !returnTo });
          tree.choose([]);
          if (returnTo) returnTo.focus();
        },
        onClose: () => (returnTo ? returnTo.focus() : tree.focus(list[0], from))
      });
    }

    function duplicate(ids) {
      act(() => {
        let next = notebook;
        const copies = [];
        let last = null;
        for (const id of [].concat(ids)) {
          if (!next.pages[id] || Model.isInTrash(next, id)) continue;
          const sources = Model.branch(next, id);
          const made = Model.duplicate(next, id);
          next = made.notebook;
          copies.push(...sources.map((source, index) => [source, made.ids[index]]));
          last = made.id;
        }
        if (!last) return;
        current = { kind: "page", id: last, from: "pages" };
        tree.choose([]);
        change(next, { copies });
        tree.focus(last, "pages");
      });
    }

    function favorite(ids, on) {
      act(() => {
        let next = notebook;
        for (const id of [].concat(ids)) next = Model.setFavorite(next, id, on);
        change(next);
      });
    }

    // ---- The learner's own sections ---------------------------------------------

    function addSection() {
      act(() => {
        const made = Model.addSection(notebook, "");
        change(made.notebook);
        tree.renameSection(made.id, { fresh: true });
      });
    }

    async function removeSection(id) {
      const section = notebook?.sections.find((each) => each.id === id);
      if (!section) return;
      if (readOnly) return act(() => {});
      const count = Model.children(notebook, id).length;
      const sure = await root.NotesUi.confirm(area, {
        title: `Delete the section “${section.name}”?`,
        subtitle: count
          ? `Its ${count === 1 ? "page moves" : `${count} pages move`} to Pages. Nothing is deleted.`
          : "It has no pages.",
        accept: "Delete section",
        cancel: "Keep it"
      });
      if (!sure) return tree.focusSection(id);
      act(() => {
        if (!Model.isSection(notebook, id)) return;
        change(Model.removeSection(notebook, id), { details: Model.children(notebook, id) });
      });
    }

    const actions = {
      search: () => openSearch(),
      openPlace(kind) {
        if (kind === "journal") return openJournal(today());
        capture();
        tree.choose([]);
        current = { kind };
        draw();
        flushAfterPaint();
      },
      open: (id, from) => {
        tree.choose([]);
        open_(id, from);
      },
      toggle(id, on) {
        act(() => change(Model.setOpen(notebook, id, on)));
      },
      add: addPage,
      rename(id, from) {
        tree.rename(id, from);
      },
      renamed(id, title, from) {
        act(() => {
          change(Model.rename(notebook, id, title), { details: [id] });
          tree.focus(id, from);
        });
      },
      favorite,
      moveTo,
      duplicate,
      trash: trashPage,
      place: placePages,
      lastEdited: (id) => editedWhen(notebook.pages[id].editedAt),
      // Alt+Shift+Up/Down: one place up or down among its siblings.
      shift(id, by) {
        act(() => {
          const key = Model.topKey(notebook.pages[id]);
          const parentId = key === "root" ? null : key;
          const siblings = Model.children(notebook, parentId);
          const to = siblings.indexOf(id) + by;
          if (to < 0 || to >= siblings.length) return;
          change(Model.move(notebook, id, parentId, to));
          tree.focus(id, "pages");
        });
      },
      addSection,
      renameSection(id, name) {
        act(() => {
          change(Model.renameSection(notebook, id, name));
          tree.focusSection(id);
        });
      },
      removeSection,
      // Open beside Skoura: null where it can't (in Notes' own window).
      beside: inWindow ? null : (id) => openBeside(id),
      besideReady: Boolean(beside),
      shiftSection(id, by) {
        act(() => {
          change(Model.shiftSection(notebook, id, by));
          tree.focusSection(id);
        });
      }
    };

    const tree = root.NotesTree.create(pages, { actions, track: pagesTrack });

    // ---- The bar's tools ---------------------------------------------------------

    // Notes beside Skoura: the page saves, is remembered as the one to open,
    // and Notes' own window opens on it (or comes forward).
    async function openBeside(id) {
      if (!beside || !notebook) return;
      if (id && id !== shown?.id && isLivePage(id)) {
        tree.choose([]);
        showFound(id, { writeNow: false });
      }
      await saveNow();
      beside.open();
    }
    besideButton.addEventListener("click", () => {
      if (besideButton.getAttribute("aria-disabled") === "true") return;
      openBeside(current?.kind === "page" ? current.id : null);
    });

    star.addEventListener("click", () => {
      if (current?.kind !== "page") return;
      favorite(current.id, !notebook.favorites.includes(current.id));
    });

    // The page's own menu: the page list's row menu, plus Export.
    more.addEventListener("click", () => {
      if (current?.kind === "journal") return journalMenu();
      if (current?.kind !== "page" || !notebook) return;
      const { id } = current;
      const box = more.getBoundingClientRect();
      const favored = notebook.favorites.includes(id);
      more.classList.add("is-on");
      more.setAttribute("aria-expanded", "true");
      openMenu({
        holder: area,
        label: "Page",
        at: { x: box.right - 236, y: box.bottom + 4, above: box.top - 4 },
        returnTo: more,
        onClose: () => {
          more.classList.remove("is-on");
          more.setAttribute("aria-expanded", "false");
        },
        items: [
          { label: "Rename", icon: "rename", keepFocus: true, onSelect: () => focusTitle(true) },
          { label: "Add a page inside", icon: "addInside", keepFocus: true, onSelect: () => addPage(id) },
          { label: favored ? "Remove from Favorites" : "Add to Favorites", icon: "star", onSelect: () => favorite(id, !favored) },
          { label: "Move to…", icon: "move", keepFocus: true, onSelect: () => moveTo(id, current.from, more) },
          { label: "Duplicate", icon: "copy", keepFocus: true, onSelect: () => duplicate(id) },
          ...(inWindow ? [] : [beside
            ? { label: "Open beside Skoura", icon: "beside", onSelect: () => openBeside(id) }
            : { label: "Open beside Skoura", icon: "beside", disabled: true, title: "Coming soon", onSelect: () => {} }]),
          { label: "Export as Markdown", icon: "file", onSelect: () => exportPage(id) },
          "separator",
          { label: "Move to Trash", icon: "trash", keepFocus: true, onSelect: () => trashPage(id, current.from) }
        ]
      });
    });

    async function exportPage(id) {
      await saveNow();
      let result = null;
      try {
        result = await host.store.exportMarkdown(id);
      } catch {
        result = null;
      }
      if (result?.canceled) return;
      if (result?.ok) note.show({ title: "Exported", text: result.name ? `${titleOf(id)} was saved as ${result.name}.` : `${titleOf(id)} was saved as Markdown.` });
      else note.show({ title: "Not exported", text: result?.error || "The page couldn't be exported. Try again." });
    }

    // ---- Drawing --------------------------------------------------------------

    function draw() {
      if (current?.kind === "page" && !isLivePage(current.id)) current = null;
      if (!current) {
        const first = Model.children(notebook, null)[0];
        if (first) current = { kind: "page", id: first, from: "pages" };
      }
      tree.render({ notebook, current });
      drawPage();
      drawSaveLine();
      syncSubpages();
    }

    function crumb(text, glyphOrIcon, onOpen) {
      const part = onOpen ? button("notes-crumb") : el("span", "notes-crumb");
      if (glyphOrIcon) part.append(glyphOrIcon);
      part.append(el("span", "", text));
      if (onOpen) part.addEventListener("click", onOpen);
      else part.setAttribute("aria-current", "page");
      return part;
    }

    function drawCrumbs(parts) {
      const items = [];
      parts.forEach((part, index) => {
        if (index) {
          const line = el("span", "notes-crumb-line", "/");
          line.setAttribute("aria-hidden", "true");
          items.push(line);
        }
        items.push(part);
      });
      crumbs.replaceChildren(...items);
    }

    let showing = null;
    function drawPage() {
      const now = current ? `${current.kind}:${current.id ?? current.date ?? ""}` : "";
      if (showing !== null && now !== showing) onShow();
      showing = now;
      if (current?.kind === "journal") {
        drawJournal();
        return;
      }
      star.hidden = false;
      const onPage = current?.kind === "page";
      tools.hidden = !onPage;
      if (onPage) {
        const steps = Model.ancestors(notebook, current.id).map((id) =>
          crumb(titleOf(id), pageGlyph(notebook.pages[id], "tiny"), () => open_(id, "pages")));
        steps.push(crumb(titleOf(current.id), pageGlyph(notebook.pages[current.id], "tiny")));
        drawCrumbs(steps);
        const favored = notebook.favorites.includes(current.id);
        star.classList.toggle("is-on", favored);
        star.setAttribute("aria-pressed", String(favored));
        star.dataset.tooltip = favored ? "Remove from Favorites" : "Add to Favorites";
        if (shown?.id === current.id) refreshHead();
        else showPage(current.id);
        return;
      }
      leavePage();
      if (current) {
        const place = PLACES[current.kind];
        drawCrumbs([crumb(place.name, lineIcon(place.icon))]);
        const doc = el("article", "notes-doc");
        const head = el("div", "notes-place-head");
        const mark = el("span", "notes-place-mark");
        mark.append(lineIcon(place.icon));
        const heading = el("h1", "notes-title", place.name);
        // An empty Trash is one calm card.
        if (current.kind === "trash" && !notebook.trash.length) {
          scroll.replaceChildren(trashEmpty());
          return;
        }
        // Study plans keeps its Create button at the right of its title,
        // Trash its Empty Trash button.
        if (current.kind === "plans" || current.kind === "trash") {
          const line = el("div", "notes-place-title-row");
          line.append(heading, current.kind === "plans" ? createPlanButton() : emptyTrashButton());
          head.append(mark, line);
        } else {
          head.append(mark, heading);
        }
        doc.append(head);
        if (current.kind === "trash") doc.append(...trashPlace());
        if (current.kind === "plans") doc.append(plansPlace());
        scroll.replaceChildren(doc);
        return;
      }
      drawCrumbs([]);
      scroll.replaceChildren(emptyNotebook());
    }

    // ---- Study plans ------------------------------------------------------------------
    //
    // A plan page shows its Exam date and Progress, then its table. Every
    // change goes through the model and saves the plan's details.

    function newPlan() {
      act(() => {
        const made = Model.addPage(notebook, { kind: "plan" });
        current = { kind: "page", id: made.id, from: "pages" };
        change(made.notebook, { added: [made.id] });
        if (open) tree.rename(made.id, "pages");
        else focusTitle();
      });
    }

    // The Study plans place: every plan; Create study plan sits by the title.
    function plansPlace() {
      return Plan.list({ notebook, glyphFor: (page) => pageGlyph(page, "mid"), onOpen: (id) => open_(id, "pages") });
    }

    function createPlanButton() {
      const make = button("button kh-button-outline notes-plan-new", "Create study plan");
      make.addEventListener("click", () => newPlan());
      return make;
    }

    function drawPlanProps(details) {
      // A date being chosen is left alone; the progress moves on its own.
      const choosing = shown.props.querySelector(".notes-plan-exam .notes-plan-input");
      const progressRow = propRow("chart", "Progress", Plan.progressValue(details.plan));
      if (choosing) {
        shown.props.querySelector(".notes-plan-progress")?.closest(".notes-prop")?.replaceWith(progressRow);
      } else {
        const { id } = details;
        const exam = Plan.examDate({
          date: details.plan.examDate,
          readOnly,
          onChange: (date) => {
            act(() => change(Model.setExamDate(notebook, id, date), { details: [id] }));
            shown?.props.querySelector(".notes-plan-exam-button")?.focus();
          }
        });
        shown.props.replaceChildren(propRow("journal", "Exam date", exam), progressRow);
      }
      shown.editedValue = null;
      drawPlanHead(details);
      if (shown.planView) drawPlan(details);
    }

    // The view switch and Fill from my progress, kept in place when the
    // learner is on them.
    function drawPlanHead(details) {
      const slot = shown.planHead;
      if (!slot) return;
      const { id } = details;
      const had = slot.contains(document.activeElement) ? document.activeElement : null;
      const view = details.plan.view;
      slot.replaceChildren(Plan.viewHead({
        view,
        readOnly,
        onView: (next) => act(() => change(Model.setPlanView(notebook, id, { view: next }), { details: [id] })),
        onFill: () => fillPlan(id)
      }));
      if (had?.dataset.view) slot.querySelector(`[data-view="${had.dataset.view}"]`)?.focus({ preventScroll: true });
      else if (had) slot.querySelector(".notes-plan-fill")?.focus({ preventScroll: true });
    }

    // Fill from my progress: the store reads where the learner stands, the
    // sheet shows the suggestions, and only the ticked ones are added.
    async function fillPlan(id) {
      const target = shown;
      const answer = await host.store.studyProgress().catch((error) => ({ ok: false, error: error?.message }));
      if (shown !== target || !notebook.pages[id]) return;
      if (!answer?.ok) {
        note.show({ title: "Your progress can't be read", text: "Try again in a moment." });
        return;
      }
      const plan = notebook.pages[id].plan;
      const result = root.NotesFill.suggest(answer, { today: today(), examDate: plan.examDate, rows: plan.rows });
      const chosen = await Plan.fillSheet(area, { result, today: today() });
      target.planHead?.querySelector(".notes-plan-fill")?.focus({ preventScroll: true });
      if (!chosen?.length || !notebook.pages[id]) return;
      const added = [];
      act(() => {
        let next = notebook;
        for (const item of chosen) {
          const made = Model.addTask(next, id, { task: item.task, section: item.section, due: item.due, ref: item.ref });
          added.push(made.rowId);
          next = made.notebook;
        }
        change(next, { details: [id] });
        note.show({
          title: added.length === 1 ? "1 task added" : `${added.length} tasks added`,
          text: "From your progress",
          undo: () => act(() => {
            let back = notebook;
            for (const rowId of added) {
              if (back.pages[id]?.plan.rows.some((row) => row.id === rowId)) back = Model.removeTask(back, id, rowId).notebook;
            }
            change(back, { details: [id] });
          })
        });
      });
    }

    function drawPlan(details) {
      const { id } = details;
      const target = shown;
      const changePlan = (make, then) => act(() => {
        change(make(), { details: [id] });
        then?.();
      });
      const rowOf = (rowId) => notebook.pages[id]?.plan.rows.find((row) => row.id === rowId);
      const view = details.plan.view;
      // The board and calendar keep the keyboard on the task that moved.
      const focusTask = (rowId) => {
        if (shown !== target) return;
        const there = target.blocks.querySelector(`.notes-board-card[data-row="${rowId}"] .notes-board-face`)
          || target.blocks.querySelector(`[data-key="${rowId}:task"]`)
          || target.blocks.querySelector(`[data-key="chip:${rowId}"]`);
        there?.focus({ preventScroll: true });
      };
      if (!target.planMonth) target.planMonth = Journal.monthOf(today());
      const draw = view === "board" ? Plan.board : view === "calendar" ? Plan.calendar : Plan.table;
      target.planView = draw(target.blocks, {
        plan: details.plan,
        today: today(),
        month: target.planMonth,
        readOnly,
        actions: {
          month(value) {
            target.planMonth = value;
            if (shown === target) drawPlan(notebook.pages[id]);
          },
          showInTable(rowId) {
            changePlan(() => Model.setPlanView(notebook, id, { view: "table" }), () => focusTask(rowId));
          },
          rename(rowId, text, { isNew = false } = {}) {
            const row = rowOf(rowId);
            if (!row) return;
            // A new task left without a name isn't kept.
            if (isNew && !text.trim()) return changePlan(() => Model.removeTask(notebook, id, rowId).notebook);
            if (text.trim() === row.task) return;
            changePlan(() => Model.updateTask(notebook, id, rowId, { task: text }));
          },
          tick: (rowId, on) => changePlan(() => Model.tickTask(notebook, id, rowId, on), () => focusTask(rowId)),
          section: (rowId, value) => changePlan(() => Model.updateTask(notebook, id, rowId, { section: value })),
          due: (rowId, date) => changePlan(() => Model.updateTask(notebook, id, rowId, { due: date })),
          status: (rowId, value) => changePlan(() => Model.updateTask(notebook, id, rowId, { status: value }), () => {
            if (view !== "table") focusTask(rowId);
          }),
          sort: (value) => changePlan(() => Model.setPlanView(notebook, id, { sort: value })),
          add(status) {
            let rowId = null;
            changePlan(() => {
              const made = Model.addTask(notebook, id, status ? { status } : {});
              rowId = made.rowId;
              return made.notebook;
            }, () => {
              if (rowId && shown === target) target.planView?.edit(rowId, { isNew: true });
            });
          },
          remove(rowId) {
            const shownRows = Model.sortedTasks(notebook.pages[id].plan);
            const at = shownRows.findIndex((row) => row.id === rowId);
            const neighbour = shownRows[at + 1] || shownRows[at - 1] || null;
            let taken = null;
            changePlan(() => {
              taken = Model.removeTask(notebook, id, rowId);
              return taken.notebook;
            }, () => {
              if (!taken) return;
              if (shown === target) {
                const next = neighbour && (target.blocks.querySelector(`[data-key="${neighbour.id}:task"]`)
                  || target.blocks.querySelector(`.notes-board-card[data-row="${neighbour.id}"] .notes-board-face`)
                  || target.blocks.querySelector(`[data-key="chip:${neighbour.id}"]`));
                (next || target.blocks.querySelector(".notes-plan-add, .notes-plan-cal-head button"))?.focus();
              }
              note.show({
                title: "Task deleted",
                text: taken.row.task || "Untitled task",
                undo: () => changePlan(() => Model.restoreTask(notebook, id, taken.row, taken.index))
              });
            });
          },
          menu: (options) => openMenu({ holder: area, ...options })
        }
      });
    }

    // ---- The journal ----------------------------------------------------------------
    //
    // One page a day. A day with no page gets one in memory when it is
    // shown (the draft); it is kept only once something is written in it,
    // and dropped when it is left blank. "Today" is Skoura's.

    let draft = null;
    let lastToday = null;
    // Each day's study as the main process read it: { at, result }.
    const studyDays = new Map();
    const STUDY_FRESH_MS = 60000;
    // The start of each journal page's text, for the month: { editedAt, text }.
    const snippets = new Map();

    function today() {
      let date = null;
      try {
        date = host.todayStudy()?.date;
      } catch {
        date = null;
      }
      if (Model.isDate(date)) return date;
      const now = new Date();
      return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
    }

    // The notebook as it is saved: never with a blank draft day in it.
    function withoutDraft(value) {
      if (!draft || !value.pages[draft.id]) return value;
      const next = { ...value, pages: { ...value.pages }, journal: { ...value.journal } };
      delete next.pages[draft.id];
      if (next.journal[draft.date] === draft.id) delete next.journal[draft.date];
      return next;
    }

    function dropDraft() {
      if (!draft) return;
      notebook = withoutDraft(notebook);
      places.delete(draft.id);
      draft = null;
    }

    // The kept journal page on screen, if one is.
    function journalPageShown() {
      if (current?.kind !== "journal" || current.mode !== "day") return null;
      const id = notebook?.journal[current.date];
      return id && id !== draft?.id ? id : null;
    }

    // The days with a page, latest first, for ‹ › past today.
    const journalDates = () => Object.keys(notebook.journal).filter((date) => notebook.journal[date] !== draft?.id).sort();

    function openJournal(date, mode = "day") {
      if (!notebook || !Model.isDate(date)) return;
      capture();
      tree.choose([]);
      current = { kind: "journal", date, mode, month: Journal.monthOf(date) };
      lastToday = today();
      draw();
      flushAfterPaint();
    }

    // Days after today can be opened only when they have a page (a clock set
    // back leaves some there).
    function canOpenDay(date, now = today()) {
      return date <= now || Boolean(notebook.journal[date] && notebook.journal[date] !== draft?.id);
    }

    function nextDay(date, now) {
      const next = Journal.shift(date, 1);
      if (next <= now) return next;
      return journalDates().find((day) => day > date) || null;
    }

    function previousDay(date) {
      const back = Journal.shift(date, -1);
      return Model.isDate(back) ? back : null;
    }

    function stepJournal(by) {
      if (!current || current.kind !== "journal") return;
      const now = today();
      if (current.mode === "month") {
        const month = Journal.shiftMonth(current.month, by);
        if (!Model.isDate(`${month}-01`)) return;
        current = { ...current, month };
        drawJournal();
        return;
      }
      const date = by < 0 ? previousDay(current.date) : nextDay(current.date, now);
      if (date) openJournal(date);
    }

    function journalHead() {
      const now = today();
      const month = current.mode === "month";
      const lastMonth = Journal.monthOf(journalDates().filter((date) => date > now).pop() || now);
      return Journal.head({
        mode: current.mode,
        canBack: month ? Model.isDate(`${Journal.shiftMonth(current.month, -1)}-01`) : Boolean(previousDay(current.date)),
        canNext: month ? current.month < lastMonth : Boolean(nextDay(current.date, now)),
        onStep: stepJournal,
        onToday: () => {
          if (current.mode === "month") {
            current = { ...current, month: Journal.monthOf(today()) };
            drawJournal();
          } else {
            openJournal(today());
          }
        },
        onMode: (mode) => {
          if (mode === "month") {
            capture();
            current = { ...current, mode, month: Journal.monthOf(current.date) };
            draw();
            flush();
          } else {
            // The month's today, the day it was opened from, or its first day.
            const now = today();
            const { month: shownMonth, date } = current;
            openJournal(Journal.monthOf(now) === shownMonth ? now : Journal.monthOf(date) === shownMonth ? date : `${shownMonth}-01`);
          }
        }
      });
    }

    function journalCrumbs(last) {
      drawCrumbs([crumb("Journal", lineIcon("journal"), () => openJournal(today())), crumb(last, null)]);
    }

    function drawJournal() {
      const now = today();
      lastToday = now;
      if (current.mode === "month") {
        leavePage();
        tools.hidden = true;
        journalCrumbs(Journal.monthLabel(current.month));
        const doc = el("article", "notes-doc notes-journal is-month");
        doc.append(journalHead(), monthView(now));
        const keep = scroll.querySelector(".notes-journal.is-month") ? scroll.scrollTop : 0;
        scroll.replaceChildren(doc);
        scroll.scrollTop = keep;
        fillSnippets(current.month);
        return;
      }
      const { date } = current;
      let id = notebook.journal[date] || null;
      if (shown && shown.id !== id) leavePage();
      id = notebook.journal[date] || null;
      journalCrumbs(Journal.label(date, now));
      if (!id && readOnly) {
        tools.hidden = true;
        const doc = el("article", "notes-doc notes-journal");
        doc.append(journalHead(), el("p", "notes-place-lead", "Nothing was written on this day."));
        scroll.replaceChildren(doc);
        return;
      }
      if (!id) {
        try {
          const made = Model.journalPage(notebook, date);
          notebook = made.notebook;
          draft = { id: made.id, date };
          id = made.id;
        } catch (error) {
          if (!(error instanceof Model.NotesModelError)) throw error;
          tools.hidden = true;
          const doc = el("article", "notes-doc notes-journal");
          doc.append(journalHead(), el("p", "notes-place-lead", error.message));
          scroll.replaceChildren(doc);
          return;
        }
      }
      if (shown?.id === id) refreshHead();
      else showPage(id);
      drawJournalTools();
    }

    // A kept day has its menu (Export, Move to Trash); a blank one has none.
    function drawJournalTools() {
      star.hidden = true;
      tools.hidden = readOnly || !journalPageShown();
    }

    function journalMenu() {
      const id = journalPageShown();
      if (!id) return;
      const box = more.getBoundingClientRect();
      more.classList.add("is-on");
      more.setAttribute("aria-expanded", "true");
      openMenu({
        holder: area,
        label: "Journal day",
        at: { x: box.right - 236, y: box.bottom + 4, above: box.top - 4 },
        returnTo: more,
        onClose: () => {
          more.classList.remove("is-on");
          more.setAttribute("aria-expanded", "false");
        },
        items: [
          { label: "Export as Markdown", icon: "file", onSelect: () => exportPage(id) },
          "separator",
          { label: "Move to Trash", icon: "trash", keepFocus: true, onSelect: () => trashPage(id, "journal") }
        ]
      });
    }

    // The head of a day on screen: ‹ Today ›, its name, its study.
    function refreshJournalHead(details) {
      const now = today();
      shown.journalHead.replaceChildren(journalHead());
      shown.icon.replaceChildren(pageGlyph(details, "page"));
      shown.icon.setAttribute("aria-hidden", "true");
      shown.title.textContent = Journal.label(details.date, now);
      if (shown.kept) shown.kept.replaceWith((shown.kept = Journal.keptLine(details.date === now)));
      shown.editedValue = null;
      drawStudy(details.date);
    }

    function drawStudy(date) {
      const target = shown;
      const saved = studyDays.get(date);
      const fresh = saved && (date < today() || Date.now() - saved.at < STUDY_FRESH_MS);
      const value = saved ? Journal.studyValue(saved.result) : el("dd", "notes-journal-study");
      target.props.replaceChildren(...(value ? [propRow("clock", "Studied", value)] : []));
      if (fresh) return;
      Promise.resolve()
        .then(() => host.store.studyDay(date))
        .catch(() => null)
        .then((result) => {
          studyDays.set(date, { at: Date.now(), result });
          if (shown !== target || notebook.pages[target.id]?.date !== date) return;
          const next = Journal.studyValue(result);
          target.props.replaceChildren(...(next ? [propRow("clock", "Studied", next)] : []));
        });
    }

    // ---- The month -----------------------------------------------------------------

    function monthView(now) {
      const known = new Map();
      for (const [date, id] of Object.entries(notebook.journal)) {
        if (id === draft?.id || Journal.monthOf(date) !== current.month) continue;
        const saved = snippets.get(id);
        known.set(date, { snippet: saved && saved.editedAt === notebook.pages[id]?.editedAt ? saved.text : "" });
      }
      return Journal.month({
        month: current.month,
        today: now,
        pages: known,
        canOpen: (date) => canOpenDay(date, now),
        onOpen: (date) => openJournal(date)
      });
    }

    // Reads the month's pages for the start of their text, then shows it.
    async function fillSnippets(month) {
      const wanted = Object.entries(notebook.journal).filter(([date, id]) => Journal.monthOf(date) === month
        && id !== draft?.id && snippets.get(id)?.editedAt !== notebook.pages[id]?.editedAt);
      if (!wanted.length) return;
      await chain;
      for (const [date, id] of wanted) {
        const editedAt = notebook.pages[id]?.editedAt;
        let loaded = null;
        try {
          loaded = await host.store.loadPage(id);
        } catch {
          loaded = null;
        }
        snippets.set(id, { editedAt, text: loaded?.ok ? Journal.snippet(loaded.page.doc) : "" });
        if (current?.kind !== "journal" || current.mode !== "month" || current.month !== month) return;
        const cell = scroll.querySelector(`.notes-journal-day[data-date="${date}"]`);
        const text = snippets.get(id).text;
        if (!cell || !text) continue;
        cell.querySelector(".notes-journal-snippet")?.remove();
        cell.append(el("span", "notes-journal-snippet", text));
      }
    }

    // Midnight (or a clock put back): "today" moves. A blank today follows
    // it; a page being written in stays the day it was.
    function checkDay() {
      const now = today();
      if (!lastToday || now === lastToday) return;
      const was = lastToday;
      lastToday = now;
      if (current?.kind !== "journal") return;
      if (current.mode === "day" && current.date === was && draft?.date === was && shown?.id === draft.id && !shown.edited) {
        openJournal(now);
        return;
      }
      drawJournal();
    }
    setInterval(checkDay, 20000);
    window.addEventListener("focus", checkDay);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") checkDay();
    });

    // ---- The page on screen -----------------------------------------------------

    function leavePage() {
      if (!shown) return;
      capture();
      remember();
      // A journal day left blank isn't kept.
      if (draft?.id === shown.id) dropDraft();
      closeIconPicker();
      root.NotesUi.closeMenu({ restoreFocus: false });
      shown.blockMenu?.destroy();
      shown.editor?.destroy();
      shown = null;
    }

    function showPage(id) {
      leavePage();
      const details = notebook.pages[id];
      const day = details.kind === "journal";
      const doc = el("article", day ? "notes-doc notes-journal" : "notes-doc");
      // A journal day's icon is its weekday's kanji; it isn't changed.
      const icon = day ? el("span", "notes-icon-button is-fixed") : button("notes-icon-button");
      if (!day) {
        icon.setAttribute("aria-haspopup", "dialog");
        icon.dataset.tooltip = "Change the icon";
      }
      const title = el("span", "notes-title-text");
      title.setAttribute("role", "textbox");
      title.setAttribute("aria-label", "Page title");
      title.dataset.placeholder = "Untitled";
      title.spellcheck = false;
      const heading = el("h1", "notes-title");
      heading.append(title);
      const props = el("dl", "notes-props");
      const blocks = el("div", details.kind === "plan" ? "notes-plan" : "notes-blocks");
      if (details.kind === "plan") doc.classList.add("is-plan");
      const planHead = details.kind === "plan" ? el("div", "notes-plan-head-slot") : null;
      doc.append(icon, heading, props);
      if (planHead) doc.append(planHead);
      doc.append(blocks);
      scroll.replaceChildren(doc);
      // Setting it lays the page out, so only when it isn't at the top already.
      if (scrolledTo) scroll.scrollTop = 0;
      scrolledTo = 0;

      shown = { id, doc, icon, title, props, blocks, editor: null, blockMenu: null, edited: false, detailsChanged: false, editedValue: null, journalHead: null, kept: null, planHead, planView: null, planMonth: null };
      if (day) {
        title.removeAttribute("role");
        title.removeAttribute("aria-label");
        delete title.dataset.placeholder;
        shown.journalHead = el("div", "notes-journal-head-slot");
        doc.prepend(shown.journalHead);
        if (draft?.id === id) {
          shown.kept = Journal.keptLine(details.date === today());
          doc.append(shown.kept);
        }
      } else if (!readOnly) {
        title.contentEditable = "plaintext-only";
        listenToTitle(title);
        icon.addEventListener("click", () => toggleIconPicker());
      } else {
        icon.setAttribute("aria-disabled", "true");
      }
      title.textContent = details.title;
      refreshHead();
      // A study plan shows its table of tasks in place of text.
      if (details.kind === "plan") drawPlan(details);
      else loadText(shown);
    }

    // Draws the icon, the title and the properties again, in place: the
    // editor, and the title while it is being typed in, are left alone.
    function refreshHead() {
      const details = notebook.pages[shown.id];
      if (details.kind === "journal") {
        refreshJournalHead(details);
        return;
      }
      // A page with no icon shows a quiet "Add icon" in its place.
      const bare = !details.icon;
      shown.icon.classList.toggle("is-bare", bare);
      if (bare) {
        shown.icon.replaceChildren(lineIcon("plus"), el("span", "", "Add icon"));
        shown.icon.setAttribute("aria-label", "Add an icon");
        delete shown.icon.dataset.tooltip;
      } else {
        shown.icon.replaceChildren(pageGlyph(details, "page"));
        const named = Model.iconSymbol(details);
        shown.icon.setAttribute("aria-label", `Page icon: ${named && root.NotesIcons?.paths?.[named] ? iconLabel(named) : Model.iconGlyph(details)}. Change it`);
        shown.icon.dataset.tooltip = "Change the icon";
      }
      if (document.activeElement !== shown.title && shown.title.textContent !== details.title) {
        shown.title.textContent = details.title;
      }
      drawProps(details);
      drawGrammarLogList();
    }

    // ---- The Grammar log page's list ---------------------------------------------
    //
    // Under its own text, the Grammar log page lists its patterns: each
    // one's icon, title, example sentence and fuzzy or solid tag. Examples
    // are read from the pages' text after the list shows.

    const examples = new Map();
    let examplesRun = 0;

    function drawGrammarLogList() {
      const old = shown.doc.querySelector(".notes-glog-list, .notes-glog-none");
      const folderId = GrammarLog.folderOf(notebook);
      if (folderId !== shown.id) {
        old?.remove();
        return;
      }
      const kids = Model.children(notebook, folderId);
      if (!kids.length) {
        const none = el("p", "notes-place-lead notes-glog-none", "No patterns yet.");
        if (old) old.replaceWith(none);
        else shown.doc.append(none);
        return;
      }
      const list = el("ul", "kh-card notes-trash-list notes-glog-list");
      list.setAttribute("aria-label", "Patterns");
      const waiting = [];
      for (const id of kids) {
        const page = notebook.pages[id];
        const item = el("li", "notes-glog-item");
        const row = button("notes-glog-row");
        const copy = el("span", "notes-trash-copy");
        const name = el("strong", "", titleOf(id));
        name.lang = "ja";
        const example = el("small", "");
        example.lang = "ja";
        const known = examples.get(id);
        if (known?.editedAt === page.editedAt) example.textContent = known.text;
        else waiting.push([id, page.editedAt, example]);
        copy.append(name, example);
        row.append(pageGlyph(page, "mid"), copy);
        const tag = page.tags.find((item) => GrammarLog.TAGS.includes(item)) || page.tags[0];
        if (tag) row.append(el("span", "grammar-pill is-soft notes-glog-tag", tag));
        row.addEventListener("click", () => open_(id, "pages"));
        item.append(row);
        list.append(item);
      }
      if (old) old.replaceWith(list);
      else shown.doc.append(list);
      fillExamples(waiting);
    }

    async function fillExamples(waiting) {
      if (!waiting.length) return;
      const run = (examplesRun += 1);
      await chain;
      for (const [id, editedAt, small] of waiting) {
        if (run !== examplesRun || !small.isConnected) return;
        let loaded = null;
        try {
          loaded = await host.store.loadPage(id);
        } catch {
          loaded = null;
        }
        const text = loaded?.ok ? GrammarLog.exampleOf(loaded.page.doc) : "";
        examples.set(id, { editedAt, text });
        small.textContent = text;
      }
    }

    function propRow(icon, label, value) {
      const row = el("div", "notes-prop");
      const name = el("dt", "");
      name.append(lineIcon(icon), el("span", "", label));
      row.append(name, value);
      return row;
    }

    function drawProps(details) {
      if (details.kind === "plan") {
        drawPlanProps(details);
        return;
      }
      const rows = [];
      const lesson = details.links?.lesson;
      if (lesson) {
        const value = el("dd", "");
        const chip = button("notes-link-chip");
        const picture = el("img", "notes-link-icon");
        picture.src = linkIcon(lesson.type);
        picture.alt = "";
        picture.draggable = false;
        // The name Skoura has for it now; struck through once it's gone.
        const entry = links.find(lesson);
        chip.append(picture, el("span", "", entry?.label || lesson.label));
        if (entry === null) {
          chip.classList.add("is-broken");
          chip.title = `This ${root.SkouraLinks.NOUNS[lesson.type] || "page"} isn't in Skoura any more`;
          chip.setAttribute("aria-disabled", "true");
        }
        chip.addEventListener("click", () => {
          if (links.find(lesson) !== null) host.openSkouraLink(lesson);
        });
        value.append(chip);
        rows.push(propRow("lesson", "Lesson", value));
      }
      const moved = notebook.grammarLog;
      if (moved?.entries?.length && GrammarLog.folderOf(notebook) === details.id) {
        const count = moved.entries.length;
        rows.push(propRow("turn", "Moved", el("dd", "", `From Grammar's My log: ${count} ${count === 1 ? "pattern" : "patterns"}, nothing lost`)));
      }
      rows.push(propRow("tag", "Tags", tagsValue(details)));
      const edited = el("dd", "notes-edited", editedWhen(details.editedAt));
      shown.editedValue = edited;
      rows.push(propRow("clock", "Edited", edited));
      const typing = shown.props.querySelector(".notes-tag-input");
      if (typing && document.activeElement === typing && !typing.dataset.closing) {
        // Keep the tag being typed: only the pills and the time change.
        const pills = rows[rows.length - 2].querySelector("dd");
        const old = shown.props.querySelector(".notes-tags");
        old.querySelectorAll(".notes-tag").forEach((pill) => pill.remove());
        pills.querySelectorAll(".notes-tag").forEach((pill) => old.insertBefore(pill, typing));
        shown.props.querySelector(".notes-edited").replaceWith(edited);
        return;
      }
      shown.props.replaceChildren(...rows);
    }

    // ---- Tags -------------------------------------------------------------------

    function tagsValue(details) {
      const value = el("dd", "notes-tags");
      for (const tag of details.tags) {
        const pill = el("span", "grammar-pill is-soft notes-tag");
        pill.append(el("span", "", tag));
        if (!readOnly) {
          const remove = button("notes-tag-remove");
          remove.setAttribute("aria-label", `Remove the tag “${tag}”`);
          remove.append(lineIcon("close"));
          remove.addEventListener("click", () => setTags(details.tags.filter((item) => item !== tag), true));
          pill.append(remove);
        }
        value.append(pill);
      }
      if (!readOnly) {
        const add = button("notes-tag-add");
        add.setAttribute("aria-label", "Add a tag");
        if (details.tags.length) add.append(lineIcon("plus"));
        else add.append(el("span", "", "Add a tag"));
        add.addEventListener("click", () => typeTag(add));
        value.append(add);
      } else if (!details.tags.length) {
        value.append(el("span", "notes-prop-empty", "None"));
      }
      return value;
    }

    function setTags(tags, refocus = false) {
      if (!shown) return;
      const { id } = shown;
      act(() => change(Model.setTags(notebook, id, tags), { details: [id] }));
      if (refocus) shown?.props.querySelector(".notes-tag-add")?.focus();
    }

    function typeTag(add) {
      const input = el("input", "notes-tag-input");
      input.type = "text";
      input.maxLength = Model.LIMITS.tagLength;
      input.placeholder = "New tag";
      input.setAttribute("aria-label", "New tag");
      add.replaceWith(input);
      input.focus();
      let done = false;
      const tagsNow = () => notebook.pages[shown.id].tags;
      const commit = () => {
        const text = input.value.replace(/,/g, " ").trim();
        input.value = "";
        if (text) setTags([...tagsNow(), text]);
      };
      const finish = () => {
        if (done) return;
        done = true;
        input.dataset.closing = "true";
        commit();
        if (shown) drawProps(notebook.pages[shown.id]);
      };
      input.addEventListener("keydown", (event) => {
        if (event.isComposing) return;
        if (event.key === "Enter" || event.key === ",") {
          event.preventDefault();
          commit();
        } else if (event.key === "Escape") {
          event.preventDefault();
          input.value = "";
          finish();
          shown.props.querySelector(".notes-tag-add")?.focus();
        } else if (event.key === "Backspace" && !input.value && tagsNow().length) {
          event.preventDefault();
          setTags(tagsNow().slice(0, -1));
        }
      });
      input.addEventListener("blur", finish);
    }

    // ---- The title ------------------------------------------------------------------

    function listenToTitle(title) {
      const limit = Model.LIMITS.titleLength;
      const renamed = () => {
        if (!shown || shown.title !== title) return;
        // An emptied title keeps no stray line break, so "Untitled" shows.
        if (!title.textContent) title.replaceChildren();
        // Whatever got past the checks before input (a drop, say) is cut.
        if (title.textContent.length > limit) {
          title.textContent = title.textContent.slice(0, limit);
          focusTitle();
        }
        const { id } = shown;
        act(() => change(Model.rename(notebook, id, title.textContent), { details: [id] }, { soon: true }));
      };
      title.addEventListener("beforeinput", (event) => {
        if (event.inputType === "insertParagraph" || event.inputType === "insertLineBreak") {
          event.preventDefault();
          return;
        }
        const text = event.data ?? event.dataTransfer?.getData("text/plain") ?? "";
        const room = limit - title.textContent.length + String(window.getSelection() || "").length;
        if (!text || text.length <= room) return;
        // Too long: only what fits goes in.
        event.preventDefault();
        if (room > 0 && event.inputType === "insertText") document.execCommand("insertText", false, text.slice(0, room));
      });
      title.addEventListener("paste", (event) => {
        event.preventDefault();
        const text = (event.clipboardData?.getData("text/plain") || "").replace(/\s+/g, " ").trim();
        const room = limit - title.textContent.length + String(window.getSelection() || "").length;
        if (text && room > 0) document.execCommand("insertText", false, text.slice(0, room));
      });
      title.addEventListener("input", (event) => {
        if (!event.isComposing) renamed();
      });
      title.addEventListener("compositionend", renamed);
      title.addEventListener("keydown", (event) => {
        if (event.isComposing) return;
        const atEnd = () => {
          const selection = window.getSelection();
          return selection.isCollapsed && selection.focusOffset === (selection.focusNode?.textContent || "").length;
        };
        if (event.key === "Enter" || (event.key === "ArrowDown" && atEnd())) {
          event.preventDefault();
          shown?.editor?.focusStart();
        }
      });
      title.addEventListener("blur", () => {
        const latest = notebook.pages[shown?.id];
        if (latest && title.textContent !== latest.title) title.textContent = latest.title;
      });
    }

    function focusTitle(selectAll = false) {
      if (!shown || shown.journalHead) return;
      const { title } = shown;
      title.focus();
      const range = document.createRange();
      range.selectNodeContents(title);
      if (!selectAll) range.collapse(false);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }

    // ---- The page icon --------------------------------------------------------------

    let picker = null;

    function closeIconPicker({ restoreFocus = false } = {}) {
      if (!picker) return;
      picker.stop();
      picker.element.remove();
      shown?.icon.classList.remove("is-on");
      shown?.icon.setAttribute("aria-expanded", "false");
      const icon = shown?.icon;
      picker = null;
      if (restoreFocus) icon?.focus();
    }

    function toggleIconPicker() {
      if (picker) closeIconPicker({ restoreFocus: true });
      else openIconPicker();
    }

    function setIcon(character) {
      if (!shown) return;
      const { id } = shown;
      act(() => change(Model.setIcon(notebook, id, character), { details: [id] }));
    }

    function iconChoices(details) {
      const own = Array.from(details.title).filter((char) => /[\p{L}\p{N}]/u.test(char));
      const japanese = own.filter((char) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(char)).slice(0, 2);
      const latin = own.find((char) => /[A-Za-z]/.test(char));
      const choices = [];
      for (const char of [details.icon?.glyph, ...japanese, latin?.toUpperCase(), ...ICON_CHOICES]) {
        if (char && !choices.includes(char)) choices.push(char);
        if (choices.length === ICON_GRID) break;
      }
      return choices;
    }

    // The picker: Letters (one letter or number on the card) and Icons (the
    // bundled icons, in groups, with a filter). It opens on the kind of icon
    // the page has, and on Icons when it has none.
    const LETTER_NOTE = "One character on Skoura's cards: any letter, kana, kanji or number.";

    function openIconPicker() {
      const details = notebook.pages[shown.id];
      const current = Model.iconGlyph(details);
      const currentSymbol = Model.iconSymbol(details);
      const box = el("div", "kh-card notes-icons");
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-label", "Page icon");

      // ---- Tabs ----
      const head = el("div", "notes-icons-head");
      const tabList = el("div", "section-tabs study-section-tabs notes-icons-tabs");
      tabList.setAttribute("role", "tablist");
      tabList.setAttribute("aria-label", "Kind of icon");
      const firstLetter = button("button settings-button", "Remove icon");
      firstLetter.disabled = !details.icon;
      head.append(tabList, firstLetter);
      const panels = {};
      const tabs = {};
      for (const [key, label] of [["letters", "Letters"], ["icons", "Icons"]]) {
        const tab = button("section-tab", label);
        tab.setAttribute("role", "tab");
        tab.id = `notesIconsTab-${key}`;
        tab.dataset.tab = key;
        const panel = el("div", `notes-icons-panel is-${key}`);
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", tab.id);
        tab.setAttribute("aria-controls", panel.id = `notesIconsPanel-${key}`);
        tabs[key] = tab;
        panels[key] = panel;
        tabList.append(tab);
      }

      // ---- Letters ----
      const field = el("input", "notes-icons-field");
      field.type = "text";
      field.placeholder = "Type one character";
      field.setAttribute("aria-label", "Type one character");
      field.value = details.icon?.glyph || "";
      const tip = el("p", "notes-icons-note", LETTER_NOTE);
      tip.id = "notesIconsNote";
      field.setAttribute("aria-describedby", tip.id);
      const letters = el("div", "notes-icons-grid");
      letters.setAttribute("role", "group");
      letters.setAttribute("aria-label", "Letters to choose from");
      const choices = iconChoices(details).map((char) => {
        const choice = button("notes-icons-choice");
        const on = char === current && Boolean(details.icon?.glyph);
        choice.setAttribute("aria-label", char);
        choice.setAttribute("aria-pressed", String(on));
        choice.classList.toggle("is-active", on);
        choice.tabIndex = on ? 0 : -1;
        choice.append(glyph(char, "mid"));
        choice.addEventListener("click", () => {
          setIcon(char);
          closeIconPicker({ restoreFocus: true });
        });
        return choice;
      });
      if (!choices.some((choice) => choice.tabIndex === 0)) choices[0].tabIndex = 0;
      letters.append(...choices);
      panels.letters.append(field, letters, tip);

      // ---- Icons ----
      const catalogue = root.NotesIcons;
      const tools = el("div", "notes-icons-tools");
      const search = el("label", "grammar-search notes-icons-search");
      const filter = el("input");
      filter.type = "search";
      filter.placeholder = "Filter…";
      filter.setAttribute("aria-label", "Filter icons");
      filter.spellcheck = false;
      search.append(filter);
      const random = button("button settings-button", "Random");
      tools.append(search, random);
      const list = el("div", "notes-icons-list");
      const none = el("p", "notes-icons-none", "No icon has that name.");
      none.hidden = true;
      const symbolButtons = [];
      for (const [label, names] of catalogue.groups) {
        const section = el("section", "notes-icons-group");
        const heading = el("h3", "notes-icons-sub", label);
        const grid = el("div", "notes-icons-symbols");
        grid.setAttribute("role", "group");
        grid.setAttribute("aria-label", label);
        for (const name of names) {
          const choice = button("notes-icons-symbol");
          choice.setAttribute("aria-label", iconLabel(name));
          choice.dataset.icon = name;
          choice.dataset.tooltip = iconLabel(name);
          choice.tabIndex = -1;
          const on = name === currentSymbol;
          choice.setAttribute("aria-pressed", String(on));
          choice.classList.toggle("is-active", on);
          const svg = symbol(name);
          svg.classList.remove("notes-glyph");
          svg.className = "notes-icons-art";
          choice.append(svg);
          grid.append(choice);
          symbolButtons.push(choice);
        }
        section.append(heading, grid);
        list.append(section);
      }
      panels.icons.append(tools, list, none);

      const visibleSymbols = () => symbolButtons.filter((choice) => !choice.hidden && !choice.closest(".notes-icons-group").hidden);
      const pickSymbol = (name) => {
        setIcon({ symbol: name });
        closeIconPicker({ restoreFocus: true });
      };
      list.addEventListener("click", (event) => {
        const choice = event.target instanceof Element ? event.target.closest(".notes-icons-symbol") : null;
        if (choice) pickSymbol(choice.dataset.icon);
      });
      random.addEventListener("click", () => {
        const pool = visibleSymbols();
        if (pool.length) pickSymbol(pool[Math.floor(Math.random() * pool.length)].dataset.icon);
      });
      // Every word typed must be in the icon's name or its tags.
      const applyFilter = () => {
        const words = filter.value.toLocaleLowerCase().split(/\s+/).filter(Boolean);
        for (const choice of symbolButtons) {
          const name = choice.dataset.icon;
          const text = `${iconLabel(name)} ${catalogue.words[name] || ""}`;
          choice.hidden = !words.every((word) => text.includes(word));
        }
        for (const section of list.children) section.hidden = ![...section.querySelectorAll(".notes-icons-symbol")].some((choice) => !choice.hidden);
        const shownNow = visibleSymbols();
        none.hidden = shownNow.length > 0;
        symbolButtons.forEach((choice) => { choice.tabIndex = -1; });
        const active = shownNow.find((choice) => choice.classList.contains("is-active")) || shownNow[0];
        if (active) active.tabIndex = 0;
        list.scrollTop = 0;
      };
      filter.addEventListener("input", applyFilter);
      filter.addEventListener("keydown", (event) => {
        const first = visibleSymbols()[0];
        if (event.key === "Enter" && first) {
          event.preventDefault();
          pickSymbol(first.dataset.icon);
        } else if (event.key === "ArrowDown" && first) {
          event.preventDefault();
          moveTo(first);
        }
      });
      const moveTo = (next) => {
        symbolButtons.forEach((choice) => { choice.tabIndex = choice === next ? 0 : -1; });
        next.focus();
        next.scrollIntoView({ block: "nearest" });
      };
      // Arrows move to the icon beside, above or below on screen.
      list.addEventListener("keydown", (event) => {
        const from = event.target instanceof Element ? event.target.closest(".notes-icons-symbol") : null;
        if (!from) return;
        const pool = visibleSymbols();
        const at = pool.indexOf(from);
        let next = null;
        if (event.key === "ArrowRight") next = pool[at + 1];
        else if (event.key === "ArrowLeft") next = pool[at - 1];
        else if (event.key === "Home") next = pool[0];
        else if (event.key === "End") next = pool[pool.length - 1];
        else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          const here = from.getBoundingClientRect();
          const down = event.key === "ArrowDown";
          const rows = pool.filter((choice) => {
            const box = choice.getBoundingClientRect();
            return down ? box.top > here.top + 4 : box.top < here.top - 4;
          });
          const rowTop = rows.length ? (down ? Math.min(...rows.map((c) => c.getBoundingClientRect().top)) : Math.max(...rows.map((c) => c.getBoundingClientRect().top))) : null;
          const row = rows.filter((choice) => Math.abs(choice.getBoundingClientRect().top - rowTop) < 4);
          next = row.reduce((best, choice) => (!best || Math.abs(choice.getBoundingClientRect().left - here.left) < Math.abs(best.getBoundingClientRect().left - here.left) ? choice : best), null);
          if (!next && !down) {
            event.preventDefault();
            filter.focus();
            return;
          }
        } else return;
        event.preventDefault();
        if (next) moveTo(next);
      });

      const choose = (key, { focus = true } = {}) => {
        for (const [name, tab] of Object.entries(tabs)) {
          const on = name === key;
          tab.setAttribute("aria-selected", String(on));
          tab.classList.toggle("active", on);
          tab.tabIndex = on ? 0 : -1;
          panels[name].hidden = !on;
        }
        if (key === "icons") {
          applyFilter();
          const active = symbolButtons.find((choice) => choice.classList.contains("is-active"));
          if (active) requestAnimationFrame(() => active.scrollIntoView({ block: "center" }));
        }
        if (focus) (key === "icons" ? filter : field).focus();
      };
      for (const tab of Object.values(tabs)) tab.addEventListener("click", () => choose(tab.dataset.tab));
      tabList.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const key = event.key === "Home" ? "letters" : event.key === "End" ? "icons"
          : (document.activeElement === tabs.letters ? "icons" : "letters");
        choose(key, { focus: false });
        tabs[key].focus();
      });

      box.append(head, panels.letters, panels.icons);
      shown.doc.append(box);
      shown.icon.classList.add("is-on");
      shown.icon.setAttribute("aria-expanded", "true");
      choose(details.icon?.glyph ? "letters" : "icons");

      firstLetter.addEventListener("click", () => {
        setIcon(null);
        closeIconPicker({ restoreFocus: true });
      });

      // Typing: one character becomes the icon at once. Typing another
      // replaces it, so the field always holds the icon in use.
      const typed = () => {
        const chars = Array.from(field.value.normalize("NFC").trim());
        const last = chars[chars.length - 1];
        if (!last) return;
        const fits = Model.isGlyph(last);
        field.setAttribute("aria-invalid", String(!fits));
        tip.classList.toggle("is-problem", !fits);
        tip.textContent = fits ? LETTER_NOTE : "That can't be a letter icon. Use a letter, kana, kanji or number, or pick one under Icons.";
        if (!fits) return;
        field.value = last;
        setIcon(last);
      };
      field.addEventListener("input", (event) => {
        if (!event.isComposing) typed();
      });
      field.addEventListener("compositionend", typed);
      field.addEventListener("keydown", (event) => {
        if (event.isComposing) return;
        if (event.key === "Enter") {
          event.preventDefault();
          closeIconPicker({ restoreFocus: true });
        }
      });
      letters.addEventListener("keydown", (event) => {
        const at = choices.indexOf(document.activeElement);
        if (at < 0) return;
        const columns = 7;
        const to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + columns, ArrowUp: at - columns, Home: 0, End: choices.length - 1 }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        const next = choices[Math.max(0, Math.min(choices.length - 1, to))];
        choices.forEach((choice) => { choice.tabIndex = choice === next ? 0 : -1; });
        next.focus();
      });
      const onKey = (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          closeIconPicker({ restoreFocus: true });
        }
      };
      const onPointer = (event) => {
        if (!box.contains(event.target) && !shown?.icon.contains(event.target)) closeIconPicker();
      };
      const onFocus = (event) => {
        if (!box.contains(event.target) && !shown?.icon.contains(event.target)) closeIconPicker();
      };
      box.addEventListener("keydown", onKey);
      document.addEventListener("pointerdown", onPointer, true);
      document.addEventListener("focusin", onFocus);
      picker = {
        element: box,
        stop() {
          document.removeEventListener("pointerdown", onPointer, true);
          document.removeEventListener("focusin", onFocus);
        }
      };
      field.focus();
      field.select();
    }

    // ---- The page's text ------------------------------------------------------------

    async function loadText(target) {
      // A save of this page's own file (a new page's, say) lands first.
      if (fileOnItsWay(target.id)) await chain;
      if (shown !== target) return;
      let loaded = null;
      if (early?.id === target.id) loaded = early.loaded;
      else {
        try {
          loaded = await host.store.loadPage(target.id);
        } catch {
          loaded = null;
        }
      }
      early = null;
      if (shown !== target) return;
      if (loaded?.damaged) {
        textProblem(target, "This page's text couldn't be read", "Its file was put aside in your notes folder, so nothing was deleted.");
        return;
      }
      if (!loaded?.ok && !loaded?.missing) {
        textProblem(target, "This page couldn't be opened", "Nothing was changed. Try again in a moment.", true);
        return;
      }
      // The "/" menu, the + button and the block menu.
      const blockMenu = readOnly ? null : root.NotesBlockMenu.create({ blocks: target.blocks, page: target.doc, holder: area, links: menuLinks, newPage: target.journalHead ? null : newSubpage, addPictures: choosePictures });
      try {
        target.editor = root.NotesEditor.mount(target.blocks, {
          ...(blockMenu ? blockMenu.handlers : {}),
          doc: loaded.ok ? loaded.page.doc : null,
          editable: !readOnly,
          hint: target.journalHead ? (notebook.pages[target.id]?.date === today() ? "Write about today…" : "Write about this day…") : "Start writing",
          // Opening or folding a toggle is kept, but isn't an edit.
          onEdit({ edit }) {
            if (edit) target.edited = true;
            else target.detailsChanged = true;
            saveSoon();
          },
          onLeaveTop: () => focusTitle(),
          links,
          pages: subpageLinks,
          pictures: pictureCalls
        });
      } catch (error) {
        blockMenu?.destroy();
        if (error?.code !== "bad-doc") throw error;
        textProblem(target, "This page's text can't be shown", "It was saved by a newer Skoura, or it is damaged. It stays as it is.");
        return;
      }
      if (blockMenu) {
        target.blockMenu = blockMenu;
        blockMenu.attach(target.editor);
      }
      syncSubpages();
      // Back where the learner was in it: this time, or when Skoura last closed.
      const place = places.get(target.id) || (notebook.last?.id === target.id ? notebook.last : null);
      // A page opened from a section's Notes button is ready to write in:
      // where the learner was in it, or its first line.
      const writeNow = target.writeNow && !area.querySelector("dialog[open]");
      if (place) {
        target.editor.select(place.anchor, place.head);
        scroll.scrollTop = place.top;
        scrolledTo = place.top;
      } else if (writeNow) {
        target.editor.select(1, 1);
      }
      if ((place && !pages.contains(document.activeElement) && !area.querySelector("dialog[open]")) || writeNow) {
        target.editor.view.focus();
      }
      remember(scrolledTo);
      // Where the learner is goes to disk once the page has shown.
      if (pending.notebook) flushAfterPaint();
      // The catalogue comes once the page is up and Skoura is idle, so "@"
      // opens at once.
      requestIdleCallback(() => loadCatalogue().catch(() => {}), { timeout: 2000 });
    }

    function textProblem(target, title, text, canRetry = false) {
      const card = el("div", "kh-card notes-text-problem");
      card.append(el("h2", "", title), el("p", "", text));
      if (canRetry) {
        const again = button("button settings-button", "Try again");
        again.addEventListener("click", () => {
          card.remove();
          loadText(target);
        });
        card.append(again);
      }
      target.blocks.replaceChildren(card);
    }

    // Clicking under the text puts the caret at its end.
    // Whether the page is scrolled, kept as it scrolls: a new page sets the
    // scroll to the top only when it isn't there, as setting it lays the
    // whole page out.
    scroll.addEventListener("scroll", () => { scrolledTo = scroll.scrollTop; }, { passive: true });

    scroll.addEventListener("mousedown", (event) => {
      if (!shown?.editor || readOnly) return;
      const text = shown.blocks.getBoundingClientRect();
      if (event.target === scroll || (event.target === shown.doc && event.clientY > text.bottom)) {
        event.preventDefault();
        shown.editor.focusEnd();
      }
    });

    // ---- Trash ------------------------------------------------------------------
    //
    // Pages stay in the Trash until the learner deletes them; nothing here
    // ever empties itself. Restore puts a page back where it was; Delete
    // forever and Empty Trash ask first, and say they can't be undone.

    function trashPlace() {
      const lead = el("p", "notes-place-lead notes-trash-lead", "Pages stay here until you delete them. Restore puts a page back where it was.");
      const list = el("ul", "kh-card notes-trash-list");
      list.setAttribute("aria-label", "Pages in the Trash");
      for (const entry of Model.trashList(notebook)) {
        const page = notebook.pages[entry.id];
        if (!page) continue;
        const item = el("li", "notes-trash-row");
        item.dataset.id = entry.id;
        const copy = el("span", "notes-trash-copy");
        copy.append(el("strong", "", titleOf(entry.id)), el("small", "", `From ${trashedFrom(entry, page)} · ${trashedWhen(entry.trashedAt)}`));
        const restore = button("button settings-button", "Restore");
        restore.setAttribute("aria-label", `Restore ${titleOf(entry.id)}`);
        restore.addEventListener("click", () => restorePage(entry.id));
        const forget = button("button settings-button is-danger", "Delete forever");
        forget.setAttribute("aria-label", `Delete ${titleOf(entry.id)} forever`);
        forget.addEventListener("click", () => deleteForever(entry.id));
        item.append(pageGlyph(page, "mid"), copy, restore, forget);
        list.append(item);
      }
      return [lead, list];
    }

    function trashEmpty() {
      const wrap = el("div", "notes-empty");
      const card = el("div", "kh-card notes-empty-card notes-trash-empty");
      const mark = el("span", "notes-place-mark");
      mark.append(lineIcon("trash"));
      card.append(mark, el("h2", "", "Nothing in the trash."), el("p", "", "Pages you move to Trash wait here until you delete them."));
      wrap.append(card);
      return wrap;
    }

    function emptyTrashButton() {
      const empty = button("button settings-button is-danger notes-empty-trash", "Empty Trash");
      empty.addEventListener("click", () => emptyTrash());
      return empty;
    }

    // Where a page goes back to: the page it was in, its section, Pages,
    // or the Journal.
    function trashedFrom(entry, page) {
      if (page.kind === "journal") return "Journal";
      if (page.kind === "plan" && !entry.parentId) return "Study plans";
      if (entry.parentId && notebook.pages[entry.parentId]) return titleOf(entry.parentId);
      const section = (notebook.sections || []).find((each) => each.id === entry.section);
      return section ? section.name : "Pages";
    }

    function trashedWhen(time) {
      const day = new Date(time);
      if (Number.isNaN(day.getTime())) return "Moved to Trash";
      const key = (date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      const now = new Date();
      const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      if (key(day) === key(now)) return "Moved to Trash today";
      if (key(day) === key(yesterday)) return "Moved to Trash yesterday";
      return day.toLocaleDateString("en-GB", day.getFullYear() === now.getFullYear()
        ? { day: "numeric", month: "long" }
        : { day: "numeric", month: "long", year: "numeric" });
    }

    // After a row goes, the keyboard moves to the next row's Restore (or the
    // one before), or the Trash's title when it is empty.
    function focusTrashRow(at) {
      if (current?.kind !== "trash") return;
      const rows = [...scroll.querySelectorAll(".notes-trash-row")];
      const row = rows[Math.min(at, rows.length - 1)];
      const target = row ? row.querySelector(".settings-button") : scroll.querySelector(".notes-trash-empty h2, .notes-title");
      if (!target) return;
      if (!row) target.tabIndex = -1;
      target.focus();
    }

    function trashRowAt(id) {
      return [...scroll.querySelectorAll(".notes-trash-row")].findIndex((row) => row.dataset.id === id);
    }

    function restorePage(id) {
      act(() => {
        if (!notebook.trash.some((entry) => entry.id === id)) return;
        const at = trashRowAt(id);
        // A blank day on screen gives its date back to the page returning.
        if (draft && notebook.pages[id]?.kind === "journal" && notebook.pages[id].date === draft.date) dropDraft();
        const where = trashedFrom(notebook.trash.find((entry) => entry.id === id), notebook.pages[id]);
        // The folders it goes back into open, so it can be seen there.
        let next = Model.restore(notebook, id);
        for (const above of Model.ancestors(next, id)) {
          if (!Model.isSection(next, above) && !next.open.includes(above)) next = Model.setOpen(next, above, true);
        }
        change(next, { details: [id] });
        note.show({ title: "Restored", text: `${titleOf(id)}, back in ${where}` });
        focusTrashRow(Math.max(0, at));
      });
    }

    // Pages deleted forever: out of the notebook now, their files once that
    // is saved.
    function forgetPages(next, ids) {
      ids.forEach((id) => {
        index.remove(id);
        pending.forget.add(id);
        pending.docs.delete(id);
        pending.texts.delete(id);
        pending.details.delete(id);
        pending.added.delete(id);
      });
      change(next, {});
    }

    async function deleteForever(id) {
      if (readOnly) return act(() => {});
      if (!notebook.trash.some((entry) => entry.id === id)) return;
      const inside = Model.branch(notebook, id).length - 1;
      const name = titleOf(id);
      const sure = await root.NotesUi.confirm(area, {
        title: "Delete this page forever?",
        subtitle: "This can't be undone.",
        text: inside
          ? `“${name}”, the ${inside === 1 ? "page" : `${inside} pages`} inside it and their pictures will be removed from this PC.`
          : `“${name}” and its pictures will be removed from this PC.`,
        accept: "Delete forever",
        cancel: "Keep page",
        danger: true
      });
      const at = trashRowAt(id);
      if (!sure) {
        scroll.querySelector(`.notes-trash-row[data-id="${CSS.escape(id)}"] .is-danger`)?.focus();
        return;
      }
      act(() => {
        if (!notebook.trash.some((entry) => entry.id === id)) return;
        const made = Model.deleteForever(notebook, id);
        forgetPages(made.notebook, made.ids);
        focusTrashRow(Math.max(0, at));
      });
    }

    async function emptyTrash() {
      if (readOnly) return act(() => {});
      const count = notebook.trash.length;
      if (!count) return;
      const sure = await root.NotesUi.confirm(area, {
        title: "Empty the Trash?",
        subtitle: "This can't be undone.",
        text: count === 1
          ? "The page in the Trash and its pictures will be removed from this PC."
          : `All ${count} pages in the Trash and their pictures will be removed from this PC.`,
        accept: count === 1 ? "Delete 1 page" : `Delete ${count} pages`,
        cancel: "Keep them",
        danger: true
      });
      if (!sure) {
        scroll.querySelector(".notes-empty-trash")?.focus();
        return;
      }
      act(() => {
        let next = notebook;
        const ids = [];
        for (const entry of notebook.trash) {
          if (!next.trash.some((each) => each.id === entry.id)) continue;
          const made = Model.deleteForever(next, entry.id);
          next = made.notebook;
          ids.push(...made.ids);
        }
        forgetPages(next, ids);
        note.show({ title: "Trash emptied", text: count === 1 ? "1 page deleted forever" : `${count} pages deleted forever` });
        focusTrashRow(0);
      });
    }

    // ---- Search ------------------------------------------------------------------

    // Reads every page's text into the index, a few pages at a time, after
    // the saves already asked for. A page typed in meanwhile keeps what was
    // typed.
    async function buildIndex() {
      const run = (indexRun += 1);
      await chain;
      const ids = Object.keys(notebook?.pages || {}).filter((id) => notebook.pages[id].kind !== "plan");
      for (let at = 0; at < ids.length; at += 1) {
        if (run !== indexRun) return;
        const id = ids[at];
        if (index.has(id) || !notebook.pages[id]) continue;
        let loaded = null;
        try {
          loaded = await host.store.loadPage(id);
        } catch {
          loaded = null;
        }
        if (run !== indexRun) return;
        // A long page is read a few hundred blocks at a time.
        if (loaded?.ok && !index.has(id) && notebook.pages[id]) await index.setInSteps(id, loaded.page.doc);
        if (at % INDEX_BATCH === INDEX_BATCH - 1) await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }

    function searchTitle(page) {
      return page.title || "Untitled";
    }

    // The folder a result is in: the page it's inside, or its section.
    function searchWhere(page) {
      if (page.kind === "journal") return "";
      if (page.parentId && notebook.pages[page.parentId]) return titleOf(page.parentId);
      const section = (notebook.sections || []).find((each) => each.id === page.section);
      return section ? section.name : "";
    }

    function openSearch() {
      if (!notebook) return;
      if (finding?.isOpen()) return;
      // One closed from outside goes quietly, before the new one opens.
      finding?.close();
      capture();
      const returnTo = document.activeElement;
      finding = root.NotesFind.open(area, {
        search: (query) => index.search(notebook, query, { titleOf: searchTitle }),
        recent: () => Object.values(notebook.pages)
          .filter((page) => page.id !== draft?.id && !Model.isInTrash(notebook, page.id))
          .sort((a, b) => (b.editedAt || 0) - (a.editedAt || 0))
          .slice(0, 6)
          .map((page) => page.id),
        describe: (id) => {
          const page = notebook.pages[id];
          return {
            page,
            where: page ? searchWhere(page) : "",
            result: { id, group: page?.kind === "journal" ? "journal" : page?.kind === "plan" ? "plans" : "pages", title: page ? searchTitle(page) : "", marks: [], snippet: null }
          };
        },
        onOpen: (id) => {
          const page = notebook.pages[id];
          if (!page || Model.isInTrash(notebook, id)) return;
          tree.choose([]);
          if (page.kind === "journal") openJournal(page.date);
          else showFound(id, { writeNow: false });
          focusTitle();
        },
        onClose: () => {
          if (returnTo?.isConnected) returnTo.focus();
        }
      });
    }

    // The first-run page: what Notes is for, and where to start.
    function emptyNotebook() {
      const wrap = el("div", "notes-empty");
      const card = el("div", "kh-card notes-empty-card");
      const icon = el("img", "notes-empty-icon");
      icon.src = NOTES_ICON;
      icon.alt = "";
      const actionsRow = el("div", "notes-empty-actions");
      const newPage = button("button kh-button-outline", "New page");
      newPage.addEventListener("click", () => addPage(null));
      // The journal and study plans come with their own pages.
      const journalButton = button("button kh-button-outline", "Today's journal");
      journalButton.addEventListener("click", () => openJournal(today()));
      const planButton = button("button kh-button-outline", "New study plan");
      planButton.addEventListener("click", () => newPlan());
      actionsRow.append(newPage, journalButton, planButton);
      card.append(
        icon,
        el("h2", "", "Your study notebook"),
        el("p", "", "Write notes, keep a journal and plan your study. Link any lesson with @."),
        actionsRow
      );
      wrap.append(card);
      return wrap;
    }

    function loadProblem() {
      const wrap = el("div", "notes-empty");
      const card = el("div", "kh-card notes-empty-card");
      const again = button("button settings-button", "Try again");
      again.addEventListener("click", load);
      card.append(el("h2", "", "Your notes couldn't be opened"), el("p", "", "Nothing was changed. Try again in a moment."), again);
      wrap.append(card);
      crumbs.replaceChildren();
      tools.hidden = true;
      scroll.replaceChildren(wrap);
    }

    async function load() {
      let loaded;
      try {
        loaded = await host.store.loadNotebook();
      } catch {
        loaded = null;
      }
      if (!loaded?.ok) {
        loadProblem();
        return;
      }
      notebook = Model.normaliseNotebook(loaded.notebook, { withoutDocs: true }).notebook;
      readOnly = Boolean(loaded.readOnly);
      index = Search.createIndex();
      // Notes opens on the page the learner had open last, its text read
      // before anything is drawn, so the list and the page come in together.
      if (notebook.last && isLivePage(notebook.last.id)) {
        current = { kind: "page", id: notebook.last.id, from: "pages" };
        const id = current.id;
        early = { id, loaded: await host.store.loadPage(id).catch(() => null) };
      }
      draw();
      // Search's index is built once the page is up.
      requestAnimationFrame(() => setTimeout(buildIndex, 0));
    }
    tools.hidden = true;
    const ready = load();

    // Leaving the window (minimised, hidden, or the page closing) saves at once.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") saveNow();
    });
    window.addEventListener("pagehide", () => saveNow());

    return Object.freeze({
      setPagesOpen,
      pagesOpen: () => open,
      ready: () => ready,
      saveNow: () => saveNow(),
      search: () => openSearch(),
      // Notes' own window opened: what is waiting saves, then this copy
      // stops saving. Resolves once it has.
      pause: async () => {
        await saveNow();
        paused = true;
        clearTimeout(typingTimer);
        clearTimeout(retryTimer);
        typingTimer = 0;
        typingSince = 0;
        await chain;
      },
      // Notes' own window closed: this copy is out of date, so it is put
      // away unsaved, the notebook is read again, and the page the window
      // was on opens.
      resume: async () => {
        paused = true;
        await chain;
        if (finding?.isOpen()) finding.close();
        leavePage();
        draft = null;
        pending.added.clear();
        pending.copies.length = 0;
        pending.details.clear();
        pending.docs.clear();
        pending.texts.clear();
        pending.forget.clear();
        pending.notebook = false;
        clearTimeout(typingTimer);
        clearTimeout(retryTimer);
        typingTimer = 0;
        typingSince = 0;
        places.clear();
        current = null;
        paused = false;
        await load();
      },
      isPaused: () => paused,
      openFor,
      addGrammarPoint,
      openGrammarLog
    });
  }

  root.NotesArea = Object.freeze({ create, editedLine, editedWhen });
})(window);
