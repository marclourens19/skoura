// Exam Practice: timed grammar papers in the style of the JLPT N5, at the
// bottom of the Grammar home once every unit test is passed. A paper runs in
// focus mode like a unit test, but as an exam: a countdown, no feedback until
// it is handed in, and the learner can move between questions, change answers
// and flag questions to come back to. The three fixed papers can be passed;
// the random paper is practice and never passes. Missed questions feed the
// points to review on the Grammar home. Created by the lessons controller,
// which hands over its drawing helpers. Loaded on demand with the lessons.
(function exposeGrammarExams(root) {
  "use strict";

  const engine = root.GrammarExamEngine;
  if (!engine || !root.GrammarExamData) throw new Error("Grammar exam dependencies did not load.");

  const READINESS = Object.freeze({ comfortable: "Comfortable", borderline: "Borderline", "not-yet": "Not yet" });
  const KIND_NAMES = Object.freeze({ gap: "Grammar form", star: "Sentence order", passage: "Text grammar" });
  const LOW_TIME_SECONDS = 120;
  // Each part of a paper keeps one colour wherever it shows: the navigator,
  // the question, the chosen answer and the results. Blue is kept for the
  // one main action on each screen.
  const KIND_COLOURS = Object.freeze({ gap: "terracotta", star: "amber", passage: "teal" });
  // Papers take turns through the lesson colours, leaving out indigo (blue).
  const PAPER_COLOURS = Object.freeze(["green", "plum", "terracotta", "teal", "amber"]);
  // Papers sit in groups on the Exam Practice page, in this order.
  const GROUPS = Object.freeze([
    Object.freeze({ id: "unit", title: "By unit", note: "Each paper tests a few units' grammar." }),
    Object.freeze({ id: "mock", title: "Mock exams", note: "Whole-course papers, like the real test." })
  ]);
  const groupOf = (paper) => (paper.group === "unit" ? "unit" : "mock");

  function create(kit) {
    const { make, icon, withIcon, markupNode, renderMarkup, makeButton, makePointLinks, plural, listenSlot, fillListenSlots, recordPoint, unitsPassed, leave } = kit;
    // Audio only in the review after a paper: the real JLPT grammar section
    // has none, so nothing is said while a paper runs.
    const speech = root.GrammarSpeech;
    const examListen = (item) => {
      const line = speech?.examLine(item.kind, item.question, item.passage) || "";
      const say = item.kind === "passage" ? item.passage?.say : item.question.say;
      return listenSlot?.(line, say) || null;
    };
    let loaded = null;
    let progress = engine.normaliseProgress(loadJson(GRAMMAR_EXAMS_KEY, null));
    // The paper running now: { paper, items, index, answers, flags, started,
    // endsAt, endedAt, confirming, result }.
    let exam = null;
    let ui = null;
    let ticker = 0;

    function exams() {
      loaded ||= engine.loadExams(root.GrammarExamData, {
        knownPoint: (id) => Boolean(root.N5GrammarData?.pointById(id)),
        warn: (message) => console.warn(message)
      });
      return loaded;
    }

    const save = () => saveJson(GRAMMAR_EXAMS_KEY, progress);
    const ja = (node) => {
      node.lang = "ja";
      return node;
    };
    // Japanese on the paper: always kanji with furigana, like the real test.
    const paperText = (markup) => markup;
    const japanese = (tag, className, markup) => ja(markupNode(tag, className, paperText(markup)));

    // ---- Home section ---------------------------------------------------------

    function paperLine(paper) {
      const items = engine.paperItems(paper).length;
      return `${plural(items, "question")} · ${Math.round(engine.paperSeconds(paper) / 60)} min`;
    }

    // A paper's card, built like a unit card: a coloured tile with its
    // number, the title, its
    // facts, the best score so far, and a button to take it.
    function makeExamCard(paper) {
      const random = paper.id === engine.RANDOM_ID;
      const record = engine.recordFor(progress, paper.id);
      // Each group numbers its own papers; colours run on through the page.
      const position = random ? 0 : exams().papers.filter((other) => groupOf(other) === groupOf(paper)).indexOf(paper);
      const colour = PAPER_COLOURS[Math.max(0, orderedPapers().indexOf(paper)) % PAPER_COLOURS.length];
      const total = engine.paperItems(paper).length;
      const mark = engine.passMark(total);
      const item = make("li", "grammar-exam-item");
      const card = make("article", `grammar-exam-card${record.passed ? " is-passed" : ""}${random ? " is-random" : ""}`);
      card.dataset.examId = paper.id;
      if (!random) card.dataset.colour = colour;
      const titleId = `grammarExamTitle-${paper.id}`;
      card.setAttribute("aria-labelledby", titleId);

      const top = make("div", "grammar-exam-card-top");
      const tile = ja(make("span", "grammar-exam-card-tile", random ? "？" : String(position + 1)));
      tile.setAttribute("aria-hidden", "true");
      const heading = make("div", "grammar-exam-card-heading");
      // The paper's own title, and for a unit paper the units it covers:
      // "Exam 1: Units 1 and 2".
      const title = make("h3", "grammar-exam-card-title", random ? "Random paper" : paper.covers ? `${paper.title}: ${paper.covers}` : paper.title);
      title.id = titleId;
      heading.append(title);
      if (record.passed) heading.append(withIcon("span", "grammar-unit-badge is-done", "check", "Passed"));
      top.append(tile, heading);

      const facts = make("p", "grammar-exam-card-line", random
        ? `${paperLine(paper)} · a new mix every time, for practice`
        : `${paperLine(paper)} · pass with ${mark}`);

      // The best score so far.
      const meter = make("span", `grammar-progress grammar-exam-card-meter${record.passed ? " is-done" : ""}`);
      meter.setAttribute("aria-hidden", "true");
      const fill = make("span");
      fill.style.width = `${record.bestTotal ? Math.round(record.bestCorrect / record.bestTotal * 100) : 0}%`;
      meter.append(fill);

      const foot = make("div", "grammar-exam-card-foot");
      const status = make("span", "grammar-exam-card-status", record.attempts
        ? `Best ${record.bestCorrect} / ${record.bestTotal} · ${plural(record.attempts, "attempt")}`
        : "Not taken yet");
      // The same pill button as a unit's Redo, which turns blue on hover.
      const open = makeButton(`grammarExamStart-${paper.id}`, "", "grammar-redo-button", () => start(paper.id));
      open.append(icon(record.attempts ? "redo" : "forward"), make("span", "", random ? "New paper" : record.attempts ? "Retake" : "Take test"));
      open.dataset.examStart = paper.id;
      open.setAttribute("aria-describedby", titleId);
      foot.append(status, open);
      card.append(top, facts, meter, foot);
      item.append(card);
      return item;
    }

    // The papers in page order: each group's papers together.
    function orderedPapers() {
      return GROUPS.flatMap((group) => exams().papers.filter((paper) => groupOf(paper) === group.id));
    }

    const isOpen = () => {
      const { passed, total } = unitsPassed();
      return exams().papers.length > 0 && passed === total;
    };
    const papersPassed = () => exams().papers.filter((paper) => engine.recordFor(progress, paper.id).passed).length;
    const DESCRIPTION = "Timed grammar papers in the style of the JLPT N5, and a random mix for extra practice.";

    // Exam Practice on the Grammar home: a card like a unit's, after the
    // units. It stays locked until every unit test is passed, then opens the
    // Exam Practice page.
    function makeHomeCard() {
      const { papers } = exams();
      if (!papers.length) return null;
      const open = isOpen();
      const done = papersPassed();
      const state = !open ? "locked" : done === papers.length ? "complete" : "progress";
      const item = make("li", "grammar-unit-item");
      const card = make("article", `grammar-unit-card grammar-exams-card is-${state}`);
      card.dataset.unitId = "exam-practice";
      card.setAttribute("aria-labelledby", "grammarExamsCardTitle");
      const top = make("div", "grammar-unit-card-top");
      const head = make("div", "grammar-unit-card-head");
      head.append(make("span", "grammar-pill", "Exams"));
      if (state === "complete") head.append(withIcon("span", "grammar-unit-badge is-done", "check", "All passed"));
      const glyphs = make("div", "grammar-unit-glyphs");
      glyphs.setAttribute("aria-hidden", "true");
      if (!open) {
        [0, 1, 2].forEach((index) => {
          const empty = make("span", "grammar-unit-glyph is-empty");
          if (index === 1) empty.append(icon("lock"));
          glyphs.append(empty);
        });
      } else {
        // しけん (exam) spelled across three tiles, in the colours of the
        // three kinds of question: gap, star and passage.
        [["し", KIND_COLOURS.gap], ["け", KIND_COLOURS.star], ["ん", KIND_COLOURS.passage]].forEach(([kana, colour]) => {
          const glyph = make("span", "grammar-unit-glyph grammar-exams-glyph", kana);
          glyph.lang = "ja";
          glyph.dataset.colour = colour;
          glyphs.append(glyph);
        });
      }
      top.append(head, glyphs);
      const body = make("div", "grammar-unit-card-body");
      const title = make("h3", "grammar-unit-card-title");
      title.id = "grammarExamsCardTitle";
      const foot = make("div", "grammar-unit-card-foot");
      if (!open) {
        title.textContent = "Exam Practice";
        card.setAttribute("aria-disabled", "true");
        const { passed, total } = unitsPassed();
        body.append(title);
        foot.append(withIcon("span", "grammar-lock-line", "lock", `Pass all ${total} unit tests to unlock · ${passed} of ${total} passed`));
      } else {
        const button = make("button", "grammar-unit-open", "Exam Practice");
        button.type = "button";
        button.dataset.examsOpen = "true";
        button.addEventListener("click", () => kit.openPage());
        title.append(button);
        const bar = make("span", `grammar-progress${done === papers.length ? " is-done" : ""}`);
        bar.setAttribute("aria-hidden", "true");
        const fill = make("span");
        fill.style.width = `${Math.round(done / papers.length * 100)}%`;
        bar.append(fill);
        body.append(title, make("p", "grammar-unit-card-description", DESCRIPTION), bar);
        foot.append(make("span", "grammar-unit-count", `${done} of ${plural(papers.length, "paper")} passed`));
        const tried = papers.some((paper) => engine.recordFor(progress, paper.id).attempts);
        const cta = make("span", "grammar-unit-cta is-continue", done === papers.length ? "Practice more" : done || tried ? "Continue" : "Start");
        cta.append(icon("arrow"));
        foot.append(cta);
      }
      body.append(foot);
      card.append(top, body);
      item.append(card);
      return item;
    }

    // The Exam Practice page: a header like a unit page's, then a card for
    // each paper and one for the random paper.
    function renderPage() {
      const { papers } = exams();
      const done = papersPassed();
      const page = make("section", "grammar-unit-page grammar-exams-page");
      page.setAttribute("aria-labelledby", "grammarExamsTitle");
      const header = make("header", "grammar-unit-header");
      const copy = make("div", "grammar-unit-header-copy");
      const title = make("h2", "grammar-unit-header-title", "Exam Practice");
      title.id = "grammarExamsTitle";
      title.tabIndex = -1;
      copy.append(make("span", "grammar-pill", "Exams"), title, make("p", "grammar-unit-header-description", DESCRIPTION));
      const meter = make("div", `grammar-unit-meter${done === papers.length ? " is-done" : ""}`);
      const bar = make("span", `grammar-progress${done === papers.length ? " is-done" : ""}`);
      bar.setAttribute("aria-hidden", "true");
      const fill = make("span");
      fill.style.width = `${Math.round(done / papers.length * 100)}%`;
      bar.append(fill);
      meter.append(make("span", "grammar-unit-meter-label", `${done} of ${plural(papers.length, "paper")} passed`), bar);
      header.append(copy, meter);
      page.append(header);
      // A section per group of papers; the random paper ends the mock exams.
      GROUPS.forEach((group) => {
        const members = papers.filter((paper) => groupOf(paper) === group.id);
        if (group.id !== "mock" && !members.length) return;
        const section = make("section", "grammar-exam-group");
        const headingId = `grammarExamGroup-${group.id}`;
        section.setAttribute("aria-labelledby", headingId);
        const head = make("div", "grammar-exam-group-head");
        const heading = make("h3", "grammar-exam-group-title", group.title);
        heading.id = headingId;
        head.append(heading, make("p", "grammar-exam-group-note", group.note));
        const grid = make("ul", "grammar-exam-grid");
        grid.setAttribute("aria-labelledby", headingId);
        grid.append(...members.map(makeExamCard));
        if (group.id === "mock") grid.append(makeExamCard({ ...engine.drawRandomPaper(exams()), id: engine.RANDOM_ID, title: "Random paper" }));
        section.append(head, grid);
        page.append(section);
      });
      return page;
    }

    // ---- The exam page --------------------------------------------------------

    function elementsFor() {
      if (ui) return ui;
      const examRoot = make("div", "focus-practice grammar-quiz grammar-exam");
      examRoot.id = "grammarExam";
      examRoot.hidden = true;
      const setup = make("div");
      setup.dataset.practiceState = "setup";
      const page = make("div", "practice-focus grammar-quiz-page grammar-exam-page");
      page.dataset.practiceState = "practice";
      page.hidden = true;
      const header = make("header", "grammar-quiz-header");
      const bar = make("div", "practice-focus-bar grammar-quiz-bar");
      const end = makeButton("grammarExamEnd", "", "button button-secondary grammar-quiz-end", askEnd);
      end.append(icon("cross"), make("span", "", "End exam"));
      const title = make("div", "grammar-quiz-title");
      const titleName = make("strong", "grammar-quiz-title-name");
      const titlePill = make("span", "grammar-quiz-title-pill");
      title.append(titleName, titlePill);
      const meta = make("div", "practice-focus-meta");
      const timer = make("span", "practice-timer grammar-exam-timer");
      const time = make("span", "", "00:00");
      time.id = "grammarExamTimer";
      timer.append(make("span", "sr-only", "Time left "), time);
      const count = make("span", "grammar-quiz-count");
      count.id = "grammarExamCount";
      // Says once, politely, when the clock enters its last two minutes.
      const alert = make("span", "sr-only");
      alert.id = "grammarExamTimeAlert";
      alert.setAttribute("aria-live", "polite");
      meta.append(timer, count, alert);
      bar.append(end, title, meta);
      header.append(bar);
      const stage = make("div", "grammar-quiz-stage grammar-exam-stage");
      stage.id = "grammarExamStage";
      page.append(header, stage);
      const summary = make("div", "practice-summary grammar-quiz-results");
      summary.id = "grammarExamResults";
      summary.dataset.practiceState = "summary";
      summary.hidden = true;
      examRoot.append(setup, page, summary);
      elements.grammarView.append(examRoot);
      const focus = FocusPractice.create({
        name: "grammar-exam",
        view: "grammar",
        root: examRoot,
        onLeaveRound: () => {
          stopTicker();
          exam = null;
        },
        onStateChange: (state) => {
          examRoot.hidden = state === "setup";
          elements.grammarView.classList.toggle("is-quiz", state !== "setup");
          // Notes is closed from the cover to the results; a random paper is
          // practice and leaves it open (notes-lock.js).
          void root.NotesLock?.set("grammar-exam", state === "practice" && Boolean(exam) && exam.paper.id !== engine.RANDOM_ID);
        },
        onSummaryEscape: () => close({ back: true })
      });
      ui = { stage, summary, titleName, titlePill, timer, time, count, alert, focus };
      return ui;
    }

    function paperById(paperId) {
      if (paperId === engine.RANDOM_ID) return engine.drawRandomPaper(exams());
      return exams().papers.find((paper) => paper.id === paperId) || null;
    }

    // Opens a paper on its cover page. The clock starts with Start.
    function start(paperId) {
      if (!isOpen()) return false;
      const paper = paperById(paperId);
      if (!paper) return false;
      kit.beforeStart();
      const view = elementsFor();
      exam = { paper, items: engine.paperItems(paper), index: 0, answers: {}, flags: new Set(), started: 0, endsAt: 0, endedAt: 0, confirming: false, result: null };
      view.titleName.textContent = paper.title;
      view.titlePill.textContent = paper.id === engine.RANDOM_ID ? "Practice" : `Pass: ${engine.passMark(exam.items.length)} / ${exam.items.length}`;
      view.focus.show("practice", { focus: false });
      renderCover();
      view.focus.focus("#grammarExamBegin");
      return true;
    }

    // Leaves the paper without saving it.
    function close({ back = false } = {}) {
      stopTicker();
      const paperId = exam?.paper.id;
      exam = null;
      if (ui && ui.focus.state !== "setup") ui.focus.show("setup", { focus: false });
      if (back) leave(paperId ? `[data-exam-start="${paperId}"]` : "#grammarExamsTitle");
    }

    function secondsLeft() {
      if (!exam.started) return engine.paperSeconds(exam.paper);
      return Math.max(0, Math.ceil((exam.endsAt - (exam.endedAt || Date.now())) / 1000));
    }

    const clock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

    function tick() {
      if (!exam || !ui) return;
      const left = secondsLeft();
      ui.time.textContent = clock(left);
      const low = exam.started > 0 && left <= LOW_TIME_SECONDS;
      ui.timer.classList.toggle("is-low", low);
      if (low && left > 0 && !exam.lowAnnounced) {
        exam.lowAnnounced = true;
        ui.alert.textContent = "Two minutes left.";
      }
      if (exam.started && !exam.result && left <= 0) handIn({ timeUp: true });
    }

    function stopTicker() {
      window.clearInterval(ticker);
      ticker = 0;
    }

    function answeredCount() {
      return exam.items.filter((item) => Number.isInteger(exam.answers[item.number])).length;
    }

    function updateCount() {
      ui.count.replaceChildren(`${answeredCount()} / ${exam.items.length} answered`);
    }

    function renderCover() {
      const { paper, items } = exam;
      const card = make("article", "grammar-exam-cover");
      card.setAttribute("aria-labelledby", "grammarExamCoverTitle");
      const heading = make("h2", "grammar-exam-cover-title", paper.covers ? `${paper.title}: ${paper.covers}` : paper.title);
      heading.id = "grammarExamCoverTitle";
      heading.tabIndex = -1;
      const facts = make("ul", "grammar-exam-cover-facts");
      const minutes = Math.round(engine.paperSeconds(paper) / 60);
      [
        `${plural(items.length, "question")} in three parts, like the grammar section of the JLPT N5.`,
        `${minutes} minutes. When time runs out, the paper is handed in as it is.`,
        "No answers until you hand it in. Move between questions, change answers and flag any to come back to.",
        paper.id === engine.RANDOM_ID
          ? "A random paper is practice: it keeps your score but never counts as passed."
          : `Pass with ${engine.passMark(items.length)} of ${items.length}. That's Skoura's practice mark, not an official JLPT score.`,
        paper.id === engine.RANDOM_ID ? "" : "Skoura Notes is closed until the test ends."
      ].filter(Boolean).forEach((text) => facts.append(make("li", "", text)));
      const go = makeButton("grammarExamBegin", "Start the exam", "button grammar-button-primary", begin);
      card.append(heading, facts, go);
      ui.time.textContent = clock(engine.paperSeconds(paper));
      ui.timer.classList.remove("is-low");
      ui.alert.textContent = "";
      updateCount();
      ui.stage.replaceChildren(card);
      ui.stage.scrollTop = 0;
    }

    function begin() {
      if (!exam || exam.started) return;
      exam.started = Date.now();
      exam.endsAt = exam.started + engine.paperSeconds(exam.paper) * 1000;
      stopTicker();
      ticker = window.setInterval(tick, 250);
      tick();
      showQuestion(0);
    }

    // Replaces each marker in the text nodes under a node with an element.
    function decorate(node, pattern, build) {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const texts = [];
      while (walker.nextNode()) texts.push(walker.currentNode);
      texts.forEach((text) => {
        const parts = text.textContent.split(pattern);
        if (parts.length === 1) return;
        const pieces = [];
        parts.forEach((part, index) => {
          if (index % 2) pieces.push(build(part));
          else if (part) pieces.push(document.createTextNode(part));
        });
        text.replaceWith(...pieces);
      });
      return node;
    }

    function gapBox(label, className = "") {
      // An empty blank holds a no-break space, so every blank, empty or
      // marked, sits on the same baseline.
      const box = make("span", `grammar-exam-blank${className ? ` ${className}` : ""}`, label || " ");
      box.setAttribute("aria-label", label ? `gap ${label}` : "gap");
      return box;
    }

    function questionSentence(item) {
      const sentence = japanese("p", "grammar-exam-sentence", item.question.sentence);
      sentence.id = "grammarExamSentence";
      if (item.kind === "gap") decorate(sentence, /(（　）)/, () => gapBox(""));
      if (item.kind === "star") decorate(sentence, /(＿＿|★)/, (mark) => gapBox(mark === engine.STAR ? engine.STAR : "", mark === engine.STAR ? "is-star" : "is-slot"));
      return sentence;
    }

    // The passage, with its gaps numbered as on the paper and the one being
    // answered marked.
    function passageNode(item) {
      const box = make("div", "grammar-exam-passage");
      box.append(japanese("p", "grammar-exam-passage-intro", item.passage.intro));
      const text = japanese("div", "grammar-exam-passage-text", item.passage.text);
      const first = exam.items.find((entry) => entry.kind === "passage").number;
      decorate(text, /〈([1-4])〉/, (gap) => gapBox(String(first + Number(gap) - 1), Number(gap) === item.gap ? "is-current" : ""));
      box.append(text);
      return box;
    }

    function sectionHead(kind) {
      const info = engine.SECTIONS[kind];
      const head = make("div", "grammar-exam-section");
      const instruction = japanese("p", "grammar-exam-instruction", info.instruction);
      // The passage instruction names its gaps by number, boxed like the
      // gaps in the text: 〈14〉 から 〈17〉.
      decorate(instruction, /〈(\d+)〉/, (number) => gapBox(number));
      head.append(make("strong", "grammar-exam-section-title", info.title), instruction);
      return head;
    }

    function showQuestion(index) {
      if (!exam || exam.result) return;
      exam.index = Math.max(0, Math.min(exam.items.length - 1, index));
      exam.confirming = false;
      renderQuestion();
      ui.stage.scrollTop = 0;
      ui.focus.focus("#grammarExamQuestion");
    }

    // While the hand-in or end confirmation is open, the question behind it
    // can't change (a number key used to answer it there).
    function choose(choiceIndex) {
      const item = exam?.items[exam.index];
      if (!item || exam.result || exam.confirming) return;
      exam.answers[item.number] = choiceIndex;
      renderQuestion();
      ui.focus.focus(`.grammar-exam-choices [data-answer-index="${choiceIndex}"]`);
    }

    function toggleFlag() {
      const item = exam?.items[exam.index];
      if (!item || exam.result || exam.confirming) return;
      if (exam.flags.has(item.number)) exam.flags.delete(item.number);
      else exam.flags.add(item.number);
      renderQuestion();
      ui.focus.focus("#grammarExamFlag");
    }

    function renderNavigator() {
      const nav = make("nav", "grammar-exam-nav");
      nav.setAttribute("aria-label", "Questions");
      engine.KINDS.forEach((kind) => {
        const group = make("div", "grammar-exam-nav-group");
        group.dataset.colour = KIND_COLOURS[kind];
        group.append(make("span", "grammar-exam-nav-label", engine.SECTIONS[kind].title));
        const list = make("div", "grammar-exam-nav-list");
        exam.items.filter((item) => item.kind === kind).forEach((item) => {
          const answered = Number.isInteger(exam.answers[item.number]);
          const flagged = exam.flags.has(item.number);
          const button = make("button", "grammar-exam-nav-button", String(item.number));
          button.type = "button";
          button.dataset.examQuestion = String(item.number);
          button.classList.toggle("is-answered", answered);
          button.classList.toggle("is-flagged", flagged);
          button.classList.toggle("is-current", item.number === exam.items[exam.index].number);
          if (item.number === exam.items[exam.index].number) button.setAttribute("aria-current", "step");
          button.setAttribute("aria-label", `Question ${item.number}${answered ? ", answered" : ", not answered"}${flagged ? ", flagged" : ""}`);
          button.addEventListener("click", () => showQuestion(exam.items.indexOf(item)));
          list.append(button);
        });
        group.append(list);
        nav.append(group);
      });
      const handIn = makeButton("grammarExamHandIn", "Hand in", "button button-secondary grammar-exam-hand-in", askHandIn);
      nav.append(handIn);
      return nav;
    }

    // One overlay asks before handing in with gaps and before ending a paper
    // that has answers. Tab stays on its two buttons; Escape keeps going.
    function renderConfirm() {
      const ending = exam.confirming === "end";
      const unanswered = exam.items.length - answeredCount();
      const flagged = exam.flags.size;
      const overlay = make("div", "grammar-exam-overlay");
      const box = make("div", "grammar-exam-confirm");
      box.setAttribute("role", "alertdialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-labelledby", "grammarExamConfirmText");
      const notes = [];
      if (unanswered) notes.push(`${plural(unanswered, "question")} not answered`);
      if (flagged) notes.push(`${plural(flagged, "question")} flagged`);
      const text = make("p", "", ending
        ? `End the exam? Your ${plural(answeredCount(), "answer")} won't be saved.`
        : `${notes.join(" and ")}. Hand in anyway?`);
      text.id = "grammarExamConfirmText";
      const actions = make("div", "grammar-exam-confirm-actions");
      const keepGoing = () => {
        const back = ending ? "#grammarExamEnd" : "#grammarExamHandIn";
        exam.confirming = false;
        renderQuestion();
        ui.focus.focus(back);
      };
      actions.append(makeButton("grammarExamKeepGoing", "Keep going", "button button-secondary", keepGoing), ending
        ? makeButton("grammarExamConfirmEnd", "End exam", "button grammar-button-primary", () => close({ back: true }))
        : makeButton("grammarExamConfirmHandIn", "Hand in", "button grammar-button-primary", () => handIn()));
      box.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          keepGoing();
        } else if (event.key === "Tab") {
          const buttons = [...actions.querySelectorAll("button")];
          const at = buttons.indexOf(document.activeElement);
          event.preventDefault();
          buttons[(at + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length].focus();
        }
      });
      box.append(text, actions);
      overlay.append(box);
      return overlay;
    }

    // Ending a paper with answers on it asks first; an untouched paper just closes.
    function askEnd() {
      if (!exam || exam.result || !exam.started || !answeredCount()) {
        close({ back: true });
        return;
      }
      exam.confirming = "end";
      renderQuestion();
      ui.focus.focus("#grammarExamKeepGoing");
    }

    function askHandIn() {
      if (!exam || exam.result) return;
      if (answeredCount() === exam.items.length && !exam.flags.size) {
        handIn();
        return;
      }
      exam.confirming = "hand-in";
      renderQuestion();
      ui.focus.focus("#grammarExamKeepGoing");
    }

    // The paper: every question by number along the top, the part's
    // instructions, then the question. A passage sits beside its questions,
    // so the whole page fits without scrolling.
    function renderQuestion() {
      const item = exam.items[exam.index];
      const sheet = make("article", "grammar-exam-sheet");
      sheet.dataset.colour = KIND_COLOURS[item.kind];
      sheet.setAttribute("aria-labelledby", "grammarExamQuestion");
      sheet.append(renderNavigator(), sectionHead(item.kind));
      const body = make("div", `grammar-exam-body${item.kind === "passage" ? " has-passage" : ""}`);
      if (item.kind === "passage") body.append(passageNode(item));
      const work = make("div", "grammar-exam-work");
      const panel = make("div", "grammar-quiz-panel grammar-exam-panel");
      const prompt = make("div", "grammar-quiz-panel-top grammar-exam-prompt");
      const number = make("h2", "grammar-exam-number", String(item.number));
      number.id = "grammarExamQuestion";
      number.tabIndex = -1;
      number.setAttribute("aria-label", `Question ${item.number} of ${exam.items.length}`);
      prompt.append(number, item.kind === "passage" ? japanese("p", "grammar-exam-gap-label", `（${item.number}）に [何|なに]を [入|い]れますか。`) : questionSentence(item));
      const choices = make("div", "grammar-quiz-panel-bottom grammar-exam-choices");
      choices.setAttribute("role", "group");
      choices.setAttribute("aria-labelledby", item.kind === "passage" ? "grammarExamQuestion" : "grammarExamQuestion grammarExamSentence");
      item.choices.forEach((choice, index) => {
        const key = String(index + 1);
        const picked = exam.answers[item.number] === index;
        const button = make("button", `grammar-lesson-choice${picked ? " is-selected" : ""}`);
        button.type = "button";
        button.dataset.choiceIndex = key;
        button.dataset.answerIndex = String(index);
        button.setAttribute("aria-keyshortcuts", key);
        button.setAttribute("aria-pressed", String(picked));
        const keyLabel = make("span", "grammar-lesson-choice-key", key);
        keyLabel.setAttribute("aria-hidden", "true");
        button.append(keyLabel, japanese("span", "grammar-lesson-choice-text", choice));
        button.addEventListener("click", () => choose(index));
        choices.append(button);
      });
      panel.append(prompt, choices);

      // Flag on the left; Previous and Next together on the right.
      const actions = make("div", "grammar-exam-actions");
      const flagged = exam.flags.has(item.number);
      const flag = makeButton("grammarExamFlag", flagged ? "Flagged" : "Flag", `button button-secondary grammar-exam-flag${flagged ? " is-flagged" : ""}`, toggleFlag);
      flag.prepend(icon("flag"));
      flag.setAttribute("aria-pressed", String(flagged));
      const steps = make("div", "grammar-exam-steps");
      const previous = makeButton("grammarExamPrevious", "", "button button-secondary", () => showQuestion(exam.index - 1));
      previous.append(icon("back"), make("span", "", "Previous"));
      previous.disabled = exam.index === 0;
      const last = exam.index === exam.items.length - 1;
      const next = makeButton("grammarExamNext", "", "button grammar-button-primary", last ? askHandIn : () => showQuestion(exam.index + 1));
      next.append(make("span", "", last ? "Hand in" : "Next"), icon(last ? "check" : "forward"));
      steps.append(previous, next);
      actions.append(flag, steps);
      work.append(panel, actions);
      body.append(work);
      sheet.append(body);
      if (exam.confirming) {
        // The question behind the confirmation is out of reach: no clicks,
        // no Tab into it, until the learner keeps going or hands in.
        [...sheet.children].forEach((child) => { child.inert = true; });
        sheet.append(renderConfirm());
      }
      updateCount();
      ui.stage.replaceChildren(sheet);
    }

    // ---- Handing in -----------------------------------------------------------

    function handIn({ timeUp = false } = {}) {
      if (!exam || exam.result) return;
      const endedAt = Date.now();
      exam.endedAt = endedAt;
      stopTicker();
      const score = engine.scorePaper(exam.items, exam.answers);
      const paperId = exam.paper.id;
      const before = engine.recordFor(progress, paperId);
      progress = engine.recordAttempt(progress, paperId, score, { now: endedAt });
      save();
      // Every answered question counts as evidence for its grammar point, so
      // a miss waits in the points to review on the Grammar home. A question
      // left blank (time ran out, or skipped) says nothing about the point.
      const perQuestion = Math.round((endedAt - exam.started) / Math.max(1, exam.items.length));
      const runId = `exam-${paperId}-${exam.started}`;
      score.rows.filter((row) => row.given !== null)
        .forEach((row) => recordPoint(row.item.question.pointIds[0], row.correct, perQuestion, runId));
      recordN5StudySession("grammar", endedAt, score.total - score.unanswered);
      // Written straight away, so a crash right after hand-in can't lose it.
      if (typeof flushPersistToDisk === "function") void flushPersistToDisk();
      const random = paperId === engine.RANDOM_ID;
      exam.result = { score, timeUp, random, passed: !random && score.correct >= engine.passMark(score.total), firstPass: !random && !before.passed && engine.recordFor(progress, paperId).passed };
      renderResults();
      ui.focus.show("summary", { focus: "#grammarExamResultsHeading" });
    }

    function usedTime() {
      // Never more than the paper's limit, even if the hand-in ran late.
      const seconds = Math.round(((exam.endedAt || Date.now()) - exam.started) / 1000);
      return clock(Math.min(engine.paperSeconds(exam.paper), Math.max(0, seconds)));
    }

    function resultMessage() {
      const { score, timeUp, random, passed, firstPass } = exam.result;
      const time = timeUp ? "Time ran out, so the paper was handed in as it was. " : "";
      if (random) return `${time}A random paper never counts as passed. Look over the questions you missed below, then try another mix.`;
      if (passed) return `${time}${firstPass ? "Paper passed. " : "Passed again. "}${score.correct === score.total ? "Every answer was right." : "Look over the questions you missed below."}`;
      return `${time}You need ${engine.passMark(score.total)} of ${score.total} to pass. Look over the questions you missed below, then take the paper again.`;
    }

    function hero() {
      const { score, random, passed } = exam.result;
      const box = make("section", `grammar-results-hero${passed ? " is-passed" : ""}`);
      box.setAttribute("aria-labelledby", "grammarExamResultsHeading");
      const copy = make("div", "grammar-results-copy");
      const line = make("div", "grammar-results-meta");
      line.append(make("span", `grammar-results-pill${passed ? " is-passed" : ""}`, random ? "Practice" : passed ? "Passed" : "Not passed yet"), make("span", "", `${exam.paper.title} · ${usedTime()}`));
      const title = make("h2", "grammar-results-title", random ? "Random paper done" : passed ? "Exam passed" : "Not passed yet");
      title.id = "grammarExamResultsHeading";
      title.tabIndex = -1;
      copy.append(line, title, make("p", "grammar-quiz-summary-message", resultMessage()));
      const scoreBox = make("div", "grammar-results-score");
      const value = make("strong");
      value.id = "grammarExamResultScore";
      value.append(make("span", "grammar-results-score-value", String(score.correct)), make("span", "grammar-results-score-of", ` / ${score.total}`));
      scoreBox.append(value, make("span", "grammar-results-score-label", READINESS[engine.readiness(score.correct, score.total)]));
      box.append(copy, scoreBox);
      return box;
    }

    function stats() {
      const { score, random } = exam.result;
      const row = make("div", "practice-summary-stats grammar-results-stats");
      [["Accuracy", `${score.percent}%`], ["Time", usedTime()], random ? ["Unanswered", String(score.unanswered)] : ["Pass mark", `${engine.passMark(score.total)} / ${score.total}`]].forEach(([label, text]) => {
        const cell = make("div");
        cell.append(make("span", "", label), make("strong", "", text));
        row.append(cell);
      });
      return row;
    }

    // Each kind of question with its score and how ready it looks.
    function byKind() {
      const section = make("section", "grammar-exam-kinds");
      section.setAttribute("aria-labelledby", "grammarExamKindsTitle");
      const title = make("h3", "", "By question type");
      title.id = "grammarExamKindsTitle";
      const list = make("ul", "grammar-exam-kind-list");
      list.setAttribute("aria-labelledby", "grammarExamKindsTitle");
      engine.KINDS.forEach((kind) => {
        const { correct, total } = exam.result.score.byKind[kind];
        const level = engine.readiness(correct, total);
        const item = make("li", "grammar-exam-kind");
        item.dataset.level = level;
        item.dataset.colour = KIND_COLOURS[kind];
        item.append(make("span", "grammar-exam-kind-section", engine.SECTIONS[kind].title), make("strong", "grammar-exam-kind-name", KIND_NAMES[kind]),
          make("span", "grammar-exam-kind-score", `${correct} / ${total}`), make("span", "grammar-exam-kind-level", READINESS[level]));
        list.append(item);
      });
      section.append(title, list, make("p", "grammar-results-note", "A guide, not a prediction: the pass mark is Skoura's own, and the real JLPT scales its scores."));
      return section;
    }

    // A star question's sentence with every piece in place and the ★ piece
    // highlighted.
    function starSentence(question) {
      const { starSlot } = engine.starChoices(question);
      let slot = 0;
      return question.sentence.replace(/＿＿|★/g, () => {
        const piece = question.pieces[slot];
        slot += 1;
        return slot - 1 === starSlot ? `{${piece}}` : piece;
      });
    }

    function reviewItem(row) {
      const { item, given } = row;
      const entry = make("li", "grammar-quiz-review-item grammar-exam-review-item");
      entry.append(make("p", "grammar-quiz-review-prompt", `Question ${item.number} · ${KIND_NAMES[item.kind]}`));
      if (item.kind === "gap") entry.append(japanese("p", "grammar-quiz-review-sentence", item.question.sentence.replace("（　）", `{${item.choices[item.answer]}}`)));
      else if (item.kind === "star") entry.append(japanese("p", "grammar-quiz-review-sentence", starSentence(item.question)));
      const listen = examListen(item);
      if (listen) {
        entry.classList.add("has-listen");
        if (item.kind === "passage") listen.setAttribute("data-passage", "");
        entry.append(listen);
      }
      if (item.kind === "passage") {
        const line = make("p", "grammar-quiz-review-answer");
        line.append(make("strong", "", `Gap ${item.number}: `), japanese("span", "", item.choices[item.answer]));
        entry.append(line);
      } else if (item.kind === "star") {
        const line = make("p", "grammar-quiz-review-answer");
        line.append(make("strong", "", "On the ★: "), japanese("span", "", item.choices[item.answer]));
        entry.append(line);
      }
      const chose = make("p", "grammar-quiz-review-given");
      if (given === null) chose.append(make("span", "", "Not answered"));
      else chose.append("You chose", ja(markupNode("s", "", paperText(item.choices[given]))));
      if (item.question.translation) chose.append(" · ", make("span", "grammar-quiz-review-meaning", item.question.translation));
      entry.append(chose);
      const why = make("p", "grammar-quiz-review-rule");
      why.append(make("strong", "", "Why: "), markupNode("span", "", item.question.explain));
      entry.append(why);
      return entry;
    }

    function reviewList(rows) {
      const review = make("section", "grammar-quiz-review");
      review.setAttribute("aria-labelledby", "grammarExamReviewTitle");
      const head = make("div", "grammar-quiz-review-head");
      const title = make("h3", "", `${rows.length} to review`);
      title.id = "grammarExamReviewTitle";
      head.append(title);
      const list = make("ol", "grammar-quiz-review-list");
      list.setAttribute("aria-labelledby", "grammarExamReviewTitle");
      rows.forEach((row, index) => {
        const entry = reviewItem(row);
        entry.hidden = index >= 4;
        list.append(entry);
      });
      if (rows.length > 4) {
        const all = make("button", "grammar-text-button grammar-quiz-review-all", `See all ${rows.length}`);
        all.type = "button";
        all.addEventListener("click", () => {
          list.querySelectorAll(".grammar-quiz-review-item").forEach((entry) => { entry.hidden = false; });
          all.remove();
        });
        head.append(all);
      }
      review.append(head, list);
      return review;
    }

    function renderResults() {
      const { score, random, passed } = exam.result;
      const card = make("article", "practice-summary-card grammar-quiz-summary");
      card.setAttribute("aria-labelledby", "grammarExamResultsHeading");
      card.classList.toggle("is-passed", passed);
      card.append(hero(), stats(), byKind());
      const missed = score.rows.filter((row) => !row.correct);
      if (missed.length) {
        card.append(reviewList(missed));
        card.append(makePointLinks(score.missedPointIds, "Grammar points behind your mistakes"));
        card.append(make("p", "grammar-results-note", "The points you missed now wait in your review at the top of the Grammar page."));
      }
      const actions = make("div", "practice-summary-actions");
      const paperId = exam.paper.id;
      actions.append(makeButton("grammarExamDone", "Back to Exam Practice", "button button-secondary", () => close({ back: true })));
      actions.append(makeButton("grammarExamAgain", random ? "New random paper" : "Retake paper", passed ? "button button-secondary" : "button grammar-button-primary", () => {
        close();
        start(paperId);
      }));
      card.append(actions);
      ui.summary.replaceChildren(card);
      fillListenSlots?.(card);
      ui.summary.scrollTop = 0;
    }

    return Object.freeze({
      makeHomeCard,
      renderPage,
      isOpen,
      start,
      close,
      get running() { return Boolean(exam); }
    });
  }

  root.GrammarExams = Object.freeze({ create });
})(window);
