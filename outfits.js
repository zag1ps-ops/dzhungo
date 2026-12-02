// Наряды 衣服, аксессуары, причёски, магазин за ⭐ 星星, вид со стороны и китайское имя над головой (этап 3В-1).
// Наряды — из одобренного макета preview_design.html. Зависит от: models.js, game.js, craft.js (SKINS, armorExtra, pvBuild).
// Данные — в stats: outfit, acc, hair, hairCol, owned{}, spent. Звёзды: stats.stars — заработано всего (идёт в отчёт учителю),
// stats.spent — потрачено в магазине; баланс = stars − spent.
"use strict";

const ocm = hex => M(nz(hex, 0.05));
const OUTFITS = SKINS.map((s, i) => ({ key: "b" + i, hz: s.hz, py: s.py, ru: s.ru, price: 0, cfg: s.cfg })).concat([
  { key: "hanfu", hz: "汉服", py: "hànfú", ru: "ханьфу — старинный наряд с широкими рукавами", price: 8,
    cfg: { hairStyle: "bun", shirt: "#F4B6C8", pants: "#F7D9E3", shoes: "#C8302A", extra(g, p, h) {
      const lt = ocm("#FBE3EA"); p.arms.forEach(a => bx(a, 5.5, 6, 5.5, 0, -8.5, 0, lt)); bx(g, 10, 13, 6, 0, 6.5, 0, ocm("#F7D9E3")); bx(g, 8.4, 1.6, 4.6, 0, 13, 0, ocm("#C8302A")); bx(h, 0.7, 0.7, 5, 2.4, 10.5, -1, C("#F2C230")); } } },
  { key: "qipao", hz: "旗袍", py: "qípáo", ru: "ципао — платье с воротником-стойкой", price: 8,
    cfg: { hairStyle: "long", shirtMat: M((x, y) => (((x * 3 + y * 5) % 11) < 2) ? "#F2C230" : P("#C8302A", 0.05)), sleeve: "#C8302A", pants: "#C8302A", shoes: "#222", extra(g, p, h) {
      bx(g, 8.6, 11, 4.6, 0, 6.5, 0, M((x, y) => (((x * 3 + y * 5) % 11) < 2) ? "#F2C230" : P("#C8302A", 0.05))); bx(g, 4, 1.4, 4.6, 0, 23.3, 0, C("#F2C230")); bx(h, 2.2, 2.2, 1, 3.6, 8, 1, C("#F48FB1")); } } },
  { key: "kungfu", hz: "功夫服", py: "gōngfu fú", ru: "костюм кунг-фу", price: 6,
    cfg: { hairStyle: "short", shirt: "#F4F4F0", pants: "#1E1E1E", shoes: "#1E1E1E", extra(g) { bx(g, 8.4, 1.6, 4.4, 0, 12.8, 0, C("#1E1E1E")); for (let i = 0; i < 3; i++) bx(g, 1.4, 0.5, 0.3, 0, 20 - i * 2.4, 2.1, C("#1E1E1E")); } } },
  { key: "tang", hz: "唐装", py: "tángzhuāng", ru: "тан-чжуан — праздничный наряд на Новый год", price: 6,
    cfg: { hairStyle: "short", shirtMat: M((x, y) => (x === 7 || x === 8) && y % 4 === 1 ? "#F2C230" : (x === 7 || x === 8) ? "#8E1A14" : P("#C8302A", 0.06)), sleeve: "#C8302A", pants: "#222", shoes: "#111" } },
  { key: "panda", hz: "熊猫服", py: "xióngmāo fú", ru: "костюм панды с ушками", price: 10,
    cfg: { hairStyle: "short", shirt: "#F4F2EC", sleeve: "#1E1E22", pants: "#1E1E22", shoes: "#1E1E22", extra(g, p, h) {
      const w = ocm("#F4F2EC"), b = C("#1E1E22"); bx(h, 9, 2, 9, 0, 9, 0, w); bx(h, 9, 8, 1, 0, 4.5, -4.6, w); bx(h, 1, 6, 9, -4.6, 5.5, 0, w); bx(h, 1, 6, 9, 4.6, 5.5, 0, w);
      for (const s of [-1, 1]) bx(h, 3, 3, 1.5, s * 3.5, 11, 0, b); bx(g, 3, 3, 1.5, 0, 12, -2.5, w); } } },
  { key: "dragon", hz: "龙服", py: "lóng fú", ru: "костюм дракона: рожки, шипы и хвост", price: 12,
    cfg: { hairStyle: "short", shirt: "#4E8A3A", pants: "#3B6E2C", shoes: "#2a3a1a", extra(g, p, h) {
      const gr = ocm("#4E8A3A"), yl = C("#D9B84A"); bx(h, 9, 2, 9, 0, 9, 0, gr); bx(h, 9, 8, 1, 0, 4.5, -4.6, gr);
      for (const s of [-1, 1]) bx(h, 1.4, 3.5, 1.4, s * 2.6, 11.5, -1, yl);
      for (const yy of [21, 17, 13]) bx(g, 1.2, 2.4, 2, 0, yy, -3, yl); bx(g, 2.5, 2.5, 9, 0, 9, -6, gr); bx(g, 1.4, 1.4, 2, 0, 9, -11, yl); } } },
  { key: "wukong", hz: "孙悟空", py: "Sūn Wùkōng", ru: "Царь обезьян: золотые доспехи, плащ и посох", price: 15,
    cfg: { hairStyle: "short", hair: "#3a2a1a", shirtMat: M((x, y) => (y % 4 === 0 || x % 4 === 0) ? "#B8860B" : P("#F2C230", 0.06)), sleeve: "#C8302A", pants: "#C8302A", shoes: "#1E1E1E", extra(g, p, h) {
      bx(h, 8.8, 1, 8.8, 0, 7, 0, C("#F2C230")); bx(h, 0.5, 0.5, 12, -2, 9, -5, C("#C8302A")); bx(h, 0.5, 0.5, 12, 2, 9, -5, C("#C8302A"));
      bx(g, 9, 17, 0.8, 0, 13, -2.6, ocm("#C8302A")); bx(p.arms[1], 1.2, 38, 1.2, 0, -11, 0, M((x, y) => (y < 3 || y > 12) ? "#F2C230" : P("#B8332A", 0.05))); } } },
  { key: "mulan", hz: "花木兰", py: "Huā Mùlán", ru: "доспехи Мулан — храброй девушки-воина", price: 15,
    cfg: { hairStyle: "bun", shirt: "#B8332A", pants: "#6E1E18", shoes: "#1E1E1E", extra(g, p, h) {
      const sv = M((x, y) => (y % 3 === 0) ? "#7E8890" : P("#B9C2C9", 0.05)); bx(g, 8.8, 7, 4.8, 0, 20, 0, sv); for (const s of [-1, 1]) bx(g, 5, 2, 5, s * 6, 23.5, 0, sv);
      bx(g, 8.8, 4, 4.8, 0, 11, 0, sv); bx(g, 0.8, 1, 10, 5, 11, 2, C("#555")); bx(h, 1.2, 4, 1.2, 0, 11, -3, C("#C8302A")); } } },
  { key: "change", hz: "嫦娥", py: "Cháng'é", ru: "наряд лунной феи с кроликом 兔子 tùzi", price: 15,
    cfg: { hairStyle: "buns2", shirt: "#EAF2FF", pants: "#CFE0F7", shoes: "#9DB8E0", extra(g, p) {
      bx(g, 10, 13, 6, 0, 6.5, 0, ocm("#CFE0F7")); const rb = ocm("#9DB8E0"); bx(g, 14, 1, 1, 0, 16, -3, rb); bx(g, 1, 10, 1, -7, 11, -3, rb); bx(g, 1, 10, 1, 7, 11, -3, rb);
      const r = ocm("#FFFFFF"); bx(p.arms[0], 4, 4, 5, 0, -12, 2.5, r); bx(p.arms[0], 1, 3, 1, -1, -8.5, 3.5, r); bx(p.arms[0], 1, 3, 1, 1, -8.5, 3.5, r); } } },
  { key: "sport", hz: "运动服", py: "yùndòng fú", ru: "костюм лыжника с очками", price: 8,
    cfg: { hairStyle: "long", shirtMat: M((x, y) => (y === 6 || y === 7) ? "#FFFFFF" : P("#2E6FA8", 0.05)), sleeve: "#2E6FA8", pants: "#1E3A6E", shoes: "#F4F4F0", extra(g, p, h) { bx(h, 8.8, 2, 0.6, 0, 7.6, 4.3, C("#F28C28")); bx(h, 8.8, 1.2, 8.8, 0, 7.6, 0, C("#222")); } } },
]);
const ACCS = [
  { key: "", hz: "—", py: "", ru: "без аксессуара", price: 0, build() {} },
  { key: "ears", hz: "猫耳朵", py: "māo ěrduo", ru: "кошачьи ушки", price: 4, build(h) { const c = C("#3a2a2a"), pk = C("#F4A7C3"); bx(h, 9, 1, 1.2, 0, 8.6, 0, c); for (const s of [-1, 1]) { bx(h, 2.6, 3, 1.2, s * 2.6, 10, 0, c); bx(h, 1.4, 1.8, 0.4, s * 2.6, 9.8, 0.7, pk); } } },
  { key: "bow", hz: "蝴蝶结", py: "húdiéjié", ru: "бантик", price: 3, build(h) { const r = C("#E53950"); bx(h, 3, 3, 1, -2, 9.5, 0, r); bx(h, 3, 3, 1, 2, 9.5, 0, r); bx(h, 1.4, 1.4, 1.4, 0, 9.5, 0, C("#B71C3A")); } },
  { key: "crown", hz: "皇冠", py: "huángguān", ru: "корона", price: 6, build(h) { const g = C("#F2C230"); bx(h, 9, 1.6, 9, 0, 8.8, 0, g); for (const [x, z] of [[-3.5, -3.5], [0, -4], [3.5, -3.5], [-4, 0], [4, 0], [-3.5, 3.5], [0, 4], [3.5, 3.5]]) bx(h, 1.4, 2.4, 1.4, x, 10.5, z, g); bx(h, 1.2, 1.2, 0.4, 0, 9, 4.6, C("#E53950")); } },
  { key: "hat", hz: "斗笠", py: "dǒulì", ru: "соломенная шляпа", price: 4, build(h) { const s = M(nz("#D9BE7A", 0.08)); [[16, 0], [12, 1], [8, 2], [4, 3]].forEach(([w, k]) => bx(h, w, 1, w, 0, 9 + k, 0, s)); } },
];
const HAIRS = [{ k: "", ru: "как у наряда" }, { k: "short", ru: "короткая" }, { k: "long", ru: "длинная" }, { k: "bun", ru: "пучок" }, { k: "buns2", ru: "два пучка" }];
const HAIR_COLS = ["", "#1A1A1A", "#3A2A1A", "#6B4423", "#C8A060", "#B5462A"];

