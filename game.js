// Джунго 中国 — обучающая игра-песочница. Ядро: игрок, задания, уроки, животные, сохранение, управление.
// Зависит от: lib/three.min.js, words.js, models.js, world.js.
"use strict";
const $ = id => document.getElementById(id);

// =====================================================================
// 1. Настройки и слова
// =====================================================================
const REACH = 10, QUIZ_EVERY = 3, GIANT_AFTER = 15, GIANT_HP = 15, KNOW = 3;
const SAVE_KEY = "dzhungo_save_v1", SET_KEY = "dzhungo_settings", TEACH_KEY = "dzhungo_teacher";
const TEACHER_HASH = 182863525;   // пароль учителя (сообщён автору)
let MAX_LESSON = Math.max(...WORDS.map(w => w.lesson));            // let: учитель может добавить урок из таблицы (applyExtra)

const ANIMAL_WORDS = [
  { hz: "猫", py: "māo", ru: "кошка", lesson: 0 },
  { hz: "狗", py: "gǒu", ru: "собака", lesson: 0 },
  { hz: "羊", py: "yáng", ru: "овечка", lesson: 0 },
  { hz: "小熊猫", py: "xiǎo xióngmāo", ru: "красная панда", lesson: 0 },
  { hz: "熊猫", py: "xióngmāo", ru: "большая панда", lesson: 0 },
  { hz: "熊", py: "xióng", ru: "медведь (мишка)", lesson: 0 },
  { hz: "龙", py: "lóng", ru: "дракон", lesson: 0 },
];
const FOODS = [
  { key: "fish",   hz: "鱼",   py: "yú",      ru: "рыба",     icon: "🐟", lesson: 0 },
  { key: "meat",   hz: "肉",   py: "ròu",     ru: "мясо",     icon: "🍖", lesson: 0 },
  { key: "bamboo", hz: "竹子", py: "zhúzi",   ru: "бамбук",   icon: "🎋", lesson: 0 },
  { key: "honey",  hz: "蜂蜜", py: "fēngmì",  ru: "мёд",      icon: "🍯", lesson: 0 },
  { key: "apple",  hz: "苹果", py: "píngguǒ", ru: "яблоко",   icon: "🍎", lesson: 0 },
  { key: "baozi",  hz: "包子", py: "bāozi",   ru: "пирожок баоцзы", icon: "🥟", lesson: 0 },
  { key: "grass",  hz: "草",   py: "cǎo",     ru: "трава",    icon: "🌿", lesson: 0 },
  { key: "bone",   hz: "骨头", py: "gǔtou",   ru: "кости (со скелетона 骷髅)", icon: "🦴", lesson: 0 },   // этап 3В-2: только со скелетов, в заданиях не спрашивается
];
const FOOD = Object.fromEntries(FOODS.map(f => [f.key, f]));
const COUNTRY_WORDS = [   // страны: Китай, Россия, Беларусь (решение автора) — после урока 3
  { hz: "俄罗斯", py: "Éluósī", ru: "Россия", lesson: 3, bonus: true },
  { hz: "白俄罗斯", py: "Bái'éluósī", ru: "Беларусь", lesson: 3, bonus: true },
  { hz: "俄罗斯人", py: "Éluósī rén", ru: "россиянин", lesson: 3, bonus: true },
  { hz: "白俄罗斯人", py: "Bái'éluósī rén", ru: "белорус", lesson: 3, bonus: true },
];
const LIKES = { "猫": ["fish"], "狗": ["meat", "bone"], "羊": ["grass"], "小熊猫": ["bamboo"], "熊猫": ["bamboo", "baozi"], "熊": ["honey", "fish"], "龙": ["apple"] };
const BONUS = ANIMAL_WORDS.concat(FOODS.filter(f => f.key !== "grass" && f.key !== "bone"));
let ALL_WORDS = WORDS.concat(BONUS, COUNTRY_WORDS, EXTRA_BONUS);

// =====================================================================
// 2. Сцена
// =====================================================================
const scene = new T.Scene();
const DAY = new T.Color("#8DB4DE"), NIGHT = new T.Color("#262A44");
scene.background = DAY.clone();
scene.fog = new T.Fog(scene.background, 34, 70);
const camera = new T.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 200);
const renderer = new T.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.insertBefore(renderer.domElement, document.body.firstChild);
addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
const hemi = new T.HemisphereLight(0xffffff, 0x556644, 0.85); scene.add(hemi);
const sun = new T.DirectionalLight(0xffffff, 0.6); sun.position.set(0.5, 1, 0.3); scene.add(sun);
const cloudMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
const clouds = new T.Group(); scene.add(clouds);
for (let i = 0; i < 26; i++) {
  const c = new T.Mesh(new T.BoxGeometry(4 + Math.random() * 9, 1, 3 + Math.random() * 6), cloudMat);
  c.position.set(Math.random() * 150 - 30, 44 + Math.random() * 4, Math.random() * 150 - 30); clouds.add(c);
}

