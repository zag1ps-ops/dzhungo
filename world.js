// Мир Джунго: блоки, текстуры, генерация рельефа, постройки, отрисовка кусками.
// Зависит от: lib/three.min.js, models.js. Подключается ДО game.js.
"use strict";

// =====================================================================
// 1. Размеры и локации
// =====================================================================
const W = 96, H = 48, CH = 16, SURF = 16, SEA = 15;
const GY = SURF + 1;                                   // уровень, где стоят постройки
const LAKE = { x: 27, z: 80, r: 8 };
const SPAWN = { x: 48.5, z: 86.5 };
// Локации открываются за выученные уроки
const ZONES = {
  meadow:    { lesson: 0, hz: "草地", py: "cǎodì",  ru: "Поляна" },
  village:   { lesson: 1, hz: "村子", py: "cūnzi",  ru: "Деревня" },
  bamboo:    { lesson: 2, hz: "竹林", py: "zhúlín", ru: "Бамбуковый лес" },
  mountains: { lesson: 3, hz: "山",   py: "shān",   ru: "Горы" },
};
function zoneAt(x, z) {
  if (z >= 62) return "meadow";
  if (x >= 73) return "bamboo";
  if (x >= 24 && z >= 30) return "village";
  return "mountains";
}

// =====================================================================
// 2. Текстуры и блоки
// =====================================================================
const P = (b, a = 0.1) => sh(b, rnd(a));
const NONE = "rgba(0,0,0,0)";
function oreTex(col) {
  const pts = [...Array(6)].map(() => [1 + Math.random() * 13, 1 + Math.random() * 13]);
  return canvasTex((x, y) => pts.some(([px, pz]) => Math.hypot(x - px, y - pz) < 1.6) ? P(col, 0.12) : P("#7D7D7D", 0.12));
}
const tileTex = base => canvasTex((x, y) => (y % 4 === 3) ? sh(base, 0.6) : (x % 4 === ((y >> 2) % 2) * 2) ? sh(base, 0.78) : P(base, 0.07));
const CV = {
  grassTop: canvasTex(nz("#5D8C3A", 0.15)),
  grassSide: canvasTex((x, y) => (y < 3 || (y < 5 && (x * 7) % 5 < 2)) ? P("#5D8C3A", 0.1) : P("#79553A", 0.12)),
  dirt: canvasTex(nz("#79553A", 0.15)),
  stone: canvasTex(nz("#7D7D7D", 0.12)),
  planks: canvasTex((x, y) => (y % 4 === 3 || (x === (y < 4 ? 5 : y < 8 ? 12 : y < 12 ? 3 : 9))) ? P("#6E5430", 0.06) : P("#9C7B4A", 0.07)),
  logSide: canvasTex(x => (x % 5 === 1) ? P("#574229", 0.06) : P("#6B5233", 0.1)),
  logTop: canvasTex((x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6.5 ? P("#6B5233", 0.08) : (Math.floor(d) % 2 ? P("#B8925A", 0.05) : P("#A07E4C", 0.05)); }),
  leaves: canvasTex(() => Math.random() < 0.12 ? "#2A4D1C" : P("#3F6E2A", 0.18)),
  tileDark: tileTex("#566270"), tileGreen: tileTex("#2F7A55"), tileGold: tileTex("#D9A520"),
  glass: canvasTex((x, y) => (x === 0 || y === 0 || x === 15 || y === 15) ? "#d8eef5" : ((x + y) % 7 === 0 && x < 8 ? "#ffffff" : "#a9c8da")),
  lantern: canvasTex((x, y) => (y < 2 || y > 13) ? P("#E0B44A", 0.05) : (y === 7 || y === 8) ? "#E0B44A" : P("#D0352A", 0.08)),
  sand: canvasTex(nz("#D8CC94", 0.08)),
  water: canvasTex(() => P("#3B6FD8", 0.07)),
  bedrock: canvasTex(() => Math.random() < 0.45 ? P("#202020", 0.1) : P("#4A4A4A", 0.12)),
  coal: oreTex("#1E1E1E"), gold: oreTex("#F2C230"), crystal: oreTex("#7FE3F0"),
  bamboo: canvasTex((x, y) => (y % 6 === 0) ? P("#56782A", 0.05) : (x === 7 || x === 8) ? P("#8DB548", 0.05) : P("#73A23A", 0.07)),
  hive: canvasTex((x, y) => (y % 4 === 0 || (x + ((y >> 2) % 2) * 2) % 4 === 0) ? P("#9A6418", 0.06) : P("#E2A93A", 0.07)),
  farmTop: canvasTex(x => (x % 4 < 2) ? P("#3E2716", 0.08) : P("#5C3A20", 0.08)),
  sign: canvasTex((x, y) => (y > 2 && y < 10 && x > 1 && x < 14) ? ((y === 5 || y === 7) && x > 3 && x < 12 ? "#3a2a1a" : P("#B8925A", 0.05)) : (x >= 7 && x <= 8 && y >= 10 ? "#6B5233" : NONE)),
  redcol: canvasTex(x => (x < 2 || x > 13) ? P("#7E1D16", 0.05) : (x === 6 || x === 7) ? P("#D9473A", 0.05) : P("#B32A20", 0.06)),
  whitewall: canvasTex((x, y) => y > 13 ? P("#8A8A8A", 0.05) : P("#EFEBE2", 0.03)),
  paint: canvasTex((x, y) => (y < 2 || y > 13) ? P("#C9A227", 0.05) : (x % 8 === 3 && y > 5 && y < 10) ? "#F2D06B" : y < 6 ? P("#2E6FA8", 0.06) : y < 10 ? P("#2F8A5B", 0.06) : P("#2E6FA8", 0.06)),
  lattice: canvasTex((x, y) => (x < 1 || y < 1 || x > 14 || y > 14) ? P("#6B2A1A", 0.05) : (x % 4 === 0 || y % 4 === 0 || x === y) ? P("#8A3A22", 0.06) : P("#F3E6C4", 0.03)),
  door: canvasTex((x, y) => (x === 7 || x === 8) ? P("#5A1410", 0.05) : (x % 4 === 2 && y % 4 === 2) ? "#F2C230" : P("#B32A20", 0.06)),
  marble: canvasTex(nz("#E9E6DD", 0.04)),
  path: canvasTex((x, y) => (x % 8 === 0 || y % 8 === 0) ? P("#6E6E6E", 0.05) : P("#A3A3A0", 0.08)),
  blossom: canvasTex(() => Math.random() < 0.15 ? "#FFFFFF" : P("#F2A6C4", 0.1)),
  fence: canvasTex((x, y) => ((x >= 1 && x <= 3) || (x >= 12 && x <= 14) || (y >= 3 && y <= 5) || (y >= 9 && y <= 11)) ? P("#8C6A3E", 0.08) : NONE),
  snow: canvasTex(nz("#F4F7FA", 0.03)),
  // этап 3Б: верстак и кровать
  lotus: canvasTex((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d > 7.4 || (x > 7 && Math.abs(y - 7.5) < 1) ? NONE : Math.hypot(x - 5, y - 5) < 2.2 ? P("#F2A7C3", 0.08) : P("#3F8F3A", 0.1); }),
  greatwall: canvasTex((x, y) => (y % 4 === 3 || (x + (((y >> 2) & 1) ? 4 : 0)) % 8 === 7) ? P("#7E7666", 0.06) : P("#B3A88E", 0.09)),
  cloud: canvasTex(nz("#FAFBFF", 0.03)),
  flag: canvasTex((x, y) => x <= 1 ? P("#6E5430", 0.05) : (y >= 1 && y <= 8 && x <= 14) ? (Math.hypot(x - 5, y - 4) < 1.6 ? "#F2C230" : P("#D2232A", 0.05)) : NONE),
  bell: canvasTex((x, y) => (y === 3 || y === 12) ? P("#8A5A10", 0.05) : P("#E0A82A", 0.08)),
  furnaceTop: canvasTex((x, y) => (x === 0 || y === 0 || x === 15 || y === 15) ? P("#5E5E60", 0.05) : P("#8A8A8C", 0.1)),
  furnaceSide: canvasTex((x, y) => (x >= 4 && x <= 11 && y >= 8 && y <= 13) ? (y >= 12 ? P("#F08A2A", 0.15) : y === 11 ? P("#B8461A", 0.1) : P("#1E1E1E", 0.06)) : (y === 7 && x >= 3 && x <= 12) ? P("#5E5E60", 0.05) : P("#8A8A8C", 0.12)),
  wbTop: canvasTex((x, y) => (x % 5 === 0 || y % 5 === 0) ? P("#5A4024", 0.05) : P("#A8834F", 0.07)),
  wbSide: canvasTex((x, y) => y < 3 ? P("#5A4024", 0.06) : (x >= 2 && x <= 3 && y >= 5 && y <= 13) ? P("#9A9A9A", 0.05) : (x >= 9 && x <= 13 && y >= 5 && y <= 6) ? P("#6A6A6A", 0.05) : (x === 11 && y > 6 && y < 13) ? P("#6E5430", 0.05) : P("#9C7B4A", 0.07)),
  bedTop: canvasTex((x, y) => y < 5 ? ((x === 0 || x === 15) ? P("#D8D4CA", 0.03) : P("#F6F4EE", 0.03)) : y === 9 ? P("#F2C230", 0.05) : P("#C8302A", 0.06)),
  bedSide: canvasTex((x, y) => y < 6 ? (y === 3 ? P("#F2C230", 0.05) : P("#C8302A", 0.06)) : y < 9 ? P("#F6F4EE", 0.03) : (x < 2 || x > 13) ? P("#5A4024", 0.05) : P("#8C6A3E", 0.07)),
};

