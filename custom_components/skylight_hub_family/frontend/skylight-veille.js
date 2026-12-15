/* Écran de veille du style Skylight (15 déc. 2026, l'utilisateur : « tout doit être ISO, mais chacun dans leur style »).
 *
 * Mêmes réglages que la veille du style Apple, gardés au même endroit sur l'appareil (localStorage « shf-apple-device ») :
 * plage programmée, délai d'inactivité, « bonjour » au réveil, cadran (Maison / Horloge), couleur de fond et photos
 * (IndexedDB « maison-photos », partagées avec le style Apple). Le rendu, lui, est celui de Skylight : grands chiffres à
 * empattements, cartes papier, et les photos posées dans un cadre blanc, comme sur un cadre Skylight.
 */

const DEV_KEY = 'shf-apple-device';
const HELLO_KEY = 'maison-hello';
export const SET0 = { sleep: { on: true, a: '22:00', b: '06:30' }, saver: 5, cdh: '3m', face: 'hv', wall: 'fuchsia', hello: 'jour', als: true, haWx: '' };
export const WALLS = {
  fuchsia: { n: 'Fuchsia', g: ['#3A1462', '#962266'], s: '#C9559C' },
  indigo: { n: 'Indigo', g: ['#0F1247', '#2F36A8'], s: '#5E66E0' },
  lagon: { n: 'Lagon', g: ['#032F2D', '#0F625D'], s: '#2E9C8E' },
  orange: { n: 'Orange', g: ['#5E1C01', '#A44606'], s: '#D46E16' },
};
export const CDH = { '1m': 31, '3m': 92, all: 366 };

const clone = (o) => JSON.parse(JSON.stringify(o));
export function devGet() {
  let d = {};
  try { d = (JSON.parse(localStorage.getItem(DEV_KEY) || '{}') || {}).set || {}; } catch (e) { d = {}; }
  const o = clone(SET0);
  for (const k of Object.keys(d)) if (d[k] != null) o[k] = d[k];
  if (!o.sleep || typeof o.sleep !== 'object') o.sleep = clone(SET0.sleep);
  if (!WALLS[o.wall]) o.wall = 'fuchsia';
  return o;
}
export function devSet(patch) {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(DEV_KEY) || '{}') || {}; } catch (e) { d = {}; }
  d.set = Object.assign(d.set || {}, patch);
  try { localStorage.setItem(DEV_KEY, JSON.stringify(d)); } catch (e) { /* plein */ }
  try { window.dispatchEvent(new CustomEvent('skylight-device-changed')); } catch (e) { /* ignore */ }
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toMin = (t) => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const pad = (n) => String(n).padStart(2, '0');
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const sod = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dLong = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/* même clé que les rappels et comptes à rebours des deux styles */
export const evKey = (title, s, allDay, rrule) => {
  const t = String(title || '').trim() || 'Sans titre';
  if (rrule) return `${t}|R|${rrule}|${allDay ? 'J' : hm(s)}`;
  return `${t}|${allDay ? isoDay(s) : isoDay(s) + 'T' + hm(s)}`;
};
const WX = { 'clear-night': '🌙', sunny: '☀️', partlycloudy: '⛅', cloudy: '☁️', fog: '🌫️', rainy: '🌧️', pouring: '🌧️', 'snowy-rainy': '🌨️', snowy: '❄️', hail: '🌨️', lightning: '⛈️', 'lightning-rainy': '⛈️', windy: '💨', 'windy-variant': '💨', exceptional: '⚠️' };
const EMO = [[/anniv/i, '🎂'], [/no[eë]l|r[ée]veillon/i, '🎄'], [/nouvel an|sylvestre/i, '🎆'], [/ski|luge/i, '⛷️'], [/vacances|plage|mer\b/i, '🏖️'], [/voyage|avion|vol\b/i, '✈️'], [/mariage/i, '💍'], [/concert|spectacle/i, '🎵'], [/rentr[ée]e|[ée]cole/i, '🎒'], [/match|foot|sport/i, '⚽']];
const emoOf = (t) => { const f = EMO.find(([r]) => r.test(t || '')); return f ? f[1] : '⭐'; };

