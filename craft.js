// Инвентарь, крафт 合成, экран игрока (скин и броня), кровать 床 и верстак 工作台 (этап 3Б).
// Зависит от: game.js (inv, stats, hotbar, sel, iconURL, toast, say, updateHud, pickFrom, setB, rebuild…).
// Подключается после talk.js. Все данные — в stats (things, equip, skin, bed): формат сохранения не меняется.
"use strict";

// ---------- Вещи, которые не блоки: шерсть и броня ----------
const ARMOR_SLOTS = [
  { key: "head", hz: "头盔", py: "tóukuī", ru: "шлем", pl: false, n: 3 },
  { key: "body", hz: "盔甲", py: "kuījiǎ", ru: "нагрудник", pl: false, n: 5 },
  { key: "legs", hz: "护腿", py: "hùtuǐ", ru: "поножи", pl: true, n: 4 },
  { key: "feet", hz: "靴子", py: "xuēzi", ru: "ботинки", pl: true, n: 2 },
  { key: "hand", hz: "剑", py: "jiàn", ru: "меч", pl: false, n: 2, weapon: true },     // этап 3В-2
];
const ARMOR_MATS = [
  { key: "stone", block: "stone", hz: "石", py: "shí", m: "каменный", pl: "каменные", col: "#8C8C88" },
  { key: "gold", block: "gold", hz: "金", py: "jīn", m: "золотой", pl: "золотые", col: "#F2C230" },
  { key: "crystal", block: "crystal", hz: "水晶", py: "shuǐjīng", m: "кристальный", pl: "кристальные", col: "#7FE3F0" },
];
const MASK = {
  head: ["........", "..####..", ".######.", ".######.", ".##..##.", ".#....#.", "........", "........"],
  body: [".##..##.", "########", "########", ".######.", ".######.", ".######.", ".######.", "........"],
  legs: ["########", "########", "###..###", "##....##", "##....##", "##....##", "##....##", "........"],
  feet: ["........", "........", "........", ".##..##.", ".##..##.", "###..###", "###..###", "........"],
  hand: ["......##", ".....###", "....###.", "#..###..", ".####...", "..##....", ".#.##...", "#...#..."],
  wool: ["........", "..####..", ".######.", "########", "########", ".######.", "..####..", "........"],
};
const maskIcon = (mask, col) => canvasTex((x, y) => mask[y >> 1][x >> 1] === "#" ? sh(col, ((x >> 1) + (y >> 1)) % 3 === 0 ? 0.85 : 1) : "rgba(0,0,0,0)").toDataURL();
const THINGS = { wool: { hz: "羊毛", py: "yángmáo", ru: "шерсть", icon: maskIcon(MASK.wool, "#F4F2EC") } };
for (const m of ARMOR_MATS) for (const s of ARMOR_SLOTS)
  THINGS[m.key + "_" + s.key] = { hz: m.hz + s.hz, py: m.py + " " + s.py, ru: (s.pl ? m.pl : m.m) + " " + s.ru, armor: s.key, mat: m.key, col: m.col, icon: maskIcon(MASK[s.key], m.col) };

const things = () => (stats.things = stats.things || {});
const equip = () => (stats.equip = stats.equip || {});
const thingN = k => things()[k] || 0;
function addThing(k, n) { const t = things(); t[k] = Math.max(0, (t[k] || 0) + n); if (!t[k]) delete t[k]; }
const armorCount = () => ARMOR_SLOTS.filter(s => !s.weapon && equip()[s.key]).length;
const swordPower = () => ({ stone: 1, gold: 2, crystal: 3 })[equip().hand] || 0;   // меч: + к удару по великану и скелету

// ---------- Скины (бесплатные) ----------
const SKINS = [
  { hz: "蓝", py: "lán", ru: "синий", cfg: { hairStyle: "short", shirt: "#3A6EA5", pants: "#2E3A55" } },
  { hz: "红", py: "hóng", ru: "красный", cfg: { hairStyle: "short", shirt: "#C8302A", sleeve: "#F2C230", pants: "#1E1E22" } },
  { hz: "熊猫", py: "xióngmāo", ru: "панда", cfg: { hairStyle: "short", shirt: "#F4F4F0", sleeve: "#1E1E1E", pants: "#1E1E1E" } },
  { hz: "粉", py: "fěn", ru: "розовый", cfg: { hairStyle: "long", hair: "#3A2A1A", shirt: "#E85A7A", pants: "#8E1A4A", dress: "#E85A7A" } },
  { hz: "绿", py: "lǜ", ru: "зелёный", cfg: { hairStyle: "buns2", hair: "#3A2A1A", shirt: "#2F8A5B", pants: "#1E3A2E" } },
  { hz: "黑", py: "hēi", ru: "чёрный", cfg: { hairStyle: "bun", shirt: "#2A2A33", pants: "#2A2A33", shoes: "#111111" } },
];
const skinIdx = () => ((stats.skin | 0) % SKINS.length + SKINS.length) % SKINS.length;

