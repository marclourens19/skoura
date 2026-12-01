"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");
const READING_LEVELS = new Set(["S", "0", "1", "beginner", "ungraded"]);
// Skoura Books (ids 300000 to 399999) are illustrated with いらすとや pictures.
// いらすとや allows them in the app but not exported or passed on, so these
// books are never offered as an EPUB, whatever the catalogue says.
const SKOURA_BOOKS = Object.freeze({ from: 300000, to: 399999 });
const canExport = (id) => !(id >= SKOURA_BOOKS.from && id <= SKOURA_BOOKS.to);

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
      if (!Number.isSafeInteger(book?.id) || book.id < 1
          || !READING_LEVELS.has(book.level) || typeof book.title !== "string" || !book.title.trim()
          || !Number.isSafeInteger(book.pages) || book.pages < 1 || books.has(book.id)) continue;
      const entry = { id: book.id, title: book.title.trim(), level: book.level, pages: book.pages };
      const annotatedTitle = titleRuby(book.titleRuby, entry.title);
      if (annotatedTitle) entry.titleRuby = annotatedTitle;
      if (book.epub === true && canExport(book.id)) entry.epub = true;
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

  async function readBookFile(id, filename, encoding) {
    try {
      return await fs.readFile(path.join(directory, String(id), filename), encoding);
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

    async audio(id, page, voice) {
      if (!hasNarration(id, page)) return null;
      const credits = catalogue.get(id).narrationCredits;
      if (voice === "male" && credits.male) {
        const source = await dataUrl(id, `${page}-male.wav`, "audio/wav");
        if (source) return { source, credit: credits.male };
      }
      const source = await dataUrl(id, `${page}.wav`, "audio/wav");
      return source ? { source, credit: credits.female } : null;
    },

    async narrationText(id, page) {
      if (!hasNarration(id, page)) return null;
      const text = await readBookFile(id, `${page}.txt`, "utf8");
      return text?.trim() || null;
    },

    async epub(id) {
      const book = catalogue?.get(id);
      if (!book?.epub || !canExport(book.id)) return null;
      const contents = await readBookFile(book.id, "book.epub");
      return contents ? { title: book.title, contents } : null;
    }
  };
}

module.exports = { createReadingLibrary, SKOURA_BOOKS };
