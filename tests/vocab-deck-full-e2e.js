"use strict";
// Every Skoura N5 card, studied in a real window.
//
// Part 1, every card: the deck is studied through Study Now in batches of 50
// new cards (the cog's highest choice), each card flipped with Space and
// rated Easy with 4. Each card must show, on the front, its word and its
// sentence with the word marked, and no furigana, meaning, audio or picture;
// on the back, furigana over every kanji of the sentence, the meaning and
// English from the card file, Word and Sentence audio, its picture (loaded,
// not broken), Image source on いらすとや and Learn more on Jisho, and the
// four ratings with their times. All 1,261 must come up, each once.
//
// Part 2, the screens around the cards: Home's numbers and cards after a
// study day, Again bringing a card back, the done screen, the cog on every
// tab and its settings, the Japanese font on cards and in Practice, the
// Dictionary (search, word types, Known) and a Practice round with deck
// words. Set SKOURA_REVIEW_SCREENSHOTS to a folder to save screenshots.
const assert = require("assert"), fs = require("fs"), path = require("path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "vocab-deck-full");
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  await win.loadFile(path.resolve(__dirname, "../src/index.html"));
  const js = (code) => win.webContents.executeJavaScript(code);
  const dir = process.env.SKOURA_REVIEW_SCREENSHOTS;
  const capture = async (name) => {
    if (!dir) return;
    await js("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,250))))");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${name}.png`), (await win.webContents.capturePage()).toPNG());
  };
  let checks = 0;
  const problems = [];
  const check = (value, label) => { if (value) checks += 1; else problems.push(label); };

  await js(`(async()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());await showView('vocab');return true})()`);
  await js("new Promise(r=>setTimeout(r,600))");

  // ---- Part 1: every card -----------------------------------------------------------
  // The page helpers: the deck in order, a card found by its sentence, and a
  // check of the card on screen, front or back.
  await js(`(()=>{
    window.__deck = window.VocabDeckCards.CARDS.map((card) => card.wordId);
    window.__bySentence = new Map(window.VocabDeckCards.CARDS.map((card) => [window.VocabDeckCards.plain(card.sentence), card]));
    window.__press = (key) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    window.__wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    window.__checkFront = () => {
      const face = document.querySelector("#vocabStudyCard");
      if (!face) return { done: true };
      const sentence = face.querySelector(".vh-card-sentence");
      const card = window.__bySentence.get(sentence?.textContent || "");
      const issues = [];
      if (!card) return { issues: ["sentence on the front matches no card: " + (sentence?.textContent || "(none)")] };
      if (!face.querySelector(".vh-card-word")?.textContent.trim()) issues.push("no word");
      if (!sentence.querySelector(".vh-card-target")) issues.push("word not marked in the sentence");
      if (face.querySelector("rt")) issues.push("furigana on the front");
      if (face.querySelector(".vh-card-answer, .vh-card-meaning, .vh-card-image, .vh-audio")) issues.push("answer showing on the front");
      if (!document.querySelector("#vocabStudyShow")) issues.push("no Show answer button");
      return { id: card.wordId, issues };
    };
    window.__checkBack = async (id) => {
      const card = window.VocabDeckCards.cardFor(id);
      const face = document.querySelector("#vocabStudyCard");
      const issues = [];
      const kanjiParts = card.sentence.flatMap((part) => part.target ? part.parts : [part]).filter((part) => typeof part !== "string").length;
      if (face.querySelectorAll(".vh-card-sentence rt").length !== kanjiParts) issues.push("furigana: " + face.querySelectorAll(".vh-card-sentence rt").length + " of " + kanjiParts);
      if (face.querySelector(".vh-card-meaning")?.textContent !== card.meaning) issues.push("meaning differs");
      if (face.querySelector(".vh-card-english")?.textContent !== card.english) issues.push("English differs");
      if (face.querySelectorAll(".vh-audio").length !== 2) issues.push("not two audio buttons");
      const image = face.querySelector(".vh-card-image");
      if (!image) issues.push("no picture");
      else {
        // Through Skoura's own protocol, never a file path (src/main/picture-store.js).
        if (!image.getAttribute("src").startsWith("skoura-picture://pictures/")) issues.push("picture not served by Skoura's protocol: " + image.getAttribute("src"));
        try { await image.decode(); } catch { /* checked below */ }
        if (!image.complete || !image.naturalWidth) issues.push("picture did not load: " + image.getAttribute("src"));
      }
      const links = [...face.querySelectorAll(".vh-card-link")];
      if (links.length !== 2) issues.push("not two links");
      else {
        if (!/^https:\\/\\/www\\.irasutoya\\.com\\//.test(links[0].href) || links[0].textContent !== "Image source") issues.push("Image source link: " + links[0].href);
        if (!/^https:\\/\\/jisho\\.org\\/search\\//.test(links[1].href) || links[1].textContent !== "Learn more") issues.push("Learn more link: " + links[1].href);
      }
      const rates = [...document.querySelectorAll(".vh-rate")];
      if (rates.map((button) => button.querySelector("strong")?.textContent).join() !== "Again,Hard,Good,Easy") issues.push("ratings");
      if (rates.some((button) => !button.querySelector(".vh-rate-when")?.textContent)) issues.push("a rating has no time");
      return issues;
    };
    return true;
  })()`);

  const total = await js("window.__deck.length");
  const seen = new Map();
  const cardProblems = [];
  const started = Date.now();
  for (let batch = 0; batch * 50 < total; batch += 1) {
    // The cards before this batch are already in review, a month away.
    await js(`(()=>{
      const now = Date.now();
      const cards = {};
      window.__deck.slice(0, ${batch * 50}).forEach((id) => { cards[id] = { state: "review", due: now + 30 * 86400000, interval: 30, stability: 30, difficulty: 5, last: now, reps: 2, lapses: 0, step: 0 }; });
      saveJson(VOCAB_SRS_KEY, { version: 1, cards, log: [] });
      saveJson(VOCAB_DECK_SETTINGS_KEY, { newPerDay: 50, maxReviews: 9999, retention: 0.9, autoplay: false, cardFont: "rounded" });
      setVocabMode("dictionary");
      setVocabMode("decks");
      document.querySelector("#vocabDeckStudy").click();
      return true;
    })()`);
    await js("window.__wait(150)");
    for (let index = 0; index < 60; index += 1) {
      const front = await js("window.__checkFront()");
      if (front.done) break;
      if (!front.id) { cardProblems.push(...front.issues); break; }
      if (seen.has(front.id)) { cardProblems.push(`${front.id}: came up twice`); break; }
      seen.set(front.id, true);
      front.issues.forEach((issue) => cardProblems.push(`${front.id} front: ${issue}`));
      await js("window.__press(' ')");
      const back = await js(`window.__checkBack(${JSON.stringify(front.id)})`);
      back.forEach((issue) => cardProblems.push(`${front.id} back: ${issue}`));
      if (batch === 0 && index === 0) await capture("card-first-back");
      await js("window.__press('4')");
    }
    if (batch === 0) await capture("batch-done");
    await js(`document.querySelector("#vocabHeaderBack")?.click()`);
  }
  check(seen.size === total, `every card came up (${seen.size} of ${total})`);
  check(!cardProblems.length, `every card is whole (${cardProblems.length} problems)`);
  const cardSeconds = Math.round((Date.now() - started) / 1000);

  // ---- Part 2: the screens around the cards -------------------------------------
  await js(`(()=>{localStorage.removeItem(VOCAB_SRS_KEY);saveJson(VOCAB_DECK_SETTINGS_KEY,{newPerDay:10,maxReviews:9999,retention:0.9,autoplay:false,cardFont:"rounded"});setVocabMode("dictionary");setVocabMode("decks");return true})()`);
  const home = () => js(`(()=>{const d=document.querySelector("#vocabDecksPage");return {counts:[...d.querySelectorAll("#vocabDeckCounts [data-count]")].map(c=>c.textContent).join("/"),total:d.querySelector(".vh-spread-total")?.textContent,studied:d.querySelector(".vh-studied .kh-forecast-row .kh-forecast-count")?.textContent,memory:d.querySelector(".vh-memory-card .kh-gauge-value")?.textContent,memoryLabel:d.querySelector(".vh-memory-card .kh-gauge-label")?.textContent,forgotten:d.querySelector(".vh-memory-card .kh-stat-row div:last-child dd")?.textContent,bar:[...d.querySelectorAll(".vh-spread-part")].map(p=>p.dataset.stage).join(),practice:d.querySelector(".vh-practice-card .kh-headline-count")?.textContent,studyDisabled:d.querySelector("#vocabDeckStudy").disabled}})()`);
  const fresh = await home();
  check(fresh.counts === "10/0/0" && fresh.total === "0 of 1,261 learned" && fresh.studied === "0" && fresh.memory === "None yet" && fresh.memoryLabel === "No reviews yet" && fresh.forgotten === "0" && fresh.bar === "new" && fresh.practice === "0" && !fresh.studyDisabled, `a new learner's Home: 10 new, nothing learned, an all-blue bar, Memory waiting for reviews (${JSON.stringify(fresh)})`);
  await capture("home-new");

  // A study day: Again on the first card brings it back; Hard repeats a step;
  // Good and Easy; then the done screen once the 1m and 10m steps are waited out.
  await js(`document.querySelector("#vocabDeckStudy").click()`);
  const first = await js("window.__checkFront().id");
  await js("window.__press(' ')");
  const times = await js(`[...document.querySelectorAll(".vh-rate-when")].map(n=>n.textContent).join("|")`);
  check(times === "<1m|<6m|<10m|4d", `a new card's times are <1m, <6m, <10m, 4d (${times})`);
  await js("window.__press('1')");
  const ratedOrder = [first];
  for (let index = 0; index < 30; index += 1) {
    const front = await js("window.__checkFront()");
    if (front.done) break;
    ratedOrder.push(front.id);
    await js("window.__press(' ')");
    await js(`window.__press(${JSON.stringify(index % 4 === 0 ? "2" : index % 4 === 1 ? "3" : "4")})`);
  }
  check(ratedOrder.filter((id) => id === first).length >= 2, "a card rated Again comes back the same day");
  const done = await js(`Boolean(document.querySelector("#vocabStudyDone")) && /answered/.test(document.querySelector("#vocabStudyDoneNote").textContent)`);
  check(done, "the done screen says how many were answered");
  await capture("study-done");
  await js(`document.querySelector("#vocabStudyDone").click()`);
  const after = await home();
  check(after.studied === "10" && after.memory === "None yet" && after.practice === "10" && after.bar.split(",").length >= 2, `after a day: 10 words studied, no reviews yet for Memory, 10 in Practice, a mixed bar (${JSON.stringify(after)})`);
  await capture("home-after-day");

  // The cog: on every tab, holding the deck and Practice settings.
  for (const tab of ["#vocabReviewTab", "#vocabPracticeTab", "#vocabDictionaryTab"]) {
    const exists = await js(`Boolean(document.querySelector(${JSON.stringify(tab)}))`);
    if (!exists) continue;
    await js(`document.querySelector(${JSON.stringify(tab)}).click()`);
    await js("window.__wait(150)");
    check(await js(`(()=>{const c=document.querySelector("#vocabHeaderSettings");return !c.hidden && !c.inert && !c.classList.contains("is-placeholder")})()`), `the cog shows on ${tab}`);
  }
  check(await js(`!document.querySelector("#vocabWordPracticeSettingsButton") && ["#vocabDeckNewPerDay","#vocabDeckMaxReviews","#vocabDeckRetention","#vocabDeckCardFont","#vocabDeckAutoplay","#vocabWordPracticeRoundLength","#vocabWordPracticePressEnter"].every(s=>document.querySelector("#vocabDeckSettingsPanel").contains(document.querySelector(s)))`), "one cog holds every Vocab setting");
  await js(`(()=>{setVocabMode("decks");document.querySelector("#vocabDeckSettingsButton").click();const f=document.querySelector("#vocabDeckCardFont");f.value="mincho";f.dispatchEvent(new Event("change",{bubbles:true}));const n=document.querySelector("#vocabDeckNewPerDay");n.value="20";n.dispatchEvent(new Event("change",{bubbles:true}));return true})()`);
  await capture("cog-open");
  check(await js(`(()=>{const s=JSON.parse(localStorage.getItem(VOCAB_DECK_SETTINGS_KEY));return s.cardFont==="mincho"&&s.newPerDay===20})()`), "settings save at once");
  check(await js(`document.querySelector("#vocabDeckCounts [data-count='new']").textContent === "10"`), "20 new a day shows on Home at once: 10 more today, after the 10 studied");
  await js(`document.querySelector("#vocabDeckSettingsButton").click()`);
  await js(`document.querySelector("#vocabDeckStudy").click()`);
  check(/Mincho/.test(await js(`getComputedStyle(document.querySelector(".vh-card-word")).fontFamily`)), "the Japanese font changes the study card");
  check(await js(`document.querySelector("#vocabHeaderSettings").hidden && !document.querySelector("#vocabHeaderBack").hidden`), "while studying: Home shows, the cog hides");
  await js(`document.querySelector("#vocabHeaderBack").click()`);

  // The Dictionary: the 10 studied words, search, word types, Known.
  await js(`setVocabMode("dictionary")`);
  await js("window.__wait(150)");
  const dictionary = await js(`(()=>{const d=document.querySelector("#vocabDictionaryPage");return {words:d.querySelectorAll(".vh-dictionary-word").length,total:d.querySelector(".grammar-library-total strong")?.textContent,tags:d.querySelectorAll(".grammar-library-point-where").length,known:d.querySelectorAll(".grammar-library-point-logged").length}})()`);
  check(dictionary.words === 10 && dictionary.total === "10" && dictionary.tags === 0, `the Dictionary holds the 10 studied words, untagged (${JSON.stringify(dictionary)})`);
  check(dictionary.known === 0, `no ✓ after one day: Known takes ${60} days between reviews (${dictionary.known})`);
  const colours = await js(`(()=>{const cards=JSON.parse(localStorage.getItem(VOCAB_SRS_KEY)).cards;return [...document.querySelectorAll(".vh-dictionary-word")].every(c=>c.dataset.stage===VocabSrs.stageOf(cards[c.dataset.wordId])&&c.querySelector(".grammar-library-point-side").dataset.colour===({learning:"terracotta",young:"teal",mature:"green",known:"plum"})[c.dataset.stage])})()`);
  check(colours, "each Dictionary card is in its stage's colour");
  // A word made known (60+ days) turns purple, gets ✓ and shows under Known.
  await js(`(()=>{const store=JSON.parse(localStorage.getItem(VOCAB_SRS_KEY));store.cards[${JSON.stringify(first)}]={...store.cards[${JSON.stringify(first)}],state:"review",interval:75};saveJson(VOCAB_SRS_KEY,store);setVocabMode("word-practice");setVocabMode("dictionary");return true})()`);
  await capture("dictionary");
  await js(`(()=>{const s=document.querySelector("#vocabDictionarySearch");s.value=VocabCourse.wordById(${JSON.stringify(first)}).meanings[0];s.dispatchEvent(new Event("input",{bubbles:true}));return true})()`);
  check(await js(`[...document.querySelectorAll(".vh-dictionary-word")].some(c=>c.dataset.wordId===${JSON.stringify(first)})`), "search finds a studied word by its meaning");
  await js(`(()=>{const s=document.querySelector("#vocabDictionarySearch");s.value="";s.dispatchEvent(new Event("input",{bubbles:true}));[...document.querySelectorAll(".grammar-segment")].find(b=>b.textContent==="Known").click();return true})()`);
  check(await js(`document.querySelectorAll(".vh-dictionary-word").length === 1 && document.querySelector(".vh-dictionary-word").dataset.wordId === ${JSON.stringify(first)} && document.querySelector(".vh-dictionary-word .grammar-library-point-logged") && document.querySelector(".vh-dictionary-word .grammar-library-point-side").dataset.colour === "plum"`), "a known word is purple, has ✓, and Known shows only it");
  check(await js(`[...document.querySelectorAll(".grammar-segment")].map(b=>b.textContent).join()==="Everything,Learning,Young,Mature,Known"`), "the Dictionary filters by stage");
  await js(`[...document.querySelectorAll(".grammar-segment")].find(b=>b.textContent==="Everything").click()`);

  // Practice: the same 10 words, one deck; a short round.
  await js(`setVocabMode("word-practice")`);
  await js("window.__wait(200)");
  check(await js(`document.querySelectorAll("#vocabWordPracticeGroups .kana-cell").length === 10 && document.querySelector("#vocabWordPracticeGroups h2").textContent === "Skoura N510 studied"`), "Practice holds the 10 studied words as one deck");
  check(/Mincho/.test(await js(`getComputedStyle(document.querySelector("#vocabWordPracticeGroups .kana-cell-glyph")).fontFamily`)), "Practice follows the Japanese font");
  check(await js(`[...document.querySelectorAll("[data-vocab-practice-stage]")].map(b=>b.textContent).join()==="Learning 0,Young 9,Mature 0,Known 1" && document.querySelector('[data-vocab-word-id=' + JSON.stringify(${JSON.stringify(first)}) + ']').dataset.colour==="plum"`), "Practice shows each stage with its count, and the known word purple");
  await js(`document.querySelector('[data-vocab-practice-stage="young"]').click()`);
  check(await js(`document.querySelector("#vocabWordPracticeSummaryLine").textContent==="9 words selected" && document.querySelector('[data-vocab-practice-stage="young"]').getAttribute("aria-pressed")==="true"`), "a stage toggle selects that stage's words");
  await js(`document.querySelector('[data-vocab-practice-action="clear"]').click()`);
  await js(`(()=>{document.querySelector('[data-vocab-practice-action="select"]').click();const r=document.querySelector("#vocabWordPracticeRoundLength");r.value="10";r.dispatchEvent(new Event("change",{bubbles:true}));document.querySelector("#vocabWordPracticeStart").click();return true})()`);
  const practice = "rendererControllers.get('vocab-practice')";
  for (let index = 0; index < 10; index += 1) {
    await js(`(()=>{const q=${practice}.question();if(!q)return false;document.querySelector("#vocabWordPracticeInput").value=VocabCourse.wordById(q.id).meanings[0];document.querySelector("#vocabWordPracticeForm").requestSubmit();return true})()`);
    await js("window.__wait(60)");
    await js(`document.querySelector("#vocabWordPracticeNext:not([hidden])")?.click()`);
  }
  check(await js(`${practice}.state() === "results" || ${practice}.state() === "summary" || !${practice}.hasRound()`), `a 10-question round ends (${await js(`${practice}.state()`)})`);
  await capture("practice-results");
  await js(`(()=>{const done=[...document.querySelectorAll("#vocabWordPracticePage button")].find(b=>b.textContent.trim()==="Done"&&b.offsetParent);done?.click();return true})()`);

  // ---- Part 3: a full study day, then the next day's reviews ----------------------
  // The page's clock is moved on (Date.now), as the days pass for a learner.
  // Day 1 on the recommended settings: 10 new cards, each rated Good (into
  // the 10m step, then graduating; the clock jumps past the wait) until Home
  // shows nothing left. Then the clock moves on to the day the first reviews
  // fall due (Good graduates to 4 or 5 days): those come before the day's
  // new cards, and Home follows: Words studied keeps day 1, Memory counts
  // the reviews.
  await js(`(()=>{window.__realNow=window.__realNow||Date.now.bind(Date);window.__offset=0;Date.now=()=>window.__realNow()+window.__offset;localStorage.removeItem(VOCAB_SRS_KEY);saveJson(VOCAB_DECK_SETTINGS_KEY,{newPerDay:10,maxReviews:9999,retention:0.9,autoplay:false,cardFont:"rounded"});setVocabMode("dictionary");setVocabMode("decks");return true})()`);
  const studyAll = async (key) => {
    let answered = 0;
    for (let round = 0; round < 6; round += 1) {
      await js(`(()=>{setVocabMode("dictionary");setVocabMode("decks");const b=document.querySelector("#vocabDeckStudy");if(!b.disabled)b.click();return true})()`);
      for (let index = 0; index < 60; index += 1) {
        const front = await js("window.__checkFront()");
        if (front.done || !front.id) break;
        await js("window.__press(' ')");
        await js(`window.__press(${JSON.stringify(key)})`);
        answered += 1;
      }
      await js(`document.querySelector("#vocabHeaderBack")?.click()`);
      // Learning steps wait 1 or 10 minutes: move the clock past them.
      await js("window.__offset += 11 * 60 * 1000");
    }
    return answered;
  };
  const dayOne = await studyAll("3");
  await js(`(()=>{setVocabMode("dictionary");setVocabMode("decks");return true})()`);
  const afterDayOne = await home();
  const dayOneCards = await js(`Object.values(JSON.parse(localStorage.getItem(VOCAB_SRS_KEY)).cards).map(c=>c.state+":"+c.interval)`);
  check(dayOne === 20 && dayOneCards.length === 10 && dayOneCards.every((card) => card.startsWith("review:")), `day 1: 10 new cards, two Goods each (into the 10m step, then graduate), all in review (${dayOne} answers; ${dayOneCards.join()})`);
  check(afterDayOne.counts === "0/0/0" && afterDayOne.studied === "10", `day 1 done: nothing left today, 10 words studied (${JSON.stringify(afterDayOne)})`);
  await capture("day-1-done");

  // The day the first reviews fall due: they open, with 10 new.
  await js(`(()=>{const first=Math.min(...Object.values(JSON.parse(localStorage.getItem(VOCAB_SRS_KEY)).cards).map(c=>c.due));window.__offset+=first-Date.now()+60*60*1000;return true})()`);
  await js(`(()=>{setVocabMode("dictionary");setVocabMode("decks");return true})()`);
  const dueTomorrow = await js(`(()=>{const day=VocabSrs.dayNumber(Date.now());return Object.values(JSON.parse(localStorage.getItem(VOCAB_SRS_KEY)).cards).filter(c=>VocabSrs.dayNumber(c.due)<=day).length})()`);
  const dayTwoHome = await home();
  check(dayTwoHome.counts === `10/0/${dueTomorrow}`, `review day: 10 new and the ${dueTomorrow} reviews that came due (${dayTwoHome.counts})`);
  check(await js(`[...document.querySelectorAll(".vh-studied .kh-forecast-row")].slice(1).some(row=>row.querySelector(".kh-forecast-count")?.textContent==="10")`), "Words studied still shows day 1's 10");
  await capture("day-2-home");
  const dayTwo = await studyAll("3");
  const dayTwoLog = await js(`(()=>{const day=VocabSrs.dayNumber(Date.now());return JSON.parse(localStorage.getItem(VOCAB_SRS_KEY)).log.filter(e=>VocabSrs.dayNumber(e.at)===day).map(e=>e.from)})()`);
  check(dueTomorrow > 0 && dayTwoLog.filter((from) => from === "review").length === dueTomorrow && dayTwoLog.slice(0, dueTomorrow).every((from) => from === "review") && dayTwoLog.indexOf("new") === dueTomorrow, `review day: the ${dueTomorrow} reviews come before the new cards (${dayTwo} answers)`);
  await js(`(()=>{setVocabMode("dictionary");setVocabMode("decks");return true})()`);
  const afterDayTwo = await home();
  check(afterDayTwo.counts === "0/0/0" && afterDayTwo.memory === "100%" && /On target|Above target/.test(afterDayTwo.memoryLabel), `review day done: Memory counts the reviews (${afterDayTwo.memory}, ${afterDayTwo.memoryLabel})`);
  check(await js(`Object.values(JSON.parse(localStorage.getItem(VOCAB_SRS_KEY)).cards).filter(c=>c.reps>=4).every(c=>c.state==="review"&&c.interval>1)`), "a reviewed card moves further out");
  await capture("day-2-done");
  await js("Date.now = window.__realNow; window.__offset = 0; true");

  check(!errors.length, `no console errors (${errors.slice(0, 3).join(" | ")})`);
  console.log(`Vocab deck full e2e: ${checks} checks passed, ${problems.length} failed; every card studied in ${cardSeconds}s.`);
  if (cardProblems.length) console.log(`Card problems (${cardProblems.length}):\n${cardProblems.slice(0, 60).join("\n")}`);
  if (problems.length) console.log(`Failed:\n${problems.join("\n")}`);
  win.destroy();
  app.exit(problems.length ? 1 : 0);
});