// ---------- Рецепты ----------
// ins/out: { b: ключ блока } или { t: ключ вещи }; wb — нужен верстак рядом
const RECIPES = [
  { out: { b: "planks" }, n: 4, ins: [{ b: "log", n: 1 }] },
  { out: { b: "workbench" }, n: 1, ins: [{ b: "planks", n: 4 }] },
  { out: { b: "bed" }, n: 1, ins: [{ b: "planks", n: 3 }, { t: "wool", n: 3 }], wb: true },
  { out: { b: "door" }, n: 1, ins: [{ b: "planks", n: 4 }], wb: true },
  { out: { b: "sign" }, n: 1, ins: [{ b: "planks", n: 2 }], wb: true },
  { out: { b: "furnace" }, n: 1, ins: [{ b: "stone", n: 8 }], wb: true },
  // в печи 炉子 (fu): плавка
  { out: { b: "glass" }, n: 4, ins: [{ b: "sand", n: 4 }, { b: "coal", n: 1 }], fu: true },
  { out: { b: "coal" }, n: 1, ins: [{ b: "log", n: 2 }], fu: true },
  { out: { b: "path" }, n: 4, ins: [{ b: "stone", n: 4 }, { b: "coal", n: 1 }], fu: true },
];
for (const m of ARMOR_MATS) for (const s of ARMOR_SLOTS) RECIPES.push({ out: { t: m.key + "_" + s.key }, n: 1, ins: s.weapon ? [{ b: m.block, n: s.n }, { b: "planks", n: 1 }] : [{ b: m.block, n: s.n }], wb: true });

const infoOf = it => it.b ? BLOCKS[ID[it.b]] : THINGS[it.t];
const iconOf = it => it.b ? iconURL[ID[it.b]] : THINGS[it.t].icon;
const haveOf = it => it.b ? (secretOn() ? Infinity : inv[ID[it.b]]) : thingN(it.t);
function nearBlock(id, r = 5) {
  const px = Math.floor(player.pos.x), py = Math.floor(player.pos.y), pz = Math.floor(player.pos.z);
  for (let x = px - r; x <= px + r; x++) for (let z = pz - r; z <= pz + r; z++) for (let y = py - 3; y <= py + 3; y++) if (get(x, y, z) === id) return true;
  return false;
}
const nearWorkbench = () => nearBlock(ID.workbench);
const wbHere = () => (!!invFrom && invFrom.b !== ID.furnace) || nearWorkbench();      // верстак рядом / открыт с верстака
const fuHere = () => (!!invFrom && invFrom.b === ID.furnace) || nearBlock(ID.furnace); // печь рядом / открыт с печи
const canCraft = (r, wbOk, fuOk) => (!r.wb || wbOk) && (!r.fu || fuOk) && r.ins.every(i => haveOf(i) >= i.n);
function craft(r) {
  if (!canCraft(r, wbHere(), fuHere())) return;
  for (const i of r.ins) { if (i.b) { if (!secretOn()) inv[ID[i.b]] -= i.n; } else addThing(i.t, -i.n); }
  if (r.out.b) inv[ID[r.out.b]] += r.n; else addThing(r.out.t, r.n);
  const o = infoOf(r.out);
  sndGood(); say(o.hz);
  updateHud(); renderInv();
  $("chestNote").innerHTML = `🔨 Готово: +${r.n} ${o.hz} ${o.py} — ${o.ru.replace(/ \(.*\)$/, "")}` + (THINGS[r.out.t] && THINGS[r.out.t].armor ? " — нажми, чтобы надеть" : "");
}

