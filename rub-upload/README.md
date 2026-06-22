# Google Ads Audit Agent MVP

Ein erster Prototyp für einen KI-gestützten Google-Ads-Audit-Agenten.

## Ziel

Das MVP soll Unternehmen mit sehr niedriger Einstiegshürde einen ersten Audit liefern:

- Website-URL und Unternehmenskontext erfassen
- Website-Kontext lokal vorschlagen
- Screenshot des Google-Ads-Kontos hochladen und für den späteren Vision-Agent vorbereiten
- optional CSV-Export aus Google Ads lokal auswerten
- Audit-Score, Prioritäten, Sofortmaßnahmen und Optimierungsvorschläge generieren
- Daten-Vertrauensscore aus vorhandenen Spalten, Zeilenzahl, Conversion- und Wertdaten berechnen
- Maximalen Optimierungsplan mit Begründung, Beleg, Handlung und Wirkung ableiten
- Report kopieren oder per Browser-Druck als PDF sichern
- Lead-Capture für spätere PDF-/Sales-Flows vorbereiten

## Aktueller Stand

Diese Version läuft komplett lokal im Browser und nutzt noch keine externe KI-API. Die CSV-Auswertung ist regelbasiert, damit das Produktgefühl, der Datenfluss und die Report-Struktur sofort testbar sind.

Zusätzlich gibt es ein kleines Node-Backend-Skelett mit vorbereiteten Routen für späteren Website-Scan und LLM-Reportgenerator. Die Routen sind bewusst als Stubs umgesetzt, damit keine echten Kundendaten an KI-Dienste gesendet werden.

## Rechtliche Leitplanken im MVP

Der Prototyp behandelt Uploads von Beginn an als sensible Daten:

- Pflicht-Checkbox für Berechtigung, Datenschutz und zweckgebundene Verarbeitung.
- Hinweis, dass Google-Ads-Daten personenbezogene Daten und Geschäftsgeheimnisse enthalten können.
- Lokale Standard-Anonymisierung für typische Screenshot-Bereiche wie obere Account- und Navigationsbereiche.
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

- CSV-Erkennung für Kampagnen-, Keyword- und Suchbegriffs-Exports mit deutschen und englischen Spaltennamen.
- Kennzahlen für Klicks, Impressionen, Kosten, Conversions, Conversion-Wert, CTR, Conversion-Rate, CPA, CPC und ROAS.
- Datenqualitätsprüfung mit fehlenden Kernspalten und Vertrauensscore.
- Erkennung von Kosten ohne Conversion und schwacher CTR.
- Audit-Score mit farblicher Einordnung.
- Geschätztes Einsparpotenzial aus Kosten ohne Conversion.
- Prioritäten, Sofortmaßnahmen, nächste Prüfungen und maximaler Optimierungsplan.
- PDF über den Browser-Druckdialog.
- Report-Kopie in die Zwischenablage, sofern der Browser Zugriff erlaubt.
- Lokale Screenshot-Redaction für typische Google-Ads-Kopfbereiche.
- Backend-Stubs: `/api/website-scan` und `/api/audit-draft`.

## Qualitätsprinzip

Die App trennt bewusst zwischen:

- Datenanalyse: Was lässt sich aus den gelieferten Daten zuverlässig belegen?
- Diagnose: Welche Probleme sind wahrscheinlich, aber noch zu prüfen?
- Optimierungsvorschlag: Welche konkrete Handlung folgt daraus, mit welcher Wirkung und welchem Risiko?

Der Report soll keine pauschalen Google-Ads-Tipps ausgeben, sondern jeden Vorschlag an Datenbelege, Zielsetzung und Datenqualität koppeln.

## Empfohlene MVP-Roadmap

1. CSV-Parser gegen echte Exporte aus mehreren Google-Ads-Ansichten testen.
2. Backend-Website-Scan produktiv machen, inklusive Timeout, robots.txt-Prüfung und Text-Extraktion.
3. Vision-Modell für Screenshot-Auslesung integrieren.
4. LLM-Reportgenerator über kommerzielle API anschließen.
5. Server-seitigen PDF-Export und E-Mail-Zustellung ergänzen.
6. Später Google-Ads-API-Zugriff über OAuth ergänzen.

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
