const METRIC_DEFINITIONS = [
  { key: "cost", label: "Kosten", derived: false, beneficial: "context", threshold: 15, volume: "activity" },
  { key: "impressions", label: "Impressionen", derived: false, beneficial: "context", threshold: 12, volume: "impressions" },
  { key: "clicks", label: "Klicks", derived: false, beneficial: "up", threshold: 12, volume: "clicks" },
  { key: "ctr", label: "CTR", derived: true, beneficial: "up", threshold: 8, volume: "impressions" },
  { key: "conversions", label: "Conversions", derived: false, beneficial: "up", threshold: 15, volume: "conversions" },
  { key: "conversionRate", label: "Conversion-Rate", derived: true, beneficial: "up", threshold: 12, volume: "conversions" },
  { key: "cpa", label: "Kosten pro Conversion", derived: true, beneficial: "down", threshold: 15, volume: "conversions" },
  { key: "roas", label: "ROAS", derived: true, beneficial: "up", threshold: 15, volume: "value" },
];

export function analyzeTrends(trendData, marketTrendData) {
  const daily = normalizeDaily(trendData?.daily || []);
  if (daily.length < 60) return { ...unavailableTrend(daily.length), marketDemand: analyzeMarketDemand(marketTrendData) };

  const currentDays = daily.slice(-30);
  const previousDays = daily.slice(-60, -30);
  const current = aggregatePeriod(currentDays);
  const previous = aggregatePeriod(previousDays);
  const quality = assessTrendQuality({ daily, currentDays, previousDays, current, previous });
  const metrics = METRIC_DEFINITIONS.map((definition) => analyzeMetric(definition, current, previous, currentDays, previousDays, quality));
  const anomalies = detectAnomalies(daily);
  const weekdayPattern = analyzeWeekdayPattern(daily);
  const campaignTrends = analyzeCampaignTrends(trendData?.campaignDaily || [], currentDays[0]?.date, currentDays.at(-1)?.date, previousDays[0]?.date, previousDays.at(-1)?.date);
  const headline = buildTrendHeadline(metrics, quality);

  return {
    available: true,
    headline,
    quality,
    periods: {
      current: { start: currentDays[0].date, end: currentDays.at(-1).date, ...current },
      previous: { start: previousDays[0].date, end: previousDays.at(-1).date, ...previous },
    },
    metrics,
    anomalies,
    weekdayPattern,
    campaignTrends,
    seasonality: {
      status: daily.length >= 365 ? "prüfbar" : "nicht belastbar",
      historyDays: daily.length,
      message: daily.length >= 365
        ? "Mindestens zwölf Monate Historie vorhanden. Saisonale Vergleiche müssen zusätzlich gegen das Vorjahr geprüft werden."
        : `Mit ${daily.length} Tagen Historie ist keine belastbare jährliche Saisonalitätsaussage möglich. Der Report zeigt nur kurzfristigen Trend und Wochentagsmuster.`,
    },
    chart: {
      daily: daily.slice(-60),
      weekly: aggregateWeekly(daily.slice(-84)),
    },
    marketDemand: analyzeMarketDemand(marketTrendData),
  };
}

export function analyzeMarketDemand(marketTrendData) {
  const results = marketTrendData?.results || [];
  if (!results.length) return { available: false, confidence: "niedrig", headline: "Keine externen Marktnachfrage-Daten verfügbar.", monthly: [], keywords: [] };
  const monthlyMap = new Map();
  results.forEach((result) => (result.monthlySearchVolumes || []).forEach((item) => {
    const key = monthKey(item.year, item.month);
    if (!key) return;
    monthlyMap.set(key, (monthlyMap.get(key) || 0) + finite(item.searches));
  }));
  const monthly = [...monthlyMap].sort(([a], [b]) => a.localeCompare(b)).map(([date, searches]) => ({ date, searches }));
  if (monthly.length < 6) return { available: false, confidence: "niedrig", headline: "Zu wenig monatliche Suchvolumina für einen Markttrend.", monthly, keywords: results };
  const recent = monthly.slice(-3).reduce((sum, item) => sum + item.searches, 0) / 3;
  const previous = monthly.slice(-6, -3).reduce((sum, item) => sum + item.searches, 0) / 3;
  const changePercent = relativeChange(recent, previous);
  const direction = changePercent === null || Math.abs(changePercent) < 12 ? "stabil" : changePercent > 0 ? "steigend" : "fallend";
  const confidence = monthly.length >= 12 && results.length >= 2 ? "hoch" : "mittel";
  return {
    available: true,
    confidence,
    direction,
    changePercent,
    headline: `Die externe Google-Suchnachfrage ist gegenüber den vorherigen drei Monaten ${direction}${changePercent === null ? "" : ` (${signedPercent(changePercent)})`}.`,
    monthly,
    keywords: results.map((result) => ({ text: result.text, averageMonthlySearches: result.averageMonthlySearches, competition: result.competition, competitionIndex: result.competitionIndex })),
    source: marketTrendData.source,
    limitation: "Suchvolumen beschreibt Marktnachfrage, nicht die Leistung oder Kausalität des eigenen Anzeigenkontos.",
  };
}