// ---------- Экран «Инвентарь» ----------
let invFrom = null;          // верстак, с которого открыли (можно забрать)
function slotHTML(icon, hz, n, extra = "") {
  return `<span class="ic" style="background-image:url(${icon})"></span><b>${hz}</b>${n === "" ? "" : `<span class="n">${n}</span>`}${extra}`;
}
function openInv(from) {
  invFrom = from || null;
  releaseMouse();
  $("chest").classList.add("show");
  $("chestNote").innerHTML = invFrom ? (invFrom.b === ID.furnace ? "🔥 Печь 炉子 lúzi — плавь песок в стекло 玻璃!" : "🔨 Верстак 工作台 gōngzuòtái — делай вещи!") : `Нажми блок — он встанет в ячейку ${sel + 1} внизу`;
  pvStart(); setInvTab("inv");      // вкладки и магазин — outfits.js
}
function renderInv() {
  const secret = secretOn();
  // центр: всё, что есть
  const g = $("chestGrid"); g.innerHTML = "";
  const cells = [];
  for (const b of PLACEABLE) if (secret || inv[b] > 0) cells.push({ b });
  for (const k in things()) if (thingN(k) > 0) cells.push({ t: k });
  const total = Math.max(30, Math.ceil(cells.length / 6) * 6);
  for (let i = 0; i < total; i++) {
    const c = cells[i], d = document.createElement("button"); d.className = "islot";
    if (!c) { d.classList.add("empty"); d.disabled = true; g.appendChild(d); continue; }
    if (c.b) {
      const B = BLOCKS[c.b];
      d.innerHTML = slotHTML(iconURL[c.b], B.hz, secret ? "∞" : inv[c.b]); d.title = `${B.hz} ${B.py} — ${B.ru}`;
      if (hotbar.includes(c.b)) d.classList.add("inbar");
      d.onclick = () => { hotbar[sel] = c.b; say(B.hz); updateHud(); $("chestNote").innerHTML = `В ячейку ${sel + 1}: ${B.hz} ${B.py} — ${B.ru}`; renderInv(); };
    } else {
      const T2 = THINGS[c.t];
      d.innerHTML = slotHTML(T2.icon, T2.hz, thingN(c.t)); d.title = `${T2.hz} ${T2.py} — ${T2.ru}`;
      d.onclick = () => {
        say(T2.hz);
        if (T2.armor) { const e = equip(), old = e[T2.armor]; if (old) addThing(old + "_" + T2.armor, 1); e[T2.armor] = T2.mat; addThing(c.t, -1); $("chestNote").innerHTML = `Надето: ${T2.hz} ${T2.py} — ${T2.ru}. ` + (T2.armor === "hand" ? `Удар сильнее: +${swordPower()} ⚔️` : "+1 ❤️ в бою с великаном"); pvBuild(); }
        else $("chestNote").innerHTML = `${T2.hz} ${T2.py} — ${T2.ru}` + (c.t === "wool" ? " (нужна для кровати 床)" : "");
        renderInv();
      };
    }
    g.appendChild(d);
  }
  // панель быстрого доступа
  const bar = $("invBar"); bar.innerHTML = "";
  hotbar.forEach((b, i) => {
    const d = document.createElement("button"); d.className = "islot" + (i === sel ? " sel" : "");
    d.innerHTML = slotHTML(iconURL[b], BLOCKS[b].hz, secret ? "∞" : inv[b], `<span class="k">${i + 1}</span>`);
    if (!secret && !inv[b]) d.classList.add("zero");
    d.onclick = () => { sel = i; updateHud(); $("chestNote").innerHTML = `Ячейка ${i + 1} выбрана — нажми блок в инвентаре`; renderInv(); };
    bar.appendChild(d);
  });
  // слева: броня и скин
  const e = equip(), as = $("armorSlots"); as.innerHTML = "";
  for (const s of ARMOR_SLOTS) {
    const d = document.createElement("button"), k = e[s.key] && e[s.key] + "_" + s.key;
    d.className = "islot" + (k ? "" : " ghost");
    d.innerHTML = k ? slotHTML(THINGS[k].icon, s.hz, "") : slotHTML(maskIcon(MASK[s.key], "#555555"), s.hz, "");
    d.title = k ? `${THINGS[k].hz} — ${THINGS[k].ru}. Нажми — снять` : `${s.hz} ${s.py} — ${s.ru}: сделай на верстаке`;
    d.onclick = () => { say(s.hz); if (!k) { $("chestNote").innerHTML = `${s.hz} ${s.py} — ${s.ru}. Сделай на верстаке 工作台 и надень`; return; } delete e[s.key]; addThing(k, 1); pvBuild(); renderInv(); };
    as.appendChild(d);
  }
  $("armorNote").innerHTML = (armorCount() ? `Броня: +${armorCount()} ❤️ в бою` : "Брони нет") + (swordPower() ? ` · меч +${swordPower()} ⚔️` : "");
  const sk = outfitOf(curOutfit()); $("skinName").innerHTML = `${sk.hz} ${sk.ru.split(" — ")[0]}`;
  // справа: крафт
  const wbOk = wbHere(), fuOk = fuHere(), list = $("craftList"); list.innerHTML = "";
  $("craftNote").innerHTML = (wbOk ? "🔨 Верстак рядом" : "Без верстака — только доски и сам верстак. Поставь 工作台 и нажми на него") +
    (fuOk ? " · 🔥 печь рядом — можно плавить" : " · 🔥 плавка — у печи 炉子");
  const rs = RECIPES.map(r => ({ r, ok: canCraft(r, wbOk, fuOk) })).sort((a, b) => b.ok - a.ok);
  for (const { r, ok } of rs) {
    const o = infoOf(r.out), d = document.createElement("button"); d.className = "recipe" + (ok ? "" : " no");
    d.innerHTML = r.ins.map(i => `<span class="ri"><i style="background-image:url(${iconOf(i)})"></i>${i.n}</span>`).join("+") +
      ` → <span class="ri"><i style="background-image:url(${iconOf(r.out)})"></i>${r.n}</span> <b>${o.hz}</b> <small>${o.ru.replace(/ \(.*\)$/, "")}${r.wb && !wbOk ? " · 🔨" : ""}${r.fu ? " · 🔥" : ""}</small>`;
    d.title = `${o.hz} ${o.py} — ${o.ru}`;
    d.onclick = () => ok ? craft(r) : ($("chestNote").innerHTML = r.wb && !wbOk ? "Это делается на верстаке 工作台 — подойди к нему" : r.fu && !fuOk ? "Это плавится в печи 炉子 lúzi — сделай её на верстаке (8 камней) и нажми на неё" : "Не хватает: " + r.ins.filter(i => haveOf(i) < i.n).map(i => `${infoOf(i).hz} ${i.n - haveOf(i)}`).join(", "));
    list.appendChild(d);
  }
  const tb = $("takeWb"), fu = invFrom && invFrom.b === ID.furnace;
  tb.style.display = invFrom && invFrom.x !== undefined ? "" : "none"; tb.textContent = fu ? "🎒 Забрать печь" : "🎒 Забрать верстак";
}
$("takeWb").onclick = () => {
  if (!invFrom || invFrom.x === undefined) return; const { x, y, z } = invFrom, b = get(x, y, z);
  if (b === ID.workbench || b === ID.furnace) { setB(x, y, z, 0); inv[b]++; rebuild(); updateHud(); toast(`🎒 +1 ${BLOCKS[b].hz} — ${b === ID.furnace ? "печь" : "верстак"} в инвентаре`); }
  invFrom = null; renderInv();
};