// =====================================================================
// 3. Звук: голос, сигналы, музыка
// =====================================================================
let zhVoice = null;
function pickVoice() { const vs = speechSynthesis.getVoices(); zhVoice = vs.find(v => /^zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null; }
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text) {
  if (!("speechSynthesis" in window) || !text) return false;
  const u = new SpeechSynthesisUtterance(text); u.lang = "zh-CN"; if (zhVoice) u.voice = zhVoice; u.rate = 0.8;
  speechSynthesis.cancel(); speechSynthesis.speak(u); return !!zhVoice;
}
let actx = null;
const ac = () => (actx = actx || new (window.AudioContext || window.webkitAudioContext)());
function beep(freq, dur, type = "square", vol = 0.08) {
  try {
    const c = ac(), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = vol;
    o.connect(g); g.connect(c.destination); o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur); o.stop(c.currentTime + dur);
  } catch (e) { /* звук не обязателен */ }
}
const sndGood = () => { beep(988, 0.12); setTimeout(() => beep(1319, 0.25), 110); };
const sndBad = () => beep(160, 0.3, "sawtooth", 0.06);
const sndBreak = () => beep(120 + Math.random() * 60, 0.08, "triangle", 0.12);
// Музыка: своя мелодия на китайской пятинотной гамме (宫商角徵羽), тихо, можно выключить
const music = { on: true, timer: null, step: 0, note: 4, gain: null };
const PENTA = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0, 880.0];
function musicNote(f, dur, type, vol) {
  const c = ac(), o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(music.gain); o.start(t0); o.stop(t0 + dur + 0.05);
}
function musicTick() {
  if (document.hidden) return;
  const s = music.step++;
  if (s % 16 === 0) musicNote(s % 32 === 0 ? 130.8 : 98.0, 3.2, "sine", 0.5);
  if (Math.random() < 0.25 && s % 2) return;
  music.note = Math.max(0, Math.min(PENTA.length - 1, music.note + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
  musicNote(PENTA[music.note], s % 4 === 3 ? 0.9 : 0.45, "triangle", 0.35);
}
function setMusic(on) {
  music.on = on; $("musicBtn").textContent = on ? "🎵" : "🔇"; $("musicBtn").title = on ? "Музыка играет — нажми, чтобы выключить (M)" : "Музыка выключена (M)";
  try {
    if (on && !music.timer) { const c = ac(); c.resume && c.resume(); music.gain = music.gain || c.createGain(); music.gain.gain.value = 0.06; music.gain.connect(c.destination); music.timer = setInterval(musicTick, 380); }
    if (!on && music.timer) { clearInterval(music.timer); music.timer = null; }
  } catch (e) { /* без музыки */ }
  saveSettings();
}

// =====================================================================
// 4. Инвентарь, вкусняшки, статистика
// =====================================================================
const inv = new Array(BLOCKS.length).fill(0);
const START_INV = { planks: 24, log: 10, stone: 12, dirt: 10, whitewall: 12, redcol: 8, tileDark: 12, lattice: 4, door: 2, lantern: 4, fence: 12, farm: 6, sign: 3, glass: 4, path: 8, marble: 6 };
const hotbar = ["planks", "log", "stone", "whitewall", "redcol", "tileDark", "lattice", "door", "lantern"].map(k => ID[k]);
let sel = 0;
const food = { fish: 1, meat: 1, bamboo: 0, honey: 0, apple: 2, baozi: 0, grass: 2 , bone: 0 };
let stats = { xp: 0, correct: 0, actions: 0, streak: 0, right: {}, wrong: {}, days: {}, tamed: 0, fish: 0, harvest: 0,
  stars: 0, met: {}, placed: {}, quests: 0, talks: 0, quest: null, sec: 0, today: { d: "", r: 0, w: 0, s: 0 } };   // вторая строка — этап 2
const PLACEABLE = BLOCKS.filter(b => b && !["water", "bedrock", "doorOpen", "flag", "bell"].includes(b.key)).map(b => b.id);
let playerName = "";
let teacher = localStorage.getItem(TEACH_KEY) === "1";

// =====================================================================
// 5. Уроки и открытие локаций
// =====================================================================
const lessonWords = n => WORDS.filter(w => w.lesson === n);
const known = w => (stats.right[w.hz] || 0) >= KNOW;
function lessonLearned(n) { const ws = lessonWords(n); return ws.length > 0 && ws.every(known); }
const greenTo = () => Math.min(MAX_LESSON, Math.max(0, stats.green | 0));      // «зелёный свет» учителя из таблицы: уроки 1..N засчитаны
function learnedReal() { let n = 0; while (n < MAX_LESSON && lessonLearned(n + 1)) n++; return n; }   // выучено самим ребёнком (для отчёта)
function learnedCount() { let n = 0; while (n < MAX_LESSON && (n + 1 <= greenTo() || lessonLearned(n + 1))) n++; return n; }
const greenWords = () => { const G = greenTo(), L = curLesson(); return G ? WORDS.filter(w => w.lesson > G && w.lesson <= L && !known(w)).concat(WORDS.filter(w => w.lesson > G && w.lesson <= L && known(w))) : []; };
function applyGreen(n) {                // пришло из таблицы учителя
  if (n === undefined || n === null) return;
  n = Math.max(0, n | 0); if ((stats.green | 0) === n) return;
  const before = learnedCount(); stats.green = n; lastLearned = learnedCount();
  openGates(); updateHud(); saveGame();
  if (n > 0) toast(`👩‍🏫 Учитель дал зелёный свет: уроки 1–${Math.min(n, MAX_LESSON)} засчитаны! ✅` + (learnedCount() > before ? "<br><small>Открылись новые места!</small>" : "") + (greenTo() >= MAX_LESSON ? "<br><small>Обязательных вопросов больше нет — играй спокойно</small>" : "<br><small>Вопросы — только по новым словам</small>"));
}
function applyExtra(x) {                            // слова и фразы учителя из таблицы (words.js → useExtra)
  if (!x || typeof x !== "object") return;
  const s = JSON.stringify(x); if (s === localStorage.getItem(EXTRA_KEY)) return;
  try { localStorage.setItem(EXTRA_KEY, s); } catch (e) { /* нет места — применим только сейчас */ }
  const before = new Set(ALL_WORDS.concat(PHRASES).map(w => w.hz));
  useExtra(x);
  MAX_LESSON = Math.max(...WORDS.map(w => w.lesson)); ALL_WORDS = WORDS.concat(BONUS, COUNTRY_WORDS, EXTRA_BONUS);
  const added = WORDS.concat(EXTRA_BONUS, PHRASES).filter(w => w.ex && !before.has(w.hz)).length;
  if (!started) return;
  lastLearned = learnedCount(); openGates(); updateHud(); saveGame();
  if (added) toast(`👩‍🏫 Учитель добавил новое: ${added} 📖<br><small>Новые слова и фразы — в книге слов и в заданиях</small>`);
}
const curLesson = () => Math.min(MAX_LESSON, learnedCount() + 1);
const unlocked = zone => teacher || ZONES[zone].lesson <= learnedCount();
const maxNumber = () => [10, 30, 100, 300][Math.min(3, teacher ? 3 : learnedCount())];
function openGates() {
  let changed = false;
  for (const zone in GATES) if (unlocked(zone)) for (const [x, y, z] of gateDoorCells(zone)) if (get(x, y, z) === ID.door) { setB(x, y, z, 0); changed = true; }
  if (changed) rebuild();
}
let lastLearned = 0;
function checkLessons() {
  const n = learnedCount();
  if (n > lastLearned) {
    lastLearned = n;
    const zone = Object.keys(ZONES).find(k => ZONES[k].lesson === n);
    setTimeout(() => {
      endScreen(`Урок ${n} выучен! 🎉`, `Все слова урока ${n} ты знаешь.<br>` + (zone ? `Открылась новая локация: <b>${ZONES[zone].ru} ${ZONES[zone].hz}</b> ${ZONES[zone].py}<br>Ворота уже открыты — иди туда!` : "Ты выучил все уроки! 你好棒！"));
      for (let i = 0; i < 8; i++) setTimeout(() => beep(523 + i * 90, 0.18), i * 110);
    }, 400);
    openGates();
  }
}

// =====================================================================
// 6. Игрок
// =====================================================================
const player = { pos: new T.Vector3(SPAWN.x, GY, SPAWN.z), vel: new T.Vector3(), yaw: 0, pitch: -0.3, onGround: false };
const keys = {}, joy = { x: 0, y: 0 };
const touchFlight = { on: false, up: null, down: null, last: null };
function collides(p) {
  const r = 0.3;
  if (p.x < r || p.z < r || p.x > W - r || p.z > W - r) return true;
  for (let x = Math.floor(p.x - r); x <= Math.floor(p.x + r); x++)
    for (let y = Math.floor(p.y); y <= Math.floor(p.y + 1.79); y++)
      for (let z = Math.floor(p.z - r); z <= Math.floor(p.z + r); z++)
        if (SOLID[get(x, y, z)]) return true;
  return false;
}
let lockToastT = 0, curZone = "meadow";
function lockedMsg(zone) {
  const L = ZONES[zone].lesson, ws = lessonWords(L).filter(w => !known(w));
  return `🔒 ${ZONES[zone].ru} ${ZONES[zone].hz} откроется, когда выучишь урок ${L}` + (ws.length ? `<br><small>Осталось слов: ${ws.length} — отвечай на задания!</small>` : "");
}
function updatePlayer(dt) {
  if (!unlocked(zoneAt(Math.floor(player.pos.x), Math.floor(player.pos.z)))) respawn();   // оказался в закрытой локации
  const inWater = get(Math.floor(player.pos.x), Math.floor(player.pos.y + 0.4), Math.floor(player.pos.z)) === ID.water;
  const speed = (keys.ControlLeft || keys.ControlRight ? 6.5 : 4.3) * (inWater ? 0.6 : 1);
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
  let s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
  const turn = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0);
  player.yaw += turn * 2.2 * dt;
  const len = Math.hypot(f, s); if (len > 1) { f /= len; s /= len; }
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  player.vel.x = (-sin * f + cos * s) * speed; player.vel.z = (-cos * f - sin * s) * speed;
  if (player.kb) { player.vel.x += player.kb.x; player.vel.z += player.kb.z; const k = Math.max(0, 1 - 6 * dt); player.kb.x *= k; player.kb.z *= k; }   // толчок стрелы (mobs.js)
  if (touchFlight.on) {
    player.vel.y = ((touchFlight.up !== null ? 1 : 0) - (touchFlight.down !== null ? 1 : 0)) * 6;
    if (player.pos.y + player.vel.y * dt > H + 12 && player.vel.y > 0) player.vel.y = 0;
  } else {
    player.vel.y -= (inWater ? 8 : 24) * dt; player.vel.y = Math.max(player.vel.y, inWater ? -2.5 : -30);
    if ((keys.Space || touchFlight.up !== null) && (player.onGround || inWater)) { player.vel.y = inWater ? 3.5 : 8; player.onGround = false; }
  }
  const p = player.pos;
  for (const ax of ["x", "z", "y"]) {
    const old = p[ax]; p[ax] += player.vel[ax] * dt;
    if (ax !== "y") {
      const zn = zoneAt(Math.floor(p.x), Math.floor(p.z));
      if (!unlocked(zn)) { p[ax] = old; if (performance.now() - lockToastT > 2500) { toast(lockedMsg(zn)); lockToastT = performance.now(); } continue; }
    }
    if (collides(p)) {
      p[ax] = old;
      if (ax === "y") { if (player.vel.y < 0) player.onGround = true; player.vel.y = 0; }
      else if (!touchFlight.on && player.onGround && Math.abs(player.vel[ax]) > 0.5) {          // автопрыжок на 1 блок, как в Майнкрафте
        const t = p.clone(); t[ax] += Math.sign(player.vel[ax]) * 0.35; t.y += 1.05;
        if (!collides(t)) { player.vel.y = 8; player.onGround = false; }
      }
    } else if (ax === "y") player.onGround = false;
  }
  if (p.y < -10) respawn();
  const zn = zoneAt(Math.floor(p.x), Math.floor(p.z));
  if (zn !== curZone) { curZone = zn; toast(`${ZONES[zn].ru} <b>${ZONES[zn].hz}</b> ${ZONES[zn].py}`); updateHud(); }
}
function respawn() {
  if (touchFlight.on) setTouchFlight(false);
  resetFlightInput();
  const b = bedSpot();             // своя кровать 床 — дом (craft.js)
  if (b) player.pos.set(b[0], b[1] + 0.01, b[2]); else player.pos.set(SPAWN.x, groundAt(SPAWN.x, SPAWN.z) + 0.01, SPAWN.z);
  player.vel.set(0, 0, 0);
}
function syncCamera() { camera.position.set(player.pos.x, player.pos.y + 1.62, player.pos.z); camera.rotation.set(player.pitch, player.yaw, 0, "YXZ"); if (third) thirdCam(); }

// =====================================================================
// 7. Животные
// =====================================================================
const MAKERS = { "猫": makeCat, "狗": makeDog, "羊": makeSheep, "小熊猫": makeRedPanda, "熊猫": makePanda, "熊": makeBear, "龙": makeDragon };
const SPAWNS = [   // [слово, x, z] — дом животного = локация, где оно появилось
  ["猫", 44, 80], ["猫", 57, 83], ["狗", 40, 89], ["狗", 59, 91], ["羊", 63, 72], ["羊", 67, 80], ["羊", 37, 70],
  ["熊猫", 82, 42], ["熊猫", 87, 24], ["小熊猫", 80, 15], ["熊", 89, 53], ["龙", 12, 40],
];
const AW = Object.fromEntries(ANIMAL_WORDS.map(w => [w.hz, w]));
const animals = [];
const IGN = new Set([ID.leaves, ID.bamboo, ID.hive, ID.sign, ID.blossom, ID.fence, ID.lantern]);
function groundAt(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  for (let y = H - 1; y >= 0; y--) { const b = get(ix, y, iz); if (b && !IGN.has(b) && b !== ID.doorOpen) return y + 1; }
  return 0;
}
function spawnAnimals() {
  animals.forEach(a => scene.remove(a.g)); animals.length = 0;
  for (const [hz, x, z] of SPAWNS) {
    const m = MAKERS[hz](), word = AW[hz];
    m.g.userData = { word, animal: true };
    m.parts.collar.visible = false;
    label(m.g, word.hz, m.labelY);
    m.g.position.set(x + 0.5, groundAt(x + 0.5, z + 0.5), z + 0.5);
    scene.add(m.g);
    const a = Object.assign(m, { word, home: zoneAt(x, z), tamed: false, sit: false, dir: Math.random() * 6.28, timer: 0, moving: false, phase: Math.random() * 10 });
    m.g.userData.ref = a; animals.push(a);
  }
}
function updateAnimals(dt, t) {
  for (const a of animals) {
    const p = a.g.position;
    let tx = null, tz = null, speed = 1;
    if (a.tamed && !a.sit) {
      const dx = player.pos.x - p.x, dz = player.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d > 22) { p.x = player.pos.x + 1.5; p.z = player.pos.z + 1.5; }      // потерялся — прибежал
      else if (giant.active && giant.g.visible) { tx = giant.g.position.x; tz = giant.g.position.z; speed = 2.5; if (Math.hypot(tx - p.x, tz - p.z) < 4) tx = null; }
      else if (d > 2.5) { tx = player.pos.x; tz = player.pos.z; speed = d > 6 ? 4.5 : 2.8; }
    } else if (!a.tamed) {
      a.timer -= dt;
      if (a.timer <= 0) { a.timer = 2 + Math.random() * 4; a.moving = Math.random() < 0.6; a.dir = Math.random() * Math.PI * 2; }
      if (a.moving) { tx = p.x + Math.sin(a.dir); tz = p.z + Math.cos(a.dir); }
    }
    let walking = false;
    if (tx !== null) {
      const ang = Math.atan2(tx - p.x, tz - p.z);
      const nx = p.x + Math.sin(ang) * speed * dt, nz2 = p.z + Math.cos(ang) * speed * dt;
      let ok = nx > 1 && nz2 > 1 && nx < W - 1 && nz2 < W - 1;
      if (ok && !a.tamed && zoneAt(Math.floor(nx), Math.floor(nz2)) !== a.home) ok = false;
      if (ok && !a.fly) {
        const gh = groundAt(nx, nz2), cur = groundAt(p.x, p.z);
        if (gh - cur > 1 || get(Math.floor(nx), gh - 1, Math.floor(nz2)) === ID.water) ok = false;
      }
      if (ok) { p.x = nx; p.z = nz2; walking = true; } else if (!a.tamed) a.dir += Math.PI;
      a.g.rotation.y = ang;
    }
    const base = groundAt(p.x, p.z);
    p.y = a.fly ? base + 1.6 + Math.sin(t * 2 + a.phase) * 0.15 : base - (a.sit ? 0.12 : 0);
    const ph = t * 10 + a.phase;
    if (a.parts.legs) a.parts.legs.forEach((l, i) => l.rotation.x = a.sit ? (i > 1 ? -1.2 : 0) : walking ? Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.6 : 0);
    if (a.parts.tail) a.parts.tail.rotation.y = Math.sin(t * (a.tamed ? 8 : 2) + a.phase) * 0.35;
    if (a.parts.wl) { a.parts.wl.rotation.z = Math.sin(t * 5) * 0.5; a.parts.wr.rotation.z = -Math.sin(t * 5) * 0.5; }
  }
}

