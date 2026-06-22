const reportRoot = document.querySelector("#printReport");
const printButton = document.querySelector("#printButton");
const copyPrintUrlButton = document.querySelector("#copyPrintUrlButton");
const printStatus = document.querySelector("#printStatus");

copyPrintUrlButton.addEventListener("click", handlePrintUrlCopy);

setupPrintLink();
updatePrintAvailability();

loadReport();

function setupPrintLink() {
  const url = new URL(window.location.href);
  url.searchParams.set("print", "1");
  printButton.setAttribute("href", url.pathname + url.search);
}

function updatePrintAvailability() {
  printStatus.textContent = "Wenn kein Druckdialog erscheint: URL kopieren, in Safari öffnen und dort ⌘P drücken.";
  if (typeof window.print !== "function") printButton.classList.add("is-limited");
}

function handlePrintClick(event) {
  event?.preventDefault();
  printStatus.textContent = "Druckdialog wird angefordert. Falls nichts erscheint: URL kopieren, in Safari öffnen und ⌘P drücken.";

  if (typeof window.print === "function") {
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => {
        printStatus.textContent = "Falls kein Druckdialog sichtbar war: URL kopieren, in Safari öffnen und dort ⌘P drücken.";
      }, 700);
    }, 50);
    return;
  }

  printStatus.textContent = "Drucken ist in diesem Browser blockiert. Kopiere die URL, öffne sie in Safari und drücke dort ⌘P.";
}

async function handlePrintUrlCopy() {
  const url = window.location.href;
  try {
    await navigator.clipboard.writeText(url);
    copyPrintUrlButton.textContent = "URL kopiert";
    printStatus.textContent = "URL kopiert. In Safari öffnen und dort ⌘P drücken.";
  } catch {
    printStatus.textContent = `URL manuell kopieren: ${url}`;
  }

  window.setTimeout(() => {
    copyPrintUrlButton.textContent = "URL kopieren";
  }, 1400);
}

async function loadReport() {
  const payload = await readPayload();

  if (payload?.report && payload?.profile) {
    document.title = `${payload.company || "Google Ads Audit"} - Druckreport`;
    reportRoot.innerHTML = renderPrintReport(payload);
  }

  if (new URLSearchParams(window.location.search).get("print") === "1") {
    window.setTimeout(() => handlePrintClick(), 350);
  }
}

async function readPayload() {
  const reportId = new URLSearchParams(window.location.search).get("report");
  if (reportId) {
    try {
      const response = await fetch(`/api/print-report?id=${encodeURIComponent(reportId)}`, { cache: "no-store" });
      if (response.ok) return response.json();
    } catch {
      // Safari kann weiterhin den lokalen Fallback nutzen, wenn derselbe Browser den Audit erzeugt hat.
    }
  }

  try {
    return JSON.parse(localStorage.getItem("audit-print-report") || "null");
  } catch {
    return null;
  }
}

