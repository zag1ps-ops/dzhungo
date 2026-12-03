// Этап 2: кто играет (ученик / гость), пароль из картинок, китайское имя, синхронизация с таблицей учителя.
// Подключается ПОСЛЕ game.js и talk.js. Безопасность: игра одиночная, никакого общения между людьми;
// в таблицу пишет только скрипт учителя и только с верным кодом класса; ребёнок получает только свой прогресс.
"use strict";

const PROFILE_KEY = "dzhungo_profile", ACC_KEY = "dzhungo_accounts", LASTCODE_KEY = "dzhungo_lastcode";
const PICS = [["🐱", "猫"], ["🐶", "狗"], ["🐑", "羊"], ["🐼", "熊猫"], ["🐉", "龙"], ["🐟", "鱼"], ["🍎", "苹果"], ["🎋", "竹子"], ["🥟", "包子"]];
const COUNTRY_BTNS = [["ru", "俄罗斯", "Éluósī", "Россия"], ["by", "白俄罗斯", "Bái'éluósī", "Беларусь"], ["cn", "中国", "Zhōngguó", "Китай"]];
const normCode = s => s.toLowerCase().replace(/ё/g, "е").replace(/,/g, ".").replace(/\s+/g, " ").trim();
const normName = s => s.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
const niceName = s => { s = s.replace(/\s+/g, " ").trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
const plural = (n, one, few, many) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? many : k === 1 ? one : k >= 2 && k <= 4 ? few : many; };
const NAME_RE = /^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё -]{0,19}$/;

