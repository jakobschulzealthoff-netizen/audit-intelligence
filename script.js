import { buildDemoGoogleAdsProfile } from "./demo-profile.js";
import { analyzeTrends } from "./trend-analysis.js";
import { applyActionQualityControls, buildAnalysisQuality, buildEvidenceRegister, buildSavingsEstimate } from "./quality-engine.js";

const $ = (selector) => document.querySelector(selector);

const dom = {
  form: $("#auditForm"),
  inferContextButton: $("#inferContextButton"),
  loadDemoCompanyButton: $("#loadDemoCompanyButton"),
  websiteHint: $("#websiteHint"),
  googleConnectButton: $("#googleConnectButton"),
  googleDisconnectButton: $("#googleDisconnectButton"),
  adsConnectionStatus: $("#adsConnectionStatus"),
  adsDataCoverage: $("#adsDataCoverage"),
  csvInput: $("#csvInput"),
  loadSampleCsvButton: $("#loadSampleCsvButton"),
  loadMediumSampleCsvButton: $("#loadMediumSampleCsvButton"),
  csvStatus: $("#csvStatus"),
  csvDiagnostics: $("#csvDiagnostics"),
  privacyConsent: $("#privacyConsent"),
  termsConsent: $("#termsConsent"),
  consentStatus: $("#consentStatus"),
  reportTitle: $("#reportTitle"),
  reportOutput: $("#reportOutput"),
  copyReportButton: $("#copyReportButton"),
  printReportButton: $("#printReportButton"),
  assistantForm: $("#assistantForm"),
  assistantQuestion: $("#assistantQuestion"),
  assistantMessages: $("#assistantMessages"),
  assistantPanel: $("#assistantPanel"),
  assistantToggle: $("#assistantToggle"),
  assistantClose: $("#assistantClose"),
  quickPrompts: document.querySelectorAll("[data-question]"),
};

const fields = {
  website: $("#websiteUrl"),
  industry: $("#industry"),
  region: $("#region"),
  context: $("#businessContext"),
  monthlyBudget: $("#monthlyBudget"),
  conversionValue: $("#conversionValue"),
  businessGoal: $("#businessGoal"),
  analysisWindow: $("#analysisWindow"),
  leadName: $("#leadName"),
  leadEmail: $("#leadEmail"),
  leadCompany: $("#leadCompany"),
  adsCustomerId: $("#adsCustomerId"),
  adsLoginCustomerId: $("#adsLoginCustomerId"),
  adsAccessMode: $("#adsAccessMode"),
  adsAccessibleCustomers: $("#adsAccessibleCustomers"),
};

const state = {
  csvRows: [],
  csvSummary: null,
  adsConnection: null,
  adsInsights: null,
  trendAnalysis: null,
  googleAdsStatus: null,
  pdfObjectUrl: "",
  printReportUrl: "druck-report.html",
  lastReportText: "",
  lastProfile: null,
  lastReport: null,
};

const benchmarks = {
  local_service: {
    label: "Lokaler Dienstleister",
    ctr: 4,
    conversionRate: 5,
    cpaLabel: "Kosten pro Anfrage",
    goodCpa: 80,
    commonIssues: ["lokale Suchbegriffe", "Telefon-Tracking", "Standortausrichtung", "Landingpage-Formular"],
  },
  b2b: {
    label: "B2B / SaaS",
    ctr: 3,
    conversionRate: 2.5,
    cpaLabel: "Kosten pro Lead",
    goodCpa: 180,
    commonIssues: ["Lead-Qualität", "CRM-Rückspielung", "Long-Tail-Keywords", "Demo-Conversion"],
  },
  ecommerce: {
    label: "E-Commerce",
    ctr: 2.5,
    conversionRate: 2,
    cpaLabel: "Kosten pro Kauf",
    goodCpa: 35,
    commonIssues: ["Shopping-Feed", "ROAS-Ziele", "Merchant Center", "Produktmargen"],
  },
  health: {
    label: "Gesundheit / Praxis",
    ctr: 4.5,
    conversionRate: 4,
    cpaLabel: "Kosten pro Termin",
    goodCpa: 70,
    commonIssues: ["Terminbuchung", "lokale Relevanz", "Vertrauenssignale", "Anruf-Conversions"],
  },
  craft: {
    label: "Handwerk",
    ctr: 4,
    conversionRate: 5,
    cpaLabel: "Kosten pro Anfrage",
    goodCpa: 90,
    commonIssues: ["Notdienst-Suchbegriffe", "Einzugsgebiet", "negative Keywords", "mobile Landingpage"],
  },
};

const aliases = {
  name: ["kampagne", "campaign", "keyword", "suchbegriff", "suchbegriff_keyword", "search_term", "anzeigengruppe", "ad_group"],
  clicks: ["klicks", "clicks", "interaktionen", "interactions"],
  impressions: ["impr", "impressionen", "impressions"],
  cost: ["kosten", "cost", "costs", "währungskosten", "waehrungskosten"],
  conversions: ["conversions", "conv", "conversion", "conversions_all", "alle_conversions"],
  ctr: ["ctr", "interaktionsrate", "click-through-rate"],
  conversionRate: ["conv-rate", "conversion_rate", "conversion-rate", "conversionrate", "conv_rate"],
  conversionValue: ["conv-wert", "conversion_value", "conversion-value", "conv_value", "wert_conv", "conversion_wert"],
  avgCpc: ["durchschn_cpc", "avg_cpc", "average_cpc", "durchschnittlicher_cpc"],
  budget: ["budget", "tagesbudget", "daily_budget"],
  roas: ["roas", "conv-wert/kosten", "conversion_value/cost"],
  campaignType: ["kampagnentyp", "campaign_type", "typ"],
  device: ["gerät", "geraet", "device", "devices"],
  location: ["standort", "location", "region", "stadt"],
  status: ["status", "kampagnenstatus", "campaign_status"],
  bidStrategy: ["gebotsstrategie", "bid_strategy", "bid_strategy_type"],
};

init();

async function init() {
  bindEventHandlers();
  updateConsentStatus();
  if (isExplicitDemoRun()) {
    await maybeRunDemoTest();
  } else {
    await initializeGoogleAdsConnection();
  }
}

function bindEventHandlers() {
  dom.csvInput.addEventListener("change", handleCsvChange);
  dom.googleConnectButton.addEventListener("click", handleGoogleAdsConnect);
  dom.googleDisconnectButton.addEventListener("click", handleGoogleAdsDisconnect);
  fields.adsAccessibleCustomers.addEventListener("change", handleAccessibleCustomerSelect);
  dom.loadSampleCsvButton.addEventListener("click", handleSampleCsvLoad);
  dom.loadMediumSampleCsvButton.addEventListener("click", handleMediumSampleCsvLoad);
  dom.inferContextButton.addEventListener("click", handleContextInference);
  dom.loadDemoCompanyButton.addEventListener("click", handleDemoCompanyLoad);
  dom.privacyConsent.addEventListener("change", updateConsentStatus);
  dom.termsConsent.addEventListener("change", updateConsentStatus);
  dom.form.addEventListener("submit", handleAuditSubmit);
  dom.reportOutput.addEventListener("click", handleReportClick);
  dom.copyReportButton.addEventListener("click", handleCopyReport);
  dom.printReportButton.addEventListener("click", handlePrintReport);
  dom.assistantForm.addEventListener("submit", handleAssistantSubmit);
  dom.assistantToggle.addEventListener("click", toggleAssistant);
  dom.assistantClose.addEventListener("click", closeAssistant);
  dom.quickPrompts.forEach((button) => {
    button.addEventListener("click", () => askAssistant(button.dataset.question));
  });
}

async function handleCsvChange() {
  const file = dom.csvInput.files?.[0];
  if (!file) return;

  const text = await file.text();
  processCsvText(text, file.name);
}

async function initializeGoogleAdsConnection() {
  dom.adsConnectionStatus.textContent = "Google-OAuth- und API-Konfiguration wird geprüft...";

  try {
    const response = await fetch("/api/google-ads/status", { cache: "no-store" });
    const status = await response.json();
    state.googleAdsStatus = status;
    renderGoogleAdsStatus(status);
  } catch {
    dom.adsConnectionStatus.textContent = "Google-Ads-Verbindungsstatus konnte nicht gelesen werden. Läuft der Node-Server?";
    dom.googleConnectButton.textContent = "Verbindung erneut prüfen";
  }
}

function renderGoogleAdsStatus(status) {
  if (!status.configured) {
    const missing = (status.missing || []).join(", ");
    dom.adsConnectionStatus.textContent = `API-Konfiguration fehlt${missing ? `: ${missing}` : "."}`;
    dom.googleConnectButton.textContent = "Setup erforderlich";
    dom.googleConnectButton.disabled = true;
    dom.adsDataCoverage.innerHTML = `
      <strong>Google-Ads-API noch nicht konfiguriert</strong>
      <span>Lege Client-ID, Client-Secret und Developer-Token serverseitig in der .env-Datei ab.</span>
      <span>Registrierte OAuth-Redirect-URL: ${escapeHtml(status.redirectUri || "siehe .env.example")}</span>
      <a href="google-ads-setup.html" target="_blank" rel="noreferrer">Setup-Anleitung öffnen</a>
    `;
    return;
  }

  dom.googleConnectButton.disabled = false;
  if (!status.authenticated) {
    dom.adsConnectionStatus.textContent = status.error ? `OAuth-Verbindung abgelaufen: ${status.error}` : "Noch nicht mit Google verbunden.";
    dom.googleConnectButton.textContent = "Mit Google verbinden";
    dom.googleDisconnectButton.hidden = true;
    fields.adsAccessibleCustomers.disabled = true;
    return;
  }

  const accounts = status.accessibleCustomerIds || [];
  dom.adsConnectionStatus.textContent = `Google OAuth verbunden · ${accounts.length} direkt zugängliche${accounts.length === 1 ? "s" : ""} Konto${accounts.length === 1 ? "" : "en"}`;
  dom.googleConnectButton.textContent = "Kontodaten einlesen";
  dom.googleDisconnectButton.hidden = false;
  renderAccessibleCustomers(accounts);
  if (accounts.length === 1 && !fields.adsCustomerId.value) fields.adsCustomerId.value = accounts[0];
  dom.adsDataCoverage.innerHTML = `
    <strong>OAuth verbunden · Lesezugriff</strong>
    <span>Wähle ein direkt zugängliches Konto oder trage Kundennummer und optional die MCC-Login-Kundennummer ein.</span>
    <span>Es werden ausschließlich Reporting-Daten gelesen; Mutationen sind im Backend nicht implementiert.</span>
  `;
}

function renderAccessibleCustomers(accounts) {
  fields.adsAccessibleCustomers.innerHTML = [
    '<option value="">Konto auswählen oder Nummer manuell eingeben</option>',
    ...accounts.map((id) => `<option value="${escapeHtml(id)}">${escapeHtml(id)}</option>`),
  ].join("");
  fields.adsAccessibleCustomers.disabled = accounts.length === 0;
}

function handleAccessibleCustomerSelect() {
  if (fields.adsAccessibleCustomers.value) fields.adsCustomerId.value = fields.adsAccessibleCustomers.value;
}

async function handleGoogleAdsConnect() {
  if (!state.googleAdsStatus?.configured) {
    await initializeGoogleAdsConnection();
    return;
  }

  if (!state.googleAdsStatus.authenticated) {
    window.location.assign("/api/google-ads/oauth/start");
    return;
  }

  await loadLiveGoogleAdsAccount();
}

async function loadLiveGoogleAdsAccount() {
  const customerId = fields.adsCustomerId.value.trim();
  if (!/^\d{3}-?\d{3}-?\d{4}$/.test(customerId)) {
    dom.adsConnectionStatus.textContent = "Bitte eine gültige zehnstellige Google-Ads-Kundennummer auswählen oder eingeben.";
    fields.adsCustomerId.focus();
    return;
  }

  dom.adsConnectionStatus.textContent = "Google-Ads-Kontodaten der letzten 30 Tage werden gelesen...";
  dom.googleConnectButton.disabled = true;

  try {
    const response = await fetch("/api/google-ads/account-data", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        customerId,
        loginCustomerId: fields.adsLoginCustomerId.value.trim(),
      }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Google-Ads-Konto konnte nicht gelesen werden.");
    applyGoogleAdsProfile(payload, { demo: false });
  } catch (error) {
    dom.adsConnectionStatus.textContent = `Kontodaten konnten nicht gelesen werden: ${error.message}`;
    dom.googleConnectButton.textContent = "Erneut versuchen";
    dom.googleConnectButton.disabled = false;
  }
}

async function loadDemoGoogleAdsProfile() {
  dom.adsConnectionStatus.textContent = "Ausdrücklich gestartetes Beispielprofil wird geladen...";
  try {
    const response = await fetch("/api/google-ads-demo-profile", { cache: "no-store" });
    if (!response.ok) throw new Error("Demo-Profil konnte nicht gelesen werden.");
    applyGoogleAdsProfile(await response.json(), { demo: true });
  } catch {
    applyGoogleAdsProfile(buildDemoGoogleAdsProfile(), { demo: true });
  }
}

async function handleGoogleAdsDisconnect() {
  await fetch("/api/google-ads/disconnect", { method: "POST" }).catch(() => null);
  state.adsConnection = null;
  state.adsInsights = null;
  state.trendAnalysis = null;
  state.googleAdsStatus = null;
  fields.adsAccessibleCustomers.innerHTML = '<option value="">Nach OAuth-Verbindung auswählen</option>';
  fields.adsAccessibleCustomers.disabled = true;
  dom.googleDisconnectButton.hidden = true;
  await initializeGoogleAdsConnection();
}

function applyGoogleAdsProfile(payload, { demo }) {
  state.adsConnection = payload;
  state.adsInsights = buildAdsInsights(payload);
  state.trendAnalysis = analyzeTrends(payload.trendData, payload.marketTrendData);
  const rows = payload.rows ?? [];
  const csvText = rowsToCsv(rows);
  processCsvText(csvText, demo ? "Google Ads Demo-Profil" : "Google Ads API Live-Verbindung");
  fields.adsCustomerId.value = payload.customerId ?? "";
  fields.adsLoginCustomerId.value = payload.loginCustomerId ?? "";
  fields.adsAccessMode.value = "read_only";
  dom.adsConnectionStatus.textContent = demo
    ? `${payload.accountName} als Beispielprofil geladen · ${rows.length} Demo-Leistungszeilen`
    : `${payload.accountName} verbunden · ${rows.length} Kampagnenzeilen aus den letzten 30 Tagen`;
  const warnings = payload.warnings?.length ? `<span>Teilabfragen mit Hinweis: ${payload.warnings.map(escapeHtml).join(" · ")}</span>` : "";
  dom.adsDataCoverage.innerHTML = `
    <strong>${demo ? "Demo-Datenabdeckung" : `Live-Datenabdeckung · ${escapeHtml(payload.source || "Google Ads API")}`}</strong>
    <span>${escapeHtml((payload.coverage || []).join(", "))}</span>
    <span>${demo ? "Diese Daten sind simuliert und enthalten keine echten Kundendaten." : "Read-only: Das Konto wurde nicht verändert. Analysezeitraum: letzte 30 Tage."}</span>
    ${warnings}
  `;
  dom.googleConnectButton.textContent = demo ? "Beispielprofil geladen" : "Kontodaten aktualisieren";
  dom.googleConnectButton.disabled = false;
}

function buildAdsInsights(payload) {
  const weakSearchTerms = (payload.searchTerms ?? []).filter((item) => item.conversions === 0 || ["niedrig", "falsch"].includes(item.intent));
  const weakAds = (payload.ads ?? []).filter((item) => item.weakness);
  const weakConversions = (payload.conversionActions ?? []).filter((item) => item.primary && /seite|page|aufruf/i.test(`${item.category} ${item.name}`));
  const lowEfficiencyLocations = (payload.locations ?? []).filter((item) => item.cost > 100 && item.conversions <= 1);
  const lowEfficiencyTimes = (payload.schedule ?? []).filter((item) => item.cost > 100 && item.conversions <= 2);
  const landingIssues = (payload.landingPages ?? []).filter((item) => item.issue);

  return {
    coverage: payload.coverage ?? [],
    weakSearchTerms,
    weakAds,
    weakConversions,
    lowEfficiencyLocations,
    lowEfficiencyTimes,
    landingIssues,
  };
}

function rowsToCsv(rows) {
  const headers = ["Kampagne", "Kampagnentyp", "Gebotsstrategie", "Klicks", "Impr.", "Kosten", "Conversions", "Conv-Wert", "CTR", "Conv.-Rate"];
  const lines = rows.map((row) =>
    [
      row.name,
      row.campaignType,
      row.bidStrategy,
      row.clicks,
      row.impressions,
      String(row.cost).replace(".", ","),
      row.conversions,
      String(row.conversionValue).replace(".", ","),
      `${String(row.ctr).replace(".", ",")}%`,
      `${String(row.conversionRate).replace(".", ",")}%`,
    ].join(";"),
  );
  return [headers.join(";"), ...lines].join("\n");
}

async function handleSampleCsvLoad() {
  await loadCsvFromPath("samples/google-ads-sample.csv", "Demo: google-ads-sample.csv");
}

async function handleMediumSampleCsvLoad() {
  await loadCsvFromPath("samples/google-ads-medium-sample.csv", "Demo: google-ads-medium-sample.csv");
}

async function loadCsvFromPath(path, label) {
  dom.csvStatus.textContent = "Beispieldaten werden geladen...";
  try {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error("Beispiel-CSV konnte nicht geladen werden.");
    const text = await response.text();
    processCsvText(text, label);
  } catch {
    dom.csvStatus.textContent = "Beispieldaten konnten nicht geladen werden. Bitte die Seite über den lokalen Server öffnen.";
  }
}

