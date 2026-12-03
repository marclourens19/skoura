// The certification exam and the Skoura certificate
//.
//
// The Exam page shows a card for it once Skoura's server says it is open:
// the course checklist while the course isn't finished, then the exam. The
// sitting itself runs on the practice test's pages (exam-controller.js), but
// its questions come from the server one section at a time, the server
// times and marks it, and answers are never shown. A pass leads to the
// claim: the name typed twice, three confirmations, then the signed
// certificate, kept on this computer and checked here with Skoura's public
// key. Every network call goes through the main process
// (main/certification.js); the page never sees a token.
(function exposeCertificationController(root) {
  "use strict";

  const exam = rendererControllers.get("exam");
  const engine = root.N5ExamEngine;
  const certificate = root.SkouraCertificate;
  const keys = root.CertificateKeys;
  const eligibility = root.CertificationEligibility;
  const service = root.desktop?.certification;
  if (!exam || !engine || !certificate || !keys || !eligibility) throw new Error("The certification exam did not load.");
  const { make, button, japanese, icon, withIcon } = exam.helpers;

  const ANSWERS_KEY = "skoura-certification-answers-v1";
  const TITLE = "Skoura N5 certification exam";
  const ICON = "../assets/app/app-icon-32.png";
  // Tests sign with a throwaway key and give its public half here.
  let testKeys = null;
  const publicKeys = () => testKeys || keys.KEYS;

  // The certificate's SVG (certificate.js escapes every text in it), parsed
  // as XML and added as nodes; anything that doesn't parse shows nothing.
  function certificateNode(markup) {
    const parsed = new DOMParser().parseFromString(markup, "image/svg+xml").documentElement;
    return parsed?.nodeName === "svg" ? document.importNode(parsed, true) : document.createTextNode("");
  }

  // ---- What is known --------------------------------------------------------------

  // { enabled, inProgress, claimWaiting }: what this computer knows, asked of
  // the main process without touching the network. Skoura's server is only
  // contacted when the learner starts, continues or claims.
  let status = null;
  let statusAsked = 0;
  // The certificate terms' version, as the server last gave it.
  let termsVersion = certificate.TERMS_VERSION;

  function savedCertificates() {
    const value = loadJson(CERTIFICATES_KEY, null);
    const list = Array.isArray(value?.certificates) ? value.certificates : [];
    return list.map(certificate.normaliseRecord).filter(Boolean);
  }
  // Only a certificate whose signature checks out with Skoura's public key
  // is ever drawn, saved as a PDF or printed. A copy changed on this PC (by
  // hand, or in an edited backup) is never shown as a certificate, so the
  // app can't be used to make a convincing fake.
  const checked = new Map();
  const checkKey = (record) => `${record.kid}
${record.signature}
${record.signed}`;
  async function checkSaved() {
    const trusted = publicKeys();
    let changed = false;
    for (const record of savedCertificates()) {
      const key = checkKey(record);
      if (checked.has(key)) continue;
      checked.set(key, await certificate.verify(record, trusted));
      changed = true;
    }
    return changed;
  }
  const savedCertificate = () => savedCertificates().find((record) => checked.get(checkKey(record)) === true) || null;
  // Once the saved certificates are checked, the Exam card and Profile
  // show the ones that passed.
  function recheckSaved() {
    void checkSaved().then((changed) => {
      if (!changed) return;
      exam.refreshHome();
      if (typeof renderProfileStats === "function" && document.getElementById("profileView")?.hidden === false) renderProfileStats();
    }).catch(() => {});
  }

  function saveCertificate(record) {
    const list = savedCertificates().filter((entry) => entry.credential.id !== record.credential.id);
    list.unshift({ ...record, savedAt: Date.now() });
    saveJson(CERTIFICATES_KEY, { version: 1, certificates: list });
  }

  function courseCheck() {
    const ledger = loadJson(MILESTONES_EARNED_KEY, null);
    const store = root.VocabSrs ? root.VocabSrs.normalise(loadJson(VOCAB_SRS_KEY, null)) : null;
    const cards = root.VocabDeckCards?.CARDS || [];
    return eligibility.check({
      earned: (id) => root.MilestoneLedger.earnedOf(ledger, id),
      vocabStore: store,
      cardIds: cards.map((card) => card.wordId)
    });
  }

  let shownStatus = "";
  async function refreshStatus() {
    if (!service) return;
    const asked = ++statusAsked;
    const reply = await service.local();
    if (asked !== statusAsked) return;
    status = reply?.ok && reply.enabled ? reply : null;
    // Draw the page again only if what it shows has changed.
    const now = JSON.stringify(status);
    if (now !== shownStatus) {
      shownStatus = now;
      exam.refreshHome();
    }
  }

  // ---- The Exam page's parts ------------------------------------------------------------

  // Home's last card, as a Grammar unit: locked (dashed, with the lock) until
  // the course is finished, then it opens the exam, the claim, or the
  // certificate. Under the tests, the course as Vocab's Deck Progress: a box
  // for each part. About's document sets the exam out formally.

  const COURSE_PARTS = Object.freeze({
    kana: { mark: "あ", colour: "indigo", word: "Complete" },
    vocab: { mark: "語", colour: "teal", word: "Mature" },
    kanji: { mark: "漢", colour: "green", word: "Known" },
    grammar: { mark: "文", colour: "plum", word: "done" }
  });

  // The time left until the next try, ticking each second while the card is
  // on screen; at zero the card is drawn again, with the exam open.
  function countdown(until) {
    const node = make("span", "grammar-unit-cta exam-certification-countdown");
    node.setAttribute("role", "timer");
    node.setAttribute("aria-live", "off");
    const draw = () => {
      const left = Math.max(0, until - Date.now());
      const hours = Math.floor(left / 3600000);
      const minutes = Math.floor((left % 3600000) / 60000);
      const seconds = Math.floor((left % 60000) / 1000);
      node.textContent = `Opens in ${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
      node.setAttribute("aria-label", `The next try opens in ${hours} hours and ${minutes} minutes`);
      return left;
    };
    draw();
    let shown = false;
    const timer = setInterval(() => {
      if (!node.isConnected) {
        if (shown) clearInterval(timer);
        shown = true;
        return;
      }
      shown = true;
      if (draw() <= 0) {
        clearInterval(timer);
        void refreshStatus().then(() => exam.refreshHome());
      }
    }, 1000);
    return node;
  }

  function examCard() {
    void refreshStatus();
    recheckSaved();
    const saved = savedCertificate();
    const open = Boolean(status?.enabled);
    const check = courseCheck();
    const done = check.parts.filter((part) => part.done).length;
    // { state, badge, note, cta, run }: what the card says and opens.
    let view;
    if (saved) {
      view = { state: "complete", badge: ["is-done", "Certified"], note: `Issued to ${saved.credential.name} on ${certificate.longDate(saved.credential.issued)}${saved.credential.distinction ? ", with distinction" : ""}.`, count: "Your certificate", cta: "View certificate", run: () => showCertificate(saved) };
    } else if (status?.claimWaiting) {
      view = { state: "progress", badge: ["is-progress", "You passed"], note: "The claim stays open for 30 minutes after the exam.", count: "Passed", cta: "Claim your certificate", run: () => showClaim() };
    } else if (status?.inProgress) {
      view = { state: "progress", badge: ["is-progress", "In progress"], note: "Carry on before its time runs out: the clock keeps running on Skoura's server.", count: "Sitting in progress", cta: "Continue", run: () => resume() };
    } else if (status?.nextTry && check.eligible) {
      // After a fail, the service waits 24 hours before the next sitting.
      const when = new Date(status.nextTry).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
      view = { state: "open", badge: ["is-progress", "Not passed"], note: `You can sit the exam again from ${when}. The practice tests are there in the meantime.`, count: "Next try", cta: "", until: status.nextTry };
    } else if (!check.eligible) {
      view = { state: "locked", note: "", lock: `Finish the course to unlock: ${done} of ${check.parts.length} parts done` };
    } else if (!open) {
      view = { state: "open", note: "You've finished the course. The certification exam opens in a coming update.", count: "Course finished", cta: "" };
    } else {
      view = { state: "open", note: "A full N5 test, marked by Skoura's server. Pass it to earn a signed Skoura certificate.", count: "Course finished", cta: "Take the exam", run: () => showRules() };
    }

    const item = make("li", "grammar-unit-item");
    const node = make("article", `grammar-unit-card exam-certification is-${view.state}`);
    node.setAttribute("aria-labelledby", "examCertificationTitle");
    const top = make("div", "grammar-unit-card-top");
    const head = make("div", "grammar-unit-card-head");
    head.append(make("span", "grammar-pill", "Final exam"));
    if (view.badge) head.append(view.badge[0] === "is-done" ? withIcon("span", `grammar-unit-badge ${view.badge[0]}`, "check", view.badge[1]) : make("span", `grammar-unit-badge ${view.badge[0]}`, view.badge[1]));
    const glyphs = make("div", "grammar-unit-glyphs");
    glyphs.setAttribute("aria-hidden", "true");
    if (view.state === "locked") {
      [0, 1, 2].forEach((index) => {
        const empty = make("span", "grammar-unit-glyph is-empty");
        if (index === 1) empty.append(icon("lock"));
        glyphs.append(empty);
      });
    } else {
      ["[認|にん]", "[定|てい]"].forEach((markup) => {
        const glyph = japanese("span", "grammar-unit-glyph", markup);
        glyph.dataset.length = "1";
        glyph.dataset.colour = view.state === "complete" ? "green" : "indigo";
        glyphs.append(glyph);
      });
    }
    top.append(head, glyphs);

    const body = make("div", "grammar-unit-card-body");
    const title = make("h3", "grammar-unit-card-title");
    title.id = "examCertificationTitle";
    if (view.run) {
      const opener = make("button", "grammar-unit-open", "Skoura certification exam");
      opener.type = "button";
      opener.id = "examCertificationAction";
      opener.addEventListener("click", view.run);
      title.append(opener);
    } else {
      title.textContent = "Skoura certification exam";
      node.setAttribute("aria-disabled", "true");
    }
    body.append(title);
    const foot = make("div", "grammar-unit-card-foot");
    if (view.state === "locked") {
      foot.append(withIcon("span", "grammar-lock-line", "lock", view.lock));
    } else {
      body.append(make("p", "grammar-unit-card-description", view.note));
      foot.append(make("span", "grammar-unit-count", view.count));
      if (view.until) foot.append(countdown(view.until));
      if (view.cta) {
        const cta = make("span", "grammar-unit-cta is-continue exam-certification-cta", view.cta);
        cta.append(icon("arrow"));
        foot.append(cta);
      }
    }
    body.append(foot);
    node.append(top, body);
    item.append(node);
    return item;
  }

  // The course, as Vocab's Deck Progress: done parts on one bar, then a box
  // for each part with its mark, its colour and how far it has got.
  function progressCard() {
    const check = courseCheck();
    const done = check.parts.filter((part) => part.done).length;
    const section = make("section", "kh-card exam-card exam-course");
    section.setAttribute("aria-labelledby", "examCourseTitle");
    const head = make("div", "kh-card-head");
    const title = make("h2", "kh-card-title", "Course Progress");
    title.id = "examCourseTitle";
    const summary = make("span", "vh-spread-total");
    summary.append(make("strong", "", String(done)), document.createTextNode(` of ${check.parts.length} done`));
    head.append(title, summary);
    const bar = make("div", "vh-spread-bar");
    bar.setAttribute("aria-hidden", "true");
    check.parts.filter((part) => part.done).forEach((part) => {
      const piece = make("span", "vh-spread-part");
      piece.dataset.colour = COURSE_PARTS[part.id]?.colour || "indigo";
      piece.style.width = `${100 / check.parts.length}%`;
      bar.append(piece);
    });
    const list = make("ul", "vh-spread-list exam-course-list");
    list.setAttribute("aria-label", "To unlock the certification exam, finish each part of the course");
    check.parts.forEach((part) => {
      const look = COURSE_PARTS[part.id] || { mark: "", colour: "indigo", word: "done" };
      const box = make("li", `vh-stage-box exam-certification-part${part.done ? " is-done" : ""}`);
      box.dataset.colour = look.colour;
      box.dataset.part = part.id;
      box.title = part.detail;
      const top = make("div", "vh-stage-top");
      const mark = make("span", "vh-stage-mark", look.mark);
      mark.lang = "ja";
      mark.setAttribute("aria-hidden", "true");
      top.append(mark, make("span", "vh-stage-name exam-certification-part-name", part.name));
      const bottom = make("div", "vh-stage-bottom");
      if (part.need === 1) {
        bottom.append(make("strong", "", part.done ? "Done" : "Not yet"));
      } else {
        const count = make("strong", "", part.have.toLocaleString("en-GB"));
        count.append(make("span", "", `/${part.need.toLocaleString("en-GB")}`));
        bottom.append(count);
      }
      bottom.append(make("span", "vh-stage-share", part.done ? "✓" : look.word === "done" ? "" : look.word));
      box.setAttribute("aria-label", `${part.name}: ${part.detail}. ${part.done ? "Done." : "Not done yet."}`);
      box.append(top, bottom);
      list.append(box);
    });
    section.append(head, make("p", "exam-card-note", check.eligible ? "All four done: the Skoura certification exam is unlocked." : "Finish all four to unlock the Skoura certification exam."), bar, list);
    return section;
  }

  // The certification exam's terms, for About's formal document.
  function facts() {
    return {
      rows: [
        ["Eligibility", "The Skoura N5 course finished: Hiragana and Katakana Complete, every Vocab card Mature, every N5 kanji Known, and all 18 grammar units passed with every lesson completed."],
        ["Format", "Vocabulary (20 minutes), grammar and reading (40 minutes), then listening (about 30 minutes). Each section's questions arrive when it begins, and each section must begin within 20 minutes of the last."],
        ["Rules", "The exam must be your own work: no help from anyone, and no dictionaries, translation tools, notes or AI. Answers are never shown. A learner who doesn't pass may sit again after 24 hours."],
        ["The certificate", "A pass may be claimed as a certificate signed by Skoura, in the learner's name, saved as a PDF or printed. With a public page, anyone given its ID can check it online."],
        ["Your data", "Starting sends a check that you're a person and a scrambled ID for this computer. Answers are sent to be marked and are never kept."]
      ]
    };
  }

  const certificationParts = () => ({ card: examCard(), progress: progressCard(), facts: facts() });

  // A page's buttons: regular size, the first at the left, the last at the right.
  function actions(...nodes) {
    const row = make("div", "certification-actions");
    row.append(...nodes);
    return row;
  }

  // ---- Pages ---------------------------------------------------------------------------

  // The Score Reports keep the JLPT paper's look (the N5 band); the other
  // pages open in Home's place (exam.showSubpage), with the header's Home
  // button to go back.
  function page(titleText, ...content) {
    const article = make("article", "n5-exam-report certification-page");
    article.setAttribute("aria-labelledby", "certificationPageTitle");
    const head = make("header", "n5-exam-report-head");
    const title = make("h1", "n5-exam-report-title", titleText);
    title.id = "certificationPageTitle";
    title.tabIndex = -1;
    head.append(make("span", "n5-exam-cover-level", "N5"), title);
    article.append(head, ...content);
    return article;
  }

  const paragraph = (text, className = "certification-text") => make("p", className, text);
  function list(items) {
    const node = make("ul", "certification-list");
    items.forEach((text) => node.append(make("li", "", text)));
    return node;
  }
  // The two documents, as the first launch's Terms and privacy: a card of
  // rows, each opening its document (settings.css's link rows).
  const LEGAL = Object.freeze([
    ["certificate-terms", "Certificate terms", "What you agree to when you claim a certificate"],
    ["certificate-privacy", "Privacy: the certification exam", "What is sent to Skoura's server, and what is kept"]
  ]);
  function chevron() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "settings-chevron");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M9 6l6 6-6 6");
    svg.append(path);
    return svg;
  }
  function legalRow([doc, title, note]) {
    const row = button("", "", "settings-link-row", () => root.openLegalDocument?.(doc));
    const copy = make("span", "settings-row-copy");
    copy.append(make("strong", "", title), make("small", "", note));
    row.append(copy, chevron());
    return row;
  }
  function legalLinks() {
    const card = make("section", "settings-card settings-list certification-links");
    card.setAttribute("aria-label", "Documents to read");
    card.append(...LEGAL.map(legalRow));
    return card;
  }
  // From a Score Report: back to the Exam page.
  const back = () => button("certificationBack", "Back to Exam", "button button-secondary", () => exam.leave());
  // From a page in Home's place: back to Home.
  const backToTab = () => button("certificationBack", "Back", "button button-secondary", () => exam.closeSubpage());

  function showRules() {
    const status_ = make("p", "certification-status");
    status_.id = "certificationStatus";
    status_.setAttribute("role", "status");
    const start = button("certificationStart", "Start the exam", "button exam-button-primary", async () => {
      start.disabled = true;
      // The first time Skoura's server is contacted: is the exam open?
      status_.textContent = "Checking the certification exam is open…";
      const open = await service.status();
      if (!open?.ok || !open.open) {
        start.disabled = false;
        status_.textContent = open?.ok ? "The certification exam isn't open right now." : startError(open);
        return;
      }
      termsVersion = open.termsVersion || termsVersion;
      status_.textContent = "A small window checks you're a person. Then the exam begins.";
      const reply = await service.start();
      if (!reply?.ok) {
        start.disabled = false;
        status_.textContent = startError(reply);
        return;
      }
      runSitting(0);
    });
    exam.showSubpage("Before you start", [
      paragraph("The same three sections, question types, times and pass marks as the practice tests: vocabulary (20 minutes), grammar and reading (40 minutes), and listening (about 30 minutes). Skoura's server sends each section's questions when it begins, times it, and marks your answers."),
      list([
        "One sitting at a time. If you don't pass, you can sit again after 24 hours.",
        "Begin each section within 20 minutes of the last. A sitting left unfinished counts as not passed.",
        "The exam must be your own work: no help from anyone, no dictionaries, translation tools, notes or AI, and don't copy or share the questions.",
        "Your answers are never shown, and you get your Score Report at the end. A pass lets you claim a signed certificate."
      ]),
      paragraph("Starting sends Skoura's server a check that you're a person (Cloudflare Turnstile) and a scrambled ID for this computer, made from Windows' own ID for it. Your answers are sent to be marked and are never kept. The documents below say exactly what is sent and kept."),
      legalLinks(),
      status_,
      actions(backToTab(), start)
    ]);
  }

  function startError(reply) {
    switch (reply?.error) {
      case "turnstile-cancelled": return "The check was closed, so the exam didn't start.";
      case "turnstile": return "The check didn't go through. Try again.";
      case "wait-after-fail": return `You can sit the exam again ${later(reply.retryAfter)}.`;
      case "sitting-open": return "You already have a sitting in progress. Go back to Exam to continue it.";
      case "too-many": return `Too many sittings from this computer or network today. Try again ${later(reply.retryAfter)}.`;
      case "disabled": return "The certification exam isn't available in this version of Skoura.";
      case "closed": case "not-ready": return "The certification exam isn't open right now.";
      case "offline": return "Skoura's server couldn't be reached. Check your connection and try again.";
      default: return "The exam couldn't start. Try again later.";
    }
  }

  function later(seconds) {
    const at = new Date(Date.now() + Math.max(1, Number(seconds) || 0) * 1000);
    return `after ${at.toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" })}`;
  }

  // ---- The sitting ---------------------------------------------------------------------

  function rememberedAnswers() {
    const value = loadJson(ANSWERS_KEY, null);
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  const toDataUrl = (bytes) => {
    let text = "";
    for (let index = 0; index < bytes.length; index += 1) text += String.fromCharCode(bytes[index]);
    return `data:audio/ogg;base64,${btoa(text)}`;
  };

  function runSitting(index) {
    exam.startCertification({
      title: TITLE,
      index,
      async loadSection(sectionId) {
        const reply = await service.startSection(sectionId);
        if (!reply?.ok) {
          if (reply?.sitting && reply.sitting.status !== "open") return { ok: false, over: true, sitting: reply.sitting };
          return { ok: false, message: reply?.error === "offline" ? "Skoura's server couldn't be reached. Check your connection and try again." : "The section couldn't start. Try again." };
        }
        const section = {};
        (reply.mondai || []).forEach((block) => { section[block.id] = block.entries; });
        let clips = new Map();
        if (sectionId === "listening" && reply.clips && Object.keys(reply.clips).length) {
          const audio = await service.clips(reply.clips);
          if (!audio?.ok) return { ok: false, message: "The listening audio couldn't be downloaded. Check your connection and try again: the section's time is already running." };
          clips = new Map(Object.entries(audio.audio).map(([key, bytes]) => [key, toDataUrl(bytes)]));
        }
        const remembered = rememberedAnswers();
        const answers = Object.fromEntries(Object.entries(remembered).filter(([key, value]) => key.startsWith(`${sectionId}:`) && Number.isInteger(value)));
        // The server's deadline includes a minute's grace for the network;
        // the clock shows the section's own time.
        const endsAt = Date.now() + (reply.deadline - reply.serverTime) - 60 * 1000;
        return { ok: true, section, clips, answers, endsAt };
      },
      async handIn(sectionId, answers) {
        const reply = await service.handIn(sectionId, answers);
        if (reply?.ok) {
          const over = reply.sitting.status !== "open";
          if (over) saveJson(ANSWERS_KEY, {});
          return { ok: true, over, sitting: reply.sitting, claim: reply.claim };
        }
        if (["offline", "server-error", "busy"].includes(reply?.error)) return { ok: false, retry: true };
        saveJson(ANSWERS_KEY, {});
        return { ok: false, over: true, sitting: reply?.sitting || null, message: "Your answers reached Skoura's server too late, so this sitting has ended." };
      },
      remember(answers) {
        saveJson(ANSWERS_KEY, answers);
      },
      finished(reply) {
        status = null;
        showResult(reply.sitting);
        void refreshStatus();
      },
      leave() {
        exam.leave();
        void refreshStatus();
      }
    });
  }

  async function resume() {
    const reply = await service.state();
    if (!reply?.ok) {
      void refreshStatus();
      return;
    }
    if (reply.sitting.status !== "open") {
      showResult(reply.sitting);
      return;
    }
    runSitting(reply.sitting.sectionsDone);
  }

  // ---- The result ------------------------------------------------------------------------

  function scoreCell(label, english, value, out) {
    const cell = make("div", "n5-exam-score-cell");
    const head = make("div", "n5-exam-score-head");
    head.append(japanese("span", "n5-exam-score-ja", label), make("span", "n5-exam-score-en", english));
    const number = make("p", "n5-exam-score-value");
    number.append(make("strong", "", value === null || value === undefined ? "**" : String(value)), make("span", "", ` / ${out}`));
    cell.append(head, number);
    return cell;
  }

  function scoreSections(result) {
    const scores = make("section", "n5-exam-scores");
    scores.setAttribute("aria-label", "Scores by scoring section");
    scores.append(japanese("h2", "n5-exam-table-label", "[得点|とくてん][区分|くぶん][別|べつ][得点|とくてん]"),
      scoreCell("[言語|げんご][知識|ちしき]・[読解|どっかい]", "Language knowledge and reading", result?.scores?.knowledge, 120),
      scoreCell("[聴解|ちょうかい]", "Listening", result?.scores?.listening, 60),
      scoreCell("[総合|そうごう][得点|とくてん]", "Total score", result?.scores?.total, engine.TOTAL_POINTS));
    return scores;
  }

  function reference(result) {
    const section = make("section", "n5-exam-reference");
    section.setAttribute("aria-label", "Reference information");
    section.append(japanese("h2", "n5-exam-table-label", "[参考|さんこう][情報|じょうほう]"));
    const cells = make("div", "n5-exam-reference-cells");
    [["[文字|もじ]・[語彙|ごい]", "Vocabulary", "vocabulary"], ["[文法|ぶんぽう]", "Grammar", "grammar"], ["[読解|どっかい]", "Reading", "reading"]].forEach(([label, english, key]) => {
      const cell = make("div", "n5-exam-reference-cell");
      const head = make("div", "n5-exam-score-head");
      head.append(japanese("span", "n5-exam-score-ja", label), make("span", "n5-exam-score-en", english));
      const grade = result?.reference?.[key] || null;
      const letter = make("strong", "n5-exam-grade", grade || "–");
      if (grade) letter.dataset.grade = grade;
      cell.append(head, letter);
      cells.append(cell);
    });
    section.append(cells, make("p", "n5-exam-reference-key", "Ａ: 67% or more correct · Ｂ: 34% to 66% · Ｃ: under 34%"));
    return section;
  }

  function showResult(sitting) {
    const result = sitting?.result || null;
    const passed = Boolean(result?.passed);
    const verdict = make("div", `n5-exam-verdict ${passed ? "is-passed" : "is-not-passed"}`);
    verdict.append(
      japanese("strong", "n5-exam-verdict-ja", passed ? "[合格|ごうかく]" : "[不合格|ふごうかく]"),
      make("span", "n5-exam-verdict-en", passed ? (result.distinction ? "Passed with distinction" : "Passed") : "Not passed")
    );
    const parts = [verdict, scoreSections(result)];
    if (result) parts.push(reference(result));
    if (passed) {
      parts.push(paragraph("CEFR A1 (reading and listening; speaking and writing are not tested)."),
        paragraph("Claim your certificate now: the claim stays open for 30 minutes."),
        actions(back(), button("certificationClaim", "Claim your certificate", "button exam-button-primary", () => showClaim())));
    } else {
      parts.push(paragraph(result?.complete === false
        ? "A section wasn't finished in time, so this sitting counts as not passed. You can sit the exam again after 24 hours."
        : "You can sit the certification exam again after 24 hours. The practice tests are there in the meantime."),
      actions(back()));
    }
    parts.push(make("p", "exam-disclaimer", "Skoura's certification exam, in the format of the JLPT N5. Not JLPT scores: Skoura converts answers to points with a fixed published rule."));
    exam.showPage(page("Score Report", ...parts), "#certificationPageTitle");
  }

  // ---- The claim --------------------------------------------------------------------------

  function field(id, labelText, hint) {
    const wrap = make("div", "certification-field");
    const label = make("label", "certification-label", labelText);
    label.htmlFor = id;
    const input = make("input", "certification-input");
    input.id = id;
    input.type = "text";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.maxLength = 120;
    wrap.append(label, input);
    if (hint) {
      const note = make("p", "certification-hint", hint);
      note.id = `${id}Hint`;
      input.setAttribute("aria-describedby", note.id);
      wrap.append(note);
    }
    return { wrap, input };
  }

  // A confirmation, as the first launch's agree box.
  function checkbox(id, text) {
    const label = make("label", "welcome-agree certification-agree");
    const input = make("input");
    input.type = "checkbox";
    input.id = id;
    label.append(input, make("span", "", text));
    return { label, input };
  }

  function showClaim() {
    const name = field("certificationName", "Your full name, as it should appear on the certificate", "Letters, spaces, hyphens, apostrophes and full stops; 2 to 80 characters. Skoura doesn't check your identity.");
    const again = field("certificationNameAgain", "Type your name again", "This can never be changed.");
    const preview = make("div", "certification-preview");
    preview.setAttribute("aria-label", "Certificate preview");
    const over18 = checkbox("certificationOver18", "I am 18 or older.");
    const publicPage = checkbox("certificationPublic", "I agree that my name, level, date and result will appear on a public page that only people with my certificate ID can open.");
    const terms = checkbox("certificationTerms", "I agree to the certificate terms.");
    const under18Note = paragraph("Under 18, or without agreeing to the public page, your certificate is made and signed in the app only, with no public page, and your name isn't stored on Skoura's server.", "certification-hint");
    const message = make("p", "certification-status");
    message.id = "certificationStatus";
    message.setAttribute("role", "status");
    const claim = button("certificationClaimSubmit", "Claim my certificate", "button exam-button-primary", submit);

    const draw = () => {
      const clean = certificate.cleanName(name.input.value);
      preview.replaceChildren(certificateNode(certificate.svg({
        id: "SK-N5-XXXX-XXXX-XXXX-XXXX",
        name: clean || "Your name",
        issued: new Date().toISOString().slice(0, 10),
        distinction: false,
        published: over18.input.checked && publicPage.input.checked
      }, { iconUrl: ICON, verifyBase: keys.VERIFY_BASE })));
    };
    const sync = () => {
      publicPage.input.disabled = !over18.input.checked;
      if (!over18.input.checked) publicPage.input.checked = false;
      draw();
    };
    name.input.addEventListener("input", draw);
    over18.input.addEventListener("change", sync);
    publicPage.input.addEventListener("change", draw);
    sync();

    async function submit() {
      const typed = certificate.cleanName(name.input.value);
      if (!typed) {
        message.textContent = "Check your name: use letters, spaces, hyphens, apostrophes and full stops, 2 to 80 characters.";
        name.input.focus();
        return;
      }
      if (certificate.cleanName(again.input.value) !== typed) {
        message.textContent = "The two names don't match. Type it the same way twice.";
        again.input.focus();
        return;
      }
      if (!terms.input.checked) {
        message.textContent = "To claim the certificate, agree to the certificate terms.";
        terms.input.focus();
        return;
      }
      claim.disabled = true;
      message.textContent = "A small window checks you're a person. Then your certificate is signed.";
      const reply = await service.claim({
        name: typed,
        nameAgain: typed,
        over18: over18.input.checked,
        publicPage: over18.input.checked && publicPage.input.checked,
        termsAccepted: true,
        termsVersion
      });
      if (!reply?.ok) {
        claim.disabled = false;
        message.textContent = {
          "turnstile-cancelled": "The check was closed, so nothing was claimed.",
          "claim-invalid": "This claim has expired or was already used.",
          name: "Skoura's server didn't accept that name. Check it and try again.",
          offline: "Skoura's server couldn't be reached. Check your connection and try again."
        }[reply?.error] || "The certificate couldn't be claimed. Try again.";
        return;
      }
      const record = certificate.normaliseRecord(reply.certificate);
      if (!record) {
        claim.disabled = false;
        message.textContent = "The certificate that came back couldn't be read. Try again.";
        return;
      }
      // Checked before it's kept: only a certificate signed with Skoura's key
      // is ever saved.
      if (!(await certificate.verify(record, publicKeys()))) {
        claim.disabled = false;
        message.textContent = "The certificate that came back doesn't carry Skoura's signature, so it wasn't saved. Try again.";
        return;
      }
      checked.set(checkKey(record), true);
      saveCertificate(record);
      status = null;
      void refreshStatus();
      showCertificate(record);
    }

    // The form, centred: the name, the preview, the name again, then the
    // confirmations and the documents as on the first launch.
    const form = make("div", "certification-claim");
    form.append(
      paragraph("Type your name exactly as it should appear. You'll see the certificate as it will look before you claim it.", "certification-text certification-claim-lead"),
      name.wrap, preview, again.wrap,
      legalLinks(),
      over18.label, publicPage.label, under18Note, terms.label,
      message
    );
    exam.showSubpage("Claim your certificate", [form, actions(backToTab(), claim)], { focusSelector: "#certificationName" });
  }

  // ---- The certificate ------------------------------------------------------------------

  // LinkedIn's own "Add licence or certification" form, filled in: the
  // certificate's name, Skoura as the issuer, the month and year, the ID and
  // its public page. Opened in the browser; Skoura sends nothing itself, and
  // the learner's name isn't in the link. Only for a certificate with a
  // public page, so the link on LinkedIn can be checked.
  function linkedInUrl(credential) {
    const [year, month] = String(credential.issued).split("-").map(Number);
    const params = new URLSearchParams({
      startTask: "CERTIFICATION_NAME",
      name: `Skoura Certificate in Japanese (${credential.level})`,
      organizationName: "Skoura",
      issueYear: String(year),
      issueMonth: String(month),
      certUrl: `${keys.VERIFY_BASE}${credential.id}`,
      certId: credential.id
    });
    return `https://www.linkedin.com/profile/add?${params}`;
  }
  function linkedInRow(credential, message) {
    const card = make("section", "settings-card settings-list certification-linkedin");
    card.setAttribute("aria-label", "Share your certificate");
    const row = button("certificationLinkedIn", "", "settings-link-row", async () => {
      const reply = await root.desktop?.openExternal?.(linkedInUrl(credential));
      message.textContent = reply?.ok === false ? "LinkedIn couldn't be opened." : "";
    });
    row.dataset.url = linkedInUrl(credential);
    // LinkedIn's "in" mark, drawn here (no image is loaded from LinkedIn).
    const mark = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    mark.setAttribute("class", "certification-linkedin-mark");
    mark.setAttribute("viewBox", "0 0 24 24");
    mark.setAttribute("aria-hidden", "true");
    [["rect", { width: "24", height: "24", rx: "4", fill: "#0A66C2" }],
      ["circle", { cx: "7", cy: "7.2", r: "1.75", fill: "#ffffff" }],
      ["rect", { x: "5.5", y: "9.6", width: "3", height: "9", fill: "#ffffff" }],
      ["path", { d: "M10.6 9.6h2.9v1.3c.45-.85 1.55-1.55 3.1-1.55 2.65 0 3.55 1.7 3.55 4.25v5h-3v-4.45c0-1.2-.3-2.05-1.45-2.05-1.2 0-1.65.9-1.65 2.1v4.4h-2.95z", fill: "#ffffff" }]
    ].forEach(([tag, attributes]) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
      mark.append(node);
    });
    const copy = make("span", "settings-row-copy");
    copy.append(make("strong", "", "Add to your LinkedIn profile"), make("small", "", "Opens LinkedIn with the certificate filled in. You check it there and save it."));
    row.append(mark, copy, chevron());
    card.append(row);
    return card;
  }

  async function showCertificate(record) {
    // Checked before anything is drawn: a copy that fails is never shown,
    // saved or printed.
    if (!(await certificate.verify(record, publicKeys()))) {
      exam.showSubpage("Your certificate", [
        paragraph("This certificate can't be shown. Its signature doesn't match Skoura's, so this copy may have been changed. Skoura only shows, saves and prints certificates whose signature checks out."),
        actions(backToTab())
      ]);
      return;
    }
    checked.set(checkKey(record), true);
    const art = make("div", "certification-certificate certificate-print");
    art.replaceChildren(certificateNode(certificate.svg(record.credential, { iconUrl: ICON, verifyBase: keys.VERIFY_BASE })));
    const checkLine = make("p", "certification-check-line", "Signature checked: this certificate was signed by Skoura and hasn't been changed.");
    checkLine.dataset.valid = "true";
    checkLine.id = "certificationSignature";
    checkLine.setAttribute("role", "status");
    const message = make("p", "certification-status");
    message.setAttribute("role", "status");
    const pdf = button("certificationPdf", "Save as PDF", "button exam-button-primary", async () => {
      const reply = await service.savePdf(record.credential.id);
      message.textContent = reply?.ok ? "Saved." : reply?.canceled ? "" : "The PDF couldn't be saved.";
    });
    const print = button("certificationPrint", "Print", "button button-secondary", async () => {
      const reply = await service.print();
      message.textContent = reply?.ok || reply?.error === "cancelled" ? "" : "The certificate couldn't be printed.";
    });
    const report = button("certificationReport", "Score Report", "button button-secondary", () => showScoreReport(record));
    const where = record.credential.published
      ? paragraph(`Anyone you give the certificate ID to can check it at ${keys.VERIFY_BASE}${record.credential.id}. Only that exact ID opens its page.`)
      : paragraph("This certificate has no public page. Its signature can still be checked with Skoura's public key.");
    const parts = [art, checkLine, where];
    if (record.credential.published) parts.push(linkedInRow(record.credential, message));
    exam.showSubpage("Your certificate", [...parts, message, actions(backToTab(), report, print, pdf)]);
  }

  // The Score Report that goes with the certificate: in the app only.
  function showScoreReport(record) {
    const scores = record.credential.scores || {};
    const result = { scores: { knowledge: scores.knowledge, listening: scores.listening, total: scores.total }, reference: null };
    const verdict = make("div", "n5-exam-verdict is-passed");
    verdict.append(japanese("strong", "n5-exam-verdict-ja", "[合格|ごうかく]"), make("span", "n5-exam-verdict-en", record.credential.distinction ? "Passed with distinction" : "Passed"));
    exam.showPage(page("Score Report",
      paragraph(`Certificate ${record.credential.id} · issued ${certificate.longDate(record.credential.issued)}`),
      verdict,
      scoreSections(result),
      paragraph("CEFR A1 (reading and listening; speaking and writing are not tested)."),
      make("p", "exam-disclaimer", "The certificate itself shows no score. Skoura's certification exam, in the format of the JLPT N5. Not JLPT scores."),
      actions(button("certificationBackToCertificate", "Back to the certificate", "button button-secondary", () => showCertificate(record)))
    ), "#certificationPageTitle");
  }

  // ---- Wiring -----------------------------------------------------------------------------

  exam.setCertificationParts(certificationParts);

  recheckSaved();
  rendererControllers.set("certification", Object.freeze({
    refresh: refreshStatus,
    savedCertificate,
    setKeysForTests: (list) => { testKeys = Array.isArray(list) ? list : null; checked.clear(); },
    checkSaved,
    showCertificate: () => {
      const saved = savedCertificate();
      if (saved) showCertificate(saved);
    }
  }));
})(window);
