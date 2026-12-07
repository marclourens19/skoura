"use strict";

// The Kana Test's rules (src/shared/kana-test.js): the items, every accepted
// spelling, marking, the saved record, the cooldown and interrupted tests.

const assert = require("node:assert/strict");
const kanaTest = require("../src/shared/kana-test.js");
const kanaData = require("../src/shared/kana-data.js");

const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 4, 12, 0, 0);

// ---- Every item and every spelling it accepts --------------------------------
// Written out in full so it can be read and checked by eye. A change to the
// kana data or the spelling rules must change this list too.

const EXPECTED = {
  hiragana: `
  あ=a い=i う=u え=e お=o か=ka き=ki く=ku け=ke こ=ko さ=sa し=shi/si す=su せ=se そ=so
  た=ta ち=chi/ti つ=tsu/tu て=te と=to な=na に=ni ぬ=nu ね=ne の=no は=ha ひ=hi ふ=fu/hu
  へ=he ほ=ho ま=ma み=mi む=mu め=me も=mo や=ya ゆ=yu よ=yo ら=ra り=ri る=ru れ=re ろ=ro
  わ=wa を=wo/o ん=n/nn/n' が=ga ぎ=gi ぐ=gu げ=ge ご=go ざ=za じ=ji/zi ず=zu ぜ=ze ぞ=zo
  だ=da ぢ=ji/di づ=zu/du で=de ど=do ば=ba び=bi ぶ=bu べ=be ぼ=bo ぱ=pa ぴ=pi ぷ=pu ぺ=pe
  ぽ=po きゃ=kya きゅ=kyu きょ=kyo しゃ=sha/sya しゅ=shu/syu しょ=sho/syo ちゃ=cha/tya/cya
  ちゅ=chu/tyu/cyu ちょ=cho/tyo/cyo にゃ=nya にゅ=nyu にょ=nyo ひゃ=hya ひゅ=hyu ひょ=hyo
  みゃ=mya みゅ=myu みょ=myo りゃ=rya りゅ=ryu りょ=ryo ぎゃ=gya ぎゅ=gyu ぎょ=gyo じゃ=ja/jya/zya
  じゅ=ju/jyu/zyu じょ=jo/jyo/zyo びゃ=bya びゅ=byu びょ=byo ぴゃ=pya ぴゅ=pyu ぴょ=pyo
  きって=kitte がっこう=gakkou/gakkō ざっし=zasshi/zassi いっしょ=issho/issyo
  ちょっと=chotto/cyotto/tyotto おかあさん=okaasan/okaasann/okāsan/okāsann
  おねえさん=oneesan/oneesann/onēsan/onēsann ぎゅうにゅう=gyuunyuu/gyūnyū
  りょこう=ryokou/ryokō ひこうき=hikouki/hikōki`,
  katakana: `
  ア=a イ=i ウ=u エ=e オ=o カ=ka キ=ki ク=ku ケ=ke コ=ko サ=sa シ=shi/si ス=su セ=se ソ=so
  タ=ta チ=chi/ti ツ=tsu/tu テ=te ト=to ナ=na ニ=ni ヌ=nu ネ=ne ノ=no ハ=ha ヒ=hi フ=fu/hu
  ヘ=he ホ=ho マ=ma ミ=mi ム=mu メ=me モ=mo ヤ=ya ユ=yu ヨ=yo ラ=ra リ=ri ル=ru レ=re ロ=ro
  ワ=wa ヲ=wo/o ン=n/nn/n' ガ=ga ギ=gi グ=gu ゲ=ge ゴ=go ザ=za ジ=ji/zi ズ=zu ゼ=ze ゾ=zo
  ダ=da ヂ=ji/di ヅ=zu/du デ=de ド=do バ=ba ビ=bi ブ=bu ベ=be ボ=bo パ=pa ピ=pi プ=pu ペ=pe
  ポ=po キャ=kya キュ=kyu キョ=kyo シャ=sha/sya シュ=shu/syu ショ=sho/syo チャ=cha/tya/cya
  チュ=chu/tyu/cyu チョ=cho/tyo/cyo ニャ=nya ニュ=nyu ニョ=nyo ヒャ=hya ヒュ=hyu ヒョ=hyo
  ミャ=mya ミュ=myu ミョ=myo リャ=rya リュ=ryu リョ=ryo ギャ=gya ギュ=gyu ギョ=gyo ジャ=ja/jya/zya
  ジュ=ju/jyu/zyu ジョ=jo/jyo/zyo ビャ=bya ビュ=byu ビョ=byo ピャ=pya ピュ=pyu ピョ=pyo
  ティ=ti/thi ディ=di/dhi ファ=fa フィ=fi フェ=fe フォ=fo ジェ=je/jye/zye チェ=che/tye/cye
  シェ=she/sye ウィ=wi ウェ=we ウォ=wo ヴ=vu
  コーヒー=ko-hi-/ko-hii/ko-hī/koohi-/koohii/kōhi-/kōhī ノート=no-to/nooto/nōto
  テーブル=te-buru/teeburu/tēburu スーパー=su-pa-/su-paa/su-pā/suupa-/suupaa/sūpa-/sūpā
  ベッド=beddo ポケット=poketto カップ=kappu
  パーティー=pa-thi-/pa-thii/pa-thī/pa-ti-/pa-tii/pa-tī/paathi-/paathii/paati-/paatii/pāthi-/pāthī/pāti-/pātī
  ニュース=nyu-su/nyuusu/nyūsu シャツ=shatsu/shatu/syatsu/syatu`
};