function processCsvText(text, sourceName = "CSV") {
  state.csvRows = parseCsv(text);
  state.csvSummary = summarizeRows(state.csvRows);
  dom.csvStatus.textContent = `${sourceName}: ${state.csvRows.length} Datenzeilen erkannt · ${state.csvSummary.detectedColumns.join(", ") || "keine Kernspalten"} erkannt`;
  renderCsvDiagnostics(state.csvSummary);
}

function handleDemoCompanyLoad() {
  fields.website.value = "https://galabau-mustermann.de";
  fields.industry.value = "local_service";
  fields.region.value = "Köln + 30 km";
  fields.context.value = "Galabau Mustermann ist ein regionaler Garten- und Landschaftsbauer für Gartenplanung, Terrassenbau, Gartenpflege und hochwertige Außenanlagen. Wertvolle Kunden sind private Eigentümer mit konkretem Projekt, Beratungswunsch und Budget ab 5.000 Euro.";
  fields.monthlyBudget.value = "4200";
  fields.conversionValue.value = "900";
  fields.businessGoal.value = "local";
  fields.analysisWindow.value = "letzte 30 Tage";
  fields.leadName.value = "Lea Hoffmann";
  fields.leadEmail.value = "max@galabau-mustermann.de";
  fields.leadCompany.value = "Galabau Mustermann";
  dom.websiteHint.textContent = "Fiktives Demo-Unternehmen geladen: Galabau Mustermann";
}

async function handlePrintReport(event) {
  if (!state.lastReport) {
    event.preventDefault();
    dom.printReportButton.textContent = "Erst Audit";
    window.setTimeout(() => {
      dom.printReportButton.textContent = "PDF speichern";
    }, 1400);
    return;
  }

  const company = state.lastProfile?.leadCompany || state.lastProfile?.website || "Google Ads Audit";
  const payload = buildPrintPayload(company);
  localStorage.setItem("audit-print-report", JSON.stringify(payload));

  const printUrl = state.printReportUrl.includes("?report=") ? state.printReportUrl : await persistPrintReport(payload);
  dom.printReportButton.setAttribute("href", printUrl);
  renderPdfExportPanel(printUrl, `${slugify(company)}-google-ads-audit.pdf`);
  dom.printReportButton.textContent = "Druckseite geöffnet";
  window.setTimeout(() => {
    dom.printReportButton.textContent = "PDF speichern";
  }, 1400);
}

function buildPrintPayload(company) {
  return {
    createdAt: new Date().toISOString(),
    company,
    profile: state.lastProfile,
    report: state.lastReport,
    summary: state.csvSummary,
  };
}

async function persistPrintReport(payload) {
  try {
    const response = await fetch("/api/print-report", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error("Druckreport konnte nicht gespeichert werden.");
    const result = await response.json();
    state.printReportUrl = `druck-report.html?report=${encodeURIComponent(result.id)}`;
  } catch {
    state.printReportUrl = `druck-report.html?report=${encodeURIComponent(slugify(payload.company))}`;
  }
  dom.printReportButton.setAttribute("href", state.printReportUrl);
  return state.printReportUrl;
}

function renderPdfExportPanel(url, fileName) {
  if (state.pdfObjectUrl) URL.revokeObjectURL(state.pdfObjectUrl);
  state.pdfObjectUrl = "";

  let panel = $("#pdfExportPanel");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "pdfExportPanel";
    panel.className = "pdf-export-panel";
    dom.reportOutput.before(panel);
  }

  panel.innerHTML = `
    <div>
      <strong>Druckseite ist bereit</strong>
      <span>Der vollständige Audit-Report öffnet in einer neuen A4-HTML-Seite. Dort kann er sauber gedruckt oder als PDF gespeichert werden.</span>
    </div>
    <div class="pdf-export-actions">
      <a class="small-action" href="${escapeHtml(url)}" target="_blank" rel="noreferrer">Druckseite öffnen</a>
      <span class="pdf-file-hint">Empfohlener Dateiname: ${escapeHtml(fileName)}</span>
    </div>
  `;
}

