// Аллея славы и паркур в горах (этап 3В-4).
// Аллея — по горному перевалу сразу за воротами 山 (x 1..20, z 44..58), паркур — на площадке к северу (x 1..20, z 20..43).
// Новые миры: строится в generate(). Старые сохранения: один раз при загрузке (stats.places).
//   Если горы у ребёнка ещё закрыты (он там не был и ничего не строил) — площадку выравниваем и строим целиком.
//   Если горы уже открыты — выравниваем только столбики из природных блоков (камень, земля, снег…),
//   столбики с постройками ребёнка не трогаем, а новые блоки ставим только в пустые клетки.
// Зависит от: world.js (set, get, inside, placeSign, ID, GY, H), models.js (makeHuman), game.js (player, stats, openQuiz…).
"use strict";

const FIELD = { x0: 1, x1: 20, z0: 20, z1: 58 };          // выровненная долина: аллея + паркур
const PK = { x0: 1, x1: 20, z0: 20, z1: 43 };              // площадка паркура (здесь падение → к флажку)
let PUT_SAFE = false;
function put(x, y, z, b) { if (!inside(x, y, z) || (PUT_SAFE && get(x, y, z))) return; set(x, y, z, b); }
function putFill(b, x0, y0, z0, x1, y1, z1) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) put(x, y, z, b); }
function putSign(x, y, z, w, extra) { if (PUT_SAFE && get(x, y, z)) return; placeSign(x, y, z, w, extra); }
function putRoof(b, x0, z0, x1, z1, y) {           // как roof() из world.js, но через put
  putFill(b, x0, y, z0, x1, y, z1);
  for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { put(cx, y + 1, cz, b); put(cx, y + 2, cz, ID.gold); }
}
const NATURAL = () => new Set([0, ID.grass, ID.dirt, ID.stone, ID.snow, ID.leaves, ID.log, ID.coal, ID.gold, ID.crystal, ID.sand, ID.bamboo, ID.hive, ID.fence]);
function carve(x0, z0, x1, z1, onlyNatural) {        // ровная земля на уровне деревни
  const nat = NATURAL();
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (onlyNatural) { let ok = true; for (let y = GY - 1; y < H && ok; y++) ok = nat.has(get(x, y, z)); if (!ok) continue; }   // есть постройка — столбик не трогаем
    for (let y = 1; y < GY - 1; y++) if (!get(x, y, z)) set(x, y, z, ID.dirt);
    set(x, GY - 1, z, ID.grass);
    for (let y = GY; y < H; y++) set(x, y, z, 0);
  }
}

// ---------- Аллея славы ----------
const FAME = [
  { hz: "成龙", py: "Chéng Lóng", ru: "Джеки Чан — актёр, кунг-фу", hair: "short", pose: "kungfu" },
  { hz: "姚明", py: "Yáo Míng", ru: "Яо Мин — баскетболист-великан", hair: "short", pose: "ball", scale: 1.3 },
  { hz: "谷爱凌", py: "Gǔ Àilíng", ru: "Гу Айлин — олимпийская чемпионка (лыжи)", hair: "long", pose: "ski" },
  { hz: "李连杰", py: "Lǐ Liánjié", ru: "Джет Ли — актёр, ушу", hair: "short", pose: "kungfu2" },
  { hz: "刘亦菲", py: "Liú Yìfēi", ru: "Лю Ифэй — актриса, сыграла Мулан", hair: "long", pose: "sword" },
  { hz: "孙悟空", py: "Sūn Wùkōng", ru: "Сунь Укун — Царь обезьян из сказки", hair: "monkey", pose: "staff", gold: true },
];
const famePos = i => ({ x: 16 - Math.floor(i / 2) * 4, z: i % 2 ? 55 : 47 });   // пьедесталы: 3 слева, 3 справа

