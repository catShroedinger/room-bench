// Замер прокрутки комнаты. Версии идут вперемешку, каждая загружается заново в своём окне. Ничего никуда не отправляет, итог хранится только в этом браузере.
const Q = new URLSearchParams(location.search), QUICK = Q.has('quick'), NEW = Q.has('new'), KEY = NEW ? 'room-scroll-2' : 'room-scroll-1', $ = s => document.querySelector(s);
const sl = ms => new Promise(r => setTimeout(r, ms)), mean = a => a.reduce((x, y) => x + y, 0) / a.length, med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const SCROLL = QUICK ? 3000 : 12000, TICK = 1000 / 60;
// pin: чёткость закреплена, иначе страница сама снижает её по-разному и сравнение нечестное
const KINDS = {
  a: { name: 'первая', url: 'a/' }, b: { name: 'вторая', url: 'b/' }, c: { name: 'нынеш\u00adняя', url: 'c/' },
  was: { name: 'было', url: 'c/' }, now: { name: 'стало', url: 'n/' },      // ?new: проверка правки «без сглаживания на телефоне»
  base: { name: 'как есть', url: 'd/?v=base', pin: 1.2 }, walls: { name: 'без чистых стен', url: 'd/?v=walls', pin: 1.2 }, smooth: { name: 'без сглажи\u00adвания', url: 'd/?v=smooth', pin: 1.2 }, canvas: { name: 'малый холст', url: 'd/?v=canvas', pin: 1.2 },
};
// Порядок уравновешен: у каждой версии одинаковая средняя очередь, поэтому нагрев телефона достаётся всем поровну
const ONE = NEW ? ['was', 'now'] : ['a', 'b', 'c'], TWO = NEW ? [] : ['base', 'walls', 'smooth', 'canvas'], WARM = 1;
const ORDER = NEW ? ['was', 'was', 'now', 'now', 'was', 'now', 'was', 'was', 'now'] : ['c', 'a', 'b', 'c', 'b', 'c', 'a', 'c', 'a', 'b', 'base', 'walls', 'smooth', 'canvas', 'canvas', 'smooth', 'walls', 'base'];
const PARTS = [['Первый лист', 0, 1], ['Перо пишет', 1, 3], ['Ноутбук', 3, 5], ['Чистовик', 5, 6.4], ['К доске', 6.4, 7.7], ['В комнату', 7.7, 99]];

let S = null; const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
const fresh = () => ({ at: 0, runs: [], bad: 0, crash: 0, round: 1, began: Date.now(), hz: 0 });

/* ---------- Один проход ---------- */
let hiddenNow = false; document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenNow = true; else lock(); });
let wake = null; async function lock() { try { wake = await navigator.wakeLock?.request('screen'); } catch {} }
const visible = async () => { while (document.hidden) await sl(300); };
async function until(ok, ms) { const t = performance.now(); while (!ok()) { if (performance.now() - t > ms) return false; await sl(50); } return true; }

// Плавность, 0–100: 100 — все кадры вовремя (60 в секунду). Долгий кадр снижает её тем сильнее, чем он дольше, порога нет
const smooth = d => { let a = 0, b = 0; for (const x of d) { const y = Math.max(TICK, x); a += y; b += y * y; } return 100 * TICK * a / b; };
const sum = q => { const d = q.map(x => x[0]), T = d.reduce((a, b) => a + b, 0); return { q: +smooth(d).toFixed(1), fps: +(q.length * 1000 / T).toFixed(1), max: Math.round(Math.max(...d)), js: +(mean(q.map(x => x[1]))).toFixed(1), up: q.filter(x => x[2]).length, sharp: +(q.reduce((a, x) => a + x[3] * x[0], 0) / T).toFixed(2), n: q.length }; };

