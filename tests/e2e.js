"use strict";

const assert = require("assert");
const path = require("path");
const { pathToFileURL } = require("url");
const fs = require("fs");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { ankiStatsFixture, ankiLargeHistoryFixture } = require("./support/anki-stats-fixture");

app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("disable-software-rasterizer");
app.commandLine.appendSwitch("no-sandbox");

useIsolatedProfile(app, "e2e");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  const window = new BrowserWindow({
    show: false,
    width: 1180,
    height: 760,
    backgroundThrottling: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  window.webContents.on("console-message", (event) => {
    if (event.level === "error") process.stderr.write(`Renderer error: ${event.message}\n`);
  });

  // The いらすとや pictures are git-ignored, so this run may or may not have
  // them. Level 1's 人 radical has one; the lesson must match what is on disk.
  const picturesPresent = fs.existsSync(path.resolve(__dirname, "../assets/illustrations/irasutoya/running_person/figure_running.png"));
  const indexUrl = `${pathToFileURL(path.resolve(__dirname, "../src/index.html")).href}?view=dashboard`;
  await window.loadURL(indexUrl);
  await wait(80);

  const result = await window.webContents.executeJavaScript(`
    (async () => {
      const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
      const waitFor = async (check, message) => {
        const startedAt = Date.now();
        while (Date.now() - startedAt < 5000) {
          if (check()) return;
          await new Promise((resolve) => setTimeout(resolve, 20));
        }
        throw new Error(typeof message === "function" ? message() : message);
      };
      const result = {};

      // Routine tasks can share the list with the tasks made here, so task
      // queries are scoped by title.
      const taskRow = (title) => Array.from(document.querySelectorAll(".accountability-task"))
        .find((row) => row.querySelector(".accountability-copy strong")?.textContent.includes(title));

      result.branding = document.title === "Skoura"
        && document.querySelector("#applicationVersion").textContent.trim().startsWith("Skoura");
      result.modulesLoaded = Boolean(
        window.TaskEngine
        && !window.VocabPresentation
        && !rendererControllers.has("vocab-drill")
        && !rendererControllers.has("anki-repair")
        && !rendererControllers.has("anki-stats")
        && !window.GrammarLessonsController
        && !window.GrammarLessonsData
      );
      result.stylesLoaded = getComputedStyle(document.body).overflow === "hidden"
        && getComputedStyle(document.querySelector(".app-sidebar")).display === "flex";
      const practiceNavigation = [...document.querySelectorAll(".sidebar-nav .sidebar-item")]
        .slice(2);
      result.practiceNavigationNamesAndOrder = practiceNavigation.map((item) => item.textContent.trim()).join("|")
        === "Kana|Grammar|Vocab|Kanji|Reading|Exam";
      // The current row is tinted and nothing marks its side. Every icon,
      // including the level mark, stands on its own with no tile or border.
      const activeRow = document.querySelector(".sidebar-item.active");
      result.sidebarActiveRowIsTintedWithoutStripe = getComputedStyle(activeRow).borderLeftWidth === "0px"
        && getComputedStyle(activeRow).backgroundColor !== "rgba(0, 0, 0, 0)";
      result.sidebarIconsHaveNoTile = [...document.querySelectorAll(".sidebar-item .sidebar-icon, #levelTrigger .level-mark")].every((icon) => {
        const style = getComputedStyle(icon);
        return style.backgroundColor === "rgba(0, 0, 0, 0)" && style.borderTopWidth === "0px" && style.boxShadow === "none";
      });
      result.readingHasNoRoutineTaskType = !document.querySelector('#taskType option[value="reading"]')
        && !taskEngine.TASK_TEMPLATES.some((template) => template.type === "reading");
      document.querySelector("#levelTrigger").click();
      result.levelPickerIsHonest = document.querySelectorAll("#levelOptions .level-option").length === 1
        && document.querySelector("#levelTriggerValue").textContent.trim() === "SJP-5 Japanese"
        && document.querySelector("#levelMenu").textContent.includes("Skoura teaches Japanese all the way to SJP-1 (JLPT N1). SJP-4 to SJP-1 are on the way.")
        && !document.querySelector("#levelMenu").textContent.includes("N4");
      document.querySelector("#levelTrigger").click();

      // First run: a fresh install is asked once whether to set up a routine.
      const routineSetup = document.querySelector("#routineSetupDialog");
      result.firstRunAsksAboutRoutine = routineSetup.open
        && !document.querySelector("#routineSetupIntro").hidden
        && document.querySelector("#routineSetupIntroTitle").textContent.trim() === "Choose your level"
        && document.querySelector("#routineSetupRetiredNote").hidden
        && accountability.tasks.length === 0;
      const todayEmptyIcon = document.querySelector(".dashboard-empty-icon");
      result.todayEmptyStateUsesTodayIcon = todayEmptyIcon?.getAttribute("src") === "../assets/icons/dashboard.png"
        && todayEmptyIcon.complete
        && todayEmptyIcon.naturalWidth > 0;
      document.querySelector("#routineSetupAccept").click();
      const setupLevels = [...document.querySelectorAll('#routineSetupChooser input[name="routineSetupLevel"]')];
      const setupTiers = [...document.querySelectorAll('#routineSetupChooser input[name="routineSetupTier"]')];
      const lightPreview = () => document.querySelector("#routineSetupTierLightPreview").textContent;
      result.routineChoicesOfferLevelsAndTiers = !document.querySelector("#routineSetupChoices").hidden
        && setupLevels.length === 0
        && document.querySelector("#routineSetupChoices .routine-setup-level").textContent.includes("SJP-5 · Beginner")
        && setupTiers.map((input) => input.value).join("|") === "light|steady|intensive"
        && setupTiers.find((input) => input.checked)?.value === "light"
        && !document.querySelector("#routineSetupUsesAnki").checked
        && lightPreview() === "Adds: Kana drills 5 min; Vocab deck today’s cards.";
      document.querySelector("#routineSetupKnowsKana").click();
      document.querySelector("#routineSetupUsesAnki").click();
      result.routinePreviewFollowsChoices = lightPreview() === "Adds: Vocab deck today’s cards; Anki 10 new words."
        && document.querySelector("#routineSetupTierIntensivePreview").textContent.includes("Grammar 2 lessons")
        && !document.querySelector("#routineSetupTierIntensivePreview").textContent.includes("Reading")
        && document.querySelector("#routineSetupPreview").textContent.includes("Anki10 new words");
      document.querySelector("#routineSetupBack").click();
      result.routineSetupBackReturnsToWelcome = routineSetup.open
        && !document.querySelector("#routineSetupIntro").hidden
        && document.querySelector("#routineSetupChoices").hidden;
      document.querySelector("#routineSetupDecline").click();
      await waitFor(
        () => document.activeElement === document.querySelector("#addTask"),
        "Add task did not receive focus after choosing manual setup."
      );
      result.buildOwnLeavesTodayEmpty = !routineSetup.open
        && accountability.onboarded === true
        && accountability.routine === null
        && accountability.tasks.length === 0
        && document.querySelector(".dashboard-empty")?.textContent.includes("Nothing planned for today")
        // Building their own Today keeps Anki on, Anki tile included.
        && document.querySelectorAll(".dashboard-empty .dashboard-quick-tile").length === 6
        && Boolean(document.querySelector('.dashboard-empty [data-template="anki-flashcards"]'))
        && ankiInUse === true
        && Boolean(document.querySelector(".dashboard-empty .dashboard-routine-banner"));
      result.profileUsesApprovedIcon = document.querySelector("#profileNav img")
        ?.getAttribute("src") === "../assets/icons/profile.png";
      const navIconVisibleSizes = [...document.querySelectorAll(".sidebar-item:not([hidden]) .sidebar-icon img")].map((image) => {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let left = canvas.width;
        let top = canvas.height;
        let right = 0;
        let bottom = 0;
        for (let y = 0; y < canvas.height; y += 1) {
          for (let x = 0; x < canvas.width; x += 1) {
            if (pixels[((y * canvas.width) + x) * 4 + 3] < 12) continue;
            left = Math.min(left, x);
            top = Math.min(top, y);
            right = Math.max(right, x + 1);
            bottom = Math.max(bottom, y + 1);
          }
        }
        const rect = image.getBoundingClientRect();
        return Math.max(
          ((right - left) / canvas.width) * rect.width,
          ((bottom - top) / canvas.height) * rect.height
        );
      });
      // The Today tick is an open mark, so it is drawn a little smaller than
      // the boxed icons to look the same size beside them.
      const tickVisibleSize = navIconVisibleSizes.shift();
      result.sidebarIconsShareVisualSize = Math.max(...navIconVisibleSizes) - Math.min(...navIconVisibleSizes) <= 1.5
        && tickVisibleSize < Math.min(...navIconVisibleSizes)
        && tickVisibleSize >= Math.min(...navIconVisibleSizes) * .8;
      const readingNav = document.querySelector("#readingNav");
      const readingIcon = readingNav.querySelector("img");
      readingNav.click();
      result.readingOpensFromSidebar = readingNav.getAttribute("aria-current") === "page"
        && !document.querySelector("#readingView").hidden
        && document.querySelector("#dashboardView").hidden
        && document.querySelector("#readingTitle").textContent === "Reading"
        && readingIcon.getAttribute("src") === "../assets/icons/reading.png"
        && readingIcon.complete && readingIcon.naturalWidth > 0;
      // Settings is a page of its own, opened from the sidebar.
      document.querySelector("#openSettings").click();
      await waitFor(() => !document.querySelector("#settingsView").hidden, "Settings did not open as a page.");
      result.settingsWorksBeforeVocabLoad = document.querySelector("#dashboardView").hidden
        && document.querySelector("#openSettings").getAttribute("aria-current") === "page"
        && !document.querySelector("dialog[open]")
        && !rendererControllers.has("vocab-drill");
      result.settingsPageHasEverySection = [...document.querySelectorAll("#settingsView .settings-group h2")]
        .map((heading) => heading.textContent.trim()).join("|")
        === "Daily routine|Appearance & startup|Reading & audio|Certificates|Connections|Data & backup|Help & about";
      result.releaseSettingsAreComplete = [
        "keepRunningInTray", "startWithWindows", "openLocalDataFolder",
        "exportBackup", "importBackup", "deleteAllLocalData", "copyDiagnostics",
        "reportProblem", "openPrivacy", "openLicenses", "applicationVersion",
        "notificationHealth", "settingsAnkiConnectHealth"
      ].every((id) => Boolean(document.querySelector("#" + id)))
        && document.querySelector(".settings-danger-card").textContent.includes("Uninstalling Skoura keeps your data");
      document.querySelector("#deleteAllLocalData").click();
      document.querySelector("#deleteAllDataAcknowledgement").value = "DELETE";
      document.querySelector("#deleteAllDataAcknowledgement").dispatchEvent(new Event("input", { bubbles: true }));
      result.deleteAllDataRequiresExplicitPhrase = document.querySelector("#deleteAllDataDialog").open
        && !document.querySelector("#confirmDeleteAllData").disabled;
      document.querySelector("#cancelDeleteAllData").click();
      document.querySelector("#openPrivacy").click();
      await tick();
      result.privacyOpensInStyledDialog = document.querySelector("#legalDialog").open
        && document.querySelector("#legalDialogTitle").textContent.includes("Skoura handles your data")
        && !document.querySelector("#legalDialogSummary").hidden;
      // Documents are drawn from their Markdown as headings and lists.
      const drawnDocument = renderLegalMarkdown(["# Title", "", "## Part", "", "One **two**", "three.", "", "- a", "  b", "1. c"].join(String.fromCharCode(10)));
      result.legalMarkdownIsDrawn = drawnDocument.map((node) => node.tagName).join("|") === "H3|P|UL|OL"
        && drawnDocument[1].textContent === "One two three."
        && drawnDocument[1].querySelector("strong")?.textContent === "two"
        && drawnDocument[2].textContent === "a b";
      document.querySelector("#closeLegalDialog").click();
      // Report a problem opens GitHub issues; the old copy-a-report box is gone.
      result.problemReportOpensGitHub = document.querySelector("#reportProblem").textContent.includes("GitHub")
        && !document.querySelector("#reportProblemDialog") && SKOURA_ISSUES_URL.endsWith("/skoura/issues");
      await showView("dashboard");

      const backupTestKeys = [...new Set([...BACKUP_KEYS, ACTIVE_SESSIONS_KEY, ANKI_CAPTURE_STATE_KEY])];
      const backupTestSnapshot = new Map(backupTestKeys.map((key) => [key, localStorage.getItem(key)]));
      localStorage.setItem(KANJI_PRACTICE_KEY, JSON.stringify({ progress: { "n5-kanji-4e00": { correct: 3 } } }));
      const completeBackup = await buildBackup();
      result.backupIncludesKanjiProgress = completeBackup.data[KANJI_PRACTICE_KEY]?.progress?.["n5-kanji-4e00"]?.correct === 3;
      result.backupRejectsInvalidVersion = readBackup(JSON.stringify({
        format: BACKUP_FORMAT,
        version: 0,
        data: { [SETTINGS_KEY]: { theme: "dark" } }
      })).error.includes("invalid version");
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ stale: true }));
      localStorage.setItem(ACTIVE_SESSIONS_KEY, JSON.stringify({ kana: { taskId: "unsafe-resume" } }));
      const replacementRestore = await applyBackupRestore({ [SETTINGS_KEY]: { theme: "light" } });
      result.backupRestoreIsAReplacement = replacementRestore.ok
        && localStorage.getItem(PROGRESS_KEY) === null
        && localStorage.getItem(KANJI_PRACTICE_KEY) === null;
      result.backupRestoreClearsActiveSessions = localStorage.getItem(ACTIVE_SESSIONS_KEY) === null
        && localStorage.getItem(ANKI_CAPTURE_STATE_KEY) === null;
      for (const [key, value] of backupTestSnapshot) {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      }

      document.querySelector("#kanjiNav").click();
      await waitFor(
        () => rendererControllers.has("kanji") && !document.querySelector("#kanjiView").hidden,
        "Kanji feature did not finish lazy loading"
      );
      result.kanjiNavigation = !document.querySelector("#kanjiView").hidden
        && document.querySelector("#kanjiNav").getAttribute("aria-current") === "page"
        && document.querySelector("#kanjiView h1").textContent.trim() === "Kanji";
      // Kanji opens on Home, the whole of it from the first visit: Today
      // points to the first lessons.
      await waitFor(() => document.querySelector("#kanjiHomeStartLessons"), "Kanji Home did not draw");
      result.kanjiOpensOnHome = !document.querySelector("#kanjiHomePage").hidden
        && document.querySelector("#kanjiHomeTab").getAttribute("aria-selected") === "true"
        && document.querySelector("#kanjiPracticePage").hidden
        && /first lessons/.test(document.querySelector(".kh-today-card").textContent)
        && document.querySelector(".kh-lessons-card") !== null
        && document.querySelector(".kh-accuracy-card") !== null
        && !document.querySelector("#kanjiHomeStartLessons").disabled;
      const kanjiItemsBeforeLesson = Object.keys(kanjiData.srs.items).length;
      document.querySelector("#kanjiHomeStartLessons").click();
      await tick();
      // The first lessons are level 1's radicals: a name and the kanji using it.
      const firstLessonItem = document.querySelector("#kanjiLessonTitle")?.textContent || "";
      const levelOneRadicals = KanjiHome.course.items.filter((item) => item.type === "radical" && item.level === 1);
      result.kanjiLessonTeachesFirstKanji = KanjiHome.screen() === "lesson"
        && document.querySelectorAll(".kh-lesson-step:not(.is-quiz)").length === 5
        && document.querySelector(".kh-lesson-hero.is-radical .kh-lesson-hero-text").textContent === levelOneRadicals[0].character
        && firstLessonItem === levelOneRadicals[0].name
        && [...document.querySelectorAll(".kh-lesson-tab")].map((tab) => tab.textContent).join() === "Name,Examples";
      // Each lesson item's picture: shown and loaded when the file is there,
      // and otherwise gone with the hero laid out as for an item without one.
      const pictureChecks = [];
      const checkLessonPicture = async () => {
        const hero = document.querySelector(".kh-lesson-hero");
        const img = hero?.querySelector(".kh-lesson-hero-picture");
        if (img && !(img.complete && img.naturalWidth > 0)) {
          await new Promise((resolve) => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
            setTimeout(resolve, 1000);
          });
          await tick();
        }
        const shown = hero?.querySelector(".kh-lesson-hero-picture");
        pictureChecks.push({ shown: Boolean(shown), loaded: !shown || shown.naturalWidth > 0, laidOut: Boolean(hero) && Boolean(shown) === hero.classList.contains("has-picture") });
      };
      await checkLessonPicture();
      while (KanjiHome.screen() === "lesson") {
        document.querySelector("#kanjiLessonNext").click();
        await tick();
        if (KanjiHome.screen() === "lesson") await checkLessonPicture();
      }
      result.kanjiLessonPicturesMatchFiles = pictureChecks.length > 0
        && pictureChecks.every((check) => check.loaded && check.laidOut)
        && pictureChecks.some((check) => check.shown) === ${JSON.stringify(picturesPresent)};
      const answerKanjiQuestion = (right) => {
        const question = KanjiHome.question();
        const answers = KanjiSrs.answersFor(KanjiHome.course.byId.get(question.id));
        document.querySelector("#kanjiQuizInput").value = right
          ? (question.ask === "meaning" ? answers.meanings[0] : answers.readings[0])
          : (question.ask === "meaning" ? "not this" : "ぬ");
        document.querySelector(".kh-quiz-form").requestSubmit();
      };
      answerKanjiQuestion(false);
      result.kanjiQuizShowsMistake = document.querySelector("#kanjiQuizInput").classList.contains("is-wrong")
        && document.querySelector("#kanjiQuizFeedback").textContent.includes("Not quite");
      // Retype takes the answer back without it counting, and puts it back to
      // edit, as WaniKani's Double-Check does.
      const missedAnswer = document.querySelector("#kanjiQuizInput").value;
      document.querySelector("#kanjiQuizRetype").click();
      await tick();
      result.kanjiRetypeTakesAnswerBack = document.querySelector(".kh-focus-score").textContent === "0/0"
        && !document.querySelector("#kanjiQuizInput").readOnly
        && document.querySelector("#kanjiQuizInput").value === missedAnswer
        && !document.querySelector("#kanjiQuizInput").classList.contains("is-wrong");
      answerKanjiQuestion(false);
      document.querySelector(".kh-quiz-form").requestSubmit();
      let kanjiQuizGuard = 0;
      while (KanjiHome.screen() === "quiz" && kanjiQuizGuard < 40) {
        answerKanjiQuestion(true);
        document.querySelector(".kh-quiz-form").requestSubmit();
        kanjiQuizGuard += 1;
      }
      await tick();
      const savedKanjiSrs = JSON.parse(localStorage.getItem(KANJI_PRACTICE_KEY)).srs;
      result.kanjiLessonStartsReviews = KanjiHome.screen() === "summary"
        && Object.keys(kanjiData.srs.items).length === kanjiItemsBeforeLesson + 5
        && levelOneRadicals.slice(0, 5).every((item) => savedKanjiSrs.items[item.id]?.stage === 1);
      document.querySelector("#kanjiSummaryHome").click();
      await tick();
      result.kanjiHomeCountsTheLesson = document.querySelectorAll(".kh-spread-part.is-radical").length === 1
        && document.querySelector(".kh-forecast") !== null;
      // After the first lesson, Today says what to do next and the days in a row.
      result.kanjiHomeShowsToday = document.querySelector("#kanjiTodayTitle")?.textContent === KanjiSrs.todaysLessons(KanjiHome.course, kanjiData.srs, Date.now()).today.length + " lessons left today"
        && document.querySelector(".kh-streak-label strong")?.textContent === "1"
        && !document.querySelector(".kh-today-card button")
        && document.querySelectorAll(".kh-type-box").length === 3;
      // Lessons per day and per batch, from the Kanji gear, change today's
      // lessons and the batch a lesson takes; then back to 15 and 5.
      const setGear = (selector, value) => {
        const select = document.querySelector(selector);
        select.value = String(value);
        select.dispatchEvent(new Event("change", { bubbles: true }));
      };
      setGear("#kanjiDailyLessons", 10);
      setGear("#kanjiLessonBatch", 3);
      await tick();
      result.kanjiGearLessonSettings = kanjiData.srs.dailyLessons === 10 && kanjiData.srs.lessonBatch === 3
        && JSON.parse(localStorage.getItem(KANJI_PRACTICE_KEY)).srs.dailyLessons === 10
        && document.querySelector("#kanjiTodayTitle")?.textContent === "5 lessons left today";
      setGear("#kanjiDailyLessons", 15);
      setGear("#kanjiLessonBatch", 5);
      await tick();
      // Vacation mode, from the Kanji gear, pauses every review timer.
      const vacation = document.querySelector("#kanjiVacation");
      vacation.checked = true;
      vacation.dispatchEvent(new Event("change", { bubbles: true }));
      await tick();
      result.kanjiVacationPauses = Boolean(kanjiData.srs.vacationSince)
        && document.querySelector("#kanjiVacationBanner") !== null
        && document.querySelector("#kanjiHomeStartLessons").disabled
        && KanjiSrs.dueReviews(KanjiHome.course, kanjiData.srs, Date.now() + 30 * 86400000).length === 0;
      vacation.checked = false;
      vacation.dispatchEvent(new Event("change", { bubbles: true }));
      await tick();
      result.kanjiVacationEnds = !kanjiData.srs.vacationSince && document.querySelector("#kanjiVacationBanner") === null;
      // A new level shows its card until Got it. Every item Known locks
      // Lessons; every item Finished locks Reviews too, and the rest of Home stays.
      const srsBeforeFinishLine = JSON.stringify(kanjiData.srs);
      const setStage = (item, stage) => {
        kanjiData.srs.items[item.id] = { stage, dueAt: stage >= 9 ? 0 : Date.now() + 86400000, learnedAt: Date.now() - 86400000, reviewedAt: 0, knownAt: stage >= 5 ? Date.now() : 0, correct: 1, incorrect: 0, migrated: false };
      };
      KanjiHome.course.items.filter((item) => item.level === 1 && item.type !== "word").forEach((item) => setStage(item, 5));
      kanjiData.srs.levelSeen = 1;
      KanjiHome.render();
      await tick();
      result.kanjiLevelUpShows = document.querySelector("#kanjiLevelUpTitle")?.textContent === "Level 2 is open"
        && document.querySelectorAll(".kh-levelup-card .kh-item-tile").length === 12;
      document.querySelector("#kanjiLevelUpDone").click();
      await tick();
      result.kanjiLevelUpDismisses = !document.querySelector("#kanjiLevelUpTitle") && kanjiData.srs.levelSeen === 2;
      // Left alone, the card goes with the next lesson.
      kanjiData.srs.levelSeen = 1;
      KanjiHome.render();
      await tick();
      const cardBeforeLesson = document.querySelector("#kanjiLevelUpTitle") !== null;
      document.querySelector("#kanjiHomeStartLessons").click();
      await tick();
      document.querySelector("#kanjiHeaderBack:not([hidden]), #kanjiHomeBack")?.click();
      KanjiHome.render();
      await tick();
      result.kanjiLevelUpGoesWithLesson = cardBeforeLesson && kanjiData.srs.levelSeen === 2 && !document.querySelector("#kanjiLevelUpTitle");
      KanjiHome.course.items.forEach((item) => setStage(item, 6));
      // Once everything is Known, a level-up card that was left gives way.
      kanjiData.srs.levelSeen = 1;
      KanjiHome.render();
      await tick();
      result.kanjiAllKnownLocksLessons = document.querySelector("#kanjiKnownTitle") !== null
        && !document.querySelector("#kanjiLevelUpTitle")
        && document.querySelector(".kh-lessons-card.is-locked #kanjiHomeStartLessons")?.disabled === true
        && !document.querySelector(".kh-reviews-card.is-locked");
      // The finish-line card minimizes to one line, remembered, and shows again.
      document.querySelector("#kanjiFinishToggle").click();
      await tick();
      result.kanjiFinishCardMinimizes = document.querySelector(".kh-finish-card.is-minimized #kanjiKnownTitle") !== null
        && !document.querySelector(".kh-finish-card .kh-finish-bar")
        && kanjiData.home?.finishMinimized === true
        && document.querySelector("#kanjiFinishToggle").getAttribute("aria-expanded") === "false";
      document.querySelector("#kanjiFinishToggle").click();
      await tick();
      result.kanjiFinishCardMinimizes = result.kanjiFinishCardMinimizes && document.querySelector(".kh-finish-card .kh-finish-bar") !== null;
      KanjiHome.course.items.forEach((item) => setStage(item, 9));
      KanjiHome.render();
      await tick();
      result.kanjiFinishLine = document.querySelector("#kanjiFinishedTitle")?.textContent === "N5 kanji finished"
        && document.querySelector(".kh-reviews-card.is-locked #kanjiHomeStartReviews")?.disabled === true
        && document.querySelector(".kh-lessons-card.is-locked") !== null
        && !document.querySelector("#kanjiTodayTitle")
        && document.querySelector(".kh-forecast-card") !== null
        && document.querySelector(".kh-spread-card") !== null;
      kanjiData.srs = JSON.parse(srsBeforeFinishLine);
      saveKanjiData();
      KanjiHome.render();
      await tick();
      // Your own synonym and note, added on a dictionary entry's side panel,
      // are saved, and the synonym then counts as an answer in reviews.
      const srsBeforeReviews = JSON.stringify(kanjiData.srs);
      const reviewRadicals = levelOneRadicals.slice(0, 5);
      reviewRadicals.forEach((item) => { kanjiData.srs.items[item.id] = { ...kanjiData.srs.items[item.id], stage: 3, dueAt: Date.now() - 1000 }; });
      const synonymRadical = reviewRadicals[0];
      const notesButton = (dialog, text) => [...dialog.querySelectorAll(".kh-detail-notes button")].find((node) => node.textContent === text);
      KanjiHome.openItemDetail(synonymRadical);
      const notesEntry = document.querySelector("#kanjiItemDialog");
      notesButton(notesEntry, "Add a synonym").click();
      notesEntry.querySelector(".kh-user-input").value = "zigzag hat";
      notesEntry.querySelector(".kh-user-save").click();
      notesButton(notesEntry, "Add a name note").click();
      notesEntry.querySelector(".kh-user-textarea").value = "Looks like a little hat";
      notesEntry.querySelector(".kh-user-save").click();
      const savedCustom = JSON.parse(localStorage.getItem(KANJI_PRACTICE_KEY)).srs.custom?.[synonymRadical.id];
      result.kanjiUserNotesSave = savedCustom?.synonyms.join() === "zigzag hat"
        && savedCustom.meaningNote === "Looks like a little hat"
        && notesEntry.querySelector(".kh-detail-notes .kh-user-chip")?.textContent.startsWith("zigzag hat")
        && notesEntry.querySelector(".kh-detail-notes .kh-user-note")?.textContent === "Looks like a little hat"
        // A long note is cut to a few lines, never scrolled; hovering shows it all.
        && notesEntry.querySelector(".kh-detail-notes .kh-user-note").title === "Looks like a little hat"
        && getComputedStyle(notesEntry.querySelector(".kh-detail-notes .kh-user-note")).overflowY === "hidden";
      // A synonym as long as allowed stays inside the side panel.
      notesButton(notesEntry, "Add another").click();
      notesEntry.querySelector(".kh-user-input").value = "d".repeat(40);
      notesEntry.querySelector(".kh-user-save").click();
      await tick();
      const longChip = [...notesEntry.querySelectorAll(".kh-detail-notes .kh-user-chip")].pop().getBoundingClientRect();
      const notesSide = notesEntry.querySelector(".kh-detail-side").getBoundingClientRect();
      result.kanjiLongSynonymFits = longChip.right <= notesSide.right + 1 && longChip.left >= notesSide.left - 1
        && KanjiSrs.customFor(kanjiData.srs, synonymRadical.id).synonyms.includes("d".repeat(32));
      KanjiSrs.setCustom(kanjiData.srs, synonymRadical.id, { synonyms: ["zigzag hat"] });
      saveKanjiData();
      notesEntry.close();
      // In a review, Retype takes back an answer that finished an item, and
      // its new stage with it; Backspace does the same.
      KanjiHome.render();
      await tick();
      document.querySelector("#kanjiHomeStartReviews").click();
      await tick();
      const answerReview = () => {
        const question = KanjiHome.question();
        const item = KanjiHome.course.byId.get(question.id);
        document.querySelector("#kanjiQuizInput").value = item.id === synonymRadical.id ? "zigzag hat" : KanjiSrs.answersFor(item).meanings[0];
        document.querySelector(".kh-quiz-form").requestSubmit();
        return item;
      };
      const stageNow = (item) => kanjiData.srs.items[item.id].stage;
      const firstReviewed = answerReview();
      const movedUp = stageNow(firstReviewed) === 4 && document.querySelector("#kanjiQuizInput").classList.contains("is-correct");
      document.querySelector("#kanjiQuizRetype").click();
      await tick();
      const retyped = stageNow(firstReviewed) === 3
        && JSON.parse(localStorage.getItem(KANJI_PRACTICE_KEY)).srs.items[firstReviewed.id].stage === 3
        && document.querySelector(".kh-focus-score").textContent === "0/0"
        && !document.querySelector("#kanjiQuizInput").readOnly;
      result.kanjiReviewRetypeRestoresStage = movedUp && retyped;
      document.querySelector(".kh-quiz-form").requestSubmit();
      const backspace = new KeyboardEvent("keydown", { key: "Backspace", bubbles: true, cancelable: true });
      document.querySelector("#kanjiQuizInput").dispatchEvent(backspace);
      await tick();
      result.kanjiBackspaceRetypes = backspace.defaultPrevented
        && stageNow(firstReviewed) === 3
        && !document.querySelector("#kanjiQuizInput").readOnly
        && document.querySelector("#kanjiQuizInput").value !== "";
      // The synonym is accepted when its radical comes up.
      let synonymAccepted = firstReviewed.id === synonymRadical.id && movedUp;
      document.querySelector(".kh-quiz-form").requestSubmit();
      for (let guard = 0; KanjiHome.screen() === "quiz" && guard < 10; guard += 1) {
        document.querySelector(".kh-quiz-form").requestSubmit();
        if (KanjiHome.screen() !== "quiz") break;
        const reviewed = answerReview();
        if (reviewed.id === synonymRadical.id) synonymAccepted = document.querySelector("#kanjiQuizInput").classList.contains("is-correct");
      }
      result.kanjiSynonymCountsInReviews = synonymAccepted && reviewRadicals.every((item) => stageNow(item) === 4);
      if (KanjiHome.screen() === "quiz") document.querySelector("#kanjiQuizEnd").click();
      await tick();
      // The last answer ends on the summary; go back to Home.
      if (KanjiHome.screen() === "summary") document.querySelector("#kanjiSummaryHome").click();
      await tick();
      // Resurrect brings a Finished item back into reviews at Learning I.
      kanjiData.srs.items[synonymRadical.id] = { ...kanjiData.srs.items[synonymRadical.id], stage: KanjiSrs.FINISHED, dueAt: 0 };
      KanjiHome.openItemDetail(synonymRadical);
      document.querySelector("#kanjiItemDialogResurrect").click();
      await tick();
      const resurrected = JSON.parse(localStorage.getItem(KANJI_PRACTICE_KEY)).srs.items[synonymRadical.id];
      result.kanjiResurrectReturnsToLearning = resurrected.stage === 1
        && resurrected.dueAt > Date.now()
        && document.querySelector("#kanjiItemDialog").open
        && !document.querySelector("#kanjiItemDialogResurrect")
        && document.querySelector("#kanjiItemDialog .grammar-detail-side-head").textContent.includes(KanjiSrs.stageName(1));
      document.querySelector("#kanjiItemDialog").close();
      kanjiData.srs = JSON.parse(srsBeforeReviews);
      saveKanjiData();
      KanjiHome.render();
      await tick();
      // "See All" shows a level's items; kanji whose radicals aren't known
      // yet are locked.
      document.querySelector(".kh-type-box.is-kanji").click();
      await tick();
      result.kanjiLevelShowsLocked = KanjiHome.screen() === "level"
        && document.querySelectorAll(".kh-tile").length === KanjiSrs.LEVELS[0].length
        && document.querySelectorAll(".kh-tile.is-locked").length === KanjiSrs.LEVELS[0].length
        && document.querySelector(".kh-tile.is-locked .kh-lock-line").textContent.includes("to unlock")
        && !document.querySelector("#kanjiHeaderBack").hidden;
      // The Lesson Picker: once a kanji's radicals are known, it can be
      // picked, and its lesson shows readings and the Grammar lessons using it.
      const srsBeforePicker = JSON.stringify(kanjiData.srs);
      levelOneRadicals.forEach((item) => { kanjiData.srs.items[item.id] = { stage: 5, dueAt: Date.now() + 86400000, learnedAt: 1, reviewedAt: 0, knownAt: 1, correct: 0, incorrect: 0 }; });
      KanjiHome.openPicker();
      await tick();
      // 本: a level 1 kanji Grammar Unit 1 writes, built from two parts.
      const lessonKanji = "本";
      const firstKanjiId = KanjiSrs.kanjiItemId(lessonKanji);
      const pickerOption = document.querySelector('.kh-picker-option[data-item-id="' + firstKanjiId + '"]');
      pickerOption?.click();
      result.kanjiPickerSelects = KanjiHome.screen() === "picker"
        && pickerOption?.getAttribute("aria-pressed") === "true"
        && document.querySelector("#kanjiPickerStart").textContent.includes("Start 1 lesson");
      document.querySelector("#kanjiPickerStart").click();
      await tick();
      result.kanjiPickerStartsLesson = KanjiHome.screen() === "lesson"
        && document.querySelector(".kh-lesson-hero.is-kanji .kh-lesson-hero-text").textContent === lessonKanji
        && document.querySelector("#kanjiLessonTitle").textContent === KanjiFoundation.entryByCharacter(lessonKanji).meanings[0]
        && document.querySelectorAll(".kh-lesson-section .kh-part").length > 1;
      document.querySelector("#kanjiLessonTab-reading").click();
      await tick();
      result.kanjiLessonTeachesReadings = document.querySelectorAll(".kh-lesson-panel .kh-reading").length > 0;
      document.querySelector("#kanjiLessonTab-vocabulary").click();
      await tick();
      await waitFor(() => document.querySelector(".kh-grammar-link"), "Kanji lesson did not list its Grammar lessons");
      result.kanjiLessonLinksGrammar = document.querySelector(".kh-grammar-link").textContent.includes("Unit 1")
        && document.querySelector(".kh-grammar-links [data-first-unit]")?.dataset.firstUnit === "1";
      document.querySelector("#kanjiHomeBack").click();
      kanjiData.srs = JSON.parse(srsBeforePicker);
      KanjiHome.render();
      await tick();
      // "Hide furigana for kanji I've mastered" drops a Grammar word's
      // furigana only when every kanji in it is at stage V or above.
      const grammarForFurigana = await ensureGrammarLessonsFeature();
      const kanjiBeforeMastery = localStorage.getItem(KANJI_PRACTICE_KEY);
      const masteredRecord = JSON.parse(kanjiBeforeMastery);
      ["日", "本"].forEach((character) => { masteredRecord.srs.items[KanjiSrs.kanjiItemId(character)] = { stage: 5 }; });
      localStorage.setItem(KANJI_PRACTICE_KEY, JSON.stringify(masteredRecord));
      hideMasteredFurigana = true;
      const furiganaHidden = grammarForFurigana.renderMarkup(document.createElement("p"), "[日本|にほん]と[日本人|にほんじん]");
      hideMasteredFurigana = false;
      const furiganaShown = grammarForFurigana.renderMarkup(document.createElement("p"), "[日本|にほん]と[日本人|にほんじん]");
      localStorage.setItem(KANJI_PRACTICE_KEY, kanjiBeforeMastery);
      result.kanjiMasteredHidesGrammarFurigana = furiganaHidden.querySelectorAll("rt").length === 1
        && furiganaHidden.textContent.startsWith("日本と")
        && furiganaShown.querySelectorAll("rt").length === 2
        && window.KanjiProgress.isMastered("日") === false;
      result.kanjiFoundationComplete = KanjiFoundation.ENTRIES.length === 104
        && new Set(KanjiFoundation.ENTRIES.map((entry) => entry.character)).size === 104
        && KanjiFoundation.ENTRIES.every((entry) => entry.words.length > 0);
      // Practice is laid out like Kana's: set up, a full-window round, then
      // the results. Only kanji learned in a lesson can be chosen.
      const srsBeforePractice = JSON.stringify(kanjiData.srs);
      const kanaDirectionBeforeKanjiTab = selectedDirection;
      document.querySelector("#kanjiPracticeTab").click();
      await tick();
      result.kanjiPracticeNeedsLessons = document.querySelectorAll("#kanjiPracticeGroups .kana-cell").length === 0
        && document.querySelector("#kanjiPracticeGroups .kanji-practice-empty.grammar-log-empty") !== null
        && document.querySelector("#kanjiPracticeEmptyTitle")?.textContent === "Practice the kanji you learn"
        && Boolean(document.querySelector("#kanjiPracticeStartLessons")) && Boolean(document.querySelector("#kanjiPracticeGoToLessons"))
        && document.querySelector("#kanjiPracticeStart").disabled;
      const learnedForPractice = KanjiSrs.LEVELS[0].slice(0, 3).map((character) => KanjiSrs.kanjiItemId(character));
      const learnPracticeKanji = () => learnedForPractice.forEach((id) => {
        kanjiData.srs.items[id] = { stage: 1, dueAt: Date.now() + 3600000, learnedAt: 1, reviewedAt: 0, knownAt: 0, correct: 0, incorrect: 0 };
      });
      learnPracticeKanji();
      KanjiPractice.render();
      await tick();
      const practiceCells = [...document.querySelectorAll("#kanjiPracticeGroups .kana-cell")];
      result.kanjiPracticeListsLearnedOnly = practiceCells.length === 3
        && practiceCells.every((cell) => learnedForPractice.includes(cell.dataset.kanjiId))
        && document.querySelectorAll("#kanjiPracticeGroups .kana-table-section").length === 1;
      document.querySelector('[data-kanji-ask="meaning"]').click();
      document.querySelector("#kanjiPracticeGroups [data-kanji-action='select']").click();
      document.querySelector("#kanjiPracticePressEnter").checked = true;
      document.querySelector("#kanjiPracticePressEnter").dispatchEvent(new Event("change", { bubbles: true }));
      await tick();
      result.kanjiPracticeSelects = document.querySelectorAll("#kanjiPracticeGroups .kana-cell[aria-pressed='true']").length === 3
        && document.querySelector("#kanjiPracticeSummaryLine").textContent === "3 kanji selected"
        && !document.querySelector("#kanjiPracticeStart").disabled;
      result.kanjiAskDoesNotTriggerKanaListening = selectedDirection === kanaDirectionBeforeKanjiTab
        && document.querySelectorAll('#kanaView [data-direction].active').length === 1
        && document.querySelector('#kanaView [data-direction].active').dataset.direction === kanaDirectionBeforeKanjiTab;
      document.querySelector("#kanjiPracticeStart").click();
      await tick();
      const practiceQuestion = KanjiPractice.question();
      result.kanjiPracticeStarts = KanjiPractice.state() === "practice"
        && document.querySelector(".desktop-shell").classList.contains("is-focus-practice")
        && practiceQuestion?.ask === "meaning"
        && learnedForPractice.includes(practiceQuestion.id)
        && document.querySelector("#kanjiPracticePrompt").textContent === KanjiFoundation.entryById(practiceQuestion.id).character;
      const questionEntry = KanjiFoundation.entryById(practiceQuestion.id);
      document.querySelector("#kanjiPracticeInput").value = questionEntry.meanings[0];
      document.querySelector("#kanjiPracticeForm").requestSubmit();
      await tick();
      result.kanjiAnswerPersistsPractice = document.querySelector("#kanjiPracticeScore").textContent === "1/1"
        && kanjiData.progress[questionEntry.id].modes.meaning.correct === 1
        && document.querySelector("#kanjiPracticeFeedback").classList.contains("is-correct")
        && !document.querySelector("#kanjiPracticeNext").hidden
        && kanjiData.srs.items[questionEntry.id].stage === 1;
      // Enter moves on; a miss stays on screen, as in Kana, until one of its
      // answers is typed, and only the first attempt counts.
      document.querySelector("#kanjiPracticeForm").requestSubmit();
      await tick();
      const missedQuestion = KanjiPractice.question();
      document.querySelector("#kanjiPracticeInput").value = "zzzz";
      document.querySelector("#kanjiPracticeForm").requestSubmit();
      await tick();
      result.kanjiMissStaysOnScreen = KanjiPractice.question().state === "missed"
        && KanjiPractice.question().id === missedQuestion.id
        && document.querySelector("#kanjiPracticeFeedback").classList.contains("is-wrong")
        && document.querySelector("#kanjiPracticeScore").textContent === "1/2";
      document.querySelector("#kanjiPracticeInput").value = KanjiFoundation.entryById(missedQuestion.id).meanings[0];
      document.querySelector("#kanjiPracticeForm").requestSubmit();
      await tick();
      result.kanjiMissCarriesOn = KanjiPractice.question().state === "open"
        && document.querySelector("#kanjiPracticeScore").textContent === "1/2";
      document.querySelector("#kanjiPracticeEnd").click();
      await tick();
      result.kanjiSessionSaved = kanjiData.sessions.length === 1
        && KanjiPractice.state() === "summary"
        && document.querySelector("#kanjiPracticeResultsAccuracy").textContent === "50%"
        && document.querySelectorAll("#kanjiPracticeMissed li").length === 1;
      document.querySelector("#kanjiPracticeDone").click();
      await tick();
      result.kanjiPracticeReturnsToSetup = KanjiPractice.state() === "setup"
        && !document.querySelector(".desktop-shell").classList.contains("is-focus-practice");
      // Words practice the same way, and answers are checked as reviews check
      // them: a small typo in a meaning counts, as "Close enough".
      const practiceWord = "word:n5-hitotsu";
      kanjiData.srs.items[practiceWord] = { stage: 1, dueAt: Date.now() + 3600000, learnedAt: 1, reviewedAt: 0, knownAt: 0, correct: 0, incorrect: 0 };
      document.querySelector('[data-kanji-kind="word"]').click();
      await tick();
      result.kanjiPracticeWordsList = [...document.querySelectorAll("#kanjiPracticeGroups .kana-cell")].map((cell) => cell.dataset.kanjiId).join() === practiceWord
        && document.querySelector("#kanjiPracticeSummaryLine").textContent === "0 words selected";
      document.querySelector("#kanjiPracticeGroups [data-kanji-action='select']").click();
      document.querySelector("#kanjiPracticeStart").click();
      await tick();
      document.querySelector("#kanjiPracticeInput").value = "one thng";
      document.querySelector("#kanjiPracticeForm").requestSubmit();
      await tick();
      result.kanjiPracticeWordTypoCounts = KanjiPractice.question()?.id === practiceWord
        && document.querySelector("#kanjiPracticePrompt").textContent === "一つ"
        && document.querySelector("#kanjiPracticeScore").textContent === "1/1"
        && document.querySelector("#kanjiPracticeFeedbackTitle").textContent === "Close enough";
      document.querySelector("#kanjiPracticeEnd").click();
      await tick();
      result.kanjiPracticeWordsSaved = kanjiData.sessions[0].kind === "word"
        && document.querySelector("#kanjiPracticeResultsTitle").textContent === "Words round finished";
      document.querySelector("#kanjiPracticeDone").click();
      document.querySelector('[data-kanji-kind="kanji"]').click();
      await tick();
      kanjiData.srs = JSON.parse(srsBeforePractice);
      saveKanjiData();
      // Kanji has three tabs: progress lives on Home and in the Dictionary,
      // so there is no Mastery tab.
      result.kanjiTabsAreHomePracticeDictionary = [...document.querySelectorAll("#kanjiView .section-tab")]
        .map((tab) => tab.textContent.trim()).join("|") === "Home|Practice|Dictionary"
        && !document.querySelector("#kanjiReviewPage, #kanjiMasteryMount");
      // The Dictionary lists only what the learner has started: here the
      // five radicals from the lesson above.
      document.querySelector("#kanjiLibraryTab").click();
      await tick();
      const startedItems = Object.keys(kanjiData.srs.items).length;
      result.kanjiDictionaryShowsStartedOnly = document.querySelectorAll("#kanjiDictionaryMount .kh-dictionary-card").length === startedItems
        && startedItems === 5
        && document.querySelectorAll("#kanjiDictionaryMount .kh-dictionary-card.is-radical").length === 5
        && document.querySelector(".kh-dictionary-total strong").textContent === "5";
      const dictionarySearch = document.querySelector("#kanjiDictionarySearch");
      dictionarySearch.value = KanjiHome.course.items.find((item) => item.type === "radical").name;
      dictionarySearch.dispatchEvent(new Event("input", { bubbles: true }));
      await tick();
      result.kanjiDictionarySearches = document.querySelectorAll("#kanjiDictionaryMount .kh-dictionary-card").length >= 1
        && document.querySelectorAll("#kanjiDictionaryMount .kh-dictionary-card").length < 5;
      dictionarySearch.value = "";
      dictionarySearch.dispatchEvent(new Event("input", { bubbles: true }));
      // A learned item opens as a dictionary entry, like Grammar's: the glyph
      // on a tinted side panel, readings, words and its radicals, which open
      // in turn.
      const srsBeforeDictionary = JSON.stringify(kanjiData.srs);
      kanjiData.srs.items[KanjiSrs.kanjiItemId("日")] = { stage: 2, dueAt: Date.now() + 3600000, learnedAt: 1, reviewedAt: 0, knownAt: 0, correct: 3, incorrect: 1 };
      KanjiHome.renderDictionary();
      document.querySelector("#kanjiDictionaryMount button.kh-dictionary-card.is-kanji").click();
      await tick();
      const entryDialog = document.querySelector("#kanjiItemDialog");
      result.kanjiDetailIsUseful = entryDialog.open
        && entryDialog.querySelector(".grammar-detail-pattern").textContent === "日"
        && entryDialog.querySelector(".grammar-detail-side").classList.contains("is-kanji")
        && entryDialog.querySelectorAll(".grammar-formation-chip").length > 0
        && entryDialog.querySelectorAll(".grammar-detail-example-row").length > 0
        && entryDialog.textContent.includes("3 of 4 reviews right");
      entryDialog.querySelector(".kh-detail-part").click();
      await tick();
      result.kanjiDetailOpensParts = entryDialog.open && entryDialog.querySelector(".grammar-detail-side").classList.contains("is-radical");
      // Every entry fits the window whole, with nothing cut off at the bottom
      // and nothing to scroll.
      await ensureGrammarLessonsFeature();
      const entryOverflows = [];
      for (const item of KanjiHome.course.items) {
        KanjiHome.openItemDetail(item);
        await new Promise((resolve) => setTimeout(resolve, 0));
        const shellBottom = Math.min(entryDialog.querySelector(".grammar-detail-shell").getBoundingClientRect().bottom, innerHeight);
        // The columns and side panel grow with their content, so their bottom
        // edges are where the entry's content ends.
        const contentBottom = Math.max(...[...entryDialog.querySelectorAll(".grammar-detail-column, .grammar-detail-side > *")].map((node) => node.getBoundingClientRect().bottom));
        const main = entryDialog.querySelector(".grammar-detail-main");
        if (contentBottom > shellBottom + 1 || main.scrollHeight > main.clientHeight + 1) entryOverflows.push(item.id);
      }
      result.kanjiEntriesFitWithoutScrolling = entryOverflows.length === 0 || entryOverflows;
      // A word's entry explains its meaning and reading, and shows its own
      // example sentence (日本: "I want to go to Japan").
      KanjiHome.openItemDetail(KanjiHome.course.items.find((item) => item.type === "word" && item.word.id === "nihon"));
      await waitFor(() => entryDialog.querySelector(".kh-sentence"), "The word's example sentence did not show");
      result.kanjiWordEntryHasNotes = [...entryDialog.querySelectorAll(".grammar-detail-note")].some((node) => node.textContent.includes("where the sun comes from"))
        && [...entryDialog.querySelectorAll(".grammar-detail-note")].some((node) => node.textContent.includes("にっぽん"))
        && entryDialog.querySelector(".kh-sentence-en").textContent === "I want to go to Japan."
        && !entryDialog.querySelector(".kh-sentence .kh-sentence-from");
      entryDialog.close();
      kanjiData.srs = JSON.parse(srsBeforeDictionary);
      // Practice sets are gone: the Dictionary is only the dictionary.
      result.kanjiDictionaryHasNoPracticeSets = !document.querySelector("#kanjiDictionaryMount .kh-practice-sets, #kanjiCreateSet");

      document.querySelector("#dashboardNav").click();
      await tick();
      document.querySelector("#addTask").click();
      document.querySelector("#taskName").value = "Kanji accountability";
      document.querySelector("#taskType").value = "kanji";
      document.querySelector("#taskType").dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector('#taskKanjiModeField [data-kanji-mode="practice"]').click();
      document.querySelector("#taskForm").dispatchEvent(new Event("submit", {
        bubbles: true,
        cancelable: true
      }));
      await tick();
      const kanjiTask = taskRow("Kanji accountability");
      result.kanjiTaskCreated = Boolean(kanjiTask);
      result.kanjiTaskUsesApprovedIcon = kanjiTask
        ?.querySelector(".accountability-icon img")
        ?.getAttribute("src") === "../assets/icons/kanji.png";
      kanjiTask?.querySelector(".task-start")?.click();
      await waitFor(() => !document.querySelector("#kanjiView").hidden && !document.querySelector("#kanjiPracticePage").hidden, "Kanji task did not open Practice");
      result.kanjiTaskRoutesToPage = KanjiPractice.state() === "setup"
        && !document.querySelector("#kanjiPracticeTaskNote").hidden;
      learnPracticeKanji();
      KanjiPractice.render();
      await tick();
      document.querySelector("#kanjiPracticeStart").click();
      await tick();
      activeKanjiTask.activeElapsedMs = activeKanjiTask.durationSeconds * 1000;
      activeKanjiTask.lastTickAt = Date.now();
      activeKanjiTask.lastActivityAt = Date.now();
      updateKanjiAccountabilityTimer();
      await tick();
      result.kanjiTaskCompletesWithoutStoppingDrill = accountability.completions[completionKey(kanjiTask.dataset.taskId, localDateKey())] === true
        && activeKanjiTask.completed === true
        && KanjiPractice.hasRound()
        && document.querySelector("#kanjiTaskCountdownTime").textContent.includes("keep practicing");

      // A Kanji task's default is the day's reviews and lessons: Open goes to
      // Kanji Home, its line says what's waiting, and it ticks itself off once
      // nothing is left for today.
      document.querySelector("#dashboardNav").click();
      await tick();
      document.querySelector("#addTask").click();
      document.querySelector("#taskName").value = "Kanji daily";
      document.querySelector("#taskType").value = "kanji";
      document.querySelector("#taskType").dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("#taskForm").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await tick();
      const kanjiDailyRow = taskRow("Kanji daily");
      const kanjiDailyTask = accountability.tasks.find((item) => item.title === "Kanji daily");
      result.kanjiDailyTaskOpensHome = kanjiDailyTask?.kanjiMode === "daily"
        && kanjiDailyTask.durationMinutes === null
        && kanjiDailyRow?.querySelector(".task-start")?.textContent === "Open"
        && /One time · ([0-9]+ (review|lesson)|Nothing waiting)/.test(kanjiDailyRow?.textContent || "");
      kanjiDailyRow?.querySelector(".task-start")?.click();
      await waitFor(() => !document.querySelector("#kanjiView").hidden && !document.querySelector("#kanjiHomePage").hidden, "Kanji task did not open Kanji Home");
      result.kanjiDailyTaskOpensHome = result.kanjiDailyTaskOpensHome && KanjiHome.screen() === "dashboard";
      const srsBeforeDailyTask = JSON.stringify(kanjiData.srs);
      KanjiHome.course.items.forEach((item) => {
        kanjiData.srs.items[item.id] = { stage: 9, dueAt: 0, learnedAt: Date.now(), reviewedAt: Date.now(), knownAt: Date.now(), correct: 1, incorrect: 0, migrated: false };
      });
      kanjiData.srs.log[KanjiSrs.dateKey(Date.now())] = { reviews: 3, correct: 3, lessons: 0 };
      saveKanjiData();
      completeKanjiDailyTasks();
      const dailyDetail = accountability.completionDetails[completionKey(kanjiDailyTask.id, localDateKey())];
      result.kanjiDailyTaskTicksOff = accountability.completions[completionKey(kanjiDailyTask.id, localDateKey())] === true
        && dailyDetail?.method === "automatic";
      kanjiData.srs = JSON.parse(srsBeforeDailyTask);
      saveKanjiData();
      dismissHandoff();

      // Kana: Set up -> Practise (focus mode) -> Summary.
      document.querySelector("#kanaNav").click();
      await tick();
      const shell = document.querySelector(".desktop-shell");
      const sidebar = document.querySelector(".app-sidebar");
      const kanaPage = (state) => document.querySelector("#kanaView [data-practice-state='" + state + "']");
      const typeKana = (value) => {
        const input = document.querySelector("#answerInput");
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      // An answer that moves on at once: ん's "nn", not "n", which waits a
      // moment for a second n.
      const fullAnswer = (kana) => kana.answers.find((answer) => !kana.answers.some((other) => other !== answer && other.startsWith(answer))) || kana.answers[0];
      const pressKey = (key, target = document.activeElement || document.body) => target.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
      );
      result.kanaOpensOnSetup = !kanaPage("setup").hidden
        && kanaPage("practice").hidden
        && !shell.classList.contains("is-focus-practice")
        && document.querySelectorAll("#kanaTables .kana-table").length === 1
        && document.querySelectorAll("#kanaTables .kana-cell").length === 46
        && !document.querySelector("#kanaPracticePanel").hidden
        && document.querySelector("#kanaMasteryPanel").hidden
        && document.querySelector("#kanaHistoryPanel").hidden;

      const basicHiragana = HIRAGANA.filter((kana) => kana.category === "basic");
      const focusKey = kanaKey(basicHiragana[0]);
      const masteredKey = kanaKey(basicHiragana[1]);
      progress = {
        [focusKey]: { attempts: 10, correct: 5, totalResponseMs: 22000 },
        // Mastery needs steady evidence: right answers on days spread over a week.
        [masteredKey]: { attempts: 20, correct: 20, totalResponseMs: 18000, recent: "1111111111", correctDays: ["2026-10-01", "2026-10-03", "2026-10-06", "2026-10-09"] }
      };
      setKanaScript("hiragana");
      const onlyMainKana = () => {
        selectedKeys = new Set(basicHiragana.map(kanaKey));
        saveSettings();
        renderKanaSetup();
      };

      // The kana mastery map lives on Kana's Mastery tab, not on the setup
      // screen or on Profile. Mastery and History are tabs beside Practice.
      const setupHasNoMasteryOrQuickPicks = !document.querySelector("#kanaPracticePanel .kana-mastery-grid")
        && !document.querySelector("#kanaView .practice-quick-picks")
        && !document.querySelector("#profileView .kana-mastery-grid");
      document.querySelector("#kanaNav").click();
      await tick();
      document.querySelector("#kanaMasteryTab").click();
      setMasteryScript("hiragana");
      setMasteryCategory("basic");
      renderKanaMasteryMap();
      result.kanaMasteryMapIsOnKanaTab = setupHasNoMasteryOrQuickPicks
        && document.querySelector("#kanaMasterySummary").textContent.startsWith("1 of 104")
        && document.querySelectorAll("#kanaMasteryGrid .kana-mastery-cell").length === basicHiragana.length
        && document.querySelectorAll('#kanaMasteryGrid [data-state="focus"]').length === 1
        && document.querySelectorAll('#kanaMasteryGrid [data-state="mastered"]').length === 1;
      const masteryTabShows = !document.querySelector("#kanaMasteryPanel").hidden
        && document.querySelector("#kanaPracticePanel").hidden
        && document.querySelector("#kanaMasteryPanel").contains(document.querySelector("#kanaMasteryGrid"))
        && document.querySelectorAll("#kanaMasteryGrid .kana-mastery-cell").length === basicHiragana.length;
      const savedHistory = kanaHistory.sessions;
      kanaHistory.sessions = [
        { at: Date.now(), answers: 25, correct: 23, incorrect: 2, totalResponseMs: 50000, script: "katakana" },
        { at: Date.now() - 86400000, answers: 20, correct: 16, incorrect: 4, totalResponseMs: 60000, script: "hiragana" }
      ];
      document.querySelector("#kanaHistoryTab").click();
      const historyRows = [...document.querySelectorAll("#kanaHistoryList .kana-history-row")];
      const historyTabShows = !document.querySelector("#kanaHistoryPanel").hidden
        && document.querySelector("#kanaMasteryPanel").hidden
        && historyRows.length === 2
        && historyRows[0].querySelector(".kana-history-score").textContent === "23 / 25"
        && historyRows[0].querySelector(".kana-history-script").textContent === "Katakana"
        && document.querySelector("#kanaHistoryStats").textContent.includes("87%")
        && document.querySelector("#kanaHistoryEmpty").hidden;
      kanaHistory.sessions = [];
      renderKanaHistory();
      const historyEmptyShows = !document.querySelector("#kanaHistoryEmpty").hidden;
      kanaHistory.sessions = savedHistory;
      document.querySelector("#kanaPracticeTab").click();
      await tick();
      result.kanaMasteryAndHistoryTabs = masteryTabShows && historyTabShows && historyEmptyShows
        && !document.querySelector("#kanaPracticePanel").hidden;

      // Every kana is its own toggle, a row pill selects a gojuon row, and
      // each table has Select all and Clear. Main, Dakuten and Combinations
      // show one table at a time; the selection covers all three.
      onlyMainKana();
      const kaKey = kanaKey(basicHiragana[5]);
      const kColumn = () => [...document.querySelectorAll("#kanaTables .kana-column-toggle")]
        .find((pill) => pill.dataset.keys.split(",").includes(kaKey));
      const kPillLabel = kColumn().textContent === "k" && kColumn().getAttribute("aria-pressed") === "true";
      kColumn().click();
      const kRowOff = !selectedKeys.has(kaKey) && !selectedKeys.has(kanaKey(basicHiragana[9]))
        && kColumn().getAttribute("aria-pressed") === "false";
      kColumn().click();
      const kaCell = document.querySelector("#kanaTables .kana-cell[data-kana-key='" + kaKey + "']");
      kaCell.click();
      const singleKanaOff = !selectedKeys.has(kaKey)
        && kaCell.getAttribute("aria-pressed") === "false"
        && kColumn().getAttribute("aria-pressed") === "mixed"
        && selectedKeys.has(kanaKey(basicHiragana[6]));
      kaCell.click();
      const rowsHaveColours = [...document.querySelectorAll("#kanaTables .kana-cell")].every((cell) => cell.dataset.colour);
      document.querySelector('[data-kana-group="combinations"]').click();
      const combinationsShown = document.querySelector("#kanaTables .kana-table").dataset.table === "combinations"
        && document.querySelectorAll("#kanaTables .kana-cell").length === 33;
      document.querySelector('#kanaTables [data-kana-table-action="select"]').click();
      const combinationsOn = HIRAGANA.filter((kana) => kana.category === "combinations").every((kana) => selectedKeys.has(kanaKey(kana)));
      document.querySelector('#kanaTables [data-kana-table-action="clear"]').click();
      const combinationsOff = HIRAGANA.filter((kana) => kana.category === "combinations").every((kana) => !selectedKeys.has(kanaKey(kana)));
      document.querySelector('[data-kana-group="basic"]').click();
      document.querySelector('#kanaTables [data-kana-table-action="clear"]').click();
      document.querySelector("#kanaTables .kana-cell[data-kana-key='" + focusKey + "']").click();
      const aColumn = [...document.querySelectorAll("#kanaTables .kana-column-toggle")]
        .find((pill) => pill.dataset.keys.split(",").includes(focusKey));
      result.kanaSetupSelectsKanaAndColumns = kPillLabel
        && kRowOff
        && singleKanaOff
        && rowsHaveColours
        && combinationsShown
        && combinationsOn
        && combinationsOff
        && getPool().length === 1
        && JSON.parse(localStorage.getItem("kana-game-settings-v2")).selected.includes(focusKey)
        && aColumn.getAttribute("aria-pressed") === "mixed";
      setKanaScript("both");
      result.kanaBothShowsBothTables = document.querySelectorAll("#kanaTables .kana-table").length === 2
        && document.querySelectorAll("#kanaTables .kana-cell").length === 92;
      setKanaScript("hiragana");
      onlyMainKana();

      // A fixed round of every kana once, typed answers judged as you type.
      document.querySelector("#kanaRoundLength").value = "all";
      document.querySelector("#kanaStart").click();
      await tick();
      result.kanaPracticeIsFocusMode = shell.classList.contains("is-focus-practice")
        && sidebar.inert === true
        && getComputedStyle(sidebar).display === "none"
        && !kanaPage("practice").hidden
        && document.querySelector("#kanaProgressText").textContent === "Question 1 of 46"
        && Boolean(currentKana);
      // The Grammar-style bar: the script in a pill, and a single bar for a
      // round longer than the segments can show.
      result.kanaFocusBarMatchesGrammar = document.querySelector("#kanaFocusPill").textContent === "Hiragana"
        && document.querySelector("#kanaPromptRow").textContent.startsWith("Hiragana · ")
        && Boolean(document.querySelector("#kanaCardTop").dataset.colour)
        && document.querySelector("#kanaEndSession").closest(".kana-focus-bar") === document.querySelector("#kanaView .kana-focus-bar")
        && document.querySelector("#kanaProgressTrack").classList.contains("is-continuous")
        && document.querySelectorAll("#kanaProgressTrack .kana-focus-fill").length === 1
        && document.querySelector("#kanaFeedback").hidden;
      const firstKana = currentKana;
      const firstAttempts = progress[kanaKey(firstKana)]?.attempts || 0;
      typeKana(fullAnswer(firstKana));
      result.kanaCorrectAnswerAdvancesInstantly = kanaRound.asked === 1
        && currentKana !== firstKana
        && progress[kanaKey(firstKana)].attempts === firstAttempts + 1;
      const missedKana = currentKana;
      typeKana("q");
      const staysAfterMiss = kanaCardState === "missed"
        && currentKana === missedKana
        && !document.querySelector("#kanaReveal").hidden
        && document.querySelector("#kanaReveal").textContent.includes(missedKana.answers[0])
        && document.querySelector("#answerInput").value === ""
        && document.querySelector("#answerInput").getAttribute("aria-invalid") === "true"
        && document.querySelector("#kanaProgressText").textContent === "Question 2 of 47";
      result.kanaMissShowsFeedbackPanel = !document.querySelector("#kanaFeedback").hidden
        && document.querySelector("#kanaFeedback").classList.contains("is-wrong")
        && document.querySelector("#kanaFeedbackTitle").textContent === "Not quite"
        && document.querySelector("#kanaNext").hidden;
      pressKey("x");
      typeKana("z");
      const stillOnMissedCard = currentKana === missedKana && kanaRound.asked === 2;
      typeKana(fullAnswer(missedKana));
      result.kanaWrongAnswerStaysUntilCorrect = staysAfterMiss
        && stillOnMissedCard
        && currentKana !== missedKana
        && kanaRound.asked === 2
        && session.correct === 1
        && session.incorrect === 1
        && kanaRound.missed.has(kanaKey(missedKana));

      // There is no Esc exit: End session finishes the round with a summary.
      pressKey("Escape");
      const escIgnored = kanaFocus.state === "practice" && !document.querySelector("#kanaExit");
      const historyBefore = kanaHistory.sessions.length;
      document.querySelector("#kanaEndSession").click();
      await tick();
      const summaryShown = kanaFocus.state === "summary";
      document.querySelector("#kanaSummaryDone").click();
      result.kanaEndSessionIsTheWayOut = escIgnored && summaryShown
        && kanaFocus.state === "setup"
        && !shell.classList.contains("is-focus-practice")
        && sidebar.inert === false
        && kanaHistory.sessions.length === historyBefore + 1
        && kanaHistory.sessions[0].answers === 2
        && kanaHistory.sessions[0].correct === 1
        && Object.keys(kanaHistory.sessions[0]).sort().join() === "answers,at,correct,elapsedSeconds,incorrect,level,script,startedAt,totalResponseMs"
        && kanaHistory.sessions[0].startedAt <= kanaHistory.sessions[0].at
        && kanaHistory.sessions[0].level === "N5";

      // Choice directions answer with the number keys.
      selectedDirection = "romaji-kana";
      document.querySelector("#kanaStart").click();
      await tick();
      const choiceTarget = currentKana;
      const correctIndex = [...document.querySelectorAll("#choiceGrid .practice-choice")]
        .find((button) => button.dataset.kanaKey === kanaKey(choiceTarget)).dataset.choiceIndex;
      document.body.focus();
      pressKey(correctIndex, document.body);
      const numberKeysWork = document.querySelectorAll("#choiceGrid .practice-choice").length === 4
        && kanaRound.asked === 1
        && session.correct === 1
        && currentKana !== choiceTarget;
      const choiceMissTarget = currentKana;
      const wrongChoice = [...document.querySelectorAll("#choiceGrid .practice-choice")]
        .find((button) => button.dataset.kanaKey !== kanaKey(choiceMissTarget));
      wrongChoice.click();
      const choiceStays = currentKana === choiceMissTarget && wrongChoice.disabled && kanaRound.asked === 2;
      document.querySelector("#choiceGrid .practice-choice[data-kana-key='" + kanaKey(choiceMissTarget) + "']").click();
      result.kanaChoicesUseNumberKeysAndStayUntilCorrect = numberKeysWork && choiceStays
        && currentKana !== choiceMissTarget
        && session.incorrect === 1;
      selectedDirection = "kana-romaji";

      // The setting to confirm each answer with Enter.
      document.querySelector("#kanaPressEnter").checked = true;
      chooseKana();
      const confirmTarget = currentKana;
      typeKana(fullAnswer(confirmTarget));
      const notJudgedWhileTyping = kanaRound.asked === 2;
      document.querySelector("#answerForm").requestSubmit();
      const waitsAfterCorrect = kanaCardState === "confirm" && currentKana === confirmTarget
        && kanaRound.asked === 3 && session.correct === 2
        && document.querySelector("#kanaFeedback").classList.contains("is-correct")
        && document.querySelector("#kanaFeedbackTitle").textContent === "Correct"
        && !document.querySelector("#kanaNext").hidden;
      document.querySelector("#answerForm").requestSubmit();
      result.kanaPressEnterSettingConfirmsAnswers = notJudgedWhileTyping && waitsAfterCorrect
        && currentKana !== confirmTarget
        && document.querySelector("#kanaFeedback").hidden;
      // Next does the same as Enter.
      const nextTarget = currentKana;
      typeKana(fullAnswer(nextTarget));
      document.querySelector("#answerForm").requestSubmit();
      document.querySelector("#kanaNext").click();
      result.kanaNextButtonMovesOn = currentKana !== nextTarget && kanaRound.asked === 4;
      // A short round shows one segment per question.
      renderKanaProgressTrack(2, 10);
      result.kanaShortRoundShowsSegments = document.querySelectorAll("#kanaProgressTrack > span").length === 10
        && document.querySelectorAll("#kanaProgressTrack > .is-done").length === 2
        && document.querySelectorAll("#kanaProgressTrack > .is-current").length === 1
        && !document.querySelector("#kanaProgressTrack").classList.contains("is-continuous");
      document.querySelector("#kanaPressEnter").checked = false;
      saveSettings();

      // Navigating away mid-round releases focus mode and keeps the answers.
      const historyBeforeNav = kanaHistory.sessions.length;
      await showView("dashboard");
      result.kanaFocusModeEndsWithTheView = !shell.classList.contains("is-focus-practice")
        && sidebar.inert === false
        && kanaFocus.state === "setup"
        && kanaHistory.sessions.length === historyBeforeNav + 1;

      // Endless sessions run until the learner ends them, then show a summary.
      document.querySelector("#kanaRoundLength").value = "endless";
      document.querySelector("#kanaRoundLength").dispatchEvent(new Event("change"));
      document.querySelector("#kanaNav").click();
      await tick();
      document.querySelector("#kanaStart").click();
      await tick();
      for (let index = 0; index < 60; index += 1) typeKana(fullAnswer(currentKana));
      const stillRunning = kanaFocus.state === "practice" && kanaRound.asked === 60
        && document.querySelector("#kanaLiveCorrect").textContent === "60/60"
        && document.querySelector("#kanaProgressText").parentElement.hidden
        && document.querySelector("#kanaProgressTrack").hidden;
      typeKana("q");
      const scoreAfterMiss = document.querySelector("#kanaLiveCorrect").textContent === "60/61";
      typeKana(fullAnswer(currentKana));
      document.querySelector("#kanaEndSession").click();
      await tick();
      // Focus moves in an animation frame; let it land before checking it.
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      result.kanaEndlessSessionEndsWithSummary = stillRunning && scoreAfterMiss
        && kanaFocus.state === "summary"
        && !shell.classList.contains("is-focus-practice")
        && document.querySelector("#kanaSummaryScore").textContent === "60 / 61"
        && document.querySelector("#kanaSummaryMeta").textContent.startsWith("Hiragana · ")
        && document.querySelectorAll("#kanaSummaryMissed li").length === 1
        && !document.querySelector("#kanaSummaryRetry")
        && document.activeElement === document.querySelector("#kanaSummaryDone")
        && JSON.parse(localStorage.getItem("kana-game-settings-v2")).roundLength === "endless";

      const summaryListsMisses = kanaFocus.state === "summary"
        && document.querySelector("#kanaSummaryNoMisses").hidden;
      document.querySelector("#kanaSummaryDone").click();
      result.kanaSummaryDoneReturnsToSetup = summaryListsMisses && kanaFocus.state === "setup";

      document.querySelector("#dashboardNav").click();
      document.querySelector("#kanaNav").click();
      await tick();
      result.kanaReturnReusesSavedSet = kanaFocus.state === "setup"
        && settings.hasChosenSet === true
        && getPool().length === 46;

      // ん takes "n" or "nn". Typing "nn" doesn't spill the second n into the
      // next card, and "n" alone is right once a moment passes.
      {
        const savedKeys = new Set(selectedKeys);
        const savedLength = document.querySelector("#kanaRoundLength").value;
        const nKey = "hiragana:ん";
        selectedKeys = new Set([nKey, "hiragana:あ"]);
        document.querySelector("#kanaRoundLength").value = "all";
        document.querySelector("#kanaStart").click();
        await tick();
        const onN = async (typed) => {
          if (kanaKey(currentKana) !== nKey) typeKana(currentKana.answers[0]);
          typeKana(typed[0]);
          const held = kanaKey(currentKana) === nKey && session.correct + session.incorrect <= 1;
          if (typed.length > 1) typeKana(typed);
          else await new Promise((resolve) => setTimeout(resolve, 700));
          return held;
        };
        const heldForSecondN = await onN("nn");
        const doubleNScored = session.incorrect === 0 && (kanaFocus.state === "summary" || document.querySelector("#answerInput").value === "");
        if (kanaFocus.state === "summary") document.querySelector("#kanaSummaryDone").click();
        else document.querySelector("#kanaEndSession").click();
        await tick();
        if (kanaFocus.state === "summary") document.querySelector("#kanaSummaryDone").click();
        document.querySelector("#kanaStart").click();
        await tick();
        await onN("n");
        const singleNScored = session.incorrect === 0 && session.correct >= 1 && (kanaFocus.state === "summary" || kanaKey(currentKana) !== nKey);
        if (kanaFocus.state === "practice") document.querySelector("#kanaEndSession").click();
        await tick();
        if (kanaFocus.state === "summary") document.querySelector("#kanaSummaryDone").click();
        selectedKeys = savedKeys;
        document.querySelector("#kanaRoundLength").value = savedLength;
        saveSettings();
        result.kanaDoubleNStaysOnItsCard = heldForSecondN && doubleNScored && singleNScored && getPool().length === 46;
      }

      // A Today Kana task opens Set up; its timer starts with the first round
      // and only counts while the practice screen is showing.
      await showView("dashboard");
      startKanaAccountabilityTask({ id: "kana-focus-task", title: "Focus kana", durationMinutes: 5 }, localDateKey());
      await tick();
      const taskNoteShown = kanaFocus.state === "setup"
        && !document.querySelector("#kanaTaskNote").hidden
        && document.querySelector("#kanaTaskNote").textContent.includes("5 minute goal")
        && activeKanaTask?.startedAt === null;
      document.querySelector("#kanaStart").click();
      await tick();
      const timerStarted = Boolean(activeKanaTask?.startedAt)
        && !document.querySelector("#kanaPracticePage").hidden
        && document.querySelector("#kanaPracticePage").contains(document.querySelector("#taskCountdown"));
      document.querySelector("#kanaEndSession").click();
      await tick();
      result.kanaTaskTimerFollowsPractice = taskNoteShown && timerStarted
        && document.querySelector("#kanaPracticePage").hidden
        && !activeTimerCanAdvance("kana", activeKanaTask);

      // Ticked off by hand on Today before the timer runs out, the task's
      // timer stops: Kana no longer shows a Daily task chip or task note.
      // Undo brings the paused timer back.
      accountability.tasks.push({ id: "kana-focus-task", title: "Focus kana", type: "kana", date: localDateKey(), repeat: "none", durationMinutes: 5, createdAt: Date.now(), order: 999 });
      const startedAtBeforeTick = activeKanaTask?.startedAt;
      await showView("dashboard");
      setTaskComplete("kana-focus-task", localDateKey(), true, { method: "manual", evidence: "Checked off manually." });
      dismissHandoff();
      await showView("kana");
      await tick();
      const handTickStopsTimer = activeKanaTask === null
        && document.querySelector("#taskCountdown").hidden
        && document.querySelector("#kanaTaskNote").hidden;
      await showView("dashboard");
      undoTaskCompletion(accountability.tasks.find((task) => task.id === "kana-focus-task"), localDateKey());
      const undoBringsTimerBack = activeKanaTask?.taskId === "kana-focus-task"
        && activeKanaTask.startedAt === startedAtBeforeTick
        && !activeKanaTask.completed
        && taskRow("Focus kana")?.querySelector(".task-start")?.textContent === "Resume";
      result.kanaTaskTickedByHandStopsTimer = Boolean(startedAtBeforeTick) && handTickStopsTimer && undoBringsTimerBack;
      // A timer left running for a task already done (ticked off before the
      // fix above) is closed the next time Today draws.
      accountabilityStore.markComplete(completionKey("kana-focus-task", localDateKey()), { method: "manual", evidence: "Checked off manually." });
      const staleTimerWasRunning = activeKanaTask?.taskId === "kana-focus-task";
      renderDashboard();
      await showView("kana");
      await tick();
      result.kanaStaleTaskTimerIsClosed = staleTimerWasRunning && activeKanaTask === null
        && document.querySelector("#taskCountdown").hidden;
      accountability.tasks = accountability.tasks.filter((task) => task.id !== "kana-focus-task");
      cancelKanaAccountabilityTimer();

      document.querySelector("#dashboardNav").click();
      document.querySelector("#addTask").click();
      document.querySelector("#taskName").value = "Grammar accountability";
      document.querySelector("#taskType").value = "grammar";
      document.querySelector("#taskType").dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("#taskForm").dispatchEvent(new Event("submit", {
        bubbles: true,
        cancelable: true
      }));
      await tick();
      const grammarTask = taskRow("Grammar accountability");
      result.grammarTaskCreated = Boolean(grammarTask);
      result.grammarTaskUsesApprovedIcon = grammarTask
        ?.querySelector(".accountability-icon img")
        ?.getAttribute("src") === "../assets/icons/grammar.png";
      grammarTask?.querySelector(".task-start")?.click();
      await tick();
      // A fresh learner has only the first lesson open, so the task opens it.
      await waitFor(() => Boolean(document.querySelector("#grammarLessonTitle")), "Grammar task did not open the next lesson");
      result.grammarTaskOpensNextLesson = window.GrammarLessonsController.nextStep().position === 1;
      window.GrammarLessonsController.showHome();
      result.grammarTaskRoutesToPage = !document.querySelector("#grammarView").hidden
        && document.querySelector("#grammarNav").getAttribute("aria-current") === "page"
        && document.querySelector("#grammarLessonsTab").getAttribute("aria-selected") === "true"
        && document.querySelector("#grammarView h1").textContent === "Grammar";
      result.grammarPracticeIsRemoved = !document.querySelector("#grammarPracticeTab")
        && !document.querySelector("#grammarPracticePage")
        && !document.querySelector("#grammarPracticePicker")
        && !window.GrammarPracticeController
        && [...document.querySelectorAll('#grammarView [role="tab"]')].map((tab) => tab.textContent.trim()).join("|") === "Lessons|My log|Dictionary|Resources";
      result.fontPickersAreRemoved = !document.querySelector(".font-picker, #fontSelect, #kanjiFontSelect, #vocabFoundationFontSelect");
      document.querySelector("#grammarResourcesTab").click();
      await tick();
      // Resources: the guides with filters, tools, and how to
      // study. Every link opens in the browser.
      const guideCards = () => [...document.querySelectorAll(".grammar-resource-card")];
      result.grammarResourcesRender = guideCards().length === 7
        && !document.querySelector(".grammar-overview-card, .grammar-resource-card.is-suggested")
        && document.querySelectorAll(".grammar-tool").length === 3
        && guideCards().every((card) => !card.querySelector("svg:not(.grammar-icon)") && card.querySelector(".grammar-resource-open"));
      document.querySelector(".grammar-switch input").click();
      await tick();
      result.grammarResourcesFilter = guideCards().length === 5
        && !guideCards().some((card) => ["bunpro", "textbooks"].includes(card.dataset.guide));
      document.querySelector(".grammar-switch input").click();
      await tick();
      document.querySelector(".grammar-tool.is-keyboard").click();
      await tick();
      result.grammarKeyboardGuideOpens = document.querySelector("#grammarKeyboardDialog").open;
      document.querySelector("#grammarKeyboardClose").click();
      await tick();
      document.querySelector("#grammarLogTab").click();
      await tick();
      result.grammarLogEmptyState = document.querySelector("#grammarLogTab").getAttribute("aria-selected") === "true"
        && document.querySelector(".grammar-log-empty strong")?.textContent === "Start your grammar log"
        && Boolean(document.querySelector("#grammarLogFromDictionary"));
      document.querySelector("#grammarLogWrite").click();
      document.querySelector("#grammarEntryPattern").value = "～ている";
      document.querySelector("#grammarEntryExample").value = "日本語を勉強しています。";
      document.querySelector("#grammarEntryNote").value = "An action in progress";
      document.querySelector("#grammarEntryForm").dispatchEvent(new Event("submit", {
        bubbles: true,
        cancelable: true
      }));
      await tick();
      result.grammarLogEntrySaved = document.querySelectorAll("#grammarResultList .grammar-log-card").length === 1
        && document.querySelector("#grammarResultList .grammar-log-pattern")?.textContent === "～ている"
        && document.querySelector('.grammar-segment[data-filter="all"] .grammar-segment-count')?.textContent === "1";
      document.querySelector("#grammarLibraryTab").click();
      await tick();
      // With no lessons completed the dictionary is empty and points to the
      // lessons; it fills up with each completed lesson's points.
      const realLessonsApi = await ensureGrammarLessonsFeature();
      await tick();
      result.grammarLibraryStartsEmpty = document.querySelectorAll(".grammar-library-point").length === 0
        && document.querySelector("#grammarLibraryTotal").textContent === "0"
        && document.querySelector(".grammar-library-empty").textContent.includes("Complete a lesson");
      window.GrammarLessonsController = { ...realLessonsApi, learnedPointIds: () => N5GrammarData.POINTS.map((point) => point.id) };
      renderGrammarLibrary();
      await tick();
      result.grammarLibraryComplete = document.querySelector("#grammarLibraryTab").getAttribute("aria-selected") === "true"
        && document.querySelector("#grammarLibraryTotal")?.textContent === "149"
        && document.querySelectorAll(".grammar-library-category").length === 11
        && document.querySelectorAll(".grammar-library-point").length === 30
        && document.querySelector("#grammarLibraryMore").textContent === "Show more (119)";
      document.querySelector("#grammarLibraryMore").click();
      await tick();
      result.grammarLibraryShowsMore = document.querySelectorAll(".grammar-library-point").length === 60;
      const grammarCategoryRailRect = document.querySelector("#grammarLibraryCategories").getBoundingClientRect();
      result.grammarLibraryCategoryCountsStayContained = [...document.querySelectorAll(".grammar-library-category")]
        .every((button) => {
          const buttonRect = button.getBoundingClientRect();
          const countRect = button.lastElementChild.getBoundingClientRect();
          return buttonRect.right <= grammarCategoryRailRect.right + 0.5
            && countRect.right <= buttonRect.right - 8
            && countRect.left >= buttonRect.left;
        });
      document.querySelector("#grammarLibrarySearch").value = "permission";
      document.querySelector("#grammarLibrarySearch").dispatchEvent(new Event("input", { bubbles: true }));
      await tick();
      result.grammarLibrarySearchWorks = document.querySelectorAll(".grammar-library-point").length > 0
        && document.querySelectorAll(".grammar-library-point").length < 149
        && document.querySelector("#grammarLibraryDescription").textContent.includes("matching");
      document.querySelector("#grammarLibrarySearch").value = "";
      document.querySelector("#grammarLibrarySearch").dispatchEvent(new Event("input", { bubbles: true }));
      document.querySelector(".grammar-library-point").click();
      await tick();
      result.grammarLibraryDetailWorks = document.querySelector("#grammarDetailDialog").open
        && Boolean(document.querySelector("#grammarDetailPattern").textContent)
        && Boolean(document.querySelector("#grammarDetailFormation").textContent)
        && Boolean(document.querySelector("#grammarDetailJapanese").textContent);
      document.querySelector("#grammarDetailSave").click();
      await tick();
      result.grammarLibraryConnectsToLog = document.querySelector("#grammarEntryDialog").open
        && document.querySelector("#grammarEntrySource").value === "skoura-library"
        && Boolean(document.querySelector("#grammarEntryPattern").value);
      document.querySelector("#grammarEntryCancel").click();
      result.grammarLayoutContained = document.querySelector("#grammarScroll").scrollWidth
        <= document.querySelector("#grammarScroll").clientWidth;
      window.GrammarLessonsController = realLessonsApi;

      // Grammar lessons: the lessons home and unit pages, the numbered
      // sections, the lesson quiz in focus mode (feedback, a failed attempt, a
      // pass, End quiz), the unit test, and dictionary links.
      document.querySelector("#grammarLessonsTab").click();
      await waitFor(() => document.querySelectorAll(".grammar-unit-card:not(.grammar-exams-card)").length === 18, "Grammar lessons did not load on demand");
      // A fresh install opens Unit 1; every later unit waits for the one
      // before it. With nothing to review there is no review card; Exam
      // Practice waits under the units, and how a lesson works sits last.
      const unitCards = () => [...document.querySelectorAll(".grammar-unit-card:not(.grammar-exams-card)")];
      result.grammarHomeShowsUnits = unitCards().map((card) => card.querySelector(".grammar-unit-card-title").textContent).join("|") === "First sentences|Pointing, asking and agreeing|Everyday actions|Plans, habits and places|The past|Describing things|The て-form|Doing and being with ている|Casual speech|The casual past|Comparing and changing|Wants, plans and advice|Guessing and explaining|Describing with whole sentences|Giving and receiving|Linking and contrasting|Must and don't have to|Someone, until, too much"
        && unitCards().map((card) => card.classList.contains("is-locked")).join("|") === "false|true|true|true|true|true|true|true|true|true|true|true|true|true|true|true|true|true"
        && unitCards()[1].textContent.includes("Complete Unit 1 to unlock")
        && unitCards()[2].textContent.includes("Complete Unit 2 to unlock") && unitCards()[5].textContent.includes("Complete Unit 5 to unlock")
        && GrammarLessonsController.openLesson("ko-so-a-do") === false
        && !unitCards()[2].querySelector("button")
        && document.querySelector(".grammar-home > .grammar-howto-card:last-child") !== null
        && document.querySelector("#grammarHowToTitle").textContent === "How a lesson works"
        && !document.querySelector("#grammarReviewTitle")
        && !document.querySelector("#grammarReviewStart")
        && document.querySelector(".grammar-unit-grid > li:last-child .grammar-exams-card.is-locked").textContent.includes("Pass all 18 unit tests to unlock · 0 of 18 passed")
        && !document.querySelector("[data-exams-open]")
        && GrammarLessonsController.showExams() === false
        && GrammarLessonsController.startExam("paper-1") === false
        && !/genki/i.test(document.querySelector("#grammarLessonsPage").textContent);
      // Lessons without a known unit are listed last, and stay locked in turn.
      const shippedLessons = window.GrammarLessonsData;
      window.GrammarLessonsData = { ...shippedLessons, LESSONS: [...shippedLessons.LESSONS, ...[4, 5, 6].map((number) => ({
        ...shippedLessons.LESSONS[0], id: "sample-" + number, order: 1000 + number, title: "Sample " + number, unit: undefined
      })), { id: "broken" }] };
      GrammarLessonsController.render();
      const moreCard = unitCards().at(-1);
      result.grammarLessonsLockAfterFive = unitCards().length === 19
        && moreCard.querySelector(".grammar-unit-card-title").textContent === "More lessons"
        && moreCard.classList.contains("is-locked")
        && moreCard.textContent.includes("Complete 115 more lessons to unlock")
        && !moreCard.querySelector("button")
        && moreCard.getAttribute("aria-disabled") === "true"
        && GrammarLessonsController.showUnit("more-lessons") === false;
      window.GrammarLessonsData = shippedLessons;
      GrammarLessonsController.render();

      const lessonOne = shippedLessons.LESSONS.find((lesson) => lesson.id === "ko-so-a-do");
      const questions = lessonOne.practice.questions;
      // Every question a quiz can show, by id, so a test can pick the right
      // or a wrong answer on a randomly drawn unit test too.
      const allQuestions = new Map([...shippedLessons.LESSONS.flatMap((lesson) => lesson.practice.questions),
        ...shippedLessons.UNIT_TESTS.flatMap((test) => test.questions)].map((question) => [question.id, question]));
      const quizCard = () => document.querySelector(".grammar-quiz-card");
      const questionLabel = () => document.querySelector("#grammarQuizProgress")?.textContent || "";
      const appShell = () => document.querySelector(".desktop-shell");
      const choiceOnScreen = (wantCorrect) => {
        const question = allQuestions.get(quizCard().dataset.questionId);
        return [...quizCard().querySelectorAll(".grammar-lesson-choice")]
          .find((button) => (Number(button.dataset.answerIndex) === question.answer) === wantCorrect);
      };
      // Unit tests can include practice exercises; this answers whatever is
      // on screen, right or wrong.
      const exercisesById = new Map(shippedLessons.LESSONS.flatMap((lesson) => lesson.exercises || []).map((exercise) => [exercise.id, exercise]));
      const answerOnScreen = async (wantCorrect) => {
        const exercise = exercisesById.get(quizCard().dataset.questionId.replace(/-again$/, ""));
        if (!exercise) {
          choiceOnScreen(wantCorrect).click();
          await tick();
          return;
        }
        const tileButton = (text) => [...document.querySelectorAll(".grammar-quiz-stage .grammar-practice-tile")].find((button) => button.textContent === text);
        if (exercise.type === "particle") {
          for (const blank of exercise.blanks) {
            const wanted = wantCorrect ? blank.answers[0] : ["を", "で", "に", "か", "の"].find((particle) => !blank.answers.includes(particle));
            tileButton(wanted === "" ? "No particle" : wanted).click();
            await tick();
          }
          document.querySelector("#grammarPracticeCheck").click();
          await tick();
        } else if (exercise.type === "order") {
          for (const text of wantCorrect ? exercise.tiles : [...exercise.tiles].reverse()) {
            [...document.querySelectorAll(".grammar-practice-bank .grammar-practice-tile")].find((button) => { const shown = button.cloneNode(true); shown.querySelectorAll("rt").forEach((reading) => reading.remove()); return shown.textContent === GrammarLessonsEngine.plainText(text); }).click();
            await tick();
          }
          document.querySelector("#grammarPracticeCheck").click();
          await tick();
        } else {
          document.querySelectorAll(".grammar-practice-part")[exercise.wrong].click();
          await tick();
          const pick = wantCorrect ? exercise.answer : (exercise.answer + 1) % exercise.choices.length;
          document.querySelector('.grammar-quiz-card .grammar-lesson-choice[data-answer-index="' + pick + '"]').click();
          await tick();
        }
      };
      const savedLessons = () => JSON.parse(localStorage.getItem(GRAMMAR_LESSONS_KEY) || "{}");
      // Answers the questions on screen (true for right, false for wrong) and
      // moves on after each one, ending on the results page.
      const answerQuiz = async (pattern) => {
        for (const wantCorrect of pattern) {
          choiceOnScreen(wantCorrect).click();
          await tick();
          document.querySelector("#grammarQuizNext").click();
          await tick();
        }
      };
      GrammarLessonsController.showUnit("first-sentences");
      // The unit test opens once every lesson in the unit is passed.
      const unitTestCard = () => document.querySelector('.grammar-unit-test[data-unit-id="first-sentences"]');
      result.grammarUnitTestLockedUntilUnitDone = unitTestCard().classList.contains("is-locked")
        && unitTestCard().textContent.includes("Complete 4 more lessons in this unit to unlock")
        && unitTestCard().textContent.includes("50 shuffled questions, including practice exercises · pass with 30")
        && !unitTestCard().querySelector("button")
        && GrammarLessonsController.takeUnitTest("first-sentences") === false;
      for (const lessonId of ["wa-topic", "desu", "ka-question", "no-possession"]) {
        GrammarLessonsController.takeQuiz(lessonId);
        await tick();
        await answerQuiz(Array(10).fill(true));
      }
      result.grammarLastLessonOffersUnitTest = document.querySelector("#grammarQuizNextStep").textContent === "Take the unit test";
      document.querySelector("#grammarQuizNextStep").click();
      await waitFor(() => questionLabel() === "Question 1 of 50", "The unit test did not start");
      const drawn = new Set();
      let sawExercise = false;
      for (let index = 0; index < 50; index += 1) {
        drawn.add(quizCard().dataset.questionId);
        sawExercise ||= Boolean(quizCard().dataset.exerciseType);
        await answerOnScreen(index > 0);
        document.querySelector("#grammarQuizNext").click();
        await tick();
      }
      await waitFor(() => document.querySelector("#grammarQuizResultsHeading")?.textContent === "Unit test passed", "49 of 50 did not pass the unit test");
      result.grammarUnitTestDrawsTheUnit = drawn.size === 50 && sawExercise
        && [...drawn].every((id) => /^(wa-topic|desu|ka-question|no-possession|first-sentences-test)-/.test(id))
        && document.querySelector("#grammarQuizResultScore").textContent === "49 / 50"
        && document.querySelector("#grammarQuizResults").textContent.includes("Pass mark30 / 50")
        && savedLessons().units["first-sentences"].passed === true
        && grammarPracticeData.sessions[0].unitId === "first-sentences";
      document.querySelector("#grammarQuizDone").click();
      await waitFor(() => document.activeElement?.dataset.unitTest === "first-sentences", "Back to lessons did not return to the unit test");
      result.grammarUnitTestShowsPass = unitTestCard().classList.contains("is-completed")
        && unitTestCard().textContent.includes("· passed") && !unitTestCard().textContent.includes("best")
        && document.activeElement.textContent === "Retake the test";
      GrammarLessonsController.showHome();
      result.grammarHomeShowsUnitPassed = unitCards()[0].classList.contains("is-complete")
        && unitCards()[0].textContent.includes("Test passed") && !unitCards()[0].textContent.includes("50");
      // With a unit test passed, how a lesson works steps aside; the exams
      // stay locked until all 18 are passed.
      result.grammarExamsStayLocked = !document.querySelector(".grammar-howto-card")
        && document.querySelector(".grammar-exams-card").textContent.includes("1 of 18 passed")
        && GrammarLessonsController.startExam("random") === false;

      const lessonCards = () => [...document.querySelectorAll(".grammar-lesson-tile")];
      document.querySelector('[data-unit-open="pointing-and-asking"]').click();
      await waitFor(() => document.activeElement?.id === "grammarUnitTitle", "A unit card did not open its unit");
      // With Unit 1 complete, Unit 2 opens its first lesson; each later lesson
      // opens once the one before it is done. Its test is a banner under the
      // lessons, as in every unit.
      result.grammarUnitPageLocksInOrder = lessonCards().map((card) => card.dataset.lessonId).join("|") === "ko-so-a-do|kore-kono|koko-soko-asoko|dare-no|mo-also|janai|ne-yo|o-go-prefix"
        && lessonCards().filter((card) => !card.classList.contains("is-locked")).length === 1
        && lessonCards()[1].textContent.includes("Complete lesson 5 to unlock")
        && lessonCards().at(-1).textContent.includes("Complete lesson 11 to unlock")
        && Boolean(document.querySelector('.grammar-unit-page > .grammar-unit-test[data-unit-id="pointing-and-asking"]'));
      // Kanji you'll see: every character opens its entry over Grammar. An
      // extra kanji's entry gives its level and says it's planned.
      const unitKanjiButton = document.querySelector('.grammar-unit-note [data-unit-kanji="何"]');
      const extraKanji = document.querySelector('.grammar-unit-note li[data-kanji-course="false"] button');
      extraKanji?.click();
      await waitFor(() => document.querySelector("#kanjiItemDialog")?.open, "An extra kanji did not open its entry");
      const extraHead = document.querySelector("#kanjiItemDialog .grammar-detail-side-head").textContent;
      const extraShown = extraKanji?.textContent === "傘"
        && document.querySelector("#kanjiItemDialog .grammar-detail-pattern").textContent === "傘"
        && extraHead.includes("Kanji · N1 · 12 strokes") && extraHead.includes("Planned for a future update");
      document.querySelector("#kanjiItemDialog").close();
      unitKanjiButton?.click();
      await waitFor(() => document.querySelector("#kanjiItemDialog")?.open, "A unit's kanji did not open its Kanji entry");
      result.grammarUnitKanjiLinkToKanji = Boolean(unitKanjiButton) && extraShown
        && document.querySelector("#kanjiItemDialog .grammar-detail-pattern").textContent === "何"
        && document.querySelector("#kanjiItemDialog .grammar-detail-side-head").textContent.includes("N5 · 7 strokes")
        && !document.querySelector("#grammarView").hidden;
      await waitFor(() => document.querySelector("#kanjiItemDialog [data-first-unit]"), "The Kanji entry did not say where Grammar first writes it");
      result.grammarUnitKanjiLinkToKanji = result.grammarUnitKanjiLinkToKanji
        && document.querySelector("#kanjiItemDialog [data-first-unit]").dataset.firstUnit === "2";
      document.querySelector("#kanjiItemDialog").close();
      document.querySelector("#grammarUnitBack").click();
      await waitFor(() => document.activeElement?.dataset.unitOpen === "pointing-and-asking", "All units did not return to the unit card");
      GrammarLessonsController.showUnit("pointing-and-asking");
      document.querySelector('[data-lesson-start="ko-so-a-do"]').click();
      await waitFor(() => document.activeElement?.id === "grammarLessonTitle", "Opening a lesson did not focus its title");
      const sectionTitles = [...document.querySelectorAll(".grammar-lesson-section-title")].map((heading) => heading.textContent);
      result.grammarLessonIsOneNumberedPage = sectionTitles.length === 9
        && sectionTitles.every((title, index) => title.startsWith((index + 1) + ". "))
        && sectionTitles[0].includes("The golden rule")
        && sectionTitles[7].includes("Practice")
        && sectionTitles[8].includes("Lesson quiz")
        && document.querySelector(".grammar-lesson-intro").textContent.startsWith("The trick is to learn")
        && [...document.querySelectorAll(".grammar-lesson-sound-romaji")].map((node) => node.textContent).join("|") === "KO|SO|A|DO"
        && document.querySelectorAll(".grammar-lesson-distance-node").length === 3
        && document.querySelector(".grammar-lesson-distance").getAttribute("aria-label").includes("Me: こ")
        && [...document.querySelectorAll(".grammar-lesson-table")].at(-1).querySelectorAll("tbody tr").length === 4
        && Boolean(document.querySelector(".grammar-lesson-tip"))
        && !document.querySelector(".grammar-lesson-stages")
        && !document.querySelector("#grammarLessonFurigana");
      result.grammarLessonFuriganaAlwaysOn = document.querySelectorAll(".grammar-lesson-page rt").length > 5
        && [...document.querySelectorAll(".grammar-lesson-page rt")].every((reading) => reading.getAttribute("aria-hidden") === "true");
      // The lesson ends with its quiz: no questions on the page itself.
      result.grammarLessonEndsWithQuiz = document.querySelector("#grammarLessonQuiz").textContent.includes("Pass with 8 out of 10 to complete the lesson")
        && document.querySelector("#grammarLessonQuizStart").textContent === "Take the quiz"
        && !document.querySelector(".grammar-lesson-page .grammar-lesson-choice");

      // The quiz takes over the page: no sidebar, no Grammar header, a timer.
      document.querySelector("#grammarLessonQuizStart").click();
      await waitFor(() => document.activeElement?.classList.contains("grammar-lesson-choice"), "The quiz did not focus its first answer");
      result.grammarQuizIsFocusMode = appShell().classList.contains("is-focus-practice")
        && getComputedStyle(document.querySelector(".app-sidebar")).display === "none"
        && document.querySelector("#grammarView").classList.contains("is-quiz")
        && getComputedStyle(document.querySelector("#grammarView .grammar-page-header")).display === "none"
        && questionLabel() === "Question 1 of 10"
        && /^[0-9]{2}:[0-9]{2}$/.test(document.querySelector("#grammarQuizTimer").textContent)
        && quizCard().querySelectorAll(".grammar-lesson-choice").length === 4
        && document.querySelector("#grammarQuizEnd").textContent === "End quiz";
      // A number key answers. This one is wrong.
      const wrongKey = choiceOnScreen(false).dataset.choiceIndex;
      document.dispatchEvent(new KeyboardEvent("keydown", { key: wrongKey, bubbles: true }));
      await tick();
      const feedback = document.querySelector("#grammarQuizFeedback");
      result.grammarQuizWrongAnswerExplains = feedback.classList.contains("is-wrong")
        && feedback.getAttribute("role") === "status"
        && feedback.textContent.startsWith("Not quite")
        && feedback.textContent.includes("The rule:")
        && feedback.textContent.includes("Answer:")
        && Boolean(quizCard().querySelector(".grammar-lesson-choice.is-wrong"))
        && Boolean(quizCard().querySelector(".grammar-lesson-choice.is-correct"))
        && document.querySelector("#grammarQuizNext").getAttribute("aria-describedby") === "grammarQuizFeedback";
      const pickedWrong = questions[0].choices[Number(quizCard().querySelector(".grammar-lesson-choice.is-wrong").dataset.answerIndex)];
      result.grammarQuizMistakeIsRecorded = grammarPracticeData.progress.sore?.modes.lesson.incorrect === 1
        && grammarPracticeEngine.isWeak(grammarPracticeData.progress.sore)
        && grammarPracticeData.progress.sore.confusions[pickedWrong.pointId] >= 1;
      // Enter moves on when focus is not on a button.
      document.activeElement.blur();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await tick();
      result.grammarQuizEnterMovesOn = questionLabel() === "Question 2 of 10" && !document.querySelector("#grammarQuizFeedback:not([hidden])");
      // Two more mistakes: 7 of 10 is below the pass mark.
      await answerQuiz([false, false, true, true, true, true, true, true, true]);
      await waitFor(() => document.activeElement?.id === "grammarQuizResultsHeading", "The quiz results did not take focus");
      result.grammarQuizFailDoesNotComplete = document.querySelector("#grammarQuizResultsHeading").textContent === "Not passed yet"
        && document.querySelector("#grammarQuizResultScore").textContent === "7 / 10"
        && document.querySelector("#grammarQuizResults").textContent.includes("Pass mark8 / 10")
        && document.querySelectorAll(".grammar-quiz-review-item").length === 3
        && document.querySelector(".grammar-quiz-review-item").textContent.includes("You chose")
        && !appShell().classList.contains("is-focus-practice")
        && savedLessons().lessons["ko-so-a-do"].completed === false
        && savedLessons().lessons["ko-so-a-do"].attempts === 1
        && savedLessons().lessons["ko-so-a-do"].bestCorrect === 7
        && !document.querySelector("#grammarQuizNextStep")
        && document.querySelector("#grammarQuizRetake").classList.contains("grammar-button-highlight");
      result.grammarQuizIsAGrammarSession = grammarPracticeData.sessions[0]?.mode === "lesson"
        && grammarPracticeData.sessions[0].lessonId === "ko-so-a-do"
        && grammarPracticeData.sessions[0].correct === 7
        && grammarPracticeData.sessions[0].firstPassTotal === 10;
      // A retake that passes completes the lesson and opens the next one.
      document.querySelector("#grammarQuizRetake").click();
      await waitFor(() => questionLabel() === "Question 1 of 10" && appShell().classList.contains("is-focus-practice"), "Retake did not start a new quiz");
      result.grammarQuizRetakeStartsFresh = !document.querySelector("#grammarQuizScore") && !quizCard().querySelector(".grammar-lesson-choice:disabled");
      await answerQuiz(Array(10).fill(true));
      await waitFor(() => document.querySelector("#grammarQuizResultsHeading")?.textContent === "Quiz passed", "A perfect retake did not pass");
      result.grammarQuizPassCompletes = document.querySelector("#grammarQuizResultScore").textContent === "10 / 10"
        && !document.querySelector(".grammar-quiz-review")
        && document.querySelector(".grammar-lesson-unlocked").textContent.includes("Next lesson open")
        && document.querySelector("#grammarQuizNextStep").textContent === "Next lesson"
        && savedLessons().lessons["ko-so-a-do"].completed === true
        && savedLessons().lessons["ko-so-a-do"].attempts === 2
        && savedLessons().lessons["ko-so-a-do"].bestCorrect === 10;
      document.querySelector("#grammarQuizDone").click();
      await waitFor(() => document.activeElement?.id === "grammarLessonQuizStart", "Back to lesson did not return to the quiz");
      await waitFor(() => document.querySelector("#grammarView").classList.contains("is-lesson-pinned"), "The step bar did not take the page header's place");
      result.grammarQuizReturnsToLesson = !document.querySelector("#grammarView").classList.contains("is-quiz")
        // Back at the quiz, low in the lesson: the step bar stands in for the
        // page header, with a button back to the unit beside the steps.
        && getComputedStyle(document.querySelector("#grammarView .grammar-page-header")).display === "none"
        && getComputedStyle(document.querySelector("#grammarStepsBack")).display !== "none"
        && /^Unit [0-9]+$/.test(document.querySelector("#grammarStepsBack").textContent.trim())
        && document.querySelector("#grammarLessonQuiz").closest(".grammar-lesson-section").textContent.includes("Passed") && !document.querySelector("#grammarLessonQuiz").textContent.includes("best")
        && document.activeElement.textContent === "Retake quiz";
      // End quiz with answers asks first; the second press leaves without
      // saving an attempt.
      document.querySelector("#grammarLessonQuizStart").click();
      await tick();
      choiceOnScreen(true).click();
      await tick();
      document.querySelector("#grammarQuizEnd").click();
      await tick();
      const endAsks = /won.t be saved/.test(document.querySelector("#grammarQuizEnd").textContent)
        && appShell().classList.contains("is-focus-practice");
      document.querySelector("#grammarQuizEnd").click();
      await waitFor(() => document.activeElement?.id === "grammarLessonQuizStart", "End quiz did not return to the lesson");
      result.grammarQuizEndLeavesWithoutSaving = endAsks && savedLessons().lessons["ko-so-a-do"].attempts === 2
        && !appShell().classList.contains("is-focus-practice");
      document.querySelector("#grammarLessonEnd").click();
      await waitFor(() => document.activeElement?.dataset.lessonStart === "ko-so-a-do", "End lesson did not return focus to the lesson");
      const koSoADoCard = document.querySelector('.grammar-lesson-tile[data-lesson-id="ko-so-a-do"]');
      result.grammarLessonLibraryShowsCompletion = koSoADoCard.classList.contains("is-done")
        && koSoADoCard.textContent.includes("Done") && !koSoADoCard.textContent.includes("best")
        && document.activeElement.getAttribute("aria-label") === "Redo lesson 5";

      // Practise: the optional exercises before the quiz. The Unit 4
      // invitation exercises are lent to an open lesson for this check.
      const masenKa = shippedLessons.LESSONS.find((lesson) => lesson.id === "masen-ka");
      const practiceLength = masenKa.exercises.length;
      const exerciseById = new Map(masenKa.exercises.map((exercise) => [exercise.id, exercise]));
      window.GrammarLessonsData = { ...shippedLessons, LESSONS: shippedLessons.LESSONS.map((lesson) => (lesson.id === "ko-so-a-do" ? { ...lesson, exercises: masenKa.exercises } : lesson)) };
      GrammarLessonsController.openLesson("ko-so-a-do", { atPractice: true });
      await waitFor(() => document.activeElement?.id === "grammarLessonPracticeStart", "Practice did not take focus");
      const sectionNames = [...document.querySelectorAll(".grammar-lesson-section-title")].map((heading) => heading.textContent);
      result.grammarPracticeComesBeforeQuiz = sectionNames.at(-2).endsWith("Practice") && sectionNames.at(-1).endsWith("Lesson quiz")
        && document.querySelector("#grammarLessonPractice").textContent.includes(practiceLength + " exercises;");
      document.querySelector("#grammarLessonPracticeStart").click();
      await waitFor(() => questionLabel() === "Exercise 1 of " + practiceLength, "Practice did not start");
      const exerciseOnScreen = () => exerciseById.get(quizCard().dataset.questionId.replace(/-again$/, ""));
      const tile = (text) => [...document.querySelectorAll(".grammar-quiz-stage .grammar-practice-tile")].find((button) => button.textContent === text);
      // Answers the exercise on screen correctly, then moves on.
      const solveExercise = async () => {
        const exercise = exerciseOnScreen();
        if (exercise.type === "particle") {
          for (const blank of exercise.blanks) {
            tile(blank.answers[0] === "" ? "No particle" : blank.answers[0]).click();
            await tick();
          }
          document.querySelector("#grammarPracticeCheck").click();
          await tick();
        } else if (exercise.type === "order") {
          for (const text of exercise.tiles) {
            [...document.querySelectorAll(".grammar-practice-bank .grammar-practice-tile")].find((button) => { const shown = button.cloneNode(true); shown.querySelectorAll("rt").forEach((reading) => reading.remove()); return shown.textContent === GrammarLessonsEngine.plainText(text); }).click();
            await tick();
          }
          document.querySelector("#grammarPracticeCheck").click();
          await tick();
        } else {
          document.querySelectorAll(".grammar-practice-part")[exercise.wrong].click();
          await tick();
          document.querySelector('.grammar-quiz-card .grammar-lesson-choice[data-answer-index="' + exercise.answer + '"]').click();
          await tick();
        }
        document.querySelector("#grammarQuizNext").click();
        await tick();
      };
      // 1. A wrong particle, chosen with a number key.
      document.dispatchEvent(new KeyboardEvent("keydown", { key: tile("で").dataset.choiceIndex, bubbles: true }));
      await tick();
      // Choosing fills the gap; Enter checks it.
      const waitsForCheck = document.querySelector("#grammarQuizFeedback").hidden && !document.querySelector("#grammarPracticeCheck").disabled;
      document.activeElement.blur();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await tick();
      result.grammarPracticeParticleExplains = appShell().classList.contains("is-focus-practice")
        && quizCard().dataset.exerciseType === "particle"
        && waitsForCheck
        && document.querySelector(".grammar-practice-slot.is-wrong .grammar-practice-slot-given")?.textContent === "で"
        && document.querySelector("#grammarQuizFeedback").textContent.includes("Going is movement to a place")
        // A miss adds a second try at the end, but the count stays on the run itself.
        && questionLabel() === "Exercise 1 of " + practiceLength
        && !tile("No particle");
      document.querySelector("#grammarQuizNext").click();
      await tick();
      // 2. Two gaps: fill one, clear it, then fill both.
      tile("に").click();
      await tick();
      const filledOne = document.querySelectorAll(".grammar-practice-slot")[0].textContent === "に"
        && document.querySelector("#grammarQuizFeedback").hidden;
      document.querySelectorAll(".grammar-practice-slot")[0].click();
      await tick();
      const clearedOne = document.querySelectorAll(".grammar-practice-slot")[0].textContent === "？";
      tile("で").click();
      await tick();
      tile("を").click();
      await tick();
      document.querySelector("#grammarPracticeCheck").click();
      await tick();
      result.grammarPracticeGapsCanBeCleared = filledOne && clearedOne
        && document.querySelector("#grammarQuizFeedback").classList.contains("is-correct");
      document.querySelector("#grammarQuizNext").click();
      await tick();
      while (exerciseOnScreen().type !== "order") await solveExercise();
      // 6. Pieces in the wrong order: the ending isn't last.
      for (const text of [...exerciseOnScreen().tiles].reverse()) {
        [...document.querySelectorAll(".grammar-practice-bank .grammar-practice-tile")].find((button) => { const shown = button.cloneNode(true); shown.querySelectorAll("rt").forEach((reading) => reading.remove()); return shown.textContent === GrammarLessonsEngine.plainText(text); }).click();
        await tick();
      }
      document.querySelector("#grammarPracticeCheck").click();
      await tick();
      result.grammarPracticeOrderExplains = document.querySelector(".grammar-practice-line").classList.contains("is-wrong")
        && document.querySelector("#grammarQuizFeedback").textContent.includes("The ending (the verb, adjective or です) goes last.")
        && questionLabel().endsWith("of " + practiceLength);
      document.querySelector("#grammarQuizNext").click();
      await tick();
      while (exerciseOnScreen().type !== "fix") await solveExercise();
      // A missed part with the right fix still counts as a miss.
      const fixExercise = exerciseOnScreen();
      document.querySelectorAll(".grammar-practice-part")[(fixExercise.wrong + 1) % fixExercise.parts.length].click();
      await tick();
      const stepTwoShown = document.querySelector(".grammar-practice-step").classList.contains("is-wrong")
        && document.querySelector(".grammar-practice-part.is-mistake") !== null;
      document.querySelector('.grammar-quiz-card .grammar-lesson-choice[data-answer-index="' + fixExercise.answer + '"]').click();
      await tick();
      result.grammarPracticeFixNeedsBothSteps = stepTwoShown
        && document.querySelector("#grammarQuizFeedback").classList.contains("is-wrong")
        && document.querySelector("#grammarQuizFeedback").textContent.includes("Your fix was right")
        && questionLabel().endsWith("of " + practiceLength);
      document.querySelector("#grammarQuizNext").click();
      await tick();
      // The rest, including the three second tries, answered right.
      while (document.querySelector("#grammarQuiz").dataset.focusState === "practice") await solveExercise();
      await waitFor(() => document.activeElement?.id === "grammarQuizResultsHeading", () => "Practice results did not take focus: " + JSON.stringify({ active: document.activeElement?.id || document.activeElement?.className, heading: document.querySelector("#grammarQuizResultsHeading")?.textContent, label: questionLabel(), state: document.querySelector("#grammarQuiz")?.dataset.focusState }));
      const practiceRecord = () => savedLessons().lessons["ko-so-a-do"];
      result.grammarPracticeResults = document.querySelector("#grammarQuizResultsHeading").textContent === "Practice complete"
        && document.querySelector("#grammarQuizResultScore").textContent === (practiceLength - 3) + " / " + practiceLength
        && document.querySelector("#grammarQuizResults").textContent.includes("Second tries3 / 3")
        && document.querySelectorAll(".grammar-quiz-review-item").length === 3
        && document.querySelector("#grammarQuizNextStep").textContent === "Take the quiz"
        && practiceRecord().practiceAttempts === 1
        && practiceRecord().practiceBestCorrect === practiceLength - 3
        && practiceRecord().attempts === 2
        && !appShell().classList.contains("is-focus-practice");
      document.querySelector("#grammarQuizDone").click();
      await waitFor(() => document.activeElement?.id === "grammarLessonPracticeStart", "Back to lesson did not return to Practice");
      result.grammarPracticeIsRemembered = document.activeElement.textContent === "Practice again"
        && document.querySelector("#grammarLessonPractice").textContent.includes("Practiced");
      window.GrammarLessonsData = shippedLessons;
      GrammarLessonsController.showLibrary();
      document.querySelector("#grammarLibraryTab").click();
      await tick();
      openGrammarDetail("kono");
      await waitFor(() => !document.querySelector("#grammarDetailLessons").hidden, "Dictionary entry did not list its lessons");
      result.grammarDictionaryLinksLessons = [...document.querySelectorAll("#grammarDetailLessonList [data-lesson-id]")].map((button) => button.dataset.lessonId).join("|") === "ko-so-a-do|kore-kono"
        && [...document.querySelectorAll("#grammarDetailRelatedList [data-point-id]")].some((button) => button.dataset.pointId === "kore")
        && document.querySelectorAll("#grammarDetailMoreExamples .grammar-detail-example-row").length >= 1
        && [...document.querySelectorAll("#grammarDetailFormation .grammar-formation-chip")].map((chip) => chip.textContent).join("|") === "この|noun";
      document.querySelector('#grammarDetailLessonList [data-lesson-id="kore-kono"]').click();
      await waitFor(() => document.querySelector("#grammarLessonTitle")?.textContent.includes("This One and That One"), "Dictionary lesson link did not open the lesson");
      result.grammarDictionaryOpensLesson = !document.querySelector("#grammarDetailDialog").open
        && document.querySelector("#grammarLessonsTab").getAttribute("aria-selected") === "true";
      document.querySelector("#grammarLessonEnd").click();
      await tick();
      // The は lesson: an opening scene, a one-line rule per section, quick
      // checks, a sentence breakdown, spot the mistake, then the quiz.
      GrammarLessonsController.openLesson("wa-topic");
      await tick();
      const breakdownParts = [...document.querySelectorAll(".grammar-lesson-breakdown")][0].querySelectorAll(".grammar-lesson-part");
      result.grammarTopicLessonRenders = document.querySelector("#grammarLessonTitle").textContent === "The Topic Particle"
        && document.querySelector(".grammar-lesson-hero .grammar-glyph").textContent === "は"
        && document.querySelector(".grammar-lesson-hero-romaji").textContent === "wa"
        && document.querySelectorAll(".grammar-lesson-steps .grammar-lesson-step").length === 11
        && document.querySelector(".grammar-lesson-overview").textContent.includes("はじめまして")
        && document.querySelectorAll(".grammar-lesson-rule").length >= 7
        && breakdownParts.length === 3
        && [...breakdownParts].map((part) => part.dataset.tone).join("|") === "topic|particle|info"
        && document.querySelector(".grammar-lesson-breakdown-sentence").textContent.includes("Watashi wa gakusei desu.")
        && [...document.querySelectorAll(".grammar-lesson-section-title")].map((title) => title.textContent.split(".")[0]).join("") === "1234567891011";
      // A quick check answers in place: a wrong pick explains, a right one confirms.
      const check = document.querySelector(".grammar-lesson-check");
      const checkChoice = (text) => [...check.querySelectorAll(".grammar-lesson-check-choice")].find((button) => button.textContent === text);
      checkChoice("wa, then wa").click();
      const checkWrong = check.querySelector(".grammar-lesson-check-feedback").classList.contains("is-wrong")
        && check.querySelector(".grammar-lesson-check-feedback").textContent.includes("Haruna");
      checkChoice("ha, then wa").click();
      result.grammarQuickCheckAnswers = checkWrong
        && check.querySelector(".grammar-lesson-check-feedback").classList.contains("is-right")
        && check.querySelector(".grammar-lesson-check-feedback").getAttribute("role") === "status";
      // Spot the mistake hides each fix until it's asked for.
      const spotRow = document.querySelector(".grammar-lesson-spot-row");
      const spotHiddenFirst = spotRow.querySelector(".grammar-lesson-spot-answer").hidden;
      spotRow.querySelector(".grammar-lesson-spot-reveal").click();
      result.grammarSpotTheMistakeReveals = spotHiddenFirst
        && !spotRow.querySelector(".grammar-lesson-spot-answer").hidden
        && spotRow.querySelector(".grammar-lesson-spot-reveal").getAttribute("aria-expanded") === "true";
      // Your turn: a gap from the lesson's exercises, checked on the page.
      const turnItem = shippedLessons.LESSONS.find((lesson) => lesson.id === "wa-topic").exercises.find((exercise) => exercise.type === "particle" && exercise.blanks.length === 1);
      [...document.querySelectorAll(".grammar-lesson-turn-tile")].find((button) => button.textContent === turnItem.blanks[0].answers[0]).click();
      result.grammarYourTurnChecks = document.querySelector(".grammar-lesson-turn-feedback").classList.contains("is-correct")
        && [...document.querySelectorAll(".grammar-lesson-turn-tile")].every((button) => button.disabled)
        && !document.querySelector("#grammarLessonTurnNext").hidden;
      GrammarLessonsController.openLesson("desu");
      await tick();
      document.querySelector('.grammar-lesson-page .grammar-lesson-point-link[data-point-id="copula-desu"]').click();
      await waitFor(() => !document.querySelector("#grammarDetailLessons").hidden, "The です entry did not finish loading");
      const entryShell = document.querySelector("#grammarDetailDialog .grammar-detail-shell");
      result.grammarEntryFitsWithoutScrolling = document.querySelector("#grammarDetailDialog").open
        && entryShell.scrollHeight <= entryShell.clientHeight + 1
        && getComputedStyle(entryShell).scrollbarWidth === "none"
        && document.querySelectorAll("#grammarDetailDialog .grammar-detail-column").length === 2;
      document.querySelector("#grammarDetailDialog").close();
      // The first lessons: の is open on a fresh install; the later ones unlock in order.
      result.grammarNoLessonRenders = GrammarLessonsController.openLesson("no-possession")
        && document.querySelectorAll(".grammar-lesson-section-title").length === 10
        && document.querySelector("#grammarLessonQuizStart")?.textContent === "Retake quiz";
      result.grammarLaterLessonsWaitTheirTurn = GrammarLessonsController.openLesson("ne-yo") === false;
      GrammarLessonsController.openLesson("ka-question");
      await tick();
      result.grammarQuestionLessonRenders = document.querySelector("#grammarLessonTitle").textContent === "Asking Questions"
        && document.querySelector(".grammar-lesson-breakdown-sentence").textContent.includes("Mai-san wa gakusei desu ka.")
        && !document.querySelector("#grammarLessonEnd").hidden
        && document.querySelector("#grammarLessonEnd").getBoundingClientRect().right
          >= document.querySelector(".grammar-lesson-bar").getBoundingClientRect().right - 1
        && document.querySelector(".grammar-page-header .grammar-section-tabs") !== null
        && document.querySelector(".grammar-lesson-overview .grammar-lesson-group-title")?.textContent === "Start with a real moment";
      GrammarLessonsController.showLibrary();
      result.grammarEndLessonOnlyInALesson = !document.querySelector("#grammarLessonEnd");
      // An entry with nothing for its right column narrows to one column.
      openGrammarDetail("made-verb");
      await waitFor(() => document.querySelector("#grammarDetailDialog").classList.contains("is-single-column"), "A one-column entry did not narrow");
      result.grammarEntryNarrowsWhenAlone = document.querySelector("#grammarDetailDialog").getBoundingClientRect().width <= 761;
      openGrammarDetail("kono");
      await waitFor(() => !document.querySelector("#grammarDetailLessons").hidden, "The この entry did not load its lessons");
      result.grammarEntryWidensWithLinks = !document.querySelector("#grammarDetailDialog").classList.contains("is-single-column");
      // Entries the lessons teach show furigana above their kanji.
      openGrammarDetail("kuru");
      const entryReadings = (selector) => [...document.querySelectorAll(selector + " rt")].map((reading) => reading.textContent).join("|");
      result.grammarEntryHasFurigana = entryReadings("#grammarDetailPattern") === "く"
        && entryReadings("#grammarDetailFormation") === "く|き|こ|き"
        && entryReadings("#grammarDetailJapanese") === "ともだち|いえ|き"
        && [...document.querySelectorAll("#grammarDetailDialog rt")].every((reading) => reading.getAttribute("aria-hidden") === "true");
      document.querySelector("#grammarDetailDialog").close();

      document.querySelector("#dashboardNav").click();
      document.querySelector("#addTask").click();
      document.querySelector("#taskName").value = "General study accountability";
      document.querySelector("#taskType").value = "general";
      document.querySelector("#taskType").dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("#taskForm").dispatchEvent(new Event("submit", {
        bubbles: true,
        cancelable: true
      }));
      await tick();
      const generalTask = taskRow("General study accountability");
      result.generalTaskUsesApprovedIcon = generalTask
        ?.querySelector(".accountability-icon img")
        ?.getAttribute("src") === "../assets/icons/general-study.png";

      document.querySelector("#vocabNav").click();
      await waitFor(
        () => Boolean(window.VocabFoundations) && typeof foundationSession !== "undefined",
        "Vocabulary feature did not load on demand."
      );
      // Opening the page finishes by showing My decks; on a busy machine that
      // can land after the next steps, so let it finish first (the same load,
      // already under way: showView waits for it and changes nothing else).
      await showView("vocab");
      await tick();
      // The feature script finishes loading before the tab state is applied, so
      // wait for the state under test instead of assuming one timer tick is enough.
      await waitFor(
        () => document.querySelector("#vocabReviewTab")?.getAttribute("aria-selected") === "true"
          && !document.querySelector("#vocabDecksPage").hidden,
        "Vocabulary did not open on Home."
      );
      result.vocabLoadedOnDemand = Boolean(window.VocabPresentation && window.VocabFoundations);
      result.vocabCourseDataLoads = window.VocabCourse?.CORE_LESSONS.length === 136
        && window.VocabCourse.validateCourse().length === 0;
      result.vocabSidebarDefaultsToDecks = document.querySelector("#vocabReviewTab").getAttribute("aria-selected") === "true"
        && !document.querySelector("#vocabHomeFrame").hidden
        && !document.querySelector("#vocabDecksPage").hidden
        && !document.querySelector("#vocabUnitsTab, #vocabPortfolioTab, #vocabUnitsPage, #vocabPortfolioPage")
        && document.querySelector("#vocabPracticePage").hidden
        && document.querySelector("#vocabReviewPage").hidden;
      result.vocabTabsInOrder = [...document.querySelectorAll('#vocabView [role="tablist"] [role="tab"]')]
        .map((tab) => tab.textContent.trim()).join("|") === "Home|Practice|Dictionary";

      {
        // Home: Kanji's dashboard, with the Skoura N5 deck. Every Vocab word is in
        // it; nothing is studied yet, so New is the day's limit (20), Learn
        // and Due are 0, and Study Now waits for the cards. The cog changes
        // the limit and is hidden (keeping its space) on the other tabs.
        document.querySelector("#vocabReviewTab").click();
        await tick();
        const decks = document.querySelector("#vocabDecksPage");
        const deckWords = new Set(window.VocabCourse.LESSONS.flatMap((lesson) => lesson.words)).size;
        // The deck's first cards, in course order (vocab-deck-cards/*.js), and
        // how many are new today (10 a day by default).
        const deckCards = window.VocabDeckCards.CARDS;
        const firstDay = Math.min(10, deckCards.length);
        const [first, second] = deckCards;
        const plainOf = (card) => window.VocabDeckCards.plain(card.sentence);
        const counts = () => [...decks.querySelectorAll("#vocabDeckCounts [data-count]")].map((cell) => cell.textContent).join("/");
        // The deck loads after the tab opens; on a busy machine that is not
        // the next tick.
        await waitFor(() => counts() === firstDay + "/0/0" && decks.querySelector("#vocabDeckStudy:not(:disabled)"), () => "The Skoura N5 deck did not load: " + counts());
        result.vocabHomeIsSkouraDeck = !decks.hidden
          && document.querySelector("#vocabReviewTab").getAttribute("aria-selected") === "true"
          && !decks.querySelector(".kh-today-card")
          && decks.querySelector("#vocabDecksTitle")?.textContent === "Skoura N5"
          && deckWords >= 1261
          && decks.querySelector(".vh-spread-total").textContent === "0 of " + deckWords.toLocaleString("en-GB") + " learned"
          && Boolean(decks.querySelector("#vocabHomeFreePractice")) && Boolean(decks.querySelector("#vocabHomeOpenDictionary"))
          && counts() === firstDay + "/0/0"
          && !decks.querySelector("#vocabDeckStudy").disabled
          && !/anki/i.test(decks.textContent)
          && !document.querySelector("#vocabHeaderSettings").classList.contains("is-placeholder");
        // New words a day = 0: nothing to study.
        const newPerDay = document.querySelector("#vocabDeckNewPerDay");
        newPerDay.value = "0";
        newPerDay.dispatchEvent(new Event("change"));
        result.vocabDeckSettingsSave = counts() === "0/0/0" && decks.querySelector("#vocabDeckStudy").disabled
          && JSON.parse(localStorage.getItem(VOCAB_DECK_SETTINGS_KEY)).newPerDay === 0;
        newPerDay.value = "10";
        newPerDay.dispatchEvent(new Event("change"));
        // Study Now: the front has the word and its sentence only; Show
        // answer adds furigana, the meaning, the English, audio, the picture
        // and its links, and the next interval above each rating. The deck
        // page redraws after the setting changes, so wait for Study Now.
        await waitFor(() => decks.querySelector("#vocabDeckStudy:not(:disabled)"), "Study Now did not come back after the setting changed");
        decks.querySelector("#vocabDeckStudy").click();
        const face = () => decks.querySelector("#vocabStudyCard");
        result.vocabCardFrontOnlyWordAndSentence = Boolean(face())
          && face().querySelector(".vh-card-word").textContent === window.VocabCourse.wordById(first.wordId).expression
          && face().querySelector(".vh-card-sentence").textContent === plainOf(first)
          && !face().querySelector("rt, img, .vh-card-answer, .vh-audio");
        decks.querySelector("#vocabStudyShow").click();
        result.vocabCardBackHasEverything = face().querySelectorAll(".vh-card-sentence rt").length === first.sentence.flatMap((part) => (part.target ? part.parts : [part])).filter((part) => typeof part !== "string").length
          && face().querySelector(".vh-card-meaning").textContent === first.meaning
          && face().querySelector(".vh-card-english").textContent === first.english
          && face().querySelector(".vh-card-image") !== null
          && face().querySelectorAll(".vh-audio").length === 2
          && [...face().querySelectorAll(".vh-card-link")].map((link) => link.textContent).join("|") === "Image source|Learn more"
          && [...decks.querySelectorAll(".vh-rate strong")].map((name) => name.textContent).join("|") === "Again|Hard|Good|Easy"
          && [...decks.querySelectorAll(".vh-rate-when")].map((when) => when.textContent).join("|") === "<1m|<6m|<10m|4d";
        // Keyboard and scheduling: Space rates Good, which moves the card to
        // its 10m step; with nothing else left it comes back at once (learn
        // ahead), counted as learning. Easy then graduates it to review, and
        // the deck is done for now, with the answers saved.
        const press = (key) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
        press(" ");
        const study = () => decks.querySelector("#vocabStudyCounts")?.textContent.replace(/\\s+/g, "");
        result.vocabCardKeyboardShortcuts = !document.querySelector("#vocabStudyKeys, .vh-study-keys")
          && Boolean(face()) && !face().querySelector(".vh-card-answer")
          && face().querySelector(".vh-card-sentence").textContent === plainOf(second)
          && study() === (firstDay - 1) + "new·1learning·0due";
        press(" ");
        result.vocabCardKeyboardShortcuts &&= Boolean(face()?.querySelector(".vh-card-answer"));
        press("4");
        const saved = JSON.parse(localStorage.getItem(VOCAB_SRS_KEY) || "{}");
        result.vocabCardScheduled = Boolean(face())
          && saved.cards?.[first.wordId]?.state === "learning"
          && saved.cards?.[second.wordId]?.state === "review" && saved.cards[second.wordId].interval >= 4
          && saved.log?.map((entry) => entry.rating).join(",") === "3,4";
        document.querySelector("#vocabHeaderBack").click();
        result.vocabHomeAfterStudy = counts() === (firstDay - 2) + "/1/0"
          && decks.querySelector(".vh-spread-total").textContent.startsWith("1 of ")
          && decks.querySelector(".vh-memory-card .kh-gauge-value")?.textContent === "None yet"
          && decks.querySelector(".vh-studied .kh-forecast-row .kh-forecast-count")?.textContent === "2"
          && decks.querySelectorAll(".vh-studied .kh-forecast-row:first-child .vh-studied-part").length === 2
          && decks.querySelectorAll(".vh-spread-bar .vh-spread-part").length === 3;
        // Put the deck back as a new learner has it.
        localStorage.removeItem(VOCAB_SRS_KEY);
        rendererControllers.get("vocab-home").show("decks");
        // A tab can load its controller on first use: wait for it to draw
        // (up to 3 seconds) rather than one tick, which was flaky.
        const settle = async (ready) => { for (let i = 0; i < 60 && !ready(); i += 1) await new Promise((resolve) => setTimeout(resolve, 50)); };
        document.querySelector("#vocabPracticeTab").click();
        await settle(() => !document.querySelector("#vocabWordPracticePage").hidden && !document.querySelector("#vocabHeaderSettings").inert);
        // The cog stays beside the tabs on Practice (and Dictionary) too.
        result.vocabDeckCogOnEveryTab = !document.querySelector("#vocabHeaderSettings").classList.contains("is-placeholder")
          && !document.querySelector("#vocabHeaderSettings").inert && !document.querySelector("#vocabHeaderSettings").hidden;
        document.querySelector("#vocabReviewTab").click();
        await tick();

        // The Dictionary, as Grammar's: empty until a lesson is completed,
        // then that lesson's words, searchable and sorted by type.
        document.querySelector("#vocabDictionaryTab").click();
        await settle(() => !document.querySelector("#vocabDictionaryPage").hidden && Boolean(document.querySelector("#vocabDictionaryPage #vocabDictionarySearch")));
        const dictionary = document.querySelector("#vocabDictionaryPage");
        result.vocabDictionaryEmptyFirst = !dictionary.hidden
          && Boolean(dictionary.querySelector(".grammar-library-search-row #vocabDictionarySearch"))
          && Boolean(dictionary.querySelector(".grammar-library-empty"))
          && !dictionary.querySelector(".vh-dictionary-word");
        const savedProgress = JSON.stringify(wordProgress);
        const greetings = window.VocabCourse.lessonById("first-sentences-greetings").words;
        greetings.forEach((id) => { wordProgress.words[id] = { lesson: { metAt: 1, knownAt: 0, doneAt: 1, usedAt: 0, useCorrect: 0, useWrong: 0 } }; });
        setVocabMode("dictionary");
        const cards = [...dictionary.querySelectorAll(".vh-dictionary-word")];
        result.vocabDictionaryShowsCompletedLessons = cards.length === greetings.length
          && cards.every((card) => greetings.includes(card.dataset.wordId) && !card.querySelector(".grammar-library-point-where"))
          && dictionary.querySelector(".grammar-library-total strong")?.textContent === String(greetings.length)
          && dictionary.querySelector(".grammar-library-category.active")?.textContent.startsWith("All");
        const search = dictionary.querySelector("#vocabDictionarySearch");
        // Typing starts in the box (the test window may not have the
        // system's focus, so nothing else puts it there).
        search.focus();
        search.value = "good morning";
        search.dispatchEvent(new Event("input", { bubbles: true }));
        await waitFor(() => dictionary.querySelectorAll(".vh-dictionary-word").length === 1 && document.activeElement?.id === "vocabDictionarySearch",
          () => "The search did not narrow to one word: " + dictionary.querySelectorAll(".vh-dictionary-word").length + " shown, focus on " + (document.activeElement?.id || document.activeElement?.tagName));
        result.vocabDictionarySearches = dictionary.querySelectorAll(".vh-dictionary-word").length === 1
          && document.activeElement?.id === "vocabDictionarySearch";
        search.value = "";
        dictionary.querySelector("#vocabDictionarySearch").value = "";
        dictionary.querySelector("#vocabDictionarySearch").dispatchEvent(new Event("input", { bubbles: true }));
        // With lesson 1 completed, lesson 2 opens.
        result.vocabCompletingOpensNextLesson = window.VocabHome.unitRows(window.VocabCourse, WordProgressView.status)[0].lessons[1].unlocked;
        wordProgress = JSON.parse(savedProgress);
        setVocabMode("decks");
      }

      // The Practice tab opens Vocab Practice, laid out as Kanji's
      // (tests/vocab-practice-e2e.js walks through it). The old drill stays
      // for Today's Vocab tasks, which open it directly.
      document.querySelector("#vocabPracticeTab").click();
      await tick();
      for (let i = 0; i < 60 && (document.querySelector("#vocabWordPracticePage").hidden || rendererControllers.get("vocab-practice")?.state?.() !== "setup"
        || !document.querySelector("#vocabHomeFrame").hidden); i += 1) await new Promise((resolve) => setTimeout(resolve, 50));
      result.vocabPracticeTabOpensPractice = document.querySelector("#vocabPracticeTab").getAttribute("aria-selected") === "true"
        && !document.querySelector("#vocabWordPracticePage").hidden
        && rendererControllers.get("vocab-practice").state() === "setup"
        && document.querySelector("#vocabPracticePage").hidden
        && document.querySelector("#vocabPracticeControls").hidden
        && document.querySelector("#vocabHomeFrame").hidden;
      setVocabMode("practice");
      await waitFor(() => !document.querySelector("#vocabPracticePage").hidden, "The drill did not open.");
      result.vocabDrillStillOpens = document.querySelector("#vocabPracticeTab").getAttribute("aria-selected") === "true"
        && !document.querySelector("#vocabPracticeControls").hidden;
      // Vocab's progress panel; Kanji Practice is laid out like Kana's now and
      // has none.
      const practicePath = document.querySelector("#vocabView .practice-path");
      result.practiceProgressPanelsMatchAcrossDrills = Boolean(practicePath)
        && practicePath.querySelectorAll(".practice-path-seg").length === 2
        && practicePath.querySelectorAll(".practice-path-tag").length === 3
        && !document.querySelector("#kanjiView .practice-path");
      const kanaDirectionBeforeVocabTab = selectedDirection;
      document.querySelector('[data-foundation-direction="reading"]').click();
      await tick();
      document.querySelector('[data-foundation-direction="meaning"]').click();
      await tick();
      result.vocabDirectionDoesNotTriggerKanaListening = selectedDirection === kanaDirectionBeforeVocabTab
        && document.querySelectorAll('#kanaView [data-direction].active').length === 1
        && document.querySelector('#kanaView [data-direction].active').dataset.direction === kanaDirectionBeforeVocabTab;
      if (!foundationSession) {
        document.querySelector("#vocabFoundationStart").click();
        await tick();
      } else if (document.querySelector("#vocabFoundationPickerDialog").open) {
        document.querySelector("#vocabFoundationStart").click();
        await tick();
      }

      const word = window.VocabFoundations.ALL_WORDS.find((candidate) =>
        candidate.segments.some((segment) => typeof segment === "object")
      );
      foundationSession.currentWordId = word.id;
      foundationCurrentWord = word;
      foundationSession.currentCardWrong = false;
      foundationSession.currentAnswered = false;
      foundationAnswered = false;
      foundationInstantCardWrong = false;

      foundationSession.currentDirection = "reading";
      renderFoundationQuestion();
      result.readingHidesFurigana = document.querySelectorAll("#vocabFoundationPrompt rt").length === 0;
      result.promptDoesNotExposeAnswer = document.querySelector("#vocabFoundationPrompt")
        .getAttribute("aria-label") === window.VocabPresentation.visibleText(word);

      foundationSession.currentAnswered = true;
      foundationAnswered = true;
      renderFoundationQuestion();
      result.feedbackRevealsFurigana = document.querySelectorAll("#vocabFoundationPrompt rt").length > 0;

      foundationSession.currentDirection = "meaning";
      foundationSession.currentAnswered = false;
      foundationAnswered = false;
      renderFoundationQuestion();
      result.meaningShowsFurigana = document.querySelectorAll("#vocabFoundationPrompt rt").length > 0;

      foundationSession.currentDirection = "flexible";
      renderFoundationQuestion();
      result.flexibleHidesFurigana = document.querySelectorAll("#vocabFoundationPrompt rt").length === 0;

      // The word lists open from the Anki repair page, which Anki Stats links to.
      setVocabMode("review");
      document.querySelector("#vocabLibraryOpen").click();
      await waitFor(() => document.querySelectorAll(".vocab-library-word").length > 0,
        "Virtual vocabulary library did not render.");
      result.vocabLibraryVirtualised = document.querySelectorAll(".vocab-library-word").length
        < window.VocabFoundations.ALL_WORDS.length
        && Boolean(document.querySelector("#vocabLibraryWords .virtual-collection-canvas"));
      document.querySelector("#vocabLibraryCreateSet").click();
      await waitFor(() => document.querySelectorAll(".vocab-custom-set-word").length > 0,
        "Virtual custom-set vocabulary list did not render.");
      result.vocabCustomSetVirtualised = document.querySelectorAll(".vocab-custom-set-word").length
        < vocabCustomVisibleWordIds.length
        && Boolean(document.querySelector("#vocabCustomSetWords .virtual-collection-canvas"));
      document.querySelector("#vocabCustomSetCancel").click();
      setVocabMode("practice");
      await tick();

      // A set created from the practice picker is selected when the picker
      // reopens. Deleting it afterwards restores the earlier selection.
      openFoundationPicker();
      document.querySelector("#vocabFoundationCreateSet").click();
      document.querySelector("#vocabCustomSetName").value = "Picker set";
      document.querySelector("#vocabCustomSetName").dispatchEvent(new Event("input", { bubbles: true }));
      await waitFor(() => Boolean(document.querySelector("[data-vocab-custom-word]")),
        "Custom-set word list did not render from the picker.");
      const pickerWord = document.querySelector("[data-vocab-custom-word]");
      pickerWord.checked = true;
      pickerWord.dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("#vocabCustomSetSave").click();
      await tick();
      const pickerSet = vocabData.foundation.customSets.find((set) => set.name === "Picker set");
      const pickerSourceId = pickerSet ? customSetSourceId(pickerSet) : "";
      result.customSetFromPickerIsSelected = Boolean(pickerSet)
        && document.querySelector("#vocabFoundationPickerDialog").open
        && vocabData.foundation.settings.selectedSources.includes(pickerSourceId)
        && document.querySelector("#vocabFoundationCustomOptions input[value='" + pickerSourceId + "']")?.checked === true;
      if (pickerSet) {
        openDeleteVocabCustomSet(pickerSet.id);
        document.querySelector("#vocabDeleteCustomSetConfirm").click();
      }
      result.deletedPickerSetIsUnselected = Boolean(pickerSet)
        && !vocabData.foundation.customSets.some((set) => set.id === pickerSet.id)
        && !vocabData.foundation.settings.selectedSources.includes(pickerSourceId);
      document.querySelector("#vocabFoundationClosePicker").click();
      await tick();

      // Removing a confusion in the word dialog keeps a mnemonic saved after
      // the dialog opened. The record stands in for one built from Anki data.
      const aidKey = "e2e-memory-aid-word";
      vocabDataStore.setMemoryAid(aidKey, {
        mnemonic: "Old mnemonic",
        sentence: "",
        confusionKeys: ["e2e-confused-word"],
        updatedAt: 1
      });
      vocabRecoveryRecords = [{
        key: aidKey,
        recovery: { state: "needs-repair" },
        study: { term: "見る", reading: "みる", meaning: "to see" },
        reason: "Stand-in record for the memory aid check.",
        source: {},
        prescription: { title: "Repair", summary: "", steps: [] },
        confusions: [{ key: "e2e-confused-word", term: "見せる", reading: "みせる", reason: "Added by you" }]
      }];
      openVocabWord(aidKey);
      document.querySelector("#vocabWordMnemonic").value = "New mnemonic";
      document.querySelector("#vocabSaveMemoryAid").click();
      [...document.querySelectorAll("#vocabWordConfusions button")]
        .find((button) => button.textContent.trim() === "Remove")
        ?.click();
      result.removingConfusionKeepsNewMnemonic = vocabData.memoryAids[aidKey]?.mnemonic === "New mnemonic"
        && vocabData.memoryAids[aidKey].confusionKeys.length === 0;
      document.querySelector("#vocabCloseWord").click();

      document.querySelector("#dashboardNav").click();
      await tick();
      document.querySelector("#addTask").click();
      document.querySelector("#taskName").value = "Vocabulary accountability";
      document.querySelector("#taskType").value = "vocab";
      document.querySelector("#taskType").dispatchEvent(new Event("change", { bubbles: true }));
      // A Vocab task is the day's Skoura N5 deck cards: no timer, ticked off
      // once the deck has nothing left for today.
      result.practiceCompletionRuleIsClear = document.querySelector("#taskCompletionRule").textContent.includes("Open takes you to the Skoura N5 deck")
        && document.querySelector("#taskCompletionRule").textContent.includes("ticks itself off")
        && document.querySelector("#taskDurationField").hidden;
      document.querySelector("#taskNotificationEnabled").checked = true;
      document.querySelector("#taskNotificationEnabled").dispatchEvent(new Event("change", { bubbles: true }));
      result.reminderExplainsTrayDependency = Boolean(document.querySelector('.info-tip-button[aria-describedby="taskReminderRule"]'))
        && document.querySelector("#taskReminderRule").textContent.includes("system tray")
        && document.querySelector("#taskReminderRule").textContent.includes("Fully quitting");
      document.querySelector("#taskNotificationEnabled").checked = false;
      document.querySelector("#taskNotificationEnabled").dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("#taskForm").dispatchEvent(new Event("submit", {
        bubbles: true,
        cancelable: true
      }));
      await tick();

      result.vocabTaskCreated = Boolean(taskRow("Vocabulary accountability"));
      result.vocabTaskOffersOpen = taskRow("Vocabulary accountability")?.querySelector(".task-start")?.textContent === "Open";
      taskRow("Vocabulary accountability")?.querySelector(".task-start")?.click();
      await waitFor(() => !document.querySelector("#vocabView").hidden && document.querySelector("#vocabReviewTab").getAttribute("aria-selected") === "true",
        "The Vocab task did not open the deck on Vocab Home");
      result.vocabTaskRoutesToSetup = Boolean(document.querySelector("#vocabDeckStudy"));

      // Study today's cards until the deck has nothing left.
      document.querySelector("#vocabDeckStudy")?.click();
      await tick();
      const pressDeckKey = (key) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      for (let answered = 0; answered < 300 && document.querySelector("#vocabStudyCard"); answered += 1) {
        pressDeckKey(" ");
        await tick();
        pressDeckKey("3");
        await tick();
      }
      await tick();

      const stored = JSON.parse(localStorage.getItem("japanese-accountability-v1"));
      const task = stored.tasks.find((item) => item.title === "Vocabulary accountability");
      const taskKey = task.id + "::" + localDateKey();
      result.vocabTaskAutoCompletes = Boolean(stored.completions[taskKey]);
      result.automaticCompletionStoresEvidence = stored.completionDetails[taskKey]?.method === "automatic"
        && stored.completionDetails[taskKey]?.evidence === "Vocab deck done for today";
      result.vocabTaskHasNoTimer = task.durationMinutes === null;

      document.querySelector("#dashboardNav").click();
      result.completedTaskChecked = Boolean(taskRow("Vocabulary accountability")
        ?.querySelector(".accountability-checkbox input")?.checked);
      result.completedTaskExplainsEvidence = taskRow("Vocabulary accountability")
        ?.querySelector(".accountability-copy > span")?.textContent.includes("ticked off for you");
      const completedUndo = taskRow("Vocabulary accountability").querySelector(".task-menu .task-undo");
      result.completedTaskOffersUndo = Boolean(completedUndo);
      completedUndo?.click();
      await tick();
      result.undoRestoresTask = !accountability.completions[taskKey]
        && !accountability.completionDetails[taskKey]
        && !taskRow("Vocabulary accountability")?.querySelector(".accountability-checkbox input")?.checked;
      setTaskComplete(task.id, localDateKey(), true, { method: "automatic", evidence: "Vocab deck done for today" });

      const rolloverFrom = shiftDateKey(localDateKey(), -1);
      const rolloverSession = studyTimer.createTaskSession({ id: "rollover-task", durationMinutes: 10 }, rolloverFrom);
      rolloverSession.startedAt = Date.now();
      rolloverSession.activeElapsedMs = 45000;
      rolloverSession.lastTickAt = Date.now();
      rolloverSession.lastActivityAt = 0;
      activeKanaTask = rolloverSession;
      runtimeDateKey = rolloverFrom;
      selectedDashboardDate = rolloverFrom;
      await runBackgroundWork();
      result.dateRolloverFollowsTodaySafely = selectedDashboardDate === localDateKey()
        && activeKanaTask.dateKey === rolloverFrom
        && activeKanaTask.activeElapsedMs === 45000;
      activeKanaTask = null;
      saveActiveSessions(true);

      // Deleting a task must remove every task-scoped record and stop any
      // active timer that points to it. Otherwise the hidden session keeps
      // ticking while reminder/completion data can never be reached again.
      document.querySelector("#addTask").click();
      document.querySelector("#taskName").value = "Disposable Kana task";
      document.querySelector("#taskType").value = "kana";
      document.querySelector("#taskType").dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("#taskForm").dispatchEvent(new Event("submit", {
        bubbles: true,
        cancelable: true
      }));
      await tick();
      const disposable = accountability.tasks.find((item) => item.title === "Disposable Kana task");
      const disposableKey = completionKey(disposable.id, localDateKey());
      accountability.completions[disposableKey] = true;
      accountability.completionDetails[disposableKey] = {
        method: "manual", source: "checkbox", evidence: "Checked off manually.", completedAt: Date.now()
      };
      accountability.logs[disposableKey] = logbook.makeLogEntry(10, "minutes", 10, Date.now());
      accountability.notified[disposableKey + "::00:00"] = true;
      accountability.taskDispositions[completionKey(disposable.id, shiftDateKey(localDateKey(), -1))] = {
        status: "skipped", at: Date.now()
      };
      activeKanaTask = studyTimer.createTaskSession(disposable, localDateKey());
      renderDashboard();
      taskRow("Disposable Kana task").querySelector(".task-edit").click();
      document.querySelector("#deleteTask").click();
      document.querySelector("#confirmDeleteTask").click();
      await tick();
      result.deletedTaskStopsKanaTimer = activeKanaTask === null;
      result.deletedTaskCleansRecords = !accountability.tasks.some((item) => item.id === disposable.id)
        && !Object.keys(accountability.completions).some((key) => key.startsWith(disposable.id + "::"))
        && !Object.keys(accountability.completionDetails).some((key) => key.startsWith(disposable.id + "::"))
        && !Object.keys(accountability.logs).some((key) => key.startsWith(disposable.id + "::"))
        && !Object.keys(accountability.notified).some((key) => key.startsWith(disposable.id + "::"))
        && !Object.keys(accountability.taskDispositions).some((key) => key.startsWith(disposable.id + "::"));

      // The same goes for a Kanji task whose timer is running: deleting it has
      // to clear the session and its interval, not leave them ticking.
      document.querySelector("#addTask").click();
      document.querySelector("#taskName").value = "Disposable Kanji task";
      document.querySelector("#taskType").value = "kanji";
      document.querySelector("#taskType").dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector('#taskKanjiModeField [data-kanji-mode="practice"]').click();
      document.querySelector("#taskForm").dispatchEvent(new Event("submit", {
        bubbles: true,
        cancelable: true
      }));
      await tick();
      const disposableKanji = accountability.tasks.find((item) => item.title === "Disposable Kanji task");
      activeKanjiTask = studyTimer.createTaskSession(disposableKanji, localDateKey());
      activeKanjiTask.startedAt = Date.now();
      activeKanjiTask.lastTickAt = Date.now();
      restartAccountabilityInterval("kanji");
      const kanjiTimerWasRunning = kanjiTaskCountdownInterval !== null;
      renderDashboard();
      taskRow("Disposable Kanji task").querySelector(".task-edit").click();
      document.querySelector("#deleteTask").click();
      document.querySelector("#confirmDeleteTask").click();
      await tick();
      result.deletedTaskStopsKanjiTimer = kanjiTimerWasRunning
        && activeKanjiTask === null
        && kanjiTaskCountdownInterval === null
        && !accountability.tasks.some((item) => item.id === disposableKanji.id);

      // A target-based log is another valid completion path. Once its target
      // is met the reminder engine must be as quiet as it is for a checkbox.
      const loggedTask = {
        id: "logged-complete-test",
        title: "Logged task",
        type: "general",
        date: localDateKey(),
        repeat: "daily",
        log: { unit: "minutes", target: 10 },
        notificationEnabled: true,
        notificationTime: "00:00",
        createdAt: Date.now()
      };
      accountability.tasks.push(loggedTask);
      const loggedKey = completionKey(loggedTask.id, localDateKey());
      accountability.logs[loggedKey] = logbook.makeLogEntry(10, "minutes", 10, Date.now());
      checkScheduledNotifications();
      result.completedLogSuppressesReminder = !Object.keys(accountability.notified)
        .some((key) => key.startsWith(loggedTask.id + "::"));

      // A fresh profile has no sign of Anki, so it starts with Anki off; this
      // learner turns it on (anki-off-e2e.js covers the switch itself).
      decideAnkiInUse(true);
      document.querySelector("#ankiStatsNav").click();
      await waitFor(() => rendererControllers.has("anki-stats"), "Anki Stats did not load on demand.");
      const largeAnkiHistory = ${JSON.stringify(ankiLargeHistoryFixture())};
      ankiStatsStore.replaceFromHistory({ sessions: largeAnkiHistory.sessions, total: largeAnkiHistory.totalSessions });
      const largeSessionCardCount = largeAnkiHistory.sessions[0].uniqueCards;
      renderAnkiStats();
      document.querySelector("#ankiSessionList .anki-history-item").click();
      result.ankiSessionsCapped = document.querySelectorAll(".anki-history-item").length === 10
        && ankiStats.sessions.length > 10;
      result.ankiLargeSessionSummarized = document.querySelector("#ankiDetailUnique").textContent === largeSessionCardCount.toLocaleString()
        && document.querySelectorAll("#ankiSessionTroubleCards li").length <= 8;
      document.querySelector("#ankiSessionBack").click();

      // The page from a realistic saved history, with Anki unreachable.
      const ankiText = (selector) => document.querySelector(selector).textContent.trim();
      const ankiFixtureSessions = ${JSON.stringify(ankiStatsFixture().sessions)};
      ankiStatsStore.replaceFromHistory({ sessions: [], total: 0 });
      await showView("anki-stats");
      await waitFor(() => !document.querySelector("#ankiStatsSetup").hidden, "The Anki setup card did not appear with no saved sessions.");
      result.ankiSetupWhenNothingSaved = ankiText("#ankiStatsAddonCode") === "2055492159"
        && ankiText("#ankiConnectionPillText") === "Anki disconnected"
        && !document.querySelector("#ankiStatsTroubleshoot").hidden
        && document.querySelectorAll("#ankiStatsTroubleshoot input[type=checkbox]").length === 4
        && /reach Anki · checked/.test(ankiText("#ankiStatsCheckResult"))
        && document.querySelector("#ankiActivity").hidden
        && document.querySelector("#ankiStatsDetail").hidden;

      ankiStatsStore.replaceFromHistory({ sessions: ankiFixtureSessions, total: ankiFixtureSessions.length });
      await refreshLifetimeAnkiPerformance(true);
      renderAnkiStats();
      await new Promise(requestAnimationFrame);
      result.ankiHistoryShowsSessionCount = ankiText("#ankiHistoryCount") === "9 sessions";
      result.ankiNoticeWhenUnreachableWithHistory = !document.querySelector("#ankiStatsConnection").hidden
        && document.querySelector("#ankiStatsSetup").hidden
        && document.querySelector("#ankiStatsTroubleshoot").hidden
        && ankiText("#ankiConnectionPillText") === "Anki disconnected";
      document.querySelector("#ankiStatsNotWorking").click();
      result.ankiNotWorkingShowsChecklist = !document.querySelector("#ankiStatsTroubleshoot").hidden
        && document.querySelector("#ankiStatsNotWorking").getAttribute("aria-expanded") === "true";
      document.querySelector("#ankiStatsNotWorking").click();
      const strip = document.querySelector("#ankiActivityStrip");
      const activityMatchesRange = (days) => {
        const { evidenceTimeline, dailyReviewCounts } = lifetimeAnkiPerformance();
        const { current } = window.AnkiTimeline.rollingComparison(evidenceTimeline, days, localDateKey());
        const recent = Object.entries(dailyReviewCounts).filter(([date]) => date >= current.startDate && date <= current.endDate);
        const reviews = recent.reduce((sum, [, count]) => sum + count, 0);
        return ankiText("#ankiActivityRecall") === current.firstPassRate + "%"
          && ankiText("#ankiActivityReviews") === reviews.toLocaleString()
          && ankiText("#ankiActivityDays") === recent.length + " / " + days
          && strip.querySelectorAll(".anki-activity-column").length === days;
      };
      result.ankiActivityFromDailyTimeline = activityMatchesRange(7)
        && strip.querySelectorAll('.anki-activity-day:not([data-level="0"])').length === 5
        && strip.getAttribute("aria-label").includes("no reviews")
        && strip.textContent.includes("Today");
      result.ankiNewestAppearsInJournal = document.querySelector("#ankiSessionList .anki-history-item strong").textContent === ankiStats.sessions[0].title
        && ankiText("#ankiSessionList .anki-day-heading") === "Today";
      document.querySelector("#ankiSessionList .anki-history-item").click();
      // A session opens on its own page, and All sessions returns to it in the list.
      result.ankiJournalOpensRecap = document.querySelector("#ankiActivity").hidden
        && document.querySelector("#ankiSessionsSection").hidden
        && !document.querySelector("#ankiStatsDetail").hidden
        && document.activeElement === document.querySelector("#ankiDetailTitle")
        && selectedAnkiStatsSessionId === ankiStats.sessions[0].id
        && ankiText("#ankiDetailTitle") === ankiStats.sessions[0].title;
      document.querySelector("#ankiSessionBack").click();
      result.ankiRecapCollapsesInPlace = document.querySelector("#ankiStatsDetail").hidden
        && document.activeElement?.dataset.ankiSessionId === ankiStats.sessions[0].id;
      const olderSession = ankiStats.sessions[6];
      document.querySelector('[data-anki-session-id="' + olderSession.id + '"]').click();
      result.ankiHistoryExpandsOlderRow = selectedAnkiStatsSessionId === olderSession.id
        && ankiText("#ankiDetailUnique") === olderSession.uniqueCards.toLocaleString()
        && !document.querySelector("#ankiStatsDetail").hidden;
      result.ankiRecapStaysInline = !document.querySelector("#ankiSessionTrouble").hidden
        && !document.querySelector("#ankiSessionEasy").hidden
        && document.querySelectorAll("#ankiSessionTips li").length > 0;
      document.querySelector("#ankiSessionMenuButton").click();
      result.ankiSessionMenuOffersRenameAndDelete = !document.querySelector("#ankiSessionMenu").hidden
        && ankiText("#renameAnkiSession") === "Rename session" && ankiText("#deleteAnkiSession") === "Delete session";
      document.querySelector("#renameAnkiSession").click();
      result.ankiSessionMenuOpensRename = document.querySelector("#ankiSessionEditor").open && document.querySelector("#ankiSessionMenu").hidden;
      document.querySelector("#cancelAnkiSessionEditor").click();
      document.querySelector("#ankiSessionBack").click();
      document.querySelector('.anki-range-button[data-anki-range="30"]').click();
      result.ankiActivityShowsThirtyDays = document.querySelector('.anki-range-button[data-anki-range="30"]').getAttribute("aria-pressed") === "true"
        && strip.querySelectorAll('.anki-activity-day:not([data-level="0"])').length === 8
        && activityMatchesRange(30);
      document.querySelector('.anki-range-button[data-anki-range="7"]').click();

      kanaHistory.sessions = [
        { at: Date.now() - 86400000, answers: 20, correct: 16, incorrect: 4, totalResponseMs: 60000, script: "hiragana" },
        { at: Date.now(), answers: 25, correct: 23, incorrect: 2, totalResponseMs: 50000, script: "hiragana" }
      ];
      // The Statistics tab preserves the detailed level-scoped figures.
      await showView("profile");
      selectProfileTab("statistics");
      await tick();
      const profileStats = document.querySelector("#profileStats");
      const profileCard = (id) => profileStats.querySelector("#" + id);
      result.profileIsOneStatsPage = [...profileStats.children].map((node) => node.id).join() === [
        "profileTodayCard", "profileAnswersCard", "profileDueCard", "profileCountsCard",
        "profileLearnedCard", "profileRetentionCard", "profileRightWrongCard", "profileHourlyCard", "profileStagesCard", "profileSpeedCard"
      ].join()
        && document.querySelector("#profileStatisticsTab").getAttribute("aria-selected") === "true"
        && !document.querySelector("#profileMilestones, #profileLedger, #profileReports, #profileStampDialog, #profileView .kana-mastery-grid")
        && document.querySelector("#profileLevelName").textContent === "SJP-5 Japanese"
        && [...profileStats.querySelectorAll(".profile-stat-card")].every((card) => document.getElementById(card.getAttribute("aria-labelledby"))?.closest(".profile-stat-card") === card)
        && !/reading/i.test(profileStats.textContent)
        && !profileStats.textContent.includes("coming soon")
        && !profileStats.textContent.toLowerCase().includes("overall score");
      // Two kana sessions, yesterday and today.
      result.profileTodayCard = /Kana\s*25 answers, 92% right/.test(profileCard("profileTodayCard").textContent)
        && profileCard("profileTodayCard").querySelector("h2")?.textContent === "Today"
        && profileCard("profileTodayCard").querySelectorAll(".profile-today-tile").length === 4;
      const retentionRow = (label) => [...profileCard("profileRetentionCard").querySelectorAll("tbody tr")]
        .find((row) => row.querySelector("th").textContent === label);
      result.profileRetentionTable = [...profileCard("profileRetentionCard").querySelectorAll("tbody th")].map((cell) => cell.textContent).join()
          === "Today,Yesterday,Last week,Last month,Last year"
        && retentionRow("Today").querySelectorAll("td")[0].textContent === "92%"
        && retentionRow("Yesterday").querySelectorAll("td")[0].textContent === "80%"
        && Boolean(profileCard("profileRetentionCard").querySelector("table caption"));
      const kanaSplit = profileCard("profileRightWrongCard").querySelector('[data-section="kana"]');
      result.profileRightWrong = kanaSplit.textContent.includes("39 right · 6 wrong")
        && kanaSplit.querySelector(".profile-split-share").textContent === "87%"
        && kanaSplit.getAttribute("aria-label") === "Kana: 39 right, 6 wrong, 87%";
      result.profileHourly = profileCard("profileHourlyCard").querySelectorAll(".profile-chart-hit").length === 24
        && /Answers by the hour/.test(profileCard("profileHourlyCard").querySelector("[role=img]").getAttribute("aria-label"));
      // A card's switches redraw only that card and keep focus on the switch.
      const answersChart = () => profileCard("profileAnswersCard").querySelector("[role=img]");
      const answersBefore = answersChart().getAttribute("aria-label");
      profileCard("profileAnswersCard").querySelector('[data-profile-switch="answers"] [data-profile-option="year"]').click();
      result.profileAnswersRange = /per week over the last 365 days/.test(answersChart().getAttribute("aria-label"))
        && answersBefore.includes("last 30 days")
        && profileCard("profileAnswersCard").querySelector('[data-profile-option="year"]').getAttribute("aria-pressed") === "true"
        && document.activeElement?.dataset.profileOption === "year";
      profileCard("profileAnswersCard").querySelector('[data-profile-switch="answersMeasure"] [data-profile-option="minutes"]').click();
      result.profileAnswersTime = profileCard("profileAnswersCard").textContent.includes("Study time by section.")
        && profileCard("profileAnswersCard").querySelector('[data-profile-switch="answersMeasure"] [data-profile-option="minutes"]').getAttribute("aria-pressed") === "true";
      profileCard("profileAnswersCard").querySelector('[data-profile-switch="answersMeasure"] [data-profile-option="answers"]').click();
      profileCard("profileAnswersCard").querySelector('[data-profile-switch="answers"] [data-profile-option="month"]').click();
      // Item counts: a bar per section and one for the whole level, each
      // named with its counts, and the level's figures under them.
      const stateRows = [...profileCard("profileCountsCard").querySelectorAll(".profile-state-row")];
      result.profileItemCounts = stateRows.length >= 2
        && stateRows.at(-1).classList.contains("is-total")
        && /^All N5: Not started [\\d,]+, Learning [\\d,]+, Developing [\\d,]+, Known [\\d,]+$/.test(stateRows.at(-1).getAttribute("aria-label"))
        && profileCard("profileCountsCard").querySelectorAll(".profile-stat-figures > div").length === 4;
      result.profileItemCountsBySection = Boolean(profileCard("profileCountsCard").querySelector('.profile-state-row[data-section="kana"]'))
        && !profileCard("profileCountsCard").querySelector("[data-profile-switch]");
      result.profileDueAndStages = profileCard("profileDueCard").querySelectorAll(".profile-stat-figures > div").length === 4
        && Boolean(profileCard("profileStagesCard"))
        // Newly learned shows its two figures, or says what fills it.
        && (profileCard("profileLearnedCard").querySelectorAll(".profile-stat-figures > div").length === 2
          || profileCard("profileLearnedCard").textContent.includes("Nothing newly known in the last 30 days."));
      // Answer speed reads the desktop answer log.
      await waitFor(() => !profileCard("profileSpeedCard").textContent.includes("Reading your answer times"),
        "Answer speed did not read the answer log.");
      result.profileAnswerSpeed = !profileCard("profileSpeedCard").textContent.includes("could not be read");
      result.profileStatsStayInsideTheirCards = [...profileStats.querySelectorAll(".profile-stat-card")]
        .every((node) => node.scrollWidth <= node.clientWidth + 1);

      // The calendar (on Overview): a year of N5 days, each named with its
      // figures, and the selected day's figures under it.
      selectProfileTab("overview");
      await tick();
      const evidenceDate = localDateKey(new Date(Date.now() - 86400000));
      const dayCell = () => document.querySelector('#profileHeatmap [data-profile-date="' + evidenceDate + '"]');
      dayCell()?.click();
      result.profileEvidenceInspectable = Boolean(dayCell())
        && Number(dayCell().dataset.level) > 0
        && dayCell().getAttribute("aria-selected") === "true"
        && dayCell().tabIndex === 0
        && document.querySelectorAll('#profileHeatmap [tabindex="0"]').length === 1
        && document.querySelector("#profileDayDetail").textContent.includes("answers");
      result.profileCalendarYear = document.querySelectorAll("#profileHeatmap .profile-heat-cell").length >= 52 * 7 - 6
        && /\\d{4}: \\d+ minutes?, \\d+ answers?, \\d+% correct$/.test(dayCell().getAttribute("aria-label"));
      dayCell().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
      result.profileCalendarKeys = document.activeElement?.dataset.profileDate === profileInsights.shiftDateKey(evidenceDate, -7)
        && document.querySelectorAll('#profileHeatmap [tabindex="0"]').length === 1;
      result.retiredNotebookAwardDoesNotUnlock = !achievements.evaluateAchievements(gatherAchievementFacts())
        .some((item) => item.id === "grammar-first-point");
      // Settings: set up, change, and turn off the daily routine. Only routine
      // tasks change; the learner's own tasks and every completion stay. This
      // learner has no Anki, so the routine has no Anki task.
      decideAnkiInUse(false);
      await showView("dashboard");
      const ownTasks = () => JSON.stringify(accountability.tasks.filter((task) => !task.routinePreset));
      const ownTasksBefore = ownTasks();
      const completionCountBefore = Object.keys(accountability.completions).length;
      const routineToday = () => accountability.tasks.filter((task) => routinePresets.isCurrentRoutineTask(task, localDateKey()));
      document.querySelector("#openSettings").click();
      result.routineSettingsStartOff = document.querySelector("#routineSettingsState").textContent === "Off"
        && document.querySelector("#routineSettingsPreview").textContent.includes("Kana drills")
        && document.querySelector("#routineSettingsTotal").textContent === "5 min total"
        && document.querySelector("#routineSettingsOff").hidden
        && document.querySelector("#routineSettingsSave").textContent === "Set up routine";
      document.querySelector('input[name="routineSettingsTier"][value="steady"]').click();
      document.querySelector("#routineSettingsSave").click();
      await waitFor(() => accountability.routine?.tier === "steady", "Settings did not set up the routine.");
      result.settingsSetsUpRoutine = routineToday().map((task) => task.type).join("|") === "kana|vocab|grammar"
        && routineToday().every((task) => task.routinePreset === "steady" && task.repeat === "daily")
        && document.querySelector("#routineSettingsState").textContent === "On"
        && document.querySelector("#routineSettingsSummary").textContent.startsWith("Now: SJP-5 · Steady")
        && document.querySelector("#routineSettingsTotal").textContent === "10 min + 1 lesson total"
        && !document.querySelector("#routineSettingsOff").hidden
        && document.querySelector("#routineSettingsStatus").textContent.includes("3 routine tasks")
        && ownTasks() === ownTasksBefore;
      await showView("dashboard");
      renderDashboard();
      const firstTodoRows = [...document.querySelector(".task-group-column").querySelectorAll(".accountability-task")]
        .slice(0, 3).map((row) => row.dataset.taskId);
      result.routineTasksShowFirstOnToday = document.querySelector(".task-group-title")?.textContent === "To do"
        && routineToday().length === 3
        && routineToday().every((task) => firstTodoRows.includes(task.id));
      const steadyKana = routineToday().find((task) => task.type === "kana");
      setTaskComplete(steadyKana.id, localDateKey(), true, { method: "manual", evidence: "Checked off manually." });
      dismissHandoff();
      document.querySelector("#openSettings").click();
      document.querySelector('input[name="routineSettingsTier"][value="light"]').click();
      document.querySelector("#routineSettingsSave").click();
      await waitFor(() => document.querySelector("#routineConfirmDialog").open, "Changing the routine did not ask before removing a finished task.");
      result.routineChangeAsksBeforeRemovingFinishedTask = document.querySelector("#routineConfirmDescription").textContent.includes(steadyKana.title);
      document.querySelector("#routineConfirmCancel").click();
      await tick();
      result.routineChangeCanBeCancelled = !document.querySelector("#routineConfirmDialog").open
        && accountability.routine.tier === "steady"
        && routineToday().some((task) => task.id === steadyKana.id);
      document.querySelector('input[name="routineSettingsTier"][value="light"]').click();
      document.querySelector("#routineSettingsSave").click();
      await waitFor(() => document.querySelector("#routineConfirmDialog").open, "The routine confirmation did not reopen.");
      document.querySelector("#routineConfirmAccept").click();
      await waitFor(() => accountability.routine?.tier === "light", "The confirmed routine change did not apply.");
      result.routineChangeKeepsOwnTasksAndHistory = routineToday().map((task) => task.title).sort().join("|")
          === "Do Kana Drills for 5 Minutes|Study Today's N5 Vocab Cards"
        && accountability.completions[completionKey(steadyKana.id, localDateKey())] === true
        && Object.keys(accountability.completions).length === completionCountBefore + 1
        && ownTasks() === ownTasksBefore;
      const skippedRoutineTask = routineToday().find((task) => task.type === "vocab");
      skipTask(skippedRoutineTask, localDateKey());
      document.querySelector("#routineSettingsOff").click();
      await waitFor(() => accountability.routine === null, "The routine did not turn off.");
      renderDashboard();
      result.retiredRoutineTaskLeavesSetAside = !taskRow(skippedRoutineTask.title)
        && accountability.taskDispositions[completionKey(skippedRoutineTask.id, localDateKey())]?.status === "skipped";
      result.routineTurnsOffWithoutTouchingOwnTasks = routineToday().length === 0
        && document.querySelector("#routineSettingsState").textContent === "Off"
        && document.querySelector("#routineSettingsOff").hidden
        && accountability.completions[completionKey(steadyKana.id, localDateKey())] === true
        && ownTasks() === ownTasksBefore;
      await showView("dashboard");
      const restartTask = studyTimer.createTaskSession({ id: "restart-session", durationMinutes: 10 }, localDateKey());
      restartTask.startedAt = Date.now();
      restartTask.activeElapsedMs = 120000;
      restartTask.lastTickAt = Date.now();
      restartTask.lastActivityAt = Date.now();
      activeKanaTask = restartTask;
      saveActiveSessions(true);
      return result;
    })()
  `);

  for (const [name, passed] of Object.entries(result)) {
    assert.equal(passed, true, `E2E check failed: ${name}`);
  }

  await window.reload();
  await wait(80);
  const persisted = await window.webContents.executeJavaScript(`
    (() => ({
      brandedAfterReload: document.title === "Skoura",
      grammarLessonsPersisted: JSON.parse(localStorage.getItem(GRAMMAR_LESSONS_KEY)).lessons["ko-so-a-do"].bestCorrect === 10
        && JSON.parse(localStorage.getItem(GRAMMAR_LESSONS_KEY)).units["first-sentences"].passed === true
        && grammarPracticeData.sessions.length === 7
        && grammarPracticeData.sessions.every((session) => session.mode === "lesson")
        && grammarPracticeData.progress.sore.modes.lesson.shown >= 2,
      taskPersisted: Array.from(document.querySelectorAll(".accountability-copy strong"))
        .some((node) => node.textContent.includes("Vocabulary accountability")),
      completionPersisted: (() => {
        const row = Array.from(document.querySelectorAll(".accountability-task"))
          .find((item) => item.querySelector(".accountability-copy strong")?.textContent.includes("Vocabulary accountability"));
        return Boolean(row?.querySelector(".accountability-checkbox input")?.checked);
      })(),
      activeSessionRestoredWithoutRelaunchGap: activeKanaTask?.taskId === "restart-session"
        && activeKanaTask?.activeElapsedMs === 120000
        && activeKanaTask?.lastActivityAt === 0
    }))()
  `);
  for (const [name, passed] of Object.entries(persisted)) {
    assert.equal(passed, true, `Reload check failed: ${name}`);
  }

  // The daily progress snapshot: saving study data schedules today's row,
  // which holds every section's figures under N5 plus Today's tasks. New
  // sessions carry their JLPT level.
  const snapshot = await window.webContents.executeJavaScript(`
    (() => {
      saveJson(PROGRESS_KEY, progress);
      const scheduledBySave = studySnapshotTimer !== null;
      flushStudySnapshot();
      const record = JSON.parse(localStorage.getItem(STUDY_SNAPSHOT_KEY) || "null");
      const row = record?.days?.[localDateKey()];
      const n5 = row?.levels?.N5 || {};
      holdStudySnapshots(true);
      const heldTimer = (() => { scheduleStudySnapshot(); return studySnapshotTimer === null; })();
      holdStudySnapshots(false);
      return {
        snapshotScheduledBySave: scheduledBySave,
        snapshotRowForToday: Boolean(row) && record.version === 1,
        snapshotKana: n5.kana?.total === ALL_KANA.length && n5.kana.at > 0,
        snapshotKanji: n5.kanji?.total === 104 && n5.kanji.stages.length === 10
          && n5.kanji.stages.reduce((total, value) => total + value, 0) === 104,
        snapshotGrammar: n5.grammar?.total === window.N5GrammarData.POINTS.length
          && n5.grammar.new + n5.grammar.learning + n5.grammar.developing + n5.grammar.secure === n5.grammar.total,
        snapshotToday: Number.isFinite(row?.account?.today?.planned) && row.account.today.done <= row.account.today.planned,
        snapshotHeldDuringRestore: heldTimer,
        sessionsCarryLevel: grammarPracticeData.sessions.length > 0
          && grammarPracticeData.sessions.every((session) => session.level === "N5"),
        snapshotTodayMinutes: Number.isFinite(row?.account?.today?.plannedMinutes) && Number.isFinite(row?.account?.today?.minutes),
        rollupCountsGrammar: (() => {
          const weeks = JSON.parse(localStorage.getItem(STUDY_ROLLUP_KEY) || "null")?.weeks || {};
          const counted = Object.values(weeks).reduce((total, week) => total + (week.N5?.grammar?.sessions || 0), 0);
          const held = grammarPracticeData.sessions.filter((session) => StudyRollup.readSession(session)).length;
          return held > 0 && counted === held;
        })(),
        milestonesEarnedRecorded: (() => {
          const ledger = JSON.parse(localStorage.getItem(MILESTONES_EARNED_KEY) || "null");
          const ready = achievementGroupsReady();
          const earned = achievements.evaluateAchievements(gatherAchievementFacts())
            .filter((item) => item.unlocked && ready.includes(item.group));
          return ledger?.version === 2
            && Boolean(ledger.checkedRules?.["vowel-foundation"] || ledger.earned?.["vowel-foundation"])
            && Boolean(ledger.checkedRules?.["grammar-ten-secure"] || ledger.earned?.["grammar-ten-secure"])
            && earned.every((item) => ledger.earned[item.id]?.at > 0)
            && Object.values(ledger.earned).every((row) => typeof row.estimated === "boolean");
        })(),
        milestonesCarryLevel: achievements.evaluateAchievements({}).every((item) => item.level === null || item.level === "N5")
      };
    })()
  `);
  for (const [name, passed] of Object.entries(snapshot)) {
    assert.equal(passed, true, `Snapshot check failed: ${name}`);
  }

  // Full local storage: the real page shows the calm note once, keeps
  // working, clears it when the change saves, and Hide keeps it away.
  const saveFailure = await window.webContents.executeJavaScript(`
    (() => {
      const notice = document.querySelector("#saveFailureNotice");
      const onScreen = () => {
        if (notice.hidden || getComputedStyle(notice).display === "none") return false;
        const box = notice.getBoundingClientRect();
        return box.width > 0 && box.top >= 0 && box.bottom <= innerHeight && box.right <= innerWidth;
      };
      const realSetItem = Storage.prototype.setItem;
      const refuse = () => {
        Storage.prototype.setItem = function (key, value) {
          if (key === PROGRESS_KEY) throw new DOMException("Setting the value exceeded the quota.", "QuotaExceededError");
          return realSetItem.call(this, key, value);
        };
      };
      const result = {};
      // Each record's oldValue is the state before it; the next record's (or
      // the end state) is the state after. Count hidden-to-shown changes.
      const watcher = new MutationObserver(() => {});
      watcher.observe(notice, { attributes: true, attributeFilter: ["hidden"], attributeOldValue: true });
      const timesShown = () => {
        const states = watcher.takeRecords().map((record) => record.oldValue !== null);
        states.push(notice.hidden);
        return states.filter((hidden, index) => hidden && states[index + 1] === false).length;
      };
      try {
        result.hiddenAtStart = notice.hidden;
        refuse();
        const replies = [1, 2, 3].map(() => saveJson(PROGRESS_KEY, progress));
        result.failedSavesReturnFalse = replies.every((reply) => reply === false);
        result.noteOnScreen = onScreen();
        result.noteWords = notice.textContent.includes("Skoura couldn't save your last change.")
          && notice.textContent.includes("Export a backup from Settings, then restart Skoura.");
        result.otherSavesStillWork = saveJson(SETTINGS_KEY, loadJson(SETTINGS_KEY, {})) === true && !notice.hidden;
        Storage.prototype.setItem = realSetItem;
        result.nextSaveClears = saveJson(PROGRESS_KEY, progress) === true && notice.hidden;
        refuse();
        saveJson(PROGRESS_KEY, progress);
        const hide = document.querySelector("#saveFailureNoticeHide");
        result.hideIsAButton = hide instanceof HTMLButtonElement && hide.type === "button" && onScreen();
        hide.click();
        saveJson(PROGRESS_KEY, progress);
        result.hiddenForTheRun = notice.hidden;
        // Two failure stretches above: the note came up once for each.
        result.shownOncePerFailure = timesShown() === 2;
      } finally {
        Storage.prototype.setItem = realSetItem;
        watcher.disconnect();
      }
      return result;
    })()
  `);
  // Save the change that was refused, and undo Hide for the rest of the run.
  await window.webContents.executeJavaScript(`
    saveJson(PROGRESS_KEY, progress);
    saveFailureNoticeDismissed = false;
    updateSaveFailureNotice();
  `);
  for (const [name, passed] of Object.entries(saveFailure)) {
    assert.equal(passed, true, `Save-failure check failed: ${name}`);
  }

  // Restore an automatic backup, against a stand-in desktop bridge that
  // serves a copy of the data file as it is now. The list shows a damaged
  // copy with its message, and restoring the good one brings back every key
  // the data file holds while the Anki history and the terms stay as they are.
  const autoBackup = await window.webContents.executeJavaScript(`
    (async () => {
      const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const result = {};
      const copy = persistedDataSnapshot();
      const savedAt = new Date(2026, 11, 2, 21, 14).toISOString();
      const ankiCalls = [];
      const termsBefore = localStorage.getItem(TERMS_KEY);
      window.desktop = {
        persistStore: async () => ({ ok: true }),
        saveAnkiHistory: async (history) => { ankiCalls.push(history); return { ok: true }; },
        exportAnkiHistory: async () => ({ sessions: [{ id: "kept-anki" }] }),
        listAutoBackups: async () => ({ ok: true, backups: [
          { date: "2026-12-03", ok: true, savedAt, keys: Object.keys(copy).length },
          { date: "2026-12-02", ok: true, savedAt, keys: 1, afterToday: true },
          { date: "2026-12-01", ok: false, error: "This backup is damaged, so it can't be restored." }
        ] }),
        readAutoBackup: async (date) => (date === "2026-12-03"
          ? { ok: true, date, savedAt, data: copy }
          : { ok: false, error: "That backup is no longer there." })
      };
      try {
        // Change what is saved now, so the restore has something to undo.
        const changed = PERSIST_KEYS.filter((key) => copy[key] !== undefined && BACKUP_KEYS.includes(key));
        changed.forEach((key) => localStorage.setItem(key, JSON.stringify({ replacedByTest: key })));
        result.somethingToRestore = changed.length >= 10;

        await showView("settings");
        document.querySelector("#backupAutoRestore").click();
        await pause(50);
        const dialog = document.querySelector("#backupAutoDialog");
        const buttons = [...dialog.querySelectorAll("#backupAutoList button")];
        const damaged = dialog.querySelector("#backupAutoList .is-damaged");
        result.listOpens = dialog.open && buttons.length === 2 && document.querySelector("#backupAutoEmpty").hidden;
        result.daysNewestFirst = buttons[0].dataset.backupDate === "2026-12-03"
          && buttons[0].textContent.includes("2026") && buttons[0].textContent.includes("Your data as of");
        result.wrongClockFlagged = buttons[1].textContent.includes("Dated after today: your PC's clock may have been changed.")
          && !buttons[0].textContent.includes("Dated after today");
        result.damagedCopyExplained = Boolean(damaged) && !damaged.matches("button")
          && damaged.textContent.includes("This backup is damaged, so it can't be restored.");

        buttons[1].click();
        await pause(50);
        result.missingCopyExplained = dialog.open
          && document.querySelector("#backupAutoStatus").textContent === "That backup is no longer there."
          && document.querySelector("#backupAutoStatus").classList.contains("is-error");

        dialog.querySelector('#backupAutoList button[data-backup-date="2026-12-03"]').click();
        await pause(50);
        const confirm = document.querySelector("#restoreBackupDialog");
        const description = document.querySelector("#restoreBackupDescription").textContent;
        result.confirmFirst = !dialog.open && confirm.open
          && description.includes("automatic backup") && description.includes("Your Anki history stays as it is.");
        result.keepsWhatTheFileNeverHeld = JSON.stringify(pendingBackupRestoreOptions.keep) === JSON.stringify([ANKI_STATS_KEY, TERMS_KEY]);

        // The same restore Confirm runs, without its reload.
        const applied = await applyBackupRestore(pendingBackupRestore, pendingBackupRestoreOptions);
        result.restoreWorks = applied.ok === true;
        const mismatched = BACKUP_KEYS.filter((key) => copy[key] !== undefined)
          .filter((key) => JSON.stringify(JSON.parse(localStorage.getItem(key))) !== JSON.stringify(JSON.parse(copy[key])));
        result.everyKeyRoundTrips = mismatched.length === 0 || mismatched;
        result.ankiHistoryUntouched = ankiCalls.length === 0;
        result.termsUntouched = localStorage.getItem(TERMS_KEY) === termsBefore && termsBefore !== null;
      } finally {
        document.querySelector("#cancelRestoreBackup").click();
        document.querySelectorAll("dialog[open]").forEach((open) => open.close());
        holdStudySnapshots(false);
        delete window.desktop;
        await showView("dashboard");
      }
      return result;
    })()
  `);
  for (const [name, passed] of Object.entries(autoBackup)) {
    assert.equal(passed, true, `Automatic backup check failed: ${name} ${JSON.stringify(passed)}`);
  }

  // Check for updates, against a stand-in desktop bridge: each answer shows
  // its message, only a newer version shows Open the release page (which
  // opens GitHub's page through the allowlisted link), and the weekly switch
  // starts off and is only sent when the learner changes it.
  const updateCheck = await window.webContents.executeJavaScript(`
    (async () => {
      const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const result = {};
      const calls = { check: 0, weekly: [], opened: [] };
      let reply = { ok: true, current: "0.2.1", latest: "0.2.1", newer: false, url: "https://github.com/marclourens19/skoura/releases/tag/v0.2.1" };
      window.desktop = {
        getUpdateSettings: async () => ({ ok: true, weekly: false, last: null }),
        checkForUpdates: async () => { calls.check += 1; return reply; },
        setUpdateWeekly: async (enabled) => { calls.weekly.push(enabled); return { ok: true, weekly: enabled }; },
        openExternal: async (url) => { calls.opened.push(url); return { ok: true }; }
      };
      const status = document.querySelector("#updateCheckStatus");
      const open = document.querySelector("#updateOpenRelease");
      const button = document.querySelector("#updateCheckNow");
      const weekly = document.querySelector("#updateCheckWeekly");
      try {
        await showView("settings");
        await pause(30);
        result.nothingSentOnOpening = calls.check === 0 && calls.weekly.length === 0;
        result.weeklyStartsOff = !weekly.checked && !weekly.disabled
          && document.querySelector("#updateWeeklyStatus").textContent === "Off. Skoura only checks when you press Check for updates.";
        result.buttonNamed = button.textContent === "Check for updates" && !button.disabled && open.hidden;

        button.click();
        await pause(30);
        result.latest = status.textContent === "You have the latest version (0.2.1)" && open.hidden && calls.check === 1;

        reply = { ok: true, current: "0.2.1", latest: "0.2.2", newer: true, url: "https://github.com/marclourens19/skoura/releases/tag/v0.2.2" };
        button.click();
        await pause(30);
        result.newer = status.textContent === "0.2.2 is available" && !open.hidden && open.textContent === "Open the release page";
        open.click();
        await pause(30);
        result.opensReleasePage = calls.opened.length === 1 && calls.opened[0] === "https://github.com/marclourens19/skoura/releases/tag/v0.2.2";

        reply = { ok: false, error: "Couldn't check. Try again later." };
        button.click();
        await pause(30);
        result.offline = status.textContent === "Couldn't check. Try again later." && status.classList.contains("is-error") && open.hidden;
        window.desktop.checkForUpdates = async () => { throw new Error("bridge failed"); };
        button.click();
        await pause(30);
        result.bridgeFailure = status.textContent === "Couldn't check. Try again later." && !button.disabled;

        weekly.click();
        await pause(30);
        result.weeklyOn = weekly.checked && JSON.stringify(calls.weekly) === "[true]"
          && document.querySelector("#updateWeeklyStatus").textContent.startsWith("On. Skoura asks GitHub once a week");
        weekly.click();
        await pause(30);
        result.weeklyOff = !weekly.checked && JSON.stringify(calls.weekly) === "[true,false]";

        // What a weekly check already found shows when Settings opens.
        window.desktop.getUpdateSettings = async () => ({ ok: true, weekly: true, last: { ok: true, current: "0.2.1", latest: "0.2.3", newer: true, url: "https://github.com/marclourens19/skoura/releases/tag/v0.2.3" } });
        await showView("dashboard");
        await showView("settings");
        await pause(30);
        result.weeklyFindingShown = weekly.checked && status.textContent === "0.2.3 is available" && !open.hidden;

        // Without the desktop app there is nothing to press.
        delete window.desktop;
        await showView("dashboard");
        await showView("settings");
        await pause(30);
        result.noBridge = button.disabled && weekly.disabled;
      } finally {
        delete window.desktop;
        await showView("dashboard");
      }
      return result;
    })()
  `);
  for (const [name, passed] of Object.entries(updateCheck)) {
    assert.equal(passed, true, `Update check failed: ${name} ${JSON.stringify(passed)}`);
  }

  // Copy details for a bug report, against a stand-in desktop bridge: the
  // page sends only its theme choice and level, the dialog shows the text,
  // and Copy copies exactly what is shown.
  const bugReport = await window.webContents.executeJavaScript(`
    (async () => {
      const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const result = {};
      const asked = [];
      const copied = [];
      const details = "Skoura details for a bug report\\nSkoura: 0.2.2 (installed)\\nWindows: Windows 11 24H2, build 26100.4061 (x64)\\nScreen: 1920 × 1080 at 150%\\nTheme: Light\\nLevel: N5\\nAnki: not connected";
      let copyWorks = true;
      window.desktop = {
        getBugReportDetails: async (choices) => { asked.push(choices); return { ok: true, text: details }; },
        copyText: async (text) => { copied.push(text); return { ok: copyWorks }; }
      };
      const dialog = document.querySelector("#bugReportDialog");
      const open = document.querySelector("#bugReportOpen");
      const status = document.querySelector("#bugReportStatus");
      try {
        await showView("settings");
        await pause(30);
        result.buttonNextToCopyVersion = open.textContent === "Copy details for a bug report"
          && open.previousElementSibling?.id === "copyVersion";
        open.click();
        await pause(50);
        result.asksWithThemeAndLevelOnly = asked.length === 1
          && JSON.stringify(Object.keys(asked[0]).sort()) === JSON.stringify(["level", "theme"])
          && asked[0].level === selectedJlptLevel && asked[0].theme === selectedTheme;
        result.previewFirst = dialog.open && copied.length === 0
          && document.querySelector("#bugReportPreview").textContent === details
          && document.activeElement?.id === "bugReportCopy";
        result.saysWhatItIs = document.querySelector("#bugReportIntro").textContent.includes("exactly what will be copied")
          && document.querySelector("#bugReportIntro").textContent.includes("no study data, names, notes or deck names");

        document.querySelector("#bugReportCopy").click();
        await pause(30);
        result.copiesWhatIsShown = copied.length === 1 && copied[0] === details;
        result.saysCopied = !status.hidden && status.textContent === "Copied. Paste it into your report." && !status.classList.contains("is-error");

        copyWorks = false;
        document.querySelector("#bugReportCopy").click();
        await pause(30);
        result.saysWhenCopyFails = status.textContent === "The details couldn't be copied." && status.classList.contains("is-error");

        document.querySelector("#bugReportCancel").click();
        result.closes = !dialog.open;

        // Reopening starts clean.
        open.click();
        await pause(50);
        result.reopensClean = dialog.open && status.hidden;
        document.querySelector("#bugReportCancel").click();

        // A failure to gather the details says so, without a dialog.
        window.desktop.getBugReportDetails = async () => ({ ok: false, error: "The details couldn't be gathered." });
        open.click();
        await pause(50);
        result.gatherFailure = !dialog.open && document.querySelector("#diagnosticsStatus").textContent === "The details couldn't be gathered.";
      } finally {
        document.querySelectorAll("dialog[open]").forEach((openDialog) => openDialog.close());
        delete window.desktop;
        await showView("dashboard");
      }
      return result;
    })()
  `);
  for (const [name, passed] of Object.entries(bugReport)) {
    assert.equal(passed, true, `Bug report details failed: ${name} ${JSON.stringify(passed)}`);
  }

  // Website, Email support and Say hello, against a stand-in bridge: each
  // asks for its own fixed target, and a mail app that doesn't open shows the
  // address instead.
  const contact = await window.webContents.executeJavaScript(`
    (async () => {
      const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const result = {};
      const opened = [];
      const emailed = [];
      let mailWorks = true;
      window.desktop = {
        openExternal: async (url) => { opened.push(url); return { ok: true }; },
        openContactEmail: async (which) => { emailed.push(which); return mailWorks ? { ok: true } : { ok: false, error: "No email app opened. The address is support@skoura.app" }; }
      };
      try {
        await showView("settings");
        document.querySelector("#openDocs").click();
        await pause(30);
        result.docsOpensSkouraAppDocs = JSON.stringify(opened) === JSON.stringify(["https://skoura.app/docs"]);
        opened.length = 0;
        document.querySelector("#openWebsite").click();
        await pause(30);
        result.websiteOpensSkouraApp = JSON.stringify(opened) === JSON.stringify(["https://skoura.app/"]);
        document.querySelector("#contactSupport").click();
        document.querySelector("#contactHello").click();
        await pause(30);
        result.emailsAskForTheirOwnAddress = JSON.stringify(emailed) === JSON.stringify(["support", "hello"]);
        result.noStatusWhenItWorks = document.querySelector("#diagnosticsStatus").textContent === "";
        mailWorks = false;
        document.querySelector("#contactSupport").click();
        await pause(30);
        result.addressShownWhenNoMailApp = document.querySelector("#diagnosticsStatus").textContent === "No email app opened. The address is support@skoura.app";
        result.rowsShowAddresses = document.querySelector("#contactSupport").textContent.includes("support@skoura.app")
          && document.querySelector("#contactHello").textContent.includes("hello@skoura.app");
      } finally {
        delete window.desktop;
        await showView("dashboard");
      }
      return result;
    })()
  `);
  for (const [name, passed] of Object.entries(contact)) {
    assert.equal(passed, true, `Contact rows failed: ${name} ${JSON.stringify(passed)}`);
  }

  // The answer log: a real Kana answer reaches the desktop bridge in a batch,
  // with its level, mode and what was typed. This page has no preload, so a
  // stand-in bridge records what would be sent, and is removed afterwards.
  const answerLog = await window.webContents.executeJavaScript(`
    (async () => {
      const hadDesktop = "desktop" in window;
      const sent = [];
      window.desktop = { ...(window.desktop || {}), logAnswers: async (rows) => { sent.push(...rows); return { ok: true }; } };
      const previousKana = currentKana;
      const savedProgress = JSON.stringify(progress);
      currentKana = ALL_KANA[0];
      recordAnswer(false, 1400, "o");
      logStudyAnswer({ section: "kanji", item: "n5-kanji-65e5", ok: true, mode: "review", stageFrom: 2, stageTo: 3 });
      const queuedBeforeFlush = answerLogQueue.length;
      await flushAnswerLog();
      currentKana = previousKana;
      progress = JSON.parse(savedProgress);
      saveJson(PROGRESS_KEY, progress);
      if (hadDesktop) delete window.desktop.logAnswers; else delete window.desktop;
      const kana = sent.find((row) => row.section === "kana");
      const kanji = sent.find((row) => row.section === "kanji");
      return {
        answersWaitForABatch: queuedBeforeFlush === 2 && answerLogQueue.length === 0,
        kanaAnswerLogged: kana?.item === kanaKey(ALL_KANA[0]) && kana.ok === false && kana.ms === 1400
          && kana.level === "N5" && kana.mode === selectedDirection && kana.given === "o" && kana.at > 0,
        kanjiReviewLogged: kanji?.stageFrom === 2 && kanji.stageTo === 3 && kanji.given === "",
        noBridgeNoQueue: (() => { logStudyAnswer({ section: "kana", item: "x", ok: true }); return answerLogQueue.length === 0; })()
      };
    })()
  `);
  for (const [name, passed] of Object.entries(answerLog)) {
    assert.equal(passed, true, `Answer log check failed: ${name}`);
  }

  // A profile saved before the shared word record opens with all its word
  // progress: Vocab stats and Kanji word items move into the shared record,
  // a copy of the old progress is kept, and a second start changes nothing.
  await window.webContents.executeJavaScript(`(() => {
    const kanji = JSON.parse(localStorage.getItem(KANJI_PRACTICE_KEY)) || {};
    kanji.srs = kanji.srs || { items: {} };
    kanji.srs.items["word:nihon"] = { stage: 6, dueAt: Date.now() + 3 * 86400000, learnedAt: 1, reviewedAt: 2, knownAt: 2, correct: 5, incorrect: 1, migrated: false };
    kanji.srs.items["word:n5-hon"] = { stage: 2, dueAt: Date.now() + 3600000, learnedAt: 1, reviewedAt: 2, knownAt: 0, correct: 1, incorrect: 0, migrated: false };
    localStorage.setItem(KANJI_PRACTICE_KEY, JSON.stringify(kanji));
    const vocab = JSON.parse(localStorage.getItem(VOCAB_PRACTICE_KEY)) || {};
    vocab.foundation = vocab.foundation || {};
    vocab.foundation.words = {
      ...(vocab.foundation.words || {}),
      "n5-hon": { shown: 7, correct: 6, incorrect: 1, totalResponseMs: 5000, introducedAt: 1, metAt: 2, lastSeenAt: 3 },
      "n5-future-word": { shown: 1, correct: 1, incorrect: 0, totalResponseMs: 900, introducedAt: 1, metAt: 1, lastSeenAt: 1 }
    };
    localStorage.setItem(VOCAB_PRACTICE_KEY, JSON.stringify(vocab));
    localStorage.removeItem(WORD_PROGRESS_KEY);
    localStorage.removeItem(WORD_PROGRESS_BACKUP_KEY);
  })()`);
  await window.reload();
  await wait(80);
  const wordRecord = await window.webContents.executeJavaScript(`
    (async () => {
      const shared = JSON.parse(localStorage.getItem(WORD_PROGRESS_KEY));
      const backup = JSON.parse(localStorage.getItem(WORD_PROGRESS_BACKUP_KEY));
      const result = {
        movedIn: shared.words["n5-hon"].know.correct === 6
          && shared.words["n5-hon"].read.stage === 2
          && shared.words.nihon.read.stage === 6
          && shared.words["n5-future-word"].know.correct === 1,
        copyKept: backup.vocabWords["n5-hon"].correct === 6 && backup.kanjiWords.nihon.stage === 6,
        oldPlacesEmptied: Object.keys(JSON.parse(localStorage.getItem(VOCAB_PRACTICE_KEY)).foundation.words).length === 0
          && !Object.keys(JSON.parse(localStorage.getItem(KANJI_PRACTICE_KEY)).srs.items).some((id) => id.startsWith("word:")),
        viewAnswers: WordProgressView.knowsWord("n5-hon") && WordProgressView.readsKanji("nihon") && !WordProgressView.readsKanji("n5-hon")
      };
      await ensureKanjiFeature();
      result.kanjiReadsIt = kanjiData.srs.items["word:nihon"].stage === 6 && kanjiData.srs.items["word:n5-hon"].stage === 2;
      await ensureVocabFeature();
      result.vocabReadsIt = vocabData.foundation.words["n5-hon"].correct === 6 && vocabData.foundation.words["n5-hon"].metAt === 2;
      // Saving either section keeps the other's part and the unknown id.
      saveKanjiData();
      saveVocabData();
      const saved = JSON.parse(localStorage.getItem(WORD_PROGRESS_KEY));
      result.savesKeepEverything = saved.words["n5-hon"].know.correct === 6 && saved.words["n5-hon"].read.stage === 2
        && saved.words.nihon.read.stage === 6 && saved.words["n5-future-word"].know.correct === 1;
      // The old drill's progress carries over: n5-hon, known from the drill,
      // counts as a word you know in its lesson.
      await showView("vocab");
      const honPlacement = VocabCourse.placementOf("n5-hon");
      const honLesson = VocabHome.unitRows(VocabCourse, WordProgressView.status)
        .find((row) => row.unit.id === honPlacement.unitId).lessons.find((row) => row.lesson.id === honPlacement.lessonId);
      result.drillProgressCarriesOver = !document.querySelector("#vocabDecksPage").hidden
        && honLesson.met >= 1 && honLesson.known >= 1;
      window.__wordRecordSnapshot = JSON.stringify([WORD_PROGRESS_KEY, WORD_PROGRESS_BACKUP_KEY, VOCAB_PRACTICE_KEY, KANJI_PRACTICE_KEY].map((key) => localStorage.getItem(key)));
      localStorage.setItem("e2e-word-record-snapshot", window.__wordRecordSnapshot);
      return result;
    })()
  `);
  for (const [name, passed] of Object.entries(wordRecord)) {
    assert.equal(passed, true, `Shared word record check failed: ${name}`);
  }
  await window.reload();
  await wait(80);
  const wordRecordAgain = await window.webContents.executeJavaScript(`(() => {
    const now = JSON.stringify([WORD_PROGRESS_KEY, WORD_PROGRESS_BACKUP_KEY, VOCAB_PRACTICE_KEY, KANJI_PRACTICE_KEY].map((key) => localStorage.getItem(key)));
    const before = localStorage.getItem("e2e-word-record-snapshot");
    localStorage.removeItem("e2e-word-record-snapshot");
    return now === before;
  })()`);
  assert.equal(wordRecordAgain, true, "A second start must leave the shared word record and the old records as they were");

  // Exam Practice once every unit test is passed: a paper is a timed exam
  // with no feedback until it is handed in, answers can be changed and
  // questions flagged, a fixed paper can be passed, the random paper never
  // passes, End exam saves nothing, and time running out hands the paper in.
  await window.webContents.executeJavaScript(`(() => {
    const data = window.GrammarLessonsData;
    const lessons = Object.fromEntries(data.LESSONS.map((lesson) => [lesson.id, { completed: true, attempts: 1, bestCorrect: 10, bestTotal: 10 }]));
    const units = Object.fromEntries(data.UNITS.map((unit) => [unit.id, { passed: true, attempts: 1, bestCorrect: 50, bestTotal: 50 }]));
    localStorage.setItem(GRAMMAR_LESSONS_KEY, JSON.stringify({ version: 1, lessons, units }));
    localStorage.removeItem(GRAMMAR_EXAMS_KEY);
  })()`);
  await window.reload();
  await wait(80);
  const examChecks = await window.webContents.executeJavaScript(`
    (async () => {
      const result = {};
      const tick = () => new Promise((resolve) => setTimeout(resolve, 30));
      const waitFor = async (check, message) => {
        for (let attempt = 0; attempt < 200; attempt += 1) {
          if (check()) return;
          await tick();
        }
        throw new Error(message);
      };
      await showView("grammar");
      document.querySelector("#grammarLessonsTab").click();
      // Exam Practice is the card after the units; it opens its own page.
      await waitFor(() => document.querySelector(".grammar-exams-card [data-exams-open]"), "Exam Practice did not open after every unit test");
      result.examCardAfterUnits = document.querySelector(".grammar-unit-grid > li:last-child .grammar-exams-card").textContent.includes("0 of 17 papers passed");
      document.querySelector("[data-exams-open]").click();
      await waitFor(() => document.activeElement?.id === "grammarExamsTitle", "The Exam Practice page did not open");
      const cards = [...document.querySelectorAll(".grammar-exam-card")];
      result.examPageListsPapers = cards.map((card) => card.dataset.examId).join("|") === "exam-1|exam-2|exam-3|exam-4|exam-5|exam-6|exam-7|exam-8|exam-9|paper-1|paper-2|paper-3|paper-4|paper-5|paper-6|paper-7|paper-8|random"
        // A unit paper's title names its units: Exam 1: Units 1 and 2.
        && cards[0].querySelector(".grammar-exam-card-title").textContent === "Exam 1: Units 1 and 2"
        && cards[9].querySelector(".grammar-exam-card-title").textContent === "Mock exam 1"
        && cards[9].textContent.includes("17 questions · 17 min · pass with 12")
        && cards[17].textContent.includes("a new mix every time, for practice")
        && cards.every((card) => card.textContent.includes("Not taken yet"))
        && document.querySelector(".grammar-exams-page .grammar-unit-meter").textContent === "0 of 17 papers passed"
        && !document.querySelector("#grammarUnitBack").hidden
        // Unit papers come first under By unit; the mock papers and the
        // random paper follow under Mock exams.
        && document.querySelector("#grammarExamGroup-unit")?.textContent === "By unit"
        && document.querySelector("#grammarExamGroup-mock")?.textContent === "Mock exams";
      const stage = () => document.querySelector("#grammarExamStage");
      const examState = () => document.querySelector("#grammarExam").dataset.focusState;
      const items = GrammarExamEngine.paperItems(GrammarExamData.PAPERS[0]);
      const goTo = async (number) => {
        stage().querySelector('[data-exam-question="' + number + '"]').click();
        await tick();
      };
      const pick = async (index) => {
        stage().querySelector('.grammar-exam-choices [data-answer-index="' + index + '"]').click();
        await tick();
      };

      document.querySelector('[data-exam-start="paper-1"]').click();
      await waitFor(() => document.activeElement?.id === "grammarExamBegin", "The exam cover did not take focus");
      result.examCoverWaits = examState() === "practice"
        && document.querySelector(".desktop-shell").classList.contains("is-focus-practice")
        && document.querySelector("#grammarExamTimer").textContent === "17:00"
        && document.querySelector(".grammar-exam-cover").textContent.includes("Pass with 12 of 17.")
        // Papers are always in full Japanese with kanji: no kana-only option.
        && !document.querySelector("#grammarExamKana");
      document.querySelector("#grammarExamBegin").click();
      await waitFor(() => document.activeElement?.id === "grammarExamQuestion", "The first question did not take focus");
      result.examQuestionHasNoFeedback = stage().querySelector(".grammar-exam-section-title").textContent === "もんだい１"
        && stage().querySelectorAll(".grammar-exam-choices .grammar-lesson-choice").length === 4
        && stage().querySelectorAll(".grammar-exam-blank").length === 1
        && stage().querySelectorAll(".grammar-exam-nav-button").length === 17
        && document.querySelector("#grammarExamPrevious").disabled
        && !stage().querySelector(".is-correct, .is-wrong");
      // A number key answers; a second choice replaces the first.
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true }));
      await tick();
      await pick(items[0].answer);
      document.querySelector("#grammarExamFlag").click();
      await tick();
      result.examAnswerAndFlag = stage().querySelectorAll('.grammar-exam-choices [aria-pressed="true"]').length === 1
        && stage().querySelector('.grammar-exam-choices [aria-pressed="true"]').dataset.answerIndex === String(items[0].answer)
        && stage().querySelector('[data-exam-question="1"]').classList.contains("is-answered")
        && stage().querySelector('[data-exam-question="1"]').classList.contains("is-flagged")
        && document.querySelector("#grammarExamCount").textContent.endsWith("1 / 17 answered");
      // The star questions and the passage.
      await goTo(10);
      result.examStarQuestion = stage().querySelector(".grammar-exam-section-title").textContent === "もんだい２"
        && stage().querySelectorAll(".grammar-exam-blank.is-slot").length === 3
        && stage().querySelectorAll(".grammar-exam-blank.is-star").length === 1;
      await goTo(15);
      result.examPassageQuestion = stage().querySelector(".grammar-exam-section-title").textContent === "もんだい３"
        && [...stage().querySelectorAll(".grammar-exam-passage .grammar-exam-blank")].map((gap) => gap.textContent).join(",") === "14,15,16,17"
        && stage().querySelector(".grammar-exam-passage .grammar-exam-blank.is-current").textContent === "15";
      // Handing in with questions left asks first.
      document.querySelector("#grammarExamHandIn").click();
      await waitFor(() => document.activeElement?.id === "grammarExamKeepGoing", "Hand in did not ask first");
      result.examHandInAsks = document.querySelector(".grammar-exam-confirm").textContent.includes("16 questions not answered and 1 question flagged");
      document.querySelector("#grammarExamKeepGoing").click();
      await tick();
      // Every answer right but one: 16 of 17 passes.
      for (const item of items.slice(1)) {
        await goTo(item.number);
        await pick(item.number === 17 ? (item.answer + 1) % 4 : item.answer);
      }
      await goTo(1);
      document.querySelector("#grammarExamFlag").click();
      await tick();
      await goTo(17);
      document.querySelector("#grammarExamNext").click();
      await waitFor(() => document.activeElement?.id === "grammarExamResultsHeading", "Handing in did not show the results");
      const saved = () => JSON.parse(localStorage.getItem(GRAMMAR_EXAMS_KEY) || "{}");
      result.examPassedPaper = document.querySelector("#grammarExamResultsHeading").textContent === "Exam passed"
        && document.querySelector("#grammarExamResultScore").textContent === "16 / 17"
        && [...document.querySelectorAll(".grammar-exam-kind-score")].map((node) => node.textContent).join("|") === "9 / 9|4 / 4|3 / 4"
        && document.querySelectorAll(".grammar-exam-review-item").length === 1
        && document.querySelector(".grammar-exam-review-item").textContent.includes("Question 17")
        && saved().papers["paper-1"].passed === true
        && saved().papers["paper-1"].bestCorrect === 16
        && grammarPracticeData.progress[items[16].question.pointIds[0]].modes.lesson.incorrect >= 1;
      document.querySelector("#grammarExamDone").click();
      await waitFor(() => document.activeElement?.dataset.examStart === "paper-1", "Back to Exam Practice did not return to the paper");
      result.examCardShowsPassed = document.querySelector('[data-exam-id="paper-1"]').classList.contains("is-passed")
        && document.querySelector('[data-exam-id="paper-1"]').textContent.includes("Passed")
        && document.querySelector('[data-exam-id="paper-1"]').textContent.includes("Best 16 / 17")
        && !document.querySelector(".desktop-shell").classList.contains("is-focus-practice")
        && document.querySelector(".grammar-exams-page .grammar-unit-meter").textContent === "1 of 17 papers passed";

      // End exam leaves without saving anything.
      document.querySelector('[data-exam-start="paper-2"]').click();
      await waitFor(() => document.activeElement?.id === "grammarExamBegin", "Paper 2 did not open");
      document.querySelector("#grammarExamBegin").click();
      await tick();
      // With an answer on the paper, End exam asks first; Escape keeps going
      // and Tab stays inside the dialog.
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true }));
      await tick();
      document.querySelector("#grammarExamEnd").click();
      await waitFor(() => document.activeElement?.id === "grammarExamKeepGoing", "End exam did not ask first");
      const endBox = document.querySelector(".grammar-exam-confirm");
      const endAsks = Boolean(endBox) && endBox.textContent.includes("Your 1 answer won't be saved.");
      endBox?.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
      const tabStays = document.activeElement?.id === "grammarExamConfirmEnd";
      endBox?.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
      const tabWraps = document.activeElement?.id === "grammarExamKeepGoing";
      endBox?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await tick();
      result.examEndConfirms = endAsks && tabStays && tabWraps && !document.querySelector(".grammar-exam-confirm") && examState() !== "setup";
      document.querySelector("#grammarExamEnd").click();
      await tick();
      document.querySelector("#grammarExamConfirmEnd").click();
      await waitFor(() => document.activeElement?.dataset.examStart === "paper-2", "End exam did not return to the paper");
      result.examEndSavesNothing = !saved().papers["paper-2"] && examState() === "setup";

      // The random paper, all right, still does not pass; time running out
      // hands a paper in as it is.
      document.querySelector('[data-exam-start="random"]').click();
      await waitFor(() => document.activeElement?.id === "grammarExamBegin", "The random paper did not open");
      document.querySelector("#grammarExamBegin").click();
      await tick();
      const randomIds = [...stage().querySelectorAll(".grammar-exam-nav-button")].length;
      const realNow = Date.now;
      Date.now = () => realNow() + 18 * 60 * 1000;
      await waitFor(() => examState() === "summary", "Time running out did not hand the paper in");
      Date.now = realNow;
      result.examTimeUpHandsIn = randomIds === 17
        && document.querySelector(".grammar-quiz-summary-message").textContent.startsWith("Time ran out")
        && document.querySelector("#grammarExamResultsHeading").textContent === "Random paper done"
        && saved().papers.random.attempts === 1
        && saved().papers.random.passed === false
        && document.querySelector("#grammarExamAgain").textContent === "New random paper";
      document.querySelector("#grammarExamDone").click();
      await waitFor(() => document.activeElement?.dataset.examStart === "random", "Back to Exam Practice did not return to the random paper");
      // All units goes back to the home page, onto the Exam Practice card,
      // with the missed points waiting at the top.
      document.querySelector("#grammarUnitBack").click();
      await waitFor(() => document.activeElement?.dataset.examsOpen === "true", "All units did not return to the Exam Practice card");
      result.examBackToHome = document.querySelector(".grammar-home").firstElementChild.classList.contains("grammar-review-card")
        && document.querySelector(".grammar-exams-card").textContent.includes("1 of 17 papers passed");
      return result;
    })()
  `);
  for (const [name, passed] of Object.entries(examChecks)) {
    assert.equal(passed, true, `Exam check failed: ${name}`);
  }

  // The sidebar folds into an icon rail from its toggle and from Ctrl+B, keeps
  // that choice through a reload, steps aside for focus practice, and comes back
  // folded afterwards. Real key events need the hidden window focused.
  window.webContents.focus();
  const pressCtrlB = () => {
    window.webContents.sendInputEvent({ type: "keyDown", keyCode: "B", modifiers: ["control"] });
    window.webContents.sendInputEvent({ type: "keyUp", keyCode: "B", modifiers: ["control"] });
  };
  const sidebarState = () => window.webContents.executeJavaScript(`(() => {
    const shell = document.querySelector(".desktop-shell");
    const sidebar = document.querySelector(".app-sidebar");
    const toggle = document.querySelector("#sidebarToggle");
    const kanaLabel = document.querySelector("#kanaNav > span:not(.sidebar-icon)");
    return {
      collapsed: document.documentElement.dataset.sidebar === "collapsed",
      saved: JSON.parse(localStorage.getItem("kana-game-settings-v2"))?.sidebarCollapsed,
      label: toggle.getAttribute("aria-label"),
      expanded: toggle.getAttribute("aria-expanded"),
      tooltip: toggle.dataset.tooltip,
      shortcut: toggle.getAttribute("aria-keyshortcuts"),
      // The fold animates unless the system asks for reduced motion (CI does).
      animatesAsAsked: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? getComputedStyle(shell).transitionProperty === "none"
        : getComputedStyle(shell).transitionProperty.includes("grid-template-columns"),
      // Sizes are read with the width transition paused, so they are final.
      sidebarWidth: (() => {
        shell.style.transition = "none";
        const width = sidebar.getBoundingClientRect().width;
        shell.style.transition = "";
        return width;
      })(),
      sidebarDisplay: getComputedStyle(sidebar).display,
      focusMode: shell.classList.contains("is-focus-practice"),
      kanaLabelHidden: getComputedStyle(kanaLabel).clipPath !== "none",
      kanaName: document.querySelector("#kanaNav").textContent.trim(),
      kanaTooltip: document.querySelector("#kanaNav").dataset.tooltip,
      levelTooltip: document.querySelector("#levelTrigger").dataset.tooltip,
      // Every destination and the level mark sit fully inside the sidebar.
      // (scrollWidth would count the hidden tooltips, which sit outside.)
      itemsFit: (() => {
        shell.style.transition = "none";
        const edge = sidebar.getBoundingClientRect();
        const fits = [...sidebar.querySelectorAll(".sidebar-item:not([hidden]), #levelTrigger, #sidebarToggle")].every((item) => {
          const box = item.getBoundingClientRect();
          const icon = item.querySelector(".sidebar-icon, .level-mark, svg").getBoundingClientRect();
          return box.left >= edge.left && box.right <= edge.right
            && icon.left >= box.left && icon.right <= box.right && icon.width > 0;
        });
        shell.style.transition = "";
        return fits;
      })(),
      focused: document.activeElement?.id
    };
  })()`);
  const sidebarChecks = {};
  await window.webContents.executeJavaScript(`showView("dashboard"); document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close())`);
  const sidebarStart = await sidebarState();
  sidebarChecks.sidebarStartsExpanded = !sidebarStart.collapsed
    && sidebarStart.label === "Hide sidebar"
    && sidebarStart.expanded === "true"
    && sidebarStart.tooltip === "Hide sidebar (Ctrl+B)"
    && sidebarStart.shortcut === "Control+B"
    && sidebarStart.animatesAsAsked
    && sidebarStart.sidebarWidth === 210
    && !sidebarStart.kanaLabelHidden;
  await window.webContents.executeJavaScript(`document.querySelector("#sidebarToggle").focus(); document.querySelector("#sidebarToggle").click()`);
  const sidebarFolded = await sidebarState();
  sidebarChecks.sidebarToggleFoldsToRail = sidebarFolded.collapsed
    && sidebarFolded.saved === true
    && sidebarFolded.label === "Show sidebar"
    && sidebarFolded.expanded === "false"
    && sidebarFolded.tooltip === "Show sidebar (Ctrl+B)"
    && sidebarFolded.sidebarWidth === 72
    && sidebarFolded.kanaLabelHidden
    && sidebarFolded.kanaName === "Kana"
    && sidebarFolded.kanaTooltip === "Kana"
    && sidebarFolded.levelTooltip === "Japanese level: SJP-5 Japanese"
    && sidebarFolded.itemsFit
    && sidebarFolded.focused === "sidebarToggle";
  await window.webContents.executeJavaScript(`document.querySelector("#kanaNav").click()`);
  await wait(40);
  sidebarChecks.sidebarRailStillNavigates = await window.webContents.executeJavaScript(`!document.querySelector("#kanaView").hidden
    && document.querySelector("#kanaNav").getAttribute("aria-current") === "page"`);

  await window.reload();
  await wait(120);
  window.webContents.focus();
  const sidebarReloaded = await sidebarState();
  sidebarChecks.sidebarChoiceSurvivesReload = sidebarReloaded.collapsed
    && sidebarReloaded.label === "Show sidebar"
    && sidebarReloaded.expanded === "false"
    && sidebarReloaded.sidebarWidth === 72;

  // Focus practice hides the rail completely and Ctrl+B cannot bring it back
  // mid-round; ending the round returns the folded rail.
  await window.webContents.executeJavaScript(`showView("kana").then(() => document.querySelector("#kanaStart").click())`);
  await wait(60);
  const sidebarInRound = await sidebarState();
  pressCtrlB();
  await wait(40);
  const sidebarAfterRoundShortcut = await sidebarState();
  sidebarChecks.sidebarFocusModeHidesRail = sidebarInRound.focusMode
    && sidebarInRound.sidebarDisplay === "none"
    && sidebarAfterRoundShortcut.collapsed
    && sidebarAfterRoundShortcut.sidebarDisplay === "none";
  await window.webContents.executeJavaScript(`document.querySelector("#kanaEndSession").click()`);
  await wait(40);
  await window.webContents.executeJavaScript(`document.querySelector("#kanaSummaryDone").click()`);
  await wait(40);
  const sidebarAfterRound = await sidebarState();
  sidebarChecks.sidebarFocusModeRestoresFoldedRail = !sidebarAfterRound.focusMode
    && sidebarAfterRound.sidebarDisplay === "flex"
    && sidebarAfterRound.collapsed
    && sidebarAfterRound.sidebarWidth === 72;

  // Ctrl+B unfolds and folds from the keyboard, and does nothing behind a dialog.
  await window.webContents.executeJavaScript(`showView("dashboard"); document.querySelector("#addTask").focus()`);
  pressCtrlB();
  await wait(40);
  const sidebarShortcutOpened = await sidebarState();
  await window.webContents.executeJavaScript(`document.querySelector("#addTask").click()`);
  await wait(40);
  pressCtrlB();
  await wait(40);
  const sidebarBehindDialog = await sidebarState();
  await window.webContents.executeJavaScript(`document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close())`);
  pressCtrlB();
  await wait(40);
  const sidebarShortcutClosed = await sidebarState();
  pressCtrlB();
  await wait(40);
  const sidebarEnd = await sidebarState();
  sidebarChecks.sidebarCtrlBToggles = !sidebarShortcutOpened.collapsed
    && sidebarShortcutOpened.saved === false
    && sidebarShortcutOpened.sidebarWidth === 210
    && !sidebarBehindDialog.collapsed
    && sidebarShortcutClosed.collapsed
    && sidebarShortcutClosed.saved === true
    && !sidebarEnd.collapsed
    && sidebarEnd.saved === false;
  for (const [name, passed] of Object.entries(sidebarChecks)) {
    assert.equal(passed, true, `Sidebar check failed: ${name} ${JSON.stringify({ sidebarStart, sidebarFolded, sidebarReloaded, sidebarAfterRound, sidebarShortcutOpened, sidebarBehindDialog, sidebarShortcutClosed })}`);
  }

  // Today: the week strip, Up next, the task menu, quick add, the finished
  // day, and the task dialog's tiles and chips.
  const todayChecks = await window.webContents.executeJavaScript(`
    (async () => {
      const tick = () => new Promise((resolve) => setTimeout(resolve, 30));
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      stopAnkiSession();
      cancelKanaAccountabilityTimer();
      cancelVocabAccountabilityTimer();
      cancelKanjiAccountabilityTimer();
      // This learner uses Anki: the list below has an Anki task.
      decideAnkiInUse(true);
      const today = localDateKey();
      const tomorrow = shiftDateKey(today, 1);
      accountability.tasks = [
        { id: "today-anki", title: "Anki flashcards", type: "anki", ankiMode: "open", date: shiftDateKey(today, -3), repeat: "daily", routinePreset: "steady", retiredOn: tomorrow, order: 0, createdAt: 0, notes: "1. Do your reviews." },
        { id: "today-own", title: "Read a short story", type: "general", date: today, repeat: "none", order: 1, createdAt: 1 },
        { id: "today-kana", title: "Kana drill", type: "kana", durationMinutes: 10, date: today, repeat: "none", order: 2, createdAt: 2 }
      ].map((task, index) => taskEngine.normaliseTask(task, today, index));
      accountability.completions = { ["today-anki::" + shiftDateKey(today, -1)]: true };
      accountability.completionDetails = {};
      accountability.logs = {};
      accountability.taskDispositions = {};
      selectedDashboardDate = today;
      await showView("dashboard");
      renderDashboard();
      const row = (id) => document.querySelector('.accountability-task[data-task-id="' + id + '"]');
      const checks = {};
      const days = [...document.querySelectorAll("#dashboardWeekDays .dashboard-day")];
      checks.weekStripShowsSevenDays = days.length === 7
        && days.filter((day) => day.getAttribute("aria-current") === "date").length === 1
        && document.querySelector('.dashboard-day[aria-current="date"]').getAttribute("aria-pressed") === "true"
        && document.querySelector('.dashboard-day[aria-current="date"] .dashboard-day-name').textContent === "Today";
      checks.noStreakPill = !document.querySelector("#dashboardStreak");
      checks.upNextIsFirstStartableTask = row("today-anki").classList.contains("is-up-next")
        && row("today-anki").querySelector(".task-up-next-badge")?.textContent === "Up next"
        && !row("today-anki").querySelector(".task-start").classList.contains("is-quiet")
        && row("today-kana").querySelector(".task-start").classList.contains("is-quiet")
        && !row("today-own").querySelector(".task-start");
      checks.oneToDoListRoutineFirst = [...document.querySelectorAll(".task-group-title")].map((node) => node.textContent).join("|") === "To do"
        && [...document.querySelectorAll(".task-group-column .accountability-task")].map((node) => node.dataset.taskId).join("|") === "today-anki|today-own|today-kana"
        && document.querySelector("#dashboardProgressText").textContent === "0 of 3 done"
        && document.querySelector("#taskListHint").textContent === " · about 30 min of study left";

      // The task menu opens with focus on its first item and closes on Escape.
      const more = row("today-kana").querySelector(".task-more");
      more.click();
      const menu = row("today-kana").querySelector(".task-menu");
      const items = [...menu.querySelectorAll('[role="menuitem"]')].map((item) => item.textContent);
      checks.taskMenuOpens = !menu.hidden && more.getAttribute("aria-expanded") === "true"
        && document.activeElement === menu.querySelector('[role="menuitem"]')
        && items.join("|") === "Move to tomorrow|Skip today|Edit task";
      menu.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      const secondFocused = document.activeElement?.textContent === "Skip today";
      menu.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      checks.taskMenuKeyboard = secondFocused && menu.hidden && document.activeElement === more;
      row("today-anki").querySelector(".task-more").click();
      checks.notesLiveInTheMenu = row("today-anki").querySelector(".task-notes-toggle")?.textContent === "Show notes";
      row("today-anki").querySelector(".task-notes-toggle").click();
      checks.notesOpenFromTheMenu = !row("today-anki").querySelector(".accountability-notes").hidden
        && row("today-anki").querySelector(".task-menu").hidden;

      // Move to tomorrow and Skip today set a task aside; both can be undone.
      row("today-kana").querySelector(".task-more").click();
      row("today-kana").querySelector(".task-move").click();
      // Focus returns to the row's menu button on a later frame, which a
      // hidden test window can run late.
      for (let wait = 0; wait < 20 && document.activeElement !== row("today-kana")?.querySelector(".task-more"); wait += 1) await tick();
      checks.moveToTomorrowSetsAside = accountability.tasks.find((task) => task.id === "today-kana").date === tomorrow
        && row("today-kana")?.closest(".task-group-column")?.querySelector(".task-group-title")?.textContent === "Set aside"
        && row("today-kana").querySelector(".accountability-copy > span").textContent.startsWith("Rescheduled to")
        && document.activeElement === row("today-kana").querySelector(".task-more");
      row("today-own").querySelector(".task-skip").click();
      await tick();
      checks.skipTodaySetsAside = taskResolution(accountability.tasks.find((task) => task.id === "today-own"), today) === "skipped"
        && document.querySelector("#dashboardProgressText").textContent === "0 of 1 done"
        && document.querySelector("#taskListHint").textContent.startsWith(" · 2 set aside");
      row("today-own").querySelector(".task-restore").click();
      await tick();
      checks.setAsideCanBeRestored = taskResolution(accountability.tasks.find((task) => task.id === "today-own"), today) === "pending";

      // Finishing every task shows the finished-day banner.
      setTaskComplete("today-anki", today, true, { method: "manual", evidence: "Checked off manually." });
      setTaskComplete("today-own", today, true, { method: "manual", evidence: "Checked off manually." });
      dismissHandoff();
      checks.allDoneBannerShows = !document.querySelector("#dashboardDone").hidden
        && todayStreakDays(today) >= 2
        && document.querySelector("#dashboardDoneTitle").textContent === "That’s " + todayStreakDays(today) + " days in a row."
        && document.querySelector("#taskListTitle").textContent === "Done today"
        && document.querySelector("#dashboardTaskHeader").classList.contains("is-all-done")
        && Boolean(document.querySelector(".is-set-aside-group .task-group-header"))
        && document.querySelector("#dashboardProgressText").textContent === "2 of 2 done";
      document.querySelector("#dashboardDoMore").click();
      checks.doABitMoreOpensQuickAdd = document.querySelector("#dashboardDoMore").getAttribute("aria-expanded") === "true"
        && document.querySelectorAll("#dashboardQuickAdd .dashboard-quick-tile").length === 6
        && document.activeElement === document.querySelector("#dashboardQuickAdd .dashboard-quick-tile");
      document.querySelector("#dashboardPlanTomorrow").click();
      checks.planTomorrowOpensTomorrow = selectedDashboardDate === tomorrow
        && document.querySelector("#dashboardDone").hidden
        && document.querySelector("#taskListTitle").textContent === "Tomorrow’s tasks";

      // Quick add puts a one-time task on the chosen day.
      selectDashboardDate(shiftDateKey(today, 2));
      const quickKana = document.querySelector('.dashboard-empty .dashboard-quick-tile[data-template="kana-drill"]');
      checks.emptyDayOffersQuickAdd = Boolean(quickKana)
        && document.querySelector(".dashboard-empty strong").textContent.startsWith("Nothing planned for")
        && Boolean(document.querySelector(".dashboard-routine-banner")) === !accountability.routine;
      quickKana.click();
      await tick();
      const added = accountability.tasks.find((task) => task.title === "Kana drill" && task.date === shiftDateKey(today, 2));
      checks.quickAddAddsOneTimeTask = Boolean(added) && added.repeat === "none" && added.durationMinutes === 10
        && Boolean(row(added.id));
      document.querySelector("#nextDay").click();
      checks.weekArrowsMoveAWeek = selectedDashboardDate === shiftDateKey(today, 9);
      selectDashboardDate(today);

      // The dialog: type tiles fill the name until it is edited, chips set
      // the goal and repeat, and the button says where the task goes.
      document.querySelector("#addTask").click();
      const tile = (type) => document.querySelector('.task-type-tile[data-type="' + type + '"]');
      checks.dialogStartsOnKanaDrill = tile("kana").getAttribute("aria-checked") === "true"
        && document.querySelector("#taskName").value === "Kana drill"
        && document.querySelector('[data-minutes="10"]').getAttribute("aria-checked") === "true"
        && document.querySelector("#saveTask").textContent === "Add to today"
        && !document.querySelector("#taskNotesToggle").hidden
        && document.querySelector("#taskNotesField").hidden;
      tile("anki").click();
      checks.typeTileRefillsUntouchedName = document.querySelector("#taskName").value === "Anki flashcards"
        && document.querySelector("#taskGoalLabel").textContent === "Session"
        && !document.querySelector("#taskAnkiModeField").hidden
        && document.querySelector("#taskDurationField").hidden;
      document.querySelector("#taskName").value = "Morning reviews";
      tile("kana").click();
      document.querySelector('[data-minutes="15"]').click();
      checks.typeTileKeepsEditedName = document.querySelector("#taskName").value === "Morning reviews"
        && document.querySelector("#taskType").value === "kana"
        && document.querySelector("#taskDuration").value === "15"
        && document.querySelector("#taskDurationOther").hidden;
      document.querySelector("#taskDurationOtherChip").click();
      checks.otherGoalShowsMinutes = !document.querySelector("#taskDurationOther").hidden
        && document.activeElement === document.querySelector("#taskDuration");
      document.querySelector("#taskDate").value = tomorrow;
      document.querySelector("#taskDate").dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector('[data-repeat="weekly"]').click();
      const weekday = dateFromKey(tomorrow).toLocaleDateString(undefined, { weekday: "long" });
      checks.whenChipsFollowTheDate = document.querySelector("#taskRepeat").value === "weekly"
        && document.querySelector('[data-repeat="weekly"]').textContent === "Every " + weekday
        && document.querySelector("#taskDateLead").textContent === "Starting"
        && document.querySelector("#saveTask").textContent === "Add to tomorrow";
      document.querySelector("#taskNotesToggle").click();
      checks.notesDisclosureOpens = !document.querySelector("#taskNotesField").hidden
        && document.activeElement === document.querySelector("#taskNotes");
      document.querySelector("#taskForm").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await tick();
      const saved = accountability.tasks.find((task) => task.title === "Morning reviews");
      checks.dialogSavesUsualTaskShape = Boolean(saved) && saved.type === "kana" && saved.durationMinutes === 15
        && saved.repeat === "weekly" && saved.date === tomorrow;
      openTaskEditor(accountability.tasks.find((task) => task.id === "today-anki"));
      checks.editingSaysSaveChanges = document.querySelector("#saveTask").textContent === "Save changes"
        && document.querySelector("#taskName").value === "Anki flashcards"
        && !document.querySelector("#taskNotesField").hidden;
      document.querySelector("#taskDialog").close();
      return checks;
    })()
  `);
  for (const [name, passed] of Object.entries(todayChecks)) {
    assert.equal(passed, true, `Today check failed: ${name}`);
  }

  // "Delete all data" against a stand-in desktop bridge. While the main
  // process deletes, no save may reach local storage or the data file; a
  // failed deletion resumes saving, and a successful one stays deleted through
  // the reload, including the pagehide save of active sessions.
  const confirmDeletion = `
    document.querySelector("#deleteAllLocalData").click();
    document.querySelector("#deleteAllDataAcknowledgement").value = "DELETE";
    document.querySelector("#deleteAllDataAcknowledgement").dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector("#confirmDeleteAllData").click();
  `;
  const deletion = await window.webContents.executeJavaScript(`
    (async () => {
      const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const saves = [];
      let finishDeletion;
      window.desktop = {
        persistStore: async (payload) => { saves.push(payload); return { ok: true }; },
        clearLocalData: () => new Promise((resolve) => { finishDeletion = resolve; })
      };
      const result = {};
      saveJson(SETTINGS_KEY, settings);
      ${confirmDeletion}
      const settingsBefore = localStorage.getItem(SETTINGS_KEY);
      saveJson(SETTINGS_KEY, { ...settings, deletionProbe: true });
      await pause(600);
      result.noSaveWhileDeleting = saves.length === 0 && localStorage.getItem(SETTINGS_KEY) === settingsBefore;
      finishDeletion({ ok: false, error: "Simulated deletion failure." });
      await pause(600);
      result.failedDeletionResumesSaving = saves.length === 1
        && Boolean(saves[0].data[SETTINGS_KEY])
        && document.querySelector("#deleteAllDataStatus").textContent.includes("Simulated deletion failure");
      document.querySelector("#cancelDeleteAllData").click();
      delete window.desktop;
      return result;
    })()
  `);
  for (const [name, passed] of Object.entries(deletion)) {
    assert.equal(passed, true, `Deletion check failed: ${name}`);
  }

  const reloadedAfterDeletion = new Promise((resolve) => window.webContents.once("did-finish-load", resolve));
  await window.webContents.executeJavaScript(`
    (() => {
      window.desktop = {
        persistStore: async () => ({ ok: true }),
        clearLocalData: async () => ({ ok: true })
      };
      const deletedTask = studyTimer.createTaskSession({ id: "deleted-session", durationMinutes: 10 }, localDateKey());
      deletedTask.startedAt = Date.now();
      activeKanaTask = deletedTask;
      saveActiveSessions(true);
      ${confirmDeletion}
    })()
  `);
  await reloadedAfterDeletion;
  await wait(80);
  const deleted = await window.webContents.executeJavaScript(`
    (() => ({
      activeSessionNotWrittenBack: !String(localStorage.getItem(ACTIVE_SESSIONS_KEY)).includes("deleted-session")
        && activeKanaTask?.taskId !== "deleted-session",
      tasksStayDeleted: !Array.from(document.querySelectorAll(".accountability-copy strong"))
        .some((node) => node.textContent.includes("Vocabulary accountability"))
    }))()
  `);
  for (const [name, passed] of Object.entries(deleted)) {
    assert.equal(passed, true, `Deletion check failed: ${name}`);
  }

  // A brand-new learner's Profile: every card says what will fill it, with
  // no zeros dressed up as results.
  const newLearner = await window.webContents.executeJavaScript(`
    (async () => {
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      await showView("profile");
      const stats = document.querySelector("#profileStats");
      const text = (id) => stats.querySelector("#" + id)?.textContent || "";
      // Overview: the calendar, and a summary that waits for the first study.
      selectProfileTab("overview");
      const overview = {
        newLearnerSummary: document.querySelector("#profileSummary").textContent === "Study activity and progress."
          && stats.querySelector(".profile-summary-tiles").textContent.includes("Nothing studied yet"),
        newLearnerCalendar: text("profileCalendarCard").includes("No study recorded in the last")
      };
      // Statistics: every card says what will fill it.
      selectProfileTab("statistics");
      return {
        ...overview,
        newLearnerToday: text("profileTodayCard").includes("Nothing studied yet today."),
        newLearnerAnswers: text("profileAnswersCard").includes("No answers in the last 30 days.")
          && !stats.querySelector("#profileAnswersCard svg"),
        newLearnerHourly: text("profileHourlyCard").includes("No answers in the last 30 days."),
        newLearnerLearned: text("profileLearnedCard").includes("Nothing newly known in the last 30 days."),
        newLearnerStages: text("profileStagesCard").includes("once you study your first card")
      };
    })()
  `);
  for (const [name, passed] of Object.entries(newLearner)) {
    assert.equal(passed, true, `New learner check failed: ${name}`);
  }

  // An old backup made during the retired 30-day challenge still restores.
  // Its challenge fields are ignored, the learner is asked about a routine
  // once, and "Set it up for me" adds routine tasks next to their own.
  const oldBackup = {
    format: "japanese-study-desk-backup",
    version: 2,
    exportedAt: "2026-09-02T18:00:00.000Z",
    data: {
      "japanese-accountability-v1": {
        onboarded: true,
        tasks: [{ id: "old-own", title: "Old personal task", type: "general", date: "2026-09-01", repeat: "daily", createdAt: 1 }],
        completions: {
          "plan::skoura-foundation-30-v2::day1::kana::1::2026-09-01": true,
          "old-own::2026-09-01": true
        },
        completionDetails: {
          "plan::skoura-foundation-30-v2::day1::kana::1::2026-09-01": { method: "automatic", source: "log", evidence: "Logged 8 of 8 minutes.", completedAt: 1 }
        },
        logs: {
          "plan::skoura-foundation-30-v2::day1::kana::1::2026-09-01": { amount: 8, unit: "minutes", target: 8, loggedAt: 1 }
        },
        notified: {},
        taskDispositions: {},
        dailyPlan: { seeded: true },
        studyPlan: {
          id: "skoura-foundation-30-v2", startedAt: "2026-09-01", level: "beginner",
          addons: { genki1: true, anki: false }, dayIndex: 1, completedDays: ["2026-09-01"], paused: false
        }
      }
    }
  };
  const oldBackupRestore = await window.webContents.executeJavaScript(`
    (async () => {
      const { restore, error } = readBackup(${JSON.stringify(JSON.stringify(oldBackup))});
      if (error) return { readsOldBackup: false, error };
      const applied = await applyBackupRestore(restore);
      return { readsOldBackup: true, restoresOldBackup: applied.ok === true };
    })()
  `);
  for (const [name, passed] of Object.entries(oldBackupRestore)) {
    assert.equal(passed, true, `Old backup check failed: ${name} ${JSON.stringify(oldBackupRestore)}`);
  }
  await window.reload();
  await wait(120);
  const migrated = await window.webContents.executeJavaScript(`
    (async () => {
      const waitFor = async (check, message) => {
        const startedAt = Date.now();
        while (Date.now() - startedAt < 5000) {
          if (check()) return;
          await new Promise((resolve) => setTimeout(resolve, 20));
        }
        throw new Error(message);
      };
      const result = {};
      const planKey = "plan::skoura-foundation-30-v2::day1::kana::1::2026-09-01";
      result.oldBackupKeepsHistoryWithoutChallenge = !("studyPlan" in accountability)
        && !("dailyPlan" in accountability)
        && accountability.tasks.some((task) => task.title === "Old personal task" && !task.routinePreset)
        && accountability.completions[planKey] === true
        && accountability.completionDetails[planKey]?.evidence === "Logged 8 of 8 minutes."
        && accountability.logs[planKey]?.amount === 8
        && JSON.parse(localStorage.getItem(ACCOUNTABILITY_KEY)).studyPlan === undefined;
      result.formerChallengeLearnerIsAskedOnce = document.querySelector("#routineSetupDialog").open
        && !document.querySelector("#routineSetupRetiredNote").hidden
        && accountability.onboarded === false;
      document.querySelector("#routineSetupAccept").click();
      document.querySelector('input[name="routineSetupTier"][value="steady"]').click();
      document.querySelector("#routineSetupConfirm").click();
      await waitFor(() => !document.querySelector("#routineSetupDialog").open, "Set it up for me did not finish.");
      const routineTasks = accountability.tasks.filter((task) => task.routinePreset);
      result.setItUpAddsOnlyRoutineTasks = accountability.onboarded === true
        && !("challengeRetired" in accountability)
        && accountability.routine?.tier === "steady"
        && routineTasks.map((task) => task.type).join("|") === "kana|vocab|grammar"
        && routineTasks.every((task) => task.routinePreset === "steady" && task.date === localDateKey())
        && accountability.tasks.filter((task) => !task.routinePreset).map((task) => task.title).join("|") === "Old personal task"
        && document.querySelector(".task-group-title")?.textContent === "To do"
        && document.querySelector(".task-group-column .accountability-task")?.dataset.taskId === routineTasks[0].id;
      return result;
    })()
  `);
  for (const [name, passed] of Object.entries(migrated)) {
    assert.equal(passed, true, `Routine migration check failed: ${name}`);
  }
  await window.reload();
  await wait(120);
  const answered = await window.webContents.executeJavaScript(`({
    routinePromptStaysAnswered: !document.querySelector("#routineSetupDialog").open
      && accountability.routine?.tier === "steady"
      && accountability.tasks.filter((task) => task.routinePreset).length === 3
  })`);
  for (const [name, passed] of Object.entries(answered)) {
    assert.equal(passed, true, `Routine reload check failed: ${name}`);
  }

  const checkCount = [result, persisted, snapshot, saveFailure, autoBackup, updateCheck, bugReport, contact, answerLog, wordRecord, sidebarChecks, todayChecks, deletion, deleted, newLearner, oldBackupRestore, migrated, answered]
    .reduce((total, group) => total + Object.keys(group).length, 0);
  process.stdout.write(`E2E tests passed (${checkCount} checks)\n`);
  window.destroy();
}

app.whenReady()
  .then(run)
  .then(() => app.exit(0))
  .catch((error) => {
    process.stderr.write(`${error.stack || error}\n`);
    app.exit(1);
  });

// The flow covers many lessons and opens every Kanji dictionary entry (over
// 400) to check it fits; on a busy machine that takes close to a minute.
setTimeout(() => {
  process.stderr.write("E2E tests timed out\n");
  app.exit(2);
}, 90000).unref();
