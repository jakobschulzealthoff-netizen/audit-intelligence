import { createHash, randomBytes } from "node:crypto";

const AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_ADS_SCOPE = "https://www.googleapis.com/auth/adwords";
const SESSION_COOKIE = "ga_audit_session";
const OAUTH_STATE_COOKIE = "ga_audit_oauth_state";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

export function createGoogleAdsIntegration({ port }) {
  const oauthStates = new Map();
  const sessions = new Map();

  return {
    async handle(request, response, url) {
      pruneExpiredEntries(oauthStates, sessions);

      if (url.pathname === "/api/google-ads/config") {
        handleConfig(request, response, url, port);
        return true;
      }

      if (url.pathname === "/api/google-ads/oauth/start") {
        handleOAuthStart(request, response, url, port, oauthStates);
        return true;
      }

      if (url.pathname === "/api/google-ads/oauth/callback") {
        await handleOAuthCallback(request, response, url, port, oauthStates, sessions);
        return true;
      }

      if (url.pathname === "/api/google-ads/status") {
        await handleStatus(request, response, url, port, sessions);
        return true;
      }

      if (url.pathname === "/api/google-ads/account-data") {
        await handleAccountData(request, response, url, port, sessions);
        return true;
      }

      if (url.pathname === "/api/google-ads/disconnect") {
        handleDisconnect(request, response, url, sessions);
        return true;
      }

      return false;
    },
  };
}

function handleConfig(request, response, url, port) {
  if (request.method !== "GET") return methodNotAllowed(response);
  const config = getConfig(url, port);
  writeJson(response, {
    configured: config.configured,
    apiVersion: config.apiVersion,
    redirectUri: config.redirectUri,
    missing: config.missing,
    mode: "read_only",
  });
}

function handleOAuthStart(request, response, url, port, oauthStates) {
  if (request.method !== "GET") return methodNotAllowed(response);
  const config = getConfig(url, port);
  if (!config.configured) return configurationError(response, config);

  const state = randomToken(32);
  const codeVerifier = randomToken(64);
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  oauthStates.set(state, {
    codeVerifier,
    createdAt: Date.now(),
    redirectUri: config.redirectUri,
  });

  const authUrl = new URL(AUTHORIZATION_ENDPOINT);
  authUrl.searchParams.set("client_id", config.clientId);
  authUrl.searchParams.set("redirect_uri", config.redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", GOOGLE_ADS_SCOPE);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");
  authUrl.searchParams.set("include_granted_scopes", "true");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  response.writeHead(302, {
    location: authUrl.toString(),
    "set-cookie": serializeCookie(OAUTH_STATE_COOKIE, state, {
      maxAge: Math.floor(OAUTH_STATE_TTL_MS / 1000),
      secure: isSecureRequest(url),
    }),
    "cache-control": "no-store",
  });
  response.end();
}

async function handleOAuthCallback(request, response, url, port, oauthStates, sessions) {
  if (request.method !== "GET") return methodNotAllowed(response);
  const config = getConfig(url, port);
  if (!config.configured) return configurationError(response, config);

  const cookies = parseCookies(request.headers.cookie);
  const state = url.searchParams.get("state") || "";
  const code = url.searchParams.get("code") || "";
  const oauthError = url.searchParams.get("error");
  const pending = oauthStates.get(state);

  if (oauthError) return redirectToApp(response, `google_ads=error&reason=${encodeURIComponent(oauthError)}`);
  if (!code || !state || cookies[OAUTH_STATE_COOKIE] !== state || !pending) {
    return redirectToApp(response, "google_ads=error&reason=invalid_oauth_state");
  }

  oauthStates.delete(state);

  try {
    const tokens = await exchangeAuthorizationCode({
      code,
      codeVerifier: pending.codeVerifier,
      redirectUri: pending.redirectUri,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
    });
    const sessionId = randomToken(32);
    sessions.set(sessionId, {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || "",
      expiresAt: Date.now() + Number(tokens.expires_in || 3600) * 1000,
      createdAt: Date.now(),
      lastUsedAt: Date.now(),
    });

    response.writeHead(302, {
      location: "/app.html?google_ads=connected",
      "set-cookie": [
        serializeCookie(SESSION_COOKIE, sessionId, {
          maxAge: Math.floor(SESSION_TTL_MS / 1000),
          secure: isSecureRequest(url),
        }),
        serializeCookie(OAUTH_STATE_COOKIE, "", { maxAge: 0, secure: isSecureRequest(url) }),
      ],
      "cache-control": "no-store",
    });
    response.end();
  } catch (error) {
    redirectToApp(response, `google_ads=error&reason=${encodeURIComponent(publicError(error))}`);
  }
}

