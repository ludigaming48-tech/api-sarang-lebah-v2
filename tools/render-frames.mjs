// Render frame pada waktu tertentu (gerbang gerak / pemeriksaan).
//   TIMES='[1.2,2.4]' OUT=out/gerbang node tools/render-frames.mjs
import fs from "node:fs"; import http from "node:http"; import path from "node:path";
import { fileURLToPath } from "node:url"; import puppeteer from "puppeteer";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const times = JSON.parse(process.env.TIMES || "[]");
const OUT = path.join(ROOT, process.env.OUT || "out/frames");
fs.mkdirSync(OUT, { recursive: true });
let main = fs.readFileSync(path.join(ROOT, "src/main.js"), "utf8");
for (const [a, b] of [["THREE.PCFSoftShadowMap", "THREE.PCFShadowMap"],
  ["t.anisotropy = 4", "t.anisotropy = 1"], ["antialias: true", "antialias: false"]]) {
  if (!main.includes(a)) throw new Error("tambalan tidak ketemu: " + a); main = main.replace(a, b);
}
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".mp3": "audio/mpeg", ".png": "image/png", ".jpg": "image/jpeg" };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (url === "/src/main.js") { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end(main); }
  const file = path.join(ROOT, url === "/" ? "index.html" : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("404"); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await puppeteer.launch({ headless: true, protocolTimeout: 600000,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars", "--force-color-profile=srgb",
    "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920 });
  page.on("pageerror", (e) => console.error("ERROR HALAMAN:", e.message));
  page.on("console", (m) => { if (m.type() === "error") console.error("KONSOL:", m.text()); });
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction("window.__ready === true", { timeout: 300000 });
  console.log("siap", ((Date.now() - t0) / 1000).toFixed(1), "s", JSON.stringify(await page.evaluate(() => window.meta())));
  for (const t of times) {
    const a = Date.now();
    const data = await page.evaluate((x) => window.renderAt(x, "image/jpeg", 0.92), t);
    const f = path.join(OUT, `f-${t.toFixed(2).replace(".", "_")}.jpg`);
    fs.writeFileSync(f, Buffer.from(data.split(",")[1], "base64"));
    console.log(t.toFixed(2), ((Date.now() - a) / 1000).toFixed(2), "s", f);
  }
} finally { await browser.close(); server.close(); }
