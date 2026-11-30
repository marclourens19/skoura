(function initKanaData(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.KanaData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

const makeKana = (script, category, rows) =>
  rows.map(([character, ...answers]) => ({ character, answers, script, category }));

const HIRAGANA = [
  ...makeKana("hiragana", "basic", [
    ["あ","a"],["い","i"],["う","u"],["え","e"],["お","o"],
    ["か","ka"],["き","ki"],["く","ku"],["け","ke"],["こ","ko"],
    ["さ","sa"],["し","shi","si"],["す","su"],["せ","se"],["そ","so"],
    ["た","ta"],["ち","chi","ti"],["つ","tsu","tu"],["て","te"],["と","to"],
    ["な","na"],["に","ni"],["ぬ","nu"],["ね","ne"],["の","no"],
    ["は","ha"],["ひ","hi"],["ふ","fu","hu"],["へ","he"],["ほ","ho"],
    ["ま","ma"],["み","mi"],["む","mu"],["め","me"],["も","mo"],
    ["や","ya"],["ゆ","yu"],["よ","yo"],
    ["ら","ra"],["り","ri"],["る","ru"],["れ","re"],["ろ","ro"],
    ["わ","wa"],["を","wo","o"],["ん","n","nn"]
  ]),
  ...makeKana("hiragana", "dakuten", [
    ["が","ga"],["ぎ","gi"],["ぐ","gu"],["げ","ge"],["ご","go"],
    ["ざ","za"],["じ","ji","zi"],["ず","zu"],["ぜ","ze"],["ぞ","zo"],
    ["だ","da"],["ぢ","ji","di"],["づ","zu","du"],["で","de"],["ど","do"],
    ["ば","ba"],["び","bi"],["ぶ","bu"],["べ","be"],["ぼ","bo"],
    ["ぱ","pa"],["ぴ","pi"],["ぷ","pu"],["ぺ","pe"],["ぽ","po"]
  ]),
  ...makeKana("hiragana", "combinations", [
    ["きゃ","kya"],["きゅ","kyu"],["きょ","kyo"],
    ["しゃ","sha","sya"],["しゅ","shu","syu"],["しょ","sho","syo"],
    ["ちゃ","cha","tya"],["ちゅ","chu","tyu"],["ちょ","cho","tyo"],
    ["にゃ","nya"],["にゅ","nyu"],["にょ","nyo"],
    ["ひゃ","hya"],["ひゅ","hyu"],["ひょ","hyo"],
    ["みゃ","mya"],["みゅ","myu"],["みょ","myo"],
    ["りゃ","rya"],["りゅ","ryu"],["りょ","ryo"],
    ["ぎゃ","gya"],["ぎゅ","gyu"],["ぎょ","gyo"],
    ["じゃ","ja","jya","zya"],["じゅ","ju","jyu","zyu"],["じょ","jo","jyo","zyo"],
    ["びゃ","bya"],["びゅ","byu"],["びょ","byo"],
    ["ぴゃ","pya"],["ぴゅ","pyu"],["ぴょ","pyo"]
  ])
];

const KATAKANA = [
  ...makeKana("katakana", "basic", [
    ["ア","a"],["イ","i"],["ウ","u"],["エ","e"],["オ","o"],
    ["カ","ka"],["キ","ki"],["ク","ku"],["ケ","ke"],["コ","ko"],
    ["サ","sa"],["シ","shi","si"],["ス","su"],["セ","se"],["ソ","so"],
    ["タ","ta"],["チ","chi","ti"],["ツ","tsu","tu"],["テ","te"],["ト","to"],
    ["ナ","na"],["ニ","ni"],["ヌ","nu"],["ネ","ne"],["ノ","no"],
    ["ハ","ha"],["ヒ","hi"],["フ","fu","hu"],["ヘ","he"],["ホ","ho"],
    ["マ","ma"],["ミ","mi"],["ム","mu"],["メ","me"],["モ","mo"],
    ["ヤ","ya"],["ユ","yu"],["ヨ","yo"],
    ["ラ","ra"],["リ","ri"],["ル","ru"],["レ","re"],["ロ","ro"],
    ["ワ","wa"],["ヲ","wo","o"],["ン","n","nn"]
  ]),
  ...makeKana("katakana", "dakuten", [
    ["ガ","ga"],["ギ","gi"],["グ","gu"],["ゲ","ge"],["ゴ","go"],
    ["ザ","za"],["ジ","ji","zi"],["ズ","zu"],["ゼ","ze"],["ゾ","zo"],
    ["ダ","da"],["ヂ","ji","di"],["ヅ","zu","du"],["デ","de"],["ド","do"],
    ["バ","ba"],["ビ","bi"],["ブ","bu"],["ベ","be"],["ボ","bo"],
    ["パ","pa"],["ピ","pi"],["プ","pu"],["ペ","pe"],["ポ","po"]
  ]),
  ...makeKana("katakana", "combinations", [
    ["キャ","kya"],["キュ","kyu"],["キョ","kyo"],
    ["シャ","sha","sya"],["シュ","shu","syu"],["ショ","sho","syo"],
    ["チャ","cha","tya"],["チュ","chu","tyu"],["チョ","cho","tyo"],
    ["ニャ","nya"],["ニュ","nyu"],["ニョ","nyo"],
    ["ヒャ","hya"],["ヒュ","hyu"],["ヒョ","hyo"],
    ["ミャ","mya"],["ミュ","myu"],["ミョ","myo"],
    ["リャ","rya"],["リュ","ryu"],["リョ","ryo"],
    ["ギャ","gya"],["ギュ","gyu"],["ギョ","gyo"],
    ["ジャ","ja","jya","zya"],["ジュ","ju","jyu","zyu"],["ジョ","jo","jyo","zyo"],
    ["ビャ","bya"],["ビュ","byu"],["ビョ","byo"],
    ["ピャ","pya"],["ピュ","pyu"],["ピョ","pyo"]
  ])
];

const ALL_KANA = [...HIRAGANA, ...KATAKANA];

const kanaKey = (kana) => `${kana.script}:${kana.character}`;
const CONFUSION_GROUPS = [
  ["hiragana:ぬ", "hiragana:め"],
  ["hiragana:ね", "hiragana:れ", "hiragana:わ"],
  ["hiragana:さ", "hiragana:ち"],
  ["hiragana:る", "hiragana:ろ"],
  ["hiragana:あ", "hiragana:お"],
  ["katakana:シ", "katakana:ツ"],
  ["katakana:ソ", "katakana:ン"],
  ["katakana:ク", "katakana:ケ"],
  ["katakana:ウ", "katakana:ワ"],
  ["katakana:フ", "katakana:ワ"]
];

function confusionKeysFor(key) {
  return CONFUSION_GROUPS
    .filter((group) => group.includes(key))
    .flatMap((group) => group.filter((candidate) => candidate !== key));
}

function kanaFromKey(key) {
  return ALL_KANA.find((kana) => kanaKey(kana) === key);
}

// The practice setup groups kana into the rows of the gojuon table. Each entry
// is [row id, label, size], read in the same order as the lists above, so a row
// is a slice of its category rather than a second copy of the characters.
const ROW_LAYOUT = {
  basic: [["a", "a", 5], ["k", "ka", 5], ["s", "sa", 5], ["t", "ta", 5], ["n", "na", 5],
    ["h", "ha", 5], ["m", "ma", 5], ["y", "ya", 3], ["r", "ra", 5], ["w", "wa", 3]],
  dakuten: [["g", "ga", 5], ["z", "za", 5], ["d", "da", 5], ["b", "ba", 5], ["p", "pa", 5]],
  combinations: [["ky", "kya", 3], ["sh", "sha", 3], ["ch", "cha", 3], ["ny", "nya", 3],
    ["hy", "hya", 3], ["my", "mya", 3], ["ry", "rya", 3], ["gy", "gya", 3], ["j", "ja", 3],
    ["by", "bya", 3], ["py", "pya", 3]]
};

// Rows for one script: { id, category, label, kana }. The id is shared by a
// hiragana row and its katakana counterpart ("basic-k"), so one tile can stand
// for both scripts.
function kanaRows(script) {
  const scriptKana = ALL_KANA.filter((kana) => kana.script === script);
  return Object.entries(ROW_LAYOUT).flatMap(([category, rows]) => {
    const categoryKana = scriptKana.filter((kana) => kana.category === category);
    let start = 0;
    return rows.map(([row, label, size]) => {
      const kana = categoryKana.slice(start, start + size);
      start += size;
      return { id: `${category}-${row}`, category, label, kana };
    });
  });
}

  return Object.freeze({
    HIRAGANA,
    KATAKANA,
    ALL_KANA,
    CONFUSION_GROUPS,
    kanaKey,
    kanaFromKey,
    kanaRows,
    confusionKeysFor
  });
});
