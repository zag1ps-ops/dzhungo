// Модели из кубиков: текстуры, животные, жители.
// Зависит от: lib/three.min.js. Подключается ДО game.js.
"use strict";
const T = THREE;

// ---------- Пиксельные текстуры ----------
const WHITE = new T.Color(1, 1, 1);
function sh(hex, k) { const c = new T.Color(hex); if (k > 1) c.lerp(WHITE, Math.min(1, k - 1)); else c.multiplyScalar(k); return "#" + c.getHexString(); }
const rnd = (a = 0.12) => 1 - a + Math.random() * a * 2;
function canvasTex(fn) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 16;
  const g = cv.getContext("2d");
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = fn(x, y); g.fillRect(x, y, 1, 1); }
  return cv;
}
function texFrom(cv) { const t = new T.CanvasTexture(cv); t.magFilter = t.minFilter = T.NearestFilter; return t; }
const noiseFn = (b, a = 0.12) => () => sh(b, rnd(a));
const nz = noiseFn;
const lam = (cv, extra = {}) => new T.MeshLambertMaterial(Object.assign({ map: texFrom(cv) }, extra));
const M = fn => lam(canvasTex(fn));
const C = hex => new T.MeshLambertMaterial({ color: hex });
const BLK = C("#141414"), RED = C("#B8332A");

// Размеры в «пикселях»: 1 блок = 16
function bx(p, w, h, d, x, y, z, m) { const o = new T.Mesh(new T.BoxGeometry(w / 16, h / 16, d / 16), m); o.position.set(x / 16, y / 16, z / 16); p.add(o); return o; }
function piv(p, x, y, z) { const g = new T.Group(); g.position.set(x / 16, y / 16, z / 16); p.add(g); return g; }
function textCanvas(lines, w, h, bg) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach(l => { g.font = l.font; g.fillStyle = l.color; g.fillText(l.text, w / 2, l.y); });
  return cv;
}
function label(p, txt, y) {
  const w = txt.length * 48 + 32;
  const cv = textCanvas([{ text: txt, font: "44px sans-serif", color: "#fff", y: 34 }], w, 64, "rgba(20,20,20,0.6)");
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false }));
  s.scale.set(w / 64 * 0.32, 0.32, 1); s.position.y = y; p.add(s); return s;
}