// =====================================================================
// 8. Каменный великан (приходит, когда открыты горы; учитель — клавиша G)
// =====================================================================
const giant = { g: new T.Group(), active: false, hp: GIANT_HP, hearts: 3, fight: false, shake: 0 };
(function buildGiant() {
  const g = giant.g;
  const st = M(nz("#5E5E60", 0.14)), dk = M(nz("#46464A", 0.12)), moss = M(nz("#3F5E2C", 0.12)), lava = new T.MeshBasicMaterial({ color: "#E0612E" });
  const eye = new T.MeshBasicMaterial({ color: "#FF2A1F" });
  const B = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  B(1.6, 3.2, 1.6, -1.1, 1.6, 0, dk); B(1.6, 3.2, 1.6, 1.1, 1.6, 0, dk);
  B(4.4, 3.6, 2.4, 0, 5, 0, st); B(5.6, 1.1, 2.8, 0, 7, 0, dk);
  giant.armL = new T.Group(); giant.armL.position.set(-3.2, 7, 0); g.add(giant.armL);
  giant.armR = new T.Group(); giant.armR.position.set(3.2, 7, 0); g.add(giant.armR);
  for (const arm of [giant.armL, giant.armR]) {
    const a = new T.Mesh(new T.BoxGeometry(1.1, 4.6, 1.1), st); a.position.y = -2.3; arm.add(a);
    const fist = new T.Mesh(new T.BoxGeometry(1.6, 1.3, 1.6), dk); fist.position.y = -5; arm.add(fist);
  }
  B(2.8, 2.2, 2.4, 0, 8.6, 0, st); B(3.1, 0.4, 2.6, 0, 9.1, 0.05, dk);
  B(0.6, 0.35, 0.1, -0.65, 8.8, 1.22, eye); B(0.6, 0.35, 0.1, 0.65, 8.8, 1.22, eye);
  B(1.6, 0.35, 0.1, 0, 8.0, 1.22, BLK);
  B(1.2, 0.3, 2.9, -2.2, 7.65, 0, moss); B(1.0, 0.3, 2.9, 2.3, 7.65, 0, moss);
  B(0.15, 1.2, 0.1, -0.6, 5.2, 1.22, lava); B(0.9, 0.15, 0.1, -0.2, 4.65, 1.22, lava); B(0.15, 1.0, 0.1, 0.8, 5.6, 1.22, lava);
  g.visible = false; scene.add(g);
  g.userData = { word: { hz: "石头巨人", py: "shítou jùrén", ru: "каменный великан" } };
})();
let night = 0;
function summonGiant() {
  if (giant.active) return;
  giant.active = true; giant.hp = GIANT_HP; giant.hearts = giant.maxHearts = 3 + armorCount(); giant.fight = false;
  const gx = player.pos.x - Math.sin(player.yaw) * 24, gz = player.pos.z - Math.cos(player.yaw) * 24;
  giant.g.position.set(Math.max(-3, Math.min(W + 3, gx)), player.pos.y, Math.max(-3, Math.min(W + 3, gz)));
  giant.g.visible = true;
  $("bossbar").style.display = "block"; updateBoss();
  toast("Наступает ночь... Идёт каменный великан 石头巨人!");
  beep(70, 1.2, "sawtooth", 0.1); updateHud();
}
function updateBoss() {
  $("bossbar").querySelector(".f").style.width = Math.max(0, giant.hp / GIANT_HP * 100) + "%";
  $("hearts").textContent = "❤️".repeat(Math.max(0, giant.hearts)) + "🖤".repeat(Math.max(0, (giant.maxHearts || 3) - giant.hearts));
}
function updateGiant(dt, t) {
  night += ((giant.active ? 1 : 0) - night) * Math.min(1, dt * 0.8);
  scene.background.copy(DAY).lerp(NIGHT, night); scene.fog.color.copy(scene.background);
  hemi.intensity = 0.85 - night * 0.45; sun.intensity = 0.6 - night * 0.4;
  if (!giant.g.visible) return;
  const p = giant.g.position;
  if (giant.active && !giant.fight) {
    const dx = player.pos.x - p.x, dz = player.pos.z - p.z, d = Math.hypot(dx, dz);
    giant.g.rotation.y = Math.atan2(dx, dz);
    if (d > 11) { p.x += dx / d * 1.6 * dt; p.z += dz / d * 1.6 * dt; }
    else if (!overlayOpen()) startFight();
    if (inside(Math.floor(p.x), 1, Math.floor(p.z))) p.y = groundAt(p.x, p.z);
    giant.armL.rotation.x = Math.sin(t * 2) * 0.4; giant.armR.rotation.x = -Math.sin(t * 2) * 0.4;
  }
  if (giant.leaving) { p.y -= 2 * dt; if (p.y < -12) { giant.g.visible = false; giant.leaving = false; } }
  if (giant.shake > 0) { giant.shake -= dt; giant.g.position.x += Math.sin(t * 80) * 0.05; }
}
function startFight() { giant.fight = true; toast("Бой! Каждый верный ответ — удар. Питомцы помогают!"); bossRound(); }
function bossRound() {
  const q = makeQuestion(); q.title = "⚔️ Бой с великаном: " + q.title; q.boss = true;
  const gp = giant.g.position;
  player.yaw = Math.atan2(-(gp.x - player.pos.x), -(gp.z - player.pos.z)); player.pitch = 0.32;
  openQuiz(q, ok => {
    const pets = animals.filter(a => a.tamed).length;
    if (ok) {
      const dmg = 1 + pets + swordPower(); giant.hp -= dmg; giant.shake = 0.4; beep(90, 0.25, "square", 0.12); updateBoss();
      if (giant.hp <= 0) { quiz.after = victory; return `Удар! −${dmg}. Великан повержен!`; }
      quiz.after = bossRound;
      return `Удар! −${dmg}` + (pets ? ` (ты + питомцы: ${pets})` : " — приручи питомцев, будет сильнее!") + (swordPower() ? ` ⚔️ меч +${swordPower()}` : "");
    }
    giant.hearts--; giant.armL.rotation.x = -1.2; updateBoss();
    if (giant.hearts <= 0) { quiz.after = defeat; return "Великан ударил! Сердечки кончились."; }
    quiz.after = bossRound; return "Великан ударил! −1 сердечко";
  });
}
function endScreen(title, text) { $("endTitle").innerHTML = title; $("endText").innerHTML = text; $("end").classList.add("show"); releaseMouse(); }
function victory() {
  giant.active = false; giant.fight = false; giant.leaving = true; $("bossbar").style.display = "none";
  for (let i = 0; i < 6; i++) setTimeout(() => beep(600 + i * 120, 0.2), i * 120);
  inv[ID.gold] += 5; inv[ID.crystal] += 3;
  endScreen("Победа! 你好棒！", "Каменный великан рассыпался и убежал.<br>Ты и твои питомцы спасли 中国 Zhōngguó!<br>Награда: +5 золота 金子, +3 кристалла 水晶.");
  stats.correct = 0; updateHud();
}
function defeat() {
  giant.active = false; giant.fight = false; giant.leaving = true; $("bossbar").style.display = "none";
  endScreen("Великан ушёл... пока", "Приручи больше животных и выучи больше слов —<br>тогда команда будет сильнее!");
  stats.correct = 0; updateHud();
}

// =====================================================================
// 9. Интерфейс: панель блоков, вкусняшки, подсказки
// =====================================================================
const barEl = $("bar");
const iconURL = {}; BLOCKS.forEach(b => { if (b) iconURL[b.id] = b.icon.toDataURL(); });
for (let i = 0; i < 9; i++) {
  const s = document.createElement("div"); s.className = "slot"; s.innerHTML = '<span class="k">' + (i + 1) + '</span><span class="n"></span>';
  s.onclick = () => { sel = i; updateHud(); }; barEl.appendChild(s);
}
function updateHud() {
  [...barEl.children].forEach((s, i) => {
    const b = hotbar[i]; s.style.backgroundImage = `url(${iconURL[b]})`; s.title = `${BLOCKS[b].hz} ${BLOCKS[b].py} — ${BLOCKS[b].ru}`;
    s.classList.toggle("sel", i === sel); s.classList.toggle("empty", inv[b] === 0); s.querySelector(".n").textContent = inv[b];
  });
  const lvl = Math.floor(stats.xp / 5) + 1;
  $("lvl").textContent = lvl; $("xpfill").style.width = (stats.xp % 5) / 5 * 100 + "%";
  const L = curLesson(), ws = lessonWords(L), k = ws.filter(known).length, done = learnedCount() >= MAX_LESSON;
  const pets = animals.filter(a => a.tamed && !a.born).length, kids = bornCount();
  $("stats").innerHTML = `<b>${ZONES[curZone].ru} ${ZONES[curZone].hz}</b>` +
    (done ? `<br>Все уроки выучены ⭐` : `<br>Урок ${L}: ${"★".repeat(k)}${"☆".repeat(ws.length - k)} ${k}/${ws.length}`) +
    `<br>Питомцы: ${pets} / ${SPAWNS.length}` + (kids ? ` · 🍼 ${kids}` : "") + (stats.streak > 1 ? `<br>Серия: ${stats.streak} 🔥` : "") +
    `<br>⭐ ${starBal()}` + (giant.active ? "<br><b style='color:#ff6b5a'>Великан идёт!</b>" : "") + (teacher ? "<br><span style='color:#9fd28a'>👩‍🏫 режим учителя</span>" : "") + (secretOn() ? "<br><span style='color:#c9a8ff'>🤫 без вопросов</span>" : "") +
    (questLine() ? `<br><span class="qline">${questLine()}</span>` : "");
  $("food").innerHTML = FOODS.map(f => `<div class="fi${food[f.key] ? "" : " zero"}" title="${f.hz} ${f.py} — ${f.ru}"><span>${f.icon}</span> <b>${f.hz}</b> ${food[f.key] || 0}</div>`).join("");
}
let toastTimer = 0;
function toast(msg) { const t = $("toast"); t.innerHTML = msg; t.style.opacity = 1; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.style.opacity = 0, Math.min(6000, 2600 + msg.length * 12)); }

