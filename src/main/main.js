const {
  app,
  BrowserWindow,
  nativeTheme,
  ipcMain,
  Notification,
  dialog,
  shell,
  Tray,
  Menu,
  nativeImage,
  powerMonitor,
  clipboard,
  session,
  screen,
  net,
  protocol
} = require("electron");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs/promises");
const fsSync = require("fs");

// Two checks before anything else is loaded or opened, in the installed app
// only (development runs and the tests are unaffected):
// - launch-guard.js: no debugging or security-weakening switches;
// - unpacked-integrity.js: the files outside app.asar are exactly the ones
//   this build shipped, before main.js loads any of them.
if (app.isPackaged) {
  const { blockedSwitch } = require("./launch-guard");
  const { MANIFEST_NAME, checkUnpacked } = require("./unpacked-integrity");
  const refuse = (message) => {
    dialog.showErrorBox("Skoura can't start", message);
    app.exit(1);
    process.exit(1);
  };
  // An --unsigned-test build (build-installer.js) is driven by the installer
  // test through a debugging switch; every release build refuses them.
  let testBuild = false;
  try { testBuild = require("./build-mode.json").testBuild === true; } catch { testBuild = false; }
  const blocked = testBuild ? null : blockedSwitch({ hasSwitch: (name) => app.commandLine.hasSwitch(name), argv: process.argv.slice(1) });
  if (blocked) refuse(`Skoura doesn't run with this option (--${blocked}). Open it from the Start menu or the desktop shortcut.`);
  let manifest = null;
  try { manifest = require(`./${MANIFEST_NAME}`); } catch { manifest = null; }
  const problem = checkUnpacked(manifest, path.join(process.resourcesPath, "app.asar.unpacked"));
  if (problem) refuse(`Some of Skoura's files have been changed or damaged (${problem}). Reinstall Skoura from github.com/marclourens19/skoura to fix it.`);
  // No menu, no reload and no developer keys; F11 still goes full screen
  // (release-keys.js).
  require("./release-keys").useReleaseKeys({ app, Menu, BrowserWindow });
}

const { version: APP_VERSION } = require("../../package.json");
const { execFile, spawn } = require("child_process");
const { createAnkiConnect, cardMediaReferences } = require("./anki/connect");
const { readAnkiPathsFromRegistry } = require("./anki/registry");
const { AnkiStoreClient } = require("./anki/store-client");
const { StudyLog } = require("./study-log");
const pictures = require("../shared/pictures");
const { SCHEME: PICTURE_SCHEME, bundlePathFor, createPictureStore, pictureResponder } = require("./picture-store");
// The いらすとや pictures reach the page through Skoura's own protocol
// (picture-store.js), never as files: the installed app reads them from a
// scrambled bundle. A scheme's privileges must be set before "ready".
protocol.registerSchemesAsPrivileged([{ scheme: PICTURE_SCHEME, privileges: { standard: true, secure: true } }]);
// Opened on first use, so a second launch (which only hands over and quits)
// never touches the bundle.
let openedPictureStore = null;
function pictureStore() {
  openedPictureStore ??= createPictureStore({
    bundlePath: bundlePathFor({ isPackaged: app.isPackaged, resourcesPath: process.resourcesPath }),
    folder: path.join(__dirname, "..", "..", pictures.FOLDER),
    folderFiles: pictures.availableFiles(),
    useFolder: !app.isPackaged,
    warn: (message) => console.warn(message)
  });
  return openedPictureStore;
}
const { hrefFor: legalHrefFor, referencedUrls } = require("../shared/legal-links");
const { createVoicevoxEngine, engineDirectory } = require("./voicevox");
const { createReadingLibrary } = require("./reading-library");
const { createAutoBackups } = require("./auto-backups");
const { RELEASES_URL, createUpdateCheck, createUpdateChecker } = require("./update-check");
const { THEMES, parseWindowsRegistry, windowsLabel, screenLabel, themeLabel, bugReportText } = require("./bug-report");
const { createCertificationClient, openChallengeWindow, serviceUrl, machineDeviceId, enabled: certificationEnabled } = require("./certification");
const { createNotificationHold } = require("./notification-hold");
const { createExamShield } = require("./exam-shield");
const {
  startupIntent,
  isAllowedNavigation,
  approvedExternalUrl,
  attachNavigationGuards,
  createWindowLifecycle,
  presentNotification,
  createBackgroundForwarder,
  createQuitHandler,
  createGracefulBeforeQuit,
  writeAtomicJsonFile,
  removeTemporaryFiles,
  createSnapshotWriter
} = require("./lifecycle");
const {
  buildLoginItemOptions,
  startupShortcutPath,
  shortcutArgumentString,
  interpretLoginItemSettings
} = require("./startup-settings");
const {
  readAppPreferences,
  writeAppPreferences
} = require("./app-preferences");
const {
  MIN_WINDOW_SIZE,
  windowOptionsFor,
  readWindowState,
  rememberWindowState
} = require("./window-state");

// A backup can legitimately contain the complete file-backed Anki history.
// Keep the import ceiling above the history ceiling while still rejecting
// arbitrary multi-gigabyte files before loading them into memory.
const MAX_BACKUP_BYTES = 320 * 1024 * 1024;

// Pinned so study data cannot be orphaned by a future rename. Electron normally
// derives this folder from the packaged app's name, which means changing the
// product name would silently point a new version at an empty directory. This
// folder name is a stable internal identifier, independent of APP_NAME below —
// it deliberately does NOT change when the product is renamed (this app has
// already been renamed twice; the storage id must outlive all of them).
// SKOURA_USER_DATA_DIR overrides the storage location for isolated dev/test
// profiles (a throwaway "fresh install"), so verification never has to touch a
// real user's saved data. Unset in normal use, where the stable folder above
// applies.
app.setPath("userData", process.env.SKOURA_USER_DATA_DIR
  || path.join(app.getPath("appData"), "nipponquest-study-desk"));
app.disableHardwareAcceleration();

const APP_NAME = "Skoura";
const APP_ICON = path.resolve(__dirname, "../../assets/app/app-icon.ico");
const ENTRY_PATH = path.resolve(__dirname, "../index.html");
// The Reading shelf's books ship beside the app as resources/reading-library
// (read only); a source checkout reads the git-ignored reading-library folder.
const readingLibrary = createReadingLibrary(path.join(
  app.isPackaged ? process.resourcesPath : path.resolve(__dirname, "../.."),
  "reading-library"
));
// The guides and tools the Grammar section links to, opened in the default
// browser. Each was checked by hand; add a host only after checking it.
const ALLOWED_EXTERNAL_HOSTS = new Set([
  "apps.ankiweb.net",
  "guidetojapanese.org",
  "www.guidetojapanese.org",
  "www.youtube.com",
  "jlptsensei.com",
  "imabi.org",
  "bunpro.jp",
  "genki3.japantimes.co.jp",
  "www.3anet.co.jp",
  "jisho.org",
  // A Vocab card's Image source: the いらすとや page of its picture.
  "www.irasutoya.com",
  "tatoeba.org",
  "support.microsoft.com",
  // Welcome's Report on GitHub: the Skoura repository's issues.
  "github.com",
  // Help & about's Website: Skoura's own site.
  "skoura.app",
  // A certificate's Add to LinkedIn: LinkedIn's own "add a certification" form.
  "www.linkedin.com",
  // Grammar lessons' Learn more links (grammar-lessons-engine.js,
  // LEARN_MORE_SOURCES); the other approved sources are listed above.
  "www.tofugu.com",
  "tofugu.com"
]);
app.setName(APP_NAME);
// Stable Windows identity for notifications and taskbar grouping — without this,
// a renamed app can show up as "Electron" or lose its pinned-taskbar identity.
app.setAppUserModelId("com.skoura.app");

