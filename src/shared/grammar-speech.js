(function exposeGrammarSpeech(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const api = factory(isNode ? require("./japanese-speech.js") : root.JapaneseSpeech);
  if (isNode) module.exports = api;
  else root.GrammarSpeech = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createGrammarSpeech(japaneseSpeech) {
  "use strict";

  // What Grammar's listen buttons say, and the reading each line should have.
  //
  // Lines use the course's markup: [漢字|かな] is a word with its furigana and
  // {text} a highlight. The voice is given the written form, kanji and all,
  // so it can find natural pitch and word breaks; the furigana says what it
  // should be read as. Where the voice would read a line wrongly, the item
  // carries its own `say` text, which is spoken instead (the lesson text is
  // never changed to suit the voice).

  const RUBY = /\[([^\]|]+)\|([^\]]+)\]/g;
  // "A: ..." and "B: ..." open each line of a two-person dialogue; the exams
  // write Ａ「...」 and Ｂ「...」, as the JLPT does. Labels are found and taken
  // out in one place for every voice in the app (japanese-speech.js
  // speakerLines); here the first speaker is A and the second B, whatever
  // their labels say, so B can be heard in the other voice.
  const speakerKey = (line) => {
    if (!line.speaker) return null;
    if (line.speaker === "A" || line.speaker === "B") return line.speaker;
    return line.turn % 2 ? "B" : "A";
  };
  const JAPANESE = /[぀-ヿ㐀-鿿ｦ-ﾟ々]/u;

  const stripHighlights = (text) => String(text ?? "").replace(/[{}]/g, "");

  // The written form the voice reads: furigana dropped, highlights dropped.
  function spokenText(markup) {
    return stripHighlights(String(markup ?? "").replace(RUBY, "$1"))
      // An arrow between two forms (食べる → 食べます) is a short pause.
      .replace(/\s*→\s*/g, "、")
      // The exams put a space between words, as the JLPT does; the voice
      // needs none between Japanese.
      .replace(/([^\x00-\x7f])[ \t\u3000]+(?=[^\x00-\x7f])/g, "$1")
      .replace(/[ \t]+/g, " ").trim();
  }

  // The reading the furigana gives: each [漢字|かな] becomes its かな.
  function readingOf(markup) {
    return stripHighlights(String(markup ?? "").replace(RUBY, "$2")).replace(/[ \t]+/g, " ").trim();
  }

  function hasJapanese(text) {
    return JAPANESE.test(String(text ?? ""));
  }

  // One line per breath: a dialogue gives one line per speaker, in order,
  // without its "A:"/"B:" labels; anything else is one line. Lines with no
  // Japanese in them (English, romaji) are never spoken. `say`, a string or
  // one string per line, replaces the spoken text where the voice needs it.
  function speechLines(markup, say) {
    const sayLines = say === undefined ? null : (Array.isArray(say) ? say : String(say).split("\n"));
    const lines = japaneseSpeech.speakerLines(markup).map((line, index) => ({
      speaker: speakerKey(line),
      // A say line is the words alone: a label in it is never said either.
      text: sayLines?.[index] != null ? japaneseSpeech.withoutLabels(String(sayLines[index])).trim() : spokenText(line.body),
      reading: readingOf(line.body)
    }));
    return lines.filter((line) => line.text && hasJapanese(line.text));
  }

  // ---- Comparing readings ---------------------------------------------------------
  // The reading check compares the furigana's reading with the one VOICEVOX
  // gives back (its audio query's kana). Both are brought to one plain form:
  // katakana, no accent or pause marks, long vowels written out, and the
  // particles は, へ and を counted the same as the sounds they make.

  const toKatakana = (text) => String(text ?? "").replace(/[ぁ-ゖ]/g, (character) => String.fromCharCode(character.charCodeAt(0) + 0x60));
  const VOWEL_OF = new Map();
  [
    ["ア", "アカガサザタダナハバパマヤャラワァ"],
    ["イ", "イキギシジチヂニヒビピミリィ"],
    ["ウ", "ウクグスズツヅヌフブプムユュルゥヴ"],
    ["エ", "エケゲセゼテデネヘベペメレェ"],
    ["オ", "オコゴソゾトドノホボポモヨョロヲォ"]
  ].forEach(([vowel, row]) => [...row].forEach((character) => VOWEL_OF.set(character, vowel)));

  function comparable(text) {
    let kana = toKatakana(String(text ?? "").normalize("NFKC"))
      // Accent, pause and devoicing marks from the engine; spaces, arrows and punctuation.
      .replace(/['/_、。，．,.!?！？「」『』（）()〜~…・→\s]/g, "");
    // A long-vowel mark becomes the vowel it lengthens.
    kana = [...kana].reduce((out, character) => {
      if (character === "ー" && out) return out + (VOWEL_OF.get(out.at(-1)) || "ー");
      return out + character;
    }, "");
    kana = kana
      // The particles, and the sounds they share.
      .replace(/ハ/g, "ワ").replace(/ヘ/g, "エ").replace(/ヲ/g, "オ")
      .replace(/ヅ/g, "ズ").replace(/ヂ/g, "ジ");
    // Vowel length is left out: kana writes がっこう and せんせい, the engine
    // ガッコオ and センセエ, and a particle can run into the next word
    // (へ いきます). A vowel that only lengthens the one before it is dropped,
    // so a wrong reading (にっぽん for にほん, なに for なん) still shows.
    let previous = "";
    let plain = "";
    for (const character of kana) {
      const bare = "アイウエオ".includes(character);
      const lengthens = bare && previous && (character === previous
        || (character === "イ" && previous === "エ") || (character === "ウ" && previous === "オ"));
      if (lengthens) continue;
      plain += character;
      previous = VOWEL_OF.get(character) || (bare ? character : "");
    }
    return plain;
  }

  // Whether the voice's reading matches the furigana's. Lines with digits are
  // left to the ear: the furigana gives no reading for them.
  function readingsAgree(expected, heard) {
    if (/[0-9０-９]/.test(String(expected ?? ""))) return null;
    return comparable(expected) === comparable(heard);
  }

  // ---- Which lesson lines have a listen button ------------------------------------

  // A table cell is spoken when it is a whole Japanese sentence (it ends in
  // 。, ？ or ！), not a single form or an English note.
  function isSentenceCell(markup) {
    const text = spokenText(markup);
    return hasJapanese(text) && /[。？！?!]$/.test(text) && !/[A-Za-z]/.test(text);
  }

  // A table cell with a listen button: a sentence, and never one in a column
  // of mistakes ("Common mistake"), which must not be heard as Japanese.
  const MISTAKE_COLUMN = /mistake|wrong|incorrect/i;
  function isSpokenTableCell(block, row, cellIndex) {
    const column = block?.columns?.[cellIndex + (row?.label !== undefined ? 1 : 0)];
    return isSentenceCell(row?.cells?.[cellIndex]) && !MISTAKE_COLUMN.test(String(column ?? ""));
  }

  // Every line a lesson page offers to say, in page order, with where it is:
  // example sentences and dialogues, card sentences and examples, sentence breakdowns,
  // table cells that are sentences, and the starting-sound cards.
  function lessonSpeech(lesson) {
    const out = [];
    const sections = [...(lesson.lead ? [{ blocks: lesson.lead }] : []), ...(lesson.sections || []), ...(lesson.closing || [])];
    sections.forEach((section, sectionIndex) => (section.blocks || []).forEach((block, blockIndex) => {
      const at = `lesson ${lesson.order} (${lesson.id}) ${lesson.lead && sectionIndex === 0 ? "lead" : `section ${lesson.lead ? sectionIndex : sectionIndex + 1}`} block ${blockIndex + 1}`;
      const add = (where, markup, say) => {
        const lines = speechLines(markup, say);
        if (lines.length) out.push({ where, markup, say, lines });
      };
      if (block.type === "examples") block.items.forEach((item, index) => add(`${at} example ${index + 1}`, item.ja, item.say));
      if (block.type === "cards") block.items.forEach((item, index) => {
        // A card whose main text is a whole sentence is spoken too.
        if (isSentenceCell(item.main)) add(`${at} card ${index + 1} main`, item.main, item.say);
        if (item.example) add(`${at} card ${index + 1}`, item.example.ja, item.example.say);
      });
      if (block.type === "breakdown" && block.sentence) add(`${at} sentence`, block.sentence.ja, block.sentence.say);
      if (block.type === "table") {
        block.rows.forEach((row, rowIndex) => row.cells.forEach((cell, cellIndex) => {
          if (isSpokenTableCell(block, row, cellIndex)) add(`${at} row ${rowIndex + 1} cell ${cellIndex + 1}`, cell, Array.isArray(row.say) ? row.say[cellIndex] ?? undefined : undefined);
        }));
      }
      if (block.type === "sounds") block.items.forEach((item, index) => add(`${at} sound ${index + 1}`, item.kana, item.say));
    }));
    return out;
  }

  // ---- Lines heard after an answer ----------------------
  // A quiz or unit-test question, or a practice exercise, can be heard once it
  // is answered: the finished sentence, never before. Returns the marked-up
  // line, or "" where there is nothing in Japanese to say.
  const BLANK = "＿＿";
  const japaneseOnly = (markup) => hasJapanese(markup) && !/[A-Za-z]/.test(spokenText(markup));

  // "Which sentence is NOT correct Japanese?", "Which one is wrong?": the
  // answer is the broken sentence, which must never be heard as Japanese.
  const ASKS_FOR_WRONG = /\bNOT (?:correct|natural|right)\b|^Which\b[^?]*\bwrong\b|\bhas a mistake\b/;
  const asksForTheWrongOne = (item) => ASKS_FOR_WRONG.test(spokenText(String(item?.prompt ?? "")).trim());

  function answerLine(item) {
    if (!item || typeof item !== "object") return "";
    if (asksForTheWrongOne(item)) return "";
    if (item.type === "particle") {
      let blank = 0;
      return String(item.sentence ?? "").split(BLANK).map((piece, index, pieces) => {
        if (index === pieces.length - 1) return piece;
        const fill = item.blanks?.[blank]?.answers?.[0] ?? "";
        blank += 1;
        return piece + fill;
      }).join("");
    }
    if (item.type === "order") {
      const sentence = (item.tiles || []).join("");
      return japaneseOnly(sentence) ? sentence : "";
    }
    if (item.type === "fix") {
      const parts = [...(item.parts || [])];
      parts[item.wrong] = item.choices?.[item.answer]?.text ?? parts[item.wrong];
      return parts.join("");
    }
    const answer = String(item.choices?.[item.answer]?.text ?? "");
    if (item.sentence && String(item.sentence).includes(BLANK)) {
      const pieces = String(item.sentence).split(BLANK);
      const fills = pieces.length > 2 ? answer.split("・") : [answer];
      const line = pieces.map((piece, index) => piece + (index < pieces.length - 1 ? fills[index] ?? "" : "")).join("");
      return japaneseOnly(line) ? line : "";
    }
    if (item.sentence && japaneseOnly(item.sentence)) return item.sentence;
    return japaneseOnly(answer) ? answer : "";
  }

  // An exam item's finished sentence: a gap filled with its answer, the
  // pieces of a ★ question in order, or a reading passage with every gap
  // filled.
  function examLine(kind, question, passage) {
    if (kind === "gap") return String(question.sentence ?? "").replace("（　）", String(question.choices?.[question.answer] ?? ""));
    if (kind === "star") {
      let slot = 0;
      return String(question.sentence ?? "").replace(/＿＿|★/g, () => String(question.pieces?.[slot++] ?? ""));
    }
    if (kind === "passage") {
      return String(passage?.text ?? "").replace(/〈(\d+)〉/g, (whole, number) => {
        const gap = passage.questions?.[Number(number) - 1];
        return gap ? String(gap.choices?.[gap.answer] ?? "") : "";
      });
    }
    return "";
  }

  return Object.freeze({
    spokenText, readingOf, hasJapanese, speechLines, comparable, readingsAgree, isSentenceCell, isSpokenTableCell, lessonSpeech, answerLine, examLine
  });
});