const parse = (text) => text.trim().split(/\s+/).map((pair) => {
  const [prompt, answers] = pair.split("=");
  return [prompt, answers.split("/")];
});

kanaTest.SCRIPTS.forEach((script) => {
  const items = kanaTest.itemsFor(script);
  assert.deepEqual(
    items.map((item) => [item.prompt, [...item.answers].sort()]),
    parse(EXPECTED[script]).map(([prompt, answers]) => [prompt, [...answers].sort()]),
    `${script}: every item and its accepted spellings`
  );
  // Every typed spelling in the list is marked right.
  items.forEach((item) => item.answers.forEach((answer) => {
    assert.ok(kanaTest.isCorrect(item, answer), `${item.prompt} accepts ${answer}`);
  }));
  // Each kana once, ids unique, and every item belongs to its script.
  assert.equal(new Set(items.map((item) => item.id)).size, items.length, `${script}: ids are unique`);
  assert.equal(new Set(items.map((item) => item.prompt)).size, items.length, `${script}: each item appears once`);
  assert.ok(items.every((item) => item.script === script && item.answers.length > 0));
});

{
  const hiragana = kanaTest.itemsFor("hiragana");
  const katakana = kanaTest.itemsFor("katakana");
  assert.equal(hiragana.length, 114, "hiragana: 104 kana and 10 words");
  assert.equal(katakana.length, 127, "katakana: 104 kana, 13 extras and 10 words");
  const kinds = (items) => items.reduce((counts, item) => ({ ...counts, [item.kind]: (counts[item.kind] || 0) + 1 }), {});
  assert.deepEqual(kinds(hiragana), { basic: 46, dakuten: 25, combinations: 33, word: 10 });
  assert.deepEqual(kinds(katakana), { basic: 46, dakuten: 25, combinations: 33, extra: 13, word: 10 });
  // All of Kana practice's kana are in the test.
  kanaData.ALL_KANA.forEach((kana) => {
    assert.ok((kana.script === "hiragana" ? hiragana : katakana).some((item) => item.prompt === kana.character), `${kana.character} is tested`);
  });
  // Old kana are left out.
  ["ゐ", "ゑ", "ヰ", "ヱ"].forEach((old) => assert.ok(![...hiragana, ...katakana].some((item) => item.prompt.includes(old))));
  // A word in each script uses small っ/ッ and a long vowel or ー.
  assert.ok(hiragana.some((item) => item.kind === "word" && item.prompt.includes("っ")));
  assert.ok(katakana.some((item) => item.kind === "word" && item.prompt.includes("ッ")));
  assert.ok(katakana.some((item) => item.kind === "word" && item.prompt.includes("ー")));
  assert.deepEqual(kanaTest.itemsFor("romaji"), [], "an unknown script has no items");
  assert.deepEqual(kanaTest.itemsFor(undefined), []);
}

// ---- Word spellings ---------------------------------------------------------