// ---------- Животные ----------
// Каждая модель возвращает { g, parts: { legs, tail, collar, wl, wr }, labelY, fly }
function legs4(g, coords, topY, w, h, mats) {
  return coords.map(([sx, sz], i) => { const l = piv(g, sx, topY, sz); bx(l, w, h, w, 0, -h / 2, 0, Array.isArray(mats) ? mats[i % mats.length] : mats); return l; });
}
function makeCat() {
  const g = new T.Group(), parts = {};
  const f = M(x => (x % 5 < 2) ? sh("#A9652A", rnd(0.1)) : sh("#D08A3E", rnd(0.1))), cr = M(nz("#EBD3AE", 0.06));
  parts.legs = [[-1.5, -6], [1.5, -6], [-1.5, 6], [1.5, 6]].map(([sx, sz]) => { const l = piv(g, sx, 8, sz); bx(l, 2, 8, 2, 0, -4, 0, f); bx(l, 2.2, 1.5, 2.2, 0, -7.25, 0, cr); return l; });
  bx(g, 4, 5, 16, 0, 10.5, 0, f); bx(g, 3.4, 0.6, 14, 0, 7.9, 0, cr);
  bx(g, 5, 4, 5, 0, 12, 10.5, f); bx(g, 1, 1.5, 2, -1.6, 14.75, 10, f); bx(g, 1, 1.5, 2, 1.6, 14.75, 10, f);
  bx(g, 3, 2, 1, 0, 10.8, 13.5, cr); bx(g, 1, 0.6, 0.3, 0, 11.6, 14.05, C("#D97070"));
  for (const s of [-1.3, 1.3]) { bx(g, 1.2, 1, 0.3, s, 12.6, 13.1, C("#7CB342")); bx(g, 0.45, 1, 0.4, s, 12.6, 13.1, BLK); }
  parts.tail = piv(g, 0, 11.5, -8); parts.tail.rotation.x = 0.6; bx(parts.tail, 1, 1, 9, 0, 0, -4.5, f);
  parts.collar = bx(g, 5.4, 1, 1, 0, 10.6, 8.4, RED);
  return { g, parts, labelY: 1.35 };
}
function makeDog() {
  const g = new T.Group(), parts = {};
  const f = M(nz("#DCD6CC", 0.08)), d = M(nz("#BEB6A8", 0.08));
  parts.legs = legs4(g, [[-1.5, -4.5], [1.5, -4.5], [-1.5, 4.5], [1.5, 4.5]], 8, 2, 8, f);
  bx(g, 5, 5, 10, 0, 10.5, -1.5, f); bx(g, 7, 7, 5, 0, 11, 4.5, d);
  bx(g, 6, 6, 4, 0, 14, 9.5, f); bx(g, 3, 3, 4, 0, 12.5, 13.5, f); bx(g, 1.6, 1, 0.4, 0, 13.6, 15.6, BLK);
  for (const s of [-1.6, 1.6]) { bx(g, 1.2, 1.2, 0.3, s, 15, 11.6, BLK); bx(g, 2, 2, 1, s * 1.25, 18, 9, d); }
  parts.tail = piv(g, 0, 12.5, -6.5); parts.tail.rotation.x = 0.7; bx(parts.tail, 2, 2, 8, 0, 0, -4, f);
  parts.collar = bx(g, 6.2, 1.4, 1.2, 0, 13, 7.4, RED);
  return { g, parts, labelY: 1.45 };
}
function makeRedPanda() {
  const g = new T.Group(), parts = {};
  const r = M(nz("#B5502E", 0.1)), dk = M(nz("#3A2420", 0.1)), wh = M(nz("#F2EDE4", 0.05)), rg = M(nz("#6E2E1A", 0.1));
  parts.legs = legs4(g, [[-2.5, -3.5], [2.5, -3.5], [-2.5, 3.5], [2.5, 3.5]], 4, 3, 4, dk);
  bx(g, 8, 7, 12, 0, 7.5, 0, r); bx(g, 7, 1, 10, 0, 4.2, 0, dk);
  bx(g, 9, 7, 7, 0, 11, 8.5, r); bx(g, 4, 3, 2, 0, 9.2, 12.8, wh); bx(g, 2, 1, 0.5, 0, 10.3, 13.9, BLK);
  for (const s of [-1, 1]) {
    bx(g, 2.5, 2, 0.3, s * 3, 9.5, 12.1, wh); bx(g, 1.4, 1.6, 0.3, s * 1.9, 11.6, 12.12, BLK); bx(g, 2, 1, 0.3, s * 2, 13.2, 12.12, wh);
    bx(g, 3, 3, 1.2, s * 3.3, 15.5, 7, r); bx(g, 1.6, 1.6, 0.3, s * 3.3, 15.5, 7.7, wh);
  }
  parts.tail = piv(g, 0, 8.5, -6); parts.tail.rotation.x = 0.35;
  for (let i = 0; i < 5; i++) bx(parts.tail, 4.5, 4.5, 2.6, 0, 0, -1.3 - 2.6 * i, i % 2 ? rg : r);
  parts.collar = bx(g, 9.4, 1.2, 1.2, 0, 8.2, 5.4, RED);
  return { g, parts, labelY: 1.45 };
}
function makePanda() {
  const g = new T.Group(), parts = {};
  const pw = M(nz("#EEEBE4", 0.05)), pb = M(nz("#1E1E22", 0.08));
  parts.legs = legs4(g, [[-3, -4.5], [3, -4.5], [-3, 4.5], [3, 4.5]], 6, 4, 6, pb);
  bx(g, 10, 9, 15, 0, 10.5, 0, pw); bx(g, 10.4, 9.4, 4, 0, 10.5, 4, pb);
  bx(g, 10, 9, 8, 0, 14, 10, pw);
  for (const s of [-1, 1]) { bx(g, 3.2, 3.2, 2, s * 4, 19.2, 8.5, pb); bx(g, 3, 3.4, 0.3, s * 2.4, 14.6, 14.1, pb); bx(g, 1, 1.2, 0.4, s * 2.2, 14.8, 14.2, C("#FFFFFF")); }
  bx(g, 5, 3, 2, 0, 11.5, 14.8, pw); bx(g, 2.2, 1.2, 0.5, 0, 12.6, 15.9, BLK);
  parts.tail = piv(g, 0, 12, -7.5); bx(parts.tail, 2.5, 2.5, 1.5, 0, 0, -0.5, pw);
  parts.collar = bx(g, 10.8, 1.4, 1.4, 0, 9.5, 6.2, RED);
  return { g, parts, labelY: 1.75 };
}
function makeBear() {
  const g = new T.Group(), parts = {};
  const bf = M(nz("#6B4428", 0.12)), bd = M(nz("#553520", 0.1)), bm = M(nz("#A07850", 0.08));
  parts.legs = legs4(g, [[-3, -5], [3, -5], [-3, 5], [3, 5]], 8, 4, 8, bd);
  bx(g, 10, 9, 17, 0, 12.5, 0, bf); bx(g, 9, 2.5, 6, 0, 17.5, 3.5, bf);
  bx(g, 9, 8, 7, 0, 15, 11.5, bf);
  bx(g, 5, 4, 3, 0, 13, 16.5, bm); bx(g, 2.2, 1.4, 0.5, 0, 14.6, 18.1, BLK);
  for (const s of [-1, 1]) { bx(g, 3, 3, 1.5, s * 3.6, 20, 10, bf); bx(g, 1.6, 1.6, 0.4, s * 3.6, 20, 10.8, bm); bx(g, 1.2, 1.4, 0.3, s * 2.2, 16.5, 15.1, BLK); }
  parts.tail = piv(g, 0, 14, -8.5); bx(parts.tail, 2.5, 2.5, 1.5, 0, 0, -0.5, bf);
  parts.collar = bx(g, 9.6, 1.4, 1.4, 0, 12.5, 8.4, RED);
  return { g, parts, labelY: 1.65 };
}
function makeDragon() {
  const g = new T.Group(), parts = {}, body = piv(g, 0, 0, 0);
  const gr = M(nz("#4E8A3A", 0.12)), gd = M(nz("#3B6E2C", 0.12)), yl = M(nz("#D9B84A", 0.1)), bl = M(nz("#D9C27A", 0.08));
  bx(body, 6, 6, 18, 0, 0, 0, gr); bx(body, 5, 1, 16, 0, -3, 0, bl); bx(body, 4, 4, 5, 0, 2, 11, gr); bx(body, 7, 6, 7, 0, 4, 16, gr); bx(body, 5, 3, 5, 0, 2.5, 21.5, gr);
  for (const s of [-1, 1]) {
    bx(body, 1, 1, 0.3, s * 1.2, 3.3, 24.1, BLK); bx(body, 2, 2, 0.3, s * 2, 5, 19.6, C("#FFFFFF")); bx(body, 1, 1.4, 0.4, s * 2, 4.8, 19.6, BLK);
    bx(body, 1, 4, 1, s * 2, 9, 14, yl); bx(body, 2, 4, 2, s * 2, -4.5, -6, gd); bx(body, 2, 4, 2, s * 2, -4.5, 6, gd);
  }
  for (const z of [-7, -3, 1, 5]) bx(body, 1, 2, 2, 0, 4, z, yl);
  parts.wl = piv(body, 3, 2.5, 1); bx(parts.wl, 14, 1, 10, 7, 0, 0, gd);
  parts.wr = piv(body, -3, 2.5, 1); bx(parts.wr, 14, 1, 10, -7, 0, 0, gd);
  bx(body, 4, 4, 7, 0, 0, -12.5, gr); bx(body, 3, 3, 6, 0, -0.5, -19, gr); bx(body, 2, 2, 5, 0, -1, -24.5, gr); bx(body, 3, 1, 3, 0, -1, -27.5, yl);
  parts.collar = bx(body, 4.4, 4.4, 1.2, 0, 2, 9.5, RED);
  body.position.y = 0.4;
  return { g, parts, labelY: 1.2, fly: true };
}

