// Этап 2: жители, диалоги, поручения учителя, книга слов.
// Подключается ПОСЛЕ game.js (пользуется его функциями: openQuiz, say, toast, stats…).
"use strict";

// =====================================================================
// 1. Жители на карте
// =====================================================================
const people = [];
const PERSON_EMOJI = { m: "👨", f: "👩" };
function findSpot(x0, z0, R = 6) {          // свободная клетка рядом на обычной высоте земли (не крыша, не яма, не вода)
  const cells = [], hist = {};
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    const x = x0 + dx, z = z0 + dz; if (x < 2 || z < 2 || x > W - 3 || z > W - 3) continue;
    const y = groundAt(x + 0.5, z + 0.5); hist[y] = (hist[y] || 0) + 1;
    const below = get(x, y - 1, z);
    if (!below || below === ID.water || below === ID.leaves || below === ID.farm || below === ID.fence) continue;
    if (get(x, y, z) || get(x, y + 1, z) || get(x, y + 2, z)) continue;
    cells.push({ x, z, y, d: dx * dx + dz * dz });
  }
  const usual = +Object.keys(hist).sort((a, b) => hist[b] - hist[a])[0];
  cells.forEach(c => { c.score = Math.abs(c.y - usual) * 100 + c.d; });
  cells.sort((a, b) => a.score - b.score);
  return cells.length ? [cells[0].x + 0.5, cells[0].z + 0.5] : [x0 + 0.5, z0 + 0.5];
}
function spawnPeople() {
  people.forEach(p => scene.remove(p.g)); people.length = 0;
  for (const def of PEOPLE) {
    const m = makePerson(def), [x, z] = findSpot(def.at[0], def.at[1], def.r);
    m.g.position.set(x, groundAt(x, z), z);
    m.g.rotation.y = Math.random() * 6.28;
    const p = Object.assign(m, { def, id: def.id, zone: zoneAt(Math.floor(x), Math.floor(z)), phase: Math.random() * 10, gy: 0 });
    m.g.userData = { word: { hz: def.hz, py: def.py, ru: def.ru }, person: p };
    scene.add(m.g); people.push(p);
  }
}
function updatePeople(dt, t) {
  for (const p of people) {
    const pos = p.g.position, dx = player.pos.x - pos.x, dz = player.pos.z - pos.z, d = Math.hypot(dx, dz);
    if ((p.gy -= dt) <= 0) { p.gy = 1; pos.y = groundAt(pos.x, pos.z); }      // если под ногами копали — встаёт на землю
    let want = p.g.rotation.y + Math.sin(t * 0.3 + p.phase) * 0.002;
    if (d < 7) want = Math.atan2(dx, dz);
    let diff = ((want - p.g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    p.g.rotation.y += diff * Math.min(1, dt * 4);
    p.parts.head.rotation.y = Math.sin(t * 0.9 + p.phase) * 0.25;
    if (!p.def.cfg.extra || p.def.id === "chenglong" || p.def.id === "lilianjie") p.parts.arms[0].rotation.x = Math.sin(t * 1.2 + p.phase) * 0.08;
  }
}
const metPerson = id => !!(stats.met && stats.met[id]);
function personHint(p) {
  if (p.def.teacher) return stats.quest ? "клик — поручение 📜" : "клик — получить поручение 📜";
  return metPerson(p.id) ? "клик — поговорить 💬" : "клик — познакомиться 👋";
}

// =====================================================================
// 2. Диалоги: каждое задание проверяемое (4 варианта), только слова программы
// =====================================================================
const PH = (hz, py, ru) => ({ hz, py, ru });
const PH_HELLO = PH("你好！", "Nǐ hǎo!", "Привет!"), PH_BYE = PH("再见！", "Zàijiàn!", "Пока!"), PH_HELLO_T = PH("老师好！", "Lǎoshī hǎo!", "Здравствуйте, учитель!");
const PH_BYE_T = PH("再见，老师！", "Zàijiàn, lǎoshī!", "До свидания, учитель!"), PH_GLAD = PH("很高兴！", "Hěn gāoxìng!", "Очень рад!");
const W_ = hz => ALL_WORDS.find(w => w.hz === hz);
const ITEMS = ANIMAL_WORDS.filter(w => w.hz !== "小熊猫").map(w => Object.assign({ icon: { "猫": "🐱", "狗": "🐶", "羊": "🐑", "熊猫": "🐼", "熊": "🐻", "龙": "🐉" }[w.hz] }, w))
  .concat(FOODS.filter(f => f.key !== "bone").map(f => Object.assign({}, f)));
const COUNTRIES = { cn: PH("中国人", "Zhōngguó rén", "китаец / китаянка"), ru: PH("俄罗斯人", "Éluósī rén", "россиянин / россиянка"), by: PH("白俄罗斯人", "Bái'éluósī rén", "белорус / белоруска") };
const lessonNow = () => teacher ? MAX_LESSON : curLesson();
const speakerTitle = (p, line) => `<b>${p.def.hz}</b> ${p.def.py}: «${line}»`;
const optsOf = (right, wrongs) => shuffle([right, ...wrongs.slice(0, NOPT - 1)]).map(x => ({ text: x.hz, py: x.py, ru: x.ru, ok: x === right }));
const myName = () => (profile && profile.cn) || playerName || "…";
const prOf = g => g === "f" ? PH("她", "tā", "она") : PH("他", "tā", "он");

function dialogReward(ok, hinted, extra) {
  if (!ok) return extra || "Ничего — в следующий раз получится!";
  stats.stars = (stats.stars || 0) + 1; stats.talks = (stats.talks || 0) + 1;
  const f = randomFoodKey(); giveFood(f, 1);
  return `很高兴！ hěn gāoxìng — «очень рад!» +1 ⭐ и ${FOOD[f].icon} ${FOOD[f].hz}` + (extra ? "<br>" + extra : "");
}

function dlgGreet(p, then) {
  const T_ = p.def.teacher, bye = !T_ && Math.random() < 0.3;
  const said = bye ? PH_BYE : PH_HELLO;
  const right = bye ? PH_BYE : T_ ? PH_HELLO_T : PH_HELLO;
  const wrongs = bye ? [PH_HELLO, PH_HELLO_T, PH("好！", "Hǎo!", "Хорошо!")]
    : T_ ? [PH_BYE, PH_BYE_T, PH("好！", "Hǎo!", "Хорошо!")]
    : [PH_BYE, PH_HELLO_T, lessonNow() >= 2 ? PH("不认识。", "Bù rènshi.", "Не знаю.") : PH_BYE_T];
  openQuiz({ kind: "dlg", word: W_(bye ? "再见" : T_ ? "老师" : "你好"), title: speakerTitle(p, said.hz) + "<br>Что ответить?",
    prompt: said.hz, promptPy: said.py, sound: said.hz, speak: said.hz, small: true, opts: optsOf(right, wrongs) },
    dialogReward);
  if (then) quiz.after = then;
}
function dlgName(p) {
  const n = myName(), np = (profile && profile.cn && profile.cnPy) || n, pr = lessonNow() >= 3 ? "他" : "她";
  const right = PH(`我叫${n}。`, `Wǒ jiào ${np}.`, `Меня зовут ${n}.`);
  openQuiz({ kind: "dlg", word: W_("叫"), title: speakerTitle(p, "你叫什么？") + "<br>Что ответить?", prompt: "你叫什么？", promptPy: "Nǐ jiào shénme?", speak: "你叫什么？", small: true,
    opts: optsOf(right, [PH(`你叫${n}。`, `Nǐ jiào ${np}.`, "Тебя зовут…"), PH(`${pr}叫${n}。`, `Tā jiào ${np}.`, "Его/её зовут…"), PH("我叫什么？", "Wǒ jiào shénme?", "Как меня зовут?")]) }, dialogReward);
}
function dlgKnowItem(p) {
  const it = ITEMS[rint(ITEMS.length)], others = shuffle(ITEMS.filter(x => x.hz !== it.hz)).slice(0, NOPT - 1);
  const check = (title, proven) => {
    openQuiz({ kind: "dlg", word: it, title, prompt: it.icon, big: true, opts: shuffle([it, ...others]).map(x => ({ text: "是" + x.hz, py: "shì " + x.py, ok: x === it })) }, (ok, h) => {
      if (ok && proven) { stats.right["认识"] = (stats.right["认识"] || 0) + 1; return dialogReward(true, h, `Ты правда знаешь: 是${it.hz} — это ${it.ru}!`); }
      if (ok) { giveFood(randomFoodKey(), 1); return `是${it.hz}! Теперь ты знаешь: ${it.hz} ${it.py} — ${it.ru}. +вкусняшка`; }
      return `${p.def.hz}: «是${it.hz}。» — это ${it.ru}. Запомни!`;
    });
  };
  openQuiz({ kind: "choice", title: speakerTitle(p, "你认识吗？") + "<br><small>Nǐ rènshi ma? — Ты знаешь, что это?</small>", prompt: it.icon, big: true,
    opts: [{ text: "认识", py: "rènshi", sub: "знаю", val: "yes" }, { text: "不认识", py: "bù rènshi", sub: "не знаю", val: "no" }] }, v => {
    if (v === "yes") check("Докажи! 是什么？ — Что это? <small>Shì shénme?</small>", true);
    else { say("是" + it.hz); check(speakerTitle(p, `是${it.hz}。`) + ` <small>Shì ${it.py}. — Это ${it.ru}.</small><br>是什么？ — Что это?`, false); }
  });
}
function otherPerson(p, gender) {
  const ok = people.filter(o => o !== p && !o.def.teacher && (!gender || o.def.g === gender));
  const near = ok.filter(o => o.zone === p.zone);
  const list = near.length ? near : ok;
  return list[rint(list.length)];
}
function pointAt(p, o) { p.g.rotation.y = Math.atan2(o.g.position.x - p.g.position.x, o.g.position.z - p.g.position.z); p.parts.arms[1].rotation.x = -1.4; setTimeout(() => { p.parts.arms[1].rotation.x = 0; }, 4000); }
function dlgKnowPerson(p) {
  const o = otherPerson(p, lessonNow() >= 3 ? null : "f"); if (!o) return dlgKnowItem(p);
  const pr = prOf(o.def.g), met = metPerson(o.id); pointAt(p, o);
  const yes = PH("认识。", "Rènshi.", "Знаю."), no = PH("不认识。", "Bù rènshi.", "Не знаю.");
  const q = `你认识${pr.hz}吗？`;
  openQuiz({ kind: "dlg", word: W_(met ? "认识" : "不"), title: speakerTitle(p, q) + `<br>👉 ${PERSON_EMOJI[o.def.g]} ${o.def.hz} ${o.def.py}<br><small>Ответь честно: ты уже ${o.def.g === "f" ? "с ней" : "с ним"} знаком(а)?</small>`,
    prompt: q, promptPy: `Nǐ rènshi ${pr.py} ma?`, speak: q, small: true, opts: optsOf(met ? yes : no, [met ? no : yes, PH_GLAD, PH_BYE]) },
    (ok, h) => dialogReward(ok, h, met ? "" : `${pr.hz}叫${o.def.hz}。 Сходи познакомься с ${o.def.g === "f" ? "ней" : "ним"}! 👋`));
}
function dlgPronoun(p) {
  const o = otherPerson(p); if (!o) return dlgName(p);
  pointAt(p, o); const pr = prOf(o.def.g);
  openQuiz({ kind: "dlg", word: W_(pr.hz), title: `<b>${p.def.hz}</b> показывает на ${PERSON_EMOJI[o.def.g]} ${o.def.hz}:<br>«___是中国人。» Кто?`,
    prompt: "___是中国人。", promptPy: "___ shì Zhōngguó rén.", small: true,
    opts: optsOf(pr, [prOf(o.def.g === "f" ? "m" : "f"), PH("我", "wǒ", "я"), PH("你", "nǐ", "ты")]).map(x => Object.assign(x, { text: x.text + "是中国人。" })) },
    (ok, h) => dialogReward(ok, h, `${o.def.hz} — ${o.def.g === "f" ? "она 她" : "он 他"}.`));
}
function dlgCountry(p) {
  const c = profile && profile.country;
  if (c && COUNTRIES[c] && Math.random() < 0.5) {
    const right = PH(`我是${COUNTRIES[c].hz}。`, `Wǒ shì ${COUNTRIES[c].py}.`, `Я ${COUNTRIES[c].ru}.`);
    const wrongs = Object.keys(COUNTRIES).filter(k => k !== c).map(k => PH(`我是${COUNTRIES[k].hz}。`, `Wǒ shì ${COUNTRIES[k].py}.`, `Я ${COUNTRIES[k].ru}.`));
    wrongs.push(PH(`他是${COUNTRIES[c].hz}。`, `Tā shì ${COUNTRIES[c].py}.`, "Он …"));
    return openQuiz({ kind: "dlg", word: W_("国"), title: speakerTitle(p, "你是哪国人？") + "<br>Что ответить?", prompt: "你是哪国人？", promptPy: "Nǐ shì nǎ guó rén?", speak: "你是哪国人？", small: true,
      opts: optsOf(right, wrongs) }, dialogReward);
  }
  const o = otherPerson(p); if (!o) return dlgPronoun(p);
  pointAt(p, o); const pr = prOf(o.def.g), q = `${pr.hz}是哪国人？`;
  const right = PH(`${pr.hz}是中国人。`, `Tā shì Zhōngguó rén.`, "Китаец/китаянка.");
  openQuiz({ kind: "dlg", word: W_("哪"), title: speakerTitle(p, q) + `<br>👉 ${PERSON_EMOJI[o.def.g]} ${o.def.hz}`, prompt: q, promptPy: `Tā shì nǎ guó rén?`, speak: q, small: true,
    opts: optsOf(right, [PH(`${pr.hz}是俄罗斯人。`, "Tā shì Éluósī rén.", "Россиянин."), PH(`${pr.hz}是白俄罗斯人。`, "Tā shì Bái'éluósī rén.", "Белорус."), PH("我是中国人。", "Wǒ shì Zhōngguó rén.", "Я китаец.")]) }, dialogReward);
}
function dlgAsk(p) {
  const o = otherPerson(p, "f");
  const ASK = [
    { ans: "我是中国人。", py: "Wǒ shì Zhōngguó rén.", right: PH("你是哪国人？", "Nǐ shì nǎ guó rén?", "Ты из какой страны?"), w: "哪" },
    { ans: `我叫${p.def.hz}。`, py: `Wǒ jiào ${p.def.py}.`, right: PH("你叫什么？", "Nǐ jiào shénme?", "Как тебя зовут?"), w: "什么" },
  ];
  if (o) ASK.push({ ans: `她是${o.def.hz}。`, py: `Tā shì ${o.def.py}.`, right: PH("她是谁？", "Tā shì shéi?", "Кто она?"), w: "谁", o });
  const a = ASK[rint(ASK.length)]; if (a.o) pointAt(p, a.o);
  const all = [PH("你是哪国人？", "Nǐ shì nǎ guó rén?", ""), PH("你叫什么？", "Nǐ jiào shénme?", ""), PH("她是谁？", "Tā shì shéi?", ""), PH_HELLO];
  openQuiz({ kind: "dlg", word: W_(a.w), title: `Что спросить у <b>${p.def.hz}</b>, чтобы ${p.def.g === "f" ? "она ответила" : "он ответил"}:`, prompt: `«${a.ans}»`, promptPy: a.py, sound: a.ans, small: true,
    opts: shuffle(all).map(x => ({ text: x.hz, py: x.py, ok: x.hz === a.right.hz })) }, dialogReward);
}

function dlgCustom(p) {                              // диалог с листа «Фразы для диалогов»
  const L = lessonNow(), all = DIALOGS.filter(d => d.lesson <= L), cur = all.filter(d => d.lesson === L);
  if (!all.length) return dlgGreet(p);
  const from = cur.length && Math.random() < 0.6 ? cur : all, d = from[rint(from.length)];
  const wrongs = [];
  for (const x of shuffle(DIALOGS.map(o => o.a).concat(PHRASES)))
    if (x.hz !== d.a.hz && x.ru !== d.a.ru && !wrongs.some(o => o.hz === x.hz)) wrongs.push(x);
  openQuiz({ kind: "dlg", word: d.a, title: speakerTitle(p, d.q.hz) + "<br>Что ответить?", prompt: d.q.hz, promptPy: d.q.py, speak: d.q.hz, small: true,
    opts: optsOf(d.a, wrongs) }, dialogReward);
}

function introduce(p, then) {
  stats.met = stats.met || {}; stats.met[p.id] = today();
  const line = p.def.teacher ? "你好！我是老师。" : `你好！我叫${p.def.hz}。`;
  const py = p.def.teacher ? "Nǐ hǎo! Wǒ shì lǎoshī." : `Nǐ hǎo! Wǒ jiào ${p.def.py}.`;
  openQuiz({ kind: "choice", title: `<b>${p.def.hz}</b> ${p.def.py} — ${p.def.ru}`, prompt: line, promptPy: py, speak: line, small: true,
    opts: [{ text: "很高兴！", py: "hěn gāoxìng", sub: "очень рад!", val: 1 }] }, () => { toast(`Новый знакомый: ${p.def.hz} — он(а) теперь в книге 📖`); then(); });
  $("qPromptPy").textContent = py;
}

function talkTo(p) {
  if (!metPerson(p.id)) return introduce(p, () => (p.def.teacher ? teacherTalk(p) : talkTask(p)));
  if (p.def.teacher) return teacherTalk(p);
  talkTask(p);
}
function talkTask(p) {
  const L = lessonNow(), opts = [dlgGreet];
  if (L >= 2) opts.push(dlgName, dlgKnowItem, dlgKnowItem, dlgKnowPerson);
  if (L >= 3) opts.push(dlgPronoun, dlgCountry, dlgCountry, dlgAsk);
  const own = DIALOGS.filter(d => d.lesson <= L);                     // фразы учителя из таблицы
  if (own.length) opts.push(dlgCustom, dlgCustom);
  if (own.some(d => d.lesson === L)) opts.push(dlgCustom, dlgCustom, dlgCustom);
  opts[rint(opts.length)](p);
}

// =====================================================================
// 3. Поручения учителя 老师
// =====================================================================
const QUEST_BLOCKS = ["lantern", "redcol", "tileDark", "whitewall", "lattice", "fence", "door"];
function questProgress(q) {
  if (!q) return 0;
  if (q.k === "food") return Math.min(q.n, food[q.key] || 0);
  if (q.k === "tame") return animals.some(a => a.tamed && a.word.hz === q.key) ? 1 : 0;
  if (q.k === "fish") return Math.min(q.n, stats.fish - q.base);
  if (q.k === "harvest") return Math.min(q.n, stats.harvest - q.base);
  if (q.k === "meet") return metPerson(q.key) ? 1 : 0;
  if (q.k === "build") return Math.min(q.n, ((stats.placed || {})[q.key] || 0) - q.base);
  if (q.k === "answer") return Math.min(q.n, stats.correct - q.base);
  return 0;
}
function questText(q) {
  const num = chineseNumber(q.n), N = `${num.hz} <small>${num.py}</small>`;
  if (q.k === "food") { const f = FOOD[q.key]; return `Принеси ${N} ${f.icon} ${f.hz}`; }
  if (q.k === "tame") { const w = AW[q.key]; return `Приручи ${w.hz} <small>${w.py}</small>`; }
  if (q.k === "fish") return `Поймай ${N} 🐟 鱼`;
  if (q.k === "harvest") return `Собери урожай ${N} раз 田`;
  if (q.k === "meet") { const d = PEOPLE.find(x => x.id === q.key); return `Познакомься: ${d.hz} <small>${d.py}</small>`; }
  if (q.k === "build") { const b = BLOCKS[ID[q.key]]; return `Поставь ${N} блоков ${b.hz} <small>${b.ru}</small>`; }
  return `Ответь верно ${N} раз`;
}
function newQuest() {
  const kinds = ["food", "food", "fish", "harvest", "build", "build", "answer"];
  const wild = animals.filter(a => !a.tamed && unlocked(a.home)); if (wild.length) kinds.push("tame", "tame");
  const unmet = people.filter(p => !metPerson(p.id) && unlocked(p.zone)); if (unmet.length) kinds.push("meet", "meet");
  const k = kinds[rint(kinds.length)], q = { k, n: 1, base: 0 };
  if (k === "food") { q.key = ["fish", "meat", "apple", "bamboo", "honey", "grass"][rint(6)]; q.n = 2 + rint(Math.min(8, maxNumber() / 2)); }
  if (k === "tame") q.key = wild[rint(wild.length)].word.hz;
  if (k === "fish") { q.n = 2 + rint(3); q.base = stats.fish; }
  if (k === "harvest") { q.n = 1 + rint(3); q.base = stats.harvest; }
  if (k === "meet") q.key = unmet[rint(unmet.length)].id;
  if (k === "build") { q.key = QUEST_BLOCKS[rint(QUEST_BLOCKS.length)]; q.n = 3 + rint(5); stats.placed = stats.placed || {}; q.base = stats.placed[q.key] || 0; }
  if (k === "answer") { q.n = 5 + rint(6); q.base = stats.correct; }
  return q;
}
function countOpts(n) {
  const c = numberSet(n, 9).filter(x => x <= 9);
  while (c.length < NOPT) { const x = 1 + rint(9); if (!c.includes(x)) c.push(x); }
  return shuffle(c.slice(0, NOPT));
}
function questReward() {
  stats.stars = (stats.stars || 0) + 3; stats.quests = (stats.quests || 0) + 1;
  const sp = SPECIALS[rint(SPECIALS.length)]; inv[sp] += 3; giveFood("baozi", 1);
  sndGood(); setTimeout(() => beep(1568, 0.3), 220);
  return `Поручение выполнено! 好！ +3 ⭐, +3 «${BLOCKS[sp].hz} ${BLOCKS[sp].ru}» и 🥟 包子`;
}
function giveNewQuest(p) {
  stats.quest = newQuest(); updateHud();
  pickFrom(`<b>老师</b>: новое поручение 📜<br><span style="font-size:24px">${questText(stats.quest)}</span>`, [{ html: "好！<small>hǎo — хорошо!</small>", val: 1 }], () => say("好"));
}
function teacherTalk(p) {
  const q = stats.quest;
  if (!q) return dlgGreet(p, () => giveNewQuest(p));
  const done = questProgress(q) >= q.n;
  if (q.k === "food" && done) {      // сдать вкусняшки: сколько принёс?
    const f = FOOD[q.key], num = chineseNumber(q.n);
    return openQuiz({ kind: "dlg", word: { hz: num.hz, py: num.py, ru: String(q.n) }, title: `<b>老师</b>: «Дай мне ${num.hz} ${f.icon}». Сколько это?`, prompt: `${num.hz} ${f.icon}`, promptPy: num.py, sound: num.hz,
      opts: countOpts(q.n).map(c => ({ text: f.icon.repeat(c), ok: c === q.n })) }, ok => {
      if (!ok) return `${num.hz} = ${q.n}. Попробуй ещё раз!`;
      food[q.key] -= q.n; stats.quest = null; const msg = questReward(); quiz.after = () => giveNewQuest(p); return msg;
    });
  }
  if (done) { stats.quest = null; const msg = questReward(); return dlgGreet(p, () => { toast(msg); setTimeout(() => giveNewQuest(p), 900); }); }
  pickFrom(`<b>老师</b>: твоё поручение 📜<br><span style="font-size:24px">${questText(q)}</span><br>Сделано: ${questProgress(q)} / ${q.n}`,
    [{ html: "好！<small>hǎo — хорошо!</small>", val: 1 }, { html: "Другое поручение<small>换一个</small>", val: 2 }], v => { if (v === 2) { stats.quest = newQuest(); toast("📜 " + questText(stats.quest)); updateHud(); } });
}
function questLine() {
  const q = stats.quest; if (!q) return "";
  const pr = questProgress(q), done = pr >= q.n;
  return `📜 ${questText(q)} ${done ? "✅ — иди к 老师!" : `(${pr}/${q.n})`}`;
}

// =====================================================================
// 4. Книга 📖: слова со ступенями, знакомые, успехи
// =====================================================================
function wordStage(w) {
  const r = stats.right[w.hz] || 0, d = (stats.days[w.hz] || []).length;
  return r >= 5 && d >= 2 ? 3 : r >= KNOW ? 2 : r >= 1 ? 1 : 0;
}
const STAGE_NAME = ["новое", "знакомое", "знаю", "выучено"];
let bookTab = "words";
function openBook(tab) {
  if (tab) bookTab = tab;
  releaseMouse();
  document.querySelectorAll("#bookTabs .btn").forEach(b => b.classList.toggle("on", b.dataset.tab === bookTab));
  const box = $("bookBody");
  if (bookTab === "words") {
    const card = w => { const s = wordStage(w); return `<button class="wcard s${s}" data-hz="${w.hz}"><b>${w.hz}</b><small>${w.py}</small><i>${w.ru}</i><span>${"★".repeat(s)}${"☆".repeat(3 - s)}</span></button>`; };
    let html = "";
    for (let n = 1; n <= MAX_LESSON; n++) { const ws = lessonWords(n), k = ws.filter(w => wordStage(w) >= 2).length; html += `<h3>Урок ${n} ${lessonLearned(n) ? "✅" : ""} <small>знаю ${k} из ${ws.length}</small></h3><div class="wgrid">${ws.map(card).join("")}</div>`; }
    html += `<h3>Животные и еда 动物 · 食物</h3><div class="wgrid">${BONUS.map(card).join("")}</div>`;
    html += `<h3>Страны 国 <small>после урока 3</small></h3><div class="wgrid">${COUNTRY_WORDS.map(card).join("")}</div>`;
    if (EXTRA_BONUS.length) html += `<h3>От учителя 👩‍🏫 <small>дополнительные слова</small></h3><div class="wgrid">${EXTRA_BONUS.map(card).join("")}</div>`;
    html += `<div class="small" style="margin-top:8px">☆☆☆ новое → ★ знакомое → ★★ знаю (3 верных) → ★★★ выучено (5 верных в разные дни). Нажми на слово — услышишь.</div>`;
    box.innerHTML = html;
    box.querySelectorAll(".wcard").forEach(b => b.onclick = () => say(b.dataset.hz));
  } else if (bookTab === "people") {
    box.innerHTML = `<div class="wgrid">` + PEOPLE.map(d => {
      const met = metPerson(d.id), zone = people.find(p => p.id === d.id), z = zone ? ZONES[zone.zone] : null;
      return met ? `<button class="wcard s3" data-hz="${d.hz}"><b>${d.hz}</b><small>${d.py}</small><i>${d.ru}</i><span>${PERSON_EMOJI[d.g]} ${d.g === "f" ? "她" : "他"}</span></button>`
        : `<div class="wcard s0"><b>？？</b><small>ещё не знакомы</small><i>живёт: ${z ? z.hz + " " + z.ru : ""}</i></div>`;
    }).join("") + `</div><div class="small">Знакомься с жителями — подойди и нажми на них. 认识 rènshi — «знать, быть знакомым».</div>`;
    box.querySelectorAll("button.wcard").forEach(b => b.onclick = () => say(b.dataset.hz));
  } else {
    const tr = Object.values(stats.right).reduce((a, b) => a + b, 0), tw = Object.values(stats.wrong).reduce((a, b) => a + b, 0);
    const know = WORDS.filter(w => wordStage(w) >= 2).length, learned = WORDS.filter(w => wordStage(w) === 3).length;
    box.innerHTML = `<div class="prog">
      <div>⭐ Звёзды 星星: <b>${starBal()}</b> <small>(всего заработано ${stats.stars || 0}; магазин нарядов — 🎒 → 👗)</small></div>
      <div>📚 Уроков выучено: <b>${learnedCount()} из ${MAX_LESSON}</b></div>
      <div>★★ Слов знаю: <b>${know}</b> · ★★★ выучено: <b>${learned}</b> из ${WORDS.length}</div>
      <div>✅ Верных ответов: <b>${tr}</b> · ошибок: ${tw}</div>
      <div>📜 Поручений учителя: <b>${stats.quests || 0}</b> · 💬 разговоров: ${stats.talks || 0}</div>
      <div>👋 Знакомых: <b>${Object.keys(stats.met || {}).length} из ${PEOPLE.length}</b> · 🐾 питомцев: ${animals.filter(a => a.tamed).length}</div>
      <div>⏱ Времени в игре: <b>${Math.round((stats.sec || 0) / 60)} мин</b></div>
      ${weakWords().length ? `<div>🔁 Повторить: ${weakWords().map(w => `<b>${w.hz}</b> ${w.py}`).join(" · ")}</div>` : ""}
    </div>`;
  }
  $("book").classList.add("show");
}
function weakWords(n = 5) {
  return ALL_WORDS.filter(w => (stats.wrong[w.hz] || 0) > 0).map(w => ({ w, k: (stats.wrong[w.hz] || 0) * 2 - (stats.right[w.hz] || 0) }))
    .filter(x => x.k > 0).sort((a, b) => b.k - a.k).slice(0, n).map(x => x.w);
}
function closeBook() { $("book").classList.remove("show"); if (!overlayOpen()) lock(); }
document.querySelectorAll("#bookTabs .btn").forEach(b => b.onclick = () => openBook(b.dataset.tab));
$("bookClose").onclick = closeBook;
$("bookBtn").onclick = () => $("book").classList.contains("show") ? closeBook() : (active() && openBook());
