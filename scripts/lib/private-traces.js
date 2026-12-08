"use strict";

// What must never ship in Skoura's own code or docs: pointers to private
// planning files, development-session notes, names of the tools used to
// write the code, notes about one person's choices, and private paths (the
// old contact address has its own test, contact-unit.js).
// tests/source-audit.js checks src/ with it, and
// scripts/verify-installer.js checks the text files inside app.asar.

const RULES = Object.freeze([
  ["a private plan file", /\b[a-z]+-plan\//i],
  ["a private notes file", /\bnotes\/[A-Za-z0-9._-]+/],
  ["a hand-off note", /\bHANDOFF[-_A-Z0-9]*\.md\b/],
  ["a tool name", /\b(?:claude|anthropic|chatgpt|openai|codex|copilot)\b/i],
  ["a session note", /\brelease (?:session|step) \d+|\(\s*(?:[a-z ]+,\s*)?sessions? \d+(?:\s*(?:to|-|–)\s*\d+)?\s*\)|\bsessions? \d+(?:\s*(?:to|-|–)\s*\d+)?\s*[),;]/i],
  ["a note about one person's choice", /\bthe user(?:'s)? (?:rule|choice|chose|asked|listened|wanted|picked|decided|approved|said)\b|\(the user'?s?\b|\buser's choice\b/i],
  ["a private path", /[A-Za-z]:[\\/]+Users[\\/]+|\/Users\/[A-Za-z]|\bOneDrive\b|\bAppData[\\/]/i]
]);

// Every match in one text, as { rule, line, text }.
function findPrivateTraces(text) {
  const found = [];
  String(text).split(/\r?\n/).forEach((line, index) => {
    for (const [rule, pattern] of RULES) {
      const match = pattern.exec(line);
      if (match) found.push({ rule, line: index + 1, text: line.trim().slice(0, 140) });
    }
  });
  return found;
}

// The text files whose contents are checked (by extension).
const TEXT_FILE = /\.(?:js|cjs|mjs|html|css|json|md|txt|svg)$/i;

module.exports = { RULES, TEXT_FILE, findPrivateTraces };