function renderPrintReport({ createdAt, company, profile, report, summary }) {
  const created = createdAt
    ? new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(createdAt))
    : new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(new Date());
  const metrics = buildMetrics(report, summary);
  const chartRows = buildChartRows(summary);
  const actions = report.actionPlaybook || [];
  const topActions = actions.slice(0, 8);
  const laterActions = actions.slice(8);

  return `
    <section class="report-cover">
      <div class="brand-row">
        <div>
          <span class="logo">GA</span>
        </div>
        <div>
          <p class="eyebrow">Vertraulicher Google Ads Audit</p>
          <p class="fineprint">Erstellt am ${escapeHtml(created)}</p>
        </div>
      </div>
      <div>
        <h1>${escapeHtml(company || profile.leadCompany || profile.website || "Google Ads Audit Report")}</h1>
        <div class="cover-meta">
          <span class="pill">Score ${formatNumber(report.score)}/100</span>
          <span class="pill">${escapeHtml(report.scoreLabel || "Audit")}</span>
          <span class="pill">${escapeHtml(profile.analysisWindow || "Aktueller Zeitraum")}</span>
          <span class="pill">${escapeHtml(profile.region || "Zielregion offen")}</span>
        </div>
      </div>
      <p class="cover-verdict">${escapeHtml(report.executiveSummary?.verdict || "Der Audit wurde erzeugt und ist bereit zur Umsetzung.")}</p>
    </section>

    <section class="section">
      <h2>Management-Zusammenfassung</h2>
      <div class="summary-grid">
        <div class="score-box">
          <strong>${formatNumber(report.score)}</strong>
          <span>Audit-Score</span>
        </div>
        <div>
          <p><strong>${escapeHtml(report.executiveSummary?.narrative || "")}</strong></p>
          <p class="muted">${escapeHtml(report.executiveSummary?.commercialAngle || "")}</p>
          <p class="muted">Ziel: Das Konto wird nicht nur punktuell verbessert, sondern strukturell auf sauber gemessene Anfragen, bessere Anzeigen, passende Suchbegriffe, klare Zielseiten und kontrollierte Skalierung ausgerichtet.</p>
        </div>
      </div>
    </section>

    <section class="section">
      <h2>Kennzahlen</h2>
      <div class="metric-grid">${metrics.map(renderMetric).join("")}</div>
    </section>

    ${renderQualitySection(report)}
    ${renderTrendSection(report.trendAnalysis)}

    <section class="section">
      <h2>Performance-Diagramme</h2>
      <div class="two-column">
        <div>
          <h3>Kosten nach Suchintention</h3>
          <div class="chart-grid">${chartRows.intent.length ? chartRows.intent.map(renderBarRow).join("") : "<p class=\"muted\">Noch keine Suchintention-Daten vorhanden.</p>"}</div>
        </div>
        <div>
          <h3>Kampagnenleistung</h3>
          <div class="chart-grid">${chartRows.campaigns.length ? chartRows.campaigns.map(renderBarRow).join("") : "<p class=\"muted\">Noch keine Kampagnendaten vorhanden.</p>"}</div>
        </div>
      </div>
    </section>

    <section class="section">
      <h2>Top-Befunde</h2>
      <div class="two-column">
        ${(report.topFindings || []).slice(0, 6).map(renderFinding).join("") || "<p class=\"muted\">Keine kritischen Top-Befunde erkannt.</p>"}
      </div>
    </section>

    <section class="section">
      <h2>Zielbild des optimierten Kontos</h2>
      <div class="portfolio-grid">
        ${renderPortfolio("Rausnehmen", report.portfolioPlan?.remove)}
        ${renderPortfolio("Verbessern", report.portfolioPlan?.improve)}
        ${renderPortfolio("Skalieren", report.portfolioPlan?.scale)}
        ${renderPortfolio("Hinzufügen", report.portfolioPlan?.add)}
      </div>
    </section>

    <section class="section">
      <h2>Projektplan</h2>
      <div class="timeline">${(report.thirtyDayPlan || []).map(renderPlanCard).join("")}</div>
    </section>

    <section class="section">
      <h2>Umsetzungsplan: zuerst erledigen</h2>
      ${topActions.map(renderAction).join("")}
    </section>

    ${laterActions.length ? `
      <section class="section">
        <h2>Weitere Konto-Optimierungen</h2>
        ${laterActions.map((item, index) => renderAction(item, index + topActions.length)).join("")}
      </section>
    ` : ""}

    <section class="section">
      <h2>Datenschutz und Einordnung</h2>
      <div class="legal-note">
        Dieser Report basiert auf den vom Kunden freigegebenen Konto- und Kontextdaten. Empfehlungen sind als Audit- und Umsetzungsvorschläge zu verstehen. Leistungs-, Umsatz- oder Platzierungsgarantien werden nicht ausgesprochen. Für produktive Nutzung müssen AVV, Datenschutzerklärung, Löschfrist und API-Verarbeitung ohne Training auf Kundendaten verbindlich umgesetzt sein.
      </div>
    </section>
  `;
}

