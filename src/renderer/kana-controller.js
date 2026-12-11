// Kana controller: elements are bound in the shared DOM registry; this file owns Kana events, rendering, and session lifecycle.
// Kana follows the shared focus practice structure (renderer/focus-practice.js):
// Set up (kana to practise) -> Practise (one huge kana, one answer) -> Summary.
let masteryScript = selectedScript === "katakana" ? "katakana" : "hiragana";
let masteryCategory = "basic";
// The round in progress: which kana it covers, how long it runs, and what was
// missed. Null on the setup screen.
let kanaRound = null;
// Announced together with the next prompt, so "Correct" and the new kana do
// not overwrite each other in the live region.
let kanaPendingAnnouncement = "";
// Where the card on screen stands: "open" until its first answer, "missed"
// while the learner works out the right answer, "confirm" when a correct
// answer waits for Enter (the "Press Enter" setting).
let kanaCardState = "open";

const KANA_GROUPS = [
  { category: "basic", title: "Main" },
  { category: "dakuten", title: "Dakuten and handakuten" },
  { category: "combinations", title: "Combinations" }
];
const KANA_ROWS = {
  hiragana: kanaData.kanaRows("hiragana"),
  katakana: kanaData.kanaRows("katakana")
};
const KANA_ROUND_LENGTHS = ["endless", "all", "10", "20", "50"];

const kanaFocus = FocusPractice.create({
  name: "kana",
  view: "kana",
  root: elements.kanaView,
  carry: [elements.taskCountdown],
  onLeaveRound: endKanaRound,
  onStateChange: handleKanaStateChange,
  onSummaryEscape: () => elements.kanaSummaryDone.click()
});
const kanaSettingsPopover = FocusPractice.bindPopover(elements.kanaSettingsButton, elements.kanaSettingsPanel);

function activeKanaScripts() {
  return selectedScript === "both" ? ["hiragana", "katakana"] : [selectedScript];
}

function getPool() {
  return ALL_KANA.filter((item) =>
    selectedKeys.has(kanaKey(item)) &&
    (selectedScript === "both" || item.script === selectedScript)
  );
}

// The kana a round asks about: the selection when the round started (the
// setup can't change mid-round, but the saved selection still supplies
// distractors for choice questions).
function roundPool() {
  if (!kanaRound) return [];
  return ALL_KANA.filter((kana) => kanaRound.keys.has(kanaKey(kana)));
}

function pressEnterToContinue() {
  return elements.kanaPressEnter.checked;
}

function stopAudio() {
  clearTimeout(audioPlaybackTimer);
  audioPlaybackTimer = null;
  window.JapaneseVoice?.stop();
}

// Kana are spoken as katakana. Alone, hiragana は and へ read as the particles
// "wa" and "e"; every katakana reads as its own sound, in VOICEVOX and in the
// system voices alike.
//
// Each kana is a pre-made VOICEVOX clip (scripts/build-speech-audio.js): a
// quick, clear syllable, brought up to speaking level, always in 玄野武宏's
// voice, whichever voice Settings → Reading & audio has (四国めたん
// breathes some kana said alone). VOICEVOX used to say
// a single sound faintly (src/main/voicevox.js voiceSingleKana), so Kana
// used Windows' own voice before. A kana without a clip is
// said with Windows' Japanese voice where there is one (system), and
// VOICEVOX live otherwise.
const KANA_SPEECH_RATE = 0.9;
const KANA_VOICE = "male";
const KANA_SPEECH = { rate: KANA_SPEECH_RATE, voice: KANA_VOICE, system: true };

// Once Listen to kana is chosen (or the page opens with it chosen), the
// round's clips load, so the first sound plays at once.
function warmKanaVoice(kana = getPool()) {
  if (selectedDirection !== "audio-kana") return;
  window.JapaneseVoice?.prefetch(kana.map((item) => spokenKana(item.character)), { rate: KANA_SPEECH_RATE, voice: KANA_VOICE });
}
function spokenKana(character) {
  return String(character).replace(/[ぁ-ゖ]/gu, (letter) => String.fromCharCode(letter.charCodeAt(0) + 0x60));
}

function startPromptTiming(reset = false) {
  if (reset) promptElapsedMs = 0;
  promptStartedAt = performance.now();
  promptTimingActive = true;
}

function pausePromptTiming() {
  if (!promptTimingActive) return;
  promptElapsedMs += performance.now() - promptStartedAt;
  promptTimingActive = false;
}

function resumePromptTiming() {
  if (!currentKana || answered || promptTimingActive || elements.kanaView.hidden) return;
  if (kanaFocus.state !== "practice") return;
  promptStartedAt = performance.now();
  promptTimingActive = true;
}

function currentResponseTime() {
  pausePromptTiming();
  return Math.max(100, promptElapsedMs);
}

function suspendPractice() {
  stopAudio();
  pausePromptTiming();
}

function adaptiveWeight(kana) {
  const item = progress[kanaKey(kana)];
  if (!item?.attempts) return 2;

  const errorRate = 1 - (item.correct / item.attempts);
  const averageMs = (item.totalResponseMs || 0) / item.attempts;
  const slowBonus = Math.min(averageMs / 4000, 2);
  const confusionCount = Object.values(item.confusions || {}).reduce((total, count) => total + count, 0);
  return 0.6 + (errorRate * 4) + slowBonus + Math.min(confusionCount * 0.3, 2);
}

function weightedKana(candidates) {
  const weighted = candidates.map((kana) => ({ kana, weight: adaptiveWeight(kana) }));
  const totalWeight = weighted.reduce((total, item) => total + item.weight, 0);
  let target = Math.random() * totalWeight;
  for (const item of weighted) {
    target -= item.weight;
    if (target <= 0) return item.kana;
  }
  return weighted[weighted.length - 1].kana;
}

function queueRetry(key, delay) {
  if (!selectedKeys.has(key)) return;
  const dueAt = questionNumber + delay;
  const existing = retryQueue.find((item) => item.key === key);
  if (existing) existing.dueAt = Math.min(existing.dueAt, dueAt);
  else retryQueue.push({ key, dueAt });
  retryQueue.sort((a, b) => a.dueAt - b.dueAt);
}

function takeDueRetry(pool) {
  const available = new Set(pool.map(kanaKey));
  const currentKey = currentKana ? kanaKey(currentKana) : null;
  const index = retryQueue.findIndex((item) =>
    item.dueAt <= questionNumber &&
    available.has(item.key) &&
    (pool.length === 1 || item.key !== currentKey)
  );
  if (index < 0) return null;
  const [{ key }] = retryQueue.splice(index, 1);
  return kanaFromKey(key);
}

// When nothing new is left, the next retry comes up even if it is not due yet,
// so a round never ends with a missed kana still waiting.
function takeEarliestRetry() {
  if (!retryQueue.length) return null;
  const currentKey = currentKana ? kanaKey(currentKana) : null;
  const index = Math.max(0, retryQueue.findIndex((item) => item.key !== currentKey));
  const [{ key }] = retryQueue.splice(index, 1);
  return kanaFromKey(key);
}

