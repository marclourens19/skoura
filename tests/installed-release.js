"use strict";

const assert = require("assert");
const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const net = require("net");
const os = require("os");
const path = require("path");

const appDir = path.resolve(__dirname, "..");
const releaseDir = path.join(appDir, "release");
const testRoot = path.join(os.tmpdir(), "skoura-installed-release-test");
const installDir = path.join(testRoot, "installed");
const userDataDir = path.join(testRoot, "user-data");
const persistedKey = "kana-game-settings-v2";
const persistedValue = JSON.stringify({ theme: "dark", installerSmokeTest: Date.now() });
let mainProcess = null;

function assertInsideTestRoot(target) {
  const relative = path.relative(testRoot, path.resolve(target));
  assert.ok(relative && !relative.startsWith("..") && !path.isAbsolute(relative), `Unsafe test path: ${target}`);
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function removeTestRoot() {
  assertInsideTestRoot(installDir);
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      fs.rmSync(testRoot, { recursive: true, force: true });
      return;
    } catch (error) {
      if (!["EBUSY", "ENOTEMPTY", "EPERM"].includes(error.code) || attempt === 19) throw error;
      await delay(500);
    }
  }
}

async function waitFor(check, message, timeout = 20000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeout) {
    try {
      const value = await check();
      if (value) return value;
    } catch {}
    await delay(200);
  }
  throw new Error(message);
}

async function availablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function debuggerTarget(port) {
  return waitFor(async () => {
    const response = await fetch(`http://127.0.0.1:${port}/json/list`);
    if (!response.ok) return null;
    const targets = await response.json();
    return targets.find((target) => target.type === "page" && target.webSocketDebuggerUrl) || null;
  }, "The installed app did not expose its page for verification.");
}

async function connectDebugger(port) {
  const target = await debuggerTarget(port);
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  function rejectPending(error) {
    for (const { reject, timeout } of pending.values()) {
      clearTimeout(timeout);
      reject(error);
    }
    pending.clear();
  }
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject, timeout } = pending.get(message.id);
    pending.delete(message.id);
    clearTimeout(timeout);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  });
  socket.addEventListener("close", () => rejectPending(new Error("The installed app debugger connection closed.")));
  socket.addEventListener("error", () => rejectPending(new Error("The installed app debugger connection failed.")));
  return {
    async evaluate(expression) {
      const id = ++nextId;
      const result = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          pending.delete(id);
          reject(new Error("The installed app did not answer a debugger request."));
        }, 3000);
        pending.set(id, { resolve, reject, timeout });
        socket.send(JSON.stringify({
          id,
          method: "Runtime.evaluate",
          params: { expression, awaitPromise: true, returnByValue: true }
        }));
      });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || "Evaluation failed.");
      return result.result?.value;
    },
    close() { socket.close(); }
  };
}

function launch(executable, port, hidden = false) {
  // The local unsigned build runs inside the same restricted automation host as
  // the UI audits, where Chromium cannot start its OS sandbox helper. This flag
  // belongs only to the test process command line; it is never added by Skoura
  // and is not present when an installed user launches the signed application.
  const args = [`--remote-debugging-port=${port}`, "--no-sandbox"];
  if (hidden) args.push("--hidden");
  return spawn(executable, args, {
    cwd: installDir,
    env: { ...process.env, SKOURA_USER_DATA_DIR: userDataDir },
    detached: false,
    stdio: "ignore",
    windowsHide: false
  });
}

function stopProcessTree(process) {
  if (!process?.pid || process.exitCode !== null) return;
  spawnSync("taskkill.exe", ["/PID", String(process.pid), "/T", "/F"], {
    stdio: "ignore",
    windowsHide: true
  });
}

async function visibleState(debuggerClient, expected) {
  await waitFor(async () => {
    const state = await debuggerClient.evaluate("window.desktop.activityState()");
    return state?.windowVisible === expected;
  }, `Installed app did not become ${expected ? "visible" : "hidden"}.`);
}

async function quitInstalledApp(debuggerClient, process, message) {
  await debuggerClient.evaluate("window.desktop.quitApp(); true");
  debuggerClient.close();
  await waitFor(() => process.exitCode !== null, message);
}

