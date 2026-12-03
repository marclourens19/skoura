"use strict";
// The certification exam in the app, against a stand-in for Skoura's server
// (the real one is tested in its own repository; the main process's client
// in tests/certification-client.js). The Exam page's card, the course
// check, the rules, a whole sitting run by the server's sections, the Score
// Report, the claim with its checks, and the signed certificate, checked
// offline, on the Exam page and on Profile.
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

  // The stand-in server: practice test 1's sections, sent without answers;
  // a pass at the end; certificates signed with a throwaway key.
  await js(`
    window.tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    window.waitFor = async (test) => { for (let i = 0; i < 600; i += 1) { if (test()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
    const x = (await crypto.subtle.exportKey("jwk", pair.publicKey)).x;
    // A key Skoura doesn't trust, for a reply that claims to be signed by it.
    const stranger = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
    const fake = window.fakeServer = { handedIn: {}, claims: [], x, sections: [], open: true, inProgress: false, claimWaiting: false };
    const strip = (value) => JSON.parse(JSON.stringify(value, (key, child) => ["answer", "explain", "words", "points", "order", "full", "reading"].includes(key) ? undefined : child));
    const toBase64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
    window.desktop = {
      certification: {
        local: async () => ({ ok: true, enabled: true, inProgress: fake.inProgress, claimWaiting: fake.claimWaiting, nextTry: fake.nextTry || null }),
        status: async () => { fake.statusCalls = (fake.statusCalls || 0) + 1; return { ok: true, open: fake.open, termsVersion: "certificate-1", inProgress: fake.inProgress, claimWaiting: fake.claimWaiting }; },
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
          const credential = { v: 1, type: "skoura-certificate", id: "SK-N5-7F3A-29C1-K8QZ-M4TD", name: details.name, level: "N5", title: "Certificate in Japanese · Beginner · CEFR A1 · JLPT N5 content", issued: "2026-12-01", distinction: false, scores: { knowledge: 90, listening: 45, total: 135 }, published: details.over18 && details.publicPage, kid: "ktest" };
          const signed = window.SkouraCertificate.canonicalJson(credential);
          const forged = fake.forgeNext; fake.forgeNext = false;
          const signature = toBase64url(await crypto.subtle.sign({ name: "Ed25519" }, (forged ? stranger : pair).privateKey, new TextEncoder().encode(signed)));
          if (!forged) fake.claimWaiting = false;
          return { ok: true, certificate: { credential, signed, signature, kid: "ktest", publicKey: x } };
        },
        publicKeys: async () => ({ ok: true, keys: [{ kid: "ktest", x }] }),
        savePdf: async () => ({ ok: true }),
        print: async () => ({ ok: true })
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

  // The card: the course isn't finished, so the exam is locked.
  check(await js(`return document.querySelector("#examCertificationTitle").textContent === "Skoura certification exam";`), "the Exam page shows the certification card when the server says it is open");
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
  await js(`document.querySelector("#certificationStart").click(); return waitFor(() => document.querySelector("#n5ExamBegin"));`);
  check(await js(`return fakeServer.started === true && document.querySelector(".n5-exam-cover-where").textContent.startsWith("Skoura N5 certification exam · Section 1 of 3");`), "the sitting opens on the first section's cover");
  check(await js(`return document.querySelector("#n5ExamLeave").textContent === "Leave for now";`), "the cover's way out leaves the sitting to come back to");

  // Each section: the server sends it when it begins, and takes the answers.
  for (const [sectionId, count] of [["vocabulary", 21], ["grammar-reading", 22]]) {
    await js(`document.querySelector("#n5ExamBegin").click(); return waitFor(() => document.querySelectorAll(".n5-exam-question").length);`);
    check(await js(`return fakeServer.sections.at(-1) === "${sectionId}" && document.querySelectorAll(".n5-exam-question").length === ${count};`), `the ${sectionId} questions come from the server`);
    check(await js(`return !document.querySelector("#n5ExamEnd");`), "a certification sitting can't be thrown away part-way");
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

  // The claim: the checks happen before anything is sent.
  await js(`document.querySelector("#certificationClaim").click(); return waitFor(() => document.querySelector("#certificationName"));`);
  const claim = async (name, again) => js(`
    const set = (selector, value) => { const input = document.querySelector(selector); input.value = value; input.dispatchEvent(new Event("input")); };
    set("#certificationName", ${JSON.stringify(name)}); set("#certificationNameAgain", ${JSON.stringify(again)});
    document.querySelector("#certificationClaimSubmit").click(); await tick();
    return document.querySelector("#certificationStatus").textContent;
  `);
  check((await claim("Aiko 2", "Aiko 2")).startsWith("Check your name"), "a name with digits is refused");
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
  check(await js(`return JSON.stringify(fakeServer.claims[0]) === JSON.stringify({ name: "Aiko Tanaka", nameAgain: "Aiko Tanaka", over18: true, publicPage: true, termsAccepted: true, termsVersion: "certificate-1" });`), "the claim sends the name and the three confirmations");
  check(await js(`return document.querySelector("#certificationSignature").dataset.valid === "true";`), "the certificate's signature checks out offline");
  check(await js(`return document.querySelector(".certification-certificate").textContent.includes("Aiko Tanaka") && document.querySelector(".certification-certificate").textContent.includes("SK-N5-7F3A-29C1-K8QZ-M4TD");`), "the certificate shows the name and its ID");
  check(await js(`return !/135|90|45/.test([...document.querySelectorAll(".certification-certificate text")].map((n) => n.textContent).join(" "));`), "the certificate shows no score");
  check(await js(`return document.querySelector(".certification-certificate").classList.contains("certificate-print");`), "only the certificate prints");
  check(await js(`return loadJson(CERTIFICATES_KEY, null).certificates.length === 1;`), "the certificate is saved on this computer");
  check(await js(`
    const url = new URL(document.querySelector("#certificationLinkedIn").dataset.url);
    return url.origin === "https://www.linkedin.com" && url.pathname === "/profile/add" && url.searchParams.get("certId") === "SK-N5-7F3A-29C1-K8QZ-M4TD"
      && url.searchParams.get("organizationName") === "Skoura" && url.searchParams.get("certUrl").endsWith("/verify/SK-N5-7F3A-29C1-K8QZ-M4TD") && !url.href.includes("Aiko");`), "Add to LinkedIn fills in LinkedIn's form, without the name");

  // The Score Report that goes with it, then back.
  await js(`document.querySelector("#certificationReport").click(); return waitFor(() => document.querySelector("#certificationBackToCertificate"));`);
  check(await js(`return [...document.querySelectorAll(".n5-exam-score-value strong")].map((n) => n.textContent).join("|") === "90|45|135";`), "the Score Report shows the scores");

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

  // Profile shows it too.
  await js(`document.querySelector("#profileNav").click(); return waitFor(() => document.querySelector("#profileCertificateTitle"));`);
  check(await js(`return document.querySelector(".profile-certificate").textContent.includes("SK-N5-7F3A-29C1-K8QZ-M4TD");`), "Profile shows the certificate");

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
    document.querySelector("#profileNav").click(); await tick(); await tick();
    const profileHides = !document.querySelector("#profileCertificateTitle") && !document.body.textContent.includes("Someone Else");
    document.querySelector("#examNav").click(); await tick(); await tick();
    const cardHides = document.querySelector(".exam-certification-cta")?.textContent !== "View certificate";
    controller.showCertificate(); await tick(); await tick();
    const neverDrawn = !document.querySelector(".certificate-print") && !document.querySelector("#certificationPdf") && !document.querySelector("#certificationPrint");
    localStorage.setItem(CERTIFICATES_KEY, original);
    return noneTrusted && profileHides && cardHides && neverDrawn;
  `), "a changed certificate is never shown, saved as a PDF or printed");

  assert.deepEqual(errors.filter((message) => !/favicon|Autofill/.test(message)), [], "no console errors");
  console.log(`Certification e2e passed (${checks} checks).`);
  app.exit(0);
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