async function pass(id) {
  const k = KINDS[id], f = document.createElement('iframe'); f.src = k.url; f.title = 'Комната'; document.body.prepend(f); hiddenNow = document.hidden; let w = null;
  try {
    const t0 = performance.now(); if (!await until(() => (w = f.contentWindow)?.room?.loaded, 90000)) return null; const load = performance.now() - t0;
    await sl(QUICK ? 300 : 1200); const room = w.room, P = w.probe, F = [], to = room.stopAt('room'), H = w.innerHeight; w.scrollTo(0, 0);
    await new Promise(done => { let begin = 0, last = 0, js = P.js, up = P.up, stop = setTimeout(done, SCROLL * 4);
      (function tick(t) {
        if (k.pin) room.force(k.pin); if (!t) { P.raf(tick); return; } if (!begin) begin = last = t; else F.push([t - last, P.js - js, P.up - up, room.level(), w.scrollY / H]); last = t; js = P.js; up = P.up;
        const x = Math.min(1, (t - begin) / SCROLL); w.scrollTo(0, x * to); if (x < 1 && !hiddenNow) P.raf(tick); else { clearTimeout(stop); done(); }
      })(); });
    let rest = null; if (NEW && !hiddenNow) { await until(() => room.state().inside >= 1, 8000); await sl(700); const d = []; await new Promise(done => { let l = 0, t0 = 0; P.raf(function f(t) { if (l) d.push(t - l); else t0 = t; l = t; t - t0 < 2500 && !hiddenNow ? P.raf(f) : done(); }); }); rest = { fps: +(1000 / mean(d)).toFixed(1), max: Math.round(Math.max(...d)), sharp: room.level() }; }
    if (hiddenNow) return 'hidden'; if (F.length < 20 || !w.room || !w.document.documentElement.classList.contains('live')) return null;
    F.shift(); return { id, rest, load: Math.round(load), all: sum(F), parts: PARTS.map(([, a, b]) => { const q = F.filter(x => x[4] >= a && x[4] < b); return q.length > 2 ? sum(q) : null; }), hist: F.reduce((h, x) => { h[Math.min(9, Math.max(0, Math.round(x[0] / TICK) - 1))]++; return h; }, Array(10).fill(0)) };
  } catch (e) { console.error(e); return null; } finally {
    try { w.room.R.getContext().getExtension('WEBGL_lose_context').loseContext(); } catch {} await sl(100); f.src = 'about:blank'; await sl(250); f.remove(); await sl(QUICK ? 100 : 600);
  }
}

/* ---------- Весь прогон ---------- */
const beat = n => new Promise(r => { const d = []; let l = 0; requestAnimationFrame(function f(t) { if (l) d.push(t - l); l = t; d.length < n ? requestAnimationFrame(f) : r(med(d)); }); });
async function files() {   // сеть не меряем: кадры скачаны до начала
  const L = (await (await fetch('assets/views.json')).json()).tall, l = [...new Set(Object.values(L).flatMap(d => [d.file, d.live]).filter(Boolean)), 'plates-a.webp', 'plates-b.webp', 'room.txt', 'three.module.min.js']; let i = 0, n = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (i < l.length) { await fetch('assets/' + l[i++]).then(r => r.arrayBuffer()).catch(() => {}); $('#bar').textContent = `Скачиваю комнату: ${Math.round(++n / l.length * 100)}%`; } }));
}
async function run() {
  $('#card').hidden = true; $('#bar').hidden = false; lock(); S ||= fresh(); save();
  if (!S.hz) S.hz = +(await beat(40)).toFixed(1); await files(); let spent = [];
  while (S.at < ORDER.length) {
    await visible(); const left = ORDER.length - S.at, each = spent.length ? mean(spent) : SCROLL + 9000, m = Math.ceil(left * each / 60000);
    $('#bar').textContent = `Проход ${S.at + 1} из ${ORDER.length}, осталось ${m > 1 ? `около ${m} мин` : 'меньше минуты'}. Не трогайте экран.`;
    const t = performance.now(); S.now = S.at; save(); const r = await pass(ORDER[S.at]); S.now = null;
    if (r === 'hidden') { save(); continue; }      // страницу сворачивали: проход повторяем
    if (!r) { S.bad++; S.miss = (S.miss || 0) + 1; if (S.miss < 2) { save(); continue; } } S.miss = 0;
    if (r && S.at >= WARM) S.runs.push({ ...r, round: S.round, at: S.at }); else if (r) S.warm = r; spent.push(performance.now() - t); S.at++; save();
  }
  S.took = Date.now() - S.began; save(); try { await wake?.release(); } catch {} show();
}