async function main() {
  assertInsideTestRoot(installDir);
  assertInsideTestRoot(userDataDir);
  await removeTestRoot();
  fs.mkdirSync(testRoot, { recursive: true });

  const installer = fs.readdirSync(releaseDir)
    .filter((name) => /^Skoura-Setup-.*-UNSIGNED-TEST\.exe$/i.test(name))
    .map((name) => path.join(releaseDir, name))
    .sort((left, right) => fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs)[0];
  assert.ok(installer && fs.existsSync(installer), "The unsigned test installer has not been built.");

  const installation = spawnSync(installer, ["/S", "/currentuser", `/D=${installDir}`], {
    cwd: releaseDir,
    encoding: "utf8",
    windowsHide: true,
    timeout: 120000
  });
  assert.equal(
    installation.status,
    0,
    installation.error?.stack || installation.stderr || `Silent installation failed (status ${installation.status}, signal ${installation.signal || "none"}).`
  );
  const executable = path.join(installDir, "Skoura.exe");
  const uninstaller = path.join(installDir, "Uninstall Skoura.exe");
  assert.ok(fs.existsSync(executable), "Installed Skoura.exe is missing.");
  assert.ok(fs.existsSync(uninstaller), "Installed uninstaller is missing.");
  process.stdout.write("  Installed application files verified.\n");

  const firstPort = await availablePort();
  mainProcess = launch(executable, firstPort, false);
  let debuggerClient = await connectDebugger(firstPort);
  await waitFor(
    async () => await debuggerClient.evaluate("document.title") === "Skoura",
    "The installed application page did not finish loading."
  );
  assert.equal(await debuggerClient.evaluate("document.querySelectorAll('.sidebar-item').length >= 8"), true);
  await visibleState(debuggerClient, true);
  process.stdout.write("  Normal installed launch verified.\n");
  const persisted = await debuggerClient.evaluate(`(() => {
    localStorage.setItem(${JSON.stringify(persistedKey)}, ${JSON.stringify(persistedValue)});
    return window.desktop.persistStore({changes:{${JSON.stringify(persistedKey)}:${JSON.stringify(persistedValue)}}});
  })()`);
  assert.equal(persisted?.ok, true, "Installed app could not persist study data.");
  const dataFile = path.join(userDataDir, "study-data", "index.json");
  await waitFor(() => fs.existsSync(dataFile), "Installed app did not create its study records.");
  process.stdout.write("  Durable installed-app persistence verified.\n");
  const installerSession = {
    id: "installed-sqlite-session",
    title: "Installed SQLite check",
    startedAt: Date.now() - 1000,
    endedAt: Date.now(),
    tracked: true,
    attempts: 1,
    uniqueCards: 1,
    cards: [{
      cardId: 77123,
      display: "Installer card",
      deckName: "Installer test",
      tags: ["installer"],
      ratings: [3],
      responseTimes: [900],
      reviewTypes: [2],
      intervals: [10],
      previousIntervals: [5],
      factors: [2500],
      reviewIds: [Date.now()],
      attempts: 1,
      status: "comfortable"
    }]
  };
  const sqliteSave = await debuggerClient.evaluate(
    `window.desktop.upsertAnkiSession(${JSON.stringify(installerSession)})`
  );
  assert.equal(sqliteSave?.ok, true, "Installed app could not persist an Anki session to SQLite.");
  const sqliteFile = path.join(userDataDir, "anki-history.sqlite3");
  await waitFor(() => fs.existsSync(sqliteFile), "Installed app did not create its Anki SQLite database.");
  process.stdout.write("  Packaged SQLite worker persistence verified.\n");
  // The worker reuses src/shared/anki-analysis.js, which an installed build can
  // only load when it is unpacked next to the worker.
  const installedAnalysis = await debuggerClient.evaluate(
    "window.desktop.analyzeAnkiHistory().then((value) => Array.isArray(value?.analysis?.rankedCards))"
  );
  assert.equal(installedAnalysis, true, "Installed app could not run the Anki lifetime analysis in its worker.");
  process.stdout.write("  Packaged worker lifetime analysis verified.\n");

  await debuggerClient.evaluate("window.desktop.requestBackgroundClose(); true");
  process.stdout.write("  Installed window close requested.\n");
  await visibleState(debuggerClient, false);
  process.stdout.write("  Installed window hidden in the tray.\n");
  assert.equal(mainProcess.exitCode, null, "Closing the installed window stopped the tray process.");
  const reopen = launch(executable, firstPort, false);
  await visibleState(debuggerClient, true);
  if (reopen.exitCode === null) reopen.kill();
  process.stdout.write("  Tray close and second-instance reopen verified.\n");
  await quitInstalledApp(debuggerClient, mainProcess, "First installed process did not stop after Quit Skoura.");

  const secondPort = await availablePort();
  mainProcess = launch(executable, secondPort, true);
  debuggerClient = await connectDebugger(secondPort);
  await visibleState(debuggerClient, false);
  assert.equal(
    await debuggerClient.evaluate(`localStorage.getItem(${JSON.stringify(persistedKey)})`),
    persistedValue,
    "Saved data was not hydrated after a complete installed-app restart."
  );
  assert.equal(
    await debuggerClient.evaluate("window.desktop.loadAnkiHistory({limit:10,offset:0}).then((value) => value.sessions.some((session) => session.id === 'installed-sqlite-session'))"),
    true,
    "Anki SQLite history did not survive a complete installed-app restart."
  );
  process.stdout.write("  Hidden startup and restart hydration verified.\n");
  const secondReopen = launch(executable, secondPort, false);
  await visibleState(debuggerClient, true);
  if (secondReopen.exitCode === null) secondReopen.kill();
  await quitInstalledApp(debuggerClient, mainProcess, "Second installed process did not stop after Quit Skoura.");
  mainProcess = null;

  const removal = spawnSync(uninstaller, ["/currentuser", "/S"], {
    cwd: installDir,
    encoding: "utf8",
    windowsHide: true,
    timeout: 120000
  });
  assert.equal(removal.status, 0, removal.stderr || "Silent uninstall failed.");
  await waitFor(() => !fs.existsSync(executable), "Uninstall left the application executable behind.");
  assert.ok(fs.existsSync(dataFile), "Uninstall unexpectedly deleted the learner's study data.");
  process.stdout.write("  Silent uninstall and study-data retention verified.\n");

  await removeTestRoot();
  process.stdout.write("Installed-release test passed (install, launch, persist, tray close/reopen, hidden startup, restart hydration, uninstall).\n");
}

main().catch((error) => {
  stopProcessTree(mainProcess);
  const uninstaller = path.join(installDir, "Uninstall Skoura.exe");
  if (fs.existsSync(uninstaller)) {
    spawnSync(uninstaller, ["/currentuser", "/S"], { cwd: installDir, stdio: "ignore", windowsHide: true, timeout: 120000 });
  }
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