export function inSleep(s) {
  const sl = (s || devGet()).sleep;
  if (!sl || !sl.on) return false;
  const a = toMin(sl.a), b = toMin(sl.b), m = nowMin();
  return a <= b ? (m >= a && m < b) : (m >= a || m < b);
}

/* photos de l'appareil, communes aux deux styles */
function photos() {
  return new Promise((res) => {
    try {
      const r = indexedDB.open('maison-photos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' });
      r.onerror = () => res([]);
      r.onsuccess = () => {
        try {
          const q = r.result.transaction('p', 'readonly').objectStore('p').getAll();
          q.onsuccess = () => res((q.result || []).sort((a, b) => (a.id < b.id ? -1 : 1)));
          q.onerror = () => res([]);
        } catch (e) { res([]); }
      };
    } catch (e) { res([]); }
  });
}
export async function photoList() { return photos(); }
export function photoAdd(files) {
  return new Promise((res) => {
    const r = indexedDB.open('maison-photos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' });
    r.onerror = () => res();
    r.onsuccess = () => {
      const tx = r.result.transaction('p', 'readwrite'); const st = tx.objectStore('p');
      [...files].forEach((f, i) => st.put({ id: 'p' + Date.now() + '-' + i, b: f }));
      tx.oncomplete = () => res(); tx.onerror = () => res();
    };
  });
}
export function photoDel(id) {
  return new Promise((res) => {
    const r = indexedDB.open('maison-photos', 1);
    r.onerror = () => res();
    r.onsuccess = () => { const tx = r.result.transaction('p', 'readwrite'); tx.objectStore('p').delete(id); tx.oncomplete = () => res(); tx.onerror = () => res(); };
  });
}

