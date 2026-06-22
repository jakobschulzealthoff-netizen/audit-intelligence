const DESTRUCTIVE_PATTERN = /pausier|ausschlie|entfern|reduzier|begrenz|löschen|stoppen/i;
const DIRECT_EVIDENCE_CAUSES = /suchbegriff|tracking|conversion/i;

export function buildAnalysisQuality({ profile, summary, trendAnalysis, adsInsights, connection }) {
  const components = {
    performanceData: summary ? clamp(summary.dataQuality || 0) : 0,
    trendData: trendAnalysis?.available ? clamp(trendAnalysis.quality?.score || 0) : 0,
    accountCoverage: coverageScore(connection),
    businessContext: contextScore(profile),
  };
  const score = Math.round(
    components.performanceData * 0.5
      + components.trendData * 0.25
      + components.accountCoverage * 0.15
      + components.businessContext * 0.1,
  );
  const status = score >= 80 ? "hoch" : score >= 60 ? "mittel" : "niedrig";
  const limitations = [];
  if (!summary) limitations.push("Keine verwertbaren Leistungsdaten vorhanden.");
  if (summary?.qualityGate?.blockers?.length) limitations.push(...summary.qualityGate.blockers);
  if (!trendAnalysis?.available) limitations.push("Kein belastbarer 30-gegen-30-Tage-Trend verfügbar.");
  if (!trendAnalysis?.marketDemand?.available) limitations.push("Die externe Marktnachfrage konnte nicht über historische Keyword-Metriken validiert werden.");
  if (trendAnalysis?.seasonality?.status !== "prüfbar") limitations.push("Jährliche Saisonalität ist mit der vorhandenen Historie nicht belastbar.");
  if (components.accountCoverage < 80) limitations.push("Die Kontoabdeckung ist für eine vollständige Portfolio-Entscheidung noch unvollständig.");

  return {
    score,
    status,
    confidence: status,
    components,
    limitations: [...new Set(limitations)],
    hardChangesAllowed: status === "hoch" && summary?.qualityGate?.status === "ready",
    statement: status === "hoch"
      ? "Die Datenbasis erlaubt konkrete Maßnahmen. Risikoreiche Änderungen bleiben kontrollierte Tests."
      : status === "mittel"
        ? "Konkrete Verbesserungen sind möglich, harte Eingriffe müssen jedoch getestet werden."
        : "Die Datenbasis reicht nur für Vorbereitung und Beobachtung, nicht für automatische harte Eingriffe.",
  };
}

export function buildSavingsEstimate(summary, analysisQuality) {
  const base = Number(summary?.zeroConversionCost || 0);
  if (!base || analysisQuality?.status === "niedrig") {
    return { available: false, low: 0, high: 0, confidence: "niedrig", basis: "Nicht belastbar quantifizierbar." };
  }
  const factors = analysisQuality.status === "hoch" ? [0.15, 0.45] : [0.1, 0.3];
  return {
    available: true,
    low: roundMoney(base * factors[0]),
    high: roundMoney(base * factors[1]),
    confidence: analysisQuality.status,
    basis: `Bandbreite aus ${formatFactor(factors[0])}-${formatFactor(factors[1])} der Kosten ohne gemessene Conversion; keine Ergebnisgarantie.`,
  };
}

export function applyActionQualityControls(actions, { summary, trendAnalysis, analysisQuality }) {
  return (actions || []).map((action) => {
    const destructive = DESTRUCTIVE_PATTERN.test(`${action.title} ${action.doThis} ${action.where}`);
    const directEvidence = action.confidence === "hoch"
      && DIRECT_EVIDENCE_CAUSES.test(action.cause || "")
      && hasDirectEvidence(action, summary);
    const trend = relevantTrend(action, trendAnalysis);
    let decisionMode = "umsetzen";

    if (analysisQuality.status === "niedrig" || action.confidence === "niedrig") decisionMode = "beobachten";
    else if (destructive && !directEvidence) decisionMode = "testen";
    else if (action.risk === "mittel" || action.risk === "hoch") decisionMode = "testen";
    if (trend?.assessment === "unklar" && destructive) decisionMode = "beobachten";

    const evidence = buildActionEvidence(action, summary, trend);
    const guardrail = decisionMode === "umsetzen"
      ? "Nach der Änderung sieben Tage kontrollieren und bei unerwartetem Rückgang zurücknehmen."
      : decisionMode === "testen"
        ? "Nicht sofort vollständig umstellen: als begrenzten Test starten und erst nach ausreichenden Klicks oder Conversions übernehmen."
        : "Noch nichts verändern. Erst fehlende Daten sammeln oder die Entwicklung über einen vollständigen Vergleichszeitraum beobachten.";

    return {
      ...action,
      decisionMode,
      decisionLabel: decisionMode === "umsetzen" ? "Jetzt umsetzen" : decisionMode === "testen" ? "Kontrolliert testen" : "Nur beobachten",
      evidence,
      trendContext: trend ? trend.explanation : "Kein belastbarer Trendbeleg für diese Maßnahme.",
      qualityReason: `${analysisQuality.score}/100 Analysequalität · Maßnahmen-Confidence ${action.confidence || "mittel"}.`,
      guardrail,
    };
  });
}

export function buildEvidenceRegister(actions) {
  return (actions || []).map((action, index) => ({
    id: `M-${String(index + 1).padStart(2, "0")}`,
    title: action.title,
    decisionMode: action.decisionMode,
    evidence: action.evidence,
    trendContext: action.trendContext,
    confidence: action.confidence,
  }));
}

function hasDirectEvidence(action, summary) {
  if (/suchbegriff/i.test(action.cause || "")) return Boolean(summary?.wastedRows?.length);
  if (/tracking|conversion/i.test(action.cause || "")) return true;
  return false;
}

function relevantTrend(action, trendAnalysis) {
  if (!trendAnalysis?.available) return null;
  const text = `${action.title} ${action.cause}`.toLowerCase();
  const keys = /kosten|budget|gebot/.test(text) ? ["cost", "cpa"]
    : /anzeige|ctr|suchbegriff|keyword/.test(text) ? ["ctr", "clicks"]
      : /conversion|tracking|landing/.test(text) ? ["conversionRate", "conversions", "cpa"] : [];
  return trendAnalysis.metrics?.find((metric) => keys.includes(metric.key) && metric.sufficient) || null;
}

function buildActionEvidence(action, summary, trend) {
  const evidence = [];
  if (action.why) evidence.push(action.why);
  if (/budget|kosten|suchbegriff/i.test(`${action.title} ${action.cause}`) && summary?.zeroConversionCost > 0) {
    evidence.push(`${money(summary.zeroConversionCost)} Kosten ohne gemessene Conversion im Analysezeitraum.`);
  }
  if (trend) evidence.push(trend.explanation);
  return evidence.join(" ") || "Maßnahme aus Kontostruktur und Unternehmenskontext abgeleitet.";
}

function coverageScore(connection = {}) {
  const checks = [
    connection.rows?.length > 0,
    connection.searchTerms?.length > 0,
    connection.ads?.length > 0,
    connection.conversionActions?.length > 0,
    connection.devices?.length > 0,
    connection.locations?.length > 0,
    connection.schedule?.length > 0,
    connection.landingPages?.length > 0,
    connection.trendData?.daily?.length >= 60,
    connection.marketTrendData?.results?.length > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function contextScore(profile = {}) {
  const checks = [profile.website, profile.context, profile.industry, profile.region, profile.businessGoal];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function money(value) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(value || 0);
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

function formatFactor(value) {
  return `${Math.round(value * 100)} %`;
}

function clamp(value) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}