async function handleStatus(request, response, url, port, sessions) {
  if (request.method !== "GET") return methodNotAllowed(response);
  const config = getConfig(url, port);
  const session = getSession(request, sessions);
  if (!config.configured || !session) {
    writeJson(response, {
      configured: config.configured,
      authenticated: false,
      missing: config.missing,
      apiVersion: config.apiVersion,
      redirectUri: config.redirectUri,
    });
    return;
  }

  try {
    const accessToken = await ensureAccessToken(session, config);
    const customers = await listAccessibleCustomers(accessToken, config);
    writeJson(response, {
      configured: true,
      authenticated: true,
      apiVersion: config.apiVersion,
      accessibleCustomerIds: customers,
      expiresAt: new Date(session.expiresAt).toISOString(),
      mode: "read_only",
    });
  } catch (error) {
    writeJson(response, {
      configured: true,
      authenticated: false,
      error: publicError(error),
    }, 401);
  }
}

async function handleAccountData(request, response, url, port, sessions) {
  if (request.method !== "POST") return methodNotAllowed(response);
  const config = getConfig(url, port);
  if (!config.configured) return configurationError(response, config);

  const session = getSession(request, sessions);
  if (!session) return writeJson(response, { error: "Google-OAuth-Sitzung fehlt oder ist abgelaufen." }, 401);

  const body = await readJson(request);
  const customerId = normalizeCustomerId(body.customerId);
  const loginCustomerId = normalizeCustomerId(body.loginCustomerId);
  if (!customerId) return writeJson(response, { error: "Eine gültige zehnstellige Google-Ads-Kundennummer ist erforderlich." }, 400);

  try {
    const accessToken = await ensureAccessToken(session, config);
    const profile = await fetchAuditProfile({
      accessToken,
      config,
      customerId,
      loginCustomerId,
    });
    session.lastUsedAt = Date.now();
    writeJson(response, profile);
  } catch (error) {
    writeJson(response, { error: publicError(error), details: error.apiDetails || undefined }, error.statusCode || 502);
  }
}

function handleDisconnect(request, response, url, sessions) {
  if (request.method !== "POST") return methodNotAllowed(response);
  const cookies = parseCookies(request.headers.cookie);
  if (cookies[SESSION_COOKIE]) sessions.delete(cookies[SESSION_COOKIE]);
  response.writeHead(200, {
    "content-type": "application/json; charset=utf-8",
    "set-cookie": serializeCookie(SESSION_COOKIE, "", { maxAge: 0, secure: isSecureRequest(url) }),
    "cache-control": "no-store",
  });
  response.end(JSON.stringify({ disconnected: true }));
}

