// The installed app (a release build) has no menu and no developer keys.
//
// Electron gives every app a default menu (File, Edit, View, Window), hidden
// behind the Alt key in Skoura's window, with Reload, Force reload and
// Toggle developer tools, and their keys. None of that belongs in the
// installed app: Ctrl+R in the middle of an exam would reload the page. So a
// release build has no application menu at all, and these keys are
// swallowed in every window before the page or Chromium sees them. Only full
// screen (F11) is kept. Typing shortcuts in text fields (copy, paste, undo,
// select all) are the page's own and still work.
//
// Development runs and the tests keep Electron's menu (main.js calls this
// only when app.isPackaged).
"use strict";

// "fullscreen" for F11, "block" for a reload or developer key, else null.
function releaseKeyAction(input) {
  if (!input || input.type !== "keyDown") return null;
  const key = String(input.key || "").toLowerCase();
  const control = Boolean(input.control || input.meta);
  if (key === "f11") return control || input.alt ? "block" : "fullscreen";
  // Reload and force reload: F5 with any keys, Ctrl+R, Ctrl+Shift+R.
  if (key === "f5" || (control && key === "r")) return "block";
  // Developer tools: F12, Ctrl+Shift+I, J or C.
  if (key === "f12" || (control && input.shift && ["i", "j", "c"].includes(key))) return "block";
  return null;
}

function useReleaseKeys({ app, Menu, BrowserWindow }) {
  Menu.setApplicationMenu(null);
  app.on("web-contents-created", (_event, contents) => {
    contents.on("before-input-event", (event, input) => {
      const action = releaseKeyAction(input);
      if (!action) return;
      event.preventDefault();
      if (action !== "fullscreen") return;
      const window = BrowserWindow.fromWebContents(contents);
      if (window && !window.isDestroyed() && window.isFullScreenable()) window.setFullScreen(!window.isFullScreen());
    });
  });
}

module.exports = { releaseKeyAction, useReleaseKeys };
