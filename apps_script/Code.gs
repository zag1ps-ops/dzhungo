/**
 * Джунго 中国 — приём результатов в Google Таблицу учителя.
 * Ставится в таблицу учителя: Расширения → Apps Script → вставить этот файл → Развернуть как веб-приложение.
 * Подробно: ИНСТРУКЦИЯ.md рядом с этим файлом.
 *
 * Безопасность:
 *  - пишет в таблицу только этот скрипт; ученики таблицу не видят;
 *  - принимает данные только с верным кодом класса (код хранится ТОЛЬКО здесь, не в игре);
 *  - пароль-картинки хранится в виде хеша; 5 неверных попыток подряд — пауза 10 минут;
 *  - ребёнок получает обратно только свой прогресс; никаких сообщений между учениками нет.
 */

// ===================== НАСТРОЙКИ (заполняет учитель) =====================
const CLASS_CODES = ["ВПИШИТЕ_КОД_КЛАССА"];   // например: ["Панда 2"]. Можно несколько классов через запятую.
const ONLY_LIST = false;     // true — входить могут только дети, чьи имена учитель вписал на лист «Ученики»
const MAX_STUDENTS = 40;     // защита от лишних записей: не больше стольких учеников в одном классе
// =========================================================================

const GREEN_HEAD = "Зелёный свет до урока (впишите число: 3 = уроки 1–3 пройдены)";
const SH = { students: "Ученики", report: "Отчёт", words: "Слова", log: "Журнал", saves: "Сохранения", newWords: "Новые слова", dialogs: "Фразы для диалогов" };
const NEW_WORDS_HEAD = ["Иероглифы", "Пиньинь (можно цифрами: ni3 hao3)", "Перевод", "Урок (4, 5, …)"];
const DIALOGS_HEAD = ["Житель говорит (иероглифы)", "Пиньинь", "Ответ ребёнка (иероглифы)", "Пиньинь ответа", "Перевод ответа", "Урок (4, 5, …)"];
const CHUNK = 45000, MAX_CHUNKS = 8;
const NAME_RE = /^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё -]{0,19}$/;

