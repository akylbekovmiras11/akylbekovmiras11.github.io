// Единый слой данных. Карта, шкала, советы и источники читают показатели только отсюда.
// Чтобы подключить реальный источник, добавьте адаптер в SOURCES и вызывайте store.push(id, reading).
export const WHO_DAY = 15;            // мкг/м³, суточный ориентир ВОЗ 2021 года
export const FRESH_HOURS = 3;         // после этого срока совет не показываем
export const IDS = ['len', 'per', 'sve', 'okt'];

// Реальные сводки Кыргызгидромета по районам. x — во сколько раз PM2.5 отличается от нормы ПДК.
// Концентрация = x × 35 мкг/м³ (эту норму Гидромет называет в сводке за 9–15 октября 2026 года).
// Новая сводка: добавьте строку сюда, и карта, шкала, график и совет обновятся сами.
export const PDK = 35;
export const PERIODS = {
  o29: { ru: '29 октября, 08:00', ky: '29-октябрь, 08:00', type: 'moment', x: { len: .67, per: .81, sve: 1.21, okt: .60 }, url: 'https://24.kg/article/opasnye-chasticy-v-vozduhe-kyrgyzgidromet-soobshil-o-prevyshenii-normy' },
  o30: { ru: '30 октября', ky: '30-октябрь', type: 'day', x: { len: .34, per: .47, sve: .82, okt: .31 }, url: 'https://open.kg/news/political-news/133733-posle-vcherashnego-zagrjaznenija-vozduh-v-bishkeke-ochistilsja-dannye-kyrgyzgidrometa.html' },
  d03: { ru: '27 ноября – 3 декабря', ky: '27-ноябрь – 3-декабрь', type: 'week', x: { len: 1.33, per: 1.68, sve: 1.84, okt: 1.33 }, url: 'https://caravan-info.kg/ru/ecology/720608-bishkek-vozglavil-mirovoy-reyting-gorodov-s-samym-zagryaznennym-vozduhom-index-aqi-dostig-521.html' },
  d17: { ru: '11–17 декабря', ky: '11–17-декабрь', type: 'week', x: { len: 3.4, per: 3.91, sve: 4.2, okt: 3.31 }, url: 'https://24.kg/article/v-bishkeke-koncentraciya-chastic-pm25-prevysila-normu-v-42-raza' }
};

// Живые показания: GitHub Actions каждые полчаса пишет их в ветку smog-data. Если она недоступна, берём копию из data/.
const FEED = 'https://raw.githubusercontent.com/akylbekovmiras11/akylbekovmiras11.github.io/smog-data/';
export const HYDRO = 'https://www.meteo.kg/air-quality';
export let live = null, history = null;
async function pull(name) {
  for (const base of [FEED, 'data/']) try { const r = await fetch(base + name, { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch {}
  return null;
}
export async function refresh() {
  const [a, b] = await Promise.all([pull('live.json'), pull('history.json')]);
  if (a?.districts && (!live || a.fetched >= live.fetched)) live = a;
  if (b?.rows) history = b;
  subs.forEach(f => f());
}

export const SOURCES = [
  { id: 'hydro', status: 'LIVE',    url: HYDRO },
  { id: 'own',   status: 'LIMITED' },
  { id: 'move',  status: 'OFFLINE', url: 'https://24.kg/en/article/bishkek-in-smog-as-movegreen-air-sensor-network-shrinks' },
  { id: 'city',  status: 'PLAN',    url: 'https://timesca.com/bishkek-plans-18-air-quality-monitoring-stations-as-winter-smog-worsens/' }
];

const KEY = 'smog-bishkek-v2';
const subs = new Set();
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}

export const state = {
  mode: 'live', sel: 'sve', lang: 'ru', fx: true, own: {}, school: '', range: 24, off: [],
  ...saved
};

export function set(patch) {
  Object.assign(state, patch);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  subs.forEach(f => f());
}
export const subscribe = f => { subs.add(f); };
export const percent = pm => Math.round(pm / WHO_DAY * 100);

// Показатель района: { pm, kind, time, source, fresh } либо null, если данных нет.
export function reading(id) {
  if (state.mode === 'live') {
    const d = live?.districts[id]; if (!d) return null;
    const h = (Date.now() - new Date(d.time)) / 36e5;
    return { ...d, live: true, fresh: h <= FRESH_HOURS, kind: h > 1.75 ? 'DELAYED' : d.n < 3 ? 'LIMITED' : 'LIVE' };
  }
  const p = PERIODS[state.mode];
  if (p) return { pm: Math.round(p.x[id] * PDK * 10) / 10, kind: 'DELAYED', archive: true, period: p, time: null, fresh: false };
  const r = state.own[id];
  if (!r) return null;
  const age = (Date.now() - new Date(r.time).getTime()) / 36e5;
  const fresh = age <= FRESH_HOURS;
  return { ...r, kind: fresh ? 'LIMITED' : 'DELAYED', fresh };
}
export function city() {
  const all = IDS.map(reading).filter(Boolean);
  if (!all.length) return null;
  return { pm: Math.round(all.reduce((s, r) => s + r.pm, 0) / all.length * 10) / 10, n: all.length,
    fresh: all.every(r => r.fresh), kind: ['DELAYED', 'LIMITED', 'LIVE'].find(k => all.some(r => r.kind === k)),
    archive: all[0].archive, period: all[0].period, time: all.map(r => r.time).filter(Boolean).sort()[0] || null };
}

// Уровни для советов. Границы 35,5 / 55,5 / 125,5 взяты из школьных рекомендаций
// департамента здравоохранения штата Вашингтон и шкалы EPA. 15 — ориентир ВОЗ.
// 251 — «высшая опасность» в шкале Кыргызгидромета.
export function band(pm) { return pm <= 15 ? 0 : pm < 35.5 ? 1 : pm < 55.5 ? 2 : pm < 125.5 ? 3 : pm < 251 ? 4 : 5; }
// g / o / r для прогулки, физкультуры и окон
export const LIGHTS = { walk: 'ggorrr', pe: 'ggorrr', win: 'ggorrr' };

const RAMP = [[0, 101, 201, 154], [15, 101, 201, 154], [35, 226, 196, 96], [55, 255, 155, 66], [100, 255, 69, 69], [250, 232, 44, 62], [420, 236, 52, 104]];
export function color(pm) {
  if (pm == null) return [96, 108, 122];
  for (let i = 1; i < RAMP.length; i++) if (pm <= RAMP[i][0]) {
    const a = RAMP[i - 1], b = RAMP[i], t = (pm - a[0]) / (b[0] - a[0]);
    return [1, 2, 3].map(j => Math.round(a[j] + (b[j] - a[j]) * t));
  }
  return RAMP.at(-1).slice(1);
}
export const css = pm => `rgb(${color(pm)})`;