const owned = () => (stats.owned = stats.owned || {});
const starBal = () => Math.max(0, (stats.stars || 0) - (stats.spent || 0));
const curOutfit = () => stats.outfit || "b" + skinIdx();
const curAcc = () => stats.acc || "";
const outfitOf = k => OUTFITS.find(o => o.key === k) || OUTFITS[0];
const accOf = k => ACCS.find(a => a.key === k) || ACCS[0];
const hasOutfit = k => !outfitOf(k).price || !!owned()["o:" + k];
const hasAcc = k => !accOf(k).price || !!owned()["a:" + k];
let shopTry = {};          // примерка в магазине: { outfit, acc } — до покупки

function playerCfg(oKey = curOutfit(), aKey = curAcc()) {
  const o = outfitOf(oKey), a = accOf(aKey), cfg = Object.assign({ skin: "#EBC7A4" }, o.cfg);
  if (stats.hair) cfg.hairStyle = stats.hair;
  if (stats.hairCol) cfg.hair = stats.hairCol;
  cfg.extra = (g, p, h) => { if (o.cfg.extra) o.cfg.extra(g, p, h); armorExtra(g, p, h); a.build(h); };
  return cfg;
}
const previewCfg = () => playerCfg(shopTry.outfit || curOutfit(), shopTry.acc !== undefined ? shopTry.acc : curAcc());

