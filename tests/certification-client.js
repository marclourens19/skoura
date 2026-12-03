"use strict";

// The main process's certification client (src/main/certification.js),
// against a stand-in for the service: what is sent, what the page gets back
// (never a token), and what it refuses.

const assert = require("node:assert/strict");
const { createCertificationClient, serviceUrl, DEFAULT_URL } = require("../src/main/certification.js");

const TOKEN = "T".repeat(43);
const CLAIM = "C".repeat(43);
const SITTING = "S".repeat(22);

function fakeService(routes) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const { pathname } = new URL(url);
    calls.push({ url, method: init.method || "GET", headers: init.headers || {}, body: init.body ? JSON.parse(init.body) : undefined });
    const route = routes[`${init.method || "GET"} ${pathname}`];
    if (!route) return new Response(JSON.stringify({ error: "not-found" }), { status: 404 });
    const [status, body] = typeof route === "function" ? route() : route;
    return body instanceof Uint8Array ? new Response(body, { status }) : new Response(JSON.stringify(body), { status });
  };
  return { fetch, calls };
}

function memoryStore(initial = null) {
  let value = initial;
  return { read: () => (value ? JSON.parse(JSON.stringify(value)) : null), write: (next) => { value = JSON.parse(JSON.stringify(next)); }, peek: () => value };
}

function client(routes, { store = memoryStore(), challenge = async () => "turnstile-ok" } = {}) {
  const service = fakeService(routes);
  return {
    ...service,
    store,
    client: createCertificationClient({ baseUrl: DEFAULT_URL, fetch: service.fetch, store, challenge, randomId: () => "device-0123456789abcdef", now: () => 1000 })
  };
}

