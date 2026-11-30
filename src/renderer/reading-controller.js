const readingShelf = (() => {
  const shelf = elements.readingShelf;
  const shelfScroll = elements.readingShelfScroll;
  const bookList = document.querySelector("#readingBooks");
  const shelfFeedback = document.querySelector("#readingShelfFeedback");
  const status = document.querySelector("#readingShelfStatus");
  const resetFilters = document.querySelector("#readingShelfReset");
  const shelfRetry = document.querySelector("#readingShelfRetry");
  const bookCount = document.querySelector("#readingShelfCount");
  const bookCountLabel = document.querySelector("#readingShelfCountLabel");
  const shelfTools = document.querySelector("#readingShelfTools");
  const shelfActions = document.querySelector("#readingShelfActions");
  const search = document.querySelector("#readingBookSearch");
  const sort = document.querySelector("#readingBookSort");
  const bookView = elements.readingBook;
  const pageStage = elements.readingPageStage;
  const fitButtons = [...document.querySelectorAll("#readingFitControls button")];
  const back = document.querySelector("#readingBack");
  const previous = document.querySelector("#readingPrevious");
  const next = document.querySelector("#readingNext");
  const bookTitle = document.querySelector("#readingBookTitle");
  const narrationAudio = document.querySelector("#readingNarrationAudio");
  const narrationStatus = document.querySelector("#readingNarrationStatus");
  const saveEpub = document.querySelector("#readingSaveEpub");
  const narrationButton = window.JapaneseVoice.speakerButton({ label: "Play narration", className: "reading-listen" });
  narrationButton.id = "readingPlayNarration";
  narrationButton.hidden = true;
  saveEpub.before(narrationButton);
  const exportStatus = document.querySelector("#readingExportStatus");
  const pageImage = document.querySelector("#readingPageImage");
  const pageFeedback = document.querySelector("#readingPageFeedback");
  const pageStatus = document.querySelector("#readingPageStatus");
  const pageRetry = document.querySelector("#readingPageRetry");
  const pageCount = document.querySelector("#readingPageCount");
  const cards = new Map();
  const bookLevels = {
    S: { order: 0 },
    0: { order: 1 },
    1: { order: 2 },
    beginner: { order: 3, other: true },
    ungraded: { order: 4, other: true }
  };
  let books = [];
  let catalogueLoaded = false;
  let shelfRendered = false;
  let loading;
  let current = null;
  let narrationRequest = 0;
  let filter = "all";
  let level = "all";

  function progressFor(book, records = loadJson(READING_PROGRESS_KEY, {})) {
    const saved = records?.[book.id];
    const clampPage = (page, minimum) => Number.isSafeInteger(page)
      ? Math.min(book.pages, Math.max(minimum, page)) : minimum;
    return {
      lastPage: clampPage(saved?.lastPage, 1),
      pagesRead: clampPage(saved?.pagesRead, 0),
      lastOpenedAt: Number.isSafeInteger(saved?.lastOpenedAt) ? Math.max(0, saved.lastOpenedAt) : 0
    };
  }

  function readingStatus(book, progress) {
    if (progress.pagesRead === book.pages) return "finished";
    return progress.lastOpenedAt || progress.pagesRead || progress.lastPage > 1 ? "in-progress" : "unread";
  }

  function percentRead(book, pagesRead) {
    return Math.floor(pagesRead / book.pages * 100);
  }

  function updateCard(book, pagesRead) {
    const card = cards.get(book.id);
    const percent = percentRead(book, pagesRead);
    card.bar.value = percent;
    card.percent.textContent = percent + "% read";
    card.button.dataset.complete = String(percent === 100);
  }

  function saveProgress(book, lastPage, readThrough, lastOpenedAt) {
    const records = loadJson(READING_PROGRESS_KEY, {});
    const saved = progressFor(book, records);
    const pagesRead = Math.max(saved.pagesRead, readThrough);
    if (saved.lastPage !== lastPage || saved.pagesRead !== pagesRead || saved.lastOpenedAt !== lastOpenedAt) {
      const progress = { ...records, [book.id]: { lastPage, pagesRead, lastOpenedAt } };
      const stored = saveJson(READING_PROGRESS_KEY, progress);
      if (stored && saved.pagesRead < book.pages && pagesRead === book.pages) writeMilestonesEarned();
    }
    updateCard(book, pagesRead);
  }

  function setCover(image, cover, source) {
    const useFallbackCover = () => {
      image.onerror = null;
      cover.classList.add("reading-cover-missing");
      image.src = "../assets/icons/reading.png";
    };
    if (source) {
      cover.classList.remove("reading-cover-missing");
      image.onerror = useFallbackCover;
      image.src = source;
    } else {
      useFallbackCover();
    }
  }

  function displayTitle(book) {
    return book.titleRuby?.map(([text]) => text).join("") ?? book.title;
  }

  // The title as it is written, with furigana over its kanji when the
  // catalogue gives them (as on the cover). Screen readers skip the furigana
  // and read the kanji, as in Grammar. These titles put spaces between
  // words; each word is one unbreakable span, so a line never ends between
  // a kanji and its okurigana.
  function writeTitle(element, book) {
    if (!book.titleRuby) {
      element.textContent = book.title;
      return;
    }
    const nodes = [];
    let word = null;
    const addToWord = (node) => {
      if (!word) {
        word = document.createElement("span");
        word.className = "reading-title-word";
        nodes.push(word);
      }
      word.append(node);
    };
    for (const [text, reading] of book.titleRuby) {
      if (reading) {
        const ruby = document.createElement("ruby");
        const base = document.createElement("rb");
        const furigana = document.createElement("rt");
        base.textContent = text;
        furigana.textContent = reading;
        furigana.setAttribute("aria-hidden", "true");
        ruby.append(base, furigana);
        addToWord(ruby);
        continue;
      }
      for (const piece of text.split(/(\s+)/)) {
        if (!piece) continue;
        if (/^\s+$/.test(piece)) {
          word = null;
          nodes.push(document.createTextNode(piece));
        } else {
          addToWord(document.createTextNode(piece));
        }
      }
    }
    element.replaceChildren(...nodes);
  }

  // Busy controls use aria-disabled, not disabled: a disabled button drops
  // keyboard focus to the page, and the arrow keys and Escape stop working.
  function setBlocked(button, blocked) {
    if (blocked) button.setAttribute("aria-disabled", "true");
    else button.removeAttribute("aria-disabled");
  }

  function isBlocked(button) {
    return button.getAttribute("aria-disabled") === "true";
  }

  function makeCard(book) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "reading-card";

    const cover = document.createElement("span");
    cover.className = "reading-cover";
    const image = document.createElement("img");
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    setCover(image, cover, book.cover);
    cover.append(image);

    const title = document.createElement("span");
    title.className = "reading-card-title";
    title.lang = "ja";
    writeTitle(title, book);

    const progress = document.createElement("span");
    progress.className = "reading-card-progress";
    const bar = document.createElement("progress");
    bar.max = 100;
    bar.setAttribute("aria-hidden", "true");
    const percent = document.createElement("span");
    progress.append(bar, percent);
    button.append(cover, title, progress);
    const item = document.createElement("li");
    item.append(button);
    const searchTitle = searchable(book.title);
    const searchSpellings = book.titleRuby ? [
      searchTitle.replace(/\s+/g, ""),
      searchable(displayTitle(book)).replace(/\s+/g, "")
    ] : [];
    cards.set(book.id, { item, button, bar, percent, searchTitle, searchSpellings });
    button.addEventListener("click", () => openBook(book, button));
  }

  function searchable(text) {
    return text.trim().normalize("NFKC").toLowerCase();
  }

  function renderBooks() {
    books.forEach(makeCard);
    orderBooks();
    shelfTools.hidden = !books.length;
    shelfActions.hidden = !books.length;
    refreshShelf();
  }

  function orderBooks() {
    const ordered = sort.value === "shortest" ? [...books].sort((left, right) => left.pages - right.pages) : books;
    bookList.replaceChildren(...ordered.map((book) => cards.get(book.id).item));
  }

  function setShelfFeedback(state, message = "") {
    shelfFeedback.hidden = state === "ready";
    shelfFeedback.dataset.state = state;
    resetFilters.hidden = state !== "no-results";
    shelfRetry.hidden = state !== "error";
    status.textContent = message;
  }

  function refreshShelf() {
    const records = loadJson(READING_PROGRESS_KEY, {});
    const query = searchable(search.value);
    const compactQuery = query.replace(/\s+/g, "");
    let visibleBooks = 0;
    for (const book of books) {
      const progress = progressFor(book, records);
      const bookStatus = readingStatus(book, progress);
      const card = cards.get(book.id);
      const visible = (filter === "all" || filter === bookStatus)
        && (level === "all" || level === book.level || (level === "other" && bookLevels[book.level].other))
        && (card.searchTitle.includes(query) || card.searchSpellings.some((title) => title.includes(compactQuery)));
      card.item.hidden = !visible;
      updateCard(book, progress.pagesRead);
      if (visible) visibleBooks += 1;
    }
    bookList.hidden = !visibleBooks;
    bookCount.textContent = String(visibleBooks);
    bookCountLabel.textContent = visibleBooks === books.length
      ? (visibleBooks === 1 ? "book" : "books")
      : "of " + books.length + " books";
    if (visibleBooks) setShelfFeedback("ready");
    else if (books.length) setShelfFeedback("no-results", "No books match these filters.");
    else setShelfFeedback("empty", "No books are installed.");
  }

  function loadBooks() {
    if (!catalogueLoaded && !loading) {
      loading = Promise.resolve()
        .then(() => window.desktop?.listReadingBooks?.() ?? [])
        .then((entries) => {
          books = [...entries].sort((left, right) => bookLevels[left.level].order - bookLevels[right.level].order);
          catalogueLoaded = true;
        })
        .finally(() => { loading = null; });
    }
    return loading;
  }

  function progressSummary() {
    const records = loadJson(READING_PROGRESS_KEY, {}) ?? {};
    const finishedByLevel = Object.fromEntries(Object.keys(bookLevels).map((level) => [level, 0]));
    const counts = { finished: 0, inProgress: 0, finishedByLevel };
    if (Object.keys(records).length === 0) return counts;
    if (!catalogueLoaded || typeof window.desktop?.listReadingBooks !== "function") return null;
    for (const book of books) {
      const status = readingStatus(book, progressFor(book, records));
      if (status === "finished") {
        counts.finished += 1;
        finishedByLevel[book.level] += 1;
      } else if (status === "in-progress") {
        counts.inProgress += 1;
      }
    }
    return counts;
  }

  async function prepareProgress() {
    if (progressSummary() || typeof window.desktop?.listReadingBooks !== "function") return;
    try {
      await loadBooks();
    } catch {
      // Profile can still open when the bookshelf is unavailable.
    }
  }

  async function activate() {
    if (current) returnToShelf();
    if (!shelfRendered) {
      setShelfFeedback("loading", "Loading your bookshelf…");
      try {
        await loadBooks();
        if (!shelfRendered) {
          renderBooks();
          shelfRendered = true;
        }
      } catch {
        setShelfFeedback("error", "Couldn’t load the bookshelf.");
      }
    }
    requestAnimationFrame(updateReadingScrollbar);
  }

  function setPageControls() {
    previous.setAttribute("aria-disabled", String(current.loading || current.page <= 1));
    next.setAttribute("aria-disabled", String(current.loading || !current.page));
    const lastPage = current.page === current.book.pages;
    next.textContent = lastPage ? "Finish" : "Next";
    if (lastPage) next.removeAttribute("aria-keyshortcuts");
    else next.setAttribute("aria-keyshortcuts", "ArrowRight");
    const narrationPages = current.book.narrationPages ?? 0;
    const noNarration = current.page < 1 || current.page > narrationPages;
    // A page without narration hides the button; keep focus in the book.
    if (noNarration && document.activeElement === narrationButton) pageStage.focus({ preventScroll: true });
    narrationButton.hidden = noNarration;
    setBlocked(narrationButton, current.loading);
  }

  function setNarrationPlaying(playing, credit = "") {
    const label = playing ? "Stop narration" : "Play narration";
    narrationButton.classList.toggle("is-playing", playing);
    narrationButton.setAttribute("aria-label", label);
    narrationButton.title = credit ? `${label} (${credit})` : label;
  }

  function stopNarration() {
    narrationRequest += 1;
    if (narrationAudio.hasAttribute("src")) {
      narrationAudio.pause();
      narrationAudio.removeAttribute("src");
      narrationAudio.load();
    }
    setNarrationPlaying(false);
    setBlocked(narrationButton, Boolean(current?.loading));
    narrationStatus.textContent = "";
    narrationStatus.hidden = true;
  }

  async function playNarration() {
    if (!current || narrationButton.hidden || isBlocked(narrationButton)) return;
    if (!narrationAudio.paused) {
      stopNarration();
      return;
    }
    const request = ++narrationRequest;
    setBlocked(narrationButton, true);
    narrationStatus.hidden = true;
    try {
      const clip = await window.desktop?.loadReadingAudio?.(current.book.id, current.page, window.JapaneseVoice.voice());
      if (request !== narrationRequest) return;
      if (!clip?.source) throw new Error("Missing narration.");
      narrationAudio.src = clip.source;
      await narrationAudio.play();
      if (request === narrationRequest) setNarrationPlaying(true, clip.credit);
    } catch {
      if (request === narrationRequest) {
        stopNarration();
        narrationStatus.textContent = "Couldn’t play the narration. Try again.";
        narrationStatus.hidden = false;
      }
    } finally {
      if (request === narrationRequest) setBlocked(narrationButton, false);
    }
  }

  function setPageFit(value) {
    const fit = value === "width" ? "width" : "page";
    bookView.dataset.fit = fit;
    fitButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.fit === fit)));
    pageStage.scrollTop = 0;
    requestAnimationFrame(updateReadingPageScrollbar);
  }

  function setPageFeedback(state, message = "") {
    pageFeedback.hidden = state === "ready";
    pageFeedback.dataset.state = state;
    pageRetry.hidden = state !== "error";
    pageStatus.textContent = message;
  }

  async function showPage(page, readThrough) {
    const reading = current;
    reading.loading = true;
    stopNarration();
    reading.requested = { page, readThrough };
    pageStage.setAttribute("aria-busy", "true");
    setPageFeedback("loading", "Loading page…");
    setPageControls();
    let source;
    try {
      source = await window.desktop?.loadReadingPage?.(reading.book.id, page);
      if (reading !== current) return;
      if (source) {
        const decoded = new Image();
        decoded.src = source;
        await decoded.decode();
      }
    } catch {
      source = null;
    }
    if (reading !== current) return;
    if (source) {
      reading.page = page;
      reading.requested = null;
      setPageFeedback("ready");
      pageImage.src = source;
      pageImage.alt = reading.book.title + " — page " + page;
      pageImage.hidden = false;
      pageCount.textContent = "Page " + page + " of " + reading.book.pages;
      pageStage.scrollTop = 0;
      saveProgress(reading.book, page, readThrough, reading.openedAt);
      requestAnimationFrame(updateReadingPageScrollbar);
    } else {
      setPageFeedback("error", "Couldn’t open page " + page + ".");
    }
    reading.loading = false;
    pageStage.setAttribute("aria-busy", "false");
    setPageControls();
  }

  function openBook(book, opener) {
    const saved = progressFor(book);
    current = { book, opener, page: 0, loading: false, openedAt: Date.now(), shelfTop: shelfScroll.scrollTop };
    writeTitle(bookTitle, book);
    if (book.narrationPages) void window.desktop?.voicePrepare?.().catch(() => {});
    saveEpub.hidden = !book.epub;
    setBlocked(saveEpub, false);
    exportStatus.hidden = true;
    exportStatus.textContent = "";
    pageImage.hidden = true;
    pageImage.removeAttribute("src");
    pageCount.textContent = "";
    shelf.hidden = true;
    bookView.hidden = false;
    setPageFit(loadJson(READING_FIT_KEY, "page"));
    bookTitle.focus();
    void showPage(saved.pagesRead === book.pages ? 1 : saved.lastPage, saved.pagesRead);
  }

  function returnToShelf() {
    if (!current) return;
    stopNarration();
    const { book, opener, shelfTop } = current;
    current = null;
    bookView.hidden = true;
    shelf.hidden = false;
    refreshShelf();
    shelfScroll.scrollTop = shelfTop;
    const openerVisible = !cards.get(book.id).item.hidden;
    const focus = openerVisible ? opener : shelfScroll;
    focus.focus({ preventScroll: true });
    if (openerVisible) opener.scrollIntoView({ block: "nearest" });
    requestAnimationFrame(updateReadingScrollbar);
  }

  function refreshResults() {
    refreshShelf();
    shelfScroll.scrollTop = 0;
    requestAnimationFrame(updateReadingScrollbar);
  }

  function setPressedOption(options, key, value) {
    options.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset[key] === value)));
  }

  function bindShelfOptions(id, key, onSelect) {
    const buttons = [...document.querySelectorAll("#" + id + " button")];
    buttons.forEach((button) => button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      setPressedOption(buttons, key, button.dataset[key]);
      onSelect(button.dataset[key]);
      refreshResults();
    }));
  }

  bindShelfOptions("readingFilters", "filter", (value) => { filter = value; });
  bindShelfOptions("readingLevels", "level", (value) => { level = value; });
  bindShelfOptions("readingLayouts", "layout", (value) => { bookList.dataset.layout = value; });
  search.addEventListener("input", refreshResults);
  resetFilters.addEventListener("click", () => {
    filter = "all";
    level = "all";
    search.value = "";
    setPressedOption(document.querySelectorAll("#readingFilters button"), "filter", filter);
    setPressedOption(document.querySelectorAll("#readingLevels button"), "level", level);
    refreshResults();
    search.focus({ preventScroll: true });
  });
  shelfRetry.addEventListener("click", () => {
    shelfScroll.focus({ preventScroll: true });
    void activate();
  });
  sort.addEventListener("change", () => {
    orderBooks();
    requestAnimationFrame(updateReadingScrollbar);
  });
  fitButtons.forEach((button) => button.addEventListener("click", () => {
    const fit = button.dataset.fit;
    if (bookView.dataset.fit === fit) return;
    setPageFit(fit);
    saveJson(READING_FIT_KEY, fit);
  }));
  document.querySelector("#readingSource").addEventListener("click", () => {
    void window.desktop?.openExternal?.("https://tadoku.org/japanese/en/free-books-en/note-en/");
  });
  function previousPage() {
    if (!current || current.loading || current.page <= 1) return;
    void showPage(current.page - 1, 0);
  }

  function nextPage() {
    if (!current || current.loading || !current.page) return;
    const { book, page, openedAt } = current;
    if (page === book.pages) {
      saveProgress(book, page, page, openedAt);
      returnToShelf();
    } else {
      void showPage(page + 1, page);
    }
  }

  back.addEventListener("click", returnToShelf);
  narrationButton.addEventListener("click", playNarration);
  narrationAudio.addEventListener("ended", stopNarration);
  saveEpub.addEventListener("click", async () => {
    const reading = current;
    if (!reading?.book.epub || isBlocked(saveEpub)) return;
    setBlocked(saveEpub, true);
    exportStatus.hidden = true;
    let result;
    try {
      result = await window.desktop?.saveReadingEpub?.(reading.book.id);
    } catch {
      result = null;
    }
    if (reading !== current) return;
    setBlocked(saveEpub, false);
    if (result?.canceled) return;
    exportStatus.textContent = result?.ok ? "EPUB saved." : result?.error ?? "Couldn’t save the EPUB.";
    exportStatus.hidden = false;
  });
  previous.addEventListener("click", previousPage);
  next.addEventListener("click", nextPage);
  pageRetry.addEventListener("click", () => {
    if (!current?.requested || current.loading) return;
    pageStage.focus({ preventScroll: true });
    const { page, readThrough } = current.requested;
    void showPage(page, readThrough);
  });
  bookView.addEventListener("keydown", (event) => {
    if (!current || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
    if (event.key === "ArrowLeft") previousPage();
    else if (event.key === "ArrowRight" && current.page < current.book.pages) nextPage();
    else if (event.key === "Escape") returnToShelf();
    else return;
    event.preventDefault();
  });

  return { activate, deactivate: stopNarration, prepareProgress, progressSummary };
})();