// =====================================================================
// 10. Задания (всегда 4 варианта; слова открытых уроков)
// =====================================================================
const NOPT = 4;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rint = n => Math.floor(Math.random() * n);
const sameSound = (a, b) => a.py === b.py || SAME_SOUND.some(p => p.includes(a.hz) && p.includes(b.hz));
function pool() {
  const L = teacher ? MAX_LESSON : curLesson();
  return WORDS.filter(w => w.lesson <= L).concat(BONUS, L >= 3 && learnedCount() >= 3 ? COUNTRY_WORDS : [], EXTRA_BONUS.filter(w => w.lesson <= L));
}
function pickWord(pl) {
  const L = curLesson();
  const ws = pl.map(w => {
    const err = (stats.wrong[w.hz] || 0) - (stats.right[w.hz] || 0);
    let k = [3, 2, 1, 0.25][wordStage(w)] + (err > 0 ? 1.5 * Math.min(3, err) : 0);   // выученные — редко
    if (w.lesson === L && !known(w)) k *= 2;        // слова текущего урока — чаще
    if (!w.lesson || w.bonus) k *= 0.35;           // бонус-слова (животные, еда) — реже
    return k;
  });
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pl.length; i++) { r -= ws[i]; if (r <= 0) return pl[i]; }
  return pl[pl.length - 1];
}
const distractors = (word, n, ok, pl) => shuffle(pl.filter(w => w.hz !== word.hz && ok(w))).slice(0, n);
function numberSet(n, max) {
  const out = new Set([n]), c = shuffle([n + 1, n - 1, n + 2, n - 2, n + 10, n - 10, n + 100, n - 100, n * 2, Math.floor(n / 2), n + 3, n - 3]);
  for (const m of c) { if (out.size >= NOPT) break; if (m >= 1 && m <= Math.max(10, max)) out.add(m); }
  while (out.size < NOPT) out.add(1 + rint(Math.max(10, max)));
  return shuffle([...out]);
}
function makeQuestion(kind) {
  const L = curLesson(), pl = pool(), G = teacher ? 0 : greenTo(), fresh = G ? greenWords() : [];
  const freshPh = G ? PHRASES.filter(p => p.lesson > G && p.lesson <= L) : [];
  if (!kind && fresh.length) {                    // зелёный свет: спрашиваем только слова новых уроков
    const kinds = ["listen", "listen", "hz2ru", "hz2ru", "ru2hz", "ru2hz", "hz2py"];
    if (freshPh.length) kinds.push("phrase");
    kind = kinds[rint(kinds.length)];
  }
  if (!kind) {
    const kinds = ["listen", "listen", "hz2ru", "hz2ru", "ru2hz", "ru2hz", "hz2py", "number", "number"];
    if (L >= 2 || teacher) kinds.push("phrase");
    kind = kinds[rint(kinds.length)];
  }
  if (kind === "number") {
    const max = maxNumber(), n = Math.random() < 0.4 ? 1 + rint(10) : 1 + rint(max);
    const ans = chineseNumber(n), apples = n <= 10 && Math.random() < 0.5;
    return { kind, word: { hz: ans.hz, py: ans.py, ru: String(n) }, title: apples ? "Сколько яблок? Выбери число" : "Послушай и выбери число",
      prompt: apples ? "🍎".repeat(n) : "", speak: apples ? null : ans.hz, opts: numberSet(n, max).map(chineseNumber).map(x => ({ text: x.hz, py: x.py, ok: x.n === n })) };
  }
  if (kind === "phrase") {
    const ph = freshPh.length && fresh.length ? freshPh : PHRASES.filter(p => p.lesson <= (teacher ? MAX_LESSON : L)), w = ph[rint(ph.length)];
    const ds = distractors(w, NOPT - 1, d => d.ru !== w.ru, PHRASES);
    return { kind, word: w, title: "Что значит эта фраза?", prompt: w.hz, promptPy: w.py, sound: w.hz, small: true, opts: shuffle([w, ...ds]).map(x => ({ text: x.ru, ok: x === w })) };
  }
  const w = pickWord(fresh.length ? fresh : pl);
  if (kind === "listen") {
    const ds = distractors(w, NOPT - 1, d => !sameSound(d, w), pl);
    return { kind, word: w, title: "Послушай и выбери слово", prompt: "", speak: w.hz, opts: shuffle([w, ...ds]).map(x => ({ text: x.hz, py: x.py, ok: x === w })) };
  }
  if (kind === "hz2ru") {
    const ds = distractors(w, NOPT - 1, d => d.ru !== w.ru, pl);
    return { kind, word: w, title: "Что это значит?", prompt: w.hz, promptPy: w.py, sound: w.hz, opts: shuffle([w, ...ds]).map(x => ({ text: x.ru, ok: x === w })) };
  }
  if (kind === "ru2hz") {
    const ds = distractors(w, NOPT - 1, d => d.ru !== w.ru, pl);
    return { kind, word: w, title: "Как это по-китайски?", prompt: w.ru, opts: shuffle([w, ...ds]).map(x => ({ text: x.hz, py: x.py, ok: x === w })) };
  }
  const ds = distractors(w, NOPT - 1, d => d.py !== w.py, pl);
  return { kind, word: w, title: "Как это читается?", prompt: w.hz, noHint: true, opts: shuffle([w, ...ds]).map(x => ({ text: x.py, ok: x === w })) };
}

let quiz = null;
function openQuiz(q, onDone) {
  quiz = { q, done: false, hinted: false, onDone };
  releaseMouse();
  $("quiz").classList.add("show"); $("quiz").classList.toggle("boss", !!q.boss);
  $("qTitle").innerHTML = q.title;
  $("qPrompt").textContent = q.prompt || (q.speak ? "🔊" : "");
  $("qPrompt").style.fontSize = q.big ? "76px" : q.small || (q.prompt && q.prompt.startsWith("🍎")) ? "32px" : "";
  $("qPromptPy").textContent = ""; $("qFeedback").textContent = ""; $("qNext").style.display = "none";
  $("qSound").style.display = q.speak || q.sound ? "" : "none";
  $("qHint").style.display = q.noHint || q.kind === "choice" ? "none" : "";
  const box = $("qOpts"); box.innerHTML = "";
  q.opts.forEach((o, i) => {
    const b = document.createElement("button"); b.className = "btn opt";
    b.innerHTML = o.sub ? `${o.text}<small>${o.py || ""} — ${o.sub}</small>` : `${o.text}<small></small>`; b.onclick = () => answer(o, b); box.appendChild(b); o.el = b;
  });
  if (q.speak) setTimeout(() => { if (!say(q.speak)) $("qPromptPy").textContent = "(нет китайского голоса) " + (q.word.py || ""); }, 250);
}
function showHint() {
  if (!quiz || quiz.done) return;
  quiz.hinted = true;
  if (quiz.q.promptPy) $("qPromptPy").textContent = quiz.q.promptPy;
  quiz.q.opts.forEach(o => { if (o.py) o.el.querySelector("small").textContent = o.py; });
}
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function bumpToday(ok, sec) {        // счётчик «сегодня» — для журнала учителя
  const d = today(); if (!stats.today || stats.today.d !== d) stats.today = { d, r: 0, w: 0, s: 0 };
  if (sec) stats.today.s += sec; else if (ok) stats.today.r++; else stats.today.w++;
}
function answer(o, el) {
  if (!quiz || quiz.done) return;
  if (quiz.q.kind === "choice") { const f = quiz.onDone; $("quiz").classList.remove("show"); quiz = null; f(o.val); if (!overlayOpen()) lock(); return; }
  quiz.done = true;
  const q = quiz.q, w = q.word;
  q.opts.forEach(x => { if (x.py) x.el.querySelector("small").textContent = x.py; if (x.ok) x.el.classList.add("good"); });
  if (o.ok) {
    sndGood();
    stats.right[w.hz] = (stats.right[w.hz] || 0) + 1;
    const d = stats.days[w.hz] = stats.days[w.hz] || []; if (!d.includes(today())) { d.push(today()); if (d.length > 10) d.shift(); }
    stats.correct++; stats.xp++; stats.streak++; bumpToday(true);
    $("qFeedback").innerHTML = `<span style="color:#8fe05a">Верно! 对了！</span> ${w.hz} — ${w.py} — ${w.ru}`;
  } else {
    sndBad(); el.classList.add("bad");
    stats.wrong[w.hz] = (stats.wrong[w.hz] || 0) + 1; stats.streak = 0; bumpToday(false);
    $("qFeedback").innerHTML = `<span style="color:#ff8a7a">Почти!</span> Правильно: ${w.hz} — ${w.py} — ${w.ru}`;
  }
  if (q.kind !== "number" && q.kind !== "feed" && w.hz) say(w.hz);
  const extra = quiz.onDone ? quiz.onDone(o.ok, quiz.hinted) : "";
  if (extra) $("qFeedback").innerHTML += "<br>" + extra;
  $("qHint").style.display = "none";
  if (o.ok) {                       // верно — без лишних кликов: показали, сказали слово, закрыли сами
    const qq = quiz, fb = $("qFeedback").innerHTML;
    setTimeout(() => { if (quiz === qq) { closeQuiz(); toast(fb); } }, 1300);
  } else $("qNext").style.display = "";
  updateHud();
}
function closeQuiz() {
  $("quiz").classList.remove("show");
  const next = quiz && quiz.after; quiz = null;
  checkLessons();
  if (next) { next(); return; }
  if (!overlayOpen()) lock();
}
$("qSound").onclick = () => quiz && say(quiz.q.speak || quiz.q.sound);
$("qHint").onclick = showHint;
$("qNext").onclick = closeQuiz;

