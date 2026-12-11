"use strict";
// Vocab Practice in a real window: the set up as Kanji Practice's (every word
// seen in the deck or from a completed lesson, as one deck, picked one at a
// time or all at once), an
// endless round as Kana's, word progress saved with every answer, and the
// summary. Set SKOURA_REVIEW_SCREENSHOTS to a folder to save screenshots.
const assert = require("assert"), fs = require("fs"), path = require("path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "vocab-practice");
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1280, height: 860, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  const js = (code) => win.webContents.executeJavaScript(code);
  const frame = () => js("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");
  const dir = process.env.SKOURA_REVIEW_SCREENSHOTS;
  const capture = async (name) => {
    if (!dir) return;
    await frame();
    await new Promise((resolve) => setTimeout(resolve, 300));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${name}.png`), (await win.webContents.capturePage()).toPNG());
  };
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  const $ = (selector) => `document.querySelector(${JSON.stringify(selector)})`;
  const practice = "rendererControllers.get('vocab-practice')";
  const vocabFontSaved = (font) => font === "mincho";

  // Kanji Practice's footer sits at the bottom of the window, as Kana's and
  // Vocab's do.
  await js(`(async()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());await showView('kanji');document.querySelector('#kanjiPracticeTab').click();return true})()`);
  await frame();
  check(await js(`(()=>{const footer=document.querySelector('#kanjiPracticePage .practice-setup-footer').getBoundingClientRect();const page=document.querySelector('#kanjiPracticePage').getBoundingClientRect();return page.bottom>innerHeight-60 && footer.bottom>page.bottom-40})()`), "Kanji Practice's footer is at the bottom");
  await capture("kanji-practice-footer");

  await js(`(async()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());await showView('vocab');return true})()`);
  await js(`${$("#vocabPracticeTab")}.click()`);
  await frame();

  // ---- No completed lessons: Grammar's empty state (the Lessons tab, and
  // its Start lesson button, were removed on 26 November 2026).
  check(await js(`${$("#vocabPracticeTab")}.getAttribute('aria-selected')==='true' && !${$("#vocabWordPracticePage")}.hidden && ${$("#vocabHomeFrame")}.hidden && !document.querySelector("#vocabPracticePage")`), "the Practice tab opens Vocab Practice");
  check(await js(`${practice}.state()==='setup' && !document.querySelector('#vocabWordPracticeGroups .kana-cell') && ${$("#vocabWordPracticeStart")}.disabled`), "nothing to pick before a lesson is completed");
  check(await js(`Boolean(document.querySelector('#vocabWordPracticeGroups .grammar-log-empty .grammar-log-empty-art')) && !document.querySelector("#vocabWordPracticeStartLesson")`), "Grammar's empty state, with no lesson button");
  await capture("vocab-practice-empty");
  // ---- Unit 1 Lessons 1 and 2 completed: their 12 words, and no others.
  const lessonIds = await js(`(()=>{const [one,two,three]=VocabCourse.UNITS[0].lessons;[one,two].forEach(l=>l.words.forEach(id=>WordProgress.recordLesson(wordProgress,id,'done',Date.now())));saveWordProgress();return {learned:[...one.words,...two.words],later:three.words}})()`);
  await js(`setVocabMode('word-practice')`);
  await frame();
  check(await js(`document.querySelectorAll('#vocabWordPracticeGroups .kana-cell').length===12 && [...document.querySelectorAll('#vocabWordPracticeGroups .kana-cell')].every(c=>${JSON.stringify(lessonIds.learned)}.includes(c.dataset.vocabWordId))`), "the 12 words of Lessons 1 and 2, as Kanji's tiles");
  check(await js(`!${JSON.stringify(lessonIds.later)}.some(id=>document.querySelector('[data-vocab-word-id="'+id+'"]'))`), "a lesson not yet completed adds no words");
  check(await js(`document.querySelectorAll('#vocabWordPracticeGroups .kana-table-section').length===1 && !document.querySelector('#vocabWordPracticeGroups [data-vocab-practice-lesson]') && ${$("#vocabWordPracticeGroups h2")}.textContent==='Skoura N512 studied'`), "one deck: every word together, no units or lessons");
  check(await js(`[...document.querySelectorAll('#vocabWordPracticeGroups .kana-cell')].every(c=>c.getAttribute('aria-pressed')==='false') && ${$("#vocabWordPracticeSummaryLine")}.textContent==='0 words selected'`), "nothing selected to start with");

  // One at a time, then Select all and Clear.
  await js(`document.querySelector('[data-vocab-word-id="vocab-konnichiwa"]').click()`);
  check(await js(`${$("#vocabWordPracticeSummaryLine")}.textContent==='1 word selected' && document.querySelector('[data-vocab-word-id="vocab-konnichiwa"]').getAttribute('aria-pressed')==='true' && !${$("#vocabWordPracticeStart")}.disabled`), "one word picked");
  await js(`document.querySelector('[data-vocab-practice-action="select"]').click()`);
  check(await js(`${$("#vocabWordPracticeSummaryLine")}.textContent==='12 words selected'`), "Select all picks every word");
  await js(`document.querySelector('[data-vocab-practice-action="clear"]').click()`);
  check(await js(`${$("#vocabWordPracticeSummaryLine")}.textContent==='0 words selected' && ${$("#vocabWordPracticeStart")}.disabled`), "Clear empties it");
  await js(`document.querySelector('[data-vocab-practice-action="select"]').click()`);
  check(await js(`vocabData.wordPractice.selected.length===12 && JSON.parse(localStorage.getItem(VOCAB_PRACTICE_KEY)).wordPractice.selected.length===12`), "the choice is saved");
  check(await js(`${$("#vocabWordPracticeRoundLength")}.value==='endless' && ${$("#vocabWordPracticeMode")}.textContent==='Meaning · Until I end the session'`), "rounds run until the learner ends them, as Kana's");
  // One cog for Vocab, beside the tabs: Practice's round settings are in it.
  check(await js(`!document.querySelector('#vocabWordPracticeSettingsButton') && !${$("#vocabHeaderSettings")}.classList.contains('is-placeholder')`), "Practice has no cog of its own; the Vocab cog shows");
  await js(`${$("#vocabDeckSettingsButton")}.click()`);
  check(await js(`!${$("#vocabDeckSettingsPanel")}.hidden && ${$("#vocabDeckSettingsPanel")}.contains(${$("#vocabWordPracticeRoundLength")}) && [...${$("#vocabWordPracticeRoundLength")}.options].map(o=>o.value).join()==='endless,all,10,20,50'`), "the Vocab cog holds Practice's round lengths");
  check(await js(`[...${$("#vocabDeckCardFont")}.options].map(o=>o.value).join()==='rounded,gothic,ud,mincho,textbook' && ${$("#vocabDeckCardFont")}.value==='rounded'`), "one Japanese font for cards and Practice");
  await capture("vocab-practice-setup-settings");
  const tileFont = () => js(`getComputedStyle(document.querySelector('#vocabWordPracticeGroups .kana-cell-glyph')).fontFamily`);
  check(/Zen Maru Gothic/.test(await tileFont()), "rounded to start with, whatever Kanji's font is");
  await js(`(()=>{const select=${$("#vocabDeckCardFont")};select.value='mincho';select.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  check(/Mincho/.test(await tileFont()) && vocabFontSaved(await js(`JSON.parse(localStorage.getItem(VOCAB_DECK_SETTINGS_KEY)).cardFont`)), "choosing Mincho changes the words and is saved");
  check(await js(`document.documentElement.dataset.kanjiFont!=='mincho'`), "Kanji's font is left alone");
  await js(`(()=>{const select=${$("#vocabDeckCardFont")};select.value='rounded';select.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  await js(`${$("#vocabDeckSettingsButton")}.click()`);
  await capture("vocab-practice-setup");

  // ---- An endless round.
  await js(`${$("#vocabWordPracticeStart")}.click()`);
  await frame();
  check(await js(`${practice}.state()==='practice' && ${practice}.hasRound() && ${$("#vocabView")}.classList.contains('is-practice-focus') && document.querySelector('.desktop-shell').classList.contains('is-focus-practice')`), "the round fills the window, as Kanji's");
  check(await js(`${$("#vocabWordPracticeTrack")}.hidden && ${$("#vocabWordPracticeProgress")}.parentElement.hidden`), "an endless round shows no end to count towards");
  const answerWith = (text) => js(`(()=>{${$("#vocabWordPracticeInput")}.value=${JSON.stringify(text)};${$("#vocabWordPracticeForm")}.requestSubmit();return ${practice}.question()})()`);
  const meaningOf = (id) => js(`VocabCourse.wordById(${JSON.stringify(id)}).meanings[0]`);
  const firstStats = await js(`JSON.stringify(WordProgress.knowPart(wordProgress, ${practice}.question().id))`);
  let missedId = "";
  let missedAt = 0;
  let cameBackAt = 0;
  const seen = new Set();
  for (let index = 1; index <= 40; index += 1) {
    const question = await js(`${practice}.question()`);
    seen.add(question.id);
    if (missedId && question.id === missedId && !cameBackAt && index > missedAt) cameBackAt = index;
    if (index === 4) {
      missedId = question.id;
      missedAt = index;
      const after = await answerWith("banana");
      check(after.state === "missed" && after.id === missedId, "a miss stays on screen");
      check(await js(`!${$("#vocabWordPracticeFeedback")}.hidden && ${$("#vocabWordPracticeFeedback")}.classList.contains('is-wrong')`), "and shows the answer");
      await capture("vocab-practice-round-missed");
      await answerWith(await meaningOf(question.id));
      continue;
    }
    if (index === 2) await capture("vocab-practice-round");
    await answerWith(await meaningOf(question.id));
  }
  check(await js(`${practice}.state()==='practice'`), "40 answers in, the endless round is still going");
  // An endless round picks each word at random, weighted, so 40 answers can
  // miss one of the 12 by chance (about one round in four, simulated); it
  // never strays outside them and moves across most. "Every word once"
  // below is the round that must show them all.
  check([...seen].every((id) => lessonIds.learned.includes(id)), "only the selected words come up");
  check(seen.size >= 8, `and most of them, picked at random (${seen.size} of 12)`);
  check(cameBackAt > missedAt && cameBackAt - missedAt <= 6, `a missed word comes back a few questions later (${missedAt} → ${cameBackAt})`);
  check(await js(`${$("#vocabWordPracticeScore")}.textContent==='39/40'`), "the score counts first attempts only");
  const progress = await js(`(()=>{const saved=WordProgress.normalise(JSON.parse(localStorage.getItem(WORD_PROGRESS_KEY)));return ${JSON.stringify(lessonIds.learned)}.reduce((sum,id)=>sum+(WordProgress.knowPart(saved,id)?.correct||0)+(WordProgress.knowPart(saved,id)?.incorrect||0),0)})()`);
  check(progress === 40, `every answer is saved to word progress (${progress})`);
  check(await js(`WordProgress.knowPart(WordProgress.normalise(JSON.parse(localStorage.getItem(WORD_PROGRESS_KEY))), ${JSON.stringify(missedId)}).incorrect===1`), "the miss is recorded against its word");
  check(firstStats === "null", "no progress before the round");

  // ---- End session: the summary.
  await js(`${$("#vocabWordPracticeEnd")}.click()`);
  await frame();
  check(await js(`${practice}.state()==='summary' && ${$("#vocabWordPracticeResultsScore")}.textContent==='39 / 40' && ${$("#vocabWordPracticeResultsAccuracy")}.textContent==='98%'`), "the summary has the score");
  check(await js(`${$("#vocabWordPracticeMissed")}.children.length===1 && !${$("#vocabWordPracticeMissed")}.hidden && ${$("#vocabWordPracticeResultsMeta")}.textContent==='12 words · Meaning'`), "and the missed word");
  check(await js(`vocabData.foundation.sessions[0].kind==='word-practice' && vocabData.foundation.sessions[0].answers===40 && vocabData.foundation.sessions[0].roundLength==='endless'`), "the round joins Vocab's practice sessions");
  await capture("vocab-practice-summary");
  await js(`${$("#vocabWordPracticeDone")}.click()`);
  await frame();
  check(await js(`${practice}.state()==='setup' && !${$("#vocabView")}.classList.contains('is-practice-focus') && !document.querySelector('.desktop-shell').classList.contains('is-focus-practice')`), "Done returns to the set up");

  // ---- Every word once, answered in Japanese: it ends by itself.
  await js(`document.querySelector('[data-vocab-practice-ask="japanese"]').click()`);
  await js(`(()=>{const select=${$("#vocabWordPracticeRoundLength")};select.value='all';select.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  await js(`${$("#vocabWordPracticeStart")}.click()`);
  await frame();
  check(await js(`${$("#vocabWordPracticeProgress")}.textContent==='Question 1 of 12' && ${$("#vocabWordPracticePrompt")}.lang==='en'`), "an English prompt, twelve questions");
  await capture("vocab-practice-round-japanese");
  for (let index = 0; index < 12; index += 1) {
    const id = (await js(`${practice}.question()`)).id;
    await answerWith(await js(`VocabCourse.wordById(${JSON.stringify(id)}).romaji[0]`));
  }
  check(await js(`${practice}.state()==='summary' && ${$("#vocabWordPracticeResultsScore")}.textContent==='12 / 12' && ${$("#vocabWordPracticeNoMisses")}.hidden===false`), "every word once, then the summary");
  await js(`${$("#vocabWordPracticeDone")}.click()`);

  // ---- Leaving part way keeps the answers, as Kana does.
  await js(`${$("#vocabWordPracticeStart")}.click()`);
  await frame();
  const id = (await js(`${practice}.question()`)).id;
  await answerWith(await js(`VocabCourse.wordById(${JSON.stringify(id)}).kana`));
  await js(`setVocabMode('decks')`);
  check(await js(`${practice}.state()==='setup' && vocabData.foundation.sessions[0].answers===1 && !document.querySelector('.desktop-shell').classList.contains('is-focus-practice')`), "another tab ends the round and keeps its answer");

  check(!errors.length, `no console errors: ${errors.join(" | ")}`);
  process.stdout.write(`Vocab Practice e2e passed (${checks} checks)\n`);
  app.exit(0);
}).catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});
