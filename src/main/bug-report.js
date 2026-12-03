"use strict";

// "Copy details for a bug report" (Settings > Help & about).
//
// A short, fixed list of technical facts that helps reproduce a problem:
// Skoura's version, Windows' version and build, the processor type, the
// screen's size and scale, the theme, the level and whether Anki is
// connected. It takes only those values, so nothing else can end up in it:
// no study data, names, notes, deck names or file paths. Settings shows the
// text first and copies exactly that; Skoura never sends it anywhere.

const THEMES = ["system", "light", "dark"];
const LEVEL = /^N[1-5]$/;

// `reg query` of HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion →
// the feature update ("24H2") and the update revision (UBR).
function parseWindowsRegistry(output) {
  const value = (name) => new RegExp(`^\\s*${name}\\s+REG_\\w+\\s+(.+?)\\s*$`, "mi").exec(String(output || ""))?.[1];
  const displayVersion = value("DisplayVersion");
  const ubr = value("UBR");
  return {
    displayVersion: /^\d{2}H[12]$/.test(displayVersion || "") ? displayVersion : null,
    ubr: /^0x[0-9a-f]{1,8}$/i.test(ubr || "") ? Number.parseInt(ubr, 16) : null
  };
}

// os.release() "10.0.26100" → "Windows 11 24H2, build 26100.4061".
function windowsLabel({ platform = "win32", release, displayVersion = null, ubr = null }) {
  if (platform !== "win32") return `${platform} ${release}`;
  const match = /^10\.0\.(\d+)/.exec(String(release || ""));
  if (!match) return `Windows ${release || "unknown"}`;
  const build = Number(match[1]);
  const name = build >= 22000 ? "Windows 11" : "Windows 10";
  const feature = /^\d{2}H[12]$/.test(displayVersion || "") ? ` ${displayVersion}` : "";
  const revision = Number.isInteger(ubr) && ubr >= 0 ? `.${ubr}` : "";
  return `${name}${feature}, build ${build}${revision}`;
}

// The screen Skoura's window is on, in real pixels, with Windows' scale.
function screenLabel(display, count = 1) {
  const given = Number(display?.scaleFactor);
  const scale = Number.isFinite(given) && given > 0 ? given : 1;
  const width = Math.round((Number(display?.size?.width) || 0) * scale);
  const height = Math.round((Number(display?.size?.height) || 0) * scale);
  if (!width || !height) return "unknown";
  const others = count > 1 ? ` (one of ${count} screens)` : "";
  return `${width} × ${height} at ${Math.round(scale * 100)}%${others}`;
}

function themeLabel(choice, systemIsDark) {
  const theme = THEMES.includes(choice) ? choice : "system";
  if (theme === "system") return `Match Windows (${systemIsDark ? "dark" : "light"})`;
  return theme === "dark" ? "Dark" : "Light";
}

function bugReportText({ version, packaged, windows, arch, screen, theme, level, ankiConnected }) {
  return [
    "Skoura details for a bug report",
    `Skoura: ${version} (${packaged ? "installed" : "development build"})`,
    `Windows: ${windows} (${arch})`,
    `Screen: ${screen}`,
    `Theme: ${theme}`,
    `Level: ${typeof level === "string" && LEVEL.test(level) ? level : "unknown"}`,
    `Anki: ${ankiConnected ? "connected" : "not connected"}`
  ].join("\n");
}

module.exports = { THEMES, parseWindowsRegistry, windowsLabel, screenLabel, themeLabel, bugReportText };
