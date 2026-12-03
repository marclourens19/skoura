"use strict";

// Check for updates (src/main/update-check.js): version order (alpha and
// pre-release tags, a newer major version), the request to a real local
// server (no cookies, no version, no study data; offline, timeouts, refusals
// and odd replies all fail cleanly), the weekly switch (off by default, and
// off means nothing is ever sent), and the wiring: trusted IPC only, the page
// never makes the request, and the privacy notice says so first.
const assert = require("assert");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const {
  RELEASES_URL, RELEASE_PAGE, WEEK_MS, COULD_NOT_CHECK,
  parseVersion, compareVersions, createUpdateCheck, createUpdateChecker, readSettings
} = require("../src/main/update-check");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

function versionOrder() {
  // Semantic version order, lowest first (the spec's own example list).
  const ordered = [
    "0.1.0-alpha.1", "0.1.0-alpha.2", "0.1.0", "0.2.0", "0.2.1",
    "1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-alpha.beta", "1.0.0-beta",
    "1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0", "1.0.1", "1.10.0", "2.0.0"
  ];
  for (let i = 0; i < ordered.length; i += 1) {
    for (let j = 0; j < ordered.length; j += 1) {
      const expected = i === j ? 0 : (i < j ? -1 : 1);
      assert.equal(compareVersions(ordered[i], ordered[j]), expected, `${ordered[i]} vs ${ordered[j]}`);
    }
  }
  assert.equal(compareVersions("v0.2.2", "0.2.1"), 1, "a leading v is allowed");
  assert.equal(compareVersions("0.2.1+build.5", "0.2.1"), 0, "build metadata doesn't count");
  assert.equal(compareVersions("0.10.0", "0.9.9"), 1, "numbers compare as numbers, not text");
  for (const bad of ["", "latest", "0.2", "0.2.1.4", "1.0.0-", "1.0.0-01", "../0.2.1", "0.2.1 extra", null, 3, {}]) {
    assert.equal(parseVersion(bad), null, `${JSON.stringify(bad)} isn't a version`);
    assert.equal(compareVersions(bad, "0.2.1"), null);
  }
}

// A stand-in for GitHub's API on this computer.
function startServer() {
  const requests = [];
  let reply = () => ({ status: 200, body: JSON.stringify({ tag_name: "v0.2.2" }) });
  const server = http.createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      requests.push({ method: request.method, url: request.url, headers: request.headers, body });
      const answer = reply(request);
      if (answer === "hang") return;
      response.writeHead(answer.status, { "content-type": "application/json", ...(answer.headers || {}) });
      response.end(answer.body);
    });
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({
    server,
    requests,
    url: `http://127.0.0.1:${server.address().port}/repos/marclourens19/skoura/releases/latest`,
    setReply: (next) => { reply = next; }
  })));
}

