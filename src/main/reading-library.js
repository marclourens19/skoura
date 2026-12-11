"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");
const { readableFile } = require("./picture-bundle");
const READING_LEVELS = new Set(["S", "0", "1", "beginner", "ungraded"]);
// Skoura Books (ids 300000 to 399999) are illustrated with いらすとや pictures.
// いらすとや allows them in the app but not exported or passed on, so these
// books are never offered as an EPUB, whatever the catalogue says.
const SKOURA_BOOKS = Object.freeze({ from: 300000, to: 399999 });
const canExport = (id) => !(id >= SKOURA_BOOKS.from && id <= SKOURA_BOOKS.to);
// The shelf's sources by id: Storybooks Japan 100000 to 199999, Aozora Bunko
// 200000 to 299999, Skoura Books 300000 to 399999. Ids under 100000 were NPO
// Tadoku's books, which the publisher does not allow inside an app (removed
// in 0.2.3): the app never lists them, and the build stops if one is there.
const SHELF_IDS = Object.freeze({ from: 100000, to: SKOURA_BOOKS.to });
const onShelf = (id) => id >= SHELF_IDS.from && id <= SHELF_IDS.to;

// What is wrong with a reading-library folder before it ships: a book id
// outside the shelf's sources, or a book folder the catalogue doesn't list.
// Returns a list of problems, empty when there are none.
function libraryProblems(directory) {
  const fsSync = require("node:fs");
  const problems = [];
  let records = [];
  try {
    records = JSON.parse(fsSync.readFileSync(path.join(directory, "catalogue.json"), "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") problems.push(`catalogue.json can't be read: ${error.message}`);
  }
  if (!Array.isArray(records)) return [...problems, "catalogue.json is not a list"];
  const listed = new Set(records.map((book) => String(book?.id)));
  const outside = records.map((book) => book?.id).filter((id) => !Number.isSafeInteger(id) || !onShelf(id));
  if (outside.length) problems.push(`book ids outside ${SHELF_IDS.from}–${SHELF_IDS.to}: ${outside.join(", ")}`);
  const folders = fsSync.existsSync(directory)
    ? fsSync.readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)
    : [];
  const unlisted = folders.filter((name) => !listed.has(name));
  if (unlisted.length) problems.push(`folders the catalogue doesn't list: ${unlisted.join(", ")}`);
  return problems;
}

function titleRuby(parts, title) {
  if (!Array.isArray(parts) || !parts.length || !parts.every((part) =>
    Array.isArray(part) && (part.length === 1 || part.length === 2)
    && typeof part[0] === "string" && part[0].length > 0
    && (part.length === 1 || (typeof part[1] === "string" && part[1].trim()))
  )) return null;
  return parts.map(([text, reading]) => reading ?? text).join("") === title ? parts : null;
}

// The books live outside app.asar, in resources/reading-library. The renderer
// can ask for a numbered page of a listed book, never for a file path.
function createReadingLibrary(directory) {
  async function readCatalogue() {
    let contents;
    try {
      contents = await fs.readFile(path.join(directory, "catalogue.json"), "utf8");
    } catch (error) {
      if (error.code === "ENOENT") return new Map();
      throw error;
    }

    const records = JSON.parse(contents);
    if (!Array.isArray(records)) throw new Error("Invalid reading catalogue.");
    const books = new Map();
    for (const book of records) {
      if (!Number.isSafeInteger(book?.id) || !onShelf(book.id)
          || !READING_LEVELS.has(book.level) || typeof book.title !== "string" || !book.title.trim()
          || !Number.isSafeInteger(book.pages) || book.pages < 1 || books.has(book.id)) continue;
      const entry = { id: book.id, title: book.title.trim(), level: book.level, pages: book.pages };
      const annotatedTitle = titleRuby(book.titleRuby, entry.title);
      if (annotatedTitle) entry.titleRuby = annotatedTitle;
      if (book.epub === true && canExport(book.id)) entry.epub = true;
      if (book.titlePage === true) entry.titlePage = true;
      if (Number.isSafeInteger(book.narrationPages) && book.narrationPages > 0 && book.narrationPages <= book.pages) {
        entry.narrationPages = book.narrationPages;
        entry.narrationCredits = {};
        for (const voice of ["female", "male"]) {
          const credit = book.narrationCredits?.[voice];
          if (typeof credit === "string" && credit.trim()) entry.narrationCredits[voice] = credit.trim();
        }
      }
      books.set(book.id, entry);
    }
    return books;
  }

  // A book file's contents. The installer scrambles the Skoura Books' pages
  // and covers, which have いらすとや pictures drawn in (picture-bundle.js);
  // they are unscrambled here, in memory, and a damaged one reads as missing.
  async function readBookFile(id, filename, encoding) {
    try {
      const contents = await fs.readFile(path.join(directory, String(id), filename), encoding);
      return encoding ? contents : readableFile(contents);
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  }

  async function dataUrl(id, filename, mimeType) {
    const file = await readBookFile(id, filename);
    return file ? `data:${mimeType};base64,${file.toString("base64")}` : null;
  }

  let catalogue;
  function hasNarration(id, page) {
    const count = catalogue?.get(id)?.narrationPages ?? 0;
    return Number.isSafeInteger(page) && page >= 1 && page <= count;
  }

  return {
    // The shelf's books without their covers: what's there and how long.
    async books() {
      catalogue = await readCatalogue();
      return [...catalogue.values()].map(({ id, level, pages, titlePage }) => ({ id, level, pages, titlePage: titlePage === true }));
    },

    async list() {
      catalogue = await readCatalogue();
      return Promise.all([...catalogue.values()].map(async (book) => ({
        ...book, cover: await dataUrl(book.id, "cover.jpg", "image/jpeg")
      })));
    },

    async page(id, page) {
      const book = catalogue?.get(id);
      if (!book || !Number.isSafeInteger(page) || page < 1 || page > book.pages) return null;
      return dataUrl(id, `${page}.jpg`, "image/jpeg");
    },

    // A page's narration: Ogg Opus (Skoura Books) or WAV (older books), in the
    // learner's voice when the book has it, otherwise the default narrator.
    async audio(id, page, voice) {
      if (!hasNarration(id, page)) return null;
      const credits = catalogue.get(id).narrationCredits;
      const clip = async (suffix) => (await dataUrl(id, `${page}${suffix}.ogg`, "audio/ogg"))
        ?? dataUrl(id, `${page}${suffix}.wav`, "audio/wav");
      if (voice === "male" && credits.male) {
        const source = await clip("-male");
        if (source) return { source, credit: credits.male };
      }
      const source = await clip("");
      return source ? { source, credit: credits.female } : null;
    },

    async epub(id) {
      const book = catalogue?.get(id);
      if (!book?.epub || !canExport(book.id)) return null;
      const contents = await readBookFile(book.id, "book.epub");
      return contents ? { title: book.title, contents } : null;
    }
  };
}

module.exports = { createReadingLibrary, libraryProblems, SKOURA_BOOKS, SHELF_IDS };