async function fetchAuditProfile({ accessToken, config, customerId, loginCustomerId }) {
  const warnings = [];
  const query = (gaql, label) => safeQuery({ accessToken, config, customerId, loginCustomerId, gaql, label, warnings });
  const trendRange = buildTrailingDateRange(90);

  const customerRows = await searchStream({
    accessToken,
    config,
    customerId,
    loginCustomerId,
    gaql: `SELECT customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone, customer.manager FROM customer LIMIT 1`,
  });
  const campaignRows = await searchStream({
    accessToken,
    config,
    customerId,
    loginCustomerId,
    gaql: `SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, campaign.bidding_strategy_type, campaign_budget.amount_micros, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.conversions_value FROM campaign WHERE segments.date DURING LAST_30_DAYS AND campaign.status != 'REMOVED' ORDER BY metrics.cost_micros DESC`,
  });

  const [searchTermRows, adRows, conversionRows, deviceRows, locationRows, scheduleRows, landingPageRows, dailyTrendRows] = await Promise.all([
    query(`SELECT campaign.name, search_term_view.search_term, metrics.clicks, metrics.cost_micros, metrics.conversions FROM search_term_view WHERE segments.date DURING LAST_30_DAYS ORDER BY metrics.cost_micros DESC LIMIT 500`, "Suchbegriffe"),
    query(`SELECT campaign.name, ad_group.name, ad_group_ad.status, ad_group_ad.ad.id, ad_group_ad.ad.type, ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.ad.responsive_search_ad.descriptions, metrics.impressions, metrics.clicks, metrics.conversions FROM ad_group_ad WHERE segments.date DURING LAST_30_DAYS AND ad_group_ad.status != 'REMOVED' ORDER BY metrics.impressions DESC LIMIT 500`, "Anzeigen"),
    query(`SELECT conversion_action.id, conversion_action.name, conversion_action.status, conversion_action.type, conversion_action.category, conversion_action.primary_for_goal, conversion_action.include_in_conversions_metric FROM conversion_action WHERE conversion_action.status != 'REMOVED'`, "Conversion-Aktionen"),
    query(`SELECT segments.device, metrics.cost_micros, metrics.conversions FROM campaign WHERE segments.date DURING LAST_30_DAYS AND campaign.status != 'REMOVED'`, "Geräte"),
    query(`SELECT campaign.name, campaign_criterion.location.geo_target_constant, campaign_criterion.negative FROM campaign_criterion WHERE campaign_criterion.type = 'LOCATION' AND campaign_criterion.status != 'REMOVED'`, "Standorte"),
    query(`SELECT campaign.name, campaign_criterion.ad_schedule.day_of_week, campaign_criterion.ad_schedule.start_hour, campaign_criterion.ad_schedule.start_minute, campaign_criterion.ad_schedule.end_hour, campaign_criterion.ad_schedule.end_minute FROM campaign_criterion WHERE campaign_criterion.type = 'AD_SCHEDULE' AND campaign_criterion.status != 'REMOVED'`, "Anzeigenzeitpläne"),
    query(`SELECT campaign.name, landing_page_view.unexpanded_final_url, metrics.clicks, metrics.cost_micros, metrics.conversions FROM landing_page_view WHERE segments.date DURING LAST_30_DAYS ORDER BY metrics.clicks DESC LIMIT 200`, "Zielseiten"),
    query(`SELECT segments.date, campaign.id, campaign.name, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.conversions_value FROM campaign WHERE segments.date BETWEEN '${trendRange.start}' AND '${trendRange.end}' AND campaign.status != 'REMOVED' ORDER BY segments.date`, "90-Tage-Trend"),
  ]);

  const customer = customerRows[0]?.customer || {};
  const rows = campaignRows.map(mapCampaignRow);
  const searchTerms = searchTermRows.map(mapSearchTermRow);
  const ads = adRows.map(mapAdRow);
  const conversionActions = conversionRows.map(mapConversionRow);
  const devices = aggregateMetricRows(deviceRows, (row) => row.segments?.device || "Unbekannt", "device");
  const locations = locationRows.map(mapLocationRow);
  const schedule = scheduleRows.map(mapScheduleRow);
  const landingPages = landingPageRows.map(mapLandingPageRow);
  const trendData = buildTrendData(dailyTrendRows, trendRange);
  const keywordSeeds = buildKeywordSeeds(searchTerms, rows);
  const marketTrendData = await safeHistoricalKeywordMetrics({
    accessToken,
    config,
    customerId,
    loginCustomerId,
    keywords: keywordSeeds,
    warnings,
  });

  return {
    status: "live",
    source: `Google Ads API ${config.apiVersion}`,
    accountName: customer.descriptiveName || `Google Ads Konto ${formatCustomerId(customerId)}`,
    customerId: formatCustomerId(customerId),
    loginCustomerId: loginCustomerId ? formatCustomerId(loginCustomerId) : "",
    currencyCode: customer.currencyCode || "",
    timeZone: customer.timeZone || "",
    manager: Boolean(customer.manager),
    accessMode: "read_only",
    period: "LAST_30_DAYS",
    coverage: ["campaign", "metrics", "bidding", "conversion_value", "campaign_type", "search_terms", "ads", "conversions", "devices", "locations", "schedule", "landing_pages", ...(trendData.campaignDaily.length ? ["trend_history"] : []), ...(marketTrendData.results.length ? ["market_demand"] : [])],
    warnings,
    rows,
    searchTerms,
    ads,
    conversionActions,
    devices,
    locations,
    schedule,
    landingPages,
    trendData,
    marketTrendData,
  };
}

