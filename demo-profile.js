export function buildDemoGoogleAdsProfile() {
  const rows = [
    { name: "Gartenplanung Köln", campaignType: "Suche", bidStrategy: "Conversions maximieren", clicks: 145, impressions: 4200, cost: 522, conversions: 8, conversionValue: 7200, ctr: 3.5, conversionRate: 5.5 },
    { name: "Terrassenbau Anfrage", campaignType: "Suche", bidStrategy: "Conversions maximieren", clicks: 110, impressions: 3100, cost: 418, conversions: 6, conversionValue: 5400, ctr: 3.5, conversionRate: 5.5 },
    { name: "Gartenpflege Privatkunden", campaignType: "Suche", bidStrategy: "Klicks maximieren", clicks: 95, impressions: 3600, cost: 289, conversions: 4, conversionValue: 2400, ctr: 2.6, conversionRate: 4.2 },
    { name: "Poolbau Garten", campaignType: "Performance Max", bidStrategy: "Conversion-Wert maximieren", clicks: 130, impressions: 3900, cost: 610, conversions: 7, conversionValue: 8400, ctr: 3.3, conversionRate: 5.4 },
  ];
  const trendData = buildDemoTrendData(rows);

  return {
    status: "demo",
    accountName: "Galabau Mustermann",
    customerId: "123-456-7890",
    loginCustomerId: "987-654-3210",
    accessMode: "read_only",
    source: "Statisches Demo-Profil",
    coverage: ["campaign", "metrics", "bidding", "conversion_value", "campaign_type", "search_terms", "ads", "conversions", "devices", "locations", "schedule", "landing_pages", "trend_history", "market_demand"],
    rows,
    trendData,
    marketTrendData: buildDemoMarketTrendData(),
    searchTerms: [
      { term: "gartenplanung köln", campaign: "Gartenplanung Köln", cost: 188, conversions: 5, intent: "hoch" },
      { term: "garten ideen kostenlos", campaign: "Gartenplanung Köln", cost: 74, conversions: 0, intent: "niedrig" },
      { term: "terrassenbau angebot köln", campaign: "Terrassenbau Anfrage", cost: 156, conversions: 4, intent: "hoch" },
      { term: "gartenpflege jobs", campaign: "Gartenpflege Privatkunden", cost: 42, conversions: 0, intent: "falsch" },
    ],
    ads: [
      { campaign: "Gartenplanung Köln", headline: "Gartenplanung vom Profi", description: "Jetzt beraten lassen.", status: "aktiv", weakness: "kein Ort, kein konkreter nächster Schritt" },
      { campaign: "Terrassenbau Anfrage", headline: "Terrasse bauen lassen", description: "Wir planen Ihre Terrasse.", status: "aktiv", weakness: "zu wenig Vertrauenssignal" },
    ],
    conversionActions: [
      { name: "Kontaktformular abgesendet", primary: true, category: "Lead", lastRecorded: "vor 2 Tagen" },
      { name: "Kontaktseite geöffnet", primary: true, category: "Seitenaufruf", lastRecorded: "heute" },
      { name: "Anruf länger als 60 Sekunden", primary: false, category: "Anruf", lastRecorded: "vor 5 Tagen" },
    ],
    devices: [
      { device: "Mobil", cost: 1085, conversions: 19 },
      { device: "Desktop", cost: 754, conversions: 6 },
    ],
    locations: [
      { location: "Köln", cost: 1120, conversions: 18 },
      { location: "Düsseldorf", cost: 219, conversions: 1 },
      { location: "Bonn", cost: 158, conversions: 2 },
    ],
    schedule: [
      { daypart: "Mo-Fr 08-18 Uhr", cost: 1250, conversions: 22 },
      { daypart: "Abends 18-23 Uhr", cost: 350, conversions: 2 },
    ],
    landingPages: [
      { campaign: "Gartenplanung Köln", url: "https://galabau-mustermann.de/gartenplanung", issue: "CTA erst nach Scrollen sichtbar" },
      { campaign: "Poolbau Garten", url: "https://galabau-mustermann.de/aussenanlagen", issue: "zu allgemein für Poolbau" },
    ],
  };
}

