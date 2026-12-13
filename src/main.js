// "Api di Depan Sarang Lebah" v2 — rombak animasi: tokoh berartikulasi tiap frame, 24 shot.
// Basis visual persis prototipe langkah 5 v2 yang dipilih L (bukan v3).
// Semua aset prosedural dari kode; timeline dari public/captions.json.
// Basis teknis (tekstur prosedural, karakter, rumah/kios/kerumunan, cahaya)
// dipakai ulang dari video-06-bandul; menara jam, bandul, roda gigi, dan
// shot-nya dibuang. Set festival madu, sarang, pengasap, lebah 3D, interior
// sel, dan 24 shot di bawah baru untuk tema ini.
import * as THREE from "three";
const W = 1080, H = 1920;
const data = await (await fetch("/public/captions.json")).json();
const DURATION = data.duration;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // dihitung ulang tiap shot di siapkan()
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc8d8dc, 55, 210);
const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 500);

const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x9a8a68, 0.7);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d4, 2.9);
sun.position.set(20, 26, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
sun.shadow.camera.near = 2; sun.shadow.camera.far = 110;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
sun.target.position.set(0, 4, 0);
scene.add(sun, sun.target);
const warm = new THREE.PointLight(0xffc98a, 0, 34, 1.4);
scene.add(warm);

function cnv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const lerp = (a, b, p) => a + (b - a) * p;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (p) => p * p * (3 - 2 * p);
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// ---------- langit per babak ----------
function skyDome(stops) {
  const c = cnv(16, 512), x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  x.fillStyle = g; x.fillRect(0, 0, 16, 512);
  const o = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex(c), side: THREE.BackSide, fog: false }));
  o.position.y = 4; scene.add(o); return o;
}
const skies = {
  siang: skyDome([[0, "#256fb8"], [0.4, "#4f97d4"], [0.66, "#96c6e6"], [0.85, "#d9e4d2"], [1, "#e8dcbc"]]),
  sore: skyDome([[0, "#26355e"], [0.34, "#6e5a8e"], [0.58, "#c96a5e"], [0.78, "#f09a5c"], [0.92, "#f8c984"], [1, "#eec492"]]),
  malam: skyDome([[0, "#070e26"], [0.5, "#101d3e"], [0.8, "#1d2c4e"], [1, "#26344e"]]),
  pagi: skyDome([[0, "#35679e"], [0.42, "#6f9fc8"], [0.68, "#c2d4d8"], [0.86, "#f2d3a4"], [1, "#eedcb4"]]),
};
const moon = (() => {
  const c = cnv(160, 160), x = c.getContext("2d");
  x.fillStyle = "#e8e4d2"; x.beginPath(); x.arc(80, 80, 56, 0, 7); x.fill();
  x.fillStyle = "rgba(160,158,140,.5)";
  for (const [a, b, r] of [[60, 62, 10], [96, 92, 13], [78, 108, 7], [104, 58, 6]]) {
    x.beginPath(); x.arc(a, b, r, 0, 7); x.fill();
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(15, 15),
    new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, fog: false }));
  scene.add(o); return o;
})();
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32),
  new THREE.MeshBasicMaterial({ color: 0xfff0c0, fog: false }));
scene.add(sunDisc);
const cloudTex = (() => {
  const c = cnv(256, 110), x = c.getContext("2d");
  x.fillStyle = "rgba(190,205,225,.85)";
  for (const [cx, cy, r] of [[74, 78, 30], [122, 66, 40], [174, 74, 34]]) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
  x.fillStyle = "#ffffff";
  for (const [cx, cy, r] of [[70, 70, 32], [118, 56, 42], [170, 66, 36], [205, 78, 24], [42, 80, 22]]) {
    x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  }
  x.fillRect(30, 70, 200, 24); return tex(c);
})();
const clouds = [];
for (const [x, y, z, s] of [[-38, 30, -95, 20], [24, 34, -105, 24], [52, 26, -82, 15], [-8, 38, -115, 17], [-62, 24, -70, 13]]) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.43),
    new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.92, fog: false }));
  o.position.set(x, y, z); scene.add(o); clouds.push(o);
}

// ---------- tekstur prosedural bersih, detail ----------
function mottle(x, cols, n, w, h, a = 0.16, big = 60) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = cols[(rnd() * cols.length) | 0]; x.globalAlpha = a * (0.4 + rnd());
    x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 12 + rnd() * big, 6 + rnd() * big * 0.45, rnd() * 0.6 - 0.3, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
}
function speckle(x, n, w, h, cols, a = 0.35, r = 3) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = cols[(rnd() * cols.length) | 0]; x.globalAlpha = a * (0.4 + rnd());
    x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 1 + rnd() * r, 1 + rnd() * r * 0.7, rnd() * 3, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
}
// satu balok batu kapur: muka krem, bevel terang di atas, bayang di bawah,
// lubang halus, retak tipis, noda air. Dipakai per batu jembatan.
function stoneCanvas(base = "#d6c39c", seedN = 31) {
  seed = seedN;
  const c = cnv(256, 192), x = c.getContext("2d");
  x.fillStyle = base; x.fillRect(0, 0, 256, 192);
  mottle(x, ["#e2d0aa", "#c8b088", "#dcc8a2", "#bda37c", "#e8dabb"], 90, 256, 192, 0.22, 46);
  x.lineCap = "round";
  for (let i = 0; i < 26; i++) {                 // guratan pahat
    x.strokeStyle = rnd() < 0.5 ? "rgba(150,128,92,.28)" : "rgba(240,228,196,.35)";
    x.lineWidth = 1.4 + rnd() * 1.6;
    const bx = rnd() * 256, by = rnd() * 192;
    x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + 14 + rnd() * 30, by + (rnd() - 0.5) * 9); x.stroke();
  }
  for (let i = 0; i < 4; i++) {                  // retak halus
    let bx = rnd() * 256, by = rnd() * 192, a = rnd() * 6.28;
    x.strokeStyle = "rgba(110,92,64,.5)"; x.lineWidth = 1.3;
    x.beginPath(); x.moveTo(bx, by);
    for (let k = 0; k < 4; k++) { a += (rnd() - 0.5) * 1.2; bx += Math.cos(a) * 22; by += Math.sin(a) * 22; x.lineTo(bx, by); }
    x.stroke();
  }
  speckle(x, 420, 256, 192, ["#a89068", "#8f7a56", "#f0e2c0"], 0.4, 2.4);
  const g = x.createLinearGradient(0, 0, 0, 192);   // cahaya muka batu
  g.addColorStop(0, "rgba(255,246,220,.34)"); g.addColorStop(0.18, "rgba(255,246,220,0)");
  g.addColorStop(0.82, "rgba(70,56,36,0)"); g.addColorStop(1, "rgba(70,56,36,.36)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 192);
  x.strokeStyle = "rgba(84,68,44,.85)"; x.lineWidth = 5; x.strokeRect(2, 2, 252, 188);
  x.strokeStyle = "rgba(250,240,214,.65)"; x.lineWidth = 3;
  x.beginPath(); x.moveTo(5, 188); x.lineTo(5, 5); x.lineTo(251, 5); x.stroke();
  return c;
}
// dinding ashlar banyak balok untuk kaki, rumah, backing
function ashlarCanvas(seedN = 77, tint = "#cdb691") {
  seed = seedN;
  const c = cnv(512, 512), x = c.getContext("2d");
  x.fillStyle = "#7d6a4c"; x.fillRect(0, 0, 512, 512);
  const bases = [tint, "#d8c49c", "#c2aa80", "#e0cda6", "#b9a078"];
  for (let row = 0; row < 8; row++) {
    let bx = row % 2 ? -64 : 0;
    while (bx < 512) {
      const w = 108 + rnd() * 44, h = 64;
      x.drawImage(stoneCanvas(bases[(rnd() * bases.length) | 0], (rnd() * 99999) | 0 + 7),
        bx + 3, row * h + 3, w - 6, h - 6);
      bx += w;
    }
  }
  return c;
}
const cliffCanvas = (() => {                     // tebing berlapis
  seed = 913;
  const c = cnv(512, 512), x = c.getContext("2d");
  const bands = ["#a8835e", "#c0a075", "#96714e", "#b28a5e", "#86644a", "#c9aa7c", "#7d5c40", "#a98a64"];
  bands.forEach((col, i) => {
    x.fillStyle = col; x.beginPath(); x.moveTo(0, i * 66);
    for (let k = 0; k <= 8; k++) x.lineTo(k * 64, i * 66 + Math.sin(k * 2.1 + i * 2.7) * 9);
    x.lineTo(512, 512); x.lineTo(0, 512); x.closePath(); x.fill();
    x.fillStyle = "rgba(60,42,26,.45)"; x.fillRect(0, i * 66, 512, 4);
    x.fillStyle = "rgba(240,220,180,.30)"; x.fillRect(0, i * 66 + 4, 512, 5);
  });
  mottle(x, ["#6e5238", "#d0b184", "#8a6a48"], 160, 512, 512, 0.18, 60);
  x.lineCap = "round";
  for (let i = 0; i < 60; i++) {                 // retak tegak tebing
    let bx = rnd() * 512, by = rnd() * 380;
    x.strokeStyle = "rgba(62,46,30,.55)"; x.lineWidth = 1.5 + rnd() * 2;
    x.beginPath(); x.moveTo(bx, by);
    for (let k = 0; k < 5; k++) { bx += (rnd() - 0.5) * 22; by += 18 + rnd() * 26; x.lineTo(bx, by); }
    x.stroke();
  }
  speckle(x, 700, 512, 512, ["#5d4630", "#e0c498", "#7a5e40"], 0.4, 3.4);
  return c;
})();
const cobbleCanvas = (() => {                    // jalan batu jembatan
  seed = 451;
  const c = cnv(512, 512), x = c.getContext("2d");
  x.fillStyle = "#6e5c42"; x.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 7; row++) for (let col = -1; col < 7; col++) {
    const bx = col * 82 + (row % 2 ? 41 : 0) + (rnd() - 0.5) * 8, by = row * 76 + (rnd() - 0.5) * 6;
    const g = x.createRadialGradient(bx + 30, by + 24, 6, bx + 41, by + 38, 52);
    g.addColorStop(0, ["#d8c6a2", "#cbb691", "#e0cfaa"][(rnd() * 3) | 0]);
    g.addColorStop(1, "#8f7a58");
    x.fillStyle = g; x.beginPath();
    x.ellipse(bx + 41, by + 38, 38, 34, (rnd() - 0.5) * 0.25, 0, 7); x.fill();
  }
  speckle(x, 600, 512, 512, ["#5d4c34", "#e8d8b4"], 0.3, 2.4);
  return c;
})();
function groundCanvas(base, cols, seedN, grass = false) {
  seed = seedN;
  const c = cnv(512, 512), x = c.getContext("2d");
  x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  mottle(x, cols, 220, 512, 512, 0.22, 80);
  x.lineCap = "round";
  if (grass) for (let i = 0; i < 2600; i++) {
    x.strokeStyle = ["#6d7d42", "#8a9552", "#57683a", "#a8a468"][(rnd() * 4) | 0];
    x.globalAlpha = 0.5 + rnd() * 0.5; x.lineWidth = 1.4;
    const bx = rnd() * 512, by = rnd() * 512;
    x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + (rnd() - 0.5) * 6, by - 5 - rnd() * 8); x.stroke();
  }
  x.globalAlpha = 1;
  speckle(x, 500, 512, 512, ["#7a6444", "#e2d0a8", "#5d4c34"], 0.32, 3);
  return c;
}
function plankCanvas(base, dark, light, planks = 6, seedN = 19) {
  seed = seedN;
  const c = cnv(512, 512), x = c.getContext("2d");
  x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    x.fillStyle = i % 2 ? "rgba(255,225,180,.10)" : "rgba(40,24,10,.12)";
    x.fillRect(i * pw, 0, pw, 512);
    x.fillStyle = dark; x.fillRect(i * pw - 2, 0, 5, 512);
  }
  x.lineCap = "round";
  for (let i = 0; i < 520; i++) {
    x.strokeStyle = rnd() < 0.55 ? dark : light; x.globalAlpha = 0.14 + rnd() * 0.22;
    x.lineWidth = 1 + rnd() * 2;
    const a = rnd() * 512, b = rnd() * 512, l = 30 + rnd() * 150;
    x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + (rnd() - 0.5) * 8, b + l / 2, a, b + l); x.stroke();
  }
  x.globalAlpha = 1;
  for (let i = 0; i < 16; i++) {                 // mata kayu
    const bx = rnd() * 512, by = rnd() * 512;
    x.strokeStyle = dark; x.lineWidth = 2.4;
    for (let r = 4; r < 15; r += 4) { x.beginPath(); x.ellipse(bx, by, r * 0.7, r, 0, 0, 7); x.stroke(); }
  }
  return c;
}
const waterCanvas = (() => {
  seed = 631;
  const c = cnv(512, 512), x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, "#3f7d8c"); g.addColorStop(0.5, "#2f6d82"); g.addColorStop(1, "#478794");
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  mottle(x, ["#5b9aa8", "#26606f", "#74adb2"], 130, 512, 512, 0.2, 90);
  x.lineCap = "round";
  for (let i = 0; i < 620; i++) {                // arus memanjang
    x.strokeStyle = rnd() < 0.22 ? "#ffffff" : "#c4e4e8";
    x.globalAlpha = 0.12 + rnd() * 0.38; x.lineWidth = 1 + rnd() * 2.6;
    const bx = rnd() * 512, by = rnd() * 512, l = 18 + rnd() * 90;
    x.beginPath(); x.moveTo(bx, by);
    x.quadraticCurveTo(bx + (rnd() - 0.5) * 10, by + l / 2, bx + (rnd() - 0.5) * 6, by + l); x.stroke();
  }
  x.globalAlpha = 1; return c;
})();
const roofCanvas = (() => {
  seed = 271;
  const c = cnv(512, 256), x = c.getContext("2d");
  x.fillStyle = "#7d4430"; x.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 6; row++) for (let col = 0; col < 16; col++) {
    const bx = col * 32 + (row % 2 ? 16 : 0), by = row * 44;
    const g = x.createLinearGradient(bx, 0, bx + 32, 0);
    g.addColorStop(0, "#8a4c34"); g.addColorStop(0.5, ["#b86a48", "#a85e3e", "#c27652"][(rnd() * 3) | 0]);
    g.addColorStop(1, "#77402c");
    x.fillStyle = g; x.beginPath();
    x.moveTo(bx, by); x.lineTo(bx + 32, by); x.lineTo(bx + 32, by + 38);
    x.quadraticCurveTo(bx + 16, by + 50, bx, by + 38); x.closePath(); x.fill();
    x.strokeStyle = "rgba(60,32,20,.6)"; x.lineWidth = 2; x.stroke();
  }
  return c;
})();
const burlapCanvas = (() => {
  seed = 171;
  const c = cnv(256, 256), x = c.getContext("2d");
  x.fillStyle = "#b99c6c"; x.fillRect(0, 0, 256, 256);
  mottle(x, ["#c8ab7a", "#a8895c", "#d2b888"], 60, 256, 256, 0.25, 40);
  x.lineWidth = 1.4;
  for (let i = 0; i < 256; i += 5) {
    x.strokeStyle = i % 10 ? "rgba(130,108,70,.4)" : "rgba(220,196,150,.4)";
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke();
  }
  return c;
})();
const reedTex = (() => {                         // alang-alang alpha
  seed = 881;
  const c = cnv(256, 256), x = c.getContext("2d"); x.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const bx = 10 + rnd() * 236, h = 130 + rnd() * 120, bend = (rnd() - 0.5) * 60;
    x.strokeStyle = ["#5d7040", "#74854c", "#8a9458", "#a8a468"][(rnd() * 4) | 0];
    x.lineWidth = 2.4 + rnd() * 2;
    x.beginPath(); x.moveTo(bx, 256);
    x.quadraticCurveTo(bx + bend * 0.3, 256 - h * 0.6, bx + bend, 256 - h); x.stroke();
    if (rnd() < 0.3) { x.fillStyle = "#7a5c38"; x.beginPath();
      x.ellipse(bx + bend, 256 - h, 4, 15, bend / 120, 0, 7); x.fill(); }
  }
  return tex(c);
})();
function rep(c, rx = 1, ry = 1) {
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
}
const waterTex = rep(waterCanvas, 2.2, 9);
const stoneMats = [31, 47, 63, 91].map((s, i) => new THREE.MeshLambertMaterial({
  map: tex(stoneCanvas(["#d6c39c", "#cdb691", "#e0cda6", "#c4ad84"][i], s)) }));
const voussMats = [0, 1].map((i) => {
  const t = rep(stoneCanvas(i ? "#dcc8a2" : "#d2bc94", 101 + i * 17), 1.28, 0.74);
  t.offset.set(0.5, 0.02); return new THREE.MeshLambertMaterial({ map: t });
});
const M = {
  ashlar: new THREE.MeshLambertMaterial({ map: rep(ashlarCanvas(77), 2.4, 2.4) }),
  ashlarBig: new THREE.MeshLambertMaterial({ map: rep(ashlarCanvas(78), 0.24, 0.24) }),
  ashlarHouse: new THREE.MeshLambertMaterial({ map: rep(ashlarCanvas(79, "#dcc8a4"), 1.6, 1.1) }),
  cliff: new THREE.MeshLambertMaterial({ map: rep(cliffCanvas, 7, 1.5) }),
  cliffCut: new THREE.MeshLambertMaterial({ map: rep(cliffCanvas, 2.2, 1.4) }),
  cobble: new THREE.MeshLambertMaterial({ map: rep(cobbleCanvas, 1.4, 1.4) }),
  dirt: new THREE.MeshLambertMaterial({ map: rep(groundCanvas("#b39468", ["#c2a478", "#a3835a", "#cdb086"], 331), 8, 2) }),
  grass: new THREE.MeshLambertMaterial({ map: rep(groundCanvas("#7d8a52", ["#8d9a5e", "#6d7c48", "#a3a06c"], 337, true), 10, 10) }),
  gravel: new THREE.MeshLambertMaterial({ map: rep(groundCanvas("#a89474", ["#b8a482", "#96825f", "#c4b08c"], 347), 6, 16) }),
  field: new THREE.MeshLambertMaterial({ map: rep(groundCanvas("#b8a05e", ["#c8b06c", "#a89050", "#d2bc7c"], 353, true), 5, 5) }),
  wood: new THREE.MeshLambertMaterial({ map: rep(plankCanvas("#8f6a45", "#5d4127", "#b99061")) }),
  woodDark: new THREE.MeshLambertMaterial({ map: rep(plankCanvas("#684a2e", "#44301b", "#86664a", 6, 23)) }),
  log: new THREE.MeshLambertMaterial({ map: rep(plankCanvas("#6e5638", "#46351f", "#8a7050", 9, 29), 2, 1) }),
  water: new THREE.MeshPhongMaterial({ map: waterTex, shininess: 190, specular: 0xd8f0f4 }),
  roof: new THREE.MeshLambertMaterial({ map: rep(roofCanvas, 2.4, 1.2) }),
  burlap: new THREE.MeshLambertMaterial({ map: rep(burlapCanvas, 2, 2) }),
  clay: new THREE.MeshLambertMaterial({ color: 0xa86644 }),
  dark: new THREE.MeshLambertMaterial({ color: 0x33281c }),
  rope: new THREE.MeshLambertMaterial({ color: 0xa8895c }),
  rock: new THREE.MeshLambertMaterial({ color: 0x9a8564, flatShading: true }),
  rock2: new THREE.MeshLambertMaterial({ color: 0x7d6c54, flatShading: true }),
  leaf: new THREE.MeshLambertMaterial({ color: 0x5d7247, flatShading: true }),
  leaf2: new THREE.MeshLambertMaterial({ color: 0x71855a, flatShading: true }),
  cypress: new THREE.MeshLambertMaterial({ color: 0x3d5a40, flatShading: true }),
  trunk: new THREE.MeshLambertMaterial({ color: 0x6e563c, flatShading: true }),
  gold: new THREE.MeshPhongMaterial({ color: 0xe3b34c, shininess: 180, specular: 0xfff0c0, emissive: 0x5c4210 }),
  iron: new THREE.MeshPhongMaterial({ color: 0x4a4c52, shininess: 90, specular: 0xb8c0cc }),
  ox: new THREE.MeshLambertMaterial({ color: 0x8a6a4e }),
  ox2: new THREE.MeshLambertMaterial({ color: 0x6e5844 }),
  reed: new THREE.MeshLambertMaterial({ map: reedTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
};
function box(w, h, d, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o;
}
function cyl(r1, r2, h, m, x = 0, y = 0, z = 0, seg = 12) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o;
}
function beam(a, b, r, m = M.woodDark) {         // balok/tali antara dua titik
  const A = V3(a), B = V3(b), d = B.clone().sub(A);
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m);
  o.position.copy(A).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  o.castShadow = true; return o;
}
function rock(x, y, z, s, m = M.rock) {
  const o = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), m);
  o.position.set(x, y, z); o.scale.set(1 + rnd() * 0.7, 0.62 + rnd() * 0.4, 0.8 + rnd() * 0.5);
  o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
  o.castShadow = true; o.receiveShadow = true; return o;
}

