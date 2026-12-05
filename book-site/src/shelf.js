// Diarium bookshelf: Mika's diaries standing on a shelf, same shape, each in its own binding and as thick as it is full.
// Click one: it slides out, turns its cover to you, and opens in the book viewer.
import * as THREE from "three";
import { materialCanvas, coverCanvas, spineCanvas } from "./covers.js";

const $ = (s) => document.querySelector(s);
const IMG = {}; document.querySelectorAll("#assets img").forEach((i) => (IMG[i.dataset.k] = i));
const ROOT = document.body.dataset.root || "";
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ORDER = ["italy", "lisboa", "iceland", "berlin"];
const BOOKS = ORDER.map((id) => window.BOOKS[id]);
const URL_OF = { italy: "index.html", lisboa: "b/lisboa/index.html", iceland: "b/iceland/index.html", berlin: "b/berlin/index.html" };

// the same dimensions as the book viewer
const H = 1, W = 0.7, B = 0.016, WC = W + 0.032, HC = H + 0.05;
const thickness = (b) => 2 * B + (b.days.length + 1) * 0.0034 * (b.bulge || 1);

const canvas = $("#gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const ANISO = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
const lamp = new THREE.DirectionalLight(0xffdcb4, 2.4); lamp.position.set(-1.1, 1.9, 3.2); lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048); Object.assign(lamp.shadow.camera, { left: -1.4, right: 1.4, top: 1.5, bottom: -0.8, near: 0.5, far: 8 }); lamp.shadow.radius = 4; lamp.shadow.bias = -0.0005; lamp.shadow.normalBias = 0.004;
lamp.target.position.set(0, 0.5, 0); scene.add(lamp, lamp.target);
scene.add(new THREE.HemisphereLight(0xfff0da, 0x2b1c10, 1.1), new THREE.AmbientLight(0xffe8cc, 0.12));

function tex(src, { rep = [1, 1], srgb = true, wrap = true } = {}) {
  const t = new THREE.Texture(src); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...rep); t.anisotropy = ANISO; t.needsUpdate = true; return t;
}
// wood for the shelf, drawn: warm brown with long grain
function woodCanvas() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#6b4528"; g.fillRect(0, 0, 1024, 256); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 140; i++) { const y = r() * 256, a = 0.04 + r() * 0.1; g.strokeStyle = r() < 0.5 ? `rgba(40,22,10,${a})` : `rgba(200,150,100,${a * 0.6})`; g.lineWidth = 0.6 + r() * 2.4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x / 120 + i) * 3 + (r() - 0.5) * 2); g.stroke(); }
  return c;
}
const wood = woodCanvas();
const woodMat = (rx, ry, tint = 0xffffff) => new THREE.MeshStandardMaterial({ map: tex(wood, { rep: [rx, ry] }), color: tint, roughness: 0.7 });

/* ---------- the shelf ---------- */
const SW = 1.38, SD = 0.9, ST = 0.05, SH = 1.3; // inner width, depth, board thickness, height between boards
const shelf = new THREE.Group(); scene.add(shelf);
const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; shelf.add(m); return m; };
box(SW + 2 * ST, ST, SD, woodMat(1.2, 0.4), 0, -ST / 2, 0); // bottom board
// top and sides cast no shadow, so the lamp still reaches the books inside
for (const m of [box(SW + 2 * ST, ST, SD, woodMat(1.2, 0.4), 0, SH + ST / 2, 0), box(ST, SH, SD, woodMat(0.6, 1), -SW / 2 - ST / 2, SH / 2, 0), box(ST, SH, SD, woodMat(0.6, 1), SW / 2 + ST / 2, SH / 2, 0)]) m.castShadow = false;
box(SW, SH, 0.02, woodMat(1.2, 1, 0x9a8070), 0, SH / 2, -SD / 2 + 0.01); // back panel, a bit darker