let profile = null;
try { profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null"); } catch (e) { profile = null; }
function profileOwner() { return profile && profile.type === "student" ? normCode(profile.code) + "|" + normName(profile.name) : ""; }
function curSaveKey() { const o = profileOwner(); return o ? SAVE_KEY + ":" + o : SAVE_KEY; }
const isStudent = () => !!(profile && profile.type === "student");

// ---------- связь с таблицей учителя ----------
async function api(body) {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(SHEET_URL, { method: "POST", body: JSON.stringify(body), signal: ctl.signal });   // text/plain — без лишних запросов CORS
    return await r.json();
  } finally { clearTimeout(tm); }
}
async function pack(str) {
  if (!window.CompressionStream) return "j:" + str;
  const buf = await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
  return "z:" + toB64(new Uint8Array(buf));
}
async function unpack(s) {
  if (!s) return null;
  if (s.startsWith("j:")) return s.slice(2);
  return await new Response(new Blob([fromB64(s.slice(2))]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}
const ERR_TEXT = {
  code: "Неверный код класса. Спроси у учителя.",
  name: "Такого имени нет в списке класса. Напиши имя так, как его записал учитель.",
  pass: "Не те картинки. Попробуй ещё раз!",
  locked: "Слишком много попыток. Подожди 10 минут или попроси учителя сбросить пароль.",
  full: "В классе уже много учеников. Спроси учителя.",
  bad: "Что-то не так с данными. Попробуй ещё раз.",
};

function summary() {
  const words = {};
  ALL_WORDS.forEach(w => { const r = stats.right[w.hz] || 0, x = stats.wrong[w.hz] || 0; if (r || x) words[w.hz] = [r, x, wordStage(w)]; });
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  return {
    lessons: learnedReal(), maxLesson: MAX_LESSON, green: greenTo(), stars: stats.stars || 0, right: sum(stats.right), wrong: sum(stats.wrong),
    know: WORDS.filter(w => wordStage(w) >= 2).length, learned: WORDS.filter(w => wordStage(w) === 3).length, total: WORDS.length,
    weak: weakWords().map(w => `${w.hz} ${w.py}`), pets: animals.filter(a => a.tamed && !a.born).map(a => a.word.hz), born: stats.born || 0,
    met: Object.keys(stats.met || {}).length, metTotal: PEOPLE.length, quests: stats.quests || 0, talks: stats.talks || 0,
    min: Math.round((stats.sec || 0) / 60), today: stats.today, words,
    dict: ALL_WORDS.map(w => [w.hz, w.py, w.ru, w.lesson || 0]),
  };
}
let syncing = false, syncNote = "";
async function cloudSync() {
  if (!isStudent() || !SHEET_URL || !started || syncing) return;
  syncing = true;
  try {
    const data = saveData(), packed = await pack(JSON.stringify(data));
    const res = await api({ a: "save", code: profile.code, name: profile.name, pass: profile.pass, save: packed, t: data.t,
      profile: { cn: profile.cn || "", cnPy: profile.cnPy || "", country: profile.country || "" }, sum: summary() });
    const tm = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    if (res && res.ok) { applyGreen(res.green); applyExtra(res.extra); }
    syncNote = res && res.ok ? `☁ Сохранено в таблице учителя в ${tm}` : `☁ Таблица не приняла: ${ERR_TEXT[res && res.err] || "ошибка"}`;
  } catch (e) { syncNote = "☁ Нет связи с таблицей — прогресс сохранён на этом устройстве"; }
  syncing = false; updateNotes();
}
setInterval(() => { if (!document.hidden) cloudSync(); }, 90000);
document.addEventListener("visibilitychange", () => { if (document.hidden) cloudSync(); });
function updateNotes() {
  const base = !profile ? "" : isStudent() ? (SHEET_URL ? (syncNote || "☁ Прогресс сохраняется в таблице учителя") : "Прогресс сохраняется на этом устройстве (таблица учителя ещё не подключена)")
    : "Гость: прогресс только на этом устройстве";
  $("cloudNote").textContent = base; $("pauseNote").textContent = base || "Прогресс сохраняется сам на этом устройстве ✓";
}

// ---------- шаги стартового экрана ----------
const STEPS = ["who", "login", "teach", "adopt", "setup", "ready"];
function showStartStep(name) {
  STEPS.forEach(s => { $("step" + s[0].toUpperCase() + s.slice(1)).style.display = s === name ? "" : "none"; });
  if (name === "ready") fillHello();
}
function fillHello() {
  if (!profile) return;
  const cn = profile.cn ? ` ${profile.cn} <small>${profile.cnPy || ""}</small>` : "";
  $("hello").innerHTML = `你好，<b>${escapeHtml(profile.name || "")}</b>${cn}!<br><span class="small">${isStudent() ? "класс " + escapeHtml(profile.code) : "гость"} · <span class="link" id="editMe">изменить китайское имя / страну</span></span>`;
  $("editMe").onclick = () => { draft = Object.assign({}, profile); openSetup(false); };
  updateNotes();
}
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function setupStart() {
  showStartStep(profile ? "ready" : "who");
}

let draft = null, picSel = [];
$("asStudent").onclick = () => {
  $("clsIn").value = localStorage.getItem(LASTCODE_KEY) || ""; $("nameIn").value = "";
  picSel = []; buildPics(); $("loginMsg").textContent = ""; showStartStep("login");
};
$("asGuest").onclick = () => { draft = { type: "guest", name: playerName || "" }; openSetup(true); };
$("loginBack").onclick = () => showStartStep("who");
// учитель: пароль → сразу в игру (гостевой мир этого устройства, все локации открыты)
function teacherEnter() {
  setTeacher(true);
  draft = { type: "guest", name: "Учитель", cn: "老师", cnPy: "lǎoshī", country: "cn" };
  finishLogin();
  if ($("stepReady").style.display !== "none") startGame();
}
$("asTeacher").onclick = () => { if (teacher) return teacherEnter(); $("tPass2").value = ""; $("teachMsg").textContent = ""; showStartStep("teach"); $("tPass2").focus(); };
$("teachBtn").onclick = () => {
  if (hashStr($("tPass2").value) === TEACHER_HASH) return teacherEnter();
  $("tPass2").value = ""; $("teachMsg").textContent = "Неверный пароль"; $("teachMsg").classList.add("err");
};
$("tPass2").addEventListener("keydown", e => { if (e.key === "Enter") $("teachBtn").onclick(); });
$("teachBack").onclick = () => showStartStep("who");
$("logoutLink").onclick = () => {
  saveGame(); const done = () => { localStorage.removeItem(PROFILE_KEY); location.reload(); };
  if (isStudent() && SHEET_URL && started) cloudSync().finally(done); else done();
};

function buildPics() {
  const g = $("picGrid"); g.innerHTML = "";
  PICS.forEach(([e, hz], i) => {
    const b = document.createElement("button"); b.className = "btn pic"; b.innerHTML = `${e}<small>${hz}</small>`;
    b.onclick = () => { if (picSel.length < 3) { picSel.push(i); say(hz); } renderPicSel(); };
    g.appendChild(b);
  });
  renderPicSel();
}
function renderPicSel() {
  $("picSel").innerHTML = [0, 1, 2].map(k => picSel[k] !== undefined ? PICS[picSel[k]][0] : '<span class="ph"></span>').join(" ") +
    (picSel.length ? ' <button class="btn" id="picClr" style="font-size:14px;vertical-align:middle">стереть</button>' : "");
  if ($("picClr")) $("picClr").onclick = () => { picSel = []; renderPicSel(); };
}
function loginMsg(t, err) { $("loginMsg").textContent = t; $("loginMsg").classList.toggle("err", !!err); }

$("loginBtn").onclick = async () => {
  const code = $("clsIn").value.trim(), name = $("nameIn").value.trim();
  if (!code) return loginMsg("Впиши код класса — его даст учитель.", true);
  if (!NAME_RE.test(name)) return loginMsg("Впиши только имя буквами (без фамилии).", true);
  if (picSel.length < 3) return loginMsg("Нажми 3 картинки — это твой пароль.", true);
  const pass = picSel.join(""), owner = normCode(code) + "|" + normName(name);
  let res = null;
  $("loginBtn").disabled = true; loginMsg("Проверяю…");
  if (SHEET_URL) {
    try { res = await api({ a: "login", code, name, pass }); }
    catch (e) { res = null; }
    if (!res) {                                              // нет связи: пускаем, только если этот ученик уже входил на этом устройстве
      const acc = loadAccounts()[owner];
      if (!acc || acc.h !== hashStr(owner + pass)) { $("loginBtn").disabled = false; return loginMsg("Нет связи с таблицей учителя. Проверь интернет и попробуй ещё раз.", true); }
      res = { ok: true, offline: true, profile: acc.p || {} };
    }
  } else {
    const acc = loadAccounts()[owner];
    if (acc && acc.h !== hashStr(owner + pass)) { $("loginBtn").disabled = false; return loginMsg(ERR_TEXT.pass, true); }
    res = { ok: true, isNew: !acc, profile: (acc && acc.p) || {} };
  }
  $("loginBtn").disabled = false;
  if (!res.ok) { picSel = []; renderPicSel(); return loginMsg(ERR_TEXT[res.err] || ERR_TEXT.bad, true); }
  applyExtra(res.extra);
  localStorage.setItem(LASTCODE_KEY, code);
  const p = res.profile || {};
  draft = { type: "student", code, name: p.name || niceName(name), pass, cn: p.cn || "", cnPy: p.cnPy || "", country: p.country || "" };
  saveAccount(owner, pass, draft);
  // прогресс: берём более свежий — из таблицы или с этого устройства
  const key = SAVE_KEY + ":" + owner;
  let local = null; try { local = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { local = null; }
  let cloud = null;
  if (res.save) { try { cloud = JSON.parse(await unpack(res.save)); } catch (e) { cloud = null; } }
  if (cloud && (!local || (cloud.t || 0) > (local.t || 0))) localStorage.setItem(key, JSON.stringify(cloud));
  if (!cloud && !local) {
    let legacy = null; try { legacy = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { legacy = null; }
    const words = legacy && legacy.stats ? Object.keys(legacy.stats.right || {}).length : 0;
    if (legacy && !legacy.adopted && words > 0) {
      const pets = (legacy.an || []).filter(a => a[0]).length;
      $("adoptInfo").textContent = `${words} ${plural(words, "слово", "слова", "слов")}, ${pets} ${plural(pets, "питомец", "питомца", "питомцев")}` + (legacy.playerName ? `, имя «${legacy.playerName}»` : "");
      $("adoptYes").onclick = () => { legacy.adopted = owner; localStorage.setItem(key, JSON.stringify(Object.assign({}, legacy, { owner }))); localStorage.setItem(SAVE_KEY, JSON.stringify(legacy)); afterLogin(); };
      $("adoptNo").onclick = afterLogin;
      return showStartStep("adopt");
    }
  }
  afterLogin();
};
function afterLogin() { if (!draft.cn || !draft.country) openSetup(false); else finishLogin(); }
function loadAccounts() { try { return JSON.parse(localStorage.getItem(ACC_KEY) || "{}"); } catch (e) { return {}; } }
function saveAccount(owner, pass, d) {
  const a = loadAccounts(); a[owner] = { h: hashStr(owner + pass), p: { name: d.name, cn: d.cn, cnPy: d.cnPy, country: d.country } };
  localStorage.setItem(ACC_KEY, JSON.stringify(a));
}

let cnPick = null;
function openSetup(guest) {
  $("guestNameRow").style.display = guest ? "" : "none";
  if (guest) $("guestName").value = draft.name || "";
  $("setupMsg").textContent = "";
  const cb = $("countryBtns"); cb.innerHTML = "";
  COUNTRY_BTNS.forEach(([k, hz, py, ru]) => {
    const b = document.createElement("button"); b.className = "btn choice" + (draft.country === k ? " on" : "");
    b.innerHTML = `${hz}<small>${py} · ${ru}</small>`;
    b.onclick = () => { draft.country = k; say(hz); [...cb.children].forEach(x => x.classList.toggle("on", x === b)); };
    cb.appendChild(b);
  });
  $("cnIn").value = ""; cnPick = draft.cn ? [draft.cn, draft.cnPy || ""] : null;
  renderCnOpts();
  showStartStep("setup");
}
function renderCnOpts() {
  const name = draft.type === "guest" ? $("guestName").value : draft.name;
  const opts = cnNameOptions(name || "");
  if (cnPick && !opts.some(o => o[0] === cnPick[0])) opts.unshift(cnPick);
  const box = $("cnOpts"); box.innerHTML = opts.length ? "" : '<span class="small">впиши имя — игра предложит иероглифы</span>';
  opts.forEach(o => {
    const b = document.createElement("button"); b.className = "btn choice" + (cnPick && cnPick[0] === o[0] ? " on" : "");
    b.innerHTML = `${o[0]}<small>${o[1]}</small>`;
    b.onclick = () => { cnPick = o; $("cnIn").value = ""; say(o[0]); renderCnOpts(); };
    box.appendChild(b);
  });
  if (!cnPick && opts.length) { cnPick = opts[0]; box.firstChild.classList.add("on"); }
}
$("guestName").addEventListener("input", () => { cnPick = null; renderCnOpts(); });
$("setupOk").onclick = () => {
  const err = t => { $("setupMsg").textContent = t; $("setupMsg").classList.add("err"); };
  if (draft.type === "guest") {
    const n = $("guestName").value.trim();
    if (!NAME_RE.test(n)) return err("Впиши своё имя буквами.");
    draft.name = niceName(n);
  }
  if (!draft.country) return err("Выбери, откуда ты: 俄罗斯, 白俄罗斯 или 中国.");
  const own = $("cnIn").value.replace(/[<>&"'\s]/g, "").slice(0, 8);
  if (own) { draft.cn = own; draft.cnPy = ""; } else if (cnPick) { draft.cn = cnPick[0]; draft.cnPy = cnPick[1]; }
  if (!draft.cn) return err("Выбери китайское имя или напиши своё.");
  finishLogin();
};
function finishLogin() {
  const sameWorld = profile ? curSaveKey() === (draft.type === "student" ? SAVE_KEY + ":" + normCode(draft.code) + "|" + normName(draft.name) : SAVE_KEY)
    : draft.type === "guest";
  profile = draft; draft = null;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  if (isStudent()) saveAccount(profileOwner(), profile.pass, profile);
  playerName = profile.name; saveSettings();
  if (isStudent() && SHEET_URL) api({ a: "profile", code: profile.code, name: profile.name, pass: profile.pass, profile: { cn: profile.cn, cnPy: profile.cnPy, country: profile.country } }).catch(() => {});
  if (sameWorld) { showStartStep("ready"); updateHud(); return; }
  location.reload();                                         // другой ученик — загружаем его мир с чистого листа
}

// Для проверки из консоли
Object.assign(window.G, { people, talkTo, openBook, cloudSync, summary, wordStage, questProgress, newQuest });
Object.defineProperty(window.G, "profile", { get: () => profile });
