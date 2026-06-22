import test from "node:test";
import assert from "node:assert/strict";
import { analyzeMarketDemand, analyzeTrends } from "../trend-analysis.js";

function dailySeries(days, valueForDay) {
  const start = new Date("2026-01-01T00:00:00Z");
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return { date: date.toISOString().slice(0, 10), ...valueForDay(index) };
  });
}

test("blockiert einen Trendvergleich mit weniger als 60 Tagen", () => {
  const result = analyzeTrends({ daily: dailySeries(59, () => ({ impressions: 100, clicks: 10, cost: 20, conversions: 1 })) });
  assert.equal(result.available, false);
  assert.equal(result.quality.confidence, "niedrig");
});

test("erkennt einen belastbaren sinkenden CPA als Verbesserung", () => {
  const daily = dailySeries(90, (index) => ({
    impressions: 1000,
    clicks: 80,
    cost: index < 60 ? 160 : 120,
    conversions: index < 60 ? 2 : 3,
    conversionValue: index < 60 ? 500 : 750,
  }));
  const result = analyzeTrends({ daily });
  const cpa = result.metrics.find((metric) => metric.key === "cpa");
  assert.equal(result.available, true);
  assert.equal(cpa.assessment, "verbessert");
  assert.notEqual(cpa.confidence, "niedrig");
});

test("trifft bei zu wenig Conversions keine CPA-Entscheidung", () => {
  const daily = dailySeries(90, (index) => ({ impressions: 100, clicks: 5, cost: 10, conversions: index === 89 ? 1 : 0 }));
  const cpa = analyzeTrends({ daily }).metrics.find((metric) => metric.key === "cpa");
  assert.equal(cpa.confidence, "niedrig");
  assert.equal(cpa.assessment, "unklar");
});

test("weist unter zwölf Monaten Historie Saisonalität als nicht belastbar aus", () => {
  const result = analyzeTrends({ daily: dailySeries(90, () => ({ impressions: 500, clicks: 40, cost: 80, conversions: 2 })) });
  assert.equal(result.seasonality.status, "nicht belastbar");
});

test("trennt externe Marktnachfrage vom internen Kontotrend", () => {
  const volumes = [100, 100, 100, 100, 100, 100, 130, 140, 150, 180, 190, 200];
  const result = analyzeMarketDemand({ results: ["gartenplanung", "terrassenbau"].map((text) => ({
    text,
    monthlySearchVolumes: volumes.map((searches, index) => ({ year: 2025 + Math.floor(index / 12), month: index + 1, searches })),
  })) });
  assert.equal(result.available, true);
  assert.equal(result.direction, "steigend");
  assert.match(result.limitation, /Marktnachfrage/);
});