function doGet() { return ContentService.createTextOutput("Джунго: скрипт работает ✓"); }

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, err: "bad" }); }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    return out(handle(req));
  } catch (x) {
    return out({ ok: false, err: "bad" });
  } finally {
    try { lock.releaseLock(); } catch (x) { /* не был взят */ }
  }
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ---------- проверки ----------
const normCode = s => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/,/g, ".").replace(/\s+/g, " ").trim();
const normName = s => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
const niceName = s => { s = String(s).replace(/\s+/g, " ").trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
function cell(s, n) {                      // текст в ячейку: обрезать и не дать стать формулой
  s = String(s == null ? "" : s).slice(0, n || 60);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
const num = (v, max) => { const n = Math.floor(Number(v)); return isFinite(n) && n >= 0 ? Math.min(n, max || 1e7) : 0; };
function hashPass(cls, name, pass) {
  const props = PropertiesService.getScriptProperties();
  let salt = props.getProperty("SALT");
  if (!salt) { salt = Utilities.getUuid(); props.setProperty("SALT", salt); }
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + "|" + cls + "|" + name + "|" + pass, Utilities.Charset.UTF_8);
  return "h:" + raw.map(b => ((b + 256) % 256).toString(16).padStart(2, "0")).join("");   // «h:» — чтобы таблица не приняла хеш за число
}

function handle(req) {
  if (!req || typeof req !== "object") return { ok: false, err: "bad" };
  const cls = CLASS_CODES.find(c => normCode(c) === normCode(req.code));
  if (!cls || normCode(cls) === normCode("ВПИШИТЕ_КОД_КЛАССА")) return { ok: false, err: "code" };
  const name = String(req.name || "").trim();
  if (!NAME_RE.test(name)) return { ok: false, err: "bad" };
  if (!/^[0-8]{3}$/.test(String(req.pass || ""))) return { ok: false, err: "bad" };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const st = sheet(ss, SH.students, ["Класс", "Имя", "Китайское имя", "Пиньинь", "Страна", "Пароль (хеш) — сотрите, чтобы сбросить", "Первый вход", "Последний раз", GREEN_HEAD]);
  if (st.getRange(1, 9).getValue() !== GREEN_HEAD) st.getRange(1, 9).setValue(GREEN_HEAD).setFontWeight("bold").setBackground("#CDEBC0");   // столбец появится и в старой таблице
  const rows = st.getDataRange().getValues();
  let r = -1;
  for (let i = 1; i < rows.length; i++) if (normCode(rows[i][0]) === normCode(cls) && normName(rows[i][1]) === normName(name)) { r = i; break; }

  const cache = CacheService.getScriptCache(), failKey = "fail|" + normCode(cls) + "|" + normName(name);
  const fails = Number(cache.get(failKey) || 0);
  if (fails >= 5) return { ok: false, err: "locked" };
  const h = hashPass(normCode(cls), normName(name), req.pass);
  const now = new Date();
  let isNew = false;

  if (r < 0) {
    if (ONLY_LIST) return { ok: false, err: "name" };
    const count = rows.filter((x, i) => i > 0 && normCode(x[0]) === normCode(cls)).length;
    if (count >= MAX_STUDENTS) return { ok: false, err: "full" };
    st.appendRow([cell(cls), cell(niceName(name), 20), "", "", "", h, now, now]);
    r = st.getLastRow() - 1; isNew = true;
    rows[r] = [cls, niceName(name), "", "", "", h, now, now];
  } else if (!rows[r][5]) {                  // учитель стёр пароль — ребёнок задаёт новый
    st.getRange(r + 1, 6).setValue(h); rows[r][5] = h; isNew = true;
  } else if (rows[r][5] !== h) {
    cache.put(failKey, String(fails + 1), 600);
    return { ok: false, err: "pass" };
  }
  cache.remove(failKey);
  st.getRange(r + 1, 8).setValue(now);
  const who = { cls, name: String(rows[r][1]), row: r + 1 };

  if (req.profile && typeof req.profile === "object") {
    const p = req.profile, c = { ru: "Россия", by: "Беларусь", cn: "Китай" }[p.country] || "";
    if (p.cn) st.getRange(r + 1, 3, 1, 3).setValues([[cell(p.cn, 8), cell(p.cnPy, 30), c]]);
    rows[r][2] = p.cn || rows[r][2]; rows[r][3] = p.cnPy || rows[r][3]; rows[r][4] = c || rows[r][4];
  }
  const green = num(rows[r][8], 99);       // «зелёный свет»: уроки 1..green учитель засчитал — вопросы по ним не задаются
  const profile = { name: who.name, cn: String(rows[r][2] || ""), cnPy: String(rows[r][3] || ""),
    country: { "Россия": "ru", "Беларусь": "by", "Китай": "cn" }[rows[r][4]] || "" };

  const extra = readExtra(ss);              // слова и фразы, которые учитель вписал на листы «Новые слова» и «Фразы для диалогов»
  if (req.a === "login") return { ok: true, isNew, profile, green, extra, save: readSave(ss, who) };
  if (req.a === "profile") return { ok: true, green, extra };
  if (req.a === "save") {
    const save = String(req.save || "");
    if (save.length > CHUNK * MAX_CHUNKS || !/^[jz]:/.test(save)) return { ok: false, err: "bad" };
    writeSave(ss, who, save);
    if (req.sum && typeof req.sum === "object") { writeReport(ss, who, profile, req.sum); writeWords(ss, who, req.sum); writeLog(ss, who, req.sum); }
    return { ok: true, green, extra };
  }
  return { ok: false, err: "bad" };
}

// ---------- слова и фразы от учителя ----------
// Только чтение: ученики эти листы не видят и не меняют. Игра сама проверяет и очищает текст.
function readExtra(ss) {
  const rows = (title, head, n, max) => {
    const s = sheet(ss, title, head), last = s.getLastRow();
    if (last < 2) return [];
    return s.getRange(2, 1, Math.min(last - 1, max), n).getDisplayValues()
      .filter(r => String(r[0]).trim()).map(r => r.map(v => String(v).trim().slice(0, 80)));
  };
  return { w: rows(SH.newWords, NEW_WORDS_HEAD, 4, 300), d: rows(SH.dialogs, DIALOGS_HEAD, 6, 100) };
}

// ---------- листы ----------
function sheet(ss, title, header) {
  let s = ss.getSheetByName(title);
  if (!s) {
    s = ss.insertSheet(title);
    if (header) { s.appendRow(header); s.getRange(1, 1, 1, header.length).setFontWeight("bold").setBackground("#F4E3B5"); s.setFrozenRows(1); }
    if (title === SH.saves) s.hideSheet();
  }
  return s;
}
const keyOf = who => normCode(who.cls) + "|" + normName(who.name);
function findRow(s, key, col) {
  const v = s.getRange(1, col || 1, Math.max(1, s.getLastRow()), 1).getValues();
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === key) return i + 1;
  return -1;
}
function readSave(ss, who) {
  const s = ss.getSheetByName(SH.saves); if (!s) return "";
  const r = findRow(s, keyOf(who)); if (r < 0) return "";
  return s.getRange(r, 3, 1, MAX_CHUNKS).getValues()[0].join("");
}
function writeSave(ss, who, save) {
  const s = sheet(ss, SH.saves, ["Ключ", "Обновлено"].concat(Array.from({ length: MAX_CHUNKS }, (_, i) => "часть " + (i + 1))));
  let r = findRow(s, keyOf(who)); if (r < 0) { s.appendRow([keyOf(who)]); r = s.getLastRow(); }
  const parts = []; for (let i = 0; i < MAX_CHUNKS; i++) parts.push(save.slice(i * CHUNK, (i + 1) * CHUNK));
  s.getRange(r, 2, 1, MAX_CHUNKS + 1).setNumberFormat("@").setValues([[new Date().toISOString()].concat(parts)]);
}

