"use strict";

// Reading (QA pass): the bookshelf and the reader with a stand-in bookshelf,
// so no downloaded books are needed. Titles with furigana, keyboard focus that
// never drops to the page while narration or Save EPUB is busy or the
// narration button hides, the focus rings, finishing a book, and a page that
// cannot be opened. The window has no desktop bridge: the test gives it one
// with only Reading's calls.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "reading");

async function run() {
  const win = new BrowserWindow({
    show: false, width: 1280, height: 860,
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  const errors = [];
  win.webContents.on("console-message", (event) => {
    if (event.level === "error") {
      errors.push(event.message);
      console.error("renderer:", event.message);
    }
  });
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  const evaluate = async (source) => {
    const result = await win.webContents.executeJavaScript(`Promise.resolve().then(() => ${source})
      .then((value) => ({ value }), (error) => ({ error: String(error?.message || error) }))`);
    if (result.error) throw new Error(result.error);
    return result.value;
  };

  const observed = await evaluate(`(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    const waitFor = async (check, message) => {
      for (let tries = 0; tries < 100; tries += 1) {
        if (check()) return;
        await wait(50);
      }
      throw new Error(message);
    };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());

    // A 1×1 picture for every cover and page, and a 3-second silent WAV: long
    // enough that a busy machine can't play it out between two checks (the
    // button goes back to "Play narration" when the clip ends).
    const picture = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
    const silence = (() => {
      const samples = 24000;
      const bytes = new Uint8Array(44 + samples * 2);
      const view = new DataView(bytes.buffer);
      const text = (offset, value) => [...value].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
      text(0, "RIFF"); view.setUint32(4, 36 + samples * 2, true); text(8, "WAVE");
      text(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
      view.setUint32(24, 8000, true); view.setUint32(28, 16000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
      text(36, "data"); view.setUint32(40, samples * 2, true);
      return "data:audio/wav;base64," + btoa(String.fromCharCode(...bytes));
    })();
    const books = [
      { id: 1, title: "あか", level: "S", pages: 2 },
      { id: 2, title: "えきは どこですか", level: "S", pages: 3, epub: true, narrationPages: 2,
        narrationCredits: { female: "VOICEVOX:四国めたん" }, titleRuby: [["駅", "えき"], ["は どこですか"]] },
      { id: 3, title: "たまご", level: "0", pages: 2 }
    ];
    const calls = { epub: 0 };
    let releaseAudio;
    const audioGate = new Promise((resolve) => { releaseAudio = resolve; });
    window.desktop = {
      listReadingBooks: async () => books.map((book) => ({ ...book, cover: picture })),
      // Book 3 has lost its second page.
      loadReadingPage: async (id, page) => (id === 3 && page === 2 ? null : picture),
      // The clip arrives only when the test lets it (releaseAudio), so the
      // "still loading" checks never race a slow frame.
      loadReadingAudio: async () => { await audioGate; return { source: silence, credit: "VOICEVOX:四国めたん" }; },
      saveReadingEpub: async () => { calls.epub += 1; await wait(300); return { canceled: true }; },
      voicePrepare: async () => true
    };

    const result = {};
    await showView("reading");
    await waitFor(() => document.querySelectorAll(".reading-card").length === 3, "The bookshelf did not load");
    const card = (id) => [...document.querySelectorAll(".reading-card")][books.findIndex((book) => book.id === id)];
    const search = document.querySelector("#readingBookSearch");
    const shown = () => [...document.querySelectorAll("#readingBooks li")].filter((item) => !item.hidden).length;

    // A title with furigana: ruby on the card, the readings hidden from
    // screen readers, and found by its kanji or its kana.
    const rubyTitle = card(2).querySelector(".reading-card-title");
    result.cardRuby = [...rubyTitle.querySelectorAll("ruby")].map((ruby) => ruby.querySelector("rb").textContent + "|" + ruby.querySelector("rt").textContent);
    result.cardRubyHidden = [...rubyTitle.querySelectorAll("rt")].every((rt) => rt.getAttribute("aria-hidden") === "true");
    result.titleWords = [...rubyTitle.querySelectorAll(".reading-title-word")].map((word) => {
      const shown = word.cloneNode(true);
      shown.querySelectorAll("rt").forEach((rt) => rt.remove());
      return shown.textContent + (getComputedStyle(word).whiteSpace === "nowrap" ? "" : " (wraps)");
    });
    result.plainTitle = card(1).querySelector(".reading-card-title").innerHTML;
    for (const query of ["駅は", "えきは", "駅はどこ"]) {
      search.value = query;
      search.dispatchEvent(new Event("input"));
      result["search " + query] = shown();
    }
    search.value = "";
    search.dispatchEvent(new Event("input"));

    // A focused book's ring is drawn outside the card, clear of its text.
    const cardFocusRule = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules])
      .filter((rule) => rule.selectorText === ".reading-card:focus-visible").pop();
    result.cardRingOffset = parseFloat(cardFocusRule?.style.outlineOffset);

    // Open the book with furigana.
    card(2).click();
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 1 of 3", "The book did not open");
    const heading = document.querySelector("#readingBookTitle");
    result.headingRuby = heading.querySelectorAll("ruby rt[aria-hidden='true']").length;
    result.headingFocused = document.activeElement === heading;
    result.headingOutline = getComputedStyle(heading).outlineStyle;

    // Narration: while the clip loads the button is busy but keeps focus.
    const narration = document.querySelector("#readingPlayNarration");
    narration.focus();
    narration.click();
    result.narrationBusy = narration.getAttribute("aria-disabled");
    result.narrationNeverDisabled = !narration.disabled;
    await frame();
    result.focusWhileBusy = document.activeElement === narration;
    narration.click();
    result.secondClickIgnored = narration.getAttribute("aria-label") === "Play narration"
      && narration.getAttribute("aria-disabled") === "true";
    releaseAudio();
    await waitFor(() => narration.getAttribute("aria-label") === "Stop narration", "The narration did not start")
      .catch((error) => {
        const status = document.querySelector("#readingNarrationStatus");
        throw new Error(error.message + " (status: " + (status && !status.hidden ? status.textContent : "none")
          + ", busy: " + narration.getAttribute("aria-disabled") + ")");
      });
    await frame();
    result.focusWhilePlaying = document.activeElement === narration;
    result.narrationFree = !narration.hasAttribute("aria-disabled");
    narration.click();
    result.stopped = narration.getAttribute("aria-label") === "Play narration" && document.querySelector("#readingNarrationAudio").paused;

    // Arrow keys turn the page from the button; on page 3, which has no
    // narration, the button hides and focus moves to the page.
    const arrow = (key) => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    arrow("ArrowRight");
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 2 of 3", "ArrowRight did not turn the page");
    await frame();
    result.focusAfterPageTwo = document.activeElement === narration;
    arrow("ArrowRight");
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 3 of 3", "ArrowRight did not reach page 3");
    await frame();
    result.narrationHiddenOnPageThree = narration.hidden;
    result.focusAfterHide = document.activeElement?.id;
    arrow("ArrowLeft");
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 2 of 3", "ArrowLeft did not work after the button hid");
    arrow("ArrowRight");
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 3 of 3", "ArrowRight did not return to page 3");

    // Save EPUB: busy while the save runs, without losing focus.
    const saveEpub = document.querySelector("#readingSaveEpub");
    saveEpub.focus();
    saveEpub.click();
    saveEpub.click();
    result.epubBusy = saveEpub.getAttribute("aria-disabled");
    result.epubNeverDisabled = !saveEpub.disabled;
    await frame();
    result.focusWhileSaving = document.activeElement === saveEpub;
    await waitFor(() => !saveEpub.hasAttribute("aria-disabled"), "Save EPUB stayed busy");
    result.epubCalls = calls.epub;

    // Finish: back on the shelf, the book is read.
    const next = document.querySelector("#readingNext");
    result.finishLabel = next.textContent;
    next.click();
    await waitFor(() => document.querySelector("#readingBook").hidden, "Finish did not return to the bookshelf");
    result.finishFocus = document.activeElement === card(2);
    result.finishedCard = card(2).querySelector(".reading-card-progress").textContent;
    result.saved = JSON.parse(localStorage.getItem(READING_PROGRESS_KEY))[2];
    result.summary = readingShelf.progressSummary();

    // A page that cannot be opened says so and offers Try again; Escape
    // still leaves the book.
    card(3).click();
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 1 of 2", "Book 3 did not open");
    next.click();
    await waitFor(() => document.querySelector("#readingPageStatus").textContent, "The missing page gave no message");
    result.missingPage = document.querySelector("#readingPageStatus").textContent;
    result.retryShown = !document.querySelector("#readingPageRetry").hidden;
    result.stillOnPageOne = document.querySelector("#readingPageCount").textContent;
    document.querySelector("#readingBook").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    result.escapeLeft = document.querySelector("#readingBook").hidden && document.activeElement === card(3);
    return result;
  })()`);

  assert.deepEqual(observed.cardRuby, ["駅|えき"], "the card's title shows furigana over its kanji");
  assert.equal(observed.cardRubyHidden, true, "screen readers skip the furigana");
  assert.deepEqual(observed.titleWords, ["駅は", "どこですか"], "a title with furigana wraps only between its words");
  assert.equal(observed.plainTitle, "あか", "a title without furigana is plain text");
  assert.equal(observed["search 駅は"], 1, "a title is found by its kanji");
  assert.equal(observed["search えきは"], 1, "a title is found by its kana");
  assert.equal(observed["search 駅はどこ"], 1, "spaces don't matter when searching");
  assert.ok(observed.cardRingOffset >= 0, "a focused card's ring is drawn outside the card");
  assert.equal(observed.headingRuby, 1, "the book's title shows its furigana");
  assert.equal(observed.headingFocused, true, "opening a book moves focus to its title");
  assert.equal(observed.headingOutline, "none", "the focused title shows no focus ring");
  assert.equal(observed.narrationBusy, "true", "the narration button is busy while its clip loads");
  assert.equal(observed.narrationNeverDisabled, true, "the narration button is never disabled");
  assert.equal(observed.focusWhileBusy, true, "focus stays on the narration button while it loads");
  assert.equal(observed.secondClickIgnored, true, "a second click while loading does nothing");
  assert.equal(observed.focusWhilePlaying, true, "focus stays on the narration button while it plays");
  assert.equal(observed.narrationFree, true);
  assert.equal(observed.stopped, true, "a click while playing stops the narration");
  assert.equal(observed.focusAfterPageTwo, true, "turning the page keeps focus on the narration button");
  assert.equal(observed.narrationHiddenOnPageThree, true, "a page without narration hides the button");
  assert.equal(observed.focusAfterHide, "readingPageStage", "focus moves to the page when the button hides");
  assert.equal(observed.epubBusy, "true", "Save EPUB is busy while the save runs");
  assert.equal(observed.epubNeverDisabled, true, "Save EPUB is never disabled");
  assert.equal(observed.focusWhileSaving, true, "focus stays on Save EPUB while it saves");
  assert.equal(observed.epubCalls, 1, "a second click while saving does nothing");
  assert.equal(observed.finishLabel, "Finish");
  assert.equal(observed.finishFocus, true, "after Finish, focus returns to the book on the shelf");
  assert.match(observed.finishedCard, /100% read/);
  assert.equal(observed.saved.pagesRead, 3);
  assert.equal(observed.saved.lastPage, 3);
  assert.equal(observed.summary.finished, 1);
  assert.equal(observed.summary.finishedByLevel.S, 1);
  assert.equal(observed.missingPage, "Couldn’t open page 2.");
  assert.equal(observed.retryShown, true);
  assert.equal(observed.stillOnPageOne, "Page 1 of 2", "a page that fails leaves the last good page in place");
  assert.equal(observed.escapeLeft, true, "Escape returns to the bookshelf and its book");
  assert.deepEqual(errors, [], "no renderer errors");
  console.log("Reading e2e passed.");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 60000).unref();