// ---------- Магазин (вкладка в окне инвентаря) ----------
let invTab = "inv";
function setInvTab(t) {
  invTab = t; shopTry = {};
  document.querySelectorAll("#invTabs .btn").forEach(b => b.classList.toggle("on", b.dataset.t === t));
  $("chest").classList.toggle("shop", t === "shop");
  if (t === "shop") renderShop(); else renderInv();
  pvBuild();
}
document.querySelectorAll("#invTabs .btn").forEach(b => b.onclick = () => setInvTab(b.dataset.t));
function shopCard(item, kind) {
  const isOwn = kind === "o" ? hasOutfit(item.key) : hasAcc(item.key);
  const worn = kind === "o" ? curOutfit() === item.key : curAcc() === item.key;
  const tried = kind === "o" ? shopTry.outfit === item.key : shopTry.acc === item.key;
  const d = document.createElement("button");
  d.className = "scard" + (worn ? " worn" : "") + (tried ? " tried" : "");
  d.innerHTML = `<b>${item.hz}</b><small>${item.py}</small><i>${item.ru}</i><span class="st">${worn ? "✓ надето" : isOwn ? (item.price ? "есть — надеть" : "бесплатно") : item.price + " ⭐"}</span>`;
  d.onclick = () => {
    if (item.hz !== "—") say(item.hz);
    if (isOwn) {                                       // своё — надеваем сразу
      if (kind === "o") stats.outfit = item.key; else stats.acc = item.key;
      shopTry = {}; $("shopMsg").innerHTML = `Надето: ${item.hz} ${item.py} — ${item.ru}`;
    } else {                                           // чужое — примерка + кнопка «Купить»
      shopTry = kind === "o" ? { outfit: item.key } : { acc: item.key };
      const bal = starBal();
      $("shopMsg").innerHTML = `Примеряешь: <b>${item.hz}</b> ${item.py} — ${item.ru}. ` + (bal >= item.price
        ? `<button class="btn red" id="buyBtn">Купить за ${item.price} ⭐</button>`
        : `Нужно ${item.price} ⭐, у тебя ${bal}. Ещё ${item.price - bal} ⭐ — поговори с жителями и выполни поручения учителя!`);
      const bb = $("buyBtn");
      if (bb) bb.onclick = () => {
        if (starBal() < item.price) return;
        stats.spent = (stats.spent || 0) + item.price; owned()[kind + ":" + item.key] = true;
        if (kind === "o") stats.outfit = item.key; else stats.acc = item.key;
        shopTry = {}; sndGood(); say(item.hz); saveGame(); updateHud();
        $("shopMsg").innerHTML = `🎉 Куплено и надето: ${item.hz} ${item.py}! Осталось ${starBal()} ⭐`;
        renderShop(); pvBuild();
      };
    }
    renderShop(true); pvBuild();
  };
  return d;
}
function renderShop(keepMsg) {
  const so = outfitOf(shopTry.outfit || curOutfit()); $("skinName").innerHTML = `${so.hz} ${so.ru.split(" — ")[0]}`;
  $("shopStars").innerHTML = `⭐ ${starBal()} 星星 xīngxing — звёзды за разговоры с жителями и поручения учителя`;
  if (!keepMsg) $("shopMsg").innerHTML = "Нажми наряд — примеришь. Понравится — купи за звёзды ⭐";
  const og = $("shopOutfits"); og.innerHTML = ""; OUTFITS.forEach(o => og.appendChild(shopCard(o, "o")));
  const ag = $("shopAccs"); ag.innerHTML = ""; ACCS.forEach(a => ag.appendChild(shopCard(a, "a")));
  const hr = $("shopHair"); hr.innerHTML = "";
  HAIRS.forEach(hh => { const b = document.createElement("button"); b.className = "btn chip" + ((stats.hair || "") === hh.k ? " on" : ""); b.textContent = hh.ru; b.onclick = () => { stats.hair = hh.k; renderShop(true); pvBuild(); }; hr.appendChild(b); });
  const hc = $("shopHairCol"); hc.innerHTML = "";
  HAIR_COLS.forEach(c => { const b = document.createElement("button"); b.className = "btn sw" + ((stats.hairCol || "") === c ? " on" : ""); b.style.background = c || "linear-gradient(135deg,#1A1A1A 50%,#C8A060 50%)"; b.title = c ? "цвет волос" : "как у наряда"; b.onclick = () => { stats.hairCol = c; renderShop(true); pvBuild(); }; hc.appendChild(b); });
}

