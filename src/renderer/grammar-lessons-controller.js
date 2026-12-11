// Grammar lessons runtime. Turns lesson data into the lesson library, one
// scrolling lesson page of numbered sections that ends with the lesson quiz,
// and the quiz page itself (focus mode, like a Kana round). Passing a quiz
// completes its lesson; each unit ends with a test. It saves scores and
// records every answer as point-level grammar evidence. Loaded on demand by
// ensureGrammarLessonsFeature().
(function exposeGrammarLessonsController(root) {
  "use strict";

  const engine = root.GrammarLessonsEngine;
  const presentation = root.VocabPresentation;
  const grammar = root.N5GrammarData;
  if (!engine || !presentation || !grammar) throw new Error("Grammar lesson dependencies did not load.");

  const mount = elements.grammarLessonsPage;
  let lessonSource = null;
  let lessons = [];
  let progress = engine.normaliseProgress(loadJson(GRAMMAR_LESSONS_KEY, null));
  // screen "home", "unit" with the open unit, or "lesson" with the open lesson.
  let view = { screen: "home" };
  let attemptSeed = 0;

  function currentLessons() {
    const source = root.GrammarLessonsData?.LESSONS;
    if (source !== lessonSource) {
      lessonSource = source;
      const unitIds = new Set((root.GrammarLessonsData?.UNITS || []).map((unit) => unit.id));
      lessons = engine.loadLessons(source, { warn: (message) => console.warn(message), knownUnit: (id) => unitIds.has(id), checked: root.GrammarLessonsData?.CHECKED === true });
    }
    return lessons;
  }

  function lessonById(id) {
    return currentLessons().find((lesson) => lesson.id === id) || null;
  }

  function saveProgress() {
    saveJson(GRAMMAR_LESSONS_KEY, progress);
  }

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // With "Hide furigana for kanji I've mastered" on, a word whose kanji are
  // all mastered in the Kanji section loses its furigana. The mastered set is
  // read once per page draw, not once per word.
  let masteredCache = null;
  function masteredKanji() {
    if (!root.KanjiProgress?.hidesFurigana()) return null;
    const now = Date.now();
    if (!masteredCache || now - masteredCache.at > 1000) masteredCache = { at: now, set: root.KanjiProgress.masteredCharacters() };
    return masteredCache.set;
  }

  function withoutMasteredFurigana(segments, mastered) {
    if (!mastered?.size) return segments;
    return segments.map((segment) => (
      segment && typeof segment === "object" && root.KanjiSrs.furiganaHidden(segment.base, mastered) ? segment.base : segment
    ));
  }

  // Lesson text is written in a small markup (see grammar-lessons-data.js).
  // Each run becomes a span drawn by the Vocab furigana helper. Furigana are
  // shown unless the learner hides them for mastered kanji; screen readers
  // skip them because they read the kanji aloud.
  function renderMarkup(container, markup) {
    const mastered = masteredKanji();
    const parsed = engine.parseMarkup(markup);
    if (!parsed.ok) {
      container.textContent = engine.plainText(markup);
      return container;
    }
    const lines = [[]];
    parsed.runs.forEach((run) => {
      const pieces = [[]];
      run.segments.forEach((segment) => {
        if (typeof segment !== "string" || !segment.includes("\n")) {
          pieces[pieces.length - 1].push(segment);
          return;
        }
        segment.split("\n").forEach((part, index) => {
          if (index > 0) pieces.push([]);
          if (part) pieces[pieces.length - 1].push(part);
        });
      });
      pieces.forEach((segments, index) => {
        if (index > 0) lines.push([]);
        if (segments.length) lines[lines.length - 1].push({ highlight: run.highlight, segments });
      });
    });
    const nodes = lines.map((runs) => {
      const line = make("span", lines.length > 1 ? "grammar-lesson-line" : "");
      runs.forEach((run) => {
        const span = make(run.highlight ? "strong" : "span", run.highlight ? "grammar-lesson-key" : "");
        presentation.renderWord(span, { segments: withoutMasteredFurigana(run.segments, mastered) }, { showFurigana: true });
        span.removeAttribute("aria-label");
        span.querySelectorAll("rt").forEach((reading) => reading.setAttribute("aria-hidden", "true"));
        line.append(span);
      });
      return line;
    });
    container.replaceChildren(...nodes);
    container.classList.toggle("has-lines", lines.length > 1);
    return container;
  }

  function markupNode(tag, className, markup) {
    return renderMarkup(make(tag, className), markup);
  }

  // Focuses the first of the selectors that matches once the page is drawn.
  function focusLater(...selectors) {
    requestAnimationFrame(() => {
      const target = selectors.filter(Boolean).map((selector) => mount.querySelector(selector)).find(Boolean);
      if (target) target.focus({ preventScroll: false });
    });
  }

  function scrollToTop() {
    if (elements.grammarScroll) elements.grammarScroll.scrollTop = 0;
  }

  function makePointLinks(pointIds, label) {
    const wrap = make("div", "grammar-lesson-dictionary");
    wrap.append(make("span", "grammar-lesson-dictionary-label", label));
    const list = make("div", "grammar-lesson-dictionary-links");
    pointIds.forEach((pointId) => {
      const point = grammar.pointById(pointId);
      if (!point) return;
      const link = make("button", "grammar-lesson-point-link");
      link.type = "button";
      link.dataset.pointId = point.id;
      link.setAttribute("aria-label", `Open ${point.pattern} in the dictionary: ${point.meaning}`);
      link.append(pointPattern(point), make("span", "", point.meaning));
      link.addEventListener("click", () => openGrammarDetail(point.id));
      list.append(link);
    });
    wrap.append(list);
    return wrap;
  }

  // A lesson's Learn more link: one page about its grammar point on an
  // approved site, opened in the learner's own browser.
  function makeLearnMore(lesson) {
    const link = lesson.learnMore;
    const source = link && engine.LEARN_MORE_SOURCES[link.source];
    if (!source || engine.learnMoreErrors(link).length) return null;
    const wrap = make("div", "grammar-lesson-dictionary grammar-lesson-learn-more");
    wrap.append(make("span", "grammar-lesson-dictionary-label", "Learn more"));
    const button = make("button", "grammar-lesson-learn-link");
    button.type = "button";
    button.id = "grammarLessonLearnMore";
    button.setAttribute("aria-label", `Read more about ${engine.plainText(lesson.title)} on ${source.name} (opens in your browser)`);
    button.append(make("span", "", `Read more about this on ${source.name}`), icon("external"));
    button.addEventListener("click", () => openGrammarResource(link.url));
    wrap.append(button);
    return wrap;
  }

  function makeButton(id, text, className, handler) {
    const button = make("button", className, text);
    button.type = "button";
    button.id = id;
    button.addEventListener("click", handler);
    return button;
  }

  // ---- Lessons home and unit pages ------------------------------------------------
  // The Lessons tab opens on the home page: the next step, points to review,
  // and a card per unit. A unit card opens its unit page: a tile per lesson,
  // the unit test, and the way on to the next unit. Each lesson keeps one
  // colour (engine.lessonColour) wherever its tile appears.

  const SVG_NS = "http://www.w3.org/2000/svg";
  const ICON_PATHS = Object.freeze({
    check: "M5 12.5l4.5 4.5L19 7.5",
    lock: "M8 11V8a4 4 0 0 1 8 0v3M6.5 11h11v9h-11z",
    back: "M14.5 5.5L8 12l6.5 6.5",
    forward: "M9.5 5.5L16 12l-6.5 6.5",
    arrow: "M5 12h13M13 6.5l5.5 5.5-5.5 5.5",
    redo: "M5.4 9.6A7 7 0 1 1 5.9 15.5M5.9 15.5l-.6 3.1M5.9 15.5l3 1.1",
    cross: "M7 7l10 10M17 7L7 17",
    flag: "M6.5 20.5V4.5M6.5 4.5h10.5l-2.5 4 2.5 4H6.5",
    external: "M7 17L17 7M9 7h8v8"
  });

  function icon(name) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "grammar-icon");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", ICON_PATHS[name]);
    svg.append(path);
    return svg;
  }

  function shuffled(list) {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
  }
  const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

  // The grammar a lesson teaches, drawn large on its tile.
  function lessonGlyph(lesson) {
    if (lesson.glyph) return lesson.glyph;
    const plain = engine.plainText(lesson.title);
    return plain.match(/[぀-ヿ〜・]+$/u)?.[0] || plain.charAt(0);
  }

  function glyphNode(lesson, className) {
    const markup = lessonGlyph(lesson);
    const node = markupNode("span", className, markup);
    node.lang = "ja";
    node.dataset.length = String(Math.min(4, [...engine.plainText(markup)].length));
    return node;
  }

  function progressBar(done, total, className) {
    const bar = make("span", className);
    bar.setAttribute("aria-hidden", "true");
    const fill = make("span");
    fill.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
    bar.append(fill);
    return bar;
  }

  function withIcon(tag, className, name, text) {
    const node = make(tag, className);
    node.append(icon(name), make("span", "", text));
    return node;
  }

  const unitHasTest = (unitId) => unitTestLength(unitId) > 0;
  const lessonRows = () => engine.lessonStates(currentLessons(), progress, { hasTest: unitHasTest });
  const lessonOpen = (lessonId) => engine.isUnlocked(currentLessons(), progress, lessonId, { hasTest: unitHasTest });
  // "Pass the Unit 1 test to unlock" when an earlier unit is still open.
  function unitLockLine(unitId, count, where = "") {
    if (!unitId) return lockLine(count, where);
    const rows = engine.groupByUnit(currentLessons(), root.GrammarLessonsData?.UNITS);
    const number = rows.findIndex((group) => group.unit?.id === unitId) + 1;
    return `Complete Unit ${number} to unlock`;
  }

  function unitOverview() {
    return engine.unitOverview(root.GrammarLessonsData?.UNITS, currentLessons(), progress, { hasTest: (unitId) => unitTestLength(unitId) > 0 });
  }

  const unitName = (row) => row.unit ? row.unit.title : "More lessons";
  const unitLabel = (row) => row.unit ? `Unit ${row.number}` : "More";
  const lockLine = (count, where = "") => `Complete ${plural(count, "more lesson")}${where} to unlock`;

  function unitTestPool(unitId) {
    const settings = engine.unitTestSettings(root.GrammarLessonsData?.UNIT_TESTS, unitId);
    return { settings, pool: engine.unitTestPool(unitId, currentLessons(), currentUnitTests().get(unitId) || [], settings) };
  }

  function unitTestLength(unitId) {
    const { settings, pool } = unitTestPool(unitId);
    return Math.min(settings.length, pool.reduce((sum, group) => sum + group.questions.length, 0));
  }

  // Points the learner got wrong and has not yet answered correctly again,
  // most recent first. All of them: the card shows the true count.
  function weakPointIds() {
    return Object.entries(grammarPracticeData.progress || {})
      .filter(([, stats]) => grammarPracticeEngine.isWeak(stats))
      .sort((left, right) => (Number(right[1].lastMissedAt) || 0) - (Number(left[1].lastMissedAt) || 0))
      .map(([pointId]) => pointId)
      .filter((pointId) => grammar.pointById(pointId));
  }

  // A point's colour is the colour of the first lesson that teaches it.
  function pointColour(pointId) {
    const lesson = engine.lessonsForPoint(currentLessons(), pointId)[0];
    return lesson ? engine.lessonColour(currentLessons().indexOf(lesson) + 1) : "";
  }

  function pointPattern(point, tag = "strong", className = "") {
    const node = markupNode(tag, className, point.furigana?.pattern || point.pattern);
    node.lang = "ja";
    return node;
  }

  // Points to review, each linked to its dictionary entry, and a short
  // review run made from the lessons that teach them. Shown at the top of the
  // home page, and only when there is something to review.
  function makeReviewCard() {
    const weak = weakPointIds();
    if (!weak.length) return null;
    const card = make("section", "grammar-review-card");
    card.setAttribute("aria-labelledby", "grammarReviewTitle");
    const head = make("div", "grammar-review-head");
    const copy = make("div");
    const title = make("h2", "grammar-review-title", `${plural(weak.length, "point")} to review`);
    title.id = "grammarReviewTitle";
    title.tabIndex = -1;
    copy.append(make("span", "grammar-review-eyebrow", "Keep it fresh"), title);
    head.append(copy);
    if (reviewQueue(weak).length) {
      const start = makeButton("grammarReviewStart", "Review now", "button grammar-button-outline", startReview);
      start.setAttribute("aria-describedby", "grammarReviewTitle");
      head.append(start);
    }
    card.append(head);
    const list = make("ul", "grammar-review-points");
    list.setAttribute("aria-label", "Points to review");
    // Six show; "+N more" opens the rest.
    weak.forEach((pointId, index) => {
      const point = grammar.pointById(pointId);
      const item = make("li");
      if (index >= 6) item.hidden = true;
      const chip = make("button", "grammar-review-point");
      chip.type = "button";
      chip.dataset.pointId = point.id;
      const colour = pointColour(point.id);
      if (colour) chip.dataset.colour = colour;
      chip.setAttribute("aria-label", `Open ${point.pattern} in the dictionary: ${point.meaning}`);
      chip.append(pointPattern(point), make("span", "", point.meaning));
      chip.addEventListener("click", () => openGrammarDetail(point.id));
      item.append(chip);
      list.append(item);
    });
    if (weak.length > 6) {
      const item = make("li", "grammar-review-more-item");
      const more = make("button", "grammar-review-more", `+${weak.length - 6} more`);
      more.type = "button";
      more.setAttribute("aria-label", `Show ${weak.length - 6} more points to review`);
      more.addEventListener("click", () => {
        const first = list.querySelector("li[hidden]");
        list.querySelectorAll("li[hidden]").forEach((hidden) => { hidden.hidden = false; });
        item.remove();
        first?.querySelector("button")?.focus();
      });
      item.append(more);
      list.append(item);
    }
    card.append(list);
    return card;
  }

  // How a lesson works, at the bottom of the home page until the first unit
  // test is passed.
  function makeHowItWorks() {
    const card = make("section", "grammar-review-card grammar-howto-card");
    card.setAttribute("aria-labelledby", "grammarHowToTitle");
    const head = make("div", "grammar-review-head");
    const copy = make("div");
    const title = make("h2", "grammar-review-title", "How a lesson works");
    title.id = "grammarHowToTitle";
    copy.append(make("span", "grammar-review-eyebrow", "Getting started"), title);
    head.append(copy);
    card.append(head, make("p", "grammar-review-empty", "Anything you miss in a quiz or test comes back as a point to review at the top of this page until you answer it right again."));
    const steps = make("ol", "grammar-review-steps");
    steps.setAttribute("aria-label", "How a lesson works");
    [
      ["Read", "One page that shows why the grammar works."],
      ["Practice", "Optional exercises. Anything you miss comes back once."],
      ["Pass the quiz", `${engine.passMark(10)} of 10 completes the lesson and opens the next.`]
    ].forEach(([name, text], index) => {
      const step = make("li", "grammar-review-step");
      step.append(make("span", "grammar-review-step-number", String(index + 1)), make("strong", "", name), make("span", "", text));
      steps.append(step);
    });
    card.append(steps);
    return card;
  }

  // Exam Practice, created on first use with this controller's drawing
  // helpers. Its papers open once every unit test is passed.
  let examPractice = null;
  function exams() {
    if (!examPractice && root.GrammarExams) {
      examPractice = root.GrammarExams.create({
        make,
        icon,
        withIcon,
        markupNode,
        renderMarkup,
        makeButton,
        makePointLinks,
        plural,
        listenSlot,
        fillListenSlots,
        recordPoint: (pointId, correct, responseMs, runId) => recordEvidence({ pointId, correct, confusedPointId: "" }, responseMs, { runId }),
        unitsPassed: () => {
          const units = unitOverview().filter((row) => row.unit && row.hasTest);
          return { passed: units.filter((row) => row.state === "complete").length, total: units.length };
        },
        beforeStart: closeQuiz,
        openPage: () => showExams(),
        leave: (selector) => showExams({ selector })
      });
    }
    return examPractice;
  }

  function makeUnitBadge(row) {
    if (row.state === "complete") return withIcon("span", "grammar-unit-badge is-done", "check", "Complete");
    if (row.state === "progress" && row.done) return make("span", "grammar-unit-badge is-progress", "In progress");
    return null;
  }

  // A unit on the home page. The title is the button that opens the unit;
  // it covers the whole card, so the card is one click target.
  function makeUnitCard(row) {
    const item = make("li", "grammar-unit-item");
    const card = make("article", `grammar-unit-card is-${row.state}`);
    card.classList.toggle("is-current", Boolean(row.upNext) && row.done > 0);
    card.dataset.unitId = row.key;
    const titleId = `grammarUnitCardTitle-${row.key}`;
    card.setAttribute("aria-labelledby", titleId);

    const top = make("div", "grammar-unit-card-top");
    const head = make("div", "grammar-unit-card-head");
    head.append(make("span", "grammar-pill", unitLabel(row)));
    const badge = makeUnitBadge(row);
    if (badge) head.append(badge);
    const glyphs = make("div", "grammar-unit-glyphs");
    glyphs.setAttribute("aria-hidden", "true");
    if (row.state === "locked") {
      [0, 1, 2].forEach((index) => {
        const empty = make("span", "grammar-unit-glyph is-empty");
        if (index === 1) empty.append(icon("lock"));
        glyphs.append(empty);
      });
    } else {
      row.lessons.slice(0, row.lessons.length > 4 ? 4 : row.lessons.length).forEach((lessonRow) => {
        const glyph = glyphNode(lessonRow.lesson, "grammar-unit-glyph");
        glyph.dataset.colour = engine.lessonColour(lessonRow.position);
        glyph.classList.toggle("is-current", lessonRow.lesson.id === row.upNext);
        // Done lessons show their colour, the next one is dotted, and the
        // rest stay grey until they are reached.
        glyph.classList.toggle("is-todo", !lessonRow.completed && lessonRow.lesson.id !== row.upNext);
        glyphs.append(glyph);
      });
      if (row.lessons.length > 4) glyphs.append(make("span", "grammar-unit-glyph is-more", `+${row.lessons.length - 4}`));
    }
    top.append(head, glyphs);

    const body = make("div", "grammar-unit-card-body");
    const title = make("h3", "grammar-unit-card-title");
    title.id = titleId;
    if (row.state === "locked") {
      title.textContent = unitName(row);
      card.setAttribute("aria-disabled", "true");
    } else {
      const open = make("button", "grammar-unit-open", unitName(row));
      open.type = "button";
      open.dataset.unitOpen = row.key;
      open.addEventListener("click", () => showUnit(row.key));
      title.append(open);
    }
    body.append(title);
    const foot = make("div", "grammar-unit-card-foot");
    if (row.state === "locked") {
      foot.append(withIcon("span", "grammar-lock-line", "lock", unitLockLine(row.waitsForUnit, row.lessonsToOpen)));
    } else {
      if (row.unit?.description) body.append(markupNode("p", "grammar-unit-card-description", row.unit.description));
      body.append(progressBar(row.done, row.total, `grammar-progress${row.done === row.total ? " is-done" : ""}`));
      foot.append(make("span", "grammar-unit-count", `${row.done} of ${plural(row.total, "lesson")}`));
      if (row.state === "complete") foot.append(withIcon("span", "grammar-unit-cta is-passed", "check", row.hasTest ? "Test passed" : "Complete"));
      else if (row.state === "ready") {
        // Every lesson done, the test still to pass: say so.
        const cta = make("span", "grammar-unit-cta is-continue", "Take the unit test");
        cta.append(icon("arrow"));
        foot.append(cta);
      } else {
        // A unit is under way once any of its lessons has a quiz or Practice try.
        const begun = row.done > 0 || lessonRows().some(({ lesson, record }) => lesson.unit === row.unit?.id && (record.attempts || record.practiceAttempts));
        const cta = make("span", "grammar-unit-cta is-continue", begun ? "Continue" : "Start");
        cta.append(icon("arrow"));
        foot.append(cta);
      }
    }
    body.append(foot);
    card.append(top, body);
    item.append(card);
    return item;
  }

  function renderHome() {
    const rows = unitOverview();
    const page = make("section", "grammar-home");
    page.setAttribute("aria-labelledby", "grammarLessonsHeading");
    const heading = make("h2", "grammar-home-units-title", "Units");
    heading.id = "grammarLessonsHeading";
    heading.tabIndex = -1;
    if (!rows.length) {
      page.append(heading, make("p", "grammar-lessons-empty", "No lessons are available right now."));
      mount.replaceChildren(page);
      return;
    }
    const unitsHead = make("div", "grammar-home-units-head");
    unitsHead.append(heading, make("p", "", "Open a unit to see its lessons and test"));
    const grid = make("ul", "grammar-unit-grid");
    grid.setAttribute("aria-labelledby", "grammarLessonsHeading");
    grid.append(...rows.map(makeUnitCard));
    // Exam Practice is the last card, after the units.
    const examCard = exams()?.makeHomeCard();
    if (examCard) grid.append(examCard);
    // Top to bottom: points to review (when there are any), the units, and
    // how a lesson works until the first unit test is passed.
    const review = makeReviewCard();
    if (review) page.append(review);
    page.append(unitsHead, grid);
    if (!rows.some((row) => row.unit && row.hasTest && row.state === "complete")) page.append(makeHowItWorks());
    mount.replaceChildren(page);
  }

  // A lesson on its unit page: done, up next, not started or locked.
  function makeLessonTile(row, upNextId) {
    const { lesson } = row;
    const state = !row.unlocked ? "locked" : row.completed ? "done" : lesson.id === upNextId ? "next" : "new";
    const item = make("li", "grammar-lesson-tile-item");
    const tile = make("article", `grammar-lesson-tile is-${state}`);
    tile.dataset.lessonId = lesson.id;
    tile.dataset.colour = engine.lessonColour(row.position);
    const titleId = `grammarLessonTitle-${lesson.id}`;
    tile.setAttribute("aria-labelledby", titleId);

    const top = make("div", "grammar-lesson-tile-top");
    const meta = make("div", "grammar-lesson-tile-meta");
    meta.append(make("span", "grammar-lesson-tile-number", String(row.position)));
    if (state === "next") meta.append(make("span", "grammar-pill is-primary", "Up next"));
    else if (state !== "locked") meta.append(make("span", "grammar-lesson-tile-minutes", `${lesson.minutes} min`));
    top.append(meta, glyphNode(lesson, "grammar-glyph"));

    const body = make("div", "grammar-lesson-tile-body");
    const title = markupNode("h3", "grammar-lesson-tile-title", lesson.cardTitle || lesson.title);
    title.id = titleId;
    body.append(title);
    if (state !== "locked") body.append(markupNode("p", "grammar-lesson-tile-description", lesson.description));

    const foot = make("div", "grammar-lesson-tile-foot");
    if (state === "locked") {
      tile.setAttribute("aria-disabled", "true");
      // Lessons open one at a time, so the lesson just before is the one to do.
      const lockText = row.waitsForUnit ? unitLockLine(row.waitsForUnit, row.lessonsToUnlock) : `Complete lesson ${row.position - 1} to unlock`;
      foot.append(withIcon("span", "grammar-lock-line", "lock", lockText));
    } else if (state === "done") {
      foot.append(make("span", "grammar-lesson-tile-status is-done", "Done"));
      const redo = make("button", "grammar-redo-button");
      redo.type = "button";
      redo.dataset.lessonStart = lesson.id;
      redo.setAttribute("aria-label", `Redo lesson ${row.position}`);
      redo.setAttribute("aria-describedby", titleId);
      redo.append(icon("redo"), make("span", "", "Redo"));
      redo.addEventListener("click", () => openLesson(lesson.id));
      foot.append(redo);
    } else if (state === "next") {
      const start = make("button", "button grammar-button-primary grammar-lesson-tile-start", `${row.record.attempts ? "Continue" : "Start"} · ${lesson.minutes} min`);
      start.type = "button";
      start.dataset.lessonStart = lesson.id;
      start.setAttribute("aria-describedby", titleId);
      start.addEventListener("click", () => openLesson(lesson.id));
      foot.append(start);
    } else {
      foot.append(make("span", "grammar-lesson-tile-status", row.record.attempts ? "Quiz not passed yet" : "Not started"));
      const start = make("button", "grammar-text-button", "Start");
      start.type = "button";
      start.dataset.lessonStart = lesson.id;
      start.setAttribute("aria-describedby", titleId);
      start.append(icon("arrow"));
      start.addEventListener("click", () => openLesson(lesson.id));
      foot.append(start);
    }
    body.append(foot);
    tile.append(top, body);
    item.append(tile);
    return item;
  }

  // The unit test: a dark banner under the unit's lessons.
  function makeUnitTest(row) {
    const unlocked = row.done === row.total;
    const card = make("article", "grammar-unit-test");
    card.classList.toggle("is-locked", !unlocked);
    card.classList.toggle("is-completed", row.testPassed);
    card.dataset.unitId = row.unit.id;
    const titleId = `grammarUnitTestTitle-${row.unit.id}`;
    card.setAttribute("aria-labelledby", titleId);
    const copy = make("div", "grammar-unit-test-copy");
    const chips = make("div", "grammar-unit-test-chips");
    chips.setAttribute("aria-hidden", "true");
    row.lessons.forEach((lessonRow) => chips.append(glyphNode(lessonRow.lesson, "grammar-unit-test-chip")));
    copy.append(chips);
    const title = make("h3", "grammar-unit-test-title", `Unit ${row.number} test: put them all together`);
    title.id = titleId;
    copy.append(title);
    const length = unitTestLength(row.unit.id);
    const settings = engine.unitTestSettings(root.GrammarLessonsData?.UNIT_TESTS, row.unit.id);
    const facts = `${length} shuffled questions${settings.practice ? ", including practice exercises" : ""} · pass with ${engine.passMark(length, engine.UNIT_PASS_PERCENT)}`;
    if (unlocked) {
      const status = row.testPassed ? "passed" : row.testAttempts ? "not passed yet" : "not taken yet";
      copy.append(make("p", "grammar-unit-test-line", `${facts} · ${status}`));
    } else {
      card.setAttribute("aria-disabled", "true");
      copy.append(make("p", "grammar-unit-test-line", facts),
        withIcon("p", "grammar-lock-line", "lock", lockLine(row.total - row.done, " in this unit")));
    }
    card.append(copy);
    if (unlocked) {
      const start = makeButton(`grammarUnitTestStart-${row.unit.id}`, row.testAttempts ? "Retake the test" : "Take the test",
        row.testPassed ? "button grammar-button-quiet" : "button grammar-button-highlight", () => takeUnitTest(row.unit.id));
      start.dataset.unitTest = row.unit.id;
      start.setAttribute("aria-describedby", titleId);
      card.append(start);
    }
    return card;
  }

  function renderUnit() {
    const rows = unitOverview();
    const row = rows.find((entry) => entry.key === view.unitId);
    if (!row || row.state === "locked") {
      view = { screen: "home" };
      renderHome();
      return;
    }
    const page = make("section", "grammar-unit-page");
    page.setAttribute("aria-labelledby", "grammarUnitTitle");
    const header = make("header", "grammar-unit-header");
    const copy = make("div", "grammar-unit-header-copy");
    const title = make("h2", "grammar-unit-header-title", unitName(row));
    title.id = "grammarUnitTitle";
    title.tabIndex = -1;
    copy.append(make("span", "grammar-pill", unitLabel(row)), title);
    if (row.unit?.description) copy.append(markupNode("p", "grammar-unit-header-description", row.unit.description));
    const finished = row.done === row.total;
    const meter = make("div", `grammar-unit-meter${finished ? " is-done" : ""}`);
    meter.append(finished
      ? withIcon("span", "grammar-unit-meter-label", "check", `${row.done} of ${row.total} lessons done`)
      : make("span", "grammar-unit-meter-label", `${row.done} of ${row.total} lessons done`),
    progressBar(row.done, row.total, `grammar-progress${finished ? " is-done" : ""}`));
    header.append(copy, meter);
    page.append(header);
    const note = makeUnitNote(row);
    if (note) page.append(note);

    const list = make("ol", "grammar-lesson-tiles");
    list.setAttribute("aria-labelledby", "grammarUnitTitle");
    list.append(...row.lessons.map((lessonRow) => makeLessonTile(lessonRow, row.upNext)));
    page.append(list);
    if (row.hasTest) page.append(makeUnitTest(row));
    mount.replaceChildren(page);
  }

  function renderExams() {
    if (!exams()?.isOpen()) {
      view = { screen: "home" };
      renderHome();
      return;
    }
    mount.replaceChildren(exams().renderPage());
  }

  // Which units, lessons and points write each kanji (shared/kanji-grammar-links.js),
  // built once from the lessons as they loaded.
  let kanjiLinkCache = null;
  function kanjiLinks() {
    if (!kanjiLinkCache) kanjiLinkCache = root.KanjiGrammarLinks.build(root.GrammarLessonsData);
    return kanjiLinkCache;
  }

  // A kanji's entry in the Kanji section, opened over Grammar.
  async function openKanjiEntry(character) {
    await ensureKanjiFeature();
    root.KanjiHome?.openKanji(character);
  }

  // "Kanji you'll see": the unit's new kanji in two rows, the ones the N5
  // Kanji course teaches and the extra ones the lessons write with furigana.
  // Each character opens its Kanji entry; an extra one opens a reference
  // entry marked as planned for a future update.
  function makeUnitNote(row) {
    const fresh = kanjiLinks().units.find((unit) => unit.id === row.unit?.id)?.kanji || [];
    if (!fresh.length) return null;
    const n5 = fresh.filter((kanji) => root.KanjiSrs?.levelOf(kanji) > 0);
    const extra = fresh.filter((kanji) => !n5.includes(kanji));
    const note = make("section", "grammar-unit-note");
    const titleId = `grammarUnitKanjiTitle-${row.unit.id}`;
    note.setAttribute("aria-labelledby", titleId);
    const title = make("h2", "grammar-unit-note-title", "Kanji you'll see");
    title.id = titleId;
    note.append(title, make("p", "grammar-unit-note-text", "The kanji used throughout this unit. Grammar always shows their furigana, unless you know a kanji in the Kanji section and have turned on Hide furigana for kanji I've mastered."));
    const kanjiRow = (kanjiList, label, inCourse) => {
      const labelId = `grammarUnitKanji${inCourse ? "N5" : "Extra"}-${row.unit.id}`;
      const rowNode = make("div", "grammar-unit-kanji-row");
      const head = make("span", "grammar-unit-note-label", label);
      head.id = labelId;
      const list = make("ul", "grammar-unit-note-kanji");
      list.setAttribute("aria-labelledby", labelId);
      kanjiList.forEach((kanji) => {
        const item = make("li");
        item.lang = "ja";
        item.dataset.kanjiCourse = String(inCourse);
        const tile = make("button", "", kanji);
        tile.type = "button";
        tile.dataset.unitKanji = kanji;
        tile.setAttribute("aria-label", `${kanji}: open its Kanji entry`);
        tile.addEventListener("click", () => openKanjiEntry(kanji));
        item.append(tile);
        list.append(item);
      });
      rowNode.append(head, list);
      return rowNode;
    };
    const rows = make("div", "grammar-unit-kanji-rows");
    if (n5.length) rows.append(kanjiRow(n5, "N5 kanji", true));
    if (extra.length) rows.append(kanjiRow(extra, "Extra kanji", false));
    note.append(rows, make("p", "grammar-unit-note-hint", "Click a kanji to open it in the Kanji section."));
    return note;
  }

  // ---- Listen buttons ------------------------------------------------------------
  // Every example sentence and dialogue, card example, sentence breakdown,
  // table sentence and starting-sound card can be heard (src/shared/grammar-speech.js
  // says what is spoken). Click to hear
  // it, click again to hear it slower. A dialogue is said line by line, A in
  // the voice chosen in Settings and B in the other, so two people sound like
  // two. A slot is drawn with the page and filled once a voice is available.
  const LISTEN_RATE = 0.9;
  const LISTEN_SLOW_RATE = 0.65;
  const listenEntries = new WeakMap();
  let listenTicket = 0;
  const japaneseVoice = () => window.JapaneseVoice || null;

  function listenSlot(markup, say) {
    const lines = window.GrammarSpeech?.speechLines(markup, say) || [];
    if (!lines.length) return null;
    const slot = make("span", "grammar-listen-slot");
    listenEntries.set(slot, { lines, label: engine.plainText(String(markup).replace(/^\s*[AB]\s*[:：]\s*/gm, "")).replace(/\s*\n\s*/g, " ") });
    return slot;
  }

  function listenTitle(slow) {
    const credit = japaneseVoice()?.credit?.() || "";
    const name = slow ? "Listen slower" : "Listen";
    return `${name}${credit ? ` (${credit})` : ""}${slow ? "" : ". Click again to hear it slower."}`;
  }

  function fillListenSlots(scope = mount) {
    const voice = japaneseVoice();
    if (!voice?.available?.()) return;
    scope.querySelectorAll(".grammar-listen-slot:empty").forEach((slot) => {
      const entry = listenEntries.get(slot);
      if (!entry) return;
      const button = voice.speakerButton({ label: `Listen: ${entry.label}`, title: listenTitle(false), className: "grammar-listen" });
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        playListen(button, entry);
      });
      voice.prefetch?.(entry.lines.filter((line) => line.speaker !== "B").map((line) => line.text), { rate: LISTEN_RATE });
      slot.append(button);
    });
  }

  function playListen(button, entry) {
    const voice = japaneseVoice();
    if (!voice) return;
    const slow = button.dataset.next === "slow";
    const ticket = ++listenTicket;
    document.querySelectorAll(".grammar-listen.is-playing").forEach((node) => node.classList.remove("is-playing"));
    button.classList.add("is-playing");
    const other = voice.voice?.() === "male" ? "female" : "male";
    const finish = () => {
      button.classList.remove("is-playing");
      if (ticket !== listenTicket) return;
      // The next click plays it the other way: slower after normal, and back.
      button.dataset.next = slow ? "" : "slow";
      button.title = listenTitle(!slow);
      button.setAttribute("aria-label", `${slow ? "Listen" : "Listen slower"}: ${entry.label}`);
    };
    const sayLine = (index) => {
      if (ticket !== listenTicket) return finish();
      if (index >= entry.lines.length) return finish();
      const line = entry.lines[index];
      const started = voice.speak(line.text, {
        rate: slow ? LISTEN_SLOW_RATE : LISTEN_RATE,
        voice: line.speaker === "B" ? other : "",
        onEnd: () => sayLine(index + 1)
      });
      if (!started) finish();
    };
    sayLine(0);
  }

  japaneseVoice()?.onChange?.(() => fillListenSlots());

  // ---- Lesson page ---------------------------------------------------------------

  function openLesson(lessonId, { atQuiz = false, atPractice = false } = {}) {
    const lesson = lessonById(lessonId);
    if (!lesson || !lessonOpen(lesson.id)) return false;
    closeQuiz();
    view = { screen: "lesson", lessonId: lesson.id };
    render();
    if (atPractice && mount.querySelector("#grammarLessonPractice")) {
      mount.querySelector("#grammarLessonPractice").scrollIntoView({ block: "center" });
      focusLater("#grammarLessonPracticeStart");
    } else if (atQuiz) {
      mount.querySelector("#grammarLessonQuiz")?.scrollIntoView({ block: "center" });
      focusLater("#grammarLessonQuizStart");
    } else {
      scrollToTop();
      focusLater("#grammarLessonTitle");
    }
    return true;
  }

  function showHome({ unitKey = "", selector = "" } = {}) {
    closeQuiz();
    view = { screen: "home" };
    render();
    scrollToTop();
    focusLater(selector, unitKey ? `[data-unit-open="${unitKey}"]` : "", "#grammarLessonsHeading");
  }

  function showUnit(unitKey, { selector = "" } = {}) {
    const row = unitOverview().find((entry) => entry.key === unitKey);
    if (!row || row.state === "locked") return false;
    closeQuiz();
    view = { screen: "unit", unitId: row.key };
    render();
    scrollToTop();
    focusLater(selector, "#grammarUnitTitle");
    return true;
  }

  // The Exam Practice page, once every unit test is passed.
  function showExams({ selector = "" } = {}) {
    if (!exams()?.isOpen()) return false;
    closeQuiz();
    view = { screen: "exams" };
    render();
    scrollToTop();
    focusLater(selector, "#grammarExamsTitle");
    return true;
  }

  // Back to the lessons: the unit page a lesson belongs to, with focus on
  // its tile, or the home page.
  function showLibrary(focusLessonId = "", { selector = "" } = {}) {
    const lesson = lessonById(focusLessonId);
    const row = lesson && unitOverview().find((entry) => entry.lessons.some((lessonRow) => lessonRow.lesson.id === lesson.id));
    if (row && showUnit(row.key, { selector: selector || `[data-lesson-start="${lesson.id}"]` })) return;
    showHome({ selector });
  }

  // Tables and lists without their own caption or title are named by the
  // heading of the section they sit in.
  function renderTable(block, labelId) {
    const frame = make("div", "grammar-lesson-table-frame");
    const table = make("table", "grammar-lesson-table");
    if (block.caption) table.append(markupNode("caption", "", block.caption));
    else table.setAttribute("aria-labelledby", labelId);
    const head = make("thead");
    const headRow = make("tr");
    block.columns.forEach((column) => {
      const cell = markupNode("th", "", column);
      cell.scope = "col";
      headRow.append(cell);
    });
    head.append(headRow);
    const body = make("tbody");
    block.rows.forEach((row) => {
      const tableRow = make("tr");
      if (row.label !== undefined) {
        const label = markupNode("th", "", row.label);
        label.scope = "row";
        tableRow.append(label);
      }
      row.cells.forEach((cellText, cellIndex) => {
        const cell = markupNode("td", "", cellText);
        if (window.GrammarSpeech?.isSpokenTableCell(block, row, cellIndex)) {
          const listen = listenSlot(cellText, Array.isArray(row.say) ? row.say[cellIndex] ?? undefined : undefined);
          if (listen) {
            cell.classList.add("has-listen");
            cell.append(listen);
          }
        }
        tableRow.append(cell);
      });
      body.append(tableRow);
    });
    table.append(head, body);
    frame.append(table);
    return frame;
  }

  function renderDistance(block) {
    const figure = make("figure", "grammar-lesson-distance");
    const summary = block.items.map((item) => `${item.label}: ${item.kana}`).join(", ");
    figure.setAttribute("role", "img");
    figure.setAttribute("aria-label", `Distance diagram. ${summary}.`);
    block.items.forEach((item, index) => {
      if (index > 0) {
        const line = make("span", "grammar-lesson-distance-line");
        line.dataset.step = String(index);
        figure.append(line);
      }
      const node = make("div", "grammar-lesson-distance-node");
      node.dataset.step = String(index);
      const symbol = markupNode("span", "grammar-lesson-distance-symbol", item.symbol);
      symbol.lang = "ja";
      const caption = make("span", "grammar-lesson-distance-label");
      const kana = make("span", "", item.kana);
      kana.lang = "ja";
      caption.append(`${item.label} / `, kana);
      node.append(symbol, caption);
      figure.append(node);
    });
    return figure;
  }

  // A sentence: the Japanese, then optional romaji and the English.
  function renderSentence(sentence, className) {
    const wrap = make("div", className);
    const japanese = markupNode("p", "grammar-lesson-sentence-ja", sentence.ja);
    japanese.lang = "ja";
    wrap.append(japanese);
    if (sentence.romaji) wrap.append(markupNode("p", "grammar-lesson-romaji", sentence.romaji));
    wrap.append(markupNode("p", "grammar-lesson-sentence-en", sentence.en));
    const listen = listenSlot(sentence.ja, sentence.say);
    if (listen) wrap.append(listen);
    return wrap;
  }

  function withTone(node, tone) {
    if (tone) node.dataset.tone = tone;
    return node;
  }

  function renderCards(block, labelId, blockId) {
    const wrap = make("div", "grammar-lesson-cards-block");
    const list = make("ul", "grammar-lesson-cards");
    if (block.title) {
      const title = markupNode("p", "grammar-lesson-eyebrow", block.title);
      title.id = `${blockId}Title`;
      wrap.append(title);
      list.setAttribute("aria-labelledby", title.id);
    } else {
      list.setAttribute("aria-labelledby", labelId);
    }
    list.style.setProperty("--card-columns", String(block.items.length));
    block.items.forEach((item) => {
      const card = withTone(make("li", "grammar-lesson-card-item"), item.tone);
      if (item.eyebrow) card.append(markupNode("span", "grammar-lesson-card-eyebrow", item.eyebrow));
      const main = markupNode("strong", "grammar-lesson-card-main", item.main);
      main.lang = "ja";
      card.append(main);
      if (window.GrammarSpeech?.isSentenceCell(item.main)) {
        const listen = listenSlot(item.main, item.say);
        if (listen) {
          card.classList.add("has-listen");
          card.append(listen);
        }
      }
      if (item.sub) card.append(markupNode("span", "grammar-lesson-card-sub", item.sub));
      if (item.note) card.append(markupNode("span", "grammar-lesson-card-note", item.note));
      if (item.example) card.append(renderSentence(item.example, "grammar-lesson-card-example"));
      list.append(card);
    });
    wrap.append(list);
    return wrap;
  }

  function renderBreakdown(block, labelId, blockId) {
    const figure = make("figure", "grammar-lesson-breakdown");
    if (block.title) {
      const title = markupNode("figcaption", "grammar-lesson-eyebrow", block.title);
      title.id = `${blockId}Title`;
      figure.append(title);
      figure.setAttribute("aria-labelledby", title.id);
    } else {
      figure.setAttribute("aria-labelledby", labelId);
    }
    const parts = make("ol", "grammar-lesson-parts");
    parts.setAttribute("aria-label", "Sentence parts");
    parts.style.setProperty("--part-columns", String(block.parts.length));
    block.parts.forEach((part) => {
      const item = withTone(make("li", "grammar-lesson-part"), part.tone);
      const japanese = markupNode("strong", "grammar-lesson-part-ja", part.ja);
      japanese.lang = "ja";
      item.append(japanese);
      if (part.romaji) item.append(markupNode("span", "grammar-lesson-part-romaji", part.romaji));
      item.append(markupNode("span", "grammar-lesson-part-label", part.label));
      parts.append(item);
    });
    figure.append(parts, renderSentence(block.sentence, "grammar-lesson-breakdown-sentence"));
    if (block.note) figure.append(markupNode("p", "grammar-lesson-breakdown-note", block.note));
    return figure;
  }

  // A quick check inside a section: pick an answer and see why at once.
  // Choices stay open, so a learner can try again after a wrong pick.
  function renderCheck(block, blockId) {
    const box = make("div", "grammar-lesson-check");
    const label = make("p", "grammar-lesson-check-label", "Quick check");
    const prompt = markupNode("p", "grammar-lesson-check-prompt", block.prompt);
    prompt.id = `${blockId}Prompt`;
    box.append(label, prompt);
    if (block.sentence) {
      const sentence = markupNode("p", "grammar-lesson-check-sentence", block.sentence);
      sentence.lang = "ja";
      box.append(sentence);
    }
    const choices = make("div", "grammar-lesson-check-choices");
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-labelledby", prompt.id);
    const feedback = make("p", "grammar-lesson-check-feedback");
    feedback.setAttribute("role", "status");
    engine.choiceOrder({ id: blockId, choices: block.choices }, 0).forEach((index) => {
      const choice = block.choices[index];
      const button = make("button", "grammar-lesson-check-choice");
      button.type = "button";
      button.append(markupNode("span", "", choice.text));
      button.lang = /[\u3040-\u30ff\u4e00-\u9fff]/.test(engine.plainText(choice.text)) ? "ja" : "en";
      button.addEventListener("click", () => {
        const right = index === block.answer;
        choices.querySelectorAll(".grammar-lesson-check-choice").forEach((other) => other.classList.remove("is-right", "is-wrong"));
        button.classList.add(right ? "is-right" : "is-wrong");
        feedback.className = `grammar-lesson-check-feedback ${right ? "is-right" : "is-wrong"}`;
        feedback.replaceChildren(make("strong", "", right ? "Right. " : "Not quite. "), markupNode("span", "", right ? block.correct : choice.feedback));
      });
      choices.append(button);
    });
    box.append(choices, feedback);
    return box;
  }

  // Spot the mistake: each wrong sentence hides its fix until it's revealed.
  function renderSpot(block, labelId, blockId) {
    const wrap = make("div", "grammar-lesson-group");
    const list = make("ul", "grammar-lesson-spot");
    if (block.title) {
      const title = markupNode("p", "grammar-lesson-group-title", block.title);
      title.id = `${blockId}Title`;
      wrap.append(title);
      list.setAttribute("aria-labelledby", title.id);
    } else {
      list.setAttribute("aria-labelledby", labelId);
    }
    block.items.forEach((item, index) => {
      const row = make("li", "grammar-lesson-spot-row");
      const wrong = markupNode("span", "grammar-lesson-spot-wrong", item.wrong);
      wrong.lang = "ja";
      const head = make("div", "grammar-lesson-spot-head");
      head.append(wrong);
      if (item.meaning) head.append(markupNode("span", "grammar-lesson-spot-meaning", item.meaning));
      const answer = make("div", "grammar-lesson-spot-answer");
      answer.id = `${blockId}Answer${index + 1}`;
      answer.hidden = true;
      const fix = markupNode("span", "grammar-lesson-spot-fix", item.fix);
      fix.lang = "ja";
      answer.append(fix, markupNode("span", "grammar-lesson-spot-why", item.why));
      const reveal = make("button", "grammar-lesson-spot-reveal", "Show the fix");
      reveal.type = "button";
      reveal.setAttribute("aria-expanded", "false");
      reveal.setAttribute("aria-controls", answer.id);
      reveal.addEventListener("click", () => {
        const open = answer.hidden;
        answer.hidden = !open;
        reveal.setAttribute("aria-expanded", String(open));
        reveal.textContent = open ? "Hide" : "Show the fix";
      });
      row.append(head, reveal, answer);
      list.append(row);
    });
    wrap.append(list);
    return wrap;
  }

  function renderBlock(block, labelId, blockId) {
    if (block.type === "text") return markupNode("p", "grammar-lesson-text", block.text);
    if (block.type === "rule") return markupNode("p", "grammar-lesson-rule", block.text);
    if (block.type === "check") return renderCheck(block, blockId);
    if (block.type === "spot") return renderSpot(block, labelId, blockId);
    if (block.type === "cards") return renderCards(block, labelId, blockId);
    if (block.type === "breakdown") return renderBreakdown(block, labelId, blockId);
    if (block.type === "table") return renderTable(block, labelId);
    if (block.type === "distance") return renderDistance(block);
    if (block.type === "tip") {
      const tip = make("aside", "grammar-lesson-tip");
      tip.setAttribute("aria-label", block.title || "Tip");
      if (block.title) tip.append(make("strong", "", block.title));
      tip.append(markupNode("p", "", block.text));
      return tip;
    }
    if (block.type === "sounds") {
      const grid = make("ul", "grammar-lesson-sounds");
      grid.setAttribute("aria-label", "Starting sounds");
      block.items.forEach((item) => {
        const card = make("li", "grammar-lesson-sound");
        const kana = make("strong", "grammar-lesson-sound-kana", item.kana);
        kana.lang = "ja";
        card.append(kana, make("span", "grammar-lesson-sound-romaji", item.romaji), make("span", "grammar-lesson-sound-meaning", item.meaning));
        const listen = listenSlot(item.kana, item.say);
        if (listen) card.append(listen);
        grid.append(card);
      });
      return grid;
    }
    const wrap = make("div", "grammar-lesson-group");
    const list = make("ul", block.type === "list" ? "grammar-lesson-bullets" : "grammar-lesson-examples");
    if (block.title) {
      const title = markupNode("p", "grammar-lesson-group-title", block.title);
      title.id = `${blockId}Title`;
      wrap.append(title);
      list.setAttribute("aria-labelledby", title.id);
    } else {
      list.setAttribute("aria-labelledby", labelId);
    }
    block.items.forEach((item) => {
      if (block.type === "list") {
        list.append(markupNode("li", "", item));
        return;
      }
      const row = make("li", "grammar-lesson-example");
      const detailed = Boolean(item.label || item.romaji || item.note);
      row.classList.toggle("is-detailed", detailed);
      if (item.label) row.append(markupNode("span", "grammar-lesson-example-label", item.label));
      const japanese = markupNode("span", "grammar-lesson-example-ja", item.ja);
      japanese.lang = "ja";
      row.append(japanese);
      if (item.romaji) row.append(markupNode("span", "grammar-lesson-romaji", item.romaji));
      row.append(markupNode("span", "grammar-lesson-example-en", item.en));
      if (item.note) row.append(markupNode("span", "grammar-lesson-example-note", item.note));
      const listen = listenSlot(item.ja, item.say);
      if (listen) row.append(listen);
      list.append(row);
    });
    wrap.append(list);
    return wrap;
  }

  function makeSection(number, titleMarkup, id) {
    const section = make("section", "grammar-lesson-section");
    const heading = make("h3", "grammar-lesson-section-title");
    heading.id = id;
    heading.tabIndex = -1;
    heading.append(make("span", "grammar-lesson-section-number", `${number}.`), " ", markupNode("span", "", titleMarkup));
    section.setAttribute("aria-labelledby", id);
    section.append(heading);
    return section;
  }

  // ---- Quiz (focus mode) ----------------------------------------------------------
  // A lesson quiz or a unit test runs on its own page, the way a Kana round
  // does: the sidebar and the Grammar header leave, a timer runs, and every
  // answer is explained before the next question. The results page brings the
  // sidebar back. A quiz is in memory only: leaving part way through drops it.

  let quiz = null;
  let quizUi = null;
  let quizTimer = 0;
  let unitTestSource = null;
  let unitTestLessons = null;
  let unitTests = new Map();

  function currentUnitTests() {
    const source = root.GrammarLessonsData?.UNIT_TESTS;
    const list = currentLessons();
    if (source !== unitTestSource || list !== unitTestLessons) {
      unitTestSource = source;
      unitTestLessons = list;
      unitTests = engine.loadUnitTests(source, list, { warn: (message) => console.warn(message), checked: root.GrammarLessonsData?.CHECKED === true });
    }
    return unitTests;
  }

  function quizElements() {
    if (quizUi) return quizUi;
    const quizRoot = make("div", "focus-practice grammar-quiz");
    quizRoot.id = "grammarQuiz";
    quizRoot.hidden = true;
    const setup = make("div");
    setup.dataset.practiceState = "setup";

    const page = make("div", "practice-focus grammar-quiz-page");
    page.dataset.practiceState = "practice";
    page.hidden = true;
    // The bar: End on the left; what is running, with its pass mark, in the
    // middle; the timer and the count on the right; one segment per question.
    const header = make("header", "grammar-quiz-header");
    const bar = make("div", "practice-focus-bar grammar-quiz-bar");
    const end = makeButton("grammarQuizEnd", "", "button button-secondary grammar-quiz-end", () => askEndQuiz());
    const endLabel = make("span", "", "End quiz");
    end.append(icon("cross"), endLabel);
    const title = make("div", "grammar-quiz-title");
    const titleChip = make("span", "grammar-quiz-title-chip");
    titleChip.setAttribute("aria-hidden", "true");
    const titleName = make("strong", "grammar-quiz-title-name");
    const titlePill = make("span", "grammar-quiz-title-pill");
    title.append(titleChip, titleName, titlePill);
    const meta = make("div", "practice-focus-meta");
    const timer = make("span", "practice-timer");
    const time = make("span", "", "00:00");
    time.id = "grammarQuizTimer";
    timer.append(make("span", "sr-only", "Time "), time);
    const progressText = make("span", "grammar-quiz-count");
    progressText.id = "grammarQuizProgress";
    meta.append(timer, progressText);
    bar.append(end, title, meta);
    const segments = make("div", "grammar-quiz-segments");
    segments.setAttribute("aria-hidden", "true");
    header.append(bar, segments);
    const stage = make("div", "grammar-quiz-stage");
    stage.id = "grammarQuizStage";
    page.append(header, stage);

    const summary = make("div", "practice-summary grammar-quiz-results");
    summary.id = "grammarQuizResults";
    summary.dataset.practiceState = "summary";
    summary.hidden = true;
    quizRoot.append(setup, page, summary);
    elements.grammarView.append(quizRoot);

    const focus = FocusPractice.create({
      name: "grammar-quiz",
      view: "grammar",
      root: quizRoot,
      onLeaveRound: () => {
        stopQuizTimer();
        quiz = null;
      },
      onStateChange: (state) => {
        quizRoot.hidden = state === "setup";
        elements.grammarView.classList.toggle("is-quiz", state !== "setup");
        // A lesson quiz or unit test closes Notes until its results show;
        // practice and review runs don't (notes-lock.js).
        void window.NotesLock?.set("grammar-quiz", state === "practice" && Boolean(quiz) && !isPracticeRun(quiz.kind));
      },
      onSummaryEscape: () => leaveQuiz()
    });
    quizUi = { page, stage, summary, progressText, segments, time, timer, end, endLabel, titleChip, titleName, titlePill, focus };
    return quizUi;
  }

  function quizLength(spec) {
    return spec.kind === "unit" ? "test" : "quiz";
  }

  // The first control to focus on a new question or exercise.
  const FIRST_CONTROL = ".grammar-quiz-stage .grammar-lesson-choice, .grammar-quiz-stage .grammar-practice-tile, .grammar-quiz-stage .grammar-practice-part";

  // Practice and review runs bring a wrong first try back once, at the end,
  // and do not count toward completing anything.
  const isPracticeRun = (kind) => kind === "practice" || kind === "review";

  // spec: { kind: "lesson", lesson }, { kind: "practice", lesson },
  // { kind: "unit", unit, number } or { kind: "review", questions }
  function startQuiz(spec) {
    let questions = [];
    if (spec.kind === "unit") {
      const { settings, pool } = unitTestPool(spec.unit.id);
      questions = engine.drawUnitTest(pool, { length: settings.length });
    }
    else if (spec.kind === "practice") questions = [...(spec.lesson.exercises || [])];
    else if (spec.kind === "review") questions = [...spec.questions];
    else questions = engine.questionsForRun(spec.lesson);
    if (!questions.length) return false;
    const ui = quizElements();
    attemptSeed += 1;
    const now = Date.now();
    quiz = { ...spec, seed: attemptSeed, questions, index: 0, answers: [], draft: null, startedAt: now, questionStartedAt: now, endedAt: 0, result: null };
    setQuizBar(spec, questions.length);
    ui.focus.show("practice", { focus: false });
    startQuizTimer();
    renderQuizQuestion();
    ui.stage.scrollTop = 0;
    ui.focus.focus(FIRST_CONTROL);
    return true;
  }

  function practise(lessonId) {
    const lesson = lessonById(lessonId);
    if (!lesson?.exercises?.length || !lessonOpen(lesson.id)) return false;
    return startQuiz({ kind: "practice", lesson });
  }

  // Quiz questions and exercises for the points to review, from open lessons.
  function reviewQueue(pointIds = weakPointIds()) {
    const open = lessonRows().filter((row) => row.unlocked).map((row) => row.lesson.id);
    return engine.reviewItems(currentLessons(), open, pointIds);
  }

  // A review run covers the ten most recent points, one question or so each.
  function startReview() {
    const questions = reviewQueue(weakPointIds().slice(0, 10));
    return questions.length ? startQuiz({ kind: "review", questions }) : false;
  }

  function takeQuiz(lessonId) {
    const lesson = lessonById(lessonId);
    if (!lesson || !lessonOpen(lesson.id)) return false;
    return startQuiz({ kind: "lesson", lesson });
  }

  function takeUnitTest(unitId) {
    const rows = engine.unitStates(root.GrammarLessonsData?.UNITS, currentLessons(), progress);
    const index = rows.findIndex((row) => row.unit.id === unitId);
    if (index < 0 || !rows[index].unlocked) return false;
    const number = engine.groupByUnit(currentLessons(), root.GrammarLessonsData?.UNITS).findIndex((group) => group.unit?.id === unitId) + 1;
    return startQuiz({ kind: "unit", unit: rows[index].unit, number });
  }

  // Hides the quiz page, if it is showing, without saving anything.
  // A question's rule line is either a rule ("The verb comes last.") or the
  // title of the lesson section that teaches it ("か or も?"). A title reads
  // as a pointer, not a rule, so it gets its own label.
  let sectionTitles = null;
  let sectionTitlesSource = null;
  function ruleLabel(rule) {
    const list = currentLessons();
    if (list !== sectionTitlesSource) {
      sectionTitlesSource = list;
      sectionTitles = new Set(list.flatMap((lesson) => [...lesson.sections, ...(lesson.closing || [])].map((section) => section.title)));
    }
    const text = String(rule || "").trim();
    return sectionTitles.has(text) || /[?？…]$/.test(text) ? "From the lesson: " : "The rule: ";
  }

  function endQuizLabel(spec) {
    return { practice: "End practice", review: "End review", unit: "End test" }[spec?.kind] || "End quiz";
  }

  // Ending a run with answers asks once, as the exam does: the first press
  // says what would be lost, the second ends. Answering or moving on undoes
  // the question.
  function askEndQuiz() {
    const ui = quizUi;
    const answered = quiz && !quiz.result ? quiz.answers.length : 0;
    if (!answered || ui.end.dataset.confirm) {
      delete ui.end.dataset.confirm;
      leaveQuiz();
      return;
    }
    ui.end.dataset.confirm = "true";
    ui.endLabel.textContent = `End now? ${answered} ${answered === 1 ? "answer" : "answers"} won’t be saved`;
  }

  function resetEndQuiz() {
    if (!quizUi?.end.dataset.confirm) return;
    delete quizUi.end.dataset.confirm;
    quizUi.endLabel.textContent = endQuizLabel(quiz);
  }

  function closeQuiz() {
    examPractice?.close();
    stopQuizTimer();
    quiz = null;
    if (quizUi && quizUi.focus.state !== "setup") quizUi.focus.show("setup", { focus: false });
  }

  // Leaves the quiz page without saving the attempt, back to where it began.
  function leaveQuiz(after = null) {
    const spec = quiz;
    closeQuiz();
    if (after) after();
    else if (spec?.kind === "lesson") openLesson(spec.lesson.id, { atQuiz: true });
    else if (spec?.kind === "practice") openLesson(spec.lesson.id, { atPractice: true });
    else if (spec?.kind === "unit") showUnit(spec.unit.id, { selector: `[data-unit-test="${spec.unit.id}"]` });
    else if (spec?.kind === "review" && spec.from?.lesson) openLesson(spec.from.lesson.id, { atQuiz: true });
    else if (spec?.kind === "review" && spec.from?.unit) showUnit(spec.from.unit.id, { selector: `[data-unit-test="${spec.from.unit.id}"]` });
    else if (spec?.kind === "review") showHome({ selector: "#grammarReviewStart" });
  }

  function quizElapsedMs() {
    return quiz ? Math.max(0, (quiz.endedAt || Date.now()) - quiz.startedAt) : 0;
  }

  function formatQuizTime(ms) {
    const seconds = Math.floor(ms / 1000);
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function updateQuizTimer() {
    if (quizUi && quiz) quizUi.time.textContent = formatQuizTime(quizElapsedMs());
  }

  function startQuizTimer() {
    stopQuizTimer();
    updateQuizTimer();
    quizTimer = window.setInterval(updateQuizTimer, 1000);
  }

  function stopQuizTimer() {
    window.clearInterval(quizTimer);
    quizTimer = 0;
  }

  function quizAnswerFor(question) {
    return question ? quiz.answers.find((answer) => answer.questionId === question.id) || null : null;
  }

  // What runs, named in the bar: the lesson's glyph, the kind of run and its
  // pass mark. Practice and review are untimed.
  function setQuizBar(spec, total) {
    const ui = quizUi;
    const names = { lesson: "Lesson quiz", practice: "Practice", unit: `Unit ${spec.number} test`, review: "Review" };
    delete ui.end.dataset.confirm;
    ui.endLabel.textContent = endQuizLabel(spec);
    ui.titleName.textContent = names[spec.kind];
    if (spec.lesson) {
      ui.titleChip.dataset.colour = engine.lessonColour(currentLessons().indexOf(spec.lesson) + 1);
      renderMarkup(ui.titleChip, lessonGlyph(spec.lesson));
    } else {
      delete ui.titleChip.dataset.colour;
      ui.titleChip.textContent = spec.kind === "unit" ? String(spec.number) : "";
      if (spec.kind === "review") ui.titleChip.append(icon("redo"));
    }
    const timed = !isPracticeRun(spec.kind);
    ui.titlePill.textContent = timed ? `Pass: ${engine.passMark(total, spec.kind === "unit" ? engine.UNIT_PASS_PERCENT : engine.PASS_PERCENT)} / ${total}` : "Untimed";
    ui.timer.hidden = !timed;
  }

  // The count ("4 of 10") and one segment per question: done, current, to come.
  function updateQuizProgress() {
    const ui = quizUi;
    const total = quiz.questions.length;
    // Second tries join the end of a practice or review run; the count stays
    // on the run's own items ("3 of 10"), then counts the second tries.
    const firsts = quiz.questions.filter((item) => !item.retryOf).length;
    const current = quiz.questions[quiz.index];
    const count = current?.retryOf ? `Second try ${quiz.index - firsts + 1} of ${total - firsts}` : `${quiz.index + 1} of ${firsts}`;
    ui.progressText.replaceChildren(make("span", "sr-only", current?.retryOf ? "" : quiz.kind === "practice" ? "Exercise " : "Question "), count);
    const segments = quiz.questions.map((item, index) => {
      const segment = make("span");
      if (index === quiz.index) segment.className = quizAnswerFor(item) ? "is-done" : "is-current";
      else if (index < quiz.index) segment.className = "is-done";
      return segment;
    });
    ui.segments.replaceChildren(...segments);
    ui.segments.classList.toggle("is-dense", total > 24);
  }

  // The lesson an item comes from, so its card takes that lesson's colour.
  let itemLessonSource = null;
  let itemLessons = new Map();
  function lessonForItem(item) {
    const list = currentLessons();
    if (list !== itemLessonSource) {
      itemLessonSource = list;
      itemLessons = new Map(list.flatMap((lesson) => [...lesson.practice.questions, ...(lesson.exercises || [])].map((entry) => [entry.id, lesson])));
    }
    const id = String(item.retryOf || item.id);
    if (itemLessons.has(id)) return itemLessons.get(id);
    // Unit-test questions name the lesson they were written for.
    const named = item.lesson ? list.find((lesson) => lesson.id === item.lesson) : null;
    if (named) return named;
    const unitLessons = quiz?.unit ? list.filter((lesson) => lesson.unit === quiz.unit.id) : list;
    return unitLessons.find((lesson) => lesson.pointIds.includes(item.pointIds?.[0])) || null;
  }

  // A question or exercise card: what to do, then a panel with the sentence
  // on top (in the lesson's colour) and the answers below.
  function quizCardFrame(item, formatLabel, promptMarkup) {
    const card = make("article", "grammar-quiz-card");
    card.setAttribute("aria-labelledby", "grammarQuizPrompt");
    card.dataset.questionId = item.id;
    const lesson = lessonForItem(item);
    if (lesson) card.dataset.colour = engine.lessonColour(currentLessons().indexOf(lesson) + 1);
    card.append(make("span", "grammar-lesson-format", formatLabel));
    const prompt = markupNode("h2", "grammar-lesson-prompt", promptMarkup);
    prompt.id = "grammarQuizPrompt";
    prompt.tabIndex = -1;
    const panel = make("div", "grammar-quiz-panel");
    const top = make("div", "grammar-quiz-panel-top");
    const bottom = make("div", "grammar-quiz-panel-bottom");
    panel.append(top, bottom);
    card.append(prompt, panel);
    return { card, top, bottom, panel };
  }

  function keyHint(text) {
    return make("p", "grammar-lesson-keys", text);
  }

  // Feedback after an answer, with the way on: a tinted panel with an icon,
  // what was right or wrong and why, and Next.
  function renderFeedback(result) {
    const feedback = make("section", "grammar-lesson-feedback");
    feedback.id = "grammarQuizFeedback";
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    feedback.setAttribute("aria-atomic", "true");
    if (!result) {
      feedback.hidden = true;
      return feedback;
    }
    feedback.classList.add(result.correct ? "is-correct" : "is-wrong");
    const mark = make("span", "grammar-lesson-feedback-icon");
    mark.setAttribute("aria-hidden", "true");
    mark.append(icon(result.correct ? "check" : "cross"));
    const body = make("div", "grammar-lesson-feedback-body");
    body.append(make("strong", "grammar-lesson-feedback-title", result.correct ? "Correct!" : "Not quite"), markupNode("p", "", result.message));
    // Once answered, the finished sentence can be heard;
    // before an answer it would give the answer away.
    const item = quiz.questions[quiz.index];
    // Right: under the message. Wrong: beside the right answer.
    const listen = listenSlot(window.GrammarSpeech?.answerLine(item) || "", item?.say);
    if (listen) feedback.classList.add("has-listen");
    if (result.correct && listen) body.append(listen);
    if (!result.correct) {
      const correctLine = make("p", "grammar-lesson-feedback-answer");
      const answerText = markupNode("span", "", result.answerText);
      answerText.lang = "ja";
      correctLine.append(make("span", "", "Answer: "), answerText);
      if (listen) correctLine.append(listen);
      const rule = make("p", "grammar-lesson-feedback-rule");
      rule.append(make("strong", "", ruleLabel(result.rule)), markupNode("span", "", result.rule));
      body.append(correctLine, rule);
    }
    const last = quiz.index === quiz.questions.length - 1;
    const next = makeButton("grammarQuizNext", last ? "See results" : "Next question", "button grammar-button-primary grammar-quiz-next", nextQuizQuestion);
    const enter = make("span", "grammar-key-hint", "Enter");
    enter.setAttribute("aria-hidden", "true");
    next.append(enter);
    next.setAttribute("aria-describedby", "grammarQuizFeedback");
    feedback.append(mark, body, next);
    return feedback;
  }

  // Under the card before an answer: a note on the left, Check on the right.
  function renderQuizFoot(check = null) {
    const foot = make("div", "grammar-lesson-actions");
    foot.append(make("span", "grammar-quiz-note", isPracticeRun(quiz.kind) ? "Anything you miss comes back once at the end." : ""));
    if (check) {
      const enter = make("span", "grammar-key-hint", "Enter");
      enter.setAttribute("aria-hidden", "true");
      check.append(enter);
      foot.append(check);
    }
    return foot;
  }

  // Choice buttons carry their on-screen number as data-choice-index, which
  // is what focus practice presses for the keys 1 to 4, and the choice they
  // stand for as data-answer-index.
  const isExercise = (item) => engine.EXERCISE_TYPES.includes(item?.type);

  function renderQuizQuestion() {
    resetEndQuiz();
    if (quiz.kind === "practice" || isExercise(quiz.questions[quiz.index])) {
      renderExercise();
      return;
    }
    const ui = quizUi;
    const question = quiz.questions[quiz.index];
    const answer = quizAnswerFor(question);
    const result = answer ? engine.judge(question, answer.choiceIndex) : null;
    updateQuizProgress();

    const format = engine.FORMAT_LABELS[question.format];
    const { card, top, bottom, panel } = quizCardFrame(question, question.retryOf ? `${format} · Second try` : format, question.prompt);
    const labelledBy = ["grammarQuizProgress", "grammarQuizPrompt"];
    if (question.sentence) {
      const sentence = markupNode("p", "grammar-lesson-sentence", question.sentence);
      sentence.id = "grammarQuizSentence";
      sentence.lang = "ja";
      top.append(sentence);
      labelledBy.push("grammarQuizSentence");
    }
    if (question.translation) top.append(markupNode("p", "grammar-lesson-translation", question.translation));
    if (!top.childNodes.length) top.remove();

    const choices = make("div", "grammar-lesson-choices");
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-labelledby", labelledBy.join(" "));
    engine.choiceOrder(question, quiz.seed).forEach((choiceIndex, position) => {
      const choice = question.choices[choiceIndex];
      const key = String(position + 1);
      const button = make("button", "grammar-lesson-choice");
      button.type = "button";
      button.dataset.choiceIndex = key;
      button.dataset.answerIndex = String(choiceIndex);
      button.setAttribute("aria-keyshortcuts", key);
      button.setAttribute("aria-label", `${key}: ${engine.plainText(choice.text)}`);
      const keyLabel = make("span", "grammar-lesson-choice-key", key);
      keyLabel.setAttribute("aria-hidden", "true");
      const text = markupNode("span", "grammar-lesson-choice-text", choice.text);
      text.lang = "ja";
      button.append(keyLabel, text);
      if (result) {
        button.disabled = true;
        const isAnswer = choiceIndex === question.answer;
        const isPicked = choiceIndex === result.choiceIndex;
        button.classList.toggle("is-correct", isAnswer);
        button.classList.toggle("is-wrong", isPicked && !isAnswer);
        if (isAnswer) button.append(withIcon("span", "grammar-lesson-choice-mark", "check", "Answer"));
        else if (isPicked) button.append(withIcon("span", "grammar-lesson-choice-mark", "cross", "Your answer"));
        if (isPicked) button.setAttribute("aria-label", `${key}: ${engine.plainText(choice.text)}, your answer`);
      } else {
        button.addEventListener("click", () => answerQuiz(choiceIndex));
      }
      choices.append(button);
    });
    bottom.append(choices, keyHint(result ? "Press Enter to continue." : `Press 1 to ${question.choices.length} to answer.`));
    panel.classList.toggle("is-answered", Boolean(result));
    card.append(renderFeedback(result));
    if (!result) card.append(renderQuizFoot());
    ui.stage.replaceChildren(card);
    fillListenSlots(card);
  }

  // Each answer becomes point evidence in the grammar mastery record, so a
  // mistake shows up as a point to review until it is answered correctly again.
  // firstPass: false for a second try, which never clears a weak point.
  // runId: the run the answer belongs to (see grammar-practice-engine.js).
  function recordEvidence(result, responseMs, { firstPass = true, runId = quiz ? `${quiz.kind}-${quiz.startedAt}` : "" } = {}) {
    logStudyAnswer({ section: "grammar", item: result.pointId, ok: result.correct === true, ms: responseMs, mode: "lesson" });
    const id = result.pointId;
    const previous = grammarPracticeData.progress[id];
    if (grammarPracticeEngine.isWeak(previous)) recordMilestoneClassification("grammar", id, previous);
    const next = grammarPracticeEngine.recordAnswer(
      previous,
      "lesson",
      {
        correct: result.correct,
        firstPass,
        responseMs,
        dateKey: localDateKey(),
        confusedPointId: result.confusedPointId,
        runId
      }
    );
    grammarPracticeData.progress[id] = next;
    if (saveJson(GRAMMAR_PRACTICE_KEY, grammarPracticeData)) recordMilestoneClassification("grammar", id, next);
  }

  function answerQuiz(choiceIndex) {
    const question = quiz?.questions[quiz.index];
    if (!question || quizAnswerFor(question) || quiz.result) return;
    const result = engine.judge(question, choiceIndex);
    if (!result) return;
    const responseMs = Math.max(250, Date.now() - quiz.questionStartedAt);
    quiz.answers.push({ questionId: question.id, choiceIndex: result.choiceIndex, responseMs });
    recordEvidence(result, responseMs, { firstPass: !question.retryOf });
    requeueMiss(question, result);
    renderQuizQuestion();
    quizUi.focus.focus("#grammarQuizNext");
    keepQuestionInView();
  }

  // On a short window, focusing Next can scroll the question under the
  // header. When the question and its feedback fit together, show both.
  function keepQuestionInView() {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const stage = quizUi?.stage;
      const card = stage?.firstElementChild;
      const next = stage?.querySelector("#grammarQuizNext");
      if (!card || !next) return;
      const top = stage.getBoundingClientRect().top;
      const cardTop = card.getBoundingClientRect().top;
      const span = next.getBoundingClientRect().bottom - cardTop + 8;
      if (cardTop < top && span <= stage.clientHeight) stage.scrollTop -= top - cardTop;
    }));
  }

  function nextQuizQuestion() {
    if (!quiz || quiz.result || !quizAnswerFor(quiz.questions[quiz.index])) return;
    if (quiz.index < quiz.questions.length - 1) {
      quiz.index += 1;
      quiz.draft = null;
      quiz.questionStartedAt = Date.now();
      renderQuizQuestion();
      quizUi.stage.scrollTop = 0;
      quizUi.focus.focus(FIRST_CONTROL);
      return;
    }
    finishQuiz();
  }

  // A finished quiz, unit test, practice or review is saved as a grammar
  // session, so Profile and milestones count every Grammar answer (a learner
  // who has passed every lesson and only reviews still shows up in Profile).
  // A practice or review run keeps its first tries as the score and the
  // misses put right on a second try as repaired.
  function recordSession(score, endedAt, { repaired = 0 } = {}) {
    const totalResponseMs = quiz.answers.reduce((sum, answer) => sum + (Number(answer.responseMs) || 0), 0);
    const practiceRun = isPracticeRun(quiz.kind);
    const session = {
      id: quiz.kind === "unit" ? `unit-test-${quiz.unit.id}-${endedAt}`
        : practiceRun ? `${quiz.kind}-${quiz.lesson?.id || "points"}-${endedAt}`
          : `lesson-${quiz.lesson.id}-${endedAt}`,
      level: JlptLevel.sectionLevel("grammar"),
      startedAt: quiz.startedAt,
      endedAt,
      date: localDateKey(),
      correct: score.correct,
      incorrect: score.total - score.correct,
      firstPassCorrect: score.correct,
      firstPassTotal: score.total,
      totalResponseMs,
      repaired,
      mode: practiceRun ? quiz.kind : "lesson",
      categories: [],
      setSize: score.total,
      stopwatchMs: Math.max(0, endedAt - quiz.startedAt),
      cancelled: false
    };
    // Practice and reviews are finished runs too (n5-journey reads this).
    if (practiceRun) session.completed = true;
    if (quiz.kind === "unit") session.unitId = quiz.unit.id;
    else if (quiz.lesson) session.lessonId = quiz.lesson.id;
    grammarPracticeData.sessions.unshift(session);
    grammarPracticeData.sessions = grammarPracticeData.sessions.slice(0, 200);
    saveJson(GRAMMAR_PRACTICE_KEY, grammarPracticeData);
    recordN5StudySession("grammar", endedAt, score.total);
  }

  // Unit tests pass at a lower percentage than lesson quizzes.
  function quizPassPercent() {
    return quiz?.kind === "unit" ? engine.UNIT_PASS_PERCENT : engine.PASS_PERCENT;
  }

  function finishQuiz() {
    const endedAt = Date.now();
    stopQuizTimer();
    quiz.endedAt = endedAt;
    if (isPracticeRun(quiz.kind)) {
      finishPractice(endedAt);
      return;
    }
    const score = engine.scoreAnswers(quiz.questions, quiz.answers);
    const allLessons = currentLessons();
    const openBefore = lessonRows().filter((row) => row.unlocked).map((row) => row.lesson.id);
    progress = quiz.kind === "unit"
      ? engine.recordUnitTest(progress, quiz.unit.id, score, { now: endedAt })
      : engine.recordAttempt(progress, quiz.lesson.id, score, { now: endedAt });
    saveProgress();
    recordSession(score, endedAt);
    // A finished quiz or test is written straight away, not on the debounced
    // timer, so a crash right after it can't lose a pass.
    if (typeof flushPersistToDisk === "function") void flushPersistToDisk();
    const newlyOpen = lessonRows()
      .filter((row) => row.unlocked && !openBefore.includes(row.lesson.id))
      .map((row) => row.lesson);
    quiz.result = { score, passed: engine.isPass(score, quizPassPercent()), newlyOpen };
    updateQuizTimer();
    renderQuizResults();
    quizUi.focus.show("summary", { focus: "#grammarQuizResultsHeading" });
  }

  function resultMessage(score, passed) {
    const word = quizLength(quiz);
    if (!passed) {
      return `You need ${engine.passMark(score.total, quizPassPercent())} of ${score.total} to pass. Read the explanations below, then take the ${word} again.`;
    }
    if (quiz.kind === "unit") return score.correct === score.total ? "Every answer was right. This unit is yours." : "Unit test passed. Look over the questions you missed below.";
    return score.correct === score.total ? "Every answer was right. Lesson complete." : "Lesson complete. Look over the questions you missed below.";
  }

  // A missed question or exercise on the results page: the right sentence,
  // what was chosen, and the rule.
  function renderReviewItem(row) {
    const item = row.question;
    const result = row.result;
    const entry = make("li", "grammar-quiz-review-item");
    const lesson = lessonForItem(item);
    if (lesson) entry.dataset.colour = engine.lessonColour(currentLessons().indexOf(lesson) + 1);
    const japanese = (markup, className) => {
      const node = markupNode("p", className, markup);
      node.lang = "ja";
      return node;
    };
    let given = "";
    if (isExercise(item)) {
      entry.append(make("p", "grammar-quiz-review-prompt", engine.EXERCISE_LABELS[item.type]));
      if (result) entry.append(japanese(result.answerText, "grammar-quiz-review-sentence"));
      given = result?.givenText || "";
    } else {
      const answerText = item.choices[item.answer].text;
      if (item.sentence?.includes(engine.BLANK)) {
        entry.append(japanese(engine.filledSentence(item), "grammar-quiz-review-sentence"));
      } else {
        entry.append(markupNode("p", "grammar-quiz-review-prompt", item.prompt));
        if (item.sentence) entry.append(japanese(item.sentence, "grammar-quiz-review-sentence"));
        const line = make("p", "grammar-quiz-review-answer");
        const text = markupNode("span", "", answerText);
        text.lang = "ja";
        line.append(make("strong", "", "Answer: "), text);
        entry.append(line);
      }
      given = result ? item.choices[result.choiceIndex].text : "";
    }
    const chose = make("p", "grammar-quiz-review-given");
    if (given) {
      const text = markupNode("s", "", given);
      text.lang = "ja";
      chose.append("You chose", text);
    }
    if (item.translation) {
      if (given) chose.append(" · ");
      chose.append(markupNode("span", "grammar-quiz-review-meaning", item.translation));
    }
    if (chose.childNodes.length) entry.append(chose);
    const rule = make("p", "grammar-quiz-review-rule");
    rule.append(make("strong", "", ruleLabel(item.rule)), markupNode("span", "", item.rule));
    entry.append(rule);
    return entry;
  }

  // What to look over: the first few missed items, the rest behind See all.
  function renderReviewList(items) {
    const review = make("section", "grammar-quiz-review");
    review.setAttribute("aria-labelledby", "grammarQuizReviewTitle");
    const head = make("div", "grammar-quiz-review-head");
    const title = make("h3", "", `${items.length} to review`);
    title.id = "grammarQuizReviewTitle";
    head.append(title);
    const list = make("ol", "grammar-quiz-review-list");
    list.setAttribute("aria-labelledby", "grammarQuizReviewTitle");
    items.forEach((row, index) => {
      const entry = renderReviewItem(row);
      entry.hidden = index >= 4;
      list.append(entry);
    });
    if (items.length > 4) {
      const all = make("button", "grammar-text-button grammar-quiz-review-all", `See all ${items.length}`);
      all.type = "button";
      all.setAttribute("aria-expanded", "false");
      all.addEventListener("click", () => {
        list.querySelectorAll(".grammar-quiz-review-item").forEach((entry) => { entry.hidden = false; });
        all.remove();
      });
      head.append(all);
    }
    review.append(head, list);
    return review;
  }

  // The top of the results page: a dark card with the verdict and the score.
  function renderResultHero({ passed, pill, meta, heading, message, scoreText, scoreLabel }) {
    const hero = make("section", `grammar-results-hero${passed ? " is-passed" : ""}`);
    hero.setAttribute("aria-labelledby", "grammarQuizResultsHeading");
    const copy = make("div", "grammar-results-copy");
    const line = make("div", "grammar-results-meta");
    line.append(make("span", `grammar-results-pill${passed ? " is-passed" : ""}`, pill), make("span", "", meta));
    const title = make("h2", "grammar-results-title", heading);
    title.id = "grammarQuizResultsHeading";
    title.tabIndex = -1;
    copy.append(line, title, make("p", "grammar-quiz-summary-message", message));
    const score = make("div", "grammar-results-score");
    const value = make("strong");
    value.id = "grammarQuizResultScore";
    const [got, of] = scoreText.split(" / ");
    value.append(make("span", "grammar-results-score-value", got), make("span", "grammar-results-score-of", ` / ${of}`));
    score.append(value, make("span", "grammar-results-score-label", scoreLabel));
    hero.append(copy, score);
    return hero;
  }

  function renderStats(cells) {
    const stats = make("div", "practice-summary-stats grammar-results-stats");
    cells.forEach(([label, value]) => {
      const cell = make("div");
      cell.append(make("span", "", label), make("strong", "", value));
      stats.append(cell);
    });
    return stats;
  }

  // A unit test, lesson by lesson: each lesson's tile with its score.
  function renderByLesson(rows) {
    const groups = new Map();
    rows.forEach((row) => {
      const lesson = lessonForItem(row.question);
      if (!lesson) return;
      const group = groups.get(lesson) || { correct: 0, total: 0 };
      group.total += 1;
      if (row.correct) group.correct += 1;
      groups.set(lesson, group);
    });
    if (!groups.size) return null;
    const section = make("section", "grammar-results-lessons");
    section.setAttribute("aria-labelledby", "grammarResultsByLesson");
    const title = make("h3", "", "By lesson");
    title.id = "grammarResultsByLesson";
    const list = make("ul", "grammar-results-lesson-list");
    list.setAttribute("aria-labelledby", "grammarResultsByLesson");
    const entries = [...groups].sort((left, right) => currentLessons().indexOf(left[0]) - currentLessons().indexOf(right[0]));
    const weakest = entries.filter(([, group]) => group.correct < group.total)
      .sort((left, right) => left[1].correct / left[1].total - right[1].correct / right[1].total)[0];
    entries.forEach(([lesson, group]) => {
      const item = make("li", "grammar-results-lesson");
      item.dataset.colour = engine.lessonColour(currentLessons().indexOf(lesson) + 1);
      item.classList.toggle("is-weakest", weakest?.[0] === lesson);
      const glyph = glyphNode(lesson, "grammar-results-lesson-glyph");
      glyph.setAttribute("aria-hidden", "true");
      const foot = make("div", "grammar-results-lesson-foot");
      foot.append(markupNode("span", "grammar-results-lesson-name", lesson.cardTitle || lesson.title), make("strong", "", `${group.correct} / ${group.total}`));
      item.append(glyph, foot);
      list.append(item);
    });
    section.append(title, list);
    if (weakest) {
      const note = make("p", "grammar-results-note");
      const glyph = markupNode("span", "", lessonGlyph(weakest[0]));
      glyph.lang = "ja";
      note.append(glyph, " was your weakest lesson. A quick redo would lock it in.");
      section.append(note);
    }
    return section;
  }

  // A short review of just the items missed in this run.
  function reviewMistakesButton(items) {
    const questions = [...new Map(items.map((item) => [item.retryOf || item.id, { ...item, id: item.retryOf || item.id, retryOf: undefined }])).values()];
    return makeButton("grammarQuizReviewMistakes", "Review mistakes", "button grammar-button-outline",
      () => leaveQuiz(() => startQuiz({ kind: "review", questions, from: quiz.kind === "unit" ? { unit: quiz.unit } : quiz.lesson ? { lesson: quiz.lesson } : null })));
  }

  // What to offer after a pass: the unit test once a unit is complete,
  // otherwise the next lesson when it is open. After a unit test, the next
  // unit when it is open.
  function nextStep() {
    if (!quiz.result.passed) return null;
    if (quiz.kind === "unit") {
      const rows = unitOverview();
      const next = rows[rows.findIndex((row) => row.key === quiz.unit.id) + 1];
      if (next && next.state !== "locked") return { label: `Continue to ${unitLabel(next)}`, run: () => leaveQuiz(() => showUnit(next.key)) };
      // After the last unit test, the way on is Exam Practice.
      const units = rows.filter((row) => row.unit && row.hasTest);
      if ((!next || !next.unit) && units.length && units.every((row) => row.state === "complete")) return { label: "Go to Exam Practice", run: () => leaveQuiz(() => showExams()) };
      return null;
    }
    if (quiz.kind !== "lesson") return null;
    const allLessons = currentLessons();
    const unitRow = engine.unitStates(root.GrammarLessonsData?.UNITS, allLessons, progress).find((row) => row.unit.id === quiz.lesson.unit);
    if (unitRow?.unlocked && !unitRow.record.passed && unitTestLength(unitRow.unit.id)) {
      const unitId = unitRow.unit.id;
      return { label: "Take the unit test", run: () => leaveQuiz(() => takeUnitTest(unitId)) };
    }
    const next = allLessons[allLessons.indexOf(quiz.lesson) + 1];
    if (next && lessonOpen(next.id)) {
      return { label: "Next lesson", run: () => leaveQuiz(() => openLesson(next.id)) };
    }
    return null;
  }

  function renderQuizResults() {
    const { score, passed, newlyOpen } = quiz.result;
    const word = quizLength(quiz);
    const unit = quiz.kind === "unit";
    const position = unit ? 0 : currentLessons().indexOf(quiz.lesson) + 1;
    const mark = engine.passMark(score.total, quizPassPercent());
    const card = make("article", "practice-summary-card grammar-quiz-summary");
    card.setAttribute("aria-labelledby", "grammarQuizResultsHeading");
    card.classList.toggle("is-passed", passed);
    // A retake that fails doesn't undo an earlier pass: say so.
    const keptPass = !passed && (unit ? engine.unitRecordFor(progress, quiz.unit.id).passed : engine.recordFor(progress, quiz.lesson.id).completed);
    card.append(renderResultHero({
      passed,
      pill: passed ? "Passed" : keptPass ? "Not passed this time" : "Not passed yet",
      meta: `${unit ? `Unit ${quiz.number} test` : `Lesson ${position} quiz`} · ${formatQuizTime(quizElapsedMs())}`,
      heading: passed ? (unit ? "Unit test passed" : "Quiz passed") : keptPass ? "Not passed this time" : "Not passed yet",
      message: keptPass
        ? `Your earlier pass still counts, so the ${unit ? "unit" : "lesson"} stays complete. Read the explanations below and try again whenever you like.`
        : resultMessage(score, passed),
      scoreText: `${score.correct} / ${score.total}`,
      scoreLabel: unit ? engine.plainText(quiz.unit.title) : engine.plainText(quiz.lesson.cardTitle || quiz.lesson.title)
    }));
    card.append(renderStats([["Accuracy", `${score.percent}%`], ["Time", formatQuizTime(quizElapsedMs())], ["Pass mark", `${mark} / ${score.total}`]]));
    newlyOpen.forEach((opened) => {
      const notice = make("p", "grammar-lesson-unlocked");
      notice.append(make("strong", "", "Next lesson open: "), markupNode("span", "", opened.title));
      card.append(notice);
    });
    if (unit) {
      const byLesson = renderByLesson(score.rows);
      if (byLesson) card.append(byLesson);
    }
    const missed = score.rows.filter((row) => !row.correct);
    if (missed.length) card.append(renderReviewList(missed));
    // A confused point (が for a wrong tile, say) is listed only once a lesson
    // that teaches it is open.
    const openIds = new Set(lessonRows().filter((row) => row.unlocked).map((row) => row.lesson.id));
    const ownPoints = new Set(missed.map((row) => row.question.pointIds[0]));
    const behind = score.missedPointIds.filter((id) => ownPoints.has(id) || engine.lessonsForPoint(currentLessons(), id).some((lesson) => openIds.has(lesson.id)));
    if (behind.length) card.append(makePointLinks(behind, "Grammar points behind your mistakes"));

    const actions = make("div", "practice-summary-actions");
    const spec = { ...quiz, result: undefined };
    actions.append(makeButton("grammarQuizDone", unit ? "Back to unit" : "Back to lesson", "button button-secondary", () => leaveQuiz()));
    if (missed.length) actions.append(reviewMistakesButton(missed.map((row) => row.question)));
    const step = nextStep();
    actions.append(makeButton("grammarQuizRetake", `Retake ${word}`, passed ? "button button-secondary" : "button grammar-button-highlight",
      () => leaveQuiz(() => startQuiz(spec))));
    if (step) actions.append(makeButton("grammarQuizNextStep", step.label, "button grammar-button-highlight", step.run));
    card.append(actions);
    quizUi.summary.replaceChildren(card);
    quizUi.summary.scrollTop = 0;
  }

  // ---- Practice exercises ------------------------------------------------------
  // Hands-on exercises before the quiz: particle gaps, sentence order, and
  // find-and-fix. A wrong first try comes back once at the end of the run;
  // only first tries count toward the score.

  const EXERCISE_PROMPTS = Object.freeze({
    particle: "Choose the particle for each gap.",
    order: "Put the pieces in order.",
    fix: "Find the mistake, then fix it."
  });

  function exerciseDraft() {
    quiz.draft ||= { picks: [], order: [], part: null };
    return quiz.draft;
  }

  function requeueMiss(item, result) {
    if (isPracticeRun(quiz.kind) && !result.correct && !item.retryOf) quiz.questions.push({ ...item, id: `${item.id}-again`, retryOf: item.id });
  }

  // The result of an answered question or exercise.
  function itemResult(item) {
    const answer = quizAnswerFor(item);
    if (!answer) return null;
    return answer.result || engine.judge(item, answer.choiceIndex);
  }

  function answerExercise(result, snapshot = {}) {
    const item = quiz.questions[quiz.index];
    if (!result || quizAnswerFor(item) || quiz.result) return;
    const responseMs = Math.max(250, Date.now() - quiz.questionStartedAt);
    quiz.answers.push({ questionId: item.id, result, responseMs, ...snapshot });
    recordEvidence(result, responseMs, { firstPass: !item.retryOf });
    requeueMiss(item, result);
    renderQuizQuestion();
    quizUi.focus.focus("#grammarQuizNext");
    keepQuestionInView();
  }

  function makeTile(text, className, onClick) {
    const button = make("button", className);
    button.type = "button";
    renderMarkup(button, text);
    button.lang = "ja";
    if (onClick) button.addEventListener("click", onClick);
    return button;
  }

  const particleLabel = (tile) => (tile === "" ? "No particle" : tile);

  // Choose a tile and it fills the next gap; choose a filled gap to clear
  // it. Check judges once every gap is filled. After checking, a wrong gap
  // shows the answer, with the choice struck through above it.
  function renderParticleExercise(top, bottom, item, answer) {
    const result = answer?.result || null;
    const draft = exerciseDraft();
    const picks = result ? result.blanks.map((blank) => blank.pick) : draft.picks;
    const firstEmpty = item.blanks.findIndex((_, index) => picks[index] === undefined);
    const sentence = make("p", "grammar-lesson-sentence grammar-practice-sentence");
    sentence.id = "grammarQuizSentence";
    sentence.lang = "ja";
    const pieces = item.sentence.split(engine.BLANK);
    pieces.forEach((piece, index) => {
      if (piece) sentence.append(markupNode("span", "", piece));
      if (index === pieces.length - 1) return;
      const pick = picks[index];
      const shown = (tile) => (tile === "" ? "∅" : tile);
      const slot = make("button", "grammar-practice-slot");
      slot.type = "button";
      slot.setAttribute("aria-label", pick === undefined ? `Gap ${index + 1}, empty` : `Gap ${index + 1}: ${pick === "" ? "no particle" : pick}`);
      slot.classList.toggle("is-current", !result && index === firstEmpty);
      if (result) {
        slot.disabled = true;
        const blank = result.blanks[index];
        if (blank.correct) {
          slot.classList.add("is-correct");
          slot.textContent = shown(pick);
        } else {
          slot.classList.add("is-wrong");
          const given = make("span", "grammar-practice-slot-given", shown(pick));
          given.setAttribute("aria-hidden", "true");
          slot.append(given, make("span", "", shown(blank.answers[0])));
          slot.setAttribute("aria-label", `Gap ${index + 1}: you chose ${pick === "" ? "no particle" : pick}; the answer is ${blank.answers[0] === "" ? "no particle" : blank.answers[0]}`);
        }
      } else if (pick !== undefined) {
        slot.textContent = shown(pick);
        slot.classList.add("is-filled");
        slot.title = "Clear this gap";
        slot.addEventListener("click", () => {
          draft.picks[index] = undefined;
          renderQuizQuestion();
          quizUi.focus.focus(".grammar-quiz-stage .grammar-practice-tile");
        });
      } else {
        slot.textContent = "？";
        slot.disabled = true;
      }
      sentence.append(slot);
    });
    top.append(sentence);
    if (item.translation) top.append(markupNode("p", "grammar-lesson-translation", item.translation));

    const tiles = make("div", "grammar-practice-tiles");
    tiles.setAttribute("role", "group");
    tiles.setAttribute("aria-label", "Particles");
    const offered = engine.particleTiles(item);
    const answers = new Set(item.blanks.flatMap((blank) => blank.answers.slice(0, 1)));
    engine.choiceOrder({ id: item.id, choices: offered }, quiz.seed).map((index) => offered[index]).forEach((tile, position) => {
      const button = make("button", "grammar-practice-tile", particleLabel(tile));
      button.type = "button";
      button.lang = tile === "" ? "en" : "ja";
      if (position < 10) {
        const key = String((position + 1) % 10);
        button.dataset.choiceIndex = key;
        button.setAttribute("aria-keyshortcuts", key);
      }
      button.classList.toggle("is-none", tile === "");
      button.classList.toggle("is-selected", !result && picks.includes(tile));
      if (result) {
        button.disabled = true;
        button.classList.toggle("is-answer", answers.has(tile));
        button.classList.toggle("is-picked-wrong", picks.includes(tile) && !answers.has(tile));
      } else {
        button.addEventListener("click", () => {
          const slot = item.blanks.findIndex((_, index) => draft.picks[index] === undefined);
          if (slot < 0) return;
          draft.picks[slot] = tile;
          renderQuizQuestion();
          const done = item.blanks.every((_, index) => draft.picks[index] !== undefined);
          quizUi.focus.focus(done ? "#grammarPracticeCheck" : ".grammar-quiz-stage .grammar-practice-tile");
        });
      }
      tiles.append(button);
    });
    const keys = offered.length >= 10 ? "1 to 9 or 0" : `1 to ${offered.length}`;
    bottom.append(tiles, keyHint(result ? "Press Enter to continue." : `Press ${keys} to pick a particle. Choose a filled gap to clear it.`));
    if (result) return null;
    const check = makeButton("grammarPracticeCheck", "Check", "button grammar-button-primary grammar-quiz-check",
      () => answerExercise(engine.judgeParticle(item, [...exerciseDraft().picks])));
    check.disabled = !item.blanks.every((_, index) => draft.picks[index] !== undefined);
    return check;
  }

  function renderOrderExercise(top, bottom, item, answer) {
    const result = answer?.result || null;
    const draft = exerciseDraft();
    const all = [...item.tiles, ...(item.decoys || [])];
    draft.bank ||= engine.choiceOrder({ id: item.id, choices: all }, quiz.seed);
    const order = result ? answer.order : draft.order;
    if (item.translation) top.append(markupNode("p", "grammar-practice-meaning", item.translation));

    const line = make("div", "grammar-practice-line");
    line.setAttribute("role", "group");
    line.setAttribute("aria-label", "Your sentence");
    line.lang = "ja";
    if (result) line.classList.add(result.correct ? "is-correct" : "is-wrong");
    if (!order.length) line.append(make("span", "grammar-practice-placeholder", "Choose the pieces below in order."));
    order.forEach((index, position) => {
      const tile = makeTile(all[index], "grammar-practice-tile is-placed", result ? null : () => {
        draft.order.splice(position, 1);
        renderQuizQuestion();
        quizUi.focus.focus(".grammar-quiz-stage .grammar-practice-bank .grammar-practice-tile, #grammarPracticeCheck");
      });
      tile.setAttribute("aria-label", `${engine.plainText(all[index])}, place ${position + 1}${result ? "" : ". Remove"}`);
      if (result) tile.disabled = true;
      line.append(tile);
    });
    top.append(line);

    const bank = make("div", "grammar-practice-bank");
    bank.setAttribute("role", "group");
    bank.setAttribute("aria-label", "Pieces");
    draft.bank.filter((index) => !order.includes(index)).forEach((index) => {
      const tile = makeTile(all[index], "grammar-practice-tile", result ? null : () => {
        draft.order.push(index);
        renderQuizQuestion();
        quizUi.focus.focus(".grammar-quiz-stage .grammar-practice-bank .grammar-practice-tile, #grammarPracticeCheck");
      });
      tile.setAttribute("aria-label", `Add ${engine.plainText(all[index])}`);
      if (result) tile.disabled = true;
      bank.append(tile);
    });
    if (bank.childNodes.length) bottom.append(bank);
    bottom.append(keyHint(result ? "Press Enter to continue." : "Choose a piece to add it; choose a placed piece to take it back."));
    if (result) return null;
    const check = makeButton("grammarPracticeCheck", "Check", "button grammar-button-primary grammar-quiz-check", () => {
      const placed = [...exerciseDraft().order];
      answerExercise(engine.judgeOrder(item, placed), { order: placed });
    });
    check.disabled = !draft.order.length;
    return check;
  }

  function renderFixExercise(top, bottom, item, answer) {
    const result = answer?.result || null;
    const draft = exerciseDraft();
    const picked = result ? answer.part : draft.part;
    if (item.translation) top.append(markupNode("p", "grammar-practice-meaning", item.translation));
    const sentence = make("p", "grammar-lesson-sentence grammar-practice-sentence");
    sentence.id = "grammarQuizSentence";
    sentence.lang = "ja";
    item.parts.forEach((part, index) => {
      const button = makeTile(part, "grammar-practice-part", picked === null ? () => {
        draft.part = index;
        renderQuizQuestion();
        quizUi.focus.focus(".grammar-quiz-stage .grammar-lesson-choice");
      } : null);
      button.setAttribute("aria-label", `${engine.plainText(part)}${picked === null ? ". Mark as the mistake" : ""}`);
      if (picked !== null) {
        button.disabled = true;
        button.classList.toggle("is-picked", index === picked);
        button.classList.toggle("is-mistake", index === item.wrong);
      }
      sentence.append(button);
    });
    top.append(sentence);
    if (picked === null) {
      bottom.append(keyHint("Choose the part of the sentence with the mistake."));
      return null;
    }

    const step = make("p", "grammar-practice-step", picked === item.wrong
      ? "Yes, that's the mistake. Now choose the fix:"
      : "Not quite: that part is fine. The mistake is the part marked in red. Choose the fix:");
    step.classList.toggle("is-wrong", picked !== item.wrong);
    const choices = make("div", "grammar-lesson-choices");
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-label", "Fixes");
    engine.choiceOrder(item, quiz.seed).forEach((choiceIndex, position) => {
      const choice = item.choices[choiceIndex];
      const key = String(position + 1);
      const button = make("button", "grammar-lesson-choice");
      button.type = "button";
      button.dataset.choiceIndex = key;
      button.dataset.answerIndex = String(choiceIndex);
      button.setAttribute("aria-keyshortcuts", key);
      button.setAttribute("aria-label", `${key}: ${engine.plainText(choice.text)}`);
      const keyLabel = make("span", "grammar-lesson-choice-key", key);
      keyLabel.setAttribute("aria-hidden", "true");
      const text = markupNode("span", "grammar-lesson-choice-text", choice.text);
      text.lang = "ja";
      button.append(keyLabel, text);
      if (result) {
        button.disabled = true;
        button.classList.toggle("is-correct", choiceIndex === item.answer);
        button.classList.toggle("is-wrong", choiceIndex === answer.choice && choiceIndex !== item.answer);
      } else {
        button.addEventListener("click", () => answerExercise(engine.judgeFix(item, picked, choiceIndex), { part: picked, choice: choiceIndex }));
      }
      choices.append(button);
    });
    bottom.append(step, choices, keyHint(result ? "Press Enter to continue." : `Press 1 to ${item.choices.length} for a fix.`));
    return null;
  }

  function renderExercise() {
    const ui = quizUi;
    const item = quiz.questions[quiz.index];
    const answer = quizAnswerFor(item);
    const result = answer?.result || null;
    updateQuizProgress();
    const label = engine.EXERCISE_LABELS[item.type];
    const { card, top, bottom, panel } = quizCardFrame(item, item.retryOf ? `${label} · Second try` : label, item.prompt || EXERCISE_PROMPTS[item.type]);
    card.classList.add("grammar-practice-card");
    card.dataset.exerciseType = item.type;
    const draw = { particle: renderParticleExercise, order: renderOrderExercise, fix: renderFixExercise }[item.type];
    const check = draw(top, bottom, item, answer);
    panel.classList.toggle("is-answered", Boolean(result));
    card.append(renderFeedback(result));
    if (!result) card.append(renderQuizFoot(check));
    ui.stage.replaceChildren(card);
    fillListenSlots(card);
  }

  function finishPractice(endedAt) {
    const firsts = quiz.questions.filter((item) => !item.retryOf);
    const retries = quiz.questions.filter((item) => item.retryOf);
    const missed = firsts.filter((item) => !itemResult(item)?.correct);
    const correct = firsts.length - missed.length;
    const fixed = retries.filter((item) => itemResult(item)?.correct).length;
    if (quiz.kind === "practice") {
      progress = engine.recordPractice(progress, quiz.lesson.id, { correct, total: firsts.length }, { now: endedAt });
      saveProgress();
    }
    // Also records the study day (recordN5StudySession).
    if (firsts.length) recordSession({ correct, total: firsts.length }, endedAt, { repaired: fixed });
    quiz.result = { practice: true, correct, total: firsts.length, fixed, retries: retries.length, missed };
    updateQuizTimer();
    renderPracticeResults();
    quizUi.focus.show("summary", { focus: "#grammarQuizResultsHeading" });
  }

  function renderPracticeResults() {
    const { correct, total, fixed, retries, missed } = quiz.result;
    const lesson = quiz.lesson;
    const review = quiz.kind === "review";
    const card = make("article", "practice-summary-card grammar-quiz-summary");
    card.setAttribute("aria-labelledby", "grammarQuizResultsHeading");
    const messages = review
      ? ["Look over what went wrong below. Points stay on your review list until you get them right.", "Every answer right first time."]
      : ["Look over what went wrong below, then take the quiz when you're ready.", "Every exercise right first time. You're ready for the quiz."];
    card.append(renderResultHero({
      passed: !missed.length,
      pill: "Complete",
      meta: review ? `Review · ${formatQuizTime(quizElapsedMs())}` : `Lesson ${currentLessons().indexOf(lesson) + 1} practice · ${formatQuizTime(quizElapsedMs())}`,
      heading: review ? "Review complete" : "Practice complete",
      message: missed.length ? messages[0] : messages[1],
      scoreText: `${correct} / ${total}`,
      scoreLabel: "right first time"
    }));
    card.append(renderStats([
      ["Second tries", retries ? `${fixed} / ${retries}` : "None"],
      ["Time", formatQuizTime(quizElapsedMs())],
      [review ? "Questions" : "Exercises", String(total)]
    ]));
    if (missed.length) {
      card.append(renderReviewList(missed.map((item) => ({ question: item, result: itemResult(item) }))));
      card.append(makePointLinks([...new Set(missed.map((item) => item.pointIds[0]))], "Grammar points to review"));
    }
    const actions = make("div", "practice-summary-actions");
    if (review) {
      const back = quiz.from?.lesson ? "Back to lesson" : quiz.from?.unit ? "Back to unit" : "Back to lessons";
      actions.append(makeButton("grammarQuizDone", back, "button button-secondary", () => leaveQuiz()));
      if (reviewQueue().length) actions.append(makeButton("grammarQuizRetake", "Review again", "button grammar-button-highlight", () => leaveQuiz(startReview)));
    } else {
      const lessonId = lesson.id;
      actions.append(
        makeButton("grammarQuizDone", "Back to lesson", "button button-secondary", () => leaveQuiz()),
        makeButton("grammarQuizRetake", "Practice again", "button grammar-button-outline", () => leaveQuiz(() => practise(lessonId))),
        makeButton("grammarQuizNextStep", "Take the quiz", "button grammar-button-highlight", () => leaveQuiz(() => takeQuiz(lessonId)))
      );
    }
    card.append(actions);
    quizUi.summary.replaceChildren(card);
    quizUi.summary.scrollTop = 0;
  }

  // Enter moves on after an answer even when focus is not on Next, and
  // checks an exercise once it is ready to check.
  document.addEventListener("keydown", (event) => {
    if (!quiz || quiz.result || quizUi?.focus.state !== "practice") return;
    if (event.key !== "Enter" || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
    if (document.activeElement?.closest("button, a, input, textarea, select")) return;
    if (!quizAnswerFor(quiz.questions[quiz.index])) {
      const check = quizUi.stage.querySelector("#grammarPracticeCheck:not(:disabled)");
      if (!check) return;
      event.preventDefault();
      check.click();
      return;
    }
    event.preventDefault();
    nextQuizQuestion();
  });

  // Optional practice, just before the quiz: the lesson's particles drawn as
  // tiles on the left, what practice is on the right.
  function renderPracticeSection(lesson, number) {
    const section = makeSection(number, "Practice", "grammarLessonPracticeTitle");
    section.classList.add("grammar-lesson-practise");
    const art = make("div", "grammar-lesson-practice-art");
    art.setAttribute("aria-hidden", "true");
    const sample = lesson.exercises.find((exercise) => exercise.type === "particle");
    const tiles = sample ? [sample.blanks[0].answers[0], engine.particleTiles(sample).find((tile) => tile && !sample.blanks[0].answers.includes(tile))] : [];
    tiles.filter(Boolean).forEach((tile) => art.append(make("span", "grammar-lesson-practice-tile", tile)));
    art.append(make("span", "grammar-lesson-practice-tile is-blank", "?"));
    const body = make("div", "grammar-lesson-practice-body");
    const heading = make("div", "grammar-lesson-practice-head");
    heading.append(section.querySelector(".grammar-lesson-section-title"), make("span", "grammar-pill is-soft", "Optional"));
    const box = make("div", "grammar-lesson-quiz");
    box.id = "grammarLessonPractice";
    const record = engine.recordFor(progress, lesson.id);
    const copy = make("div", "grammar-lesson-practice-copy");
    copy.append(make("p", "grammar-lesson-quiz-detail",
      `Choose particles, put sentences in order and fix mistakes. ${lesson.exercises.length} exercises; anything you miss comes back once at the end.`));
    if (record.practiceAttempts) copy.append(withIcon("p", "grammar-lesson-quiz-record is-passed", "check", "Practiced"));
    box.append(copy, makeButton("grammarLessonPracticeStart", record.practiceAttempts ? "Practice again" : "Practice",
      "button grammar-button-outline grammar-lesson-quiz-start", () => practise(lesson.id)));
    body.append(heading, box);
    section.replaceChildren(art, body);
    return section;
  }

  // The lesson page ends with the quiz that completes it, on a dark banner.
  function renderQuizSection(lesson, number) {
    const section = makeSection(number, "Lesson quiz", "grammarLessonQuizTitle");
    section.classList.add("grammar-lesson-practice");
    const total = lesson.practice.questions.length;
    const record = engine.recordFor(progress, lesson.id);
    const head = make("div", "grammar-lesson-quiz-head");
    const glyph = glyphNode(lesson, "grammar-lesson-quiz-glyph");
    glyph.setAttribute("aria-hidden", "true");
    const status = record.completed ? "Passed" : record.attempts ? "Not passed yet" : "Not taken yet";
    head.append(glyph, section.querySelector(".grammar-lesson-section-title"), make("span", "grammar-lesson-quiz-status", status));
    const box = make("div", "grammar-lesson-quiz");
    box.id = "grammarLessonQuiz";
    const copy = make("div", "grammar-lesson-practice-copy");
    copy.append(
      make("p", "grammar-lesson-quiz-goal", `Pass with ${engine.passMark(total)} out of ${total} to complete the lesson`),
      make("p", "grammar-lesson-quiz-detail", `${total} questions at your own pace. Every answer is explained before the next one.`)
    );
    box.append(copy, makeButton("grammarLessonQuizStart", record.attempts ? "Retake quiz" : "Take the quiz",
      record.completed ? "button grammar-button-quiet grammar-lesson-quiz-start" : "button grammar-button-highlight grammar-lesson-quiz-start",
      () => takeQuiz(lesson.id)));
    section.replaceChildren(head, box);
    return section;
  }

  // Your turn: one gap from the lesson's own exercises, answered right on
  // the page with its explanation. Nothing is scored; Another one moves on.
  function renderYourTurn(lesson) {
    const items = (lesson.exercises || []).filter((exercise) => exercise.type === "particle" && exercise.blanks.length === 1);
    if (!items.length) return null;
    const card = make("section", "grammar-lesson-turn");
    card.setAttribute("aria-labelledby", "grammarLessonTurnTitle");
    let index = 0;
    const draw = (focusTiles = false) => {
      const item = items[index % items.length];
      const title = make("h3", "grammar-lesson-turn-title", "Your turn");
      title.id = "grammarLessonTurnTitle";
      const prompt = make("p", "grammar-lesson-turn-prompt", item.translation ? `Fill the gap so it means "${engine.plainText(item.translation).replace(/^"|"$/g, "")}"` : "Fill the gap.");
      const sentence = make("p", "grammar-lesson-turn-sentence");
      sentence.lang = "ja";
      const [before, after] = item.sentence.split(engine.BLANK);
      const gap = make("span", "grammar-lesson-turn-gap", "？");
      gap.setAttribute("aria-label", "gap");
      sentence.append(markupNode("span", "", before), gap, markupNode("span", "", after));
      const tiles = make("div", "grammar-lesson-turn-tiles");
      tiles.setAttribute("role", "group");
      tiles.setAttribute("aria-label", "Particles");
      const feedback = make("div", "grammar-lesson-turn-feedback");
      feedback.setAttribute("role", "status");
      feedback.setAttribute("aria-live", "polite");
      const next = makeButton("grammarLessonTurnNext", "Another one", "button button-secondary grammar-lesson-turn-next", () => {
        index += 1;
        draw(true);
      });
      next.hidden = true;
      shuffled(engine.particleTiles(item)).forEach((tile) => {
        const button = make("button", "grammar-lesson-turn-tile", tile === "" ? "No particle" : tile);
        button.type = "button";
        button.lang = tile === "" ? "en" : "ja";
        button.addEventListener("click", () => {
          const result = engine.judgeParticle(item, [tile]);
          gap.textContent = tile === "" ? "∅" : tile;
          gap.classList.toggle("is-correct", result.correct);
          gap.classList.toggle("is-wrong", !result.correct);
          tiles.querySelectorAll("button").forEach((other) => { other.disabled = true; });
          button.classList.add(result.correct ? "is-correct" : "is-wrong");
          feedback.className = `grammar-lesson-turn-feedback ${result.correct ? "is-correct" : "is-wrong"}`;
          const line = make("p", "");
          line.append(withIcon("strong", "", result.correct ? "check" : "cross", result.correct ? "Right." : "Not quite."), " ", markupNode("span", "", result.message));
          feedback.replaceChildren(line);
          if (!result.correct) {
            const answer = make("p", "grammar-lesson-turn-answer");
            const text = markupNode("span", "", result.answerText);
            text.lang = "ja";
            answer.append("Answer: ", text);
            feedback.append(answer);
          }
          next.hidden = items.length < 2;
          if (!next.hidden) next.focus();
          else {
            // One item only: the tiles are now disabled, so focus moves to
            // the feedback rather than falling to the page.
            feedback.tabIndex = -1;
            feedback.focus({ preventScroll: true });
          }
        });
        tiles.append(button);
      });
      const head = make("div", "grammar-lesson-turn-head");
      head.append(title, make("span", "grammar-lesson-turn-count", `${(index % items.length) + 1} of ${items.length}`));
      card.replaceChildren(head, prompt, sentence, tiles, feedback, next);
      if (focusTiles) tiles.querySelector("button")?.focus();
    };
    draw();
    return card;
  }

  // The step tracker follows the reading position: a segment and a chip per
  // numbered section, Practice and the quiz. Choosing a chip scrolls there.
  let lessonSteps = [];
  // A step chosen from the bar, kept current until the learner scrolls.
  let pinnedStep = null;
  ["wheel", "touchmove", "pointerdown"].forEach((type) => elements.grammarScroll?.addEventListener(type, () => { pinnedStep = null; }, { passive: true }));
  elements.grammarScroll?.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) pinnedStep = null;
  });
  function renderSteps(lesson, steps, unitRow) {
    pinnedStep = null;
    const record = engine.recordFor(progress, lesson.id);
    const nav = make("nav", "grammar-lesson-steps");
    nav.setAttribute("aria-label", "Lesson steps");
    // Once the page header scrolls away, the bar takes its place, with a
    // button back to the unit at the right of the step chips.
    const back = makeButton("grammarStepsBack", "", "button button-secondary grammar-lesson-end grammar-lesson-steps-back", () => showLibrary(lesson.id));
    back.setAttribute("aria-label", `End lesson and go back to ${unitRow ? `${unitLabel(unitRow)}: ${unitName(unitRow)}` : "the lessons"}`);
    back.append(icon("back"), make("span", "", unitRow ? unitLabel(unitRow) : "Lessons"));
    const head = make("div", "grammar-lesson-steps-head");
    const label = make("span", "grammar-lesson-steps-label");
    label.id = "grammarLessonStepLabel";
    head.append(label, make("span", `grammar-lesson-steps-status${record.completed ? " is-passed" : ""}`,
      record.completed ? "Quiz passed" : record.attempts ? "Quiz not passed yet" : "Quiz not taken yet"));
    const bar = make("div", "grammar-lesson-steps-bar");
    bar.setAttribute("aria-hidden", "true");
    const list = make("ol", "grammar-lesson-steps-list");
    list.setAttribute("aria-label", "Steps");
    steps.forEach((step, index) => {
      bar.append(make("span"));
      const item = make("li");
      const chip = make("button", "grammar-lesson-step");
      chip.type = "button";
      chip.dataset.step = String(index);
      chip.setAttribute("aria-label", `Step ${index + 1}: ${step.title}`);
      chip.append(icon("check"), make("span", "", step.short));
      chip.addEventListener("click", () => {
        // The chosen step stays current, even where the page can't scroll it
        // to the top (Practice, just above the quiz at the end of the page).
        pinnedStep = index;
        step.node.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        step.node.querySelector("h3")?.focus({ preventScroll: true });
      });
      item.append(chip);
      list.append(item);
    });
    const row = make("div", "grammar-lesson-steps-row");
    row.append(list, back);
    nav.append(head, bar, row);
    return nav;
  }

  function updateSteps() {
    if (view.screen !== "lesson" || !lessonSteps.length || !elements.grammarScroll) return;
    const frame = elements.grammarScroll;
    const top = frame.getBoundingClientRect().top + 130;
    let current = 0;
    lessonSteps.forEach((step, index) => {
      if (step.node.getBoundingClientRect().top <= top) current = index;
    });
    if (frame.scrollTop + frame.clientHeight >= frame.scrollHeight - 4) current = lessonSteps.length - 1;
    if (pinnedStep !== null && pinnedStep < lessonSteps.length) current = pinnedStep;
    const nav = mount.querySelector(".grammar-lesson-steps");
    if (!nav) return;
    // The section title keeps its furigana; rebuild only when the step changes.
    const label = nav.querySelector("#grammarLessonStepLabel");
    const key = `${current}/${lessonSteps.length}/${lessonSteps[current].markup}`;
    if (label.dataset.step !== key) {
      label.dataset.step = key;
      label.replaceChildren(document.createTextNode(`Step ${current + 1} of ${lessonSteps.length} · `), markupNode("span", "", lessonSteps[current].markup));
    }
    nav.querySelectorAll(".grammar-lesson-steps-bar span").forEach((segment, index) => {
      segment.className = index < current ? "is-done" : index === current ? "is-current" : "";
    });
    nav.querySelectorAll(".grammar-lesson-step").forEach((chip, index) => {
      chip.classList.toggle("is-done", index < current);
      chip.classList.toggle("is-current", index === current);
      if (index === current) chip.setAttribute("aria-current", "step");
      else chip.removeAttribute("aria-current");
    });
  }

  let stepsFrame = 0;
  elements.grammarScroll?.addEventListener("scroll", () => {
    if (stepsFrame) return;
    stepsFrame = requestAnimationFrame(() => {
      stepsFrame = 0;
      updateSteps();
    });
  }, { passive: true });

  function renderPlayer() {
    const lesson = lessonById(view.lessonId);
    if (!lesson) {
      showLibrary();
      return;
    }
    const position = currentLessons().indexOf(lesson) + 1;
    const unitRow = unitOverview().find((row) => row.lessons.some((lessonRow) => lessonRow.lesson.id === lesson.id));
    const page = make("article", "grammar-lesson-page");
    page.setAttribute("aria-labelledby", "grammarLessonTitle");
    page.dataset.colour = engine.lessonColour(position);

    // Back to the unit, and End lesson, on one row.
    const bar = make("header", "grammar-lesson-bar");
    const crumb = make("button", "grammar-back-link grammar-lesson-crumb");
    crumb.type = "button";
    crumb.setAttribute("aria-label", `Back to ${unitRow ? `${unitLabel(unitRow)}: ${unitName(unitRow)}` : "the lessons"}`);
    crumb.append(icon("back"));
    if (unitRow) crumb.append(make("span", "grammar-pill", unitLabel(unitRow)), make("span", "grammar-lesson-crumb-name", unitName(unitRow)));
    crumb.addEventListener("click", () => showLibrary(lesson.id));
    // The learner's page about this lesson in Notes, left of End lesson.
    const actions = make("div", "grammar-lesson-actions");
    const notes = notesSectionButton({ type: "grammar-lesson", id: lesson.id, label: `Lesson ${position}` }, { tooltip: "Open this lesson's page in Notes" });
    notes.id = "grammarLessonNotes";
    actions.append(notes, makeButton("grammarLessonEnd", "End lesson", "button button-secondary grammar-lesson-end", () => showLibrary(lesson.id)));
    bar.append(crumb, actions);

    // The hero: the lesson's glyph and colour, its title, intro and overview.
    const hero = make("section", "grammar-lesson-hero");
    hero.setAttribute("aria-labelledby", "grammarLessonTitle");
    const art = make("div", "grammar-lesson-hero-art");
    const meta = make("div", "grammar-lesson-tile-meta");
    meta.append(make("span", "grammar-lesson-tile-number", String(position)), make("span", "grammar-lesson-tile-minutes", `${lesson.minutes} min`));
    art.append(meta, glyphNode(lesson, "grammar-glyph"));
    if (lesson.romaji) art.append(make("span", "grammar-lesson-hero-romaji", lesson.romaji));
    const copy = make("div", "grammar-lesson-hero-copy");
    const title = markupNode("h2", "grammar-lesson-hero-title", lesson.cardTitle || lesson.title);
    title.id = "grammarLessonTitle";
    title.tabIndex = -1;
    copy.append(make("span", "grammar-lesson-hero-eyebrow", `Lesson ${position} · ${lesson.level}`), title);
    if (lesson.intro) copy.append(markupNode("p", "grammar-lesson-intro", lesson.intro));
    const rest = [];
    (lesson.lead || []).forEach((block, blockIndex) => {
      if (block.type !== "cards") {
        rest.push(renderBlock(block, "grammarLessonTitle", `grammarLessonLead${blockIndex + 1}`));
        return;
      }
      const chips = make("ul", "grammar-lesson-lead");
      chips.setAttribute("aria-label", engine.plainText(block.title || "Overview"));
      block.items.forEach((item) => {
        const chip = make("li", "grammar-lesson-card-item");
        if (item.eyebrow) chip.append(markupNode("span", "grammar-lesson-card-eyebrow", item.eyebrow));
        const main = markupNode("strong", "grammar-lesson-card-main", item.main);
        main.lang = "ja";
        chip.append(main);
        if (item.sub) chip.append(markupNode("span", "grammar-lesson-card-sub", item.sub));
        chips.append(chip);
      });
      copy.append(chips);
    });
    hero.append(art, copy);
    page.append(bar, hero);
    if (rest.length) {
      const lead = make("div", "grammar-lesson-overview");
      lead.append(...rest);
      page.append(lead);
    }

    const steps = [];
    const addSection = (section, node) => {
      steps.push({ node, title: engine.plainText(section.title), markup: section.title, short: String(steps.length + 1) });
      page.append(node);
    };
    lesson.sections.forEach((section, index) => {
      const node = makeSection(index + 1, section.title, `grammarLessonSection${index + 1}`);
      section.blocks.forEach((block, blockIndex) => {
        node.append(renderBlock(block, `grammarLessonSection${index + 1}`, `grammarLessonSection${index + 1}Block${blockIndex + 1}`));
      });
      addSection(section, node);
    });
    (lesson.closing || []).forEach((section, index) => {
      const number = lesson.sections.length + 1 + index;
      const node = makeSection(number, section.title, `grammarLessonClosing${index + 1}`);
      section.blocks.forEach((block, blockIndex) => {
        node.append(renderBlock(block, `grammarLessonClosing${index + 1}`, `grammarLessonClosing${index + 1}Block${blockIndex + 1}`));
      });
      addSection(section, node);
    });

    if (lesson.takeaway) {
      const takeaway = make("aside", "grammar-lesson-tip");
      takeaway.setAttribute("aria-label", lesson.takeaway.title);
      takeaway.append(make("strong", "", lesson.takeaway.title), markupNode("p", "", lesson.takeaway.text));
      page.append(takeaway);
    }
    const turn = renderYourTurn(lesson);
    if (turn) page.append(turn);
    let number = lesson.sections.length + (lesson.closing || []).length + 1;
    if (lesson.exercises?.length) {
      const practice = renderPracticeSection(lesson, number++);
      steps.push({ node: practice, title: "Practice", markup: "Practice", short: "Practice" });
      page.append(practice);
    }
    const quizSection = renderQuizSection(lesson, number);
    steps.push({ node: quizSection, title: "Lesson quiz", markup: "Lesson quiz", short: "Quiz" });
    page.append(quizSection, makePointLinks(lesson.pointIds, "In the dictionary"));
    const learnMore = makeLearnMore(lesson);
    if (learnMore) page.append(learnMore);
    page.insertBefore(renderSteps(lesson, steps, unitRow), hero);
    lessonSteps = steps;
    mount.replaceChildren(page);
    fillListenSlots(page);
    requestAnimationFrame(updateSteps);
  }

  // On a unit page, All units always sits in the page header beside the
  // tabs. On a lesson page, the page header gives way to the step bar once
  // the lesson's own End lesson scrolls out of view.
  const pageHeader = elements.grammarView.querySelector(".grammar-page-header");
  const headerBack = makeButton("grammarUnitBack", "", "button button-secondary grammar-lesson-end-compact grammar-header-back",
    () => showHome({ unitKey: view.unitId || "", selector: view.screen === "exams" ? "[data-exams-open]" : "" }));
  headerBack.append(icon("back"), make("span", "", "All units"));
  headerBack.hidden = true;
  pageHeader?.querySelector(".topbar-actions")?.prepend(headerBack);
  let lessonEndObserver = null;

  function setHeaderEnd(show) {
    const onUnit = (view.screen === "unit" || view.screen === "exams") && !mount.hidden;
    const visible = Boolean(show) && view.screen === "lesson" && !mount.hidden;
    headerBack.hidden = !onUnit;
    pageHeader?.classList.toggle("is-lesson-scrolled", onUnit);
    elements.grammarView.classList.toggle("is-lesson-pinned", visible);
  }

  function watchLessonEnd() {
    lessonEndObserver?.disconnect();
    lessonEndObserver = null;
    setHeaderEnd(false);
    const target = mount.querySelector("#grammarLessonEnd");
    if (!target || typeof IntersectionObserver !== "function") return;
    lessonEndObserver = new IntersectionObserver(([entry]) => setHeaderEnd(!entry.isIntersecting), { root: elements.grammarScroll });
    lessonEndObserver.observe(target);
  }

  function render() {
    if (view.screen === "lesson") renderPlayer();
    else if (view.screen === "unit") renderUnit();
    else if (view.screen === "exams") renderExams();
    else renderHome();
    watchLessonEnd();
    if (typeof updateGrammarScrollbar === "function") requestAnimationFrame(updateGrammarScrollbar);
  }

  // What a Grammar task on Today leads to: the next lesson that is open, or a
  // unit test that is waiting, following the same order as the lessons home.
  // Locked lessons are never offered.
  function nextForTask() {
    const next = engine.suggestNext(unitOverview());
    if (next.type === "lesson") {
      return { type: "lesson", lessonId: next.lesson.lesson.id, position: next.lesson.position, title: engine.plainText(next.lesson.lesson.title) };
    }
    if (next.type === "test") return { type: "test", unitKey: next.unit.key, unitNumber: next.unit.number };
    return { type: "done" };
  }

  // Opens the next step: the lesson page, or the unit page with focus on its
  // test, or the lessons home once everything is done.
  function openNextStep() {
    const next = nextForTask();
    if (next.type === "lesson" && openLesson(next.lessonId)) return next;
    if (next.type === "test" && showUnit(next.unitKey, { selector: `[data-unit-test="${next.unitKey}"]` })) return next;
    showHome();
    return next;
  }

  root.GrammarLessonsController = Object.freeze({
    render,
    // What the Lessons page shows, and what it was drawn from. The Grammar
    // page keeps the page as it was (place, answered checks) when the learner
    // comes back from another tab and this hasn't changed.
    placeKey: () => JSON.stringify([view.screen, view.lessonId || "", view.unitId || "",
      localStorage.getItem(GRAMMAR_LESSONS_KEY) || "",
      root.KanjiProgress?.hidesFurigana() ? root.KanjiProgress.masteredCharacters().size : -1]),
    // Listen buttons for other Grammar pages (the Dictionary).
    listenSlot,
    fillListenSlots,
    nextStep: nextForTask,
    openNextStep,
    openLesson,
    showLibrary,
    showHome,
    showUnit,
    startReview,
    takeQuiz,
    takeUnitTest,
    practise,
    startExam: (paperId) => Boolean(exams()?.start(paperId)),
    showExams,
    renderMarkup,
    // Dictionary entries list the lessons and lesson examples for a point.
    lessonsForPoint(pointId) {
      const states = lessonRows();
      return engine.lessonsForPoint(currentLessons(), pointId).map((lesson) => {
        const row = states.find((state) => state.lesson.id === lesson.id);
        return { id: lesson.id, title: lesson.title, position: row.position, unlocked: row.unlocked, completed: row.completed };
      });
    },
    // The lessons that write a kanji with furigana, for the Kanji section.
    // Short example sentences that write this kanji or word, from lessons in order,
    // each with the unit it comes from. Kanji lessons show them as context.
    sentencesForKanji(character, limit = 3) {
      const units = root.GrammarLessonsData?.UNITS || [];
      const found = [];
      const seen = new Set();
      const visit = (value, lesson) => {
        if (found.length >= limit || !value || typeof value !== "object") return;
        if (typeof value.ja === "string" && typeof value.en === "string") {
          // The sentence as its Japanese characters alone, so copies that
          // differ only in highlighting count once.
          const plain = value.ja.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1").replace(/[^\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/gu, "");
          // A word (more than one character) can run across furigana, as in
          // [食|た]べる, so it is found in the sentence as written.
          const written = value.ja.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1");
          const writesIt = [...value.ja.matchAll(/\[([^\]|]+)\|/g)].some((match) => match[1].includes(character))
            || ([...character].length > 1 && /\p{Script=Han}/u.test(character) && written.includes(character));
          if (writesIt && plain.length <= 32 && !seen.has(plain)) {
            seen.add(plain);
            found.push({ ja: value.ja, en: value.en, unitNumber: units.findIndex((unit) => unit.id === lesson.unit) + 1, lessonTitle: lesson.title });
          }
          return;
        }
        Object.values(value).forEach((child) => visit(child, lesson));
      };
      currentLessons().forEach((lesson) => visit(lesson, lesson));
      return found;
    },
    // Where Grammar first writes a kanji, and the points its lessons teach.
    kanjiLinks(character) {
      const row = kanjiLinks().forKanji(character);
      if (!row) return null;
      const unit = kanjiLinks().units[row.firstUnit - 1];
      return { firstUnit: { number: unit.number, title: unit.title }, lessonCount: row.lessonIds.length, pointIds: [...row.pointIds] };
    },
    // The kanji Grammar first writes in the lessons that teach a point.
    kanjiForPoint: (pointId) => kanjiLinks().kanjiForPoint(pointId),
    openKanjiEntry,
    lessonsForKanji(character) {
      const units = root.GrammarLessonsData?.UNITS || [];
      const isWord = [...character].length > 1 && /\p{Script=Han}/u.test(character);
      return lessonRows().filter((row) => {
        const text = JSON.stringify(row.lesson);
        return [...text.matchAll(/\[([^\]|]+)\|/g)].some((match) => match[1].includes(character))
          || (isWord && text.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1").includes(character));
      })
        .map((row) => ({
          id: row.lesson.id,
          title: row.lesson.title,
          position: row.position,
          unitNumber: units.findIndex((unit) => unit.id === row.lesson.unit) + 1,
          unlocked: row.unlocked,
          completed: row.completed
        }));
    },
    // The first lesson that teaches a point: its number, colour and glyph.
    pointLesson(pointId) {
      const lesson = engine.lessonsForPoint(currentLessons(), pointId)[0];
      if (!lesson) return null;
      const position = currentLessons().indexOf(lesson) + 1;
      return { id: lesson.id, position, colour: engine.lessonColour(position), glyph: lessonGlyph(lesson) };
    },
    // The points taught by completed lessons: what the dictionary shows.
    learnedPointIds() {
      return [...new Set(lessonRows().filter((row) => row.completed).flatMap((row) => row.lesson.pointIds))];
    },
    completedLessons() {
      return lessonRows().filter((row) => row.completed).map((row) => ({
        id: row.lesson.id, position: row.position, colour: engine.lessonColour(row.position), glyph: lessonGlyph(row.lesson), pointId: row.lesson.pointIds[0]
      }));
    },
    examplesForPoint(pointId) {
      return engine.examplesForPoint(currentLessons(), pointId)
        .map(({ example }) => ({ ja: example.ja, en: example.en, say: example.say, plain: engine.plainText(example.ja) }));
    }
  });
})(window);
