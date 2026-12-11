"use strict";

// Isolated design review. All figures are fixtures, never personal study data.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { entries } = require("../src/shared/milestone-catalogue");
app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-gpu");
useIsolatedProfile(app, "profile-vision");
const output = process.env.SKOURA_REVIEW_OUTPUT;
const errors = [];

async function verifyGrammarMilestones(reopen = null) {
  let checks = reopen?.checks || 0;
  const check = (ok, label) => {
    if (!ok) throw new Error(label);
    checks += 1;
  };
  const row = (suffix) => document.getElementById(`profileMilestone-grammar-${suffix}`)?.closest("li");
  const countFor = (suffix) => row(suffix)?.querySelector("[role=progressbar]")?.getAttribute("aria-valuetext");
  const stamp = (suffix) => loadJson(MILESTONES_EARNED_KEY)?.earned?.[`grammar-${suffix}`];
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const showMilestones = async () => {
    await showView("profile");
    document.querySelector("[data-profile-open-milestones]")?.click();
    renderProfileStats();
  };
  if (reopen) {
    await showMilestones();
    check(equal(stamp("first-lesson-passed"), reopen.lesson) && row("first-lesson-passed")?.classList.contains("is-earned"), "The lesson award survives reopening");
    check(equal(stamp("three-fixed-papers"), reopen.papers) && row("three-fixed-papers")?.classList.contains("is-earned"), "The exam award survives reopening");
    selectedJlptLevel = "N4";
    renderProfileStats();
    check(!row("first-lesson-passed") && !row("three-fixed-papers"), "The released N5 grammar awards stay out of N4");
    return { checks };
  }

  await showMilestones();
  // Profile reads the course's summary only; the lessons are for this test.
  await loadFeatureScript("shared/grammar-lessons-checked.js");
  const { LESSONS, UNITS } = GrammarLessonsData;
  const first = LESSONS[0];
  const savedAt = Date.now() - 86400000;
  saveJson(GRAMMAR_LESSONS_KEY, {
    lessons: Object.fromEntries(LESSONS.slice(1).map(({ id }) => [id, { completed: true, firstCompletedAt: savedAt }])),
    units: Object.fromEntries(UNITS.map(({ id }) => [id, { passed: true, firstPassedAt: savedAt }]))
  });
  // Even a malformed restored random-paper record never counts as a fixed pass.
  saveJson(GRAMMAR_EXAMS_KEY, { papers: { random: { passed: true, firstPassedAt: savedAt } } });
  flushStudySnapshot();
  renderProfileStats();
  check(document.getElementById("profileMilestoneGroup-grammar").closest("section").querySelectorAll(".profile-milestone-entry h3").length === 28, "All 28 Grammar rows appear");
  check(countFor("all-lessons-completed") === "114 of 115", "The full course needs the first lesson");
  check(row("unit-1-passed")?.classList.contains("is-earned") && row("unit-18-passed")?.classList.contains("is-earned"), "Real unit ids match the first and last awards");
  check(countFor("three-fixed-papers") === "0 of 3", "A saved random score is ignored");

  await showView("grammar");
  await setGrammarMode("lessons");
  const questions = new Map(first.practice.questions.map((question) => [question.id, question]));
  const takeLesson = (correct) => {
    check(GrammarLessonsController.takeQuiz(first.id), "The first lesson quiz opens");
    for (let index = 0; index < questions.size; index += 1) {
      const card = document.querySelector(".grammar-quiz-card");
      const question = questions.get(card.dataset.questionId);
      const choices = [...card.querySelectorAll(".grammar-lesson-choice")];
      choices.find((button) => (Number(button.dataset.answerIndex) === question.answer) === (index < correct)).click();
      document.getElementById("grammarQuizNext").click();
    }
    check(document.getElementById("grammarQuizResultScore").textContent === `${correct} / 10`, "The lesson quiz saves the intended score");
    document.getElementById("grammarQuizDone").click();
    flushStudySnapshot();
  };
  takeLesson(7);
  check(!stamp("first-lesson-passed") && !stamp("all-lessons-completed"), "Seven correct answers do not complete lesson one");
  takeLesson(8);
  check(Boolean(stamp("first-lesson-passed")?.at) && Boolean(stamp("all-lessons-completed")?.at), "Eight correct answers earn both lesson awards");

  const paperItems = new Map(GrammarExamData.PAPERS.slice(0, 3).map((paper) => [paper.id, GrammarExamEngine.paperItems(paper)]));
  const takePaper = (id, correct) => {
    if (!GrammarLessonsController.startExam(id)) throw new Error(`Could not open ${id}`);
    document.getElementById("grammarExamBegin").click();
    for (const item of paperItems.get(id)) {
      document.querySelector(`[data-exam-question="${item.number}"]`).click();
      const answer = item.number <= correct ? item.answer : (item.answer + 1) % 4;
      document.querySelector(`.grammar-exam-choices [data-answer-index="${answer}"]`).click();
    }
    document.getElementById("grammarExamNext").click();
    check(document.getElementById("grammarExamResultScore").textContent === `${correct} / 17`, `${id} saves the intended score`);
    document.getElementById("grammarExamDone").click();
    flushStudySnapshot();
  };
  takePaper("paper-1", 11);
  check(gatherAchievementFacts().grammar.fixedPapers.current === 0, "Eleven correct answers do not pass a fixed paper");
  takePaper("paper-1", 12);
  takePaper("paper-1", 12);
  check(gatherAchievementFacts().grammar.fixedPapers.current === 1, "Repassing the same paper counts once");
  takePaper("paper-2", 12);
  check(gatherAchievementFacts().grammar.fixedPapers.current === 2 && !stamp("three-fixed-papers"), "Two distinct fixed passes do not earn the award");
  takePaper("paper-3", 12);
  await showMilestones();
  check(Boolean(stamp("three-fixed-papers")?.at) && row("three-fixed-papers")?.classList.contains("is-earned"), "The third distinct fixed pass earns the Profile award");
  return { checks, lesson: stamp("first-lesson-passed"), papers: stamp("three-fixed-papers") };
}