const REPORT_HEAD = ["Класс", "Ученик", "中文名", "Страна", "Последний раз", "Минут всего", "Уроков выучено", "Знает слов ★★", "Выучено ★★★", "Верных", "Ошибок", "% верных", "Повторить (слабые слова)", "Питомцы", "Знакомые", "Поручения", "Разговоры", "Звёзды ⭐"];
function writeReport(ss, who, profile, sum) {
  const s = sheet(ss, SH.report, REPORT_HEAD);
  const v = s.getDataRange().getValues();
  let r = -1; for (let i = 1; i < v.length; i++) if (normCode(v[i][0]) === normCode(who.cls) && normName(v[i][1]) === normName(who.name)) { r = i + 1; break; }
  if (r < 0) { s.appendRow([cell(who.cls), cell(who.name, 20)]); r = s.getLastRow(); }
  const right = num(sum.right), wrong = num(sum.wrong), total = num(sum.total, 500);
  const weak = Array.isArray(sum.weak) ? sum.weak.slice(0, 6).map(x => cell(x, 30)).join(", ") : "";
  const pets = Array.isArray(sum.pets) ? sum.pets.slice(0, 20).map(x => cell(x, 6)).join(" ") : "";
  const c = { ru: "Россия", by: "Беларусь", cn: "Китай" }[profile.country] || "";
  s.getRange(r, 3, 1, REPORT_HEAD.length - 2).setValues([[
    cell(profile.cn, 8), c, new Date(), num(sum.min), num(sum.lessons, 20) + " из " + (num(sum.maxLesson, 20) || 3), num(sum.know, 500) + " из " + total, num(sum.learned, 500) + " из " + total,
    right, wrong, right + wrong ? Math.round(right * 100 / (right + wrong)) + "%" : "—", weak, pets,
    num(sum.met, 50) + " из " + num(sum.metTotal, 50), num(sum.quests), num(sum.talks), num(sum.stars)]]);
  s.getRange(r, 5).setNumberFormat("dd.MM HH:mm");
}