const blockGeo = new T.BoxGeometry(1, 1, 1);
const waterGeo = new T.BoxGeometry(1, 0.875, 1); waterGeo.translate(0, -0.0625, 0);
const thinGeo = new T.BoxGeometry(0.32, 1, 0.32);
const lanternGeo = new T.BoxGeometry(0.62, 0.75, 0.62); lanternGeo.translate(0, 0.08, 0);
const openDoorGeo = new T.BoxGeometry(0.14, 1, 0.14);
const bedGeo = new T.BoxGeometry(1, 0.56, 1); bedGeo.translate(0, -0.22, 0);
const lotusGeo = new T.BoxGeometry(0.94, 0.05, 0.94); lotusGeo.translate(0, 0.4, 0);      // лист лотоса на воде
const flagGeo = new T.BoxGeometry(0.06, 1, 0.9);
const bellGeo = new T.BoxGeometry(0.74, 0.85, 0.74); bellGeo.translate(0, -0.07, 0);
const mat6 = (side, top, bottom) => () => { const s = lam(side); return [s, s, lam(top), lam(bottom || top), s, s]; };
const cutout = cv => lam(cv, { alphaTest: 0.5, side: T.DoubleSide });

// id → блок. hz/py/ru — подпись при наведении (автору нравятся подписи на всех блоках)
const BLOCKS = [null,
  { key: "grass",     hz: "草",     py: "cǎo",       ru: "трава",            mats: mat6(CV.grassSide, CV.grassTop, CV.dirt), icon: CV.grassSide },
  { key: "dirt",      hz: "土",     py: "tǔ",        ru: "земля",            icon: CV.dirt },
  { key: "stone",     hz: "石头",   py: "shítou",    ru: "камень",           icon: CV.stone },
  { key: "planks",    hz: "木板",   py: "mùbǎn",     ru: "доски",            icon: CV.planks },
  { key: "log",       hz: "木头",   py: "mùtou",     ru: "бревно",           mats: mat6(CV.logSide, CV.logTop), icon: CV.logSide },
  { key: "leaves",    hz: "树叶",   py: "shùyè",     ru: "листья",           icon: CV.leaves },
  { key: "tileDark",  hz: "瓦",     py: "wǎ",        ru: "черепица",         icon: CV.tileDark, special: true },
  { key: "glass",     hz: "玻璃",   py: "bōli",      ru: "стекло",           icon: CV.glass, special: true, see: true, extra: { transparent: true, opacity: 0.6 } },
  { key: "lantern",   hz: "灯笼",   py: "dēnglong",  ru: "фонарик",          icon: CV.lantern, special: true, see: true, geo: lanternGeo, extra: { emissive: new T.Color("#7a1a0c") } },
  { key: "sand",      hz: "沙子",   py: "shāzi",     ru: "песок",            icon: CV.sand },
  { key: "water",     hz: "水",     py: "shuǐ",      ru: "вода",             icon: CV.water, see: true, pass: true, geo: waterGeo, noBreak: true, extra: { transparent: true, opacity: 0.72, depthWrite: false } },
  { key: "bedrock",   hz: "黑石",   py: "hēi shí",   ru: "чёрный камень (не ломается)", icon: CV.bedrock, noBreak: true },
  { key: "coal",      hz: "煤",     py: "méi",       ru: "уголь",            icon: CV.coal },
  { key: "gold",      hz: "金子",   py: "jīnzi",     ru: "золото",           icon: CV.gold, special: true },
  { key: "crystal",   hz: "水晶",   py: "shuǐjīng",  ru: "кристалл",         icon: CV.crystal, special: true },
  { key: "bamboo",    hz: "竹子",   py: "zhúzi",     ru: "бамбук",           icon: CV.bamboo, see: true, geo: thinGeo },
  { key: "hive",      hz: "蜂巢",   py: "fēngcháo",  ru: "улей (сломай — будет мёд)", icon: CV.hive },
  { key: "farm",      hz: "田",     py: "tián",      ru: "грядка",           mats: mat6(CV.dirt, CV.farmTop, CV.dirt), icon: CV.farmTop },
  { key: "sign",      hz: "牌子",   py: "páizi",     ru: "табличка",         icon: CV.sign, custom: true, pass: true, see: true },
  { key: "redcol",    hz: "红柱",   py: "hóng zhù",  ru: "красная колонна",  icon: CV.redcol },
  { key: "whitewall", hz: "白墙",   py: "bái qiáng", ru: "белая стена",      icon: CV.whitewall },
  { key: "tileGreen", hz: "绿瓦",   py: "lǜ wǎ",     ru: "зелёная черепица", icon: CV.tileGreen, special: true },
  { key: "tileGold",  hz: "黄瓦",   py: "huáng wǎ",  ru: "жёлтая черепица",  icon: CV.tileGold, special: true },
  { key: "paint",     hz: "彩画",   py: "cǎihuà",    ru: "расписная балка",  icon: CV.paint, special: true },
  { key: "lattice",   hz: "窗",     py: "chuāng",    ru: "резное окно",      icon: CV.lattice },
  { key: "door",      hz: "门",     py: "mén",       ru: "дверь (нажми — откроется)", icon: CV.door },
  { key: "doorOpen",  hz: "门",     py: "mén",       ru: "открытая дверь (нажми — закроется)", icon: CV.door, see: true, pass: true, geo: openDoorGeo, mats: () => lam(CV.door) },
  { key: "marble",    hz: "汉白玉", py: "hànbáiyù",  ru: "белый мрамор",     icon: CV.marble },
  { key: "path",      hz: "石板",   py: "shíbǎn",    ru: "каменная плитка",  icon: CV.path },
  { key: "blossom",   hz: "桃花",   py: "táohuā",    ru: "цветы персика",    icon: CV.blossom },
  { key: "fence",     hz: "篱笆",   py: "líba",      ru: "заборчик",         icon: CV.fence, see: true, mats: () => cutout(CV.fence) },
  { key: "snow",      hz: "雪",     py: "xuě",       ru: "снег",             icon: CV.snow },
  // новые блоки — ТОЛЬКО в конец списка (номера старых блоков хранятся в сохранениях детей)
  { key: "workbench", hz: "工作台", py: "gōngzuòtái", ru: "верстак (нажми — крафт)", mats: mat6(CV.wbSide, CV.wbTop, CV.planks), icon: CV.wbSide },
  { key: "bed",       hz: "床",     py: "chuáng",    ru: "кровать (нажми — поспать)", mats: mat6(CV.bedSide, CV.bedTop, CV.planks), icon: CV.bedTop, see: true, geo: bedGeo },
  { key: "furnace",   hz: "炉子",   py: "lúzi",      ru: "печь (нажми — плавить)", mats: mat6(CV.furnaceSide, CV.furnaceTop, CV.furnaceTop), icon: CV.furnaceSide },   // этап 3В-3
  // этап 3В-4: Аллея славы и паркур (places.js)
  { key: "lotus",     hz: "荷叶",   py: "héyè",      ru: "лист лотоса",      icon: CV.lotus, see: true, geo: lotusGeo, mats: () => cutout(CV.lotus) },
  { key: "greatwall", hz: "长城",   py: "Chángchéng", ru: "кирпич Великой стены", icon: CV.greatwall },
  { key: "cloud",     hz: "云",     py: "yún",       ru: "облако",           icon: CV.cloud },
  { key: "flag",      hz: "旗子",   py: "qízi",      ru: "флажок (нажми — задание)", icon: CV.flag, see: true, pass: true, noBreak: true, geo: flagGeo, mats: () => cutout(CV.flag) },
  { key: "bell",      hz: "钟",     py: "zhōng",     ru: "колокол (нажми — финиш!)", icon: CV.bell, see: true, noBreak: true, geo: bellGeo, extra: { emissive: new T.Color("#4a3000") } },
];
const ID = {}; BLOCKS.forEach((b, i) => { if (b) { ID[b.key] = i; b.id = i; } });
BLOCKS.forEach(b => { if (b) b.mat = b.mats ? b.mats() : lam(CV[b.key] || b.icon, b.extra || {}); });
const SOLID = BLOCKS.map(b => !!(b && !b.pass));
const SEE = BLOCKS.map(b => !!(b && b.see));
const SPECIALS = [ID.tileDark, ID.tileGreen, ID.lantern, ID.glass, ID.tileGold, ID.paint];

