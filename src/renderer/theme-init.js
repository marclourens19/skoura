// Applied before the stylesheets finish loading so the window never flashes
// the wrong theme on launch. Kept out of index.html's inline <script> so the
// page's CSP can require script-src 'self' without 'unsafe-inline'.
try {
  const saved = JSON.parse(localStorage.getItem("kana-game-settings-v2"));
  if (saved?.theme && saved.theme !== "system") {
    document.documentElement.dataset.theme = saved.theme;
  }
  // The folded sidebar is laid out from the first frame, so launch never
  // animates it closed. navigation-controller.js owns it after this.
  if (saved?.sidebarCollapsed === true) {
    document.documentElement.dataset.sidebar = "collapsed";
  }
} catch {}
