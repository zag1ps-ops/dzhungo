// Скелет 骷髅 kūlóu с луком (этап 3В-2). Живёт в бамбуковом лесу и в горах (на поляне и в деревне — безопасно).
// Стрелы отталкивают игрока (без «смерти» — игра для детей). Победил — кости 骨头 gǔtou: ими приручают собаку 狗.
// Зависит от: models.js, game.js (player, scene, get, groundAt, unlocked, food…), talk.js (findSpot), craft.js (swordPower, armorCount).
"use strict";

const SKEL_HOMES = [[86, 32], [78, 56], [8, 8], [40, 12], [60, 16]];   // [8, 8] — подальше от паркура   // [x, z]: 2 в бамбуковом лесу, 3 в горах
const SKEL_HP = 3, SKEL_RANGE = 15, SKEL_RELOAD = 2.4, SKEL_RESPAWN = 60;
const skels = [], arrows = [];
const BONE = "#E4E2D8";
function makeSkeleton() {
  const h = makeHuman({ skin: BONE, hairStyle: "bald", eyes: "#111111", sleeve: BONE, pants: "#D2D0C6", shoes: "#C4C2B8",
    shirtMat: M((x, y) => (y % 3 === 0 && x > 2 && x < 13) ? "#3a3a3a" : P(BONE, 0.04)),
    extra(g, p, head) {
      const dk = C("#141414"), wood = C("#7A5230"), str = C("#DDDDDD");
      for (const s of [-1, 1]) bx(head, 2.4, 2.4, 0.4, s * 2, 4.4, 4.1, dk);           // глазницы
      bx(head, 1, 1.2, 0.4, 0, 2.8, 4.1, C("#333333"));
      for (let i = -2; i <= 2; i++) bx(head, 0.6, 0.8, 0.4, i * 0.9, 1.2, 4.1, i % 2 ? dk : C("#F4F2EC"));   // зубы
      p.arms[0].rotation.x = -1.45;                                                  // рука с луком — вперёд
      bx(p.arms[0], 0.9, 0.9, 13, 0, -11.5, 0, wood); bx(p.arms[0], 0.9, 1.6, 0.9, 0, -12.2, 6.4, wood); bx(p.arms[0], 0.9, 1.6, 0.9, 0, -12.2, -6.4, wood);
      bx(p.arms[0], 0.3, 0.3, 12.6, 0, -13, 0, str);
    } });
  h.g.userData = { word: { hz: "骷髅", py: "kūlóu", ru: "скелетон с луком" } };
  return h;
}
function spawnSkels() {
  skels.forEach(s => scene.remove(s.g)); skels.length = 0;
  for (const [hx, hz] of SKEL_HOMES) {
    const m = makeSkeleton(), [x, z] = findSpot(hx, hz, 5);
    const s = Object.assign(m, { home: [x, z], hp: SKEL_HP, dead: 0, cool: 1.5, tgt: null, hurt: 0, zone: zoneAt(Math.floor(x), Math.floor(z)) });
    m.g.userData.skel = s; m.g.position.set(x, groundAt(x, z), z);
    scene.add(m.g); skels.push(s);
  }
}
function seesPlayer(s) {                                                              // нет ли блока между скелетом и игроком
  const a = s.g.position, b = player.pos, n = Math.ceil(a.distanceTo(b) / 0.25);
  for (let i = 2; i < n; i++) { const k = i / n, x = a.x + (b.x - a.x) * k, y = a.y + 1.35 + (b.y + 1 - a.y - 1.35) * k, z = a.z + (b.z - a.z) * k;
    if (SOLID[get(Math.floor(x), Math.floor(y), Math.floor(z))]) return false; }
  return true;
}
let hurtToastT = 0;
function shootArrow(s) {
  const from = s.g.position.clone(); from.y += 1.35;
  const to = player.pos.clone(); to.y += 1.0;
  to.x += (Math.random() - 0.5) * 1.2; to.z += (Math.random() - 0.5) * 1.2;             // не всегда точно — можно увернуться
  const dir = to.sub(from).normalize();
  const m = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 0.7), C("#6B4A2A"));
  const tip = new T.Mesh(new T.BoxGeometry(0.09, 0.09, 0.12), C("#9A9A9A")); tip.position.z = -0.38; m.add(tip);
  m.position.copy(from); scene.add(m);
  arrows.push({ m, vel: dir.multiplyScalar(15), life: 3, stuck: false });
  beep(200, 0.06, "triangle", 0.05);
}
function arrowHit(a) {
  const push = 6 * (1 - 0.15 * armorCount());                                         // броня — отталкивает слабее
  const d = a.vel.clone().setY(0).normalize();
  player.kb = { x: d.x * push, z: d.z * push }; player.vel.y = 4.5; player.onGround = false;
  const f = $("hurtFlash"); f.classList.add("on"); setTimeout(() => f.classList.remove("on"), 180);
  beep(120, 0.15, "square", 0.08);
  if (performance.now() > hurtToastT) { hurtToastT = performance.now() + 6000; toast(`Ай! Стрела скелетона 骷髅 kūlóu!<br><small>Подойди и кликни по нему — победи и получи кости 骨头</small>`); }
}
function updateSkels(dt, t) {
  for (const s of skels) {
    const open = unlocked(s.zone);
    if (s.dead > 0) { s.dead -= dt; if (s.dead <= 0) { s.hp = SKEL_HP; const [x, z] = s.home; s.g.position.set(x, groundAt(x, z), z); } }
    s.g.visible = open && s.dead <= 0;
    if (!s.g.visible) continue;
    const p = s.g.position, dx = player.pos.x - p.x, dz = player.pos.z - p.z, dist = Math.hypot(dx, dz);
    const busy = !active() || overlayOpen() || giant.active || zoneAt(Math.floor(player.pos.x), Math.floor(player.pos.z)) === "meadow";
    if (s.hurt > 0) { s.hurt -= dt; s.g.position.y = groundAt(p.x, p.z) + Math.sin(s.hurt * 20) * 0.08; }
    if (dist < SKEL_RANGE && !busy) {                                                   // видит игрока — целится и стреляет
      s.g.rotation.y = Math.atan2(dx, dz);
      if (dist < 2.5) { p.x -= dx / dist * 1.5 * dt; p.z -= dz / dist * 1.5 * dt; }      // слишком близко — пятится
      s.cool -= dt;
      if (s.cool <= 0) { if (seesPlayer(s)) { s.cool = SKEL_RELOAD + Math.random(); shootArrow(s); } else s.cool = 0.5; }   // за стеной — не стреляет
    } else {                                                                              // гуляет возле дома
      if (!s.tgt || Math.hypot(s.tgt[0] - p.x, s.tgt[1] - p.z) < 0.4) s.tgt = [s.home[0] + (Math.random() - 0.5) * 10, s.home[1] + (Math.random() - 0.5) * 10];
      const tx = s.tgt[0] - p.x, tz = s.tgt[1] - p.z, td = Math.hypot(tx, tz) || 1;
      const nx = p.x + tx / td * 1.1 * dt, nz = p.z + tz / td * 1.1 * dt, gy = groundAt(nx, nz);
      if (Math.abs(gy - p.y) <= 1.1 && get(Math.floor(nx), gy - 1, Math.floor(nz)) !== ID.water) { p.x = nx; p.z = nz; s.g.rotation.y = Math.atan2(tx, tz); } else s.tgt = null;
      s.cool = Math.max(s.cool, 1);
    }
    if (s.hurt <= 0) p.y = groundAt(p.x, p.z);
    const sw = Math.sin(t * 5 + p.x) * 0.4 * (dist < SKEL_RANGE && !busy ? 0 : 1);
    s.parts.legs[0].rotation.x = sw; s.parts.legs[1].rotation.x = -sw;
  }
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i]; a.life -= dt;
    if (!a.stuck) {
      a.vel.y -= 4 * dt; a.m.position.addScaledVector(a.vel, dt);
      a.m.lookAt(a.m.position.x - a.vel.x, a.m.position.y - a.vel.y, a.m.position.z - a.vel.z);
      const q = a.m.position;
      if (SOLID[get(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z))]) { a.stuck = true; a.life = Math.min(a.life, 1.5); }
      else if (Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 0.5 && q.y > player.pos.y && q.y < player.pos.y + 1.9) { arrowHit(a); a.life = 0; }
    }
    if (a.life <= 0) { scene.remove(a.m); arrows.splice(i, 1); }
  }
}
function hitSkel(s) {
  if (s.dead > 0) return;
  const dmg = 1 + swordPower();
  s.hp -= dmg; s.hurt = 0.35; beep(160, 0.1, "square", 0.1);
  const p = s.g.position, dx = p.x - player.pos.x, dz = p.z - player.pos.z, d = Math.hypot(dx, dz) || 1;
  const nx = p.x + dx / d * 1.2, nz = p.z + dz / d * 1.2;                               // отлетает назад
  if (Math.abs(groundAt(nx, nz) - p.y) <= 1.1) { p.x = nx; p.z = nz; }
  if (s.hp > 0) { toast(`Удар! 骷髅 kūlóu: ${"🦴".repeat(s.hp)}` + (swordPower() ? "" : "<br><small>С мечом 剑 jiàn — сильнее! Сделай его на верстаке</small>")); return; }
  s.dead = SKEL_RESPAWN; s.g.visible = false; s.cool = 2;
  food.bone = (food.bone || 0) + 3; stats.skels = (stats.skels || 0) + 1;
  sndGood(); say("骨头"); updateHud();
  toast("Скелетон 骷髅 побеждён! +3 🦴 骨头 gǔtou — кости<br><small>Покорми ими собаку 狗 gǒu — станет твоим питомцем</small>");
}
document.addEventListener("DOMContentLoaded", spawnSkels);
