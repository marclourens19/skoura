"use strict";

// Reading progress from Skoura 0.2.2 after the ten first Skoura Books were
// remade with a title page in front. 0.2.2 saved each book
// as { lastPage, pagesRead, lastOpenedAt } under skoura-reading-progress-v1
// (its saveProgress in src/renderer/reading-controller.js, public commit
// 2834a0d). A remade book's catalogue entry says titlePage: true; a place
// saved in its old pages opens one page on, and a finished book stays
// finished. A book still in the old format (no titlePage) is left alone.

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "reading-remade");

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
  const page = path.resolve(__dirname, "../src/index.html");
  await win.loadFile(page);
  const evaluate = async (source) => {
    const result = await win.webContents.executeJavaScript(`Promise.resolve().then(() => ${source})
      .then((value) => ({ value }), (error) => ({ error: String(error?.message || error) }))`);
    if (result.error) throw new Error(result.error);
    return result.value;
  };

  // The shelf: three remade books (10 pages: title + 8 + おわり), one still
  // in the old 9-page format, and one new book.
  const shelf = `
    window.wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    window.waitFor = async (check, message) => {
      for (let tries = 0; tries < 100; tries += 1) {
        if (check()) return;
        await wait(50);
      }
      throw new Error(message);
    };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    const picture = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
    window.shelfBooks = [
      { id: 300001, title: "コンビニで あさごはん", level: "S", pages: 10, titlePage: true },
      { id: 300002, title: "ともだちと ゲーム", level: "S", pages: 10, titlePage: true },
      { id: 300003, title: "えきは どこですか？", level: "S", pages: 10, titlePage: true },
      { id: 300004, title: "としょかんで ほんを かります", level: "S", pages: 9 },
      { id: 300011, title: "はじめまして", level: "S", pages: 10, titlePage: true }
    ];
    window.desktop = {
      listReadingBooks: async () => shelfBooks.map((book) => ({ ...book, cover: picture })),
      loadReadingPage: async () => picture
    };
    window.cardFor = (id) => [...document.querySelectorAll(".reading-card")].find((card) => card.querySelector(".reading-card-title").textContent.replace(/\\s+/g, "") === shelfBooks.find((book) => book.id === id).title.replace(/\\s+/g, ""));
    window.percentOf = (id) => cardFor(id).textContent;
    window.openAndRead = async (id) => {
      cardFor(id).click();
      await waitFor(() => /^Page \\d+ of \\d+$/.test(document.querySelector("#readingPageCount").textContent), "The book did not open");
      return document.querySelector("#readingPageCount").textContent;
    };
    window.backToShelf = async () => {
      document.querySelector("#readingBack").click();
      await waitFor(() => document.querySelector("#readingBook").hidden, "The shelf did not come back");
    };
  `;

  // Progress exactly as 0.2.2 saved it.
  const saved022 = {
    300001: { lastPage: 3, pagesRead: 3, lastOpenedAt: 1764900000000 },
    300002: { lastPage: 9, pagesRead: 9, lastOpenedAt: 1764900000001 },
    300003: { lastPage: 1, pagesRead: 1, lastOpenedAt: 1764900000002 },
    300004: { lastPage: 3, pagesRead: 3, lastOpenedAt: 1764900000003 }
  };
  await evaluate(`(() => { localStorage.setItem(READING_PROGRESS_KEY, ${JSON.stringify(JSON.stringify(saved022))}); })()`);
  await win.loadFile(page);

  const first = await evaluate(`(async () => {
    ${shelf}
    const result = {};
    await showView("reading");
    await waitFor(() => document.querySelectorAll(".reading-card").length === shelfBooks.length, "The bookshelf did not load");
    result.cards = Object.fromEntries(shelfBooks.map((book) => [book.id, percentOf(book.id)]));
    result.summary = readingShelf.progressSummary();
    result.opens = {};
    for (const id of [300001, 300002, 300003, 300004, 300011]) {
      result.opens[id] = await openAndRead(id);
      await backToShelf();
    }
    // Read on in 300001: Next from page 4 saves page 5 (read through 4), with the mark.
    result.reopened = await openAndRead(300001);
    document.querySelector("#readingNext").click();
    await waitFor(() => document.querySelector("#readingPageCount").textContent === "Page 5 of 10", "Next did not turn the page");
    await backToShelf();
    result.stored = JSON.parse(localStorage.getItem(READING_PROGRESS_KEY));
    return result;
  })()`);

  // A restart: nothing moves twice.
  await win.loadFile(page);
  const second = await evaluate(`(async () => {
    ${shelf}
    await showView("reading");
    await waitFor(() => document.querySelectorAll(".reading-card").length === shelfBooks.length, "The bookshelf did not load");
    const result = { opens: {} };
    for (const id of [300001, 300002, 300004]) {
      result.opens[id] = await openAndRead(id);
      await backToShelf();
    }
    result.cards = Object.fromEntries(shelfBooks.map((book) => [book.id, percentOf(book.id)]));
    return result;
  })()`);

  assert.match(first.cards[300001], /40% read/, "3 of 9 old pages read is 4 of 10 now");
  assert.match(first.cards[300002], /100% read/, "a finished book stays finished");
  assert.match(first.cards[300004], /33% read/, "a book still in the old format is left alone");
  assert.match(first.cards[300011], /0% read/);
  assert.equal(first.summary.finished, 1, "the finished book still counts for milestones");
  assert.equal(first.summary.inProgress, 3);
  assert.equal(first.opens[300001], "Page 4 of 10", "old page 3 opens at page 4");
  assert.equal(first.opens[300002], "Page 1 of 10", "a finished book opens at its title page");
  assert.equal(first.opens[300003], "Page 2 of 10", "old page 1 opens at page 2");
  assert.equal(first.opens[300004], "Page 3 of 9", "the old-format book opens where it was");
  assert.equal(first.opens[300011], "Page 1 of 10");
  assert.equal(first.reopened, "Page 4 of 10");
  assert.equal(first.stored[300001].lastPage, 5);
  assert.equal(first.stored[300001].pagesRead, 4, "read through page 4, the page left");
  assert.equal(first.stored[300001].titlePage, true, "a new save says it counts the title page");
  assert.equal(first.stored[300004].titlePage, undefined, "the old-format book's save has no mark");
  assert.equal(second.opens[300001], "Page 5 of 10", "after a restart the place doesn't move again");
  assert.equal(second.opens[300002], "Page 1 of 10");
  assert.equal(second.opens[300004], "Page 3 of 9");
  assert.match(second.cards[300001], /40% read/);
  assert.match(second.cards[300002], /100% read/);
  assert.deepEqual(errors, [], "no renderer errors");
  console.log("Reading remade-books e2e passed.");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error.stack || error); app.exit(1); });
setTimeout(() => app.exit(2), 60000).unref();