function buildAuditPdf(title, reportText) {
  const now = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date());
  const rawLines = [title, `Erstellt: ${now}`, "", ...reportText.split(/\r?\n/)];
  const lines = rawLines.flatMap((line) => wrapPdfLine(line, 92));
  const pages = chunkLines(lines, 54);
  const objects = [];
  const pageObjectIds = [];

  const addObject = (content) => {
    objects.push(content);
    return objects.length;
  };

  addObject("<< /Type /Catalog /Pages 2 0 R >>");
  addObject("");
  const fontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");

  pages.forEach((pageLines) => {
    const content = buildPdfPageStream(pageLines);
    const contentId = addObject(`<< /Length ${byteLength(content)} >>\nstream\n${content}\nendstream`);
    const pageId = addObject(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    pageObjectIds.push(pageId);
  });

  objects[1] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>`;

  let pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return binaryStringToBytes(pdf);
}

function buildPdfPageStream(lines) {
  const commands = ["BT", "/F1 10 Tf", "46 800 Td", "13 TL"];
  lines.forEach((line, index) => {
    if (index > 0) commands.push("T*");
    commands.push(`${pdfLiteral(line)} Tj`);
  });
  commands.push("ET");
  return commands.join("\n");
}

function wrapPdfLine(line, maxLength) {
  const normalized = String(line || "").trim();
  if (!normalized) return [""];
  const words = normalized.split(/\s+/);
  const lines = [];
  let current = "";

  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxLength && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  });

  if (current) lines.push(current);
  return lines;
}

function chunkLines(lines, size) {
  const chunks = [];
  for (let index = 0; index < lines.length; index += size) {
    chunks.push(lines.slice(index, index + size));
  }
  return chunks.length ? chunks : [["Kein Reportinhalt vorhanden."]];
}

function pdfLiteral(value) {
  let output = "(";
  toWinAnsiBytes(value).forEach((byte) => {
    if (byte === 40 || byte === 41 || byte === 92) output += `\\${String.fromCharCode(byte)}`;
    else if (byte < 32 || byte > 126) output += `\\${byte.toString(8).padStart(3, "0")}`;
    else output += String.fromCharCode(byte);
  });
  return `${output})`;
}

function toWinAnsiBytes(value) {
  const special = {
    "€": 128,
    "„": 132,
    "…": 133,
    "‘": 145,
    "’": 146,
    "“": 147,
    "”": 148,
    "•": 149,
    "–": 150,
    "—": 151,
    "™": 153,
  };

  return [...String(value)].map((char) => {
    if (special[char]) return special[char];
    const code = char.charCodeAt(0);
    return code <= 255 ? code : 63;
  });
}

function byteLength(binaryString) {
  return binaryString.length;
}

function binaryStringToBytes(binaryString) {
  const bytes = new Uint8Array(binaryString.length);
  for (let index = 0; index < binaryString.length; index += 1) {
    bytes[index] = binaryString.charCodeAt(index) & 255;
  }
  return bytes;
}

function slugify(value) {
  return String(value || "audit-report")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "audit-report";
}

function renderCsvDiagnostics(summary) {
  const missing = summary.missingCoreColumns.map((group) => columnLabels[group] ?? group);
  const statusLabel = {
    ready: "Belastbar",
    limited: "Eingeschränkt",
    blocked: "Nicht belastbar",
  }[summary.qualityGate.status];

  dom.csvDiagnostics.innerHTML = `
    <strong>${escapeHtml(summary.reportType)} · ${statusLabel}</strong>
    <span>Daten-Vertrauen: ${summary.dataQuality}/100 · Confidence: ${summary.qualityGate.confidence}</span>
    <span>Erkannte Spalten: ${summary.detectedColumns.join(", ") || "keine"}</span>
    <span>${missing.length ? `Fehlt: ${missing.join(", ")}` : "Alle Kernspalten vorhanden."}</span>
  `;
}

function handleContextInference() {
  const website = fields.website.value.trim();
  const industry = fields.industry.value;
  const region = fields.region.value.trim();
  const context = inferWebsiteContext(website, industry, region);
  fields.context.value = context;
  dom.websiteHint.textContent = "Kontext lokal aus URL, Branche und Zielregion vorgeschlagen";
}

function handleAuditSubmit(event) {
  event.preventDefault();

  const profile = collectProfile();
  const report = buildReport(profile, state.csvSummary);
  state.lastProfile = profile;
  state.lastReport = report;
  renderReport(profile, report);
}

async function handleCopyReport() {
  if (!state.lastReportText) return;
  try {
    await navigator.clipboard.writeText(state.lastReportText);
    dom.copyReportButton.textContent = "Kopiert";
  } catch {
    dom.copyReportButton.textContent = "Markieren";
  }
  window.setTimeout(() => {
    dom.copyReportButton.textContent = "Kopieren";
  }, 1400);
}

async function handleReportClick(event) {
  const copyButton = event.target.closest("[data-copy]");
  if (copyButton) {
    const card = copyButton.closest(".copy-card");
    const text = card?.querySelector("pre")?.innerText ?? "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      copyButton.textContent = "Kopiert";
    } catch {
      copyButton.textContent = "Markieren";
    }
    window.setTimeout(() => {
      copyButton.textContent = "Kopieren";
    }, 1400);
    return;
  }

  const statusButton = event.target.closest("[data-action-status]");
  if (statusButton) {
    const group = statusButton.closest(".action-status");
    group?.querySelectorAll("button").forEach((button) => button.classList.remove("active"));
    statusButton.classList.add("active");
    return;
  }

  const viewButton = event.target.closest("[data-report-view]");
  if (viewButton) {
    const view = viewButton.dataset.reportView;
    dom.reportOutput.classList.remove("view-short", "view-beginner", "view-expert");
    dom.reportOutput.classList.add(`view-${view}`);
    viewButton.closest(".report-view-toggle")?.querySelectorAll("button").forEach((button) => button.classList.remove("active"));
    viewButton.classList.add("active");
  }
}

function handleAssistantSubmit(event) {
  event.preventDefault();
  const question = dom.assistantQuestion.value.trim();
  if (!question) return;
  askAssistant(question);
  dom.assistantQuestion.value = "";
}

function toggleAssistant() {
  const isOpen = dom.assistantPanel.classList.toggle("open");
  dom.assistantPanel.setAttribute("aria-hidden", String(!isOpen));
  dom.assistantToggle.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) dom.assistantQuestion.focus();
}

function closeAssistant() {
  dom.assistantPanel.classList.remove("open");
  dom.assistantPanel.setAttribute("aria-hidden", "true");
  dom.assistantToggle.setAttribute("aria-expanded", "false");
}

function askAssistant(question) {
  if (!dom.assistantPanel.classList.contains("open")) toggleAssistant();
  appendAssistantMessage(question, "user");
  appendAssistantMessage(answerAuditQuestion(question), "assistant");
}

function appendAssistantMessage(message, role) {
  const node = document.createElement("div");
  node.className = `assistant-message ${role}`;
  node.textContent = message;
  dom.assistantMessages.append(node);
  dom.assistantMessages.scrollTop = dom.assistantMessages.scrollHeight;
}

function collectProfile() {
  return {
    website: fields.website.value.trim(),
    industry: fields.industry.value,
    region: fields.region.value.trim(),
    context: fields.context.value.trim(),
    monthlyBudget: readLooseNumber(fields.monthlyBudget.value),
    conversionValue: readLooseNumber(fields.conversionValue.value),
    businessGoal: fields.businessGoal.value,
    analysisWindow: fields.analysisWindow.value.trim(),
    leadName: fields.leadName.value.trim(),
    leadEmail: fields.leadEmail.value.trim(),
    leadCompany: fields.leadCompany.value.trim(),
    adsConnected: Boolean(state.adsConnection),
    adsAccountName: state.adsConnection?.accountName ?? "",
    adsCustomerId: fields.adsCustomerId.value.trim(),
    adsAccessMode: fields.adsAccessMode.value,
    privacyConsent: dom.privacyConsent.checked,
    termsConsent: dom.termsConsent.checked,
  };
}

function updateConsentStatus() {
  const ready = dom.privacyConsent.checked && dom.termsConsent.checked;
  dom.consentStatus.textContent = ready ? "Rechtliche Freigabe für diesen Audit bestätigt" : "Zustimmung erforderlich";
  dom.consentStatus.classList.toggle("ready", ready);
}

async function maybeRunDemoTest() {
  const params = new URLSearchParams(window.location.search);
  if (!isExplicitDemoRun()) return;

  handleDemoCompanyLoad();
  await loadDemoGoogleAdsProfile();
  dom.privacyConsent.checked = true;
  dom.termsConsent.checked = true;
  updateConsentStatus();

  const profile = collectProfile();
  const report = buildReport(profile, state.csvSummary);
  state.lastProfile = profile;
  state.lastReport = report;
  renderReport(profile, report);

  if (params.get("demo") === "sample") {
    dom.reportTitle.textContent = "Beispiel-Audit für Galabau Mustermann";
    dom.reportOutput.scrollIntoView({ block: "start" });
    return;
  }

  const focusPlan = () => {
    [...document.querySelectorAll("h3")]
      .find((node) => node.textContent.includes("Vollständiger Konto-Umbauplan"))
      ?.scrollIntoView({ block: "start" });
  };
  window.setTimeout(focusPlan, 100);
}

function isExplicitDemoRun() {
  const params = new URLSearchParams(window.location.search);
  return params.get("demo") === "sample" || params.get("testlauf") === "auto" || params.get("autorun") === "1";
}


function inferWebsiteContext(website, industry, region) {
  const benchmark = benchmarks[industry] ?? benchmarks.local_service;
  const host = normalizeHost(website);
  const businessName = host ? host.split(".")[0].replace(/[-_]/g, " ") : "Das Unternehmen";
  const likelyFocus = benchmark.commonIssues.join(", ");
  const targetRegion = region || "der angegebenen Zielregion";

  return `${capitalize(businessName)} wirkt nach ${benchmark.label}. Für den Audit sollten Angebot, Zielgruppe, Marge und wertvolle Conversion definiert werden. Besonders relevant sind ${likelyFocus}. Zielregion: ${targetRegion}.`;
}

function normalizeHost(website) {
  try {
    return new URL(website).hostname.replace(/^www\./, "");
  } catch {
    return website.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  }
}

function parseCsv(text) {
  const cleanText = text.replace(/^\uFEFF/, "").trim();
  if (!cleanText) return [];
  const lines = cleanText.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];

  const separator = detectSeparator(lines[0]);
  const headers = splitCsvLine(lines[0], separator).map(normalizeHeader);

  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line, separator);
    return headers.reduce((row, header, index) => {
      row[header] = values[index] ?? "";
      return row;
    }, {});
  });
}

function detectSeparator(headerLine) {
  const commaCount = (headerLine.match(/,/g) || []).length;
  const semicolonCount = (headerLine.match(/;/g) || []).length;
  const tabCount = (headerLine.match(/\t/g) || []).length;
  if (tabCount > commaCount && tabCount > semicolonCount) return "\t";
  return semicolonCount > commaCount ? ";" : ",";
}

function splitCsvLine(line, separator) {
  const cells = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && next === '"') {
      current += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === separator && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

function normalizeHeader(header) {
  return header
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[()]/g, "")
    .replace(/[^\wäöüß%/-]/gi, "")
    .replace(/^_+|_+$/g, "");
}

function summarizeRows(rows) {
  const detectedColumns = detectColumns(rows);
  const detectedGroups = detectColumnGroups(rows);
  const metrics = rows.map((row) => ({
    name: readString(row, aliases.name) || "Eintrag",
    clicks: readNumber(row, aliases.clicks),
    impressions: readNumber(row, aliases.impressions),
    cost: readNumber(row, aliases.cost),
    conversions: readNumber(row, aliases.conversions),
    conversionValue: readNumber(row, aliases.conversionValue),
    avgCpc: readNumber(row, aliases.avgCpc),
    budget: readNumber(row, aliases.budget),
    roas: readNumber(row, aliases.roas),
    ctr: readPercent(row, aliases.ctr),
    conversionRate: readPercent(row, aliases.conversionRate),
    campaignType: readString(row, aliases.campaignType),
    device: readString(row, aliases.device),
    location: readString(row, aliases.location),
    status: readString(row, aliases.status),
    bidStrategy: readString(row, aliases.bidStrategy),
  }));

  const totals = metrics.reduce(
    (sum, row) => {
      sum.clicks += row.clicks;
      sum.impressions += row.impressions;
      sum.cost += row.cost;
      sum.conversions += row.conversions;
      sum.conversionValue += row.conversionValue;
      return sum;
    },
    { clicks: 0, impressions: 0, cost: 0, conversions: 0, conversionValue: 0 },
  );

  const ctr = totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : average(metrics, "ctr");
  const conversionRate = totals.clicks > 0 ? (totals.conversions / totals.clicks) * 100 : average(metrics, "conversionRate");
  const cpa = totals.conversions > 0 ? totals.cost / totals.conversions : 0;
  const avgCpc = totals.clicks > 0 ? totals.cost / totals.clicks : average(metrics, "avgCpc");
  const roas = totals.cost > 0 && totals.conversionValue > 0 ? totals.conversionValue / totals.cost : average(metrics, "roas");
  const zeroConversionCost = metrics.filter((row) => row.cost > 0 && row.conversions === 0).reduce((sum, row) => sum + row.cost, 0);
  const lowVolumeCost = metrics.filter((row) => row.clicks < 5 && row.cost > 0).reduce((sum, row) => sum + row.cost, 0);
  const wastedRows = metrics
    .filter((row) => row.cost > 0 && row.conversions === 0)
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 7);
  const weakCtrRows = metrics
    .filter((row) => row.impressions >= 100 && row.ctr > 0 && row.ctr < 2)
    .sort((a, b) => a.ctr - b.ctr)
    .slice(0, 5);
  const bestRows = metrics
    .filter((row) => row.conversions > 0)
    .sort((a, b) => b.conversions - a.conversions || a.cost / Math.max(a.conversions, 1) - b.cost / Math.max(b.conversions, 1))
    .slice(0, 5);
  const campaignTypes = uniqueValues(metrics.map((row) => row.campaignType));
  const bidStrategies = uniqueValues(metrics.map((row) => row.bidStrategy));
  const devices = aggregateBy(metrics, "device").slice(0, 5);
  const locations = aggregateBy(metrics, "location").slice(0, 5);
  const requiredGroups = ["clicks", "impressions", "cost", "conversions"];
  const missingCoreColumns = requiredGroups.filter((group) => !detectedGroups.includes(group));
  const reportType = detectReportType(detectedGroups, metrics);
  const intentBreakdown = analyzeSearchIntent(metrics);
  const dataQuality = scoreDataQuality({
    rowCount: rows.length,
    detectedColumns,
    missingCoreColumns,
    totals,
    hasConversionValue: totals.conversionValue > 0,
    hasCampaignType: campaignTypes.length > 0,
  });
  const qualityGate = buildQualityGate({ dataQuality, missingCoreColumns, totals, rowCount: rows.length });

  return {
    detectedColumns,
    detectedGroups,
    missingCoreColumns,
    reportType,
    qualityGate,
    dataQuality,
    totals,
    ctr,
    conversionRate,
    cpa,
    avgCpc,
    roas,
    zeroConversionCost,
    lowVolumeCost,
    wastedRows,
    weakCtrRows,
    bestRows,
    campaignTypes,
    bidStrategies,
    devices,
    locations,
    intentBreakdown,
    rowCount: rows.length,
  };
}

function detectColumnGroups(rows) {
  const first = rows[0] ?? {};
  return Object.keys(aliases).filter((group) => aliases[group].some((alias) => first[alias] !== undefined));
}

function detectColumns(rows) {
  return detectColumnGroups(rows).map((group) => columnLabels[group]);
}

const columnLabels = {
  name: "Name",
  clicks: "Klicks",
  impressions: "Impressionen",
  cost: "Kosten",
  conversions: "Conversions",
  ctr: "CTR",
  conversionRate: "Conversion-Rate",
  conversionValue: "Conversion-Wert",
  avgCpc: "Ø CPC",
  budget: "Budget",
  roas: "ROAS",
  campaignType: "Kampagnentyp",
  device: "Gerät",
  location: "Standort",
  status: "Status",
  bidStrategy: "Gebotsstrategie",
};

function uniqueValues(values) {
  return [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))];
}

function aggregateBy(metrics, key) {
  const grouped = new Map();
  metrics.forEach((row) => {
    const label = String(row[key] || "").trim();
    if (!label) return;
    const current = grouped.get(label) ?? { label, cost: 0, clicks: 0, conversions: 0 };
    current.cost += row.cost;
    current.clicks += row.clicks;
    current.conversions += row.conversions;
    grouped.set(label, current);
  });
  return [...grouped.values()].sort((a, b) => b.cost - a.cost);
}

function scoreDataQuality({ rowCount, detectedColumns, missingCoreColumns, totals, hasConversionValue, hasCampaignType }) {
  let score = 35;
  score += Math.min(20, rowCount * 2);
  score += Math.min(25, detectedColumns.length * 3);
  score -= missingCoreColumns.length * 10;
  if (totals.conversions > 0) score += 10;
  if (hasConversionValue) score += 5;
  if (hasCampaignType) score += 5;
  return Math.max(0, Math.min(100, score));
}

function buildQualityGate({ dataQuality, missingCoreColumns, totals, rowCount }) {
  const blockers = [];
  const warnings = [];

  if (!rowCount) blockers.push("Keine Datenzeilen erkannt.");
  if (missingCoreColumns.length) blockers.push(`Fehlende Kernspalten: ${missingCoreColumns.map((group) => columnLabels[group] ?? group).join(", ")}.`);
  if (totals.cost === 0) warnings.push("Keine Kosten erkannt. Budgetbewertung ist nicht belastbar.");
  if (totals.clicks === 0) warnings.push("Keine Klicks erkannt. CTR-, CPC- und Conversion-Bewertung sind eingeschränkt.");
  if (totals.conversions === 0) warnings.push("Keine Conversions erkannt. Ursache kann Tracking-Fehler oder schlechter Traffic sein.");
  if (dataQuality < 65) blockers.push("Datenqualität unter Mindestschwelle für starke Optimierungsempfehlungen.");

  return {
    status: blockers.length ? "blocked" : warnings.length ? "limited" : "ready",
    confidence: blockers.length ? "niedrig" : warnings.length ? "mittel" : "hoch",
    blockers,
    warnings,
  };
}

function detectReportType(groups, metrics) {
  const names = metrics.map((row) => row.name.toLowerCase()).join(" ");
  if (groups.includes("device")) return "Gerätebericht";
  if (groups.includes("location")) return "Standortbericht";
  if (names.includes("such") || names.includes("search")) return "Suchbegriffsbericht";
  if (groups.includes("bidStrategy") || groups.includes("campaignType")) return "Kampagnenbericht";
  if (groups.includes("name")) return "Keyword- oder Kampagnenexport";
  return "Unbekannter CSV-Typ";
}

function analyzeSearchIntent(metrics) {
  const groups = {
    commercial: intentBucket("Kommerziell"),
    informational: intentBucket("Informativ"),
    irrelevant: intentBucket("Irrelevant"),
    competitor: intentBucket("Wettbewerber/Brand"),
    recruiting: intentBucket("Jobs/Karriere"),
    unclear: intentBucket("Unklar"),
  };

  metrics.forEach((row) => {
    const bucket = classifyIntent(row.name);
    groups[bucket].cost += row.cost;
    groups[bucket].clicks += row.clicks;
    groups[bucket].conversions += row.conversions;
    groups[bucket].examples.push(row.name);
  });

  return Object.values(groups)
    .filter((group) => group.cost > 0 || group.clicks > 0)
    .map((group) => ({
      ...group,
      examples: [...new Set(group.examples)].slice(0, 3),
    }))
    .sort((a, b) => b.cost - a.cost);
}

function intentBucket(label) {
  return { label, cost: 0, clicks: 0, conversions: 0, examples: [] };
}

function classifyIntent(value) {
  const text = String(value || "").toLowerCase();
  if (/job|jobs|karriere|ausbildung|gehalt|praktikum|stellenangebot/.test(text)) return "recruiting";
  if (/kostenlos|gratis|pdf|vorlage|selber|diy|anleitung|wiki|definition|was ist|vergleich/.test(text)) return "informational";
  if (/amazon|ebay|obi|hornbach|google|facebook|instagram/.test(text)) return "competitor";
  if (/billig|gebraucht|kostenlos|gratis|download/.test(text)) return "irrelevant";
  if (/kaufen|angebot|berater|agentur|termin|notdienst|in der nähe|preis|kosten|buchen|anfrage/.test(text)) return "commercial";
  return "unclear";
}

function readString(row, keys) {
  const key = keys.find((candidate) => row[candidate] !== undefined);
  return key ? row[key] : "";
}

function readNumber(row, keys) {
  const key = keys.find((candidate) => row[candidate] !== undefined);
  if (!key) return 0;
  return readLooseNumber(row[key]);
}

function readLooseNumber(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return 0;
  const normalized = raw
    .replace(/[^\d,.-]/g, "")
    .replace(/\.(?=\d{3}(\D|$))/g, "")
    .replace(",", ".");
  return Number.parseFloat(normalized) || 0;
}

function readPercent(row, keys) {
  return readNumber(row, keys);
}

function average(rows, key) {
  const values = rows.map((row) => row[key]).filter((value) => value > 0);
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function buildReport(profile, summary) {
  const benchmark = benchmarks[profile.industry] ?? benchmarks.local_service;
  const adsInsights = state.adsInsights;
  const trendAnalysis = state.trendAnalysis;
  const connection = state.adsConnection;
  const recommendations = [];
  const priorities = [];
  const immediateActions = [];
  const nextChecks = [];
  const reliabilityNotes = [];
  let score = 78;

  if (!profile.website) {
    score -= 8;
    priorities.push(priority("Website-Kontext fehlt", "Ohne Zielseite bleibt die Bewertung strategisch dünn.", "mittel"));
    recommendations.push(rec("warn", "Website ergänzen", "Für echte Beratung braucht der Agent Angebot, Funnel und lokale Relevanz."));
  }

  if (!profile.context) {
    score -= 7;
    priorities.push(priority("Zielkunde präzisieren", "Ein knapper Kontext macht die Empfehlungen deutlich genauer.", "mittel"));
  }

  if (!profile.adsConnected) {
    score -= 8;
    recommendations.push(rec("warn", "Datenquelle ergänzen", "Für die Demo reichen Beispieldaten. Für einen echten Pilot-Audit braucht der Agent einen vollständigen Export oder später freigegebenen API-Zugriff."));
  } else {
    reliabilityNotes.push(connection?.status === "live"
      ? `Live-Daten aus ${connection.source || "der Google Ads API"}: ${profile.adsAccountName || profile.adsCustomerId || "Google-Ads-Konto"} · ausschließlich gelesen, nicht verändert.`
      : `Demo-Beispielprofil geladen: ${profile.adsAccountName || profile.adsCustomerId || "Beispielkonto"} · keine echte Google-Ads-Verbindung.`);
  }

  if (!profile.privacyConsent || !profile.termsConsent) {
    score -= 20;
    priorities.push(priority("Rechtliche Freigabe fehlt", "Ohne Zustimmung sollte kein Upload verarbeitet werden.", "hoch"));
  }

  if (!summary) {
    score -= 18;
    priorities.push(priority("CSV-Daten fehlen", "Ohne Export können Budgetfresser nur vermutet werden.", "hoch"));
    recommendations.push(rec("bad", "Kontodaten als nächster Hebel", "Mit einer autorisierten Google-Ads-Verbindung oder einem vollständigen CSV-Export kann der Agent konkrete Budgetfresser identifizieren. Ohne Leistungsdaten bleibt die Analyse bewusst vorsichtig."));
  } else {
    if (summary.dataQuality < 65) {
      score -= 12;
      priorities.push(priority("Datenqualität nicht belastbar genug", `Daten-Vertrauen liegt nur bei ${summary.dataQuality}/100.`, "hoch"));
      reliabilityNotes.push("Für maximale Qualität müssen mindestens Klicks, Impressionen, Kosten und Conversions enthalten sein.");
    } else {
      reliabilityNotes.push(`Daten-Vertrauen: ${summary.dataQuality}/100. Die Kernkennzahlen sind für einen ersten Audit verwertbar.`);
    }

    if (summary.missingCoreColumns.length) {
      nextChecks.push(`Fehlende Kernspalten ergänzen: ${summary.missingCoreColumns.join(", ")}.`);
    }

    if (summary.detectedColumns.length < 4) {
      score -= 10;
      nextChecks.push("CSV-Export mit Kampagne/Suchbegriff, Klicks, Kosten und Conversions erneut hochladen.");
    }

    if (summary.ctr && summary.ctr < benchmark.ctr) {
      score -= 12;
      priorities.push(priority("CTR unter Benchmark", `${formatPercent(summary.ctr)} statt Zielwert ${formatPercent(benchmark.ctr)}.`, "hoch"));
      immediateActions.push("Suchbegriffe und Anzeigentexte nach niedriger Relevanz sortieren.");
      recommendations.push(rec("bad", "CTR unter Erwartung", `Der Agent sieht ein Relevanzproblem bei Suchintention, Anzeigentexten, Keyword-Matchtypes oder Anzeigenerweiterungen.`));
    }

    if (summary.conversionRate && summary.conversionRate < benchmark.conversionRate) {
      score -= 12;
      priorities.push(priority("Conversion-Rate wirkt schwach", `${formatPercent(summary.conversionRate)} deutet auf Reibung nach dem Klick hin.`, "hoch"));
      immediateActions.push("Landingpage vereinfachen: sichtbarer Anfragebutton, kürzeres Formular, klare mobile Darstellung.");
    }

    if (summary.totals.cost > 0 && summary.totals.conversions === 0) {
      score -= 18;
      priorities.push(priority("Ausgaben ohne messbare Conversions", "Das kann auf fehlendes Tracking oder schlechte Suchintention hinweisen.", "hoch"));
      immediateActions.push("Conversion-Tracking testen und primäre Conversion-Aktion festlegen.");
    }

    if (summary.zeroConversionCost > 0) {
      const share = (summary.zeroConversionCost / Math.max(summary.totals.cost, 1)) * 100;
      score -= Math.min(18, Math.round(share / 4));
      priorities.push(priority("Budget ohne Conversion isolieren", `${formatMoney(summary.zeroConversionCost)} liegen in Einträgen ohne Conversion.`, share > 25 ? "hoch" : "mittel"));
      immediateActions.push("Top-Kosten ohne Conversion bereinigen und vorgeschlagene negative Keywords eintragen.");
    }

    if (summary.cpa > benchmark.goodCpa && summary.totals.conversions > 0) {
      score -= 8;
      priorities.push(priority("CPA über Richtwert", `${formatMoney(summary.cpa)} gegenüber Richtwert ${formatMoney(benchmark.goodCpa)}.`, "mittel"));
    }

    if (summary.roas > 0 && profile.businessGoal === "profit" && summary.roas < 2) {
      score -= 10;
      priorities.push(priority("ROAS für Profit-Ziel schwach", `Erkannter ROAS: ${summary.roas.toFixed(2)}.`, "hoch"));
      immediateActions.push("Kampagnen nach Conversion-Wert/Kosten priorisieren, nicht nur nach Conversion-Menge.");
    }

    if (summary.weakCtrRows.length) {
      nextChecks.push("Der Agent hat schwache CTR-Zeilen erkannt. Diese Zeilen brauchen konkretere Anzeigen und engere Suchbegriffe.");
    }

    if (summary.campaignTypes.some((type) => /performance|max|pmax/i.test(type))) {
      nextChecks.push("Performance Max braucht getrennte Asset-Gruppen, passende Zielseiten, Search-Term-Insights und klare Audience Signals.");
    }
  }

  if (profile.monthlyBudget && !summary) {
    nextChecks.push(`Bei ${formatMoney(profile.monthlyBudget)} Monatsbudget sollte zuerst ein Suchbegriffsreport ausgewertet werden.`);
  }

  if (profile.conversionValue && summary?.cpa) {
    const margin = profile.conversionValue - summary.cpa;
    nextChecks.push(`Grobe Wirtschaftlichkeit pro Conversion: ${formatMoney(margin)} vor weiteren Kosten.`);
  }

  if (trendAnalysis?.available) {
    reliabilityNotes.push(`Trendqualität: ${trendAnalysis.quality.score}/100 · 30 Tage gegen die vorherigen 30 Tage · ${trendAnalysis.quality.confidence}e Confidence.`);
    const worsened = trendAnalysis.metrics.filter((metric) => metric.sufficient && metric.assessment === "verschlechtert");
    if (worsened.length) {
      score -= Math.min(8, worsened.length * 2);
      priorities.push(priority("Negativer Trend erkannt", worsened.slice(0, 3).map((metric) => `${metric.label} ${signedTrend(metric.changePercent)}`).join(" · "), "hoch"));
    }
    if (trendAnalysis.anomalies.length) {
      nextChecks.push(`${trendAnalysis.anomalies.length} ungewöhnliche Tageswerte erkannt. Der Agent markiert sie als Anomalien und nutzt sie nicht ungeprüft als Normalzustand.`);
    }
    reliabilityNotes.push(trendAnalysis.seasonality.message);
  } else {
    reliabilityNotes.push(trendAnalysis?.quality?.reasons?.[0] || "Für eine Trendbewertung fehlen mindestens 60 Tage Tagesdaten.");
  }

  recommendations.push(rec("good", "Rechtlicher Produktbaustein", "Vor einem Live-Launch sollten AVV, Datenschutzerklärung, AGB, Löschfrist und API-Verarbeitung ohne KI-Training als feste Produktanforderungen umgesetzt werden."));

  const normalizedScore = Math.max(0, Math.min(100, score));
  const analysisQuality = buildAnalysisQuality({ profile, summary, trendAnalysis, adsInsights, connection });
  const savingsEstimate = buildSavingsEstimate(summary, analysisQuality);
  const savingsPotential = savingsEstimate.available ? savingsEstimate.low : 0;
  const optimizationPlan = buildOptimizationPlan(profile, summary, benchmark);
  const actionPlaybook = applyActionQualityControls(buildActionPlaybook(profile, summary, benchmark), {
    summary,
    trendAnalysis,
    analysisQuality,
  });
  const evidenceRegister = buildEvidenceRegister(actionPlaybook);
  const dataCoverage = buildDataCoverage(adsInsights, summary);
  const rootCauses = buildRootCauses(summary, adsInsights, benchmark);
  const expectedEffects = buildExpectedEffects(summary, adsInsights);
  const portfolioPlan = buildPortfolioPlan(profile, summary, adsInsights, benchmark);
  const executiveSummary = buildExecutiveSummary(profile, summary, normalizedScore, savingsEstimate, trendAnalysis, analysisQuality);
  const topFindings = buildTopFindings(summary, benchmark, trendAnalysis);
  const missingData = buildMissingDataList(summary);
  const thirtyDayPlan = buildThirtyDayPlan(summary);
  const stakeholderNotes = buildStakeholderNotes(profile, summary, savingsEstimate, analysisQuality);

  return {
    benchmark,
    executiveSummary,
    topFindings,
    missingData,
    thirtyDayPlan,
    stakeholderNotes,
    recommendations,
    priorities,
    reliabilityNotes,
    immediateActions: immediateActions.length ? immediateActions : ["Google-Ads-Konto lesend verbinden oder einen vollständigen CSV-Export bereitstellen."],
    nextChecks: nextChecks.length ? nextChecks : ["Für die nächste Genauigkeitsstufe fehlen Suchbegriffe, Geräte, Standorte und Landingpage-Funnel."],
    actionPlaybook,
    evidenceRegister,
    trendAnalysis,
    analysisQuality,
    savingsEstimate,
    dataCoverage,
    rootCauses,
    expectedEffects,
    portfolioPlan,
    optimizationPlan,
    score: normalizedScore,
    scoreLabel: scoreLabel(normalizedScore),
    savingsPotential,
  };
}

function rec(tone, title, body) {
  return { tone, title, body };
}

function buildDataCoverage(adsInsights, summary) {
  const labels = {
    campaign: "Kampagnen",
    metrics: "Leistungsdaten",
    bidding: "Gebotsstrategien",
    conversion_value: "Conversion-Werte",
    campaign_type: "Kampagnentypen",
    search_terms: "Suchbegriffe",
    ads: "Anzeigen",
    conversions: "Conversion-Aktionen",
    devices: "Geräte",
    locations: "Standorte",
    schedule: "Uhrzeiten",
    landing_pages: "Zielseiten",
    trend_history: "90-Tage-Trend",
    market_demand: "12-Monats-Marktnachfrage",
  };
  const covered = adsInsights?.coverage?.map((item) => labels[item] ?? item) ?? [];
  return covered.length ? covered : summary?.detectedColumns ?? [];
}

function buildRootCauses(summary, adsInsights, benchmark) {
  const causes = [];
  if (summary?.ctr && summary.ctr < benchmark.ctr) {
    const adWeakness = adsInsights?.weakAds?.[0]?.weakness;
    causes.push({
      title: "Anzeigenproblem",
      body: adWeakness ? `Bestehende Anzeigen sind zu allgemein: ${adWeakness}.` : "Die Anzeigen werden im Verhältnis zu den Einblendungen zu selten geklickt.",
      confidence: adsInsights?.weakAds?.length ? "hoch" : "mittel",
    });
  }
  if (adsInsights?.weakSearchTerms?.length) {
    causes.push({
      title: "Suchbegriffsproblem",
      body: `Unpassende Suchbegriffe verursachen Kosten, z. B. "${adsInsights.weakSearchTerms[0].term}".`,
      confidence: "hoch",
    });
  }
  if (adsInsights?.weakConversions?.length) {
    causes.push({
      title: "Tracking-Problem",
      body: `"${adsInsights.weakConversions[0].name}" ist als Hauptziel aktiv, wirkt aber wie ein weiches Signal.`,
      confidence: "hoch",
    });
  }
  if (adsInsights?.landingIssues?.length) {
    causes.push({
      title: "Landingpage-Problem",
      body: `${adsInsights.landingIssues[0].campaign}: ${adsInsights.landingIssues[0].issue}.`,
      confidence: "mittel",
    });
  }
  if (adsInsights?.lowEfficiencyLocations?.length) {
    causes.push({
      title: "Standortproblem",
      body: `${adsInsights.lowEfficiencyLocations[0].location} verursacht Kosten bei sehr wenigen Anfragen.`,
      confidence: "mittel",
    });
  }
  return causes.slice(0, 5);
}

function buildExpectedEffects(summary, adsInsights) {
  const effects = [];
  if (summary?.ctr) effects.push(`Bessere Anzeigen können die CTR von ${formatPercent(summary.ctr)} in Richtung 4 % oder mehr bringen.`);
  if (adsInsights?.weakSearchTerms?.length) effects.push("Negative Keywords reduzieren unnötige Kosten aus falschen Suchanfragen.");
  if (adsInsights?.weakConversions?.length) effects.push("Saubere Conversion-Ziele verbessern die Lernsignale für automatische Gebote.");
  if (summary?.conversionRate) effects.push(`Eine klarere Zielseite kann die Anfragequote von ${formatPercent(summary.conversionRate)} schrittweise erhöhen.`);
  return effects.slice(0, 4);
}

function buildPortfolioPlan(profile, summary, adsInsights, benchmark) {
  const copyContext = buildCopyContext(profile, summary, benchmark);
  const city = primaryLocation(copyContext.region);
  const connection = state.adsConnection ?? {};
  const rows = connection.rows ?? [];
  const bestRows = summary?.bestRows ?? [];
  const weakRows = summary?.wastedRows ?? [];
  const negatives = buildPortfolioNegatives(adsInsights);
  const goodLocations = (connection.locations ?? []).filter((item) => item.conversions >= 2).map((item) => item.location);
  const goodTimes = (connection.schedule ?? []).filter((item) => item.conversions >= 3).map((item) => item.daypart);
  const goodDevices = (connection.devices ?? []).filter((item) => item.conversions >= 3).map((item) => item.device);
  const primaryCampaigns = bestRows.length ? bestRows.slice(0, 3).map((row) => row.name) : rows.slice(0, 3).map((row) => row.name);
  const weakCampaigns = weakRows.slice(0, 3).map((row) => row.name);
  const weakAds = adsInsights?.weakAds ?? [];
  const weakConversions = adsInsights?.weakConversions ?? [];
  const landingIssues = adsInsights?.landingIssues ?? [];
  const lowLocations = adsInsights?.lowEfficiencyLocations ?? [];
  const lowTimes = adsInsights?.lowEfficiencyTimes ?? [];

  const remove = [
    ...(negatives.length ? [portfolioItem("Belegte Negative-Keyword-Liste eintragen", negatives.slice(0, 8).join(", "), "Diese Begriffe wurden im Konto als unpassende Suchanfragen erkannt.")] : []),
    ...weakConversions.map((item) => portfolioItem("Nicht mehr als Hauptziel zählen", item.name, "Diese Aktion ist kein echter Lead und kann Google in die falsche Richtung trainieren.")),
    ...lowLocations.map((item) => portfolioItem("Standort begrenzen", item.location, `${formatMoney(item.cost)} Kosten bei nur ${formatNumber(item.conversions)} Anfrage.`)),
    ...lowTimes.map((item) => portfolioItem("Zeitfenster reduzieren", item.daypart, `${formatMoney(item.cost)} Kosten bei schwacher Nachfrage.`)),
  ].slice(0, 8);

  const improve = [
    ...weakAds.map((item) => portfolioItem("Anzeige ersetzen", item.campaign, item.weakness)),
    ...landingIssues.map((item) => portfolioItem("Zielseite verbessern", item.campaign, item.issue)),
    ...weakCampaigns.map((name) => portfolioItem("Kampagne bereinigen", name, "Der Agent hat schwache Suchbegriffe erkannt. Negative Keywords eintragen und Budget vorerst halten oder reduzieren.")),
  ].slice(0, 7);

  const scale = [
    ...primaryCampaigns.map((name) => portfolioItem("Behalten und ausbauen", name, "Diese Einheit liefert bereits messbare Anfragen oder ist ein Kernangebot.")),
    ...goodLocations.slice(0, 2).map((location) => portfolioItem("Standort priorisieren", location, "Hier entstehen im Demo-Profil die stärkeren Anfragen.")),
    ...goodTimes.slice(0, 2).map((time) => portfolioItem("Uhrzeit beibehalten", time, "Dieses Zeitfenster liefert die besseren Signale.")),
    ...goodDevices.slice(0, 2).map((device) => portfolioItem("Gerät weiter nutzen", device, "Dieses Gerät liefert relevante Anfragen.")),
  ].slice(0, 8);

  const add = [
    portfolioItem("Neue Suchkampagne", `${copyContext.offer} in ${copyContext.region}`, "Eigenes Budget, eigene Anzeigen, eigene Zielseite."),
    portfolioItem("Neue Anzeigengruppe", `${copyContext.offer} Angebot`, "Für Nutzer mit klarer Kauf- oder Anfrageabsicht."),
    portfolioItem("Anruferweiterung", "Anruf länger als 60 Sekunden", "Telefonanfragen als echtes Hauptziel messen."),
    portfolioItem("Sitelinks", "Leistungen, Referenzen, Beratung, Kontakt", "Der Nutzer sieht schneller, was er anklicken soll."),
    ...(negatives.length ? [portfolioItem("Negative-Keyword-Liste", negatives.slice(0, 5).join(", "), "Nur im Konto tatsächlich als unpassend erkannte Begriffe verwenden.")] : []),
  ];

  const targetProfile = [
    targetBlock("Kampagnen", [
      `${copyContext.offer} | Suche | ${copyContext.region}`,
      `Terrassenbau Angebot | Suche | ${copyContext.region}`,
      `Brand & bestehende Nachfrage | Suche | ${copyContext.region}`,
      "Performance Max erst nach sauberem Tracking und passenden Zielseiten skalieren",
    ]),
    targetBlock("Keywords", [
      `"${copyContext.offer.toLowerCase()} ${city.toLowerCase()}"`,
      `"${copyContext.offer.toLowerCase()} angebot"`,
      "\"terrassenbau angebot köln\"",
      "\"gartenbauer in der nähe\"",
    ]),
    targetBlock("Negative Keywords", negatives.length ? negatives.slice(0, 8) : ["Noch keine konkreten Ausschlüsse belegt"]),
    targetBlock("Anzeigen", buildSearchAdCopyBlocks(copyContext).flatMap((block) => block.lines).slice(0, 8)),
    targetBlock("Conversions", [
      "Hauptziel: Formular abgesendet",
      "Hauptziel: Anruf länger als 60 Sekunden",
      "Nur beobachten: Kontaktseite geöffnet, Scrolltiefe, kurzer Seitenbesuch",
    ]),
    targetBlock("Budget und Ausrichtung", [
      goodLocations.length ? `Priorität: ${goodLocations.slice(0, 3).join(", ")}` : `Priorität: ${copyContext.region}`,
      lowLocations.length ? `Begrenzen: ${lowLocations.map((item) => item.location).join(", ")}` : "Nicht passende Standorte ausschließen",
      goodTimes.length ? `Stärker ausspielen: ${goodTimes.slice(0, 2).join(", ")}` : "Nach Tageszeit auswerten und schwache Zeiten reduzieren",
    ]),
    targetBlock("Zielseiten", [
      `${copyContext.offer}: eigene Zielseite mit sichtbarem Anfragebutton`,
      "Terrassenbau: eigene Zielseite statt allgemeiner Außenanlagen-Seite",
      "Formular: Name, Telefon, Ort, Projekt, Wunschtermin",
    ]),
  ];

  return { remove, improve, scale, add, targetProfile };
}

function buildPortfolioNegatives(adsInsights) {
  const terms = (adsInsights?.weakSearchTerms ?? []).map((item) => item.term);
  return [...new Set(terms.map((item) => String(item || "").trim()).filter(Boolean))];
}

function portfolioItem(action, title, reason) {
  return { action, title, reason };
}

function targetBlock(title, lines) {
  return { title, lines };
}

function priority(title, body, severity) {
  return { title, body, severity };
}

function scoreLabel(score) {
  if (score >= 82) return "Solide Basis";
  if (score >= 62) return "Optimierungsbedarf";
  if (score >= 42) return "Dringender Audit";
  return "Kritisch";
}

function buildOptimizationPlan(profile, summary, benchmark) {
  const plan = [];

  plan.push({
    title: "1. Messfundament absichern",
    why: "Smart Bidding und Google AI können nur dann sinnvoll optimieren, wenn Conversions sauber und wertbasiert zurückgespielt werden.",
    action: summary?.totals.conversions
      ? "Conversion-Aktionen bereinigen: echte Hauptziele setzen, weiche Ziele nur beobachten, Anruf-Tracking und Formular-Tracking sauber zuordnen."
      : "Conversion-Tracking sofort testen, primäre Conversion definieren und Test-Conversion auslösen.",
    evidence: summary ? `${formatNumber(summary.totals.conversions)} Conversions erkannt.` : "Keine CSV-Daten vorhanden.",
    impact: "hoch",
  });

  if (summary?.wastedRows.length) {
    plan.push({
      title: "2. Budget-Lecks schließen",
      why: "Kosten ohne Conversion sind der direkteste Hebel für schnelle Effizienzgewinne.",
      action: "Top-Zeilen ohne Conversion bereinigen: irrelevante Suchbegriffe ausschließen, Matchtypes verengen und die passende Landingpage zuweisen.",
      evidence: `${formatMoney(summary.zeroConversionCost)} Kosten ohne Conversion gefunden.`,
      impact: "hoch",
    });
  }

  if (summary?.weakCtrRows.length || (summary?.ctr && summary.ctr < benchmark.ctr)) {
    plan.push({
      title: "3. Suchintention und Anzeigentexte schärfen",
      why: "Niedrige CTR ist häufig ein Signal für unpassende Suchanfragen, zu breite Keywords oder Anzeigen ohne klares Nutzenversprechen.",
      action: "Suchbegriffe in intent-basierte Gruppen trennen, schwache Themen ausschließen und Anzeigen mit konkretem Angebot, Region und Proof neu formulieren.",
      evidence: `CTR ${formatPercent(summary.ctr)} gegenüber Zielwert ${formatPercent(benchmark.ctr)}.`,
      impact: "hoch",
    });
  }

  if (summary?.conversionRate && summary.conversionRate < benchmark.conversionRate) {
    plan.push({
      title: "4. Landingpage-Friction reduzieren",
      why: "Wenn Klicks kommen, aber wenige Anfragen entstehen, liegt der Engpass oft nach dem Klick.",
      action: "Landingpage umbauen: Angebot oben sichtbar machen, Formular kürzen, Telefonnummer ergänzen, Trust-Elemente einfügen und Anzeige mit Zielseite angleichen.",
      evidence: `Conversion-Rate ${formatPercent(summary.conversionRate)} gegenüber Zielwert ${formatPercent(benchmark.conversionRate)}.`,
      impact: "hoch",
    });
  }

  if (profile.businessGoal === "profit" || profile.conversionValue || summary?.totals.conversionValue > 0) {
    plan.push({
      title: "5. Wertorientiert optimieren",
      why: "Mehr Conversions sind nicht automatisch bessere Conversions. Für maximale Qualität muss Google wertvolle Leads von schwachen Leads unterscheiden.",
      action: "Lead-Qualität aus CRM oder Sales-Prozess zurückspielen, Conversion-Werte pflegen und Kampagnen nach Marge oder Abschlusswahrscheinlichkeit sortieren.",
      evidence: summary?.roas ? `Erkannter ROAS: ${summary.roas.toFixed(2)}.` : "Noch keine belastbaren Conversion-Werte erkannt.",
      impact: "mittel",
    });
  }

  if (summary?.campaignTypes.some((type) => /performance|max|pmax/i.test(type))) {
    plan.push({
      title: "6. Performance-Max-Futter verbessern",
      why: "Performance Max hängt stark von Asset-Gruppen, Zielseiten, Creatives und Audience Signals ab.",
      action: "Asset-Gruppen nach Angebots-/Zielgruppen-Theme trennen, schwache Zielseiten ausschließen, Creatives ergänzen und Search-Term-Insights auswerten.",
      evidence: `Kampagnentypen erkannt: ${summary.campaignTypes.join(", ")}.`,
      impact: "mittel",
    });
  }

  plan.push({
    title: "7. Google-Empfehlungen kuratieren",
    why: "Optimization Score ist nützlich zur Priorisierung, aber nicht jede Empfehlung passt zum Geschäftsmodell oder zur Marge.",
    action: "Google-Empfehlungen nicht pauschal anwenden. Der Agent übernimmt die Filterung nach Ziel, Budget, Marge und Tracking-Qualität.",
    evidence: `Primäres Ziel: ${goalLabel(profile.businessGoal)}.`,
    impact: "mittel",
  });

  return plan.slice(0, 7);
}

function buildActionPlaybook(profile, summary, benchmark) {
  const copyContext = buildCopyContext(profile, summary, benchmark);

  if (!summary) {
    return [
      actionStep({
        title: "Google-Ads-Daten herunterladen",
        where: "Google Ads > Kampagnen oder Suchbegriffe > Herunterladen > CSV",
          doThis: "Lade die Google-Ads-Daten herunter und lade sie hier hoch.",
          why: "Ohne diese Datei kann nicht sicher erkannt werden, wo Geld verloren geht.",
          success: "Nach dem Upload zeigt das Tool eine belastbare Datenqualität und nennt konkrete Kampagnen.",
          priority: "hoch",
          effort: "5 Minuten",
          risk: "niedrig",
          impact: "hoch",
          beginner: "Damit gibst du dem Tool die Zahlen, die es für konkrete Empfehlungen braucht.",
          navSteps: ["Google Ads öffnen", "Kampagnen oder Suchbegriffe öffnen", "Download anklicken", "CSV auswählen", "Datei hier hochladen"],
          beforeAfter: ["Vorher: Das Tool rät nur grob.", "Nachher: Das Tool nennt konkrete Kampagnen und Maßnahmen."],
          copyBlocks: [
          copyBlock("Diese Spalten auswählen", ["Kampagne/Suchbegriff", "Klicks", "Impressionen", "Kosten", "Conversions"], "good"),
        ],
      }),
      actionStep({
        title: "Nur echte Anfragen als Erfolg zählen lassen",
        where: "Google Ads > Ziele > Conversions > Zusammenfassung",
          doThis: "Lege fest, dass nur echte Anfragen als Ziel zählen.",
        why: "Wenn Google falsche oder gar keine Anfragen misst, kann das Werbebudget nicht sinnvoll optimiert werden.",
        success: "Eine echte Anfrage oder ein Test-Anruf erscheint als Conversion in Google Ads.",
        priority: "hoch",
        effort: "10 Minuten",
        risk: "mittel",
        impact: "hoch",
        beginner: "Google soll nur dann Erfolg zählen, wenn wirklich eine Anfrage oder ein Anruf entsteht.",
        navSteps: ["Google Ads öffnen", "Ziele öffnen", "Conversions öffnen", "Echte Anfragen als Hauptziel setzen", "Weiche Aktionen nur beobachten"],
        beforeAfter: ["Vorher: Google optimiert eventuell auf wertlose Klicks.", "Nachher: Google optimiert auf echte Kundenanfragen."],
        copyBlocks: [
          copyBlock("Das hier als Hauptziel setzen", ["Formular abgesendet", "Anruf länger als 60 Sekunden", "Termin angefragt"], "good", "Diese Aktionen sind echte Kundenchancen und sollen Google steuern."),
          copyBlock("Nicht als Hauptziel setzen", ["Seitenaufruf", "Scrolltiefe", "Kurzer Button-Klick"], "bad", "Diese Aktionen sind zu weich. Nicht löschen, aber nicht zur Optimierung nutzen."),
        ],
      }),
    ];
  }

  const steps = [];
  const adsInsights = state.adsInsights;
  const account = state.adsConnection ?? {};
  const rows = account.rows ?? [];
  const searchTerms = account.searchTerms ?? [];
  const weakSearchTerms = adsInsights?.weakSearchTerms ?? [];
  const weakAds = adsInsights?.weakAds ?? [];
  const weakConversions = adsInsights?.weakConversions ?? [];
  const landingIssues = adsInsights?.landingIssues ?? [];
  const lowLocations = adsInsights?.lowEfficiencyLocations ?? [];
  const lowTimes = adsInsights?.lowEfficiencyTimes ?? [];
  const goodLocations = (account.locations ?? []).filter((item) => item.conversions >= 2);
  const goodTimes = (account.schedule ?? []).filter((item) => item.conversions >= 3);

  if (weakSearchTerms.length) {
    steps.push(
      actionStep({
        title: "Alle unpassenden Suchbegriffe ausschließen",
        where: "Google Ads > Suchbegriffe > Negative Keywords",
        doThis: "Trage die komplette Liste als negative Keywords ein. Danach werden diese Suchanfragen nicht mehr bezahlt.",
        why: "Das Konto zahlt aktuell für Suchanfragen, die nicht nach zahlenden Kunden aussehen.",
        success: "Falsche Suchanfragen werden geblockt und das Budget bleibt für kaufnahe Nutzer frei.",
        priority: "hoch",
        effort: "10 Minuten",
        risk: "niedrig",
        impact: "hoch",
        cause: "Suchbegriffsproblem",
        confidence: "hoch",
        expectedEffect: "weniger Budgetverlust durch falsche Suchintention",
        beginner: "Alles, was nach kostenlos, Jobs oder falscher Absicht klingt, soll nicht mehr bezahlt werden.",
        navSteps: ["Suchbegriffe öffnen", "Unpassende Begriffe markieren", "Als negative Keywords hinzufügen", "Auf Konto- oder Kampagnenebene speichern"],
        beforeAfter: ["Vorher: Das Konto bezahlt unpassende Suchen.", "Nachher: Diese Suchen werden geblockt."],
        copyBlocks: [
          copyBlock("Das hier eintragen", weakSearchTerms.map((item) => item.term), "bad", "Diese Suchbegriffe sollen ausgeschlossen werden. Nur diese Wörter kopieren und als negative Keywords eintragen."),
          copyBlock("In diesen Kampagnen anwenden", [...new Set(weakSearchTerms.map((item) => item.campaign))], "info", "Diese Kampagnen nicht löschen. Nur öffnen und dort die roten Suchbegriffe als negative Keywords eintragen."),
        ],
      }),
    );
  }

  if (summary.wastedRows.length) {
    summary.wastedRows.forEach((row) => {
      steps.push(
        actionStep({
          title: `Geldverlust stoppen: ${row.name}`,
          where: "Google Ads > Kampagne öffnen > Suchbegriffe oder Keywords",
          doThis: `Öffne ${row.name} und trage die vorgeschlagenen Wörter als negative Keywords ein.`,
          why: `Hier wurden ${formatMoney(row.cost)} ausgegeben, aber es kam keine einzige messbare Anfrage heraus.`,
          success: "In 7 bis 14 Tagen gibt diese Kampagne weniger Geld ohne Anfrage aus.",
          priority: "hoch",
          effort: "10 Minuten",
          risk: "mittel",
          impact: "hoch",
          cause: "Budgetproblem",
          confidence: "hoch",
          expectedEffect: "weniger Kosten für Suchanfragen ohne Anfrage",
          beginner: "Diese Kampagne hat Geld ausgegeben, aber keine Anfrage gebracht. Erst die schlechten Suchbegriffe ausschließen.",
          navSteps: ["Kampagne öffnen", "Suchbegriffe oder Keywords öffnen", "Vorgeschlagene Wörter eintragen", "Änderung speichern", "Nach 7 Tagen Ergebnis vergleichen"],
          beforeAfter: [`Vorher: ${row.name} gibt Geld ohne Anfrage aus.`, "Nachher: Unpassende Suchanfragen werden nicht mehr bezahlt."],
          copyBlocks: buildBudgetLeakCopyBlocks(row, weakSearchTerms.filter((item) => item.campaign === row.name)),
        }),
      );
    });
  }

  weakAds.forEach((ad) => {
    steps.push(
      actionStep({
        title: `Alte Anzeige pausieren und neue Anzeige einsetzen: ${ad.campaign}`,
        where: "Google Ads > Anzeigen und Assets > Suchanzeigen",
        doThis: `Pausiere in ${ad.campaign} die alte Anzeige "${ad.headline}" und lege danach eine neue Anzeige mit einer der grünen Vorlagen an.`,
        why: `Die bestehende Anzeige ist zu schwach: ${ad.weakness}.`,
        success: "Die Anzeige nennt Angebot, Ort, Vertrauen und klaren nächsten Schritt.",
        priority: "hoch",
        effort: "12 Minuten",
        risk: "niedrig",
        impact: "hoch",
        cause: "Anzeigenproblem",
        confidence: "hoch",
        expectedEffect: "mehr passende Klicks bei gleicher Reichweite",
        beginner: "Der Kunde soll sofort verstehen: Was bekomme ich, wo bekomme ich es und was mache ich jetzt?",
        navSteps: ["Anzeigen und Assets öffnen", ad.campaign, "Neue Suchanzeige erstellen", "Vorlage kopieren", "Alte schwache Anzeige pausieren, wenn neue Daten besser sind"],
        beforeAfter: [`Vorher raus: ${ad.headline} / ${ad.description}`, "Nachher rein: neue Anzeige mit Ort, Nutzen und Anfrage-Aufforderung."],
        copyBlocks: [
          copyBlock("Diese alte Anzeige pausieren", [`Kampagne: ${ad.campaign}`, `Überschrift: ${ad.headline}`, `Beschreibung: ${ad.description}`], "bad", "Diese Anzeige nicht weiter skalieren. Pausieren, sobald eine neue Anzeige angelegt ist."),
          ...buildSearchAdCopyBlocks({ ...copyContext, offer: cleanOfferName(ad.campaign) }),
        ],
      }),
    );
  });

  if (summary.ctr && summary.ctr < benchmark.ctr) {
    const weakNames = summary.weakCtrRows.slice(0, 3).map((row) => row.name).join(", ");
    steps.push(
      actionStep({
        title: "Anzeigen verständlicher und passender machen",
        where: "Google Ads > Anzeigen und Assets > Suchanzeigen",
        doThis: `Erstelle eine neue Suchanzeige und kopiere eine der vorgeschlagenen Anzeigen hinein. Der Agent hat diese schwachen Bereiche erkannt: ${weakNames || "Anzeigen mit wenigen Klicks im Verhältnis zu den Einblendungen"}.`,
        why: `Nur ${formatPercent(summary.ctr)} der sichtbaren Anzeigen wurden angeklickt. Viele Nutzer fühlen sich also nicht passend angesprochen.`,
        success: `Mehr Nutzer klicken auf die Anzeigen. Zielwert: ungefähr ${formatPercent(benchmark.ctr)} oder besser.`,
        priority: "hoch",
        effort: "15 Minuten",
        risk: "niedrig",
        impact: "hoch",
        cause: adsInsights?.weakAds?.length ? "Anzeigenproblem" : "Relevanzproblem",
        confidence: adsInsights?.weakAds?.length ? "hoch" : "mittel",
        expectedEffect: `CTR in Richtung ${formatPercent(benchmark.ctr)} verbessern`,
        beginner: "Die Anzeige soll sofort klar sagen, was angeboten wird, wo es angeboten wird und was der Kunde jetzt tun soll.",
        navSteps: ["Google Ads öffnen", "Anzeigen und Assets öffnen", "Neue Suchanzeige erstellen", "Anzeige A oder B kopieren", "Speichern"],
        beforeAfter: ["Vorher: Die Anzeige ist zu allgemein.", "Nachher: Die Anzeige nennt Angebot, Ort und klare Anfrage-Aufforderung."],
        copyBlocks: buildSearchAdCopyBlocks(copyContext),
      }),
    );
  }

  landingIssues.forEach((page) => {
    steps.push(
      actionStep({
        title: `Zielseite umbauen: ${page.campaign}`,
        where: "Website-CMS und Google Ads > Landingpages",
        doThis: `Passe die Zielseite für ${page.campaign} an. Setze oben sofort Angebot, Ort, Anfragebutton und kurzes Formular ein.`,
        why: page.issue,
        success: "Nutzer sehen sofort, was angeboten wird, und können ohne Suchen anfragen.",
        priority: "hoch",
        effort: "30 Minuten",
        risk: "mittel",
        impact: "hoch",
        cause: "Landingpage-Problem",
        confidence: "mittel",
        expectedEffect: "mehr Anfragen aus vorhandenen Klicks",
        beginner: "Wenn die Seite nicht exakt zur Anzeige passt, gehen viele Besucher wieder weg.",
        navSteps: ["Zielseite öffnen", "Startbereich ändern", "CTA sichtbar machen", "Formular kürzen", "Mobile Ansicht übernehmen"],
        beforeAfter: [`Vorher: ${page.issue}.`, "Nachher: passende Seite mit sichtbarer Anfrage-Möglichkeit."],
        copyBlocks: buildLandingPageCopyBlocks({ ...copyContext, offer: cleanOfferName(page.campaign) }),
      }),
    );
  });

  if (summary.conversionRate && summary.conversionRate < benchmark.conversionRate) {
    steps.push(
      actionStep({
        title: "Website-Seite einfacher für Anfragen machen",
        where: "Zielseite der wichtigsten Kampagnen und Google Ads > Landingpages",
        doThis: "Setze den vorgeschlagenen Starttext oben auf die Zielseite und kürze das Formular auf die vorgeschlagenen Felder.",
        why: `Viele Nutzer klicken, aber zu wenige fragen an. Die aktuelle Anfragequote liegt bei ${formatPercent(summary.conversionRate)}.`,
        success: "Ein Besucher kann in wenigen Sekunden anrufen oder eine Anfrage senden. Die Anfragequote steigt im nächsten Vergleichszeitraum.",
        priority: "hoch",
        effort: "30 Minuten",
        risk: "mittel",
        impact: "hoch",
        cause: adsInsights?.landingIssues?.length ? "Landingpage-Problem" : "Anfrageproblem",
        confidence: adsInsights?.landingIssues?.length ? "mittel" : "niedrig",
        expectedEffect: "mehr Anfragen aus bestehenden Klicks",
        beginner: "Wenn Besucher erst suchen müssen, wie sie anfragen können, gehen viele wieder weg.",
        navSteps: ["Zielseite öffnen", "Startbereich bearbeiten", "Textblock kopieren", "Formular kürzen", "Mobile Version übernehmen"],
        beforeAfter: ["Vorher: Besucher müssen zu lange suchen.", "Nachher: Anfragebutton und Formular sind sofort sichtbar."],
        copyBlocks: buildLandingPageCopyBlocks(copyContext),
      }),
    );
  }

  weakConversions.forEach((conversion) => {
    steps.push(
      actionStep({
        title: `Falsches Hauptziel entfernen: ${conversion.name}`,
        where: "Google Ads > Ziele > Conversions",
        doThis: `Setze "${conversion.name}" auf Beobachten und nicht mehr als Hauptziel.`,
        why: "Diese Aktion ist kein echter Lead. Google kann sonst auf Nutzer optimieren, die nur eine Seite ansehen.",
        success: "Google zählt als Erfolg nur noch echte Anfragen, Anrufe oder Termine.",
        priority: "hoch",
        effort: "10 Minuten",
        risk: "mittel",
        impact: "hoch",
        cause: "Tracking-Problem",
        confidence: "hoch",
        expectedEffect: "bessere Lernsignale für automatische Gebote",
        beginner: "Ein Seitenbesuch ist noch kein Kunde. Das darf nicht das wichtigste Ziel sein.",
        navSteps: ["Ziele öffnen", "Conversions öffnen", conversion.name, "Als sekundär oder beobachten einstellen", "Echte Leads als Hauptziel behalten"],
        beforeAfter: ["Vorher: Google lernt aus weichen Aktionen.", "Nachher: Google lernt aus echten Kundenanfragen."],
        copyBlocks: [
          copyBlock("Das hier als Hauptziel behalten", ["Kontaktformular abgesendet", "Anruf länger als 60 Sekunden", "Termin angefragt"], "good", "Diese Aktionen bleiben die wichtigen Ziele."),
          copyBlock("Nicht löschen, nur beobachten", [conversion.name, "Scrolltiefe", "Kurzer Seitenbesuch"], "bad", "Diese Aktionen nicht als Hauptziel verwenden. Sie dürfen höchstens als Beobachtung im Konto bleiben."),
        ],
      }),
    );
  });

  if (summary.totals.conversions > 0) {
    steps.push(
      actionStep({
        title: "Nur echte Kundenanfragen zählen lassen",
        where: "Google Ads > Ziele > Conversions",
        doThis: "Setze echte Anfragen als Hauptziel. Entferne einfache Website-Aktionen aus der Optimierung.",
        why: `${formatNumber(summary.totals.conversions)} Conversions wurden gemessen. Jetzt muss klar sein, ob das echte Kundenchancen sind.`,
        success: "Google optimiert auf echte Kundenanfragen, nicht auf einfache Website-Aktionen.",
        priority: "mittel",
        effort: "15 Minuten",
        risk: "mittel",
        impact: "hoch",
        cause: adsInsights?.weakConversions?.length ? "Tracking-Problem" : "Datenqualitätsproblem",
        confidence: adsInsights?.weakConversions?.length ? "hoch" : "mittel",
        expectedEffect: "bessere Lernsignale für Google Ads",
        beginner: "Nicht jeder Klick ist ein Kunde. Google soll nur echte Kundenchancen als Erfolg zählen.",
        navSteps: ["Ziele öffnen", "Conversions öffnen", "Echte Anfragen auswählen", "Weiche Aktionen nur beobachten", "Änderung speichern"],
        beforeAfter: ["Vorher: Google kann auf falsche Ziele optimieren.", "Nachher: Google lernt aus echten Anfragen."],
        copyBlocks: [
          copyBlock("Das hier als Hauptziel setzen", ["Formular abgesendet", "Anruf länger als 60 Sekunden", "Termin angefragt"], "good", "Diese Aktionen sind echte Kundenchancen und sollen Google steuern."),
          copyBlock("Nicht löschen, nur beobachten", ["Kontaktseite geöffnet", "Scrolltiefe", "Kurzer Seitenbesuch"], "bad", "Diese Aktionen nicht als Hauptziel verwenden. Sie dürfen höchstens als Beobachtung im Konto bleiben."),
        ],
      }),
    );
  }

  lowLocations.forEach((location) => {
    steps.push(
      actionStep({
        title: `Standort begrenzen: ${location.location}`,
        where: "Google Ads > Kampagne > Standorte",
        doThis: `Reduziere oder entferne ${location.location}, bis dort wieder echte Anfragen entstehen.`,
        why: `${location.location} hat ${formatMoney(location.cost)} Kosten bei nur ${formatNumber(location.conversions)} Anfrage.`,
        success: "Budget fließt stärker in die Regionen mit besseren Anfragen.",
        priority: "mittel",
        effort: "8 Minuten",
        risk: "niedrig",
        impact: "mittel",
        cause: "Standortproblem",
        confidence: "mittel",
        expectedEffect: "weniger Kosten in schwachen Regionen",
        beginner: "Das Geld soll in die Orte gehen, aus denen echte Kunden kommen.",
        navSteps: ["Kampagne öffnen", "Standorte öffnen", location.location, "Gebot reduzieren oder ausschließen", "Nach 14 Tagen Ergebnis vergleichen"],
        beforeAfter: [`Vorher: ${location.location} verbraucht Budget schwach.`, "Nachher: Budget geht stärker in bessere Regionen."],
        copyBlocks: [
          copyBlock("Das hier reduzieren oder ausschließen", [`${location.location}: reduzieren oder ausschließen`], "bad", "Dieser Standort ist aktuell schwach und soll weniger oder kein Budget erhalten."),
          copyBlock("Nicht löschen, weiter nutzen", goodLocations.map((item) => `${item.location}: priorisieren`), "good", "Diese Standorte funktionieren besser und sollen weiter genutzt werden."),
        ],
      }),
    );
  });

  lowTimes.forEach((time) => {
    steps.push(
      actionStep({
        title: `Uhrzeit reduzieren: ${time.daypart}`,
        where: "Google Ads > Anzeigenzeitplan",
        doThis: `Reduziere ${time.daypart} und lasse stärkere Zeiten bevorzugt laufen.`,
        why: `${time.daypart} verursacht ${formatMoney(time.cost)} Kosten bei schwacher Nachfrage.`,
        success: "Budget läuft stärker zu Zeiten, in denen mehr echte Anfragen entstehen.",
        priority: "mittel",
        effort: "8 Minuten",
        risk: "niedrig",
        impact: "mittel",
        cause: "Zeitplanproblem",
        confidence: "mittel",
        expectedEffect: "bessere Budgetverteilung über den Tag",
        beginner: "Nicht jede Uhrzeit ist gleich wertvoll. Schwache Zeiten bekommen weniger Budget.",
        navSteps: ["Anzeigenzeitplan öffnen", time.daypart, "Gebot senken oder Zeitraum entfernen", "Starke Zeiten behalten"],
        beforeAfter: [`Vorher: ${time.daypart} läuft zu breit.`, "Nachher: Budget läuft stärker in bessere Zeitfenster."],
        copyBlocks: [
          copyBlock("Das hier reduzieren", [`${time.daypart}: reduzieren`], "bad", "Dieses Zeitfenster ist schwach und soll weniger Budget bekommen."),
          copyBlock("Nicht löschen, weiter nutzen", goodTimes.map((item) => `${item.daypart}: beibehalten`), "good", "Diese Zeiten funktionieren besser und sollen weiterlaufen."),
        ],
      }),
    );
  });

  rows.forEach((row) => {
    if (/klicks maximieren/i.test(row.bidStrategy)) {
      steps.push(
        actionStep({
          title: `Gebotsstrategie korrigieren: ${row.name}`,
          where: "Google Ads > Kampagne > Gebote",
          doThis: `Stelle ${row.name} von Klicks maximieren auf Conversions maximieren um, sobald echte Haupt-Conversions gesetzt sind.`,
          why: "Klicks maximieren sucht günstige Klicks. Das passt nicht, wenn echte Anfragen das Ziel sind.",
          success: "Google optimiert diese Kampagne auf Anfragen statt auf reine Klickmenge.",
          priority: "hoch",
          effort: "10 Minuten",
          risk: "mittel",
          impact: "hoch",
          cause: "Gebotsstrategie-Problem",
          confidence: "hoch",
          expectedEffect: "mehr Optimierung auf echte Leads",
          beginner: "Viele Klicks sind wertlos, wenn daraus keine Kunden werden.",
          navSteps: ["Kampagne öffnen", "Einstellungen öffnen", "Gebote öffnen", "Conversions maximieren auswählen", "Nach Lernphase Ergebnis vergleichen"],
          beforeAfter: ["Vorher: Google jagt Klicks.", "Nachher: Google sucht Anfragen."],
          copyBlocks: [
            copyBlock("Neue Einstellung", [`${row.name}`, "Gebotsstrategie: Conversions maximieren", "Nur aktivieren, wenn echte Haupt-Conversions gesetzt sind"], "good"),
          ],
        }),
      );
    }
  });

  if (summary.bestRows.length) {
    summary.bestRows.forEach((best) => {
      steps.push(
        actionStep({
          title: `Gut laufende Kampagne ausbauen: ${best.name}`,
          where: "Google Ads > Kampagnen > Budget und Suchbegriffe",
          doThis: `Behalte ${best.name} aktiv und sichere die Suchbegriffe, die echte Anfragen bringen.`,
          why: `${best.name} bringt aktuell ${formatNumber(best.conversions)} gemessene Anfragen bei ${formatMoney(best.cost)} Kosten.`,
          success: "Die guten Anfragen bleiben stabil und können nach Bereinigung der schwachen Bereiche kontrolliert wachsen.",
          priority: "mittel",
          effort: "10 Minuten",
          risk: "niedrig",
          impact: "mittel",
          cause: "Skalierungshebel",
          confidence: "hoch",
          expectedEffect: "stabile gute Anfragen erhalten und ausbauen",
          beginner: "Was funktioniert, wird nicht angefasst wie ein Fehler. Es wird geschützt und später ausgebaut.",
          navSteps: ["Kampagne öffnen", "Gute Suchbegriffe öffnen", "Gute Begriffe als exakt oder passend sichern", "Budget erst nach Bereinigung erhöhen"],
          beforeAfter: ["Vorher: Gute Kampagnen können versehentlich geschwächt werden.", "Nachher: Gute Kampagnen bleiben geschützt und bekommen saubere Basis."],
          copyBlocks: [
            copyBlock("Das hier so einstellen", [`${best.name} aktiv lassen`, "Gute Suchbegriffe sichern", "Budget erst nach 7 bis 14 Tagen sauberer Daten erhöhen"], "good", "Diese Kampagne funktioniert und soll geschützt werden."),
            copyBlock("Nicht machen", ["Nicht pausieren", "Budget nicht vor Bereinigung abziehen"], "bad", "Diese Dinge würden eine gut laufende Kampagne unnötig schwächen."),
          ],
        }),
      );
    });
  }

  if (summary.campaignTypes.some((type) => /performance|max|pmax/i.test(type))) {
    steps.push(
      actionStep({
        title: "Performance Max besser steuern",
        where: "Google Ads > Performance Max > Asset-Gruppen und Insights",
        doThis: "Lege eine eigene Asset-Gruppe an und kopiere die vorgeschlagenen Texte hinein.",
        why: "Performance Max verteilt Budget automatisch. Ohne klare Vorgaben kann Geld in unpassende Themen laufen.",
        success: "Jede Asset-Gruppe passt zu genau einem Angebot und führt auf die passende Zielseite.",
        priority: "mittel",
        effort: "25 Minuten",
        risk: "mittel",
        impact: "mittel",
        cause: "Performance-Max-Steuerung",
        confidence: summary.campaignTypes.length ? "mittel" : "niedrig",
        expectedEffect: "klarere Budgetverteilung auf passende Angebote",
        beginner: "Performance Max braucht klare Vorgaben, sonst verteilt Google das Budget zu breit.",
        navSteps: ["Performance Max öffnen", "Asset-Gruppen öffnen", "Neue Asset-Gruppe anlegen", "Texte kopieren", "Passende Zielseite wählen"],
        beforeAfter: ["Vorher: Google bekommt zu viele Freiheiten.", "Nachher: Google bekommt klare Angebote und Zielseiten."],
        copyBlocks: buildPerformanceMaxCopyBlocks(copyContext),
      }),
    );
  }

  steps.push(
    actionStep({
      title: "Anzeigenerweiterungen vollständig ergänzen",
      where: "Google Ads > Anzeigen und Assets > Assets",
      doThis: "Ergänze Sitelinks, Zusatzinformationen und Anruferweiterung für alle wichtigen Suchkampagnen.",
      why: "Ohne Assets verschenkt das Konto sichtbare Fläche und klare Wege zur Anfrage.",
      success: "Jede wichtige Kampagne hat konkrete Zusatzlinks, Vertrauenssignale und eine Telefonnummer.",
      priority: "mittel",
      effort: "20 Minuten",
      risk: "niedrig",
      impact: "mittel",
      cause: "Asset-Lücke",
      confidence: "mittel",
      expectedEffect: "mehr qualifizierte Klicks und klarere Nutzerführung",
      beginner: "Assets sind Zusatzflächen in der Anzeige. Sie machen die Anzeige größer und hilfreicher.",
      navSteps: ["Anzeigen und Assets öffnen", "Assets öffnen", "Sitelinks hinzufügen", "Zusatzinformationen hinzufügen", "Anruferweiterung hinzufügen"],
      beforeAfter: ["Vorher: Anzeige wirkt klein und allgemein.", "Nachher: Anzeige zeigt Leistungen, Vertrauen und Kontaktwege."],
      copyBlocks: [
        ...buildAssetCopyBlocks(copyContext),
      ],
    }),
  );

  return dedupeActionSteps(steps);
}

function actionStep({ title, where, doThis, why, success, priority, effort = "10 Minuten", risk = "niedrig", impact = "mittel", cause = "Optimierung", confidence = "mittel", expectedEffect = "bessere Performance", beginner = "", navSteps = [], beforeAfter = [], copyBlocks = [] }) {
  return { title, where, doThis, why, success, priority, effort, risk, impact, cause, confidence, expectedEffect, beginner, navSteps, beforeAfter, copyBlocks };
}

function dedupeActionSteps(steps) {
  const seen = new Set();
  return steps.filter((step) => {
    const key = `${step.title}|${step.cause}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildCopyContext(profile, summary, benchmark) {
  const region = profile.region || "Ihrer Region";
  const offer = detectPrimaryOffer(profile, summary, benchmark);
  const sourceText = `${profile.context || ""} ${profile.website || ""}`.toLowerCase();
  const claims = {
    freeConsultation: /\b(kostenlose|kostenloser|kostenloses|gratis|kostenfrei)\b/.test(sourceText),
    nonBinding: /\b(unverbindlich|ohne verpflichtung)\b/.test(sourceText),
    transparentOffer: /\btransparent|festpreis|preisübersicht|kostenvoranschlag\b/.test(sourceText),
    expertBusiness: /\bfachbetrieb|fachteam|meisterbetrieb|meister\b/.test(sourceText),
    personalConsultation: /\bpersönlich|individuelle beratung|vor-ort-beratung\b/.test(sourceText),
    references: /\breferenz|projekte|arbeiten\b/.test(sourceText),
  };
  const proof = claims.expertBusiness ? "Beratung vom Fachbetrieb" : claims.personalConsultation ? "persönlicher Beratung" : "klaren Angaben zu Leistung und Region";
  return { region, offer, proof, claims };
}

