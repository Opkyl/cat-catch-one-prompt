// main.ts — Cat Catch: a tiny browser game built from one prompt.
// Node 22, standard library only, no network. Serves the game on localhost.
// Usage: node main.ts [--port 8080]
// Then open http://localhost:8080/ and play.
// Add ?auto=1 to the URL for an autopilot that plays by itself (used for the
// demo video). Add ?shot=start|play|end for deterministic staged states.
import * as http from "node:http";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.join(here, "game");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".json": "application/json; charset=utf-8",
};

function portFromArgs(): number {
  const i = process.argv.indexOf("--port");
  if (i >= 0 && process.argv[i + 1]) {
    const p = Number(process.argv[i + 1]);
    if (Number.isInteger(p) && p > 0 && p < 65536) return p;
  }
  const env = Number(process.env.PORT);
  if (Number.isInteger(env) && env > 0 && env < 65536) return env;
  return 8080;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/") rel = "/index.html";
  const safe = path.normalize(rel).replace(/^(\.\.[/\\])+/, "");
  const file = path.join(gameDir, safe);
  if (!file.startsWith(gameDir)) {
    res.writeHead(403, { "content-type": "text/plain" });
    res.end("forbidden");
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found");
      return;
    }
    res.writeHead(200, {
      "content-type": MIME[path.extname(file)] ?? "application/octet-stream",
      "cache-control": "no-cache",
    });
    res.end(data);
  });
});

const port = portFromArgs();
server.listen(port, () => {
  console.log(`Cat Catch is running at http://localhost:${port}/`);
  console.log(`Tip: add ?auto=1 to watch the autopilot play.`);
});