async function safeHistoricalKeywordMetrics({ accessToken, config, customerId, loginCustomerId, keywords, warnings }) {
  if (!keywords.length) return { results: [], source: "KeywordPlanIdeaService", keywords: [] };
  try {
    const headers = {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json",
      "developer-token": config.developerToken,
    };
    if (loginCustomerId) headers["login-customer-id"] = loginCustomerId;
    const response = await fetch(`https://googleads.googleapis.com/${config.apiVersion}/customers/${customerId}:generateKeywordHistoricalMetrics`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        keywords,
        keywordPlanNetwork: "GOOGLE_SEARCH",
        language: "languageConstants/1001",
      }),
    });
    const payload = await parseResponseJson(response);
    if (!response.ok) throw googleAdsError(payload, response.status);
    return {
      source: "KeywordPlanIdeaService.GenerateKeywordHistoricalMetrics",
      keywords,
      results: (payload.results || []).map(mapHistoricalKeywordResult),
    };
  } catch (error) {
    warnings.push(`Marktnachfrage: ${publicError(error)}`);
    return { results: [], source: "KeywordPlanIdeaService", keywords };
  }
}

function buildKeywordSeeds(searchTerms, campaigns) {
  const convertingTerms = searchTerms.filter((item) => item.conversions > 0 || item.intent === "hoch").map((item) => item.term);
  const campaignNames = campaigns.map((item) => item.name.replace(/\b(suche|search|pmax|performance max|kampagne|anfrage)\b/gi, " ").replace(/\s+/g, " ").trim());
  return [...new Set([...convertingTerms, ...campaignNames].map((item) => String(item || "").trim()).filter((item) => item.length >= 3))].slice(0, 20);
}

function mapHistoricalKeywordResult(result) {
  const metrics = result.keywordMetrics || {};
  return {
    text: result.text || "",
    closeVariants: result.closeVariants || [],
    averageMonthlySearches: number(metrics.avgMonthlySearches),
    competition: labelEnum(metrics.competition),
    competitionIndex: number(metrics.competitionIndex),
    lowTopOfPageBid: micros(metrics.lowTopOfPageBidMicros),
    highTopOfPageBid: micros(metrics.highTopOfPageBidMicros),
    monthlySearchVolumes: (metrics.monthlySearchVolumes || []).map((item) => ({
      year: number(item.year),
      month: labelEnum(item.month),
      searches: number(item.monthlySearches),
    })),
  };
}

async function safeQuery({ accessToken, config, customerId, loginCustomerId, gaql, label, warnings }) {
  try {
    return await searchStream({ accessToken, config, customerId, loginCustomerId, gaql });
  } catch (error) {
    warnings.push(`${label}: ${publicError(error)}`);
    return [];
  }
}

async function searchStream({ accessToken, config, customerId, loginCustomerId, gaql }) {
  const headers = {
    authorization: `Bearer ${accessToken}`,
    "content-type": "application/json",
    "developer-token": config.developerToken,
  };
  if (loginCustomerId) headers["login-customer-id"] = loginCustomerId;

  const response = await fetch(`https://googleads.googleapis.com/${config.apiVersion}/customers/${customerId}/googleAds:searchStream`, {
    method: "POST",
    headers,
    body: JSON.stringify({ query: gaql }),
  });
  const payload = await parseResponseJson(response);
  if (!response.ok) throw googleAdsError(payload, response.status);
  return (Array.isArray(payload) ? payload : [payload]).flatMap((batch) => batch.results || []);
}

