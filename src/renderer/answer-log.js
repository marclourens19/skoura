// Sends every answer in Kana, Vocab, Kanji and Grammar to the answer log
// (src/main/study-log.js). Answers wait here and go in batches a few seconds
// apart, so answering never waits on the file. The last batch goes as the
// window closes. Outside the desktop app (previews, tests in a browser) there
// is no log and answers are dropped.
//
// Each section calls logStudyAnswer with { section, item, ok, ms, mode } and,
// where it has them, { stageFrom, stageTo } (a Kanji review) or { given }
// (what was typed for a wrong answer). The level is the section's
// (jlpt-level.js) and the time is now.

const ANSWER_LOG_DELAY_MS = 5000;
const ANSWER_LOG_BATCH = 200;
let answerLogQueue = [];
let answerLogTimer = null;

function answerLogAvailable() {
  return typeof window.desktop?.logAnswers === "function";
}

function logStudyAnswer({ section, item, ok, ms = 0, mode = "answer", stageFrom = null, stageTo = null, given = "" } = {}) {
  if (!answerLogAvailable() || persistenceSuspended) return;
  const level = JlptLevel.sectionLevel(section);
  if (!level || !item) return;
  answerLogQueue.push({
    at: Date.now(),
    section,
    level,
    item: String(item),
    ok: ok === true,
    ms: Math.max(0, Math.round(Number(ms) || 0)),
    mode: String(mode || "answer"),
    stageFrom,
    stageTo,
    given: ok === true ? "" : String(given || "")
  });
  if (answerLogQueue.length >= ANSWER_LOG_BATCH) {
    flushAnswerLog();
    return;
  }
  if (answerLogTimer === null) answerLogTimer = window.setTimeout(flushAnswerLog, ANSWER_LOG_DELAY_MS);
}

// Sends what is waiting. A batch that could not reach the main process is
// kept and tried again with the next one, up to one batch's worth. A batch the
// main process answered but could not store (no log file) is dropped, so the
// queue never grows.
async function flushAnswerLog() {
  clearTimeout(answerLogTimer);
  answerLogTimer = null;
  if (!answerLogQueue.length || !answerLogAvailable()) return;
  const batch = answerLogQueue.splice(0, ANSWER_LOG_BATCH);
  try {
    await window.desktop.logAnswers(batch);
  } catch {
    answerLogQueue = [...batch, ...answerLogQueue].slice(-ANSWER_LOG_BATCH);
  }
  if (answerLogQueue.length && answerLogTimer === null) {
    answerLogTimer = window.setTimeout(flushAnswerLog, ANSWER_LOG_DELAY_MS);
  }
}

window.addEventListener("pagehide", () => {
  if (!answerLogQueue.length || typeof window.desktop?.logAnswersOnClose !== "function" || persistenceSuspended) return;
  window.desktop.logAnswersOnClose(answerLogQueue.splice(0, ANSWER_LOG_BATCH));
});