// =====================================================================
// 3. Хранилище мира
// =====================================================================
const world = new Uint8Array(W * W * H);
const idx = (x, y, z) => x + z * W + y * W * W;
const inside = (x, y, z) => x >= 0 && z >= 0 && y >= 0 && x < W && z < W && y < H;
const get = (x, y, z) => inside(x, y, z) ? world[idx(x, y, z)] : 0;
const set = (x, y, z, v) => { if (inside(x, y, z)) world[idx(x, y, z)] = v; };
const signs = {};             // "x,y,z" → { hz, py, ru, rot, big, off }
const keyOf = (x, y, z) => x + "," + y + "," + z;

// =====================================================================
// 4. Генерация рельефа
// =====================================================================
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(ix, iz, s) { let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, z, s) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, s), b = hash2(ix + 1, iz, s), c = hash2(ix, iz + 1, s), d = hash2(ix + 1, iz + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z, s) => vnoise(x, z, s) * 0.6 + vnoise(x * 2, z * 2, s + 1) * 0.3 + vnoise(x * 4, z * 4, s + 2) * 0.1;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function mountainDepth(x, z) {
  const d1 = (x < 24 && z < 62) ? Math.min(24 - x, 62 - z) : 0;
  const d2 = (z < 30 && x < 73) ? Math.min(30 - z, 73 - x) : 0;
  return Math.max(d1, d2);
}
function villageDepth(x, z) { return Math.min(x - 24, 72 - x, z - 30, 61 - z); }