const launchIntent = startupIntent(process.argv);
const startHidden = launchIntent.hidden;
const singleInstance = app.requestSingleInstanceLock({ showWindow: launchIntent.showWindow });

let mainWindow = null;
let tray = null;
let quitting = false;
let reminderTick = null;
let ankiStore = null;
// The answer log (study-log.js). Optional: Skoura runs without it if the file
// cannot be opened.
let studyLog = null;
// The certification client (certification.js), once created.
let certificationClient = null;
let closeNoticeShown = false;
// While an exam sitting or a Kana Test is on screen (the screen guard is on),
// Skoura's own notifications wait (notification-hold.js), and the tray
// menu's extras are greyed out (tray-menu.js).
const notificationHold = createNotificationHold({
  present: (options) => presentNotification(Notification, options, showMainWindow),
  onChange: () => refreshTrayMenu()
});
const showNotification = (options) => notificationHold.show(options);
const screenGuardChanged = (on) => notificationHold.set(on);

function isTrustedIpcSender(event) {
  const targetUrl = event?.senderFrame?.url || event?.sender?.getURL?.();
  return isAllowedNavigation(targetUrl, ENTRY_PATH);
}

function handleTrusted(channel, listener) {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedIpcSender(event)) throw new Error("Blocked an IPC request from an untrusted page.");
    return listener(event, ...args);
  });
}

function onTrusted(channel, listener) {
  ipcMain.on(channel, (event, ...args) => {
    if (isTrustedIpcSender(event)) listener(event, ...args);
  });
}

// A durable copy of everything the renderer keeps in local storage. Local
// storage alone is not a safe home for it: Chromium can evict it under disk
// pressure, and it does not survive a profile reset. This file does.
const DATA_SCHEMA = 1;
const DATA_FILE = () => path.join(app.getPath("userData"), "study-desk-data.json");
const MAX_DATA_BYTES = 64 * 1024 * 1024;
// Daily local copies of the data file, the newest 7 (src/main/auto-backups.js).
const autoBackups = createAutoBackups({
  directory: path.join(app.getPath("userData"), "backups"),
  dataFile: DATA_FILE(),
  maxBytes: MAX_DATA_BYTES,
  schema: DATA_SCHEMA
});
// Check for updates (src/main/update-check.js): the weekly switch, off by
// default, and when the last check was made.
const UPDATE_CHECK_FILE = () => path.join(app.getPath("userData"), "update-check.json");
// A test server on this computer (SKOURA_UPDATE_URL) is for development only:
// the installed app always asks GitHub.
const updateUrl = !app.isPackaged && /^http:\/\/127\.0\.0\.1:\d+\//.test(process.env.SKOURA_UPDATE_URL || "")
  ? process.env.SKOURA_UPDATE_URL
  : RELEASES_URL;
const updateChecker = createUpdateChecker({
  check: createUpdateCheck({ fetch: (url, init) => net.fetch(url, init), currentVersion: APP_VERSION, url: updateUrl }),
  file: UPDATE_CHECK_FILE(),
  notify: (result) => showNotification({
    title: `Skoura ${result.latest} is available`,
    body: "Settings > Help & about has the release page.",
    icon: APP_ICON
  })
});
// The tray menu (src/main/tray-menu.js). Its Check for Updates… opens the
// window, whose page shows Skoura's own dialog and runs Settings' check.
const { ACKNOWLEDGEMENTS_URL, trayMenuTemplate, sendWhenLoaded } = require("./tray-menu");
const ANKI_DATABASE_FILE = () => path.join(app.getPath("userData"), "anki-history.sqlite3");
const LEGACY_ANKI_HISTORY_FILE = () => path.join(app.getPath("userData"), "anki-history.json");
const APP_PREFERENCES_FILE = () => path.join(app.getPath("userData"), "app-preferences.json");
// The main window's size and position, so it reopens as the learner left it.
const WINDOW_STATE_FILE = () => path.join(app.getPath("userData"), "window-state.json");
// The certification exam's device ID and any sitting or claim in progress.
const { PDF_OPTIONS: CERTIFICATE_PDF_OPTIONS, certificateFileId } = require("./certificate-print");
const CERTIFICATION_FILE = () => path.join(app.getPath("userData"), "certification.json");
// Print opens the certificate as a PDF in the PDF app (certificate-print.js).
const certificatePrinter = require("./certificate-print").createCertificatePrinter({
  folder: () => path.join(app.getPath("userData"), "certificate-print"),
  fs,
  openPath: (file) => shell.openPath(file)
});
const ANKI_PATH_FILE = () => path.join(app.getPath("userData"), "anki-path.json");
const STUDY_LOG_FILE = () => path.join(app.getPath("userData"), "study-history.sqlite3");

// The Japanese voice (src/main/voicevox.js). Nothing starts until a page asks
// for speech; quitting stops it.
const voicevox = createVoicevoxEngine({
  directory: engineDirectory({ isPackaged: app.isPackaged, resourcesPath: process.resourcesPath }),
  spawn,
  fileExists: (file) => fsSync.existsSync(file),
  killTree: process.platform === "win32"
    ? (pid) => execFile("taskkill", ["/pid", String(pid), "/T", "/F"], { windowsHide: true }, () => {})
    : undefined,
  log: (message) => console.warn(message)
});

function currentAppPreferences() {
  return readAppPreferences(APP_PREFERENCES_FILE());
}

function keepRunningInTray() {
  return currentAppPreferences().keepRunningInTray;
}

// Every save of the data file goes through this one queue, so two saves can
// never run at once, and deleting local data can stop saves before it starts.
const dataFileWriter = createSnapshotWriter(async (record) => {
  // The first save of the day copies the file as it stands first. Inside the
  // queue, so the copy can never overlap a write; it never stops the save.
  const backup = await autoBackups.takeDailyBackup();
  if (backup.ok === false) console.warn(`Automatic backup skipped: ${backup.error}`);
  const result = await writeAtomicJsonFile(DATA_FILE(), record, MAX_DATA_BYTES);
  return result.ok
    ? { ok: true, savedAt: record.savedAt, keys: Object.keys(record.data).length }
    : result;
});

