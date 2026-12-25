import { IDS, PERIODS, LAST, CITY_NOW, PDK, SOURCES, WHO_DAY, FRESH_HOURS, LIGHTS, state, set, subscribe, percent, reading, city, band, color, css } from './store.js';
import { NAMES, S, KY } from './i18n.js';

const $ = i => document.getElementById(i), all = q => [...document.querySelectorAll(q)];
const hot = self.claude?.hot, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const GRAY = 'rgb(150,160,172)', LIGHT = { g: 'var(--grn)', o: 'var(--org)', r: '#ff6a66' };
const t = () => S[state.lang], name = id => NAMES[state.lang][id];
const local = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const num = v => String(v).replace('.', ',');
let scene = null, geo = null, isFlat = false;

all('[data-i]').forEach(e => { e._ru = e.textContent; });
if (!IDS.includes(state.sel)) state.sel = 'sve';
if (!PERIODS[state.mode] && state.mode !== 'own') state.mode = LAST;

const btn = (cls, text, on) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text || ''; b.onclick = on; return b; };
const pickDistrict = id => { set({ sel: id }); scene?.select(id, true); };
const tabs = [], labels = {}, rows = {};
for (const box of [$('tabs'), $('tabs2')]) for (const id of IDS) { const b = btn('', '', () => pickDistrict(id)); b._id = id; tabs.push(b); box.append(b); }
for (const m of [...Object.keys(PERIODS).reverse(), 'own']) { const b = btn('', '', () => { set({ mode: m }); if (m === 'own' && !Object.keys(state.own).length) $('own').scrollIntoView({ block: 'center' }); }); b._m = m; $('modes').append(b); }
for (const id of IDS) { const b = btn('lb', '', () => pickDistrict(id)); b.tabIndex = -1; b.append(document.createElement('span'), document.createElement('b')); $('labels').append(b); labels[id] = b;
  const r = btn('row', '', () => pickDistrict(id)); r.innerHTML = '<span class="nm"></span><span class="t"><i class="f"></i></span><span class="v"><b></b><small></small></span>'; $('bars').append(r); rows[id] = r;
  $('fD').append(new Option('', id)); }
{ const a = document.createElement('div'); a.className = 'ax'; a.innerHTML = '<i></i><div><span></span></div><i></i>'; $('bars').append(a); }
$('rings').innerHTML = '<i></i>'.repeat(18);

// Плавный счётчик
function count(el, to, suffix = '') { cancelAnimationFrame(el._r); const from = el._v ?? 0; el._v = to; if (to == null) { el.textContent = '–'; return; }
  if (calm || from === to) { el.textContent = num(to) + suffix; return; } const t0 = performance.now();
  const f = n => { const k = Math.min(1, (n - t0) / 900), v = from + (to - from) * (1 - (1 - k) ** 3); el.textContent = (k < 1 ? Math.round(v) : num(to)) + suffix; if (k < 1) el._r = requestAnimationFrame(f); }; el._r = requestAnimationFrame(f); }
const when = r => { if (!r) return t().noData; if (r.archive) return `${r.period[state.lang]}, ${t().type[r.period.type]}`; const d = new Date(r.time), m = Math.max(0, Math.round((Date.now() - d) / 6e4)); return `${d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}, ${t().ago(m)}`; };

