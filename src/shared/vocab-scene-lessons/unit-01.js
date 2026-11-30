(function exposeVocabSceneLessonsUnit01(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabSceneLessonUnits = root.VocabSceneLessonUnits || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabSceneLessonsUnit01() {
  "use strict";

  // Unit 1 · Meeting people: its scene lessons, in the format described in
  // ../vocab-scene-lessons-data.js, keyed by lesson id.
  // These are first lessons for N5 beginners. Build the core exchanges from
  // noun sentences (です, ですか, は, の) and familiar fixed expressions.
  // Keep questions connected to the previous answer. Do not add untaught
  // verb forms just to make a conversation sound more fluent.

  // How to review a lesson's cards in Anki: the end of every lesson's Anki step.
  const ANKI_GUIDE = Object.freeze([
    ["Today", "Open Anki and study today's new cards. A few minutes is enough."],
    ["Out loud", "On a say-it card, say the Japanese out loud before you show the answer, with the small bow if you like."],
    ["Be honest", "Press Again whenever you hesitated or got it wrong. Anki brings it back sooner; that's how it sticks."],
    ["Little and often", "Come back each day for the reviews Anki gives you. Short daily sessions beat one long one."]
  ]);

  // ---- Unit 1 · Lesson 1 · Hellos and introductions ---------------------------------

  const HELLOS = {
    minutes: 10,
    intro: "Greet someone, introduce yourself, and respond to their introduction. Learn each phrase, hear it and use it, then check yourself and send the lesson to your Skoura N5 Vocab deck in Anki.",
    // Taught as a Grammar lesson (vocab-lesson-controller.js): the opening
    // moment, then the six phrases three at a time — the three greetings, a
    // round using them, the three of an introduction — and your own
    // introduction at the end. The scenes below feed the lesson check.
    lead: [
      {
        // The opening moment as a conversation beside its picture (いらすとや,
        // through src/shared/pictures.js): Play the scene says the lines in
        // turn. Mai's lines are on the right; the lesson ends with you saying them.
        type: "scene",
        title: "Start with a real moment",
        time: "8:50",
        place: "The seat next to you",
        picture: "classroom",
        items: [
          // One line each, the speaker as its label, so a listen button
          // says only that line's Japanese.
          { label: "ケン · Ken, a new classmate", ja: "{おはようございます}。", romaji: "Ohayō gozaimasu.", en: "Good morning." },
          { label: "マイ · Mai", mine: true, ja: "{おはようございます}。", romaji: "Ohayō gozaimasu.", en: "Good morning." },
          { label: "ケン · Ken", ja: "{はじめまして}。ケンです。{よろしくおねがいします}。", romaji: "Hajimemashite. Ken desu. Yoroshiku onegaishimasu.", en: "I'm Ken. Nice to meet you." },
          { label: "マイ · Mai", mine: true, ja: "マイです。{こちらこそ}、{よろしくおねがいします}。", romaji: "Mai desu. Kochira koso, yoroshiku onegaishimasu.", en: "I'm Mai. Nice to meet you, too." }
        ]
      },
      { type: "text", text: "The first morning of a short Japanese course. Mai and Ken haven't met; Ken sits down next to her while they wait for the teacher. You'll also learn the daytime and evening greetings, and by the end you'll say Mai's part yourself, with your own name." },
      {
        type: "list",
        title: "By the end of this lesson you can",
        items: [
          "Greet anyone at the right time of day: おはようございます, こんにちは and こんばんは.",
          "Introduce yourself with はじめまして, your name and よろしくおねがいします.",
          "Understand こちらこそ when someone answers you, and reply with or without it.",
          "Say all six out loud, and review them in Anki from today."
        ]
      }
    ],
    sections: [
      {
        title: "Greetings follow the clock",
        blocks: [
          { type: "rule", text: "The time of day usually chooses the greeting: morning, daytime or evening." },
          { type: "text", text: "Drag through the day and listen to the greeting change. These are everyday guides, not rules that switch at a set minute, and workplaces can have their own habits. The next three steps take each one in turn." },
          {
            // Three greetings, each for a stretch of the day (hours, 24-hour clock).
            type: "clock",
            start: 8,
            stops: [
              { id: "vocab-ohayou-gozaimasu", from: 6, to: 11, label: "Morning", sub: "Roughly until late morning", picture: "greeting-morning", sky: "morning" },
              { id: "vocab-konnichiwa", from: 11, to: 18, label: "Daytime", sub: "Through the day", picture: "greeting-daytime", sky: "day" },
              { id: "vocab-konbanwa", from: 18, to: 23, label: "Evening", sub: "When you meet someone in the evening", picture: "greeting-evening", sky: "evening" }
            ]
          }
        ]
      },
      {
        title: "おはようございます – Good morning",
        blocks: [
          { type: "rule", text: "In the morning, greet people with おはようございます: roughly until late morning." },
          {
            type: "phrase", id: "vocab-ohayou-gozaimasu", romaji: "ohayō gozaimasu", tags: ["Greeting", "Morning"], picture: "greeting-morning",
            sounds: [["お", "o"], ["は", "ha"], ["よ", "yo"], ["う", "(o)", true], ["ご", "go"], ["ざ", "za"], ["い", "i"], ["ま", "ma"], ["す", "su", true]],
            soundNote: "Let よう last two beats: ohayō, not a short yo. The final u of ます is often very quiet: keep the spelling and the rhythm, and don't force it away.",
            literal: "\"It's early\": from はやい, early, made polite by ございます.",
            who: "Your teacher, people at work, shop staff, anyone you don't know well.",
            when: "In the morning, roughly until late morning. The time of day is a guide, not a strict cut-off.",
            register: 1, registerNote: "Friends and family get the casual おはよう on its own, which comes in Lesson 8.",
            card: "9:00. You walk into a bakery. Greet the shop assistant politely."
          },
          {
            type: "examples",
            items: [
              { label: "8:00 · At the school gate", ja: "{おはようございます}。", romaji: "Ohayō gozaimasu.", en: "Good morning. (to your teacher)", picture: "school-gate" },
              { label: "9:30 · At the bakery", ja: "{おはようございます}。", romaji: "Ohayō gozaimasu.", en: "Good morning. (to the shop assistant)", picture: "bakery-assistant" }
            ]
          },
          {
            type: "cards",
            items: [
              { eyebrow: "Polite", main: "おはようございます", sub: "To your teacher, at work, to anyone you don't know well", tone: "info" },
              { eyebrow: "Casual", main: "おはよう", sub: "Just to friends and family: Lesson 8", tone: "particle" }
            ]
          },
          { type: "tip", title: "A small bow goes with it", text: "Japanese greetings come with a small nod or bow. You don't need to think about how deep yet: a small nod as you say it is right almost everywhere.", picture: "small-bow" },
          {
            type: "check",
            picture: "teacher",
            prompt: "8:10. Your teacher is at the classroom door and says おはようございます. What do you say back?",
            choices: [
              { text: "おはようございます。" },
              { text: "こんばんは。", feedback: "It's 8:10, so the evening greeting doesn't fit yet. Answer with the morning one: おはようございます." },
              { text: "はじめまして。", feedback: "You see your teacher every week, so this isn't a first meeting. Greet her by the time of day." }
            ],
            answer: 0,
            correct: "She greets you in the morning, and you hand the same greeting back: おはようございます."
          }
        ]
      },
      {
        title: "こんにちは – Hello",
        blocks: [
          { type: "rule", text: "During the day, こんにちは is the standard hello." },
          {
            type: "phrase", id: "vocab-konnichiwa", romaji: "konnichiwa", tags: ["Greeting", "Daytime"], picture: "greeting-daytime",
            sounds: [["こ", "ko"], ["ん", "n", true], ["に", "ni"], ["ち", "chi"], ["は", "wa", true]],
            soundNote: "Five timing units: こ・ん・に・ち・は. ん is a beat of its own, and the last kana is は, said wa.",
            literal: "\"As for today\": [今日|こんにち]は, the start of an old greeting, roughly \"as for today, how are you\". The rest dropped away; the は stayed.",
            who: "Neighbours, shop staff, classmates: anyone, as a standard daytime greeting.",
            when: "During the day, from late morning into the afternoon.",
            register: 1, registerNote: "A standard greeting. Close friends and people you live with often greet each other more casually.",
            card: "15:00. Ken, who you met yesterday, walks past. Greet him."
          },
          {
            type: "examples",
            items: [
              { label: "14:00 · At the station", ja: "{こんにちは}。", romaji: "Konnichiwa.", en: "Hello. (to your neighbour)", picture: "station" }
            ]
          },
          { type: "tip", title: "Less usual at home", text: "こんにちは is a standard daytime greeting, and classmates can say it too. The people you live with, and close friends, usually greet each other more casually: you'll meet those greetings in Lesson 8." },
          {
            type: "check",
            prompt: "How do you say the last kana of こんにちは?",
            choices: [
              { text: "wa" },
              { text: "ha", feedback: "It's written は, but here it's the old particle は, so it's said wa: konnichiwa." }
            ],
            answer: 0,
            correct: "Written は, said wa: konnichiwa. It's the particle you meet in Grammar's first lesson."
          }
        ]
      },
      {
        title: "こんばんは – Good evening",
        blocks: [
          { type: "rule", text: "In the evening, greet people with こんばんは. It's a hello, not a goodbye." },
          {
            type: "phrase", id: "vocab-konbanwa", romaji: "konbanwa", tags: ["Greeting", "Evening"], picture: "greeting-evening",
            sounds: [["こ", "ko"], ["ん", "m", true], ["ば", "ba"], ["ん", "n"], ["は", "wa", true]],
            soundNote: "Keep both ん in the word: こ・ん・ば・ん・は. The first comes before ば, so it naturally sounds close to m. It ends in は said wa, like こんにちは.",
            literal: "\"As for this evening\": [今晩|こんばん]は, the evening version of the same old greeting.",
            who: "Anyone you meet in the evening, outside your family.",
            when: "In the evening, when you meet someone. It isn't a goodbye, and it isn't a bedtime good night.",
            register: 1,
            card: "20:00. You see your teacher at the supermarket. Greet her."
          },
          {
            type: "examples",
            title: "That evening",
            items: [
              { label: "マイ · Mai, outside an evening event", ja: "{こんばんは}、ケンさん。", romaji: "Konbanwa, Ken-san.", en: "Good evening, Ken." },
              { label: "ケン · Ken", ja: "あ、{こんばんは}。", romaji: "A, konbanwa.", en: "Oh, good evening." }
            ]
          },
          { type: "tip", title: "No second introduction", text: "Mai doesn't introduce herself again: they already know each other. She adds さん after Ken's name, a courtesy for other people's names that you'll practise in Lesson 3. あ is a small \"oh\" of recognition." },
          {
            type: "check",
            prompt: "At an evening reception, you walk up to someone to say hello. Which greeting fits?",
            choices: [
              { text: "こんばんは。" },
              { text: "おはようございます。", feedback: "The reception is in the evening, long after the morning greeting fits." },
              { text: "こんにちは。", feedback: "こんにちは belongs to the daytime. At an evening event you greet people with こんばんは." }
            ],
            answer: 0,
            correct: "Meeting someone in the evening: こんばんは."
          },
          {
            type: "spot",
            title: "Spot the mistake",
            items: [
              { wrong: "こんばんは。", meaning: "Said as you leave a friend's house at 22:00", picture: "night-houses", fix: "では、また。", why: "こんばんは only greets someone you're meeting. Leaving, you need a goodbye like では、また (see you), which you learn in Lesson 2." }
            ]
          }
        ]
      },
      {
        title: "Use the three",
        blocks: [
          { type: "rule", text: "The time of day usually guides the greeting." },
          { type: "text", text: "Before the introductions, try the three greetings by ear. Listen first, then choose: a greeting you can recognise as you hear it is one you'll be able to say back." },
          {
            type: "check",
            listen: "こんばんは。",
            prompt: "Listen. When would you hear this?",
            choices: [
              { text: "20:00, outside your flat", picture: "night-houses" },
              { text: "8:00, at the school gate", picture: "school-gate", feedback: "That's こんばんは, the evening greeting. At 8:00 you'd hear おはようございます." },
              { text: "14:00, at the station", picture: "station", feedback: "That's こんばんは, the evening greeting. At 14:00 you'd hear こんにちは." }
            ],
            answer: 0,
            correct: "こんばんは: the evening greeting."
          },
          {
            type: "check",
            listen: "おはようございます。",
            prompt: "Listen. Who might say this to you, and when?",
            choices: [
              { text: "Your teacher, at 8:00" },
              { text: "Your neighbour, at 19:00", feedback: "おはようございます is for the morning. At 19:00 it would be こんばんは." },
              { text: "A friend leaving at 17:00", feedback: "おはようございます is a morning greeting, not a goodbye." }
            ],
            answer: 0,
            correct: "おはようございます: the polite morning greeting."
          },
          {
            type: "check",
            picture: "supermarket-shopper",
            prompt: "15:00. Your neighbour waves at you in the supermarket. What do you say?",
            choices: [
              { text: "こんにちは。" },
              { text: "おはようございます。", feedback: "At 15:00 the morning's over: it's the daytime こんにちは." },
              { text: "こんばんは。", feedback: "At 15:00 it's still the daytime, so it's こんにちは. こんばんは is for the evening." }
            ],
            answer: 0,
            correct: "Afternoon, someone outside your circle: こんにちは."
          }
        ]
      },
      {
        title: "はじめまして – Nice to meet you",
        blocks: [
          { type: "rule", text: "Open a first meeting with はじめまして, before your name." },
          {
            type: "phrase", id: "vocab-hajimemashite", romaji: "hajimemashite", tags: ["Introduction", "First meeting"], picture: "self-introduction",
            sounds: [["は", "ha"], ["じ", "ji"], ["め", "me"], ["ま", "ma"], ["し", "shi", true], ["て", "te"]],
            soundNote: "Here は is part of the word, so it's ha. The i of し is often light: keep the rhythm, ha・ji・me・ma・shi・te, without forcing it away.",
            literal: "\"For the first time\": we're meeting for the first time.",
            who: "Someone you're meeting for the first time.",
            when: "Once, at the very start of a first meeting, with a small bow.",
            register: 1,
            card: "At a party you meet someone for the first time. What do you say before your name?"
          },
          {
            type: "examples",
            items: [
              { label: "Meeting a new classmate", ja: "{はじめまして}。マイです。", romaji: "Hajimemashite. Mai desu.", en: "Nice to meet you. I'm Mai." },
              { label: "An afternoon event · someone new", ja: "こんにちは。{はじめまして}。マイです。", romaji: "Konnichiwa. Hajimemashite. Mai desu.", en: "Hello. Nice to meet you. I'm Mai." }
            ]
          },
          { type: "tip", title: "Two different jobs", text: "Saying こんにちは before はじめまして is perfectly fine: one greets, the other marks a first meeting. The next day, greet Ken by the time of day; you don't say はじめまして again." },
          {
            type: "spot",
            title: "Spot the mistake",
            items: [
              { wrong: "はじめまして、ケンさん。", meaning: "To Ken, whom you met yesterday", fix: "こんにちは、ケンさん。", why: "You've met Ken already, so you greet him by the time of day instead. はじめまして to someone you know sounds as if you've forgotten them." }
            ]
          }
        ]
      },
      {
        title: "よろしくおねがいします – Pleased to meet you",
        blocks: [
          { type: "rule", text: "Say your name with です, then close with よろしくおねがいします." },
          {
            type: "phrase", id: "vocab-yoroshiku-onegaishimasu", romaji: "yoroshiku onegaishimasu", tags: ["Introduction", "Closing"], picture: "yoroshiku-bow",
            sounds: [["よ", "yo"], ["ろ", "ro"], ["し", "shi", true], ["く", "ku"], ["お", "o"], ["ね", "ne"], ["が", "ga"], ["い", "i"], ["し", "shi"], ["ま", "ma"], ["す", "su", true]],
            soundNote: "Two parts: よろしく and おねがいします. The i of し and the final u of ます are often quiet: keep the timing of the whole phrase, as the recording does.",
            literal: "\"I ask you (to treat me) favourably.\" There's no single English match. Here it shows goodwill towards the relationship you're starting; \"nice to meet you\" fits this scene, but you'll meet it in other situations too, like agreeing to study together in Lesson 6.",
            who: "Anyone you're introducing yourself to: a classmate, a teacher, a new colleague.",
            when: "Right after your name, to close an introduction, with a small bow.",
            register: 1, registerNote: "There's a more formal よろしくおねがいいたします, which you'll meet much later in business Japanese.",
            card: "You've said はじめまして and your name to your new teacher. Close your introduction."
          },
          { type: "text", text: "Your name goes in the frame name + です: マイです, \"I'm Mai\". That's a complete introduction; you don't need to add \"my name is\" or \"I\". Then よろしくおねがいします closes it." },
          {
            type: "breakdown",
            title: "An introduction",
            parts: [
              { ja: "はじめまして", label: "Opening", tone: "info" },
              { ja: "マイです", label: "Your name", tone: "topic" },
              { ja: "よろしくおねがいします", label: "Closing", tone: "particle" }
            ],
            sentence: { ja: "{はじめまして}。マイです。{よろしくおねがいします}。", romaji: "Hajimemashite. Mai desu. Yoroshiku onegaishimasu.", en: "I'm Mai. Nice to meet you." }
          },
          {
            type: "spot",
            title: "Spot the mistake",
            items: [
              { wrong: "はじめまして。マイさんです。", meaning: "Mai introducing herself", fix: "はじめまして。マイです。", why: "さん is a politeness you give other people, never yourself. Say your own name plain." }
            ]
          }
        ]
      },
      {
        title: "こちらこそ – Likewise",
        blocks: [
          { type: "rule", text: "When someone says よろしくおねがいします first, you can return it with こちらこそ, \"likewise\". It's optional: よろしくおねがいします on its own is a fine reply too." },
          {
            type: "phrase", id: "vocab-kochirakoso", romaji: "kochira koso", tags: ["Reply"], picture: "bowing-to-each-other",
            sounds: [["こ", "ko"], ["ち", "chi"], ["ら", "ra"], ["こ", "ko"], ["そ", "so"]],
            soundNote: "Two words, こちら and こそ, said together evenly. ら is a light tap, between r and l.",
            literal: "\"This side, indeed\": the pleasure is mine.",
            who: "The person who has just said よろしくおねがいします to you.",
            when: "Only as a reply. It's optional: よろしくおねがいします on its own returns the good wishes too. For now, recognise it when you hear it.",
            register: 1
          },
          {
            type: "cards",
            items: [
              { eyebrow: "They say", main: "よろしくおねがいします", sub: "Pleased to meet you", tone: "info" },
              { eyebrow: "You can answer", main: "こちらこそ", sub: "Likewise (optional). Then よろしくおねがいします again", tone: "particle" }
            ]
          },
          {
            type: "check",
            listen: "こちらこそ。",
            prompt: "You've just said よろしくおねがいします to your new teacher. Listen to her answer. What does she mean?",
            choices: [
              { text: "Likewise, the pleasure is mine" },
              { text: "You're welcome", feedback: "That's a reply to thanks, which comes in Lesson 2. こちらこそ returns your よろしくおねがいします." },
              { text: "Nice to meet you", feedback: "That would be はじめまして, which opens a meeting. こちらこそ answers what you just said." }
            ],
            answer: 0,
            correct: "こちらこそ: likewise. She's returning your よろしくおねがいします."
          }
        ]
      },
      {
        title: "Your introduction",
        blocks: [
          { type: "rule", text: "はじめまして, your name with です, よろしくおねがいします." },
          { type: "text", text: "Here's the whole introduction, with Mai's name. Listen to each part, then say the introduction with your own name where マイ is. In conversation, keep your name and よろしくおねがいします together; you don't need to wait for the other person between them." },
          {
            type: "yourline",
            label: "Your turn",
            example: "マイ",
            lines: [
              { ja: "{はじめまして}。", en: "Nice to meet you." },
              { ja: "{name}です。", en: "I'm {name}." },
              { ja: "{よろしくおねがいします}。", en: "Pleased to meet you." }
            ],
            note: "In the lesson check you'll put this introduction together again, with 〇〇 where your name goes."
          },
          {
            // The opening scene again, with you as Mai: choose each of your
            // lines, then say them out loud. Each wrong line says why.
            type: "roleplay",
            title: "Now you're Mai",
            time: "8:50",
            place: "The seat next to you",
            picture: "classroom",
            items: [
              { label: "ケン · Ken", ja: "{おはようございます}。", en: "Good morning." },
              {
                label: "You", mine: true, en: "Good morning.",
                choices: [
                  { ja: "{おはようございます}。" },
                  { ja: "{こんばんは}。", feedback: "こんばんは is for the evening. Before morning class, greet him with おはようございます." },
                  { ja: "{さようなら}。", feedback: "That's a goodbye, and you've only just sat down. Return his morning greeting." }
                ]
              },
              { label: "ケン · Ken", ja: "{はじめまして}。ケンです。{よろしくおねがいします}。", en: "I'm Ken. Nice to meet you." },
              {
                label: "You", mine: true, en: "I'm Mai. Nice to meet you, too.",
                choices: [
                  { ja: "マイです。{こちらこそ}、{よろしくおねがいします}。" },
                  { ja: "{はじめまして}。マイです。{よろしくおねがいします}。", alsoRight: true, note: "A full introduction works too. こちらこそ is an optional way to return his good wishes." },
                  { ja: "マイさんです。{よろしくおねがいします}。", feedback: "Use さん for other people's names. For your own name, say マイです。" },
                  { ja: "どういたしまして。", feedback: "That answers thanks. Ken has introduced himself, so give your name and return his よろしくおねがいします." }
                ]
              }
            ],
            done: "Say your greeting and introduction out loud, with your own name where マイ is. Let the introduction flow as one turn."
          }
        ]
      },
      {
        title: "Rehearse your Anki cards",
        blocks: [
          { type: "rule", text: "These are the cards Anki will give you. Try each one here first." },
          { type: "recap", title: "This lesson's phrases" },
          { type: "text", text: "When you send the lesson, Anki gets two kinds of card. A meaning card shows the Japanese: say what it means. A say-it card shows a situation: say the Japanese out loud before you look. Go through them once now, exactly as Anki will show them. Press Again if you hesitated, Good if it came straight away." },
          { type: "rehearse" }
        ]
      }
    ],
    ankiGuide: ANKI_GUIDE,
    scenes: [
      {
        key: "arriving",
        time: "8:00",
        title: "Arriving at class",
        summary: "You greet your teacher, a friend, and a new classmate",
        lines: [
          { who: "[先生|せんせい]", ja: "{おはようございます}。", en: "Good morning." },
          { who: "You", ja: "{おはようございます}。", en: "Good morning." },
          { narration: "You bow a little as you say it. A small bow goes with most greetings." },
          { who: "ケン", ja: "おはよう！", en: "Morning! (friends say just おはよう)" },
          { who: "You", ja: "おはよう！", en: "Morning!" },
          { context: "A new classmate sits next to you", who: "You", ja: "{はじめまして}。マイです。{よろしくおねがいします}。", en: "I'm Mai. Nice to meet you." },
          { who: "ユキ", ja: "ユキです。{こちらこそ}、よろしくおねがいします。", en: "I'm Yuki. Nice to meet you, too." }
        ],
        phrases: [
          { id: "vocab-ohayou-gozaimasu", romaji: "ohayō gozaimasu", role: "say", meaning: "Good morning",
            note: "The polite morning greeting, until about 10 or 11. Use it with a teacher or anyone you don't know well. Friends say just おはよう." },
          { id: "vocab-hajimemashite", romaji: "hajimemashite", role: "say", meaning: "Nice to meet you",
            note: "Opens a first meeting, before your name, with a small bow. Use it once: you don't say it to someone you already know." },
          { id: "vocab-yoroshiku-onegaishimasu", romaji: "yoroshiku onegaishimasu", role: "say", meaning: "Pleased to meet you",
            note: "Closes your introduction, after your name. It wishes the other person well as you start to know each other." },
          { id: "vocab-kochirakoso", romaji: "kochira koso", role: "recognise", meaning: "Likewise, the pleasure is mine",
            note: "The reply to よろしくおねがいします. It hands the good feeling back instead of starting a new introduction." }
        ]
      },
      {
        key: "day",
        time: "",
        title: "Through the day",
        summary: "The same neighbour, in the afternoon and in the evening",
        lines: [
          { context: "14:00 · At the station", who: "You", ja: "{こんにちは}。", en: "Hello." },
          { who: "Neighbour", ja: "こんにちは。", en: "Hello." },
          { context: "19:00 · Outside your flat", who: "Neighbour", ja: "{こんばんは}。", en: "Good evening." },
          { who: "You", ja: "{こんばんは}。", en: "Good evening." }
        ],
        phrases: [
          { id: "vocab-konnichiwa", romaji: "konnichiwa · the last は sounds wa", role: "say", meaning: "Hello, good afternoon",
            note: "The daytime greeting, from late morning until it gets dark. The final は is written ha but read wa." },
          { id: "vocab-konbanwa", romaji: "konbanwa · the last は sounds wa", role: "say", meaning: "Good evening",
            note: "A greeting when you meet someone in the evening, not a goodnight as you leave. Like こんにちは, it ends in は read wa." }
        ]
      }
    ],
    check: [
      { id: "vocab-ohayou-gozaimasu", type: "say", situation: "9:00. You walk into a bakery. Greet the shop assistant politely.",
        context: "9:00 · A bakery" },
      { id: "vocab-konnichiwa", type: "gap", situation: "It's 15:00. Ken, who you met yesterday, walks past. Greet him.",
        context: "15:00 · Ken, who you met yesterday", lines: [{ who: "You", ja: "{_}。" }, { who: "ケン", ja: "こんにちは。" }],
        en: "Hello.", choices: ["vocab-konnichiwa", "vocab-hajimemashite", "vocab-ohayou-gozaimasu"],
        feedback: {
          "vocab-hajimemashite": "はじめまして is only for a first meeting. You met Ken yesterday, so it's a greeting: こんにちは.",
          "vocab-ohayou-gozaimasu": "おはようございます is for the morning. At 15:00 it's the daytime hello, こんにちは."
        } },
      { id: "vocab-hajimemashite", type: "gap", situation: "At a party you meet someone for the first time. What do you say before your name?",
        context: "A party · Someone you've never met", lines: [{ who: "You", ja: "{_}。マイです。" }],
        en: "Nice to meet you. I'm Mai.", choices: ["vocab-hajimemashite", "vocab-konnichiwa", "vocab-kochirakoso"],
        feedback: {
          "vocab-konnichiwa": "こんにちは is a general greeting. Choose the phrase that specifically marks a first meeting: はじめまして.",
          "vocab-kochirakoso": "こちらこそ is a reply to their よろしくおねがいします. You're the one opening, so it's はじめまして."
        } },
      { id: "vocab-yoroshiku-onegaishimasu", type: "say", situation: "You've said はじめまして and your name to your new teacher. Close your introduction.",
        context: "Your first lesson · A new teacher" },
      { id: "vocab-kochirakoso", type: "meaning", prompt: "At the first club meeting, you say よろしくおねがいします to the club leader. He answers {こちらこそ}、よろしくおねがいします. What does こちらこそ mean?",
        heard: "こちらこそ、よろしくおねがいします。", choices: ["You're welcome", "Likewise, the pleasure is mine", "Nice to meet you"], answer: 1,
        feedback: {
          0: "You're welcome answers thanks; you'll meet it in Lesson 2. He's answering your よろしくおねがいします.",
          2: "Nice to meet you is はじめまして, which opens a first meeting. こちらこそ is a reply."
        },
        correct: "He hands your よろしくおねがいします back: likewise." },
      { id: "vocab-konbanwa", type: "say", situation: "It's 20:00. You see your teacher at the supermarket. Greet her.",
        context: "20:00 · The supermarket" }
    ],
    use: {
      title: "Use it: introduce yourself",
      prompt: "A new classmate has just sat down next to you. Introduce yourself. 〇〇 is where your name goes.",
      translation: "I'm 〇〇. Nice to meet you.",
      tiles: ["はじめまして。", "〇〇です。", "よろしくおねがいします。"],
      decoys: ["こちらこそ。", "こんにちは。"],
      correct: "You opened with はじめまして, gave your name with です, and closed with よろしくおねがいします.",
      reply: "こちらこそ。よろしくおねがいします。",
      replyEn: "Nice to meet you, too."
    },
    cards: {
      say: "vocab-ohayou-gozaimasu",
      sayNote: "Polite morning greeting",
      meaning: "vocab-kochirakoso",
      meaningNote: "Returns よろしくおねがいします in an introduction"
    }
  };

  // ---- Unit 1 · Lesson 2 · Thanks and goodbyes -------------------------------------

  const THANKS = {
    minutes: 8,
    intro: "Get someone's attention, thank them, answer thanks, and say goodbye the right way. Learn each one, hear it in its scene, rehearse its Anki cards, then check yourself and send the lesson to Anki.",
    // Taught as Lesson 1 is (vocab-lesson-controller.js): the opening moment,
    // then one phrase a step, three for thanks and three for goodbyes, each
    // with its picture (いらすとや, through src/shared/pictures.js), and the
    // whole exchange played as you at the end. The scenes below feed the check.
    lead: [
      {
        type: "scene",
        title: "Start with a real moment",
        time: "14:00",
        place: "Reception at the language exchange",
        figure: "office-staff-guiding",
        items: [
          { label: "マイ · Mai", mine: true, ja: "{すみません}。", romaji: "Sumimasen.", en: "Excuse me." },
          { label: "ユキ · Yuki, at the desk", ja: "はい。", romaji: "Hai.", en: "Yes?" },
          { label: "マイ · Mai", mine: true, ja: "ペン、おねがいします。", romaji: "Pen, onegaishimasu.", en: "A pen, please." },
          { label: "ユキ · Yuki", ja: "はい、どうぞ。", romaji: "Hai, dōzo.", en: "Yes. Here you are." },
          { label: "マイ · Mai", mine: true, ja: "{ありがとうございます}。", romaji: "Arigatō gozaimasu.", en: "Thank you." },
          { label: "ユキ · Yuki", ja: "いえいえ。", romaji: "Ie ie.", en: "No problem." }
        ]
      },
      { type: "text", text: "Mai needs a pen to fill in her name card. Yuki is helping at reception and passes her one. Listen to how little they need to say. You'll also learn another reply to thanks and three ways to say goodbye." },
      { type: "tip", title: "Conversation helpers", text: "ペン means pen. ペン、おねがいします means \"A pen, please\": use the name of what you need, then おねがいします. はい answers a call for attention or means yes. どうぞ means \"here you are\" when handing something over. いえいえ is \"no problem\" after thanks; you'll practise it in Lesson 4." },
      {
        type: "list",
        title: "By the end of this lesson you can",
        items: [
          "Get someone's attention politely with すみません.",
          "Thank someone and answer their thanks: ありがとうございます, どういたしまして.",
          "Choose a parting that fits: では、また, さようなら, お[元気|げんき]で.",
          "Say them out loud, and review them in Anki from today."
        ]
      }
    ],
    sections: [
      {
        title: "すみません – Excuse me",
        blocks: [
          { type: "rule", text: "To stop someone and ask for something, start with すみません." },
          {
            type: "phrase", id: "vocab-sumimasen", romaji: "sumimasen", tags: ["Attention", "Apology"], picture: "calling-staff",
            sounds: [["す", "su"], ["み", "mi"], ["ま", "ma"], ["せ", "se"], ["ん", "n", true]],
            soundNote: "Five beats: す・み・ま・せ・ん. Give the final ん its own place in the rhythm; don't drop any of the syllables.",
            explain: "One phrase, several jobs. It gets someone's attention, as Mai does; it says sorry if you bump into someone; and when someone goes out of their way for you, it acknowledges their trouble. The situation tells you which.",
            literal: "\"It doesn't end\": from [済|す]む, to be settled. What I owe you isn't settled, which is why it works for excuse me, sorry and even thank you.",
            who: "Strangers, shop staff, anyone you need to stop or apologise to.",
            when: "Before you ask for something, or after a small slip.",
            register: 1
          },
          {
            type: "examples",
            items: [
              { label: "Reception · Mai needs a pen", ja: "{すみません}。", romaji: "Sumimasen.", en: "Excuse me. (to the person at the desk)", picture: "office-staff-guiding" },
              { label: "On the bus · You bump into someone", ja: "{すみません}。", romaji: "Sumimasen.", en: "Sorry. (to the person you bumped)" }
            ]
          },
          { type: "tip", title: "すみません can thank, too", text: "When someone goes out of their way for you, a stranger holding a door, say, すみません often comes out instead of ありがとうございます: \"sorry to trouble you\". Both are right; すみません sounds a little more humble." },
          {
            type: "check",
            prompt: "In a shop, the assistant is busy. Get their attention politely.",
            sentence: "You: ＿＿。",
            choices: [
              { text: "すみません" },
              { text: "ありがとうございます", feedback: "ありがとうございます thanks someone after they've helped. To get their attention first, it's すみません." },
              { text: "どういたしまして", feedback: "どういたしまして answers someone's thanks. To get their attention, it's すみません." }
            ],
            answer: 0,
            correct: "すみません, \"Excuse me, sorry\", is the one for this moment."
          },
          {
            type: "check",
            prompt: "On a crowded train you bump into someone and say すみません. What are you doing?",
            choices: [
              { text: "Apologising" },
              { text: "Greeting them", feedback: "すみません isn't a hello. After bumping into someone, it says sorry." },
              { text: "Thanking them", feedback: "It can thank someone who took trouble for you, but they haven't helped you here. After a bump, it's sorry." }
            ],
            answer: 0,
            correct: "Same phrase, different job: after a bump, すみません apologises."
          }
        ]
      },
      {
        title: "ありがとうございます – Thank you",
        blocks: [
          { type: "rule", text: "Once someone has helped you, thank them with ありがとうございます." },
          {
            type: "phrase", id: "vocab-arigatou-gozaimasu", romaji: "arigatō gozaimasu", tags: ["Thanks"], picture: "greeting-thanks",
            sounds: [["あ", "a"], ["り", "ri"], ["が", "ga"], ["と", "to"], ["う", "(o)", true], ["ご", "go"], ["ざ", "za"], ["い", "i"], ["ま", "ma"], ["す", "s", true]],
            soundNote: "とう is a long to: arigatō. The last す is whispered: gozaimas.",
            explain: "Your default thank-you with a new acquaintance, a teacher or a stranger. People also say it to friends when they want more warmth or emphasis; the shorter ありがとう comes in Lesson 8.",
            literal: "\"It is rare (and so precious)\": from ありがたい, made polite by ございます.",
            who: "Teachers, staff, strangers: anyone who isn't a close friend.",
            when: "After someone has helped you or given you something.",
            register: 1, registerNote: "Friends just say ありがとう, which comes in Lesson 8."
          },
          {
            type: "cards",
            items: [
              { eyebrow: "Polite", main: "ありがとうございます", sub: "To staff, teachers, strangers", tone: "info" },
              { eyebrow: "Casual", main: "ありがとう", sub: "Just to friends and family: Lesson 8", tone: "particle" }
            ]
          },
          {
            type: "spot",
            title: "Spot the mistake",
            items: [
              { wrong: "ありがとうございます。[駅|えき]は…？", meaning: "Stopping a stranger to ask where the station is", picture: "station",
                fix: "すみません。[駅|えき]は…？", why: "You haven't been helped yet, so there's nothing to thank them for. Open with すみません to get their attention." }
            ]
          }
        ]
      },
      {
        title: "どういたしまして – You're welcome",
        blocks: [
          { type: "rule", text: "どういたしまして is one way to say \"you're welcome\". You don't need to say it after every thank-you." },
          {
            type: "phrase", id: "vocab-douitashimashite", romaji: "dō itashimashite", tags: ["Reply to thanks"],
            sounds: [["ど", "do"], ["う", "(o)", true], ["い", "i"], ["た", "ta"], ["し", "shi"], ["ま", "ma"], ["し", "shi"], ["て", "te"]],
            soundNote: "どう is a long do: dō itashimash'te. The し before て is light.",
            explain: "A complete \"you're welcome\", often warmer or more deliberate than a quick everyday reply. Yuki uses the lighter いえいえ at reception. Learn to recognise どういたしまして, and try it when you want to acknowledge someone's thanks explicitly.",
            literal: "\"How (could I) have done (anything)?\": it was nothing.",
            who: "Someone who has just thanked you.",
            when: "When someone thanks you, for help you gave.",
            register: 1
          },
          {
            type: "examples",
            items: [
              { label: "Neighbour, as you bring over her parcel", ja: "ありがとうございます。", romaji: "Arigatō gozaimasu.", en: "Thank you." },
              { label: "You", ja: "{どういたしまして}。", romaji: "Dō itashimashite.", en: "You're welcome." }
            ]
          },
          {
            type: "cards",
            title: "Before, after, and in reply",
            items: [
              { eyebrow: "To stop someone", main: "すみません", sub: "Excuse me", tone: "info" },
              { eyebrow: "When they've helped", main: "ありがとうございます", sub: "Thank you", tone: "particle" },
              { eyebrow: "When you've helped", main: "どういたしまして", sub: "You're welcome", tone: "topic" }
            ]
          },
          {
            type: "check",
            prompt: "You bring your neighbour a parcel that was left at your door. She thanks you. Practise the full \"you're welcome\" reply.",
            sentence: "Neighbour: ありがとうございます。\nYou: ＿＿。",
            choices: [
              { text: "どういたしまして" },
              { text: "ありがとうございます", feedback: "Your neighbour is thanking you for bringing the parcel. Return her thanks with どういたしまして." },
              { text: "すみません", feedback: "There's no apology or request here. Practise the full reply to her thanks: どういたしまして." }
            ],
            answer: 0,
            correct: "どういたしまして, \"You're welcome\", is the one for this moment."
          },
          {
            type: "check",
            listen: "どういたしまして。",
            picture: "teacher",
            prompt: "Listen. Your teacher helped you after class, and you've thanked her. What does her reply mean?",
            choices: [
              { text: "You're welcome" },
              { text: "Excuse me", feedback: "She's answering your thanks. どういたしまして means \"you're welcome\"." },
              { text: "Thank you", feedback: "You've already thanked her. This is her reply: \"you're welcome\"." }
            ],
            answer: 0,
            correct: "どういたしまして: you're welcome. Your thanks, then her reply."
          }
        ]
      },
      {
        title: "では、また – See you",
        blocks: [
          { type: "rule", text: "Parting from someone you'll see again soon, say では、また." },
          {
            type: "phrase", id: "vocab-dewa-mata", romaji: "dewa mata", tags: ["Goodbye"], picture: "waving-see-you",
            sounds: [["で", "de"], ["は", "wa", true], ["ま", "ma"], ["た", "ta"]],
            soundNote: "では is said dewa: the は is the particle, said wa, as in こんにちは.",
            explain: "An everyday parting when you expect to meet again: \"until next time\". また means \"again\"; it doesn't promise a date. Friends often say じゃ、また or じゃあ、また.",
            literal: "\"Well then, again\": until next time.",
            who: "Classmates and people you'll see again soon.",
            when: "As you part, when you'll meet again soon: tomorrow, next week.",
            registerText: "Everyday, between people who see each other often: classmates, colleagues. Friends shorten it to じゃ、また, in Lesson 8. Leaving a teacher, しつれいします or さようなら is safer."
          },
          {
            type: "examples",
            items: [
              { label: "マイ · Mai, leaving the exchange", ja: "{では、また}。", romaji: "Dewa, mata.", en: "See you." },
              { label: "ユキ · Yuki", ja: "はい、また。", romaji: "Hai, mata.", en: "See you." },
              { label: "After class · A classmate you'll see tomorrow", ja: "{では、また}。", romaji: "Dewa, mata.", en: "See you.", picture: "classroom" }
            ]
          },
          {
            type: "check",
            prompt: "Club is over and you'll see Ken again on Monday. Say goodbye.",
            sentence: "You: ＿＿。",
            choices: [
              { text: "では、また" },
              { text: "お[元気|げんき]で", feedback: "お[元気|げんき]で is for someone you won't see for a long time. Until Monday, it's では、また." },
              { text: "さようなら", feedback: "さようなら is possible, but with a friend you'll see on Monday, では、また is the more natural everyday choice." }
            ],
            answer: 0,
            correct: "では、また means \"see you\". It fits a classmate you'll meet again soon."
          }
        ]
      },
      {
        title: "さようなら – Goodbye",
        blocks: [
          { type: "rule", text: "さようなら is goodbye. You'll hear it most from pupils to their teacher at the end of the school day." },
          {
            type: "phrase", id: "vocab-sayounara", romaji: "sayōnara", tags: ["Goodbye"], picture: "greeting-goodbye",
            sounds: [["さ", "sa"], ["よ", "yo"], ["う", "(o)", true], ["な", "na"], ["ら", "ra"]],
            soundNote: "さよう is a long yo: sayōnara.",
            explain: "Recognise it as goodbye. Pupils say it to their teacher after school every day; it needn't mean goodbye forever. In some adult conversations it can sound formal, distant or final, so the setting decides how it lands.",
            literal: "\"If that's how it is\": a parting that sounds final.",
            who: "Pupils to their teacher at the end of the day; people you may not meet again.",
            when: "Recognise it. Between friends who'll meet again soon, じゃ、また is usually more natural.",
            register: 1
          },
          {
            type: "examples",
            items: [
              { label: "After school · Pupils to their teacher at the gate", ja: "{さようなら}。", romaji: "Sayōnara.", en: "Goodbye.", picture: "school-gate" }
            ]
          },
          { type: "tip", title: "Choose a parting, not a translation", text: "You don't need to count the days until you meet again. では、また is a general until-next-time; さようなら is the ordinary school farewell and can sound formal elsewhere; お[元気|げんき]で wishes someone well for a longer time apart." },
          {
            type: "check",
            listen: "さようなら。",
            prompt: "On the last day of term, your teacher waves and says {さようなら}. What is she saying?",
            choices: [
              { text: "See you tomorrow", feedback: "See you tomorrow would be a see-you-again phrase like では、また. It's the last day of term: さようなら is goodbye." },
              { text: "Goodbye" },
              { text: "Take care of yourself", feedback: "Take care is お[元気|げんき]で, for a long parting. さようなら is the plain goodbye." }
            ],
            answer: 1,
            correct: "It's a goodbye, as teachers and pupils say after school."
          }
        ]
      },
      {
        title: "お[元気|げんき]で – Take care",
        blocks: [
          { type: "rule", text: "Parting for a long time, wish them well with お[元気|げんき]で." },
          {
            type: "phrase", id: "vocab-ogenkide", romaji: "o-genki de", tags: ["Goodbye", "Take care"], picture: "message-ogenkide",
            sounds: [["お", "o"], ["げ", "ge"], ["ん", "n", true], ["き", "ki"], ["で", "de"]],
            soundNote: "Even beats: o-ge-n-ki-de. ん is a beat of its own.",
            explain: "A warm farewell wish when you won't meet for a while. It isn't a routine greeting. With ですか instead, お[元気|げんき]ですか asks \"How have you been?\", after a gap rather than to someone you see every day; you don't need to say that yet.",
            literal: "\"In good health\": stay well.",
            who: "Someone you won't see for a long time.",
            when: "When you part for a long time: a move, a trip home.",
            register: 1
          },
          {
            type: "examples",
            items: [
              { label: "At the station · A friend moving away", ja: "{お[元気|げんき]で}。", romaji: "O-genki de.", en: "Take care.", picture: "station" }
            ]
          },
          {
            type: "cards",
            title: "Three goodbyes, and when they fit",
            items: [
              { eyebrow: "Soon: tomorrow, next week", main: "では、また", sub: "See you", tone: "info" },
              { eyebrow: "End of the school day", main: "さようなら", sub: "Goodbye (to a teacher)", tone: "particle" },
              { eyebrow: "A long time", main: "お[元気|げんき]で", sub: "Take care", tone: "topic" }
            ]
          },
          {
            type: "spot",
            title: "Spot the mistake",
            items: [
              { wrong: "お[元気|げんき]で。", meaning: "To Yuki, as class ends: you'll both be back tomorrow", picture: "classroom",
                fix: "では、また。", why: "Wishing her well for a long time apart sounds odd when you'll meet again tomorrow. A see-you-soon fits: では、また." }
            ]
          }
        ]
      },
      {
        title: "Your turn: ask, thank, part",
        blocks: [
          { type: "rule", text: "すみません to get attention, ありがとうございます once they've helped, では、また as you part." },
          { type: "text", text: "Take Mai's part: ask for a pen at reception and thank Yuki. Later, as you leave the event, say goodbye. Choose your lines, then say them out loud." },
          {
            type: "roleplay",
            title: "Now you're Mai",
            time: "14:00",
            place: "Reception at the language exchange",
            figure: "office-staff-guiding",
            items: [
              {
                label: "You, to the person at the desk", mine: true, en: "Excuse me.",
                choices: [
                  { ja: "{すみません}。" },
                  { ja: "{ありがとうございます}。", feedback: "She hasn't helped you yet. Get her attention first; thank her once she has." },
                  { ja: "{はじめまして}。", feedback: "You're asking for help, not introducing yourself. すみません gets her attention." }
                ]
              },
              { label: "ユキ · Yuki", ja: "はい。", en: "Yes?" },
              {
                label: "You", mine: true, en: "A pen, please.",
                choices: [
                  { ja: "ペン、おねがいします。" },
                  { ja: "ペン、どうぞ。", feedback: "どうぞ offers something to the other person. You need a pen, so ask: ペン、おねがいします。" },
                  { ja: "{どういたしまして}。", feedback: "That answers thanks, and nobody has thanked you. Ask for the pen." }
                ]
              },
              { label: "ユキ · Yuki", ja: "はい、どうぞ。", en: "Yes. Here you are." },
              {
                label: "You", mine: true, en: "Thank you.",
                choices: [
                  { ja: "{ありがとうございます}。" },
                  { ja: "{すみません}。", en: "Thank you. (Sorry to trouble you.)", alsoRight: true, note: "すみません can thank too, by acknowledging the trouble she's taken. ありがとうございます is the plain thank-you." },
                  { ja: "{どういたしまして}。", feedback: "That's her line, the reply to thanks. You're the one being helped." }
                ]
              },
              { label: "ユキ · Yuki", ja: "いえいえ。", en: "No problem." },
              {
                label: "You, later, as you leave: you're both back next week", mine: true, en: "See you.",
                choices: [
                  { ja: "{では、また}。" },
                  { ja: "{さようなら}。", en: "Goodbye.", alsoRight: true, note: "さようなら isn't wrong, though between people meeting again next week it can sound a little formal. では、また says see you next time." },
                  { ja: "{お[元気|げんき]で}。", feedback: "That's for someone you won't see for a while. You're back next week." }
                ]
              },
              { label: "ユキ · Yuki", ja: "はい、また。", en: "See you." }
            ],
            done: "That's the whole exchange. Say your lines out loud now, with a small bow on the thank-you."
          },
          { type: "text", text: "In the lesson check you'll build it again from pieces." }
        ]
      },
      {
        title: "Rehearse your Anki cards",
        blocks: [
          { type: "rule", text: "These are the cards Anki will give you. Try each one here first." },
          { type: "recap", title: "This lesson's phrases" },
          { type: "text", text: "A meaning card shows the Japanese: say what it means. A say-it card shows a situation: say the Japanese out loud before you look. Press Again if you hesitated, Good if it came straight away." },
          { type: "rehearse" }
        ]
      }
    ],
    ankiGuide: ANKI_GUIDE,
    scenes: [
      {
        key: "help",
        time: "14:00",
        title: "Asking for help",
        summary: "You ask for a pen at reception, then return a neighbour's parcel",
        lines: [
          { who: "You", ja: "{すみません}。", en: "Excuse me." },
          { who: "Staff", ja: "はい。", en: "Yes?" },
          { who: "You", ja: "ペン、おねがいします。", en: "A pen, please." },
          { who: "Staff", ja: "はい、どうぞ。", en: "Here you are." },
          { who: "You", ja: "{ありがとうございます}。", en: "Thank you." },
          { who: "Staff", ja: "いえいえ。", en: "No problem." },
          { context: "Later · You bring your neighbour a parcel left at your door", who: "Neighbour", ja: "ありがとうございます。", en: "Thank you." },
          { who: "You", ja: "{どういたしまして}。", en: "You're welcome." }
        ],
        phrases: [
          { id: "vocab-sumimasen", romaji: "sumimasen", role: "say", meaning: "Excuse me, sorry",
            note: "Gets someone's attention, as here. It also says sorry, after you bump into someone. The situation tells you which." },
          { id: "vocab-arigatou-gozaimasu", romaji: "arigatō gozaimasu", role: "say", meaning: "Thank you",
            note: "The full polite thanks, for when someone has helped you. Friends say just ありがとう." },
          { id: "vocab-douitashimashite", romaji: "dō itashimashite", role: "say", meaning: "You're welcome",
            note: "One way to answer thanks, from the person who helped. You'll also hear いえいえ, \"not at all\", even in polite conversation." }
        ]
      },
      {
        key: "goodbyes",
        time: "",
        title: "Three goodbyes",
        summary: "Parting from a classmate, a teacher, and someone moving away",
        lines: [
          { context: "After class · A classmate you'll see tomorrow", who: "You", ja: "{では、また}。", en: "See you." },
          { who: "ユキ", ja: "また。", en: "See you." },
          { context: "After school · Pupils to their teacher", who: "Pupils", ja: "{さようなら}。", en: "Goodbye." },
          { who: "[先生|せんせい]", ja: "さようなら。", en: "Goodbye." },
          { context: "At the station · Your neighbour is moving away", who: "You", ja: "{お[元気|げんき]で}。", en: "Take care." },
          { who: "Neighbour", ja: "ありがとうございます。", en: "Thank you." }
        ],
        phrases: [
          { id: "vocab-dewa-mata", romaji: "dewa mata", role: "say", meaning: "See you",
            note: "An everyday parting when you'll meet again: \"until next time\". Friends often say じゃ、また." },
          { id: "vocab-sayounara", romaji: "sayōnara", role: "recognise", meaning: "Goodbye",
            note: "Recognise it as goodbye, as pupils say it to a teacher after school. Elsewhere it can sound more final than \"see you\"." },
          { id: "vocab-ogenkide", romaji: "o-genki de", role: "say", meaning: "Take care",
            note: "Wishes someone well when you part for a long time. Add ですか and お[元気|げんき]ですか asks \"How are you?\"" }
        ]
      }
    ],
    check: [
      { id: "vocab-sumimasen", type: "gap", situation: "At the station, you need to ask a member of staff something, but he's looking the other way.",
        context: "The station · A member of staff", lines: [{ who: "You", ja: "{_}。" }],
        en: "Excuse me.", choices: ["vocab-sumimasen", "vocab-arigatou-gozaimasu", "vocab-douitashimashite"],
        feedback: {
          "vocab-arigatou-gozaimasu": "Nobody has helped you yet, so there's nothing to thank him for. To get his attention, it's すみません.",
          "vocab-douitashimashite": "どういたしまして is what the helper says after thanks. You're the one starting: すみません."
        } },
      { id: "vocab-arigatou-gozaimasu", type: "say", situation: "A stranger picks up the pen you dropped and hands it back. Thank them politely.",
        context: "On the bus · Your pen" },
      { id: "vocab-douitashimashite", type: "gap", situation: "A parcel for your neighbour came to your door, and you take it round. She thanks you.",
        context: "Your neighbour's door · Her parcel", lines: [{ who: "Neighbour", ja: "ありがとうございます。" }, { who: "You", ja: "{_}。" }],
        en: "Thank you. — You're welcome.", choices: ["vocab-douitashimashite", "vocab-arigatou-gozaimasu", "vocab-sumimasen"],
        feedback: {
          "vocab-arigatou-gozaimasu": "She's thanking you, so you don't thank her back. You're the one who helped: どういたしまして.",
          "vocab-sumimasen": "すみません would apologise or call for attention. You're answering her thanks: どういたしまして."
        } },
      { id: "vocab-dewa-mata", type: "gap", situation: "Your Japanese class ends, and you'll see your classmate Yuki at the next class on Thursday.",
        context: "End of class · Yuki, until Thursday", lines: [{ who: "You", ja: "{_}。" }],
        en: "See you.", choices: ["vocab-dewa-mata", "vocab-ogenkide", "vocab-sayounara"],
        feedback: {
          "vocab-ogenkide": "お[元気|げんき]で is for a long parting, like a move abroad. You'll see Yuki on Thursday: では、また.",
          "vocab-sayounara": "With a classmate you'll see on Thursday, さようなら can sound formal or final. では、また is the everyday see-you."
        } },
      { id: "vocab-sayounara", type: "meaning", prompt: "School is over. The children walk out past the head teacher at the gate and call out {さようなら}！ What are they saying?",
        heard: "さようなら！", choices: ["Good morning", "Goodbye", "Thank you"], answer: 1,
        feedback: {
          0: "Good morning is おはようございます, and the school day is over. They're leaving: goodbye.",
          2: "Thank you is ありがとうございます. さようなら is what pupils call out as they leave: goodbye."
        },
        correct: "Goodbye: the end-of-school parting, pupils to their teachers." },
      { id: "vocab-ogenkide", type: "say", situation: "Your exchange friend flies home tomorrow and you won't meet for a year. Wish them well.",
        context: "The airport · For a year" }
    ],
    use: {
      title: "Use it: ask, thank, part",
      prompt: "A classmate shows you the way to the library, and later you part. Put your three lines in order.",
      translation: "Excuse me. (A classmate shows you the way.) Thank you. (Later, as you part:) See you.",
      // Three moments, not one breath: Your turn shows them as three lines.
      turns: [
        { label: "You, to a classmate", count: 1, en: "Excuse me." },
        { label: "You, once they've shown you the way", count: 1, en: "Thank you." },
        { label: "You, later, as you part", count: 1, en: "See you." }
      ],
      tiles: ["すみません。", "ありがとうございます。", "では、また。"],
      decoys: ["どういたしまして。", "はじめまして。"],
      correct: "すみません to get their attention, ありがとうございます once they've helped, では、また as you part.",
      reply: "では、また。",
      replyEn: "See you."
    },
    cards: {
      say: "vocab-arigatou-gozaimasu",
      sayNote: "Polite thank you",
      meaning: "vocab-sayounara",
      meaningNote: "A goodbye, as pupils say to a teacher"
    }
  };

  // ---- Unit 1 · Lesson 3 · Names and introductions -------------------------------

  const NAMES = {
    // Taught as Lessons 1 and 2 are: the opening as a scene, then one phrase a
    // step with its picture, and Your turn played as Mai. The scenes feed the check.
    minutes: 10,
    intro: "Say who you are, ask who someone is, and call people by the right name: さん for classmates, [先生|せんせい] for your teacher. Learn each one, hear it in its scene, rehearse its Anki cards, then check yourself and send the lesson to Anki.",
    lead: [
      {
        "type": "scene",
        "title": "Start with a real moment",
        "time": "8:45",
        "place": "Before the first class · collecting a name card",
        "figure": "office-staff-guiding",
        "items": [
          {
            "label": "[佐藤|さとう] · Sato, at reception",
            "ja": "お{[名前|なまえ]}は？",
            "romaji": "O-namae wa?",
            "en": "Your name, please?"
          },
          {
            "label": "マイ · Mai",
            "ja": "マイです。",
            "romaji": "Mai desu.",
            "en": "I'm Mai.",
            "mine": true
          },
          {
            "label": "[佐藤|さとう] · Sato",
            "ja": "マイ{さん}ですね。はい、どうぞ。",
            "romaji": "Mai-san desu ne. Hai, dōzo.",
            "en": "Mai. Here you are."
          },
          {
            "label": "マイ · Mai",
            "ja": "ありがとうございます。{[先生|せんせい]}のお{[名前|なまえ]}は？",
            "romaji": "Arigatō gozaimasu. Sensei no o-namae wa?",
            "en": "Thank you. What's the teacher's name?",
            "mine": true
          },
          {
            "label": "[佐藤|さとう] · Sato",
            "ja": "[田中|たなか]{[先生|せんせい]}です。",
            "romaji": "Tanaka-sensei desu.",
            "en": "Ms Tanaka."
          },
          {
            "label": "マイ · Mai",
            "ja": "ありがとうございます。",
            "romaji": "Arigatō gozaimasu.",
            "en": "Thank you.",
            "mine": true
          }
        ]
      },
      {
        "type": "text",
        "text": "Before her first class, Mai collects her name card at reception and asks who will be teaching. Sato finds the card, checks the name and hands it over. Later, you'll hear how Ms Tanaka introduces herself without adding a title to her own name."
      },
      {
        "type": "tip",
        "title": "Conversation helpers",
        "text": "The は in お[名前|なまえ]は is said wa, and a rising voice makes it a question: \"Your name?\". ～ですね checks something: マイさんですね, \"Mai, right?\""
      },
      {
        "type": "list",
        "title": "By the end of this lesson you can",
        "items": [
          "Ask a name courteously with お[名前|なまえ]は？, and check it with さんですね.",
          "Call people the right way: ～さん for others, [先生|せんせい] for your teacher, and nothing on your own name.",
          "Ask for a name again when you miss it, and ask who someone is with どなた.",
          "Recognise the other ways people say I and you, without needing to use them."
        ]
      }
    ],
    sections: [
      {
        "title": "[先生|せんせい] – Teacher",
        "blocks": [
          {
            "type": "rule",
            "text": "Means teacher, and is what you call one: [先生|せんせい], or [田中|たなか][先生|せんせい]."
          },
          {
            "type": "phrase",
            "id": "sensei",
            "romaji": "sensei",
            "tags": [
              "Person",
              "Title"
            ],
            "sounds": [
              [
                "せ",
                "se"
              ],
              [
                "ん",
                "n"
              ],
              [
                "せ",
                "se"
              ],
              [
                "い",
                "(e)",
                true
              ]
            ],
            "explain": "Doctors are [先生|せんせい] too. Introducing herself, Ms Tanaka says [田中|たなか]です. You add the title when you address her: [田中|たなか][先生|せんせい].",
            "literal": "\"Born before\": someone ahead of you in learning.",
            "who": "Your teacher, and doctors: [先生|せんせい], or [田中|たなか][先生|せんせい]. Never added to your own name.",
            "when": "Instead of さん, after your teacher's name, or on its own to call them.",
            "registerText": "A respectful title.",
            "picture": "teacher"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "[佐藤|さとう], at reception, asked the teacher's name",
                "ja": "[田中|たなか]{[先生|せんせい]}です。",
                "romaji": "Tanaka-sensei desu.",
                "en": "The teacher? It's Ms Tanaka."
              },
              {
                "label": "[田中|たなか], introducing herself",
                "ja": "はじめまして。[田中|たなか]です。",
                "romaji": "Hajimemashite. Tanaka desu.",
                "en": "Nice to meet you. I'm Tanaka."
              }
            ]
          },
          {
            "type": "tip",
            "title": "One title, not two",
            "text": "Call your teacher [田中|たなか][先生|せんせい], or just [先生|せんせい]. Don't stack them as [先生|せんせい]さん. Introducing herself, she simply says [田中|たなか]です."
          },
          {
            "type": "check",
            "prompt": "You meet your teacher, Ms Tanaka, in the corridor. Greet her by name.",
            "sentence": "You: [田中|たなか]＿＿、おはようございます。",
            "choices": [
              {
                "text": "[先生|せんせい]"
              },
              {
                "text": "さん",
                "feedback": "さん is polite, but your teacher is called by [先生|せんせい] instead: [田中|たなか][先生|せんせい]."
              },
              {
                "text": "[学生|がくせい]",
                "feedback": "[学生|がくせい] is a student. Your teacher is [田中|たなか][先生|せんせい]."
              }
            ],
            "answer": 0,
            "correct": "[先生|せんせい], \"Teacher\", is the one for this moment."
          }
        ]
      },
      {
        "title": "[名前|なまえ] – Name",
        "blocks": [
          {
            "type": "rule",
            "text": "お[名前|なまえ]は？ asks someone's name courteously."
          },
          {
            "type": "phrase",
            "id": "namae",
            "romaji": "namae",
            "tags": [
              "Noun"
            ],
            "sounds": [
              [
                "な",
                "na"
              ],
              [
                "ま",
                "ma"
              ],
              [
                "え",
                "e"
              ]
            ],
            "explain": "The は is said wa, and a rising voice makes it a question. [先生|せんせい]のお[名前|なまえ]は？ asks the teacher's name: の links the teacher to the name.",
            "literal": "Name. お[名前|なまえ] is the polite version for someone else's name.",
            "who": "[名前|なまえ]は？ to a classmate; お[名前|なまえ]は？ to a stranger.",
            "when": "When you ask or give a name.",
            "registerText": "Neutral: fine in casual and polite sentences alike. お[名前|なまえ] adds respect when you ask someone else's.",
            "picture": "name-badge"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "[佐藤|さとう], at reception",
                "ja": "お{[名前|なまえ]}は？",
                "romaji": "O-namae wa?",
                "en": "Your name, please?"
              },
              {
                "label": "マイ · Mai",
                "ja": "[先生|せんせい]のお{[名前|なまえ]}は？",
                "romaji": "Sensei no o-namae wa?",
                "en": "What's the teacher's name?"
              }
            ]
          },
          {
            "type": "examples",
            "title": "When you miss a name",
            "items": [
              {
                "label": "ケン · Ken, your new partner",
                "ja": "ケンです。",
                "romaji": "Ken desu.",
                "en": "I'm Ken."
              },
              {
                "label": "You, who didn't catch it",
                "ja": "すみません。もういちど、おねがいします。",
                "romaji": "Sumimasen. Mō ichido, onegaishimasu.",
                "en": "Sorry, could you say that again?"
              },
              {
                "label": "ケン · Ken",
                "ja": "ケンです。",
                "romaji": "Ken desu.",
                "en": "Ken."
              },
              {
                "label": "You",
                "ja": "ケンさんですね。",
                "romaji": "Ken-san desu ne.",
                "en": "Ken, right?"
              }
            ]
          },
          {
            "type": "tip",
            "title": "Asking again is part of it",
            "text": "もういちど means \"one more time\": learn すみません。もういちど、おねがいします。 as a whole. Asking someone to repeat their name is part of a good conversation, not a failure to have one."
          },
          {
            "type": "check",
            "prompt": "Ken asks you something about your teacher. What does he want to know?",
            "sentence": "ケン: [先生|せんせい]の＿＿は？\nYou: [田中|たなか][先生|せんせい]です。",
            "choices": [
              {
                "text": "[名前|なまえ]"
              },
              {
                "text": "[人|ひと]",
                "feedback": "[人|ひと] means person. Your answer is a name, so the question is [名前|なまえ]は？"
              },
              {
                "text": "[学生|がくせい]",
                "feedback": "[学生|がくせい] is a student. Your answer is a name: [名前|なまえ]."
              }
            ],
            "answer": 0,
            "correct": "[名前|なまえ], \"Name\", is the one for this moment."
          }
        ]
      },
      {
        "title": "[私|わたし] – I, me",
        "blocks": [
          {
            "type": "rule",
            "text": "The everyday polite I, for anyone."
          },
          {
            "type": "phrase",
            "id": "watashi",
            "romaji": "watashi",
            "tags": [
              "Pronoun",
              "I"
            ],
            "sounds": [
              [
                "わ",
                "wa"
              ],
              [
                "た",
                "ta"
              ],
              [
                "し",
                "shi"
              ]
            ],
            "explain": "Once people know who's talking, it's often left out: [学生|がくせい]です is enough.",
            "literal": "I, me. The everyday polite I.",
            "who": "Anyone: a safe default for polite introductions.",
            "when": "When it isn't clear who you're talking about. Once it is, leave it out.",
            "register": 1
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "You, introducing yourself to the class",
                "ja": "{[私|わたし]}はマイです。よろしくおねがいします。",
                "en": "I'm Mai. Nice to meet you."
              }
            ]
          },
          {
            "type": "tip",
            "title": "は marks the topic",
            "text": "[私|わたし]は[学生|がくせい]です: は, said wa, marks what you're talking about, here I. Once that's clear, [学生|がくせい]です is enough. Both are right; the shorter one often flows better."
          },
          {
            "type": "check",
            "prompt": "A new club. Everyone takes turns to say who they are. Start your line.",
            "sentence": "You: ＿＿はマイです。",
            "choices": [
              {
                "text": "[私|わたし]"
              },
              {
                "text": "あなた",
                "feedback": "あなた means you. You're talking about yourself, so it's [私|わたし]."
              },
              {
                "text": "[先生|せんせい]",
                "feedback": "[先生|せんせい] is the teacher. About yourself, it's [私|わたし]."
              }
            ],
            "answer": 0,
            "correct": "[私|わたし], \"I, me\", is the one for this moment."
          }
        ]
      },
      {
        "title": "[学生|がくせい] – Student",
        "blocks": [
          {
            "type": "rule",
            "text": "A student. It's especially common for university and college students, but its use is broader."
          },
          {
            "type": "phrase",
            "id": "gakusei",
            "romaji": "gakusei",
            "tags": [
              "Person"
            ],
            "sounds": [
              [
                "が",
                "ga"
              ],
              [
                "く",
                "ku"
              ],
              [
                "せ",
                "se"
              ],
              [
                "い",
                "(e)",
                true
              ]
            ],
            "explain": "[私|わたし]は[学生|がくせい]です: I'm a student.",
            "soundNote": "The u in く is often very light, but keep the k sound and the word's timing: が・く・せ・い.",
            "literal": "[学|がく], study, + [生|せい], a person: someone who studies.",
            "who": "Said about yourself or others: [私|わたし]は[学生|がくせい]です.",
            "when": "Often university and college students, but enrolment and context decide. Schoolchildren are usually [生徒|せいと] or [児童|じどう].",
            "registerText": "Neutral: fine in casual and polite sentences alike.",
            "picture": "student-man"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Staff, checking eligibility for a student library card",
                "ja": "[学生|がくせい]ですか。",
                "en": "Are you a student?"
              },
              {
                "label": "You",
                "ja": "はい、{[学生|がくせい]}です。",
                "en": "Yes, I am."
              }
            ]
          },
          {
            "type": "tip",
            "title": "A question with か",
            "text": "[学生|がくせい]ですか asks \"Are you a student?\" when you're talking with that person. You don't need あなた to make the \"you\" clear."
          },
          {
            "type": "check",
            "prompt": "At the library desk, you're asked if you're a teacher. Say you're a student.",
            "sentence": "You: [私|わたし]は＿＿です。",
            "choices": [
              {
                "text": "[学生|がくせい]"
              },
              {
                "text": "[先生|せんせい]",
                "feedback": "[先生|せんせい] is a teacher. You're a student: [学生|がくせい]."
              },
              {
                "text": "[名前|なまえ]",
                "feedback": "[名前|なまえ] is a name. To say what you are, it's [学生|がくせい]."
              }
            ],
            "answer": 0,
            "correct": "[学生|がくせい], \"Student\", is the one for this moment.",
            "picture": "library"
          }
        ]
      },
      {
        "title": "[僕|ぼく] – I (boys and men)",
        "blocks": [
          {
            "type": "rule",
            "text": "An I commonly used by boys and men, with a masculine feel. It's fine with です: [僕|ぼく]はケンです."
          },
          {
            "type": "phrase",
            "id": "vocab-boku",
            "romaji": "boku",
            "tags": [
              "Pronoun",
              "I"
            ],
            "sounds": [
              [
                "ぼ",
                "bo"
              ],
              [
                "く",
                "ku"
              ]
            ],
            "explain": "[私|わたし] is a safe default for anyone.",
            "literal": "I, commonly used by boys and men.",
            "who": "Commonly boys and men, with friends, classmates and in polite sentences: [僕|ぼく]はケンです.",
            "when": "Recognise it. [私|わたし] is a safe default for anyone.",
            "registerText": "Less formal than [私|わたし], but fine with です and ます."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ケン, introducing himself to the class",
                "ja": "{[僕|ぼく]}はケンです。よろしくおねがいします。",
                "en": "I'm Ken. Pleased to meet you."
              }
            ]
          },
          {
            "type": "check",
            "listen": "[僕|ぼく]はタロウです。",
            "prompt": "A boy in your club says {[僕|ぼく]}はタロウです. What does [僕|ぼく] mean?",
            "choices": [
              {
                "text": "I, as boys and men say it"
              },
              {
                "text": "You",
                "feedback": "You would be あなた. [僕|ぼく] is the boy himself: I."
              },
              {
                "text": "My teacher",
                "feedback": "Your teacher is [先生|せんせい]. [僕|ぼく] is I, for boys and men."
              }
            ],
            "answer": 0,
            "correct": "[僕|ぼく] is an I for boys and men, less formal than [私|わたし]."
          }
        ]
      },
      {
        "title": "～さん – Mr, Ms (after a name)",
        "blocks": [
          {
            "type": "rule",
            "text": "A courteous ending after someone else's name: ケンさん, [田中|たなか]さん. Use the name the person uses."
          },
          {
            "type": "phrase",
            "id": "n5-san",
            "romaji": "san",
            "tags": [
              "After a name"
            ],
            "sounds": [
              [
                "さ",
                "sa"
              ],
              [
                "ん",
                "n",
                true
              ]
            ],
            "explain": "Never after your own name.",
            "literal": "Not an exact Mr or Ms: it doesn't show gender or marital status, and it can follow a first name or a family name.",
            "who": "After other people's names: ケンさん, [田中|たなか]さん.",
            "when": "A courteous default after someone's name. Your teacher gets [先生|せんせい], and close friends may use names alone. Never after your own.",
            "registerText": "A courteous default."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "[先生|せんせい], after the introductions",
                "ja": "マイ{さん}、ケンさん、よろしくおねがいします。",
                "en": "Mai, Ken, pleased to meet you."
              }
            ]
          },
          {
            "type": "cards",
            "title": "Who's who in the class",
            "items": [
              {
                "eyebrow": "You",
                "main": "[私|わたし]",
                "sub": "マイです: no さん for yourself",
                "tone": "info"
              },
              {
                "eyebrow": "A classmate",
                "main": "ケンさん",
                "sub": "Name + さん",
                "tone": "particle"
              },
              {
                "eyebrow": "Your teacher",
                "main": "[田中|たなか][先生|せんせい]",
                "sub": "Name + [先生|せんせい], instead of さん",
                "tone": "topic"
              }
            ]
          },
          {
            "type": "tip",
            "title": "Introducing a friend",
            "text": "[紹介|しょうかい]します, then the friend's name with さん: [紹介|しょうかい]します。ユキさんです. Your friend then says はじめまして and their name, and you answer as you learnt in Lesson 1."
          },
          {
            "type": "spot",
            "title": "Spot the mistake",
            "items": [
              {
                "wrong": "[田中|たなか][先生|せんせい]さん、おはようございます。",
                "meaning": "To your teacher, Ms Tanaka",
                "fix": "[田中|たなか][先生|せんせい]、おはようございます。",
                "why": "[先生|せんせい] already does the job of さん. Use one or the other, never both."
              }
            ]
          },
          {
            "type": "spot",
            "title": "Spot the mistake",
            "items": [
              {
                "wrong": "[私|わたし]はマイさんです。",
                "meaning": "Introducing yourself",
                "fix": "[私|わたし]はマイです。",
                "why": "さん is for other people's names, never your own."
              }
            ]
          }
        ]
      },
      {
        "title": "[人|ひと] – Person, people",
        "blocks": [
          {
            "type": "rule",
            "text": "A person."
          },
          {
            "type": "phrase",
            "id": "hito",
            "romaji": "hito",
            "tags": [
              "Person"
            ],
            "sounds": [
              [
                "ひ",
                "hi"
              ],
              [
                "と",
                "to"
              ]
            ],
            "explain": "[次|つぎ]の[人|ひと] is the next person in a queue.",
            "literal": "Person, people.",
            "who": "Anyone: [次|つぎ]の[人|ひと], the next person.",
            "when": "Recognise it on its own. After a country it's read じん: Lesson 6.",
            "registerText": "Neutral: fine in casual and polite sentences alike.",
            "picture": "person-figure"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Staff",
                "ja": "[次|つぎ]の{[人|ひと]}、どうぞ。",
                "en": "Next person, please."
              }
            ]
          },
          {
            "type": "check",
            "listen": "[次|つぎ]の[人|ひと]、どうぞ。",
            "prompt": "At the office, staff call out {[次|つぎ]の[人|ひと]}、どうぞ. Who are they calling?",
            "choices": [
              {
                "text": "The next name",
                "feedback": "A name is [名前|なまえ]. [人|ひと] is a person: whoever is next in the queue."
              },
              {
                "text": "The next person"
              },
              {
                "text": "The next teacher",
                "feedback": "A teacher is [先生|せんせい]. [人|ひと] is any person: whoever's next."
              }
            ],
            "answer": 1,
            "correct": "[次|つぎ]の[人|ひと]: the next person in the queue."
          }
        ]
      },
      {
        "title": "[私|わたくし] – I (formal)",
        "blocks": [
          {
            "type": "rule",
            "text": "A more formal I, the same kanji as [私|わたし]."
          },
          {
            "type": "phrase",
            "id": "n5-watakushi",
            "romaji": "watakushi",
            "tags": [
              "Pronoun",
              "I",
              "Formal"
            ],
            "sounds": [
              [
                "わ",
                "wa"
              ],
              [
                "た",
                "ta"
              ],
              [
                "く",
                "ku"
              ],
              [
                "し",
                "shi"
              ]
            ],
            "explain": "Staff and speakers use it; recognise it, and use [私|わたし] yourself.",
            "literal": "A more formal I, the same kanji as [私|わたし].",
            "who": "Hotel and shop staff, speeches, formal letters.",
            "when": "Recognise it. Use [私|わたし] yourself.",
            "register": 2
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Staff, introducing herself formally",
                "ja": "{わたくし}は[山田|やまだ]です。",
                "romaji": "Watakushi wa Yamada desu.",
                "en": "I'm Yamada. (formal)"
              }
            ]
          },
          {
            "type": "cards",
            "title": "Three ways to say I",
            "items": [
              {
                "eyebrow": "A safe default",
                "main": "[私|わたし]",
                "sub": "The one to use",
                "tone": "info"
              },
              {
                "eyebrow": "Common for boys and men",
                "main": "[僕|ぼく]",
                "sub": "Less formal: recognise it",
                "tone": "particle"
              },
              {
                "eyebrow": "More formal",
                "main": "わたくし",
                "sub": "Staff, speeches: recognise it",
                "tone": "topic"
              }
            ]
          },
          {
            "type": "check",
            "listen": "わたくしは[山田|やまだ]です。",
            "prompt": "A member of staff introduces herself: {わたくし}は[山田|やまだ]です. What is she saying?",
            "choices": [
              {
                "text": "You're Yamada",
                "feedback": "あなた means you. わたくし means I: the staff member is introducing herself."
              },
              {
                "text": "Who is Yamada?",
                "feedback": "She is giving her own name. わたくし is a formal I, so she means I am Yamada."
              },
              {
                "text": "I'm Yamada, said formally"
              }
            ],
            "answer": 2,
            "correct": "わたくし is a more formal I."
          }
        ]
      },
      {
        "title": "あなた – You",
        "blocks": [
          {
            "type": "rule",
            "text": "Means you. How it lands depends on the context: normal on forms, often distant face to face."
          },
          {
            "type": "phrase",
            "id": "anata",
            "romaji": "anata",
            "tags": [
              "Pronoun",
              "You"
            ],
            "sounds": [
              [
                "あ",
                "a"
              ],
              [
                "な",
                "na"
              ],
              [
                "た",
                "ta"
              ]
            ],
            "explain": "Use their name: マイさんは[学生|がくせい]ですか。",
            "literal": "You.",
            "who": "Seen on forms and in textbooks; between partners it can mean \"dear\".",
            "when": "Recognise it. In conversation, use the person's name with さん, or leave you out.",
            "registerText": "Depends on the context: in conversation, a name is usually better."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A workbook question",
                "ja": "{あなた}の[名前|なまえ]は？",
                "en": "Your name?"
              }
            ]
          },
          {
            "type": "tip",
            "title": "Use names, not あなた",
            "text": "Textbooks and forms say あなた. Face to face, a name with さん, a title, or leaving \"you\" out usually works better: マイさんは[学生|がくせい]ですか, \"Are you a student, Mai?\". あなた isn't an insult, but it can sound distant."
          },
          {
            "type": "check",
            "sentence": "{あなた}の[名前|なまえ]は？",
            "prompt": "A textbook exercise asks {あなた}の[名前|なまえ]は？ What is it asking?",
            "choices": [
              {
                "text": "Your name"
              },
              {
                "text": "My name",
                "feedback": "My name would be [私|わたし]の[名前|なまえ]. あなた is you: your name."
              },
              {
                "text": "The teacher's name",
                "feedback": "That would be [先生|せんせい]の[名前|なまえ]. あなた is you, the reader."
              }
            ],
            "answer": 0,
            "correct": "あなた is you: the book is asking your name."
          }
        ]
      },
      {
        "title": "[自分|じぶん] – Oneself, your own",
        "blocks": [
          {
            "type": "rule",
            "text": "Self, oneself: who it refers to comes from the context."
          },
          {
            "type": "phrase",
            "id": "n5-jibun",
            "romaji": "jibun",
            "tags": [
              "Pronoun"
            ],
            "sounds": [
              [
                "じ",
                "ji"
              ],
              [
                "ぶ",
                "bu"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "explain": "In an instruction, [自分|じぶん]の[名前|なまえ] means your own name.",
            "literal": "Self, oneself: who it refers to comes from the context.",
            "who": "Anyone: [自分|じぶん]の[名前|なまえ], one's own name.",
            "when": "Recognise it in instructions and exercises: [自分|じぶん]の[名前|なまえ], your own name.",
            "registerText": "Neutral: fine in casual and polite sentences alike."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A workbook instruction",
                "ja": "{[自分|じぶん]}の[名前|なまえ]",
                "en": "Your own name"
              }
            ]
          },
          {
            "type": "check",
            "sentence": "{[自分|じぶん]}の[名前|なまえ]",
            "prompt": "A workbook exercise has the heading {[自分|じぶん]}の[名前|なまえ]. Whose name do you write?",
            "choices": [
              {
                "text": "The teacher's",
                "feedback": "The teacher's would be [先生|せんせい]の[名前|なまえ]. [自分|じぶん] is oneself: your own."
              },
              {
                "text": "Your own"
              },
              {
                "text": "A friend's",
                "feedback": "A friend's would use their name. [自分|じぶん] points back to you: your own name."
              }
            ],
            "answer": 1,
            "correct": "[自分|じぶん] is oneself: your own name."
          }
        ]
      },
      {
        "title": "どなた – Who (polite)",
        "blocks": [
          {
            "type": "rule",
            "text": "A polite who."
          },
          {
            "type": "phrase",
            "id": "n5-donata",
            "romaji": "donata",
            "tags": [
              "Question"
            ],
            "sounds": [
              [
                "ど",
                "do"
              ],
              [
                "な",
                "na"
              ],
              [
                "た",
                "ta"
              ]
            ],
            "explain": "どなたですか asks who someone is: at a door, or on the phone.",
            "literal": "Who, politely. だれ is the everyday who.",
            "who": "At the door, on the phone, to anyone you should be polite to.",
            "when": "どなたですか: who is it?",
            "register": 1,
            "picture": "knocking-woman"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "マイ · Mai, at a knock on her flat door",
                "ja": "{どなた}ですか。",
                "en": "Who is it?"
              },
              {
                "label": "ケン",
                "ja": "ケンです。",
                "en": "It's Ken."
              },
              {
                "label": "マイ, looking at a photo of the head librarian",
                "ja": "{どなた}ですか。",
                "romaji": "Donata desu ka.",
                "en": "Who's that?"
              },
              {
                "label": "ユキ · Yuki",
                "ja": "[山田|やまだ]さんです。",
                "romaji": "Yamada-san desu.",
                "en": "That's Ms Yamada."
              }
            ]
          },
          {
            "type": "tip",
            "title": "A polite word, a careful question",
            "text": "どなた is the respectful who, but asking someone new \"who are you?\" can still be blunt. Meeting someone, introduce yourself and ask お[名前|なまえ]は？ instead."
          }
        ]
      },
      {
        "title": "[紹介|しょうかい]する – To introduce",
        "blocks": [
          {
            "type": "rule",
            "text": "To introduce someone."
          },
          {
            "type": "phrase",
            "id": "vocab-shoukaisuru",
            "romaji": "shōkai suru",
            "tags": [
              "Verb"
            ],
            "sounds": [
              [
                "しょ",
                "sho"
              ],
              [
                "う",
                "(o)",
                true
              ],
              [
                "か",
                "ka"
              ],
              [
                "い",
                "i"
              ],
              [
                "す",
                "su"
              ],
              [
                "る",
                "ru"
              ]
            ],
            "explain": "[紹介|しょうかい]します, \"let me introduce\", comes before the name of the person being introduced.",
            "soundNote": "しょう is a long sho: shōkai.",
            "literal": "To introduce someone or something. [紹介|しょうかい]します: let me introduce.",
            "who": "Said by the person doing the introducing.",
            "when": "Recognise it before a name: [紹介|しょうかい]します。ユキさんです.",
            "registerText": "A plain verb; the polite form is [紹介|しょうかい]します.",
            "picture": "introducing-someone"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ケン",
                "ja": "{[紹介|しょうかい]します}。ユキさんです。",
                "en": "Let me introduce you. This is Yuki."
              },
              {
                "label": "ユキ",
                "ja": "はじめまして。ユキです。よろしくおねがいします。",
                "en": "Hi, I'm Yuki. Nice to meet you."
              },
              {
                "label": "You",
                "ja": "マイです。こちらこそ、よろしくおねがいします。",
                "en": "I'm Mai. Nice to meet you too."
              }
            ]
          },
          {
            "type": "check",
            "listen": "[紹介|しょうかい]します。ケンさんです。",
            "prompt": "At a party, your host says {[紹介|しょうかい]します}。ケンさんです. What is she doing?",
            "choices": [
              {
                "text": "Introducing Ken"
              },
              {
                "text": "Thanking Ken",
                "feedback": "Thanking would be ありがとうございます. [紹介|しょうかい]します introduces: here's Ken."
              },
              {
                "text": "Asking who Ken is",
                "feedback": "Asking who would be どなたですか. She's telling you: let me introduce Ken."
              }
            ],
            "answer": 0,
            "correct": "[紹介|しょうかい]します comes before the person being introduced."
          }
        ]
      },
      {
        "title": "Your turn: getting names right",
        "blocks": [
          {
            "type": "rule",
            "text": "Your first class. Swap names with a new classmate, ask again when you miss his, then greet your teacher."
          },
          {
            "type": "text",
            "text": "Choose each of your lines, then say them out loud."
          },
          {
            "type": "roleplay",
            "title": "Now you're Mai",
            "time": "8:55",
            "place": "The first class",
            "picture": "classroom",
            "items": [
              {
                "label": "You, to a new classmate",
                "mine": true,
                "en": "Hi, I'm Mai. What's your name?",
                "choices": [
                  {
                    "ja": "はじめまして。マイです。お{[名前|なまえ]}は？"
                  },
                  {
                    "ja": "はじめまして。マイ{さん}です。",
                    "feedback": "さん is a courtesy you give other people. Your own name goes plain: マイです."
                  },
                  {
                    "ja": "はじめまして。{あなた}は？",
                    "feedback": "あなた can sound distant to someone you've just met. お名前は？ asks courteously."
                  }
                ]
              },
              {
                "label": "Your classmate, quickly",
                "ja": "ケンです。",
                "en": "I'm Ken. (You don't quite catch the name.)"
              },
              {
                "label": "You",
                "mine": true,
                "en": "Sorry, could you say that again?",
                "choices": [
                  {
                    "ja": "すみません。もういちど、おねがいします。"
                  },
                  {
                    "ja": "どういたしまして。",
                    "feedback": "That answers thanks. You missed his name, so ask him to say it again."
                  },
                  {
                    "ja": "{[先生|せんせい]}ですか。",
                    "feedback": "Don't guess: he's a classmate, and you missed his name. Ask him to repeat it."
                  }
                ]
              },
              {
                "label": "Your classmate",
                "ja": "ケンです。",
                "en": "Ken."
              },
              {
                "label": "You",
                "mine": true,
                "en": "Ken, right?",
                "choices": [
                  {
                    "ja": "ケン{さん}ですね。"
                  },
                  {
                    "ja": "ケンですね。",
                    "alsoRight": true,
                    "note": "The name on its own is understandable too. さん is a courteous choice with a new classmate."
                  },
                  {
                    "ja": "{[先生|せんせい]}ですね。",
                    "feedback": "He's a classmate, not the teacher. Check his name: ケンさんですね."
                  }
                ]
              },
              {
                "label": "Your classmate",
                "ja": "はい。よろしくおねがいします。",
                "en": "Yes. Good to meet you."
              },
              {
                "label": "You",
                "mine": true,
                "en": "Nice to meet you too.",
                "choices": [
                  {
                    "ja": "こちらこそ、よろしくおねがいします。"
                  },
                  {
                    "ja": "どういたしまして。",
                    "feedback": "He is introducing himself, rather than thanking you. Reply with よろしくおねがいします."
                  }
                ]
              },
              {
                "label": "You, as Ms Tanaka comes in",
                "mine": true,
                "en": "Good morning, Ms Tanaka.",
                "choices": [
                  {
                    "ja": "[田中|たなか]{[先生|せんせい]}、おはようございます。"
                  },
                  {
                    "ja": "[田中|たなか][先生|せんせい]さん、おはようございます。",
                    "feedback": "[先生|せんせい] already does the job of さん: use one, not both."
                  },
                  {
                    "ja": "[田中|たなか]さん、おはようございます。",
                    "feedback": "In class, your teacher gets [先生|せんせい], not さん: [田中|たなか][先生|せんせい]."
                  }
                ]
              },
              {
                "label": "[田中|たなか] · Tanaka",
                "ja": "おはようございます。",
                "en": "Good morning."
              }
            ],
            "done": "That's names got right. Say your lines out loud now, then try it with your own name."
          },
          {
            "type": "tip",
            "title": "Why it works",
            "text": "お[名前|なまえ]は？ to ask, もういちど、おねがいします when you miss it, name + さんですね to check, and [先生|せんせい] for your teacher."
          },
          {
            "type": "text",
            "text": "In the lesson check you'll build it again from pieces."
          }
        ]
      },
      {
        "title": "Rehearse your Anki cards",
        "blocks": [
          {
            "type": "rule",
            "text": "These are the cards Anki will give you. Try each one here first."
          },
          {
            "type": "recap",
            "title": "This lesson's phrases"
          },
          {
            "type": "text",
            "text": "A meaning card shows the Japanese: say what it means. A say-it card shows a situation: say the Japanese out loud before you look. Press Again if you hesitated, Good if it came straight away."
          },
          {
            "type": "rehearse"
          }
        ]
      }
    ],
    ankiGuide: ANKI_GUIDE,
    scenes: [
      {
        "key": "class",
        "time": "9:00",
        "title": "The first class",
        "summary": "Your teacher and a classmate introduce themselves, and so do you",
        "lines": [
          {
            "who": "[先生|せんせい]",
            "ja": "はじめまして。[田中|たなか]です。よろしくおねがいします。",
            "en": "I'm Tanaka. Nice to meet you."
          },
          {
            "narration": "The teacher invites the two newcomers to introduce themselves. You call her [田中|たなか][先生|せんせい]."
          },
          {
            "who": "[先生|せんせい]",
            "ja": "お{[名前|なまえ]}は？",
            "en": "What's your name?"
          },
          {
            "who": "You",
            "ja": "{[私|わたし]}はマイです。よろしくおねがいします。",
            "en": "I'm Mai. Nice to meet you."
          },
          {
            "who": "ケン",
            "ja": "{[僕|ぼく]}はケンです。よろしくおねがいします。",
            "en": "I'm Ken. Nice to meet you."
          },
          {
            "who": "[先生|せんせい]",
            "ja": "マイ{さん}、ケンさん、よろしくおねがいします。",
            "en": "Nice to meet you both."
          }
        ],
        "phrases": [
          {
            "id": "sensei",
            "romaji": "sensei",
            "role": "say",
            "meaning": "Teacher",
            "note": "Means teacher, and is what you call one: [先生|せんせい], or [田中|たなか][先生|せんせい]. Doctors are [先生|せんせい] too. Don't add it to your own name; teachers may call themselves [先生|せんせい] when talking to their students."
          },
          {
            "id": "namae",
            "romaji": "namae",
            "role": "say",
            "meaning": "Name",
            "note": "[名前|なまえ]は？ asks someone's name. Politely, to a stranger, it's お[名前|なまえ]は？"
          },
          {
            "id": "watashi",
            "romaji": "watashi",
            "role": "say",
            "meaning": "I, me",
            "note": "The everyday polite I, for anyone. Once people know who's talking, it's often left out: [学生|がくせい]です is enough."
          },
          {
            "id": "vocab-boku",
            "romaji": "boku",
            "role": "recognise",
            "meaning": "I (boys and men)",
            "note": "An I used mainly by boys and men: less formal than [私|わたし], and fine with です, as in [僕|ぼく]はケンです. [私|わたし] is a safe default for anyone."
          },
          {
            "id": "n5-san",
            "romaji": "san",
            "role": "say",
            "meaning": "Mr, Ms (after a name)",
            "note": "Goes after someone else's name, first or family: ケンさん, [田中|たなか]さん. Never after your own name."
          }
        ]
      },
      {
        "key": "office",
        "time": "12:00",
        "title": "Names in different settings",
        "summary": "A student card, a formal introduction and a workbook",
        "lines": [
          {
            "who": "Staff",
            "ja": "[次|つぎ]の{[人|ひと]}、どうぞ。",
            "en": "Next, please."
          },
          {
            "who": "Staff",
            "ja": "[学生|がくせい]ですか。",
            "en": "Are you a student?"
          },
          {
            "who": "You",
            "ja": "はい、{[学生|がくせい]}です。",
            "en": "Yes, I am."
          },
          {
            "who": "Staff",
            "ja": "お[名前|なまえ]は？",
            "en": "Your name, please?"
          },
          {
            "who": "You",
            "ja": "マイです。",
            "en": "I'm Mai."
          },
          {
            "narration": "At a welcome meeting, a member of staff introduces herself."
          },
          {
            "who": "Staff",
            "ja": "{わたくし}は[山田|やまだ]です。",
            "en": "I'm Yamada. (formal)"
          },
          {
            "narration": "Back in class, Mai opens a workbook. These are written prompts, rather than things a receptionist says."
          },
          {
            "who": "Workbook question",
            "ja": "{あなた}の[名前|なまえ]は？",
            "en": "What's your name?"
          },
          {
            "who": "Workbook instruction",
            "ja": "{[自分|じぶん]}の[名前|なまえ]",
            "en": "Your own name"
          },
          {
            "narration": "That evening, someone knocks at Mai’s flat."
          },
          {
            "who": "You",
            "ja": "{どなた}ですか。",
            "en": "Who is it?"
          },
          {
            "who": "ケン",
            "ja": "ケンです。",
            "en": "It's Ken."
          }
        ],
        "phrases": [
          {
            "id": "hito",
            "romaji": "hito",
            "role": "recognise",
            "meaning": "Person, people",
            "note": "A person. [次|つぎ]の[人|ひと] is the next person in a queue."
          },
          {
            "id": "n5-watakushi",
            "romaji": "watakushi",
            "role": "recognise",
            "meaning": "I (formal)",
            "note": "A more formal I, the same kanji as [私|わたし]. Staff and speakers use it; recognise it, and use [私|わたし] yourself."
          },
          {
            "id": "anata",
            "romaji": "anata",
            "role": "recognise",
            "meaning": "You",
            "note": "Means you. Normal on forms; face to face, a name usually works better: マイさんは[学生|がくせい]ですか。"
          },
          {
            "id": "n5-jibun",
            "romaji": "jibun",
            "role": "recognise",
            "meaning": "Oneself, your own",
            "note": "Self, oneself: the person it refers to comes from the context. In an instruction, [自分|じぶん]の[名前|なまえ] is your own name."
          },
          {
            "id": "n5-donata",
            "romaji": "donata",
            "role": "say",
            "meaning": "Who (polite)",
            "note": "A polite who. どなたですか asks who someone is: at a door, or on the phone."
          },
          {
            "id": "gakusei",
            "romaji": "gakusei",
            "role": "say",
            "meaning": "Student",
            "note": "A student, especially at university or college; schoolchildren are usually [生徒|せいと]. [私|わたし]は[学生|がくせい]です: I'm a student."
          }
        ]
      },
      {
        "key": "lunch",
        "time": "13:00",
        "title": "Lunch with Ken",
        "summary": "Ken introduces a friend",
        "lines": [
          {
            "who": "ケン",
            "ja": "{[紹介|しょうかい]します}。ユキさんです。",
            "en": "Let me introduce you. This is Yuki."
          },
          {
            "who": "ユキ",
            "ja": "はじめまして。ユキです。よろしくおねがいします。",
            "en": "Hi, I'm Yuki. Nice to meet you."
          },
          {
            "who": "You",
            "ja": "マイです。こちらこそ、よろしくおねがいします。",
            "en": "I'm Mai. Nice to meet you too."
          }
        ],
        "phrases": [
          {
            "id": "vocab-shoukaisuru",
            "romaji": "shōkai suru",
            "role": "recognise",
            "meaning": "To introduce",
            "note": "To introduce someone. [紹介|しょうかい]します, \"let me introduce\", comes before the name of the person being introduced."
          }
        ]
      }
    ],
    check: [
      {
        "id": "watashi",
        "type": "gap",
        "situation": "Your new neighbour introduces herself at your door. Introduce yourself back.",
        "context": "Your door · A new neighbour",
        "lines": [
          {
            "who": "Neighbour",
            "ja": "はじめまして。サトウです。"
          },
          {
            "who": "You",
            "ja": "はじめまして。{_}はマイです。"
          }
        ],
        "en": "Nice to meet you. I'm Sato. — Nice to meet you. I'm Mai.",
        "choices": [
          "watashi",
          "anata",
          "sensei"
        ],
        "feedback": {
          "anata": "あなた is you, the other person. Saying who you are, start with [私|わたし].",
          "sensei": "[先生|せんせい] is a teacher, and you're introducing yourself: [私|わたし]は."
        }
      },
      {
        "id": "sensei",
        "type": "gap",
        "situation": "Your piano teacher, Mr Kimura, comes into the room in the evening. Greet him by name.",
        "context": "A piano lesson · Mr Kimura",
        "lines": [
          {
            "who": "You",
            "ja": "[木村|きむら]{_}、こんばんは。"
          }
        ],
        "en": "Good evening, Mr Kimura.",
        "choices": [
          "sensei",
          "n5-san",
          "gakusei"
        ],
        "feedback": {
          "n5-san": "さん is polite, but any teacher, piano teachers too, is called [先生|せんせい]: [木村|きむら][先生|せんせい].",
          "gakusei": "[学生|がくせい] is a student. Mr Kimura teaches you: [木村|きむら][先生|せんせい]."
        }
      },
      {
        "id": "gakusei",
        "type": "gap",
        "situation": "At the museum, there's a cheaper ticket for students. Tell the clerk what you are.",
        "context": "The museum · The ticket desk",
        "lines": [
          {
            "who": "You",
            "ja": "[私|わたし]は{_}です。"
          }
        ],
        "en": "I'm a student.",
        "choices": [
          "gakusei",
          "sensei",
          "namae"
        ],
        "feedback": {
          "sensei": "[先生|せんせい] would say you're a teacher. The cheaper ticket is for students: [学生|がくせい].",
          "namae": "[名前|なまえ] is a name, but the clerk needs to know what you are: [学生|がくせい]."
        }
      },
      {
        "id": "namae",
        "type": "gap",
        "situation": "At the front desk, the receptionist is making your visitor's badge.",
        "context": "Reception · Your visitor's badge",
        "lines": [
          {
            "who": "Receptionist",
            "ja": "お{_}は？"
          },
          {
            "who": "You",
            "ja": "マイです。"
          }
        ],
        "en": "Your name? — Mai.",
        "choices": [
          "namae",
          "hito",
          "gakusei"
        ],
        "feedback": {
          "hito": "[人|ひと] is a person. You answered with your name, so she asked お[名前|なまえ]は？",
          "gakusei": "[学生|がくせい] is a student. For the badge she needs your name: お[名前|なまえ]は？"
        }
      },
      {
        "id": "n5-san",
        "type": "say",
        "situation": "You see your classmate Yuki in the corridor. Call her name politely: ユキ＿＿.",
        "context": "The corridor · Yuki"
      },
      {
        "id": "n5-donata",
        "type": "say",
        "situation": "Someone knocks on the door of your flat. Ask politely who it is: ＿＿ですか。",
        "context": "Your flat · A knock at the door"
      },
      {
        "id": "vocab-boku",
        "type": "meaning",
        "prompt": "On a radio show, a footballer begins: {[僕|ぼく]}は[山本|やまもと]です. What does [僕|ぼく] mean?",
        "heard": "[僕|ぼく]は[山本|やまもと]です。",
        "choices": [
          "I, as boys and men say it",
          "You",
          "Mr, Ms"
        ],
        "answer": 0,
        "feedback": {
          "1": "You is あなた. He's talking about himself: [僕|ぼく] is I.",
          "2": "Mr, Ms is さん, and it goes after a name. [僕|ぼく] comes before は: it's I."
        },
        "correct": "[僕|ぼく] is an I used mainly by boys and men, and it's fine with です."
      },
      {
        "id": "hito",
        "type": "meaning",
        "prompt": "In class, your teacher points at a drawing and says {[人|ひと]}です. What is the drawing of?",
        "heard": "[人|ひと]です。",
        "choices": [
          "A name",
          "A person",
          "A teacher"
        ],
        "answer": 1,
        "feedback": {
          "0": "A name is [名前|なまえ]. [人|ひと] is a person.",
          "2": "A teacher is [先生|せんせい]. [人|ひと] is any person."
        },
        "correct": "[人|ひと] is a person."
      },
      {
        "id": "n5-watakushi",
        "type": "meaning",
        "prompt": "A receptionist introduces herself: {わたくし}は[佐藤|さとう]です. What is she saying?",
        "heard": "わたくしは[佐藤|さとう]です。",
        "choices": [
          "I'm Sato, said formally",
          "You're Sato",
          "Who is Sato?"
        ],
        "answer": 0,
        "feedback": {
          "1": "あなた means you. わたくし means I: the receptionist is giving her own name.",
          "2": "She is introducing herself, rather than asking who someone is: わたくし means I."
        },
        "correct": "わたくし is a more formal I: she is saying her own name."
      },
      {
        "id": "anata",
        "type": "meaning",
        "prompt": "A survey at the station asks: {あなた}は[学生|がくせい]ですか。 Who is it asking about?",
        "heard": "あなたは[学生|がくせい]ですか。",
        "choices": [
          "You, the person answering",
          "Your teacher",
          "The person who wrote it"
        ],
        "answer": 0,
        "feedback": {
          "1": "Your teacher would be [先生|せんせい]. あなた is you: whoever answers the survey.",
          "2": "The writer would say [私|わたし]. あなた is you, the reader."
        },
        "correct": "あなた is you. Surveys and forms use it; face to face, people use your name."
      },
      {
        "id": "n5-jibun",
        "type": "meaning",
        "prompt": "Ken shows you a picture he drew: {[自分|じぶん]}の[顔|かお]です. Whose face is it?",
        "heard": "[自分|じぶん]の[顔|かお]です。",
        "choices": [
          "Ken's own",
          "Yours",
          "The teacher's"
        ],
        "answer": 0,
        "feedback": {
          "1": "Yours would be マイさんの. [自分|じぶん] points back to Ken: his own face.",
          "2": "The teacher's would be [先生|せんせい]の. [自分|じぶん] is oneself: Ken's own."
        },
        "correct": "[自分|じぶん] is oneself: it's Ken's own face."
      },
      {
        "id": "vocab-shoukaisuru",
        "type": "meaning",
        "prompt": "At work, your manager brings a new colleague over: {[紹介|しょうかい]します}。[伊藤|いとう]さんです. What is she doing?",
        "heard": "[紹介|しょうかい]します。[伊藤|いとう]さんです。",
        "choices": [
          "Introducing Ms Ito",
          "Thanking Ms Ito",
          "Asking who Ms Ito is"
        ],
        "answer": 0,
        "feedback": {
          "1": "Thanking would be ありがとうございます. [紹介|しょうかい]します comes before a name: she's introducing her.",
          "2": "Asking who would be どなたですか. [紹介|しょうかい]します, let me introduce, tells you who she is."
        },
        "correct": "[紹介|しょうかい]します, let me introduce, then the person's name."
      }
    ],
    use: {
      "title": "Use it: introducing yourself at a club",
      "prompt": "At a mixed student-and-staff welcome event, introduce yourself and say you're a student. 〇〇 is where your name goes.",
      "translation": "I'm 〇〇. I'm a student. Nice to meet you.",
      "tiles": [
        "はじめまして。",
        "[私|わたし]は",
        "〇〇です。",
        "[学生|がくせい]です。",
        "よろしくおねがいします。"
      ],
      "decoys": [
        "[先生|せんせい]です。",
        "あなたは"
      ],
      "correct": "はじめまして, [私|わたし]は and your name, [学生|がくせい]です, then よろしくおねがいします to close.",
      "reply": "はじめまして。[山田|やまだ]です。よろしくおねがいします。",
      "replyEn": "I'm Yamada. Nice to meet you."
    },
    cards: {
      "say": "watashi",
      "sayNote": "The everyday polite I",
      "meaning": "vocab-boku",
      "meaningNote": "A casual I for boys and men"
    }
  };

  const REPLIES = {
    minutes: 10,
    intro: "Confirm information, correct a mistake, and answer a small apology without making things awkward. Learn each one, hear it in its scene, rehearse its Anki cards, then check yourself and send the lesson to Anki.",
    lead: [
      {
        "type": "scene",
        "title": "Start with a real moment",
        "time": "10:00",
        "place": "Event reception · checking the class list",
        "figure": "office-staff-guiding",
        "items": [
          {
            "label": "Staff",
            "ja": "マイさん。",
            "romaji": "Mai-san.",
            "en": "Mai?"
          },
          {
            "label": "マイ · Mai",
            "ja": "{はい}。",
            "romaji": "Hai.",
            "en": "Yes?",
            "mine": true
          },
          {
            "label": "Staff",
            "ja": "[学生|がくせい]ですか。",
            "romaji": "Gakusei desu ka.",
            "en": "Are you a student?"
          },
          {
            "label": "マイ · Mai",
            "ja": "はい、{そう}です。",
            "romaji": "Hai, sō desu.",
            "en": "Yes, that's right.",
            "mine": true
          },
          {
            "label": "Staff",
            "ja": "[山田|やまだ][先生|せんせい]のクラスですか。",
            "romaji": "Yamada-sensei no kurasu desu ka.",
            "en": "Are you in Ms Yamada's class?"
          },
          {
            "label": "マイ · Mai",
            "ja": "{いいえ}、[田中|たなか][先生|せんせい]のクラスです。",
            "romaji": "Iie, Tanaka-sensei no kurasu desu.",
            "en": "No, Ms Tanaka's.",
            "mine": true
          },
          {
            "label": "Staff",
            "ja": "あ、{しつれいしました}。",
            "romaji": "A, shitsurei shimashita.",
            "en": "Oh, sorry about that."
          },
          {
            "label": "マイ · Mai",
            "ja": "{いえ}いえ。",
            "romaji": "Ie ie.",
            "en": "No problem.",
            "mine": true
          }
        ]
      },
      {
        "type": "text",
        "text": "At a school event, the receptionist checks Mai's name and student status, then looks at the wrong class list. Mai corrects the class and accepts the apology. Each answer does a different job."
      },
      {
        "type": "tip",
        "title": "Two jobs for はい",
        "text": "Mai's first はい answers her name being called: ‘Yes?’ Her next answer, はい、そうです, confirms that she's a student. クラス means class; [田中|たなか][先生|せんせい]のクラス is Ms Tanaka's class."
      },
      {
        "type": "list",
        "title": "By the end of this lesson you can",
        "items": [
          "Answer when you're called, and confirm with はい、そうです.",
          "Correct a mistake with いいえ and the right information.",
          "Receive a small apology with いえいえ, and make one with ごめんなさい or しつれいしました.",
          "Go into and leave an office with しつれいします, and say a quick thanks with どうも."
        ]
      }
    ],
    sections: [
      {
        "title": "はい – Yes",
        "blocks": [
          {
            "type": "rule",
            "text": "Yes."
          },
          {
            "type": "phrase",
            "id": "n5-hai",
            "romaji": "hai",
            "tags": [
              "Yes"
            ],
            "sounds": [
              [
                "は",
                "ha"
              ],
              [
                "い",
                "i"
              ]
            ],
            "explain": "When someone calls your name, はい means \"Yes?\" or \"Here\". While you listen, it shows you're following, so hearing はい isn't always proof that someone agrees.",
            "literal": "Yes. Also \"Yes?\" when you're called, and \"I'm following\" while you listen.",
            "who": "Anyone. It's the yes you'll use most.",
            "when": "Answering a question, your name, or someone talking to you.",
            "register": 1,
            "picture": "raising-hand"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Staff, calling Mai",
                "ja": "マイさん。",
                "en": "Mai?"
              },
              {
                "label": "マイ · Mai",
                "ja": "{はい}。",
                "en": "Yes?"
              },
              {
                "label": "Staff, checking the student fee",
                "ja": "[学生|がくせい]ですか。",
                "en": "Are you a student?"
              },
              {
                "label": "マイ · Mai",
                "ja": "{はい}、そうです。",
                "en": "Yes, I am."
              }
            ]
          },
          {
            "type": "check",
            "prompt": "At the doctor's, the receptionist checks your name. Say yes, it's you.",
            "sentence": "Receptionist: マイさんですか。\nYou: ＿＿、マイです。",
            "choices": [
              {
                "text": "はい"
              },
              {
                "text": "いいえ",
                "feedback": "いいえ is no. You are Mai, so it's はい."
              },
              {
                "text": "どうも",
                "feedback": "どうも is a quick thanks. She asked a question: answer はい."
              }
            ],
            "answer": 0,
            "correct": "はい, \"Yes\", is the one for this moment."
          }
        ]
      },
      {
        "title": "そう – So, that's right",
        "blocks": [
          {
            "type": "rule",
            "text": "そうです agrees: \"that's right\"."
          },
          {
            "type": "phrase",
            "id": "n5-sou",
            "romaji": "sō",
            "tags": [
              "Agreeing"
            ],
            "sounds": [
              [
                "そ",
                "so"
              ],
              [
                "う",
                "(o)",
                true
              ]
            ],
            "explain": "はい、そうです is \"Yes, that's right.\" そうですか is often \"I see\" when you hear something new, or \"Is that so?\" with a rising voice. です doesn't go straight onto はい or ええ: say はい、そうです, never はいです.",
            "soundNote": "そう is a long so: sō.",
            "literal": "So, that way. そうです: that's so.",
            "who": "Anyone: そうです agrees, そうですか means I see.",
            "when": "Agreeing with what was just said.",
            "registerText": "Conversational on its own; そうです is the polite reply."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Staff",
                "ja": "[学生|がくせい]ですか。",
                "en": "Are you a student?"
              },
              {
                "label": "マイ · Mai",
                "ja": "はい、{そう}です。",
                "en": "Yes, that's right."
              }
            ]
          },
          {
            "type": "check",
            "prompt": "The barista reads your name off the cup. Say yes, that's right.",
            "sentence": "Barista: マイさんですか。\nYou: はい、＿＿です。",
            "choices": [
              {
                "text": "そう"
              },
              {
                "text": "[違う|ちがう]",
                "feedback": "[違|ちが]う says it's wrong. It is your coffee: そうです."
              },
              {
                "text": "ええ",
                "feedback": "ええ is itself a yes, and doesn't go before です. \"That's right\" is そうです."
              }
            ],
            "answer": 0,
            "correct": "そう, \"So, that's right\", is the one for this moment."
          }
        ]
      },
      {
        "title": "いいえ – No",
        "blocks": [
          {
            "type": "rule",
            "text": "A clear polite no."
          },
          {
            "type": "phrase",
            "id": "n5-iie",
            "romaji": "iie",
            "tags": [
              "No"
            ],
            "sounds": [
              [
                "い",
                "i"
              ],
              [
                "い",
                "(i)",
                true
              ],
              [
                "え",
                "e"
              ]
            ],
            "explain": "Follow it with the right information: いいえ、[学生|がくせい]です is enough to put the mistake right.",
            "soundNote": "いい is one long i: iie, three beats.",
            "literal": "No.",
            "who": "Anyone, politely.",
            "when": "A clear no, usually with the right answer after it.",
            "register": 1,
            "picture": "head-shake-woman"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Staff",
                "ja": "[山田|やまだ][先生|せんせい]のクラスですか。",
                "en": "Are you in Ms Yamada's class?"
              },
              {
                "label": "マイ · Mai",
                "ja": "{いいえ}、[田中|たなか][先生|せんせい]のクラスです。",
                "en": "No, Ms Tanaka's."
              }
            ]
          },
          {
            "type": "cards",
            "title": "Answering a question",
            "items": [
              {
                "eyebrow": "Yes",
                "main": "はい",
                "sub": "はい、マイです",
                "tone": "info"
              },
              {
                "eyebrow": "That's right",
                "main": "そうです",
                "sub": "はい、そうです",
                "tone": "particle"
              },
              {
                "eyebrow": "No",
                "main": "いいえ",
                "sub": "いいえ、[学生|がくせい]です",
                "tone": "topic"
              }
            ]
          },
          {
            "type": "tip",
            "title": "Correct with useful information",
            "text": "A bare いいえ can sound abrupt, so add what's right: いいえ、[学生|がくせい]です. To say what you're not, use noun + じゃありません: [先生|せんせい]じゃありません。[学生|がくせい]です, \"I'm not a teacher. I'm a student.\" These are answers to questions like \"Are you a teacher?\"; answering \"Aren't you…?\" works differently and comes later."
          },
          {
            "type": "check",
            "prompt": "A new pupil thinks you're the teacher. Say no, you're a student.",
            "sentence": "Pupil: [先生|せんせい]ですか。\nYou: ＿＿、[学生|がくせい]です。",
            "choices": [
              {
                "text": "いいえ"
              },
              {
                "text": "はい",
                "feedback": "はい is yes. You aren't the teacher, so it's いいえ."
              },
              {
                "text": "そう",
                "feedback": "そう agrees, \"that's right\". You're saying no: いいえ."
              }
            ],
            "answer": 0,
            "correct": "いいえ, \"No\", is the one for this moment."
          }
        ]
      },
      {
        "title": "[違|ちが]う – To be different, wrong",
        "blocks": [
          {
            "type": "rule",
            "text": "Says something is wrong: [違|ちが]う between friends, [違|ちが]います politely."
          },
          {
            "type": "phrase",
            "id": "n5-chigau",
            "romaji": "chigau",
            "tags": [
              "Verb",
              "Wrong"
            ],
            "sounds": [
              [
                "ち",
                "chi"
              ],
              [
                "が",
                "ga"
              ],
              [
                "う",
                "u"
              ]
            ],
            "explain": "Often doubled between friends: [違|ちが]う、[違|ちが]う. The polite form is [違|ちが]います; there is no [違|ちが]うです.",
            "literal": "To be different: so, that's wrong.",
            "who": "[違|ちが]う to friends; [違|ちが]います politely.",
            "when": "Recognise it when someone corrects you.",
            "register": 0,
            "registerNote": "[違|ちが]います is the polite form; never [違|ちが]うです.",
            "picture": "head-shake-man"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ケン, seeing Yuki lend Mai a pen",
                "ja": "[僕|ぼく]のペン？",
                "en": "Is that my pen?"
              },
              {
                "label": "ユキ · Yuki, to Ken",
                "ja": "{[違|ちが]う}、[違|ちが]う。[私|わたし]のペン。",
                "en": "No, no. It's mine."
              },
              {
                "label": "A visitor, checking a name at reception",
                "ja": "[山田|やまだ]さんですか。",
                "en": "Are you Ms Yamada?"
              },
              {
                "label": "[佐藤|さとう] · Sato, at the desk",
                "ja": "いいえ、{[違|ちが]います}。[佐藤|さとう]です。",
                "en": "No, I'm not. I'm Sato."
              }
            ]
          },
          {
            "type": "check",
            "listen": "[違|ちが]う、[違|ちが]う。",
            "prompt": "At the station, you think you see Yuki and ask Ken: ユキさん？ He looks, and shakes his head: {[違|ちが]う、[違|ちが]う}. What does he mean?",
            "choices": [
              {
                "text": "Yes, that's her",
                "feedback": "Yes would be うん or そう. [違|ちが]う says it's wrong: that isn't Yuki."
              },
              {
                "text": "That's not her"
              },
              {
                "text": "Sorry",
                "feedback": "Sorry would be ごめん. [違|ちが]う means it's not right: not Yuki."
              }
            ],
            "answer": 1,
            "correct": "[違|ちが]う says it's wrong: that isn't Yuki.",
            "picture": "station"
          }
        ]
      },
      {
        "title": "しつれいします – Excuse me (coming in, leaving)",
        "blocks": [
          {
            "type": "rule",
            "text": "Said as you go into a room like an office or staff room, and as you leave it."
          },
          {
            "type": "phrase",
            "id": "vocab-shitsurei-shimasu",
            "romaji": "shitsurei shimasu",
            "tags": [
              "Doors"
            ],
            "sounds": [
              [
                "し",
                "shi"
              ],
              [
                "つ",
                "tsu"
              ],
              [
                "れ",
                "re"
              ],
              [
                "い",
                "(e)",
                true
              ],
              [
                "し",
                "shi"
              ],
              [
                "ま",
                "ma"
              ],
              [
                "す",
                "su"
              ]
            ],
            "explain": "Mai knocks at her teacher's office and waits to be invited in. She says it again as she leaves: it politely takes your leave too, not only at a door.",
            "soundNote": "The i in the first し may be very light. れい is usually a long e, and the final u in ます is often devoiced. Keep the rhythm: し・つ・れ・い・し・ま・す.",
            "literal": "\"I'm (about to be) rude\": excuse me for coming in.",
            "who": "Teachers, offices, anywhere you go into someone else's room.",
            "when": "Going in, taking your leave, or interrupting.",
            "register": 1,
            "picture": "knocking-man"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "[先生|せんせい] · Teacher",
                "ja": "はい、どうぞ。",
                "en": "Yes, come in."
              },
              {
                "label": "マイ · Mai",
                "ja": "{しつれいします}。",
                "en": "Excuse me. (as she goes in)"
              }
            ]
          }
        ]
      },
      {
        "title": "しつれいしました – Sorry about that",
        "blocks": [
          {
            "type": "rule",
            "text": "The past form: an apology for something you've just done, like knocking something over or a wrong door."
          },
          {
            "type": "phrase",
            "id": "vocab-shitsurei-shimashita",
            "romaji": "shitsurei shimashita",
            "tags": [
              "Apology"
            ],
            "sounds": [
              [
                "し",
                "shi"
              ],
              [
                "つ",
                "tsu"
              ],
              [
                "れ",
                "re"
              ],
              [
                "い",
                "(e)",
                true
              ],
              [
                "し",
                "shi"
              ],
              [
                "ま",
                "ma"
              ],
              [
                "し",
                "shi"
              ],
              [
                "た",
                "ta"
              ]
            ],
            "literal": "\"I was rude\": the past of しつれいします.",
            "who": "Anyone, after a small discourtesy or mistake.",
            "when": "Right after a slip: a wrong door, the wrong meeting, the wrong box.",
            "register": 1,
            "explain": "The past form acknowledges what has happened, as when you open the door on the wrong meeting. It's also heard when taking leave after a visit, so the two forms aren't a strict before-and-after switch."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "You, opening the door on the wrong meeting",
                "ja": "あっ、{しつれいしました}。",
                "en": "Oh, I'm sorry about that."
              }
            ]
          },
          {
            "type": "cards",
            "title": "Two forms of one phrase",
            "items": [
              {
                "eyebrow": "Going in, taking leave",
                "main": "しつれいします",
                "sub": "Excuse me",
                "tone": "info"
              },
              {
                "eyebrow": "Something has happened",
                "main": "しつれいしました",
                "sub": "Sorry about that",
                "tone": "particle"
              }
            ]
          },
          {
            "type": "tip",
            "title": "At a teacher's door",
            "text": "Knock, wait for はい、どうぞ, then say しつれいします with a small bow as you go in. As you leave, turn at the door and say it once more; you'll also hear しつれいしました at that moment."
          },
          {
            "type": "check",
            "prompt": "You've just opened the wrong door by mistake. Apologise for what you've just done.",
            "sentence": "You: あっ、＿＿。",
            "choices": [
              {
                "text": "しつれいしました"
              },
              {
                "text": "しつれいします",
                "feedback": "しつれいします doesn't specifically apologise for what you've just done. For that, it's the past: しつれいしました."
              },
              {
                "text": "どうも",
                "feedback": "どうも thanks someone. You're apologising: しつれいしました."
              }
            ],
            "answer": 0,
            "correct": "しつれいしました, \"Sorry about that\", is the one for this moment."
          }
        ]
      },
      {
        "title": "いえ – No, not at all",
        "blocks": [
          {
            "type": "rule",
            "text": "A soft no."
          },
          {
            "type": "phrase",
            "id": "vocab-ie-no",
            "romaji": "ie",
            "tags": [
              "No",
              "Soft"
            ],
            "sounds": [
              [
                "い",
                "i"
              ],
              [
                "え",
                "e"
              ]
            ],
            "explain": "いえいえ gently plays down a small mistake or a thank-you: \"no problem\". It isn't a dismissal of the person. A slightly fuller reply is いえ、[大丈夫|だいじょうぶ]です, \"No, it's fine.\"",
            "literal": "No: a soft, short いいえ.",
            "who": "Anyone; いえいえ plays down an apology or thanks.",
            "when": "Recognise it: \"no problem, not at all\".",
            "register": 1
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Staff",
                "ja": "あっ、しつれいしました。",
                "en": "Oh, I'm sorry about that."
              },
              {
                "label": "マイ · Mai",
                "ja": "{いえ}いえ。",
                "en": "No problem."
              }
            ]
          },
          {
            "type": "tip",
            "title": "Conversation helper",
            "text": "[大丈夫|だいじょうぶ]です means \"it's okay\". いえ、[大丈夫|だいじょうぶ]です is a slightly fuller way to receive an apology."
          },
          {
            "type": "check",
            "listen": "いえいえ。",
            "prompt": "You thank a stranger for picking up your bag. They wave a hand: {いえいえ}. What do they mean?",
            "choices": [
              {
                "text": "Not at all"
              },
              {
                "text": "No, go away",
                "feedback": "いえいえ is gentle, with a wave: it waves off your thanks, not you."
              },
              {
                "text": "Excuse me",
                "feedback": "Excuse me would be すみません. いえいえ answers your thanks: not at all."
              }
            ],
            "answer": 0,
            "correct": "いえいえ waves off your thanks."
          }
        ]
      },
      {
        "title": "お～ – Polite o- (before a word)",
        "blocks": [
          {
            "type": "rule",
            "text": "In お[名前|なまえ] and お[国|くに], お adds respect when asking about the other person."
          },
          {
            "type": "phrase",
            "id": "n5-o",
            "romaji": "o-",
            "tags": [
              "Prefix"
            ],
            "sounds": [
              [
                "お",
                "o"
              ]
            ],
            "explain": "お isn't a separate word meaning \"your\". Some words take it whoever's they are, like お[茶|ちゃ], tea: learn them as words rather than adding お to every noun.",
            "literal": "o- before a word: in お[名前|なまえ] and お[国|くに] it adds respect when asking about the other person.",
            "who": "Asking about someone else: お[名前|なまえ]は？ In some everyday words, such as お[茶|ちゃ], learn お as part of the word.",
            "when": "Recognise it on words you know: お[国|くに], お[元気|げんき]で.",
            "registerText": "Adds respect."
          },
          {
            "type": "check",
            "listen": "お[名前|なまえ]は？",
            "prompt": "At the hotel desk you're asked {お}[名前|なまえ]は？ What does the お add?",
            "choices": [
              {
                "text": "A question: which name?",
                "feedback": "Which name? would need a question word. The お adds politeness: your name, asked politely."
              },
              {
                "text": "Politeness: your name, politely"
              },
              {
                "text": "The past: what was your name?",
                "feedback": "The past would show in a verb. お before a word adds politeness."
              }
            ],
            "answer": 1,
            "correct": "お makes [名前|なまえ] polite: it's your name they're asking."
          }
        ]
      },
      {
        "title": "どうも – Thanks",
        "blocks": [
          {
            "type": "rule",
            "text": "A brief thanks for a small everyday favour, as something is handed to you."
          },
          {
            "type": "phrase",
            "id": "n5-doumo",
            "romaji": "dōmo",
            "tags": [
              "Thanks"
            ],
            "sounds": [
              [
                "ど",
                "do"
              ],
              [
                "う",
                "(o)",
                true
              ],
              [
                "も",
                "mo"
              ]
            ],
            "explain": "On its own it's a brief thanks for a small favour. It has other uses too, so read it in context. どうもありがとうございます is a fuller \"thank you very much\".",
            "soundNote": "どう is a long do: dōmo.",
            "literal": "\"Very\": the short form of どうもありがとうございます, thank you very much.",
            "who": "A brief thanks for a small favour, like a classmate handing you a spare pen. ありがとうございます is fuller and always fine.",
            "when": "A quick thanks as something is handed to you.",
            "registerText": "Brief and informal on its own; どうもありがとうございます is the full polite form.",
            "picture": "change-at-till"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ユキ · Yuki, handing you a spare pen",
                "ja": "はい、どうぞ。",
                "en": "Here you are."
              },
              {
                "label": "You",
                "ja": "{どうも}。",
                "en": "Thanks."
              }
            ]
          }
        ]
      },
      {
        "title": "ごめんなさい – I'm sorry",
        "blocks": [
          {
            "type": "rule",
            "text": "A personal apology for something you did, often to someone you know."
          },
          {
            "type": "phrase",
            "id": "vocab-gomennasai",
            "romaji": "gomen nasai",
            "tags": [
              "Apology"
            ],
            "sounds": [
              [
                "ご",
                "go"
              ],
              [
                "め",
                "me"
              ],
              [
                "ん",
                "n"
              ],
              [
                "な",
                "na"
              ],
              [
                "さ",
                "sa"
              ],
              [
                "い",
                "i"
              ]
            ],
            "explain": "Often fits a personal apology to someone you know. For a small inconvenience with a stranger, すみません is a useful default. It isn't a fixed scale: what happened, and how you say it, matter too.",
            "soundNote": "ん is a beat of its own: go-me-n-na-sa-i.",
            "literal": "\"Please forgive me.\"",
            "who": "Often someone you know. With strangers, すみません is a useful default.",
            "when": "A personal apology for something you did.",
            "register": 1,
            "picture": "apology-bow"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "You, knocking Yuki's notebook onto the floor",
                "ja": "あっ、{ごめんなさい}。",
                "en": "Oh, I'm sorry."
              },
              {
                "label": "ユキ · Yuki",
                "ja": "[大丈夫|だいじょうぶ]です。",
                "en": "It's okay."
              }
            ]
          },
          {
            "type": "cards",
            "title": "Three ways to say sorry",
            "items": [
              {
                "eyebrow": "Personal, someone you know",
                "main": "ごめんなさい",
                "sub": "I'm sorry",
                "tone": "info"
              },
              {
                "eyebrow": "A stranger, a small trouble",
                "main": "すみません",
                "sub": "Lesson 2",
                "tone": "particle"
              },
              {
                "eyebrow": "A discourtesy, a mistake",
                "main": "しつれいしました",
                "sub": "Sorry about that",
                "tone": "topic"
              }
            ]
          }
        ]
      },
      {
        "title": "ええ – Yes",
        "blocks": [
          {
            "type": "rule",
            "text": "A softer, conversational yes."
          },
          {
            "type": "phrase",
            "id": "n5-ee",
            "romaji": "ē",
            "tags": [
              "Yes",
              "Soft"
            ],
            "sounds": [
              [
                "え",
                "e"
              ],
              [
                "え",
                "(e)",
                true
              ]
            ],
            "explain": "A conversational yes that can still be polite: ええ、そうです, \"Yes, that's right.\" はい is the yes you'll use most.",
            "soundNote": "One long e: ē.",
            "literal": "Yes, conversationally.",
            "who": "Anyone in a relaxed chat.",
            "when": "Recognise it. はい is the yes to use.",
            "register": 1,
            "picture": "nodding-man"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "マイ · Mai",
                "ja": "ペン、おねがいします。",
                "en": "Could I have a pen, please?"
              },
              {
                "label": "ユキ · Yuki",
                "ja": "{ええ}、どうぞ。",
                "en": "Sure. Here you are."
              }
            ]
          },
          {
            "type": "spot",
            "title": "Spot the mistake",
            "items": [
              {
                "wrong": "ええです。",
                "meaning": "Agreeing: yes, that's right",
                "fix": "そうです。",
                "why": "ええ is a yes on its own and doesn't take です. \"That's right\" is そうです."
              }
            ]
          },
          {
            "type": "check",
            "listen": "ええ。",
            "prompt": "You ask Yuki for a pen. She replies {ええ} and hands you one. What does ええ mean?",
            "choices": [
              {
                "text": "Hmm, maybe",
                "feedback": "A thinking hmm is うーん. ええ is a clear, soft yes."
              },
              {
                "text": "No",
                "feedback": "No is いいえ, or ううん with friends. ええ is a yes."
              },
              {
                "text": "Yes"
              }
            ],
            "answer": 2,
            "correct": "ええ is a softer, conversational yes."
          }
        ]
      },
      {
        "title": "Your turn: checking in",
        "blocks": [
          {
            "type": "rule",
            "text": "At the event desk, answer your name, confirm you're a student, and correct the teacher's name when the receptionist looks at the wrong class list."
          },
          {
            "type": "text",
            "text": "Choose each of your lines, then say them out loud."
          },
          {
            "type": "roleplay",
            "title": "Now you're Mai",
            "time": "10:00",
            "place": "Event reception",
            "figure": "office-staff-guiding",
            "items": [
              {
                "label": "Staff",
                "ja": "マイさん。",
                "en": "Mai?"
              },
              {
                "label": "You",
                "mine": true,
                "en": "Yes?",
                "choices": [
                  {
                    "ja": "{はい}。"
                  },
                  {
                    "ja": "{いいえ}。",
                    "feedback": "You are Mai. She's calling you: answer with はい."
                  },
                  {
                    "ja": "{どうも}。",
                    "feedback": "どうも thanks someone, and nobody has helped you yet. Answer the call: はい."
                  }
                ]
              },
              {
                "label": "Staff",
                "ja": "[学生|がくせい]ですか。",
                "en": "Are you a student?"
              },
              {
                "label": "You",
                "mine": true,
                "en": "Yes, that's right.",
                "choices": [
                  {
                    "ja": "はい、{そう}です。"
                  },
                  {
                    "ja": "はいです。",
                    "feedback": "です doesn't go straight onto はい. Confirm with はい、そうです."
                  },
                  {
                    "ja": "{[違|ちが]います}。",
                    "feedback": "That would say the student information is wrong. You are a student: はい、そうです."
                  }
                ]
              },
              {
                "label": "Staff",
                "ja": "[山田|やまだ][先生|せんせい]のクラスですか。",
                "en": "Are you in Ms Yamada's class?"
              },
              {
                "label": "You",
                "mine": true,
                "en": "No, Ms Tanaka's class.",
                "choices": [
                  {
                    "ja": "{いいえ}、[田中|たなか][先生|せんせい]のクラスです。"
                  },
                  {
                    "ja": "はい、{そう}です。",
                    "feedback": "That would confirm Ms Yamada's class. You're in Ms Tanaka's: say いいえ and give the right teacher."
                  },
                  {
                    "ja": "いいえ、[山田|やまだ][先生|せんせい]のクラスじゃありません。[田中|たなか][先生|せんせい]のクラスです。",
                    "en": "No, I'm not in Ms Yamada's class. I'm in Ms Tanaka's.",
                    "alsoRight": true,
                    "note": "The longer correction works too. The shorter answer is enough here."
                  }
                ]
              },
              {
                "label": "Staff",
                "ja": "あっ、{しつれいしました}。",
                "en": "Oh, I'm sorry about that."
              },
              {
                "label": "You",
                "mine": true,
                "en": "No problem.",
                "choices": [
                  {
                    "ja": "{いえ}いえ。"
                  },
                  {
                    "ja": "どういたしまして。",
                    "feedback": "どういたしまして answers thanks, and she's apologising. Play it down: いえいえ."
                  },
                  {
                    "ja": "{ごめんなさい}。",
                    "feedback": "You've done nothing wrong. いえいえ says it's no problem."
                  }
                ]
              }
            ],
            "done": "That's the mistake cleared up, with no awkwardness. Say your lines out loud now."
          },
          {
            "type": "tip",
            "title": "Why it works",
            "text": "はい answers your name, はい、そうです confirms the student information, いいえ introduces the correction, and いえいえ accepts the apology."
          },
          {
            "type": "text",
            "text": "In the lesson check you'll build it again from pieces."
          }
        ]
      },
      {
        "title": "Rehearse your Anki cards",
        "blocks": [
          {
            "type": "rule",
            "text": "These are the cards Anki will give you. Try each one here first."
          },
          {
            "type": "recap",
            "title": "This lesson's phrases"
          },
          {
            "type": "text",
            "text": "A meaning card shows the Japanese: say what it means. A say-it card shows a situation: say the Japanese out loud before you look. Press Again if you hesitated, Good if it came straight away."
          },
          {
            "type": "rehearse"
          }
        ]
      }
    ],
    ankiGuide: ANKI_GUIDE,
    scenes: [
      {
        "key": "questions",
        "time": "10:00",
        "title": "Checking in",
        "summary": "The receptionist checks Mai’s student status, then asks about the wrong class",
        "lines": [
          {
            "who": "Staff",
            "ja": "マイさん。",
            "en": "Mai?"
          },
          {
            "who": "You",
            "ja": "{はい}。",
            "en": "Yes?"
          },
          {
            "who": "Staff",
            "ja": "[学生|がくせい]ですか。",
            "en": "Are you a student?"
          },
          {
            "who": "You",
            "ja": "はい、{そう}です。",
            "en": "Yes, that's right."
          },
          {
            "who": "Staff",
            "ja": "[山田|やまだ][先生|せんせい]のクラスですか。",
            "en": "Are you in Ms Yamada's class?"
          },
          {
            "who": "You",
            "ja": "{いいえ}、[田中|たなか][先生|せんせい]のクラスです。",
            "en": "No, Ms Tanaka's."
          },
          {
            "who": "Staff",
            "ja": "あ、{しつれいしました}。",
            "en": "Oh, sorry about that."
          },
          {
            "who": "You",
            "ja": "{いえ}いえ。",
            "en": "No problem."
          }
        ],
        "phrases": [
          {
            "id": "n5-hai",
            "romaji": "hai",
            "role": "say",
            "meaning": "Yes",
            "note": "Yes. It also answers when you're called, \"Yes?\", and shows you're following."
          },
          {
            "id": "n5-sou",
            "romaji": "sō",
            "role": "say",
            "meaning": "So, that's right",
            "note": "はい、そうです confirms: \"that's right\". そうですか is \"I see\" or \"Is that so?\""
          },
          {
            "id": "n5-iie",
            "romaji": "iie",
            "role": "say",
            "meaning": "No",
            "note": "A clear polite no. Follow it with what's right: いいえ、[学生|がくせい]です."
          }
        ]
      },
      {
        "key": "staffroom",
        "time": "12:30",
        "title": "At an office door",
        "summary": "Mai visits her teacher; on another visit, she opens the wrong door",
        "lines": [
          {
            "narration": "Mai knocks at her teacher's office and waits."
          },
          {
            "who": "[先生|せんせい]",
            "ja": "はい、どうぞ。",
            "en": "Yes, come in."
          },
          {
            "who": "You",
            "ja": "{しつれいします}。",
            "en": "Excuse me."
          },
          {
            "who": "[先生|せんせい]",
            "ja": "{お}[茶|ちゃ]、どうぞ。",
            "en": "Have some tea."
          },
          {
            "who": "You",
            "ja": "ありがとうございます。",
            "en": "Thank you."
          },
          {
            "narration": "As Mai leaves, she says しつれいします again. On a different day, she mistakes a meeting room for the office and opens its door."
          },
          {
            "who": "You",
            "ja": "あっ、{しつれいしました}。",
            "en": "Oh, I'm sorry about that."
          },
          {
            "who": "Someone in the meeting",
            "ja": "{いえ}いえ。",
            "en": "No problem."
          }
        ],
        "phrases": [
          {
            "id": "vocab-shitsurei-shimasu",
            "romaji": "shitsurei shimasu",
            "role": "say",
            "meaning": "Excuse me (coming in, leaving)",
            "note": "Said as you go into an office, and as you take your leave. Literally \"I'm being rude\"."
          },
          {
            "id": "vocab-shitsurei-shimashita",
            "romaji": "shitsurei shimashita",
            "role": "say",
            "meaning": "Sorry about that",
            "note": "The past form: acknowledges a discourtesy or mistake that has happened, like opening the wrong door."
          },
          {
            "id": "vocab-ie-no",
            "romaji": "ie",
            "role": "recognise",
            "meaning": "No, not at all",
            "note": "A soft no. いえいえ plays down an apology or thanks: \"no problem\"."
          },
          {
            "id": "n5-o",
            "romaji": "o-",
            "role": "recognise",
            "meaning": "Polite o- (before a word)",
            "note": "In お[名前|なまえ], お adds respect when asking about the other person. Learn everyday combinations such as お[茶|ちゃ] as whole words."
          }
        ]
      },
      {
        "key": "lunch",
        "time": "13:00",
        "title": "A notebook and a pen",
        "summary": "Mai apologises for a dropped notebook, then borrows a pen; Ken mistakes it for his",
        "lines": [
          {
            "narration": "Mai catches Yuki's notebook with her sleeve. She picks it up and hands it back."
          },
          {
            "who": "You",
            "ja": "あっ、{ごめんなさい}。",
            "en": "Oh, I'm sorry."
          },
          {
            "who": "ユキ",
            "ja": "[大丈夫|だいじょうぶ]です。",
            "en": "It's okay."
          },
          {
            "narration": "A little later, Mai needs to write something down."
          },
          {
            "who": "You",
            "ja": "ペン、おねがいします。",
            "en": "Could I have a pen, please?"
          },
          {
            "who": "ユキ",
            "ja": "{ええ}、どうぞ。",
            "en": "Sure. Here you are."
          },
          {
            "who": "You",
            "ja": "{どうも}。",
            "en": "Thanks."
          },
          {
            "narration": "Ken notices the pen. He and Yuki already know each other well, so she replies casually."
          },
          {
            "who": "ケン",
            "ja": "[僕|ぼく]のペン？",
            "en": "Is that my pen?"
          },
          {
            "who": "ユキ",
            "ja": "{[違|ちが]う}、[違|ちが]う。[私|わたし]のペン。",
            "en": "No, no. It's mine."
          }
        ],
        "phrases": [
          {
            "id": "vocab-gomennasai",
            "romaji": "gomen nasai",
            "role": "say",
            "meaning": "I'm sorry",
            "note": "A personal apology, often to someone you know. With a stranger, すみません is a useful default."
          },
          {
            "id": "n5-doumo",
            "romaji": "dōmo",
            "role": "say",
            "meaning": "Thanks",
            "note": "A brief thanks for a small favour, as something is handed to you. It has other uses, so read it in context."
          },
          {
            "id": "n5-chigau",
            "romaji": "chigau",
            "role": "recognise",
            "meaning": "To be different, wrong",
            "note": "Says something is wrong: [違|ちが]う between friends, [違|ちが]います politely (never [違|ちが]うです)."
          },
          {
            "id": "n5-ee",
            "romaji": "ē",
            "role": "recognise",
            "meaning": "Yes",
            "note": "A conversational yes, still polite: ええ、そうです. はい is the yes you'll use most."
          }
        ]
      }
    ],
    check: [
      {
        "id": "n5-hai",
        "type": "gap",
        "situation": "Your teacher calls the register and reaches your name.",
        "context": "The register · Your name",
        "lines": [
          {
            "who": "[先生|せんせい]",
            "ja": "マイさん。"
          },
          {
            "who": "You",
            "ja": "{_}。"
          }
        ],
        "en": "Mai? — Yes (here).",
        "choices": [
          "n5-hai",
          "n5-iie",
          "n5-doumo"
        ],
        "feedback": {
          "n5-iie": "いいえ is no. Answering your name in the register, it's はい: here.",
          "n5-doumo": "どうも is a quick thanks, but your name was called: answer はい."
        }
      },
      {
        "id": "n5-iie",
        "type": "gap",
        "situation": "In the library, someone asks if you're Ms Tanaka. You're not: you're Mai.",
        "context": "The library · Not Ms Tanaka",
        "lines": [
          {
            "who": "Someone",
            "ja": "[田中|たなか]さんですか。"
          },
          {
            "who": "You",
            "ja": "{_}、マイです。"
          }
        ],
        "en": "Are you Ms Tanaka? — No, I'm Mai.",
        "choices": [
          "n5-iie",
          "n5-hai",
          "n5-sou"
        ],
        "feedback": {
          "n5-hai": "はい would say yes, you're Ms Tanaka. You're Mai: いいえ.",
          "n5-sou": "そうです would agree that you're Ms Tanaka. You're saying no: いいえ."
        }
      },
      {
        "id": "n5-sou",
        "type": "gap",
        "situation": "A visitor at the school asks whether Ken is a student. He is. Confirm it.",
        "context": "The school entrance · A visitor asks about Ken",
        "lines": [
          {
            "who": "Someone",
            "ja": "ケンさんは[学生|がくせい]ですか。"
          },
          {
            "who": "You",
            "ja": "はい、{_}です。"
          }
        ],
        "en": "Is Ken a student? — Yes, that's right.",
        "choices": [
          "n5-sou",
          "n5-chigau",
          "n5-ee"
        ],
        "feedback": {
          "n5-chigau": "[違|ちが]う would reject the information, but Ken is a student. Agree with そうです.",
          "n5-ee": "ええ already means yes, so ええです doesn't work. To agree, it's そうです."
        }
      },
      {
        "id": "vocab-shitsurei-shimashita",
        "type": "gap",
        "situation": "On the phone, you realise you've rung the wrong number.",
        "context": "The phone · A wrong number",
        "lines": [
          {
            "who": "You",
            "ja": "あっ、{_}。"
          }
        ],
        "en": "Oh, sorry about that.",
        "choices": [
          "vocab-shitsurei-shimashita",
          "vocab-shitsurei-shimasu",
          "n5-doumo"
        ],
        "feedback": {
          "vocab-shitsurei-shimasu": "しつれいします is for going in or leaving. For the mistake you've just made, it's the past: しつれいしました.",
          "n5-doumo": "どうも is a thanks, and you've just made a mistake: しつれいしました."
        }
      },
      {
        "id": "vocab-shitsurei-shimasu",
        "type": "say",
        "situation": "You knock on your teacher's office door and go in. Say the polite phrase as you enter.",
        "context": "Your teacher's office · Going in"
      },
      {
        "id": "n5-doumo",
        "type": "say",
        "situation": "A classmate hands you a spare pen. Say the brief thanks from this lesson.",
        "context": "Before class · A spare pen"
      },
      {
        "id": "vocab-gomennasai",
        "type": "say",
        "situation": "You knock a friend's notebook onto the floor. Give a personal apology.",
        "context": "Your friend's notebook · On the floor"
      },
      {
        "id": "n5-chigau",
        "type": "meaning",
        "prompt": "You hold up an umbrella left on the bench and ask Ken: ケンさんの[傘|かさ]？ He shakes his head: {[違|ちが]う}。 What does he mean?",
        "choices": [
          "Yes, it's mine",
          "No, it's not mine",
          "Sorry"
        ],
        "answer": 1,
        "feedback": {
          "0": "Yes would be うん or はい. [違|ちが]う says you've got it wrong: it isn't his.",
          "2": "Sorry would be ごめん. [違|ちが]う says it's wrong: not his umbrella."
        },
        "correct": "[違|ちが]う: that's wrong, it isn't his."
      },
      {
        "id": "vocab-ie-no",
        "type": "meaning",
        "prompt": "You apologise for a small interruption. The person smiles: {いえいえ}。 What do they mean?",
        "heard": "いえいえ。",
        "choices": [
          "It's no problem",
          "No, go away",
          "Thank you"
        ],
        "answer": 0,
        "feedback": {
          "1": "いえいえ comes with a smile: it waves your apology away, not you.",
          "2": "Thank you would be どうも or ありがとうございます. いえいえ answers your apology: not at all."
        },
        "correct": "いえいえ waves off an apology: it's fine."
      },
      {
        "id": "n5-o",
        "type": "meaning",
        "prompt": "At reception you're asked {お}[名前|なまえ]は？ What does the お add?",
        "heard": "お[名前|なまえ]は？",
        "choices": [
          "Courtesy and respect",
          "A question",
          "The past"
        ],
        "answer": 0,
        "feedback": {
          "1": "A question ends in か. お before a word adds care and respect for the other person.",
          "2": "The past shows in a verb, like しました. お before a word adds respect."
        },
        "correct": "お adds courtesy: your name, asked respectfully."
      },
      {
        "id": "n5-ee",
        "type": "meaning",
        "prompt": "You ask if a pen is Yuki's. She replies {ええ}、そうです. Is she saying yes or no?",
        "heard": "ええ、そうです。",
        "choices": [
          "Yes, it is",
          "No, it isn’t",
          "She isn’t sure"
        ],
        "answer": 0,
        "feedback": {
          "1": "No would be いいえ. ええ is a softer yes.",
          "2": "ええ isn't unsure: it's a relaxed yes, and the answer follows."
        },
        "correct": "ええ is a softer, conversational yes."
      }
    ],
    use: {
      "title": "Use it: no, I'm a student",
      "prompt": "In the staff room, a visitor asks you: [先生|せんせい]ですか。 Say no, you're not a teacher, you're a student.",
      "translation": "No, I'm not a teacher. I'm a student.",
      "tiles": [
        "いいえ、",
        "[先生|せんせい]じゃありません。",
        "[学生|がくせい]です。"
      ],
      "decoys": [
        "はい、",
        "そうです。"
      ],
      "correct": "いいえ for no, [先生|せんせい]じゃありません for what you're not, then [学生|がくせい]です for what you are.",
      "reply": "あっ、しつれいしました。",
      "replyEn": "Oh, sorry about that."
    },
    cards: {
      "say": "n5-iie",
      "sayNote": "A polite no",
      "meaning": "vocab-ie-no",
      "meaningNote": "Waves off thanks: not at all"
    }
  };

  // ---- Unit 1 · Lesson 5 · Countries and where you are from -----------------------

  const COUNTRIES = {
    minutes: 8,
    intro: "Ask where someone is from, answer with a country and a hometown, and keep the conversation going. Learn each one, hear it in its scene, rehearse its Anki cards, then check yourself and send the lesson to Anki.",
    lead: [
      {
        "type": "scene",
        "title": "Start with a real moment",
        "time": "13:00",
        "place": "Lunch at the language exchange",
        "picture": "school-canteen",
        "items": [
          {
            "label": "ユキ · Yuki",
            "ja": "マイさん、ご{[出身|しゅっしん]}は？",
            "romaji": "Mai-san, go-shusshin wa?",
            "en": "Mai, where are you from?"
          },
          {
            "label": "マイ · Mai",
            "mine": true,
            "ja": "{イギリス}のロンドンです。ユキさんは？",
            "romaji": "Igirisu no Rondon desu. Yuki-san wa?",
            "en": "I'm from London, in the UK. How about you?"
          },
          {
            "label": "ユキ · Yuki",
            "ja": "[京都|きょうと][出身|しゅっしん]です。",
            "romaji": "Kyōto shusshin desu.",
            "en": "I'm from Kyoto."
          },
          {
            "label": "マイ · Mai",
            "mine": true,
            "ja": "あ、[京都|きょうと]ですか。",
            "romaji": "A, Kyōto desu ka.",
            "en": "Oh, Kyoto."
          }
        ]
      },
      {
        "type": "text",
        "text": "Mai and Yuki are chatting over lunch. Mai says where she is from and asks Yuki the same question. Yuki gives her hometown; she already knows Mai is asking about her, so she can keep the answer short."
      },
      {
        "type": "tip",
        "title": "Conversation helpers",
        "text": "ご[出身|しゅっしん]は？ is the phrase for \"Where are you from?\". イギリスのロンドン is London in the UK: の connects the country and city. ユキさんは？ asks the same question back. あ、[京都|きょうと]ですか is a short response to Yuki's answer."
      },
      {
        "type": "list",
        "title": "By the end of this lesson you can",
        "items": [
          "Ask where someone is from with ご[出身|しゅっしん]は？",
          "Give your country and hometown in one answer.",
          "Return the question with name + は？, and react to the answer.",
          "Recognise country, abroad and foreign national on forms and signs."
        ]
      }
    ],
    sections: [
      {
        "title": "お[国|くに] – (Your) country",
        "blocks": [
          {
            "type": "rule",
            "text": "A courteous way to ask someone's country: お[国|くに]は？ About your own country, say [国|くに] without the お."
          },
          {
            "type": "phrase",
            "id": "vocab-okuni",
            "romaji": "o-kuni",
            "tags": [
              "Country",
              "Polite"
            ],
            "sounds": [
              [
                "お",
                "o"
              ],
              [
                "く",
                "ku"
              ],
              [
                "に",
                "ni"
              ]
            ],
            "explain": "A phrase worth understanding, but ご[出身|しゅっしん]は？ is the broader question to use yourself: the answer can be a country, a region or a town.",
            "literal": "\"Your honourable country.\"",
            "who": "Someone else: お[国|くに]は？, where are you from?",
            "when": "Recognise it. Never about your own country.",
            "register": 2,
            "registerText": "Respectful: only for someone else's country."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Your landlady",
                "ja": "マイさん、{お[国|くに]}は？",
                "en": "Mai, which country are you from?"
              },
              {
                "label": "You",
                "ja": "イギリスです。",
                "en": "I'm from the UK."
              }
            ]
          },
          {
            "type": "check",
            "listen": "お[国|くに]は？",
            "prompt": "An older woman at the bus stop smiles and asks you {お[国|くに]}は？ What is she asking?",
            "choices": [
              {
                "text": "Where are you from?"
              },
              {
                "text": "What's your name?",
                "feedback": "That's お[名前|なまえ]は？. [国|くに] is a country: where are you from?"
              },
              {
                "text": "Are you a student?",
                "feedback": "That's [学生|がくせい]ですか。 お[国|くに]は？ asks which country you're from."
              }
            ],
            "answer": 0,
            "correct": "お[国|くに]は？ politely asks which country you're from."
          }
        ]
      },
      {
        "title": "イギリス – The UK, Britain",
        "blocks": [
          {
            "type": "rule",
            "text": "The everyday word for the UK, in katakana like most country names."
          },
          {
            "type": "phrase",
            "id": "vocab-igirisu",
            "romaji": "igirisu",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "イ",
                "i"
              ],
              [
                "ギ",
                "gi"
              ],
              [
                "リ",
                "ri"
              ],
              [
                "ス",
                "su"
              ]
            ],
            "soundNote": "Four even beats: i-gi-ri-su, the last す soft.",
            "literal": "The UK, from the old Portuguese Inglez.",
            "who": "Anyone.",
            "when": "Saying where you or someone is from.",
            "picture": "big-ben",
            "explain": "The usual everyday Japanese name for the whole UK. Don't take it to mean England alone."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "マイ · Mai, in the opening scene",
                "ja": "{イギリス}のロンドンです。",
                "en": "I'm from London, in the UK."
              }
            ]
          },
          {
            "type": "spot",
            "title": "Spot the mistake",
            "items": [
              {
                "wrong": "[私|わたし]のお[国|くに]はイギリスです。",
                "meaning": "Saying where you're from",
                "fix": "[私|わたし]の[国|くに]はイギリスです。",
                "why": "お[国|くに] is for asking about someone else's country. About your own, use [国|くに], or simply say イギリスです."
              }
            ]
          }
        ]
      },
      {
        "title": "[出身|しゅっしん] – Where someone is from",
        "blocks": [
          {
            "type": "rule",
            "text": "Your place of origin: a country, a city or a town."
          },
          {
            "type": "phrase",
            "id": "vocab-shusshin",
            "romaji": "shusshin",
            "tags": [
              "Origin"
            ],
            "sounds": [
              [
                "しゅ",
                "shu"
              ],
              [
                "っ",
                "(hold)",
                true
              ],
              [
                "し",
                "shi"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "explain": "Where someone comes from: a country, a region or a town. It doesn't by itself tell you their nationality, where they live now, or what languages they speak.",
            "soundNote": "Four beats: しゅ・っ・し・ん. Hold the sh sound for the small っ: shusshin. Don't add a vowel or stop the air completely.",
            "literal": "\"Coming out of\": your place of origin.",
            "who": "Anyone: ご[出身|しゅっしん]は？ asks courteously where someone is from.",
            "when": "Introducing yourself, or asking someone.",
            "registerText": "Neutral: fine in casual and polite sentences alike."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ユキ · Yuki",
                "ja": "マイさん、ご{[出身|しゅっしん]}は？",
                "en": "Mai, where are you from?"
              },
              {
                "label": "マイ · Mai",
                "ja": "イギリスのロンドンです。ユキさんは？",
                "en": "I'm from London, in the UK. How about you?"
              },
              {
                "label": "ユキ · Yuki",
                "ja": "[京都|きょうと]{[出身|しゅっしん]}です。",
                "en": "I'm from Kyoto."
              }
            ]
          },
          {
            "type": "cards",
            "title": "Three answers that all work",
            "items": [
              {
                "eyebrow": "Short",
                "main": "イギリスです",
                "sub": "The UK",
                "tone": "info"
              },
              {
                "eyebrow": "Place + 出身",
                "main": "イギリス[出身|しゅっしん]です",
                "sub": "I'm from the UK",
                "tone": "particle"
              },
              {
                "eyebrow": "出身 as the topic",
                "main": "[出身|しゅっしん]はイギリスです",
                "sub": "My origin is the UK",
                "tone": "topic"
              }
            ]
          },
          {
            "type": "tip",
            "title": "No need for 私の every time",
            "text": "The question has already said \"where are you from?\", so イギリスです is a complete answer. You don't need [私|わたし]の at the start of every reply."
          },
          {
            "type": "tip",
            "title": "Origin is not nationality",
            "text": "Someone from London might not be British. [出身|しゅっしん] says where a person comes from; learn what they actually say about themselves."
          },
          {
            "type": "check",
            "prompt": "On your first day, the teacher asks each student where they're from. Ask Ken the same.",
            "sentence": "You: ケンさんのご＿＿は？\nケン: アメリカです。",
            "choices": [
              {
                "text": "[出身|しゅっしん]"
              },
              {
                "text": "[名前|なまえ]",
                "feedback": "[名前|なまえ] asks his name. His answer is a country, so you asked his [出身|しゅっしん]."
              },
              {
                "text": "[外国|がいこく]",
                "feedback": "[外国|がいこく] means abroad. To ask where someone is from, it's [出身|しゅっしん]."
              }
            ],
            "answer": 0,
            "correct": "[出身|しゅっしん], \"Where someone is from\", is the one for this moment."
          }
        ]
      },
      {
        "title": "アメリカ – The US, America",
        "blocks": [
          {
            "type": "rule",
            "text": "The United States, in katakana."
          },
          {
            "type": "phrase",
            "id": "vocab-amerika",
            "romaji": "amerika",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "ア",
                "a"
              ],
              [
                "メ",
                "me"
              ],
              [
                "リ",
                "ri"
              ],
              [
                "カ",
                "ka"
              ]
            ],
            "literal": "America: the United States, in these conversations.",
            "who": "Anyone.",
            "when": "Saying where you or someone is from.",
            "picture": "statue-of-liberty"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ユキ · Yuki, turning to Ken",
                "ja": "ケンさんは？",
                "en": "How about you, Ken?"
              },
              {
                "label": "ケン · Ken",
                "ja": "{アメリカ}のボストンです。",
                "en": "I'm from Boston, in the US."
              }
            ]
          },
          {
            "type": "tip",
            "title": "Carry the question forward",
            "text": "Once everyone knows the topic, ケンさんは？ is enough to ask Ken where he is from. アメリカのボストン gives the country and city together."
          },
          {
            "type": "check",
            "prompt": "At a party, Tom tells you he's from New York. Say his country.",
            "sentence": "You: [出身|しゅっしん]は？\nトム: ＿＿です。ニューヨークです。",
            "choices": [
              {
                "text": "アメリカ"
              },
              {
                "text": "イギリス",
                "feedback": "イギリス is the UK, where London is. New York is in アメリカ."
              },
              {
                "text": "[日本|にほん]",
                "feedback": "[日本|にほん] is Japan. New York is in アメリカ."
              }
            ],
            "answer": 0,
            "correct": "アメリカ, \"The US, America\", is the one for this moment."
          }
        ]
      },
      {
        "title": "[日本|にほん] – Japan",
        "blocks": [
          {
            "type": "rule",
            "text": "Japan, commonly read にほん."
          },
          {
            "type": "phrase",
            "id": "nihon",
            "romaji": "nihon",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "に",
                "ni"
              ],
              [
                "ほ",
                "ho"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "explain": "Learn にほん for these models. にっぽん is also established Japanese, heard for example in sports cheers.",
            "literal": "\"Origin of the sun\": the land of the rising sun.",
            "who": "Anyone.",
            "when": "Saying where you or someone is from.",
            "picture": "japan-map"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A photo caption",
                "ja": "{[日本|にほん]}の[大学|だいがく]",
                "en": "A university in Japan"
              }
            ]
          }
        ]
      },
      {
        "title": "[外国人|がいこくじん] – Foreigner, foreign national",
        "blocks": [
          {
            "type": "rule",
            "text": "[外国|がいこく] + [人|ひと]: someone from another country."
          },
          {
            "type": "phrase",
            "id": "n5-gaikokujin",
            "romaji": "gaikokujin",
            "tags": [
              "Person",
              "Forms"
            ],
            "sounds": [
              [
                "が",
                "ga"
              ],
              [
                "い",
                "i"
              ],
              [
                "こ",
                "ko"
              ],
              [
                "く",
                "ku"
              ],
              [
                "じ",
                "ji"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "explain": "You may see this heading on a form for people from other countries.",
            "literal": "\"Outside-country person\": a foreign national.",
            "who": "Seen on signs and forms.",
            "when": "Recognise it: the passport queue, a registration form.",
            "registerText": "Neutral: fine in casual and polite sentences alike.",
            "picture": "foreign-tourists"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A form heading",
                "ja": "{[外国人|がいこくじん]}",
                "en": "Foreign nationals"
              }
            ]
          },
          {
            "type": "tip",
            "title": "[外国人|がいこくじん] on signs",
            "text": "[外国人|がいこくじん] means a foreign person or foreign national. Here it is a form heading; the next boxes ask for your name and country."
          },
          {
            "type": "check",
            "sentence": "{[外国人|がいこくじん]}",
            "prompt": "At the airport, one passport queue has the sign {[外国人|がいこくじん]}. Who queues there?",
            "choices": [
              {
                "text": "Japanese citizens",
                "feedback": "Japanese citizens would be [日本人|にほんじん]. [外国人|がいこくじん] is someone from another country."
              },
              {
                "text": "Teachers and students",
                "feedback": "Those are [先生|せんせい] and [学生|がくせい]. [外国人|がいこくじん] is a foreign national."
              },
              {
                "text": "Foreign nationals"
              }
            ],
            "answer": 2,
            "correct": "[外国人|がいこくじん] is someone from another country."
          }
        ]
      },
      {
        "title": "[国|くに] – Country",
        "blocks": [
          {
            "type": "rule",
            "text": "A country, as on a form."
          },
          {
            "type": "phrase",
            "id": "n5-kuni",
            "romaji": "kuni",
            "tags": [
              "Country",
              "Forms"
            ],
            "sounds": [
              [
                "く",
                "ku"
              ],
              [
                "に",
                "ni"
              ]
            ],
            "explain": "Asking someone else, add お: お[国|くに].",
            "literal": "Country.",
            "who": "On forms, and about your own country.",
            "when": "Recognise it. Asking someone else, it's お[国|くに].",
            "registerText": "Neutral: fine in casual and polite sentences alike.",
            "picture": "flags-of-the-world"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A language-exchange card",
                "ja": "[名前|なまえ]：マイ　{[国|くに]}：イギリス",
                "en": "Name: Mai · Country: the UK"
              }
            ]
          },
          {
            "type": "tip",
            "title": "Read the real field",
            "text": "Real forms ask different things: where you live, where you were born, or [国籍|こくせき], nationality. Where someone is from doesn't tell you what goes in a nationality box."
          },
          {
            "type": "check",
            "sentence": "{[国|くに]}",
            "prompt": "A hotel check-in card has a box marked {[国|くに]}. What goes in it?",
            "choices": [
              {
                "text": "Your name",
                "feedback": "Your name goes in the [名前|なまえ] box. [国|くに] is a country."
              },
              {
                "text": "Your country"
              },
              {
                "text": "Your teacher",
                "feedback": "A teacher is [先生|せんせい]. [国|くに] is the country you're from."
              }
            ],
            "answer": 1,
            "correct": "[国|くに] is a country: the one you're from."
          }
        ]
      },
      {
        "title": "[外国|がいこく] – Abroad, a foreign country",
        "blocks": [
          {
            "type": "rule",
            "text": "A foreign country: one other than your own."
          },
          {
            "type": "phrase",
            "id": "n5-gaikoku",
            "romaji": "gaikoku",
            "tags": [
              "Abroad"
            ],
            "sounds": [
              [
                "が",
                "ga"
              ],
              [
                "い",
                "i"
              ],
              [
                "こ",
                "ko"
              ],
              [
                "く",
                "ku"
              ]
            ],
            "explain": "Which countries count depends on the speaker and setting. On a Japanese notice, it normally means outside Japan. It isn't a word for \"far away\".",
            "literal": "\"Outside country\": a foreign country, one other than your own.",
            "who": "Anyone.",
            "when": "Recognise it: [外国|がいこく]の[大学|だいがく], a university abroad.",
            "registerText": "Neutral: fine in casual and polite sentences alike.",
            "picture": "world-map"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A photo caption",
                "ja": "{[外国|がいこく]}の[大学|だいがく]",
                "en": "A university abroad"
              }
            ]
          },
          {
            "type": "cards",
            "title": "Three words, one family",
            "items": [
              {
                "eyebrow": "Country",
                "main": "[国|くに]",
                "sub": "On a form",
                "tone": "info"
              },
              {
                "eyebrow": "Abroad",
                "main": "[外国|がいこく]",
                "sub": "Outside + country",
                "tone": "particle"
              },
              {
                "eyebrow": "A foreigner",
                "main": "[外国人|がいこくじん]",
                "sub": "Abroad + person",
                "tone": "topic"
              }
            ]
          },
          {
            "type": "check",
            "listen": "[外国|がいこく]の[大学|だいがく]です。",
            "prompt": "Ken says his university is {[外国|がいこく]}の[大学|だいがく]. Where is it?",
            "choices": [
              {
                "text": "Abroad"
              },
              {
                "text": "In Japan",
                "feedback": "A university in Japan would be [日本|にほん]の[大学|だいがく]. [外国|がいこく] is abroad."
              },
              {
                "text": "In this town",
                "feedback": "[外国|がいこく] isn't nearby: it's a foreign country."
              }
            ],
            "answer": 0,
            "correct": "[外国|がいこく] means abroad: the university is outside Japan."
          }
        ]
      },
      {
        "title": "Your turn: beyond the country name",
        "blocks": [
          {
            "type": "rule",
            "text": "Answer Yuki, ask her back, and respond to her hometown."
          },
          {
            "type": "text",
            "text": "Choose each of your lines, then say them out loud."
          },
          {
            "type": "roleplay",
            "title": "Now you're Mai",
            "time": "13:00",
            "place": "Lunch at the language exchange",
            "picture": "school-canteen",
            "items": [
              {
                "label": "ユキ · Yuki",
                "ja": "マイさん、ご{[出身|しゅっしん]}は？",
                "romaji": "Mai-san, go-shusshin wa?",
                "en": "Mai, where are you from?"
              },
              {
                "label": "You",
                "mine": true,
                "en": "I'm from London, in the UK. How about you?",
                "choices": [
                  {
                    "ja": "{イギリス}のロンドンです。ユキさんは？"
                  },
                  {
                    "ja": "{イギリス}のロンドン[出身|しゅっしん]です。ユキさんは？",
                    "en": "I'm from London, in the UK. How about you?",
                    "alsoRight": true,
                    "note": "Adding [出身|しゅっしん] makes the place of origin explicit. Both answers are natural."
                  },
                  {
                    "ja": "{お[国|くに]}はイギリスです。ユキさんは？",
                    "feedback": "お[国|くに] is for someone else's country. Give your own answer without お: イギリスのロンドンです。"
                  }
                ]
              },
              {
                "label": "ユキ · Yuki",
                "ja": "[京都|きょうと][出身|しゅっしん]です。",
                "romaji": "Kyōto shusshin desu.",
                "en": "I'm from Kyoto."
              },
              {
                "label": "You",
                "mine": true,
                "en": "Oh, Kyoto.",
                "choices": [
                  {
                    "ja": "あ、[京都|きょうと]ですか。"
                  },
                  {
                    "ja": "あ、ロンドンですか。",
                    "feedback": "London is your hometown. Yuki said [京都|きょうと], Kyoto."
                  },
                  {
                    "ja": "[京都|きょうと][出身|しゅっしん]です。",
                    "feedback": "That says you are from Kyoto. Respond to Yuki's answer with あ、[京都|きょうと]ですか。"
                  }
                ]
              }
            ],
            "done": "Now say the exchange out loud. Try the same question and answer with your own hometown."
          },
          {
            "type": "tip",
            "title": "Why it works",
            "text": "Country + の + city gives your answer. Name + は？ asks the question back. あ、[京都|きょうと]ですか responds to the place Yuki names."
          },
          {
            "type": "text",
            "text": "In the lesson check you'll build it again from pieces."
          }
        ]
      },
      {
        "title": "Rehearse your Anki cards",
        "blocks": [
          {
            "type": "rule",
            "text": "These are the cards Anki will give you. Try each one here first."
          },
          {
            "type": "recap",
            "title": "This lesson's phrases"
          },
          {
            "type": "text",
            "text": "A meaning card shows the Japanese: say what it means. A say-it card shows a situation: say the Japanese out loud before you look. Press Again if you hesitated, Good if it came straight away."
          },
          {
            "type": "rehearse"
          }
        ]
      }
    ],
    ankiGuide: ANKI_GUIDE,
    scenes: [
      {
        "key": "lunch",
        "time": "13:00",
        "title": "Where are you from?",
        "summary": "Yuki asks where Mai is from, and Mai asks her back",
        "lines": [
          {
            "who": "ユキ",
            "ja": "マイさん、ご{[出身|しゅっしん]}は？",
            "en": "Mai, where are you from?"
          },
          {
            "who": "You",
            "ja": "{イギリス}のロンドンです。ユキさんは？",
            "en": "I'm from London, in the UK. How about you?"
          },
          {
            "who": "ユキ",
            "ja": "[京都|きょうと][出身|しゅっしん]です。",
            "en": "I'm from Kyoto."
          },
          {
            "who": "You",
            "ja": "あ、[京都|きょうと]ですか。",
            "en": "Oh, Kyoto."
          },
          {
            "who": "ユキ",
            "ja": "ケンさんは？",
            "en": "How about you, Ken?"
          },
          {
            "who": "ケン",
            "ja": "{アメリカ}のボストンです。",
            "en": "I'm from Boston, in the US."
          }
        ],
        "phrases": [
          {
            "id": "vocab-igirisu",
            "romaji": "igirisu",
            "role": "say",
            "meaning": "The UK, Britain",
            "note": "The usual everyday name for the whole UK, not England alone."
          },
          {
            "id": "vocab-shusshin",
            "romaji": "shusshin",
            "role": "say",
            "meaning": "Where someone is from",
            "note": "Where someone comes from: a country, a region or a town. イギリス[出身|しゅっしん]です, I'm from the UK. It isn't nationality."
          },
          {
            "id": "vocab-amerika",
            "romaji": "amerika",
            "role": "say",
            "meaning": "The US, America",
            "note": "The United States, in these conversations."
          }
        ]
      },
      {
        "key": "cityoffice",
        "time": "15:00",
        "title": "At reception",
        "summary": "Mai fills in a short registration card",
        "lines": [
          {
            "who": "Form heading",
            "ja": "{[外国人|がいこくじん]}",
            "en": "Foreign nationals"
          },
          {
            "who": "Form",
            "ja": "[名前|なまえ]・{[国|くに]}",
            "en": "Name · Country"
          },
          {
            "who": "Staff",
            "ja": "{お[国|くに]}は？",
            "en": "Which country are you from?"
          },
          {
            "who": "You",
            "ja": "イギリスです。",
            "en": "I'm from the UK."
          },
          {
            "who": "Staff",
            "ja": "[学生|がくせい]ですか。",
            "en": "Are you a student?"
          },
          {
            "who": "You",
            "ja": "はい、[学生|がくせい]です。",
            "en": "Yes, I am."
          }
        ],
        "phrases": [
          {
            "id": "n5-gaikokujin",
            "romaji": "gaikokujin",
            "role": "recognise",
            "meaning": "Foreigner, foreign national",
            "note": "A foreign person or foreign national. Here it is a form heading."
          },
          {
            "id": "vocab-okuni",
            "romaji": "o-kuni",
            "role": "recognise",
            "meaning": "(Your) country",
            "note": "A courteous way to ask someone's country: お[国|くに]は？ About your own, say [国|くに]. ご[出身|しゅっしん]は？ is the broader question."
          },
          {
            "id": "n5-kuni",
            "romaji": "kuni",
            "role": "recognise",
            "meaning": "Country",
            "note": "A country, as on a form. Asking someone else, add お: お[国|くに]."
          }
        ]
      },
      {
        "key": "university-photos",
        "title": "Two university photos",
        "summary": "Short captions show Japan and abroad",
        "lines": [
          {
            "who": "Photo caption",
            "ja": "{[日本|にほん]}の[大学|だいがく]",
            "en": "A university in Japan"
          },
          {
            "who": "Photo caption",
            "ja": "{[外国|がいこく]}の[大学|だいがく]",
            "en": "A university abroad"
          }
        ],
        "phrases": [
          {
            "id": "nihon",
            "romaji": "nihon",
            "role": "say",
            "meaning": "Japan",
            "note": "Japan, read にほん here. にっぽん is also established Japanese."
          },
          {
            "id": "n5-gaikoku",
            "romaji": "gaikoku",
            "role": "recognise",
            "meaning": "Abroad, a foreign country",
            "note": "A foreign country, abroad. On a Japanese notice, that's outside Japan: [外国|がいこく]の[大学|だいがく], a university abroad."
          }
        ]
      }
    ],
    check: [
      {
        "id": "vocab-amerika",
        "type": "gap",
        "situation": "Your classmate Sam is from Chicago. Tell your teacher where he's from.",
        "context": "Class · Sam from Chicago",
        "lines": [
          {
            "who": "[先生|せんせい]",
            "ja": "サムさんのご[出身|しゅっしん]は？",
            "en": "Where is Sam from?"
          },
          {
            "who": "You",
            "ja": "{_}です。",
            "en": "He's from the US."
          }
        ],
        "en": "Where is Sam from? — The US.",
        "choices": [
          "vocab-amerika",
          "vocab-igirisu",
          "nihon"
        ],
        "feedback": {
          "vocab-igirisu": "イギリス is the UK. Chicago is in アメリカ.",
          "nihon": "[日本|にほん] is Japan. Chicago is in アメリカ."
        }
      },
      {
        "id": "vocab-shusshin",
        "type": "gap",
        "situation": "In the lift at your student flats, a new neighbour says she's just arrived. Ask where she's from.",
        "context": "The lift · A new neighbour",
        "lines": [
          {
            "who": "You",
            "ja": "ご{_}は？"
          },
          {
            "who": "Neighbour",
            "ja": "カナダです。"
          }
        ],
        "en": "Where are you from? — Canada.",
        "choices": [
          "vocab-shusshin",
          "namae",
          "n5-gaikoku"
        ],
        "feedback": {
          "namae": "お[名前|なまえ]は？ asks her name, but she answered with a country: ご[出身|しゅっしん]は？",
          "n5-gaikoku": "[外国|がいこく] is abroad, not a question about her. Where are you from? is ご[出身|しゅっしん]は？"
        }
      },
      {
        "id": "nihon",
        "type": "say",
        "situation": "A visitor at the café asks Yuki where she's from. Answer for her: Japan.",
        "context": "A café · A visitor asks Yuki"
      },
      {
        "id": "vocab-igirisu",
        "type": "say",
        "situation": "A classmate asks which country London is in. Say the country.",
        "context": "Geography class · London"
      },
      {
        "id": "n5-kuni",
        "type": "meaning",
        "prompt": "A shopping website asks you to choose your {[国|くに]} from a list. What's on the list?",
        "choices": [
          "Names",
          "Countries",
          "Languages"
        ],
        "answer": 1,
        "feedback": {
          "0": "Names are [名前|なまえ]. [国|くに] is a country.",
          "2": "A language usually ends in [語|ご], like [日本語|にほんご]. [国|くに] is a country."
        },
        "correct": "[国|くに] is a country."
      },
      {
        "id": "n5-gaikoku",
        "type": "meaning",
        "prompt": "Yuki shows you a photo: {[外国|がいこく]}の[学校|がっこう]です. Where is the school?",
        "heard": "[外国|がいこく]の[学校|がっこう]です。",
        "choices": [
          "Abroad",
          "In Japan",
          "Next door"
        ],
        "answer": 0,
        "feedback": {
          "1": "A school in Japan would be [日本|にほん]の[学校|がっこう]. [外国|がいこく] is a foreign country: abroad.",
          "2": "[外国|がいこく] isn't nearby: it's another country."
        },
        "correct": "[外国|がいこく] is abroad: a school in another country."
      },
      {
        "id": "n5-gaikokujin",
        "type": "meaning",
        "prompt": "A reporter on the news says: {[外国人|がいこくじん]}の[学生|がくせい]です. Who is she talking about?",
        "heard": "[外国人|がいこくじん]の[学生|がくせい]です。",
        "choices": [
          "Students from abroad",
          "Japanese students",
          "Teachers"
        ],
        "answer": 0,
        "feedback": {
          "1": "Japanese students would be [日本人|にほんじん]の[学生|がくせい]. [外国人|がいこくじん] are people from abroad.",
          "2": "Teachers are [先生|せんせい]. She said [学生|がくせい], students, from abroad."
        },
        "correct": "[外国人|がいこくじん]の[学生|がくせい]: students from other countries."
      },
      {
        "id": "vocab-okuni",
        "type": "meaning",
        "prompt": "Your landlady pours you tea and asks: マイさんの{お[国|くに]}は？ What does she want to know?",
        "heard": "マイさんのお[国|くに]は？",
        "choices": [
          "Where you're from",
          "Your name",
          "Whether you're a student"
        ],
        "answer": 0,
        "feedback": {
          "1": "Your name would be お[名前|なまえ]は？ お[国|くに]は？ asks your country.",
          "2": "That would be [学生|がくせい]ですか。 お[国|くに]は？ asks where you're from."
        },
        "correct": "お[国|くに]は？ politely asks which country you're from."
      }
    ],
    use: {
      "title": "Use it: tell her, then ask her",
      "prompt": "Yuki asks where you are from. Say London, in the UK, and ask her the same question.",
      "translation": "I'm from London, in the UK. How about you, Yuki?",
      "tiles": [
        "イギリスの",
        "ロンドン[出身|しゅっしん]です。",
        "ユキさんは？"
      ],
      "decoys": [
        "お[国|くに]は",
        "[日本|にほん]です。"
      ],
      "correct": "Country + の + city says where you are from. ユキさんは？ asks Yuki the same question.",
      "reply": "[京都|きょうと]です。",
      "replyEn": "I'm from Kyoto."
    },
    cards: {
      "say": "vocab-shusshin",
      "sayNote": "Where someone is from",
      "meaning": "vocab-okuni",
      "meaningNote": "Your country, asked politely"
    }
  };

  // ---- Unit 1 · Lesson 6 · Languages and nationalities ----------------------------

  const LANGUAGES = {
    minutes: 8,
    intro: "Tell a country, a nationality and a language apart. Ask about a language class and its teacher, practise the short exchange, then check yourself and send the lesson to Anki.",
    lead: [
      {
        "type": "scene",
        "title": "Start with a real moment",
        "time": "18:00",
        "place": "Outside the classrooms",
        "picture": "classroom",
        "items": [
          {
            "label": "マイ · Mai",
            "mine": true,
            "ja": "ユキさんは{[英語|えいご]}のクラスですか。",
            "romaji": "Yuki-san wa eigo no kurasu desu ka.",
            "en": "Yuki, are you in the English class?"
          },
          {
            "label": "ユキ · Yuki",
            "ja": "はい。マイさんは？",
            "romaji": "Hai. Mai-san wa?",
            "en": "Yes. How about you?"
          },
          {
            "label": "マイ · Mai",
            "mine": true,
            "ja": "{[日本語|にほんご]}のクラスです。",
            "romaji": "Nihongo no kurasu desu.",
            "en": "I'm in the Japanese class."
          },
          {
            "label": "ユキ · Yuki",
            "ja": "[田中|たなか][先生|せんせい]のクラスですか。",
            "romaji": "Tanaka-sensei no kurasu desu ka.",
            "en": "Ms Tanaka's class?"
          },
          {
            "label": "マイ · Mai",
            "mine": true,
            "ja": "はい、そうです。ユキさんの[先生|せんせい]は？",
            "romaji": "Hai, sō desu. Yuki-san no sensei wa?",
            "en": "Yes, that's right. Who's your teacher?"
          },
          {
            "label": "ユキ · Yuki",
            "ja": "スミス[先生|せんせい]です。",
            "romaji": "Sumisu-sensei desu.",
            "en": "Ms Smith."
          }
        ]
      },
      {
        "type": "text",
        "text": "Mai and Yuki meet outside their classrooms. Mai is in the Japanese class and Yuki is in the English class. They ask which class the other is in, then talk about their teachers."
      },
      {
        "type": "tip",
        "title": "Conversation helpers",
        "text": "[日本語|にほんご]のクラス is a Japanese class; [英語|えいご]のクラス is an English class. の connects the language and クラス. Add です to answer, or ですか to ask. [田中|たなか][先生|せんせい]のクラス means Ms Tanaka's class."
      },
      {
        "type": "tip",
        "title": "Keep the question short",
        "text": "マイさんは？ asks Mai the same question. ユキさんの[先生|せんせい]は？ asks about Yuki's teacher. The topic makes the rest clear."
      },
      {
        "type": "list",
        "title": "By the end of this lesson you can",
        "items": [
          "Tell a country, a nationality and a language apart: [日本|にほん], [日本人|にほんじん], [日本語|にほんご].",
          "Say which class you are in: [日本語|にほんご]のクラスです.",
          "Ask about someone's class and teacher using ですか and は？.",
          "Tell a teacher of Japanese from a teacher who is Japanese."
        ]
      }
    ],
    sections: [
      {
        "title": "[日本語|にほんご] – Japanese (the language)",
        "blocks": [
          {
            "type": "rule",
            "text": "[日本|にほん] + [語|ご]: the Japanese language."
          },
          {
            "type": "phrase",
            "id": "nihongo",
            "romaji": "nihongo",
            "tags": [
              "Language"
            ],
            "sounds": [
              [
                "に",
                "ni"
              ],
              [
                "ほ",
                "ho"
              ],
              [
                "ん",
                "n"
              ],
              [
                "ご",
                "go"
              ]
            ],
            "explain": "[日本語|にほんご] is the language. [日本語|にほんご]のクラス is a Japanese class; [日本語|にほんご]の[先生|せんせい] is a teacher of Japanese.",
            "literal": "\"Japan's words\": the Japanese language.",
            "who": "Anyone.",
            "when": "Naming a language or a language class: [日本語|にほんご]のクラスです。",
            "picture": "studying-japanese"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "マイ · Mai",
                "ja": "{[日本語|にほんご]}のクラスです。",
                "en": "I'm in the Japanese class."
              }
            ]
          },
          {
            "type": "check",
            "prompt": "Yuki is in the English class. She asks which class you are in. You are in the Japanese class.",
            "sentence": "ユキ: マイさんは？\nYou: ＿＿のクラスです。",
            "choices": [
              {
                "text": "[日本語|にほんご]"
              },
              {
                "text": "[日本人|にほんじん]",
                "feedback": "[日本人|にほんじん] is a Japanese person. The class is for the language: [日本語|にほんご]."
              },
              {
                "text": "[英語|えいご]",
                "feedback": "[英語|えいご] is English, Yuki's class. Your class is [日本語|にほんご]."
              }
            ],
            "answer": 0,
            "correct": "[日本語|にほんご], \"Japanese (the language)\", is the one for this moment."
          }
        ]
      },
      {
        "title": "アメリカ[人|じん] – American (person)",
        "blocks": [
          {
            "type": "rule",
            "text": "アメリカ + [人|じん]: someone from the US."
          },
          {
            "type": "phrase",
            "id": "vocab-amerikajin",
            "romaji": "amerikajin",
            "tags": [
              "Person",
              "Nationality"
            ],
            "sounds": [
              [
                "ア",
                "a"
              ],
              [
                "メ",
                "me"
              ],
              [
                "リ",
                "ri"
              ],
              [
                "カ",
                "ka"
              ],
              [
                "じ",
                "ji"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "literal": "America + person.",
            "who": "Anyone.",
            "when": "Saying someone's nationality."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A profile on the volunteer-teacher list",
                "ja": "アレックス・{アメリカ[人|じん]}",
                "en": "Alex · American"
              },
              {
                "label": "ケン · Ken",
                "ja": "アレックスさんは[何|なん]の[先生|せんせい]ですか。",
                "en": "What does Alex teach?"
              },
              {
                "label": "ユキ · Yuki",
                "ja": "[日本語|にほんご]の[先生|せんせい]です。",
                "en": "Alex teaches Japanese."
              }
            ]
          },
          {
            "type": "tip",
            "title": "Nationality doesn't decide languages",
            "text": "The profile gives Alex's nationality. Ken asks [何|なん]の[先生|せんせい]ですか, \"What do they teach?\", because the profile does not say. アメリカ[人|じん] tells you someone is American; it does not tell you which languages they speak or teach."
          }
        ]
      },
      {
        "title": "イギリス[人|じん] – British (person)",
        "blocks": [
          {
            "type": "rule",
            "text": "イギリス + [人|じん]: someone from the UK."
          },
          {
            "type": "phrase",
            "id": "vocab-igirisujin",
            "romaji": "igirisujin",
            "tags": [
              "Person",
              "Nationality"
            ],
            "sounds": [
              [
                "イ",
                "i"
              ],
              [
                "ギ",
                "gi"
              ],
              [
                "リ",
                "ri"
              ],
              [
                "ス",
                "su"
              ],
              [
                "じ",
                "ji"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "literal": "UK + person: British.",
            "who": "Anyone.",
            "when": "Saying you're British."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Mai's participant card",
                "ja": "マイ・{イギリス[人|じん]}",
                "en": "Mai · British"
              }
            ]
          }
        ]
      },
      {
        "title": "[日本人|にほんじん] – Japanese (person)",
        "blocks": [
          {
            "type": "rule",
            "text": "A Japanese person."
          },
          {
            "type": "phrase",
            "id": "vocab-nihonjin",
            "romaji": "nihonjin",
            "tags": [
              "Person",
              "Nationality"
            ],
            "sounds": [
              [
                "に",
                "ni"
              ],
              [
                "ほ",
                "ho"
              ],
              [
                "ん",
                "n"
              ],
              [
                "じ",
                "ji"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "explain": "Not to be mixed up with [日本語|にほんご], the language. In nationality words, [人|じん] is read じん, not ひと.",
            "literal": "Japan + person.",
            "who": "Anyone.",
            "when": "A person. The language is [日本語|にほんご]."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Yuki's participant card",
                "ja": "ユキ・{[日本人|にほんじん]}",
                "en": "Yuki · Japanese"
              }
            ]
          },
          {
            "type": "cards",
            "title": "Three different things to say",
            "items": [
              {
                "eyebrow": "Where you're from",
                "main": "[日本|にほん][出身|しゅっしん]です",
                "sub": "I'm from Japan",
                "tone": "info"
              },
              {
                "eyebrow": "Your nationality",
                "main": "[日本人|にほんじん]です",
                "sub": "I'm Japanese",
                "tone": "particle"
              },
              {
                "eyebrow": "Your language class",
                "main": "[日本語|にほんご]のクラスです",
                "sub": "I'm in the Japanese class",
                "tone": "topic"
              }
            ]
          },
          {
            "type": "tip",
            "title": "\"A Japanese teacher\"?",
            "text": "In English that can mean a teacher of Japanese or a teacher who is Japanese. Japanese keeps them apart: [日本語|にほんご]の[先生|せんせい] teaches the language; [日本人|にほんじん]の[先生|せんせい] is a teacher who is Japanese."
          },
          {
            "type": "spot",
            "title": "Spot the mistake",
            "items": [
              {
                "wrong": "[私|わたし]は[日本|にほん]です。",
                "meaning": "Saying you're Japanese",
                "fix": "[私|わたし]は[日本人|にほんじん]です。",
                "why": "To state your nationality explicitly, use [日本人|にほんじん]です. When answering where you're from, [日本|にほん]です can be a natural short answer."
              }
            ]
          },
          {
            "type": "check",
            "prompt": "Your tour guide in Kyoto tells the group she's Japanese.",
            "sentence": "Guide: [私|わたし]は＿＿です。",
            "choices": [
              {
                "text": "[日本人|にほんじん]"
              },
              {
                "text": "[日本語|にほんご]",
                "feedback": "[日本語|にほんご] is the language. A person is [日本人|にほんじん]."
              },
              {
                "text": "[日本|にほん]",
                "feedback": "[日本|にほん]です would answer where she's from. To state her nationality, it's [日本人|にほんじん]です."
              }
            ],
            "answer": 0,
            "correct": "[日本人|にほんじん], \"Japanese (person)\", is the one for this moment."
          }
        ]
      },
      {
        "title": "[英語|えいご] – English (the language)",
        "blocks": [
          {
            "type": "rule",
            "text": "The English language, whoever speaks it."
          },
          {
            "type": "phrase",
            "id": "n5-eigo",
            "romaji": "eigo",
            "tags": [
              "Language"
            ],
            "sounds": [
              [
                "え",
                "e"
              ],
              [
                "い",
                "(e)",
                true
              ],
              [
                "ご",
                "go"
              ]
            ],
            "explain": "There's no イギリス[語|ご]: English is [英語|えいご].",
            "soundNote": "えい is commonly said as a long e: ēgo. Keep it even, not an English-style \"ay-go\" with heavy stress.",
            "literal": "\"England's words\": [英|えい] is from the old name for England. It means English, whoever speaks it.",
            "who": "Anyone.",
            "when": "The English language, whoever speaks it. There's no イギリス[語|ご].",
            "picture": "english-class"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "マイ · Mai",
                "ja": "ユキさんは{[英語|えいご]}のクラスですか。",
                "en": "Yuki, are you in the English class?"
              },
              {
                "label": "ユキ · Yuki",
                "ja": "はい。マイさんは？",
                "en": "Yes. How about you?"
              }
            ]
          },
          {
            "type": "tip",
            "title": "Learn each language as a word",
            "text": "Many language names end in [語|ご], meaning language: [日本語|にほんご], [中国語|ちゅうごくご], フランス[語|ご] and ドイツ[語|ご]. Learn each one as a word: English is [英語|えいご], not イギリス[語|ご] or アメリカ[語|ご], and a country can have more than one language."
          },
          {
            "type": "spot",
            "title": "Spot the mistake",
            "items": [
              {
                "wrong": "イギリス[語|ご]のクラスです。",
                "meaning": "I'm in the English class",
                "fix": "[英語|えいご]のクラスです。",
                "why": "The language is [英語|えいご]. イギリス is the country; イギリス[語|ご] is not the word for English."
              },
              {
                "wrong": "[英語|えいご]の[先生|せんせい]です。",
                "meaning": "I'm in the English class",
                "fix": "[英語|えいご]のクラスです。",
                "why": "[英語|えいご]の[先生|せんせい] says you are an English teacher. Here you are a student in the English class."
              }
            ]
          },
          {
            "type": "check",
            "prompt": "Your friend Emma teaches English at a school. Ask if she's an English teacher.",
            "sentence": "You: エマさんは＿＿の[先生|せんせい]ですか。",
            "choices": [
              {
                "text": "[英語|えいご]"
              },
              {
                "text": "[イギリス人|イギリスじん]",
                "feedback": "イギリス[人|じん] is a British person. The language is [英語|えいご]."
              },
              {
                "text": "[日本語|にほんご]",
                "feedback": "[日本語|にほんご] is Japanese. Emma teaches English: [英語|えいご]."
              }
            ],
            "answer": 0,
            "correct": "[英語|えいご], \"English (the language)\", is the one for this moment."
          }
        ]
      },
      {
        "title": "～[人|じん] – Person from (a country)",
        "blocks": [
          {
            "type": "rule",
            "text": "After a country, a person from there: カナダ[人|じん], [日本人|にほんじん]."
          },
          {
            "type": "phrase",
            "id": "n5-jin",
            "romaji": "-jin",
            "tags": [
              "After a country"
            ],
            "sounds": [
              [
                "じ",
                "ji"
              ],
              [
                "ん",
                "n",
                true
              ]
            ],
            "explain": "On its own, the same kanji is read [人|ひと].",
            "literal": "Person, read じん after a country.",
            "who": "Anyone.",
            "when": "Recognise it: カナダ[人|じん], a Canadian."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Badge",
                "ja": "トム・カナダ{[人|じん]}",
                "en": "Tom · Canadian"
              }
            ]
          },
          {
            "type": "check",
            "sentence": "カナダ{[人|じん]}",
            "prompt": "A form shows an example for nationality: カナダ{[人|じん]}. What does [人|じん] add after a country?",
            "choices": [
              {
                "text": "A person from that country"
              },
              {
                "text": "The language of that country",
                "feedback": "The language takes [語|ご]. カナダ[人|じん] is a person from Canada."
              },
              {
                "text": "The capital city",
                "feedback": "[人|じん] is a person, not a place: a Canadian."
              }
            ],
            "answer": 0,
            "correct": "Country + [人|じん] is a person from there."
          }
        ]
      },
      {
        "title": "～[語|ご] – Language (after a country)",
        "blocks": [
          {
            "type": "rule",
            "text": "Language: many language names end in it, like フランス[語|ご] and [日本語|にほんご]."
          },
          {
            "type": "phrase",
            "id": "n5-go-2",
            "romaji": "-go",
            "tags": [
              "After a country"
            ],
            "sounds": [
              [
                "ご",
                "go"
              ]
            ],
            "explain": "Learn each as a word. English is [英語|えいご], and a country can have more than one language.",
            "literal": "Words, language.",
            "who": "Anyone.",
            "when": "Recognise it: many language names end in [語|ご], like フランス[語|ご], French. Learn each as a word."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Sophie's language badge",
                "ja": "ソフィ・フランス{[語|ご]}",
                "en": "Sophie · French"
              },
              {
                "label": "ソフィ, noticing Tom's Canadian badge",
                "ja": "あ、[私|わたし]もカナダ[人|じん]です。",
                "en": "Oh, I'm Canadian too."
              },
              {
                "label": "トム",
                "ja": "そうですか。よろしくおねがいします。",
                "en": "Oh, nice to meet you."
              },
              {
                "label": "ソフィ",
                "ja": "こちらこそ。",
                "en": "You too."
              }
            ]
          },
          {
            "type": "tip",
            "title": "A language is not a nationality",
            "text": "Sophie's badge says フランス[語|ご], the French language. She says she is Canadian. In [私|わたし]もカナダ[人|じん]です, も means \"too\": she has noticed that Tom is Canadian as well."
          },
          {
            "type": "check",
            "sentence": "スペイン{[語|ご]}",
            "prompt": "A language school lists its courses: スペイン{[語|ご]}. What does [語|ご] mean here?",
            "choices": [
              {
                "text": "Its people",
                "feedback": "People take [人|じん]: スペイン[人|じん]. [語|ご] is the language."
              },
              {
                "text": "Its language"
              },
              {
                "text": "Its food",
                "feedback": "[語|ご] means language, not food: Spanish."
              }
            ],
            "answer": 1,
            "correct": "Country + [語|ご] is its language: Spanish."
          }
        ]
      },
      {
        "title": "Your turn: which class?",
        "blocks": [
          {
            "type": "rule",
            "text": "Ask Yuki about her class, answer her question, and ask about her teacher."
          },
          {
            "type": "text",
            "text": "Choose each of your lines, then say them out loud."
          },
          {
            "type": "roleplay",
            "title": "Now you're Mai",
            "time": "18:00",
            "place": "Outside the classrooms",
            "picture": "classroom",
            "items": [
              {
                "label": "You",
                "mine": true,
                "en": "Yuki, are you in the English class?",
                "choices": [
                  {
                    "ja": "ユキさんは{[英語|えいご]}のクラスですか。"
                  },
                  {
                    "ja": "ユキさんはイギリス[人|じん]ですか。",
                    "feedback": "That asks if Yuki is British. Her class is [英語|えいご]のクラス."
                  },
                  {
                    "ja": "ユキさんは[英語|えいご]の[先生|せんせい]ですか。",
                    "feedback": "That asks if she is an English teacher. Ask about her class: [英語|えいご]のクラスですか。"
                  }
                ]
              },
              {
                "label": "ユキ · Yuki",
                "ja": "はい。マイさんは？",
                "romaji": "Hai. Mai-san wa?",
                "en": "Yes. How about you?"
              },
              {
                "label": "You",
                "mine": true,
                "en": "I'm in the Japanese class.",
                "choices": [
                  {
                    "ja": "{[日本語|にほんご]}のクラスです。"
                  },
                  {
                    "ja": "{[日本人|にほんじん]}のクラスです。",
                    "feedback": "[日本人|にほんじん] means a Japanese person. The language in your class is [日本語|にほんご]."
                  },
                  {
                    "ja": "[英語|えいご]のクラスです。",
                    "feedback": "Yuki is in the English class. You are in the Japanese class: [日本語|にほんご]のクラスです。"
                  }
                ]
              },
              {
                "label": "ユキ · Yuki",
                "ja": "[田中|たなか][先生|せんせい]のクラスですか。",
                "romaji": "Tanaka-sensei no kurasu desu ka.",
                "en": "Ms Tanaka's class?"
              },
              {
                "label": "You",
                "mine": true,
                "en": "Yes, that's right. Who's your teacher?",
                "choices": [
                  {
                    "ja": "はい、そうです。ユキさんの[先生|せんせい]は？"
                  },
                  {
                    "ja": "いいえ、[英語|えいご]のクラスです。",
                    "feedback": "You are in Ms Tanaka's Japanese class, so answer はい、そうです。"
                  },
                  {
                    "ja": "はい。ユキさんのお[名前|なまえ]は？",
                    "feedback": "You know Yuki's name. Ask about her teacher: ユキさんの[先生|せんせい]は？"
                  }
                ]
              },
              {
                "label": "ユキ · Yuki",
                "ja": "スミス[先生|せんせい]です。",
                "romaji": "Sumisu-sensei desu.",
                "en": "Ms Smith."
              }
            ],
            "done": "Say the short exchange out loud. Then try it with your own class and teacher."
          },
          {
            "type": "tip",
            "title": "Why it works",
            "text": "[英語|えいご]のクラス and [日本語|にほんご]のクラス name the classes. ですか asks, です answers, and name + は？ returns the question."
          },
          {
            "type": "text",
            "text": "In the lesson check you'll build it again from pieces."
          }
        ]
      },
      {
        "title": "Rehearse your Anki cards",
        "blocks": [
          {
            "type": "rule",
            "text": "These are the cards Anki will give you. Try each one here first."
          },
          {
            "type": "recap",
            "title": "This lesson's phrases"
          },
          {
            "type": "text",
            "text": "A meaning card shows the Japanese: say what it means. A say-it card shows a situation: say the Japanese out loud before you look. Press Again if you hesitated, Good if it came straight away."
          },
          {
            "type": "rehearse"
          }
        ]
      }
    ],
    ankiGuide: ANKI_GUIDE,
    scenes: [
      {
        "key": "class",
        "time": "18:00",
        "title": "Which class?",
        "summary": "Mai and Yuki ask about their classes and teachers",
        "lines": [
          {
            "who": "You",
            "ja": "ユキさんは{[英語|えいご]}のクラスですか。",
            "en": "Yuki, are you in the English class?"
          },
          {
            "who": "ユキ",
            "ja": "はい。マイさんは？",
            "en": "Yes. How about you?"
          },
          {
            "who": "You",
            "ja": "{[日本語|にほんご]}のクラスです。",
            "en": "I'm in the Japanese class."
          },
          {
            "who": "ユキ",
            "ja": "[田中|たなか][先生|せんせい]のクラスですか。",
            "en": "Ms Tanaka's class?"
          },
          {
            "who": "You",
            "ja": "はい、そうです。ユキさんの[先生|せんせい]は？",
            "en": "Yes, that's right. Who's your teacher?"
          },
          {
            "who": "ユキ",
            "ja": "スミス[先生|せんせい]です。",
            "en": "Ms Smith."
          }
        ],
        "phrases": [
          {
            "id": "nihongo",
            "romaji": "nihongo",
            "role": "say",
            "meaning": "Japanese (the language)",
            "note": "[日本語|にほんご] is the Japanese language. [日本語|にほんご]のクラスです means \"I'm in the Japanese class\"."
          },
          {
            "id": "n5-eigo",
            "romaji": "eigo",
            "role": "say",
            "meaning": "English (the language)",
            "note": "The English language, whoever speaks it. There's no イギリス[語|ご]: English is [英語|えいご]."
          }
        ]
      },
      {
        "key": "alex",
        "time": "18:30",
        "title": "The volunteer teachers",
        "summary": "Ken asks what Alex teaches; Mai and Yuki fill in their participant cards",
        "lines": [
          {
            "who": "Profile",
            "ja": "アレックス・{アメリカ[人|じん]}",
            "en": "Alex · American"
          },
          {
            "who": "ケン",
            "ja": "アレックスさんは[何|なん]の[先生|せんせい]ですか。",
            "en": "What does Alex teach?"
          },
          {
            "who": "ユキ",
            "ja": "[日本語|にほんご]の[先生|せんせい]です。",
            "en": "Alex teaches Japanese."
          },
          {
            "who": "ケン",
            "ja": "あ、[日本語|にほんご]ですか。",
            "en": "Oh, Japanese."
          },
          {
            "narration": "Mai and Yuki fill in their own participant cards for the exchange."
          },
          {
            "who": "Participant card",
            "ja": "マイ・{イギリス[人|じん]}",
            "en": "Mai · British"
          },
          {
            "who": "Participant card",
            "ja": "ユキ・{[日本人|にほんじん]}",
            "en": "Yuki · Japanese"
          }
        ],
        "phrases": [
          {
            "id": "vocab-amerikajin",
            "romaji": "amerikajin",
            "role": "say",
            "meaning": "American (person)",
            "note": "アメリカ + [人|じん]: someone from the US."
          },
          {
            "id": "vocab-igirisujin",
            "romaji": "igirisujin",
            "role": "say",
            "meaning": "British (person)",
            "note": "イギリス + [人|じん]: someone from the UK."
          },
          {
            "id": "vocab-nihonjin",
            "romaji": "nihonjin",
            "role": "say",
            "meaning": "Japanese (person)",
            "note": "A Japanese person, or Japanese nationality. Not [日本語|にほんご], the language."
          }
        ]
      },
      {
        "key": "badges",
        "time": "18:00",
        "title": "The language café",
        "summary": "Sophie notices that she and Tom are both Canadian",
        "lines": [
          {
            "who": "Badge",
            "ja": "トム・カナダ{[人|じん]}",
            "en": "Tom · Canadian"
          },
          {
            "who": "Badge",
            "ja": "ソフィ・フランス{[語|ご]}",
            "en": "Sophie · French"
          },
          {
            "narration": "Sophie's badge lists a language she speaks. She notices the nationality on Tom's badge."
          },
          {
            "who": "ソフィ",
            "ja": "あ、[私|わたし]もカナダ[人|じん]です。",
            "en": "Oh, I'm Canadian too."
          },
          {
            "who": "トム",
            "ja": "そうですか。よろしくおねがいします。",
            "en": "Oh, nice to meet you."
          },
          {
            "who": "ソフィ",
            "ja": "こちらこそ。",
            "en": "You too."
          }
        ],
        "phrases": [
          {
            "id": "n5-jin",
            "romaji": "-jin",
            "role": "recognise",
            "meaning": "Person from (a country)",
            "note": "After a country, a person from there: カナダ[人|じん], [日本人|にほんじん]. On its own, the same kanji is read [人|ひと]."
          },
          {
            "id": "n5-go-2",
            "romaji": "-go",
            "role": "recognise",
            "meaning": "Language (after a country)",
            "note": "Language: many language names end in it, like フランス[語|ご] and [日本語|にほんご]. Learn each as a word. English is [英語|えいご], and a country can have more than one language."
          }
        ]
      }
    ],
    check: [
      {
        "id": "nihongo",
        "type": "gap",
        "situation": "A new classmate asks what Ms Tanaka teaches. She teaches Japanese.",
        "context": "Break time · About Ms Tanaka",
        "lines": [
          {
            "who": "Classmate",
            "ja": "[田中|たなか][先生|せんせい]は[何|なん]の[先生|せんせい]ですか。",
            "en": "What does Ms Tanaka teach?"
          },
          {
            "who": "You",
            "ja": "{_}の[先生|せんせい]です。",
            "en": "She teaches Japanese."
          }
        ],
        "en": "What does Ms Tanaka teach? — Japanese.",
        "choices": [
          "nihongo",
          "vocab-nihonjin",
          "n5-eigo"
        ],
        "feedback": {
          "vocab-nihonjin": "[日本人|にほんじん] is a Japanese person. A teacher of the language is [日本語|にほんご]の[先生|せんせい].",
          "n5-eigo": "[英語|えいご] is English. Ms Tanaka teaches Japanese: [日本語|にほんご]."
        }
      },
      {
        "id": "n5-eigo",
        "type": "gap",
        "situation": "Yuki tells you about Tom, who teaches English at her school.",
        "context": "Yuki's school · Tom",
        "lines": [
          {
            "who": "You",
            "ja": "トムさんは[何|なん]の[先生|せんせい]ですか。",
            "en": "What does Tom teach?"
          },
          {
            "who": "ユキ",
            "ja": "{_}の[先生|せんせい]です。",
            "en": "He teaches English."
          }
        ],
        "en": "What does Tom teach? — English.",
        "choices": [
          "n5-eigo",
          "vocab-igirisujin",
          "nihongo"
        ],
        "feedback": {
          "vocab-igirisujin": "イギリス[人|じん] is a British person. What Tom teaches is the language: [英語|えいご].",
          "nihongo": "[日本語|にほんご] is Japanese. Tom teaches English: [英語|えいご]."
        }
      },
      {
        "id": "vocab-nihonjin",
        "type": "gap",
        "situation": "You and a new pen friend are exchanging introductions. You say you are British and ask him the same question. He is Japanese.",
        "context": "A letter · A new pen friend",
        "lines": [
          {
            "who": "You",
            "ja": "[私|わたし]はイギリス[人|じん]です。ハルトさんは？",
            "en": "I'm British. How about you, Haruto?"
          },
          {
            "who": "ハルト",
            "ja": "{_}です。",
            "en": "I'm Japanese."
          }
        ],
        "en": "I'm British. How about you, Haruto? — I'm Japanese.",
        "choices": [
          "vocab-nihonjin",
          "nihongo",
          "nihon"
        ],
        "feedback": {
          "nihongo": "[日本語|にほんご] is the language. Haruto is a person: [日本人|にほんじん].",
          "nihon": "[日本|にほん]です answers where he's from. Saying what he is, it's [日本人|にほんじん]です."
        }
      },
      {
        "id": "vocab-igirisujin",
        "type": "say",
        "situation": "A shopkeeper guesses Mai is American. She's British. Say what she is: マイさんは＿＿です。",
        "context": "A gift shop · The shopkeeper guesses"
      },
      {
        "id": "vocab-amerikajin",
        "type": "say",
        "situation": "Your host family asks about Ken. Ken has told you he is American. Say his nationality.",
        "context": "Dinner · Your host family"
      },
      {
        "id": "n5-jin",
        "type": "meaning",
        "prompt": "A name badge at a conference reads: アナ・ブラジル{[人|じん]}. What does it tell you about Ana?",
        "heard": "アナ・ブラジル[人|じん]",
        "choices": [
          "She's from Brazil",
          "She speaks Portuguese",
          "She's going to Brazil"
        ],
        "answer": 0,
        "feedback": {
          "1": "A language would end in [語|ご], like ポルトガル[語|ご]. [人|じん] after a country is a person from there.",
          "2": "[人|じん] doesn't mean going there: Ana is a person from Brazil."
        },
        "correct": "Country + [人|じん]: Ana is Brazilian."
      },
      {
        "id": "n5-go-2",
        "type": "meaning",
        "prompt": "A café menu has a line in {イタリア[語|ご]}. What is イタリア[語|ご]?",
        "choices": [
          "Italian people",
          "The Italian language",
          "Italian food"
        ],
        "answer": 1,
        "feedback": {
          "0": "People take [人|じん]: イタリア[人|じん]. [語|ご] is a language.",
          "2": "[語|ご] isn't food: after a country it's the language, Italian."
        },
        "correct": "Country + [語|ご] is its language: Italian."
      }
    ],
    use: {
      "title": "Use it: your nationality and class",
      "prompt": "A new classmate asks about you. Say that you are British and that you are in the Japanese class.",
      "translation": "I'm British. I'm in the Japanese class.",
      "tiles": [
        "[私|わたし]は",
        "イギリス[人|じん]です。",
        "[日本語|にほんご]の",
        "クラスです。"
      ],
      "decoys": [
        "イギリス[語|ご]です。",
        "[日本人|にほんじん]の"
      ],
      "correct": "イギリス[人|じん] gives your nationality. [日本語|にほんご]のクラス names your language class.",
      "reply": "[私|わたし]は[日本人|にほんじん]です。[英語|えいご]のクラスです。",
      "replyEn": "I'm Japanese. I'm in the English class."
    },
    cards: {
      "say": "n5-eigo",
      "sayNote": "English, the language",
      "meaning": "n5-jin",
      "meaningNote": "After a country: a person from there"
    }
  };

  // ---- Unit 1 · Lesson 7 · More countries and nationalities ----------------------

  const MORE_COUNTRIES = {
    minutes: 9,
    intro: "Talk about where new classmates are from, recognise more country names, and understand a correction. Learn each one, hear it in its scene, rehearse its Anki cards, then check yourself and send the lesson to Anki.",
    // Taught as Lessons 1 and 2 are: the opening as a scene, then one phrase a
    // step with its picture, and Your turn played as Mai. The scenes feed the check.
    lead: [
      {
        "type": "scene",
        "title": "Start with a real moment",
        "time": "9:00",
        "place": "Chatting before class",
        "picture": "classroom",
        "items": [
          {
            "label": "マイ · Mai",
            "mine": true,
            "ja": "リンさん、ご[出身|しゅっしん]は？",
            "romaji": "Rin-san, go-shusshin wa?",
            "en": "Lin, where are you from?"
          },
          {
            "label": "リン · Lin",
            "ja": "{[中国|ちゅうごく]}です。マイさんは？",
            "romaji": "Chūgoku desu. Mai-san wa?",
            "en": "China. How about you, Mai?"
          },
          {
            "label": "マイ · Mai",
            "mine": true,
            "ja": "イギリスです。ミンジュさんは？",
            "romaji": "Igirisu desu. Minju-san wa?",
            "en": "The UK. How about you, Minju?"
          },
          {
            "label": "ミンジュ · Minju",
            "ja": "{[韓国|かんこく]}です。",
            "romaji": "Kankoku desu.",
            "en": "South Korea."
          }
        ]
      },
      {
        "type": "text",
        "text": "Mai is chatting with two new classmates before the lesson starts. Lin gives her country, then asks Mai the same question. Mai answers and brings Minju into the conversation. Each reply can be just a country + です."
      },
      {
        "type": "list",
        "title": "By the end of this lesson you can",
        "items": [
          "Name China, South Korea, Australia, Germany and Canada.",
          "Say a stated nationality with [人|じん]: [中国人|ちゅうごくじん], [韓国人|かんこくじん].",
          "Ask a new classmate where they're from and return the question with a name + は？.",
          "Recognise Sweden, the Philippines and India."
        ]
      }
    ],
    sections: [
      {
        "title": "[中国|ちゅうごく] – China",
        "blocks": [
          {
            "type": "rule",
            "text": "China, written with kanji like [日本|にほん] and [韓国|かんこく]."
          },
          {
            "type": "phrase",
            "id": "vocab-chuugoku",
            "romaji": "chūgoku",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "ちゅ",
                "chu"
              ],
              [
                "う",
                "(u)",
                true
              ],
              [
                "ご",
                "go"
              ],
              [
                "く",
                "ku"
              ]
            ],
            "explain": "If the question is ご[出身|しゅっしん]は？, [中国|ちゅうごく]です is a normal short reply. Look at the question before deciding a country needs [人|じん].",
            "soundNote": "ちゅ・う・ご・く: keep the long う.",
            "literal": "\"Middle country.\"",
            "who": "Anyone.",
            "when": "The country. The person is [中国人|ちゅうごくじん].",
            "picture": "great-wall"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "マイ · Mai",
                "mine": true,
                "ja": "リンさん、ご[出身|しゅっしん]は？",
                "en": "Lin, where are you from?"
              },
              {
                "label": "リン · Lin",
                "ja": "{[中国|ちゅうごく]}です。マイさんは？",
                "en": "China. How about you, Mai?"
              }
            ]
          },
          {
            "type": "check",
            "prompt": "On the map: which country is Beijing in? Name it.",
            "sentence": "You: ペキンは＿＿です。",
            "choices": [
              {
                "text": "[中国|ちゅうごく]"
              },
              {
                "text": "[韓国|かんこく]",
                "feedback": "[韓国|かんこく] is South Korea, where Seoul is. Beijing is in [中国|ちゅうごく]."
              },
              {
                "text": "[中国人|ちゅうごくじん]",
                "feedback": "[中国人|ちゅうごくじん] is a Chinese person. A city is in the country: [中国|ちゅうごく]."
              }
            ],
            "answer": 0,
            "correct": "[中国|ちゅうごく], \"China\", is the one for this moment."
          }
        ]
      },
      {
        "title": "[韓国人|かんこくじん] – South Korean (person)",
        "blocks": [
          {
            "type": "rule",
            "text": "[韓国|かんこく] + [人|じん]: someone from South Korea."
          },
          {
            "type": "phrase",
            "id": "vocab-kankokujin",
            "romaji": "kankokujin",
            "tags": [
              "Person",
              "Nationality"
            ],
            "sounds": [
              [
                "か",
                "ka"
              ],
              [
                "ん",
                "n"
              ],
              [
                "こ",
                "ko"
              ],
              [
                "く",
                "ku"
              ],
              [
                "じ",
                "ji"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "soundNote": "か・ん・こ・く・じ・ん: the ん takes a beat of its own.",
            "literal": "South Korea + person.",
            "who": "Anyone.",
            "when": "Saying someone is South Korean."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Minju's profile, read out",
                "ja": "ミンジュさんは{[韓国人|かんこくじん]}です。",
                "en": "Minju is South Korean."
              }
            ]
          }
        ]
      },
      {
        "title": "オーストラリア – Australia",
        "blocks": [
          {
            "type": "rule",
            "text": "Australia."
          },
          {
            "type": "phrase",
            "id": "vocab-oosutoraria",
            "romaji": "ōsutoraria",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "オ",
                "o"
              ],
              [
                "ー",
                "(long)",
                true
              ],
              [
                "ス",
                "su"
              ],
              [
                "ト",
                "to"
              ],
              [
                "ラ",
                "ra"
              ],
              [
                "リ",
                "ri"
              ],
              [
                "ア",
                "a"
              ]
            ],
            "explain": "The long オー at the start is easy to cut short.",
            "soundNote": "オ・ー・ス・ト・ラ・リ・ア: keep the long opening vowel. オーストリア is Austria, a different word.",
            "literal": "Australia.",
            "who": "Anyone.",
            "when": "The country.",
            "picture": "sydney-opera-house"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "マイ · Mai",
                "ja": "ジャックさん、ご[出身|しゅっしん]は？",
                "en": "Jack, where are you from?"
              },
              {
                "label": "ジャック · Jack",
                "ja": "{オーストラリア}です。",
                "en": "Australia."
              }
            ]
          }
        ]
      },
      {
        "title": "ドイツ – Germany",
        "blocks": [
          {
            "type": "rule",
            "text": "Germany."
          },
          {
            "type": "phrase",
            "id": "vocab-doitsu",
            "romaji": "doitsu",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "ド",
                "do"
              ],
              [
                "イ",
                "i"
              ],
              [
                "ツ",
                "tsu"
              ]
            ],
            "explain": "The Japanese name comes from Dutch Duits, related to German Deutsch.",
            "literal": "Germany: from Dutch Duits, related to German Deutsch.",
            "who": "Anyone.",
            "when": "The country. The person is ドイツ[人|じん].",
            "picture": "neuschwanstein"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "マイ · Mai, remembering someone mentioned Germany",
                "ja": "ノアさんは{ドイツ}[出身|しゅっしん]ですか。",
                "en": "Noah, are you from Germany?"
              },
              {
                "label": "ノア · Noah",
                "ja": "いえ、カナダです。ハンナさんは{ドイツ}[出身|しゅっしん]です。",
                "en": "I'm from Canada. Hanna's from Germany."
              },
              {
                "label": "マイ · Mai",
                "ja": "あ、すみません。",
                "en": "Oh, sorry."
              }
            ]
          },
          {
            "type": "tip",
            "title": "A correction with information",
            "text": "Mai remembers that someone in the group is from Germany, but has mixed up the names. Noah gently corrects her with いえ, gives his own country, then names Hanna. Mai's short apology is enough."
          }
        ]
      },
      {
        "title": "カナダ – Canada",
        "blocks": [
          {
            "type": "rule",
            "text": "Canada, in katakana."
          },
          {
            "type": "phrase",
            "id": "vocab-kanada",
            "romaji": "kanada",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "カ",
                "ka"
              ],
              [
                "ナ",
                "na"
              ],
              [
                "ダ",
                "da"
              ]
            ],
            "literal": "Canada.",
            "who": "Anyone.",
            "when": "The country.",
            "picture": "maple-syrup"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ノア · Noah",
                "ja": "いえ、{カナダ}です。",
                "en": "I'm from Canada."
              }
            ]
          },
          {
            "type": "tip",
            "title": "Katakana is part of the word",
            "text": "ドイツ, カナダ and オーストラリア don't sound exactly like their English names. Learn the Japanese forms, said evenly, rather than reading them with English stress."
          },
          {
            "type": "check",
            "prompt": "An ice hockey match from Toronto is on TV. Ken tells you where Toronto is.",
            "sentence": "ケン: トロントは＿＿です。",
            "choices": [
              {
                "text": "カナダ"
              },
              {
                "text": "アメリカ",
                "feedback": "アメリカ is the US, next door. Toronto is in カナダ."
              },
              {
                "text": "オーストラリア",
                "feedback": "オーストラリア is Australia. Toronto is in カナダ."
              }
            ],
            "answer": 0,
            "correct": "カナダ, \"Canada\", is the one for this moment."
          }
        ]
      },
      {
        "title": "[中国人|ちゅうごくじん] – Chinese (person)",
        "blocks": [
          {
            "type": "rule",
            "text": "[中国|ちゅうごく] + [人|じん]: someone from China."
          },
          {
            "type": "phrase",
            "id": "vocab-chuugokujin",
            "romaji": "chūgokujin",
            "tags": [
              "Person",
              "Nationality"
            ],
            "sounds": [
              [
                "ちゅ",
                "chu"
              ],
              [
                "う",
                "(u)",
                true
              ],
              [
                "ご",
                "go"
              ],
              [
                "く",
                "ku"
              ],
              [
                "じ",
                "ji"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "soundNote": "ちゅう is long: chūgokujin.",
            "literal": "China + person.",
            "who": "Anyone.",
            "when": "Saying someone is Chinese."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Lin's profile, read out",
                "ja": "リンさんは{[中国人|ちゅうごくじん]}です。",
                "en": "Lin is Chinese."
              }
            ]
          },
          {
            "type": "cards",
            "title": "Origin or nationality",
            "items": [
              {
                "eyebrow": "Where she's from",
                "main": "[中国|ちゅうごく][出身|しゅっしん]です",
                "sub": "She's from China",
                "tone": "info"
              },
              {
                "eyebrow": "Her stated nationality",
                "main": "[中国人|ちゅうごくじん]です",
                "sub": "She's Chinese",
                "tone": "particle"
              }
            ]
          },
          {
            "type": "tip",
            "title": "Both can be true, but one isn't proof",
            "text": "Someone from China may or may not be Chinese, so say what people have told you about themselves. If you need to know, ask rather than guess from a name or a city."
          },
          {
            "type": "spot",
            "title": "Spot the mistake",
            "items": [
              {
                "wrong": "リンさんは[中国|ちゅうごく]です。",
                "meaning": "Saying Lin is Chinese",
                "fix": "リンさんは[中国人|ちゅうごくじん]です。",
                "why": "For a person's nationality, add [人|じん]. [中国|ちゅうごく]です on its own answers where someone is from."
              }
            ]
          },
          {
            "type": "check",
            "prompt": "A new classmate says she's from Shanghai. Ask, rather than assume, whether she's Chinese.",
            "sentence": "ワン: [出身|しゅっしん]はシャンハイです。\nYou: ワンさんは＿＿ですか。",
            "choices": [
              {
                "text": "[中国人|ちゅうごくじん]"
              },
              {
                "text": "[中国|ちゅうごく]",
                "feedback": "[中国|ちゅうごく] is the country. You're asking about a person: [中国人|ちゅうごくじん]."
              },
              {
                "text": "[日本人|にほんじん]",
                "feedback": "[日本人|にほんじん] asks whether she's Japanese. To ask if she's Chinese, it's [中国人|ちゅうごくじん]."
              }
            ],
            "answer": 0,
            "correct": "[中国人|ちゅうごくじん], \"Chinese (person)\", is the one for this moment."
          }
        ]
      },
      {
        "title": "オーストラリア[人|じん] – Australian (person)",
        "blocks": [
          {
            "type": "rule",
            "text": "オーストラリア + [人|じん]: someone from Australia."
          },
          {
            "type": "phrase",
            "id": "vocab-oosutorariajin",
            "romaji": "ōsutorariajin",
            "tags": [
              "Person",
              "Nationality"
            ],
            "sounds": [
              [
                "オ",
                "o"
              ],
              [
                "ー",
                "(long)",
                true
              ],
              [
                "ス",
                "su"
              ],
              [
                "ト",
                "to"
              ],
              [
                "ラ",
                "ra"
              ],
              [
                "リ",
                "ri"
              ],
              [
                "ア",
                "a"
              ],
              [
                "じ",
                "ji"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "literal": "Australia + person.",
            "who": "Anyone.",
            "when": "Recognise it: not Austrian, which is オーストリア[人|じん]."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Jack's profile, read out",
                "ja": "ジャックさんは{オーストラリア[人|じん]}です。",
                "en": "Jack is Australian."
              }
            ]
          },
          {
            "type": "check",
            "listen": "[僕|ぼく]はオーストラリア[人|じん]です。",
            "prompt": "Jack says [僕|ぼく]は{オーストラリア[人|じん]}です. What is he telling you?",
            "choices": [
              {
                "text": "He's Australian"
              },
              {
                "text": "He's Austrian",
                "feedback": "Austria is オーストリア, one beat shorter. Jack is from Australia."
              },
              {
                "text": "He's visiting Australia",
                "feedback": "A trip wouldn't use [人|じん]. Country + [人|じん] is a person from there: Australian."
              }
            ],
            "answer": 0,
            "correct": "オーストラリア + [人|じん] is an Australian."
          }
        ]
      },
      {
        "title": "[韓国|かんこく] – South Korea",
        "blocks": [
          {
            "type": "rule",
            "text": "South Korea, in kanji."
          },
          {
            "type": "phrase",
            "id": "vocab-kankoku",
            "romaji": "kankoku",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "か",
                "ka"
              ],
              [
                "ん",
                "n"
              ],
              [
                "こ",
                "ko"
              ],
              [
                "く",
                "ku"
              ]
            ],
            "explain": "Read it precisely as South Korea. Don't use it as a label for everyone with Korean heritage.",
            "literal": "\"Han country\": South Korea.",
            "who": "Anyone.",
            "when": "The country, where Seoul is.",
            "picture": "hanbok"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "マイ · Mai",
                "mine": true,
                "ja": "イギリスです。ミンジュさんは？",
                "en": "The UK. How about you, Minju?"
              },
              {
                "label": "ミンジュ · Minju",
                "ja": "{[韓国|かんこく]}です。",
                "en": "South Korea."
              }
            ]
          },
          {
            "type": "tip",
            "title": "Kanji or katakana",
            "text": "Some country names use kanji: [日本|にほん], [中国|ちゅうごく], [韓国|かんこく]. Most are in katakana: カナダ, ドイツ, オーストラリア. The script alone doesn't tell you how near a country is to Japan."
          },
          {
            "type": "check",
            "prompt": "A friend shows you a K-pop poster and tells you where Seoul is.",
            "sentence": "ユキ: ソウルは＿＿です。",
            "choices": [
              {
                "text": "[韓国|かんこく]"
              },
              {
                "text": "[中国|ちゅうごく]",
                "feedback": "[中国|ちゅうごく] is China. Seoul is in [韓国|かんこく]."
              },
              {
                "text": "[韓国人|かんこくじん]",
                "feedback": "[韓国人|かんこくじん] is a person. A city is in the country: [韓国|かんこく]."
              }
            ],
            "answer": 0,
            "correct": "[韓国|かんこく], \"South Korea\", is the one for this moment."
          }
        ]
      },
      {
        "title": "スウェーデン – Sweden",
        "blocks": [
          {
            "type": "rule",
            "text": "Sweden."
          },
          {
            "type": "phrase",
            "id": "vocab-suweeden",
            "romaji": "suwēden",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "ス",
                "su"
              ],
              [
                "ウェ",
                "we"
              ],
              [
                "ー",
                "(long)",
                true
              ],
              [
                "デ",
                "de"
              ],
              [
                "ン",
                "n"
              ]
            ],
            "explain": "Not to be confused with スイス, Switzerland.",
            "soundNote": "ス・ウェ・ー・デ・ン: ウェ is one sound, and ー makes it long.",
            "literal": "Sweden.",
            "who": "Anyone.",
            "when": "Recognise it. Switzerland is スイス.",
            "picture": "dala-horse"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A message to the group",
                "ja": "エルサです。{スウェーデン}[出身|しゅっしん]です。",
                "en": "I'm Elsa. I'm from Sweden."
              }
            ]
          },
          {
            "type": "check",
            "sentence": "オスカーです。{スウェーデン}[出身|しゅっしん]です。",
            "prompt": "A message to the group: オスカーです。{スウェーデン}[出身|しゅっしん]です. Which country is Oscar from?",
            "choices": [
              {
                "text": "Switzerland",
                "feedback": "Switzerland is スイス. The message says スウェーデン: Sweden."
              },
              {
                "text": "Sweden"
              },
              {
                "text": "Spain",
                "feedback": "Spain is スペイン, not スウェーデン. Oscar is from Sweden."
              }
            ],
            "answer": 1,
            "correct": "スウェーデン is Sweden. Switzerland is スイス."
          }
        ]
      },
      {
        "title": "フィリピン – The Philippines",
        "blocks": [
          {
            "type": "rule",
            "text": "The Philippines."
          },
          {
            "type": "phrase",
            "id": "vocab-firipin",
            "romaji": "firipin",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "フィ",
                "fi"
              ],
              [
                "リ",
                "ri"
              ],
              [
                "ピ",
                "pi"
              ],
              [
                "ン",
                "n"
              ]
            ],
            "explain": "フィ writes fi in loanwords and takes one beat: follow the recording rather than an English fi.",
            "soundNote": "フィ・リ・ピ・ン: フィ is one sound. Follow the recording rather than an English fi.",
            "literal": "The Philippines.",
            "who": "Anyone.",
            "when": "Recognise it."
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A message to the group",
                "ja": "マリアです。{フィリピン}[出身|しゅっしん]です。",
                "en": "I'm Maria. I'm from the Philippines."
              }
            ]
          },
          {
            "type": "check",
            "listen": "[出身|しゅっしん]はフィリピンです。",
            "prompt": "A coworker says [出身|しゅっしん]は{フィリピン}です. Where is she from?",
            "choices": [
              {
                "text": "The Philippines"
              },
              {
                "text": "Finland",
                "feedback": "Finland is フィンランド, which starts the same way. フィリピン is the Philippines."
              },
              {
                "text": "France",
                "feedback": "France is フランス. フィリピン is the Philippines."
              }
            ],
            "answer": 0,
            "correct": "フィリピン is the Philippines."
          }
        ]
      },
      {
        "title": "インド – India",
        "blocks": [
          {
            "type": "rule",
            "text": "India."
          },
          {
            "type": "phrase",
            "id": "vocab-indo",
            "romaji": "indo",
            "tags": [
              "Country"
            ],
            "sounds": [
              [
                "イ",
                "i"
              ],
              [
                "ン",
                "n"
              ],
              [
                "ド",
                "do"
              ]
            ],
            "explain": "Indonesia is a different word: インドネシア.",
            "literal": "India.",
            "who": "Anyone.",
            "when": "Recognise it. Indonesia is インドネシア.",
            "picture": "taj-mahal"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A message to the group",
                "ja": "ラジです。{インド}[出身|しゅっしん]です。",
                "en": "I'm Raj. I'm from India."
              }
            ]
          },
          {
            "type": "cards",
            "title": "Look-alikes",
            "items": [
              {
                "eyebrow": "Sweden",
                "main": "スウェーデン",
                "sub": "Not スイス, Switzerland",
                "tone": "info"
              },
              {
                "eyebrow": "India",
                "main": "インド",
                "sub": "Not インドネシア, Indonesia",
                "tone": "particle"
              },
              {
                "eyebrow": "Australia",
                "main": "オーストラリア",
                "sub": "Not オーストリア, Austria",
                "tone": "topic"
              }
            ]
          },
          {
            "type": "check",
            "sentence": "{インド}カレー",
            "prompt": "A restaurant sign reads {インド}カレー. Which country's curry?",
            "choices": [
              {
                "text": "Indonesia",
                "feedback": "Indonesia is インドネシア. インド on its own is India."
              },
              {
                "text": "India"
              },
              {
                "text": "Ireland",
                "feedback": "Ireland is アイルランド. インドカレー is Indian curry."
              }
            ],
            "answer": 1,
            "correct": "インド is India. Indonesia is インドネシア."
          }
        ]
      },
      {
        "title": "Your turn: meet Lin and Minju",
        "blocks": [
          {
            "type": "rule",
            "text": "Ask Lin where she's from, answer her question, then bring Minju into the conversation."
          },
          {
            "type": "text",
            "text": "Choose each of your lines, then say them out loud."
          },
          {
            "type": "roleplay",
            "title": "Now you're Mai",
            "time": "9:00",
            "place": "Chatting before class",
            "picture": "classroom",
            "items": [
              {
                "label": "You",
                "mine": true,
                "en": "Lin, where are you from?",
                "choices": [
                  {
                    "ja": "リンさん、ご[出身|しゅっしん]は？"
                  },
                  {
                    "ja": "リンさん、お[名前|なまえ]は？",
                    "feedback": "You already know her name. Ask where she's from: ご[出身|しゅっしん]は？"
                  },
                  {
                    "ja": "リンさん、[中国人|ちゅうごくじん]ですか。",
                    "feedback": "That asks about nationality. Start with an open question about where she's from: ご[出身|しゅっしん]は？"
                  }
                ]
              },
              {
                "label": "リン · Lin",
                "ja": "{[中国|ちゅうごく]}です。マイさんは？",
                "en": "China. How about you, Mai?"
              },
              {
                "label": "You, from the UK",
                "mine": true,
                "en": "The UK. How about you, Minju?",
                "choices": [
                  {
                    "ja": "イギリスです。ミンジュさんは？"
                  },
                  {
                    "ja": "[中国|ちゅうごく]です。ミンジュさんは？",
                    "feedback": "Lin is from China. You're from the UK: イギリスです。"
                  },
                  {
                    "ja": "イギリスです。リンさんは？",
                    "feedback": "Lin has just answered. Bring Minju into the chat: ミンジュさんは？"
                  }
                ]
              },
              {
                "label": "ミンジュ · Minju",
                "ja": "{[韓国|かんこく]}です。",
                "en": "South Korea."
              }
            ],
            "done": "You've asked, answered and included someone else. Say your lines out loud now."
          },
          {
            "type": "tip",
            "title": "Why it works",
            "text": "Ask the full question once. After that, マイさんは？ or ミンジュさんは？ passes the same question to the next person."
          },
          {
            "type": "text",
            "text": "In the lesson check you'll build it again from pieces."
          }
        ]
      },
      {
        "title": "Rehearse your Anki cards",
        "blocks": [
          {
            "type": "rule",
            "text": "These are the cards Anki will give you. Try each one here first."
          },
          {
            "type": "recap",
            "title": "This lesson's phrases"
          },
          {
            "type": "text",
            "text": "A meaning card shows the Japanese: say what it means. A say-it card shows a situation: say the Japanese out loud before you look. Press Again if you hesitated, Good if it came straight away."
          },
          {
            "type": "rehearse"
          }
        ]
      }
    ],
    ankiGuide: ANKI_GUIDE,
    scenes: [
      {
        key: "roundthetable",
        time: "9:00",
        title: "New classmates",
        summary: "Lin, Mai and Minju find out where each other is from",
        lines: [
          {
            "who": "You",
            "ja": "リンさん、ご[出身|しゅっしん]は？",
            "en": "Lin, where are you from?"
          },
          {
            "who": "リン",
            "ja": "{[中国|ちゅうごく]}です。マイさんは？",
            "en": "China. How about you, Mai?"
          },
          {
            "who": "You",
            "ja": "イギリスです。ミンジュさんは？",
            "en": "The UK. How about you, Minju?"
          },
          {
            "who": "ミンジュ",
            "ja": "{[韓国|かんこく]}です。",
            "en": "South Korea."
          }
        ],
        phrases: [
          { id: "vocab-chuugoku", romaji: "chūgoku", role: "say", meaning: "China",
            note: "China, one of the countries written in kanji. [中国|ちゅうごく]です is a normal answer to ご[出身|しゅっしん]は？" },
          { id: "vocab-kankoku", romaji: "kankoku", role: "say", meaning: "South Korea",
            note: "South Korea, precisely. Not a label for everyone with Korean heritage." }
        ]
      },
      {
        key: "classlist",
        time: "9:15",
        title: "More classmates",
        summary: "A chat with Jack, then a small mix-up with Noah",
        lines: [
          {
            "who": "You",
            "ja": "ジャックさん、ご[出身|しゅっしん]は？",
            "en": "Jack, where are you from?"
          },
          {
            "who": "ジャック",
            "ja": "{オーストラリア}です。",
            "en": "Australia."
          },
          {
            "narration": "Later, Mai meets Noah. She remembers hearing that someone in his group is from Germany."
          },
          {
            "who": "You",
            "ja": "ノアさんは{ドイツ}[出身|しゅっしん]ですか。",
            "en": "Noah, are you from Germany?"
          },
          {
            "who": "ノア",
            "ja": "いえ、{カナダ}です。ハンナさんはドイツ[出身|しゅっしん]です。",
            "en": "I'm from Canada. Hanna's from Germany."
          },
          {
            "who": "You",
            "ja": "あ、すみません。",
            "en": "Oh, sorry."
          },
          {
            "narration": "On the group page, each person has also chosen how to describe their nationality. These are profile captions."
          },
          {
            "who": "Profile",
            "ja": "リンさんは{[中国人|ちゅうごくじん]}です。",
            "en": "Lin is Chinese."
          },
          {
            "who": "Profile",
            "ja": "ミンジュさんは{[韓国人|かんこくじん]}です。",
            "en": "Minju is South Korean."
          },
          {
            "who": "Profile",
            "ja": "ジャックさんは{オーストラリア[人|じん]}です。",
            "en": "Jack is Australian."
          }
        ],
        phrases: [
          { id: "vocab-chuugokujin", romaji: "chūgokujin", role: "say", meaning: "Chinese (person)",
            note: "[中国|ちゅうごく] + [人|じん]: a Chinese person, or Chinese nationality. Being from China isn't proof of it." },
          { id: "vocab-kankokujin", romaji: "kankokujin", role: "say", meaning: "South Korean (person)",
            note: "[韓国|かんこく] + [人|じん]: a South Korean person, or South Korean nationality." },
          { id: "vocab-oosutorariajin", romaji: "ōsutorariajin", role: "recognise", meaning: "Australian (person)",
            note: "オーストラリア + [人|じん]: an Australian. Not オーストリア[人|じん], Austrian." },
          { id: "vocab-oosutoraria", romaji: "ōsutoraria", role: "say", meaning: "Australia",
            note: "Australia. Keep the long オー at the start." },
          { id: "vocab-doitsu", romaji: "doitsu", role: "say", meaning: "Germany",
            note: "Germany. The Japanese name comes from Dutch Duits, related to German Deutsch." },
          { id: "vocab-kanada", romaji: "kanada", role: "say", meaning: "Canada",
            note: "Canada, in katakana: learn the Japanese form, said evenly." }
        ]
      },
      {
        key: "postcards",
        time: "",
        title: "Three more arrivals",
        summary: "Three messages answer ご出身は？",
        lines: [
          { context: "The group chat · Three more arrivals", who: "Message", ja: "エルサです。{スウェーデン}[出身|しゅっしん]です。", en: "I'm Elsa. I'm from Sweden." },
          { who: "Message", ja: "マリアです。{フィリピン}[出身|しゅっしん]です。", en: "I'm Maria. I'm from the Philippines." },
          { who: "Message", ja: "ラジです。{インド}[出身|しゅっしん]です。", en: "I'm Raj. I'm from India." }
        ],
        phrases: [
          { id: "vocab-suweeden", romaji: "suwēden", role: "recognise", meaning: "Sweden",
            note: "Sweden. Not to be confused with スイス, Switzerland." },
          { id: "vocab-firipin", romaji: "firipin", role: "recognise", meaning: "The Philippines",
            note: "The Philippines. フィ is one sound: follow the recording rather than an English fi." },
          { id: "vocab-indo", romaji: "indo", role: "recognise", meaning: "India",
            note: "India. Indonesia is a different word: インドネシア." }
        ]
      }
    ],
    check: [
      { id: "vocab-chuugoku", type: "gap", situation: "A panda documentary is set in Chengdu. Ken asks where that is.",
        context: "A documentary · Chengdu", lines: [{ who: "ケン", ja: "チョンドゥは？" }, { who: "You", ja: "{_}です。" }],
        en: "Chengdu? — It's in China.", choices: ["vocab-chuugoku", "vocab-kankoku", "vocab-chuugokujin"],
        feedback: {
          "vocab-kankoku": "[韓国|かんこく] is South Korea. Chengdu, home of the pandas, is in [中国|ちゅうごく].",
          "vocab-chuugokujin": "[中国人|ちゅうごくじん] is a Chinese person. Ken asked about a city, so it's the country: [中国|ちゅうごく]."
        } },
      { id: "vocab-kankoku", type: "gap", situation: "Ken is flying to Busan for the weekend. Say which country it's in.",
        context: "A weekend trip · Busan", lines: [{ who: "You", ja: "プサンは{_}です。" }],
        en: "Busan is in South Korea.", choices: ["vocab-kankoku", "vocab-chuugoku", "vocab-kankokujin"],
        feedback: {
          "vocab-chuugoku": "[中国|ちゅうごく] is China. Busan is in [韓国|かんこく], like Seoul.",
          "vocab-kankokujin": "[韓国人|かんこくじん] is a Korean person. For a city, it's the country: [韓国|かんこく]."
        } },
      { id: "vocab-chuugokujin", type: "gap", situation: "Mr Li has told the class he's Chinese. Your teacher repeats it for a latecomer.",
        context: "Class · Mr Li's nationality", lines: [{ who: "[先生|せんせい]", ja: "リーさんは{_}です。" }],
        en: "Mr Li is Chinese.", choices: ["vocab-chuugokujin", "vocab-chuugoku", "vocab-nihonjin"],
        feedback: {
          "vocab-chuugoku": "[中国|ちゅうごく] is the country. Mr Li is a person: [中国人|ちゅうごくじん].",
          "vocab-nihonjin": "[日本人|にほんじん] would say he's Japanese. He told the class he's Chinese: [中国人|ちゅうごくじん]."
        } },
      { id: "vocab-kanada", type: "gap", situation: "Noah shows you a photo of Vancouver, his home town.",
        context: "A photo · Vancouver", lines: [{ who: "ノア", ja: "バンクーバーは{_}です。" }],
        en: "Vancouver is in Canada.", choices: ["vocab-kanada", "vocab-amerika", "vocab-oosutoraria"],
        feedback: {
          "vocab-amerika": "アメリカ is the US, just to the south. Vancouver is in カナダ.",
          "vocab-oosutoraria": "オーストラリア is Australia, a long way off. Vancouver is in カナダ."
        } },
      { id: "vocab-oosutoraria", type: "say", situation: "At a quiz night, you're asked which country Sydney is in. Say the country.",
        context: "A quiz night · Sydney" },
      { id: "vocab-doitsu", type: "say", situation: "A travel show is about Berlin. Your friend asks which country it's in. Say it.",
        context: "A travel show · Berlin" },
      { id: "vocab-kankokujin", type: "say", situation: "Jisoo's profile says she's South Korean. A new attendee asks; say her nationality.",
        context: "The welcome table · Jisoo's profile" },
      { id: "vocab-suweeden", type: "meaning", prompt: "In a furniture shop, a label says {スウェーデン}のデザイン. Where is the design from?",
        heard: "スウェーデンのデザイン", choices: ["Switzerland", "Sweden", "Spain"], answer: 1,
        feedback: {
          0: "Switzerland is スイス, a much shorter word. スウェーデン is Sweden.",
          2: "Spain is スペイン. スウェーデン, with its long ー, is Sweden."
        },
        correct: "スウェーデン is Sweden." },
      { id: "vocab-firipin", type: "meaning", prompt: "Your new flatmate says: マリアです。{フィリピン}[人|じん]です. Which country name do you hear?",
        heard: "マリアです。フィリピン[人|じん]です。", choices: ["The Philippines", "Finland", "France"], answer: 0,
        feedback: {
          1: "Finnish would be フィンランド[人|じん]. Maria is フィリピン[人|じん]: Filipino.",
          2: "French would be フランス[人|じん]. フィリピン[人|じん] is someone from the Philippines."
        },
        correct: "フィリピン is the Philippines. フィリピン[人|じん] means Filipino." },
      { id: "vocab-indo", type: "meaning", prompt: "A new classmate says: ラジです。[出身|しゅっしん]は{インド}です. Where is he from?",
        heard: "ラジです。[出身|しゅっしん]はインドです。", choices: ["Indonesia", "India", "Ireland"], answer: 1,
        feedback: {
          0: "Indonesia is インドネシア, a longer word. インド is India.",
          2: "Ireland is アイルランド. インド is India."
        },
        correct: "インド is India." },
      { id: "vocab-oosutorariajin", type: "meaning", prompt: "At the beach, a surfer introduces herself: ミアです。{オーストラリア[人|じん]}です. What is she telling you?",
        heard: "ミアです。オーストラリア[人|じん]です。", choices: ["She's Australian", "She's Austrian", "She's going to Australia"], answer: 0,
        feedback: {
          1: "Austrian is オーストリア[人|じん], without the ラ. She said オーストラリア[人|じん]: Australian.",
          2: "[人|じん] after a country says who she is, not where she's going: Australian."
        },
        correct: "オーストラリア + [人|じん] is an Australian." }
    ],
    use: {
      title: "Use it: stated nationalities",
      prompt: "Using their profiles, tell a new attendee Lin's and Minju's stated nationalities.",
      translation: "Lin is Chinese. Minju is South Korean.",
      tiles: ["リンさんは", "[中国人|ちゅうごくじん]です。", "ミンジュさんは", "[韓国人|かんこくじん]です。"],
      decoys: ["[中国|ちゅうごく]は", "[韓国|かんこく]は"],
      correct: "Each name with は, then the stated nationality with [人|じん] and です.",
      reply: "そうですか。[私|わたし]はカナダ[人|じん]です。",
      replyEn: "I see. I'm Canadian."
    },
    cards: {
      say: "vocab-chuugoku",
      sayNote: "China",
      meaning: "vocab-suweeden",
      meaningNote: "Sweden, not Switzerland"
    }
  };

  // ---- Unit 1 · Lesson 8 · Casual greetings and replies --------------------------

  const CASUAL = {
    minutes: 9,
    intro: "Handle a short chat with a close friend: a casual apology, a useful answer, and thanks for a real favour. Learn each one, hear it in its scene, rehearse its Anki cards, then check yourself and send the lesson to Anki.",
    // Taught as Lessons 1 and 2 are: the opening as a scene, then one phrase a
    // step with its picture, and Your turn played as Mai. The scenes feed the check.
    lead: [
      {
        "type": "scene",
        "title": "Start with a real moment",
        "time": "8:55",
        "place": "Outside the classroom",
        "picture": "classroom",
        "items": [
          {
            "label": "ケン · Ken",
            "ja": "{おはよう}！[今日|きょう]、テスト？",
            "romaji": "Ohayō! Kyō, tesuto?",
            "en": "Morning! Is the test today?"
          },
          {
            "label": "マイ · Mai",
            "mine": true,
            "ja": "おはよう。{ううん}、[明日|あした]。",
            "romaji": "Ohayō. Uun, ashita.",
            "en": "Morning. No, tomorrow."
          },
          {
            "label": "ケン · Ken",
            "ja": "{ああ}、そうか。[今日|きょう]は[田中|たなか][先生|せんせい]？",
            "romaji": "Ā, sō ka. Kyō wa Tanaka-sensei?",
            "en": "Oh, right. Is Ms Tanaka teaching today?"
          },
          {
            "label": "マイ · Mai",
            "mine": true,
            "ja": "{うん}。",
            "romaji": "Un.",
            "en": "Yeah."
          },
          {
            "label": "ケン · Ken, holding out his empty pencil case",
            "ja": "{ごめん}、ペン、おねがい。",
            "romaji": "Gomen, pen, onegai.",
            "en": "Sorry, could I have a pen?"
          },
          {
            "label": "マイ · Mai, handing him a pen",
            "mine": true,
            "ja": "うん、どうぞ。",
            "romaji": "Un, dōzo.",
            "en": "Sure, here you go."
          },
          {
            "label": "ケン · Ken",
            "ja": "{ありがとう}！",
            "romaji": "Arigatō!",
            "en": "Thanks!"
          },
          {
            "label": "マイ · Mai",
            "mine": true,
            "ja": "うん。",
            "romaji": "Un.",
            "en": "Sure."
          }
        ]
      },
      {
        "type": "text",
        "text": "Mai and Ken are friends now. Before class, Ken checks the test date and today's teacher, then asks for a pen. The test is tomorrow, and Ms Tanaka is teaching today: Mai corrects one fact with ううん and confirms the other with うん."
      },
      {
        "type": "tip",
        "title": "Conversation helpers",
        "text": "[今日|きょう] means today, [明日|あした] tomorrow, and テスト a test. [今日|きょう]は[田中|たなか][先生|せんせい]？ asks about today's teacher. おねがい is the casual request from おねがいします in Lesson 2: ペン、おねがい, \"a pen, please\". Learn it as one short request. ごめん can mean \"sorry to bother you\" before a small favour."
      },
      {
        "type": "tip",
        "title": "Casual speech is a relationship choice",
        "text": "Ken and Mai talk like this because they know each other well. Being the same age, or classmates, doesn't mean you must drop polite speech. When you're unsure, stay polite."
      },
      {
        "type": "list",
        "title": "By the end of this lesson you can",
        "items": [
          "Greet, apologise and thank a close friend casually: おはよう, ごめん, ありがとう.",
          "Answer with うん or ううん plus the right information, after listening to the question.",
          "Greet a friend after a long gap with [久|ひさ]しぶり, and part with じゃ、また.",
          "Recognise greeting and bow as words for the speech and the gesture."
        ]
      }
    ],
    sections: [
      {
        "title": "おはよう – Morning (casual)",
        "blocks": [
          {
            "type": "rule",
            "text": "The casual good morning, for friends and family."
          },
          {
            "type": "phrase",
            "id": "vocab-ohayou",
            "romaji": "ohayō",
            "tags": [
              "Greeting",
              "Casual"
            ],
            "sounds": [
              [
                "お",
                "o"
              ],
              [
                "は",
                "ha"
              ],
              [
                "よ",
                "yo"
              ],
              [
                "う",
                "(o)",
                true
              ]
            ],
            "explain": "To a teacher, おはようございます.",
            "soundNote": "Keep the long final vowel: ohayō.",
            "literal": "\"Early\": おはようございます without its polite ending.",
            "who": "Friends, family, flatmates.",
            "when": "In the morning. To a teacher, おはようございます.",
            "register": 0
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ケン · Ken, coming into class",
                "ja": "{おはよう}！",
                "en": "Morning!"
              },
              {
                "label": "マイ · Mai",
                "ja": "おはよう。",
                "en": "Morning."
              }
            ]
          },
          {
            "type": "tip",
            "title": "A nod, a bow, or a wave",
            "text": "A slight bow or nod often goes with a greeting. Match the situation and the people around you: there's no set angle to learn for this unit, and a friendly wave can fit a casual meeting too."
          }
        ]
      },
      {
        "title": "うん – Yeah",
        "blocks": [
          {
            "type": "rule",
            "text": "A casual yes, to friends."
          },
          {
            "type": "phrase",
            "id": "vocab-un",
            "romaji": "un",
            "tags": [
              "Yes",
              "Casual"
            ],
            "sounds": [
              [
                "う",
                "u"
              ],
              [
                "ん",
                "n",
                true
              ]
            ],
            "explain": "Said with a nod. The polite yes is はい.",
            "literal": "Yeah.",
            "who": "Friends and family.",
            "when": "A casual yes, with a nod. The polite yes is はい.",
            "register": 0,
            "picture": "nodding-woman"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ケン · Ken",
                "ja": "[今日|きょう]は[田中|たなか][先生|せんせい]？",
                "en": "Is Ms Tanaka teaching today?"
              },
              {
                "label": "マイ · Mai",
                "ja": "{うん}。",
                "en": "Yeah."
              }
            ]
          },
          {
            "type": "spot",
            "title": "Spot the mistake",
            "items": [
              {
                "wrong": "うん、そうです。",
                "meaning": "To your teacher: yes, that's right",
                "fix": "はい、そうです。",
                "why": "うん is the familiar style for close friends and family. With a teacher, はい fits the relationship."
              }
            ]
          },
          {
            "type": "tip",
            "title": "はい with a friend isn't a mistake",
            "text": "うん practises the familiar style here, but a polite はい to a friend isn't a grammar error. People mix polite and casual for emphasis, humour or a change of tone."
          },
          {
            "type": "check",
            "prompt": "Ken texts to ask if you're at school. You are. Answer casually.",
            "sentence": "ケン: [学校|がっこう]？\nYou: ＿＿、[学校|がっこう]。",
            "choices": [
              {
                "text": "うん"
              },
              {
                "text": "ううん",
                "feedback": "ううん is nope. You are at school, so it's うん."
              },
              {
                "text": "はい",
                "feedback": "はい has the right meaning, but it's more formal than the casual style you're texting in: うん."
              }
            ],
            "answer": 0,
            "correct": "うん, \"Yeah\", is the one for this moment."
          }
        ]
      },
      {
        "title": "ううん – Nope",
        "blocks": [
          {
            "type": "rule",
            "text": "A casual no, falling then rising, often with a shake of the head."
          },
          {
            "type": "phrase",
            "id": "vocab-uun-nope",
            "romaji": "uun",
            "tags": [
              "No",
              "Casual"
            ],
            "sounds": [
              [
                "う",
                "u"
              ],
              [
                "う",
                "u",
                true
              ],
              [
                "ん",
                "n"
              ]
            ],
            "explain": "The polite no is いいえ.",
            "soundNote": "It often sounds like a nasal んーん, not two clear u's: match the recording. うん is yes, and うーん is a thinking \"hmm\": timing and tone keep them apart.",
            "literal": "Nope.",
            "who": "Friends and family.",
            "when": "A casual no, falling then rising, with a shake of the head.",
            "register": 0
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ケン · Ken",
                "ja": "[今日|きょう]、テスト？",
                "en": "Is the test today?"
              },
              {
                "label": "マイ · Mai",
                "ja": "{ううん}、[明日|あした]。",
                "en": "No, tomorrow."
              }
            ]
          },
          {
            "type": "cards",
            "title": "Yes and no",
            "items": [
              {
                "eyebrow": "Yeah",
                "main": "うん",
                "sub": "Polite: はい",
                "tone": "info"
              },
              {
                "eyebrow": "Nope",
                "main": "ううん",
                "sub": "Polite: いいえ",
                "tone": "particle"
              }
            ]
          },
          {
            "type": "tip",
            "title": "Answer the question, then add the fact",
            "text": "Use full replies while you practise: うん、[今日|きょう] if the test is today, ううん、[明日|あした] if it's tomorrow. The information carries the answer, so listen to the question rather than saying ううん automatically."
          },
          {
            "type": "check",
            "prompt": "Ken guesses you're American. You're not. Answer casually.",
            "sentence": "ケン: マイ、アメリカ[人|じん]？\nYou: ＿＿、イギリス[人|じん]。",
            "choices": [
              {
                "text": "ううん"
              },
              {
                "text": "うん",
                "feedback": "うん is yeah. You're not American: ううん."
              },
              {
                "text": "いいえ",
                "feedback": "いいえ has the right meaning, but it's more formal than the casual style you use with Ken: ううん."
              }
            ],
            "answer": 0,
            "correct": "ううん, \"Nope\", is the one for this moment."
          }
        ]
      },
      {
        "title": "ごめん – Sorry (casual)",
        "blocks": [
          {
            "type": "rule",
            "text": "A quick sorry between friends."
          },
          {
            "type": "phrase",
            "id": "vocab-gomen",
            "romaji": "gomen",
            "tags": [
              "Apology",
              "Casual"
            ],
            "sounds": [
              [
                "ご",
                "go"
              ],
              [
                "め",
                "me"
              ],
              [
                "ん",
                "n"
              ]
            ],
            "explain": "ごめんなさい is a fuller apology. With a stranger or a teacher, すみません is often the practical choice.",
            "literal": "\"Pardon\": ごめんなさい cut short.",
            "who": "Friends and family.",
            "when": "A small slip with a friend.",
            "register": 0,
            "picture": "sorry-hands-together"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ケン · Ken, accidentally bumping Mai's desk",
                "ja": "あっ、{ごめん}。",
                "en": "Oh, sorry."
              },
              {
                "label": "マイ · Mai",
                "ja": "[大丈夫|だいじょうぶ]。",
                "en": "It's okay."
              }
            ]
          },
          {
            "type": "check",
            "prompt": "At a café you knock over your friend's drink. Say sorry, casually.",
            "sentence": "You: あっ、＿＿！",
            "choices": [
              {
                "text": "ごめん"
              },
              {
                "text": "ありがとう",
                "feedback": "ありがとう is thanks. You've spilt a drink: ごめん."
              },
              {
                "text": "しつれいします",
                "feedback": "しつれいします is for going into or leaving a room. To say sorry to a friend: ごめん."
              }
            ],
            "answer": 0,
            "correct": "ごめん, \"Sorry (casual)\", is the one for this moment.",
            "picture": "cafe-chat"
          }
        ]
      },
      {
        "title": "ありがとう – Thanks (casual)",
        "blocks": [
          {
            "type": "rule",
            "text": "Thanks between friends."
          },
          {
            "type": "phrase",
            "id": "vocab-arigatou",
            "romaji": "arigatō",
            "tags": [
              "Thanks",
              "Casual"
            ],
            "sounds": [
              [
                "あ",
                "a"
              ],
              [
                "り",
                "ri"
              ],
              [
                "が",
                "ga"
              ],
              [
                "と",
                "to"
              ],
              [
                "う",
                "(o)",
                true
              ]
            ],
            "explain": "To a teacher or stranger, ありがとうございます.",
            "soundNote": "とう is long: arigatō.",
            "literal": "\"It's rare\": ありがとうございます without its polite ending.",
            "who": "Friends and family.",
            "when": "Thanks between friends.",
            "register": 0
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "マイ · Mai, handing Ken a pen",
                "ja": "うん、どうぞ。",
                "en": "Sure, here you go."
              },
              {
                "label": "ケン · Ken",
                "ja": "{ありがとう}！",
                "en": "Thanks!"
              }
            ]
          },
          {
            "type": "cards",
            "title": "Polite, and familiar",
            "items": [
              {
                "eyebrow": "Good morning",
                "main": "おはよう",
                "sub": "Polite: おはようございます",
                "tone": "info"
              },
              {
                "eyebrow": "Thanks",
                "main": "ありがとう",
                "sub": "Polite: ありがとうございます",
                "tone": "particle"
              },
              {
                "eyebrow": "Sorry",
                "main": "ごめん",
                "sub": "Polite: ごめんなさい",
                "tone": "topic"
              }
            ]
          },
          {
            "type": "tip",
            "title": "A guide, not a conversion chart",
            "text": "These pairs fit the exchanges in this unit. They aren't a rule for every situation: すみません is often the practical apology with a stranger or teacher, and people mix styles. Learn to hear the contrast first."
          },
          {
            "type": "check",
            "prompt": "On your birthday, Yuki hands you a present. Thank her casually.",
            "sentence": "ユキ: はい、どうぞ。\nYou: わあ、＿＿！",
            "choices": [
              {
                "text": "ありがとう"
              },
              {
                "text": "ごめん",
                "feedback": "ごめん is sorry. You've been given a present: ありがとう."
              },
              {
                "text": "どういたしまして",
                "feedback": "どういたしまして answers thanks. You're the one thanking: ありがとう."
              }
            ],
            "answer": 0,
            "correct": "ありがとう, \"Thanks (casual)\", is the one for this moment."
          }
        ]
      },
      {
        "title": "[久|ひさ]しぶり – Long time no see",
        "blocks": [
          {
            "type": "rule",
            "text": "Greets someone you haven't seen for a while."
          },
          {
            "type": "phrase",
            "id": "vocab-hisashiburi",
            "romaji": "hisashiburi",
            "tags": [
              "Greeting"
            ],
            "sounds": [
              [
                "ひ",
                "hi"
              ],
              [
                "さ",
                "sa"
              ],
              [
                "し",
                "shi"
              ],
              [
                "ぶ",
                "bu"
              ],
              [
                "り",
                "ri"
              ]
            ],
            "explain": "It fits a longer gap than usual for the relationship; there's no fixed number of days. With someone you speak to politely, お[久|ひさ]しぶりです.",
            "soundNote": "Keep the word intact: ひ・さ・し・ぶ・り. Don't drop the first vowel on purpose; any natural devoicing varies by speaker.",
            "literal": "\"After a long time.\"",
            "who": "Friends; お[久|ひさ]しぶりです politely.",
            "when": "After a longer gap than usual: it depends on how often you normally meet.",
            "register": 0,
            "picture": "reunion"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ユキ · Yuki, months later",
                "ja": "マイ、{[久|ひさ]しぶり}！",
                "en": "Mai! It's been a while!"
              },
              {
                "label": "マイ · Mai",
                "ja": "[久|ひさ]しぶり！[元気|げんき]？",
                "en": "It has! How have you been?"
              },
              {
                "label": "ユキ · Yuki",
                "ja": "うん、[元気|げんき]。マイは？",
                "en": "Good. How about you?"
              },
              {
                "label": "マイ · Mai",
                "ja": "うん、[元気|げんき]。",
                "en": "Good, thanks."
              }
            ]
          }
        ]
      },
      {
        "title": "ああ – Ah, oh",
        "blocks": [
          {
            "type": "rule",
            "text": "Shows you've just noticed or remembered something: ああ、そう！"
          },
          {
            "type": "phrase",
            "id": "n5-aa",
            "romaji": "ā",
            "tags": [
              "Reaction"
            ],
            "sounds": [
              [
                "あ",
                "a"
              ],
              [
                "あ",
                "a",
                true
              ]
            ],
            "soundNote": "One long a: ā.",
            "literal": "Ah, oh.",
            "who": "Anyone.",
            "when": "Recognise it: when someone notices or remembers something.",
            "register": 0
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ケン · Ken, after Mai corrects the test date",
                "ja": "{ああ}、そうか。",
                "en": "Oh, right."
              }
            ]
          },
          {
            "type": "check",
            "listen": "ああ、そう！",
            "prompt": "You remind Ken it's Yuki's birthday. He says {ああ}、そう！ What does ああ show?",
            "choices": [
              {
                "text": "He's just remembered"
              },
              {
                "text": "He's saying no",
                "feedback": "No would be ううん. ああ is an oh: he's just remembered."
              },
              {
                "text": "He's apologising",
                "feedback": "Sorry would be ごめん. ああ shows he's just noticed or remembered."
              }
            ],
            "answer": 0,
            "correct": "ああ shows he's just noticed or remembered."
          }
        ]
      },
      {
        "title": "じゃ – Well then",
        "blocks": [
          {
            "type": "rule",
            "text": "Starts a casual goodbye or a move on: じゃ、また."
          },
          {
            "type": "phrase",
            "id": "n5-ja",
            "romaji": "ja",
            "tags": [
              "Goodbye",
              "Casual"
            ],
            "sounds": [
              [
                "じゃ",
                "ja"
              ]
            ],
            "explain": "It's the casual では, as in では、また.",
            "literal": "Well then: the casual では.",
            "who": "Friends.",
            "when": "To start a goodbye or move on: じゃ、また.",
            "register": 0
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "ユキ · Yuki",
                "ja": "{じゃ}、またね。",
                "en": "Well, see you."
              },
              {
                "label": "マイ · Mai",
                "ja": "またね。",
                "en": "See you."
              }
            ]
          },
          {
            "type": "cards",
            "title": "Two goodbyes",
            "items": [
              {
                "eyebrow": "Everyday",
                "main": "では、また",
                "sub": "Lesson 2",
                "tone": "info"
              },
              {
                "eyebrow": "With friends",
                "main": "じゃ、また",
                "sub": "Or じゃあ、また, またね",
                "tone": "particle"
              }
            ]
          }
        ]
      },
      {
        "title": "[挨拶|あいさつ] – Greeting",
        "blocks": [
          {
            "type": "rule",
            "text": "A greeting: おはよう, こんにちは and the rest."
          },
          {
            "type": "phrase",
            "id": "vocab-aisatsu",
            "romaji": "aisatsu",
            "tags": [
              "Noun"
            ],
            "sounds": [
              [
                "あ",
                "a"
              ],
              [
                "い",
                "i"
              ],
              [
                "さ",
                "sa"
              ],
              [
                "つ",
                "tsu"
              ]
            ],
            "explain": "A textbook heading [挨拶|あいさつ] introduces expressions like おはようございます; on an event programme it's a short greeting speech. You don't call out [挨拶|あいさつ] to greet someone.",
            "literal": "Greeting: and a short speech at an event.",
            "who": "Anyone.",
            "when": "Recognise it, as a chapter or event title.",
            "registerText": "Neutral: fine in casual and polite sentences alike.",
            "picture": "head-teacher-speech"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "A textbook heading",
                "ja": "{[挨拶|あいさつ]}",
                "en": "Greetings"
              },
              {
                "label": "An event programme",
                "ja": "[先生|せんせい]の{[挨拶|あいさつ]}",
                "en": "A greeting from the teacher (a short speech)"
              }
            ]
          },
          {
            "type": "check",
            "sentence": "{[挨拶|あいさつ]}",
            "prompt": "Your textbook's next chapter is called {[挨拶|あいさつ]}. What will it teach?",
            "choices": [
              {
                "text": "Numbers",
                "feedback": "Numbers come in Unit 3. [挨拶|あいさつ] means greetings."
              },
              {
                "text": "Countries",
                "feedback": "Countries were Lessons 5 to 7. [挨拶|あいさつ] means greetings."
              },
              {
                "text": "Greetings"
              }
            ],
            "answer": 2,
            "correct": "[挨拶|あいさつ] are greetings."
          }
        ]
      },
      {
        "title": "お[辞儀|じぎ] – Bow",
        "blocks": [
          {
            "type": "rule",
            "text": "A bow."
          },
          {
            "type": "phrase",
            "id": "vocab-ojigi",
            "romaji": "o-jigi",
            "tags": [
              "Noun"
            ],
            "sounds": [
              [
                "お",
                "o"
              ],
              [
                "じ",
                "ji"
              ],
              [
                "ぎ",
                "gi"
              ]
            ],
            "explain": "It names the gesture rather than being something you say. A slight bow or nod often goes with a greeting or thanks.",
            "literal": "Bow.",
            "who": "Anyone.",
            "when": "Recognise it: the word for a bow.",
            "registerText": "Neutral: fine in casual and polite sentences alike.",
            "picture": "bow"
          },
          {
            "type": "examples",
            "items": [
              {
                "label": "Caption under a picture of someone bowing",
                "ja": "{お[辞儀|じぎ]}",
                "en": "A bow"
              }
            ]
          },
          {
            "type": "check",
            "listen": "お[辞儀|じぎ]。",
            "prompt": "A picture in your textbook is labelled {お[辞儀|じぎ]}. What does the picture show?",
            "choices": [
              {
                "text": "A handshake",
                "feedback": "Handshakes aren't usual in a Japanese greeting. お[辞儀|じぎ] is a bow."
              },
              {
                "text": "A bow"
              },
              {
                "text": "A wave",
                "feedback": "A wave isn't お[辞儀|じぎ]. The label names a bow."
              }
            ],
            "answer": 1,
            "correct": "お[辞儀|じぎ] is a bow."
          }
        ]
      },
      {
        "title": "Your turn: getting ready for class",
        "blocks": [
          {
            "type": "rule",
            "text": "The test is tomorrow, Ms Tanaka is teaching today, and you have a spare pen. Answer Ken, then pass him the pen when he asks."
          },
          {
            "type": "text",
            "text": "Choose each of your lines, then say them out loud."
          },
          {
            "type": "roleplay",
            "title": "Now you're Mai",
            "time": "8:55",
            "place": "Outside the classroom",
            "picture": "classroom",
            "items": [
              {
                "label": "ケン · Ken",
                "ja": "{おはよう}！[今日|きょう]、テスト？",
                "en": "Morning! Is the test today?"
              },
              {
                "label": "You, knowing the test is tomorrow",
                "mine": true,
                "en": "Morning. No, tomorrow.",
                "choices": [
                  {
                    "ja": "おはよう。{ううん}、[明日|あした]。"
                  },
                  {
                    "ja": "おはよう。{うん}、[明日|あした]。",
                    "feedback": "うん would agree that the test is today. Correct the date with ううん、[明日|あした]。"
                  },
                  {
                    "ja": "おはよう。うーん、[明日|あした]。",
                    "feedback": "うーん is a thinking \"hmm\". You know it is tomorrow, so answer ううん、[明日|あした]。"
                  }
                ]
              },
              {
                "label": "ケン · Ken",
                "ja": "{ああ}、そうか。[今日|きょう]は[田中|たなか][先生|せんせい]？",
                "en": "Oh, right. Is Ms Tanaka teaching today?"
              },
              {
                "label": "You, knowing Ms Tanaka is teaching today",
                "mine": true,
                "en": "Yeah.",
                "choices": [
                  {
                    "ja": "{うん}。"
                  },
                  {
                    "ja": "{ううん}。",
                    "feedback": "Ms Tanaka is teaching today. Confirm it with うん."
                  },
                  {
                    "ja": "ごめん。",
                    "feedback": "He is asking about the teacher. You have nothing to apologise for: answer うん."
                  }
                ]
              },
              {
                "label": "ケン · Ken, holding out his empty pencil case",
                "ja": "{ごめん}、ペン、おねがい。",
                "en": "Sorry, could I have a pen?"
              },
              {
                "label": "You, handing him your spare pen",
                "mine": true,
                "en": "Sure, here you go.",
                "choices": [
                  {
                    "ja": "うん、どうぞ。"
                  },
                  {
                    "ja": "ありがとう。",
                    "feedback": "Ken is asking to borrow a pen. Offer him yours with どうぞ; he will thank you."
                  },
                  {
                    "ja": "[明日|あした]。",
                    "feedback": "The pen is for now. Pass it over with どうぞ."
                  }
                ]
              },
              {
                "label": "ケン · Ken",
                "ja": "{ありがとう}！",
                "en": "Thanks!"
              },
              {
                "label": "You",
                "mine": true,
                "en": "Sure.",
                "choices": [
                  {
                    "ja": "うん。"
                  },
                  {
                    "ja": "どういたしまして。",
                    "en": "You're welcome.",
                    "alsoRight": true,
                    "note": "This also answers thanks. A simple うん is a lighter response in this chat."
                  },
                  {
                    "ja": "ごめん。",
                    "feedback": "He's thanking you for the pen. A light うん acknowledges his thanks."
                  }
                ]
              }
            ],
            "done": "Say your lines out loud, then replay the conversation with the test today: うん、[今日|きょう]。"
          },
          {
            "type": "tip",
            "title": "Why it works",
            "text": "ううん corrects the test date; うん confirms today's teacher. ペン、おねがい is a short request. どうぞ goes with handing over the pen, and the final うん lightly acknowledges his thanks."
          },
          {
            "type": "text",
            "text": "In the lesson check you'll build it again from pieces."
          }
        ]
      },
      {
        "title": "Rehearse your Anki cards",
        "blocks": [
          {
            "type": "rule",
            "text": "These are the cards Anki will give you. Try each one here first."
          },
          {
            "type": "recap",
            "title": "This lesson's phrases"
          },
          {
            "type": "text",
            "text": "A meaning card shows the Japanese: say what it means. A say-it card shows a situation: say the Japanese out loud before you look. Press Again if you hesitated, Good if it came straight away."
          },
          {
            "type": "rehearse"
          }
        ]
      }
    ],
    ankiGuide: ANKI_GUIDE,
    scenes: [
      {
        key: "gate",
        time: "8:55",
        title: "Getting ready for class",
        summary: "Ken checks the test date and today's teacher, then asks for a pen",
        lines: [
          {
            "who": "ケン",
            "ja": "{おはよう}！[今日|きょう]、テスト？",
            "en": "Morning! Is the test today?"
          },
          {
            "who": "You",
            "ja": "おはよう。{ううん}、[明日|あした]。",
            "en": "Morning. No, tomorrow."
          },
          {
            "who": "ケン",
            "ja": "{ああ}、そうか。[今日|きょう]は[田中|たなか][先生|せんせい]？",
            "en": "Oh, right. Is Ms Tanaka teaching today?"
          },
          {
            "who": "You",
            "ja": "{うん}。",
            "en": "Yeah."
          },
          {
            "who": "ケン",
            "ja": "{ごめん}、ペン、おねがい。",
            "en": "Sorry, could I have a pen?"
          },
          {
            "who": "You",
            "ja": "うん、どうぞ。",
            "en": "Sure, here you go."
          },
          {
            "who": "ケン",
            "ja": "{ありがとう}！",
            "en": "Thanks!"
          },
          {
            "who": "You",
            "ja": "うん。",
            "en": "Sure."
          }
        ],
        phrases: [
          { id: "vocab-ohayou", romaji: "ohayō", role: "say", meaning: "Morning (casual)",
            note: "The familiar good morning, for close friends and family. To a teacher, おはようございます." },
          { id: "vocab-un", romaji: "un", role: "say", meaning: "Yeah",
            note: "A familiar yes. The polite yes is はい, which isn't wrong with a friend." },
          { id: "vocab-uun-nope", romaji: "uun", role: "say", meaning: "Nope",
            note: "A familiar no, often a nasal んーん. Add the right fact: ううん、[明日|あした]." },
          { id: "vocab-gomen", romaji: "gomen", role: "say", meaning: "Sorry (casual)",
            note: "A quick sorry to a friend. ごめんなさい is fuller; with strangers, すみません." },
          { id: "vocab-arigatou", romaji: "arigatō", role: "say", meaning: "Thanks (casual)",
            note: "Thanks to a friend for a real favour. To a teacher or stranger, ありがとうございます." },
          { id: "n5-aa", romaji: "ā", role: "recognise", meaning: "Ah, oh",
            note: "An \"oh\" of recognition, shaped by tone: ああ、そうか, oh, right." }
        ]
      },
      {
        key: "station",
        time: "",
        title: "Catching up",
        summary: "Mai and Yuki stop for a chat after months apart",
        lines: [
          {
            "context": "Months later · A chance meeting outside a café",
            "who": "ユキ",
            "ja": "マイ、{[久|ひさ]しぶり}！",
            "en": "Mai! It's been a while!"
          },
          {
            "who": "You",
            "ja": "[久|ひさ]しぶり！[元気|げんき]？",
            "en": "It has! How have you been?"
          },
          {
            "who": "ユキ",
            "ja": "うん、[元気|げんき]。マイは？",
            "en": "Good. How about you?"
          },
          {
            "who": "You",
            "ja": "うん、[元気|げんき]。",
            "en": "Good, thanks."
          },
          {
            "narration": "They catch up for a while. When it is time to go, Yuki says goodbye."
          },
          {
            "who": "ユキ",
            "ja": "{じゃ}、またね。",
            "en": "Well, see you."
          },
          {
            "who": "You",
            "ja": "またね。",
            "en": "See you."
          }
        ],
        phrases: [
          { id: "vocab-hisashiburi", romaji: "hisashiburi", role: "say", meaning: "Long time no see",
            note: "After a longer gap than usual for the relationship. Politely: お[久|ひさ]しぶりです." },
          { id: "n5-ja", romaji: "ja", role: "say", meaning: "Well then",
            note: "Starts a casual parting: じゃ、また, じゃ、またね. The casual では." }
        ]
      },
      {
        key: "culture",
        time: "11:00",
        title: "Words for greetings and bows",
        summary: "A textbook heading, an event programme, and a bow",
        lines: [
          {
            "who": "Textbook",
            "ja": "{[挨拶|あいさつ]}",
            "en": "Greetings"
          },
          {
            "who": "Programme",
            "ja": "[先生|せんせい]の[挨拶|あいさつ]",
            "en": "Welcome speech by the teacher"
          },
          {
            "narration": "A picture beside the programme shows the teacher bowing before her speech. The caption names the gesture."
          },
          {
            "who": "Caption",
            "ja": "{お[辞儀|じぎ]}",
            "en": "A bow"
          }
        ],
        phrases: [
          { id: "vocab-aisatsu", romaji: "aisatsu", role: "recognise", meaning: "Greeting",
            note: "A greeting, or at an event a short greeting speech. Not something you call out." },
          { id: "vocab-ojigi", romaji: "o-jigi", role: "recognise", meaning: "Bow",
            note: "The word for a bow: it names the gesture, not a spoken greeting." }
        ]
      }
    ],
    check: [
      { id: "vocab-un", type: "gap", situation: "Yuki asks if today's class is Japanese. It is. Answer casually.",
        context: "The corridor · Today's class", lines: [{ who: "ユキ", ja: "[今日|きょう]、[日本語|にほんご]？" }, { who: "You", ja: "{_}、[日本語|にほんご]。" }],
        en: "Japanese today? — Yeah, Japanese.", choices: ["vocab-un", "vocab-uun-nope", "n5-hai"],
        feedback: {
          "vocab-uun-nope": "ううん is nope, but it is Japanese today: うん.",
          "n5-hai": "はい is right in meaning, but with a friend it sounds stiff: うん."
        } },
      { id: "vocab-uun-nope", type: "gap", situation: "Your friend asks whether the test is today. It's tomorrow. Answer casually.",
        context: "Before class · The test date", lines: [{ who: "ケン", ja: "[今日|きょう]、テスト？" }, { who: "You", ja: "{_}、[明日|あした]。" }],
        en: "Is the test today? — No, tomorrow.", choices: ["vocab-uun-nope", "vocab-un", "n5-iie"],
        feedback: {
          "vocab-un": "うん would agree it's today. It's tomorrow: ううん.",
          "n5-iie": "いいえ is right in meaning, but it's too stiff with a friend: ううん."
        } },
      { id: "vocab-gomen", type: "gap", situation: "You accidentally bump your friend's desk. Apologise casually.",
        context: "Before class · A small accident", lines: [{ who: "You", ja: "あっ、{_}。" }],
        en: "Oh, sorry.", choices: ["vocab-gomen", "vocab-arigatou", "vocab-shitsurei-shimasu"],
        feedback: {
          "vocab-arigatou": "ありがとう thanks someone. You bumped her desk, so say ごめん.",
          "vocab-shitsurei-shimasu": "しつれいします is for going into or leaving a room. For a small accident with a friend, say ごめん."
        } },
      { id: "vocab-arigatou", type: "gap", situation: "A close friend lends you a pen. Thank them casually.",
        context: "Before class · A pen", lines: [{ who: "ユキ", ja: "はい、どうぞ。" }, { who: "You", ja: "{_}！" }],
        en: "Here you are. — Thanks!", choices: ["vocab-arigatou", "vocab-gomen", "vocab-douitashimashite"],
        feedback: {
          "vocab-gomen": "ごめん is sorry, but she's helping you: ありがとう.",
          "vocab-douitashimashite": "どういたしまして answers thanks. She's the one helping, so you thank her: ありがとう."
        } },
      { id: "vocab-ohayou", type: "say", situation: "Morning. Your flatmate walks into the kitchen. Greet them casually.",
        context: "7:30 · Your shared kitchen" },
      { id: "vocab-hisashiburi", type: "say", situation: "At the supermarket you meet a friend you haven't seen since last year. Greet them.",
        context: "The supermarket · A friend from last year" },
      { id: "n5-ja", type: "say", situation: "Lunch with Ken is over and you're heading off. Start a casual goodbye: \"Well then…\"",
        context: "After lunch · Leaving Ken" },
      { id: "n5-aa", type: "meaning", prompt: "You tell Ken the test is tomorrow, not today. He says {ああ}、そうか. What does ああ show?",
        heard: "ああ、そうか。", choices: ["He's taken in the correction", "He's saying no", "He's sorry"], answer: 0,
        feedback: {
          1: "No would be ううん. ああ is an oh: he's just taken it in.",
          2: "Sorry would be ごめん. ああ shows he's just taken it in."
        },
        correct: "ああ shows someone has just noticed or realised something." },
      { id: "vocab-aisatsu", type: "meaning", prompt: "At the school festival, the programme lists the head teacher's {[挨拶|あいさつ]} first. What is that?",
        choices: ["A short welcome speech", "A song", "A bow"], answer: 0,
        feedback: {
          1: "A song isn't [挨拶|あいさつ]. At an event, [挨拶|あいさつ] is a short greeting speech.",
          2: "A bow is お[辞儀|じぎ]. [挨拶|あいさつ] is the greeting itself: here, a short speech."
        },
        correct: "[挨拶|あいさつ]: a greeting, and at an event a short welcome speech." },
      { id: "vocab-ojigi", type: "meaning", prompt: "A guide to Japanese greetings labels a picture {お[辞儀|じぎ]}. What gesture does it show?",
        heard: "お[辞儀|じぎ]", choices: ["Shake hands", "Bow", "Wave"], answer: 1,
        feedback: {
          0: "A handshake isn't お[辞儀|じぎ]. The label names a bow.",
          2: "A wave isn't お[辞儀|じぎ]. The picture shows someone bowing."
        },
        correct: "お[辞儀|じぎ] is a bow." }
    ],
    use: {
      title: "Use it: hello and goodbye, casually",
      prompt: "You run into Ken, an old friend, greet him, and after a chat say goodbye. Put your casual lines in order.",
      translation: "Ken! Long time no see! (You chat for a while.) Well then, see you.",
      turns: [
        { label: "You, meeting Ken", count: 2, en: "Ken! Long time no see!" },
        { label: "You, after a chat", count: 2, en: "Well then, see you." }
      ],
      tiles: ["ケン！", "[久|ひさ]しぶり！", "じゃ、", "また。"],
      decoys: ["はじめまして。", "おはようございます。"],
      correct: "His name and [久|ひさ]しぶり to greet him, then じゃ、また to part.",
      reply: "うん、じゃ、また！",
      replyEn: "Yeah, see you!"
    },
    cards: {
      say: "vocab-hisashiburi",
      sayNote: "Long time no see",
      meaning: "vocab-ojigi",
      meaningNote: "A bow"
    }
  };

  // ---- Unit 1 test ---------------------------------------------------------------

  // The unit test's own questions: new situations, not the lesson checks',
  // mixing the unit's phrases so the wrong choices come from other lessons.
  // In the check formats (vocab-scene-lessons-data.js), grouped by the lesson
  // each answer is taught in: a test draws 20 from every lesson in turn.
  const TEST = Object.freeze({
    "first-sentences-greetings": [
      { id: "vocab-ohayou-gozaimasu", type: "gap", context: "7:45 · Your teacher arrives in class",
        lines: [{ who: "You", ja: "{_}。" }, { who: "[先生|せんせい]", ja: "おはようございます。" }], en: "Good morning.",
        choices: ["vocab-ohayou-gozaimasu", "vocab-konnichiwa", "vocab-ohayou"],
        feedback: {
          "vocab-konnichiwa": "こんにちは is the daytime hello. At 7:45 it's still the morning: おはようございます.",
          "vocab-ohayou": "おはよう on its own is for friends and family. To your teacher, say the whole おはようございます."
        } },
      { id: "vocab-konbanwa", type: "gap", context: "21:00 · Your neighbour at the corner shop",
        lines: [{ who: "You", ja: "{_}。" }, { who: "Neighbour", ja: "あ、こんばんは。" }], en: "Good evening.",
        choices: ["vocab-konbanwa", "vocab-konnichiwa", "vocab-dewa-mata"],
        feedback: {
          "vocab-konnichiwa": "こんにちは is for the daytime. At 21:00 it's dark: こんばんは.",
          "vocab-dewa-mata": "では、また is a goodbye. You've just met, so it's a hello: こんばんは."
        } },
      { id: "vocab-kochirakoso", type: "meaning", prompt: "You say よろしくおねがいします to Ken's mother. She smiles: {こちらこそ}、よろしくおねがいします. What does こちらこそ mean?",
        heard: "こちらこそ、よろしくおねがいします。", choices: ["Likewise", "Excuse me", "Goodbye"], answer: 0,
        feedback: {
          1: "Excuse me is すみません. こちらこそ hands your よろしく back to you: likewise.",
          2: "Goodbye would be では、また or さようなら. こちらこそ answers your よろしくおねがいします."
        },
        correct: "こちらこそ hands your よろしくおねがいします back: likewise, the pleasure is mine." },
      { id: "u1-introduce", type: "order", en: "I'm Mai. Nice to meet you.",
        tiles: ["はじめまして。", "マイです。", "よろしくおねがいします。"], decoys: ["こちらこそ。", "こんばんは。"] }
    ],
    "first-sentences-thanks-goodbyes": [
      { id: "vocab-sumimasen", type: "gap", context: "A busy train · Your stop is next",
        lines: [{ who: "You", ja: "あ、{_}。" }], en: "Oh, excuse me. (getting past someone)",
        choices: ["vocab-sumimasen", "vocab-arigatou-gozaimasu", "vocab-gomennasai"],
        feedback: {
          "vocab-arigatou-gozaimasu": "ありがとうございます thanks someone once they've helped. To get past a stranger, it's すみません.",
          "vocab-gomennasai": "ごめんなさい mainly apologises for something. To get someone's attention and ask to pass, すみません is the better choice here."
        } },
      { id: "vocab-douitashimashite", type: "gap", context: "The library · You found Yuki's pen",
        lines: [{ who: "ユキ", ja: "ありがとうございます！" }, { who: "You", ja: "{_}。" }], en: "You're welcome.",
        choices: ["vocab-douitashimashite", "vocab-kochirakoso", "n5-doumo"],
        feedback: {
          "vocab-kochirakoso": "こちらこそ returns the other person's feeling: likewise, or I should thank you, too. Here you're simply acknowledging thanks for a pen, so どういたしまして is the answer.",
          "n5-doumo": "どうも is a thanks of your own. Yuki thanked you: answer どういたしまして."
        } },
      { id: "vocab-ogenkide", type: "meaning", prompt: "At the airport, your host family waves you off for the last time: {お[元気|げんき]で}！ What are they saying?",
        choices: ["See you tomorrow", "Take care", "Welcome back"], answer: 1,
        feedback: {
          0: "You won't see them tomorrow: you're flying home. お[元気|げんき]で is for a long parting: take care.",
          2: "Welcome back greets someone who has returned. You're leaving: お[元気|げんき]で, take care."
        },
        correct: "お[元気|げんき]で wishes you well when you won't meet for a long time." }
    ],
    "vocab-meeting-people-core-02": [
      { id: "n5-san", type: "gap", context: "The corridor · Ken, your classmate",
        lines: [{ who: "You", ja: "ケン{_}、おはようございます。" }], en: "Good morning, Ken.",
        choices: ["n5-san", "sensei", "watashi"],
        feedback: {
          sensei: "[先生|せんせい] goes after a teacher's name. Ken is a classmate: ケンさん.",
          watashi: "[私|わたし] is I. After someone's name, it's さん: ケンさん."
        } },
      { id: "n5-donata", type: "gap", context: "Your flat · Someone knocks",
        lines: [{ who: "You", ja: "はい。{_}ですか。" }], en: "Yes? Who is it?",
        choices: ["n5-donata", "namae", "anata"],
        feedback: {
          namae: "[名前|なまえ] is a name. To ask who's at the door, it's どなたですか.",
          anata: "あなたですか would be \"is it you?\". To ask who, it's どなたですか."
        } },
      { id: "n5-watakushi", type: "meaning", prompt: "On the phone, a bank clerk begins: {わたくし}は[山田|やまだ]です. What does わたくし mean?",
        heard: "わたくしは[山田|やまだ]です。", choices: ["I, said formally", "You", "My teacher"], answer: 0,
        feedback: {
          1: "You is あなた. わたくし is the clerk herself: a formal I.",
          2: "A teacher is [先生|せんせい]. わたくし is the most formal way to say I."
        },
        correct: "わたくし is a very formal I: staff use it with customers." },
      { id: "u1-student", type: "order", en: "I'm Mai. I'm a student.",
        tiles: ["[私|わたし]は", "マイです。", "[学生|がくせい]です。"], decoys: ["マイさんです。", "[先生|せんせい]です。"] }
    ],
    "vocab-meeting-people-core-03": [
      { id: "vocab-shitsurei-shimasu", type: "gap", context: "The staff room · You knock and open the door",
        lines: [{ who: "You", ja: "{_}。" }, { who: "[先生|せんせい]", ja: "はい、どうぞ。" }], en: "Excuse me. (as you go in)",
        choices: ["vocab-shitsurei-shimasu", "vocab-shitsurei-shimashita", "vocab-sumimasen"],
        feedback: {
          "vocab-shitsurei-shimashita": "しつれいしました is for something you've just done. Going in, it's しつれいします.",
          "vocab-sumimasen": "You may hear すみません at a door too, but the conventional phrase as you go in is しつれいします."
        } },
      { id: "n5-iie", type: "gap", context: "Reception · You're mistaken for the new teacher",
        lines: [{ who: "Staff", ja: "[先生|せんせい]ですか。" }, { who: "You", ja: "{_}、[学生|がくせい]です。" }], en: "No, I'm a student.",
        choices: ["n5-iie", "n5-hai", "n5-sou"],
        feedback: {
          "n5-hai": "はい is yes. You aren't the teacher: いいえ.",
          "n5-sou": "そう agrees. You're saying no: いいえ."
        } },
      { id: "vocab-ie-no", type: "meaning", prompt: "You drop your bag against a shop assistant and say sorry. She smiles: {いえいえ}. What does she mean?",
        choices: ["It's fine, not at all", "No, go away", "Excuse me"], answer: 0,
        feedback: {
          1: "She's smiling: いえいえ waves off your sorry kindly, not you.",
          2: "Excuse me would be すみません. いえいえ answers your apology: it's fine."
        },
        correct: "いえいえ waves off an apology or a thank-you: not at all." },
      { id: "vocab-gomennasai", type: "gap", context: "Home · You broke your sister's mug",
        lines: [{ who: "You", ja: "{_}！" }], en: "I'm sorry!",
        choices: ["vocab-gomennasai", "vocab-shitsurei-shimasu", "n5-doumo"],
        feedback: {
          "vocab-shitsurei-shimasu": "しつれいします is for going into or leaving a room. To say sorry at home, ごめんなさい.",
          "n5-doumo": "どうも is a quick thanks. You're apologising: ごめんなさい."
        } }
    ],
    "vocab-meeting-people-core-04": [
      { id: "vocab-shusshin", type: "gap", context: "A party · A guest asks about you",
        lines: [{ who: "Guest", ja: "{_}は？" }, { who: "You", ja: "イギリスです。" }], en: "Where are you from?",
        choices: ["vocab-shusshin", "namae", "n5-gaikoku"],
        feedback: {
          namae: "[名前|なまえ]は？ asks your name. Your answer is a country: [出身|しゅっしん]は？",
          "n5-gaikoku": "[外国|がいこく] means abroad. To ask where you're from, [出身|しゅっしん]は？"
        } },
      { id: "nihon", type: "gap", context: "Abroad · A shop owner asks Yuki",
        lines: [{ who: "Owner", ja: "お[国|くに]は？" }, { who: "ユキ", ja: "{_}です。" }], en: "Japan.",
        choices: ["nihon", "nihongo", "vocab-nihonjin"],
        feedback: {
          nihongo: "[日本語|にほんご] is the language. Asked her country, Yuki says [日本|にほん].",
          "vocab-nihonjin": "[日本人|にほんじん] is a Japanese person. The country is [日本|にほん]."
        } },
      { id: "n5-gaikokujin", type: "meaning", prompt: "A form at the bank has a box to tick marked {[外国人|がいこくじん]}. Who ticks it?",
        choices: ["Foreign nationals", "Students", "Staff"], answer: 0,
        feedback: {
          1: "Students are [学生|がくせい]. [外国人|がいこくじん] is someone from another country.",
          2: "Bank staff wouldn't tick a customer's box. [外国人|がいこくじん] means a foreign national."
        },
        correct: "[外国人|がいこくじん] is a foreign national: anyone from abroad ticks it." }
    ],
    "vocab-meeting-people-core-05": [
      { id: "n5-eigo", type: "gap", context: "The language café · Ken points to Emma",
        lines: [{ who: "ケン", ja: "エマさんは{_}の[先生|せんせい]です。" }], en: "Emma is an English teacher.",
        choices: ["n5-eigo", "vocab-igirisujin", "nihongo"],
        feedback: {
          "vocab-igirisujin": "イギリス[人|じん] is a British person. The language is [英語|えいご].",
          nihongo: "[日本語|にほんご] is Japanese. Emma teaches English: [英語|えいご]."
        } },
      { id: "vocab-nihonjin", type: "gap", context: "Introductions · Yuki",
        lines: [{ who: "ユキ", ja: "[私|わたし]は{_}です。" }], en: "I'm Japanese.",
        choices: ["vocab-nihonjin", "nihongo", "nihon"],
        feedback: {
          nihongo: "[日本語|にほんご] is the language. A person is [日本人|にほんじん].",
          nihon: "[日本|にほん]です would answer where she's from. To state her nationality, it's [日本人|にほんじん]."
        } },
      { id: "u1-ken", type: "order", en: "Ken is American. He's in the Japanese class.",
        tiles: ["ケンさんは", "アメリカ[人|じん]です。", "[日本語|にほんご]の", "クラスです。"], decoys: ["アメリカ[語|ご]です。", "[日本人|にほんじん]の"] }
    ],
    "vocab-meeting-people-more-countries-and-nationalities": [
      { id: "vocab-doitsu", type: "gap", context: "The class list · Hanna, from Berlin",
        lines: [{ who: "[先生|せんせい]", ja: "ハンナさんの[出身|しゅっしん]は{_}です。" }], en: "Hanna is from Germany.",
        choices: ["vocab-doitsu", "vocab-kanada", "vocab-suweeden"],
        feedback: {
          "vocab-kanada": "カナダ is Canada. Berlin is in ドイツ.",
          "vocab-suweeden": "スウェーデン is Sweden. Berlin is in ドイツ."
        } },
      { id: "vocab-kankokujin", type: "gap", context: "The class list · Minju's nationality",
        lines: [{ who: "[先生|せんせい]", ja: "ミンジュさんは{_}です。" }], en: "Minju is South Korean.",
        choices: ["vocab-kankokujin", "vocab-kankoku", "vocab-chuugokujin"],
        feedback: {
          "vocab-kankoku": "[韓国|かんこく] is the country. A person is [韓国人|かんこくじん].",
          "vocab-chuugokujin": "[中国人|ちゅうごくじん] would say she's Chinese. South Korean is [韓国人|かんこくじん]."
        } },
      { id: "vocab-oosutoraria", type: "meaning", prompt: "Jack points to Sydney on the map: {オーストラリア}です. Which country is he naming?",
        heard: "オーストラリアです。", choices: ["Austria", "Australia", "Argentina"], answer: 1,
        feedback: {
          0: "Austria is オーストリア, without the ラ. Sydney is in Australia.",
          2: "Argentina is アルゼンチン. オーストラリア is Australia."
        },
        correct: "オーストラリア is Australia. Austria is オーストリア." }
    ],
    "vocab-meeting-people-core-06": [
      { id: "vocab-hisashiburi", type: "gap", context: "15:00, a café · Ken, back after a year abroad",
        lines: [{ who: "You", ja: "ケン！{_}！" }], en: "Ken! Long time no see!",
        choices: ["vocab-hisashiburi", "vocab-ohayou", "vocab-hajimemashite"],
        feedback: {
          "vocab-ohayou": "It's the afternoon, and おはよう is a morning greeting. After a year apart, it's [久|ひさ]しぶり.",
          "vocab-hajimemashite": "はじめまして is only for a first meeting. You know Ken: [久|ひさ]しぶり."
        } },
      { id: "vocab-un", type: "gap", context: "A text from Ken · About the test",
        lines: [{ who: "ケン", ja: "テスト、[今日|きょう]？" }, { who: "You", ja: "{_}、[今日|きょう]。" }], en: "Yeah, today.",
        choices: ["vocab-un", "vocab-uun-nope", "n5-hai"],
        feedback: {
          "vocab-uun-nope": "ううん is nope. The test is today, so it's うん.",
          "n5-hai": "はい has the right meaning, but it's more formal than the casual style you're texting in: うん."
        } },
      { id: "u1-casual", type: "order", en: "Thanks! Well then, see you. (to a friend)",
        tiles: ["ありがとう！", "じゃ、", "また。"], decoys: ["さようなら。", "どういたしまして。"] }
    ]
  });

  return Object.freeze({
    unit: 1,
    // The unit test's own questions, by lesson.
    TEST,
    LESSONS: Object.freeze({
      "first-sentences-greetings": HELLOS,
      "first-sentences-thanks-goodbyes": THANKS,
      "vocab-meeting-people-core-02": NAMES,
      "vocab-meeting-people-core-03": REPLIES,
      "vocab-meeting-people-core-04": COUNTRIES,
      "vocab-meeting-people-core-05": LANGUAGES,
      "vocab-meeting-people-more-countries-and-nationalities": MORE_COUNTRIES,
      "vocab-meeting-people-core-06": CASUAL
    })
  });
});
