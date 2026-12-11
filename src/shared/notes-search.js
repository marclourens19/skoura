(function initNotesSearch(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.NotesSearch = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // Search over the notes: titles, the text of every page, the furigana
  // readings in it, and a study plan's tasks.
  //
  // Matching is Japanese-aware. Both the text and what is typed are folded
  // the same way, one character at a time:
  //   - NFKC: full-width and half-width are the same (Ａ = A, ｶﾞ = ガ);
  //   - lower case;
  //   - katakana are hiragana (カ = か);
  //   - small kana are their big kana (ゃ = や, っ = つ);
  //   - a long-vowel mark is its vowel (コーヒー = こおひい), and the
  //     long vowels written with う after an o-sound and い after an e-sound
  //     are the same (こうひい = こおひい, けいき = けえき).
  // Each folded character remembers where it came from in the text as
  // shown, so a match is highlighted there, even one found in a reading
  // (its kanji are highlighted then).
  //
  //   const index = NotesSearch.createIndex();
  //   index.set(id, doc)      a page's text, whenever it is loaded or saved
  //   index.remove(id)
  //   index.search(notebook, query, { skip, limit }) -> [result]
  //     result: { id, group: "pages" | "journal" | "plans", title, marks,
  //               snippet: { text, marks } | null }
  //     marks are [from, to) ranges in title or snippet text.

  const SMALL = Object.freeze({
    "ぁ": "あ", "ぃ": "い", "ぅ": "う", "ぇ": "え", "ぉ": "お", "っ": "つ", "ゃ": "や", "ゅ": "ゆ", "ょ": "よ", "ゎ": "わ", "ゕ": "か", "ゖ": "け"
  });
  const ROWS = Object.freeze({
    あ: "あかさたなはまやらわがざだばぱ",
    い: "いきしちにひみりぎじぢびぴ",
    う: "うくすつぬふむゆるぐずづぶぷ",
    え: "えけせてねへめれげぜでべぺ",
    お: "おこそとのほもよろをごぞどぼぽ"
  });
  const VOWEL = new Map();
  for (const [vowel, row] of Object.entries(ROWS)) for (const kana of row) VOWEL.set(kana, vowel);
  const LONG_MARKS = new Set(["ー", "〜", "～"]);
  const COMBINING = new Set(["゙", "゚"]);
  const SNIPPET_BEFORE = 28;
  const SNIPPET_LENGTH = 110;
  const GROUPS = Object.freeze(["pages", "journal", "plans"]);
  const PER_GROUP = 20;

  // A character on its own: width, case, katakana and small kana undone.
  // Kept, as the same few characters come again and again.
  const BASIC = new Map();
  function basic(char) {
    let pieces = BASIC.get(char);
    if (pieces) return pieces;
    pieces = Array.from(char.normalize("NFKC").toLowerCase(), (piece) => {
      const code = piece.codePointAt(0);
      if (code >= 0x30a1 && code <= 0x30f6) piece = String.fromCodePoint(code - 0x60);
      return SMALL[piece] || piece;
    });
    if (BASIC.size < 20000) BASIC.set(char, pieces);
    return pieces;
  }

  // One shown character, folded: what it becomes, given the folded text so
  // far (for long vowels and voiced marks).
  function pushFolded(out, origins, char, origin) {
    // Plain letters, numbers and marks: only their case changes.
    if (char.length === 1 && char.charCodeAt(0) < 0x80) {
      out.push(char >= "A" && char <= "Z" ? char.toLowerCase() : char);
      origins.push(origin);
      return;
    }
    for (let piece of basic(char)) {
      if (COMBINING.has(piece) && out.length) {
        const joined = (out[out.length - 1] + piece).normalize("NFC");
        if (joined.length === 1) out[out.length - 1] = joined;
        continue;
      }
      const before = VOWEL.get(out[out.length - 1]);
      if (LONG_MARKS.has(piece)) {
        if (!before) continue;
        piece = before;
      } else if ((piece === "う" && before === "お") || (piece === "い" && before === "え")) {
        piece = before;
      }
      out.push(piece);
      origins.push(origin);
    }
  }

  // A string folded, with each folded character's place in the original.
  function foldMapped(text, start = 0) {
    const out = [];
    const origins = [];
    let at = start;
    for (const char of String(text || "")) {
      pushFolded(out, origins, char, at);
      at += char.length;
    }
    return { text: out.join(""), origins };
  }

  function fold(text) {
    return foldMapped(text).text;
  }

  // What is typed: folded words, the empty ones left out.
  function words(query) {
    return String(query || "").split(/\s+/).map(fold).filter(Boolean);
  }

  // ---- A page's text ----------------------------------------------------------
  //
  // The text as shown (blocks run on with a space; a furigana's kanji; a
  // Skoura link's name) and two folded views of it: as shown, and with each
  // reading in place of its kanji.

  function prepare(doc) {
    const reader = pageReader();
    reader.walk(doc);
    return reader.done();
  }

  // The same, a long page read a few hundred blocks at a time, giving the
  // page back in between: for building the index while the learner works.
  async function prepareInSteps(doc, step = 400) {
    const reader = pageReader();
    const blocks = doc && typeof doc === "object" && doc.type === "doc" && Array.isArray(doc.content) ? doc.content : null;
    if (!blocks || blocks.length <= step) {
      reader.walk(doc);
      return reader.done();
    }
    for (let at = 0; at < blocks.length; at += 1) {
      reader.walk(blocks[at]);
      if (at % step === step - 1) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return reader.done();
  }

  function pageReader() {
    // The shown text is kept in pieces and joined once: adding to one long
    // string and asking how it ends would copy it again and again.
    const pieces = [];
    let length = 0;
    let last = "";
    const plain = { out: [], origins: [] };
    const read = { out: [], origins: [] };
    const put = (char) => {
      pieces.push(char);
      length += char.length;
      last = char;
    };
    const add = (text) => {
      for (const char of text) {
        pushFolded(plain.out, plain.origins, char, length);
        pushFolded(read.out, read.origins, char, length);
        put(char);
      }
    };
    const gap = () => {
      if (length && last !== " ") add(" ");
    };
    const walk = (node) => {
      if (!node || typeof node !== "object") return;
      if (node.type === "text") return add(String(node.text || "").replace(/\s+/g, " "));
      if (node.type === "hard_break") return gap();
      if (node.type === "skoura_link") return add(String(node.attrs?.ref?.label || ""));
      if (node.type === "ruby") {
        const from = length;
        const base = [];
        const collect = (inner) => {
          if (inner?.type === "text") base.push(String(inner.text || ""));
          (Array.isArray(inner?.content) ? inner.content : []).forEach(collect);
        };
        collect(node);
        for (const char of base.join("")) {
          pushFolded(plain.out, plain.origins, char, length);
          put(char);
        }
        const reading = String(node.attrs?.rt || "") || base.join("");
        for (const char of reading) pushFolded(read.out, read.origins, char, from);
        return;
      }
      (Array.isArray(node.content) ? node.content : []).forEach(walk);
      if (node.type !== "doc") gap();
    };
    const done = () => ({
      shown: pieces.join("").trimEnd(),
      views: [
        { text: plain.out.join(""), origins: plain.origins },
        { text: read.out.join(""), origins: read.origins }
      ]
    });
    return { walk, done };
  }

  // A plan's tasks as text: each task on its own, run on with " · ".
  function planText(plan) {
    const rows = Array.isArray(plan?.rows) ? plan.rows : [];
    const shown = rows.map((row) => String(row?.task || "")).filter(Boolean).join(" · ");
    const view = foldMapped(shown);
    return { shown, views: [view] };
  }

  // Where a word falls in a view, as a range of the shown text.
  function findIn(view, word, shownLength) {
    const at = view.text.indexOf(word);
    if (at < 0) return null;
    const from = view.origins[at];
    const lastOrigin = view.origins[at + word.length - 1];
    const nextOrigin = view.origins[at + word.length];
    let to = nextOrigin !== undefined && nextOrigin > lastOrigin ? nextOrigin : lastOrigin + 1;
    // A reading's match covers its whole kanji: up to the next shown place.
    if (to <= from) to = Math.min(shownLength, from + 1);
    return [from, Math.min(shownLength, to)];
  }

  function findAll(prepared, word) {
    for (const view of prepared.views) {
      const range = findIn(view, word, prepared.shown.length);
      if (range) return range;
    }
    return null;
  }

  // The part of the text around the first match, with the matches in it.
  function snippet(shown, ranges) {
    if (!ranges.length) return null;
    const first = Math.min(...ranges.map(([from]) => from));
    // From a little before the match; a text that fits is shown whole.
    let start = Math.max(0, Math.min(first - SNIPPET_BEFORE, shown.length - SNIPPET_LENGTH));
    if (start > 0) {
      const space = shown.lastIndexOf(" ", first);
      if (space >= start - 10 && space < first) start = space + 1;
    }
    const end = Math.min(shown.length, start + SNIPPET_LENGTH);
    const lead = start > 0 ? "…" : "";
    const text = `${lead}${shown.slice(start, end)}${end < shown.length ? "…" : ""}`;
    const marks = ranges
      .filter(([from, to]) => from >= start && to <= end)
      .map(([from, to]) => [from - start + lead.length, to - start + lead.length]);
    return { text, marks: merge(marks) };
  }

  // A page found by its title shows how its text starts.
  function opening(shown) {
    if (!shown) return null;
    return { text: shown.length > SNIPPET_LENGTH ? `${shown.slice(0, SNIPPET_LENGTH).trimEnd()}…` : shown, marks: [] };
  }

  function merge(ranges) {
    const sorted = ranges.slice().sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const range of sorted) {
      const last = out[out.length - 1];
      if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
      else out.push(range.slice());
    }
    return out;
  }

  function groupOf(page) {
    if (page.kind === "journal") return "journal";
    if (page.kind === "plan") return "plans";
    return "pages";
  }

  function createIndex() {
    const texts = new Map();
    // Pages changed by typing, read in only when a search needs them, so a
    // save never waits on a long page being folded.
    const later = new Map();

    // { later: true } keeps the page as it is and reads it at the next search.
    // Each change to a page's entry, so a page read in steps is kept only
    // when nothing changed it meanwhile.
    const changes = new Map();
    const changed = (id) => changes.set(id, (changes.get(id) || 0) + 1);

    function set(id, doc, { later: wait = false } = {}) {
      changed(id);
      if (wait) {
        later.set(id, doc);
        return;
      }
      later.delete(id);
      texts.set(id, prepare(doc));
    }

    // Reads a page in steps; false when it changed meanwhile and was kept
    // as that change left it.
    async function setInSteps(id, doc) {
      changed(id);
      const mine = changes.get(id);
      const prepared = await prepareInSteps(doc);
      if (changes.get(id) !== mine) return false;
      later.delete(id);
      texts.set(id, prepared);
      return true;
    }

    function textOf(id) {
      if (later.has(id)) {
        texts.set(id, prepare(later.get(id)));
        later.delete(id);
      }
      return texts.get(id) || null;
    }

    function remove(id) {
      changed(id);
      texts.delete(id);
      later.delete(id);
    }

    // titleOf(page) -> the title as shown (a journal day's date, say).
    function search(notebook, query, { skip = null, limit = PER_GROUP, titleOf = (page) => page.title || "Untitled" } = {}) {
      const wanted = words(query);
      if (!wanted.length || !notebook?.pages) return [];
      const trashed = new Set((notebook.trash || []).map((entry) => entry.id));
      const inTrash = (page) => page.trashedAt || trashed.has(page.id);
      const found = [];
      for (const [id, page] of Object.entries(notebook.pages)) {
        if (id === skip || inTrash(page) || (page.parentId && isUnderTrash(notebook, page, trashed))) continue;
        const title = titleOf(page);
        const titleText = { shown: title, views: [foldMapped(title)] };
        const body = page.kind === "plan" ? planText(page.plan) : textOf(id);
        const titleMarks = [];
        const bodyMarks = [];
        let all = true;
        for (const word of wanted) {
          const inTitle = findAll(titleText, word);
          const inBody = body ? findAll(body, word) : null;
          if (!inTitle && !inBody) {
            all = false;
            break;
          }
          if (inTitle) titleMarks.push(inTitle);
          if (inBody) bodyMarks.push(inBody);
        }
        if (!all) continue;
        const titleFolded = titleText.views[0].text;
        const score = (titleMarks.length ? 100 : 0) + (titleFolded.startsWith(wanted[0]) ? 50 : 0) + (titleFolded === wanted.join(" ") ? 50 : 0);
        found.push({
          id,
          group: groupOf(page),
          title,
          marks: merge(titleMarks),
          snippet: body ? snippet(body.shown, bodyMarks) || opening(body.shown) : null,
          score,
          editedAt: Number(page.editedAt) || 0
        });
      }
      found.sort((a, b) => b.score - a.score || b.editedAt - a.editedAt);
      const results = [];
      for (const group of GROUPS) {
        results.push(...found.filter((item) => item.group === group).slice(0, limit)
          .map(({ score, editedAt, ...item }) => item));
      }
      return results;
    }

    return Object.freeze({ set, setInSteps, remove, search, has: (id) => texts.has(id) || later.has(id), get size() { return new Set([...texts.keys(), ...later.keys()]).size; } });
  }

  function isUnderTrash(notebook, page, trashed) {
    let parent = page.parentId;
    for (let depth = 0; parent && depth < 200; depth += 1) {
      const above = notebook.pages[parent];
      if (!above) return false;
      if (above.trashedAt || trashed.has(parent)) return true;
      parent = above.parentId;
    }
    return false;
  }

  return Object.freeze({ fold, words, prepare, prepareInSteps, createIndex, GROUPS });
});
