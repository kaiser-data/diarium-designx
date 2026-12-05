// Diarium page 1: the diary as a real 3D book (three.js r184, bundled by build.py with esbuild).
// World: Y up, the book lies on y = 0, the spine runs along Z at x = 0. 1 unit = page height.
import * as THREE from "three";

const $ = (s) => document.querySelector(s);
const IMG = {};
document.querySelectorAll("#assets img").forEach((i) => (IMG[i.dataset.k] = i));
const SND = JSON.parse($("#snd-data").textContent);
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- the week (persona Mika, fictional; places: Wikimedia Commons photos; people: generated) ----------
   Coordinates: x and w in % of page width, y in % of page height. ~word~ is crossed out in the handwriting. */
const DAYS = [
  { d: "Mon, Jun 8", place: "Milano Centrale → Varenna", ph: ["milan", "Milano", 10, 23, 54, -3],
    L: [{ p: "img", k: "photobooth", x: 67, y: 15, w: 24, rot: 5, tape: [0.5, 0, 0] },
        { p: "ticket", x: 7, y: 71, w: 58, rot: -5, col: "#2f5d8a", title: "TRENO REGIONALE", lines: ["Milano C.le  →  Varenna-Esino", "08 GIU 2026   14:25   2a cl."], num: "Carr. 7  Posto 42" },
        { p: "note", s: "10 min in Milano!!", x: 66, y: 66, size: 4.6, rot: -8, c: "red" },
        { p: "arrow", x1: 74, y1: 64, x2: 62, y2: 50, bend: 6, c: "red" }],
    t: "Ten minutes between trains. Coffee standing up at the bar (1,20 €!!) and that glass roof in the Galleria. Jo made us do the photo booth.",
    R: [{ p: "img", k: "stampMilano", x: 34, y: 42, w: 50, rot: -7, stamp: true }],
    hl: "Coffee standing up, glass roof above." },
  { d: "Tue, Jun 9", place: "Varenna → Bellagio", ph: ["como", "Lake Como", 8, 23, 50, -2],
    L: [{ p: "photo", k: "selfie-como", x: 55, y: 44, w: 37, rot: 6, frame: "print", tape: [0.5, 0, 6] },
        { p: "ticket", x: 8, y: 75, w: 46, rot: 4, col: "#2e6b5a", title: "BATTELLO", lines: ["Varenna  →  Bellagio", "corsa semplice   € 4,60"], num: "N° 0418" },
        { p: "note", s: "me + Jo", x: 62, y: 73, size: 5, rot: -6 }, { p: "heart", x: 83, y: 73, s: 3.4, c: "red" }],
    t: "Ferry with Jo from Varenna to Bellagio. The water is so green it looks ~fake~ edited. At night: jazz right on the lake, we danced barefoot on the stones.",
    R: [{ p: "ticket", x: 28, y: 43, w: 62, rot: -6, col: "#7a2e3a", title: "JAZZ SUL LAGO", lines: ["Bellagio · Lungolago", "mar 9 giugno   ore 21:00", "posto libero   € 15"], num: "N° 0093" },
        { p: "note", s: "we danced!!", x: 9, y: 63, size: 5.4, rot: -5, c: "red" }, { p: "heart", x: 50, y: 62, s: 3, c: "red" }, { p: "heart", x: 56, y: 60, s: 2.2, c: "red" }],
    hl: "Water so green it looks fake." },
  { d: "Wed, Jun 10", place: "Tre Cime di Lavaredo", ph: ["dolo", "Tre Cime", 9, 23, 56, -2],
    L: [{ p: "img", k: "edelweiss", x: 62, y: 56, w: 30, rot: 14, tape: [0.55, 0.62, -30] },
        { p: "note", s: "found it on the way down (shh)", x: 30, y: 82, size: 4.2, rot: -4 },
        { p: "arrow", x1: 64, y1: 80, x2: 72, y2: 72, bend: -4 }],
    t: "We started at six, before the buses. Fog sat in the valley and the three peaks came out of it one by one, like someone switching on lights. I didn't talk for two hours. At the rifugio a man gave me half his apple strudel because I looked like I needed it. I did.",
    R: [{ p: "star", x: 84, y: 64, s: 3.2 }, { p: "star", x: 90, y: 69, s: 2 }],
    hl: "I have never felt so light." },
  { d: "Thu, Jun 11", place: "Rifugio Auronzo, 2320 m", ph: ["rifugio", "Rifugio", 7, 23, 46, -4],
    L: [{ p: "photo", k: "group-rifugio", x: 44, y: 41, w: 49, rot: 5, frame: "print", tape: [0.5, 0, -4] },
        { p: "note", s: "the strudel crew", x: 48, y: 78, size: 5, rot: -3 }, { p: "sun", x: 18, y: 78, s: 5 }],
    t: "Rifugio soup, a wool blanket, nine hours of sleep. A boy at the next table had a stack of cards and we traded.",
    R: [{ p: "img", k: "card", x: 54, y: 32, w: 33, rot: 8, tape: [0.5, 0, 4], card: "Dolomì" },
        { p: "note", s: "my last chocolate", x: 7, y: 44, size: 4.8, rot: -4 }, { p: "note", s: "for him. worth it.", x: 9, y: 49, size: 4.8, rot: -4 },
        { p: "arrow", x1: 34, y1: 53, x2: 52, y2: 52, bend: 5 }],
    hl: "Nine hours of sleep." },
  { d: "Fri, Jun 12", place: "Vernazza", ph: ["vernazza", "Vernazza", 9, 23, 50, -2],
    L: [{ p: "photo", k: "selfie-vernazza", x: 55, y: 48, w: 37, rot: 7, frame: "print", tape: [0.5, 0, 8] },
        { p: "img", k: "firsttime", x: 8, y: 74, w: 26, rot: -12 },
        { p: "note", s: "salt hair, no regrets", x: 40, y: 85, size: 4.4, rot: -3 }],
    t: "First swim off the rocks. ~Cold~ Freezing, then perfect. Focaccia with salt on my fingers and a spritz in the sun.",
    R: [{ p: "photo", k: "focaccia", x: 40, y: 31, w: 48, rot: -4, frame: "print", tape: [0.15, 0, -40] },
        { p: "note", s: "best focaccia", x: 7, y: 58, size: 5, rot: -6, c: "red" }, { p: "note", s: "of my life", x: 10, y: 62.5, size: 5, rot: -6, c: "red" },
        { p: "arrow", x1: 30, y1: 57, x2: 42, y2: 50, bend: -5, c: "red" }],
    hl: "First swim off the rocks." },
  { d: "Sat, Jun 13", place: "Manarola", ph: ["manarola", "Manarola", 10, 23, 54, 2],
    L: [{ p: "img", k: "moon", x: 68, y: 63, w: 20, rot: -8 },
        { p: "ticket", x: 7, y: 73, w: 56, rot: -4, col: "#3a3060", title: "CINEMA SOTTO LE STELLE", lines: ["Manarola · Piazza della Chiesa", "sab 13 giugno   ore 21:30"], num: "Fila C  7" }],
    t: "Cliff path. Sunset. Quiet. Open-air cinema after, I fell asleep at the end. Jo says I snored.",
    R: [{ p: "sun", x: 74, y: 40, s: 6 }, { p: "note", s: "sunset 21:04", x: 60, y: 50, size: 4.6, rot: -4 }],
    hl: "Sunset. Quiet." },
  { d: "Sun, Jun 14", place: "La Spezia → Berlin", ph: ["train", "Train home", 9, 23, 50, -2],
    L: [{ p: "photo", k: "train-selfie", x: 52, y: 47, w: 40, rot: 6, frame: "print", tape: [0.5, 0, 4] },
        { p: "note", s: "already miss it", x: 12, y: 80, size: 5, rot: -3 }],
    t: "Seven hours to Berlin. Finally time to write it all down.",
    R: [{ p: "img", k: "stampBerlin", x: 50, y: 24, w: 38, rot: 9, stamp: true },
        { p: "ticket", x: 12, y: 52, w: 64, rot: 5, col: "#8a4a22", title: "TRENO", lines: ["La Spezia C.le  →  Berlin Hbf", "14 GIU 2026   07:12   7 h 40 min"], num: "Carr. 3  Posto 61" }],
    hl: "Time to write it all down." },
];
const PAGES = 2 + DAYS.length * 2 + 2; // 18: page 0 is pasted on the front cover, page 17 on the back board
const N = PAGES / 2 - 1; // 8 loose sheets; sheet k carries page 2k+1 (front) and 2k+2 (back)
const SPREADS = N + 1;

