// Lightweight shared Anki state and worker-backed lifetime interpretation.
const ANKI_RATING_NAMES = {
  1: "Again",
  2: "Hard",
  3: "Good",
  4: "Easy"
};

const { firstCardRating, analyzeAnkiPerformance } = window.AnkiAnalysis;
let ankiPerformanceCache = { version: -1, result: analyzeAnkiPerformance([]) };
let ankiAnalysisRequest = null;

function lifetimeAnkiPerformance() {
  return ankiPerformanceCache.result;
}

function renderAnkiStatsIfLoaded() {
  rendererControllers.get("anki-stats")?.render?.();
}

function refreshVocabFromAnkiIfLoaded() {
  rendererControllers.get("anki-repair")?.refresh?.();
}

async function refreshLifetimeAnkiPerformance(force = false) {
  if (!force && ankiPerformanceCache.version === ankiStatsVersion) return ankiPerformanceCache.result;
  if (ankiAnalysisRequest) {
    const pendingResult = await ankiAnalysisRequest;
    if (force || ankiPerformanceCache.version !== ankiStatsVersion) {
      return refreshLifetimeAnkiPerformance(force);
    }
    return pendingResult;
  }
  ankiAnalysisRequest = (async () => {
    let result;
    let version = ankiStatsVersion;
    if (window.desktop?.analyzeAnkiHistory && !window.__SKOURA_PREVIEW_ANKI_STATS) {
      const response = await window.desktop.analyzeAnkiHistory();
      result = response?.analysis;
      version = Math.max(0, Number(response?.dataVersion) || version);
    } else {
      result = analyzeAnkiPerformance(ankiStats.sessions);
    }
    if (result) {
      ankiStatsVersion = version;
      ankiStatsStore.setDataVersion(version);
      ankiPerformanceCache = { version, result };
      // Anki's figures and milestones can now be measured.
      scheduleStudySnapshot();
    }
    return ankiPerformanceCache.result;
  })().catch(() => ankiPerformanceCache.result).finally(() => {
    ankiAnalysisRequest = null;
  });
  const result = await ankiAnalysisRequest;
  if (!elements.ankiStatsView.hidden) rendererControllers.get("anki-stats")?.render?.();
  refreshVocabFromAnkiIfLoaded();
  if (!elements.profileView.hidden) rendererControllers.get("profile")?.render?.();
  return result;
}