const CSS = `
:host{all:initial}
.v{position:fixed;inset:0;z-index:2147483000;overflow:hidden;color:#fff;font-family:Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;
  background:var(--bg);opacity:0;transition:opacity .6s ease;cursor:default;-webkit-tap-highlight-color:transparent;user-select:none}
.v.in{opacity:1}.v.out{opacity:0;transition-duration:.35s}
.v::before{content:'';position:absolute;inset:-20%;background:radial-gradient(closest-side,var(--s),transparent) 78% 12%/70% 70% no-repeat,radial-gradient(closest-side,rgba(255,255,255,.08),transparent) 10% 95%/60% 60% no-repeat;opacity:.75;animation:drift 40s ease-in-out infinite alternate}
@keyframes drift{to{transform:translate(-4%,3%) scale(1.05)}}
.v::after{content:'';position:absolute;inset:0;background:#000;opacity:0;transition:opacity 1.2s;pointer-events:none}
.v.night::after{opacity:.55}
.in2{position:relative;height:100%;display:grid;padding:max(28px,env(safe-area-inset-top)) max(28px,env(safe-area-inset-right)) max(28px,env(safe-area-inset-bottom)) max(28px,env(safe-area-inset-left));box-sizing:border-box}
.serif{font-family:Literata,"Iowan Old Style",Georgia,serif}
.clock{font-weight:500;letter-spacing:-.03em;line-height:.9;font-variant-numeric:tabular-nums}
.date{font-size:clamp(18px,2.6vmin,28px);opacity:.85;margin-top:12px;text-transform:capitalize}
.wx{font-size:clamp(17px,2.4vmin,24px);opacity:.85;margin-top:8px}
/* Horloge : tout au centre */
.f-big .in2{place-items:center;text-align:center}
.f-big .clock{font-size:clamp(96px,26vmin,300px)}
/* Maison : l'heure à gauche, la journée à droite (ou dessous sur un écran étroit) */
.f-hv .in2{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(20px,4vw,56px);align-items:center}
.f-hv .clock{font-size:clamp(84px,17vmin,210px)}
.side{display:grid;gap:14px;align-content:center;min-width:0}
.card{background:rgba(255,253,248,.94);color:#1F2328;border-radius:22px;padding:16px 18px;box-shadow:0 10px 30px rgba(0,0,0,.18)}
.card h3{margin:0 0 8px;font-family:Literata,"Iowan Old Style",Georgia,serif;font-weight:600;font-size:18px;letter-spacing:-.01em}
.ev{display:flex;gap:12px;align-items:center;padding:7px 0}.ev+.ev{border-top:1px solid #EDE8DF}
.ev i{width:6px;align-self:stretch;border-radius:3px;background:var(--c,#0A7CFF);flex:0 0 6px}
.ev b{display:block;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev small{display:block;font-size:13.5px;color:#7A7F8C;margin-top:1px}
.ev .t{min-width:0;flex:1}
.none{font-size:15px;color:#7A7F8C}
.cds{display:flex;flex-wrap:wrap;gap:8px}
.cd{display:flex;align-items:center;gap:8px;background:rgba(255,253,248,.94);color:#1F2328;border-radius:999px;padding:7px 14px 7px 10px;font-size:14.5px;box-shadow:0 6px 18px rgba(0,0,0,.14)}
.cd b{font-weight:700}
.ph{justify-self:center;background:#fff;padding:12px 12px 34px;border-radius:6px;box-shadow:0 16px 40px rgba(0,0,0,.3);transform:rotate(-2deg);max-width:100%}
.ph img{display:block;width:min(34vw,380px);aspect-ratio:4/3;object-fit:cover;border-radius:2px}
.dots{display:flex;gap:10px;margin-top:22px}.dots i{width:14px;height:14px;border-radius:50%;background:var(--c);box-shadow:0 0 0 2px rgba(255,255,255,.35)}
.hint{position:absolute;left:0;right:0;bottom:max(18px,env(safe-area-inset-bottom));text-align:center;font-size:14px;opacity:.6}
@media (max-width:760px),(orientation:portrait) and (max-width:1000px){
  .f-hv .in2{grid-template-columns:1fr;align-content:center}
  .f-hv .clock{font-size:clamp(84px,24vw,170px)}
  .ph img{width:min(70vw,360px)}
}
@media (prefers-reduced-motion:reduce){.v::before{animation:none}}
`;

export class SkylightVeille {
  constructor(ctx) {
    this.ctx = ctx; /* { hass(), profiles(), family(), cfg() } */
    this.el = null; this.last = Date.now(); this.timer = 0; this.tick = 0; this.cache = null; this.ph = []; this.phi = 0;
    this.mode = '';
    this._act = () => { this.last = Date.now(); };
    this._dev = () => { if (this.el) this.render(); };
  }

  start() {
    if (this.timer) return;
    ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach((t) => window.addEventListener(t, this._act, { capture: true, passive: true }));
    window.addEventListener('skylight-device-changed', this._dev);
    this.timer = setInterval(() => this.check(), 20000);
    this.last = Date.now();
  }

  stop() {
    clearInterval(this.timer); this.timer = 0;
    ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach((t) => window.removeEventListener(t, this._act, { capture: true }));
    window.removeEventListener('skylight-device-changed', this._dev);
    this.close(true);
  }

  /* Plage programmée : l'écran s'endort, et se rendort après une minute sans activité.
     Le reste du temps : après le délai d'inactivité choisi (0 = jamais). */
  check() {
    if (this.el || document.hidden) return;
    if (this.ctx.busy && this.ctx.busy()) return;
    const s = devGet(), idle = (Date.now() - this.last) / 60000;
    if (inSleep(s) && idle >= 1) this.open('night');
    else if (s.saver > 0 && idle >= s.saver) this.open('saver');
  }

