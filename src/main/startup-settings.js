"use strict";

const path = require("path");

const HIDDEN_LAUNCH_ARG = "--hidden";
const STARTUP_ITEM_NAME = "Skoura";
const STARTUP_SHORTCUT_NAME = `${STARTUP_ITEM_NAME}.lnk`;

function shouldStartHidden(argv = []) {
  return Array.isArray(argv) && argv.includes(HIDDEN_LAUNCH_ARG);
}

function buildLoginItemOptions({ isPackaged, execPath, appPath }) {
  const args = isPackaged
    ? [HIDDEN_LAUNCH_ARG]
    : [path.resolve(appPath), HIDDEN_LAUNCH_ARG];
  return {
    name: STARTUP_ITEM_NAME,
    path: execPath,
    args
  };
}

function startupShortcutPath(appDataPath) {
  return path.join(
    path.resolve(appDataPath),
    "Microsoft",
    "Windows",
    "Start Menu",
    "Programs",
    "Startup",
    STARTUP_SHORTCUT_NAME
  );
}

// ShortcutDetails accepts one command-line string instead of an argument
// array. Quote values using Windows command-line rules so development paths
// containing spaces still launch the intended project.
function quoteWindowsArgument(value) {
  const text = String(value ?? "");
  if (!text) return '""';
  if (!/[\s"]/u.test(text)) return text;
  const escaped = text
    .replace(/(\\*)"/g, "$1$1\\\"")
    .replace(/(\\+)$/g, "$1$1");
  return `"${escaped}"`;
}

function shortcutArgumentString(args = []) {
  return args.map(quoteWindowsArgument).join(" ");
}

function interpretLoginItemSettings(current = {}) {
  const registered = Boolean(current.openAtLogin);
  const allowedByWindows = current.executableWillLaunchAtLogin !== false;
  return {
    supported: true,
    enabled: registered && allowedByWindows,
    registered,
    allowedByWindows,
    launchItems: Array.isArray(current.launchItems) ? current.launchItems.length : 0
  };
}

module.exports = {
  HIDDEN_LAUNCH_ARG,
  STARTUP_ITEM_NAME,
  STARTUP_SHORTCUT_NAME,
  shouldStartHidden,
  buildLoginItemOptions,
  startupShortcutPath,
  quoteWindowsArgument,
  shortcutArgumentString,
  interpretLoginItemSettings
};
