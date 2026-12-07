"use strict";

// Speaker labels are never said aloud (src/shared/japanese-speech.js
// speakerLines): every line the Japanese voice is given, live or pre-made,
// has its "A:", "Ｂ：", "田中：" taken out first.
const assert = require("node:assert/strict");
const speech = require("../src/shared/japanese-speech");

const lines = (text) => speech.speakerLines(text).map((line) => [line.speaker, line.turn, line.body]);

// Half-width and full-width labels and colons, one per line.
assert.deepEqual(lines("A: マイさんは学生ですか。\nB: いいえ、日本語の教師です。"),
  [["A", 0, "マイさんは学生ですか。"], ["B", 1, "いいえ、日本語の教師です。"]]);
assert.deepEqual(lines("Ａ：はい。\nＢ：いいえ。"), [["A", 0, "はい。"], ["B", 1, "いいえ。"]]);
assert.deepEqual(lines("A：はい。\nＢ: いいえ。"), [["A", 0, "はい。"], ["B", 1, "いいえ。"]]);
assert.deepEqual(lines("a: はい。"), [["A", 0, "はい。"]], "a lower-case letter is a label too");

// A label in the middle of a line: after the end of a sentence, a closing
// quote or a space.
assert.deepEqual(lines("Ａ：はい。Ｂ：いいえ。"), [["A", 0, "はい。"], ["B", 1, "いいえ。"]]);
assert.deepEqual(lines("A: はい B: いいえ"), [["A", 0, "はい"], ["B", 1, "いいえ"]]);
assert.deepEqual(lines("A:「はい。」B:「いいえ。」"), [["A", 0, "はい。"], ["B", 1, "いいえ。"]]);
assert.deepEqual(lines("A: [雨|あめ]ですか。　B：いいえ。"), [["A", 0, "[雨|あめ]ですか。"], ["B", 1, "いいえ。"]]);

// The exams' Ａ「…」, quote marks dropped.
assert.deepEqual(lines("Ａ「[山田|やまだ]さんは どこですか。」\nＢ「[図書館|としょかん]です。」"),
  [["A", 0, "[山田|やまだ]さんは どこですか。"], ["B", 1, "[図書館|としょかん]です。"]]);

// Name labels: kanji, kana, さん, with or without furigana.
assert.deepEqual(lines("[田中|たなか]：おはよう。\n[店員|てんいん]さん: いらっしゃいませ。"),
  [["田中", 0, "おはよう。"], ["店員さん", 1, "いらっしゃいませ。"]]);
assert.deepEqual(lines("先生：はい。\nマイ：はい！\n先生：いいですね。"),
  [["先生", 0, "はい。"], ["マイ", 1, "はい！"], ["先生", 0, "いいですね。"]]);

// A speaker's next line without a label is still theirs.
assert.deepEqual(lines("A: えっと…\nそうですね。\nB: はい。"), [["A", 0, "えっと…"], ["A", 0, "そうですね。"], ["B", 1, "はい。"]]);

// Not labels: a time, a quote with no label, a plain sentence.
assert.deepEqual(lines("１０:３０に[会|あ]いましょう。"), [[null, null, "１０:３０に[会|あ]いましょう。"]]);
assert.deepEqual(lines("10:30です。"), [[null, null, "10:30です。"]]);
assert.deepEqual(lines("「はい」と[言|い]いました。"), [[null, null, "「はい」と[言|い]いました。"]]);
assert.deepEqual(lines("[学生|がくせい]です。"), [[null, null, "[学生|がくせい]です。"]]);
assert.equal(speech.hasLabels("[学生|がくせい]です。"), false);
assert.equal(speech.hasLabels("Ｂ：はい。"), true);

// withoutLabels: what one clip of a dialogue says.
assert.equal(speech.withoutLabels("A: はい。\nB: いいえ。"), "はい。\nいいえ。");
assert.equal(speech.withoutLabels("Ａ：はい。Ｂ：いいえ。"), "はい。\nいいえ。");
assert.equal(speech.withoutLabels("ねこがいます。"), "ねこがいます。");

// No label letter is ever left in what is said.
for (const text of ["A: はい。", "Ａ：はい。", "A：はい。Ｂ: いいえ。", "Ａ「はい。」\nＢ「いいえ。」", "B:はい"]) {
  assert.doesNotMatch(speech.withoutLabels(text), /[ABＡＢ]/, text);
}

console.log("Speaker labels: ok");