async function verifyN5Journey(reopening = null) {
  let checks = reopening?.checks || 0;
  const check = (ok, message) => {
    if (!ok) throw new Error(message);
    checks += 1;
  };
  const saved = () => loadJson(N5_JOURNEY_KEY, null);
  const stamp = (suffix) => loadJson(MILESTONES_EARNED_KEY)?.earned?.[`n5-${suffix}`];
  const row = (suffix) => document.getElementById(`profileMilestone-n5-${suffix}`)?.closest("li");
  const showMilestones = async () => {
    await showView("profile");
    document.querySelector("[data-profile-open-milestones]")?.click();
  };
  if (reopening) {
    await showMilestones();
    check(N5Journey.measure(saved(), localDateKey()).dates.length === 5, "Five dates survive reload without raw histories");
    check(JSON.stringify(stamp("study-days-5")) === JSON.stringify(reopening.stamp) && row("study-days-5")?.classList.contains("is-earned"), "The study-day award retains its original saved date");
    selectedJlptLevel = "N4";
    renderProfileStats();
    check(!row("study-days-5") && !document.getElementById("profileMilestoneGroup-journey"), "N4 hides the SJP-5 Journey");
    return { checks };
  }

  await showMilestones();
  check(document.getElementById("profileMilestoneGroup-journey").closest("section").querySelectorAll(".profile-milestone-entry h3").length === 12, "All twelve Journey awards appear");
  const startKana = async (length) => {
    await showView("kana");
    setKanaMode("practice");
    selectedDirection = "kana-romaji";
    document.getElementById("kanaRoundLength").value = length;
    document.getElementById("kanaStart").click();
    if (!currentKana) throw new Error("Kana practice did not start");
  };
  const answerKana = () => handleTypedAnswer(currentKana.answers[0], { fromEnter: true });
  await startKana("10");
  answerKana();
  document.getElementById("kanaEndSession").click();
  flushStudySnapshot();
  check(!stamp("first-kana-session") && !kanaHistory.sessions[0].completedOn, "Ending a fixed round early saves practice without earning a Journey award");
  await startKana("endless");
  await showView("profile");
  flushStudySnapshot();
  check(N5Journey.measure(saved(), localDateKey()).dates.length === 0, "Leaving a zero-answer round adds no study evidence");
  await startKana("endless");
  selectedJlptLevel = "N4";
  answerKana();
  document.getElementById("kanaEndSession").click();
  flushStudySnapshot();
  selectedJlptLevel = "N5";
  check(Boolean(stamp("first-kana-session")?.at), "An explicitly ended endless round records the content level");
  check(kanaHistory.sessions[0].completedOn === localDateKey(), "The completed round saves its local completion date");

  const dated = (date, extra) => ({ level: "N5", completedOn: date, answers: 1, ...extra });
  // A week with study on Monday, Tuesday and Wednesday. The fourth saved
  // date is in the following week, and the real Kana round supplies day 5.
  saveJson(VOCAB_PRACTICE_KEY, { foundation: { sessions: [
    dated("2026-06-01"), dated("2026-06-01"), dated("2026-06-11"),
    dated("2026-06-04", { level: "N4" }), dated("2026-06-05", { interrupted: true })
  ] } });
  saveJson(KANJI_PRACTICE_KEY, { srs: { log: {
    "2026-06-02": { lessons: 3 }, "2026-06-06": { reviews: 20, correct: 20 }
  } } });
  kanaHistory.sessions.push(dated("2026-06-03"));
  saveJson(KANA_HISTORY_KEY, kanaHistory);
  grammarPracticeData.sessions = [{
    mode: "lesson", lessonId: "wa-topic", cancelled: false, correct: 8, incorrect: 2,
    level: "N5", date: "2026-06-03", startedAt: new Date("2026-06-03T12:00:00").getTime()
  }];
  saveJson(GRAMMAR_PRACTICE_KEY, grammarPracticeData);
  flushStudySnapshot();
  await showMilestones();
  const facts = N5Journey.measure(saved(), localDateKey());
  check(facts.dates.length === 5, "Duplicates, N4, interrupted rounds and per-item Kanji reviews add no extra date");
  check(facts.balancedOn === "2026-06-03" && row("balanced-week")?.classList.contains("is-earned"), "The three-day, four-section week earns a milestone");
  check(row("four-sections-started")?.classList.contains("is-earned"), "Profile shows all four sections started");
  check(Boolean(stamp("study-days-5")?.at) && !stamp("study-days-15"), "Exactly five dates earn only the first study-day tier");

  kanaHistory.sessions = [];
  grammarPracticeData.sessions = [];
  saveJson(KANA_HISTORY_KEY, kanaHistory);
  saveJson(GRAMMAR_PRACTICE_KEY, grammarPracticeData);
  saveJson(VOCAB_PRACTICE_KEY, {});
  saveJson(KANJI_PRACTICE_KEY, {});
  flushStudySnapshot();
  check(N5Journey.measure(saved(), localDateKey()).dates.length === 5, "Trimming raw histories preserves the five dates");
  return { checks, stamp: stamp("study-days-5") };
}

