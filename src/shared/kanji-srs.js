(function exposeKanjiSrs(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KanjiSrs = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createKanjiSrs() {
  "use strict";

  // Kanji levels, lessons and spaced reviews. Each radical, each kanji, and
  // each word made from the course kanji, is an item. A lesson teaches an item
  // and puts it at stage I; every review answered without a mistake moves it
  // up a stage, and a mistake moves it down. Stage V and above counts as
  // known: a kanji opens once its radicals are known, a word once its kanji
  // are, a level is passed once 90% of its kanji are, and known kanji are
  // what "mastered" means for furigana in Grammar.
  //
  // This module is pure: the renderer passes in the course entries, the saved
  // record and the time. Nothing here reads storage or the clock itself.

  const HOUR = 60 * 60 * 1000;
  const DAY = 24 * HOUR;
  const FINISHED = 9;
  const KNOWN_STAGE = 5;
  const LEVEL_UP_SHARE = 0.9;
  // Hours until the next review after reaching each stage (index = stage):
  // 4 and 8 hours, then 1 and 2 days, 1 and 2 weeks, 1 and 4 months.
  const INTERVAL_HOURS = Object.freeze([0, 4, 8, 24, 48, 168, 336, 720, 2880]);
  const STAGE_NUMERALS = Object.freeze(["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"]);
  const GROUPS = Object.freeze([
    Object.freeze({ id: "learning", label: "Learning", stages: Object.freeze([1, 2, 3, 4]) }),
    Object.freeze({ id: "known", label: "Known", stages: Object.freeze([5, 6]) }),
    Object.freeze({ id: "strong", label: "Strong", stages: Object.freeze([7]) }),
    Object.freeze({ id: "expert", label: "Expert", stages: Object.freeze([8]) }),
    Object.freeze({ id: "finished", label: "Finished", stages: Object.freeze([FINISHED]) })
  ]);
  const LESSON_BATCHES = Object.freeze([3, 5, 10]);
  const DEFAULT_LESSON_BATCH = 5;
  const DAILY_LESSON_CAP = 15;
  // The learner picks how many lessons a day (the Kanji gear); 15 to start.
  const DAILY_LESSON_CHOICES = Object.freeze([5, 10, 15, 20, 30]);

  // The 104 N5 kanji in five levels of about twenty, ordered as WaniKani
  // orders them, with the Grammar units as a crutch. Simple kanji come first
  // and difficulty climbs level by level; a kanji always comes after the
  // course kanji it is built from (木 before 本, 休 and 校; 言 before 語);
  // among kanji of a similar difficulty, the ones Grammar writes first come
  // first, and every kanji Grammar Units 1 to 3 write is learned by level 4.
  // tests/kanji-srs-unit.js and tests/content-integrity.js check all of this.
  const LEVELS = Object.freeze([
    "一二三十八人口日月木本山川大小上下子女生",
    "四五六七九土今先学中目手天白入火水千万円",
    "何見書食車高百分半友父母外右左名年出立少",
    "言語飲時雨電駅行午前後間毎校気休来男北足耳曜",
    "話読週長買会聞安新店花社古多金東西南国道魚空"
  ].map((characters) => Object.freeze([...characters])));
  const LEVEL_BY_CHARACTER = new Map(LEVELS.flatMap((characters, index) => characters.map((character) => [character, index + 1])));
  const TEACHING_ORDER = new Map(LEVELS.flat().map((character, index) => [character, index]));
  const KANJI = /[一-鿿]/gu;
  const TYPE_ORDER = Object.freeze({ radical: 0, kanji: 1, word: 2 });
  const radicalsData = typeof module === "object" && module.exports
    ? require("./kanji-radicals-data.js")
    : globalThis.KanjiRadicalsData;
  const mnemonicsData = typeof module === "object" && module.exports
    ? require("./kanji-mnemonics-data.js")
    : globalThis.KanjiMnemonicsData;

  function kanjiItemId(character) {
    return `n5-kanji-${String(character).codePointAt(0).toString(16)}`;
  }

  function radicalItemId(radical) {
    return `radical-${String(radical).codePointAt(0).toString(16)}`;
  }

  function wordItemId(wordId) {
    return `word:${wordId}`;
  }

  function levelOf(character) {
    return LEVEL_BY_CHARACTER.get(character) || 0;
  }

  function stageName(stage) {
    if (stage >= FINISHED) return "Finished";
    const group = groupOf(stage);
    return group ? `${group.label} ${STAGE_NUMERALS[stage]}` : "Not started";
  }

  function groupOf(stage) {
    return GROUPS.find((group) => group.stages.includes(stage)) || null;
  }

  function startOfHour(time) {
    const date = new Date(time);
    date.setMinutes(0, 0, 0);
    return date.getTime();
  }

  function dateKey(time) {
    const date = new Date(time);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function addDays(time, days) {
    const date = new Date(time);
    date.setDate(date.getDate() + days);
    return date.getTime();
  }

  // When an item at this stage is next due. Reviews open at the top of the
  // hour, so items learned together come back together.
  function dueAtFor(stage, now) {
    if (stage >= FINISHED || stage < 1) return 0;
    return startOfHour(now + INTERVAL_HOURS[stage] * HOUR);
  }

  // ---- The course: kanji and words as items --------------------------------

  function visibleWord(word) {
    return (Array.isArray(word?.segments) ? word.segments : [])
      .map((segment) => typeof segment === "string" ? segment : String(segment?.base || ""))
      .join("") || String(word?.expression || "");
  }

  // Items from the kanji entries. A radical joins the level of the first
  // kanji that uses it. A word joins the level of its latest kanji and opens
  // once they are all known; a word with a kanji the course doesn't teach is
  // held back, as WaniKani does.
  function buildCourse(entries) {
    const items = [];
    const words = new Map();
    const radicals = new Map();
    const sorted = (Array.isArray(entries) ? entries : []).filter((entry) => levelOf(entry.character))
      .sort((left, right) => TEACHING_ORDER.get(left.character) - TEACHING_ORDER.get(right.character));
    sorted.forEach((entry) => {
      const level = levelOf(entry.character);
      const parts = radicalsData.partsOf(entry.character);
      parts.forEach((radical) => {
        if (radicals.has(radical)) {
          radicals.get(radical).kanji.push(entry.character);
          return;
        }
        const item = { id: radicalItemId(radical), type: "radical", level, character: radical, name: radicalsData.nameOf(radical), kanji: [entry.character], order: radicals.size };
        radicals.set(radical, item);
        items.push(item);
      });
      const taughtReading = mnemonicsData?.kanjiMnemonic(entry.character)?.reading || entry.onReadings[0] || entry.kunReadings[0];
      items.push({ id: entry.id, type: "kanji", level, character: entry.character, entry, taughtReading, radicalIds: parts.map(radicalItemId), order: TEACHING_ORDER.get(entry.character) });
      (entry.words || []).forEach((word) => { if (!words.has(word.id)) words.set(word.id, word); });
    });
    const courseCharacters = new Set(items.map((item) => item.character));
    const entryByCharacter = new Map(sorted.map((entry) => [entry.character, entry]));
    [...words.values()].forEach((word, index) => {
      const text = visibleWord(word);
      const characters = [...new Set(text.match(KANJI) || [])];
      // Held back until the course teaches every kanji in it.
      if (!characters.length || !characters.every((character) => courseCharacters.has(character))) return;
      items.push({
        id: wordItemId(word.id),
        type: "word",
        level: Math.max(...characters.map(levelOf)),
        text,
        word,
        kanjiIds: characters.map(kanjiItemId),
        // Its kanji's own readings, to spot a kanji reading typed for the word.
        kanjiReadings: characters.flatMap((character) => [...entryByCharacter.get(character).onReadings, ...entryByCharacter.get(character).kunReadings]),
        order: 1000 + index
      });
    });
    items.sort((left, right) => left.level - right.level
      || TYPE_ORDER[left.type] - TYPE_ORDER[right.type]
      || left.order - right.order);
    return { items, byId: new Map(items.map((item) => [item.id, item])) };
  }

  // ---- The saved record ------------------------------------------------------

  function emptySrs() {
    return { version: 1, items: {}, log: {}, mistakes: [], lessonBatch: DEFAULT_LESSON_BATCH, migratedAt: 0, custom: {}, vacationSince: 0, levelSeen: 0, levelReached: 0, courseLearned: false, firstReviewCompletedAt: 0, opened: {}, dailyLessons: DAILY_LESSON_CAP };
  }

  function normaliseItemRecord(value) {
    if (!value || typeof value !== "object") return null;
    const stage = Math.round(Number(value.stage));
    if (!(stage >= 1 && stage <= FINISHED)) return null;
    return {
      stage,
      dueAt: stage >= FINISHED ? 0 : Math.max(0, Number(value.dueAt) || 0),
      learnedAt: Math.max(0, Number(value.learnedAt) || 0),
      reviewedAt: Math.max(0, Number(value.reviewedAt) || 0),
      knownAt: Math.max(0, Number(value.knownAt) || 0),
      correct: Math.max(0, Math.round(Number(value.correct) || 0)),
      incorrect: Math.max(0, Math.round(Number(value.incorrect) || 0)),
      migrated: value.migrated === true
    };
  }

  function normaliseSrs(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const srs = emptySrs();
    Object.entries(source.items && typeof source.items === "object" ? source.items : {}).forEach(([id, record]) => {
      const item = normaliseItemRecord(record);
      if (!item || !/^(n5-kanji-[0-9a-f]+|radical-[0-9a-f]+|word:[\w-]+)$/.test(id)) return;
      if (courseKanjiIds.has(id) && validRecoveryTime(record.lapsedAt) && record.lapsedAt <= item.reviewedAt) {
        item.lapsedAt = record.lapsedAt;
        if (validRecoveryTime(record.recoveredAt) && record.recoveredAt > item.lapsedAt && record.recoveredAt <= item.reviewedAt) {
          item.recoveredAt = record.recoveredAt;
        }
      }
      srs.items[id] = item;
    });
    Object.entries(source.log && typeof source.log === "object" ? source.log : {}).forEach(([key, row]) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !row || typeof row !== "object") return;
      srs.log[key] = {
        reviews: Math.max(0, Math.round(Number(row.reviews) || 0)),
        correct: Math.max(0, Math.round(Number(row.correct) || 0)),
        lessons: Math.max(0, Math.round(Number(row.lessons) || 0)),
        // Time spent on lessons and reviews that day, in ms.
        ms: Math.max(0, Math.round(Number(row.ms) || 0))
      };
    });
    srs.mistakes = (Array.isArray(source.mistakes) ? source.mistakes : [])
      .filter((row) => row && typeof row.id === "string" && Number(row.at) > 0)
      .map((row) => ({ id: row.id, at: Number(row.at) }))
      .slice(-200);
    srs.lessonBatch = LESSON_BATCHES.includes(Number(source.lessonBatch)) ? Number(source.lessonBatch) : DEFAULT_LESSON_BATCH;
    srs.dailyLessons = DAILY_LESSON_CHOICES.includes(Number(source.dailyLessons)) ? Number(source.dailyLessons) : DAILY_LESSON_CAP;
    srs.migratedAt = Math.max(0, Number(source.migratedAt) || 0);
    Object.entries(source.custom && typeof source.custom === "object" ? source.custom : {}).forEach(([id, row]) => {
      const custom = normaliseCustom(row);
      if (/^(n5-kanji-[0-9a-f]+|radical-[0-9a-f]+|word:[\w-]+)$/.test(id) && !customIsEmpty(custom)) srs.custom[id] = custom;
    });
    srs.vacationSince = Math.max(0, Number(source.vacationSince) || 0);
    srs.levelSeen = Math.min(LEVELS.length, Math.max(0, Math.round(Number(source.levelSeen) || 0)));
    srs.levelReached = Math.min(LEVELS.length, Math.max(0, Math.round(Number(source.levelReached) || 0)));
    srs.courseLearned = source.courseLearned === true;
    if (Number.isSafeInteger(source.firstReviewCompletedAt) && source.firstReviewCompletedAt > 0) {
      srs.firstReviewCompletedAt = source.firstReviewCompletedAt;
    }
    // Only lessons not yet taken need remembering as open.
    Object.keys(source.opened && typeof source.opened === "object" ? source.opened : {}).forEach((id) => {
      if (/^(n5-kanji-[0-9a-f]+|radical-[0-9a-f]+|word:[\w-]+)$/.test(id) && !srs.items[id]) srs.opened[id] = true;
    });
    return srs;
  }

  // Practice evidence saved before levels existed becomes a starting stage, so
  // kanji already studied skip their lesson. Reviews for them are spread over
  // the next three days instead of all arriving at once. The practice stats
  // themselves are left exactly as they were.
  const MIGRATION_STAGE = Object.freeze({ secure: KNOWN_STAGE, developing: 4, learning: 2 });

  function migrateFromPractice(progress, masteryState, now) {
    const srs = emptySrs();
    srs.migratedAt = now;
    let spread = 0;
    Object.keys(progress && typeof progress === "object" ? progress : {}).sort().forEach((id) => {
      const stage = MIGRATION_STAGE[masteryState(progress[id])];
      if (!stage || !/^n5-kanji-[0-9a-f]+$/.test(id)) return;
      srs.items[id] = {
        stage,
        dueAt: startOfHour(now + (spread % 3) * DAY + HOUR),
        learnedAt: now,
        reviewedAt: 0,
        knownAt: stage >= KNOWN_STAGE ? now : 0,
        correct: 0,
        incorrect: 0,
        migrated: true
      };
      spread += 1;
    });
    // A kanji already practised does not send the learner back to lessons
    // for its radicals: each radical starts at its highest kanji's stage.
    Object.entries(srs.items).forEach(([id, record]) => {
      const character = String.fromCodePoint(parseInt(id.slice("n5-kanji-".length), 16));
      radicalsData.partsOf(character).forEach((radical) => {
        const radicalId = radicalItemId(radical);
        if ((srs.items[radicalId]?.stage || 0) < record.stage) srs.items[radicalId] = { ...record };
      });
    });
    return srs;
  }

  // ---- Where the learner is ---------------------------------------------------

  function stageOf(srs, id) {
    return srs.items[id]?.stage || 0;
  }

  // An item has passed once it has reached Known, even if it slips back
  // later, as WaniKani counts it. Level-ups and new lessons go by this, so a
  // few lapses never hold a learner back.
  function hasPassed(srs, id) {
    const record = srs.items[id];
    return Boolean(record && (record.stage >= KNOWN_STAGE || record.knownAt > 0));
  }

  function levelRows(course, srs) {
    return LEVELS.map((characters, index) => {
      const level = index + 1;
      const radicals = course.items.filter((item) => item.type === "radical" && item.level === level);
      const kanji = course.items.filter((item) => item.type === "kanji" && item.level === level);
      const words = course.items.filter((item) => item.type === "word" && item.level === level);
      const known = (rows) => rows.filter((item) => stageOf(srs, item.id) >= KNOWN_STAGE).length;
      const kanjiPassed = kanji.filter((item) => hasPassed(srs, item.id)).length;
      const needed = Math.ceil(kanji.length * LEVEL_UP_SHARE);
      return {
        level,
        radicals,
        kanji,
        words,
        radicalsKnown: known(radicals),
        kanjiKnown: known(kanji),
        wordsKnown: known(words),
        kanjiPassed,
        needed,
        passed: kanji.length > 0 && kanjiPassed >= needed
      };
    });
  }

  // The learner's level: one past the run of passed levels from level 1. A
  // level once reached is kept, so a few lapsed kanji never send the learner
  // back a level (or congratulate them twice for the same one).
  function currentLevel(course, srs) {
    const rows = levelRows(course, srs);
    const firstOpen = rows.findIndex((row) => !row.passed);
    const level = firstOpen === -1 ? rows.length : firstOpen + 1;
    if (level > (srs.levelReached || 0)) srs.levelReached = level;
    return srs.levelReached;
  }

  // `unlockAll` is a preview switch: every item counts as open, without
  // changing the learner's record.
  // A lesson once open stays open, so a radical or kanji that lapses before
  // the lesson is taken never takes it away again.
  function isUnlocked(item, srs, level, { unlockAll = false } = {}) {
    if (unlockAll) return true;
    if (srs.opened?.[item.id]) return true;
    if (item.level > level) return false;
    if (item.type === "radical") return true;
    if (item.type === "kanji") return item.radicalIds.every((id) => hasPassed(srs, id));
    return item.kanjiIds.every((id) => hasPassed(srs, id));
  }

  // Items ready for a lesson, in teaching order.
  function availableLessons(course, srs, options = {}) {
    if (srs.vacationSince) return [];
    const level = currentLevel(course, srs);
    const available = course.items.filter((item) => !srs.items[item.id] && isUnlocked(item, srs, level, options));
    if (!options.unlockAll) {
      if (!srs.opened) srs.opened = {};
      available.forEach((item) => { srs.opened[item.id] = true; });
    }
    return available;
  }

  function lessonsToday(srs, now) {
    return srs.log[dateKey(now)]?.lessons || 0;
  }

  // Today's lessons: what is available, up to the daily amount still left.
  function todaysLessons(course, srs, now, options = {}) {
    const available = availableLessons(course, srs, options);
    const left = Math.max(0, (srs.dailyLessons || DAILY_LESSON_CAP) - lessonsToday(srs, now));
    return { available, today: available.slice(0, left), left };
  }

  function dueReviews(course, srs, now) {
    if (srs.vacationSince) return [];
    return course.items.filter((item) => {
      const record = srs.items[item.id];
      return record && record.stage < FINISHED && record.dueAt <= now;
    });
  }

  // Reviews opening in each of the next 24 hours, and on each of the next
  // seven days (today counts what is left of it).
  function forecast(course, srs, now) {
    const records = srs.vacationSince ? [] : course.items.map((item) => srs.items[item.id])
      .filter((record) => record && record.stage < FINISHED && record.dueAt > now);
    const hourStart = startOfHour(now);
    const hours = Array.from({ length: 24 }, (_, index) => {
      const from = hourStart + (index + 1) * HOUR;
      return { at: from, count: records.filter((record) => record.dueAt > now && record.dueAt <= from && record.dueAt > from - HOUR).length };
    });
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const days = Array.from({ length: 7 }, (_, index) => {
      const from = addDays(today.getTime(), index);
      const to = addDays(today.getTime(), index + 1);
      return { at: from, key: dateKey(from), count: records.filter((record) => record.dueAt >= from && record.dueAt < to).length };
    });
    const next = records.reduce((soonest, record) => (!soonest || record.dueAt < soonest ? record.dueAt : soonest), 0);
    return { hours, days, next };
  }

  // How many items sit at each stage from I to VIII.
  function spread(course, srs) {
    const counts = Array(FINISHED + 1).fill(0);
    course.items.forEach((item) => {
      const stage = stageOf(srs, item.id);
      if (stage) counts[stage] += 1;
    });
    return {
      stages: counts.slice(1, FINISHED).map((count, index) => ({ stage: index + 1, numeral: STAGE_NUMERALS[index + 1], count })),
      finished: counts[FINISHED],
      groups: GROUPS.map((group) => ({ ...group, count: group.stages.reduce((total, stage) => total + counts[stage], 0) }))
    };
  }

  // How far through the course the learner is. The first finish line, N5
  // learned, is every lesson taken and 90% of items Known (stage V), the same
  // share that passes a level: waiting for every last item at once would keep
  // a learner who knows the course chasing a few lapses for months. Like a
  // level, it is kept once reached. The last finish line is every item
  // Finished.
  function courseStatus(course, srs) {
    const stages = course.items.map((item) => stageOf(srs, item.id));
    const total = stages.length;
    const started = stages.filter(Boolean).length;
    const known = stages.filter((stage) => stage >= KNOWN_STAGE).length;
    const finished = stages.filter((stage) => stage >= FINISHED).length;
    const kanji = course.items.filter((item) => item.type === "kanji");
    if (total > 0 && started === total && known >= Math.ceil(total * LEVEL_UP_SHARE)) srs.courseLearned = true;
    return {
      total,
      started,
      known,
      finished,
      kanjiTotal: kanji.length,
      kanjiKnown: kanji.filter((item) => stageOf(srs, item.id) >= KNOWN_STAGE).length,
      isNew: started === 0,
      allLearned: started === total,
      allKnown: total > 0 && known === total,
      learned: Boolean(srs.courseLearned),
      allFinished: total > 0 && finished === total
    };
  }

  // A level the learner has reached but not yet been told about. The first
  // look at Home only notes the level, so nobody is congratulated for where
  // they already were.
  function levelUpWaiting(course, srs) {
    const level = currentLevel(course, srs);
    if (!srs.levelSeen) {
      srs.levelSeen = level;
      return 0;
    }
    return level > srs.levelSeen ? level : 0;
  }

  function markLevelSeen(course, srs) {
    srs.levelSeen = currentLevel(course, srs);
  }

  // What to do today, in order: reviews first, then lessons.
  function todaysPlan(course, srs, now, options = {}) {
    const reviews = dueReviews(course, srs, now).length;
    const lessons = todaysLessons(course, srs, now, options);
    const next = reviews ? "reviews" : lessons.today.length ? "lessons" : "done";
    return { reviews, lessons: lessons.today.length, available: lessons.available.length, lessonsDone: lessonsToday(srs, now), next };
  }

  // ---- Answers ---------------------------------------------------------------------

  // A review passes when both questions were answered without a mistake.
  // Mistakes move an item down: half the mistakes rounded up, twice that from
  // stage V, never below stage I.
  function applyReview(record, mistakes, now) {
    const wrong = Math.max(0, Math.round(Number(mistakes) || 0));
    const from = record.stage;
    let stage = from;
    if (!wrong) stage = Math.min(FINISHED, from + 1);
    else stage = Math.max(1, from - Math.ceil(wrong / 2) * (from >= KNOWN_STAGE ? 2 : 1));
    return {
      ...record,
      stage,
      dueAt: dueAtFor(stage, now),
      reviewedAt: now,
      knownAt: stage >= KNOWN_STAGE ? (record.knownAt || now) : record.knownAt,
      correct: record.correct + (wrong ? 0 : 1),
      incorrect: record.incorrect + (wrong ? 1 : 0),
      migrated: false
    };
  }

  function logFor(srs, now) {
    const key = dateKey(now);
    if (!srs.log[key]) srs.log[key] = { reviews: 0, correct: 0, lessons: 0, ms: 0 };
    return srs.log[key];
  }

  // Time spent studying, added to the day it ends on. A stretch longer than
  // the cap counts as the cap, so a break never shows as study.
  function addStudyTime(srs, ms, now, cap = 2 * 60 * 1000) {
    const time = Math.min(Math.max(0, Math.round(Number(ms) || 0)), cap);
    if (!time) return 0;
    const log = logFor(srs, now);
    log.ms = (log.ms || 0) + time;
    return time;
  }

  // Finishing a lesson batch: each item starts at stage I.
  function learnItems(srs, ids, now) {
    ids.forEach((id) => {
      if (srs.items[id]) return;
      srs.items[id] = { stage: 1, dueAt: dueAtFor(1, now), learnedAt: now, reviewedAt: 0, knownAt: 0, correct: 0, incorrect: 0, migrated: false };
      if (srs.opened) delete srs.opened[id];
    });
    logFor(srs, now).lessons += ids.length;
    return srs;
  }

  function reviewItem(srs, id, mistakes, now) {
    const record = srs.items[id];
    if (!record || record.stage >= FINISHED) return null;
    const next = applyReview(record, mistakes, now);
    if (courseKanjiIds.has(id) && validRecoveryTime(now)) {
      if (record.stage >= KNOWN_STAGE && next.stage < KNOWN_STAGE) next.lapsedAt ||= now;
      if (record.stage < KNOWN_STAGE && next.stage >= KNOWN_STAGE && next.lapsedAt && now > next.lapsedAt) {
        next.recoveredAt ||= now;
      }
    }
    srs.items[id] = next;
    const log = logFor(srs, now);
    log.reviews += 1;
    if (!mistakes) log.correct += 1;
    else srs.mistakes = [...srs.mistakes.filter((row) => row.id !== id), { id, at: now }].slice(-200);
    return { from: record.stage, to: next.stage };
  }

  const courseKanjiIds = new Set(LEVELS.flat().map(kanjiItemId));
  const validRecoveryTime = (at) => Number.isSafeInteger(at) && at > 0 && at <= 8.64e15;

  function lapseEvidence(srs, pending) {
    return [...courseKanjiIds].flatMap((id) => {
      const row = pending?.id === id ? pending.before : srs.items[id];
      return row?.lapsedAt ? [{ flaggedAt: row.lapsedAt, recoveredAt: row.recoveredAt }] : [];
    });
  }

  // Items missed in the last 24 hours, newest first.
  function recentMistakes(srs, now) {
    return srs.mistakes.filter((row) => now - row.at < DAY).sort((left, right) => right.at - left.at).map((row) => row.id);
  }

  // ---- The dashboard's numbers ---------------------------------------------------

  function activeOn(srs, key) {
    const row = srs.log[key];
    return Boolean(row && (row.reviews || row.lessons));
  }

  // Days in a row with a lesson or a review. Today only adds once it is done,
  // so an unfinished today does not break the streak.
  function streak(srs, now) {
    let current = 0;
    let day = new Date(now);
    day.setHours(12, 0, 0, 0);
    if (!activeOn(srs, dateKey(day.getTime()))) day = new Date(addDays(day.getTime(), -1));
    while (activeOn(srs, dateKey(day.getTime()))) {
      current += 1;
      day = new Date(addDays(day.getTime(), -1));
    }
    const keys = Object.keys(srs.log).filter((key) => activeOn(srs, key)).sort();
    let best = 0;
    let run = 0;
    let previous = "";
    keys.forEach((key) => {
      const expected = previous ? dateKey(addDays(new Date(`${previous}T12:00:00`).getTime(), 1)) : "";
      run = previous && key === expected ? run + 1 : 1;
      best = Math.max(best, run);
      previous = key;
    });
    const week = Array.from({ length: 7 }, (_, index) => {
      const at = addDays(now, index - 6);
      return { key: dateKey(at), at, active: activeOn(srs, dateKey(at)), today: index === 6 };
    });
    return { current, best: Math.max(best, current), week };
  }

  function totals(srs, now, fromDay, toDay) {
    let reviews = 0;
    let correct = 0;
    for (let offset = fromDay; offset < toDay; offset += 1) {
      const row = srs.log[dateKey(addDays(now, -offset))];
      reviews += row?.reviews || 0;
      correct += row?.correct || 0;
    }
    return { reviews, correct, share: reviews ? correct / reviews : null };
  }

  function reviewStats(srs, now) {
    return {
      today: srs.log[dateKey(now)]?.reviews || 0,
      yesterday: srs.log[dateKey(addDays(now, -1))]?.reviews || 0,
      week: totals(srs, now, 0, 7),
      previousWeek: totals(srs, now, 7, 14)
    };
  }

  // Each day with a lesson or a review, as a study record for Today's and
  // Profile's streaks and Profile's accuracy trend. Lessons alone have no
  // answers, so they count as a study day without a score.
  function studyDays(srs) {
    return Object.entries(srs.log || {})
      .filter(([key, row]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && row && (row.reviews || row.lessons))
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, row]) => {
        const startedAt = new Date(`${key}T12:00:00`).getTime();
        const day = { id: `kanji-srs-${key}`, dateKey: key, startedAt, endedAt: startedAt, answers: row.reviews, lessons: row.lessons };
        if (row.ms > 0) day.elapsedSeconds = Math.round(row.ms / 1000);
        return row.reviews ? { ...day, correct: row.correct, incorrect: row.reviews - row.correct } : day;
      });
  }

  // The course, built once for Today and Profile, which read the saved record
  // without opening the Kanji section.
  let courseCache = null;
  function courseFor(entries) {
    if (!courseCache || courseCache.entries !== entries) courseCache = { entries, course: buildCourse(entries) };
    return courseCache.course;
  }

  // The kanji (not radicals or words) at each point of the course, for Profile.
  function kanjiCounts(course, srs) {
    const counts = { known: 0, learning: 0, notStarted: 0, total: 0 };
    course.items.filter((item) => item.type === "kanji").forEach((item) => {
      const stage = stageOf(srs, item.id);
      counts.total += 1;
      if (stage >= KNOWN_STAGE) counts.known += 1;
      else if (stage) counts.learning += 1;
      else counts.notStarted += 1;
    });
    return counts;
  }

  // Individual reviews are saved as soon as an item is done. Only the end
  // of a nonempty scheduled queue can prove a whole session was completed.
  function sessionItemsCompleted(session) {
    if (!Array.isArray(session?.items) || !session.items.length || !Array.isArray(session.results)) return false;
    const reviewed = new Set(session.results.map((result) => result?.id));
    return session.items.every((item) => typeof item?.id === "string" && reviewed.has(item.id));
  }

  function recordCompletedReview(srs, session, now) {
    if (srs.firstReviewCompletedAt || session?.kind !== "review" || !sessionItemsCompleted(session)
      || !Number.isSafeInteger(now) || now <= 0) return false;
    srs.firstReviewCompletedAt = now;
    return true;
  }

  function milestoneProgress(course, srs) {
    const kanji = kanjiCounts(course, srs);
    const levels = levelRows(course, srs);
    const finishedKanji = levels.flatMap((row) => row.kanji)
      .filter((item) => stageOf(srs, item.id) === FINISHED).length;
    return {
      known: kanji.known,
      total: kanji.total,
      finished: spread(course, srs).finished,
      items: course.items.length,
      finishedKanji,
      levels: levels.map(({ kanjiPassed, needed }) => ({ current: kanjiPassed, target: needed })),
      reviewCompleted: srs.firstReviewCompletedAt > 0
    };
  }

  // ---- Checking typed answers ------------------------------------------------------

  // Romaji typed into a reading box becomes hiragana as you type, the way a
  // Japanese keyboard would. "nn" or "n'" make ん; a doubled consonant makes っ.
  const ROMAJI = {
    a: "あ", i: "い", u: "う", e: "え", o: "お",
    ka: "か", ki: "き", ku: "く", ke: "け", ko: "こ",
    ga: "が", gi: "ぎ", gu: "ぐ", ge: "げ", go: "ご",
    sa: "さ", si: "し", shi: "し", su: "す", se: "せ", so: "そ",
    za: "ざ", zi: "じ", ji: "じ", zu: "ず", ze: "ぜ", zo: "ぞ",
    ta: "た", ti: "ち", chi: "ち", tu: "つ", tsu: "つ", te: "て", to: "と",
    da: "だ", di: "ぢ", du: "づ", de: "で", do: "ど",
    na: "な", ni: "に", nu: "ぬ", ne: "ね", no: "の",
    ha: "は", hi: "ひ", hu: "ふ", fu: "ふ", he: "へ", ho: "ほ",
    ba: "ば", bi: "び", bu: "ぶ", be: "べ", bo: "ぼ",
    pa: "ぱ", pi: "ぴ", pu: "ぷ", pe: "ぺ", po: "ぽ",
    ma: "ま", mi: "み", mu: "む", me: "め", mo: "も",
    ya: "や", yu: "ゆ", yo: "よ",
    ra: "ら", ri: "り", ru: "る", re: "れ", ro: "ろ",
    wa: "わ", wo: "を", nn: "ん", "n'": "ん",
    kya: "きゃ", kyu: "きゅ", kyo: "きょ", gya: "ぎゃ", gyu: "ぎゅ", gyo: "ぎょ",
    sha: "しゃ", shu: "しゅ", sho: "しょ", sya: "しゃ", syu: "しゅ", syo: "しょ", she: "しぇ",
    ja: "じゃ", ju: "じゅ", jo: "じょ", zya: "じゃ", zyu: "じゅ", zyo: "じょ", jya: "じゃ", jyu: "じゅ", jyo: "じょ", je: "じぇ",
    cha: "ちゃ", chu: "ちゅ", cho: "ちょ", tya: "ちゃ", tyu: "ちゅ", tyo: "ちょ", che: "ちぇ",
    nya: "にゃ", nyu: "にゅ", nyo: "にょ", hya: "ひゃ", hyu: "ひゅ", hyo: "ひょ",
    bya: "びゃ", byu: "びゅ", byo: "びょ", pya: "ぴゃ", pyu: "ぴゅ", pyo: "ぴょ",
    mya: "みゃ", myu: "みゅ", myo: "みょ", rya: "りゃ", ryu: "りゅ", ryo: "りょ",
    fa: "ふぁ", fi: "ふぃ", fe: "ふぇ", fo: "ふぉ",
    wi: "うぃ", we: "うぇ", ye: "いぇ", thi: "てぃ", dhi: "でぃ", twu: "とぅ", dwu: "どぅ",
    vu: "ゔ", va: "ゔぁ", vi: "ゔぃ", ve: "ゔぇ", vo: "ゔぉ",
    xa: "ぁ", xi: "ぃ", xu: "ぅ", xe: "ぇ", xo: "ぉ", "-": "ー"
  };

  function romajiToHiragana(value, { final = false } = {}) {
    const text = String(value || "").normalize("NFKC").toLowerCase();
    let output = "";
    let index = 0;
    while (index < text.length) {
      const rest = text.slice(index);
      const letter = rest[0];
      if (!/[a-z'-]/.test(letter)) {
        output += letter;
        index += 1;
        continue;
      }
      // In konnichiha / anna, the first n is ん and the second starts
      // ni / na. Keep a trailing nn undecided until the next key or check.
      if (rest === "nn" && !final) {
        output += rest;
        break;
      }
      if (/^nn[aeiouy]/.test(rest)) {
        output += "ん";
        index += 1;
        continue;
      }
      // A doubled consonant (not n) is a small つ before the next syllable.
      if (/^([bcdfghjkmpqrstvwxyz])\1/.test(rest)) {
        output += "っ";
        index += 1;
        continue;
      }
      // n before a consonant other than y, or at the end once checked, is ん.
      if (letter === "n" && rest.length > 1 && /[^aeiouyn']/.test(rest[1])) {
        output += "ん";
        index += 1;
        continue;
      }
      const match = [3, 2, 1].map((size) => rest.slice(0, size)).find((chunk) => ROMAJI[chunk]);
      if (match) {
        output += ROMAJI[match];
        index += match.length;
        continue;
      }
      if (letter === "n" && rest.length === 1 && final) {
        output += "ん";
        index += 1;
        continue;
      }
      // An unfinished syllable stays as letters until the next key decides it.
      output += rest;
      break;
    }
    return output;
  }

  function hiragana(value) {
    return String(value || "")
      .normalize("NFKC")
      .replace(/[ァ-ヶ]/g, (kana) => String.fromCharCode(kana.charCodeAt(0) - 0x60))
      // A suffix's ～ (as in ～じん) is never typed: じん answers ～人.
      .replace(/[\s・.、。～~〜]/g, "");
  }

  function readingMatches(readings, value) {
    const answer = hiragana(romajiToHiragana(value, { final: true }));
    if (!answer || /[a-z]/.test(answer)) return false;
    return readings.some((reading) => hiragana(reading) === answer);
  }

  // A meaning in lower case without punctuation; `keepLead` keeps a leading
  // "to", "the" or "a", which answers otherwise leave out.
  function plainMeaning(text, { keepLead = false } = {}) {
    const plain = String(text || "").normalize("NFKC").toLowerCase()
      .replace(/[’']/g, "").replace(/[.,!?:"~～]/g, " ").replace(/(^|\s)-+/g, "$1").replace(/\s+/g, " ").trim();
    return keepLead ? plain : plain.replace(/^(?:a|an|the|to)\s+/, "");
  }

  function meaningForms(meaning) {
    return String(meaning).split(/;/).flatMap((part) => {
      const whole = plainMeaning(part.replace(/[()]/g, " "));
      const bare = plainMeaning(part.replace(/\([^)]*\)/g, " "));
      return [whole, bare];
    }).filter(Boolean);
  }

  function meaningMatches(meanings, value) {
    const answer = meaningForms(value)[0];
    if (!answer) return false;
    return meanings.some((meaning) => meaningForms(meaning).includes(answer));
  }

  // What an item asks for. A radical has a name and no reading; a kanji wants
  // the readings of the kind its lesson taught (its on'yomi or its kun'yomi,
  // the taught one first), as WaniKani does; a word its kana and any
  // alternate kana.
  function readingKind(item) {
    return item.entry.onReadings.includes(item.taughtReading) ? "on" : "kun";
  }

  function answersFor(item) {
    if (item.type === "radical") return { meanings: [item.name], readings: [] };
    if (item.type === "kanji") {
      const kind = readingKind(item) === "on" ? item.entry.onReadings : item.entry.kunReadings;
      return {
        meanings: [...item.entry.meanings],
        readings: [item.taughtReading, ...kind.filter((reading) => reading !== item.taughtReading)]
      };
    }
    return {
      meanings: [...item.word.meanings],
      readings: [item.word.kana, ...(item.word.alternateReadings || [])].filter(Boolean)
    };
  }

  // Other answers a meaning question accepts, as WaniKani's hidden "allowed"
  // meanings: everyday words for the same thing, numbers in digits, and dates
  // as "the 2nd". They are never shown, so lessons keep their main meanings.
  const DATES = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"];
  const dateWords = (number) => [DATES[number] || `${number}th`, `the ${DATES[number] || `${number}th`}`, `${number} days`];
  const ACCEPTED_MEANINGS = Object.freeze({
    kanji: Object.freeze({
      "一": ["1"], "二": ["2"], "三": ["3"], "四": ["4"], "五": ["5"], "六": ["6"], "七": ["7"], "八": ["8"], "九": ["9"], "十": ["10"],
      "百": ["100"], "千": ["1000"], "万": ["10000"],
      "上": ["top", "over"], "下": ["under", "bottom"], "先": ["former"], "中": ["in", "center", "centre", "within"],
      "出": ["go out", "come out"], "立": ["stand up"], "間": ["space", "gap"], "気": ["energy", "mood"],
      "足": ["enough"], "会": ["meeting"], "長": ["chief", "head"], "高": ["tall"], "後": ["later", "back"],
      "前": ["in front"], "多": ["much", "lots"], "道": ["street", "path"], "国": ["nation"], "本": ["main", "basis"],
      "人": ["people"], "子": ["kid"], "円": ["round"], "毎": ["each"], "分": ["divide", "share"]
    }),
    word: Object.freeze({
      "一": ["1"], "二": ["2"], "三": ["3"], "四": ["4"], "五": ["5"], "六": ["6"], "七": ["7"], "八": ["8"], "九": ["9"], "十": ["10"],
      "百": ["100"], "千": ["1000"], "万": ["10000"], "千円": ["1000 yen"], "一万円": ["10000 yen"], "百円": ["100 yen"],
      "二日": dateWords(2), "三日": dateWords(3), "四日": dateWords(4), "五日": dateWords(5), "六日": dateWords(6),
      "七日": dateWords(7), "八日": dateWords(8), "九日": dateWords(9), "十日": dateWords(10), "二十日": dateWords(20),
      "上": ["up", "top", "over"], "下": ["down", "bottom"], "上手": ["good at", "skilled", "skillful"], "下手": ["bad at", "not good at", "unskilled", "unskillful"],
      "一人": ["alone", "by yourself", "on your own"], "二人": ["couple", "pair", "two persons"], "一生": ["life", "whole life", "all your life"],
      "入る": ["go in", "come in", "get in"], "出る": ["exit", "get out"], "出す": ["submit", "put out", "send"], "入れる": ["insert", "put into"],
      "休み": ["break", "rest", "vacation", "time off"], "休む": ["be absent", "take a day off", "take a break", "take time off"],
      "前": ["front"], "中": ["in", "within", "center", "centre"], "空く": ["be free", "be empty", "become vacant"],
      "大人": ["grown-up", "grownup", "grown up"], "～人": ["nationality", "person", "person from"], "～月": ["month"],
      "～本": ["long thin things", "long objects", "counter for long things", "cylindrical things", "bottles"],
      "～中": ["throughout", "during"], "～前": ["before"], "～分": ["min"], "見る": ["watch"], "立つ": ["stand"],
      "分かる": ["know", "get it"], "会社": ["office", "firm", "business", "work"], "車": ["automobile"], "電話": ["phone", "call"],
      "高校": ["senior high school", "high school"], "少し": ["a bit", "some", "slightly"], "多い": ["a lot", "lots", "plenty"],
      "新聞": ["paper"], "外国人": ["foreign person"], "外国": ["overseas", "foreign land"],
      "花見": ["flower viewing", "hanami", "cherry blossom viewing"], "入口": ["entry", "way in"], "出口": ["way out"],
      "毎日": ["daily"], "時々": ["occasionally", "at times", "now and then"], "子": ["kid"], "お金": ["cash"], "土": ["dirt"],
      "小川": ["creek"], "大きな": ["large"], "上げる": ["give", "raise up"], "下さい": ["please", "please give me", "please do"],
      "午前": ["am", "a m"], "午後": ["pm", "p m"], "話": ["chat", "conversation", "tale"], "足りる": ["be sufficient", "suffice"],
      "北口": ["north entrance"], "東口": ["east entrance"], "西口": ["west entrance"], "南口": ["south entrance"],
      "先": ["previous", "front"], "水中": ["in the water", "under water"], "外": ["outdoors", "outdoor"],
      "今": ["present", "right now", "at present"], "学生": ["pupil"], "社長": ["boss", "president", "ceo", "company head"],
      "駅": ["train station"], "何～": ["how many", "what"], "人": ["persons"],
      "一本": ["one", "1", "one bottle", "one pen"], "三本": ["three", "3", "three bottles", "three pens"],
      "四人": ["4 people"], "十四日": ["14th", "the 14th", "14 days"], "四時": ["4 o'clock", "4:00", "four"],
      "九時": ["9 o'clock", "9:00", "nine"], "一分": ["1 minute", "a minute"], "三分": ["3 minutes"],
      "一週間": ["a week", "1 week"]
    })
  });

  function acceptedMeanings(item) {
    if (item.type === "radical") return [];
    return ACCEPTED_MEANINGS[item.type]?.[item.type === "word" ? item.text : item.character] || [];
  }

  // ---- The learner's own synonyms and notes, as WaniKani has them ------------------
  // Up to eight synonyms an item's meaning question also accepts, and a note
  // on its meaning and on its reading.

  const MAX_SYNONYMS = 8;
  const MAX_NOTE_LENGTH = 500;
  // A synonym is a short meaning, so it fits on one chip.
  const MAX_SYNONYM_LENGTH = 32;

  function normaliseCustom(value) {
    const source = value && typeof value === "object" ? value : {};
    const synonyms = [];
    (Array.isArray(source.synonyms) ? source.synonyms : []).forEach((synonym) => {
      const text = String(synonym || "").replace(/\s+/g, " ").trim().slice(0, MAX_SYNONYM_LENGTH);
      if (text && !synonyms.some((known) => known.toLowerCase() === text.toLowerCase())) synonyms.push(text);
    });
    const note = (text) => String(text || "").trim().slice(0, MAX_NOTE_LENGTH);
    return { synonyms: synonyms.slice(0, MAX_SYNONYMS), meaningNote: note(source.meaningNote), readingNote: note(source.readingNote) };
  }

  function customIsEmpty(custom) {
    return !custom.synonyms.length && !custom.meaningNote && !custom.readingNote;
  }

  function customFor(srs, id) {
    return normaliseCustom(srs.custom?.[id]);
  }

  // Changes some of an item's synonyms and notes; an item left with none is
  // dropped from the record. Returns what is saved now.
  function setCustom(srs, id, changes) {
    const custom = normaliseCustom({ ...customFor(srs, id), ...changes });
    srs.custom = srs.custom || {};
    if (customIsEmpty(custom)) delete srs.custom[id];
    else srs.custom[id] = custom;
    return custom;
  }

  // ---- Vacation mode and resurrecting, as WaniKani has them -----------------------

  // Vacation freezes every review timer: nothing comes due and no lessons
  // open. Ending it moves every review on by the time away, so each one
  // waits exactly as long as it had left.
  function startVacation(srs, now) {
    if (!srs.vacationSince) srs.vacationSince = now;
  }

  function endVacation(srs, now) {
    if (!srs.vacationSince) return 0;
    const away = Math.max(0, now - srs.vacationSince);
    Object.values(srs.items).forEach((record) => {
      if (record.stage < FINISHED && record.dueAt) record.dueAt = startOfHour(record.dueAt + away);
    });
    srs.vacationSince = 0;
    return away;
  }

  // A Finished item goes back into reviews at stage I.
  function resurrect(srs, id, now) {
    const record = srs.items[id];
    if (!record || record.stage < FINISHED) return false;
    srs.items[id] = { ...record, stage: 1, dueAt: dueAtFor(1, now), knownAt: 0 };
    return true;
  }

  // ---- Checking an answer, as WaniKani does ---------------------------------------

  // How many letters a meaning may be off by and still count: none up to three
  // letters, one up to five, two up to seven, then one more per seven letters.
  function typoAllowance(length) {
    if (length <= 3) return 0;
    if (length <= 5) return 1;
    if (length <= 7) return 2;
    return 2 + Math.floor(length / 7);
  }

  // Letters to add, drop, change or swap to turn one answer into the other.
  function editDistance(left, right) {
    const rows = Array.from({ length: left.length + 1 }, (_, index) => [index]);
    for (let column = 1; column <= right.length; column += 1) rows[0][column] = column;
    for (let i = 1; i <= left.length; i += 1) {
      for (let j = 1; j <= right.length; j += 1) {
        const cost = left[i - 1] === right[j - 1] ? 0 : 1;
        rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
    return rows[left.length][right.length];
  }

  // Every meaning in the course, by the items it belongs to, so a typo never
  // lets through what is really another item's meaning.
  const courseMeanings = new WeakMap();
  function meaningOwners(course) {
    if (!courseMeanings.has(course)) {
      const owners = new Map();
      course.items.forEach((item) => [...answersFor(item).meanings, ...acceptedMeanings(item)].flatMap(meaningForms)
        .forEach((form) => owners.set(form, [...(owners.get(form) || []), item.id])));
      courseMeanings.set(course, owners);
    }
    return courseMeanings.get(course);
  }

  // Words spelled the same as this one, like 一日 いちにち and ついたち.
  const courseTwins = new WeakMap();
  function twinsOf(course, item) {
    if (item.type !== "word") return [];
    if (!courseTwins.has(course)) {
      const bySpelling = new Map();
      course.items.filter((row) => row.type === "word")
        .forEach((row) => bySpelling.set(row.text, [...(bySpelling.get(row.text) || []), row]));
      courseTwins.set(course, bySpelling);
    }
    return (courseTwins.get(course).get(item.text) || []).filter((row) => row.id !== item.id);
  }

  // The verdict on one answer:
  //   correct   right;
  //   close     a meaning with a small typo, which counts, with the right
  //             spelling to show (match);
  //   nudge     not counted either way, try again: a reading in a meaning
  //             question or the reverse ("kind"), a kanji's other kind of
  //             reading ("other-reading", with the kind wanted), or a word
  //             answered with its kanji's reading ("kanji-reading"), or
  //             the reading of a word spelled the same ("twin");
  //   wrong     a mistake.
  // Common words spelled like a course word but not in the course. They count
  // as twins do: the meaning question takes either, and the other word's
  // reading is a nudge ("other-word"), not a mistake.
  const SAME_SPELLING = Object.freeze({
    "一月": Object.freeze([Object.freeze({ kana: "いちがつ", meaning: "January" })])
  });

  function checkAnswer(course, item, ask, value, { synonyms = [] } = {}) {
    const typed = String(value || "").trim();
    if (!typed) return { verdict: "empty" };
    const base = answersFor(item);
    // The meaning question can't tell words spelled alike apart, so either
    // word's meaning counts; the reading question names the one it wants.
    const twins = twinsOf(course, item);
    const others = item.type === "word" ? SAME_SPELLING[item.text] || [] : [];
    const answers = { ...base, meanings: [...base.meanings, ...acceptedMeanings(item), ...twins.flatMap((twin) => answersFor(twin).meanings), ...others.map((other) => other.meaning), ...synonyms] };
    if (ask === "meaning") {
      // A bracketed example copied from the meaning, as in "person from a
      // country (日本人)", isn't a reading.
      if (/[ぁ-ゖァ-ヺ一-鿿]/u.test(typed.replace(/\([^)]*\)/g, ""))) return { verdict: "nudge", reason: "kind" };
      const answer = meaningForms(typed)[0];
      if (!answer) return { verdict: "empty" };
      // A plural or singular of an answer counts too: minute for minutes.
      const forms = answers.meanings.flatMap(meaningForms);
      if (forms.some((form) => form === answer || `${form}s` === answer || form === `${answer}s`)) return { verdict: "correct" };
      const owners = meaningOwners(course).get(answer) || [];
      if (owners.some((id) => id !== item.id)) return { verdict: "wrong" };
      // A typo can fall in a leading "to" too: "tor est" for "to rest".
      const typedWhole = plainMeaning(typed, { keepLead: true });
      const match = answers.meanings.find((meaning) => meaningForms(meaning)
        .some((form) => editDistance(answer, form) <= typoAllowance(form.length))
        || meaning.split(";").some((part) => {
          const whole = plainMeaning(part.replace(/\([^)]*\)/g, " "), { keepLead: true });
          return whole !== plainMeaning(whole) && editDistance(typedWhole, whole) <= typoAllowance(plainMeaning(whole).length);
        }));
      return match ? { verdict: "close", match: match.split(";")[0].trim() } : { verdict: "wrong" };
    }
    if (/[a-z]/i.test(romajiToHiragana(typed, { final: true }))) return { verdict: "nudge", reason: "kind" };
    if (readingMatches(answers.readings, typed)) return { verdict: "correct" };
    if (item.type === "kanji" && readingMatches([...item.entry.onReadings, ...item.entry.kunReadings], typed)) {
      return { verdict: "nudge", reason: "other-reading", wanted: readingKind(item) };
    }
    if (twins.some((twin) => readingMatches(answersFor(twin).readings, typed))) return { verdict: "nudge", reason: "twin" };
    const other = others.find((row) => readingMatches([row.kana], typed));
    if (other) return { verdict: "nudge", reason: "other-word", other };
    if (item.type === "word" && readingMatches(item.kanjiReadings || [], typed)) return { verdict: "nudge", reason: "kanji-reading" };
    return { verdict: "wrong" };
  }

  // ---- Furigana in Grammar -------------------------------------------------------------

  // Kanji the learner has mastered, from the saved Kanji record.
  function masteredCharacters(saved) {
    const items = saved?.srs?.items;
    const mastered = new Set();
    if (!items || typeof items !== "object") return mastered;
    Object.entries(items).forEach(([id, record]) => {
      const match = /^n5-kanji-([0-9a-f]+)$/.exec(id);
      if (match && Number(record?.stage) >= KNOWN_STAGE) mastered.add(String.fromCodePoint(parseInt(match[1], 16)));
    });
    return mastered;
  }

  // A word's furigana can go once every kanji under it is mastered.
  function furiganaHidden(base, mastered) {
    const characters = String(base || "").match(KANJI) || [];
    return characters.length > 0 && characters.every((character) => mastered.has(character));
  }

  return Object.freeze({
    HOUR,
    DAY,
    FINISHED,
    KNOWN_STAGE,
    LEVEL_UP_SHARE,
    INTERVAL_HOURS,
    STAGE_NUMERALS,
    GROUPS,
    LEVELS,
    LESSON_BATCHES,
    DAILY_LESSON_CAP,
    DAILY_LESSON_CHOICES,
    kanjiItemId,
    radicalItemId,
    wordItemId,
    isUnlocked,
    levelOf,
    stageName,
    groupOf,
    dateKey,
    dueAtFor,
    visibleWord,
    buildCourse,
    emptySrs,
    normaliseSrs,
    migrateFromPractice,
    stageOf,
    levelRows,
    currentLevel,
    availableLessons,
    todaysLessons,
    dueReviews,
    forecast,
    spread,
    courseStatus,
    levelUpWaiting,
    markLevelSeen,
    todaysPlan,
    studyDays,
    addStudyTime,
    courseFor,
    kanjiCounts,
    recordCompletedReview,
    sessionItemsCompleted,
    milestoneProgress,
    applyReview,
    learnItems,
    reviewItem,
    lapseEvidence,
    recentMistakes,
    streak,
    reviewStats,
    romajiToHiragana,
    readingMatches,
    meaningMatches,
    answersFor,
    checkAnswer,
    twinsOf,
    readingKind,
    customFor,
    setCustom,
    MAX_SYNONYMS,
    MAX_SYNONYM_LENGTH,
    startVacation,
    endVacation,
    resurrect,
    typoAllowance,
    editDistance,
    masteredCharacters,
    furiganaHidden
  });
});
