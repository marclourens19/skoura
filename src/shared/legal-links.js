(function exposeLegalLinks(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LegalLinks = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const httpsPattern = /https:\/\/[^\s<>()\[\]`"']+/u;
  const withoutPunctuation = (text) => text.replace(/[.,;:!?]+$/, "");

  function hrefFor(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
    } catch {
      return "";
    }
  }

  function referencedUrls(source) {
    const pattern = new RegExp(httpsPattern.source, "gu");
    return new Set([...source.matchAll(pattern)].map(([url]) => hrefFor(withoutPunctuation(url))).filter(Boolean));
  }

  return Object.freeze({ httpsPattern, withoutPunctuation, hrefFor, referencedUrls });
});
