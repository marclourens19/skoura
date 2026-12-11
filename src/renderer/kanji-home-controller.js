// Kanji Home: the levels dashboard, lessons, the lesson quiz and spaced
// reviews. The levels and stages live in shared/kanji-srs.js; this file draws
// them and saves answers into kanjiData.srs through saveKanjiData().
(function kanjiHomeController(root) {
  "use strict";

  const srsApi = root.KanjiSrs;
  const foundation = root.KanjiFoundation;
  const presentation = root.VocabPresentation;
  const mnemonics = root.KanjiMnemonicsData;
  const wordNotes = root.KanjiWordNotes;
  const pictures = root.Pictures;
  const mount = document.querySelector("#kanjiHomeMount");
  const scroll = document.querySelector("#kanjiHomeScroll");
  // Back to Home in the page header, beside the tabs, as Grammar's All units.
  const headerBack = document.querySelector("#kanjiHeaderBack");
  headerBack.addEventListener("click", () => showDashboard());
  const course = srsApi.buildCourse(foundation.ENTRIES);
  const updateScrollbar = createScrollbarController(
    scroll,
    document.querySelector("#kanjiHomeScrollbar"),
    document.querySelector("#kanjiHomeScrollbarThumb"),
    () => !document.querySelector("#kanjiView").hidden && !document.querySelector("#kanjiHomePage").hidden,
    "Kanji Home position"
  );

  // What the Home tab shows: the dashboard, a lesson, a quiz or a summary.
  // Lessons and quizzes live in memory; answers save as each item finishes.
  let view = { screen: "dashboard" };

  // The class that gives an element its item type's colour (kanji-home.css).
  const TYPE_CLASS = Object.freeze({ radical: "is-radical", kanji: "is-kanji", word: "is-word" });

  const srs = () => kanjiData.srs;
  // Preview switch, for trying lessons: with this saved as "1", every
  // lesson is open. Nothing is marked learned. Turn it off from the banner.
  const PREVIEW_KEY = "skoura-kanji-preview-all";
  const previewAll = () => { try { return localStorage.getItem(PREVIEW_KEY) === "1"; } catch { return false; } };
  const unlockOptions = () => ({ unlockAll: previewAll() });
  const now = () => Date.now();

  // ---- Small DOM helpers -------------------------------------------------------

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, text, onClick) {
    const node = make("button", `button ${className}`, text);
    node.type = "button";
    if (onClick) node.addEventListener("click", onClick);
    return node;
  }

  function japanese(tag, className, text) {
    const node = make(tag, className, text);
    node.lang = "ja";
    return node;
  }

  // ---- Listening --------------------------------------------------------------------
  // The app's Japanese voice (renderer/japanese-voice.js), as WaniKani's word
  // audio. A word is said as written, for the dictionary's pitch, except the
  // few the voice would misread from the kanji, which are said from their
  // kana (shared/kanji-word-notes-data.js spokenText). A sentence is said as
  // written, as Grammar's are. Without a voice the buttons aren't drawn.
  const voice = () => root.JapaneseVoice || null;
  const spokenWord = (word) => wordNotes?.spokenText ? wordNotes.spokenText(word, srsApi.visibleWord(word)) : String(word?.kana || "").replace(/～/g, "");
  const writtenMarkup = (markup) => String(markup || "").replace(/\[([^|\]]*)\|[^\]]*\]/g, "$1").replace(/[{}]/g, "");
  const autoplay = () => kanjiData.settings?.autoplayAudio !== false;

  // The voice can turn up after a lesson is drawn (the engine starting); the
  // lesson is drawn again to show its buttons.
  voice()?.onChange?.(() => { if (view.screen === "lesson") render(); });

  function listen(text, label, className = "") {
    const said = String(text || "").trim();
    if (!said) return null;
    return voice()?.button(said, { label: label || said, className: `kh-listen${className ? ` ${className}` : ""}` }) || null;
  }

  function card(className, title, titleId) {
    const section = make("section", `kh-card ${className || ""}`.trim());
    if (title) {
      const heading = make("h2", "kh-card-title", title);
      if (titleId) {
        heading.id = titleId;
        section.setAttribute("aria-labelledby", titleId);
      }
      section.append(heading);
    }
    return section;
  }

  function focusLater(selector) {
    requestAnimationFrame(() => mount.querySelector(selector)?.focus({ preventScroll: false }));
  }

  function plural(count, one, many = `${one}s`) {
    return `${Number(count).toLocaleString("en-GB")} ${count === 1 ? one : many}`;
  }

  function timeLabel(at) {
    const date = new Date(at);
    const today = new Date(now());
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    if (date.toDateString() === today.toDateString()) return `today at ${time}`;
    if (date.toDateString() === tomorrow.toDateString()) return `tomorrow at ${time}`;
    return `${date.toLocaleDateString(undefined, { weekday: "long" })} at ${time}`;
  }

  function itemText(item) {
    return item.type === "word" ? item.text : item.character;
  }

  function itemMeaning(item) {
    if (item.type === "radical") return item.name;
    return item.type === "kanji" ? item.entry.meanings.join(", ") : item.word.meanings.join("; ");
  }

  function itemTile(item, className = "") {
    const tile = make("span", `kh-item-tile ${TYPE_CLASS[item.type]} ${className}`.trim());
    tile.append(japanese("span", "kh-item-tile-text", itemText(item)));
    tile.dataset.length = String(Math.min(4, [...itemText(item)].length));
    return tile;
  }

  function stageState(stage) {
    if (!stage) return "new";
    if (stage >= srsApi.FINISHED) return "finished";
    return stage >= srsApi.KNOWN_STAGE ? "known" : "learning";
  }

  // ---- Dashboard -----------------------------------------------------------------
  // Laid out like WaniKani's dashboard: lessons, reviews and the forecast;
  // level progress and the spread of items across stages; then recent
  // mistakes and accuracy. kanji-home.css places the cards on one grid.

  const TYPE_LABELS = { radical: "Radicals", kanji: "Kanji", word: "Vocabulary" };
  const TYPE_SINGULAR = { radical: "Radical", kanji: "Kanji", word: "Vocabulary" };
  const TYPE_MARKS = { radical: "部", kanji: "字", word: "語" };
  const TYPES = ["radical", "kanji", "word"];

  function renderDashboard() {
    const time = now();
    const lessons = srsApi.todaysLessons(course, srs(), time, unlockOptions());
    const reviews = srsApi.dueReviews(course, srs(), time);
    const level = srsApi.currentLevel(course, srs());
    const page = make("div", "kh-dashboard");
    const status = srsApi.courseStatus(course, srs());
    if (previewAll()) {
      const banner = make("div", "kh-preview-banner");
      banner.append(make("span", "", "Preview: every lesson is unlocked so you can look through them. Nothing is marked learned."),
        button("kh-button-outline", "Turn off preview", () => { try { localStorage.removeItem(PREVIEW_KEY); } catch { /* ignore */ } render(); }));
      page.append(banner);
    }
    if (srs().vacationSince) {
      const banner = make("div", "kh-preview-banner kh-vacation-banner");
      banner.id = "kanjiVacationBanner";
      banner.append(make("span", "", "Vacation mode is on. Every review timer is paused, and lessons wait until you're back."),
        button("kh-button-outline", "End vacation", () => {
          srsApi.endVacation(srs(), now());
          saveKanjiData();
          const toggle = document.querySelector("#kanjiVacation");
          if (toggle) toggle.checked = false;
          render();
        }));
      page.append(banner);
    }
    const seenBefore = srs().levelSeen;
    // Once N5 is learned, the finish line takes over from any level-up.
    if (status.learned && srs().levelSeen && srs().levelSeen < srsApi.currentLevel(course, srs())) srsApi.markLevelSeen(course, srs());
    const levelUp = status.learned ? 0 : srsApi.levelUpWaiting(course, srs());
    if ((!seenBefore && srs().levelSeen) || (status.learned && !learnedSaved)) saveKanjiData();
    learnedSaved = status.learned;
    if (status.allFinished) page.append(makeFinishedCard(status, time));
    else if (!srs().vacationSince) page.append(makeTodayCard(lessons, reviews, time, status));
    if (levelUp) page.append(makeLevelUpCard(levelUp));
    if (status.learned && !status.allFinished) page.append(makeKnownCard(status));
    page.append(
      makeLessonsCard(lessons, status),
      makeReviewsCard(reviews, time, status),
      makeForecastCard(reviews, time),
      makeLevelCard(level),
      makeSpreadCard(),
      makeMistakesCard(time),
      makeAccuracyCard(time)
    );
    mount.replaceChildren(page);
  }

  // ---- Today, level-ups and the finish line --------------------------

  // What to do today in one line: reviews first, then lessons. The Lessons
  // and Reviews cards below hold the buttons. Beside it, the days in a row
  // with a lesson or a review.
  function makeTodayCard(lessons, reviews, time, status) {
    const section = card("kh-today-card");
    section.setAttribute("aria-labelledby", "kanjiTodayTitle");
    const copy = make("div", "kh-today-copy");
    const title = make("h2", "kh-today-title");
    title.id = "kanjiTodayTitle";
    let note = "";
    if (reviews.length && lessons.today.length) {
      title.textContent = `${plural(reviews.length, "review")}, then ${plural(lessons.today.length, "lesson")}`;
      note = "Start with Reviews below, then Lessons, so what you've learned keeps moving up.";
    } else if (reviews.length) {
      title.textContent = `${plural(reviews.length, "review")} to do`;
      if (status.allLearned) note = "Every item has had its lesson. Reviews are all that's left.";
      else note = lessons.available.length ? `You've had today's ${srs().dailyLessons} lessons.` : "New lessons open as these move up.";
    } else if (lessons.today.length) {
      title.textContent = `${plural(lessons.today.length, "lesson")} left today`;
      note = status.isNew
        ? "Start with your first lessons below: a few radicals, then the kanji built from them."
        : "You're caught up on reviews. Start Lessons below when you're ready.";
    } else {
      title.textContent = "All done for today";
      const next = srsApi.forecast(course, srs(), time).next;
      note = next ? `Your next reviews open ${timeLabel(next)}.` : "Nothing is waiting.";
    }
    copy.append(make("span", "kh-headline-kicker", "Today"), title, make("p", "kh-card-note", note));
    section.append(copy, makeStreak(time));
    return section;
  }

  function makeStreak(time) {
    const streak = srsApi.streak(srs(), time);
    const box = make("div", "kh-streak");
    const label = make("p", "kh-streak-label");
    label.append(make("strong", "", String(streak.current)), document.createTextNode(streak.current === 1 ? " day in a row" : " days in a row"));
    const days = make("ol", "kh-streak-days");
    days.setAttribute("aria-label", `Past 7 days: ${streak.week.filter((day) => day.active).length} with a lesson or review`);
    streak.week.forEach((day) => {
      const li = make("li", `kh-streak-day${day.active ? " is-active" : ""}${day.today ? " is-today" : ""}`);
      li.append(make("span", "kh-streak-dot"), make("span", "kh-streak-name", new Date(day.at).toLocaleDateString(undefined, { weekday: "narrow" })));
      li.setAttribute("aria-hidden", "true");
      days.append(li);
    });
    box.append(label, days);
    return box;
  }

  function makeLevelUpCard(level) {
    const rows = srsApi.levelRows(course, srs());
    const row = rows[level - 1];
    const before = rows[level - 2];
    const section = card("kh-levelup-card");
    section.setAttribute("aria-labelledby", "kanjiLevelUpTitle");
    const title = make("h2", "kh-today-title", `Level ${level} is open`);
    title.id = "kanjiLevelUpTitle";
    const copy = make("div", "kh-today-copy");
    copy.append(make("span", "kh-headline-kicker", "Level up"), title,
      make("p", "kh-card-note", `${before.kanjiPassed} of level ${level - 1}'s ${before.kanji.length} kanji have reached Known. Level ${level} brings ${plural(row.kanji.length, "new kanji", "new kanji")}, ${plural(row.radicals.length, "radical")} and ${plural(row.words.length, "word")}.`));
    const actions = make("div", "kh-card-actions");
    const see = button("kh-button-outline", `See level ${level}`, () => { srsApi.markLevelSeen(course, srs()); saveKanjiData(); openLevel(level, "kanji"); });
    const done = button("kh-button-primary", "Got it", () => { srsApi.markLevelSeen(course, srs()); saveKanjiData(); render(); });
    done.id = "kanjiLevelUpDone";
    actions.append(done, see);
    section.append(copy, previewTiles(row.kanji, 12), actions);
    return section;
  }

  function finishedBar(status) {
    const bar = make("div", "kh-finish-bar");
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", `${status.finished} of ${status.total} items finished`);
    const fill = make("span");
    fill.style.width = `${Math.round(status.finished / status.total * 100)}%`;
    bar.append(fill);
    return bar;
  }

  function courseCounts() {
    const count = (type) => course.items.filter((item) => item.type === type).length;
    return `${count("kanji")} kanji, ${count("radical")} radicals and ${count("word")} words`;
  }

  function finishActions() {
    const actions = make("div", "kh-card-actions");
    actions.append(
      button("kh-button-outline", "Practice", () => setKanjiMode("practice")),
      button("kh-button-outline", "Dictionary", () => setKanjiMode("library"))
    );
    return actions;
  }

  // Every item Known: N5 is learned. Reviews carry on until each finishes.
  // The finish-line cards can be minimized to one line; the choice is
  // remembered (kanjiData.home.finishMinimized).
  function finishMinimized() {
    return Boolean(kanjiData.home?.finishMinimized);
  }

  function setFinishMinimized(minimized) {
    kanjiData.home = { ...(kanjiData.home || {}), finishMinimized: minimized };
    saveKanjiData();
    render();
  }

  function minimizeButton(section) {
    const toggle = button("kh-link-button kh-finish-toggle", finishMinimized() ? "Show" : "Minimize", () => setFinishMinimized(!finishMinimized()));
    toggle.id = "kanjiFinishToggle";
    toggle.setAttribute("aria-expanded", String(!finishMinimized()));
    section.append(toggle);
  }

  // One line: the kicker, the title and how far towards Finished.
  function minimizedFinishCard(kicker, titleText, titleId, line) {
    const section = card("kh-finish-card is-minimized");
    section.setAttribute("aria-labelledby", titleId);
    const row = make("div", "kh-finish-line");
    const title = make("h2", "kh-finish-line-title", titleText);
    title.id = titleId;
    row.append(make("span", "kh-headline-kicker", kicker), title, make("span", "kh-finish-line-note", line));
    section.append(row);
    minimizeButton(section);
    return section;
  }

  // N5 learned: every lesson taken and 90% of items Known.
  let learnedSaved = false;
  function makeKnownCard(status) {
    if (finishMinimized()) return minimizedFinishCard("N5 learned", "You've learned the N5 kanji", "kanjiKnownTitle", `${status.finished} of ${status.total} finished`);
    const section = card("kh-finish-card");
    section.setAttribute("aria-labelledby", "kanjiKnownTitle");
    const title = make("h2", "kh-today-title", "You've learned the N5 kanji");
    title.id = "kanjiKnownTitle";
    const copy = make("div", "kh-today-copy");
    copy.append(make("span", "kh-headline-kicker", "N5 learned"), title,
      make("p", "kh-card-note", `${status.known} of ${status.total} items are Known (stage V or above), including ${status.kanjiKnown} of ${status.kanjiTotal} kanji. Keep up your reviews: each item is Finished after its stage VIII review.`));
    const progress = make("p", "kh-finish-progress");
    progress.append(make("strong", "", `${status.finished} of ${status.total}`), document.createTextNode(" finished"));
    section.append(copy, progress, finishedBar(status), finishActions());
    minimizeButton(section);
    return section;
  }

  // Every item Finished: the course is done and nothing is left to review.
  function makeFinishedCard(status, time) {
    if (finishMinimized()) return minimizedFinishCard("Course complete", "N5 kanji finished", "kanjiFinishedTitle", `All ${status.total} items finished`);
    const section = card("kh-finish-card");
    section.setAttribute("aria-labelledby", "kanjiFinishedTitle");
    const title = make("h2", "kh-today-title", "N5 kanji finished");
    title.id = "kanjiFinishedTitle";
    const copy = make("div", "kh-today-copy");
    copy.append(make("span", "kh-headline-kicker", "Course complete"), title,
      make("p", "kh-card-note", `All ${courseCounts()} have passed their last review, so there's nothing left to review. Practice keeps them fresh.`));
    const records = Object.values(srs().items);
    const first = Math.min(...records.map((record) => record.learnedAt).filter(Boolean));
    const reviews = Object.values(srs().log).reduce((sum, row) => sum + row.reviews, 0);
    const stats = make("dl", "kh-finish-stats");
    [
      ["Days", Number.isFinite(first) ? String(Math.max(1, Math.round((time - first) / srsApi.DAY))) : "–"],
      ["Reviews", reviews.toLocaleString("en-GB")],
      ["Items", String(status.total)]
    ].forEach(([label, value]) => {
      const cell = make("div");
      cell.append(make("dt", "", label), make("dd", "", value));
      stats.append(cell);
    });
    section.append(copy, stats, finishActions(),
      make("p", "kh-card-note", "Want something back in reviews? Open it in the Dictionary and choose Resurrect."));
    minimizeButton(section);
    return section;
  }

  function makeHeadline(kicker, title, count, titleId) {
    const head = make("div", "kh-headline");
    if (kicker) head.append(make("span", "kh-headline-kicker", kicker));
    const line = make("div", "kh-headline-line");
    const heading = make("h2", "kh-headline-title", title);
    heading.id = titleId;
    line.append(heading, make("span", "kh-headline-count", String(count)));
    head.append(line);
    return head;
  }

  function arrowButton(className, text, onClick) {
    const node = button(`kh-arrow-button ${className}`, "", onClick);
    node.append(make("span", "", text), arrowIcon());
    return node;
  }

  function arrowIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "study-icon kh-arrow");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M9 5l7 7-7 7");
    svg.append(path);
    return svg;
  }

  // A few of the items a card is about, as coloured tiles.
  function previewTiles(items, limit = 6) {
    const list = make("ul", "kh-preview");
    list.setAttribute("aria-hidden", "true");
    items.slice(0, limit).forEach((item) => {
      const li = make("li");
      li.append(itemTile(item));
      list.append(li);
    });
    if (items.length > limit) list.append(make("li", "kh-preview-more", `+${items.length - limit}`));
    return list;
  }

  function makeLessonsCard(lessons, status) {
    const section = card("kh-door-card kh-lessons-card");
    section.setAttribute("aria-labelledby", "kanjiHomeLessonsTitle");
    section.append(makeHeadline("Today's", "Lessons", lessons.today.length, "kanjiHomeLessonsTitle"));
    let note = "Learn something new.";
    if (srs().vacationSince) note = "Lessons wait until your vacation ends.";
    else if (status.allLearned) note = "You've had a lesson for every item in the course.";
    else if (!lessons.available.length) note = "You've learned everything that's open. Do your reviews to unlock more.";
    else if (!lessons.today.length) note = `You've done today's ${srs().dailyLessons}. Pick more in Advanced, or come back tomorrow.`;
    section.append(make("p", "kh-card-note", note));
    if (lessons.today.length) section.append(previewTiles(lessons.today));
    // Every lesson is done: the card stays, locked, as the course's record.
    if (status.allLearned) {
      section.classList.add("is-locked");
      section.append(lockedBar("All lessons done", "kanjiHomeStartLessons"));
      return section;
    }
    const actions = make("div", "kh-door-actions");
    const start = arrowButton("kh-button-primary", "Start Lessons", () => startLessons(lessonBatch(lessons.today)));
    start.id = "kanjiHomeStartLessons";
    start.disabled = !lessons.today.length;
    const advanced = arrowButton("kh-button-outline", "Advanced", openPicker);
    advanced.id = "kanjiHomeChooseLessons";
    advanced.disabled = !lessons.available.length;
    actions.append(start, advanced);
    section.append(actions);
    return section;
  }

  // The next batch: radicals and kanji first, in teaching order, as WaniKani
  // does unless the learner asks to interleave in the Lesson Picker.
  function lessonBatch(items) {
    return items.slice(0, srs().lessonBatch);
  }

  // A locked door: a disabled bar with a lock where the buttons were.
  function lockedBar(text, id) {
    const bar = button("kh-arrow-button kh-locked-bar", "");
    bar.id = id;
    bar.disabled = true;
    bar.append(make("span", "", text), lockIcon());
    return bar;
  }

  function makeReviewsCard(reviews, time, status) {
    const section = card("kh-door-card kh-reviews-card");
    section.setAttribute("aria-labelledby", "kanjiHomeReviewsTitle");
    section.append(makeHeadline("Waiting for you", "Reviews", reviews.length, "kanjiHomeReviewsTitle"));
    const next = srsApi.forecast(course, srs(), time).next;
    let note = "Reviews bring back what you've learned, just before you'd forget it.";
    if (srs().vacationSince) note = "Paused for your vacation. Your reviews wait exactly where they were.";
    else if (reviews.length) note = "Review these to move them up a stage.";
    else if (next) note = `No reviews right now. The next ones open ${timeLabel(next)}.`;
    section.append(make("p", "kh-card-note", note));
    if (reviews.length) section.append(previewTiles(reviews));
    if (status.allFinished) {
      section.classList.add("is-locked");
      section.querySelector(".kh-card-note").textContent = "Every item is Finished, so no reviews are left. Practice keeps them fresh.";
      section.append(lockedBar("All reviews done", "kanjiHomeStartReviews"));
      return section;
    }
    const actions = make("div", "kh-door-actions");
    const start = arrowButton("kh-button-primary", "Start Reviews", () => startReviews());
    start.id = "kanjiHomeStartReviews";
    start.disabled = !reviews.length;
    actions.append(start);
    section.append(actions);
    return section;
  }

  function makeForecastCard(reviews, time) {
    const section = card("kh-forecast-card", "Review forecast", "kanjiHomeForecastTitle");
    const forecast = srsApi.forecast(course, srs(), time);
    const total = forecast.days.reduce((sum, day) => sum + day.count, 0);
    if (!total) {
      const message = make("p", "kh-forecast-message");
      if (!Object.keys(srs().items).length) message.textContent = "Your review forecast shows here after your first lesson.";
      else if (srs().vacationSince) message.textContent = "Paused while you're on vacation. The forecast comes back when you end it.";
      else if (reviews.length) message.textContent = `Nothing else opens this week. ${plural(reviews.length, "review")} ${reviews.length === 1 ? "is" : "are"} waiting now.`;
      else message.textContent = "Nothing opens for review this week.";
      section.append(message);
      return section;
    }
    const max = Math.max(...forecast.days.map((day) => day.count), 1);
    const list = make("ol", "kh-forecast");
    list.setAttribute("aria-label", "Reviews opening each day this week");
    let running = reviews.length;
    forecast.days.forEach((day, index) => {
      running += day.count;
      const row = make("li", `kh-forecast-row${day.count ? "" : " is-empty"}`);
      const label = index === 0 ? "Today" : index === 1 ? "Tomorrow" : new Date(day.at).toLocaleDateString(undefined, { weekday: "long" });
      const bar = make("span", "kh-forecast-bar");
      const fill = make("span", "kh-forecast-fill");
      fill.style.width = `${Math.round(day.count / max * 100)}%`;
      bar.append(fill);
      row.append(make("span", "kh-forecast-day", label), bar, make("strong", "kh-forecast-count", day.count ? `+${day.count}` : "0"), make("span", "kh-forecast-total", String(running)));
      row.setAttribute("aria-label", `${label}: ${plural(day.count, "review")}, ${running} in total`);
      list.append(row);
    });
    section.append(list);
    return section;
  }

  function makeMistakesCard(time) {
    const section = card("kh-mistakes-card");
    section.setAttribute("aria-labelledby", "kanjiHomeMistakesTitle");
    const title = make("h2", "kh-card-title", "Recent Mistakes");
    title.id = "kanjiHomeMistakesTitle";
    section.append(title, make("p", "kh-card-note", "Items you missed in the past 24 hours. Go over them again here."));
    const items = srsApi.recentMistakes(srs(), time).map((id) => course.byId.get(id)).filter(Boolean);
    const actions = make("div", "kh-mistake-actions");
    const extra = arrowButton("kh-button-outline", "Extra Study", () => startQuiz("extra", items));
    extra.disabled = !items.length;
    const redo = button("kh-button-outline kh-redo-button", "Redo Lessons", () => startLessons(items, { redo: true }));
    redo.disabled = !items.length;
    actions.append(extra, redo);
    section.append(actions);
    if (!items.length) {
      section.append(make("p", "kh-card-foot kh-empty-foot", "You have no recent mistakes."));
      return section;
    }
    const list = make("ul", "kh-mistakes");
    items.forEach((item) => {
      const li = make("li", "kh-mistake");
      li.append(itemTile(item), make("span", "kh-mistake-meaning", itemMeaning(item)));
      list.append(li);
    });
    section.append(list);
    return section;
  }

  // Accuracy over the past week, on a gauge, with the reviews done today and
  // yesterday. Between 75% and 90% right is the sweet spot: hard enough to be
  // learning, easy enough to keep up.
  function makeAccuracyCard(time) {
    const section = card("kh-accuracy-card");
    section.setAttribute("aria-labelledby", "kanjiHomeAccuracyTitle");
    const stats = srsApi.reviewStats(srs(), time);
    const share = stats.week.share;
    const percent = (value) => value === null ? "None yet" : `${Math.round(value * 100)}%`;
    const title = make("h2", "kh-card-title", "Correct reviews");
    title.id = "kanjiHomeAccuracyTitle";
    const body = make("div", "kh-accuracy-body");
    const zone = share === null ? "No reviews yet" : share < .75 ? "Slow down a little" : share <= .9 ? "In the learning zone" : "Ready for more";
    const gauge = make("div", `kh-gauge${share === null ? " is-empty" : share < .75 ? " is-low" : share <= .9 ? " is-zone" : " is-high"}`);
    gauge.append(makeGaugeSvg(share || 0), make("strong", "kh-gauge-value", percent(share)));
    const copy = make("div", "kh-accuracy-copy");
    copy.append(make("span", "kh-gauge-label", zone), make("span", "kh-card-note", `Past 7 days. Previous 7 days: ${percent(stats.previousWeek.share)}`));
    body.append(gauge, copy);
    const foot = make("dl", "kh-card-foot kh-stat-row");
    [["Reviews today", stats.today], ["Yesterday", stats.yesterday]].forEach(([label, value]) => {
      const cell = make("div");
      cell.append(make("dt", "", label), make("dd", "", String(value)));
      foot.append(cell);
    });
    section.append(title, body, foot);
    return section;
  }

  function makeGaugeSvg(share) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 120 66");
    svg.setAttribute("class", "kh-gauge-svg");
    svg.setAttribute("aria-hidden", "true");
    const segments = 15;
    const filled = Math.round(share * segments);
    for (let index = 0; index < segments; index += 1) {
      const angle = Math.PI - (index + .5) / segments * Math.PI;
      const inner = 42;
      const outer = 56;
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", String(60 + Math.cos(angle) * inner));
      line.setAttribute("y1", String(60 - Math.sin(angle) * inner));
      line.setAttribute("x2", String(60 + Math.cos(angle) * outer));
      line.setAttribute("y2", String(60 - Math.sin(angle) * outer));
      line.setAttribute("class", `kh-gauge-tick${index < filled ? " is-filled" : ""}`);
      svg.append(line);
    }
    return svg;
  }

  function makeLevelCard(level) {
    const row = srsApi.levelRows(course, srs())[level - 1];
    const section = card("kh-level-card");
    section.setAttribute("aria-labelledby", "kanjiHomeLevelTitle");
    const head = make("div", "kh-card-head");
    const title = make("h2", "kh-card-title", "Level progress");
    title.id = "kanjiHomeLevelTitle";
    const levelLink = button("kh-link-button", "", () => openLevel(level, "kanji"));
    levelLink.append(make("span", "", `Level ${level}`), arrowIcon());
    levelLink.setAttribute("aria-label", `See all of level ${level}`);
    head.append(title, levelLink);
    section.append(head, make("p", "kh-card-note", "Number of items known (stage V or above) in this level."));
    const boxes = make("div", "kh-type-boxes");
    [["radical", row.radicalsKnown, row.radicals.length], ["kanji", row.kanjiKnown, row.kanji.length], ["word", row.wordsKnown, row.words.length]].forEach(([type, known, total]) => {
      const box = button(`kh-type-box ${TYPE_CLASS[type]}`, "", () => openLevel(level, type));
      box.setAttribute("aria-label", `${TYPE_LABELS[type]}: ${known} of ${total} known. See all level ${level} ${TYPE_LABELS[type].toLowerCase()}`);
      const top = make("span", "kh-type-box-top");
      top.append(japanese("span", "kh-type-mark", TYPE_MARKS[type]), make("span", "kh-type-name", TYPE_LABELS[type]));
      const bottom = make("span", "kh-type-box-bottom");
      const count = make("strong", "", String(known));
      count.append(make("span", "", `/${total}`));
      bottom.append(count, make("span", "kh-type-see", "See all"), arrowIcon());
      box.append(top, bottom);
      boxes.append(box);
    });
    section.append(boxes);
    // Levelling up counts kanji that have reached Known, even if they slipped since.
    const needed = Math.max(0, row.needed - row.kanjiPassed);
    const next = make("p", "kh-level-next");
    if (level >= srsApi.LEVELS.length && row.passed) next.textContent = "You've passed every level. Keep up your reviews.";
    else if (needed) {
      next.append(document.createTextNode("Bring "), make("strong", "", `${needed} more kanji`), document.createTextNode(level < srsApi.LEVELS.length ? " to Known to level up." : " to Known to finish the course."));
    } else next.textContent = "Level up!";
    const bar = make("div", "kh-level-bar");
    bar.setAttribute("aria-hidden", "true");
    for (let index = 0; index < row.needed; index += 1) bar.append(make("span", index < row.kanjiPassed ? "is-filled" : ""));
    section.append(next, bar);
    return section;
  }

  function makeSpreadCard() {
    const section = card("kh-spread-card", "Items by stage", "kanjiHomeSpreadTitle");
    const counts = Array.from({ length: srsApi.FINISHED }, () => ({ radical: 0, kanji: 0, word: 0 }));
    course.items.forEach((item) => {
      const stage = srsApi.stageOf(srs(), item.id);
      if (stage && stage < srsApi.FINISHED) counts[stage][item.type] += 1;
    });
    const totals = counts.slice(1).map((row) => row.radical + row.kanji + row.word);
    // The axis counts in round steps: 10, 20, 30, 40 rather than 8, 15, 23.
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((size) => size * 4 >= Math.max(...totals)) || Math.ceil(Math.max(...totals) / 4);
    const top = Math.max(4, step * 4);
    const chart = make("div", "kh-spread");
    chart.setAttribute("role", "img");
    chart.setAttribute("aria-label", totals.map((total, index) => `stage ${srsApi.STAGE_NUMERALS[index + 1]}: ${total}`).join(", "));
    const axis = make("div", "kh-spread-axis");
    axis.setAttribute("aria-hidden", "true");
    [top, step * 3, step * 2, step].forEach((value) => {
      const label = make("span", "", String(value));
      label.style.top = `${(1 - value / top) * 100}%`;
      axis.append(label);
    });
    const plot = make("div", "kh-spread-plot");
    for (let stage = 1; stage < srsApi.FINISHED; stage += 1) {
      const column = make("div", "kh-spread-column");
      const stack = make("div", "kh-spread-stack");
      TYPES.forEach((type) => {
        const count = counts[stage][type];
        if (!count) return;
        const part = make("span", `kh-spread-part ${TYPE_CLASS[type]}`);
        part.style.height = `${count / top * 100}%`;
        part.title = `${count} ${TYPE_LABELS[type].toLowerCase()} at stage ${srsApi.STAGE_NUMERALS[stage]}`;
        stack.append(part);
      });
      column.append(stack);
      plot.append(column);
    }
    const labels = make("div", "kh-spread-labels");
    labels.setAttribute("aria-hidden", "true");
    for (let stage = 1; stage < srsApi.FINISHED; stage += 1) labels.append(make("span", "", srsApi.STAGE_NUMERALS[stage]));
    const groups = make("div", "kh-spread-groups");
    groups.setAttribute("aria-hidden", "true");
    srsApi.GROUPS.filter((group) => group.id !== "finished").forEach((group) => {
      const node = make("span", "kh-spread-group", group.label);
      node.style.gridColumn = `span ${group.stages.length}`;
      groups.append(node);
    });
    chart.append(axis, plot, make("span"), labels, make("span"), groups);
    const legend = make("ul", "kh-legend");
    TYPES.forEach((type) => {
      const li = make("li", `kh-legend-item ${TYPE_CLASS[type]}`);
      li.append(make("span", "kh-legend-swatch"), make("span", "", TYPE_LABELS[type]));
      legend.append(li);
    });
    section.append(chart, legend);
    const finished = counts.length && course.items.filter((item) => srsApi.stageOf(srs(), item.id) >= srsApi.FINISHED).length;
    if (finished) section.append(make("p", "kh-card-note", `${plural(finished, "item")} finished, with no more reviews.`));
    return section;
  }

  // ---- A level's items ("See All") -----------------------------------------------
  // Laid out like a Grammar unit page: a header with the level's progress,
  // then one tile per item. Locked tiles are grey and say what opens them.

  function itemStatus(item) {
    const stage = srsApi.stageOf(srs(), item.id);
    if (stage >= srsApi.FINISHED) return { state: "finished", label: "Finished" };
    if (stage) return { state: stageState(stage), label: srsApi.stageName(stage) };
    if (srsApi.isUnlocked(item, srs(), srsApi.currentLevel(course, srs()), unlockOptions())) return { state: "lesson", label: "Ready to learn" };
    return { state: "locked", label: "Locked" };
  }

  // What opens a locked item: its level, its radicals or its kanji.
  function lockLine(item) {
    const level = srsApi.currentLevel(course, srs());
    if (item.level > level) return `Reach level ${item.level} to unlock`;
    const needs = (item.type === "kanji" ? item.radicalIds : item.kanjiIds || [])
      .filter((id) => srsApi.stageOf(srs(), id) < srsApi.KNOWN_STAGE)
      .map((id) => course.byId.get(id))
      .filter(Boolean);
    if (!needs.length) return "Locked";
    const kind = item.type === "kanji" ? (needs.length === 1 ? "radical" : "radicals") : "kanji";
    return `Know the ${kind} ${needs.map(itemText).join(" ")} to unlock`;
  }

  function lockIcon() {
    const svg = arrowIcon();
    svg.querySelector("path").setAttribute("d", "M8 11V8a4 4 0 0 1 8 0v3M6.5 11h11v9h-11z");
    svg.setAttribute("class", "study-icon kh-lock");
    return svg;
  }

  function itemDescription(item) {
    if (item.type === "radical") return `In ${item.kanji.length === 1 ? "1 course kanji" : `${item.kanji.length} course kanji`}: ${item.kanji.slice(0, 6).join(" ")}${item.kanji.length > 6 ? " …" : ""}`;
    if (item.type === "kanji") return [...item.entry.onReadings, ...item.entry.kunReadings].join("、");
    return item.word.kana;
  }

  function openLevel(level, type) {
    view = { screen: "level", level, type };
    render();
    focusLater("#kanjiLevelTitle");
  }

  function renderLevel() {
    const { level, type } = view;
    const row = srsApi.levelRows(course, srs())[level - 1];
    const items = type === "radical" ? row.radicals : type === "kanji" ? row.kanji : row.words;
    const known = items.filter((item) => srsApi.stageOf(srs(), item.id) >= srsApi.KNOWN_STAGE).length;
    const page = make("section", "kh-level-page");
    page.setAttribute("aria-labelledby", "kanjiLevelTitle");

    const header = make("header", "kh-level-header");
    const copy = make("div", "kh-level-header-copy");
    const title = make("h2", "kh-level-header-title", `${TYPE_LABELS[type]}`);
    title.id = "kanjiLevelTitle";
    title.tabIndex = -1;
    copy.append(make("span", "kh-level-pill", `Level ${level}`), title,
      make("p", "kh-level-header-description", type === "radical"
        ? "The building blocks of this level's kanji."
        : type === "kanji" ? "Each kanji opens once you know its radicals." : "Each word opens once you know its kanji."));
    const meter = make("div", `kh-level-meter${known === items.length && items.length ? " is-done" : ""}`);
    meter.append(make("span", "kh-level-meter-label", `${known} of ${items.length} known`));
    const bar = make("div", "kh-level-meter-bar");
    bar.setAttribute("aria-hidden", "true");
    const fill = make("span");
    fill.style.width = `${items.length ? Math.round(known / items.length * 100) : 0}%`;
    bar.append(fill);
    meter.append(bar);
    header.append(copy, meter);

    const switches = make("div", "kh-level-switches");
    const levels = make("div", "kh-segmented");
    levels.setAttribute("role", "group");
    levels.setAttribute("aria-label", "Level");
    srsApi.LEVELS.forEach((_, index) => {
      const option = button("kh-segment", `Level ${index + 1}`, () => openLevel(index + 1, type));
      option.setAttribute("aria-pressed", String(index + 1 === level));
      levels.append(option);
    });
    const types = make("div", "kh-segmented");
    types.setAttribute("role", "group");
    types.setAttribute("aria-label", "Item type");
    TYPES.forEach((option) => {
      const node = button(`kh-segment ${TYPE_CLASS[option]}`, TYPE_LABELS[option], () => openLevel(level, option));
      node.setAttribute("aria-pressed", String(option === type));
      types.append(node);
    });
    switches.append(levels, types);

    const grid = make("ol", `kh-tiles ${TYPE_CLASS[type]}`);
    grid.setAttribute("aria-labelledby", "kanjiLevelTitle");
    items.forEach((item, index) => grid.append(makeItemTile(item, index + 1)));
    page.append(header, switches, grid);
    mount.replaceChildren(page);
  }

  // One item on its level page: a tinted band with the glyph, then what it
  // means and where it stands. Locked items are grey and say what opens them.
  function makeItemTile(item, number) {
    const status = itemStatus(item);
    const li = make("li", "kh-tile-item");
    const tile = make("article", `kh-tile ${TYPE_CLASS[item.type]} is-${status.state}`);
    const titleId = `kanjiTile-${item.id}`;
    tile.setAttribute("aria-labelledby", titleId);
    const top = make("div", "kh-tile-top");
    const meta = make("div", "kh-tile-meta");
    meta.append(make("span", "kh-tile-number", String(number)));
    if (status.state === "lesson") meta.append(make("span", "kh-tile-pill", "Up next"));
    else if (status.state !== "locked") meta.append(make("span", "kh-tile-stage", status.label));
    const glyph = japanese("span", "kh-tile-glyph", itemText(item));
    glyph.dataset.length = String(Math.min(5, [...itemText(item)].length));
    top.append(meta, glyph);

    const body = make("div", "kh-tile-body");
    const title = make("h3", "kh-tile-title", itemMeaning(item).split(/[;,]/)[0]);
    title.id = titleId;
    body.append(title);
    if (status.state !== "locked") body.append(japanese("p", "kh-tile-description", itemDescription(item)));
    const foot = make("div", "kh-tile-foot");
    if (status.state === "locked") {
      tile.setAttribute("aria-disabled", "true");
      const line = make("span", "kh-lock-line");
      line.append(lockIcon(), make("span", "", lockLine(item)));
      foot.append(line);
    } else if (status.state === "lesson") {
      const learn = button("kh-text-button kh-tile-learn", "", () => startLessons([item]));
      learn.append(make("span", "", "Learn"), arrowIcon());
      learn.setAttribute("aria-describedby", titleId);
      foot.append(make("span", "kh-tile-status", "Not learned yet"), learn);
    } else {
      const record = srs().items[item.id];
      const next = record?.dueAt ? (record.dueAt <= now() ? "Review now" : `Next review ${timeLabel(record.dueAt)}`) : "No more reviews";
      foot.append(make("span", `kh-tile-status is-${status.state}`, next));
    }
    body.append(foot);
    tile.append(top, body);
    li.append(tile);
    return li;
  }

  // ---- Choosing lessons ("Advanced") -------------------------------------------
  // Every item ready for a lesson, by level and type, to pick from; or the
  // next batch in teaching order. Radicals, kanji and words can be mixed.

  function openPicker() {
    view = { screen: "picker", selected: new Set(), interleave: Boolean(view.interleave) };
    render();
    focusLater("#kanjiPickerTitle");
  }

  function renderPicker() {
    const available = srsApi.availableLessons(course, srs(), unlockOptions());
    const page = make("div", "kh-session kh-picker");
    const head = make("div", "kh-picker-head");
    const copy = make("div", "kh-today-copy");
    const title = make("h2", "kh-today-title kh-picker-title", "Choose your lessons");
    title.id = "kanjiPickerTitle";
    title.tabIndex = -1;
    copy.append(make("span", "kh-headline-kicker", "Advanced"), title,
      make("p", "kh-card-note", `Pick the items you want to learn next, or take the next ${srs().lessonBatch} in teaching order.`));
    const all = button("kh-link-button", "Select all", () => {
      const every = available.every((item) => view.selected.has(item.id));
      available.forEach((item) => (every ? view.selected.delete(item.id) : view.selected.add(item.id)));
      update();
    });
    head.append(copy, all);
    page.append(head);

    const groupToggles = [];
    const levels = [...new Set(available.map((item) => item.level))];
    levels.forEach((level) => {
      const section = make("section", "kh-card kh-picker-level");
      const levelItems = available.filter((item) => item.level === level);
      const levelHead = make("div", "kh-card-head");
      const heading = make("h3", "kh-picker-level-title", `Level ${level}`);
      const levelAll = button("kh-link-button", "Select all", () => toggleGroup(levelItems));
      levelAll.setAttribute("aria-label", `Select all of level ${level}`);
      groupToggles.push([levelAll, levelItems]);
      levelHead.append(heading, levelAll);
      section.append(levelHead);
      TYPES.forEach((type) => {
        const items = levelItems.filter((item) => item.type === type);
        if (!items.length) return;
        const group = make("div", "kh-picker-group");
        const groupHead = make("div", "kh-picker-group-head");
        const typeAll = button("kh-link-button", "Select all", () => toggleGroup(items));
        typeAll.setAttribute("aria-label", `Select all level ${level} ${TYPE_LABELS[type].toLowerCase()}`);
        groupToggles.push([typeAll, items]);
        groupHead.append(make("h4", "kh-picker-group-title", TYPE_LABELS[type]), typeAll);
        const grid = make("div", "kh-picker-grid");
        grid.setAttribute("role", "group");
        grid.setAttribute("aria-label", `Level ${level} ${TYPE_LABELS[type].toLowerCase()}`);
        items.forEach((item) => {
          const option = make("button", `kh-picker-option ${TYPE_CLASS[type]}`);
          option.type = "button";
          option.dataset.itemId = item.id;
          option.append(japanese("span", "kh-picker-option-text", itemText(item)));
          option.dataset.length = String(Math.min(4, [...itemText(item)].length));
          option.title = itemMeaning(item);
          option.setAttribute("aria-label", `${itemText(item)}, ${itemMeaning(item)}`);
          option.addEventListener("click", () => {
            if (view.selected.has(item.id)) view.selected.delete(item.id);
            else view.selected.add(item.id);
            update();
          });
          grid.append(option);
        });
        group.append(groupHead, grid);
        section.append(group);
      });
      page.append(section);
    });

    const footer = make("div", "kh-card kh-picker-footer");
    const check = make("label", "kh-check");
    const box = make("input");
    box.type = "checkbox";
    box.id = "kanjiPickerInterleave";
    box.checked = view.interleave;
    box.addEventListener("change", () => { view.interleave = box.checked; });
    check.append(box, make("span", "", "Mix radicals, kanji and words"));
    const nextCount = Math.min(srs().lessonBatch, available.length);
    const nextLabel = nextCount === 1 ? "Start the next lesson" : `Start the next ${nextCount}`;
    const start = arrowButton("kh-button-primary kh-batch-button", nextLabel, () => {
      const chosen = view.selected.size ? available.filter((item) => view.selected.has(item.id)) : lessonBatch(available);
      startLessons(view.interleave ? interleave(chosen) : chosen);
    });
    start.id = "kanjiPickerStart";
    footer.append(check, start);
    page.append(footer);
    mount.replaceChildren(page);

    function toggleGroup(items) {
      const every = items.every((item) => view.selected.has(item.id));
      items.forEach((item) => (every ? view.selected.delete(item.id) : view.selected.add(item.id)));
      update();
    }

    function update() {
      page.querySelectorAll(".kh-picker-option").forEach((option) => option.setAttribute("aria-pressed", String(view.selected.has(option.dataset.itemId))));
      const label = start.querySelector("span");
      label.textContent = view.selected.size ? `Start ${plural(view.selected.size, "lesson")}` : nextLabel;
      all.textContent = available.length && available.every((item) => view.selected.has(item.id)) ? "Clear all" : "Select all";
      groupToggles.forEach(([toggle, items]) => { toggle.textContent = items.every((item) => view.selected.has(item.id)) ? "Clear all" : "Select all"; });
    }
    update();
  }

  // Mix the types so radicals, kanji and words alternate.
  function interleave(items) {
    const queues = TYPES.map((type) => items.filter((item) => item.type === type));
    const mixed = [];
    while (queues.some((queue) => queue.length)) queues.forEach((queue) => { if (queue.length) mixed.push(queue.shift()); });
    return mixed;
  }

  // ---- Lessons ----------------------------------------------------------------------

  function startLessons(items, { redo = false } = {}) {
    if (!items.length) return;
    // The next lesson after a level opens means it has been seen: its
    // level-up card has done its job.
    if (!redo && srs().levelSeen && srs().levelSeen < srsApi.currentLevel(course, srs())) {
      srsApi.markLevelSeen(course, srs());
      saveKanjiData();
    }
    view = { screen: "lesson", items, index: 0, tab: 0, redo, openedAt: now() };
    render();
    focusLater("#kanjiLessonTitle");
  }

  function chevronIcon(direction = "left") {
    const svg = arrowIcon();
    if (direction === "left") svg.style.transform = "scaleX(-1)";
    return svg;
  }

  // The bar above a lesson or quiz, as in Grammar lessons: back to Home, a
  // level pill, the title, and an action on the right.
  function sessionBar(title, { level = 0, extra = null, endLabel = "" } = {}) {
    const bar = make("div", "kh-session-bar");
    const back = make("button", "kh-icon-button");
    back.type = "button";
    back.id = "kanjiHomeBack";
    back.setAttribute("aria-label", "Back to Home");
    back.append(chevronIcon("left"));
    back.addEventListener("click", showDashboard);
    const copy = make("div", "kh-session-title");
    if (level) copy.append(make("span", "kh-level-pill", `Level ${level}`));
    copy.append(make("strong", "", title));
    bar.append(back, copy);
    if (extra) bar.append(extra);
    if (endLabel) {
      const end = button("kh-button-outline kh-end-button", endLabel, showDashboard);
      end.id = "kanjiLessonEnd";
      bar.append(end);
    }
    return bar;
  }

  // ---- What a lesson teaches about each item, in WaniKani's tabs ---------------

  function itemReading(item) {
    if (item.type === "radical") return "";
    if (item.type === "kanji") return mnemonics.kanjiMnemonic(item.character)?.reading || [...item.entry.onReadings, ...item.entry.kunReadings][0] || "";
    return item.word.kana;
  }

  // Each lesson tab, with the learner's own synonyms and notes added: synonyms
  // and the meaning note on the Name or Meaning tab, the reading note on the
  // Reading tab.
  function itemTabs(item) {
    return lessonTabs(item).map((tab) => {
      const parts = tab.id === "name" || tab.id === "meaning" ? ["synonyms", "meaningNote"] : tab.id === "reading" ? ["readingNote"] : null;
      if (!parts) return tab;
      return { ...tab, build: () => [...[tab.build()].flat(), lessonSection(parts[0] === "synonyms" ? "Your synonyms and notes" : "Your reading note", makeUserNotes(item, { parts }))] };
    });
  }

  function lessonTabs(item) {
    if (item.type === "radical") {
      return [
        { id: "name", label: "Name", build: () => radicalNameSection(item) },
        { id: "examples", label: "Examples", build: () => radicalExamplesSection(item) }
      ];
    }
    if (item.type === "kanji") {
      return [
        { id: "radicals", label: "Radicals", build: () => kanjiRadicalsSection(item) },
        { id: "meaning", label: "Meaning", build: () => meaningSection(item) },
        { id: "reading", label: "Reading", build: () => kanjiReadingSection(item) },
        { id: "vocabulary", label: "Vocabulary", build: () => kanjiVocabularySection(item) },
        { id: "strokes", label: "Stroke order", build: () => strokeOrderSection([item.character]) }
      ];
    }
    return [
      { id: "meaning", label: "Meaning", build: () => meaningSection(item) },
      { id: "reading", label: "Reading", build: () => wordReadingSection(item) },
      { id: "kanji", label: "Kanji", build: () => wordKanjiSection(item) },
      { id: "context", label: "Context", build: () => contextSection(item) },
      { id: "strokes", label: "Stroke order", build: () => strokeOrderSection(item.kanjiIds.map((id) => course.byId.get(id)?.character).filter(Boolean)) }
    ];
  }

  // ---- Stroke order -----------------------------------------------------------------
  // KanjiVG's strokes (shared/kanji-strokes-data.js): a large diagram with each
  // stroke numbered, which Play draws one stroke at a time, then a strip with
  // one box per stroke: the strokes so far, the new one in colour and a dot
  // where it starts. A word shows each of its course kanji.
  const strokesData = () => root.KanjiStrokes || null;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const reducedMotion = () => Boolean(root.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  function svgNode(tag, attributes = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, String(value)));
    return node;
  }

  // The 109 × 109 box with its dashed centre lines, as on practice paper.
  function strokeBox(className, label) {
    const size = strokesData().SIZE;
    const svg = svgNode("svg", { viewBox: `0 0 ${size} ${size}`, class: className, role: "img", "aria-label": label });
    const middle = size / 2;
    svg.append(svgNode("line", { x1: middle, y1: 2, x2: middle, y2: size - 2, class: "kh-stroke-guide" }),
      svgNode("line", { x1: 2, y1: middle, x2: size - 2, y2: middle, class: "kh-stroke-guide" }));
    return svg;
  }

  const strokeStart = (d) => (String(d).match(/^M\s*([\d.-]+)[ ,]+([\d.-]+)/) || []).slice(1, 3).map(Number);

  function strokeDiagram(character, data) {
    const wrap = make("div", "kh-stroke-main");
    const svg = strokeBox("kh-stroke-svg", `${character}, ${plural(data.strokes.length, "stroke")}, numbered in writing order`);
    const paths = data.strokes.map((d) => svgNode("path", { d, class: "kh-stroke-path", pathLength: 1 }));
    svg.append(...paths);
    data.numbers.forEach(([x, y], index) => {
      const number = svgNode("text", { x, y, class: "kh-stroke-number" });
      number.textContent = String(index + 1);
      svg.append(number);
    });
    let running = [];
    const stop = () => { running.forEach((animation) => animation.cancel()); running = []; };
    const play = button("kh-button-outline kh-stroke-play", "Play", () => {
      stop();
      if (reducedMotion() || typeof paths[0]?.animate !== "function") return;
      play.textContent = "Replay";
      const each = 520, gap = 160;
      paths.forEach((path, index) => {
        const animation = path.animate([{ strokeDashoffset: 1.1 }, { strokeDashoffset: 0 }], { duration: each, delay: index * (each + gap), easing: "ease-in-out", fill: "backwards" });
        running.push(animation);
      });
    });
    play.setAttribute("aria-label", `Play the stroke order of ${character}`);
    if (reducedMotion()) play.hidden = true;
    wrap.append(svg, play);
    return wrap;
  }

  function strokeSteps(character, data) {
    const list = make("ol", "kh-stroke-steps");
    list.setAttribute("aria-label", `${character} stroke by stroke`);
    data.strokes.forEach((d, index) => {
      const li = make("li", "kh-stroke-step");
      const svg = strokeBox("kh-stroke-step-svg", `Stroke ${index + 1}`);
      data.strokes.forEach((other, position) => {
        if (position > index) return;
        svg.append(svgNode("path", { d: other, class: position === index ? "kh-stroke-path is-current" : "kh-stroke-path is-done" }));
      });
      const [x, y] = strokeStart(d);
      if (Number.isFinite(x) && Number.isFinite(y)) svg.append(svgNode("circle", { cx: x, cy: y, r: 4.5, class: "kh-stroke-start" }));
      li.append(svg, make("span", "kh-stroke-step-number", String(index + 1)));
      list.append(li);
    });
    return list;
  }

  function strokeOrderSection(characters) {
    const shown = characters.filter((character) => strokesData()?.forCharacter(character));
    if (!shown.length) return lessonSection("Stroke order", paragraph("Stroke order isn't available for this item."));
    const sections = shown.map((character) => {
      const data = strokesData().forCharacter(character);
      const head = make("div", "kh-stroke-head");
      // With several kanji the section title names each, so the line under it
      // gives just the count.
      if (shown.length === 1) head.append(japanese("span", "kh-stroke-kanji", character));
      head.append(make("span", "kh-stroke-count", plural(data.strokes.length, "stroke")));
      const block = make("div", "kh-stroke-order");
      block.dataset.character = character;
      block.append(strokeDiagram(character, data), strokeSteps(character, data));
      return lessonSection(shown.length > 1 ? `Stroke order: ${character}` : "Stroke order", head, block);
    });
    sections[sections.length - 1].append(make("p", "kh-stroke-credit", `Stroke diagrams from ${strokesData().SOURCE} (${strokesData().LICENCE}). Each box adds one stroke; the dot shows where it starts.`));
    return sections;
  }

  function lessonSection(title, ...children) {
    const section = make("section", "kh-lesson-section");
    section.append(make("h3", "kh-lesson-section-title", title), ...children.filter(Boolean));
    return section;
  }

  function paragraph(...parts) {
    const node = make("p", "kh-lesson-text");
    parts.forEach((part) => node.append(typeof part === "string" ? document.createTextNode(part) : part));
    return node;
  }

  function highlight(text, item) {
    return make("mark", `kh-highlight ${TYPE_CLASS[item.type]}`, text);
  }

  // A mnemonic with its radicals, kanji meanings and readings highlighted.
  const MNEMONIC_CLASSES = { r: "kh-highlight is-radical", k: "kh-highlight is-kanji", rd: "kh-highlight is-reading" };
  function mnemonicText(text) {
    const node = make("p", "kh-lesson-text kh-mnemonic");
    mnemonics.parse(text).forEach((part) => node.append(part.kind ? make("mark", MNEMONIC_CLASSES[part.kind], part.text) : document.createTextNode(part.text)));
    return node;
  }

  function radicalNameSection(item) {
    const story = mnemonics.radicalMnemonic(item.character);
    return [
      lessonSection("Name",
        paragraph("This radical is called ", highlight(item.name, item), ". Radicals are the building blocks of kanji: learn their names and new kanji become a few familiar parts."),
        paragraph("Here a radical is any part we name for the stories, and the stories are there to help you remember, not to tell the kanji's history. Dictionaries use the word for one main part of each kanji."),
        paragraph("Reviews ask for the name only. Radicals have no reading.")),
      story ? lessonSection("Mnemonic", mnemonicText(story)) : null
    ];
  }

  function radicalExamplesSection(item) {
    const kanji = item.kanji.map((character) => course.byId.get(srsApi.kanjiItemId(character))).filter(Boolean);
    return lessonSection("Kanji examples",
      paragraph(`Here are the course kanji that use `, make("strong", "", item.name), ". Can you see where it fits in each one?"),
      makePartList(kanji));
  }

  function kanjiRadicalsSection(item) {
    const parts = item.radicalIds.map((id) => course.byId.get(id)).filter(Boolean);
    const sum = make("div", "kh-sum");
    parts.forEach((part, index) => {
      if (index) sum.append(make("span", "kh-sum-sign", "+"));
      sum.append(makePart(part));
    });
    sum.append(make("span", "kh-sum-sign", "="), makePart(item));
    const lookAlikes = lookAlikeKanji(item);
    return [
      lessonSection("Radical combination",
        paragraph(parts.length === 1 && parts[0].character === item.character
          ? "This kanji is a radical of its own, so you already know its shape."
          : "This kanji is made of these radicals. Look for each one in it."),
        sum,
        mnemonics.shapeNote?.(item.character) ? paragraph(make("strong", "", "In this kanji: "), mnemonics.shapeNote(item.character)) : null),
      lookAlikes.length ? lessonSection("Look-alike kanji",
        paragraph("These course kanji share a part with this one. Notice what makes each different."),
        makePartList(lookAlikes)) : null
    ];
  }

  // Course kanji that share one of this kanji's less common radicals. The
  // simplest strokes are in almost everything, so they don't count.
  const COMMON_PARTS = new Set(["一", "口", "ノ", "丶", "｜", "二", "十", "亠", "八", "丷"]);
  function lookAlikeKanji(item) {
    const parts = item.radicalIds.filter((id) => !COMMON_PARTS.has(course.byId.get(id)?.character));
    if (!parts.length) return [];
    return course.items
      .filter((other) => other.type === "kanji" && other.id !== item.id && other.radicalIds.some((id) => parts.includes(id)))
      .sort((left, right) => left.level - right.level || left.order - right.order)
      .slice(0, 6);
  }

  function meaningSection(item) {
    const meanings = item.type === "kanji" ? item.entry.meanings : item.word.meanings;
    const list = make("div", "kh-meaning-list");
    meanings.forEach((meaning, index) => list.append(make("span", index ? "kh-meaning is-alt" : "kh-meaning", meaning)));
    const nodes = [paragraph(meanings.length > 1 ? "Reviews accept any of these meanings." : "This is the meaning reviews ask for."), list];
    const usage = item.type === "word" ? wordNotes?.usageOf?.(item.word.id) : null;
    if (item.type === "word" && item.word.partOfSpeech) nodes.push(paragraph("Word type: ", make("strong", "", item.word.partOfSpeech), usage ? ` (${usage.group})` : ""));
    // One pattern showing the particles the word goes with.
    if (usage?.pattern) nodes.push(paragraph("Pattern: ", japanese("strong", "", usage.pattern), `, ${usage.english}.`));
    const story = item.type === "kanji" ? mnemonics.kanjiMnemonic(item.character)?.meaning : "";
    const note = item.type === "word" ? noteFor(item) : null;
    return [
      lessonSection(meanings.length > 1 ? "Meanings" : "Meaning", ...nodes),
      story ? lessonSection("Mnemonic", mnemonicText(story)) : null,
      note ? lessonSection("Meaning explanation", paragraph(note.meaning)) : null
    ];
  }

  // With listen, each of a word's readings has its own listen button.
  // The word's own reading is said as the word is (spokenWord); another
  // reading, such as にっぽん for 日本, from its kana.
  function readingGroup(label, values, { listen: withListen = false, word = null } = {}) {
    const group = make("div", "kh-reading-group");
    group.append(make("span", "kh-reading-label", label));
    const list = make("div", "kh-reading-values");
    if (values.length) values.forEach((value) => {
      list.append(japanese("span", "kh-reading", value));
      const say = withListen ? listen(word && value === word.kana ? spokenWord(word) : value.replace(/～/g, ""), value) : null;
      if (say) list.append(say);
    });
    else list.append(make("span", "kh-reading-none", "None taught"));
    group.append(list);
    return group;
  }

  function kanjiReadingSection(item) {
    const readings = make("div", "kh-readings");
    readings.append(readingGroup("On'yomi", item.entry.onReadings), readingGroup("Kun'yomi", item.entry.kunReadings));
    const story = mnemonics.kanjiMnemonic(item.character);
    const uses = readingUses(item);
    return [
      lessonSection("Readings",
        readings,
        paragraph(make("strong", "", "On'yomi"), ` came from Chinese. You'll mostly hear it when the kanji joins other kanji in a word, like ${exampleFor(uses, "On'yomi", "学生 (がくせい)")}. `,
          make("strong", "", "Kun'yomi"), ` is the Japanese reading, used when the kanji stands alone or has kana after it, like ${exampleFor(uses, "Kun'yomi", "学ぶ (まなぶ)")}.`),
        paragraph(`Reviews ask for its ${srsApi.readingKind(item) === "on" ? "on'yomi" : "kun'yomi"}, the kind this lesson teaches. Type romaji (like "nichi") and it turns into kana.`),
        paragraph(...readingScope(item))),
      uses.length ? lessonSection("Readings in your words", makeReadingUses(uses)) : null,
      story ? lessonSection("Reading mnemonic",
        paragraph("This one is for ", japanese("strong", "", story.reading), ", the reading your N5 words use most. The English is only a reminder: say the kana."),
        mnemonicText(story.readingMnemonic)) : null
    ];
  }

  // What the reading lists are: the course's readings, kun'yomi without the
  // kana that follows them (見 is み in 見る), when a word shows one.
  function readingScope(item) {
    const parts = ["These are the readings this course uses; dictionaries list a few more."];
    const kana = (value) => String(value || "").replace(/[ァ-ヶ]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) - 0x60));
    for (const word of item.entry.words) {
      const text = word.expression || "";
      const tail = text.startsWith(item.character) ? text.slice(item.character.length) : "";
      if (!/^[ぁ-ゖ]+$/.test(tail)) continue;
      const stem = item.entry.kunReadings.find((reading) => kana(word.kana) === kana(reading) + tail);
      if (!stem) continue;
      parts.push(" A kun'yomi is shown without the kana after it: in ", japanese("strong", "", text), `, ${item.character} is `, japanese("strong", "", stem), ".");
      break;
    }
    return parts;
  }

  // Which reading each course word uses (kanji-word-notes-data.js picks it).
  function readingUses(item) {
    return item.entry.words.slice(0, item.entry.lessonWords || 6).map((word) => {
      const match = wordNotes?.readingIn?.(word, item.character, (character) => foundation?.entryByCharacter(character));
      return match ? { word, reading: match.reading, kind: match.kind } : null;
    }).filter(Boolean);
  }

  // A course word using this kind of reading, as "午前 (ごぜん)", or a
  // general example when the kanji has none.
  // For kun'yomi it prefers a word where the kanji stands alone or has only
  // kana after it, which is what the explanation describes.
  function exampleFor(uses, kind, fallback) {
    const kanjiCount = (row) => (srsApi.visibleWord(row.word).match(/[一-鿿]/gu) || []).length;
    const rows = uses.filter((row) => row.kind === kind);
    const use = kind === "Kun'yomi" ? rows.find((row) => kanjiCount(row) === 1) : rows.find((row) => kanjiCount(row) > 1) || rows[0];
    return use ? `${srsApi.visibleWord(use.word)} (${use.word.kana})` : fallback;
  }

  function makeReadingUses(uses) {
    const list = make("ul", "kh-uses");
    uses.forEach(({ word, reading, kind }) => {
      const li = make("li", "kh-use");
      const text = japanese("span", "kh-word-text");
      presentation.renderWord(text, word, { showFurigana: true });
      const meaning = make("span", "kh-word-meaning", word.meanings[0]);
      const tag = make("span", `kh-use-tag${kind === "On'yomi" ? " is-on" : ""}`);
      tag.append(document.createTextNode(`${kind} `), japanese("strong", "", reading));
      li.append(text, meaning, tag);
      const say = listen(spokenWord(word), word.kana);
      if (say) {
        li.classList.add("has-listen");
        li.append(say);
      }
      list.append(li);
    });
    return list;
  }

  function kanjiVocabularySection(item) {
    const words = item.entry.words.slice(0, item.entry.lessonWords || 6);
    return [
      lessonSection("Words with this kanji",
        words.length ? makeWordList(words) : paragraph("No course words use this kanji yet.")),
      makeExampleSentences(item.character, 3, null, wordSentences(item)),
      lessonSection("Used in Grammar", makeGrammarLinks(item.character))
    ];
  }

  function wordReadingSection(item) {
    const readings = make("div", "kh-readings");
    readings.append(readingGroup("Reading", [item.word.kana, ...(item.word.alternateReadings || [])].filter(Boolean), { listen: true, word: item.word }));
    const note = noteFor(item);
    return [
      lessonSection("Reading", readings, paragraph("Type romaji or kana in a reading review.")),
      note ? lessonSection("Reading explanation", paragraph(note.reading)) : null
    ];
  }

  // A word's meaning and reading explanations and its example sentence
  // (shared/kanji-word-notes-data.js), or null for a word without notes yet.
  function noteFor(item) {
    return item.type === "word" ? wordNotes?.noteFor(item.word.id) || null : null;
  }

  function wordKanjiSection(item) {
    const parts = item.kanjiIds.map((id) => course.byId.get(id)).filter(Boolean);
    return lessonSection("Kanji composition", paragraph("The course kanji in this word, with the sense each has here:"), makePartList(parts, item));
  }

  // Short example sentences with furigana and English: a word's own sentence
  // first, then sentences from the Grammar lessons that write the kanji or
  // word. A one-kanji word skips Grammar's, which would match compounds (中 in
  // 田中). Grammar's lessons load on demand, so the section fills in a moment
  // after the tab, and goes away if there are none.
  // Sentences from a kanji's own words (their notes), for when no Grammar
  // lesson writes the kanji yet: words of the kanji's level first.
  function wordSentences(item) {
    return course.items
      .filter((other) => other.type === "word" && other.kanjiIds.includes(item.id))
      .sort((left, right) => left.level - right.level)
      .map((other) => ({ note: wordNotes?.noteFor(other.word.id), text: other.text }))
      .filter((row) => row.note?.sentence)
      .slice(0, 2)
      .map((row) => ({ ...row.note.sentence, fromWord: row.text }));
  }

  function makeExampleSentences(text, limit = 3, own = null, fallback = []) {
    const list = make("ul", "kh-sentences");
    const section = lessonSection("Example sentences", list);
    section.hidden = true;
    ensureGrammarLessonsFeature().then((lessons) => {
      const word = String(text).replace(/^～/, "");
      const fromGrammar = own && [...word].length < 2 ? [] : lessons?.sentencesForKanji?.(String(text), limit) || [];
      let rows = [...(own ? [{ ...own, own: true }] : []), ...fromGrammar].slice(0, limit);
      if (!rows.length) rows = fallback;
      if (!rows.length) return;
      rows.forEach((row) => {
        const li = make("li", "kh-sentence");
        const ja = make("p", "kh-sentence-ja");
        ja.lang = "ja";
        lessons.renderMarkup(ja, row.ja);
        const en = make("p", "kh-sentence-en");
        lessons.renderMarkup(en, row.en);
        li.append(ja, en);
        const say = listen(wordNotes?.spokenSentence ? wordNotes.spokenSentence(row.ja) : writtenMarkup(row.ja), writtenMarkup(row.ja));
        if (say) {
          li.classList.add("has-listen");
          li.append(say);
        }
        if (row.fromWord) li.append(make("span", "kh-sentence-from", `From the word ${row.fromWord}`));
        else if (!row.own) li.append(make("span", "kh-sentence-from", `From Grammar Unit ${row.unitNumber}`));
        list.append(li);
      });
      section.hidden = false;
      updateScrollbar();
    }).catch(() => {});
    return section;
  }

  function contextSection(item) {
    return [makeExampleSentences(item.text, 3, noteFor(item)?.sentence), lessonSection("Used in Grammar", makeGrammarLinks(item.text))];
  }

  // ---- The lesson screen ------------------------------------------------------------

  function renderLesson() {
    const { items, index } = view;
    const item = items[index];
    const tabs = itemTabs(item);
    view.tab = Math.min(view.tab, tabs.length - 1);
    const page = make("div", "kh-session kh-lesson");
    page.append(sessionBar(view.redo ? "Redo lessons" : `${TYPE_LABELS[item.type]} lesson`, { level: item.level, endLabel: "End lesson" }));

    // Progress, laid out as Grammar's step bar: where you are and what comes
    // next, one segment per item and the quiz, then the steps with Back to
    // Home at the right. Back shows only once the page header has scrolled
    // away and this bar has taken its place.
    const progress = make("nav", "kh-lesson-progress");
    progress.setAttribute("aria-label", "Lesson progress");
    const head = make("div", "kh-lesson-progress-head");
    const where = make("span", "kh-lesson-progress-where");
    where.append(document.createTextNode(`Item ${index + 1} of ${items.length} · `), japanese("span", "", itemText(item)), document.createTextNode(` ${itemMeaning(item).split(/[;,]/)[0]}`));
    head.append(where, make("span", "kh-lesson-progress-note", view.redo ? "Practice comes next" : "Quiz not taken yet"));
    const pinnedBack = button("kh-pinned-back", "", showDashboard);
    pinnedBack.setAttribute("aria-label", "End lesson and go back to Kanji Home");
    pinnedBack.append(chevronIcon("left"), make("span", "", "Home"));
    const bar = make("div", "kh-lesson-progress-bar");
    bar.setAttribute("aria-hidden", "true");
    items.forEach((_, position) => bar.append(make("span", position <= index ? "is-filled" : "")));
    bar.append(make("span"));
    const steps = make("ol", "kh-lesson-steps");
    steps.setAttribute("aria-label", "Items in this lesson");
    items.forEach((row, position) => {
      const li = make("li");
      const step = make("button", `kh-lesson-step ${TYPE_CLASS[row.type]}${position === index ? " is-current" : ""}${position < index ? " is-seen" : ""}`);
      step.type = "button";
      step.append(japanese("span", "", itemText(row)));
      step.dataset.length = String(Math.min(4, [...itemText(row)].length));
      step.setAttribute("aria-label", `${itemText(row)}, item ${position + 1} of ${items.length}`);
      if (position === index) step.setAttribute("aria-current", "step");
      step.addEventListener("click", () => goToItem(position));
      li.append(step);
      steps.append(li);
    });
    const quizStep = make("li");
    const quiz = button("kh-lesson-step is-quiz", view.redo ? "Practice" : "Quiz", startLessonQuiz);
    quizStep.append(quiz);
    steps.append(quizStep);
    const stepsRow = make("div", "kh-lesson-progress-row");
    stepsRow.append(steps, pinnedBack);
    progress.append(head, bar, stepsRow);
    page.append(progress);

    // The item: its colour panel with the glyph, and what it means.
    const hero = make("section", `kh-lesson-hero ${TYPE_CLASS[item.type]}`);
    const glyph = make("div", "kh-lesson-hero-glyph");
    const glyphText = japanese("span", "kh-lesson-hero-text");
    if (item.type === "word") presentation.renderWord(glyphText, item.word, { showFurigana: false });
    else glyphText.textContent = item.character;
    glyphText.dataset.length = String(Math.min(5, [...itemText(item)].length));
    glyph.append(glyphText);
    const reading = itemReading(item);
    if (reading) glyph.append(japanese("span", "kh-lesson-hero-reading", reading));
    const copy = make("div", "kh-lesson-hero-copy");
    const stage = srsApi.stageOf(srs(), item.id);
    copy.append(make("span", "kh-lesson-kicker", `${TYPE_SINGULAR[item.type]} · Level ${item.level}${item.type === "kanji" ? ` · ${kanjiFacts(item)}` : ""}${stage ? ` · ${srsApi.stageName(stage)}` : ""}`));
    const title = make("h2", "kh-lesson-title", itemMeaning(item).split(/[;,]/)[0]);
    title.id = "kanjiLessonTitle";
    title.tabIndex = -1;
    // A word's listen button sits beside its English title.
    const say = item.type === "word" ? listen(spokenWord(item.word), item.word.kana, "is-hero") : null;
    if (say) {
      say.id = "kanjiLessonListen";
      const titleRow = make("div", "kh-lesson-title-row");
      titleRow.append(title, say);
      copy.append(titleRow);
    } else copy.append(title);
    copy.append(make("p", "kh-lesson-intro", heroIntro(item)));
    hero.append(glyph, copy);
    // Without the picture file, the hero is laid out as for an item that has
    // no picture.
    const picture = pictures.image(pictures.kanjiPictureFor(itemText(item), item.type, item.word?.kana || ""), {
      className: "kh-lesson-hero-picture",
      onMissing: () => hero.classList.remove("has-picture")
    });
    if (picture) {
      hero.classList.add("has-picture");
      hero.append(picture);
    }
    page.append(hero);

    // WaniKani's tabs, then Back and Next. Next walks through the tabs and
    // then on to the next item.
    const tabList = make("div", "kh-lesson-tabs");
    tabList.setAttribute("role", "tablist");
    tabList.setAttribute("aria-label", `About ${itemText(item)}`);
    tabs.forEach((tab, position) => {
      const node = button(`kh-lesson-tab${position === view.tab ? " is-active" : ""}`, tab.label, () => { view.tab = position; render(); focusLater(".kh-lesson-tab.is-active"); });
      node.setAttribute("role", "tab");
      node.setAttribute("aria-selected", String(position === view.tab));
      node.id = `kanjiLessonTab-${tab.id}`;
      tabList.append(node);
    });
    const panel = make("div", `kh-lesson-panel ${TYPE_CLASS[item.type]}`);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", `kanjiLessonTab-${tabs[view.tab].id}`);
    panel.append(...[tabs[view.tab].build()].flat().filter(Boolean));
    const nav = make("div", "kh-lesson-nav");
    const back = button("kh-button-outline", "Back", () => step(-1));
    back.disabled = index === 0 && view.tab === 0;
    const last = index === items.length - 1 && view.tab === tabs.length - 1;
    const next = button("kh-button-primary", last ? (view.redo ? "Practice these" : "Start the quiz") : "Next", () => step(1));
    next.id = "kanjiLessonNext";
    nav.append(back, next);
    page.append(tabList, panel, nav);
    mount.replaceChildren(page);
  }

  function heroIntro(item) {
    if (item.type === "radical") {
      const count = item.kanji.length;
      return `A building block you'll find in ${count === 1 ? "one course kanji" : `${count} course kanji`}. Learn its name, and kanji that use it get easier to remember.`;
    }
    const meanings = item.type === "kanji" ? item.entry.meanings : item.word.meanings;
    const also = meanings.length > 1 ? `Also: ${meanings.slice(1).join(", ")}. ` : "";
    if (item.type === "kanji") {
      const words = item.entry.words.length;
      return `${also}${words ? `You'll find it in ${words === 1 ? "one course word" : `${words} course words`}.` : ""}`.trim();
    }
    return `${also}A word made from kanji you already know.`;
  }

  // A kanji's JLPT level and stroke count, as "N5 · 8 strokes".
  function kanjiFacts(item) {
    return `${item.entry.jlpt} · ${plural(item.entry.strokes, "stroke")}`;
  }

  // Kanji in a word that the course does not teach, such as 達 in 友達.
  function goToItem(position) {
    view.index = position;
    view.tab = 0;
    render();
    focusLater("#kanjiLessonTitle");
  }

  // One step through the tabs; past the last tab, the next item; past the
  // last item, the quiz.
  function step(direction) {
    const tabs = itemTabs(view.items[view.index]);
    if (direction > 0) {
      if (view.tab < tabs.length - 1) view.tab += 1;
      else if (view.index < view.items.length - 1) { view.index += 1; view.tab = 0; }
      else return startLessonQuiz();
    } else if (view.tab > 0) view.tab -= 1;
    else if (view.index > 0) { view.index -= 1; view.tab = itemTabs(view.items[view.index]).length - 1; }
    render();
    focusLater(view.tab === 0 ? "#kanjiLessonTitle" : ".kh-lesson-tab.is-active");
  }

  function startLessonQuiz() {
    startQuiz(view.redo ? "extra" : "lesson", view.items);
  }

  // In a lesson the arrow keys move as Back and Next do.
  mount.addEventListener("keydown", (event) => {
    if (view.screen !== "lesson" || event.target.closest("input, textarea")) return;
    if (event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowLeft") step(-1);
    else return;
    event.preventDefault();
  });

  // Everything about an item at once, for "Show details" in a quiz.
  function makeItemCard(item) {
    const section = make("section", `kh-item-card ${TYPE_CLASS[item.type]}`);
    itemTabs(item).forEach((tab) => section.append(...[tab.build()].flat().filter(Boolean)));
    return section;
  }

  // A part's short meaning; in a word, a kanji shows the sense it has there
  // (本 is "origin" in 日本, not "book").
  function partMeaning(part, word) {
    const sense = word && part.type === "kanji" ? wordNotes?.senseOf?.(word.word.id, part.character) : "";
    return sense || (part.type === "kanji" ? part.entry.meanings[0] : itemMeaning(part).split(/[;,]/)[0]);
  }

  function makePart(part, word) {
    const node = make("span", "kh-part");
    node.append(itemTile(part), make("span", "", partMeaning(part, word)));
    return node;
  }

  // Radicals in a kanji, kanji using a radical, or kanji in a word, each as a
  // coloured tile with its name or first meaning.
  function makePartList(parts, word) {
    const row = make("ul", "kh-part-list");
    parts.forEach((part) => {
      const li = make("li");
      li.append(makePart(part, word));
      row.append(li);
    });
    return row;
  }

  function makeWordList(words) {
    const list = make("ul", "kh-word-list");
    words.forEach((word) => {
      const li = make("li", "kh-word");
      const text = japanese("span", "kh-word-text");
      presentation.renderWord(text, word, { showFurigana: true });
      li.append(text, make("span", "kh-word-meaning", word.meanings.join("; ")));
      const say = listen(spokenWord(word), word.kana);
      if (say) {
        li.classList.add("has-listen");
        li.append(say);
      }
      list.append(li);
    });
    return list;
  }

  // The Grammar lessons that write this kanji or word. Grammar's lessons load
  // on demand, so the list fills in a moment after the card.
  // A single kanji also says which unit first writes it. When no lesson
  // writes it yet, the whole section is hidden rather than shown empty.
  function makeGrammarLinks(text, limit = 3) {
    const section = make("div", "kh-grammar-links");
    const list = make("ul", "kh-grammar-list");
    const status = make("p", "kh-item-hint", "Looking through the Grammar lessons…");
    section.append(status, list);
    ensureGrammarLessonsFeature().then((lessons) => {
      const rows = lessons?.lessonsForKanji?.(text) || [];
      if (!rows.length) {
        (section.closest(".kh-lesson-section, .grammar-detail-section") || section).hidden = true;
        updateScrollbar();
        return;
      }
      const usage = `${plural(rows.length, "Grammar lesson")} ${rows.length === 1 ? "uses" : "use"} this.`;
      const links = [...text].length === 1 ? lessons.kanjiLinks?.(text) : null;
      status.replaceChildren();
      if (links) {
        const first = make("strong", "", `Unit ${links.firstUnit.number}, `);
        lessons.renderMarkup(first.appendChild(make("span")), links.firstUnit.title);
        status.append(document.createTextNode("First written in Grammar "), first, document.createTextNode(`. ${usage}`));
        status.dataset.firstUnit = String(links.firstUnit.number);
      } else status.textContent = usage;
      rows.slice(0, limit).forEach((row) => {
        const li = make("li");
        const link = make("button", "kh-grammar-link");
        link.type = "button";
        const name = make("strong");
        lessons.renderMarkup(name, row.title);
        link.append(make("span", "kh-grammar-link-unit", `Unit ${row.unitNumber}, lesson ${row.position}`), name,
          make("span", "kh-grammar-link-state", row.completed ? "Done" : row.unlocked ? "Open" : "Locked"));
        link.disabled = !row.unlocked;
        link.addEventListener("click", () => openGrammarLesson(row.id));
        li.append(link);
        list.append(li);
      });
      if (rows.length > limit) list.append(make("li", "kh-grammar-more", `and ${rows.length - limit} more`));
      updateScrollbar();
    }).catch(() => { status.textContent = "Grammar lessons could not load."; });
    return section;
  }

  async function openGrammarLesson(lessonId) {
    await showView("grammar");
    const lessons = await ensureGrammarLessonsFeature();
    await setGrammarMode("lessons");
    lessons.openLesson(lessonId);
  }

  // ---- Quizzes: the lesson quiz, reviews and extra study ---------------------------

  const QUIZ_TITLES = { lesson: "Lesson quiz", review: "Reviews", extra: "Extra study" };

  function shuffle(rows) {
    const copy = [...rows];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[swap]] = [copy[swap], copy[index]];
    }
    return copy;
  }

  // A radical has only a name to ask; kanji and words ask meaning and reading.
  function asksFor(item) {
    return item.type === "radical" ? ["meaning"] : ["meaning", "reading"];
  }

  function startReviews() {
    const due = srsApi.dueReviews(course, srs(), now());
    if (due.length) startQuiz("review", due);
  }

  // Every item asks its meaning and its reading. A missed question comes back
  // a few questions later; an item finishes once both are answered right.
  function startQuiz(kind, items) {
    if (!items.length) return;
    // Reading the lesson counts as study time (Profile), up to 30 minutes.
    if (view.screen === "lesson" && view.openedAt && srsApi.addStudyTime(srs(), now() - view.openedAt, now(), 30 * 60 * 1000)) saveKanjiData();
    const questions = shuffle(items.flatMap((item) => asksFor(item).map((ask) => ({ id: item.id, ask }))));
    view = {
      screen: "quiz",
      kind,
      items,
      queue: questions,
      progress: Object.fromEntries(items.map((item) => [item.id, { meaning: false, reading: item.type === "radical", mistakes: 0, started: false }])),
      finished: [],
      results: [],
      answered: null,
      wrapUp: false,
      correct: 0,
      incorrect: 0,
      startedAt: now(),
      timedAt: now(),
      levelBefore: srsApi.currentLevel(course, srs())
    };
    render();
    focusLater("#kanjiQuizInput");
  }

  function currentQuestion() {
    return view.queue[0] || null;
  }

  // The quiz runs full window, as Kana practice and Grammar quizzes do: the
  // sidebar and page header step aside, a bar runs across the top (End on
  // the left, what is running in the middle, the score and time on the
  // right), and the item sits large in the middle with the answer box below.
  function renderQuiz() {
    const question = currentQuestion();
    if (!question) return finishQuiz();
    const item = course.byId.get(question.id);
    const done = view.finished.length;
    const page = make("div", "kh-focus");

    const bar = make("div", "kh-focus-bar");
    const end = button("button-secondary kh-focus-end", "", showDashboard);
    end.id = "kanjiQuizEnd";
    end.append(crossIcon(), make("span", "", view.kind === "review" ? "End reviews" : "End session"));
    end.setAttribute("aria-label", view.kind === "lesson" ? "End the quiz and go back to Kanji Home. The lesson isn't saved until the quiz is done." : "End and go back to Kanji Home");
    const title = make("div", "kh-focus-title");
    title.append(make("strong", "", QUIZ_TITLES[view.kind]), make("span", "kh-focus-pill", view.wrapUp ? "Wrapping up" : `${done} of ${view.items.length} done`));
    const meta = make("div", "kh-focus-meta");
    if (view.kind === "review" && !view.wrapUp && view.items.length - done > 3) {
      const wrap = button("kh-text-button", "Wrap up", wrapUp);
      wrap.title = "Finish the items you've started, then stop";
      meta.append(wrap);
    }
    const answered = view.correct + view.incorrect;
    const score = make("span", "kh-focus-score", `${view.correct}/${answered}`);
    score.setAttribute("aria-label", `${view.correct} of ${answered} answers correct`);
    const time = make("span", "kh-focus-time", elapsedLabel());
    time.id = "kanjiQuizTime";
    meta.append(score, time);
    bar.append(end, title, meta);

    const segments = make("div", "kh-focus-segments");
    segments.setAttribute("aria-hidden", "true");
    view.items.forEach((row) => segments.append(make("span", view.finished.includes(row.id) ? "is-done" : row.id === item.id ? "is-current" : "")));

    const stage = make("section", "kh-focus-stage");
    stage.setAttribute("aria-labelledby", "kanjiQuizAsk");
    const ask = make("div", "kh-focus-ask");
    ask.id = "kanjiQuizAsk";
    // A kanji's reading question says which kind it wants, as its lesson taught.
    const kindWanted = item.type === "kanji" && question.ask === "reading" ? (srsApi.readingKind(item) === "on" ? "On'yomi" : "Kun'yomi") : "";
    const askType = make("span", `kh-quiz-ask-type is-${question.ask}`, item.type === "radical" ? "Name" : question.ask === "meaning" ? "Meaning" : kindWanted || "Reading");
    ask.append(make("span", `kh-focus-type ${TYPE_CLASS[item.type]}`, TYPE_SINGULAR[item.type]), askType);
    const glyph = japanese("div", `kh-focus-glyph ${TYPE_CLASS[item.type]}`, itemText(item));
    glyph.dataset.length = String(Math.min(5, [...itemText(item)].length));
    // Words spelled alike (一日 いちにち and ついたち) say which one a reading
    // question means.
    const twinContext = question.ask === "reading" && srsApi.twinsOf(course, item).length
      ? make("p", "kh-focus-context", `As in “${item.word.meanings[0]}”`) : null;

    const asksReading = question.ask === "reading";
    const form = make("form", `kh-quiz-form kh-focus-form ${asksReading ? "is-reading" : "is-meaning"}`);
    form.noValidate = true;
    const label = make("label", "sr-only", item.type === "radical" ? "Type the radical's name" : question.ask === "meaning" ? "Type the English meaning" : "Type the reading in kana or romaji");
    label.htmlFor = "kanjiQuizInput";
    const input = make("input", "kh-quiz-input kh-focus-input");
    input.id = "kanjiQuizInput";
    input.type = "text";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("autocapitalize", "off");
    input.placeholder = asksReading ? "答え" : "Your answer";
    // An answer being retyped comes back to edit.
    if (view.retypeValue) {
      input.value = view.retypeValue;
      view.retypeValue = "";
    }
    input.addEventListener("keydown", (event) => {
      if (event.key === "Backspace" && view.answered) {
        event.preventDefault();
        retypeAnswer();
      }
    });
    if (asksReading) {
      input.lang = "ja";
      input.addEventListener("input", (event) => {
        if (event.isComposing || view.answered) return;
        const converted = srsApi.romajiToHiragana(input.value);
        if (converted !== input.value) input.value = converted;
      });
    }
    // Enter checks and then moves on, as in Kana; the button stays for
    // screen readers and mouse users, out of sight.
    const submit = make("button", "button kh-button-primary kh-quiz-submit kh-focus-submit", "Check");
    submit.type = "submit";
    submit.id = "kanjiQuizSubmit";
    const hint = make("p", "kh-focus-hint", item.type === "radical"
      ? "Type the radical's name, then press Enter."
      : question.ask === "meaning" ? "Type the meaning in English, then press Enter."
        : kindWanted ? `Type its ${kindWanted.toLowerCase()} in romaji or kana, then press Enter.` : "Type the reading in romaji or kana, then press Enter.");
    const feedback = make("div", "kh-quiz-feedback");
    feedback.id = "kanjiQuizFeedback";
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    form.append(label, input, submit, hint, feedback);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (view.answered) nextQuestion();
      else checkAnswer(input, feedback, submit);
    });
    const details = make("div", "kh-quiz-details");
    details.id = "kanjiQuizDetails";
    details.hidden = true;
    stage.append(ask, glyph, ...(twinContext ? [twinContext] : []), form, details);
    page.append(bar, segments, stage);
    mount.replaceChildren(page);
  }

  function crossIcon() {
    const svg = arrowIcon();
    svg.querySelector("path").setAttribute("d", "M6 6l12 12M18 6L6 18");
    return svg;
  }

  // Time on the quiz so far, as 00:00.
  function elapsedLabel() {
    const seconds = Math.max(0, Math.floor((now() - (view.startedAt || now())) / 1000));
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  let quizClock = 0;
  function tickQuizClock() {
    const time = mount.querySelector("#kanjiQuizTime");
    if (view.screen !== "quiz" || !time) {
      clearInterval(quizClock);
      quizClock = 0;
      return;
    }
    time.textContent = elapsedLabel();
  }

  function checkAnswer(input, feedback, submit) {
    const question = currentQuestion();
    const item = course.byId.get(question.id);
    const value = input.value.trim();
    const answers = srsApi.answersFor(item);
    const result = srsApi.checkAnswer(course, item, question.ask, value, { synonyms: srsApi.customFor(srs(), item.id).synonyms });
    if (result.verdict === "empty") return;
    // A slip is pointed out without counting either way: an answer of the
    // wrong kind, a kanji's other kind of reading, or a word answered with
    // its kanji's reading. The learner tries again.
    if (result.verdict === "nudge") {
      showNudge(feedback, input, nudgeText(item, question.ask, result));
      return;
    }
    const correct = result.verdict !== "wrong";
    const state = view.progress[item.id];
    // What Retype puts back: this answer's effect on the quiz and, when it
    // finishes an item in a review, on the saved record.
    const logKey = srsApi.dateKey(now());
    view.undo = {
      id: item.id,
      value,
      correct: view.correct,
      incorrect: view.incorrect,
      state: { ...state },
      finished: view.finished.length,
      results: view.results.length,
      record: srs().items[item.id] ? { ...srs().items[item.id] } : null,
      logKey,
      log: srs().log[logKey] ? { ...srs().log[logKey] } : null,
      mistakes: srs().mistakes.slice()
    };
    state.started = true;
    view.answered = { correct };
    if (correct) {
      view.correct += 1;
      state[question.ask] = true;
    } else {
      view.incorrect += 1;
      state.mistakes += 1;
    }
    const score = mount.querySelector(".kh-focus-score");
    if (score) {
      score.textContent = `${view.correct}/${view.correct + view.incorrect}`;
      score.setAttribute("aria-label", `${view.correct} of ${view.correct + view.incorrect} answers correct`);
    }
    if (question.ask === "reading" && correct) input.value = srsApi.romajiToHiragana(value, { final: true });
    input.readOnly = true;
    input.classList.add(correct ? "is-correct" : "is-wrong");
    const expected = question.ask === "meaning" ? answers.meanings.join(", ") : answers.readings.join("、");
    feedback.replaceChildren();
    feedback.className = `kh-quiz-feedback ${correct ? "is-correct" : "is-wrong"}`;
    const message = make("p", "kh-quiz-feedback-text");
    if (result.verdict === "close") message.textContent = `Close enough: it's ${result.match}. Check the spelling next time.`;
    else if (correct) message.textContent = answers[question.ask === "meaning" ? "meanings" : "readings"].length > 1 ? `Correct. All answers: ${expected}` : "Correct.";
    else {
      message.append(document.createTextNode(item.type === "radical" ? "Not quite. The name is " : question.ask === "meaning" ? "Not quite. The meaning is " : answers.readings.length > 1 ? "Not quite. Accepted readings: " : "Not quite. The reading is "));
      message.append(question.ask === "meaning" ? make("strong", "", expected) : japanese("strong", "", expected));
      message.append(document.createTextNode(". It will come back in a moment."));
    }
    feedback.append(message);
    mount.querySelector(".kh-focus-hint")?.setAttribute("hidden", "");
    // An item finishing in a review moves its stage; show where it went.
    if (state.meaning && state.reading) {
      const result = finishItem(item);
      if (result) feedback.append(make("p", `kh-quiz-stage ${result.to > result.from ? "is-up" : "is-down"}`, `${srsApi.stageName(result.from)} → ${srsApi.stageName(result.to)}`));
    }
    const actions = make("div", "kh-quiz-feedback-actions");
    // Made a typo? Retype (or Backspace) takes the answer back without it
    // counting either way, as WaniKani's Double-Check does.
    const retype = make("button", "kh-text-button", "Retype");
    retype.type = "button";
    retype.id = "kanjiQuizRetype";
    retype.title = "Take this answer back and type it again (Backspace)";
    retype.addEventListener("click", retypeAnswer);
    actions.append(retype);
    // A word's audio, as WaniKani's: a button once it's answered, and said
    // straight away after a right reading (unless turned off in the gear).
    if (item.type === "word") {
      const say = listen(spokenWord(item.word), item.word.kana, "is-quiz");
      if (say) {
        say.id = "kanjiQuizListen";
        actions.prepend(say);
        if (correct && question.ask === "reading" && autoplay()) {
          say.classList.add("is-playing");
          voice().speak(spokenWord(item.word), { onEnd: () => say.classList.remove("is-playing") });
        }
      }
    }
    if (question.ask === "meaning") {
      const synonym = make("button", "kh-text-button", "Add synonym");
      synonym.type = "button";
      synonym.addEventListener("click", () => {
        synonym.disabled = true;
        feedback.append(makeUserNotes(item, { parts: ["synonyms"], adding: true }));
      });
      actions.append(synonym);
    }
    const toggle = make("button", "kh-text-button", "Show details");
    toggle.type = "button";
    toggle.setAttribute("aria-controls", "kanjiQuizDetails");
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      const details = mount.querySelector("#kanjiQuizDetails");
      details.hidden = !details.hidden;
      if (!details.hidden && !details.childElementCount) details.append(makeItemCard(item));
      toggle.textContent = details.hidden ? "Show details" : "Hide details";
      toggle.setAttribute("aria-expanded", String(!details.hidden));
      updateScrollbar();
    });
    actions.append(toggle, make("span", "kh-quiz-hint", "Press Enter to continue"));
    feedback.append(actions);
    submit.textContent = "Next";
    input.focus();
  }

  // The input gives a little shake (unless motion is reduced) and the reason
  // shows below it, as WaniKani does.
  // Takes the last answer back: the score, the item's progress and, in a
  // review, its saved stage are as they were, and the answer comes back to
  // edit.
  function retypeAnswer() {
    const undo = view.undo;
    if (view.screen !== "quiz" || !view.answered || !undo) return;
    view.correct = undo.correct;
    view.incorrect = undo.incorrect;
    Object.assign(view.progress[undo.id], undo.state);
    view.finished.length = undo.finished;
    view.results.length = undo.results;
    if (view.kind === "review") {
      if (undo.record) srs().items[undo.id] = undo.record;
      if (undo.log) srs().log[undo.logKey] = undo.log;
      else delete srs().log[undo.logKey];
      srs().mistakes = undo.mistakes;
      saveKanjiData();
    }
    view.answered = null;
    view.undo = null;
    view.retypeValue = undo.value;
    render();
    focusLater("#kanjiQuizInput");
  }

  // ---- The learner's own synonyms and notes, as WaniKani has them ------------------
  // Synonyms the meaning question also accepts, a meaning note and a reading
  // note. The editor redraws itself in place, in a lesson, in Show details
  // during a quiz, or in a dictionary entry (compact: only what's there, and
  // a row of Add buttons for the rest). Enter in its fields never submits a
  // quiz answer.

  function saveCustom(item, changes) {
    srsApi.setCustom(srs(), item.id, changes);
    saveKanjiData();
  }

  function makeUserNotes(item, { parts = ["synonyms", "meaningNote", "readingNote"], compact = false, adding = false } = {}) {
    const box = make("div", `kh-user-notes${compact ? " is-compact" : ""}`);
    const wanted = parts.filter((part) => part !== "readingNote" || item.type !== "radical");
    const labels = { synonyms: "Your synonyms", meaningNote: item.type === "radical" ? "Your name note" : "Your meaning note", readingNote: "Your reading note" };
    let open = adding ? "synonyms" : "";
    const draw = () => {
      const custom = srsApi.customFor(srs(), item.id);
      const rows = [];
      const adds = make("div", "kh-user-adds");
      wanted.forEach((part) => {
        const filled = part === "synonyms" ? custom.synonyms.length > 0 : Boolean(custom[part]);
        if (open === part) rows.push(userEditor(item, part, labels[part], custom, (next) => { open = next; draw(); }));
        else if (filled || !compact) rows.push(userRow(item, part, labels[part], custom, (next) => { open = next; draw(); }));
        else {
          const add = button("kh-text-button", part === "synonyms" ? "Add a synonym" : `Add ${labels[part].replace("Your ", "a ")}`, () => { open = part; draw(); });
          adds.append(add);
        }
      });
      if (adds.childElementCount) rows.push(adds);
      box.replaceChildren(...rows);
      const field = box.querySelector(".kh-user-input, .kh-user-textarea");
      // Back in a quiz, Enter carries on from the answer box.
      if (field) field.focus();
      else if (box.closest(".kh-focus")) document.querySelector("#kanjiQuizInput")?.focus();
    };
    draw();
    return box;
  }

  // What is saved, with an Add or Edit button.
  function userRow(item, part, label, custom, setOpen) {
    const row = make("div", "kh-user-row");
    row.append(make("span", "kh-user-label", label));
    if (part === "synonyms") {
      const chips = make("div", "kh-user-chips");
      custom.synonyms.forEach((synonym) => {
        const chip = make("span", "kh-user-chip");
        chip.title = synonym;
        chip.append(make("span", "kh-user-chip-text", synonym));
        const remove = make("button", "kh-user-remove", "×");
        remove.type = "button";
        remove.setAttribute("aria-label", `Remove the synonym ${synonym}`);
        remove.addEventListener("click", () => {
          saveCustom(item, { synonyms: custom.synonyms.filter((value) => value !== synonym) });
          setOpen("");
        });
        chip.append(remove);
        chips.append(chip);
      });
      if (custom.synonyms.length < srsApi.MAX_SYNONYMS) chips.append(button("kh-text-button", custom.synonyms.length ? "Add another" : "Add a synonym", () => setOpen("synonyms")));
      row.append(chips);
      return row;
    }
    // A long note shows its first lines; hovering over it shows all of it,
    // and Edit opens the whole note.
    if (custom[part]) {
      const note = make("p", "kh-user-note", custom[part]);
      note.title = custom[part];
      row.append(note);
    }
    row.append(button("kh-text-button", custom[part] ? "Edit" : "Add a note", () => setOpen(part)));
    return row;
  }

  // The field for a new synonym, or a note being written.
  function userEditor(item, part, label, custom, setOpen) {
    const row = make("div", "kh-user-row is-editing");
    row.append(make("span", "kh-user-label", label));
    const field = part === "synonyms" ? make("input", "kh-user-input") : make("textarea", "kh-user-textarea");
    if (part === "synonyms") {
      field.type = "text";
      field.maxLength = srsApi.MAX_SYNONYM_LENGTH;
      field.placeholder = "Another meaning you'd accept";
    } else {
      field.rows = 3;
      field.maxLength = 500;
      field.value = custom[part];
      // The box grows with the note instead of showing a scroll bar.
      const grow = () => {
        field.style.height = "auto";
        field.style.height = `${field.scrollHeight + 2}px`;
      };
      field.addEventListener("input", grow);
      requestAnimationFrame(grow);
      field.placeholder = part === "readingNote" ? "Anything that helps you remember the reading" : "Anything that helps you remember the meaning";
    }
    field.setAttribute("aria-label", part === "synonyms" ? "New synonym" : label);
    const save = () => {
      if (part === "synonyms") {
        const text = field.value.trim();
        if (text) saveCustom(item, { synonyms: [...custom.synonyms, text] });
      } else saveCustom(item, { [part]: field.value });
      setOpen("");
    };
    field.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Enter" && part === "synonyms") {
        event.preventDefault();
        save();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen("");
      }
    });
    const actions = make("div", "kh-user-actions");
    actions.append(button("kh-button-primary kh-user-save", part === "synonyms" ? "Add" : "Save", save), button("kh-text-button", "Cancel", () => setOpen("")));
    row.append(field, actions);
    return row;
  }

  function showNudge(feedback, input, text) {
    feedback.className = "kh-quiz-feedback is-nudge";
    feedback.replaceChildren(make("p", "kh-quiz-feedback-text", text));
    input.classList.remove("is-shaking");
    void input.offsetWidth;
    input.classList.add("is-shaking");
  }

  function nudgeText(item, ask, result) {
    if (result.reason === "kind") {
      if (ask === "reading") return "Type the reading in kana or romaji, like “nichi”.";
      return item.type === "radical"
        ? "That looks like a reading. Radicals have no reading: type the radical's name in English."
        : "That looks like a reading. This one asks for the English meaning.";
    }
    if (result.reason === "other-reading") {
      const kind = result.wanted === "on" ? "on'yomi" : "kun'yomi";
      return `That's a reading of ${item.character}, but not the one we're looking for. Type its ${kind}, the reading its lesson taught.`;
    }
    if (result.reason === "other-word") {
      return `That's ${item.text} read ${result.other.kana}, “${result.other.meaning}”. This one means “${item.word.meanings[0]}”.`;
    }
    if (result.reason === "twin") {
      const twin = srsApi.twinsOf(course, item)[0];
      return `That's ${item.text} meaning “${twin.word.meanings[0]}”. This one means “${item.word.meanings[0]}”.`;
    }
    return `That's how the kanji is read on its own. The word ${item.text} is read differently.`;
  }

  // Lesson quiz items start their stages together at the end; reviews save
  // each item as it finishes, so leaving part way keeps what was done.
  // Quiz time since the last item finished, for Profile; at most two
  // minutes an item, so a break never shows as study.
  function noteQuizTime() {
    const at = now();
    srsApi.addStudyTime(srs(), at - (view.timedAt || at), at);
    view.timedAt = at;
  }

  function finishItem(item) {
    if (view.finished.includes(item.id)) return null;
    view.finished.push(item.id);
    noteQuizTime();
    const mistakes = view.progress[item.id].mistakes;
    if (view.kind !== "review") {
      view.results.push({ id: item.id, mistakes });
      return null;
    }
    const result = srsApi.reviewItem(srs(), item.id, mistakes, now());
    if (result) logStudyAnswer({ section: "kanji", item: item.id, ok: !mistakes, mode: "review", stageFrom: result.from, stageTo: result.to });
    // Note a level reached, and lessons opened, by this answer before
    // saving, so they are kept.
    srsApi.availableLessons(course, srs());
    saveKanjiData();
    if (result) view.results.push({ id: item.id, mistakes, ...result });
    return result;
  }

  function nextQuestion() {
    const question = view.queue.shift();
    const state = view.progress[question.id];
    if (!view.answered.correct) {
      // Bring a missed question back three to five questions later.
      const at = Math.min(view.queue.length, 3 + Math.floor(Math.random() * 3));
      view.queue.splice(at, 0, question);
    } else if (!state[question.ask === "meaning" ? "reading" : "meaning"]) {
      // Keep an item's second question close to its first.
      const partner = view.queue.findIndex((row) => row.id === question.id);
      if (partner > 4) view.queue.splice(Math.min(view.queue.length, 1 + Math.floor(Math.random() * 3)), 0, view.queue.splice(partner, 1)[0]);
    }
    view.answered = null;
    view.undo = null;
    if (view.wrapUp) view.queue = view.queue.filter((row) => view.progress[row.id].started);
    render();
    focusLater("#kanjiQuizInput");
  }

  function wrapUp() {
    view.wrapUp = true;
    const active = view.queue.filter((row) => view.progress[row.id].started);
    view.queue = active.length ? active : [];
    render();
    focusLater("#kanjiQuizInput");
  }

  function finishQuiz() {
    noteQuizTime();
    const endedAt = now();
    if (view.kind === "lesson") {
      const ids = view.items.map((item) => item.id);
      srsApi.learnItems(srs(), ids, endedAt);
      saveKanjiData();
    } else if (srsApi.recordCompletedReview(srs(), view, endedAt)) {
      saveKanjiData();
    }
    if (srsApi.sessionItemsCompleted(view)) recordN5StudySession("kanji", endedAt, view.correct + view.incorrect);
    view = { screen: "summary", kind: view.kind, items: view.items, results: view.results, correct: view.correct, incorrect: view.incorrect, levelBefore: view.levelBefore };
    render();
    // Today's Kanji task ticks off once nothing is left for today.
    if (view.kind !== "extra") completeKanjiDailyTasks();
    focusLater("#kanjiSummaryTitle");
  }

  function renderSummary() {
    const page = make("div", "kh-session");
    const section = card("kh-summary");
    const titles = { lesson: "Lesson done", review: "Reviews done", extra: "Extra study done" };
    const title = make("h2", "kh-summary-title", titles[view.kind]);
    title.id = "kanjiSummaryTitle";
    title.tabIndex = -1;
    section.append(title);
    const answered = view.correct + view.incorrect;
    let note = "";
    if (view.kind === "lesson") {
      const first = srsApi.forecast(course, srs(), now()).next;
      note = `You learned ${plural(view.items.length, "new item")}. ${first ? `Their first review opens ${timeLabel(first)}.` : ""}`;
    } else if (view.kind === "review") {
      // An item already at the first stage can't drop, so it stays put.
      const up = view.results.filter((row) => row.to > row.from).length;
      const down = view.results.filter((row) => row.to < row.from).length;
      const stayed = view.results.length - up - down;
      note = `${plural(view.results.length, "item")} reviewed: ${up} moved up, ${down} moved down${stayed ? `, ${stayed} stayed where ${stayed === 1 ? "it was" : "they were"}` : ""}.`;
      // Reviews left by Wrap up or End wait on Home; say how many rather
      // than list them all.
      const left = view.items.length - view.results.length;
      if (left > 0) note += ` ${plural(left, "review")} ${left === 1 ? "is" : "are"} still waiting.`;
    } else {
      note = "Extra study doesn't change stages, so come back to it as often as you like.";
    }
    section.append(make("p", "kh-card-note", note));
    // These reviews opened a new level: say so here, and Home shows it too.
    const level = srsApi.currentLevel(course, srs());
    if (view.kind === "review" && view.levelBefore && level > view.levelBefore) {
      const levelUp = make("p", "kh-summary-levelup");
      levelUp.id = "kanjiSummaryLevelUp";
      levelUp.append(make("strong", "", "Level up!"), document.createTextNode(` Level ${level} is open, with new radicals ready for lessons.`));
      section.append(levelUp);
    }
    const numbers = make("div", "kh-summary-numbers");
    [["Answers", String(answered)], ["Correct", answered ? `${Math.round(view.correct / answered * 100)}%` : "None"]].forEach(([label, value]) => {
      const box = make("div", "kh-level-count");
      box.append(make("span", "kh-level-count-label", label), make("strong", "", value));
      numbers.append(box);
    });
    section.append(numbers);
    const list = make("ul", "kh-summary-list");
    view.items.forEach((item) => {
      const result = view.results.find((row) => row.id === item.id);
      if (view.kind === "review" && !result) return;
      const li = make("li", "kh-summary-item");
      const stage = srsApi.stageOf(srs(), item.id);
      let state = srsApi.stageName(stage);
      if (result?.from) state = `${srsApi.stageName(result.from)} → ${srsApi.stageName(result.to)}`;
      li.append(itemTile(item), make("span", "kh-summary-meaning", itemMeaning(item)), make("span", `kh-summary-state${result?.from && result.to <= result.from ? " is-down" : ""}`, state));
      list.append(li);
    });
    section.append(list);
    const actions = make("div", "kh-card-actions");
    const home = button("kh-button-primary", "Back to Home", showDashboard);
    home.id = "kanjiSummaryHome";
    actions.append(home);
    const lessons = srsApi.todaysLessons(course, srs(), now(), unlockOptions());
    if (view.kind === "lesson" && lessons.today.length) {
      actions.append(button("kh-button-outline", `Learn ${Math.min(srs().lessonBatch, lessons.today.length)} more`, () => startLessons(lessons.today.slice(0, srs().lessonBatch))));
    }
    const due = srsApi.dueReviews(course, srs(), now());
    if (due.length) actions.append(button("kh-button-outline", `Start reviews (${due.length})`, startReviews));
    section.append(actions);
    page.append(section);
    mount.replaceChildren(page);
  }

  // ---- The Dictionary tab ----------------------------------------------------------
  // Laid out like Grammar's dictionary: a search box, a category for each item
  // type, a filter, and a card for every item the learner has started in a
  // lesson. Items not reached yet stay out of it.

  const dictionaryMount = document.querySelector("#kanjiDictionaryMount");
  const dictionary = { query: "", type: "all", filter: "everything" };
  const DICTIONARY_FILTERS = [["everything", "Everything"], ["learning", "Learning"], ["known", "Known"]];

  function dictionaryMatches(item, query) {
    if (!query) return true;
    const answers = srsApi.answersFor(item);
    if (item.type === "kanji") answers.readings = [...item.entry.onReadings, ...item.entry.kunReadings];
    const reading = (value) => srsApi.romajiToHiragana(value, { final: true });
    return [itemText(item), ...answers.meanings, ...answers.readings].some((text) => String(text).toLowerCase().includes(query))
      || answers.readings.some((value) => value === reading(query));
  }

  function renderDictionary() {
    const started = course.items.filter((item) => srsApi.stageOf(srs(), item.id));
    const page = make("div", "kh-dictionary");

    const searchRow = make("div", "kh-dictionary-search-row");
    const label = make("label", "kh-search");
    const searchText = make("span", "sr-only", "Search your kanji dictionary");
    const input = make("input");
    input.id = "kanjiDictionarySearch";
    input.type = "search";
    input.autocomplete = "off";
    input.placeholder = "Search a kanji, reading or meaning: try 日 or \"day\"";
    input.value = dictionary.query;
    label.append(searchText, input);
    const total = make("p", "kh-dictionary-total");
    total.append(make("strong", "", String(started.length)), document.createTextNode(started.length === 1 ? " item learned" : " items learned"));
    searchRow.append(label, total);
    page.append(searchRow, make("p", "kh-dictionary-note", "Radicals, kanji and words join your dictionary as you learn them in lessons. The rest wait until you reach them."));

    const categories = make("nav", "kh-dictionary-categories");
    categories.setAttribute("aria-label", "Item types");
    [["all", "All"], ...TYPES.map((type) => [type, TYPE_LABELS[type]])].forEach(([id, text]) => {
      const count = id === "all" ? started.length : started.filter((item) => item.type === id).length;
      const chip = button(`kh-category${id === "all" ? "" : ` ${TYPE_CLASS[id]}`}`, "", () => { dictionary.type = id; renderDictionary(); });
      chip.setAttribute("aria-pressed", String(dictionary.type === id));
      chip.append(make("span", "", text), make("span", "kh-category-count", String(count)));
      categories.append(chip);
    });
    page.append(categories);

    const query = dictionary.query.trim().toLowerCase();
    const inType = started.filter((item) => dictionary.type === "all" || item.type === dictionary.type);
    const rows = inType
      .filter((item) => dictionary.filter === "everything"
        || (dictionary.filter === "known" ? srsApi.stageOf(srs(), item.id) >= srsApi.KNOWN_STAGE : srsApi.stageOf(srs(), item.id) < srsApi.KNOWN_STAGE))
      .filter((item) => dictionaryMatches(item, query));

    const bar = make("div", "kh-dictionary-bar");
    // The count is beside the search; this line says what the filters mean.
    const legend = make("p", "kh-dictionary-legend", started.length
      ? "Known means stage V or above."
      : "");
    legend.setAttribute("role", "status");
    const filters = make("div", "kh-segmented");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "Show");
    DICTIONARY_FILTERS.forEach(([id, text]) => {
      const option = button("kh-segment", text, () => { dictionary.filter = id; renderDictionary(); });
      option.setAttribute("aria-pressed", String(dictionary.filter === id));
      filters.append(option);
    });
    bar.append(legend, filters);
    page.append(bar);

    if (!started.length) {
      const empty = make("section", "kh-dictionary-empty");
      empty.append(make("h3", "", "Your dictionary fills up as you learn"),
        make("p", "", "Learn a lesson and its radicals, kanji and words appear here, ready to look up."),
        button("kh-button-primary", "Go to lessons", () => document.querySelector("#kanjiHomeTab").click()));
      page.append(empty);
    } else if (!rows.length) {
      page.append(make("p", "kh-dictionary-none", query ? "Nothing you've learned matches this search." : "Nothing here yet."));
    } else {
      const grid = make("ul", "kh-dictionary-grid");
      rows.forEach((item) => grid.append(makeDictionaryCard(item)));
      page.append(grid);
    }
    dictionaryMount.replaceChildren(page);

    input.addEventListener("input", () => {
      dictionary.query = input.value;
      const position = input.selectionStart;
      renderDictionary();
      const next = dictionaryMount.querySelector("#kanjiDictionarySearch");
      next.focus();
      next.setSelectionRange(position, position);
    });
    requestAnimationFrame(() => root.updateKanjiLibraryScrollbar?.());
  }

  // One learned item: its glyph in its colour, what it means, its reading,
  // and its level and stage. It opens as a dictionary entry.
  function makeDictionaryCard(item) {
    const li = make("li");
    const card = make("button", `kh-dictionary-card ${TYPE_CLASS[item.type]}`);
    card.type = "button";
    card.addEventListener("click", () => openItemDetail(item));
    const glyph = make("span", "kh-dictionary-glyph");
    const glyphText = japanese("span", "", itemText(item));
    glyph.dataset.length = String(Math.min(5, [...itemText(item)].length));
    glyph.append(glyphText);
    const copy = make("span", "kh-dictionary-copy");
    copy.append(make("strong", "kh-dictionary-meaning", itemMeaning(item).split(";").slice(0, 2).join(";")));
    const chip = item.type === "radical"
      ? make("span", "kh-dictionary-chip", `Radical in ${item.kanji.length > 5 ? `${item.kanji.slice(0, 4).join(" ")} +${item.kanji.length - 4}` : item.kanji.join(" ")}`)
      : japanese("span", "kh-dictionary-chip", itemDescription(item));
    const stage = srsApi.stageOf(srs(), item.id);
    copy.append(chip, make("span", "kh-dictionary-stage", `Level ${item.level} · ${stage >= srsApi.FINISHED ? "Finished" : srsApi.stageName(stage)}`));
    card.append(glyph, copy);
    li.append(card);
    return li;
  }

  // ---- A dictionary entry -------------------------------------------------------------
  // Opens like a Grammar dictionary entry, using Grammar's dialog styles: the
  // item on a tinted side panel (its type, level and stage, the glyph, the
  // meaning, when it comes back, and Redo lesson), and on the right what to
  // know: readings and mnemonics, examples, its parts, the Grammar lessons
  // that use it, and your answers so far.

  let detailDialog = null;
  const TYPE_TOKENS = { radical: "radical", kanji: "kanji", word: "word" };

  function detailElements() {
    if (detailDialog) return detailDialog;
    detailDialog = make("dialog", "settings-dialog study-theme grammar-dialog grammar-detail-dialog kh-detail-dialog");
    detailDialog.id = "kanjiItemDialog";
    detailDialog.setAttribute("aria-labelledby", "kanjiItemDialogGlyph");
    detailDialog.addEventListener("click", (event) => { if (event.target === detailDialog) detailDialog.close(); });
    document.body.append(detailDialog);
    return detailDialog;
  }

  function detailSection(title, ...children) {
    const section = make("section", "grammar-detail-section");
    section.append(make("h3", "grammar-dialog-eyebrow is-muted", title), ...children.filter(Boolean));
    return section;
  }

  // A detail dialog's word row with its listen button at the right.
  function withListen(row, word) {
    const say = listen(spokenWord(word), word.kana);
    if (say) {
      row.classList.add("has-listen");
      row.append(say);
    }
    return row;
  }

  function detailChips(values, japaneseText = true) {
    const row = make("div", "grammar-detail-formation");
    values.forEach((value) => row.append(japaneseText ? japanese("span", "grammar-formation-chip", value) : make("span", "grammar-formation-chip", value)));
    return row;
  }

  function detailLink(part, onClick, word) {
    const link = make("button", `grammar-detail-link kh-detail-part ${TYPE_CLASS[part.type]}`);
    link.type = "button";
    link.append(japanese("strong", "", itemText(part)), make("span", "", partMeaning(part, word)));
    if (onClick) link.addEventListener("click", onClick);
    else link.disabled = !srsApi.stageOf(srs(), part.id);
    return link;
  }

  function openItemDetail(item) {
    const dialog = detailElements();
    const stage = srsApi.stageOf(srs(), item.id);
    const record = srs().items[item.id];
    const shell = make("div", "grammar-detail-shell");

    const side = make("aside", `grammar-detail-side kh-detail-side ${TYPE_CLASS[item.type]}`);
    side.dataset.colour = TYPE_TOKENS[item.type];
    const head = make("div", "grammar-detail-side-head");
    head.append(make("span", "", item.type === "kanji" ? `Kanji · ${kanjiFacts(item)}` : TYPE_SINGULAR[item.type]), make("span", "", `Level ${item.level} · ${stage >= srsApi.FINISHED ? "Finished" : stage ? srsApi.stageName(stage) : "Not learned"}`));
    const glyph = japanese("h2", "grammar-detail-pattern", itemText(item));
    glyph.id = "kanjiItemDialogGlyph";
    glyph.dataset.length = String(Math.min(4, [...itemText(item)].length));
    const meaning = make("p", "grammar-detail-meaning", itemMeaning(item).split(";").slice(0, 2).join(";"));
    const foot = make("div", "grammar-detail-side-foot");
    const when = record?.dueAt ? (record.dueAt <= now() ? "Due for review now" : `Next review ${timeLabel(record.dueAt)}`) : stage >= srsApi.FINISHED ? "Finished: no more reviews" : "";
    if (when) foot.append(make("p", "grammar-detail-log-state", when));
    // Only a learned item can be redone; an entry opened from Grammar may be
    // one the learner has not reached yet.
    if (record) {
      const redo = button("grammar-button-primary", "Redo lesson", async () => {
        dialog.close();
        if (document.querySelector("#kanjiView").hidden) await showView("kanji");
        document.querySelector("#kanjiHomeTab").click();
        startLessons([item], { redo: true });
      });
      redo.id = "kanjiItemDialogRedo";
      foot.append(redo);
    }
    // A Finished item can go back into reviews, as WaniKani's Resurrect does.
    if (stage >= srsApi.FINISHED) {
      const resurrect = button("grammar-button-outline", "Resurrect", () => {
        srsApi.resurrect(srs(), item.id, now());
        saveKanjiData();
        openItemDetail(item);
        if (view.screen === "dashboard") render();
      });
      resurrect.id = "kanjiItemDialogResurrect";
      resurrect.title = "Bring this item back into reviews, at Learning I";
      foot.append(resurrect);
    }
    // A kanji's page in Notes; the entry closes as Notes opens.
    if (item.type === "kanji") {
      const notes = notesSectionButton({ type: "kanji", id: item.character, label: item.character },
        { tooltip: "Open this kanji's page in Notes", before: () => dialog.close() });
      notes.id = "kanjiItemDialogNotes";
      foot.append(notes);
    }
    // The learner's own synonyms and notes sit on the side panel, under the
    // meaning, so the entry still fits without scrolling.
    side.append(head, glyph, meaning);
    if (record) {
      const notes = makeUserNotes(item, { compact: true });
      notes.classList.add("kh-detail-notes");
      side.append(notes);
    }
    side.append(foot);

    const main = make("div", "grammar-detail-main kh-detail-main");
    const close = button("icon-button dialog-close grammar-detail-close", "×", () => dialog.close());
    close.setAttribute("aria-label", "Close");
    const columns = make("div", "grammar-detail-columns");
    const left = make("div", "grammar-detail-column");
    const right = make("div", "grammar-detail-column");
    const story = item.type === "radical" ? mnemonics.radicalMnemonic(item.character) : item.type === "kanji" ? mnemonics.kanjiMnemonic(item.character) : null;

    if (item.type === "radical") {
      left.append(detailSection("Name", detailChips([item.name], false), make("p", "grammar-detail-note", "Radicals are the parts kanji are built from. Reviews ask for the name only.")));
      if (story) left.append(detailSection("Mnemonic", mnemonicText(story)));
      const linksRow = make("div", "grammar-detail-links");
      item.kanji.map((character) => course.byId.get(srsApi.kanjiItemId(character))).filter(Boolean)
        .forEach((part) => linksRow.append(detailLink(part, () => openItemDetail(part))));
      right.append(detailSection("Found in", linksRow));
    } else if (item.type === "kanji") {
      // The reading lessons teach comes first and stands out; reviews want
      // that kind of reading.
      const readings = [item.taughtReading, ...[...item.entry.onReadings, ...item.entry.kunReadings].filter((reading) => reading !== item.taughtReading)];
      const chips = detailChips(readings);
      chips.firstElementChild?.classList.add("is-taught");
      const kindName = item.entry.onReadings.includes(item.taughtReading) ? "on'yomi" : "kun'yomi";
      left.append(detailSection("Readings", chips,
        make("p", "grammar-detail-note", `Lessons teach ${item.taughtReading} (${kindName}). On'yomi: ${item.entry.onReadings.join("、") || "none taught"}. Kun'yomi: ${item.entry.kunReadings.join("、") || "none taught"}.`)));
      if (story) left.append(detailSection("Mnemonics", mnemonicText(story.meaning), mnemonicText(story.readingMnemonic)));
      const examples = make("div", "grammar-detail-more-examples");
      item.entry.words.slice(0, 4).forEach((word) => {
        const row = make("div", "grammar-detail-example-row");
        const text = japanese("p", "");
        presentation.renderWord(text, word, { showFurigana: true });
        // A short gloss: the first meaning, without its example in brackets.
        row.append(text, make("p", "", word.meanings[0].replace(/\s*\([^)]*\)/g, "")));
        examples.append(withListen(row, word));
      });
      const parts = make("div", "grammar-detail-links");
      item.radicalIds.map((id) => course.byId.get(id)).filter(Boolean).forEach((part) => parts.append(detailLink(part, () => openItemDetail(part))));
      right.append(detailSection("Made of", parts));
      if (examples.childElementCount) right.append(detailSection("Words", examples));
    } else {
      const note = noteFor(item);
      left.append(detailSection(item.word.meanings.length > 1 ? "Meanings" : "Meaning", detailChips(item.word.meanings, false),
        note ? make("p", "grammar-detail-note", note.meaning) : item.word.partOfSpeech ? make("p", "grammar-detail-note", item.word.partOfSpeech) : null));
      const readingChips = detailChips([item.word.kana, ...(item.word.alternateReadings || [])].filter(Boolean));
      readingChips.querySelectorAll(".grammar-formation-chip").forEach((chip) => {
        const say = listen(chip.textContent.replace(/～/g, ""), chip.textContent);
        if (say) chip.after(say);
      });
      left.append(detailSection("Reading", readingChips,
        note ? make("p", "grammar-detail-note", note.reading) : null));
      const parts = make("div", "grammar-detail-links");
      item.kanjiIds.map((id) => course.byId.get(id)).filter(Boolean).forEach((part) => parts.append(detailLink(part, () => openItemDetail(part), item)));
      right.append(detailSection("Kanji in this word", parts));
      // Other course words written with the same kanji, to see it at work.
      const related = course.items.filter((other) => other.type === "word" && other.id !== item.id
        && other.kanjiIds.some((id) => item.kanjiIds.includes(id))).slice(0, note ? 2 : 4);
      if (related.length) {
        const rows = make("div", "grammar-detail-more-examples");
        related.forEach((other) => {
          const row = make("div", "grammar-detail-example-row");
          const text = japanese("p", "");
          presentation.renderWord(text, other.word, { showFurigana: true });
          row.append(text, make("p", "", other.word.meanings[0]));
          rows.append(withListen(row, other.word));
        });
        left.append(detailSection("Words with the same kanji", rows));
      }
    }
    // Kept short so the entry fits the window without scrolling.
    if (item.type !== "radical") {
      left.append(makeExampleSentences(itemText(item), 1, noteFor(item)?.sentence));
      right.append(detailSection("Learn it in Grammar", makeGrammarLinks(itemText(item), 2)));
    }
    if (record) {
      const answers = record.correct + record.incorrect;
      right.append(detailSection("Your answers", make("p", "grammar-detail-note", answers
        ? `${record.correct} of ${answers} reviews right${record.learnedAt ? `, learned ${new Date(record.learnedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : ""}.`
        : "No reviews yet.")));
    }
    columns.append(left, right);
    main.append(close, columns);
    shell.append(side, main);
    dialog.replaceChildren(shell);
    if (!dialog.open) dialog.showModal();
    close.focus();
  }

  // An extra kanji, one Grammar writes but the N5 course doesn't teach yet
  // (shared/kanji-extra-data.js): the same entry layout, marked as planned,
  // with its readings, everyday words, a lesson sentence and the lessons
  // that use it. No mnemonics or parts until the course teaches it.
  function openExtraDetail(entry) {
    const dialog = detailElements();
    const shell = make("div", "grammar-detail-shell");
    const side = make("aside", `grammar-detail-side kh-detail-side ${TYPE_CLASS.kanji} is-planned`);
    side.dataset.colour = TYPE_TOKENS.kanji;
    const head = make("div", "grammar-detail-side-head");
    head.append(make("span", "", `Kanji · ${entry.jlpt} · ${plural(entry.strokes, "stroke")}`), make("span", "", "Planned for a future update"));
    const glyph = japanese("h2", "grammar-detail-pattern", entry.character);
    glyph.id = "kanjiItemDialogGlyph";
    glyph.dataset.length = "1";
    const meaning = make("p", "grammar-detail-meaning", entry.meanings.slice(0, 2).join(", "));
    const foot = make("div", "grammar-detail-side-foot");
    foot.append(make("p", "grammar-detail-log-state", `Beyond N5: the Kanji course will teach it in a later level.`));
    side.append(head, glyph, meaning, foot);

    const main = make("div", "grammar-detail-main kh-detail-main");
    const close = button("icon-button dialog-close grammar-detail-close", "×", () => dialog.close());
    close.setAttribute("aria-label", "Close");
    const columns = make("div", "grammar-detail-columns");
    const left = make("div", "grammar-detail-column");
    const right = make("div", "grammar-detail-column");
    const readings = [...entry.onReadings, ...entry.kunReadings];
    if (readings.length) {
      left.append(detailSection("Readings", detailChips(readings),
        make("p", "grammar-detail-note", `On'yomi: ${entry.onReadings.join("、") || "none"}. Kun'yomi: ${entry.kunReadings.join("、") || "none"}.`)));
    }
    left.append(makeExampleSentences(entry.character, 1));
    const words = root.KanjiExtra?.wordsFor(entry.character, 4) || [];
    // A kanji only Vocab's words write (僕, 挨拶): the Vocab course's words
    // with it, shortest first, where the N5 list has none.
    if (!words.length && root.VocabCourse) {
      const written = (word) => (word.segments || []).map((segment) => (typeof segment === "string" ? segment : segment.base)).join("") || word.expression;
      const seen = new Set();
      root.VocabCourse.LESSONS.flatMap((lesson) => lesson.words).map((id) => root.VocabCourse.wordById(id))
        .filter((word) => word && written(word).includes(entry.character) && !seen.has(written(word)) && seen.add(written(word)))
        .sort((left, right) => written(left).length - written(right).length)
        .slice(0, 4).forEach((word) => words.push(word));
    }
    if (words.length) {
      const examples = make("div", "grammar-detail-more-examples");
      words.forEach((word) => {
        const row = make("div", "grammar-detail-example-row");
        const text = japanese("p", "");
        presentation.renderWord(text, word, { showFurigana: true });
        row.append(text, make("p", "", String(word.meanings?.[0] || "").replace(/\s*\([^)]*\)/g, "")));
        examples.append(row);
      });
      right.append(detailSection("Words", examples));
    }
    right.append(detailSection("Learn it in Grammar", makeGrammarLinks(entry.character, 2)));
    columns.append(left, right);
    main.append(close, columns);
    shell.append(side, main);
    dialog.replaceChildren(shell);
    if (!dialog.open) dialog.showModal();
    close.focus();
  }

  // ---- A lesson's bar stays at the top while it scrolls ------------------------
  // Once the lesson's own top bar (with End lesson) scrolls out of view, the
  // page header hides and the progress bar pins to the top with a Back, as
  // Grammar's lessons do. Hiding the header gives the lesson more room, so a
  // short lesson could then fit, snap back to the top and bring the header
  // back, over and over. So it only pins when the lesson still scrolls
  // without the header, and unpins only near the top.

  const kanjiView = document.querySelector("#kanjiView");
  const kanjiHeader = kanjiView.querySelector(".kanji-header");
  let headerSpace = 0;

  function lessonPinned() {
    return kanjiView.classList.contains("is-lesson-pinned");
  }

  function updateLessonPin() {
    const bar = mount.querySelector(".kh-session-bar");
    if (view.screen !== "lesson" || !bar) {
      kanjiView.classList.remove("is-lesson-pinned");
      return;
    }
    const barBottom = bar.offsetTop + bar.offsetHeight;
    if (!lessonPinned()) {
      headerSpace = kanjiHeader.getBoundingClientRect().height + 16;
      const roomLeft = scroll.scrollHeight - scroll.clientHeight - headerSpace;
      if (scroll.scrollTop > barBottom && roomLeft > barBottom + 24) kanjiView.classList.add("is-lesson-pinned");
    } else if (scroll.scrollTop < barBottom / 2) {
      kanjiView.classList.remove("is-lesson-pinned");
    }
  }

  function watchLessonBar() {
    kanjiView.classList.remove("is-lesson-pinned");
    if (view.screen === "lesson") requestAnimationFrame(updateLessonPin);
  }

  scroll.addEventListener("scroll", updateLessonPin, { passive: true });

  // ---- Screens ---------------------------------------------------------------------

  function showDashboard() {
    view = { screen: "dashboard" };
    render();
    scroll.scrollTop = 0;
  }

  let notesClosed = false;
  function render() {
    // Moving on stops whatever is being said.
    voice()?.stop?.();
    if (view.screen === "lesson") renderLesson();
    else if (view.screen === "picker") renderPicker();
    else if (view.screen === "level") renderLevel();
    else if (view.screen === "quiz") renderQuiz();
    else if (view.screen === "summary") renderSummary();
    else renderDashboard();
    mount.dataset.screen = view.screen;
    // Full window while a quiz runs: the shared focus mode hides the sidebar,
    // and the Kanji header and tabs step aside.
    const quizzing = view.screen === "quiz";
    kanjiView.classList.toggle("is-quiz", quizzing);
    // A lesson quiz closes Notes until its summary shows; reviews and extra
    // study don't (notes-lock.js).
    const closeNotes = quizzing && view.kind === "lesson";
    if (closeNotes !== notesClosed) {
      notesClosed = closeNotes;
      void root.NotesLock?.set("kanji-quiz", closeNotes);
    }
    if (quizzing) setFocusPracticeOwner("kanji-quiz");
    else if (root.FocusPractice?.owner === "kanji-quiz") setFocusPracticeOwner(null);
    if (quizzing && !quizClock) quizClock = setInterval(tickQuizClock, 1000);
    watchLessonBar();
    headerBack.hidden = !["level", "picker"].includes(view.screen);
    if (view.screen !== "dashboard") scroll.scrollTop = 0;
    requestAnimationFrame(updateScrollbar);
  }

  root.KanjiHome = Object.freeze({
    render() {
      // Coming back to Home redraws the dashboard so counts are current; a
      // lesson or quiz in progress stays where it was.
      render();
    },
    deactivate() {},
    openPicker,
    openLevel,
    renderDictionary,
    openItemDetail,
    // A kanji's entry, as Grammar opens it from a unit's new kanji: the course
    // entry, or for an extra kanji its planned reference entry.
    openKanji(character) {
      const item = course.byId.get(srsApi.kanjiItemId(character));
      if (item) {
        openItemDetail(item);
        return true;
      }
      const extra = root.KanjiExtra?.entryByCharacter(character);
      if (extra) openExtraDetail(extra);
      return Boolean(extra);
    },
    screen: () => view.screen,
    // Retype can still undo the stage shown in the answer feedback.
    pendingReviewEvidence: () => view.kind === "review" && view.undo && view.results.length > view.undo.results
      ? { id: view.undo.id, before: view.undo.record } : null,
    // The question on screen, for tests: the item id and "meaning" or "reading".
    question: () => (view.screen === "quiz" ? currentQuestion() : null),
    course
  });
})(window);
