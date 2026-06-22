export function buildDemoGoogleAdsProfile() {
  return {
    status: "demo",
    accountName: "Grünwerk Köln GmbH",
    customerId: "123-456-7890",
    loginCustomerId: "987-654-3210",
    accessMode: "read_only",
    source: "Statisches Demo-Profil",
    coverage: ["campaign", "metrics", "bidding", "conversion_value", "campaign_type", "search_terms", "ads", "conversions", "devices", "locations", "schedule", "landing_pages"],
    rows: [
      { name: "Gartenplanung Köln", campaignType: "Suche", bidStrategy: "Conversions maximieren", clicks: 145, impressions: 4200, cost: 522, conversions: 8, conversionValue: 7200, ctr: 3.5, conversionRate: 5.5 },
      { name: "Terrassenbau Anfrage", campaignType: "Suche", bidStrategy: "Conversions maximieren", clicks: 110, impressions: 3100, cost: 418, conversions: 6, conversionValue: 5400, ctr: 3.5, conversionRate: 5.5 },
      { name: "Gartenpflege Privatkunden", campaignType: "Suche", bidStrategy: "Klicks maximieren", clicks: 95, impressions: 3600, cost: 289, conversions: 4, conversionValue: 2400, ctr: 2.6, conversionRate: 4.2 },
      { name: "Poolbau Garten", campaignType: "Performance Max", bidStrategy: "Conversion-Wert maximieren", clicks: 130, impressions: 3900, cost: 610, conversions: 7, conversionValue: 8400, ctr: 3.3, conversionRate: 5.4 },
    ],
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
      { campaign: "Gartenplanung Köln", url: "https://gruenwerk-koeln.de/gartenplanung", issue: "CTA erst nach Scrollen sichtbar" },
      { campaign: "Poolbau Garten", url: "https://gruenwerk-koeln.de/aussenanlagen", issue: "zu allgemein für Poolbau" },
    ],
  };
}
