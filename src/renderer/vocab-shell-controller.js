// Vocab shell: the page's three tabs and which of them shows. Loaded on demand
// by ensureVocabFeature(), before the Home and Practice controllers it hands
// over to. (The old N5 Foundations drill, its practice-set picker and custom
// sets lived beside this until 8 December 2026; Vocab Practice replaced them.)
// Modes, by tab:
//   Home         "decks": the Skoura N5 deck, laid out as Kanji's home; Vocab
//                opens here.
//   Practice     "word-practice": Vocab Practice, laid out as Kanji's
//                (vocab-practice-controller.js).
//   Dictionary   "dictionary": every word learned so far.
let vocabMode = "decks";

const VOCAB_MODE_DESCRIPTIONS = Object.freeze({
  decks: "Every N5 word in one deck, Skoura N5, with short daily reviews.",
  dictionary: "Look up every word you've learned.",
  "word-practice": "Practice the words you've learned, for as long as you like."
});

function setVocabMode(mode) {
  // "practice" was the old drill's mode; anything still asking for it gets
  // Vocab Practice.
  const wanted = mode === "practice" ? "word-practice" : mode;
  vocabMode = Object.hasOwn(VOCAB_MODE_DESCRIPTIONS, wanted) ? wanted : "decks";
  const showHome = ["decks", "dictionary"].includes(vocabMode);
  const showWordPractice = vocabMode === "word-practice";
  [
    [elements.vocabReviewTab, vocabMode === "decks"],
    [elements.vocabPracticeTab, showWordPractice],
    [elements.vocabDictionaryTab, vocabMode === "dictionary"]
  ].forEach(([tab, selected]) => {
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  elements.vocabHomeFrame.hidden = !showHome;
  elements.vocabWordPracticePage.hidden = !showWordPractice;
  elements.vocabPageDescription.textContent = VOCAB_MODE_DESCRIPTIONS[vocabMode];
  // The deck's cog sits beside the tabs on every tab; Vocab Home hides it
  // while a study round is open.
  // Vocab Home loads on demand; if it isn't ready yet it draws itself when
  // it is (vocab-home-controller.js, at the end).
  if (showHome) rendererControllers.get("vocab-home")?.show(vocabMode);
  // Vocab Practice draws its set up when its tab opens, and leaves a round
  // or its results when another tab does.
  if (showWordPractice) rendererControllers.get("vocab-practice")?.render();
  else rendererControllers.get("vocab-practice")?.leave();
}

elements.vocabReviewTab.addEventListener("click", () => setVocabMode("decks"));
elements.vocabPracticeTab.addEventListener("click", () => setVocabMode("word-practice"));
elements.vocabDictionaryTab.addEventListener("click", () => setVocabMode("dictionary"));

registerRendererController("vocab-shell", {
  elements: ownRendererElements({
    names: ["vocabReviewTab", "vocabPracticeTab", "vocabDictionaryTab", "vocabWordPracticePage", "vocabPageDescription"]
  }),
  render: () => setVocabMode(vocabMode)
});