  async open(mode = 'now') {
    if (this.el) return;
    this.mode = mode;
    const host = document.createElement('div');
    const sr = host.attachShadow({ mode: 'open' });
    sr.innerHTML = `<style>${CSS}</style><div class="v" role="dialog" aria-label="Écran de veille. Touchez pour revenir."></div>`;
    document.body.appendChild(host);
    this.el = host; this.sr = sr;
    const v = sr.querySelector('.v');
    const wake = (e) => { e.preventDefault(); this.close(); };
    v.addEventListener('pointerup', wake);
    v.addEventListener('keydown', wake);
    this.ph = await photos().then((l) => l.map((x) => URL.createObjectURL(x.b))).catch(() => []);
    this.render();
    requestAnimationFrame(() => v.classList.add('in'));
    this.tick = setInterval(() => { if (inSleep() && this.mode !== 'night') this.mode = 'night'; this.render(); }, 30000);
    this.load();
  }

  close(silent) {
    if (!this.el) return;
    clearInterval(this.tick); this.tick = 0;
    const host = this.el, v = this.sr.querySelector('.v');
    this.el = null; this.sr = null; this.last = Date.now();
    (this.ph || []).forEach((u) => URL.revokeObjectURL(u)); this.ph = [];
    v.classList.add('out');
    setTimeout(() => host.remove(), 380);
    if (!silent) this.hello();
  }

  /* « bonjour » au réveil : toujours, une fois par jour, ou jamais (même réglage que le style Apple) */
  async hello() {
    const m = devGet().hello || 'jour';
    if (m === 'jamais') return;
    if (m === 'jour') {
      const d = isoDay(new Date());
      let l = ''; try { l = localStorage.getItem(HELLO_KEY) || ''; } catch (e) { /* ignore */ }
      if (l === d) return;
      try { localStorage.setItem(HELLO_KEY, d); } catch (e) { /* ignore */ }
    }
    try {
      const fr = await import('/skylight-static/firstrun.js?v=0.6.38');
      fr.showHello(document.body, { style: 'skylight', family: this.ctx.family(), colors: this.ctx.profiles().map((p) => p.color).filter(Boolean) });
    } catch (e) { /* le réveil n'en dépend pas */ }
  }

  /* rendez-vous d'aujourd'hui et de demain, et comptes à rebours, lus dans les calendriers de la famille */
  async load() {
    if (this.cache && Date.now() - this.cache.at < 10 * 60000) return;
    const h = this.ctx.hass(); if (!h || !h.callApi) return;
    const profs = this.ctx.profiles();
    const cals = new Map();
    profs.forEach((p) => (Array.isArray(p.calendars) && p.calendars.length ? p.calendars : (p.calendar ? [p.calendar] : [])).forEach((c) => {
      if (!cals.has(c)) cals.set(c, []); cals.get(c).push(p);
    }));
    const s = devGet(), cfg = this.ctx.cfg() || {}, cdk = cfg.cal_countdowns || {};
    const from = sod(new Date()), days = Object.keys(cdk).length ? CDH[s.cdh] || 92 : 2;
    const to = new Date(from.getTime() + days * 864e5);
    const out = [];
    await Promise.all([...cals.entries()].map(async ([id, ps]) => {
      try {
        const l = await h.callApi('GET', `calendars/${id}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`);
        (l || []).forEach((e) => {
          const ad = !!(e.start && e.start.date && !e.start.dateTime);
          const st = new Date(ad ? e.start.date + 'T00:00:00' : (e.start.dateTime || e.start));
          out.push({ t: e.summary || 'Sans titre', s: st, ad, rr: e.rrule || '', ps });
        });
      } catch (e) { /* un calendrier indisponible n'empêche pas les autres */ }
    }));
    /* un même rendez-vous copié dans plusieurs calendriers n'apparaît qu'une fois */
    const seen = new Map();
    out.forEach((e) => { const k = e.t + '|' + e.s.getTime(); if (seen.has(k)) seen.get(k).ps.push(...e.ps); else seen.set(k, { ...e, ps: [...e.ps] }); });
    this.cache = { at: Date.now(), ev: [...seen.values()].sort((a, b) => a.s - b.s), cdk };
    if (this.el) this.render();
  }

