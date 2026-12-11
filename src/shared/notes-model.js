(function initNotesModel(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.NotesModel = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // The learner's notebook: pages in a tree, favorites, one journal page per
  // day, study plans and the trash. One notebook serves every Japanese level.
  //
  // This module is pure and holds every rule about that data. Each operation
  // takes a notebook and returns a new one, never changing what it was given,
  // so the page, the second window and the store on disk can all share it.
  // A request that breaks a rule (a page that doesn't exist, a move into its
  // own sub-pages, a limit) throws a NotesModelError with a short code.
  //
  // normaliseNotebook() makes anything that loads safe to show: a damaged or
  // hand-edited file never crashes the view, and nothing the learner wrote is
  // dropped if it can be kept. Every repair is listed so it can be reported.
  //
  // A page's text is the editor's own JSON document (ProseMirror), never
  // HTML. This module checks only its outer shape and size; the editor
  // checks the blocks inside.

  const VERSION = 1;

  const LIMITS = Object.freeze({
    titleLength: 200,
    pages: 10000,
    docBytes: 2 * 1024 * 1024,
    // The notebook file (every page's details, never their text).
    notebookBytes: 16 * 1024 * 1024,
    tagsPerPage: 20,
    tagLength: 40,
    planRows: 1000,
    taskLength: 200,
    refIdLength: 100,
    refLabelLength: 200,
    originLength: 100,
    movedEntries: 20000,
    sections: 20,
    sectionName: 40
  });

  const KINDS = Object.freeze(["page", "journal", "plan"]);
  const REF_TYPES = Object.freeze([
    "grammar-lesson", "grammar-unit", "grammar-test", "kana-row",
    "kanji", "word", "book", "exam"
  ]);
  const PLAN_VIEWS = Object.freeze(["table", "board", "calendar"]);
  const PLAN_STATUSES = Object.freeze(["todo", "doing", "done"]);
  const PLAN_SECTIONS = Object.freeze(["kana", "grammar", "vocab", "kanji", "reading", "exam"]);
  // How a plan's table is sorted: as the learner put the rows, by due date,
  // or by status (To do, Doing, Done).
  const PLAN_SORTS = Object.freeze(["due", "status"]);

  // Random IDs only: they name files on disk, so they never hold a path, a
  // title or anything the learner typed. Lower case only, because Windows
  // file names ignore case: two ids must never name the same file.
  const ID_PATTERN = /^[a-z0-9_-]{16,64}$/;
  const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
  // Before Skoura existed: an earlier saved time is damage.
  const EARLIEST = Date.UTC(2026, 0, 1);
  const ROOT = "root";
  // Shown when a page has no icon and its title has no letter or number.
  const DEFAULT_GLYPH = "記";

  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];

  class NotesModelError extends Error {
    constructor(code, message) {
      super(message);
      this.name = "NotesModelError";
      this.code = code;
    }
  }

  function fail(code, message) {
    throw new NotesModelError(code, message);
  }

  // ---- Small checks -----------------------------------------------------------

  function isObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function has(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  function isId(value) {
    return typeof value === "string" && ID_PATTERN.test(value);
  }

  // 16 random bytes as hex: 32 characters.
  function newId() {
    const bytes = new Uint8Array(16);
    const source = globalThis.crypto?.getRandomValues ? globalThis.crypto : require("node:crypto").webcrypto;
    source.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  function isDate(value) {
    if (typeof value !== "string") return false;
    const match = DATE_PATTERN.exec(value);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year < 2000 || year > 2200 || month < 1 || month > 12 || day < 1) return false;
    return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  // "Monday 7 December 2026". The year is kept so pages from different years
  // never read the same; the view may leave out the current year.
  function journalTitle(date) {
    if (!isDate(date)) fail("bad-input", "A journal date must be a real day written yyyy-mm-dd.");
    const [year, month, day] = date.split("-").map(Number);
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    return `${WEEKDAYS[weekday]} ${day} ${MONTHS[month - 1]} ${year}`;
  }

  // Control characters and line breaks never belong in a title or label.
  function cleanLine(value, max) {
    return Array.from(String(value == null ? "" : value)
      .normalize("NFC")
      .replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ")
      .replace(/\s+/g, " ")
      .trim())
      .slice(0, max)
      .join("")
      .trim();
  }

  // A page icon is drawn on Skoura's stacked card. It is either one letter
  // or number (kana, kanji, a Latin letter or a digit), { glyph: "て" }, or
  // one of the bundled icons kept by its name, { symbol: "book-open" }. No
  // emoji. A name the app doesn't know (from a newer Skoura) shows the
  // title's first letter instead.
  const SYMBOL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  function isGlyph(char) {
    return typeof char === "string" && /^[\p{L}\p{N}]$/u.test(char);
  }

  function cleanGlyph(value) {
    if (typeof value !== "string") return null;
    const text = value.normalize("NFC").trim();
    return isGlyph(text) ? text : null;
  }

  function cleanIcon(value) {
    if (!value || typeof value !== "object") return null;
    const glyph = cleanGlyph(value.glyph);
    if (glyph) return { glyph };
    const symbol = value.symbol;
    return typeof symbol === "string" && symbol.length <= 48 && SYMBOL_NAME.test(symbol) ? { symbol } : null;
  }

  function iconSymbol(page) {
    return page?.icon?.symbol || null;
  }

  // A journal day's own icon: its weekday's kanji (月 for Monday).
  const WEEKDAY_KANJI = "日月火水木金土";
  function weekdayKanji(date) {
    if (!isDate(date)) return null;
    const [year, month, day] = date.split("-").map(Number);
    return WEEKDAY_KANJI[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  }

  function iconGlyph(page) {
    if (page?.icon?.glyph) return page.icon.glyph;
    if (page?.kind === "journal" && weekdayKanji(page.date)) return weekdayKanji(page.date);
    const first = Array.from(String(page?.title || "")).find((char) => /[\p{L}\p{N}]/u.test(char));
    return first || DEFAULT_GLYPH;
  }

  function cleanTags(value) {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const tags = [];
    for (const item of value) {
      if (typeof item !== "string") continue;
      const tag = cleanLine(item, LIMITS.tagLength);
      const key = tag.toLowerCase();
      if (!tag || seen.has(key)) continue;
      seen.add(key);
      tags.push(tag);
      if (tags.length === LIMITS.tagsPerPage) break;
    }
    return tags;
  }

  // A link to something in Skoura. The label is kept so a link whose target
  // has gone (a renamed lesson, a removed book) still reads well.
  function cleanRef(value) {
    if (!isObject(value) || !REF_TYPES.includes(value.type)) return null;
    const id = cleanLine(value.id, LIMITS.refIdLength);
    if (!id) return null;
    const label = cleanLine(value.label, LIMITS.refLabelLength) || id;
    return { type: value.type, id, label };
  }

  // A remembered place in a page: { id, anchor, head, top }, or null when it
  // doesn't name a live page. Positions are whole numbers from 0.
  function cleanLast(value, notebook) {
    if (!isObject(value) || !isId(value.id) || !has(notebook.pages, value.id)) return null;
    if (isInTrash(notebook, value.id)) return null;
    const whole = (number) => (Number.isSafeInteger(number) && number >= 0 ? number : 0);
    return { id: value.id, anchor: whole(value.anchor), head: whole(value.head), top: whole(value.top) };
  }

  function emptyDoc() {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }

  // A page with no text: nothing but empty lines.
  function isBlank(doc) {
    const content = Array.isArray(doc?.content) ? doc.content : [];
    return content.every((block) => block?.type === "paragraph" && !(Array.isArray(block.content) && block.content.length));
  }

  // A text's length in UTF-8, counted without making a copy of it.
  function bytesOf(text) {
    let bytes = text.length;
    for (let at = 0; at < text.length; at += 1) {
      const code = text.charCodeAt(at);
      if (code < 0x80) continue;
      if (code < 0x800) bytes += 1;
      else if (code >= 0xd800 && code <= 0xdbff && (text.charCodeAt(at + 1) & 0xfc00) === 0xdc00) {
        // A pair makes one 4-byte character.
        bytes += 2;
        at += 1;
      } else bytes += 2;
    }
    return bytes;
  }

  function docBytes(doc) {
    return bytesOf(JSON.stringify(doc));
  }

  // The notebook's size as it is saved (its JSON, in UTF-8). Each page's
  // share is remembered with the page, and a change makes new objects only
  // for the pages it touches, so typing a title measures one page again,
  // not ten thousand.
  const pageShares = new WeakMap();
  function pageShare(page) {
    if (!page || typeof page !== "object") return bytesOf(String(JSON.stringify(page)));
    let size = pageShares.get(page);
    if (size === undefined) {
      size = bytesOf(JSON.stringify(page));
      pageShares.set(page, size);
    }
    return size;
  }
  function notebookBytes(notebook) {
    const pages = notebook?.pages && typeof notebook.pages === "object" ? notebook.pages : {};
    // "{" and "}", a comma between entries, and each "id":details.
    let inPages = 2;
    let count = 0;
    for (const id of Object.keys(pages)) {
      const key = /^[\w-]*$/.test(id) ? id.length + 2 : bytesOf(JSON.stringify(id));
      inPages += key + 1 + pageShare(pages[id]);
      count += 1;
    }
    if (count) inPages += count - 1;
    // The rest written with an empty pages object, which is then replaced.
    return bytesOf(JSON.stringify({ ...notebook, pages: {} })) - 2 + inPages;
  }

  // The outer shape only: an object whose type is "doc", that survives a
  // round trip through JSON. Anything else is not a document.
  function isDoc(value) {
    if (!isObject(value) || value.type !== "doc") return false;
    if (has(value, "content") && !Array.isArray(value.content)) return false;
    try {
      JSON.stringify(value);
      return true;
    } catch {
      return false;
    }
  }

  function cleanTime(value, fallback, now) {
    const number = Number(value);
    if (Number.isFinite(number) && number >= EARLIEST && number <= now + 24 * 60 * 60 * 1000) {
      return Math.floor(number);
    }
    return fallback;
  }

  function cleanPlan(value, repairs, pageId, makeId) {
    const plan = isObject(value) ? value : {};
    const rows = [];
    const seen = new Set();
    const list = Array.isArray(plan.rows) ? plan.rows : [];
    for (const raw of list) {
      if (rows.length === LIMITS.planRows) {
        repairs.push(`Plan ${pageId}: rows past ${LIMITS.planRows} were left out.`);
        break;
      }
      if (!isObject(raw)) {
        repairs.push(`Plan ${pageId}: a row that wasn't a row was dropped.`);
        continue;
      }
      let id = raw.id;
      if (!isId(id) || seen.has(id)) {
        id = makeId();
        repairs.push(`Plan ${pageId}: a row got a new id.`);
      }
      seen.add(id);
      rows.push({
        id,
        task: cleanLine(raw.task, LIMITS.taskLength),
        section: PLAN_SECTIONS.includes(raw.section) ? raw.section : null,
        due: isDate(raw.due) ? raw.due : null,
        status: PLAN_STATUSES.includes(raw.status) ? raw.status : "todo",
        ref: cleanRef(raw.ref)
      });
    }
    return {
      examDate: isDate(plan.examDate) ? plan.examDate : null,
      rows,
      view: PLAN_VIEWS.includes(plan.view) ? plan.view : "table",
      sort: PLAN_SORTS.includes(plan.sort) ? plan.sort : null
    };
  }

  // ---- Pages ------------------------------------------------------------------

  // Reads one stored page into a known shape, or null if it can't be a page
  // (no usable id, or a kind this version doesn't know). withoutDoc reads
  // only the page's details, leaving its text out.
  function normalisePage(value, options = {}) {
    const repairs = options.repairs || [];
    const now = Number.isFinite(options.now) ? options.now : Date.now();
    const makeId = options.newId || newId;
    if (!isObject(value)) return null;
    const id = isId(options.id) ? options.id : value.id;
    if (!isId(id)) return null;
    if (!KINDS.includes(value.kind)) {
      repairs.push(`Page ${id}: kind "${String(value.kind).slice(0, 20)}" is unknown, so it was left out.`);
      return null;
    }
    let doc = value.doc;
    if (!options.withoutDoc && !isDoc(doc)) {
      repairs.push(`Page ${id}: its text was not a document and was replaced with an empty one.`);
      doc = emptyDoc();
    }
    const createdAt = cleanTime(value.createdAt, null, now);
    const editedAt = cleanTime(value.editedAt, createdAt, now);
    const page = {
      id,
      kind: value.kind,
      title: cleanLine(value.title, LIMITS.titleLength),
      icon: cleanIcon(value.icon),
      links: {},
      tags: cleanTags(value.tags),
      parentId: isId(value.parentId) ? value.parentId : null,
      trashedAt: cleanTime(value.trashedAt, null, now),
      createdAt: createdAt ?? editedAt ?? now,
      editedAt: editedAt ?? createdAt ?? now,
      doc
    };
    if (options.withoutDoc) delete page.doc;
    // A top-level page in one of the learner's own sections remembers it,
    // so the tree can be rebuilt from the pages alone.
    if (page.kind !== "journal" && !page.parentId && isId(value.section)) page.section = value.section;
    // Whether the page has no text yet: only how its plain icon looks.
    if (typeof value.blank === "boolean") page.blank = value.blank;
    const lesson = cleanRef(value.links?.lesson);
    if (lesson) page.links.lesson = lesson;
    const origin = page.kind === "page" ? cleanOrigin(value.origin) : null;
    if (origin) page.origin = origin;
    if (page.kind === "journal") {
      if (!isDate(value.date)) {
        repairs.push(`Page ${id}: a journal page with no real date became an ordinary page.`);
        page.kind = "page";
      } else {
        page.date = value.date;
        if (!page.title) page.title = journalTitle(value.date);
      }
    }
    if (page.kind === "plan") page.plan = cleanPlan(value.plan, repairs, id, makeId);
    return page;
  }

  // Where a page came from when Skoura made it from something else: the
  // grammar log's page ("grammar-log") or one of its entries
  // ("grammar-log:<entry id>"). Anything else is dropped.
  function cleanOrigin(value) {
    if (typeof value !== "string") return null;
    const origin = cleanLine(value, LIMITS.originLength);
    return /^grammar-log(:.+)?$/.test(origin) ? origin : null;
  }

  // The record of Grammar's old log moving into the notes: the page it went
  // into and every entry already moved, so no entry is ever copied twice.
  function cleanGrammarLog(value, pages, now) {
    if (!isObject(value)) return null;
    const entries = [];
    const seen = new Set();
    for (const item of Array.isArray(value.entries) ? value.entries : []) {
      if (typeof item !== "string") continue;
      const id = cleanLine(item, 60);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      entries.push(id);
      if (entries.length === LIMITS.movedEntries) break;
    }
    return {
      pageId: isId(value.pageId) && has(pages, value.pageId) ? value.pageId : null,
      entries,
      movedAt: cleanTime(value.movedAt, now, now)
    };
  }

  // ---- The notebook -----------------------------------------------------------

  function createNotebook() {
    return { version: VERSION, pages: {}, order: { [ROOT]: [] }, sections: [], favorites: [], journal: {}, trash: [], open: [], last: null };
  }

  // Makes any stored notebook safe. Returns { notebook, repairs }: repairs is
  // empty when nothing needed fixing.
  function normaliseNotebook(value, options = {}) {
    const repairs = [];
    const now = Number.isFinite(options.now) ? options.now : Date.now();
    // withoutDocs: the notebook file keeps every page's details but not its
    // text, which lives in the page's own file.
    const pageOptions = { repairs, now, newId: options.newId, withoutDoc: options.withoutDocs === true };
    const raw = isObject(value) ? value : {};
    if (!isObject(value)) repairs.push("The notebook was missing or not an object; it starts empty.");

    const version = Number.isInteger(raw.version) && raw.version > 0 ? raw.version : VERSION;
    if (version > VERSION) repairs.push(`The notebook was saved by a newer Skoura (version ${version}).`);

    // Pages, keyed by their own id.
    const pages = {};
    const rawPages = isObject(raw.pages) ? raw.pages : {};
    for (const key of Object.keys(rawPages)) {
      const source = rawPages[key];
      const id = isId(key) ? key : source?.id;
      if (!isId(id) || has(pages, id)) {
        repairs.push("A page without a usable id was left out.");
        continue;
      }
      if (isId(key) && isId(source?.id) && source.id !== key) {
        repairs.push(`Page ${key}: its id did not match its place and was corrected.`);
      }
      const page = normalisePage(source, { ...pageOptions, id });
      if (page) pages[id] = page;
    }

    const isTreePage = (id) => has(pages, id) && pages[id].kind !== "journal";

    // The learner's own sections, under Pages: { id, name }. Their top-level
    // pages are listed under the section's id.
    const sections = [];
    for (const entry of Array.isArray(raw.sections) ? raw.sections : []) {
      if (!isObject(entry) || !isId(entry.id) || has(pages, entry.id) || sections.some((each) => each.id === entry.id)) {
        repairs.push("A section without a usable id was dropped.");
        continue;
      }
      if (sections.length === LIMITS.sections) {
        repairs.push(`Sections past ${LIMITS.sections} were dropped; their pages went to Pages.`);
        break;
      }
      sections.push({ id: entry.id, name: cleanLine(entry.name, LIMITS.sectionName) || "Untitled section" });
    }
    const sectionIds = new Set(sections.map((each) => each.id));
    const isTop = (key) => key === ROOT || sectionIds.has(key);

    // Trash entries: the top of each trashed branch.
    const trash = [];
    const trashed = new Set();
    for (const entry of Array.isArray(raw.trash) ? raw.trash : []) {
      if (!isObject(entry) || !has(pages, entry.id)) {
        repairs.push("A trash entry for a page that doesn't exist was dropped.");
        continue;
      }
      if (trashed.has(entry.id)) {
        repairs.push(`Trash: page ${entry.id} was listed twice.`);
        continue;
      }
      trashed.add(entry.id);
      const kept = {
        id: entry.id,
        trashedAt: cleanTime(entry.trashedAt, cleanTime(pages[entry.id].trashedAt, now, now), now),
        parentId: isId(entry.parentId) ? entry.parentId : null,
        index: Number.isInteger(entry.index) && entry.index >= 0 ? entry.index : 0
      };
      if (!isId(entry.parentId) && sectionIds.has(entry.section)) kept.section = entry.section;
      trash.push(kept);
    }

    // Parents, from the order lists: root's list first, then the others as
    // stored. A page claimed by two lists keeps the first.
    const parentOf = new Map();
    const rawOrder = isObject(raw.order) ? raw.order : {};
    const listKeys = [ROOT, ...sections.map((each) => each.id),
      ...Object.keys(rawOrder).filter((key) => !isTop(key))];
    const lists = new Map();
    for (const key of listKeys) {
      if (!isTop(key) && !isTreePage(key)) {
        if (has(rawOrder, key)) repairs.push("An order list for a page that doesn't exist was dropped.");
        continue;
      }
      const list = [];
      for (const id of Array.isArray(rawOrder[key]) ? rawOrder[key] : []) {
        if (!isTreePage(id) || id === key) {
          repairs.push(`An order entry with no page behind it was dropped.`);
          continue;
        }
        if (parentOf.has(id)) {
          repairs.push(`Page ${id} was listed under two parents; it keeps the first.`);
          continue;
        }
        parentOf.set(id, key);
        list.push(id);
      }
      lists.set(key, list);
    }

    // A page both in a list and in the trash stays in the tree: showing it
    // is safer than hiding it.
    for (let index = trash.length - 1; index >= 0; index -= 1) {
      if (parentOf.has(trash[index].id)) {
        repairs.push(`Page ${trash[index].id} was in the tree and the trash; it stays in the tree.`);
        trashed.delete(trash[index].id);
        trash.splice(index, 1);
      }
    }

    // Pages in no list go back under the parent they remember, or the root.
    const place = (id, parent) => {
      parentOf.set(id, parent);
      if (!lists.has(parent)) lists.set(parent, []);
      lists.get(parent).push(id);
    };
    for (const id of Object.keys(pages)) {
      if (!isTreePage(id) || parentOf.has(id) || trashed.has(id)) continue;
      const remembered = pages[id].parentId;
      const top = sectionIds.has(pages[id].section) ? pages[id].section : ROOT;
      place(id, isTreePage(remembered) && remembered !== id ? remembered : top);
      repairs.push(`Page ${id} was missing from the tree and was put back.`);
    }

    // Break cycles: every page must reach the root or a trashed page.
    const reachesTop = (start) => {
      const seen = new Set();
      let current = start;
      while (!isTop(current) && !trashed.has(current)) {
        if (seen.has(current)) return false;
        seen.add(current);
        current = parentOf.get(current);
        if (current === undefined) return false;
      }
      return true;
    };
    for (const id of Object.keys(pages)) {
      if (!isTreePage(id) || trashed.has(id) || reachesTop(id)) continue;
      const parent = parentOf.get(id);
      lists.set(parent, lists.get(parent).filter((child) => child !== id));
      place(id, ROOT);
      repairs.push(`Page ${id} was inside its own sub-pages; it moved to the top.`);
    }

    // Journal pages live outside the tree, one per day.
    const journal = {};
    const rawJournal = isObject(raw.journal) ? raw.journal : {};
    for (const date of Object.keys(rawJournal)) {
      const id = rawJournal[date];
      if (!isDate(date) || !has(pages, id) || pages[id].kind !== "journal" || pages[id].date !== date) {
        repairs.push("A journal entry that didn't match a journal page was dropped.");
        continue;
      }
      if (!trashed.has(id)) journal[date] = id;
    }
    for (const id of Object.keys(pages)) {
      const page = pages[id];
      if (page.kind !== "journal" || trashed.has(id) || journal[page.date] === id) continue;
      if (!has(journal, page.date)) {
        journal[page.date] = id;
        repairs.push(`Journal page ${id} was missing from the journal and was put back.`);
      } else {
        // Two pages for one day: the second is kept as an ordinary page.
        page.kind = "page";
        delete page.date;
        place(id, ROOT);
        repairs.push(`Journal page ${id} shared its day with another; it became an ordinary page.`);
      }
    }

    // Order lists, dropping empty ones (except the root's).
    const order = { [ROOT]: lists.get(ROOT) || [] };
    for (const [key, list] of lists) {
      if (key !== ROOT && (list.length || sectionIds.has(key))) order[key] = list;
    }

    // Every page records its parent and whether it tops a trashed branch, so
    // the tree can be rebuilt from the pages alone.
    for (const id of Object.keys(pages)) {
      const page = pages[id];
      if (trashed.has(id)) {
        const entry = trash.find((item) => item.id === id);
        page.parentId = entry.parentId;
        page.trashedAt = entry.trashedAt;
        delete page.section;
        if (entry.section) page.section = entry.section;
      } else {
        const parent = parentOf.get(id);
        page.parentId = parent && !isTop(parent) ? parent : null;
        page.trashedAt = null;
        delete page.section;
        if (sectionIds.has(parent)) page.section = parent;
      }
    }

    // The pages whose sub-pages the page list shows. Only a view choice, so
    // one that no longer fits is dropped without a repair note.
    const open = [];
    for (const id of Array.isArray(raw.open) ? raw.open : []) {
      if (isTreePage(id) && !open.includes(id)) open.push(id);
    }

    const notebook = { version, pages, order, sections, favorites: [], journal, trash, open, last: null };
    const grammarLog = cleanGrammarLog(raw.grammarLog, pages, now);
    if (grammarLog) notebook.grammarLog = grammarLog;
    const favoriteSeen = new Set();
    for (const id of Array.isArray(raw.favorites) ? raw.favorites : []) {
      if (!has(pages, id) || favoriteSeen.has(id) || isInTrash(notebook, id)) {
        repairs.push("A favorite that isn't a live page was dropped.");
        continue;
      }
      favoriteSeen.add(id);
      notebook.favorites.push(id);
    }
    // The page open last, with its caret and scroll. Only a view choice too.
    notebook.last = cleanLast(raw.last, notebook);
    return { notebook, repairs };
  }

  // A page without its text: what the notebook file keeps for each page.
  function pageDetails(page) {
    const { doc, ...details } = page;
    return details;
  }

  // ---- Reading ----------------------------------------------------------------

  function getPage(notebook, id) {
    if (!isId(id) || !has(notebook.pages, id)) fail("not-found", "That page doesn't exist.");
    return notebook.pages[id];
  }

  function children(notebook, parentId) {
    return (notebook.order[parentId == null ? ROOT : parentId] || []).slice();
  }

  // The page and everything under it, the page first.
  function branch(notebook, id) {
    const out = [];
    const stack = [id];
    while (stack.length) {
      const current = stack.pop();
      out.push(current);
      const list = notebook.order[current] || [];
      for (let index = list.length - 1; index >= 0; index -= 1) stack.push(list[index]);
    }
    return out;
  }

  // From the top down to the page's parent: the breadcrumb.
  function ancestors(notebook, id) {
    const out = [];
    let current = getPage(notebook, id).parentId;
    const seen = new Set();
    while (current && has(notebook.pages, current) && !seen.has(current)) {
      seen.add(current);
      out.unshift(current);
      if (notebook.trash.some((entry) => entry.id === current)) break;
      current = notebook.pages[current].parentId;
    }
    return out;
  }

  // In the trash itself, or under a page that is.
  function isInTrash(notebook, id) {
    const trashed = new Set(notebook.trash.map((entry) => entry.id));
    let current = id;
    const seen = new Set();
    while (current && has(notebook.pages, current) && !seen.has(current)) {
      if (trashed.has(current)) return true;
      seen.add(current);
      current = notebook.pages[current].parentId;
    }
    return false;
  }

  // A page Skoura made for Grammar's old log, or any page inside one.
  function inGrammarLog(notebook, id) {
    let current = id;
    const seen = new Set();
    while (current && has(notebook.pages, current) && !seen.has(current)) {
      if (typeof notebook.pages[current].origin === "string") return true;
      seen.add(current);
      current = notebook.pages[current].parentId;
    }
    return false;
  }

  // The page about one thing in Skoura: the page whose Lesson property links
  // to it (a lesson, kanji, word or book), out of the trash, the most
  // recently edited when there are several. null when there is none.
  function pageFor(notebook, ref) {
    if (!ref || typeof ref.type !== "string" || ref.id == null) return null;
    const id = String(ref.id);
    let best = null;
    for (const [pageId, page] of Object.entries(notebook.pages)) {
      const lesson = page.links?.lesson;
      if (page.kind !== "page" || !lesson || lesson.type !== ref.type || String(lesson.id) !== id) continue;
      // A page in the Grammar log names the lesson that teaches its
      // pattern, but it is about the pattern, not the lesson's own page.
      if (inGrammarLog(notebook, pageId)) continue;
      if (isInTrash(notebook, pageId)) continue;
      if (!best || page.editedAt > notebook.pages[best].editedAt) best = pageId;
    }
    return best;
  }

  // Newest first, as the Trash view lists them.
  function trashList(notebook) {
    return notebook.trash.slice().sort((left, right) => right.trashedAt - left.trashedAt);
  }

  function plans(notebook) {
    return Object.keys(notebook.pages)
      .filter((id) => notebook.pages[id].kind === "plan" && !isInTrash(notebook, id));
  }

  function pageCount(notebook) {
    return Object.keys(notebook.pages).length;
  }

  // ---- Changing ---------------------------------------------------------------

  // A new notebook that shares every untouched part with the old one.
  function copy(notebook) {
    return {
      ...notebook,
      pages: { ...notebook.pages },
      order: { ...notebook.order },
      sections: (notebook.sections || []).map((each) => ({ ...each })),
      favorites: notebook.favorites.slice(),
      journal: { ...notebook.journal },
      trash: notebook.trash.slice(),
      open: (notebook.open || []).slice(),
      last: notebook.last ? { ...notebook.last } : null
    };
  }

  function livePage(notebook, id) {
    const page = getPage(notebook, id);
    if (isInTrash(notebook, id)) fail("in-trash", "That page is in the Trash.");
    return page;
  }

  function updatePage(next, id, changes, now) {
    next.pages[id] = { ...next.pages[id], ...changes, editedAt: now };
  }

  function nowOf(options) {
    return Number.isFinite(options?.now) ? options.now : Date.now();
  }

  function checkRoom(notebook, adding) {
    if (pageCount(notebook) + adding > LIMITS.pages) {
      fail("limit", `A notebook holds at most ${LIMITS.pages.toLocaleString("en")} pages.`);
    }
  }

  function isSection(notebook, id) {
    return (notebook.sections || []).some((each) => each.id === id);
  }

  // Where a page sits: its parent page, its section, or Pages.
  function topKey(page) {
    return page.parentId || page.section || ROOT;
  }

  // A page's place written on the page: under a page, or at the top of a
  // section or of Pages.
  function placed(notebook, page, key) {
    const top = key === ROOT || isSection(notebook, key);
    const out = { ...page, parentId: top ? null : key };
    delete out.section;
    if (top && key !== ROOT) out.section = key;
    return out;
  }

  function parentKey(notebook, parentId) {
    if (parentId == null) return ROOT;
    if (isSection(notebook, parentId)) return parentId;
    const parent = livePage(notebook, parentId);
    if (parent.kind === "journal") fail("journal", "Journal pages can't hold sub-pages.");
    return parentId;
  }

  function insertAt(next, key, id, index) {
    const list = (next.order[key] || []).slice();
    const at = Number.isInteger(index) ? Math.max(0, Math.min(index, list.length)) : list.length;
    list.splice(at, 0, id);
    next.order[key] = list;
    return at;
  }

  function removeFrom(next, key, id) {
    const list = next.order[key] || [];
    const index = list.indexOf(id);
    if (index === -1) return -1;
    const rest = list.slice();
    rest.splice(index, 1);
    if (rest.length || key === ROOT || isSection(next, key)) next.order[key] = rest;
    else delete next.order[key];
    return index;
  }

  // Adds a page at a place in the tree (the end of its parent's list unless
  // an index is given). Returns { notebook, id }.
  function addPage(notebook, options = {}) {
    const now = nowOf(options);
    const kind = options.kind || "page";
    if (kind !== "page" && kind !== "plan") fail("bad-input", "Only pages and plans go in the tree.");
    checkRoom(notebook, 1);
    const key = parentKey(notebook, options.parentId);
    const id = options.id === undefined ? newId() : options.id;
    if (!isId(id) || has(notebook.pages, id)) fail("bad-id", "A new page needs a fresh id.");
    const next = copy(notebook);
    const page = {
      id,
      kind,
      title: cleanLine(options.title, LIMITS.titleLength),
      icon: cleanGlyph(options.glyph) ? { glyph: cleanGlyph(options.glyph) } : null,
      links: {},
      tags: [],
      parentId: null,
      trashedAt: null,
      createdAt: now,
      editedAt: now,
      blank: true,
      doc: emptyDoc()
    };
    Object.assign(page, placed(notebook, page, key));
    const lesson = cleanRef(options.lesson);
    if (lesson) page.links.lesson = lesson;
    const origin = kind === "page" ? cleanOrigin(options.origin) : null;
    if (origin) page.origin = origin;
    if (kind === "plan") page.plan = { examDate: null, rows: [], view: "table", sort: null };
    next.pages[id] = page;
    insertAt(next, key, id, options.index);
    return { notebook: next, id };
  }

  function rename(notebook, id, title, options) {
    livePage(notebook, id);
    const next = copy(notebook);
    updatePage(next, id, { title: cleanLine(title, LIMITS.titleLength) }, nowOf(options));
    return next;
  }

  // value: one letter or number ("て"), an icon ({ symbol: "star" }), or
  // null to clear it: the page then shows its title's first character.
  function setIcon(notebook, id, value, options) {
    livePage(notebook, id);
    let icon = null;
    if (value != null) {
      icon = typeof value === "string" ? (cleanGlyph(value) ? { glyph: cleanGlyph(value) } : null) : cleanIcon(value);
      if (!icon) fail("bad-input", "A page icon is one letter, kana, kanji or number, or one of Skoura's icons.");
    }
    const next = copy(notebook);
    updatePage(next, id, { icon }, nowOf(options));
    return next;
  }

  function setTags(notebook, id, tags, options) {
    livePage(notebook, id);
    if (!Array.isArray(tags)) fail("bad-input", "Tags come as a list.");
    if (tags.length > LIMITS.tagsPerPage) fail("limit", `A page holds at most ${LIMITS.tagsPerPage} tags.`);
    const next = copy(notebook);
    updatePage(next, id, { tags: cleanTags(tags) }, nowOf(options));
    return next;
  }

  // The page's Lesson property: a link to the Skoura lesson (or word, kanji,
  // book…) it is about. null removes it.
  function setLesson(notebook, id, ref, options) {
    livePage(notebook, id);
    const links = { ...notebook.pages[id].links };
    if (ref == null) delete links.lesson;
    else {
      const clean = cleanRef(ref);
      if (!clean) fail("bad-input", "That isn't a Skoura link.");
      links.lesson = clean;
    }
    const next = copy(notebook);
    updatePage(next, id, { links }, nowOf(options));
    return next;
  }

  function setDoc(notebook, id, doc, options) {
    livePage(notebook, id);
    // Written out once, for both checks (or given, already written): a long
    // page is saved while the learner may still be typing.
    let text = typeof options?.text === "string" ? options.text : null;
    if (text === null && isObject(doc) && doc.type === "doc" && (!has(doc, "content") || Array.isArray(doc.content))) {
      try {
        text = JSON.stringify(doc);
      } catch {
        text = null;
      }
    }
    if (typeof text !== "string" || !isObject(doc) || doc.type !== "doc") fail("bad-input", "A page's text must be an editor document.");
    // No character takes more than 3 bytes, so a short text needs no count.
    if (text.length * 3 > LIMITS.docBytes && bytesOf(text) > LIMITS.docBytes) fail("limit", "This page is too long to save. Split it into sub-pages.");
    const next = copy(notebook);
    updatePage(next, id, { doc }, nowOf(options));
    return next;
  }

  // Moves a page (with its sub-pages) to a parent and index. A page can't go
  // inside itself or its own sub-pages. Moving doesn't count as editing.
  function move(notebook, id, parentId, index) {
    const page = livePage(notebook, id);
    if (page.kind === "journal") fail("journal", "Journal pages stay in the journal.");
    const key = parentKey(notebook, parentId);
    if (key !== ROOT && branch(notebook, id).includes(key)) {
      fail("into-itself", "A page can't go inside itself or its own sub-pages.");
    }
    const next = copy(notebook);
    removeFrom(next, topKey(page), id);
    insertAt(next, key, id, index);
    next.pages[id] = placed(next, page, key);
    return next;
  }

  // Moves several pages (each with its sub-pages) together, in the order
  // given, to a parent page, a section or Pages (parent: an id or null),
  // just before or after one of the pages already there (before / after),
  // or at the end. A page whose parent page is also moving goes with it.
  // Moving into any moved page, or next to one, changes nothing.
  function place(notebook, ids, { parent = null, before = null, after = null } = {}) {
    const key = parentKey(notebook, parent);
    const moving = [];
    for (const id of ids) {
      const page = livePage(notebook, id);
      if (page.kind === "journal") fail("journal", "Journal pages stay in the journal.");
      if (!moving.includes(id)) moving.push(id);
    }
    const all = new Set(moving);
    const tops = moving.filter((id) => !ancestors(notebook, id).some((above) => all.has(above)));
    const inside = new Set(tops.flatMap((id) => branch(notebook, id)));
    if (key !== ROOT && inside.has(key)) fail("into-itself", "A page can't go inside itself or its own sub-pages.");
    const anchor = before || after;
    if (anchor && inside.has(anchor)) return notebook;
    if (!tops.length) return notebook;
    const next = copy(notebook);
    for (const id of tops) removeFrom(next, topKey(notebook.pages[id]), id);
    const list = next.order[key] || [];
    let index = list.length;
    if (anchor) {
      const at = list.indexOf(anchor);
      if (at === -1) fail("not-found", "That place isn't in the list any more.");
      index = before ? at : at + 1;
    }
    tops.forEach((id, offset) => {
      insertAt(next, key, id, index + offset);
      next.pages[id] = placed(next, notebook.pages[id], key);
    });
    return next;
  }

  // ---- Sections -----------------------------------------------------------------
  //
  // The learner's own groups of pages, named as they like, under Pages.

  function addSection(notebook, name, options = {}) {
    const sections = notebook.sections || [];
    if (sections.length >= LIMITS.sections) fail("limit", `Notes holds at most ${LIMITS.sections} sections.`);
    const id = options.id === undefined ? newId() : options.id;
    if (!isId(id) || has(notebook.pages, id) || isSection(notebook, id)) fail("bad-id", "A new section needs a fresh id.");
    const next = copy(notebook);
    next.sections.push({ id, name: cleanLine(name, LIMITS.sectionName) || "Untitled section" });
    next.order[id] = [];
    return { notebook: next, id };
  }

  function renameSection(notebook, id, name) {
    if (!isSection(notebook, id)) fail("not-found", "That section doesn't exist.");
    const next = copy(notebook);
    next.sections = next.sections.map((each) => (each.id === id
      ? { ...each, name: cleanLine(name, LIMITS.sectionName) || "Untitled section" } : each));
    return next;
  }

  // One step up (-1) or down (1) among the sections.
  function shiftSection(notebook, id, step) {
    const index = (notebook.sections || []).findIndex((each) => each.id === id);
    if (index === -1) fail("not-found", "That section doesn't exist.");
    const to = index + step;
    if (to < 0 || to >= notebook.sections.length) return notebook;
    const next = copy(notebook);
    const [moved] = next.sections.splice(index, 1);
    next.sections.splice(to, 0, moved);
    return next;
  }

  // The section goes; its pages go to the end of Pages, in their order.
  // Pages in the Trash that came from it go back to Pages when restored.
  function removeSection(notebook, id) {
    if (!isSection(notebook, id)) fail("not-found", "That section doesn't exist.");
    const next = copy(notebook);
    const pages = notebook.order[id] || [];
    next.sections = next.sections.filter((each) => each.id !== id);
    delete next.order[id];
    next.order[ROOT] = [...(next.order[ROOT] || []), ...pages];
    for (const page of pages) next.pages[page] = placed(next, next.pages[page], ROOT);
    next.trash = next.trash.map((entry) => {
      if (entry.section !== id) return entry;
      // It comes back at the end of Pages.
      const { section, ...rest } = entry;
      return { ...rest, index: next.order[ROOT].length };
    });
    for (const entry of next.trash) {
      if (next.pages[entry.id]?.section === id) next.pages[entry.id] = placed(next, next.pages[entry.id], ROOT);
    }
    return next;
  }

  function setFavorite(notebook, id, on) {
    livePage(notebook, id);
    const next = copy(notebook);
    next.favorites = notebook.favorites.filter((item) => item !== id);
    if (on) next.favorites.push(id);
    return next;
  }

  // Shows or hides a page's sub-pages in the page list. Not an edit.
  function setOpen(notebook, id, on) {
    livePage(notebook, id);
    const next = copy(notebook);
    next.open = next.open.filter((item) => item !== id);
    if (on) next.open.push(id);
    return next;
  }

  // The page the learner had open last, and where in it: the caret (anchor
  // and head, positions in its text) and how far down it was scrolled. Not an
  // edit. null forgets it.
  function setLast(notebook, view) {
    const next = copy(notebook);
    if (view == null) {
      next.last = null;
      return next;
    }
    livePage(notebook, view.id);
    next.last = cleanLast(view, notebook);
    return next;
  }

  // Moves a page and its sub-pages to the Trash. Its place is kept so Restore
  // can put it back. Favorites inside it are dropped. The Trash never empties
  // itself.
  function trash(notebook, id, options) {
    const page = livePage(notebook, id);
    const now = nowOf(options);
    const next = copy(notebook);
    let index = 0;
    if (page.kind === "journal") delete next.journal[page.date];
    else index = removeFrom(next, topKey(page), id);
    const gone = new Set(branch(notebook, id));
    next.favorites = notebook.favorites.filter((item) => !gone.has(item));
    const entry = { id, trashedAt: now, parentId: page.parentId, index: Math.max(0, index) };
    if (!page.parentId && page.section) entry.section = page.section;
    next.trash.push(entry);
    next.pages[id] = { ...page, trashedAt: now };
    return next;
  }

  // Back to its old place, or the top if that place is gone or in the Trash.
  // A journal page goes back to its day, unless that day has a new page.
  function restore(notebook, id) {
    const entry = notebook.trash.find((item) => item.id === id);
    if (!entry) fail("not-in-trash", "That page isn't in the Trash.");
    const page = notebook.pages[id];
    const next = copy(notebook);
    next.trash = notebook.trash.filter((item) => item.id !== id);
    if (page.kind === "journal" && !has(notebook.journal, page.date)) {
      next.journal[page.date] = id;
      next.pages[id] = { ...page, trashedAt: null };
      return next;
    }
    const restored = { ...page, trashedAt: null };
    if (restored.kind === "journal") {
      restored.kind = "page";
      delete restored.date;
    }
    let key = ROOT;
    let index;
    if (page.kind !== "journal" && entry.parentId == null) {
      if (entry.section && isSection(next, entry.section)) key = entry.section;
      index = entry.index;
    } else if (entry.parentId && has(next.pages, entry.parentId) && next.pages[entry.parentId].kind !== "journal"
      && !isInTrash(next, entry.parentId)) {
      key = entry.parentId;
      index = entry.index;
    }
    next.pages[id] = placed(next, restored, key);
    insertAt(next, key, id, index);
    return next;
  }

  // Only from the Trash, and only on the learner's word: the page and every
  // sub-page under it are gone for good. Returns { notebook, ids } so the
  // store can delete their files.
  function deleteForever(notebook, id) {
    if (!notebook.trash.some((item) => item.id === id)) {
      fail("not-in-trash", "Only pages in the Trash can be deleted forever.");
    }
    const ids = branch(notebook, id);
    const gone = new Set(ids);
    const next = copy(notebook);
    next.trash = notebook.trash.filter((item) => !gone.has(item.id));
    next.favorites = notebook.favorites.filter((item) => !gone.has(item));
    next.open = next.open.filter((item) => !gone.has(item));
    if (next.last && gone.has(next.last.id)) next.last = null;
    for (const item of ids) {
      delete next.pages[item];
      delete next.order[item];
    }
    for (const date of Object.keys(next.journal)) {
      if (gone.has(next.journal[date])) delete next.journal[date];
    }
    // Sub-pages trashed on their own earlier stay in the Trash; with their
    // old parent gone they restore to the top.
    return { notebook: next, ids };
  }

  // A copy of the page and its sub-pages, placed just after it. Returns
  // { notebook, id, ids } (the new top page and every new page).
  function duplicate(notebook, id, options = {}) {
    const page = livePage(notebook, id);
    if (page.kind === "journal") fail("journal", "Journal pages can't be duplicated.");
    const source = branch(notebook, id);
    checkRoom(notebook, source.length);
    const now = nowOf(options);
    const makeId = options.newId || newId;
    const map = new Map();
    for (const item of source) {
      const fresh = makeId();
      if (!isId(fresh) || has(notebook.pages, fresh) || [...map.values()].includes(fresh)) {
        fail("bad-id", "A copied page needs a fresh id.");
      }
      map.set(item, fresh);
    }
    const next = copy(notebook);
    for (const item of source) {
      const original = notebook.pages[item];
      const clone = JSON.parse(JSON.stringify(original));
      clone.id = map.get(item);
      clone.parentId = item === id ? original.parentId : map.get(original.parentId);
      clone.createdAt = now;
      clone.editedAt = now;
      clone.trashedAt = null;
      // A copy is the learner's own page, not the one Skoura made.
      delete clone.origin;
      if (item === id) clone.title = cleanLine(`${original.title || "Untitled"} (copy)`, LIMITS.titleLength);
      if (clone.plan) clone.plan.rows = clone.plan.rows.map((row) => ({ ...row, id: makeId() }));
      next.pages[clone.id] = clone;
      const kids = notebook.order[item];
      if (kids?.length) next.order[clone.id] = kids.map((kid) => map.get(kid));
    }
    const key = topKey(page);
    insertAt(next, key, map.get(id), (notebook.order[key] || []).indexOf(id) + 1);
    return { notebook: next, id: map.get(id), ids: [...map.values()] };
  }

  // ---- Study plans --------------------------------------------------------------
  //
  // A plan is a page whose details hold a table of tasks: each row
  // { id, task, section, due, status, ref }. Every change below is an edit
  // of the plan page (its "edited" time moves).

  function livePlan(notebook, id) {
    const page = livePage(notebook, id);
    if (page.kind !== "plan") fail("not-a-plan", "That page isn't a study plan.");
    return page;
  }

  function withPlan(notebook, id, change, options) {
    const page = livePlan(notebook, id);
    const plan = { ...page.plan, rows: page.plan.rows.slice() };
    const result = change(plan);
    const next = copy(notebook);
    updatePage(next, id, { plan }, nowOf(options));
    return { next, result };
  }

  function rowIndex(plan, rowId) {
    const index = plan.rows.findIndex((row) => row.id === rowId);
    if (index < 0) fail("not-found", "That task isn't in this plan.");
    return index;
  }

  // One task's fields, checked: anything left out keeps `base`'s value.
  function cleanTask(fields, base) {
    const row = { ...base };
    if (!isObject(fields)) fail("bad-input", "A task's changes come as an object.");
    if (has(fields, "task")) row.task = cleanLine(fields.task, LIMITS.taskLength);
    if (has(fields, "section")) {
      if (fields.section !== null && !PLAN_SECTIONS.includes(fields.section)) fail("bad-input", "That isn't one of Skoura's sections.");
      row.section = fields.section;
    }
    if (has(fields, "due")) {
      if (fields.due !== null && !isDate(fields.due)) fail("bad-input", "A due date must be a real day written yyyy-mm-dd.");
      row.due = fields.due;
    }
    if (has(fields, "status")) {
      if (!PLAN_STATUSES.includes(fields.status)) fail("bad-input", "A task is To do, Doing or Done.");
      row.status = fields.status;
    }
    if (has(fields, "ref")) {
      const ref = fields.ref === null ? null : cleanRef(fields.ref);
      if (fields.ref !== null && !ref) fail("bad-input", "That isn't a Skoura link.");
      row.ref = ref;
    }
    return row;
  }

  function setExamDate(notebook, id, date, options) {
    if (date !== null && !isDate(date)) fail("bad-input", "An exam date must be a real day written yyyy-mm-dd.");
    return withPlan(notebook, id, (plan) => { plan.examDate = date; }, options).next;
  }

  // view: "table" | "board" | "calendar"; sort: null | "due" | "status".
  // How the plan is shown, not an edit of it.
  function setPlanView(notebook, id, { view, sort } = {}) {
    const page = livePlan(notebook, id);
    const plan = { ...page.plan };
    if (view !== undefined) {
      if (!PLAN_VIEWS.includes(view)) fail("bad-input", "A plan shows as a table, a board or a calendar.");
      plan.view = view;
    }
    if (sort !== undefined) {
      if (sort !== null && !PLAN_SORTS.includes(sort)) fail("bad-input", "A plan sorts by due date or status.");
      plan.sort = sort;
    }
    const next = copy(notebook);
    next.pages[id] = { ...page, plan };
    return next;
  }

  // Adds a task at `index` (the end by default). Returns { notebook, rowId }.
  function addTask(notebook, id, fields = {}, options = {}) {
    const page = livePlan(notebook, id);
    if (page.plan.rows.length >= LIMITS.planRows) fail("limit", `A study plan holds at most ${LIMITS.planRows.toLocaleString("en")} tasks.`);
    const rowId = options.id === undefined ? newId() : options.id;
    if (!isId(rowId) || page.plan.rows.some((row) => row.id === rowId)) fail("bad-id", "A new task needs a fresh id.");
    const row = cleanTask(fields, { id: rowId, task: "", section: null, due: null, status: "todo", ref: null });
    const { next } = withPlan(notebook, id, (plan) => {
      const at = Number.isInteger(options.index) ? Math.max(0, Math.min(options.index, plan.rows.length)) : plan.rows.length;
      plan.rows.splice(at, 0, row);
    }, options);
    return { notebook: next, rowId };
  }

  function updateTask(notebook, id, rowId, fields, options) {
    return withPlan(notebook, id, (plan) => {
      const index = rowIndex(plan, rowId);
      plan.rows[index] = cleanTask(fields, plan.rows[index]);
    }, options).next;
  }

  // Ticking a task marks it Done; unticking puts it back To do.
  function tickTask(notebook, id, rowId, on, options) {
    return updateTask(notebook, id, rowId, { status: on ? "done" : "todo" }, options);
  }

  // Returns { notebook, row, index }: what restoreTask needs to undo it.
  function removeTask(notebook, id, rowId, options) {
    const { next, result } = withPlan(notebook, id, (plan) => {
      const index = rowIndex(plan, rowId);
      const [row] = plan.rows.splice(index, 1);
      return { row, index };
    }, options);
    return { notebook: next, ...result };
  }

  // Puts a removed task back where it was (or at the end).
  function restoreTask(notebook, id, row, index, options) {
    const page = livePlan(notebook, id);
    if (!isObject(row) || !isId(row.id) || page.plan.rows.some((each) => each.id === row.id)) fail("bad-input", "That task can't come back.");
    return addTask(notebook, id, row, { ...options, id: row.id, index }).notebook;
  }

  // { done, total } for the Progress property.
  function planProgress(plan) {
    const rows = Array.isArray(plan?.rows) ? plan.rows : [];
    return { done: rows.filter((row) => row.status === "done").length, total: rows.length };
  }

  // The rows in the order the table shows them. Sorting never changes the
  // saved order: by due date (no date last), or by status (To do, Doing,
  // Done); ties keep the learner's order.
  function sortedTasks(plan, sort = plan?.sort) {
    const rows = (Array.isArray(plan?.rows) ? plan.rows : []).map((row, index) => ({ row, index }));
    const statusRank = (row) => PLAN_STATUSES.indexOf(row.status);
    if (sort === "due") rows.sort((a, b) => (a.row.due || "9999").localeCompare(b.row.due || "9999") || a.index - b.index);
    else if (sort === "status") rows.sort((a, b) => statusRank(a.row) - statusRank(b.row) || a.index - b.index);
    return rows.map((each) => each.row);
  }

  // The journal page for a day, made if there isn't one yet. Returns
  // { notebook, id, created }. The view decides when a new day's page is
  // kept (once something is written in it).
  function journalPage(notebook, date, options = {}) {
    const title = journalTitle(date);
    if (has(notebook.journal, date)) return { notebook, id: notebook.journal[date], created: false };
    checkRoom(notebook, 1);
    const now = nowOf(options);
    const id = options.id === undefined ? newId() : options.id;
    if (!isId(id) || has(notebook.pages, id)) fail("bad-id", "A new page needs a fresh id.");
    const next = copy(notebook);
    next.pages[id] = {
      id,
      kind: "journal",
      date,
      title,
      icon: null,
      links: {},
      tags: [],
      parentId: null,
      trashedAt: null,
      createdAt: now,
      editedAt: now,
      doc: emptyDoc()
    };
    next.journal[date] = id;
    return { notebook: next, id, created: true };
  }

  return Object.freeze({
    VERSION,
    LIMITS,
    KINDS,
    REF_TYPES,
    PLAN_VIEWS,
    PLAN_STATUSES,
    PLAN_SECTIONS,
    PLAN_SORTS,
    ID_PATTERN,
    DEFAULT_GLYPH,
    NotesModelError,
    newId,
    isId,
    isDate,
    journalTitle,
    weekdayKanji,
    isGlyph,
    iconSymbol,
    iconGlyph,
    emptyDoc,
    isBlank,
    isDoc,
    docBytes,
    notebookBytes,
    createNotebook,
    normalisePage,
    normaliseNotebook,
    pageDetails,
    getPage,
    children,
    branch,
    ancestors,
    isInTrash,
    inGrammarLog,
    pageFor,
    trashList,
    plans,
    pageCount,
    addPage,
    rename,
    setIcon,
    setTags,
    setLesson,
    setDoc,
    move,
    place,
    isSection,
    topKey,
    addSection,
    renameSection,
    shiftSection,
    removeSection,
    setFavorite,
    setOpen,
    setLast,
    trash,
    restore,
    deleteForever,
    duplicate,
    journalPage,
    setExamDate,
    setPlanView,
    addTask,
    updateTask,
    tickTask,
    removeTask,
    restoreTask,
    planProgress,
    sortedTasks
  });
});
