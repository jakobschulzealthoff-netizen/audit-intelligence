import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { buildDemoGoogleAdsProfile } from "./demo-profile.js";
import { createGoogleAdsIntegration } from "./google-ads-api.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
try {
  loadEnvFile(join(root, ".env"));
} catch {
  // Produktionsumgebungen liefern Secrets üblicherweise direkt als Umgebungsvariablen.
}
const port = Number.parseInt(process.env.PORT ?? "8000", 10);
const printReports = new Map();
const googleAdsIntegration = createGoogleAdsIntegration({ port });

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", `http://${request.headers.host}`);

    if (await googleAdsIntegration.handle(request, response, url)) return;

    if (url.pathname === "/api/website-scan") {
      await handleWebsiteScan(request, response);
      return;
    }

    if (url.pathname === "/api/audit-draft") {
      await handleAuditDraft(request, response);
      return;
    }

    if (url.pathname === "/api/google-ads-demo-profile") {
      await handleGoogleAdsDemoProfile(request, response);
      return;
    }

    if (url.pathname === "/api/print-report") {
      await handlePrintReport(request, response, url);
      return;
    }

    await serveStatic(url.pathname, response);
  } catch (error) {
    if (response.headersSent) {
      response.end();
      return;
    }
    response.writeHead(500, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
    response.end(JSON.stringify({ error: String(error?.message || "Interner Serverfehler") }));
  }
});

server.listen(port, () => {
  console.log(`Audit Intelligence Website läuft unter http://127.0.0.1:${port}/index.html`);
  console.log(`Demo-App läuft unter http://127.0.0.1:${port}/app.html`);
});

async function serveStatic(pathname, response) {
  const safePath = normalize(pathname === "/" ? "/index.html" : pathname).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(root, safePath);

  try {
    const file = await readFile(filePath);
    response.writeHead(200, { "content-type": mimeTypes[extname(filePath)] ?? "application/octet-stream" });
    response.end(file);
  } catch {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Nicht gefunden");
  }
}

async function handleWebsiteScan(request, response) {
  if (request.method !== "POST") {
    response.writeHead(405);
    response.end();
    return;
  }

  const body = await readJson(request);
  const website = String(body.website ?? "");
  const host = website.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];

  writeJson(response, {
    status: "stub",
    message: "Backend-Schnittstelle vorbereitet. In der Produktversion würde hier serverseitig gescraped und zusammengefasst.",
    inferredProfile: {
      host,
      risk: "Website-Scan muss robots.txt, Datenschutz und Timeout-Grenzen beachten.",
    },
  });
}

async function handleAuditDraft(request, response) {
  if (request.method !== "POST") {
    response.writeHead(405);
    response.end();
    return;
  }

  const body = await readJson(request);
  writeJson(response, {
    status: "stub",
    message: "LLM-Reportgenerator vorbereitet. Hier sollten später ausschließlich kommerzielle APIs ohne Training auf Kundendaten angebunden werden.",
    receivedKeys: Object.keys(body),
  });
}

async function handlePrintReport(request, response, url) {
  if (request.method === "POST") {
    const body = await readJson(request);
    const id = slugify(String(body.company || body.profile?.leadCompany || body.profile?.website || "audit-report"));
    printReports.set(id, {
      ...body,
      id,
      storedAt: new Date().toISOString(),
    });
    writeJson(response, { status: "stored", id });
    return;
  }

  if (request.method === "GET") {
    const id = String(url.searchParams.get("id") || "");
    const report = printReports.get(id);
    if (!report) {
      response.writeHead(404, { "content-type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ status: "not_found", id }));
      return;
    }
    writeJson(response, report);
    return;
  }

  response.writeHead(405);
  response.end();
}

async function handleGoogleAdsDemoProfile(request, response) {
  if (request.method !== "GET") {
    response.writeHead(405);
    response.end();
    return;
  }

  writeJson(response, buildDemoGoogleAdsProfile());
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}

function writeJson(response, payload) {
  response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload, null, 2));
}

function slugify(value) {
  return String(value || "audit-report")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "audit-report";
}
