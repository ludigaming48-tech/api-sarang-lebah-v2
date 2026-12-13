// Render penuh RESUMABLE untuk mesin tanpa GPU (SwiftShader).
//   node tools/render-segmen.mjs            -> segmen 5 dtk di out/segmen/, yang sudah valid dilewati,
//                                              lalu concat + narasi ke out/api-di-depan-sarang-lebah-v2.mp4
//   node tools/render-segmen.mjs --gabung   -> hanya concat segmen yang sudah ada
//
// Kenapa ada: satu proses render panjang mati bila mesin restart. Segmen 5 dtk
// yang sudah valid dilewati, jadi render bisa dilanjutkan kapan pun.
// Tambalan kecepatan DI MEMORI untuk mesin tanpa GPU (env SOFTWARE=1):
// PCFSoft -> PCF, anisotropy 4 -> 1, antialias mati. Terukur shot 1:
// 5,03 -> 3,32 dtk/frame, PSNR still vs default 36,05 dB dan crop
// pembanding dilihat sendiri nyaris identik. BasicShadowMap DITOLAK
// (bayangan bergerigi, PSNR 32,24). Resolusi, fps, caption tidak berubah;
// tanpa SOFTWARE, kode di disk jalan kualitas penuh di mesin ber-GPU.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FPS = 30, SEG = 150; // 5 detik per segmen
const DIR = path.join(ROOT, "out", "segmen");
fs.mkdirSync(DIR, { recursive: true });
const stamp = () => new Date().toISOString();
const log = (...a) => console.log(stamp(), ...a);

function framesOf(file) {
  try {
    const out = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0",
      "-show_entries", "stream=nb_frames,width,height", "-of", "csv=p=0", file], { encoding: "utf8" });
    const [w, h, n] = out.trim().split(",").map(Number);
    return w === 1080 && h === 1920 ? n : 0;
  } catch { return 0; }
}

let main = fs.readFileSync(path.join(ROOT, "src/main.js"), "utf8");
if (process.env.SOFTWARE) for (const [a, b] of [
  ["THREE.PCFSoftShadowMap", "THREE.PCFShadowMap"],
  ["t.anisotropy = 4", "t.anisotropy = 1"],
  ["antialias: true", "antialias: false"],
]) { if (!main.includes(a)) throw new Error("tambalan tidak ketemu: " + a); main = main.replace(a, b); }

const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".mp3": "audio/mpeg", ".png": "image/png", ".jpg": "image/jpeg" };

async function renderSegments() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (url === "/src/main.js") { res.writeHead(200, { "Content-Type": "text/javascript" }); return res.end(main); }
    const file = path.join(ROOT, url === "/" ? "index.html" : url);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); return res.end("404");
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const browser = await puppeteer.launch({ headless: true, protocolTimeout: 600000,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars",
      "--force-color-profile=srgb",
      ...(process.env.SOFTWARE ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [])] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920 });
    page.on("pageerror", (e) => console.error("ERROR HALAMAN:", e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "load", timeout: 300000 });
    await page.waitForFunction("window.__ready === true", { timeout: 300000 });
    const meta = await page.evaluate(() => window.meta());
    const total = Math.round(meta.duration * FPS);
    const nSeg = Math.ceil(total / SEG);
    log(`durasi ${meta.duration} dtk, ${total} frame, ${nSeg} segmen`);
    fs.writeFileSync(path.join(DIR, "meta.json"), JSON.stringify({ duration: meta.duration, total, nSeg, seg: SEG, fps: FPS }, null, 2));
    const pilih = process.env.SEGMEN ? process.env.SEGMEN.split(",").map(Number) : null;
    for (let s = 0; s < nSeg; s++) {
      if (pilih && !pilih.includes(s)) continue;
      const from = s * SEG, count = Math.min(SEG, total - from);
      const file = path.join(DIR, `seg-${String(s).padStart(2, "0")}.mp4`);
      if (fs.existsSync(file) && framesOf(file) === count) { log(`segmen ${s + 1}/${nSeg} sudah valid (${count} frame), dilewati`); continue; }
      const tmp = file + ".tmp.mp4";
      fs.rmSync(tmp, { force: true });
      const proc = spawn("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error",
        "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
        "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
        "-pix_fmt", "yuv420p", "-r", String(FPS), tmp], { stdio: ["pipe", "inherit", "inherit"] });
      const t0 = Date.now();
      for (let i = 0; i < count; i++) {
        const data = await page.evaluate((t) => window.renderAt(t, "image/jpeg", 0.93), (from + i) / FPS);
        const buf = Buffer.from(data.split(",")[1], "base64");
        if (!proc.stdin.write(buf)) await new Promise((r) => proc.stdin.once("drain", r));
        if ((i + 1) % 30 === 0) log(`segmen ${s + 1}/${nSeg} frame ${i + 1}/${count} ${((Date.now() - t0) / 1000).toFixed(0)}s (${((Date.now() - t0) / 1000 / (i + 1)).toFixed(2)} s/frame)`);
      }
      proc.stdin.end();
      await new Promise((r, j) => proc.on("close", (c) => c === 0 ? r() : j(new Error("ffmpeg keluar " + c))));
      const n = framesOf(tmp);
      if (n !== count) throw new Error(`segmen ${s} frame ${n} != ${count}`);
      fs.renameSync(tmp, file);
      log(`segmen ${s + 1}/${nSeg} SELESAI ${count} frame ${fs.statSync(file).size} B ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    return { total, nSeg, duration: meta.duration };
  } finally { await browser.close(); server.close(); }
}

function gabung({ total, nSeg }) {
  const files = [];
  for (let s = 0; s < nSeg; s++) {
    const file = path.join(DIR, `seg-${String(s).padStart(2, "0")}.mp4`);
    const count = Math.min(SEG, total - s * SEG);
    if (framesOf(file) !== count) throw new Error(`segmen ${s} belum valid`);
    files.push(file);
  }
  const list = path.join(DIR, "concat.txt");
  fs.writeFileSync(list, files.map((f) => `file '${f}'`).join("\n") + "\n");
  const outFile = path.join(ROOT, "out", "api-di-depan-sarang-lebah-v2.mp4");
  execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", list,
    "-i", path.join(ROOT, "public", "narasi.mp3"),
    "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
    "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", outFile], { stdio: "inherit" });
  log(`GABUNG SELESAI ${outFile} ${fs.statSync(outFile).size} B frame=${framesOf(outFile)}`);
}

if (process.argv.includes("--gabung")) {
  gabung(JSON.parse(fs.readFileSync(path.join(DIR, "meta.json"), "utf8")));
} else if (process.env.SEGMEN) {
  await renderSegments(); log("SEGMEN PILIHAN SELESAI " + process.env.SEGMEN);
} else {
  gabung(await renderSegments());
}