function restoreDurableData(event) {
  // A page that is loading starts from whatever is on disk now. After "Delete
  // all data" this is the reloaded, empty page, so saving can resume safely.
  dataFileWriter.resume();
  const snapshot = readDataFile();
  event.returnValue = snapshot ? snapshot.data : null;
}

function readDataFile() {
  try {
    const stats = fsSync.statSync(DATA_FILE());
    if (stats.size > MAX_DATA_BYTES) return null;
    const parsed = JSON.parse(fsSync.readFileSync(DATA_FILE(), "utf8"));
    if (!parsed || typeof parsed !== "object" || !parsed.data || typeof parsed.data !== "object") return null;
    // A file written by a newer version may hold a shape this build cannot read,
    // so leave it alone rather than half-restoring it.
    if (!Number.isInteger(parsed.schema) || parsed.schema > DATA_SCHEMA) return null;
    return parsed;
  } catch {
    return null;
  }
}

// Reads the renderer's own theme choice out of the durable data mirror, so the
// native window chrome can match it from the very first frame rather than
// only after the renderer loads and calls back over IPC.
function storedThemeChoice() {
  try {
    const snapshot = readDataFile();
    const raw = snapshot?.data?.["kana-game-settings-v2"];
    if (!raw) return "system";
    const parsed = JSON.parse(raw);
    return ["system", "light", "dark"].includes(parsed?.theme) ? parsed.theme : "system";
  } catch {
    return "system";
  }
}

function windowBackgroundColor() {
  return nativeTheme.shouldUseDarkColors ? "#12171c" : "#f7fbfe";
}

// The AnkiConnect client lives in ./anki/connect so it can be tested without
// Electron. Every request settles, even when Anki's reply is too large or cut off.
const {
  ankiConnectRequest,
  ankiSessionReviews,
  ankiUniqueCardsReviewed
} = createAnkiConnect();
// Skoura N5 Vocab in Anki: adds notes, never changes or deletes any.
// Its cards' audio is VOICEVOX's, made here.

// Where a custom Anki location is remembered. Deliberately owned by the main
// process: the renderer never supplies a path to launch, so a tampered settings
// blob (say, from an imported backup) cannot turn this into "run any program".
const ankiPathStore = ANKI_PATH_FILE;

function ankiCandidates() {
  const programFiles = process.env.PROGRAMFILES || "C:\\Program Files";
  const programFilesX86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
  const localAppData = process.env.LOCALAPPDATA;
  return [
    path.join(programFiles, "Anki", "anki.exe"),
    path.join(programFilesX86, "Anki", "anki.exe"),
    localAppData && path.join(localAppData, "Programs", "Anki", "anki.exe"),
    "/Applications/Anki.app",
    "/usr/local/bin/anki",
    "/usr/bin/anki"
  ].filter(Boolean);
}

async function pathExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function storedAnkiPath() {
  try {
    const parsed = JSON.parse(await fs.readFile(ankiPathStore(), "utf8"));
    return typeof parsed?.path === "string" ? parsed.path : null;
  } catch {
    return null;
  }
}

// Asks Windows where anki.exe is. Only fixed key names are queried, and the
// result is still checked against the disk by the caller.
function queryRegistryValue(key) {
  return new Promise((resolve, reject) => {
    execFile(
      "reg.exe",
      ["query", key, "/ve"],
      { timeout: 4000, windowsHide: true, maxBuffer: 1024 * 64 },
      (error, stdout) => {
        if (error) reject(error);
        else resolve(stdout);
      }
    );
  });
}

async function registryAnkiPaths() {
  if (process.platform !== "win32") return [];
  try {
    return await readAnkiPathsFromRegistry(queryRegistryValue);
  } catch {
    return [];
  }
}

async function resolveAnkiPath() {
  const remembered = await storedAnkiPath();
  if (remembered && await pathExists(remembered)) return remembered;
  // What Windows itself records beats guessing at install folders: Anki can be
  // installed per-user, per-machine, or somewhere entirely custom.
  for (const candidate of await registryAnkiPaths()) {
    if (await pathExists(candidate)) return candidate;
  }
  for (const candidate of ankiCandidates()) {
    if (await pathExists(candidate)) return candidate;
  }
  return null;
}

function showMainWindow() {
  return windowLifecycle.show();
}

function showBackgroundCloseNotice() {
  if (closeNoticeShown) return;
  const shown = showNotification({
    title: `${APP_NAME} is still running`,
    body: "Reminders and active study sessions will continue from the system tray.",
    icon: APP_ICON
  });
  if (shown) closeNoticeShown = true;
}

function createTray() {
  if (tray) return;
  const source = nativeImage.createFromPath(APP_ICON);
  const icon = source.isEmpty() ? nativeImage.createEmpty() : source.resize({ width: 18, height: 18 });
  tray = new Tray(icon);
  tray.setToolTip(APP_NAME);
  refreshTrayMenu();
  tray.on("click", showMainWindow);
  tray.on("double-click", showMainWindow);
}

// The tray's menu, rebuilt when the screen guard turns on or off.
function refreshTrayMenu() {
  if (!tray || tray.isDestroyed()) return;
  const source = nativeImage.createFromPath(APP_ICON);
  // The menu's title line carries the 16-pixel icon, as Windows menus do.
  const menuIcon = source.isEmpty() ? undefined : source.resize({ width: 16, height: 16 });
  tray.setContextMenu(Menu.buildFromTemplate(trayMenuTemplate({
    appName: APP_NAME,
    icon: menuIcon,
    busy: notificationHold.on,
    checkForUpdates: () => { if (!notificationHold.on) sendWhenLoaded(showMainWindow()); },
    openAcknowledgements: () => { if (!notificationHold.on) shell.openExternal(ACKNOWLEDGEMENTS_URL).catch(() => {}); },
    quit: () => {
      quitting = true;
      app.quit();
    }
  })));
}

function destroyTray() {
  if (!tray) return;
  tray.destroy();
  tray = null;
}

function createWindow({ show = true } = {}) {
  if (mainWindow && !mainWindow.isDestroyed()) return mainWindow;
  const startView = process.argv.includes("--anki-stats") ? "anki-stats" : "dashboard";
  // Where and how big the learner left the window, fitted to today's screens.
  // The main screen comes first: a place that fits no screen is centred there.
  const primary = screen.getPrimaryDisplay();
  const displays = [primary, ...screen.getAllDisplays().filter((display) => display.id !== primary.id)];
  const placement = windowOptionsFor(readWindowState(WINDOW_STATE_FILE()), displays.map((display) => display.workArea));
  const window = new BrowserWindow({
    show: false,
    ...(placement.x !== undefined ? { x: placement.x, y: placement.y } : {}),
    width: placement.width,
    height: placement.height,
    minWidth: MIN_WINDOW_SIZE.width,
    minHeight: MIN_WINDOW_SIZE.height,
    backgroundColor: windowBackgroundColor(),
    title: APP_NAME,
    icon: APP_ICON,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // No developer tools in the installed app: nothing can be run in its
      // pages, such as the test-only hook that swaps the certificate keys.
      devTools: !app.isPackaged,
    },
  });

  mainWindow = window;
  // Created hidden, then shown maximized or at its size, so it never flashes
  // at the default size first.
  if (placement.maximized) window.maximize();
  if (show) window.show();
  rememberWindowState(window, WINDOW_STATE_FILE());
  attachNavigationGuards(window.webContents, ENTRY_PATH);
  window.loadFile(ENTRY_PATH, { query: { view: startView } });
  window.on("close", (event) => {
    windowLifecycle.close(window, event);
  });
  window.on("closed", () => {
    windowLifecycle.closed(window);
  });
  return window;
}