async function run() {
  const win = new BrowserWindow({ show: process.env.SKOURA_REVIEW_LIVE === "1", width: 1440, height: 1360,
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, offscreen: process.env.SKOURA_REVIEW_LIVE !== "1" } });
  win.webContents.on("console-message", (_event, level, message) => { if (level >= 3) errors.push(message); });
  const evaluate = (code) => win.webContents.executeJavaScript(code);
  const frame = () => evaluate("new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 180)))");
  const filter = (id) => evaluate(`document.querySelector('.profile-milestone-filters [data-profile-option="${id}"]').click()`);
  // The milestones on show in the sections; the earned history is checked on its own.
  const groupIds = () => evaluate(`[...document.querySelectorAll('.profile-milestone-group:not(.profile-milestone-history) .profile-milestone-entry h3')]
    .map((heading) => heading.id.replace('profileMilestone-', ''))`);
  const milestoneSpacing = () => evaluate(`(() => {
    const cards = [...document.querySelectorAll('.profile-milestone-group')].map((card) => card.getBoundingClientRect());
    const columns = new Map();
    for (const card of cards) {
      const column = columns.get(card.left) || [];
      column.push(card);
      columns.set(card.left, column);
    }
    const gaps = Array.from(columns.values()).flatMap((column) => column.slice(1)
      .map((card, index) => card.top - column[index].bottom));
    return {
      columns: columns.size, gaps,
      fillsUnderKana: cards[2]?.left === cards[0]?.left && cards[2]?.top < cards[1]?.bottom
    };
  })()`);
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  await win.webContents.insertCSS("* { transition: none !important; animation: none !important; }");
  await evaluate(`localStorage.setItem("japanese-accountability-v1", JSON.stringify({onboarded:true,tasks:[],completions:{},notified:{},logs:{}})); localStorage.setItem("kana-game-settings-v2", JSON.stringify({theme:"light",jlptLevel:"N5",hasChosenSet:true}));`);
  await win.reload();
  await win.webContents.insertCSS("* { transition: none !important; animation: none !important; }");
  await evaluate(`showView("profile")`);
  await frame();
  // Profile's own subject cards (the Kana Test's rules card reuses the class).
  assert.equal(await evaluate("document.querySelectorAll('#profileView .profile-subject').length"), 4);
  assert.equal(await evaluate("document.querySelector('[data-profile-tab=overview]').getAttribute('aria-selected')"), "true");
  assert.ok(await evaluate("document.querySelector('.profile-journey').textContent.includes('Nothing studied yet')"));
  assert.equal(await evaluate("document.querySelector('.profile-next-milestone-title').textContent"), "Vowel Foundation");
  assert.equal(await evaluate("Boolean(document.querySelector('.profile-milestones-latest'))"), false);
  await evaluate("document.querySelector('[data-profile-open-milestones]').click()");
  await filter("earned");
  assert.ok(await evaluate("document.querySelector('.profile-milestone-empty-state').textContent.includes('haven’t earned')"));
  assert.equal(await evaluate("document.activeElement.getAttribute('aria-pressed')"), "true");
  await evaluate("elements.profileMilestonesBack.click()");
  await frame();
  if (output) { fs.mkdirSync(output, { recursive: true }); fs.writeFileSync(path.join(output, "skoura-profile-fresh.png"), (await win.webContents.capturePage()).toPNG()); }

  await evaluate(`
    window.reviewMeasured = { levels: { N5: {
      kana: {total:208,mastered:142,developing:22,learning:16,seen:180,avgMs:1400},
      vocab: {total:720,met:330,strong:218,lessonsPassed:12,unitsPassed:3},
      kanji: {total:103,known:38,learning:28,notStarted:37,levelReached:5,stages:[37,10,8,6,4,12,10,8,5,3]},
      grammar: {total:80,new:29,learning:15,developing:12,secure:24}
    } }, account:{} };
    measureStudySnapshot = () => window.reviewMeasured;
    kanaHistory.sessions = Array.from({length:42}, (_, i) => ({level:'N5',at:Date.now()-i*86400000,answers:40,correct:37,incorrect:3,totalResponseMs:50000,elapsedSeconds:600+(i%5)*180}));
    kanaHistory.sessions.push({level:'N4',at:Date.now(),answers:20,correct:20,totalResponseMs:32000,elapsedSeconds:32});
    saveJson(MILESTONES_EARNED_KEY, {version:1,checked:{},earned:{
      'hiragana-core':{at:Date.now()-86400000,estimated:false,basis:'recorded'},
      'vocab-first-50':{at:Date.now()-3*86400000,estimated:false,basis:'recorded'},
      'vowel-foundation':{at:Date.now()-8*86400000,estimated:false,basis:'recorded'},
      'katakana-complete':{at:Date.now()-12*86400000,estimated:false,basis:'recorded'},
      'grammar-first-point':{at:Date.now()-9*86400000,estimated:true,basis:'grammar-notebook'},
      'consistency-first-five':{at:Date.now(),estimated:false,basis:'recorded'}
    }});
    window.originalAchievementFacts = gatherAchievementFacts;
    gatherAchievementFacts = () => ({
      ...window.originalAchievementFacts(),
      kanji: { known: 4, total: 104, finished: 0, items: 426 }
    });
    renderProfileStats();
  `);
  await frame();
  assert.equal(await evaluate("profileData.rows.reduce((sum,row)=>sum+row.answers,0)"), 1680, "N4 sessions must not enter N5 figures");
  assert.ok(await evaluate("document.querySelector('.profile-milestones-latest').textContent.includes('Hiragana Core')"));
  assert.equal(await evaluate("document.querySelector('.profile-next-milestone-title').textContent"), "First Five Known");
  assert.equal(await evaluate("document.querySelector('.profile-next-milestone [role=progressbar]').getAttribute('aria-valuetext')"), "4 of 5");
  assert.ok(await evaluate("!document.querySelector('.profile-milestones').textContent.includes('Five Study Days')"), "Account-wide milestones must not enter a level profile");
  assert.ok(await evaluate("document.querySelector('#profileView .profile-subject').textContent.includes('142')"));
  await evaluate("elements.profileScroll.scrollTop = 200; document.querySelector('[data-profile-open-milestones]').click()");
  await frame();
  assert.equal(await evaluate("elements.profileTitle.textContent"), "Milestones");
  assert.equal(await evaluate("document.querySelectorAll('.profile-milestone-group').length"), 7);
  const wideMilestones = await milestoneSpacing();
  assert.equal(wideMilestones.columns, 1, "Milestone sections stack in one column");
  assert.ok(wideMilestones.gaps.every((gap) => gap >= 0), JSON.stringify(wideMilestones));
  const releasedIds = entries.filter((entry) => entry.status === "released").map((entry) => entry.id);
  assert.deepEqual((await groupIds()).sort(), releasedIds.sort());
  assert.deepEqual(await evaluate(`[...document.querySelector('#profileMilestoneGroup-kanji').closest('section').querySelectorAll('.profile-milestone-entry h3')]
    .slice(0, 5).map((title) => title.textContent)`), ["First Five Known", "Twenty-Five Known", "Fifty Known", "75 course kanji Known", "Every N5 Kanji Known"]);
  assert.equal(await evaluate("document.querySelectorAll('.profile-milestone-history .profile-milestone-entry').length"), 2);
  assert.ok(await evaluate(`document.querySelector('.profile-milestone-summary').textContent.includes('of ${releasedIds.length} earned')`));
  assert.ok(await evaluate("/on or before/i.test(document.querySelector('.profile-milestone-history').textContent)"));
  assert.equal(await evaluate("document.getElementById('profileMilestone-under-two-seconds')"), null,
    "A fast imported N4 session must not grant a retired N5 award");
  await evaluate("writeMilestonesEarned()");
  assert.ok(await evaluate("loadJson(MILESTONES_EARNED_KEY).version === 2 && !loadJson(MILESTONES_EARNED_KEY).earned['under-two-seconds']"));
  assert.ok(await evaluate("loadJson(MILESTONES_EARNED_KEY).earned['grammar-first-point'].basis === 'grammar-notebook'"));
  assert.ok(await evaluate("document.querySelector('#profileMilestone-hiragana-core').closest('.profile-milestone-entry').classList.contains('is-earned')"), "Saved achievements remain earned when live skill counts fall");
  assert.ok(await evaluate("document.querySelectorAll('.profile-milestone-entry.is-earned').length >= 3"));
  assert.ok(await evaluate("!elements.profileStats.textContent.includes('Five Study Days') && !elements.profileStats.textContent.includes('Anki')"), "Milestones must belong to the selected level");
  assert.equal(await evaluate("document.activeElement.id"), "profileTitle");
  assert.equal(await evaluate("elements.profileView.querySelector('.profile-view-tabs').hidden"), true);
  if (output) fs.writeFileSync(path.join(output, "skoura-profile-milestones.png"), (await win.webContents.capturePage()).toPNG());
  // Earned: three current awards; First Fifty retired with the old Vocab
  // lessons and sits in the history with First Grammar Point.
  await filter("earned");
  assert.equal((await groupIds()).length, 3);
  assert.equal(await evaluate("document.activeElement.dataset.profileOption"), "earned");
  assert.equal(await evaluate("document.querySelectorAll('.profile-milestone-history .profile-milestone-entry').length"), 2);
  await filter("progress");
  assert.ok((await groupIds()).includes("kanji-first-five"));
  assert.ok(!(await groupIds()).includes("kanji-first-twenty-five"));
  assert.ok(await evaluate("!document.querySelector('.profile-milestone-history')"));
  assert.equal(await evaluate(`(async () => {
    document.querySelector('#profileMilestone-kanji-first-five').closest('li').querySelector('button').click();
    // Kanji's first visit loads speech's clip lists before it is shown.
    for (let waited = 0; waited < 3000 && elements.kanjiView.hidden; waited += 20) await new Promise((resolve) => setTimeout(resolve, 20));
    return !elements.kanjiView.hidden;
  })()`), true, "a milestone's button opens its section");
  await evaluate("showView('profile')");
  await filter("all");
  // Only released rows belong on the Milestones page.
  await evaluate(`
    window.originalMilestoneEvaluation = achievements.evaluateAchievements;
    achievements.evaluateAchievements = (facts) => [
      ...window.originalMilestoneEvaluation(facts),
      { id:'review-planned', level:'N5', group:'journey', family:'first-kana-session', tier:0, order:99,
        status:'planned', title:'Future award', description:'Not available.', target:10, current:9, ratio:0.9 }
    ];
    renderProfileStats();
  `);
  assert.equal(await evaluate("document.querySelector('#profileMilestoneGroup-journey').textContent"), "SJP-5 Journey");
  assert.ok(!(await groupIds()).includes("review-planned"));
  await filter("progress");
  assert.ok((await groupIds()).includes("n5-first-kana-session"));
  await evaluate(`
    achievements.evaluateAchievements = window.originalMilestoneEvaluation;
    window.partlyEarnedLedger = loadJson(MILESTONES_EARNED_KEY);
    const full = Object.fromEntries(achievements.evaluateAchievements(gatherAchievementFacts())
      .filter((item) => item.level === 'N5').map((item) => [item.id, { at:Date.now(), estimated:false, basis:'recorded' }]));
    saveJson(MILESTONES_EARNED_KEY, { ...window.partlyEarnedLedger, earned: { ...window.partlyEarnedLedger.earned, ...full } });
    renderProfileStats();
  `);
  assert.ok(await evaluate("document.querySelector('.profile-milestone-empty-state').textContent.includes('earned every')"));
  await evaluate("saveJson(MILESTONES_EARNED_KEY, window.partlyEarnedLedger)");
  for (const level of ["N4", "N3", "N2", "N1"]) {
    await evaluate(`selectedJlptLevel = '${level}'; renderProfileStats()`);
    assert.equal((await groupIds()).length, 0);
    // The filters sit in the page header, hidden on a level not yet released.
    assert.equal(await evaluate("Boolean(document.querySelector('.profile-milestone-filters:not([hidden])'))"), false);
  }
  await evaluate("selectedJlptLevel = 'N5'; renderProfileStats(); elements.profileMilestonesBack.click()");
  await frame();
  assert.equal(await evaluate("elements.profileTitle.textContent"), "Profile");
  assert.equal(await evaluate("document.activeElement.hasAttribute('data-profile-open-milestones')"), true);
  assert.equal(await evaluate("elements.profileScroll.scrollTop"), 200);
  await evaluate("elements.profileScroll.scrollTop = 0");
  if (process.env.SKOURA_REVIEW_LIVE === "1") {
    win.setSize(1180, 850);
    win.setTitle("Skoura · Profile design review · Sample data");
    win.show();
    return;
  }
  if (output) fs.writeFileSync(path.join(output, "skoura-profile-overview.png"), (await win.webContents.capturePage()).toPNG());
  await evaluate("elements.profileScroll.scrollTop = elements.profileScroll.scrollHeight");
  await frame();
  if (output) fs.writeFileSync(path.join(output, "skoura-profile-activity.png"), (await win.webContents.capturePage()).toPNG());
  await evaluate("elements.profileScroll.scrollTop = 0");
  await evaluate(`document.querySelector('[data-profile-tab=statistics]').click()`);
  await frame();
  assert.equal(await evaluate("document.querySelectorAll('#profileStats .profile-stat-card').length"), 10); // The calendar is on Overview.
  if (output) fs.writeFileSync(path.join(output, "skoura-profile-statistics.png"), (await win.webContents.capturePage()).toPNG());
  await evaluate(`selectedJlptLevel = 'N4'; renderProfileStats();`);
  assert.equal(await evaluate("profileStatsLevel()"), "N4");
  assert.ok(await evaluate("document.querySelector('.profile-unreleased').textContent.includes('not been released')"));
  assert.equal(await evaluate("document.querySelectorAll('#profileStats .profile-stat-card, #profileStats .profile-subject').length"), 0);
  await evaluate(`document.querySelector('.profile-unreleased button').click()`);
  assert.equal(await evaluate("selectedJlptLevel"), "N5");
  await evaluate(`selectProfileTab('overview'); document.querySelector('#profileOverviewTab').focus(); document.querySelector('#profileOverviewTab').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));`);
  assert.equal(await evaluate("profileViewMode"), "statistics");
  assert.equal(await evaluate("document.activeElement.id"), "profileStatisticsTab");
  await evaluate(`selectProfileTab('overview'); applyTheme('dark');`);
  await frame();
  // Hidden Electron windows paint at a lower rate; let shell transitions settle.
  await new Promise(resolve => setTimeout(resolve, 1400));
  if (output) fs.writeFileSync(path.join(output, "skoura-profile-dark.png"), (await win.webContents.capturePage()).toPNG());
  await evaluate("document.querySelector('[data-profile-open-milestones]').click()");
  await frame();
  if (output) fs.writeFileSync(path.join(output, "skoura-profile-milestones-dark.png"), (await win.webContents.capturePage()).toPNG());
  await evaluate("elements.profileMilestonesBack.click()");
  await frame();
  for (const size of [{width:1000,height:760,zoom:1},{width:1180,height:900,zoom:1.4},{width:760,height:900,zoom:1}]) {
    win.setSize(size.width, size.height);
    win.webContents.setZoomFactor(size.zoom);
    await evaluate("applyTheme('light'); renderProfileStats()");
    await frame();
    const spills = await evaluate(`(() => {
      const root = document.querySelector('#profileScroll');
      return {page:root.scrollWidth>root.clientWidth+1, cards:[...document.querySelectorAll('.profile-subject,.profile-journey,.profile-week,.profile-milestones')].filter(node=>node.scrollWidth>node.clientWidth+1).map(node=>node.className)};
    })()`);
    assert.deepEqual(spills, {page:false,cards:[]}, JSON.stringify(size));
    if (output && size.width === 1000) fs.writeFileSync(path.join(output, "skoura-profile-compact.png"), (await win.webContents.capturePage()).toPNG());
    await evaluate("document.querySelector('[data-profile-open-milestones]').click()");
    await frame();
    assert.ok(await evaluate("elements.profileScroll.scrollWidth <= elements.profileScroll.clientWidth + 1 && [...document.querySelectorAll('.profile-milestone-group')].every(node => node.scrollWidth <= node.clientWidth + 1)"), `Milestones overflow: ${JSON.stringify(size)}`);
    const spacing = await milestoneSpacing();
    assert.ok(spacing.gaps.every((gap) => gap >= 19 && gap <= 28), JSON.stringify({ size, spacing }));
    if (size.width === 760) assert.equal(spacing.columns, 1, "Compact Milestones uses one continuous column");
    await evaluate("elements.profileMilestonesBack.click()");
    await frame();
  }
  const retiredBeforeReload = await evaluate("loadJson(MILESTONES_EARNED_KEY).earned['grammar-first-point']");
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  await evaluate("showView('profile')");
  await evaluate("document.querySelector('[data-profile-open-milestones]').click()");
  assert.deepEqual(await evaluate("loadJson(MILESTONES_EARNED_KEY).earned['grammar-first-point']"), retiredBeforeReload);
  assert.ok(await evaluate("document.querySelector('.profile-milestone-history').textContent.includes('First Grammar Point')"));
  assert.equal(await evaluate("document.getElementById('profileMilestone-under-two-seconds')"), null);

  // Use actual per-character saved mastery rather than mocked award counters.
  await evaluate(`(() => {
    const saved = loadJson(MILESTONES_EARNED_KEY);
    delete saved.earned['katakana-complete'];
    saveJson(MILESTONES_EARNED_KEY, saved);
    const mastered = {
      attempts:20, correct:18, recent:'0111111111', totalResponseMs:39980,
      correctDays:['2026-10-01','2026-10-03','2026-10-06','2026-10-08']
    };
    const missing = kanaKey(KATAKANA.at(-1));
    progress = Object.fromEntries(ALL_KANA.filter((kana) => kanaKey(kana) !== missing)
      .map((kana) => [kanaKey(kana), mastered]));
    saveJson(PROGRESS_KEY, progress);
    writeMilestonesEarned();
    renderProfileStats();
  })()`);
  assert.equal(await evaluate("document.querySelector('#profileMilestone-kana-both-scripts').closest('li').querySelector('[role=progressbar]').getAttribute('aria-valuetext')"), "207 of 208");
  assert.ok(await evaluate("loadJson(MILESTONES_EARNED_KEY).earned['kana-katakana-vowels']"));
  assert.ok(await evaluate("loadJson(MILESTONES_EARNED_KEY).earned['kana-katakana-core']"));
  assert.equal(await evaluate("loadJson(MILESTONES_EARNED_KEY).earned['katakana-complete'] ?? null"), null);
  await evaluate(`(() => {
    progress[kanaKey(KATAKANA.at(-1))] = progress['katakana:ア'];
    saveJson(PROGRESS_KEY, progress);
    writeMilestonesEarned();
    renderProfileStats();
  })()`);
  const earnedBoth = await evaluate("loadJson(MILESTONES_EARNED_KEY).earned['kana-both-scripts']");
  assert.ok(earnedBoth?.at, "Mastering the final entry saves Both scripts retained");
  assert.ok(await evaluate("document.querySelector('#profileMilestone-kana-both-scripts').closest('li').classList.contains('is-earned')"));
  await evaluate("delete progress['katakana:ア']; saveJson(PROGRESS_KEY, progress); writeMilestonesEarned()");
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  await evaluate("showView('profile')");
  await evaluate("document.querySelector('[data-profile-open-milestones]').click()");
  assert.deepEqual(await evaluate("loadJson(MILESTONES_EARNED_KEY).earned['kana-both-scripts']"), earnedBoth);
  assert.ok(await evaluate("document.querySelector('#profileMilestone-kana-both-scripts').closest('li').classList.contains('is-earned')"));

  // Vocab milestones follow the Skoura N5 deck: 50 words
  // reach Mature over two weeks, and Profile dates the award from the deck's log.
  await evaluate(`(async () => {
    await showView('vocab');
    const ids = VocabDeckCards.CARDS.slice(0, 60).map((card) => card.wordId);
    const start = Date.now() - 20 * 86400000;
    const log = [];
    ids.forEach((id, index) => log.push({ id, rating: 3, at: start + (index % 10) * 86400000, from: 'new', interval: 0, took: 4000 }));
    ids.slice(0, 50).forEach((id, index) => log.push({ id, rating: 3, at: start + 14 * 86400000 + index * 1000, from: 'review', interval: 25, took: 3000 }));
    const cards = Object.fromEntries(ids.map((id, index) => [id, { state: 'review', interval: index < 50 ? 25 : 4, due: Date.now() + 86400000,
      stability: 25, difficulty: 5, reps: 3, lapses: 0, last: start }]));
    saveJson(VOCAB_SRS_KEY, { version: 1, cards, log });
    flushStudySnapshot();
    await showView('profile');
    document.querySelector('[data-profile-open-milestones]')?.click();
    renderProfileStats();
  })()`);
  const vocabProgress = (id) => evaluate(`document.getElementById('profileMilestone-${id}').closest('li')
    .querySelector('[role=progressbar]')?.getAttribute('aria-valuetext')`);
  assert.ok(await evaluate("loadJson(MILESTONES_EARNED_KEY).earned['vocab-deck-first-card']"));
  // The rule was already being checked against the empty deck earlier in this
  // review, so the award counts as earned now; a first check would take the
  // log's date instead (tests/vocab-milestone-unit.js).
  assert.equal(await evaluate("loadJson(MILESTONES_EARNED_KEY).earned['vocab-mature-50'].basis"), "recorded");
  assert.ok(await evaluate("document.getElementById('profileMilestone-vocab-mature-50').closest('li').classList.contains('is-earned')"));
  assert.equal(await vocabProgress("vocab-mature-100"), "50 of 100");
  assert.equal(await evaluate("document.getElementById('profileMilestone-vocab-retained-10')"), null, "The old Vocab rules are retired");

  await evaluate(`(async () => {
    await showView('kanji');
    setKanjiMode('home');
    const kanji = KanjiHome.course.items.filter((item) => item.type === 'kanji' && item.level === 1);
    const now = Date.now();
    kanjiData.srs = KanjiSrs.emptySrs();
    for (const [index, item] of kanji.slice(0, 18).entries()) {
      const atGate = index === 17;
      kanjiData.srs.items[item.id] = {
        stage: atGate ? 4 : 5, learnedAt: now - 2000,
        knownAt: atGate ? 0 : now - 2000, dueAt: atGate ? now - 1000 : now + 86400000
      };
    }
    saveKanjiData();
    KanjiHome.render();
    document.querySelector('#kanjiHomeStartReviews').click();
    document.querySelector('#kanjiQuizEnd').click();
  })()`);
  assert.equal(await evaluate("loadJson(KANJI_PRACTICE_KEY).srs.firstReviewCompletedAt"), 0);
  await evaluate(`(() => {
    document.querySelector('#kanjiHomeStartReviews').click();
    for (let index = 0; KanjiHome.screen() === 'quiz' && index < 2; index += 1) {
      const question = KanjiHome.question();
      const answers = KanjiSrs.answersFor(KanjiHome.course.byId.get(question.id));
      document.querySelector('#kanjiQuizInput').value = question.ask === 'meaning' ? answers.meanings[0] : answers.readings[0];
      document.querySelector('.kh-quiz-form').requestSubmit();
      document.querySelector('.kh-quiz-form').requestSubmit();
    }
    flushStudySnapshot();
  })()`);
  assert.equal(await evaluate("document.querySelector('#kanjiSummaryTitle')?.textContent"), "Reviews done");
  assert.ok(await evaluate("loadJson(KANJI_PRACTICE_KEY).srs.firstReviewCompletedAt > 0"));
  await evaluate("showView('profile')");
  await evaluate("document.querySelector('[data-profile-open-milestones]')?.click()");
  for (const id of ["kanji-level-1-passed", "kanji-first-review-session"]) {
    assert.ok(await evaluate(`loadJson(MILESTONES_EARNED_KEY).earned['${id}']?.at`));
    assert.ok(await evaluate(`document.getElementById('profileMilestone-${id}').closest('li').classList.contains('is-earned')`));
  }
  const grammarMilestones = await evaluate(`(${verifyGrammarMilestones})()`);
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  const grammarReopened = await evaluate(`(${verifyGrammarMilestones})(${JSON.stringify(grammarMilestones)})`);
  assert.ok(grammarReopened.checks > grammarMilestones.checks);
  await evaluate(`holdStudySnapshots(true);
    [N5_JOURNEY_KEY, MILESTONES_EARNED_KEY, KANA_HISTORY_KEY, VOCAB_PRACTICE_KEY, VOCAB_SRS_KEY,
    KANJI_PRACTICE_KEY, GRAMMAR_PRACTICE_KEY].forEach((key) => localStorage.removeItem(key))`);
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  const journeyChecks = await evaluate(`(${verifyN5Journey})()`);
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  const journeyReopened = await evaluate(`(${verifyN5Journey})(${JSON.stringify(journeyChecks)})`);
  assert.ok(journeyReopened.checks > journeyChecks.checks);
  assert.deepEqual(errors, [], "Renderer errors");
  console.log("Profile design review passed: overview, statistics, level isolation, unreleased state, milestones, keyboard tabs, light/dark, compact and large text.");
  win.destroy();
  app.quit();
}
app.whenReady().then(run).catch(error => { console.error(error.stack || error); app.exit(1); });
if (process.env.SKOURA_REVIEW_LIVE !== "1") setTimeout(() => app.exit(2), 90000).unref();