function buildMetrics(report, summary) {
  return [
    ["Klicks", summary ? formatNumber(summary.totals?.clicks) : "n/a"],
    ["Kosten", summary ? formatMoney(summary.totals?.cost) : "n/a"],
    ["CTR", summary ? formatPercent(summary.ctr) : "n/a"],
    ["Conversions", summary ? formatNumber(summary.totals?.conversions) : "n/a"],
    ["Kosten ohne Conversion", summary ? formatMoney(summary.zeroConversionCost) : "n/a"],
    ["Einsparpotenzial", report.savingsEstimate?.available ? `${formatMoney(report.savingsEstimate.low)}-${formatMoney(report.savingsEstimate.high)}` : "nicht belastbar"],
    ["Analysequalität", report.analysisQuality ? `${formatNumber(report.analysisQuality.score)}/100` : "niedrig"],
    ["Arbeitsschritte", formatNumber(report.actionPlaybook?.length || 0)],
  ];
}

function buildChartRows(summary) {
  const intent = summary?.intentBreakdown || [];
  const maxIntentCost = Math.max(...intent.map((item) => item.cost || 0), 1);
  const campaigns = [...(summary?.bestRows || []), ...(summary?.wastedRows || [])]
    .sort((a, b) => (b.cost || 0) - (a.cost || 0))
    .slice(0, 5);
  const maxCampaignCost = Math.max(...campaigns.map((item) => item.cost || 0), 1);

  return {
    intent: intent.map((item) => ({
      label: item.label,
      value: formatMoney(item.cost),
      width: Math.max(4, Math.round(((item.cost || 0) / maxIntentCost) * 100)),
      tone: /irrelevant|jobs|informativ/i.test(item.label) ? "bad" : "good",
    })),
    campaigns: campaigns.map((item) => ({
      label: item.name,
      value: formatMoney(item.cost),
      width: Math.max(4, Math.round(((item.cost || 0) / maxCampaignCost) * 100)),
      tone: (item.conversions || 0) > 0 ? "good" : "warn",
    })),
  };
}

function renderMetric([label, value]) {
  return `<div class="metric"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`;
}

function renderBarRow(item) {
  return `
    <div class="bar-row ${escapeHtml(item.tone)}">
      <strong>${escapeHtml(item.label)}</strong>
      <span class="bar-track"><span class="bar-fill" style="width: ${Number(item.width) || 0}%"></span></span>
      <span>${escapeHtml(item.value)}</span>
    </div>
  `;
}

function renderFinding(item) {
  return `
    <div class="finding">
      <strong>${escapeHtml(item.title)}</strong>
      <span>${escapeHtml(item.evidence)}</span>
      <span class="muted">Impact: ${escapeHtml(item.impact)} · Confidence: ${escapeHtml(item.confidence)}</span>
    </div>
  `;
}

function renderPortfolio(title, items = []) {
  const list = items.length
    ? items.slice(0, 5).map((item) => `<li><strong>${escapeHtml(item.title)}</strong><br><span class="muted">${escapeHtml(item.reason || item.action || "")}</span></li>`).join("")
    : "<li><span class=\"muted\">Keine sichere Maßnahme erkannt.</span></li>";
  return `<div class="portfolio-card"><h3>${escapeHtml(title)}</h3><ul>${list}</ul></div>`;
}

function renderPlanCard(item) {
  return `
    <div class="plan-card">
      <strong>${escapeHtml(item.phase)}</strong>
      <h3>${escapeHtml(item.title)}</h3>
      <p class="muted">${escapeHtml(item.body)}</p>
    </div>
  `;
}

function renderAction(item, index) {
  const copyBlocks = (item.copyBlocks || []).slice(0, 3);
  return `
    <article class="action-card">
      <div class="action-head">
        <span class="action-number">${index + 1}</span>
        <div>
          <h3>${escapeHtml(item.title)}</h3>
          <p class="muted">${escapeHtml(item.doThis || "")}</p>
        </div>
        <span class="priority">${escapeHtml(item.priority || "mittel")}</span>
      </div>
      <div class="decision ${escapeHtml(item.decisionMode || "testen")}"><strong>${escapeHtml(item.decisionLabel || "Kontrolliert testen")}</strong><span>${escapeHtml(item.qualityReason || "")}</span></div>
      <div class="evidence"><strong>Beleg</strong><span>${escapeHtml(item.evidence || item.why || "")}</span><small>${escapeHtml(item.trendContext || "")}</small></div>
      <p class="copy-mode-label">${item.decisionMode === "umsetzen" ? "Die folgenden Werte können jetzt übernommen werden." : item.decisionMode === "testen" ? "Die folgenden Werte nur in einem begrenzten Test verwenden." : "Die folgenden Werte sind nur eine Vorschau und dürfen noch nicht angewendet werden."}</p>
      ${copyBlocks.map(renderCopyBlock).join("")}
      ${renderVisualGuide(item, copyBlocks)}
      <ul>
        <li><strong>Warum:</strong> ${escapeHtml(item.why || "")}</li>
        <li><strong>Ziel:</strong> ${escapeHtml(item.success || "")}</li>
        <li><strong>Klickpfad:</strong> ${(item.navSteps || []).map(escapeHtml).join(" > ") || "im Konto umsetzen"}</li>
        <li><strong>Sicherheitsregel:</strong> ${escapeHtml(item.guardrail || "Änderung kontrollieren und bei negativen Folgen zurücknehmen.")}</li>
      </ul>
    </article>
  `;
}