const windowLifecycle = createWindowLifecycle({
  getWindow: () => mainWindow,
  setWindow: (value) => { mainWindow = value; },
  createWindow,
  isQuitting: () => quitting,
  shouldKeepRunning: keepRunningInTray,
  onQuitFromClose: () => {
    quitting = true;
    setImmediate(() => app.quit());
  },
  onBackgroundClose: showBackgroundCloseNotice
});
const backgroundForwarder = createBackgroundForwarder(() => mainWindow);
const quitApplication = createQuitHandler({
  app,
  setQuitting: (value) => { quitting = value; }
});

function loginItemOptions() {
  return buildLoginItemOptions({
    isPackaged: app.isPackaged,
    execPath: process.execPath,
    appPath: app.getAppPath()
  });
}

function developmentStartupShortcutPath() {
  return startupShortcutPath(process.env.APPDATA || app.getPath("appData"));
}

function developmentStartupStatus() {
  const registered = fsSync.existsSync(developmentStartupShortcutPath());
  return {
    supported: true,
    enabled: registered,
    registered,
    allowedByWindows: true,
    launchItems: registered ? 1 : 0,
    method: "startup-folder"
  };
}

function setDevelopmentStartupEnabled(enabled) {
  const shortcutPath = developmentStartupShortcutPath();
  if (!enabled) {
    fsSync.rmSync(shortcutPath, { force: true });
    return developmentStartupStatus();
  }

  const options = loginItemOptions();
  fsSync.mkdirSync(path.dirname(shortcutPath), { recursive: true });
  const written = shell.writeShortcutLink(
    shortcutPath,
    fsSync.existsSync(shortcutPath) ? "replace" : "create",
    {
      target: options.path,
      cwd: app.getAppPath(),
      args: shortcutArgumentString(options.args),
      description: "Start Skoura silently with Windows",
      icon: APP_ICON,
      iconIndex: 0,
      appUserModelId: "com.skoura.app"
    }
  );
  if (!written || !fsSync.existsSync(shortcutPath)) {
    throw new Error("Windows did not create the Skoura startup shortcut.");
  }
  return developmentStartupStatus();
}

function startupStatus() {
  if (process.platform !== "win32") {
    return { supported: false, enabled: false };
  }
  if (!app.isPackaged) return developmentStartupStatus();
  const options = loginItemOptions();
  const current = app.getLoginItemSettings({
    path: options.path,
    args: options.args
  });
  return interpretLoginItemSettings(current);
}

function setStartupEnabled(enabled) {
  if (process.platform !== "win32") {
    return { supported: false, enabled: false, error: "Startup is currently available on Windows only." };
  }
  if (!app.isPackaged) return setDevelopmentStartupEnabled(Boolean(enabled));
  const options = loginItemOptions();
  app.setLoginItemSettings({
    ...options,
    openAtLogin: Boolean(enabled),
    enabled: Boolean(enabled)
  });
  return startupStatus();
}

function applicationInfo() {
  return {
    name: APP_NAME,
    version: APP_VERSION,
    build: app.isPackaged ? "Installed build" : "Development build",
    packaged: app.isPackaged,
    platform: process.platform,
    release: require("os").release(),
    arch: process.arch,
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node
  };
}

// Windows' feature update and revision ("24H2", 4061), read from the
// registry. Optional: the details say less if it can't be read.
function windowsRegistryDetails() {
  if (process.platform !== "win32") return Promise.resolve({ displayVersion: null, ubr: null });
  return new Promise((resolve) => {
    execFile("reg", ["query", "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion"], { timeout: 3000, windowsHide: true }, (error, stdout) => {
      resolve(error ? { displayVersion: null, ubr: null } : parseWindowsRegistry(stdout));
    });
  });
}

// "Copy details for a bug report": only these values go in (bug-report.js).
async function bugReportDetails(choices) {
  const info = applicationInfo();
  const registry = await windowsRegistryDetails();
  let ankiConnected = false;
  try { ankiConnected = !(await ankiConnectRequest("version")).error; } catch {}
  const window = mainWindow && !mainWindow.isDestroyed() ? mainWindow : null;
  const display = window ? screen.getDisplayMatching(window.getBounds()) : screen.getPrimaryDisplay();
  return bugReportText({
    version: info.version,
    packaged: info.packaged,
    windows: windowsLabel({ platform: info.platform, release: info.release, ...registry }),
    arch: info.arch,
    screen: screenLabel(display, screen.getAllDisplays().length),
    theme: themeLabel(THEMES.includes(choices?.theme) ? choices.theme : "system", nativeTheme.shouldUseDarkColors),
    level: typeof choices?.level === "string" ? choices.level : null,
    ankiConnected
  });
}

async function diagnosticsText() {
  const info = applicationInfo();
  const data = readDataFile();
  const notificationSupported = Notification.isSupported();
  let ankiFound = false;
  let ankiConnect = { available: false };
  let ankiCounts = null;
  try { ankiFound = Boolean(await resolveAnkiPath()); } catch {}
  try {
    const reply = await ankiConnectRequest("version");
    ankiConnect = reply.error
      ? { available: false, reason: reply.error }
      : { available: true, version: reply.result };
  } catch {}
  try { ankiCounts = await ankiStore?.request("counts"); } catch {}
  let studyLogCounts = null;
  try { studyLogCounts = studyLog?.counts() || null; } catch {}
  let startup = { supported: process.platform === "win32", enabled: false };
  try { startup = startupStatus(); } catch {}
  return [
    "Skoura diagnostics",
    `Generated: ${new Date().toISOString()}`,
    `Version: ${info.version} (${info.build})`,
    `Windows: ${info.release} (${info.arch})`,
    `Electron: ${info.electron}`,
    `Theme source: ${nativeTheme.themeSource}`,
    `Keep running in tray: ${keepRunningInTray() ? "on" : "off"}`,
    `Check for updates weekly: ${updateChecker.state().weekly ? "on" : "off"}`,
    `Start with Windows: ${startup.supported ? (startup.enabled ? "on" : "off") : "unsupported"}`,
    `Notifications supported: ${notificationSupported ? "yes" : "no"}`,
    `Anki desktop found: ${ankiFound ? "yes" : "no"}`,
    `AnkiConnect: ${ankiConnect.available ? `API v${ankiConnect.version}` : "not available"}`,
    `Durable data: ${data ? `schema ${data.schema}, ${Object.keys(data.data).length} datasets` : "not yet written"}`,
    `Anki database: ${ankiCounts ? `${ankiCounts.sessions || 0} sessions, ${ankiCounts.reviews || 0} reviews` : "unavailable"}`,
    `Answer log: ${studyLogCounts ? `${studyLogCounts.answers} recent answers, ${studyLogCounts.items} items` : "unavailable"}`,
    "Study content, answers, task titles, notes, deck names, card text, and file-system paths are intentionally excluded."
  ].join("\n");
}