// ---------- karakter 2,5D berarsir (rombak v2, 13 Des 2026) ----------
// Menurut acuan Q5Fc1puPBHQ/VS1Z_Q-Klt8/XcJhN8CZ4EE yang dilihat sendiri:
// kepala bulat TINGGI (bukan gepeng) bergradien krem-ke-ungu dengan rim gelap,
// badan kapsul LEBAR +-82% lebar kepala berarsir silinder, outline tebal,
// alis/mata/mulut besar tebal, lidi tebal melengkung, toleh 3/4 (p.turn),
// bayangan kontak radial, orang beda-beda (janggut/jenggot/stubble/kacamata/
// kerudung/anak), tangan menempel ke properti lewat kontakR/kontakL (titik
// dunia 3D yang diproyeksikan ke bidang karakter sesudah kamera dipasang).
const INK = "#211a26";
const PEOPLE = {
  penjaga:  { hat: "jerami", hatCol: "#d9b96e", hatDark: "#b8944e", top: "#e6d9ba", bottom: "#d3c09a", sash: "#7a5a30", apron: true, veil: true, scale: 0.86 },
  wali:     { hat: "topi", hatCol: "#2e2438", hatDark: "#1f1828", top: "#6e1f30", bottom: "#571826", sash: "#d9a441", rantai: true, kumis: true, pouch: true, scale: 0.88 },
  pedagang: { hat: "kain", hatCol: "#c8b18a", hatDark: "#a38a63", top: "#9a5a2e", bottom: "#7a4522", sash: "#5d3f24", apron: true, scale: 0.82 },
  prajurit: { hat: "helm", hatCol: "#7d8590", hatDark: "#5a616b", top: "#3d4e6e", bottom: "#2f3d57", sash: "#a83a2c", scale: 0.86 },
  pekerja:  { hat: "kain", hatCol: "#7d8aa0", hatDark: "#5d6a80", top: "#6e5638", bottom: "#57442c", sash: "#3d2c1a", scale: 0.8 },
  musisi:   { hat: "jerami", hatCol: "#d9b96e", hatDark: "#b8944e", top: "#7d3a5e", bottom: "#622c4a", sash: "#d9a441", scale: 0.8 },
  warga1:   { hat: "kain", hatCol: "#e0d0ac", hatDark: "#b8a078", top: "#a8763a", bottom: "#86602e", sash: "#5d3f24", scale: 0.79 },
  warga2:   { hat: "hood", hatCol: "#2f5d6e", hatDark: "#224652", top: "#2f5d6e", bottom: "#244a58", sash: "#c8a05c", scale: 0.78 },
  warga3:   { hat: "jerami", hatCol: "#d9b96e", hatDark: "#b8944e", top: "#8a4a3a", bottom: "#6e3a2e", sash: "#e0d0ac", scale: 0.8 },
  warga4:   { hat: "kain", hatCol: "#c4a0a8", hatDark: "#a07c86", top: "#6e5a7d", bottom: "#574663", sash: "#d9a441", scale: 0.77 },
  warga5:   { hat: "hood", hatCol: "#54683f", hatDark: "#3f4f2e", top: "#54683f", bottom: "#425231", sash: "#a8763a", scale: 0.8 },
  warga6:   { hat: "kain", hatCol: "#a83a2c", hatDark: "#822c22", top: "#c8b18a", bottom: "#a38a63", sash: "#a83a2c", scale: 0.78 },
  warga7:   { hat: "kain", hatCol: "#3d4e6e", hatDark: "#2c3a54", top: "#7d6a3a", bottom: "#63542c", sash: "#2f5d6e", scale: 0.79 },
  warga8:   { hat: "jerami", hatCol: "#d9b96e", hatDark: "#b8944e", top: "#4e6e5a", bottom: "#3d5747", sash: "#c85a34", scale: 0.76 },
  anak:     { hat: "kain", hatCol: "#c85a34", hatDark: "#a04426", top: "#c89a3c", bottom: "#a37c2e", sash: "#6e1f30", scale: 0.58 },
};
// beda orang: bukan kloning ganti warna topi
PEOPLE.prajurit2 = { hat: "helm", hatCol: "#6e7682", hatDark: "#4c525c", top: "#35455f", bottom: "#28364c", sash: "#c89a3c", scale: 0.81, bw: 1.1, jenggot: "#2c2118" };
Object.assign(PEOPLE.penjaga, { stubble: true, bw: 1.0 });
Object.assign(PEOPLE.wali, { stubble: true, bw: 1.12 });
Object.assign(PEOPLE.pedagang, { janggut: "#5d3a20", bw: 1.06 });
Object.assign(PEOPLE.prajurit, { stubble: true, bw: 0.96 });
Object.assign(PEOPLE.pekerja, { stubble: true });
Object.assign(PEOPLE.musisi, { kumis: true, bw: 0.94 });
Object.assign(PEOPLE.warga1, { kacamata: "#8a6a1e", rambut: "#9a958c" });
Object.assign(PEOPLE.warga2, { perempuan: true, bw: 0.95 });
Object.assign(PEOPLE.warga3, { janggut: "#3a2a1a", bw: 1.08 });
Object.assign(PEOPLE.warga4, { perempuan: true, scale: 0.75 });
Object.assign(PEOPLE.warga5, { stubble: true, bw: 1.1 });
Object.assign(PEOPLE.warga6, { bw: 0.92 });
Object.assign(PEOPLE.warga7, { kacamata: "#33302a", jenggot: "#4a3421" });
Object.assign(PEOPLE.warga8, { janggut: "#cac2b2", bw: 1.04 });
Object.assign(PEOPLE.anak, { bw: 0.9, kepala: 1.08 });
function line(x, a, b, c, w, col = INK) {
  x.strokeStyle = col; x.lineWidth = w; x.lineCap = "round"; x.lineJoin = "round";
  x.beginPath(); x.moveTo(a[0], a[1]);
  if (c) x.quadraticCurveTo(c[0], c[1], b[0], b[1]); else x.lineTo(b[0], b[1]);
  x.stroke();
}
function drawChar(x, who, p = {}) {
  const P = { ...PEOPLE[who], ...(p.trait || {}) };
  const bend = p.bend || 0, lean = p.lean || 0, bob = p.bob || 0;
  const turn = p.turn !== undefined ? p.turn : clamp(((p.look || [0])[0] || 0) * 0.72, -0.88, 0.88);
  x.clearRect(0, 0, 800, 1067); x.save(); x.translate(80, 0);
  const hip = [320 + lean * 30, 652 + (p.crouch || 0) * 70 + bob];
  const sh = [320 + bend * 150 + lean * 68, 458 + bend * 100 + (p.crouch || 0) * 70 + bob];
  const head = [sh[0] + bend * 50 + lean * 22 + turn * 14, sh[1] - 172 + bend * 76];
  const feetL = p.feetL || [252, 1046], feetR = p.feetR || [392, 1046];
  for (const [f, s] of [[feetL, -1], [feetR, 1]]) {
    const knee = [(hip[0] + f[0]) / 2 + s * 34 + bend * 20, (hip[1] + f[1]) / 2 - 6];
    line(x, [hip[0] + s * 46, hip[1] + 18], f, knee, 20);
    x.fillStyle = "#33241a"; x.beginPath();       // sepatu besar menambat ke tanah
    x.moveTo(f[0] - 20, f[1] + 12); x.quadraticCurveTo(f[0] + s * 34, f[1] + 15, f[0] + s * 64, f[1] + 2);
    x.quadraticCurveTo(f[0] + s * 30, f[1] - 14, f[0] - 6, f[1] - 12);
    x.quadraticCurveTo(f[0] - 22, f[1] - 8, f[0] - 20, f[1] + 12); x.closePath(); x.fill();
    x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
  }
  // jubah kapsul kecil
  const ang = Math.atan2(sh[1] - hip[1], sh[0] - hip[0]);
  const len = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]);
  x.save(); x.translate(hip[0], hip[1]); x.rotate(ang + Math.PI / 2);
  const bw = 140 * (P.bw || 1) * (1 - Math.abs(turn) * 0.07);   // kapsul lebar acuan, menyempit saat toleh
  const geser = turn * 30;                                       // jahitan/celemek ikut berputar
  const capsule = () => {
    x.beginPath();
    x.moveTo(-bw, 22); x.quadraticCurveTo(-bw - 6, -len * 0.5, -bw + 14, -len + 30);
    x.quadraticCurveTo(-bw + 30, -len - 24, -30, -len - 30);
    x.quadraticCurveTo(0, -len - 34, 34, -len - 30);
    x.quadraticCurveTo(bw - 26, -len - 22, bw - 10, -len + 34);
    x.quadraticCurveTo(bw + 6, -len * 0.45, bw, 22);
    x.quadraticCurveTo(bw - 4, 88, 0, 94); x.quadraticCurveTo(-bw + 4, 88, -bw, 22);
    x.closePath();
  };
  capsule(); x.save(); x.clip();
  x.fillStyle = P.top; x.fillRect(-bw - 12, -len - 40, bw * 2 + 24, len + 130);
  x.fillStyle = P.bottom; x.fillRect(-bw - 12, 10, bw * 2 + 24, 100);
  x.strokeStyle = "rgba(0,0,0,.18)"; x.lineWidth = 4;   // lipatan jubah
  for (let i = -3; i <= 3; i++) {          // lipatan mengikuti lengkung silinder
    x.beginPath(); x.moveTo(geser + i * 40, -len + 54);
    x.quadraticCurveTo(geser + i * 47, -len * 0.3, geser + i * 42, 96); x.stroke();
  }
  if (!p.back) {
    x.fillStyle = "#f2e7d0"; x.beginPath();             // kerah dalam krem
    x.moveTo(geser - 58, -len - 28); x.lineTo(geser + 58, -len - 28); x.lineTo(geser, -len + 66); x.closePath(); x.fill();
    x.strokeStyle = P.sash; x.lineWidth = 9;             // lis kerah
    x.beginPath(); x.moveTo(geser - 58, -len - 26); x.lineTo(geser, -len + 66); x.lineTo(geser + 58, -len - 26); x.stroke();
    x.strokeStyle = "rgba(0,0,0,.38)"; x.lineWidth = 5;
    x.beginPath(); x.moveTo(geser, -len + 66); x.quadraticCurveTo(geser + 8, -len * 0.2, geser + 4, 96); x.stroke();
    x.fillStyle = "rgba(255,244,214,.9)";                 // kancing mengikuti badan
    for (const ky of [-len + 96, -len + 140]) { x.beginPath(); x.arc(geser + 16, ky, 7, 0, 7); x.fill(); }
  }
  x.fillStyle = P.sash; x.beginPath();                    // ikat pinggang melengkung keliling badan
  x.moveTo(-bw - 12, -42); x.quadraticCurveTo(0, -18, bw + 12, -42);
  x.lineTo(bw + 12, -2); x.quadraticCurveTo(0, 20, -bw - 12, -2); x.closePath(); x.fill();
  x.fillStyle = "rgba(0,0,0,.22)"; x.beginPath();
  x.moveTo(-bw - 12, -6); x.quadraticCurveTo(0, 16, bw + 12, -6);
  x.lineTo(bw + 12, 2); x.quadraticCurveTo(0, 24, -bw - 12, 2); x.closePath(); x.fill();
  if (!p.back) {                                          // simpul sash
    x.fillStyle = P.sash; x.strokeStyle = INK; x.lineWidth = 3.5;
    x.beginPath(); x.ellipse(34, -17, 20, 15, 0.3, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(40, -4); x.lineTo(58, 52); x.lineTo(38, 58); x.lineTo(28, 2); x.closePath(); x.fill(); x.stroke();
  }
  if (P.apron && !p.back) {                        // celemek kulit
    x.strokeStyle = "#5d4127"; x.lineWidth = 13;      // tali celemek ke bahu
    x.beginPath(); x.moveTo(geser - 70, -len + 48); x.lineTo(geser - 34, -len - 22); x.stroke();
    x.beginPath(); x.moveTo(geser + 70, -len + 48); x.lineTo(geser + 36, -len - 22); x.stroke();
    const ag = x.createLinearGradient(geser - 104, 0, geser + 104, 0);
    ag.addColorStop(0, "#6b4a2c"); ag.addColorStop(0.38, "#9a7146"); ag.addColorStop(0.72, "#7d5836"); ag.addColorStop(1, "#54391f");
    x.fillStyle = ag; x.beginPath();                   // celemek membulat mengikuti perut
    x.moveTo(geser - 80, -len + 42); x.quadraticCurveTo(geser, -len + 24, geser + 80, -len + 42);
    x.quadraticCurveTo(geser + 108, -len * 0.2, geser + 100, 66);
    x.quadraticCurveTo(geser + 92, 102, geser, 106);
    x.quadraticCurveTo(geser - 92, 102, geser - 100, 66);
    x.quadraticCurveTo(geser - 108, -len * 0.2, geser - 80, -len + 42); x.closePath(); x.fill();
    x.strokeStyle = "rgba(46,30,16,.5)"; x.lineWidth = 4;
    for (const k of [-58, -20, 22, 60]) { x.beginPath(); x.moveTo(geser + k, -len + 70);
      x.quadraticCurveTo(geser + k * 1.18, -len * 0.2, geser + k * 1.08, 96); x.stroke(); }
    x.strokeStyle = "rgba(40,26,14,.55)"; x.lineWidth = 4; x.stroke();
    x.strokeStyle = "rgba(220,190,140,.5)"; x.lineWidth = 3; x.setLineDash([8, 7]);
    x.strokeRect(geser - 62, 2, 124, 74); x.setLineDash([]);
    x.fillStyle = "#68492a"; x.fillRect(geser - 62, 2, 124, 14);
  }
  const shg = x.createLinearGradient(-bw, 0, bw, 0);     // arsir silinder 2,5D acuan
  shg.addColorStop(0, "rgba(24,14,38,.46)"); shg.addColorStop(0.16, "rgba(24,14,38,.10)");
  shg.addColorStop(0.36, "rgba(255,238,200,.20)"); shg.addColorStop(0.58, "rgba(255,255,255,0)");
  shg.addColorStop(0.84, "rgba(28,16,44,.30)"); shg.addColorStop(1, "rgba(20,10,36,.55)");
  x.fillStyle = shg; x.fillRect(-bw - 12, -len - 44, bw * 2 + 24, len + 150);
  const ao = x.createRadialGradient(0, -len - 30, 10, 0, -len - 30, bw * 1.05);  // bayangan kepala di dada
  ao.addColorStop(0, "rgba(22,12,34,.5)"); ao.addColorStop(1, "rgba(22,12,34,0)");
  x.fillStyle = ao; x.fillRect(-bw - 12, -len - 44, bw * 2 + 24, 130);
  x.fillStyle = "rgba(255,214,150,.28)";                  // rim hangat sisi cahaya
  x.beginPath(); x.ellipse(-bw + 13, -len * 0.35, 9, len * 0.52, 0.04, 0, 7); x.fill();
  x.restore();
  capsule(); x.strokeStyle = INK; x.lineWidth = 10.5; x.stroke();
  if (P.pouch && !p.back) {                               // kantong koin pedagang
    x.strokeStyle = "#7a5a24"; x.lineWidth = 5;
    x.beginPath(); x.moveTo(-52, -30); x.quadraticCurveTo(-86, 4, -80, 26); x.stroke();
    x.fillStyle = "#a8742f"; x.beginPath();
    x.ellipse(-122, 66, 40, 44, 0.1, 0, 7); x.fill();
    x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
    x.fillStyle = "#8c5f24"; x.beginPath(); x.ellipse(-124, 28, 21, 12, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = "#e8c05c";
    for (const [cx, cy] of [[-136, 58], [-110, 74], [-124, 90]]) {
      x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill();
      x.strokeStyle = "#a87c28"; x.lineWidth = 2.5; x.stroke();
    }
  }
  if (P.rantai && !p.back) {                              // rantai jabatan emas
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (0.12 + 0.76 * i / 10);
      const cx = geser + Math.cos(a) * 98, cy = -len + 14 + Math.sin(a) * 78;
      x.fillStyle = i % 2 ? "#e8c05c" : "#c89a3c"; x.beginPath(); x.arc(cx, cy, 11, 0, 7); x.fill();
      x.strokeStyle = "#8a6a1e"; x.lineWidth = 3; x.stroke();
    }
    x.fillStyle = "#e8c05c"; x.beginPath(); x.arc(geser, -len + 104, 25, 0, 7); x.fill();
    x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
    x.fillStyle = "#6e1f30"; x.beginPath(); x.arc(geser, -len + 104, 13, 0, 7); x.fill();
  }
  if (P.kunci && !p.back) {                               // kunci menara besar di pinggang
    x.strokeStyle = "#3d3a34"; x.lineWidth = 6; x.lineCap = "round";
    x.beginPath(); x.arc(88, -16, 20, 0, 7); x.stroke();
    line(x, [88, 2], [88, 74], null, 8, "#3d3a34");
    line(x, [88, 52], [114, 52], null, 8, "#3d3a34");
    line(x, [88, 74], [110, 74], null, 8, "#3d3a34");
  }
  x.restore();
  // lengan lidi
  const perp = [Math.cos(ang + Math.PI / 2), Math.sin(ang + Math.PI / 2)];
  const shL = [sh[0] - perp[0] * (118 - turn * 16), sh[1] - perp[1] * 118 + 44];
  const shR = [sh[0] + perp[0] * (118 + turn * 16), sh[1] + perp[1] * 118 + 44];
  const handL = p.armL || [shL[0] - 58, shL[1] + 272];
  const handR = p.armR || [shR[0] + 58, shR[1] + 272];
  for (const [s, h, side] of [[shL, handL, -1], [shR, handR, 1]]) {
    // siku melengkung keluar-bawah seperti acuan, bukan tongkat lurus
    const el = [(s[0] + h[0]) / 2 + side * 52, (s[1] + h[1]) / 2 + (h[1] < s[1] ? 34 : 10)];
    line(x, s, h, el, 27);
    x.fillStyle = INK; x.beginPath(); x.arc(s[0], s[1], 13, 0, 7); x.fill();
  }
  const drawTool = (kind, h, dir) => {
    if (!kind) return;
    x.save(); x.translate(h[0], h[1]); x.scale(dir, 1); x.lineCap = "round";
    if (kind === "galah") {
      line(x, [10, 300], [26, -330], null, 10, "#6e5638");
      x.fillStyle = "#9aa2ac"; x.beginPath();
      x.moveTo(26, -420); x.quadraticCurveTo(52, -360, 34, -322); x.lineTo(18, -322);
      x.quadraticCurveTo(2, -362, 26, -420); x.closePath(); x.fill();
      x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
      x.fillStyle = "#a83a2c"; x.beginPath();                // bendera kecil
      x.moveTo(30, -318); x.lineTo(128, -296); x.lineTo(30, -268); x.closePath(); x.fill(); x.stroke();
    } else if (kind === "kunciPas") {
      line(x, [-14, 70], [34, -60], null, 13, "#4a4c52");
      x.strokeStyle = "#4a4c52"; x.lineWidth = 20;
      x.beginPath(); x.arc(48, -88, 34, 0.7, 5.6); x.stroke();
      x.strokeStyle = "rgba(220,230,240,.6)"; x.lineWidth = 5;
      x.beginPath(); x.arc(48, -88, 40, 1.2, 3.4); x.stroke();
    } else if (kind === "lentera") {
      line(x, [0, 0], [0, 34], null, 5, "#3d3a34");
      x.fillStyle = "#3d3a34"; x.fillRect(-34, 34, 68, 12); x.fillRect(-34, 128, 68, 12);
      const lg = x.createRadialGradient(0, 86, 4, 0, 86, 46);
      lg.addColorStop(0, "#fff3c0"); lg.addColorStop(0.5, "#f8c95c"); lg.addColorStop(1, "#c87a2e");
      x.fillStyle = lg; x.fillRect(-28, 46, 56, 82);
      x.strokeStyle = INK; x.lineWidth = 4; x.strokeRect(-28, 46, 56, 82);
      line(x, [0, 46], [0, 128], null, 4, "#3d3a34");
    } else if (kind === "roti") {
      x.fillStyle = "#b99061"; x.beginPath();
      x.moveTo(-80, 30); x.lineTo(80, 30); x.lineTo(62, 128); x.lineTo(-62, 128); x.closePath(); x.fill();
      x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
      for (const [cx, cy, r] of [[-46, 8, 0.4], [4, -6, -0.2], [50, 10, 0.9]]) {
        x.save(); x.translate(cx, cy); x.rotate(r);
        x.fillStyle = "#d9a45c"; x.beginPath(); x.ellipse(0, 0, 52, 20, 0, 0, 7); x.fill();
        x.strokeStyle = "#8a5f28"; x.lineWidth = 4; x.stroke();
        for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 18 - 6, -12); x.lineTo(i * 18 + 6, 8); x.stroke(); }
        x.restore();
      }
    } else if (kind === "kapak") {
      line(x, [-16, 66], [58, -104], null, 13, "#7a5a36");
      x.fillStyle = "#565a62"; x.beginPath();
      x.moveTo(38, -128); x.quadraticCurveTo(118, -122, 126, -74);
      x.quadraticCurveTo(118, -30, 52, -38); x.lineTo(40, -70); x.closePath(); x.fill();
      x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
      x.fillStyle = "rgba(220,230,240,.75)"; x.beginPath();
      x.moveTo(112, -118); x.quadraticCurveTo(126, -78, 110, -40); x.lineTo(96, -44);
      x.quadraticCurveTo(106, -80, 98, -114); x.closePath(); x.fill();
    } else if (kind === "palu") {
      line(x, [-10, 58], [46, -86], null, 12, "#7a5a36");
      x.fillStyle = "#4c4f56"; x.save(); x.translate(52, -96); x.rotate(0.35);
      x.fillRect(-58, -26, 116, 52); x.strokeStyle = INK; x.lineWidth = 5; x.strokeRect(-58, -26, 116, 52);
      x.fillStyle = "rgba(220,230,240,.5)"; x.fillRect(-58, -26, 116, 12); x.restore();
    } else if (kind === "tali") {
      x.strokeStyle = "#a8895c"; x.lineWidth = 9;
      x.beginPath(); x.moveTo(-190, -170); x.quadraticCurveTo(-60, -60, 0, 0);
      x.quadraticCurveTo(40, 60, 16, 130); x.stroke();
      x.strokeStyle = "rgba(120,96,58,.8)"; x.lineWidth = 3;
      x.beginPath(); x.moveTo(-190, -162); x.quadraticCurveTo(-60, -52, 2, 6); x.stroke();
    } else if (kind === "keranjang") {
      line(x, [0, 0], [-6, 34], null, 6, "#7a5a36");
      x.fillStyle = "#b99061"; x.beginPath();
      x.moveTo(-78, 40); x.lineTo(78, 40); x.lineTo(58, 150); x.lineTo(-58, 150); x.closePath(); x.fill();
      x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
      x.strokeStyle = "rgba(110,82,46,.75)"; x.lineWidth = 4;
      for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-76 + i * 4, 58 + i * 22); x.lineTo(76 - i * 4, 58 + i * 22); x.stroke(); }
      for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 22, 40); x.lineTo(i * 17, 150); x.stroke(); }
      for (const [cx, cy, col] of [[-42, 30, "#c85a34"], [0, 18, "#e0a03a"], [44, 30, "#7d8a4a"], [-14, 36, "#a83a2c"]]) {
        x.fillStyle = col; x.beginPath(); x.arc(cx, cy, 24, 0, 7); x.fill();
        x.strokeStyle = INK; x.lineWidth = 3.5; x.stroke();
      }
    } else if (kind === "kendi") {
      x.fillStyle = "#a86644"; x.beginPath();
      x.moveTo(-14, 6); x.lineTo(20, 6); x.quadraticCurveTo(58, 60, 46, 128);
      x.quadraticCurveTo(34, 182, 2, 186); x.quadraticCurveTo(-32, 182, -42, 128);
      x.quadraticCurveTo(-52, 58, -14, 6); x.closePath(); x.fill();
      x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
      x.strokeStyle = "#6e3c26"; x.lineWidth = 7;
      x.beginPath(); x.moveTo(-44, 92); x.quadraticCurveTo(2, 108, 48, 92); x.stroke();
      x.beginPath(); x.arc(34, 44, 26, -1.2, 1.4); x.stroke();
    } else if (kind === "kain") {
      for (const [dy, col] of [[0, "#8a3049"], [34, "#2f5d6e"], [68, "#c89a3c"]]) {
        x.fillStyle = col; x.beginPath(); x.ellipse(10, 26 + dy, 88, 24, -0.08, 0, 7); x.fill();
        x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
      }
    } else if (kind === "karung") {
      x.fillStyle = "#b99c6c"; x.beginPath(); x.ellipse(6, 78, 72, 86, 0.12, 0, 7); x.fill();
      x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
      x.strokeStyle = "rgba(130,108,70,.6)"; x.lineWidth = 3;
      for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 20, 4); x.quadraticCurveTo(i * 26, 80, i * 18, 158); x.stroke(); }
      x.fillStyle = "#a8895c"; x.beginPath(); x.ellipse(0, 2, 26, 16, 0, 0, 7); x.fill(); x.stroke();
    } else if (kind === "ember") {
      x.strokeStyle = "#3d3a34"; x.lineWidth = 6;
      x.beginPath(); x.arc(6, 62, 62, Math.PI * 1.02, Math.PI * 1.98); x.stroke();
      x.fillStyle = "#6e5638"; x.beginPath();
      x.moveTo(-58, 58); x.lineTo(70, 58); x.lineTo(56, 196); x.lineTo(-44, 196); x.closePath(); x.fill();
      x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
      x.strokeStyle = "rgba(50,36,20,.7)"; x.lineWidth = 4;
      for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(6 + i * 24, 60); x.lineTo(6 + i * 20, 194); x.stroke(); }
      x.fillStyle = "#3d4048"; x.fillRect(-56, 92, 124, 13); x.fillRect(-50, 164, 112, 13);
      x.fillStyle = "#3f7d9c"; x.beginPath(); x.ellipse(6, 60, 62, 15, 0, 0, 7); x.fill();
      x.fillStyle = "rgba(220,242,252,.9)";
      for (const [cx, cy, r] of [[-30, 34, 8], [8, 22, 10], [44, 38, 7], [-6, 44, 6]]) {
        x.beginPath(); x.ellipse(cx, cy, r * 0.7, r, 0, 0, 7); x.fill();
      }
    } else if (kind === "sundut") {
      line(x, [-24, 44], [86, -52], null, 9, "#5d4127");
      x.fillStyle = "#e86a12"; x.beginPath();
      x.moveTo(86, -52); x.quadraticCurveTo(66, -96, 96, -128);
      x.quadraticCurveTo(128, -96, 112, -58); x.quadraticCurveTo(102, -38, 86, -52); x.closePath(); x.fill();
      x.fillStyle = "#ffd873"; x.beginPath();
      x.moveTo(94, -58); x.quadraticCurveTo(86, -88, 100, -108);
      x.quadraticCurveTo(116, -86, 106, -60); x.closePath(); x.fill();
    }
    x.restore();
  };
  drawTool(p.toolL, handL, -1); drawTool(p.tool, handR, 1);
  x.fillStyle = INK;                              // tangan di atas alat
  for (const h of [handL, handR]) { x.beginPath(); x.ellipse(h[0], h[1], 17, 19, 0.2, 0, 7); x.fill(); }
  if (p.sweat) {
    x.fillStyle = "#7fc4de";
    const jt = p.keringat || 0;   // tetes jatuh dan menyembur keluar, bukan stiker
    for (const [sx0, sy0, s] of [[head[0] + 178, head[1] - 74, 1.35], [head[0] + 202, head[1] - 6, 1.0],
      [head[0] - 182, head[1] - 44, 1.15]]) {
      const sx = sx0 + Math.sign(sx0 - head[0]) * jt * 34, sy = sy0 + jt * jt * 90 - jt * 18;
      x.beginPath(); x.moveTo(sx, sy - 22 * s);
      x.quadraticCurveTo(sx + 15 * s, sy + 8 * s, sx, sy + 18 * s);
      x.quadraticCurveTo(sx - 15 * s, sy + 8 * s, sx, sy - 22 * s); x.fill();
    }
  }
  // kepala bulat tinggi berarsir: krem terang kiri-atas, ungu-mauve kanan-bawah (acuan sel pink)
  x.save(); x.translate(head[0], head[1]); x.rotate((p.headTilt || 0) + bend * 0.2 + lean * 0.08);
  x.scale(0.905 * (P.kepala || 1), 1.055 * (P.kepala || 1));   // 184x170 -> +-167x179, tidak gepeng
  x.translate(turn * 12, 0);
  const hg = x.createRadialGradient(-72, -96, 24, 26, 30, 300);
  hg.addColorStop(0, "#fffdf6"); hg.addColorStop(0.42, "#fdf3e2");
  hg.addColorStop(0.74, "#ecdcc9"); hg.addColorStop(0.92, "#c9b3c4"); hg.addColorStop(1, "#a58cab");
  x.fillStyle = hg;
  x.beginPath(); x.ellipse(0, 0, 184, 170, 0, 0, 7); x.fill();
  x.save(); x.beginPath(); x.ellipse(0, 0, 184, 170, 0, 0, 7); x.clip();
  const hsh = x.createLinearGradient(-184, 0, 184, 0);        // sisi gelap kepala
  hsh.addColorStop(0, "rgba(255,226,180,.16)"); hsh.addColorStop(0.55, "rgba(90,64,120,0)");
  hsh.addColorStop(0.86, "rgba(84,58,116,.26)"); hsh.addColorStop(1, "rgba(58,36,88,.48)");
  x.fillStyle = hsh; x.fillRect(-190, -176, 380, 352);
  x.fillStyle = "rgba(70,44,96,.30)";                          // bayangan dagu
  x.beginPath(); x.ellipse(24, 178, 168, 46, 0, 0, 7); x.fill();
  x.fillStyle = "rgba(255,255,255,.55)";                       // kilau ubun-ubun
  x.beginPath(); x.ellipse(-76, -112, 62, 34, -0.5, 0, 7); x.fill();
  if (P.rambut) { x.fillStyle = P.rambut;                      // rambut samping orang tua
    for (const sd of [-1, 1]) { x.beginPath(); x.ellipse(sd * 172, -34, 30, 82, sd * 0.16, 0, 7); x.fill(); } }
  x.restore();
  x.beginPath(); x.ellipse(0, 0, 184, 170, 0, 0, 7);
  x.strokeStyle = INK; x.lineWidth = 11.5; x.stroke();
  if (!p.back) {
    const look = p.look || [0, 0], ex = p.expr || "tenang";
    const ey = 18 + (look[1] || 0);
    const fc = turn * 58 + (look[0] || 0) * 7;                 // wajah bergeser: toleh 3/4 nyata
    const sp = 62 * (1 - Math.abs(turn) * 0.20);
    const EX = (sd) => fc + sd * sp + (sd === Math.sign(turn || 1) ? turn * 6 : -turn * 10);
    x.fillStyle = INK; x.strokeStyle = INK; x.lineCap = "round"; x.lineJoin = "round";
    if (P.janggut) {                                           // janggut mengikuti rahang
      x.fillStyle = P.janggut; x.beginPath();
      x.ellipse(turn * 18, 26, 178, 146, 0, Math.PI * 0.10, Math.PI * 0.90);
      x.quadraticCurveTo(fc + 92, 62, fc + 56, 92);
      x.quadraticCurveTo(fc, 66, fc - 56, 92);
      x.quadraticCurveTo(fc - 98, 58, -170 + turn * 18, 70); x.closePath(); x.fill();
      x.strokeStyle = "rgba(0,0,0,.28)"; x.lineWidth = 4;
      for (let i = -5; i <= 5; i++) { x.beginPath(); x.moveTo(fc + i * 27, 104 + Math.abs(i) * 4);
        x.quadraticCurveTo(fc + i * 31, 140, fc + i * 28, 166 - Math.abs(i) * 7); x.stroke(); }
      x.fillStyle = INK; x.strokeStyle = INK;
    }
    if (P.stubble) {                                           // jenggot tipis acuan
      x.fillStyle = "rgba(52,40,52,.62)";
      for (let i = 0; i < 90; i++) {
        const a = Math.PI * (0.14 + 0.72 * ((i * 37) % 89) / 89), r = 0.80 + ((i * 53) % 17) / 85;
        x.beginPath(); x.arc(turn * 16 + Math.cos(a) * 176 * r, 8 + Math.sin(a) * 158 * r, 2.6, 0, 7); x.fill();
      }
      x.fillStyle = INK;
    }
    // mata BESAR tebal; tenang = kelopak berat acuan, bukan titik kecil
    for (const sd of [-1, 1]) {
      const cx = EX(sd), kecil = sd !== Math.sign(turn || 1) ? 1 - Math.abs(turn) * 0.22 : 1;
      x.strokeStyle = INK; x.fillStyle = INK;
      if ((p.kedip || 0) > 0.42) { x.lineWidth = 10;   // kedip sungguhan
        x.beginPath(); x.moveTo(cx - 26 * kecil, ey + 4);
        x.quadraticCurveTo(cx, ey + 14, cx + 26 * kecil, ey + 2); x.stroke(); }
      else if (ex === "tertawa") { x.lineWidth = 10;
        x.beginPath(); x.arc(cx, ey + 12, 24 * kecil, Math.PI * 1.06, Math.PI * 1.94); x.stroke(); }
      else if (ex === "kaget" || ex === "penasaran") { x.lineWidth = 8;
        x.fillStyle = "#ffffff"; x.beginPath(); x.ellipse(cx, ey, 23 * kecil, 28, 0, 0, 7); x.fill(); x.stroke();
        x.fillStyle = INK; x.beginPath(); x.arc(cx + (look[0] || 0) * 6, ey + 3, 9, 0, 7); x.fill(); }
      else if (ex === "lelah") { x.lineWidth = 10;
        x.beginPath(); x.arc(cx, ey - 12, 23 * kecil, Math.PI * 0.10, Math.PI * 0.90); x.stroke(); }
      else if (ex === "cemas" || ex === "malu" || ex === "teriak" || ex === "masam") {
        x.beginPath(); x.ellipse(cx, ey + 2, 12 * kecil, 17, 0, 0, 7); x.fill(); }
      else {                                                   // kelopak tebal + pupil di bawahnya
        x.lineWidth = 11; x.beginPath();
        x.moveTo(cx - 27 * kecil, ey - 6); x.quadraticCurveTo(cx, ey + 2, cx + 27 * kecil, ey - 8); x.stroke();
        x.beginPath(); x.ellipse(cx + (look[0] || 0) * 5, ey + 13, 10 * kecil, 12, 0, 0, 7); x.fill(); }
      if (P.perempuan) { x.lineWidth = 6;                      // bulu mata
        for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(cx + sd * 18 + k * 7, ey - 14);
          x.lineTo(cx + sd * 30 + k * 9, ey - 30); x.stroke(); } }
    }
    // alis tebal meruncing acuan
    const alis = (cx, y, miring, sd) => {
      x.fillStyle = INK; x.save(); x.translate(cx, y); x.rotate(miring * sd); x.scale(sd, 1);
      x.beginPath(); x.moveTo(-40, 4); x.quadraticCurveTo(-6, -13, 38, -6);
      x.quadraticCurveTo(44, 0, 36, 5); x.quadraticCurveTo(-4, 10, -38, 11);
      x.quadraticCurveTo(-46, 9, -40, 4); x.closePath(); x.fill(); x.restore();
    };
    const by = ey - 52 + (p.alis || 0);   // alis naik/turun dalam shot
    if (ex === "masam" || ex === "teriak") { alis(EX(-1), by + 6, -0.42, -1); alis(EX(1), by + 6, -0.42, 1); }
    else if (ex === "cemas" || ex === "malu") { alis(EX(-1), by, 0.38, -1); alis(EX(1), by, 0.38, 1); }
    else if (ex === "kaget" || ex === "penasaran") { alis(EX(-1), by - 18, 0.14, -1); alis(EX(1), by - 18, 0.14, 1); }
    else if (ex === "sinis" || ex === "mengejek") { alis(EX(-1), by + 8, -0.10, -1); alis(EX(1), by - 8, 0.16, 1); }
    else if (ex === "tertawa") { alis(EX(-1), by - 10, 0.18, -1); alis(EX(1), by - 10, 0.18, 1); }
    else { alis(EX(-1), by + 2, -0.06, -1); alis(EX(1), by + 2, -0.06, 1); }
    if (P.kacamata) {                                          // kacamata bundar acuan
      x.strokeStyle = P.kacamata; x.lineWidth = 9;
      for (const sd of [-1, 1]) { x.beginPath(); x.ellipse(EX(sd), ey + 4, 42, 36, 0, 0, 7); x.stroke(); }
      x.beginPath(); x.moveTo(EX(-1) + 42, ey - 2); x.quadraticCurveTo(fc, ey - 14, EX(1) - 42, ey - 2); x.stroke();
      x.beginPath(); x.moveTo(EX(-1) - 42, ey - 4); x.lineTo(-178, ey - 22); x.stroke();
      x.beginPath(); x.moveTo(EX(1) + 42, ey - 4); x.lineTo(178, ey - 22); x.stroke();
    }
    x.strokeStyle = "rgba(120,84,74,.75)"; x.lineWidth = 6;   // hidung kecil penanda arah wajah
    x.beginPath(); x.moveTo(fc + turn * 16, ey + 16);
    x.quadraticCurveTo(fc + turn * 30 + 8, ey + 40, fc + turn * 18, ey + 50); x.stroke();
    const my = 92, mc = fc + turn * 8;
    x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = 10;
    if (p.mulut !== undefined && p.mulut !== null) {
      // mulut berartikulasi: membuka/menutup mengikuti teriakan, bicara, batuk, usaha
      const buka = clamp(p.mulut, 0, 1);
      if (buka < 0.07) {
        x.beginPath(); x.moveTo(mc - 38, my + 12);
        x.quadraticCurveTo(mc, my + 12 + (p.mulutLengkung || 0), mc + 40, my + 8); x.stroke();
      } else {
        x.fillStyle = "#471c14"; x.beginPath();
        x.ellipse(mc, my + 10 + buka * 10, 20 + buka * 26, 6 + buka * 50, 0, 0, 7); x.fill(); x.stroke();
        x.fillStyle = "#ffffff"; x.fillRect(mc - 14 - buka * 20, my + 2, 28 + buka * 40, 8 + buka * 8);
        if (buka > 0.35) { x.fillStyle = "#b06a5c"; x.beginPath();
          x.ellipse(mc, my + 18 + buka * 42, 12 + buka * 14, 6 + buka * 9, 0, 0, 7); x.fill(); }
      }
    } else if (ex === "tertawa") {
      x.fillStyle = "#5d2a20"; x.beginPath();
      x.ellipse(mc, my - 2, 56, 42, 0, 0.05, Math.PI - 0.05); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = "#ffffff"; x.fillRect(mc - 48, my - 2, 96, 15);
      x.fillStyle = "#b06a5c"; x.beginPath(); x.ellipse(mc, my + 30, 28, 11, 0, 0, 7); x.fill();
    } else if (ex === "teriak") {
      x.fillStyle = "#471c14"; x.beginPath(); x.ellipse(mc, my + 16, 44, 56, 0, 0, 7); x.fill(); x.stroke();
      x.fillStyle = "#ffffff"; x.fillRect(mc - 36, my - 34, 72, 17);
      x.fillStyle = "#b06a5c"; x.beginPath(); x.ellipse(mc, my + 52, 26, 15, 0, 0, 7); x.fill();
    } else if (ex === "kaget") {
      x.fillStyle = "#471c14"; x.beginPath(); x.ellipse(mc, my + 12, 24, 31, 0, 0, 7); x.fill(); x.stroke();
    } else if (ex === "cemas") {                               // mulut gelombang panik
      x.beginPath(); x.moveTo(mc - 42, my + 14);
      for (let i = 0; i < 4; i++) x.quadraticCurveTo(mc - 32 + i * 22, my + (i % 2 ? 30 : 0), mc - 20 + i * 22, my + 14);
      x.stroke();
    } else if (ex === "sinis" || ex === "mengejek") {
      x.beginPath(); x.moveTo(mc - 44, my + 16); x.quadraticCurveTo(mc + 8, my + 2, mc + 56, my - 16); x.stroke();
    } else if (ex === "masam") {
      x.beginPath(); x.arc(mc, my + 66, 52, Math.PI * 1.16, Math.PI * 1.84); x.stroke();
    } else if (ex === "datar" || ex === "lelah") {
      line(x, [mc - 36, my + 10], [mc + 38, my + 6], null, 10);
    } else if (ex === "malu") {
      x.beginPath(); x.moveTo(mc - 34, my + 18); x.quadraticCurveTo(mc, my + 4, mc + 38, my + 20); x.stroke();
    } else {
      x.beginPath(); x.arc(mc, my - 22, 54, Math.PI * 0.16, Math.PI * 0.84); x.stroke();
    }
    if (P.kumis && ex !== "teriak" && !(p.mulut > 0.3)) {
      x.fillStyle = "#2e2016"; x.beginPath();
      x.moveTo(mc, my - 16);
      x.quadraticCurveTo(mc - 52, my - 38, mc - 84, my - 8);
      x.quadraticCurveTo(mc - 46, my + 2, mc, my - 4);
      x.quadraticCurveTo(mc + 46, my + 2, mc + 84, my - 8);
      x.quadraticCurveTo(mc + 52, my - 38, mc, my - 16); x.closePath(); x.fill();
    }
    if (P.jenggot) { x.fillStyle = P.jenggot; x.beginPath();
      x.ellipse(mc, my + 52, 34, 42, 0, 0, Math.PI); x.closePath(); x.fill(); }
    if (P.perempuan) { x.fillStyle = "rgba(226,140,130,.4)";
      for (const sd of [-1, 1]) { x.beginPath(); x.ellipse(fc + sd * 104, 66, 30, 16, 0, 0, 7); x.fill(); } }
  }
  // sorban / kain kepala
  if (P.hat === "topi") {                                 // topi kota besar berbulu
    x.fillStyle = P.hatCol; x.strokeStyle = INK; x.lineWidth = 6;
    x.beginPath(); x.ellipse(0, -118, 218, 40, 0, 0, 7); x.fill(); x.stroke();   // tepi lebar
    x.beginPath();
    x.moveTo(-150, -124); x.quadraticCurveTo(-138, -216, -104, -238);
    x.quadraticCurveTo(0, -252, 104, -238); x.quadraticCurveTo(138, -216, 150, -124);
    x.quadraticCurveTo(0, -92, -150, -124); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = "rgba(255,255,255,.14)"; x.beginPath();
    x.moveTo(-120, -130); x.quadraticCurveTo(-112, -210, -84, -232); x.lineTo(-40, -242);
    x.quadraticCurveTo(-64, -250, -58, -122); x.closePath(); x.fill();
    x.fillStyle = "#6e1f30"; x.fillRect(-146, -176, 292, 44);                    // pita merah anggur
    x.strokeStyle = INK; x.lineWidth = 4; x.strokeRect(-146, -176, 292, 44);
    x.fillStyle = "#e8c05c"; x.beginPath(); x.arc(0, -154, 24, 0, 7); x.fill(); x.stroke();
    x.fillStyle = "#2b8a94"; x.beginPath(); x.arc(0, -154, 12, 0, 7); x.fill();
    x.save(); x.translate(126, -168); x.rotate(0.62);                             // bulu
    x.fillStyle = "#c85a34"; x.beginPath();
    x.moveTo(0, 0); x.quadraticCurveTo(58, -72, 38, -164);
    x.quadraticCurveTo(6, -190, -6, -160); x.quadraticCurveTo(-18, -90, 0, 0);
    x.closePath(); x.fill(); x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
    x.strokeStyle = "rgba(90,40,20,.7)"; x.lineWidth = 4;
    x.beginPath(); x.moveTo(2, 6); x.quadraticCurveTo(16, -84, 10, -172); x.stroke();
    x.restore();
  } else if (P.hat === "helm") {                          // helm besi prajurit
    x.fillStyle = P.hatCol; x.strokeStyle = INK; x.lineWidth = 6;
    x.beginPath(); x.ellipse(0, -96, 196, 40, 0, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.ellipse(0, -92, 172, 158, 0, Math.PI, 0); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = "rgba(240,246,252,.55)"; x.beginPath();
    x.ellipse(-62, -170, 42, 74, 0.35, 0, 7); x.fill();
    x.strokeStyle = P.hatDark; x.lineWidth = 6;
    x.beginPath(); x.moveTo(0, -250); x.lineTo(0, -96); x.stroke();
    for (let i = -4; i <= 4; i++) { x.fillStyle = "#d9a441"; x.beginPath();
      x.arc(i * 38, -104 + Math.abs(i) * 3, 8, 0, 7); x.fill(); }
    x.fillStyle = "#a83a2c"; x.beginPath();                                      // jambul
    x.moveTo(-14, -248); x.quadraticCurveTo(30, -330, 96, -318);
    x.quadraticCurveTo(50, -282, 22, -240); x.closePath(); x.fill();
    x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
  } else if (P.hat === "hood") {                          // kerudung kerja
    x.fillStyle = P.hatCol; x.strokeStyle = INK; x.lineWidth = 6;
    x.beginPath();
    x.ellipse(0, 6, 198, 188, 0, Math.PI * 0.92, Math.PI * 2.08);
    x.quadraticCurveTo(120, -64, 60, -78); x.quadraticCurveTo(0, -58, -70, -80);
    x.quadraticCurveTo(-140, -70, -196, 20); x.closePath(); x.fill(); x.stroke();
    x.beginPath();                                        // ujung kerudung jatuh
    x.moveTo(150, -150); x.quadraticCurveTo(246, -120, 238, -30);
    x.quadraticCurveTo(206, -8, 186, -44); x.quadraticCurveTo(196, -104, 132, -118);
    x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = P.hatDark; x.lineWidth = 6;
    x.beginPath(); x.ellipse(0, 2, 182, 172, 0, Math.PI * 1.06, Math.PI * 1.94); x.stroke();
    x.fillStyle = P.hatDark; x.beginPath(); x.ellipse(0, -82, 150, 20, 0, 0, 7); x.fill();
  } else if (P.hat === "jerami") {
    x.fillStyle = "#d9b96e"; x.strokeStyle = INK; x.lineWidth = 6;
    x.beginPath(); x.ellipse(0, -104, 224, 48, 0, 0, 7); x.fill(); x.stroke();
    x.strokeStyle = "rgba(150,118,58,.7)"; x.lineWidth = 3.5;
    for (const r of [188, 152, 116]) { x.beginPath(); x.ellipse(0, -104, r, r * 0.2, 0, 0.15, Math.PI - 0.15); x.stroke(); }
    x.fillStyle = "#e3c67e"; x.strokeStyle = INK; x.lineWidth = 6;
    x.beginPath(); x.ellipse(0, -108, 138, 96, 0, Math.PI, 0); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = "#7d4a2e"; x.fillRect(-138, -128, 276, 24);
  } else if (P.hat === "sorban") {
    x.fillStyle = P.hatCol; x.strokeStyle = INK; x.lineWidth = 6;
    x.beginPath();                                        // lilitan bawah
    x.ellipse(0, -108, 178, 62, 0, Math.PI * 0.98, Math.PI * 2.02);
    x.quadraticCurveTo(0, -66, -178, -104); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.ellipse(-6, -158, 148, 66, -0.06, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.ellipse(18, -208, 104, 52, 0.1, 0, 7); x.fill(); x.stroke();
    x.strokeStyle = P.hatDark; x.lineWidth = 5;           // garis lilitan
    for (const [cy, rx, ry] of [[-118, 168, 52], [-168, 138, 56], [-214, 94, 42]]) {
      x.beginPath(); x.ellipse(0, cy, rx, ry, 0, Math.PI * 0.12, Math.PI * 0.88); x.stroke();
    }
    for (let i = -2; i <= 2; i++) {
      x.beginPath(); x.moveTo(i * 62 - 20, -238 + Math.abs(i) * 22);
      x.quadraticCurveTo(i * 74, -170, i * 66 + 16, -96 + Math.abs(i) * 8); x.stroke();
    }
    x.fillStyle = P.hatCol; x.strokeStyle = INK; x.lineWidth = 5;   // ekor kain
    x.beginPath(); x.moveTo(150, -130);
    x.quadraticCurveTo(206, -60, 192, 34); x.quadraticCurveTo(168, 52, 150, 30);
    x.quadraticCurveTo(162, -50, 132, -104); x.closePath(); x.fill(); x.stroke();
    if (P.pouch) {                             // permata sorban
      x.fillStyle = "#2b8a94"; x.beginPath(); x.ellipse(0, -150, 17, 23, 0, 0, 7); x.fill();
      x.strokeStyle = "#e3b34c"; x.lineWidth = 6; x.stroke();
    }
  } else {
    x.fillStyle = P.hatCol; x.strokeStyle = INK; x.lineWidth = 6;
    x.beginPath();
    x.ellipse(0, -8, 186, 172, 0, Math.PI * 1.04, Math.PI * 1.96);
    x.quadraticCurveTo(60, -84, 0, -78); x.quadraticCurveTo(-90, -88, -184, -26);
    x.closePath(); x.fill(); x.stroke();
    x.fillStyle = P.hatDark; x.fillRect(-163, -96, 326, 26);        // ikat kepala
    x.strokeStyle = INK; x.lineWidth = 4; x.strokeRect(-163, -96, 326, 26);
    x.fillStyle = P.hatDark; x.beginPath();                          // simpul samping
    x.moveTo(178, -92); x.quadraticCurveTo(232, -70, 226, 6);
    x.quadraticCurveTo(204, 22, 188, -2); x.quadraticCurveTo(196, -56, 168, -72);
    x.closePath(); x.fill(); x.stroke();
  }
  if (P.veil && !p.back) {          // cadar TERANGKAT: jaring di sisi saja, wajah utuh terbaca
    for (const sd of [-1, 1]) {
      x.save(); x.beginPath();
      x.moveTo(sd * 128, -128); x.quadraticCurveTo(sd * 232, -96, sd * 226, 60);
      x.quadraticCurveTo(sd * 222, 190, sd * 178, 226);
      x.quadraticCurveTo(sd * 196, 60, sd * 178, -60);
      x.quadraticCurveTo(sd * 162, -118, sd * 128, -128); x.closePath();
      x.fillStyle = "rgba(240,232,208,.34)"; x.fill(); x.clip();
      x.strokeStyle = "rgba(96,82,58,.5)"; x.lineWidth = 2.4;
      for (let i = -260; i <= 260; i += 15) {
        x.beginPath(); x.moveTo(i, -150); x.lineTo(i + 90, 250); x.stroke();
        x.beginPath(); x.moveTo(i + 90, -150); x.lineTo(i, 250); x.stroke();
      }
      x.restore();
      x.strokeStyle = "rgba(80,66,44,.85)"; x.lineWidth = 6;
      x.beginPath(); x.moveTo(sd * 178, -60); x.quadraticCurveTo(sd * 196, 60, sd * 178, 226); x.stroke();
    }
    x.strokeStyle = "#7d4a2e"; x.lineWidth = 9;                // tali cadar di dagu
    x.beginPath(); x.moveTo(-178, 214); x.quadraticCurveTo(0, 252, 178, 214); x.stroke();
  }
  x.restore();
  // lengan+tangan di lapisan depan: kontak ke atap/bingkai/pengasap tidak
  // boleh hilang di belakang kepala besar
  for (const [s2, h, side] of [[shL, handL, -1], [shR, handR, 1]]) {
    const el = [(s2[0] + h[0]) / 2 + side * 52, (s2[1] + h[1]) / 2 + (h[1] < s2[1] ? 34 : 10)];
    line(x, s2, h, el, 27);
  }
  x.fillStyle = INK;
  for (const h of [handL, handR]) { x.beginPath(); x.ellipse(h[0], h[1], 22, 24, 0.2, 0, 7); x.fill(); }
  x.restore();
}
const bayanganTex = (() => {          // bayangan kontak radial penambat tokoh
  const c = cnv(256, 256), x = c.getContext("2d");
  const g = x.createRadialGradient(128, 128, 6, 128, 128, 126);
  g.addColorStop(0, "rgba(26,16,20,.62)"); g.addColorStop(0.55, "rgba(26,16,20,.36)");
  g.addColorStop(1, "rgba(26,16,20,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return tex(c);
})();
function bayanganKontak(r = 0.95) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2),
    new THREE.MeshBasicMaterial({ map: bayanganTex, transparent: true, depthWrite: false }));
  o.rotation.x = -Math.PI / 2; o.position.set(0.14, 0.035, 0.05); o.scale.set(1.15, 0.52, 1);
  o.renderOrder = 2; return o;
}
function makeChar(who) {
  const c = cnv(800, 1067), t = tex(c);
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; // pose digambar ulang tiap frame
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2.437, 3.25),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
  o.geometry.translate(0, 1.60, 0);
  o.castShadow = true;
  o.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.12 });
  const blob = bayanganKontak(1.0);
  const g = new THREE.Group(); g.add(o, blob);
  g.scale.setScalar(PEOPLE[who].scale);
  scene.add(g);
  let lastPose = "";
  const api = { g, plane: o, who, pose: {},
    gambar(pose) { drawChar(c.getContext("2d"), who, pose); t.needsUpdate = true; lastPose = JSON.stringify(pose); },
    show(x, y, z, pose = {}) {
      g.visible = true; g.position.set(x, y, z); api.pose = pose;
      if (JSON.stringify(pose) !== lastPose) api.gambar(pose);
    } };
  return api;
}

