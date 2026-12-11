// Links into Skoura from Notes: the catalogue of what can be linked, built
// from Skoura's own data (shared/skoura-links.js does the building), and
// opening a link at its place. Loaded with Notes, in Skoura's window only:
// Notes asks for both through its host (renderer/notes-host.js).

let skouraCatalogueLoading = null;

// Every lesson, unit, unit test, kana row, kanji, word and book, and the
// Exam, as SkouraLinks entries. The data loads the first time it's asked
// for, then stays.
function skouraLinkCatalogue() {
  if (!skouraCatalogueLoading) {
    skouraCatalogueLoading = buildSkouraCatalogue().catch((error) => {
      skouraCatalogueLoading = null;
      throw error;
    });
  }
  return skouraCatalogueLoading;
}

async function buildSkouraCatalogue() {
  await loadFeatureScripts([
    "shared/skoura-links.js",
    "shared/grammar-lessons-engine.js",
    "shared/grammar-lessons-checked.js",
    "shared/n5-vocabulary-data.js",
    "shared/answer-matching.js",
    "shared/kanji-foundation-data.js",
    "shared/vocab-supplement-data.js",
    "shared/vocab-course-data.js",
    "shared/vocab-course.js"
  ]);
  const engine = window.GrammarLessonsEngine;
  const data = window.GrammarLessonsData;
  const unitIds = new Set(data.UNITS.map((unit) => unit.id));
  // Lessons in Grammar's own order and numbering, units as its home counts them.
  // Built while the learner works in Notes, so it gives the page back often.
  const lessons = await engine.loadLessonsInSteps(data.LESSONS, { warn: () => {}, knownUnit: (id) => unitIds.has(id), checked: data.CHECKED === true });
  await skouraRefsNextTask();
  const tested = new Set(data.UNIT_TESTS.filter((test) => test.questions?.length).map((test) => test.unit));
  const units = engine.groupByUnit(lessons, data.UNITS)
    .map((group, index) => ({ unit: group.unit, number: index + 1 }))
    .filter((row) => row.unit)
    .map(({ unit, number }) => ({ id: unit.id, number, title: unit.title, description: unit.description, hasTest: tested.has(unit.id) }));
  const kana = ["hiragana", "katakana"].flatMap((script) => KanaData.kanaRows(script).map((row) => ({
    script, id: row.id, label: row.label, kana: row.kana.map((item) => item.character)
  })));
  const kanji = KanjiFoundation.ENTRIES.map((entry) => ({
    character: entry.character, meanings: entry.meanings, on: entry.onReadings, kun: entry.kunReadings
  }));
  const course = window.VocabCourse;
  const words = [...new Set(course.LESSONS.flatMap((lesson) => lesson.words))]
    .map((id) => course.wordById(id))
    .filter(Boolean)
    .map((word) => ({
      id: word.id, expression: word.expression, kana: word.kana, romaji: word.romaji, meanings: word.meanings,
      segments: word.segments.map((segment) => (typeof segment === "string" ? { base: segment, reading: "" } : segment))
    }));
  let books = [];
  try {
    books = (await window.desktop?.listReadingBooks?.() ?? []).map((book) => ({
      id: book.id,
      title: book.title,
      reading: Array.isArray(book.titleRuby) ? book.titleRuby.map(([text, reading]) => reading ?? text).join("") : ""
    }));
  } catch {
    // Without the bookshelf, everything else can still be linked.
  }
  // Each kind is built in its own turn, in the catalogue's order.
  const parts = [
    {
      grammar: {
        lessons: lessons.map((lesson, index) => ({
          id: lesson.id, position: index + 1, title: lesson.title, description: lesson.description, glyph: lesson.glyph || "",
          level: lesson.level, minutes: lesson.minutes, romaji: lesson.romaji || "", colour: engine.lessonColour(index + 1)
        })),
        units
      }
    },
    { kana },
    { kanji },
    { words },
    { books, exam: true }
  ];
  const entries = [];
  for (const part of parts) {
    await skouraRefsNextTask();
    entries.push(...SkouraLinks.build(part));
  }
  return Object.freeze(entries);
}

function skouraRefsNextTask() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// Opens what a link names at its place in Skoura, and says whether it was
// there: a lesson, a unit's page (at its test, for a test), a kana row in
// Kana's setup, a kanji's entry, a word in Vocab's Dictionary, a book, the
// Exam. A lesson or unit still locked shows where it waits in Grammar. When
// it isn't there any more, its section opens instead.
async function openSkouraRef(ref) {
  const type = ref?.type;
  const id = String(ref?.id ?? "");
  try {
    if (type === "grammar-lesson" || type === "grammar-unit" || type === "grammar-test") {
      await showView("grammar");
      const lessons = await ensureGrammarLessonsFeature();
      await setGrammarMode("lessons");
      if (type === "grammar-lesson" ? lessons.openLesson(id)
        : lessons.showUnit(id, { selector: type === "grammar-test" ? `[data-unit-test="${CSS.escape(id)}"]` : "" })) {
        // A test shows its card, even before it can be taken.
        if (type === "grammar-test") {
          requestAnimationFrame(() => document.getElementById(`grammarUnitTestTitle-${id}`)?.closest("[aria-labelledby]")?.scrollIntoView({ block: "center" }));
        }
        return true;
      }
      // Still locked: a note never skips Grammar's order. A lesson shows on
      // its unit's page, or the unit on Grammar's home while it is locked too.
      const data = window.GrammarLessonsData;
      const unit = type === "grammar-lesson" ? data?.LESSONS.find((lesson) => lesson.id === id)?.unit : id;
      const known = Boolean(unit && data?.UNITS.some((each) => each.id === unit));
      if (known && type === "grammar-lesson" && lessons.showUnit(unit)) {
        requestAnimationFrame(() => document.querySelector(`#grammarView [data-lesson-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "center" }));
        return true;
      }
      lessons.showHome(known ? { unitKey: unit } : {});
      if (known) {
        // A locked unit's card has no button to focus: it is shown instead.
        requestAnimationFrame(() => document.getElementById(`grammarUnitCardTitle-${unit}`)?.closest("article")?.scrollIntoView({ block: "center" }));
      }
      return known;
    }
    if (type === "kana-row") {
      await showView("kana");
      return showKanaRow(id);
    }
    if (type === "kanji") {
      await showView("kanji");
      await ensureKanjiFeature();
      return Boolean(window.KanjiHome?.openKanji(id));
    }
    if (type === "word") {
      await showView("vocab");
      return Boolean(rendererControllers.get("vocab-home")?.openWord(id));
    }
    if (type === "book") {
      await showView("reading");
      return await readingShelf.openBookById(Number(id));
    }
    if (type === "exam") {
      await showView("exam");
      return true;
    }
  } catch (error) {
    console.warn(`A note's link could not open: ${error?.message || error}`);
  }
  return false;
}
