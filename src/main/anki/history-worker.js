"use strict";

const { parentPort, workerData } = require("worker_threads");
const { AnkiDatabase } = require("./database");
const { analyzeAnkiPerformance } = require("../../shared/anki-analysis");

const LIFETIME_ANALYSIS_CACHE_KEY = "lifetime-analysis-v5";
const database = new AnkiDatabase(workerData.databasePath);
const migration = database.migrateLegacyJson(workerData.legacyJsonPath);

function encode(value) {
  if (value instanceof Set) return { __skouraType: "Set", values: [...value].map(encode) };
  if (value instanceof Map) return { __skouraType: "Map", entries: [...value.entries()].map(([key, item]) => [key, encode(item)]) };
  if (Array.isArray(value)) return value.map(encode);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encode(item)]));
  }
  return value;
}

function decode(value) {
  if (Array.isArray(value)) return value.map(decode);
  if (!value || typeof value !== "object") return value;
  if (value.__skouraType === "Set") return new Set((value.values || []).map(decode));
  if (value.__skouraType === "Map") return new Map((value.entries || []).map(([key, item]) => [key, decode(item)]));
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decode(item)]));
}

function compactAnalysis(result) {
  return {
    ...result,
    trackedSessions: result.trackedSessions.map((session) => ({
      id: session.id,
      title: session.title,
      dateKey: session.dateKey,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      tracked: session.tracked,
      attempts: session.attempts,
      uniqueCards: session.uniqueCards
    })),
    encounterCount: result.encounters.length,
    dailyEncounterCount: result.dailyEncounters.length,
    encounters: [],
    dailyEncounters: []
  };
}

function lifetimeAnalysis() {
  const dataVersion = database.dataVersion();
  const cached = database.getCachedSummary(LIFETIME_ANALYSIS_CACHE_KEY, dataVersion);
  if (cached) return { analysis: decode(cached), dataVersion, cached: true };
  const history = database.exportHistory();
  const analysis = compactAnalysis(analyzeAnkiPerformance(history.sessions));
  const encoded = encode(analysis);
  database.setCachedSummary(LIFETIME_ANALYSIS_CACHE_KEY, dataVersion, encoded);
  database.replaceWeaknessState(dataVersion, analysis.rankedCards.map((card) => ({
    ...card,
    troubleDates: [...card.troubleDates]
  })));
  return { analysis, dataVersion, cached: false };
}

const methods = {
  initialise: () => ({ migration, ...database.listSessions({ limit: 1 }), counts: database.tableCounts() }),
  list: (payload) => database.listSessions(payload),
  session: ({ id }) => database.getSession(id),
  upsert: ({ session, nameNewSession }) => database.upsertSession(session, nameNewSession === true),
  replace: ({ history }) => database.replaceHistory(history),
  rename: ({ id, title }) => database.renameSession(id, title),
  delete: ({ id }) => database.deleteSession(id),
  export: () => database.exportHistory(),
  analysis: () => lifetimeAnalysis(),
  counts: () => database.tableCounts(),
  shutdown: () => {
    database.close();
    return { ok: true };
  }
};

parentPort.on("message", ({ id, method, payload }) => {
  try {
    if (!methods[method]) throw new Error(`Unknown Anki database operation: ${method}`);
    const result = methods[method](payload || {});
    parentPort.postMessage({ id, result });
    if (method === "shutdown") parentPort.close();
  } catch (error) {
    parentPort.postMessage({ id, error: error?.stack || String(error) });
  }
});

parentPort.on("close", () => database.close());
