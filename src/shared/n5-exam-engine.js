(function exposeN5ExamEngine(root, factory) {
  const lessons = typeof module === "object" && module.exports
    ? require("./grammar-lessons-engine.js")
    : root.GrammarLessonsEngine;
  const api = factory(lessons);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.N5ExamEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createN5ExamEngine(lessons) {
  "use strict";

  if (!lessons?.parseMarkup) throw new Error("The N5 exam needs the grammar lessons engine.");

  // The Skoura N5 practice test, shaped like the JLPT N5: three timed sections, the official question types and
  // counts since the December 2020 test, the official instructions, and the
  // JLPT's pass marks with Skoura's published conversion to points.
  //
  // Japanese is written in the lessons markup: "[漢字|かんじ]" is a word with
  // its reading and "{...}" the underlined part. Every kanji in the data has
  // its reading, so readings can be checked; the vocabulary section is drawn
  // without furigana, as on the real paper, because it tests readings. The one
  // exception is a kanji spelling offered as a choice in もんだい２ (表記):
  // it is written bare, because a wrong spelling has no reading.

  const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const KANJI = /[㐀-䶿一-鿿豈-﫿々]/u;
  const STORAGE_VERSION = 1;

  // Sections in the order they are sat. Times in seconds.
  const SECTIONS = Object.freeze([
    Object.freeze({
      id: "vocabulary",
      title: "[言語|げんご][知識|ちしき]（[文字|もじ]・[語彙|ごい]）",
      english: "Language knowledge (vocabulary)",
      seconds: 20 * 60,
      furigana: false
    }),
    Object.freeze({
      id: "grammar-reading",
      title: "[言語|げんご][知識|ちしき]（[文法|ぶんぽう]）・[読解|どっかい]",
      english: "Language knowledge (grammar) and reading",
      seconds: 40 * 60,
      furigana: true
    }),
    Object.freeze({
      id: "listening",
      title: "[聴解|ちょうかい]",
      english: "Listening",
      seconds: 30 * 60,
      furigana: true
    })
  ]);

  // Every もんだい: its section, kind, official count, choices per question,
  // the instruction exactly as on the official N5 sample paper, and an English
  // line. Numbers run on through a section; listening numbers each もんだい
  // from 1 (１ばん, ２ばん …).
  const MONDAI = Object.freeze([
    Object.freeze({
      id: "kanji-reading", section: "vocabulary", number: 1, count: 7, choices: 4,
      name: "漢字読み", english: "Kanji reading",
      instruction: "{＿＿＿}の ことばは どう よみますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。",
      help: "How is the underlined word read? Choose the best answer."
    }),
    Object.freeze({
      id: "orthography", section: "vocabulary", number: 2, count: 5, choices: 4,
      name: "表記", english: "Orthography",
      instruction: "{＿＿＿}の ことばは どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。",
      help: "How is the underlined word written? Choose the best answer."
    }),
    Object.freeze({
      id: "context", section: "vocabulary", number: 3, count: 6, choices: 4,
      name: "文脈規定", english: "Words in context",
      instruction: "（　　）に なにを いれますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。",
      help: "What goes in the gap? Choose the best answer."
    }),
    Object.freeze({
      id: "paraphrase", section: "vocabulary", number: 4, count: 3, choices: 4,
      name: "言い換え類義", english: "Paraphrases",
      instruction: "{＿＿＿}の ぶんと だいたい おなじ いみの ぶんが あります。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。",
      help: "Which sentence means about the same as the underlined one?"
    }),
    Object.freeze({
      id: "grammar-form", section: "grammar-reading", number: 1, count: 9, choices: 4,
      name: "文法形式の判断", english: "Grammar form",
      instruction: "（　　）に [何|なに]を [入|い]れますか。１・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
      help: "What goes in the gap? Choose the best answer."
    }),
    Object.freeze({
      id: "sentence-order", section: "grammar-reading", number: 2, count: 4, choices: 4,
      name: "文の組み立て", english: "Sentence order",
      instruction: "{＿★＿}に [入|はい]る ものは どれですか。１・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
      help: "Put the pieces in order. Which one lands on the ★?"
    }),
    Object.freeze({
      id: "text-grammar", grouped: true, section: "grammar-reading", number: 3, count: 4, choices: 4,
      name: "文章の文法", english: "Text grammar",
      instruction: "〈14〉 から 〈17〉 に [何|なに]を [入|い]れますか。１・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
      help: "Read the text, then choose what goes in each numbered gap."
    }),
    Object.freeze({
      id: "short-passage", grouped: true, section: "grammar-reading", number: 4, count: 2, choices: 4,
      name: "内容理解（短文）", english: "Short passages",
      instruction: "つぎの ぶんを [読|よ]んで しつもんに こたえて ください。こたえは １・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
      help: "Read each text and answer its question."
    }),
    Object.freeze({
      id: "mid-passage", grouped: true, section: "grammar-reading", number: 5, count: 2, choices: 4,
      name: "内容理解（中文）", english: "Mid-size passage",
      instruction: "つぎの ぶんを [読|よ]んで しつもんに こたえて ください。こたえは １・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
      help: "Read the text and answer the questions."
    }),
    Object.freeze({
      id: "information", grouped: true, section: "grammar-reading", number: 6, count: 1, choices: 4,
      name: "情報検索", english: "Finding information",
      instruction: null, // Each paper names its own material (see validation).
      help: "Read the text and the information, then answer the question."
    }),
    Object.freeze({
      id: "task", section: "listening", number: 1, count: 7, choices: 4,
      name: "課題理解", english: "Task-based listening",
      instruction: "もんだい１では はじめに、しつもんを きいて ください。それから はなしを きいて、もんだいようしの １から４の なかから、ただしい こたえを ひとつ えらんで ください。",
      help: "Hear the question, then the talk, and choose the right answer."
    }),
    Object.freeze({
      id: "key-point", section: "listening", number: 2, count: 6, choices: 4,
      name: "ポイント理解", english: "Listening for key points",
      instruction: "もんだい２では はじめに、しつもんを きいて ください。それから はなしを きいて、もんだいようしの １から４の なかから、ただしい こたえを ひとつ えらんで ください。",
      help: "Hear the question, then the talk, and choose the right answer."
    }),
    Object.freeze({
      id: "expression", section: "listening", number: 3, count: 5, choices: 3,
      name: "発話表現", english: "What to say",
      instruction: "もんだい３では、えを みながら しつもんを きいて ください。それから、ただしい こたえを １から３の なかから ひとつ えらんで ください。",
      help: "Look at the picture and hear the situation. Which is the right thing for that person to say?"
    }),
    Object.freeze({
      id: "response", section: "listening", number: 4, count: 6, choices: 3,
      name: "即時応答", english: "Quick response",
      instruction: "もんだい４には、えなどが ありません。ぶんを きいて、１から３の なかから ただしい こたえを ひとつ えらんで ください。",
      help: "Hear one line and choose the right reply."
    })
  ]);

  const sectionById = (id) => SECTIONS.find((section) => section.id === id) || null;
  const mondaiById = (id) => MONDAI.find((mondai) => mondai.id === id) || null;
  const mondaiOf = (sectionId) => MONDAI.filter((mondai) => mondai.section === sectionId);
  const questionCount = (sectionId) => mondaiOf(sectionId).reduce((sum, mondai) => sum + mondai.count, 0);

  // ---- Scoring (spec section 5) ----------------------------------------------

  // Points per scoring section, the JLPT N5's ranges and pass marks.
  const SCORING = Object.freeze({
    knowledge: Object.freeze({ sections: Object.freeze(["vocabulary", "grammar-reading"]), points: 120, minimum: 38 }),
    listening: Object.freeze({ sections: Object.freeze(["listening"]), points: 60, minimum: 19 })
  });
  const TOTAL_POINTS = 180;
  const PASS_TOTAL = 80;
  const DISTINCTION_TOTAL = 162;

  // Equal points per question, rounded half up: round(120 × correct / 43).
  function points(correct, total, range) {
    if (!total) return 0;
    return Math.floor((range * correct) / total + 0.5);
  }

  // The JLPT's reference information: Ａ 67% or more, Ｂ 34% to under 67%,
  // Ｃ under 34%. Compared in whole numbers so 14 of 21 (66.67%) is Ｂ.
  function grade(correct, total) {
    if (!total) return null;
    if (correct * 100 >= 67 * total) return "A";
    if (correct * 100 >= 34 * total) return "B";
    return "C";
  }

  // rows: [{ mondai, correct }] for every question that counts. A section
  // that was not sat makes the sitting a fail with no scores, as on the JLPT.
  function scoreSitting(rows, { sat = SECTIONS.map((section) => section.id) } = {}) {
    const missing = SECTIONS.map((section) => section.id).filter((id) => !sat.includes(id));
    const tally = (filter) => {
      const list = rows.filter(filter);
      return { correct: list.filter((row) => row.correct).length, total: list.length };
    };
    const areas = {
      vocabulary: tally((row) => mondaiById(row.mondai)?.section === "vocabulary"),
      grammar: tally((row) => ["grammar-form", "sentence-order", "text-grammar"].includes(row.mondai)),
      reading: tally((row) => ["short-passage", "mid-passage", "information"].includes(row.mondai)),
      listening: tally((row) => mondaiById(row.mondai)?.section === "listening")
    };
    const reference = {
      vocabulary: grade(areas.vocabulary.correct, areas.vocabulary.total),
      grammar: grade(areas.grammar.correct, areas.grammar.total),
      reading: grade(areas.reading.correct, areas.reading.total)
    };
    if (missing.length) return { complete: false, missing, areas, reference, passed: false, distinction: false, scores: null, total: null };
    const knowledgeRows = tally((row) => SCORING.knowledge.sections.includes(mondaiById(row.mondai)?.section));
    const knowledge = points(knowledgeRows.correct, knowledgeRows.total, SCORING.knowledge.points);
    const listening = points(areas.listening.correct, areas.listening.total, SCORING.listening.points);
    const total = knowledge + listening;
    const sectional = { knowledge: knowledge >= SCORING.knowledge.minimum, listening: listening >= SCORING.listening.minimum };
    const passed = total >= PASS_TOTAL && sectional.knowledge && sectional.listening;
    return {
      complete: true,
      missing,
      areas,
      reference,
      scores: { knowledge, listening },
      sectional,
      total,
      passed,
      distinction: passed && total >= DISTINCTION_TOTAL,
      // The JLPT shows CEFR A1 for an N5 pass (reading and listening only).
      cefr: passed ? "A1" : null
    };
  }

  // ---- Markup helpers ---------------------------------------------------------

  const plain = (markup) => lessons.plainText(String(markup ?? ""));
  const isText = (value) => typeof value === "string" && value.trim().length > 0;

  // The underlined part of a sentence, as written in the data.
  function underlined(markup) {
    const parsed = lessons.parseMarkup(markup);
    if (!parsed.ok) return null;
    const runs = parsed.runs.filter((run) => run.highlight);
    if (runs.length !== 1) return null;
    return runs[0].segments;
  }

  // The reading of some segments: { base, reading } gives its reading.
  const readingOf = (segments) => segments.map((segment) => (typeof segment === "string" ? segment : segment.reading)).join("");
  const writtenOf = (segments) => segments.map((segment) => (typeof segment === "string" ? segment : segment.base)).join("");

  // Kanji written outside furigana, for the vocabulary section's rule that a
  // sentence is kana except the tested word.
  function kanjiOutsideUnderline(markup) {
    const parsed = lessons.parseMarkup(markup);
    if (!parsed.ok) return [];
    return parsed.runs.filter((run) => !run.highlight)
      .flatMap((run) => run.segments)
      .filter((segment) => typeof segment !== "string")
      .map((segment) => segment.base);
  }

  // ---- Validation -------------------------------------------------------------

  function checkMarkup(errors, label, value) {
    if (!isText(value)) {
      errors.push(`${label} is missing`);
      return false;
    }
    const parsed = lessons.parseMarkup(value);
    if (!parsed.ok) {
      errors.push(`${label}: ${parsed.error}`);
      return false;
    }
    return true;
  }

  function checkChoices(errors, label, question, count, { bareKanji = false } = {}) {
    const choices = question?.choices;
    if (!Array.isArray(choices) || choices.length !== count) {
      errors.push(`${label} needs exactly ${count} choices`);
      return;
    }
    choices.forEach((choice, index) => {
      if (bareKanji) {
        if (!isText(choice) || /[[\]{}|]/.test(choice)) errors.push(`${label} choice ${index + 1} must be a plain spelling`);
      } else checkMarkup(errors, `${label} choice ${index + 1}`, choice);
    });
    const keys = choices.map((choice) => (bareKanji ? choice : plain(choice)));
    if (new Set(keys).size !== keys.length) errors.push(`${label} repeats a choice`);
    if (!Number.isInteger(question.answer) || question.answer < 0 || question.answer >= count) errors.push(`${label} answer must point at one of its choices`);
  }

  function checkCommon(errors, label, question) {
    if (!ID_PATTERN.test(String(question?.id))) errors.push(`${label} needs a lowercase id`);
    if (!isText(question?.explain)) errors.push(`${label} needs an English explanation`);
    else if (KANJI.test(lessons.plainText(question.explain)) && !lessons.parseMarkup(question.explain).ok) errors.push(`${label} explanation: kanji need furigana`);
  }

  const VALIDATORS = {
    "kanji-reading"(errors, label, question) {
      checkCommon(errors, label, question);
      if (!checkMarkup(errors, `${label} sentence`, question.sentence)) return;
      const word = underlined(question.sentence);
      if (!word) return errors.push(`${label} needs exactly one underlined word`);
      if (!word.some((segment) => typeof segment !== "string")) errors.push(`${label} underlined word must be written in kanji`);
      if (kanjiOutsideUnderline(question.sentence).length) errors.push(`${label} sentence must be kana apart from the underlined word`);
      checkChoices(errors, label, question, 4);
      if (Array.isArray(question.choices) && Number.isInteger(question.answer)) {
        if (plain(question.choices[question.answer]) !== readingOf(word)) errors.push(`${label} answer must be the underlined word's reading (${readingOf(word)})`);
        question.choices.forEach((choice, index) => { if (KANJI.test(plain(choice))) errors.push(`${label} choice ${index + 1} must be kana`); });
      }
    },
    orthography(errors, label, question) {
      checkCommon(errors, label, question);
      if (!checkMarkup(errors, `${label} sentence`, question.sentence)) return;
      const word = underlined(question.sentence);
      if (!word) return errors.push(`${label} needs exactly one underlined word`);
      if (word.some((segment) => typeof segment !== "string")) errors.push(`${label} underlined word must be written in hiragana`);
      if (kanjiOutsideUnderline(question.sentence).length) errors.push(`${label} sentence must be all kana`);
      if (!isText(question.reading) || question.reading !== writtenOf(word)) errors.push(`${label} reading must repeat the underlined word`);
      checkChoices(errors, label, question, 4, { bareKanji: true });
    },
    context(errors, label, question) {
      checkCommon(errors, label, question);
      if (!checkMarkup(errors, `${label} sentence`, question.sentence)) return;
      if (!plain(question.sentence).includes("（　　）")) errors.push(`${label} sentence needs a （　　） gap`);
      if (kanjiOutsideUnderline(question.sentence).length) errors.push(`${label} sentence must be all kana`);
      checkChoices(errors, label, question, 4);
      (question.choices || []).forEach((choice, index) => { if (KANJI.test(plain(choice))) errors.push(`${label} choice ${index + 1} must be kana`); });
    },
    paraphrase(errors, label, question) {
      checkCommon(errors, label, question);
      if (!checkMarkup(errors, `${label} sentence`, question.sentence)) return;
      const whole = underlined(question.sentence);
      if (!whole || writtenOf(whole) !== plain(question.sentence)) errors.push(`${label} underlines the whole sentence`);
      if (KANJI.test(plain(question.sentence))) errors.push(`${label} sentence must be all kana`);
      checkChoices(errors, label, question, 4);
      (question.choices || []).forEach((choice, index) => { if (KANJI.test(plain(choice))) errors.push(`${label} choice ${index + 1} must be kana`); });
    },
    // Grammar and reading: kanji with furigana everywhere, as on the paper.
    "grammar-form"(errors, label, question) {
      checkCommon(errors, label, question);
      checkPoints(errors, label, question);
      if (!checkMarkup(errors, `${label} sentence`, question.sentence)) return;
      if ((plain(question.sentence).match(/（　　）/g) || []).length !== 1) errors.push(`${label} sentence needs one （　　） gap`);
      checkChoices(errors, label, question, 4);
    },
    // Four pieces fill ＿＿ ＿＿ ★ ＿＿. `choices` are the pieces as printed
    // (1 to 4); `order` lists them in the one right order; the answer is the
    // piece on the ★, the third blank.
    "sentence-order"(errors, label, question) {
      checkCommon(errors, label, question);
      checkPoints(errors, label, question);
      if (!checkMarkup(errors, `${label} sentence`, question.sentence)) return;
      if ((plain(question.sentence).match(/＿＿ ＿＿ ★ ＿＿/g) || []).length !== 1) errors.push(`${label} sentence needs ＿＿ ＿＿ ★ ＿＿ once`);
      checkChoices(errors, label, question, 4);
      const order = question.order;
      if (!Array.isArray(order) || order.length !== 4 || [...order].sort().join() !== "0,1,2,3") errors.push(`${label} order must list the four pieces once each`);
      else {
        if (question.answer !== order[2]) errors.push(`${label} answer must be the piece on the ★ (the third blank)`);
        if (order.every((piece, index) => piece === index)) errors.push(`${label} must not print its pieces in the right order`);
        const squash = (text) => text.replace(/\s/g, "");
        if (isText(question.full) && squash(plain(question.full)) !== squash(plain(question.sentence).replace("＿＿ ＿＿ ★ ＿＿", order.map((index) => plain(question.choices[index])).join("")))) {
          errors.push(`${label} full sentence must be the sentence with the pieces in order`);
        }
      }
      if (!isText(question.full)) errors.push(`${label} needs its full sentence`);
    },
    task: validateTalk,
    "key-point": validateTalk,
    expression(errors, label, question) {
      checkCommon(errors, label, question);
      checkMarkup(errors, `${label} situation`, question.intro);
      checkMarkup(errors, `${label} question`, question.prompt);
      if (!isText(question.picture)) errors.push(`${label} needs its picture`);
      if (!SPEAKERS[question.speaker]) errors.push(`${label} needs the voice that says the choices`);
      checkChoices(errors, label, question, 3);
    },
    response(errors, label, question) {
      checkCommon(errors, label, question);
      checkLines(errors, label, question.lines);
      if (Array.isArray(question.lines) && question.lines.length !== 1) errors.push(`${label} has one line, then the replies`);
      if (!SPEAKERS[question.speaker] || question.speaker === question.lines?.[0]?.[0]) errors.push(`${label} needs a second voice for the replies`);
      checkChoices(errors, label, question, 3);
    },
    "text-grammar": validateGapText,
    "short-passage": validatePassage,
    "mid-passage": validatePassage,
    information: validateInformation
  };

  // ---- Listening ----------------------------------------------------------------
  // Who speaks: a narrator reads the instructions, the situations and the
  // questions; F and M are a woman and a man talking, F2 a second woman and
  // T a teacher. Each is one of the VOICEVOX voices Skoura already has
  // (src/main/voicevox.js), so every voice is credited as it already is.
  const NARRATOR = "female3";
  const SPEAKERS = Object.freeze({ F: "female", M: "male", F2: "female2", T: "male2" });
  // The VOICEVOX characters behind those voices, for the credit.
  const CHARACTERS = Object.freeze({ female3: "雨晴はう", female: "四国めたん", male: "玄野武宏", female2: "春日部つむぎ", male2: "青山龍星" });

  // Pauses in seconds, from the JLPT's own N5 sample audio (jlpt.jp/samples,
  // measured 1 Dec 2026): about 12 s to answer after a もんだい１ or ２
  // question, about 10 s after a もんだい３ question, and spoken choices
  // each about 2 s apart, their number about 1 s before them. The sample's
  // もんだい４ answer time could not be measured apart from what follows it,
  // so Skoura gives 8 s.
  const TIMING = Object.freeze({
    afterHeading: 1.5,
    afterNumber: 1.2,
    afterQuestion: 1.2,
    betweenLines: 0.6,
    beforeRepeat: 1.2,
    beforeChoice: 2,
    afterChoiceNumber: 1,
    answer: Object.freeze({ task: 12, "key-point": 12, expression: 10, response: 8 })
  });

  function checkLines(errors, label, lines) {
    if (!Array.isArray(lines) || !lines.length) {
      errors.push(`${label} needs its spoken lines`);
      return;
    }
    lines.forEach((line, index) => {
      if (!Array.isArray(line) || !SPEAKERS[line[0]]) errors.push(`${label} line ${index + 1} needs a speaker (${Object.keys(SPEAKERS).join(", ")})`);
      else checkMarkup(errors, `${label} line ${index + 1}`, line[1]);
    });
  }

  // もんだい１ and ２: a situation and a question, a talk, the question again.
  function validateTalk(errors, label, question) {
    checkCommon(errors, label, question);
    checkMarkup(errors, `${label} situation`, question.intro);
    checkMarkup(errors, `${label} question`, question.prompt);
    checkLines(errors, label, question.lines);
    checkChoices(errors, label, question, 4);
  }

  // What is said aloud: the reading of every word, so the voice can never
  // misread a kanji (八日 is ようか, not はちにち). Spaces between words
  // are for the eye only.
  function spoken(markup) {
    const parsed = lessons.parseMarkup(markup);
    if (!parsed.ok) return "";
    return parsed.runs.flatMap((run) => run.segments)
      .map((segment) => (typeof segment === "string" ? segment : segment.reading))
      .join("")
      .replace(/[\s　]+/g, "");
  }

  const SAID_NUMBERS = Object.freeze(["いちばん", "にばん", "さんばん", "よんばん", "ごばん", "ろくばん", "ななばん", "はちばん", "きゅうばん"]);
  const SAID_CHOICES = Object.freeze(["いち。", "に。", "さん。"]);

  // A listening question as the audio plays it: a list of { say, voice } and
  // { pause } steps, ending with the time to answer.
  // Each step names its part of the question, so the paper can show where
  // the audio is: "number", "question", "talk", "repeat", "line", "choices"
  // and "answer".
  function listeningScript(item) {
    const { question, mondai, number } = item;
    const steps = [];
    let part = "number";
    const say = (markup, voice = NARRATOR) => steps.push({ say: spoken(markup), voice, part });
    const pause = (seconds) => steps.push({ pause: seconds, part });
    say(SAID_NUMBERS[number - 1] || `${number}ばん`);
    pause(TIMING.afterNumber);
    part = "question";
    if (mondai === "task" || mondai === "key-point") {
      say(`${question.intro}${question.prompt}`);
      pause(TIMING.afterQuestion);
      part = "talk";
      question.lines.forEach(([who, line], index) => {
        if (index) pause(TIMING.betweenLines);
        say(line, SPEAKERS[who]);
      });
      pause(TIMING.beforeRepeat);
      part = "repeat";
      say(question.prompt);
    } else {
      if (mondai === "expression") say(`${question.intro}${question.prompt}`);
      else {
        part = "line";
        const [who, line] = question.lines[0];
        say(line, SPEAKERS[who]);
      }
      part = "choices";
      question.choices.forEach((choice, index) => {
        pause(TIMING.beforeChoice);
        say(SAID_CHOICES[index]);
        pause(TIMING.afterChoiceNumber);
        say(choice, SPEAKERS[question.speaker]);
      });
    }
    part = "answer";
    pause(TIMING.answer[mondai]);
    return steps;
  }

  // The parts of a listening question, in order, as the paper lists them.
  const PARTS = Object.freeze({
    task: Object.freeze(["question", "talk", "repeat", "answer"]),
    "key-point": Object.freeze(["question", "talk", "repeat", "answer"]),
    expression: Object.freeze(["question", "choices", "answer"]),
    response: Object.freeze(["line", "choices", "answer"])
  });

  // The pre-made clip for a spoken line (scripts/build-exam-audio.js):
  // a stable name from the voice and the words, FNV-1a, 32 bits in hex.
  function clipKey(voice, text) {
    let hash = 0x811c9dc5;
    const input = `${voice}|${text}`;
    for (let index = 0; index < input.length; index += 1) {
      hash ^= input.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return `${voice}-${hash.toString(16).padStart(8, "0")}`;
  }

  // The line the sound check says before the listening section.
  const SOUND_CHECK = Object.freeze({ say: "こんにちは。これはテストです。", voice: NARRATOR, part: "check" });

  // The heading and instruction read before a listening もんだい.
  function listeningIntro(mondai) {
    return [
      { say: spoken(`もんだい${"１２３４"[mondai.number - 1]}`), voice: NARRATOR, part: "instructions" },
      { pause: 1, part: "instructions" },
      { say: spoken(mondai.instruction), voice: NARRATOR, part: "instructions" },
      { pause: TIMING.afterHeading, part: "instructions" }
    ];
  }

  function checkPoints(errors, label, question) {
    if (!Array.isArray(question?.points) || !question.points.length) errors.push(`${label} needs the grammar points it tests`);
  }

  function checkGroupText(errors, label, group) {
    if (!ID_PATTERN.test(String(group?.id))) errors.push(`${label} needs a lowercase id`);
    checkMarkup(errors, `${label} situation line`, group?.intro);
    if (!Array.isArray(group?.words) || !group.words.length) errors.push(`${label} lists the words in its text`);
  }

  // A short text with numbered gaps 〈1〉 to 〈4〉, one question per gap.
  function validateGapText(errors, label, group) {
    checkGroupText(errors, label, group);
    if (!checkMarkup(errors, `${label} text`, group?.text)) return;
    const gaps = [...plain(group.text).matchAll(/〈(\d)〉/g)].map((match) => Number(match[1]));
    const questions = Array.isArray(group.questions) ? group.questions : [];
    if (gaps.join() !== questions.map((_, index) => index + 1).join()) errors.push(`${label} text must have gaps 〈1〉 to 〈${questions.length}〉 in order`);
    questions.forEach((question, index) => {
      checkCommon(errors, `${label} gap ${index + 1}`, question);
      checkPoints(errors, `${label} gap ${index + 1}`, question);
      checkChoices(errors, `${label} gap ${index + 1}`, question, 4);
    });
  }

  function checkQuestions(errors, label, group) {
    (Array.isArray(group?.questions) ? group.questions : []).forEach((question, index) => {
      const at = `${label} question ${index + 1}`;
      checkCommon(errors, at, question);
      checkMarkup(errors, `${at} prompt`, question.prompt);
      checkChoices(errors, at, question, 4);
    });
  }

  // A reading text: its situation line, the text, and its questions. Lengths
  // follow the official purposes: about 80 characters short, 250 mid.
  function validatePassage(errors, label, group) {
    checkGroupText(errors, label, group);
    if (!checkMarkup(errors, `${label} text`, group?.text)) return;
    const length = plain(group.text).replace(/\s/g, "").length;
    const target = label.includes("short-passage") ? 80 : 250;
    if (length < target * 0.75 || length > target * 1.25) errors.push(`${label} text is ${length} characters; aim for about ${target}`);
    checkQuestions(errors, label, group);
  }

  // Finding information: a situation text and a notice, menu or timetable
  // (a table), with the paper's own instruction naming it.
  function validateInformation(errors, label, group) {
    if (!ID_PATTERN.test(String(group?.id))) errors.push(`${label} needs a lowercase id`);
    if (!Array.isArray(group?.words) || !group.words.length) errors.push(`${label} lists the words in its text`);
    checkMarkup(errors, `${label} instruction`, group?.instruction);
    (group?.material?.notes || []).forEach((note, index) => checkMarkup(errors, `${label} note ${index + 1}`, note));
    checkMarkup(errors, `${label} text`, group?.text);
    const material = group?.material;
    if (!material || !isText(material.title) || !Array.isArray(material.columns) || !Array.isArray(material.rows) || !material.rows.length) {
      errors.push(`${label} needs its material: a title, columns and rows`);
    } else {
      checkMarkup(errors, `${label} material title`, material.title);
      material.columns.forEach((cell, index) => checkMarkup(errors, `${label} column ${index + 1}`, cell));
      material.rows.forEach((row, rowIndex) => {
        if (!Array.isArray(row) || row.length !== material.columns.length) errors.push(`${label} row ${rowIndex + 1} needs ${material.columns.length} cells`);
        else row.forEach((cell, index) => checkMarkup(errors, `${label} row ${rowIndex + 1} cell ${index + 1}`, cell));
      });
    }
    checkQuestions(errors, label, group);
  }

  // The questions of a もんだい: a list, or for a passage もんだい the
  // questions of each of its texts in turn.
  function questionsOf(mondai, list) {
    if (!Array.isArray(list)) return [];
    if (!mondai.grouped) return list.map((question) => ({ question, group: null }));
    return list.flatMap((group) => (Array.isArray(group?.questions) ? group.questions : []).map((question) => ({ question, group })));
  }

  // A paper: { id, title, sections: { [sectionId]: { [mondaiId]: [...] } } }.
  // A section may be missing while the paper is being written; a section that
  // is there must be complete.
  function validatePaper(paper) {
    const errors = [];
    if (!ID_PATTERN.test(String(paper?.id))) errors.push("a paper needs a lowercase id");
    if (!isText(paper?.title)) errors.push(`paper ${paper?.id} needs a title`);
    const ids = new Set();
    Object.entries(paper?.sections || {}).forEach(([sectionId, section]) => {
      if (!sectionById(sectionId)) return errors.push(`paper ${paper.id} has an unknown section "${sectionId}"`);
      mondaiOf(sectionId).forEach((mondai) => {
        const list = section?.[mondai.id];
        const label = `${paper.id} ${mondai.id}`;
        if (questionsOf(mondai, list).length !== mondai.count) {
          errors.push(`${label} needs ${mondai.count} questions`);
          return;
        }
        const validate = VALIDATORS[mondai.id];
        if (!validate) return errors.push(`${label}: this kind of question is not ready yet`);
        list.forEach((entry, index) => {
          validate(errors, `${label} ${index + 1}`, entry);
          const entryIds = mondai.grouped ? [entry?.id, ...(entry?.questions || []).map((question) => question?.id)] : [entry?.id];
          entryIds.forEach((id) => {
            if (ids.has(id)) errors.push(`${label} repeats the id ${id}`);
            ids.add(id);
          });
        });
      });
      Object.keys(section || {}).forEach((key) => {
        if (!mondaiOf(sectionId).some((mondai) => mondai.id === key)) errors.push(`paper ${paper.id} ${sectionId} has an unknown もんだい "${key}"`);
      });
    });
    return errors;
  }

  function loadPapers(data, { warn = () => {} } = {}) {
    return (Array.isArray(data?.PAPERS) ? data.PAPERS : []).filter((paper) => {
      const errors = validatePaper(paper);
      errors.forEach((error) => warn(error));
      return !errors.length;
    });
  }

  // The sections a paper has written so far.
  const readySections = (paper) => SECTIONS.filter((section) => paper?.sections?.[section.id]).map((section) => section.id);
  const isComplete = (paper) => readySections(paper).length === SECTIONS.length;

  // A section's questions in paper order, numbered as on the paper.
  function sectionItems(paper, sectionId) {
    const items = [];
    let number = 0;
    mondaiOf(sectionId).forEach((mondai) => {
      questionsOf(mondai, paper?.sections?.[sectionId]?.[mondai.id]).forEach(({ question, group }, index) => {
        number += 1;
        items.push({
          key: `${sectionId}:${question.id}`,
          section: sectionId,
          mondai: mondai.id,
          number: mondai.section === "listening" ? index + 1 : number,
          question,
          group,
          // A gap in a text: which gap, 1 to 4, of its group.
          gap: group && mondai.id === "text-grammar" ? group.questions.indexOf(question) + 1 : 0,
          answer: question.answer,
          choiceCount: mondai.choices
        });
      });
    });
    return items;
  }

  // answers: { [item.key]: choiceIndex }.
  function markSection(items, answers) {
    return items.map((item) => {
      const given = answers?.[item.key];
      const answered = Number.isInteger(given);
      return { item, given: answered ? given : null, correct: answered && given === item.answer };
    });
  }

  // ---- Progress ---------------------------------------------------------------
  // { version, attempts: [{ paperId, kind: "full" | sectionId, at, rows: [[mondai, correct]] }] }
  // Only the last 30 attempts are kept.

  function normaliseProgress(value) {
    const attempts = (Array.isArray(value?.attempts) ? value.attempts : [])
      .filter((attempt) => ID_PATTERN.test(String(attempt?.paperId)) && Number.isFinite(attempt?.at)
        && (attempt.kind === "full" || sectionById(attempt.kind))
        && Array.isArray(attempt.rows))
      .map((attempt) => ({
        paperId: attempt.paperId,
        kind: attempt.kind,
        at: attempt.at,
        rows: attempt.rows.filter((row) => Array.isArray(row) && mondaiById(row[0])).map((row) => [row[0], Boolean(row[1])])
      }))
      .slice(-30);
    return { version: STORAGE_VERSION, attempts };
  }

  function recordAttempt(progressValue, { paperId, kind, rows, now = Date.now() }) {
    const progress = normaliseProgress(progressValue);
    progress.attempts.push({ paperId, kind, at: now, rows: rows.map((row) => [row.item.mondai, Boolean(row.correct)]) });
    return normaliseProgress(progress);
  }

  const attemptsFor = (progressValue, paperId, kind) => normaliseProgress(progressValue).attempts
    .filter((attempt) => attempt.paperId === paperId && attempt.kind === kind);

  return {
    SECTIONS,
    MONDAI,
    SCORING,
    TOTAL_POINTS,
    PASS_TOTAL,
    DISTINCTION_TOTAL,
    STORAGE_VERSION,
    sectionById,
    mondaiById,
    mondaiOf,
    questionCount,
    points,
    grade,
    scoreSitting,
    underlined,
    readingOf,
    writtenOf,
    validatePaper,
    loadPapers,
    readySections,
    isComplete,
    sectionItems,
    markSection,
    NARRATOR,
    SPEAKERS,
    CHARACTERS,
    TIMING,
    spoken,
    listeningScript,
    PARTS,
    clipKey,
    SOUND_CHECK,
    listeningIntro,
    normaliseProgress,
    recordAttempt,
    attemptsFor
  };
});
