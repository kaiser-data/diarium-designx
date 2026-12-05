// Diarium page 1: the diary as a real 3D book (three.js r184, bundled by build.py with esbuild).
// World: Y up, the book lies on y = 0, the spine runs along Z at x = 0. 1 unit = page height.
import * as THREE from "three";

const $ = (s) => document.querySelector(s);
const IMG = {};
document.querySelectorAll("#assets img").forEach((i) => (IMG[i.dataset.k] = i));
const SND = JSON.parse($("#snd-data").textContent);
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- the week (persona Mika, fictional; photos Wikimedia Commons) ---------- */
const DAYS = [
  { d: "Mon, Jun 8", k: "CITY · MILAN", ph: "milan", cap: "Milan", t: "Ten minutes between trains. Coffee standing up at the bar, and that glass roof in the Galleria. Milan, you were quick.", hl: "Coffee standing up, glass roof above.", stk: ["ticket", 30, 64, -8], stamp: ["stampMilano", 50, 34, 38, -7] },
  { d: "Tue, Jun 9", k: "LAKE · LAKE COMO", ph: "como", cap: "Lake Como", t: "Ferry from Varenna to Bellagio. The water is so green it looks fake.", hl: "Water so green it looks fake." },
  { d: "Wed, Jun 10", k: "HIKING · DOLOMITES", ph: "dolo", cap: "Tre Cime", t: "We started at six, before the buses. Fog sat in the valley and the three peaks came out of it one by one, like someone switching on lights. I didn't talk for two hours. At the rifugio a man gave me half his apple strudel because I looked like I needed it. I did.", hl: "I have never felt so light." },
  { d: "Thu, Jun 11", k: "HIKING · RIFUGIO AURONZO", ph: "rifugio", cap: "Rifugio", t: "Rifugio soup, a wool blanket, nine hours of sleep.", hl: "Nine hours of sleep." },
  { d: "Fri, Jun 12", k: "SEA · VERNAZZA", ph: "vernazza", cap: "Vernazza", t: "First swim off the rocks. Cold, then perfect. Focaccia with salt on my fingers.", hl: "First swim off the rocks.", stk: ["firsttime", 26, 62, -12] },
  { d: "Sat, Jun 13", k: "SEA · MANAROLA", ph: "manarola", cap: "Manarola", t: "Cliff path. Sunset. Quiet.", hl: "Sunset. Quiet.", stk: ["moon", 20, 66, -8] },
  { d: "Sun, Jun 14", k: "TRAIN · HOME", ph: "train", cap: "Train home", t: "Seven hours to Berlin. Finally time to write it all down.", hl: "Time to write it all down.", stk: ["tape", 30, 64, 6], stamp: ["stampBerlin", 40, 40, 34, 9] },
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
function photo(g, img, cap) {
  const w = 62 * cw, pad = 1.8 * cw, iw = w - 2 * pad, h = pad + iw + 7 * cw;
  g.save(); g.translate(12 * cw + w / 2, 27 * ch + h / 2); g.rotate(-2.2 * Math.PI / 180);
  g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 2.2 * cw; g.shadowOffsetY = cw;
  g.fillStyle = "#f7f2e6"; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = "transparent";
  const s = Math.min(img.naturalWidth, img.naturalHeight);
  g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, -w / 2 + pad, -h / 2 + pad, iw, iw);
  g.fillStyle = PEN; g.font = `400 ${4.4 * cw}px Caveat`; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.fillText(cap, 0, h / 2 - 2.0 * cw);
  g.rotate(-4 * Math.PI / 180); g.fillStyle = "rgba(236,222,170,.72)"; g.fillRect(-9 * cw, -h / 2 - 2.4 * cw, 18 * cw, 5 * cw); // tape
  g.restore();
}
function sticker(g, [k, wq, lq, rot]) {
  const img = IMG[k], w = wq * cw, h = w * img.naturalHeight / img.naturalWidth;
  g.save(); g.translate(lq * cw + w / 2, 72 * ch + h / 2); g.rotate(rot * Math.PI / 180);
  g.shadowColor = "rgba(0,0,0,.3)"; g.shadowBlur = 0.6 * cw; g.shadowOffsetY = 0.6 * cw;
  g.drawImage(img, -w / 2, -h / 2, w, h); g.restore();
}
function stamp(g, [k, wq, lq, tq, rot]) { // a passport stamp pressed into the paper: ink multiplies, a little uneven
  const img = IMG[k], w = wq * cw, h = w * img.naturalHeight / img.naturalWidth;
  g.save(); g.translate(lq * cw + w / 2, tq * ch + h / 2); g.rotate(rot * Math.PI / 180);
  g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.72; g.drawImage(img, -w / 2, -h / 2, w, h);
  g.globalAlpha = 0.18; g.drawImage(img, -w / 2 + 2, -h / 2 + 1.5, w, h); g.restore();
}
function centred(g, lines, font, lh, top, color) {
  g.font = font; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "top";
  lines.forEach((l, i) => g.fillText(l, CW / 2, top + i * lh));
}
function drawPage(n) {
  const c = document.createElement("canvas"); c.width = CW; c.height = CH;
  const g = c.getContext("2d"), rnd = rng(n * 977 + 13);
  drawPaper(g, n, rnd);
  if (n === 0) {
    ink(g); centred(g, ["This diary belongs to"], `400 ${2.8 * cw}px "Special Elite"`, 0, 34 * ch, PEN_SOFT);
    centred(g, ["Mika"], `400 ${7 * cw}px Caveat`, 0, 34 * ch + 4.6 * cw, PEN);
  } else if (n === 1) {
    ink(g); centred(g, ["Week 24"], `500 ${11 * cw}px Fraunces`, 0, 30 * ch, PEN);
    centred(g, ["Italy by train · Jun 8–14, 2026"], `400 ${3.2 * cw}px "Special Elite"`, 0, 30 * ch + 14 * cw, PEN_SOFT);
  } else if (n < 2 + DAYS.length * 2) {
    const d = DAYS[(n - 2) >> 1];
    if (n % 2 === 0) {
      ink(g);
      g.save(); g.translate(9 * cw, 7 * ch); g.rotate(-2.5 * Math.PI / 180);
      g.font = `600 ${10 * cw}px Caveat`; g.fillStyle = PEN; g.textBaseline = "top"; g.fillText(d.d, 0, 0);
      const tw = g.measureText(d.d).width; g.rotate(0.8 * Math.PI / 180); g.globalAlpha = 0.7; g.fillRect(0, 10.6 * cw, tw * 0.96, 0.45 * cw); g.restore();
      g.font = `400 ${2.7 * cw}px "Special Elite"`; g.fillStyle = PEN_SOFT; g.textBaseline = "top"; g.fillText(d.k, 9.5 * cw, 19 * ch);
      normal(g); photo(g, IMG[d.ph], d.cap);
      if (d.stk) sticker(g, d.stk);
    } else {
      ink(g);
      const fs = 3.6 * cw, lh = fs * 1.62; g.font = `400 ${fs}px "Special Elite"`; g.fillStyle = PEN; g.textBaseline = "top"; g.textAlign = "left";
      wrapLines(g, d.t, 82 * cw).forEach((l, i) => g.fillText(l, 9 * cw, 9 * ch + (lh - fs) / 2 + i * lh));
      if (d.stamp) stamp(g, d.stamp);
      const hf = 7.4 * cw, hlh = hf * 1.1; g.font = `700 ${hf}px Caveat`;
      const lines = wrapLines(g, d.hl, 81 * cw), bottom = CH - 13 * ch;
      lines.forEach((l, i) => {
        const top = bottom - (lines.length - i) * hlh, w = g.measureText(l).width + 3 * cw, x = 8 * cw;
        g.fillStyle = "rgba(241,214,103,.85)"; g.beginPath(); // a marker stroke, not a box
        g.moveTo(x + 0.6 * cw, top + hlh * 0.24); g.lineTo(x + w, top + hlh * 0.2); g.lineTo(x + w - 0.8 * cw, top + hlh * 0.96); g.lineTo(x, top + hlh * 0.98); g.closePath(); g.fill();
        g.fillStyle = PEN; g.textBaseline = "alphabetic"; g.fillText(l, x + 1.5 * cw, top + hlh * 0.8);
      });
    }
  } else if (n === 2 + DAYS.length * 2) {
    ink(g); centred(g, ["Sunday evening"], `400 ${2.8 * cw}px "Special Elite"`, 0, 34 * ch, PEN_SOFT);
    g.font = `400 ${7 * cw}px Caveat`;
    centred(g, wrapLines(g, "Back home. Not bad for a week with almost no time.", 76 * cw), `400 ${7 * cw}px Caveat`, 8.4 * cw, 34 * ch + 4.6 * cw, PEN);
  } else {
    ink(g); const f = `400 ${3.2 * cw}px "Special Elite"`;
    centred(g, ["Tomorrow is a new page."], f, 0, 58 * ch, PEN);
    centred(g, ["Write today →"], f, 0, 58 * ch + 10 * cw, PEN);
    g.font = f; const w = g.measureText("Write today →").width; g.fillRect(CW / 2 - w / 2, 58 * ch + 14 * cw, w, 0.3 * cw);
  }
  ink(g); g.font = `400 ${4 * cw}px Caveat`; g.fillStyle = PEN_SOFT; g.textBaseline = "alphabetic";
  g.textAlign = n % 2 === 0 ? "left" : "right"; g.fillText(String(n + 1), n % 2 === 0 ? 9 * cw : CW - 9 * cw, CH - 4.5 * ch);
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
  await Promise.all(['600 40px Caveat', '700 40px Caveat', '400 40px Caveat', '400 40px "Special Elite"', '500 40px Fraunces'].map((f) => document.fonts.load(f)));
  resize();
  rightTop.pages(1, null); leftTop.pages(null, 0); setPhi(0); updateUI();
  renderer.compile(scene, camera);
  requestAnimationFrame(frame);
  document.body.classList.add("ready");
  prefetch([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
})();