// ---------- Фигурка игрока (свой маленький рендер, работает только пока окно открыто) ----------
let pv = null;
function armorExtra(g, parts, head) {
  const e = equip(), mt = k => M(nz(ARMOR_MATS.find(m => m.key === e[k]).col, 0.08));
  if (e.head) { const m = mt("head"); bx(head, 9.2, 2.4, 9.2, 0, 8.6, 0, m); bx(head, 9.2, 6, 1.2, 0, 5, -4.4, m); for (const s of [-1, 1]) bx(head, 1.2, 6, 9.2, s * 4.4, 5, 0, m); bx(head, 9.2, 1.4, 1.2, 0, 7.2, 4.4, m); }
  if (e.body) { const m = mt("body"); bx(g, 8.8, 12.6, 4.8, 0, 18, 0, m); for (const a of parts.arms) bx(a, 4.6, 4, 4.6, 0, -1.5, 0, m); }
  if (e.legs) { const m = mt("legs"); bx(g, 8.8, 1.6, 4.8, 0, 12.4, 0, m); for (const l of parts.legs) bx(l, 4.6, 7, 4.6, 0, -3.5, 0, m); }
  if (e.feet) { const m = mt("feet"); for (const l of parts.legs) bx(l, 4.8, 3, 5, 0, -10.5, 0.2, m); }
  if (e.hand) { const m = mt("hand"), a = parts.arms[1]; bx(a, 1, 1.6, 12, 0, -11, 8, m); bx(a, 3.6, 1, 1, 0, -11, 1.6, C("#5A4024")); bx(a, 1.2, 1.2, 2.4, 0, -11, 0, C("#7A5230")); }
}
function pvBuild() {
  if (!pv) return;
  if (pv.model) { pv.sc.remove(pv.model); pv.model.traverse(o => o.geometry && o.geometry.dispose()); }
  const h = makeHuman(previewCfg());           // наряд, причёска, броня, аксессуар (outfits.js)
  h.parts.arms[0].rotation.x = 0.15; h.parts.arms[1].rotation.x = -0.15;
  h.g.rotation.y = pv.rot; pv.sc.add(h.g); pv.model = h.g;
}
function pvStart() {
  if (!pv) {
    try {
      const cv = $("pvCanvas"), r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
      r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(cv.width, cv.height, false);
      const sc = new T.Scene(); sc.add(new T.HemisphereLight(0xffffff, 0x777777, 1.0));
      const dl = new T.DirectionalLight(0xffffff, 0.55); dl.position.set(3, 5, 4); sc.add(dl);
      const cam = new T.PerspectiveCamera(30, cv.width / cv.height, 0.1, 50); cam.position.set(0, 1.2, 5.4); cam.lookAt(0, 1.05, 0);
      pv = { r, sc, cam, model: null, raf: 0, rot: 0.5 };
    } catch (e) { return; }      // нет WebGL для второго окна — просто без фигурки
  }
  pvBuild();
  cancelAnimationFrame(pv.raf);
  const loop = () => { if (!$("chest").classList.contains("show")) return; pv.rot += 0.012; if (pv.model) pv.model.rotation.y = pv.rot; pv.r.render(pv.sc, pv.cam); pv.raf = requestAnimationFrame(loop); };
  loop();
}