  render() {
    if (!this.sr) return;
    const v = this.sr.querySelector('.v');
    const s = devGet(), w = WALLS[s.wall] || WALLS.fuchsia, face = s.face === 'big' ? 'big' : 'hv';
    v.style.setProperty('--bg', `linear-gradient(135deg,${w.g[1]},${w.g[0]})`);
    v.style.setProperty('--s', w.s);
    v.className = `v in f-${face}${this.mode === 'night' || inSleep(s) ? ' night' : ''}`;
    const now = new Date();
    const h = this.ctx.hass(), cfg = this.ctx.cfg() || {};
    const wxId = (s.haWx && h && h.states[s.haWx]) ? s.haWx : (cfg.weather_entity || Object.keys((h && h.states) || {}).find((k) => k.startsWith('weather.')) || '');
    const wst = wxId && h && h.states[wxId];
    const wx = wst && wst.attributes && wst.attributes.temperature != null ? `${WX[wst.state] || ''} ${Math.round(wst.attributes.temperature)}°` : '';
    const left = `<div><div class="clock serif">${hm(now)}</div><div class="date">${esc(dLong(now))}</div>${wx ? `<div class="wx">${esc(wx)}</div>` : ''}${face === 'hv' ? `<div class="dots">${this.ctx.profiles().map((p) => `<i style="--c:${esc(p.color || '#999')}"></i>`).join('')}</div>` : ''}</div>`;
    if (face === 'big') {
      v.innerHTML = `<div class="in2">${left}</div><div class="hint">Touchez l’écran pour revenir</div>`;
      return;
    }
    const ev = (this.cache && this.cache.ev) || [];
    const t0 = sod(now), t1 = new Date(t0.getTime() + 864e5), t2 = new Date(t0.getTime() + 2 * 864e5);
    const next = ev.filter((e) => (e.ad ? e.s >= t0 : e.s >= new Date(now.getTime() - 30 * 60000)) && e.s < t2).slice(0, 4);
    const evRow = (e) => `<div class="ev" style="--c:${esc((e.ps[0] && e.ps[0].color) || '#0A7CFF')}"><i></i><span class="t"><b>${esc(e.t)}</b><small>${e.s < t1 ? 'Aujourd’hui' : 'Demain'}${e.ad ? '' : ' · ' + hm(e.s)} · ${esc(e.ps.map((p) => p.name).join(', '))}</small></span></div>`;
    const cdk = (this.cache && this.cache.cdk) || {};
    const lim = new Date(t0.getTime() + (CDH[s.cdh] || 92) * 864e5);
    const cds = [], seenT = new Set();
    ev.forEach((e) => {
      if (e.s < t0 || e.s > lim || seenT.has(e.t)) return;
      if (!cdk[evKey(e.t, e.s, e.ad, e.rr)]) return;
      seenT.add(e.t);
      const n = Math.round((sod(e.s) - t0) / 864e5);
      cds.push(`<span class="cd"><span aria-hidden="true">${emoOf(e.t)}</span>${esc(e.t)} · <b>${n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : 'J-' + n}</b></span>`);
    });
    const ph = this.ph && this.ph.length ? this.ph[Math.floor(Date.now() / 60000) % this.ph.length] : '';
    v.innerHTML = `<div class="in2">${left}<div class="side">
      ${ph ? `<div class="ph"><img src="${ph}" alt=""></div>` : ''}
      <div class="card"><h3>À venir</h3>${next.length ? next.map(evRow).join('') : `<div class="none">${this.cache ? 'Rien de prévu aujourd’hui ni demain.' : 'Chargement…'}</div>`}</div>
      ${cds.length ? `<div class="cds">${cds.slice(0, 3).join('')}</div>` : ''}
    </div></div><div class="hint">Touchez l’écran pour revenir</div>`;
  }
}