function detectPrimaryOffer(profile, summary, benchmark) {
  const context = `${profile.context || ""} ${profile.website || ""}`.toLowerCase();
  if (/bad|badsanierung|fliesen|fliesenleger/.test(context)) return "Badsanierung";
  if (/gartenplanung/.test(context)) return "Gartenplanung";
  if (/terrassenbau/.test(context)) return "Terrassenbau";
  if (/gartenpflege/.test(context)) return "Gartenpflege";
  if (summary?.bestRows[0]?.name) return cleanOfferName(summary.bestRows[0].name);
  if (benchmark.label === "Handwerk") return "Ihr Projekt";
  if (benchmark.label === "Gesundheit / Praxis") return "Ihren Termin";
  return "Ihr Angebot";
}

function cleanOfferName(name) {
  return String(name || "Ihr Angebot").replace(/\b(angebot|kampagne|suche|pmax)\b/gi, "").replace(/\s+/g, " ").trim() || "Ihr Angebot";
}

function buildBudgetLeakCopyBlocks(row, matchingTerms = []) {
  if (!matchingTerms.length) {
    return [copyBlock("Noch nichts ausschließen", [`Für ${row.name} liegen keine konkreten unpassenden Suchbegriffe vor.`], "info", "Der Agent erfindet keine negativen Keywords. Diese Kampagne bleibt bis zu ausreichenden Suchbegriffs-Daten im Testmodus.")];
  }
  return [copyBlock("Diese belegten Suchbegriffe ausschließen", matchingTerms.map((item) => item.term), "bad", "Nur diese tatsächlich gelesenen Suchbegriffe als negative Keywords eintragen.")];
}

