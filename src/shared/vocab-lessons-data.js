(function exposeVocabLessonsData(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VocabLessonsData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabLessonsData() {
  "use strict";

  // Previously authored content, keyed by the unchanged shared word IDs.
  // Its examples retain the original placement context (version 1). Topic
  // placement version 2 reuses only the unchanged Greetings lesson; other
  // newly grouped lessons need a later teaching-content pass. The format
  // is checked by `node scripts/check-vocab-content.js`
  // checks it.
  //
  // Japanese markup is Grammar's: [漢字|かんじ] for furigana (every kanji
  // sits in one), {text} for the taught word, and \n between the lines of a
  // short exchange.
  //
  //   "<word id>": {
  //     partOfSpeech, group,              optional, for the Meet step's tags
  //     example: { ja, en, pointIds, words },          Meet
  //     parts, note,                       optional, for the Notice step
  //     use: { type: "order", ja, en, pointIds, words, tiles, decoys?, also? }
  //        | { type: "gap", ja, en, pointIds, words, choices }    Use
  //   }
  const SCHEMA_VERSION = 2;

  const WORDS = {
    // ---- Unit 1 · First sentences --------------------------------------------------
    // Grammar Unit 1: は, です, じゃないです, か and の. Names are Grammar's
    // own (マイ, ケン, たなか). Until ～さん is met in lesson 3, the
    // sentences use names on their own, as people introduce themselves.

    // Lesson 1 · Greetings
    "vocab-hajimemashite": {
      example: { ja: "{はじめまして}。ケンです。", en: "Nice to meet you. I'm Ken.", pointIds: ["copula-desu"], words: [] },
      note: "Said only the first time you meet someone.",
      use: {
        type: "order", ja: "{はじめまして}。マイです。よろしくおねがいします。", en: "Nice to meet you. I'm Mai. Pleased to meet you.",
        pointIds: ["copula-desu"], words: ["vocab-yoroshiku-onegaishimasu"],
        tiles: ["はじめまして。", "マイです。", "よろしくおねがいします。"], decoys: ["さようなら。"]
      }
    },
    "vocab-yoroshiku-onegaishimasu": {
      example: { ja: "はじめまして。マイです。{よろしくおねがいします}。", en: "Nice to meet you. I'm Mai. Pleased to meet you.", pointIds: ["copula-desu"], words: ["vocab-hajimemashite"] },
      note: "Closes an introduction. It also asks someone for a favour: \"I'm counting on you.\"",
      use: {
        type: "gap", ja: "はじめまして。ケンです。{よろしくおねがいします}。", en: "Nice to meet you. I'm Ken. Pleased to meet you.",
        pointIds: ["copula-desu"], words: ["vocab-hajimemashite"], choices: ["vocab-sayounara", "vocab-dewa-mata"]
      }
    },
    "vocab-konnichiwa": {
      example: { ja: "{こんにちは}。ケンです。", en: "Hello. I'm Ken.", pointIds: ["copula-desu"], words: [] },
      note: "The は at the end is read わ, as the topic は is.",
      use: {
        type: "gap", ja: "{こんにちは}。マイです。", en: "Hello. It's Mai.",
        pointIds: ["copula-desu"], words: [], choices: ["vocab-konbanwa", "vocab-ohayou-gozaimasu"]
      }
    },
    "vocab-konbanwa": {
      example: { ja: "{こんばんは}。マイです。", en: "Good evening. It's Mai.", pointIds: ["copula-desu"], words: [] },
      note: "For the evening. Like こんにちは, it ends in は read わ.",
      use: {
        type: "gap", ja: "{こんばんは}。ケンです。", en: "Good evening. It's Ken.",
        pointIds: ["copula-desu"], words: [], choices: ["vocab-konnichiwa", "vocab-ohayou-gozaimasu"]
      }
    },
    "vocab-sumimasen": {
      example: { ja: "{すみません}。ケンです。", en: "Excuse me. It's Ken.", pointIds: ["copula-desu"], words: [] },
      note: "Gets someone's attention, says sorry, and even says thanks for a small kindness.",
      use: {
        type: "order", ja: "{すみません}。マイです。", en: "Excuse me. It's Mai.",
        pointIds: ["copula-desu"], words: [],
        tiles: ["すみません。", "マイ", "です。"], decoys: ["さようなら。"]
      }
    },
    "vocab-ohayou-gozaimasu": {
      example: { ja: "{おはようございます}。マイです。", en: "Good morning. It's Mai.", pointIds: ["copula-desu"], words: [] },
      note: "The polite morning greeting. Friends say just おはよう.",
      use: {
        type: "gap", ja: "{おはようございます}。ケンです。", en: "Good morning. It's Ken.",
        pointIds: ["copula-desu"], words: [], choices: ["vocab-konbanwa", "vocab-sayounara"]
      }
    },
    "vocab-sayounara": {
      example: { ja: "A: さようなら。\nB: {さようなら}。", en: "A: Goodbye. B: Goodbye.", pointIds: [], words: [] },
      note: "Sounds final, as if you won't meet again soon. For \"see you\", people say では、また.",
      use: {
        type: "gap", ja: "{さようなら}。では、また。", en: "Goodbye. See you.",
        pointIds: [], words: ["vocab-dewa-mata"], choices: ["vocab-konnichiwa", "vocab-hajimemashite"]
      }
    },
    "vocab-arigatou-gozaimasu": {
      example: { ja: "すみません。{ありがとうございます}。", en: "Oh, sorry. Thank you.", pointIds: [], words: ["vocab-sumimasen"] },
      note: "The polite thank you. Friends say just ありがとう.",
      use: {
        type: "gap", ja: "すみません。{ありがとうございます}。", en: "Oh, sorry. Thank you so much.",
        pointIds: [], words: ["vocab-sumimasen"], choices: ["vocab-ohayou-gozaimasu", "vocab-kochirakoso"]
      }
    },
    "vocab-douitashimashite": {
      example: { ja: "A: ありがとうございます。\nB: {どういたしまして}。", en: "A: Thank you. B: You're welcome.", pointIds: [], words: ["vocab-arigatou-gozaimasu"] },
      note: "The answer to a thank you. It can sound a little formal; a smile and いいえ often does the job.",
      use: {
        type: "gap", ja: "{どういたしまして}。では、また。", en: "You're welcome. See you.",
        pointIds: [], words: ["vocab-dewa-mata"], choices: ["vocab-kochirakoso", "vocab-ohayou-gozaimasu"]
      }
    },
    "vocab-kochirakoso": {
      example: {
        ja: "A: はじめまして。よろしくおねがいします。\nB: {こちらこそ}、よろしくおねがいします。", en: "A: Nice to meet you. Pleased to meet you. B: Likewise, pleased to meet you.",
        pointIds: [], words: ["vocab-hajimemashite", "vocab-yoroshiku-onegaishimasu"]
      },
      note: "Turns the other person's words back to them: \"no, I'm the one who should say that.\"",
      use: {
        type: "order", ja: "{こちらこそ}、よろしくおねがいします。", en: "Likewise, pleased to meet you.",
        pointIds: [], words: ["vocab-yoroshiku-onegaishimasu"],
        tiles: ["こちらこそ、", "よろしく", "おねがいします。"], decoys: ["さようなら。"]
      }
    },
    "vocab-dewa-mata": {
      example: { ja: "A: さようなら。\nB: {では、また}。", en: "A: Goodbye. B: See you.", pointIds: [], words: ["vocab-sayounara"] },
      note: "\"Well then, again\": you expect to meet again. Friends say じゃ、また.",
      use: {
        type: "gap", ja: "{では、また}。さようなら。", en: "See you. Goodbye.",
        pointIds: [], words: ["vocab-sayounara"], choices: ["vocab-konbanwa", "vocab-hajimemashite"]
      }
    },
    "vocab-ogenkide": {
      example: { ja: "A: では、また。\nB: {お[元気|げんき]で}。", en: "A: See you. B: Take care.", pointIds: [], words: ["vocab-dewa-mata"] },
      note: "For a long goodbye, when someone is going away for a while.",
      use: {
        type: "gap", ja: "さようなら。{お[元気|げんき]で}。", en: "Goodbye. Take care.",
        pointIds: [], words: ["vocab-sayounara"], choices: ["vocab-ohayou-gozaimasu", "vocab-hajimemashite"]
      }
    },

    // Lesson 2 · Replies
    "n5-hai": {
      partOfSpeech: "Expression",
      example: { ja: "A: ケンですか。\nB: {はい}、ケンです。", en: "A: Are you Ken? B: Yes, I'm Ken.", pointIds: ["question-ka", "copula-desu"], words: [] },
      note: "Also means \"here!\" when your name is called, and \"I'm listening\" while someone talks.",
      use: {
        type: "gap", ja: "{はい}、マイです。", en: "Yes, I'm Mai.",
        pointIds: ["copula-desu"], words: [], choices: ["n5-iie", "vocab-ie-no"]
      }
    },
    "n5-iie": {
      partOfSpeech: "Expression",
      example: { ja: "A: マイですか。\nB: {いいえ}、ケンです。", en: "A: Are you Mai? B: No, I'm Ken.", pointIds: ["question-ka", "copula-desu"], words: [] },
      note: "A plain no. It also brushes off thanks or praise: \"not at all.\"",
      use: {
        type: "order", ja: "{いいえ}、マイじゃないです。", en: "No, I'm not Mai.",
        pointIds: ["copula-negative"], words: [],
        tiles: ["いいえ、", "マイ", "じゃないです。"], decoys: ["はい、"]
      }
    },
    "n5-ee": {
      partOfSpeech: "Expression",
      example: { ja: "A: ケンですか。\nB: {ええ}、ケンです。", en: "A: Are you Ken? B: Yeah, I'm Ken.", pointIds: ["question-ka", "copula-desu"], words: [] },
      note: "A softer, more relaxed はい, common in conversation.",
      use: {
        type: "gap", ja: "{ええ}、そうです。", en: "Yeah, that's right.",
        pointIds: ["copula-desu"], words: ["n5-sou"], choices: ["n5-iie", "vocab-ie-no"]
      }
    },
    "n5-sou": {
      example: { ja: "A: マイですか。\nB: はい、{そう}です。", en: "A: Are you Mai? B: Yes, that's right.", pointIds: ["question-ka", "copula-desu"], words: ["n5-hai"] },
      note: "\"So, like that.\" With です it agrees: そうです, \"that's right\".",
      use: {
        type: "order", ja: "いいえ、{そう}じゃないです。", en: "No, that's not right.",
        pointIds: ["copula-negative"], words: ["n5-iie"],
        tiles: ["いいえ、", "そう", "じゃないです。"], decoys: ["ですか。"]
      }
    },
    "n5-chigau": {
      example: { ja: "A: マイですか。\nB: いいえ、{[違|ちが]います}。ケンです。", en: "A: Are you Mai? B: No, I'm not. I'm Ken.", pointIds: ["question-ka", "copula-desu"], words: ["n5-iie"] },
      note: "[違|ちが]います is its polite form. On its own it means \"no, that's not so.\"",
      use: {
        type: "order", ja: "いいえ、{[違|ちが]います}。マイです。", en: "No, I'm not. I'm Mai.",
        pointIds: ["copula-desu"], words: ["n5-iie"],
        tiles: ["いいえ、", "[違|ちが]います。", "マイです。"], decoys: ["はい、"]
      }
    },
    "n5-hontou": {
      partOfSpeech: "Noun",
      example: { ja: "A: はい、そうです。\nB: {[本当|ほんとう]}ですか。", en: "A: Yes, that's right. B: Really?", pointIds: ["question-ka", "copula-desu"], words: ["n5-hai", "n5-sou"] },
      note: "[本当|ほんとう]ですか is \"really?\". Friends say just ほんと？",
      use: {
        type: "order", ja: "はい、{[本当|ほんとう]}です。", en: "Yes, it's true.",
        pointIds: ["copula-desu"], words: ["n5-hai"],
        tiles: ["はい、", "[本当|ほんとう]", "です。"], decoys: ["か"]
      }
    },
    "n5-doumo": {
      partOfSpeech: "Expression",
      example: { ja: "{どうも}、ケンです。", en: "Hi, I'm Ken.", pointIds: ["copula-desu"], words: [] },
      note: "A short thanks or hello. Before ありがとうございます it means \"very much\".",
      use: {
        type: "gap", ja: "{どうも}ありがとうございます。", en: "Thank you very much.",
        pointIds: [], words: ["vocab-arigatou-gozaimasu"], choices: ["n5-sou", "n5-hontou"]
      }
    },
    "n5-moshimoshi": {
      partOfSpeech: "Expression",
      example: { ja: "{もしもし}、ケンです。", en: "Hello? This is Ken.", pointIds: ["copula-desu"], words: [] },
      note: "Only on the phone, or to call to someone who isn't listening.",
      use: {
        type: "order", ja: "{もしもし}、マイですか。", en: "Hello? Is that Mai?",
        pointIds: ["question-ka", "copula-desu"], words: [],
        tiles: ["もしもし、", "マイ", "ですか。"], decoys: ["じゃないです。"]
      }
    },
    "vocab-ie-no": {
      example: { ja: "A: ケンですか。\nB: {いえ}、マイです。", en: "A: Are you Ken? B: No, I'm Mai.", pointIds: ["question-ka", "copula-desu"], words: [] },
      note: "A softer いいえ. Said twice, いえいえ, it brushes off thanks.",
      use: {
        type: "gap", ja: "{いえ}、ケンです。", en: "No, I'm Ken.",
        pointIds: ["copula-desu"], words: [], choices: ["n5-hai", "n5-ee"]
      }
    },
    "vocab-sou-desu-ka": {
      example: { ja: "A: マイじゃないです。ケンです。\nB: {そうですか}。", en: "A: I'm not Mai. I'm Ken. B: Oh, I see.", pointIds: ["copula-negative", "copula-desu"], words: [] },
      note: "Said with a falling voice it means \"I see\"; rising, \"is that so?\"",
      use: {
        type: "gap", ja: "{そうですか}。[本当|ほんとう]ですか。", en: "Is that so? Really?",
        pointIds: ["question-ka"], words: ["n5-hontou"], choices: ["vocab-sou-desu-ne", "vocab-anou"]
      }
    },
    "vocab-sou-desu-ne": {
      example: { ja: "A: [本当|ほんとう]です。\nB: {そうですね}。", en: "A: It's true. B: Yes, it is.", pointIds: [], words: ["n5-hontou"] },
      note: "Agrees with what you both know. Said slowly, it buys time: \"let me see...\"",
      use: {
        type: "order", ja: "はい、{そうですね}。", en: "Yes, that's right.",
        pointIds: ["copula-desu"], words: ["n5-hai"],
        tiles: ["はい、", "そうですね。"], decoys: ["そうですか。"]
      }
    },
    "vocab-anou": {
      example: { ja: "{あのう}、すみません。", en: "Um, excuse me.", pointIds: [], words: ["vocab-sumimasen"] },
      note: "A polite way to start talking to someone, or to hesitate.",
      use: {
        type: "order", ja: "{あのう}、ケンですか。", en: "Um, are you Ken?",
        pointIds: ["question-ka", "copula-desu"], words: [],
        tiles: ["あのう、", "ケン", "ですか。"], decoys: ["じゃないです。"]
      }
    },

    // Lesson 3 · Me and you
    watashi: {
      partOfSpeech: "Pronoun",
      example: { ja: "{[私|わたし]}はマイです。", en: "I'm Mai.", pointIds: ["topic-wa", "copula-desu"], words: [] },
      note: "Fits anyone in any situation. Once it's clear who is talking, it's often left out.",
      use: {
        type: "order", ja: "{[私|わたし]}はケンです。", en: "I'm Ken.",
        pointIds: ["topic-wa", "copula-desu"], words: [],
        tiles: ["[私|わたし]は", "ケン", "です。"], decoys: ["じゃないです。"]
      }
    },
    anata: {
      partOfSpeech: "Pronoun",
      example: { ja: "{あなた}はケンですか。", en: "Are you Ken?", pointIds: ["topic-wa", "question-ka", "copula-desu"], words: [] },
      note: "Japanese avoids あなた when it can, and uses the person's name or title instead.",
      use: {
        type: "gap", ja: "{あなた}はマイですか。", en: "Are you Mai?",
        pointIds: ["topic-wa", "question-ka"], words: [], choices: ["watashi", "n5-hontou"]
      }
    },
    sensei: {
      partOfSpeech: "Noun",
      example: { ja: "あなたは{[先生|せんせい]}ですか。", en: "Are you a teacher?", pointIds: ["topic-wa", "question-ka", "copula-desu"], words: ["anata"] },
      note: "Also what you call a teacher, a doctor or another expert, in place of their name.",
      use: {
        type: "gap", ja: "[私|わたし]は{[先生|せんせい]}です。", en: "I'm a teacher.",
        pointIds: ["topic-wa", "copula-desu"], words: ["watashi"], choices: ["gakusei", "n5-isha"]
      }
    },
    gakusei: {
      partOfSpeech: "Noun",
      example: { ja: "[私|わたし]は{[学生|がくせい]}です。", en: "I'm a student.", pointIds: ["topic-wa", "copula-desu"], words: ["watashi"] },
      note: "A student, especially at university.",
      use: {
        type: "order", ja: "[私|わたし]は{[学生|がくせい]}じゃないです。", en: "I'm not a student.",
        pointIds: ["copula-negative", "topic-wa"], words: ["watashi"],
        tiles: ["[私|わたし]は", "[学生|がくせい]", "じゃないです。"], decoys: ["ですか。"]
      }
    },
    "n5-san": {
      partOfSpeech: "Suffix",
      example: { ja: "マイ{さん}は[学生|がくせい]です。", en: "Mai is a student.", pointIds: ["topic-wa", "copula-desu"], words: ["gakusei"] },
      note: "Goes after other people's names, never your own: マイさん, but [私|わたし]はケンです.",
      use: {
        type: "order", ja: "ケン{さん}は[先生|せんせい]ですか。", en: "Is Ken a teacher?",
        pointIds: ["topic-wa", "question-ka"], words: ["sensei"],
        tiles: ["ケン", "さん", "は", "[先生|せんせい]ですか。"], decoys: ["の"]
      }
    },
    "n5-tomodachi": {
      partOfSpeech: "Noun",
      example: { ja: "マイさんは[私|わたし]の{[友達|ともだち]}です。", en: "Mai is my friend.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["n5-san", "watashi"] },
      use: {
        type: "order", ja: "あなたの{[友達|ともだち]}ですか。", en: "Is he your friend?",
        pointIds: ["no-possession", "question-ka"], words: ["anata"],
        tiles: ["あなたの", "[友達|ともだち]", "ですか。"], decoys: ["は"]
      }
    },
    "n5-isha": {
      partOfSpeech: "Noun",
      example: { ja: "マイさんは{[医者|いしゃ]}です。", en: "Mai is a doctor.", pointIds: ["topic-wa", "copula-desu"], words: ["n5-san"] },
      note: "To a doctor's face, you say [先生|せんせい].",
      use: {
        type: "gap", ja: "[私|わたし]の[友達|ともだち]は{[医者|いしゃ]}です。", en: "My friend is a doctor.",
        pointIds: ["no-possession", "topic-wa"], words: ["watashi", "n5-tomodachi"], choices: ["sensei", "gakusei"]
      }
    },
    "vocab-boku": {
      partOfSpeech: "Pronoun",
      example: { ja: "{[僕|ぼく]}はケンです。", en: "I'm Ken.", pointIds: ["topic-wa", "copula-desu"], words: [] },
      note: "\"I\" for boys and men in everyday talk. [私|わたし] fits anyone and any situation.",
      use: {
        type: "order", ja: "{[僕|ぼく]}は[学生|がくせい]です。", en: "I'm a student. (a boy speaking)",
        pointIds: ["topic-wa", "copula-desu"], words: ["gakusei"],
        tiles: ["[僕|ぼく]は", "[学生|がくせい]", "です。"], decoys: ["の"]
      }
    },
    namae: {
      partOfSpeech: "Noun",
      example: { ja: "[私|わたし]の{[名前|なまえ]}はマイです。", en: "My name is Mai.", pointIds: ["no-possession", "topic-wa", "copula-desu"], words: ["watashi"] },
      note: "Asking someone else's name, add お for politeness: お[名前|なまえ].",
      use: {
        type: "order", ja: "[僕|ぼく]の{[名前|なまえ]}はケンです。", en: "My name is Ken.",
        pointIds: ["no-possession", "topic-wa"], words: ["vocab-boku"],
        tiles: ["[僕|ぼく]の", "[名前|なまえ]は", "ケンです。"], decoys: ["か"]
      }
    },
    hito: {
      partOfSpeech: "Noun",
      example: { ja: "ケンは{[人|ひと]}の[名前|なまえ]です。", en: "Ken is a person's name.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["namae"] },
      note: "Read ひと on its own. After a country it's read じん: [日本人|にほんじん].",
      use: {
        type: "gap", ja: "マイは{[人|ひと]}の[名前|なまえ]ですか。", en: "Is Mai a person's name?",
        pointIds: ["topic-wa", "no-possession", "question-ka"], words: ["namae"], choices: ["n5-tomodachi", "sensei"]
      }
    },

    // Lesson 4 · Countries
    nihon: {
      partOfSpeech: "Noun",
      example: { ja: "{[日本|にほん]}の[友達|ともだち]です。", en: "She's a friend from Japan.", pointIds: ["no-possession", "copula-desu"], words: ["n5-tomodachi"] },
      note: "Also read にっぽん, on stamps and at sports matches.",
      use: {
        type: "gap", ja: "マイさんは{[日本|にほん]}の[学生|がくせい]です。", en: "Mai is a student from Japan.",
        pointIds: ["topic-wa", "no-possession"], words: ["n5-san", "gakusei"], choices: ["vocab-amerika", "vocab-toukyou"]
      }
    },
    "vocab-nihonjin": {
      example: { ja: "マイさんは{[日本人|にほんじん]}です。", en: "Mai is Japanese.", pointIds: ["topic-wa", "copula-desu"], words: ["n5-san"] },
      use: {
        type: "order", ja: "ケンさんは{[日本人|にほんじん]}じゃないです。", en: "Ken isn't Japanese.",
        pointIds: ["copula-negative", "topic-wa"], words: ["n5-san"],
        tiles: ["ケンさんは", "[日本人|にほんじん]", "じゃないです。"], decoys: ["ですか。"]
      }
    },
    "n5-jin": {
      example: { ja: "あなたは[日本|にほん]{[人|じん]}ですか。", en: "Are you Japanese?", pointIds: ["topic-wa", "question-ka", "copula-desu"], words: ["anata", "nihon"] },
      note: "Add it to a country for a person from there: アメリカ[人|じん], [日本人|にほんじん].",
      use: {
        type: "order", ja: "ケンさんはアメリカ{[人|じん]}です。", en: "Ken is American.",
        pointIds: ["topic-wa", "copula-desu"], words: ["n5-san", "vocab-amerika"],
        tiles: ["ケンさんは", "アメリカ", "[人|じん]", "です。"], decoys: ["の"]
      }
    },
    "n5-kuni": {
      partOfSpeech: "Noun",
      example: { ja: "[日本|にほん]は[私|わたし]の{[国|くに]}です。", en: "Japan is my country.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["nihon", "watashi"] },
      use: {
        type: "gap", ja: "アメリカはケンさんの{[国|くに]}です。", en: "America is Ken's country.",
        pointIds: ["topic-wa", "no-possession"], words: ["vocab-amerika", "n5-san"], choices: ["nihon", "namae"]
      }
    },
    "n5-gaikoku": {
      partOfSpeech: "Noun",
      example: { ja: "{[外国|がいこく]}の[友達|ともだち]です。", en: "He's a friend from abroad.", pointIds: ["no-possession", "copula-desu"], words: ["n5-tomodachi"] },
      parts: [{ ja: "[外|がい]", en: "outside" }, "n5-kuni"],
      note: "The [国|くに] in it is read こく here.",
      use: {
        type: "order", ja: "{[外国|がいこく]}の[先生|せんせい]ですか。", en: "Are you a teacher from abroad?",
        pointIds: ["no-possession", "question-ka"], words: ["sensei"],
        tiles: ["[外国|がいこく]の", "[先生|せんせい]", "ですか。"], decoys: ["は"]
      }
    },
    "n5-gaikokujin": {
      partOfSpeech: "Noun",
      example: { ja: "ケンさんは{[外国人|がいこくじん]}です。", en: "Ken is a foreigner.", pointIds: ["topic-wa", "copula-desu"], words: ["n5-san"] },
      note: "The neutral word. The short form [外人|がいじん] can sound rude.",
      use: {
        type: "gap", ja: "[私|わたし]は{[外国人|がいこくじん]}です。", en: "I'm a foreigner.",
        pointIds: ["topic-wa", "copula-desu"], words: ["watashi"], choices: ["vocab-nihonjin", "n5-gaikoku"]
      }
    },
    "vocab-amerika": {
      example: { ja: "ケンさんの[国|くに]は{アメリカ}です。", en: "Ken's country is America.", pointIds: ["no-possession", "topic-wa", "copula-desu"], words: ["n5-san", "n5-kuni"] },
      note: "Country names from other languages are written in katakana.",
      use: {
        type: "order", ja: "[私|わたし]は{アメリカ}の[学生|がくせい]です。", en: "I'm a student from America.",
        pointIds: ["topic-wa", "no-possession"], words: ["watashi", "gakusei"],
        tiles: ["[私|わたし]は", "アメリカの", "[学生|がくせい]", "です。"], decoys: ["か"]
      }
    },
    "vocab-okuni": {
      example: { ja: "{お[国|くに]}はアメリカですか。", en: "Are you from America? (Is your country America?)", pointIds: ["topic-wa", "question-ka"], words: ["vocab-amerika"] },
      note: "お makes it polite: use it for someone else's country, never your own.",
      use: {
        type: "gap", ja: "{お[国|くに]}は[日本|にほん]ですか。", en: "Is your country Japan?",
        pointIds: ["topic-wa", "question-ka"], words: ["nihon"], choices: ["n5-gaikoku", "namae"]
      }
    },
    "vocab-toukyou": {
      example: { ja: "[私|わたし]は{[東京|とうきょう]}の[学生|がくせい]です。", en: "I'm a student in Tokyo.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["watashi", "gakusei"] },
      parts: [{ ja: "[東|とう]", en: "east" }, { ja: "[京|きょう]", en: "capital" }],
      use: {
        type: "order", ja: "マイさんは{[東京|とうきょう]}の[人|ひと]です。", en: "Mai is from Tokyo.",
        pointIds: ["topic-wa", "no-possession"], words: ["n5-san", "hito"],
        tiles: ["マイさんは", "[東京|とうきょう]の", "[人|ひと]", "です。"], decoys: ["か"]
      }
    },
    "vocab-kyouto": {
      example: { ja: "ケンさんの[友達|ともだち]は{[京都|きょうと]}の[人|ひと]です。", en: "Ken's friend is from Kyoto.", pointIds: ["no-possession", "topic-wa", "copula-desu"], words: ["n5-san", "n5-tomodachi", "hito"] },
      parts: [{ ja: "[京|きょう]", en: "capital" }, { ja: "[都|と]", en: "city" }],
      note: "The old capital. Its [京|きょう] is the one in [東京|とうきょう], \"the eastern capital\".",
      use: {
        type: "gap", ja: "[私|わたし]は{[京都|きょうと]}の[学生|がくせい]です。", en: "I'm a student in Kyoto.",
        pointIds: ["topic-wa", "no-possession"], words: ["watashi", "gakusei"], choices: ["vocab-toukyou", "vocab-amerika"]
      }
    },

    // Lesson 5 · Languages, school and age
    nihongo: {
      partOfSpeech: "Noun",
      example: { ja: "{[日本語|にほんご]}の[先生|せんせい]です。", en: "She's a Japanese teacher.", pointIds: ["no-possession", "copula-desu"], words: ["sensei"] },
      use: {
        type: "order", ja: "[私|わたし]は{[日本語|にほんご]}の[学生|がくせい]です。", en: "I'm a student of Japanese.",
        pointIds: ["topic-wa", "no-possession"], words: ["watashi", "gakusei"],
        tiles: ["[私|わたし]は", "[日本語|にほんご]の", "[学生|がくせい]", "です。"], decoys: ["か"]
      }
    },
    "n5-go-2": {
      partOfSpeech: "Suffix",
      example: { ja: "[外国|がいこく]{[語|ご]}の[先生|せんせい]です。", en: "He's a foreign-language teacher.", pointIds: ["no-possession", "copula-desu"], words: ["n5-gaikoku", "sensei"] },
      note: "Add it to a country for its language: [日本語|にほんご]. English is the one to learn: [英語|えいご].",
      use: {
        type: "order", ja: "マイさんは[日本|にほん]{[語|ご]}の[先生|せんせい]です。", en: "Mai is a Japanese teacher.",
        pointIds: ["topic-wa", "no-possession"], words: ["n5-san", "nihon"],
        tiles: ["マイさんは", "[日本|にほん]", "[語|ご]の", "[先生|せんせい]です。"], decoys: ["[人|じん]の"]
      }
    },
    "n5-eigo": {
      partOfSpeech: "Noun",
      example: { ja: "{[英語|えいご]}の[先生|せんせい]ですか。", en: "Are you an English teacher?", pointIds: ["no-possession", "question-ka"], words: ["sensei"] },
      note: "Not アメリカ[語|ご]: English is [英語|えいご] wherever it's spoken.",
      use: {
        type: "gap", ja: "ケンさんは{[英語|えいご]}の[先生|せんせい]です。", en: "Ken is an English teacher.",
        pointIds: ["topic-wa", "no-possession"], words: ["n5-san", "sensei"], choices: ["nihongo", "n5-gaikoku"]
      }
    },
    "n5-daigaku": {
      partOfSpeech: "Noun",
      example: { ja: "マイさんは{[大学|だいがく]}の[先生|せんせい]です。", en: "Mai is a university teacher.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["n5-san", "sensei"] },
      parts: [{ ja: "[大|だい]", en: "big" }, { ja: "[学|がく]", en: "learning" }],
      use: {
        type: "order", ja: "{[大学|だいがく]}の[友達|ともだち]です。", en: "He's a friend from university.",
        pointIds: ["no-possession", "copula-desu"], words: ["n5-tomodachi"],
        tiles: ["[大学|だいがく]の", "[友達|ともだち]", "です。"], decoys: ["は"]
      }
    },
    "n5-seito": {
      partOfSpeech: "Noun",
      example: { ja: "ケンさんは[私|わたし]の{[生徒|せいと]}です。", en: "Ken is my student.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["n5-san", "watashi"] },
      note: "A pupil at school, or someone's student in a class. A university student is a [学生|がくせい].",
      use: {
        type: "gap", ja: "マイさんは[先生|せんせい]の{[生徒|せいと]}です。", en: "Mai is the teacher's student.",
        pointIds: ["topic-wa", "no-possession"], words: ["n5-san", "sensei"], choices: ["n5-daigaku", "n5-kuni"]
      }
    },
    "n5-ryuugakusei": {
      partOfSpeech: "Noun",
      example: { ja: "ケンさんは{[留学生|りゅうがくせい]}です。", en: "Ken is an international student.", pointIds: ["topic-wa", "copula-desu"], words: ["n5-san"] },
      parts: [{ ja: "[留学|りゅうがく]", en: "studying abroad" }, { ja: "[生|せい]", en: "student" }],
      use: {
        type: "order", ja: "アメリカの{[留学生|りゅうがくせい]}ですか。", en: "Are you an international student from America?",
        pointIds: ["no-possession", "question-ka"], words: ["vocab-amerika"],
        tiles: ["アメリカの", "[留学生|りゅうがくせい]", "ですか。"], decoys: ["は"]
      }
    },
    "n5-watakushi": {
      partOfSpeech: "Pronoun",
      example: { ja: "{[私|わたくし]}はたなかです。", en: "I am Tanaka. (formal)", pointIds: ["topic-wa", "copula-desu"], words: [] },
      note: "The same kanji as [私|わたし], read わたくし in formal speech, at an interview or on the phone at work.",
      use: {
        type: "order", ja: "{[私|わたくし]}は[大学|だいがく]の[先生|せんせい]です。", en: "I am a university teacher. (formal)",
        pointIds: ["topic-wa", "no-possession"], words: ["n5-daigaku", "sensei"],
        tiles: ["[私|わたくし]は", "[大学|だいがく]の", "[先生|せんせい]です。"], decoys: ["か"]
      }
    },
    "n5-sai": {
      partOfSpeech: "Suffix",
      example: { ja: "ケンさんは19{[歳|さい]}です。", en: "Ken is 19.", pointIds: ["topic-wa", "copula-desu"], words: ["n5-san"] },
      note: "Ages are written in numerals: 19[歳|さい], read じゅうきゅうさい. Number words come in the next unit.",
      use: {
        type: "order", ja: "[私|わたし]は18{[歳|さい]}です。", en: "I'm 18.",
        pointIds: ["topic-wa", "copula-desu"], words: ["watashi"],
        tiles: ["[私|わたし]は", "18", "[歳|さい]", "です。"], decoys: ["の"]
      }
    },

    // Lesson 6 · First things
    kore: {
      partOfSpeech: "Pronoun",
      example: { ja: "{これ}は[私|わたし]の[名前|なまえ]です。", en: "This is my name.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["watashi", "namae"] },
      note: "Something near you, the speaker. それ is near the listener.",
      use: {
        type: "gap", ja: "{これ}はケンさんの[名前|なまえ]ですか。", en: "Is this Ken's name?",
        pointIds: ["topic-wa", "no-possession", "question-ka"], words: ["n5-san", "namae"], choices: ["sore", "anata"]
      }
    },
    sore: {
      partOfSpeech: "Pronoun",
      example: { ja: "{それ}は[私|わたし]の[名前|なまえ]じゃないです。", en: "That isn't my name.", pointIds: ["topic-wa", "no-possession", "copula-negative"], words: ["watashi", "namae"] },
      note: "Something near the person you're talking to.",
      use: {
        type: "order", ja: "{それ}はマイさんの[本|ほん]です。", en: "That's Mai's book.",
        pointIds: ["topic-wa", "no-possession"], words: ["n5-san", "hon"],
        tiles: ["それは", "マイさんの", "[本|ほん]", "です。"], decoys: ["これは"]
      }
    },
    hon: {
      partOfSpeech: "Noun",
      example: { ja: "これは[日本語|にほんご]の{[本|ほん]}です。", en: "This is a Japanese book.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["kore", "nihongo"] },
      note: "The same kanji as in [日本|にほん], where it means \"origin\".",
      use: {
        type: "gap", ja: "それは[先生|せんせい]の{[本|ほん]}ですか。", en: "Is that the teacher's book?",
        pointIds: ["topic-wa", "no-possession", "question-ka"], words: ["sore", "sensei"], choices: ["n5-kasa", "n5-shinbun"]
      }
    },
    "n5-kasa": {
      partOfSpeech: "Noun",
      example: { ja: "これは[私|わたし]の{[傘|かさ]}です。", en: "This is my umbrella.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["kore", "watashi"] },
      note: "Often written in kana: かさ.",
      use: {
        type: "order", ja: "それはケンさんの{[傘|かさ]}ですか。", en: "Is that Ken's umbrella?",
        pointIds: ["topic-wa", "no-possession", "question-ka"], words: ["sore", "n5-san"],
        tiles: ["それは", "ケンさんの", "[傘|かさ]", "ですか。"], decoys: ["じゃないです。"]
      }
    },
    "n5-kaban": {
      partOfSpeech: "Noun",
      example: { ja: "{かばん}はマイさんのです。", en: "The bag is Mai's.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["n5-san"] },
      use: {
        type: "gap", ja: "これは[私|わたし]の{かばん}じゃないです。", en: "This isn't my bag.",
        pointIds: ["copula-negative", "no-possession"], words: ["kore", "watashi"], choices: ["n5-kasa", "hon"]
      }
    },
    "n5-shinbun": {
      partOfSpeech: "Noun",
      example: { ja: "それは[英語|えいご]の{[新聞|しんぶん]}ですか。", en: "Is that an English newspaper?", pointIds: ["topic-wa", "no-possession", "question-ka"], words: ["sore", "n5-eigo"] },
      parts: [{ ja: "[新|しん]", en: "new" }, { ja: "[聞|ぶん]", en: "hear, news" }],
      use: {
        type: "order", ja: "これは[今日|きょう]の{[新聞|しんぶん]}です。", en: "This is today's newspaper.",
        pointIds: ["topic-wa", "no-possession"], words: ["kore", "kyou"],
        tiles: ["これは", "[今日|きょう]の", "[新聞|しんぶん]", "です。"], decoys: ["か"]
      }
    },
    "n5-jisho": {
      partOfSpeech: "Noun",
      example: { ja: "これは[日本語|にほんご]の{[辞書|じしょ]}です。", en: "This is a Japanese dictionary.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["kore", "nihongo"] },
      use: {
        type: "gap", ja: "それは[先生|せんせい]の{[辞書|じしょ]}ですか。", en: "Is that the teacher's dictionary?",
        pointIds: ["topic-wa", "no-possession", "question-ka"], words: ["sore", "sensei"], choices: ["n5-shinbun", "n5-kaban"]
      }
    },
    "n5-neko": {
      partOfSpeech: "Noun",
      example: { ja: "これは[私|わたし]の{[猫|ねこ]}です。", en: "This is my cat.", pointIds: ["topic-wa", "no-possession", "copula-desu"], words: ["kore", "watashi"] },
      note: "Often written in kana: ねこ.",
      use: {
        type: "order", ja: "それはケンさんの{[猫|ねこ]}ですか。", en: "Is that Ken's cat?",
        pointIds: ["topic-wa", "no-possession", "question-ka"], words: ["sore", "n5-san"],
        tiles: ["それは", "ケンさんの", "[猫|ねこ]", "ですか。"], decoys: ["かばん"]
      }
    },
    "n5-toire": {
      partOfSpeech: "Noun",
      example: { ja: "これは{トイレ}ですか。", en: "Is this the bathroom?", pointIds: ["topic-wa", "question-ka"], words: ["kore"] },
      note: "The everyday word, from English \"toilet\". Polite places also say お[手洗|てあら]い.",
      use: {
        type: "gap", ja: "あのう、それは{トイレ}ですか。", en: "Um, is that the bathroom?",
        pointIds: ["topic-wa", "question-ka"], words: ["vocab-anou", "sore"], choices: ["n5-kaban", "n5-shinbun"]
      }
    },
    kyou: {
      example: { ja: "{[今日|きょう]}の[新聞|しんぶん]です。", en: "It's today's newspaper.", pointIds: ["no-possession", "copula-desu"], words: ["n5-shinbun"] },
      note: "Its two kanji, [今|いま] \"now\" and [日|ひ] \"day\", share one reading: きょう.",
      use: {
        type: "gap", ja: "{[今日|きょう]}は[日曜日|にちようび]です。", en: "Today is Sunday.",
        pointIds: ["topic-wa", "copula-desu"], words: ["n5-nichiyoubi"], choices: ["kore", "sore"]
      }
    },
    "n5-nichiyoubi": {
      example: { ja: "[今日|きょう]は{[日曜日|にちようび]}です。", en: "Today is Sunday.", pointIds: ["topic-wa", "copula-desu"], words: ["kyou"] },
      parts: [{ ja: "[日|にち]", en: "sun" }, { ja: "[曜日|ようび]", en: "day of the week" }],
      use: {
        type: "order", ja: "[今日|きょう]は{[日曜日|にちようび]}じゃないです。", en: "Today isn't Sunday.",
        pointIds: ["copula-negative", "topic-wa"], words: ["kyou"],
        tiles: ["[今日|きょう]は", "[日曜日|にちようび]", "じゃないです。"], decoys: ["の"]
      }
    },
    "vocab-sakura": {
      example: { ja: "これは{さくら}です。", en: "These are cherry blossoms.", pointIds: ["topic-wa", "copula-desu"], words: ["kore"] },
      note: "Also written in kanji as [桜|さくら], and a common name.",
      use: {
        type: "gap", ja: "それは{さくら}ですか。", en: "Are those cherry blossoms?",
        pointIds: ["topic-wa", "question-ka"], words: ["sore"], choices: ["n5-neko", "hon"]
      }
    },

    // Lesson 7 · Asking and describing
    "n5-ano": {
      partOfSpeech: "Pre-noun word",
      example: { ja: "{あの}[人|ひと]は[先生|せんせい]です。", en: "That person over there is a teacher.", pointIds: ["topic-wa", "copula-desu"], words: ["hito", "sensei"] },
      note: "Always comes before a noun: あの[人|ひと]. On its own, あの means \"um\", like あのう.",
      use: {
        type: "order", ja: "{あの}[人|ひと]は[日本人|にほんじん]ですか。", en: "Is that person over there Japanese?",
        pointIds: ["topic-wa", "question-ka"], words: ["hito", "vocab-nihonjin"],
        tiles: ["あの", "[人|ひと]は", "[日本人|にほんじん]", "ですか。"], decoys: ["これ"]
      }
    },
    "n5-dare": {
      partOfSpeech: "Question word",
      example: { ja: "あの[人|ひと]は{[誰|だれ]}ですか。", en: "Who is that person?", pointIds: ["topic-wa", "question-ka"], words: ["n5-ano", "hito"] },
      note: "Usually written in kana: だれ. With の it asks whose: [誰|だれ]の[本|ほん]ですか。",
      use: {
        type: "gap", ja: "[先生|せんせい]は{[誰|だれ]}ですか。", en: "Who is the teacher?",
        pointIds: ["topic-wa", "question-ka"], words: ["sensei"], choices: ["doko", "nani"]
      }
    },
    nani: {
      partOfSpeech: "Question word",
      example: { ja: "これは{[何|なん]}ですか。", en: "What is this?", pointIds: ["topic-wa", "question-ka"], words: ["kore"] },
      note: "Read なに on its own, but なん before です: [何|なん]ですか。",
      use: {
        type: "order", ja: "それは{[何|なん]}ですか。", en: "What is that?",
        pointIds: ["question-ka", "topic-wa"], words: ["sore"],
        tiles: ["それは", "[何|なん]", "ですか。"], decoys: ["どこ"]
      }
    },
    "n5-nan": {
      partOfSpeech: "Prefix",
      example: { ja: "マイさんは{[何|なん]}[歳|さい]ですか。", en: "How old is Mai?", pointIds: ["topic-wa", "question-ka"], words: ["n5-san", "n5-sai"] },
      note: "Before a counter it asks how many: [何|なん][歳|さい], \"how old\".",
      use: {
        type: "order", ja: "ケンさんは{[何|なん]}[歳|さい]ですか。", en: "How old is Ken?",
        pointIds: ["topic-wa", "question-ka"], words: ["n5-san", "n5-sai"],
        tiles: ["ケンさんは", "[何|なん]", "[歳|さい]", "ですか。"], decoys: ["どこ"]
      }
    },
    doko: {
      partOfSpeech: "Question word",
      example: { ja: "トイレは{どこ}ですか。", en: "Where is the bathroom?", pointIds: ["topic-wa", "question-ka"], words: ["n5-toire"] },
      use: {
        type: "gap", ja: "すみません、[東京|とうきょう][大学|だいがく]は{どこ}ですか。", en: "Excuse me, where is Tokyo University?",
        pointIds: ["topic-wa", "question-ka"], words: ["vocab-sumimasen", "vocab-toukyou", "n5-daigaku"], choices: ["n5-dare", "nani"]
      }
    },
    ii: {
      example: { ja: "[私|わたし]の[辞書|じしょ]は{いい}です。", en: "My dictionary is good.", pointIds: ["no-possession", "topic-wa", "copula-desu"], words: ["watashi", "n5-jisho"] },
      note: "Its other forms are built on よい: \"not good\" is よくないです.",
      use: {
        type: "order", ja: "[日本語|にほんご]の[先生|せんせい]は{いい}です。", en: "The Japanese teacher is good.",
        pointIds: ["topic-wa", "no-possession"], words: ["nihongo", "sensei"],
        tiles: ["[日本語|にほんご]の", "[先生|せんせい]は", "いい", "です。"], decoys: ["か"]
      }
    },
    "n5-kirei": {
      example: { ja: "さくらは{[綺麗|きれい]}です。", en: "The cherry blossoms are beautiful.", pointIds: ["topic-wa", "copula-desu"], words: ["vocab-sakura"] },
      note: "Almost always written in kana: きれい. It ends in い but is a な-adjective: [綺麗|きれい]じゃないです.",
      use: {
        type: "order", ja: "トイレは{[綺麗|きれい]}じゃないです。", en: "The bathroom isn't clean.",
        pointIds: ["copula-negative", "topic-wa"], words: ["n5-toire"],
        tiles: ["トイレは", "[綺麗|きれい]", "じゃないです。"], decoys: ["ですか。"]
      }
    },
    "n5-kawaii": {
      example: { ja: "あの[猫|ねこ]は{[可愛い|かわいい]}です。", en: "That cat over there is cute.", pointIds: ["topic-wa", "copula-desu"], words: ["n5-ano", "n5-neko"] },
      note: "Usually written in kana: かわいい.",
      use: {
        type: "gap", ja: "[私|わたし]の[猫|ねこ]は{[可愛い|かわいい]}です。", en: "My cat is cute.",
        pointIds: ["no-possession", "topic-wa"], words: ["watashi", "n5-neko"], choices: ["n5-omoshiroi", "ii"]
      }
    },
    "n5-omoshiroi": {
      example: { ja: "[日本語|にほんご]は{[面白い|おもしろい]}です。", en: "Japanese is interesting.", pointIds: ["topic-wa", "copula-desu"], words: ["nihongo"] },
      note: "Both interesting and funny.",
      use: {
        type: "order", ja: "あの[先生|せんせい]は{[面白い|おもしろい]}です。", en: "That teacher is fun.",
        pointIds: ["topic-wa", "copula-desu"], words: ["n5-ano", "sensei"],
        tiles: ["あの", "[先生|せんせい]は", "[面白い|おもしろい]", "です。"], decoys: ["の"]
      }
    },
    suki: {
      example: { ja: "[猫|ねこ]は{[好き|すき]}です。", en: "Cats, I like.", pointIds: ["topic-wa", "copula-desu"], words: ["n5-neko"] },
      note: "A な-adjective, not a verb. \"I like cats\" usually takes が, which comes later: [猫|ねこ]が[好き|すき]です.",
      use: {
        type: "order", ja: "[日本語|にほんご]は{[好き|すき]}です。", en: "Japanese, I like.",
        pointIds: ["topic-wa", "copula-desu"], words: ["nihongo"],
        tiles: ["[日本語|にほんご]は", "[好き|すき]", "です。"], decoys: ["じゃないです。"]
      }
    },
    "n5-deha": {
      partOfSpeech: "Conjunction",
      example: { ja: "{では}、これは[何|なん]ですか。", en: "Well then, what is this?", pointIds: ["topic-wa", "question-ka"], words: ["kore", "nani"] },
      note: "\"Well then.\" The same では starts the polite \"is not\": [学生|がくせい]ではありません.",
      use: {
        type: "gap", ja: "{では}、それは[誰|だれ]の[本|ほん]ですか。", en: "Well then, whose book is that?",
        pointIds: ["no-possession", "question-ka"], words: ["sore", "n5-dare", "hon"], choices: ["doko", "n5-kirei"]
      }
    },
    "n5-ja": {
      partOfSpeech: "Conjunction",
      example: { ja: "{じゃ}、あなたは[誰|だれ]ですか。", en: "Then who are you?", pointIds: ["topic-wa", "question-ka"], words: ["anata", "n5-dare"] },
      note: "The casual では. It is also the じゃ in じゃないです.",
      use: {
        type: "order", ja: "{じゃ}、[先生|せんせい]は[誰|だれ]ですか。", en: "Then who's the teacher?",
        pointIds: ["topic-wa", "question-ka"], words: ["sensei", "n5-dare"],
        tiles: ["じゃ、", "[先生|せんせい]は", "[誰|だれ]", "ですか。"], decoys: ["の"]
      }
    }
  };

  // A guided version of the first lesson. The saved word and lesson ids stay
  // the same; later lessons still use the general lesson player.
  const GREETINGS_GUIDE = {
  "intro": "Learn how a short conversation works: say hello, introduce yourself, exchange thanks and say goodbye.",
  "goal": "Read the explanation, follow the example, then try your own reply. Everything stays on the page.",
  "sections": [
    {
      "key": "hello",
      "title": "Start with the right hello",
      "rule": "Choose your greeting for the time of day.",
      "scene": "English “hello” works at any time. Japanese has three useful greetings to learn together. Picture arriving at class: the time tells you which one to use.",
      "words": [
        {
          "id": "vocab-ohayou-gozaimasu",
          "reading": "ohayō gozaimasu",
          "meaning": "Good morning",
          "cue": "In the morning",
          "note": "Use the full phrase to greet a teacher or someone you do not know well in the morning. ございます makes this the polite form. You will meet the shorter おはよう in the casual-replies lesson."
        },
        {
          "id": "vocab-konnichiwa",
          "reading": "konnichiwa",
          "meaning": "Hello / good afternoon",
          "cue": "During the day",
          "note": "Use this during the day, for example when you meet a classmate in the afternoon. The final は is written ha but pronounced wa."
        },
        {
          "id": "vocab-konbanwa",
          "reading": "konbanwa",
          "meaning": "Good evening",
          "cue": "In the evening",
          "note": "Use this when meeting someone in the evening. The ending は is also pronounced wa. It is a greeting when you arrive, rather than a way to say goodnight as you leave."
        }
      ],
      "dialogue": {
        "label": "Worked example · arrive at 8 am",
        "turns": [
          {
            "speaker": "You",
            "ja": "{おはようございます}。",
            "en": "Good morning.",
            "why": "It is morning, so you choose the polite morning greeting."
          },
          {
            "speaker": "Teacher",
            "ja": "おはようございます。",
            "en": "Good morning.",
            "why": "A greeting can be answered with the same greeting."
          }
        ],
        "ja": "You: {おはようございます}。\nTeacher: おはようございます。",
        "en": "You: Good morning.\nTeacher: Good morning."
      },
      "tip": {
        "title": "Write は, say wa",
        "text": "こんにちは and こんばんは end in は. In the typing box, konnichiha and konbanha produce those spellings. おはようございます can be typed ohayougozaimasu. You can refer to the examples while practicing."
      },
      "checks": [
        {
          "prompt": "It's 8 in the morning. Greet the person at the door.",
          "answer": "vocab-ohayou-gozaimasu",
          "choices": [
            "vocab-konbanwa",
            "vocab-ohayou-gozaimasu",
            "vocab-konnichiwa"
          ],
          "correct": "おはようございます is the polite morning greeting.",
          "feedback": [
            "こんばんは is for the evening. Picture arriving at breakfast time.",
            "",
            "こんにちは fits the daytime after the morning greeting. Here, it's still early morning."
          ],
          "stage": "Your turn"
        }
      ],
      "teaching": [
        {
          "title": "One job, three expressions",
          "text": "おはようございます is “good morning”. こんにちは is the daytime hello, and こんばんは is “good evening”. Each greets someone as you meet them. You do not need to add your name every time you say hello."
        }
      ]
    },
    {
      "key": "introduce",
      "title": "Build your first introduction",
      "rule": "はじめまして → your name + です → よろしくおねがいします",
      "scene": "Now you meet Ken for the first time. An introduction does three jobs: it marks the first meeting, tells him your name and ends with goodwill. Learn the three parts in that order.",
      "words": [
        {
          "id": "vocab-hajimemashite",
          "reading": "hajimemashite",
          "meaning": "Nice to meet you",
          "cue": "Open a first introduction",
          "note": "Start a first introduction with this. Once you know Ken, the next meeting only needs a greeting such as こんにちは."
        },
        {
          "id": "vocab-yoroshiku-onegaishimasu",
          "reading": "yoroshiku onegai shimasu",
          "meaning": "Pleased to meet you / I look forward to knowing you",
          "cue": "Close your introduction",
          "note": "Put this after giving your name. In an introduction it expresses goodwill towards the person you have just met. Learn the full expression together."
        },
        {
          "id": "vocab-kochirakoso",
          "reading": "kochira koso",
          "meaning": "Likewise / the pleasure is mine",
          "cue": "Return the friendly feeling",
          "note": "Ken can reply こちらこそ、よろしくおねがいします: “Likewise, pleased to meet you.” It returns the friendly feeling rather than starting another introduction."
        }
      ],
      "dialogue": {
        "label": "Worked example · build it one line at a time",
        "turns": [
          {
            "speaker": "You · 1. Open the first meeting",
            "ja": "{はじめまして}。",
            "en": "Nice to meet you.",
            "why": "This tells Ken it is your first introduction."
          },
          {
            "speaker": "You · 2. Give your name",
            "ja": "マイです。",
            "en": "I’m Mai.",
            "why": "Here your example name is Mai. Put the name first and です after it."
          },
          {
            "speaker": "You · 3. Finish the introduction",
            "ja": "{よろしくおねがいします}。",
            "en": "Pleased to meet you.",
            "why": "This is the friendly closing. It follows the name line."
          },
          {
            "speaker": "Your new classmate",
            "ja": "{こちらこそ}、よろしくおねがいします。",
            "en": "Likewise, pleased to meet you.",
            "why": "こちらこそ returns your goodwill: “Likewise.”"
          }
        ],
        "ja": "You · 1. Open the first meeting: {はじめまして}。\nYou · 2. Give your name: マイです。\nYou · 3. Finish the introduction: {よろしくおねがいします}。\nYour new classmate: {こちらこそ}、よろしくおねがいします。",
        "en": "You · 1. Open the first meeting: Nice to meet you.\nYou · 2. Give your name: I’m Mai.\nYou · 3. Finish the introduction: Pleased to meet you.\nYour new classmate: Likewise, pleased to meet you."
      },
      "tip": {
        "title": "Put the whole introduction together",
        "text": "はじめまして。マイです。よろしくおねがいします。 You have now said all three parts. When Ken replies こちらこそ, he is returning the friendly feeling."
      },
      "checks": [],
      "scaffold": {
        "title": "Now change just the name",
        "ja": "マイです。 → ケンです。",
        "text": "マイです means “I’m Mai.” ケンです means “I’m Ken.” To make the introduction yours, replace the name and keep です. Then use the same opening and closing."
      },
      "practice": {
        "id": "introduction-recall",
        "prompt": "Introduce yourself as Ken. Put the pieces in order.",
        "translation": "Nice to meet you. I’m Ken. Pleased to meet you.",
        "tiles": [
          "はじめまして。",
          "ケンです。",
          "よろしくおねがいします。"
        ],
        "decoys": [
          "マイです。",
          "さようなら。"
        ],
        "correct": "You opened the first meeting, gave your name politely and closed the introduction.",
        "explain": "You are Ken here, so the name changes to ケン and です stays. The introduction opens with はじめまして and closes with よろしくおねがいします."
      },
      "teaching": [
        {
          "title": "Why are there two “nice to meet you” phrases?",
          "text": "はじめまして opens the first meeting: “Nice to meet you.” よろしくおねがいします closes your introduction with a wish for a good relationship. English may translate both as “nice to meet you”, but they have different places in this exchange."
        }
      ]
    },
    {
      "key": "kindness",
      "title": "Thank someone — and answer their thanks",
      "rule": "You receive help → ありがとうございます · Someone thanks you → どういたしまして",
      "scene": "Imagine your notebook falls near Ken. He is facing away. First you get his attention. He picks it up and hands it back. Now you have a reason to thank him.",
      "words": [
        {
          "id": "vocab-sumimasen",
          "reading": "sumimasen",
          "meaning": "Excuse me / sorry",
          "cue": "Get attention or apologise",
          "note": "Here it means “excuse me”: you need someone’s attention. It can also mean “sorry”, such as after bumping into someone. The situation tells you which meaning is intended."
        },
        {
          "id": "vocab-arigatou-gozaimasu",
          "reading": "arigatō gozaimasu",
          "meaning": "Thank you",
          "cue": "Someone has helped you",
          "note": "Say this after someone helps you. In this scene you received your notebook back, so you give the thanks. This is the full polite phrase."
        },
        {
          "id": "vocab-douitashimashite",
          "reading": "dō itashimashite",
          "meaning": "You're welcome",
          "cue": "Reply to a thank you",
          "note": "Say this as a reply to thanks. It is useful to recognise and practice, although everyday speakers also use other modest replies."
        }
      ],
      "dialogue": {
        "label": "Worked example · follow the help",
        "turns": [
          {
            "speaker": "You",
            "when": "Ken is facing away",
            "ja": "{すみません}。",
            "en": "Excuse me.",
            "why": "You get his attention before the favour."
          },
          {
            "speaker": "You",
            "when": "Ken picks up your notebook and returns it",
            "ja": "{ありがとうございます}。",
            "en": "Thank you.",
            "why": "You received the help, so you thank Ken."
          },
          {
            "speaker": "Ken",
            "ja": "{どういたしまして}。",
            "en": "You’re welcome.",
            "why": "Ken provided the help, so he replies to your thanks."
          }
        ],
        "ja": "You: {すみません}。\nYou: {ありがとうございます}。\nKen: {どういたしまして}。",
        "en": "You: Excuse me.\nYou: Thank you.\nKen: You’re welcome."
      },
      "tip": {
        "title": "Swap the people, keep the roles",
        "text": "If you pick up Ken’s notebook, Ken says ありがとうございます and you can reply どういたしまして. The expressions follow who is thanking whom, not a fixed speaker."
      },
      "checks": [
        {
          "prompt": "This time you return Ken’s notebook. Complete your reply to his thanks.",
          "answer": "vocab-douitashimashite",
          "choices": [
            "vocab-arigatou-gozaimasu",
            "vocab-douitashimashite",
            "vocab-sumimasen"
          ],
          "correct": "どういたしまして replies to Ken’s thanks. The roles changed: this time you helped him.",
          "feedback": [
            "Ken is giving the thanks because you helped him. Choose the reply from the person who helped.",
            "",
            "すみません gets attention or apologises. Ken is already thanking you, so answer his thanks."
          ],
          "stage": "Your turn · swap roles",
          "ja": "ケン: ありがとうございます。\nYou: ____。"
        }
      ],
      "teaching": [
        {
          "title": "Keep track of who helped",
          "text": "ありがとうございます is what the person receiving help says. どういたしまして is a reply from the person who helped. They are two sides of the same exchange. すみません comes earlier here: you use it to get Ken’s attention before he helps."
        }
      ]
    },
    {
      "key": "goodbye",
      "title": "Finish with the message you mean",
      "rule": "See you again → では、また · Goodbye → さようなら · Stay well → お元気で",
      "scene": "At the end of a conversation, choose what you want your goodbye to say. You can look forward to meeting again, simply say goodbye, or wish someone well while you are apart.",
      "words": [
        {
          "id": "vocab-dewa-mata",
          "reading": "dewa, mata",
          "meaning": "See you / until next time",
          "cue": "You expect to meet again",
          "note": "A useful everyday parting when you expect to meet again. The message is “until next time”. You may also hear friends say じゃ、また."
        },
        {
          "id": "vocab-sayounara",
          "reading": "sayōnara",
          "meaning": "Goodbye",
          "cue": "Recognise a farewell",
          "note": "Recognise it as “goodbye”, including in some school routines. In other settings it can feel more formal or final than “see you”. It does not always mean goodbye forever."
        },
        {
          "id": "vocab-ogenkide",
          "reading": "o-genki de",
          "meaning": "Take care / stay well",
          "cue": "Someone is going away for a while",
          "note": "Use it to wish someone well when you part for a while. おげんきで means “stay well”; おげんきですか asks “How are you?” Notice the different ending."
        }
      ],
      "dialogue": {
        "label": "Worked example · two reasons for parting",
        "turns": [
          {
            "speaker": "You",
            "when": "After class · you expect to meet Ken next week",
            "ja": "{では、また}。",
            "en": "See you / until next time.",
            "why": "You are looking forward to meeting again."
          },
          {
            "speaker": "You",
            "when": "Another classmate is moving away for a year",
            "ja": "{さようなら}。{お[元気|げんき]で}。",
            "en": "Goodbye. Take care.",
            "why": "You end the meeting and add a wish that they stay well."
          }
        ],
        "ja": "You: {では、また}。\nYou: {さようなら}。{お[元気|げんき]で}。",
        "en": "You: See you / until next time.\nYou: Goodbye. Take care."
      },
      "tip": {
        "title": "Bring an earlier phrase back",
        "text": "If the classmate helped you before leaving, you can thank them first: ありがとうございます。 Then add your farewell and おげんきで. You are combining phrases you already understand."
      },
      "checks": [],
      "practice": {
        "id": "parting-recall",
        "prompt": "Thank a classmate, then say goodbye and wish them well. Put the pieces in order.",
        "translation": "Thank you. Goodbye. Take care.",
        "tiles": [
          "ありがとうございます。",
          "さようなら。",
          "お[元気|げんき]で。"
        ],
        "decoys": [
          "どういたしまして。",
          "はじめまして。"
        ],
        "correct": "You thanked them for the help, ended the conversation and wished them well. Each phrase does a clear job.",
        "explain": "どういたしまして answers someone else’s thanks, and はじめまして opens a first meeting. Here you thank them, say goodbye, then wish them well."
      },
      "teaching": [
        {
          "title": "The expressions can work together",
          "text": "では、また means “until next time”: また carries the idea of “again”. さようなら is a farewell. お元気で adds a wish that the person stays well, especially during a longer separation. That is why “さようなら。お元気で。” makes sense as two messages together."
        }
      ]
    }
  ]
};

  // The final check asks for the intention in a new scene, rather than
  // displaying an English translation of the answer. Every distractor has
  // feedback explaining the distinction the learner needs.
  const GREETINGS_RECALL = [
    ["vocab-hajimemashite", "You're introduced to a new classmate for the very first time. Open your introduction.", ["vocab-konnichiwa", "vocab-dewa-mata"], "はじめまして opens a first introduction.", ["こんにちは is a daytime hello. This question asks for the phrase that opens a first introduction.", "では、また ends a meeting; you're just meeting this person."]],
    ["vocab-yoroshiku-onegaishimasu", "You've said はじめまして and your name. Add the friendly closing of your introduction.", ["vocab-hajimemashite", "vocab-arigatou-gozaimasu"], "よろしくおねがいします closes your introduction with a friendly wish for the relationship.", ["はじめまして opens the introduction. You have already said it.", "ありがとうございます is a thank you. Here you're closing an introduction."]],
    ["vocab-konnichiwa", "It's 3 pm. Say hello to a neighbour you already know.", ["vocab-ohayou-gozaimasu", "vocab-konbanwa"], "こんにちは fits this afternoon meeting.", ["おはようございます is the morning greeting. It's afternoon here.", "こんばんは is the evening greeting. It's afternoon here."]],
    ["vocab-konbanwa", "You arrive at an evening class. Greet the person at the door.", ["vocab-konnichiwa", "vocab-ohayou-gozaimasu"], "こんばんは is your evening hello.", ["こんにちは fits the daytime. This class is in the evening.", "おはようございます is for the morning, not the evening."]],
    ["vocab-sumimasen", "Someone is blocking the doorway. Politely get their attention before asking to pass.", ["vocab-douitashimashite", "vocab-ohayou-gozaimasu"], "すみません is useful for politely getting attention.", ["どういたしまして replies to thanks. You need to get attention here.", "おはようございます greets someone in the morning; it doesn't express “excuse me”."]],
    ["vocab-ohayou-gozaimasu", "It's 7 am. Politely greet your host as you arrive for breakfast.", ["vocab-konbanwa", "vocab-konnichiwa"], "おはようございます is the polite morning greeting.", ["こんばんは is for the evening. Picture arriving for breakfast.", "こんにちは is a daytime hello; this scene calls for the morning greeting."]],
    ["vocab-sayounara", "Which expression is a farewell, rather than a first introduction or a thank you?", ["vocab-arigatou-gozaimasu", "vocab-hajimemashite"], "さようなら is a farewell. It is also used in some school routines; it does not always mean goodbye forever.", ["ありがとうございます gives thanks. Choose the farewell.", "はじめまして opens a first meeting. Choose the farewell."]],
    ["vocab-arigatou-gozaimasu", "A classmate lends you a pen. Give them a polite thank you.", ["vocab-douitashimashite", "vocab-yoroshiku-onegaishimasu"], "ありがとうございます thanks the person who helped you.", ["どういたしまして is the reply from the person being thanked. You're giving the thanks.", "よろしくおねがいします can close an introduction. Here, thank them for the pen."]],
    ["vocab-douitashimashite", "You lend someone a pen. They say ありがとうございます. Use the reply to thanks taught here.", ["vocab-hajimemashite", "vocab-arigatou-gozaimasu"], "どういたしまして answers the other person's thanks.", ["はじめまして introduces you at a first meeting. The other person is thanking you.", "ありがとうございます gives thanks. In this scene, you are replying to thanks."]],
    ["vocab-kochirakoso", "A new classmate says よろしくおねがいします. Before repeating that phrase, say “likewise”.", ["vocab-douitashimashite", "vocab-sumimasen"], "こちらこそ returns the friendly feeling: こちらこそ、よろしくおねがいします.", ["どういたしまして answers thanks for a kindness. Here you're returning a friendly introduction.", "すみません gets attention or apologises. Here you want to return their friendly feeling."]],
    ["vocab-dewa-mata", "You're leaving a study group that meets every week. Say “until next time”.", ["vocab-sayounara", "vocab-ogenkide"], "では、また makes meeting again part of the goodbye.", ["さようなら is a farewell, but では、また is the phrase that explicitly means “until next time”.", "おげんきで wishes someone well, especially while apart for a while. Here choose “until next time”."]],
    ["vocab-ogenkide", "Your host is leaving on a long trip. Wish them well while you're apart.", ["vocab-dewa-mata", "vocab-arigatou-gozaimasu"], "おげんきで means “take care / stay well” as you part.", ["では、また is “until next time”. This question asks for a wish that they stay well.", "ありがとうございます gives thanks. You're wishing someone well here."]]
  ];
  GREETINGS_RECALL.forEach(([id, prompt, choices, correct, feedback]) => {
    const entry = WORDS[id];
    // Keep the original word's marked-up spelling (including 元気).
    const answer = entry.use.ja.match(/\{([^}]*)\}/u)[1];
    entry.use = {
      type: "gap", ja: `{${answer}}。`, en: correct, prompt,
      pointIds: [], words: [], choices, correct,
      feedback: Object.fromEntries(choices.map((choice, index) => [choice, feedback[index]]))
    };
  });

  // Lesson 1 examples follow the same situations as the guided page.
  Object.entries({
  "vocab-hajimemashite": {
    "example": {
      "ja": "{はじめまして}。マイです。",
      "en": "Nice to meet you. I’m Mai.",
      "pointIds": [
        "copula-desu"
      ],
      "words": []
    },
    "note": "Use it when you meet a person for the first time. It isn't the hello you repeat every day."
  },
  "vocab-yoroshiku-onegaishimasu": {
    "example": {
      "ja": "はじめまして。マイです。{よろしくおねがいします}。",
      "en": "Nice to meet you. I’m Mai. Pleased to meet you.",
      "pointIds": [
        "copula-desu"
      ],
      "words": [
        "vocab-hajimemashite"
      ]
    },
    "note": "Here it means something like “I look forward to knowing you.” Learn it as one friendly phrase, not a word-for-word translation."
  },
  "vocab-konnichiwa": {
    "example": {
      "ja": "マイ: {こんにちは}。\nケン: こんにちは。",
      "en": "Mai: Hello. Ken: Hello.",
      "pointIds": [],
      "words": []
    },
    "note": "Use it as a daytime greeting. The final は sounds like wa, not ha."
  },
  "vocab-konbanwa": {
    "example": {
      "ja": "マイ: {こんばんは}。\nケン: こんばんは。",
      "en": "Mai: Good evening. Ken: Good evening.",
      "pointIds": [],
      "words": []
    },
    "note": "A hello when you meet someone in the evening. Here too, the final は sounds like wa."
  },
  "vocab-ohayou-gozaimasu": {
    "example": {
      "ja": "マイ: {おはようございます}。\nケン: おはようございます。",
      "en": "Mai: Good morning. Ken: Good morning.",
      "pointIds": [],
      "words": []
    },
    "note": "A polite morning greeting. With friends you may hear the shorter おはよう."
  },
  "vocab-sumimasen": {
    "example": {
      "ja": "{すみません}。",
      "en": "Excuse me. (Getting someone’s attention.)",
      "pointIds": [],
      "words": []
    },
    "note": "Use it to politely interrupt or say sorry. It can also acknowledge the trouble someone went to for you; here, practice its “excuse me” use first."
  },
  "vocab-arigatou-gozaimasu": {
    "example": {
      "ja": "{ありがとうございます}。",
      "en": "Thank you. (Someone has just helped you.)",
      "pointIds": [],
      "words": []
    },
    "note": "A polite thank you. With friends you may hear the shorter ありがとう. Keep the full phrase for this lesson."
  },
  "vocab-douitashimashite": {
    "example": {
      "ja": "マイ: ありがとうございます。\nケン: {どういたしまして}。",
      "en": "Mai: Thank you. Ken: You’re welcome.",
      "pointIds": [],
      "words": [
        "vocab-arigatou-gozaimasu"
      ]
    },
    "note": "A clear reply to thanks. It's useful to recognise, though in everyday conversation people often use shorter, modest replies."
  },
  "vocab-kochirakoso": {
    "example": {
      "ja": "マイ: よろしくおねがいします。\nケン: {こちらこそ}、よろしくおねがいします。",
      "en": "Mai: Pleased to meet you. Ken: Likewise, pleased to meet you.",
      "pointIds": [],
      "words": [
        "vocab-yoroshiku-onegaishimasu"
      ]
    },
    "note": "After someone says よろしくおねがいします, こちらこそ returns the feeling. It isn't a general replacement for “you're welcome”."
  },
  "vocab-dewa-mata": {
    "example": {
      "ja": "マイ: {では、また}。\nケン: では、また。",
      "en": "Mai: See you. Ken: See you.",
      "pointIds": [],
      "words": []
    },
    "note": "A useful everyday parting phrase. Friends often shorten it to じゃ、また. また carries the idea of “again”."
  },
  "vocab-sayounara": {
    "example": {
      "ja": "マイ: {さようなら}。\nケン: さようなら。",
      "en": "Mai: Goodbye. Ken: Goodbye.",
      "pointIds": [],
      "words": []
    },
    "note": "A goodbye, including in some school routines. It can sound more formal or final in other situations, but it does not always mean “goodbye forever”."
  },
  "vocab-ogenkide": {
    "example": {
      "ja": "さようなら。{お[元気|げんき]で}。",
      "en": "Goodbye. Take care.",
      "pointIds": [],
      "words": [
        "vocab-sayounara"
      ]
    },
    "note": "A farewell wishing someone well during a longer separation. This isn't the question おげんきですか (“How are you?”)."
  }
}).forEach(([id, entry]) => Object.assign(WORDS[id], entry));

  // Vocabulary review: keep the expanded first unit fully playable.
  Object.assign(WORDS, {
  "vocab-igirisu": {
    "example": {
      "ja": "ケンさんは{イギリス}の[学生|がくせい]です。",
      "en": "Ken is a student from the United Kingdom.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ]
    },
    "note": "The United Kingdom or Britain in this country vocabulary. England specifically is イングランド.",
    "use": {
      "type": "gap",
      "ja": "ケンさんは{イギリス}の[学生|がくせい]です。",
      "en": "Ken is a student from the United Kingdom.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ],
      "choices": [
        "nihon",
        "vocab-nihonjin",
        "n5-kuni"
      ]
    }
  },
  "vocab-igirisujin": {
    "example": {
      "ja": "ケンさんは{[イギリス人|イギリスじん]}です。",
      "en": "Ken is British.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "note": "イギリス + the nationality suffix じん. It means British, not only English.",
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[イギリス人|イギリスじん]}です。",
      "en": "Ken is British.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "nihon",
        "vocab-nihonjin",
        "n5-kuni"
      ]
    }
  },
  "vocab-chuugoku": {
    "example": {
      "ja": "ケンさんは{[中国|ちゅうごく]}の[学生|がくせい]です。",
      "en": "Ken is a student from China.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[中国|ちゅうごく]}の[学生|がくせい]です。",
      "en": "Ken is a student from China.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ],
      "choices": [
        "vocab-kankoku",
        "vocab-oosutoraria",
        "vocab-suweeden"
      ]
    }
  },
  "vocab-kankoku": {
    "example": {
      "ja": "ケンさんは{[韓国|かんこく]}の[学生|がくせい]です。",
      "en": "Ken is a student from South Korea.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ]
    },
    "note": "South Korea. The Korean language is かんこくご.",
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[韓国|かんこく]}の[学生|がくせい]です。",
      "en": "Ken is a student from South Korea.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-oosutoraria",
        "vocab-suweeden"
      ]
    }
  },
  "vocab-oosutoraria": {
    "example": {
      "ja": "ケンさんは{オーストラリア}の[学生|がくせい]です。",
      "en": "Ken is a student from Australia.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{オーストラリア}の[学生|がくせい]です。",
      "en": "Ken is a student from Australia.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-kankoku",
        "vocab-suweeden"
      ]
    }
  },
  "vocab-suweeden": {
    "example": {
      "ja": "ケンさんは{スウェーデン}の[学生|がくせい]です。",
      "en": "Ken is a student from Sweden.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{スウェーデン}の[学生|がくせい]です。",
      "en": "Ken is a student from Sweden.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-kankoku",
        "vocab-oosutoraria"
      ]
    }
  },
  "vocab-firipin": {
    "example": {
      "ja": "ケンさんは{フィリピン}の[学生|がくせい]です。",
      "en": "Ken is a student from the Philippines.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{フィリピン}の[学生|がくせい]です。",
      "en": "Ken is a student from the Philippines.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-kankoku",
        "vocab-oosutoraria"
      ]
    }
  },
  "vocab-amerikajin": {
    "example": {
      "ja": "ケンさんは{[アメリカ人|アメリカじん]}です。",
      "en": "Ken is American.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[アメリカ人|アメリカじん]}です。",
      "en": "Ken is American.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-kankoku",
        "vocab-oosutoraria"
      ]
    }
  },
  "vocab-chuugokujin": {
    "example": {
      "ja": "ケンさんは{[中国人|ちゅうごくじん]}です。",
      "en": "Ken is Chinese.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[中国人|ちゅうごくじん]}です。",
      "en": "Ken is Chinese.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-kankoku",
        "vocab-oosutoraria"
      ]
    }
  },
  "vocab-kankokujin": {
    "example": {
      "ja": "ケンさんは{[韓国人|かんこくじん]}です。",
      "en": "Ken is South Korean.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[韓国人|かんこくじん]}です。",
      "en": "Ken is South Korean.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-kankoku",
        "vocab-oosutoraria"
      ]
    }
  },
  "vocab-oosutorariajin": {
    "example": {
      "ja": "ケンさんは{[オーストラリア人|オーストラリアじん]}です。",
      "en": "Ken is Australian.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[オーストラリア人|オーストラリアじん]}です。",
      "en": "Ken is Australian.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-kankoku",
        "vocab-oosutoraria"
      ]
    }
  },
  "vocab-kanada": {
    "example": {
      "ja": "ケンさんは{カナダ}の[学生|がくせい]です。",
      "en": "Ken is a student from Canada.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{カナダ}の[学生|がくせい]です。",
      "en": "Ken is a student from Canada.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-kankoku",
        "vocab-oosutoraria"
      ]
    }
  },
  "vocab-doitsu": {
    "example": {
      "ja": "ケンさんは{ドイツ}の[学生|がくせい]です。",
      "en": "Ken is a student from Germany.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{ドイツ}の[学生|がくせい]です。",
      "en": "Ken is a student from Germany.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-kankoku",
        "vocab-oosutoraria"
      ]
    }
  },
  "vocab-indo": {
    "example": {
      "ja": "ケンさんは{インド}の[学生|がくせい]です。",
      "en": "Ken is a student from India.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{インド}の[学生|がくせい]です。",
      "en": "Ken is a student from India.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san",
        "gakusei"
      ],
      "choices": [
        "vocab-chuugoku",
        "vocab-kankoku",
        "vocab-oosutoraria"
      ]
    }
  },
  "vocab-senkou": {
    "example": {
      "ja": "[私|わたし]の{[専攻|せんこう]}は[日本語|にほんご]です。",
      "en": "My major is Japanese.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "nihongo"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の{[専攻|せんこう]}は[日本語|にほんご]です。",
      "en": "My major is Japanese.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "nihongo"
      ],
      "choices": [
        "vocab-kagaku",
        "vocab-keizai",
        "vocab-seiji"
      ]
    }
  },
  "vocab-kagaku": {
    "example": {
      "ja": "[私|わたし]の[専攻|せんこう]は{[科学|かがく]}です。",
      "en": "My major is science.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の[専攻|せんこう]は{[科学|かがく]}です。",
      "en": "My major is science.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ],
      "choices": [
        "vocab-senkou",
        "vocab-keizai",
        "vocab-seiji"
      ]
    }
  },
  "vocab-keizai": {
    "example": {
      "ja": "[私|わたし]の[専攻|せんこう]は{[経済|けいざい]}です。",
      "en": "My major is economics.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の[専攻|せんこう]は{[経済|けいざい]}です。",
      "en": "My major is economics.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ],
      "choices": [
        "vocab-senkou",
        "vocab-kagaku",
        "vocab-seiji"
      ]
    }
  },
  "vocab-seiji": {
    "example": {
      "ja": "[私|わたし]の[専攻|せんこう]は{[政治|せいじ]}です。",
      "en": "My major is politics.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の[専攻|せんこう]は{[政治|せいじ]}です。",
      "en": "My major is politics.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ],
      "choices": [
        "vocab-senkou",
        "vocab-kagaku",
        "vocab-keizai"
      ]
    }
  },
  "vocab-bungaku": {
    "example": {
      "ja": "[私|わたし]の[専攻|せんこう]は{[文学|ぶんがく]}です。",
      "en": "My major is literature.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の[専攻|せんこう]は{[文学|ぶんがく]}です。",
      "en": "My major is literature.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ],
      "choices": [
        "vocab-senkou",
        "vocab-kagaku",
        "vocab-keizai"
      ]
    }
  },
  "vocab-rekishi": {
    "example": {
      "ja": "[私|わたし]の[専攻|せんこう]は{[歴史|れきし]}です。",
      "en": "My major is history.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の[専攻|せんこう]は{[歴史|れきし]}です。",
      "en": "My major is history.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ],
      "choices": [
        "vocab-senkou",
        "vocab-kagaku",
        "vocab-keizai"
      ]
    }
  },
  "vocab-seibutsugaku": {
    "example": {
      "ja": "[私|わたし]の[専攻|せんこう]は{[生物学|せいぶつがく]}です。",
      "en": "My major is biology.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の[専攻|せんこう]は{[生物学|せいぶつがく]}です。",
      "en": "My major is biology.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ],
      "choices": [
        "vocab-senkou",
        "vocab-kagaku",
        "vocab-keizai"
      ]
    }
  },
  "vocab-jinruigaku": {
    "example": {
      "ja": "[私|わたし]の[専攻|せんこう]は{[人類学|じんるいがく]}です。",
      "en": "My major is anthropology.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の[専攻|せんこう]は{[人類学|じんるいがく]}です。",
      "en": "My major is anthropology.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ],
      "choices": [
        "vocab-senkou",
        "vocab-kagaku",
        "vocab-keizai"
      ]
    }
  },
  "vocab-kokusaikankei": {
    "example": {
      "ja": "[私|わたし]の[専攻|せんこう]は{[国際関係|こくさいかんけい]}です。",
      "en": "My major is international relations.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の[専攻|せんこう]は{[国際関係|こくさいかんけい]}です。",
      "en": "My major is international relations.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ],
      "choices": [
        "vocab-senkou",
        "vocab-kagaku",
        "vocab-keizai"
      ]
    }
  },
  "vocab-ajiakenkyuu": {
    "example": {
      "ja": "[私|わたし]の[専攻|せんこう]は{[アジア研究|アジアけんきゅう]}です。",
      "en": "My major is Asian studies.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の[専攻|せんこう]は{[アジア研究|アジアけんきゅう]}です。",
      "en": "My major is Asian studies.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ],
      "choices": [
        "vocab-senkou",
        "vocab-kagaku",
        "vocab-keizai"
      ]
    }
  },
  "vocab-bijinesu": {
    "example": {
      "ja": "[私|わたし]の[専攻|せんこう]は{ビジネス}です。",
      "en": "My major is business.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の[専攻|せんこう]は{ビジネス}です。",
      "en": "My major is business.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi",
        "vocab-senkou"
      ],
      "choices": [
        "vocab-senkou",
        "vocab-kagaku",
        "vocab-keizai"
      ]
    }
  },
  "vocab-daigakusei": {
    "example": {
      "ja": "ケンさんは{[大学生|だいがくせい]}です。",
      "en": "Ken is a university student.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[大学生|だいがくせい]}です。",
      "en": "Ken is a university student.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-daigakuinsei",
        "vocab-koukousei",
        "vocab-ichinensei"
      ]
    }
  },
  "vocab-daigakuinsei": {
    "example": {
      "ja": "ケンさんは{[大学院生|だいがくいんせい]}です。",
      "en": "Ken is a graduate student.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[大学院生|だいがくいんせい]}です。",
      "en": "Ken is a graduate student.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-daigakusei",
        "vocab-koukousei",
        "vocab-ichinensei"
      ]
    }
  },
  "vocab-koukousei": {
    "example": {
      "ja": "ケンさんは{[高校生|こうこうせい]}です。",
      "en": "Ken is a high school student.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[高校生|こうこうせい]}です。",
      "en": "Ken is a high school student.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-daigakusei",
        "vocab-daigakuinsei",
        "vocab-ichinensei"
      ]
    }
  },
  "vocab-nensei": {
    "example": {
      "ja": "ケンさんはいち{[年生|ねんせい]}です。",
      "en": "Ken is a first year student.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "order",
      "ja": "ケンさんはいち{[年生|ねんせい]}です。",
      "en": "Ken is a first year student.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "tiles": [
        "ケンさんは",
        "いち[年生|ねんせい]",
        "です。"
      ]
    }
  },
  "vocab-ichinensei": {
    "example": {
      "ja": "ケンさんは{[一年生|いちねんせい]}です。",
      "en": "Ken is a first year student.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[一年生|いちねんせい]}です。",
      "en": "Ken is a first year student.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-daigakusei",
        "vocab-daigakuinsei",
        "vocab-koukousei"
      ]
    }
  },
  "vocab-kaishain": {
    "example": {
      "ja": "ケンさんは{[会社員|かいしゃいん]}です。",
      "en": "Ken is a company employee.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[会社員|かいしゃいん]}です。",
      "en": "Ken is a company employee.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-daigakusei",
        "vocab-daigakuinsei",
        "vocab-koukousei"
      ]
    }
  },
  "vocab-kangoshi": {
    "example": {
      "ja": "ケンさんは{[看護師|かんごし]}です。",
      "en": "Ken is a nurse.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[看護師|かんごし]}です。",
      "en": "Ken is a nurse.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-daigakusei",
        "vocab-daigakuinsei",
        "vocab-koukousei"
      ]
    }
  },
  "vocab-bengoshi": {
    "example": {
      "ja": "ケンさんは{[弁護士|べんごし]}です。",
      "en": "Ken is a lawyer.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "ケンさんは{[弁護士|べんごし]}です。",
      "en": "Ken is a lawyer.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-daigakusei",
        "vocab-daigakuinsei",
        "vocab-koukousei"
      ]
    }
  },
  "vocab-shufu": {
    "example": {
      "ja": "マイさんは{[主婦|しゅふ]}です。",
      "en": "Mai is a homemaker.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "マイさんは{[主婦|しゅふ]}です。",
      "en": "Mai is a homemaker.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "n5-san"
      ],
      "choices": [
        "vocab-daigakusei",
        "vocab-daigakuinsei",
        "vocab-koukousei"
      ]
    }
  },
  "vocab-denwabangou": {
    "example": {
      "ja": "[私|わたし]の{[電話番号|でんわばんごう]}です。",
      "en": "It is my telephone number.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "[私|わたし]の{[電話番号|でんわばんごう]}です。",
      "en": "It is my telephone number.",
      "pointIds": [
        "no-possession",
        "copula-desu"
      ],
      "words": [
        "watashi"
      ],
      "choices": [
        "vocab-daigakusei",
        "vocab-daigakuinsei",
        "vocab-koukousei"
      ]
    }
  },
  "vocab-suuji": {
    "example": {
      "ja": "これは{[数字|すうじ]}です。",
      "en": "This is a numeral.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "kore"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "これは{[数字|すうじ]}です。",
      "en": "This is a numeral.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "kore"
      ],
      "choices": [
        "vocab-daigakusei",
        "vocab-daigakuinsei",
        "vocab-koukousei"
      ]
    }
  },
  "vocab-aisatsu": {
    "example": {
      "ja": "これは{[挨拶|あいさつ]}です。",
      "en": "This is a greeting.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "kore"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "これは{[挨拶|あいさつ]}です。",
      "en": "This is a greeting.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "kore"
      ],
      "choices": [
        "vocab-ojigi",
        "vocab-ohayou"
      ]
    }
  },
  "vocab-ojigi": {
    "example": {
      "ja": "これは{[お辞儀|おじぎ]}です。",
      "en": "This is a bow.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "kore"
      ]
    },
    "use": {
      "type": "gap",
      "ja": "これは{[お辞儀|おじぎ]}です。",
      "en": "This is a bow.",
      "pointIds": [
        "topic-wa",
        "copula-desu"
      ],
      "words": [
        "kore"
      ],
      "choices": [
        "vocab-aisatsu",
        "vocab-ohayou"
      ]
    }
  },
  "vocab-ohayou": {
    "example": {
      "ja": "{おはよう}。",
      "en": "Good morning. (Casual greeting.)",
      "pointIds": [],
      "words": []
    },
    "use": {
      "type": "gap",
      "ja": "{おはよう}。",
      "en": "Good morning. (Casual greeting.)",
      "pointIds": [],
      "words": [],
      "choices": [
        "vocab-ohayou-gozaimasu",
        "vocab-konbanwa"
      ]
    }
  },
  "n5-doumo": {
    "partOfSpeech": "Expression",
    "example": {
      "ja": "{どうも}。",
      "en": "Thanks.",
      "pointIds": [],
      "words": []
    },
    "note": "A short thanks or hello. Before ありがとうございます it means \"very much\".",
    "use": {
      "type": "gap",
      "ja": "{どうも}ありがとうございます。",
      "en": "Thank you very much.",
      "pointIds": [],
      "words": [
        "vocab-arigatou-gozaimasu"
      ],
      "choices": [
        "n5-sou",
        "n5-hontou"
      ]
    }
  }
});

  return Object.freeze({ SCHEMA_VERSION, PLACEMENT_VERSION: 1, WORDS: Object.freeze(WORDS), GUIDES: Object.freeze({ "first-sentences-greetings": GREETINGS_GUIDE }) });
});