// ---------- tokoh inti dan pose ----------
const penjaga = makeChar("penjaga"), wali = makeChar("wali"), pedagang = makeChar("pedagang");
const prajurit = makeChar("prajurit"), prajurit2 = makeChar("prajurit2");
const pekerja = makeChar("pekerja"), musisi = makeChar("musisi");
const muka = ["warga1", "warga4", "warga2", "warga6", "anak", "warga3"].map(makeChar);
const CHARS = [penjaga, wali, pedagang, prajurit, prajurit2, pekerja, musisi, ...muka];
const poseJalan = (t, ex = "tenang", extra = {}) => {
  const c = Math.sin(t * 6.2);
  return { expr: ex, bob: Math.abs(Math.cos(t * 6.2)) * -12, lean: 0.18,
    feetL: [320 + c * 105, 1046 - Math.max(0, c) * 42],
    feetR: [320 - c * 105, 1046 - Math.max(0, -c) * 42],
    armL: [212 - c * 46, 690], armR: [438 + c * 46, 690], ...extra };
};

// ---------- tekstur kota: fasad, kios, jam ----------
function windowPaint(x, bx, by, w, h, accent, lit = false) {
  x.fillStyle = "#4a3421"; x.fillRect(bx - 8, by - 8, w + 16, h + 16);
  const g = x.createLinearGradient(bx, by, bx + w, by + h);
  if (lit) { g.addColorStop(0, "#f8d98a"); g.addColorStop(0.55, "#e8a94e"); g.addColorStop(1, "#b87a34"); }
  else { g.addColorStop(0, "#9fc0d4"); g.addColorStop(0.45, "#5d7d94"); g.addColorStop(1, "#33485e"); }
  x.fillStyle = g; x.fillRect(bx, by, w, h);
  x.fillStyle = "rgba(255,255,255,.5)"; x.beginPath();
  x.moveTo(bx + w * 0.12, by + h); x.lineTo(bx + w * 0.48, by); x.lineTo(bx + w * 0.68, by);
  x.lineTo(bx + w * 0.32, by + h); x.closePath(); x.fill();
  x.strokeStyle = "#3d2c1a"; x.lineWidth = 6;
  x.beginPath(); x.moveTo(bx + w / 2, by); x.lineTo(bx + w / 2, by + h); x.stroke();
  for (let i = 1; i < 3; i++) { x.beginPath(); x.moveTo(bx, by + h * i / 3); x.lineTo(bx + w, by + h * i / 3); x.stroke(); }
  for (const s of [-1, 1]) {                              // daun jendela
    const sx = s < 0 ? bx - w * 0.52 : bx + w + 8;
    x.fillStyle = accent; x.fillRect(sx, by - 4, w * 0.44, h + 8);
    x.strokeStyle = "rgba(30,22,14,.8)"; x.lineWidth = 4; x.strokeRect(sx, by - 4, w * 0.44, h + 8);
    x.strokeStyle = "rgba(0,0,0,.28)"; x.lineWidth = 3;
    for (let i = 1; i < 7; i++) { x.beginPath(); x.moveTo(sx + 4, by + h * i / 7); x.lineTo(sx + w * 0.44 - 4, by + h * i / 7 - 7); x.stroke(); }
  }
  x.fillStyle = "#5d4127"; x.fillRect(bx - 6, by + h + 10, w + 12, 18);   // kotak bunga
  for (let i = 0; i < 16; i++) {
    x.fillStyle = ["#4e6e42", "#5d7d4a", "#c83a34", "#e86a4e", "#e8a0a8"][(rnd() * 5) | 0];
    x.beginPath(); x.arc(bx + rnd() * w, by + h + 4 - rnd() * 14, 6 + rnd() * 7, 0, 7); x.fill();
  }
}
function facadeCanvas(seedN, plaster, accent, floors = 3) {
  seed = seedN;
  const c = cnv(512, 640), x = c.getContext("2d");
  x.fillStyle = plaster; x.fillRect(0, 0, 512, 640);
  mottle(x, ["#ffffff", "#c8b088", "#a8906c", "#e8d8b8"], 150, 512, 640, 0.13, 70);
  speckle(x, 500, 512, 640, ["#8a7454", "#f0e4c8"], 0.25, 2.6);
  const beamCol = "#4a3421";
  x.fillStyle = beamCol;
  const fh = 560 / floors;
  for (let i = 0; i <= floors; i++) x.fillRect(0, i * fh - 9, 512, 18);
  for (const bx of [4, 128, 256, 384, 492]) x.fillRect(bx, 0, 17, 566);
  x.strokeStyle = beamCol; x.lineWidth = 14; x.lineCap = "round";
  for (let f = 0; f < floors; f++) for (const [a, b] of [[20, 128], [384, 492]]) {
    x.beginPath(); x.moveTo(a + 8, f * fh + fh - 12); x.lineTo(b - 4, f * fh + 14); x.stroke();
  }
  x.strokeStyle = "rgba(240,220,180,.25)"; x.lineWidth = 3;
  for (const bx of [4, 128, 256, 384, 492]) { x.beginPath(); x.moveTo(bx + 3, 0); x.lineTo(bx + 3, 566); x.stroke(); }
  for (let f = 0; f < floors - 1; f++)                    // jendela lantai atas
    for (const bx of [66, 216, 366]) if (rnd() > 0.08)
      windowPaint(x, bx, f * fh + fh * 0.2, 74, fh * 0.56, accent, rnd() < 0.3);
  const gy = (floors - 1) * fh;
  windowPaint(x, 56, gy + 26, 88, fh * 0.52, accent, rnd() < 0.5);
  windowPaint(x, 372, gy + 26, 88, fh * 0.52, accent, rnd() < 0.5);
  x.fillStyle = "#6e5a44"; x.fillRect(0, 566, 512, 74);   // kaki batu
  for (let i = 0; i < 26; i++) {
    x.fillStyle = ["#7d6a52", "#5d4c38", "#8a7860"][(rnd() * 3) | 0];
    x.beginPath(); x.ellipse(rnd() * 512, 578 + rnd() * 56, 22 + rnd() * 26, 13 + rnd() * 9, 0, 0, 7); x.fill();
  }
  x.fillStyle = "#3d2c1a"; x.beginPath();                 // pintu lengkung
  x.moveTo(206, 640); x.lineTo(206, gy + 58); x.quadraticCurveTo(256, gy + 2, 306, gy + 58);
  x.lineTo(306, 640); x.closePath(); x.fill();
  x.fillStyle = accent; x.beginPath();
  x.moveTo(218, 640); x.lineTo(218, gy + 66); x.quadraticCurveTo(256, gy + 20, 294, gy + 66);
  x.lineTo(294, 640); x.closePath(); x.fill();
  x.strokeStyle = "rgba(0,0,0,.4)"; x.lineWidth = 4;
  for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(218 + i * 19, gy + 44); x.lineTo(218 + i * 19, 640); x.stroke(); }
  x.fillStyle = "#d9a441"; x.beginPath(); x.arc(282, gy + 128, 8, 0, 7); x.fill();
  x.strokeStyle = "#2e2a24"; x.lineWidth = 7;             // papan nama gantung
  x.beginPath(); x.moveTo(330, gy + 8); x.lineTo(404, gy + 8); x.stroke();
  x.beginPath(); x.moveTo(392, gy + 8); x.lineTo(392, gy + 34); x.stroke();
  x.fillStyle = "#2e3d57"; x.beginPath(); x.ellipse(392, gy + 74, 40, 42, 0, 0, 7); x.fill();
  x.strokeStyle = "#d9a441"; x.lineWidth = 5; x.stroke();
  x.fillStyle = "#e8c05c"; x.font = "900 52px Georgia, serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText(["✦", "♞", "☾", "⚜", "✿", "♜"][(rnd() * 6) | 0], 392, gy + 78);
  return c;
}
const FACADES = [
  [101, "#e8d8b4", "#3d6e5a"], [103, "#dfc09a", "#6e1f30"], [107, "#e2cdb2", "#2f4e6e"],
  [109, "#d8bfa4", "#7d5a1e"], [113, "#eadfc2", "#4e5a3a"], [127, "#dcbfae", "#5a3a5e"],
].map(([s, p, a]) => new THREE.MeshLambertMaterial({ map: tex(facadeCanvas(s, p, a, 3)) }));
const plasterMat = new THREE.MeshLambertMaterial({ map: rep(groundCanvas("#dcc8a4", ["#e8d8b8", "#c8b088", "#d2bc94"], 401), 2, 2) });
const slateMat = (() => {
  seed = 503; const c = cnv(256, 256), x = c.getContext("2d");
  x.fillStyle = "#33404e"; x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let i = -1; i < 8; i++) {
    x.fillStyle = ["#3d4e5e", "#46586a", "#364656", "#2e3d4c"][(rnd() * 4) | 0];
    const bx = i * 36 + (r % 2 ? 18 : 0);
    x.beginPath(); x.moveTo(bx, r * 34); x.lineTo(bx + 34, r * 34); x.lineTo(bx + 34, r * 34 + 28);
    x.quadraticCurveTo(bx + 17, r * 34 + 40, bx, r * 34 + 28); x.closePath(); x.fill();
    x.strokeStyle = "rgba(14,20,28,.7)"; x.lineWidth = 2; x.stroke();
  }
  return new THREE.MeshLambertMaterial({ map: rep(c, 3, 3) });
})();
const brassMat = new THREE.MeshPhongMaterial({ color: 0xd9a441, shininess: 70, specular: 0x8a6c34, emissive: 0x241806 });
const brassDark = new THREE.MeshPhongMaterial({ color: 0xa87c2e, shininess: 60, specular: 0x7d6030, emissive: 0x332206 });
const ironMat = new THREE.MeshPhongMaterial({ color: 0x3d4048, shininess: 45, specular: 0x565c66 });
const lanternMat = new THREE.MeshLambertMaterial({ color: 0xf8d98a, emissive: 0x664410 });

function roofPrism(w, h, d, m) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o;
}
function house(x, z, w, h, rot, fi, roofM = M.roof) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
  const d = 4.6 + (fi % 3);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
    [plasterMat, plasterMat, plasterMat, plasterMat, FACADES[fi % 6], plasterMat]);
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const gable = roofPrism(w, h * 0.34, 0.24, FACADES[(fi + 2) % 6]);
  gable.position.set(0, h, d / 2 - 0.1); g.add(gable);
  const roof = roofPrism(w + 0.9, h * 0.4, d + 0.9, roofM);
  roof.position.y = h - 0.05; g.add(roof);
  const chim = box(0.55, 1.6, 0.55, M.ashlarHouse, w * 0.26, h + h * 0.34, -0.6); g.add(chim);
  g.add(box(0.75, 0.18, 0.75, M.dark, w * 0.26, h + h * 0.34 + 0.85, -0.6));
  return g;
}
function canopyMat(a, b) {
  const c = cnv(256, 160), x = c.getContext("2d");
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(i * 32, 0, 32, 160); }
  seed = 601; mottle(x, ["#000000", "#ffffff"], 60, 256, 160, 0.07, 40);
  x.fillStyle = "rgba(60,40,20,.35)";
  for (let i = 0; i < 8; i++) x.fillRect(i * 32, 0, 3, 160);
  return new THREE.MeshLambertMaterial({ map: tex(c), side: THREE.DoubleSide });
}
function produceCanvas(kind, seedN) {
  seed = seedN;
  const c = cnv(512, 256), x = c.getContext("2d");
  x.fillStyle = "#5d4127"; x.fillRect(0, 0, 512, 256);
  const piles = {
    buah: [["#c83a2c", "#e86a4e"], ["#e89a2e", "#f8c95c"], ["#7d9a3a", "#a8c05c"], ["#6e3a5e", "#9a5a7d"]],
    sayur: [["#4e7d3a", "#6e9a4e"], ["#e87a2e", "#f8a95c"], ["#d8c8a0", "#f0e4c0"], ["#8a2e2e", "#b84a3a"]],
    bunga: [["#e86a8a", "#f8a0b8"], ["#e8c03a", "#f8dc7a"], ["#c83a34", "#e87a6a"], ["#e8e4f0", "#ffffff"]],
  };
  for (let b = 0; b < 4; b++) {
    const bx = b * 128;
    x.fillStyle = "#7a5a36"; x.fillRect(bx + 5, 8, 118, 240);
    x.strokeStyle = "#4a3421"; x.lineWidth = 6; x.strokeRect(bx + 5, 8, 118, 240);
    if (piles[kind]) {
      for (let i = 0; i < 95; i++) {
        const px = bx + 16 + rnd() * 96, py = 20 + rnd() * 216, r = 10 + rnd() * 8;
        const g = x.createRadialGradient(px - 4, py - 5, 2, px, py, r + 3);
        g.addColorStop(0, piles[kind][b][1]); g.addColorStop(1, piles[kind][b][0]);
        x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
        if (kind !== "bunga" && rnd() < 0.4) { x.strokeStyle = "#4e6e42"; x.lineWidth = 3;
          x.beginPath(); x.moveTo(px, py - r); x.quadraticCurveTo(px + 7, py - r - 9, px + 13, py - r - 4); x.stroke(); }
      }
    } else if (kind === "roti") {
      for (let i = 0; i < 26; i++) {
        const px = bx + 24 + rnd() * 80, py = 30 + rnd() * 196;
        x.save(); x.translate(px, py); x.rotate((rnd() - 0.5) * 1.2);
        const g = x.createLinearGradient(0, -17, 0, 17);
        g.addColorStop(0, "#e8bc74"); g.addColorStop(1, "#a8732e");
        x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 40, 17, 0, 0, 7); x.fill();
        x.strokeStyle = "#7d5420"; x.lineWidth = 3; x.stroke();
        for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(k * 14 - 5, -10); x.lineTo(k * 14 + 5, 7); x.stroke(); }
        x.restore();
      }
    } else if (kind === "tembikar") {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
        const px = bx + 28 + i * 38, py = 44 + r * 80;
        const col = ["#a85a34", "#2f6e6a", "#c8a05c", "#6e3a4e"][(b + r + i) % 4];
        x.fillStyle = col; x.beginPath();
        x.moveTo(px - 9, py - 32); x.lineTo(px + 9, py - 32);
        x.quadraticCurveTo(px + 26, py - 6, px + 18, py + 26);
        x.quadraticCurveTo(px, py + 38, px - 18, py + 26);
        x.quadraticCurveTo(px - 26, py - 6, px - 9, py - 32); x.closePath(); x.fill();
        x.strokeStyle = "rgba(40,26,16,.7)"; x.lineWidth = 3; x.stroke();
        x.strokeStyle = "rgba(248,230,190,.85)"; x.lineWidth = 4;
        x.beginPath(); x.moveTo(px - 19, py + 2); x.quadraticCurveTo(px, py + 10, px + 19, py + 2); x.stroke();
        x.fillStyle = "rgba(255,255,255,.4)"; x.beginPath(); x.ellipse(px - 9, py - 6, 5, 16, 0.2, 0, 7); x.fill();
      }
    } else {                                              // gulungan kain
      const cols = ["#6e1f30", "#2f4e6e", "#c89a3c", "#3d6e5a", "#7d3a5e", "#c85a34"];
      for (let i = 0; i < 7; i++) {
        x.fillStyle = cols[(b * 2 + i) % 6]; x.fillRect(bx + 14, 18 + i * 33, 100, 28);
        x.fillStyle = "rgba(255,240,200,.75)";
        for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(bx + 26 + k * 17, 32 + i * 33, 4, 0, 7); x.fill(); }
        x.strokeStyle = "rgba(30,20,12,.6)"; x.lineWidth = 3; x.strokeRect(bx + 14, 18 + i * 33, 100, 28);
      }
    }
  }
  return c;
}
function barrel(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  const b = cyl(0.34, 0.34, 0.92, M.wood, 0, 0.46, 0, 14); b.scale.set(1.14, 1, 1.14); g.add(b);
  for (const y of [0.14, 0.46, 0.78]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.028, 6, 20), ironMat);
    t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t);
  }
  return g;
}
function crate(x, y, z, s = 1, r = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = r; g.scale.setScalar(s);
  g.add(box(0.86, 0.62, 0.86, M.wood, 0, 0.31, 0));
  for (const [a, b] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]])
    g.add(box(0.1, 0.68, 0.1, M.woodDark, a, 0.34, b));
  g.add(box(0.94, 0.1, 0.94, M.woodDark, 0, 0.64, 0));
  return g;
}
const STALL_KINDS = ["buah", "roti", "tembikar", "kain", "sayur", "bunga"];
const produceMats = STALL_KINDS.map((k, i) => new THREE.MeshLambertMaterial({ map: tex(produceCanvas(k, 700 + i * 13)) }));
const canopyMats = [["#a83a2c", "#f0e2c4"], ["#2f5d6e", "#f0e2c4"], ["#c89a3c", "#6e1f30"],
  ["#3d6e5a", "#f0e2c4"], ["#7d3a5e", "#e8d8b4"], ["#c85a34", "#f0e2c4"]].map(([a, b]) => canopyMat(a, b));
function stall(x, z, rot, i) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
  for (const [a, b] of [[-1.7, -0.8], [1.7, -0.8], [-1.7, 0.9], [1.7, 0.9]])
    g.add(cyl(0.07, 0.09, 3.3, M.woodDark, a, 1.65, b, 8));
  g.add(box(3.7, 0.16, 1.9, M.wood, 0, 1.12, 0.05));
  g.add(box(3.7, 1.05, 0.14, M.woodDark, 0, 0.56, 0.95));
  g.add(box(0.14, 1.05, 1.8, M.woodDark, -1.78, 0.56, 0.05));
  g.add(box(0.14, 1.05, 1.8, M.woodDark, 1.78, 0.56, 0.05));
  const dag = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 1.75), produceMats[i % 6]);
  dag.rotation.x = -Math.PI / 2 + 0.34; dag.position.set(0, 1.42, 0.08);
  dag.receiveShadow = true; g.add(dag);
  const can = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 2.7), canopyMats[i % 6]);
  can.position.set(0, 3.42, 0); can.rotation.x = 0.24; can.castShadow = true; g.add(can);
  const val = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.42), canopyMats[i % 6]);
  val.position.set(0, 2.94, 1.32); g.add(val);
  g.add(barrel(-2.25, 0.7), barrel(2.3, 0.4, 0.9));
  g.add(crate(2.25, 0, 1.25, 1, 0.3), crate(-2.2, 0, 1.35, 0.9, -0.2), crate(2.25, 0.66, 1.25, 0.82, 0.7));
  for (let k = 0; k < 5; k++) {                           // lentera gantung kios
    const l = box(0.2, 0.3, 0.2, lanternMat, -1.7 + k * 0.85, 2.62, 1.3); g.add(l);
    g.add(cyl(0.02, 0.02, 0.3, ironMat, -1.7 + k * 0.85, 2.9, 1.3, 5));
  }
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 9), M.burlap);
  sack.position.set(-1.5, 0.36, 1.5); sack.scale.set(1, 0.82, 1); sack.castShadow = true; g.add(sack);
  return g;
}
function cart(x, z, rot) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
  g.add(box(2.6, 0.18, 1.5, M.wood, 0, 1.05, 0));
  for (const s of [-1, 1]) {
    g.add(box(2.6, 0.7, 0.1, M.wood, 0, 1.45, s * 0.72));
    const w = new THREE.Group(); w.position.set(-0.2, 0.85, s * 0.86);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.09, 8, 24), M.woodDark);
    rim.castShadow = true; w.add(rim);
    for (let i = 0; i < 6; i++) {
      const sp = cyl(0.045, 0.045, 1.56, M.wood, 0, 0, 0, 6); sp.rotation.z = i * Math.PI / 6; w.add(sp);
    }
    w.add(cyl(0.17, 0.17, 0.2, ironMat, 0, 0, 0, 10)).children;
    w.children[w.children.length - 1].rotation.x = Math.PI / 2;
    g.add(w);
    g.add(beam([1.2, 1.0, s * 0.55], [2.7, 0.25, s * 0.4], 0.06));
  }
  seed = 809;
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.34 + rnd() * 0.14, 12, 9),
      i % 3 ? M.burlap : new THREE.MeshLambertMaterial({ color: 0xc87a2e }));
    p.position.set(-1 + (i % 3) * 0.95, 1.62 + (i > 5 ? 0.5 : 0), -0.38 + ((i / 3) | 0) * 0.4);
    p.scale.y = 0.8; p.castShadow = true; g.add(p);
  }
  return g;
}
const FLAG_COLS = [0xa83a2c, 0xc89a3c, 0x2f5d6e, 0x3d6e5a, 0xe8d8b4, 0x7d3a5e, 0xc85a34];
const flagMats = FLAG_COLS.map((c) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
const flagGeo = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.lineTo(0, -0.78); s.closePath();
  return new THREE.ShapeGeometry(s);
})();
const bunting = [];
function buntingString(a, b, sag = 1.2, parent) {
  const A = V3(a), B = V3(b), n = Math.max(8, Math.round(A.distanceTo(B) / 0.85));
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    const q = A.clone().lerp(B, p); q.y -= Math.sin(p * Math.PI) * sag;
    if (prev) parent.add(beam(prev.toArray(), q.toArray(), 0.018, M.dark));
    prev = q;
    if (i > 0 && i < n) {
      const f = new THREE.Mesh(flagGeo, flagMats[i % 7]);
      f.position.copy(q);
      f.rotation.y = Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2;
      f.userData = { base: f.rotation.y, k: i * 1.7 + a[0] };
      parent.add(f); bunting.push(f);
    }
  }
}
const glowTex = (() => {
  const c = cnv(128, 128), x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, "rgba(255,230,170,.95)"); g.addColorStop(0.4, "rgba(248,190,100,.45)");
  g.addColorStop(1, "rgba(248,170,80,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c);
})();
const glows = [];
function glow(parent, x, y, z, s = 2.2) {
  const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true,
    opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  o.position.set(x, y, z); o.scale.setScalar(s); parent.add(o); glows.push(o); return o;
}
function lampPost(x, z, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
  g.add(cyl(0.3, 0.42, 0.7, ironMat, 0, 0.35, 0, 10));
  g.add(cyl(0.06, 0.09, 4.6, ironMat, 0, 2.6, 0, 8));
  g.add(beam([0, 4.85, 0], [1.1, 5.15, 0], 0.05, ironMat));
  g.add(beam([0, 4.1, 0], [0.85, 5.02, 0], 0.035, ironMat));
  g.add(box(0.46, 0.66, 0.46, lanternMat, 1.1, 4.62, 0));
  g.add(cyl(0.02, 0.42, 0.4, ironMat, 1.1, 5.15, 0, 4));
  glow(g, 1.1, 4.62, 0, 3.2);
  return g;
}

