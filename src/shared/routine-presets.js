(function initRoutinePresets(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const api = factory(isNode ? require("./task-engine.js") : root.TaskEngine);
  if (isNode) module.exports = api;
  if (root) root.RoutinePresets = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (taskEngine) => {
  "use strict";

  if (!taskEngine?.dailyTaskFromTemplate) throw new Error("Task engine did not load.");

  // A daily routine is a small preset set of tasks for learners who would
  // rather not choose their own. Its tasks are ordinary daily repeating tasks
  // marked with `routinePreset`, so changing or turning off the routine only
  // ever touches those tasks and never the learner's own.

  // How much each tier asks for: minutes for timed practice, a count of
  // grammar lessons or new Anki words, 1 for Kanji's daily reviews and lessons, and 0 to leave
  // that kind of practice out. A level
  // is offered once it has tiers here; until then it shows as coming soon.
  const LEVELS = Object.freeze([
    Object.freeze({
      id: "N5",
      // Learners see the SJP name (jlpt-level.js); the id stays the saved key.
      label: "SJP-5",
      description: "Beginner",
      tiers: Object.freeze({
        light: Object.freeze({ kana: 5, vocab: 5, grammar: 0, kanji: 0, anki: 10 }),
        steady: Object.freeze({ kana: 10, vocab: 10, grammar: 1, kanji: 0, anki: 15 }),
        intensive: Object.freeze({ kana: 15, vocab: 15, grammar: 2, kanji: 1, anki: 20 })
      })
    }),
    Object.freeze({ id: "N4", label: "SJP-4", tiers: null }),
    Object.freeze({ id: "N3", label: "SJP-3", tiers: null }),
    Object.freeze({ id: "N2", label: "SJP-2", tiers: null }),
    Object.freeze({ id: "N1", label: "SJP-1", tiers: null })
  ]);

  const TIERS = Object.freeze([
    Object.freeze({ id: "light", label: "Light", minutes: 15 }),
    Object.freeze({ id: "steady", label: "Steady", minutes: 30 }),
    Object.freeze({ id: "intensive", label: "Intensive", minutes: 60 })
  ]);

  const DEFAULT_CHOICE = Object.freeze({ level: "N5", tier: "light", knowsKana: false, usesAnki: false });

  function levelById(id) {
    return LEVELS.find((level) => level.id === id) || null;
  }

  function levelAvailable(id) {
    return Boolean(levelById(id)?.tiers);
  }

  function tierById(id) {
    return TIERS.find((tier) => tier.id === id) || null;
  }

  // The saved routine choice, or null when it names something this build
  // cannot offer (an unknown tier, or a level that is not available yet).
  function normaliseChoice(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    if (!levelAvailable(source.level) || !tierById(source.tier)) return null;
    return {
      level: source.level,
      tier: source.tier,
      knowsKana: source.knowsKana === true,
      usesAnki: source.usesAnki === true
    };
  }

  // The routine's grammar task: a number of short grammar lessons.
  function grammarLessonTask(lessons) {
    return {
      id: "grammar",
      type: "grammar",
      title: `Complete ${countWord(lessons)} Grammar ${lessons === 1 ? "Lesson" : "Lessons"}`,
      preview: { label: "Grammar", amount: plural(lessons, "lesson") },
      notes: steps([
        "Start this task to open Grammar Lessons.",
        "Take the next open lesson, or redo one you found hard.",
        "Read every section, then try the lesson's Practice.",
        "Read the explanation for anything you miss.",
        `Check this task off when ${lessons === 1 ? "the lesson is" : "the lessons are"} done.`
      ])
    };
  }

  function steps(lines) {
    return lines.map((line, index) => `${index + 1}. ${line}`).join("\n");
  }

  const COUNT_WORDS = ["One", "Two", "Three"];
  const countWord = (count) => COUNT_WORDS[count - 1] || String(count);
  const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

  // Each builder turns an amount into a task template. The wording follows the
  // Add task templates in task-engine.js and only describes what Skoura does.
  const SLOT_BUILDERS = Object.freeze({
    kana: (minutes) => ({
      id: "kana",
      type: "kana",
      durationMinutes: minutes,
      title: `Do Kana Drills for ${minutes} Minutes`,
      preview: { label: "Kana drills", amount: `${minutes} min` },
      notes: steps([
        "Start this task and choose the kana you are learning.",
        `Practice for the full ${minutes} minutes.`,
        "Say each answer out loud before you choose it.",
        "Do not guess. Read every answer you get wrong.",
        "Check your Kana stats and redo your 3 weakest kana."
      ])
    }),
    // The Skoura N5 deck: its reviews and new words each day. How many new
    // words it adds is the deck's own setting (Vocab's cog).
    vocab: (_on, level) => ({
      id: "vocab",
      type: "vocab",
      title: `Study Today's ${level} Vocab Cards`,
      preview: { label: "Vocab deck", amount: "today’s cards" },
      notes: steps([
        "Open Vocab and press Study Now.",
        "Your reviews come first, then today's new words.",
        "Say the word and the sentence out loud before you show the answer.",
        "This task ticks itself off once nothing is left for today."
      ])
    }),
    grammar: (lessons) => grammarLessonTask(lessons),
    kanji: (_on, level) => ({
      id: "kanji",
      type: "kanji",
      kanjiMode: "daily",
      title: `Do Today's ${level} Kanji Reviews and Lessons`,
      preview: { label: "Kanji", amount: "reviews + lessons" },
      notes: steps([
        "Open Kanji and do the reviews that are waiting.",
        "Then take today's lessons, five at a time.",
        "Read every correction before you continue.",
        "This task ticks itself off once nothing is left for today."
      ])
    }),
    anki: (words) => ({
      id: "anki",
      type: "anki",
      ankiMode: "new-words",
      cardGoal: words,
      title: `Study ${words} New Words in Anki`,
      preview: { label: "Anki", amount: plural(words, "new word") },
      notes: steps([
        "Start this task, then open your deck in Anki.",
        `Study ${words} words from your deck’s new cards.`,
        "Read each word aloud and recall its meaning before revealing the answer.",
        "Skoura counts each new Anki note once. If you study on another device, mark the task done when you reach your goal."
      ])
    })
  });

  // The task templates a routine choice adds, in the order they appear on
  // Today. Knowing kana leaves the kana drills out, and the Anki task is left
  // out unless the learner uses Anki.
  function routineTemplates(value) {
    const choice = normaliseChoice(value);
    if (!choice) return [];
    const amounts = levelById(choice.level).tiers[choice.tier];
    const slots = [
      ["kana", choice.knowsKana ? 0 : amounts.kana],
      ["vocab", amounts.vocab],
      ["grammar", amounts.grammar],
      ["kanji", amounts.kanji],
      ["anki", choice.usesAnki ? amounts.anki : 0]
    ];
    return slots
      .filter(([, amount]) => amount > 0)
      .map(([slot, amount]) => SLOT_BUILDERS[slot](amount, choice.level));
  }

  function previewRoutine(value) {
    return routineTemplates(value).map((template) => ({
      slot: template.id,
      type: template.type,
      label: template.preview.label,
      amount: template.preview.amount
    }));
  }

  // Ordinary daily tasks starting on `dateKey`, marked with the chosen tier.
  // `firstOrder` places them after the tasks the learner already has.
  function buildRoutineTasks(value, dateKey, firstOrder = 0) {
    const choice = normaliseChoice(value);
    if (!choice) return [];
    return routineTemplates(choice).map((template, index) => ({
      ...taskEngine.dailyTaskFromTemplate({ ...template, id: `routine-${template.id}` }, dateKey, index),
      order: firstOrder + index,
      routinePreset: choice.tier
    }));
  }

  function isRoutineTask(task) {
    return Boolean(task?.routinePreset);
  }

  // A routine task that is still part of the routine on `todayKey`.
  function isCurrentRoutineTask(task, todayKey) {
    return isRoutineTask(task) && !(taskEngine.isValidDateKey(task.retiredOn) && task.retiredOn <= todayKey);
  }

  // Routine titles once spelled "Practise"; a saved task with the old
  // spelling is still the same routine task.
  const routineTitle = (title) => String(title ?? "").replace(/Practise/g, "Practice");

  function sameRoutineTask(left, right) {
    return left.type === right.type
      && routineTitle(left.title) === routineTitle(right.title)
      && (left.durationMinutes ?? null) === (right.durationMinutes ?? null)
      && (left.ankiMode ?? null) === (right.ankiMode ?? null)
      && (left.cardGoal ?? null) === (right.cardGoal ?? null)
      && (left.kanjiMode ?? null) === (right.kanjiMode ?? null);
  }

  // Works out how to move from the current routine tasks to `nextTasks`
  // (from buildRoutineTasks, or [] to turn the routine off) without touching
  // anything else. A current task that matches a new one is kept, so its
  // completion today still counts. The rest leave the routine: one that
  // already has history is retired from today on, so earlier days keep showing
  // it with its completions, and one with no history at all is removed.
  function planRoutineChange(record, nextTasks, todayKey) {
    const current = (record.tasks || []).filter((task) => isCurrentRoutineTask(task, todayKey));
    const unmatched = [...current];
    const keep = [];
    const add = [];
    const orderedIds = [];
    nextTasks.forEach((next) => {
      const index = unmatched.findIndex((task) => sameRoutineTask(task, next));
      if (index === -1) {
        add.push(next);
        orderedIds.push(next.id);
        return;
      }
      const [task] = unmatched.splice(index, 1);
      keep.push({ id: task.id, routinePreset: next.routinePreset });
      orderedIds.push(task.id);
    });
    const perDayRecords = [record.completions, record.completionDetails, record.logs, record.taskDispositions]
      .map((byKey) => Object.keys(byKey || {}));
    const hasHistory = (taskId) => perDayRecords.some((keys) => keys.some((key) => key.startsWith(`${taskId}::`)));
    const retire = [];
    const remove = [];
    unmatched.forEach((task) => {
      if (task.date >= todayKey && !hasHistory(task.id)) remove.push(task.id);
      else retire.push(task.id);
    });
    const leavingToday = unmatched.filter((task) => taskEngine.taskOccursOn(task, todayKey));
    return {
      keep,
      add,
      retire,
      remove,
      orderedIds,
      leavingToday,
      completedToday: leavingToday.filter((task) => (
        record.completions?.[taskEngine.completionKey(task.id, todayKey)] === true
      ))
    };
  }

  function describeRoutine(value) {
    const choice = normaliseChoice(value);
    if (!choice) {
      return { title: "Off", detail: "No routine tasks are added to Today. Choose a level and tier below to set one up." };
    }
    const tier = tierById(choice.tier);
    const level = LEVELS.find(({ id }) => id === choice.level);
    return {
      title: `${level?.label || choice.level} · ${tier.label}, about ${tier.minutes} min a day`,
      detail: [
        choice.knowsKana ? "Knows kana, so extra vocab instead of kana drills" : "Kana drills included",
        choice.usesAnki ? "Anki included" : "No Anki task"
      ].join(" · ")
    };
  }

  // The 30-day challenge that the routine replaced ran for this many days.
  const RETIRED_CHALLENGE_DAYS = 30;

  function retiredChallengeInProgress(plan) {
    if (!plan || typeof plan !== "object" || !taskEngine.isValidDateKey(plan.startedAt)) return false;
    const completedDays = new Set((Array.isArray(plan.completedDays) ? plan.completedDays : [])
      .filter(taskEngine.isValidDateKey));
    return completedDays.size < RETIRED_CHALLENGE_DAYS;
  }

  // Upgrades a saved accountability record (or one from an old backup) after
  // its tasks are normalised. It drops the retired 30-day challenge
  // (`studyPlan`) and the old Starter Routine seeding flag (`dailyPlan`), and
  // offers the routine setup once to anyone who was part way through the
  // challenge. Tasks, completions, their details, logs and dispositions are
  // left exactly as they are. Returns true when the record changed.
  function upgradeAccountability(record) {
    const before = JSON.stringify(record);
    if (Object.prototype.hasOwnProperty.call(record, "studyPlan")) {
      if (retiredChallengeInProgress(record.studyPlan)) {
        record.onboarded = false;
        record.challengeRetired = true;
      }
      delete record.studyPlan;
    }
    if (typeof record.onboarded !== "boolean") {
      // Nobody was asked before the first-run prompt existed, so anyone who
      // already has tasks, or had the old routine seeded, counts as set up.
      record.onboarded = (Array.isArray(record.tasks) && record.tasks.length > 0)
        || record.dailyPlan?.seeded === true;
    }
    delete record.dailyPlan;
    if (record.onboarded || record.challengeRetired !== true) delete record.challengeRetired;
    record.routine = normaliseChoice(record.routine);
    renameGrammarRoundTasks(record);
    return JSON.stringify(record) !== before;
  }

  // Grammar Practice rounds were replaced by grammar lessons. A routine task
  // that asked for rounds keeps its id, days and completions, and now asks
  // for the same number of lessons.
  function renameGrammarRoundTasks(record) {
    (Array.isArray(record.tasks) ? record.tasks : []).forEach((task) => {
      if (!isRoutineTask(task) || task.type !== "grammar") return;
      const match = /^Complete (\w+) Grammar Rounds?$/.exec(String(task.title || ""));
      if (!match) return;
      const count = [1, 2, 3, 4, 5].find((number) => countWord(number) === match[1]) || 1;
      const replacement = grammarLessonTask(count);
      task.title = replacement.title;
      task.notes = replacement.notes;
    });
  }

  // Reading Practice was removed from Skoura. A saved reading task, from the
  // routine or the learner's own, becomes a general study task with the same
  // title and notes, so its days and completions stay in the history. A
  // current routine one also leaves the routine the way planRoutineChange
  // moves a task out: retired from today on when it has history or has
  // already started, removed when it has neither. Runs on the saved record
  // before its tasks are normalised. Returns true when the record changed.
  function retireReadingTasks(record, todayKey) {
    if (!Array.isArray(record?.tasks)) return false;
    const readingTasks = record.tasks.filter((task) => task?.type === "reading");
    if (!readingTasks.length) return false;
    const leaving = readingTasks.filter((task) => isCurrentRoutineTask(task, todayKey));
    const change = planRoutineChange({ ...record, tasks: leaving }, [], todayKey);
    const retire = new Set(change.retire);
    const remove = new Set(change.remove);
    record.tasks = record.tasks
      .filter((task) => !(task?.type === "reading" && remove.has(task.id)))
      .map((task) => {
        if (task?.type !== "reading") return task;
        return { ...task, type: "general", ...(retire.has(task.id) ? { retiredOn: todayKey } : {}) };
      });
    return true;
  }

  // Whether the learner uses Anki with Skoura (Settings › Connections, or
  // "I use Anki" in Welcome). A saved answer always wins. Someone set up
  // before the choice existed is counted as an Anki user when anything shows
  // they used it: the routine's Anki box, an Anki task still on Today, a
  // saved or running Anki session, or a review capture that once reached
  // AnkiConnect. Returns true or false, or null when nothing on this PC can
  // tell yet (the Anki history database is still to be asked).
  function resolveUsesAnki({ saved, routine, tasks, sessionCount, captureSeen, activeSession, todayKey } = {}) {
    if (typeof saved === "boolean") return saved;
    const ankiTask = (Array.isArray(tasks) ? tasks : []).some((task) => task?.type === "anki"
      && !(taskEngine.isValidDateKey(task.retiredOn) && task.retiredOn <= todayKey));
    if (routine?.usesAnki === true || ankiTask || Number(sessionCount) > 0 || captureSeen === true || Boolean(activeSession)) return true;
    return null;
  }

  return {
    LEVELS,
    TIERS,
    DEFAULT_CHOICE,
    levelAvailable,
    tierById,
    normaliseChoice,
    previewRoutine,
    buildRoutineTasks,
    isRoutineTask,
    isCurrentRoutineTask,
    planRoutineChange,
    describeRoutine,
    upgradeAccountability,
    resolveUsesAnki,
    retireReadingTasks
  };
});