function monthKey(year, month) {
  const months = {
    JANUARY: 1, JANUAR: 1, FEBRUARY: 2, FEBRUAR: 2, MARCH: 3, MÄRZ: 3, MARZ: 3, APRIL: 4,
    MAY: 5, MAI: 5, JUNE: 6, JUNI: 6, JULY: 7, JULI: 7, AUGUST: 8, SEPTEMBER: 9,
    OCTOBER: 10, OKTOBER: 10, NOVEMBER: 11, DECEMBER: 12, DEZEMBER: 12,
  };
  const numericMonth = months[String(month || "").toUpperCase()] || Number(month);
  const numericYear = Number(year);
  if (!numericYear || !numericMonth) return "";
  return `${numericYear}-${String(numericMonth).padStart(2, "0")}`;
}

function unavailableTrend(historyDays) {
  return {
    available: false,
    headline: "Noch keine belastbare Trendbewertung möglich.",
    quality: {
      score: Math.min(45, Math.round((historyDays / 60) * 45)),
      status: "niedrig",
      confidence: "niedrig",
      reasons: [`Für einen 30-gegen-30-Tage-Vergleich werden mindestens 60 Tage benötigt; vorhanden: ${historyDays}.`],
    },
    periods: null,
    metrics: [],
    anomalies: [],
    campaignTrends: [],
    weekdayPattern: null,
    seasonality: {
      status: "nicht belastbar",
      historyDays,
      message: "Für Saisonalität werden mindestens zwölf Monate Historie benötigt.",
    },
    chart: { daily: [], weekly: [] },
  };
}