function writeWords(ss, who, sum) {
  if (!sum.words || typeof sum.words !== "object") return;
  const s = sheet(ss, SH.words, ["Иероглиф", "Пиньинь", "Перевод", "Урок", "Класс: ошибок"]);
  // строки-слова из словаря игры (добавляем новые)
  const dict = Array.isArray(sum.dict) ? sum.dict.slice(0, 300) : [];
  let col1 = s.getRange(1, 1, Math.max(1, s.getLastRow()), 1).getValues().map(x => String(x[0]));
  const add = dict.filter(d => Array.isArray(d) && d[0] && !col1.includes(String(d[0]))).map(d => [cell(d[0], 10), cell(d[1], 30), cell(d[2], 40), num(d[3], 20) || "бонус"]);
  if (add.length) { s.getRange(s.getLastRow() + 1, 1, add.length, 4).setValues(add); col1 = s.getRange(1, 1, s.getLastRow(), 1).getValues().map(x => String(x[0])); }
  // столбец ученика
  const head = s.getRange(1, 1, 1, Math.max(5, s.getLastColumn())).getValues()[0].map(String);
  const label = (CLASS_CODES.length > 1 ? who.cls + " · " : "") + who.name;
  let c = head.indexOf(label) + 1;
  if (c < 1) { c = head.length + 1; s.getRange(1, c).setValue(cell(label, 40)).setFontWeight("bold").setBackground("#F4E3B5"); }
  const n = col1.length - 1; if (n < 1) return;
  const vals = [], bg = [];
  for (let i = 1; i <= n; i++) {
    const w = sum.words[col1[i]];
    if (!Array.isArray(w)) { vals.push([""]); bg.push([null]); continue; }
    const r = num(w[0]), x = num(w[1]), stage = num(w[2], 3);
    vals.push([`✓${r} ✗${x}`]);
    bg.push([x > r ? "#F6C1BB" : stage >= 3 ? "#9FD49A" : stage >= 2 ? "#CDEBC3" : "#FFF2B3"]);
  }
  s.getRange(2, c, n, 1).setValues(vals).setBackgrounds(bg);
  // «Класс: ошибок» — сумма ошибок по всем ученикам (что повторить со всем классом)
  const all = s.getRange(2, 6, n, Math.max(1, s.getLastColumn() - 5)).getValues();
  s.getRange(2, 5, n, 1).setValues(all.map(row => [row.reduce((a, v) => { const m = /✗(\d+)/.exec(String(v)); return a + (m ? Number(m[1]) : 0); }, 0)]));
}

function writeLog(ss, who, sum) {
  const t = sum.today; if (!t || typeof t !== "object" || !/^\d{4}-\d\d-\d\d$/.test(String(t.d))) return;
  const s = sheet(ss, SH.log, ["Дата", "Класс", "Ученик", "Верно", "Ошибок", "Минут"]);
  const last = s.getLastRow(), from = Math.max(2, last - 300);
  let r = -1;
  if (last >= 2) {
    const v = s.getRange(from, 1, last - from + 1, 3).getDisplayValues();
    for (let i = v.length - 1; i >= 0; i--) if (v[i][0] === t.d && normCode(v[i][1]) === normCode(who.cls) && normName(v[i][2]) === normName(who.name)) { r = from + i; break; }
  }
  const row = ["'" + t.d, cell(who.cls), cell(who.name, 20), num(t.r), num(t.w), Math.round(num(t.s, 86400) / 60)];   // «'» — дата остаётся текстом
  if (r < 0) s.appendRow(row); else s.getRange(r, 1, 1, 6).setValues([row]);
}