function buildSearchAdCopyBlocks({ region, offer, proof, claims = {} }) {
  const sentenceOffer = offerSentenceObject(offer);
  const advisoryCta = claims.freeConsultation ? "Kostenlose Erstberatung" : claims.personalConsultation ? "Persönliche Beratung anfragen" : "Projektanfrage senden";
  const finalCta = claims.nonBinding ? "Jetzt unverbindlich anfragen." : "Jetzt Anfrage senden.";
  const offerLine = claims.transparentOffer ? "Anfrage senden und transparentes Angebot erhalten." : "Anfrage senden und Rückmeldung erhalten.";
  return [
    copyBlock("Neue Anzeige A einfügen", [
      `${offer} in ${region}`,
      advisoryCta,
      "Jetzt Anfrage senden",
      `Planen Sie ${sentenceOffer} mit ${proof}.`,
      offerLine,
    ], "good", "Diese Vorlage als neue Suchanzeige anlegen. Nicht die alte Anzeige überschreiben. Es werden keine unbestätigten Preis-, Bindungs- oder Garantieversprechen verwendet."),
    copyBlock("Neue Anzeige B einfügen", [
      claims.expertBusiness ? `${offer} vom Fachbetrieb` : `${offer} für Ihr Projekt`,
      `Vor Ort in ${region}`,
      "Angebot anfordern",
      claims.personalConsultation ? `Persönliche Beratung und klare Planung für ${sentenceOffer}.` : `Klare Angaben und Planung für ${sentenceOffer}.`,
      finalCta,
    ], "good", "Alternative neue Suchanzeige. Eine Variante reicht für den Start. Preis- oder Bindungsaussagen werden nur genutzt, wenn sie im Kontext bestätigt sind."),
  ];
}