// ---------- kota: alun-alun, rumah, kios, menara ----------
const kota = new THREE.Group(); scene.add(kota);
{
  seed = 911;
  const c = cnv(1024, 1024), x = c.getContext("2d");
  x.drawImage(cobbleCanvas, 0, 0, 512, 512); x.drawImage(cobbleCanvas, 512, 0, 512, 512);
  x.drawImage(cobbleCanvas, 0, 512, 512, 512); x.drawImage(cobbleCanvas, 512, 512, 512, 512);
  x.strokeStyle = "rgba(90,72,50,.85)"; x.lineWidth = 10;
  for (const r of [120, 230, 360, 500]) { x.beginPath(); x.arc(512, 512, r, 0, 7); x.stroke(); }
  x.strokeStyle = "rgba(120,60,44,.8)"; x.lineWidth = 22;
  x.beginPath(); x.arc(512, 512, 168, 0, 7); x.stroke();
  for (let i = 0; i < 16; i++) {
    x.strokeStyle = "rgba(90,72,50,.7)"; x.lineWidth = 8;
    x.beginPath(); x.moveTo(512 + Math.cos(i * Math.PI / 8) * 120, 512 + Math.sin(i * Math.PI / 8) * 120);
    x.lineTo(512 + Math.cos(i * Math.PI / 8) * 520, 512 + Math.sin(i * Math.PI / 8) * 520); x.stroke();
  }
  mottle(x, ["#6e5a3e", "#e2d0a8"], 200, 1024, 1024, 0.1, 90);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(19, 48), new THREE.MeshLambertMaterial({ map: tex(c) }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.02, -1); plaza.receiveShadow = true; kota.add(plaza);
  const tanah = new THREE.Mesh(new THREE.PlaneGeometry(190, 150),
    new THREE.MeshLambertMaterial({ map: rep(cobbleCanvas, 16, 13) }));
  tanah.rotation.x = -Math.PI / 2; tanah.position.y = -0.03; tanah.receiveShadow = true; kota.add(tanah);
  const rumput = new THREE.Mesh(new THREE.PlaneGeometry(320, 90), M.grass);
  rumput.rotation.x = -Math.PI / 2; rumput.position.set(0, -0.08, -78); kota.add(rumput);
  for (let i = 0; i < 7; i++) {                            // bukit jauh painterly
    const h = new THREE.Mesh(new THREE.SphereGeometry(26 + i * 4, 20, 12),
      new THREE.MeshLambertMaterial({ color: [0x5d7268, 0x4e6470, 0x687a62][i % 3] }));
    h.position.set(-95 + i * 32, -14 - (i % 3) * 3, -105 - (i % 2) * 22); h.scale.y = 0.62; kota.add(h);
  }
}
// deretan rumah mengelilingi alun-alun + atap kota jauh
{
  const rows = [
    [-9.5, -19, 7, 10.5, 0.06], [-17, -18, 7.5, 9, 0.14], [-25, -16, 8, 11, 0.24],
    [9.5, -19, 7, 11.5, -0.06], [17, -18, 7.5, 9.5, -0.14], [25, -16, 8, 10, -0.24],
    [-19, -8, 7, 10, Math.PI / 2 - 0.12], [-20, 0, 7.5, 11, Math.PI / 2],
    [-20, 8, 7, 9.5, Math.PI / 2 + 0.1], [-19, 16, 7.5, 10.5, Math.PI / 2 + 0.3],
    [19, -8, 7, 11, -Math.PI / 2 + 0.12], [20, 0, 7.5, 9.5, -Math.PI / 2],
    [20, 8, 7, 10.5, -Math.PI / 2 - 0.1], [19, 16, 7.5, 9, -Math.PI / 2 - 0.3],
    [-13, 24, 8, 10, Math.PI - 0.3], [13, 24, 8, 11, Math.PI + 0.3],
  ];
  rows.forEach(([x, z, w, h, r], i) => kota.add(house(x, z, w, h, r, i, i % 4 === 3 ? slateMat : M.roof)));
  seed = 977;
  for (let i = 0; i < 30; i++) {                           // kota jauh berlapis
    const a = -1.25 + i * 0.088, d = 46 + rnd() * 22;
    const hx = Math.sin(a) * d, hz = -Math.cos(a) * d + 4;
    if (Math.abs(hx) < 9 && hz > -52) continue;
    kota.add(house(hx, hz, 6 + rnd() * 4, 7 + rnd() * 6, -a + (rnd() - 0.5) * 0.4, i + 3, i % 3 ? M.roof : slateMat));
  }
  for (const [x, z] of [[-30, -34], [33, -30], [-44, -14], [46, -10]]) {   // menara gereja jauh
    const g = new THREE.Group(); g.position.set(x, 0, z);
    g.add(box(4, 17, 4, M.ashlarHouse, 0, 8.5, 0));
    g.add(cyl(0.1, 3.1, 8, slateMat, 0, 21, 0, 4));
    g.add(cyl(0.05, 0.05, 2.4, brassMat, 0, 26, 0, 6));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 9), brassMat)).children;
    g.children[g.children.length - 1].position.y = 25.4;
    kota.add(g);
  }
  for (let i = 0; i < 26; i++) {                           // pohon kota
    const a = rnd() * 6.28, d = 27 + rnd() * 30;
    const x = Math.sin(a) * d, z = -Math.abs(Math.cos(a)) * d + 10;
    if (Math.abs(x) < 15 && z > -30) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z);
    g.add(cyl(0.16, 0.3, 3, M.trunk, 0, 1.5, 0, 7));
    for (let k = 0; k < 5; k++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 - k * 0.18, 1), k % 2 ? M.leaf : M.leaf2);
      s.position.set((rnd() - 0.5) * 2.2, 3.6 + k * 0.85, (rnd() - 0.5) * 2.2);
      s.castShadow = true; g.add(s);
    }
    kota.add(g);
  }
}
// kios dua deret, gerobak, sumur, panggung, tiang lentera, bendera
const stallList = [];
{
  let i = 0;
  for (const z of [-11.5, -6, -0.5, 5, 10.5]) {
    const a = stall(-8.6, z, Math.PI / 2, i++); kota.add(a); stallList.push(a);
    const b = stall(8.6, z + 1.4, -Math.PI / 2, i++); kota.add(b); stallList.push(b);
  }
  kota.add(stall(-12.5, -14.5, 0.5, 3), stall(12.5, -14, -0.5, 5));
  kota.add(cart(-6.4, 13.5, 0.7), cart(11.5, 12, -2.2), cart(-13, -3, 1.8));
  const sumur = new THREE.Group(); sumur.position.set(-5.6, 0, -12.5);
  sumur.add(cyl(1.5, 1.65, 1.15, M.ashlarHouse, 0, 0.57, 0, 18));
  sumur.add(cyl(1.28, 1.28, 0.1, new THREE.MeshPhongMaterial({ color: 0x2f5d6e, shininess: 220, specular: 0xd8f0f4 }), 0, 1.05, 0, 18));
  for (const s of [-1, 1]) sumur.add(cyl(0.09, 0.11, 3.4, M.woodDark, s * 1.35, 1.7, 0, 8));
  const atapS = roofPrism(3.6, 1.1, 2.6, M.roof); atapS.position.y = 3.35; sumur.add(atapS);
  sumur.add(beam([-1.35, 2.9, 0], [1.35, 2.9, 0], 0.11, M.wood));
  sumur.add(beam([0, 2.9, 0], [0, 1.7, 0], 0.025, M.rope));
  sumur.add(cyl(0.3, 0.24, 0.44, M.wood, 0, 1.45, 0, 12));
  kota.add(sumur);
  const panggung = new THREE.Group(); panggung.position.set(12.8, 0, -8.5); panggung.rotation.y = -0.7;
  panggung.add(box(6, 1.1, 4, M.wood, 0, 0.55, 0));
  panggung.add(box(6.3, 0.16, 4.3, M.woodDark, 0, 1.16, 0));
  for (const [a, b] of [[-2.8, -1.8], [2.8, -1.8], [-2.8, 1.8], [2.8, 1.8]])
    panggung.add(cyl(0.09, 0.11, 5.2, M.woodDark, a, 2.6, b, 8));
  const atapP = roofPrism(7, 1.7, 5, canopyMats[0]); atapP.position.y = 5.1; panggung.add(atapP);
  const tirai = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.6),
    new THREE.MeshLambertMaterial({ color: 0x6e1f30, side: THREE.DoubleSide }));
  tirai.position.set(0, 3.1, -1.85); panggung.add(tirai);
  for (let k = 0; k < 7; k++) panggung.add(box(0.22, 0.32, 0.22, lanternMat, -2.7 + k * 0.9, 4.7, 1.9));
  glow(panggung, 0, 4.4, 2.2, 6);
  kota.add(panggung);
  kota.add(lampPost(-5.5, -7, 0.6), lampPost(5.5, -7, 2.4), lampPost(-6, 2, 0.2),
    lampPost(6, 3, 2.9), lampPost(-5.5, 11, 0.8), lampPost(5.5, 12, 2.2),
    lampPost(-12, -12, 0.5), lampPost(12, -12.5, 2.6));
  for (const z of [-10, -3.5, 3, 9.5]) {
    buntingString([-8.4, 7.6, z], [0, 8.6, z - 1], 1.1, kota);
    buntingString([0, 8.6, z - 1], [8.4, 7.6, z], 1.1, kota);
  }
  buntingString([-4.7, 8.6, -14.2], [-13, 9.5, -6], 1.2, kota);
  buntingString([4.7, 8.6, -14.2], [13, 9.5, -6], 1.2, kota);
  buntingString([-8.4, 7.6, 15], [8.4, 7.6, 15], 1.5, kota);
  for (const [x, z] of [[-8.4, -10], [8.4, -10], [-8.4, 3], [8.4, 3], [-8.4, 15], [8.4, 15]]) {
    kota.add(cyl(0.07, 0.1, 8.2, M.woodDark, x, 4.1, z, 8));
    const f = new THREE.Mesh(flagGeo, flagMats[(x > 0 ? 1 : 0)]);
    f.position.set(x, 8.6, z); f.scale.set(2.2, 2.6, 1); kota.add(f); bunting.push(f);
    f.userData = { base: 0.4, k: x + z };
  }
  seed = 1013;
  for (let i = 0; i < 42; i++) {                           // tong/peti pengisi tepi
    const s = i % 2 ? -1 : 1, z = -14 + rnd() * 30, x = s * (10.6 + rnd() * 3.4);
    kota.add(i % 3 ? barrel(x, z, 0.85 + rnd() * 0.35) : crate(x, 0, z, 0.9 + rnd() * 0.4, rnd() * 3));
  }
}


const crowd = new THREE.Group(); kota.add(crowd);
const crowdMembers = [];
{
  const whos = ["warga1", "warga2", "warga3", "warga4", "warga5", "warga6", "warga7", "warga8", "pekerja", "anak"];
  const variants = [];
  for (let i = 0; i < 30; i++) {
    const c = cnv(500, 667), x = c.getContext("2d");
    const big = cnv(800, 1067);
    const exprs = ["kaget", "cemas", "penasaran", "tenang", "cemas", "kaget", "sinis", "tertawa"];
    const traits = [{}, { stubble: true }, { jenggot: "#3a2a1a" }, { kacamata: "#33302a" },
      { janggut: "#4a3421" }, { bw: 1.14 }, { bw: 0.9 }, { kumis: true }, { rambut: "#9a958c" }, {}];
    const tools = [null, "keranjang", null, "kendi", null, "roti", null, "kain", null, "lentera"];
    drawChar(big.getContext("2d"), whos[i % 10], {
      expr: exprs[i % 8], lean: ((i * 37) % 5 - 2) * 0.16, headTilt: ((i * 53) % 5 - 2) * 0.08,
      turn: ((i * 29) % 7 - 3) * 0.27, trait: traits[(i * 3 + 1) % 10],
      look: [((i * 29) % 5 - 2) * 0.35, -10 + (i % 4) * 6], sweat: i % 9 === 2,
      armR: i % 4 === 0 ? [570, 430] : i % 4 === 1 ? [470, 650] : undefined,
      armL: i % 5 === 0 ? [90, 470] : undefined,
      tool: tools[i % 10] || undefined,
      feetL: [252 - (i % 3) * 22, 1046], feetR: [392 + (i % 4) * 16, 1046],
    });
    x.drawImage(big, 0, 0, 500, 667);
    variants.push({ t: tex(c), s: PEOPLE[whos[i % 10]].scale });
  }
  seed = 1511;
  const pos = [];
  const gerombol = [[-4.2, 5.5], [4.4, 6.5], [-5.2, -1.5], [5.4, -0.5], [0.5, 12.5], [-3.4, -9.5],
    [4.2, -9.8], [-1.5, 8.5], [2.2, 3.2], [-6.5, 11], [7, 12], [0, -12.5], [-12.5, 2], [12.5, 3],
    [-11, -8], [11.5, -9], [3.5, 15.5], [-4, 15]];
  for (let i = 0; i < 620; i++) {
    const [cx, cz] = gerombol[(rnd() * gerombol.length) | 0];
    const jx = cx + (rnd() + rnd() - 1) * 3.4, jz = cz + (rnd() + rnd() - 1) * 3.0;
    if (Math.abs(jx) > 6.4 && Math.abs(jx) < 10.6 && jz > -14 && jz < 13.5) continue;  // deret kios
    if (Math.hypot(jx - 1.15, jz + 4.5) < 3.0) continue;                               // sarang utama
    if (Math.hypot(jx + 5.6, jz + 12.5) < 2.4) continue;
    if (jz < -13.2 && Math.abs(jx) < 6.4) continue;                                    // gerbang
    if (pos.some(([px, pz]) => Math.hypot(px - jx, pz - jz) < 0.66)) continue;
    pos.push([jx, jz]);
  }
  pos.forEach(([x, z], i) => {
    const v = variants[i % 30];
    const o = new THREE.Mesh(new THREE.PlaneGeometry(2.437, 3.25),
      new THREE.MeshBasicMaterial({ map: v.t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    o.geometry.translate(0, 1.6, 0);
    o.scale.setScalar(v.s * (0.94 + (i % 5) * 0.03));
    o.position.set(x, 0, z); o.add(bayanganKontak(0.95));
    o.userData = { x, z, k: i * 1.618 };
    crowd.add(o); crowdMembers.push(o);
  });
}
// mode: penuh | minggir (lingkaran kosong di bandul) | pagi (sedikit) | sembunyi
function setCrowd(mode, t = 0, semangat = 0, hindari = []) {
  crowd.visible = mode !== "sembunyi";
  if (!crowd.visible) return;
  for (const o of crowdMembers) {
    const { x, z, k } = o.userData;
    o.visible = mode !== "pagi" || (k % 5.3) < 1.1;
    let px = x, pz = z;
    const d = Math.hypot(x, z + 3.2);
    if (mode === "minggir" && d < 4.6) {
      const f = 4.6 / Math.max(0.4, d);
      px = x * f; pz = -3.2 + (z + 3.2) * f;
    }
    if (hindari.some(([hx, hz, r]) => Math.hypot(px - hx, pz - hz) < r)) o.visible = false;
    o.position.set(px, Math.abs(Math.sin(t * (2 + semangat * 5) + k)) * (0.03 + semangat * 0.17), pz);
  }
}


function mood(kind) {
  const sky = kind === "dalam" ? "siang" : kind;
  Object.entries(skies).forEach(([k, o]) => { o.visible = k === sky; });
  moon.visible = false;
  sunDisc.visible = kind !== "dalam";
  clouds.forEach((c) => { c.visible = kind !== "dalam"; c.material.opacity = kind === "sore" ? 0.75 : 0.92; });
  sun.castShadow = true; warm.intensity = 0;
  glows.forEach((g) => { g.material.opacity = kind === "sore" ? 0.95 : kind === "dalam" ? 0.6 : kind === "pagi" ? 0.3 : 0; });
  lanternMat.emissive.setHex(kind === "sore" || kind === "dalam" ? 0xcc7a1e : 0x664410);
  if (kind === "dalam") {
    sun.color.set(0xffd9a0); sun.intensity = 1.55; sun.position.set(-16, 18, 6);
    hemi.color.set(0x8a7a68); hemi.groundColor.set(0x3d2f22); hemi.intensity = 0.72;
    scene.fog.color.set(0x2c2118); scene.fog.near = 30; scene.fog.far = 90;
    warm.color.set(0xffb877); warm.intensity = 55; warm.position.set(0, 9, 5);
    sun.target.position.set(0, 5, -2);
  } else if (kind === "sore") {
    sun.color.set(0xffa866); sun.intensity = 2.8; sun.position.set(-34, 11, 6);
    hemi.color.set(0x9a8ac0); hemi.groundColor.set(0x7a5a44); hemi.intensity = 0.82;
    scene.fog.color.set(0xd89a72); scene.fog.near = 55; scene.fog.far = 210;
    sunDisc.position.set(-72, 12, -78); sunDisc.material.color.set(0xffc07a); sunDisc.scale.setScalar(2.2);
    warm.color.set(0xffc98a); warm.intensity = 45; warm.position.set(0, 7, 4);
    sun.target.position.set(0, 5, -4);
  } else if (kind === "pagi") {
    sun.color.set(0xffd2a0); sun.intensity = 2.7; sun.position.set(34, 13, 10);
    hemi.color.set(0xb8cce0); hemi.groundColor.set(0x8a7a68); hemi.intensity = 0.95;
    scene.fog.color.set(0xccd0c0); scene.fog.near = 45; scene.fog.far = 190;
    sunDisc.position.set(70, 15, -76); sunDisc.material.color.set(0xffe0b0); sunDisc.scale.setScalar(1.5);
    sun.target.position.set(0, 5, -4);
  } else {
    sun.color.set(0xfff0d4); sun.intensity = 2.9; sun.position.set(22, 30, 16);
    hemi.color.set(0xcfe4ff); hemi.groundColor.set(0x9a8a68); hemi.intensity = 0.72;
    scene.fog.color.set(0xc8d8dc); scene.fog.near = 60; scene.fog.far = 230;
    sunDisc.position.set(52, 42, -95); sunDisc.material.color.set(0xfff0c0); sunDisc.scale.setScalar(1);
    sun.target.position.set(0, 5, -4);
  }
  sunDisc.lookAt(0, 6, 10);
}
let labelIlustrasi = false;

// ============================================================
// TEMA LEBAH — prototipe still langkah 5 (bukan langkah 6).
// Basis teknis tekstur/kios/rumah/kerumunan dari video-06;
// menara jam dan bandul DIBUANG. Set baru: festival madu
// berlapis, sarang utama, alat pengasap, awan lebah 3D,
// interior sel madu berlorong, hutan ilustrasi, senja.
// ============================================================

// ---------- tekstur tema ----------
function combCanvas(seedN = 2101, r = 47) {
  seed = seedN;
  const c = cnv(1024, 1024), x = c.getContext("2d");
  x.fillStyle = "#6e4514"; x.fillRect(0, 0, 1024, 1024);
  const w = Math.sqrt(3) * r;
  const hex = (cx, cy, rr) => {
    x.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + i * Math.PI / 3;
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath();
  };
  for (let row = -1; row < 1024 / (r * 1.5) + 1; row++)
    for (let col = -1; col < 1024 / w + 1; col++) {
      const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * r * 1.5;
      const kind = rnd();
      hex(cx, cy, r + 2); x.fillStyle = "#8a5c1c"; x.fill();
      hex(cx, cy, r - 3);
      const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.42, 4, cx, cy, r);
      if (kind < 0.52) {          // madu mengkilap
        g.addColorStop(0, "#ffd873"); g.addColorStop(0.45, "#e8a51e"); g.addColorStop(1, "#9a5f08");
      } else if (kind < 0.76) {   // sel tertutup lilin pucat
        g.addColorStop(0, "#f4dc9e"); g.addColorStop(0.6, "#dfba72"); g.addColorStop(1, "#b8893e");
      } else if (kind < 0.92) {   // sel dalam gelap
        g.addColorStop(0, "#7a521a"); g.addColorStop(0.55, "#4e320c"); g.addColorStop(1, "#2c1c06");
      } else {                    // madu tua kemerahan
        g.addColorStop(0, "#f0b84e"); g.addColorStop(0.5, "#c87a16"); g.addColorStop(1, "#7d4a0a");
      }
      x.fillStyle = g; x.fill();
      x.strokeStyle = "rgba(70,44,10,.85)"; x.lineWidth = 3.4; x.stroke();
      hex(cx, cy - 3, r - 9);     // bibir lilin terang di atas
      x.strokeStyle = "rgba(255,232,170,.55)"; x.lineWidth = 4;
      x.beginPath();
      x.arc(cx, cy, r - 8, Math.PI * 1.08, Math.PI * 1.72); x.stroke();
      if (kind < 0.52) {          // kilau madu
        x.fillStyle = "rgba(255,250,220,.9)";
        x.beginPath(); x.ellipse(cx - r * 0.34, cy - r * 0.4, r * 0.2, r * 0.09, -0.6, 0, 7); x.fill();
        x.fillStyle = "rgba(255,220,140,.5)";
        x.beginPath(); x.ellipse(cx + r * 0.2, cy + r * 0.42, r * 0.34, r * 0.12, -0.2, 0, 7); x.fill();
      } else if (kind >= 0.76 && kind < 0.84) {  // larva putih melengkung
        x.strokeStyle = "#f6ecd4"; x.lineWidth = r * 0.24; x.lineCap = "round";
        x.beginPath(); x.arc(cx, cy + r * 0.08, r * 0.4, Math.PI * 0.15, Math.PI * 0.95); x.stroke();
        x.strokeStyle = "rgba(190,165,120,.8)"; x.lineWidth = 3;
        for (let i = 0; i < 5; i++) {
          const a = Math.PI * (0.25 + i * 0.15);
          x.beginPath();
          x.moveTo(cx + Math.cos(a) * r * 0.26, cy + r * 0.08 + Math.sin(a) * r * 0.26);
          x.lineTo(cx + Math.cos(a) * r * 0.54, cy + r * 0.08 + Math.sin(a) * r * 0.54); x.stroke();
        }
      }
    }
  mottle(x, ["#5d3c0e", "#ffdf94"], 90, 1024, 1024, 0.1, 120);
  return c;
}
const combTexA = rep(combCanvas(2101, 47), 1, 1);
const combMat = new THREE.MeshPhongMaterial({ map: combTexA, shininess: 55, specular: 0x8a6a30 });
const combMatB = new THREE.MeshPhongMaterial({ map: rep(combCanvas(2203, 58), 1, 1), shininess: 65, specular: 0x9a7a38 });
const skepMat = (() => {
  seed = 2309;
  const c = cnv(512, 512), x = c.getContext("2d");
  x.fillStyle = "#c8a05e"; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 15; i++) {               // lilitan jerami sarang skep
    const y = i * 36;
    const g = x.createLinearGradient(0, y, 0, y + 36);
    g.addColorStop(0, "#e8c884"); g.addColorStop(0.45, "#cfa65f"); g.addColorStop(1, "#8f6d35");
    x.fillStyle = g; x.fillRect(0, y, 512, 36);
    x.strokeStyle = "rgba(90,64,28,.8)"; x.lineWidth = 4;
    x.beginPath(); x.moveTo(0, y + 35); x.lineTo(512, y + 35); x.stroke();
    x.lineWidth = 2.4;
    for (let k = 0; k < 150; k++) {
      x.strokeStyle = rnd() < 0.5 ? "rgba(140,105,52,.55)" : "rgba(246,220,160,.6)";
      const bx = rnd() * 512, by = y + 4 + rnd() * 28;
      x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + 16 + rnd() * 30, by + (rnd() - 0.5) * 6); x.stroke();
    }
    for (let k = 0; k < 9; k++) {              // jahitan tegak
      x.strokeStyle = "#6e4e24"; x.lineWidth = 5;
      const bx = k * 60 + (i % 2) * 30 + 12;
      x.beginPath(); x.moveTo(bx, y - 4); x.lineTo(bx + 7, y + 40); x.stroke();
    }
  }
  return new THREE.MeshLambertMaterial({ map: rep(c, 3, 1.4) });
})();
function clayMat(base, band, seedN) {
  seed = seedN;
  const c = cnv(256, 256), x = c.getContext("2d");
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  mottle(x, ["rgba(255,220,180,.5)", "rgba(70,40,20,.5)"], 70, 256, 256, 0.16, 44);
  x.fillStyle = band; x.fillRect(0, 96, 256, 42);
  x.fillStyle = "rgba(250,230,190,.92)";
  for (let i = 0; i < 8; i++) {                // motif lebah/sel di pita kendi
    const cx = 16 + i * 32, cy = 117;
    x.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      k ? x.lineTo(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13) : x.moveTo(cx + 13, cy);
    }
    x.closePath(); x.strokeStyle = "rgba(250,230,190,.95)"; x.lineWidth = 3.4; x.stroke();
    x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill();
  }
  x.fillStyle = "rgba(60,36,18,.65)"; x.fillRect(0, 90, 256, 5); x.fillRect(0, 140, 256, 5);
  x.fillStyle = "rgba(255,235,200,.5)"; x.fillRect(0, 62, 256, 6); x.fillRect(0, 176, 256, 6);
  speckle(x, 260, 256, 256, ["#5d3a20", "#f0d4a8"], 0.3, 2.2);
  return new THREE.MeshPhongMaterial({ map: tex(c), shininess: 42, specular: 0x6e5a44 });
}
const clayMats = [clayMat("#b06a3e", "#5d2f1c", 2401), clayMat("#2f6d6a", "#173f3e", 2411),
  clayMat("#c8a05c", "#7d2e22", 2423), clayMat("#8a4a5e", "#46222f", 2437)];
const honeyMat = new THREE.MeshPhongMaterial({ color: 0xe89a12, shininess: 240, specular: 0xfff0c0, emissive: 0x4a2c02 });
const honeyDark = new THREE.MeshPhongMaterial({ color: 0xb87408, shininess: 200, specular: 0xffe0a0, emissive: 0x331e02 });
const waxMat = new THREE.MeshLambertMaterial({ color: 0xdfb264 });
const tealWood = new THREE.MeshLambertMaterial({ map: rep(plankCanvas("#31706e", "#1c4748", "#55908c", 6, 2501)) });
const creamWood = new THREE.MeshLambertMaterial({ map: rep(plankCanvas("#e3d2ac", "#b39c72", "#f4e8c8", 6, 2511)) });
const copperMat = new THREE.MeshPhongMaterial({ color: 0xb46a38, shininess: 150, specular: 0xffd9a8, emissive: 0x2c1406 });

function papanTeks(w, h, baris, bg = "#4a2c16", fg = "#f8e3ae") {
  const c = cnv(768, Math.round(768 * h / w)), x = c.getContext("2d");
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  seed = 2609; mottle(x, ["#6e4a26", "#33200e"], 80, c.width, c.height, 0.2, 60);
  x.strokeStyle = "#d9a441"; x.lineWidth = 10; x.strokeRect(16, 16, c.width - 32, c.height - 32);
  x.strokeStyle = "rgba(248,227,174,.6)"; x.lineWidth = 3; x.strokeRect(36, 36, c.width - 72, c.height - 72);
  x.textAlign = "center"; x.textBaseline = "middle";
  baris.forEach(([t, s, col], i) => {
    x.font = `900 ${s}px Georgia, 'Times New Roman', serif`;
    x.fillStyle = "rgba(20,12,4,.85)";
    x.fillText(t, c.width / 2 + 4, c.height * (i + 0.56) / baris.length + 5);
    x.fillStyle = col || fg;
    x.fillText(t, c.width / 2, c.height * (i + 0.56) / baris.length);
  });
  for (const [cx, cy] of [[58, 58], [c.width - 58, 58], [58, c.height - 58], [c.width - 58, c.height - 58]]) {
    x.fillStyle = "#e8b83e"; x.beginPath(); x.ellipse(cx, cy, 17, 12, 0.4, 0, 7); x.fill();
    x.fillStyle = "#33240e"; x.fillRect(cx - 4, cy - 12, 7, 24);
    x.fillStyle = "rgba(240,248,255,.85)"; x.beginPath(); x.ellipse(cx + 4, cy - 15, 13, 6, -0.5, 0, 7); x.fill();
  }
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12),
    [M.woodDark, M.woodDark, M.woodDark, M.woodDark, new THREE.MeshLambertMaterial({ map: tex(c) }), M.woodDark]);
  o.castShadow = true; return o;
}

// ---------- properti: kendi, skep, sarang, pengasap, bingkai ----------
const kendiGeo = new THREE.LatheGeometry(
  [[0.01, 0], [0.2, 0], [0.3, 0.08], [0.38, 0.3], [0.36, 0.58], [0.24, 0.8], [0.15, 0.9],
   [0.14, 1.02], [0.2, 1.08], [0.2, 1.14], [0.13, 1.14]].map(([r, y]) => new THREE.Vector2(r, y)), 22);
function kendi(s = 1, i = 0, terbuka = false) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  const b = new THREE.Mesh(kendiGeo, clayMats[i % 4]); b.castShadow = true; b.receiveShadow = true; g.add(b);
  for (const sd of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 7, 16, Math.PI), clayMats[i % 4]);
    h.position.set(sd * 0.3, 0.82, 0); h.rotation.z = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
    h.castShadow = true; g.add(h);
  }
  if (terbuka) {
    const m = cyl(0.13, 0.13, 0.04, honeyMat, 0, 1.13, 0, 16); g.add(m);
    const tetes = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), honeyMat);
    tetes.position.set(0.16, 0.92, 0.1); tetes.scale.set(0.7, 2.4, 0.7); g.add(tetes);
  } else {
    g.add(cyl(0.17, 0.14, 0.14, M.burlap, 0, 1.17, 0, 14));
    const tali = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 18), M.rope);
    tali.rotation.x = Math.PI / 2; tali.position.y = 1.1; g.add(tali);
  }
  return g;
}
function toplesMadu(s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  g.add(cyl(0.17, 0.19, 0.44, honeyMat, 0, 0.22, 0, 16));
  g.add(cyl(0.19, 0.19, 0.09, M.woodDark, 0, 0.49, 0, 16));
  g.add(box(0.2, 0.16, 0.02, creamWood, 0, 0.24, 0.185));
  return g;
}
const skepGeo = new THREE.LatheGeometry(
  [[0.01, 1.18], [0.22, 1.14], [0.44, 1.0], [0.6, 0.78], [0.68, 0.5], [0.7, 0.22], [0.68, 0.02], [0.6, 0]]
    .map(([r, y]) => new THREE.Vector2(r, y)), 24);
function skep(s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  const b = new THREE.Mesh(skepGeo, skepMat); b.castShadow = true; b.receiveShadow = true; g.add(b);
  const pintu = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16),
    new THREE.MeshBasicMaterial({ color: 0x241608 }));
  pintu.position.set(0, 0.2, 0.7); pintu.scale.y = 0.72; g.add(pintu);
  const simpul = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 7, 16), M.rope);
  simpul.position.y = 1.2; simpul.rotation.x = 0.4; g.add(simpul);
  return g;
}
function mejaMadu(x, z, rot, n = 9, seedN = 2701) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
  g.add(box(3.1, 0.14, 1.25, M.wood, 0, 1.02, 0));
  g.add(box(3.3, 0.1, 1.4, new THREE.MeshLambertMaterial({ color: 0x7d2e22 }), 0, 1.13, 0));
  for (const [a, b] of [[-1.4, -0.5], [1.4, -0.5], [-1.4, 0.5], [1.4, 0.5]])
    g.add(box(0.13, 1.05, 0.13, M.woodDark, a, 0.52, b));
  g.add(box(2.9, 0.1, 1.0, M.woodDark, 0, 0.32, 0));
  seed = seedN;
  for (let i = 0; i < n; i++) {
    const k = kendi(0.72 + rnd() * 0.3, i + seedN, i % 4 === 0);
    k.position.set(-1.3 + (i % 5) * 0.64 + (rnd() - 0.5) * 0.14, 1.18, i < 5 ? 0.28 : -0.3);
    k.rotation.y = rnd() * 3; g.add(k);
  }
  for (let i = 0; i < 7; i++) {
    const t = toplesMadu(0.9 + rnd() * 0.3);
    t.position.set(-1.25 + i * 0.42, 1.18, 0.58); g.add(t);
    const k = kendi(0.8, i + 2); k.position.set(-1.2 + i * 0.45, 0.37, 0.1); g.add(k);
  }
  const potong = box(0.85, 0.1, 0.6, combMatB, 1.05, 1.24, 0.42); potong.rotation.y = 0.3; g.add(potong);
  return g;
}