function buildAlley() {
  // дорожка: мрамор по краям, плитка в середине
  for (let x = 6; x <= 20; x++) for (let z = 49; z <= 53; z++) put(x, GY - 1, z, z === 49 || z === 53 ? ID.marble : ID.path);
  // арка 中国
  for (const z of [47, 55]) { for (let y = GY; y <= GY + 4; y++) put(19, y, z, ID.redcol); }
  for (let z = 46; z <= 56; z++) put(19, GY + 5, z, ID.paint);
  putRoof(ID.tileGold, 18, 45, 20, 57, GY + 6);
  for (let z = 47; z <= 55; z++) put(19, GY + 7, z, ID.tileGold);
  for (const z of [48, 51, 54]) put(19, GY + 4, z, ID.lantern);
  putSign(20, GY + 5, 51, { hz: "中国", py: "Zhōngguó", ru: "«Китай» — Аллея славы" }, { big: true, rot: Math.PI / 2, off: [-0.38, 0, 0] });
  // пьедесталы и таблички с именами
  FAME.forEach((s, i) => {
    const { x, z } = famePos(i), front = z < 51 ? 1 : -1;
    put(x, GY, z, ID.marble);
    putSign(x, GY, z + front, s, front > 0 ? { off: [0, 0, -0.38] } : { rot: Math.PI, off: [0, 0, 0.38] });
  });
  for (const x of [14, 10]) for (const z of [47, 55]) { for (let y = GY; y <= GY + 2; y++) put(x, y, z, ID.redcol); put(x, GY + 3, z, ID.lantern); }
  // пагода 塔 в конце аллеи
  const cx = 3, cz = 51;
  putFill(ID.marble, cx - 2, GY - 1, cz - 3, cx + 3, GY - 1, cz + 3);
  let y = GY;
  for (let s = 0; s < 4; s++) {
    const r = s < 2 ? 2 : 1;
    for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) {
      if (Math.abs(x - cx) !== r && Math.abs(z - cz) !== r) continue;
      const corner = Math.abs(x - cx) === r && Math.abs(z - cz) === r;
      for (let k = 0; k < 2; k++) put(x, y + k, z, corner ? ID.redcol : (s === 0 && x === cx + r && z === cz ? ID.door : ID.lattice));
    }
    y += 2;
    putRoof(ID.tileDark, cx - r - 1, cz - r - 1, cx + r + 1, cz + r + 1, y);
    y += 1;
  }
  for (let k = 0; k < 3; k++) put(cx, y + k, cz, ID.gold);
  putSign(cx + 3, GY, cz + 1, { hz: "塔", py: "tǎ", ru: "пагода — башня-храм" }, { rot: Math.PI / 2, off: [-0.38, 0, 0] });
}

// ---------- Паркур: лотосы → бамбук → Великая стена → облака → фонари → пагода с колоколом ----------
const PK_FLAGS = [[20, GY, 41], [3, GY, 40], [16, GY + 10, 30], [9, GY + 13, 24]];
function buildParkour() {
  // 1) пруд с лотосами
  if (!PUT_SAFE) for (let x = 4; x <= 19; x++) for (let z = 39; z <= 43; z++) {          // в бережном режиме пруд не копаем
    const rim = x === 4 || x === 19 || z === 39 || z === 43;
    if (rim) set(x, GY - 1, z, ID.marble); else { set(x, GY - 1, z, ID.water); set(x, GY - 2, z, ID.water); set(x, GY - 3, z, ID.sand); }
  }
  if (!PUT_SAFE) [[17, 41], [15, 40], [13, 41], [11, 42], [9, 41], [7, 40], [5, 41]].forEach(([x, z]) => set(x, GY - 1, z, ID.lotus));
  // 2) бамбуковые столбы (каждый на блок выше)
  [[3, 38, 1], [3, 36, 2], [3, 34, 3], [3, 32, 4], [3, 30, 5]].forEach(([x, z, h]) => { for (let y = GY; y < GY + h - 1; y++) put(x, y, z, ID.bamboo); put(x, GY + h - 1, z, ID.planks); });
  // 3) Великая стена 长城: ступенями вверх, пролом (прыгай!), сторожевая башня
  const wallTop = { 5: 6, 6: 6, 7: 7, 8: 7, 10: 8, 11: 8, 12: 9, 13: 9 };    // x → высота дорожки над землёй
  for (const xs in wallTop) {
    const x = +xs, t = wallTop[x];
    for (let z = 28; z <= 32; z++) for (let y = GY; y < GY + t; y++) put(x, y, z, ID.greatwall);
    if (x % 2 === 0) for (const z of [28, 32]) put(x, GY + t, z, ID.greatwall);          // зубцы
  }
  for (let x = 14; x <= 18; x++) for (let z = 27; z <= 33; z++) {                     // башня 烽火台
    for (let y = GY; y < GY + 10; y++) put(x, y, z, ID.greatwall);
    const edge = x === 18 || z === 27 || z === 33;
    const opening = (z === 27 || z === 33) && x >= 15 && x <= 17;
    if (edge && !opening && (x + z) % 2 === 0) put(x, GY + 10, z, ID.greatwall);
  }
  // 4) облака 云 (2×2)
  [[15, 24, 11], [12, 24, 12], [9, 24, 13]].forEach(([x, z, h]) => putFill(ID.cloud, x, GY + h - 1, z, x + 1, GY + h - 1, z + 1));
  // 5) фонари-платформы
  [[7, 25, 14], [7, 23, 15]].forEach(([x, z, h]) => { put(x, GY + h - 2, z, ID.lantern); put(x, GY + h - 1, z, ID.tileGold); });
  // 6) финиш: пагода с золотым колоколом 钟
  const px = 4, pz = 24;
  let y = GY;
  for (let s = 0; s < 5; s++) {
    for (let x = px - 1; x <= px + 1; x++) for (let z = pz - 1; z <= pz + 1; z++) {
      if (x === px && z === pz) continue;
      const c = Math.abs(x - px) === 1 && Math.abs(z - pz) === 1;
      for (let k = 0; k < 2; k++) put(x, y + k, z, c ? ID.redcol : ID.lattice);
    }
    y += 2;
    putFill(s === 4 ? ID.tileGold : ID.tileGreen, px - 2, y, pz - 2, px + 2, y, pz + 2);
    y += 1;
  }
  put(px, y, pz, ID.bell);
  // флажки 旗子 — задания и точки возврата
  for (const [x, fy, z] of PK_FLAGS) put(x, fy, z, ID.flag);
  putSign(20, GY, 43, { hz: "跑酷", py: "pǎokù", ru: "паркур! Прыгай до колокола 钟. Флажки 旗子 — задания" }, { rot: Math.PI / 2, off: [-0.38, 0, 0] });
}
function buildPlaces(safe) {
  carve(FIELD.x0, FIELD.z0, FIELD.x1, FIELD.z1, !!safe);   // бережно: только столбики из природных блоков
  PUT_SAFE = !!safe;
  buildAlley(); buildParkour();
  PUT_SAFE = false;
}

