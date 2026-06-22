# Google Ads API einrichten

Die Anwendung unterstützt einen echten, ausschließlich lesenden Google-Ads-Zugriff über OAuth 2.0 und die Google Ads API v24.

## Voraussetzungen

1. Ein Google-Cloud-Projekt mit aktivierter Google Ads API.
2. Ein OAuth-Client vom Typ **Webanwendung**.
3. Ein Google-Ads-Verwaltungskonto mit Developer-Token.
4. Zugriff des angemeldeten Google-Nutzers auf das auszulesende Ads-Konto.

Offizielle Dokumentation:

- OAuth: https://developers.google.com/google-ads/api/docs/oauth/overview
- Developer-Token: https://developers.google.com/google-ads/api/docs/get-started/dev-token
- Zugriffslevel: https://developers.google.com/google-ads/api/docs/api-policy/access-levels

## Lokale Konfiguration

1. `.env.example` als `.env` anlegen.
2. Die drei geheimen Werte ausschließlich lokal eintragen:

```dotenv
GOOGLE_ADS_CLIENT_ID=...
GOOGLE_ADS_CLIENT_SECRET=...
GOOGLE_ADS_DEVELOPER_TOKEN=...
GOOGLE_ADS_REDIRECT_URI=http://127.0.0.1:8000/api/google-ads/oauth/callback
GOOGLE_ADS_API_VERSION=v24
```

3. Im Google-Cloud-OAuth-Client exakt dieselbe Redirect-URI als autorisierte Weiterleitungs-URI hinterlegen.
4. Server neu starten:

```bash
npm start
```

5. `http://127.0.0.1:8000/app.html` öffnen und **Mit Google verbinden** wählen.

## Manager-Konten

Bei einem MCC wird das Zielkonto als Google-Ads-Kundennummer eingetragen. Falls das Zielkonto über ein Manager-Konto angesprochen wird, zusätzlich die MCC-Login-Kundennummer eintragen. Beide IDs dürfen mit oder ohne Bindestriche eingegeben werden.

## Sicherheitsgrenzen des Piloten

- Das Backend implementiert ausschließlich lesende SearchStream-Abfragen; keine Mutate-Endpunkte.
- OAuth-Tokens werden nur im Arbeitsspeicher gehalten und gehen beim Serverneustart verloren.
- Im Browser liegt nur ein zufälliges HttpOnly-Sitzungscookie, kein Google-Token.
- `.env` ist von Git ausgeschlossen.
- Für Mehrbenutzer-Produktivbetrieb müssen Refresh-Tokens verschlüsselt in einem europäischen Datenspeicher abgelegt und automatisch gelöscht werden.
- Der Developer-Token benötigt einen geeigneten Zugriffslevel. Reiner Testzugriff funktioniert nur mit Google-Ads-Testkonten; Produktionskonten benötigen den von Google erlaubten Produktionszugriff.

Geheime Werte niemals in Support-Chats, Screenshots, Git-Commits oder Client-JavaScript kopieren.
