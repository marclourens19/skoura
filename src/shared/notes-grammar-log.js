(function initNotesGrammarLog(root, factory) {
  const api = factory(typeof module === "object" && module.exports ? require("./notes-model.js") : root.NotesModel);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.NotesGrammarLog = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (Model) => {
  "use strict";

  // Grammar's old log in the notes: one "Grammar log" page in the page list,
  // and under it one page for each grammar pattern the learner kept.
  //
  // Each entry of the old log moves once. A moved entry's page remembers the
  // entry ("grammar-log:<id>"), and the notebook keeps the list of entries
  // already moved, so starting Skoura again, restoring a backup or a move
  // cut short by a crash never copies an entry twice. The old log itself is
  // never changed.
  //
  // Everything here works on a notebook and returns a new one, through
  // NotesModel, so the caller decides when it is saved.

  const FOLDER_TITLE = "Grammar log";
  const FOLDER_GLYPH = "録";
  const FOLDER_ORIGIN = "grammar-log";
  const ENTRY_ORIGIN = "grammar-log:";
  const TAGS = Object.freeze(["fuzzy", "solid"]);

  const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  // Patterns compare without 〜 and spaces, as Grammar's Dictionary does:
  // 〜たい and たい are one.
  function patternCore(text) {
    return String(text == null ? "" : text).replace(/[〜～~]/g, "").replace(/\s+/g, "").trim();
  }

  // The page's icon: the pattern's first letter or number (な for 〜ながら).
  function firstLetter(text) {
    const match = String(text == null ? "" : text).normalize("NFC").match(/[\p{L}\p{N}]/u);
    return match ? match[0] : "";
  }

  function lines(text) {
    return String(text == null ? "" : text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }

  const paragraph = (...content) => ({ type: "paragraph", content });
  const text = (value, strong = false) => (strong ? { type: "text", text: value, marks: [{ type: "strong" }] } : { type: "text", text: value });

  function doc(blocks) {
    return blocks.length ? { type: "doc", content: blocks } : Model.emptyDoc();
  }

  // The Grammar log page's own text, above its list of patterns.
  function folderDoc() {
    return doc([paragraph(text("One page for each grammar pattern you keep. Add one from Grammar's Dictionary, or make a sub-page here."))]);
  }

  // A pattern's page: where it was learned (when that isn't a Skoura lesson,
  // which is the page's Lesson property instead), the learner's example
  // sentence, then their note.
  function entryDoc({ learnedFrom = "", example = "", note = "" } = {}) {
    const blocks = [];
    if (learnedFrom) blocks.push(paragraph(text("Learned from: ", true), text(learnedFrom)));
    for (const line of lines(example)) blocks.push(paragraph(text(line)));
    for (const line of lines(note)) blocks.push(paragraph(text(line)));
    return doc(blocks);
  }

  // The first Japanese line of a page's text: the example sentence a row in
  // the Grammar log page shows.
  function exampleOf(pageDoc) {
    for (const block of Array.isArray(pageDoc?.content) ? pageDoc.content : []) {
      if (block?.type !== "paragraph" || !Array.isArray(block.content)) continue;
      const line = block.content.map((node) => (typeof node?.text === "string" ? node.text : "")).join("").trim();
      if (line && /[぀-ヿ㐀-鿿]/u.test(line) && !/^Learned from:/.test(line)) return line;
    }
    return "";
  }

  // A short, steady name for some text (FNV-1a), so the same entry always
  // gets the same id.
  function hash(value) {
    let h = 0x811c9dc5;
    for (const char of String(value)) {
      h ^= char.codePointAt(0);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  }

  // The stored log, read for the move: its entries through the old log's own
  // reader (normaliseEntry), each with an id that stays the same from one
  // start to the next. An entry stored without an id is named from what it
  // holds; the reader alone would give it a new one every time, and it would
  // move again.
  function readLog(stored, normaliseEntry) {
    const list = Array.isArray(stored) ? stored : Array.isArray(stored?.entries) ? stored.entries : [];
    const entries = [];
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const id = typeof item.id === "string" || typeof item.id === "number" ? String(item.id).replace(/\s+/g, " ").trim() : "";
      const steady = id ? item : {
        ...item,
        id: `unnamed-${hash(JSON.stringify([item.pattern, item.example, item.note, item.source, item.confidence, item.createdAt]))}`
      };
      const entry = normaliseEntry(steady);
      if (entry) entries.push(entry);
    }
    return entries;
  }

  function isLive(notebook, id) {
    return Boolean(id) && has(notebook.pages, id) && notebook.pages[id].kind === "page" && !Model.isInTrash(notebook, id);
  }

  // The Grammar log page: the one the move made, while it is out of the
  // trash, or any other page Skoura made as one.
  function folderOf(notebook) {
    const recorded = notebook.grammarLog?.pageId;
    if (isLive(notebook, recorded)) return recorded;
    for (const [id, page] of Object.entries(notebook.pages)) {
      if (page.origin === FOLDER_ORIGIN && isLive(notebook, id)) return id;
    }
    return null;
  }

  // Every entry already in the notes: listed in the record, or remembered by
  // a page (even one in the trash) that a crash kept out of the record.
  function movedIds(notebook) {
    const ids = new Set(notebook.grammarLog?.entries || []);
    for (const page of Object.values(notebook.pages)) {
      if (typeof page.origin === "string" && page.origin.startsWith(ENTRY_ORIGIN)) ids.add(page.origin.slice(ENTRY_ORIGIN.length));
    }
    return ids;
  }

  // The entries still to move, each once (a log listing one twice moves it
  // once), oldest first so the pages read in the order they were kept.
  function pending(notebook, entries) {
    const moved = movedIds(notebook);
    const seen = new Set();
    const list = [];
    for (const entry of Array.isArray(entries) ? entries : []) {
      const id = typeof entry?.id === "string" ? entry.id.trim() : "";
      const pattern = typeof entry?.pattern === "string" ? entry.pattern.trim() : "";
      if (!id || !pattern || moved.has(id) || seen.has(id)) continue;
      seen.add(id);
      list.push(entry);
    }
    return list.sort((left, right) => (Number(left.createdAt) || 0) - (Number(right.createdAt) || 0));
  }

  function addFolder(notebook, now) {
    const made = Model.addPage(notebook, { title: FOLDER_TITLE, glyph: FOLDER_GLYPH, origin: FOLDER_ORIGIN, now });
    return { notebook: made.notebook, id: made.id, doc: folderDoc() };
  }

  // A saved time from the old log, kept when it is a real one.
  function timeOf(value, fallback, now) {
    const number = Number(value);
    return Number.isFinite(number) && number >= Date.UTC(2026, 0, 1) && number <= now ? number : fallback;
  }

  // Moves the entries not yet in the notes. options:
  //   lessonFor(entry) -> a Skoura link to the lesson it was learned in, or null
  //   sourceLabel(id)  -> what "where I learned it" says ("Tae Kim's Guide")
  //   now              the time of the move
  // Returns { notebook, added, docs, folderId, moved }: the pages to save
  // (each with its text in docs), the Grammar log page, and how many entries
  // moved. Nothing to move returns the notebook as it was.
  function move(notebook, entries, options = {}) {
    const now = Number.isFinite(options.now) ? options.now : Date.now();
    const todo = pending(notebook, entries);
    if (!todo.length) {
      // Nothing to move. A record lost in a crash (the pages were put back,
      // the notebook wasn't saved) is written again from the pages.
      const folderId = folderOf(notebook);
      const known = [...movedIds(notebook)];
      const record = notebook.grammarLog;
      const whole = record && known.every((id) => record.entries.includes(id)) && (!folderId || record.pageId === folderId);
      if (whole || (!known.length && !record)) return { notebook, added: [], docs: {}, folderId, moved: 0 };
      return {
        notebook: { ...notebook, grammarLog: { pageId: folderId, entries: known, movedAt: record?.movedAt || now } },
        added: [], docs: {}, folderId, moved: 0
      };
    }
    let next = notebook;
    const added = [];
    const docs = {};
    let folderId = folderOf(next);
    if (!folderId) {
      const folder = addFolder(next, now);
      next = folder.notebook;
      folderId = folder.id;
      added.push(folder.id);
      docs[folder.id] = folder.doc;
    }
    for (const entry of todo) {
      const created = timeOf(entry.createdAt, now, now);
      const edited = Math.max(created, timeOf(entry.updatedAt, created, now));
      const lesson = (entry.source === "skoura-lesson" && options.lessonFor?.(entry)) || null;
      const source = typeof entry.source === "string" ? entry.source : "other";
      // "Somewhere else" (or a source Skoura doesn't know) says nothing.
      const label = String(options.sourceLabel?.(source) || "");
      const learnedFrom = lesson || source === "other" || label === String(options.sourceLabel?.("other") || "") ? "" : label;
      const made = Model.addPage(next, {
        parentId: folderId,
        title: entry.pattern,
        glyph: firstLetter(entry.pattern),
        lesson,
        origin: ENTRY_ORIGIN + entry.id.trim(),
        now: created
      });
      next = made.notebook;
      const tag = TAGS.includes(entry.confidence) ? entry.confidence : "fuzzy";
      next = Model.setTags(next, made.id, [tag], { now: edited });
      added.push(made.id);
      docs[made.id] = entryDoc({ learnedFrom, example: entry.example, note: entry.note });
    }
    const record = next.grammarLog || { pageId: null, entries: [], movedAt: now };
    next = {
      ...next,
      grammarLog: {
        pageId: folderId,
        entries: [...new Set([...record.entries, ...todo.map((entry) => entry.id.trim())])],
        movedAt: now
      }
    };
    return { notebook: next, added, docs, folderId, moved: todo.length };
  }

  // The live page for a pattern in the Grammar log page, or null.
  function pointPage(notebook, pattern) {
    const folderId = folderOf(notebook);
    const core = patternCore(pattern);
    if (!folderId || !core) return null;
    let best = null;
    for (const id of Model.branch(notebook, folderId)) {
      const page = notebook.pages[id];
      if (id === folderId || page.kind !== "page" || patternCore(page.title) !== core) continue;
      if (!best || page.editedAt > notebook.pages[best].editedAt) best = id;
    }
    return best;
  }

  // Every pattern with a page in the Grammar log page, as cores.
  function patterns(notebook) {
    const folderId = folderOf(notebook);
    if (!folderId) return new Set();
    return new Set(Model.branch(notebook, folderId)
      .filter((id) => id !== folderId)
      .map((id) => patternCore(notebook.pages[id].title))
      .filter(Boolean));
  }

  // The Grammar log page, made when there isn't one. Returns
  // { notebook, id, added, docs }.
  function ensureFolder(notebook, options = {}) {
    const now = Number.isFinite(options.now) ? options.now : Date.now();
    const found = folderOf(notebook);
    if (found) return { notebook, id: found, added: [], docs: {} };
    const folder = addFolder(notebook, now);
    const record = folder.notebook.grammarLog || { entries: [] };
    return {
      notebook: { ...folder.notebook, grammarLog: { ...record, pageId: folder.id, movedAt: record.movedAt || now } },
      id: folder.id,
      added: [folder.id],
      docs: { [folder.id]: folder.doc }
    };
  }

  // A pattern from Grammar's Dictionary: a new page in the Grammar log page
  // (made too, when there isn't one), with the Dictionary's example and
  // meaning to start from. point: { pattern, example, meaning, note, lesson }.
  // Returns { notebook, id, added, docs }.
  function addPoint(notebook, point, options = {}) {
    const now = Number.isFinite(options.now) ? options.now : Date.now();
    const folder = ensureFolder(notebook, { now });
    let next = folder.notebook;
    const folderId = folder.id;
    const added = folder.added.slice();
    const docs = { ...folder.docs };
    const made = Model.addPage(next, {
      parentId: folderId,
      title: point.pattern,
      glyph: firstLetter(point.pattern),
      lesson: point.lesson || null,
      now
    });
    next = Model.setTags(made.notebook, made.id, ["fuzzy"], { now });
    added.push(made.id);
    const meaning = [point.meaning, point.note].map((part) => String(part || "").trim()).filter(Boolean)
      .map((part) => (/[.!?]$/.test(part) ? part : `${part}.`)).join(" ");
    docs[made.id] = entryDoc({ example: point.example, note: meaning });
    return { notebook: next, id: made.id, added, docs };
  }

  return Object.freeze({
    FOLDER_TITLE,
    FOLDER_GLYPH,
    TAGS,
    patternCore,
    firstLetter,
    readLog,
    folderDoc,
    entryDoc,
    exampleOf,
    folderOf,
    pending,
    move,
    pointPage,
    patterns,
    ensureFolder,
    addPoint
  });
});
