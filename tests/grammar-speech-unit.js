"use strict";

// What Grammar's listen buttons say, and how the reading check compares
// readings (src/shared/grammar-speech.js).
const assert = require("node:assert/strict");
const speech = require("../src/shared/grammar-speech");

// Spoken text keeps the written form; the reading comes from the furigana.
assert.equal(speech.spokenText("[私|わたし]{は}[学生|がくせい]です。"), "私は学生です。");
assert.equal(speech.readingOf("[私|わたし]{は}[学生|がくせい]です。"), "わたしはがくせいです。");
assert.equal(speech.spokenText("ねこ{が}います。"), "ねこがいます。");

// A dialogue speaks one line per speaker, without the labels.
const dialogue = "A: はじめまして。[私|わたし]{は}マイです。\nB: はじめまして。[学生|がくせい]です。";
assert.deepEqual(speech.speechLines(dialogue), [
  { speaker: "A", text: "はじめまして。私はマイです。", reading: "はじめまして。わたしはマイです。" },
  { speaker: "B", text: "はじめまして。学生です。", reading: "はじめまして。がくせいです。" }
]);
// Any speaker's label is taken out; the first speaker is A, the second B.
assert.deepEqual(speech.speechLines("C: はい。").map((line) => [line.speaker, line.text]), [["A", "はい。"]]);
assert.deepEqual(speech.speechLines("[田中|たなか]：おはよう。\n[店員|てんいん]さん: いらっしゃいませ。").map((line) => [line.speaker, line.text]),
  [["A", "おはよう。"], ["B", "いらっしゃいませ。"]], "name labels, furigana and all");
// Full-width colons, and a label in the middle of a line.
assert.deepEqual(speech.speechLines("Ａ：[雨|あめ]ですか。Ｂ：いいえ。").map((line) => [line.speaker, line.text]), [["A", "雨ですか。"], ["B", "いいえ。"]]);
assert.deepEqual(speech.speechLines("A: はい B: いいえ").map((line) => line.text), ["はい", "いいえ"]);
// A say line never says a label either.
assert.deepEqual(speech.speechLines("A: [何|なん]ですか。", ["A: なんですか。"]).map((line) => line.text), ["なんですか。"]);
// Exam dialogues: Ａ「...」 and Ｂ「...」, spaces between words dropped.
assert.deepEqual(speech.speechLines("Ａ「[山田|やまだ]さんは どこですか。」\nＢ「[図書館|としょかん]です。」"), [
  { speaker: "A", text: "山田さんはどこですか。", reading: "やまださんは どこですか。" },
  { speaker: "B", text: "図書館です。", reading: "としょかんです。" }
]);

// After an answer: the finished sentence for each kind of question.
assert.equal(speech.answerLine({ format: "fill", sentence: "[私|わたし]＿＿[学生|がくせい]です。", choices: [{ text: "を" }, { text: "は" }], answer: 1 }), "[私|わたし]は[学生|がくせい]です。");
assert.equal(speech.answerLine({ format: "choice", prompt: "How is は read?", choices: [{ text: "ha" }, { text: "wa" }], answer: 1 }), "", "an English answer is not spoken");
assert.equal(speech.answerLine({ format: "expression", prompt: "Say I'm a student.", choices: [{ text: "[学生|がくせい]です。" }], answer: 0 }), "[学生|がくせい]です。");
assert.equal(speech.answerLine({ type: "particle", sentence: "[私|わたし]＿＿[本|ほん]＿＿[読|よ]みます。", blanks: [{ answers: ["は"] }, { answers: ["を"] }] }), "[私|わたし]は[本|ほん]を[読|よ]みます。");
assert.equal(speech.answerLine({ type: "order", tiles: ["[私|わたし]は", "[学生|がくせい]です。"] }), "[私|わたし]は[学生|がくせい]です。");
assert.equal(speech.answerLine({ type: "fix", parts: ["[私|わたし]わ", "[学生|がくせい]です。"], wrong: 0, choices: [{ text: "[私|わたし]は" }], answer: 0 }), "[私|わたし]は[学生|がくせい]です。");

// Exam items: a gap filled, ★ pieces in order, a passage with its gaps filled.
assert.equal(speech.examLine("gap", { sentence: "７[時|じ]（　） [起|お]きます。", choices: ["で", "に"], answer: 1 }), "７[時|じ]に [起|お]きます。");
assert.equal(speech.examLine("star", { sentence: "[私|わたし]は ＿＿ ★ ＿＿ あります。", pieces: ["[日本|にほん]へ", "[行|い]った", "ことが"] }), "[私|わたし]は [日本|にほん]へ [行|い]った ことが あります。");
assert.equal(speech.examLine("passage", null, { text: "ケーキは おいしかったです。〈1〉、コーヒーは…", questions: [{ choices: ["だから", "でも"], answer: 1 }] }), "ケーキは おいしかったです。でも、コーヒーは…");

// A table's column of mistakes is never spoken; its correct column is.
const mistakes = { columns: ["Meaning", "Correct", "Common mistake"], rows: [{ cells: ["get up at seven", "７[時|じ]{に}おきます。", "７[時|じ]へおきます。"] }] };
assert.equal(speech.isSpokenTableCell(mistakes, mistakes.rows[0], 1), true);
assert.equal(speech.isSpokenTableCell(mistakes, mistakes.rows[0], 2), false);
// Nor is the answer to "Which sentence is NOT correct?", a broken sentence.
assert.equal(speech.answerLine({ format: "choice", prompt: "Which sentence is NOT correct Japanese?", choices: [{ text: "このは[高|たか]いです。" }], answer: 0 }), "");
assert.equal(speech.answerLine({ format: "choice", prompt: "Which one is wrong?", choices: [{ text: "[雨|あめ]のふっています。" }], answer: 0 }), "");
assert.equal(speech.answerLine({ format: "choice", prompt: "Your teacher looks tired. How do you ask what's wrong?", choices: [{ text: "どうしたんですか。" }], answer: 0 }), "どうしたんですか。", "a correct answer about something wrong is spoken");

// English and romaji are never spoken.
assert.deepEqual(speech.speechLines("I'm a student."), []);
assert.deepEqual(speech.speechLines("Watashi wa gakusei desu."), []);

// say replaces what is spoken, line by line; the reading still comes from the lesson.
assert.deepEqual(speech.speechLines("[七時|しちじ]です。", "しちじです。"), [{ speaker: null, text: "しちじです。", reading: "しちじです。" }]);
assert.deepEqual(speech.speechLines("A: [何|なん]ですか。\nB: [本|ほん]です。", ["なんですか。"]).map((line) => line.text), ["なんですか。", "本です。"]);

// Readings: particles, long vowels, the engine's marks.
assert.equal(speech.readingsAgree("わたしはがくせいです。", "ワタシワ/ガ'クセエ_デス"), true, "particle は is wa; marks are ignored");
assert.equal(speech.readingsAgree("がっこうへいきます。", "ガッコー'エ/イキマ'_ス"), true, "おう and ー agree; particle へ is e");
assert.equal(speech.readingsAgree("せんせい", "セ'ンセー"), true);
assert.equal(speech.readingsAgree("ほんをよみます", "ホ'ンオ/ヨミマ'ス"), true, "particle を is o");
assert.equal(speech.readingsAgree("なにをたべますか", "ナンオ/タベマ'スカ"), false, "a different reading is caught");
assert.equal(speech.readingsAgree("いちにち", "ツイタチ"), false);
assert.equal(speech.readingsAgree("７じです", "シチジデス"), null, "digits are left to the ear");

console.log("Grammar speech tests passed.");
