"use strict";
// The certification exam in the app, against a stand-in for Skoura's server
// (the real one is tested in its own repository; the main process's client
// in tests/certification-client.js). The Exam page's card, the course
// check, the rules, a whole sitting run by the server's sections, the Score
// Report, the claim with its checks, and the signed certificate, checked
// offline, on the Exam page and in Settings › Certificates.
const assert = require("assert"), path = require("path");
const { app, BrowserWindow } = require("electron");
require("./support/electron-profile").useIsolatedProfile(app, "certification");
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1366, height: 900, webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) errors.push(event.message); });
  await win.loadURL(`file://${path.resolve(__dirname, "../src/index.html").replace(/\\/g, "/")}?view=dashboard`);
  const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
  let checks = 0;
  const check = (value, label) => { assert.ok(value, label); checks += 1; };
  // For a look by eye: SKOURA_CERT_SHOTS=<folder> saves each screen in the
  // light and the dark theme. Off in normal runs.
  const shot = async (name) => {
    const dir = process.env.SKOURA_CERT_SHOTS;
    if (!dir) return;
    for (const [width, height] of [[1366, 900], [800, 700]]) {
      win.setContentSize(width, height);
      for (const theme of ["light", "dark"]) {
        await js(`document.documentElement.dataset.theme = "${theme}"; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));`);
        await new Promise((resolve) => setTimeout(resolve, 300));
        require("fs").mkdirSync(dir, { recursive: true });
        require("fs").writeFileSync(path.join(dir, `${name}-${width}-${theme}.png`), (await win.webContents.capturePage()).toPNG());
      }
    }
    win.setContentSize(1366, 900);
    await js(`delete document.documentElement.dataset.theme;`);
  };

  // The stand-in server: practice test 1's sections, sent without answers;
  // a pass at the end; certificates signed with a throwaway key.
  await js(`
    window.tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    window.waitFor = async (test) => { for (let i = 0; i < 600; i += 1) { if (test()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
    const x = (await crypto.subtle.exportKey("jwk", pair.publicKey)).x;
    window.__testX = x;
    // A key Skoura doesn't trust, for a reply that claims to be signed by it.
    const stranger = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
    const fake = window.fakeServer = { handedIn: {}, claims: [], x, sections: [], open: true, inProgress: false, claimWaiting: false, termsVersion: "certificate-2" };
    window.signedRecord = async (credential) => {
      const signed = window.SkouraCertificate.canonicalJson(credential);
      const signature = toBase64url(await crypto.subtle.sign({ name: "Ed25519" }, pair.privateKey, new TextEncoder().encode(signed)));
      return { credential, signed, signature, kid: "ktest", savedAt: Date.now() };
    };
    const strip = (value) => JSON.parse(JSON.stringify(value, (key, child) => ["answer", "explain", "words", "points", "order", "full", "reading"].includes(key) ? undefined : child));
    const toBase64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
    fake.guard = [];
    window.desktop = {
      examGuard: async (on) => { fake.guard.push(on); return { ok: true, on }; },
      certification: {
        local: async () => ({ ok: true, enabled: true, inProgress: fake.inProgress, claimWaiting: fake.claimWaiting, nextTry: fake.nextTry || null }),
        status: async () => { fake.statusCalls = (fake.statusCalls || 0) + 1; return { ok: true, open: fake.open, termsVersion: fake.termsVersion, inProgress: fake.inProgress, claimWaiting: fake.claimWaiting }; },
        start: async () => { fake.started = true; fake.inProgress = true; return { ok: true }; },
        state: async () => ({ ok: true, sitting: { status: "open", sectionsDone: Object.keys(fake.handedIn).length } }),
        startSection: async (id) => {
          const engine = window.N5ExamEngine;
          const paper = window.N5ExamData.PAPERS[0];
          fake.sections.push(id);
          const now = Date.now();
          return {
            ok: true, section: id, seconds: engine.sectionById(id).seconds, deadline: now + engine.sectionById(id).seconds * 1000 + 60000, serverTime: now, clips: {},
            mondai: engine.mondaiOf(id).map((mondai) => ({ id: mondai.id, entries: strip(paper.sections[id][mondai.id]) }))
          };
        },
        clips: async () => ({ ok: true, audio: {} }),
        handIn: async (id, answers) => {
          fake.handedIn[id] = answers;
          if (id !== "listening") return { ok: true, sitting: { status: "open", sectionsDone: Object.keys(fake.handedIn).length } };
          fake.inProgress = false;
          fake.claimWaiting = true;
          return { ok: true, sitting: { status: "passed", sectionsDone: 3, result: { complete: true, passed: true, distinction: false, scores: { knowledge: 90, listening: 45, total: 135 }, reference: { vocabulary: "A", grammar: "B", reading: "A" } } }, claim: { expires: Date.now() + 1800000 } };
        },
        abandon: async () => ({ ok: true }),
        claim: async (details) => {
          fake.claims.push(details);
          const credential = { v: 2, type: "skoura-certificate", id: "SJP5-7F3A-29C1-K8QZ-M4TD", name: details.name, level: "SJP-5", title: "Skoura Japanese Proficiency · SJP-5 · Beginner", issued: "2026-12-01", distinction: false, scores: { knowledge: 90, listening: 45, total: 135 }, published: details.over18 && details.publicPage, kid: "ktest" };
          const signed = window.SkouraCertificate.canonicalJson(credential);
          const forged = fake.forgeNext; fake.forgeNext = false;
          const signature = toBase64url(await crypto.subtle.sign({ name: "Ed25519" }, (forged ? stranger : pair).privateKey, new TextEncoder().encode(signed)));
          if (!forged) fake.claimWaiting = false;
          return { ok: true, certificate: { credential, signed, signature, kid: "ktest", publicKey: x } };
        },
        publicKeys: async () => ({ ok: true, keys: [{ kid: "ktest", x }] }),
        savePdf: async () => ({ ok: true }),
        print: async (id) => { fake.printed = id; return fake.printReply || { ok: true }; }
      }
    };
    document.querySelector("#examNav").click();
    await waitFor(() => rendererControllers.has("certification"));
    rendererControllers.get("certification").setKeysForTests([{ kid: "ktest", x }]);
    const exam = rendererControllers.get("exam");
    exam.setPaceForTests(0.001);
    exam.setClipPlayerForTests((step, done) => setTimeout(done, 0));
    return waitFor(() => document.querySelector(".exam-certification"));
  `);

  // The layout: more practice tests to come where the exam's card was, and
  // the exam under Course Progress, as wide as it.
  check(await js(`const grid = document.querySelector(".grammar-unit-grid");
    return grid.lastElementChild.querySelector(".exam-coming-soon #examComingSoonTitle")?.textContent === "More practice exams" && !grid.querySelector(".exam-certification") && !grid.querySelector(".exam-coming-soon button");`), "the last card in the tests is more practice exams to come, and opens nothing");
  check(await js(`const course = document.querySelector(".exam-course"); const card = document.querySelector(".exam-certification");
    return course.nextElementSibling === card && Math.abs(card.getBoundingClientRect().width - course.getBoundingClientRect().width) < 1;`), "the certification exam sits under Course Progress, as wide as it");
  await js(`document.querySelector(".exam-coming-soon").scrollIntoView({ block: "start" }); return true;`);
  await shot("exam-home-locked");
  // The card: the course isn't finished, so the exam is locked.
  check(await js(`return document.querySelector("#examCertificationTitle").textContent === "Skoura Japanese Proficiency Certificate exam";`), "the Exam page shows the certification card when the server says it is open");
  check(await js(`return document.querySelector(".exam-certification").classList.contains("is-locked") && !document.querySelector("#examCertificationAction");`), "the exam is locked until the course is finished");
  check(await js(`return [...document.querySelectorAll(".exam-certification-part-name")].map((n) => n.textContent).join("|") === "Kana|Vocab|Kanji|Grammar";`), "the checklist names the four parts of the course");
  check(await js(`return document.querySelectorAll(".exam-certification-part.is-done").length === 0;`), "nothing is ticked on a new profile");

  // Finish the course (as the milestones and the deck's log would record it).
  await js(`
    const ids = [...CertificationEligibility.KANA, ...CertificationEligibility.KANJI, ...CertificationEligibility.GRAMMAR_UNITS, CertificationEligibility.GRAMMAR_LESSONS];
    const earned = Object.fromEntries(ids.map((id) => [id, { at: Date.now(), estimated: false, basis: "recorded" }]));
    saveJson(MILESTONES_EARNED_KEY, { ...(loadJson(MILESTONES_EARNED_KEY, null) || {}), earned: { ...(loadJson(MILESTONES_EARNED_KEY, null)?.earned || {}), ...earned } });
    const log = VocabDeckCards.CARDS.map((card, index) => ({ id: card.wordId, rating: 3, interval: 25, at: 1700000000000 + index }));
    saveJson(VOCAB_SRS_KEY, { version: 1, cards: {}, log });
    rendererControllers.get("exam").refreshHome();
    return true;
  `);
  check(await js(`return document.querySelectorAll(".exam-certification-part.is-done").length === 4 && Boolean(document.querySelector("#examCertificationAction"));`), "the finished course unlocks the exam");
  await js(`document.querySelector(".exam-course").scrollIntoView({ block: "start" }); return true;`);
  await shot("exam-home-unlocked");
  // After a fail, the card says when the next try opens, with no button.
  check(await js(`
    fakeServer.nextTry = Date.now() + 5 * 60 * 60 * 1000;
    await rendererControllers.get("certification").refresh(); rendererControllers.get("exam").refreshHome(); await tick();
    const waiting = !document.querySelector("#examCertificationAction") && document.querySelector(".exam-certification").textContent.includes("You can sit the exam again from");
    fakeServer.nextTry = null;
    await rendererControllers.get("certification").refresh(); rendererControllers.get("exam").refreshHome(); await tick();
    return waiting && Boolean(document.querySelector("#examCertificationAction"));`), "after a fail, the card shows when the next try opens");
  check(await js(`return !fakeServer.statusCalls;`), "showing the Exam page and its card never contacts the server");

  // The rules, then start.
  await js(`document.querySelector("#examCertificationAction").click(); await tick(); return true;`);
  check(await js(`return document.querySelector("#examSubpageTitle").textContent === "Before you start" && document.body.textContent.includes("no dictionaries, translation tools, notes or AI");`), "the rules page sets out the exam and its rules");
  check(await js(`return [...document.querySelectorAll(".certification-links button")].length === 2;`), "the certificate terms and privacy notice are a click away");
  // A server offering other terms than the ones this app shows (an older
  // service): the exam doesn't start, so no one agrees to unseen terms.
  check(await js(`
    fakeServer.termsVersion = "certificate-1";
    document.querySelector("#certificationStart").click();
    await waitFor(() => document.querySelector("#certificationStatus").textContent.includes("isn't open right now"));
    const refused = !fakeServer.started && document.querySelector("#certificationStatus").textContent === "The SJP-5 exam isn't open right now.";
    fakeServer.termsVersion = "certificate-2";
    return refused;`), "the exam starts only when the server offers the certificate-2 terms this app shows");
  await js(`document.querySelector("#certificationStart").click(); return waitFor(() => document.querySelector("#n5ExamBegin"));`);
  check(await js(`return fakeServer.started === true && document.querySelector(".n5-exam-cover-where").textContent.startsWith("SJP-5 exam · Section 1 of 3");`), "the sitting opens on the first section's cover");
  check(await js(`return document.querySelector("#n5ExamLeave").textContent === "Leave for now";`), "the cover's way out leaves the sitting to come back to");
  // The guard: on from the first cover, so screenshots show black and
  // nothing on the page can be copied.
  check(await js(`return fakeServer.guard.join() === "true" && document.documentElement.classList.contains("is-exam-guarded");`), "the guard is on while the sitting is on screen");
  check(await js(`const copy = new Event("copy", { bubbles: true, cancelable: true }); document.querySelector(".n5-exam-cover").dispatchEvent(copy);
    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true }); document.querySelector(".n5-exam-cover").dispatchEvent(menu);
    return copy.defaultPrevented && menu.defaultPrevented && getComputedStyle(document.querySelector(".n5-exam-cover-title")).userSelect === "none";`), "the sitting's text can't be copied, selected or given a menu");
  check(await js(`const cover = document.querySelector(".exam-guard-cover"); window.dispatchEvent(new Event("blur")); const black = !cover.hidden && getComputedStyle(cover).backgroundColor === "rgb(0, 0, 0)";
    window.dispatchEvent(new Event("focus")); return black && cover.hidden;`), "the window goes black while Skoura isn't the active window, and comes back");

  // Each section: the server sends it when it begins, and takes the answers.
  for (const [sectionId, count] of [["vocabulary", 21], ["grammar-reading", 22]]) {
    await js(`document.querySelector("#n5ExamBegin").click(); return waitFor(() => document.querySelectorAll(".n5-exam-question").length);`);
    check(await js(`return fakeServer.sections.at(-1) === "${sectionId}" && document.querySelectorAll(".n5-exam-question").length === ${count};`), `the ${sectionId} questions come from the server`);
    check(await js(`return !document.querySelector("#n5ExamEnd");`), "a certification sitting can't be thrown away part-way");
    // Nothing outside the exam can be reached mid-section (the
    // rest of Skoura has the words, grammar and kanji in it).
    check(await js(`const exam = document.querySelector("#examView");
      const reachable = [...document.querySelectorAll("a[href], button, input, select, textarea, [tabindex]")].filter((node) => {
        if (exam.contains(node) || node.closest("[inert], [hidden], dialog:not([open])") || node.disabled) return false;
        const box = node.getBoundingClientRect(); const style = getComputedStyle(node);
        return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.display !== "none";
      });
      if (reachable.length) console.log("reachable: " + reachable.map((node) => node.id || node.className || node.tagName).join(", "));
      return reachable.length === 0;`), `nothing outside the exam can be reached during ${sectionId}`);
    await js(`document.querySelector(".n5-exam-question .n5-exam-choice").click(); await tick(); document.querySelector("#n5ExamFinish").click(); await tick(); document.querySelector("#n5ExamConfirmFinish").click(); return waitFor(() => document.querySelector("#n5ExamNext"));`);
    check(await js(`return Object.keys(fakeServer.handedIn["${sectionId}"]).length === 1 && Object.keys(fakeServer.handedIn["${sectionId}"]).every((key) => key.startsWith("${sectionId}:"));`), `the ${sectionId} answers go to the server, and only that section's`);
    await js(`document.querySelector("#n5ExamNext").click(); return waitFor(() => document.querySelector("#n5ExamBegin"));`);
  }
  // Listening plays through by itself, then hands in.
  await js(`document.querySelector("#n5ExamBegin").click(); return waitFor(() => fakeServer.handedIn.listening);`);
  check(await js(`return fakeServer.sections.at(-1) === "listening";`), "the listening questions come from the server");
  await js(`return waitFor(() => document.querySelector("#n5ExamNext")?.textContent === "See your result");`);
  await js(`document.querySelector("#n5ExamNext").click(); return waitFor(() => document.querySelector(".n5-exam-verdict"));`);
  check(await js(`return document.querySelector(".n5-exam-verdict-en").textContent === "Passed" && [...document.querySelectorAll(".n5-exam-score-value strong")].map((n) => n.textContent).join("|") === "90|45|135";`), "the Score Report shows the server's result");
  check(await js(`return [...document.querySelectorAll(".n5-exam-grade")].map((n) => n.textContent).join("") === "ABA";`), "with the reference grades");
  check(await js(`return document.querySelector(".n5-exam-verdict") && !document.body.textContent.includes("CEFR A1 (reading and listening");`), "the certification Score Report shows no CEFR level");
  check(await js(`const copy = new Event("copy", { bubbles: true, cancelable: true }); document.body.dispatchEvent(copy);
    return fakeServer.guard.at(-1) === false && !document.documentElement.classList.contains("is-exam-guarded") && !copy.defaultPrevented;`), "the guard is off again once the sitting is over");

  // The claim: the checks happen before anything is sent.
  await js(`document.querySelector("#certificationClaim").click(); return waitFor(() => document.querySelector("#certificationName"));`);
  const claim = async (name, again) => js(`
    const set = (selector, value) => { const input = document.querySelector(selector); input.value = value; input.dispatchEvent(new Event("input")); };
    set("#certificationName", ${JSON.stringify(name)}); set("#certificationNameAgain", ${JSON.stringify(again)});
    document.querySelector("#certificationClaimSubmit").click(); await tick();
    return document.querySelector("#certificationStatus").textContent;
  `);
  check((await claim("Aiko 2", "Aiko 2")).startsWith("Check your name"), "a name with digits is refused");
  check((await claim("\u3164\u3164", "\u3164\u3164")).startsWith("Check your name"), "a name of letters that draw nothing is refused");
  // An 80-letter Japanese name ran 400 units off both sides of the
  // certificate; it now fits inside the frame (78 to 1045).
  await claim("あ".repeat(80), "");
  check(await js(`await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const text = [...document.querySelectorAll(".certification-preview svg text")].find((n) => n.getAttribute("y") === "414");
    const box = text.getBBox();
    return text.textContent === "${"あ".repeat(80)}" && box.x >= 90 && box.x + box.width <= 1033;`), "a very long name fits inside the certificate's frame");
  check((await claim("Aiko Tanaka", "Aiko Tanakaa")).startsWith("The two names don't match"), "the name must be typed the same twice");
  check((await claim("Aiko Tanaka", "Aiko Tanaka")).startsWith("To claim the certificate, agree"), "the terms must be agreed to");
  check(await js(`return fakeServer.claims.length === 0;`), "nothing is sent until the form is right");
  check(await js(`return document.querySelector("#certificationPublic").disabled === true;`), "the public page needs 18 or over first");
  check(await js(`return document.querySelector(".certification-preview svg text:nth-of-type(8)")?.textContent === "Aiko Tanaka" || document.querySelector(".certification-preview").textContent.includes("Aiko Tanaka");`), "the preview shows the name as typed");
  await js(`
    document.querySelector("#certificationOver18").click(); await tick();
    document.querySelector("#certificationPublic").click(); await tick();
    document.querySelector("#certificationTerms").click(); await tick();
    fakeServer.forgeNext = true;
    document.querySelector("#certificationClaimSubmit").click();
    return waitFor(() => document.querySelector("#certificationStatus").textContent.includes("doesn't carry Skoura's signature"));
  `);
  check(await js(`return document.querySelector("#certificationStatus").textContent.includes("wasn't saved") && !document.querySelector("#certificationSignature") && !document.querySelector(".certificate-print") && !(loadJson(CERTIFICATES_KEY, null)?.certificates || []).length;`), "a claimed certificate not signed with Skoura's key is never saved or shown");
  await js(`
    document.querySelector("#certificationClaimSubmit").click();
    return waitFor(() => document.querySelector("#certificationSignature")?.dataset.valid);
  `);
  check(await js(`return JSON.stringify(fakeServer.claims[0]) === JSON.stringify({ name: "Aiko Tanaka", nameAgain: "Aiko Tanaka", over18: true, publicPage: true, termsAccepted: true, termsVersion: "certificate-2" });`), "the claim sends the name, the three confirmations and the certificate-2 terms");
  check(await js(`return document.querySelector("#certificationSignature").dataset.valid === "true";`), "the certificate's signature checks out offline");
  check(await js(`return document.querySelector(".certification-certificate").textContent.includes("Aiko Tanaka") && document.querySelector(".certification-certificate").textContent.includes("SJP5-7F3A-29C1-K8QZ-M4TD");`), "the certificate shows the name and its ID");
  check(await js(`const words = [...document.querySelectorAll(".certification-certificate text")].map((n) => n.textContent).join(" | ");
    return words.includes("Skoura Japanese Proficiency") && words.includes("SJP-5 · Beginner") && !words.includes("CEFR") && !words.includes("Certificate in Japanese");`), "a new certificate is drawn as SJP-5");
  check(await js(`return !/135|90|45/.test([...document.querySelectorAll(".certification-certificate text")].map((n) => n.textContent).join(" "));`), "the certificate shows no score");
  check(await js(`return document.querySelector(".certification-certificate").classList.contains("certificate-print");`), "only the certificate prints");
  check(await js(`document.querySelector("#certificationPrint").click();
    await waitFor(() => document.querySelector(".certification-status")?.textContent);
    const opened = fakeServer.printed === "SJP5-7F3A-29C1-K8QZ-M4TD" && document.querySelector(".certification-status").textContent === "Opened in your PDF app. Print it from there.";
    fakeServer.printReply = { ok: false, error: "no-pdf-app" };
    document.querySelector("#certificationPrint").click();
    const none = await waitFor(() => document.querySelector(".certification-status").textContent === "No app for PDF files was found. Use Save as PDF instead.");
    fakeServer.printReply = null;
    document.querySelector(".certification-status").textContent = "";
    return opened && none;`), "Print opens the certificate as a PDF in the PDF app, and says so when there is none");
  check(await js(`return loadJson(CERTIFICATES_KEY, null).certificates.length === 1;`), "the certificate is saved on this computer");
  check(await js(`
    const url = new URL(document.querySelector("#certificationLinkedIn").dataset.url);
    return url.origin === "https://www.linkedin.com" && url.pathname === "/profile/add" && url.searchParams.get("certId") === "SJP5-7F3A-29C1-K8QZ-M4TD"
      && url.searchParams.get("name") === "Skoura Japanese Proficiency (SJP-5)"
      && url.searchParams.get("organizationName") === "Skoura" && url.searchParams.get("certUrl").endsWith("/verify/SJP5-7F3A-29C1-K8QZ-M4TD") && !url.href.includes("Aiko");`), "Add to LinkedIn fills in LinkedIn's form, without the name");
  await shot("sjp5-certificate");

  // The Score Report that goes with it, then back.
  await js(`document.querySelector("#certificationReport").click(); return waitFor(() => document.querySelector("#certificationBackToCertificate"));`);
  check(await js(`return [...document.querySelectorAll(".n5-exam-score-value strong")].map((n) => n.textContent).join("|") === "90|45|135";`), "the Score Report shows the scores");
  check(await js(`return !document.body.textContent.includes("CEFR A1 (reading and listening");`), "an SJP-5 certificate's Score Report shows no CEFR level");
  await shot("sjp5-score-report");

  // Back on the Exam page, the card leads to the certificate.
  await js(`document.querySelector("#certificationBackToCertificate").click(); await tick(); document.querySelector("#certificationBack").click(); return waitFor(() => document.querySelector(".exam-certification-cta")?.textContent === "View certificate");`);
  check(true, "the card now leads to the certificate");

  // A changed copy no longer checks out.
  check(await js(`
    const saved = loadJson(CERTIFICATES_KEY, null);
    const tampered = { ...saved.certificates[0], signed: saved.certificates[0].signed.replace("Aiko Tanaka", "Someone Else") };
    tampered.credential = undefined;
    return (await SkouraCertificate.verify(tampered, [{ kid: "ktest", x: fakeServer.x }])) === false;
  `), "a changed certificate fails the check");

  // Deleting all local data warns that the certificate goes too.
  check(await js(`
    document.querySelector("#deleteAllLocalData").click(); await tick();
    const warning = document.querySelector("#deleteAllDataCertificate");
    const shown = !warning.hidden && warning.textContent.includes("still be checked online");
    document.querySelector("#cancelDeleteAllData").click(); await tick();
    return shown;
  `), "Delete all local data warns that the certificate is deleted too");

  // Settings › Certificates lists the SJP levels and which are achieved;
  // Profile no longer shows certificates.
  await js(`document.querySelector("#profileNav").click(); return waitFor(() => document.querySelector("#profileView") && !document.querySelector("#profileView").hidden);`);
  check(await js(`await tick(); return !document.querySelector("#profileView").textContent.includes("SJP5-7F3A-29C1-K8QZ-M4TD");`), "Profile doesn't show certificates any more");
  await js(`document.querySelector("#openSettings").click(); return waitFor(() => document.querySelector("#settingsView") && !document.querySelector("#settingsView").hidden);`);
  check(await js(`return document.querySelector("#sjpCertificatesSummary").textContent === "Achieved: SJP-5." && document.querySelector("#viewSjpCertificates").textContent === "View SJP certificates";`), "Settings says which SJP certificates are achieved");
  await js(`document.querySelector("#viewSjpCertificates").scrollIntoView({ block: "center" });`);
  await shot("settings-certificates");
  await js(`document.querySelector("#viewSjpCertificates").click(); return waitFor(() => document.querySelector("#sjpCertificatesDialog").open);`);
  check(await js(`
    const rows = [...document.querySelectorAll("#sjpCertificatesList > .settings-link-row")];
    const titles = rows.map((row) => row.querySelector("strong").textContent).join("|");
    const first = rows[0];
    return titles === "SJP-5 · Beginner|SJP-4|SJP-3|SJP-2|SJP-1"
      && first.tagName === "BUTTON" && first.classList.contains("is-achieved") && first.dataset.certificateId === "SJP5-7F3A-29C1-K8QZ-M4TD"
      && first.textContent.includes("Achieved: passed, 1 December 2026.") && first.querySelector(".sjp-certificate-id").textContent === "Certificate ID SJP5-7F3A-29C1-K8QZ-M4TD"
      && rows.slice(1).every((row) => row.tagName === "DIV" && row.classList.contains("is-not-achieved") && row.textContent.includes("Coming soon") && !row.textContent.includes("JLPT"))
      ;`), "View SJP certificates lists SJP-5 to SJP-1, with SJP-5 achieved and the rest coming soon");
  await shot("sjp-certificates-dialog");
  // In a short window the list scrolls with Skoura's own thin bar, never Windows'.
  win.setContentSize(1000, 560);
  check(await js(`
    await new Promise((r) => setTimeout(r, 300));
    const list = document.querySelector("#sjpCertificatesList");
    const bar = document.querySelector("#sjpCertificatesScrollbar");
    return list.scrollHeight > list.clientHeight && getComputedStyle(list).scrollbarWidth === "none"
      && !bar.hidden && bar.getAttribute("role") === "scrollbar" && bar.querySelector(".settings-scrollbar-thumb").offsetHeight >= 44;`), "the certificates list scrolls with Skoura's own scrollbar");
  await shot("sjp-certificates-dialog-short");
  win.setContentSize(1366, 900);
  check(await js(`
    document.querySelector("#sjpCertificatesList .is-achieved").click();
    const shown = await waitFor(() => document.querySelector("#certificationSignature")?.dataset.valid === "true" && !document.querySelector("#examView").hidden);
    const closed = !document.querySelector("#sjpCertificatesDialog").open;
    document.querySelector("#certificationBack").click(); await waitFor(() => !document.querySelector(".certificate-print"));
    return shown && closed;`), "an achieved level opens its certificate on the Exam page");

  // An older certificate (claimed with Skoura 0.2.2: "Certificate in
  // Japanese", SK-N5-) keeps its own words everywhere.
  check(await js(`
    const original = localStorage.getItem(CERTIFICATES_KEY);
    const old = await signedRecord({ v: 1, type: "skoura-certificate", id: "SK-N5-7F3A-29C1-K8QZ-M4TD", name: "Aiko Tanaka", level: "N5", title: "Certificate in Japanese · Beginner · CEFR A1 · JLPT N5 content", issued: "2026-11-30", distinction: true, scores: { knowledge: 110, listening: 50, total: 160 }, published: true, kid: "ktest" });
    localStorage.setItem(CERTIFICATES_KEY, JSON.stringify({ version: 1, certificates: [old] }));
    const controller = rendererControllers.get("certification");
    await controller.checkSaved();
    const kept = controller.savedCertificate()?.credential.id === "SK-N5-7F3A-29C1-K8QZ-M4TD";
    document.querySelector("#openSettings").click(); await tick();
    document.querySelector("#viewSjpCertificates").click();
    await waitFor(() => document.querySelector("#sjpCertificatesDialog").open);
    const rows = [...document.querySelectorAll("#sjpCertificatesList > .settings-link-row")];
    const settingsName = document.querySelector("#sjpCertificatesSummary").textContent === "You have an earlier Skoura N5 certificate. SJP-5 is next."
      && rows.length === 6 && rows[0].classList.contains("is-not-achieved") && rows[0].textContent.includes("Not yet")
      && rows[5].querySelector("strong").textContent === "Skoura N5 certificate" && rows[5].dataset.certificateId === "SK-N5-7F3A-29C1-K8QZ-M4TD"
      && rows[5].textContent.includes("Issued before SJP and still valid");
    document.querySelector("#sjpCertificatesClose").click();
    document.querySelector("#examNav").click(); await tick(); await tick();
    controller.showCertificate(); await waitFor(() => document.querySelector("#certificationSignature"));
    const words = [...document.querySelectorAll(".certification-certificate text")].map((n) => n.textContent).join(" | ");
    const drawnOld = words.includes("Certificate in Japanese") && words.includes("Beginner · CEFR A1 · JLPT N5 content") && words.includes("SK-N5-7F3A-29C1-K8QZ-M4TD") && !words.includes("SJP-5");
    const linkedIn = new URL(document.querySelector("#certificationLinkedIn").dataset.url).searchParams.get("name") === "Skoura Certificate in Japanese (N5)";
    document.querySelector("#certificationReport").click(); await waitFor(() => document.querySelector("#certificationBackToCertificate"));
    const reportCefr = document.body.textContent.includes("CEFR A1 (reading and listening");
    // Back to the Exam page, as a learner would leave it.
    document.querySelector("#certificationBackToCertificate").click(); await tick();
    document.querySelector("#certificationBack").click(); await waitFor(() => !document.querySelector(".certificate-print"));
    localStorage.setItem(CERTIFICATES_KEY, original);
    await controller.checkSaved();
    return kept && settingsName && drawnOld && linkedIn && reportCefr;
  `), "an older SK-N5 certificate is kept, drawn, named and reported in its own words");

  // A certificate changed on this PC (say, in an edited backup that is
  // restored) is never drawn, saved or printed: the app can't make a fake.
  check(await js(`
    const original = localStorage.getItem(CERTIFICATES_KEY);
    const saved = JSON.parse(original);
    const forged = { ...saved.certificates[0], signed: saved.certificates[0].signed.replace("Aiko Tanaka", "Someone Else") };
    forged.credential = JSON.parse(forged.signed);
    localStorage.setItem(CERTIFICATES_KEY, JSON.stringify({ version: 1, certificates: [forged] }));
    const controller = rendererControllers.get("certification");
    await controller.checkSaved();
    const noneTrusted = controller.savedCertificate() === null;
    controller.refreshSettings();
    document.querySelector("#openSettings").click(); await tick();
    document.querySelector("#viewSjpCertificates").click();
    await waitFor(() => document.querySelector("#sjpCertificatesDialog").open);
    const settingsHides = document.querySelector("#sjpCertificatesSummary").textContent.startsWith("No certificates yet")
      && !document.querySelector("#sjpCertificatesList .is-achieved") && !document.body.textContent.includes("Someone Else");
    document.querySelector("#sjpCertificatesClose").click();
    document.querySelector("#examNav").click(); await tick(); await tick();
    const cardHides = document.querySelector(".exam-certification-cta")?.textContent !== "View certificate";
    controller.showCertificate(); await tick(); await tick();
    const neverDrawn = !document.querySelector(".certificate-print") && !document.querySelector("#certificationPdf") && !document.querySelector("#certificationPrint");
    localStorage.setItem(CERTIFICATES_KEY, original);
    return noneTrusted && settingsHides && cardHides && neverDrawn;
  `), "a changed certificate is never shown, saved as a PDF or printed");

  // The longest name the server signs (80 letters, no spaces)
  // stays inside the Exam card, the Settings list and the certificate.
  const longName = await js(`
    const original = localStorage.getItem(CERTIFICATES_KEY);
    const long = await signedRecord({ v: 2, type: "skoura-certificate", id: "SJP5-7F3A-29C1-K8QZ-M4TE", name: "W".repeat(80), level: "SJP-5", title: "Skoura Japanese Proficiency · SJP-5 · Beginner", issued: "2026-12-04", distinction: true, scores: { knowledge: 120, listening: 60, total: 180 }, published: true, kid: "ktest" });
    localStorage.setItem(CERTIFICATES_KEY, JSON.stringify({ version: 1, certificates: [long] }));
    const controller = rendererControllers.get("certification");
    await controller.checkSaved();
    document.querySelector("#certificationBack")?.click(); await tick();
    document.querySelector("#examNav").click(); await tick(); await tick();
    await waitFor(() => document.querySelector(".exam-certification")?.getBoundingClientRect().width > 0);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const fits = (node) => node && node.scrollWidth <= node.clientWidth + 1;
    const card = document.querySelector(".exam-certification");
    const note = card.querySelector(".grammar-unit-card-description");
    const cardFits = note.textContent.includes("W".repeat(80)) && fits(note) && fits(card) && card.getBoundingClientRect().right <= document.documentElement.clientWidth;
    const measured = { text: note.textContent.slice(0, 30), note: [note.scrollWidth, note.clientWidth], card: [card.scrollWidth, card.clientWidth, Math.round(card.getBoundingClientRect().right), document.documentElement.clientWidth] };
    controller.showCertificate(); await tick(); await tick();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const text = [...document.querySelectorAll(".certification-certificate svg text")].find((n) => n.getAttribute("y") === "414");
    const box = text.getBBox();
    const drawnFits = box.x >= 90 && box.x + box.width <= 1033;
    document.querySelector("#certificationBack")?.click(); await tick();
    localStorage.setItem(CERTIFICATES_KEY, original);
    await controller.checkSaved();
    return cardFits && drawnFits ? true : JSON.stringify({ ...measured, drawn: [Math.round(box.x), Math.round(box.x + box.width)] });
  `);
  check(longName === true, `an 80-letter name fits the Exam card and the certificate ${longName === true ? "" : longName}`);

  // In the app itself (whose preload sets desktop.noTestHooks)
  // the test hooks do nothing, so they can't make it trust another key: a
  // certificate signed with the test key is then not Skoura's.
  check(await js(`
    const controller = rendererControllers.get("certification");
    window.desktop.noTestHooks = true;
    controller.setKeysForTests([{ kid: "ktest", x: "${"A".repeat(43)}" }]);
    const record = controller.savedCertificate();
    const trustedNow = await SkouraCertificate.verify(record, [{ kid: "ktest", x: window.__testX }]);
    controller.showCertificate(); await tick(); await tick();
    const refused = !document.querySelector(".certificate-print") && document.body.textContent.includes("This certificate can't be shown");
    delete window.desktop.noTestHooks;
    controller.showCertificate(); await tick(); await tick();
    const shownAgain = Boolean(document.querySelector(".certificate-print"));
    return trustedNow && refused && shownAgain;
  `), "the app ignores the test hooks: only Skoura's own keys are trusted");

  assert.deepEqual(errors.filter((message) => !/favicon|Autofill/.test(message)), [], "no console errors");
  console.log(`Certification e2e passed (${checks} checks).`);
  app.exit(0);
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
