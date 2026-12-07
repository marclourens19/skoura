"use strict";

// Test-only session preload (support/electron-profile.js): records the terms
// of use as agreed before Skoura's own scripts read them, so a test page is
// not held behind the Welcome terms step. Keep the version in step with
// TERMS_VERSION in src/renderer/routine-controller.js.
try {
  if (window.localStorage.getItem("skoura-terms-v1") === null) {
    window.localStorage.setItem("skoura-terms-v1", JSON.stringify({ version: "alpha-0.4", acceptedAt: "2026-11-27T00:00:00.000Z" }));
  }
} catch {
  // A page without storage has nothing to unlock.
}
