"use strict";

// Search over the notes (src/shared/notes-search.js): Japanese-aware
// matching (kana, widths, small kana, long vowels, furigana readings), the
// highlights, how results are grouped and ordered, what is left out (the
// Trash), and how fast it is on 2,000 pages.

const assert = require("node:assert/strict");
const Search = require("../src/shared/notes-search.js");

let checks = 0;
const check = (value, label) => {
  assert.ok(value, label);
  checks += 1;
};
const same = (actual, expected, label) => {
  assert.deepEqual(actual, expected, label);
  checks += 1;
};

const text = (value) => ({ type: "text", text: value });
const ruby = (base, reading) => ({ type: "ruby", attrs: { rt: reading }, content: [text(base)] });
const para = (...content) => ({ type: "paragraph", content });
const doc = (...blocks) => ({ type: "doc", content: blocks });
const link = (label) => ({ type: "skoura_link", attrs: { ref: { type: "kanji", id: "1", label } } });

// ---- Folding ---------------------------------------------------------------------------------

const fold = Search.fold;
same(fold("カタカナ"), fold("かたかな"), "katakana are hiragana");
same(fold("ｶﾞｯｺｳ"), fold("がっこう"), "half-width katakana with a voiced mark");
same(fold("ＮＯＴＥＳ"), "notes", "full-width letters, any case");
same(fold("１２３"), "123", "full-width numbers");
same(fold("きゃ"), fold("きや"), "small kana are their big kana");
same(fold("きって"), fold("きつて"), "a small tsu is tsu");
same(fold("コーヒー"), fold("こうひい"), "a long-vowel mark is its vowel; おう is おお");
same(fold("ケーキ"), fold("けいき"), "えい is ええ");
same(fold("せんせい"), fold("センセー"), "せんせい finds センセー");
same(fold("ー"), "", "a long-vowel mark with nothing before it is left out");
same(fold("Ａｂｃ　ｄ"), "abc d", "a full-width space is a space");
same(Search.words("  て-form   ＲＵ "), ["て-form", "ru"], "what is typed: folded words");

// ---- Matching --------------------------------------------------------------------------------

const index = Search.createIndex();
const pages = {};
const add = (id, page, body) => {
  pages[id] = { id, kind: "page", parentId: null, editedAt: 1, ...page };
  if (body) index.set(id, body);
};
add("te", { title: "The て-form", editedAt: 10 }, doc(para(text("る-verbs are easy: drop る and add て.")), para(ruby("食", "た"), text("べる → 食べて"))));
add("kata", { title: "Katakana words", editedAt: 9 }, doc(para(text("コーヒー and ケーキ at the カフェ"))));
add("half", { title: "Half width", editedAt: 8 }, doc(para(text("ｶﾞｯｺｳ in half width"))));
add("link", { title: "Kanji I know", editedAt: 7 }, doc(para(text("See "), link("日 (day)"), text(" again"))));
add("review", { title: "Unit 7 review", editedAt: 6, parentId: "te" }, doc(para(text("1. Make the て-form: る-verbs drop る, add て"))));
add("day", { kind: "journal", date: "2026-12-07", title: "Monday 7 December 2026", editedAt: 5 }, doc(para(text("Finally got the て-form of 行く right."))));
add("old", { title: "Old て-form notes", editedAt: 20 }, doc(para(text("the て-form, written long ago"))));
add("under", { title: "Inside the old one", editedAt: 20, parentId: "old" }, doc(para(text("more て-form"))));
pages.plan = { id: "plan", kind: "plan", title: "Ready for SJP-5", editedAt: 4, plan: { rows: [{ task: "Finish Unit 7: The て-form" }, { task: "Know 55 kanji" }] } };
const notebook = { pages, trash: [{ id: "old", trashedAt: 30 }] };
pages.old.trashedAt = 30;
const find = (query, options) => index.search(notebook, query, options);
const ids = (query) => find(query).map((result) => result.id);