/* ---------- Итог ---------- */
const T95 = [0, 12.7, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.1, 2.09, 2.09];
const of = id => S.runs.filter(r => r.id === id);
// Разница заметна, если она больше случайного разброса между одинаковыми проходами
function versus(ids) {
  const g = ids.map(id => of(id).map(r => r.all.q)), n = g.map(a => a.length), df = n.reduce((a, b) => a + b, 0) - g.filter(a => a.length).length; if (n.some(x => x < 2)) return null;
  const sd = Math.sqrt(g.reduce((s, a) => s + a.reduce((q, x) => q + (x - mean(a)) ** 2, 0), 0) / df), t = T95[Math.min(df, 20)];
  return (x, y) => { const i = ids.indexOf(x), j = ids.indexOf(y), d = mean(g[i]) - mean(g[j]), need = Math.max(3, t * sd * Math.sqrt(1 / n[i] + 1 / n[j])); return { d, need, sure: Math.abs(d) > need }; };
}
function words() {
  if (NEW) { const v = versus(ONE); if (!v) return ['Проходов не хватило, повторите замер.', '']; const x = v('now', 'was'); return [x.sure ? `стало ${x.d > 0 ? 'плавнее' : 'хуже'} на ${Math.abs(Math.round(x.d))}.` : 'заметной разницы нет.', '']; }
  const v = versus(ONE), s = versus(TWO), r = x => Math.abs(Math.round(x)); let one = 'Проходов не хватило, повторите замер.', two = one;
  if (v) { const A = v('c', 'a'), B = v('c', 'b'), say = (x, n) => x.sure ? `${x.d > 0 ? 'лучше' : 'хуже'} ${n} на ${r(x.d)}` : `как ${n === 'первой' ? 'первая' : 'вторая'}`; one = `Нынешняя ${say(A, 'первой')} и ${say(B, 'второй')}.`; if (!A.sure && !B.sure) one = 'Заметной разницы между версиями нет.'; }
  if (s) { const L = [['walls', 'без чистых стен'], ['smooth', 'без сглаживания'], ['canvas', 'с малым холстом']].map(([id, n]) => [n, s(id, 'base')]), up = L.filter(x => x[1].sure && x[1].d > 0).sort((x, y) => y[1].d - x[1].d), down = L.filter(x => x[1].sure && x[1].d < 0); two = up.length ? 'Плавнее ' + up.map(([n, x]) => `${n} на ${r(x.d)}`).join(', ') + '.' : 'Ни одна из трёх вещей заметно не мешает.'; if (down.length) two += ' Хуже ' + down.map(([n, x]) => `${n} на ${r(x.d)}`).join(', ') + '.'; }
  return [one, two];
}
function table(ids) {
  const g = ids.map(of), c = (f, k = 0) => g.map(a => a.length ? mean(a.map(f)).toFixed(k).replace('.', ',') : '?'), t = document.createElement('table');
  const span = g.map(a => a.length ? `${Math.round(Math.min(...a.map(r => r.all.q)))}–${Math.round(Math.max(...a.map(r => r.all.q)))}` : '?');
  const rows = [['h', '', ...ids.map(i => KINDS[i].name)], ['big', 'Плавность из 100', ...c(r => r.all.q)], ['', 'разброс', ...span], ['', 'Кадров в секунду', ...c(r => r.all.fps)], ['', 'Счёт на кадр, мс', ...c(r => r.all.js, 1)], ['', 'Долгий кадр, мс', ...c(r => r.all.max)], ...ids === ONE ? [['', 'Чёткость', ...c(r => r.all.sharp, 1)]] : [], ...NEW ? [['cut', 'Стоим в комнате, кадров', ...c(r => r.rest?.fps || 0)], ['', 'Чёткость, когда стоим', ...c(r => r.rest?.sharp || 0, 1)]] : [],
    ...PARTS.map(([n], i) => [i ? '' : 'cut', n, ...g.map(a => { const q = a.map(r => r.parts[i]?.q).filter(x => x != null); return q.length ? Math.round(mean(q)) : '?'; })])];
  for (const [k, ...r] of rows) { const tr = t.insertRow(); tr.className = k; for (const x of r) tr.insertCell().textContent = x; } return t;
}
const el = (n, t, k) => { const e = document.createElement(n); e.textContent = t; if (k) e.className = k; return e; };
function show() {
  $('#bar').hidden = true; $('#card').hidden = false; $('#card').classList.add('res'); $('#start').hidden = true; const D = $('#done'); D.hidden = false; D.textContent = ''; const [one, two] = words(), n1 = of(ONE[0]).length, n2 = NEW ? of('now').length : of('base').length;
  D.append(el('h2', 'Готово. Сделайте снимок этого экрана.'), el('h3', (NEW ? 'Итог: ' : 'Версии: ') + one), table(ONE), ...NEW ? [] : [el('h3', 'Что мешает: ' + two), table(TWO)]);
  const early = S.runs.filter(r => r.id === (NEW ? 'now' : 'c')).map(r => Math.round(r.all.q)).join(', ');
  D.append(el('small', `${NEW ? '«Стало»' : 'Нынешняя'} по порядку: ${early}. Проходов: ${n1} и ${n2}, сбоев ${S.bad + S.crash}. Экран ${innerWidth}×${innerHeight}, плотность ${devicePixelRatio}, такт ${String(S.hz).replace('.', ',')} мс, ${Math.round(S.took / 60000)} мин.`));
  const b = el('div', '', 'btns'), copy = el('button', 'Скопировать данные'), more = el('button', 'Повторить'); b.append(copy, more); D.append(b);
  copy.onclick = async () => { const s = JSON.stringify({ screen: [innerWidth, innerHeight, devicePixelRatio], hz: S.hz, bad: S.bad, crash: S.crash, warm: S.warm, runs: S.runs }); try { await navigator.clipboard.writeText(s); copy.textContent = 'Скопировано'; } catch { const a = document.createElement('textarea'); a.value = s; D.append(a); a.select(); } };
  more.onclick = () => { S.at = WARM; S.round++; S.began = Date.now(); save(); D.hidden = true; $('#card').classList.remove('res'); run(); };      // проходы добавляются к прежним, итог точнее
  window.total = { one, two, S };
}

/* ---------- Начало ---------- */
const warn = t => { $('#warn').hidden = false; $('#warn').textContent = t; };
if (NEW) { $('#done').classList.add('few'); $('#mins').textContent = 'около 4 минут'; }
$('#go').onclick = () => run();
if (S && S.at >= ORDER.length) show();
else {
  if (S && S.now != null) { S.crash++; S.miss = (S.miss || 0) + 1; if (S.miss >= 2) { S.at++; S.miss = 0; } S.now = null; save(); }      // браузер перезагрузил страницу посреди прохода
  if (S && S.at) { $('#go').textContent = 'Продолжить'; warn(`Замер прервался на проходе ${S.at + 1}. Нажмите «Продолжить», готовое сохранилось.`); }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) warn('На телефоне включено «Уменьшение движения», комната не откроется. Выключите его в Настройках: Универсальный доступ, Движение.');
  else if (innerWidth > innerHeight && matchMedia('(pointer:coarse)').matches) warn('Поверните телефон вертикально.');
  else sl(500).then(() => beat(40)).then(t => { if (t > 25 && !S?.at) warn('Телефон рисует только 30 кадров в секунду. Похоже, включён режим энергосбережения: выключите его и обновите страницу, иначе замер будет неверным.'); });
}