async function removeLocalFile(filePath) {
  try {
    await fs.rm(filePath, { force: true });
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
}

async function clearAllLocalData() {
  // A save that is already writing finishes and a queued one is dropped, so
  // neither can recreate the data file after it is removed. Saving stays
  // paused until the page reloads, or resumes at once if deletion fails.
  await dataFileWriter.pause();
  certificationClient?.forget();
  try {
    if (ankiStore) {
      await ankiStore.request("replace", { history: { sessions: [] } });
    } else {
      // Deletion must still work when the optional database worker could not
      // start. Remove the database and its SQLite journals directly in that case.
      await Promise.all([
        removeLocalFile(ANKI_DATABASE_FILE()),
        removeLocalFile(`${ANKI_DATABASE_FILE()}-wal`),
        removeLocalFile(`${ANKI_DATABASE_FILE()}-shm`)
      ]);
    }
    if (studyLog) {
      studyLog.clear();
    } else {
      await Promise.all([
        removeLocalFile(STUDY_LOG_FILE()),
        removeLocalFile(`${STUDY_LOG_FILE()}-wal`),
        removeLocalFile(`${STUDY_LOG_FILE()}-shm`)
      ]);
    }
    try { setStartupEnabled(false); } catch {}
    // The page's own localStorage.clear() reaches the disk only a few seconds
    // later, so closing Skoura straight after deleting brought every routine,
    // read book and lesson back on the next start. Wipe the
    // browser storage here and write that to disk before reporting success.
    await session.defaultSession.clearStorageData({
      storages: ["localstorage", "sessionstorage", "indexdb", "cachestorage", "serviceworkers", "websql"]
    });
    session.defaultSession.flushStorageData();
    await Promise.all([
      removeLocalFile(DATA_FILE()),
      removeTemporaryFiles(DATA_FILE()),
      removeLocalFile(LEGACY_ANKI_HISTORY_FILE()),
      removeLocalFile(`${LEGACY_ANKI_HISTORY_FILE()}.migrated-backup`),
      removeLocalFile(ANKI_PATH_FILE()),
      removeLocalFile(CERTIFICATION_FILE()),
      removeLocalFile(APP_PREFERENCES_FILE()),
      removeLocalFile(WINDOW_STATE_FILE()),
      removeLocalFile(UPDATE_CHECK_FILE()),
      certificatePrinter.removeAll(),
      autoBackups.removeAll()
    ]);
    // Windows can lay an app's data folder over an older copy (an app started
    // from inside another packaged app writes to a private
    // copy). Removing the file there lets the older one show through, and the
    // page reloaded with all the deleted data. An empty data
    // file covers anything underneath, so the next page starts empty either way.
    if (fsSync.existsSync(DATA_FILE())) {
      const emptied = await writeAtomicJsonFile(DATA_FILE(), {
        schema: DATA_SCHEMA, savedAt: new Date().toISOString(), data: {}
      }, MAX_DATA_BYTES);
      if (!emptied.ok) throw new Error(emptied.error || "The data file could not be emptied.");
    }
  } catch (error) {
    dataFileWriter.resume();
    throw error;
  }
  createTray();
  return { ok: true };
}

function requestAnkiStore(method, payload = {}, timeoutMs = 60000) {
  if (!ankiStore) return Promise.reject(new Error("The Anki history database is unavailable."));
  return ankiStore.request(method, payload, timeoutMs);
}

async function startApplication() {
  // The local interface does not require camera, microphone, geolocation,
  // MIDI, USB, serial, or other Chromium web permissions. Deny them all so a
  // future UI change cannot accidentally expose a new device capability.
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  // The pictures, for the main window's session only (picture-store.js).
  session.defaultSession.protocol.handle(PICTURE_SCHEME, pictureResponder(pictureStore()));

  ankiStore = new AnkiStoreClient({
    databasePath: ANKI_DATABASE_FILE(),
    legacyJsonPath: LEGACY_ANKI_HISTORY_FILE()
  });
  try {
    studyLog = new StudyLog(STUDY_LOG_FILE());
  } catch (error) {
    console.error("The answer log could not be opened; starting Skoura without it.", error);
    studyLog = null;
  }
  // Answers arrive in small batches from the renderer (renderer/answer-log.js).
  // The page's last batch, sent as it closes, uses the one-way channel.
  const addStudyAnswers = (payload) => {
    if (!studyLog) return { ok: false, error: "The answer log is unavailable." };
    try {
      return studyLog.addAnswers(payload?.answers);
    } catch (error) {
      return { ok: false, error: `Answers could not be saved: ${error.message}` };
    }
  };
  handleTrusted("study-log-add", (_event, payload) => addStudyAnswers(payload));
  onTrusted("study-log-add-now", (_event, payload) => { addStudyAnswers(payload); });
  handleTrusted("study-log-answer-times", (_event, payload) => {
    if (!studyLog) return { ok: false, answers: [] };
    try {
      return { ok: true, answers: studyLog.answerTimesBetween(payload?.from, payload?.to) };
    } catch {
      return { ok: false, answers: [] };
    }
  });
  ankiStore.request("initialise", {}, 15000).catch(async (error) => {
    console.error("Anki history could not be initialised; starting Skoura without it.", error);
    await ankiStore.close().catch(() => {});
    ankiStore = null;
  });
  // Match the native window chrome (title bar, menu, dialogs) to the theme the
  // user picked inside the app, not just the OS theme — read before the first
  // window is created so there is no flash of the wrong chrome on launch.
  nativeTheme.themeSource = storedThemeChoice();

  handleTrusted("set-native-theme", (event, theme) => {
    nativeTheme.themeSource = ["system", "light", "dark"].includes(theme) ? theme : "system";
    const window = BrowserWindow.fromWebContents(event.sender);
    if (window && !window.isDestroyed()) window.setBackgroundColor(windowBackgroundColor());
    return { themeSource: nativeTheme.themeSource };
  });

  handleTrusted("show-notification", (_event, message) => {
    return showNotification({
      title: String(message?.title || APP_NAME),
      body: String(message?.body || ""),
      icon: APP_ICON
    });
  });

  // A non-intrusive support check for the reminder health indicator: reports
  // whether the OS can show notifications without actually showing one.
  handleTrusted("notification-status", () => ({ supported: Notification.isSupported() }));

  // Opens a learning resource in the user's real browser. Restricted to
  // http(s) so a stored value can never be coerced into launching a file path,
  // an app protocol, or anything other than a web page.
  // Help & about's Email support and Say hello: only Skoura's own two
  // addresses, so the page can't open a mail app at any other.
  const CONTACT_EMAILS = new Map([["support", "support@skoura.app"], ["hello", "hello@skoura.app"]]);
  handleTrusted("open-contact-email", async (_event, which) => {
    const address = CONTACT_EMAILS.get(String(which));
    if (!address) return { ok: false, error: "That isn't one of Skoura's addresses." };
    try {
      await shell.openExternal(`mailto:${address}`);
      return { ok: true, address };
    } catch {
      return { ok: false, address, error: `No email app opened. The address is ${address}` };
    }
  });

  handleTrusted("open-external", async (_event, rawUrl) => {
    if (!URL.canParse(String(rawUrl))) return { ok: false, error: "That is not a valid link." };
    const href = approvedExternalUrl(rawUrl, ALLOWED_EXTERNAL_HOSTS);
    if (!href) return { ok: false, error: "That website is not an approved Skoura learning resource." };
    await shell.openExternal(href);
    return { ok: true };
  });

  handleTrusted("anki-history-load", async (_event, options) => requestAnkiStore("list", options));
  // The certification exam (certification.js): every call to the service is
  // made here, and its tokens stay here.
  const certificationFile = CERTIFICATION_FILE();
  // A test service on this computer (SKOURA_CERT_URL) and its stand-in for
  // Turnstile are for development only: the installed app always uses
  // Skoura's own service.
  const certificationUrl = serviceUrl(app.isPackaged ? undefined : process.env.SKOURA_CERT_URL);
  const certification = certificationClient = createCertificationClient({
    baseUrl: certificationUrl,
    fetch: (url, init) => net.fetch(url, init),
    randomId: () => crypto.randomBytes(24).toString("base64url"),
    machineId: () => machineDeviceId({ execFileSync: require("child_process").execFileSync, createHmac: crypto.createHmac }),
    store: {
      read: () => {
        try { return JSON.parse(fsSync.readFileSync(certificationFile, "utf8")); } catch { return null; }
      },
      write: (value) => {
        try { fsSync.writeFileSync(certificationFile, JSON.stringify(value), { mode: 0o600 }); } catch (error) { console.error("The certification state could not be saved.", error); }
      }
    },
    // Tests against a service on this computer stand in for Turnstile.
    challenge: (action, baseUrl) => (!app.isPackaged && process.env.SKOURA_CERT_TEST_TURNSTILE && baseUrl.startsWith("http://127.0.0.1")
      ? Promise.resolve(process.env.SKOURA_CERT_TEST_TURNSTILE)
      : openChallengeWindow({ BrowserWindow, parent: mainWindow, baseUrl, action }))
  });
  // Until the exam launches (certification.js, LAUNCHED), nothing here
  // reaches the network: every call answers "disabled".
  const certificationOn = certificationEnabled();
  const whenOn = (call) => (...args) => (certificationOn ? call(...args) : { ok: false, error: "disabled" });
  handleTrusted("certification-local", () => (certificationOn ? { ...certification.local(), enabled: true } : { ok: true, enabled: false }));
  handleTrusted("certification-status", whenOn(() => certification.status()));
  handleTrusted("certification-start", whenOn(() => certification.start()));
  handleTrusted("certification-state", whenOn(() => certification.state()));
  handleTrusted("certification-section-start", whenOn((_event, sectionId) => certification.startSection(String(sectionId))));
  handleTrusted("certification-clips", whenOn((_event, list) => certification.clips(list)));
  handleTrusted("certification-leave", whenOn((_event, n) => certification.leave(Number(n))));
  handleTrusted("certification-hand-in", whenOn((_event, sectionId, answers) => certification.handIn(String(sectionId), answers)));
  handleTrusted("certification-abandon", whenOn(() => certification.abandon()));
  handleTrusted("certification-claim", whenOn((_event, details) => certification.claim(details)));
  handleTrusted("certification-public-keys", whenOn(() => certification.publicKeys()));
  // While a certification sitting's questions or a Kana Test's items are on
  // screen: screenshots and recordings show black, and the copy keys do
  // nothing (exam-shield.js, renderer/screen-guard.js).
  const examShield = createExamShield({ BrowserWindow, onChange: screenGuardChanged });
  handleTrusted("exam-guard", (event, enabled) => examShield.set(BrowserWindow.fromWebContents(event.sender), enabled === true));
  // A certificate as a PDF: the page prints only the certificate (its print
  // styles hide the rest), A4 landscape, to a file the learner chooses.
  handleTrusted("certificate-save-pdf", async (event, id) => {
    const safeId = certificateFileId(id);
    try {
      const parent = BrowserWindow.fromWebContents(event.sender);
      const result = await dialog.showSaveDialog(parent, {
        title: "Save certificate",
        defaultPath: `Skoura certificate ${safeId}.pdf`,
        filters: [{ name: "PDF", extensions: ["pdf"] }]
      });
      if (result.canceled || !result.filePath) return { canceled: true };
      const pdf = await event.sender.printToPDF(CERTIFICATE_PDF_OPTIONS);
      await fs.writeFile(result.filePath, pdf);
      return { ok: true };
    } catch {
      return { ok: false, error: "The PDF couldn’t be saved." };
    }
  });
  handleTrusted("certificate-print", (event, id) => certificatePrinter.print(event.sender, id));

  handleTrusted("reading-library-list", () => readingLibrary.list());
  handleTrusted("reading-library-page", (_event, bookId, page) => readingLibrary.page(bookId, page));
  // A book's narration is made ahead of time, when the books are built, so
  // it plays at once and each speaker keeps their own voice; nothing is said
  // live here.
  handleTrusted("reading-library-audio", (_event, bookId, page, preferredVoice) =>
    readingLibrary.audio(bookId, page, preferredVoice === "male" ? "male" : "female"));
  handleTrusted("reading-library-save-epub", async (event, bookId) => {
    try {
      const book = await readingLibrary.epub(bookId);
      if (!book) return { error: "The EPUB file is unavailable." };
      const parent = BrowserWindow.fromWebContents(event.sender);
      const filename = book.title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_");
      const result = await dialog.showSaveDialog(parent, {
        title: "Save EPUB",
        defaultPath: `${filename}.epub`,
        filters: [{ name: "EPUB book", extensions: ["epub"] }]
      });
      if (result.canceled || !result.filePath) return { canceled: true };
      await fs.writeFile(result.filePath, book.contents);
      return { ok: true };
    } catch {
      return { error: "Couldn’t save the EPUB." };
    }
  });
  handleTrusted("anki-history-session", async (_event, id) => requestAnkiStore("session", { id }));
  handleTrusted("anki-history-upsert", async (_event, session, nameNewSession) =>
    requestAnkiStore("upsert", { session, nameNewSession }));
  handleTrusted("anki-history-rename", async (_event, value) => requestAnkiStore("rename", value));
  handleTrusted("anki-history-delete", async (_event, id) => requestAnkiStore("delete", { id }));
  handleTrusted("anki-history-analysis", async () => requestAnkiStore("analysis"));
  handleTrusted("anki-history-export", async () => requestAnkiStore("export"));
  // Backward-compatible bulk replacement is reserved for backup restore and
  // one-time local-storage migration. Normal captures use per-session upserts.
  handleTrusted("anki-history-save", async (_event, value) => requestAnkiStore("replace", { history: value }));

  handleTrusted("activity-state", async () => ({
    idleSeconds: powerMonitor.getSystemIdleTime(),
    windowVisible: Boolean(mainWindow?.isVisible()),
    windowFocused: Boolean(mainWindow?.isFocused())
  }));

  onTrusted("request-background-close", (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (window && !window.isDestroyed()) window.close();
  });

  handleTrusted("quit-app", quitApplication);

  handleTrusted("startup-settings-get", async () => startupStatus());
  handleTrusted("startup-settings-set", async (_event, enabled) => {
    try {
      return setStartupEnabled(Boolean(enabled));
    } catch (error) {
      let enabledNow = false;
      try {
        enabledNow = startupStatus().enabled;
      } catch {}
      return {
        supported: process.platform === "win32",
        enabled: enabledNow,
        error: `Windows startup could not be updated: ${error.message}`
      };
    }
  });

  handleTrusted("background-settings-get", async () => currentAppPreferences());
  handleTrusted("background-settings-set", async (_event, enabled) => {
    try {
      const preferences = writeAppPreferences(APP_PREFERENCES_FILE(), {
        ...currentAppPreferences(),
        keepRunningInTray: Boolean(enabled)
      });
      if (preferences.keepRunningInTray) createTray();
      else destroyTray();
      return { ok: true, ...preferences };
    } catch (error) {
      return { ok: false, ...currentAppPreferences(), error: `Background preference could not be saved: ${error.message}` };
    }
  });

  handleTrusted("open-local-data-folder", async () => {
    try {
      await fs.mkdir(app.getPath("userData"), { recursive: true });
      const error = await shell.openPath(app.getPath("userData"));
      return error ? { ok: false, error } : { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  });

  handleTrusted("application-info", async () => applicationInfo());

  // Check for updates. Only these three reach the update check, and only the
  // main process talks to GitHub.
  handleTrusted("update-check", () => updateChecker.check());
  handleTrusted("update-settings-get", () => updateChecker.state());
  handleTrusted("update-settings-set", async (_event, enabled) => {
    const result = updateChecker.setWeekly(enabled === true);
    // Switching it on counts as the go-ahead for a first check now.
    if (result.ok && result.weekly) updateChecker.weeklyTick().catch(() => {});
    return result;
  });

  const legalFiles = new Map([
    ["privacy", path.resolve(__dirname, "../../docs/PRIVACY.md")],
    ["terms", path.resolve(__dirname, "../../docs/TERMS.md")],
    ["license", path.resolve(__dirname, "../../LICENSE")],
    ["licenses", path.resolve(__dirname, "../../docs/THIRD_PARTY_NOTICES.md")],
    ["certificate-terms", path.resolve(__dirname, "../../docs/CERTIFICATE-TERMS.md")],
    ["certificate-privacy", path.resolve(__dirname, "../../docs/CERTIFICATE-PRIVACY.md")]
  ]);

  handleTrusted("legal-document", async (_event, name) => {
    const filename = legalFiles.get(name);
    if (!filename) return { ok: false, error: "Unknown legal document." };
    try {
      return { ok: true, contents: await fs.readFile(filename, "utf8") };
    } catch (error) {
      return { ok: false, error: `Could not read that legal document: ${error.message}` };
    }
  });

  handleTrusted("open-legal-link", async (_event, rawUrl) => {
    const url = legalHrefFor(rawUrl);
    if (!url) return { ok: false, error: "That is not a valid source link." };
    try {
      const notices = await fs.readFile(legalFiles.get("licenses"), "utf8");
      if (!referencedUrls(notices).has(url)) return { ok: false, error: "That link is not listed in the bundled notices." };
      await shell.openExternal(url);
      return { ok: true };
    } catch {
      return { ok: false, error: "The source link could not be opened." };
    }
  });

  // The page passes only its theme choice and level; the rest is read here.
  handleTrusted("bug-report-details", async (_event, choices) => {
    try {
      return { ok: true, text: await bugReportDetails(choices) };
    } catch {
      return { ok: false, error: "The details couldn't be gathered." };
    }
  });
  handleTrusted("diagnostics-copy", async () => {
    const text = await diagnosticsText();
    clipboard.writeText(text);
    return { ok: true, text };
  });
  handleTrusted("copy-text", async (_event, value) => {
    // Nothing is copied while the screen guard is on (the certification exam
    // or the Kana Test), even by the app's own code.
    if (examShield.active) return { ok: false, error: "Nothing can be copied during the test." };
    const text = String(value || "").slice(0, 64 * 1024);
    clipboard.writeText(text);
    return { ok: true, characters: text.length };
  });

  handleTrusted("clear-local-data", async () => {
    try {
      return await clearAllLocalData();
    } catch (error) {
      return { ok: false, error: `Local data could not be deleted: ${error.message}` };
    }
  });

  handleTrusted("export-backup", async (event, contents) => {
    const parent = BrowserWindow.fromWebContents(event.sender);
    const stamp = new Date().toISOString().slice(0, 10);
    const result = await dialog.showSaveDialog(parent, {
      title: "Save study backup",
      defaultPath: `japanese-study-desk-backup-${stamp}.json`,
      filters: [{ name: "JSON backup", extensions: ["json"] }]
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    try {
      await fs.writeFile(result.filePath, String(contents), "utf8");
      return { ok: true, filePath: result.filePath };
    } catch (error) {
      return { error: `Could not write that file: ${error.message}` };
    }
  });

  handleTrusted("import-backup", async (event) => {
    const parent = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(parent, {
      title: "Choose a study backup",
      properties: ["openFile"],
      filters: [{ name: "JSON backup", extensions: ["json"] }]
    });
    const filePath = result.filePaths?.[0];
    if (result.canceled || !filePath) return { canceled: true };
    try {
      const stats = await fs.stat(filePath);
      if (stats.size > MAX_BACKUP_BYTES) {
        return { error: "That file is too large to be a study backup." };
      }
      return { ok: true, filePath, contents: await fs.readFile(filePath, "utf8") };
    } catch (error) {
      return { error: `Could not read that file: ${error.message}` };
    }
  });

  handleTrusted("anki-status", async () => {
    const found = await resolveAnkiPath();
    return { found: Boolean(found), path: found };
  });

  // Takes no arguments on purpose — see the note on ankiPathStore above.
  handleTrusted("anki-launch", async () => {
    const target = await resolveAnkiPath();
    if (!target) return { found: false };
    const failure = await shell.openPath(target);
    if (failure) return { found: true, launched: false, path: target, error: failure };
    return { found: true, launched: true, path: target };
  });

  // Written atomically: a half-written file after a power cut would be worse
  // than no file at all. Queued through dataFileWriter so saves never overlap.
  handleTrusted("store-persist", async (_event, payload) => {
    if (!payload || typeof payload !== "object" || !payload.data || typeof payload.data !== "object") {
      return { ok: false, error: "nothing to write" };
    }
    const record = {
      schema: DATA_SCHEMA,
      savedAt: new Date().toISOString(),
      data: {}
    };
    // Only plain string values, keyed by string — this mirrors local storage.
    Object.entries(payload.data).forEach(([key, value]) => {
      if (typeof key === "string" && typeof value === "string") record.data[key] = value;
    });
    return dataFileWriter.write(record);
  });

  // Settings → Data & backup → Restore an automatic backup.
  handleTrusted("auto-backups-list", async () => {
    try {
      return { ok: true, backups: await autoBackups.list() };
    } catch (error) {
      return { ok: false, error: `The automatic backups could not be read: ${error.message}` };
    }
  });
  handleTrusted("auto-backup-read", async (_event, date) => autoBackups.read(date));

  handleTrusted("anki-connect-probe", async () => {
    const reply = await ankiConnectRequest("version");
    if (reply.error) return { available: false, reason: reply.error };
    return { available: true, version: reply.result };
  });


  // Speech. The page sends only a line of text and a speed; the engine's
  // address never leaves the main process.
  handleTrusted("voice-status", async () => voicevox.status());
  handleTrusted("voice-prepare", async (_event, voice) => voicevox.prepare(typeof voice === "string" ? voice : undefined));
  handleTrusted("voice-preload", async (_event, request) => voicevox.preload(request?.lines, { speed: request?.speed, voice: request?.voice }));
  handleTrusted("voice-synthesize", async (_event, request) => {
    const result = await voicevox.synthesize(request?.text, { speed: request?.speed, voice: request?.voice });
    return result.ok
      ? { ok: true, audio: new Uint8Array(result.audio) }
      : { ok: false, error: result.error, unavailable: Boolean(result.unavailable) };
  });

  handleTrusted("anki-connect-session-reviews", async (_event, range) => {
    const endedAt = Math.min(Date.now() + 2000, Number(range?.endedAt) || Date.now());
    const startedAt = Number(range?.startedAt);
    if (!Number.isFinite(startedAt) || startedAt <= 0 || startedAt > endedAt) {
      return { available: false, reason: "Invalid session time range." };
    }
    return ankiSessionReviews(startedAt, endedAt);
  });

  handleTrusted("anki-connect-session-unique-cards", async (_event, range) => {
    const endedAt = Math.min(Date.now() + 2000, Number(range?.endedAt) || Date.now());
    const startedAt = Number(range?.startedAt);
    if (!Number.isFinite(startedAt) || startedAt <= 0 || startedAt > endedAt) {
      return { available: false, reason: "Invalid session time range." };
    }
    return ankiUniqueCardsReviewed(startedAt, endedAt, { newWords: range?.newWords === true });
  });

  handleTrusted("anki-locate", async (event) => {
    const parent = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(parent, {
      title: "Locate the Anki application",
      properties: ["openFile"],
      filters: process.platform === "win32"
        ? [{ name: "Programs", extensions: ["exe"] }]
        : [{ name: "Applications", extensions: ["app", ""] }]
    });
    const chosen = result.filePaths?.[0];
    if (result.canceled || !chosen) return { canceled: true };
    try {
      await fs.writeFile(ankiPathStore(), JSON.stringify({ path: chosen }, null, 2), "utf8");
      return { ok: true, path: chosen };
    } catch (error) {
      return { error: `Could not remember that location: ${error.message}` };
    }
  });

  // Nothing is saving yet, so leftovers from a crash mid-save can go safely.
  await removeTemporaryFiles(DATA_FILE());
  if (keepRunningInTray()) createTray();
  createWindow({ show: !(startHidden && keepRunningInTray()) });
  reminderTick = setInterval(backgroundForwarder.tick, 15000);
  powerMonitor.on("suspend", backgroundForwarder.suspend);
  powerMonitor.on("resume", backgroundForwarder.resume);
  // The weekly update check, if switched on: a minute after starting, then
  // every 6 hours (it asks GitHub at most once a week). Off, it does nothing.
  const weeklyUpdateTick = () => { updateChecker.weeklyTick().catch(() => {}); };
  setTimeout(weeklyUpdateTick, 60 * 1000).unref?.();
  setInterval(weeklyUpdateTick, 6 * 60 * 60 * 1000).unref?.();
  app.on("activate", () => {
    showMainWindow();
  });
}

const gracefulBeforeQuit = createGracefulBeforeQuit({
  setQuitting: (value) => { quitting = value; },
  stopBackgroundWork: () => {
    if (reminderTick) clearInterval(reminderTick);
    reminderTick = null;
    voicevox.stop();
  },
  closeResources: async () => {
    // Chromium writes local storage to disk a few seconds after a change.
    // Write it now, so a save made just before quitting is not lost.
    try { session.defaultSession.flushStorageData(); } catch {}
    const log = studyLog;
    studyLog = null;
    log?.close();
    const store = ankiStore;
    ankiStore = null;
    if (store) await store.close();
  },
  finishQuit: () => app.quit()
});

if (!singleInstance) {
  // Skoura is already running. Electron has passed this launch to that
  // instance (see "second-instance" below), which shows its window. This
  // process quits without doing any startup work: no Anki database worker,
  // tray icon, window or IPC handlers. Electron still emits "ready" after a
  // quit requested this early, which is why startup only ever runs from the
  // branch below rather than relying on app.quit() to stop it.
  app.quit();
} else {
  // Registered before startApplication rather than inside it: the preload
  // script asks for this before the page runs, so the handler has to exist.
  onTrusted("store-hydrate-sync", restoreDurableData);
  // The pictures this install has: the bundle's (installed app) or the
  // git-ignored folder's (development), so it may be empty.
  onTrusted("picture-files-sync", (event) => {
    event.returnValue = pictureStore().files();
  });

  app.on("second-instance", (_event, _argv, _workingDirectory, additionalData) => {
    if (additionalData?.showWindow === false) return;
    showMainWindow();
  });
  app.on("before-quit", gracefulBeforeQuit);
  // However Skoura ends, the voice engine doesn't outlive it.
  process.on("exit", () => voicevox.stop());

  app.on("window-all-closed", () => {
    // Background mode deliberately keeps the process alive. When the learner
    // turns it off, losing the final window must never leave a hidden process.
    if (!keepRunningInTray()) {
      quitting = true;
      app.quit();
    }
  });

  app.whenReady().then(startApplication);
}

module.exports = {
  ankiConnectRequest,
  ankiSessionReviews,
  ankiUniqueCardsReviewed,
  cardMediaReferences,
  startupStatus,
  setStartupEnabled
};