{
  const spell = kanaTest.wordSpellings;
  assert.deepEqual(spell("まっちゃ"), ["maccha", "maccya", "matcha", "mattya"].sort(), "small っ before ch gives tch or cch");
  assert.ok(spell("きって").includes("kitte"));
  assert.ok(!spell("きって").includes("kite"), "small っ is never silent");
  assert.ok(spell("コーヒー").includes("ko-hi-"), "ー typed as - on a Japanese keyboard");
  assert.ok(!spell("コーヒー").includes("kohi"), "ー is never silent");
  assert.ok(spell("おかあさん").includes("okāsan"), "a macron counts");
  assert.ok(!spell("ほん").includes("hon'"), "n' never ends a word");
  assert.deepEqual(spell("abc"), [], "something that isn't kana has no spelling");
  assert.deepEqual(spell(""), []);
  assert.deepEqual(spell("ーあ"), [], "ー with nothing before it has no spelling");
}

// ---- What was typed ---------------------------------------------------------

{
  const norm = kanaTest.normaliseAnswer;
  assert.equal(norm("  Shi "), "shi", "trimmed and lower case");
  assert.equal(norm("ＳＨＩ"), "shi", "full-width letters folded");
  assert.equal(norm("s h i"), "shi", "spaces dropped");
  assert.equal(norm("n’"), "n'", "a curly apostrophe is a straight one");
  assert.equal(norm("ko—hi−"), "ko-hi-", "any dash is a plain -");
  assert.equal(norm("ＫＯ－ＨＩ－"), "ko-hi-");
  assert.equal(norm("KŌHĪ"), "kōhī", "capital macrons");
  assert.equal(norm("kōhī"), "kōhī", "a combining macron joins its letter");
  assert.equal(norm(null), "");
  assert.equal(norm(undefined), "");
  assert.equal(norm(42), "42");

  const shi = kanaTest.itemsFor("hiragana").find((item) => item.prompt === "し");
  assert.ok(kanaTest.isCorrect(shi, "SHI"));
  assert.ok(kanaTest.isCorrect(shi, " si "));
  assert.ok(!kanaTest.isCorrect(shi, ""), "blank is wrong");
  assert.ok(!kanaTest.isCorrect(shi, "   "), "only spaces is wrong");
  assert.ok(!kanaTest.isCorrect(shi, "し"), "the kana itself is wrong");
  assert.ok(!kanaTest.isCorrect(shi, "sh"), "part of the answer is wrong");
  assert.ok(!kanaTest.isCorrect(shi, "shi-"), "a stray dash is wrong");
  assert.ok(!kanaTest.isCorrect(null, "shi"), "no item is never right");
  assert.ok(!kanaTest.isCorrect({ answers: "shi" }, "shi"), "a damaged item is never right");
  const word = kanaTest.itemsFor("hiragana").find((item) => item.prompt === "がっこう");
  assert.ok(kanaTest.isCorrect(word, "Gakkō"));
  assert.ok(!kanaTest.isCorrect(word, "gakko"), "a short vowel for a long one is wrong");
}

// ---- Marking: 90% or more passes --------------------------------------------

{
  assert.ok(kanaTest.passes(9, 10), "exactly 90% passes");
  assert.ok(!kanaTest.passes(8, 10));
  assert.ok(kanaTest.passes(10, 10));
  assert.ok(!kanaTest.passes(0, 0), "an empty test never passes");
  // The real counts: 103 of 114 is 90.35%, 102 is 89.47%.
  assert.ok(kanaTest.passes(103, 114));
  assert.ok(!kanaTest.passes(102, 114));
  // 115 of 127 is 90.55%, 114 is 89.76%.
  assert.ok(kanaTest.passes(115, 127));
  assert.ok(!kanaTest.passes(114, 127));

  const items = kanaTest.itemsFor("hiragana");
  const right = (list) => Object.fromEntries(list.map((item) => [item.id, item.answers[0]]));
  let result = kanaTest.mark(items, right(items));
  assert.deepEqual([result.correct, result.total, result.percent, result.passed, result.missed], [114, 114, 100, true, []]);

  // 11 wrong (blank, timed out, typed wrong) is 103 right: a pass.
  const answers = right(items);
  items.slice(0, 11).forEach((item, index) => {
    if (index % 3 === 0) delete answers[item.id];
    else if (index % 3 === 1) answers[item.id] = "";
    else answers[item.id] = "xyz";
  });
  result = kanaTest.mark(items, answers);
  assert.deepEqual([result.correct, result.percent, result.passed], [103, 90, true]);
  assert.deepEqual(result.missed, items.slice(0, 11).map((item) => item.id), "missed in test order");
  // One more wrong is a fail.
  answers[items[11].id] = "";
  result = kanaTest.mark(items, answers);
  assert.deepEqual([result.correct, result.percent, result.passed], [102, 89, false]);

  result = kanaTest.mark(items, null);
  assert.deepEqual([result.correct, result.passed, result.missed.length], [0, false, 114], "no answers at all");
  result = kanaTest.mark(null, {});
  assert.deepEqual([result.total, result.percent, result.passed], [0, 0, false]);
}

