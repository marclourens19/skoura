"use strict";

const assert = require("assert");
const path = require("path");
const { pathToFileURL } = require("url");
const { app, BrowserWindow } = require("electron");
const { useIsolatedProfile } = require("./support/electron-profile");
const { ankiStatsFixture } = require("./support/anki-stats-fixture");

app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("no-sandbox");
useIsolatedProfile(app, "contrast");

const SURFACES = ["--bg", "--surface", "--surface-soft", "--surface-muted", "--accent-soft"];
const CONTRAST_CASES = [
  ...["--text", "--text-soft", "--muted", "--accent-strong"].flatMap((foreground) =>
    SURFACES.map((background) => ({ foreground, background, minimum: 4.5 }))
  ),
  ...["--success", "--danger", "--warning"].flatMap((foreground) =>
    ["--bg", "--surface", "--surface-soft", "--surface-muted"].map((background) => ({ foreground, background, minimum: 4.5 }))
  ),
  { foreground: "--accent-contrast", background: "--accent", minimum: 4.5 },
  { foreground: "--accent-strong", background: "--surface", minimum: 4.5, purpose: "focus indicator" }
];

function rgbChannels(value) {
  const text = String(value).trim();
  if (text.startsWith("#")) {
    const hex = text.slice(1);
    const expanded = hex.length === 3 ? [...hex].map((character) => character.repeat(2)).join("") : hex;
    return [0, 2, 4].map((index) => parseInt(expanded.slice(index, index + 2), 16));
  }
  const match = text.match(/^rgba?\((\d+(?:\.\d+)?)[, ]+(\d+(?:\.\d+)?)[, ]+(\d+(?:\.\d+)?)/i);
  if (!match) throw new Error(`Unsupported colour value: ${value}`);
  return match.slice(1, 4).map(Number);
}

function luminance(value) {
  const channels = rgbChannels(value).map((channel) => {
    const normalised = channel / 255;
    return normalised <= .04045
      ? normalised / 12.92
      : ((normalised + .055) / 1.055) ** 2.4;
  });
  return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
}

function contrastRatio(foreground, background) {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + .05) / (Math.min(first, second) + .05);
}

