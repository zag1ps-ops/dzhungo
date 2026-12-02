// Жители Джунго: учитель и знаменитости из кубиков.
// Зависит от: models.js (makeHuman, M, nz, C, bx). Подключается ДО game.js.
// Жители говорят только простые фразы из учебника о себе. Имена — для атмосферы, в заданиях не спрашиваются.
"use strict";

// g: "m" — он 他, "f" — она 她. at: [x, z] — где стоит (точное место найдётся рядом на ровной земле).
const PEOPLE = [
  { id: "laoshi", hz: "老师", py: "lǎoshī", ru: "учитель — даёт поручения", g: "f", at: [53, 84], teacher: true,
    cfg: { hairStyle: "bun", shirt: "#6B4FA0", pants: "#3A2E55", shoes: "#2A2033",
      extra(g, p) { p.arms[0].rotation.x = -0.9; bx(p.arms[0], 5, 6, 1.4, 0, -11, 3, C("#C8302A")); bx(p.arms[0], 4.4, 5.4, 1.6, 0.2, -11, 3, C("#F4EBD8")); } } },

  { id: "chenglong", hz: "成龙", py: "Chéng Lóng", ru: "Джеки Чан — актёр, кунг-фу", g: "m", at: [41, 49],
    cfg: { hairStyle: "short", shirt: "#1E1E22", pants: "#1E1E22", shoes: "#111111",
      extra(g) { for (let i = 0; i < 3; i++) bx(g, 1.4, 0.6, 0.3, 0, 21 - i * 2.6, 2.1, C("#F2E6D8")); } } },
  { id: "lilianjie", hz: "李连杰", py: "Lǐ Liánjié", ru: "Джет Ли — актёр, ушу", g: "m", at: [56, 49],
    cfg: { hairStyle: "short", shirt: "#F4F4F0", pants: "#1E1E1E", shoes: "#1E1E1E",
      extra(g) { bx(g, 8.4, 1.6, 4.4, 0, 12.8, 0, C("#1E1E1E")); } } },
  { id: "liuyifei", hz: "刘亦菲", py: "Liú Yìfēi", ru: "Лю Ифэй — актриса, сыграла Мулан", g: "f", at: [44, 53],
    cfg: { hairStyle: "long", shirt: "#F2E6D8", pants: "#C8302A", shoes: "#8E1A14", dress: "#C8302A" } },
  { id: "guailing", hz: "谷爱凌", py: "Gǔ Àilíng", ru: "Гу Айлин — олимпийская чемпионка (лыжи)", g: "f", at: [61, 53],
    cfg: { hairStyle: "long", hair: "#3A2A1A", shirt: "#2E6FA8", pants: "#1E3A6E", shoes: "#F4F4F0",
      extra(g, p, h) { bx(g, 8.4, 1.4, 4.4, 0, 19, 0, C("#FFFFFF")); bx(h, 8.8, 2, 0.6, 0, 7.6, 4.3, C("#F28C28")); bx(h, 8.8, 1.2, 8.8, 0, 7.6, 0, C("#222222")); } } },
  { id: "yaoming", hz: "姚明", py: "Yáo Míng", ru: "Яо Мин — баскетболист-великан", g: "m", at: [50, 38], scale: 1.35,
    cfg: { hairStyle: "short", shirt: "#C8302A", pants: "#C8302A", shoes: "#F4F4F0",
      extra(g, p) { bx(g, 3, 3, 0.3, 0, 19, 2.1, C("#F2C230")); p.arms[1].rotation.x = -0.5; bx(p.arms[1], 6, 6, 6, 0, -14, 1, M(nz("#E07A2A", 0.1))); } } },

  { id: "sunwukong", hz: "孙悟空", py: "Sūn Wùkōng", ru: "Сунь Укун — Царь обезьян из сказки", g: "m", at: [84, 44],
    cfg: { hairStyle: "monkey", hair: "#B07A35", shirt: "#F2C230", sleeve: "#C8302A", pants: "#C8302A", shoes: "#1E1E1E",
      extra(g, p, h) { bx(h, 8.8, 1, 8.8, 0, 7, 0, C("#F2C230")); p.arms[1].rotation.x = -0.3; bx(p.arms[1], 1.2, 38, 1.2, 0, -11, 0, C("#C8302A")); } } },
  { id: "mulan", hz: "花木兰", py: "Huā Mùlán", ru: "Мулан — храбрая девушка-воин из легенды", g: "f", at: [82, 24],
    cfg: { hairStyle: "bun", shirt: "#B8332A", pants: "#6E1E18", shoes: "#1E1E1E",
      extra(g, p, h) { const sv = M(nz("#B9C2C9", 0.08)); bx(g, 8.8, 7, 4.8, 0, 20, 0, sv); for (const s of [-1, 1]) bx(g, 5, 2, 5, s * 6, 23.5, 0, sv); bx(h, 1.2, 4, 1.2, 0, 11, -3, C("#C8302A")); } } },

  { id: "nezha", hz: "哪吒", py: "Nézhā", ru: "Нэчжа — мальчик-герой из легенды", g: "m", at: [18, 51], r: 2, scale: 0.85,
    cfg: { hairStyle: "buns2", shirt: "#C8302A", pants: "#F2E6D8", shoes: "#C8302A",
      extra(g) { bx(g, 10, 1.6, 6, 0, 22.5, 0, C("#F2C230")); bx(g, 14, 1, 1, 0, 16, -3, C("#E85A7A")); } } },
  { id: "change", hz: "嫦娥", py: "Cháng'é", ru: "Чанъэ — лунная фея (с кроликом 兔子 tùzi)", g: "f", at: [10, 53], r: 2,
    cfg: { hairStyle: "buns2", shirt: "#EAF2FF", pants: "#CFE0F7", shoes: "#9DB8E0",
      extra(g, p) { bx(g, 10, 13, 6, 0, 6.5, 0, M(nz("#CFE0F7", 0.05))); p.arms[0].rotation.x = -0.9; const r = C("#FFFFFF"); bx(p.arms[0], 4, 4, 5, 0, -12, 2.5, r); bx(p.arms[0], 1, 3, 1, -1, -8.5, 3.5, r); bx(p.arms[0], 1, 3, 1, 1, -8.5, 3.5, r); } } },
];

function makePerson(def) {
  const h = makeHuman(Object.assign({ skin: "#EBC7A4", scale: def.scale || 1 }, def.cfg));
  label(h.g, def.hz, h.labelY + 0.2);
  return h;
}
