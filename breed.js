// Разведение питомцев (этап 3В-3): два прирученных одинаковых животных рядом + любимая еда ×2 → малыш 小狗 xiǎo gǒu.
// Малыши хранятся в stats.babies ([слово, x, z, рост 0..1, сидит]) — формат сохранения не меняется.
// Зависит от: models.js (label), game.js (animals, MAKERS, AW, LIKES, FOOD, food, groundAt, scene…), talk.js (pickFrom).
"use strict";

const BREED_COOL = 120000, BABY_GROW = 600, MAX_BABIES = 12;     // отдых 2 мин, растёт 10 мин, всего не больше 12 малышей
const BABY_RU = { "猫": "котёнок", "狗": "щенок", "羊": "ягнёнок", "熊猫": "пандёнок", "熊": "медвежонок", "龙": "дракончик", "小熊猫": "малыш красной панды" };
const babyWord = hz => { const w = AW[hz]; return hz === "小熊猫" ? { hz, py: w.py, ru: BABY_RU[hz] } : { hz: "小" + hz, py: "xiǎo " + w.py, ru: BABY_RU[hz] }; };
const bornCount = () => animals.filter(a => a.born).length;
const resting = a => a.loveT && Date.now() - a.loveT < BREED_COOL;
function breedPartner(a) {
  if (!a.tamed || a.baby || resting(a)) return null;
  return animals.find(b => b !== a && b.tamed && !b.baby && !resting(b) && b.word.hz === a.word.hz && b.g.position.distanceTo(a.g.position) < 6) || null;
}
const breedFood = a => LIKES[a.word.hz].filter(k => food[k] >= 2);

function addBaby(hz, x, z, grow, sit) {
  const m = MAKERS[hz](), w = babyWord(hz);
  m.g.userData = { word: w, animal: true };
  m.parts.collar.visible = true;
  label(m.g, w.hz, m.labelY);
  m.g.position.set(x, groundAt(x, z), z);
  scene.add(m.g);
  const a = Object.assign(m, { word: AW[hz], home: zoneAt(Math.floor(x), Math.floor(z)), tamed: true, sit: !!sit, dir: 0, timer: 0, moving: false, phase: Math.random() * 10,
    born: true, grow: Math.min(1, grow), baby: grow < 1 });
  m.g.userData.ref = a; animals.push(a);
  babyScale(a);
  return a;
}
function babyScale(a) { const s = 0.5 + 0.5 * Math.min(1, a.grow); a.g.scale.setScalar(s); }
function spawnBabies() { for (const r of stats.babies || []) if (MAKERS[r[0]]) addBaby(r[0], r[1], r[2], r[3], r[4]); }
function babyRows() { return animals.filter(a => a.born).map(a => [a.word.hz, +a.g.position.x.toFixed(2), +a.g.position.z.toFixed(2), +a.grow.toFixed(3), a.sit ? 1 : 0]); }

// сердечки над животным
const hearts = [];
function heartFx(p) {
  const cv = textCanvas([{ text: "❤️", font: "48px sans-serif", color: "#ff4d6d", y: 34 }], 64, 64, null);
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false, transparent: true }));
  s.scale.set(0.45, 0.45, 1); s.position.set(p.x + (Math.random() - 0.5) * 0.5, p.y + 1.1, p.z + (Math.random() - 0.5) * 0.5);
  scene.add(s); hearts.push({ s, life: 1.6 });
}
function updateBreed(dt) {
  for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.life -= dt; h.s.position.y += dt * 0.6; h.s.material.opacity = Math.min(1, h.life); if (h.life <= 0) { scene.remove(h.s); hearts.splice(i, 1); } }
  for (const a of animals) if (a.baby) {
    a.grow += dt / BABY_GROW; babyScale(a);
    if (a.grow >= 1) { a.grow = 1; a.baby = false; say(a.word.hz); toast(`${babyWord(a.word.hz).hz} вырос! Теперь это ${a.word.hz} ${a.word.py} — ${a.word.ru} 🎉`); }
  }
}

function breed(a, b, fk) {
  const f = FOOD[fk];
  food[fk] -= 2; a.loveT = b.loveT = Date.now(); a.sit = b.sit = true;
  for (let i = 0; i < 4; i++) setTimeout(() => { heartFx(a.g.position); heartFx(b.g.position); }, i * 250);
  beep(784, 0.12); setTimeout(() => beep(988, 0.12), 120); updateHud();
  toast(`${f.icon} ${f.hz} ×2 — ${a.word.hz} и ${a.word.hz} любят друг друга ❤️`);
  setTimeout(() => {
    const p = a.g.position, q = b.g.position, x = (p.x + q.x) / 2, z = (p.z + q.z) / 2;
    const c = addBaby(a.word.hz, x, z, 0, false), w = babyWord(a.word.hz);
    for (let i = 0; i < 3; i++) setTimeout(() => heartFx(c.g.position), i * 200);
    stats.born = (stats.born || 0) + 1; sndGood(); say(w.hz); updateHud(); saveGame();
    toast(`🍼 Родился малыш ${w.hz} ${w.py} — ${w.ru}!<br><small>小 xiǎo — «маленький». Через 10 минут вырастет</small>`);
  }, 1500);
}

// клик по своему питомцу: если рядом пара и есть еда — можно завести малыша
function petMenu(a) {
  const mate = breedPartner(a);
  if (!mate || bornCount() >= MAX_BABIES) return false;
  const fs = breedFood(a), bw = babyWord(a.word.hz);
  if (!fs.length) {
    petClick(a);
    toast(`Рядом два ${a.word.hz}! Дай им ${LIKES[a.word.hz].map(k => FOOD[k].icon).join(" или ")} ×2 — будет малыш ${bw.hz} ${bw.py} 🍼`);
    return true;
  }
  const fk = fs[0], f = FOOD[fk];
  pickFrom(`${a.word.hz} ${a.word.py} — твой питомец ❤️`, [
    { html: `❤️ Малыш ${bw.hz} ${bw.py}<br><small>покормить двоих: ${f.icon} ${f.hz} ×2</small>`, val: "love" },
    { html: a.sit ? "来 lái — «ко мне!»" : "坐 zuò — «сиди!»", val: "sit" },
  ], v => v === "love" ? breed(a, mate, fk) : petClick(a));
  return true;
}
