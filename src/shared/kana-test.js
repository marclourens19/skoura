(function initKanaTest(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const api = factory(isNode ? require("./kana-data.js") : root.KanaData);
  if (isNode) module.exports = api;
  if (root) root.KanaTest = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (kanaData) => {
  "use strict";

  if (!kanaData?.ALL_KANA) throw new Error("Kana data did not load.");

  // The Kana Test: a learner who already knows kana proves it, one script at
  // a time. Every kana of the script once, typed
  // in rōmaji, ten seconds each; 90% or more passes. A fail waits an hour
  // before that script can be tried again.
  //
  // This module is pure and holds the rules: the items, the accepted
  // spellings, marking, and the saved attempt record (KANA_TEST_KEY,
  // "skoura-kana-test-v1"). It never touches Kana's practice data. A pass is
  // recorded only here: SJP-5 eligibility reads it (certification-
  // eligibility.js, "tested out"). There are no tested-out milestones, which
  // would sit unearned for everyone who learns kana by practice.

  const SCRIPTS = Object.freeze(["hiragana", "katakana"]);
  const PASS_PERCENT = 90;
  const ITEM_SECONDS = 10;
  const COOLDOWN_MS = 60 * 60 * 1000;
  const VERSION = 1;
  // Before Skoura existed: a saved time earlier than this is damage.
  const EARLIEST = Date.UTC(2026, 0, 1);

  // ---- Items -----------------------------------------------------------------

  // Katakana's extra sounds for loanwords, as N5 words use them.
  const KATAKANA_EXTRAS = Object.freeze([
    ["ティ", "ti", "thi"], ["ディ", "di", "dhi"],
    ["ファ", "fa"], ["フィ", "fi"], ["フェ", "fe"], ["フォ", "fo"],
    ["ジェ", "je", "jye", "zye"], ["チェ", "che", "tye", "cye"], ["シェ", "she", "sye"],
    ["ウィ", "wi"], ["ウェ", "we"], ["ウォ", "wo"], ["ヴ", "vu"]
  ]);

  // The word round: small っ/ッ, long vowels and ー inside real N5 words.
  const WORDS = Object.freeze({
    hiragana: Object.freeze(["きって", "がっこう", "ざっし", "いっしょ", "ちょっと", "おかあさん", "おねえさん", "ぎゅうにゅう", "りょこう", "ひこうき"]),
    katakana: Object.freeze(["コーヒー", "ノート", "テーブル", "スーパー", "ベッド", "ポケット", "カップ", "パーティー", "ニュース", "シャツ"])
  });

  // Every spelling Skoura accepts for one kana (kana-data's answers, which
  // already hold Hepburn and Kunrei, plus a few more common ones).
  const MORE_SPELLINGS = Object.freeze({
    "ん": ["n'"], "ン": ["n'"],
    "ちゃ": ["cya"], "ちゅ": ["cyu"], "ちょ": ["cyo"],
    "チャ": ["cya"], "チュ": ["cyu"], "チョ": ["cyo"]
  });

  const SPELLINGS = new Map();
  kanaData.ALL_KANA.forEach((kana) => {
    SPELLINGS.set(kana.character, [...new Set([...kana.answers, ...(MORE_SPELLINGS[kana.character] || [])])]);
  });
  KATAKANA_EXTRAS.forEach(([character, ...answers]) => SPELLINGS.set(character, answers));

  const SMALL_TSU = new Set(["っ", "ッ"]);
  const LONG_MARK = "ー";
  const VOWELS = /[aiueo]$/;
  const MACRON = Object.freeze({ a: "ā", i: "ī", u: "ū", e: "ē", o: "ō" });

  // Splits a word into units: two-character sounds first (きゃ, ティ), then
  // single kana, small っ and ー. Returns null for anything it can't read.
  function unitsOf(word) {
    const units = [];
    for (let index = 0; index < word.length;) {
      const pair = word.slice(index, index + 2);
      if (pair.length === 2 && SPELLINGS.has(pair)) {
        units.push(pair);
        index += 2;
        continue;
      }
      const single = word[index];
      if (!SPELLINGS.has(single) && !SMALL_TSU.has(single) && single !== LONG_MARK) return null;
      units.push(single);
      index += 1;
    }
    return units;
  }

  // Every rōmaji spelling of a word, built unit by unit: small っ doubles the
  // next consonant (ch becomes tch or cch), ー repeats the vowel before it,
  // and a long vowel may also be written with a macron (ā, ī, ū, ē, ō; ō for
  // おう too).
  function wordSpellings(word) {
    const units = unitsOf(word);
    if (!units?.length) return [];
    let spellings = [""];
    let doubleNext = false;
    units.forEach((unit) => {
      if (SMALL_TSU.has(unit)) {
        doubleNext = true;
        return;
      }
      if (unit === LONG_MARK) {
        // ー is typed as "-" on a Japanese keyboard, so that counts too.
        spellings = spellings.flatMap((spelling) => {
          const vowel = spelling.replace(/-$/, "").match(VOWELS)?.[0];
          return vowel ? [spelling + vowel, `${spelling}-`] : [];
        });
        return;
      }
      const options = SPELLINGS.get(unit).flatMap((option) => {
        if (!doubleNext) return [option];
        if (option.startsWith("ch")) return [`t${option}`, `c${option}`];
        return /^[a-z]/.test(option) && !/^[aiueon]/.test(option) ? [option[0] + option] : [];
      });
      doubleNext = false;
      spellings = spellings.flatMap((spelling) => options.map((option) => spelling + option));
    });
    const withMacrons = spellings.flatMap((spelling) => {
      const long = spelling.replace(/aa|ii|uu|ee|oo|ou/g, (pair) => MACRON[pair[0]]);
      return long === spelling ? [spelling] : [spelling, long];
    });
    // n' only matters before a vowel or y, never at the end of a word.
    return [...new Set(withMacrons.filter((spelling) => !spelling.endsWith("'")))].sort();
  }

  // The one spelling the results show for a word: each kana's first spelling
  // (Hepburn), small っ doubling the next consonant (tch before ch) and ー
  // repeating the vowel before it. Always one of wordSpellings().
  function wordReading(word) {
    const units = unitsOf(word);
    if (!units?.length) return "";
    let reading = "";
    let doubleNext = false;
    units.forEach((unit) => {
      if (SMALL_TSU.has(unit)) {
        doubleNext = true;
        return;
      }
      if (unit === LONG_MARK) {
        reading += reading.match(VOWELS)?.[0] || "";
        return;
      }
      const first = SPELLINGS.get(unit)[0];
      reading += doubleNext ? (first.startsWith("ch") ? `t${first}` : first[0] + first) : first;
      doubleNext = false;
    });
    return reading;
  }

  // One test's items, in catalogue order: kana, then (katakana) the extras,
  // then the words. { id, script, kind, prompt, answers, reading } (reading:
  // the spelling the results show).
  function itemsFor(script) {
    if (!SCRIPTS.includes(script)) return [];
    const kana = kanaData.ALL_KANA.filter((item) => item.script === script).map((item) => ({
      id: `${script}:${item.character}`,
      script,
      kind: item.category,
      prompt: item.character,
      answers: SPELLINGS.get(item.character),
      reading: SPELLINGS.get(item.character)[0]
    }));
    const extras = script === "katakana" ? KATAKANA_EXTRAS.map(([character]) => ({
      id: `${script}:${character}`,
      script,
      kind: "extra",
      prompt: character,
      answers: SPELLINGS.get(character),
      reading: SPELLINGS.get(character)[0]
    })) : [];
    const words = WORDS[script].map((word) => ({
      id: `${script}:word:${word}`,
      script,
      kind: "word",
      prompt: word,
      answers: wordSpellings(word),
      reading: wordReading(word)
    }));
    return [...kana, ...extras, ...words];
  }

  // A small seeded generator (mulberry32), so a test's order can be replayed.
  function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The kana in the order one test shows them, before the words (a word
  // would give away the kana it holds if it came first); each part shuffled.
  function testOrder(script, seed) {
    const random = seededRandom(seed);
    const shuffle = (list) => {
      const copy = [...list];
      for (let index = copy.length - 1; index > 0; index -= 1) {
        const other = Math.floor(random() * (index + 1));
        [copy[index], copy[other]] = [copy[other], copy[index]];
      }
      return copy;
    };
    const items = itemsFor(script);
    return [...shuffle(items.filter((item) => item.kind !== "word")), ...shuffle(items.filter((item) => item.kind === "word"))];
  }

  // ---- Marking ---------------------------------------------------------------

  // What was typed, ready to compare: lower case, full-width letters folded
  // to plain ones, spaces dropped, a curly apostrophe made straight and any
  // dash made a plain "-" (for ー; a stray dash elsewhere is simply wrong).
  function normaliseAnswer(typed) {
    return String(typed ?? "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[‘’`´]/g, "'")
      .replace(/[‐‑‒–—−ー]/g, "-")
      .replace(/\s/g, "");
  }

  function isCorrect(item, typed) {
    const answer = normaliseAnswer(typed);
    return answer !== "" && Array.isArray(item?.answers) && item.answers.includes(answer);
  }

  // 90% or more, in whole numbers so exactly 90% passes.
  function passes(correct, total) {
    return total > 0 && correct * 100 >= total * PASS_PERCENT;
  }

  // The fewest right answers that pass: 103 of 114, 115 of 127.
  function neededToPass(total) {
    return Math.ceil((total * PASS_PERCENT) / 100);
  }

  // answers: { [itemId]: typed } (a missing or timed-out item is wrong).
  // Returns { correct, total, percent, passed, missed: [ids in test order] }.
  function mark(items, answers) {
    const list = Array.isArray(items) ? items : [];
    const given = answers && typeof answers === "object" ? answers : {};
    const missed = list.filter((item) => !isCorrect(item, given[item.id])).map((item) => item.id);
    const correct = list.length - missed.length;
    return {
      correct,
      total: list.length,
      percent: list.length ? Math.floor((correct * 100) / list.length) : 0,
      passed: passes(correct, list.length),
      missed
    };
  }

  // ---- The saved record ------------------------------------------------------

  const emptyScript = () => ({ passedAt: null, lastFailedAt: null, running: null });

  // testMode: the Kana page shows the test cards instead of practice, from
  // "I already know kana" until "Back to practice" (or a fail's results).
  function emptyRecord() {
    return { version: VERSION, testMode: false, scripts: { hiragana: emptyScript(), katakana: emptyScript() } };
  }

  const time = (value) => (typeof value === "number" && Number.isFinite(value) && value >= EARLIEST ? Math.floor(value) : null);
  const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

  // Anything damaged becomes "not taken". Times may be later than now: the
  // clock may have been set back, and a cooldown must not end early for it.
  function normalise(value) {
    const record = emptyRecord();
    const scripts = isObject(value) && isObject(value.scripts) ? value.scripts : {};
    SCRIPTS.forEach((script) => {
      const saved = isObject(scripts[script]) ? scripts[script] : {};
      const running = isObject(saved.running) && time(saved.running.startedAt) !== null
        ? {
          startedAt: time(saved.running.startedAt),
          seed: Number.isInteger(saved.running.seed) ? saved.running.seed >>> 0 : 0,
          leaves: Math.min(2, Math.max(0, Number.isInteger(saved.running.leaves) ? saved.running.leaves : 0))
        }
        : null;
      const passedAt = time(saved.passedAt);
      record.scripts[script] = {
        passedAt,
        // A passed script never cools down.
        lastFailedAt: passedAt === null ? time(saved.lastFailedAt) : null,
        running: passedAt === null ? running : null
      };
    });
    // Test mode ends once kana is known: there is nothing left to take.
    record.testMode = isObject(value) && value.testMode === true
      && SCRIPTS.some((script) => record.scripts[script].passedAt === null);
    return record;
  }

  // Turns test mode on or off. Returns the new record.
  function setTestMode(record, on) {
    return normalise({ ...normalise(record), testMode: on === true });
  }

  const scriptOf = (record, script) => normalise(record).scripts[script] || emptyScript();

  function passed(record, script) {
    return SCRIPTS.includes(script) && scriptOf(record, script).passedAt !== null;
  }

  // Both scripts passed: kana is known.
  function known(record) {
    return SCRIPTS.every((script) => passed(record, script));
  }

  // When this script can be tried again after a fail, or null when it can be
  // tried now (or is passed). The hour runs from the fail; if the clock now
  // reads earlier than the fail (it was set back), the wait is still the
  // full hour from the fail, so changing the clock never shortens it.
  function nextTryAt(record, script, now = Date.now()) {
    const saved = scriptOf(record, script);
    if (saved.passedAt !== null || saved.lastFailedAt === null) return null;
    const until = saved.lastFailedAt + COOLDOWN_MS;
    return now < until ? until : null;
  }

  // What a test card shows: { status: "passed" | "cooling" | "ready",
  // passedAt, until } (until: when a cooling script can be tried again).
  function scriptStatus(record, script, now = Date.now()) {
    const saved = scriptOf(record, script);
    if (saved.passedAt !== null) return { status: "passed", passedAt: saved.passedAt, until: null };
    const until = nextTryAt(record, script, now);
    return until === null
      ? { status: "ready", passedAt: null, until: null }
      : { status: "cooling", passedAt: null, until };
  }

  // The "I already know kana" button in Kana's settings: hidden once kana is
  // known; disabled, with the soonest retry, while every script still to pass
  // is cooling down. { shown, disabled, until }.
  function knowButton(record, now = Date.now()) {
    if (known(record)) return { shown: false, disabled: true, until: null };
    const waits = SCRIPTS.filter((script) => !passed(record, script)).map((script) => nextTryAt(record, script, now));
    if (waits.some((until) => until === null)) return { shown: true, disabled: false, until: null };
    return { shown: true, disabled: true, until: Math.min(...waits) };
  }

  // "52:10" for the time left until `until` (rounded up to the second), or
  // "1:00:00" for a full hour.
  function countdown(until, now = Date.now()) {
    const seconds = Math.max(0, Math.ceil((until - now) / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const rest = String(seconds % 60).padStart(2, "0");
    return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
  }

  // Which test is running, if any: { script, startedAt, seed, leaves } or null.
  function runningTest(record) {
    const normalised = normalise(record);
    const script = SCRIPTS.find((name) => normalised.scripts[name].running);
    return script ? { script, ...normalised.scripts[script].running } : null;
  }

  // A test can start when its script isn't passed or cooling down and no
  // test is already running.
  function canStart(record, script, now = Date.now()) {
    return SCRIPTS.includes(script) && !passed(record, script)
      && nextTryAt(record, script, now) === null && !runningTest(record);
  }

  // Returns the new record, or null when the test can't start now.
  function start(record, script, now = Date.now(), seed = 0) {
    if (!canStart(record, script, now)) return null;
    const next = normalise(record);
    next.scripts[script].running = { startedAt: Math.floor(now), seed: seed >>> 0, leaves: 0 };
    return next;
  }

  // The running test's leaves, one more. Returns { record, leaves } (2 means
  // the test now ends as a fail: finish() does that).
  function recordLeave(record, script) {
    const next = normalise(record);
    const running = next.scripts[script]?.running;
    if (!running) return { record: next, leaves: 0 };
    running.leaves = Math.min(2, running.leaves + 1);
    return { record: next, leaves: running.leaves };
  }

  // Ends the running test of this script with its result.
  function finish(record, script, now = Date.now(), { passed: didPass = false } = {}) {
    const next = normalise(record);
    const saved = next.scripts[script];
    if (!saved?.running) return next;
    const at = Math.max(Math.floor(now), saved.running.startedAt);
    next.scripts[script] = didPass
      ? { passedAt: at, lastFailedAt: null, running: null }
      : { passedAt: null, lastFailedAt: at, running: null };
    // Normalised again, so passing the last script also ends test mode.
    return normalise(next);
  }

  // The longest a test can take: every item's full time.
  function longestTestMs(script) {
    return itemsFor(script).length * ITEM_SECONDS * 1000;
  }

  // At start-up a test still marked as running was cut short (Skoura closed,
  // crashed or the PC slept), so it counts as a fail. The fail is dated when
  // the test would have ended at the latest, or now if that is sooner, so
  // the hour can't be skipped by closing Skoura mid-test.
  function settleInterrupted(record, now = Date.now()) {
    let next = normalise(record);
    let settled = null;
    SCRIPTS.forEach((script) => {
      const running = next.scripts[script].running;
      if (!running) return;
      const at = Math.max(running.startedAt, Math.min(Math.floor(now), running.startedAt + longestTestMs(script)));
      next = finish(next, script, at, { passed: false });
      settled = script;
    });
    return { record: next, settled };
  }

  return Object.freeze({
    SCRIPTS,
    PASS_PERCENT,
    ITEM_SECONDS,
    COOLDOWN_MS,
    VERSION,
    KATAKANA_EXTRAS,
    WORDS,
    itemsFor,
    wordSpellings,
    wordReading,
    neededToPass,
    testOrder,
    normaliseAnswer,
    isCorrect,
    passes,
    mark,
    emptyRecord,
    normalise,
    setTestMode,
    passed,
    known,
    nextTryAt,
    scriptStatus,
    knowButton,
    countdown,
    runningTest,
    canStart,
    start,
    recordLeave,
    finish,
    longestTestMs,
    settleInterrupted
  });
});