async function listAccessibleCustomers(accessToken, config) {
  const response = await fetch(`https://googleads.googleapis.com/${config.apiVersion}/customers:listAccessibleCustomers`, {
    headers: {
      authorization: `Bearer ${accessToken}`,
      "developer-token": config.developerToken,
    },
  });
  const payload = await parseResponseJson(response);
  if (!response.ok) throw googleAdsError(payload, response.status);
  return (payload.resourceNames || []).map((name) => formatCustomerId(name.split("/").pop())).filter(Boolean);
}

async function exchangeAuthorizationCode({ code, codeVerifier, redirectUri, clientId, clientSecret }) {
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
    code_verifier: codeVerifier,
  });
  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  const payload = await parseResponseJson(response);
  if (!response.ok) throw new Error(payload.error_description || payload.error || "OAuth-Code konnte nicht eingelöst werden.");
  return payload;
}

async function ensureAccessToken(session, config) {
  if (session.expiresAt > Date.now() + 60_000) return session.accessToken;
  if (!session.refreshToken) throw new Error("OAuth-Sitzung ist abgelaufen. Bitte Google Ads erneut verbinden.");

  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    refresh_token: session.refreshToken,
    grant_type: "refresh_token",
  });
  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  const payload = await parseResponseJson(response);
  if (!response.ok) throw new Error(payload.error_description || payload.error || "OAuth-Token konnte nicht erneuert werden.");
  session.accessToken = payload.access_token;
  session.expiresAt = Date.now() + Number(payload.expires_in || 3600) * 1000;
  return session.accessToken;
}

function mapCampaignRow(row) {
  const campaign = row.campaign || {};
  const metrics = row.metrics || {};
  const clicks = number(metrics.clicks);
  const impressions = number(metrics.impressions);
  const conversions = number(metrics.conversions);
  return {
    name: campaign.name || `Kampagne ${campaign.id || ""}`.trim(),
    campaignType: labelEnum(campaign.advertisingChannelType),
    bidStrategy: labelEnum(campaign.biddingStrategyType),
    status: labelEnum(campaign.status),
    budget: micros(row.campaignBudget?.amountMicros),
    clicks,
    impressions,
    cost: micros(metrics.costMicros),
    conversions,
    conversionValue: number(metrics.conversionsValue),
    ctr: impressions ? (clicks / impressions) * 100 : 0,
    conversionRate: clicks ? (conversions / clicks) * 100 : 0,
  };
}

function mapSearchTermRow(row) {
  const term = row.searchTermView?.searchTerm || "Unbekannter Suchbegriff";
  const metrics = row.metrics || {};
  const conversions = number(metrics.conversions);
  return {
    term,
    campaign: row.campaign?.name || "",
    clicks: number(metrics.clicks),
    cost: micros(metrics.costMicros),
    conversions,
    intent: inferIntent(term, conversions),
  };
}

function mapAdRow(row) {
  const ad = row.adGroupAd?.ad || {};
  const headlines = (ad.responsiveSearchAd?.headlines || []).map((item) => item.text).filter(Boolean);
  const descriptions = (ad.responsiveSearchAd?.descriptions || []).map((item) => item.text).filter(Boolean);
  return {
    campaign: row.campaign?.name || "",
    adGroup: row.adGroup?.name || "",
    id: String(ad.id || ""),
    type: labelEnum(ad.type),
    status: labelEnum(row.adGroupAd?.status),
    headline: headlines.join(" | ") || labelEnum(ad.type),
    description: descriptions.join(" | "),
    impressions: number(row.metrics?.impressions),
    clicks: number(row.metrics?.clicks),
    conversions: number(row.metrics?.conversions),
    weakness: deriveAdWeakness(headlines, descriptions),
  };
}

function mapConversionRow(row) {
  const conversion = row.conversionAction || {};
  return {
    id: String(conversion.id || ""),
    name: conversion.name || "Unbenannte Conversion",
    status: labelEnum(conversion.status),
    type: labelEnum(conversion.type),
    category: labelEnum(conversion.category),
    primary: Boolean(conversion.primaryForGoal || conversion.includeInConversionsMetric),
  };
}

