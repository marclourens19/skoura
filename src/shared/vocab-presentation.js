(function initVocabPresentation(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VocabPresentation = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  function visibleText(word) {
    return (Array.isArray(word?.segments) ? word.segments : [])
      .map((segment) => typeof segment === "string" ? segment : String(segment?.base || ""))
      .join("");
  }

  function renderWord(container, word, { showFurigana = true } = {}) {
    if (!container || !word) return;
    const ownerDocument = container.ownerDocument || document;
    const nodes = (Array.isArray(word.segments) ? word.segments : []).map((segment) => {
      if (typeof segment === "string") return ownerDocument.createTextNode(segment);
      if (!showFurigana) return ownerDocument.createTextNode(segment.base);

      const ruby = ownerDocument.createElement("ruby");
      const base = ownerDocument.createElement("rb");
      const reading = ownerDocument.createElement("rt");
      base.textContent = segment.base;
      reading.textContent = segment.reading;
      ruby.append(base, reading);
      return ruby;
    });
    container.replaceChildren(...nodes);
    // A quiz prompt must never expose its reading or meaning to assistive
    // technology before the learner answers.
    container.setAttribute("aria-label", visibleText(word));
  }

  function directionCopy(direction) {
    if (direction === "meaning") {
      return {
        mode: "Meaning recall",
        label: "Type the English meaning",
        placeholder: "English meaning"
      };
    }
    if (direction === "reading") {
      return {
        mode: "Reading practice",
        label: "Type the reading in kana or romaji",
        placeholder: "Kana or romaji"
      };
    }
    return {
      mode: "Flexible recall",
      label: "Type the English meaning, kana, or romaji",
      placeholder: "Meaning, kana, or romaji"
    };
  }

  function canonicalAnswer(word, direction) {
    if (direction === "meaning") return word.meanings[0];
    if (direction === "reading") return word.romaji[0];
    return `${word.meanings[0]} or ${word.romaji[0]}`;
  }

  return {
    visibleText,
    renderWord,
    directionCopy,
    canonicalAnswer
  };
});