// sarang utama bertingkat di tengah festival
const sarang = new THREE.Group(); sarang.position.set(1.15, 0, -4.5); sarang.rotation.y = 0.17; kota.add(sarang);
let atapSarang, slatAtas;
{
  for (const [a, b] of [[-1.25, -0.85], [1.25, -0.85], [-1.25, 0.85], [1.25, 0.85]])
    sarang.add(box(0.18, 0.78, 0.18, M.woodDark, a, 0.39, b));
  sarang.add(box(3.1, 0.16, 2.3, M.woodDark, 0, 0.82, 0));
  sarang.add(box(2.2, 0.1, 0.85, M.wood, 0, 0.9, 1.45));            // papan pendaratan
  const tingkat = [[tealWood, 1.34], [creamWood, 2.2], [tealWood, 3.06]];
  tingkat.forEach(([m, y], i) => {
    sarang.add(box(2.85, 0.84, 2.1, m, 0, y, 0));
    sarang.add(box(3.0, 0.11, 2.25, M.woodDark, 0, y + 0.45, 0));
    sarang.add(box(1.05, 0.13, 0.07, M.dark, 0, y + 0.18, 1.07));   // pegangan
    for (const sd of [-1, 1]) {
      sarang.add(box(0.14, 0.88, 0.14, M.woodDark, sd * 1.42, y, 1.05));
      sarang.add(box(0.07, 0.13, 0.8, M.dark, sd * 1.45, y + 0.18, 0));
    }
    if (i === 1) {                                                    // lambang lebah emas
      const med = cyl(0.34, 0.34, 0.07, brassMat, 0, y - 0.08, 1.09, 6);
      med.rotation.x = Math.PI / 2; sarang.add(med);
      const inti = cyl(0.24, 0.24, 0.09, honeyMat, 0, y - 0.08, 1.1, 6);
      inti.rotation.x = Math.PI / 2; sarang.add(inti);
    }
  });
  sarang.add(box(1.7, 0.2, 0.1, new THREE.MeshBasicMaterial({ color: 0x1c1006 }), 0, 1.0, 1.08)); // pintu
  for (let i = 0; i < 9; i++) sarang.add(box(0.07, 0.24, 0.12, M.woodDark, -0.8 + i * 0.2, 1.0, 1.1));
  slatAtas = new THREE.Group(); sarang.add(slatAtas);
  for (let i = 0; i < 8; i++) {
    slatAtas.add(box(0.2, 0.09, 1.95, M.wood, -1.22 + i * 0.35, 3.56, 0));
    const isi = box(0.13, 0.06, 1.8, combMatB, -1.05 + i * 0.35, 3.52, 0);
    if (i < 7) slatAtas.add(isi);
  }
  atapSarang = new THREE.Group(); sarang.add(atapSarang);
  const genteng = roofPrism(3.5, 1.15, 2.7, M.roof); genteng.position.y = 0.12; atapSarang.add(genteng);
  atapSarang.add(box(3.35, 0.18, 2.55, M.woodDark, 0, 0.06, 0));
  const bubungan = cyl(0.09, 0.09, 2.8, M.woodDark, 0, 1.3, 0, 8);
  bubungan.rotation.x = Math.PI / 2; atapSarang.add(bubungan);
  const mini = skep(0.42); mini.position.set(0, 1.32, 0.9); atapSarang.add(mini);
  for (const sd of [-1, 1]) atapSarang.add(box(0.12, 0.5, 0.12, brassDark, sd * 1.55, -0.05, 1.15));
}
function setAtap(mode) {
  slatAtas.visible = mode !== "tutup";
  if (mode === "tutup") { atapSarang.position.set(0, 3.58, 0); atapSarang.rotation.set(0, 0, 0); }
  else if (mode === "angkat") { atapSarang.position.set(-0.55, 4.02, 0.3); atapSarang.rotation.set(0.08, 0.08, 0.20); }
  else if (mode === "turun") { atapSarang.position.set(-0.2, 3.84, 0.12); atapSarang.rotation.set(0.04, 0, 0.08); }
  else { atapSarang.position.set(2.55, 0.55, 1.15); atapSarang.rotation.set(-0.5, 0.5, 0.12); } // bersandar di peti
}

// alat pengasap tembaga + ububan kulit
const pengasap = new THREE.Group(); scene.add(pengasap);
{
  pengasap.add(cyl(0.27, 0.3, 0.66, copperMat, 0, 0.36, 0, 22));
  pengasap.add(cyl(0.31, 0.33, 0.08, brassDark, 0, 0.05, 0, 22));
  for (const y of [0.16, 0.62]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.028, 7, 24), brassDark);
    t.rotation.x = Math.PI / 2; t.position.y = y; pengasap.add(t);
  }
  pengasap.add(cyl(0.07, 0.28, 0.46, copperMat, 0, 0.9, 0, 22));     // corong
  pengasap.add(cyl(0.09, 0.09, 0.1, brassDark, 0, 1.15, 0, 16));
  const mulut = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16),
    new THREE.MeshBasicMaterial({ color: 0x2c1406 }));
  mulut.rotation.x = -Math.PI / 2; mulut.position.y = 1.205; pengasap.add(mulut);
  for (let i = 0; i < 12; i++) {                                      // lubang udara + paku keling
    const a = i * Math.PI / 6;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), brassMat);
    p.position.set(Math.cos(a) * 0.295, 0.62, Math.sin(a) * 0.295); pengasap.add(p);
  }
  const kulit = new THREE.MeshLambertMaterial({ color: 0x7d3a2a });
  const ubub = new THREE.Group(); ubub.position.set(-0.52, 0.42, 0); ubub.rotation.z = 0.16; pengasap.add(ubub);
  pengasap.userData.ubub = ubub;
  ubub.add(box(0.1, 0.78, 0.58, M.wood, -0.14, 0, 0));
  ubub.add(box(0.1, 0.78, 0.58, M.wood, 0.14, 0, 0));
  for (let i = 0; i < 6; i++) ubub.add(box(0.24, 0.09, 0.52, kulit, 0, -0.32 + i * 0.13, 0));
  ubub.add(cyl(0.16, 0.16, 0.05, brassMat, -0.2, 0, 0, 6)).children;
  ubub.children[ubub.children.length - 1].rotation.z = Math.PI / 2;
  pengasap.add(beam([-0.3, 0.72, 0], [-0.62, 0.95, 0], 0.035, M.woodDark));
  pengasap.add(beam([-0.62, 0.95, -0.2], [-0.62, 0.95, 0.2], 0.045, M.woodDark));
  pengasap.add(beam([0.26, 0.6, 0], [0.48, 0.86, 0], 0.03, ironMat));
  pengasap.add(beam([0.48, 0.86, -0.16], [0.48, 0.86, 0.16], 0.04, M.woodDark));
}
function bingkaiMadu(w = 2.7, h = 1.85, mat = combMatB) {
  const g = new THREE.Group();
  const isi = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.13),
    [waxMat, waxMat, waxMat, waxMat, mat, mat]);
  isi.castShadow = true; isi.receiveShadow = true; g.add(isi);
  g.add(box(w + 0.34, 0.17, 0.2, M.wood, 0, h / 2 + 0.06, 0));
  g.add(box(w + 0.1, 0.14, 0.18, M.wood, 0, -h / 2 - 0.05, 0));
  for (const sd of [-1, 1]) g.add(box(0.15, h + 0.2, 0.19, M.woodDark, sd * (w / 2 + 0.05), 0, 0));
  seed = 2801;
  for (let i = 0; i < 9; i++) {                                       // madu menetes dari bingkai
    const x = -w / 2 + 0.25 + rnd() * (w - 0.5), l = 0.14 + rnd() * 0.4;
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), honeyMat);
    d.position.set(x, -h / 2 - l, 0.1); d.scale.set(0.75, 1.7, 0.75); g.add(d);
    g.add(cyl(0.016, 0.016, l, honeyMat, x, -h / 2 - l / 2, 0.1, 6));
  }
  return g;
}
const bingkai = bingkaiMadu(); scene.add(bingkai);
const kendiHero = kendi(1.02, 0, true); scene.add(kendiHero);
const tutupKendi = new THREE.Group(); scene.add(tutupKendi);
{
  tutupKendi.add(cyl(0.2, 0.16, 0.13, M.burlap, 0, 0, 0, 18));
  const tali = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.03, 7, 20), M.rope);
  tali.rotation.x = Math.PI / 2; tali.position.y = -0.05; tutupKendi.add(tali);
  const simpul = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), M.rope);
  simpul.position.y = 0.11; tutupKendi.add(simpul);
  tutupKendi.add(beam([0, 0.12, 0], [0.16, 0.3, 0.05], 0.022, M.rope));
}

// ---------- lebah 3D ----------
const perutMat = (() => {
  const c = cnv(256, 256), x = c.getContext("2d");
  const pita = [[0, "#3a2a12"], [34, "#e8a51e"], [78, "#2c2010"], [116, "#f0b32e"],
    [162, "#2c2010"], [198, "#e09a1a"], [232, "#33240e"], [256, "#241806"]];
  for (let i = 0; i < pita.length - 1; i++) {
    x.fillStyle = pita[i][1]; x.fillRect(0, pita[i][0], 256, pita[i + 1][0] - pita[i][0]);
  }
  seed = 2903; x.lineCap = "round";
  for (let i = 0; i < 2400; i++) {                                    // bulu halus
    x.strokeStyle = rnd() < 0.55 ? "rgba(255,220,140,.5)" : "rgba(40,28,10,.5)";
    x.lineWidth = 1.4;
    const bx = rnd() * 256, by = rnd() * 256;
    x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + (rnd() - 0.5) * 6, by + 7 + rnd() * 7); x.stroke();
  }
  return new THREE.MeshPhongMaterial({ map: tex(c), shininess: 26, specular: 0x6e5a34 });
})();
const buluMat = (() => {
  const c = cnv(256, 256), x = c.getContext("2d");
  x.fillStyle = "#8a6428"; x.fillRect(0, 0, 256, 256);
  seed = 2917; x.lineCap = "round";
  for (let i = 0; i < 3600; i++) {
    x.strokeStyle = ["#d9a84e", "#b8873a", "#5d421c", "#f0c873"][(rnd() * 4) | 0];
    x.globalAlpha = 0.55 + rnd() * 0.45; x.lineWidth = 1.8;
    const bx = rnd() * 256, by = rnd() * 256;
    x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + (rnd() - 0.5) * 10, by + 8 + rnd() * 10); x.stroke();
  }
  x.globalAlpha = 1;
  return new THREE.MeshLambertMaterial({ map: tex(c) });
})();
const sayapMat = (() => {
  const c = cnv(256, 128), x = c.getContext("2d");
  const g = x.createRadialGradient(40, 64, 6, 140, 64, 150);
  g.addColorStop(0, "rgba(255,252,240,.92)"); g.addColorStop(0.55, "rgba(226,238,248,.62)");
  g.addColorStop(1, "rgba(200,220,240,.18)");
  x.fillStyle = g; x.beginPath();
  x.moveTo(6, 64); x.quadraticCurveTo(70, 2, 178, 10);
  x.quadraticCurveTo(252, 18, 250, 58); x.quadraticCurveTo(246, 104, 160, 118);
  x.quadraticCurveTo(66, 128, 6, 64); x.closePath(); x.fill();
  x.strokeStyle = "rgba(120,96,58,.85)"; x.lineWidth = 3.4; x.stroke();
  x.lineWidth = 2.4;
  for (const [ex, ey] of [[240, 34], [248, 62], [220, 96], [160, 114], [190, 16]]) {
    x.beginPath(); x.moveTo(12, 64);
    x.quadraticCurveTo(110, 64 + (ey - 64) * 0.35, ex, ey); x.stroke();
  }
  return new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, side: THREE.DoubleSide, depthWrite: false });
})();
const mataMat = new THREE.MeshPhongMaterial({ color: 0x1c130a, shininess: 260, specular: 0xc8d8e8 });
const kakiMat = new THREE.MeshLambertMaterial({ color: 0x2e2112 });
function lebah(s = 1, { detail = true, ratu = false } = {}) {
  // Rig lebah v2: sayap berporos di dada (mengepak), perut berporos di
  // pinggang (mengisi, melorot berat, mencoba menekuk), kepala, antena,
  // dan enam kaki berporos masing-masing. Bukan model kaku yang digeser.
  const g = new THREE.Group(); g.scale.setScalar(s);
  const pinggang = new THREE.Group(); pinggang.position.set(-0.04, 0.02, 0); g.add(pinggang);
  const perut = new THREE.Mesh(new THREE.SphereGeometry(0.44, 22, 16), perutMat);
  perut.rotation.z = Math.PI / 2;
  perut.scale.set(0.94, ratu ? 1.85 : 1.38, 0.94);
  perut.position.set(ratu ? -0.58 : -0.42, -0.05, 0); perut.castShadow = true; pinggang.add(perut);
  const sengat = cyl(0.001, 0.05, 0.24, kakiMat, ratu ? -1.46 : -1.08, -0.05, 0, 8);
  sengat.rotation.z = -Math.PI / 2; pinggang.add(sengat);
  const dada = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14), buluMat);
  dada.scale.set(1.08, 0.98, 0.94); dada.position.set(0.2, 0.06, 0); dada.castShadow = true; g.add(dada);
  const leher = new THREE.Group(); leher.position.set(0.48, 0.08, 0); g.add(leher);
  const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 13), buluMat);
  kepala.position.set(0.2, 0.02, 0); kepala.castShadow = true; leher.add(kepala);
  const rig = { pinggang, perut, sengat, dada, leher, sayap: [], kaki: [], antena: [],
    perutDasar: perut.scale.clone(), perutPos: perut.position.clone(), ratu };
  for (const sd of [-1, 1]) {
    const mata = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), mataMat);
    mata.position.set(0.28, 0.09, sd * 0.16); mata.scale.set(0.82, 1.25, 0.62);
    mata.rotation.x = sd * 0.35; leher.add(mata);
    const bahu = new THREE.Group(); bahu.position.set(0.16, 0.36, sd * 0.1); g.add(bahu);
    const sayap = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.5), sayapMat);
    sayap.position.set(-0.28, 0.08, sd * 0.24);
    sayap.rotation.set(sd * -0.72, sd * 0.42, 2.86); bahu.add(sayap);
    rig.sayap.push({ o: bahu, sd });
    if (detail) {
      const sayap2 = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.34), sayapMat);
      sayap2.position.set(-0.36, 0.0, sd * 0.2);
      sayap2.rotation.set(sd * -0.5, sd * 0.25, 3.0); bahu.add(sayap2);
      const ant = new THREE.Group(); ant.position.set(0.34, 0.22, sd * 0.1); leher.add(ant);
      ant.add(beam([0, 0, 0], [0.3, 0.26, sd * 0.16], 0.018, kakiMat));
      ant.add(beam([0.3, 0.26, sd * 0.16], [0.48, 0.16, sd * 0.28], 0.014, kakiMat));
      rig.antena.push({ o: ant, sd });
      for (let i = 0; i < 3; i++) {
        const hx = 0.44 - i * 0.24, kx = hx + (i - 1) * 0.22, fx = kx + (i - 1) * 0.3;
        const pangkal = new THREE.Group(); pangkal.position.set(hx, -0.18, sd * 0.24); g.add(pangkal);
        pangkal.add(beam([0, 0, 0], [kx - hx, -0.24, sd * 0.32], 0.032, kakiMat));
        pangkal.add(beam([kx - hx, -0.24, sd * 0.32], [fx - hx, -0.6, sd * 0.44], 0.024, kakiMat));
        rig.kaki.push({ o: pangkal, sd, i });
      }
      if (sd > 0) {
        const pol = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 9),
          new THREE.MeshLambertMaterial({ color: 0xe87a16 }));
        pol.position.set(-0.08, -0.42, 0.58); pol.scale.set(1, 1.3, 0.7); g.add(pol);
      }
    }
  }
  if (ratu) {
    const tanda = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10),
      new THREE.MeshPhongMaterial({ color: 0xd82e22, shininess: 120, specular: 0xffc8b8 }));
    tanda.position.set(0.2, 0.42, 0); tanda.scale.y = 0.55; g.add(tanda);
  }
  g.userData.rig = rig;
  return g;
}
// awan lebah: tubuh 3D sungguhan, bukan titik
const awan = new THREE.Group(); scene.add(awan);
const awanLebah = [];
{
  seed = 3001;
  for (let i = 0; i < 150; i++) {
    const b = lebah(0.15 + rnd() * 0.1, { detail: false });
    Object.assign(b.userData, { a: rnd() * 6.28, r: 0.5 + Math.pow(rnd(), 0.6) * 3.4, y: rnd(), k: rnd() * 6.28, s: rnd() });
    awan.add(b); awanLebah.push(b);
  }
}
function setAwan(mode, n = 150) {
  awan.visible = mode !== "tidak";
  if (!awan.visible) return;
  awanLebah.forEach((b, i) => {
    b.visible = i < n;
    const { a, r, y, k, s } = b.userData;
    if (mode === "marah") {                       // awan hitam berputar di atas sarang
      b.position.set(1.15 + Math.cos(a) * r * 1.25, 4.4 + y * 3.4 + Math.sin(k) * 0.5,
        -4.5 + Math.sin(a) * r * 0.8);
      b.rotation.set(Math.sin(k) * 0.5, -a + 1.2, Math.cos(k) * 0.45);
    } else if (mode === "turun") {                // corong turun masuk pintu/atap
      const p = s;
      b.position.set(1.15 + Math.cos(a + p * 5) * (0.35 + p * 3.6),
        3.7 + p * 5.2, -4.2 + Math.sin(a + p * 5) * (0.3 + p * 2.4));
      b.rotation.set(0.5, -a - p * 5, 0.3 * Math.sin(k));
    } else {                                      // segelintir tenang di pintu
      b.position.set(1.15 + Math.cos(a) * (0.6 + r * 0.45), 1.3 + y * 2.2, -2.6 + Math.sin(a) * 0.9);
      b.rotation.set(0.2 * Math.sin(k), -a, 0.2);
    }
  });
}

// asap dan api
const asapTex = (() => {
  const c = cnv(256, 256), x = c.getContext("2d");
  seed = 3101;
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.28, d = Math.pow(rnd(), 0.7) * 62;
    const cx = 128 + Math.cos(a) * d, cy = 128 + Math.sin(a) * d * 0.86, r = 26 + rnd() * 44;
    const g = x.createRadialGradient(cx, cy - r * 0.25, 2, cx, cy, r);
    g.addColorStop(0, "rgba(248,246,240,.5)"); g.addColorStop(0.6, "rgba(206,204,198,.3)");
    g.addColorStop(1, "rgba(180,178,172,0)");
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  }
  return tex(c);
})();
const asapPuffs = [];
for (let i = 0; i < 34; i++) {
  const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: asapTex, transparent: true,
    opacity: 0.8, depthWrite: false }));
  o.visible = false; scene.add(o); asapPuffs.push(o);
}
function setAsap(dari, ke, { n = 20, besar = 1.6, lengkung = 0.7, pekat = 0.85 } = {}) {
  seed = 3203;
  asapPuffs.forEach((o, i) => {
    o.visible = i < n;
    if (!o.visible) return;
    const p = i / Math.max(1, n - 1);
    o.position.set(
      lerp(dari[0], ke[0], p) + Math.sin(p * 9) * 0.22 * p + (rnd() - 0.5) * 0.3 * p,
      lerp(dari[1], ke[1], p) + Math.sin(p * Math.PI) * lengkung + (rnd() - 0.5) * 0.25,
      lerp(dari[2], ke[2], p) + (rnd() - 0.5) * 0.3 * p);
    o.scale.setScalar((0.35 + p * besar) * (0.8 + rnd() * 0.5));
    o.material.opacity = pekat * (1 - p * 0.45);
    o.material.rotation = rnd() * 3;
  });
}
const apiTex = (() => {
  const c = cnv(192, 320), x = c.getContext("2d");
  const lidah = (cx, w, h, cols, goyang) => {
    const g = x.createLinearGradient(0, 320, 0, 320 - h);
    cols.forEach(([p, col]) => g.addColorStop(p, col));
    x.fillStyle = g; x.beginPath();
    x.moveTo(cx - w / 2, 318);
    x.quadraticCurveTo(cx - w * 0.62, 320 - h * 0.42, cx - w * 0.14, 320 - h * 0.66);
    x.quadraticCurveTo(cx + goyang, 320 - h * 0.86, cx + goyang * 1.6, 320 - h);
    x.quadraticCurveTo(cx + w * 0.3, 320 - h * 0.72, cx + w * 0.52, 320 - h * 0.4);
    x.quadraticCurveTo(cx + w * 0.58, 320 - h * 0.14, cx + w / 2, 318);
    x.closePath(); x.fill();
  };
  lidah(96, 168, 308, [[0, "rgba(190,60,8,.95)"], [0.5, "rgba(232,110,14,.92)"], [1, "rgba(248,170,40,.75)"]], 22);
  lidah(92, 118, 252, [[0, "rgba(248,150,22,.98)"], [0.6, "rgba(252,196,60,.95)"], [1, "rgba(255,224,130,.85)"]], 14);
  lidah(96, 66, 178, [[0, "rgba(255,220,130,1)"], [1, "rgba(255,250,220,.95)"]], 8);
  return tex(c);
})();
const apiGrup = new THREE.Group(); scene.add(apiGrup);
{
  for (const [dx, s, o] of [[0, 1, 1], [-0.16, 0.72, 0.9], [0.17, 0.8, 0.9], [0.05, 0.55, 1]]) {
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: apiTex, transparent: true,
      opacity: o, depthWrite: false }));
    f.position.set(dx, 0.5 * s, (dx) * 0.4); f.scale.set(0.62 * s, 1.05 * s, 1); apiGrup.add(f);
  }
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true,
    opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
  gl.position.y = 0.35; gl.scale.setScalar(2.4); apiGrup.add(gl);
  seed = 3301;
  for (let i = 0; i < 42; i++) {                  // percik
    const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true,
      color: 0xffc04e, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
    const a = rnd() * 6.28, d = rnd() * 0.75;
    p.position.set(Math.cos(a) * d, 0.5 + rnd() * 1.7, Math.sin(a) * d * 0.6);
    p.scale.setScalar(0.07 + rnd() * 0.13); apiGrup.add(p);
  }
  for (let i = 0; i < 9; i++) {                   // bara
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07 + rnd() * 0.05, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xe86a12 : 0x4a2410 }));
    b.position.set((rnd() - 0.5) * 0.42, 0.03, (rnd() - 0.5) * 0.3); apiGrup.add(b);
  }
}
function setApi(x, y, z, s = 1) { apiGrup.visible = true; apiGrup.position.set(x, y, z); apiGrup.scale.setScalar(s); }

// ---------- isi festival: gerbang, deretan sarang, meja, pohon ----------
{
  kota.add(house(0.5, -26, 9.5, 12.5, 0.04, 1, M.roof));
  kota.add(house(-9, -27, 8, 10.5, 0.18, 4, slateMat));
  kota.add(house(10, -27, 8.5, 11.5, -0.16, 2, M.roof));
  const gerbang = new THREE.Group(); gerbang.position.set(0, 0, -14.6); kota.add(gerbang);
  for (const sd of [-1, 1]) {
    gerbang.add(box(1.15, 7.6, 1.15, M.ashlarHouse, sd * 4.7, 3.8, 0));
    gerbang.add(box(1.45, 0.4, 1.45, M.woodDark, sd * 4.7, 7.8, 0));
    const sk = skep(1.05); sk.position.set(sd * 4.7, 8.0, 0); gerbang.add(sk);
    gerbang.add(beam([sd * 4.7, 6.2, 0.4], [sd * 2.7, 8.1, 0.4], 0.11, M.woodDark));
    const panji = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 3.4),
      new THREE.MeshLambertMaterial({ color: sd < 0 ? 0xc8871a : 0x7d2e22, side: THREE.DoubleSide }));
    panji.position.set(sd * 3.85, 5.6, 0.65); panji.castShadow = true; gerbang.add(panji);
    const med = cyl(0.42, 0.42, 0.06, brassMat, sd * 3.85, 6.3, 0.7, 6);
    med.rotation.x = Math.PI / 2; gerbang.add(med);
  }
  gerbang.add(box(11.4, 0.5, 0.55, M.woodDark, 0, 8.35, 0));
  gerbang.add(box(11.4, 0.28, 0.4, M.wood, 0, 7.55, 0.1));
  const atapG = roofPrism(2.4, 1.5, 12.2, M.roof); atapG.position.y = 8.6; atapG.rotation.y = Math.PI / 2;
  atapG.scale.set(1, 1, 1); gerbang.add(atapG);
  const papan = papanTeks(6.4, 1.75, [["FESTIVAL MADU", 104]]);
  papan.position.set(0, 7.0, 0.55); gerbang.add(papan);
  for (let i = 0; i < 9; i++) {
    const l = box(0.26, 0.38, 0.26, lanternMat, -4.4 + i * 1.1, 6.0 - Math.sin(i / 8 * Math.PI) * 0.35, 0.75);
    gerbang.add(l); glow(gerbang, l.position.x, l.position.y, 0.9, 2.0);
  }
  // deretan sarang skep dan kotak di belakang + sisi, di atas bangku panjang
  const bangku = (x, z, rot, n, seedN) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; kota.add(g);
    g.add(box(n * 1.55 + 0.6, 0.14, 1.25, M.wood, 0, 0.72, 0));
    for (const a of [-n * 0.72, 0, n * 0.72]) for (const b of [-0.45, 0.45])
      g.add(box(0.14, 0.72, 0.14, M.woodDark, a, 0.36, b));
    seed = seedN;
    for (let i = 0; i < n; i++) {
      const px = -((n - 1) * 1.55) / 2 + i * 1.55;
      if (i % 3 === 2) {
        g.add(box(1.25, 0.62, 1.0, i % 2 ? tealWood : creamWood, px, 1.1, 0));
        g.add(box(1.25, 0.55, 1.0, i % 2 ? creamWood : tealWood, px, 1.7, 0));
        const r = roofPrism(1.5, 0.5, 1.2, M.roof); r.position.set(px, 1.98, 0); g.add(r);
        g.add(box(0.7, 0.1, 0.06, M.dark, px, 0.92, 0.53));
      } else {
        const sk = skep(0.95 + rnd() * 0.35); sk.position.set(px, 0.8, (rnd() - 0.5) * 0.2);
        sk.rotation.y = (rnd() - 0.5) * 0.7; g.add(sk);
      }
    }
    return g;
  };
  bangku(-5.2, -11.6, 0.1, 5, 3401);
  bangku(5.6, -11.8, -0.08, 5, 3413);
  bangku(-7.4, -7.5, Math.PI / 2 - 0.15, 4, 3423);
  bangku(7.6, -6.8, -Math.PI / 2 + 0.12, 4, 3433);
  kota.add(mejaMadu(-5.4, 1.8, 0.55, 10, 3501));
  kota.add(mejaMadu(5.8, 2.6, -0.6, 10, 3511));
  kota.add(mejaMadu(-6.2, 9.5, 1.1, 8, 3527));
  kota.add(mejaMadu(6.6, 10.5, -1.15, 8, 3533));
  // pohon besar berdaun lebat + sarang gantung
  const pohon = (x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); kota.add(g);
    g.add(cyl(0.32, 0.62, 5.4, M.log, 0, 2.7, 0, 10));
    seed = 3601 + x * 13;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      g.add(beam([0, 4.4 + rnd(), 0], [Math.cos(a) * (2 + rnd() * 1.6), 6.6 + rnd() * 1.6, Math.sin(a) * 2.2], 0.13, M.log));
    }
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.28, d = Math.pow(rnd(), 0.6) * 3.4;
      const s2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15 + rnd() * 1.0, 1),
        [M.leaf, M.leaf2, M.cypress][i % 3]);
      s2.position.set(Math.cos(a) * d, 7.4 + rnd() * 3.0 - d * 0.35, Math.sin(a) * d * 0.8);
      s2.castShadow = true; g.add(s2);
    }
    return g;
  };
  pohon(-8.2, -13.5, 1.15); pohon(9.0, -14.5, 1.0); pohon(-13.5, 4, 0.95); pohon(14, 6, 1.05);
  seed = 3701;
  for (let i = 0; i < 30; i++) {                  // kendi dan peti pengisi foreground tepi
    const sd = i % 2 ? -1 : 1;
    const k = kendi(0.85 + rnd() * 0.55, i, i % 5 === 0);
    k.position.set(sd * (4.6 + rnd() * 3.6), 0, -8 + rnd() * 20);
    k.rotation.y = rnd() * 3; kota.add(k);
  }
  for (const [x, z] of [[-3.9, -7.6], [4.4, -7.9], [-4.3, 6.8], [4.8, 7.4]]) {
    kota.add(crate(x, 0, z, 1.25, x));
    const sk = skep(1.05); sk.position.set(x, 0.85, z); kota.add(sk);
    const k = kendi(1.05, x > 0 ? 1 : 0, true); k.position.set(x + (x > 0 ? -0.95 : 0.95), 0, z + 0.5); kota.add(k);
  }
}
const gerobakMadu = cart(-5.9, 6.2, 0.85); kota.add(gerobakMadu);
{
  for (let i = 0; i < 6; i++) {
    const k = kendi(0.8, i + 1); k.position.set(-1.0 + (i % 3) * 0.95, 1.75, i < 3 ? -0.32 : 0.34);
    gerobakMadu.add(k);
  }
  const sk = skep(0.85); sk.position.set(1.15, 1.8, 0); gerobakMadu.add(sk);
}
const mejaShot = mejaMadu(0, 0, 0, 10, 4201); kota.add(mejaShot);
const papan40 = new THREE.Group(); kota.add(papan40);
{
  const p = papanTeks(3.5, 2.0, [["40 KENDI", 128, "#ffd873"], ["0 SENGATAN", 92]]);
  p.position.y = 2.95; papan40.add(p);
  for (const sd of [-1, 1]) papan40.add(cyl(0.07, 0.09, 2.2, M.woodDark, sd * 1.45, 1.1, -0.1, 8));
  for (let i = 0; i < 8; i++) {
    const k = kendi(0.95, i, i % 3 === 0);
    k.position.set(-1.75 + (i % 4) * 1.12, 0, 0.75 + ((i / 4) | 0) * 0.85); papan40.add(k);
  }
  papan40.position.set(1.75, 0, -1.7); papan40.rotation.y = -0.28;
}