let R = Math.random;
const rand = n => Math.floor(R() * n);
const hmap = new Int16Array(W * W);
const H_ = (x, z) => hmap[x + z * W];

function generate(seed) {
  R = mulberry32(seed);
  world.fill(0); for (const k in signs) delete signs[k];
  // --- высоты ---
  for (let x = 0; x < W; x++) for (let z = 0; z < W; z++) {
    let h = SURF + (fbm(x / 18, z / 18, seed) - 0.5) * 7;
    const md = mountainDepth(x, z);
    if (md > 0) h += Math.min(1, md / 12) * (5 + fbm(x / 11 + 30, z / 11 + 30, seed + 5) * 24);
    const vd = villageDepth(x, z);
    if (vd > -5) h += (SURF - h) * smooth(-5, 1, vd);
    if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 7 || (z >= 62 && Math.abs(x - 48) < 4) || (z >= 60 && z <= 70 && Math.abs(x - 48) < 11)) h = SURF;
    if (x < 23 && Math.abs(z - 51) < 4) h = Math.min(h, SURF + (23 - x) * 0.6);   // перевал за горными воротами   // ровная площадка старта и дорога к воротам
    const dl = Math.hypot(x - LAKE.x, z - LAKE.z);
    if (dl < LAKE.r) h = SEA - 1 - Math.round(3 * (1 - dl / LAKE.r));
    else if (dl < LAKE.r + 3) h = Math.max(SURF, Math.min(h, SURF + (dl - LAKE.r) * 0.7));
    hmap[x + z * W] = Math.max(5, Math.min(H - 6, Math.round(h)));
  }
  // --- слои ---
  for (let x = 0; x < W; x++) for (let z = 0; z < W; z++) {
    const h = H_(x, z), dl = Math.hypot(x - LAKE.x, z - LAKE.z);
    set(x, 0, z, ID.bedrock);
    for (let y = 1; y <= h; y++) {
      let b = y < h - 3 ? ID.stone : y < h ? ID.dirt : ID.grass;
      if (dl < LAKE.r + 1.5 && y >= h - 2) b = ID.sand;
      if (y === h && h >= SURF + 11) b = h >= SURF + 17 ? ID.snow : ID.stone;
      set(x, y, z, b);
    }
    if (dl < LAKE.r) for (let y = h + 1; y <= SEA; y++) set(x, y, z, ID.water);
  }
  // --- руды ---
  const cluster = (x, y, z, b) => { set(x, y, z, b); for (let k = 0; k < 2 + rand(3); k++) { const nx = x + rand(3) - 1, ny = y + rand(3) - 1, nz2 = z + rand(3) - 1; if (get(nx, ny, nz2) === ID.stone) set(nx, ny, nz2, b); } };
  for (let y = 1; y < H; y++) for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    if (world[idx(x, y, z)] !== ID.stone || y > H_(x, z) - 4) continue;
    const r = R();
    if (y <= 6 && r < 0.004) cluster(x, y, z, ID.crystal);
    else if (y <= 10 && r < 0.006) cluster(x, y, z, ID.gold);
    else if (r < 0.012) cluster(x, y, z, ID.coal);
  }
  for (const [x, y, z] of [[44, 9, 52], [52, 10, 80], [60, 8, 74]]) cluster(x, y, z, ID.gold);   // золото поближе — для поручения
  cluster(50, 5, 50, ID.crystal);
  // --- пещеры (под горами и под поляной) ---
  for (let c = 0; c < 9; c++) {
    let x = 4 + rand(88), y = 5 + rand(7), z = 4 + rand(88);
    if (zoneAt(x, z) === "village" || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 4) continue;
    let yaw = R() * 6.28;
    for (let s = 0; s < 50; s++) {
      yaw += (R() - 0.5) * 0.8; x += Math.sin(yaw); z += Math.cos(yaw); y = Math.max(3, Math.min(12, y + (R() - 0.5) * 0.7));
      const rad = 1.2 + R() * 0.9;
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) {
        if (dx * dx + dy * dy + dz * dz > rad * rad) continue;
        const cx = Math.round(x + dx), cy = Math.round(y + dy), cz = Math.round(z + dz);
        if (!inside(cx, cy, cz) || cy < 1 || cy > H_(cx, cz) - 3) continue;
        if (Math.hypot(cx - LAKE.x, cz - LAKE.z) < LAKE.r + 3) continue;
        set(cx, cy, cz, 0);
      }
    }
  }
  // --- деревья (с ульями), бамбук ---
  const trees = [];
  for (let i = 0; i < 1500 && trees.length < 95; i++) {
    const x = 3 + rand(W - 6), z = 3 + rand(W - 6), h = H_(x, z), zone = zoneAt(x, z);
    if (zone === "village" || get(x, h, z) !== ID.grass) continue;
    if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 3 || Math.hypot(x - SPAWN.x, z - SPAWN.z) < 9 || (z >= 58 && Math.abs(x - 48) < 9)) continue;
    if (zone === "meadow" && R() < 0.55) continue;
    if (trees.some(([tx, tz]) => Math.abs(tx - x) < 4 && Math.abs(tz - z) < 4)) continue;
    trees.push([x, z]); tree(x, h + 1, z, zone === "bamboo" ? 0.45 : 0.12);
  }
  const groves = [[80, 40, 6], [88, 18, 5], [78, 10, 5], [90, 52, 4], [84, 30, 5], [64, 76, 3]];
  for (const [gx, gz, r] of groves) for (let k = 0; k < r * 5; k++) {
    const x = gx + rand(2 * r + 1) - r, z = gz + rand(2 * r + 1) - r;
    if (!inside(x, 1, z) || Math.hypot(x - gx, z - gz) > r) continue;
    const h = H_(x, z); if (get(x, h, z) !== ID.grass || get(x, h + 1, z)) continue;
    const hh = 4 + rand(4); for (let y = h + 1; y <= h + hh; y++) set(x, y, z, ID.bamboo);
  }
  // --- постройки ---
  buildVillage(); buildBorders();
  buildPlaces(false);              // Аллея славы и паркур (places.js)
}
function tree(x, y0, z, hiveChance) {
  const th = 5 + rand(2), top = y0 + th - 1;
  for (let y = y0; y <= top; y++) set(x, y, z, ID.log);
  for (let dy = -2; dy <= 1; dy++) {
    const r = dy >= 0 ? 1 : 2;
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2 && R() < 0.7) continue;
      if (dy === 1 && Math.abs(dx) + Math.abs(dz) > 1) continue;
      if (!get(x + dx, top + dy, z + dz)) set(x + dx, top + dy, z + dz, ID.leaves);
    }
  }
  if (R() < hiveChance) { const [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][rand(4)]; if (!get(x + dx, top - 3, z + dz)) set(x + dx, top - 3, z + dz, ID.hive); }
}

