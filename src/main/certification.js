"use strict";

// Skoura's certification service,
// reached only from the main process. The page never talks to the network
// (its Content Security Policy forbids it), never sees a sitting or claim
// token, and gets back only what it shows: questions without answers,
// deadlines, results and the signed certificate.
//
// No key or secret lives here: every step is guarded by what the service
// checks (Turnstile, the device's limits, the sitting and claim tokens).

const DEFAULT_URL = "https://skoura-certify.skoura-certify.workers.dev";
// The certification exam is switched off in the app until it launches
//: until then the
// app never contacts the service. Launching means setting this to true
// together with the privacy notice and terms that cover it. Tests and
// development turn it on with SKOURA_CERTIFICATION=1.
const LAUNCHED = true;
const enabled = (env = process.env) => LAUNCHED || env.SKOURA_CERTIFICATION === "1";
// The certificate format this version of Skoura understands and asks for:
// 2, Skoura Japanese Proficiency (SJP-5), with the certificate-2 terms. The
// service gives apps that don't say (0.2.2 and older) the old format only.
const CERTIFICATE_FORMAT = require("../shared/certificate.js").FORMAT;
const TIMEOUT_MS = 15000;
const MAX_CLIPS = 400;
const MAX_CLIP_BYTES = 1024 * 1024;
const SECTIONS = Object.freeze(["vocabulary", "grammar-reading", "listening"]);
const CLIP_PATH = /^\/clips\/[A-Za-z0-9_-]{22}\.ogg$/;
const CLIP_KEY = /^[a-z0-9]{1,12}-[0-9a-f]{8}$/;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const SITTING = /^[A-Za-z0-9_-]{22}$/;

// The service's address. A test may point it at a server on this computer
// (SKOURA_CERT_URL=http://127.0.0.1:port); nothing else can change it.
function serviceUrl(value) {
  if (!value) return DEFAULT_URL;
  try {
    const url = new URL(value);
    if (url.protocol === "http:" && url.hostname === "127.0.0.1" && url.pathname === "/" && !url.search && !url.hash) return url.origin;
  } catch {}
  return DEFAULT_URL;
}

const failure = (error, extra = {}) => ({ ok: false, error, ...extra });

// The device ID sent when an exam starts, for the one-sitting-at-a-time and
// 24-hour rules. It comes from Windows' own ID for this computer
// (MachineGuid), scrambled with a Skoura-only key, so it stays the same after
// deleting Skoura's data, reinstalling or using another Windows account, but
// can't be turned back into the Windows ID or matched with any other app's.
// The server scrambles it again before storing it. null if Windows' ID can't
// be read; the client then falls back to a random ID kept on disk.
const DEVICE_KEY = "skoura-certification-device-v1";
const VALID_DEVICE = /^[A-Za-z0-9_-]{16,64}$/;
function machineDeviceId({ platform = process.platform, execFileSync, createHmac } = {}) {
  if (platform !== "win32" || typeof execFileSync !== "function" || typeof createHmac !== "function") return null;
  try {
    const output = String(execFileSync("reg", ["query", "HKLM\\SOFTWARE\\Microsoft\\Cryptography", "/v", "MachineGuid"], {
      encoding: "utf8", windowsHide: true, timeout: 5000
    }));
    const guid = /MachineGuid\s+REG_SZ\s+([0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12})/.exec(output)?.[1];
    if (!guid) return null;
    return createHmac("sha256", DEVICE_KEY).update(guid.toLowerCase()).digest("base64url");
  } catch {
    return null;
  }
}