// ---------- Жители (человечки из кубиков) ----------
// cfg: { skin, hair, hairStyle: short|long|bun|buns2|monkey|bald, shirt, sleeve, pants, shoes, dress, scale, extra(g, parts) }
function makeHuman(cfg) {
  const g = new T.Group(), parts = {};
  const skin = M(nz(cfg.skin || "#E8C4A0", 0.04)), hair = M(nz(cfg.hair || "#1A1A1A", 0.1));
  const shirt = cfg.shirtMat || M(nz(cfg.shirt || "#3A6EA5", 0.06)), sleeve = cfg.sleeve ? M(nz(cfg.sleeve, 0.06)) : shirt;
  const pants = M(nz(cfg.pants || "#2E3A55", 0.06)), shoes = C(cfg.shoes || "#222222");
  parts.legs = [-2, 2].map(x => { const l = piv(g, x, 12, 0); bx(l, 4, 12, 4, 0, -6, 0, pants); bx(l, 4.2, 2, 4.4, 0, -11, 0.2, shoes); return l; });
  if (cfg.dress) bx(g, 9, 9, 5, 0, 7.5, 0, M(nz(cfg.dress, 0.06)));
  bx(g, 8, 12, 4, 0, 18, 0, shirt);
  parts.arms = [-6, 6].map(x => { const a = piv(g, x, 23.5, 0); bx(a, 4, 10, 4, 0, -5, 0, sleeve); bx(a, 3.6, 2, 3.6, 0, -11, 0, skin); return a; });
  const head = piv(g, 0, 24, 0); parts.head = head;
  bx(head, 8, 8, 8, 0, 4, 0, skin);
  for (const s of [-1, 1]) { bx(head, 2, 1.2, 0.3, s * 2, 4.4, 4.05, C("#FFFFFF")); bx(head, 1, 1.2, 0.4, s * 1.6, 4.4, 4.08, C(cfg.eyes || "#2A1A10")); }
  bx(head, 2.4, 0.6, 0.3, 0, 1.8, 4.05, C("#B0605A"));
  const hs = cfg.hairStyle || "short";
  if (hs !== "bald" && hs !== "monkey") { bx(head, 8.6, 2, 8.6, 0, 8.4, 0, hair); bx(head, 8.6, 5, 1, 0, 6, -4.2, hair); bx(head, 1, 3, 8.6, -4.2, 6.5, 0, hair); bx(head, 1, 3, 8.6, 4.2, 6.5, 0, hair); bx(head, 8.6, 1.2, 1, 0, 7.6, 4.2, hair); }
  if (hs === "long") { bx(head, 8.8, 10, 1.4, 0, 1, -4.5, hair); bx(head, 1.2, 8, 4, -4.4, 2.5, -2, hair); bx(head, 1.2, 8, 4, 4.4, 2.5, -2, hair); }
  if (hs === "bun") bx(head, 4, 3.5, 4, 0, 10.5, -1, hair);
  if (hs === "buns2") { bx(head, 3.4, 3.4, 3.4, -3.4, 10, 0, hair); bx(head, 3.4, 3.4, 3.4, 3.4, 10, 0, hair); }
  if (hs === "monkey") {
    const fur = M(nz(cfg.hair || "#B07A35", 0.12)), face = M(nz("#E8C49A", 0.05));
    bx(head, 8.6, 2, 8.6, 0, 8.4, 0, fur); bx(head, 8.6, 7, 1, 0, 4.5, -4.2, fur); bx(head, 1, 7, 8.6, -4.2, 4.5, 0, fur); bx(head, 1, 7, 8.6, 4.2, 4.5, 0, fur);
    bx(head, 6, 3, 0.3, 0, 2.2, 4.1, face);
    for (const s of [-1, 1]) bx(head, 1.5, 2.4, 1.5, s * 5, 4.6, 0, face);
  }
  if (cfg.extra) cfg.extra(g, parts, head);
  if (cfg.scale) g.scale.setScalar(cfg.scale);
  return { g, parts, labelY: 2.35 * (cfg.scale || 1), human: true };
}

