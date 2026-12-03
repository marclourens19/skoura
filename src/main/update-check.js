"use strict";

// Check for updates (Settings > Help & about).
//
// The main process asks GitHub's public API for Skoura's newest release and
// compares its tag with this version. The request carries no cookies, no
// study data and not even this version: only GitHub's address is contacted,
// and only when the learner presses Check for updates, or once a week if they
// switch Check once a week on (off by default). The page never makes the
// request itself, so its Content Security Policy stays closed.
//
// The weekly switch and the last check's time live in update-check.json in
// the data folder. Nothing is downloaded or installed: a newer version is
// only reported, with a link to its release page.
const fs = require("fs");
const path = require("path");

const RELEASES_URL = "https://api.github.com/repos/marclourens19/skoura/releases/latest";
const RELEASE_PAGE = "https://github.com/marclourens19/skoura/releases/tag/";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 15000;
// GitHub's reply for one release is a few kilobytes; anything far larger
// isn't the reply this expects.
const MAX_REPLY_BYTES = 512 * 1024;
const COULD_NOT_CHECK = "Couldn't check. Try again later.";
const VERSION = /^v?(\d{1,9})\.(\d{1,9})\.(\d{1,9})(?:-([0-9A-Za-z.-]{1,64}))?(?:\+[0-9A-Za-z.-]{1,64})?$/;

// "0.2.1", "v0.2.1", "0.1.0-alpha.2" → their parts, or null.
function parseVersion(text) {
  const match = typeof text === "string" ? VERSION.exec(text.trim()) : null;
  if (!match) return null;
  const pre = match[4] ? match[4].split(".") : [];
  if (pre.some((part) => part === "" || (/^\d+$/.test(part) && part.length > 1 && part.startsWith("0")))) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), pre };
}

// Semantic version order: a pre-release (0.3.0-alpha.1) comes before its
// release (0.3.0); numeric parts compare as numbers and come before words.
// Returns -1, 0 or 1, or null if either isn't a version.
function compareVersions(a, b) {
  const left = parseVersion(a);
  const right = parseVersion(b);
  if (!left || !right) return null;
  for (const key of ["major", "minor", "patch"]) {
    if (left[key] !== right[key]) return left[key] < right[key] ? -1 : 1;
  }
  if (!left.pre.length || !right.pre.length) {
    if (left.pre.length === right.pre.length) return 0;
    return left.pre.length ? -1 : 1;
  }
  for (let index = 0; index < Math.max(left.pre.length, right.pre.length); index += 1) {
    const x = left.pre[index];
    const y = right.pre[index];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    const xNumber = /^\d+$/.test(x);
    const yNumber = /^\d+$/.test(y);
    if (xNumber && yNumber) return Number(x) < Number(y) ? -1 : 1;
    if (xNumber !== yNumber) return xNumber ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return 0;
}

function plainVersion(text) {
  return text.trim().replace(/^v/, "");
}

async function readCapped(response, maxBytes) {
  const declared = Number(response.headers?.get?.("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  const reader = response.body?.getReader?.();
  if (!reader) {
    const text = await response.text();
    return Buffer.byteLength(text) > maxBytes ? null : text;
  }
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks).toString("utf8");
}

// One request to GitHub. Never throws: every failure is "Couldn't check".
function createUpdateCheck({ fetch, currentVersion, url = RELEASES_URL, timeoutMs = TIMEOUT_MS, maxBytes = MAX_REPLY_BYTES }) {
  return async function check() {
    const current = parseVersion(currentVersion) ? plainVersion(currentVersion) : null;
    if (!current) return { ok: false, error: COULD_NOT_CHECK };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/vnd.github+json",
          // Fixed, so the request doesn't carry this PC's language either.
          "Accept-Language": "en",
          "User-Agent": "Skoura-update-check",
          "X-GitHub-Api-Version": "2022-11-28"
        },
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal
      });
      if (!response?.ok) return { ok: false, error: COULD_NOT_CHECK };
      const text = await readCapped(response, maxBytes);
      if (text === null) return { ok: false, error: COULD_NOT_CHECK };
      let release;
      try {
        release = JSON.parse(text);
      } catch {
        return { ok: false, error: COULD_NOT_CHECK };
      }
      if (!release || typeof release !== "object" || release.draft === true || release.prerelease === true) {
        return { ok: false, error: COULD_NOT_CHECK };
      }
      if (!parseVersion(release.tag_name)) return { ok: false, error: COULD_NOT_CHECK };
      const latest = plainVersion(release.tag_name);
      return {
        ok: true,
        current,
        latest,
        newer: compareVersions(latest, current) > 0,
        // Made here from the checked tag, never taken from the reply.
        url: RELEASE_PAGE + encodeURIComponent(release.tag_name.trim())
      };
    } catch {
      return { ok: false, error: COULD_NOT_CHECK };
    } finally {
      clearTimeout(timer);
    }
  };
}

