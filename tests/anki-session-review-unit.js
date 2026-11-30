"use strict";

// The Anki session page's reading of one session: what was hard, what came
// easily, and the suggestions for next time (src/shared/anki-session-review.js).
const assert = require("node:assert/strict");
const { review, seconds } = require("../src/shared/anki-session-review");
const store = require("../src/shared/anki-stats-store");

const card = (display, ratings, extra = {}) => ({
  cardId: display.length * 100 + ratings.length,
  display,
  answer: `${display} meaning`,
  ratings,
  firstRating: ratings[0],
  responseTimes: ratings.map(() => extra.ms ?? 5000),
  tags: extra.tags || [],
  lifetimeLapses: extra.lapses || 0,
  matureLapseCount: extra.mature || 0,
  previousInterval: extra.previousInterval || 3
});

const session = {
  id: "now",
  startedAt: new Date(2026, 10, 28, 19, 0).getTime(),
  firstPassRate: 50,
  uniqueCards: 8,
  cards: [
    card("よじ", [1, 1, 3], { tags: ["time"] }),
    card("くじ", [1, 3], { tags: ["time"], lapses: 5 }),
    card("いぬ", [2]),
    card("ねこ", [3], { ms: 15000 }),
    card("みず", [4]),
    card("ほん", [3], { ms: 1500 }),
    card("がっこう", [3]),
    card("せんせい", [1, 3], { mature: 1, tags: ["people"] })
  ]
};
const earlier = [60, 70, 65].map((rate, index) => ({
  id: `old-${index}`, tracked: true, uniqueCards: 10, firstPassRate: rate,
  startedAt: session.startedAt - (index + 1) * 86400000
}));

const result = review(session, { recentSessions: [session, ...earlier] });
assert.equal(result.cards, 8);
assert.deepEqual(result.firstAnswers, { again: 3, hard: 1, good: 3, easy: 1 });
assert.equal(result.recall, 63, "Recall counts every first answer but Again");

const struggled = result.struggled.map(({ card: item }) => item.display);
assert.deepEqual(struggled.slice(0, 3).sort(), ["くじ", "せんせい", "よじ"].sort(), "Forgotten cards come first");
assert.ok(struggled.includes("いぬ") && struggled.includes("ねこ"), "Hard and slow cards are struggles too");
assert.ok(!struggled.includes("がっこう"), "An ordinary Good answer is not a struggle");
const reasons = Object.fromEntries(result.struggled.map(({ card: item, reasons: why }) => [item.display, why]));
assert.ok(reasons["よじ"].includes("Forgot it 2 times"));
assert.ok(reasons["くじ"].includes("Forgotten 5 times in all"));
assert.ok(reasons["せんせい"].includes("Forgot a card you knew well"));
assert.ok(reasons["いぬ"].includes("Hard to recall"));
assert.ok(reasons["ねこ"].some((reason) => reason.startsWith("Took 15s")));

assert.deepEqual(result.easy.map(({ card: item }) => item.display), ["みず", "ほん"], "Easy first, then quick Good answers");
assert.equal(result.easy[0].reason, "Marked Easy on the first try");
assert.equal(result.easy[1].reason, "Recalled in 1.5s");

assert.ok(result.tips[0].includes("about the same as your recent average of 65%"), result.tips[0]);
assert.ok(result.tips.some((tip) => tip.includes("tagged “time”")), "A shared tag points at a topic");
assert.ok(result.tips.some((tip) => tip.includes("“くじ” keeps slipping away")), "A card forgotten often gets a tip");
assert.ok(result.tips.length <= 4);

const clean = review({ ...session, cards: [card("みず", [4]), card("ほん", [3])] });
assert.equal(clean.struggled.length, 0);
assert.ok(clean.tips.some((tip) => tip.startsWith("Nothing gave you trouble")));
assert.deepEqual(review({ cards: [] }).tips, [], "A session without cards gets no tips");
assert.equal(seconds(5300), "5.3s");
assert.equal(seconds(14200), "14s");

// Session names: the part of the day, numbered after the first.
const at = (hour) => new Date(2026, 10, 28, hour, 5).getTime();
assert.equal(store.formatSessionTitle(at(8)), "Morning review");
assert.equal(store.formatSessionTitle(at(14)), "Afternoon review");
assert.equal(store.formatSessionTitle(at(19), 2), "Evening review 2");
assert.equal(store.formatSessionTitle(at(23)), "Late-night review");
assert.equal(store.formatSessionTitle(at(2)), "Late-night review");
assert.equal(store.displaySessionTitle({ title: "Anki Session 03 / 28/11/2026", startedAt: at(8) }), "Morning review",
  "Old default names show the newer name");
assert.equal(store.displaySessionTitle({ title: "Kana sprint", startedAt: at(8) }), "Kana sprint", "A typed name is kept");

console.log("Anki session review tests passed.");