/* ---------- the books ---------- */
const edgesTex = tex(IMG.edges, { rep: [1, 1] });
function bookMesh(book, thick) {
  const mat = materialCanvas(book.cover, IMG), LT = 0.42;
  const binding = (w, h) => new THREE.MeshStandardMaterial({ map: tex(mat, { rep: [w / LT, h / LT] }), bumpMap: tex(mat, { srgb: false, rep: [w / LT, h / LT] }), bumpScale: 1.4, roughness: book.cover.style === "kraft" ? 0.85 : 0.6 });
  const cover = new THREE.MeshStandardMaterial({ map: tex(coverCanvas(book, IMG), { wrap: false }), roughness: 0.6 });
  const spine = new THREE.MeshStandardMaterial({ map: tex(spineCanvas(book, IMG, thick / HC), { wrap: false }), roughness: 0.6 });
  const pages = new THREE.MeshStandardMaterial({ map: edgesTex, color: 0xf2e6cf, roughness: 0.95 });
  // faces: +x front cover, -x back cover, +y top edge (pages), -y bottom, +z spine (towards you), -z fore-edge
  const m = new THREE.Mesh(new THREE.BoxGeometry(thick, HC, WC), [cover, binding(WC, HC), pages, binding(thick, WC), spine, pages]);
  m.castShadow = m.receiveShadow = true; return m;
}
// plain books around the diaries, so it reads as a real shelf
const FILL = [["#3b2b2a", 0.09, 0.93, "Poems"], ["#8c6d3f", 0.06, 0.86, ""], ["#2d3b35", 0.12, 1.0, "Atlas"], ["#6d2a2a", 0.07, 0.9, ""], ["#3a3f4a", 0.1, 0.97, "Recipes"], ["#9a8466", 0.05, 0.82, ""], ["#24201d", 0.08, 1.12, "Field guide"]];
function plainBook([col, thick, h, title]) {
  const c = document.createElement("canvas"); c.width = Math.round(512 * thick / h * 2.4); c.height = 512; const g = c.getContext("2d");
  g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); const sh = g.createLinearGradient(0, 0, c.width, 0); sh.addColorStop(0, "rgba(0,0,0,.35)"); sh.addColorStop(0.4, "rgba(255,255,255,.07)"); sh.addColorStop(1, "rgba(0,0,0,.4)"); g.fillStyle = sh; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "rgba(230,205,150,.6)"; g.fillRect(0, 40, c.width, 3); g.fillRect(0, c.height - 44, c.width, 3);
  if (title) { g.save(); g.translate(c.width / 2, c.height / 2); g.rotate(-Math.PI / 2); g.font = `500 ${Math.min(c.width * 0.42, 34)}px Fraunces`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(230,205,150,.8)"; g.fillText(title, 0, 0); g.restore(); }
  const plain = new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 }), pages = new THREE.MeshStandardMaterial({ map: edgesTex, color: 0xe8dcc4, roughness: 0.95 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(thick, h, WC * 0.96), [plain, plain, pages, plain, new THREE.MeshStandardMaterial({ map: tex(c, { wrap: false }), roughness: 0.75 }), pages]);
  m.castShadow = m.receiveShadow = true; return m;
}
// the row, left to right
const row = [FILL[0], FILL[1], "italy", FILL[2], "lisboa", FILL[3], "iceland", "berlin", FILL[4], FILL[5], FILL[6]];
const diaries = [];
let x = -SW / 2 + 0.06;
const z0 = SD / 2 - WC / 2 - 0.04; // spines a little back from the shelf edge
for (const item of row) {
  if (typeof item === "string") {
    const book = window.BOOKS[item], t = thickness(book), m = bookMesh(book, t);
    m.position.set(x + t / 2, HC / 2, z0); m.userData = { book, home: m.position.clone(), out: 0, target: 0 };
    shelf.add(m); diaries.push(m); x += t + 0.004;
  } else {
    const m = plainBook(item); m.position.set(x + item[1] / 2, item[2] / 2, z0 - 0.02); shelf.add(m); x += item[1] + 0.004;
  }
}
// the last plain books lean against the side
const leanGap = SW / 2 - x; if (leanGap > 0.25) { const m = plainBook(["#5b4a3a", 0.08, 1.02, ""]); m.rotation.z = -0.32; m.position.set(SW / 2 - 0.2, 1.02 / 2 * Math.cos(0.32) + 0.01, z0 - 0.02); shelf.add(m); }