function kanaRoundTotal() {
  if (!kanaRound || kanaRound.length === "endless") return 0;
  if (kanaRound.length !== "all") return kanaRound.length;
  const showing = currentKana && !answered ? 1 : 0;
  // A retry for a kana not asked yet (a confusion partner) is the same
  // question as its first time, so it counts once.
  const retries = retryQueue.filter((item) => !kanaRound.remaining.has(item.key)).length;
  return kanaRound.asked + showing + kanaRound.remaining.size + retries;
}

function kanaRoundFinished() {
  if (!kanaRound) return true;
  // An endless session only ends when the learner chooses End session.
  if (kanaRound.length === "endless") return false;
  if (kanaRound.length !== "all") return kanaRound.asked >= kanaRound.length;
  return !kanaRound.remaining.size && !retryQueue.length;
}

function chooseKana() {
  stopAudio();
  const pool = roundPool();
  if (!pool.length) {
    showKanaSetup();
    return;
  }
  let next = takeDueRetry(pool);
  if (!next && kanaRound.length === "all") {
    const currentKey = currentKana ? kanaKey(currentKana) : null;
    const unseen = pool.filter((kana) => kanaRound.remaining.has(kanaKey(kana)));
    const candidates = unseen.length > 1 ? unseen.filter((kana) => kanaKey(kana) !== currentKey) : unseen;
    next = candidates.length ? weightedKana(candidates) : takeEarliestRetry();
  } else if (!next) {
    const candidates = pool.length > 1
      ? pool.filter((item) => kanaKey(item) !== kanaKey(currentKana || {}))
      : pool;
    next = weightedKana(candidates);
  }
  if (!next) {
    finishKanaRound();
    return;
  }
  kanaRound.remaining.delete(kanaKey(next));
  currentKana = next;
  questionNumber += 1;
  renderQuestion();
}

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

// Four answers: the kana asked about and three of the same script that can't
// be mistaken for a right answer (じ and ぢ both read ji). They come from the
// selection, look-alikes first; a selection too small for four borrows the
// rest from the whole script, the kana's own group first.
function buildChoiceSet() {
  const currentKey = kanaKey(currentKana);
  const usable = (kana) =>
    kana.script === currentKana.script &&
    kanaKey(kana) !== currentKey &&
    !kana.answers.some((answer) => currentKana.answers.includes(answer));
  const confusionKeys = new Set(confusionKeysFor(currentKey));
  const lookAlikesFirst = (list) => [
    ...shuffled(list.filter((kana) => confusionKeys.has(kanaKey(kana)))),
    ...shuffled(list.filter((kana) => !confusionKeys.has(kanaKey(kana))))
  ];
  const candidates = [...new Set([...getPool(), ...roundPool()])].filter(usable);
  const taken = new Set(candidates.map(kanaKey));
  const extra = ALL_KANA.filter((kana) => usable(kana) && !taken.has(kanaKey(kana)));
  return shuffled([
    currentKana,
    ...lookAlikesFirst(candidates),
    ...lookAlikesFirst(extra.filter((kana) => kana.category === currentKana.category)),
    ...lookAlikesFirst(extra.filter((kana) => kana.category !== currentKana.category))
  ].slice(0, 4));
}

function renderChoices() {
  const choices = buildChoiceSet();
  elements.choiceGrid.replaceChildren(...choices.map((kana, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "practice-choice";
    button.dataset.kanaKey = kanaKey(kana);
    button.dataset.choiceIndex = String(index + 1);
    button.lang = "ja";
    button.setAttribute("aria-label", `${index + 1}: ${kana.character}`);
    button.setAttribute("aria-keyshortcuts", String(index + 1));
    const key = document.createElement("span");
    key.className = "practice-choice-key";
    key.setAttribute("aria-hidden", "true");
    key.textContent = index + 1;
    button.append(key, kana.character);
    // The second click of a double-click lands on the next card's answer in
    // the same place; only a single click (or a key) answers.
    button.addEventListener("click", (event) => {
      if (event.detail > 1) return;
      handleChoice(kana, button);
    });
    return button;
  }));
  return choices.length;
}

// The Japanese voice (renderer/japanese-voice.js): VOICEVOX, or the system's
// own voice where VOICEVOX isn't installed.
function speakCurrentKana() {
  const voice = window.JapaneseVoice;
  if (!currentKana || !voice?.speak(spokenKana(currentKana.character), KANA_SPEECH)) {
    elements.feedback.textContent = "Japanese speech is unavailable on this computer.";
  }
}

// Up to this many questions, the bar under the focus bar shows one segment
// per question; a longer round shows one continuous bar.
const KANA_SEGMENT_LIMIT = 30;

function renderKanaProgressTrack(asked, total) {
  const track = elements.kanaProgressTrack;
  const segmented = total <= KANA_SEGMENT_LIMIT;
  track.classList.toggle("is-continuous", !segmented);
  track.classList.toggle("is-dense", segmented && total > 15);
  if (!segmented) {
    const fill = track.firstElementChild?.classList.contains("kana-focus-fill")
      ? track.firstElementChild
      : document.createElement("span");
    fill.className = "kana-focus-fill";
    fill.style.width = `${Math.round(asked / total * 100)}%`;
    if (track.childElementCount !== 1 || track.firstElementChild !== fill) track.replaceChildren(fill);
    return;
  }
  const segments = Array.from({ length: total }, (_, index) => {
    const segment = document.createElement("span");
    if (index < asked) segment.className = "is-done";
    else if (index === asked && !answered) segment.className = "is-current";
    return segment;
  });
  track.replaceChildren(...segments);
}

function updateKanaProgress() {
  updateTimer();
  // An endless session has no end point to count towards; the score beside
  // the clock already shows how many answers have been given.
  const endless = kanaRound?.length === "endless";
  elements.kanaProgressText.parentElement.hidden = endless;
  elements.kanaProgressTrack.hidden = endless;
  if (endless) return;
  const total = Math.max(1, kanaRoundTotal());
  const asked = Math.min(total, kanaRound?.asked || 0);
  const position = Math.min(total, asked + (answered ? 0 : 1));
  elements.kanaProgressText.textContent = `Question ${position} of ${total}`;
  renderKanaProgressTrack(asked, total);
}

// The tinted panel under the card: a tick and "Correct", or a cross and
// "Not quite", with the reading. Next shows only while a correct answer
// waits for Enter.
function showKanaFeedback(kind, text, { next = false } = {}) {
  const correct = kind === "correct";
  elements.kanaFeedback.hidden = false;
  elements.kanaFeedback.classList.toggle("is-correct", correct);
  elements.kanaFeedback.classList.toggle("is-wrong", !correct);
  elements.kanaFeedbackTitle.textContent = correct ? "Correct" : "Not quite";
  elements.kanaReveal.hidden = false;
  elements.kanaReveal.classList.toggle("is-correct", correct);
  elements.kanaReveal.textContent = text;
  elements.kanaNext.hidden = !next;
}

function hideKanaFeedback() {
  elements.kanaFeedback.hidden = true;
  elements.kanaReveal.hidden = true;
  elements.kanaReveal.classList.remove("is-correct");
  elements.kanaNext.hidden = true;
}