// ---------- interior sarang: lorong sel madu beruang ----------
const dalam = new THREE.Group(); scene.add(dalam);
const lebahDalam = [];
{
  const dinding = (w, h, mat) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    o.receiveShadow = true; return o;
  };
  const belakang = dinding(22, 13, new THREE.MeshPhongMaterial({ map: rep(combCanvas(3801, 52), 2.2, 1.3), shininess: 50, specular: 0x7d5c26 }));
  belakang.position.set(0, 5, -7.5); dalam.add(belakang);
  for (const sd of [-1, 1]) {
    const sisi = dinding(19, 13, new THREE.MeshPhongMaterial({ map: rep(combCanvas(3811 + sd, 58), 2, 1.3), shininess: 50, specular: 0x7d5c26 }));
    sisi.position.set(sd * 8.2, 5, 0.5); sisi.rotation.y = sd * -Math.PI / 2; dalam.add(sisi);
    // potongan sarang raksasa miring di tengah lorong, sel sungguhan menonjol
    const potong = new THREE.Group();
    potong.position.set(sd * 5.6, 2.6, -2.5); potong.rotation.set(0.08, sd * -0.62, sd * 0.06);
    potong.add(box(5.4, 6.4, 0.55, combMat, 0, 0, 0));
    seed = 3821 + sd * 7;
    const selGeo = new THREE.CylinderGeometry(0.34, 0.3, 0.42, 6);
    for (let row = 0; row < 9; row++) for (let col = 0; col < 7; col++) {
      if (rnd() < 0.22) continue;
      const sel = new THREE.Mesh(selGeo, waxMat);
      sel.rotation.x = Math.PI / 2; sel.rotation.y = Math.PI / 6;
      sel.position.set(-2.15 + col * 0.72 + (row % 2) * 0.36, -2.7 + row * 0.68, 0.42);
      sel.castShadow = true; potong.add(sel);
      const tutup = cyl(0.29, 0.29, 0.06, rnd() < 0.68 ? honeyMat : honeyDark,
        sel.position.x, sel.position.y, 0.65, 6);
      tutup.rotation.x = Math.PI / 2; potong.add(tutup);
    }
    dalam.add(potong);
  }
  const lantai = new THREE.Mesh(new THREE.PlaneGeometry(18, 20),
    new THREE.MeshPhongMaterial({ map: rep(combCanvas(3833, 66), 2.4, 2.6), shininess: 80, specular: 0x9a7a38, color: 0xb89878 }));
  lantai.rotation.x = -Math.PI / 2; lantai.position.set(0, -0.6, 0.5); lantai.receiveShadow = true; dalam.add(lantai);
  const langit2 = box(18, 0.4, 20, M.woodDark, 0, 10.4, 0.5); dalam.add(langit2);
  for (let i = 0; i < 7; i++) {
    dalam.add(box(17, 0.42, 0.5, M.wood, 0, 9.9, -7 + i * 2.6));
    for (const sd of [-1, 1]) dalam.add(box(0.45, 10.6, 0.45, M.woodDark, sd * 7.7, 4.7, -7 + i * 2.6));
  }
  // bingkai gantung berderet menjauh = kedalaman lorong
  const letak = [[-3.4, 4.6, -5.4, 0.35], [3.6, 5.0, -5.8, -0.3], [-4.6, 4.2, 1.8, 0.75],
    [4.8, 4.6, 2.4, -0.8], [0.4, 6.4, -6.6, 0.08], [-2.6, 3.4, -1.2, 1.15], [3.0, 3.2, -0.6, -1.2]];
  letak.forEach(([x, y, z, r], i) => {
    const f = bingkaiMadu(3.4, 2.5, i % 2 ? combMat : combMatB);
    f.position.set(x, y, z); f.rotation.y = r; f.rotation.z = (i % 3 - 1) * 0.05; dalam.add(f);
    dalam.add(beam([x - 1.2, 9.9, z], [x - 1.2, y + 1.4, z], 0.035, M.rope));
    dalam.add(beam([x + 1.2, 9.9, z], [x + 1.2, y + 1.4, z], 0.035, M.rope));
  });
  seed = 3901;
  for (let i = 0; i < 26; i++) {                  // genangan dan tetes madu
    const g2 = new THREE.Mesh(new THREE.SphereGeometry(0.35 + rnd() * 0.7, 14, 10),
      i % 2 ? honeyMat : honeyDark);
    g2.position.set((rnd() - 0.5) * 12, -0.52, -6 + rnd() * 12);
    g2.scale.y = 0.16; dalam.add(g2);
    if (i < 14) {
      const x = (rnd() - 0.5) * 11, z = -6 + rnd() * 10, l = 1 + rnd() * 2.6;
      dalam.add(cyl(0.028, 0.028, l, honeyMat, x, 9.9 - l / 2, z, 6));
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 9), honeyMat);
      t.position.set(x, 9.9 - l, z); t.scale.set(0.8, 1.6, 0.8); dalam.add(t);
    }
  }
  for (let i = 0; i < 20; i++) {                  // pekerja di dinding, bingkai, lantai
    const b = lebah(0.62 + rnd() * 0.4);
    const tempat = i % 4;
    if (tempat === 0) { b.position.set((rnd() - 0.5) * 11, 1 + rnd() * 6.5, -6.7); b.rotation.set(0, 0, (rnd() - 0.5) * 1.6); }
    else if (tempat === 1) { const sd = i % 8 < 4 ? -1 : 1;
      b.position.set(sd * (4.2 + rnd()), 1.2 + rnd() * 5, -4.5 + rnd() * 5); b.rotation.set(0.2, sd * 0.7, (rnd() - 0.5)); }
    else if (tempat === 2) { b.position.set((rnd() - 0.5) * 8, 0.25, -5 + rnd() * 9); b.rotation.y = rnd() * 6.28; }
    else { b.position.set((rnd() - 0.5) * 7, 3 + rnd() * 4, -4 + rnd() * 6); b.rotation.set(0.3, rnd() * 6.28, 0.3); }
    dalam.add(b); lebahDalam.push(b);
  }
  glow(dalam, 0, 7.5, -5, 12); glow(dalam, -5, 5, 2, 8); glow(dalam, 5, 6, 0, 8);
}
const lebahHero = lebah(1.5); scene.add(lebahHero);
const lebahHero2 = lebah(1.15); scene.add(lebahHero2);
const ratuLebah = lebah(1.35, { ratu: true }); scene.add(ratuLebah);
const combDekat = new THREE.Group(); scene.add(combDekat);   // dinding sel makro yang bisa dipindah
{
  combDekat.add(box(9, 7, 0.5, combMatB, 0, 0, 0));
  seed = 4001;
  const selGeo = new THREE.CylinderGeometry(0.46, 0.4, 0.55, 6);
  for (let row = 0; row < 8; row++) for (let col = 0; col < 10; col++) {
    if (rnd() < 0.3) continue;
    const sel = new THREE.Mesh(selGeo, waxMat);
    sel.rotation.x = Math.PI / 2;
    sel.position.set(-4 + col * 0.92 + (row % 2) * 0.46, -3 + row * 0.88, 0.5);
    sel.castShadow = true; combDekat.add(sel);
    const t = cyl(0.39, 0.39, 0.08, rnd() < 0.72 ? honeyMat : honeyDark, sel.position.x, sel.position.y, 0.8, 6);
    t.rotation.x = Math.PI / 2; combDekat.add(t);
  }
  for (let i = 0; i < 8; i++) {
    const x = -3.6 + rnd() * 7.2, l = 0.5 + rnd() * 1.4;
    combDekat.add(cyl(0.035, 0.035, l, honeyMat, x, 2.4 - l / 2, 0.85, 6));
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 9), honeyMat);
    t.position.set(x, 2.4 - l, 0.85); t.scale.set(0.8, 1.7, 0.8); combDekat.add(t);
  }
}

// ---------- hutan terbakar (ilustrasi shot 12) ----------
const hutan = new THREE.Group(); scene.add(hutan);
{
  const tanah = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), M.grass);
  tanah.rotation.x = -Math.PI / 2; tanah.position.set(0, -0.05, -20); tanah.receiveShadow = true; hutan.add(tanah);
  for (let i = 0; i < 6; i++) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(24 + i * 4, 18, 11),
      new THREE.MeshLambertMaterial({ color: [0x4e5e52, 0x5d6a58, 0x44525e][i % 3] }));
    h.position.set(-70 + i * 28, -13, -78 - (i % 2) * 16); h.scale.y = 0.6; hutan.add(h);
  }
  const pinus = (x, z, s, hangus) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); hutan.add(g);
    g.add(cyl(0.13, 0.26, 3.4, hangus ? M.dark : M.log, 0, 1.7, 0, 8));
    for (let i = 0; i < 5; i++) {
      const k = new THREE.Mesh(new THREE.ConeGeometry(1.7 - i * 0.27, 2.2, 10),
        hangus ? new THREE.MeshLambertMaterial({ color: 0x3a2c22, flatShading: true })
               : (i % 2 ? M.cypress : M.leaf));
      k.position.y = 3.0 + i * 1.25; k.castShadow = true; g.add(k);
    }
    return g;
  };
  seed = 4101;
  for (let i = 0; i < 85; i++) {
    const z = -8 - rnd() * 46, x = (rnd() - 0.5) * (26 + Math.abs(z) * 1.1);
    if (Math.abs(x) < 5.5 && z > -27) continue;
    pinus(x, z, 0.85 + rnd() * 0.9, z < -26 && Math.abs(x) < 17);
  }
  for (const [x, z, s] of [[-10.5, -3, 1.5], [11, -4, 1.35], [-13, 2, 1.2], [14, 1, 1.45]]) pinus(x, z, s, false);
  for (let i = 0; i < 30; i++) {                  // garis api di punggung hutan
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: apiTex, transparent: true,
      opacity: 0.96, depthWrite: false }));
    const x = -19 + i * 1.32 + (rnd() - 0.5) * 1.4;
    f.position.set(x, 6.2 + rnd() * 2.6, -24 - rnd() * 6);
    f.scale.set(3.2 + rnd() * 2.2, 7.5 + rnd() * 5.0, 1); hutan.add(f);
  }
  for (let i = 0; i < 30; i++) {                  // kolom asap raksasa
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: asapTex, transparent: true,
      color: i < 10 ? 0x8a7a6e : 0xc8bcb0, opacity: 0.88, depthWrite: false }));
    const p = i / 29;
    o.position.set(Math.sin(p * 7) * 4 + p * 7 + (rnd() - 0.5) * 7, 10 + p * 22, -28 - rnd() * 5);
    o.scale.setScalar(7 + p * 13); hutan.add(o);
  }
  const sarangPohon = skep(1.6); sarangPohon.position.set(-4.6, 0.9, -1.5); hutan.add(sarangPohon);
  hutan.add(crate(-4.6, 0, -1.5, 1.5, 0.3));
  for (let i = 0; i < 7; i++) {
    const b = lebah(0.3 + rnd() * 0.18, { detail: false });
    b.position.set(-4.6 + (rnd() - 0.5) * 5, 3 + rnd() * 2.6, -1 + (rnd() - 0.5) * 2);
    b.rotation.y = rnd() * 6.28; hutan.add(b);
  }
}

// ---------- keadaan dan 24 shot ----------
function reset() {
  kota.visible = true; dalam.visible = false; hutan.visible = false; labelIlustrasi = false;
  CHARS.forEach((c) => { c.g.visible = false; });
  bingkai.visible = false; papan40.visible = false; combDekat.visible = false; mejaShot.visible = false;
  kendiHero.visible = false; tutupKendi.visible = false;
  pengasap.userData.ubub.scale.set(1, 1, 1); pengasap.userData.ubub.position.set(-0.52, 0.42, 0);
  if (typeof tangga !== "undefined") tangga.visible = false;
  lebahHero.visible = false; lebahHero2.visible = false; ratuLebah.visible = false;
  apiGrup.visible = false; asapPuffs.forEach((o) => { o.visible = false; });
  pengasap.visible = true; pengasap.rotation.set(0, 0, 0); pengasap.scale.setScalar(1);
  pengasap.position.set(-0.55, 0.95, -2.35);
  setAtap("tutup"); setAwan("marah"); setCrowd("minggir", 2.2);
  mood("siang");
}
function keDalam() {
  kota.visible = false; dalam.visible = true; hutan.visible = false;
  awan.visible = false; pengasap.visible = false; mood("dalam");
  warm.intensity = 90; warm.position.set(0, 7, 4);
}
const tangga = new THREE.Group(); kota.add(tangga);   // peti pijakan pawang
tangga.add(crate(0, 0, 0, 1.0, 0.12), crate(0.02, 0.66, -0.03, 0.86, -0.08), crate(0.85, 0, 0.35, 0.8, 0.4));
tangga.visible = false;
const pawangPose = (extra = {}) => ({ expr: "tenang", look: [0.7, 4], lean: 0.12,
  feetL: [238, 1046], feetR: [424, 1046], ...extra });
function mukaDekat(z, ex = "kaget", xs = [-3.6, -2.2, 2.4, 3.7]) {
  muka.slice(0, 4).forEach((c, i) => c.show(xs[i], 0, z + (i % 2) * 0.9, {
    expr: ex, look: [xs[i] < 0 ? 0.8 : -0.8, -12], lean: (i % 3 - 1) * 0.16,
    headTilt: (i % 3 - 1) * 0.09, armR: i % 2 ? [545, 430] : undefined,
    armL: i % 2 ? undefined : [92, 470], sweat: ex === "kaget" && i === 1 }));
}

const CAPTIONS = ["lebah marah", "menyalakan api", "Pemilik pasar", "satu percik", "menutup kendi",
  "mengangkat ember", "tidak menyiram", "asap tebal", "membuka atapnya", "justru turun",
  "mereka tidur", "sedang terbakar", "ke sel madu", "perutnya penuh-penuh", "mengemasi makanan",
  "sulit menekuk", "bau alarm", "menjadi jinak", "sibuk menyelamatkan", "bingkai madu",
  "memeriksa ratu", "menutup atap", "empat puluh kendi", "sedang mengungsi"];

// tiap shot: atur keadaan, kembalikan [kamera, lihat]
const SHOTS = [
  () => {  // 1 wide festival, awan lebah marah
    setCrowd("minggir", 2.2, 0, [[0, 4.5, 5.2], [-1.6, -0.4, 2.2]]);
    pengasap.position.set(-0.28, 0, -1.0); pengasap.rotation.y = -0.4;
    penjaga.show(-1.02, 0, -0.25, pawangPose({ bend: 0.18, turn: 0.72, look: [0.8, -8],
      kontakR: [-0.5, 0.92, -0.95], armL: [168, 700] }));
    setApi(-0.28, 1.45, -1.0, 0.85);
    setAsap([-0.28, 1.9, -1.0], [0.7, 3.6, -3.4], { n: 10, besar: 1.1, pekat: 0.42 });
    return [[0.5, 2.7, 6.1], [0.05, 2.5, -4.2]];
  },
  () => {  // 2 pawang menyalakan api di depan sarang
    setCrowd("minggir", 2.2, 0, [[-1.5, -2.4, 3.2], [1.15, -4.5, 3]]);
    pengasap.position.set(-0.35, 0.72, -2.5); pengasap.rotation.y = -0.4;
    penjaga.show(-1.6, 0, -2.2, pawangPose({ bend: 0.3, turn: 0.8, kontakL: [-0.78, 1.35, -2.42],
      armR: [500, 620], tool: "sundut" }));
    kota.userData._peti = true;
    setApi(-0.35, 1.85, -2.5, 1.05);
    setAsap([-0.35, 2.6, -2.5], [0.7, 4.6, -3.6], { n: 12, besar: 1.1, pekat: 0.6 });
    return [[-2.6, 2.5, 3.4], [0.1, 2.1, -3.4]];
  },
  () => {  // 3 wajah raksasa pemilik berteriak
    setCrowd("penuh", 2.2, 0, [[0.2, -0.4, 2.6]]);
    wali.show(0.2, 0, -0.4, { expr: "teriak", sweat: true, lean: -0.28, turn: -0.55, look: [-0.6, -4],
      armR: [575, 360], armL: [70, 500], feetL: [225, 1046], feetR: [440, 1046] });
    pengasap.visible = false;
    return [[-0.5, 2.5, 2.3], [0.25, 2.05, -0.5]];
  },
  () => {  // 4 makro percik dan pengasap
    setCrowd("minggir", 2.2, 0, [[0, -1, 4]]);
    penjaga.show(-1.5, 0, -1.35, pawangPose({ bend: 0.34, turn: 0.85,
      kontakR: [-0.92, 1.72, -1.45], kontakL: [-0.72, 1.15, -1.3] }));
    pengasap.position.set(-0.15, 0.55, -1.15); pengasap.scale.setScalar(1.18);
    pengasap.rotation.y = -0.55; pengasap.rotation.z = 0.06;
    setApi(-0.15, 2.05, -1.15, 1.0);
    return [[1.5, 2.0, 2.2], [-0.3, 1.75, -1.6]];
  },
  () => {  // 5 pedagang menutup kendi, anak di balik gerobak
    setCrowd("penuh", 2.2, 0, [[-2.4, 0.6, 3], [2.2, 1.5, 2.4]]);
    mejaShot.visible = true; mejaShot.position.set(1.15, 0, -0.5); mejaShot.rotation.y = -0.4;
    kendiHero.visible = true; kendiHero.position.set(-0.38, 1.18, -0.52); kendiHero.rotation.set(0, 0.4, 0);
    tutupKendi.visible = true; tutupKendi.position.set(-0.85, 1.7, -0.1);
    pedagang.show(-1.05, 0, 0.35, { expr: "kaget", sweat: true, bend: 0.24, turn: 0.8, look: [0.4, 14],
      kontakR: [-0.14, 1.64, -0.72], kontakL: [-0.44, 1.28, -0.48] });
    muka[4].show(0.25, 0, 1.85, { expr: "kaget", look: [-0.8, -10], armR: [500, 470] });
    muka[1].show(-2.2, 0, -1.3, { expr: "cemas", sweat: true, look: [-0.7, -8], armL: [95, 450] });
    pengasap.visible = false;
    return [[0.4, 2.5, 5.4], [-0.2, 1.8, -1.2]];
  },
  () => {  // 6 dua prajurit mengangkat ember
    setCrowd("minggir", 2.2, 0, [[0, 0.4, 3.6]]);
    prajurit.show(-0.82, 0, 0.2, { expr: "cemas", sweat: true, lean: 0.3, turn: 0.62, look: [0.6, -12],
      armR: [540, 520], armL: [150, 640], tool: "ember", feetL: [215, 1046], feetR: [450, 1046] });
    prajurit2.show(0.95, 0, -0.4, { expr: "kaget", lean: -0.26, turn: -0.7, look: [-0.5, -14],
      armL: [95, 500], armR: [500, 660], toolL: "ember", feetL: [230, 1046], feetR: [435, 1046] });
    pengasap.visible = false;
    return [[0.1, 1.9, 4.6], [0.05, 2.0, -1.2]];
  },
  () => {  // 7 pawang tenang besar, tidak menyiram
    setCrowd("minggir", 2.2, 0, [[-1.2, -1.6, 3]]);
    pengasap.position.set(-0.28, 0.78, -1.9); pengasap.rotation.y = -0.35;
    penjaga.show(-1.2, 0, -1.6, pawangPose({ expr: "sinis", turn: 0.42, lean: 0.2, look: [0.3, 0],
      kontakR: [-0.72, 1.66, -1.86], armL: [168, 640] }));
    prajurit.show(1.05, 0, -2.3, { expr: "cemas", sweat: true, lean: -0.2, turn: -0.7,
      look: [-0.6, -10], armR: [540, 430], tool: "ember", feetL: [225, 1046], feetR: [440, 1046] });
    setApi(-0.28, 1.95, -1.9, 0.9);
    setAsap([-0.28, 2.6, -1.9], [0.9, 4.4, -3.4], { n: 14, besar: 1.3, pekat: 0.7 });
    return [[-2.2, 2.6, 1.7], [-0.7, 2.0, -2.2]];
  },
  () => {  // 8 asap tebal ke pintu sarang, kamera rendah dekat
    setCrowd("minggir", 2.2, 0, [[0, -3, 4.5]]);
    penjaga.show(-1.72, 0, -1.7, pawangPose({ bend: 0.4, turn: 0.88,
      kontakR: [-1.28, 1.28, -2.05], kontakL: [-1.42, 0.92, -1.95] }));
    pengasap.position.set(-0.75, 0.62, -2.2); pengasap.scale.setScalar(1.25);
    pengasap.rotation.set(0, -0.5, -0.5);
    setAsap([-0.05, 1.75, -2.6], [1.15, 1.15, -3.35], { n: 24, besar: 1.9, lengkung: 0.25, pekat: 0.95 });
    setAwan("marah", 90);
    return [[-3.2, 1.8, 3.4], [0.3, 1.8, -3.4]];
  },
  () => {  // 9 atap dibuka di depan kerumunan
    setAtap("angkat");
    setCrowd("minggir", 2.2, 0, [[-1.2, -2.6, 2.6]]);
    tangga.visible = true; tangga.position.set(-0.92, 0, -2.45);
    penjaga.show(-0.92, 1.42, -2.45, pawangPose({ expr: "cemas", bend: 0.16, turn: 0.8, look: [0.6, -18],
      kontakR: [-0.31, 3.78, -2.66], kontakL: [-0.80, 3.70, -2.62], feetL: [252, 1046], feetR: [408, 1046] }));
    pengasap.position.set(-2.3, 0, -1.2);
    setAsap([-2.3, 1.1, -0.7], [0.4, 2.2, -3.6], { n: 12, besar: 1.3, pekat: 0.38 });
    return [[1.1, 3.3, 4.0], [-0.3, 3.0, -3.6]];
  },
  () => {  // 10 crane: awan lebah turun masuk
    setAtap("samping"); setAwan("turun");
    setCrowd("minggir", 2.2, 0, [[-3, 4, 4.5]]);
    pengasap.position.set(-0.6, 0.8, -2.4);
    penjaga.show(-1.6, 0, -2.2, pawangPose({ turn: 0.7, look: [0.6, -16], kontakR: [-0.95, 1.62, -2.38] }));
    wali.show(3.9, 0, -1.4, { expr: "kaget", sweat: true, look: [-0.7, -18], lean: -0.16, armL: [95, 450] });
    muka[0].show(-3.6, 0, -0.6, { expr: "kaget", look: [0.8, -18], armR: [555, 400] });
    muka[4].show(3.0, 0, 0.4, { expr: "penasaran", look: [-0.5, -20], armR: [520, 420] });
    setAsap([-0.6, 2.0, -2.4], [1.0, 3.8, -4.0], { n: 18, besar: 2.2, pekat: 0.7 });
    return [[-5.2, 8.8, 7.0], [0.7, 3.8, -4.8]];
  },
  () => {  // 11 lebah dekat di sel, bukan tidur
    keDalam();
    combDekat.visible = true; combDekat.position.set(0.4, 3.4, -2.6); combDekat.rotation.set(0, 0.22, 0);
    lebahHero.visible = true; lebahHero.scale.setScalar(1.05); lebahHero.position.set(-0.3, 3.1, -0.7);
    lebahHero.rotation.set(0.1, -0.55, 0.12);
    lebahHero2.visible = true; lebahHero2.position.set(2.3, 5.2, -1.4);
    lebahHero2.rotation.set(0, 0.7, -0.5);
    return [[-1.6, 3.6, 3.6], [0.2, 3.2, -1.6]];
  },
  () => {  // 12 ilustrasi hutan terbakar
    kota.visible = false; hutan.visible = true; awan.visible = false;
    pengasap.visible = false; labelIlustrasi = true; mood("sore");
    lebahHero.visible = true; lebahHero.scale.setScalar(0.85);
    lebahHero.position.set(-3.4, 5.2, 1.5); lebahHero.rotation.set(0.1, -0.4, 0.15);
    lebahHero2.visible = true; lebahHero2.scale.setScalar(0.6);
    lebahHero2.position.set(-4.6, 6.4, 0.2); lebahHero2.rotation.set(0.1, -0.4, -0.1);
    return [[2.5, 8.5, 10.5], [-1, 6.0, -24]];
  },
  () => {  // 13 menembus asap ke interior
    keDalam();
    setAsap([-2.5, 2.0, 6.5], [1.5, 4.6, -4.5], { n: 26, besar: 3.2, lengkung: 1.2, pekat: 0.62 });
    lebahHero.visible = true; lebahHero.position.set(1.8, 3.4, 1.5);
    lebahHero.rotation.set(0.2, 2.6, 0.2); lebahHero.scale.setScalar(0.95);
    return [[0.6, 4.4, 9.5], [-0.3, 4.2, -6]];
  },
  () => {  // 14 makro perut penuh
    keDalam();
    combDekat.visible = true; combDekat.position.set(0.6, 3.2, -3.0); combDekat.rotation.set(0, 0.3, 0);
    lebahHero.visible = true; lebahHero.scale.setScalar(1.22);
    lebahHero.position.set(0.1, 3.0, -0.4); lebahHero.rotation.set(0.06, -0.28, -0.1);
    return [[-1.2, 3.4, 3.4], [-0.2, 3.0, -1.2]];
  },
  () => {  // 15 pekerja sibuk mengemasi
    keDalam();
    lebahHero.visible = true; lebahHero.scale.setScalar(1.1);
    lebahHero.position.set(-1.8, 2.2, 0.5); lebahHero.rotation.set(0.15, 0.9, 0.1);
    lebahHero2.visible = true; lebahHero2.position.set(2.0, 4.8, -1.2);
    lebahHero2.rotation.set(0, -0.8, -0.3);
    return [[3.8, 5.6, 7.5], [-0.6, 3.6, -4]];
  },
  () => {  // 16 tubuh berat sulit menekuk, sudut rendah
    keDalam();
    combDekat.visible = true; combDekat.position.set(-0.5, 4.6, -3.4); combDekat.rotation.set(0.15, -0.2, 0);
    lebahHero.visible = true; lebahHero.scale.setScalar(1.12);
    lebahHero.position.set(0.3, 2.6, -0.2); lebahHero.rotation.set(-0.12, 0.45, 0.28);
    return [[2.2, 1.4, 3.8], [-0.2, 3.0, -1.4]];
  },
  () => {  // 17 asap menutup bau alarm di lorong
    keDalam();
    setAsap([-4.5, 2.2, 3.5], [3.5, 5.6, -5.5], { n: 32, besar: 4.2, lengkung: 1.6, pekat: 0.8 });
    lebahHero.visible = true; lebahHero.scale.setScalar(1.2);
    lebahHero.position.set(2.2, 2.4, 1.2); lebahHero.rotation.set(0.2, 2.2, 0.15);
    return [[-0.8, 4.8, 9.0], [0.4, 4.0, -6]];
  },
  () => {  // 18 kembali sarang terbuka, belum jinak
    setAtap("samping"); setAwan("tenang", 34);
    setCrowd("minggir", 2.2, 0, [[-1.4, -2.2, 2.8], [3.4, -1.4, 2.2]]);
    penjaga.show(-1.35, 0, -2.4, pawangPose({ expr: "sinis", turn: 0.78, lean: 0.24,
      kontakR: [-0.32, 2.2, -3.35], armL: [172, 680] }));
    wali.show(2.35, 0, -2.0, { expr: "cemas", sweat: true, look: [-0.8, -8], lean: -0.14,
      armL: [100, 470], armR: [495, 680] });
    pengasap.position.set(-2.5, 0, -0.9);
    setAsap([-2.5, 1.2, -0.9], [0.4, 3.6, -3.6], { n: 14, besar: 1.7, pekat: 0.55 });
    return [[-2.6, 2.9, 3.6], [0.7, 2.7, -3.8]];
  },
  () => {  // 19 interior penuh pekerja dari atas
    keDalam();
    lebahHero.visible = true; lebahHero.scale.setScalar(1.0);
    lebahHero.position.set(0.5, 3.0, 2.2); lebahHero.rotation.set(0.4, 2.9, 0.1);
    return [[-3.4, 7.2, 7.4], [0.7, 3.1, -4.5]];   // di bawah langit-langit 10,2, di dalam lorong
  },
  () => {  // 20 bingkai madu raksasa di depan kerumunan
    setAtap("samping"); setAwan("tenang", 26);
    setCrowd("minggir", 2.2, 0, [[-0.6, -2.2, 3.2]]);
    tangga.visible = true; tangga.position.set(-1.28, 0, -2.55);
    bingkai.visible = true; bingkai.position.set(0.72, 3.62, -3.25);
    penjaga.show(-1.28, 1.35, -2.55, pawangPose({ expr: "tenang", bend: 0.12, turn: 0.82, look: [0.5, -16],
      kontakR: [0.02, 2.68, -3.0], kontakL: [-0.88, 2.80, -3.05] }));
    bingkai.rotation.set(-0.08, 0.22, 0.05); bingkai.scale.setScalar(1.1);
    pengasap.position.set(-2.6, 0, -1.0);
    return [[0.9, 3.2, 4.4], [-0.15, 3.0, -3.7]];
  },
  () => {  // 21 makro ratu bertanda di bingkai
    setAtap("samping"); setAwan("tenang", 12);
    setCrowd("sembunyi");
    bingkai.visible = true; bingkai.position.set(0.2, 3.1, -2.2);
    bingkai.rotation.set(-0.05, 0.3, 0.04); bingkai.scale.setScalar(1.7);
    ratuLebah.visible = true; ratuLebah.position.set(0.1, 3.2, -1.55);
    ratuLebah.rotation.set(0.08, -0.35, 0.1);
    lebahHero2.visible = true; lebahHero2.scale.setScalar(0.55);
    lebahHero2.position.set(1.9, 4.5, -1.7); lebahHero2.rotation.set(0, 0.6, -0.6);
    tangga.visible = true; tangga.position.set(-2.0, 0, 0.35);
    penjaga.show(-2.0, 0.55, 0.35, pawangPose({ bend: 0.3, turn: 0.85, look: [0.7, 6],
      armR: [560, 520], armL: [180, 700] }));
    pengasap.visible = false;
    return [[-1.5, 3.6, 3.4], [0.2, 3.15, -2.0]];
  },
  () => {  // 22 atap ditutup sebelum asap hilang
    setAtap("turun"); setAwan("tenang", 30);
    setCrowd("minggir", 2.2, 0, [[-1.3, -2.6, 2.8]]);
    tangga.visible = true; tangga.position.set(-0.92, 0, -2.45);
    penjaga.show(-0.92, 1.42, -2.45, pawangPose({ expr: "cemas", bend: 0.2, turn: 0.8, look: [0.6, -18],
      kontakR: [-0.02, 3.74, -2.9], kontakL: [-0.48, 3.70, -2.82] }));
    pengasap.position.set(-2.4, 0, -1.1);
    setAsap([-2.4, 1.2, -1.1], [0.5, 3.7, -3.8], { n: 10, besar: 1.2, pekat: 0.4 });
    return [[-0.2, 3.4, 4.2], [-0.1, 3.1, -3.9]];
  },
  () => {  // 23 sore: empat puluh kendi, nol sengatan
    mood("sore"); setAwan("tenang", 14); papan40.visible = true;
    setCrowd("penuh", 2.2, 0.5, [[4.3, -0.6, 2.8], [-1.4, -1.8, 2.4], [0, 1.2, 3.0]]);
    penjaga.show(-1.5, 0, -1.7, pawangPose({ expr: "tertawa", turn: 0.6, lean: 0.2, armR: [560, 380], armL: [180, 680] }));
    pedagang.show(1.6, 0, -0.6, { expr: "tertawa", turn: -0.5, lean: -0.18, look: [0.5, -6], armR: [560, 400], armL: [120, 560] });
    muka[0].show(3.5, 0, -0.9, { expr: "tertawa", turn: -0.6, look: [-0.6, -8], armL: [95, 420], tool: "keranjang" });
    muka[4].show(-3.3, 0, -0.4, { expr: "tertawa", look: [0.7, -12], armR: [545, 380], armL: [100, 430] });
    kendiHero.visible = true; kendiHero.position.set(0.55, 1.15, 1.25);
    pengasap.position.set(-2.7, 0, -0.6);
    mejaShot.visible = true; mejaShot.position.set(-3.0, 0, 0.4); mejaShot.rotation.y = 0.5;
    return [[-0.4, 3.2, 8.8], [1.0, 2.5, -3.5]];
  },
  () => {  // 24 gag senja: pemilik menatap pengasap kecil
    mood("sore"); setAwan("tenang", 10);
    setCrowd("minggir", 2.2, 0, [[1.2, 0.6, 3.2]]);
    wali.show(0.85, 0, 0.2, { expr: "masam", bend: -0.34, turn: -0.88, look: [-0.7, 20], lean: -0.2,
      armL: [150, 640], armR: [470, 690], feetL: [235, 1046], feetR: [430, 1046] });
    penjaga.show(-1.7, 0, -2.6, pawangPose({ expr: "sinis", look: [0.8, 0], armR: [500, 660] }));
    pengasap.position.set(-0.25, 0, 1.35); pengasap.rotation.y = -0.6;
    setAsap([-0.25, 1.25, 1.35], [-0.8, 4.2, -1.5], { n: 12, besar: 1.5, pekat: 0.5 });
    return [[-0.5, 2.2, 4.7], [0.4, 2.0, -1.8]];
  },
];

// ---------- timeline animasi (langkah 6) ----------
// Batas shot dari kata langkah 5 (kata 1-based awal tiap shot), timing nyata
// dari word boundary TTS di public/captions.json. Keadaan visual tiap shot
// persis prototipe v2 yang dipilih L; di dalam shot kamera bergerak satu
// gagasan besar (push/pull/orbit/crane/tracking), awan lebah berputar atau
// turun, asap/api/percik hidup, lebah interior bergerak, tokoh dan
// kerumunan bernapas/bergoyang, atap dan bingkai bekerja.
const AWAL_KATA = [1, 6, 14, 17, 25, 33, 38, 43, 50, 56, 70, 76, 83, 90, 94,
  101, 113, 123, 129, 136, 141, 143, 149, 160];