/* ---------- camera ---------- */
const ptr = { x: 0, y: 0, ex: 0, ey: 0 };
function placeCamera(dt) {
  const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const d = Math.max((SW + 0.3) / 0.9 / (2 * Math.tan(hf / 2)), (SH + 0.3) / ((innerHeight - 160) / innerHeight) / (2 * Math.tan(vf / 2)));
  ptr.ex += (ptr.x - ptr.ex) * 0.04; ptr.ey += (ptr.y - ptr.ey) * 0.04;
  const par = REDUCED ? 0 : 1, az = ptr.ex * 0.05 * par, el = (6 - ptr.ey * 2 * par) * Math.PI / 180;
  camera.position.set(Math.sin(az) * d, SH / 2 + Math.sin(el) * d, Math.cos(az) * d * Math.cos(el) + SD / 2);
  camera.lookAt(0, SH / 2 - 0.02, 0);
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener("resize", resize);

/* ---------- pointer ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tip = $("#tip");
let hover = null, leaving = null;
function pick(e) { ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(diaries, false)[0]; return h ? h.object : null; }
canvas.addEventListener("pointermove", (e) => {
  ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1;
  if (leaving) return; const m = pick(e);
  if (m !== hover) { if (hover) hover.userData.target = 0; hover = m; if (m) m.userData.target = 1; }
  canvas.style.cursor = m ? "pointer" : "default";
  if (m) { const b = m.userData.book; tip.innerHTML = `<b>${b.title}</b><span>${b.year} · ${b.days.length * 2 + 4} pages · ${b.photos} photos</span>`; tip.style.transform = `translate(${e.clientX + 18}px, ${e.clientY - 12}px)`; tip.classList.add("on"); }
  else tip.classList.remove("on");
});
canvas.addEventListener("pointerleave", () => { if (hover && !leaving) { hover.userData.target = 0; hover = null; } tip.classList.remove("on"); ptr.x = ptr.y = 0; });
canvas.addEventListener("click", (e) => { const m = pick(e); if (m) take(m); });
function take(m) { // slide out, turn the cover to the reader, come forward, then open the book page
  if (leaving) return; leaving = { m, t0: performance.now() }; tip.classList.remove("on"); canvas.style.cursor = "default";
  setTimeout(() => document.body.classList.add("leave"), REDUCED ? 0 : 950);
  setTimeout(() => (location.href = ROOT + URL_OF[m.userData.book.id]), REDUCED ? 50 : 1350);
}
// keyboard: tab through the diaries
const list = $("#list");
BOOKS.forEach((b, i) => { const a = document.createElement("button"); a.textContent = `${b.title} · ${b.year}`; a.addEventListener("click", () => take(diaries.find((d) => d.userData.book === b))); a.addEventListener("focus", () => { diaries.forEach((d) => (d.userData.target = d.userData.book === b ? 1 : 0)); }); list.append(a); });

/* ---------- loop ---------- */
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
function frame(now) {
  requestAnimationFrame(frame);
  for (const m of diaries) {
    const u = m.userData; if (leaving && leaving.m === m) continue;
    u.out += (u.target - u.out) * (REDUCED ? 1 : 0.14);
    m.position.set(u.home.x, u.home.y + u.out * 0.012, u.home.z + u.out * 0.12); m.rotation.y = -u.out * 0.05;
  }
  if (leaving) {
    const m = leaving.m, u = m.userData, k = Math.min(1, (now - leaving.t0) / 1300);
    const a = ease(Math.min(1, k / 0.45)), b = ease(Math.max(0, (k - 0.3) / 0.7));
    m.position.set(u.home.x * (1 - b), u.home.y + b * 0.08, u.home.z + 0.12 + a * (WC * 0.75) + b * 0.9);
    m.rotation.y = -0.05 - b * (Math.PI / 2 - 0.05);
  }
  placeCamera(); renderer.render(scene, camera); window.__shelf.frames++;
}
window.__shelf = { frames: 0, take: (id) => take(diaries.find((d) => d.userData.book.id === id)) };
(async () => {
  await Promise.all([...document.querySelectorAll("#assets img")].map((i) => i.decode().catch(() => {})));
  await Promise.all(["500 40px Fraunces", "italic 500 40px Fraunces", "600 40px Fraunces", "700 40px Caveat", "500 40px Caveat", "600 40px Caveat"].map((f) => document.fonts.load(f)));
  // materials, covers and spines were drawn before images and fonts were ready: draw them again
  for (const b of BOOKS) materialCanvas(b.cover, IMG, true);
  scene.traverse((o) => { for (const mm of [].concat(o.material || [])) for (const t of [mm.map, mm.bumpMap]) if (t) t.needsUpdate = true; });
  for (const m of diaries) { const b = m.userData.book; m.material[0].map = tex(coverCanvas(b, IMG), { wrap: false }); m.material[4].map = tex(spineCanvas(b, IMG, thickness(b) / HC), { wrap: false }); }
  resize(); requestAnimationFrame(frame); document.body.classList.add("ready");
})();
