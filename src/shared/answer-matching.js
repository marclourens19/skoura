(function exposeAnswerMatching(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AnswerMatching = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createAnswerMatching() {
  "use strict";

  // Typed reading answers are shared by the Vocabulary and Kanji drills. A
  // learner may type the reading in romaji or, with a Japanese IME, in kana.

  // Hepburn writes a long o as "oo" (おお) or "ou" (おう) and a long e as "ee"
  // (ええ) or "ei" (えい). A macron or circumflex therefore stands for every
  // spelling the vocabulary data might store for that vowel.
  const ROMAJI_LONG_VOWELS = Object.freeze({
    a: "aa",
    i: "ii",
    u: "uu",
    e: "ee|ei",
    o: "oo|ou"
  });
  const MARKED_VOWELS = Object.freeze({
    "ā": "a", "â": "a",
    "ī": "i", "î": "i",
    "ū": "u", "û": "u",
    "ē": "e", "ê": "e",
    "ō": "o", "ô": "o"
  });

  // The long-vowel mark ー repeats the vowel of the kana before it. In
  // hiragana a long e or o is usually spelled with い or う instead.
  const KANA_LONG_VOWELS = Object.freeze({
    a: Object.freeze(["あ"]),
    i: Object.freeze(["い"]),
    u: Object.freeze(["う"]),
    e: Object.freeze(["え", "い"]),
    o: Object.freeze(["お", "う"])
  });
  const KANA_VOWEL = new Map(Object.entries({
    a: "あぁかがさざただなはばぱまやゃらわゎゕ",
    i: "いぃきぎしじちぢにひびぴみりゐ",
    u: "うぅくぐすずつづぬふぶぷむゆゅるゔ",
    e: "えぇけげせぜてでねへべぺめれゑゖ",
    o: "おぉこごそぞとどのほぼぽもよょろを"
  }).flatMap(([vowel, row]) => [...row].map((kana) => [kana, vowel])));
  const KANA_CHARACTER = /[ぁ-ゖァ-ヺー]/;

  function normaliseAnswer(value) {
    return String(value || "")
      .normalize("NFKC")
      .trim()
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[.,!?;:()[\]{}"]/g, " ")
      .replace(/\s+/g, " ");
  }

  function hiragana(value) {
    return String(value || "")
      .normalize("NFKC")
      .replace(/[ァ-ヶ]/g, (kana) => String.fromCharCode(kana.charCodeAt(0) - 0x60))
      .replace(/[^ぁ-ゖー]/g, "");
  }

  // Each kana position as the hiragana it can stand for, so コーヒー lines up
  // with こおひい and おとーさん with おとうさん.
  function kanaPositions(value) {
    let vowel = "";
    return [...hiragana(value)].map((kana) => {
      if (kana !== "ー") {
        vowel = KANA_VOWEL.get(kana) || "";
        return [kana];
      }
      return vowel ? KANA_LONG_VOWELS[vowel] : [kana];
    });
  }

  function compareKana(answer, reading) {
    if (answer.length > reading.length) return "wrong";
    const fits = answer.every((options, index) => (
      options.some((kana) => reading[index].includes(kana))
    ));
    if (!fits) return "wrong";
    return answer.length === reading.length ? "correct" : "partial";
  }

  function kanaReadings(word) {
    return [word?.kana, ...(word?.alternateReadings || [])]
      .map(kanaPositions)
      .filter((positions) => positions.length);
  }

  function romajiReadings(word) {
    return [...new Set((word?.romaji || [])
      .map((reading) => normaliseAnswer(reading).replace(/[^a-z]/g, ""))
      .filter(Boolean))];
  }

  // A regular expression source for a romaji answer. Each alternative inside
  // a group differs at its second letter, so matching never backtracks far.
  function romajiPattern(text) {
    return text
      .replace(/[^a-zâāêēîīôōûū]/g, "")
      // Passport-style romaji marks a long o with an h before a consonant,
      // as in "ohkii". Before a vowel or y the h starts the next syllable.
      .replace(/oh(?=[b-df-hj-np-tv-xz])/g, "ō")
      .replace(/[âāêēîīôōûū]/g, (mark) => `(?:${ROMAJI_LONG_VOWELS[MARKED_VOWELS[mark]]})`)
      // A final "oh" may be either, until the next letter decides it.
      .replace(/oh$/, "(?:oh|oo|ou)");
  }

  function kanaVerdict(word, text) {
    const answer = kanaPositions(text);
    const verdicts = kanaReadings(word).map((reading) => compareKana(answer, reading));
    // An IME shows the letters of a syllable it has not converted yet, as in
    // "おおk", so trailing letters after kana mean the learner is mid-word.
    if (/[a-z]$/.test(text)) return verdicts.includes("partial") ? "partial" : "wrong";
    if (verdicts.includes("correct")) return "correct";
    return verdicts.includes("partial") ? "partial" : "wrong";
  }

  function romajiVerdict(word, pattern) {
    const whole = new RegExp(`^${pattern}$`);
    const start = new RegExp(`^${pattern}`);
    const readings = romajiReadings(word);
    if (readings.some((reading) => whole.test(reading))) return "correct";
    return readings.some((reading) => start.test(reading)) ? "partial" : "wrong";
  }

  // "empty" when nothing readable was typed, "partial" while the answer is
  // still a possible start of an accepted reading.
  function readingVerdict(word, value) {
    if (!word) return "wrong";
    const text = normaliseAnswer(value);
    if (KANA_CHARACTER.test(text)) return kanaVerdict(word, text);
    const pattern = romajiPattern(text);
    return pattern ? romajiVerdict(word, pattern) : "empty";
  }

  function readingMatches(word, value) {
    return readingVerdict(word, value) === "correct";
  }

  return Object.freeze({
    normaliseAnswer,
    readingMatches,
    readingVerdict,
    romajiReadings
  });
});