async function run() {
  const window = new BrowserWindow({
    show: false,
    width: 1180,
    height: 760,
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  await window.loadURL(`${pathToFileURL(path.resolve(__dirname, "../src/index.html")).href}?view=dashboard`);
  let checks = 0;

  for (const theme of ["light", "dark"]) {
    const tokens = await window.webContents.executeJavaScript(`(() => {
      applyTheme(${JSON.stringify(theme)});
      const style = getComputedStyle(document.documentElement);
      return Object.fromEntries(${JSON.stringify([...new Set(CONTRAST_CASES.flatMap((entry) => [entry.foreground, entry.background]))])}
        .map((name) => [name, style.getPropertyValue(name).trim()]));
    })()`);

    for (const contrastCase of CONTRAST_CASES) {
      const ratio = contrastRatio(tokens[contrastCase.foreground], tokens[contrastCase.background]);
      const label = contrastCase.purpose || "text";
      assert.ok(
        ratio >= contrastCase.minimum,
        `${theme} ${label}: ${contrastCase.foreground} on ${contrastCase.background} is ${ratio.toFixed(2)}:1; expected ${contrastCase.minimum}:1.`
      );
      checks += 1;
    }
  }

  // Rendered focus practice text, read from the page in each state so the
  // colours really applied (including faded key hints) meet 4.5:1.
  for (const theme of ["light", "dark"]) {
    const samples = await window.webContents.executeJavaScript(`(async () => {
      const frame = () => new Promise(requestAnimationFrame);
      applyTheme(${JSON.stringify(theme)});
      const parse = (value) => {
        const text = String(value);
        const inner = text.slice(text.indexOf("(") + 1, text.indexOf(")"));
        const parts = inner.split(" ").join(",").split("/").join(",").split(",").filter(Boolean).map(Number);
        return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
      };
      const background = (node) => {
        for (let current = node; current; current = current.parentElement) {
          const colour = parse(getComputedStyle(current).backgroundColor);
          if (colour.a > .95) return colour;
        }
        return parse(getComputedStyle(document.body).backgroundColor);
      };
      const sample = (name, node) => {
        let opacity = 1;
        for (let current = node; current; current = current.parentElement) opacity *= Number(getComputedStyle(current).opacity);
        const fg = parse(getComputedStyle(node).color);
        const bg = background(node);
        const alpha = fg.a * opacity;
        const mix = (channel) => Math.round(fg[channel] * alpha + bg[channel] * (1 - alpha));
        return { name, foreground: "rgb(" + mix("r") + ", " + mix("g") + ", " + mix("b") + ")", background: "rgb(" + bg.r + ", " + bg.g + ", " + bg.b + ")" };
      };
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      await showView("kana");
      await frame();
      const results = [
        sample("setup summary", document.querySelector("#kanaSetupSummary")),
        sample("start", document.querySelector("#kanaStart")),
        sample("kana reading", document.querySelector("#kanaTables .kana-cell small")),
        sample("selected kana", document.querySelector('#kanaTables .kana-cell[aria-pressed="true"] .kana-cell-glyph')),
        sample("selected reading", document.querySelector('#kanaTables .kana-cell[aria-pressed="true"] small')),
        sample("table action", document.querySelector("#kanaTables .practice-group-toggle")),
        sample("selected script tab", document.querySelector("#kanaView .script-option.active")),
        sample("script tab", document.querySelector("#kanaView .script-option:not(.active)")),
        sample("section tab", document.querySelector("#kanaView .kana-section-tabs .section-tab:not(.active)")),
        sample("row pill", document.querySelector('#kanaTables .kana-column-toggle[aria-pressed="false"]')),
        sample("selected row pill", document.querySelector('#kanaTables .kana-column-toggle:not([aria-pressed="false"])')),
        sample("setup mode", document.querySelector("#kanaSetupMode"))
      ];
      document.querySelector("#kanaStart").click();
      await frame();
      results.push(
        sample("prompt", document.querySelector("#kanaPrompt")),
        sample("prompt label", document.querySelector("#promptLabel")),
        sample("hint", document.querySelector("#feedback")),
        sample("live score", document.querySelector("#kanaLiveCorrect")),
        sample("timer", document.querySelector("#timerDisplay")),
        sample("progress", document.querySelector("#kanaProgressText")),
        sample("bar title", document.querySelector(".kana-focus-name")),
        sample("row label", document.querySelector("#kanaPromptRow")),
        sample("bar pill", document.querySelector("#kanaFocusPill")),
        sample("end session", document.querySelector("#kanaEndSession span"))
      );
      const input = document.querySelector("#answerInput");
      input.value = "q";
      input.dispatchEvent(new Event("input"));
      await frame();
      results.push(
        sample("revealed answer", document.querySelector("#kanaReveal")),
        sample("hint after a miss", document.querySelector("#feedback")),
        sample("feedback title", document.querySelector("#kanaFeedbackTitle"))
      );
      document.querySelector("#kanaEndSession").click();
      await frame();
      results.push(
        sample("summary stat", document.querySelector("#kanaSummaryScore")),
        sample("summary label", document.querySelector(".practice-summary-stats span")),
        sample("summary rate", document.querySelector("#kanaSummaryRate")),
        sample("missed reading", document.querySelector("#kanaSummaryMissed small")),
        sample("missed kana", document.querySelector("#kanaSummaryMissed strong")),
        sample("summary title", document.querySelector("#kanaSummaryTitle")),
        sample("summary meta", document.querySelector("#kanaSummaryMeta")),
        sample("summary pill", document.querySelector(".kana-results-pill")),
        sample("summary score label", document.querySelector(".kana-results-score-label"))
      );
      document.querySelector("#kanaSummaryDone").click();
      return results;
    })()`);
    for (const sample of samples) {
      const ratio = contrastRatio(sample.foreground, sample.background);
      assert.ok(ratio >= 4.5, `${theme} Kana ${sample.name}: ${sample.foreground} on ${sample.background} is ${ratio.toFixed(2)}:1; expected 4.5:1.`);
      checks += 1;
    }
  }

  // Grammar lessons, measured as rendered: every piece of text against the
  // surface behind it, including tinted answer states and readings.
  const lessonScreens = [
    ["lessons home", "GrammarLessonsController.showLibrary();"],
    // Unit 4 with two extra lessons, so the page has every tile state:
    // done, up next, not started and locked.
    ["unit page", `const shipped = window.__shippedLessons || GrammarLessonsData;
      window.__shippedLessons = shipped;
      window.GrammarLessonsData = { ...shipped, LESSONS: [...shipped.LESSONS, ...[1, 2].map((number) => ({
        ...shipped.LESSONS.find((lesson) => lesson.id === "unit-review"), id: "contrast-" + number, order: 200 + number, title: "Contrast lesson " + number
      }))] };
      if (!GrammarLessonsController.showUnit("plans-habits-places") || !document.querySelector(".grammar-lesson-tile.is-locked")) throw new Error("unit page did not show every state");
      window.GrammarLessonsData = shipped;`],
    ["unit test banner", 'GrammarLessonsController.showUnit("everyday-actions");'],
    ["lesson 1 page", 'GrammarLessonsController.openLesson("ko-so-a-do");'],
    ["wrong answer", `GrammarLessonsController.takeQuiz("ko-so-a-do");
      const question = GrammarLessonsData.LESSONS.find((lesson) => lesson.id === "ko-so-a-do").practice.questions[0];
      [...document.querySelectorAll(".grammar-quiz-card .grammar-lesson-choice")].find((button) => Number(button.dataset.answerIndex) !== question.answer).click();`],
    ["correct answer", `document.querySelector("#grammarQuizNext").click();
      const question = GrammarLessonsData.LESSONS.find((lesson) => lesson.id === "ko-so-a-do").practice.questions[1];
      document.querySelector('.grammar-quiz-card .grammar-lesson-choice[data-answer-index="' + question.answer + '"]').click();`],
    ["results", `for (const question of GrammarLessonsData.LESSONS.find((lesson) => lesson.id === "ko-so-a-do").practice.questions.slice(2)) {
        document.querySelector("#grammarQuizNext").click();
        document.querySelector('.grammar-quiz-card .grammar-lesson-choice[data-answer-index="' + question.answer + '"]').click();
      }
      document.querySelector("#grammarQuizNext").click();`],
    ["practice particle", `const shipped = window.__shippedLessons || GrammarLessonsData;
      window.__shippedLessons = shipped;
      window.GrammarLessonsData = { ...shipped, LESSONS: shipped.LESSONS.map((lesson) => lesson.id === "masen-ka" ? { ...lesson, exercises: lesson.exercises.filter((exercise) => exercise.type === "particle") } : lesson) };
      if (!GrammarLessonsController.practise("masen-ka")) throw new Error("practice did not start");
      [...document.querySelectorAll(".grammar-practice-tile")].find((button) => button.textContent === "で").click();
      document.querySelector("#grammarPracticeCheck").click();`],
    ["practice order", `const shipped = window.__shippedLessons || GrammarLessonsData;
      window.__shippedLessons = shipped;
      window.GrammarLessonsData = { ...shipped, LESSONS: shipped.LESSONS.map((lesson) => lesson.id === "masen-ka" ? { ...lesson, exercises: lesson.exercises.filter((exercise) => exercise.type === "order") } : lesson) };
      if (!GrammarLessonsController.practise("masen-ka")) throw new Error("practice did not start");
      [...document.querySelectorAll(".grammar-practice-bank .grammar-practice-tile")].reverse().forEach((button) => button.click());
      document.querySelector("#grammarPracticeCheck").click();`],
    ["practice fix", `const shipped = window.__shippedLessons || GrammarLessonsData;
      window.__shippedLessons = shipped;
      window.GrammarLessonsData = { ...shipped, LESSONS: shipped.LESSONS.map((lesson) => lesson.id === "masen-ka" ? { ...lesson, exercises: lesson.exercises.filter((exercise) => exercise.type === "fix") } : lesson) };
      if (!GrammarLessonsController.practise("masen-ka")) throw new Error("practice did not start");
      document.querySelector(".grammar-practice-part").click();
      document.querySelector(".grammar-quiz-card .grammar-lesson-choice").click();
      window.GrammarLessonsData = window.__shippedLessons;`],
    ["unit test", 'GrammarLessonsController.takeUnitTest("first-sentences");'],
    ["lesson 2 page", 'GrammarLessonsController.openLesson("kore-kono");'],
    ["lesson 3 page", 'GrammarLessonsController.openLesson("koko-soko-asoko");'],
    ["topic lesson page", 'GrammarLessonsController.openLesson("wa-topic");'],
    ["desu lesson page", 'GrammarLessonsController.openLesson("desu");'],
    ["question lesson page", 'GrammarLessonsController.openLesson("ka-question");'],
    ["no lesson page", 'GrammarLessonsController.openLesson("no-possession");'],
    ["whose lesson page", 'GrammarLessonsController.openLesson("dare-no");'],
    ["also lesson page", 'GrammarLessonsController.openLesson("mo-also");'],
    ["negative lesson page", 'GrammarLessonsController.openLesson("janai");'],
    ["endings lesson page", 'GrammarLessonsController.openLesson("ne-yo");'],
    ["polite verbs lesson page", 'GrammarLessonsController.openLesson("masu-masen");'],
    ["verb groups lesson page", 'GrammarLessonsController.openLesson("verb-groups");'],
    ["object lesson page", 'GrammarLessonsController.openLesson("wo-object");'],
    ["place lesson page", 'GrammarLessonsController.openLesson("de-place");'],
    ["destination lesson page", 'GrammarLessonsController.openLesson("ni-he");'],
    ["time lesson page", 'GrammarLessonsController.openLesson("time-ni");'],
    ["invitation lesson page", 'GrammarLessonsController.openLesson("masen-ka");'],
    ["frequency lesson page", 'GrammarLessonsController.openLesson("frequency");'],
    ["word order lesson page", 'GrammarLessonsController.openLesson("word-order");'],
    ["existence lesson page", 'GrammarLessonsController.openLesson("aru-iru");'],
    ["position lesson page", 'GrammarLessonsController.openLesson("position-words");'],
    ["unit review lesson page", 'GrammarLessonsController.openLesson("unit-review");']
  ];
  await window.webContents.executeJavaScript(`(async () => {
    localStorage.setItem("japanese-accountability-v1", JSON.stringify({ onboarded: true, tasks: [], completions: {}, notified: {}, logs: {}, routine: null }));
    localStorage.setItem("japanese-grammar-lessons-v1", JSON.stringify({ version: 1, lessons: Object.fromEntries(
      ["wa-topic", "desu", "ka-question", "no-possession", "ko-so-a-do", "kore-kono", "koko-soko-asoko", "dare-no", "mo-also", "janai", "ne-yo", "masu-masen", "verb-groups", "wo-object", "de-place", "ni-he", "time-ni", "masen-ka", "frequency", "word-order", "aru-iru", "position-words"].map((id) => [id, { completed: true, attempts: 1, bestCorrect: 5, bestTotal: 5 }])
    ), units: Object.fromEntries(["first-sentences", "pointing-and-asking", "everyday-actions"].map((id) => [id, { attempts: 1, passed: true }])) }));
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    await showView("grammar");
    await setGrammarMode("lessons");
  })()`);
  for (const theme of ["light", "dark"]) {
    for (const [name, script] of lessonScreens) {
      const samples = await window.webContents.executeJavaScript(`(() => {
        applyTheme(${JSON.stringify(theme)});
        document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
        ${script}
        const parse = (value) => {
          const text = String(value);
          let match = text.match(/rgba?\\(([^)]+)\\)/);
          if (match) {
            const parts = match[1].split(/[ ,/]+/).filter(Boolean).map(Number);
            return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
          }
          match = text.match(/color\\(srgb ([^)]+)\\)/);
          if (match) {
            const parts = match[1].split(/[ /]+/).filter(Boolean).map(Number);
            return [parts[0] * 255, parts[1] * 255, parts[2] * 255, parts.length > 3 ? parts[3] : 1];
          }
          return [0, 0, 0, 0];
        };
        const over = (top, bottom) => [0, 1, 2].map((index) => top[index] * top[3] + bottom[index] * (1 - top[3])).concat(1);
        const backgroundOf = (node) => {
          const layers = [];
          for (let current = node; current; current = current.parentElement) {
            const colour = parse(getComputedStyle(current).backgroundColor);
            if (colour[3] > 0) layers.push(colour);
            if (colour[3] >= 1) break;
          }
          return layers.reverse().reduce((bottom, top) => over(top, bottom), [255, 255, 255, 1]);
        };
        const opacityOf = (node) => {
          let opacity = 1;
          for (let current = node; current; current = current.parentElement) opacity *= Number(getComputedStyle(current).opacity);
          return opacity;
        };
        const page = document.querySelector("#grammarQuiz:not([hidden])") || document.querySelector("#grammarLessonsPage");
        return [...page.querySelectorAll("*")].filter((node) => {
          if (!node.getClientRects().length || node.closest("[hidden], .sr-only, [aria-hidden='true']")) return false;
          return [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim());
        }).map((node) => {
          const style = getComputedStyle(node);
          const background = backgroundOf(node);
          const foreground = parse(style.color);
          const colour = over([foreground[0], foreground[1], foreground[2], foreground[3] * opacityOf(node)], background);
          const size = parseFloat(style.fontSize);
          const large = size >= 24 || (size >= 18.6 && Number(style.fontWeight) >= 700);
          return { text: node.textContent.trim().slice(0, 30), className: String(node.className), colour, background, large };
        });
      })()`);
      assert.ok(samples.length > 5, `${theme} lesson ${name}: no text was measured`);
      for (const sample of samples) {
        const toCss = (rgb) => `rgb(${rgb.slice(0, 3).map(Math.round).join(", ")})`;
        const ratio = contrastRatio(toCss(sample.colour), toCss(sample.background));
        const minimum = sample.large ? 3 : 4.5;
        assert.ok(ratio >= minimum, `${theme} lesson ${name}: "${sample.text}" (${sample.className}) is ${ratio.toFixed(2)}:1; expected ${minimum}:1.`);
        checks += 1;
      }
    }
  }

  // Rendered Vocab text, with some of Unit 1 learned: My decks, the
  // Dictionary and the Anki repair page's word-list card. (The Lessons and
  // Portfolio tabs were removed on 26 November 2026.)
  await window.webContents.executeJavaScript(`(async () => {
    await ensureVocabFeature();
    const words = {};
    // Known from practice; a lesson the player finished also has a lesson part.
    const know = (id, correct, done = false) => { words[id] = { know: { shown: correct, correct, incorrect: 0, totalResponseMs: 0, introducedAt: 1, metAt: 1, lastSeenAt: 1 },
      ...(done ? { lesson: { metAt: 1, knownAt: 0, doneAt: 1, usedAt: 1, useCorrect: 1, useWrong: 0 } } : {}) }; };
    VocabCourse.UNITS[0].lessons.forEach((lesson) => lesson.words.forEach((id) => know(id, 6, true)));
    VocabCourse.UNITS[0].lessons.slice(3).forEach((lesson) => lesson.words.forEach((id) => { delete words[id]; }));
    VocabCourse.UNITS[0].lessons[3].words.slice(0, 4).forEach((id) => know(id, 1));
    localStorage.setItem(WORD_PROGRESS_KEY, JSON.stringify({ version: 1, words, migratedAt: { vocab: 1, kanji: 1 } }));
  })()`);
  await window.reload();
  await new Promise((resolve) => setTimeout(resolve, 120));
  const vocabScreens = [
    ["my decks", 'setVocabMode("decks");', "#vocabDecksPage"],
    ["dictionary", 'setVocabMode("dictionary");', "#vocabDictionaryPage"],
    ["anki repair word lists", 'setVocabMode("review");', ".vocab-decks-lists"]
  ];
  await window.webContents.executeJavaScript(`(async () => {
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    await showView("vocab");
    return true;
  })()`);
  for (const theme of ["light", "dark"]) {
    for (const [name, script, root] of vocabScreens) {
      const samples = await window.webContents.executeJavaScript(`(() => {
        applyTheme(${JSON.stringify(theme)});
        ${script}
        const parse = (value) => {
          const text = String(value);
          let match = text.match(/rgba?\\(([^)]+)\\)/);
          if (match) {
            const parts = match[1].split(/[ ,/]+/).filter(Boolean).map(Number);
            return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
          }
          match = text.match(/color\\(srgb ([^)]+)\\)/);
          if (match) {
            const parts = match[1].split(/[ /]+/).filter(Boolean).map(Number);
            return [parts[0] * 255, parts[1] * 255, parts[2] * 255, parts.length > 3 ? parts[3] : 1];
          }
          return [0, 0, 0, 0];
        };
        const over = (top, bottom) => [0, 1, 2].map((index) => top[index] * top[3] + bottom[index] * (1 - top[3])).concat(1);
        const backgroundOf = (node) => {
          const layers = [];
          for (let current = node; current; current = current.parentElement) {
            const colour = parse(getComputedStyle(current).backgroundColor);
            if (colour[3] > 0) layers.push(colour);
            if (colour[3] >= 1) break;
          }
          return layers.reverse().reduce((bottom, top) => over(top, bottom), [255, 255, 255, 1]);
        };
        const opacityOf = (node) => {
          let opacity = 1;
          for (let current = node; current; current = current.parentElement) opacity *= Number(getComputedStyle(current).opacity);
          return opacity;
        };
        const page = document.querySelector(${JSON.stringify(root)});
        return [...page.querySelectorAll("*")].filter((node) => {
          if (!node.getClientRects().length || node.closest("[hidden], .sr-only, [aria-hidden='true']")) return false;
          return [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim());
        }).map((node) => {
          const style = getComputedStyle(node);
          const background = backgroundOf(node);
          const foreground = parse(style.color);
          const colour = over([foreground[0], foreground[1], foreground[2], foreground[3] * opacityOf(node)], background);
          const size = parseFloat(style.fontSize);
          const large = size >= 24 || (size >= 18.6 && Number(style.fontWeight) >= 700);
          return { text: node.textContent.trim().slice(0, 30), className: String(node.className), colour, background, large };
        });
      })()`);
      assert.ok(samples.length >= 2, `${theme} Vocab ${name}: no text was measured`);
      for (const sample of samples) {
        const toCss = (rgb) => `rgb(${rgb.slice(0, 3).map(Math.round).join(", ")})`;
        const ratio = contrastRatio(toCss(sample.colour), toCss(sample.background));
        const minimum = sample.large ? 3 : 4.5;
        assert.ok(ratio >= minimum, `${theme} Vocab ${name}: "${sample.text}" (${sample.className}) is ${ratio.toFixed(2)}:1; expected ${minimum}:1.`);
        checks += 1;
      }
    }
  }

  // Rendered Anki Stats text, with a saved history (Anki unreachable) and with
  // nothing saved (first-run setup), including the light-blue fills.
  for (const theme of ["light", "dark"]) {
    const samples = await window.webContents.executeJavaScript(`(async () => {
      const frame = () => new Promise(requestAnimationFrame);
      applyTheme(${JSON.stringify(theme)});
      const parse = (value) => {
        const text = String(value);
        const inner = text.slice(text.indexOf("(") + 1, text.indexOf(")"));
        const parts = inner.split(" ").join(",").split("/").join(",").split(",").filter(Boolean).map(Number);
        return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
      };
      const background = (node) => {
        for (let current = node; current; current = current.parentElement) {
          const colour = parse(getComputedStyle(current).backgroundColor);
          if (colour.a > .95) return colour;
        }
        return parse(getComputedStyle(document.body).backgroundColor);
      };
      const sample = (name, selector) => {
        const node = document.querySelector(selector);
        if (!node) throw new Error("Missing " + selector);
        const fg = parse(getComputedStyle(node).color);
        const bg = background(node);
        const mix = (channel) => Math.round(fg[channel] * fg.a + bg[channel] * (1 - fg.a));
        return { name, foreground: "rgb(" + mix("r") + ", " + mix("g") + ", " + mix("b") + ")", background: "rgb(" + bg.r + ", " + bg.g + ", " + bg.b + ")" };
      };
      document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
      // A fresh profile starts with Anki off; this audit covers Anki Stats.
      decideAnkiInUse(true);
      await ensureFeatureForView("anki-stats");
      ankiStatsStore.replaceFromHistory({ sessions: ${JSON.stringify(ankiStatsFixture().sessions)}, total: 9 });
      await refreshLifetimeAnkiPerformance(true);
      await showView("anki-stats");
      await new Promise((resolve) => setTimeout(resolve, 60));
      const results = [
        sample("disconnected status", "#ankiConnectionPillText"),
        sample("notice body", "#ankiStatsConnectionBody"),
        sample("connection help", "#ankiStatsNotWorking"),
        sample("offline check connection", "#ankiStatsRetry"),
        sample("activity dates", "#ankiActivityDates"),
        sample("review total", "#ankiActivityReviews"),
        sample("recall rate", "#ankiActivityRecall"),
        sample("days reviewed", "#ankiActivityDays"),
        sample("chart range", ".anki-range-button:not(.active)"),
        sample("calendar labels", ".anki-activity-column span:last-child"),
        sample("empty activity day", '.anki-activity-day[data-level="0"]'),
        sample("populated activity day", '.anki-activity-day[data-level="3"]'),
        sample("recall definition", ".anki-activity-definition"),
        sample("session day", ".anki-day-heading"),
        sample("session time", ".anki-history-item small"),
        sample("session recall", ".anki-session-recall strong"),
        sample("session recall label", ".anki-session-recall small")
      ];
      document.querySelector('[data-anki-range="30"]').click();
      results.push(
        sample("30-day empty count", '.anki-activity-day[data-level="0"]'),
        sample("30-day populated count", '.anki-activity-day[data-level="3"]')
      );
      document.querySelector("#ankiSessionList .anki-history-item").click();
      document.querySelector("#ankiSessionMenuButton").click();
      await frame();
      results.push(
        sample("session date", "#ankiDetailDate"),
        sample("all sessions", "#ankiSessionBack"),
        sample("first answer count", "#ankiSessionFirstAnswerCounts .rating-again strong"),
        sample("first answer label", "#ankiSessionFirstAnswerCounts .rating-easy span"),
        sample("session meta", "#ankiDetailMeta"),
        sample("session recall", "#ankiDetailSuccess"),
        sample("stat label", ".anki-detail-stats dt"),
        sample("recap heading", "#ankiDetailTitle"),
        sample("recap meaning", ".anki-recap-trouble .anki-recap-meaning"),
        sample("recap reason", ".anki-recap-trouble .anki-recap-reason"),
        sample("again chip", '.anki-recap-trouble .anki-rating-chip[data-colour="terracotta"]'),
        sample("easy chip", '.anki-recap-easy .anki-rating-chip[data-colour="indigo"]'),
        sample("recap count", "#ankiSessionTroubleCount"),
        sample("next time tip", "#ankiSessionTips li"),
        sample("delete in menu", "#deleteAnkiSession")
      );
      document.querySelector("#ankiSessionMenuButton").click();
      openDeleteAnkiSessionDialog();
      results.push(
        sample("delete dialog text", "#deleteAnkiSessionDialog .dialog-description"),
        sample("keep session", "#cancelDeleteAnkiSession"),
        sample("delete session", "#confirmDeleteAnkiSession")
      );
      closeDeleteAnkiSessionDialog();
      ankiStatsStore.replaceFromHistory({ sessions: [], total: 0 });
      await showView("anki-stats");
      await new Promise((resolve) => setTimeout(resolve, 60));
      results.push(
        sample("setup heading copy", ".anki-setup-head p"),
        sample("step number", ".anki-step-number"),
        sample("step text", ".anki-setup-step p"),
        sample("get anki", "#ankiStatsGetAnki"),
        sample("add-on code", "#ankiStatsAddonCode"),
        sample("copy", "#ankiStatsCopyCode"),
        sample("check connection", "#ankiStatsCheckConnection"),
        sample("check result", "#ankiStatsCheckResult"),
        sample("checklist detail", ".anki-checklist small")
      );
      window.desktop = { ankiConnectProbe: async () => ({ available: true, version: 6 }) };
      await refreshAnkiStatsConnection();
      results.push(
        sample("connected status", "#ankiConnectionPillText"),
        sample("waiting for first review", "#ankiStatsEmpty p")
      );
      delete window.desktop;
      return results;
    })()`);
    for (const sample of samples) {
      const ratio = contrastRatio(sample.foreground, sample.background);
      assert.ok(ratio >= 4.5, `${theme} Anki Stats ${sample.name}: ${sample.foreground} on ${sample.background} is ${ratio.toFixed(2)}:1; expected 4.5:1.`);
      checks += 1;
    }
  }

  process.stdout.write(`Contrast audit passed (${checks} semantic colour pairs and rendered texts across both themes)\n`);
  window.destroy();
}

app.whenReady().then(run).then(() => app.exit(0)).catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  app.exit(1);
});

setTimeout(() => app.exit(2), 45000).unref();
