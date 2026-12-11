// The Exam page: the Skoura N5 practice test, shaped like the JLPT N5
//. It keeps Skoura's look but runs like the real
// day: each section opens on a cover like the test booklet's, the questions
// are laid out as on the printed paper, and answers are marked on an answer
// sheet (かいとうようし) beside it. When time is up the section stops. The
// full test ends with a Score Report laid out like the JLPT's.
// Loaded on demand (feature-loader.js) with its engine and papers.
(function exposeExamController(root) {
  "use strict";

  const engine = root.N5ExamEngine;
  const data = root.N5ExamData;
  const lessons = root.GrammarLessonsEngine;
  if (!engine || !data || !lessons) throw new Error("The Exam page did not load its engine.");

  const LOW_TIME_SECONDS = 120;
  const papers = engine.loadPapers(data, { warn: (message) => console.warn(message) });
  let progress = engine.normaliseProgress(loadJson(N5_EXAM_KEY, null));

  // ---- Small DOM helpers --------------------------------------------------------

  function make(tag, className = "", text = "") {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function button(id, label, className, onClick) {
    const node = make("button", className, label);
    node.type = "button";
    if (id) node.id = id;
    node.addEventListener("click", onClick);
    return node;
  }

  // Japanese markup as it prints: "[漢字|かんじ]" as ruby (or the kanji alone
  // where the paper has no furigana) and "{...}" underlined.
  function japanese(tag, className, markup, { furigana = true } = {}) {
    const node = make(tag, className);
    node.lang = "ja";
    const parsed = lessons.parseMarkup(markup);
    if (!parsed.ok) {
      node.textContent = String(markup);
      return node;
    }
    parsed.runs.forEach((run) => {
      // "{＿＿＿}" in an instruction stands for the underline itself, and
      // "{＿★＿}" for the star blank: drawn as a line, as on the paper.
      const text = run.segments.map((segment) => (typeof segment === "string" ? segment : segment.base)).join("");
      if (run.highlight && /^[＿★]+$/.test(text)) {
        const line = make("span", "n5-exam-blank-line", text.includes("★") ? "★" : "");
        line.setAttribute("role", "img");
        line.setAttribute("aria-label", text.includes("★") ? "the star blank" : "the underlined part");
        node.append(line);
        return;
      }
      const holder = run.highlight ? make("span", "n5-exam-underline") : node;
      run.segments.forEach((segment) => {
        if (typeof segment === "string") {
          // A line break inside a sentence (Ａ「…」 then Ｂ「…」).
          segment.split("\n").forEach((part, index) => {
            if (index > 0) holder.append(make("br"));
            if (part) holder.append(part);
          });
        } else if (!furigana) holder.append(segment.base);
        else {
          const ruby = make("ruby");
          const reading = make("rt", "", segment.reading);
          reading.setAttribute("aria-hidden", "true");
          ruby.append(segment.base, reading);
          holder.append(ruby);
        }
      });
      if (holder !== node) node.append(holder);
    });
    return node;
  }

  // Replaces each marker in the text under a node with an element.
  function decorate(node, pattern, build) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((text) => {
      const parts = text.textContent.split(pattern);
      if (parts.length === 1) return;
      text.replaceWith(...parts.map((part, index) => (index % 2 ? build(part) : document.createTextNode(part))).filter((piece) => piece.textContent !== "" || piece.nodeType === 1));
    });
    return node;
  }

  // A numbered gap in a text, boxed as on the paper.
  function gapBox(number, current = false) {
    const box = make("span", `n5-exam-gap${current ? " is-current" : ""}`, String(number));
    box.setAttribute("aria-label", `gap ${number}`);
    return box;
  }

  // ＿＿ ＿＿ ★ ＿＿: four blanks, the third with the star.
  function starBlanks(node) {
    return decorate(node, /(＿＿|★)/, (mark) => {
      const blank = make("span", "n5-exam-blank-line", mark === "★" ? "★" : "");
      blank.setAttribute("aria-label", mark === "★" ? "star blank" : "blank");
      return blank;
    });
  }

  // Japanese text in paragraphs, as it prints.
  function paragraphs(className, markup, options) {
    const box = make("div", className);
    box.lang = "ja";
    String(markup).split("\n").forEach((line) => box.append(japanese("p", "", line, options)));
    return box;
  }

  // Skoura's own scroll bar on a scrolling area, in place of the system one.
  let frames = 0;
  function scrollFrame(scroller, label, className = "") {
    frames += 1;
    const frame = make("div", `exam-scroll-frame ${className}`.trim());
    scroller.classList.add("exam-scroll");
    const track = make("div", "settings-scrollbar exam-scrollbar");
    track.id = `examScrollbar${frames}`;
    track.hidden = true;
    const thumb = make("div", "settings-scrollbar-thumb");
    track.append(thumb);
    frame.append(scroller, track);
    const update = createScrollbarController(scroller, track, thumb, () => track.isConnected && !view.hidden, label);
    frame.refresh = () => requestAnimationFrame(update);
    return frame;
  }

  const clock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  const fullWidth = (number) => String(number).replace(/[0-9]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) + 0xfee0));
  const save = () => saveJson(N5_EXAM_KEY, progress);

  // ---- Page structure -------------------------------------------------------------

  const view = elements.examView;
  const home = make("div", "exam-home");
  home.id = "examHome";
  const homeFrame = scrollFrame(home, "Exam page position", "exam-home-frame");
  view.append(homeFrame);

  const examRoot = make("div", "focus-practice n5-exam");
  examRoot.id = "n5Exam";
  examRoot.hidden = true;
  const setupPage = make("div");
  setupPage.dataset.practiceState = "setup";
  const sittingPage = make("div", "n5-exam-sitting");
  sittingPage.dataset.practiceState = "practice";
  sittingPage.hidden = true;
  const reportPage = make("div", "n5-exam-report-page");
  reportPage.dataset.practiceState = "summary";
  reportPage.hidden = true;
  const reportScroll = make("div", "n5-exam-report-scroll");
  const reportFrame = scrollFrame(reportScroll, "Score Report position");
  reportPage.append(reportFrame);
  // The cover and stop pages sit centred in their own scroll area.
  const showStage = (content) => {
    const stage = make("div", "n5-exam-stage");
    const centre = make("div", "n5-exam-centre");
    centre.append(content);
    stage.append(centre);
    const frame = scrollFrame(stage, "Page position", "n5-exam-stage-frame");
    sittingPage.replaceChildren(frame);
    frame.refresh();
  };
  const live = make("p", "sr-only");
  live.setAttribute("aria-live", "polite");
  examRoot.append(setupPage, sittingPage, reportPage, live);
  view.append(examRoot);

  // ---- The certification exam's guard ----------------------------------------------
  // While a certification sitting is on screen (its covers, questions and
  // answer sheet): screenshots and recordings show black, nothing can be
  // copied or selected, and the page goes black whenever Skoura isn't the
  // active window (renderer/screen-guard.js, shared with the Kana Test).
  let guarded = false;
  // Notes is closed from a sitting's first cover to its Score Report, for
  // practice papers too (renderer/notes-lock.js).
  let notesClosed = false;
  function syncGuard(state = focus.state) {
    const closeNotes = Boolean(sitting && state === "practice");
    if (closeNotes !== notesClosed) {
      notesClosed = closeNotes;
      void root.NotesLock?.set("exam", closeNotes);
    }
    const want = Boolean(sitting && sitting.mode === "certification" && state === "practice");
    if (want === guarded) return;
    guarded = want;
    root.ScreenGuard.set("exam", want, { text: "The exam is hidden while Skoura isn't the active window." });
  }

  // ---- Leaving Skoura during a certification section --------------------------------
  // While a section's questions are on screen, leaving Skoura (another
  // window, a notification, the tray icon, minimising, the lock screen or
  // sleep) once gives a warning; a second time ends the sitting as not
  // passed (shared/leave-watch.js, as the
  // Kana Test, with a count of its own). Skoura's server keeps the count, so
  // a restart can't give the warning twice. Covers and breaks don't count,
  // and nothing counts while the warning itself is up (the questions are
  // hidden behind it). Practice papers aren't watched.
  const leaveWatch = root.LeaveWatch.create();
  root.LeaveWatch.listen(window, {
    onLeave: (reason) => examLeft(reason),
    onReturn: () => leaveWatch.returned()
  });

  function examLeft(reason) {
    if (!sitting || sitting.mode !== "certification" || sitting.phase !== "paper") return;
    const left = leaveWatch.left(reason);
    if (!left) return;
    if (left.ended) endByLeaving();
    else warnAfterLeaving();
  }

  // The first leave: the questions wait behind the warning (the section's
  // clock and the listening carry on: the server sets them), and the server
  // is told at once.
  function warnAfterLeaving() {
    leaveWatch.pause();
    sitting.confirming = "left";
    sittingPage.querySelector(".n5-exam-overlay")?.remove();
    sittingPage.append(leaveWarningNode());
    focus.focus("#n5ExamLeftContinue");
    announce("You left Skoura. This is your one warning.");
    const owner = sitting;
    sitting.certification.reportLeave(1, {
      waiting: () => { if (sitting === owner) setLeaveWaiting(true); },
      done: (reply) => {
        if (sitting !== owner) return;
        setLeaveWaiting(false);
        // The section ended on the server meanwhile (its time ran out).
        if (reply && !reply.ok && reply.over) {
          stopTicker();
          stopListening();
          leaveWatch.stop();
          sitting.certification.finished(reply);
        }
      }
    });
  }

  function leaveWarningNode() {
    const overlay = make("div", "n5-exam-overlay is-leave-warning");
    const box = make("div", "n5-exam-confirm");
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "n5ExamLeftTitle");
    box.setAttribute("aria-describedby", "n5ExamLeftText");
    const title = make("h2", "n5-exam-confirm-title", "You left Skoura");
    title.id = "n5ExamLeftTitle";
    const text = make("p", "", "This is your one warning. If you leave Skoura again during the exam, it ends and counts as not passed. The section's time kept running while you were away.");
    text.id = "n5ExamLeftText";
    const status = make("p", "n5-exam-leave-status", LEAVE_WAITING);
    status.id = "n5ExamLeaveStatus";
    status.setAttribute("role", "status");
    status.hidden = !sitting.leaveWaiting;
    // One button, the box's full width: the learner says they understand.
    const actions = make("div", "n5-exam-confirm-actions is-single");
    actions.append(button("n5ExamLeftContinue", "I understand, continue the exam", "button exam-button-primary", continueAfterLeaving));
    // Only its button closes it: Escape does nothing, and Tab stays on it.
    box.addEventListener("keydown", (event) => {
      if (event.key === "Escape" || event.key === "Tab") {
        event.preventDefault();
        event.stopPropagation();
        if (event.key === "Tab") actions.querySelector("button").focus();
      }
    });
    box.append(title, text, status, actions);
    overlay.append(box);
    return overlay;
  }

  function continueAfterLeaving() {
    if (!sitting || sitting.confirming !== "left") return;
    sitting.confirming = false;
    sittingPage.querySelector(".n5-exam-overlay")?.remove();
    if (sitting.phase !== "paper") return;
    leaveWatch.resume();
    if (sectionNow().id === "listening") focus.focus("#n5ExamBooklet");
    else setCurrent(sitting.current, { scroll: true, focusChoice: true });
  }

  // Shown while the leave report is waiting for the server: under the
  // warning, then in the bar.
  const LEAVE_WAITING = "Skoura is telling its server you left. Your answers will be sent once it gets through.";
  function setLeaveWaiting(waiting) {
    if (!sitting) return;
    sitting.leaveWaiting = waiting;
    const status = sittingPage.querySelector("#n5ExamLeaveStatus");
    if (status) status.hidden = !waiting;
    const note = sittingPage.querySelector("#n5ExamLeaveNote");
    if (note) note.hidden = !waiting;
    if (waiting) announce(LEAVE_WAITING);
  }

  // The second leave: the questions go at once and the sitting ends
  // (certification-controller.js shows the ended page and tells the server,
  // trying again until it gets through).
  function endByLeaving() {
    stopTicker();
    stopListening();
    leaveWatch.stop();
    sitting.phase = "left";
    sitting.confirming = false;
    sitting.certification.endedByLeaving();
  }

  const focus = FocusPractice.create({
    name: "n5-exam",
    view: "exam",
    root: examRoot,
    onLeaveRound: () => {
      stopTicker();
      sitting = null;
    },
    onStateChange: (state) => {
      syncGuard(state);
      examRoot.hidden = state === "setup";
      view.classList.toggle("is-sitting", state !== "setup");
      if (state === "setup") renderHome();
    },
    onSummaryEscape: () => leave()
  });

  // The sitting now: { paper, kind, order, index, phase, answers, current,
  // endsAt, lowSaid, marked: { sectionId: rows }, confirming }.
  let sitting = null;
  let ticker = 0;

  // ---- Home -------------------------------------------------------------------------

  // The Exam page, built from Skoura's own sections: Home is laid out as
  // Grammar's Units (a card per practice test, in Grammar's unit card, with
  // "More practice exams" to come as the last card), then a Course Progress
  // card as Vocab's Deck Progress, then the certification exam the width of
  // the page, locked like a unit until the course is finished
  // (certification-controller.js). A card opens its page with
  // Kanji's Home button in the header. About is laid out as Profile's
  // Overview: a summary of figures, then a card for each part.

  const TABS = Object.freeze(["home", "about"]);
  const SECTION_GLYPH = Object.freeze({ vocabulary: "[語彙|ごい]", "grammar-reading": "[文法|ぶんぽう]", listening: "[聴解|ちょうかい]" });
  const SECTION_COLOUR = Object.freeze({ vocabulary: "indigo", "grammar-reading": "teal", listening: "amber" });
  const SVG_NS = "http://www.w3.org/2000/svg";
  const ICON_PATHS = Object.freeze({
    check: "M5 12.5l4.5 4.5L19 7.5",
    lock: "M8 11V8a4 4 0 0 1 8 0v3M6.5 11h11v9h-11z",
    arrow: "M5 12h13M13 6.5l5.5 5.5-5.5 5.5"
  });
  let homeTab = "home";
  let subpage = null;
  let certificationParts = null;
  const homeTabs = [...document.querySelectorAll("#examView [data-exam-tab]")];
  const headerBack = document.querySelector("#examHeaderBack");
  headerBack?.addEventListener("click", () => closeSubpage());
  // Arrow keys move between the tabs through accessibility.js, as for every
  // tab group in Skoura; a click is all that's handled here.
  homeTabs.forEach((tab) => tab.addEventListener("click", () => setHomeTab(tab.dataset.examTab)));
  function setHomeTab(tab) {
    homeTab = TABS.includes(tab) ? tab : "home";
    subpage = null;
    homeTabs.forEach((node) => {
      const active = node.dataset.examTab === homeTab;
      node.classList.toggle("active", active);
      node.setAttribute("aria-selected", String(active));
      node.tabIndex = active ? 0 : -1;
    });
    renderHome();
  }

  // Grammar's icons and parts, the same marks and shapes.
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
  function withIcon(tag, className, name, text) {
    const node = make(tag, className);
    node.append(icon(name), make("span", "", text));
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

  // The last attempt at a paper (or one of its sections), or null.
  function lastAttempt(paper, kind) {
    const attempts = engine.attemptsFor(progress, paper.id, kind);
    return attempts[attempts.length - 1] || null;
  }
  const fullScore = (attempt) => engine.scoreSitting(attempt.rows.map(([mondai, right]) => ({ mondai, correct: right })));
  const when = (at) => new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const correctOf = (attempt) => attempt.rows.filter((row) => row[1]).length;
  const fullsOf = (paper) => engine.attemptsFor(progress, paper.id, "full").map(fullScore);

  function lastResult(paper, kind) {
    const last = lastAttempt(paper, kind);
    if (!last) return "Not taken yet";
    if (kind !== "full") return `Last: ${correctOf(last)} / ${last.rows.length} · ${when(last.at)}`;
    const score = fullScore(last);
    return `Last: ${score.total} / ${engine.TOTAL_POINTS} · ${score.passed ? "Passed" : "Not passed"} · ${when(last.at)}`;
  }

  const disclaimer = () => make("p", "exam-disclaimer", "Skoura's practice test follows the format and pass marks of the JLPT N5. It is not the JLPT, its scores are not JLPT scores, and Skoura is not affiliated with the Japan Foundation or JEES, which run the JLPT.");

  // ---- Home ----

  // A practice test as a Grammar unit card: its number, a tile for each
  // section (coloured once practiced), the best score on the bar, and the
  // whole card opens the test's page.
  function testCard(paper, index) {
    const item = make("li", "grammar-unit-item");
    const fulls = fullsOf(paper);
    const passed = fulls.some((score) => score.passed);
    const best = fulls.length ? Math.max(...fulls.map((score) => score.total)) : null;
    const taken = fulls.length > 0 || engine.SECTIONS.some((section) => lastAttempt(paper, section.id));
    const ready = engine.isComplete(paper);
    const state = !ready ? "locked" : passed ? "complete" : taken ? "progress" : "open";
    const node = make("article", `grammar-unit-card exam-test-card is-${state}`);
    node.dataset.paperId = paper.id;
    const titleId = `examPaper-${paper.id}`;
    node.setAttribute("aria-labelledby", titleId);

    const top = make("div", "grammar-unit-card-top");
    const head = make("div", "grammar-unit-card-head");
    head.append(make("span", "grammar-pill", `Test ${index + 1}`));
    if (passed) head.append(withIcon("span", "grammar-unit-badge is-done", "check", "Passed"));
    else if (taken) head.append(make("span", "grammar-unit-badge is-progress", "In progress"));
    const glyphs = make("div", "grammar-unit-glyphs");
    glyphs.setAttribute("aria-hidden", "true");
    engine.SECTIONS.forEach((section) => {
      const glyph = japanese("span", "grammar-unit-glyph", SECTION_GLYPH[section.id]);
      glyph.dataset.length = "2";
      glyph.dataset.colour = SECTION_COLOUR[section.id];
      glyph.classList.toggle("is-todo", !(fulls.length || lastAttempt(paper, section.id)));
      glyphs.append(glyph);
    });
    top.append(head, glyphs);

    const body = make("div", "grammar-unit-card-body");
    const title = make("h3", "grammar-unit-card-title");
    title.id = titleId;
    const open = make("button", "grammar-unit-open", paper.title);
    open.type = "button";
    open.dataset.examOpen = paper.id;
    open.disabled = !ready;
    open.addEventListener("click", () => showTestPage(paper));
    title.append(open);
    body.append(title, make("p", "grammar-unit-card-description", ready
      ? `The full N5 format: three sections, ${engine.SECTIONS.reduce((sum, section) => sum + engine.questionCount(section.id), 0)} questions, about 90 minutes.`
      : "Being written."));
    body.append(progressBar(best || 0, engine.TOTAL_POINTS, `grammar-progress${passed ? " is-done" : ""}`));
    const foot = make("div", "grammar-unit-card-foot");
    foot.append(make("span", "grammar-unit-count exam-paper-last", best === null ? "Not taken yet" : `Best ${best} / ${engine.TOTAL_POINTS}`));
    if (passed) foot.append(withIcon("span", "grammar-unit-cta is-passed", "check", "Passed"));
    else if (ready) {
      const cta = make("span", "grammar-unit-cta is-continue", taken ? "Continue" : "Start");
      cta.append(icon("arrow"));
      foot.append(cta);
    }
    body.append(foot);
    node.append(top, body);
    item.append(node);
    return item;
  }

  function homePage() {
    const page = make("section", "exam-tab-page grammar-home");
    page.setAttribute("aria-labelledby", "examPapersTitle");
    const head = make("div", "grammar-home-units-head");
    const heading = make("h2", "grammar-home-units-title", "Practice tests");
    heading.id = "examPapersTitle";
    head.append(heading, make("p", "", "Open a test to take it in full or one section at a time"));
    const grid = make("ul", "grammar-unit-grid");
    grid.setAttribute("aria-labelledby", "examPapersTitle");
    grid.append(...papers.map(testCard));
    // More practice tests to come is the last card; under the tests, the
    // course the certification exam needs, then the exam, as wide.
    const parts = certificationParts ? certificationParts() : null;
    if (parts?.soon) grid.append(parts.soon);
    page.append(head, grid);
    if (parts?.progress) page.append(parts.progress);
    if (parts?.card) page.append(parts.card);
    page.append(disclaimer());
    return page;
  }

  // A practice test's page: the full test, then each section on its own.
  function showTestPage(paper) {
    showSubpage(paper.title, () => testPageContent(paper));
  }
  function testPageContent(paper) {
    const ready = engine.readySections(paper);
    const list = make("ol", "exam-rows");
    const fullRow = make("li", "exam-test-row");
    const fullWhat = make("div", "exam-row-what");
    fullWhat.append(make("strong", "exam-row-title", "Full test"),
      make("span", "exam-row-note", `Three sections in a row, about 90 minutes · ${lastResult(paper, "full")}`));
    const full = button("", "Take the full test", "button exam-button-primary", () => start(paper.id, "full"));
    full.dataset.examStart = `${paper.id}:full`;
    full.disabled = !engine.isComplete(paper);
    fullRow.append(fullWhat, full);
    list.append(fullRow);
    engine.SECTIONS.forEach((section) => {
      const row = make("li", "exam-test-row");
      const what = make("div", "exam-row-what");
      what.append(japanese("strong", "exam-row-title", section.title),
        make("span", "exam-row-note", `${section.english} · ${section.seconds / 60} min · ${engine.questionCount(section.id)} questions · ${lastResult(paper, section.id)}`));
      const open = ready.includes(section.id);
      const go = button("", "Practice", "button button-secondary", () => start(paper.id, section.id));
      go.dataset.examStart = `${paper.id}:${section.id}`;
      go.dataset.section = section.id;
      go.disabled = !open;
      go.setAttribute("aria-label", `Practice ${section.english}: ${open ? lastResult(paper, section.id) : "being written"}`);
      row.append(what, go);
      list.append(row);
    });
    return [make("p", "exam-card-note", "Take it in full under real conditions, or practice one section. Each ends with your Score Report."), list];
  }

  // ---- About ----

  // Laid out as Profile's Overview, full width like Home: a summary card
  // with four figures (Profile's Study summary tiles), then "In detail" and a
  // grid of cards, each with a sidebar icon and a title (Profile's subject
  // cards), holding rows as Settings does (a name and a line, the figure on
  // the right).
  function row({ title, note, meta, className = "" }) {
    const node = make("div", `settings-row ${className}`.trim());
    const copy = make("span", "settings-row-copy");
    copy.append(typeof title === "string" ? make("strong", "", title) : title);
    if (note) copy.append(make("small", "", note));
    node.append(copy);
    if (meta) node.append(make("span", "settings-card-meta exam-about-meta", meta));
    return node;
  }
  function rows(...nodes) {
    const list = make("div", "settings-list exam-about-rows");
    list.append(...nodes);
    return list;
  }
  function aboutCard(id, iconFrom, titleText, note, ...content) {
    const card = make("section", "profile-subject kh-card exam-about-card");
    card.setAttribute("aria-labelledby", id);
    const head = make("div", "profile-subject-head");
    const icon = document.getElementById(iconFrom)?.querySelector(".sidebar-icon")?.cloneNode(true);
    if (icon) {
      icon.setAttribute("aria-hidden", "true");
      head.append(icon);
    }
    const title = make("h3", "kh-card-title", titleText);
    title.id = id;
    head.append(title);
    card.append(head);
    if (note) card.append(make("p", "kh-card-note", note));
    card.append(...content);
    return card;
  }

  function aboutPage() {
    const page = make("div", "exam-tab-page exam-about");
    const { knowledge, listening } = engine.SCORING;
    const questions = engine.SECTIONS.reduce((sum, section) => sum + engine.questionCount(section.id), 0);
    const minutes = engine.SECTIONS.reduce((sum, section) => sum + section.seconds / 60, 0);

    // The summary, as Profile's Study summary.
    const summary = make("section", "profile-journey kh-card exam-about-summary");
    summary.setAttribute("aria-labelledby", "examAboutTitle");
    const head = make("div", "profile-journey-head");
    const title = make("h2", "kh-card-title", "Practice tests and the SJP-5 exam");
    title.id = "examAboutTitle";
    head.append(title, make("span", "kh-card-note", "In the format of the JLPT N5"));
    const tiles = make("dl", "profile-today-tiles profile-summary-tiles");
    [
      ["Sections", String(engine.SECTIONS.length), "Vocabulary, grammar and reading, listening"],
      ["Questions", String(questions), "Every one multiple choice"],
      ["Time", `${minutes} min`, engine.SECTIONS.map((section) => section.seconds / 60).join(" + ")],
      ["Pass mark", `${engine.PASS_TOTAL} / ${engine.TOTAL_POINTS}`, `${engine.DISTINCTION_TOTAL} or more: distinction`]
    ].forEach(([label, value, note]) => {
      const tile = make("div", "profile-today-tile");
      tile.append(make("dt", "", label), make("dd", "", value), make("dd", "profile-tile-note", note));
      tiles.append(tile);
    });
    summary.append(head, tiles);

    // In detail.
    const detailHead = make("header", "grammar-home-units-head");
    const detailTitle = make("h2", "grammar-home-units-title", "In detail");
    detailTitle.id = "examAboutDetail";
    detailHead.append(detailTitle);
    const grid = make("div", "profile-subject-grid exam-about-grid");
    grid.setAttribute("aria-labelledby", "examAboutDetail");

    const sections = engine.SECTIONS.map((section) => row({
      title: japanese("strong", "exam-format-name", section.title),
      note: section.english,
      meta: `${section.seconds / 60} min · ${engine.questionCount(section.id)} questions`
    }));
    sections.forEach((node) => node.querySelector(".exam-about-meta").classList.add("exam-format-facts"));
    // The practice tests: the sections, then the pass marks.
    const passLabel = make("h4", "exam-about-label", "To pass");
    grid.append(
      aboutCard("examAboutPractice", "examNav", "Practice tests",
        "Three tests in the format of the JLPT N5. Take one in full, or practice one section at a time.", rows(...sections), passLabel, rows(
          row({ title: "Total", note: "Out of the whole test", meta: `${engine.PASS_TOTAL} of ${engine.TOTAL_POINTS}`, className: "exam-intro-pass" }),
          row({ title: "Language knowledge and reading", note: "Vocabulary, grammar and reading", meta: `${knowledge.minimum} of ${knowledge.points}` }),
          row({ title: "Listening", meta: `${listening.minimum} of ${listening.points}` }),
          row({ title: "Distinction", meta: `${engine.DISTINCTION_TOTAL} or more` }))));
    // The certification exam (certification-controller.js), beside it.
    const parts = certificationParts ? certificationParts() : null;
    if (parts?.facts) {
      grid.append(aboutCard("examAboutCertification", "dashboardNav", "The SJP-5 exam",
        "The final exam of the SJP-5 course, marked by Skoura's server, and the signed SJP-5 certificate it leads to.",
        rows(...parts.facts.rows.map(([rowTitle, note]) => row({ title: rowTitle, note })))));
    }
    // Marking, across the page.
    const marking = aboutCard("examAboutMarking", "grammarNav", "Marking", "How answers become points.", rows(
        row({ title: "Points", note: "Every question in a scoring section is worth the same: 120 × correct ÷ 43 for language knowledge and reading, 60 × correct ÷ 24 for listening, both rounded." }),
        row({ title: "Reference grades", note: "Vocabulary, grammar and reading: Ａ for 67% or more correct, Ｂ for 34% to 66%, Ｃ for under 34%." }),
        row({ title: "CEFR level", note: "A practice test pass is shown as CEFR A1, for reading and listening only. The SJP-5 exam and its certificate show no CEFR level." }),
        row({ title: "A guide", note: "The JLPT scales its scores against other test takers. Skoura can't, so its scores are a guide, not a JLPT result." })));
    marking.classList.add("is-wide");
    grid.append(marking);
    page.append(summary, detailHead, grid, disclaimer());
    return page;
  }

  // ---- Pages opened from Home ----

  // A plain page in the tab's place, as Kanji's level page: the header's
  // Home button goes back, and the page is one white card.
  function subpageShell(titleText, content) {
    const page = make("article", "kh-card exam-card exam-subpage");
    page.setAttribute("aria-labelledby", "examSubpageTitle");
    const title = make("h2", "exam-subpage-title", titleText);
    title.id = "examSubpageTitle";
    title.tabIndex = -1;
    page.append(title, ...content);
    return page;
  }

  // Opens a page in the tab's place, leaving a sitting or report first.
  // content: the page's nodes, or a function that draws them each time the
  // page is shown (a practice test's results change after a sitting).
  function showSubpage(titleText, content, { focusSelector = "#examSubpageTitle" } = {}) {
    const node = typeof content === "function" ? null : subpageShell(titleText, content);
    subpage = () => node || subpageShell(titleText, content());
    if (focus.state !== "setup") {
      stopTicker();
      stopListening();
      sitting = null;
      focus.show("setup", { focus: false });
      syncGuard();
    } else {
      renderHome();
    }
    home.scrollTop = 0;
    requestAnimationFrame(() => view.querySelector(focusSelector)?.focus());
  }

  function closeSubpage() {
    subpage = null;
    renderHome();
    requestAnimationFrame(() => view.querySelector(`[data-exam-tab="${homeTab}"]`)?.focus());
  }

  function renderHome() {
    const pages = { home: homePage, about: aboutPage };
    home.replaceChildren(subpage ? subpage() : pages[homeTab]());
    if (headerBack) {
      headerBack.hidden = !subpage;
      headerBack.querySelector("span").textContent = homeTabs.find((tab) => tab.dataset.examTab === homeTab)?.textContent || "Home";
    }
    homeFrame.refresh();
  }

  // ---- A sitting ----------------------------------------------------------------------

  function start(paperId, kind) {
    const paper = papers.find((entry) => entry.id === paperId);
    if (!paper) return false;
    const order = kind === "full" ? engine.SECTIONS.map((section) => section.id) : [kind];
    if (!order.every((id) => engine.readySections(paper).includes(id))) return false;
    sitting = { paper, kind, order, index: 0, phase: "cover", answers: {}, current: null, endsAt: 0, lowSaid: false, marked: {}, confirming: false };
    focus.show("practice", { focus: false });
    renderCover();
    return true;
  }

  const sectionNow = () => engine.sectionById(sitting.order[sitting.index]);
  const itemsNow = () => engine.sectionItems(sitting.paper, sitting.order[sitting.index]);
  const secondsLeft = () => Math.max(0, Math.ceil((sitting.endsAt - Date.now()) / 1000));

  // The booklet's cover: the level (N5 for a practice test, SJP-5 for the
  // SJP-5 exam), the section and its time, and the notes.
  function renderCover() {
    const section = sectionNow();
    const count = engine.questionCount(section.id);
    const certification = sitting.mode === "certification";
    const cover = make("article", "n5-exam-cover");
    cover.setAttribute("aria-labelledby", "n5ExamCoverTitle");
    const band = make("div", "n5-exam-cover-band");
    band.append(make("span", "n5-exam-cover-level", certification ? "SJP-5" : "N5"));
    const heading = japanese("h1", "n5-exam-cover-title", section.title);
    heading.id = "n5ExamCoverTitle";
    heading.tabIndex = -1;
    band.append(heading, make("span", "n5-exam-cover-time", `（${fullWidth(section.seconds / 60)}ぷん）`));
    const body = make("div", "n5-exam-cover-body");
    const where = certification || sitting.kind === "full"
      ? `${sitting.paper.title} · Section ${sitting.index + 1} of ${sitting.order.length}`
      : `${sitting.paper.title} · Section practice`;
    body.append(make("p", "n5-exam-cover-where", `${where} · ${section.english}`));
    const notes = make("section", "n5-exam-notes");
    notes.setAttribute("aria-labelledby", "n5ExamNotesTitle");
    const notesTitle = make("h2", "n5-exam-notes-title");
    notesTitle.id = "n5ExamNotesTitle";
    notesTitle.append(japanese("span", "", "ちゅうい"), make("span", "n5-exam-notes-english", "Notes"));
    const list = make("ol", "n5-exam-notes-list");
    const listening = section.id === "listening";
    (listening ? [
      [`この テストの じかんは ${fullWidth(section.seconds / 60)}ぷんです。`, `About ${section.seconds / 60} minutes and ${count} questions. The audio sets the pace: each question plays once, then there is time to answer.`],
      ["こたえは かいとうようしに マークして ください。", "Mark each answer while its question plays or in the pause after it. When the next question starts, the one before is closed."]
    ] : [
      [`この テストの じかんは ${fullWidth(section.seconds / 60)}ぷんです。`, `This section has ${section.seconds / 60} minutes and ${count} questions.`],
      ["こたえは かいとうようしに マークして ください。", "Mark each answer on the answer sheet. You can change an answer until the section ends."],
      ["じかんに なったら、この テストは おわりです。", "When time is up, the section ends and your answers are handed in."]
    ]).concat([["テストが おわるまで ノートは ひらけません。", "Skoura Notes is closed until the test ends."]]).forEach(([ja, en]) => {
      const item = make("li");
      item.append(japanese("span", "n5-exam-note-ja", ja), make("span", "n5-exam-note-en", en));
      list.append(item);
    });
    notes.append(notesTitle, list);
    if (!section.furigana) body.append(make("p", "n5-exam-cover-tip", "As on the real test, this section has no furigana: it tests how words are read and written."));
    if (certification) {
      body.append(make("p", "n5-exam-cover-tip", sitting.index === 0
        ? "Skoura's server times each section. Once you begin, the clock keeps running even if you close Skoura."
        : "Begin within 20 minutes of the last section, or the sitting ends. Once you begin, the clock keeps running even if you close Skoura."));
    }
    const begin = button("n5ExamBegin", "", "button exam-button-primary n5-exam-begin", beginSection);
    begin.append(japanese("span", "", "はじめ"), make("span", "", "Begin"));
    const end = button("n5ExamLeave", certification ? "Leave for now" : "Not now", "button button-secondary", () => leave());
    const actions = make("div", "n5-exam-cover-actions");
    actions.append(end, begin);
    body.append(notes);
    if (listening) {
      // As on the day, check the sound before it starts.
      if (canListen()) {
        const check = button("n5ExamSoundCheck", "Sound check", "button button-secondary n5-exam-sound-check", () => {
          const run = ++listenRun;
          void playSteps([engine.SOUND_CHECK], () => run === listenRun);
        });
        const sound = make("div", "n5-exam-sound");
        const names = [engine.NARRATOR, ...new Set(Object.values(engine.SPEAKERS))].map((key) => engine.CHARACTERS[key]).filter(Boolean);
        // Each character's terms ask for the credit in exactly this form.
        const credits = names.map((name) => `VOICEVOX:${name}`).join(", ");
        sound.append(check, make("span", "n5-exam-sound-note", `Play a short line to check you can hear it. Voices: ${credits}.`));
        body.append(sound);
        prepareListening();
      } else {
        begin.disabled = true;
        body.append(make("p", "n5-exam-cover-warning", "Skoura can't play its voice on this computer, so the listening section can't run here."));
      }
    }
    body.append(actions);
    cover.append(band, body);
    showStage(cover);
    focus.focus("#n5ExamBegin");
  }

  // A certification section comes from Skoura's server when it begins: its
  // questions (no answers), its deadline, and for listening its clips.
  async function loadCertificationSection() {
    const begin = sittingPage.querySelector("#n5ExamBegin");
    const status = sittingPage.querySelector("#n5ExamCoverStatus") || make("p", "n5-exam-cover-status");
    status.id = "n5ExamCoverStatus";
    status.setAttribute("role", "status");
    status.textContent = "Getting the questions…";
    begin?.closest(".n5-exam-cover-actions")?.before(status);
    if (begin) begin.disabled = true;
    sitting.phase = "loading";
    const owner = sitting;
    const reply = await sitting.certification.loadSection(sectionNow().id);
    if (sitting !== owner) return false;
    if (!reply.ok) {
      sitting.phase = "cover";
      if (reply.over) {
        sitting.certification.finished(reply);
        return false;
      }
      status.textContent = reply.message || "Skoura's server couldn't be reached. Check your connection and try again.";
      if (begin) {
        begin.disabled = false;
        begin.focus();
      }
      return false;
    }
    sitting.paper.sections[sectionNow().id] = reply.section;
    sitting.clips = reply.clips || new Map();
    Object.assign(sitting.answers, reply.answers || {});
    sitting.endsAt = reply.endsAt;
    sitting.phase = "cover";
    return true;
  }

  async function beginSection() {
    if (!sitting || sitting.phase !== "cover") return;
    const certification = sitting.mode === "certification";
    if (certification && !(await loadCertificationSection())) return;
    sitting.phase = "paper";
    if (!certification) sitting.endsAt = Date.now() + sectionNow().seconds * 1000;
    sitting.lowSaid = false;
    sitting.current = itemsNow()[0]?.key || null;
    sitting.playing = -1;
    renderPaper();
    if (certification) leaveWatch.resume();
    stopTicker();
    if (sectionNow().id === "listening") {
      // The audio sets the pace; there is no clock to run out.
      void runListening();
      focus.focus("#n5ExamBooklet");
      return;
    }
    ticker = window.setInterval(tick, 250);
    tick();
    focus.focus(".n5-exam-question.is-current .n5-exam-choice");
  }

  // ---- Listening: the audio plays each question once ------------------------------------

  // Test windows play the pauses faster; the app plays them in real time.
  let pace = 1;
  let listenRun = 0;
  const wait = (seconds) => new Promise((resolve) => window.setTimeout(resolve, seconds * 1000 * pace));
  // The lines play from clips made ahead with VOICEVOX
  // (scripts/build-exam-audio.js, assets/exam-audio), so each starts at once.
  // A line without a clip is said by the live voice instead.
  const audioData = root.N5ExamAudio;
  const clips = new Map();
  let playingClip = null;
  // Tests stand in for the clips: (step, done) => void.
  let clipPlayer = null;
  const clipFor = (step) => {
    const key = engine.clipKey(step.voice, step.say);
    // A certification sitting's own clips, fetched when its listening began.
    const fetched = sitting?.clips?.get(key);
    if (fetched) {
      const cacheKey = `certification:${key}`;
      if (!clips.has(cacheKey)) {
        const audio = new Audio(fetched);
        audio.preload = "auto";
        clips.set(cacheKey, audio);
      }
      return clips.get(cacheKey);
    }
    if (!audioData?.has(key)) return null;
    if (!clips.has(key)) {
      const audio = new Audio(`../${audioData.FOLDER}/${key}.ogg`);
      audio.preload = "auto";
      clips.set(key, audio);
    }
    return clips.get(key);
  };
  const liveVoice = (step, resolve) => {
    const voice = root.JapaneseVoice;
    if (!voice?.available() || !voice.speak(step.say, { voice: step.voice, onEnd: resolve })) resolve();
  };
  const sayStep = (step) => new Promise((resolve) => {
    if (clipPlayer) {
      clipPlayer(step, resolve);
      return;
    }
    const audio = clipFor(step);
    if (!audio) {
      liveVoice(step, resolve);
      return;
    }
    let finished = false;
    const done = (fallBack) => {
      if (finished) return;
      finished = true;
      audio.onended = null;
      audio.onerror = null;
      if (playingClip === audio) playingClip = null;
      if (fallBack) liveVoice(step, resolve);
      else resolve();
    };
    audio.onended = () => done(false);
    audio.onerror = () => done(true);
    playingClip = audio;
    audio.currentTime = 0;
    audio.play().catch(() => done(true));
  });
  async function playSteps(steps, alive, onStep = () => {}) {
    for (const step of steps) {
      if (!alive()) return false;
      onStep(step);
      if ("pause" in step) await wait(step.pause);
      else await sayStep(step);
    }
    return alive();
  }

  const sectionSteps = () => {
    const items = engine.sectionItems(sitting.paper, "listening");
    return [engine.SOUND_CHECK, ...engine.mondaiOf("listening").flatMap((mondai) => engine.listeningIntro(mondai)), ...items.flatMap((item) => engine.listeningScript(item))].filter((step) => step.say);
  };
  // Every line has its clip, so the section needs no live voice. (A
  // certification sitting's clips arrive when its listening begins.)
  const clipsReady = () => Boolean(sitting && audioData && sectionSteps().every((step) => {
    const key = engine.clipKey(step.voice, step.say);
    return audioData.has(key) || sitting.clips?.has(key);
  }));
  const canListen = () => Boolean(clipPlayer) || clipsReady() || Boolean(root.JapaneseVoice?.available());

  // Every clip loads while the cover is read; without clips, every line is
  // made ahead by the live voice instead.
  function prepareListening() {
    if (!sitting) return;
    const steps = sectionSteps();
    if (clipsReady()) {
      steps.forEach((step) => clipFor(step)?.load());
      return;
    }
    const voice = root.JapaneseVoice;
    if (!voice?.prefetch) return;
    const byVoice = new Map();
    steps.forEach((step) => {
      if (!byVoice.has(step.voice)) byVoice.set(step.voice, new Set());
      byVoice.get(step.voice).add(step.say);
    });
    byVoice.forEach((lines, key) => voice.prefetch([...lines], { voice: key }));
  }

  // Who is speaking, for the step tracker.
  const SPEAKER_NAMES = Object.freeze({ female3: "Narrator", female: "Woman", female2: "Woman", male: "Man", male2: "Teacher" });

  // The playing question shows its parts and which one is playing now.
  function showPart(item, step) {
    const node = item && sittingPage.querySelector(`.n5-exam-question[data-key="${item.key}"]`);
    if (!node) return;
    const order = engine.PARTS[item.mondai];
    const at = step.part === "done" ? order.length : order.indexOf(step.part);
    node.querySelectorAll(".n5-exam-part").forEach((part) => {
      const mine = order.indexOf(part.dataset.part);
      part.classList.toggle("is-now", mine === at);
      part.classList.toggle("is-done", at >= 0 && mine < at);
      if (mine === at) part.setAttribute("aria-current", "step");
      else part.removeAttribute("aria-current");
    });
    const speaking = node.querySelector(".n5-exam-speaking");
    if (speaking) {
      // The last voice stays named through the short pauses between lines;
      // the name goes once it is time to answer.
      if (step.say) {
        speaking.querySelector(".n5-exam-speaking-who").textContent = SPEAKER_NAMES[step.voice] || "";
        speaking.hidden = false;
      } else if (step.part === "answer" || step.part === "done") speaking.hidden = true;
    }
  }

  function setPlaying(index) {
    const items = itemsNow();
    sitting.playing = index;
    const item = items[index];
    if (item) sitting.current = item.key;
    refreshMarks();
    const status = sittingPage.querySelector("#n5ExamListenStatus");
    if (status && item) status.textContent = `もんだい${fullWidth(engine.mondaiById(item.mondai).number)} · ${item.number}ばん`;
    const progress = sittingPage.querySelector("#n5ExamListenProgress");
    if (progress) progress.textContent = item ? `${index + 1} / ${items.length}` : "";
    const node = item && sittingPage.querySelector(`.n5-exam-question[data-key="${item.key}"]`);
    node?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    if (item) announce(`Question ${item.number} is playing.`);
  }

  function showAnswerTime(seconds) {
    const status = sittingPage.querySelector("#n5ExamAnswerTime");
    if (!status) return;
    let left = seconds;
    status.hidden = false;
    status.textContent = `Answer now · ${left}`;
    const run = listenRun;
    const timer = window.setInterval(() => {
      left -= 1;
      if (run !== listenRun || left <= 0 || !sitting) {
        window.clearInterval(timer);
        status.hidden = true;
        return;
      }
      status.textContent = `Answer now · ${left}`;
    }, 1000 * pace);
  }

  async function runListening() {
    const run = ++listenRun;
    const alive = () => Boolean(sitting && sitting.phase === "paper" && run === listenRun);
    const items = itemsNow();
    for (const mondai of engine.mondaiOf("listening")) {
      const first = items.findIndex((item) => item.mondai === mondai.id);
      if (first < 0) continue;
      const block = sittingPage.querySelector(`.n5-exam-mondai[data-mondai="${mondai.id}"]`);
      block?.scrollIntoView({ block: "start", behavior: "auto" });
      // The instructions: the もんだい heading shows they are being read.
      sittingPage.querySelectorAll(".n5-exam-mondai.is-reading").forEach((node) => node.classList.remove("is-reading"));
      block?.classList.add("is-reading");
      const status = sittingPage.querySelector("#n5ExamListenStatus");
      if (status) status.textContent = `もんだい${fullWidth(mondai.number)} · Instructions`;
      if (!(await playSteps(engine.listeningIntro(mondai), alive))) return;
      block?.classList.remove("is-reading");
      for (let index = first; index < items.length && items[index].mondai === mondai.id; index += 1) {
        setPlaying(index);
        const item = items[index];
        const steps = engine.listeningScript(item);
        const answer = steps.pop();
        if (!(await playSteps(steps, alive, (step) => showPart(item, step)))) return;
        showPart(item, answer);
        showAnswerTime(answer.pause);
        if (!(await playSteps([answer], alive))) return;
        showPart(item, { part: "done" });
      }
    }
    if (alive()) {
      setPlaying(items.length);
      stopSection({ listened: true });
    }
  }

  function stopListening() {
    listenRun += 1;
    if (playingClip) {
      playingClip.pause();
      playingClip = null;
    }
    root.JapaneseVoice?.stop?.();
  }

  // A question already passed by the audio can't be changed.
  const isLocked = (item) => sitting?.order[sitting.index] === "listening" && sitting.playing > itemsNow().findIndex((other) => other.key === item.key);

  function tick() {
    if (!sitting || sitting.phase !== "paper") return;
    const left = secondsLeft();
    const time = sittingPage.querySelector("#n5ExamTime");
    if (time) time.textContent = clock(left);
    const low = left <= LOW_TIME_SECONDS;
    sittingPage.querySelector(".n5-exam-timer")?.classList.toggle("is-low", low);
    if (low && left > 0 && !sitting.lowSaid) {
      sitting.lowSaid = true;
      announce("Two minutes left.");
    }
    if (left <= 0) stopSection({ timeUp: true });
  }

  function stopTicker() {
    window.clearInterval(ticker);
    ticker = 0;
  }

  function announce(message) {
    live.textContent = "";
    window.setTimeout(() => { live.textContent = message; }, 30);
  }

  // ---- The paper and the answer sheet ---------------------------------------------------

  // Short choices sit four to a line as on the paper; longer ones two, or one.
  function choiceLayout(question) {
    const longest = Math.max(...question.choices.map((choice) => lessons.plainText(choice).length));
    if (longest <= 5) return "fours";
    if (longest <= 14) return "pairs";
    return "rows";
  }

  function choiceLabel(question, mondai, index) {
    // 表記 choices are spellings, written bare (no reading to show).
    return mondai === "orthography" ? question.choices[index] : lessons.plainText(question.choices[index]);
  }

  // What a question prints above its choices: a sentence, a question about
  // a text, or nothing (a gap in a text, answered by its number).
  function questionText(item, furigana) {
    const { question, mondai } = item;
    if (mondai === "text-grammar") return null;
    const text = japanese("p", `n5-exam-sentence${question.prompt ? " is-prompt" : ""}`, question.sentence || question.prompt, { furigana });
    if (mondai === "sentence-order") starBlanks(text);
    return text;
  }

  // A listening question on the paper: its number (１ばん), and the choices
  // to read (もんだい１, ２), a picture (もんだい３) or a memo space
  // (もんだい４); the spoken choices are only numbers here.
  function listeningNode(item) {
    const { question, mondai, key, number } = item;
    const node = make("article", `n5-exam-question is-listening is-${mondai}`);
    node.dataset.key = key;
    node.id = `n5ExamL${engine.mondaiById(mondai).number}-${number}`;
    node.append(make("h3", "n5-exam-listen-number", `${number}ばん`));
    node.lastChild.lang = "ja";
    // While it plays: its parts in order, the one playing now, and who is speaking.
    const PART_NAMES = { question: "Question", talk: "Conversation", repeat: "Question again", line: "What is said", choices: "Choices 1, 2, 3", answer: "Time to answer" };
    const tracker = make("div", "n5-exam-tracker");
    const parts = make("ol", "n5-exam-parts");
    parts.setAttribute("aria-label", "Where the audio is");
    engine.PARTS[mondai].forEach((part) => {
      const step = make("li", "n5-exam-part", PART_NAMES[part]);
      step.dataset.part = part;
      parts.append(step);
    });
    const speaking = make("p", "n5-exam-speaking");
    speaking.hidden = true;
    speaking.append(make("span", "n5-exam-speaking-dot"), make("span", "n5-exam-speaking-who"));
    speaking.firstChild.setAttribute("aria-hidden", "true");
    tracker.append(parts, speaking);
    node.append(tracker);
    if (mondai === "expression") {
      const picture = root.Pictures?.illustration(question.picture);
      const image = picture && root.Pictures.image(picture, { className: "n5-exam-picture" });
      const frame = make("div", "n5-exam-picture-frame");
      frame.append(image || make("span", "n5-exam-picture-missing", picture?.alt || "Picture"));
      node.append(frame);
    }
    if (mondai === "response") node.append(make("p", "n5-exam-memo", "－ メモ －"));
    const spokenChoices = mondai === "expression" || mondai === "response";
    const choices = make("div", `n5-exam-choices ${spokenChoices ? "is-spoken" : `is-${choiceLayout(question)}`}`);
    choices.setAttribute("role", "radiogroup");
    choices.setAttribute("aria-label", `Question ${number}`);
    question.choices.forEach((choice, index) => {
      const option = button("", "", "n5-exam-choice", () => mark(key, index));
      option.setAttribute("role", "radio");
      option.dataset.answerIndex = String(index);
      const digit = make("span", "n5-exam-choice-number", String(index + 1));
      digit.setAttribute("aria-hidden", "true");
      option.append(digit);
      if (!spokenChoices) option.append(japanese("span", "n5-exam-choice-text", choice));
      option.setAttribute("aria-label", spokenChoices ? `Answer ${index + 1}` : `${index + 1}: ${lessons.plainText(choice)}`);
      option.addEventListener("focus", () => setCurrent(key, { scroll: false }));
      choices.append(option);
    });
    node.append(choices);
    return node;
  }

  function questionNode(item, furigana) {
    if (item.section === "listening") return listeningNode(item);
    const { question, mondai, key, number } = item;
    const node = make("article", `n5-exam-question is-${mondai}`);
    node.dataset.key = key;
    node.id = `n5ExamQ${number}`;
    const head = make("div", "n5-exam-question-head");
    const box = make("span", "n5-exam-number", String(number));
    head.append(box);
    const text = questionText(item, furigana);
    if (text) head.append(text);
    node.append(head);
    const choices = make("div", `n5-exam-choices is-${choiceLayout(question)}`);
    choices.setAttribute("role", "radiogroup");
    choices.setAttribute("aria-label", `Question ${number}`);
    question.choices.forEach((choice, index) => {
      const option = button("", "", "n5-exam-choice", () => mark(key, index));
      option.setAttribute("role", "radio");
      option.dataset.answerIndex = String(index);
      const digit = make("span", "n5-exam-choice-number", String(index + 1));
      digit.setAttribute("aria-hidden", "true");
      const text = mondai === "orthography"
        ? Object.assign(make("span", "n5-exam-choice-text", choice), { lang: "ja" })
        : japanese("span", "n5-exam-choice-text", choice, { furigana });
      option.append(digit, text);
      option.setAttribute("aria-label", `${index + 1}: ${choiceLabel(question, mondai, index)}`);
      option.addEventListener("focus", () => setCurrent(key, { scroll: false }));
      choices.append(option);
    });
    node.append(choices);
    return node;
  }

  function answerSheet(items) {
    const sheet = make("aside", "n5-exam-answer-sheet");
    sheet.setAttribute("aria-labelledby", "n5ExamSheetTitle");
    const title = make("h2", "n5-exam-sheet-title");
    title.id = "n5ExamSheetTitle";
    title.append(japanese("span", "", "かいとうようし"), make("span", "n5-exam-sheet-english", "Answer sheet"));
    const count = make("p", "n5-exam-sheet-count");
    count.id = "n5ExamCount";
    const groups = make("div", "n5-exam-sheet-groups");
    engine.mondaiOf(sectionNow().id).forEach((mondai) => {
      const rows = items.filter((item) => item.mondai === mondai.id);
      if (!rows.length) return;
      const group = make("div", "n5-exam-sheet-group");
      group.append(make("span", "n5-exam-sheet-mondai", `もんだい ${mondai.number}`));
      rows.forEach((item) => {
        const row = make("div", "n5-exam-sheet-row");
        row.dataset.key = item.key;
        const goTo = button("", String(item.number), "n5-exam-sheet-number", () => setCurrent(item.key, { scroll: true, focusChoice: true }));
        goTo.setAttribute("aria-label", `Go to question ${item.number}`);
        const bubbles = make("div", "n5-exam-bubbles");
        bubbles.setAttribute("role", "radiogroup");
        bubbles.setAttribute("aria-label", `Answer sheet, question ${item.number}`);
        for (let index = 0; index < item.choiceCount; index += 1) {
          const bubble = button("", String(index + 1), "n5-exam-bubble", () => mark(item.key, index));
          bubble.setAttribute("role", "radio");
          bubble.dataset.answerIndex = String(index);
          bubble.setAttribute("aria-label", `Question ${item.number}, answer ${index + 1}`);
          bubbles.append(bubble);
        }
        row.append(goTo, bubbles);
        group.append(row);
      });
      groups.append(group);
    });
    sheet.append(title, count, groups);
    return sheet;
  }

  function renderPaper() {
    const section = sectionNow();
    const items = itemsNow();
    const bar = make("header", "n5-exam-bar");
    const where = make("div", "n5-exam-bar-title");
    where.append(make("span", "n5-exam-bar-level", sitting.mode === "certification" ? "SJP-5" : "N5"), japanese("strong", "n5-exam-bar-section", section.title));
    const timer = make("div", "n5-exam-timer");
    if (section.id === "listening") {
      // No clock: what is playing, and the time left to answer it.
      const now = make("span", "n5-exam-time", "");
      now.id = "n5ExamListenStatus";
      now.lang = "ja";
      const progress = make("span", "n5-exam-timer-label", "");
      progress.id = "n5ExamListenProgress";
      const answerTime = make("span", "n5-exam-answer-time", "");
      answerTime.id = "n5ExamAnswerTime";
      answerTime.hidden = true;
      timer.append(now, progress, answerTime);
    } else {
      timer.append(japanese("span", "n5-exam-timer-label", "のこり"), make("span", "sr-only", "Time left "));
      const time = make("span", "n5-exam-time", clock(section.seconds));
      time.id = "n5ExamTime";
      timer.append(time);
    }
    const end = button("n5ExamEnd", "End test", "button button-secondary n5-exam-end", askEnd);
    const finish = button("n5ExamFinish", "Finish section", "button exam-button-primary n5-exam-finish", askFinish);
    const tools = make("div", "n5-exam-bar-tools");
    // A certification sitting can't be thrown away part-way: it is handed in.
    if (sitting.mode === "certification") {
      const note = make("span", "n5-exam-leave-note", "Telling Skoura's server you left…");
      note.id = "n5ExamLeaveNote";
      note.hidden = !sitting.leaveWaiting;
      tools.append(note, finish);
    } else tools.append(end, finish);
    bar.append(where, timer, tools);

    const booklet = make("main", "n5-exam-booklet");
    booklet.id = "n5ExamBooklet";
    booklet.setAttribute("aria-label", "Question paper");
    const furigana = section.furigana;
    engine.mondaiOf(section.id).forEach((mondai) => {
      const mine = items.filter((item) => item.mondai === mondai.id);
      if (!mine.length) return;
      const block = make("section", "n5-exam-mondai");
      block.dataset.mondai = mondai.id;
      const heading = make("h2", "n5-exam-mondai-head");
      heading.append(make("span", "n5-exam-mondai-number", `もんだい ${mondai.number}`));
      heading.lang = "ja";
      // 情報検索 names its own material, so its instruction is the paper's.
      const instruction = japanese("p", "n5-exam-instruction", mondai.instruction || mine[0].group?.instruction || "", { furigana });
      if (mondai.id === "text-grammar") decorate(instruction, /〈(\d+)〉/, (number) => gapBox(number));
      const help = make("p", "n5-exam-instruction-english", mondai.help);
      block.append(heading, instruction, help);
      if (!mondai.grouped) block.append(...mine.map((item) => questionNode(item, furigana)));
      else {
        const groups = [...new Set(mine.map((item) => item.group))];
        groups.forEach((group) => block.append(groupNode(group, mine.filter((item) => item.group === group), mondai, furigana)));
      }
      booklet.append(block);
    });
    booklet.append(make("p", "n5-exam-booklet-end", "End of the section. Check your answer sheet, then choose Finish section."));

    const layout = make("div", "n5-exam-layout");
    const bookletFrame = scrollFrame(booklet, "Question paper position", "n5-exam-booklet-frame");
    const sheetFrame = scrollFrame(answerSheet(items), "Answer sheet position", "n5-exam-sheet-frame");
    layout.append(bookletFrame, sheetFrame);
    sittingPage.replaceChildren(bar, layout);
    if (sitting.confirming) sittingPage.append(sitting.confirming === "left" ? leaveWarningNode() : confirmNode());
    refreshMarks();
    bookletFrame.refresh();
    sheetFrame.refresh();
  }

  // A text and its questions: the situation line, the text in a box (gaps
  // numbered as questions), a notice or menu as a table, then the questions.
  function textNode(group, items, mondai, furigana) {
    const wrap = make("div", "n5-exam-text-block");
    if (group.intro) wrap.append(japanese("p", "n5-exam-text-intro", group.intro, { furigana }));
    if (group.text) {
      const text = paragraphs(`n5-exam-text${mondai.id === "information" ? " is-plain" : ""}`, group.text, { furigana });
      if (mondai.id === "text-grammar") {
        const first = items[0].number;
        decorate(text, /〈(\d)〉/, (gap) => gapBox(first + Number(gap) - 1));
      }
      wrap.append(text);
    }
    if (group.material) wrap.append(materialNode(group.material, furigana));
    return wrap;
  }

  function materialNode(material, furigana) {
    const box = make("figure", "n5-exam-material");
    box.append(japanese("figcaption", "n5-exam-material-title", material.title, { furigana }));
    const table = make("table", "n5-exam-material-table");
    const headRow = make("tr");
    material.columns.forEach((cell) => headRow.append(japanese("th", "", cell, { furigana })));
    const head = make("thead");
    head.append(headRow);
    const body = make("tbody");
    material.rows.forEach((row) => {
      const line = make("tr");
      row.forEach((cell) => line.append(japanese("td", "", cell, { furigana })));
      body.append(line);
    });
    table.append(head, body);
    box.append(table);
    (material.notes || []).forEach((note) => box.append(japanese("p", "n5-exam-material-note", `＊${note}`, { furigana })));
    return box;
  }

  function groupNode(group, items, mondai, furigana) {
    const node = make("div", `n5-exam-group is-${mondai.id}`);
    node.append(textNode(group, items, mondai, furigana), ...items.map((item) => questionNode(item, furigana)));
    return node;
  }

  function refreshMarks() {
    const items = itemsNow();
    items.forEach((item) => {
      const chosen = sitting.answers[item.key];
      const closed = isLocked(item);
      sittingPage.querySelectorAll(`[data-key="${item.key}"] [data-answer-index]`).forEach((option) => {
        const on = Number(option.dataset.answerIndex) === chosen;
        option.classList.toggle("is-marked", on);
        option.setAttribute("aria-checked", String(on));
        // A listening question the audio has passed is closed, as on the day.
        option.disabled = closed;
      });
      [`.n5-exam-question[data-key="${item.key}"]`, `.n5-exam-sheet-row[data-key="${item.key}"]`].forEach((selector) => {
        const node = sittingPage.querySelector(selector);
        node?.classList.toggle("is-current", item.key === sitting.current);
        node?.classList.toggle("is-closed", closed);
      });
    });
    const answered = items.filter((item) => Number.isInteger(sitting.answers[item.key])).length;
    const count = sittingPage.querySelector("#n5ExamCount");
    if (count) count.textContent = `${answered} / ${items.length} marked`;
  }

  function setCurrent(key, { scroll = false, focusChoice = false } = {}) {
    if (!sitting || sitting.phase !== "paper") return;
    sitting.current = key;
    refreshMarks();
    const node = sittingPage.querySelector(`.n5-exam-question[data-key="${key}"]`);
    if (scroll) node?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    if (focusChoice) {
      const chosen = sitting.answers[key];
      (node?.querySelector(`.n5-exam-choice[data-answer-index="${Number.isInteger(chosen) ? chosen : 0}"]`))?.focus({ preventScroll: true });
    }
  }

  function mark(key, index) {
    if (!sitting || sitting.phase !== "paper" || sitting.confirming) return;
    const item = itemsNow().find((entry) => entry.key === key);
    if (item && isLocked(item)) return;
    sitting.answers[key] = index;
    sitting.current = key;
    refreshMarks();
    // A certification sitting keeps its marks on this computer, so a restart
    // mid-section loses nothing.
    sitting.certification?.remember(sitting.answers);
  }

  // Number keys mark the current question, then the next one becomes current,
  // as a pencil moves down the answer sheet.
  function onKeydown(event) {
    if (!sitting || sitting.phase !== "paper" || sitting.confirming || examRoot.hidden) return;
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
    const items = itemsNow();
    // While the audio plays, a key answers the question that is playing.
    if (sectionNow().id === "listening") {
      const playing = items[sitting.playing];
      if (playing && /^[1-4]$/.test(event.key) && Number(event.key) <= playing.choiceCount) {
        event.preventDefault();
        mark(playing.key, Number(event.key) - 1);
      }
      return;
    }
    // The question that has focus is the one a key answers.
    const focused = event.target.closest?.("[data-key]")?.dataset.key;
    if (focused && focused !== sitting.current) sitting.current = focused;
    const at = items.findIndex((item) => item.key === sitting.current);
    const item = items[at];
    if (!item) return;
    if (/^[1-4]$/.test(event.key) && Number(event.key) <= item.choiceCount) {
      event.preventDefault();
      mark(item.key, Number(event.key) - 1);
      const next = items[at + 1];
      if (next) setCurrent(next.key, { scroll: true, focusChoice: true });
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const next = items[at + (event.key === "ArrowDown" ? 1 : -1)];
      if (!next || !event.target.closest?.(".n5-exam-choices, .n5-exam-bubbles")) return;
      event.preventDefault();
      setCurrent(next.key, { scroll: true, focusChoice: true });
    }
  }
  document.addEventListener("keydown", onKeydown);

  // ---- Finishing a section -----------------------------------------------------------------

  function confirmNode() {
    const items = itemsNow();
    const left = items.filter((item) => !Number.isInteger(sitting.answers[item.key])).length;
    const overlay = make("div", "n5-exam-overlay");
    const box = make("div", "n5-exam-confirm");
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "n5ExamConfirmText");
    const ending = sitting.confirming === "end";
    const text = make("p", "", ending
      ? "End the test? Your answers won't be kept."
      : left
        ? `${plural(left, "question")} not marked. Finish the section anyway? You can't come back to it.`
        : "Finish the section? You can't come back to it.");
    text.id = "n5ExamConfirmText";
    const actions = make("div", "n5-exam-confirm-actions");
    const keepGoing = () => {
      sitting.confirming = false;
      sittingPage.querySelector(".n5-exam-overlay")?.remove();
      focus.focus(ending ? "#n5ExamEnd" : "#n5ExamFinish");
    };
    actions.append(
      button("n5ExamKeepGoing", "Keep going", "button button-secondary", keepGoing),
      ending
        ? button("n5ExamConfirmEnd", "End test", "button exam-button-primary", () => leave())
        : button("n5ExamConfirmFinish", "Finish section", "button exam-button-primary", () => stopSection())
    );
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

  function askFinish() {
    if (!sitting || sitting.phase !== "paper" || sitting.confirming) return;
    sitting.confirming = "finish";
    sittingPage.append(confirmNode());
    focus.focus("#n5ExamKeepGoing");
  }

  // Ending with nothing marked yet just leaves; otherwise it asks first.
  function askEnd() {
    if (!sitting || sitting.phase !== "paper" || sitting.confirming) return;
    if (!Object.keys(sitting.answers).length) {
      leave();
      return;
    }
    sitting.confirming = "end";
    sittingPage.append(confirmNode());
    focus.focus("#n5ExamKeepGoing");
  }

  // A certification section is handed in to Skoura's server, which marks it.
  // If the connection fails, the learner can try again: the server allows a
  // minute's grace after the time.
  async function handInCertification({ timeUp, listened }) {
    const sectionId = sitting.order[sitting.index];
    const owner = sitting;
    sitting.phase = "handing";
    sitting.confirming = false;
    const panel = make("article", "n5-exam-stop");
    panel.setAttribute("aria-labelledby", "n5ExamStopTitle");
    const heading = japanese("h1", "n5-exam-stop-title", timeUp ? "やめて ください。" : "おわりです。");
    heading.id = "n5ExamStopTitle";
    heading.tabIndex = -1;
    const message = make("p", "n5-exam-stop-english", "Handing in your answers…");
    message.setAttribute("role", "status");
    panel.append(heading, message);
    showStage(panel);
    focus.focus("#n5ExamStopTitle");
    const answers = Object.fromEntries(Object.entries(sitting.answers).filter(([key]) => key.startsWith(`${sectionId}:`)));
    const reply = await sitting.certification.handIn(sectionId, answers);
    if (sitting !== owner) return;
    if (!reply.ok && reply.retry) {
      message.textContent = "Skoura's server couldn't be reached, so your answers aren't handed in yet. Check your connection, then try again straight away.";
      const again = button("n5ExamNext", "Try again", "button exam-button-primary", () => {
        sitting.phase = "paper";
        void handInCertification({ timeUp, listened });
      });
      panel.append(again);
      announce(message.textContent);
      focus.focus("#n5ExamNext");
      return;
    }
    sitting.phase = "stopped";
    const english = !reply.ok ? reply.message
      : timeUp ? "Time is up. This section's answers are handed in."
        : listened ? "The listening is over. Its answers are handed in." : "Section finished. Its answers are handed in.";
    message.textContent = english;
    const over = !reply.ok || reply.over;
    const next = over
      ? button("n5ExamNext", "See your result", "button exam-button-primary", () => sitting.certification.finished(reply))
      : button("n5ExamNext", "Next section", "button exam-button-primary", () => {
        sitting.index += 1;
        sitting.phase = "cover";
        renderCover();
      });
    panel.append(next);
    announce(english);
    focus.focus("#n5ExamNext");
  }

  // The section stops: time up, or handed in. Its answers are marked and kept.
  function stopSection({ timeUp = false, listened = false } = {}) {
    if (!sitting || sitting.phase !== "paper") return;
    leaveWatch.pause();
    stopTicker();
    stopListening();
    if (sitting.mode === "certification") {
      void handInCertification({ timeUp, listened });
      return;
    }
    const sectionId = sitting.order[sitting.index];
    sitting.marked[sectionId] = engine.markSection(itemsNow(), sitting.answers);
    sitting.phase = "stopped";
    sitting.confirming = false;
    const last = sitting.index === sitting.order.length - 1;
    const panel = make("article", "n5-exam-stop");
    panel.setAttribute("aria-labelledby", "n5ExamStopTitle");
    const heading = japanese("h1", "n5-exam-stop-title", timeUp ? "やめて ください。" : "おわりです。");
    heading.id = "n5ExamStopTitle";
    heading.tabIndex = -1;
    const english = timeUp ? "Time is up. This section's answers are handed in."
      : listened ? "The listening is over. Its answers are handed in." : "Section finished. Its answers are handed in.";
    const next = last
      ? button("n5ExamNext", "See your Score Report", "button exam-button-primary", showReport)
      : button("n5ExamNext", "Next section", "button exam-button-primary", () => {
        sitting.index += 1;
        sitting.phase = "cover";
        renderCover();
      });
    panel.append(heading, make("p", "n5-exam-stop-english", english), next);
    showStage(panel);
    announce(english);
    focus.focus("#n5ExamNext");
  }

  // ---- Score Report -------------------------------------------------------------------------

  function allRows() {
    return Object.values(sitting.marked).flat().map((row) => ({ mondai: row.item.mondai, correct: row.correct, row }));
  }

  function showReport() {
    const rows = allRows();
    progress = engine.recordAttempt(progress, { paperId: sitting.paper.id, kind: sitting.kind, rows: rows.map((entry) => entry.row) });
    save();
    focus.show("summary", { focus: false });
    renderReport();
    focus.focus("#n5ExamReportTitle");
  }

  function scoreCell(label, english, value, out) {
    const cell = make("div", "n5-exam-score-cell");
    const head = make("div", "n5-exam-score-head");
    head.append(japanese("span", "n5-exam-score-ja", label), make("span", "n5-exam-score-en", english));
    const number = make("p", "n5-exam-score-value");
    number.append(make("strong", "", value === null ? "**" : String(value)), make("span", "", ` / ${out}`));
    cell.append(head, number);
    return cell;
  }

  function referenceCell(label, english, gradeLetter, tally) {
    const cell = make("div", "n5-exam-reference-cell");
    const head = make("div", "n5-exam-score-head");
    head.append(japanese("span", "n5-exam-score-ja", label), make("span", "n5-exam-score-en", english));
    const letter = make("strong", "n5-exam-grade", gradeLetter || "–");
    if (gradeLetter) letter.dataset.grade = gradeLetter;
    cell.append(head, letter, make("span", "n5-exam-grade-tally", tally.total ? `${tally.correct} / ${tally.total} correct` : "Not sat"));
    return cell;
  }

  function renderReport() {
    const rows = allRows();
    const full = sitting.kind === "full";
    const result = engine.scoreSitting(rows, { sat: Object.keys(sitting.marked) });
    const report = make("article", "n5-exam-report");
    report.setAttribute("aria-labelledby", "n5ExamReportTitle");
    const head = make("header", "n5-exam-report-head");
    const title = make("h1", "n5-exam-report-title");
    title.id = "n5ExamReportTitle";
    title.tabIndex = -1;
    title.append(japanese("span", "", "[成績|せいせき]"), make("span", "", "Score Report"));
    head.append(make("span", "n5-exam-cover-level", "N5"), title,
      make("p", "n5-exam-report-where", full ? `${sitting.paper.title} · Full test` : `${sitting.paper.title} · ${engine.sectionById(sitting.kind).english}`));
    report.append(head);

    if (full) {
      const verdict = make("div", `n5-exam-verdict ${result.passed ? "is-passed" : "is-not-passed"}`);
      verdict.append(
        japanese("strong", "n5-exam-verdict-ja", result.passed ? "[合格|ごうかく]" : "[不合格|ふごうかく]"),
        make("span", "n5-exam-verdict-en", result.passed ? (result.distinction ? "Passed with distinction" : "Passed") : "Not passed")
      );
      const scores = make("section", "n5-exam-scores");
      scores.setAttribute("aria-label", "Scores by scoring section");
      const label = japanese("h2", "n5-exam-table-label", "[得点|とくてん][区分|くぶん][別|べつ][得点|とくてん]");
      scores.append(label,
        scoreCell("[言語|げんご][知識|ちしき]・[読解|どっかい]", "Language knowledge and reading", result.scores?.knowledge ?? null, 120),
        scoreCell("[聴解|ちょうかい]", "Listening", result.scores?.listening ?? null, 60),
        scoreCell("[総合|そうごう][得点|とくてん]", "Total score", result.total, engine.TOTAL_POINTS));
      report.append(verdict, scores);
      if (result.passed) report.append(make("p", "n5-exam-cefr", "CEFR A1 (reading and listening; speaking and writing are not tested)."));
      else if (result.complete) {
        const why = [];
        if (result.total < engine.PASS_TOTAL) why.push(`a total of ${engine.PASS_TOTAL}`);
        if (!result.sectional.knowledge) why.push(`at least ${engine.SCORING.knowledge.minimum} in language knowledge and reading`);
        if (!result.sectional.listening) why.push(`at least ${engine.SCORING.listening.minimum} in listening`);
        report.append(make("p", "n5-exam-cefr", `To pass you need ${why.join(", and ")}.`));
      }
    } else {
      const area = result.areas[sitting.kind === "grammar-reading" ? "grammar" : sitting.kind];
      const tally = sitting.kind === "grammar-reading"
        ? { correct: result.areas.grammar.correct + result.areas.reading.correct, total: result.areas.grammar.total + result.areas.reading.total }
        : area;
      const big = make("p", "n5-exam-section-score");
      big.append(make("strong", "", String(tally.correct)), make("span", "", ` / ${tally.total} correct`));
      report.append(big, make("p", "n5-exam-cefr", "Points out of 180, and pass or fail, come from the full test."));
    }

    const reference = make("section", "n5-exam-reference");
    reference.setAttribute("aria-label", "Reference information");
    reference.append(japanese("h2", "n5-exam-table-label", "[参考|さんこう][情報|じょうほう]"));
    const cells = make("div", "n5-exam-reference-cells");
    cells.append(
      referenceCell("[文字|もじ]・[語彙|ごい]", "Vocabulary", result.reference.vocabulary, result.areas.vocabulary),
      referenceCell("[文法|ぶんぽう]", "Grammar", result.reference.grammar, result.areas.grammar),
      referenceCell("[読解|どっかい]", "Reading", result.reference.reading, result.areas.reading)
    );
    reference.append(cells, make("p", "n5-exam-reference-key", "Ａ: 67% or more correct · Ｂ: 34% to 66% · Ｃ: under 34%"));
    report.append(reference, make("p", "exam-disclaimer", "Skoura's practice test, in the format of the JLPT N5. Not JLPT scores: Skoura converts answers to points with a fixed published rule."));

    const actions = make("div", "n5-exam-report-actions");
    actions.append(
      button("n5ExamDone", "Back to Exam", "button button-secondary", () => leave()),
      button("n5ExamReview", "Review answers", "button exam-button-primary", renderReview)
    );
    report.append(actions);
    reportScroll.replaceChildren(report);
    reportScroll.scrollTop = 0;
    reportFrame.refresh();
  }

  // A listening question in the review: the picture, the script as it was
  // said (M and F as in the official scripts; the narrator unmarked), and
  // the audio again. Practice only: the real test plays each question once.
  const WHO = Object.freeze({ F: "F", F2: "F", M: "M", T: "M" });
  function listeningReview(item) {
    const { question, mondai } = item;
    const parts = [];
    if (mondai === "expression") {
      const picture = root.Pictures?.illustration(question.picture);
      const image = picture && root.Pictures.image(picture, { className: "n5-exam-picture" });
      if (image) {
        const frame = make("div", "n5-exam-picture-frame");
        frame.append(image);
        parts.push(frame);
      }
    }
    const script = make("div", "n5-exam-script");
    script.lang = "ja";
    const line = (who, markup) => {
      const row = make("p", "n5-exam-script-line");
      row.append(make("span", "n5-exam-script-who", who ? `${who}：` : ""), japanese("span", "", markup));
      script.append(row);
    };
    if (mondai === "task" || mondai === "key-point") {
      line("", `${question.intro}${question.prompt}`);
      question.lines.forEach(([who, text]) => line(WHO[who], text));
      line("", question.prompt);
    } else if (mondai === "expression") {
      line("", `${question.intro}${question.prompt}`);
      question.choices.forEach((choice, index) => line(`${WHO[question.speaker]} ${index + 1}`, choice));
    } else {
      line(WHO[question.lines[0][0]], question.lines[0][1]);
      question.choices.forEach((choice, index) => line(`${WHO[question.speaker]} ${index + 1}`, choice));
    }
    parts.push(script);
    if (canListen()) {
      const again = button("", "Listen again", "button button-secondary n5-exam-review-listen", () => {
        const run = ++listenRun;
        root.JapaneseVoice.stop?.();
        const steps = engine.listeningScript(item);
        steps.pop();
        void playSteps(steps, () => run === listenRun && !reportPage.hidden);
      });
      again.setAttribute("aria-label", `Listen again to question ${item.number}`);
      parts.push(again);
    }
    return parts;
  }

  // Every question with the learner's answer, the right one and why.
  function renderReview() {
    const wrap = make("article", "n5-exam-review");
    wrap.setAttribute("aria-labelledby", "n5ExamReviewTitle");
    const title = make("h1", "n5-exam-review-title", "Review answers");
    title.id = "n5ExamReviewTitle";
    title.tabIndex = -1;
    const back = button("n5ExamReviewBack", "Back to Score Report", "button button-secondary", () => {
      stopListening();
      renderReport();
      focus.focus("#n5ExamReview");
    });
    const top = make("div", "n5-exam-review-top");
    top.append(title, back);
    wrap.append(top);
    sitting.order.forEach((sectionId) => {
      const rows = sitting.marked[sectionId] || [];
      const block = make("section", "n5-exam-review-section");
      block.append(japanese("h2", "n5-exam-review-section-title", engine.sectionById(sectionId).title));
      let lastGroup = null;
      rows.forEach(({ item, given, correct }) => {
        // A text is shown once, before its first question.
        if (item.group && item.group !== lastGroup) {
          const groupItems = rows.map((row) => row.item).filter((other) => other.group === item.group);
          block.append(textNode(item.group, groupItems, engine.mondaiById(item.mondai), true));
        }
        lastGroup = item.group;
        const entry = make("div", `n5-exam-review-item ${correct ? "is-right" : "is-wrong"}`);
        const head = make("div", "n5-exam-question-head");
        // A ★ question shows the finished sentence; a gap, its number only.
        const shown = item.mondai === "sentence-order" ? item.question.full : item.question.sentence || item.question.prompt;
        if (item.section === "listening") {
          head.append(make("span", "n5-exam-listen-number", `もんだい${fullWidth(engine.mondaiById(item.mondai).number)} · ${item.number}ばん`));
          entry.append(head, ...listeningReview(item));
        } else {
          head.append(make("span", "n5-exam-number", String(item.number)));
          if (shown) head.append(japanese("p", "n5-exam-sentence", shown));
          entry.append(head);
        }
        const answers = make("ul", "n5-exam-review-choices");
        item.question.choices.forEach((choice, index) => {
          const li = make("li", "n5-exam-review-choice");
          if (index === item.answer) li.classList.add("is-answer");
          if (index === given && !correct) li.classList.add("is-given");
          const text = item.mondai === "orthography" ? Object.assign(make("span", "", choice), { lang: "ja" }) : japanese("span", "", choice);
          li.append(make("span", "n5-exam-choice-number", String(index + 1)), text);
          if (index === item.answer) li.append(make("span", "n5-exam-review-tag", "Answer"));
          else if (index === given) li.append(make("span", "n5-exam-review-tag", "Yours"));
          answers.append(li);
        });
        const verdict = make("p", "n5-exam-review-verdict", correct ? "Right" : given === null ? "Not answered" : "Not right");
        entry.append(answers, verdict, japanese("p", "n5-exam-review-explain", item.question.explain));
        block.append(entry);
      });
      wrap.append(block);
    });
    reportScroll.replaceChildren(wrap);
    reportScroll.scrollTop = 0;
    reportFrame.refresh();
    focus.focus("#n5ExamReviewTitle");
  }

  // ---- Leaving --------------------------------------------------------------------------

  // Leaving mid-section asks nothing: practice answers are simply not kept.
  function leave() {
    leaveWatch.stop();
    stopTicker();
    stopListening();
    const was = sitting?.mode === "certification" ? "#examCertificationAction"
      : sitting ? `[data-exam-start="${sitting.paper.id}:${sitting.kind}"]` : null;
    sitting = null;
    focus.show("setup", { focus: false });
    syncGuard();
    requestAnimationFrame(() => (view.querySelector(was) || document.querySelector("#examTitle"))?.focus());
  }

  function activate() {
    if (focus.state === "setup") renderHome();
  }

  // ---- The certification exam's hooks (certification-controller.js) ----------------

  // certification: { title, index, leaves, loadSection(id), handIn(id, answers),
  // remember(answers), finished(reply), leave(), reportLeave(1, { waiting, done }),
  // endedByLeaving() }. loadSection gives
  // { ok, section: { [mondai]: entries }, endsAt, clips: Map, answers } or
  // { ok: false, message, over }; handIn gives { ok, over } or
  // { ok: false, retry, message }.
  function startCertification(certification) {
    // The rules page ("Before you start") is done with: leaving the sitting
    // or its Score Report goes back to Exam's own tab, not to the rules.
    subpage = null;
    sitting = {
      mode: "certification",
      certification,
      paper: { id: "certification", title: certification.title, sections: {} },
      kind: "full",
      order: engine.SECTIONS.map((section) => section.id),
      index: certification.index || 0,
      phase: "cover",
      answers: {},
      current: null,
      endsAt: 0,
      lowSaid: false,
      marked: {},
      confirming: false,
      clips: new Map(),
      leaveWaiting: false
    };
    // Leaves already used in this sitting (a restart) still count.
    leaveWatch.start(certification.leaves || 0);
    leaveWatch.pause();
    focus.show("practice", { focus: false });
    syncGuard();
    renderCover();
  }

  // A page of the certification flow (rules, result, claim, certificate),
  // shown where the Score Report goes.
  function showPage(node, focusSelector) {
    leaveWatch.stop();
    stopTicker();
    stopListening();
    sitting = null;
    focus.show("summary", { focus: false });
    syncGuard();
    reportScroll.replaceChildren(node);
    reportScroll.scrollTop = 0;
    reportFrame.refresh();
    if (focusSelector) focus.focus(focusSelector);
  }

  function refreshHome() {
    if (focus.state === "setup") renderHome();
  }

  rendererControllers.set("exam", Object.freeze({
    activate,
    start,
    leave,
    startCertification,
    showPage,
    refreshHome,
    // The certification exam's parts (certification-controller.js): a
    // function that gives { soon, progress, card, facts }: Home's last card
    // (more tests to come), the Course Progress card under the tests, the
    // exam's wide card under that, and About the test's card.
    setCertificationParts: (build) => { certificationParts = typeof build === "function" ? build : null; },
    showSubpage,
    closeSubpage,
    showTab: (tab) => setHomeTab(tab),
    helpers: Object.freeze({ make, button, japanese, scrollFrame, icon, withIcon }),
    // Tests: faster pauses, and a stand-in for the clips. Never in the app
    // itself (its preload sets desktop.noTestHooks).
    setPaceForTests: (value) => { if (!root.desktop?.noTestHooks) pace = value; },
    setClipPlayerForTests: (player) => { if (!root.desktop?.noTestHooks) clipPlayer = typeof player === "function" ? player : null; }
  }));
})(window);
