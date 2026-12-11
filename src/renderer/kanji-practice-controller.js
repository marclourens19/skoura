// Kanji Practice: built exactly like Kana practice. Set up (choose from the
// kanji or words learned in lessons, by level), a full-window round, then the
// results. Kana's styles apply through the kanji-practice class. Answers are
// checked as reviews check them (typos and your synonyms count) except that
// any reading of a kanji counts. Kanji answers count as practice evidence in
// kanjiData.progress and each round is saved to kanjiData.sessions, which
// Profile and Today read; reviews and stages are not touched.
(function kanjiPracticeController(root) {
  "use strict";

  const srsApi = root.KanjiSrs;
  const foundation = root.KanjiFoundation;
  const page = document.querySelector("#kanjiPracticePage");
  const kanjiView = document.querySelector("#kanjiView");
  const byId = (id) => page.querySelector(`#${id}`);
  const ui = {
    kinds: [...page.querySelectorAll("[data-kanji-kind]")],
    asks: [...page.querySelectorAll("[data-kanji-ask]")],
    levels: byId("kanjiPracticeLevels"),
    taskNote: byId("kanjiPracticeTaskNote"),
    // Round length and Enter sit in the Kanji gear, in the header.
    roundLength: document.getElementById("kanjiPracticeRoundLength"),
    pressEnter: document.getElementById("kanjiPracticePressEnter"),
    groups: byId("kanjiPracticeGroups"),
    setupScroll: byId("kanjiPracticeSetupScroll"),
    summaryLine: byId("kanjiPracticeSummaryLine"),
    mode: byId("kanjiPracticeMode"),
    start: byId("kanjiPracticeStart"),
    end: byId("kanjiPracticeEnd"),
    pill: byId("kanjiPracticePill"),
    score: byId("kanjiPracticeScore"),
    time: byId("kanjiPracticeTime"),
    progress: byId("kanjiPracticeProgress"),
    track: byId("kanjiPracticeTrack"),
    cardTop: byId("kanjiPracticeCardTop"),
    ask: byId("kanjiPracticeAsk"),
    prompt: byId("kanjiPracticePrompt"),
    form: byId("kanjiPracticeForm"),
    input: byId("kanjiPracticeInput"),
    inputLabel: byId("kanjiPracticeInputLabel"),
    hint: byId("kanjiPracticeHint"),
    feedback: byId("kanjiPracticeFeedback"),
    feedbackTitle: byId("kanjiPracticeFeedbackTitle"),
    reveal: byId("kanjiPracticeReveal"),
    next: byId("kanjiPracticeNext"),
    resultsMeta: byId("kanjiPracticeResultsMeta"),
    resultsTitle: byId("kanjiPracticeResultsTitle"),
    missedTitle: byId("kanjiPracticeMissedTitle"),
    resultsRate: byId("kanjiPracticeResultsRate"),
    resultsScore: byId("kanjiPracticeResultsScore"),
    resultsAccuracy: byId("kanjiPracticeResultsAccuracy"),
    resultsTime: byId("kanjiPracticeResultsTime"),
    resultsResponse: byId("kanjiPracticeResultsResponse"),
    missed: byId("kanjiPracticeMissed"),
    noMisses: byId("kanjiPracticeNoMisses"),
    done: byId("kanjiPracticeDone")
  };

  // Each level has a colour, as each Kana row does.
  const LEVEL_COLOURS = ["indigo", "terracotta", "green", "plum", "teal"];
  const ASK_LABELS = { meaning: "Meaning", reading: "Reading", both: "Meaning and reading" };
  const LENGTH_LABELS = { endless: "Until I end the session", all: "Every selected item once", 10: "10 questions", 20: "20 questions", 50: "50 questions" };
  // Kanji or words: what each is called, and where its choices are saved.
  const KINDS = {
    kanji: { one: "kanji", many: "kanji", title: "Kanji", key: "selected" },
    word: { one: "word", many: "words", title: "Words", key: "selectedWords" }
  };
  const settings = () => kanjiData.practice;
  const kind = () => KINDS[settings().kind] || KINDS.kanji;
  const count = (number) => `${number} ${number === 1 ? kind().one : kind().many}`;
  const course = srsApi.buildCourse(foundation.ENTRIES);
  let round = null;
  let clock = 0;

  const focus = FocusPractice.create({
    name: "kanji",
    view: "kanji",
    root: page,
    carry: [document.querySelector("#kanjiTaskCountdown")],
    onLeaveRound: () => stopRound(),
    onStateChange: (state) => {
      kanjiView.classList.toggle("is-practice-focus", state !== "setup");
    },
    onSummaryEscape: () => showSetup()
  });

  // ---- Set up -----------------------------------------------------------------

  // The kanji or words learned in a lesson (any stage), in course order.
  function learnedItems() {
    return course.items.filter((item) => item.type === settings().kind && srsApi.stageOf(kanjiData.srs, item.id));
  }

  function selectedIds() {
    return settings()[kind().key];
  }

  function selectedItems() {
    const learned = new Set(learnedItems().map((item) => item.id));
    return selectedIds().filter((id) => learned.has(id)).map((id) => course.byId.get(id)).filter(Boolean);
  }

  function textOf(item) {
    return item.type === "word" ? item.text : item.character;
  }

  // A short meaning for a tile or a results row: the first, without brackets.
  function shortMeaning(item) {
    const meanings = item.type === "word" ? item.word.meanings : item.entry.meanings;
    return meanings[0].replace(/\s*\([^)]*\)/g, "");
  }

  function save() {
    saveKanjiData();
  }

  function renderSetup() {
    const learned = learnedItems();
    const levels = [...new Set(learned.map((item) => item.level))];
    if (settings().level && !levels.includes(settings().level)) settings().level = 0;

    [[ui.kinds, "kanjiKind", settings().kind], [ui.asks, "kanjiAsk", settings().ask]].forEach(([options, key, value]) => options.forEach((option) => {
      const active = option.dataset[key] === value;
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", String(active));
    }));
    ui.levels.replaceChildren(...[0, ...levels].map((level) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "kana-group-option";
      option.textContent = level ? `Level ${level}` : "All levels";
      option.dataset.kanjiLevel = String(level);
      const active = settings().level === level;
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", String(active));
      return option;
    }));
    ui.levels.hidden = levels.length < 2;
    ui.roundLength.value = settings().roundLength;
    ui.pressEnter.checked = settings().pressEnter;

    if (!learned.length) {
      // Grammar's empty-state card, as Vocab Practice has it: two ghost tiles
      // with a plus, what fills the page, and the way to start a lesson.
      const words = settings().kind === "word";
      const empty = document.createElement("section");
      empty.className = "grammar-log-empty kanji-practice-empty";
      empty.setAttribute("aria-labelledby", "kanjiPracticeEmptyTitle");
      const art = document.createElement("div");
      art.className = "grammar-log-empty-art";
      art.setAttribute("aria-hidden", "true");
      const ghost = (text) => {
        const tile = document.createElement("span");
        tile.className = "is-ghost";
        tile.lang = "ja";
        tile.textContent = text;
        return tile;
      };
      const add = document.createElement("span");
      add.className = "is-add";
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("class", "study-icon");
      svg.setAttribute("focusable", "false");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M12 5v14M5 12h14");
      svg.append(path);
      add.append(svg);
      art.append(...(words ? [ghost("言"), add, ghost("葉")] : [ghost("漢"), add, ghost("字")]));
      const title = document.createElement("strong");
      title.id = "kanjiPracticeEmptyTitle";
      title.tabIndex = -1;
      title.textContent = `Practice the ${kind().many} you learn`;
      const text = document.createElement("p");
      text.textContent = words
        ? "Words come after their kanji. Learn a few kanji and their words appear here. Pick the ones you want and practice them for as long as you like."
        : "Finish a lesson and its kanji appear here. Pick the ones you want and practice them for as long as you like.";
      const actions = document.createElement("div");
      actions.className = "grammar-log-empty-actions";
      const toHome = () => document.querySelector("#kanjiHomeTab").click();
      const start = document.createElement("button");
      start.type = "button";
      start.id = "kanjiPracticeStartLessons";
      start.className = "button grammar-button-primary";
      start.textContent = "Start Lessons";
      // Kanji Home, then its own Start Lessons, so today's batch opens.
      start.addEventListener("click", () => {
        toHome();
        requestAnimationFrame(() => {
          const begin = document.querySelector("#kanjiHomeStartLessons");
          if (begin && !begin.disabled) begin.click();
        });
      });
      const go = document.createElement("button");
      go.type = "button";
      go.id = "kanjiPracticeGoToLessons";
      go.className = "button grammar-button-outline";
      go.textContent = "Go to lessons";
      go.addEventListener("click", toHome);
      actions.append(start, go);
      empty.append(art, title, text, actions);
      ui.groups.replaceChildren(empty);
    } else {
      ui.groups.replaceChildren(...levels
        .filter((level) => !settings().level || level === settings().level)
        .map((level) => buildLevel(level, learned.filter((item) => item.level === level))));
    }
    updateTiles();
    updateSummary();
    renderTaskNote();
    requestAnimationFrame(() => root.updateKanjiPracticeSetupScrollbar?.());
  }

  // One level, laid out like one of Kana's tables: a header with Select all
  // and Clear, then a cell for each learned kanji or word in the level's colour.
  function buildLevel(level, items) {
    const colour = LEVEL_COLOURS[(level - 1) % LEVEL_COLOURS.length];
    const headingId = `kanjiPracticeLevel-${level}`;
    const ids = items.map((item) => item.id);
    const section = document.createElement("section");
    section.className = "kana-table-section";
    section.setAttribute("aria-labelledby", headingId);
    const header = document.createElement("div");
    header.className = "practice-group-header";
    const heading = document.createElement("h2");
    heading.id = headingId;
    heading.textContent = `Level ${level}`;
    const learnedCount = document.createElement("small");
    learnedCount.textContent = `${items.length} learned`;
    heading.append(learnedCount);
    const actions = document.createElement("div");
    actions.className = "kana-table-actions";
    [["select", "Select all"], ["clear", "Clear"]].forEach(([action, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "practice-group-toggle";
      button.textContent = label;
      button.dataset.kanjiAction = action;
      button.dataset.ids = ids.join(",");
      button.setAttribute("aria-label", `${label}: level ${level}`);
      actions.append(button);
    });
    header.append(heading, actions);
    const grid = document.createElement("div");
    grid.className = `kanji-practice-grid${settings().kind === "word" ? " is-words" : ""}`;
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-labelledby", headingId);
    items.forEach((item) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "kana-cell";
      cell.dataset.kanjiId = item.id;
      cell.dataset.colour = colour;
      cell.setAttribute("aria-label", `${textOf(item)}, ${shortMeaning(item)}`);
      // The meaning under the kanji is one line with an ellipsis; the whole of it shows on hover.
      cell.title = `${textOf(item)}, ${shortMeaning(item)}`;
      const glyph = document.createElement("span");
      glyph.className = "kana-cell-glyph";
      glyph.lang = "ja";
      glyph.textContent = textOf(item);
      glyph.dataset.length = String(Math.min(9, [...textOf(item)].length));
      const meaning = document.createElement("small");
      meaning.textContent = shortMeaning(item);
      meaning.setAttribute("aria-hidden", "true");
      cell.append(glyph, meaning);
      grid.append(cell);
    });
    section.append(header, grid);
    return section;
  }

  // A daily Kanji task's goal, as Kana shows it above its tables.
  function renderTaskNote() {
    const task = activeKanjiTask && !activeKanjiTask.completed ? activeKanjiTask : null;
    ui.taskNote.hidden = !task;
    if (!task) return;
    const minutes = Math.max(1, Math.round(Number(task.durationSeconds || 0) / 60));
    const title = accountability.tasks.find((item) => item.id === task.taskId)?.title || "Kanji task";
    ui.taskNote.textContent = task.startedAt
      ? `${title}: your ${minutes} minute goal continues when you start practicing.`
      : `${title}: a ${minutes} minute goal. The timer starts with your first round and only counts while you practice.`;
  }

  function updateTiles() {
    const chosen = new Set(selectedIds());
    ui.groups.querySelectorAll(".kana-cell").forEach((cell) => cell.setAttribute("aria-pressed", String(chosen.has(cell.dataset.kanjiId))));
  }

  function updateSummary() {
    const number = selectedItems().length;
    ui.summaryLine.textContent = `${count(number)} selected`;
    ui.mode.textContent = `${ASK_LABELS[settings().ask]} · ${LENGTH_LABELS[settings().roundLength]}`;
    ui.start.disabled = !number;
  }

  function setSelected(ids, on) {
    const chosen = new Set(selectedIds());
    ids.forEach((id) => (on ? chosen.add(id) : chosen.delete(id)));
    settings()[kind().key] = [...chosen];
    save();
    updateTiles();
    updateSummary();
  }

  ui.groups.addEventListener("click", (event) => {
    const cell = event.target.closest(".kana-cell");
    if (cell) {
      setSelected([cell.dataset.kanjiId], cell.getAttribute("aria-pressed") !== "true");
      return;
    }
    const action = event.target.closest("[data-kanji-action]");
    if (action) setSelected(action.dataset.ids.split(","), action.dataset.kanjiAction === "select");
  });
  ui.kinds.forEach((option) => option.addEventListener("click", () => {
    settings().kind = option.dataset.kanjiKind;
    settings().level = 0;
    save();
    renderSetup();
  }));
  ui.asks.forEach((option) => option.addEventListener("click", () => {
    settings().ask = option.dataset.kanjiAsk;
    save();
    renderSetup();
  }));
  ui.levels.addEventListener("click", (event) => {
    const option = event.target.closest("[data-kanji-level]");
    if (!option) return;
    settings().level = Number(option.dataset.kanjiLevel);
    save();
    renderSetup();
  });
  ui.roundLength.addEventListener("change", () => { settings().roundLength = ui.roundLength.value; save(); updateSummary(); });
  ui.pressEnter.addEventListener("change", () => { settings().pressEnter = ui.pressEnter.checked; save(); });
  ui.start.addEventListener("click", startRound);

  // ---- The round ----------------------------------------------------------------

  function shuffle(rows) {
    const copy = [...rows];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[swap]] = [copy[swap], copy[index]];
    }
    return copy;
  }

  function askFor() {
    if (settings().ask !== "both") return settings().ask;
    return Math.random() < .5 ? "meaning" : "reading";
  }

  function levelColour(item) {
    return LEVEL_COLOURS[(item.level - 1) % LEVEL_COLOURS.length];
  }

  function startRound() {
    const items = selectedItems();
    if (!items.length) return;
    const length = settings().roundLength;
    const total = length === "endless" ? 0 : length === "all" ? items.length : Number(length);
    round = {
      id: `kanji-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: settings().kind,
      items,
      total,
      deck: [],
      retries: [],
      number: 0,
      asked: 0,
      cardState: "open",
      announcement: "",
      correct: 0,
      incorrect: 0,
      missed: new Map(),
      results: {},
      totalResponseMs: 0,
      startedAt: Date.now(),
      dateKey: localDateKey(),
      elapsedSeconds: 0,
      current: null,
      answered: false
    };
    beginOrResumeKanjiTaskTimer();
    ui.pill.textContent = settings().kind === "word" ? `Words · ${ASK_LABELS[settings().ask]}` : ASK_LABELS[settings().ask];
    focus.show("practice", { focus: false });
    startClock();
    nextQuestion();
  }

  function startClock() {
    clearInterval(clock);
    clock = setInterval(() => {
      if (!round || kanjiView.hidden || document.hidden || document.querySelector("dialog[open]")) return;
      round.elapsedSeconds += 1;
      ui.time.textContent = formatTime(round.elapsedSeconds);
    }, 1000);
    ui.time.textContent = formatTime(round?.elapsedSeconds || 0);
  }

  function formatTime(seconds) {
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  // The next item: a missed one that is due, or the next from a shuffled
  // deck that refills once it runs out.
  function drawItem() {
    const due = round.retries.findIndex((row) => row.at <= round.number);
    if (due !== -1) return round.retries.splice(due, 1)[0].item;
    if (!round.deck.length) {
      round.deck = shuffle(round.items);
      if (round.current && round.deck.length > 1 && round.deck[0].id === round.current.item.id) round.deck.push(round.deck.shift());
    }
    return round.deck.shift();
  }

  // Up to this many questions the bar under the focus bar shows a segment
  // per question; a longer round shows one continuous bar, as in Kana.
  const SEGMENT_LIMIT = 30;

  // Every reading Practice accepts: any reading of a kanji, a word's own.
  function readingsOf(item) {
    return item.type === "word"
      ? [...new Set([item.word.kana, ...(item.word.alternateReadings || []), ...srsApi.twinsOf(course, item).map((twin) => twin.word.kana)].filter(Boolean))]
      : [...item.entry.onReadings, ...item.entry.kunReadings];
  }

  function meaningsOf(item) {
    return item.type === "word" ? item.word.meanings : item.entry.meanings;
  }

  function hintFor(ask) {
    const what = ask === "meaning" ? "Type the meaning in English" : "Type the reading in romaji or kana";
    return settings().pressEnter ? `${what}, then press Enter.` : `${what}. Correct answers move on by themselves.`;
  }

  function nextQuestion() {
    round.number += 1;
    const item = drawItem();
    const ask = askFor();
    const what = item.type === "word" ? "word" : "kanji";
    round.current = { item, ask, startedAt: Date.now() };
    round.answered = false;
    round.cardState = "open";
    ui.cardTop.dataset.colour = levelColour(item);
    ui.prompt.textContent = textOf(item);
    ui.prompt.dataset.length = String(Math.min(5, [...textOf(item)].length));
    ui.ask.textContent = ask === "meaning" ? `What does this ${what} mean?` : `How do you read this ${what}?`;
    ui.inputLabel.textContent = ask === "meaning" ? "Type the meaning in English" : "Type the reading in kana or romaji";
    ui.input.lang = ask === "reading" ? "ja" : "en";
    ui.input.value = "";
    ui.input.readOnly = false;
    ui.input.classList.remove("input-wrong", "is-correct");
    ui.input.removeAttribute("aria-invalid");
    ui.hint.textContent = hintFor(ask);
    hideFeedback();
    updateBar();
    focus.announce(`${round.announcement}${ui.ask.textContent} ${textOf(item)}`);
    round.announcement = "";
    focus.focus(ui.input);
  }

  function updateBar() {
    const answers = round.correct + round.incorrect;
    ui.score.textContent = `${round.correct}/${answers}`;
    ui.score.setAttribute("aria-label", `${round.correct} of ${answers} correct`);
    // An endless round has no end to count towards; the score says enough.
    const endless = !round.total;
    ui.progress.parentElement.hidden = endless;
    ui.track.hidden = endless;
    if (endless) return;
    const asked = Math.min(round.total, round.asked);
    ui.progress.textContent = `Question ${Math.min(round.total, asked + (round.answered ? 0 : 1))} of ${round.total}`;
    const segmented = round.total <= SEGMENT_LIMIT;
    ui.track.classList.toggle("is-continuous", !segmented);
    ui.track.classList.toggle("is-dense", segmented && round.total > 15);
    if (!segmented) {
      const fill = document.createElement("span");
      fill.className = "kana-focus-fill";
      fill.style.width = `${Math.round(asked / round.total * 100)}%`;
      ui.track.replaceChildren(fill);
      return;
    }
    ui.track.replaceChildren(...Array.from({ length: round.total }, (_, index) => {
      const segment = document.createElement("span");
      if (index < asked) segment.className = "is-done";
      else if (index === asked && !round.answered) segment.className = "is-current";
      return segment;
    }));
  }

  // The tinted panel under the card, as Kana's: a tick and "Correct" (or
  // "Close enough" for a meaning with a small typo), or a cross and "Not
  // quite", with the answers. Next shows while a right answer waits for Enter.
  function showFeedback(correct, text, { next = false, title = "" } = {}) {
    ui.feedback.hidden = false;
    ui.feedback.classList.toggle("is-correct", correct);
    ui.feedback.classList.toggle("is-wrong", !correct);
    ui.feedbackTitle.textContent = title || (correct ? "Correct" : "Not quite");
    ui.reveal.hidden = false;
    ui.reveal.classList.toggle("is-correct", correct);
    ui.reveal.textContent = text;
    ui.next.hidden = !next;
  }

  function hideFeedback() {
    ui.feedback.hidden = true;
    ui.reveal.hidden = true;
    ui.reveal.classList.remove("is-correct");
    ui.next.hidden = true;
  }

  function answerText(item, ask) {
    return ask === "meaning"
      ? `${textOf(item)} means ${meaningsOf(item).join(", ")}`
      : `${textOf(item)} reads ${readingsOf(item).join("、")}`;
  }

  function moveOn(announcement) {
    round.announcement = announcement;
    if (round.total && round.asked >= round.total) finishRound();
    else nextQuestion();
  }

  ui.input.addEventListener("input", (event) => {
    if (!round?.current || round.cardState === "confirm" || round.current.ask !== "reading" || event.isComposing) return;
    const converted = srsApi.romajiToHiragana(ui.input.value);
    if (converted !== ui.input.value) ui.input.value = converted;
  });

  ui.form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (round?.current) handleAnswer();
  });
  ui.next.addEventListener("click", () => { if (round?.cardState === "confirm") moveOn(""); });

  // The shared review check, with one difference: any reading of a kanji
  // counts, so a kanji's other kind of reading is right here.
  function check(item, ask, value) {
    const result = srsApi.checkAnswer(course, item, ask, value, { synonyms: srsApi.customFor(kanjiData.srs, item.id).synonyms });
    // Practice shows a word without saying which of two words spelled the
    // same it means, so the other word's reading counts too (一日 as いちにち
    // or ついたち).
    if (result.verdict === "nudge" && ["other-reading", "twin", "other-word"].includes(result.reason)) return { verdict: "correct" };
    return result;
  }

  // Enter checks the answer. Only the first attempt is scored: a missed card
  // stays on screen with its answers until the learner types one of them.
  function handleAnswer() {
    const { item, ask } = round.current;
    if (round.cardState === "confirm") {
      moveOn("");
      return;
    }
    const value = ui.input.value.trim();
    const result = check(item, ask, value);
    if (result.verdict === "empty") return;
    // A slip is pointed out without counting either way: an answer of the
    // wrong kind, or a word answered with its kanji's reading.
    if (result.verdict === "nudge") {
      ui.hint.textContent = result.reason === "kanji-reading"
        ? "That's how its kanji are read on their own. This word is read differently."
        : ask === "meaning" ? "That looks like a reading. This one asks for the English meaning." : "Type the reading in kana or romaji, like “nichi”.";
      return;
    }
    const correct = result.verdict !== "wrong";
    if (round.cardState === "missed") {
      if (correct) moveOn("");
      else ui.input.value = "";
      return;
    }
    round.answered = true;
    round.asked += 1;
    record(item, ask, correct);
    if (correct) {
      // A typo that counts always waits, so the right spelling can be seen.
      const close = result.verdict === "close";
      if (!settings().pressEnter && !close) {
        moveOn("Correct. ");
        return;
      }
      round.cardState = "confirm";
      if (ask === "reading") ui.input.value = srsApi.romajiToHiragana(value, { final: true });
      ui.input.readOnly = true;
      ui.input.classList.add("is-correct");
      updateBar();
      const text = close ? `It's spelled ${result.match}. ${answerText(item, ask)}` : answerText(item, ask);
      showFeedback(true, text, { next: true, title: close ? "Close enough" : "" });
      ui.hint.textContent = "Press Enter for the next one.";
      focus.announce(`${close ? "Close enough" : "Correct"}. ${text}. Press Enter for the next one.`);
      return;
    }
    const carryOn = `Type ${ask === "meaning" ? "the meaning" : "a reading"} to carry on.`;
    round.cardState = "missed";
    ui.input.value = "";
    ui.input.classList.add("input-wrong");
    ui.input.setAttribute("aria-invalid", "true");
    updateBar();
    showFeedback(false, answerText(item, ask));
    ui.hint.textContent = carryOn;
    focus.announce(`Incorrect. ${answerText(item, ask)}. ${carryOn}`);
  }

  // Practice evidence, as the old Practice tab recorded it: per kanji and per
  // direction, with the days it was answered right. Words keep only the
  // round's own results.
  function record(item, ask, correct) {
    const responseMs = Math.max(100, Date.now() - round.current.startedAt);
    const result = round.results[item.id] || { correct: 0, incorrect: 0 };
    if (correct) {
      round.correct += 1;
      result.correct += 1;
    } else {
      round.incorrect += 1;
      result.incorrect += 1;
      round.missed.set(item.id, item);
      // A missed item comes back a few questions later.
      if (round.items.length > 1 && settings().roundLength !== "all") round.retries.push({ item, at: round.number + 3 + Math.floor(Math.random() * 3) });
    }
    round.results[item.id] = result;
    round.totalResponseMs += responseMs;
    logStudyAnswer({ section: "kanji", item: item.id, ok: correct, ms: responseMs, mode: `practice-${ask}` });
    if (item.type === "kanji") {
      const stats = foundation.normaliseStats(kanjiData.progress[item.entry.id]);
      const mode = stats.modes[ask];
      const today = localDateKey();
      stats.shown += 1;
      stats.lastSeenAt = Date.now();
      if (!stats.firstSeenAt) stats.firstSeenAt = stats.lastSeenAt;
      stats.totalResponseMs += responseMs;
      mode.totalResponseMs += responseMs;
      if (correct) {
        stats.correct += 1;
        mode.correct += 1;
        if (!stats.correctDays.includes(today)) stats.correctDays = [...stats.correctDays, today].slice(-30);
      } else {
        stats.incorrect += 1;
        mode.incorrect += 1;
      }
      kanjiData.progress[item.entry.id] = stats;
    }
    save();
  }

  ui.end.addEventListener("click", () => finishRound());

  function stopRound() {
    clearInterval(clock);
    clock = 0;
    round = null;
  }

  function finishRound() {
    if (!round) return;
    const answers = round.correct + round.incorrect;
    if (!answers) {
      stopRound();
      showSetup();
      return;
    }
    const endedAt = Date.now();
    const completed = !round.total || round.asked >= round.total;
    kanjiData.sessions = [{
      id: round.id,
      level: JlptLevel.sectionLevel("kanji"),
      startedAt: round.startedAt,
      endedAt,
      dateKey: round.dateKey,
      ...(completed ? { completedOn: localDateKey(new Date(endedAt)) } : {}),
      kind: round.kind,
      direction: settings().ask,
      setSize: round.items.length,
      coverage: Object.keys(round.results).length,
      correct: round.correct,
      incorrect: round.incorrect,
      totalResponseMs: round.totalResponseMs,
      elapsedSeconds: round.elapsedSeconds,
      results: Object.entries(round.results).map(([entryId, result]) => ({ entryId, ...result }))
    }, ...kanjiData.sessions].slice(0, 200);
    save();
    if (completed) recordN5StudySession("kanji", endedAt, answers);
    showResults(round, answers);
    stopRound();
  }

  function showResults(done, answers) {
    const names = KINDS[done.kind];
    const accuracy = Math.round(done.correct / answers * 100);
    ui.resultsTitle.textContent = `${names.title} round finished`;
    ui.missedTitle.textContent = `Missed ${names.many}`;
    ui.resultsMeta.textContent = `${done.items.length} ${done.items.length === 1 ? names.one : names.many} · ${ASK_LABELS[settings().ask]}`;
    ui.resultsRate.textContent = accuracy >= 90 ? `Excellent recall. These ${names.many} are sticking.` : accuracy >= 70 ? `Good work. The missed ${names.many} are worth another round.` : `Keep going. Another round with the missed ${names.many} will help.`;
    ui.resultsScore.replaceChildren();
    const value = document.createElement("span");
    value.className = "kana-results-score-value";
    value.textContent = String(done.correct);
    const of = document.createElement("span");
    of.className = "kana-results-score-of";
    of.textContent = ` / ${answers}`;
    ui.resultsScore.append(value, of);
    ui.resultsAccuracy.textContent = `${accuracy}%`;
    ui.resultsTime.textContent = formatTime(done.elapsedSeconds);
    ui.resultsResponse.textContent = `${(done.totalResponseMs / answers / 1000).toFixed(1)}s`;
    const missed = [...done.missed.values()];
    ui.noMisses.hidden = missed.length > 0;
    ui.missed.hidden = !missed.length;
    ui.missed.classList.toggle("is-words", done.kind === "word");
    ui.missed.replaceChildren(...missed.map((item) => {
      const li = document.createElement("li");
      li.dataset.colour = levelColour(item);
      const glyph = document.createElement("strong");
      glyph.lang = "ja";
      glyph.textContent = textOf(item);
      const meaning = document.createElement("small");
      meaning.textContent = shortMeaning(item);
      li.append(glyph, meaning);
      return li;
    }));
    focus.show("summary", { focus: ui.done });
  }

  function showSetup() {
    focus.show("setup", { focus: false });
    renderSetup();
  }

  ui.done.addEventListener("click", showSetup);

  root.KanjiPractice = Object.freeze({
    // Coming to the tab draws the set up, unless a round or its results are
    // on screen.
    render() {
      if (focus.state === "setup") renderSetup();
    },
    pause() {},
    hasRound: () => focus.state === "practice" && Boolean(round),
    // The question on screen, for tests: the item and "meaning" or "reading".
    question: () => (round?.current ? { id: round.current.item.id, ask: round.current.ask, state: round.cardState } : null),
    state: () => focus.state
  });
})(window);