function buildLandingPageCopyBlocks({ region, offer, claims = {} }) {
  const requestLine = claims.transparentOffer
    ? `${claims.personalConsultation ? "Persönliche Beratung und " : ""}transparentes Angebot.`
    : claims.personalConsultation ? "Persönliche Beratung und klare Rückmeldung." : "Klare Angaben und direkte Rückmeldung.";
  const buttonLine = claims.freeConsultation ? "Jetzt kostenlose Anfrage senden" : "Jetzt Anfrage senden";
  return [
    copyBlock("Oben auf die Website setzen", [
      `${offer} in ${region}`,
      requestLine,
      buttonLine,
    ]),
    copyBlock("Formular auf diese Felder kürzen", [
      "Name",
      "Telefonnummer",
      "Ort",
      "Was soll gemacht werden?",
      "Wunschtermin",
    ]),
  ];
}

function buildPerformanceMaxCopyBlocks({ region, offer, claims = {} }) {
  const pmaxText = claims.nonBinding ? "Jetzt unverbindlich anfragen." : claims.personalConsultation ? "Jetzt Beratung anfragen." : "Jetzt Informationen anfragen.";
  return [
    copyBlock("Asset-Gruppe anlegen", [
      `${offer} ${region}`,
      `Zielseite: ${offer}`,
      `${offer} in ${region}. ${pmaxText}`,
    ]),
    copyBlock("Texte kopieren", [
      `${offer} anfragen`,
      claims.expertBusiness ? "Beratung vom Fachbetrieb" : "Informationen zum Angebot",
      claims.transparentOffer ? "Transparentes Angebot erhalten" : "Rückmeldung erhalten",
      "Jetzt Anfrage senden",
    ]),
  ];
}

function buildAssetCopyBlocks({ claims = {} }) {
  const sitelinks = ["Leistungen", claims.references ? "Referenzen" : "Über uns", "Angebot", "Kontakt"];
  const additions = ["Klare Rückmeldung", "Anfrage direkt senden"];
  if (claims.personalConsultation) additions.unshift("Persönliche Beratung");
  if (claims.expertBusiness) additions.unshift("Fachbetrieb");
  return [
    copyBlock("Sitelinks", sitelinks, "good", "Nur Seiten verwenden, die auf der Website tatsächlich vorhanden sind."),
    copyBlock("Zusatzinformationen", additions, "good", "Nur bestätigte Leistungsversprechen verwenden. Keine Gratis-, Garantie- oder Platzierungsversprechen ergänzen."),
  ];
}

function offerSentenceObject(offer) {
  const text = String(offer || "Ihr Projekt").toLowerCase();
  if (/gartenplanung/.test(text)) return "Ihr Gartenprojekt";
  if (/terrassenbau/.test(text)) return "Ihre Terrasse";
  if (/gartenpflege/.test(text)) return "Ihre Gartenpflege";
  if (/badsanierung/.test(text)) return "Ihr Bad";
  if (/^ihr|^ihre|^ihren/.test(text)) return offer;
  return `Ihr ${text}`;
}

function primaryLocation(region) {
  return String(region || "Ihre Region").split("+")[0].split(",")[0].trim() || "Ihre Region";
}

function copyBlock(title, lines, tone = "neutral", instruction = "") {
  return { title, lines, tone, instruction, checks: buildCopyChecks(lines, tone) };
}

function buildCopyChecks(lines, tone = "neutral") {
  const text = lines.join(" ");
  const checks = [];
  if (tone === "bad") {
    if (/negative|ausschließen|reduzieren|pausieren|nicht|beobachten|jobs|kostenlos|scroll|seitenbesuch/i.test(text)) checks.push("schlecht oder ausschließen");
    checks.push("nicht skalieren");
  } else {
    if (lines.length <= 5) checks.push("kurz genug zum Kopieren");
    if (/anfrage|termin|angebot|senden|sichern/i.test(text)) checks.push("klarer nächster Schritt");
    if (/köln|hamburg|berlin|region|vor ort|\+\s?\d+/i.test(text)) checks.push("lokaler Bezug");
    if (!/garantiert|platz 1|sicher gewinnen|100 %|kostenlos|gratis|kostenfrei|unverbindlich/i.test(text)) checks.push("keine unbestätigten Versprechen");
  }
  return checks;
}

