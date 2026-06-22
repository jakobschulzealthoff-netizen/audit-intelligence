# Google Ads Audit Agent MVP

Ein erster Prototyp für einen KI-gestützten Google-Ads-Audit-Agenten.

## Ziel

Das MVP soll Unternehmen mit sehr niedriger Einstiegshürde einen ersten Audit liefern:

- Website-URL und Unternehmenskontext erfassen
- Website-Kontext lokal vorschlagen
- Google-Ads-Konto per OAuth ausschließlich lesend verbinden
- CSV-Export als Fallback lokal auswerten
- Audit-Score, Prioritäten, Sofortmaßnahmen und Optimierungsvorschläge generieren
- Daten-Vertrauensscore aus vorhandenen Spalten, Zeilenzahl, Conversion- und Wertdaten berechnen
- Maximalen Optimierungsplan mit Begründung, Beleg, Handlung und Wirkung ableiten
- Report kopieren oder per Browser-Druck als PDF sichern
- Lead-Capture für spätere PDF-/Sales-Flows vorbereiten

## Aktueller Stand

Diese Version bietet zusätzlich eine echte, ausschließlich lesende Google-Ads-Anbindung über OAuth 2.0 und die Google Ads API v24. Ohne konfigurierte Zugangsdaten bleibt der normale Verbindungsbutton deaktiviert; Beispieldaten werden nur im ausdrücklich gestarteten Demo-Modus geladen.

Der Website-Scan und LLM-Reportgenerator bleiben Backend-Stubs. Die Google-Ads-Anbindung ist dagegen als read-only Pilot implementiert. OAuth-Tokens werden nur im Arbeitsspeicher gehalten und nicht an eine KI-API gesendet.

## Rechtliche Leitplanken im MVP

Der Prototyp behandelt Uploads von Beginn an als sensible Daten:

- Pflicht-Checkbox für Berechtigung, Datenschutz und zweckgebundene Verarbeitung.
- Hinweis, dass Google-Ads-Daten personenbezogene Daten und Geschäftsgeheimnisse enthalten können.
- Keine Übertragung von OAuth-Tokens oder Google-Ads-Rohdaten an Consumer-Chats.
- Klarer Hinweis, dass das Tool nicht offiziell von Google autorisiert, gesponsert oder zertifiziert ist.
- Report enthält einen Datenschutz-Status, damit Consent und Redaction sichtbar bleiben.
- Platzhalter-Seiten für Datenschutz, AGB und AVV-Hinweise.

## Nutzung

Starte einen lokalen Server im Projektordner:

```bash
npm start
```

Öffne danach `http://127.0.0.1:8000/index.html` für die öffentliche Website.

Die Demo-Anwendung liegt unter `http://127.0.0.1:8000/app.html`.

Vor einer echten Kontoverbindung die Schritte in `GOOGLE_ADS_SETUP.md` ausführen und `.env.example` als lokale `.env` konfigurieren.

## Veröffentlichung

Die öffentliche Website besteht aus `index.html`, `landing.css` und `assets/audit-hero.png`.
Die Demo-Anwendung liegt separat in `app.html` und nutzt zusätzlich `styles.css`, `script.js`, `server.mjs`, die Beispiel-CSV-Dateien und die rechtlichen HTML-Seiten.

Für eine schnelle Veröffentlichung eignen sich:

- Netlify oder Vercel für die statische Website.
- Ein kleiner Node-Host, wenn die Demo-Routen aus `server.mjs` online verfügbar sein sollen.
- Ein eigener Domain-Name mit HTTPS, bevor echte Kundendaten verarbeitet werden.

Alternativ funktioniert weiterhin:

```bash
python3 -m http.server 8000
```

Eine Beispiel-CSV liegt unter `samples/google-ads-sample.csv`.

## Aktuelle Funktionen

