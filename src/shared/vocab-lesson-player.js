(function exposeVocabLessonPlayer(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const engine = isNode ? require("./grammar-lessons-engine.js") : root.GrammarLessonsEngine;
  const api = factory(engine);
  if (isNode) module.exports = api;
  else root.VocabLessonPlayer = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabLessonPlayer(engine) {
  "use strict";

  // A Vocab lesson is one scrolling page, as a Grammar lesson is:
  //   Meet the words  each word in Japanese, its meaning hidden until it is
  //                   revealed, with its tags, kanji, parts and a usage note
  //                   folded under it. "I already know this word" marks it
  //                   known.
  //   In sentences    one example sentence per word.
  //   Use test        one sentence drill per word not marked known, checked
  //                   the way Grammar checks its practice (judgeOrder,
  //                   judgeParticle). A miss comes back once at the end.
  //                   The last answer finishes the lesson.
  // A lesson whose content isn't written yet shows its words from the word
  // data, says the test comes later, and finishes from a button.
  //
  // Pure: the caller passes the lesson, its words and their content, and
  // applies the events the player returns to the shared word record
  // (WordProgress.recordLesson). The player itself never saves.

  if (!engine?.judgeOrder || !engine?.judgeParticle) throw new Error("Vocab lessons need the Grammar lessons engine.");

  const KANJI = /[㐀-鿿豈-﫿]/u;
  const KANJI_GLOBAL = /[㐀-鿿豈-﫿]/gu;
  const AFFIX = /[～〜]/u;

  // ---- Markup -------------------------------------------------------------------

  // A word's segments as Grammar's markup: [漢字|かんじ] for each kanji part.
  // The ～ of a prefix or suffix stays outside the brackets (～[語|ご]), as
  // Grammar's markup reads only kana under a kanji.
  function wordMarkup(word) {
    const segments = Array.isArray(word?.segments) && word.segments.length ? word.segments : [String(word?.expression || "")];
    return segments.map((segment) => {
      if (typeof segment === "string") return segment;
      const lead = AFFIX.test(segment.base[0]) && AFFIX.test(segment.reading[0]) ? segment.base[0] : "";
      const tail = AFFIX.test(segment.base.at(-1)) && AFFIX.test(segment.reading.at(-1)) ? segment.base.at(-1) : "";
      const base = segment.base.slice(lead.length, segment.base.length - tail.length);
      const reading = segment.reading.slice(lead.length, segment.reading.length - tail.length);
      return `${lead}[${base}|${reading}]${tail}`;
    }).join("");
  }

  const plain = (markup) => String(markup ?? "").replace(/\[([^|\]]*)\|[^\]]*\]/gu, "$1").replace(/[{}]/gu, "");

  // ---- What Meet and Notice show about a word ------------------------------------------

  const GROUP_LABELS = Object.freeze({ "う-verb": "う-verb (group 1)", "る-verb": "る-verb (group 2)", irregular: "Irregular verb (group 3)" });
  // The row of a kana before a final る: on the あ, う or お rows the verb
  // can only be a う-verb. After an い or え sound it could be either, so
  // the content says.
  const U_ROW_BEFORE_RU = /[あかがさざただなはばぱまやらわうくぐすずつづぬふぶぷむゆるおこごそぞとどのほぼぽもよろを]$/u;

  function verbGroup(word, entry) {
    if (entry?.group) return entry.group;
    if (!/^Verb/u.test(partOfSpeech(word, entry))) return "";
    const kana = String(word.kana || "");
    if (/する$/u.test(kana) || kana === "くる") return "irregular";
    if (!/る$/u.test(kana)) return "う-verb";
    return U_ROW_BEFORE_RU.test(kana.slice(0, -1)) ? "う-verb" : "";
  }

  function partOfSpeech(word, entry) {
    return String(entry?.partOfSpeech || word?.partOfSpeech || "");
  }

  // The grammar tags under a word: its part of speech (the adjective type is
  // part of it) and, for a verb, its group.
  function tags(word, entry) {
    const list = [];
    const part = partOfSpeech(word, entry);
    if (part) list.push(part);
    const group = verbGroup(word, entry);
    if (group) list.push(GROUP_LABELS[group]);
    return list;
  }

  // The pieces a word is built from: the content's own list, or one prefix
  // or suffix the course teaches (〜語, 〜人, お〜) whose reading matches, as
  // in 日本 + 〜語. Each piece: { markup, meaning, wordId }.
  function parts(word, entry, { wordById, affixes = [] }) {
    if (Array.isArray(entry?.parts)) {
      return entry.parts.map((piece) => {
        if (typeof piece === "string") {
          const other = wordById(piece);
          return { markup: wordMarkup(other), meaning: other?.meanings?.[0] || "", wordId: piece };
        }
        return { markup: piece.ja, meaning: piece.en, wordId: "" };
      });
    }
    const expression = String(word?.expression || "");
    const kana = String(word?.kana || "");
    if (!expression || AFFIX.test(expression) || [...expression].length < 2) return [];
    let best = null;
    affixes.forEach((affix) => {
      const text = affix.expression.replace(AFFIX, "");
      const reading = affix.kana.replace(AFFIX, "");
      const suffix = AFFIX.test(affix.expression[0]);
      if (!text || text === expression) return;
      const fits = suffix
        ? expression.endsWith(text) && kana.endsWith(reading)
        : expression.startsWith(text) && kana.startsWith(reading);
      if (!fits) return;
      const baseText = suffix ? expression.slice(0, -text.length) : expression.slice(text.length);
      const baseKana = suffix ? kana.slice(0, -reading.length) : kana.slice(reading.length);
      const baseWord = affixes.base?.(baseText, baseKana) || null;
      // A base that is neither a course word nor written in kanji (お in
      // おなか) isn't a part worth pointing at.
      if (!baseText || !baseKana || (!baseWord && !KANJI.test(baseText))) return;
      if (best && text.length <= best.text.length) return;
      best = { text, affix, suffix, baseText, baseKana, baseWord };
    });
    if (!best) return [];
    const base = best.baseWord
      ? { markup: wordMarkup(best.baseWord), meaning: best.baseWord.meanings?.[0] || "", wordId: best.baseWord.id }
      : { markup: KANJI.test(best.baseText) ? `[${best.baseText}|${best.baseKana}]` : best.baseText, meaning: "", wordId: "" };
    const affix = { markup: wordMarkup(best.affix), meaning: best.affix.meanings?.[0] || "", wordId: best.affix.id };
    return best.suffix ? [base, affix] : [affix, base];
  }

  // The kanji in a word, each once, in order.
  function kanjiOf(word) {
    return [...new Set(String(word?.expression || "").match(KANJI_GLOBAL) || [])];
  }

  // What the Notice step has for a word; empty when there is nothing.
  function noticeFor(word, entry, lookups) {
    const list = parts(word, entry, lookups);
    const note = String(entry?.note || word?.note || "");
    return { kanji: kanjiOf(word), parts: list, note, empty: !kanjiOf(word).length && !list.length && !note };
  }

  // ---- The Use drill ------------------------------------------------------------------

  // A content use item as one of Grammar's practice exercises, so Grammar's
  // judges check it. The rule shown after a miss is the pattern of the
  // drill's first Grammar point.
  function exerciseFor(wordId, use, { wordById, pointById = () => null }) {
    const point = pointById(use.pointIds?.[0]);
    const pattern = point?.furigana?.formation || point?.formation || "";
    const common = {
      id: wordId,
      pointIds: [...(use.pointIds || [])],
      translation: use.en,
      prompt: use.prompt || use.en,
      situation: Boolean(use.prompt),
      correct: use.correct || `That's it: ${use.en}`,
      rule: pattern ? `${pattern}.` : "",
      explain: "",
      pattern
    };
    if (use.type === "order") {
      return Object.freeze({ ...common, type: "order", tiles: [...use.tiles], decoys: [...(use.decoys || [])], also: (use.also || []).map((order) => [...order]) });
    }
    const [answer = ""] = String(use.ja).match(/\{([^}]*)\}/u)?.slice(1) || [];
    const choices = [answer, ...(use.choices || []).map((id) => wordMarkup(wordById(id)))];
    return Object.freeze({
      ...common,
      type: "gap",
      sentence: String(use.ja).replace(/\{[^}]*\}/u, engine.BLANK),
      blanks: [{ answers: [answer], ...(use.feedback ? { feedback: Object.fromEntries(Object.entries(use.feedback).map(([id, text]) => [wordMarkup(wordById(id)), text])) } : {}) }],
      tiles: choices,
      explain: "That word doesn't fit this sentence."
    });
  }

  function judge(exercise, given) {
    if (exercise.type === "order") return engine.judgeOrder(exercise, given);
    return engine.judgeParticle(exercise, given);
  }

  // ---- The player ------------------------------------------------------------------

  // spec: { lesson, words: [{ id, word, entry, notice, exercise }], hasContent,
  //         known: ids already marked known }
  // Every change returns the events to save, as [{ wordId, event }] where
  // event is "met", "known", "unknown", "correct", "wrong" or "done".
  function createPlayer(spec) {
    const words = spec.words.slice();
    const byId = new Map(words.map((entry) => [entry.id, entry]));
    const known = new Set(spec.known || []);
    // Words already known show their meaning from the start.
    const revealed = new Set(known);
    // The Use test: the drills to answer, a missed one added once at the end.
    let test = null;
    let finished = false;

    // A word's meaning shown: the word is met.
    function reveal(id) {
      if (!byId.has(id) || revealed.has(id)) return [];
      revealed.add(id);
      return [{ wordId: id, event: "met" }];
    }

    // "I already know this word": its drill is left out of the test, as
    // long as the test hasn't started.
    function markKnown(id) {
      if (!byId.has(id) || known.has(id)) return [];
      known.add(id);
      revealed.add(id);
      return [{ wordId: id, event: "known" }];
    }

    function unmarkKnown(id) {
      if (!known.has(id)) return [];
      known.delete(id);
      return [{ wordId: id, event: "unknown" }];
    }

    // The test is drawn up from the words not marked known until its first
    // answer, so marking a word known on the way down is honoured.
    function drawUp() {
      if (test && test.answers.length) return test;
      test = {
        queue: spec.hasContent ? words.filter((entry) => !known.has(entry.id) && entry.exercise).map((entry) => ({ wordId: entry.id, retry: false })) : [],
        index: 0,
        answers: []
      };
      return test;
    }

    // The drill on screen, or what the test says instead: no sentences yet
    // (useLater), every word known (empty), or the test over (finished).
    function current() {
      const run = drawUp();
      const item = run.queue[run.index] || null;
      const entry = item ? byId.get(item.wordId) : null;
      return Object.freeze({
        count: run.queue.length,
        index: run.index,
        wordId: item?.wordId || "",
        entry,
        retry: Boolean(item?.retry),
        answer: run.answers.find((answer) => answer.position === run.index) || null,
        started: run.answers.length > 0,
        useLater: !spec.hasContent,
        empty: spec.hasContent && !run.queue.length,
        finished
      });
    }

    // Checks the drill on screen. given: tile indexes in order, or the one
    // tile picked for the gap. A first miss comes back once at the end.
    function answer(given) {
      const view = current();
      if (finished || !view.entry?.exercise || view.answer) return { result: null, events: [] };
      const result = judge(view.entry.exercise, given);
      if (!result) return { result: null, events: [] };
      test.answers.push({ position: test.index, wordId: view.wordId, retry: view.retry, given, result });
      if (!result.correct && !view.retry) test.queue.push({ wordId: view.wordId, retry: true });
      return { result, events: [{ wordId: view.wordId, event: result.correct ? "correct" : "wrong" }] };
    }

    // On to the next drill; past the last one the lesson is finished.
    function next() {
      const view = current();
      if (finished || !view.answer) return [];
      if (test.index < test.queue.length - 1) {
        test.index += 1;
        return [];
      }
      return finish();
    }

    // Finishing marks every word done. A lesson with no drills to do (no
    // content yet, or every word known) finishes from its button.
    function finish() {
      const view = current();
      if (finished || (view.count && !(view.answer && view.index === view.count - 1))) return [];
      finished = true;
      return words.map((entry) => ({ wordId: entry.id, event: "done" }));
    }

    // The summary: every word, whether it was marked known, and how its drill
    // went the first time.
    function summary() {
      const answers = test?.answers || [];
      const rows = words.map((entry) => {
        const first = answers.find((item) => item.wordId === entry.id && !item.retry) || null;
        const second = answers.find((item) => item.wordId === entry.id && item.retry) || null;
        return Object.freeze({
          id: entry.id,
          known: known.has(entry.id),
          drilled: Boolean(first),
          firstTry: Boolean(first?.result.correct),
          secondTry: second ? Boolean(second.result.correct) : null
        });
      });
      const drilled = rows.filter((row) => row.drilled);
      return Object.freeze({
        rows,
        words: rows.length,
        known: rows.filter((row) => row.known).length,
        drilled: drilled.length,
        firstTry: drilled.filter((row) => row.firstTry).length,
        hasContent: spec.hasContent
      });
    }

    return Object.freeze({
      reveal,
      markKnown,
      unmarkKnown,
      isRevealed: (id) => revealed.has(id),
      isKnown: (id) => known.has(id),
      current,
      answer,
      next,
      finish,
      summary,
      words: () => words
    });
  }

  // Everything the player needs for one lesson, from the course and content.
  // lookups: { wordById, pointById, affixes }
  function lessonSpec(lesson, content, lookups, { known = [] } = {}) {
    const hasContent = Boolean(content);
    return {
      lesson,
      hasContent,
      known,
      words: lesson.words.map((id) => {
        const word = lookups.wordById(id);
        const entry = content?.[id] || null;
        return Object.freeze({
          id,
          word,
          entry,
          notice: noticeFor(word, entry, lookups),
          exercise: entry?.use ? exerciseFor(id, entry.use, lookups) : null
        });
      })
    };
  }

  // The prefix and suffix words of the course, with a lookup for the base
  // a word is built on, for parts().
  function affixIndex(words) {
    const list = words.filter((word) => AFFIX.test(word.expression) && (AFFIX.test(word.expression[0]) || AFFIX.test(word.expression.at(-1))));
    const byText = new Map();
    words.forEach((word) => {
      if (!AFFIX.test(word.expression) && !byText.has(`${word.expression}|${word.kana}`)) byText.set(`${word.expression}|${word.kana}`, word);
    });
    list.base = (text, kana) => byText.get(`${text}|${kana}`) || null;
    return list;
  }

  return Object.freeze({
    GROUP_LABELS,
    wordMarkup,
    plain,
    verbGroup,
    tags,
    parts,
    kanjiOf,
    noticeFor,
    exerciseFor,
    judge,
    createPlayer,
    lessonSpec,
    affixIndex
  });
});
