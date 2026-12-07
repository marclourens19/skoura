// Shared draggable scroll-frame primitive used by feature controllers.
// Anki Stats previously carried a byte-for-byte copy each; the only real
// difference between them is *when* a track should be visible at all, which
// is why that one check is the sole thing the caller supplies.
function createScrollbarController(shell, track, thumb, isVisible, label) {
  if (!shell.id) shell.id = `${track.id}Viewport`;
  track.removeAttribute("aria-hidden");
  track.setAttribute("role", "scrollbar");
  track.setAttribute("aria-label", label);
  track.setAttribute("aria-controls", shell.id);
  track.setAttribute("aria-orientation", "vertical");
  track.setAttribute("aria-valuemin", "0");
  track.tabIndex = 0;

  function update() {
    const maxScroll = shell.scrollHeight - shell.clientHeight;
    const shouldShow = maxScroll > 1 && isVisible();
    track.hidden = !shouldShow;
    if (!shouldShow) {
      track.setAttribute("aria-valuemax", "0");
      track.setAttribute("aria-valuenow", "0");
      return;
    }

    const trackHeight = track.clientHeight;
    const thumbHeight = Math.max(44, Math.round(trackHeight * shell.clientHeight / shell.scrollHeight));
    const travel = Math.max(0, trackHeight - thumbHeight);
    const top = maxScroll ? Math.round(travel * shell.scrollTop / maxScroll) : 0;
    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translateY(${top}px)`;
    const progress = maxScroll ? Math.round(shell.scrollTop / maxScroll * 100) : 0;
    track.setAttribute("aria-valuemax", String(Math.round(maxScroll)));
    track.setAttribute("aria-valuenow", String(Math.round(shell.scrollTop)));
    track.setAttribute("aria-valuetext", `${progress}% scrolled`);
  }

  shell.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  new ResizeObserver(update).observe(shell);

  track.addEventListener("pointerdown", (event) => {
    if (event.target === thumb) return;
    const trackRect = track.getBoundingClientRect();
    const thumbHeight = thumb.offsetHeight;
    const travel = Math.max(1, trackRect.height - thumbHeight);
    const target = Math.max(0, Math.min(travel, event.clientY - trackRect.top - thumbHeight / 2));
    const maxScroll = shell.scrollHeight - shell.clientHeight;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    shell.scrollTo({ top: target / travel * maxScroll, behavior: reducedMotion ? "auto" : "smooth" });
  });

  track.addEventListener("keydown", (event) => {
    const lineStep = 48;
    const pageStep = Math.max(lineStep, Math.round(shell.clientHeight * .85));
    let target = shell.scrollTop;
    if (event.key === "ArrowDown") target += lineStep;
    else if (event.key === "ArrowUp") target -= lineStep;
    else if (event.key === "PageDown") target += pageStep;
    else if (event.key === "PageUp") target -= pageStep;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = shell.scrollHeight;
    else return;
    event.preventDefault();
    shell.scrollTop = target;
    update();
  });

  thumb.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    const startY = event.clientY;
    const startScroll = shell.scrollTop;
    const travel = Math.max(1, track.clientHeight - thumb.offsetHeight);
    const maxScroll = Math.max(1, shell.scrollHeight - shell.clientHeight);
    thumb.setPointerCapture(event.pointerId);

    const move = (moveEvent) => {
      shell.scrollTop = startScroll + (moveEvent.clientY - startY) * maxScroll / travel;
    };
    const finish = () => {
      thumb.removeEventListener("pointermove", move);
      thumb.removeEventListener("pointerup", finish);
      thumb.removeEventListener("pointercancel", finish);
    };
    thumb.addEventListener("pointermove", move);
    thumb.addEventListener("pointerup", finish);
    thumb.addEventListener("pointercancel", finish);
  });

  return update;
}

const updateSettingsScrollbar = createScrollbarController(
  elements.settingsScroll,
  elements.settingsScrollbar,
  elements.settingsScrollbarThumb,
  () => !elements.settingsView.hidden,
  "Settings position"
);

const updateAnkiStatsScrollbar = createScrollbarController(
  elements.ankiStatsScroll,
  elements.ankiStatsScrollbar,
  elements.ankiStatsScrollbarThumb,
  () => !elements.ankiStatsView.hidden,
  "Anki Stats position"
);

const updateDashboardScrollbar = createScrollbarController(
  elements.dashboardScroll,
  elements.dashboardScrollbar,
  elements.dashboardScrollbarThumb,
  () => !elements.dashboardView.hidden,
  "Today page position"
);

const updateProfileScrollbar = createScrollbarController(
  elements.profileScroll,
  elements.profileScrollbar,
  elements.profileScrollbarThumb,
  () => !elements.profileView.hidden,
  "Profile position"
);

const updateReadingScrollbar = createScrollbarController(
  elements.readingShelfScroll,
  elements.readingScrollbar,
  elements.readingScrollbarThumb,
  () => !elements.readingView.hidden && !elements.readingShelf.hidden,
  "Bookshelf position"
);

const updateReadingPageScrollbar = createScrollbarController(
  elements.readingPageStage,
  elements.readingPageScrollbar,
  elements.readingPageScrollbarThumb,
  () => !elements.readingView.hidden && !elements.readingBook.hidden && elements.readingBook.dataset.fit === "width",
  "Book page position"
);

const updateGrammarScrollbar = createScrollbarController(
  elements.grammarScroll,
  elements.grammarScrollbar,
  elements.grammarScrollbarThumb,
  () => !elements.grammarView.hidden,
  "Grammar position"
);

const updateTaskScrollbar = createScrollbarController(
  elements.taskForm,
  elements.taskScrollbar,
  elements.taskScrollbarThumb,
  () => elements.taskDialog.open,
  "Task editor position"
);

const updateVocabScrollbar = createScrollbarController(
  elements.vocabBody,
  elements.vocabScrollbar,
  elements.vocabScrollbarThumb,
  () => !elements.vocabView.hidden && vocabMode === "review",
  "Vocab Review position"
);

const updateVocabHomeScrollbar = createScrollbarController(
  elements.vocabHomeScroll,
  elements.vocabHomeScrollbar,
  elements.vocabHomeScrollbarThumb,
  () => !elements.vocabView.hidden && !elements.vocabHomeFrame.hidden,
  "Vocab position"
);
window.updateVocabHomeScrollbar = updateVocabHomeScrollbar;

const updateVocabLibraryScrollbar = createScrollbarController(
  elements.vocabLibraryBody,
  elements.vocabLibraryScrollbar,
  elements.vocabLibraryScrollbarThumb,
  () => !elements.vocabView.hidden && vocabMode === "library",
  "Vocab Library position"
);

const updateFoundationPickerScrollbar = createScrollbarController(
  elements.vocabFoundationPickerBody,
  elements.vocabFoundationPickerScrollbar,
  elements.vocabFoundationPickerScrollbarThumb,
  () => elements.vocabFoundationPickerDialog.open,
  "Vocabulary practice set position"
);

const updateVocabCustomSetScrollbar = createScrollbarController(
  elements.vocabCustomSetWordScroll,
  elements.vocabCustomSetScrollbar,
  elements.vocabCustomSetScrollbarThumb,
  () => elements.vocabCustomSetDialog.open,
  "Custom vocabulary set position"
);

const updateVocabSettingsScrollbar = createScrollbarController(
  elements.vocabSettingsShell,
  elements.vocabSettingsScrollbar,
  elements.vocabSettingsScrollbarThumb,
  () => elements.vocabSettingsDialog.open,
  "Vocab settings position"
);

const updateKanjiLibraryScrollbar = createScrollbarController(
  elements.kanjiLibraryScroll,
  elements.kanjiLibraryScrollbar,
  elements.kanjiLibraryScrollbarThumb,
  () => !elements.kanjiView.hidden && !elements.kanjiLibraryPage.hidden,
  "Kanji Library position"
);

const updateKanjiPracticeSetupScrollbar = createScrollbarController(
  elements.kanjiPracticeSetupScroll,
  elements.kanjiPracticeSetupScrollbar,
  elements.kanjiPracticeSetupScrollbarThumb,
  () => !elements.kanjiView.hidden && !elements.kanjiPracticePage.hidden && !elements.kanjiPracticeSetup.hidden,
  "Kanji setup position"
);

window.updateKanjiLibraryScrollbar = updateKanjiLibraryScrollbar;
window.updateKanjiPracticeSetupScrollbar = updateKanjiPracticeSetupScrollbar;

const updateKanaSetupScrollbar = createScrollbarController(
  elements.kanaSetupScroll,
  elements.kanaSetupScrollbar,
  elements.kanaSetupScrollbarThumb,
  () => !elements.kanaView.hidden && !elements.kanaSetupPage.hidden,
  "Kana setup position"
);
window.updateKanaSetupScrollbar = updateKanaSetupScrollbar;

// Kana's Mastery and History tabs scroll with the same thin bar.
window.updateKanaMasteryScrollbar = createScrollbarController(
  elements.kanaMasteryScroll,
  elements.kanaMasteryScrollbar,
  elements.kanaMasteryScrollbarThumb,
  () => !elements.kanaView.hidden && !elements.kanaSetupPage.hidden && !elements.kanaMasteryPanel.hidden,
  "Kana mastery position"
);
window.updateKanaTestScrollbar = createScrollbarController(
  elements.kanaTestScroll,
  elements.kanaTestScrollbar,
  elements.kanaTestScrollbarThumb,
  () => !elements.kanaView.hidden && !elements.kanaSetupPage.hidden && !elements.kanaTestPanel.hidden,
  "Kana Test position"
);
window.updateKanaHistoryScrollbar = createScrollbarController(
  elements.kanaHistoryScroll,
  elements.kanaHistoryScrollbar,
  elements.kanaHistoryScrollbarThumb,
  () => !elements.kanaView.hidden && !elements.kanaSetupPage.hidden && !elements.kanaHistoryPanel.hidden,
  "Kana history position"
);