function typingHint() {
  return pressEnterToContinue()
    ? "Type the romaji, then press Enter."
    : "Type the romaji. Correct answers move on by themselves.";
}

function renderQuestion() {
  clearKanaHold();
  answered = false;
  kanaCardState = "open";
  elements.input.value = "";
  elements.input.readOnly = false;
  elements.input.disabled = false;
  elements.input.classList.remove("input-wrong", "is-correct");
  elements.input.removeAttribute("aria-invalid");
  hideKanaFeedback();
  elements.prompt.classList.remove("is-text-prompt");
  elements.prompt.hidden = false;
  elements.kanaPromptRow.textContent = kanaRowName(currentKana);
  elements.kanaCardTop.dataset.colour = kanaColour(currentKana);
  elements.playAudio.hidden = true;

  if (selectedDirection === "kana-romaji") {
    elements.promptLabel.textContent = "What sound is this?";
    elements.prompt.lang = "ja";
    elements.prompt.textContent = currentKana.character;
    elements.form.hidden = false;
    elements.choiceGrid.hidden = true;
    elements.feedback.textContent = typingHint();
  } else {
    elements.form.hidden = true;
    elements.choiceGrid.hidden = false;
    const keys = `press 1 to ${renderChoices()}`;
    if (selectedDirection === "romaji-kana") {
      elements.promptLabel.textContent = `Choose the ${currentKana.script}`;
      elements.prompt.lang = "en";
      elements.prompt.textContent = currentKana.answers[0];
      elements.prompt.classList.add("is-text-prompt");
      elements.feedback.textContent = `Choose the matching kana, or ${keys}.`;
    } else {
      elements.promptLabel.textContent = `Choose the ${currentKana.script} you hear`;
      elements.prompt.hidden = true;
      elements.playAudio.hidden = false;
      elements.feedback.textContent = `Listen, then choose the matching kana, or ${keys}.`;
      audioPlaybackTimer = window.setTimeout(() => {
        audioPlaybackTimer = null;
        speakCurrentKana();
      }, 120);
    }
  }

  updateKanaProgress();
  startPromptTiming(true);
  const spokenPrompt = elements.prompt.hidden ? "Audio prompt." : elements.prompt.textContent;
  kanaFocus.announce(`${kanaPendingAnnouncement}${elements.promptLabel.textContent} ${spokenPrompt}`.trim());
  kanaPendingAnnouncement = "";
  if (selectedDirection === "kana-romaji") kanaFocus.focus(elements.input);
  else kanaFocus.focus(elements.choiceGrid.querySelector("button"));
}

// A kana typed through a Japanese keyboard (IME) stands for the romaji typed
// to make it: か is "ka", in either script.
const KANA_TYPED_READING = new Map(ALL_KANA.map((kana) => [kana.character, kana.answers[0]]));

// Full-width letters ("ｋａ") count as the plain ones.
function normalise(value) {
  const typed = String(value).normalize("NFKC").trim().toLowerCase();
  return (KANA_TYPED_READING.get(typed) ?? typed).replaceAll("ō", "ou").replaceAll("ū", "uu");
}

// "wrong" the moment what is typed can no longer become any accepted answer,
// rather than waiting for the expected length. Comparing whole prefixes avoids
// accepting a hybrid of two spellings (e.g. "sya" built from "sha" + "syu").
function instantVerdict(value, kana) {
  const typed = normalise(value);
  if (!typed) return "empty";
  const candidates = kana.answers.map(normalise);
  // Right, but also the start of a longer spelling (ん: "n" on the way to
  // "nn"): held a moment, so the second n doesn't land in the next card.
  if (candidates.includes(typed) && candidates.some((candidate) => candidate !== typed && candidate.startsWith(typed))) return "held";
  if (candidates.includes(typed)) return "correct";
  if (candidates.some((candidate) => candidate.startsWith(typed))) return "partial";
  return "wrong";
}

function recordAnswer(isCorrect, responseMs, submittedAnswer) {
  const key = kanaKey(currentKana);
  const previous = progress[key];
  if (kanaMastery.classify(previous).id === "focus") recordMilestoneClassification("kana", key, previous);
  const item = kanaMastery.recordResult(previous, isCorrect, localDateKey(), responseMs);
  logStudyAnswer({ section: "kana", item: key, ok: isCorrect, ms: responseMs, mode: selectedDirection, given: submittedAnswer });

  let confusedKana = null;
  if (!isCorrect) {
    queueRetry(key, 3);
    confusedKana = confusionKeysFor(key)
      .map(kanaFromKey)
      .find((kana) =>
        kana &&
        selectedKeys.has(kanaKey(kana)) &&
        kana.answers.includes(submittedAnswer)
      ) || null;

    if (confusedKana) {
      const confusedKey = kanaKey(confusedKana);
      item.confusions = item.confusions || {};
      item.confusions[confusedKey] = (item.confusions[confusedKey] || 0) + 1;
      queueRetry(confusedKey, 1);
    }
  }

  progress[key] = item;
  if (saveJson(PROGRESS_KEY, progress)) recordMilestoneClassification("kana", key, item);
  return confusedKana;
}

// Scores the current card once and records it in long-term progress.
function judgeKanaAnswer(isCorrect, submittedAnswer) {
  const responseMs = currentResponseTime();
  answered = true;
  session.totalResponseMs += responseMs;
  if (isCorrect) session.correct += 1;
  else {
    session.incorrect += 1;
    const key = kanaKey(currentKana);
    kanaRound.missed.set(key, (kanaRound.missed.get(key) || 0) + 1);
  }
  kanaRound.asked += 1;
  const confusedKana = recordAnswer(isCorrect, responseMs, submittedAnswer);
  // Retries stay inside the round's kana.
  retryQueue = retryQueue.filter((item) => kanaRound.keys.has(item.key));
  return confusedKana;
}

function advanceKanaRound() {
  if (kanaRoundFinished()) finishKanaRound();
  else chooseKana();
}

// A missed card stays on screen with its answer showing until the learner
// gives the right answer themselves; only the first attempt is scored.
function showKanaMiss(confusedKana) {
  updateKanaProgress();
  kanaCardState = "missed";
  const reading = currentKana.answers[0];
  const compare = confusedKana
    ? ` Not ${confusedKana.character}, which is ${confusedKana.answers[0]}.`
    : "";
  showKanaFeedback("wrong", `${currentKana.character} is ${reading}`);
  const next = selectedDirection === "kana-romaji"
    ? `Type ${reading} to carry on.`
    : `Choose ${currentKana.character} to carry on.`;
  elements.feedback.textContent = `${compare.trim()} ${next}`.trim();
  kanaFocus.announce(`Incorrect. ${currentKana.character} is ${reading}.${compare} ${next}`);
}

function moveOnFromCard(announcement) {
  kanaPendingAnnouncement = announcement;
  advanceKanaRound();
}

// How long a held answer ("n" for ん) waits for its longer spelling.
const KANA_HOLD_MS = 600;
let kanaHoldTimer = null;
function clearKanaHold() {
  clearTimeout(kanaHoldTimer);
  kanaHoldTimer = null;
}

