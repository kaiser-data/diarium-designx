// Cover materials, covers and spines for every Diarium book, drawn on canvases.
// Shared by the book viewer (book3d.js) and the bookshelf (shelf.js).
// A book's look comes from book.cover: { style: "image" | "leather" | "cloth" | "kraft", color, foil, ... }.

const SIZE = 768;
function detailFrom(img, gain) { // luminance of a texture, centred on 1, as a grain map
  const c = document.createElement("canvas"); c.width = c.height = SIZE; const g = c.getContext("2d");
  g.drawImage(img, 0, 0, SIZE, SIZE); const d = g.getImageData(0, 0, SIZE, SIZE).data, out = new Float32Array(SIZE * SIZE);
  let mean = 0; for (let i = 0; i < out.length; i++) { out[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]; mean += out[i]; }
  mean /= out.length; for (let i = 0; i < out.length; i++) out[i] = 1 + ((out[i] - mean) / mean) * gain; return out;
}
function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const MAT = new Map();
// a seamless square of the cover material in the book's colour
// redraw = true paints the same canvas again (call it once the images are decoded)
export function materialCanvas(cover, IMG, redraw = false) {
  const key = cover.style + cover.color; if (MAT.has(key) && !redraw) return MAT.get(key);
  if (cover.style === "image") { MAT.set(key, IMG.leather); return IMG.leather; }
  const c = MAT.get(key) || document.createElement("canvas"); c.width = c.height = SIZE; const g = c.getContext("2d");
  const img = g.createImageData(SIZE, SIZE), px = img.data, [r, gg, b] = rgb(cover.color);
  let det;
  if (cover.style === "leather") det = detailFrom(IMG.leather, 1.1);
  else if (cover.style === "kraft") det = detailFrom(IMG.paper, 1.6);
  else { // cloth: a fine weave, period 4 px so it tiles
    det = new Float32Array(SIZE * SIZE); let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const warp = Math.sin((x / 4) * Math.PI * 2), weft = Math.sin((y / 4) * Math.PI * 2), over = ((x >> 2) + (y >> 2)) & 1;
      det[y * SIZE + x] = 1 + 0.07 * (over ? warp : weft) + (rnd() - 0.5) * 0.09;
    }
  }
  for (let i = 0; i < SIZE * SIZE; i++) { const k = det[i]; px[i * 4] = Math.min(255, r * k); px[i * 4 + 1] = Math.min(255, gg * k); px[i * 4 + 2] = Math.min(255, b * k); px[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  if (cover.style === "kraft") { // flecks in the cardboard, wrapped so the tile stays seamless
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) { const x = rnd() * SIZE, y = rnd() * SIZE, rr = 0.4 + rnd() * 1.4; g.fillStyle = `rgba(${rnd() < 0.5 ? "60,40,20" : "250,240,220"},${0.15 + rnd() * 0.3})`; for (const [dx, dy] of [[0, 0], [-SIZE, 0], [0, -SIZE]]) { g.beginPath(); g.arc(x + dx, y + dy, rr, 0, 7); g.fill(); } }
  }
  MAT.set(key, c); return c;
}
export const COVER_W = 760, COVER_H = 1092; // same ratio as the boards
function fill(g, cover, IMG, w, h) { const p = g.createPattern(materialCanvas(cover, IMG), "repeat"); g.fillStyle = p; g.fillRect(0, 0, w, h); }
function foilText(g, text, x, y, font, foil, align = "center") { // pressed foil: dark edge below, light edge above
  g.font = font; g.textAlign = align; g.textBaseline = "middle";
  g.fillStyle = "rgba(0,0,0,.35)"; g.fillText(text, x + 1.5, y + 2.5);
  g.fillStyle = foil; g.fillText(text, x, y);
  g.globalAlpha = 0.35; g.fillStyle = "#fff8e0"; g.fillText(text, x - 0.6, y - 0.8); g.globalAlpha = 1;
}
function deboss(g, x, y, w, h, col) { g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 2, w, h); g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(x, y, w, h); }
// the front cover, upright as the reader sees it
export function coverCanvas(book, IMG) {
  const cv = book.cover; if (cv.style === "image") return IMG.cover;
  const c = document.createElement("canvas"); c.width = COVER_W; c.height = COVER_H; const g = c.getContext("2d"), W = COVER_W, H = COVER_H;
  fill(g, cv, IMG, W, H);
  // worn edges and a soft light falloff
  const vg = g.createRadialGradient(W * 0.45, H * 0.4, H * 0.2, W * 0.5, H * 0.5, H * 0.75); vg.addColorStop(0, "rgba(255,245,225,.06)"); vg.addColorStop(1, "rgba(0,0,0,.28)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 0, 18, H); // hinge groove
  if (cv.style === "cloth" && !cv.band) {
    deboss(g, 70, 70, W - 140, H - 140, "rgba(255,240,220,.18)");
    foilText(g, book.title, W / 2, H * 0.4, `italic 500 96px Fraunces`, cv.foil);
    foilText(g, book.year, W / 2, H * 0.4 + 92, `500 38px Fraunces`, cv.foil);
    g.strokeStyle = cv.foil; g.globalAlpha = 0.8; g.lineWidth = 3; // a small tile ornament
    const cx = W / 2, cy = H * 0.64; for (let i = 0; i < 4; i++) { g.save(); g.translate(cx, cy); g.rotate((i * Math.PI) / 2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(26, -10, 0, -44); g.quadraticCurveTo(-26, -10, 0, 0); g.stroke(); g.restore(); }
    g.globalAlpha = 1;
  } else if (cv.band) { // canvas notebook with an elastic band near the fore-edge
    foilText(g, book.title, 70, H - 150, `600 64px Fraunces`, cv.foil, "left");
    foilText(g, book.year, 72, H - 96, `500 32px Fraunces`, cv.foil, "left");
    const bx = W - 110; g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(bx + 6, 0, 30, H); g.fillStyle = cv.band; g.fillRect(bx, 0, 30, H);
    g.fillStyle = "rgba(255,255,255,.08)"; for (let y = 0; y < H; y += 6) g.fillRect(bx, y, 30, 2);
  } else if (cv.style === "kraft") { // cardboard with a handwritten label and a few stickers
    g.save(); g.translate(W / 2, H * 0.36); g.rotate(-0.04);
    g.shadowColor = "rgba(0,0,0,.25)"; g.shadowBlur = 10; g.shadowOffsetY = 4; g.fillStyle = "#f6f0e2"; g.fillRect(-290, -110, 580, 220); g.shadowColor = "transparent";
    g.strokeStyle = "#c9b48a"; g.lineWidth = 2; g.strokeRect(-276, -96, 552, 192);
    g.fillStyle = "#25335c"; g.font = `700 70px Caveat`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(book.title, 0, -22);
    g.font = `500 44px Caveat`; g.fillText(book.year, 0, 48); g.restore();
    if (IMG.stampBerlin) { g.save(); g.translate(W * 0.62, H * 0.72); g.rotate(0.2); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.7; const s = IMG.stampBerlin, w = 300; g.drawImage(s, -w / 2, -w * s.naturalHeight / s.naturalWidth / 2, w, w * s.naturalHeight / s.naturalWidth); g.restore(); }
    g.strokeStyle = "rgba(90,55,25,.22)"; g.lineWidth = 9; g.beginPath(); g.arc(W * 0.28, H * 0.78, 70, 0.3, 5.6); g.stroke(); // coffee ring
    g.fillStyle = "#e0573f"; g.beginPath(); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 50; g.lineTo(W * 0.8 + r * Math.cos(a), H * 0.12 + r * Math.sin(a)); } g.fill();
  } else { // leather
    deboss(g, 56, 56, W - 112, H - 112, "rgba(255,230,190,.16)");
    foilText(g, book.title, W / 2, H * 0.42, `500 84px Fraunces`, cv.foil);
    foilText(g, book.year, W / 2, H * 0.42 + 80, `500 36px Fraunces`, cv.foil);
  }
  return c;
}
// the spine, upright, title running bottom to top as on most shelves
export function spineCanvas(book, IMG, thick) {
  const cv = book.cover, H = 1092, W = Math.max(60, Math.round(H * thick)), c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  if (cv.style === "image") { const p = g.createPattern(IMG.leather, "repeat"); g.fillStyle = p; g.fillRect(0, 0, W, H); } else fill(g, cv, IMG, W, H);
  const sh = g.createLinearGradient(0, 0, W, 0); sh.addColorStop(0, "rgba(0,0,0,.35)"); sh.addColorStop(0.35, "rgba(255,240,220,.08)"); sh.addColorStop(0.7, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.4)"); g.fillStyle = sh; g.fillRect(0, 0, W, H);
  const foil = cv.foil || "#d6b25e";
  if (cv.style !== "kraft") for (const y of [90, 120, H - 120, H - 90]) { g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(0, y + 3, W, 4); g.fillStyle = foil; g.globalAlpha = 0.55; g.fillRect(0, y, W, 3); g.globalAlpha = 1; }
  g.save(); g.translate(W / 2, H / 2); g.rotate(-Math.PI / 2);
  const fs = Math.min(W * 0.46, 64);
  if (cv.style === "kraft") { g.fillStyle = "#f6f0e2"; g.fillRect(-300, -W * 0.36, 600, W * 0.72); g.fillStyle = "#25335c"; g.font = `700 ${fs * 1.1}px Caveat`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(book.title, 0, 2); }
  else foilText(g, book.title, 0, 0, `${cv.style === "cloth" && !cv.band ? "italic " : ""}500 ${fs}px Fraunces`, foil);
  g.restore();
  g.save(); g.translate(W / 2, H - 50); if (cv.style === "kraft") { g.fillStyle = "#25335c"; g.font = `600 ${Math.min(W * 0.3, 28)}px Caveat`; g.textAlign = "center"; g.fillText(book.year.slice(-4), 0, 0); } else foilText(g, book.year.slice(-4), 0, 0, `500 ${Math.min(W * 0.24, 24)}px Fraunces`, foil); g.restore();
  if (cv.band) { g.fillStyle = cv.band; g.fillRect(0, H * 0.18, W, 0); }
  return c;
}