function readSettings(file, io = fs) {
  try {
    const value = JSON.parse(io.readFileSync(file, "utf8"));
    return {
      weekly: value?.weekly === true,
      lastCheck: Number.isFinite(value?.lastCheck) && value.lastCheck > 0 ? value.lastCheck : null,
      notified: parseVersion(value?.notified) ? value.notified : null
    };
  } catch {
    return { weekly: false, lastCheck: null, notified: null };
  }
}

function writeSettings(file, value, io = fs) {
  const settings = {
    weekly: value?.weekly === true,
    lastCheck: Number.isFinite(value?.lastCheck) && value.lastCheck > 0 ? value.lastCheck : null,
    notified: parseVersion(value?.notified) ? value.notified : null
  };
  const temporary = `${file}.tmp`;
  io.mkdirSync(path.dirname(file), { recursive: true });
  io.writeFileSync(temporary, JSON.stringify(settings, null, 2), "utf8");
  io.renameSync(temporary, file);
  return settings;
}

// The button, the switch and the weekly check together. notify(result) is
// called once per new version the weekly check finds.
function createUpdateChecker({ check, file, notify = () => {}, now = () => Date.now(), io = fs }) {
  let running = null;
  let lastResult = null;

  const settings = () => readSettings(file, io);
  const save = (changes) => {
    try {
      return writeSettings(file, { ...settings(), ...changes }, io);
    } catch {
      return null;
    }
  };

  // Two presses at once share one request.
  function checkNow() {
    if (!running) {
      running = check().then((result) => {
        lastResult = result;
        if (result.ok) save({ lastCheck: now() });
        return result;
      }).finally(() => { running = null; });
    }
    return running;
  }

  // Runs on a timer. With the switch off it does nothing at all. A check that
  // fails is tried again on the next tick rather than a week later, and a
  // last check dated in the future (the clock was set back) counts as due.
  async function weeklyTick() {
    const current = settings();
    if (!current.weekly) return { skipped: "off" };
    const time = now();
    if (current.lastCheck !== null && current.lastCheck <= time && time - current.lastCheck < WEEK_MS) {
      return { skipped: "not due" };
    }
    const result = await checkNow();
    if (result.ok && result.newer && current.notified !== result.latest) {
      save({ notified: result.latest });
      try { notify(result); } catch {}
    }
    return result;
  }

  function setWeekly(enabled) {
    const saved = save({ weekly: Boolean(enabled) });
    return saved ? { ok: true, weekly: saved.weekly } : { ok: false, weekly: settings().weekly, error: "That setting couldn't be saved." };
  }

  return {
    check: checkNow,
    weeklyTick,
    setWeekly,
    state: () => ({ ok: true, weekly: settings().weekly, last: lastResult })
  };
}

module.exports = {
  RELEASES_URL,
  RELEASE_PAGE,
  WEEK_MS,
  COULD_NOT_CHECK,
  parseVersion,
  compareVersions,
  createUpdateCheck,
  createUpdateChecker,
  readSettings
};
