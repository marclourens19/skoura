"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");

app.disableHardwareAcceleration();
useIsolatedProfile(app, "milestone-evidence");

async function verifyMilestoneEvidence(phase, checkpoint = {}) {
  const start = new Date(2026, 10, 1, 12).getTime();
  const day = 86400000;
  const realNow = Date.now;
  let checks = checkpoint.checks || 0;
  const check = (condition, label) => {
    if (!condition) throw new Error(label);
    checks++;
  };
  const saved = () => loadJson(MILESTONE_EVIDENCE_KEY, null);
  const facts = () => gatherAchievementFacts().recovery;
  const kanaId = kanaKey(HIRAGANA[0]);
  const weak = { attempts: 5, correct: 2, totalResponseMs: 5000 };
  const mastered = {
    attempts: 20, correct: 18, recent: "1111111111", totalResponseMs: 18000,
    correctDays: ["2026-10-01", "2026-10-05", "2026-10-07", "2026-10-08"]
  };
  const pointId = N5GrammarData.POINTS[0].id;
  const secure = {
    shown: 6, firstPassCorrect: 5, correct: 8, incorrect: 2,
    correctDays: ["2026-10-01", "2026-10-08"]
  };
  try {
    accountability.onboarded = true;
    document.getElementById("routineSetupDialog")?.close();

    if (phase === "legacy") {
      Date.now = () => start;
      check(Object.values(facts()).every((part) => part.collecting), "A fresh profile collects evidence");
      const oldBackup = readBackup(JSON.stringify({
        format: BACKUP_FORMAT, version: 1, data: {
          [PROGRESS_KEY]: { [kanaId]: weak, [kanaKey(HIRAGANA[1])]: mastered },
          [GRAMMAR_PRACTICE_KEY]: { progress: { [pointId]: { lessonRepairDue: true, shown: 3, incorrect: 3 } } }
        }
      }));
      check(!oldBackup.error && !oldBackup.restore[MILESTONE_EVIDENCE_KEY], "An older backup has no fabricated recovery fields");
      check((await applyBackupRestore(oldBackup.restore)).ok, "An older backup restores successfully");
      return { checks };
    }

    if (phase === "interrupt") {
      Date.now = () => start + day;
      writeMilestoneEvidence();
      const baseline = JSON.stringify(saved());
      writeMilestoneEvidence();
      check(JSON.stringify(saved()) === baseline, "Running the migration twice preserves the same baseline");
      const observed = facts();
      check(observed.kana.flagged === 1 && observed.kana.recovered.length === 0, "Mastered Kana without a prior flag gets no recovery");
      check(observed.grammar.flagged === 1 && observed.grammar.recovered.length === 0, "Only the currently weak Grammar point starts collecting");
      saveJson(PROGRESS_KEY, { ...loadJson(PROGRESS_KEY, {}), [kanaId]: mastered });
      saveJson(GRAMMAR_PRACTICE_KEY, { progress: { [pointId]: secure } });
      holdStudySnapshots(true); // The evidence writer cannot run before this reload.
      check(facts().kana.recovered.length === 0, "The earned transition cannot be read before storing the evidence");
      return { checks };
    }

    if (phase === "reconcile") {
      Date.now = () => start + 2 * day;
      flushStudySnapshot();
      check(facts().kana.recovered[0]?.estimated === true && facts().grammar.recovered[0]?.estimated === true,
        "Restart reconciles both saved recoveries without inventing their exact dates");
      await showView("vocab");
      const wordId = vocabFoundations.ALL_WORDS[0].id;
      const word = { correct: 10, incorrect: 1, lastSeenAt: start };
      vocabData.foundation.words[wordId] = word;
      writeMilestoneEvidence();
      const due = Date.now() + 7 * day;
      recordMilestoneVocabAnswer(wordId, due, false, true, word, word);
      recordMilestoneVocabAnswer(wordId, due, true, true, word, word);
      recordMilestoneVocabAnswer(wordId, due + 1, true, false, word, word);
      check(facts().vocab.checked === 1 && facts().vocab.correct === 0, "A repeated or corrected delivery cannot replace the first delayed answer");

      await showView("kanji");
      setKanjiMode("home");
      const item = KanjiHome.course.items.find((row) => row.type === "kanji");
      kanjiData.srs = KanjiSrs.emptySrs();
      kanjiData.srs.items[item.id] = { stage: 5, knownAt: start, dueAt: start, correct: 0, incorrect: 0 };
      saveKanjiData();
      KanjiHome.render();
      document.getElementById("kanjiHomeStartReviews").click();
      const submit = () => document.querySelector(".kh-quiz-form").requestSubmit();
      const answer = (correct) => {
        const question = KanjiHome.question();
        const answers = KanjiSrs.answersFor(item);
        const input = document.getElementById("kanjiQuizInput");
        input.value = question.ask === "meaning" ? (correct ? answers.meanings[0] : "wrong answer") : (correct ? answers.readings[0] : "ぬ");
        submit();
      };
      answer(false);
      submit();
      for (let index = 0; !kanjiData.srs.items[item.id].lapsedAt && index < 4; index++) {
        answer(true);
        if (!kanjiData.srs.items[item.id].lapsedAt) submit();
      }
      check(kanjiData.srs.items[item.id].lapsedAt && facts().kanji.collecting, "Kanji feedback stays tentative while Retype is available");
      document.getElementById("kanjiQuizRetype").click();
      check(!kanjiData.srs.items[item.id].lapsedAt && facts().kanji.collecting, "Retype removes the tentative lapse");
      answer(true);
      submit();
      check(facts().kanji.flagged === 1, "A confirmed review saves the lapse with the new stage");

      recordN5StudySession("grammar", new Date(2026, 10, 14, 12).getTime(), 1);
      recordN5StudySession("vocab", new Date(2026, 10, 28, 12).getTime(), 1);
      check(facts().journey.lastDate === "2026-11-28" && Boolean(facts().journey.returnedOn), "N5 return and its previous study day are saved together");
      flushStudySnapshot();
      const trackedIds = MilestoneCatalogue.entries.filter((entry) => entry.readiness === "track" && entry.status === "released").map((entry) => entry.id);
      check(trackedIds.every((id) => !loadJson(MILESTONES_EARNED_KEY, {}).earned?.[id]), "Partial and future-dated evidence do not earn awards");
      const backup = readBackup(JSON.stringify(await buildBackup()));
      check(Boolean(backup.restore[MILESTONE_EVIDENCE_KEY] && backup.restore[N5_JOURNEY_KEY] && backup.restore[KANJI_PRACTICE_KEY]), "The backup carries all three evidence sources");
      const expected = JSON.stringify(facts());
      check((await applyBackupRestore(backup.restore)).ok, "A new backup restores successfully");
      return { checks, expected };
    }

    const replayDay = start + 30 * day;
    Date.now = () => replayDay;
    check(JSON.stringify(facts()) === checkpoint.expected, "The new backup and restart preserve every evidence source");
    holdStudySnapshots(true);
    await showView("vocab");
    const recovery = MilestoneEvidence.normalise(saved());
    const trackedIds = MilestoneCatalogue.entries.filter((entry) => entry.readiness === "track" && entry.status === "released").map((entry) => entry.id);
    for (const [section, ids] of [
      ["kana", HIRAGANA.slice(0, 5).map(kanaKey)],
      ["grammar", N5GrammarData.POINTS.slice(0, 5).map(({ id }) => id)]
    ]) {
      for (const id of ids) {
        MilestoneEvidence.observeRecovery(recovery, section, id, { flagged: true, at: start + 2 * day });
        MilestoneEvidence.observeRecovery(recovery, section, id, { recovered: true, at: start + 10 * day });
      }
    }
    const words = vocabFoundations.ALL_WORDS.slice(1, 25).map(({ id }) => id);
    MilestoneEvidence.seedStrongWords(recovery, words, start + 2 * day);
    words.forEach((id, index) => MilestoneEvidence.observeWord(recovery, {
      id, at: start + 11 * day, correct: index > 0, firstPass: true, beforeStrong: true, afterStrong: true
    }));
    saveJson(MILESTONE_EVIDENCE_KEY, recovery);
    const kanjiRecord = loadJson(KANJI_PRACTICE_KEY, null);
    const srs = savedKanjiSrs(kanjiRecord);
    const lapsed = Object.entries(srs.items).find(([, row]) => row.lapsedAt)[0];
    KanjiSrs.reviewItem(srs, lapsed, 0, start + 11 * day);
    KanjiSrs.reviewItem(srs, lapsed, 0, start + 13 * day);
    saveJson(KANJI_PRACTICE_KEY, { ...kanjiRecord, srs });
    check(trackedIds.every((id) => !profileMilestoneState("N5").items.find((row) => row.id === id)?.earned),
      "The UI waits for the recovery ledger before showing the awards as earned");
    holdStudySnapshots(false);
    await showView("profile");
    openProfileMilestones();
    const earned = loadJson(MILESTONES_EARNED_KEY, {}).earned;
    check(trackedIds.every((id) => earned[id]?.basis === "recovery-evidence"), "Reopening Profile records all five awards from saved evidence");
    check(trackedIds.every((id) => document.getElementById(`profileMilestone-${id}`)?.closest("li").classList.contains("is-earned")),
      "All five recovery milestones appear as earned in N5");
    check(earned["kana-focus-recovery"].estimated && earned["n5-returned-to-study"].dateKey === "2026-11-28",
      "Estimated recoveries and the established local return date are preserved");
    selectedJlptLevel = "N4";
    renderProfileStats();
    check(trackedIds.every((id) => !document.getElementById(`profileMilestone-${id}`)), "Recovery milestones never appear in N4");
    return { checks };
  } finally {
    Date.now = realNow;
  }
}

async function run() {
  const win = new BrowserWindow({ show: false, webPreferences: { contextIsolation: true, backgroundThrottling: false } });
  let checkpoint;
  for (const phase of ["legacy", "interrupt", "reconcile", "restored"]) {
    await win.loadFile(path.resolve(__dirname, "../src/index.html"));
    checkpoint = await win.webContents.executeJavaScript(
      `(${verifyMilestoneEvidence})(${JSON.stringify(phase)}, ${JSON.stringify(checkpoint)})`
    );
  }
  assert.equal(checkpoint.checks, 22);
  console.log("Milestone evidence, restart and backup checks passed.");
  win.destroy();
  app.quit();
}

app.whenReady().then(run).catch((error) => { console.error(error); app.exit(1); });
setTimeout(() => app.exit(2), 90000).unref();