function mapLocationRow(row) {
  const criterion = row.campaignCriterion || {};
  const resource = criterion.location?.geoTargetConstant || "";
  return {
    location: resource.split("/").pop() ? `Geo-Ziel ${resource.split("/").pop()}` : "Standortausrichtung",
    campaign: row.campaign?.name || "",
    negative: Boolean(criterion.negative),
    cost: 0,
    conversions: 0,
  };
}

function mapScheduleRow(row) {
  const schedule = row.campaignCriterion?.adSchedule || {};
  const start = `${padHour(schedule.startHour)}:${minuteLabel(schedule.startMinute)}`;
  const end = `${padHour(schedule.endHour)}:${minuteLabel(schedule.endMinute)}`;
  return {
    campaign: row.campaign?.name || "",
    daypart: `${labelEnum(schedule.dayOfWeek)} ${start}-${end}`,
    cost: 0,
    conversions: 0,
  };
}

function mapLandingPageRow(row) {
  const metrics = row.metrics || {};
  return {
    campaign: row.campaign?.name || "",
    url: row.landingPageView?.unexpandedFinalUrl || "",
    clicks: number(metrics.clicks),
    cost: micros(metrics.costMicros),
    conversions: number(metrics.conversions),
    issue: "",
  };
}

function buildTrendData(rows, range) {
  const campaignDaily = rows.map((row) => ({
    date: row.segments?.date || "",
    campaignId: String(row.campaign?.id || ""),
    campaign: row.campaign?.name || "Unbenannte Kampagne",
    impressions: number(row.metrics?.impressions),
    clicks: number(row.metrics?.clicks),
    cost: micros(row.metrics?.costMicros),
    conversions: number(row.metrics?.conversions),
    conversionValue: number(row.metrics?.conversionsValue),
  })).filter((row) => row.date);

  const aggregated = new Map();
  campaignDaily.forEach((row) => {
    const current = aggregated.get(row.date) || emptyTrendDay(row.date);
    current.impressions += row.impressions;
    current.clicks += row.clicks;
    current.cost += row.cost;
    current.conversions += row.conversions;
    current.conversionValue += row.conversionValue;
    aggregated.set(row.date, current);
  });

  const daily = enumerateDates(range.start, range.end).map((date) => aggregated.get(date) || emptyTrendDay(date));
  return {
    startDate: range.start,
    endDate: range.end,
    daily,
    campaignDaily,
    source: "segments.date",
  };
}

function emptyTrendDay(date) {
  return { date, impressions: 0, clicks: 0, cost: 0, conversions: 0, conversionValue: 0 };
}

function buildTrailingDateRange(days) {
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 1);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return { start: isoDate(start), end: isoDate(end) };
}