function buildExecutiveSummary(profile, summary, score, savingsEstimate, trendAnalysis, analysisQuality) {
  if (!summary) {
    return {
      verdict: "Noch kein belastbarer Performance-Audit möglich.",
      narrative: "Ohne CSV-Export kann der Bericht nur Setup-Risiken und Datenanforderungen bewerten. Der nächste Schritt ist ein Export mit Kosten, Klicks, Impressionen und Conversions.",
      commercialAngle: profile.monthlyBudget
        ? `Bei ${formatMoney(profile.monthlyBudget)} Monatsbudget sollte der erste Audit zwingend verschwendete Ausgaben und Tracking-Qualität quantifizieren.`
        : "Das kommerzielle Potenzial wird belastbar, sobald Budget- und Conversion-Daten vorliegen.",
    };
  }

  const quality = analysisQuality.status === "hoch" ? "belastbar" : analysisQuality.status === "mittel" ? "eingeschränkt belastbar" : "nicht ausreichend belastbar";
  const trendSentence = trendAnalysis?.available ? ` ${trendAnalysis.headline}` : " Ein belastbarer Zeitvergleich ist noch nicht möglich.";
  return {
    verdict: `${scoreLabel(score)} mit ${quality}er Datenbasis.`,
    narrative: `Der Export zeigt ${formatMoney(summary.totals.cost)} Kosten, ${formatNumber(summary.totals.clicks)} Klicks und ${formatNumber(summary.totals.conversions)} Conversions. Der wichtigste kurzfristige Hebel liegt bei ${formatMoney(summary.zeroConversionCost)} Ausgaben ohne gemessene Conversion.${trendSentence}`,
    commercialAngle: savingsEstimate.available
      ? `Vorsichtige Bandbreite: ${formatMoney(savingsEstimate.low)} bis ${formatMoney(savingsEstimate.high)} mögliches Einsparpotenzial im betrachteten Zeitraum. Keine Ergebnisgarantie.`
      : "Das Einsparpotenzial wird bewusst nicht beziffert, solange Datenqualität oder Volumen dafür nicht ausreichen.",
  };
}

function buildTopFindings(summary, benchmark, trendAnalysis) {
  if (!summary) return [];
  const findings = [];

  if (summary.qualityGate.blockers.length) {
    findings.push(finding("Datenbasis begrenzt", summary.qualityGate.blockers[0], "hoch", "niedrig"));
  }
  if (summary.zeroConversionCost > 0) {
    findings.push(finding("Budget ohne Conversion", `${formatMoney(summary.zeroConversionCost)} wurden ohne messbare Conversion ausgegeben.`, "hoch", "hoch"));
  }
  if (summary.ctr && summary.ctr < benchmark.ctr) {
    findings.push(finding("CTR unter Benchmark", `${formatPercent(summary.ctr)} liegt unter dem Richtwert ${formatPercent(benchmark.ctr)}.`, "mittel", "hoch"));
  }
  if (summary.conversionRate && summary.conversionRate < benchmark.conversionRate) {
    findings.push(finding("Conversion-Rate unter Erwartung", `${formatPercent(summary.conversionRate)} deutet auf Landingpage- oder Intent-Probleme hin.`, "hoch", "hoch"));
  }
  if (summary.intentBreakdown.some((item) => ["Informativ", "Irrelevant", "Jobs/Karriere"].includes(item.label) && item.cost > 0)) {
    findings.push(finding("Schwache Suchintention erkannt", "Ein Teil des Budgets liegt in potenziell schwachen Intent-Clustern.", "mittel", "mittel"));
  }

  const negativeTrend = trendAnalysis?.metrics?.find((metric) => metric.sufficient && metric.assessment === "verschlechtert");
  if (negativeTrend) findings.push(finding(`${negativeTrend.label}-Trend verschlechtert`, negativeTrend.explanation, "hoch", negativeTrend.confidence));

  return findings.slice(0, 5);
}

function finding(title, evidence, impact, confidence) {
  return { title, evidence, impact, confidence };
}

function buildMissingDataList(summary) {
  if (!summary) {
    return ["Kampagnen- oder Suchbegriffs-CSV", "Klicks", "Impressionen", "Kosten", "Conversions", "Conversion-Wert", "Gebotsstrategie", "Kampagnentyp"];
  }

  const missing = summary.missingCoreColumns.map((group) => columnLabels[group] ?? group);
  if (!summary.detectedGroups.includes("conversionValue")) missing.push("Conversion-Wert");
  if (!summary.detectedGroups.includes("campaignType")) missing.push("Kampagnentyp");
  if (!summary.detectedGroups.includes("bidStrategy")) missing.push("Gebotsstrategie");
  if (!summary.detectedGroups.includes("name")) missing.push("Kampagnen-/Keyword-/Suchbegriffname");
  return [...new Set(missing)];
}

function buildThirtyDayPlan(summary) {
  return [
    {
      phase: "Woche 1",
      title: "Messung und Datenbasis absichern",
      body: summary?.qualityGate.status === "ready" ? "Conversion-Aktionen bereinigen, primäre Ziele setzen und Wertdaten ergänzen." : "Fehlende Spalten und Tracking-Setup beschaffen, bevor harte Budgetentscheidungen getroffen werden.",
    },
    {
      phase: "Woche 2",
      title: "Budget-Lecks schließen",
      body: "Kosten ohne Conversion, schwache Intent-Cluster und unpassende Suchbegriffe priorisiert bereinigen.",
    },
    {
      phase: "Woche 3",
      title: "Conversion-Hebel verbessern",
      body: "Landingpages, Formulare, Trust-Signale und Message-Match zwischen Anzeige und Zielseite umbauen.",
    },
    {
      phase: "Woche 4",
      title: "Tests und Skalierung",
      body: "Neue Anzeigenvarianten, Gebotsstrategie-Anpassungen und wertbasierte Optimierung kontrolliert testen.",
    },
  ];
}

function buildStakeholderNotes(profile, summary, savingsEstimate, analysisQuality) {
  const savingsText = savingsEstimate.available
    ? `${formatMoney(savingsEstimate.low)} bis ${formatMoney(savingsEstimate.high)}`
    : "noch nicht belastbar quantifizierbares";
  return {
    executive: summary
      ? `Für die Geschäftsführung zählt aktuell: ${formatMoney(summary.zeroConversionCost)} Ausgaben ohne gemessene Conversion und ${savingsText} Einsparpotenzial. Analysequalität: ${analysisQuality.score}/100.`
      : "Für die Geschäftsführung fehlt noch die belastbare Kosten- und Conversion-Basis.",
    marketer: summary
      ? `Für das Marketing hat der Agent die ersten Hebel erkannt: Suchintention, Conversion-Tracking, Gebotsstrategie und Landingpage-Match. Daten-Confidence: ${summary.qualityGate.confidence}.`
      : "Für das Marketing werden zuerst Suchbegriffe, Kampagnentypen, Gebotsstrategie und Conversion-Aktionen benötigt.",
    sales: profile.leadCompany ? `Nächster Beratungsschritt für ${profile.leadCompany}: Datenlücken schließen und die priorisierten Maßnahmen im Konto umsetzen.` : "Nächster Beratungsschritt: Datenlücken schließen und die priorisierten Maßnahmen im Konto umsetzen.",
  };
}

function answerAuditQuestion(question) {
  const profile = state.lastProfile;
  const report = state.lastReport;
  const summary = state.csvSummary;
  const normalized = question.toLowerCase();

  if (!report || !profile) {
    return "Aktuell liegt noch kein generierter Audit vor. Bitte zuerst Unternehmenskontext und Daten hinterlegen und dann den Audit generieren. Danach kann ich Rückfragen zum konkreten Bericht beantworten.";
  }

  if (matchesAny(normalized, ["score", "niedrig", "bewertung", "punktzahl"])) {
    return `Der Score liegt bei ${report.score}/100 und bedeutet: ${report.scoreLabel}. Hauptgründe: ${summarizePriorityTitles(report.priorities)}. Daten-Confidence: ${summary?.qualityGate.confidence ?? "niedrig"}.`;
  }

  if (matchesAny(normalized, ["zuerst", "erste", "priorität", "maßnahme", "umsetzen", "starten"])) {
    const firstAction = report.actionPlaybook[0];
    if (firstAction) {
      const copy = firstAction.copyBlocks[0]?.lines?.join(" | ");
      return `${copy ? `Zuerst kopieren/eintragen: ${copy}. ` : ""}Dann: ${firstAction.doThis} Ort: ${firstAction.where}. Warum: ${firstAction.why}`;
    }
    const fallbackAction = report.immediateActions[0] ?? report.optimizationPlan[0]?.action;
    return `Die erste Maßnahme sollte sein: ${fallbackAction} Grund: Das ist der schnellste Weg, entweder Messfehler auszuschließen oder direkt verschwendetes Budget zu reduzieren.`;
  }

  if (matchesAny(normalized, ["daten", "fehlen", "besser", "qualität", "spalten", "csv"])) {
    return report.missingData.length
      ? `Für eine bessere Analyse fehlen oder wären hilfreich: ${report.missingData.join(", ")}. Ohne diese Daten bleiben einzelne Empfehlungen bewusst mit niedrigerer Sicherheit markiert.`
      : `Die wichtigsten Kernspalten sind vorhanden. Als nächste Qualitätsstufe wären Suchbegriffe, Conversion-Werte, Kampagnentypen, Gebotsstrategie und CRM-Leadqualität wertvoll.`;
  }

  if (matchesAny(normalized, ["geschäftsführung", "chef", "ceo", "management", "erklären"])) {
    return report.stakeholderNotes.executive;
  }

  if (matchesAny(normalized, ["tracking", "conversion", "messung"])) {
    return summary?.totals.conversions
      ? `Es wurden ${formatNumber(summary.totals.conversions)} Conversions erkannt. Der nächste Schritt ist: echte Hauptziele setzen, doppelte Zählung entfernen, Anruf-Tracking, Formular-Tracking und Offline-Lead-Import sauber zuordnen.`
      : "Es wurden keine Conversions erkannt. Das kann entweder an schlechtem Traffic oder an fehlendem Tracking liegen. Vor Budgetentscheidungen muss eine Test-Conversion ausgelöst und eine echte Haupt-Conversion gesetzt werden.";
  }

  if (matchesAny(normalized, ["budget", "verschwendet", "kosten", "einspar", "wasted"])) {
    return summary
      ? `Im aktuellen Export liegen ${formatMoney(summary.zeroConversionCost)} Kosten ohne Conversion. Konservativ geschätztes Einsparpotenzial: ${formatMoney(report.savingsPotential)}. Der Agent hat daraus konkrete Ausschlüsse, Zielseiten-Änderungen und Budgetentscheidungen abgeleitet.`
      : "Ohne CSV-Export kann ich verschwendetes Budget noch nicht belastbar quantifizieren. Dafür brauche ich mindestens Kosten und Conversions.";
  }

  if (matchesAny(normalized, ["portfolio", "zielprofil", "perfekt", "konto umbauen", "rausnehmen", "hinzufügen", "skalieren"])) {
    const plan = report.portfolioPlan;
    return `Das Zielprofil ist: rausnehmen: ${plan.remove.slice(0, 3).map((item) => item.title).join(", ") || "noch nichts sicher erkannt"}. Verbessern: ${plan.improve.slice(0, 3).map((item) => item.title).join(", ") || "keine klaren Schwachstellen"}. Skalieren: ${plan.scale.slice(0, 3).map((item) => item.title).join(", ") || "erst nach mehr Daten"}. Hinzufügen: ${plan.add.slice(0, 3).map((item) => item.title).join(", ")}. Im Report steht daraus die komplette Soll-Struktur für Kampagnen, Keywords, Anzeigen, Conversions, Budget und Zielseiten.`;
  }

  if (matchesAny(normalized, ["landingpage", "website", "formular", "seite"])) {
    return "Der Agent leitet Landingpage-Maßnahmen ab, wenn Klicks vorhanden sind, aber die Conversion-Rate schwach ist. Wichtig sind Ladezeit, mobile Darstellung, klarer CTA, kurze Formulare, Trust-Signale und Übereinstimmung zwischen Anzeige und Zielseite.";
  }

  if (matchesAny(normalized, ["pmax", "performance max", "asset", "creative"])) {
    return summary?.campaignTypes.some((type) => /performance|max|pmax/i.test(type))
      ? "Performance Max wurde in den Daten erkannt. Nächste Umsetzung: Asset-Gruppen nach Angebots-Theme trennen, Zielseiten zuweisen, Search-Term-Insights nutzen, Creatives ergänzen und Audience Signals setzen."
      : "In den aktuellen Daten wurde Performance Max nicht eindeutig erkannt. Falls PMax genutzt wird, sollte ein separater Export mit Kampagnentyp, Asset-Gruppen und Search-Term-Insights ergänzt werden.";
  }

  return `Basierend auf dem aktuellen Audit: ${report.executiveSummary.verdict} Die wichtigsten nächsten Schritte sind: ${report.actionPlaybook.slice(0, 2).map((item) => `${item.title}: ${item.doThis}`).join(" ")} Für eine präzisere Antwort bitte nach Score, Datenlücken, Budget, Tracking, Landingpage oder erster Maßnahme fragen.`;
}

function matchesAny(text, terms) {
  return terms.some((term) => text.includes(term));
}

function summarizePriorityTitles(priorities) {
  if (!priorities.length) return "keine kritischen Prioritäten erkannt; die Bewertung wird mit mehr Daten schärfer";
  return priorities.slice(0, 3).map((item) => item.title).join(", ");
}

function goalLabel(goal) {
  const labels = {
    leads: "Mehr qualifizierte Leads",
    sales: "Mehr Verkäufe",
    profit: "Profitabilität / ROAS",
    local: "Lokale Anfragen",
    awareness: "Reichweite / Bekanntheit",
  };
  return labels[goal] ?? "nicht angegeben";
}

function renderPortfolioCard(title, intro, items) {
  const content = items.length
    ? items.map((item) => `<li><span>${escapeHtml(item.action)}</span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.reason)}</small></li>`).join("")
    : "<li><span>Daten fehlen</span><strong>Noch keine sichere Maßnahme</strong><small>Für diesen Bereich fehlen belastbare Kontodaten. Der Agent fordert diese Daten an, statt eine unsichere Empfehlung zu geben.</small></li>";

  return `
    <div class="portfolio-card">
      <h4>${escapeHtml(title)}</h4>
      <p>${escapeHtml(intro)}</p>
      <ul>${content}</ul>
    </div>
  `;
}

function renderTrendSection(trend) {
  if (!trend?.available) {
    return `<div class="report-section"><h3>Trend und Saisonalität</h3><p class="muted">${escapeHtml(trend?.headline || "Noch keine belastbare Trendbewertung möglich.")}</p><p class="muted">${escapeHtml(trend?.quality?.reasons?.[0] || "Mindestens 60 Tage Tagesdaten werden benötigt.")}</p></div>`;
  }
  const important = trend.metrics.filter((metric) => ["cost", "ctr", "conversions", "conversionRate", "cpa", "roas"].includes(metric.key));
  const points = trend.chart?.weekly || [];
  const maxCost = Math.max(...points.map((point) => point.cost || 0), 1);
  const market = trend.marketDemand;
  const maxSearches = Math.max(...(market?.monthly || []).map((point) => point.searches || 0), 1);
  return `
    <div class="report-section trend-section">
      <div class="section-heading-row"><div><h3>Trend und Saisonalität</h3><p class="muted">Aktuelle 30 Tage im Vergleich zu den vorherigen 30 Tagen.</p></div><span class="quality-badge ${escapeHtml(trend.quality.status)}">Trendqualität ${escapeHtml(trend.quality.status)} · ${trend.quality.score}/100</span></div>
      <p><strong>${escapeHtml(trend.headline)}</strong></p>
      <div class="trend-metrics">${important.map((metric) => `<div class="trend-metric ${escapeHtml(metric.assessment)}"><span>${escapeHtml(metric.label)}</span><strong>${formatTrendValue(metric.key, metric.current)}</strong><small>${metric.changePercent === null ? "kein Vergleich" : signedTrend(metric.changePercent)} · Confidence: ${escapeHtml(metric.confidence)}</small></div>`).join("")}</div>
      <div class="trend-bars" aria-label="Wöchentlicher Kostenverlauf">${points.map((point) => `<div title="${escapeHtml(point.start || point.date || "Woche")}: ${formatMoney(point.cost)}"><span style="height:${Math.max(4, Math.round(((point.cost || 0) / maxCost) * 100))}%"></span><small>${escapeHtml(String(point.start || point.date || "").slice(5))}</small></div>`).join("")}</div>
      ${trend.anomalies.length ? `<p class="trend-warning"><strong>${trend.anomalies.length} Anomalie${trend.anomalies.length === 1 ? "" : "n"}:</strong> ungewöhnliche Tageswerte werden markiert und nicht als Normalzustand interpretiert.</p>` : ""}
      <p class="muted">${escapeHtml(trend.seasonality.message)}</p>
      <div class="market-demand">
        <h4>Externe Marktnachfrage</h4>
        <p>${escapeHtml(market?.headline || "Keine externen Marktnachfrage-Daten verfügbar.")}</p>
        ${market?.available ? `<div class="trend-bars market-bars" aria-label="Monatliche Google-Suchnachfrage">${market.monthly.map((point) => `<div title="${escapeHtml(point.date)}: ${formatNumber(point.searches)} Suchen"><span style="height:${Math.max(4, Math.round(((point.searches || 0) / maxSearches) * 100))}%"></span><small>${escapeHtml(point.date.slice(2))}</small></div>`).join("")}</div><p class="muted">${escapeHtml(market.limitation)}</p>` : ""}
      </div>
    </div>`;
}

function formatTrendValue(key, value) {
  if (["cost", "cpa"].includes(key)) return formatMoney(value);
  if (["ctr", "conversionRate"].includes(key)) return formatPercent(value);
  if (key === "roas") return Number(value || 0).toFixed(2);
  return formatNumber(value);
}

function signedTrend(value) {
  if (value === null || !Number.isFinite(Number(value))) return "kein Vergleich";
  const numeric = Number(value);
  return `${numeric > 0 ? "+" : ""}${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 }).format(numeric)} %`;
}