const BATAS = AWAL_KATA.map((k, i) => i === 0 ? 0 : data.words[k - 1].start);
BATAS.push(DURATION);
// Rezim kamera BERBEDA per shot menurut acuan (diam menahan akting, whip
// lalu tahan, orbit makro, crane, tracking, push yang berhenti), bukan satu
// rumus jarak+orbit+tinggi yang sama 24 kali.
// [jarakAwal, jarakAkhir, orbit, dYAwal, dYAkhir, waktu, geserLihat]
const KAMERA = [
  [1.02, 1.24, 0.12, -0.2, 0.8, "halus", [0, 0.2, 0]],        // 1 dolly-out ungkap festival
  [1.12, 0.99, -0.07, 0.2, 0, "tahan", [0, 0, 0]],            // 2 push lalu TAHAN akting menyalakan
  [1.38, 0.96, 0.34, 0.3, 0, "whip", [0, 0, 0]],              // 3 whip-masuk, lalu diam di wajah
  [1.30, 1.20, 0.30, 0.3, -0.1, "halus", [0, 0, 0]],           // 4 orbit makro pengasap saja
  [1.04, 1.00, -0.44, 0.1, 0, "halus", [0.6, 0, 0]],          // 5 tracking sepanjang kios
  [1.30, 0.98, -0.28, 0.2, 0, "whip", [0, 0, 0]],              // 6 whip prajurit, lalu tahan
  [1.02, 0.97, 0.05, 0, 0, "diam", [0, 0, 0]],                 // 7 DIAM: akting "jangan siram" yang bergerak
  [1.14, 1.08, 0.08, 0.3, -0.1, "halus", [0.2, -0.1, -0.2]],   // 8 pandangan mengikuti asap ke pintu
  [1.20, 1.14, 0.08, -0.9, 0.6, "aksi", [0, 0.4, 0]],          // 9 crane naik BERSAMA atap
  [0.82, 1.10, -0.20, -1.6, 1.4, "halus", [0, 0.4, 0]],        // 10 crane tinggi, awan turun
  [1.08, 0.94, 0.34, 0.2, 0, "tahan", [0, 0, 0]],              // 11 orbit pendek lalu tahan lebah
  [1.14, 0.88, 0.06, 1.0, -0.6, "halus", [0, 0, 0]],           // 12 push ke garis api
  [1.16, 0.60, 0.08, 0.3, -0.1, "halus", [0, 0, 0]],           // 13 menembus asap masuk sarang
  [1.04, 0.96, 0.10, 0, 0, "diam", [0, 0, 0]],                 // 14 DIAM makro: perut yang mengisi
  [0.94, 1.06, -0.46, -0.3, 0.5, "halus", [-0.5, 0, 0]],       // 15 tracking interior sibuk
  [1.08, 0.90, 0.16, -0.4, 0.3, "akhir", [0, 0, 0]],           // 16 tahan, push saat tubuh gagal menekuk
  [1.12, 0.78, -0.10, 0.3, 0, "halus", [0, 0, 0]],             // 17 push menembus asap lorong
  [0.88, 1.08, 0.14, -0.2, 0.4, "tahan", [0, 0, 0]],           // 18 tarik mundur lalu tahan reaksi
  [1.02, 0.92, -0.22, 0.5, -0.7, "halus", [0, -0.2, 0]],       // 19 crane turun DI DALAM lorong
  [1.22, 1.14, 0.06, -0.7, 0.55, "aksi", [0, 0.45, 0]],         // 20 naik mengikuti bingkai yang diangkat
  [1.06, 0.96, 0.18, 0.1, 0, "diam", [0.2, 0, 0]],             // 21 makro ratu, nyaris diam
  [1.18, 1.12, -0.24, 0.4, -0.1, "halus", [0, 0, 0]],          // 22 orbit atap ditutup
  [0.98, 1.14, 0.14, -0.6, 1.0, "halus", [0, 0.2, 0]],         // 23 crane pasar sore
  [1, 1, 0, 0, 0, "khusus", [0, 0, 0]],                        // 24 keyframe sendiri di animasi()
];
const waktuKamera = (p, jenis) =>
  jenis === "whip" ? ease(clamp(p / 0.16, 0, 1)) * 0.94 + p * 0.06 :
  jenis === "tahan" ? ease(clamp(p / 0.55, 0, 1)) * 0.92 + p * 0.08 :
  jenis === "diam" ? p * 0.35 :
  jenis === "akhir" ? Math.pow(p, 2.4) :
  jenis === "aksi" ? ease(clamp((p - 0.1) / 0.72, 0, 1)) :
  p * 0.35 + ease(p) * 0.65;
const out = cnv(W, H), ox = out.getContext("2d");
const bersih = cnv(W, H), bx = bersih.getContext("2d");
let frameSebelum = null, dissolveShot = -1;
const vignette = (() => { const c = cnv(W, H), x = c.getContext("2d");
  const v = x.createRadialGradient(W / 2, H * 0.46, H * 0.34, W / 2, H * 0.5, H * 0.78);
  v.addColorStop(0, "rgba(30,24,16,0)"); v.addColorStop(1, "rgba(24,18,12,0.27)");
  x.fillStyle = v; x.fillRect(0, 0, W, H); return c; })();
let aktif = -1, camDasar = null, lookDasar = null;
const dasar = new Map();
const simpan = (o) => { if (o) dasar.set(o, { p: o.position.clone(),
  r: o.rotation.clone(), s: o.scale.clone(),
  op: o.material && o.material.opacity !== undefined ? o.material.opacity : null }); };

function siapkan(i) {
  reset();
  lebahHero.scale.setScalar(1.5); lebahHero2.scale.setScalar(1.15);
  bingkai.scale.setScalar(1);
  const [cam, look] = SHOTS[i - 1]();
  camDasar = V3(cam); lookDasar = V3(look);
  camera.position.copy(camDasar); camera.lookAt(lookDasar);
  for (const c of CHARS) if (c.g.visible)
    c.plane.rotation.y = Math.atan2(camera.position.x - c.g.position.x,
      camera.position.z - c.g.position.z);
  if (crowd.visible && kota.visible) for (const o of crowdMembers) if (o.visible)
    o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
  // KONTAK TANGAN: titik dunia properti diproyeksikan lewat sinar kamera ke
  // bidang karakter, lalu lengan digambar ulang persis ke titik itu.
  scene.updateMatrixWorld(true);
  for (const c of CHARS) {
    if (!c.g.visible || (!c.pose.kontakR && !c.pose.kontakL)) continue;
    const pose = { ...c.pose };
    for (const [kunci, lengan] of [["kontakR", "armR"], ["kontakL", "armL"]]) {
      if (!pose[kunci]) continue;
      const target = V3(pose[kunci]);
      const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(
        c.plane.getWorldQuaternion(new THREE.Quaternion()));
      const bidang = new THREE.Plane().setFromNormalAndCoplanarPoint(normal,
        c.plane.getWorldPosition(new THREE.Vector3()));
      const sinar = new THREE.Ray(camera.position.clone(),
        target.clone().sub(camera.position).normalize());
      const kena = sinar.intersectPlane(bidang, new THREE.Vector3());
      if (!kena) continue;
      const lokal = c.plane.worldToLocal(kena.clone());
      pose[lengan] = [clamp((lokal.x / 2.437 + 0.5) * 800 - 80, -72, 712),
        clamp((3.225 - lokal.y) / 3.25 * 1067, 12, 1055)];
    }
    c.gambar(pose);
  }
  for (const o of crowdMembers)   // jangan ada kepala kerumunan menempel lensa
    if (Math.hypot(o.position.x - camera.position.x, o.position.z - camera.position.z) < 4.6) o.visible = false;
  dasar.clear();
  [...awanLebah, ...asapPuffs, ...lebahDalam, ...crowdMembers, ...bunting,
   ...apiGrup.children, ...hutan.children, lebahHero, lebahHero2, ratuLebah,
   pengasap, bingkai, atapSarang, apiGrup, kendiHero, tutupKendi, ...CHARS.map((c) => c.g)].forEach(simpan);
  renderer.shadowMap.needsUpdate = true;   // bayangan dihitung ulang tiap shot
  aktif = i;
}

// ============================================================
// ROMBAK ANIMASI v2 (13 Des 2026 malam) — sebab L menolak render lama:
// tokoh satu pose per shot. Sekarang pose digambar ULANG TIAP FRAME dari
// rig parametrik drawChar (lengan, kaki, kepala, badan condong/membungkuk/
// jongkok, mulut, alis, kedip, pandangan, keringat), tangan diproyeksikan
// ke titik properti yang BERGERAK tiap frame, properti hanya bergerak
// karena tangan itu, lebah berig (sayap/perut/kaki/antena/kepala), dan
// kerumunan bereaksi beda-beda. Tidak ada tableau.
// ============================================================
const S = (p, a, b) => ease(clamp((p - a) / (b - a), 0, 1));
const denyut = (p, a, b) => Math.sin(S(p, a, b) * Math.PI);       // 0 -> 1 -> 0
const titik = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
const kedipPola = (t, s) => { const q = (t + s) % 2.8; return q < 0.13 ? Math.sin(q / 0.13 * Math.PI) : 0; };
const mulutBicara = (ts, f = 4.6) =>
  Math.pow(Math.max(0, Math.sin(ts * f * 6.283)), 1.4) * (0.6 + 0.4 * Math.sin(ts * 2.1 + 1));
function poseJalanHidup(fase, extra = {}) {
  const c = Math.sin(fase), c2 = Math.cos(fase);
  return { bob: -Math.abs(c2) * 16, lean: 0.22 + c * 0.05, headTilt: c * 0.06,
    feetL: [320 + c * 128, 1046 - Math.max(0, c2) * 58],
    feetR: [320 - c * 128, 1046 - Math.max(0, -c2) * 58],
    armL: [196 - c * 62, 700 + c2 * 18], armR: [452 + c * 62, 700 - c2 * 18], ...extra };
}
function hadapKamera(c) {
  c.plane.rotation.y = Math.atan2(camera.position.x - c.g.position.x,
    camera.position.z - c.g.position.z);
  c.plane.rotation.z = 0;
  c.g.updateMatrixWorld(true);
}
function titikKontak(c, target) {   // titik dunia properti -> koordinat kanvas tokoh, TIAP frame
  const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(
    c.plane.getWorldQuaternion(new THREE.Quaternion()));
  const bidang = new THREE.Plane().setFromNormalAndCoplanarPoint(normal,
    c.plane.getWorldPosition(new THREE.Vector3()));
  const sinar = new THREE.Ray(camera.position.clone(),
    target.clone().sub(camera.position).normalize());
  const kena = sinar.intersectPlane(bidang, new THREE.Vector3());
  if (!kena) return [320, 640];
  const lokal = c.plane.worldToLocal(kena.clone());
  return [clamp((lokal.x / 2.437 + 0.5) * 800 - 80, -74, 714),
    clamp((3.225 - lokal.y) / 3.25 * 1067, 8, 1058)];
}
const benihTokoh = new Map(CHARS.map((c, i) => [c, i * 0.73 + 0.4]));
function akting(c, t, pose, kontakR = null, kontakL = null) {
  hadapKamera(c);
  const s = benihTokoh.get(c) || 0;
  if (pose.kedip === undefined) pose.kedip = kedipPola(t, s);
  pose.bob = (pose.bob || 0) + Math.sin(t * 2.2 + s * 3) * 4;          // napas
  pose.headTilt = (pose.headTilt || 0) + Math.sin(t * 1.7 + s * 5) * 0.022;
  if (pose.sweat && pose.keringat === undefined) pose.keringat = ((t * 0.9 + s) % 1);
  if (kontakR) pose.armR = titikKontak(c, kontakR);
  if (kontakL) pose.armL = titikKontak(c, kontakL);
  delete pose.kontakR; delete pose.kontakL;
  c.gambar(pose);
}
const geser = (c, dx = 0, dy = 0, dz = 0) => {
  const d = dasar.get(c.g); c.g.position.set(d.p.x + dx, d.p.y + dy, d.p.z + dz);
};
const dunia = (o, x, y, z) => { o.updateMatrixWorld(true); return o.localToWorld(new THREE.Vector3(x, y, z)); };

// rig lebah: sayap mengepak di bahu, perut mengisi/melorot/menekuk di
// pinggang, kepala mengangguk, antena melambai, kaki melangkah bergantian
function gerakLebah(b, t, { sayap = 1, perut = 1, tekuk = 0, kaki = 1, antena = 1,
  fase = 0, kepala = 0, geleng = 0 } = {}) {
  const r = b.userData.rig; if (!r) return;
  const kepak = Math.sin(t * 44 + fase) * 0.72 * sayap + (sayap < 0.3 ? -0.35 : 0);
  for (const w of r.sayap) { w.o.rotation.x = -w.sd * kepak; w.o.rotation.z = Math.sin(t * 44 + fase + 0.7) * 0.14 * sayap; }
  r.pinggang.rotation.z = tekuk + Math.sin(t * 3.4 + fase) * 0.045;
  r.pinggang.rotation.y = Math.sin(t * 2.3 + fase) * 0.06;
  const napas = 1 + Math.sin(t * 6.5 + fase) * 0.025;
  r.perut.scale.set(r.perutDasar.x * perut * napas, r.perutDasar.y * (0.9 + perut * 0.16),
    r.perutDasar.z * perut * napas);
  r.perut.position.x = r.perutPos.x - (perut - 1) * 0.16;
  r.sengat.position.x = (r.ratu ? -1.46 : -1.08) - (perut - 1) * 0.3;
  r.leher.rotation.z = kepala + Math.sin(t * 4.2 + fase) * 0.07;
  r.leher.rotation.y = geleng * Math.sin(t * 7.5 + fase) + Math.sin(t * 1.9 + fase) * 0.12;
  r.dada.scale.set(1.08, 0.98 * napas, 0.94);
  for (const a of r.antena) {
    a.o.rotation.z = Math.sin(t * 9 + fase + a.sd * 1.3) * 0.22 * antena;
    a.o.rotation.x = a.sd * Math.sin(t * 7.3 + fase) * 0.16 * antena;
  }
  for (const k of r.kaki) {
    const langkah = Math.sin(t * 10.5 + fase + k.i * 2.1 + (k.sd > 0 ? 0 : Math.PI));
    k.o.rotation.z = langkah * 0.30 * kaki;
    k.o.rotation.x = k.sd * Math.max(0, Math.cos(t * 10.5 + fase + k.i * 2.1)) * 0.18 * kaki;
  }
}

// kerumunan: mundur panik / maju takjub / melompat merayakan, tiap orang
// frekuensi, amplitudo, dan arahnya sendiri (bukan naik-turun seragam)
function kerumunanHidup(i, t, p, ts) {
  if (!crowd.visible || !kota.visible) return;
  const panik = [1, 2, 3, 4, 5, 6, 7, 8, 9].includes(i);
  const rayakan = i === 23, takjub = [10, 18, 20, 22, 24].includes(i);
  for (const o of crowdMembers) {
    if (!o.visible) continue;
    const d = dasar.get(o), k = o.userData.k;
    const ax = d.p.x - 1.15, az = d.p.z + 4.5, jauh = Math.max(0.6, Math.hypot(ax, az));
    const kuat = clamp(3.2 / jauh, 0.25, 1) * (0.6 + ((k * 7) % 1) * 0.7);
    let mundur = 0, lompat = 0;
    if (panik) { mundur = (0.25 + S(p, 0, 0.35) * 0.75) * kuat * 0.85;
      lompat = Math.abs(Math.sin(ts * (4.5 + (k % 3)) + k)) * 0.10 * kuat; }
    else if (takjub) { mundur = -S(p, 0.15, 0.8) * kuat * 0.55;
      lompat = Math.abs(Math.sin(ts * 2.6 + k)) * 0.035; }
    else if (rayakan) { lompat = Math.abs(Math.sin(ts * (5.5 + (k % 2.4)) + k * 2)) * (0.1 + ((k * 3) % 1) * 0.16); }
    o.position.set(
      d.p.x + ax / jauh * mundur + Math.sin(ts * (1.4 + (k % 1.7)) + k) * 0.09 * (panik ? 2 : 1),
      lompat,
      d.p.z + az / jauh * mundur + Math.cos(ts * 1.2 + k * 2) * 0.07);
    o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
    o.rotation.z = Math.sin(ts * (2.2 + (k % 2)) + k) * (panik ? 0.07 : rayakan ? 0.09 : 0.035);
  }
}

// AKTING PER SHOT — tiap aksi naskah diperankan tubuh, tangan menempel ke
// properti yang bergerak (A = keadaan properti frame ini)
function aktingShot(i, t, p, ts, A) {
  const PK = penjaga, WL = wali;
  const peganganUbub = () => dunia(pengasap, -0.80 + (A.tekan || 0) * 0.22, 0.66, 0);
  const badanAsap = () => dunia(pengasap, -0.18, 0.42, 0.22);
  if (i === 1) {            // pawang BERJALAN masuk, berhenti, membungkuk ke pengasap, menengadah ke awan
    const q = S(p, 0, 0.6), b = S(p, 0.6, 0.9);
    geser(PK, -0.95 * (1 - q), 0, 0.45 * (1 - q));
    if (p < 0.62) akting(PK, t, poseJalanHidup(ts * 9.5, { expr: "cemas", turn: 0.75, look: [0.7, -14], alis: -8 }));
    else akting(PK, t, { expr: p > 0.85 ? "tenang" : "cemas", bend: 0.34 * b, turn: 0.72,
      look: [0.8, lerp(-18, 10, b)], headTilt: -0.12 * (1 - b), alis: -6 + b * 8,
      feetL: [238, 1046], feetR: [430, 1046], armL: [170, 710] }, peganganUbub());
  } else if (i === 2) {     // MENYALAKAN: tiga sundutan, api menyambar, pawang tersentak mundur
    const sundut = p < 0.56 ? Math.sin(ts * 13.5) : 0;
    const mundur = S(p, 0.58, 0.78);
    geser(PK, -0.24 * mundur, Math.abs(denyut(p, 0.56, 0.72)) * 0.1, 0.22 * mundur);
    const tanganApi = [500 + sundut * 46, 600 + Math.cos(ts * 13.5) * 62];
    akting(PK, t, { expr: p < 0.56 ? "cemas" : p < 0.75 ? "kaget" : "sinis",
      bend: 0.36 - mundur * 0.3 + sundut * 0.05, crouch: 0.35 * (1 - mundur), turn: 0.8 - mundur * 0.25,
      look: [0.8, 12 - mundur * 20], headTilt: sundut * 0.05 - mundur * 0.1,
      mulut: denyut(p, 0.56, 0.78) * 0.8, alis: -14 * denyut(p, 0.56, 0.8),
      feetL: [225, 1046], feetR: [445, 1046], tool: "sundut",
      armR: titik(tanganApi, [520, 380], mundur) }, null, p < 0.6 ? badanAsap() : null);
    if (p >= 0.6) { /* tangan kiri terangkat menameng */ }
  } else if (i === 3) {     // pemilik BERTERIAK: menerjang maju, menghentak kaki, lengan mengibas, mulut membuka-menutup
    const maju = S(p, 0, 0.3), hentak = Math.sin(ts * 11);
    geser(WL, Math.sin(ts * 5.5) * 0.08, Math.abs(Math.sin(ts * 11)) * 0.07, -0.7 * (1 - maju) + 0.25 * maju);
    akting(WL, t, { expr: "teriak", sweat: true, lean: -0.3 + hentak * 0.09, bend: 0.12 + Math.abs(hentak) * 0.1,
      turn: -0.55 + Math.sin(ts * 5.5) * 0.22, look: [-0.7, -6], headTilt: Math.sin(ts * 11) * 0.09,
      mulut: 0.25 + mulutBicara(ts, 3.4) * 0.75, alis: 10,
      armR: [585 + Math.sin(ts * 11) * 55, 300 + Math.cos(ts * 11) * 125],
      armL: [60 - Math.cos(ts * 9.2) * 45, 380 + Math.sin(ts * 9.2) * 140],
      feetL: [225, 1046 - Math.max(0, hentak) * 70], feetR: [445, 1046 - Math.max(0, -hentak) * 70] });
  } else if (i === 4) {     // percik: pawang memompa pelan, menoleh ke kerumunan, batuk kena asap, kembali tenang
    const noleh = denyut(p, 0.3, 0.62), batuk = denyut(p, 0.62, 0.85);
    geser(PK, 0, 0, 0);
    akting(PK, t, { expr: batuk > 0.4 ? "cemas" : noleh > 0.5 ? "penasaran" : "tenang",
      bend: 0.3 - noleh * 0.14 + batuk * 0.22 + Math.sin(ts * 17) * 0.05 * batuk,
      turn: 0.85 - noleh * 1.15, look: [0.8 - noleh * 1.4, 8 - noleh * 16],
      headTilt: batuk * 0.18, mulut: batuk * (0.4 + Math.abs(Math.sin(ts * 17)) * 0.6),
      alis: -12 * noleh, crouch: 0.2, feetL: [230, 1046], feetR: [440, 1046] },
      peganganUbub(), badanAsap());
  } else if (i === 5) {     // pedagang MENUTUP KENDI (tutup di tangan -> mulut kendi -> ditekan+diputar), anak berjongkok sembunyi lalu mengintip, warga mundur
    const q = A.tutupQ, tekan = S(p, 0.72, 0.9);
    geser(pedagang, q * 0.42, 0, -q * 0.2);
    akting(pedagang, t, { expr: p < 0.75 ? "kaget" : "cemas", sweat: true,
      bend: 0.1 + q * 0.24 + tekan * 0.1, turn: 0.8, look: [0.6, 16], crouch: tekan * 0.25,
      headTilt: Math.sin(ts * 3) * 0.05, mulut: p < 0.3 ? 0.65 : tekan * 0.25, alis: -10,
      feetL: [225, 1046], feetR: [450, 1046] },
      tutupKendi.position.clone().add(new THREE.Vector3(0.15, 0.06, 0.08)),
      tutupKendi.position.clone().add(new THREE.Vector3(-0.15, 0.02, 0.1)));
    const sembunyi = S(p, 0.05, 0.45), intip = S(p, 0.7, 1);
    geser(muka[4], sembunyi * 0.55, 0, -sembunyi * 0.35);
    akting(muka[4], t, { expr: intip > 0.5 ? "penasaran" : "kaget",
      crouch: sembunyi * 1.5 - intip * 0.75, bend: sembunyi * 0.3, turn: -0.6,
      look: [-0.8, -14], headTilt: -0.14 * intip, mulut: (1 - intip) * 0.5,
      armR: [470, 300 + sembunyi * 60], armL: [180, 320 + sembunyi * 60],
      feetL: [255, 1046], feetR: [405, 1046] });
    const mundur = S(p, 0, 0.5);
    geser(muka[1], -mundur * 0.7, Math.abs(Math.sin(ts * 7)) * 0.05, mundur * 0.3);
    akting(muka[1], t, p < 0.5
      ? poseJalanHidup(ts * 11 + 2, { expr: "cemas", sweat: true, turn: -0.5, look: [0.6, -12],
          armL: [95, 400 + Math.sin(ts * 13) * 70], armR: [520, 430 - Math.sin(ts * 13) * 70] })
      : { expr: "cemas", sweat: true, turn: 0.6, look: [0.8, -16], lean: -0.18,
          armL: [100, 380 + Math.sin(ts * 9) * 55], armR: [530, 410 - Math.sin(ts * 9) * 55],
          mulut: 0.45 + Math.sin(ts * 9) * 0.2, feetL: [230, 1046], feetR: [435, 1046] });
  } else if (i === 6) {     // dua prajurit BERLARI masuk membawa ember, MENGANGKATNYA tinggi, ragu, saling pandang
    const lari = S(p, 0, 0.38), angkat = S(p, 0.42, 0.72), ragu = S(p, 0.78, 1);
    const goyang = Math.sin(ts * 8) * (0.3 + ragu);
    geser(prajurit, -1.05 * (1 - lari), angkat * 0.07, 0.35 * (1 - lari));
    geser(prajurit2, 1.05 * (1 - lari), angkat * 0.07, 0.35 * (1 - lari));
    if (p < 0.4) {
      akting(prajurit, t, poseJalanHidup(ts * 13, { expr: "cemas", sweat: true, turn: 0.7, look: [0.7, -10],
        tool: "ember", armR: [530, 640 + Math.sin(ts * 13) * 30] }));
      akting(prajurit2, t, poseJalanHidup(ts * 13 + 2.4, { expr: "kaget", sweat: true, turn: -0.7, look: [-0.7, -10],
        toolL: "ember", armL: [110, 640 - Math.sin(ts * 13) * 30] }));
    } else {
      akting(prajurit, t, { expr: ragu > 0.5 ? "penasaran" : "cemas", sweat: true,
        lean: 0.3 - angkat * 0.22, bend: -angkat * 0.1, crouch: (1 - angkat) * 0.4,
        turn: 0.62 - ragu * 0.5, look: [0.6, -12 - angkat * 8], headTilt: goyang * 0.05,
        mulut: angkat * 0.35 + ragu * 0.2, tool: "ember",
        armR: [560, lerp(660, 240, angkat) + goyang * 22], armL: [150, 640 - angkat * 120],
        feetL: [205, 1046], feetR: [465, 1046] });
      akting(prajurit2, t, { expr: ragu > 0.5 ? "cemas" : "kaget", sweat: true,
        lean: -0.26 + angkat * 0.2, bend: -angkat * 0.08, crouch: (1 - angkat) * 0.45,
        turn: -0.7 + ragu * 0.55, look: [-0.6, -14 - angkat * 6], headTilt: -goyang * 0.05,
        mulut: 0.3 + angkat * 0.3, toolL: "ember",
        armL: [80, lerp(660, 255, angkat) - goyang * 22], armR: [500, 660 - angkat * 110],
        feetL: [215, 1046], feetR: [455, 1046] });
    }
  } else if (i === 7) {     // TIDAK MENYIRAM: telapak "stop", geleng kepala, prajurit menurunkan ember, pawang kembali memompa
    const stop = denyut(p, 0.02, 0.62), kembali = S(p, 0.6, 0.85);
    geser(PK, 0, 0, 0);
    akting(PK, t, { expr: stop > 0.4 ? "masam" : "sinis", lean: 0.16 - stop * 0.1,
      bend: kembali * 0.22, turn: 0.42 + stop * 0.35 + Math.sin(ts * 7.5) * 0.16 * stop,
      look: [0.5 + stop * 0.4, -4], headTilt: Math.sin(ts * 7.5) * 0.07 * stop,
      mulut: stop * mulutBicara(ts, 3.2) * 0.7, alis: 8 * stop,
      feetL: [235, 1046], feetR: [440, 1046],
      armL: p < 0.62 ? [35, 265 + Math.sin(ts * 7.5) * 30] : [175, 690],
      armR: p < 0.62 ? [480, 680] : undefined },
      p < 0.62 ? null : peganganUbub());
    const turun = S(p, 0.25, 0.7);
    geser(prajurit, turun * 0.3, 0, -turun * 0.15);
    akting(prajurit, t, { expr: turun > 0.6 ? "penasaran" : "cemas", sweat: true,
      lean: -0.2 + turun * 0.12, crouch: turun * 0.3, turn: -0.7, look: [-0.7, -8],
      headTilt: 0.14 * turun, mulut: (1 - turun) * 0.4, tool: "ember",
      armR: [540, lerp(360, 680, turun)], armL: [150, 560 + Math.sin(ts * 3) * 20],
      feetL: [225, 1046], feetR: [440, 1046] });
  } else if (i === 8) {     // MEMOMPA sungguhan: ububan kempis seirama lengan dan badan, asap menyembur tiap tekanan
    const tekan = A.tekan || 0;
    geser(PK, tekan * 0.09, 0, 0);
    akting(PK, t, { expr: tekan > 0.65 ? "cemas" : "tenang",
      bend: 0.3 + tekan * 0.18, crouch: 0.25 + tekan * 0.3, turn: 0.88,
      look: [0.85, 6], headTilt: tekan * 0.08, mulut: tekan * 0.3, alis: tekan * 7,
      bob: tekan * 14, feetL: [215, 1046], feetR: [460, 1046] },
      peganganUbub(), badanAsap());
  } else if (i === 9 || i === 22) {   // ATAP di tangan: jongkok menggenggam, mengangkat/menurunkan dengan usaha, lalu mengintip / menepuk+mengusap dahi
    const q = A.atapQ, usaha = Math.sin(q * Math.PI);
    const sesudah = i === 9 ? S(p, 0.8, 1) : S(p, 0.66, 0.85);
    const usap = i === 22 ? S(p, 0.86, 0.96) : 0;
    geser(PK, 0, usaha * 0.05, 0);
    const pose = { expr: usaha > 0.35 ? "cemas" : i === 9 && sesudah > 0.5 ? "penasaran" : "tenang",
      bend: (i === 9 ? 0.34 - q * 0.2 : 0.12 + q * 0.2) + sesudah * 0.12,
      crouch: (i === 9 ? (1 - q) * 0.65 : q * 0.35) * (1 - usap), turn: 0.8,
      look: [0.65, i === 9 ? lerp(-18, 16, sesudah) : 10], headTilt: usaha * 0.07,
      mulut: usaha * 0.55, alis: usaha * 10 - sesudah * 8, sweat: usaha > 0.4,
      bob: Math.sin(ts * 21) * 5 * usaha, feetL: [240, 1046], feetR: [425, 1046] };
    if (usap > 0.3) { pose.armR = titik([520, 420], [430, 165], usap); pose.expr = "tenang"; pose.mulut = 0; }
    akting(PK, t, pose,
      usap > 0.3 ? null : dunia(atapSarang, -1.62, -0.02 + (i === 22 ? Math.abs(Math.sin(ts * 9)) * 0.14 * sesudah * (1 - usap) : 0), 1.18),
      dunia(atapSarang, -1.18, -0.04, 1.32));
  } else if (i === 10) {    // awan turun: pawang mundur mempersembahkan, pemilik melongo lalu menggaruk kepala, warga menunjuk, anak melompat
    const mundur = S(p, 0.1, 0.5), buka = S(p, 0.35, 0.75);
    geser(PK, -mundur * 0.65, 0, mundur * 0.45);
    akting(PK, t, p < 0.5
      ? poseJalanHidup(ts * 8.5, { expr: "tenang", turn: 0.7, look: [0.7, -18] })
      : { expr: "sinis", lean: 0.1, turn: 0.55, look: [0.7, -16], headTilt: -0.1,
          armR: [lerp(470, 600, buka), lerp(660, 360, buka)], armL: [lerp(190, 60, buka), lerp(680, 420, buka)],
          mulut: buka * 0.2, feetL: [230, 1046], feetR: [445, 1046] });
    const garuk = S(p, 0.62, 0.85);
    geser(WL, -S(p, 0.2, 0.7) * 0.4, Math.abs(denyut(p, 0.3, 0.5)) * 0.12, 0);
    akting(WL, t, { expr: garuk > 0.5 ? "penasaran" : "kaget", sweat: p < 0.6,
      lean: -0.16 + garuk * 0.1, turn: -0.7, look: [-0.7, -20], headTilt: -0.12 + garuk * 0.2,
      mulut: (1 - garuk) * 0.85, alis: -16,
      armL: [95, 430 + Math.sin(ts * 6) * 40],
      armR: garuk > 0.2 ? [455 + Math.sin(ts * 16) * 26, 150] : [540, 470],
      feetL: [230, 1046], feetR: [440, 1046] });
    akting(muka[0], t, { expr: "kaget", turn: 0.7, look: [0.8, -20], lean: 0.14,
      armR: [580, 300 + Math.sin(ts * 5) * 35], armL: [150, 640], mulut: 0.6,
      bob: Math.abs(Math.sin(ts * 5)) * -12, feetL: [240, 1046], feetR: [430, 1046] });
    geser(muka[4], 0, Math.abs(Math.sin(ts * 7.5)) * 0.16, 0);
    akting(muka[4], t, { expr: "tertawa", look: [-0.5, -20], turn: -0.4,
      armR: [560, 320 + Math.sin(ts * 7.5) * 60], armL: [90, 360 - Math.sin(ts * 7.5) * 60],
      feetL: [260, 1046 - Math.abs(Math.sin(ts * 7.5)) * 40], feetR: [400, 1046] });
  } else if (i === 18) {    // belum jinak: pemilik berani mendekat, dengungan menyentaknya mundur, pawang menahan
    const dekat = S(p, 0.05, 0.45), sentak = S(p, 0.5, 0.68);
    geser(WL, -dekat * 0.9 + sentak * 1.15, Math.abs(denyut(p, 0.5, 0.72)) * 0.22, dekat * 0.2);
    akting(WL, t, p < 0.48
      ? poseJalanHidup(ts * 8, { expr: "sinis", turn: -0.75, look: [-0.8, -8], armL: [90, 520] })
      : { expr: "kaget", sweat: true, lean: -0.3, bend: -0.08, turn: -0.6, look: [-0.8, -16],
          mulut: 0.9 - S(p, 0.75, 1) * 0.4, alis: -18, headTilt: -0.12,
          armL: [70, 330 + Math.sin(ts * 12) * 45], armR: [575, 360 - Math.sin(ts * 12) * 45],
          feetL: [215, 1046], feetR: [460, 1046] });
    const tahan = denyut(p, 0.35, 0.85);
    geser(PK, tahan * 0.25, 0, 0);
    akting(PK, t, { expr: tahan > 0.4 ? "masam" : "sinis", lean: 0.2, turn: 0.78 - tahan * 0.2,
      look: [0.8, -8], mulut: tahan * mulutBicara(ts, 3.6) * 0.65, alis: tahan * 8,
      armL: [175, 680], armR: p > 0.35 && p < 0.88 ? [590, 320 + Math.sin(ts * 8) * 22] : undefined,
      feetL: [235, 1046], feetR: [440, 1046] },
      p > 0.35 && p < 0.88 ? null : new THREE.Vector3(-0.32, 2.2, -3.35));
  } else if (i === 20) {    // BINGKAI diangkat tangan: jongkok menggenggam, bangkit dengan usaha, memamerkan ke kerumunan
    const q = A.bingkaiQ, usaha = Math.sin(q * Math.PI), pamer = S(p, 0.76, 1);
    geser(PK, 0, 0, 0);
    akting(PK, t, { expr: usaha > 0.35 ? "cemas" : pamer > 0.5 ? "tertawa" : "tenang",
      bend: 0.36 - q * 0.3, crouch: (1 - q) * 0.8, turn: 0.82 - pamer * 0.35,
      look: [0.65 - pamer * 0.3, lerp(8, -14, q)], headTilt: usaha * 0.08 - pamer * 0.08,
      mulut: usaha * 0.6, alis: usaha * 11, sweat: usaha > 0.4,
      bob: Math.sin(ts * 23) * 6 * usaha - pamer * 8,
      feetL: [225, 1046], feetR: [450, 1046] },
      dunia(bingkai, -1.42, 0.05, 0.18), dunia(bingkai, -1.42, -0.88, 0.18));
  } else if (i === 21) {    // MEMERIKSA RATU: mencondong dekat, menunjuk tanda merah, mengangguk puas
    const dekat = S(p, 0, 0.4), angguk = S(p, 0.68, 1);
    geser(PK, dekat * 0.35, 0, 0);
    akting(PK, t, { expr: angguk > 0.5 ? "tertawa" : "penasaran",
      bend: 0.18 + dekat * 0.26 - angguk * 0.12, turn: 0.85, look: [0.8, 4],
      headTilt: Math.sin(ts * 11) * 0.1 * angguk + 0.06, alis: -10 + angguk * 10,
      mulut: angguk * 0.25, armL: [185, 700], feetL: [240, 1046], feetR: [425, 1046] },
      ratuLebah.position.clone().add(new THREE.Vector3(-0.55, 0.35, 0.35)));
  } else if (i === 23) {    // sore terjual: pedagang MENGANGKAT KENDI, pawang bertepuk lalu menunjuk papan, pelanggan+anak melompat
    const q = A.kendiQ, tunjuk = S(p, 0.62, 0.85);
    geser(pedagang, -0.75, 0, 1.55);
    akting(pedagang, t, { expr: "tertawa", bend: 0.25 - q * 0.35, crouch: (1 - q) * 0.5,
      turn: -0.4, look: [0.3, lerp(12, -16, q)], headTilt: -q * 0.1,
      bob: Math.abs(Math.sin(ts * 6)) * -10 * q, feetL: [225, 1046], feetR: [450, 1046] },
      kendiHero.position.clone().add(new THREE.Vector3(0.34, 0.5, 0.12)),
      kendiHero.position.clone().add(new THREE.Vector3(-0.34, 0.5, 0.12)));
    const tepuk = Math.abs(Math.sin(ts * 10.5));
    geser(PK, 0.25, Math.abs(Math.sin(ts * 5.2)) * 0.06, 1.35);
    akting(PK, t, { expr: "tertawa", lean: 0.14, turn: 0.55, look: [0.7, -8],
      headTilt: Math.sin(ts * 5.2) * 0.06,
      armR: tunjuk > 0.4 ? [600, 290] : [320 + tepuk * 130, 520],
      armL: tunjuk > 0.4 ? [170, 680] : [320 - tepuk * 130, 520],
      feetL: [240, 1046 - Math.max(0, Math.sin(ts * 5.2)) * 35], feetR: [435, 1046] });
    geser(muka[0], 0, Math.abs(Math.sin(ts * 6.4 + 1)) * 0.1, 0);
    akting(muka[0], t, { expr: "tertawa", turn: -0.6, look: [-0.6, -10], tool: "keranjang",
      armL: [90, 340 + Math.sin(ts * 12.8) * 55], armR: [500, 650],
      feetL: [245, 1046], feetR: [425, 1046 - Math.abs(Math.cos(ts * 6.4)) * 40] });
    geser(muka[4], 0, Math.abs(Math.sin(ts * 8.6)) * 0.2, 0);
    akting(muka[4], t, { expr: "tertawa", look: [0.7, -12],
      armR: [565, 300 + Math.sin(ts * 17) * 65], armL: [85, 330 - Math.sin(ts * 17) * 65],
      feetL: [265, 1046 - Math.abs(Math.sin(ts * 8.6)) * 55], feetR: [400, 1046] });
  } else if (i === 24) {    // GAG 7,98 dtk, EMPAT BEAT: mendekat+menatap, menyundut pengasap+batuk, pawang datang menjelaskan, mengangkat bahu+tertawa
    const jalan = S(ts, 0.1, 1.7), jongkok = S(ts, 1.7, 2.3) * (1 - S(ts, 3.3, 4.0));
    const sundut = denyut(ts, 2.5, 3.3), batuk = denyut(ts, 3.3, 4.5);
    const paham = S(ts, 6.2, 7.2);
    geser(WL, -jalan * 0.55 + batuk * 0.35, 0, jalan * 0.55 - batuk * 0.2);
    if (ts < 1.75) akting(WL, t, poseJalanHidup(ts * 8.2, { expr: "masam", turn: -0.8, look: [-0.7, 14], alis: 9 }));
    else akting(WL, t, { expr: batuk > 0.35 ? "cemas" : paham > 0.55 ? "tertawa" : ts > 4.6 ? "penasaran" : "masam",
      bend: jongkok * 0.3 + batuk * 0.35 + Math.sin(ts * 18) * 0.06 * batuk,
      crouch: jongkok * 0.9, lean: -0.14 + paham * 0.1,
      turn: -0.85 + S(ts, 4.6, 5.6) * 0.35 + Math.sin(ts * 1.8) * 0.08 * (ts > 4.6 ? 1 : 0),
      look: [-0.75, jongkok > 0.4 ? 20 : -6], headTilt: jongkok * 0.14 + paham * Math.sin(ts * 9) * 0.06,
      mulut: batuk * (0.5 + Math.abs(Math.sin(ts * 18)) * 0.5) + (ts > 5 && ts < 6.2 ? mulutBicara(ts, 3) * 0.35 : 0),
      alis: 9 - paham * 14, sweat: batuk > 0.4,
      armR: paham > 0.3 ? [565, 400 + Math.sin(ts * 9) * 40] : [480, 680],
      armL: paham > 0.3 ? [85, 430 - Math.sin(ts * 9) * 40] : undefined,
      feetL: [230, 1046], feetR: [445, 1046] },
      null, sundut > 0.15 && paham <= 0.3 ? dunia(pengasap, 0.3, 0.95, 0.15) : null);
    const datang = S(ts, 3.9, 5.3), jelas = S(ts, 5.3, 5.8) * (1 - S(ts, 7.0, 7.7));
    geser(PK, datang * 0.35, 0, datang * 2.0);
    if (ts < 3.9) akting(PK, t, { expr: "sinis", lean: 0.12, turn: 0.7, look: [0.8, 2],
      armR: [500 + Math.sin(ts * 2.4) * 18, 660], armL: [180, 690],
      headTilt: Math.sin(ts * 2.4) * 0.05, feetL: [240, 1046], feetR: [430, 1046] });
    else if (ts < 5.35) akting(PK, t, poseJalanHidup(ts * 9 + 1, { expr: "tenang", turn: 0.65, look: [0.7, 0] }));
    else akting(PK, t, { expr: ts > 7.0 ? "tertawa" : "tenang", lean: 0.14, turn: 0.7 - S(ts, 7.0, 7.8) * 0.3,
      look: [0.75, -4 - S(ts, 7.0, 7.8) * 12], headTilt: Math.sin(ts * 6.5) * 0.06 * jelas,
      mulut: jelas * mulutBicara(ts, 4.2) * 0.75, alis: -6 * jelas,
      armR: ts > 7.0 ? [595, 300] : [470 + Math.sin(ts * 6.5) * 95, 470 + Math.cos(ts * 6.5) * 80],
      armL: [190 + Math.cos(ts * 5.4) * 55 * jelas, 600 + Math.sin(ts * 5.4) * 65 * jelas],
      feetL: [235, 1046], feetR: [440, 1046] });
  }
}