function normalizeDaily(rows) {
  return rows
    .map((row) => ({
      date: String(row.date || ""),
      impressions: finite(row.impressions),
      clicks: finite(row.clicks),
      cost: finite(row.cost),
      conversions: finite(row.conversions),
      conversionValue: finite(row.conversionValue),
    }))
    .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function aggregatePeriod(days) {
  const totals = days.reduce((sum, day) => {
    sum.impressions += day.impressions;
    sum.clicks += day.clicks;
    sum.cost += day.cost;
    sum.conversions += day.conversions;
    sum.conversionValue += day.conversionValue;
    if (day.impressions > 0 || day.clicks > 0 || day.cost > 0) sum.activeDays += 1;
    return sum;
  }, { impressions: 0, clicks: 0, cost: 0, conversions: 0, conversionValue: 0, activeDays: 0 });

  return {
    ...totals,
    ctr: totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0,
    conversionRate: totals.clicks > 0 ? (totals.conversions / totals.clicks) * 100 : 0,
    cpa: totals.conversions > 0 ? totals.cost / totals.conversions : 0,
    roas: totals.cost > 0 ? totals.conversionValue / totals.cost : 0,
  };
}

function assessTrendQuality({ daily, currentDays, previousDays, current, previous }) {
  let score = 100;
  const reasons = [];
  const currentCompleteness = current.activeDays / Math.max(currentDays.length, 1);
  const previousCompleteness = previous.activeDays / Math.max(previousDays.length, 1);
  const totalClicks = current.clicks + previous.clicks;
  const totalConversions = current.conversions + previous.conversions;

  if (daily.length < 90) {
    score -= 8;
    reasons.push("Weniger als 90 Tage Historie; mittelfristige Einordnung ist begrenzt.");
  }
  if (currentCompleteness < 0.6 || previousCompleteness < 0.6) {
    score -= 25;
    reasons.push("In mindestens einem Vergleichszeitraum gibt es an vielen Tagen keinen messbaren Traffic.");
  } else if (currentCompleteness < 0.8 || previousCompleteness < 0.8) {
    score -= 10;
    reasons.push("Die Vergleichszeiträume enthalten mehrere Tage ohne messbaren Traffic.");
  }
  if (totalClicks < 80) {
    score -= 25;
    reasons.push("Weniger als 80 Klicks in beiden Vergleichszeiträumen zusammen.");
  } else if (totalClicks < 200) {
    score -= 10;
    reasons.push("Klickvolumen reicht nur für eine mittlere Trendsicherheit.");
  }
  if (totalConversions < 8) {
    score -= 25;
    reasons.push("Weniger als acht Conversions; CPA- und Conversion-Rate-Trends sind instabil.");
  } else if (totalConversions < 20) {
    score -= 10;
    reasons.push("Conversion-Volumen reicht nur für eine mittlere Trendsicherheit.");
  }

  const normalized = Math.max(0, Math.min(100, score));
  const status = normalized >= 80 ? "hoch" : normalized >= 60 ? "mittel" : "niedrig";
  return {
    score: normalized,
    status,
    confidence: status,
    reasons: reasons.length ? reasons : ["Beide 30-Tage-Zeiträume besitzen ausreichendes Volumen und eine gute Tagesabdeckung."],
    activeDaysCurrent: current.activeDays,
    activeDaysPrevious: previous.activeDays,
    historyDays: daily.length,
    totalClicks,
    totalConversions,
  };
}

function analyzeMetric(definition, current, previous, currentDays, previousDays, quality) {
  const currentValue = current[definition.key];
  const previousValue = previous[definition.key];
  const changePercent = relativeChange(currentValue, previousValue);
  const volumeConfidence = metricVolumeConfidence(definition.volume, current, previous);
  const confidence = lowerConfidence(quality.confidence, volumeConfidence);
  const noiseThreshold = estimateNoiseThreshold(definition, currentDays, previousDays);
  const requiredChange = Math.max(definition.threshold, noiseThreshold);
  const direction = changePercent === null || Math.abs(changePercent) < requiredChange
    ? "stabil"
    : changePercent > 0 ? "steigend" : "fallend";
  const assessment = assessDirection(definition.beneficial, direction, confidence);

  return {
    key: definition.key,
    label: definition.label,
    current: currentValue,
    previous: previousValue,
    changePercent,
    requiredChange,
    direction,
    assessment,
    confidence,
    sufficient: confidence !== "niedrig" && changePercent !== null,
    explanation: metricExplanation({ definition, direction, assessment, confidence, changePercent, requiredChange }),
  };
}

function metricVolumeConfidence(volume, current, previous) {
  const clicks = current.clicks + previous.clicks;
  const impressions = current.impressions + previous.impressions;
  const conversions = current.conversions + previous.conversions;
  if (volume === "conversions") return conversions >= 20 ? "hoch" : conversions >= 8 ? "mittel" : "niedrig";
  if (volume === "value") return conversions >= 20 && current.conversionValue + previous.conversionValue > 0 ? "hoch" : conversions >= 8 ? "mittel" : "niedrig";
  if (volume === "clicks") return clicks >= 300 ? "hoch" : clicks >= 80 ? "mittel" : "niedrig";
  if (volume === "impressions") return impressions >= 5000 ? "hoch" : impressions >= 1000 ? "mittel" : "niedrig";
  return current.activeDays >= 24 && previous.activeDays >= 24 ? "hoch" : current.activeDays >= 18 && previous.activeDays >= 18 ? "mittel" : "niedrig";
}

function estimateNoiseThreshold(definition, currentDays, previousDays) {
  const weeks = aggregateWeekly([...previousDays, ...currentDays]);
  if (weeks.length < 6) return definition.threshold;
  const values = weeks.map((week) => week[definition.key]).filter((value) => Number.isFinite(value) && value > 0);
  if (values.length < 4) return definition.threshold;
  const med = median(values);
  if (!med) return definition.threshold;
  const mad = median(values.map((value) => Math.abs(value - med)));
  return Math.min(40, Math.max(definition.threshold, (mad / med) * 100 * 1.2));
}

function assessDirection(beneficial, direction, confidence) {
  if (confidence === "niedrig") return "unklar";
  if (direction === "stabil") return "stabil";
  if (beneficial === "context") return "beobachten";
  if ((beneficial === "up" && direction === "steigend") || (beneficial === "down" && direction === "fallend")) return "verbessert";
  return "verschlechtert";
}

function metricExplanation({ definition, direction, assessment, confidence, changePercent, requiredChange }) {
  if (changePercent === null) return `${definition.label}: kein belastbarer Vergleich, weil der Vorzeitraum null oder nicht vorhanden ist.`;
  if (confidence === "niedrig") return `${definition.label}: Veränderung ${signedPercent(changePercent)}, aber das Datenvolumen reicht nicht für eine Entscheidung.`;
  if (direction === "stabil") return `${definition.label}: ${signedPercent(changePercent)}; innerhalb der Schwankungsgrenze von ${round(requiredChange, 1)} %.`;
  return `${definition.label}: ${signedPercent(changePercent)} und damit ${assessment}. Confidence: ${confidence}.`;
}

function buildTrendHeadline(metrics, quality) {
  if (quality.confidence === "niedrig") return "Trenddaten vorhanden, aber noch nicht entscheidungssicher.";
  const worsened = metrics.filter((metric) => metric.assessment === "verschlechtert");
  const improved = metrics.filter((metric) => metric.assessment === "verbessert");
  if (worsened.length > improved.length) return `Der 30-Tage-Vergleich zeigt eine Verschlechterung bei ${worsened.slice(0, 2).map((item) => item.label).join(" und ")}.`;
  if (improved.length > worsened.length) return `Der 30-Tage-Vergleich zeigt eine Verbesserung bei ${improved.slice(0, 2).map((item) => item.label).join(" und ")}.`;
  return "Der 30-Tage-Vergleich ist insgesamt stabil oder gemischt.";
}

function detectAnomalies(daily) {
  const anomalies = [];
  const definitions = [
    { key: "cost", label: "Kosten", minBaseline: 5 },
    { key: "clicks", label: "Klicks", minBaseline: 2 },
    { key: "conversions", label: "Conversions", minBaseline: 0.2 },
  ];

  daily.slice(-30).forEach((day, index, recent) => {
    const absoluteIndex = daily.length - recent.length + index;
    const history = daily.slice(Math.max(0, absoluteIndex - 28), absoluteIndex);
    if (history.length < 14) return;
    definitions.forEach((definition) => {
      const values = history.map((item) => item[definition.key]);
      const med = median(values);
      if (med < definition.minBaseline) return;
      const mad = median(values.map((value) => Math.abs(value - med)));
      const scale = Math.max(1.4826 * mad, med * 0.12);
      const robustZ = (day[definition.key] - med) / scale;
      if (Math.abs(robustZ) >= 3.5) {
        anomalies.push({
          date: day.date,
          metric: definition.key,
          label: definition.label,
          value: day[definition.key],
          baseline: med,
          direction: robustZ > 0 ? "über" : "unter",
          severity: Math.abs(robustZ) >= 5 ? "hoch" : "mittel",
          explanation: `${definition.label} lagen ${round(Math.abs((day[definition.key] / med - 1) * 100), 0)} % ${robustZ > 0 ? "über" : "unter"} dem rollierenden Median.`,
        });
      }
    });
  });
  return anomalies.sort((a, b) => b.date.localeCompare(a.date) || (a.severity === "hoch" ? -1 : 1)).slice(0, 6);
}

function analyzeWeekdayPattern(daily) {
  if (daily.length < 56) return null;
  const groups = Array.from({ length: 7 }, (_, day) => ({ day, impressions: 0, clicks: 0, cost: 0, conversions: 0, count: 0 }));
  daily.forEach((row) => {
    const day = new Date(`${row.date}T00:00:00Z`).getUTCDay();
    const group = groups[day];
    group.impressions += row.impressions;
    group.clicks += row.clicks;
    group.cost += row.cost;
    group.conversions += row.conversions;
    group.count += 1;
  });
  const normalized = groups.map((group) => ({
    label: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][group.day],
    cost: group.cost,
    conversions: group.conversions,
    cpa: group.conversions > 0 ? group.cost / group.conversions : null,
    clicks: group.clicks,
  }));
  const comparable = normalized.filter((group) => group.conversions >= 2 && group.cpa !== null);
  if (comparable.length < 3) {
    return { available: false, days: normalized, message: "Zu wenige Conversions pro Wochentag für eine belastbare Tagesbewertung." };
  }
  const sorted = [...comparable].sort((a, b) => a.cpa - b.cpa);
  const best = sorted[0];
  const worst = sorted.at(-1);
  return {
    available: true,
    days: normalized,
    best,
    worst,
    message: worst.cpa > best.cpa * 1.3
      ? `${best.label} weist den niedrigsten CPA auf; ${worst.label} liegt deutlich höher. Dies ist ein Muster, noch keine automatische Gebotsentscheidung.`
      : "Die Wochentage unterscheiden sich nicht stark genug für eine belastbare Aussteuerung.",
  };
}

