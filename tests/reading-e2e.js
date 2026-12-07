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

    // Progress saved for a book that has left the shelf (an old Tadoku id)
    // is ignored quietly.
    localStorage.setItem(READING_PROGRESS_KEY, JSON.stringify({ 6447: { lastPage: 18, pagesRead: 18, lastOpenedAt: 1 } }));
    const result = {};
    await showView("reading");
    await waitFor(() => document.querySelectorAll(".reading-card").length === 3, "The bookshelf did not load");
    // Only levels with books have a tab, and the shelf names no other source.
    result.levelTabs = [...document.querySelectorAll("#readingLevels button")].filter((button) => !button.hidden).map((button) => button.dataset.level);
    result.sourceLine = document.querySelector(".reading-source").textContent.trim();
    result.sourceButton = Boolean(document.querySelector("#readingSource"));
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

    // Every sound the page starts, by file (the page-turn sound is
    // assets/sounds/page-turn.ogg; narration is a data: URL).
    const sounds = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function playAndNote() {
      sounds.push(this.src.startsWith("data:") ? "narration" : this.src.split("/").pop());
      return play.call(this);
    };
    const turns = () => sounds.filter((sound) => sound === "page-turn.ogg").length;

    // Open the book with furigana.
    card(2).click();
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 1 of 3", "The book did not open");
    const heading = document.querySelector("#readingBookTitle");
    result.headingRuby = heading.querySelectorAll("ruby rt[aria-hidden='true']").length;
    result.headingFocused = document.activeElement === heading;
    result.headingOutline = getComputedStyle(heading).outlineStyle;

    // Narration: the page's clip loads as the page shows. While it loads the
    // button is busy but keeps focus, and a click plays it once it's ready.
    const narration = document.querySelector("#readingPlayNarration");
    const audio = document.querySelector("#readingNarrationAudio");
    const player = document.querySelector("#readingPlayer");
    const progress = document.querySelector("#readingProgress");
    const clipTime = document.querySelector("#readingTime");
    result.playerShown = !player.hidden && !player.classList.contains("is-idle");
    result.playerUnderPage = player.nextElementSibling === document.querySelector(".reading-book-footer")
      && !document.querySelector(".reading-header-actions #readingPlayNarration");
    narration.focus();
    narration.click();
    result.narrationBusy = narration.getAttribute("aria-disabled");
    result.narrationNeverDisabled = !narration.disabled;
    await frame();
    result.focusWhileBusy = document.activeElement === narration;
    narration.click();
    result.secondClickWaits = narration.getAttribute("aria-label") === "Play narration"
      && narration.getAttribute("aria-disabled") === "true" && audio.paused;
    releaseAudio();
    await waitFor(() => narration.getAttribute("aria-label") === "Pause narration", "The narration did not start")
      .catch((error) => {
        const status = document.querySelector("#readingNarrationStatus");
        throw new Error(error.message + " (status: " + (status && !status.hidden ? status.textContent : "none")
          + ", busy: " + narration.getAttribute("aria-disabled") + ")");
      });
    await frame();
    result.focusWhilePlaying = document.activeElement === narration;
    result.narrationFree = !narration.hasAttribute("aria-disabled");
    result.narrationTitle = narration.title;
    result.timeTotal = clipTime.textContent.split(" / ")[1];
    result.sliderMax = progress.getAttribute("aria-valuemax");
    await waitFor(() => audio.currentTime > 0.2, "The clip did not move");

    // Pause keeps the place; play carries on from it.
    narration.click();
    await frame();
    result.paused = narration.getAttribute("aria-label") === "Play narration" && audio.paused;
    const pausedAt = audio.currentTime;
    await wait(250);
    result.heldPlace = audio.currentTime === pausedAt && pausedAt > 0.2;
    narration.click();
    await waitFor(() => !audio.paused, "Play did not carry on");
    result.carriedOn = audio.currentTime >= pausedAt;
    narration.click();
    await waitFor(() => audio.paused, "The clip did not pause");

    // The progress bar: keys move the clip, never the page.
    // Seeks queue (one at a time), so each step waits for the clip to settle.
    const settled = async () => {
      for (let tries = 0; tries < 80; tries += 1) {
        await wait(25);
        if (!audio.seeking) {
          await wait(25);
          if (!audio.seeking) return;
        }
      }
      throw new Error("The clip kept seeking");
    };
    const key = async (target, name) => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
      await settled();
    };
    progress.focus();
    await key(progress, "End");
    result.endKey = Math.round(audio.currentTime * 10) / 10;
    await key(progress, "Home");
    result.homeKey = audio.currentTime;
    await key(progress, "ArrowRight");
    result.arrowRight = Math.round(audio.currentTime * 10) / 10;
    await key(progress, "ArrowLeft");
    result.arrowLeft = audio.currentTime;
    result.arrowsKeptPage = document.querySelector("#readingPageCount").textContent;
    result.sliderText = progress.getAttribute("aria-valuetext");
    // A click jumps; a drag follows the pointer.
    const box = progress.getBoundingClientRect();
    const pointer = async (type, fraction) => {
      progress.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, pointerId: 7, button: 0, buttons: type === "pointerup" ? 0 : 1,
        clientX: box.left + box.width * fraction, clientY: box.top + box.height / 2
      }));
      await settled();
    };
    await pointer("pointerdown", 0.5);
    result.clickJump = Math.round(audio.currentTime * 10) / 10;
    result.dragging = progress.classList.contains("is-dragging");
    await pointer("pointermove", 0.8);
    result.dragTo = Math.round(audio.currentTime * 10) / 10;
    await pointer("pointerup", 0.8);
    result.dragEnded = !progress.classList.contains("is-dragging");
    result.barFill = progress.style.getPropertyValue("--played");
    result.handleNotDraggable = !progress.querySelector("[draggable='true']");
    narration.focus();
    result.turnsBefore = turns();

    // Arrow keys turn the page from the button; on page 3, which has no
    // narration, the button hides and focus moves to the page.
    const arrow = (key) => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    arrow("ArrowRight");
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 2 of 3", "ArrowRight did not turn the page");
    await frame();
    result.focusAfterPageTwo = document.activeElement === narration;
    result.turnSounds = turns();
    result.clipStoppedOnTurn = audio.paused && audio.currentTime === 0;
    await waitFor(() => narration.getAttribute("aria-disabled") !== "true", "Page 2's clip did not load");
    result.pageTwoReady = clipTime.textContent;
    // A clip listened to the end plays the page-turn sound, to say it's time
    // to turn; the page doesn't turn. A jump to the end while paused is quiet.
    const cueBefore = turns();
    progress.focus();
    await key(progress, "End");
    await wait(150);
    result.jumpToEndQuiet = turns() === cueBefore;
    await pointer("pointerdown", 0.8);
    await pointer("pointerup", 0.8);
    narration.click();
    await waitFor(() => audio.ended, "The clip did not play to the end");
    await frame();
    result.endCue = turns() - cueBefore;
    result.endCueKeptPage = document.querySelector("#readingPageCount").textContent;
    result.endCueButton = narration.getAttribute("aria-label");
    await key(progress, "Home");
    // The Settings switch turns the end-of-clip sound off (and on again);
    // turning the page stays quiet either way.
    const turnSwitch = document.querySelector("#pageTurnSound");
    result.switchOnByDefault = turnSwitch.checked;
    turnSwitch.click();
    result.switchSaved = JSON.parse(localStorage.getItem(SETTINGS_KEY)).pageTurnSound;
    const quietBefore = turns();
    await pointer("pointerdown", 0.8);
    await pointer("pointerup", 0.8);
    narration.click();
    await waitFor(() => audio.ended, "The clip did not play to the end with the switch off");
    await frame();
    result.quietEnd = turns() === quietBefore;
    await key(progress, "Home");
    turnSwitch.click();
    narration.focus();
    arrow("ArrowLeft");
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 1 of 3", "ArrowLeft did not turn back");
    await frame();
    narration.focus();
    arrow("ArrowRight");
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 2 of 3", "ArrowRight did not turn again");
    await frame();
    result.quietTurns = turns() === quietBefore;
    result.switchBackOn = turnSwitch.checked;
    arrow("ArrowRight");
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 3 of 3", "ArrowRight did not reach page 3");
    await frame();
    result.narrationHiddenOnPageThree = narration.hidden;
    result.playerIdleOnPageThree = player.classList.contains("is-idle") && !player.hidden && getComputedStyle(player).visibility === "hidden";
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
    result.noPlayerWithoutNarration = document.querySelector("#readingPlayer").hidden;
    result.levelLabels = [...document.querySelectorAll("#readingLevels button")].map((button) => button.textContent);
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
  assert.equal(observed.playerShown, true, "a narrated page shows the player");
  assert.equal(observed.playerUnderPage, true, "the player sits above Previous / Next, not in the header");
  assert.equal(observed.narrationBusy, "true", "the narration button is busy while its clip loads");
  assert.equal(observed.narrationNeverDisabled, true, "the narration button is never disabled");
  assert.equal(observed.focusWhileBusy, true, "focus stays on the narration button while it loads");
  assert.equal(observed.secondClickWaits, true, "a click while loading waits for the clip");
  assert.equal(observed.focusWhilePlaying, true, "focus stays on the narration button while it plays");
  assert.equal(observed.narrationFree, true);
  assert.equal(observed.narrationTitle, "Pause narration (VOICEVOX:四国めたん)", "the button names the voice");
  assert.equal(observed.timeTotal, "0:03", "the time shows the clip's length");
  assert.equal(observed.sliderMax, "3");
  assert.equal(observed.paused, true, "a click while playing pauses");
  assert.equal(observed.heldPlace, true, "pause keeps the place");
  assert.equal(observed.carriedOn, true, "play carries on from it");
  assert.equal(observed.endKey, 3, "End goes to the end");
  assert.equal(observed.homeKey, 0, "Home goes to the start");
  assert.equal(observed.arrowRight, 3, "→ moves 5 s on (to the end of a 3 s clip)");
  assert.equal(observed.arrowLeft, 0, "← moves 5 s back");
  assert.equal(observed.arrowsKeptPage, "Page 1 of 3", "arrows on the bar don't turn the page");
  assert.equal(observed.sliderText, "0:00 of 0:03");
  assert.equal(observed.clickJump, 1.5, "a click jumps to that point");
  assert.equal(observed.dragging, true);
  assert.equal(observed.dragTo, 2.4, "a drag follows the pointer");
  assert.equal(observed.dragEnded, true);
  assert.equal(observed.barFill, "80%");
  assert.equal(observed.handleNotDraggable, true, "nothing in the player is HTML-draggable");
  assert.equal(observed.turnSounds, observed.turnsBefore, "turning the page is quiet: the sound is only the end-of-clip hint");
  assert.equal(observed.clipStoppedOnTurn, true, "turning the page stops the clip");
  assert.equal(observed.pageTwoReady, "0:00 / 0:03", "the next page's clip is ready");
  assert.equal(observed.turnsBefore, 0, "jumping or dragging to the end of page 1's clip plays no page-turn sound");
  assert.equal(observed.jumpToEndQuiet, true, "End while paused plays no page-turn sound");
  assert.equal(observed.endCue, 1, "a clip played to the end plays the page-turn sound once");
  assert.equal(observed.endCueKeptPage, "Page 2 of 3", "the page doesn't turn by itself");
  assert.equal(observed.endCueButton, "Play narration");
  assert.equal(observed.switchOnByDefault, true, "the page-turn sound is on by default");
  assert.equal(observed.switchSaved, false, "the switch is saved");
  assert.equal(observed.quietEnd, true, "switched off, a clip played to the end is quiet");
  assert.equal(observed.quietTurns, true, "Previous and Next never play the page-turn sound");
  assert.equal(observed.switchBackOn, true, "the switch turns back on");
  assert.equal(observed.playerIdleOnPageThree, true, "a page without a clip keeps the player's room, unseen");
  assert.equal(observed.noPlayerWithoutNarration, true, "a book with no narration has no player");
  assert.deepEqual(observed.levelLabels, ["All levels", "Starter", "Level 1", "Level 2", "Other readers"]);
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
  assert.equal(observed.summary.finished, 1, "a removed book's saved progress doesn't count");
  assert.equal(observed.summary.finishedByLevel.S, 1);
  assert.deepEqual(observed.summary.shelf, { total: 3, byLevel: { S: 2, 0: 1, 1: 0, beginner: 0, ungraded: 0 } }, "the summary says what the shelf holds");
  assert.deepEqual(observed.levelTabs, ["all", "S", "0"], "a level with no books has no tab");
  assert.equal(observed.sourceLine, "Books from Skoura Books, Storybooks Japan and Aozora Bunko");
  assert.equal(observed.sourceButton, false, "the shelf has no tadoku.org link");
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