(async () => {
  // Switched off until launch: the app never contacts the service.
  const { enabled, LAUNCHED } = require("../src/main/certification.js");
  assert.equal(LAUNCHED, true, "the certification exam is launched (alpha 0.2)");
  assert.equal(enabled({}), true);
  assert.equal(enabled({ SKOURA_CERTIFICATION: "1" }), true);

  // Only the real service, or a test server on this computer.
  assert.equal(serviceUrl(undefined), DEFAULT_URL);
  assert.equal(serviceUrl("http://127.0.0.1:8787"), "http://127.0.0.1:8787");
  for (const bad of ["https://evil.example", "http://localhost:8787", "http://127.0.0.1:8787/x", "http://127.0.0.1.evil.example", "file:///c:/x"]) {
    assert.equal(serviceUrl(bad), DEFAULT_URL, bad);
  }

  // Starting: Turnstile, the device ID, and a token the page never sees.
  {
    const { client: c, calls, store } = client({
      "POST /v1/sittings": [201, { sitting: SITTING, token: TOKEN, sections: [{ id: "vocabulary", seconds: 1200 }], startBy: 5, serverTime: 4 }],
      "POST /v1/sittings/SSSSSSSSSSSSSSSSSSSSSS/sections/vocabulary/start": [200, { section: "vocabulary", mondai: [], items: [], seconds: 1200, deadline: 9, serverTime: 4 }],
      "POST /v1/sittings/SSSSSSSSSSSSSSSSSSSSSS/sections/vocabulary/answers": [200, { status: "open", sectionsDone: 1, next: "grammar-reading", serverTime: 5 }]
    });
    const started = await c.start();
    assert.equal(started.ok, true);
    assert.equal(JSON.stringify(started).includes(TOKEN), false, "the page never gets the sitting token");
    assert.deepEqual(calls[0].body, { level: "N5", device: "device-0123456789abcdef", turnstile: "turnstile-ok" });
    assert.equal(store.peek().sitting.token, TOKEN);
    const section = await c.startSection("vocabulary");
    assert.equal(section.ok, true);
    assert.equal(calls[1].headers.Authorization, `Bearer ${TOKEN}`);
    assert.deepEqual(await c.startSection("../admin"), { ok: false, error: "wrong-section" });
    const handed = await c.handIn("vocabulary", { "vocabulary:a": 1, "vocabulary:b": null, "vocabulary:c": "x", [`${"k".repeat(90)}`]: 1 });
    assert.equal(handed.ok, true);
    assert.deepEqual(calls[2].body, { answers: { "vocabulary:a": 1, "vocabulary:b": null } }, "only whole-number answers are sent");
    assert.deepEqual(await c.start(), { ok: false, error: "sitting-open" }, "one sitting at a time");
  }

  // Cancelling Turnstile sends nothing.
  {
    const { client: c, calls } = client({}, { challenge: async () => null });
    assert.deepEqual(await c.start(), { ok: false, error: "turnstile-cancelled" });
    assert.equal(calls.length, 0);
  }

  // A pass leaves a claim waiting; claiming sends the token, the name and the
  // confirmations, and returns only the certificate.
  {
    const store = memoryStore({ device: "device-0123456789abcdef", sitting: { id: SITTING, token: TOKEN } });
    const { client: c, calls } = client({
      "POST /v1/sittings/SSSSSSSSSSSSSSSSSSSSSS/sections/listening/answers": [200, { status: "passed", sectionsDone: 3, result: { passed: true }, claimToken: CLAIM, claimBy: 99999 }],
      "POST /v1/credentials": [201, { credential: { id: "SK-N5-0000-0000-0000-0000", name: "Aiko Tanaka" }, signed: "{}", signature: "sig", kid: "k1", publicKey: "x" }]
    }, { store });
    const handed = await c.handIn("listening", {});
    assert.equal(handed.ok, true);
    assert.deepEqual(handed.claim, { expires: 99999 });
    assert.equal(JSON.stringify(handed).includes(CLAIM), false, "the page never gets the claim token");
    assert.equal(store.peek().sitting, undefined, "a finished sitting is forgotten");
    const claimed = await c.claim({ name: "Aiko Tanaka", nameAgain: "Aiko Tanaka", over18: true, publicPage: true, termsAccepted: true, termsVersion: "certificate-1" });
    assert.equal(claimed.ok, true);
    assert.equal(calls[1].body.claimToken, CLAIM);
    assert.equal(calls[1].body.over18, true);
    assert.equal(store.peek().claim, undefined, "a used claim is forgotten");
    assert.deepEqual(await c.claim({}), { ok: false, error: "claim-invalid" });
  }

  // Clips: only the service's own /clips/ files, only Ogg, never too many.
  {
    const ogg = new Uint8Array([0x4f, 0x67, 0x67, 0x53, 1, 2, 3]);
    const name = "A".repeat(22);
    const { client: c, calls } = client({ [`GET /clips/${name}.ogg`]: [200, ogg], [`GET /clips/${"B".repeat(22)}.ogg`]: [200, new Uint8Array([1, 2, 3, 4])] });
    const good = await c.clips({ "female-0123abcd": `/clips/${name}.ogg` });
    assert.equal(good.ok, true);
    assert.deepEqual([...good.audio["female-0123abcd"]], [...ogg]);
    assert.ok(calls[0].url.startsWith(`${DEFAULT_URL}/clips/`));
    for (const bad of ["https://evil.example/clips/x.ogg", "/clips/../v1/status", "//evil.example/a.ogg", `/clips/${name}.wav`]) {
      assert.deepEqual(await c.clips({ "female-0123abcd": bad }), { ok: false, error: "bad-clip" }, bad);
    }
    assert.deepEqual(await c.clips({ "female-0123abcd": `/clips/${"B".repeat(22)}.ogg` }), { ok: false, error: "bad-clip" }, "not Ogg audio");
    const many = Object.fromEntries(Array.from({ length: 401 }, (_, index) => [`female-${index.toString(16).padStart(8, "0")}`, `/clips/${name}.ogg`]));
    assert.deepEqual(await c.clips(many), { ok: false, error: "too-many-clips" });
  }

  // Offline and errors come back as short codes.
  {
    const c = createCertificationClient({ baseUrl: DEFAULT_URL, fetch: async () => { throw new Error("no network"); }, store: memoryStore(), challenge: async () => "t", randomId: () => "device-0123456789abcdef" });
    assert.deepEqual(await c.status(), { ok: false, error: "offline" });
    const { client: closed } = client({ "POST /v1/sittings": [503, { error: "closed" }] });
    assert.deepEqual(await closed.start(), { ok: false, error: "closed", status: 503, retryAfter: undefined, sitting: undefined });
  }

  // After a fail: the next try is remembered on this computer, so the Exam
  // card can show it without asking the service.
  {
    const DAY = 24 * 60 * 60 * 1000;
    const { client: c } = client({
      "POST /v1/sittings": [201, { sitting: SITTING, token: TOKEN, sections: [], startBy: 5, serverTime: 4 }],
      "POST /v1/sittings/SSSSSSSSSSSSSSSSSSSSSS/sections/listening/answers": [200, { status: "failed", sectionsDone: 3, next: null, retryAt: 4 + DAY, serverTime: 4, result: { passed: false } }]
    });
    await c.start();
    assert.equal(c.local().nextTry, null, "no wait before a fail");
    assert.equal((await c.handIn("listening", {})).ok, true);
    assert.equal(c.local().nextTry, 1000 + DAY, "a fail starts the 24-hour wait");
    const { client: refused } = client({ "POST /v1/sittings": [429, { error: "wait-after-fail", retryAfter: 3600 }] });
    assert.equal((await refused.start()).error, "wait-after-fail");
    assert.equal(refused.local().nextTry, 1000 + 3600 * 1000, "the service's wait is remembered too");
  }

  // The device ID comes from Windows' own ID for the computer, scrambled, so
  // deleting Skoura's data or reinstalling doesn't skip the 24-hour wait.
  {
    const { machineDeviceId } = require("../src/main/certification.js");
    const { createHmac } = require("node:crypto");
    const GUID = "1B2C3D4E-5F60-7182-93A4-B5C6D7E8F901";
    const reg = (guid) => () => `\r\nHKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Cryptography\r\n    MachineGuid    REG_SZ    ${guid}\r\n`;
    let asked = null;
    const id = machineDeviceId({ platform: "win32", createHmac, execFileSync: (file, args) => { asked = [file, ...args]; return reg(GUID)(); } });
    assert.deepEqual(asked, ["reg", "query", "HKLM\\SOFTWARE\\Microsoft\\Cryptography", "/v", "MachineGuid"], "it reads Windows' MachineGuid");
    assert.match(id, /^[A-Za-z0-9_-]{43}$/, "a valid device ID");
    assert.ok(!id.toLowerCase().includes(GUID.toLowerCase().slice(0, 8)), "Windows' ID itself is never sent");
    assert.equal(machineDeviceId({ platform: "win32", createHmac, execFileSync: reg(GUID.toLowerCase()) }), id, "the same computer always gives the same ID");
    assert.notEqual(machineDeviceId({ platform: "win32", createHmac, execFileSync: reg("00000000-0000-0000-0000-000000000001") }), id, "another computer gives another ID");
    assert.equal(machineDeviceId({ platform: "linux", createHmac, execFileSync: reg(GUID) }), null, "only on Windows");
    assert.equal(machineDeviceId({ platform: "win32", createHmac, execFileSync: () => { throw new Error("denied"); } }), null, "null if Windows' ID can't be read");
    assert.equal(machineDeviceId({ platform: "win32", createHmac, execFileSync: () => "nothing useful" }), null);

    const started = (machineId, store = memoryStore()) => {
      const service = fakeService({ "POST /v1/sittings": [201, { sitting: SITTING, token: TOKEN, sections: [], startBy: 5, serverTime: 4 }] });
      const c = createCertificationClient({ baseUrl: DEFAULT_URL, fetch: service.fetch, store, challenge: async () => "t", randomId: () => "random-0123456789abcdef", machineId, now: () => 1000 });
      return { c, calls: service.calls, store };
    };
    {
      const { c, calls, store } = started(() => id, memoryStore({ device: "old-random-0123456789" }));
      await c.start();
      assert.equal(calls[0].body.device, id, "the computer's ID wins over a random one kept on disk");
      assert.equal(store.peek().device, "old-random-0123456789", "the kept one is left alone");
    }
    for (const broken of [() => null, () => "short", () => { throw new Error("no"); }, () => "has spaces in it 0123456789"]) {
      const { c, calls, store } = started(broken);
      await c.start();
      assert.equal(calls[0].body.device, "random-0123456789abcdef", "falls back to a random ID when the computer's can't be used");
      assert.equal(store.peek().device, "random-0123456789abcdef", "and keeps it on disk");
    }
  }

  console.log("Certification client tests passed.");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
