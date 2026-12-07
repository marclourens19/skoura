"use strict";

// The system tray's menu, laid out like other Windows apps' (Discord's):
//
//   [icon] Skoura              (a title, greyed out)
//   ─────────────
//   Check for Updates…
//   Acknowledgements
//   ─────────────
//   Quit Skoura
//
// Clicking the tray icon opens Skoura's window. Check for Updates… opens the
// window and asks the page to check: the page shows Skoura's own dialog and
// asks GitHub through the same check as Settings > Help & about
// (update-check.js), only because the learner chose it. Acknowledgements
// opens skoura.app's page that thanks everything Skoura is built on.
//
// While an exam sitting or a Kana Test is on screen (busy), Check for
// Updates… and Acknowledgements are greyed out: opening the tray menu
// already counts as leaving Skoura, and nothing in it should invite more.

const ACKNOWLEDGEMENTS_URL = "https://skoura.app/acknowledgements";
const UPDATE_CHECK_CHANNEL = "tray-update-check";

function trayMenuTemplate({ appName, icon, busy = false, checkForUpdates, openAcknowledgements, quit }) {
  return [
    { label: appName, icon, enabled: false },
    { type: "separator" },
    { label: "Check for Updates…", click: checkForUpdates, enabled: !busy },
    { label: "Acknowledgements", click: openAcknowledgements, enabled: !busy },
    { type: "separator" },
    { label: `Quit ${appName}`, click: quit }
  ];
}

// Tells the page to start the check, once it has loaded (a window the tray
// has just made is still loading).
function sendWhenLoaded(window, channel = UPDATE_CHECK_CHANNEL) {
  if (!window || window.isDestroyed()) return false;
  const send = () => {
    if (!window.isDestroyed()) window.webContents.send(channel);
  };
  if (window.webContents.isLoading()) window.webContents.once("did-finish-load", send);
  else send();
  return true;
}

module.exports = { ACKNOWLEDGEMENTS_URL, UPDATE_CHECK_CHANNEL, trayMenuTemplate, sendWhenLoaded };