function handleTypedAnswer(value, { fromEnter = false } = {}) {
  if (!currentKana || !kanaRound) return;
  clearKanaHold();
  let verdict = instantVerdict(value, currentKana);
  if (verdict === "empty") return;
  if (verdict === "held") {
    // Enter, or a pause, settles it as right; the time is taken at the first n.
    // A card already answered and waiting for Enter has nothing to hold.
    if (fromEnter || kanaCardState === "confirm") verdict = "correct";
    else {
      if (kanaCardState === "open") pausePromptTiming();
      const card = currentKana;
      kanaHoldTimer = setTimeout(() => {
        kanaHoldTimer = null;
        if (currentKana === card && normalise(elements.input.value) === normalise(value)) handleTypedAnswer(value, { fromEnter: true });
      }, KANA_HOLD_MS);
      return;
    }
  }
  const waitForEnter = pressEnterToContinue();

  if (kanaCardState === "confirm") {
    if (fromEnter) moveOnFromCard("");
    return;
  }

  if (kanaCardState === "missed") {
    if (verdict === "correct") {
      if (!waitForEnter || fromEnter) moveOnFromCard("");
      return;
    }
    // Clear a miss so the next attempt starts from an empty box. Assigning
    // value does not fire input again, so the red ring stays visible.
    if (verdict === "wrong" || fromEnter) elements.input.value = "";
    return;
  }

  if (!fromEnter && (waitForEnter || verdict === "partial")) return;
  const isCorrect = verdict === "correct";
  const confusedKana = judgeKanaAnswer(isCorrect, normalise(value));
  if (isCorrect) {
    if (!waitForEnter) {
      moveOnFromCard("Correct. ");
      return;
    }
    kanaCardState = "confirm";
    updateKanaProgress();
    elements.input.classList.add("is-correct");
    showKanaFeedback("correct", `${currentKana.character} is ${currentKana.answers[0]}`, { next: true });
    elements.feedback.textContent = "Press Enter for the next one.";
    kanaFocus.announce(`Correct. ${currentKana.character} is ${currentKana.answers[0]}. Press Enter for the next one.`);
    return;
  }
  elements.input.value = "";
  elements.input.classList.add("input-wrong");
  elements.input.setAttribute("aria-invalid", "true");
  showKanaMiss(confusedKana);
}

// A wrong answer is disabled. Focus it held moves to the right answer, which
// is the one that carries on, rather than dropping out of the card.
function disableWrongChoice(button) {
  const hadFocus = document.activeElement === button;
  button.disabled = true;
  button.classList.add("is-wrong");
  if (hadFocus || document.activeElement === document.body) {
    elements.choiceGrid.querySelector(`[data-kana-key="${kanaKey(currentKana)}"]`)?.focus();
  }
}

function handleChoice(chosenKana, button) {
  if (!currentKana || !kanaRound) return;
  const isCorrect = kanaKey(chosenKana) === kanaKey(currentKana);
  if (kanaCardState === "missed") {
    if (isCorrect) moveOnFromCard("");
    else disableWrongChoice(button);
    return;
  }
  const confusedKana = judgeKanaAnswer(isCorrect, chosenKana.answers[0]);
  if (isCorrect) {
    moveOnFromCard("Correct. ");
    return;
  }
  elements.choiceGrid.querySelector(`[data-kana-key="${kanaKey(currentKana)}"]`)?.classList.add("is-correct");
  disableWrongChoice(button);
  showKanaMiss(confusedKana);
}

// Set up -------------------------------------------------------------------
// One gojuon table per script (both with Both) for the group picked above it:
// Main, Dakuten or Combinations. Each column is a row of the gojuon table in
// one of the lesson colours; its pill selects the whole row, and each kana can
// be toggled alone. The selection covers every group, whichever one is shown.

const KANA_TABLE_TITLES = { basic: "Main kana", dakuten: "Dakuten", combinations: "Combinations" };
const KANA_COLOURS = ["teal", "amber", "terracotta", "green", "plum", "indigo"];
let kanaSetupGroup = "basic";

// Columns for one table. Each column lists its kana by vowel slot (a i u e o
// for plain and dakuten kana, ya yu yo for combinations); null leaves a slot
// empty. The label is the row's consonant ("k"), or "a" for the vowels.
function kanaTableColumns(script, group) {
  const rows = KANA_ROWS[script].filter((row) => row.category === group);
  const label = (row) => row.id.slice(row.category.length + 1);
  if (group !== "basic") return rows.map((row) => ({ id: row.id, label: label(row), slots: row.kana }));
  return rows.flatMap((row) => {
    const [first, second, third] = row.kana;
    if (row.id === "basic-y") return [{ id: row.id, label: "y", slots: [first, null, second, null, third] }];
    if (row.id === "basic-w") {
      return [
        { id: row.id, label: "w", slots: [first, null, null, null, second] },
        { id: "basic-n", label: "n", slots: [null, null, null, null, third] }
      ];
    }
    return [{ id: row.id, label: label(row), slots: row.kana }];
  });
}

// Every kana keeps the colour of its column, so a kana looks the same in the
// table, on the practice card and in the summary.
const KANA_COLOUR_BY_KEY = new Map(["hiragana", "katakana"].flatMap((script) => (
  Object.keys(KANA_TABLE_TITLES).flatMap((group) => kanaTableColumns(script, group).flatMap((column, index) => (
    column.slots.filter(Boolean).map((kana) => [kanaKey(kana), KANA_COLOURS[index % KANA_COLOURS.length]])
  )))
)));
const KANA_ROW_BY_KEY = new Map(ALL_KANA.map((kana) => {
  const row = KANA_ROWS[kana.script].find((item) => item.kana.includes(kana));
  return [kanaKey(kana), row];
}));

function kanaColour(kana) {
  return KANA_COLOUR_BY_KEY.get(kanaKey(kana)) || KANA_COLOURS[0];
}

// "Hiragana · ka row", for the line above the practice card.
function kanaRowName(kana) {
  const row = KANA_ROW_BY_KEY.get(kanaKey(kana));
  const script = kana.script.charAt(0).toUpperCase() + kana.script.slice(1);
  if (!row) return script;
  // ん sits in the wa row's data but has its own n column in the table.
  const name = row.id === "basic-a"
    ? "vowels"
    : row.id === "basic-w" && kana.answers.includes("n") ? "n" : `${row.kana[0].answers[0]} row`;
  return `${script} · ${name}`;
}

function selectionState(keys) {
  const selected = keys.filter((key) => selectedKeys.has(key)).length;
  if (!selected) return "false";
  return selected === keys.length ? "true" : "mixed";
}

