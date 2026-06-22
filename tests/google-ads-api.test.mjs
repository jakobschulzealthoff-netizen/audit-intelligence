import test from "node:test";
import assert from "node:assert/strict";
import { __test } from "../google-ads-api.mjs";

test("normalisiert und formatiert Google-Ads-Kundennummern", () => {
  assert.equal(__test.normalizeCustomerId("123-456-7890"), "1234567890");
  assert.equal(__test.normalizeCustomerId("123"), "");
  assert.equal(__test.formatCustomerId("1234567890"), "123-456-7890");
});

test("erkennt offensichtlich unpassende Suchintention", () => {
  assert.equal(__test.inferIntent("gartenpflege jobs köln", 0), "falsch");
  assert.equal(__test.inferIntent("gartenplanung köln", 2), "hoch");
});

test("transformiert Kampagnenmetriken aus der REST-Antwort", () => {
  const row = __test.mapCampaignRow({
    campaign: {
      id: "1",
      name: "Gartenplanung Köln",
      status: "ENABLED",
      advertisingChannelType: "SEARCH",
      biddingStrategyType: "MAXIMIZE_CONVERSIONS",
    },
    campaignBudget: { amountMicros: "42000000" },
    metrics: {
      impressions: "1000",
      clicks: "50",
      costMicros: "250000000",
      conversions: 5,
      conversionsValue: 4500,
    },
  });

  assert.equal(row.name, "Gartenplanung Köln");
  assert.equal(row.cost, 250);
  assert.equal(row.budget, 42);
  assert.equal(row.ctr, 5);
  assert.equal(row.conversionRate, 10);
});

test("füllt fehlende Trendtage mit null und aggregiert Kampagnen", () => {
  const result = __test.buildTrendData([{
    segments: { date: "2026-06-01" },
    campaign: { id: "1", name: "Suche" },
    metrics: { impressions: "100", clicks: "10", costMicros: "20000000", conversions: 2, conversionsValue: 200 },
  }], { start: "2026-06-01", end: "2026-06-03" });

  assert.equal(result.daily.length, 3);
  assert.equal(result.daily[0].cost, 20);
  assert.equal(result.daily[1].cost, 0);
  assert.equal(result.campaignDaily.length, 1);
});

test("bildet deduplizierte Keyword-Seeds nur aus relevanten Daten", () => {
  const seeds = __test.buildKeywordSeeds([
    { term: "gartenplanung köln", conversions: 2, intent: "hoch" },
    { term: "garten jobs", conversions: 0, intent: "falsch" },
  ], [{ name: "Terrassenbau Anfrage" }]);
  assert.deepEqual(seeds, ["gartenplanung köln", "Terrassenbau"]);
});
