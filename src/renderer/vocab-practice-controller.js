// Vocab Practice: the Practice tab, built exactly as Kanji Practice is (and
// so as Kana practice). Set up (choose words seen in the deck, by unit,
// by lesson or one at a time), a full-window round, then the results. Kana's
// and Kanji's styles apply through the kanji-practice class. A round runs as
// Kana's do (vocab-practice.js): until the learner ends it, every selected
// word once, or a set number of questions, each next word weighted towards
// the ones answered wrong or slowly, and a missed word coming back a few
// questions later. Every answer adds to the word's progress in the shared
// word record, and each round is saved with Vocab's practice sessions, which
// Profile reads. Loaded on demand by ensureVocabFeature(); setVocabMode()
// shows it.
(function exposeVocabPracticeController(root) {
  "use strict";

  const practice = root.VocabPractice;
  const course = root.VocabCourse;
  const home = root.VocabHome;
  const spelling = root.VocabSpelling;
  const presentation = root.VocabPresentation;
  if (!practice || !course || !home || !spelling || !presentation) throw new Error("Vocab Practice dependencies did not load.");

  const page = elements.vocabWordPracticePage;
  const vocabView = elements.vocabView;
  const byId = (id) => page.querySelector(`#${id}`);
  const ui = {
    kinds: [...page.querySelectorAll("[data-vocab-practice-kind]")],
    asks: [...page.querySelectorAll("[data-vocab-practice-ask]")],
    units: byId("vocabWordPracticeUnits"),
    // Round length and Enter live in the Vocab cog by the tabs (one cog for
    // Home, Practice and Dictionary); the Japanese font is the deck's.
    roundLength: document.getElementById("vocabWordPracticeRoundLength"),
    pressEnter: document.getElementById("vocabWordPracticePressEnter"),
    deckFont: document.getElementById("vocabDeckCardFont"),
    groups: byId("vocabWordPracticeGroups"),
    setup: byId("vocabWordPracticeSetup"),
    setupScroll: byId("vocabWordPracticeSetupScroll"),
    setupScrollbar: byId("vocabWordPracticeSetupScrollbar"),
    setupScrollbarThumb: byId("vocabWordPracticeSetupScrollbarThumb"),
    summaryLine: byId("vocabWordPracticeSummaryLine"),
    mode: byId("vocabWordPracticeMode"),
    start: byId("vocabWordPracticeStart"),
    end: byId("vocabWordPracticeEnd"),
    pill: byId("vocabWordPracticePill"),
    score: byId("vocabWordPracticeScore"),
    time: byId("vocabWordPracticeTime"),
    progress: byId("vocabWordPracticeProgress"),
    track: byId("vocabWordPracticeTrack"),
    cardTop: byId("vocabWordPracticeCardTop"),
    ask: byId("vocabWordPracticeAsk"),
    prompt: byId("vocabWordPracticePrompt"),
    play: byId("vocabWordPracticePlay"),
    form: byId("vocabWordPracticeForm"),
    input: byId("vocabWordPracticeInput"),
    inputLabel: byId("vocabWordPracticeInputLabel"),
    hint: byId("vocabWordPracticeHint"),
    feedback: byId("vocabWordPracticeFeedback"),
    feedbackTitle: byId("vocabWordPracticeFeedbackTitle"),
    reveal: byId("vocabWordPracticeReveal"),
    next: byId("vocabWordPracticeNext"),
    resultsMeta: byId("vocabWordPracticeResultsMeta"),
    resultsRate: byId("vocabWordPracticeResultsRate"),
    resultsScore: byId("vocabWordPracticeResultsScore"),
    resultsAccuracy: byId("vocabWordPracticeResultsAccuracy"),
    resultsTime: byId("vocabWordPracticeResultsTime"),
    resultsResponse: byId("vocabWordPracticeResultsResponse"),
    missed: byId("vocabWordPracticeMissed"),
    noMisses: byId("vocabWordPracticeNoMisses"),
    done: byId("vocabWordPracticeDone")
  };

  const ASK_LABELS = { meaning: "Meaning", japanese: "Japanese", both: "Meaning and Japanese" };
  const LENGTH_LABELS = { endless: "Until I end the session", all: "Every selected word once", 10: "10 questions", 20: "20 questions", 50: "50 questions" };
  const count = (number) => `${number} ${number === 1 ? "word" : "words"}`;
  const status = (id) => root.WordProgressView?.status(id) || {};
  const testPassed = (id) => Boolean(savedVocabQuizProgress().units[id]?.passedAt);
  let round = null;
  let clock = 0;

  const focus = FocusPractice.create({
    name: "vocab-practice",
    view: "vocab",
    root: page,
    // Leaving part way (another tab, Today) keeps the answers given, as Kana
    // keeps a round ended early.
    onLeaveRound: () => {
      saveSession();
      stopRound();
    },
    onStateChange: (state) => {
      vocabView.classList.toggle("is-practice-focus", state !== "setup");
    },
    onSummaryEscape: () => showSetup()
  });
  const updateSetupScrollbar = createScrollbarController(
    ui.setupScroll,
    ui.setupScrollbar,
    ui.setupScrollbarThumb,
    () => !vocabView.hidden && !page.hidden && !ui.setup.hidden,
    "Vocab setup position"
  );

  // ---- Set up -----------------------------------------------------------------

  function settings() {
    return practice.normaliseSettings(vocabData.wordPractice);
  }

  function saveSettings(changes) {
    vocabDataStore.setWordPractice(practice.normaliseSettings({ ...settings(), ...changes }));
    saveVocabData();
  }

  // The same words as the Dictionary: every word seen in the Skoura N5 deck
  // (studied at least once), plus any from a completed lesson.
  function courseRows() {
    return [...home.unitRows(course, status, { testPassed, unlockAll: true }), ...home.collectionRows(course, status)];
  }

  function learnedGroups() {
    const cards = (loadJson(VOCAB_SRS_KEY, null) || {}).cards || {};
    return practice.groupLearned(home.seenWords(courseRows(), (id) => Boolean(cards[id])));
  }

  // Where each learned word was taught, for its spelling and colour.
  function placements(groups) {
    const byWord = new Map();
    groups.forEach((unit) => unit.lessons.forEach((lesson) => lesson.ids.forEach((id) => {
      byWord.set(id, { unitRow: unit.unitRow, lessonRow: lesson.lessonRow });
    })));
    return byWord;
  }

  function selectedIds(groups = learnedGroups()) {
    const learned = placements(groups);
    return settings().selected.filter((id) => learned.has(id));
  }

  function written(id, place) {
    return spelling.spellInUnit(course.wordById(id), place?.unitRow.unit);
  }

  function textOf(id, place) {
    return spelling.plain(written(id, place));
  }

  // A short meaning for a tile or a results row: the first, without brackets.
  function shortMeaning(id) {
    return course.wordById(id).meanings[0].replace(/\s*\([^)]*\)/g, "");
  }

  function unitName(unitRow) {
    return unitRow.kind === "collection" ? `Collection ${unitRow.number}` : `Unit ${unitRow.number}`;
  }

  const listeningAvailable = () => Boolean(root.JapaneseVoice?.available());

  function renderSetup() {
    const groups = learnedGroups();
    const current = settings();
    if (current.unit && !groups.some((unit) => unit.id === current.unit)) current.unit = "";
    const kind = current.kind === "listening" && !listeningAvailable() ? "word" : current.kind;

    [[ui.kinds, "vocabPracticeKind", kind], [ui.asks, "vocabPracticeAsk", current.ask]].forEach(([options, key, value]) => options.forEach((option) => {
      const active = option.dataset[key] === value;
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", String(active));
    }));
    const listening = ui.kinds.find((option) => option.dataset.vocabPracticeKind === "listening");
    listening.disabled = !listeningAvailable();
    listening.title = listening.disabled ? "Listening needs a Japanese voice: set one up in Settings → Reading & audio." : "";
    ui.units.replaceChildren(...[null, ...groups].map((unit) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "kana-group-option";
      option.textContent = unit ? unitName(unit.unitRow) : "All units";
      option.dataset.vocabPracticeUnit = unit ? unit.id : "";
      const active = current.unit === (unit ? unit.id : "");
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", String(active));
      return option;
    }));
    // One deck, so no choice of unit.
    ui.units.hidden = true;
    ui.roundLength.value = current.roundLength;
    ui.pressEnter.checked = current.pressEnter;
    applyFont(practice.FONTS.includes((loadJson(VOCAB_DECK_SETTINGS_KEY, null) || {}).cardFont) ? loadJson(VOCAB_DECK_SETTINGS_KEY, null).cardFont : current.font);

    if (!groups.length) ui.groups.replaceChildren(buildEmpty());
    else ui.groups.replaceChildren(buildDeck(groups));
    updateTiles();
    updateSummary();
    requestAnimationFrame(updateSetupScrollbar);
  }

  // Grammar's empty state (grammar-controller.js makeGrammarLogEmpty), with
  // the way to start the next lesson.
  function buildEmpty() {
    const make = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    const empty = make("section", "grammar-log-empty");
    empty.setAttribute("aria-labelledby", "vocabWordPracticeEmptyTitle");
    const art = make("div", "grammar-log-empty-art");
    art.setAttribute("aria-hidden", "true");
    const ghost = (text) => {
      const tile = make("span", "is-ghost", text);
      tile.lang = "ja";
      return tile;
    };
    const add = make("span", "is-add");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "study-icon");
    svg.setAttribute("focusable", "false");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M12 5v14M5 12h14");
    svg.append(path);
    add.append(svg);
    art.append(ghost("語"), add, ghost("話"));
    const title = make("strong", "", "Practice the words you learn");
    title.id = "vocabWordPracticeEmptyTitle";
    title.tabIndex = -1;
    const copy = make("p", "", "Words appear here the first time you study them in Skoura N5. Pick the ones you want and practice them for as long as you like.");
    empty.append(art, title, copy);
    return empty;
  }

  // Every studied word together, as one of Kanji's levels: the deck's name
  // and how many words, a toggle for each stage (Learning, Young, Mature,
  // Known), Select all and Clear, then a cell for each word in the order
  // they come in the deck, in its stage's colour (as the Dictionary).
  const STAGE_COLOUR = Object.freeze({ new: "indigo", learning: "terracotta", young: "teal", mature: "green", known: "plum" });
  const STAGE_NAME = Object.freeze({ learning: "Learning", young: "Young", mature: "Mature", known: "Known" });
  function buildDeck(groups) {
    const places = placements(groups);
    const ids = [...places.keys()];
    const cards = (loadJson(VOCAB_SRS_KEY, null) || {}).cards || {};
    const stageOf = (id) => root.VocabSrs.stageOf(cards[id]);
    const section = document.createElement("section");
    section.className = "kana-table-section";
    section.setAttribute("aria-labelledby", "vocabWordPracticeDeck");
    const header = document.createElement("div");
    header.className = "practice-group-header";
    const heading = document.createElement("h2");
    heading.id = "vocabWordPracticeDeck";
    heading.textContent = "Skoura N5";
    const studied = document.createElement("small");
    studied.textContent = `${ids.length.toLocaleString("en-GB")} studied`;
    heading.append(studied);
    const actions = document.createElement("div");
    actions.className = "kana-table-actions";
    [["select", "Select all"], ["clear", "Clear"]].forEach(([action, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "practice-group-toggle";
      button.textContent = label;
      button.dataset.vocabPracticeAction = action;
      button.dataset.ids = ids.join(",");
      button.setAttribute("aria-label", `${label}: every studied word`);
      actions.append(button);
    });
    header.append(heading, actions);
    const stagesRow = document.createElement("div");
    stagesRow.className = "vocab-word-practice-stages";
    stagesRow.setAttribute("role", "group");
    stagesRow.setAttribute("aria-label", "Select by stage");
    Object.entries(STAGE_NAME).forEach(([stage, name]) => {
      const stageIds = ids.filter((id) => stageOf(id) === stage);
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "vocab-word-practice-stage";
      toggle.dataset.vocabPracticeStage = stage;
      toggle.dataset.colour = STAGE_COLOUR[stage];
      toggle.dataset.ids = stageIds.join(",");
      toggle.disabled = !stageIds.length;
      const dot = document.createElement("span");
      dot.className = "vh-stage-dot";
      toggle.append(dot, document.createTextNode(`${name} ${stageIds.length.toLocaleString("en-GB")}`));
      toggle.setAttribute("aria-label", `Select the ${stageIds.length} ${name.toLowerCase()} words`);
      stagesRow.append(toggle);
    });
    const grid = document.createElement("div");
    grid.className = "kanji-practice-grid is-words";
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "Studied words");
    ids.forEach((id) => {
      const text = textOf(id, places.get(id));
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "kana-cell";
      cell.dataset.vocabWordId = id;
      cell.dataset.colour = STAGE_COLOUR[stageOf(id)];
      cell.dataset.stage = stageOf(id);
      cell.setAttribute("aria-label", `${text}, ${shortMeaning(id)}`);
      // The meaning under the word is one line with an ellipsis; the whole of it shows on hover.
      cell.title = `${text}, ${shortMeaning(id)}`;
      const glyph = document.createElement("span");
      glyph.className = "kana-cell-glyph";
      glyph.lang = "ja";
      glyph.textContent = text;
      glyph.dataset.length = String(Math.min(9, [...text].length));
      const meaning = document.createElement("small");
      meaning.textContent = shortMeaning(id);
      meaning.setAttribute("aria-hidden", "true");
      cell.append(glyph, meaning);
      grid.append(cell);
    });
    section.append(header, stagesRow, grid);
    return section;
  }

  function updateTiles() {
    const chosen = new Set(settings().selected);
    ui.groups.querySelectorAll(".kana-cell").forEach((cell) => cell.setAttribute("aria-pressed", String(chosen.has(cell.dataset.vocabWordId))));
    ui.groups.querySelectorAll("[data-vocab-practice-stage]").forEach((toggle) => {
      toggle.setAttribute("aria-pressed", toggle.dataset.ids ? practice.selectionState(toggle.dataset.ids.split(","), chosen) : "false");
    });
  }

  function updateSummary() {
    const current = settings();
    const number = selectedIds().length;
    const kind = current.kind === "listening" && listeningAvailable() ? "Listening · " : "";
    ui.summaryLine.textContent = `${count(number)} selected`;
    ui.mode.textContent = `${kind}${ASK_LABELS[current.ask]} · ${LENGTH_LABELS[current.roundLength]}`;
    ui.start.disabled = !number;
  }

  function setSelected(ids, on) {
    const chosen = new Set(settings().selected);
    ids.forEach((id) => (on ? chosen.add(id) : chosen.delete(id)));
    saveSettings({ selected: [...chosen] });
    updateTiles();
    updateSummary();
  }

  ui.groups.addEventListener("click", (event) => {
    const cell = event.target.closest(".kana-cell");
    if (cell) {
      setSelected([cell.dataset.vocabWordId], cell.getAttribute("aria-pressed") !== "true");
      return;
    }
    const stage = event.target.closest("[data-vocab-practice-stage]");
    if (stage) {
      if (stage.dataset.ids) setSelected(stage.dataset.ids.split(","), stage.getAttribute("aria-pressed") !== "true");
      return;
    }
    const action = event.target.closest("[data-vocab-practice-action]");
    if (action) setSelected(action.dataset.ids.split(","), action.dataset.vocabPracticeAction === "select");
  });
  ui.kinds.forEach((option) => option.addEventListener("click", () => {
    saveSettings({ kind: option.dataset.vocabPracticeKind });
    renderSetup();
  }));
  ui.asks.forEach((option) => option.addEventListener("click", () => {
    saveSettings({ ask: option.dataset.vocabPracticeAsk });
    renderSetup();
  }));
  ui.units.addEventListener("click", (event) => {
    const option = event.target.closest("[data-vocab-practice-unit]");
    if (!option) return;
    saveSettings({ unit: option.dataset.vocabPracticeUnit });
    renderSetup();
  });
  ui.roundLength.addEventListener("change", () => { saveSettings({ roundLength: ui.roundLength.value }); updateSummary(); });
  ui.pressEnter.addEventListener("change", () => { saveSettings({ pressEnter: ui.pressEnter.checked }); });
  ui.deckFont?.addEventListener("change", () => {
    saveSettings({ font: ui.deckFont.value });
    applyFont(settings().font);
  });

  // The Japanese font: one setting in the Vocab cog for the study cards and
  // Practice (the tiles, the prompt and the results). Kanji keeps its own.
  function applyFont(font) {
    page.dataset.vocabFont = font;
  }
  ui.start.addEventListener("click", startRound);
  root.JapaneseVoice?.onChange(() => { if (focus.state === "setup" && !page.hidden) renderSetup(); });

  // ---- The round ----------------------------------------------------------------

  function startRound() {
    const groups = learnedGroups();
    const ids = selectedIds(groups);
    if (!ids.length) return;
    const current = settings();
    const listening = current.kind === "listening" && listeningAvailable();
    round = {
      ...practice.createRound(ids, current.roundLength),
      id: `vocab-practice-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      places: placements(groups),
      listening,
      ask: current.ask,
      pressEnter: current.pressEnter,
      cardState: "open",
      announcement: "",
      startedAt: Date.now(),
      dateKey: localDateKey(),
      elapsedSeconds: 0,
      current: null
    };
    ui.pill.textContent = `${listening ? "Listening · " : ""}${ASK_LABELS[current.ask]}`;
    if (listening) root.JapaneseVoice?.prefetch(ids.map((id) => spokenFor(id)));
    focus.show("practice", { focus: false });
    startClock();
    nextQuestion();
  }

  function startClock() {
    clearInterval(clock);
    clock = setInterval(() => {
      if (!round || vocabView.hidden || page.hidden || document.hidden || document.querySelector("dialog[open]")) return;
      round.elapsedSeconds += 1;
      ui.time.textContent = formatTime(round.elapsedSeconds);
    }, 1000);
    ui.time.textContent = formatTime(round?.elapsedSeconds || 0);
  }

  function formatTime(seconds) {
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  // The word as its unit writes it, as the voice says it; where its Deck
  // card says how it is read (wordSay: ～時 is じ in one word and とき in
  // another, 火 か or ひ), that reading.
  function spokenFor(id) {
    const say = root.VocabDeckCards?.cardFor?.(id)?.wordSay;
    if (say) return say;
    const word = course.wordById(id);
    const markup = root.VocabLessonPlayer?.wordMarkup({ ...word, segments: written(id, round?.places.get(id)).segments }) || word.expression;
    return root.JapaneseSpeech?.spokenText(markup) ?? textOf(id, round?.places.get(id));
  }

  function sayCurrent() {
    if (round?.current) root.JapaneseVoice?.speak(spokenFor(round.current.id));
  }

  // Up to this many questions the bar under the focus bar shows a segment
  // per question; a longer round shows one continuous bar, as in Kana.
  const SEGMENT_LIMIT = 30;

  function hintFor(ask) {
    const what = ask === "meaning" ? "Type the meaning in English" : "Type the word in kana or romaji";
    return round.pressEnter ? `${what}, then press Enter.` : `${what}. Correct answers move on by themselves.`;
  }

  function askText(ask) {
    if (round.listening) return ask === "meaning" ? "What does the word you hear mean?" : "Type the word you hear.";
    return ask === "meaning" ? "What does this word mean?" : "How do you say this in Japanese?";
  }

  function nextQuestion() {
    const statsFor = (id) => vocabData.foundation.words[id];
    const id = practice.nextWord(round, { statsFor });
    if (!id) {
      finishRound();
      return;
    }
    const place = round.places.get(id);
    const ask = round.ask === "both" ? (Math.random() < .5 ? "meaning" : "japanese") : round.ask;
    const word = course.wordById(id);
    round.current = { id, ask, startedAt: Date.now() };
    round.cardState = "open";
    ui.cardTop.dataset.colour = place.lessonRow.colour;
    ui.prompt.classList.toggle("is-text-prompt", !round.listening && ask === "japanese");
    ui.prompt.hidden = round.listening;
    ui.play.hidden = !round.listening;
    if (round.listening) {
      ui.prompt.replaceChildren();
    } else if (ask === "meaning") {
      ui.prompt.lang = "ja";
      ui.prompt.replaceChildren();
      presentation.renderWord(ui.prompt, { segments: written(id, place).segments }, { showFurigana: true });
      ui.prompt.querySelectorAll("rt").forEach((reading) => reading.setAttribute("aria-hidden", "true"));
      ui.prompt.dataset.length = String(Math.min(9, [...textOf(id, place)].length));
    } else {
      ui.prompt.lang = "en";
      ui.prompt.textContent = word.meanings[0];
      delete ui.prompt.dataset.length;
    }
    ui.ask.textContent = askText(ask);
    ui.inputLabel.textContent = ask === "meaning" ? "Type the meaning in English" : "Type the word in kana or romaji";
    ui.input.lang = ask === "japanese" ? "ja" : "en";
    ui.input.value = "";
    ui.input.readOnly = false;
    ui.input.classList.remove("input-wrong", "is-correct");
    ui.input.removeAttribute("aria-invalid");
    ui.hint.textContent = hintFor(ask);
    hideFeedback();
    updateBar();
    const said = round.listening ? "Audio prompt." : ui.prompt.textContent;
    focus.announce(`${round.announcement}${ui.ask.textContent} ${said}`);
    round.announcement = "";
    focus.focus(ui.input);
    if (round.listening) setTimeout(sayCurrent, 120);
  }

  function updateBar() {
    const answers = round.correct + round.incorrect;
    ui.score.textContent = `${round.correct}/${answers}`;
    ui.score.setAttribute("aria-label", `${round.correct} of ${answers} correct`);
    // An endless round has no end to count towards; the score says enough.
    const total = practice.roundTotal(round);
    const endless = !total;
    ui.progress.parentElement.hidden = endless;
    ui.track.hidden = endless;
    if (endless) return;
    const asked = Math.min(total, round.asked);
    ui.progress.textContent = `Question ${Math.min(total, asked + (round.answered ? 0 : 1))} of ${total}`;
    const segmented = total <= SEGMENT_LIMIT;
    ui.track.classList.toggle("is-continuous", !segmented);
    ui.track.classList.toggle("is-dense", segmented && total > 15);
    if (!segmented) {
      const fill = document.createElement("span");
      fill.className = "kana-focus-fill";
      fill.style.width = `${Math.round(asked / total * 100)}%`;
      ui.track.replaceChildren(fill);
      return;
    }
    ui.track.replaceChildren(...Array.from({ length: total }, (_, index) => {
      const segment = document.createElement("span");
      if (index < asked) segment.className = "is-done";
      else if (index === asked && !round.answered) segment.className = "is-current";
      return segment;
    }));
  }

  // The tinted panel under the card, as Kanji's: a tick and "Correct" (or
  // "Close enough" for a meaning with a small typo), or a cross and "Not
  // quite", with the answer. Next shows while a right answer waits for Enter.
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

  function answerText(id) {
    const word = course.wordById(id);
    const text = textOf(id, round.places.get(id));
    const reading = text === word.kana ? "" : ` (${word.kana})`;
    return `${text}${reading} means ${word.meanings.join(", ")}`;
  }

  function moveOn(announcement) {
    round.announcement = announcement;
    if (practice.isFinished(round)) finishRound();
    else nextQuestion();
  }

  ui.input.addEventListener("input", (event) => {
    if (!round?.current || round.cardState === "confirm" || round.current.ask !== "japanese" || event.isComposing) return;
    const converted = KanjiSrs.romajiToHiragana(ui.input.value);
    if (converted !== ui.input.value) ui.input.value = converted;
  });
  ui.form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (round?.current) handleAnswer();
  });
  ui.next.addEventListener("click", () => { if (round?.cardState === "confirm") moveOn(""); });
  ui.play.addEventListener("click", () => {
    sayCurrent();
    focus.focus(ui.input);
  });

  // Enter checks the answer. Only the first attempt is scored: a missed card
  // stays on screen with its answer until the learner types it.
  function handleAnswer() {
    const { id, ask } = round.current;
    if (round.cardState === "confirm") {
      moveOn("");
      return;
    }
    const value = ui.input.value.trim();
    const others = round.ids.map((other) => course.wordById(other));
    const result = practice.checkAnswer(course.wordById(id), ask, value, { others });
    if (result.verdict === "empty") return;
    // A slip is pointed out without counting either way.
    if (result.verdict === "nudge") {
      ui.hint.textContent = result.reason === "twin"
        ? "That's another word with this meaning. This one is a different word."
        : ask === "meaning" ? "That looks like Japanese. This one asks for the English meaning." : "That's the meaning. Type the Japanese word, in kana or romaji.";
      focus.announce(ui.hint.textContent);
      return;
    }
    const correct = result.verdict !== "wrong";
    if (round.cardState === "missed") {
      if (correct) moveOn("");
      else ui.input.value = "";
      return;
    }
    record(correct);
    if (correct) {
      // A typo that counts always waits, so the right spelling can be seen.
      const close = result.verdict === "close";
      if (!round.listening && ask === "japanese") sayCurrent();
      if (!round.pressEnter && !close) {
        moveOn("Correct. ");
        return;
      }
      round.cardState = "confirm";
      ui.input.readOnly = true;
      ui.input.classList.add("is-correct");
      updateBar();
      const text = close ? `It's spelled ${result.match}. ${answerText(id)}` : answerText(id);
      showFeedback(true, text, { next: true, title: close ? "Close enough" : "" });
      ui.hint.textContent = "Press Enter for the next one.";
      focus.announce(`${close ? "Close enough" : "Correct"}. ${text}. Press Enter for the next one.`);
      return;
    }
    const carryOn = `Type ${ask === "meaning" ? "the meaning" : "the word"} to carry on.`;
    round.cardState = "missed";
    ui.input.value = "";
    ui.input.classList.add("input-wrong");
    ui.input.setAttribute("aria-invalid", "true");
    updateBar();
    showFeedback(false, answerText(id));
    ui.hint.textContent = carryOn;
    focus.announce(`Incorrect. ${answerText(id)}. ${carryOn}`);
  }

  // The round's score, and the word's progress in the shared word record.
  function record(correct) {
    const { id, startedAt } = round.current;
    const responseMs = Math.max(100, Date.now() - startedAt);
    const firstPass = !Object.hasOwn(round.results, id);
    if (!practice.recordAnswer(round, correct, responseMs)) return;
    // Listening rounds are kept apart, so Profile can show listening on its own.
    logStudyAnswer({ section: "vocab", item: id, ok: correct, ms: responseMs, mode: `${round.listening ? "listening" : "word"}-${round.current.ask || round.ask}` });
    const at = Date.now();
    const previous = vocabData.foundation.words[id];
    const next = practice.recordStats(previous, correct, responseMs, at);
    recordMilestoneVocabAnswer(id, at, correct, firstPass, previous, next);
    vocabDataStore.setFoundationWord(id, next);
    saveVocabData();
  }

  ui.end.addEventListener("click", () => finishRound());

  function stopRound() {
    clearInterval(clock);
    clock = 0;
    root.JapaneseVoice?.stop();
    round = null;
  }

  // The round joins Vocab's practice sessions, which Profile reads. A round
  // with no answers isn't kept.
  function saveSession(completed = false) {
    if (!round || !(round.correct + round.incorrect)) return null;
    const summary = practice.summary(round);
    const endedAt = Date.now();
    vocabDataStore.addFoundationSession({
      id: round.id,
      kind: "word-practice",
      level: JlptLevel.sectionLevel("vocab"),
      startedAt: round.startedAt,
      endedAt,
      dateKey: round.dateKey,
      ...(completed ? { completedOn: localDateKey(new Date(endedAt)) } : {}),
      direction: round.ask,
      listening: round.listening,
      roundLength: String(round.length),
      answers: summary.answers,
      correct: summary.correct,
      incorrect: summary.incorrect,
      totalResponseMs: round.totalResponseMs,
      elapsedSeconds: round.elapsedSeconds,
      coverage: summary.coverage,
      setSize: summary.setSize,
      words: Object.entries(round.results).map(([id, result]) => ({ id, ...result }))
    });
    saveVocabData();
    if (completed) recordN5StudySession("vocab", endedAt, summary.answers);
    return summary;
  }

  function finishRound() {
    if (!round) return;
    const summary = saveSession(round.length === "endless" || practice.isFinished(round));
    if (!summary) {
      stopRound();
      showSetup();
      return;
    }
    showResults(round, summary);
    stopRound();
  }

  function showResults(done, summary) {
    ui.resultsMeta.textContent = `${count(summary.setSize)} · ${done.listening ? "Listening · " : ""}${ASK_LABELS[done.ask]}`;
    ui.resultsRate.textContent = summary.accuracy >= 90 ? "Excellent recall. These words are sticking."
      : summary.accuracy >= 70 ? "Good work. The missed words are worth another round."
        : "Keep going. Another round with the missed words will help.";
    const value = document.createElement("span");
    value.className = "kana-results-score-value";
    value.textContent = String(summary.correct);
    const of = document.createElement("span");
    of.className = "kana-results-score-of";
    of.textContent = ` / ${summary.answers}`;
    ui.resultsScore.replaceChildren(value, of);
    ui.resultsAccuracy.textContent = `${summary.accuracy}%`;
    ui.resultsTime.textContent = formatTime(done.elapsedSeconds);
    ui.resultsResponse.textContent = `${(summary.averageMs / 1000).toFixed(1)}s`;
    ui.noMisses.hidden = summary.missed.length > 0;
    ui.missed.hidden = !summary.missed.length;
    ui.missed.replaceChildren(...summary.missed.map((id) => {
      const place = done.places.get(id);
      const li = document.createElement("li");
      li.dataset.colour = place.lessonRow.colour;
      const glyph = document.createElement("strong");
      glyph.lang = "ja";
      glyph.textContent = textOf(id, place);
      const meaning = document.createElement("small");
      meaning.textContent = shortMeaning(id);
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

  registerRendererController("vocab-practice", {
    elements: ownRendererElements({ prefixes: ["vocabWordPractice"] }),
    // Coming to the tab draws the set up, unless a round or its results are
    // on screen.
    render() {
      if (focus.state === "setup") renderSetup();
    },
    // Another Vocab tab: a round ends (its answers kept), results close.
    leave() {
      focus.release();
    },
    activate() {},
    deactivate() {},
    hasRound: () => focus.state === "practice" && Boolean(round),
    // The question on screen, for tests: the word, "meaning" or "japanese",
    // and the card's state.
    question: () => (round?.current ? { id: round.current.id, ask: round.current.ask, state: round.cardState, number: round.number } : null),
    state: () => focus.state
  });
})(window);