function buildKanaTable(script, group) {
  const columns = kanaTableColumns(script, group);
  const slotCount = group === "combinations" ? 3 : 5;
  const title = selectedScript === "both"
    ? `${script === "hiragana" ? "Hiragana" : "Katakana"} · ${KANA_TABLE_TITLES[group].toLowerCase()}`
    : KANA_TABLE_TITLES[group];
  const headingId = `kanaTable-${script}-${group}`;
  const tableKeys = columns.flatMap((column) => column.slots.filter(Boolean).map(kanaKey));

  const section = document.createElement("section");
  section.className = "kana-table-section";
  section.setAttribute("aria-labelledby", headingId);

  const header = document.createElement("div");
  header.className = "practice-group-header";
  const heading = document.createElement("h2");
  heading.id = headingId;
  heading.textContent = title;
  const actions = document.createElement("div");
  actions.className = "kana-table-actions";
  [["select", "Select all"], ["clear", "Clear"]].forEach(([action, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "practice-group-toggle";
    button.textContent = label;
    button.dataset.kanaTableAction = action;
    button.dataset.keys = tableKeys.join(",");
    button.setAttribute("aria-label", `${label}: ${title.toLowerCase()}`);
    actions.append(button);
  });
  header.append(heading, actions);

  const frame = document.createElement("div");
  frame.className = "kana-table-frame";
  const element = document.createElement("table");
  element.className = "kana-table";
  element.dataset.table = group;
  element.setAttribute("aria-labelledby", headingId);

  const headRow = document.createElement("tr");
  columns.forEach((column, index) => {
    const cell = document.createElement("th");
    cell.scope = "col";
    const kana = column.slots.filter(Boolean);
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "kana-column-toggle";
    toggle.dataset.keys = kana.map(kanaKey).join(",");
    toggle.dataset.colour = KANA_COLOURS[index % KANA_COLOURS.length];
    toggle.textContent = column.label;
    toggle.setAttribute("aria-label", `${kana[0].answers[0]} row: ${kana.map((item) => item.character).join(" ")}`);
    cell.append(toggle);
    headRow.append(cell);
  });
  const head = document.createElement("thead");
  head.append(headRow);

  const body = document.createElement("tbody");
  for (let slot = 0; slot < slotCount; slot += 1) {
    const row = document.createElement("tr");
    columns.forEach((column, index) => {
      const cell = document.createElement("td");
      const kana = column.slots[slot];
      if (kana) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "kana-cell";
        button.dataset.kanaKey = kanaKey(kana);
        button.dataset.colour = KANA_COLOURS[index % KANA_COLOURS.length];
        button.setAttribute("aria-label", `${kana.character}, ${kana.answers[0]}`);
        const glyph = document.createElement("span");
        glyph.className = "kana-cell-glyph";
        glyph.lang = "ja";
        glyph.textContent = kana.character;
        const reading = document.createElement("small");
        reading.textContent = kana.answers[0];
        reading.setAttribute("aria-hidden", "true");
        button.append(glyph, reading);
        cell.append(button);
      }
      row.append(cell);
    });
    body.append(row);
  }
  element.append(head, body);
  frame.append(element);
  section.append(header, frame);
  return section;
}

function buildKanaTables() {
  const focusedKey = document.activeElement?.dataset?.kanaKey;
  elements.kanaTables.replaceChildren(...activeKanaScripts().map((script) => buildKanaTable(script, kanaSetupGroup)));
  updateKanaTiles();
  if (focusedKey) elements.kanaTables.querySelector(`[data-kana-key="${focusedKey}"]`)?.focus();
  requestAnimationFrame(() => window.updateKanaSetupScrollbar?.());
}

function setKanaSetupGroup(group) {
  if (!KANA_TABLE_TITLES[group]) return;
  kanaSetupGroup = group;
  elements.kanaView.querySelectorAll(".kana-group-option").forEach((option) => {
    const active = option.dataset.kanaGroup === group;
    option.classList.toggle("active", active);
    option.setAttribute("aria-pressed", String(active));
  });
  buildKanaTables();
}

function updateKanaTiles() {
  elements.kanaTables.querySelectorAll(".kana-cell").forEach((button) => {
    button.setAttribute("aria-pressed", String(selectedKeys.has(button.dataset.kanaKey)));
  });
  elements.kanaTables.querySelectorAll(".kana-column-toggle").forEach((toggle) => {
    toggle.setAttribute("aria-pressed", selectionState(toggle.dataset.keys.split(",")));
  });
}

function changeKanaSelection(change, message = "") {
  change();
  saveSettings();
  updateKanaTiles();
  updateKanaSetupSummary(message);
}

function setKanaKeys(keys, selected) {
  changeKanaSelection(() => keys.forEach((key) => (selected ? selectedKeys.add(key) : selectedKeys.delete(key))));
}

elements.kanaTables.addEventListener("click", (event) => {
  const cell = event.target.closest(".kana-cell");
  if (cell) {
    setKanaKeys([cell.dataset.kanaKey], !selectedKeys.has(cell.dataset.kanaKey));
    return;
  }
  // A row pill turns the whole row on, or off when it is already all on.
  const toggle = event.target.closest(".kana-column-toggle");
  if (toggle) {
    setKanaKeys(toggle.dataset.keys.split(","), toggle.getAttribute("aria-pressed") !== "true");
    return;
  }
  const action = event.target.closest("[data-kana-table-action]");
  if (action) setKanaKeys(action.dataset.keys.split(","), action.dataset.kanaTableAction === "select");
});

function scriptName() {
  return selectedScript === "both" ? "hiragana and katakana" : selectedScript;
}

