# RUB-Webspeicher Upload

Diese Website ist für statisches Hosting vorbereitet. Der RUB-Webspeicher muss dafür keinen Node-Server starten.

## Upload-Ordner

Lade den Inhalt des Ordners `rub-upload/` auf deinen RUB-Webspeicher hoch.

Wichtig: Nicht den Ordner selbst hochladen, sondern die Dateien und Unterordner darin:

- `index.html`
- `landing.css`
- `app.html`
- `styles.css`
- `script.js`
- `demo-profile.js`
- `druck-report.html`
- `druck-report.css`
- `druck-report.js`
- `datenschutz.html`
- `agb.html`
- `avv.html`
- `rechtliches-setup.html`
- `assets/`
- `samples/`

## Startseite

Die Datei `index.html` muss im Webverzeichnis liegen, damit die Website direkt über die RUB-Adresse öffnet.

## Demo

Alle Demo-Links öffnen `app.html?demo=sample`. Die Demo lädt ein fiktives Beispielunternehmen aus `demo-profile.js` und erzeugt den Beispiel-Audit direkt im Browser. Es wird kein echtes Google-Ads-Konto verbunden.

## Kontaktformular

Das Kontaktformular nutzt aktuell `mailto:hallo@audit-intelligence.de`. Vor Veröffentlichung solltest du diese Adresse in `index.html` durch deine echte Kontaktadresse ersetzen.

## Wichtiger Hinweis

Wenn dein RUB-Speicherplatz nur statische Dateien unterstützt, funktionieren serverseitige Routen wie `/api/...` nicht. Die Demo ist deshalb so gebaut, dass sie das Beispielprofil lokal aus `demo-profile.js` laden kann.