// ---------- Статуи (модели, не блоки) ----------
function fameDecor() {
  FAME.forEach((s, i) => {
    const { x, z } = famePos(i);
    if (get(x, GY, z) !== ID.marble || get(x, GY + 1, z)) return;             // нет пьедестала — нет статуи
    const stone = s.gold ? "#D9A520" : "#9A9A96", mat = M(nz(stone, 0.08));
    const h = makeHuman({ skin: stone, hair: s.gold ? "#B8860B" : "#7E7E7A", hairStyle: s.hair, shirtMat: mat, pants: stone, shoes: stone, eyes: s.gold ? "#7a4a00" : "#555555", scale: (s.scale || 1) * 1.1 });
    const a = h.parts.arms, L = h.parts.legs, sm = M(nz(stone, 0.05));
    if (s.pose === "kungfu") { a[0].rotation.x = -1.5; a[1].rotation.z = 1.2; L[0].rotation.x = -0.4; L[1].rotation.x = 0.3; }
    if (s.pose === "kungfu2") { a[0].rotation.z = -2.6; a[1].rotation.x = -1.4; }
    if (s.pose === "ball") { a[0].rotation.z = -2.9; bx(a[0], 6, 6, 6, 0, -14, 0, sm); }
    if (s.pose === "ski") { a[0].rotation.x = -0.6; a[1].rotation.x = -0.6; for (const sx of [-2, 2]) bx(h.g, 2, 1, 24, sx, 0.5, 3, sm); }
    if (s.pose === "sword") { a[1].rotation.x = -1.2; bx(a[1], 1, 1, 14, 0, -11, 7, sm); }
    if (s.pose === "staff") { a[1].rotation.x = -0.4; bx(a[1], 1.2, 40, 1.2, 0, -11, 0, C("#C8302A")); }
    h.g.position.set(x + 0.5, GY + 1, z + 0.5); h.g.rotation.y = z < 51 ? 0 : Math.PI;
    h.g.userData = { word: { hz: s.hz, py: s.py, ru: s.ru + " (статуя)" } };
    scene.add(h.g); decorObjs.push(h.g);
  });
}

// ---------- Флажки, колокол, возврат после падения ----------
const pkRun = new Set();
function useFlag(h) {
  const k = keyOf(h.x, h.y, h.z);
  stats.ckpt = [h.x + 0.5, h.y, h.z + 0.5]; pkRun.add(k);
  say("旗子"); beep(660, 0.1); setTimeout(() => beep(880, 0.12), 110);
  toast("🚩 旗子 qízi — флажок! Упадёшь — вернёшься сюда");
  if (!secretOn()) setTimeout(() => { if (!overlayOpen()) openQuiz(makeQuestion(), rewardFor(ID.greatwall)); }, 400);
}
function useBell() {
  say("钟"); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.3, "sine", 0.12), i * 160));
  if (pkRun.size < 3) { toast("钟 zhōng — колокол! 🔔<br><small>Пройди паркур от начала: нажми на флажки 旗子 по пути (хотя бы 3)</small>"); return; }
  pkRun.clear(); delete stats.ckpt;
  stats.stars = (stats.stars || 0) + 5; stats.parkour = (stats.parkour || 0) + 1;
  sndGood(); updateHud(); saveGame();
  toast(`🔔 钟 zhōng — колокол! Паркур пройден! +5 ⭐<br><small>Ты прошёл его уже ${stats.parkour} раз</small>`);
}
let pkHigh = 0;
const inPK = (x, z) => x >= PK.x0 && x <= PK.x1 + 1 && z >= PK.z0 && z <= PK.z1 + 1;
function updateParkour() {
  const p = player.pos;
  if (!inPK(p.x, p.z)) { pkHigh = 0; return; }
  if (p.y > pkHigh) pkHigh = p.y;
  if (p.y < GY + 0.6 && pkHigh >= GY + 4.5 && stats.ckpt) {
    p.set(stats.ckpt[0], stats.ckpt[1], stats.ckpt[2]); player.vel.set(0, 0, 0); if (player.kb) player.kb.x = player.kb.z = 0;
    pkHigh = 0; toast("Упал! ↩ Назад к флажку 旗子"); return;
  }
  if (player.onGround) pkHigh = p.y;
}
