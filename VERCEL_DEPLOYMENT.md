# Vercel Deployment

Dieses Projekt ist für Vercel als statische Website vorbereitet.

## Empfohlene Upload-Dateien

Deploye den Projektordner selbst, nicht `rub-upload/`.

Vercel führt `npm run build` aus und veröffentlicht den Ordner `dist/`. Darin liegen:

- `index.html` als Startseite
- `landing.css`
- `app.html`
- `styles.css`
- `script.js`
- `demo-profile.js`
- `assets/`
- `samples/`
- die rechtlichen HTML-Seiten
- die Druckreport-Dateien

`rub-upload/`, `screenshots/` und das lokale `dist/` werden durch `.vercelignore` ausgeschlossen. Vercel erzeugt `dist/` beim Build frisch.

## Wichtig

Die Demo funktioniert auf Vercel statisch über `app.html?demo=sample`.
Sie lädt das fiktive Beispielprofil aus `demo-profile.js` und benötigt keinen laufenden Node-Server.

## Vor Veröffentlichung ändern

In `index.html` steht aktuell:

```html
mailto:hallo@audit-intelligence.de
```

Ersetze diese Adresse durch deine echte Kontaktadresse.

## Deployment über Vercel-Weboberfläche

1. Projekt in ein GitHub-Repository pushen.
2. In Vercel `Add New Project` wählen.
3. Das Repository importieren.
4. Framework Preset: `Other`.
5. Build Command: `npm run build`.
6. Output Directory: `dist`.
7. Deploy starten.

## Deployment über CLI

```bash
npx vercel
npx vercel --prod
```

Beim ersten Lauf fragt Vercel nach Login, Projektname und Team.
