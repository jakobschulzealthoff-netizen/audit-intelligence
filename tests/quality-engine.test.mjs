import test from "node:test";
import assert from "node:assert/strict";
import { applyActionQualityControls, buildAnalysisQuality, buildSavingsEstimate } from "../quality-engine.js";

const profile = { website: "https://beispiel.de", context: "Lokaler Fachbetrieb", industry: "craft", region: "Köln", businessGoal: "leads" };
const summary = { dataQuality: 90, qualityGate: { status: "ready", blockers: [] }, zeroConversionCost: 1000, wastedRows: [{ name: "Jobs", cost: 100 }] };
const trendAnalysis = { available: true, quality: { score: 85 }, seasonality: { status: "nicht belastbar" }, metrics: [] };
const connection = {
  rows: [{}], searchTerms: [{}], ads: [{}], conversionActions: [{}], devices: [{}], locations: [{}], schedule: [{}], landingPages: [{}],
  trendData: { daily: Array(60).fill({}) }, marketTrendData: { results: [{}] },
};

test("berechnet hohe Analysequalität nur aus mehreren Qualitätskomponenten", () => {
  const result = buildAnalysisQuality({ profile, summary, trendAnalysis, adsInsights: {}, connection });
  assert.equal(result.status, "hoch");
  assert.equal(result.hardChangesAllowed, true);
});

test("gibt Einsparpotenzial als vorsichtige Bandbreite aus", () => {
  const estimate = buildSavingsEstimate(summary, { status: "hoch" });
  assert.deepEqual([estimate.low, estimate.high], [150, 450]);
  assert.equal(estimate.available, true);
});

test("blockiert harte Änderungen bei niedriger Qualität", () => {
  const actions = applyActionQualityControls([{ title: "Kampagne pausieren", doThis: "Pausieren", cause: "Budgetproblem", confidence: "hoch", risk: "mittel", why: "Kosten" }], {
    summary,
    trendAnalysis,
    analysisQuality: { status: "niedrig", score: 35 },
  });
  assert.equal(actions[0].decisionMode, "beobachten");
});

test("erlaubt direkt belegte negative Suchbegriffe bei hoher Qualität", () => {
  const actions = applyActionQualityControls([{ title: "Suchbegriffe ausschließen", doThis: "Negative Keywords eintragen", cause: "Suchbegriffsproblem", confidence: "hoch", risk: "niedrig", why: "Unpassende Anfrage" }], {
    summary,
    trendAnalysis,
    analysisQuality: { status: "hoch", score: 90 },
  });
  assert.equal(actions[0].decisionMode, "umsetzen");
});