// "Hiragana", "Katakana" or "Hiragana and katakana", for the focus bar pill
// and the summary.
function scriptTitle() {
  const name = scriptName();
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const KANA_DIRECTION_TEXT = {
  "kana-romaji": "type the romaji",
  "romaji-kana": "choose the kana",
  "audio-kana": "listen and choose"
};

// The footer says how the round will run, beside the count: "until you end
// the session · type the romaji".
function updateKanaSetupMode() {
  const length = elements.kanaRoundLength.value;
  const lengthText = length === "endless"
    ? "until you end the session"
    : length === "all" ? "every selected kana once" : `${length} questions`;
  elements.kanaSetupMode.textContent = `${lengthText} · ${KANA_DIRECTION_TEXT[selectedDirection] || KANA_DIRECTION_TEXT["kana-romaji"]}`;
}

function updateKanaSetupSummary(message = "") {
  updateKanaSetupMode();
  const count = getPool().length;
  elements.kanaSetupSummary.classList.toggle("is-warning", !count);
  elements.kanaSetupSummary.textContent = message || (count
    ? `${count} ${scriptName()} selected`
    : `Choose at least one ${scriptName()} row to start.`);
}

function setKanaScript(script) {
  if (!["hiragana", "katakana", "both"].includes(script)) return;
  selectedScript = script;
  document.querySelectorAll(".script-option").forEach((option) => {
    const active = option.dataset.script === selectedScript;
    option.classList.toggle("active", active);
    option.setAttribute("aria-pressed", active);
  });
  saveSettings();
  buildKanaTables();
  updateKanaSetupSummary();
}

function renderKanaTaskNote() {
  const task = activeKanaTask && !activeKanaTask.completed ? activeKanaTask : null;
  elements.kanaTaskNote.hidden = !task;
  if (!task) return;
  const minutes = Math.max(1, Math.round(Number(task.durationSeconds || 0) / 60));
  const title = accountability.tasks.find((item) => item.id === task.taskId)?.title || "Kana task";
  elements.kanaTaskNote.textContent = task.startedAt
    ? `${title}: your ${minutes} minute goal continues when you start practicing.`
    : `${title}: a ${minutes} minute goal. The timer starts with your first round and only counts while you practice.`;
}

// Section tabs ----------------------------------------------------------------
// Practice (the setup), Mastery (the kana mastery map) and History (past
// rounds). The line under the heading says what each tab is for, as Vocab's
// does.
let kanaMode = "practice";
const KANA_MODE_DESCRIPTIONS = Object.freeze({
  practice: "Pick the kana to practice, then press Start.",
  mastery: "See how well you know each kana.",
  history: "Your past rounds, newest first."
});

function setKanaMode(mode) {
  kanaMode = ["practice", "mastery", "history"].includes(mode) ? mode : "practice";
  elements.kanaPageDescription.textContent = KANA_MODE_DESCRIPTIONS[kanaMode];
  [
    ["practice", elements.kanaPracticeTab, elements.kanaPracticePanel],
    ["mastery", elements.kanaMasteryTab, elements.kanaMasteryPanel],
    ["history", elements.kanaHistoryTab, elements.kanaHistoryPanel]
  ].forEach(([id, tab, panel]) => {
    const active = kanaMode === id;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    panel.hidden = !active;
  });
  if (kanaMode === "mastery") {
    renderKanaMasteryMap();
    requestAnimationFrame(() => window.updateKanaMasteryScrollbar?.());
  } else if (kanaMode === "history") {
    renderKanaHistory();
    requestAnimationFrame(() => window.updateKanaHistoryScrollbar?.());
  } else {
    requestAnimationFrame(() => window.updateKanaSetupScrollbar?.());
  }
  // Test mode (kana-test-controller.js) keeps the tabs' panels hidden.
  if (typeof applyKanaTestMode === "function" && kanaTestModeOn()) applyKanaTestMode();
}

function formatKanaHistoryDate(at) {
  const date = new Date(at);
  const day = date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return `${day}, ${time}`;
}

function kanaHistoryStat(label, value) {
  const cell = document.createElement("div");
  const name = document.createElement("span");
  name.textContent = label;
  const number = document.createElement("strong");
  number.textContent = value;
  cell.append(name, number);
  return cell;
}

// History lists the latest 50 rounds; every saved round (up to 300) still
// counts in the figures above the list, and Profile reads them all.
const KANA_HISTORY_LIMIT = 50;

function renderKanaHistory() {
  const sessions = Array.isArray(kanaHistory.sessions) ? kanaHistory.sessions : [];
  const answers = sessions.reduce((total, row) => total + (Number(row.answers) || 0), 0);
  const correct = sessions.reduce((total, row) => total + Math.min(Number(row.answers) || 0, Number(row.correct) || 0), 0);
  const responseMs = sessions.reduce((total, row) => total + (Number(row.totalResponseMs) || 0), 0);
  elements.kanaHistoryStats.replaceChildren(
    kanaHistoryStat("Rounds", sessions.length.toLocaleString("en-GB")),
    kanaHistoryStat("Answers", answers.toLocaleString("en-GB")),
    kanaHistoryStat("Accuracy", answers ? `${Math.round(correct / answers * 100)}%` : "None yet"),
    kanaHistoryStat("Avg. answer", answers ? formatResponse(responseMs / answers) : "None yet")
  );
  elements.kanaHistoryEmpty.hidden = sessions.length > 0;
  elements.kanaHistoryList.hidden = !sessions.length;
  elements.kanaHistoryMore.hidden = sessions.length <= KANA_HISTORY_LIMIT;
  elements.kanaHistoryMore.textContent = `Showing your latest ${KANA_HISTORY_LIMIT} of ${sessions.length} rounds. The rest are kept, and count in the figures above and in Profile.`;
  elements.kanaHistoryList.replaceChildren(...sessions.slice(0, KANA_HISTORY_LIMIT).map((row) => {
    const total = Number(row.answers) || 0;
    const right = Math.min(total, Number(row.correct) || 0);
    const item = document.createElement("li");
    item.className = "kana-history-row";
    const date = document.createElement("span");
    date.className = "kana-history-date";
    date.textContent = formatKanaHistoryDate(row.at);
    const script = document.createElement("span");
    script.className = "kana-history-script";
    script.textContent = row.script === "both"
      ? "Both"
      : row.script === "katakana" ? "Katakana" : row.script === "hiragana" ? "Hiragana" : "Kana";
    const score = document.createElement("strong");
    score.className = "kana-history-score";
    score.textContent = `${right} / ${total}`;
    const accuracy = document.createElement("span");
    accuracy.className = "kana-history-accuracy";
    accuracy.textContent = total ? `${Math.round(right / total * 100)}%` : "0%";
    const speed = document.createElement("span");
    speed.className = "kana-history-speed";
    speed.textContent = total ? `${formatResponse((Number(row.totalResponseMs) || 0) / total)} avg` : "";
    item.append(date, script, score, accuracy, speed);
    return item;
  }));
}

function renderKanaSetup() {
  buildKanaTables();
  renderKanaTaskNote();
  updateKanaSetupSummary();
  requestAnimationFrame(() => window.updateKanaSetupScrollbar?.());
}

function masteryPool() {
  return ALL_KANA.filter((kana) => (
    kana.script === masteryScript && kana.category === masteryCategory
  ));
}

function masteryEvidenceLabel(kana) {
  const item = progress[kanaKey(kana)];
  const evidence = kanaMastery.metrics(item);
  const state = kanaMastery.classify(item);
  if (!evidence.attempts) return `${kana.character}, ${kana.answers[0]}. ${state.label}.`;
  const accuracy = Math.round(evidence.accuracy * 100);
  const speed = (evidence.averageMs / 1000).toFixed(1);
  const attempts = `${evidence.attempts} ${evidence.attempts === 1 ? "attempt" : "attempts"}`;
  return `${kana.character}, ${kana.answers[0]}. ${state.label}. ${accuracy}% accuracy, ${speed} seconds average, ${attempts}.`;
}

function setMasteryScript(script) {
  masteryScript = script;
  document.querySelectorAll(".mastery-script").forEach((button) => {
    const active = button.dataset.masteryScript === masteryScript;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active);
  });
}

function setMasteryCategory(category) {
  masteryCategory = category;
  document.querySelectorAll(".mastery-category").forEach((button) => {
    const active = button.dataset.masteryCategory === masteryCategory;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active);
  });
}

// The kana mastery map on Kana's Mastery tab. Its markup is in index.html.
function renderKanaMasteryMap() {
  const scriptKana = ALL_KANA.filter((kana) => kana.script === masteryScript);
  const summary = kanaMastery.summarise(scriptKana, progress, kanaKey);
  elements.kanaMasterySummary.textContent = `${summary.mastered} of ${summary.total} ${masteryScript} mastered`;
  const pool = masteryPool();
  const group = KANA_GROUPS.find((item) => item.category === masteryCategory);
  elements.kanaMasteryGrid.dataset.category = masteryCategory;
  elements.kanaMasteryGrid.setAttribute("aria-label", `${group.title} ${masteryScript} mastery map`);
  elements.kanaMasteryGrid.replaceChildren(...pool.map((kana) => {
    const item = progress[kanaKey(kana)];
    const state = kanaMastery.classify(item);
    const cell = document.createElement("div");
    cell.className = "kana-mastery-cell";
    cell.dataset.state = state.id;
    cell.setAttribute("role", "listitem");
    cell.setAttribute("aria-label", masteryEvidenceLabel(kana));
    cell.title = masteryEvidenceLabel(kana);
    const character = document.createElement("strong");
    character.lang = "ja";
    character.textContent = kana.character;
    const reading = document.createElement("small");
    reading.textContent = kana.answers[0];
    cell.append(character, reading);
    return cell;
  }));
}