// store: { read() -> object | null, write(object) }: any sitting or claim in
// progress (and the fallback device ID), kept on disk so a restart can carry on.
// challenge(action, baseUrl) -> Promise<token | null>: the Turnstile window.
// machineId() -> string | null: the computer's device ID (machineDeviceId).
function createCertificationClient({ baseUrl = DEFAULT_URL, fetch, store, challenge, randomId, machineId = () => null, now = () => Date.now() }) {
  let state = store.read() || {};
  const save = () => store.write(state);
  let machine;

  function device() {
    if (machine === undefined) {
      try { machine = machineId(); } catch { machine = null; }
      if (typeof machine !== "string" || !VALID_DEVICE.test(machine)) machine = null;
    }
    if (machine) return machine;
    if (typeof state.device !== "string" || !VALID_DEVICE.test(state.device)) {
      state.device = randomId();
      save();
    }
    return state.device;
  }

  async function call(method, path, { body, token } = {}) {
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    let response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS)
      });
    } catch {
      return failure("offline");
    }
    let data = null;
    try {
      data = await response.json();
    } catch {
      return failure("server-error", { status: response.status });
    }
    if (!data || typeof data !== "object") return failure("server-error", { status: response.status });
    if (!response.ok) {
      return failure(typeof data.error === "string" ? data.error : "server-error", {
        status: response.status,
        retryAfter: Number(data.retryAfter) > 0 ? Number(data.retryAfter) : undefined,
        sitting: data.status ? sittingView(data) : undefined
      });
    }
    return { ok: true, data };
  }

  // What the page may see of a sitting's state.
  function sittingView(data) {
    return {
      status: data.status,
      sectionsDone: data.sectionsDone,
      next: data.next,
      inSection: data.inSection,
      deadline: data.deadline,
      result: data.result,
      serverTime: data.serverTime,
      // Times Skoura was left during a section (the second ends the sitting).
      leaves: Number.isInteger(data.leaves) ? data.leaves : 0,
      // After a fail: seconds until the next sitting may start.
      retryAfter: data.status === "failed" && Number.isFinite(data.retryAt) && Number.isFinite(data.serverTime)
        ? Math.max(0, Math.round((data.retryAt - data.serverTime) / 1000)) : null
    };
  }

  const sitting = () => (state.sitting && SITTING.test(state.sitting.id) && TOKEN.test(state.sitting.token) ? state.sitting : null);
  const clearSitting = () => {
    delete state.sitting;
    save();
  };
  // After a fail, when the next sitting may start (the service waits 24
  // hours). Kept on this computer so the Exam card can say so without asking.
  const rememberNextTry = (at) => {
    if (!Number.isFinite(at) || at <= now()) return;
    state.nextTry = Math.round(at);
    save();
  };
  const nextTry = () => (Number(state.nextTry) > now() ? Number(state.nextTry) : null);
  const nextTryFrom = (data) => {
    if (data?.status === "failed" && Number.isFinite(data.retryAt) && Number.isFinite(data.serverTime)) rememberNextTry(now() + (data.retryAt - data.serverTime));
  };

  // Leaving Skoura during a section (the exam's leave rule): the page says
  // which leave it is (1 warns, 2 ends the sitting). The number is saved on
  // disk before it is sent, so a lost connection, a restart or a crash can't
  // lose it: it is sent again before the section's answers, and before the
  // sitting is picked up again. The server answers a repeat the same and
  // never counts one twice. Leaves are sent in order (a 2 needs the 1 first).
  const RETRY_LEAVE = new Set(["offline", "server-error", "busy", "too-many"]);
  async function sendLeaves() {
    for (;;) {
      const current = sitting();
      if (!current) return failure("no-sitting");
      const owed = Number(current.leaveOwed) || 0;
      const sent = Number(current.leavesSent) || 0;
      if (sent >= owed) return { ok: true, owed: 0, leaves: sent };
      const n = sent + 1;
      const reply = await call("POST", `/v1/sittings/${current.id}/leave`, { token: current.token, body: { leave: n } });
      if (sitting() !== current) return failure("no-sitting");
      if (!reply.ok) {
        if (RETRY_LEAVE.has(reply.error)) return { ...reply, retry: true };
        // Refused for good (between sections, or the sitting is over):
        // nothing more is owed.
        current.leaveOwed = sent;
        if (reply.sitting && reply.sitting.status !== "open") {
          if (Number.isFinite(reply.sitting.retryAfter) && reply.sitting.retryAfter > 0) rememberNextTry(now() + reply.sitting.retryAfter * 1000);
          clearSitting();
        } else save();
        return reply;
      }
      const data = reply.data;
      current.leavesSent = Math.max(n, Number.isInteger(data.leaves) ? data.leaves : n);
      nextTryFrom(data);
      if (data.status !== "open") {
        clearSitting();
        return { ok: true, warning: false, ended: data.ended === true, sitting: sittingView(data) };
      }
      save();
      if (current.leavesSent >= owed) return { ok: true, warning: data.warning === true, ended: false, sitting: sittingView(data) };
    }
  }

  return {
    baseUrl,

    // What the app knows without asking the service: whether a sitting or a
    // claim is waiting on this computer. No network.
    local() {
      return { ok: true, inProgress: Boolean(sitting()), claimWaiting: Boolean(this.claimWaiting()), nextTry: nextTry() };
    },

    async status() {
      const reply = await call("GET", `/v1/status?certificate=${CERTIFICATE_FORMAT}`);
      if (!reply.ok) return reply;
      return { ok: true, open: reply.data.open === true, termsVersion: String(reply.data.termsVersion || ""), inProgress: Boolean(sitting()), claimWaiting: Boolean(this.claimWaiting()) };
    },

    claimWaiting() {
      const claim = state.claim;
      return claim && TOKEN.test(claim.token) && Number(claim.expires) > now() ? { expires: claim.expires } : null;
    },

    async start() {
      if (sitting()) return failure("sitting-open");
      const turnstile = await challenge("start", baseUrl);
      if (!turnstile) return failure("turnstile-cancelled");
      const reply = await call("POST", "/v1/sittings", { body: { level: "N5", device: device(), turnstile, certificate: CERTIFICATE_FORMAT } });
      if (!reply.ok) {
        if (reply.error === "wait-after-fail" && reply.retryAfter) rememberNextTry(now() + reply.retryAfter * 1000);
        return reply;
      }
      delete state.nextTry;
      const { sitting: id, token, sections, startBy, serverTime } = reply.data;
      if (!SITTING.test(id) || !TOKEN.test(token)) return failure("server-error");
      state.sitting = { id, token, startedAt: now() };
      save();
      return { ok: true, sections, startBy, serverTime };
    },

    async state() {
      if (!sitting()) return failure("no-sitting");
      // A leave not yet sent goes first (it may have ended the sitting).
      await sendLeaves();
      const current = sitting();
      if (!current) return failure("no-sitting");
      const reply = await call("GET", `/v1/sittings/${current.id}`, { token: current.token });
      if (!reply.ok) {
        if (reply.error === "no-sitting") clearSitting();
        return reply;
      }
      if (reply.data.status !== "open") clearSitting();
      nextTryFrom(reply.data);
      return { ok: true, sitting: sittingView(reply.data) };
    },

    async startSection(sectionId) {
      const current = sitting();
      if (!current) return failure("no-sitting");
      if (!SECTIONS.includes(sectionId)) return failure("wrong-section");
      const reply = await call("POST", `/v1/sittings/${current.id}/sections/${sectionId}/start`, { token: current.token });
      if (!reply.ok) {
        if (reply.sitting && reply.sitting.status !== "open") clearSitting();
        return reply;
      }
      const { section, mondai, items, seconds, deadline, serverTime, clips } = reply.data;
      return { ok: true, section, mondai, items, seconds, deadline, serverTime, clips: clips && typeof clips === "object" ? clips : {} };
    },

    // The listening clips, fetched from the service's own address only.
    async clips(list) {
      const entries = Object.entries(list && typeof list === "object" ? list : {});
      if (entries.length > MAX_CLIPS) return failure("too-many-clips");
      const audio = {};
      for (const [key, path] of entries) {
        if (!CLIP_KEY.test(key) || typeof path !== "string" || !CLIP_PATH.test(path)) return failure("bad-clip");
        let response;
        try {
          response = await fetch(`${baseUrl}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
        } catch {
          return failure("offline");
        }
        if (!response.ok) return failure("clip-missing");
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (!bytes.length || bytes.length > MAX_CLIP_BYTES || String.fromCharCode(...bytes.slice(0, 4)) !== "OggS") return failure("bad-clip");
        audio[key] = bytes;
      }
      return { ok: true, audio };
    },

    // Leaving Skoura during a section: leave 1 or 2 (see sendLeaves).
    async leave(n) {
      const current = sitting();
      if (!current) return failure("no-sitting");
      if (n !== 1 && n !== 2) return failure("bad-leave");
      if (!(Number(current.leaveOwed) >= n)) {
        current.leaveOwed = n;
        save();
      }
      return sendLeaves();
    },

    async handIn(sectionId, answers) {
      if (!sitting()) return failure("no-sitting");
      if (!SECTIONS.includes(sectionId)) return failure("wrong-section");
      // The section's answers go only once any leave has reached the server.
      const leaves = await sendLeaves();
      if (!leaves.ok && leaves.retry) return leaves;
      if (leaves.ok && leaves.sitting && leaves.sitting.status !== "open") return failure("left", { sitting: leaves.sitting });
      const current = sitting();
      if (!current) return failure("no-sitting", leaves.sitting ? { sitting: leaves.sitting } : {});
      const clean = {};
      Object.entries(answers && typeof answers === "object" ? answers : {}).forEach(([key, value]) => {
        if (typeof key === "string" && key.length <= 80 && (value === null || Number.isInteger(value))) clean[key] = value;
      });
      const reply = await call("POST", `/v1/sittings/${current.id}/sections/${sectionId}/answers`, { token: current.token, body: { answers: clean } });
      if (!reply.ok) {
        if (reply.sitting && reply.sitting.status !== "open") clearSitting();
        return reply;
      }
      const data = reply.data;
      if (data.status !== "open") clearSitting();
      nextTryFrom(data);
      if (data.claimToken && TOKEN.test(data.claimToken)) {
        state.claim = { token: data.claimToken, expires: Number(data.claimBy) || now() + 30 * 60 * 1000 };
        save();
      }
      return { ok: true, sitting: sittingView(data), claim: data.claimToken ? { expires: state.claim.expires } : null };
    },

    // Delete all local data: forget the device ID and anything in progress
    // (the file itself is removed by the caller).
    forget() {
      state = {};
    },

    // Leaving a sitting: it can't be continued, and the service counts it
    // as failed once its time runs out.
    abandon() {
      if (sitting()) clearSitting();
      return { ok: true };
    },

    async claim(details) {
      const claim = this.claimWaiting();
      if (!claim) return failure("claim-invalid");
      const turnstile = await challenge("claim", baseUrl);
      if (!turnstile) return failure("turnstile-cancelled");
      const body = {
        claimToken: state.claim.token,
        turnstile,
        name: String(details?.name ?? "").slice(0, 400),
        nameAgain: String(details?.nameAgain ?? "").slice(0, 400),
        over18: details?.over18 === true,
        publicPage: details?.publicPage === true,
        termsAccepted: details?.termsAccepted === true,
        termsVersion: String(details?.termsVersion ?? ""),
        certificate: CERTIFICATE_FORMAT
      };
      const reply = await call("POST", "/v1/credentials", { body });
      if (!reply.ok) {
        if (reply.error === "claim-invalid") {
          delete state.claim;
          save();
        }
        return reply;
      }
      delete state.claim;
      save();
      const { credential, signed, signature, kid, publicKey } = reply.data;
      return { ok: true, certificate: { credential, signed, signature, kid, publicKey } };
    },

    async publicKeys() {
      const reply = await call("GET", "/v1/public-key");
      if (!reply.ok) return reply;
      const keys = Array.isArray(reply.data.keys) ? reply.data.keys.filter((key) => typeof key?.kid === "string" && typeof key?.x === "string") : [];
      return { ok: true, keys: keys.map((key) => ({ kid: key.kid, x: key.x })) };
    }
  };
}

// The Turnstile check: the service's own page in a small window of its own,
// with no access to Skoura (no preload, a separate in-memory session). When
// the check is solved the page puts the token after "#token=", which is read
// here; closing the window cancels.
function openChallengeWindow({ BrowserWindow, parent, baseUrl, action, timeoutMs = 3 * 60 * 1000 }) {
  return new Promise((resolve) => {
    const origin = new URL(baseUrl).origin;
    const allowed = (url) => {
      try {
        const parsed = new URL(url);
        return parsed.origin === origin || parsed.origin === "https://challenges.cloudflare.com";
      } catch {
        return false;
      }
    };
    const window = new BrowserWindow({
      parent: parent && !parent.isDestroyed() ? parent : undefined,
      modal: Boolean(parent && !parent.isDestroyed()),
      width: 440,
      height: 520,
      resizable: false,
      minimizable: false,
      maximizable: false,
      autoHideMenuBar: true,
      title: "Skoura check",
      show: false,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, partition: "skoura-certification-check" }
    });
    let settled = false;
    const finish = (token) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (!window.isDestroyed()) window.destroy();
      resolve(token);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    window.webContents.on("will-navigate", (event, url) => { if (!allowed(url)) event.preventDefault(); });
    window.webContents.on("did-navigate-in-page", (_event, url) => {
      const hash = new URL(url).hash;
      if (hash.startsWith("#token=")) {
        const token = decodeURIComponent(hash.slice(7));
        finish(token.length > 0 && token.length <= 2048 ? token : null);
      } else if (hash === "#error") {
        finish(null);
      }
    });
    window.on("closed", () => finish(null));
    window.once("ready-to-show", () => window.show());
    window.loadURL(`${origin}/challenge?action=${encodeURIComponent(action)}`).catch(() => finish(null));
  });
}

module.exports = { DEFAULT_URL, LAUNCHED, enabled, serviceUrl, createCertificationClient, openChallengeWindow, machineDeviceId };