// ---- The order a test shows items -------------------------------------------

{
  const first = kanaTest.testOrder("katakana", 12345);
  const again = kanaTest.testOrder("katakana", 12345);
  const other = kanaTest.testOrder("katakana", 54321);
  assert.deepEqual(first.map((item) => item.id), again.map((item) => item.id), "the same seed replays the same order");
  assert.notDeepEqual(first.map((item) => item.id), other.map((item) => item.id), "another seed shuffles differently");
  assert.deepEqual(first.map((item) => item.id).sort(), kanaTest.itemsFor("katakana").map((item) => item.id).sort(), "every item exactly once");
  const firstWord = first.findIndex((item) => item.kind === "word");
  assert.equal(firstWord, 117, "the words come after every kana");
  assert.ok(first.slice(firstWord).every((item) => item.kind === "word"));
  assert.notDeepEqual(first.slice(0, 20).map((item) => item.id), kanaTest.itemsFor("katakana").slice(0, 20).map((item) => item.id), "shuffled");
}

// ---- The saved record -------------------------------------------------------

{
  const empty = kanaTest.emptyRecord();
  assert.deepEqual(empty, {
    version: 1,
    testMode: false,
    scripts: {
      hiragana: { passedAt: null, lastFailedAt: null, running: null },
      katakana: { passedAt: null, lastFailedAt: null, running: null }
    }
  });

  // Anything damaged becomes "not taken".
  [undefined, null, "", "{}", 0, [], { scripts: [] }, { scripts: null }, { scripts: { hiragana: "passed" } }].forEach((value) => {
    assert.deepEqual(kanaTest.normalise(value), empty, `${JSON.stringify(value)} is not taken`);
  });
  const damaged = kanaTest.normalise({
    version: 99,
    scripts: {
      hiragana: { passedAt: "2026-12-01", lastFailedAt: NaN, running: { startedAt: Infinity } },
      katakana: { passedAt: -5, lastFailedAt: 1000, running: [] },
      romaji: { passedAt: NOW }
    }
  });
  assert.deepEqual(damaged, empty, "wrong types, times before Skoura and unknown scripts are dropped");

  const kept = kanaTest.normalise({
    scripts: {
      hiragana: { passedAt: NOW + 0.7, lastFailedAt: NOW - HOUR, running: { startedAt: NOW, seed: 1, leaves: 1 } },
      katakana: { passedAt: null, lastFailedAt: NOW, running: { startedAt: NOW, seed: -1, leaves: 9 } }
    }
  });
  assert.deepEqual(kept.scripts.hiragana, { passedAt: NOW, lastFailedAt: null, running: null }, "a passed script has no cooldown and nothing running");
  assert.deepEqual(kept.scripts.katakana.running, { startedAt: NOW, seed: 4294967295, leaves: 2 }, "seed made unsigned, leaves kept to 0..2");
  assert.deepEqual(
    kanaTest.normalise({ scripts: { hiragana: { running: { startedAt: NOW, seed: 1.5, leaves: "1" } } } }).scripts.hiragana.running,
    { startedAt: NOW, seed: 0, leaves: 0 },
    "a damaged seed or leaves count starts from 0"
  );
  // Normalising twice changes nothing, and a saved record survives JSON.
  assert.deepEqual(kanaTest.normalise(kept), kept);
  assert.deepEqual(kanaTest.normalise(JSON.parse(JSON.stringify(kept))), kept);
  // The caller's object is never changed.
  const original = { scripts: { hiragana: { passedAt: NOW } } };
  kanaTest.normalise(original);
  assert.deepEqual(original, { scripts: { hiragana: { passedAt: NOW } } });

  assert.ok(kanaTest.passed(kept, "hiragana"));
  assert.ok(!kanaTest.passed(kept, "katakana"));
  assert.ok(!kanaTest.passed(kept, "romaji"));
  assert.ok(!kanaTest.known(kept), "one script passed: kana isn't known");
  assert.ok(kanaTest.known({ scripts: { hiragana: { passedAt: NOW }, katakana: { passedAt: NOW } } }), "both passed: kana is known");
  assert.ok(!kanaTest.known(null));
}

