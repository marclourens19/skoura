// The Notes host: the only ways the Notes scripts reach the rest of Skoura.
//
// The Notes scripts run in two pages: inside Skoura's own window, and alone
// in the Notes window, which has none of Skoura's study state. So they never
// read Skoura's shared globals; each page hands them the same small, named
// set of calls instead. Inside Skoura, feature-loader.js fills them in.
//
//   store           the notes on disk: load and save the notebook and its
//                   pages, keep a picture (addPicture), read a journal
//                   day's study (studyDay) and where the learner stands in
//                   each section (studyProgress)
//   openSkouraLink  open what a Skoura link points at (a lesson, a kanji...)
//   linkCatalogue   -> a promise of what can be linked: SkouraLinks entries
//   todayStudy      today, by Skoura's clock: { date: "yyyy-mm-dd" }
//   lock            { isOn(), onChange(listener) -> stop }: Notes is closed
//                   while a test is running

(function exposeNotesHost(root) {
  "use strict";

  const STORE_CALLS = Object.freeze([
    "loadNotebook", "saveNotebook", "loadPage", "savePage", "deletePage",
    "restoreBegin", "restoreEnd", "exportMarkdown"
  ]);
  // Not every page offers these; without one, its calls answer "can't".
  const OPTIONAL_ANSWERS = Object.freeze({
    addPicture: "Pictures can't be added here.",
    studyDay: "The day's study can't be read here.",
    studyProgress: "Your progress can't be read here."
  });
  const OPTIONAL_STORE_CALLS = Object.freeze(Object.keys(OPTIONAL_ANSWERS));
  const CALLS = Object.freeze(["store", "openSkouraLink", "linkCatalogue", "todayStudy", "lock"]);

  function need(ok, message) {
    if (!ok) throw new TypeError(`Notes host: ${message}`);
  }

  function create(calls) {
    need(calls && typeof calls === "object", "the calls must be an object.");
    const extra = Object.keys(calls).filter((name) => !CALLS.includes(name));
    need(!extra.length, `${extra.join(", ")} is not one of the Notes calls.`);
    const { store, openSkouraLink, linkCatalogue, todayStudy, lock } = calls;
    need(store && typeof store === "object", "store is missing.");
    STORE_CALLS.forEach((name) => need(typeof store[name] === "function", `store.${name} is missing.`));
    need(typeof openSkouraLink === "function", "openSkouraLink is missing.");
    need(typeof linkCatalogue === "function", "linkCatalogue is missing.");
    need(typeof todayStudy === "function", "todayStudy is missing.");
    need(lock && typeof lock.isOn === "function" && typeof lock.onChange === "function", "lock needs isOn and onChange.");
    return Object.freeze({
      store: Object.freeze(Object.fromEntries([
        ...STORE_CALLS.map((name) => [name, (...args) => store[name](...args)]),
        ...OPTIONAL_STORE_CALLS.map((name) => [name, (...args) => (typeof store[name] === "function"
          ? Promise.resolve().then(() => store[name](...args))
          : Promise.resolve({ ok: false, error: OPTIONAL_ANSWERS[name] }))])
      ])),
      openSkouraLink: (ref) => openSkouraLink(ref),
      linkCatalogue: () => Promise.resolve().then(() => linkCatalogue()),
      todayStudy: () => todayStudy(),
      lock: Object.freeze({
        isOn: () => Boolean(lock.isOn()),
        onChange: (listener) => lock.onChange(listener)
      })
    });
  }

  root.NotesHost = Object.freeze({ CALLS, STORE_CALLS, OPTIONAL_STORE_CALLS, create });
})(window);