async function requests() {
  const stand = await startServer();
  try {
    const check = (current = "0.2.1", options = {}) => createUpdateCheck({ fetch, currentVersion: current, url: stand.url, ...options })();

    assert.deepEqual(await check(), {
      ok: true, current: "0.2.1", latest: "0.2.2", newer: true,
      url: `${RELEASE_PAGE}v0.2.2`
    });
    assert.equal((await check("0.2.2")).newer, false, "the same version is the latest");
    assert.equal((await check("0.3.0-alpha.1")).newer, false, "a newer pre-release build isn't offered an older release");
    stand.setReply(() => ({ status: 200, body: JSON.stringify({ tag_name: "v1.0.0" }) }));
    assert.equal((await check("0.2.1")).newer, true, "a newer major version");
    stand.setReply(() => ({ status: 200, body: JSON.stringify({ tag_name: "v0.2.1" }) }));
    assert.equal((await check("0.1.0-alpha.2")).newer, true, "an alpha install is offered the release");

    // What the request carries: GET, no body, no cookies, no version.
    const sent = stand.requests.at(-1);
    assert.equal(sent.method, "GET");
    assert.equal(sent.body, "");
    assert.equal(sent.headers.cookie, undefined);
    assert.equal(sent.headers["user-agent"], "Skoura-update-check");
    assert.equal(sent.headers["accept-language"], "en", "not this PC's language");
    assert.equal(/0\.1\.0|alpha/.test(JSON.stringify(sent)), false, "this install's version is never sent");
    assert.equal(sent.url, "/repos/marclourens19/skoura/releases/latest");

    // The link is made from the checked tag, never taken from the reply.
    stand.setReply(() => ({ status: 200, body: JSON.stringify({ tag_name: "v0.2.3", html_url: "https://evil.example/download" }) }));
    assert.equal((await check()).url, `${RELEASE_PAGE}v0.2.3`);

    // Every odd reply is "Couldn't check".
    const fails = [
      ["rate limited", () => ({ status: 403, body: JSON.stringify({ message: "API rate limit exceeded" }) })],
      ["no release yet", () => ({ status: 404, body: "{}" })],
      ["server error", () => ({ status: 500, body: "oops" })],
      ["not JSON", () => ({ status: 200, body: "<html>" })],
      ["not an object", () => ({ status: 200, body: "[]" })],
      ["no tag", () => ({ status: 200, body: JSON.stringify({ name: "Skoura" }) })],
      ["a tag that isn't a version", () => ({ status: 200, body: JSON.stringify({ tag_name: "latest" }) })],
      ["a path in the tag", () => ({ status: 200, body: JSON.stringify({ tag_name: "../../v0.2.3" }) })],
      ["a draft", () => ({ status: 200, body: JSON.stringify({ tag_name: "v0.2.3", draft: true }) })],
      ["a pre-release", () => ({ status: 200, body: JSON.stringify({ tag_name: "v0.3.0-alpha.1", prerelease: true }) })],
      ["far too large", () => ({ status: 200, body: JSON.stringify({ tag_name: "v0.2.3", body: "x".repeat(600 * 1024) }) })]
    ];
    for (const [name, reply] of fails) {
      stand.setReply(reply);
      assert.deepEqual(await check(), { ok: false, error: COULD_NOT_CHECK }, name);
    }
    stand.setReply(() => ({ status: 200, body: JSON.stringify({ tag_name: "v0.2.3" }) }));
    assert.deepEqual(await check("not a version"), { ok: false, error: COULD_NOT_CHECK }, "an unreadable own version");

    // A server that never answers gives up after the timeout.
    stand.setReply(() => "hang");
    const started = Date.now();
    assert.deepEqual(await check("0.2.1", { timeoutMs: 300 }), { ok: false, error: COULD_NOT_CHECK }, "no answer");
    assert.ok(Date.now() - started < 5000, "the timeout stops the wait");
  } finally {
    stand.server.closeAllConnections?.();
    await new Promise((resolve) => stand.server.close(resolve));
  }

  // Offline: nothing is listening (the server above is closed).
  const offline = await createUpdateCheck({ fetch, currentVersion: "0.2.1", url: "http://127.0.0.1:9/none" })();
  assert.deepEqual(offline, { ok: false, error: COULD_NOT_CHECK }, "offline");
  // A fetch that throws straight away, as Electron's does with no network.
  const thrown = await createUpdateCheck({ fetch: () => { throw new Error("net::ERR_INTERNET_DISCONNECTED"); }, currentVersion: "0.2.1" })();
  assert.deepEqual(thrown, { ok: false, error: COULD_NOT_CHECK });
  const rejected = await createUpdateCheck({ fetch: async () => { throw new Error("ENOTFOUND api.github.com"); }, currentVersion: "0.2.1" })();
  assert.deepEqual(rejected, { ok: false, error: COULD_NOT_CHECK });
}

