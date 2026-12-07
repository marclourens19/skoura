// Printing a certificate.
//
// Electron can only print through the plain Windows print dialog, which has
// no preview ("This app doesn't support print preview") and shows Portrait
// whatever the page asks for. So Print makes the same A4 landscape PDF as
// Save as PDF, puts it in Skoura's own data folder and opens it in the PDF
// app, which has a real preview and prints the page the right way round.
// The folder only ever holds the latest one, and Delete all local data
// removes it.
"use strict";

const path = require("path");

const CERTIFICATE_ID = /^(?:SK-N5|SJP5)-[0-9A-Z]{4}(?:-[0-9A-Z]{4}){3}$/;
const PDF_OPTIONS = Object.freeze({ landscape: true, pageSize: "A4", printBackground: true, margins: { marginType: "none" }, preferCSSPageSize: true });

// A certificate ID, or "certificate" for anything else: it becomes part of a
// file name.
function certificateFileId(id) {
  return CERTIFICATE_ID.test(String(id)) ? String(id) : "certificate";
}

function createCertificatePrinter({ folder, fs, openPath }) {
  async function clearOld() {
    let names = [];
    try { names = await fs.readdir(folder()); } catch { return; }
    // A PDF app may still have an older one open; it is left until next time.
    await Promise.all(names.map((name) => fs.rm(path.join(folder(), name), { force: true }).catch(() => {})));
  }

  return {
    async print(contents, id) {
      const name = `Skoura certificate ${certificateFileId(id)}`;
      try {
        const pdf = await contents.printToPDF(PDF_OPTIONS);
        await clearOld();
        await fs.mkdir(folder(), { recursive: true });
        let file = null;
        for (const candidate of [`${name}.pdf`, `${name} (2).pdf`, `${name} (3).pdf`]) {
          try {
            await fs.writeFile(path.join(folder(), candidate), pdf);
            file = path.join(folder(), candidate);
            break;
          } catch {}
        }
        if (!file) return { ok: false, error: "failed" };
        const failure = await openPath(file);
        return failure ? { ok: false, error: "no-pdf-app" } : { ok: true };
      } catch {
        return { ok: false, error: "failed" };
      }
    },
    async removeAll() {
      await fs.rm(folder(), { recursive: true, force: true });
    }
  };
}

module.exports = { PDF_OPTIONS, certificateFileId, createCertificatePrinter };