function giveFood(key, n) { food[key] = (food[key] || 0) + n; }
function randomFoodKey() {
  if (Math.random() < 0.1) return "baozi";
  const wanted = animals.filter(a => !a.tamed).flatMap(a => LIKES[a.word.hz]).filter(k => k !== "bone");
  if (wanted.length && Math.random() < 0.7) return wanted[rint(wanted.length)];
  return ["fish", "meat", "bamboo", "honey", "apple", "grass"][rint(6)];
}
function rewardFor(b) {
  return (ok, hinted) => {
    if (!ok) return "Слово вернётся позже — попробуешь ещё раз.";
    const n = hinted ? 3 : 6, f = randomFoodKey();
    inv[b] += n; giveFood(f, 1);
    let msg = `+${n} «${BLOCKS[b].hz} ${BLOCKS[b].ru}»` + (hinted ? "" : " (без подсказки — вдвое больше!)") + ` и вкусняшка ${FOOD[f].icon} ${FOOD[f].hz}`;
    if (stats.streak > 0 && stats.streak % 5 === 0) {
      const sp = SPECIALS[(stats.streak / 5 - 1) % SPECIALS.length]; inv[sp] += 3;
      msg += `<br>Серия ${stats.streak}! Особый блок: +3 «${BLOCKS[sp].hz} ${BLOCKS[sp].ru}»`;
    }
    if (stats.xp % 5 === 0) msg += `<br>Новый уровень ${Math.floor(stats.xp / 5) + 1}!`;
    if (!giant.active && stats.correct >= GIANT_AFTER && unlocked("mountains") && learnedCount() >= 3) quiz.after = () => { lock(); summonGiant(); };
    return msg;
  };
}
function quizGap() {                // раз в сколько блоков вопрос: 3 для новых слов → 6, когда урок почти выучен; 8 — всё выучено
  if (learnedCount() >= MAX_LESSON) return 8;
  const ws = lessonWords(curLesson());
  return QUIZ_EVERY + Math.round(3 * ws.filter(known).length / Math.max(1, ws.length));
}
let sinceQuiz = 0;
function countAction(b) {
  stats.actions++;
  if (secretOn()) return;
  if (greenTo() && !greenWords().length) return;          // учитель засчитал все уроки — обязательных вопросов нет
  if (++sinceQuiz < quizGap()) return;
  sinceQuiz = 0;
  setTimeout(() => { if (!overlayOpen()) openQuiz(makeQuestion(), rewardFor(b)); }, 150);
}
// Секретный режим 🤫: без вопросов, блоки не кончаются. Открывается, когда выучены все слова уроков, или паролем учителя.
const secretAvail = () => teacher || !!stats.secretOk || learnedCount() >= MAX_LESSON;
const secretOn = () => !!stats.secret && secretAvail();
function renderSecret() {
  const box = $("secretRow");
  if (secretAvail()) {
    box.innerHTML = `<button class="btn${secretOn() ? " red" : ""}" id="secretBtn">🤫 Секретный режим (без вопросов): ${secretOn() ? "ВКЛ" : "выкл"}</button>`;
    $("secretBtn").onclick = () => { stats.secret = !secretOn(); saveGame(); renderSecret(); updateHud(); toast(stats.secret ? "🤫 Секретный режим: вопросов нет, блоки не кончаются" : "Вопросы снова включены — учим слова!"); };
  } else {
    box.innerHTML = `<div class="small">🤫 Секретный режим без вопросов откроется, когда выучишь все слова уроков 1–${MAX_LESSON} ★ — или его включит учитель.</div>` +
      `<span class="link" id="secretT">👩‍🏫 пароль учителя</span><span id="secretBox" style="display:none"><input type="password" id="sPass" placeholder="пароль учителя" autocomplete="off"> <button class="btn" id="sBtn" style="font-size:14px;padding:4px 10px">Открыть</button></span>`;
    $("secretT").onclick = () => { $("secretT").style.display = "none"; $("secretBox").style.display = ""; $("sPass").focus(); };
    const go = () => { if (hashStr($("sPass").value) === TEACHER_HASH) { stats.secretOk = true; stats.secret = true; saveGame(); renderSecret(); updateHud(); toast("🤫 Секретный режим открыт для этого ученика"); } else { $("sPass").value = ""; $("sPass").placeholder = "неверный пароль"; } };
    $("sBtn").onclick = go; $("sPass").addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") go(); });
  }
}

// =====================================================================
// 11. Ферма 田: посадить бамбук или яблоню, через 40 секунд собрать
// =====================================================================
const farms = {};        // "x,y,z" → { kind, t }
const GROW_MS = 40000;
const cropMeshes = {};
const cropStage = f => { const k = (Date.now() - f.t) / GROW_MS; return k >= 1 ? 2 : k >= 0.5 ? 1 : 0; };
const CROP_MAT = { leaf: C("#4E9A34"), sprout: C("#6FBF45"), apple: C("#C8342A") };
function makeCrop(kind, stage) {
  const g = new T.Group(), add = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); };
  if (stage === 0) { for (const [x, z] of [[-0.2, -0.2], [0.2, 0.15], [-0.1, 0.25], [0.25, -0.2]]) add(0.08, 0.2, 0.08, x, 0.1, z, CROP_MAT.sprout); }
  else if (kind === "bamboo") { const hh = stage === 1 ? 0.5 : 1.3; for (const [x, z] of [[-0.2, -0.15], [0.18, 0.2], [0.05, -0.25]]) add(0.12, hh, 0.12, x, hh / 2, z, BLOCKS[ID.bamboo].mat); }
  else { const hh = stage === 1 ? 0.35 : 0.6; add(0.6, hh, 0.6, 0, hh / 2, 0, BLOCKS[ID.leaves].mat); if (stage === 2) for (const [x, y, z] of [[0.31, 0.4, 0.1], [-0.2, 0.3, 0.31], [0.1, 0.62, -0.15], [-0.31, 0.45, -0.1]]) add(0.14, 0.14, 0.14, x, y, z, CROP_MAT.apple); }
  return g;
}
function updateCrops() {
  for (const k in farms) {
    const st = cropStage(farms[k]), cm = cropMeshes[k];
    if (cm && cm.stage === st) continue;
    if (cm) scene.remove(cm.g);
    const [x, y, z] = k.split(",").map(Number), g = makeCrop(farms[k].kind, st);
    g.position.set(x + 0.5, y + 1, z + 0.5); scene.add(g); cropMeshes[k] = { g, stage: st };
  }
  for (const k in cropMeshes) if (!farms[k]) { scene.remove(cropMeshes[k].g); delete cropMeshes[k]; }
}
function farmClick(h) {
  const k = keyOf(h.x, h.y, h.z), f = farms[k];
  if (get(h.x, h.y + 1, h.z)) { toast("Над грядкой что-то стоит — убери, чтобы сажать"); return; }
  if (f) {
    const st = cropStage(f), fd = FOOD[f.kind];
    if (st < 2) { toast(`🌱 Растёт ${fd.hz} ${fd.py} — ещё ${Math.ceil((GROW_MS - (Date.now() - f.t)) / 1000)} сек.`); return; }
    delete farms[k]; updateCrops(); giveFood(f.kind, 3); stats.harvest++; sndGood(); say(fd.hz);
    toast(`Урожай! +3 ${fd.icon} ${fd.hz} ${fd.py}`); updateHud(); return;
  }
  pickFrom("Грядка 田 tián — что посадить?", [
    { html: `🎋<br>竹子<small>zhúzi</small>`, val: "bamboo" },
    { html: `🍎<br>苹果<small>píngguǒ</small>`, val: "apple" },
    { html: `✖<br><small>убрать грядку</small>`, val: "remove" },
  ], v => {
    if (v === "remove") { breakAt(h, ID.farm); return; }
    farms[k] = { kind: v, t: Date.now() }; updateCrops(); say(FOOD[v].hz);
    toast(`Посадили ${FOOD[v].icon} ${FOOD[v].hz}! Вырастет через 40 секунд`);
  });
}

// =====================================================================
// 12. Рыбалка: клик по воде → поплавок → клюёт → задание → рыба
// =====================================================================
let fishing = null;
function startFishing(h) {
  if (fishing) { toast("🎣 Ждём... сейчас клюнет!"); return; }
  const bob = new T.Mesh(new T.BoxGeometry(0.16, 0.16, 0.16), C("#E53935")); bob.position.set(h.x + 0.5, h.y + 0.85, h.z + 0.5); scene.add(bob);
  fishing = { bob, t: 1.5 + Math.random() * 2.5, y: h.y + 0.85 };
  toast("🎣 Закинули удочку... жди!");
}
function updateFishing(dt, t) {
  if (!fishing) return;
  fishing.t -= dt; fishing.bob.position.y = fishing.y + Math.sin(t * 6) * 0.04 - (fishing.t < 0.6 ? 0.12 : 0);
  if (fishing.t > 0 || overlayOpen()) return;
  scene.remove(fishing.bob); fishing = null;
  const q = makeQuestion(); q.title = "🎣 Клюёт! Ответь — и рыба твоя. " + q.title;
  openQuiz(q, (ok, hinted) => {
    if (!ok) return "Рыбка сорвалась... Попробуй ещё раз!";
    const n = hinted ? 1 : 2; giveFood("fish", n); stats.fish += n;
    return `Поймал! +${n} 🐟 鱼 yú`;
  });
}

// =====================================================================
// 13. Приручение вкусняшками: животное просит число по-китайски
// =====================================================================
function feedAnimal(a) {
  const likes = LIKES[a.word.hz], has = likes.filter(k => food[k] > 0);
  say(a.word.hz);
  if (!has.length) { toast(`${a.word.hz} ${a.word.py} хочет ${likes.map(k => FOOD[k].icon + " " + FOOD[k].hz).join(" или ")}<br><small>Вкусняшки — за верные ответы, на ферме, в озере, в ульях</small>`); return; }
  const fk = has[rint(has.length)], f = FOOD[fk];
  const n = 1 + rint(Math.min(food[fk], 6));
  const num = chineseNumber(n), counts = numberSet(n, 6).filter(c => c <= 9);
  while (counts.length < NOPT) { const c = 1 + rint(9); if (!counts.includes(c)) counts.push(c); }
  openQuiz({ kind: "feed", word: { hz: num.hz, py: num.py, ru: String(n) },
    title: `${a.word.hz} (${a.word.ru}) хочет ${f.icon} ${f.hz}. Сколько дать?`, prompt: `${num.hz} ${f.icon}`, promptPy: num.py, sound: num.hz,
    opts: shuffle(counts.slice(0, NOPT)).map(c => ({ text: f.icon.repeat(c), ok: c === n })) }, ok => {
    if (!ok) return `${a.word.hz} ждал ${num.hz} ${num.py} = ${n}. Попробуй ещё раз!`;
    food[fk] -= n; a.tamed = true; a.sit = false; a.parts.collar.visible = true; stats.tamed++;
    beep(784, 0.15); setTimeout(() => beep(1046, 0.25), 140);
    return `${num.hz} = ${n}! Ура! ${a.word.hz} (${a.word.ru}) теперь твой питомец ❤️<br><small>Клик по питомцу — 坐 zuò «сиди» / 来 lái «ко мне»</small>`;
  });
}
function petClick(a) {
  a.sit = !a.sit;
  const wool = woolFrom(a), add = wool ? "<br>" + wool : "";      // овечка даёт шерсть (craft.js)
  if (a.sit) { if (!wool) say("坐"); toast(`坐！zuò — «сиди!» ${a.word.hz} ждёт здесь` + add); }
  else { if (!wool) say("来"); toast(`来！lái — «ко мне!» ${a.word.hz} идёт за тобой` + add); }
}