function analyzeCampaignTrends(rows, currentStart, currentEnd, previousStart, previousEnd) {
  if (!rows.length || !currentStart || !previousStart) return [];
  const grouped = new Map();
  rows.forEach((row) => {
    const key = row.campaign || "Unbenannte Kampagne";
    const group = grouped.get(key) || { campaign: key, current: [], previous: [] };
    if (row.date >= currentStart && row.date <= currentEnd) group.current.push(row);
    if (row.date >= previousStart && row.date <= previousEnd) group.previous.push(row);
    grouped.set(key, group);
  });
  return [...grouped.values()].map((group) => {
    const current = aggregatePeriod(group.current);
    const previous = aggregatePeriod(group.previous);
    const cpaChange = relativeChange(current.cpa, previous.cpa);
    const conversionChange = relativeChange(current.conversions, previous.conversions);
    const enoughData = current.clicks + previous.clicks >= 30 && current.conversions + previous.conversions >= 3;
    let assessment = "unklar";
    if (enoughData && cpaChange !== null && conversionChange !== null) {
      if (cpaChange <= -15 || (conversionChange >= 20 && cpaChange <= 10)) assessment = "verbessert";
      else if (cpaChange >= 20 || (conversionChange <= -20 && cpaChange >= -10)) assessment = "verschlechtert";
      else assessment = "stabil";
    }
    return {
      campaign: group.campaign,
      current,
      previous,
      cpaChange,
      conversionChange,
      assessment,
      confidence: enoughData ? (current.conversions + previous.conversions >= 10 ? "hoch" : "mittel") : "niedrig",
    };
  }).sort((a, b) => campaignAssessmentRank(a.assessment) - campaignAssessmentRank(b.assessment));
}