function renderQualitySection(report) {
  const quality = report.analysisQuality;
  if (!quality) return "";
  return `
    <section class="section">
      <h2>Analysequalität</h2>
      <div class="quality-summary"><strong>${quality.score}/100 · ${escapeHtml(quality.status)}</strong><span>${escapeHtml(quality.statement)}</span></div>
      <div class="quality-grid">
        <span>Leistungsdaten <strong>${quality.components.performanceData}/100</strong></span>
        <span>Trenddaten <strong>${quality.components.trendData}/100</strong></span>
        <span>Kontoabdeckung <strong>${quality.components.accountCoverage}/100</strong></span>
        <span>Unternehmenskontext <strong>${quality.components.businessContext}/100</strong></span>
      </div>
      ${quality.limitations?.length ? `<p class="muted"><strong>Grenzen:</strong> ${quality.limitations.map(escapeHtml).join(" · ")}</p>` : ""}
    </section>`;
}

function renderTrendSection(trend) {
  if (!trend?.available) return `<section class="section"><h2>Trend und Saisonalität</h2><p class="muted">${escapeHtml(trend?.headline || "Noch keine belastbare Trendbewertung möglich.")}</p></section>`;
  const metrics = trend.metrics.filter((metric) => ["cost", "ctr", "conversions", "conversionRate", "cpa", "roas"].includes(metric.key));
  const weeks = trend.chart?.weekly || [];
  const max = Math.max(...weeks.map((item) => item.cost || 0), 1);
  const market = trend.marketDemand;
  const maxSearches = Math.max(...(market?.monthly || []).map((item) => item.searches || 0), 1);
  return `
    <section class="section">
      <h2>Trend und Saisonalität</h2>
      <p><strong>${escapeHtml(trend.headline)}</strong></p>
      <div class="trend-grid">${metrics.map((metric) => `<div class="trend-card ${escapeHtml(metric.assessment)}"><span>${escapeHtml(metric.label)}</span><strong>${formatTrendValue(metric.key, metric.current)}</strong><small>${metric.changePercent === null ? "kein Vergleich" : signedPercent(metric.changePercent)} · Confidence: ${escapeHtml(metric.confidence)}</small></div>`).join("")}</div>
      <div class="print-trend-bars">${weeks.map((week) => `<div><span style="height:${Math.max(4, Math.round(((week.cost || 0) / max) * 100))}%"></span><small>${escapeHtml(String(week.date || "").slice(5))}</small></div>`).join("")}</div>
      <p class="muted">${escapeHtml(trend.seasonality?.message || "")}</p>
      <h3>Externe Marktnachfrage</h3>
      <p>${escapeHtml(market?.headline || "Keine externen Marktnachfrage-Daten verfügbar.")}</p>
      ${market?.available ? `<div class="print-trend-bars market-bars">${market.monthly.map((month) => `<div><span style="height:${Math.max(4, Math.round(((month.searches || 0) / maxSearches) * 100))}%"></span><small>${escapeHtml(month.date.slice(2))}</small></div>`).join("")}</div><p class="muted">${escapeHtml(market.limitation)}</p>` : ""}
    </section>`;
}

function formatTrendValue(key, value) {
  if (["cost", "cpa"].includes(key)) return formatMoney(value);
  if (["ctr", "conversionRate"].includes(key)) return formatPercent(value);
  if (key === "roas") return Number(value || 0).toFixed(2);
  return formatNumber(value);
}