const link = (u, s) => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = s; return a; };
function render() {
  const L = t(), R = Object.fromEntries(IDS.map(id => [id, reading(id)])), c = city(), r = R[state.sel];
  document.documentElement.lang = state.lang;
  all('[data-i]').forEach(e => { e.textContent = state.lang === 'ky' ? KY[e.dataset.i] ?? e._ru : e._ru; });
  all('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === state.lang));
  const tag = c ? c.kind : 'OFFLINE'; $('mode').textContent = tag; $('mode').classList.toggle('own', state.mode === 'own');
  for (const b of tabs) { b.textContent = name(b._id); b.setAttribute('aria-pressed', b._id === state.sel); b.style.setProperty('--c', R[b._id] ? css(R[b._id].pm) : GRAY); }
  for (const b of $('modes').children) { b.textContent = b._m === 'own' ? L.own : PERIODS[b._m][state.lang]; b.setAttribute('aria-pressed', b._m === state.mode); }

  // Первый экран
  $('hPmL').textContent = L.heroPm(c ? c.n : 0); count($('hPm'), c && c.pm); count($('hPct'), c && percent(c.pm), '%');
  $('hSt').textContent = c ? L.st[band(c.pm)] : L.noData; $('hUp').textContent = c ? when(c) : L.noData;
  $('hero').style.setProperty('--c', c ? css(c.pm) : GRAY);

  // Панель района
  const P = $('panel'); P.style.setProperty('--c', r ? css(r.pm) : GRAY); $('pName').textContent = L.district(name(state.sel));
  count($('pPct'), r && percent(r.pm), '%'); $('pOf').textContent = r ? `${L.of} · ${r.archive ? r.period[state.lang] : when(r).slice(0, 12)}` : ''; $('pSt').textContent = r ? r.fresh || r.archive ? L.st[band(r.pm)] : `${L.stale}. ${L.st[band(r.pm)]}` : L.noData;
  $('pPm').textContent = r ? `${num(r.pm)} ${L.unit}` : '–'; $('pTime').textContent = when(r); $('pSrc').replaceChildren(r ? r.archive ? link(r.period.url, L.src0) : r.source : '–');
  const D = geo?.districts.find(d => d.id === state.sel); $('gis').href = D ? `https://2gis.kg/bishkek?m=${D.ll[0]}%2C${D.ll[1]}%2F12.5` : 'https://2gis.kg/bishkek';

  // Метки, шкала
  const max = Math.max(100, ...IDS.map(id => R[id] ? R[id].pm : 0)) * 1.04, pc = v => v / max * 100;
  for (const id of IDS) { const q = R[id], col = q ? css(q.pm) : GRAY, l = labels[id], w = rows[id];
    l.style.setProperty('--c', col); l.children[0].textContent = name(id); l.children[1].textContent = q ? percent(q.pm) + '%' : '–';
    w.style.setProperty('--c', col); w.style.setProperty('--who', pc(WHO_DAY) + '%'); w.setAttribute('aria-pressed', id === state.sel);
    const f = w.querySelector('.f'), W = q ? pc(q.pm) : 0; f.style.width = W + '%'; f.style.setProperty('--tw', 1e4 / Math.max(W, .1) + '%'); [15, 35, 55, 100].forEach((v, i) => f.style.setProperty('--w' + i, pc(v) + '%'));
    w.querySelector('.nm').textContent = name(id); w.querySelector('.v b').textContent = q ? percent(q.pm) + '%' : '–'; w.querySelector('small').textContent = q ? `${num(q.pm)} ${L.unit}` : L.noData; }
  const ax = document.querySelector('.ax span'); ax.style.left = pc(WHO_DAY) + '%'; ax.textContent = state.lang === 'ky' ? 'ДССУнун суткалык чеги, 15 мкг/м³' : 'Суточный ориентир ВОЗ, 15 мкг/м³';
  $('calc').textContent = r ? L.calc(num(r.pm), percent(r.pm)) : '–'; $('mean').textContent = r ? L.mean(num(Math.round(r.pm / WHO_DAY * 10) / 10), percent(r.pm)) : `${L.district(name(state.sel))}: ${L.noData}`;

  // Совет дня
  const ok = r && (r.fresh || r.archive), b = ok ? band(r.pm) : 0, A = $('advice'); A.classList.toggle('none', !ok); A.style.setProperty('--c', ok ? css(r.pm) : GRAY);
  $('aHead').textContent = ok ? L.adviceHead[b] : L.adviceNone;
  $('aValid').textContent = ok ? r.archive ? L.validArc(r.period[state.lang]) : L.validOwn(new Date(+new Date(r.time) + FRESH_HOURS * 36e5).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })) : L.adviceNoneSub;
  all('#recs article').forEach(e => { const k = e.dataset.k, x = LIGHTS[k][b]; e.style.setProperty('--c', ok ? LIGHT[x] : GRAY); e.querySelector('strong').textContent = ok ? L.light[x] : L.noData; e.querySelector('p').textContent = ok ? L[k][b] : ''; });

  // Показатель по городу за сегодня
  const age = (Date.now() - new Date(CITY_NOW.time)) / 36e5, nowOk = age >= 0 && new Date(CITY_NOW.time).toDateString() === new Date().toDateString();
  for (const e of all('.now')) { e.hidden = !nowOk; if (nowOk) e.replaceChildren(L.now(num(CITY_NOW.pm), percent(CITY_NOW.pm), new Date(CITY_NOW.time).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bishkek' })) + (e.dataset.adv ? '. ' + L.nowAdv : ''), ' ', link(CITY_NOW.url, L.nowSrc)); }

  // История по сводкам
  const top = Math.max(...Object.values(PERIODS).flatMap(p => Object.values(p.x))) * PDK;
  $('hist').replaceChildren(...Object.entries(PERIODS).map(([k, p]) => { const b = btn('per', '', () => set({ mode: k })); b.setAttribute('aria-pressed', k === state.mode); const g = document.createElement('span'); g.className = 'g';
    for (const id of IDS) { const v = p.x[id] * PDK, c = document.createElement('span'), n = document.createElement('b'), i = document.createElement('i'), s = document.createElement('small'); n.textContent = Math.round(v); i.style.height = v / top * 86 + '%'; c.style.setProperty('--c', css(v)); s.textContent = name(id).slice(0, 3) + '.'; s.title = name(id); const h = document.createElement('span'); h.className = 'h'; h.append(n, i); c.append(h, s); g.append(c); }
    const d = document.createElement('strong'), y = document.createElement('em'); d.textContent = p[state.lang]; y.textContent = L.type[p.type]; b.append(g, d, y); return b; }));

  // Источники
  $('srcs').replaceChildren(...SOURCES.map(s => { const d = document.createElement('div'); d.className = s.status; const e = document.createElement('em'), n = document.createElement('strong'), p = document.createElement('p'), z = document.createElement('span');
    e.textContent = s.status === 'PLAN' ? 'OFFLINE' : s.status; p.textContent = L.src[s.id][1]; z.textContent = L.stat[s.status];
    if (s.url) { const a = document.createElement('a'); a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = L.src[s.id][0]; n.append(a); } else n.textContent = L.src[s.id][0];
    d.append(e, n, p, z); return d; }));
  $('legend').replaceChildren(...['LIVE', 'DELAYED', 'LIMITED', 'OFFLINE'].flatMap((k, i) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = L.leg[i]; const d = document.createElement('div'); d.append(a, b); return [d]; }));
  [...$('fD').options].forEach(o => { o.textContent = name(o.value); }); $('clr').hidden = !Object.keys(state.own).length;
  $('fx').textContent = state.fx ? L.fxOn : L.fxOff; $('load').lastElementChild.textContent = L.loading;

  scene?.data(Object.fromEntries(IDS.map(id => [id, { pm: R[id] ? R[id].pm : null, c: color(R[id] ? R[id].pm : null) }])), c ? c.pm : null);
  scene?.select(state.sel); if (isFlat) flat(R);
  requestAnimationFrame(layout);
}

// Плоская карта, если WebGL недоступен
function flat(R) { const s = $('flat'); s.setAttribute('viewBox', '-20 -18 40 34'); s.innerHTML = geo.districts.map(d => `<path data-id="${d.id}" d="${d.rings.map(r => 'M' + r.map(p => `${p[0]} ${-p[1]}`).join('L') + 'Z').join('')}" fill="${R[d.id] ? css(R[d.id].pm) : GRAY}" fill-opacity="${d.id === state.sel ? .75 : .4}" stroke="#e8edf2" stroke-width=".06"/>`).join(''); s.onclick = e => e.target.dataset.id && pickDistrict(e.target.dataset.id); }

function layout() { const phone = innerWidth <= 860, h = $('panel').offsetHeight; $('ui').style.setProperty('--ph', h + 'px');
  if (phone) { const free = innerHeight - h - 60, top = 104 + document.querySelector('.intro').offsetHeight + 10; scene?.pan(0, (top + free) / 2 - innerHeight / 2); } else scene?.pan(-170, 52); }

// Прокрутка ведёт камеру из города к карте
const stage = $('stage'), pin = document.querySelector('.pin');
function scrolled() { const p = Math.min(1, Math.max(0, scrollY / (innerHeight * 1.1))); scene?.progress(p); pin.classList.toggle('m', p > .72); $('bar').classList.toggle('on', scrollY > stage.offsetHeight - innerHeight * .9); $('hero').style.transform = calm ? '' : `translateY(${-p * 60}px)`; }
addEventListener('scroll', scrolled, { passive: true }); addEventListener('resize', () => { layout(); scrolled(); });

all('.lang button').forEach(b => { b.onclick = () => set({ lang: b.dataset.lang }); });
$('zin').onclick = () => scene?.zoom(.8); $('zout').onclick = () => scene?.zoom(1.25); $('rl').onclick = () => scene?.rotate(-.4); $('rr').onclick = () => scene?.rotate(.4);
let topv = false; $('north').onclick = () => { topv = !topv; scene?.view(topv ? 'top' : 'map'); };
$('fx').onclick = () => { set({ fx: !state.fx }); scene?.fx(state.fx); };

// Форма замера
const bad = (el, m) => { $('msg').className = 'bad'; $('msg').textContent = m; el.focus(); };
$('own').onsubmit = e => { e.preventDefault(); const L = t(), raw = $('fPm').value.trim().replace(',', '.'), pm = Number(raw), time = new Date($('fT').value), src = $('fS').value.trim();
  if (!raw || !(pm >= 0 && pm <= 1000)) return bad($('fPm'), L.errPm); if (isNaN(time) || time > Date.now() + 6e4) return bad($('fT'), L.errTime); if (!src) return bad($('fS'), L.errSrc);
  const id = $('fD').value; set({ mode: 'own', sel: id, own: { ...state.own, [id]: { pm: Math.round(pm * 10) / 10, time: time.toISOString(), source: src } } }); scene?.select(id, true);
  $('msg').className = ''; $('msg').textContent = L.saved(name(id)); $('fPm').value = ''; $('map').scrollIntoView(); };
$('clr').onclick = () => { set({ own: {}, mode: LAST }); $('msg').textContent = ''; };
$('fT').value = local(new Date()); $('fT').max = local(new Date()); $('fD').value = state.sel;
let touched = false; $('fT').oninput = () => { touched = true; }; $('own').addEventListener('focusin', () => { $('fT').max = local(new Date()); if (!touched) $('fT').value = local(new Date()); });
hot?.snapshot?.(() => ({ d: $('fD').value, p: $('fPm').value, s: $('fS').value, t: touched ? $('fT').value : '' }));
hot?.ready?.(d => { if (!d || !d.d) return; $('fD').value = d.d; $('fPm').value = d.p; $('fS').value = d.s; if (d.t) { touched = true; $('fT').value = d.t; } });

subscribe(render); render(); setInterval(render, 6e4);

// Загрузка сцены
try {
  const names = ['districts', 'buildings', 'roads', 'terrain'], sizes = [7, 201, 11, 43], got = [0, 0, 0, 0], D = {};
  const prog = () => $('load').style.setProperty('--p', 8 + got.reduce((a, b) => a + b, 0) / 262 * 62 + '%');
  await Promise.all(names.map(async (n, i) => { const r = await fetch(`data/${n}.json`); if (!r.ok) throw new Error(n + ' ' + r.status); D[n] = await r.json(); got[i] = sizes[i]; prog(); }));
  geo = D.districts; const { createScene } = await import('./scene.js'); $('load').style.setProperty('--p', '90%');
  try {
    const v = { x: 0 }; let vec;
    scene = createScene($('city'), D, {
      pick: pickDistrict,
      hover(id, x, y) { const T = $('tip'); if (!id) { T.hidden = true; return; } const r = reading(id), L = t(); T.hidden = false; T.style.setProperty('--c', r ? css(r.pm) : GRAY); T.replaceChildren(name(id), document.createElement('br')); const b = document.createElement('b'); b.textContent = r ? percent(r.pm) + '%' : '–'; T.append(b, document.createElement('br'), r ? `PM2.5: ${num(r.pm)} ${L.unit}` : L.noData, document.createElement('br'), r ? L.stShort[band(r.pm)] : ''); T.style.left = Math.min(x + 18, innerWidth - T.offsetWidth - 12) + 'px'; T.style.top = y + 18 + 'px'; },
      frame(k) { if (k < .7) return; const w = innerWidth, h = pin.clientHeight; vec ||= scene.vec();
        for (const id of IDS) { scene.label(id, vec); const e = labels[id]; e.style.transform = `translate(${(vec.x + 1) / 2 * w}px,${(1 - vec.y) / 2 * h}px) translate(-50%,-100%)`; }
        $('ndl').style.transform = `rotate(${180 - scene.az * 180 / Math.PI}deg)`; }
    });
    scene.still(calm); if (!state.fx) scene.fx(false); render(); scene.select(state.sel); scrolled(); scene.jump(Math.min(1, scrollY / (innerHeight * 1.1)));
    new IntersectionObserver(([e]) => e.isIntersecting ? scene.start() : scene.stop()).observe(pin); self.__scene = scene;
  } catch (e) { console.error(e); isFlat = true; $('flat').removeAttribute('hidden'); $('city').hidden = true; document.querySelector('.tools').hidden = true; $('labels').hidden = true; document.querySelector('.hint').textContent = t().noGl; render(); }
} catch (e) { console.error(e); }
$('load').classList.add('off');
