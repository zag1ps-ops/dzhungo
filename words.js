// Словарь игры. Источник: учебник YCT Standard Course 1, уроки 1–3 (раздел Let's learn).
// Чтобы добавить новый урок — допишите слова с нужным номером lesson.
const WORDS = [
  // Урок 1. 你好！
  { hz: "你",   py: "nǐ",       ru: "ты",               lesson: 1 },
  { hz: "好",   py: "hǎo",      ru: "хороший",          lesson: 1 },
  { hz: "你好", py: "nǐ hǎo",   ru: "привет",           lesson: 1 },
  { hz: "老师", py: "lǎoshī",   ru: "учитель",          lesson: 1 },
  { hz: "再见", py: "zàijiàn",  ru: "пока",             lesson: 1 },

  // Урок 2. 你叫什么？
  { hz: "我",   py: "wǒ",       ru: "я",                lesson: 2 },
  { hz: "叫",   py: "jiào",     ru: "звать",            lesson: 2 },
  { hz: "什么", py: "shénme",   ru: "что",              lesson: 2 },
  { hz: "认识", py: "rènshi",   ru: "знать (знаком)",   lesson: 2 },
  { hz: "很",   py: "hěn",      ru: "очень",            lesson: 2 },
  { hz: "高兴", py: "gāoxìng",  ru: "рад",              lesson: 2 },
  { hz: "她",   py: "tā",       ru: "она",              lesson: 2 },
  { hz: "吗",   py: "ma",       ru: "(частица вопроса)", lesson: 2 },
  { hz: "不",   py: "bù",       ru: "не, нет",          lesson: 2 },

  // Урок 3. 他是谁？
  { hz: "他",     py: "tā",          ru: "он",          lesson: 3 },
  { hz: "是",     py: "shì",         ru: "быть, это",   lesson: 3 },
  { hz: "谁",     py: "shéi",        ru: "кто",         lesson: 3 },
  { hz: "哪",     py: "nǎ",          ru: "какой (из)",  lesson: 3 },
  { hz: "国",     py: "guó",         ru: "страна",      lesson: 3 },
  { hz: "人",     py: "rén",         ru: "человек",     lesson: 3 },
  { hz: "中国",   py: "Zhōngguó",    ru: "Китай",       lesson: 3 },
  { hz: "中国人", py: "Zhōngguó rén", ru: "китаец",     lesson: 3 },
];

// Ключевые фразы уроков — для заданий «собери фразу» и для боя с боссом.
const PHRASES = [
  { hz: "你好！",       py: "Nǐ hǎo!",            ru: "Привет!",               lesson: 1 },
  { hz: "再见！",       py: "Zàijiàn!",           ru: "Пока!",                 lesson: 1 },
  { hz: "老师好！",     py: "Lǎoshī hǎo!",        ru: "Здравствуйте, учитель!", lesson: 1 },
  { hz: "你叫什么？",   py: "Nǐ jiào shénme?",    ru: "Как тебя зовут?",       lesson: 2 },
  { hz: "你认识她吗？", py: "Nǐ rènshi tā ma?",   ru: "Ты знаешь её?",         lesson: 2 },
  { hz: "很高兴",       py: "hěn gāoxìng",        ru: "очень рад",             lesson: 2 },
  { hz: "他是谁？",     py: "Tā shì shéi?",       ru: "Кто он?",               lesson: 3 },
  { hz: "他是中国人。", py: "Tā shì Zhōngguó rén.", ru: "Он китаец.",          lesson: 3 },
];