function signedPercent(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "kein Vergleich";
  return `${number > 0 ? "+" : ""}${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 }).format(number)} %`;
}

function renderVisualGuide(item, copyBlocks) {
  const badBlock = copyBlocks.find((block) => block.tone === "bad");
  const goodBlock = copyBlocks.find((block) => block.tone === "good") || copyBlocks.find((block) => block.tone !== "bad");
  const pathLabel = (item.navSteps || []).slice(0, 3).join(" > ") || item.where || "Google Ads Konto";
  const badText = badBlock ? `${badBlock.title}: ${(badBlock.lines || []).slice(0, 2).join(" / ")}` : "Schwache Einstellung im Konto erkennen";
  const goodText = goodBlock ? `${goodBlock.title}: ${(goodBlock.lines || []).slice(0, 3).join(" / ")}` : item.doThis || "Neue saubere Einstellung übernehmen";
  const finalText = item.success || item.expectedEffect || "Änderung speichern und Wirkung messen";

  return `
    <div class="visual-guide" aria-label="Bildanleitung für diese Maßnahme">
      <div class="visual-title">
        <strong>Google-Ads-Schrittbilder</strong>
        <span>Realitätsnahe Kontoansicht mit Markierungen</span>
      </div>
      <div class="visual-frames">
        ${renderVisualFrame("1", "Öffnen", pathLabel, "neutral", item)}
        ${renderVisualFrame("2", badBlock ? "Rot markiert entfernen" : "Bereich auswählen", badText, badBlock ? "bad" : "warn", item)}
        ${renderVisualFrame("3", "Grün eintragen", goodText, "good", item)}
      </div>
      <div class="visual-result">
        <span class="marker">4</span>
        <strong>Ergebnis prüfen</strong>
        <span>${escapeHtml(finalText)}</span>
      </div>
    </div>
  `;
}

function renderVisualFrame(number, title, text, tone, item) {
  const context = buildAdsFrameContext(item, text, tone, title);

  return `
    <div class="visual-frame ${escapeHtml(tone)}">
      <div class="ads-topbar">
        <span class="ads-logo">Ads</span>
        <span class="ads-search">Suchen · Tools · Hilfe</span>
        <span class="ads-account">Konto</span>
      </div>
      <div class="ads-shell">
        <nav class="ads-nav">
          ${["Übersicht", "Kampagnen", "Anzeigen", "Keywords", "Ziele"].map((label) => `<span class="${context.activeMenu === label ? "active" : ""}">${label}</span>`).join("")}
        </nav>
        <section class="ads-workspace">
          <div class="ads-breadcrumb">${escapeHtml(context.breadcrumb)}</div>
          <div class="ads-toolbar">
            <button type="button">${escapeHtml(context.primaryButton)}</button>
            <span>${escapeHtml(context.actionLabel)}</span>
          </div>
          <div class="ads-table">
            <div class="ads-row ads-head">
              <span>${escapeHtml(context.firstColumn)}</span><span>Status</span><span>${escapeHtml(context.valueColumn)}</span>
            </div>
            <div class="ads-row muted-row">
              <span>${escapeHtml(context.referenceRow)}</span><span>Aktiv</span><span>Bestehend</span>
            </div>
            <div class="ads-row target-row">
              <span>${escapeHtml(context.primaryLabel)}</span><span>${escapeHtml(context.statusLabel)}</span><span>${escapeHtml(context.shortText)}</span>
            </div>
          </div>
          <div class="ads-callout">
            <span class="marker">${escapeHtml(number)}</span>
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(context.shortText)}</small>
          </div>
        </section>
      </div>
    </div>
  `;
}

