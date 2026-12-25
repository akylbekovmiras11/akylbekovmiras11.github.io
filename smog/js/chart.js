// График PM2.5 по часам: четыре района, подсказка, линия ориентира ВОЗ.
export const LINES = { len: '#6fb7ff', per: '#f4c95d', sve: '#ff8a7a', okt: '#7fd8b4' };
const NS = 'http://www.w3.org/2000/svg', H = 36e5, $ = i => document.getElementById(i);
let last = null, geom = null;
const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
const fmt = (t, o) => new Date(t).toLocaleString('ru-RU', { timeZone: 'Asia/Bishkek', ...o });

export function drawChart(o) {
  if (o) last = o; if (!last) return; const { history, L, name, range, off } = last;
  const box = $('chart'), svg = box.querySelector('svg'), none = $('cnone'), W = box.clientWidth, HT = W < 600 ? 300 : 400, m = { l: 44, r: W < 600 ? 12 : 116, t: 16, b: 34 };
  svg.setAttribute('viewBox', `0 0 ${W} ${HT}`); svg.style.height = HT + 'px'; svg.replaceChildren(); geom = null; $('ctip').hidden = true;
  const all = (history?.rows ?? []).map(r => [new Date(r[0]).getTime(), ...r.slice(1)]), end = all.length ? all.at(-1)[0] : Date.now(), rows = all.filter(r => r[0] > end - range * H);
  const ids = (history?.ids ?? []).filter(i => !off.includes(i)), empty = rows.length < 2; none.hidden = !empty; none.textContent = L.noHist; svg.style.display = empty ? 'none' : ''; if (empty) return;
  const t0 = rows[0][0], t1 = end, col = i => history.ids.indexOf(i) + 1, top = Math.max(30, ...rows.flatMap(r => ids.map(i => r[col(i)] ?? 0))) * 1.06;
  const step = [10, 25, 50, 100, 200].find(s => top / s <= 6) ?? 500, x = t => m.l + (t - t0) / (t1 - t0) * (W - m.l - m.r), y = v => HT - m.b - v / top * (HT - m.t - m.b);
  for (let v = 0; v <= top; v += step) { svg.append(el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: '#ffffff1c' })); svg.append(el('text', { x: m.l - 9, y: y(v) + 5, 'text-anchor': 'end' }, v)); }
  const span = (t1 - t0) / H, tick = [3, 6, 12, 24, 48, 96, 168].find(s => span / s <= (W < 600 ? 4 : 9)) ?? 168, off6 = 6 * H;
  for (let t = Math.ceil((t0 + off6) / (tick * H)) * tick * H - off6; t <= t1; t += tick * H) { const px = x(t); if (px > W - m.r - 14 || px < m.l + 14) continue; svg.append(el('text', { x: px, y: HT - 9, 'text-anchor': 'middle' }, fmt(t, tick < 24 ? { hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: '2-digit' }))); }
  const ends = [];
  for (const i of ids) { let d = '', prev = null; for (const r of rows) { const v = r[col(i)]; if (v == null) { prev = null; continue; } d += `${prev && r[0] - prev <= 3 * H ? 'L' : 'M'}${x(r[0]).toFixed(1)} ${y(v).toFixed(1)}`; prev = r[0]; ends[i] = [x(r[0]), y(v)]; }
    svg.append(el('path', { d, fill: 'none', stroke: LINES[i], 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' })); }
  svg.append(el('line', { x1: m.l, x2: W - m.r, y1: y(15), y2: y(15), stroke: '#e8edf2', 'stroke-dasharray': '5 5' }));
  if (W >= 600) { svg.append(el('text', { x: W - m.r + 10, y: y(15) + 5, class: 'hi' }, L.who)); const s = ids.filter(i => ends[i]).map(i => ({ i, y: ends[i][1] })).sort((a, b) => a.y - b.y); s.forEach((q, k) => { if (k && q.y < s[k - 1].y + 19) q.y = s[k - 1].y + 19; }); for (const q of s) svg.append(el('text', { x: W - m.r + 10, y: q.y + 5, style: `fill:${LINES[q.i]}`, class: 'hi' }, name(q.i))); }
  else svg.append(el('text', { x: W - m.r, y: y(15) - 7, 'text-anchor': 'end', class: 'hi' }, L.who));
  const cur = el('line', { y1: m.t, y2: HT - m.b, stroke: '#e8edf2', opacity: 0 }); svg.append(cur); geom = { rows, ids, col, x, cur, W, L, name };
}
function move(e) { if (!geom) return; const b = $('chart').getBoundingClientRect(), px = e.clientX - b.left; let r = geom.rows[0]; for (const q of geom.rows) if (Math.abs(geom.x(q[0]) - px) < Math.abs(geom.x(r[0]) - px)) r = q;
  const X = geom.x(r[0]), T = $('ctip'); geom.cur.setAttribute('x1', X); geom.cur.setAttribute('x2', X); geom.cur.setAttribute('opacity', .5);
  const h = document.createElement('strong'); h.textContent = fmt(r[0], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  T.replaceChildren(h, ...geom.ids.map(i => { const d = document.createElement('div'), a = document.createElement('span'), v = document.createElement('b'), n = r[geom.col(i)]; a.textContent = geom.name(i); v.textContent = n == null ? '–' : `${String(n).replace('.', ',')} · ${Math.round(n / 15 * 100)}%`; d.style.setProperty('--c', LINES[i]); d.append(a, v); return d; }));
  T.hidden = false; T.style.left = Math.max(0, Math.min(X + 14, geom.W - T.offsetWidth)) + 'px'; if (X + 14 + T.offsetWidth > geom.W) T.style.left = Math.max(0, X - T.offsetWidth - 14) + 'px'; }
const c = $('chart'); c.addEventListener('pointermove', move); c.addEventListener('pointerdown', move);
c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { $('ctip').hidden = true; geom?.cur.setAttribute('opacity', 0); } });