function aggregateWeekly(days) {
  const groups = new Map();
  days.forEach((day) => {
    const date = new Date(`${day.date}T00:00:00Z`);
    const monday = new Date(date);
    const weekday = (date.getUTCDay() + 6) % 7;
    monday.setUTCDate(date.getUTCDate() - weekday);
    const key = monday.toISOString().slice(0, 10);
    const group = groups.get(key) || { date: key, impressions: 0, clicks: 0, cost: 0, conversions: 0, conversionValue: 0, activeDays: 0 };
    group.impressions += day.impressions;
    group.clicks += day.clicks;
    group.cost += day.cost;
    group.conversions += day.conversions;
    group.conversionValue += day.conversionValue;
    if (day.impressions > 0 || day.cost > 0) group.activeDays += 1;
    groups.set(key, group);
  });
  return [...groups.values()].sort((a, b) => a.date.localeCompare(b.date)).map((group) => ({
    ...group,
    ctr: group.impressions > 0 ? (group.clicks / group.impressions) * 100 : 0,
    conversionRate: group.clicks > 0 ? (group.conversions / group.clicks) * 100 : 0,
    cpa: group.conversions > 0 ? group.cost / group.conversions : 0,
    roas: group.cost > 0 ? group.conversionValue / group.cost : 0,
  }));
}

function lowerConfidence(a, b) {
  const rank = { niedrig: 0, mittel: 1, hoch: 2 };
  return rank[a] <= rank[b] ? a : b;
}

function relativeChange(current, previous) {
  if (!Number.isFinite(previous) || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

function signedPercent(value) {
  if (value === null || !Number.isFinite(value)) return "nicht vergleichbar";
  return `${value > 0 ? "+" : ""}${round(value, 1)} %`;
}

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function finite(value) {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function campaignAssessmentRank(value) {
  return { verschlechtert: 0, unklar: 1, stabil: 2, verbessert: 3 }[value] ?? 4;
}

export const __test = {
  aggregatePeriod,
  relativeChange,
  detectAnomalies,
  analyzeWeekdayPattern,
  aggregateWeekly,
  monthKey,
};
