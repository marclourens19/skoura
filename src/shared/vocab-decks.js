(function exposeVocabDecks(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VocabDecks = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDecks() {
  "use strict";

  // The learner's own Vocab decks, listed under My decks. For now there is
  // one, Skoura N5 Vocab, which will hold every N5 word: a lesson's Send to
  // Anki button, or passing a lesson quiz or unit test, adds its words. Each
  // word gets a meaning card, and a "say it" card when the lesson has you
  // say it. A word missed in the lesson is flagged to come back sooner.
  // anki is "waiting" until the word has been sent to Anki itself.
  //
  // Saved under japanese-vocab-decks-v1:
  //   { version: 1, decks: { "skoura-vocab": { name, createdAt,
  //       cards: { "<wordId>": { addedAt, lessonId, say, flagged, anki } } } } }
  //
  // Pure: the renderer passes in the saved record, the lesson and the time.

  const VERSION = 1;
  const MAIN_DECK = "skoura-vocab";
  const MAIN_DECK_NAME = "Skoura N5 Vocab";
  const WORD_ID = /^[\w-]{1,80}$/;
  const LESSON_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  const isPlainObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const count = (value) => Math.max(0, Number(value) || 0);

  function emptyDeck(id = MAIN_DECK) {
    return { name: id === MAIN_DECK ? MAIN_DECK_NAME : id, createdAt: 0, cards: {} };
  }

  function normaliseDeck(id, value) {
    const source = isPlainObject(value) ? value : {};
    const deck = emptyDeck(id);
    // The main deck keeps its own name; it was called Skoura Vocab before.
    if (id !== MAIN_DECK && typeof source.name === "string" && source.name.trim()) deck.name = source.name.trim().slice(0, 80);
    deck.createdAt = count(source.createdAt);
    Object.entries(isPlainObject(source.cards) ? source.cards : {}).forEach(([wordId, card]) => {
      if (!WORD_ID.test(wordId) || !isPlainObject(card)) return;
      deck.cards[wordId] = {
        addedAt: count(card.addedAt),
        lessonId: LESSON_ID.test(card.lessonId || "") ? card.lessonId : "",
        say: card.say === true,
        flagged: card.flagged === true,
        anki: card.anki === "sent" ? "sent" : "waiting"
      };
    });
    return deck;
  }

  // Always holds Skoura Vocab, empty until a lesson adds to it.
  function normalise(value) {
    const source = isPlainObject(value) ? value : {};
    const decks = {};
    Object.entries(isPlainObject(source.decks) ? source.decks : {}).forEach(([id, deck]) => {
      if (LESSON_ID.test(id)) decks[id] = normaliseDeck(id, deck);
    });
    if (!decks[MAIN_DECK]) decks[MAIN_DECK] = emptyDeck();
    return { version: VERSION, decks };
  }

  function mainDeck(record) {
    return record.decks[MAIN_DECK];
  }

  // The lesson's words that are not in the deck yet.
  function missingWords(record, lesson) {
    const cards = mainDeck(record).cards;
    return (lesson?.words || []).filter((id) => !cards[id]);
  }

  function hasLesson(record, lesson) {
    return Boolean(lesson?.words?.length) && !missingWords(record, lesson).length;
  }

  // Adds a lesson's words to Skoura N5 Vocab. Words already in it keep their
  // card; a word the lesson has you say gains its "say it" card, and a flag
  // is added, never taken away. Returns how many words were added.
  // options: { say: word ids with a "say it" card, flagged: word ids }
  function addLesson(record, lesson, now, { say = [], flagged = [] } = {}) {
    const deck = mainDeck(record);
    const missing = missingWords(record, lesson);
    if (missing.length && !deck.createdAt) deck.createdAt = count(now);
    missing.forEach((id) => { deck.cards[id] = { addedAt: count(now), lessonId: lesson.id, say: false, flagged: false, anki: "waiting" }; });
    (lesson?.words || []).forEach((id) => {
      const card = deck.cards[id];
      if (say.includes(id)) card.say = true;
      if (flagged.includes(id)) card.flagged = true;
    });
    return missing.length;
  }

  // Words Anki now has are marked sent (from the old Send to Anki). Returns
  // how many changed.
  function markSent(record, ids) {
    const cards = mainDeck(record).cards;
    let changed = 0;
    (ids || []).forEach((id) => {
      if (cards[id] && cards[id].anki !== "sent") { cards[id].anki = "sent"; changed += 1; }
    });
    return changed;
  }

  // How many words are waiting to go to Anki.
  function waitingCount(record) {
    return Object.values(mainDeck(record).cards).filter((card) => card.anki !== "sent").length;
  }

  // What My decks shows: the card count and, in course order, each lesson
  // with how many of its words are in the deck.
  function summary(record, lessons) {
    const deck = mainDeck(record);
    const ids = Object.keys(deck.cards);
    // sent: how many of the lesson's words Anki has; waiting: the deck's
    // words saved in Skoura that haven't reached Anki yet.
    const byLesson = lessons
      .map((lesson) => {
        const inDeck = lesson.words.filter((id) => deck.cards[id]);
        return { lesson, cards: inDeck.length, sent: inDeck.filter((id) => deck.cards[id].anki === "sent").length };
      })
      .filter((row) => row.cards > 0);
    const waiting = ids.filter((id) => deck.cards[id].anki !== "sent").length;
    return { id: MAIN_DECK, name: deck.name, cards: ids.length, waiting, lessons: byLesson, createdAt: deck.createdAt };
  }

  return Object.freeze({ VERSION, MAIN_DECK, MAIN_DECK_NAME, normalise, mainDeck, missingWords, hasLesson, addLesson, markSent, waitingCount, summary });
});