// ---- The cooldown -----------------------------------------------------------

{
  const failed = { scripts: { hiragana: { lastFailedAt: NOW } } };
  assert.equal(kanaTest.nextTryAt(failed, "hiragana", NOW), NOW + HOUR);
  assert.equal(kanaTest.nextTryAt(failed, "hiragana", NOW + HOUR - 1), NOW + HOUR, "one millisecond to go");
  assert.equal(kanaTest.nextTryAt(failed, "hiragana", NOW + HOUR), null, "the hour is up");
  assert.equal(kanaTest.nextTryAt(failed, "katakana", NOW), null, "each script cools down on its own");
  // The clock set back: still the full hour from the fail.
  assert.equal(kanaTest.nextTryAt(failed, "hiragana", NOW - 3 * HOUR), NOW + HOUR, "setting the clock back never shortens the wait");
  assert.equal(kanaTest.nextTryAt(failed, "hiragana", NOW - 400 * 24 * HOUR), NOW + HOUR);
  assert.ok(!kanaTest.canStart(failed, "hiragana", NOW - 3 * HOUR));
  assert.ok(kanaTest.canStart(failed, "hiragana", NOW + HOUR));
  // Passed never cools down; never taken never cools down.
  assert.equal(kanaTest.nextTryAt({ scripts: { hiragana: { passedAt: NOW, lastFailedAt: NOW } } }, "hiragana", NOW), null);
  assert.equal(kanaTest.nextTryAt(null, "hiragana", NOW), null);
}

// ---- Starting, leaving, finishing -------------------------------------------

{
  let record = kanaTest.emptyRecord();
  assert.ok(kanaTest.canStart(record, "hiragana", NOW));
  assert.ok(!kanaTest.canStart(record, "romaji", NOW));
  assert.equal(kanaTest.start(record, "romaji", NOW), null);

  record = kanaTest.start(record, "hiragana", NOW, 77);
  assert.deepEqual(record.scripts.hiragana.running, { startedAt: NOW, seed: 77, leaves: 0 });
  assert.deepEqual(kanaTest.runningTest(record), { script: "hiragana", startedAt: NOW, seed: 77, leaves: 0 });
  assert.equal(kanaTest.start(record, "hiragana", NOW + 1), null, "pressing Start twice starts nothing");
  assert.equal(kanaTest.start(record, "katakana", NOW + 1), null, "only one test runs at a time");

  let left = kanaTest.recordLeave(record, "hiragana");
  assert.equal(left.leaves, 1, "the first leave warns");
  left = kanaTest.recordLeave(left.record, "hiragana");
  assert.equal(left.leaves, 2, "the second leave ends it");
  left = kanaTest.recordLeave(left.record, "hiragana");
  assert.equal(left.leaves, 2, "never more than 2");
  assert.equal(kanaTest.recordLeave(record, "katakana").leaves, 0, "leaving with no test of that script changes nothing");
  assert.equal(record.scripts.hiragana.running.leaves, 0, "the record passed in is never changed");

  const failedRecord = kanaTest.finish(left.record, "hiragana", NOW + 5 * 60000, { passed: false });
  assert.deepEqual(failedRecord.scripts.hiragana, { passedAt: null, lastFailedAt: NOW + 5 * 60000, running: null });
  assert.equal(kanaTest.runningTest(failedRecord), null);
  assert.ok(!kanaTest.canStart(failedRecord, "hiragana", NOW + 30 * 60000), "cooling down");
  assert.ok(kanaTest.canStart(failedRecord, "katakana", NOW + 30 * 60000), "the other script can start");

  // Finishing earlier than it started (clock set back mid-test) dates it at the start.
  const backwards = kanaTest.finish(kanaTest.start(kanaTest.emptyRecord(), "katakana", NOW), "katakana", NOW - 5 * HOUR, { passed: false });
  assert.equal(backwards.scripts.katakana.lastFailedAt, NOW);

  // A pass clears an old fail and can't be started again.
  let passedRecord = kanaTest.start(failedRecord, "hiragana", NOW + 2 * HOUR, 5);
  passedRecord = kanaTest.finish(passedRecord, "hiragana", NOW + 2 * HOUR + 60000, { passed: true });
  assert.deepEqual(passedRecord.scripts.hiragana, { passedAt: NOW + 2 * HOUR + 60000, lastFailedAt: null, running: null });
  assert.ok(!kanaTest.canStart(passedRecord, "hiragana", NOW + 3 * HOUR));
  assert.equal(kanaTest.start(passedRecord, "hiragana", NOW + 3 * HOUR), null);

  // Finishing a test that isn't running changes nothing.
  assert.deepEqual(kanaTest.finish(passedRecord, "katakana", NOW, { passed: true }), kanaTest.normalise(passedRecord));
  assert.deepEqual(kanaTest.finish(passedRecord, "romaji", NOW, { passed: true }), kanaTest.normalise(passedRecord));
  assert.ok(!kanaTest.known(kanaTest.finish(passedRecord, "katakana", NOW, { passed: true })), "a pass needs a running test");
}

