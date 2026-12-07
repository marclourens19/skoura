(function exposeCertificate(root, factory) {
  const qr = typeof module === "object" && module.exports ? require("./qr-code.js") : root.SkouraQrCode;
  const api = factory(qr);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SkouraCertificate = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCertificate(qr) {
  "use strict";

  // A Skoura certificate in the app: the name rule (the same as the
  // server's), the signed record and its offline check, and the certificate
  // itself drawn as SVG.

  // The certificate terms and privacy text this version of Skoura shows
  // (docs/CERTIFICATE-TERMS.md, docs/CERTIFICATE-PRIVACY.md), and the
  // certificate format it asks Skoura's server for.
  const TERMS_VERSION = "certificate-2";
  const FORMAT = 2;

  // Letters in any language, spaces, hyphens, apostrophes, full stops and
  // the katakana middle dot; 2 to 80 characters (skoura-certify's rule).
  // Never letters that draw nothing (the Hangul fillers), joiners or
  // variation selectors; a mark only on a letter; at most four marks on one.
  const NAME = /^[\p{L}\p{M}](?:[\p{L}\p{M} '’.\-・]*[\p{L}\p{M}.])?$/u;
  const INVISIBLE = /\p{Default_Ignorable_Code_Point}/u;
  const LOOSE_MARK = /(?:^|[^\p{L}\p{M}])\p{M}/u;
  const MARK_PILE = /\p{M}{5}/u;
  function cleanName(text) {
    if (typeof text !== "string" || text.length > 400) return null;
    const name = text.normalize("NFC").replace(/\s+/gu, " ").trim();
    const length = [...name].length;
    if (length < 2 || length > 80 || !NAME.test(name)) return null;
    if (INVISIBLE.test(name) || LOOSE_MARK.test(name) || MARK_PILE.test(name)) return null;
    if (/[ '’.\-・]{2}/u.test(name.replace(/\. /gu, "."))) return null;
    return name;
  }

  function canonicalJson(value) {
    if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
    if (value && typeof value === "object") {
      return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
    }
    return JSON.stringify(value);
  }

  // Two certificate formats, each with
  // its own ID, level and title; skoura-certify's credential.js is the same.
  //   1: "Certificate in Japanese", SK-N5- IDs, issued until Skoura 0.2.3
  //   2: Skoura Japanese Proficiency, SJP-5, SJP5- IDs
  const GROUPS = "[0-9A-HJKMNP-TV-Z]{4}(?:-[0-9A-HJKMNP-TV-Z]{4}){3}";
  const FORMATS = Object.freeze({
    1: Object.freeze({ id: new RegExp(`^SK-N5-${GROUPS}$`), level: "N5", title: "Certificate in Japanese · Beginner · CEFR A1 · JLPT N5 content" }),
    2: Object.freeze({ id: new RegExp(`^SJP5-${GROUPS}$`), level: "SJP-5", title: "Skoura Japanese Proficiency · SJP-5 · Beginner" })
  });
  const ID = new RegExp(`^(?:SK-N5|SJP5)-${GROUPS}$`);

  // A signed record's format (1 or 2) when its version, ID, level and title
  // all agree; otherwise 0, and it is never shown.
  function recordFormat(credential) {
    const version = credential && typeof credential === "object" ? credential.v : 0;
    const kind = (version === 1 || version === 2) ? FORMATS[version] : null;
    if (!kind || credential.type !== "skoura-certificate") return 0;
    return kind.id.test(String(credential.id)) && credential.level === kind.level && credential.title === kind.title ? version : 0;
  }

  // A saved certificate: { credential, signed, signature, kid, savedAt }.
  // Returns the record, tidied, or null if it isn't one.
  function normaliseRecord(value) {
    if (!value || typeof value !== "object") return null;
    const { credential, signed, signature, kid } = value;
    if (typeof signed !== "string" || typeof signature !== "string" || typeof kid !== "string") return null;
    let parsed;
    try {
      parsed = JSON.parse(signed);
    } catch {
      return null;
    }
    if (!recordFormat(parsed)) return null;
    // What is shown is always what was signed.
    if (credential && canonicalJson(credential) !== signed) return null;
    return { credential: parsed, signed, signature, kid, savedAt: Number(value.savedAt) || 0 };
  }

  const fromBase64url = (text) => {
    const padded = String(text).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(text).length + 3) % 4);
    const raw = atob(padded);
    return Uint8Array.from(raw, (char) => char.charCodeAt(0));
  };

  // Checks the signature with the app's public keys, offline.
  async function verify(record, keys, subtle = globalThis.crypto?.subtle) {
    const saved = normaliseRecord(record);
    if (!saved || !subtle) return false;
    const key = keys.find((candidate) => candidate.kid === saved.kid);
    if (!key || saved.credential.kid !== saved.kid) return false;
    try {
      const publicKey = await subtle.importKey("jwk", { kty: "OKP", crv: "Ed25519", x: key.x }, { name: "Ed25519" }, false, ["verify"]);
      return await subtle.verify({ name: "Ed25519" }, publicKey, fromBase64url(saved.signature), new TextEncoder().encode(saved.signed));
    } catch {
      return false;
    }
  }

  // ---- The certificate as SVG ----------------------------------------------------

  const escape = (text) => String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function longDate(iso) {
    const [year, month, day] = String(iso).split("-").map(Number);
    return MONTHS[month - 1] ? `${day} ${MONTHS[month - 1]} ${year}` : "";
  }

  // The guilloché border: seven interwoven waves along each edge, and a
  // rosette in each corner.
  function guilloche() {
    const paths = [];
    const add = (d, stroke, width) => paths.push(`<path d="${d}" stroke="${stroke}" stroke-width="${width}"/>`);
    const W = 1123;
    const H = 794;
    const c = 46;
    const gap = 44;
    const edges = [
      { x0: c + gap, y0: c, x1: W - c - gap, y1: c },
      { x0: c + gap, y0: H - c, x1: W - c - gap, y1: H - c },
      { x0: c, y0: c + gap, x1: c, y1: H - c - gap },
      { x0: W - c, y0: c + gap, x1: W - c, y1: H - c - gap }
    ];
    const strands = 7;
    const amp = 11;
    const wave = 30;
    edges.forEach((edge) => {
      const length = Math.hypot(edge.x1 - edge.x0, edge.y1 - edge.y0);
      const ux = (edge.x1 - edge.x0) / length;
      const uy = (edge.y1 - edge.y0) / length;
      const nx = -uy;
      const ny = ux;
      for (let strand = 0; strand < strands; strand += 1) {
        const phase = (strand * 2 * Math.PI) / strands;
        let d = "";
        for (let s = 0; s <= length; s += 2) {
          const taper = Math.min(1, s / 18, (length - s) / 18);
          const offset = amp * taper * Math.sin((2 * Math.PI * s) / wave + phase) + 2.5 * Math.sin((2 * Math.PI * s) / (wave * 3.7) + phase * 2);
          d += `${s ? "L" : "M"}${(edge.x0 + ux * s + nx * offset).toFixed(1)} ${(edge.y0 + uy * s + ny * offset).toFixed(1)}`;
        }
        add(d, strand % 2 ? "#7fb3e6" : "#1d4f86", 0.7);
      }
      const off = amp + 6;
      [off, -off].forEach((k) => add(`M${(edge.x0 + nx * k).toFixed(1)} ${(edge.y0 + ny * k).toFixed(1)}L${(edge.x1 + nx * k).toFixed(1)} ${(edge.y1 + ny * k).toFixed(1)}`, "#1b3b66", 1));
    });
    const rosette = (cx, cy) => {
      const R = 24;
      const r = 9;
      const dd = 15;
      let d = "";
      for (let t = 0; t <= 6 * Math.PI + 0.01; t += 0.03) {
        d += `${t ? "L" : "M"}${(cx + (R - r) * Math.cos(t) + dd * Math.cos(((R - r) / r) * t)).toFixed(1)} ${(cy + (R - r) * Math.sin(t) - dd * Math.sin(((R - r) / r) * t)).toFixed(1)}`;
      }
      add(d, "#1d4f86", 0.8);
      let ring = "";
      for (let t = 0; t <= 2 * Math.PI + 0.01; t += 0.02) {
        const rr = 30 + 2.2 * Math.sin(12 * t);
        ring += `${t ? "L" : "M"}${(cx + rr * Math.cos(t)).toFixed(1)} ${(cy + rr * Math.sin(t)).toFixed(1)}`;
      }
      add(ring, "#7fb3e6", 0.8);
      add(`M${cx + 35} ${cy}A35 35 0 1 1 ${cx - 35} ${cy}A35 35 0 1 1 ${cx + 35} ${cy}`, "#1b3b66", 1);
    };
    rosette(c, c);
    rosette(W - c, c);
    rosette(c, H - c);
    rosette(W - c, H - c);
    return paths.join("");
  }

  // The name's size: long names get smaller so they always fit the line.
  function nameSize(name) {
    const length = [...name].length;
    const wide = /[　-鿿가-힯]/u.test(name);
    const width = length * (wide ? 1 : 0.52);
    return Math.max(24, Math.min(54, Math.floor(760 / Math.max(width, 1))));
  }

  // nameSize() guesses from the number of letters, and a guess can be far
  // too big: very wide letters (80 W's), or a script it doesn't know (80
  // kana ran 400 units off both sides). Once the certificate is on the page,
  // with its real fonts, fitName() measures the name and makes it smaller
  // until it fits its 860 units (down to 14), then squeezes it in if it still
  // doesn't. The drawing itself is unchanged, so certificates look exactly
  // as before wherever the guess was right. A certificate that isn't laid
  // out yet measures 0 and is left as it is.
  const NAME_ROOM = 860;
  function fitName(drawing) {
    const text = drawing?.querySelector?.('text[y="414"]');
    if (!text || typeof text.getComputedTextLength !== "function") return false;
    const width = text.getComputedTextLength();
    if (!(width > NAME_ROOM)) return false;
    const size = Number(text.getAttribute("font-size")) || 24;
    text.setAttribute("font-size", String(Math.max(14, Math.floor((size * NAME_ROOM) / width))));
    if (text.getComputedTextLength() > NAME_ROOM) {
      text.setAttribute("textLength", String(NAME_ROOM));
      text.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
    return true;
  }

  // A published certificate's QR code, top left inside the border: its
  // verify address, on white with the standard quiet zone.
  function qrCode(url) {
    if (!qr) return "";
    const matrix = qr.encode(url);
    const units = matrix.length + 8;
    const size = 104;
    return `<g transform="translate(112 112)"><rect width="${size}" height="${size}" fill="#ffffff"/><g transform="scale(${(size / units).toFixed(4)})"><path d="${qr.pathData(matrix)}" fill="#1f2433"/></g></g>
<text x="${112 + size / 2}" y="${112 + size + 18}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="12" fill="#5F5E5A">Scan to check</text>`;
  }

  // What each format's certificate says. Format 1 is drawn exactly as Skoura
  // 0.2.2 drew it (tests/fixtures/certificate-v1-*.svg); format 2 is the
  // approved SJP-5 design.
  const WORDING = Object.freeze({
    1: Object.freeze({
      label: "Skoura certificate for",
      title: `font-size="54" fill="#1f2433">Certificate in Japanese</text>`,
      rules: ["318", "368", "754", "804"],
      level: "Beginner · CEFR A1 · JLPT N5 content",
      japanese: "日本語修了証書",
      body: "has successfully completed the Skoura Japanese Course and passed its final examination,",
      seal: ["修", "了"],
      footer: "Course content follows the JLPT N5 syllabus; the CEFR level is approximate. Independent of, and not a substitute for, the JLPT."
    }),
    2: Object.freeze({
      label: "Skoura Japanese Proficiency certificate, SJP-5, for",
      title: `font-size="46" fill="#1f2433">Skoura Japanese Proficiency</text>`,
      rules: ["398", "448", "674", "724"],
      level: "SJP-5 · Beginner",
      japanese: "日本語 合格証書",
      body: "has passed the SJP-5 examination of Skoura Japanese Proficiency,",
      seal: ["合", "格"],
      footer: "SJP-5 covers material typically studied for the JLPT N5. Independent of, and not a substitute for, the JLPT."
    })
  });

  // credential: the signed record (or, for the claim preview, the fields to
  // show; without a version it is drawn as the format this app claims).
  // iconUrl: Skoura's mark. verifyBase: where a published certificate is
  // checked.
  function svg(credential, { iconUrl = "", verifyBase = "" } = {}) {
    const words = WORDING[credential.v === 1 ? 1 : FORMAT];
    const name = escape(credential.name);
    const serif = "Georgia, 'Times New Roman', serif";
    const mincho = "'Yu Mincho', 'Hiragino Mincho ProN', 'Noto Serif JP', serif";
    const where = credential.published && verifyBase
      ? `Name as given by the learner; identity not verified. Check this certificate at ${escape(verifyBase.replace(/^https:\/\//, ""))}${escape(credential.id)}`
      : "Name as given by the learner; identity not verified. This certificate is kept in the Skoura app and has no public page.";
    return `<svg class="skoura-certificate" viewBox="0 0 1123 794" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${words.label} ${name}">
<defs><filter id="certificateInk" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="1" seed="3" result="n2"/><feColorMatrix in="n2" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.75" result="speck"/><feComposite in="d" in2="speck" operator="in"/></filter></defs>
<rect width="1123" height="794" fill="#fdfbf6"/>
<g fill="none">${guilloche()}</g>
<rect x="78" y="78" width="967" height="638" fill="none" stroke="#1b3b66" stroke-width="1.4"/>
<rect x="84" y="84" width="955" height="626" fill="none" stroke="#9cc3ea" stroke-width="0.7"/>
${credential.published && verifyBase ? qrCode(`${verifyBase}${credential.id}`) : ""}
${iconUrl ? `<image href="${escape(iconUrl)}" x="482" y="98" width="38" height="38"/>` : ""}
<text x="526" y="128" font-family="'DM Sans', 'Segoe UI', sans-serif" font-size="31" font-weight="700" fill="#1f2433">Skoura</text>
<text x="561" y="224" text-anchor="middle" font-family="${serif}" ${words.title}
<line x1="${words.rules[0]}" y1="257" x2="${words.rules[1]}" y2="257" stroke="#2f6fb0" stroke-width="1"/>
<line x1="${words.rules[2]}" y1="257" x2="${words.rules[3]}" y2="257" stroke="#2f6fb0" stroke-width="1"/>
<text x="561" y="263" text-anchor="middle" font-family="${serif}" font-size="18" letter-spacing="2" fill="#2f6fb0">${words.level}</text>
<text x="561" y="294" text-anchor="middle" font-family="${mincho}" font-size="16" letter-spacing="9" fill="#5F5E5A">${words.japanese}</text>
<text x="561" y="348" text-anchor="middle" font-family="${serif}" font-style="italic" font-size="19" fill="#444441">This is to certify that</text>
<text x="561" y="414" text-anchor="middle" font-family="${serif}" font-size="${nameSize(credential.name)}" fill="#1f2433">${name}</text>
<line x1="336" y1="436" x2="786" y2="436" stroke="#9cc3ea" stroke-width="1"/>
<text x="561" y="474" text-anchor="middle" font-family="${serif}" font-size="17.5" fill="#2C2C2A">${words.body}</text>
<text x="561" y="500" text-anchor="middle" font-family="${serif}" font-size="17.5" fill="#2C2C2A">demonstrating beginner-level knowledge of kana, grammar, vocabulary, kanji, reading and listening.</text>
${credential.distinction ? `<text x="561" y="542" text-anchor="middle" font-family="${serif}" font-style="italic" font-size="20" fill="#2f6fb0">Awarded with distinction</text>` : ""}
<text x="290" y="630" text-anchor="middle" font-family="${serif}" font-size="21" fill="#1f2433">${escape(longDate(credential.issued))}</text>
<line x1="190" y1="646" x2="390" y2="646" stroke="#1f2433" stroke-width="1"/>
<text x="290" y="669" text-anchor="middle" font-family="${serif}" font-size="14.5" fill="#5F5E5A">Date of issue</text>
<text x="561" y="620" text-anchor="middle" font-family="${serif}" font-size="12.5" letter-spacing="1.5" fill="#5F5E5A">CERTIFICATE ID</text>
<text x="561" y="642" text-anchor="middle" font-family="'Consolas', 'Courier New', monospace" font-size="16" fill="#1f2433">${escape(credential.id)}</text>
<text x="812" y="630" text-anchor="middle" font-family="${serif}" font-style="italic" font-size="20" fill="#173e6b">Skoura Development Team</text>
<line x1="702" y1="646" x2="922" y2="646" stroke="#1f2433" stroke-width="1"/>
<text x="812" y="669" text-anchor="middle" font-family="${serif}" font-size="14.5" fill="#5F5E5A">Course creator · Issued by Skoura</text>
<g transform="translate(978 628) rotate(-3)" filter="url(#certificateInk)" opacity="0.9"><rect x="-36" y="-36" width="72" height="72" rx="3" fill="none" stroke="#c0281e" stroke-width="5"/><g font-family="${mincho}" font-size="29" font-weight="700" fill="#c0281e" text-anchor="middle"><text x="14.5" y="-4">${words.seal[0]}</text><text x="14.5" y="26">${words.seal[1]}</text><text x="-14.5" y="-4">之</text><text x="-14.5" y="26">印</text></g></g>
<text x="561" y="690" text-anchor="middle" font-family="${serif}" font-size="11.5" fill="#888780">${words.footer}</text>
<text x="561" y="706" text-anchor="middle" font-family="${serif}" font-size="11" fill="#888780">${where}</text>
</svg>`;
  }

  return Object.freeze({ TERMS_VERSION, FORMAT, FORMATS, recordFormat, cleanName, canonicalJson, normaliseRecord, verify, svg, fitName, longDate });
});