// =====================================================================
// 14. Прицел: на что смотрим
// =====================================================================
const ray = new T.Raycaster(), center = new T.Vector2(0, 0), pointer = new T.Vector2(0, 0);
let mouseX = innerWidth / 2, mouseY = innerHeight / 2, touchLookUntil = 0;
function aimRay() { camera.updateMatrixWorld(); ray.setFromCamera(mode === "mc" ? center : pointer, camera); return ray.ray; }
function voxelHit() {
  const r = aimRay(), o = r.origin, d = r.direction;
  let prev = null;
  for (let t = 0; t <= REACH + camBack(); t += 0.02) {
    const x = Math.floor(o.x + d.x * t), y = Math.floor(o.y + d.y * t), z = Math.floor(o.z + d.z * t);
    if (prev && prev[0] === x && prev[1] === y && prev[2] === z) continue;
    if (get(x, y, z)) return { x, y, z, prev, dist: t };
    prev = [x, y, z];
  }
  return null;
}
function entityHit() {
  aimRay();
  const objs = animals.map(a => a.g).concat(decorObjs, people.map(p => p.g), skels.filter(s => s.g.visible).map(s => s.g)); if (giant.g.visible) objs.push(giant.g);
  const hits = ray.intersectObjects(objs, true).filter(h => !h.object.isSprite);
  if (!hits.length || hits[0].distance > REACH + 4 + camBack()) return null;
  let o = hits[0].object; while (o && !o.userData.word) o = o.parent;
  return o ? { obj: o, dist: hits[0].distance } : null;
}
function target() {
  const v = voxelHit(), e = entityHit();
  if (e && (!v || e.dist < v.dist + 0.3)) return { entity: e.obj };
  return v ? { block: v } : null;
}
const look = $("look");
const outline = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.004, 1.004, 1.004)), new T.LineBasicMaterial({ color: 0x111111 }));
scene.add(outline);
function blockHint(h, b) {
  const k = keyOf(h.x, h.y, h.z);
  if (b === ID.water) return "клик — рыбалка 🎣";
  if (b === ID.farm) { const f = farms[k]; if (!f) return "клик — посадить 竹子 или 苹果"; const st = cropStage(f); return st < 2 ? `растёт ${FOOD[f.kind].icon} ${FOOD[f.kind].hz}…` : `клик — собрать ${FOOD[f.kind].icon} ${FOOD[f.kind].hz}!`; }
  if (b === ID.door || b === ID.doorOpen) return isGateDoor(h) ? "🔒 ворота откроются за урок" : "клик — открыть / закрыть";
  if (b === ID.workbench) return "клик — верстак: крафт 🔨";
  if (b === ID.furnace) return "клик — печь: плавить 🔥 (песок → стекло)";
  if (b === ID.flag) return "клик — задание и точка возврата 🚩";
  if (b === ID.bell) return "клик — финиш паркура! 🔔";
  if (b === ID.bed) return isHome(h) ? "🏠 твоя кровать · клик — поспать" : "клик — поспать 😴";
  if (b === ID.hive) return "сломай — будет мёд 🍯 蜂蜜";
  if (b === ID.bamboo) return "сломай — бамбук для панды 🎋";
  if (b === ID.grass) return "сломай — трава 🌿 草 для овечки";
  if (b === ID.leaves) return "иногда в листьях яблоко 🍎";
  if (b === ID.bedrock) return "самый низ мира";
  return "";
}
function updateLook() {
  const tg = active() && !(drag && drag.moved) && (!TOUCH || performance.now() < touchLookUntil) ? target() : null;
  outline.visible = !!(tg && tg.block);
  if (tg && tg.block) outline.position.set(tg.block.x + 0.5, tg.block.y + 0.5, tg.block.z + 0.5);
  let w = null, act = "";
  if (tg && tg.entity) {
    w = tg.entity.userData.word; const a = tg.entity.userData.ref, pp = tg.entity.userData.person;
    if (pp) act = personHint(pp);
    else if (tg.entity.userData.skel) act = "клик — ударить ⚔️" + (swordPower() ? "" : " (с мечом 剑 сильнее)");
    else if (a) act = a.baby ? "малыш 🍼 · растёт" : a.tamed ? (breedPartner(a) ? "клик — ❤️ малыш или 坐/来" : a.sit ? "сидит · клик — 来 «ко мне»" : "твой питомец ❤️ · клик — 坐 «сиди»") : `клик — покормить: любит ${LIKES[a.word.hz].map(k => FOOD[k].icon + FOOD[k].hz).join(" ")}`;
  } else if (tg && tg.block) {
    const h = tg.block, b = get(h.x, h.y, h.z);
    w = b === ID.sign ? (signs[keyOf(h.x, h.y, h.z)] || BLOCKS[b]) : BLOCKS[b];
    act = b === ID.sign ? "табличка 牌子" : blockHint(h, b);
  }
  if (!w) { look.style.display = "none"; return; }
  look.style.display = "block";
  if (mode === "mc") { look.style.left = "50%"; look.style.top = "calc(50% + 24px)"; look.style.transform = "translateX(-50%)"; }
  else {
    look.style.left = Math.min(mouseX + 18, innerWidth - look.offsetWidth - 8) + "px";
    look.style.top = Math.min(mouseY + 22, innerHeight - look.offsetHeight - 8) + "px"; look.style.transform = "none";
  }
  look.querySelector(".h").textContent = w.hz; look.querySelector(".p").textContent = w.py;
  look.querySelector(".r").textContent = w.ru; look.querySelector(".a").textContent = act;
}

// =====================================================================
// 15. Действия: ломать, ставить, двери, таблички
// =====================================================================
function isGateDoor(h) { for (const zone in GATES) if (gateDoorCells(zone).some(([x, y, z]) => x === h.x && y === h.y && z === h.z)) return zone; return null; }
function breakAt(h, b) {
  const { x, y, z } = h;
  if (BLOCKS[b].noBreak) { toast(b === ID.water ? "Воду не сломать — тут можно рыбачить 🎣" : b === ID.bedrock ? "Чёрный камень 黑石 не ломается — это дно мира" : `${BLOCKS[b].hz} ${BLOCKS[b].py} — часть паркура, не ломается`); return; }
  const gz = isGateDoor(h); if (gz && !unlocked(gz)) { toast(lockedMsg(gz)); return; }
  let got = 1, msg = "";
  setB(x, y, z, 0); sndBreak();
  if (b === ID.sign) { delete signs[keyOf(x, y, z)]; makeSignMesh(x, y, z); }
  if (b === ID.farm) delete farms[keyOf(x, y, z)];
  if (b === ID.bed && isHome(h)) delete stats.bed;
  if (b === ID.bamboo) { let yy = y + 1; while (get(x, yy, z) === ID.bamboo) { setB(x, yy, z, 0); got++; yy++; } giveFood("bamboo", got); msg = `+${got} 🎋 竹子`; }
  if (b === ID.hive) { giveFood("honey", 2); msg = "+2 🍯 蜂蜜 fēngmì — мёд для мишки!"; got = 0; }
  if (b === ID.leaves && Math.random() < 0.15) { giveFood("apple", 1); msg = "+1 🍎 苹果 — яблоко!"; }
  if (b === ID.grass) giveFood("grass", 1);
  if (b === ID.doorOpen) b = ID.door;
  if (got) inv[b] += got;
  if (get(x, y + 1, z) === ID.sign) { delete signs[keyOf(x, y + 1, z)]; setB(x, y + 1, z, 0); makeSignMesh(x, y + 1, z); inv[ID.sign]++; }
  rebuild(); updateCrops(); updateHud();
  if (msg) toast(msg);
  countAction(b);
}
function placeAt(cell) {
  const [x, y, z] = cell, b = hotbar[sel];
  if (!inside(x, y, z)) return;
  const cur = get(x, y, z);
  if (cur && cur !== ID.water) return;
  if (farms[keyOf(x, y - 1, z)]) { toast("Тут растёт урожай — сначала собери"); return; }
  if (!unlocked(zoneAt(x, z))) { toast(lockedMsg(zoneAt(x, z))); return; }
  if (inv[b] <= 0 && !secretOn()) { toast(`Нет блоков «${BLOCKS[b].hz} ${BLOCKS[b].ru}». Ломай блоки и отвечай на задания! 🎒 — все блоки`); return; }
  set(x, y, z, b);
  if (SOLID[b] && collides(player.pos)) { set(x, y, z, cur); return; }
  markDirty(x, z); if (!secretOn()) inv[b] = Math.max(0, inv[b] - 1); rebuild(); beep(300, 0.05, "triangle", 0.08);
  stats.placed = stats.placed || {}; stats.placed[BLOCKS[b].key] = (stats.placed[BLOCKS[b].key] || 0) + 1; updateHud();
  if (b === ID.sign) { chooseSignWord(x, y, z); return; }
  countAction(b);
}
function chooseSignWord(x, y, z) {
  const ws = WORDS.concat(PHRASES, BONUS, COUNTRY_WORDS, FOODS.filter(f => f.key === "grass"));
  pickFrom("Табличка 牌子 — что написать?", ws.map(w => ({ html: `${w.hz}<small>${w.py}</small><i>${w.ru}</i>`, val: w })), w => {
    signs[keyOf(x, y, z)] = { hz: w.hz, py: w.py, ru: w.ru, rot: Math.round(player.yaw / (Math.PI / 2)) * (Math.PI / 2) };
    makeSignMesh(x, y, z); say(w.hz); toast(`Табличка: ${w.hz} ${w.py} — ${w.ru}`);
  }, () => { setB(x, y, z, 0); rebuild(); inv[ID.sign]++; updateHud(); }, true);
}
function toggleDoor(h, b) {
  const gz = isGateDoor(h);
  if (gz && !unlocked(gz)) { toast(lockedMsg(gz)); return; }
  setB(h.x, h.y, h.z, b === ID.door ? ID.doorOpen : ID.door);
  const up = get(h.x, h.y + 1, h.z), dn = get(h.x, h.y - 1, h.z);          // двери в 2 блока открываются вместе
  if (up === b) setB(h.x, h.y + 1, h.z, b === ID.door ? ID.doorOpen : ID.door);
  if (dn === b) setB(h.x, h.y - 1, h.z, b === ID.door ? ID.doorOpen : ID.door);
  if (b === ID.doorOpen && collides(player.pos)) { setB(h.x, h.y, h.z, b); if (up === b) setB(h.x, h.y + 1, h.z, b); if (dn === b) setB(h.x, h.y - 1, h.z, b); return; }
  rebuild(); beep(b === ID.door ? 520 : 380, 0.08, "triangle", 0.08);
  if (b === ID.door) { say("门"); toast("门 mén — дверь открыта"); }
}
function useEntity(o) {
  if (o.userData.person) return talkTo(o.userData.person);
  if (o.userData.skel) return hitSkel(o.userData.skel);
  const a = o.userData.ref;
  if (!a) { const w = o.userData.word; if (w) { say(w.hz); toast(`${w.hz} ${w.py} — ${w.ru}`); } return; }
  if (a.tamed) { if (!petMenu(a)) petClick(a); } else feedAnimal(a);       // petMenu — разведение (breed.js)
}
function primary() {                 // клик «Ломаю» / левая кнопка в режиме Майнкрафта
  const tg = target(); if (!tg) { toast("Слишком далеко — подойди ближе"); return; }
  if (tg.entity) return useEntity(tg.entity);
  const h = tg.block, b = get(h.x, h.y, h.z);
  if (b === ID.water) return startFishing(h);
  if (b === ID.farm && !keys.ShiftLeft) return farmClick(h);
  if ((b === ID.door || b === ID.doorOpen) && !keys.ShiftLeft) return toggleDoor(h, b);
  if ((b === ID.workbench || b === ID.bed || b === ID.furnace) && !keys.ShiftLeft) return useCraftBlock(h, b);
  if (b === ID.flag) return useFlag(h);
  if (b === ID.bell) return useBell();
  breakAt(h, b);
}
function secondary() {               // клик «Строю» / правая кнопка
  const tg = target(); if (!tg) { toast("Слишком далеко — подойди ближе"); return; }
  if (tg.entity) return useEntity(tg.entity);
  const h = tg.block, b = get(h.x, h.y, h.z);
  if (b === ID.door || b === ID.doorOpen) return toggleDoor(h, b);
  if ((b === ID.workbench || b === ID.bed || b === ID.furnace) && !keys.ShiftLeft) return useCraftBlock(h, b);
  if (b === ID.flag) return useFlag(h);
  if (b === ID.bell) return useBell();
  if (b === ID.water) return placeAt([h.x, h.y, h.z]);
  if (h.prev) placeAt(h.prev);
}

