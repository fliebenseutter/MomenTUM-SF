// Minimal static server for the clip player: serves pitch/ and opens /player/.
// Usage: npm run player  ->  http://localhost:4173/player/
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".mp4": "video/mp4", ".png": "image/png", ".webm": "video/webm" };

createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
  if (url === "/") return res.writeHead(302, { Location: "/player/" }).end();
  let file = path.join(root, url.endsWith("/") ? `${url}index.html` : url);
  if (!file.startsWith(root)) return res.writeHead(403).end();
  let stat;
  try {
    stat = statSync(file);
  } catch {
    // Remotion's staticFile("team/x.jpg") resolves to /team/x.jpg in the deck: serve it from public/, as Studio does
    try {
      file = path.join(root, "public", url);
      if (!file.startsWith(path.join(root, "public"))) return res.writeHead(403).end();
      stat = statSync(file);
    } catch {
      return res.writeHead(404).end("not found");
    }
  }
  // a folder without its trailing slash (e.g. /player): redirect instead of crashing on a directory read
  if (stat.isDirectory()) return res.writeHead(302, { Location: `${url}/` }).end();
  const type = TYPES[path.extname(file)] ?? "application/octet-stream";
  // Range requests let the browser seek and loop video without re-downloading.
  const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  if (range && stat.size) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Number(range[2]) : stat.size - 1;
    res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${stat.size}`, "Accept-Ranges": "bytes", "Content-Length": end - start + 1 });
    return createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { "Content-Type": type, "Content-Length": stat.size, "Accept-Ranges": "bytes", "Cache-Control": "no-cache" });
  if (req.method === "HEAD") return res.end();
  createReadStream(file).pipe(res);
}).listen(PORT, "127.0.0.1", () => console.log(`dromos player: http://localhost:${PORT}/player/`));