// ---------- Вид со стороны (V или кнопка 👁) и имя над головой ----------
let third = false, pModel = null, walkPh = 0;
const camBack = () => third ? 4 : 0;
function refreshPlayerModel() {
  if (pModel) { scene.remove(pModel.g); pModel.g.traverse(o => o.geometry && o.geometry.dispose()); }
  const h = makeHuman(playerCfg());
  h.g.scale.multiplyScalar(0.9);
  const nm = (typeof profile !== "undefined" && profile && profile.cn) || playerName || "";
  if (nm) label(h.g, nm, h.labelY + 0.3);
  h.base = h.parts.arms.map(a => a.rotation.x);
  h.g.visible = third; scene.add(h.g); pModel = h;
}
function setThird(on) {
  third = on; if (!pModel || on) refreshPlayerModel(); pModel.g.visible = on;
  $("viewBtn").textContent = on ? "👤" : "👁";
  toast(on ? "Вид со стороны 👁 — ты видишь себя. V — обратно" : "Вид из глаз");
}
$("viewBtn").onclick = () => started && setThird(!third);
function updatePlayerModel(dt) {
  if (!third || !pModel) return;
  const g = pModel.g; g.position.copy(player.pos); g.rotation.y = player.yaw + Math.PI;
  const sp = Math.hypot(player.vel.x, player.vel.z), k = Math.min(1, sp / 3);
  walkPh += dt * (4 + sp * 1.5) * (sp > 0.3 ? 1 : 0);
  const sw = Math.sin(walkPh) * 0.7 * k;
  pModel.parts.legs[0].rotation.x = sw; pModel.parts.legs[1].rotation.x = -sw;
  pModel.parts.arms[0].rotation.x = pModel.base[0] - sw; pModel.parts.arms[1].rotation.x = pModel.base[1] + sw;
}
// камера за спиной: отъезжает назад, но не залезает в стены
const _fw = new T.Vector3();
function thirdCam() {
  _fw.set(-Math.sin(player.yaw) * Math.cos(player.pitch), Math.sin(player.pitch), -Math.cos(player.yaw) * Math.cos(player.pitch));
  const ex = camera.position.x, ey = camera.position.y + 0.25, ez = camera.position.z;
  let d = 0.3;
  for (; d <= 4; d += 0.2) { if (SOLID[get(Math.floor(ex - _fw.x * d), Math.floor(ey - _fw.y * d), Math.floor(ez - _fw.z * d))]) break; }
  d = Math.max(0.3, d - 0.4);
  camera.position.set(ex - _fw.x * d, ey - _fw.y * d, ez - _fw.z * d);
}
document.addEventListener("DOMContentLoaded", refreshPlayerModel);   // после boot(): профиль и сохранение уже загружены