function buildAdsFrameContext(item, text, tone, frameTitle) {
  const navText = [...(item.navSteps || []), item.title, item.where, item.doThis, text].join(" ").toLowerCase();
  const activeMenu = detectActiveAdsMenu(navText);
  const section = {
    Übersicht: "Übersicht",
    Kampagnen: detectCampaignSubsection(navText),
    Anzeigen: navText.includes("asset") ? "Assets" : "Anzeigen",
    Keywords: navText.includes("suchbegriff") ? "Suchbegriffe" : "Keywords",
    Ziele: navText.includes("conversion") ? "Conversions" : "Ziele",
  }[activeMenu];
  const campaign = extractCampaignName(item, text);
  const shortText = shorten(cleanVisualText(text), tone === "neutral" ? 94 : 104);

  return {
    activeMenu,
    actionLabel: tone === "bad" ? "Pausieren / ausschließen" : tone === "good" ? "Speichern" : "Öffnen",
    breadcrumb: `Google Ads / ${section}`,
    firstColumn: activeMenu === "Keywords" ? "Suchbegriff" : activeMenu === "Ziele" ? "Conversion-Aktion" : activeMenu === "Anzeigen" ? "Anzeige" : "Kampagne",
    primaryButton: tone === "good" ? "+ Neu" : tone === "bad" ? "Bearbeiten" : "Öffnen",
    primaryLabel: buildPrimaryLabel(tone, activeMenu, campaign, text),
    referenceRow: campaign || "Gartenplanung Köln",
    shortText,
    statusLabel: tone === "bad" ? "Aktiv" : tone === "good" ? "Entwurf" : "Ausgewählt",
    valueColumn: activeMenu === "Ziele" ? "Zählung / Ziel" : activeMenu === "Keywords" ? "Kosten / Conversions" : "Anzeige / Eingabe",
  };
}

function detectActiveAdsMenu(text) {
  if (/conversion|formular|anruf|hauptziel|sekundär|sekundaer|beobachten/.test(text)) return "Ziele";
  if (/keyword|suchbegriff|negative|ausschlie/.test(text)) return "Keywords";
  if (/anzeige|asset|sitelink|zusatzinformation|performance max|pmax/.test(text)) return "Anzeigen";
  if (/kampagne|standort|zeitplan|gebot|budget|einstellung|zielseite|landingpage/.test(text)) return "Kampagnen";
  return "Übersicht";
}

function detectCampaignSubsection(text) {
  if (/standort/.test(text)) return "Standorte";
  if (/zeitplan|uhrzeit/.test(text)) return "Anzeigenzeitplan";
  if (/gebot|budget|einstellung/.test(text)) return "Einstellungen";
  return "Kampagnen";
}

function extractCampaignName(item, text) {
  const combined = [...(item.navSteps || []), text].join("\n");
  const explicit = combined.match(/Kampagne:\s*([^\n]+)/i)?.[1];
  if (explicit) return explicit.trim();
  const navCandidate = (item.navSteps || []).find((step) => !/google ads|öffnen|neue|vorlage|speichern|pausieren|anzeigen|assets|keywords|suchbegriffe|ziele|conversions|kampagne öffnen|einstellungen|standorte|zeitplan|gebote/i.test(step));
  if (navCandidate) return navCandidate;
  return (item.title.match(/:\s*(.+)$/)?.[1] || "").trim();
}

function buildPrimaryLabel(tone, activeMenu, campaign, text) {
  if (tone === "bad") {
    if (activeMenu === "Keywords") return "Ausschließen";
    if (activeMenu === "Ziele") return "Nicht als Hauptziel";
    return "Alt / schwach";
  }
  if (tone === "good") {
    if (activeMenu === "Keywords") return "Hinzufügen";
    if (activeMenu === "Ziele") return "Hauptziel";
    return "Neue Vorlage";
  }
  return campaign || shorten(cleanVisualText(text), 28) || "Konto öffnen";
}

function cleanVisualText(value) {
  return String(value || "")
    .replace(/^[^:]+:\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function renderCopyBlock(block) {
  return `
    <div class="copy-block ${escapeHtml(block.tone || "")}">
      <strong>${escapeHtml(block.title)}</strong>
      ${block.instruction ? `<p class="muted">${escapeHtml(block.instruction)}</p>` : ""}
      <pre>${escapeHtml((block.lines || []).join("\n"))}</pre>
    </div>
  `;
}

function shorten(value, maxLength) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function formatNumber(value) {
  return new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 }).format(value || 0);
}

function formatMoney(value) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(value || 0);
}

function formatPercent(value) {
  return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 }).format(value || 0)} %`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