// Practise -------------------------------------------------------------------

// formatTime and formatResponse are shared with Vocab, Kanji and Anki Stats.
function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function formatResponse(milliseconds) {
  return `${(milliseconds / 1000).toFixed(1)}s`;
}

// The session clock is always on screen, beside the running score (correct
// out of answered, "106/120"), so time studied can be read against results.
function updateTimer() {
  elements.timer.textContent = formatTime(elapsedSeconds);
  const answeredCount = session.correct + session.incorrect;
  elements.kanaLiveCorrect.textContent = `${session.correct}/${answeredCount}`;
  elements.kanaLiveCorrect.setAttribute("aria-label", `${session.correct} of ${answeredCount} correct`);
}

function stopKanaRoundTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function startKanaRoundTimer() {
  stopKanaRoundTimer();
  elapsedSeconds = 0;
  updateTimer();
  timerInterval = setInterval(() => {
    if (kanaFocus.state !== "practice" || document.hidden) return;
    elapsedSeconds += 1;
    updateTimer();
  }, 1000);
}

function startKanaRound() {
  const pool = getPool();
  if (!pool.length) {
    updateKanaSetupSummary();
    kanaFocus.announce(elements.kanaSetupSummary.textContent);
    return;
  }
  kanaSettingsPopover.close();
  const roundKeys = pool.map(kanaKey);
  const choice = elements.kanaRoundLength.value;
  const length = choice === "all"
    ? "all"
    : choice === "endless" ? "endless" : Number(choice);
  session = { correct: 0, incorrect: 0, totalResponseMs: 0 };
  retryQueue = [];
  questionNumber = 0;
  currentKana = null;
  answered = false;
  kanaRound = {
    keys: new Set(roundKeys),
    remaining: new Set(length === "all" ? roundKeys : []),
    length,
    asked: 0,
    missed: new Map(),
    recorded: false,
    startedAt: Date.now()
  };
  elements.kanaFocusPill.textContent = scriptTitle();
  // A listening round makes its kana's audio ahead, so each plays at once.
  warmKanaVoice(roundPool());
  startKanaRoundTimer();
  beginOrResumeKanaTaskTimer();
  kanaFocus.show("practice", { focus: false });
  chooseKana();
}

function saveKanaHistory() {
  saveJson(KANA_HISTORY_KEY, kanaHistory);
}

// Records the finished session into the history time series, but only when it
// had real answers, so an accidental open-and-close never pollutes the trend.
function recordKanaSession(completed = false) {
  const total = session.correct + session.incorrect;
  if (total <= 0 || kanaRound?.recorded) return;
  const record = sessionHistory.makeKanaSessionRecord(session, {
    script: selectedScript,
    level: JlptLevel.sectionLevel("kana"),
    startedAt: kanaRound?.startedAt,
    elapsedSeconds
  });
  if (completed) record.completedOn = localDateKey(new Date(record.at));
  kanaHistory.sessions = sessionHistory.appendSession(kanaHistory.sessions, record);
  saveKanaHistory();
  if (completed) recordN5StudySession("kana", record.at, total);
  if (kanaRound) kanaRound.recorded = true;
}

function renderKanaSummary() {
  const total = session.correct + session.incorrect;
  const accuracy = total ? Math.round(session.correct / total * 100) : 0;
  elements.kanaSummaryTitle.textContent = !kanaRound.missed.size
    ? "A clean round"
    : accuracy >= 80 ? "Nicely done" : "Good practice";
  const scoreValue = document.createElement("span");
  scoreValue.className = "kana-results-score-value";
  scoreValue.textContent = String(session.correct);
  const scoreOf = document.createElement("span");
  scoreOf.className = "kana-results-score-of";
  scoreOf.textContent = ` / ${total}`;
  elements.kanaSummaryScore.replaceChildren(scoreValue, scoreOf);
  elements.kanaSummaryMeta.textContent = `${scriptTitle()} · ${formatTime(elapsedSeconds)}`;
  elements.kanaSummaryAccuracy.textContent = `${accuracy}%`;
  elements.kanaSummaryTime.textContent = formatTime(elapsedSeconds);
  const minutes = elapsedSeconds / 60;
  elements.kanaSummaryRate.textContent = total
    ? `${session.correct} correct in ${formatTime(elapsedSeconds)}`
      + (minutes >= 0.5 ? `, about ${Math.round(session.correct / minutes)} correct per minute.` : ".")
    : "";
  elements.kanaSummaryResponse.textContent = total
    ? formatResponse(session.totalResponseMs / total)
    : "0.0s";
  const missed = [...kanaRound.missed.entries()]
    .sort((left, right) => right[1] - left[1])
    .map(([key]) => kanaFromKey(key))
    .filter(Boolean);
  elements.kanaSummaryNoMisses.hidden = Boolean(missed.length);
  elements.kanaSummaryMissed.hidden = !missed.length;
  elements.kanaSummaryMissed.replaceChildren(...missed.map((kana) => {
    const item = document.createElement("li");
    item.dataset.colour = kanaColour(kana);
    const character = document.createElement("strong");
    character.lang = "ja";
    character.textContent = kana.character;
    const reading = document.createElement("small");
    reading.textContent = kana.answers[0];
    item.append(character, reading);
    item.setAttribute("aria-label", `${kana.character}, ${kana.answers[0]}`);
    return item;
  }));
}

function finishKanaRound() {
  clearKanaHold();
  stopAudio();
  pausePromptTiming();
  stopKanaRoundTimer();
  recordKanaSession(kanaRound.length === "endless" || kanaRoundFinished());
  renderKanaSummary();
  currentKana = null;
  kanaFocus.show("summary", { focus: elements.kanaSummaryDone });
  kanaFocus.announce(`Round complete. ${elements.kanaSummaryScore.textContent} correct, ${elements.kanaSummaryAccuracy.textContent} accuracy.`);
}

// Leaving a round keeps every answer already given: progress was saved per
// answer, and the partial round is added to the history like a finished one.
function endKanaRound() {
  clearKanaHold();
  stopAudio();
  pausePromptTiming();
  stopKanaRoundTimer();
  recordKanaSession();
  kanaRound = null;
  currentKana = null;
  answered = false;
  retryQueue = [];
  questionNumber = 0;
  session = { correct: 0, incorrect: 0, totalResponseMs: 0 };
}

function showKanaSetup() {
  endKanaRound();
  kanaFocus.show("setup");
}

