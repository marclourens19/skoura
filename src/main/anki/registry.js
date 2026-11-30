"use strict";

// Windows records where Anki actually lives, which is more reliable than
// guessing at install folders: Anki can be installed per-user, per-machine, or
// to a custom directory, and the MSI package leaves InstallLocation empty.
//
// Two registry sources are consulted, in order of directness:
//   1. "App Paths" — the canonical "where is this executable" record. Its
//      default value is the full path with no arguments.
//   2. The file-association open commands for Anki's own file types. Their
//      default value is a command line: "C:\...\Anki.exe" "%1"
//
// Only fixed key names are ever queried, so there is no command-injection
// surface here, and every resolved path is still checked against the disk
// before it is used.
const ANKI_REGISTRY_SOURCES = [
  { key: "HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\anki.exe", kind: "path" },
  { key: "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\anki.exe", kind: "path" },
  { key: "HKCU\\SOFTWARE\\Classes\\net.ankiweb.anki.apkg\\shell\\open\\command", kind: "command" },
  { key: "HKCU\\SOFTWARE\\Classes\\net.ankiweb.anki.colpkg\\shell\\open\\command", kind: "command" },
  { key: "HKCU\\SOFTWARE\\Classes\\net.ankiweb.anki.ankiaddon\\shell\\open\\command", kind: "command" },
  { key: "HKLM\\SOFTWARE\\Classes\\net.ankiweb.anki.apkg\\shell\\open\\command", kind: "command" },
  { key: "HKLM\\SOFTWARE\\Classes\\net.ankiweb.anki.colpkg\\shell\\open\\command", kind: "command" }
];

// REG_EXPAND_SZ values keep their %VAR% placeholders verbatim, so expand them
// the way the shell would. An unknown variable leaves the text untouched
// rather than collapsing to an empty string and producing a bogus path.
function expandEnvironment(value, env = process.env) {
  return String(value || "").replace(/%([^%]+)%/g, (whole, name) => {
    const match = Object.keys(env).find((key) => key.toLowerCase() === String(name).toLowerCase());
    return match && env[match] ? env[match] : whole;
  });
}

// `reg query <key> /ve` prints a blank line, the key path, then the value row:
//     (Default)    REG_SZ    "C:\Path\Anki.exe" "%1"
function parseRegistryValue(stdout) {
  const lines = String(stdout || "").split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/\s(REG_SZ|REG_EXPAND_SZ)\s+(.*)$/);
    if (match) {
      const value = match[2].trim();
      if (value) return { type: match[1], value };
    }
  }
  return null;
}

// A shell command line may be a quoted path followed by arguments, or a bare
// unquoted path. Arguments such as "%1" must never end up in the exe path.
function executableFromCommand(value) {
  const text = String(value || "").trim();
  if (!text) return null;
  if (text.startsWith("\"")) {
    const end = text.indexOf("\"", 1);
    if (end <= 1) return null;
    return text.slice(1, end).trim() || null;
  }
  // Unquoted: everything up to the first argument-looking token.
  const withoutArgs = text.split(/\s+(?=[-/%])/)[0];
  return withoutArgs.trim() || null;
}

function pathFromRegistryOutput(stdout, kind, env = process.env) {
  const parsed = parseRegistryValue(stdout);
  if (!parsed) return null;
  const expanded = parsed.type === "REG_EXPAND_SZ"
    ? expandEnvironment(parsed.value, env)
    : parsed.value;
  const candidate = kind === "command"
    ? executableFromCommand(expanded)
    : executableFromCommand(expanded); // App Paths may also be quoted
  if (!candidate) return null;
  // Only ever accept something that looks like the Anki executable itself.
  return /anki\.exe$/i.test(candidate) ? candidate : null;
}

// `runQuery(key)` resolves to the command's stdout, or rejects/returns null when
// the key does not exist. Injected so the parsing can be tested without
// spawning a process, and so non-Windows platforms can skip it entirely.
async function readAnkiPathsFromRegistry(runQuery, env = process.env) {
  const found = [];
  for (const source of ANKI_REGISTRY_SOURCES) {
    let stdout = null;
    try {
      stdout = await runQuery(source.key);
    } catch {
      continue;
    }
    if (!stdout) continue;
    const candidate = pathFromRegistryOutput(stdout, source.kind, env);
    if (candidate && !found.includes(candidate)) found.push(candidate);
  }
  return found;
}

module.exports = {
  ANKI_REGISTRY_SOURCES,
  expandEnvironment,
  parseRegistryValue,
  executableFromCommand,
  pathFromRegistryOutput,
  readAnkiPathsFromRegistry
};
