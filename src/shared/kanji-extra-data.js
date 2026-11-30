(function exposeKanjiExtra(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const vocabulary = isNode ? require("./n5-vocabulary-data.js") : root.N5VocabularyData;
  const api = factory(vocabulary);
  if (isNode) module.exports = api;
  else root.KanjiExtra = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createKanjiExtra(vocabulary) {
  "use strict";

  // Kanji that Grammar's lessons and Vocab's Unit 1 words write, with
  // furigana, but the N5 Kanji course doesn't teach. Each gets a reference entry, opened from a unit's
  // "Kanji you'll see" panel, marked as planned for a future update.
  //
  // Level, strokes, meanings and readings follow KANJIDIC (EDRDG, CC BY-SA 4.0)
  // as Jisho shows it, checked on 23 October 2026. Readings keep the common
  // beginner ones; on'yomi are written in hiragana, as the course writes them.
  // Vocab Unit 1's kanji were checked on 16 November 2026; where Jisho shows
  // no JLPT level, the level says so.
  //
  // [character, JLPT level, strokes, meanings, on readings, kun readings]
  const RAW = [
    ["私", "N4", 7, ["private","I","me"], ["し"], ["わたし","わたくし"]],
    ["教", "N4", 11, ["teach","instruction"], ["きょう"], ["おしえる","おそわる"]],
    ["師", "N3", 10, ["teacher","master","expert"], ["し"], []],
    ["傘", "N1", 12, ["umbrella"], ["さん"], ["かさ"]],
    ["田", "N4", 5, ["rice field","rice paddy"], ["でん"], ["た"]],
    ["図", "N4", 7, ["map","drawing","plan"], ["ず","と"], []],
    ["館", "N4", 16, ["building","hall"], ["かん"], []],
    ["待", "N4", 9, ["wait","depend on"], ["たい"], ["まつ"]],
    ["座", "N3", 10, ["seat","sit"], ["ざ"], ["すわる"]],
    ["達", "N3", 12, ["plural (people)","reach"], ["たつ","だ"], ["たち"]],
    ["文", "N4", 4, ["sentence","literature","style"], ["ぶん","もん"], ["ふみ"]],
    ["近", "N4", 7, ["near","close"], ["きん","こん"], ["ちかい"]],
    ["横", "N3", 15, ["sideways","side","horizontal"], ["おう"], ["よこ"]],
    ["隣", "N1", 16, ["neighboring"], ["りん"], ["となり"]],
    ["青", "N4", 8, ["blue","green"], ["せい","しょう"], ["あお","あおい"]],
    ["帰", "N4", 10, ["return home"], ["き"], ["かえる","かえす"]],
    ["走", "N4", 7, ["run"], ["そう"], ["はしる"]],
    ["黒", "N4", 11, ["black"], ["こく"], ["くろ","くろい"]],
    ["赤", "N4", 7, ["red"], ["せき","しゃく"], ["あか","あかい"]],
    ["思", "N4", 9, ["think"], ["し"], ["おもう"]],
    ["昨", "N3", 9, ["yesterday","previous"], ["さく"], []],
    ["宿", "N3", 11, ["inn","lodging","relay station"], ["しゅく"], ["やど"]],
    ["題", "N4", 18, ["topic","subject"], ["だい"], []],
    ["寒", "N3", 12, ["cold"], ["かん"], ["さむい"]],
    ["好", "N3", 6, ["like","fond of"], ["こう"], ["すく","このむ"]],
    ["番", "N3", 12, ["number","turn"], ["ばん"], []],
    ["明", "N4", 8, ["bright","light"], ["めい","みょう"], ["あかるい","あける","あかり"]],
    ["病", "N4", 10, ["ill","sick"], ["びょう"], ["やまい"]],
    ["姉", "N4", 8, ["elder sister"], ["し"], ["あね"]],
    ["作", "N4", 7, ["make","production","prepare"], ["さく","さ"], ["つくる"]],
    ["家", "N4", 10, ["house","home","family"], ["か","け"], ["いえ","うち"]],
    ["犬", "N4", 4, ["dog"], ["けん"], ["いぬ"]],
    ["楽", "N4", 13, ["fun","ease","music"], ["がく","らく"], ["たのしい","たのしむ"]],
    ["妹", "N4", 8, ["younger sister"], ["まい"], ["いもうと"]],
    ["兄", "N4", 5, ["elder brother","big brother"], ["きょう","けい"], ["あに"]],
    ["計", "N4", 9, ["measure","plan"], ["けい"], ["はかる"]],
    ["紙", "N4", 10, ["paper"], ["し"], ["かみ"]],
    ["静", "N3", 14, ["quiet"], ["せい"], ["しずか","しずまる"]],
    ["町", "N4", 7, ["town","village","block"], ["ちょう"], ["まち"]],
    ["元", "N4", 4, ["origin","former"], ["げん","がん"], ["もと"]],
    ["早", "N4", 6, ["early","fast"], ["そう"], ["はやい"]],
    ["起", "N4", 10, ["rouse","wake up","get up"], ["き"], ["おきる","おこす"]],
    ["薬", "N3", 16, ["medicine","chemical"], ["やく"], ["くすり"]],
    ["院", "N4", 10, ["institution","hall"], ["いん"], []],
    ["持", "N4", 9, ["hold","have"], ["じ"], ["もつ"]],
    ["止", "N4", 4, ["stop","halt"], ["し"], ["とまる","とめる","やめる"]],
    ["終", "N4", 11, ["end","finish"], ["しゅう"], ["おわる","おえる"]],
    ["末", "N3", 5, ["end","close","tip"], ["まつ"], ["すえ"]],
    ["夜", "N4", 8, ["night","evening"], ["や"], ["よる","よ"]],
    // Vocab Unit 1 · Meeting people.
    ["僕", "N1", 14, ["I (male)","me","servant"], ["ぼく"], []],
    ["自", "N4", 6, ["oneself"], ["じ","し"], ["みずから"]],
    ["紹", "N2", 11, ["introduce","inherit","help"], ["しょう"], []],
    ["介", "N2", 4, ["mediate","jammed in","concern oneself with"], ["かい"], []],
    ["違", "N3", 13, ["difference","differ"], ["い"], ["ちがう","ちがい"]],
    ["身", "No JLPT level", 7, ["somebody","person","one's station in life"], ["しん"], ["み"]],
    ["英", "N4", 8, ["England","English","outstanding"], ["えい"], []],
    ["韓", "No JLPT level", 18, ["Korea"], ["かん"], []],
    ["久", "N2", 3, ["long time","old story"], ["きゅう","く"], ["ひさしい"]],
    ["挨", "No JLPT level", 10, ["approach","draw near","push open"], ["あい"], []],
    ["拶", "No JLPT level", 9, ["be imminent","draw close"], ["さつ"], []],
    ["辞", "N3", 13, ["word","term","resign"], ["じ"], ["やめる"]],
    ["儀", "N1", 15, ["ceremony","rule","affair"], ["ぎ"], []]
  ];

  const visibleWord = (word) => (Array.isArray(word?.segments) ? word.segments : [])
    .map((segment) => typeof segment === "string" ? segment : String(segment?.base || ""))
    .join("") || String(word?.expression || "");
  const WORDS = Array.isArray(vocabulary?.WORDS) ? vocabulary.WORDS : [];

  // Everyday N5 vocabulary written with the kanji, shortest first.
  function wordsFor(character, limit = 4) {
    return WORDS.filter((word) => visibleWord(word).includes(character))
      .sort((left, right) => visibleWord(left).length - visibleWord(right).length || (Number(left.sourceIndex) || 0) - (Number(right.sourceIndex) || 0))
      .filter((word, index, rows) => rows.findIndex((other) => visibleWord(other) === visibleWord(word)) === index)
      .slice(0, limit);
  }

  const ENTRIES = Object.freeze(RAW.map(([character, jlpt, strokes, meanings, onReadings, kunReadings]) => Object.freeze({
    character,
    jlpt,
    strokes,
    meanings: Object.freeze(meanings),
    onReadings: Object.freeze(onReadings),
    kunReadings: Object.freeze(kunReadings)
  })));
  const BY_CHARACTER = new Map(ENTRIES.map((entry) => [entry.character, entry]));

  return Object.freeze({
    ENTRIES,
    entryByCharacter: (character) => BY_CHARACTER.get(character) || null,
    wordsFor
  });
});
