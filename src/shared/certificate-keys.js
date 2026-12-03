(function exposeCertificateKeys(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CertificateKeys = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCertificateKeys() {
  "use strict";

  // The public keys that sign Skoura certificates (Ed25519, the "x" of each
  // key's JWK). Public by design: anyone may check a certificate with them,
  // and the app checks saved certificates offline. The private key is never
  // in the app. When the key changes, the new one is added here and the old
  // one kept, so older certificates still check.
  const KEYS = Object.freeze([
    Object.freeze({ kid: "k20261201", x: "olZL0MebqqvkZsZ191oRCzdXuw8JLzld652nVlmzf4w" })
  ]);

  // Where a published certificate is checked: printed on it and in its QR
  // code. Not part of the signed record. Certificates printed before 0.2.2
  // point at https://skoura-certify.skoura-certify.workers.dev/verify/, which
  // keeps working and shows the same certificate.
  const VERIFY_BASE = "https://skoura.app/verify/";

  return Object.freeze({ KEYS, VERIFY_BASE });
});