// Овечка 羊 — пушистая шерсть, серая мордочка
function makeSheep() {
  const g = new T.Group(), parts = {};
  const wool = M(() => Math.random() < 0.2 ? "#E4E0D8" : sh("#F4F2EC", rnd(0.04))), face = M(nz("#BFA89A", 0.06)), leg = M(nz("#BFA89A", 0.08));
  parts.legs = legs4(g, [[-2.5, -4.5], [2.5, -4.5], [-2.5, 4.5], [2.5, 4.5]], 8, 3, 8, leg);
  bx(g, 10, 9, 15, 0, 12, 0, wool);                    // пухлое тело
  bx(g, 7, 7, 6, 0, 15, 9, wool);                      // шерсть на голове
  bx(g, 5, 6, 3, 0, 13.5, 12.5, face);                 // мордочка
  for (const s of [-1, 1]) { bx(g, 1.2, 1.4, 0.3, s * 1.4, 14.5, 14.05, BLK); bx(g, 3, 1.5, 1.5, s * 4.2, 15.5, 9, face); }
  bx(g, 2, 0.8, 0.3, 0, 12, 14.05, C("#7A5A50"));
  parts.tail = piv(g, 0, 13, -7.5); bx(parts.tail, 3, 3, 2, 0, 0, -1, wool);
  parts.collar = bx(g, 7.4, 1.4, 1.4, 0, 12.5, 6.4, RED);
  return { g, parts, labelY: 1.45 };
}

// Каменный лев 石狮子 — охраняет ворота (украшение, не животное)
function makeLion() {
  const g = new T.Group(), st = M(nz("#8C8C88", 0.1)), dk = M(nz("#6E6E6A", 0.1));
  bx(g, 18, 8, 22, 0, 4, 0, M(nz("#E9E6DD", 0.04)));
  bx(g, 10, 10, 12, 0, 13, -3, st);
  bx(g, 3, 9, 3, -3.5, 12.5, 4, st); bx(g, 3, 9, 3, 3.5, 12.5, 4, st);
  bx(g, 11, 11, 9, 0, 22, 1, dk);
  bx(g, 8, 8, 4, 0, 22, 6.5, st);
  for (const s of [-1, 1]) { bx(g, 2, 1.5, 0.5, s * 2, 24, 8.6, C("#2a2a2a")); bx(g, 2.5, 2.5, 2.5, s * 4.5, 27.5, 1, dk); }
  bx(g, 4, 1.5, 0.5, 0, 20, 8.6, C("#5a2a2a"));
  bx(g, 5, 5, 5, 4, 10.5, 7, st);
  for (let i = 0; i < 5; i++) bx(g, 2.2, 2.2, 2.2, -4 + i * 2, 27 + (i % 2), -2.5, dk);
  g.scale.setScalar(1.2);
  return g;
}
