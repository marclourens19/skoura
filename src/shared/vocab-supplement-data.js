(function exposeVocabSupplementData(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VocabSupplementData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabSupplementData() {
  // Words the Vocab course teaches beyond the 720-word N5 reference list:
  // greetings and words the Grammar lessons use (source "g"), headwords a
  // cross-check found missing ("x") and their pairs ("p"). Records share the
  // N5 list's shape so either can be drawn by the same code, and live apart
  // so the reference list, and the Kanji course built from it, stay as they
  // are. The Kanji course's own words (kanji-foundation-*) are not repeated.
  const WORDS = Object.freeze([
  {
    "id": "vocab-hajimemashite",
    "expression": "はじめまして",
    "alternatives": [],
    "segments": [
      "はじめまして"
    ],
    "kana": "はじめまして",
    "alternateReadings": [],
    "romaji": [
      "hajimemashite",
      "hazimemasite"
    ],
    "meanings": [
      "nice to meet you"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20000,
    "source": "g"
  },
  {
    "id": "vocab-yoroshiku-onegaishimasu",
    "expression": "よろしくおねがいします",
    "alternatives": [],
    "segments": [
      "よろしくおねがいします"
    ],
    "kana": "よろしくおねがいします",
    "alternateReadings": [],
    "romaji": [
      "yoroshikuonegaishimasu",
      "yorosikuonegaisimasu"
    ],
    "meanings": [
      "pleased to meet you",
      "please treat me well"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20001,
    "source": "g",
    "note": "At the end of an introduction this expresses goodwill and a wish for a good relationship. In requests it can ask for cooperation. It is not interchangeable with はじめまして in every context."
  },
  {
    "id": "vocab-konnichiwa",
    "expression": "こんにちは",
    "alternatives": [],
    "segments": [
      "こんにちは"
    ],
    "kana": "こんにちは",
    "alternateReadings": [],
    "romaji": [
      "konnichiwa",
      "konnichiha",
      "konnitiha"
    ],
    "meanings": [
      "hello",
      "good afternoon"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20002,
    "source": "g"
  },
  {
    "id": "vocab-konbanwa",
    "expression": "こんばんは",
    "alternatives": [],
    "segments": [
      "こんばんは"
    ],
    "kana": "こんばんは",
    "alternateReadings": [],
    "romaji": [
      "konbanwa",
      "kombanwa",
      "konbanha"
    ],
    "meanings": [
      "good evening"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20003,
    "source": "g"
  },
  {
    "id": "vocab-sumimasen",
    "expression": "すみません",
    "alternatives": [],
    "segments": [
      "すみません"
    ],
    "kana": "すみません",
    "alternateReadings": [],
    "romaji": [
      "sumimasen"
    ],
    "meanings": [
      "excuse me",
      "sorry"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20004,
    "source": "g"
  },
  {
    "id": "vocab-ohayou-gozaimasu",
    "expression": "おはようございます",
    "alternatives": [],
    "segments": [
      "おはようございます"
    ],
    "kana": "おはようございます",
    "alternateReadings": [],
    "romaji": [
      "ohayougozaimasu",
      "ohayogozaimasu"
    ],
    "meanings": [
      "good morning"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20005,
    "source": "x"
  },
  {
    "id": "vocab-sayounara",
    "expression": "さようなら",
    "alternatives": [],
    "segments": [
      "さようなら"
    ],
    "kana": "さようなら",
    "alternateReadings": [],
    "romaji": [
      "sayounara",
      "sayonara"
    ],
    "meanings": [
      "goodbye"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20006,
    "source": "x"
  },
  {
    "id": "vocab-arigatou-gozaimasu",
    "expression": "ありがとうございます",
    "alternatives": [],
    "segments": [
      "ありがとうございます"
    ],
    "kana": "ありがとうございます",
    "alternateReadings": [],
    "romaji": [
      "arigatougozaimasu",
      "arigatogozaimasu"
    ],
    "meanings": [
      "thank you"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20007,
    "source": "x"
  },
  {
    "id": "vocab-douitashimashite",
    "expression": "どういたしまして",
    "alternatives": [],
    "segments": [
      "どういたしまして"
    ],
    "kana": "どういたしまして",
    "alternateReadings": [],
    "romaji": [
      "douitashimashite",
      "douitasimasite",
      "doitashimashite",
      "doitasimasite"
    ],
    "meanings": [
      "you're welcome"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20008,
    "source": "x"
  },
  {
    "id": "vocab-kochirakoso",
    "expression": "こちらこそ",
    "alternatives": [],
    "segments": [
      "こちらこそ"
    ],
    "kana": "こちらこそ",
    "alternateReadings": [],
    "romaji": [
      "kochirakoso",
      "kotirakoso"
    ],
    "meanings": [
      "likewise",
      "the pleasure is mine"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20009,
    "source": "x"
  },
  {
    "id": "vocab-dewa-mata",
    "expression": "では、また",
    "alternatives": [],
    "segments": [
      "では、また"
    ],
    "kana": "では、また",
    "alternateReadings": [],
    "romaji": [
      "dewamata",
      "dehamata"
    ],
    "meanings": [
      "see you then"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20010,
    "source": "x"
  },
  {
    "id": "vocab-ogenkide",
    "expression": "お元気で",
    "alternatives": [],
    "segments": [
      "お",
      {
        "base": "元気",
        "reading": "げんき"
      },
      "で"
    ],
    "kana": "おげんきで",
    "alternateReadings": [],
    "romaji": [
      "ogenkide"
    ],
    "meanings": [
      "take care (when parting)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20011,
    "source": "x",
    "note": "A parting wish meaning stay well or take care, especially when you will be apart for some time."
  },
  {
    "id": "vocab-ie-no",
    "expression": "いえ",
    "alternatives": [],
    "segments": [
      "いえ"
    ],
    "kana": "いえ",
    "alternateReadings": [],
    "romaji": [
      "ie"
    ],
    "meanings": [
      "no (softer than いいえ)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20012,
    "source": "x"
  },
  {
    "id": "vocab-sou-desu-ka",
    "expression": "そうですか",
    "alternatives": [],
    "segments": [
      "そうですか"
    ],
    "kana": "そうですか",
    "alternateReadings": [],
    "romaji": [
      "soudesuka",
      "sodesuka"
    ],
    "meanings": [
      "is that so?",
      "I see"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20013,
    "source": "x"
  },
  {
    "id": "vocab-sou-desu-ne",
    "expression": "そうですね",
    "alternatives": [],
    "segments": [
      "そうですね"
    ],
    "kana": "そうですね",
    "alternateReadings": [],
    "romaji": [
      "soudesune",
      "sodesune"
    ],
    "meanings": [
      "that's right",
      "let me see"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20014,
    "source": "x"
  },
  {
    "id": "vocab-anou",
    "expression": "あのう",
    "alternatives": [],
    "segments": [
      "あのう"
    ],
    "kana": "あのう",
    "alternateReadings": [],
    "romaji": [
      "anou",
      "ano"
    ],
    "meanings": [
      "um",
      "excuse me"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20015,
    "source": "x"
  },
  {
    "id": "vocab-boku",
    "expression": "僕",
    "alternatives": [],
    "segments": [
      {
        "base": "僕",
        "reading": "ぼく"
      }
    ],
    "kana": "ぼく",
    "alternateReadings": [],
    "romaji": [
      "boku"
    ],
    "meanings": [
      "I (used by boys and men)"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20016,
    "source": "x"
  },
  {
    "id": "vocab-nihonjin",
    "expression": "日本人",
    "alternatives": [],
    "segments": [
      {
        "base": "日本人",
        "reading": "にほんじん"
      }
    ],
    "kana": "にほんじん",
    "alternateReadings": [],
    "romaji": [
      "nihonjin",
      "nihonzin"
    ],
    "meanings": [
      "Japanese person"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20017,
    "source": "g"
  },
  {
    "id": "vocab-amerika",
    "expression": "アメリカ",
    "alternatives": [],
    "segments": [
      "アメリカ"
    ],
    "kana": "アメリカ",
    "alternateReadings": [],
    "romaji": [
      "amerika"
    ],
    "meanings": [
      "the United States",
      "America"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20018,
    "source": "x"
  },
  {
    "id": "vocab-okuni",
    "expression": "お国",
    "alternatives": [],
    "segments": [
      "お",
      {
        "base": "国",
        "reading": "くに"
      }
    ],
    "kana": "おくに",
    "alternateReadings": [],
    "romaji": [
      "okuni"
    ],
    "meanings": [
      "(your) country"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20019,
    "source": "x"
  },
  {
    "id": "vocab-toukyou",
    "expression": "東京",
    "alternatives": [],
    "segments": [
      {
        "base": "東京",
        "reading": "とうきょう"
      }
    ],
    "kana": "とうきょう",
    "alternateReadings": [],
    "romaji": [
      "toukyou",
      "tokyo"
    ],
    "meanings": [
      "Tokyo"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20020,
    "source": "x"
  },
  {
    "id": "vocab-kyouto",
    "expression": "京都",
    "alternatives": [],
    "segments": [
      {
        "base": "京都",
        "reading": "きょうと"
      }
    ],
    "kana": "きょうと",
    "alternateReadings": [],
    "romaji": [
      "kyouto",
      "kyoto"
    ],
    "meanings": [
      "Kyoto"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20021,
    "source": "x"
  },
  {
    "id": "vocab-sakura",
    "expression": "さくら",
    "alternatives": [],
    "segments": [
      "さくら"
    ],
    "kana": "さくら",
    "alternateReadings": [],
    "romaji": [
      "sakura"
    ],
    "meanings": [
      "cherry blossom"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20022,
    "source": "g"
  },
  {
    "id": "vocab-tsu-counter",
    "expression": "～つ",
    "alternatives": [],
    "segments": [
      "～つ"
    ],
    "kana": "～つ",
    "alternateReadings": [],
    "romaji": [
      "tsu",
      "tu"
    ],
    "meanings": [
      "counter for things (one to nine)"
    ],
    "partOfSpeech": "Suffix",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20023,
    "source": "x"
  },
  {
    "id": "vocab-nansai",
    "expression": "なんさい",
    "alternatives": [],
    "segments": [
      "なんさい"
    ],
    "kana": "なんさい",
    "alternateReadings": [],
    "romaji": [
      "nansai"
    ],
    "meanings": [
      "how old"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20024,
    "source": "g"
  },
  {
    "id": "vocab-keshigomu",
    "expression": "消しゴム",
    "alternatives": [],
    "segments": [
      {
        "base": "消",
        "reading": "け"
      },
      "しゴム"
    ],
    "kana": "けしゴム",
    "alternateReadings": [],
    "romaji": [
      "keshigomu",
      "kesigomu"
    ],
    "meanings": [
      "eraser"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20025,
    "source": "x"
  },
  {
    "id": "vocab-memo",
    "expression": "メモ",
    "alternatives": [],
    "segments": [
      "メモ"
    ],
    "kana": "メモ",
    "alternateReadings": [],
    "romaji": [
      "memo"
    ],
    "meanings": [
      "memo",
      "note"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20026,
    "source": "x"
  },
  {
    "id": "vocab-kafe",
    "expression": "カフェ",
    "alternatives": [],
    "segments": [
      "カフェ"
    ],
    "kana": "カフェ",
    "alternateReadings": [],
    "romaji": [
      "kafe"
    ],
    "meanings": [
      "café",
      "cafe"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20027,
    "source": "g"
  },
  {
    "id": "vocab-basutei",
    "expression": "バス停",
    "alternatives": [],
    "segments": [
      "バス",
      {
        "base": "停",
        "reading": "てい"
      }
    ],
    "kana": "バスてい",
    "alternateReadings": [],
    "romaji": [
      "basutei"
    ],
    "meanings": [
      "bus stop"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20028,
    "source": "x"
  },
  {
    "id": "vocab-gomennasai",
    "expression": "ごめんなさい",
    "alternatives": [],
    "segments": [
      "ごめんなさい"
    ],
    "kana": "ごめんなさい",
    "alternateReadings": [],
    "romaji": [
      "gomennasai"
    ],
    "meanings": [
      "I'm sorry"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20029,
    "source": "x"
  },
  {
    "id": "vocab-un",
    "expression": "うん",
    "alternatives": [],
    "segments": [
      "うん"
    ],
    "kana": "うん",
    "alternateReadings": [],
    "romaji": [
      "un"
    ],
    "meanings": [
      "yeah (casual yes)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20030,
    "source": "g"
  },
  {
    "id": "vocab-uun-nope",
    "expression": "ううん",
    "alternatives": [],
    "segments": [
      "ううん"
    ],
    "kana": "ううん",
    "alternateReadings": [],
    "romaji": [
      "uun"
    ],
    "meanings": [
      "nope (casual no)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20031,
    "source": "g"
  },
  {
    "id": "vocab-nanji",
    "expression": "何時",
    "alternatives": [],
    "segments": [
      {
        "base": "何時",
        "reading": "なんじ"
      }
    ],
    "kana": "なんじ",
    "alternateReadings": [],
    "romaji": [
      "nanji",
      "nanzi"
    ],
    "meanings": [
      "what time"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20032,
    "source": "g"
  },
  {
    "id": "vocab-nichikan",
    "expression": "～日間",
    "alternatives": [],
    "segments": [
      "～",
      {
        "base": "日間",
        "reading": "にちかん"
      }
    ],
    "kana": "～にちかん",
    "alternateReadings": [],
    "romaji": [
      "nichikan",
      "nitikan"
    ],
    "meanings": [
      "for ... days"
    ],
    "partOfSpeech": "Suffix",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20033,
    "source": "x",
    "note": "A duration suffix. Whole forms have sound changes: 二日間 is ふつかかん and 三日間 is みっかかん. One day is normally 一日（いちにち）."
  },
  {
    "id": "vocab-sakki",
    "expression": "さっき",
    "alternatives": [],
    "segments": [
      "さっき"
    ],
    "kana": "さっき",
    "alternateReadings": [],
    "romaji": [
      "sakki"
    ],
    "meanings": [
      "a moment ago"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20034,
    "source": "g"
  },
  {
    "id": "vocab-sorosoro",
    "expression": "そろそろ",
    "alternatives": [],
    "segments": [
      "そろそろ"
    ],
    "kana": "そろそろ",
    "alternateReadings": [],
    "romaji": [
      "sorosoro"
    ],
    "meanings": [
      "soon",
      "it's about time"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20035,
    "source": "g"
  },
  {
    "id": "vocab-saigo",
    "expression": "最後",
    "alternatives": [],
    "segments": [
      {
        "base": "最後",
        "reading": "さいご"
      }
    ],
    "kana": "さいご",
    "alternateReadings": [],
    "romaji": [
      "saigo"
    ],
    "meanings": [
      "the last",
      "the end"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20036,
    "source": "x"
  },
  {
    "id": "vocab-hajimeni",
    "expression": "初めに",
    "alternatives": [],
    "segments": [
      {
        "base": "初",
        "reading": "はじ"
      },
      "めに"
    ],
    "kana": "はじめに",
    "alternateReadings": [],
    "romaji": [
      "hajimeni",
      "hazimeni"
    ],
    "meanings": [
      "first",
      "at the start"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20037,
    "source": "x"
  },
  {
    "id": "vocab-undousuru",
    "expression": "運動する",
    "alternatives": [],
    "segments": [
      {
        "base": "運動",
        "reading": "うんどう"
      },
      "する"
    ],
    "kana": "うんどうする",
    "alternateReadings": [],
    "romaji": [
      "undousuru",
      "undosuru"
    ],
    "meanings": [
      "to exercise"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [],
    "sourceIndex": 20038,
    "source": "g"
  },
  {
    "id": "vocab-onigiri",
    "expression": "おにぎり",
    "alternatives": [],
    "segments": [
      "おにぎり"
    ],
    "kana": "おにぎり",
    "alternateReadings": [],
    "romaji": [
      "onigiri"
    ],
    "meanings": [
      "rice ball"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20039,
    "source": "x"
  },
  {
    "id": "vocab-pasokon",
    "expression": "パソコン",
    "alternatives": [],
    "segments": [
      "パソコン"
    ],
    "kana": "パソコン",
    "alternateReadings": [],
    "romaji": [
      "pasokon"
    ],
    "meanings": [
      "computer",
      "PC"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20040,
    "source": "g"
  },
  {
    "id": "vocab-konbini",
    "expression": "コンビニ",
    "alternatives": [],
    "segments": [
      "コンビニ"
    ],
    "kana": "コンビニ",
    "alternateReadings": [],
    "romaji": [
      "konbini"
    ],
    "meanings": [
      "convenience store"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20041,
    "source": "g"
  },
  {
    "id": "vocab-itadakimasu",
    "expression": "いただきます",
    "alternatives": [],
    "segments": [
      "いただきます"
    ],
    "kana": "いただきます",
    "alternateReadings": [],
    "romaji": [
      "itadakimasu"
    ],
    "meanings": [
      "said before eating"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20042,
    "source": "x"
  },
  {
    "id": "vocab-gochisousama-deshita",
    "expression": "ごちそうさまでした",
    "alternatives": [],
    "segments": [
      "ごちそうさまでした"
    ],
    "kana": "ごちそうさまでした",
    "alternateReadings": [],
    "romaji": [
      "gochisousamadeshita",
      "gotisousamadesita",
      "gochisosamadeshita",
      "gotisosamadesita"
    ],
    "meanings": [
      "said after eating"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20043,
    "source": "x"
  },
  {
    "id": "vocab-ittekimasu",
    "expression": "いってきます",
    "alternatives": [],
    "segments": [
      "いってきます"
    ],
    "kana": "いってきます",
    "alternateReadings": [],
    "romaji": [
      "ittekimasu"
    ],
    "meanings": [
      "I'm off (leaving home)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20044,
    "source": "x"
  },
  {
    "id": "vocab-itterasshai",
    "expression": "いってらっしゃい",
    "alternatives": [],
    "segments": [
      "いってらっしゃい"
    ],
    "kana": "いってらっしゃい",
    "alternateReadings": [],
    "romaji": [
      "itterasshai",
      "itterassyai"
    ],
    "meanings": [
      "see you later (to someone leaving)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20045,
    "source": "p"
  },
  {
    "id": "vocab-tadaima",
    "expression": "ただいま",
    "alternatives": [],
    "segments": [
      "ただいま"
    ],
    "kana": "ただいま",
    "alternateReadings": [],
    "romaji": [
      "tadaima"
    ],
    "meanings": [
      "I'm home"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20046,
    "source": "x"
  },
  {
    "id": "vocab-okaerinasai",
    "expression": "おかえりなさい",
    "alternatives": [],
    "segments": [
      "おかえりなさい"
    ],
    "kana": "おかえりなさい",
    "alternateReadings": [],
    "romaji": [
      "okaerinasai"
    ],
    "meanings": [
      "welcome home"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20047,
    "source": "p"
  },
  {
    "id": "vocab-oyasuminasai",
    "expression": "おやすみなさい",
    "alternatives": [],
    "segments": [
      "おやすみなさい"
    ],
    "kana": "おやすみなさい",
    "alternateReadings": [],
    "romaji": [
      "oyasuminasai"
    ],
    "meanings": [
      "good night"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20048,
    "source": "x"
  },
  {
    "id": "vocab-nanyoubi",
    "expression": "何曜日",
    "alternatives": [],
    "segments": [
      {
        "base": "何曜日",
        "reading": "なんようび"
      }
    ],
    "kana": "なんようび",
    "alternateReadings": [],
    "romaji": [
      "nan'youbi",
      "nanyoubi",
      "nanyobi"
    ],
    "meanings": [
      "what day of the week"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20049,
    "source": "g"
  },
  {
    "id": "vocab-shuumatsu",
    "expression": "週末",
    "alternatives": [],
    "segments": [
      {
        "base": "週末",
        "reading": "しゅうまつ"
      }
    ],
    "kana": "しゅうまつ",
    "alternateReadings": [],
    "romaji": [
      "shuumatsu",
      "syuumatu",
      "shumatsu",
      "syumatu"
    ],
    "meanings": [
      "weekend"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20050,
    "source": "g"
  },
  {
    "id": "vocab-ka-tuesday",
    "expression": "火",
    "alternatives": [],
    "segments": [
      {
        "base": "火",
        "reading": "か"
      }
    ],
    "kana": "か",
    "alternateReadings": [],
    "romaji": [
      "ka"
    ],
    "meanings": [
      "Tuesday (short for 火曜日)"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20051,
    "source": "x"
  },
  {
    "id": "vocab-kin-friday",
    "expression": "金",
    "alternatives": [],
    "segments": [
      {
        "base": "金",
        "reading": "きん"
      }
    ],
    "kana": "きん",
    "alternateReadings": [],
    "romaji": [
      "kin"
    ],
    "meanings": [
      "Friday (short for 金曜日)"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20052,
    "source": "x"
  },
  {
    "id": "vocab-shuu",
    "expression": "週",
    "alternatives": [],
    "segments": [
      {
        "base": "週",
        "reading": "しゅう"
      }
    ],
    "kana": "しゅう",
    "alternateReadings": [],
    "romaji": [
      "shuu",
      "syuu",
      "shu",
      "syu"
    ],
    "meanings": [
      "week"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20053,
    "source": "x"
  },
  {
    "id": "vocab-nannichi",
    "expression": "何日",
    "alternatives": [],
    "segments": [
      {
        "base": "何日",
        "reading": "なんにち"
      }
    ],
    "kana": "なんにち",
    "alternateReadings": [],
    "romaji": [
      "nannichi",
      "nanniti"
    ],
    "meanings": [
      "what date",
      "how many days"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20054,
    "source": "x"
  },
  {
    "id": "vocab-panya",
    "expression": "パン屋",
    "alternatives": [],
    "segments": [
      "パン",
      {
        "base": "屋",
        "reading": "や"
      }
    ],
    "kana": "パンや",
    "alternateReadings": [],
    "romaji": [
      "pan'ya",
      "panya"
    ],
    "meanings": [
      "bakery"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20055,
    "source": "x"
  },
  {
    "id": "vocab-honya",
    "expression": "本屋",
    "alternatives": [],
    "segments": [
      {
        "base": "本屋",
        "reading": "ほんや"
      }
    ],
    "kana": "ほんや",
    "alternateReadings": [],
    "romaji": [
      "hon'ya",
      "honya"
    ],
    "meanings": [
      "bookshop",
      "bookstore"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20056,
    "source": "x"
  },
  {
    "id": "vocab-sushiya",
    "expression": "すし屋",
    "alternatives": [],
    "segments": [
      "すし",
      {
        "base": "屋",
        "reading": "や"
      }
    ],
    "kana": "すしや",
    "alternateReadings": [],
    "romaji": [
      "sushiya",
      "susiya"
    ],
    "meanings": [
      "sushi restaurant"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20057,
    "source": "x"
  },
  {
    "id": "vocab-irasshaimase",
    "expression": "いらっしゃいませ",
    "alternatives": [],
    "segments": [
      "いらっしゃいませ"
    ],
    "kana": "いらっしゃいませ",
    "alternateReadings": [],
    "romaji": [
      "irasshaimase",
      "irassyaimase"
    ],
    "meanings": [
      "welcome (in a shop)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20058,
    "source": "x"
  },
  {
    "id": "vocab-onegaishimasu",
    "expression": "おねがいします",
    "alternatives": [],
    "segments": [
      "おねがいします"
    ],
    "kana": "おねがいします",
    "alternateReadings": [],
    "romaji": [
      "onegaishimasu",
      "onegaisimasu"
    ],
    "meanings": [
      "please (when asking for something)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20059,
    "source": "x"
  },
  {
    "id": "vocab-erabu",
    "expression": "選ぶ",
    "alternatives": [],
    "segments": [
      {
        "base": "選",
        "reading": "えら"
      },
      "ぶ"
    ],
    "kana": "えらぶ",
    "alternateReadings": [],
    "romaji": [
      "erabu"
    ],
    "meanings": [
      "to choose"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [],
    "sourceIndex": 20060,
    "source": "x"
  },
  {
    "id": "vocab-ichido",
    "expression": "一度",
    "alternatives": [],
    "segments": [
      {
        "base": "一度",
        "reading": "いちど"
      }
    ],
    "kana": "いちど",
    "alternateReadings": [],
    "romaji": [
      "ichido",
      "itido"
    ],
    "meanings": [
      "once",
      "one time"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20061,
    "source": "x"
  },
  {
    "id": "vocab-sou-shimashou",
    "expression": "そうしましょう",
    "alternatives": [],
    "segments": [
      "そうしましょう"
    ],
    "kana": "そうしましょう",
    "alternateReadings": [],
    "romaji": [
      "soushimashou",
      "sousimasyou",
      "soshimasho",
      "sosimasyo"
    ],
    "meanings": [
      "let's do that"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20062,
    "source": "x"
  },
  {
    "id": "vocab-sakkaa",
    "expression": "サッカー",
    "alternatives": [],
    "segments": [
      "サッカー"
    ],
    "kana": "サッカー",
    "alternateReadings": [],
    "romaji": [
      "sakkaa",
      "sakka"
    ],
    "meanings": [
      "football",
      "soccer"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20063,
    "source": "x"
  },
  {
    "id": "vocab-tenisu",
    "expression": "テニス",
    "alternatives": [],
    "segments": [
      "テニス"
    ],
    "kana": "テニス",
    "alternateReadings": [],
    "romaji": [
      "tenisu"
    ],
    "meanings": [
      "tennis"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20064,
    "source": "g"
  },
  {
    "id": "vocab-sushi",
    "expression": "すし",
    "alternatives": [],
    "segments": [
      "すし"
    ],
    "kana": "すし",
    "alternateReadings": [],
    "romaji": [
      "sushi",
      "susi"
    ],
    "meanings": [
      "sushi"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20065,
    "source": "x"
  },
  {
    "id": "vocab-ringo",
    "expression": "りんご",
    "alternatives": [],
    "segments": [
      "りんご"
    ],
    "kana": "りんご",
    "alternateReadings": [],
    "romaji": [
      "ringo"
    ],
    "meanings": [
      "apple"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20066,
    "source": "x"
  },
  {
    "id": "vocab-taitei",
    "expression": "たいてい",
    "alternatives": [],
    "segments": [
      "たいてい"
    ],
    "kana": "たいてい",
    "alternateReadings": [],
    "romaji": [
      "taitei"
    ],
    "meanings": [
      "usually"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20067,
    "source": "x"
  },
  {
    "id": "vocab-zenzen",
    "expression": "ぜんぜん",
    "alternatives": [],
    "segments": [
      "ぜんぜん"
    ],
    "kana": "ぜんぜん",
    "alternateReadings": [],
    "romaji": [
      "zenzen"
    ],
    "meanings": [
      "not at all (with a negative)"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20068,
    "source": "g"
  },
  {
    "id": "vocab-tamani",
    "expression": "たまに",
    "alternatives": [],
    "segments": [
      "たまに"
    ],
    "kana": "たまに",
    "alternateReadings": [],
    "romaji": [
      "tamani"
    ],
    "meanings": [
      "once in a while"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20069,
    "source": "g"
  },
  {
    "id": "vocab-sumaho",
    "expression": "スマホ",
    "alternatives": [],
    "segments": [
      "スマホ"
    ],
    "kana": "スマホ",
    "alternateReadings": [],
    "romaji": [
      "sumaho"
    ],
    "meanings": [
      "smartphone"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20070,
    "source": "g"
  },
  {
    "id": "vocab-douyatte",
    "expression": "どうやって",
    "alternatives": [],
    "segments": [
      "どうやって"
    ],
    "kana": "どうやって",
    "alternateReadings": [],
    "romaji": [
      "douyatte",
      "doyatte"
    ],
    "meanings": [
      "how",
      "in what way"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20071,
    "source": "g"
  },
  {
    "id": "vocab-repooto",
    "expression": "レポート",
    "alternatives": [],
    "segments": [
      "レポート"
    ],
    "kana": "レポート",
    "alternateReadings": [],
    "romaji": [
      "repooto",
      "repoto"
    ],
    "meanings": [
      "report",
      "paper"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20072,
    "source": "g"
  },
  {
    "id": "vocab-kotae",
    "expression": "答え",
    "alternatives": [],
    "segments": [
      {
        "base": "答",
        "reading": "こた"
      },
      "え"
    ],
    "kana": "こたえ",
    "alternateReadings": [],
    "romaji": [
      "kotae"
    ],
    "meanings": [
      "answer"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20073,
    "source": "x"
  },
  {
    "id": "vocab-bun",
    "expression": "文",
    "alternatives": [],
    "segments": [
      {
        "base": "文",
        "reading": "ぶん"
      }
    ],
    "kana": "ぶん",
    "alternateReadings": [],
    "romaji": [
      "bun"
    ],
    "meanings": [
      "sentence"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20074,
    "source": "x"
  },
  {
    "id": "vocab-tadashii",
    "expression": "正しい",
    "alternatives": [],
    "segments": [
      {
        "base": "正",
        "reading": "ただ"
      },
      "しい"
    ],
    "kana": "ただしい",
    "alternateReadings": [],
    "romaji": [
      "tadashii",
      "tadasii"
    ],
    "meanings": [
      "correct",
      "right"
    ],
    "partOfSpeech": "い-adjective",
    "categoryIds": [
      "i-adjectives"
    ],
    "genkiLessons": [],
    "sourceIndex": 20075,
    "source": "x"
  },
  {
    "id": "vocab-daitai",
    "expression": "だいたい",
    "alternatives": [],
    "segments": [
      "だいたい"
    ],
    "kana": "だいたい",
    "alternateReadings": [],
    "romaji": [
      "daitai"
    ],
    "meanings": [
      "about",
      "mostly"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20076,
    "source": "x"
  },
  {
    "id": "vocab-soshite",
    "expression": "そして",
    "alternatives": [],
    "segments": [
      "そして"
    ],
    "kana": "そして",
    "alternateReadings": [],
    "romaji": [
      "soshite",
      "sosite"
    ],
    "meanings": [
      "and",
      "and then"
    ],
    "partOfSpeech": "Conjunction",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20077,
    "source": "g"
  },
  {
    "id": "vocab-kantan",
    "expression": "簡単",
    "alternatives": [],
    "segments": [
      {
        "base": "簡単",
        "reading": "かんたん"
      }
    ],
    "kana": "かんたん",
    "alternateReadings": [],
    "romaji": [
      "kantan"
    ],
    "meanings": [
      "easy",
      "simple"
    ],
    "partOfSpeech": "な-adjective",
    "categoryIds": [
      "na-adjectives"
    ],
    "genkiLessons": [],
    "sourceIndex": 20078,
    "source": "x"
  },
  {
    "id": "vocab-toufu",
    "expression": "とうふ",
    "alternatives": [],
    "segments": [
      "とうふ"
    ],
    "kana": "とうふ",
    "alternateReadings": [],
    "romaji": [
      "toufu",
      "touhu",
      "tofu",
      "tohu"
    ],
    "meanings": [
      "tofu"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20079,
    "source": "x"
  },
  {
    "id": "vocab-raamen",
    "expression": "ラーメン",
    "alternatives": [],
    "segments": [
      "ラーメン"
    ],
    "kana": "ラーメン",
    "alternateReadings": [],
    "romaji": [
      "raamen",
      "ramen"
    ],
    "meanings": [
      "ramen"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20080,
    "source": "x"
  },
  {
    "id": "vocab-juusu",
    "expression": "ジュース",
    "alternatives": [],
    "segments": [
      "ジュース"
    ],
    "kana": "ジュース",
    "alternateReadings": [],
    "romaji": [
      "juusu",
      "zyuusu",
      "jusu",
      "zyusu"
    ],
    "meanings": [
      "juice"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20081,
    "source": "x"
  },
  {
    "id": "vocab-keeki",
    "expression": "ケーキ",
    "alternatives": [],
    "segments": [
      "ケーキ"
    ],
    "kana": "ケーキ",
    "alternateReadings": [],
    "romaji": [
      "keeki",
      "keki"
    ],
    "meanings": [
      "cake"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20082,
    "source": "x"
  },
  {
    "id": "vocab-nuru",
    "expression": "塗る",
    "alternatives": [],
    "segments": [
      {
        "base": "塗",
        "reading": "ぬ"
      },
      "る"
    ],
    "kana": "ぬる",
    "alternateReadings": [],
    "romaji": [
      "nuru"
    ],
    "meanings": [
      "to spread",
      "to paint"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [],
    "sourceIndex": 20083,
    "source": "x"
  },
  {
    "id": "vocab-ureshii",
    "expression": "うれしい",
    "alternatives": [],
    "segments": [
      "うれしい"
    ],
    "kana": "うれしい",
    "alternateReadings": [],
    "romaji": [
      "ureshii",
      "uresii"
    ],
    "meanings": [
      "happy",
      "glad"
    ],
    "partOfSpeech": "い-adjective",
    "categoryIds": [
      "i-adjectives"
    ],
    "genkiLessons": [],
    "sourceIndex": 20084,
    "source": "x"
  },
  {
    "id": "vocab-kakkoii",
    "expression": "かっこいい",
    "alternatives": [],
    "segments": [
      "かっこいい"
    ],
    "kana": "かっこいい",
    "alternateReadings": [],
    "romaji": [
      "kakkoii"
    ],
    "meanings": [
      "cool",
      "good-looking"
    ],
    "partOfSpeech": "い-adjective",
    "categoryIds": [
      "i-adjectives"
    ],
    "genkiLessons": [],
    "sourceIndex": 20085,
    "source": "g"
  },
  {
    "id": "vocab-kowai",
    "expression": "こわい",
    "alternatives": [],
    "segments": [
      "こわい"
    ],
    "kana": "こわい",
    "alternateReadings": [],
    "romaji": [
      "kowai"
    ],
    "meanings": [
      "scary",
      "afraid"
    ],
    "partOfSpeech": "い-adjective",
    "categoryIds": [
      "i-adjectives"
    ],
    "genkiLessons": [],
    "sourceIndex": 20086,
    "source": "g"
  },
  {
    "id": "vocab-biru",
    "expression": "ビル",
    "alternatives": [],
    "segments": [
      "ビル"
    ],
    "kana": "ビル",
    "alternateReadings": [],
    "romaji": [
      "biru"
    ],
    "meanings": [
      "building (office block)"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20087,
    "source": "x"
  },
  {
    "id": "vocab-jaketto",
    "expression": "ジャケット",
    "alternatives": [],
    "segments": [
      "ジャケット"
    ],
    "kana": "ジャケット",
    "alternateReadings": [],
    "romaji": [
      "jaketto",
      "zyaketto"
    ],
    "meanings": [
      "jacket"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20088,
    "source": "g"
  },
  {
    "id": "vocab-kanai",
    "expression": "家内",
    "alternatives": [],
    "segments": [
      {
        "base": "家内",
        "reading": "かない"
      }
    ],
    "kana": "かない",
    "alternateReadings": [],
    "romaji": [
      "kanai"
    ],
    "meanings": [
      "my wife (humble, said to others)"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20089,
    "source": "x"
  },
  {
    "id": "vocab-goshujin",
    "expression": "ご主人",
    "alternatives": [],
    "segments": [
      "ご",
      {
        "base": "主人",
        "reading": "しゅじん"
      }
    ],
    "kana": "ごしゅじん",
    "alternateReadings": [],
    "romaji": [
      "goshujin",
      "gosyuzin"
    ],
    "meanings": [
      "(someone else's) husband"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20090,
    "source": "x"
  },
  {
    "id": "vocab-imoutosan",
    "expression": "妹さん",
    "alternatives": [],
    "segments": [
      {
        "base": "妹",
        "reading": "いもうと"
      },
      "さん"
    ],
    "kana": "いもうとさん",
    "alternateReadings": [],
    "romaji": [
      "imoutosan",
      "imotosan"
    ],
    "meanings": [
      "(someone else's) younger sister"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20091,
    "source": "x"
  },
  {
    "id": "vocab-otoutosan",
    "expression": "弟さん",
    "alternatives": [],
    "segments": [
      {
        "base": "弟",
        "reading": "おとうと"
      },
      "さん"
    ],
    "kana": "おとうとさん",
    "alternateReadings": [],
    "romaji": [
      "otoutosan",
      "ototosan"
    ],
    "meanings": [
      "(someone else's) younger brother"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20092,
    "source": "x"
  },
  {
    "id": "vocab-mou-ichido",
    "expression": "もう一度",
    "alternatives": [],
    "segments": [
      "もう",
      {
        "base": "一度",
        "reading": "いちど"
      }
    ],
    "kana": "もういちど",
    "alternateReadings": [],
    "romaji": [
      "mouichido",
      "mouitido",
      "moichido",
      "moitido"
    ],
    "meanings": [
      "once more"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20093,
    "source": "x"
  },
  {
    "id": "vocab-dame",
    "expression": "だめ",
    "alternatives": [],
    "segments": [
      "だめ"
    ],
    "kana": "だめ",
    "alternateReadings": [],
    "romaji": [
      "dame"
    ],
    "meanings": [
      "no good",
      "not allowed"
    ],
    "partOfSpeech": "な-adjective",
    "categoryIds": [
      "na-adjectives"
    ],
    "genkiLessons": [],
    "sourceIndex": 20094,
    "source": "g"
  },
  {
    "id": "vocab-meeru",
    "expression": "メール",
    "alternatives": [],
    "segments": [
      "メール"
    ],
    "kana": "メール",
    "alternateReadings": [],
    "romaji": [
      "meeru",
      "meru"
    ],
    "meanings": [
      "email",
      "message"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20095,
    "source": "g"
  },
  {
    "id": "vocab-shitsurei-shimasu",
    "expression": "しつれいします",
    "alternatives": [],
    "segments": [
      "しつれいします"
    ],
    "kana": "しつれいします",
    "alternateReadings": [],
    "romaji": [
      "shitsureishimasu",
      "situreisimasu"
    ],
    "meanings": [
      "excuse me (entering, leaving)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20096,
    "source": "x"
  },
  {
    "id": "vocab-shitsurei-shimashita",
    "expression": "しつれいしました",
    "alternatives": [],
    "segments": [
      "しつれいしました"
    ],
    "kana": "しつれいしました",
    "alternateReadings": [],
    "romaji": [
      "shitsureishimashita",
      "situreisimasita"
    ],
    "meanings": [
      "excuse me",
      "sorry about that"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20097,
    "source": "x"
  },
  {
    "id": "vocab-tooku",
    "expression": "遠く",
    "alternatives": [],
    "segments": [
      {
        "base": "遠",
        "reading": "とお"
      },
      "く"
    ],
    "kana": "とおく",
    "alternateReadings": [],
    "romaji": [
      "tooku",
      "toku"
    ],
    "meanings": [
      "far away",
      "a long way"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20098,
    "source": "x"
  },
  {
    "id": "vocab-arubaito",
    "expression": "アルバイト",
    "alternatives": [],
    "segments": [
      "アルバイト"
    ],
    "kana": "アルバイト",
    "alternateReadings": [],
    "romaji": [
      "arubaito"
    ],
    "meanings": [
      "part-time job"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20099,
    "source": "g"
  },
  {
    "id": "vocab-zutto",
    "expression": "ずっと",
    "alternatives": [],
    "segments": [
      "ずっと"
    ],
    "kana": "ずっと",
    "alternateReadings": [],
    "romaji": [
      "zutto"
    ],
    "meanings": [
      "much more",
      "all along"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20100,
    "source": "g"
  },
  {
    "id": "vocab-agaru",
    "expression": "上がる",
    "alternatives": [],
    "segments": [
      {
        "base": "上",
        "reading": "あ"
      },
      "がる"
    ],
    "kana": "あがる",
    "alternateReadings": [],
    "romaji": [
      "agaru"
    ],
    "meanings": [
      "to go up",
      "to come in"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [],
    "sourceIndex": 20101,
    "source": "x"
  },
  {
    "id": "vocab-eakon",
    "expression": "エアコン",
    "alternatives": [],
    "segments": [
      "エアコン"
    ],
    "kana": "エアコン",
    "alternateReadings": [],
    "romaji": [
      "eakon"
    ],
    "meanings": [
      "air conditioner"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20102,
    "source": "x"
  },
  {
    "id": "vocab-surippa",
    "expression": "スリッパ",
    "alternatives": [],
    "segments": [
      "スリッパ"
    ],
    "kana": "スリッパ",
    "alternateReadings": [],
    "romaji": [
      "surippa"
    ],
    "meanings": [
      "slippers"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20103,
    "source": "x"
  },
  {
    "id": "vocab-gomen-kudasai",
    "expression": "ごめんください",
    "alternatives": [],
    "segments": [
      "ごめんください"
    ],
    "kana": "ごめんください",
    "alternateReadings": [],
    "romaji": [
      "gomenkudasai"
    ],
    "meanings": [
      "hello? (calling at someone's home)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20104,
    "source": "x"
  },
  {
    "id": "vocab-tisshu-peepaa",
    "expression": "ティッシュペーパー",
    "alternatives": [],
    "segments": [
      "ティッシュペーパー"
    ],
    "kana": "ティッシュペーパー",
    "alternateReadings": [],
    "romaji": [
      "tisshupeepaa",
      "tissyupeepaa",
      "tisshupepa",
      "tissyupepa"
    ],
    "meanings": [
      "tissues"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20105,
    "source": "x"
  },
  {
    "id": "vocab-toiretto-peepaa",
    "expression": "トイレットペーパー",
    "alternatives": [],
    "segments": [
      "トイレットペーパー"
    ],
    "kana": "トイレットペーパー",
    "alternateReadings": [],
    "romaji": [
      "toirettopeepaa",
      "toirettopepa"
    ],
    "meanings": [
      "toilet paper"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20106,
    "source": "x"
  },
  {
    "id": "vocab-omou",
    "expression": "思う",
    "alternatives": [],
    "segments": [
      {
        "base": "思",
        "reading": "おも"
      },
      "う"
    ],
    "kana": "おもう",
    "alternateReadings": [],
    "romaji": [
      "omou"
    ],
    "meanings": [
      "to think"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [],
    "sourceIndex": 20107,
    "source": "g"
  },
  {
    "id": "vocab-kangaeru",
    "expression": "考える",
    "alternatives": [],
    "segments": [
      {
        "base": "考",
        "reading": "かんが"
      },
      "える"
    ],
    "kana": "かんがえる",
    "alternateReadings": [],
    "romaji": [
      "kangaeru"
    ],
    "meanings": [
      "to think about",
      "to consider"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [],
    "sourceIndex": 20108,
    "source": "x"
  },
  {
    "id": "vocab-a",
    "expression": "あ",
    "alternatives": [],
    "segments": [
      "あ"
    ],
    "kana": "あ",
    "alternateReadings": [],
    "romaji": [
      "a"
    ],
    "meanings": [
      "oh!"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20109,
    "source": "x"
  },
  {
    "id": "vocab-e-surprise",
    "expression": "えっ",
    "alternatives": [],
    "segments": [
      "えっ"
    ],
    "kana": "えっ",
    "alternateReadings": [],
    "romaji": [
      "e"
    ],
    "meanings": [
      "what?!"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20110,
    "source": "x"
  },
  {
    "id": "vocab-ee-filler",
    "expression": "えー",
    "alternatives": [],
    "segments": [
      "えー"
    ],
    "kana": "えー",
    "alternateReadings": [],
    "romaji": [
      "ee"
    ],
    "meanings": [
      "um",
      "er"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20111,
    "source": "x"
  },
  {
    "id": "vocab-uun-hmm",
    "expression": "うーん",
    "alternatives": [],
    "segments": [
      "うーん"
    ],
    "kana": "うーん",
    "alternateReadings": [],
    "romaji": [
      "uun"
    ],
    "meanings": [
      "hmm"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20112,
    "source": "x"
  },
  {
    "id": "vocab-mochiron",
    "expression": "もちろん",
    "alternatives": [],
    "segments": [
      "もちろん"
    ],
    "kana": "もちろん",
    "alternateReadings": [],
    "romaji": [
      "mochiron",
      "motiron"
    ],
    "meanings": [
      "of course"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20113,
    "source": "x"
  },
  {
    "id": "vocab-dakara",
    "expression": "だから",
    "alternatives": [],
    "segments": [
      "だから"
    ],
    "kana": "だから",
    "alternateReadings": [],
    "romaji": [
      "dakara"
    ],
    "meanings": [
      "so",
      "that's why"
    ],
    "partOfSpeech": "Conjunction",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20114,
    "source": "x"
  },
  {
    "id": "vocab-gomen",
    "expression": "ごめん",
    "alternatives": [],
    "segments": [
      "ごめん"
    ],
    "kana": "ごめん",
    "alternateReadings": [],
    "romaji": [
      "gomen"
    ],
    "meanings": [
      "sorry (casual)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20115,
    "source": "g"
  },
  {
    "id": "vocab-arigatou",
    "expression": "ありがとう",
    "alternatives": [],
    "segments": [
      "ありがとう"
    ],
    "kana": "ありがとう",
    "alternateReadings": [],
    "romaji": [
      "arigatou",
      "arigato"
    ],
    "meanings": [
      "thanks (casual)"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 20116,
    "source": "g"
  },
  {
    "id": "vocab-anime",
    "expression": "アニメ",
    "alternatives": [],
    "segments": [
      "アニメ"
    ],
    "kana": "アニメ",
    "alternateReadings": [],
    "romaji": [
      "anime"
    ],
    "meanings": [
      "anime"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20117,
    "source": "g"
  },
  {
    "id": "vocab-omiyage",
    "expression": "お土産",
    "alternatives": [],
    "segments": [
      "お",
      {
        "base": "土産",
        "reading": "みやげ"
      }
    ],
    "kana": "おみやげ",
    "alternateReadings": [],
    "romaji": [
      "omiyage"
    ],
    "meanings": [
      "souvenir",
      "gift"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20118,
    "source": "g"
  },
  {
    "id": "vocab-hou",
    "expression": "方",
    "alternatives": [],
    "segments": [
      {
        "base": "方",
        "reading": "ほう"
      }
    ],
    "kana": "ほう",
    "alternateReadings": [],
    "romaji": [
      "hou",
      "ho"
    ],
    "meanings": [
      "side",
      "direction (for comparing)"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20119,
    "source": "x"
  },
  {
    "id": "vocab-yume",
    "expression": "夢",
    "alternatives": [],
    "segments": [
      {
        "base": "夢",
        "reading": "ゆめ"
      }
    ],
    "kana": "ゆめ",
    "alternateReadings": [],
    "romaji": [
      "yume"
    ],
    "meanings": [
      "dream"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20120,
    "source": "g"
  },
  {
    "id": "vocab-dokoka",
    "expression": "どこか",
    "alternatives": [],
    "segments": [
      "どこか"
    ],
    "kana": "どこか",
    "alternateReadings": [],
    "romaji": [
      "dokoka"
    ],
    "meanings": [
      "somewhere"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20121,
    "source": "x"
  },
  {
    "id": "vocab-kureru",
    "expression": "くれる",
    "alternatives": [],
    "segments": [
      "くれる"
    ],
    "kana": "くれる",
    "alternateReadings": [],
    "romaji": [
      "kureru"
    ],
    "meanings": [
      "to give (to me or my side)"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [],
    "sourceIndex": 20122,
    "source": "g"
  },
  {
    "id": "vocab-morau",
    "expression": "もらう",
    "alternatives": [],
    "segments": [
      "もらう"
    ],
    "kana": "もらう",
    "alternateReadings": [],
    "romaji": [
      "morau"
    ],
    "meanings": [
      "to receive",
      "to get"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [],
    "sourceIndex": 20123,
    "source": "g"
  },
  {
    "id": "vocab-purezento",
    "expression": "プレゼント",
    "alternatives": [],
    "segments": [
      "プレゼント"
    ],
    "kana": "プレゼント",
    "alternateReadings": [],
    "romaji": [
      "purezento"
    ],
    "meanings": [
      "present",
      "gift"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20124,
    "source": "g"
  },
  {
    "id": "vocab-okuru",
    "expression": "送る",
    "alternatives": [],
    "segments": [
      {
        "base": "送",
        "reading": "おく"
      },
      "る"
    ],
    "kana": "おくる",
    "alternateReadings": [],
    "romaji": [
      "okuru"
    ],
    "meanings": [
      "to send"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [],
    "sourceIndex": 20125,
    "source": "x"
  },
  {
    "id": "vocab-nanika",
    "expression": "何か",
    "alternatives": [],
    "segments": [
      {
        "base": "何",
        "reading": "なに"
      },
      "か"
    ],
    "kana": "なにか",
    "alternateReadings": [],
    "romaji": [
      "nanika"
    ],
    "meanings": [
      "something"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20126,
    "source": "x"
  },
  {
    "id": "vocab-kaitou-youshi",
    "expression": "解答用紙",
    "alternatives": [],
    "segments": [
      {
        "base": "解答用紙",
        "reading": "かいとうようし"
      }
    ],
    "kana": "かいとうようし",
    "alternateReadings": [],
    "romaji": [
      "kaitouyoushi",
      "kaitouyousi",
      "kaitoyoshi",
      "kaitoyosi"
    ],
    "meanings": [
      "answer sheet"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20127,
    "source": "x"
  },
  {
    "id": "vocab-mondai-youshi",
    "expression": "問題用紙",
    "alternatives": [],
    "segments": [
      {
        "base": "問題用紙",
        "reading": "もんだいようし"
      }
    ],
    "kana": "もんだいようし",
    "alternateReadings": [],
    "romaji": [
      "mondaiyoushi",
      "mondaiyousi",
      "mondaiyoshi",
      "mondaiyosi"
    ],
    "meanings": [
      "question paper"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20128,
    "source": "x"
  },
  {
    "id": "vocab-mondairei",
    "expression": "問題例",
    "alternatives": [],
    "segments": [
      {
        "base": "問題例",
        "reading": "もんだいれい"
      }
    ],
    "kana": "もんだいれい",
    "alternateReadings": [],
    "romaji": [
      "mondairei"
    ],
    "meanings": [
      "example question"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20129,
    "source": "x"
  },
  {
    "id": "vocab-kotaekata",
    "expression": "答え方",
    "alternatives": [],
    "segments": [
      {
        "base": "答",
        "reading": "こた"
      },
      "え",
      {
        "base": "方",
        "reading": "かた"
      }
    ],
    "kana": "こたえかた",
    "alternateReadings": [],
    "romaji": [
      "kotaekata"
    ],
    "meanings": [
      "how to answer"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20130,
    "source": "x"
  },
  {
    "id": "vocab-yajirushi",
    "expression": "矢印",
    "alternatives": [],
    "segments": [
      {
        "base": "矢印",
        "reading": "やじるし"
      }
    ],
    "kana": "やじるし",
    "alternateReadings": [],
    "romaji": [
      "yajirushi",
      "yazirusi"
    ],
    "meanings": [
      "arrow"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 20131,
    "source": "x"
  },
  {
    "id": "vocab-igirisu",
    "expression": "イギリス",
    "alternatives": [],
    "segments": [
      "イギリス"
    ],
    "kana": "イギリス",
    "alternateReadings": [],
    "romaji": [
      "igirisu"
    ],
    "meanings": [
      "the United Kingdom",
      "Britain"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21000,
    "source": "g1",
    "note": "The United Kingdom or Britain in this country vocabulary. England specifically is イングランド."
  },
  {
    "id": "vocab-igirisujin",
    "expression": "イギリス人",
    "alternatives": [],
    "segments": [
      {
        "base": "イギリス人",
        "reading": "イギリスじん"
      }
    ],
    "kana": "イギリスじん",
    "alternateReadings": [],
    "romaji": [
      "igirisujin"
    ],
    "meanings": [
      "British person",
      "person from the United Kingdom"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21001,
    "source": "g1",
    "note": "イギリス + the nationality suffix 人（じん）. It means British, not only English."
  },
  {
    "id": "vocab-chuugoku",
    "expression": "中国",
    "alternatives": [],
    "segments": [
      {
        "base": "中国",
        "reading": "ちゅうごく"
      }
    ],
    "kana": "ちゅうごく",
    "alternateReadings": [],
    "romaji": [
      "chuugoku"
    ],
    "meanings": [
      "China"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21002,
    "source": "g1"
  },
  {
    "id": "vocab-kankoku",
    "expression": "韓国",
    "alternatives": [],
    "segments": [
      {
        "base": "韓国",
        "reading": "かんこく"
      }
    ],
    "kana": "かんこく",
    "alternateReadings": [],
    "romaji": [
      "kankoku"
    ],
    "meanings": [
      "South Korea"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21003,
    "source": "g1",
    "note": "South Korea. The Korean language is 韓国語（かんこくご）."
  },
  {
    "id": "vocab-oosutoraria",
    "expression": "オーストラリア",
    "alternatives": [],
    "segments": [
      "オーストラリア"
    ],
    "kana": "オーストラリア",
    "alternateReadings": [],
    "romaji": [
      "oosutoraria"
    ],
    "meanings": [
      "Australia"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21004,
    "source": "g1"
  },
  {
    "id": "vocab-suweeden",
    "expression": "スウェーデン",
    "alternatives": [],
    "segments": [
      "スウェーデン"
    ],
    "kana": "スウェーデン",
    "alternateReadings": [],
    "romaji": [
      "suweeden"
    ],
    "meanings": [
      "Sweden"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21005,
    "source": "g1"
  },
  {
    "id": "vocab-firipin",
    "expression": "フィリピン",
    "alternatives": [],
    "segments": [
      "フィリピン"
    ],
    "kana": "フィリピン",
    "alternateReadings": [],
    "romaji": [
      "firipin"
    ],
    "meanings": [
      "the Philippines"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21006,
    "source": "g1"
  },
  {
    "id": "vocab-amerikajin",
    "expression": "アメリカ人",
    "alternatives": [],
    "segments": [
      {
        "base": "アメリカ人",
        "reading": "アメリカじん"
      }
    ],
    "kana": "アメリカじん",
    "alternateReadings": [],
    "romaji": [
      "amerikajin"
    ],
    "meanings": [
      "American person",
      "person from the United States"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21007,
    "source": "g1"
  },
  {
    "id": "vocab-chuugokujin",
    "expression": "中国人",
    "alternatives": [],
    "segments": [
      {
        "base": "中国人",
        "reading": "ちゅうごくじん"
      }
    ],
    "kana": "ちゅうごくじん",
    "alternateReadings": [],
    "romaji": [
      "chuugokujin"
    ],
    "meanings": [
      "Chinese person"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21008,
    "source": "g1"
  },
  {
    "id": "vocab-kankokujin",
    "expression": "韓国人",
    "alternatives": [],
    "segments": [
      {
        "base": "韓国人",
        "reading": "かんこくじん"
      }
    ],
    "kana": "かんこくじん",
    "alternateReadings": [],
    "romaji": [
      "kankokujin"
    ],
    "meanings": [
      "South Korean person"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21009,
    "source": "g1"
  },
  {
    "id": "vocab-oosutorariajin",
    "expression": "オーストラリア人",
    "alternatives": [],
    "segments": [
      {
        "base": "オーストラリア人",
        "reading": "オーストラリアじん"
      }
    ],
    "kana": "オーストラリアじん",
    "alternateReadings": [],
    "romaji": [
      "oosutorariajin"
    ],
    "meanings": [
      "Australian person"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21010,
    "source": "g1"
  },
  {
    "id": "vocab-kanada",
    "expression": "カナダ",
    "alternatives": [],
    "segments": [
      "カナダ"
    ],
    "kana": "カナダ",
    "alternateReadings": [],
    "romaji": [
      "kanada"
    ],
    "meanings": [
      "Canada"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21011,
    "source": "g1"
  },
  {
    "id": "vocab-doitsu",
    "expression": "ドイツ",
    "alternatives": [],
    "segments": [
      "ドイツ"
    ],
    "kana": "ドイツ",
    "alternateReadings": [],
    "romaji": [
      "doitsu"
    ],
    "meanings": [
      "Germany"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21012,
    "source": "g1"
  },
  {
    "id": "vocab-indo",
    "expression": "インド",
    "alternatives": [],
    "segments": [
      "インド"
    ],
    "kana": "インド",
    "alternateReadings": [],
    "romaji": [
      "indo"
    ],
    "meanings": [
      "India"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21013,
    "source": "g1"
  },
  {
    "id": "vocab-senkou",
    "expression": "専攻",
    "alternatives": [],
    "segments": [
      {
        "base": "専攻",
        "reading": "せんこう"
      }
    ],
    "kana": "せんこう",
    "alternateReadings": [],
    "romaji": [
      "senkou"
    ],
    "meanings": [
      "academic major",
      "field of study"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21014,
    "source": "g1"
  },
  {
    "id": "vocab-kagaku",
    "expression": "科学",
    "alternatives": [],
    "segments": [
      {
        "base": "科学",
        "reading": "かがく"
      }
    ],
    "kana": "かがく",
    "alternateReadings": [],
    "romaji": [
      "kagaku"
    ],
    "meanings": [
      "science"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21015,
    "source": "g1"
  },
  {
    "id": "vocab-keizai",
    "expression": "経済",
    "alternatives": [],
    "segments": [
      {
        "base": "経済",
        "reading": "けいざい"
      }
    ],
    "kana": "けいざい",
    "alternateReadings": [],
    "romaji": [
      "keizai"
    ],
    "meanings": [
      "economy",
      "economics"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21016,
    "source": "g1"
  },
  {
    "id": "vocab-seiji",
    "expression": "政治",
    "alternatives": [],
    "segments": [
      {
        "base": "政治",
        "reading": "せいじ"
      }
    ],
    "kana": "せいじ",
    "alternateReadings": [],
    "romaji": [
      "seiji"
    ],
    "meanings": [
      "politics",
      "government"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21017,
    "source": "g1"
  },
  {
    "id": "vocab-bungaku",
    "expression": "文学",
    "alternatives": [],
    "segments": [
      {
        "base": "文学",
        "reading": "ぶんがく"
      }
    ],
    "kana": "ぶんがく",
    "alternateReadings": [],
    "romaji": [
      "bungaku"
    ],
    "meanings": [
      "literature"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21018,
    "source": "g1"
  },
  {
    "id": "vocab-rekishi",
    "expression": "歴史",
    "alternatives": [],
    "segments": [
      {
        "base": "歴史",
        "reading": "れきし"
      }
    ],
    "kana": "れきし",
    "alternateReadings": [],
    "romaji": [
      "rekishi"
    ],
    "meanings": [
      "history"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21019,
    "source": "g1"
  },
  {
    "id": "vocab-seibutsugaku",
    "expression": "生物学",
    "alternatives": [],
    "segments": [
      {
        "base": "生物学",
        "reading": "せいぶつがく"
      }
    ],
    "kana": "せいぶつがく",
    "alternateReadings": [],
    "romaji": [
      "seibutsugaku"
    ],
    "meanings": [
      "biology"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21020,
    "source": "g1"
  },
  {
    "id": "vocab-jinruigaku",
    "expression": "人類学",
    "alternatives": [],
    "segments": [
      {
        "base": "人類学",
        "reading": "じんるいがく"
      }
    ],
    "kana": "じんるいがく",
    "alternateReadings": [],
    "romaji": [
      "jinruigaku"
    ],
    "meanings": [
      "anthropology"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21021,
    "source": "g1"
  },
  {
    "id": "vocab-kokusaikankei",
    "expression": "国際関係",
    "alternatives": [],
    "segments": [
      {
        "base": "国際関係",
        "reading": "こくさいかんけい"
      }
    ],
    "kana": "こくさいかんけい",
    "alternateReadings": [],
    "romaji": [
      "kokusaikankei"
    ],
    "meanings": [
      "international relations"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21022,
    "source": "g1"
  },
  {
    "id": "vocab-ajiakenkyuu",
    "expression": "アジア研究",
    "alternatives": [],
    "segments": [
      {
        "base": "アジア研究",
        "reading": "アジアけんきゅう"
      }
    ],
    "kana": "アジアけんきゅう",
    "alternateReadings": [],
    "romaji": [
      "ajiakenkyuu"
    ],
    "meanings": [
      "Asian studies"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21023,
    "source": "g1"
  },
  {
    "id": "vocab-bijinesu",
    "expression": "ビジネス",
    "alternatives": [],
    "segments": [
      "ビジネス"
    ],
    "kana": "ビジネス",
    "alternateReadings": [],
    "romaji": [
      "bijinesu"
    ],
    "meanings": [
      "business"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21024,
    "source": "g1"
  },
  {
    "id": "vocab-daigakusei",
    "expression": "大学生",
    "alternatives": [],
    "segments": [
      {
        "base": "大学生",
        "reading": "だいがくせい"
      }
    ],
    "kana": "だいがくせい",
    "alternateReadings": [],
    "romaji": [
      "daigakusei"
    ],
    "meanings": [
      "university student",
      "college student"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21025,
    "source": "g1"
  },
  {
    "id": "vocab-daigakuinsei",
    "expression": "大学院生",
    "alternatives": [],
    "segments": [
      {
        "base": "大学院生",
        "reading": "だいがくいんせい"
      }
    ],
    "kana": "だいがくいんせい",
    "alternateReadings": [],
    "romaji": [
      "daigakuinsei"
    ],
    "meanings": [
      "graduate student"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21026,
    "source": "g1"
  },
  {
    "id": "vocab-koukousei",
    "expression": "高校生",
    "alternatives": [],
    "segments": [
      {
        "base": "高校生",
        "reading": "こうこうせい"
      }
    ],
    "kana": "こうこうせい",
    "alternateReadings": [],
    "romaji": [
      "koukousei"
    ],
    "meanings": [
      "high school student"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21027,
    "source": "g1"
  },
  {
    "id": "vocab-nensei",
    "expression": "～年生",
    "alternatives": [],
    "segments": [
      "～",
      {
        "base": "年生",
        "reading": "ねんせい"
      }
    ],
    "kana": "～ねんせい",
    "alternateReadings": [],
    "romaji": [
      "nensei"
    ],
    "meanings": [
      "student in year ..."
    ],
    "partOfSpeech": "Suffix",
    "categoryIds": [
      "other-essentials",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21028,
    "source": "g1"
  },
  {
    "id": "vocab-ichinensei",
    "expression": "一年生",
    "alternatives": [],
    "segments": [
      {
        "base": "一年生",
        "reading": "いちねんせい"
      }
    ],
    "kana": "いちねんせい",
    "alternateReadings": [],
    "romaji": [
      "ichinensei"
    ],
    "meanings": [
      "first year student"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21029,
    "source": "g1"
  },
  {
    "id": "vocab-kaishain",
    "expression": "会社員",
    "alternatives": [],
    "segments": [
      {
        "base": "会社員",
        "reading": "かいしゃいん"
      }
    ],
    "kana": "かいしゃいん",
    "alternateReadings": [],
    "romaji": [
      "kaishain"
    ],
    "meanings": [
      "company employee",
      "office worker"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21030,
    "source": "g1"
  },
  {
    "id": "vocab-kangoshi",
    "expression": "看護師",
    "alternatives": [],
    "segments": [
      {
        "base": "看護師",
        "reading": "かんごし"
      }
    ],
    "kana": "かんごし",
    "alternateReadings": [],
    "romaji": [
      "kangoshi"
    ],
    "meanings": [
      "nurse"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21031,
    "source": "g1"
  },
  {
    "id": "vocab-bengoshi",
    "expression": "弁護士",
    "alternatives": [],
    "segments": [
      {
        "base": "弁護士",
        "reading": "べんごし"
      }
    ],
    "kana": "べんごし",
    "alternateReadings": [],
    "romaji": [
      "bengoshi"
    ],
    "meanings": [
      "lawyer"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21032,
    "source": "g1"
  },
  {
    "id": "vocab-shufu",
    "expression": "主婦",
    "alternatives": [],
    "segments": [
      {
        "base": "主婦",
        "reading": "しゅふ"
      }
    ],
    "kana": "しゅふ",
    "alternateReadings": [],
    "romaji": [
      "shufu"
    ],
    "meanings": [
      "homemaker",
      "housewife"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21033,
    "source": "g1"
  },
  {
    "id": "vocab-denwabangou",
    "expression": "電話番号",
    "alternatives": [],
    "segments": [
      {
        "base": "電話番号",
        "reading": "でんわばんごう"
      }
    ],
    "kana": "でんわばんごう",
    "alternateReadings": [],
    "romaji": [
      "denwabangou"
    ],
    "meanings": [
      "telephone number"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21034,
    "source": "g1"
  },
  {
    "id": "vocab-suuji",
    "expression": "数字",
    "alternatives": [],
    "segments": [
      {
        "base": "数字",
        "reading": "すうじ"
      }
    ],
    "kana": "すうじ",
    "alternateReadings": [],
    "romaji": [
      "suuji"
    ],
    "meanings": [
      "numeral",
      "digit",
      "number symbol"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21035,
    "source": "g1"
  },
  {
    "id": "vocab-kyoukasho",
    "expression": "教科書",
    "alternatives": [],
    "segments": [
      {
        "base": "教科書",
        "reading": "きょうかしょ"
      }
    ],
    "kana": "きょうかしょ",
    "alternateReadings": [],
    "romaji": [
      "kyoukasho"
    ],
    "meanings": [
      "textbook"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21036,
    "source": "g1"
  },
  {
    "id": "vocab-kokuban",
    "expression": "黒板",
    "alternatives": [],
    "segments": [
      {
        "base": "黒板",
        "reading": "こくばん"
      }
    ],
    "kana": "こくばん",
    "alternateReadings": [],
    "romaji": [
      "kokuban"
    ],
    "meanings": [
      "blackboard"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21037,
    "source": "g1"
  },
  {
    "id": "vocab-konpyuutaa",
    "expression": "コンピューター",
    "alternatives": [],
    "segments": [
      "コンピューター"
    ],
    "kana": "コンピューター",
    "alternateReadings": [],
    "romaji": [
      "konpyuutaa"
    ],
    "meanings": [
      "computer"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21038,
    "source": "g1"
  },
  {
    "id": "vocab-kaaten",
    "expression": "カーテン",
    "alternatives": [],
    "segments": [
      "カーテン"
    ],
    "kana": "カーテン",
    "alternateReadings": [],
    "romaji": [
      "kaaten"
    ],
    "meanings": [
      "curtain"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      2
    ],
    "sourceIndex": 21039,
    "source": "g1"
  },
  {
    "id": "vocab-doudesuka",
    "expression": "どうですか",
    "alternatives": [],
    "segments": [
      "どうですか"
    ],
    "kana": "どうですか",
    "alternateReadings": [],
    "romaji": [
      "doudesuka"
    ],
    "meanings": [
      "how is ...?",
      "how about ...?"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      3
    ],
    "sourceIndex": 21359,
    "source": "g1"
  },
  {
    "id": "vocab-ichiji",
    "expression": "一時",
    "alternatives": [],
    "segments": [
      {
        "base": "一時",
        "reading": "いちじ"
      }
    ],
    "kana": "いちじ",
    "alternateReadings": [],
    "romaji": [
      "ichiji"
    ],
    "meanings": [
      "one o'clock"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21040,
    "source": "g1"
  },
  {
    "id": "vocab-nijihan",
    "expression": "二時半",
    "alternatives": [],
    "segments": [
      {
        "base": "二時半",
        "reading": "にじはん"
      }
    ],
    "kana": "にじはん",
    "alternateReadings": [],
    "romaji": [
      "nijihan"
    ],
    "meanings": [
      "half past two"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21041,
    "source": "g1"
  },
  {
    "id": "vocab-ichijikan",
    "expression": "一時間",
    "alternatives": [],
    "segments": [
      {
        "base": "一時間",
        "reading": "いちじかん"
      }
    ],
    "kana": "いちじかん",
    "alternateReadings": [],
    "romaji": [
      "ichijikan"
    ],
    "meanings": [
      "one hour"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21042,
    "source": "g1"
  },
  {
    "id": "vocab-donogurai",
    "expression": "どのぐらい",
    "alternatives": [],
    "segments": [
      "どのぐらい"
    ],
    "kana": "どのぐらい",
    "alternateReadings": [],
    "romaji": [
      "donogurai"
    ],
    "meanings": [
      "how long",
      "how much"
    ],
    "partOfSpeech": "Question word",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21043,
    "source": "g1"
  },
  {
    "id": "vocab-made",
    "expression": "～まで",
    "alternatives": [],
    "segments": [
      "～まで"
    ],
    "kana": "～まで",
    "alternateReadings": [],
    "romaji": [
      "made"
    ],
    "meanings": [
      "until ...",
      "as far as ..."
    ],
    "partOfSpeech": "Particle",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21351,
    "source": "g1"
  },
  {
    "id": "vocab-go",
    "expression": "～後",
    "alternatives": [],
    "segments": [
      "～",
      {
        "base": "後",
        "reading": "ご"
      }
    ],
    "kana": "～ご",
    "alternateReadings": [],
    "romaji": [
      "go"
    ],
    "meanings": [
      "after ...",
      "... later"
    ],
    "partOfSpeech": "Suffix",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21352,
    "source": "g1"
  },
  {
    "id": "vocab-hajimeru",
    "expression": "始める",
    "alternatives": [],
    "segments": [
      {
        "base": "始める",
        "reading": "はじめる"
      }
    ],
    "kana": "はじめる",
    "alternateReadings": [],
    "romaji": [
      "hajimeru"
    ],
    "meanings": [
      "to start something",
      "to begin something"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21044,
    "source": "g1"
  },
  {
    "id": "vocab-denwasuru",
    "expression": "電話する",
    "alternatives": [],
    "segments": [
      {
        "base": "電話する",
        "reading": "でんわする"
      }
    ],
    "kana": "でんわする",
    "alternateReadings": [],
    "romaji": [
      "denwasuru"
    ],
    "meanings": [
      "to telephone",
      "to make a phone call"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21045,
    "source": "g1"
  },
  {
    "id": "vocab-atode",
    "expression": "後で",
    "alternatives": [],
    "segments": [
      {
        "base": "後で",
        "reading": "あとで"
      }
    ],
    "kana": "あとで",
    "alternateReadings": [],
    "romaji": [
      "atode"
    ],
    "meanings": [
      "later",
      "afterwards"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21046,
    "source": "g1"
  },
  {
    "id": "vocab-hitoride",
    "expression": "一人で",
    "alternatives": [],
    "segments": [
      {
        "base": "一人で",
        "reading": "ひとりで"
      }
    ],
    "kana": "ひとりで",
    "alternateReadings": [],
    "romaji": [
      "hitoride"
    ],
    "meanings": [
      "alone",
      "by oneself"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21047,
    "source": "g1"
  },
  {
    "id": "vocab-isshoni",
    "expression": "一緒に",
    "alternatives": [],
    "segments": [
      {
        "base": "一緒に",
        "reading": "いっしょに"
      }
    ],
    "kana": "いっしょに",
    "alternateReadings": [],
    "romaji": [
      "isshoni"
    ],
    "meanings": [
      "together",
      "with someone"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21048,
    "source": "g1"
  },
  {
    "id": "vocab-ofuronihairu",
    "expression": "お風呂に入る",
    "alternatives": [],
    "segments": [
      {
        "base": "お風呂に入る",
        "reading": "おふろにはいる"
      }
    ],
    "kana": "おふろにはいる",
    "alternateReadings": [],
    "romaji": [
      "ofuronihairu"
    ],
    "meanings": [
      "to take a bath"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21320,
    "source": "g1"
  },
  {
    "id": "vocab-shawaawoabiru",
    "expression": "シャワーを浴びる",
    "alternatives": [],
    "segments": [
      {
        "base": "シャワーを浴びる",
        "reading": "シャワーをあびる"
      }
    ],
    "kana": "シャワーをあびる",
    "alternateReadings": [],
    "romaji": [
      "shawaawoabiru"
    ],
    "meanings": [
      "to take a shower"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21321,
    "source": "g1"
  },
  {
    "id": "vocab-tabakowosuu",
    "expression": "たばこを吸う",
    "alternatives": [],
    "segments": [
      {
        "base": "たばこを吸う",
        "reading": "たばこをすう"
      }
    ],
    "kana": "たばこをすう",
    "alternateReadings": [],
    "romaji": [
      "tabakowosuu"
    ],
    "meanings": [
      "to smoke tobacco"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21322,
    "source": "g1"
  },
  {
    "id": "vocab-denwawokakeru",
    "expression": "電話をかける",
    "alternatives": [],
    "segments": [
      {
        "base": "電話をかける",
        "reading": "でんわをかける"
      }
    ],
    "kana": "でんわをかける",
    "alternateReadings": [],
    "romaji": [
      "denwawokakeru"
    ],
    "meanings": [
      "to make a telephone call"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21323,
    "source": "g1"
  },
  {
    "id": "vocab-ichigatsu-january",
    "expression": "一月",
    "alternatives": [],
    "segments": [
      {
        "base": "一月",
        "reading": "いちがつ"
      }
    ],
    "kana": "いちがつ",
    "alternateReadings": [],
    "romaji": [
      "ichigatsu"
    ],
    "meanings": [
      "January"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21049,
    "source": "g1"
  },
  {
    "id": "vocab-nigatsu",
    "expression": "二月",
    "alternatives": [],
    "segments": [
      {
        "base": "二月",
        "reading": "にがつ"
      }
    ],
    "kana": "にがつ",
    "alternateReadings": [],
    "romaji": [
      "nigatsu"
    ],
    "meanings": [
      "February"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21050,
    "source": "g1"
  },
  {
    "id": "vocab-sangatsu",
    "expression": "三月",
    "alternatives": [],
    "segments": [
      {
        "base": "三月",
        "reading": "さんがつ"
      }
    ],
    "kana": "さんがつ",
    "alternateReadings": [],
    "romaji": [
      "sangatsu"
    ],
    "meanings": [
      "March"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21051,
    "source": "g1"
  },
  {
    "id": "vocab-gogatsu",
    "expression": "五月",
    "alternatives": [],
    "segments": [
      {
        "base": "五月",
        "reading": "ごがつ"
      }
    ],
    "kana": "ごがつ",
    "alternateReadings": [],
    "romaji": [
      "gogatsu"
    ],
    "meanings": [
      "May"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21052,
    "source": "g1"
  },
  {
    "id": "vocab-rokugatsu",
    "expression": "六月",
    "alternatives": [],
    "segments": [
      {
        "base": "六月",
        "reading": "ろくがつ"
      }
    ],
    "kana": "ろくがつ",
    "alternateReadings": [],
    "romaji": [
      "rokugatsu"
    ],
    "meanings": [
      "June"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21053,
    "source": "g1"
  },
  {
    "id": "vocab-hachigatsu",
    "expression": "八月",
    "alternatives": [],
    "segments": [
      {
        "base": "八月",
        "reading": "はちがつ"
      }
    ],
    "kana": "はちがつ",
    "alternateReadings": [],
    "romaji": [
      "hachigatsu"
    ],
    "meanings": [
      "August"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21054,
    "source": "g1"
  },
  {
    "id": "vocab-juugatsu",
    "expression": "十月",
    "alternatives": [],
    "segments": [
      {
        "base": "十月",
        "reading": "じゅうがつ"
      }
    ],
    "kana": "じゅうがつ",
    "alternateReadings": [],
    "romaji": [
      "juugatsu"
    ],
    "meanings": [
      "October"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21055,
    "source": "g1"
  },
  {
    "id": "vocab-juuichigatsu",
    "expression": "十一月",
    "alternatives": [],
    "segments": [
      {
        "base": "十一月",
        "reading": "じゅういちがつ"
      }
    ],
    "kana": "じゅういちがつ",
    "alternateReadings": [],
    "romaji": [
      "juuichigatsu"
    ],
    "meanings": [
      "November"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21056,
    "source": "g1"
  },
  {
    "id": "vocab-juunigatsu",
    "expression": "十二月",
    "alternatives": [],
    "segments": [
      {
        "base": "十二月",
        "reading": "じゅうにがつ"
      }
    ],
    "kana": "じゅうにがつ",
    "alternateReadings": [],
    "romaji": [
      "juunigatsu"
    ],
    "meanings": [
      "December"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21057,
    "source": "g1"
  },
  {
    "id": "vocab-saraishuu",
    "expression": "再来週",
    "alternatives": [],
    "segments": [
      {
        "base": "再来週",
        "reading": "さらいしゅう"
      }
    ],
    "kana": "さらいしゅう",
    "alternateReadings": [],
    "romaji": [
      "saraishuu"
    ],
    "meanings": [
      "the week after next"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21058,
    "source": "g1"
  },
  {
    "id": "vocab-saraigetsu",
    "expression": "再来月",
    "alternatives": [],
    "segments": [
      {
        "base": "再来月",
        "reading": "さらいげつ"
      }
    ],
    "kana": "さらいげつ",
    "alternateReadings": [],
    "romaji": [
      "saraigetsu"
    ],
    "meanings": [
      "the month after next"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21059,
    "source": "g1"
  },
  {
    "id": "vocab-nijuuyokka",
    "expression": "二十四日",
    "alternatives": [],
    "segments": [
      {
        "base": "二十四日",
        "reading": "にじゅうよっか"
      }
    ],
    "kana": "にじゅうよっか",
    "alternateReadings": [],
    "romaji": [
      "nijuuyokka"
    ],
    "meanings": [
      "the twenty fourth day of the month",
      "twenty four days"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials",
      "time-dates"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21060,
    "source": "g1"
  },
  {
    "id": "vocab-kisetsu",
    "expression": "季節",
    "alternatives": [],
    "segments": [
      {
        "base": "季節",
        "reading": "きせつ"
      }
    ],
    "kana": "きせつ",
    "alternateReadings": [],
    "romaji": [
      "kisetsu"
    ],
    "meanings": [
      "season"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "time-dates"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21061,
    "source": "g1"
  },
  {
    "id": "vocab-oshougatsu",
    "expression": "お正月",
    "alternatives": [],
    "segments": [
      {
        "base": "お正月",
        "reading": "おしょうがつ"
      }
    ],
    "kana": "おしょうがつ",
    "alternateReadings": [],
    "romaji": [
      "oshougatsu"
    ],
    "meanings": [
      "New Year",
      "the New Year holiday period"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "time-dates"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21062,
    "source": "g1"
  },
  {
    "id": "vocab-matsuri",
    "expression": "祭り",
    "alternatives": [
      "お祭り"
    ],
    "segments": [
      {
        "base": "祭り",
        "reading": "まつり"
      }
    ],
    "kana": "まつり",
    "alternateReadings": [],
    "romaji": [
      "matsuri"
    ],
    "meanings": [
      "festival"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "time-dates"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21063,
    "source": "g1"
  },
  {
    "id": "vocab-kurejittokaado",
    "expression": "クレジットカード",
    "alternatives": [],
    "segments": [
      "クレジットカード"
    ],
    "kana": "クレジットカード",
    "alternateReadings": [],
    "romaji": [
      "kurejittokaado"
    ],
    "meanings": [
      "credit card"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21064,
    "source": "g1"
  },
  {
    "id": "vocab-harau",
    "expression": "払う",
    "alternatives": [],
    "segments": [
      {
        "base": "払う",
        "reading": "はらう"
      }
    ],
    "kana": "はらう",
    "alternateReadings": [],
    "romaji": [
      "harau"
    ],
    "meanings": [
      "to pay"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21065,
    "source": "g1"
  },
  {
    "id": "vocab-fukuro",
    "expression": "袋",
    "alternatives": [],
    "segments": [
      {
        "base": "袋",
        "reading": "ふくろ"
      }
    ],
    "kana": "ふくろ",
    "alternateReadings": [],
    "romaji": [
      "fukuro"
    ],
    "meanings": [
      "bag",
      "sack"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21066,
    "source": "g1"
  },
  {
    "id": "vocab-erusaizu",
    "expression": "Lサイズ",
    "alternatives": [],
    "segments": [
      "Lサイズ"
    ],
    "kana": "エルサイズ",
    "alternateReadings": [],
    "romaji": [
      "erusaizu"
    ],
    "meanings": [
      "large size"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21067,
    "source": "g1"
  },
  {
    "id": "vocab-karaoke",
    "expression": "カラオケ",
    "alternatives": [],
    "segments": [
      "カラオケ"
    ],
    "kana": "カラオケ",
    "alternateReadings": [],
    "romaji": [
      "karaoke"
    ],
    "meanings": [
      "karaoke"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21068,
    "source": "g1"
  },
  {
    "id": "vocab-geemu",
    "expression": "ゲーム",
    "alternatives": [],
    "segments": [
      "ゲーム"
    ],
    "kana": "ゲーム",
    "alternateReadings": [],
    "romaji": [
      "geemu"
    ],
    "meanings": [
      "game"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21069,
    "source": "g1"
  },
  {
    "id": "vocab-saafin",
    "expression": "サーフィン",
    "alternatives": [],
    "segments": [
      "サーフィン"
    ],
    "kana": "サーフィン",
    "alternateReadings": [],
    "romaji": [
      "saafin"
    ],
    "meanings": [
      "surfing"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21070,
    "source": "g1"
  },
  {
    "id": "vocab-sukii",
    "expression": "スキー",
    "alternatives": [],
    "segments": [
      "スキー"
    ],
    "kana": "スキー",
    "alternateReadings": [],
    "romaji": [
      "sukii"
    ],
    "meanings": [
      "skiing",
      "skis"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21071,
    "source": "g1"
  },
  {
    "id": "vocab-kyanpu",
    "expression": "キャンプ",
    "alternatives": [],
    "segments": [
      "キャンプ"
    ],
    "kana": "キャンプ",
    "alternateReadings": [],
    "romaji": [
      "kyanpu"
    ],
    "meanings": [
      "camping",
      "camp"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21072,
    "source": "g1"
  },
  {
    "id": "vocab-yakyuu",
    "expression": "野球",
    "alternatives": [],
    "segments": [
      {
        "base": "野球",
        "reading": "やきゅう"
      }
    ],
    "kana": "やきゅう",
    "alternateReadings": [],
    "romaji": [
      "yakyuu"
    ],
    "meanings": [
      "baseball"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21073,
    "source": "g1"
  },
  {
    "id": "vocab-piano",
    "expression": "ピアノ",
    "alternatives": [],
    "segments": [
      "ピアノ"
    ],
    "kana": "ピアノ",
    "alternateReadings": [],
    "romaji": [
      "piano"
    ],
    "meanings": [
      "piano"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21074,
    "source": "g1"
  },
  {
    "id": "vocab-jazu",
    "expression": "ジャズ",
    "alternatives": [],
    "segments": [
      "ジャズ"
    ],
    "kana": "ジャズ",
    "alternateReadings": [],
    "romaji": [
      "jazu"
    ],
    "meanings": [
      "jazz"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21075,
    "source": "g1"
  },
  {
    "id": "vocab-konsaato",
    "expression": "コンサート",
    "alternatives": [],
    "segments": [
      "コンサート"
    ],
    "kana": "コンサート",
    "alternateReadings": [],
    "romaji": [
      "konsaato"
    ],
    "meanings": [
      "concert"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21076,
    "source": "g1"
  },
  {
    "id": "vocab-saakuru",
    "expression": "サークル",
    "alternatives": [],
    "segments": [
      "サークル"
    ],
    "kana": "サークル",
    "alternateReadings": [],
    "romaji": [
      "saakuru"
    ],
    "meanings": [
      "student club",
      "club for a shared interest"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21077,
    "source": "g1"
  },
  {
    "id": "vocab-baabekyuu",
    "expression": "バーベキュー",
    "alternatives": [],
    "segments": [
      "バーベキュー"
    ],
    "kana": "バーベキュー",
    "alternateReadings": [],
    "romaji": [
      "baabekyuu"
    ],
    "meanings": [
      "barbecue"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21078,
    "source": "g1"
  },
  {
    "id": "vocab-untensuru",
    "expression": "運転する",
    "alternatives": [],
    "segments": [
      {
        "base": "運転する",
        "reading": "うんてんする"
      }
    ],
    "kana": "うんてんする",
    "alternateReadings": [],
    "romaji": [
      "untensuru"
    ],
    "meanings": [
      "to drive a vehicle"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21079,
    "source": "g1"
  },
  {
    "id": "vocab-ryourisuru",
    "expression": "料理する",
    "alternatives": [],
    "segments": [
      {
        "base": "料理する",
        "reading": "りょうりする"
      }
    ],
    "kana": "りょうりする",
    "alternateReadings": [],
    "romaji": [
      "ryourisuru"
    ],
    "meanings": [
      "to cook"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21080,
    "source": "g1"
  },
  {
    "id": "vocab-sentakusuru",
    "expression": "洗濯する",
    "alternatives": [],
    "segments": [
      {
        "base": "洗濯する",
        "reading": "せんたくする"
      }
    ],
    "kana": "せんたくする",
    "alternateReadings": [],
    "romaji": [
      "sentakusuru"
    ],
    "meanings": [
      "to do the laundry"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21081,
    "source": "g1"
  },
  {
    "id": "vocab-gorogorosuru",
    "expression": "ごろごろする",
    "alternatives": [],
    "segments": [
      "ごろごろする"
    ],
    "kana": "ごろごろする",
    "alternateReadings": [],
    "romaji": [
      "gorogorosuru"
    ],
    "meanings": [
      "to lounge around",
      "to laze about"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21082,
    "source": "g1"
  },
  {
    "id": "vocab-doraibu",
    "expression": "ドライブ",
    "alternatives": [],
    "segments": [
      "ドライブ"
    ],
    "kana": "ドライブ",
    "alternateReadings": [],
    "romaji": [
      "doraibu"
    ],
    "meanings": [
      "a drive in a car"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21083,
    "source": "g1"
  },
  {
    "id": "vocab-deeto",
    "expression": "デート",
    "alternatives": [],
    "segments": [
      "デート"
    ],
    "kana": "デート",
    "alternateReadings": [],
    "romaji": [
      "deeto"
    ],
    "meanings": [
      "romantic date"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      3
    ],
    "sourceIndex": 21316,
    "source": "g1"
  },
  {
    "id": "vocab-tsuri",
    "expression": "釣り",
    "alternatives": [],
    "segments": [
      {
        "base": "釣り",
        "reading": "つり"
      }
    ],
    "kana": "つり",
    "alternateReadings": [],
    "romaji": [
      "tsuri"
    ],
    "meanings": [
      "fishing"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21317,
    "source": "g1"
  },
  {
    "id": "vocab-kyoumigaaru",
    "expression": "興味がある",
    "alternatives": [],
    "segments": [
      {
        "base": "興味がある",
        "reading": "きょうみがある"
      }
    ],
    "kana": "きょうみがある",
    "alternateReadings": [],
    "romaji": [
      "kyoumigaaru"
    ],
    "meanings": [
      "to be interested in something"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21318,
    "source": "g1"
  },
  {
    "id": "vocab-ninkigaaru",
    "expression": "人気がある",
    "alternatives": [],
    "segments": [
      {
        "base": "人気がある",
        "reading": "にんきがある"
      }
    ],
    "kana": "にんきがある",
    "alternateReadings": [],
    "romaji": [
      "ninkigaaru"
    ],
    "meanings": [
      "to be popular"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21319,
    "source": "g1"
  },
  {
    "id": "vocab-shiken",
    "expression": "試験",
    "alternatives": [],
    "segments": [
      {
        "base": "試験",
        "reading": "しけん"
      }
    ],
    "kana": "しけん",
    "alternateReadings": [],
    "romaji": [
      "shiken"
    ],
    "meanings": [
      "examination",
      "test"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21084,
    "source": "g1"
  },
  {
    "id": "vocab-seiseki",
    "expression": "成績",
    "alternatives": [],
    "segments": [
      {
        "base": "成績",
        "reading": "せいせき"
      }
    ],
    "kana": "せいせき",
    "alternateReadings": [],
    "romaji": [
      "seiseki"
    ],
    "meanings": [
      "academic results",
      "grades"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21085,
    "source": "g1"
  },
  {
    "id": "vocab-tango",
    "expression": "単語",
    "alternatives": [],
    "segments": [
      {
        "base": "単語",
        "reading": "たんご"
      }
    ],
    "kana": "たんご",
    "alternateReadings": [],
    "romaji": [
      "tango"
    ],
    "meanings": [
      "word",
      "vocabulary item"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21086,
    "source": "g1"
  },
  {
    "id": "vocab-hatsuon",
    "expression": "発音",
    "alternatives": [],
    "segments": [
      {
        "base": "発音",
        "reading": "はつおん"
      }
    ],
    "kana": "はつおん",
    "alternateReadings": [],
    "romaji": [
      "hatsuon"
    ],
    "meanings": [
      "pronunciation"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21087,
    "source": "g1"
  },
  {
    "id": "vocab-bunpou",
    "expression": "文法",
    "alternatives": [],
    "segments": [
      {
        "base": "文法",
        "reading": "ぶんぽう"
      }
    ],
    "kana": "ぶんぽう",
    "alternateReadings": [],
    "romaji": [
      "bunpou"
    ],
    "meanings": [
      "grammar"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21088,
    "source": "g1"
  },
  {
    "id": "vocab-rei",
    "expression": "例",
    "alternatives": [],
    "segments": [
      {
        "base": "例",
        "reading": "れい"
      }
    ],
    "kana": "れい",
    "alternateReadings": [],
    "romaji": [
      "rei"
    ],
    "meanings": [
      "example"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21089,
    "source": "g1"
  },
  {
    "id": "vocab-shimekiri",
    "expression": "締め切り",
    "alternatives": [],
    "segments": [
      {
        "base": "締め切り",
        "reading": "しめきり"
      }
    ],
    "kana": "しめきり",
    "alternateReadings": [],
    "romaji": [
      "shimekiri"
    ],
    "meanings": [
      "deadline"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21090,
    "source": "g1"
  },
  {
    "id": "vocab-kongakki",
    "expression": "今学期",
    "alternatives": [],
    "segments": [
      {
        "base": "今学期",
        "reading": "こんがっき"
      }
    ],
    "kana": "こんがっき",
    "alternateReadings": [],
    "romaji": [
      "kongakki"
    ],
    "meanings": [
      "this semester",
      "this school term"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21091,
    "source": "g1"
  },
  {
    "id": "vocab-raigakki",
    "expression": "来学期",
    "alternatives": [],
    "segments": [
      {
        "base": "来学期",
        "reading": "らいがっき"
      }
    ],
    "kana": "らいがっき",
    "alternateReadings": [],
    "romaji": [
      "raigakki"
    ],
    "meanings": [
      "next semester",
      "next school term"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21092,
    "source": "g1"
  },
  {
    "id": "vocab-aisukuriimu",
    "expression": "アイスクリーム",
    "alternatives": [],
    "segments": [
      "アイスクリーム"
    ],
    "kana": "アイスクリーム",
    "alternateReadings": [],
    "romaji": [
      "aisukuriimu"
    ],
    "meanings": [
      "ice cream"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      3
    ],
    "sourceIndex": 21093,
    "source": "g1"
  },
  {
    "id": "vocab-hanbaagaa",
    "expression": "ハンバーガー",
    "alternatives": [],
    "segments": [
      "ハンバーガー"
    ],
    "kana": "ハンバーガー",
    "alternateReadings": [],
    "romaji": [
      "hanbaagaa"
    ],
    "meanings": [
      "hamburger"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      3
    ],
    "sourceIndex": 21094,
    "source": "g1"
  },
  {
    "id": "vocab-pasuta",
    "expression": "パスタ",
    "alternatives": [],
    "segments": [
      "パスタ"
    ],
    "kana": "パスタ",
    "alternateReadings": [],
    "romaji": [
      "pasuta"
    ],
    "meanings": [
      "pasta"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      2
    ],
    "sourceIndex": 21095,
    "source": "g1"
  },
  {
    "id": "vocab-tonkatsu",
    "expression": "とんかつ",
    "alternatives": [],
    "segments": [
      "とんかつ"
    ],
    "kana": "とんかつ",
    "alternateReadings": [],
    "romaji": [
      "tonkatsu"
    ],
    "meanings": [
      "breaded pork cutlet"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      2
    ],
    "sourceIndex": 21096,
    "source": "g1"
  },
  {
    "id": "vocab-nattou",
    "expression": "納豆",
    "alternatives": [],
    "segments": [
      {
        "base": "納豆",
        "reading": "なっとう"
      }
    ],
    "kana": "なっとう",
    "alternateReadings": [],
    "romaji": [
      "nattou"
    ],
    "meanings": [
      "fermented soybeans",
      "natto"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21097,
    "source": "g1"
  },
  {
    "id": "vocab-piza",
    "expression": "ピザ",
    "alternatives": [],
    "segments": [
      "ピザ"
    ],
    "kana": "ピザ",
    "alternateReadings": [],
    "romaji": [
      "piza"
    ],
    "meanings": [
      "pizza"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21098,
    "source": "g1"
  },
  {
    "id": "vocab-biiru",
    "expression": "ビール",
    "alternatives": [],
    "segments": [
      "ビール"
    ],
    "kana": "ビール",
    "alternateReadings": [],
    "romaji": [
      "biiru"
    ],
    "meanings": [
      "beer"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21099,
    "source": "g1"
  },
  {
    "id": "vocab-miruku",
    "expression": "ミルク",
    "alternatives": [],
    "segments": [
      "ミルク"
    ],
    "kana": "ミルク",
    "alternateReadings": [],
    "romaji": [
      "miruku"
    ],
    "meanings": [
      "milk"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      2
    ],
    "sourceIndex": 21100,
    "source": "g1"
  },
  {
    "id": "vocab-menyuu",
    "expression": "メニュー",
    "alternatives": [],
    "segments": [
      "メニュー"
    ],
    "kana": "メニュー",
    "alternateReadings": [],
    "romaji": [
      "menyuu"
    ],
    "meanings": [
      "menu"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      2
    ],
    "sourceIndex": 21101,
    "source": "g1"
  },
  {
    "id": "vocab-soba",
    "expression": "蕎麦",
    "alternatives": [],
    "segments": [
      {
        "base": "蕎麦",
        "reading": "そば"
      }
    ],
    "kana": "そば",
    "alternateReadings": [],
    "romaji": [
      "soba"
    ],
    "meanings": [
      "soba noodles",
      "buckwheat"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21102,
    "source": "g1"
  },
  {
    "id": "vocab-tomato",
    "expression": "トマト",
    "alternatives": [],
    "segments": [
      "トマト"
    ],
    "kana": "トマト",
    "alternateReadings": [],
    "romaji": [
      "tomato"
    ],
    "meanings": [
      "tomato"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21103,
    "source": "g1"
  },
  {
    "id": "vocab-kyabetsu",
    "expression": "キャベツ",
    "alternatives": [],
    "segments": [
      "キャベツ"
    ],
    "kana": "キャベツ",
    "alternateReadings": [],
    "romaji": [
      "kyabetsu"
    ],
    "meanings": [
      "cabbage"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21104,
    "source": "g1"
  },
  {
    "id": "vocab-kyuuri",
    "expression": "きゅうり",
    "alternatives": [],
    "segments": [
      "きゅうり"
    ],
    "kana": "きゅうり",
    "alternateReadings": [],
    "romaji": [
      "kyuuri"
    ],
    "meanings": [
      "cucumber"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21105,
    "source": "g1"
  },
  {
    "id": "vocab-jagaimo",
    "expression": "じゃがいも",
    "alternatives": [],
    "segments": [
      "じゃがいも"
    ],
    "kana": "じゃがいも",
    "alternateReadings": [],
    "romaji": [
      "jagaimo"
    ],
    "meanings": [
      "potato"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21106,
    "source": "g1"
  },
  {
    "id": "vocab-tamanegi",
    "expression": "たまねぎ",
    "alternatives": [],
    "segments": [
      "たまねぎ"
    ],
    "kana": "たまねぎ",
    "alternateReadings": [],
    "romaji": [
      "tamanegi"
    ],
    "meanings": [
      "onion"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21107,
    "source": "g1"
  },
  {
    "id": "vocab-nasu",
    "expression": "なす",
    "alternatives": [],
    "segments": [
      "なす"
    ],
    "kana": "なす",
    "alternateReadings": [],
    "romaji": [
      "nasu"
    ],
    "meanings": [
      "aubergine",
      "eggplant"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21108,
    "source": "g1"
  },
  {
    "id": "vocab-ninjin",
    "expression": "にんじん",
    "alternatives": [],
    "segments": [
      "にんじん"
    ],
    "kana": "にんじん",
    "alternateReadings": [],
    "romaji": [
      "ninjin"
    ],
    "meanings": [
      "carrot"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21109,
    "source": "g1"
  },
  {
    "id": "vocab-abokado",
    "expression": "アボカド",
    "alternatives": [],
    "segments": [
      "アボカド"
    ],
    "kana": "アボカド",
    "alternateReadings": [],
    "romaji": [
      "abokado"
    ],
    "meanings": [
      "avocado"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21110,
    "source": "g1"
  },
  {
    "id": "vocab-suika",
    "expression": "すいか",
    "alternatives": [],
    "segments": [
      "すいか"
    ],
    "kana": "すいか",
    "alternateReadings": [],
    "romaji": [
      "suika"
    ],
    "meanings": [
      "watermelon"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21111,
    "source": "g1"
  },
  {
    "id": "vocab-budou",
    "expression": "ぶどう",
    "alternatives": [],
    "segments": [
      "ぶどう"
    ],
    "kana": "ぶどう",
    "alternateReadings": [],
    "romaji": [
      "budou"
    ],
    "meanings": [
      "grapes"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21112,
    "source": "g1"
  },
  {
    "id": "vocab-momo",
    "expression": "もも",
    "alternatives": [],
    "segments": [
      "もも"
    ],
    "kana": "もも",
    "alternateReadings": [],
    "romaji": [
      "momo"
    ],
    "meanings": [
      "peach"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21113,
    "source": "g1"
  },
  {
    "id": "vocab-piinattsu",
    "expression": "ピーナッツ",
    "alternatives": [],
    "segments": [
      "ピーナッツ"
    ],
    "kana": "ピーナッツ",
    "alternateReadings": [],
    "romaji": [
      "piinattsu"
    ],
    "meanings": [
      "peanuts"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21114,
    "source": "g1"
  },
  {
    "id": "vocab-ebi",
    "expression": "海老",
    "alternatives": [],
    "segments": [
      {
        "base": "海老",
        "reading": "えび"
      }
    ],
    "kana": "えび",
    "alternateReadings": [],
    "romaji": [
      "ebi"
    ],
    "meanings": [
      "shrimp",
      "prawn"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21115,
    "source": "g1"
  },
  {
    "id": "vocab-tenpura",
    "expression": "天ぷら",
    "alternatives": [],
    "segments": [
      {
        "base": "天ぷら",
        "reading": "てんぷら"
      }
    ],
    "kana": "てんぷら",
    "alternateReadings": [],
    "romaji": [
      "tenpura"
    ],
    "meanings": [
      "tempura",
      "food fried in a light batter"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21116,
    "source": "g1"
  },
  {
    "id": "vocab-misoshiru",
    "expression": "味噌汁",
    "alternatives": [],
    "segments": [
      {
        "base": "味噌汁",
        "reading": "みそしる"
      }
    ],
    "kana": "みそしる",
    "alternateReadings": [],
    "romaji": [
      "misoshiru"
    ],
    "meanings": [
      "miso soup"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21117,
    "source": "g1"
  },
  {
    "id": "vocab-teishoku",
    "expression": "定食",
    "alternatives": [],
    "segments": [
      {
        "base": "定食",
        "reading": "ていしょく"
      }
    ],
    "kana": "ていしょく",
    "alternateReadings": [],
    "romaji": [
      "teishoku"
    ],
    "meanings": [
      "set meal"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21118,
    "source": "g1"
  },
  {
    "id": "vocab-okazu",
    "expression": "おかず",
    "alternatives": [],
    "segments": [
      "おかず"
    ],
    "kana": "おかず",
    "alternateReadings": [],
    "romaji": [
      "okazu"
    ],
    "meanings": [
      "side dish eaten with rice"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21119,
    "source": "g1"
  },
  {
    "id": "vocab-okonomiyaki",
    "expression": "お好み焼き",
    "alternatives": [],
    "segments": [
      {
        "base": "お好み焼き",
        "reading": "おこのみやき"
      }
    ],
    "kana": "おこのみやき",
    "alternateReadings": [],
    "romaji": [
      "okonomiyaki"
    ],
    "meanings": [
      "Japanese savoury pancake",
      "okonomiyaki"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21120,
    "source": "g1"
  },
  {
    "id": "vocab-gyuudon",
    "expression": "牛丼",
    "alternatives": [],
    "segments": [
      {
        "base": "牛丼",
        "reading": "ぎゅうどん"
      }
    ],
    "kana": "ぎゅうどん",
    "alternateReadings": [],
    "romaji": [
      "gyuudon"
    ],
    "meanings": [
      "beef topped rice bowl"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21121,
    "source": "g1"
  },
  {
    "id": "vocab-gyouza",
    "expression": "餃子",
    "alternatives": [],
    "segments": [
      {
        "base": "餃子",
        "reading": "ぎょうざ"
      }
    ],
    "kana": "ぎょうざ",
    "alternateReadings": [],
    "romaji": [
      "gyouza"
    ],
    "meanings": [
      "gyoza dumplings"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21122,
    "source": "g1"
  },
  {
    "id": "vocab-yakizakana",
    "expression": "焼き魚",
    "alternatives": [],
    "segments": [
      {
        "base": "焼き魚",
        "reading": "やきざかな"
      }
    ],
    "kana": "やきざかな",
    "alternateReadings": [],
    "romaji": [
      "yakizakana"
    ],
    "meanings": [
      "grilled fish"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21123,
    "source": "g1"
  },
  {
    "id": "vocab-ebifurai",
    "expression": "海老フライ",
    "alternatives": [],
    "segments": [
      {
        "base": "海老フライ",
        "reading": "えびフライ"
      }
    ],
    "kana": "えびフライ",
    "alternateReadings": [],
    "romaji": [
      "ebifurai"
    ],
    "meanings": [
      "breaded fried shrimp"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21124,
    "source": "g1"
  },
  {
    "id": "vocab-yooguruto",
    "expression": "ヨーグルト",
    "alternatives": [],
    "segments": [
      "ヨーグルト"
    ],
    "kana": "ヨーグルト",
    "alternateReadings": [],
    "romaji": [
      "yooguruto"
    ],
    "meanings": [
      "yogurt"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21125,
    "source": "g1"
  },
  {
    "id": "vocab-kareeraisu",
    "expression": "カレーライス",
    "alternatives": [],
    "segments": [
      "カレーライス"
    ],
    "kana": "カレーライス",
    "alternateReadings": [],
    "romaji": [
      "kareeraisu"
    ],
    "meanings": [
      "curry served with rice"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "food-drink"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21126,
    "source": "g1"
  },
  {
    "id": "vocab-ijiwaru",
    "expression": "意地悪",
    "alternatives": [],
    "segments": [
      {
        "base": "意地悪",
        "reading": "いじわる"
      }
    ],
    "kana": "いじわる",
    "alternateReadings": [],
    "romaji": [
      "ijiwaru"
    ],
    "meanings": [
      "mean",
      "unkind"
    ],
    "partOfSpeech": "な-adjective",
    "categoryIds": [
      "na-adjectives"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21127,
    "source": "g1"
  },
  {
    "id": "vocab-shinsetsu",
    "expression": "親切",
    "alternatives": [],
    "segments": [
      {
        "base": "親切",
        "reading": "しんせつ"
      }
    ],
    "kana": "しんせつ",
    "alternateReadings": [],
    "romaji": [
      "shinsetsu"
    ],
    "meanings": [
      "kind",
      "helpful"
    ],
    "partOfSpeech": "な-adjective",
    "categoryIds": [
      "na-adjectives"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21128,
    "source": "g1"
  },
  {
    "id": "vocab-suteki",
    "expression": "素敵",
    "alternatives": [],
    "segments": [
      {
        "base": "素敵",
        "reading": "すてき"
      }
    ],
    "kana": "すてき",
    "alternateReadings": [],
    "romaji": [
      "suteki"
    ],
    "meanings": [
      "lovely",
      "wonderful"
    ],
    "partOfSpeech": "な-adjective",
    "categoryIds": [
      "na-adjectives"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21129,
    "source": "g1"
  },
  {
    "id": "vocab-sabishii",
    "expression": "寂しい",
    "alternatives": [],
    "segments": [
      {
        "base": "寂しい",
        "reading": "さびしい"
      }
    ],
    "kana": "さびしい",
    "alternateReadings": [],
    "romaji": [
      "sabishii"
    ],
    "meanings": [
      "lonely"
    ],
    "partOfSpeech": "い-adjective",
    "categoryIds": [
      "i-adjectives"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21130,
    "source": "g1"
  },
  {
    "id": "vocab-nemui",
    "expression": "眠い",
    "alternatives": [],
    "segments": [
      {
        "base": "眠い",
        "reading": "ねむい"
      }
    ],
    "kana": "ねむい",
    "alternateReadings": [],
    "romaji": [
      "nemui"
    ],
    "meanings": [
      "sleepy"
    ],
    "partOfSpeech": "い-adjective",
    "categoryIds": [
      "i-adjectives"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21131,
    "source": "g1"
  },
  {
    "id": "vocab-daikirai",
    "expression": "大嫌い",
    "alternatives": [],
    "segments": [
      {
        "base": "大嫌い",
        "reading": "だいきらい"
      }
    ],
    "kana": "だいきらい",
    "alternateReadings": [],
    "romaji": [
      "daikirai"
    ],
    "meanings": [
      "strongly dislike",
      "hate"
    ],
    "partOfSpeech": "な-adjective",
    "categoryIds": [
      "na-adjectives"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21132,
    "source": "g1"
  },
  {
    "id": "vocab-atamagaii",
    "expression": "頭がいい",
    "alternatives": [],
    "segments": [
      {
        "base": "頭がいい",
        "reading": "あたまがいい"
      }
    ],
    "kana": "あたまがいい",
    "alternateReadings": [],
    "romaji": [
      "atamagaii"
    ],
    "meanings": [
      "clever",
      "intelligent"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21324,
    "source": "g1"
  },
  {
    "id": "vocab-segatakai",
    "expression": "背が高い",
    "alternatives": [],
    "segments": [
      {
        "base": "背が高い",
        "reading": "せがたかい"
      }
    ],
    "kana": "せがたかい",
    "alternateReadings": [],
    "romaji": [
      "segatakai"
    ],
    "meanings": [
      "tall in stature"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21325,
    "source": "g1"
  },
  {
    "id": "vocab-segahikui",
    "expression": "背が低い",
    "alternatives": [],
    "segments": [
      {
        "base": "背が低い",
        "reading": "せがひくい"
      }
    ],
    "kana": "せがひくい",
    "alternateReadings": [],
    "romaji": [
      "segahikui"
    ],
    "meanings": [
      "short in stature"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21326,
    "source": "g1"
  },
  {
    "id": "vocab-iiko",
    "expression": "いい子",
    "alternatives": [],
    "segments": [
      {
        "base": "いい子",
        "reading": "いいこ"
      }
    ],
    "kana": "いいこ",
    "alternateReadings": [],
    "romaji": [
      "iiko"
    ],
    "meanings": [
      "well behaved child",
      "good child"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21327,
    "source": "g1"
  },
  {
    "id": "vocab-uchuuhikoushi",
    "expression": "宇宙飛行士",
    "alternatives": [],
    "segments": [
      {
        "base": "宇宙飛行士",
        "reading": "うちゅうひこうし"
      }
    ],
    "kana": "うちゅうひこうし",
    "alternateReadings": [],
    "romaji": [
      "uchuuhikoushi"
    ],
    "meanings": [
      "astronaut"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21133,
    "source": "g1"
  },
  {
    "id": "vocab-kashu",
    "expression": "歌手",
    "alternatives": [],
    "segments": [
      {
        "base": "歌手",
        "reading": "かしゅ"
      }
    ],
    "kana": "かしゅ",
    "alternateReadings": [],
    "romaji": [
      "kashu"
    ],
    "meanings": [
      "singer"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21134,
    "source": "g1"
  },
  {
    "id": "vocab-sakka",
    "expression": "作家",
    "alternatives": [],
    "segments": [
      {
        "base": "作家",
        "reading": "さっか"
      }
    ],
    "kana": "さっか",
    "alternateReadings": [],
    "romaji": [
      "sakka"
    ],
    "meanings": [
      "author",
      "writer"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21135,
    "source": "g1"
  },
  {
    "id": "vocab-jaanarisuto",
    "expression": "ジャーナリスト",
    "alternatives": [],
    "segments": [
      "ジャーナリスト"
    ],
    "kana": "ジャーナリスト",
    "alternateReadings": [],
    "romaji": [
      "jaanarisuto"
    ],
    "meanings": [
      "journalist"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21136,
    "source": "g1"
  },
  {
    "id": "vocab-shouboushi",
    "expression": "消防士",
    "alternatives": [],
    "segments": [
      {
        "base": "消防士",
        "reading": "しょうぼうし"
      }
    ],
    "kana": "しょうぼうし",
    "alternateReadings": [],
    "romaji": [
      "shouboushi"
    ],
    "meanings": [
      "firefighter"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21137,
    "source": "g1"
  },
  {
    "id": "vocab-haiyuu",
    "expression": "俳優",
    "alternatives": [],
    "segments": [
      {
        "base": "俳優",
        "reading": "はいゆう"
      }
    ],
    "kana": "はいゆう",
    "alternateReadings": [],
    "romaji": [
      "haiyuu"
    ],
    "meanings": [
      "actor"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21138,
    "source": "g1"
  },
  {
    "id": "vocab-joyuu",
    "expression": "女優",
    "alternatives": [],
    "segments": [
      {
        "base": "女優",
        "reading": "じょゆう"
      }
    ],
    "kana": "じょゆう",
    "alternateReadings": [],
    "romaji": [
      "joyuu"
    ],
    "meanings": [
      "actress",
      "female actor"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21139,
    "source": "g1"
  },
  {
    "id": "vocab-daitouryou",
    "expression": "大統領",
    "alternatives": [],
    "segments": [
      {
        "base": "大統領",
        "reading": "だいとうりょう"
      }
    ],
    "kana": "だいとうりょう",
    "alternateReadings": [],
    "romaji": [
      "daitouryou"
    ],
    "meanings": [
      "president of a country"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21140,
    "source": "g1"
  },
  {
    "id": "vocab-mangaka",
    "expression": "漫画家",
    "alternatives": [],
    "segments": [
      {
        "base": "漫画家",
        "reading": "まんがか"
      }
    ],
    "kana": "まんがか",
    "alternateReadings": [],
    "romaji": [
      "mangaka"
    ],
    "meanings": [
      "manga artist",
      "cartoonist"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21141,
    "source": "g1"
  },
  {
    "id": "vocab-yakyuusenshu",
    "expression": "野球選手",
    "alternatives": [],
    "segments": [
      {
        "base": "野球選手",
        "reading": "やきゅうせんしゅ"
      }
    ],
    "kana": "やきゅうせんしゅ",
    "alternateReadings": [],
    "romaji": [
      "yakyuusenshu"
    ],
    "meanings": [
      "baseball player"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21142,
    "source": "g1"
  },
  {
    "id": "vocab-keisatsukan",
    "expression": "警察官",
    "alternatives": [],
    "segments": [
      {
        "base": "警察官",
        "reading": "けいさつかん"
      }
    ],
    "kana": "けいさつかん",
    "alternateReadings": [],
    "romaji": [
      "keisatsukan"
    ],
    "meanings": [
      "police officer"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21143,
    "source": "g1"
  },
  {
    "id": "vocab-kare",
    "expression": "彼",
    "alternatives": [],
    "segments": [
      {
        "base": "彼",
        "reading": "かれ"
      }
    ],
    "kana": "かれ",
    "alternateReadings": [],
    "romaji": [
      "kare"
    ],
    "meanings": [
      "he",
      "him",
      "boyfriend"
    ],
    "partOfSpeech": "Pronoun",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21144,
    "source": "g1"
  },
  {
    "id": "vocab-kanojo",
    "expression": "彼女",
    "alternatives": [],
    "segments": [
      {
        "base": "彼女",
        "reading": "かのじょ"
      }
    ],
    "kana": "かのじょ",
    "alternateReadings": [],
    "romaji": [
      "kanojo"
    ],
    "meanings": [
      "she",
      "her",
      "girlfriend"
    ],
    "partOfSpeech": "Pronoun",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21145,
    "source": "g1"
  },
  {
    "id": "vocab-otto",
    "expression": "夫",
    "alternatives": [],
    "segments": [
      {
        "base": "夫",
        "reading": "おっと"
      }
    ],
    "kana": "おっと",
    "alternateReadings": [],
    "romaji": [
      "otto"
    ],
    "meanings": [
      "my husband",
      "husband"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21146,
    "source": "g1"
  },
  {
    "id": "vocab-tsuma",
    "expression": "妻",
    "alternatives": [],
    "segments": [
      {
        "base": "妻",
        "reading": "つま"
      }
    ],
    "kana": "つま",
    "alternateReadings": [],
    "romaji": [
      "tsuma"
    ],
    "meanings": [
      "my wife",
      "wife"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21147,
    "source": "g1"
  },
  {
    "id": "vocab-okanemochi",
    "expression": "お金持ち",
    "alternatives": [
      "金持ち"
    ],
    "segments": [
      {
        "base": "お金持ち",
        "reading": "おかねもち"
      }
    ],
    "kana": "おかねもち",
    "alternateReadings": [],
    "romaji": [
      "okanemochi"
    ],
    "meanings": [
      "wealthy person",
      "rich person"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21148,
    "source": "g1"
  },
  {
    "id": "vocab-yuumeijin",
    "expression": "有名人",
    "alternatives": [],
    "segments": [
      {
        "base": "有名人",
        "reading": "ゆうめいじん"
      }
    ],
    "kana": "ゆうめいじん",
    "alternateReadings": [],
    "romaji": [
      "yuumeijin"
    ],
    "meanings": [
      "famous person",
      "celebrity"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21149,
    "source": "g1"
  },
  {
    "id": "vocab-isogu",
    "expression": "急ぐ",
    "alternatives": [],
    "segments": [
      {
        "base": "急ぐ",
        "reading": "いそぐ"
      }
    ],
    "kana": "いそぐ",
    "alternateReadings": [],
    "romaji": [
      "isogu"
    ],
    "meanings": [
      "to hurry"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21150,
    "source": "g1"
  },
  {
    "id": "vocab-tetsudau",
    "expression": "手伝う",
    "alternatives": [],
    "segments": [
      {
        "base": "手伝う",
        "reading": "てつだう"
      }
    ],
    "kana": "てつだう",
    "alternateReadings": [],
    "romaji": [
      "tetsudau"
    ],
    "meanings": [
      "to help someone"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21151,
    "source": "g1"
  },
  {
    "id": "vocab-mottekuru",
    "expression": "持ってくる",
    "alternatives": [],
    "segments": [
      {
        "base": "持ってくる",
        "reading": "もってくる"
      }
    ],
    "kana": "もってくる",
    "alternateReadings": [],
    "romaji": [
      "mottekuru"
    ],
    "meanings": [
      "to bring something"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21152,
    "source": "g1"
  },
  {
    "id": "vocab-motteiku",
    "expression": "持っていく",
    "alternatives": [],
    "segments": [
      {
        "base": "持っていく",
        "reading": "もっていく"
      }
    ],
    "kana": "もっていく",
    "alternateReadings": [],
    "romaji": [
      "motteiku"
    ],
    "meanings": [
      "to take something along"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21153,
    "source": "g1"
  },
  {
    "id": "vocab-tsuretekuru",
    "expression": "連れてくる",
    "alternatives": [],
    "segments": [
      {
        "base": "連れてくる",
        "reading": "つれてくる"
      }
    ],
    "kana": "つれてくる",
    "alternateReadings": [],
    "romaji": [
      "tsuretekuru"
    ],
    "meanings": [
      "to bring a person or animal along"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21154,
    "source": "g1"
  },
  {
    "id": "vocab-suteru",
    "expression": "捨てる",
    "alternatives": [],
    "segments": [
      {
        "base": "捨てる",
        "reading": "すてる"
      }
    ],
    "kana": "すてる",
    "alternateReadings": [],
    "romaji": [
      "suteru"
    ],
    "meanings": [
      "to throw away",
      "to discard"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21155,
    "source": "g1"
  },
  {
    "id": "vocab-suupaa",
    "expression": "スーパー",
    "alternatives": [],
    "segments": [
      "スーパー"
    ],
    "kana": "スーパー",
    "alternateReadings": [],
    "romaji": [
      "suupaa"
    ],
    "meanings": [
      "supermarket"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21156,
    "source": "g1"
  },
  {
    "id": "vocab-tera",
    "expression": "寺",
    "alternatives": [
      "お寺"
    ],
    "segments": [
      {
        "base": "寺",
        "reading": "てら"
      }
    ],
    "kana": "てら",
    "alternateReadings": [],
    "romaji": [
      "tera"
    ],
    "meanings": [
      "Buddhist temple"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21157,
    "source": "g1"
  },
  {
    "id": "vocab-jinja",
    "expression": "神社",
    "alternatives": [],
    "segments": [
      {
        "base": "神社",
        "reading": "じんじゃ"
      }
    ],
    "kana": "じんじゃ",
    "alternateReadings": [],
    "romaji": [
      "jinja"
    ],
    "meanings": [
      "Shinto shrine"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21158,
    "source": "g1"
  },
  {
    "id": "vocab-bijutsukan",
    "expression": "美術館",
    "alternatives": [],
    "segments": [
      {
        "base": "美術館",
        "reading": "びじゅつかん"
      }
    ],
    "kana": "びじゅつかん",
    "alternateReadings": [],
    "romaji": [
      "bijutsukan"
    ],
    "meanings": [
      "art museum"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21159,
    "source": "g1"
  },
  {
    "id": "vocab-tokoya",
    "expression": "床屋",
    "alternatives": [],
    "segments": [
      {
        "base": "床屋",
        "reading": "とこや"
      }
    ],
    "kana": "とこや",
    "alternateReadings": [],
    "romaji": [
      "tokoya"
    ],
    "meanings": [
      "barber",
      "barber shop"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21160,
    "source": "g1"
  },
  {
    "id": "vocab-biyouin",
    "expression": "美容院",
    "alternatives": [],
    "segments": [
      {
        "base": "美容院",
        "reading": "びよういん"
      }
    ],
    "kana": "びよういん",
    "alternateReadings": [],
    "romaji": [
      "biyouin"
    ],
    "meanings": [
      "hair salon",
      "beauty salon"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21161,
    "source": "g1"
  },
  {
    "id": "vocab-onsen",
    "expression": "温泉",
    "alternatives": [],
    "segments": [
      {
        "base": "温泉",
        "reading": "おんせん"
      }
    ],
    "kana": "おんせん",
    "alternateReadings": [],
    "romaji": [
      "onsen"
    ],
    "meanings": [
      "hot spring",
      "hot spring resort"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21162,
    "source": "g1"
  },
  {
    "id": "vocab-mizuumi",
    "expression": "湖",
    "alternatives": [],
    "segments": [
      {
        "base": "湖",
        "reading": "みずうみ"
      }
    ],
    "kana": "みずうみ",
    "alternateReadings": [],
    "romaji": [
      "mizuumi"
    ],
    "meanings": [
      "lake"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21163,
    "source": "g1"
  },
  {
    "id": "vocab-shingou",
    "expression": "信号",
    "alternatives": [],
    "segments": [
      {
        "base": "信号",
        "reading": "しんごう"
      }
    ],
    "kana": "しんごう",
    "alternateReadings": [],
    "romaji": [
      "shingou"
    ],
    "meanings": [
      "traffic light",
      "signal"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21328,
    "source": "g1"
  },
  {
    "id": "vocab-shiminbyouin",
    "expression": "市民病院",
    "alternatives": [],
    "segments": [
      {
        "base": "市民病院",
        "reading": "しみんびょういん"
      }
    ],
    "kana": "しみんびょういん",
    "alternateReadings": [],
    "romaji": [
      "shiminbyouin"
    ],
    "meanings": [
      "municipal hospital"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21329,
    "source": "g1"
  },
  {
    "id": "vocab-fune",
    "expression": "船",
    "alternatives": [],
    "segments": [
      {
        "base": "船",
        "reading": "ふね"
      }
    ],
    "kana": "ふね",
    "alternateReadings": [],
    "romaji": [
      "fune"
    ],
    "meanings": [
      "ship",
      "boat"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21164,
    "source": "g1"
  },
  {
    "id": "vocab-shinkansen",
    "expression": "新幹線",
    "alternatives": [],
    "segments": [
      {
        "base": "新幹線",
        "reading": "しんかんせん"
      }
    ],
    "kana": "しんかんせん",
    "alternateReadings": [],
    "romaji": [
      "shinkansen"
    ],
    "meanings": [
      "Shinkansen",
      "Japanese high speed railway"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21165,
    "source": "g1"
  },
  {
    "id": "vocab-tsuaa",
    "expression": "ツアー",
    "alternatives": [],
    "segments": [
      "ツアー"
    ],
    "kana": "ツアー",
    "alternateReadings": [],
    "romaji": [
      "tsuaa"
    ],
    "meanings": [
      "organised tour"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21166,
    "source": "g1"
  },
  {
    "id": "vocab-tomaru",
    "expression": "泊まる",
    "alternatives": [],
    "segments": [
      {
        "base": "泊まる",
        "reading": "とまる"
      }
    ],
    "kana": "とまる",
    "alternateReadings": [],
    "romaji": [
      "tomaru"
    ],
    "meanings": [
      "to stay overnight"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21167,
    "source": "g1"
  },
  {
    "id": "vocab-yoyaku",
    "expression": "予約",
    "alternatives": [],
    "segments": [
      {
        "base": "予約",
        "reading": "よやく"
      }
    ],
    "kana": "よやく",
    "alternateReadings": [],
    "romaji": [
      "yoyaku"
    ],
    "meanings": [
      "reservation",
      "booking"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21168,
    "source": "g1"
  },
  {
    "id": "vocab-bin",
    "expression": "便",
    "alternatives": [],
    "segments": [
      {
        "base": "便",
        "reading": "びん"
      }
    ],
    "kana": "びん",
    "alternateReadings": [],
    "romaji": [
      "bin"
    ],
    "meanings": [
      "scheduled flight",
      "service"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21169,
    "source": "g1"
  },
  {
    "id": "vocab-oufuku",
    "expression": "往復",
    "alternatives": [],
    "segments": [
      {
        "base": "往復",
        "reading": "おうふく"
      }
    ],
    "kana": "おうふく",
    "alternateReadings": [],
    "romaji": [
      "oufuku"
    ],
    "meanings": [
      "round trip",
      "return journey"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21170,
    "source": "g1"
  },
  {
    "id": "vocab-katamichi",
    "expression": "片道",
    "alternatives": [],
    "segments": [
      {
        "base": "片道",
        "reading": "かたみち"
      }
    ],
    "kana": "かたみち",
    "alternateReadings": [],
    "romaji": [
      "katamichi"
    ],
    "meanings": [
      "one way journey"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21171,
    "source": "g1"
  },
  {
    "id": "vocab-norikae",
    "expression": "乗り換え",
    "alternatives": [],
    "segments": [
      {
        "base": "乗り換え",
        "reading": "のりかえ"
      }
    ],
    "kana": "のりかえ",
    "alternateReadings": [],
    "romaji": [
      "norikae"
    ],
    "meanings": [
      "transfer",
      "change of trains or buses"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21172,
    "source": "g1"
  },
  {
    "id": "vocab-kaisatsu",
    "expression": "改札",
    "alternatives": [],
    "segments": [
      {
        "base": "改札",
        "reading": "かいさつ"
      }
    ],
    "kana": "かいさつ",
    "alternateReadings": [],
    "romaji": [
      "kaisatsu"
    ],
    "meanings": [
      "ticket gate",
      "ticket inspection"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21173,
    "source": "g1"
  },
  {
    "id": "vocab-joushaken",
    "expression": "乗車券",
    "alternatives": [],
    "segments": [
      {
        "base": "乗車券",
        "reading": "じょうしゃけん"
      }
    ],
    "kana": "じょうしゃけん",
    "alternateReadings": [],
    "romaji": [
      "joushaken"
    ],
    "meanings": [
      "passenger ticket",
      "travel ticket"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21174,
    "source": "g1"
  },
  {
    "id": "vocab-shiteiseki",
    "expression": "指定席",
    "alternatives": [],
    "segments": [
      {
        "base": "指定席",
        "reading": "していせき"
      }
    ],
    "kana": "していせき",
    "alternateReadings": [],
    "romaji": [
      "shiteiseki"
    ],
    "meanings": [
      "reserved seat"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21175,
    "source": "g1"
  },
  {
    "id": "vocab-jiyuuseki",
    "expression": "自由席",
    "alternatives": [],
    "segments": [
      {
        "base": "自由席",
        "reading": "じゆうせき"
      }
    ],
    "kana": "じゆうせき",
    "alternateReadings": [],
    "romaji": [
      "jiyuuseki"
    ],
    "meanings": [
      "unreserved seat"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21176,
    "source": "g1"
  },
  {
    "id": "vocab-kyuukou",
    "expression": "急行",
    "alternatives": [],
    "segments": [
      {
        "base": "急行",
        "reading": "きゅうこう"
      }
    ],
    "kana": "きゅうこう",
    "alternateReadings": [],
    "romaji": [
      "kyuukou"
    ],
    "meanings": [
      "express train"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21177,
    "source": "g1"
  },
  {
    "id": "vocab-tokkyuu",
    "expression": "特急",
    "alternatives": [],
    "segments": [
      {
        "base": "特急",
        "reading": "とっきゅう"
      }
    ],
    "kana": "とっきゅう",
    "alternateReadings": [],
    "romaji": [
      "tokkyuu"
    ],
    "meanings": [
      "limited express train"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21178,
    "source": "g1"
  },
  {
    "id": "vocab-futsuu",
    "expression": "普通",
    "alternatives": [],
    "segments": [
      {
        "base": "普通",
        "reading": "ふつう"
      }
    ],
    "kana": "ふつう",
    "alternateReadings": [],
    "romaji": [
      "futsuu"
    ],
    "meanings": [
      "local train",
      "ordinary"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21179,
    "source": "g1",
    "note": "At a station this usually labels a local train. In other contexts it means ordinary or usual."
  },
  {
    "id": "vocab-shuuden",
    "expression": "終電",
    "alternatives": [],
    "segments": [
      {
        "base": "終電",
        "reading": "しゅうでん"
      }
    ],
    "kana": "しゅうでん",
    "alternateReadings": [],
    "romaji": [
      "shuuden"
    ],
    "meanings": [
      "last train of the day"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21180,
    "source": "g1"
  },
  {
    "id": "vocab-hoomu",
    "expression": "ホーム",
    "alternatives": [],
    "segments": [
      "ホーム"
    ],
    "kana": "ホーム",
    "alternateReadings": [],
    "romaji": [
      "hoomu"
    ],
    "meanings": [
      "railway platform"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21181,
    "source": "g1"
  },
  {
    "id": "vocab-baiten",
    "expression": "売店",
    "alternatives": [],
    "segments": [
      {
        "base": "売店",
        "reading": "ばいてん"
      }
    ],
    "kana": "ばいてん",
    "alternateReadings": [],
    "romaji": [
      "baiten"
    ],
    "meanings": [
      "kiosk",
      "small shop"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21182,
    "source": "g1"
  },
  {
    "id": "vocab-teikiken",
    "expression": "定期券",
    "alternatives": [],
    "segments": [
      {
        "base": "定期券",
        "reading": "ていきけん"
      }
    ],
    "kana": "ていきけん",
    "alternateReadings": [],
    "romaji": [
      "teikiken"
    ],
    "meanings": [
      "commuter pass",
      "season ticket"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21183,
    "source": "g1"
  },
  {
    "id": "vocab-gakuwari",
    "expression": "学割",
    "alternatives": [],
    "segments": [
      {
        "base": "学割",
        "reading": "がくわり"
      }
    ],
    "kana": "がくわり",
    "alternateReadings": [],
    "romaji": [
      "gakuwari"
    ],
    "meanings": [
      "student discount"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21184,
    "source": "g1"
  },
  {
    "id": "vocab-kaisuuken",
    "expression": "回数券",
    "alternatives": [],
    "segments": [
      {
        "base": "回数券",
        "reading": "かいすうけん"
      }
    ],
    "kana": "かいすうけん",
    "alternateReadings": [],
    "romaji": [
      "kaisuuken"
    ],
    "meanings": [
      "book of travel tickets",
      "multiple ride ticket"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21185,
    "source": "g1"
  },
  {
    "id": "vocab-kippuuriba",
    "expression": "切符売り場",
    "alternatives": [],
    "segments": [
      {
        "base": "切符売り場",
        "reading": "きっぷうりば"
      }
    ],
    "kana": "きっぷうりば",
    "alternateReadings": [],
    "romaji": [
      "kippuuriba"
    ],
    "meanings": [
      "ticket sales area"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21186,
    "source": "g1"
  },
  {
    "id": "vocab-kinensha",
    "expression": "禁煙車",
    "alternatives": [],
    "segments": [
      {
        "base": "禁煙車",
        "reading": "きんえんしゃ"
      }
    ],
    "kana": "きんえんしゃ",
    "alternateReadings": [],
    "romaji": [
      "kin'ensha"
    ],
    "meanings": [
      "non smoking railway carriage"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21187,
    "source": "g1"
  },
  {
    "id": "vocab-senpatsu",
    "expression": "先発",
    "alternatives": [],
    "segments": [
      {
        "base": "先発",
        "reading": "せんぱつ"
      }
    ],
    "kana": "せんぱつ",
    "alternateReadings": [],
    "romaji": [
      "senpatsu"
    ],
    "meanings": [
      "first departure",
      "departing first"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21188,
    "source": "g1"
  },
  {
    "id": "vocab-jihatsu",
    "expression": "次発",
    "alternatives": [],
    "segments": [
      {
        "base": "次発",
        "reading": "じはつ"
      }
    ],
    "kana": "じはつ",
    "alternateReadings": [],
    "romaji": [
      "jihatsu"
    ],
    "meanings": [
      "next departure after the first"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21189,
    "source": "g1"
  },
  {
    "id": "vocab-bansen",
    "expression": "～番線",
    "alternatives": [],
    "segments": [
      "～",
      {
        "base": "番線",
        "reading": "ばんせん"
      }
    ],
    "kana": "～ばんせん",
    "alternateReadings": [],
    "romaji": [
      "bansen"
    ],
    "meanings": [
      "platform or track number ..."
    ],
    "partOfSpeech": "Suffix",
    "categoryIds": [
      "other-essentials",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21190,
    "source": "g1"
  },
  {
    "id": "vocab-iki",
    "expression": "～行き",
    "alternatives": [],
    "segments": [
      "～",
      {
        "base": "行き",
        "reading": "いき"
      }
    ],
    "kana": "～いき",
    "alternateReadings": [],
    "romaji": [
      "iki"
    ],
    "meanings": [
      "bound for ..."
    ],
    "partOfSpeech": "Suffix",
    "categoryIds": [
      "other-essentials",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21191,
    "source": "g1"
  },
  {
    "id": "vocab-houmen",
    "expression": "～方面",
    "alternatives": [],
    "segments": [
      "～",
      {
        "base": "方面",
        "reading": "ほうめん"
      }
    ],
    "kana": "～ほうめん",
    "alternateReadings": [],
    "romaji": [
      "houmen"
    ],
    "meanings": [
      "towards ...",
      "in the direction of ..."
    ],
    "partOfSpeech": "Suffix",
    "categoryIds": [
      "other-essentials",
      "places-transport"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21192,
    "source": "g1"
  },
  {
    "id": "vocab-tiishatsu",
    "expression": "Tシャツ",
    "alternatives": [],
    "segments": [
      "Tシャツ"
    ],
    "kana": "ティーシャツ",
    "alternateReadings": [],
    "romaji": [
      "tiishatsu"
    ],
    "meanings": [
      "T shirt"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      2
    ],
    "sourceIndex": 21193,
    "source": "g1"
  },
  {
    "id": "vocab-jiinzu",
    "expression": "ジーンズ",
    "alternatives": [],
    "segments": [
      "ジーンズ"
    ],
    "kana": "ジーンズ",
    "alternateReadings": [],
    "romaji": [
      "jiinzu"
    ],
    "meanings": [
      "jeans"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      2
    ],
    "sourceIndex": 21194,
    "source": "g1"
  },
  {
    "id": "vocab-pantsu",
    "expression": "パンツ",
    "alternatives": [],
    "segments": [
      "パンツ"
    ],
    "kana": "パンツ",
    "alternateReadings": [],
    "romaji": [
      "pantsu"
    ],
    "meanings": [
      "underpants",
      "pants or trousers depending on context"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21195,
    "source": "g1",
    "note": "Usually underwear in everyday Japanese; trousers is also used, especially in clothing shops. ズボン is the clearer general trousers word for beginners."
  },
  {
    "id": "vocab-tebukuro",
    "expression": "手袋",
    "alternatives": [],
    "segments": [
      {
        "base": "手袋",
        "reading": "てぶくろ"
      }
    ],
    "kana": "てぶくろ",
    "alternateReadings": [],
    "romaji": [
      "tebukuro"
    ],
    "meanings": [
      "gloves"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21196,
    "source": "g1"
  },
  {
    "id": "vocab-pinku",
    "expression": "ピンク",
    "alternatives": [],
    "segments": [
      "ピンク"
    ],
    "kana": "ピンク",
    "alternateReadings": [],
    "romaji": [
      "pinku"
    ],
    "meanings": [
      "pink"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21197,
    "source": "g1"
  },
  {
    "id": "vocab-murasaki",
    "expression": "紫",
    "alternatives": [],
    "segments": [
      {
        "base": "紫",
        "reading": "むらさき"
      }
    ],
    "kana": "むらさき",
    "alternateReadings": [],
    "romaji": [
      "murasaki"
    ],
    "meanings": [
      "purple"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21198,
    "source": "g1"
  },
  {
    "id": "vocab-haiiro",
    "expression": "灰色",
    "alternatives": [],
    "segments": [
      {
        "base": "灰色",
        "reading": "はいいろ"
      }
    ],
    "kana": "はいいろ",
    "alternateReadings": [],
    "romaji": [
      "haiiro"
    ],
    "meanings": [
      "grey",
      "gray"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21199,
    "source": "g1"
  },
  {
    "id": "vocab-mizuiro",
    "expression": "水色",
    "alternatives": [],
    "segments": [
      {
        "base": "水色",
        "reading": "みずいろ"
      }
    ],
    "kana": "みずいろ",
    "alternateReadings": [],
    "romaji": [
      "mizuiro"
    ],
    "meanings": [
      "light blue"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21200,
    "source": "g1"
  },
  {
    "id": "vocab-kiniro",
    "expression": "金色",
    "alternatives": [],
    "segments": [
      {
        "base": "金色",
        "reading": "きんいろ"
      }
    ],
    "kana": "きんいろ",
    "alternateReadings": [],
    "romaji": [
      "kin'iro"
    ],
    "meanings": [
      "gold colour"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21201,
    "source": "g1"
  },
  {
    "id": "vocab-giniro",
    "expression": "銀色",
    "alternatives": [],
    "segments": [
      {
        "base": "銀色",
        "reading": "ぎんいろ"
      }
    ],
    "kana": "ぎんいろ",
    "alternateReadings": [],
    "romaji": [
      "gin'iro"
    ],
    "meanings": [
      "silver colour"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21202,
    "source": "g1"
  },
  {
    "id": "vocab-chairoi",
    "expression": "茶色い",
    "alternatives": [],
    "segments": [
      {
        "base": "茶色い",
        "reading": "ちゃいろい"
      }
    ],
    "kana": "ちゃいろい",
    "alternateReadings": [],
    "romaji": [
      "chairoi"
    ],
    "meanings": [
      "brown"
    ],
    "partOfSpeech": "い-adjective",
    "categoryIds": [
      "i-adjectives"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21203,
    "source": "g1"
  },
  {
    "id": "vocab-guriin",
    "expression": "グリーン",
    "alternatives": [],
    "segments": [
      "グリーン"
    ],
    "kana": "グリーン",
    "alternateReadings": [],
    "romaji": [
      "guriin"
    ],
    "meanings": [
      "green"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21204,
    "source": "g1"
  },
  {
    "id": "vocab-guree",
    "expression": "グレー",
    "alternatives": [],
    "segments": [
      "グレー"
    ],
    "kana": "グレー",
    "alternateReadings": [],
    "romaji": [
      "guree"
    ],
    "meanings": [
      "grey",
      "gray"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21205,
    "source": "g1"
  },
  {
    "id": "vocab-goorudo",
    "expression": "ゴールド",
    "alternatives": [],
    "segments": [
      "ゴールド"
    ],
    "kana": "ゴールド",
    "alternateReadings": [],
    "romaji": [
      "goorudo"
    ],
    "meanings": [
      "gold",
      "gold colour"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21206,
    "source": "g1"
  },
  {
    "id": "vocab-shirubaa",
    "expression": "シルバー",
    "alternatives": [],
    "segments": [
      "シルバー"
    ],
    "kana": "シルバー",
    "alternateReadings": [],
    "romaji": [
      "shirubaa"
    ],
    "meanings": [
      "silver",
      "silver colour"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21207,
    "source": "g1"
  },
  {
    "id": "vocab-shirokuro",
    "expression": "白黒",
    "alternatives": [],
    "segments": [
      {
        "base": "白黒",
        "reading": "しろくろ"
      }
    ],
    "kana": "しろくろ",
    "alternateReadings": [],
    "romaji": [
      "shirokuro"
    ],
    "meanings": [
      "black and white"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21208,
    "source": "g1"
  },
  {
    "id": "vocab-ruumumeeto",
    "expression": "ルームメート",
    "alternatives": [
      "ルームメイト"
    ],
    "segments": [
      "ルームメート"
    ],
    "kana": "ルームメート",
    "alternateReadings": [
      "ルームメイト"
    ],
    "romaji": [
      "ruumumeeto",
      "ruumumeito"
    ],
    "meanings": [
      "roommate"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21209,
    "source": "g1"
  },
  {
    "id": "vocab-hoomusutei",
    "expression": "ホームステイ",
    "alternatives": [],
    "segments": [
      "ホームステイ"
    ],
    "kana": "ホームステイ",
    "alternateReadings": [],
    "romaji": [
      "hoomusutei"
    ],
    "meanings": [
      "homestay",
      "staying with a local family"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21210,
    "source": "g1"
  },
  {
    "id": "vocab-hosutofamirii",
    "expression": "ホストファミリー",
    "alternatives": [],
    "segments": [
      "ホストファミリー"
    ],
    "kana": "ホストファミリー",
    "alternateReadings": [],
    "romaji": [
      "hosutofamirii"
    ],
    "meanings": [
      "host family"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21211,
    "source": "g1"
  },
  {
    "id": "vocab-omocha",
    "expression": "おもちゃ",
    "alternatives": [],
    "segments": [
      "おもちゃ"
    ],
    "kana": "おもちゃ",
    "alternateReadings": [],
    "romaji": [
      "omocha"
    ],
    "meanings": [
      "toy"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21212,
    "source": "g1"
  },
  {
    "id": "vocab-kimeru",
    "expression": "決める",
    "alternatives": [],
    "segments": [
      {
        "base": "決める",
        "reading": "きめる"
      }
    ],
    "kana": "きめる",
    "alternateReadings": [],
    "romaji": [
      "kimeru"
    ],
    "meanings": [
      "to decide something"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21213,
    "source": "g1"
  },
  {
    "id": "vocab-kenkasuru",
    "expression": "けんかする",
    "alternatives": [],
    "segments": [
      "けんかする"
    ],
    "kana": "けんかする",
    "alternateReadings": [],
    "romaji": [
      "kenkasuru"
    ],
    "meanings": [
      "to quarrel",
      "to have a fight"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21214,
    "source": "g1"
  },
  {
    "id": "vocab-usowotsuku",
    "expression": "うそをつく",
    "alternatives": [
      "嘘をつく"
    ],
    "segments": [
      "うそをつく"
    ],
    "kana": "うそをつく",
    "alternateReadings": [],
    "romaji": [
      "usowotsuku"
    ],
    "meanings": [
      "to tell a lie"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21215,
    "source": "g1"
  },
  {
    "id": "vocab-jirojiromiru",
    "expression": "じろじろ見る",
    "alternatives": [],
    "segments": [
      {
        "base": "じろじろ見る",
        "reading": "じろじろみる"
      }
    ],
    "kana": "じろじろみる",
    "alternateReadings": [],
    "romaji": [
      "jirojiromiru"
    ],
    "meanings": [
      "to stare at someone or something"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21216,
    "source": "g1"
  },
  {
    "id": "vocab-wakareru",
    "expression": "別れる",
    "alternatives": [],
    "segments": [
      {
        "base": "別れる",
        "reading": "わかれる"
      }
    ],
    "kana": "わかれる",
    "alternateReadings": [],
    "romaji": [
      "wakareru"
    ],
    "meanings": [
      "to part",
      "to separate",
      "to end a relationship"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21217,
    "source": "g1"
  },
  {
    "id": "vocab-tokorode",
    "expression": "ところで",
    "alternatives": [],
    "segments": [
      "ところで"
    ],
    "kana": "ところで",
    "alternateReadings": [],
    "romaji": [
      "tokorode"
    ],
    "meanings": [
      "by the way"
    ],
    "partOfSpeech": "Conjunction",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21218,
    "source": "g1"
  },
  {
    "id": "vocab-betsuni",
    "expression": "別に",
    "alternatives": [],
    "segments": [
      {
        "base": "別に",
        "reading": "べつに"
      }
    ],
    "kana": "べつに",
    "alternateReadings": [],
    "romaji": [
      "betsuni"
    ],
    "meanings": [
      "not particularly",
      "not really with a negative"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21219,
    "source": "g1"
  },
  {
    "id": "vocab-zehi",
    "expression": "是非",
    "alternatives": [],
    "segments": [
      {
        "base": "是非",
        "reading": "ぜひ"
      }
    ],
    "kana": "ぜひ",
    "alternateReadings": [],
    "romaji": [
      "zehi"
    ],
    "meanings": [
      "by all means",
      "definitely"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21220,
    "source": "g1"
  },
  {
    "id": "vocab-sugoku",
    "expression": "すごく",
    "alternatives": [],
    "segments": [
      "すごく"
    ],
    "kana": "すごく",
    "alternateReadings": [],
    "romaji": [
      "sugoku"
    ],
    "meanings": [
      "very",
      "extremely"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21221,
    "source": "g1"
  },
  {
    "id": "vocab-tatoeba",
    "expression": "例えば",
    "alternatives": [],
    "segments": [
      {
        "base": "例えば",
        "reading": "たとえば"
      }
    ],
    "kana": "たとえば",
    "alternateReadings": [],
    "romaji": [
      "tatoeba"
    ],
    "meanings": [
      "for example"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21222,
    "source": "g1"
  },
  {
    "id": "vocab-yokattara",
    "expression": "よかったら",
    "alternatives": [],
    "segments": [
      "よかったら"
    ],
    "kana": "よかったら",
    "alternateReadings": [],
    "romaji": [
      "yokattara"
    ],
    "meanings": [
      "if you like",
      "if it is convenient"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21223,
    "source": "g1"
  },
  {
    "id": "vocab-kekkoudesu",
    "expression": "結構です",
    "alternatives": [],
    "segments": [
      {
        "base": "結構です",
        "reading": "けっこうです"
      }
    ],
    "kana": "けっこうです",
    "alternateReadings": [],
    "romaji": [
      "kekkoudesu"
    ],
    "meanings": [
      "that is fine",
      "no thank you depending on context"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21224,
    "source": "g1"
  },
  {
    "id": "vocab-hontoudesuka",
    "expression": "本当ですか",
    "alternatives": [],
    "segments": [
      {
        "base": "本当ですか",
        "reading": "ほんとうですか"
      }
    ],
    "kana": "ほんとうですか",
    "alternateReadings": [],
    "romaji": [
      "hontoudesuka"
    ],
    "meanings": [
      "really?",
      "is that true?"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21225,
    "source": "g1"
  },
  {
    "id": "vocab-zannendesune",
    "expression": "残念ですね",
    "alternatives": [],
    "segments": [
      {
        "base": "残念ですね",
        "reading": "ざんねんですね"
      }
    ],
    "kana": "ざんねんですね",
    "alternateReadings": [],
    "romaji": [
      "zannendesune"
    ],
    "meanings": [
      "that is a shame",
      "that is too bad"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21226,
    "source": "g1"
  },
  {
    "id": "vocab-kanpai",
    "expression": "乾杯",
    "alternatives": [],
    "segments": [
      {
        "base": "乾杯",
        "reading": "かんぱい"
      }
    ],
    "kana": "かんぱい",
    "alternateReadings": [],
    "romaji": [
      "kanpai"
    ],
    "meanings": [
      "cheers as a toast"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21227,
    "source": "g1"
  },
  {
    "id": "vocab-maamaa",
    "expression": "まあまあ",
    "alternatives": [],
    "segments": [
      "まあまあ"
    ],
    "kana": "まあまあ",
    "alternateReadings": [],
    "romaji": [
      "maamaa"
    ],
    "meanings": [
      "so so",
      "fairly good"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21228,
    "source": "g1"
  },
  {
    "id": "vocab-hisashiburi",
    "expression": "久しぶり",
    "alternatives": [],
    "segments": [
      {
        "base": "久しぶり",
        "reading": "ひさしぶり"
      }
    ],
    "kana": "ひさしぶり",
    "alternateReadings": [],
    "romaji": [
      "hisashiburi"
    ],
    "meanings": [
      "a long time since the last occasion"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21229,
    "source": "g1"
  },
  {
    "id": "vocab-ryokousuru",
    "expression": "旅行する",
    "alternatives": [],
    "segments": [
      {
        "base": "旅行する",
        "reading": "りょこうする"
      }
    ],
    "kana": "りょこうする",
    "alternateReadings": [],
    "romaji": [
      "ryokousuru"
    ],
    "meanings": [
      "to travel"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21231,
    "source": "g1"
  },
  {
    "id": "vocab-ryuugakusuru",
    "expression": "留学する",
    "alternatives": [],
    "segments": [
      {
        "base": "留学する",
        "reading": "りゅうがくする"
      }
    ],
    "kana": "りゅうがくする",
    "alternateReadings": [],
    "romaji": [
      "ryuugakusuru"
    ],
    "meanings": [
      "to study abroad"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21232,
    "source": "g1"
  },
  {
    "id": "vocab-shoukaisuru",
    "expression": "紹介する",
    "alternatives": [],
    "segments": [
      {
        "base": "紹介する",
        "reading": "しょうかいする"
      }
    ],
    "kana": "しょうかいする",
    "alternateReadings": [],
    "romaji": [
      "shoukaisuru"
    ],
    "meanings": [
      "to introduce someone or something"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21233,
    "source": "g1"
  },
  {
    "id": "vocab-odoru",
    "expression": "踊る",
    "alternatives": [],
    "segments": [
      {
        "base": "踊る",
        "reading": "おどる"
      }
    ],
    "kana": "おどる",
    "alternateReadings": [],
    "romaji": [
      "odoru"
    ],
    "meanings": [
      "to dance"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21234,
    "source": "g1"
  },
  {
    "id": "vocab-kau",
    "expression": "飼う",
    "alternatives": [],
    "segments": [
      {
        "base": "飼う",
        "reading": "かう"
      }
    ],
    "kana": "かう",
    "alternateReadings": [],
    "romaji": [
      "kau"
    ],
    "meanings": [
      "to keep an animal",
      "to have a pet"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21235,
    "source": "g1"
  },
  {
    "id": "vocab-yameru",
    "expression": "やめる",
    "alternatives": [],
    "segments": [
      "やめる"
    ],
    "kana": "やめる",
    "alternateReadings": [],
    "romaji": [
      "yameru"
    ],
    "meanings": [
      "to stop doing something",
      "to quit"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21236,
    "source": "g1"
  },
  {
    "id": "vocab-saboru",
    "expression": "サボる",
    "alternatives": [],
    "segments": [
      "サボる"
    ],
    "kana": "サボる",
    "alternateReadings": [],
    "romaji": [
      "saboru"
    ],
    "meanings": [
      "to skip class or work",
      "to shirk"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21237,
    "source": "g1"
  },
  {
    "id": "vocab-shiai",
    "expression": "試合",
    "alternatives": [],
    "segments": [
      {
        "base": "試合",
        "reading": "しあい"
      }
    ],
    "kana": "しあい",
    "alternateReadings": [],
    "romaji": [
      "shiai"
    ],
    "meanings": [
      "sports match",
      "game"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21238,
    "source": "g1"
  },
  {
    "id": "vocab-kabuki",
    "expression": "歌舞伎",
    "alternatives": [],
    "segments": [
      {
        "base": "歌舞伎",
        "reading": "かぶき"
      }
    ],
    "kana": "かぶき",
    "alternateReadings": [],
    "romaji": [
      "kabuki"
    ],
    "meanings": [
      "kabuki theatre"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21239,
    "source": "g1"
  },
  {
    "id": "vocab-kadou",
    "expression": "華道",
    "alternatives": [],
    "segments": [
      {
        "base": "華道",
        "reading": "かどう"
      }
    ],
    "kana": "かどう",
    "alternateReadings": [],
    "romaji": [
      "kadou"
    ],
    "meanings": [
      "Japanese flower arranging"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21240,
    "source": "g1"
  },
  {
    "id": "vocab-sadou",
    "expression": "茶道",
    "alternatives": [],
    "segments": [
      {
        "base": "茶道",
        "reading": "さどう"
      }
    ],
    "kana": "さどう",
    "alternateReadings": [
      "ちゃどう"
    ],
    "romaji": [
      "sadou",
      "chadou"
    ],
    "meanings": [
      "Japanese tea ceremony"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21241,
    "source": "g1"
  },
  {
    "id": "vocab-kendou",
    "expression": "剣道",
    "alternatives": [],
    "segments": [
      {
        "base": "剣道",
        "reading": "けんどう"
      }
    ],
    "kana": "けんどう",
    "alternateReadings": [],
    "romaji": [
      "kendou"
    ],
    "meanings": [
      "kendo",
      "Japanese fencing"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21242,
    "source": "g1"
  },
  {
    "id": "vocab-sumou",
    "expression": "相撲",
    "alternatives": [],
    "segments": [
      {
        "base": "相撲",
        "reading": "すもう"
      }
    ],
    "kana": "すもう",
    "alternateReadings": [],
    "romaji": [
      "sumou"
    ],
    "meanings": [
      "sumo wrestling"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21243,
    "source": "g1"
  },
  {
    "id": "vocab-nou",
    "expression": "能",
    "alternatives": [],
    "segments": [
      {
        "base": "能",
        "reading": "のう"
      }
    ],
    "kana": "のう",
    "alternateReadings": [],
    "romaji": [
      "nou"
    ],
    "meanings": [
      "noh theatre"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21244,
    "source": "g1"
  },
  {
    "id": "vocab-bunraku",
    "expression": "文楽",
    "alternatives": [],
    "segments": [
      {
        "base": "文楽",
        "reading": "ぶんらく"
      }
    ],
    "kana": "ぶんらく",
    "alternateReadings": [],
    "romaji": [
      "bunraku"
    ],
    "meanings": [
      "bunraku puppet theatre"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21245,
    "source": "g1"
  },
  {
    "id": "vocab-futoru",
    "expression": "太る",
    "alternatives": [],
    "segments": [
      {
        "base": "太る",
        "reading": "ふとる"
      }
    ],
    "kana": "ふとる",
    "alternateReadings": [],
    "romaji": [
      "futoru"
    ],
    "meanings": [
      "to gain weight"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21246,
    "source": "g1"
  },
  {
    "id": "vocab-yaseru",
    "expression": "やせる",
    "alternatives": [
      "痩せる"
    ],
    "segments": [
      "やせる"
    ],
    "kana": "やせる",
    "alternateReadings": [],
    "romaji": [
      "yaseru"
    ],
    "meanings": [
      "to lose weight",
      "to become thin"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21247,
    "source": "g1"
  },
  {
    "id": "vocab-shusshin",
    "expression": "出身",
    "alternatives": [],
    "segments": [
      {
        "base": "出身",
        "reading": "しゅっしん"
      }
    ],
    "kana": "しゅっしん",
    "alternateReadings": [],
    "romaji": [
      "shusshin"
    ],
    "meanings": [
      "place of origin",
      "where someone is from"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21248,
    "source": "g1"
  },
  {
    "id": "vocab-seikatsu",
    "expression": "生活",
    "alternatives": [],
    "segments": [
      {
        "base": "生活",
        "reading": "せいかつ"
      }
    ],
    "kana": "せいかつ",
    "alternateReadings": [],
    "romaji": [
      "seikatsu"
    ],
    "meanings": [
      "everyday life",
      "living"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21249,
    "source": "g1"
  },
  {
    "id": "vocab-sekai",
    "expression": "世界",
    "alternatives": [],
    "segments": [
      {
        "base": "世界",
        "reading": "せかい"
      }
    ],
    "kana": "せかい",
    "alternateReadings": [],
    "romaji": [
      "sekai"
    ],
    "meanings": [
      "world"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21250,
    "source": "g1"
  },
  {
    "id": "vocab-konogoro",
    "expression": "このごろ",
    "alternatives": [],
    "segments": [
      "このごろ"
    ],
    "kana": "このごろ",
    "alternateReadings": [],
    "romaji": [
      "konogoro"
    ],
    "meanings": [
      "these days",
      "recently"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21251,
    "source": "g1"
  },
  {
    "id": "vocab-kondo",
    "expression": "今度",
    "alternatives": [],
    "segments": [
      {
        "base": "今度",
        "reading": "こんど"
      }
    ],
    "kana": "こんど",
    "alternateReadings": [],
    "romaji": [
      "kondo"
    ],
    "meanings": [
      "this occasion",
      "next occasion"
    ],
    "partOfSpeech": "Time expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21252,
    "source": "g1"
  },
  {
    "id": "vocab-oi",
    "expression": "老い",
    "alternatives": [],
    "segments": [
      {
        "base": "老い",
        "reading": "おい"
      }
    ],
    "kana": "おい",
    "alternateReadings": [],
    "romaji": [
      "oi"
    ],
    "meanings": [
      "old age",
      "ageing"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21332,
    "source": "g1"
  },
  {
    "id": "vocab-osokunaru",
    "expression": "遅くなる",
    "alternatives": [],
    "segments": [
      {
        "base": "遅くなる",
        "reading": "おそくなる"
      }
    ],
    "kana": "おそくなる",
    "alternateReadings": [],
    "romaji": [
      "osokunaru"
    ],
    "meanings": [
      "to become late",
      "to get late"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21333,
    "source": "g1"
  },
  {
    "id": "vocab-infuruenza",
    "expression": "インフルエンザ",
    "alternatives": [],
    "segments": [
      "インフルエンザ"
    ],
    "kana": "インフルエンザ",
    "alternateReadings": [],
    "romaji": [
      "infuruenza"
    ],
    "meanings": [
      "influenza",
      "flu"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21253,
    "source": "g1",
    "note": "The specific illness influenza. 風邪 is taught as a common cold; do not assume the two are interchangeable."
  },
  {
    "id": "vocab-arerugii",
    "expression": "アレルギー",
    "alternatives": [],
    "segments": [
      "アレルギー"
    ],
    "kana": "アレルギー",
    "alternateReadings": [],
    "romaji": [
      "arerugii"
    ],
    "meanings": [
      "allergy"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21254,
    "source": "g1"
  },
  {
    "id": "vocab-seki",
    "expression": "せき",
    "alternatives": [
      "咳"
    ],
    "segments": [
      "せき"
    ],
    "kana": "せき",
    "alternateReadings": [],
    "romaji": [
      "seki"
    ],
    "meanings": [
      "cough"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21255,
    "source": "g1"
  },
  {
    "id": "vocab-nodo",
    "expression": "のど",
    "alternatives": [
      "喉"
    ],
    "segments": [
      "のど"
    ],
    "kana": "のど",
    "alternateReadings": [],
    "romaji": [
      "nodo"
    ],
    "meanings": [
      "throat"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21256,
    "source": "g1"
  },
  {
    "id": "vocab-netsu",
    "expression": "熱",
    "alternatives": [],
    "segments": [
      {
        "base": "熱",
        "reading": "ねつ"
      }
    ],
    "kana": "ねつ",
    "alternateReadings": [],
    "romaji": [
      "netsu"
    ],
    "meanings": [
      "fever",
      "heat"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21257,
    "source": "g1"
  },
  {
    "id": "vocab-kega",
    "expression": "けが",
    "alternatives": [
      "怪我"
    ],
    "segments": [
      "けが"
    ],
    "kana": "けが",
    "alternateReadings": [],
    "romaji": [
      "kega"
    ],
    "meanings": [
      "injury"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21258,
    "source": "g1"
  },
  {
    "id": "vocab-futsukayoi",
    "expression": "二日酔い",
    "alternatives": [],
    "segments": [
      {
        "base": "二日酔い",
        "reading": "ふつかよい"
      }
    ],
    "kana": "ふつかよい",
    "alternateReadings": [],
    "romaji": [
      "futsukayoi"
    ],
    "meanings": [
      "hangover"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21259,
    "source": "g1"
  },
  {
    "id": "vocab-hoomushikku",
    "expression": "ホームシック",
    "alternatives": [],
    "segments": [
      "ホームシック"
    ],
    "kana": "ホームシック",
    "alternateReadings": [],
    "romaji": [
      "hoomushikku"
    ],
    "meanings": [
      "homesickness"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21260,
    "source": "g1"
  },
  {
    "id": "vocab-odaijini",
    "expression": "お大事に",
    "alternatives": [],
    "segments": [
      {
        "base": "お大事に",
        "reading": "おだいじに"
      }
    ],
    "kana": "おだいじに",
    "alternateReadings": [],
    "romaji": [
      "odaijini"
    ],
    "meanings": [
      "get well soon",
      "take care said to an ill person"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21261,
    "source": "g1"
  },
  {
    "id": "vocab-tsumori",
    "expression": "つもり",
    "alternatives": [],
    "segments": [
      "つもり"
    ],
    "kana": "つもり",
    "alternateReadings": [],
    "romaji": [
      "tsumori"
    ],
    "meanings": [
      "intention",
      "plan"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21262,
    "source": "g1"
  },
  {
    "id": "vocab-shourai",
    "expression": "将来",
    "alternatives": [],
    "segments": [
      {
        "base": "将来",
        "reading": "しょうらい"
      }
    ],
    "kana": "しょうらい",
    "alternateReadings": [],
    "romaji": [
      "shourai"
    ],
    "meanings": [
      "future",
      "one's future"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21263,
    "source": "g1"
  },
  {
    "id": "vocab-youji",
    "expression": "用事",
    "alternatives": [],
    "segments": [
      {
        "base": "用事",
        "reading": "ようじ"
      }
    ],
    "kana": "ようじ",
    "alternateReadings": [],
    "romaji": [
      "youji"
    ],
    "meanings": [
      "business to attend to",
      "an errand"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21264,
    "source": "g1"
  },
  {
    "id": "vocab-tsugougawarui",
    "expression": "都合が悪い",
    "alternatives": [],
    "segments": [
      {
        "base": "都合が悪い",
        "reading": "つごうがわるい"
      }
    ],
    "kana": "つごうがわるい",
    "alternateReadings": [],
    "romaji": [
      "tsugougawarui"
    ],
    "meanings": [
      "inconvenient",
      "not suitable for one's schedule"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21265,
    "source": "g1"
  },
  {
    "id": "vocab-dekirudake",
    "expression": "できるだけ",
    "alternatives": [],
    "segments": [
      "できるだけ"
    ],
    "kana": "できるだけ",
    "alternateReadings": [],
    "romaji": [
      "dekirudake"
    ],
    "meanings": [
      "as much as possible"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21266,
    "source": "g1"
  },
  {
    "id": "vocab-mousugu",
    "expression": "もうすぐ",
    "alternatives": [],
    "segments": [
      "もうすぐ"
    ],
    "kana": "もうすぐ",
    "alternateReadings": [],
    "romaji": [
      "mousugu"
    ],
    "meanings": [
      "very soon",
      "before long"
    ],
    "partOfSpeech": "Adverb",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21267,
    "source": "g1"
  },
  {
    "id": "vocab-kinchousuru",
    "expression": "緊張する",
    "alternatives": [],
    "segments": [
      {
        "base": "緊張する",
        "reading": "きんちょうする"
      }
    ],
    "kana": "きんちょうする",
    "alternateReadings": [],
    "romaji": [
      "kinchousuru"
    ],
    "meanings": [
      "to feel nervous",
      "to become tense"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21268,
    "source": "g1"
  },
  {
    "id": "vocab-shinpaisuru",
    "expression": "心配する",
    "alternatives": [],
    "segments": [
      {
        "base": "心配する",
        "reading": "しんぱいする"
      }
    ],
    "kana": "しんぱいする",
    "alternateReadings": [],
    "romaji": [
      "shinpaisuru"
    ],
    "meanings": [
      "to worry"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21269,
    "source": "g1"
  },
  {
    "id": "vocab-chikokusuru",
    "expression": "遅刻する",
    "alternatives": [],
    "segments": [
      {
        "base": "遅刻する",
        "reading": "ちこくする"
      }
    ],
    "kana": "ちこくする",
    "alternateReadings": [],
    "romaji": [
      "chikokusuru"
    ],
    "meanings": [
      "to be late for a scheduled event"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21270,
    "source": "g1"
  },
  {
    "id": "vocab-daiettosuru",
    "expression": "ダイエットする",
    "alternatives": [],
    "segments": [
      "ダイエットする"
    ],
    "kana": "ダイエットする",
    "alternateReadings": [],
    "romaji": [
      "daiettosuru"
    ],
    "meanings": [
      "to diet",
      "to follow a diet"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21271,
    "source": "g1"
  },
  {
    "id": "vocab-taionkei",
    "expression": "体温計",
    "alternatives": [],
    "segments": [
      {
        "base": "体温計",
        "reading": "たいおんけい"
      }
    ],
    "kana": "たいおんけい",
    "alternateReadings": [],
    "romaji": [
      "taionkei"
    ],
    "meanings": [
      "thermometer for body temperature"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21272,
    "source": "g1"
  },
  {
    "id": "vocab-chuusha",
    "expression": "注射",
    "alternatives": [],
    "segments": [
      {
        "base": "注射",
        "reading": "ちゅうしゃ"
      }
    ],
    "kana": "ちゅうしゃ",
    "alternateReadings": [],
    "romaji": [
      "chuusha"
    ],
    "meanings": [
      "injection"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21273,
    "source": "g1"
  },
  {
    "id": "vocab-shujutsu",
    "expression": "手術",
    "alternatives": [],
    "segments": [
      {
        "base": "手術",
        "reading": "しゅじゅつ"
      }
    ],
    "kana": "しゅじゅつ",
    "alternateReadings": [],
    "romaji": [
      "shujutsu"
    ],
    "meanings": [
      "surgical operation"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21274,
    "source": "g1"
  },
  {
    "id": "vocab-rentogen",
    "expression": "レントゲン",
    "alternatives": [],
    "segments": [
      "レントゲン"
    ],
    "kana": "レントゲン",
    "alternateReadings": [],
    "romaji": [
      "rentogen"
    ],
    "meanings": [
      "X ray imaging",
      "X ray"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21275,
    "source": "g1"
  },
  {
    "id": "vocab-kouseibusshitsu",
    "expression": "抗生物質",
    "alternatives": [],
    "segments": [
      {
        "base": "抗生物質",
        "reading": "こうせいぶっしつ"
      }
    ],
    "kana": "こうせいぶっしつ",
    "alternateReadings": [],
    "romaji": [
      "kouseibusshitsu"
    ],
    "meanings": [
      "antibiotic"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21276,
    "source": "g1"
  },
  {
    "id": "vocab-tenteki",
    "expression": "点滴",
    "alternatives": [],
    "segments": [
      {
        "base": "点滴",
        "reading": "てんてき"
      }
    ],
    "kana": "てんてき",
    "alternateReadings": [],
    "romaji": [
      "tenteki"
    ],
    "meanings": [
      "intravenous drip",
      "IV drip"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21277,
    "source": "g1"
  },
  {
    "id": "vocab-hoken",
    "expression": "保険",
    "alternatives": [],
    "segments": [
      {
        "base": "保険",
        "reading": "ほけん"
      }
    ],
    "kana": "ほけん",
    "alternateReadings": [],
    "romaji": [
      "hoken"
    ],
    "meanings": [
      "insurance"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21278,
    "source": "g1"
  },
  {
    "id": "vocab-naikai",
    "expression": "内科医",
    "alternatives": [],
    "segments": [
      {
        "base": "内科医",
        "reading": "ないかい"
      }
    ],
    "kana": "ないかい",
    "alternateReadings": [],
    "romaji": [
      "naikai"
    ],
    "meanings": [
      "physician specialising in internal medicine"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21279,
    "source": "g1"
  },
  {
    "id": "vocab-gekai",
    "expression": "外科医",
    "alternatives": [],
    "segments": [
      {
        "base": "外科医",
        "reading": "げかい"
      }
    ],
    "kana": "げかい",
    "alternateReadings": [],
    "romaji": [
      "gekai"
    ],
    "meanings": [
      "surgeon"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21280,
    "source": "g1"
  },
  {
    "id": "vocab-shikai",
    "expression": "歯科医",
    "alternatives": [],
    "segments": [
      {
        "base": "歯科医",
        "reading": "しかい"
      }
    ],
    "kana": "しかい",
    "alternateReadings": [],
    "romaji": [
      "shikai"
    ],
    "meanings": [
      "dentist"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21281,
    "source": "g1"
  },
  {
    "id": "vocab-gankai",
    "expression": "眼科医",
    "alternatives": [],
    "segments": [
      {
        "base": "眼科医",
        "reading": "がんかい"
      }
    ],
    "kana": "がんかい",
    "alternateReadings": [],
    "romaji": [
      "gankai"
    ],
    "meanings": [
      "eye doctor",
      "ophthalmologist"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21282,
    "source": "g1"
  },
  {
    "id": "vocab-meisha",
    "expression": "目医者",
    "alternatives": [],
    "segments": [
      {
        "base": "目医者",
        "reading": "めいしゃ"
      }
    ],
    "kana": "めいしゃ",
    "alternateReadings": [],
    "romaji": [
      "meisha"
    ],
    "meanings": [
      "eye doctor"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21283,
    "source": "g1"
  },
  {
    "id": "vocab-jibikai",
    "expression": "耳鼻科医",
    "alternatives": [],
    "segments": [
      {
        "base": "耳鼻科医",
        "reading": "じびかい"
      }
    ],
    "kana": "じびかい",
    "alternateReadings": [],
    "romaji": [
      "jibikai"
    ],
    "meanings": [
      "ear nose and throat specialist"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21284,
    "source": "g1"
  },
  {
    "id": "vocab-hifukai",
    "expression": "皮膚科医",
    "alternatives": [],
    "segments": [
      {
        "base": "皮膚科医",
        "reading": "ひふかい"
      }
    ],
    "kana": "ひふかい",
    "alternateReadings": [],
    "romaji": [
      "hifukai"
    ],
    "meanings": [
      "dermatologist",
      "skin specialist"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21285,
    "source": "g1"
  },
  {
    "id": "vocab-seikeigekai",
    "expression": "整形外科医",
    "alternatives": [],
    "segments": [
      {
        "base": "整形外科医",
        "reading": "せいけいげかい"
      }
    ],
    "kana": "せいけいげかい",
    "alternateReadings": [],
    "romaji": [
      "seikeigekai"
    ],
    "meanings": [
      "orthopaedic surgeon"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21286,
    "source": "g1"
  },
  {
    "id": "vocab-sanfujinkai",
    "expression": "産婦人科医",
    "alternatives": [],
    "segments": [
      {
        "base": "産婦人科医",
        "reading": "さんふじんかい"
      }
    ],
    "kana": "さんふじんかい",
    "alternateReadings": [],
    "romaji": [
      "sanfujinkai"
    ],
    "meanings": [
      "obstetrician and gynaecologist"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21287,
    "source": "g1"
  },
  {
    "id": "vocab-kion",
    "expression": "気温",
    "alternatives": [],
    "segments": [
      {
        "base": "気温",
        "reading": "きおん"
      }
    ],
    "kana": "きおん",
    "alternateReadings": [],
    "romaji": [
      "kion"
    ],
    "meanings": [
      "air temperature",
      "outdoor temperature"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21288,
    "source": "g1"
  },
  {
    "id": "vocab-tenkiyohou",
    "expression": "天気予報",
    "alternatives": [],
    "segments": [
      {
        "base": "天気予報",
        "reading": "てんきよほう"
      }
    ],
    "kana": "てんきよほう",
    "alternateReadings": [],
    "romaji": [
      "tenkiyohou"
    ],
    "meanings": [
      "weather forecast"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21289,
    "source": "g1"
  },
  {
    "id": "vocab-kuuki",
    "expression": "空気",
    "alternatives": [],
    "segments": [
      {
        "base": "空気",
        "reading": "くうき"
      }
    ],
    "kana": "くうき",
    "alternateReadings": [],
    "romaji": [
      "kuuki"
    ],
    "meanings": [
      "air"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21290,
    "source": "g1"
  },
  {
    "id": "vocab-kami",
    "expression": "髪",
    "alternatives": [],
    "segments": [
      {
        "base": "髪",
        "reading": "かみ"
      }
    ],
    "kana": "かみ",
    "alternateReadings": [],
    "romaji": [
      "kami"
    ],
    "meanings": [
      "hair on the head"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "people-family"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21291,
    "source": "g1"
  },
  {
    "id": "vocab-kata",
    "expression": "肩",
    "alternatives": [],
    "segments": [
      {
        "base": "肩",
        "reading": "かた"
      }
    ],
    "kana": "かた",
    "alternateReadings": [],
    "romaji": [
      "kata"
    ],
    "meanings": [
      "shoulder"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "people-family"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21292,
    "source": "g1"
  },
  {
    "id": "vocab-kubi",
    "expression": "首",
    "alternatives": [],
    "segments": [
      {
        "base": "首",
        "reading": "くび"
      }
    ],
    "kana": "くび",
    "alternateReadings": [],
    "romaji": [
      "kubi"
    ],
    "meanings": [
      "neck"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "people-family"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21293,
    "source": "g1"
  },
  {
    "id": "vocab-senaka",
    "expression": "背中",
    "alternatives": [],
    "segments": [
      {
        "base": "背中",
        "reading": "せなか"
      }
    ],
    "kana": "せなか",
    "alternateReadings": [],
    "romaji": [
      "senaka"
    ],
    "meanings": [
      "back of the body"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "people-family"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21294,
    "source": "g1"
  },
  {
    "id": "vocab-oshiri",
    "expression": "お尻",
    "alternatives": [],
    "segments": [
      {
        "base": "お尻",
        "reading": "おしり"
      }
    ],
    "kana": "おしり",
    "alternateReadings": [],
    "romaji": [
      "oshiri"
    ],
    "meanings": [
      "bottom",
      "buttocks"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "people-family"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21295,
    "source": "g1"
  },
  {
    "id": "vocab-mune",
    "expression": "胸",
    "alternatives": [],
    "segments": [
      {
        "base": "胸",
        "reading": "むね"
      }
    ],
    "kana": "むね",
    "alternateReadings": [],
    "romaji": [
      "mune"
    ],
    "meanings": [
      "chest",
      "breast"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "people-family"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21296,
    "source": "g1"
  },
  {
    "id": "vocab-yubi",
    "expression": "指",
    "alternatives": [],
    "segments": [
      {
        "base": "指",
        "reading": "ゆび"
      }
    ],
    "kana": "ゆび",
    "alternateReadings": [],
    "romaji": [
      "yubi"
    ],
    "meanings": [
      "finger",
      "toe"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "people-family"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21297,
    "source": "g1"
  },
  {
    "id": "vocab-mayuge",
    "expression": "眉毛",
    "alternatives": [],
    "segments": [
      {
        "base": "眉毛",
        "reading": "まゆげ"
      }
    ],
    "kana": "まゆげ",
    "alternateReadings": [],
    "romaji": [
      "mayuge"
    ],
    "meanings": [
      "eyebrows"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "people-family"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21298,
    "source": "g1"
  },
  {
    "id": "vocab-kinpatsu",
    "expression": "金髪",
    "alternatives": [],
    "segments": [
      {
        "base": "金髪",
        "reading": "きんぱつ"
      }
    ],
    "kana": "きんぱつ",
    "alternateReadings": [],
    "romaji": [
      "kinpatsu"
    ],
    "meanings": [
      "blond hair"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "people-family"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21299,
    "source": "g1"
  },
  {
    "id": "vocab-kozutsumi",
    "expression": "小包",
    "alternatives": [],
    "segments": [
      {
        "base": "小包",
        "reading": "こづつみ"
      }
    ],
    "kana": "こづつみ",
    "alternateReadings": [],
    "romaji": [
      "kozutsumi"
    ],
    "meanings": [
      "parcel",
      "package"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21300,
    "source": "g1"
  },
  {
    "id": "vocab-koukuubin",
    "expression": "航空便",
    "alternatives": [],
    "segments": [
      {
        "base": "航空便",
        "reading": "こうくうびん"
      }
    ],
    "kana": "こうくうびん",
    "alternateReadings": [],
    "romaji": [
      "koukuubin"
    ],
    "meanings": [
      "airmail",
      "air transport"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21301,
    "source": "g1"
  },
  {
    "id": "vocab-funabin",
    "expression": "船便",
    "alternatives": [],
    "segments": [
      {
        "base": "船便",
        "reading": "ふなびん"
      }
    ],
    "kana": "ふなびん",
    "alternateReadings": [],
    "romaji": [
      "funabin"
    ],
    "meanings": [
      "surface mail",
      "shipping by sea"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21302,
    "source": "g1"
  },
  {
    "id": "vocab-sokutatsu",
    "expression": "速達",
    "alternatives": [],
    "segments": [
      {
        "base": "速達",
        "reading": "そくたつ"
      }
    ],
    "kana": "そくたつ",
    "alternateReadings": [],
    "romaji": [
      "sokutatsu"
    ],
    "meanings": [
      "express delivery"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21303,
    "source": "g1"
  },
  {
    "id": "vocab-kakitome",
    "expression": "書留",
    "alternatives": [],
    "segments": [
      {
        "base": "書留",
        "reading": "かきとめ"
      }
    ],
    "kana": "かきとめ",
    "alternateReadings": [],
    "romaji": [
      "kakitome"
    ],
    "meanings": [
      "registered mail"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21304,
    "source": "g1"
  },
  {
    "id": "vocab-madoguchi",
    "expression": "窓口",
    "alternatives": [],
    "segments": [
      {
        "base": "窓口",
        "reading": "まどぐち"
      }
    ],
    "kana": "まどぐち",
    "alternateReadings": [],
    "romaji": [
      "madoguchi"
    ],
    "meanings": [
      "service counter",
      "ticket window"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      5
    ],
    "sourceIndex": 21305,
    "source": "g1"
  },
  {
    "id": "vocab-hyoujungo",
    "expression": "標準語",
    "alternatives": [],
    "segments": [
      {
        "base": "標準語",
        "reading": "ひょうじゅんご"
      }
    ],
    "kana": "ひょうじゅんご",
    "alternateReadings": [],
    "romaji": [
      "hyoujungo"
    ],
    "meanings": [
      "standard language",
      "standard Japanese"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21306,
    "source": "g1"
  },
  {
    "id": "vocab-hougen",
    "expression": "方言",
    "alternatives": [],
    "segments": [
      {
        "base": "方言",
        "reading": "ほうげん"
      }
    ],
    "kana": "ほうげん",
    "alternateReadings": [],
    "romaji": [
      "hougen"
    ],
    "meanings": [
      "dialect"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21307,
    "source": "g1"
  },
  {
    "id": "vocab-kakko",
    "expression": "かっこ",
    "alternatives": [
      "括弧"
    ],
    "segments": [
      "かっこ"
    ],
    "kana": "かっこ",
    "alternateReadings": [],
    "romaji": [
      "kakko"
    ],
    "meanings": [
      "parentheses",
      "brackets"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21308,
    "source": "g1"
  },
  {
    "id": "vocab-maru",
    "expression": "丸",
    "alternatives": [
      "〇",
      "○"
    ],
    "segments": [
      {
        "base": "丸",
        "reading": "まる"
      }
    ],
    "kana": "まる",
    "alternateReadings": [],
    "romaji": [
      "maru"
    ],
    "meanings": [
      "circle",
      "correct answer mark"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21309,
    "source": "g1"
  },
  {
    "id": "vocab-batsu",
    "expression": "ばつ",
    "alternatives": [
      "×"
    ],
    "segments": [
      "ばつ"
    ],
    "kana": "ばつ",
    "alternateReadings": [],
    "romaji": [
      "batsu"
    ],
    "meanings": [
      "cross mark",
      "incorrect answer mark"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21310,
    "source": "g1"
  },
  {
    "id": "vocab-daika",
    "expression": "第～課",
    "alternatives": [],
    "segments": [
      {
        "base": "第～課",
        "reading": "だい～か"
      }
    ],
    "kana": "だい～か",
    "alternateReadings": [],
    "romaji": [
      "daika"
    ],
    "meanings": [
      "lesson number ..."
    ],
    "partOfSpeech": "Suffix",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      1
    ],
    "sourceIndex": 21344,
    "source": "g1"
  },
  {
    "id": "vocab-ten",
    "expression": "～点",
    "alternatives": [],
    "segments": [
      "～",
      {
        "base": "点",
        "reading": "てん"
      }
    ],
    "kana": "～てん",
    "alternateReadings": [],
    "romaji": [
      "ten"
    ],
    "meanings": [
      "... points in a score"
    ],
    "partOfSpeech": "Suffix",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21345,
    "source": "g1"
  },
  {
    "id": "vocab-gyoume",
    "expression": "～行目",
    "alternatives": [],
    "segments": [
      "～",
      {
        "base": "行目",
        "reading": "ぎょうめ"
      }
    ],
    "kana": "～ぎょうめ",
    "alternateReadings": [],
    "romaji": [
      "gyoume"
    ],
    "meanings": [
      "line number ..."
    ],
    "partOfSpeech": "Suffix",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21346,
    "source": "g1"
  },
  {
    "id": "vocab-renshuu",
    "expression": "練習",
    "alternatives": [],
    "segments": [
      {
        "base": "練習",
        "reading": "れんしゅう"
      }
    ],
    "kana": "れんしゅう",
    "alternateReadings": [],
    "romaji": [
      "renshuu"
    ],
    "meanings": [
      "practice",
      "exercise"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21347,
    "source": "g1"
  },
  {
    "id": "vocab-kataiiikata",
    "expression": "かたい言い方",
    "alternatives": [],
    "segments": [
      {
        "base": "かたい言い方",
        "reading": "かたいいいかた"
      }
    ],
    "kana": "かたいいいかた",
    "alternateReadings": [],
    "romaji": [
      "kataiiikata"
    ],
    "meanings": [
      "formal or bookish wording"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21348,
    "source": "g1"
  },
  {
    "id": "vocab-kudaketaiikata",
    "expression": "くだけた言い方",
    "alternatives": [],
    "segments": [
      {
        "base": "くだけた言い方",
        "reading": "くだけたいいかた"
      }
    ],
    "kana": "くだけたいいかた",
    "alternateReadings": [],
    "romaji": [
      "kudaketaiikata"
    ],
    "meanings": [
      "casual wording",
      "informal wording"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21349,
    "source": "g1"
  },
  {
    "id": "vocab-teineinaiikata",
    "expression": "ていねいな言い方",
    "alternatives": [],
    "segments": [
      {
        "base": "ていねいな言い方",
        "reading": "ていねいないいかた"
      }
    ],
    "kana": "ていねいないいかた",
    "alternateReadings": [],
    "romaji": [
      "teineinaiikata"
    ],
    "meanings": [
      "polite wording"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21350,
    "source": "g1"
  },
  {
    "id": "vocab-aisatsu",
    "expression": "挨拶",
    "alternatives": [],
    "segments": [
      {
        "base": "挨拶",
        "reading": "あいさつ"
      }
    ],
    "kana": "あいさつ",
    "alternateReadings": [],
    "romaji": [
      "aisatsu"
    ],
    "meanings": [
      "greeting"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [],
    "sourceIndex": 21311,
    "source": "g1"
  },
  {
    "id": "vocab-ojigi",
    "expression": "お辞儀",
    "alternatives": [],
    "segments": [
      {
        "base": "お辞儀",
        "reading": "おじぎ"
      }
    ],
    "kana": "おじぎ",
    "alternateReadings": [],
    "romaji": [
      "ojigi"
    ],
    "meanings": [
      "bow",
      "bowing as a greeting or sign of respect"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "core-beginner"
    ],
    "genkiLessons": [],
    "sourceIndex": 21312,
    "source": "g1"
  },
  {
    "id": "vocab-ohayou",
    "expression": "おはよう",
    "alternatives": [],
    "segments": [
      "おはよう"
    ],
    "kana": "おはよう",
    "alternateReadings": [],
    "romaji": [
      "ohayou"
    ],
    "meanings": [
      "good morning in a casual greeting"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [],
    "sourceIndex": 21230,
    "source": "g1"
  },
  {
    "id": "vocab-aida",
    "expression": "間",
    "alternatives": [],
    "segments": [
      {
        "base": "間",
        "reading": "あいだ"
      }
    ],
    "kana": "あいだ",
    "alternateReadings": [],
    "romaji": [
      "aida"
    ],
    "meanings": [
      "between",
      "space between things"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      4
    ],
    "sourceIndex": 21313,
    "source": "g1"
  },
  {
    "id": "vocab-otokonohito",
    "expression": "男の人",
    "alternatives": [],
    "segments": [
      {
        "base": "男の人",
        "reading": "おとこのひと"
      }
    ],
    "kana": "おとこのひと",
    "alternateReadings": [],
    "romaji": [
      "otokonohito"
    ],
    "meanings": [
      "man",
      "adult male person"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21314,
    "source": "g1"
  },
  {
    "id": "vocab-onnanohito",
    "expression": "女の人",
    "alternatives": [],
    "segments": [
      {
        "base": "女の人",
        "reading": "おんなのひと"
      }
    ],
    "kana": "おんなのひと",
    "alternateReadings": [],
    "romaji": [
      "onnanohito"
    ],
    "meanings": [
      "woman",
      "adult female person"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21315,
    "source": "g1"
  },
  {
    "id": "vocab-shiidii",
    "expression": "CD",
    "alternatives": [],
    "segments": [
      "CD"
    ],
    "kana": "シーディー",
    "alternateReadings": [],
    "romaji": [
      "shiidii"
    ],
    "meanings": [
      "compact disc",
      "CD"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21330,
    "source": "g1"
  },
  {
    "id": "vocab-diibuidii",
    "expression": "DVD",
    "alternatives": [],
    "segments": [
      "DVD"
    ],
    "kana": "ディーブイディー",
    "alternateReadings": [],
    "romaji": [
      "diibuidii"
    ],
    "meanings": [
      "digital video disc",
      "DVD"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21331,
    "source": "g1"
  },
  {
    "id": "vocab-kazewohiku",
    "expression": "風邪をひく",
    "alternatives": [],
    "segments": [
      {
        "base": "風邪をひく",
        "reading": "かぜをひく"
      }
    ],
    "kana": "かぜをひく",
    "alternateReadings": [],
    "romaji": [
      "kazewohiku"
    ],
    "meanings": [
      "to catch a cold"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21334,
    "source": "g1"
  },
  {
    "id": "vocab-kusuriwonomu",
    "expression": "薬を飲む",
    "alternatives": [],
    "segments": [
      {
        "base": "薬を飲む",
        "reading": "くすりをのむ"
      }
    ],
    "kana": "くすりをのむ",
    "alternateReadings": [],
    "romaji": [
      "kusuriwonomu"
    ],
    "meanings": [
      "to take medicine"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21335,
    "source": "g1"
  },
  {
    "id": "vocab-genkiganai",
    "expression": "元気がない",
    "alternatives": [],
    "segments": [
      {
        "base": "元気がない",
        "reading": "げんきがない"
      }
    ],
    "kana": "げんきがない",
    "alternateReadings": [],
    "romaji": [
      "genkiganai"
    ],
    "meanings": [
      "not feel well",
      "lack energy"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21336,
    "source": "g1"
  },
  {
    "id": "vocab-netsugaaru",
    "expression": "熱がある",
    "alternatives": [],
    "segments": [
      {
        "base": "熱がある",
        "reading": "ねつがある"
      }
    ],
    "kana": "ねつがある",
    "alternateReadings": [],
    "romaji": [
      "netsugaaru"
    ],
    "meanings": [
      "to have a fever"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21337,
    "source": "g1"
  },
  {
    "id": "vocab-sekigaderu",
    "expression": "せきが出る",
    "alternatives": [],
    "segments": [
      {
        "base": "せきが出る",
        "reading": "せきがでる"
      }
    ],
    "kana": "せきがでる",
    "alternateReadings": [],
    "romaji": [
      "sekigaderu"
    ],
    "meanings": [
      "to cough",
      "to have a cough"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21338,
    "source": "g1"
  },
  {
    "id": "vocab-nodogakawaku",
    "expression": "のどが渇く",
    "alternatives": [],
    "segments": [
      {
        "base": "のどが渇く",
        "reading": "のどがかわく"
      }
    ],
    "kana": "のどがかわく",
    "alternateReadings": [],
    "romaji": [
      "nodogakawaku"
    ],
    "meanings": [
      "to be thirsty",
      "to become thirsty"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21339,
    "source": "g1"
  },
  {
    "id": "vocab-onakagasuku",
    "expression": "おなかがすく",
    "alternatives": [],
    "segments": [
      "おなかがすく"
    ],
    "kana": "おなかがすく",
    "alternateReadings": [],
    "romaji": [
      "onakagasuku"
    ],
    "meanings": [
      "to be hungry",
      "to become hungry"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21340,
    "source": "g1"
  },
  {
    "id": "vocab-kaogaaoi",
    "expression": "顔が青い",
    "alternatives": [],
    "segments": [
      {
        "base": "顔が青い",
        "reading": "かおがあおい"
      }
    ],
    "kana": "かおがあおい",
    "alternateReadings": [],
    "romaji": [
      "kaogaaoi"
    ],
    "meanings": [
      "look pale",
      "have a pale face"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      9
    ],
    "sourceIndex": 21341,
    "source": "g1"
  },
  {
    "id": "vocab-purasu",
    "expression": "プラス",
    "alternatives": [],
    "segments": [
      "プラス"
    ],
    "kana": "プラス",
    "alternateReadings": [],
    "romaji": [
      "purasu"
    ],
    "meanings": [
      "plus",
      "addition"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "numbers-counters"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21342,
    "source": "g1"
  },
  {
    "id": "vocab-mainasu",
    "expression": "マイナス",
    "alternatives": [],
    "segments": [
      "マイナス"
    ],
    "kana": "マイナス",
    "alternateReadings": [],
    "romaji": [
      "mainasu"
    ],
    "meanings": [
      "minus",
      "subtraction"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "numbers-counters"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21343,
    "source": "g1"
  },
  {
    "id": "vocab-de",
    "expression": "～で",
    "alternatives": [],
    "segments": [
      "～で"
    ],
    "kana": "～で",
    "alternateReadings": [],
    "romaji": [
      "de"
    ],
    "meanings": [
      "by ...",
      "with ... as a means or tool"
    ],
    "partOfSpeech": "Particle",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      10
    ],
    "sourceIndex": 21353,
    "source": "g1"
  },
  {
    "id": "vocab-nitsuite",
    "expression": "～について",
    "alternatives": [],
    "segments": [
      "～について"
    ],
    "kana": "～について",
    "alternateReadings": [],
    "romaji": [
      "nitsuite"
    ],
    "meanings": [
      "about ...",
      "concerning ..."
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      8
    ],
    "sourceIndex": 21354,
    "source": "g1"
  },
  {
    "id": "vocab-deshou",
    "expression": "～でしょう",
    "alternatives": [],
    "segments": [
      "～でしょう"
    ],
    "kana": "～でしょう",
    "alternateReadings": [],
    "romaji": [
      "deshou"
    ],
    "meanings": [
      "probably ...",
      "... right? when seeking confirmation"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21355,
    "source": "g1"
  },
  {
    "id": "vocab-kara",
    "expression": "～から",
    "alternatives": [],
    "segments": [
      "～から"
    ],
    "kana": "～から",
    "alternateReadings": [],
    "romaji": [
      "kara"
    ],
    "meanings": [
      "because ...",
      "from ... depending on the pattern"
    ],
    "partOfSpeech": "Particle",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      6
    ],
    "sourceIndex": 21356,
    "source": "g1"
  },
  {
    "id": "vocab-node",
    "expression": "～ので",
    "alternatives": [],
    "segments": [
      "～ので"
    ],
    "kana": "～ので",
    "alternateReadings": [],
    "romaji": [
      "node"
    ],
    "meanings": [
      "because ...",
      "since ..."
    ],
    "partOfSpeech": "Particle",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21357,
    "source": "g1"
  },
  {
    "id": "vocab-ga",
    "expression": "～が",
    "alternatives": [],
    "segments": [
      "～が"
    ],
    "kana": "～が",
    "alternateReadings": [],
    "romaji": [
      "ga"
    ],
    "meanings": [
      "but ... as a sentence connector"
    ],
    "partOfSpeech": "Particle",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21358,
    "source": "g1"
  },
  {
    "id": "vocab-nanimo",
    "expression": "何も",
    "alternatives": [],
    "segments": [
      {
        "base": "何も",
        "reading": "なにも"
      }
    ],
    "kana": "なにも",
    "alternateReadings": [],
    "romaji": [
      "nanimo"
    ],
    "meanings": [
      "nothing",
      "not anything with a negative predicate"
    ],
    "partOfSpeech": "Expression",
    "categoryIds": [
      "other-essentials"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21360,
    "source": "g1"
  },
  {
    "id": "vocab-hi-day",
    "expression": "日",
    "alternatives": [],
    "segments": [
      {
        "base": "日",
        "reading": "ひ"
      }
    ],
    "kana": "ひ",
    "alternateReadings": [],
    "romaji": [
      "hi"
    ],
    "meanings": [
      "day"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns",
      "time-dates"
    ],
    "genkiLessons": [],
    "sourceIndex": 21361,
    "source": "x",
    "note": "ひ means day. Dates and the day counter also use にち or special readings; 火（ひ）means fire."
  },
  {
    "id": "vocab-shumi",
    "expression": "趣味",
    "alternatives": [],
    "segments": [
      {
        "base": "趣味",
        "reading": "しゅみ"
      }
    ],
    "kana": "しゅみ",
    "alternateReadings": [],
    "romaji": [
      "shumi",
      "syumi"
    ],
    "meanings": [
      "hobby",
      "pastime"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [],
    "sourceIndex": 21362,
    "source": "x"
  },
  {
    "id": "vocab-yasashii-kind",
    "expression": "優しい",
    "alternatives": [],
    "segments": [
      {
        "base": "優しい",
        "reading": "やさしい"
      }
    ],
    "kana": "やさしい",
    "alternateReadings": [],
    "romaji": [
      "yasashii",
      "yasasii"
    ],
    "meanings": [
      "kind",
      "gentle"
    ],
    "partOfSpeech": "い-adjective",
    "categoryIds": [
      "i-adjectives"
    ],
    "genkiLessons": [
      7
    ],
    "sourceIndex": 21363,
    "source": "g1",
    "note": "優しい means kind or gentle. 易しい has the same reading but means easy."
  },
  {
    "id": "vocab-mitsukeru",
    "expression": "見つける",
    "alternatives": [],
    "segments": [
      {
        "base": "見つける",
        "reading": "みつける"
      }
    ],
    "kana": "みつける",
    "alternateReadings": [],
    "romaji": [
      "mitsukeru",
      "mitukeru"
    ],
    "meanings": [
      "to find",
      "to discover"
    ],
    "partOfSpeech": "Verb",
    "categoryIds": [
      "common-verbs"
    ],
    "genkiLessons": [
      12
    ],
    "sourceIndex": 21364,
    "source": "g1"
  },
  {
    "id": "vocab-menbaa",
    "expression": "メンバー",
    "alternatives": [],
    "segments": [
      {
        "base": "メンバー",
        "reading": "メンバー"
      }
    ],
    "kana": "メンバー",
    "alternateReadings": [],
    "romaji": [
      "menbaa",
      "menba-"
    ],
    "meanings": [
      "member"
    ],
    "partOfSpeech": "Noun",
    "categoryIds": [
      "common-nouns"
    ],
    "genkiLessons": [
      11
    ],
    "sourceIndex": 21365,
    "source": "g1"
  }
]);
  const SOURCES = Object.freeze({
    g1: "Beginner vocabulary coverage review using GENKI I and dictionary references",
    g: "Used by the Grammar lessons",
    x: "Headword added through cross-reference review; exact JLPT level varies",
    p: "Pair of another word (the reply to it)"
  });
  return Object.freeze({ WORDS, SOURCES });
});