same(ids("て-form"), ["te", "review", "day", "plan"], "grouped: Pages (title matches first), Journal, Study plans");
same(find("て-form").map((result) => result.group), ["pages", "pages", "journal", "plans"], "each result's group");
check(!ids("て-form").includes("old") && !ids("more").includes("under"), "pages in the Trash, and pages inside them, aren't found");
same(ids("こーひー"), ["kata"], "hiragana with long marks finds katakana");
same(ids("こうひい"), ["kata"], "おう finds オー");
same(ids("けいき"), ["kata"], "えい finds エー");
same(ids("かふぇ"), ["kata"], "small kana typed or not");
same(ids("カフエ"), ["kata"], "a big エ finds a small ェ");
same(ids("がっこう"), ["half"], "full-width hiragana finds half-width katakana");
same(ids("ガッコー"), ["half"], "and katakana with a long mark");
same(ids("たべる"), ["te"], "a furigana reading finds its kanji");
same(ids("食べ"), ["te"], "the kanji themselves are found too");
same(ids("日 (day)"), ["link"], "a Skoura link's name is searched");
same(ids("know 55"), ["plan"], "a plan's tasks are searched");
same(ids("DROP る"), ["te", "review"], "every word must match, in any case");
same(ids("drop zebra"), [], "a word that matches nothing: no result");
same(ids("   "), [], "nothing typed: nothing found");
same(ids("unit 7"), ["review", "plan"], "words across title and text");

// Highlights: the title's match, and the snippet's, in the text as shown.
const te = find("て-form")[0];
same(te.marks, [[4, 10]], "the title's match");
same(te.snippet, { text: "る-verbs are easy: drop る and add て. 食べる → 食べて", marks: [] }, `a match only in the title: the text's start, nothing marked (${JSON.stringify(te.snippet)})`);
const reading = find("たべる")[0];
const marked = (snippet) => snippet.marks.map(([from, to]) => snippet.text.slice(from, to));
same(marked(reading.snippet), ["食べる"], `a reading's match highlights its kanji (${reading.snippet.text})`);
same(reading.snippet.text, "る-verbs are easy: drop る and add て. 食べる → 食べて", "a short text is shown whole, even with the match near its end");
same(marked(find("ガッコー")[0].snippet), ["ｶﾞｯｺｳ"], "a half-width match is highlighted as shown");
same(marked(find("こうひい")[0].snippet), ["コーヒー"], "a long-vowel match is highlighted whole");
same(marked(find("drop add")[0].snippet), ["drop", "add"], "each word is highlighted");
same(marked(find("know 55")[0].snippet), ["Know", "55"], "a plan's task is highlighted");
check(find("て-form")[2].snippet.text === "Finally got the て-form of 行く right.", "a short text is shown whole");
same(find("て-form")[2].title, "Monday 7 December 2026", "a journal day's title");

// A long text: the snippet starts near the match, with … at the cut ends.
const long = Search.createIndex();
const filler = Array.from({ length: 80 }, (_, at) => `word${at}`).join(" ");
long.set("long", doc(para(text(`${filler} 勉強 ${filler}`))));
const longResult = long.search({ pages: { long: { id: "long", title: "Long", kind: "page" } }, trash: [] }, "べんきょう")[0];
check(!longResult, "a kanji without a reading isn't found by its sound");
const far = long.search({ pages: { long: { id: "long", title: "Long", kind: "page" } }, trash: [] }, "勉強")[0].snippet;
check(far.text.startsWith("…") && far.text.endsWith("…"), `a cut snippet shows … (${far.text})`);
check(marked(far)[0] === "勉強" && far.text.indexOf("勉強") < 40, "the match is near the start");

// Updating: set replaces, remove forgets.
index.set("kata", doc(para(text("now about トマト"))));
same(ids("こーひー"), [], "new text replaces the old");
same(ids("とまと"), ["kata"], "and is found");
index.remove("kata");
same(ids("とまと"), [], "a removed page isn't found");
same(ids("katakana"), ["kata"], "its title still is, while it's in the notebook");