function renderReport(profile, report) {
  const industryLabel = benchmarks[profile.industry]?.label ?? "Unternehmen";
  const summary = state.csvSummary;
  dom.reportTitle.textContent = `${industryLabel} Audit`;
  const scoreColor = report.score >= 75 ? "var(--good)" : report.score >= 55 ? "var(--warn)" : "var(--bad)";

  const metricsHtml = summary
    ? `
      <div class="report-section">
        <h3>Erkannte Kennzahlen</h3>
        <div class="metric-grid">
          <div class="metric"><span>Klicks</span><strong>${formatNumber(summary.totals.clicks)}</strong></div>
          <div class="metric"><span>Kosten</span><strong>${formatMoney(summary.totals.cost)}</strong></div>
          <div class="metric"><span>CTR</span><strong>${formatPercent(summary.ctr)}</strong></div>
          <div class="metric"><span>${report.benchmark.cpaLabel}</span><strong>${summary.cpa ? formatMoney(summary.cpa) : "n/a"}</strong></div>
          <div class="metric"><span>Ø CPC</span><strong>${summary.avgCpc ? formatMoney(summary.avgCpc) : "n/a"}</strong></div>
          <div class="metric"><span>Daten-Vertrauen</span><strong>${summary.dataQuality}/100</strong></div>
          <div class="metric"><span>Ohne Conversion</span><strong>${formatMoney(summary.zeroConversionCost)}</strong></div>
          <div class="metric"><span>Einsparpotenzial</span><strong>${report.savingsEstimate.available ? `${formatMoney(report.savingsEstimate.low)}-${formatMoney(report.savingsEstimate.high)}` : "nicht belastbar"}</strong></div>
        </div>
        <div class="tag-row">${summary.detectedColumns.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("")}</div>
      </div>
    `
    : `
      <div class="report-section">
        <h3>Datenlage</h3>
        <p class="muted">Noch keine CSV-Kennzahlen vorhanden. Der Report bewertet deshalb vor allem Setup-Risiken.</p>
      </div>
    `;

  const wastedHtml = summary?.wastedRows.length
    ? `
      <div class="report-section">
        <h3>Top Kosten ohne Conversion</h3>
        <ul class="recommendation-list">
          ${summary.wastedRows
            .map((row) => `<li class="warn"><strong>${escapeHtml(row.name)}</strong><br>${formatMoney(row.cost)} bei ${formatNumber(row.clicks)} Klicks</li>`)
            .join("")}
        </ul>
      </div>
    `
    : "";

  const bestHtml = summary?.bestRows.length
    ? `
      <div class="report-section">
        <h3>Beste Conversion-Träger</h3>
        <ul class="recommendation-list">
          ${summary.bestRows
            .map((row) => `<li><strong>${escapeHtml(row.name)}</strong><br>${formatNumber(row.conversions)} Conversions bei ${formatMoney(row.cost)}</li>`)
            .join("")}
        </ul>
      </div>
    `
    : "";

  const topFindingsHtml = report.topFindings.length
    ? report.topFindings
        .map((item) => `<div class="priority-item"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.evidence)}</span><span class="muted">Impact: ${escapeHtml(item.impact)} · Confidence: ${escapeHtml(item.confidence)}</span></div>`)
        .join("")
    : "<p class=\"muted\">Noch keine belastbaren Top-Befunde. CSV-Daten nachreichen.</p>";

  const intentHtml = summary?.intentBreakdown.length
    ? `
      <div class="report-section">
        <h3>Suchintention-Cluster</h3>
        <div class="priority-grid">
          ${summary.intentBreakdown
            .map((item) => `<div class="priority-item"><strong>${escapeHtml(item.label)}</strong><span>${formatMoney(item.cost)} · ${formatNumber(item.clicks)} Klicks · ${formatNumber(item.conversions)} Conversions</span><span class="muted">${item.examples.map(escapeHtml).join(", ")}</span></div>`)
            .join("")}
        </div>
      </div>
    `
    : "";

  const coverHtml = `
    <div class="report-cover">
      <p class="eyebrow">Google Ads Audit Report</p>
      <h3>${escapeHtml(profile.leadCompany || profile.adsAccountName || profile.website || "Unbenanntes Konto")}</h3>
      <span>${escapeHtml(profile.analysisWindow || "Aktueller Analysezeitraum")} · ${escapeHtml(report.scoreLabel)} · Score ${report.score}/100</span>
      <p>${escapeHtml(report.executiveSummary.verdict)}</p>
    </div>
  `;

  const dataCoverageHtml = `
    <div class="report-section">
      <h3>Datenabdeckung</h3>
      <div class="tag-row">${report.dataCoverage.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("")}</div>
    </div>
  `;

  const rootCauseHtml = report.rootCauses.length
    ? `
      <div class="report-section">
        <h3>Ursachenanalyse</h3>
        <div class="priority-grid">
          ${report.rootCauses.map((item) => `<div class="priority-item"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.body)}</span><span class="muted">Confidence: ${escapeHtml(item.confidence)}</span></div>`).join("")}
        </div>
      </div>
    `
    : "";

  const expectedEffectsHtml = report.expectedEffects.length
    ? `
      <div class="report-section">
        <h3>Erwarteter Effekt</h3>
        <ul class="recommendation-list">${report.expectedEffects.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </div>
    `
    : "";

  const portfolioHtml = `
    <div class="report-section portfolio-section">
      <h3>Portfolio-Optimierung: Zielprofil</h3>
      <p class="muted">Dieser Abschnitt beschreibt das Zielbild, nicht die automatische Freigabe jeder Änderung. Schlechte Signale werden entfernt, mittelgute Elemente verbessert und starke Bereiche gezielt ausgebaut. Die verbindliche Entscheidung steht jeweils im Umsetzungsplan.</p>
      <div class="portfolio-grid">
        ${renderPortfolioCard("Rausnehmen", "Alles, was Budget oder Lernsignale verschlechtert.", report.portfolioPlan.remove)}
        ${renderPortfolioCard("Verbessern", "Bestehende Elemente, die bleiben dürfen, aber klarer werden müssen.", report.portfolioPlan.improve)}
        ${renderPortfolioCard("Skalieren", "Was bereits funktioniert und geschützt oder ausgebaut wird.", report.portfolioPlan.scale)}
        ${renderPortfolioCard("Hinzufügen", "Was dem Konto fehlt, damit es vollständiger arbeitet.", report.portfolioPlan.add)}
      </div>
      <div class="target-profile">
        <h4>Perfektes Zielprofil für dieses Konto</h4>
        ${report.portfolioPlan.targetProfile
          .map(
            (block) => `
              <div class="target-profile-block">
                <strong>${escapeHtml(block.title)}</strong>
                <ul>${block.lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>
              </div>
            `,
          )
          .join("")}
      </div>
    </div>
  `;

  const actionPlaybookHtml = report.actionPlaybook
    .map(
      (item, index) => `
        <div class="action-step">
          <div class="action-step-index">${index + 1}</div>
          <div>
            <div class="action-step-header">
              <strong>${escapeHtml(item.title)}</strong>
              <span>${escapeHtml(item.priority)}</span>
            </div>
            <div class="decision-strip ${escapeHtml(item.decisionMode)}"><strong>${escapeHtml(item.decisionLabel)}</strong><span>${escapeHtml(item.qualityReason)}</span></div>
            <div class="action-meta">
              <span>Aufwand: ${escapeHtml(item.effort)}</span>
              <span>Wirkung: ${escapeHtml(item.impact)}</span>
              <span>Risiko: ${escapeHtml(item.risk)}</span>
              <span>Confidence: ${escapeHtml(item.confidence)}</span>
            </div>
            <div class="cause-strip">
              <span>Ursache: ${escapeHtml(item.cause)}</span>
              <span>Erwarteter Effekt: ${escapeHtml(item.expectedEffect)}</span>
            </div>
            <div class="evidence-box"><strong>Beleg</strong><span>${escapeHtml(item.evidence)}</span><small>${escapeHtml(item.trendContext)}</small></div>
            ${item.copyBlocks.length ? `
              <div class="copy-kit ${escapeHtml(item.decisionMode)}">
                <strong>${item.decisionMode === "umsetzen" ? "Jetzt kopieren oder eintragen" : item.decisionMode === "testen" ? "Nur für den kontrollierten Test kopieren" : "Vorlage für später - noch nicht anwenden"}</strong>
                ${item.copyBlocks
                  .map(
                    (block) => `
                      <div class="copy-card ${escapeHtml(block.tone || "neutral")}">
                        <div class="copy-card-header">
                          <span>${escapeHtml(block.title)}</span>
                          <button type="button" data-copy>Kopieren</button>
                        </div>
                        ${block.instruction ? `<p class="copy-instruction">${escapeHtml(block.instruction)}</p>` : ""}
                        <pre>${escapeHtml(block.lines.join("\n"))}</pre>
                        ${block.checks?.length ? `<div class="copy-checks">${block.checks.map((check) => `<span>${escapeHtml(check)}</span>`).join("")}</div>` : ""}
                      </div>
                    `,
                  )
                  .join("")}
              </div>
            ` : ""}
            ${item.beforeAfter.length ? `
              <div class="before-after">
                ${item.beforeAfter.map((line) => `<span>${escapeHtml(line)}</span>`).join("")}
              </div>
            ` : ""}
            ${item.navSteps.length ? `
              <div class="nav-steps">
                <strong>Klickpfad</strong>
                <ol>${item.navSteps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
              </div>
            ` : ""}
            <dl>
              <div>
                <dt>Mach das</dt>
                <dd>${escapeHtml(item.doThis)}</dd>
              </div>
              <div>
                <dt>Warum</dt>
                <dd>${escapeHtml(item.why)}</dd>
              </div>
              ${item.beginner ? `
                <div class="beginner-note">
                  <dt>Einfach gesagt</dt>
                  <dd>${escapeHtml(item.beginner)}</dd>
                </div>
              ` : ""}
              <div>
                <dt>Ziel</dt>
                <dd>${escapeHtml(item.success)}</dd>
              </div>
              <div>
                <dt>Sicherheitsregel</dt>
                <dd>${escapeHtml(item.guardrail)}</dd>
              </div>
            </dl>
            <div class="action-status" aria-label="Umsetzungsstatus">
              <button type="button" data-action-status>Noch offen</button>
              <button type="button" data-action-status>Umgesetzt</button>
              <button type="button" data-action-status>An Agentur geben</button>
            </div>
          </div>
        </div>
      `,
    )
    .join("");

  dom.reportOutput.innerHTML = `
    <div class="report-view-toggle">
      <button type="button" class="active" data-report-view="beginner">Einfach</button>
      <button type="button" data-report-view="short">Kurz</button>
      <button type="button" data-report-view="expert">Experte</button>
    </div>
    ${coverHtml}
    <div class="report-section">
      <div class="score-card" style="--score: ${report.score}; --score-color: ${scoreColor};">
        <div class="score-ring"><strong>${report.score}</strong></div>
        <div>
          <h3>${report.scoreLabel}</h3>
          <p class="muted">Audit-Score aus Datenlage, Datenschutzstatus, Tracking-Signalen und Performance-Indikatoren.</p>
        </div>
      </div>
    </div>
    <div class="report-section executive-summary">
      <h3>Executive Summary</h3>
      <p><strong>${escapeHtml(report.executiveSummary.verdict)}</strong></p>
      <p>${escapeHtml(report.executiveSummary.narrative)}</p>
      <p class="muted">${escapeHtml(report.executiveSummary.commercialAngle)}</p>
    </div>
    <div class="report-section analysis-quality">
      <div class="section-heading-row"><div><h3>Analysequalität</h3><p>${escapeHtml(report.analysisQuality.statement)}</p></div><span class="quality-score">${report.analysisQuality.score}/100</span></div>
      <div class="quality-components">
        <span>Leistungsdaten ${report.analysisQuality.components.performanceData}/100</span>
        <span>Trenddaten ${report.analysisQuality.components.trendData}/100</span>
        <span>Kontoabdeckung ${report.analysisQuality.components.accountCoverage}/100</span>
        <span>Unternehmenskontext ${report.analysisQuality.components.businessContext}/100</span>
      </div>
      ${report.analysisQuality.limitations.length ? `<details><summary>Grenzen der Analyse</summary><ul>${report.analysisQuality.limitations.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></details>` : ""}
    </div>
    ${renderTrendSection(report.trendAnalysis)}
    <div class="report-section">
      <h3>Top-Befunde</h3>
      <div class="priority-grid">${topFindingsHtml}</div>
    </div>
    ${dataCoverageHtml}
    ${rootCauseHtml}
    ${expectedEffectsHtml}
    ${portfolioHtml}
    <div class="report-section">
      <h3>Analyse-Zuverlässigkeit</h3>
      <ul class="recommendation-list">
        ${(report.reliabilityNotes.length ? report.reliabilityNotes : ["Noch keine belastbaren CSV-Daten vorhanden."]).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
    </div>
    <div class="report-section">
      <h3>Unternehmenskontext</h3>
      <p>${escapeHtml(profile.context || "Noch kein Freitext hinterlegt.")}</p>
      <p class="muted">${escapeHtml(profile.website || "Keine Website angegeben")}${profile.region ? ` · ${escapeHtml(profile.region)}` : ""}${profile.analysisWindow ? ` · ${escapeHtml(profile.analysisWindow)}` : ""}</p>
      <p class="muted">Primäres Ziel: ${escapeHtml(goalLabel(profile.businessGoal))}</p>
      <p class="muted">${profile.leadCompany ? `Report für ${escapeHtml(profile.leadCompany)}` : "Noch keine Firma für PDF hinterlegt."}</p>
    </div>
    <div class="report-section">
      <h3>Prioritäten</h3>
      <div class="priority-grid">
        ${report.priorities.length ? report.priorities.map((item) => `<div class="priority-item"><strong>${escapeHtml(item.title)}</strong><span class="muted">${escapeHtml(item.body)} · Priorität: ${escapeHtml(item.severity)}</span></div>`).join("") : "<p class=\"muted\">Keine kritischen Prioritäten erkannt. Mit CSV-Export wird die Bewertung schärfer.</p>"}
      </div>
    </div>
    <div class="report-section">
      <h3>Datenschutz-Status</h3>
      <p>${profile.privacyConsent && profile.termsConsent ? "Zustimmung für diesen Audit liegt vor." : "Zustimmung fehlt."}</p>
      <p class="muted">${profile.adsConnected ? (state.adsConnection?.status === "live" ? `Live-Konto: ${escapeHtml(profile.adsAccountName || profile.adsCustomerId || "verbunden")} · Read-only API-Zugriff` : `Demo-Beispielprofil: ${escapeHtml(profile.adsAccountName || profile.adsCustomerId || "geladen")} · kein echter Google-Ads-Zugriff`) : "Noch kein Beispielprofil oder Export geladen."}</p>
    </div>
    ${metricsHtml}
    ${wastedHtml}
    ${bestHtml}
    ${intentHtml}
    <div class="report-section">
      <h3>Vollständiger Konto-Umbauplan</h3>
      <p class="muted">${report.actionPlaybook.length} konkrete Arbeitsschritte aus den gelesenen Kontodaten. Der Plan optimiert nicht nur einzelne Ideen, sondern Suchbegriffe, Anzeigen, Tracking, Zielseiten, Standorte, Uhrzeiten, Gebote, Assets und Skalierung.</p>
      <div class="action-playbook">${actionPlaybookHtml}</div>
    </div>
    <div class="report-section">
      <h3>Sofortmaßnahmen</h3>
      <ul class="recommendation-list">${report.immediateActions.map((item) => `<li><strong>${escapeHtml(item)}</strong></li>`).join("")}</ul>
    </div>
    <div class="report-section">
      <h3>Vom Agenten abgeleitete nächste Schritte</h3>
      <ul class="recommendation-list">${report.nextChecks.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    </div>
    <div class="report-section">
      <h3>Fehlende Daten für Maximalqualität</h3>
      <div class="tag-row">${report.missingData.length ? report.missingData.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("") : "<span class=\"tag\">Keine kritischen Datenlücken</span>"}</div>
    </div>
    <div class="report-section expert-only">
      <h3>Maximaler Optimierungsplan</h3>
      <div class="priority-grid">
        ${report.optimizationPlan
          .map(
            (item) => `
              <div class="priority-item">
                <strong>${escapeHtml(item.title)}</strong>
                <span>${escapeHtml(item.action)}</span>
                <span class="muted">Warum: ${escapeHtml(item.why)}</span>
                <span class="muted">Beleg: ${escapeHtml(item.evidence)} · Wirkung: ${escapeHtml(item.impact)}</span>
              </div>
            `,
          )
          .join("")}
      </div>
    </div>
    <div class="report-section">
      <h3>30-Tage-Plan</h3>
      <div class="priority-grid">
        ${report.thirtyDayPlan.map((item) => `<div class="priority-item"><strong>${escapeHtml(item.phase)} · ${escapeHtml(item.title)}</strong><span>${escapeHtml(item.body)}</span></div>`).join("")}
      </div>
    </div>
    <div class="report-section">
      <h3>Stakeholder-Sicht</h3>
      <div class="priority-grid">
        <div class="priority-item"><strong>Geschäftsführung</strong><span>${escapeHtml(report.stakeholderNotes.executive)}</span></div>
        <div class="priority-item"><strong>Marketing</strong><span>${escapeHtml(report.stakeholderNotes.marketer)}</span></div>
        <div class="priority-item"><strong>Nächster Beratungsschritt</strong><span>${escapeHtml(report.stakeholderNotes.sales)}</span></div>
      </div>
    </div>
    <div class="report-section">
      <h3>Empfehlungen</h3>
      <ul class="recommendation-list">
        ${report.recommendations
          .map((item) => `<li class="${item.tone}"><strong>${escapeHtml(item.title)}</strong><br>${escapeHtml(item.body)}</li>`)
          .join("")}
      </ul>
    </div>
  `;

  state.lastReportText = dom.reportOutput.innerText;
  dom.reportOutput.classList.add("view-beginner");
  const company = profile.leadCompany || profile.website || "Google Ads Audit";
  const payload = buildPrintPayload(company);
  localStorage.setItem("audit-print-report", JSON.stringify(payload));
  persistPrintReport(payload);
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

function capitalize(value) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