function animasi(i, t, p, ts) {
  const B = (o) => dasar.get(o);
  const A = {};
  // ---- kamera per rezim shot ----
  if (i === 24) {
    // empat beat gag: dekat pemilik (tahan) -> turun ke pengasap kecil ->
    // dua tokoh -> tarik mundur lebar festival. Bukan satu tarikan 8 detik.
    const kunci = [
      [0.0, [0.3, 2.35, 3.9], [0.7, 1.9, -0.2]],
      [1.7, [0.1, 2.25, 3.7], [0.4, 1.7, 0.2]],
      [2.6, [-1.1, 1.75, 3.9], [-0.1, 1.25, 0.7]],
      [4.4, [-1.3, 2.1, 4.3], [0.0, 1.6, 0.0]],
      [5.6, [-1.7, 2.5, 5.2], [-0.1, 1.9, -0.7]],
      [7.0, [-0.7, 3.1, 7.0], [0.2, 2.2, -2.4]],
      [8.0, [0.5, 4.3, 9.4], [0.4, 2.6, -3.8]],
    ];
    let k = 0; while (k < kunci.length - 2 && ts >= kunci[k + 1][0]) k++;
    const q = ease(clamp((ts - kunci[k][0]) / (kunci[k + 1][0] - kunci[k][0]), 0, 1));
    camera.position.lerpVectors(V3(kunci[k][1]), V3(kunci[k + 1][1]), q);
    camera.lookAt(V3(kunci[k][2]).lerp(V3(kunci[k + 1][2]), q));
  } else {
    const [z0, z1, orb, y0, y1, jenis, geserLihat] = KAMERA[i - 1];
    const e = waktuKamera(p, jenis);
    const lihat = lookDasar.clone().add(V3(geserLihat).multiplyScalar(ease(p)));
    const v = camDasar.clone().sub(lookDasar).multiplyScalar(lerp(z0, z1, e));
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), (e - (jenis === "whip" ? 0 : 0.5)) * orb * (jenis === "whip" ? 0.55 : 1) - (jenis === "whip" ? orb * 0.28 * (1 - e) : 0));
    camera.position.copy(lihat).add(v);
    camera.position.y += lerp(y0, y1, e);
    if (dalam.visible) camera.position.y = Math.min(camera.position.y, 9.3);  // jangan pernah menembus langit-langit
    camera.lookAt(lihat);
  }
  const e = p * 0.4 + ease(p) * 0.6;

  // ---- PROPERTI DIKERJAKAN TANGAN (dihitung sebelum akting, tangan menyusul) ----
  // ububan: kempis sungguhan seirama pompa
  A.tekan = i === 8 ? 0.5 - 0.5 * Math.cos(ts * 2.35 * 6.283)
    : i === 4 ? (0.5 - 0.5 * Math.cos(ts * 1.15 * 6.283)) * (1 - denyut(p, 0.62, 0.85))
    : i === 7 ? denyut(p, 0.68, 1) : i === 2 ? S(p, 0.7, 1) * 0.5 : 0;
  const ubub = pengasap.userData.ubub;
  ubub.scale.x = 1 - A.tekan * 0.45; ubub.position.x = -0.52 + A.tekan * 0.09;
  if (i === 8) { const d = B(pengasap);
    pengasap.rotation.z = d.r.z - A.tekan * 0.06;
    pengasap.position.y = d.p.y + A.tekan * 0.04; }
  if (i === 9 || i === 22) {
    const d = B(atapSarang);
    const q = i === 9 ? S(p, 0.14, 0.8) : S(p, 0.06, 0.66);
    A.atapQ = q;
    const tutup = { p: new THREE.Vector3(0, 3.58, 0), r: new THREE.Euler(0, 0, 0) };
    const dari = i === 9 ? tutup : d, ke = i === 9 ? d : tutup;
    atapSarang.position.lerpVectors(dari.p, ke.p, q);
    atapSarang.position.y += Math.sin(q * Math.PI) * 0.10;      // terangkat melewati bibir sarang
    atapSarang.rotation.set(lerp(dari.r.x, ke.r.x, q), lerp(dari.r.y, ke.r.y, q),
      lerp(dari.r.z, ke.r.z, q) + Math.sin(ts * 9) * 0.012 * Math.sin(q * Math.PI));
    slatAtas.visible = i === 9 ? q > 0.1 : q < 0.92;
  }
  if (i === 20) { const d = B(bingkai);
    const q = S(p, 0.16, 0.76); A.bingkaiQ = q;
    bingkai.position.y = d.p.y - 0.95 * (1 - q) + Math.sin(ts * 3.2) * 0.025 * S(p, 0.76, 1);
    bingkai.rotation.z = d.r.z + Math.sin(ts * 7) * 0.02 * Math.sin(q * Math.PI) + Math.sin(ts * 2.4) * 0.015;
    bingkai.rotation.y = d.r.y - S(p, 0.76, 1) * 0.14; }
  if (i === 5) {   // tutup kendi: dari tangan pedagang, melengkung ke mulut kendi, ditekan dan diputar
    const q = S(p, 0.08, 0.68); A.tutupQ = q;
    const awal = new THREE.Vector3(-0.85, 1.7, -0.1);
    const akhir = kendiHero.position.clone().add(new THREE.Vector3(0, 1.2, 0));
    tutupKendi.position.lerpVectors(awal, akhir, q);
    tutupKendi.position.y += Math.sin(q * Math.PI) * 0.42 - S(p, 0.72, 0.9) * 0.05;
    tutupKendi.rotation.y = S(p, 0.72, 1) * 1.5;
    tutupKendi.rotation.z = Math.sin(q * Math.PI) * 0.3;
    kendiHero.rotation.z = Math.sin(ts * 13) * 0.02 * denyut(p, 0.68, 0.95); }
  if (i === 23) { const d = B(kendiHero);
    const q = S(p, 0.12, 0.58); A.kendiQ = q;
    kendiHero.position.set(d.p.x, lerp(0.55, 2.05, q) + Math.abs(Math.sin(ts * 6)) * 0.07 * q, d.p.z);
    kendiHero.rotation.y = q * 0.8; kendiHero.rotation.z = Math.sin(ts * 6) * 0.05 * q; }

  // ---- awan lebah: terbang berig, shot 10 corong turun masuk, shot 18 menyentak ----
  if (awan.visible) awanLebah.forEach((b, k) => {
    if (!b.visible) return;
    const d = B(b), cepat = i <= 10 ? 0.66 : 0.3;
    const a = ts * cepat * (0.8 + (k % 5) * 0.09);
    let x = d.p.x - 1.15, z = d.p.z + 4.5, y = d.p.y;
    if (i === 10) { const f = 1 - 0.55 * S(p, 0.1, 0.95); x *= f; z *= f;
      y = lerp(d.p.y, 3.7 + (k % 7) * 0.12, S(p, 0.15 + (k % 5) * 0.07, 1)); }
    if (i === 18) { const s = denyut(p, 0.46, 0.8); x *= 1 + s * 0.5; z *= 1 + s * 0.5; y += s * 0.7; }
    b.position.set(1.15 + x * Math.cos(a) - z * Math.sin(a),
      y + Math.sin(t * 6.5 + k * 1.7) * 0.1,
      -4.5 + x * Math.sin(a) + z * Math.cos(a));
    b.rotation.y = d.r.y - a;
    b.rotation.z = d.r.z + Math.sin(t * 9 + k) * 0.2;
    gerakLebah(b, t, { sayap: 1, kaki: 0.5, fase: k * 1.37 });
  });

  // ---- asap mengalir; menyembur tiap pompa, menebal di lorong, menipis saat atap ditutup ----
  asapPuffs.forEach((o, k) => {
    if (!o.visible) return;
    const d = B(o);
    const sembur = i === 8 ? A.tekan * 0.35 : i === 24 ? denyut(ts, 3.1, 4.4) * 0.5 : 0;
    o.position.set(d.p.x + Math.sin(t * 1.4 + k * 0.9) * 0.15 + ts * 0.035 + sembur * (k % 5) * 0.08,
      d.p.y + Math.sin(t * 1.1 + k * 0.7) * 0.12 + Math.min(0.4, ts * 0.07),
      d.p.z + Math.cos(t * 1.2 + k) * 0.09);
    o.scale.copy(d.s).multiplyScalar(1 + Math.sin(t * 1.6 + k * 1.3) * 0.1 + Math.min(0.16, ts * 0.035) + sembur * 0.45);
    if (d.op !== null) o.material.opacity = d.op * (i === 17 ? 0.55 + S(p, 0, 0.6) * 0.65
      : i === 22 ? 1 - S(p, 0.3, 1) * 0.55 : i === 8 ? 0.75 + A.tekan * 0.4 : i === 1 ? 0.12 : 1);
    o.material.rotation += 0.0016;
  });

  // ---- api: bara kecil, menyambar saat disundut, percik naik ----
  if (apiGrup.visible) {
    const d = B(apiGrup);
    const tumbuh = i === 1 ? 0.14 : i === 2 ? 0.16 + S(p, 0.52, 0.74) * 1.05 - S(p, 0.8, 1) * 0.2
      : i === 8 ? 1 + A.tekan * 0.25 : 1;
    apiGrup.scale.set(d.s.x * tumbuh * (1 + Math.sin(t * 13) * 0.06),
      d.s.y * tumbuh * (1 + Math.sin(t * 17 + 1) * 0.12 + Math.sin(t * 29) * 0.05), d.s.z);
    apiGrup.children.forEach((o, k) => {
      const c = B(o); if (!c) return;
      if (k >= 5 && k < 47) { const naik = ((ts * (i === 4 ? 0.85 : 0.55) + k * 0.173) % 1);
        o.position.set(c.p.x + Math.sin(t * 5 + k) * 0.1, 0.4 + naik * 2.0, c.p.z);
        if (o.material) o.material.opacity = (1 - naik * 0.85) * (i === 1 ? 0.25 : 1); }
    });
  }
  if (hutan.visible) hutan.children.forEach((o, k) => {
    if (!o.isSprite) return;
    const d = B(o); if (!d) return;
    const besar = 0.82 + S(p, 0, 0.85) * 0.4;      // garis api membesar mendekat
    o.scale.set(d.s.x * besar * (1 + Math.sin(t * 7 + k * 2.1) * 0.08),
      d.s.y * besar * (1 + Math.sin(t * 9 + k * 1.7) * 0.12), d.s.z);
    o.position.y = d.p.y + Math.sin(t * 2 + k) * 0.16;
  });

  // ---- LEBAH PAHLAWAN: tiap shot aksi tubuhnya sendiri ----
  const hero = (b, dx, dy, dz, rz = 0, ry = 0) => { const d = B(b);
    b.position.set(d.p.x + dx, d.p.y + dy, d.p.z + dz);
    b.rotation.set(d.r.x, d.r.y + ry, d.r.z + rz); };
  if (i === 11) {          // BUKAN tidur: menggeleng, berjalan di sel, sayap berdengung
    hero(lebahHero, lerp(-0.7, 0.75, S(p, 0.15, 0.95)), Math.abs(Math.sin(ts * 10.5)) * 0.05, 0, Math.sin(ts * 5) * 0.06);
    gerakLebah(lebahHero, t, { sayap: 0.25 + denyut(p, 0.55, 0.85) * 0.85, geleng: denyut(p, 0.02, 0.4) * 0.55, kaki: 1.2 });
    hero(lebahHero2, Math.sin(ts * 1.6) * 0.5, Math.sin(ts * 4.4) * 0.14, 0, Math.sin(ts * 3) * 0.12);
    gerakLebah(lebahHero2, t, { sayap: 1, fase: 2.2 });
  } else if (i === 12) {   // melarikan diri dari hutan terbakar, melintasi frame
    hero(lebahHero, p * 8.5, Math.sin(ts * 5.2) * 0.35 - p * 0.5, p * 1.2, Math.sin(ts * 5.2) * 0.14);
    gerakLebah(lebahHero, t, { sayap: 1.15, kaki: 0.6, tekuk: 0.1 });
    hero(lebahHero2, Math.max(0, p - 0.12) * 8.5, Math.cos(ts * 4.6) * 0.3, p, -Math.sin(ts * 4.6) * 0.12);
    gerakLebah(lebahHero2, t, { sayap: 1.15, kaki: 0.6, fase: 3.1 });
  } else if (i === 13) {   // BERLARI/terbang ke sel madu
    const q = S(p, 0, 0.92);
    hero(lebahHero, -q * 1.6 + Math.sin(ts * 6) * 0.2, Math.sin(ts * 7) * 0.16 + q * 0.4, -q * 4.6, Math.sin(ts * 6) * 0.18, -q * 0.5);
    gerakLebah(lebahHero, t, { sayap: 1.2, kaki: 0.8, tekuk: 0.08 });
  } else if (i === 14) {   // MENGISI PERUT: kepala menunduk ke sel berulang, perut membengkak terlihat
    const isi = S(p, 0.06, 0.94), tunduk = Math.abs(Math.sin(ts * 5.6));
    hero(lebahHero, isi * 0.15, -isi * 0.16 + tunduk * 0.04, 0, -tunduk * 0.1);
    gerakLebah(lebahHero, t, { sayap: 0.18, perut: lerp(0.8, 1.32, isi), tekuk: isi * 0.22,
      kaki: 0.7, kepala: -0.35 - tunduk * 0.3, antena: 1.3 });
  } else if (i === 15) {   // MENGEMASI: bolak-balik antar sel, menunduk, perut makin penuh
    const ulang = Math.sin(ts * 2.5);
    hero(lebahHero, ulang * 1.5, Math.abs(Math.cos(ts * 2.5)) * 0.55, Math.cos(ts * 2.5) * 0.5, ulang * 0.16, ulang * 0.7);
    gerakLebah(lebahHero, t, { sayap: 0.5 + Math.abs(Math.cos(ts * 2.5)) * 0.7,
      perut: lerp(1.02, 1.3, p), tekuk: 0.18, kaki: 1.2, kepala: -Math.abs(Math.sin(ts * 5)) * 0.4 });
    hero(lebahHero2, -Math.sin(ts * 2.1 + 2) * 1.2, Math.abs(Math.sin(ts * 2.1)) * 0.45, 0.3, -ulang * 0.14, -ulang * 0.6);
    gerakLebah(lebahHero2, t, { sayap: 0.9, perut: lerp(0.95, 1.24, p), tekuk: 0.16, kaki: 1.1, fase: 2.6,
      kepala: -Math.abs(Math.cos(ts * 4.4)) * 0.4 });
  } else if (i === 16) {   // SULIT MENEKUK: dua usaha menekuk perut penuh, gemetar, gagal, perut melorot berat
    const usaha1 = denyut(p, 0.18, 0.48), usaha2 = denyut(p, 0.55, 0.88);
    const usaha = Math.max(usaha1, usaha2);
    hero(lebahHero, usaha * 0.12, -S(p, 0.8, 1) * 0.22 + Math.sin(ts * 26) * 0.02 * usaha, 0,
      usaha * 0.16 + Math.sin(ts * 26) * 0.03 * usaha);
    gerakLebah(lebahHero, t, { sayap: 0.2 + usaha * 1.0, perut: 1.34,
      tekuk: 0.2 + usaha * 0.42 + S(p, 0.85, 1) * 0.18, kaki: 0.5 + usaha * 1.1,
      kepala: usaha * 0.3, antena: 1 + usaha });
  } else if (i === 17) {   // bau alarm tertutup: antena meraba asap, berbalik, kembali ke sel
    const q = S(p, 0.45, 1);
    hero(lebahHero, -q * 1.8 + Math.sin(ts * 4) * 0.15, Math.sin(ts * 5.5) * 0.14 + q * 0.5, -q * 2.2,
      Math.sin(ts * 4) * 0.12, q * 1.4);
    gerakLebah(lebahHero, t, { sayap: 1.05, perut: 1.22, tekuk: 0.15, antena: 2.0, geleng: denyut(p, 0.05, 0.45) * 0.5 });
  } else if (i === 19) {   // sibuk menyelamatkan bekal: pahlawan mengitari lorong
    hero(lebahHero, Math.sin(ts * 1.9) * 1.9, Math.sin(ts * 3.8) * 0.5, Math.cos(ts * 1.9) * 1.4 - 0.6,
      Math.cos(ts * 1.9) * 0.25, Math.cos(ts * 1.9) * 0.9);
    gerakLebah(lebahHero, t, { sayap: 1.15, perut: 1.26, tekuk: 0.16, kaki: 0.8 });
  } else if (i === 21) {   // ratu BERJALAN di bingkai, antena melambai, pekerja mengiringi
    hero(ratuLebah, lerp(-0.75, 0.8, S(p, 0, 1)), Math.abs(Math.sin(ts * 9)) * 0.045, 0, Math.sin(ts * 4.5) * 0.05);
    gerakLebah(ratuLebah, t, { sayap: 0.14, kaki: 1.3, antena: 1.5, tekuk: 0.07 });
    hero(lebahHero2, -S(p, 0, 1) * 0.7, Math.sin(ts * 5) * 0.12, 0, Math.sin(ts * 3.4) * 0.1);
    gerakLebah(lebahHero2, t, { sayap: 0.8, kaki: 1, fase: 1.8 });
  } else {
    [lebahHero, lebahHero2, ratuLebah].forEach((b, k) => {
      if (!b.visible) return;
      hero(b, Math.sin(ts * 0.9 + k * 2) * 0.3, Math.sin(t * 5.2 + k * 2.4) * 0.09, Math.cos(ts * 0.7 + k) * 0.12);
      gerakLebah(b, t, { sayap: 1, fase: k * 2.1 });
    });
  }
  if (dalam.visible) lebahDalam.forEach((b, k) => {
    const d = B(b); if (!d) return;
    const sibuk = [13, 15, 19].includes(i) ? 1.7 : 1;
    b.position.set(d.p.x + Math.sin(ts * 0.85 * sibuk + k * 1.9) * 0.42 * sibuk,
      d.p.y + Math.sin(t * 4.6 + k * 2.2) * 0.09 + Math.abs(Math.cos(ts * 0.85 * sibuk + k)) * 0.16 * sibuk,
      d.p.z + Math.cos(ts * 0.7 * sibuk + k) * 0.2 * sibuk);
    b.rotation.y = d.r.y + Math.cos(ts * 0.85 * sibuk + k * 1.9) * 0.55;
    b.rotation.z = d.r.z + Math.sin(t * 3.6 + k) * 0.09;
    gerakLebah(b, t, { sayap: k % 3 ? 1 : 0.3, perut: i >= 14 ? 1.18 : 1.0,
      tekuk: i >= 14 ? 0.14 : 0.04, kaki: 1.1, fase: k * 1.73,
      kepala: -Math.abs(Math.sin(ts * 4.4 + k)) * 0.3 });
  });

  // ---- tokoh diperankan + kerumunan bereaksi ----
  aktingShot(i, t, p, ts, A);
  kerumunanHidup(i, t, p, ts);
  for (const f of bunting) {
    f.rotation.y = f.userData.base + Math.sin(t * 2.6 + f.userData.k) * 0.34;
    f.rotation.x = Math.sin(t * 3.4 + f.userData.k * 2) * 0.12;
    const wp = new THREE.Vector3(); f.getWorldPosition(wp);
    f.visible = wp.distanceTo(camera.position) > 3.4;
  }
}

window.meta = () => ({ duration: DURATION, shots: 24, batas: BATAS,
  words: data.words.length, cues: data.cues.length });
window.renderAt = (t, type = "image/png", q) => {
  t = clamp(t, 0, DURATION - 0.001);
  let i = 1; while (i < 24 && t >= BATAS[i]) i++;
  if (i !== aktif) {
    if (aktif !== -1 && [11, 13, 18, 19, 23].includes(i)) {
      frameSebelum = cnv(W, H); frameSebelum.getContext("2d").drawImage(bersih, 0, 0);
      dissolveShot = i;
    } else dissolveShot = -1;
    siapkan(i);
  }
  const p = clamp((t - BATAS[i - 1]) / Math.max(0.001, BATAS[i] - BATAS[i - 1]), 0, 1);
  animasi(i, t, p, t - BATAS[i - 1]);
  renderer.render(scene, camera);
  ox.globalAlpha = 1; ox.drawImage(renderer.domElement, 0, 0);
  const tsFrame = t - BATAS[i - 1];
  if ((i === 3 || i === 6) && tsFrame < 0.2) {   // whip: bayangan gerak mendatar
    const q = 1 - tsFrame / 0.2;
    ox.globalAlpha = 0.45 * q;
    ox.drawImage(renderer.domElement, (i === 3 ? -1 : 1) * 90 * q, 0);
    ox.globalAlpha = 0.25 * q;
    ox.drawImage(renderer.domElement, (i === 3 ? -1 : 1) * 180 * q, 0);
    ox.globalAlpha = 1;
  }
  if ([10, 12, 17, 18, 22].includes(i) && BATAS[i] - t < 0.12) { bx.globalAlpha = 1; bx.drawImage(out, 0, 0); }
  if (dissolveShot === i && frameSebelum && tsFrame < 0.3) {   // dissolve sungguhan acuan
    ox.globalAlpha = 1 - tsFrame / 0.3;
    ox.drawImage(frameSebelum, 0, 0);
    ox.globalAlpha = 1;
  }
  if ((i === 13 || i === 18) && p < 0.22) {       // asap menutup lalu membuka
    ox.fillStyle = `rgba(226,220,208,${(0.55 * (1 - p / 0.22)).toFixed(3)})`;
    ox.fillRect(0, 0, W, H);
  }
  ox.drawImage(vignette, 0, 0);
  if (labelIlustrasi) {
    ox.font = "800 40px Arial, Helvetica, sans-serif";
    const w = ox.measureText("ILUSTRASI").width + 44;
    ox.fillStyle = "rgba(246,238,218,.94)"; ox.fillRect(46, 52, w, 72);
    ox.strokeStyle = "rgba(38,34,30,.75)"; ox.lineWidth = 3; ox.strokeRect(46, 52, w, 72);
    ox.fillStyle = "#33302a"; ox.textAlign = "center"; ox.textBaseline = "middle";
    ox.fillText("ILUSTRASI", 46 + w / 2, 90);
  }
  const cue = data.cues.find((c) => t >= c.start && t < c.end)
    || [...data.cues].reverse().find((c) => t >= c.start);
  if (cue) {
    let px = 74;
    ox.font = `800 ${px}px Arial, Helvetica, sans-serif`;
    while (ox.measureText(cue.text).width > 970 && px > 40) {
      px -= 4; ox.font = `800 ${px}px Arial, Helvetica, sans-serif`;
    }
    ox.textAlign = "center"; ox.textBaseline = "middle"; ox.lineJoin = "round";
    ox.strokeStyle = "rgba(15,15,15,.92)"; ox.lineWidth = 13;
    ox.strokeText(cue.text, W / 2, H * 0.705);
    ox.fillStyle = "#ffffff"; ox.fillText(cue.text, W / 2, H * 0.705);
  }
  return out.toDataURL(type, q);
};
window.renderShot = (i) => window.renderAt((BATAS[i - 1] + BATAS[i]) / 2);
window.__ready = true;