// At most 20 a group.
const many = Search.createIndex();
const manyPages = {};
for (let at = 0; at < 30; at += 1) manyPages[`p${at}`] = { id: `p${at}`, kind: "page", title: `Page ${at} てがみ`, editedAt: at };
same(many.search({ pages: manyPages, trash: [] }, "手紙").length, 0, "kanji aren't found from kana without a reading");
const tegami = many.search({ pages: manyPages, trash: [] }, "テガミ");
same(tegami.length, 20, "at most 20 results in a group");
same(tegami[0].id, "p29", "the most recently edited first among equal matches");
same(many.search({ pages: manyPages, trash: [] }, "page 1", { limit: 5 }).length, 5, "the limit can be set");
// A page whose title is exactly what was typed comes first.
manyPages.exact = { id: "exact", kind: "page", title: "てがみ", editedAt: 0 };
same(many.search({ pages: manyPages, trash: [] }, "てがみ")[0].id, "exact", "an exact title first");

// ---- Speed on 2,000 pages ----------------------------------------------------------------------

const WORDS = ["今日", "は", "学校", "で", "日本語", "を", "勉強", "しました", "カタカナ", "ひらがな", "the", "te-form", "verbs", "kanji", "practice", "コーヒー", "友達", "と", "話す", "読む"];
const big = Search.createIndex();
const bigPages = {};
let seed = 7;
const next = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed;
};
const built = process.hrtime.bigint();
for (let at = 0; at < 2000; at += 1) {
  const blocks = [];
  for (let block = 0; block < 12; block += 1) {
    const line = Array.from({ length: 30 }, () => WORDS[next() % WORDS.length]).join(" ");
    blocks.push(para(text(line), ruby("漢字", "かんじ")));
  }
  big.set(`page${at}`, doc(...blocks));
  bigPages[`page${at}`] = { id: `page${at}`, kind: at % 10 === 0 ? "journal" : "page", title: `Notes ${at}`, editedAt: at };
}
const buildMs = Number(process.hrtime.bigint() - built) / 1e6;
const bigBook = { pages: bigPages, trash: [] };
const timings = [];
for (const query of ["かたかな", "こうひい", "かんじ", "practice verbs", "notes 1999", "zzz nothing", "勉強", "ともだち"]) {
  const start = process.hrtime.bigint();
  const results = big.search(bigBook, query);
  timings.push(Number(process.hrtime.bigint() - start) / 1e6);
  if (query === "notes 1999") same(results.map((result) => result.id), ["page1999"], "the one page found among 2,000");
}
const slowest = Math.max(...timings);
check(buildMs < 6000, `2,000 long pages are read into the index in under 6 s (${Math.round(buildMs)} ms)`);
check(slowest < 150, `each search of 2,000 pages takes under 150 ms (slowest ${Math.round(slowest)} ms)`);

// ---- A long page read in steps ---------------------------------------------------------------

async function inSteps() {
  const blocks = [];
  for (let at = 0; at < 1300; at += 1) blocks.push(at % 5 === 0 ? para(ruby("漢字", "かんじ"), text(` line ${at}`)) : para(text(`line ${at}   with  space`)));
  const long = doc(...blocks);
  same(await Search.prepareInSteps(long, 100), Search.prepare(long), "a long page read in steps reads as in one go");
  const short = doc(para(text("short")));
  same(await Search.prepareInSteps(short), Search.prepare(short), "a short page too");
  same(await Search.prepareInSteps(null), Search.prepare(null), "and nothing at all");

  const stepped = Search.createIndex();
  const book = { pages: { long: { id: "long", kind: "page", title: "Long", editedAt: 0 } }, trash: [] };
  check(await stepped.setInSteps("long", long), "a page read in steps is kept");
  same(stepped.search(book, "line 1299").length, 1, "and found");
  // A change while it is being read wins.
  const reading = stepped.setInSteps("long", long);
  stepped.set("long", doc(para(text("rewritten"))));
  check(!(await reading), "a read overtaken by a change is dropped");
  same(stepped.search(book, "rewritten").length, 1, "the change is what is kept");
  const removing = stepped.setInSteps("long", long);
  stepped.remove("long");
  await removing;
  check(!stepped.has("long"), "a page removed while it is read stays removed");
}

inSteps().then(() => {
  process.stdout.write(`Notes search unit passed (${checks} checks; 2,000 pages: built in ${Math.round(buildMs)} ms, slowest search ${Math.round(slowest)} ms).\n`);
}, (error) => {
  console.error(error);
  process.exitCode = 1;
});