function buildDemoMarketTrendData() {
  const months = [
    [2025, "JULI", 340], [2025, "AUGUST", 320], [2025, "SEPTEMBER", 290], [2025, "OKTOBER", 250],
    [2025, "NOVEMBER", 190], [2025, "DEZEMBER", 150], [2026, "JANUAR", 210], [2026, "FEBRUAR", 280],
    [2026, "MÄRZ", 390], [2026, "APRIL", 460], [2026, "MAI", 520], [2026, "JUNI", 500],
  ];
  const keyword = (text, factor, competitionIndex) => ({
    text,
    closeVariants: [],
    averageMonthlySearches: Math.round(months.reduce((sum, month) => sum + month[2] * factor, 0) / months.length),
    competition: competitionIndex > 70 ? "HOCH" : "MITTEL",
    competitionIndex,
    lowTopOfPageBid: 1.8 * factor,
    highTopOfPageBid: 6.4 * factor,
    monthlySearchVolumes: months.map(([year, month, searches]) => ({ year, month, searches: Math.round(searches * factor) })),
  });
  return {
    source: "Demo KeywordPlanIdeaService",
    keywords: ["gartenplanung köln", "terrassenbau angebot köln", "gartenpflege köln"],
    results: [keyword("gartenplanung köln", 1, 64), keyword("terrassenbau angebot köln", 0.72, 76), keyword("gartenpflege köln", 1.2, 58)],
  };
}

function buildDemoTrendData(rows) {
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 1);
  const periods = [
    { startOffset: 89, endOffset: 60, ratios: { cost: 0.82, clicks: 0.88, impressions: 0.9, conversions: 1.08, conversionValue: 1.05 } },
    { startOffset: 59, endOffset: 30, ratios: { cost: 0.9, clicks: 0.94, impressions: 0.96, conversions: 1.16, conversionValue: 1.12 } },
    { startOffset: 29, endOffset: 0, ratios: { cost: 1, clicks: 1, impressions: 1, conversions: 1, conversionValue: 1 } },
  ];
  const campaignDaily = [];

  rows.forEach((row, campaignIndex) => {
    periods.forEach((period, periodIndex) => {
      const dates = [];
      const weights = [];
      for (let offset = period.startOffset; offset >= period.endOffset; offset -= 1) {
        const date = new Date(end);
        date.setUTCDate(date.getUTCDate() - offset);
        dates.push(date.toISOString().slice(0, 10));
        const weekday = date.getUTCDay();
        const weekdayWeight = weekday === 0 || weekday === 6 ? 0.68 : 1.12;
        weights.push(weekdayWeight * (1 + 0.08 * Math.sin((offset + campaignIndex * 3) * 0.7)));
      }
      const totalWeight = weights.reduce((sum, value) => sum + value, 0);
      const campaignAdjustment = demoCampaignTrendAdjustment(row.name, periodIndex);

      dates.forEach((date, dayIndex) => {
        const share = weights[dayIndex] / totalWeight;
        campaignDaily.push({
          date,
          campaignId: String(campaignIndex + 1),
          campaign: row.name,
          impressions: round(row.impressions * period.ratios.impressions * campaignAdjustment.impressions * share, 2),
          clicks: round(row.clicks * period.ratios.clicks * campaignAdjustment.clicks * share, 2),
          cost: round(row.cost * period.ratios.cost * campaignAdjustment.cost * share, 2),
          conversions: round(row.conversions * period.ratios.conversions * campaignAdjustment.conversions * share, 3),
          conversionValue: round(row.conversionValue * period.ratios.conversionValue * campaignAdjustment.conversionValue * share, 2),
        });
      });
    });
  });

  const dailyMap = new Map();
  campaignDaily.forEach((row) => {
    const current = dailyMap.get(row.date) || { date: row.date, impressions: 0, clicks: 0, cost: 0, conversions: 0, conversionValue: 0 };
    current.impressions += row.impressions;
    current.clicks += row.clicks;
    current.cost += row.cost;
    current.conversions += row.conversions;
    current.conversionValue += row.conversionValue;
    dailyMap.set(row.date, current);
  });

  return {
    startDate: campaignDaily[0]?.date || "",
    endDate: campaignDaily.at(-1)?.date || "",
    daily: [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date)).map(roundTrendDay),
    campaignDaily,
    source: "deterministic_demo_segments.date",
  };
}

function demoCampaignTrendAdjustment(name, periodIndex) {
  if (name.includes("Gartenpflege")) {
    return periodIndex === 2
      ? { impressions: 1.08, clicks: 1.05, cost: 1.12, conversions: 0.72, conversionValue: 0.74 }
      : { impressions: 1, clicks: 1, cost: 1, conversions: 1.12, conversionValue: 1.1 };
  }
  if (name.includes("Poolbau")) {
    return periodIndex === 2
      ? { impressions: 1.04, clicks: 1.03, cost: 1.02, conversions: 1.14, conversionValue: 1.18 }
      : { impressions: 1, clicks: 1, cost: 1, conversions: 1, conversionValue: 1 };
  }
  return { impressions: 1, clicks: 1, cost: 1, conversions: 1, conversionValue: 1 };
}

function roundTrendDay(row) {
  return {
    ...row,
    impressions: round(row.impressions, 2),
    clicks: round(row.clicks, 2),
    cost: round(row.cost, 2),
    conversions: round(row.conversions, 3),
    conversionValue: round(row.conversionValue, 2),
  };
}

function round(value, digits) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