// =====================================================================
// 5. Постройки в китайском стиле (как в макете preview_design.html)
// =====================================================================
function fillB(b, x0, y0, z0, x1, y1, z1) {
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) set(x, y, z, b);
}
// Крыша: слои сужаются к коньку, углы нижнего слоя загнуты вверх, на концах — золото
function roof(b, x0, z0, x1, z1, y, horns = true) {
  let first = true;
  for (;;) {
    fillB(b, x0, y, z0, x1, y, z1);
    if (first && horns) for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { set(cx, y + 1, cz, b); set(cx, y + 2, cz, ID.gold); }
    first = false;
    if (x1 - x0 <= 0 || z1 - z0 <= 0) { set(x0, y + 1, z0, ID.gold); set(x1, y + 1, z1, ID.gold); return y + 1; }
    x0++; z0++; x1--; z1--; y++;
  }
}
function clearAbove(x0, z0, x1, z1, yTop = GY + 12) { fillB(0, x0, GY, z0, x1, yTop, z1); }
function placeSign(x, y, z, w, extra) { set(x, y, z, ID.sign); signs[keyOf(x, y, z)] = Object.assign({ hz: w.hz, py: w.py, ru: w.ru, rot: 0 }, extra || {}); }

// Ворота 牌坊. axis "x" — ворота стоят вдоль оси x (проход по z); "z" — наоборот.
function paifang(cx, cz, axis, w, tile, doors) {
  const at = (u, y, v, b) => axis === "x" ? set(cx + u, y, cz + v, b) : set(cx + v, y, cz + u, b);
  for (let u = -8; u <= 8; u++) for (let v = -2; v <= 2; v++) for (let y = GY; y <= GY + 11; y++) at(u, y, v, 0);
  for (const u of [-5, -2, 2, 5]) { for (let y = GY; y <= GY + 4; y++) at(u, y, 0, ID.redcol); at(u, GY - 1, 0, ID.marble); }
  for (let u = -6; u <= 6; u++) { at(u, GY + 5, 0, ID.paint); at(u, GY + 6, 0, ID.paint); }
  const rf = (u0, u1, y) => { for (let u = u0; u <= u1; u++) for (let v = -1; v <= 1; v++) at(u, y, v, tile); for (const u of [u0, u1]) for (const v of [-1, 1]) { at(u, y + 1, v, tile); at(u, y + 2, v, ID.gold); } for (let u = u0 + 1; u <= u1 - 1; u++) at(u, y + 1, 0, tile); at(u0 + 1, y + 2, 0, ID.gold); at(u1 - 1, y + 2, 0, ID.gold); };
  rf(-7, -2, GY + 7); rf(2, 7, GY + 7); rf(-3, 3, GY + 8);
  const lan = (u) => at(u, GY + 4, 0, ID.lantern);
  lan(-3); lan(0); lan(3);
  if (doors) for (const u of [-4, -3, -1, 0, 1, 3, 4]) for (let y = GY; y <= GY + 1; y++) at(u, y, 0, ID.door);
  // табличка над центральным проходом (перед балкой)
  const sx = axis === "x" ? cx : cx + 1, sz = axis === "x" ? cz + 1 : cz;
  placeSign(sx, GY + 6, sz, w, { big: true, rot: axis === "x" ? 0 : Math.PI / 2, off: axis === "x" ? [0, 0, -0.38] : [-0.38, 0, 0] });
  // земля под воротами (с той стороны может быть ниже)
  for (let u = -8; u <= 8; u++) for (let v = -2; v <= 2; v++) { at(u, GY - 1, v, ID.path); for (let y = GY - 2; y > GY - 6; y--) { const p2 = axis === "x" ? [cx + u, y, cz + v] : [cx + v, y, cz + u]; if (!get(...p2)) set(...p2, ID.dirt); } }
}
const GATES = {   // ворота в локации и клетки их дверей
  village:   { cx: 48, cz: 62, axis: "x", w: { hz: "你好", py: "nǐ hǎo", ru: "«Привет!» — ворота в деревню" }, tile: ID.tileGreen },
  bamboo:    { cx: 73, cz: 51, axis: "z", w: { hz: "竹林", py: "zhúlín", ru: "«Бамбуковый лес»" }, tile: ID.tileGreen },
  mountains: { cx: 23, cz: 51, axis: "z", w: { hz: "山", py: "shān", ru: "«Горы»" }, tile: ID.tileGold },
};
function gateDoorCells(zone) {
  const g = GATES[zone], out = [];
  for (const u of [-4, -3, -1, 0, 1, 3, 4]) for (let y = GY; y <= GY + 1; y++) out.push(g.axis === "x" ? [g.cx + u, y, g.cz] : [g.cx, y, g.cz + u]);
  return out;
}
function lanternPost(x, z) { for (let y = GY; y <= GY + 2; y++) set(x, y, z, ID.redcol); set(x, GY + 3, z, ID.lantern); }
function blossomTree(x, z, pink = true) {
  for (let y = GY; y < GY + 3; y++) set(x, y, z, ID.log);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let y = GY + 3; y <= GY + 5; y++) {
    const r = Math.abs(dx) + Math.abs(dz) + (y === GY + 5 ? 2 : 0);
    if (r <= 3) set(x + dx, y, z + dz, pink ? ID.blossom : ID.leaves);
  }
  set(x, GY + 3, z, ID.log);
}
function houseA(x0, z0) {          // белые стены, красные колонны, тёмная черепица, 福 на двери. Фасад — сторона z1.
  const x1 = x0 + 6, z1 = z0 + 4, door = x0 + 3;
  clearAbove(x0 - 2, z0 - 2, x1 + 2, z1 + 2);
  fillB(ID.marble, x0 - 1, GY - 1, z0 - 1, x1 + 1, GY - 1, z1 + 1);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (!(x === x0 || x === x1 || z === z0 || z === z1)) continue;
    for (let y = GY; y <= GY + 2; y++) {
      const col = (z === z1 && (x - x0) % 2 === 0) || ((x === x0 || x === x1) && (z === z0 || z === z1 || z === z0 + 2));
      let b = col ? ID.redcol : ID.whitewall;
      if (!col && y === GY + 1 && z === z1 && (x === x0 + 1 || x === x1 - 1)) b = ID.lattice;
      if (!col && y === GY + 1 && (x === x0 || x === x1) && (z === z0 + 1 || z === z1 - 1)) b = ID.lattice;
      if (x === door && z === z1 && y <= GY + 1) b = ID.door;
      set(x, y, z, b);
    }
    set(x, GY + 3, z, ID.paint);
  }
  roof(ID.tileDark, x0 - 1, z0 - 1, x1 + 1, z1 + 1, GY + 4);
  set(door - 2, GY + 2, z1 + 1, ID.lantern); set(door + 2, GY + 2, z1 + 1, ID.lantern);
  placeSign(door, GY + 2, z1 + 1, { hz: "福", py: "fú", ru: "«счастье» — вешают на дверь на Новый год" }, { off: [0, 0, -0.42], fu: true });
}
function houseB(x0, z0) {          // двухэтажный 楼 с зелёной черепицей
  const x1 = x0 + 4, z1 = z0 + 4, door = x0 + 2;
  clearAbove(x0 - 2, z0 - 2, x1 + 2, z1 + 2);
  fillB(ID.marble, x0 - 1, GY - 1, z0 - 1, x1 + 1, GY - 1, z1 + 1);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (!(x === x0 || x === x1 || z === z0 || z === z1)) continue;
    const corner = (x === x0 || x === x1) && (z === z0 || z === z1);
    for (let y = GY; y <= GY + 2; y++) set(x, y, z, corner ? ID.redcol : (x === door && z === z1 && y <= GY + 1 ? ID.door : ID.lattice));
  }
  fillB(ID.tileGreen, x0 - 1, GY + 3, z0 - 1, x1 + 1, GY + 3, z1 + 1);
  for (const [cx, cz] of [[x0 - 1, z0 - 1], [x1 + 1, z0 - 1], [x0 - 1, z1 + 1], [x1 + 1, z1 + 1]]) { set(cx, GY + 4, cz, ID.tileGreen); set(cx, GY + 5, cz, ID.gold); }
  for (let x = x0 + 1; x <= x1 - 1; x++) for (let z = z0 + 1; z <= z1 - 1; z++) {
    if (!(x === x0 + 1 || x === x1 - 1 || z === z0 + 1 || z === z1 - 1)) continue;
    const corner = (x === x0 + 1 || x === x1 - 1) && (z === z0 + 1 || z === z1 - 1);
    for (let y = GY + 4; y <= GY + 5; y++) set(x, y, z, corner ? ID.redcol : ID.lattice);
  }
  for (let x = x0; x <= x1; x++) set(x, GY + 4, z1, ID.fence);
  roof(ID.tileGreen, x0, z0, x1, z1, GY + 6);
  set(door - 1, GY + 2, z1 + 1, ID.lantern); set(door + 1, GY + 2, z1 + 1, ID.lantern);
}
function pavilion(cx, cz) {        // беседка 亭子 с золотой крышей
  clearAbove(cx - 4, cz - 4, cx + 4, cz + 4);
  fillB(ID.marble, cx - 3, GY - 1, cz - 3, cx + 3, GY - 1, cz + 3);
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) for (let y = GY; y <= GY + 2; y++) set(cx + dx, y, cz + dz, ID.redcol);
  roof(ID.tileGold, cx - 3, cz - 3, cx + 3, cz + 3, GY + 3);
  set(cx, GY, cz, ID.marble);
  set(cx - 2, GY + 2, cz + 3, ID.lantern); set(cx + 2, GY + 2, cz + 3, ID.lantern);
}
function pond(x0, z0, x1, z1) {     // пруд с горбатым мостиком
  clearAbove(x0, z0, x1, z1);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const rim = x === x0 || x === x1 || z === z0 || z === z1;
    if (rim) set(x, GY - 1, z, ID.marble); else { set(x, GY - 1, z, ID.water); set(x, GY - 2, z, ID.sand); set(x, GY - 3, z, ID.sand); }
  }
  const zb = Math.floor((z0 + z1) / 2), n = x1 - x0 + 1;
  for (let i = 0; i < n; i++) { const hgt = Math.min(i, n - 1 - i) >= 2 ? 1 : 0; for (const z of [zb, zb + 1]) { set(x0 + i, GY - 1, z, ID.marble); if (hgt) set(x0 + i, GY, z, ID.marble); } }
}
function freePlot(x0, z0, x1, z1, label) {   // свободная земля 空地 за заборчиком
  clearAbove(x0, z0, x1, z1);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    set(x, GY - 1, z, ID.grass);
    const edge = x === x0 || x === x1 || z === z0 || z === z1;
    if (edge) set(x, GY, z, ID.fence);
  }
  return label;
}
function buildVillage() {
  // дорога от старта к воротам и через деревню
  for (let z = 34; z <= 90; z++) for (let x = 47; x <= 49; x++) { const h = H_(x, z); if (h === SURF) { set(x, h, z, ID.path); for (let y = h + 1; y < h + 8; y++) set(x, y, z, 0); } }
  // свободные участки 空地 слева и справа (улица делит их пополам)
  freePlot(26, 31, 32, 60); freePlot(64, 31, 70, 60);
  for (let x = 24; x <= 72; x++) for (let z = 50; z <= 52; z++) { set(x, GY - 1, z, ID.path); fillB(0, x, GY, z, x, GY + 8, z); }
  placeSign(33, GY, 49, { hz: "空地", py: "kòngdì", ru: "свободная земля — строй что хочешь!" }, { rot: Math.PI / 2 });
  placeSign(63, GY, 49, { hz: "空地", py: "kòngdì", ru: "свободная земля — строй что хочешь!" }, { rot: -Math.PI / 2 });
  for (let x = 65; x <= 68; x++) for (const z of [34, 35, 37, 38]) set(x, GY - 1, z, ID.farm);   // пример грядок
  paifang(GATES.village.cx, GATES.village.cz, "x", GATES.village.w, GATES.village.tile, true);
  houseA(35, 42); houseA(38, 54);
  houseB(54, 41); houseB(58, 54);
  pond(51, 55, 57, 60);
  pavilion(48, 35);
  for (const z of [38, 44, 56]) { lanternPost(45, z); lanternPost(51, z); }
  for (const [x, z] of [[45, 48], [62, 47], [42, 37], [55, 36], [37, 37]]) blossomTree(x, z, (x + z) % 3 !== 0);
  paifang(GATES.bamboo.cx, GATES.bamboo.cz, "z", GATES.bamboo.w, GATES.bamboo.tile, true);
  paifang(GATES.mountains.cx, GATES.mountains.cz, "z", GATES.mountains.w, GATES.mountains.tile, true);
}
// Заборчики по границам локаций (проход только через ворота)
function buildBorders() {
  const fenceAt = (x, z) => { if (!inside(x, 1, z)) return; let y = H_(x, z) + 1; while (get(x, y, z) && y < H - 2) y++; if (get(x, y - 1, z) === ID.water) return; set(x, y, z, ID.fence); };
  for (let x = 0; x < W; x++) if (Math.abs(x - 48) > 8) fenceAt(x, 61);
  for (let z = 0; z < 62; z++) if (Math.abs(z - GATES.bamboo.cz) > 8) fenceAt(74, z);
  for (let z = 30; z < 62; z++) if (Math.abs(z - GATES.mountains.cz) > 8) fenceAt(22, z);
  for (let x = 23; x < 74; x++) fenceAt(x, 28);
  // по бокам от ворот, чтобы не было щелей
  for (const d of [6, 7, 8]) for (const sg of [-1, 1]) {
    fenceAt(GATES.village.cx + sg * d, GATES.village.cz);
    fenceAt(GATES.bamboo.cx, GATES.bamboo.cz + sg * d);
    fenceAt(GATES.mountains.cx, GATES.mountains.cz + sg * d);
  }
}

