(function exposeSkouraLinks(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SkouraLinks = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createSkouraLinks() {
  "use strict";

  // The things in Skoura a note can link to, and finding them by what a
  // learner types: English, kana, kanji or romaji. Pure data in, pure data
  // out: Skoura gathers its lessons, kana rows, kanji, words and books
  // (renderer/skoura-refs.js) and builds the catalogue here; Notes searches
  // it and draws its links and cards from it, in Skoura's window or its own.
  //
  // An entry: { type, id, label, hint, terms, card }
  //   type, id  the link's ref ({ type, id, label } in a note)
  //   label     the name it is shown by ("Lesson 45 · Linking Actions with て")
  //   hint      a second, quieter line in the picker
  //   terms     what it is found by, folded (see fold())
  //   card      what its card block shows, for the kinds that have one

  const TYPES = Object.freeze(["grammar-lesson", "grammar-unit", "grammar-test", "kana-row", "kanji", "word", "book", "exam"]);

  // The picker's groups, in the order they show.
  const GROUPS = Object.freeze([
    Object.freeze({ name: "Lessons", types: Object.freeze(["grammar-lesson"]) }),
    Object.freeze({ name: "Units and tests", types: Object.freeze(["grammar-unit", "grammar-test"]) }),
    Object.freeze({ name: "Kana", types: Object.freeze(["kana-row"]) }),
    Object.freeze({ name: "Kanji", types: Object.freeze(["kanji"]) }),
    Object.freeze({ name: "Words", types: Object.freeze(["word"]) }),
    Object.freeze({ name: "Books", types: Object.freeze(["book"]) }),
    Object.freeze({ name: "Exam", types: Object.freeze(["exam"]) })
  ]);

  // What one of each is called, for "This lesson isn't in Skoura any more".
  const NOUNS = Object.freeze({
    "grammar-lesson": "lesson", "grammar-unit": "unit", "grammar-test": "unit test", "kana-row": "kana row",
    kanji: "kanji", word: "word", book: "book", exam: "exam"
  });

  // Each kind's section icon (assets/icons/<name>.png).
  const ICONS = Object.freeze({
    "grammar-lesson": "grammar", "grammar-unit": "grammar", "grammar-test": "grammar",
    "kana-row": "kana-blitz", kanji: "kanji", word: "vocab", book: "reading", exam: "exam"
  });

  // The card block for each kind that has one.
  const CARDS = Object.freeze({ "grammar-lesson": "lesson_card", word: "word_card", kanji: "kanji_card" });

  const key = (ref) => `${ref?.type}:${ref?.id}`;
  const text = (value) => (typeof value === "string" ? value : "");

  // ---- Lesson markup ---------------------------------------------------------------
  //
  // Lessons write furigana as [漢字|かんじ] and highlight with {…}. parts()
  // gives [{ text, reading }] runs; a run with no reading is plain text.

  function parts(markup) {
    const out = [];
    const source = text(markup).replace(/[{}]/g, "");
    const pattern = /\[([^\]|]+)\|([^\]]+)\]/g;
    let at = 0;
    for (let match = pattern.exec(source); match; match = pattern.exec(source)) {
      if (match.index > at) out.push({ text: source.slice(at, match.index), reading: "" });
      out.push({ text: match[1], reading: match[2] });
      at = match.index + match[0].length;
    }
    if (at < source.length) out.push({ text: source.slice(at), reading: "" });
    return out;
  }

  const plain = (markup) => parts(markup).map((part) => part.text).join("");
  const spoken = (markup) => parts(markup).map((part) => part.reading || part.text).join("");

  // ---- Folding and romaji ------------------------------------------------------------
  //
  // Terms and queries are folded the same way: full-width letters made
  // half-width, lower case, katakana read as hiragana, and spaces, dots and
  // the wave dash dropped, so "テ", "て" and "ｔｅ" meet.

  function fold(value) {
    return text(value).normalize("NFKC").toLowerCase()
      .replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60))
      .replace(/[\s.・·'’"“”〜~\-‐–—()（）「」『』、。,!?！？:：]/g, "");
  }

  const ROMAJI = {
    a: "あ", i: "い", u: "う", e: "え", o: "お",
    ka: "か", ki: "き", ku: "く", ke: "け", ko: "こ", ga: "が", gi: "ぎ", gu: "ぐ", ge: "げ", go: "ご",
    sa: "さ", si: "し", shi: "し", su: "す", se: "せ", so: "そ", za: "ざ", zi: "じ", ji: "じ", zu: "ず", ze: "ぜ", zo: "ぞ",
    ta: "た", ti: "ち", chi: "ち", tu: "つ", tsu: "つ", te: "て", to: "と", da: "だ", di: "ぢ", du: "づ", de: "で", do: "ど",
    na: "な", ni: "に", nu: "ぬ", ne: "ね", no: "の",
    ha: "は", hi: "ひ", hu: "ふ", fu: "ふ", he: "へ", ho: "ほ", ba: "ば", bi: "び", bu: "ぶ", be: "べ", bo: "ぼ",
    pa: "ぱ", pi: "ぴ", pu: "ぷ", pe: "ぺ", po: "ぽ",
    ma: "ま", mi: "み", mu: "む", me: "め", mo: "も", ya: "や", yu: "ゆ", yo: "よ",
    ra: "ら", ri: "り", ru: "る", re: "れ", ro: "ろ", wa: "わ", wo: "を",
    sha: "しゃ", shu: "しゅ", sho: "しょ", cha: "ちゃ", chu: "ちゅ", cho: "ちょ", ja: "じゃ", ju: "じゅ", jo: "じょ",
    tya: "ちゃ", tyu: "ちゅ", tyo: "ちょ", sya: "しゃ", syu: "しゅ", syo: "しょ", zya: "じゃ", zyu: "じゅ", zyo: "じょ"
  };
  for (const [start, kana] of Object.entries({ k: "き", g: "ぎ", n: "に", h: "ひ", b: "び", p: "ぴ", m: "み", r: "り" })) {
    ROMAJI[`${start}ya`] = `${kana}ゃ`;
    ROMAJI[`${start}yu`] = `${kana}ゅ`;
    ROMAJI[`${start}yo`] = `${kana}ょ`;
  }

  // Romaji as hiragana ("tabemasu" → "たべます"), or "" when it isn't romaji.
  function kanaOf(value) {
    const source = text(value).normalize("NFKC").toLowerCase().replace(/[\s'-]/g, "");
    if (!/^[a-z]+$/.test(source)) return "";
    let out = "";
    let at = 0;
    while (at < source.length) {
      const next = source.slice(at);
      // A doubled consonant is a small っ.
      if (next.length > 1 && next[0] === next[1] && !/[aeioun]/.test(next[0])) {
        out += "っ";
        at += 1;
        continue;
      }
      // ん: an n before a consonant or at the end ("shinbun"), or a doubled
      // n before a vowel ("konnichiwa" reads こんにちわ).
      if (next[0] === "n" && !/^n[aeiouy]/.test(next)) {
        out += "ん";
        at += next[1] === "n" && !/^nn[aeiouy]/.test(next) ? 2 : 1;
        continue;
      }
      const piece = [3, 2, 1].map((size) => next.slice(0, size)).find((size) => ROMAJI[size]);
      if (piece) {
        out += ROMAJI[piece];
        at += piece.length;
      } else {
        return "";
      }
    }
    return out;
  }

  // ---- Building the catalogue ------------------------------------------------------------

  const unique = (list) => [...new Set(list.map(fold).filter(Boolean))];

  // sources:
  //   grammar  { lessons: [{ id, position, title, description, glyph, level,
  //              minutes, romaji, colour }], units: [{ id, number, title,
  //              description, hasTest }] }
  //   kana     [{ script: "hiragana" | "katakana", id, label, kana: [characters] }]
  //   kanji    [{ character, meanings, on, kun }]
  //   words    [{ id, expression, kana, romaji, meanings, segments }]
  //   books    [{ id, title, reading, level }]
  //   exam     true when Skoura has its Exam
  function build(sources = {}) {
    const entries = [];
    const add = (entry) => entries.push(Object.freeze({ ...entry, terms: Object.freeze(entry.terms) }));
    const grammar = sources.grammar || {};

    for (const lesson of grammar.lessons || []) {
      const title = plain(lesson.title);
      add({
        type: "grammar-lesson", id: lesson.id, label: `Lesson ${lesson.position} · ${title}`,
        hint: [plain(lesson.glyph), lesson.romaji].filter(Boolean).join(" · "),
        terms: unique([`Lesson ${lesson.position}`, String(lesson.position), title, spoken(lesson.title), plain(lesson.glyph), spoken(lesson.glyph), text(lesson.romaji)]),
        words: fold(plain(lesson.description)),
        card: Object.freeze({
          eyebrow: `Lesson ${lesson.position} · ${text(lesson.level) || "N5"}`,
          title: text(lesson.title), description: text(lesson.description), glyph: text(lesson.glyph),
          romaji: text(lesson.romaji), colour: text(lesson.colour), minutes: lesson.minutes || 0, position: lesson.position
        })
      });
    }
    for (const unit of grammar.units || []) {
      add({
        type: "grammar-unit", id: unit.id, label: `Unit ${unit.number} · ${plain(unit.title)}`, hint: plain(unit.description),
        terms: unique([`Unit ${unit.number}`, plain(unit.title), spoken(unit.title)]), words: fold(plain(unit.description))
      });
      if (unit.hasTest) {
        add({
          type: "grammar-test", id: unit.id, label: `Unit ${unit.number} test`, hint: plain(unit.title),
          terms: unique([`Unit ${unit.number} test`, `test ${unit.number}`, `${plain(unit.title)} test`])
        });
      }
    }
    for (const row of sources.kana || []) {
      const script = row.script === "katakana" ? "Katakana" : "Hiragana";
      const first = row.kana[0] || "";
      add({
        type: "kana-row", id: `${row.script}:${row.id}`, label: `${script} ${first} row`, hint: `${row.kana.join(" ")} · ${row.label}`,
        terms: unique([`${script} ${first} row`, `${first} row`, `${row.label} row`, row.label, row.kana.join(""), script])
      });
    }
    for (const kanji of sources.kanji || []) {
      const readings = [...(kanji.on || []), ...(kanji.kun || [])];
      add({
        type: "kanji", id: kanji.character, label: kanji.character,
        hint: [(kanji.meanings || []).slice(0, 3).join(", "), readings.slice(0, 4).join("・")].filter(Boolean).join(" · "),
        terms: unique([kanji.character, ...readings.map((reading) => reading.replace(/[.-]/g, "")), ...(kanji.meanings || [])]),
        card: Object.freeze({ character: kanji.character, meanings: Object.freeze([...(kanji.meanings || [])]), on: Object.freeze([...(kanji.on || [])]), kun: Object.freeze([...(kanji.kun || [])]) })
      });
    }
    for (const word of sources.words || []) {
      add({
        type: "word", id: word.id, label: word.expression,
        hint: [word.kana !== word.expression ? word.kana : "", (word.meanings || []).slice(0, 2).join("; ")].filter(Boolean).join(" · "),
        terms: unique([word.expression, word.kana, ...(word.romaji || []), ...(word.meanings || [])]),
        card: Object.freeze({
          expression: word.expression, kana: word.kana, meanings: Object.freeze([...(word.meanings || [])]),
          segments: Object.freeze((word.segments || [{ base: word.expression, reading: word.kana }]).map((segment) => Object.freeze({ ...segment })))
        })
      });
    }
    for (const book of sources.books || []) {
      add({
        type: "book", id: String(book.id), label: book.title, hint: book.reading && book.reading !== book.title ? book.reading : "Skoura Books",
        terms: unique([book.title, text(book.reading)])
      });
    }
    if (sources.exam) {
      add({ type: "exam", id: "n5", label: "Exam", hint: "The N5 practice test", terms: unique(["Exam", "test", "N5", "JLPT", "practice test"]) });
    }
    return Object.freeze(entries);
  }

  // ---- Finding ---------------------------------------------------------------------------

  // The entry a ref names, or null when Skoura has nothing by that name now.
  function finder(entries) {
    const byKey = new Map((entries || []).map((entry) => [key(entry), entry]));
    return (ref) => byKey.get(key(ref)) || null;
  }

  // Entries for what was typed, best first: a whole term, then the start of
  // a term, then a term holding it; lessons and units before words on a tie.
  // options.types keeps only those kinds; options.limit caps the result.
  function search(entries, query, { types = null, limit = 40 } = {}) {
    const wanted = (entries || []).filter((entry) => !types || types.includes(entry.type));
    const folded = fold(query);
    const kana = kanaOf(query);
    const asks = [folded, kana].filter(Boolean);
    if (!asks.length) return wanted.slice(0, limit);
    const score = (entry) => {
      let best = 0;
      for (const term of entry.terms) {
        for (const ask of asks) {
          if (term === ask) best = Math.max(best, 4);
          else if (term.startsWith(ask)) best = Math.max(best, 3);
          else if (term.includes(ask)) best = Math.max(best, 2);
        }
      }
      if (!best && asks.some((ask) => ask.length > 2 && entry.words?.includes(ask))) best = 1;
      return best;
    };
    const order = (entry) => TYPES.indexOf(entry.type);
    return wanted
      .map((entry, index) => ({ entry, index, score: score(entry) }))
      .filter((row) => row.score > 0)
      .sort((left, right) => right.score - left.score || order(left.entry) - order(right.entry) || left.index - right.index)
      .slice(0, limit)
      .map((row) => row.entry);
  }

  // ---- A page about one thing ------------------------------------------------------------

  // What a new note about an entry starts with, as a section's Notes button
  // makes it: its name as the title ("Linking Actions with て", "食", "食べる",
  // a book's title) and one character for its icon: a lesson's own glyph,
  // else the name's first letter, kana or kanji. glyph is "" when there is
  // none: the page then shows its title's first character.
  const firstLetter = (value) => text(value).normalize("NFC").match(/[\p{L}\p{N}]/u)?.[0] || "";

  function pageStart(entry) {
    if (!entry) return { title: "", glyph: "" };
    if (entry.type === "grammar-lesson" && entry.card) {
      const title = plain(entry.card.title) || entry.label;
      return { title, glyph: firstLetter(plain(entry.card.glyph)) || firstLetter(title) };
    }
    const title = entry.type === "word" && entry.card ? entry.card.expression : entry.label;
    return { title: text(title), glyph: firstLetter(title) };
  }

  return Object.freeze({ TYPES, GROUPS, NOUNS, ICONS, CARDS, key, parts, plain, spoken, fold, kanaOf, build, finder, search, pageStart });
});