async function weekly() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "skoura-update-check-"));
  try {
    const file = path.join(directory, "update-check.json");
    let clock = Date.UTC(2026, 11, 3, 9);
    let calls = 0;
    let reply = { ok: true, current: "0.2.1", latest: "0.2.2", newer: true, url: `${RELEASE_PAGE}v0.2.2` };
    const notices = [];
    const checker = createUpdateChecker({
      file,
      now: () => clock,
      check: async () => { calls += 1; return reply; },
      notify: (result) => notices.push(result.latest)
    });

    // Off by default, and off sends nothing however much time passes.
    assert.deepEqual(readSettings(file), { weekly: false, lastCheck: null, notified: null });
    assert.deepEqual(checker.state(), { ok: true, weekly: false, last: null });
    for (let tick = 0; tick < 200; tick += 1) {
      assert.deepEqual(await checker.weeklyTick(), { skipped: "off" });
      clock += 6 * 60 * 60 * 1000;
    }
    assert.equal(calls, 0, "nothing is sent while the switch is off");
    assert.equal(fs.existsSync(file), false, "nothing is even written while it's off");

    // On: the first tick checks and notifies once; later ticks wait a week.
    assert.deepEqual(checker.setWeekly(true), { ok: true, weekly: true });
    assert.equal((await checker.weeklyTick()).latest, "0.2.2");
    assert.equal(calls, 1);
    assert.deepEqual(notices, ["0.2.2"]);
    assert.deepEqual(checker.state().last, reply, "Settings shows what the weekly check found");
    clock += WEEK_MS - 1;
    assert.deepEqual(await checker.weeklyTick(), { skipped: "not due" });
    clock += 1;
    await checker.weeklyTick();
    assert.equal(calls, 2, "a week later it checks again");
    assert.deepEqual(notices, ["0.2.2"], "the same new version is only announced once");

    // A failed check is tried again on the next tick, not a week later.
    clock += WEEK_MS;
    reply = { ok: false, error: COULD_NOT_CHECK };
    await checker.weeklyTick();
    await checker.weeklyTick();
    assert.equal(calls, 4);
    reply = { ok: true, current: "0.2.1", latest: "0.2.3", newer: true, url: `${RELEASE_PAGE}v0.2.3` };
    await checker.weeklyTick();
    assert.deepEqual(notices, ["0.2.2", "0.2.3"], "a newer version is announced too");
    assert.deepEqual(await checker.weeklyTick(), { skipped: "not due" });

    // The clock set back: a last check "in the future" counts as due.
    clock -= 30 * 24 * 60 * 60 * 1000;
    await checker.weeklyTick();
    assert.equal(calls, 6, "a clock set back doesn't stop the weekly check for good");

    // Two presses at once make one request.
    const before = calls;
    await Promise.all([checker.check(), checker.check()]);
    assert.equal(calls, before + 1);

    // Off again: nothing more is sent.
    assert.deepEqual(checker.setWeekly(false), { ok: true, weekly: false });
    const off = calls;
    clock += 10 * WEEK_MS;
    assert.deepEqual(await checker.weeklyTick(), { skipped: "off" });
    assert.equal(calls, off);

    // A damaged settings file reads as the defaults (off).
    fs.writeFileSync(file, "{ damaged", "utf8");
    assert.deepEqual(readSettings(file), { weekly: false, lastCheck: null, notified: null });
    fs.writeFileSync(file, JSON.stringify({ weekly: "yes", lastCheck: -4, notified: "../x" }), "utf8");
    assert.deepEqual(readSettings(file), { weekly: false, lastCheck: null, notified: null });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

// Open the release page goes through open-external's check: only https on
// its normal port, an approved host, and no user name or password.
function externalLinks() {
  const { approvedExternalUrl } = require("../src/main/lifecycle");
  const hosts = new Set(["github.com", "jisho.org"]);
  assert.equal(approvedExternalUrl(`${RELEASE_PAGE}v0.2.2`, hosts), `${RELEASE_PAGE}v0.2.2`);
  assert.equal(approvedExternalUrl("https://GitHub.com/marclourens19/skoura", hosts), "https://github.com/marclourens19/skoura");
  for (const bad of [
    "https://github.com.evil.example/", "https://github.com@evil.example/", "https://user:pass@github.com/",
    "https://user@github.com/", "https://github.com:8443/", "http://github.com/", "file:///C:/Windows/win.ini",
    "javascript:alert(1)", "ms-settings:", "https://evil.example/github.com", "//github.com/", "github.com", "", null
  ]) {
    assert.equal(approvedExternalUrl(bad, hosts), null, `${bad} must not open`);
  }
  assert.match(read("src/main/main.js"), /const href = approvedExternalUrl\(rawUrl, ALLOWED_EXTERNAL_HOSTS\);/);
}

function wiring() {
  const main = read("src/main/main.js");
  for (const channel of ["update-check", "update-settings-get", "update-settings-set"]) {
    assert.ok(main.includes(`handleTrusted("${channel}"`), `${channel} goes through handleTrusted`);
    assert.equal(main.includes(`ipcMain.handle("${channel}"`), false, `${channel} isn't registered without the sender check`);
  }
  assert.match(main, /fetch: \(url, init\) => net\.fetch\(url, init\), currentVersion: APP_VERSION/, "the main process makes the request");
  assert.match(main, /!app\.isPackaged && \/\^http:\\\/\\\/127\\\.0\\\.0\\\.1/, "only a development build can point the check at a test server");
  assert.match(main, /removeLocalFile\(UPDATE_CHECK_FILE\(\)\)/, "Delete all local data removes the update settings");
  assert.equal(RELEASES_URL, "https://api.github.com/repos/marclourens19/skoura/releases/latest");
  assert.ok(RELEASE_PAGE.startsWith("https://github.com/"), "the release page is on the allowlisted github.com");
  assert.match(main, /"github\.com",/, "github.com is on the external-link allowlist");

  const preload = read("src/main/preload.js");
  assert.match(preload, /checkForUpdates: \(\) => ipcRenderer\.invoke\("update-check"\)/);
  assert.match(preload, /setUpdateWeekly: \(enabled\) => ipcRenderer\.invoke\("update-settings-set", enabled === true\)/);

  // The page never asks GitHub itself, and its CSP still allows no network.
  const html = read("src/index.html");
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
  assert.equal(csp.includes("connect-src"), false);
  assert.equal(csp.includes("github"), false);
  for (const file of fs.readdirSync(path.join(root, "src/renderer"))) {
    assert.equal(read(`src/renderer/${file}`).includes("api.github.com"), false, `${file} doesn't contact GitHub`);
  }
  assert.match(html, /<input id="updateCheckWeekly" class="startup-toggle" type="checkbox" role="switch"/);
  assert.equal(/id="updateCheckWeekly"[^>]*checked/.test(html), false, "the weekly switch starts off");

  // The privacy notice says so, and no longer says Skoura never goes online.
  const privacy = read("docs/PRIVACY.md").replace(/\s+/g, " ");
  assert.ok(privacy.includes("## Checking for updates"));
  assert.ok(privacy.includes("once a week if you switch on **Check once a week**, which is off until you do"));
  assert.ok(privacy.includes("The request carries no study data, no cookies and not even your version of Skoura"));
  assert.ok(privacy.includes("It never downloads or installs it for you."));
  assert.equal(privacy.includes("does not contact a Skoura server when it starts"), false);
  assert.equal(privacy.includes("the one part of Skoura that goes online"), false);
  const readme = read("README.md").replace(/\s+/g, " ");
  assert.ok(readme.includes("**Check for updates**, which asks GitHub for the newest release number"));
}

(async () => {
  versionOrder();
  await requests();
  await weekly();
  externalLinks();
  wiring();
  console.log("Update check tests passed (version order, the request, offline and odd replies, weekly switch off by default, trusted IPC, privacy notice)");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