// =====================================================================
// 6. Отрисовка кусками 16×16: меняется блок — перерисовывается только его кусок
// =====================================================================
const NB = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function exposed(x, y, z, b) {
  for (const [dx, dy, dz] of NB) {
    const nx = x + dx, ny = y + dy, nz2 = z + dz;
    if (ny < 0) continue;
    if (nx < 0 || nz2 < 0 || nx >= W || nz2 >= W) { if (b === ID.water) continue; return true; }
    if (ny >= H) return true;
    const n = world[idx(nx, ny, nz2)];
    if (b === ID.water) { if (n === 0) return true; continue; }
    if (!n || (SEE[n] && n !== b) || (SEE[b] && b !== ID.glass)) return true;
  }
  return false;
}
const chunkMeshes = {};
const tmpM = new T.Matrix4();
const dirty = new Set();
function buildChunk(cx, cz) {
  const k = cx + "," + cz;
  (chunkMeshes[k] || []).forEach(m => { scene.remove(m); m.dispose && m.dispose(); });
  const lists = BLOCKS.map(() => []);
  for (let y = 0; y < H; y++) for (let z = cz * CH; z < cz * CH + CH; z++) for (let x = cx * CH; x < cx * CH + CH; x++) {
    const b = world[idx(x, y, z)];
    if (b && !BLOCKS[b].custom && exposed(x, y, z, b)) lists[b].push(x, y, z);
  }
  const meshes = [];
  lists.forEach((l, b) => {
    if (!b || !l.length) return;
    const n = l.length / 3, m = new T.InstancedMesh(BLOCKS[b].geo || blockGeo, BLOCKS[b].mat, n);
    for (let i = 0; i < n; i++) { tmpM.makeTranslation(l[i * 3] + 0.5, l[i * 3 + 1] + 0.5, l[i * 3 + 2] + 0.5); m.setMatrixAt(i, tmpM); }
    m.instanceMatrix.needsUpdate = true; m.frustumCulled = false;
    scene.add(m); meshes.push(m);
  });
  chunkMeshes[k] = meshes;
}
function markDirty(x, z) {
  const cx = x >> 4, cz = z >> 4;
  for (const [dx, dz] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const ax = x + dx, az = z + dz;
    if (ax >= 0 && az >= 0 && ax < W && az < W) dirty.add((ax >> 4) + "," + (az >> 4));
  }
  dirty.add(cx + "," + cz);
}
function setB(x, y, z, v) { set(x, y, z, v); markDirty(x, z); }
function rebuild(all) {
  if (all) for (let cx = 0; cx < W / CH; cx++) for (let cz = 0; cz < W / CH; cz++) dirty.add(cx + "," + cz);
  dirty.forEach(k => { const [cx, cz] = k.split(",").map(Number); buildChunk(cx, cz); });
  dirty.clear();
}