// A kana row, as a note's link opens it ("hiragana:basic-k"): the setup on
// the row's group, its column scrolled to and focused. Which rows are
// chosen stays as it was; only a setup showing the other script switches.
function showKanaRow(id) {
  const [script, rowId] = String(id).split(":");
  const row = KANA_ROWS[script]?.find((each) => each.id === rowId);
  if (!row) return false;
  showKanaSetup();
  if (selectedScript !== "both" && selectedScript !== script) setKanaScript(script);
  setKanaSetupGroup(row.category);
  const keys = row.kana.map(kanaKey).join(",");
  const toggle = [...elements.kanaTables.querySelectorAll(".kana-column-toggle")].find((each) => each.dataset.keys === keys);
  if (!toggle) return false;
  // After the setup page's own focus (on Start, a frame from now).
  requestAnimationFrame(() => requestAnimationFrame(() => {
    toggle.scrollIntoView({ block: "center" });
    toggle.focus({ preventScroll: true });
  }));
  return true;
}

function handleKanaStateChange(state) {
  if (state === "setup") renderKanaSetup();
}

// Wiring -------------------------------------------------------------------

// With a Japanese keyboard (IME) on, the answer is judged once the syllable
// is committed, not on the half-typed "k" inside it.
elements.input.addEventListener("input", (event) => {
  if (event.isComposing) return;
  handleTypedAnswer(elements.input.value);
});
elements.input.addEventListener("compositionend", () => handleTypedAnswer(elements.input.value));

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  handleTypedAnswer(elements.input.value, { fromEnter: true });
});

// Keeps typing alive if focus is lost to the page background, without stealing
// keystrokes from any real control the learner is using.
document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || kanaFocus.state !== "practice" || elements.kanaView.hidden) return;
  if (selectedDirection !== "kana-romaji") return;
  if (event.ctrlKey || event.altKey || event.metaKey || event.key.length !== 1) return;
  if (document.querySelector("dialog[open]")) return;
  const active = document.activeElement;
  if (active && active !== document.body && active !== elements.input) return;
  elements.input.focus();
});

elements.playAudio.addEventListener("click", () => {
  speakCurrentKana();
  if (!answered) startPromptTiming(true);
});

// Direction buttons are shared visual primitives across Kana, Vocabulary, and
// Kanji. Bind only Kana's controls so another drill cannot change Kana state
// or accidentally start its listening prompt.
const kanaDirectionButtons = elements.kanaView.querySelectorAll("[data-direction]");
kanaDirectionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.direction === selectedDirection) return;
    selectedDirection = button.dataset.direction;
    kanaDirectionButtons.forEach((option) => {
      const active = option === button;
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", active);
    });
    saveSettings();
    updateKanaSetupMode();
    warmKanaVoice();
  });
});

elements.kanaView.querySelectorAll(".kana-group-option").forEach((button) => {
  button.addEventListener("click", () => setKanaSetupGroup(button.dataset.kanaGroup));
});

[["practice", elements.kanaPracticeTab], ["mastery", elements.kanaMasteryTab], ["history", elements.kanaHistoryTab]]
  .forEach(([mode, tab]) => tab.addEventListener("click", () => setKanaMode(mode)));

elements.kanaView.querySelectorAll(".script-option").forEach((button) => {
  button.addEventListener("click", () => setKanaScript(button.dataset.script));
});

document.querySelectorAll(".mastery-script").forEach((button) => {
  button.addEventListener("click", () => {
    setMasteryScript(button.dataset.masteryScript);
    renderKanaMasteryMap();
  });
});
document.querySelectorAll(".mastery-category").forEach((button) => {
  button.addEventListener("click", () => {
    setMasteryCategory(button.dataset.masteryCategory);
    renderKanaMasteryMap();
  });
});

elements.kanaStart.addEventListener("click", () => startKanaRound());

// The kana font applies across the Kana page: the table, the card and the
// summary.
const KANA_FONTS = ["rounded", "gothic", "ud", "mincho", "textbook"];
function applyKanaFont(value) {
  const font = KANA_FONTS.includes(value) ? value : "rounded";
  elements.kanaFont.value = font;
  elements.kanaView.dataset.kanaFont = font;
}
// Kana in row colours, or all in the plain text colour.
function applyKanaInk(black) {
  elements.kanaBlackInk.checked = Boolean(black);
  elements.kanaView.dataset.kanaInk = black ? "black" : "colour";
}
elements.kanaBlackInk.addEventListener("change", () => {
  applyKanaInk(elements.kanaBlackInk.checked);
  saveSettings();
});
elements.kanaFont.addEventListener("change", () => {
  applyKanaFont(elements.kanaFont.value);
  saveSettings();
});

[elements.kanaRoundLength, elements.kanaPressEnter].forEach((control) => {
  control.addEventListener("change", () => {
    saveSettings();
    updateKanaSetupMode();
  });
});

elements.kanaSummaryDone.addEventListener("click", showKanaSetup);

// Next does what Enter does while a correct answer waits to move on.
elements.kanaNext.addEventListener("click", () => {
  if (kanaCardState === "confirm") moveOnFromCard("");
});

// Ends the round on the learner's terms, with its summary. This is the normal
// way out of an endless session; in a fixed round it finishes early.
elements.kanaEndSession.addEventListener("click", () => {
  if (!kanaRound) return;
  if (session.correct + session.incorrect > 0) finishKanaRound();
  else showKanaSetup();
});

window.addEventListener("blur", pausePromptTiming);
window.addEventListener("focus", () => {
  if (!elements.kanaView.hidden && !document.querySelector("dialog[open]")) resumePromptTiming();
});

// Restores the gear settings and saved selection on launch.
function initialiseKanaPractice() {
  if (!["kana-romaji", "romaji-kana", "audio-kana"].includes(selectedDirection)) {
    selectedDirection = "kana-romaji";
  }
  kanaDirectionButtons.forEach((button) => {
    const active = button.dataset.direction === selectedDirection;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active);
  });
  elements.kanaView.querySelectorAll(".script-option").forEach((button) => {
    const active = button.dataset.script === selectedScript;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active);
  });
  elements.kanaRoundLength.value = KANA_ROUND_LENGTHS.includes(String(settings.roundLength))
    ? String(settings.roundLength)
    : "endless";
  // Older versions saved "Auto advance"; turning it off meant waiting for Enter.
  elements.kanaPressEnter.checked = typeof settings.pressEnterToContinue === "boolean"
    ? settings.pressEnterToContinue
    : settings.autoAdvance === false;
  applyKanaFont(settings.kanaFont);
  applyKanaInk(settings.kanaInk === "black");
  setMasteryScript(masteryScript);
  setMasteryCategory(masteryCategory);
  kanaFocus.show("setup", { focus: false });
}

registerRendererController("kana", {
  elements: ownRendererElements({
    prefixes: ["kana", "timer"],
    names: ["prompt", "promptLabel", "playAudio", "form", "input", "feedback", "choiceGrid"]
  }),
  render: renderKanaSetup,
  activate: () => {
    if (kanaFocus.state === "practice") resumePromptTiming();
    else if (kanaFocus.state === "setup") {
      kanaFocus.show("setup");
      warmKanaVoice();
      // Mastery and History redraw with answers given since they last showed.
      if (kanaMode !== "practice") setKanaMode(kanaMode);
      // The Kana Test's cards and the gear's button, with fresh countdowns.
      if (typeof applyKanaTestMode === "function") applyKanaTestMode();
    }
  },
  deactivate: suspendPractice
});