// ---- A test still running at start-up ---------------------------------------

{
  assert.equal(kanaTest.longestTestMs("hiragana"), 114 * 10 * 1000);
  assert.equal(kanaTest.longestTestMs("katakana"), 127 * 10 * 1000);

  const running = kanaTest.start(kanaTest.emptyRecord(), "katakana", NOW, 3);

  // Skoura closed 2 minutes in and opened 5 minutes later: failed then.
  let settled = kanaTest.settleInterrupted(running, NOW + 7 * 60000);
  assert.equal(settled.settled, "katakana");
  assert.deepEqual(settled.record.scripts.katakana, { passedAt: null, lastFailedAt: NOW + 7 * 60000, running: null });

  // Opened a day later: dated when the test would have ended at the latest,
  // so the hour has long run out but the fail is still recorded.
  settled = kanaTest.settleInterrupted(running, NOW + 24 * HOUR);
  assert.equal(settled.record.scripts.katakana.lastFailedAt, NOW + kanaTest.longestTestMs("katakana"));
  assert.ok(kanaTest.canStart(settled.record, "katakana", NOW + 24 * HOUR));

  // Opened with the clock set back: dated at the start, and the full hour
  // still has to run from then.
  settled = kanaTest.settleInterrupted(running, NOW - 10 * HOUR);
  assert.equal(settled.record.scripts.katakana.lastFailedAt, NOW);
  assert.equal(kanaTest.nextTryAt(settled.record, "katakana", NOW - 10 * HOUR), NOW + HOUR);

  // Opened right away: it can't be retried for an hour.
  settled = kanaTest.settleInterrupted(running, NOW + 1000);
  assert.ok(!kanaTest.canStart(settled.record, "katakana", NOW + 30 * 60000));

  // Nothing running: nothing changes.
  const quiet = kanaTest.settleInterrupted({ scripts: { hiragana: { passedAt: NOW } } }, NOW + HOUR);
  assert.equal(quiet.settled, null);
  assert.ok(kanaTest.passed(quiet.record, "hiragana"));
  assert.deepEqual(kanaTest.settleInterrupted(null, NOW), { record: kanaTest.emptyRecord(), settled: null });
}

// ---- Test mode, the cards and the cog button --------------------------------

