"use strict";

// Printing a certificate (src/main/certificate-print.js): Print makes the
// A4 landscape PDF and opens it in the PDF app, never the plain Windows
// print dialog (no preview, and it showed Portrait).

const assert = require("node:assert/strict");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { PDF_OPTIONS, certificateFileId, createCertificatePrinter } = require("../src/main/certificate-print.js");

const ID = "SJP5-ABCD-EFGH-JKMN-PQRS";

async function main() {
  // File names: a certificate ID, or "certificate" for anything else.
  assert.equal(certificateFileId(ID), ID);
  assert.equal(certificateFileId("SK-N5-ABCD-EFGH-JKMN-PQRS"), "SK-N5-ABCD-EFGH-JKMN-PQRS");
  for (const bad of ["..\\..\\x", "../x", "SJP5-ABCD-EFGH-JKMN-PQRS\\..\\x", "C:\\Windows\\x", "", null, undefined, {}, "sjp5-abcd-efgh-jkmn-pqrs"]) {
    assert.equal(certificateFileId(bad), "certificate", `odd ID ${String(bad)}`);
  }
  // The same page as Save as PDF: A4, landscape, no margins.
  assert.deepEqual({ ...PDF_OPTIONS, margins: { ...PDF_OPTIONS.margins } }, { landscape: true, pageSize: "A4", printBackground: true, margins: { marginType: "none" }, preferCSSPageSize: true });

  const root = fs.mkdtempSync(path.join(os.tmpdir(), "skoura-certificate-print-"));
  const folder = path.join(root, "certificate-print");
  try {
    const opened = [];
    let openReply = "";
    const printer = createCertificatePrinter({ folder: () => folder, fs: fsp, openPath: async (file) => { opened.push(file); return openReply; } });
    let asked = null;
    const contents = { printToPDF: async (options) => { asked = options; return Buffer.from("%PDF-1.4 test"); } };

    assert.deepEqual(await printer.print(contents, ID), { ok: true }, "printing opens the PDF");
    assert.equal(asked, PDF_OPTIONS, "made with the certificate's PDF options");
    assert.deepEqual(opened, [path.join(folder, `Skoura certificate ${ID}.pdf`)], "the PDF app opens the certificate's file");
    assert.equal(fs.readFileSync(opened[0], "utf8"), "%PDF-1.4 test");

    // A hostile ID can't steer the file anywhere else.
    await printer.print(contents, "..\\..\\escape");
    assert.equal(opened.at(-1), path.join(folder, "Skoura certificate certificate.pdf"));
    assert.ok(!fs.existsSync(path.join(root, "escape.pdf")) && !fs.existsSync(path.join(os.tmpdir(), "escape.pdf")));
    // Only the latest one is kept.
    assert.deepEqual(fs.readdirSync(folder), ["Skoura certificate certificate.pdf"], "older PDFs are cleared");

    // A file a PDF app still holds: the next one gets another name.
    const writes = [];
    const lockedFs = {
      ...fsp,
      rm: async () => { throw Object.assign(new Error("busy"), { code: "EBUSY" }); },
      writeFile: async (file, data) => { writes.push(path.basename(file)); if (writes.length === 1) throw Object.assign(new Error("busy"), { code: "EBUSY" }); return fsp.writeFile(file, data); }
    };
    const locked = createCertificatePrinter({ folder: () => folder, fs: lockedFs, openPath: async (file) => { opened.push(file); return ""; } });
    assert.deepEqual(await locked.print(contents, ID), { ok: true });
    assert.deepEqual(writes, [`Skoura certificate ${ID}.pdf`, `Skoura certificate ${ID} (2).pdf`]);
    assert.equal(opened.at(-1), path.join(folder, `Skoura certificate ${ID} (2).pdf`));

    // No PDF app, a page that can't be made, a folder that can't be written.
    openReply = "No application is associated with the specified file";
    assert.deepEqual(await printer.print(contents, ID), { ok: false, error: "no-pdf-app" });
    openReply = "";
    const before = opened.length;
    assert.deepEqual(await printer.print({ printToPDF: async () => { throw new Error("gone"); } }, ID), { ok: false, error: "failed" });
    const fullFs = { ...fsp, writeFile: async () => { throw Object.assign(new Error("full"), { code: "ENOSPC" }); } };
    const full = createCertificatePrinter({ folder: () => folder, fs: fullFs, openPath: async (file) => { opened.push(file); return ""; } });
    assert.deepEqual(await full.print(contents, ID), { ok: false, error: "failed" });
    assert.equal(opened.length, before, "nothing is opened when printing fails");

    // Delete all local data removes the folder.
    await printer.removeAll();
    assert.ok(!fs.existsSync(folder), "removeAll removes the folder");
    await printer.removeAll();
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }

  // main.js: Print goes through this, never the print dialog; Delete all
  // local data removes the folder; the preload passes the certificate ID.
  const mainSource = fs.readFileSync(path.join(__dirname, "../src/main/main.js"), "utf8");
  assert.match(mainSource, /handleTrusted\("certificate-print", \(event, id\) => certificatePrinter\.print\(event\.sender, id\)\);/);
  assert.doesNotMatch(mainSource, /\.print\(\{/, "no webContents.print (the Windows print dialog) anywhere");
  const clearing = mainSource.slice(mainSource.indexOf("async function clearAllLocalData"), mainSource.indexOf("createTray();\n  return { ok: true };"));
  assert.match(clearing, /certificatePrinter\.removeAll\(\)/, "Delete all local data removes the printed PDF");
  assert.match(mainSource, /folder: \(\) => path\.join\(app\.getPath\("userData"\), "certificate-print"\)/, "inside Skoura's own data folder");
  const preload = fs.readFileSync(path.join(__dirname, "../src/main/preload.js"), "utf8");
  assert.match(preload, /print: \(id\) => ipcRenderer\.invoke\("certificate-print", String\(id\)\)/);

  console.log("Certificate print tests passed (PDF opened in the PDF app, safe names, latest only, cleared with local data).");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