function enumerateDates(start, end) {
  const dates = [];
  const current = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (current <= last) {
    dates.push(isoDate(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function aggregateMetricRows(rows, keyFn, outputKey) {
  const grouped = new Map();
  rows.forEach((row) => {
    const key = keyFn(row);
    const current = grouped.get(key) || { [outputKey]: labelEnum(key), cost: 0, conversions: 0 };
    current.cost += micros(row.metrics?.costMicros);
    current.conversions += number(row.metrics?.conversions);
    grouped.set(key, current);
  });
  return [...grouped.values()].sort((a, b) => b.cost - a.cost);
}

function deriveAdWeakness(headlines, descriptions) {
  if (!headlines.length && !descriptions.length) return "Keine auslesbaren Text-Assets";
  if (headlines.length < 5) return "Wenige Überschriften für einen belastbaren Responsive-Search-Ad-Test";
  if (descriptions.length < 2) return "Zu wenige Beschreibungen";
  return "";
}

function inferIntent(term, conversions) {
  const text = String(term).toLowerCase();
  if (/job|jobs|karriere|ausbildung|gehalt|praktikum/.test(text)) return "falsch";
  if (/kostenlos|gratis|selber|diy|ideen|vorlage/.test(text) && conversions === 0) return "niedrig";
  return conversions > 0 ? "hoch" : "unbekannt";
}

function getConfig(url, port) {
  const redirectUri = process.env.GOOGLE_ADS_REDIRECT_URI || `${url.protocol}//${url.hostname}:${url.port || port}/api/google-ads/oauth/callback`;
  const config = {
    clientId: process.env.GOOGLE_ADS_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_ADS_CLIENT_SECRET || "",
    developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN || "",
    apiVersion: process.env.GOOGLE_ADS_API_VERSION || "v24",
    redirectUri,
  };
  const missing = [
    ["GOOGLE_ADS_CLIENT_ID", config.clientId],
    ["GOOGLE_ADS_CLIENT_SECRET", config.clientSecret],
    ["GOOGLE_ADS_DEVELOPER_TOKEN", config.developerToken],
  ].filter(([, value]) => !value).map(([name]) => name);
  return { ...config, configured: missing.length === 0, missing };
}

function getSession(request, sessions) {
  const sessionId = parseCookies(request.headers.cookie)[SESSION_COOKIE];
  if (!sessionId) return null;
  const session = sessions.get(sessionId);
  if (!session || Date.now() - session.lastUsedAt > SESSION_TTL_MS) {
    sessions.delete(sessionId);
    return null;
  }
  return session;
}

function configurationError(response, config) {
  writeJson(response, {
    error: "Google-Ads-API ist noch nicht konfiguriert.",
    missing: config.missing,
    redirectUri: config.redirectUri,
  }, 503);
}

function redirectToApp(response, query) {
  response.writeHead(302, { location: `/app.html?${query}`, "cache-control": "no-store" });
  response.end();
}

function serializeCookie(name, value, { maxAge, secure }) {
  return [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.max(0, maxAge)}`,
    secure ? "Secure" : "",
  ].filter(Boolean).join("; ");
}

function parseCookies(header = "") {
  return String(header || "").split(";").reduce((cookies, pair) => {
    const separator = pair.indexOf("=");
    if (separator < 0) return cookies;
    const key = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    if (key) cookies[key] = decodeURIComponent(value);
    return cookies;
  }, {});
}

function isSecureRequest(url) {
  return url.protocol === "https:" || process.env.NODE_ENV === "production";
}

function pruneExpiredEntries(oauthStates, sessions) {
  const now = Date.now();
  oauthStates.forEach((entry, key) => {
    if (now - entry.createdAt > OAUTH_STATE_TTL_MS) oauthStates.delete(key);
  });
  sessions.forEach((entry, key) => {
    if (now - entry.lastUsedAt > SESSION_TTL_MS) sessions.delete(key);
  });
}

function normalizeCustomerId(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return /^\d{10}$/.test(digits) ? digits : "";
}

function formatCustomerId(value) {
  const digits = normalizeCustomerId(value);
  return digits ? `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}` : "";
}

function randomToken(bytes) {
  return randomBytes(bytes).toString("base64url");
}

function micros(value) {
  return number(value) / 1_000_000;
}

function number(value) {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function labelEnum(value) {
  return String(value || "Unbekannt").replaceAll("_", " ").toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

function padHour(value) {
  return String(Number(value || 0)).padStart(2, "0");
}

function minuteLabel(value) {
  return { ZERO: "00", FIFTEEN: "15", THIRTY: "30", FORTY_FIVE: "45" }[value] || "00";
}

async function parseResponseJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: { message: text || response.statusText } };
  }
}

function googleAdsError(payload, statusCode) {
  const message = payload?.error?.message || payload?.error_description || `Google Ads API Fehler (${statusCode})`;
  const error = new Error(message);
  error.statusCode = statusCode === 401 || statusCode === 403 ? statusCode : 502;
  error.apiDetails = payload?.error?.details || undefined;
  return error;
}

function publicError(error) {
  return String(error?.message || "Unbekannter Google-Ads-API-Fehler").slice(0, 800);
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Ungültiger JSON-Request.");
  }
}

function writeJson(response, payload, status = 200) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(payload, null, 2));
}

function methodNotAllowed(response) {
  response.writeHead(405, { allow: "GET, POST" });
  response.end();
}

export const __test = {
  normalizeCustomerId,
  formatCustomerId,
  inferIntent,
  mapCampaignRow,
  buildTrendData,
  buildTrailingDateRange,
  buildKeywordSeeds,
  mapHistoricalKeywordResult,
  detectConfig: getConfig,
};