- 90-Tage-Tageshistorie mit 30-gegen-30-Tage-Vergleich, Volumenprüfung, Anomalien und klarer Saisonalitätsgrenze.
- Qualitätsmodell für Leistungsdaten, Trend, Kontoabdeckung und Unternehmenskontext.
- Maßnahmenmodi „Jetzt umsetzen“, „Kontrolliert testen“ und „Nur beobachten“ mit Beleg und Sicherheitsregel.
- Einsparpotenzial als vorsichtige Bandbreite statt Scheingenauigkeit.
- CSV-Erkennung für Kampagnen-, Keyword- und Suchbegriffs-Exports mit deutschen und englischen Spaltennamen.
- Kennzahlen für Klicks, Impressionen, Kosten, Conversions, Conversion-Wert, CTR, Conversion-Rate, CPA, CPC und ROAS.
- Datenqualitätsprüfung mit fehlenden Kernspalten und Vertrauensscore.
- Erkennung von Kosten ohne Conversion und schwacher CTR.
- Audit-Score mit farblicher Einordnung.
- Vorsichtiges Einsparpotenzial als Bandbreite aus Kosten ohne Conversion.
- Prioritäten, Sofortmaßnahmen, nächste Prüfungen und maximaler Optimierungsplan.
- PDF über den Browser-Druckdialog.
- Report-Kopie in die Zwischenablage, sofern der Browser Zugriff erlaubt.
- Tagesdaten, Keyword-Marktnachfrage und Kontoportfolio getrennt bewerten.
- Backend-Stubs: `/api/website-scan` und `/api/audit-draft`.
- Google-OAuth mit PKCE, HttpOnly-Sitzungscookie und flüchtiger serverseitiger Tokenhaltung.
- Read-only Google-Ads-API-Abfragen für Kampagnen, Suchbegriffe, Anzeigen, Conversions, Geräte, Standorte, Zeitpläne und Zielseiten.
- Explizite Trennung zwischen Live-Verbindung und Demo-Profil.

## Qualitätsprinzip

Die App trennt bewusst zwischen:

- Datenanalyse: Was lässt sich aus den gelieferten Daten zuverlässig belegen?
- Diagnose: Welche Probleme sind wahrscheinlich, aber noch nicht sicher genug für eine Änderung?
- Optimierungsvorschlag: Welche konkrete Handlung folgt daraus, mit welcher Wirkung und welchem Risiko?

Der Report soll keine pauschalen Google-Ads-Tipps ausgeben, sondern jeden Vorschlag an Datenbelege, Zielsetzung und Datenqualität koppeln.

## Empfohlene MVP-Roadmap

1. End-to-End-Pilot gegen mehrere autorisierte echte Konten und unterschiedliche Branchen durchführen.
2. Produktive Token-Speicherung, Mandantentrennung, Rollenmodell und Löschjobs implementieren.
3. Backend-Website-Scan produktiv machen, inklusive Timeout, robots.txt-Prüfung und strukturierter Claim-Extraktion.
4. LLM-Reportgenerator über eine kommerzielle API nur mit strukturiertem Schema, Quellenpflicht und Evaluation-Suite anschließen.
5. Mindestens zwölf Monate Kontohistorie für belastbare Vorjahres- und Saisonalitätsvergleiche einlesen.
6. Server-seitigen PDF-Export, revisionsfähige Audit-Versionen und optional E-Mail-Zustellung ergänzen.

## Rechtliche Aufgaben vor Launch

Vor produktiver Verarbeitung echter Kundendaten sollten mindestens diese Punkte fachlich geprüft und umgesetzt werden:

- AVV/DPA mit Kunden nach Art. 28 DSGVO.
- Kommerzielle KI-API statt Consumer-Chat-Oberfläche.
- Vertragliche Zusicherung, dass Kundendaten nicht für KI-Training verwendet werden.
- Datenschutzerklärung mit Rechtsgrundlage, Zweck, Speicherdauer und Betroffenenrechten.
- AGB mit Vertraulichkeit, Geschäftsgeheimnissen, Löschfrist und Haftungsgrenzen.
- Automatische Löschung von Uploads, z. B. nach 24 Stunden.
- Logging- und Zugriffskonzept für Mitarbeiter und Subdienstleister.
- Keine Aussage, dass das Tool Google-offiziell ist oder bestimmte Anzeigenplätze garantiert.

Diese README ersetzt keine Rechtsberatung.
