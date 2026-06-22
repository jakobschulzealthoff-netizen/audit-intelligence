import { cp, mkdir, rm } from "node:fs/promises";

const files = [
  "index.html",
  "landing.css",
  "spine-theme.css",
  "spine-scene.js",
  "landing.js",
  "site.webmanifest",
  "robots.txt",
  "sitemap.xml",
  "app.html",
  "styles.css",
  "script.js",
  "demo-profile.js",
  "druck-report.html",
  "druck-report.css",
  "druck-report.js",
  "impressum.html",
  "datenschutz.html",
  "agb.html",
  "avv.html",
  "avv-vertrag.html",
  "tom.html",
  "loeschkonzept.html",
  "google-api-compliance.html",
  "subdienstleister.html",
  "rechtliches-setup.html",
];

const dirs = ["assets", "samples"];

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });

await Promise.all(files.map((file) => cp(file, `dist/${file}`)));
await Promise.all(dirs.map((dir) => cp(dir, `dist/${dir}`, { recursive: true })));
