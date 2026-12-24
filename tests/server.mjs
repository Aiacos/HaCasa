// Test server: the repository as static files (so dev/index.html and dev/build/ load as in development), plus
// /mjpeg, a multipart MJPEG stream like Home Assistant's camera_proxy_stream.
//   /mjpeg?mode=end&frames=10   sends `frames` frames, 5 per second, then ends the response cleanly (what HA does after 5 minutes)
//   /mjpeg?mode=stall&frames=10 sends `frames` frames, then keeps the connection open without sending anything
//   /mjpeg/<mode>/<frames>/<tag> the same, for a page that drops the query (camStream keeps only the path)
//   /streams?tag=x               streams open now (with that tag); /streams/opened?tag=x: ever opened with that tag
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const FRAME = await readFile(join(ROOT, "dev/photos/lake.jpg"));

/** open MJPEG responses, so a test can see how many connections the page holds */
export const streams = new Set();
const opened = new Map();   // streams ever opened, per ?tag= (a test that must open none uses its own tag)
const openNow = new Map();  // streams open now, per tag: tests run in parallel against one server

function mjpeg(req, res, q) {
  const frames = Number(q.get("frames") || 10), mode = q.get("mode") || "end";
  res.writeHead(200, { "Content-Type": "multipart/x-mixed-replace;boundary=frame", "Cache-Control": "no-store" });
  const tag = q.get("tag") || ""; opened.set(tag, (opened.get(tag) || 0) + 1); openNow.set(tag, (openNow.get(tag) || 0) + 1);
  streams.add(res); res.on("close", () => { streams.delete(res); openNow.set(tag, openNow.get(tag) - 1); });
  let n = 0;
  const t = setInterval(() => {
    if (res.destroyed) return clearInterval(t);
    if (n++ >= frames) { clearInterval(t); if (mode === "end") res.end(); return; }
    res.write(`--frame\r\nContent-Type: image/jpeg\r\nContent-Length: ${FRAME.length}\r\n\r\n`); res.write(FRAME); res.write("\r\n");
  }, 200);
}

export function start(port = 0) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/mjpeg") return mjpeg(req, res, url.searchParams);
    if (url.pathname.startsWith("/mjpeg/")) { const [mode, frames, tag] = url.pathname.split("/").slice(2); return mjpeg(req, res, new URLSearchParams({ mode, frames, tag })); }
    if (url.pathname === "/streams/opened") { res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ opened: opened.get(url.searchParams.get("tag") || "") || 0 })); }
    if (url.pathname === "/streams") { res.writeHead(200, { "Content-Type": "application/json" }); const tag = url.searchParams.get("tag"); return res.end(JSON.stringify({ open: tag === null ? streams.size : openNow.get(tag) || 0 })); }
    const path = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!path.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    try { const body = await readFile(path); res.writeHead(200, { "Content-Type": TYPES[extname(path)] || "application/octet-stream", "Cache-Control": "no-store" }); res.end(body); }
    catch { res.writeHead(404); res.end(); }
  });
  return new Promise(ok => server.listen(port, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(c => { for (const s of streams) s.destroy(); server.close(c); }) })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) start(Number(process.env.PORT || 8199)).then(s => console.log(`test server on ${s.url}`));