// ---------- Слова и фразы от учителя (листы «Новые слова» и «Фразы для диалогов» в Google Таблице) ----------
// Приходят от скрипта таблицы вместе с прогрессом; хранятся на устройстве, чтобы были сразу при запуске.
// Урок 4, 5, … — новые уроки (номера без пропусков). Урок 1–3 — дополнительные слова: спрашиваются, но не закрывают уже открытое.
const EXTRA_KEY = "dzhungo_extra";
const BASE_LESSONS = Math.max(...WORDS.map(w => w.lesson));
let EXTRA_BONUS = [], DIALOGS = [];
const TONE_MARKS = { a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", "ü": "ǖǘǚǜ" };
function toneSyllable(syl) {                       // hao3 → hǎo, lv4 → lǜ, ma5 → ma
  const m = /^([a-zü:]+)([1-5])$/i.exec(syl); if (!m) return syl;
  const base = m[1].replace(/u:|v/gi, "ü"), t = +m[2]; if (t === 5) return base;
  const low = base.toLowerCase();
  let i = low.search(/[ae]/); if (i < 0) i = low.indexOf("ou");
  if (i < 0) for (let k = low.length - 1; k >= 0; k--) if ("aeiouü".includes(low[k])) { i = k; break; }
  if (i < 0) return base;
  const mark = TONE_MARKS[low[i]][t - 1];
  return base.slice(0, i) + (base[i] === low[i] ? mark : mark.toUpperCase()) + base.slice(i + 1);
}
const toPinyin = s => s.replace(/[a-zü:v]+[1-5]/gi, toneSyllable);
const cleanText = (s, n) => String(s == null ? "" : s).replace(/[<>&"`\\]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const HANZI_OK = /^[\u3400-\u9fff\uf900-\ufaff，。！？、：；“”…·!?.,:; ]+$/;
function useExtra(x) {                              // заменить прежние слова учителя новыми; вернуть, сколько всего
  for (const A of [WORDS, PHRASES]) for (let i = A.length - 1; i >= 0; i--) if (A[i].ex) A.splice(i, 1);
  EXTRA_BONUS = []; DIALOGS = [];
  if (!x || typeof x !== "object") return 0;
  const ws = (Array.isArray(x.w) ? x.w : []).slice(0, 300).filter(Array.isArray)
    .map(r => ({ hz: cleanText(r[0], 12), py: toPinyin(cleanText(r[1], 40)), ru: cleanText(r[2], 40), n: parseInt(r[3], 10) || 0 }))
    .filter(r => HANZI_OK.test(r.hz) && r.py && r.ru);
  const ds = (Array.isArray(x.d) ? x.d : []).slice(0, 100).filter(Array.isArray)
    .map(r => ({ q: cleanText(r[0], 30), qpy: toPinyin(cleanText(r[1], 60)), a: cleanText(r[2], 30), apy: toPinyin(cleanText(r[3], 60)), ru: cleanText(r[4], 50), n: parseInt(r[5], 10) || 0 }))
    .filter(r => HANZI_OK.test(r.q) && HANZI_OK.test(r.a) && r.apy && r.ru);
  const nums = [...new Set(ws.concat(ds).map(r => r.n).filter(n => n > BASE_LESSONS))].sort((a, b) => a - b);
  const lessonOf = n => n >= 1 && n <= BASE_LESSONS ? n : BASE_LESSONS + 1 + Math.max(0, nums.indexOf(n));   // без номера — следующий урок
  const seen = new Set(WORDS.map(w => w.hz)), seenPh = new Set(PHRASES.map(p => p.hz));
  for (const r of ws) {
    if (seen.has(r.hz)) continue; seen.add(r.hz);
    const w = { hz: r.hz, py: r.py, ru: r.ru, lesson: lessonOf(r.n), ex: true };
    if (w.lesson <= BASE_LESSONS) { w.bonus = true; EXTRA_BONUS.push(w); } else WORDS.push(w);
  }
  for (const r of ds) {
    const lesson = lessonOf(r.n), a = { hz: r.a, py: r.apy, ru: r.ru, lesson, ex: true };
    DIALOGS.push({ q: { hz: r.q, py: r.qpy }, a, lesson });
    if (!seenPh.has(a.hz)) { seenPh.add(a.hz); PHRASES.push(a); }
  }
  return EXTRA_BONUS.length + WORDS.filter(w => w.ex).length + DIALOGS.length;
}
try { useExtra(JSON.parse(localStorage.getItem(EXTRA_KEY) || "null")); } catch (e) { useExtra(null); }

// Пары, которые звучат одинаково: в заданиях «услышь и выбери» их нельзя ставить рядом.
const SAME_SOUND = [["他", "她"]];

// ---------- Числа 0–300 ----------
const DIGITS = [
  { hz: "零", py: "líng" }, { hz: "一", py: "yī" }, { hz: "二", py: "èr" },
  { hz: "三", py: "sān" },  { hz: "四", py: "sì" }, { hz: "五", py: "wǔ" },
  { hz: "六", py: "liù" },  { hz: "七", py: "qī" }, { hz: "八", py: "bā" },
  { hz: "九", py: "jiǔ" },
];
const SHI = { hz: "十", py: "shí" };
const BAI = { hz: "百", py: "bǎi" };

// Возвращает { hz, py, n } для числа от 0 до 300.
// 11 = 十一, 20 = 二十, 101 = 一百零一, 110 = 一百一十, 200 = 二百.
function chineseNumber(n) {
  if (!Number.isInteger(n) || n < 0 || n > 300) throw new Error("Число вне 0–300: " + n);
  if (n === 0) return { n, hz: DIGITS[0].hz, py: DIGITS[0].py };
  const parts = [];
  const hundreds = Math.floor(n / 100);
  const tens = Math.floor((n % 100) / 10);
  const ones = n % 10;

  if (hundreds) parts.push(DIGITS[hundreds], BAI);
  if (tens) {
    // «десять» без «один» только для 10–19; после сотни — 一十 (110 = 一百一十)
    if (tens > 1 || hundreds) parts.push(DIGITS[tens]);
    parts.push(SHI);
  } else if (hundreds && ones) {
    parts.push(DIGITS[0]); // ноль в середине: 105 = 一百零五
  }
  if (ones) parts.push(DIGITS[ones]);

  return { n, hz: parts.map(p => p.hz).join(""), py: parts.map(p => p.py).join(" ") };
}

if (typeof module !== "undefined") module.exports = { WORDS, PHRASES, SAME_SOUND, chineseNumber };
