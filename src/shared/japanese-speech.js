(function exposeJapaneseSpeech(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.JapaneseSpeech = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createJapaneseSpeech() {
  "use strict";

  // What the Japanese voice is given for a line written in Grammar's markup
  // ([漢字|かな] furigana, {…} highlights): the written text, so VOICEVOX
  // reads it with the dictionary's pitch, except the furigana words it
  // misreads written (日本 as にっぽん against にほん, 二つ as に, 何 as なに
  // before です, 魚 as ぎょ), which are given as their furigana in katakana.
  // Katakana, because a hiragana は at the start of a word is read as the
  // particle わ (はは as わわ). Kanji and Vocab both speak through this;
  // tests/kanji-voicevox-check.js and tests/vocab-unit1-voice-check.js check
  // every line with the engine.
  const SAID_FROM_FURIGANA = Object.freeze(new Set([
    "日本|にほん", "日本人|にほんじん", "一月|ひとつき", "一日|ついたち", "二|ふた", "六|むっ", "七|しち", "何|なん", "魚|さかな", "私|わたくし"
  ]));

  const katakana = (kana) => String(kana).replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

  function spokenText(markup) {
    return String(markup ?? "")
      .replace(/\[([^|\]]*)\|([^\]]*)\]/g, (match, base, kana) => (SAID_FROM_FURIGANA.has(`${base}|${kana}`) ? katakana(kana) : base))
      .replace(/[{}]/g, "");
  }

  // ---- Who is speaking ----------------------------------------------------------
  // A dialogue names its speakers: "A: …", "Ｂ：…", "田中：…", "店員さん: …", or
  // the exams' Ａ「…」. The label is never said aloud: every line the voice is
  // given (renderer/japanese-voice.js speak, Grammar's listen buttons, the
  // pre-made clips) goes through speakerLines first, which takes the labels
  // out and gives each speaker's words as a line of its own.
  //
  // A label opens the text or a line, or follows the end of a sentence (。！？
  // or a closing quote) or a space, so "A: はい。B: いいえ。" is two lines too.
  // It is one letter (A, Ｂ) or a short name in kanji or kana, furigana and
  // all ([田中|たなか]さん), and ends in a colon, half or full width; a single
  // letter may instead run straight into 「. Digits are never a label (10:30
  // is a time).
  const SPACE = "[ \\t\\u3000]";
  const NAME = "[A-Za-zＡ-Ｚａ-ｚ]|(?:\\[[^\\]|\\n]{1,6}\\|[^\\]\\n]{1,12}\\]|[一-龯々ァ-ヶーぁ-ゖ]){1,6}";
  const LABEL = new RegExp(`(^|[\\n。！？!?」』）)]|${SPACE})${SPACE}*(${NAME})${SPACE}*([:：]${SPACE}*|(?=「))`, "gu");
  const LETTER_NAME = /^[A-Za-zＡ-Ｚａ-ｚ]$/u;
  // A label's name: Ａ and a are A; a name keeps its kanji, without furigana.
  const nameOf = (label) => (LETTER_NAME.test(label) ? label.normalize("NFKC").toUpperCase() : label.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1"));

  // The text's lines, each { speaker, turn, body }: speaker is the label
  // (A, B, 田中) or null where there is none; turn counts the speakers in the
  // order they first speak (0, 1, …), so the second speaker can be given the
  // other voice; body is the line's own words, in the markup given, without
  // its label. A labelled line that is a quote (Ａ「…」) loses the quote marks.
  // Text with no label at all comes back as one line per line of text.
  function speakerLines(text) {
    const source = String(text ?? "");
    const cuts = [];
    for (const match of source.matchAll(LABEL)) {
      // Only a single letter runs into a quote without a colon (Ａ「…」).
      if (!match[3] && !LETTER_NAME.test(match[2])) continue;
      cuts.push({ start: match.index + match[1].length, end: match.index + match[0].length, speaker: nameOf(match[2]) });
    }
    const out = [];
    const turns = new Map();
    const push = (raw, speaker) => {
      raw.split("\n").forEach((piece, index) => {
        let body = piece.trim();
        if (speaker && index === 0 && /^「[\s\S]*」$/.test(body)) body = body.slice(1, -1).trim();
        if (!body) return;
        const who = index === 0 ? speaker : null;
        if (who && !turns.has(who)) turns.set(who, turns.size);
        out.push({ speaker: who, turn: who ? turns.get(who) : null, body });
      });
    };
    let from = 0;
    let speaker = null;
    cuts.forEach((cut) => {
      push(source.slice(from, cut.start), speaker);
      speaker = cut.speaker;
      from = cut.end;
    });
    push(source.slice(from), speaker);
    // A line under a speaker, without a label of its own, is still theirs.
    let last = null;
    out.forEach((line) => {
      if (line.speaker) last = line;
      else if (last && cuts.length) {
        line.speaker = last.speaker;
        line.turn = last.turn;
      }
    });
    return out;
  }

  // Whether the text names a speaker anywhere.
  const hasLabels = (text) => speakerLines(text).some((line) => line.speaker);

  // The text with every speaker's label taken out, the lines joined: what a
  // single clip of a dialogue says.
  const withoutLabels = (text) => speakerLines(text).map((line) => line.body).join("\n");

  return Object.freeze({ SAID_FROM_FURIGANA, spokenText, speakerLines, hasLabels, withoutLabels });
});
