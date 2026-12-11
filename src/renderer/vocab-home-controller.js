// Vocab home controller: Home (the Skoura N5 deck, laid out as Kanji's home)
// and the Dictionary. The Lessons and Portfolio tabs were removed on 26
// November 2026.
// It only draws: the rows come from VocabHome, spellings from VocabSpelling
// and progress from the shared word record (WordProgressView). Loaded on
// demand by ensureVocabFeature(); setVocabMode() shows it.
(function exposeVocabHomeController(root) {
  "use strict";

  const course = root.VocabCourse;
  const home = root.VocabHome;
  const spelling = root.VocabSpelling;
  const presentation = root.VocabPresentation;
  if (!course || !home || !spelling || !presentation) throw new Error("Vocab home dependencies did not load.");

  const decksPage = elements.vocabDecksPage;
  const dictionaryPage = elements.vocabDictionaryPage;
  const PAGES = Object.freeze({ decks: decksPage, dictionary: dictionaryPage });

  const status = (id) => root.WordProgressView?.status(id) || {};
  const testPassed = (id) => Boolean(savedVocabQuizProgress().units[id]?.passedAt);
  const plural = (count, word) => `${Number(count).toLocaleString("en-GB")} ${word}${count === 1 ? "" : "s"}`;

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeButton(className, text, handler) {
    const button = make("button", className, text);
    button.type = "button";
    button.addEventListener("click", handler);
    return button;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";
  const ICON_PATHS = Object.freeze({
    check: "M5 12.5l4.5 4.5L19 7.5",
    chevron: "M9 5l7 7-7 7"
  });

  function icon(name) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "study-icon");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", ICON_PATHS[name]);
    svg.append(path);
    return svg;
  }

  function afterDraw() {
    if (typeof root.updateVocabHomeScrollbar === "function") requestAnimationFrame(root.updateVocabHomeScrollbar);
  }

  // Whether the page is at the top, kept as it scrolls, so going back to
  // the top after a page is drawn doesn't make the browser lay it out at
  // once to find out (65 ms on a first visit with a long history).
  let atTop = true;
  elements.vocabHomeScroll.addEventListener("scroll", () => {
    atTop = elements.vocabHomeScroll.scrollTop === 0;
  }, { passive: true });

  function scrollToTop() {
    if (!atTop) elements.vocabHomeScroll.scrollTop = 0;
    atTop = true;
  }


  // ---- Home: the Skoura N5 deck ---------------------------------------------------

  // Laid out as Kanji's home: the deck (New / Learn / Due) beside Practice,
  // the forecast and correct reviews, and deck progress. Every word in Vocab
  // is in the deck, in course order; the ones with a card so far
  // (vocab-deck-cards.js) can be studied. Scheduling is VocabSrs (FSRS); the
  // record of every card and answer is saved under VOCAB_SRS_KEY.
  const DECK_NAME = "Skoura N5";
  const srs = root.VocabSrs;
  const deckCards = root.VocabDeckCards;
  const deckWords = (() => {
    const ids = new Set();
    course.LESSONS.forEach((lesson) => lesson.words.forEach((id) => { if (course.wordById(id)) ids.add(id); }));
    return Object.freeze([...ids]);
  })();
  const cardIds = Object.freeze(deckWords.filter((id) => deckCards?.cardFor(id)));
  const number = (value) => value.toLocaleString("en-GB");

  // The cog's settings, kept with the deck (VocabSrs.deckSettings: Today
  // reads them too).
  const deckSettings = () => srs.deckSettings(loadJson(VOCAB_DECK_SETTINGS_KEY, null));
  const srsOptions = () => ({ desiredRetention: deckSettings().retention });
  const limits = () => { const settings = deckSettings(); return { newPerDay: settings.newPerDay, maxReviews: settings.maxReviews }; };
  // Kept in memory (persistence.js readRecord): a rating changes the kept
  // record, and its text is written once with the next save.
  const loadStore = () => readRecord(VOCAB_SRS_KEY, srs.normalise);
  const saveStore = (store) => writeRecord(VOCAB_SRS_KEY, store);

  // A word is seen once it has been studied in the deck (it has a card), and
  // known once it has graduated to reviews (or was known before the deck).
  // Each stage's colour, everywhere a word shows in Vocab (Home's tiles, the
  // Dictionary, Practice): blue while new, then the colour of the stage it's
  // in, and purple once it's known (VocabSrs.stageOf, KNOWN_DAYS).
  const STAGE_COLOUR = Object.freeze({ new: "indigo", learning: "terracotta", young: "teal", mature: "green", known: "plum" });
  const STAGE_NAME = Object.freeze({ new: "New", learning: "Learning", young: "Young", mature: "Mature", known: "Known" });
  let seenCards = {};
  const stageOfWord = (id, cards = seenCards) => srs.stageOf(cards[id]);
  const knownInDeck = (id) => stageOfWord(id) === "known";
  function seenDeckWords() {
    const cards = seenCards = loadStore().cards;
    const rows = [...home.unitRows(course, status, { testPassed, unlockAll: true }), ...home.collectionRows(course, status)];
    return home.seenWords(rows, (id) => Boolean(cards[id]));
  }

  function deckToday(store = loadStore()) {
    return srs.today(store, cardIds, Date.now(), limits(), srsOptions());
  }

  function card(className, titleText, titleId) {
    const section = make("section", `kh-card ${className}`);
    if (titleText) {
      const title = make("h2", "kh-card-title", titleText);
      title.id = titleId;
      section.setAttribute("aria-labelledby", titleId);
      section.append(title);
    }
    return section;
  }

  // Kanji's big title with a count pill, under a small kicker.
  function headline(kicker, titleText, count, titleId) {
    const head = make("div", "kh-headline");
    head.append(make("span", "kh-headline-kicker", kicker));
    const line = make("div", "kh-headline-line");
    const title = make("h2", "kh-headline-title", titleText);
    title.id = titleId;
    title.tabIndex = -1;
    line.append(title, make("span", "kh-headline-count", number(count)));
    head.append(line);
    return head;
  }

  function arrowButton(className, text, handler) {
    const node = makeButton(`button kh-arrow-button ${className}`, "", handler);
    const arrow = icon("chevron");
    arrow.classList.add("kh-arrow");
    node.append(make("span", "", text), arrow);
    return node;
  }

  function wordTiles(ids, limit = 3) {
    const list = make("ul", "kh-preview");
    list.setAttribute("aria-hidden", "true");
    const cards = loadStore().cards;
    ids.slice(0, limit).forEach((id) => {
      const tile = make("span", "kh-item-tile is-word vh-word-tile", spelling.plain(spelling.spell(course.wordById(id))));
      tile.lang = "ja";
      tile.dataset.stage = stageOfWord(id, cards);
      const li = make("li");
      li.append(tile);
      list.append(li);
    });
    if (ids.length > limit) list.append(make("li", "kh-preview-more", `+${ids.length - limit}`));
    return list;
  }

  function renderDecks() {
    const store = loadStore();
    const queue = deckToday(store);
    const page = make("div", "kh-dashboard vh-deck-dashboard");
    page.append(makeDeckCard(queue), makePracticeCard(), makeForecastCard(store), makeMemoryCard(store), makeSpreadCard(store));
    decksPage.replaceChildren(page);
  }

  // Today's study, as Kanji's Lessons card: the deck, its New / Learn / Due,
  // today's new words as tiles, Study Now and Deck Options (the cog).
  function makeDeckCard(queue) {
    const counts = queue.counts;
    const section = card("kh-door-card vh-deck-card");
    section.setAttribute("aria-labelledby", "vocabDecksTitle");
    section.append(headline("Today's", DECK_NAME, counts.new + counts.learn + counts.due, "vocabDecksTitle"));
    const line = make("p", "kh-card-note vh-deck-line");
    line.id = "vocabDeckCounts";
    [["new", "is-new", "new"], ["learn", "is-learn", "learning"], ["due", "is-due", "due"]].forEach(([key, tone, name], index) => {
      if (index) line.append(make("span", "vh-deck-dot", "·"));
      const part = make("span", `vh-deck-part ${tone}`);
      const value = make("strong", "", number(counts[key]));
      value.dataset.count = key;
      part.append(value, document.createTextNode(` ${name}`));
      line.append(part);
    });
    section.append(line, wordTiles([...queue.learning, ...queue.reviews, ...queue.fresh]));
    const actions = make("div", "kh-door-actions");
    const study = arrowButton("kh-button-primary", "Study Now", startStudy);
    study.id = "vocabDeckStudy";
    study.disabled = !(counts.new + counts.learn + counts.due);
    const options = arrowButton("kh-button-outline", "Deck Options", () => {
      const cog = document.querySelector("#vocabDeckSettingsButton");
      if (cog?.getAttribute("aria-expanded") !== "true") cog?.click();
    });
    options.id = "vocabDeckOptions";
    actions.append(study, options);
    section.append(actions);
    return section;
  }

  // Any time, outside the deck: Free Practice with the words learned so
  // far, or the Dictionary.
  function makePracticeCard() {
    const learned = seenDeckWords().length;
    const section = card("kh-door-card vh-practice-card");
    section.setAttribute("aria-labelledby", "vocabHomePracticeTitle");
    section.append(headline("Any time you like", "Practice", learned, "vocabHomePracticeTitle"),
      make("p", "kh-card-note", learned
        ? `Drill the ${plural(learned, "word")} you've studied, as long as you like, or look any word up.`
        : "Words join Practice the first time you study them. Drill them as long as you like, or look any word up. It doesn't change your deck."));
    const actions = make("div", "kh-door-actions");
    const practice = arrowButton("kh-button-primary", "Free Practice", () => setVocabMode("word-practice"));
    practice.id = "vocabHomeFreePractice";
    const lookUp = arrowButton("kh-button-outline", "Open Dictionary", () => setVocabMode("dictionary"));
    lookUp.id = "vocabHomeOpenDictionary";
    actions.append(practice, lookUp);
    section.append(actions);
    return section;
  }

  // Study Now opens here, in place of Home. Front: the word and its sentence,
  // nothing else. Show answer (Space) flips it: furigana, meaning,
  // the sentence's English, Word and Sentence audio, and the picture with
  // its links. Then Again / Hard / Good / Easy (1 to 4, Space for Good),
  // each with when the card would come back (VocabSrs.preview). Each answer
  // is saved, and the next card is chosen as the guide says: learning cards
  // that are due, then reviews, then new cards; then learning cards due
  // within 20 minutes when nothing else is left.
  const RATINGS = Object.freeze([
    ["again", "Again", "terracotta", "Forgot it, or got it wrong"],
    ["hard", "Hard", "amber", "Right, with effort"],
    ["good", "Good", "green", "Recalled it comfortably"],
    ["easy", "Easy", "indigo", "Knew it immediately"]
  ]);
  // The words studied on each of the last 7 days, in the forecast's style:
  // the bar is that day's answers, split by the rating given (Again, Hard,
  // Good, Easy in the rating buttons' colours); the number is how many
  // different words were studied.
  function makeForecastCard(store) {
    const section = card("kh-forecast-card vh-studied-card", "Words studied", "vocabForecastTitle");
    const days = srs.history(store, Date.now(), srsOptions());
    const max = Math.max(1, ...days.map((day) => day.answers));
    const list = make("ol", "kh-forecast vh-studied");
    list.setAttribute("aria-label", "Words studied each day this week");
    days.forEach((day, index) => {
      const label = index === 0 ? "Today" : index === 1 ? "Yesterday" : new Date(day.at).toLocaleDateString(undefined, { weekday: "long" });
      const row = make("li", `kh-forecast-row${day.words ? "" : " is-empty"}`);
      const bar = make("span", "kh-forecast-bar vh-studied-bar");
      RATINGS.forEach(([key, , colour], rating) => {
        if (!day.ratings[rating]) return;
        const part = make("span", "vh-studied-part");
        part.dataset.colour = colour;
        part.dataset.rating = key;
        part.style.width = `${day.ratings[rating] / max * 100}%`;
        bar.append(part);
      });
      const breakdown = RATINGS.map(([, name], rating) => `${name} ${day.ratings[rating]}`).join(", ");
      row.title = day.answers ? breakdown : "Nothing studied";
      row.append(make("span", "kh-forecast-day", label), bar, make("strong", "kh-forecast-count", number(day.words)), make("span", "kh-forecast-total", number(day.answers)));
      row.setAttribute("aria-label", `${label}: ${plural(day.words, "word")} studied${day.answers ? `, ${plural(day.answers, "answer")}: ${breakdown}` : ""}`);
      list.append(row);
    });
    const legend = make("p", "vh-studied-legend");
    legend.setAttribute("aria-hidden", "true");
    RATINGS.forEach(([, name, colour]) => {
      const item = make("span", "vh-studied-key");
      const swatch = make("span", "vh-studied-swatch");
      swatch.dataset.colour = colour;
      item.append(swatch, document.createTextNode(name));
      legend.append(item);
    });
    legend.append(make("span", "vh-studied-cols", "words · answers"));
    section.append(list, legend);
    return section;
  }

  // Memory, on Kanji's gauge: the share of reviews remembered over the past
  // 7 days (Hard, Good or Easy on a review; the deck's true retention),
  // against the desired retention in the cog. Within 3 points of it is on
  // target (green). Well below, the gauge stays blue and suggests fewer new
  // words; well above, more. Below: the past 30 days and words forgotten.
  function makeMemoryCard(store) {
    const section = card("kh-accuracy-card vh-memory-card", "Memory", "vocabAccuracyTitle");
    const stats = srs.reviewStats(store, Date.now(), srsOptions());
    const target = deckSettings().retention;
    const percent = (value) => value === null ? "None yet" : `${Math.round(value * 100)}%`;
    const share = stats.week;
    const onTarget = share !== null && Math.abs(share - target) <= .03;
    const body = make("div", "kh-accuracy-body");
    const gauge = make("div", `kh-gauge${share === null ? " is-empty" : share >= target - .03 ? " is-zone" : ""}`);
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 120 66");
    svg.setAttribute("class", "kh-gauge-svg");
    svg.setAttribute("aria-hidden", "true");
    const filled = Math.round((share || 0) * 15);
    for (let index = 0; index < 15; index += 1) {
      const angle = Math.PI - (index + .5) / 15 * Math.PI;
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", String(60 + Math.cos(angle) * 42));
      line.setAttribute("y1", String(60 - Math.sin(angle) * 42));
      line.setAttribute("x2", String(60 + Math.cos(angle) * 56));
      line.setAttribute("y2", String(60 - Math.sin(angle) * 56));
      line.setAttribute("class", `kh-gauge-tick${index < filled ? " is-filled" : ""}`);
      svg.append(line);
    }
    gauge.append(svg, make("strong", "kh-gauge-value", percent(share)));
    const goal = `${Math.round(target * 100)}%`;
    const label = share === null ? "No reviews yet" : onTarget ? `On target (${goal})` : share > target ? `Above target (${goal})` : `Below target (${goal})`;
    const note = share === null ? "Reviews begin once your first words graduate. This shows how many you remember."
      : onTarget ? `Reviews remembered, past 7 days (${plural(stats.weekReviews, "review")}).`
        : share > target ? "You're remembering more than you need. You could add more new words a day."
          : "Some words are slipping. Fewer new words a day for a while will help.";
    const copy = make("div", "kh-accuracy-copy");
    copy.append(make("span", "kh-gauge-label", label), make("span", "kh-card-note", note));
    body.append(gauge, copy);
    gauge.setAttribute("aria-label", share === null ? "No reviews yet" : `${percent(share)} of reviews remembered in the past 7 days, target ${goal}`);
    const foot = make("dl", "kh-card-foot kh-stat-row");
    [["Past 30 days", percent(stats.month)], ["Words forgotten", String(stats.forgotten)]].forEach(([labelText, value]) => {
      const cell = make("div");
      cell.append(make("dt", "", labelText), make("dd", "", value));
      foot.append(cell);
    });
    section.append(body, foot);
    return section;
  }

  // Where the deck's words stand: one full bar split into the stages' colours
  // (all new, it's all blue; it fills with learning, young and mature as
  // words move on), then a box for each stage, as Kanji's Level Progress.
  function makeSpreadCard(store) {
    const total = deckWords.length;
    const stages = srs.stages(store, deckWords);
    const parts = [
      ["indigo", "新", "New", stages.new, "Not seen yet"],
      ["terracotta", "習", "Learning", stages.learning, "Seen, coming back soon"],
      ["teal", "若", "Young", stages.young, "Back within 21 days"],
      ["green", "熟", "Mature", stages.mature, `${srs.MATURE_DAYS} to ${srs.KNOWN_DAYS - 1} days between reviews`],
      ["plum", "知", "Known", stages.known, `${srs.KNOWN_DAYS} days or more between reviews: you know it`]
    ];
    const learned = stages.young + stages.mature + stages.known;
    const section = card("vh-deck-spread");
    section.setAttribute("aria-labelledby", "vocabSpreadTitle");
    const head = make("div", "kh-card-head");
    const title = make("h2", "kh-card-title", "Deck progress");
    title.id = "vocabSpreadTitle";
    const summary = make("span", "vh-spread-total");
    summary.append(make("strong", "", number(learned)), document.createTextNode(` of ${number(total)} learned`));
    head.append(title, summary);
    const bar = make("div", "vh-spread-bar");
    bar.setAttribute("aria-hidden", "true");
    parts.forEach(([colour, , name, value]) => {
      if (!value) return;
      const part = make("span", "vh-spread-part");
      part.dataset.colour = colour;
      part.dataset.stage = name.toLowerCase();
      part.style.width = `${value / total * 100}%`;
      bar.append(part);
    });
    // Each stage as Kanji's Level Progress boxes: a mark and the name over a
    // line in the stage's colour, then the count out of the deck and its share.
    const list = make("ul", "vh-spread-list");
    list.setAttribute("aria-label", "Words by stage");
    parts.forEach(([colour, mark, name, value, about]) => {
      const box = make("li", "vh-stage-box");
      box.dataset.colour = colour;
      box.title = about;
      const top = make("div", "vh-stage-top");
      const glyph = make("span", "vh-stage-mark", mark);
      glyph.lang = "ja";
      glyph.setAttribute("aria-hidden", "true");
      top.append(glyph, make("span", "vh-stage-name", name));
      const bottom = make("div", "vh-stage-bottom");
      const count = make("strong", "", number(value));
      count.append(make("span", "", `/${number(total)}`));
      bottom.append(count, make("span", "vh-stage-share", `${total ? Math.round(value / total * 100) : 0}%`));
      box.setAttribute("aria-label", `${name}: ${number(value)} of ${number(total)}. ${about}`);
      box.append(top, bottom);
      list.append(box);
    });
    section.append(head, bar, list);
    return section;
  }

  // The cog in the header, as Kanji's: it sits beside the tabs and opens a
  // panel. Changes save at once and redraw the home.
  function wireSettings() {
    const button = document.querySelector("#vocabDeckSettingsButton");
    const panel = document.querySelector("#vocabDeckSettingsPanel");
    const newPerDay = document.querySelector("#vocabDeckNewPerDay");
    const maxReviews = document.querySelector("#vocabDeckMaxReviews");
    const retention = document.querySelector("#vocabDeckRetention");
    const autoplay = document.querySelector("#vocabDeckAutoplay");
    const cardFont = document.querySelector("#vocabDeckCardFont");
    if (!button || !panel) return;
    if (root.FocusPractice?.bindPopover) root.FocusPractice.bindPopover(button, panel);
    // The panel always shows what's saved, each time it opens.
    const refresh = () => {
      const settings = deckSettings();
      newPerDay.value = String(settings.newPerDay);
      maxReviews.value = String(settings.maxReviews);
      retention.value = String(settings.retention);
      autoplay.checked = settings.autoplay;
      cardFont.value = settings.cardFont;
      panel.dataset.font = settings.cardFont;
    };
    refresh();
    button.addEventListener("click", refresh);
    const save = () => {
      saveJson(VOCAB_DECK_SETTINGS_KEY, { newPerDay: Number(newPerDay.value), maxReviews: Number(maxReviews.value), retention: Number(retention.value), autoplay: autoplay.checked, cardFont: cardFont.value });
      panel.dataset.font = cardFont.value;
      if (!decksPage.hidden && !study.active) renderDecks();
    };
    [newPerDay, maxReviews, retention, autoplay, cardFont].forEach((input) => input.addEventListener("change", save));
  }
  wireSettings();

  // ---- Study: the deck's cards, one at a time --------------------------------------

  const study = { active: false, id: null, flipped: false, answered: 0 };

  // While studying, Home sits in the header beside the tabs (as Kanji's
  // does), the cog is hidden, and the card is centred on the page.
  const headerBack = document.querySelector("#vocabHeaderBack");
  const headerSettings = document.querySelector("#vocabHeaderSettings");
  headerBack?.addEventListener("click", () => endStudy());
  function setStudying(on) {
    if (headerBack) headerBack.hidden = !on;
    if (headerSettings) headerSettings.hidden = on;
    decksPage.classList.toggle("is-studying", on);
    if (!on) {
      document.removeEventListener("keydown", studyKeys);
      root.JapaneseVoice?.stop?.();
      clearTimeout(study.timer);
      Object.assign(study, { active: false, id: null, flipped: false });
    }
  }

  // The next card for now, or null when today's queue is empty.
  function pickNext() {
    clearTimeout(study.timer);
    const next = srs.nextCard(loadStore(), cardIds, Date.now(), limits(), srsOptions());
    Object.assign(study, { id: next.id, flipped: false, shownAt: Date.now() });
    // A learning card due later today brings the study screen back to life
    // when its time comes, if the learner is still here.
    if (!next.id) {
      const due = srs.nextDue(loadStore(), cardIds);
      const wait = due && due - Date.now();
      if (wait > 0 && wait < 60 * 60 * 1000) study.timer = setTimeout(() => { if (study.active) { pickNext(); renderStudy(); } }, wait + 500);
    }
  }

  function startStudy() {
    Object.assign(study, { active: true, answered: 0 });
    pickNext();
    document.addEventListener("keydown", studyKeys);
    setStudying(true);
    renderStudy();
  }

  function endStudy() {
    setStudying(false);
    renderDecks();
    decksPage.querySelector("#vocabDeckStudy")?.focus();
  }

  // Keyboard shortcuts while studying:
  //   Space   shows the answer; on the answer side, rates Good
  //   1 to 4  Again, Hard, Good, Easy
  // (Enter also shows the answer.) They aren't shown on screen. Only while
  // the study screen is on show, and never while typing somewhere.
  const SHORTCUTS = Object.freeze({ "1": "again", "2": "hard", "3": "good", "4": "easy" });
  function studyKeys(event) {
    if (!study.active || !study.id || decksPage.hidden || !decksPage.isConnected || event.target.closest?.("input, select, textarea")) return;
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (!study.flipped) {
      if (event.key === " " || (event.key === "Enter" && !event.target.closest?.("button, a"))) {
        event.preventDefault();
        flip();
      }
    } else if (event.key === " ") {
      event.preventDefault();
      rate("good");
    } else if (SHORTCUTS[event.key]) {
      event.preventDefault();
      rate(SHORTCUTS[event.key]);
    }
  }

  // Deck settings' "Say the word aloud when the answer shows": the Word
  // button's line, as the card turns over.
  function flip() {
    study.flipped = true;
    renderStudy();
    decksPage.querySelector('[data-rating="good"]')?.focus();
    const card = study.id && deckCards.cardFor(study.id);
    if (card && deckSettings().autoplay) root.JapaneseVoice?.speak?.(cardWordText(card), { rate: AUDIO_RATE });
  }

  // What the card's Word audio says.
  function cardWordText(card) {
    return deckCards.wordText(card, spelling.plain(spelling.spell(course.wordById(card.wordId))));
  }

  function rate(key) {
    if (!study.id || !study.flipped) return;
    root.JapaneseVoice?.stop?.();
    const store = loadStore();
    const before = srs.stageOf(store.cards[study.id]);
    const took = Math.min(Date.now() - study.shownAt, srs.MAX_TOOK);
    srs.record(store, study.id, key, Date.now(), srsOptions(), took);
    saveStore(store);
    // Profile's answer log (answer-log.js): right is Hard, Good or Easy.
    if (typeof root.logStudyAnswer === "function") {
      root.logStudyAnswer({ section: "vocab", item: study.id, ok: key !== "again", ms: took, mode: `deck-${key}`,
        stageFrom: srs.STAGE_NUMBER[before], stageTo: srs.STAGE_NUMBER[srs.stageOf(store.cards[study.id])] });
    }
    study.answered += 1;
    pickNext();
    // Today's Vocab tasks tick themselves off once nothing is left.
    if (!study.id && typeof root.completeVocabDeckTasks === "function") root.completeVocabDeckTasks();
    renderStudy();
    decksPage.querySelector(study.id ? "#vocabStudyShow" : "#vocabStudyDone")?.focus();
  }

  // The sentence's parts, with or without furigana; the word highlighted.
  function sentenceNode(card, furigana) {
    const line = make("p", "vh-card-sentence");
    line.lang = "ja";
    const piece = (part) => {
      if (typeof part === "string") return document.createTextNode(part);
      if (!furigana) return document.createTextNode(part.base);
      const ruby = make("ruby");
      ruby.append(make("rb", "", part.base), make("rt", "", part.reading));
      return ruby;
    };
    card.sentence.forEach((part) => {
      if (part.target) {
        const mark = make("span", "vh-card-target");
        mark.append(...part.parts.map(piece));
        line.append(mark);
      } else line.append(piece(part));
    });
    return line;
  }

  function wordNode(word, furigana) {
    const node = make("p", "vh-card-word");
    node.lang = "ja";
    presentation.renderWord(node, { segments: spelling.spell(word).segments }, { showFurigana: furigana });
    return node;
  }

  // Word and Sentence audio: VOICEVOX at 90% speed, in the voice chosen in
  // Settings → Reading & audio (四国めたん or 玄野武宏), on tap, from the
  // clips made ahead (scripts/build-vocab-audio.js), loaded as the card is
  // drawn so the first tap plays at once.
  const AUDIO_RATE = 0.81;
  function audioButton(label, text) {
    const voice = { rate: AUDIO_RATE };
    root.JapaneseVoice?.prefetch?.([text], voice);
    const node = makeButton("button kh-button-outline vh-audio", "", () => {
      root.JapaneseVoice?.speak?.(text, voice);
    });
    node.setAttribute("aria-label", `Play the ${label.toLowerCase()} audio`);
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "study-icon");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11");
    svg.append(path);
    node.append(svg, make("span", "", label));
    node.disabled = !(root.JapaneseVoice?.available?.() || root.JapaneseVoice?.hasClip?.(text, voice));
    return node;
  }

  // A link out: Skoura opens it in the browser.
  function outLink(text, url) {
    const link = make("a", "vh-card-link", text);
    link.href = url;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      root.desktop?.openExternal?.(url);
    });
    return link;
  }

  function renderStudy() {
    const card = study.id && deckCards.cardFor(study.id);
    const word = card && course.wordById(card.wordId);
    const store = loadStore();
    const queue = deckToday(store);
    const page = make("div", "vh-study");

    const bar = make("div", "vh-study-bar");
    const title = make("h2", "vh-study-title", DECK_NAME);
    title.id = "vocabStudyTitle";
    title.tabIndex = -1;
    const counts = make("p", "vh-deck-line vh-study-counts");
    counts.id = "vocabStudyCounts";
    [["is-new", queue.counts.new, "new"], ["is-learn", queue.counts.learn, "learning"], ["is-due", queue.counts.due, "due"]].forEach(([tone, value, name], index) => {
      if (index) counts.append(make("span", "vh-deck-dot", "·"));
      const part = make("span", `vh-deck-part ${tone}`);
      part.append(make("strong", "", String(value)), document.createTextNode(` ${name}`));
      counts.append(part);
    });
    bar.append(title, counts);
    page.append(bar);

    // Nothing left for now: the deck is done, and when the next card opens.
    if (!card || !word) {
      const done = make("section", "kh-card vh-study-done");
      done.setAttribute("aria-labelledby", "vocabStudyDoneTitle");
      const heading = make("h3", "kh-headline-title", study.answered ? "Done for now" : "Nothing to study right now");
      heading.id = "vocabStudyDoneTitle";
      const due = srs.nextDue(store, cardIds);
      let when = "";
      if (due) {
        const wait = due - Date.now();
        const day = srs.dayNumber(due) - srs.dayNumber(Date.now());
        when = wait < 60 * 60 * 1000 ? `The next card is ready in ${srs.label(Math.max(wait, 60 * 1000)).replace("<", "")}. Stay here and it opens by itself.`
          : day <= 0 ? `The next card is ready at ${new Date(due).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}.`
            : day === 1 ? "The next review is tomorrow." : `The next review is in ${day} days.`;
      }
      const note = make("p", "kh-card-note", [study.answered ? `You answered ${plural(study.answered, "card")}.` : "", when].filter(Boolean).join(" ") || "No cards are waiting.");
      note.id = "vocabStudyDoneNote";
      const home = makeButton("button kh-button-primary", "Back to Home", endStudy);
      home.id = "vocabStudyDone";
      const actions = make("div", "vh-study-done-actions");
      actions.append(home);
      done.append(heading, note, actions);
      page.append(done);
      decksPage.replaceChildren(page);
      return;
    }

    const face = make("section", `kh-card vh-study-card${study.flipped ? " is-flipped" : ""}`);
    face.setAttribute("aria-label", study.flipped ? "Card, answer side" : "Card, question side");
    face.id = "vocabStudyCard";
    face.dataset.font = deckSettings().cardFont;
    face.append(wordNode(word, study.flipped), sentenceNode(card, study.flipped));
    if (study.flipped) {
      const answer = make("div", "vh-card-answer");
      answer.append(make("p", "vh-card-meaning", card.meaning), make("p", "vh-card-english", card.english));
      const audio = make("div", "vh-card-audio");
      audio.append(audioButton("Word", cardWordText(card)), audioButton("Sentence", root.VocabDeckCards.sentenceText(card)));
      answer.append(audio);
      const picture = root.Pictures?.illustration?.(card.picture);
      const figure = make("figure", "vh-card-picture");
      const image = picture && root.Pictures.image(picture, { className: "vh-card-image" });
      if (image) figure.append(image);
      const caption = make("figcaption", "vh-card-links");
      caption.append(outLink("Image source", card.imageSource), make("span", "vh-deck-dot", "·"), outLink("Learn more", card.learnMore));
      figure.append(caption);
      answer.append(figure);
      // The learner's page about this word in Notes.
      const notes = root.notesSectionButton?.({ type: "word", id: word.id, label: word.expression }, { tooltip: "Open this word's page in Notes" });
      if (notes) {
        notes.id = "vocabStudyNotes";
        const row = make("div", "vh-card-notes");
        row.append(notes);
        answer.append(row);
      }
      face.append(answer);
    } else {
      face.append(make("p", "vh-card-hint", "Recall the reading and the meaning. The sentence gives you context."));
    }
    page.append(face);

    const foot = make("div", "vh-study-answer");
    if (!study.flipped) {
      const show = makeButton("button kh-button-primary vh-show-answer", "Show answer", flip);
      show.id = "vocabStudyShow";
      show.setAttribute("aria-keyshortcuts", "Space");
      foot.append(show);
    } else {
      const intervals = srs.preview(store.cards[study.id], Date.now(), srsOptions(), study.id);
      RATINGS.forEach(([key, name, colour, about], index) => {
        const button = makeButton("vh-rate", "", () => rate(key));
        button.dataset.rating = key;
        button.dataset.colour = colour;
        button.title = about;
        button.setAttribute("aria-keyshortcuts", key === "good" ? "3 Space" : String(index + 1));
        button.append(make("span", "vh-rate-when", srs.when(intervals[key])), make("strong", "", name));
        foot.append(button);
      });
    }
    page.append(foot);
    decksPage.replaceChildren(page);
    if (!study.flipped) requestAnimationFrame(() => decksPage.querySelector("#vocabStudyShow")?.focus());
  }

  // ---- Dictionary -----------------------------------------------------------------

  // Grammar's dictionary, for words: a search, a category for each part of
  // speech, a filter, and a card for every word seen in the deck. A word
  // joins it the first time it's studied in Skoura N5; ✓ marks one that's
  // known (it has graduated to reviews).
  const DICTIONARY_PAGE = 30;
  // waiting: the word a note's link asked for, while it isn't learned yet.
  const dictionary = { query: "", category: "all", show: "everything", limit: DICTIONARY_PAGE, waiting: null };

  function makeDictionaryWord({ id, unitRow }) {
    const word = course.wordById(id);
    const card = make("article", "grammar-library-point vh-dictionary-word");
    card.dataset.wordId = id;
    const side = make("span", "grammar-library-point-side");
    const stage = stageOfWord(id);
    side.dataset.colour = STAGE_COLOUR[stage];
    card.dataset.stage = stage;
    card.title = STAGE_NAME[stage];
    const written = spelling.spellInUnit(word, unitRow.unit);
    const pattern = make("strong", "grammar-library-point-pattern");
    pattern.lang = "ja";
    pattern.dataset.length = String(Math.min(6, [...spelling.plain(written)].length || 1));
    presentation.renderWord(pattern, { segments: written.segments }, { showFurigana: true });
    pattern.querySelectorAll("rt").forEach((reading) => reading.setAttribute("aria-hidden", "true"));
    side.append(pattern);
    const body = make("span", "grammar-library-point-body");
    const reading = make("span", "grammar-library-point-formation", word.kana);
    reading.lang = "ja";
    // One deck now, so no unit or lesson tag: the meaning and the reading.
    body.append(make("span", "grammar-library-point-meaning", word.meanings.slice(0, 2).join("; ")), reading);
    card.append(side, body);
    if (knownInDeck(id)) {
      const mark = make("span", "grammar-library-point-logged");
      mark.append(icon("check"));
      card.append(mark);
    }
    return card;
  }

  function renderDictionary() {
    const learned = seenDeckWords();
    const inCategory = (entry) => dictionary.category === "all" || home.categoryOf(course.wordById(entry.id)) === dictionary.category;
    const counts = new Map(home.CATEGORIES.map((category) => [category.id, 0]));
    learned.forEach((entry) => counts.set(home.categoryOf(course.wordById(entry.id)), counts.get(home.categoryOf(course.wordById(entry.id))) + 1));
    if (dictionary.category !== "all" && !counts.get(dictionary.category)) dictionary.category = "all";
    const words = learned.filter(inCategory)
      .filter((entry) => dictionary.show === "everything" || stageOfWord(entry.id) === dictionary.show)
      .filter((entry) => home.matchesSearch(course.wordById(entry.id), dictionary.query));

    const page = make("div", "vh-dictionary");
    const searchRow = make("div", "grammar-library-search-row");
    const label = make("label", "grammar-search");
    const input = make("input");
    input.id = "vocabDictionarySearch";
    input.type = "search";
    input.autocomplete = "off";
    input.placeholder = "Search a word, reading or meaning: try 水 or \"water\"";
    input.value = dictionary.query;
    label.append(make("span", "sr-only", "Search the vocab dictionary"), input);
    const total = make("p", "grammar-library-total");
    total.append(make("strong", "", number(learned.length)), document.createTextNode(learned.length === 1 ? " word learned" : " words learned"));
    searchRow.append(label, total);
    const note = make("p", "grammar-library-note vh-dictionary-note");
    const tick = make("span", "grammar-library-legend-mark");
    tick.append(icon("check"));
    note.append(`Words join the first time you study them: ${number(learned.length)} of ${number(course.LESSONS.reduce((sum, lesson) => sum + lesson.words.length, 0))} so far, in their stage's colour. `, tick, " means you know it.");
    page.append(searchRow, note);

    const categories = make("nav", "grammar-library-categories");
    categories.setAttribute("aria-label", "Word types");
    [{ id: "all", label: "All", count: learned.length },
      ...home.CATEGORIES.map((category) => ({ ...category, count: counts.get(category.id) })).filter((category) => category.count > 0)]
      .forEach((category) => {
        const button = makeButton("grammar-library-category", "", () => {
          dictionary.category = category.id;
          dictionary.limit = DICTIONARY_PAGE;
          renderDictionary();
        });
        const active = category.id === dictionary.category;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
        button.append(make("span", "", category.label), make("span", "grammar-library-category-count", number(category.count)));
        categories.append(button);
      });

    const bar = make("div", "grammar-library-bar");
    const legend = make("p", "grammar-library-legend");
    legend.setAttribute("role", "status");
    legend.setAttribute("aria-live", "polite");
    legend.setAttribute("aria-atomic", "true");
    // Word types on the left and stages on the right, on one line. The legend
    // only shows while searching, with how many words match.
    legend.textContent = dictionary.query ? `${number(words.length)} matching ${words.length === 1 ? "word" : "words"}.` : "";
    legend.hidden = !dictionary.query;
    const filters = make("div", "grammar-segmented");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "Show");
    // Show every word, or one stage, in its colour.
    [["everything", "Everything"], ...["learning", "young", "mature", "known"].map((stage) => [stage, STAGE_NAME[stage]])].forEach(([id, text]) => {
      const button = makeButton("grammar-segment vh-stage-filter", "", () => {
        dictionary.show = id;
        dictionary.limit = DICTIONARY_PAGE;
        renderDictionary();
      });
      button.setAttribute("aria-pressed", String(dictionary.show === id));
      if (id !== "everything") {
        button.dataset.colour = STAGE_COLOUR[id];
        button.append(make("span", "vh-stage-dot"));
        button.title = `${STAGE_NAME[id]}: ${learned.filter((entry) => stageOfWord(entry.id) === id).length}`;
      }
      button.append(document.createTextNode(text));
      filters.append(button);
    });
    bar.append(categories, filters);
    page.append(bar, legend);

    const grid = make("div", "grammar-library-points");
    if (!words.length) {
      const empty = make("div", "grammar-library-empty");
      if (dictionary.waiting && !learned.some((entry) => entry.id === dictionary.waiting.id)) {
        const written = make("span", "", dictionary.waiting.expression);
        written.lang = "ja";
        const title = make("strong", "", "");
        title.append(written, " isn't in your dictionary yet");
        empty.append(title, make("p", "", "It joins the first time you study it in Skoura N5."));
      } else if (!learned.length) {
        empty.append(make("strong", "", "Your dictionary fills up as you learn"),
          make("p", "", "Words you learn appear here, ready to look up."));
      } else {
        empty.append(make("strong", "", "No words found"), make("p", "", "Try a word, its reading, romaji or an English meaning."));
      }
      grid.append(empty);
    } else {
      grid.append(...words.slice(0, dictionary.limit).map(makeDictionaryWord));
    }
    page.append(grid);
    const rest = words.length - dictionary.limit;
    if (rest > 0) {
      const more = makeButton("button grammar-button-outline grammar-library-more", `Show more (${rest})`, () => {
        dictionary.limit += DICTIONARY_PAGE;
        renderDictionary();
      });
      more.id = "vocabDictionaryMore";
      page.append(more);
    }
    dictionaryPage.replaceChildren(page);

    input.addEventListener("input", () => {
      dictionary.query = input.value;
      dictionary.waiting = null;
      dictionary.limit = DICTIONARY_PAGE;
      const position = input.selectionStart;
      renderDictionary();
      const next = dictionaryPage.querySelector("#vocabDictionarySearch");
      next.focus();
      next.setSelectionRange(position, position);
    });
  }

  // A word, as a note's link opens it: the Dictionary searched for it, its
  // card scrolled to. A word not studied yet isn't in the Dictionary, and
  // the page says so.
  function openWord(id) {
    const word = course.wordById(id);
    if (!word) return false;
    Object.assign(dictionary, { query: word.expression, category: "all", show: "everything", limit: DICTIONARY_PAGE, waiting: word });
    setVocabMode("dictionary");
    const card = dictionaryPage.querySelector(`[data-word-id="${CSS.escape(word.id)}"]`);
    card?.scrollIntoView({ block: "center" });
    if (card) atTop = false;
    return Boolean(card);
  }

  // ---- Navigation ---------------------------------------------------------------

  // Called by setVocabMode for the My decks and Dictionary tabs, which share
  // the home frame.
  function show(mode) {
    // Another tab ends a study session.
    setStudying(false);
    const shown = PAGES[mode] ? mode : "decks";
    Object.entries(PAGES).forEach(([name, page]) => { page.hidden = name !== shown; });
    if (shown === "decks") renderDecks();
    else renderDictionary();
    scrollToTop();
    afterDraw();
  }

  registerRendererController("vocab-home", {
    elements: ownRendererElements({ prefixes: ["vocabHome"], names: ["vocabDecksPage", "vocabDictionaryPage"] }),
    show,
    openWord,
    // Today's New, Learning and Due counts with the learner's limits, for
    // Profile's Overview.
    todayCounts: () => deckToday().counts
  });

  // Opened before this script finished loading: draw what's on show now.
  if (!elements.vocabHomeFrame.hidden && typeof vocabMode === "string" && PAGES[vocabMode]) show(vocabMode);
})(window);
