"use strict";
// The Exam page: the N5 practice test, shaped like the JLPT N5. The home
// lists the three sections and the practice tests; a section opens on a
// booklet cover, the paper and the answer sheet stay in step, number keys
// mark the question in hand, the section stops when time is up, and the
// Score Report and review follow. Practice results are saved.
const assert = require("assert"), path = require("path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "exam");
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1366, height: 900, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  await win.loadURL(`file://${path.resolve(__dirname, "../src/index.html").replace(/\\/g, "/")}?view=dashboard`);
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };

  await js(`
    window.tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    window.waitFor = async (test) => { for (let i = 0; i < 400; i += 1) { if (test()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    document.querySelector("#examNav").click();
    return waitFor(() => document.querySelector(".exam-test-card"));
  `);

  // Home: a card per practice test, the locked certification exam, and the course it needs.
  check(await js(`return document.querySelector("#examHomeTab").getAttribute("aria-selected") === "true" && document.querySelectorAll(".exam-test-card").length === 3;`), "Home opens first, a card for each practice test");
  check(await js(`return document.querySelector(".exam-certification").classList.contains("is-locked") && !document.querySelector("#examCertificationAction") && document.querySelectorAll(".exam-certification-part").length === 4;`), "the certification exam is locked until the course is finished, with the course under the tests");
  check(await js(`return document.querySelector(".exam-disclaimer").textContent.includes("not affiliated");`), "the page says it is not the JLPT");

  // About the test: the three sections with their times, and the pass marks.
  await js(`document.querySelector("#examAboutTab").click(); await tick(); return true;`);
  check(await js(`return [...document.querySelectorAll(".exam-format-facts")].map((n) => n.textContent).join("|") === "20 min · 21 questions|40 min · 22 questions|30 min · 24 questions";`), "About shows the official times and counts");
  check(await js(`return document.querySelector(".exam-intro-pass").textContent.includes("80 of 180");`), "About gives the pass marks");
  check(await js(`return !document.querySelector("#examResultsTab") && document.querySelector("#examAboutTab").textContent === "About" && document.querySelector("#examAboutTitle").textContent === "Practice tests and the SJP-5 exam" && [...document.querySelectorAll("#examView .exam-about-card .kh-card-title")].map((n) => n.textContent).join("|") === "Practice tests|The SJP-5 exam|Marking";`), "the tabs are Home and About, and About is set out as Profile is");
  await js(`document.querySelector("#examHomeTab").click(); await tick(); return true;`);

  // A practice test's page: the full test and each section, with Home in the header.
  await js(`document.querySelector('[data-exam-open="practice-1"]').click(); await tick(); return true;`);
  check(await js(`return document.querySelector("#examSubpageTitle").textContent === "Practice test 1" && !document.querySelector("#examHeaderBack").hidden;`), "a test opens its page, with Home in the header");
  check(await js(`return [...document.querySelectorAll(".exam-test-row [data-section]")].map((n) => n.dataset.section).join("|") === "vocabulary|grammar-reading|listening";`), "practice test 1 has a row for each section");
  check(await js(`return !document.querySelector('[data-exam-start="practice-1:full"]').disabled;`), "the full test opens once every section is written");
  check(await js(`return Boolean(document.querySelector('[data-exam-start="practice-1:vocabulary"]'));`), "the vocabulary section can be practised");

  // The cover.
  await js(`document.querySelector('[data-exam-start="practice-1:vocabulary"]').click(); await tick(); return true;`);
  check(await js(`return document.querySelector(".desktop-shell").classList.contains("is-focus-practice");`), "a sitting takes the whole window");
  check(await js(`return document.querySelector(".n5-exam-cover-level").textContent === "N5" && document.querySelector(".n5-exam-cover-time").textContent === "（２０ぷん）";`), "the cover shows N5 and the section's time");
  check(await js(`return document.querySelectorAll(".n5-exam-notes-list li").length === 4 && document.querySelector(".n5-exam-notes-list li:last-child .n5-exam-note-en").textContent === "Skoura Notes is closed until the test ends.";`), "the cover has its notes, the last that Skoura Notes is closed");

  // The paper: no furigana, every question, and an answer sheet to match.
  await js(`document.querySelector("#n5ExamBegin").click(); await tick(); return true;`);
  check(await js(`return !document.documentElement.classList.contains("is-exam-guarded") && document.querySelector(".exam-guard-cover").hidden;`), "a practice test has no screenshot guard: only the certification exam does");
  check(await js(`return document.querySelectorAll(".n5-exam-question").length === 21 && document.querySelectorAll(".n5-exam-sheet-row").length === 21 && document.querySelectorAll(".n5-exam-bubble").length === 84;`), "21 questions and 21 answer-sheet rows of four bubbles");
  check(await js(`return document.querySelectorAll(".n5-exam-booklet rt").length === 0;`), "the vocabulary paper has no furigana");
  check(await js(`return document.querySelector("#n5ExamQ1 .n5-exam-underline").textContent === "白い";`), "the tested word is underlined");
  check(await js(`return [...document.querySelectorAll(".n5-exam-mondai-head")].map((n) => n.textContent).join("|") === "もんだい 1|もんだい 2|もんだい 3|もんだい 4";`), "the paper has もんだい 1 to 4");
  check(await js(`return document.querySelector("#n5ExamTime").textContent === "20:00" || document.querySelector("#n5ExamTime").textContent === "19:59";`), "the clock starts at 20 minutes");

  // Marking on the paper fills the bubble, and a bubble marks the paper.
  check(await js(`
    document.querySelector('#n5ExamQ1 .n5-exam-choice[data-answer-index="0"]').click(); await tick();
    const bubble = document.querySelector('.n5-exam-sheet-row[data-key="vocabulary:p1-v01"] .n5-exam-bubble[data-answer-index="0"]');
    return bubble.classList.contains("is-marked") && bubble.getAttribute("aria-checked") === "true";
  `), "a choice on the paper fills its bubble");
  check(await js(`
    document.querySelector('.n5-exam-sheet-row[data-key="vocabulary:p1-v02"] .n5-exam-bubble[data-answer-index="1"]').click(); await tick();
    return document.querySelector('#n5ExamQ2 .n5-exam-choice[data-answer-index="1"]').classList.contains("is-marked") && document.querySelector("#n5ExamCount").textContent === "2 / 21 marked";
  `), "a bubble marks the paper, and the sheet counts it");
  check(await js(`
    const choice = document.querySelector('#n5ExamQ3 .n5-exam-choice');
    choice.dispatchEvent(new KeyboardEvent("keydown", { key: "3", bubbles: true })); await tick();
    return document.querySelector('#n5ExamQ3 .is-marked')?.dataset.answerIndex === "2" && document.querySelector(".n5-exam-question.is-current").id === "n5ExamQ4";
  `), "a number key marks the question in hand and moves on");

  // Finishing asks first, then the section stops.
  await js(`document.querySelector("#n5ExamFinish").click(); await tick(); return true;`);
  check(await js(`return document.querySelector("#n5ExamConfirmText").textContent.startsWith("18 questions not marked");`), "finishing early says what is unmarked");
  await js(`document.querySelector("#n5ExamKeepGoing").click(); await tick(); return true;`);
  check(await js(`return !document.querySelector(".n5-exam-overlay");`), "keep going returns to the paper");
  await js(`document.querySelector("#n5ExamFinish").click(); await tick(); document.querySelector("#n5ExamConfirmFinish").click(); await tick(); return true;`);
  check(await js(`return document.querySelector(".n5-exam-stop-title").textContent === "おわりです。";`), "a finished section stops");

  // The Score Report for a section: right answers and the reference grade.
  await js(`document.querySelector("#n5ExamNext").click(); await tick(); return true;`);
  check(await js(`return document.querySelector(".n5-exam-section-score").textContent === "3 / 21 correct";`), "the report counts right answers");
  check(await js(`return document.querySelector(".n5-exam-grade").textContent === "C";`), "3 of 21 is reference grade C");
  check(await js(`const saved = JSON.parse(localStorage.getItem(N5_EXAM_KEY)); return saved.attempts.length === 1 && saved.attempts[0].rows.length === 21 && saved.attempts[0].kind === "vocabulary";`), "the attempt is saved");
  await js(`document.querySelector("#n5ExamReview").click(); await tick(); return true;`);
  check(await js(`return document.querySelectorAll(".n5-exam-review-item").length === 21 && document.querySelectorAll(".n5-exam-review-item.is-right").length === 3 && document.querySelectorAll(".n5-exam-review rt").length > 0;`), "the review shows every question, with furigana");
  await js(`document.querySelector("#n5ExamReviewBack").click(); await tick(); document.querySelector("#n5ExamDone").click(); await tick(); return true;`);
  check(await js(`return !document.querySelector(".desktop-shell").classList.contains("is-focus-practice") && document.querySelector('[data-exam-start="practice-1:vocabulary"]').getAttribute("aria-label").includes("Last: 3 / 21");`), "back home, the sidebar returns and the last result shows");

  // Time running out stops the section with やめて ください.
  await js(`
    document.querySelector('[data-exam-start="practice-1:vocabulary"]').click(); await tick();
    document.querySelector("#n5ExamBegin").click(); await tick();
    const realNow = Date.now;
    Date.now = () => realNow() + 21 * 60 * 1000;
    await waitFor(() => document.querySelector(".n5-exam-stop-title"));
    Date.now = realNow;
    return true;
  `);
  check(await js(`return document.querySelector(".n5-exam-stop-title").textContent === "やめて ください。";`), "time up stops the section");
  await js(`document.querySelector("#n5ExamNext").click(); await tick(); document.querySelector("#n5ExamDone").click(); await tick(); return true;`);
  check(await js(`return JSON.parse(localStorage.getItem(N5_EXAM_KEY)).attempts.length === 2;`), "a timed-out section is still marked and saved");

  // Grammar and reading: furigana, the ★ blanks, a text with boxed gaps
  // numbered 14 to 17, the reading texts and a menu, all in paper order.
  await js(`document.querySelector('[data-exam-start="practice-1:grammar-reading"]').click(); await tick(); return true;`);
  check(await js(`
    const cover = document.querySelector(".n5-exam-cover").getBoundingClientRect();
    const stage = document.querySelector(".n5-exam-stage").getBoundingClientRect();
    return Math.abs((cover.top - stage.top) - (stage.bottom - cover.bottom)) < 40 && document.querySelector(".n5-exam-cover-time").textContent === "（４０ぷん）";
  `), "the cover sits in the middle of the window");
  await js(`document.querySelector("#n5ExamBegin").click(); await tick(); return true;`);
  check(await js(`return document.querySelectorAll(".n5-exam-question").length === 22 && document.querySelectorAll(".n5-exam-sheet-row").length === 22;`), "22 grammar and reading questions on the paper and the sheet");
  check(await js(`return document.querySelectorAll(".n5-exam-booklet rt").length > 100;`), "the grammar and reading paper has furigana");
  check(await js(`return [...document.querySelectorAll("#n5ExamQ10 .n5-exam-blank-line")].map((n) => n.textContent).join(",") === ",,★,";`), "a ★ question has four blanks with the star third");
  check(await js(`return [...document.querySelectorAll(".n5-exam-text .n5-exam-gap")].map((n) => n.textContent).join(",") === "14,15,16,17" && [...document.querySelectorAll('[data-mondai="text-grammar"] .n5-exam-instruction .n5-exam-gap')].map((n) => n.textContent).join(",") === "14,17";`), "the text's gaps are boxed 14 to 17, as its instruction says");
  check(await js(`return document.querySelectorAll(".n5-exam-material-table tbody tr").length === 4 && Boolean(document.querySelector(".n5-exam-material-note"));`), "the information question shows its menu");
  check(await js(`return [...document.querySelectorAll(".n5-exam-mondai-head")].map((n) => n.textContent).join("|") === "もんだい 1|もんだい 2|もんだい 3|もんだい 4|もんだい 5|もんだい 6";`), "the paper has もんだい 1 to 6");
  // Skoura's scroll bars, not the system's.
  check(await js(`
    const booklet = document.querySelector("#n5ExamBooklet");
    const frame = booklet.closest(".exam-scroll-frame");
    // Hidden test windows paint about once a second; the bar shows once measured.
    await waitFor(() => !frame.querySelector(".exam-scrollbar").hidden);
    return getComputedStyle(booklet).scrollbarWidth === "none" && !frame.querySelector(".exam-scrollbar").hidden && frame.querySelector(".exam-scrollbar").getAttribute("role") === "scrollbar";
  `), "the paper scrolls with Skoura's scroll bar");
  check(await js(`
    const sheet = document.querySelector(".n5-exam-answer-sheet");
    return getComputedStyle(sheet).scrollbarWidth === "none" && Boolean(sheet.closest(".exam-scroll-frame").querySelector(".exam-scrollbar"));
  `), "the answer sheet scrolls with Skoura's scroll bar");
  check(await js(`
    const items = N5ExamEngine.sectionItems(N5ExamData.PAPERS[0], "grammar-reading");
    items.forEach((item) => document.querySelector("#n5ExamQ" + item.number + ' .n5-exam-choice[data-answer-index="' + item.answer + '"]').click());
    await tick();
    document.querySelector("#n5ExamFinish").click(); await tick();
    document.querySelector("#n5ExamConfirmFinish").click(); await tick();
    document.querySelector("#n5ExamNext").click(); await tick();
    return document.querySelector(".n5-exam-section-score").textContent === "22 / 22 correct" && [...document.querySelectorAll(".n5-exam-grade")].map((n) => n.textContent).join(",") === "–,A,A";
  `), "all right is 22 of 22, grade Ａ for grammar and reading");
  check(await js(`
    document.querySelector("#n5ExamReview").click(); await tick();
    return document.querySelectorAll(".n5-exam-review-item").length === 22 && document.querySelectorAll(".n5-exam-review .n5-exam-text").length === 5 && document.querySelector(".n5-exam-review-item .n5-exam-sentence") !== null;
  `), "the review shows every question, each text once");
  await js(`document.querySelector("#n5ExamReviewBack").click(); await tick(); document.querySelector("#n5ExamDone").click(); await tick(); return true;`);

  // Listening plays clips made ahead with VOICEVOX (npm run exam-audio), so
  // it needs no live voice: test windows have none, and it still begins.
  check(await js(`
    document.querySelector('[data-exam-start="practice-1:listening"]').click(); await tick();
    return !document.querySelector("#n5ExamBegin").disabled && Boolean(document.querySelector("#n5ExamSoundCheck")) && document.querySelector(".n5-exam-sound-note").textContent.includes("雨晴はう") && !document.querySelector(".n5-exam-cover-warning");
  `), "with its clips made ahead, listening begins without a live voice, with a sound check and the voice credits");
  check(await js(`
    const key = N5ExamEngine.clipKey(N5ExamEngine.SOUND_CHECK.voice, N5ExamEngine.SOUND_CHECK.say);
    const audio = new Audio("../" + N5ExamAudio.FOLDER + "/" + key + ".ogg");
    await new Promise((resolve) => { audio.addEventListener("loadedmetadata", resolve, { once: true }); audio.addEventListener("error", resolve, { once: true }); audio.load(); });
    return Math.abs(audio.duration - N5ExamAudio.CLIPS[key]) < 0.1;
  `), "a clip loads in the app, as long as the manifest says");
  // A stand-in for the clips records each line, its voice and its part, and
  // the pauses play 200 times faster.
  await js(`
    document.querySelector("#n5ExamLeave").click(); await tick();
    window.__said = [];
    rendererControllers.get("exam").setClipPlayerForTests((step, done) => {
      __said.push([step.voice, step.say, step.part]);
      if (step.part === "talk" && !window.__talkSnap) {
        const now = document.querySelector(".n5-exam-question.is-current");
        window.__talkSnap = { part: now.querySelector(".n5-exam-part.is-now")?.textContent, done: now.querySelectorAll(".n5-exam-part.is-done").length, who: now.querySelector(".n5-exam-speaking-who").textContent, shown: !now.querySelector(".n5-exam-speaking").hidden };
      }
      setTimeout(done, 1);
    });
    rendererControllers.get("exam").setPaceForTests(0.005);
    document.querySelector('[data-exam-start="practice-1:listening"]').click(); await tick();
    return true;
  `);
  await js(`document.querySelector("#n5ExamSoundCheck").click(); await waitFor(() => __said.length); __said.length = 0; document.querySelector("#n5ExamBegin").click(); await tick(); return true;`);
  check(await js(`return document.querySelectorAll(".n5-exam-question.is-listening").length === 24 && document.querySelectorAll(".n5-exam-sheet-row").length === 24 && document.querySelectorAll(".is-expression .n5-exam-picture-frame").length === 5 && document.querySelectorAll(".n5-exam-memo").length === 6 && document.querySelectorAll(".is-response .n5-exam-choice").length === 18;`), "24 listening questions: pictures for もんだい３, a memo space for もんだい４, three spoken choices");
  check(await js(`return !document.querySelector("#n5ExamTime") && Boolean(document.querySelector("#n5ExamListenStatus"));`), "listening has no clock: the audio sets the pace");
  // Answer each question while it plays; the one before it closes.
  const listened = await js(`
    const items = N5ExamEngine.sectionItems(N5ExamData.PAPERS[0], "listening");
    const answered = new Set();
    let closedChecked = false;
    for (let guard = 0; guard < 4000 && !document.querySelector(".n5-exam-stop-title"); guard += 1) {
      const playing = document.querySelector(".n5-exam-question.is-listening.is-current");
      const item = playing && items.find((entry) => entry.key === playing.dataset.key);
      if (item && !answered.has(item.key)) {
        answered.add(item.key);
        playing.querySelector('.n5-exam-choice[data-answer-index="' + item.answer + '"]').click();
        if (answered.size === 3 && !closedChecked) {
          const first = document.querySelector('.n5-exam-question[data-key="' + items[0].key + '"]');
          closedChecked = first.classList.contains("is-closed") && first.querySelector(".n5-exam-choice").disabled;
          first.querySelector('.n5-exam-choice[data-answer-index="3"]').click();
        }
      }
      await new Promise((r) => setTimeout(r, 5));
    }
    return { answered: answered.size, closedChecked, stopped: document.querySelector(".n5-exam-stop-title")?.textContent };
  `);
  check(listened.answered === 24 && listened.stopped === "おわりです。", `the audio plays every question, then the section ends (${JSON.stringify(listened)})`);
  check(listened.closedChecked, "a question the audio has passed is closed");
  check(await js(`return JSON.stringify(window.__talkSnap);`) === JSON.stringify({ part: "Conversation", done: 1, who: "Woman", shown: true }), "the playing question shows its parts, the one playing now, and who is speaking");
  check(await js(`
    const said = __said.map(([, text]) => text);
    const voices = new Set(__said.map(([voice]) => voice));
    return said[0] === "もんだい１" && said.includes("いちばん") && said.includes("しがつようかです。") && said.includes("ただいま。") && ["female3", "female", "male", "male2"].every((voice) => voices.has(voice));
  `), "the narrator reads the headings, every line is said by its reading in its own voice");
  check(await js(`document.querySelector("#n5ExamNext").click(); await tick(); return document.querySelector(".n5-exam-section-score").textContent === "24 / 24 correct";`), "every listening answer was marked, the closed one unchanged");
  check(await js(`
    document.querySelector("#n5ExamReview").click(); await tick();
    const before = __said.length;
    document.querySelector(".n5-exam-review-listen").click();
    await waitFor(() => __said.length > before + 3);
    return document.querySelectorAll(".n5-exam-script").length === 24 && document.querySelectorAll(".n5-exam-review-listen").length === 24 && __said.length > before + 3;
  `), "the review shows each script and plays it again");
  await js(`document.querySelector("#n5ExamReviewBack").click(); await tick(); document.querySelector("#n5ExamDone").click(); await tick(); return true;`);

  // The full test: three sections in order, then the Score Report in points.
  const full = await js(`
    document.querySelector('[data-exam-start="practice-1:full"]').click(); await tick();
    const answerAll = async (sectionId) => {
      for (const item of N5ExamEngine.sectionItems(N5ExamData.PAPERS[0], sectionId)) {
        const node = document.querySelector('.n5-exam-question[data-key="' + item.key + '"]');
        node.querySelector('.n5-exam-choice[data-answer-index="' + item.answer + '"]').click();
      }
      await tick();
      document.querySelector("#n5ExamFinish").click(); await tick();
      document.querySelector("#n5ExamConfirmFinish").click(); await tick();
    };
    const covers = [];
    covers.push(document.querySelector(".n5-exam-cover-where").textContent);
    document.querySelector("#n5ExamBegin").click(); await tick();
    await answerAll("vocabulary");
    document.querySelector("#n5ExamNext").click(); await tick();
    covers.push(document.querySelector(".n5-exam-cover-where").textContent);
    document.querySelector("#n5ExamBegin").click(); await tick();
    await answerAll("grammar-reading");
    document.querySelector("#n5ExamNext").click(); await tick();
    covers.push(document.querySelector(".n5-exam-cover-where").textContent);
    document.querySelector("#n5ExamBegin").click(); await tick();
    const items = N5ExamEngine.sectionItems(N5ExamData.PAPERS[0], "listening");
    for (let guard = 0; guard < 4000 && !document.querySelector(".n5-exam-stop-title"); guard += 1) {
      const playing = document.querySelector(".n5-exam-question.is-listening.is-current");
      const item = playing && items.find((entry) => entry.key === playing.dataset.key);
      const choice = item && playing.querySelector('.n5-exam-choice[data-answer-index="' + item.answer + '"]');
      if (choice && !choice.classList.contains("is-marked")) choice.click();
      await new Promise((r) => setTimeout(r, 5));
    }
    document.querySelector("#n5ExamNext").click(); await tick();
    return {
      covers,
      scores: [...document.querySelectorAll(".n5-exam-score-value strong")].map((n) => n.textContent),
      verdict: document.querySelector(".n5-exam-verdict-en")?.textContent,
      cefr: document.querySelector(".n5-exam-cefr")?.textContent,
      grades: [...document.querySelectorAll(".n5-exam-grade")].map((n) => n.textContent).join(",")
    };
  `);
  check(full.covers.join("|").includes("Section 1 of 3") && full.covers[2].includes("Section 3 of 3"), "the full test runs the three sections in order");
  check(full.scores.join(",") === "120,60,180" && full.verdict === "Passed with distinction" && full.cefr.startsWith("CEFR A1") && full.grades === "A,A,A", `a perfect full test scores 120, 60 and 180 with distinction (${JSON.stringify(full)})`);
  check(await js(`document.querySelector("#n5ExamDone").click(); await tick(); return document.querySelector('[data-exam-start="practice-1:full"]').closest(".exam-test-row").textContent.includes("Last: 180 / 180 · Passed");`), "the home shows the full test's last score");

  // Ending with no answers leaves at once; leaving the view ends a sitting.
  await js(`document.querySelector('[data-exam-start="practice-1:vocabulary"]').click(); await tick(); document.querySelector("#n5ExamBegin").click(); await tick(); document.querySelector("#n5ExamEnd").click(); await tick(); return true;`);
  check(await js(`return !document.querySelector(".desktop-shell").classList.contains("is-focus-practice");`), "ending an empty sitting just leaves");

  assert.deepEqual(errors, [], "no console errors");
  console.log(`Exam e2e passed (${checks} checks)`);
  app.quit();
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