/* ---------- dimensions ---------- */
const H = 1, W = 0.70; // page
const PB = 0.0034; // one sheet, exaggerated a little so the stacks read
const T = N * PB; // text block
const B = 0.016; // board thickness
const WC = W + 0.032, HC = H + 0.05; // boards overhang the pages
const GAP = 0.005; // sheets are bound this far from the spine line
const Y0 = B + 0.0012; // lowest page surface (a page pasted on a board)
const SG = 0.11 * W; // the gutter: over this width a page climbs from the binding to its stack
const PIV = new THREE.Vector2(0, B + T / 2); // cover hinge
const NU = 48, NV = 8;

/* ---------- renderer, scene, lights ---------- */
const canvas = $("#gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const ANISO = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 30);

const lamp = new THREE.DirectionalLight(0xffdcb4, 2.3);
lamp.position.set(-1.5, 3.1, 1.25);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
Object.assign(lamp.shadow.camera, { left: -1.3, right: 1.3, top: 1.1, bottom: -1.1, near: 1, far: 7 });
lamp.shadow.radius = 5;
lamp.shadow.blurSamples = 16;
lamp.shadow.bias = -0.0004;
lamp.shadow.normalBias = 0.003;
scene.add(lamp, lamp.target);
scene.add(new THREE.HemisphereLight(0xfff0da, 0x2b1c10, 1.25));
scene.add(new THREE.AmbientLight(0xffe8cc, 0.12));

/* ---------- textures ---------- */
function tex(img, { srgb = true, rep = [1, 1], wrap = true } = {}) {
  const t = new THREE.Texture(img);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = ANISO;
  t.needsUpdate = true;
  return t;
}
const LT = 0.42; // one leather tile covers this many world units
const leather = (w, h) => tex(IMG.leather, { rep: [w / LT, h / LT] });
const leatherBump = (w, h) => tex(IMG.leather, { srgb: false, rep: [w / LT, h / LT] });
const leatherMat = (w, h) => new THREE.MeshStandardMaterial({ map: leather(w, h), bumpMap: leatherBump(w, h), bumpScale: 1.6, roughness: 0.62, metalness: 0 });

/* ---------- page canvases ---------- */
const CW = 1024, CH = Math.round(CW * H / W);
const cw = CW / 100, ch = CH / 100; // like CSS cqw / cqh in the 2D version
const PEN = "#2b2118", PEN_SOFT = "#5a4a3b";
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function wrapLines(g, text, max) {
  const out = []; let line = "";
  for (const w of text.split(" ")) { const t = line ? line + " " + w : w; if (g.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
function drawPaper(g, n, rnd) {
  g.save();
  const pat = g.createPattern(IMG.paper, "repeat");
  g.translate(CW / 2, CH / 2); g.rotate((rnd() - 0.5) * 0.09); const sc = 1.25 + rnd() * 0.3; g.scale(sc, sc);
  g.translate(-rnd() * 768, -rnd() * 768); g.fillStyle = pat; g.fillRect(-3000, -3000, 6000, 6000);
  g.restore();
  g.fillStyle = `rgba(${130 + rnd() * 30 | 0},${95 + rnd() * 20 | 0},50,${0.03 + rnd() * 0.05})`; g.fillRect(0, 0, CW, CH);
  for (let i = 0, k = 2 + (rnd() * 3 | 0); i < k; i++) { // foxing
    const x = rnd() * CW, y = rnd() * CH, r = 14 + rnd() * 70, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(150,100,50,${0.05 + rnd() * 0.09})`); gr.addColorStop(1, "rgba(150,100,50,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const band = (x0, y0, x1, y1, a) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(140,100,50,${a})`); gr.addColorStop(1, "rgba(140,100,50,0)"); g.fillStyle = gr; g.fillRect(0, 0, CW, CH); };
  const outerLeft = n % 2 === 0; // left pages have their outer edge on the left
  band(outerLeft ? 0 : CW, 0, outerLeft ? 50 : CW - 50, 0, 0.16);
  band(0, 0, 0, 44, 0.14); band(0, CH, 0, CH - 44, 0.14);
  const gr = g.createLinearGradient(outerLeft ? CW : 0, 0, outerLeft ? CW - CW * 0.09 : CW * 0.09, 0); // gutter
  gr.addColorStop(0, "rgba(70,45,18,.34)"); gr.addColorStop(0.35, "rgba(90,60,25,.12)"); gr.addColorStop(1, "rgba(90,60,25,0)");
  g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
}
function ink(g) { g.globalCompositeOperation = "multiply"; }
function normal(g) { g.globalCompositeOperation = "source-over"; }
const INK = { blue: "#25335c", red: "#a3352c", brown: "#3b2a1c" };
const R2 = Math.PI / 180;
// handwriting: Caveat, each word slightly off the line, each line slightly tilted; ~word~ gets crossed out
function hand(g, text, x, y, size, { c = "blue", weight = 500, maxW = 82, lh = 1.28, rot = 0, rnd = Math.random, align = "left" } = {}) {
  g.save(); ink(g); g.font = `${weight} ${size * cw}px Caveat`; g.fillStyle = INK[c] || c; g.strokeStyle = g.fillStyle; g.textBaseline = "alphabetic";
  const words = text.split(" "), lines = [[]]; let wsum = 0; const sp = g.measureText(" ").width;
  for (const w of words) { const ww = g.measureText(w.replace(/~/g, "")).width; if (wsum + ww > maxW * cw && lines[lines.length - 1].length) { lines.push([]); wsum = 0; } lines[lines.length - 1].push(w); wsum += ww + sp; }
  lines.forEach((ln, i) => {
    const lw = ln.reduce((a, w) => a + g.measureText(w.replace(/~/g, "")).width + sp, -sp);
    g.save(); g.translate(x * cw - (align === "center" ? lw / 2 : 0), y * ch + i * size * lh * cw); g.rotate((rot + (rnd() - 0.5) * 1.2) * R2);
    let cx = (rnd() - 0.5) * 0.6 * cw;
    for (const w of ln) {
      const clean = w.replace(/~/g, ""), ww = g.measureText(clean).width, dy = (rnd() - 0.5) * 0.35 * cw;
      g.globalAlpha = 0.86 + rnd() * 0.14; g.fillText(clean, cx, dy);
      if (w.startsWith("~")) { g.lineWidth = 0.32 * cw; g.beginPath(); g.moveTo(cx - 2, dy - size * 0.3 * cw); g.lineTo(cx + ww + 2, dy - size * 0.24 * cw); g.stroke(); }
      cx += ww + sp * (0.85 + rnd() * 0.4);
    }
    g.restore();
  });
  g.restore(); return lines.length;
}
// clear tape (the tesa look): glossy, see-through, zigzag torn ends
function tesa(g, cx, cy, len, rot, rnd) {
  const L = len * cw, Wt = 4.6 * cw;
  g.save(); g.translate(cx, cy); g.rotate(rot * R2); g.beginPath();
  const zz = (x0, dir) => { for (let i = 0; i <= 6; i++) g.lineTo(x0 + dir * (i % 2 ? 0.7 * cw : 0), -Wt / 2 + (Wt * i) / 6); };
  g.moveTo(-L / 2, -Wt / 2); g.lineTo(L / 2, -Wt / 2); zz(L / 2, 1); g.lineTo(-L / 2, Wt / 2);
  for (let i = 6; i >= 0; i--) g.lineTo(-L / 2 - (i % 2 ? 0.7 * cw : 0), -Wt / 2 + (Wt * i) / 6);
  g.closePath(); g.fillStyle = `rgba(250,247,232,${0.46 + rnd() * 0.1})`; g.fill();
  g.strokeStyle = "rgba(110,100,80,.32)"; g.lineWidth = 1; g.stroke();
  g.fillStyle = "rgba(255,255,255,.42)"; g.fillRect(-L / 2, -Wt * 0.22, L, Wt * 0.16);
  g.restore();
}
function shadowed(g, blur = 1.6, dy = 0.7) { g.shadowColor = "rgba(0,0,0,.32)"; g.shadowBlur = blur * cw; g.shadowOffsetY = dy * cw; }
// a printed photo: polaroid (caption space) or a plain print with a thin white border
function photo(g, k, x, y, w, rot, { frame = "polaroid", cap = "", tape = null } = {}, rnd) {
  const img = IMG[k], W = w * cw, pad = (frame === "polaroid" ? 1.8 : 1.3) * cw, iw = W - 2 * pad, H = pad + iw + (frame === "polaroid" ? 7 * cw : pad);
  g.save(); g.translate(x * cw + W / 2, y * ch + H / 2); g.rotate(rot * R2);
  shadowed(g); g.fillStyle = frame === "polaroid" ? "#f7f2e6" : "#fbf8f0"; g.fillRect(-W / 2, -H / 2, W, H); g.shadowColor = "transparent";
  const s = Math.min(img.naturalWidth, img.naturalHeight);
  g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, -W / 2 + pad, -H / 2 + pad, iw, iw);
  g.restore();
  // caption drawn in page space so it sits under the photo
  return { cx: x * cw + W / 2, cy: y * ch + H / 2, W, H };
}
function capUnder(g, box, rot, text, rnd) {
  g.save(); g.translate(box.cx, box.cy); g.rotate(rot * R2); g.translate(-box.cx, -box.cy);
  hand(g, text, box.cx / cw, (box.cy + box.H / 2 - 2.1 * cw) / ch, 4.6, { rnd, align: "center", maxW: 60, c: "brown" }); g.restore();
}
function tapeOn(g, box, rot, [fx, fy, trot], rnd) { // tape across the top edge (fy 0) or anywhere on the item
  const c = Math.cos(rot * R2), s = Math.sin(rot * R2), lx = (fx - 0.5) * box.W, ly = (fy - 0.5) * box.H;
  tesa(g, box.cx + lx * c - ly * s, box.cy + lx * s + ly * c, 16, rot + trot, rnd);
}
function cutout(g, it, rnd) { // stickers, stamps, the pressed flower, the trading card, the photo booth strip
  const img = IMG[it.k], W = it.w * cw, H = W * img.naturalHeight / img.naturalWidth;
  g.save(); g.translate(it.x * cw + W / 2, it.y * ch + H / 2); g.rotate(it.rot * R2);
  if (it.stamp) { ink(g); g.globalAlpha = 0.72; g.drawImage(img, -W / 2, -H / 2, W, H); g.globalAlpha = 0.18; g.drawImage(img, -W / 2 + 2, -H / 2 + 1.5, W, H); }
  else { shadowed(g, 0.9, 0.5); g.drawImage(img, -W / 2, -H / 2, W, H); }
  g.shadowColor = "transparent";
  if (it.card) { g.globalAlpha = 1; g.font = `600 ${W * 0.075}px Fraunces`; g.fillStyle = "#2b3a2a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(it.card, 0, H * 0.372); }
  g.restore();
  return { cx: it.x * cw + W / 2, cy: it.y * ch + H / 2, W, H };
}
// a printed ticket: coloured band, dot-matrix text, a perforated stub with notches
function ticket(g, it, rnd) {
  const W = it.w * cw, H = W * 0.4, c = document.createElement("canvas"); c.width = Math.ceil(W); c.height = Math.ceil(H);
  const t = c.getContext("2d"), stub = W * 0.76, band = H * 0.27;
  t.fillStyle = "#f3ead3"; t.fillRect(0, 0, W, H);
  t.fillStyle = it.col; t.fillRect(0, 0, W, band); t.globalAlpha = 0.9;
  t.fillStyle = "#fbf6e9"; t.font = `400 ${band * 0.56}px "Special Elite"`; t.textBaseline = "middle"; t.fillText(it.title, W * 0.05, band * 0.55);
  t.globalAlpha = 0.88; t.fillStyle = "#2a2622"; t.font = `400 ${H * 0.115}px "Special Elite"`;
  it.lines.forEach((l, i) => t.fillText(l, W * 0.05, band + H * (0.17 + i * 0.15)));
  t.save(); t.translate(stub + (W - stub) / 2, H * 0.6); t.rotate(-Math.PI / 2); t.textAlign = "center"; t.font = `400 ${H * 0.1}px "Special Elite"`; t.fillText(it.num, 0, 0); t.restore();
  t.globalAlpha = 0.75; for (let i = 0; i < 26; i++) { const bw = (rnd() < 0.5 ? 1 : 2.4) * W / 520; t.fillRect(W * 0.05 + i * W * 0.0105, H * 0.82, bw, H * 0.11); } // barcode
  t.globalAlpha = 1; t.setLineDash([H * 0.035, H * 0.035]); t.strokeStyle = "rgba(60,50,40,.55)"; t.lineWidth = 1.4; t.beginPath(); t.moveTo(stub, 0); t.lineTo(stub, H); t.stroke();
  t.globalCompositeOperation = "destination-out"; for (const yy of [0, H]) { t.beginPath(); t.arc(stub, yy, H * 0.07, 0, 7); t.fill(); }
  t.globalCompositeOperation = "multiply"; const fade = t.createLinearGradient(0, 0, W, H); fade.addColorStop(0, "rgba(255,250,235,0)"); fade.addColorStop(1, "rgba(190,160,110,.25)"); t.fillStyle = fade; t.fillRect(0, 0, W, H);
  g.save(); g.translate(it.x * cw + W / 2, it.y * ch + H / 2); g.rotate(it.rot * R2); shadowed(g, 1.1, 0.5); g.drawImage(c, -W / 2, -H / 2); g.restore();
}
function doodle(g, it, rnd) {
  const x = it.x * cw, y = it.y * ch, s = it.s * cw;
  g.save(); ink(g); g.strokeStyle = g.fillStyle = INK[it.c || "blue"]; g.lineWidth = 0.42 * cw; g.lineCap = g.lineJoin = "round"; g.globalAlpha = 0.85; g.beginPath();
  if (it.p === "heart") { g.moveTo(x, y + s * 0.35); g.bezierCurveTo(x - s, y - s * 0.3, x - s * 0.35, y - s, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.35, y - s, x + s, y - s * 0.3, x, y + s * 0.35); }
  else if (it.p === "star") { for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.42 : s; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } }
  else if (it.p === "sun") { g.arc(x, y, s * 0.4, 0, 7); for (let i = 0; i < 9; i++) { const a = (i * 2 * Math.PI) / 9 + rnd() * 0.2; g.moveTo(x + Math.cos(a) * s * 0.58, y + Math.sin(a) * s * 0.58); g.lineTo(x + Math.cos(a) * s * (0.85 + rnd() * 0.15), y + Math.sin(a) * s * (0.85 + rnd() * 0.15)); } }
  else if (it.p === "arrow") {
    const x1 = it.x1 * cw, y1 = it.y1 * ch, x2 = it.x2 * cw, y2 = it.y2 * ch, mx = (x1 + x2) / 2 + it.bend * cw, my = (y1 + y2) / 2 - it.bend * cw * 0.5;
    g.strokeStyle = INK[it.c || "blue"]; g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2);
    const a = Math.atan2(y2 - my, x2 - mx), hl = 2.2 * cw; g.moveTo(x2, y2); g.lineTo(x2 - hl * Math.cos(a - 0.45), y2 - hl * Math.sin(a - 0.45)); g.moveTo(x2, y2); g.lineTo(x2 - hl * Math.cos(a + 0.45), y2 - hl * Math.sin(a + 0.45));
  }
  g.stroke(); g.restore();
}
function items(g, list, rnd) {
  for (const it of list) {
    if (it.p === "photo") { normal(g); const b = photo(g, it.k, it.x, it.y, it.w, it.rot, it, rnd); if (it.tape) tapeOn(g, b, it.rot, it.tape, rnd); }
    else if (it.p === "img") { normal(g); const b = cutout(g, it, rnd); normal(g); if (it.tape) tapeOn(g, b, it.rot, it.tape, rnd); }
    else if (it.p === "ticket") { normal(g); ticket(g, it, rnd); }
    else if (it.p === "note") hand(g, it.s, it.x, it.y, it.size, { c: it.c || "blue", rot: it.rot, rnd, maxW: 90 });
    else doodle(g, it, rnd);
  }
}
function marker(g, text, rnd) { // the line of the day, rewritten bigger and highlighted
  const hf = 7.6, lh = 1.12; g.save(); g.font = `700 ${hf * cw}px Caveat`;
  const lines = wrapLines(g, text, 80 * cw), bottom = CH - 12 * ch;
  lines.forEach((l, i) => {
    const top = bottom - (lines.length - i) * hf * lh * cw, w = g.measureText(l).width + 3 * cw, x = 8 * cw, hlh = hf * lh * cw;
    ink(g); g.fillStyle = "rgba(241,214,103,.85)"; g.beginPath();
    g.moveTo(x + 0.6 * cw, top + hlh * 0.26); g.lineTo(x + w, top + hlh * 0.2); g.lineTo(x + w - 0.8 * cw, top + hlh * 0.96); g.lineTo(x, top + hlh * 0.98); g.closePath(); g.fill();
  });
  g.restore();
  lines.forEach((l, i) => hand(g, l, 9.5, (bottom - (lines.length - i) * hf * lh * cw + hf * lh * cw * 0.8) / ch, hf, { weight: 700, c: "brown", rnd, maxW: 95 }));
}
function drawPage(n) {
  const c = document.createElement("canvas"); c.width = CW; c.height = CH;
  const g = c.getContext("2d"), rnd = rng(n * 977 + 13);
  drawPaper(g, n, rnd);
  if (n === 0) {
    hand(g, "This diary belongs to", 50, 30, 4.6, { align: "center", rnd });
    hand(g, "Mika", 50, 40, 13, { weight: 700, align: "center", rnd, c: "brown" });
    doodle(g, { p: "heart", x: 72, y: 36, s: 3, c: "red" }, rnd);
    hand(g, "if found, please return.", 50, 52, 4.4, { align: "center", rnd });
    hand(g, "reward: one gelato", 50, 56, 4.4, { align: "center", rnd, c: "red" });
  } else if (n === 1) {
    hand(g, "Week 24", 50, 17, 15, { weight: 700, align: "center", rnd, c: "brown" });
    hand(g, "Italy by train · Jun 8–14", 50, 24, 5.4, { align: "center", rnd });
    // the route, drawn by hand
    const P = [[22, 38, "Milano"], [42, 33, "Lake Como"], [74, 41, "Dolomites"], [56, 56, "Cinque Terre"], [30, 68, "…and home to Berlin"]];
    g.save(); ink(g); g.strokeStyle = INK.blue; g.lineWidth = 0.4 * cw; g.setLineDash([1.6 * cw, 1.2 * cw]); g.lineCap = "round"; g.beginPath();
    P.forEach(([x, y], i) => { if (!i) g.moveTo(x * cw, y * ch); else { const [px, py] = P[i - 1]; g.quadraticCurveTo(((px + x) / 2 + 6) * cw, ((py + y) / 2 - 4) * ch, x * cw, y * ch); } });
    g.stroke(); g.setLineDash([]); g.fillStyle = INK.red; P.forEach(([x, y]) => { g.beginPath(); g.arc(x * cw, y * ch, 1.1 * cw, 0, 7); g.fill(); }); g.restore();
    P.forEach(([x, y, t], i) => hand(g, t, x + (i === 2 ? -10 : 3), y - 1.6, 4.4, { rnd, rot: -3, maxW: 60 }));
    doodle(g, { p: "sun", x: 80, y: 62, s: 5 }, rnd);
  } else if (n < 2 + DAYS.length * 2) {
    const d = DAYS[(n - 2) >> 1];
    if (n % 2 === 0) {
      hand(g, d.d, 9, 11, 10, { weight: 700, c: "brown", rot: -2.5, rnd });
      g.save(); ink(g); g.strokeStyle = INK.brown; g.globalAlpha = 0.7; g.lineWidth = 0.45 * cw; g.lineCap = "round"; g.beginPath(); g.moveTo(9 * cw, 13 * ch); g.quadraticCurveTo(30 * cw, 12 * ch, 52 * cw, 12.4 * ch); g.stroke(); g.restore();
      hand(g, d.place, 10, 18.5, 4.4, { rnd, rot: -1 });
      const [k, cap, x, y, w, rot] = d.ph; normal(g);
      const b = photo(g, k, x, y, w, rot, { frame: "polaroid" }, rnd); capUnder(g, b, rot, cap, rnd);
      tapeOn(g, b, rot, [0.08, 0.02, -38], rnd); tapeOn(g, b, rot, [0.92, 0.98, -38], rnd);
      items(g, d.L, rnd);
    } else {
      hand(g, d.t, 9, 10, 5.4, { rnd, maxW: 82 });
      items(g, d.R, rnd);
      marker(g, d.hl, rnd);
    }
  } else if (n === 2 + DAYS.length * 2) {
    hand(g, "Sunday evening", 50, 16, 4.6, { align: "center", rnd });
    hand(g, "Back home.", 50, 25, 9, { weight: 700, align: "center", rnd, c: "brown" });
    hand(g, "Not bad for a week with almost no time.", 50, 31, 5, { align: "center", rnd, maxW: 76 });
    hand(g, "best bits:", 14, 46, 5.4, { rnd, c: "red", weight: 700 });
    ["1. the strudel man", "2. first swim off the rocks", "3. dancing at jazz night", "4. Dolomì (the card)", "5. ~sleep~ nine hours of sleep"].forEach((t, i) => hand(g, t, 16, 53 + i * 5.6, 5, { rnd }));
    doodle(g, { p: "heart", x: 76, y: 76, s: 4, c: "red" }, rnd);
  } else {
    hand(g, "Tomorrow is a new page.", 50, 54, 6, { align: "center", rnd });
    hand(g, "Write today →", 50, 62, 6.4, { align: "center", rnd, weight: 700, c: "red" });
    g.save(); ink(g); g.strokeStyle = INK.red; g.lineWidth = 0.4 * cw; g.beginPath(); g.moveTo(32 * cw, 63.4 * ch); g.quadraticCurveTo(50 * cw, 62.6 * ch, 68 * cw, 63.6 * ch); g.stroke(); g.restore();
  }
  hand(g, String(n + 1), n % 2 === 0 ? 9 : 88, 95.5, 4.2, { rnd, c: "brown", maxW: 10 });
  normal(g);
  return c;
}

const PTEX = new Map();
const BLANK = (() => { const c = document.createElement("canvas"); c.width = c.height = 4; const g = c.getContext("2d"); g.fillStyle = "#efe3c8"; g.fillRect(0, 0, 4, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
function pageTex(n) {
  let t = PTEX.get(n);
  if (!t) {
    t = new THREE.CanvasTexture(drawPage(n));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
    if (n % 2 === 0) { t.repeat.x = -1; t.offset.x = 1; } // left pages are seen from the sheet's back
    renderer.initTexture(t);
    PTEX.set(n, t);
  }
  return t;
}
function prefetch(list) {
  const todo = list.filter((n) => n >= 0 && n < PAGES && !PTEX.has(n));
  const step = (dl) => { while (todo.length && (!dl || dl.timeRemaining() > 8)) { pageTex(todo.shift()); if (!dl) break; } if (todo.length) idle(step); };
  if (todo.length) idle(step);
}
const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(() => f(null), 30);

/* ---------- the page shape ----------
   A sheet is a strip of width W bound at the spine. Its cross-section is integrated along its width,
   so it never stretches: for arc length s the direction angle is
     a(s,z) = θ + (1−w)·gR(s) − w·gL(s) − c·sinθ·(s/W)^1.6 + tw·sinθ·(z/H)·(s/W) − st·(s/W)²
   θ: 0 = flat on the right stack, π = flat on the left. g: the climb out of the gutter onto a stack.
   c: the outer part lags (curl). tw: the bottom corner leads. st: the corner lifts as it lands. */
const RISE = new Map();
function rise(h) { // angle at the binding so that ∫0^SG sin(α(1−s/SG)²) ds = h
  if (h <= 1e-6) return 0;
  const key = Math.round(h * 1e5); if (RISE.has(key)) return RISE.get(key);
  let lo = 0, hi = 1.55;
  for (let it = 0; it < 26; it++) { const m = (lo + hi) / 2; let sum = 0; for (let j = 0; j < 24; j++) { const u = (j + 0.5) / 24; sum += Math.sin(m * (1 - u) * (1 - u)); } (sum * SG / 24 < h ? (lo = m) : (hi = m)); }
  const a = (lo + hi) / 2; RISE.set(key, a); return a;
}
const gut = (a, s) => (s < SG ? a * (1 - s / SG) ** 2 : 0);

class Sheet {
  constructor() {
    const n = (NU + 1) * (NV + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const k = j * (NU + 1) + i; uv[k * 2] = i / NU; uv[k * 2 + 1] = 1 - j / NV; }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1, c = a + 1, d = b + 1; idx.push(a, b, c, c, b, d); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const blank = BLANK;
    this.fm = new THREE.MeshStandardMaterial({ map: blank, roughness: 0.9, metalness: 0, shadowSide: THREE.DoubleSide });
    this.bm = new THREE.MeshStandardMaterial({ map: blank, roughness: 0.9, metalness: 0, side: THREE.BackSide });
    this.front = new THREE.Mesh(geo, this.fm); this.back = new THREE.Mesh(geo, this.bm);
    for (const m of [this.front, this.back]) { m.frustumCulled = false; m.receiveShadow = true; }
    this.front.castShadow = true;
    this.geo = geo; this.group = new THREE.Group(); this.group.add(this.front, this.back);
  }
  pages(f, b) { if (f != null) this.fm.map = pageTex(f); if (b != null) this.bm.map = pageTex(b); }
  shape(th, hR, hL, { c = 0, tw = 0, st = 0, rho = 0, lift = 0, sag = 0, flop = 0, prog = 0 } = {}) {
    const p = this.geo.attributes.position.array, ds = W / NU, w = th / Math.PI, sn = Math.sin(th);
    const aR = rise((1 - rho) * hR), aL = rise((1 - rho) * hL);
    const x0 = GAP * Math.cos(th), y0 = Y0 + rho * (hR * (1 - w) + hL * w) + lift;
    // curl: the free edge lags while the page lifts, then flops over and lands last;
    // twist: the corner leads early and the page flattens as it lands; sag: paper droops under its own weight
    const curlF = c * sn * (1 - flop * prog), twF = tw * sn * Math.pow(1 - prog, 0.6), sagF = sag * sn * Math.cos(th);
    for (let j = 0; j <= NV; j++) {
      const z = (j / NV - 0.5) * H, zt = z / H; let x = x0, y = y0, k = j * (NU + 1) * 3;
      p[k] = x; p[k + 1] = y; p[k + 2] = z;
      for (let i = 0; i < NU; i++) {
        const s = (i + 0.5) * ds, u = s / W;
        let a = th + (1 - w) * gut(aR, s) - w * gut(aL, s) - curlF * Math.pow(u, 1.6) + twF * zt * u - st * u * u - sagF * u * u;
        a = a < 0 ? 0 : a > Math.PI ? Math.PI : a; // never through the stacks
        x += Math.cos(a) * ds; y += Math.sin(a) * ds; k += 3; p[k] = x; p[k + 1] = y; p[k + 2] = z;
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
}
// the cross-section of a page resting on a stack of height h, as (x, y) pairs
function restCurve(h, rho) {
  const a = rise((1 - rho) * h), ds = W / NU, xs = [GAP], ys = [Y0 + rho * h];
  for (let i = 0; i < NU; i++) { const s = (i + 0.5) * ds, ang = gut(a, s); xs.push(xs[i] + Math.cos(ang) * ds); ys.push(ys[i] + Math.sin(ang) * ds); }
  return [xs, ys];
}

/* ---------- page stacks: the sheets under the top page, with page edges on the sides ---------- */
const EDGE_U = 0.32, EDGE_V = 0.034;
class Stack {
  constructor() {
    const P = NU + 1, nv = 6 * P + 4;
    this.pos = new Float32Array(nv * 3); this.uv = new Float32Array(nv * 2);
    const idx = [], NEAR = 0, FAR = 2 * P, FE = 4 * P, TOP = 4 * P + 4;
    for (let i = 0; i < NU; i++) {
      const t = NEAR + 2 * i, b = t + 1, t2 = t + 2, b2 = t + 3; idx.push(t, b, t2, t2, b, b2);
      const ft = FAR + 2 * i, fb = ft + 1, ft2 = ft + 2, fb2 = ft + 3; idx.push(ft, ft2, fb, ft2, fb2, fb);
    }
    idx.push(FE, FE + 1, FE + 2, FE + 2, FE + 1, FE + 3);
    const sides = idx.length;
    for (let i = 0; i < NU; i++) { const f = TOP + 2 * i, nr = f + 1, f2 = f + 2, n2 = f + 3; idx.push(f, nr, f2, f2, nr, n2); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("uv", new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(idx); geo.addGroup(0, sides, 0); geo.addGroup(sides, idx.length - sides, 1);
    this.geo = geo;
    this.mesh = new THREE.Mesh(geo, [STACK_SIDE, STACK_TOP]);
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  update(h, rho) {
    if (h < PB * 0.5) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    const [xs, ys] = restCurve(h, rho), P = NU + 1, p = this.pos, uv = this.uv, e = 0.0007;
    const put = (k, x, y, z, u, v) => { p[k * 3] = x; p[k * 3 + 1] = y; p[k * 3 + 2] = z; uv[k * 2] = u; uv[k * 2 + 1] = v; };
    for (let i = 0; i < P; i++) {
      const x = xs[i], yt = Math.max(B, ys[i] - e);
      put(2 * i, x, yt, H / 2, x / EDGE_U, (yt - B) / EDGE_V); put(2 * i + 1, x, B, H / 2, x / EDGE_U, 0);
      put(2 * P + 2 * i, x, yt, -H / 2, x / EDGE_U, (yt - B) / EDGE_V); put(2 * P + 2 * i + 1, x, B, -H / 2, x / EDGE_U, 0);
      put(4 * P + 4 + 2 * i, x, yt, -H / 2, x / W, 1); put(4 * P + 4 + 2 * i + 1, x, yt, H / 2, x / W, 0);
    }
    const xe = xs[P - 1], ye = ys[P - 1] - e, FE = 4 * P;
    put(FE, xe, ye, H / 2, 0.5 / EDGE_U, (ye - B) / EDGE_V); put(FE + 1, xe, B, H / 2, 0.5 / EDGE_U, 0);
    put(FE + 2, xe, ye, -H / 2, -0.5 / EDGE_U, (ye - B) / EDGE_V); put(FE + 3, xe, B, -H / 2, -0.5 / EDGE_U, 0);
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.uv.needsUpdate = true; this.geo.computeVertexNormals();
  }
}
const STACK_SIDE = new THREE.MeshStandardMaterial({ map: tex(IMG.edges), roughness: 0.95, metalness: 0, color: 0xf2e6cf });
const STACK_TOP = new THREE.MeshStandardMaterial({ map: tex(IMG.paper, { rep: [1.4, 2] }), roughness: 0.95, metalness: 0 });

/* ---------- the book ---------- */
const book = new THREE.Group(); scene.add(book);
// back board: x ∈ [0, WC]
const backBoard = new THREE.Mesh(new THREE.BoxGeometry(WC, B, HC), [leatherMat(HC, B), leatherMat(HC, B), leatherMat(WC, HC), leatherMat(WC, HC), leatherMat(WC, B), leatherMat(WC, B)]);
backBoard.castShadow = backBoard.receiveShadow = true; backBoard.position.set(WC / 2, B / 2, 0); book.add(backBoard);
// front cover, modelled where it lies when the book is open (x ∈ [−WC, 0]); the outer face points down
const coverTex = tex(IMG.cover, { wrap: false }); coverTex.center.set(0.5, 0.5); coverTex.rotation = Math.PI; // the outer face is modelled facing down
const coverMat = new THREE.MeshStandardMaterial({ map: coverTex, bumpMap: leatherBump(WC * 1.4, HC * 1.4), bumpScale: 1.2, roughness: 0.58, metalness: 0 });
const cover = new THREE.Mesh(new THREE.BoxGeometry(WC, B, HC), [leatherMat(HC, B), leatherMat(HC, B), leatherMat(WC, HC), coverMat, leatherMat(WC, B), leatherMat(WC, B)]);
cover.castShadow = cover.receiveShadow = true; cover.position.set(-WC / 2, B / 2, 0);
// everything that swings with the front cover lives in leftSide, rotated about the hinge
const leftSide = new THREE.Group(); leftSide.position.set(PIV.x, PIV.y, 0);
const leftInner = new THREE.Group(); leftInner.position.set(-PIV.x, -PIV.y, 0); leftSide.add(leftInner); book.add(leftSide);
leftInner.add(cover);
const rightStack = new Stack(), leftStack = new Stack();
book.add(rightStack.mesh); leftStack.mesh.scale.x = -1; leftInner.add(leftStack.mesh);
const rightTop = new Sheet(), leftTop = new Sheet();
rightTop.back.visible = false; leftTop.front.visible = false; rightTop.front.castShadow = leftTop.front.castShadow = false; // resting pages only receive shadows
book.add(rightTop.group); leftInner.add(leftTop.group);
// the spine: a curved leather strip between the boards; it shrinks to nothing as the cover opens flat
const SPN = 24;
const spineGeo = new THREE.BufferGeometry();
{
  const pos = new Float32Array((SPN + 1) * 4 * 3), uv = new Float32Array((SPN + 1) * 4 * 2), idx = [];
  for (let i = 0; i <= SPN; i++) {
    for (let r = 0; r < 4; r++) { const k = i * 4 + r; uv[k * 2] = (i / SPN) * 0.25 / LT; uv[k * 2 + 1] = (r & 1 ? 0 : 1) * HC / LT; }
    if (i < SPN) { const a = i * 4, b = a + 4; idx.push(a, a + 1, b, b, a + 1, b + 1); idx.push(a + 2, b + 2, a + 3, b + 2, b + 3, a + 3); idx.push(a, a + 2, b, b, a + 2, b + 2, a + 1, b + 1, a + 3, b + 1, b + 3, a + 3); }
  }
  spineGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  spineGeo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); spineGeo.setIndex(idx);
}
const spineMat = leatherMat(0.25, HC); spineMat.side = THREE.DoubleSide;
const spine = new THREE.Mesh(spineGeo, spineMat); spine.castShadow = spine.receiveShadow = true; spine.frustumCulled = false; book.add(spine);
function updateSpine(phi) {
  const span = Math.PI - phi; spine.visible = span > 0.01; if (!spine.visible) return;
  const p = spineGeo.attributes.position.array, R = B + T / 2, Ri = R - B * 0.85;
  for (let i = 0; i <= SPN; i++) {
    const a = -Math.PI / 2 - span * (i / SPN), c = Math.cos(a), s = Math.sin(a);
    const pts = [[R, HC / 2], [R, -HC / 2], [Ri, HC / 2], [Ri, -HC / 2]];
    pts.forEach(([r, z], q) => { const k = (i * 4 + q) * 3; p[k] = PIV.x + r * c; p[k + 1] = PIV.y + r * s; p[k + 2] = z; });
  }
  spineGeo.attributes.position.needsUpdate = true; spineGeo.computeVertexNormals();
}

// ground: the lamp's shadow and a soft contact shadow, on an invisible table
const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.36, color: 0x1a0d04 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.0005; ground.receiveShadow = true; scene.add(ground);
const contactTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.55, "rgba(0,0,0,.75)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
})();
const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactTex, color: 0x120800, transparent: true, opacity: 0.6, depthWrite: false }));
contact.rotation.x = -Math.PI / 2; contact.position.y = 0.0003; contact.renderOrder = -1; scene.add(contact);

/* ---------- state ---------- */
let leftCount = 0, rightCount = N, phi = 0, state = "closed", sound = true;
const turns = [], pool = [];
for (let i = 0; i < N; i++) { const s = new Sheet(); s.group.visible = false; book.add(s.group); pool.push(s); }

function restLeft() { leftStack.update(leftCount * PB, rhoOf()); leftTop.shape(Math.PI, 0, leftCount * PB, { rho: rhoOf() }); }
function restRight() { rightStack.update(rightCount * PB, rhoOf()); rightTop.shape(0, rightCount * PB, 0, { rho: rhoOf() }); }
const rhoOf = () => 1 - phi / Math.PI; // closed: pages pressed flat; open: they curve into the gutter
function setPhi(p) {
  phi = p; leftSide.rotation.z = p - Math.PI; updateSpine(p); restLeft(); restRight();
  const k = p / Math.PI; contact.scale.set(WC * (1 + k) * 1.12, HC * 1.12, 1); contact.position.x = WC / 2 * (1 - k);
}

/* ---------- turning ---------- */
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const easeOut = (k) => 1 - (1 - k) ** 3;
const TURN_MS = REDUCED ? 1 : 1150, SETTLE_MS = REDUCED ? 1 : 420;
class Turn {
  constructor(dir, { delay = 0, dur = TURN_MS, manual = false, gain = 0.7 } = {}) {
    Object.assign(this, { dir, dur, manual, gain, t0: performance.now() + delay, started: false, phase: "turn", c: 0.7, tw: 0.26, st: 0 });
    this.from = dir > 0 ? 0 : Math.PI; this.to = Math.PI - this.from; this.th = this.from;
  }
  depart() {
    this.started = true;
    if (this.dir > 0) { this.k = leftCount; rightCount--; this.hDep = (rightCount + 1) * PB; rightTop.pages(2 * this.k + 3, null); restRight(); }
    else { leftCount--; this.k = leftCount; this.hDep = (leftCount + 1) * PB; leftTop.pages(null, 2 * this.k); restLeft(); }
    this.sheet = pool.pop(); this.sheet.pages(2 * this.k + 1, 2 * this.k + 2); this.sheet.group.visible = true;
    play("page", { gain: this.gain, rate: 0.92 + Math.random() * 0.14 });
    this.shape();
  }
  shape() {
    const fwd = this.dir > 0;
    const hR = fwd ? this.hDep : (rightCount + 1) * PB, hL = fwd ? (leftCount + 1) * PB : this.hDep;
    const lift = 0.0009 * Math.sin(this.th); // never touch the stacks in flight
    const prog = fwd ? this.th / Math.PI : 1 - this.th / Math.PI;
    this.sheet.shape(this.th, hR, hL, { c: this.c * this.dir, tw: this.tw * this.dir, st: this.st * this.dir, lift, sag: 0.32, flop: this.manual ? 0.5 : 1.45, prog });
  }
  update(now) {
    if (now < this.t0) return true;
    if (!this.started) this.depart();
    if (this.phase === "turn" && !this.manual) {
      const k = Math.min(1, (now - this.t0) / this.dur);
      // a slow peel, a quick sweep, then the page floats down
      this.th = this.from + (this.to - this.from) * (this.release ? easeOut(k) : 0.5 - 0.5 * Math.cos(Math.PI * Math.pow(k, 1.22)));
      if (k >= 1) { this.th = this.to; this.phase = "settle"; this.t1 = now; }
    }
    if (this.phase === "settle") {
      const q = Math.min(1, (now - this.t1) / SETTLE_MS), back = this.to === (this.dir > 0 ? 0 : Math.PI);
      this.st = back ? 0 : 0.05 * Math.sin(Math.PI * q) * (1 - q) * (this.dur < 500 ? 0.4 : 1);
      if (q >= 1) { this.shape(); back ? this.cancel() : this.land(); return false; }
    }
    this.shape();
    return true;
  }
  land() {
    if (this.dir > 0) { leftCount++; leftTop.pages(null, 2 * this.k + 2); restLeft(); }
    else { rightCount++; rightTop.pages(2 * this.k + 1, null); restRight(); }
    this.free();
  }
  cancel() { // a drag that fell back: put the sheet back where it came from
    if (this.dir > 0) { rightCount++; rightTop.pages(2 * this.k + 1, null); restRight(); }
    else { leftCount++; leftTop.pages(null, 2 * this.k + 2); restLeft(); }
    this.free();
  }
  free() { this.sheet.group.visible = false; pool.push(this.sheet); }
}
function tickTurns(now) {
  for (let i = turns.length - 1; i >= 0; i--) if (!turns[i].update(now)) { turns.splice(i, 1); if (!turns.length) settled(); }
}
let afterTurns = null;
function settled() {
  updateUI(); const s = leftCount; prefetch([2 * s + 2, 2 * s + 3, 2 * s + 4, 2 * s + 5, 2 * s - 1, 2 * s - 2]);
  if (afterTurns) { const f = afterTurns; afterTurns = null; f(); }
}
const canTurn = () => state === "open" && !turns.length;
function turnNext() { if (canTurn() && leftCount < N) turns.push(new Turn(1)); }
function turnPrev() { if (canTurn() && leftCount > 0) turns.push(new Turn(-1)); }

/* ---------- open and close ---------- */
const tweens = [];
function tween(dur, fn, done) { tweens.push({ t0: performance.now(), dur: Math.max(1, dur), fn, done }); }
function tickTweens(now) {
  for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i], k = Math.min(1, (now - t.t0) / t.dur); t.fn(k); if (k >= 1) { tweens.splice(i, 1); t.done && t.done(); } }
}
let view = 0; // 0 = closed framing, 1 = open framing
function openBook() {
  if (state !== "closed") return; state = "opening";
  initAudio(); document.body.classList.add("open"); $("#openbtn").hidden = true;
  let thumped = false;
  tween(REDUCED ? 1 : 2000, (k) => {
    let p; // lift a little, swing over, land and bounce once
    if (k < 0.14) p = 0.055 * easeOut(k / 0.14);
    else if (k < 0.8) p = 0.055 + (Math.PI - 0.055) * ease((k - 0.14) / 0.66);
    else { const q = (k - 0.8) / 0.2; p = Math.PI - 0.045 * Math.sin(Math.PI * q) * (1 - q); if (!thumped) { thumped = true; play("close", { gain: 0.45, rate: 0.82 }); } }
    setPhi(p); view = ease(Math.min(1, k * 1.05));
  }, () => { setPhi(Math.PI); state = "open"; updateUI(); $("#next").focus({ preventScroll: true }); });
}
function closeBook() {
  if (state !== "open" || turns.length) return; state = "closing";
  const shut = () => {
    let thumped = false;
    tween(REDUCED ? 1 : 1650, (k) => {
      let p; // the cover rises, passes upright and falls faster, then a small thump
      if (k < 0.82) p = Math.PI * (1 - ease(k / 0.82) ** 1.15);
      else { const q = (k - 0.82) / 0.18; p = 0.03 * Math.sin(Math.PI * q) * (1 - q); if (!thumped) { thumped = true; play("close", { gain: 0.5, rate: 0.9 }); } }
      setPhi(Math.max(0, p)); view = 1 - ease(Math.min(1, k * 1.1));
    }, () => { setPhi(0); view = 0; state = "closed"; document.body.classList.remove("open"); $("#openbtn").hidden = false; $("#openbtn").focus({ preventScroll: true }); updateUI(); });
  };
  if (leftCount === 0) return shut();
  // riffle back: the read sheets fall back to the right, one after another, each a little quicker
  let delay = 0, dur = 720;
  for (let i = 0, n = leftCount; i < n; i++) { turns.push(new Turn(-1, { delay, dur, gain: 0.35 })); delay += 100 * 0.94 ** i; dur *= 0.965; }
  afterTurns = () => setTimeout(shut, 120);
  updateUI();
}

/* ---------- camera ---------- */
const ptr = { x: 0, y: 0, ex: 0, ey: 0 };
function fit(wf, df, elev) {
  const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const usable = Math.max(0.45, (innerHeight - 210) / innerHeight);
  return Math.max(wf / 0.8 / (2 * Math.tan(hf / 2)), (df * Math.sin(elev) + 0.16) / usable / (2 * Math.tan(vf / 2)));
}
const D2R = Math.PI / 180;
function placeCamera() {
  const phone = innerWidth < 700;
  const closed = { x: WC / 2, y: B + T, z: 0, el: (phone ? 74 : 67) * D2R }, open = { x: 0, y: B, z: 0.02, el: (phone ? 76 : 65) * D2R };
  closed.d = fit(WC + 0.08, HC, closed.el) * 1.06; open.d = fit(2 * WC + 0.06, HC, open.el) * 0.9;
  const v = view, L = (a, b) => a + (b - a) * v;
  ptr.ex += (ptr.x - ptr.ex) * 0.035; ptr.ey += (ptr.y - ptr.ey) * 0.035;
  const par = REDUCED || phone ? 0 : 1;
  const el = L(closed.el, open.el) - ptr.ey * 2.2 * D2R * par, az = ptr.ex * 3.2 * D2R * par, d = L(closed.d, open.d);
  const tx = L(closed.x, open.x), ty = L(closed.y, open.y), tz = L(closed.z, open.z);
  camera.position.set(tx + d * Math.sin(az) * Math.cos(el), ty + d * Math.sin(el), tz + d * Math.cos(az) * Math.cos(el));
  camera.lookAt(tx, ty, tz);
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener("resize", resize);

/* ---------- pointer: click or drag the pages ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitP = new THREE.Vector3();
function bookPoint(e, y) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), hitP) ? hitP.clone() : null;
}
const onBook = (p, closed) => p && Math.abs(p.z) < HC / 2 && (closed ? p.x > -0.02 && p.x < WC : Math.abs(p.x) < WC);
const proj = (x, y, z) => new THREE.Vector3(x, y, z).project(camera);
let drag = null;
canvas.addEventListener("pointermove", (e) => {
  ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1;
  if (drag) return moveDrag(e);
  const closed = state === "closed", p = bookPoint(e, closed ? 2 * B + T : Y0 + 0.01);
  let cur = "default";
  if (closed && onBook(p, true)) cur = "pointer";
  else if (canTurn() && onBook(p, false)) cur = p.x > 0 && leftCount === N ? "pointer" : (p.x > 0 ? leftCount < N : leftCount > 0) ? "grab" : "default";
  canvas.style.cursor = cur;
});
canvas.addEventListener("pointerdown", (e) => {
  initAudio();
  if (state === "closed") { if (onBook(bookPoint(e, 2 * B + T), true)) openBook(); return; }
  if (!canTurn()) return;
  const p = bookPoint(e, Y0 + 0.01); if (!onBook(p, false)) return;
  const dir = p.x > 0 ? 1 : -1;
  if (dir > 0 && leftCount === N) { location.href = "desk/"; return; }
  if ((dir > 0 && leftCount >= N) || (dir < 0 && leftCount <= 0)) return;
  // screen positions of the spine and both outer edges, to map the pointer to the sheet angle
  const y = Y0 + 0.02, s = proj(0, y, 0), r = proj(W, y, 0), l = proj(-W, y, 0);
  drag = { dir, x0: e.clientX, y0: e.clientY, moved: false, sx: s.x, rx: r.x, lx: l.x, last: performance.now(), lastTh: dir > 0 ? 0 : Math.PI, v: 0 };
  canvas.setPointerCapture(e.pointerId);
});
function moveDrag(e) {
  const d = drag;
  if (!d.moved) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6) return; d.moved = true; d.turn = new Turn(d.dir, { manual: true }); turns.push(d.turn); d.turn.update(performance.now()); canvas.style.cursor = "grabbing"; }
  const nx = (e.clientX / innerWidth) * 2 - 1, f = Math.max(-1, Math.min(1, (nx - d.sx) / ((d.rx - d.sx + d.sx - d.lx) / 2)));
  const th = Math.acos(f), now = performance.now(), dt = Math.max(1, now - d.last);
  d.v = d.v * 0.7 + 0.3 * Math.abs(th - d.lastTh) / dt * 1000; d.last = now; d.lastTh = th;
  const p = bookPoint(e, Y0 + 0.01), zt = p ? Math.max(-0.5, Math.min(0.5, p.z / H)) : 0.3;
  Object.assign(d.turn, { th, c: 0.42 + Math.min(0.3, d.v * 0.06), tw: Math.max(-0.3, Math.min(0.3, zt * 0.6)) });
}
function endDrag(e) {
  if (!drag) return; const d = drag; drag = null; canvas.style.cursor = "default";
  if (!d.moved) { d.dir > 0 ? turnNext() : turnPrev(); return; }
  const t = d.turn, goOn = d.dir > 0 ? t.th > Math.PI / 2 || d.v > 5 && t.th > 0.5 : t.th < Math.PI / 2 || d.v > 5 && t.th < Math.PI - 0.5;
  t.manual = false; t.release = true; t.from = t.th; t.to = goOn ? (d.dir > 0 ? Math.PI : 0) : (d.dir > 0 ? 0 : Math.PI);
  t.t0 = performance.now(); t.dur = REDUCED ? 1 : 260 + 560 * Math.abs(t.to - t.from) / Math.PI;
  if (goOn) play("page", { gain: 0.4, rate: 1.1 });
}
canvas.addEventListener("pointerup", endDrag); canvas.addEventListener("pointercancel", endDrag);
canvas.addEventListener("pointerleave", () => { if (!drag) { ptr.x = 0; ptr.y = 0; } });

/* ---------- sound ---------- */
let AC = null; const BUF = {};
async function initAudio() {
  if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  await Promise.all(Object.entries(SND).map(async ([k, s]) => { try { const b = Uint8Array.from(atob(s.split(",")[1]), (c) => c.charCodeAt(0)); BUF[k] = await AC.decodeAudioData(b.buffer); } catch (e) {} }));
}
function play(k, o = {}) {
  if (!sound || !AC || !BUF[k]) return; if (AC.state === "suspended") AC.resume();
  const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(), t = AC.currentTime, v = (o.gain ?? 0.8) * 0.45;
  s.buffer = BUF[k]; s.playbackRate.value = (o.rate || 1) * 0.94;
  f.type = "lowpass"; f.frequency.value = 2200; f.Q.value = 0.5;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.03);
  s.connect(f).connect(g).connect(AC.destination); s.start();
}

/* ---------- controls ---------- */
function updateUI() {
  const s = leftCount; $("#pos").textContent = `${2 * s + 1}–${2 * s + 2} of ${PAGES}`;
  $("#prev").disabled = s === 0 || state !== "open"; $("#next").disabled = s === N || state !== "open";
}
$("#openbtn").addEventListener("click", openBook);
$("#next").addEventListener("click", turnNext); $("#prev").addEventListener("click", turnPrev); $("#close").addEventListener("click", closeBook);
$("#snd").addEventListener("click", () => { sound = !sound; $("#snd").setAttribute("aria-pressed", sound); $("#snd").textContent = sound ? "Sound on" : "Sound off"; });
addEventListener("keydown", (e) => {
  if (state === "closed") { if (e.key === "ArrowRight") { initAudio(); openBook(); } return; }
  if (e.key === "ArrowRight") turnNext(); else if (e.key === "ArrowLeft") turnPrev(); else if (e.key === "Escape") closeBook();
});

/* ---------- start ---------- */
let frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  tickTweens(now); tickTurns(now); placeCamera();
  renderer.render(scene, camera); frames++;
}
window.__book = { get state() { return state; }, get spread() { return leftCount; }, get turns() { return turns.length; }, get frames() { return frames; }, openBook, closeBook, turnNext, turnPrev, renderer };
(async () => {
  await Promise.all([...document.querySelectorAll("#assets img")].map((i) => i.decode().catch(() => {})));
  await Promise.all(['500 40px Caveat', '600 40px Caveat', '700 40px Caveat', '400 40px Caveat', '600 40px Fraunces', '400 40px "Special Elite"', '500 40px Fraunces'].map((f) => document.fonts.load(f)));
  resize();
  rightTop.pages(1, null); leftTop.pages(null, 0); setPhi(0); updateUI();
  renderer.compile(scene, camera);
  requestAnimationFrame(frame);
  document.body.classList.add("ready");
  prefetch([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
})();
