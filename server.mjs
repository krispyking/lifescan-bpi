// VERLIRA BPI — minimal zero-framework beta server.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyze, BPI_VERSION } from "./src/analyze.js";
import { parseReportPdf, parseReportText } from "./src/parse.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8792);
const MIME = { ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".json":"application/json", ".txt":"text/plain; charset=utf-8", ".pdf":"application/pdf", ".png":"image/png", ".svg":"image/svg+xml" };

function send(res, status, body, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
}

function readBody(req, limit = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on("data", c => { size += c.length; if (size > limit) { reject(new Error("Request too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname === "/api/health") {
      return send(res, 200, { ok: true, service: "lifescan-bpi", version: BPI_VERSION, reviewStatus: "DRAFT_RULE_SET_PENDING_CLINICAL_REVIEW" });
    }
    if (url.pathname === "/api/analyze" && req.method === "POST") {
      let body = {};
      try { body = JSON.parse((await readBody(req)).toString("utf8")); } catch { return send(res, 400, { error: "Invalid JSON" }); }
      try { return send(res, 200, analyze(body)); } catch (e) { return send(res, 400, { error: e.message }); }
    }
    if (url.pathname === "/api/parse-pdf" && req.method === "POST") {
      try {
        const bytes = await readBody(req, 15 * 1024 * 1024);
        const parsed = await parseReportPdf(bytes);
        return send(res, 200, parsed);
      } catch (e) { return send(res, 400, { error: "Could not read this PDF. It may be a scan or an encrypted file: " + e.message }); }
    }
    if (url.pathname === "/api/parse-text" && req.method === "POST") {
      const body = await readBody(req);
      return send(res, 200, parseReportText(body.toString("utf8")));
    }
    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, { error: "Method not allowed" });

    let rel = decodeURIComponent(url.pathname);
    if (rel === "/") rel = "/index.html";
    const file = path.resolve(ROOT, "." + rel);
    if (!file.startsWith(ROOT + path.sep)) return send(res, 403, { error: "Forbidden" });
    let stat;
    try { stat = fs.statSync(file); } catch { return send(res, 404, { error: "Not found" }); }
    if (stat.isDirectory()) return send(res, 404, { error: "Not found" });
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-cache" });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e); send(res, 500, { error: "Internal error" });
  }
});

server.listen(PORT, "127.0.0.1", () => console.log(`VERLIRA BPI beta on http://127.0.0.1:${PORT}`));
