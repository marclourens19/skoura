// The scroll frames of Skoura's own pages. createScrollbarController is in
// scrollbar.js, which the Notes window loads too.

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

const updateVocabHomeScrollbar = createScrollbarController(
  elements.vocabHomeScroll,
  elements.vocabHomeScrollbar,
  elements.vocabHomeScrollbarThumb,
  () => !elements.vocabView.hidden && !elements.vocabHomeFrame.hidden,
  "Vocab position"
);
window.updateVocabHomeScrollbar = updateVocabHomeScrollbar;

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