// ---------- Кровать 床 и верстак 工作台 в мире ----------
function useCraftBlock(h, b) {
  if (b === ID.workbench || b === ID.furnace) { openInv({ x: h.x, y: h.y, z: h.z, b }); return; }
  const home = isHome(h);
  pickFrom(`床 chuáng — кровать${home ? " 🏠 твой дом" : ""}`, [
    { html: "😴 Поспать — 睡觉 shuìjiào", val: "sleep" },
    { html: "🎒 Забрать кровать", val: "take" },
  ], v => v === "sleep" ? sleep(h) : takeBed(h));
}
const isHome = h => !!stats.bed && stats.bed.x === h.x && stats.bed.y === h.y && stats.bed.z === h.z;
function sleep(h) {
  if (giant.active) { toast("Нельзя спать — рядом каменный великан 石头巨人!"); return; }
  stats.bed = { x: h.x, y: h.y, z: h.z };
  const f = $("sleepFade"); f.classList.add("on"); say("晚安"); toast("晚安 wǎn'ān — спокойной ночи! 😴");
  setTimeout(() => { f.classList.remove("on"); say("早上好"); toast("早上好！zǎoshang hǎo — доброе утро! ☀️<br>Эта кровать теперь твой дом 🏠 — сюда вернёшься"); saveGame(); }, 2200);
}
function takeBed(h) {
  if (get(h.x, h.y, h.z) !== ID.bed) return;
  if (isHome(h)) delete stats.bed;
  setB(h.x, h.y, h.z, 0); inv[ID.bed]++; rebuild(); updateHud(); toast("🎒 +1 床 — кровать в инвентаре");
}
// где появиться у кровати: рядом на полу, иначе на самой кровати
function bedSpot() {
  const b = stats.bed; if (!b || get(b.x, b.y, b.z) !== ID.bed || !unlocked(zoneAt(b.x, b.z))) return null;
  const free = (x, y, z) => !SOLID[get(x, y, z)] && !SOLID[get(x, y + 1, z)];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = b.x + dx, z = b.z + dz; if (free(x, b.y, z) && SOLID[get(x, b.y - 1, z)]) return [x + 0.5, b.y, z + 0.5]; }
  return free(b.x, b.y + 1, b.z) ? [b.x + 0.5, b.y + 1, b.z + 0.5] : null;
}
function goHome() { respawn(); toast(bedSpot() ? "🏠 Дома! 家 jiā" : "Кровати нет — ты на поляне"); }

// шерсть с прирученной овечки — раз в 45 секунд
function woolFrom(a) {
  if (a.word.hz !== "羊") return "";
  const now = Date.now(); if (a.woolT && now - a.woolT < 45000) return "";
  a.woolT = now; addThing("wool", 2); say("羊毛");
  return "✂️ +2 羊毛 yángmáo — шерсть! (для кровати 床)";
}

// кнопка «⋯» справа от панели
$("moreBtn").onclick = () => { if (!$("chest").classList.contains("show") && active()) openChest(); };