// =====================================================================
// 16. Окна: выбор из списка, сундук, учитель
// =====================================================================
let pick = null;
function pickFrom(title, items, onPick, onCancel, wide) {
  pick = { onPick, onCancel };
  releaseMouse();
  $("pickTitle").innerHTML = title;
  const box = $("pickOpts"); box.innerHTML = ""; box.classList.toggle("wide", !!wide);
  items.forEach(it => { const b = document.createElement("button"); b.className = "btn popt"; b.innerHTML = it.html; b.onclick = () => closePick(it.val); box.appendChild(b); });
  $("pick").classList.add("show");
}
function closePick(val) {
  const p = pick; pick = null; $("pick").classList.remove("show");
  if (!p) return;
  if (val === undefined) p.onCancel && p.onCancel(); else p.onPick(val);
  updateHud(); if (!overlayOpen()) lock();
}
$("pickCancel").onclick = () => closePick();
function openChest(from) { openInv(from); }        // экран «Инвентарь» — в craft.js
function closeChest() { $("chest").classList.remove("show", "shop"); invFrom = null; shopTry = {}; refreshPlayerModel(); if (!overlayOpen()) lock(); }
$("chestBtn").onclick = () => $("chest").classList.contains("show") ? closeChest() : (active() && openChest());
$("chestClose").onclick = closeChest;

function hashStr(s) { let h = 5381; for (const ch of s.trim().toLowerCase()) h = (Math.imul(h, 33) + ch.codePointAt(0)) | 0; return h >>> 0; }
function setTeacher(on) {
  teacher = on;
  if (on) localStorage.setItem(TEACH_KEY, "1"); else localStorage.removeItem(TEACH_KEY);
  openGates(); updateHud(); updateTeacherUI();
}
function updateTeacherUI() {
  $("teacherBox").style.display = "none";
  $("teacherOn").style.display = teacher ? "" : "none";
  $("teacherLink").style.display = teacher ? "none" : "";
}
$("teacherLink").onclick = () => { $("teacherBox").style.display = ""; $("tPass").focus(); };
$("tBtn").onclick = () => {
  if (hashStr($("tPass").value) === TEACHER_HASH) { $("tPass").value = ""; setTeacher(true); toast("👩‍🏫 Режим учителя: все локации открыты"); }
  else { $("tPass").value = ""; $("tPass").placeholder = "неверный пароль"; }
};
$("tPass").addEventListener("keydown", e => { if (e.key === "Enter") $("tBtn").onclick(); });
$("tOff").onclick = () => setTeacher(false);

// =====================================================================
// 17. Сохранение (на этом устройстве, автоматически)
// =====================================================================
function rleEncode(a) { const out = []; let i = 0; while (i < a.length) { const v = a[i]; let n = 1; while (i + n < a.length && a[i + n] === v && n < 255) n++; out.push(v, n); i += n; } return out; }
function toB64(bytes) { let s = ""; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.slice(i, i + 8192)); return btoa(s); }
function fromB64(str) { const s = atob(str), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
function rleDecode(bytes, out) { let o = 0; for (let i = 0; i + 1 < bytes.length; i += 2) { out.fill(bytes[i], o, o + bytes[i + 1]); o += bytes[i + 1]; } return o; }
let started = false;
function saveData() {
  const p = player.pos;
  stats.babies = babyRows();                          // малыши (breed.js) — в stats
  return { v: 1, owner: profileOwner(), w: toB64(rleEncode(world)), inv: [...inv], hotbar: [...hotbar], food, stats, playerName,
    pl: [p.x, p.y, p.z, player.yaw, player.pitch], an: animals.filter(a => !a.born).map(a => [a.tamed ? 1 : 0, a.sit ? 1 : 0, +a.g.position.x.toFixed(2), +a.g.position.z.toFixed(2)]),
    signs, farms, t: Date.now() };
}
function saveGame() {
  if (!started) return;
  try { localStorage.setItem(curSaveKey(), JSON.stringify(saveData())); } catch (e) { console.warn("Не удалось сохранить", e); }
}
function loadGame(key) {
  let d; try { d = JSON.parse(localStorage.getItem(key || curSaveKey()) || "null"); } catch (e) { return false; }
  if (!d || d.v !== 1) return false;
  if (rleDecode(fromB64(d.w), world) !== world.length) return false;
  d.inv.forEach((n, i) => { if (i < inv.length) inv[i] = n; });
  (d.hotbar || []).forEach((b, i) => { if (BLOCKS[b]) hotbar[i] = b; });
  Object.assign(food, d.food); stats = Object.assign(stats, d.stats); playerName = d.playerName || "";
  for (const k in signs) delete signs[k]; Object.assign(signs, d.signs || {});
  Object.assign(farms, d.farms || {});
  if (!stats.places) { buildPlaces(ZONES.mountains.lesson <= learnedCount()); stats.places = 1; }   // Аллея славы и паркур — один раз в старый мир (places.js)
  spawnAnimals();
  (d.an || []).forEach((r, i) => { const a = animals[i]; if (!a) return; a.tamed = !!r[0]; a.sit = !!r[1]; a.parts.collar.visible = a.tamed; a.g.position.set(r[2], groundAt(r[2], r[3]), r[3]); });
  spawnBabies();
  player.pos.set(d.pl[0], d.pl[1], d.pl[2]); player.yaw = d.pl[3]; player.pitch = d.pl[4];
  return true;
}
function newWorld() {
  generate((Math.random() * 1e9) | 0);
  inv.fill(0); for (const k in START_INV) inv[ID[k]] = START_INV[k];
  spawnAnimals(); spawnBabies(); respawn();
  stats.places = 1;
}
function saveSettings() { localStorage.setItem(SET_KEY, JSON.stringify({ mode, music: music.on, name: playerName })); }
addEventListener("pagehide", saveGame);
document.addEventListener("visibilitychange", () => { if (document.hidden) saveGame(); });
setInterval(saveGame, 20000);

// =====================================================================
// 18. Управление: мышь (простое / как в Майнкрафте), клавиатура, телефон
// =====================================================================
const TOUCH = matchMedia("(pointer: coarse)").matches || ("ontouchstart" in window && navigator.maxTouchPoints > 0);
// Телефон: игра на весь экран (убирает полосу браузера снизу). Браузер разрешает это только по касанию — пробуем при каждом касании в игре.
function goFullscreen() {
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!TOUCH || !req || document.fullscreenElement || document.webkitFullscreenElement || !document.body.classList.contains("started")) return;
  try {
    const p = req.call(el, { navigationUI: "hide" });
    const lock = () => { try { const o = screen.orientation; o && o.lock && o.lock("landscape").catch(() => {}); } catch (e) { /* нет — не страшно */ } };
    if (p && p.then) p.then(lock, () => {}); else lock();
  } catch (e) { /* браузер не умеет — играем как есть */ }
}
addEventListener("pointerdown", goFullscreen, true);
const cv = renderer.domElement;
let mode = "simple", locked = false, drag = null, tool = "break";
const OVERLAYS = ["start", "pause", "end", "pick", "chest", "quiz", "book"];
const overlayOpen = () => OVERLAYS.some(id => $(id).classList.contains("show"));
function active() { return started && !overlayOpen() && (mode === "simple" || locked); }
function lock() { if (mode === "mc" && cv.requestPointerLock && !overlayOpen()) cv.requestPointerLock(); }
function releaseMouse() { if (document.pointerLockElement) document.exitPointerLock(); for (const k in keys) keys[k] = false; joyReset(); resetFlightInput(); }
function setPause(on) { $("pause").classList.toggle("show", on); if (on) { releaseMouse(); renderSecret(); $("homeBtn").style.display = bedSpot() ? "" : "none"; saveGame(); cloudSync(); } }
document.addEventListener("pointerlockchange", () => {
  locked = document.pointerLockElement === cv;
  if (mode === "mc" && !locked && started && !overlayOpen()) setPause(true);
});
function setTool(t) {
  tool = t;
  $("toolBtn").innerHTML = t === "build" ? "🧱 Строю<br><small>нажми — поставить блок</small>" : "⛏️ Ломаю<br><small>нажми — сломать блок</small>";
  $("toolBtn").classList.toggle("on", t === "build");
}
$("toolBtn").onclick = () => setTool(tool === "build" ? "break" : "build");
function startGame() {
  playerName = (profile && profile.name) || playerName;
  mode = !TOUCH && $("mcChk").checked ? "mc" : "simple";
  document.body.classList.toggle("simple", mode === "simple");
  document.body.classList.toggle("touch", TOUCH);
  $("modeHint").innerHTML = TOUCH ? "" : mode === "mc" ? "WASD — ходить · мышь — смотреть · <b>Esc — освободить мышь</b>" : "Стрелки — ходить · потяни мышкой — осмотреться · <b>Esc — пауза</b>";
  $("start").classList.remove("show");
  started = true; document.body.classList.add("started"); saveSettings(); saveGame();
  setMusic(music.on);
  lock(); say("你好"); updateHud();
  setTimeout(() => typeof cloudSync === "function" && cloudSync(), 3000);   // сразу узнать «зелёный свет» из таблицы
}
$("playBtn").onclick = startGame;
let newArmed = false;
$("newBtn").onclick = () => {
  if (!newArmed) { newArmed = true; $("newBtn").textContent = "Точно? Старый мир удалится — нажми ещё раз"; setTimeout(() => { newArmed = false; $("newBtn").textContent = "Новый мир"; }, 5000); return; }
  saveSettings();
  localStorage.removeItem(curSaveKey()); sessionStorage.setItem("dzhungo_autostart", "1"); location.reload();
};
$("resumeBtn").onclick = () => { setPause(false); lock(); };
$("homeBtn").onclick = () => { setPause(false); goHome(); lock(); };
$("menuBtn").onclick = () => { setPause(false); saveGame(); cloudSync(); $("playBtn").textContent = "Продолжить ▶"; showStartStep("ready"); $("start").classList.add("show"); };
$("endBtn").onclick = () => { $("end").classList.remove("show"); lock(); };
$("musicBtn").onclick = () => setMusic(!music.on);
$("pauseBtn").onclick = () => started && setPause(!$("pause").classList.contains("show"));

