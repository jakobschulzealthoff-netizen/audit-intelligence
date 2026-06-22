# Audit Intelligence veröffentlichen

## Schnellste Variante

Für eine erste öffentliche Website kannst du diese Dateien als statische Website hosten:

- `index.html`
- `landing.css`
- `assets/audit-hero.png`
- `datenschutz.html`
- `agb.html`
- `avv.html`
- `rechtliches-setup.html`

Das funktioniert gut mit Netlify, Vercel, GitHub Pages oder jedem klassischen Webspace.

## Mit Demo-Anwendung

Wenn die Demo unter `/app.html` online funktionieren soll, müssen zusätzlich diese Dateien mit veröffentlicht werden:

- `app.html`
- `styles.css`
- `script.js`
- `druck-report.html`
- `druck-report.css`
- `druck-report.js`
- `samples/`
- `server.mjs`
- `package.json`

Starte den Node-Server mit:

```bash
npm start
```

Die Website liegt dann unter `/index.html`, die Demo unter `/app.html`.

## Vor echtem Launch

Vor der Verarbeitung echter Google-Ads-Kundendaten solltest du HTTPS, AVV/DPA, Datenschutzerklärung, Löschfristen, Zugriffsschutz und kommerzielle KI-/API-Verträge ohne Training auf Kundendaten final prüfen lassen.
