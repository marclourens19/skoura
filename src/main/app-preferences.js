"use strict";

const fs = require("fs");
const path = require("path");

const DEFAULT_APP_PREFERENCES = Object.freeze({
  keepRunningInTray: true
});

function normaliseAppPreferences(value) {
  return {
    keepRunningInTray: value?.keepRunningInTray !== false
  };
}

function readAppPreferences(filePath, io = fs) {
  try {
    const value = JSON.parse(io.readFileSync(filePath, "utf8"));
    return normaliseAppPreferences(value);
  } catch {
    return { ...DEFAULT_APP_PREFERENCES };
  }
}

function writeAppPreferences(filePath, value, io = fs) {
  const preferences = normaliseAppPreferences(value);
  const temporary = `${filePath}.tmp`;
  io.mkdirSync(path.dirname(filePath), { recursive: true });
  io.writeFileSync(temporary, JSON.stringify(preferences, null, 2), "utf8");
  io.renameSync(temporary, filePath);
  return preferences;
}

module.exports = {
  DEFAULT_APP_PREFERENCES,
  normaliseAppPreferences,
  readAppPreferences,
  writeAppPreferences
};