{
  let record = kanaTest.setTestMode(null, true);
  assert.equal(record.testMode, true);
  assert.equal(kanaTest.normalise(JSON.parse(JSON.stringify(record))).testMode, true, "test mode survives a restart");
  assert.equal(kanaTest.setTestMode(record, false).testMode, false);
  assert.equal(kanaTest.normalise({ testMode: "yes" }).testMode, false, "only a real true turns it on");
  // Starting and finishing a test keep test mode as it was.
  record = kanaTest.start(record, "hiragana", NOW, 1);
  assert.equal(record.testMode, true);
  record = kanaTest.finish(record, "hiragana", NOW + 60000, { passed: true });
  assert.equal(record.testMode, true, "one script passed: still in test mode");
  record = kanaTest.finish(kanaTest.start(record, "katakana", NOW + 120000, 2), "katakana", NOW + 180000, { passed: true });
  assert.equal(record.testMode, false, "kana known: test mode ends");
  assert.equal(kanaTest.setTestMode(record, true).testMode, false, "and can't be turned on again");

  // The cards.
  const failed = { scripts: { hiragana: { lastFailedAt: NOW }, katakana: { passedAt: NOW - HOUR } } };
  assert.deepEqual(kanaTest.scriptStatus(failed, "hiragana", NOW + 60000), { status: "cooling", passedAt: null, until: NOW + HOUR });
  assert.deepEqual(kanaTest.scriptStatus(failed, "hiragana", NOW + HOUR), { status: "ready", passedAt: null, until: null });
  assert.deepEqual(kanaTest.scriptStatus(failed, "katakana", NOW), { status: "passed", passedAt: NOW - HOUR, until: null });
  assert.deepEqual(kanaTest.scriptStatus(null, "katakana", NOW), { status: "ready", passedAt: null, until: null });

  // The cog button's three states.
  assert.deepEqual(kanaTest.knowButton(null, NOW), { shown: true, disabled: false, until: null }, "never taken: ready");
  assert.deepEqual(kanaTest.knowButton(failed, NOW + 60000), { shown: true, disabled: true, until: NOW + HOUR }, "the only script left is cooling: disabled with a countdown");
  assert.deepEqual(kanaTest.knowButton(failed, NOW + HOUR), { shown: true, disabled: false, until: null }, "the hour is up");
  const oneCooling = { scripts: { hiragana: { lastFailedAt: NOW } } };
  assert.deepEqual(kanaTest.knowButton(oneCooling, NOW), { shown: true, disabled: false, until: null }, "katakana can still be taken");
  const bothCooling = { scripts: { hiragana: { lastFailedAt: NOW }, katakana: { lastFailedAt: NOW + 20 * 60000 } } };
  assert.deepEqual(kanaTest.knowButton(bothCooling, NOW + 30 * 60000), { shown: true, disabled: true, until: NOW + HOUR }, "the soonest retry");
  assert.deepEqual(kanaTest.knowButton(record, NOW), { shown: false, disabled: true, until: null }, "kana known: hidden");

  // The countdown text.
  assert.equal(kanaTest.countdown(NOW + HOUR, NOW), "1:00:00");
  assert.equal(kanaTest.countdown(NOW + 52 * 60000 + 10000, NOW), "52:10");
  assert.equal(kanaTest.countdown(NOW + 9500, NOW), "0:10", "rounded up, so it never shows 0:00 early");
  assert.equal(kanaTest.countdown(NOW + 1, NOW), "0:01");
  assert.equal(kanaTest.countdown(NOW - 5000, NOW), "0:00");
}

// What the results show. Every item's reading is an accepted
// answer, and words read in plain Hepburn.
{
  kanaTest.SCRIPTS.forEach((script) => kanaTest.itemsFor(script).forEach((item) => {
    assert.ok(item.reading && item.answers.includes(item.reading), `${item.prompt}'s reading ${item.reading} is accepted`);
  }));
  const reading = (word) => kanaTest.wordReading(word);
  assert.deepEqual(
    ["きって", "ちょっと", "おかあさん", "ぎゅうにゅう", "コーヒー", "パーティー", "ベッド", "シャツ"].map(reading),
    ["kitte", "chotto", "okaasan", "gyuunyuu", "koohii", "paatii", "beddo", "shatsu"]
  );
  assert.equal(kanaTest.itemsFor("hiragana").find((item) => item.prompt === "し").reading, "shi");
  assert.equal(kanaTest.itemsFor("katakana").find((item) => item.prompt === "ティ").reading, "ti");

  // The fewest right answers that pass, and the line either side of it.
  assert.equal(kanaTest.neededToPass(114), 103);
  assert.equal(kanaTest.neededToPass(127), 115);
  assert.equal(kanaTest.neededToPass(10), 9, "exactly 90% passes");
  [114, 127, 10, 20].forEach((total) => {
    const needed = kanaTest.neededToPass(total);
    assert.ok(kanaTest.passes(needed, total) && !kanaTest.passes(needed - 1, total), `${needed} of ${total} is the line`);
  });
}

// The module is frozen: nothing can swap a rule out at run time.
assert.ok(Object.isFrozen(kanaTest));
assert.ok(Object.isFrozen(kanaTest.WORDS.hiragana));
assert.equal(kanaTest.PASS_PERCENT, 90);
assert.equal(kanaTest.ITEM_SECONDS, 10);
assert.equal(kanaTest.COOLDOWN_MS, HOUR);

console.log("Kana Test tests passed.");