// =====================================================================
// 7. Таблички (牌子) и украшения
// =====================================================================
const signMeshes = {};
function signCanvas(w, big) {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 160;
  const g = cv.getContext("2d");
  g.fillStyle = big ? "#1E3A6E" : (w.fu ? "#C8302A" : "#B8925A"); g.fillRect(0, 0, 256, 160);
  g.strokeStyle = big || w.fu ? "#F2D06B" : "#6E5430"; g.lineWidth = 10; g.strokeRect(5, 5, 246, 150);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = big || w.fu ? "#F2D06B" : "#2A1A0A";
  let fs = big ? 100 : 84; g.font = `bold ${fs}px serif`;
  while (g.measureText(w.hz).width > 228 && fs > 18) { fs -= 4; g.font = `bold ${fs}px serif`; }
  g.fillText(w.hz, 128, big || w.fu ? 82 : 66);
  if (!big && !w.fu) { let ps = 30; g.font = `${ps}px sans-serif`; while (g.measureText(w.py).width > 228 && ps > 12) { ps -= 2; g.font = `${ps}px sans-serif`; } g.fillStyle = "#5a3a12"; g.fillText(w.py, 128, 128); }
  return cv;
}
const postMat = lam(CV.logSide);
function makeSignMesh(x, y, z) {
  const k = keyOf(x, y, z), s = signs[k];
  if (signMeshes[k]) { scene.remove(signMeshes[k]); delete signMeshes[k]; }
  if (!s) return;
  const g = new T.Group();
  const face = new T.MeshLambertMaterial({ map: new T.CanvasTexture(signCanvas(s, s.big)) }), edge = C(s.big ? "#1E3A6E" : "#8C6A3E");
  const mats = [edge, edge, edge, edge, face, face];
  if (s.big) { const b = new T.Mesh(new T.BoxGeometry(2.8, 1.25, 0.2), mats); b.position.y = 0.5; g.add(b); }
  else if (s.fu) { const b = new T.Mesh(new T.BoxGeometry(0.6, 0.6, 0.06), mats); b.position.y = 0.4; b.rotation.z = Math.PI / 4; g.add(b); }
  else {
    const post = new T.Mesh(new T.BoxGeometry(0.12, 0.6, 0.12), postMat); post.position.y = 0.3; g.add(post);
    const b = new T.Mesh(new T.BoxGeometry(0.95, 0.6, 0.08), mats); b.position.y = 0.78; g.add(b);
  }
  const off = s.off || [0, 0, 0];
  g.position.set(x + 0.5 + off[0], y + off[1], z + 0.5 + off[2]); g.rotation.y = s.rot || 0;
  g.userData = { word: s, sign: k };
  scene.add(g); signMeshes[k] = g;
}
function rebuildSigns() { for (const k in signMeshes) { scene.remove(signMeshes[k]); delete signMeshes[k]; } for (const k in signs) { const [x, y, z] = k.split(",").map(Number); makeSignMesh(x, y, z); } }
const decorObjs = [];
function buildDecor() {
  decorObjs.forEach(o => scene.remove(o)); decorObjs.length = 0;
  for (const zn in GATES) for (const u of [-7, 7]) {
    const gt = GATES[zn], v = zn === "bamboo" ? -2 : 2;
    const g = makeLion();
    if (gt.axis === "x") { g.position.set(gt.cx + u + 0.5, GY, gt.cz + v + 0.5); g.rotation.y = v > 0 ? 0 : Math.PI; }
    else { g.position.set(gt.cx + v + 0.5, GY, gt.cz + u + 0.5); g.rotation.y = v > 0 ? Math.PI / 2 : -Math.PI / 2; }
    g.userData = { word: { hz: "石狮子", py: "shí shīzi", ru: "каменный лев — охраняет ворота" } };
    scene.add(g); decorObjs.push(g);
  }
  fameDecor();                        // статуи Аллеи славы (places.js)
}