// --- мышь и пальцы по экрану: короткое касание = действие, движение = осмотреться ---
cv.addEventListener("pointerdown", e => {
  if (mode === "mc") {
    if (!locked) { if (started && !overlayOpen()) lock(); return; }
    if (e.button === 0) primary(); else if (e.button === 2) secondary();
    return;
  }
  if (!active() || drag) return;
  if (e.pointerType !== "mouse") touchLookUntil = performance.now() + 2500;
  drag = { id: e.pointerId, btn: e.button, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, ctrl: e.ctrlKey, touch: e.pointerType !== "mouse", t0: performance.now(), fired: false };
  mouseX = e.clientX; mouseY = e.clientY;
  pointer.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
});
addEventListener("pointermove", e => {
  if (mode === "mc") { if (locked) { player.yaw -= e.movementX * 0.0025; player.pitch = Math.max(-1.55, Math.min(1.55, player.pitch - e.movementY * 0.0025)); } return; }
  if (e.pointerType === "mouse" || (drag && drag.id === e.pointerId)) {
    if (!drag || drag.id === e.pointerId) { mouseX = e.clientX; mouseY = e.clientY; if (!drag) pointer.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); }
  }
  if (!drag || drag.id !== e.pointerId) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > (e.pointerType === "mouse" ? 6 : 12)) drag.moved = true;
  if (drag.moved) {
    const k = e.pointerType === "mouse" ? 0.005 : e.pointerType === "touch" ? -0.007 : 0.007;
    player.yaw += (e.clientX - drag.lx) * k; player.pitch = Math.max(-1.55, Math.min(1.55, player.pitch + (e.clientY - drag.ly) * k));
  }
  drag.lx = e.clientX; drag.ly = e.clientY;
});
addEventListener("pointerup", e => {
  if (mode !== "simple" || !drag || drag.id !== e.pointerId) return;
  const d = drag; drag = null;
  holdRing(null);
  if (d.moved || d.fired || !active()) return;
  pointer.set(d.x / innerWidth * 2 - 1, -d.y / innerHeight * 2 + 1);
  if (d.touch) return tapAction();
  if (d.btn === 2 || d.ctrl || e.ctrlKey || tool === "build") secondary(); else if (d.btn === 0) primary();
});
addEventListener("pointercancel", e => { if (drag && drag.id === e.pointerId) { drag = null; holdRing(null); } });
// Телефон — как в Майнкрафте: короткое касание — поставить блок / открыть / поговорить / покормить; держать палец — сломать
const HOLD_MS = 450;
function tapAction() {
  const tg = target(); if (!tg) { toast("Слишком далеко — подойди ближе"); return; }
  if (tg.entity) return useEntity(tg.entity);
  const h = tg.block, b = get(h.x, h.y, h.z);
  if (b === ID.water) return startFishing(h);
  if (b === ID.farm) return farmClick(h);
  secondary();
}
function holdAction() {
  const tg = target(); if (!tg) return;
  if (tg.entity) return useEntity(tg.entity);
  breakAt(tg.block, get(tg.block.x, tg.block.y, tg.block.z));
}
function holdRing(p, x, y) {
  const r = $("holdRing");
  if (p === null) { r.style.display = "none"; return; }
  r.style.display = "block"; r.style.left = x + "px"; r.style.top = y + "px"; r.style.setProperty("--p", Math.round(p * 100) + "%");
}
function updateHold() {                 // держит палец на месте → блок ломается (и следующие, пока держит)
  const d = drag;
  if (!d || !d.touch || d.moved || !active()) { if (!d || d.moved) holdRing(null); return; }
  const k = (performance.now() - d.t0) / HOLD_MS;
  if (k > 0.25) holdRing(Math.min(1, k), d.x, d.y);
  if (k < 1) return;
  pointer.set(d.x / innerWidth * 2 - 1, -d.y / innerHeight * 2 + 1);
  d.fired = true; d.t0 = performance.now(); holdAction();
}
document.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("wheel", e => { if (!active()) return; sel = (sel + (e.deltaY > 0 ? 1 : -1) + 9) % 9; updateHud(); });
const MOVE_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "ControlLeft", "ControlRight"];
document.addEventListener("keydown", e => {
  if (e.target.tagName === "INPUT") return;
  if (quiz) {
    if (!quiz.done && /^Digit[1-4]$/.test(e.code)) { const o = quiz.q.opts[+e.code.slice(5) - 1]; if (o) answer(o, o.el); }
    else if (quiz.done && (e.code === "Enter" || e.code === "Space")) closeQuiz();
    return;
  }
  if (e.code === "Escape") {
    if (pick) { closePick(); return; }
    if ($("chest").classList.contains("show")) { closeChest(); return; }
    if ($("book").classList.contains("show")) { closeBook(); return; }
    if (mode === "simple" && started && !$("start").classList.contains("show") && !$("end").classList.contains("show")) setPause(!$("pause").classList.contains("show"));
    return;
  }
  if (e.code === "KeyE" && started && !quiz && !pick && !$("start").classList.contains("show")) { $("chest").classList.contains("show") ? closeChest() : active() && openChest(); return; }
  if (e.code === "KeyM" && started) { setMusic(!music.on); return; }
  if (e.code === "KeyV" && started && !overlayOpen()) { setThird(!third); return; }
  if (e.code === "KeyK" && started && !pick && !$("start").classList.contains("show")) { $("book").classList.contains("show") ? closeBook() : active() && openBook(); return; }
  if (MOVE_KEYS.includes(e.code)) e.preventDefault();
  if (!active()) return;
  keys[e.code] = true;
  if (/^Digit[1-9]$/.test(e.code)) { sel = +e.code.slice(5) - 1; updateHud(); }
  if (e.code === "KeyG" && teacher) summonGiant();
  if (e.code === "KeyB") setTool(tool === "build" ? "break" : "build");
});
document.addEventListener("keyup", e => { keys[e.code] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; drag = null; joyReset(); resetFlightInput(); });

// --- джойстик и кнопки для телефона/планшета ---
const joyEl = $("joy"), knob = $("joyKnob");
let joyId = null;
function joyReset() { joy.x = joy.y = 0; joyId = null; knob.style.transform = "translate(-50%,-50%)"; }
function joyMove(e) {
  const r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R0 = r.width / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > R0) { dx *= R0 / d; dy *= R0 / d; }
  joy.x = dx / R0; joy.y = dy / R0;
  knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}
joyEl.addEventListener("pointerdown", e => { joyId = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); e.preventDefault(); });
joyEl.addEventListener("pointermove", e => { if (e.pointerId === joyId) joyMove(e); });
joyEl.addEventListener("pointerup", joyReset); joyEl.addEventListener("pointercancel", joyReset);
const jumpBtn = $("jumpBtn"), descendBtn = $("descendBtn");
const FLIGHT_TAP_MS = 300;
function resetFlightInput() {
  touchFlight.up = touchFlight.down = touchFlight.last = null;
}
function setTouchFlight(on) {
  touchFlight.on = on;
  player.vel.y = 0;
  player.onGround = false;
  descendBtn.disabled = !on;
  jumpBtn.setAttribute("aria-label", on ? "Подъём, два касания — завершить полёт" : "Прыжок, два касания — включить полёт");
  $("touchUI").classList.toggle("flying", on);
}
function bindFlightButton(btn, dir) {
  let began = 0, toggled = false;
  btn.addEventListener("pointerdown", e => {
    if (!active()) return;
    if (e.pointerType !== "touch") {
      if (dir === "up") { keys.Space = true; e.preventDefault(); }
      return;
    }
    const now = performance.now(), last = touchFlight.last;
    if (touchFlight[dir] !== null || (dir === "down" && !touchFlight.on)) return;
    touchFlight.last = null;
    began = now;
    toggled = last !== null && last.dir === dir && now - last.at <= FLIGHT_TAP_MS;
    if (toggled) {
      setTouchFlight(!touchFlight.on);
      if (!touchFlight.on) { e.preventDefault(); return; }
    }
    touchFlight[dir] = e.pointerId;
    btn.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  const end = (e, mayTap) => {
    if (e.pointerType !== "touch") { if (dir === "up") keys.Space = false; return; }
    if (touchFlight[dir] !== e.pointerId) return;
    touchFlight[dir] = null;
    const now = performance.now();
    if (mayTap && !toggled && active() && now - began <= FLIGHT_TAP_MS) touchFlight.last = { dir, at: now };
  };
  btn.addEventListener("pointerup", e => end(e, true));
  for (const ev of ["pointercancel", "lostpointercapture", "pointerleave"]) btn.addEventListener(ev, e => {
    if (ev !== "pointerleave" || e.pointerType !== "touch") end(e, false);
  });
}
bindFlightButton(jumpBtn, "up");
bindFlightButton(descendBtn, "down");
document.addEventListener("visibilitychange", () => { if (document.hidden) resetFlightInput(); });

// =====================================================================
// 19. Запуск и главный цикл
// =====================================================================
function boot() {
  let st = {}; try { st = JSON.parse(localStorage.getItem(SET_KEY) || "{}"); } catch (e) { /* пусто */ }
  if (st.mode === "mc") $("mcChk").checked = true;
  music.on = st.music !== false;
  const hadSave = loadGame();
  if (!hadSave) newWorld();
  playerName = (profile && profile.name) || playerName || st.name || "";
  $("playBtn").textContent = hadSave ? "Продолжить ▶" : "Играть ▶";
  $("newBtn").style.display = hadSave ? "" : "none";
  if (TOUCH) $("mcRow").style.display = "none";
  document.body.classList.toggle("touch", TOUCH);   // подсказки для телефона видны уже на стартовом экране
  rebuild(true); rebuildSigns(); buildDecor(); updateCrops(); spawnPeople();
  lastLearned = learnedCount(); openGates();
  setTool("break"); updateHud(); updateTeacherUI(); syncCamera(); setupStart(hadSave);
  $("musicBtn").textContent = music.on ? "🎵" : "🔇";
  if (sessionStorage.getItem("dzhungo_autostart")) { sessionStorage.removeItem("dzhungo_autostart"); startGame(); }
  loop();
}
const clock = new T.Clock();
let cropT = 0;
function loop() {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  if (active()) updatePlayer(dt);
  syncCamera();
  updateAnimals(dt, t); updateGiant(dt, t); updateFishing(dt, t); updatePeople(dt, t); updatePlayerModel(dt); updateSkels(dt, t); updateBreed(dt); updateParkour(); updateHold();
  if (active()) { stats.sec = (stats.sec || 0) + dt; bumpToday(true, dt); }
  if ((cropT += dt) > 0.5) { cropT = 0; updateCrops(); }
  clouds.position.x = (t * 0.4) % 40;
  updateLook();
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
document.addEventListener("DOMContentLoaded", boot);
addEventListener("pointerdown", () => { if (actx && actx.state === "suspended") actx.resume(); });

// Для проверки из консоли
window.G = { get quiz() { return quiz; }, keys, joy, player, inv, food, get stats() { return stats; }, animals, giant, openQuiz, makeQuestion, summonGiant,
  primary, secondary, get, setB, rebuild, target, startFight, signs, farms, learnedCount, curLesson, unlocked, setTeacher, saveGame, zoneAt, feedAnimal, hotbar, world, saveData };
