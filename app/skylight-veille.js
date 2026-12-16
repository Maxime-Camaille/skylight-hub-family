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
/* Fonds du style Skylight : des aplats pastel « papier », chauds et doux, assortis aux chiffres à empattements.
   Les clés sont celles du style Apple (le réglage est commun à l'appareil), mais chaque style a sa propre palette. */
export const WALLS = {
  fuchsia: { n: 'Rose', bg: ['#FDF0F1', '#F5D3DA'], ink: '#3D1F29', ink2: '#8A5A68', acc: '#D9577A', blob: '#F2B3C2' },
  indigo: { n: 'Nuit', bg: ['#2A3654', '#18213A'], ink: '#FBF7F0', ink2: '#B9C1D6', acc: '#C97A1E', blob: '#3E4D74', dark: true },
  lagon: { n: 'Sauge', bg: ['#F1F6F0', '#D3E4D7'], ink: '#1F3A2C', ink2: '#5E7A69', acc: '#3E8E66', blob: '#B7D5C0' },
  orange: { n: 'Abricot', bg: ['#FFF4E8', '#FAD9BC'], ink: '#4A2A12', ink2: '#946A4A', acc: '#E07A2E', blob: '#F6C49A' },
};
/* aperçu d'un fond (pastilles des réglages et de l'accueil guidé) */
export const wallCss = (w) => `radial-gradient(circle at 78% 18%,${w.blob} 0,transparent 55%),linear-gradient(160deg,${w.bg[0]},${w.bg[1]})`;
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
.v{position:fixed;inset:0;z-index:2147483000;overflow:hidden;touch-action:none;color:var(--ink);font-family:Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;
  background:linear-gradient(160deg,var(--b0),var(--b1));opacity:0;transition:opacity .6s ease;cursor:default;-webkit-tap-highlight-color:transparent;user-select:none}
.v.in{opacity:1}.v.out{opacity:0;transition-duration:.35s}
/* papier : deux taches de couleur très douces qui dérivent lentement, et un grain léger */
.v::before{content:'';position:absolute;inset:-25%;background:radial-gradient(closest-side,var(--blob),transparent) 82% 14%/62% 62% no-repeat,radial-gradient(closest-side,var(--blob),transparent) 8% 92%/48% 48% no-repeat;opacity:.7;animation:drift 50s ease-in-out infinite alternate}
@keyframes drift{to{transform:translate(-3%,2%) scale(1.04)}}
.v::after{content:'';position:absolute;inset:0;background:#141A2C;opacity:0;transition:opacity 1.2s;pointer-events:none}
.v.night::after{opacity:.5}
.in2{position:relative;height:100%;display:grid;padding:max(32px,env(safe-area-inset-top)) max(36px,env(safe-area-inset-right)) max(32px,env(safe-area-inset-bottom)) max(36px,env(safe-area-inset-left));box-sizing:border-box}
.serif{font-family:Literata,"Iowan Old Style",Georgia,serif}
.clock{font-weight:500;letter-spacing:-.035em;line-height:.88;font-variant-numeric:tabular-nums}
.date{font-family:Literata,"Iowan Old Style",Georgia,serif;font-size:clamp(20px,3vmin,32px);font-weight:500;margin-top:14px;text-transform:capitalize}
.wx{display:inline-flex;align-items:center;gap:8px;font-size:clamp(16px,2.3vmin,22px);color:var(--ink2);margin-top:10px;font-weight:600}
.dots{display:flex;gap:9px;margin-top:22px}.dots i{width:14px;height:14px;border-radius:50%;background:var(--c);box-shadow:0 0 0 2.5px var(--b0)}
/* Horloge : tout au centre */
.f-big .in2{place-items:center;text-align:center}
.f-big .clock{font-size:clamp(96px,26vmin,300px)}
/* Maison : l'heure à gauche, les tuiles à droite */
.f-hv .in2{grid-template-columns:minmax(0,.95fr) minmax(0,1.15fr);gap:clamp(24px,4vw,64px);align-items:center}
.f-hv .clock{font-size:clamp(84px,16vmin,200px)}
.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-content:center;min-width:0}
.t{background:#FFFDF8;color:#1F2328;border-radius:22px;padding:15px 17px 16px;box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 10px 28px rgba(60,40,20,.10);min-width:0;display:flex;flex-direction:column;gap:8px}
.t.w2{grid-column:span 2}
.dark .t{box-shadow:0 12px 32px rgba(0,0,0,.28)}
.lb{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#8A8F9C}
.lb .e{font-size:15px;letter-spacing:0}
.big{font-family:Literata,"Iowan Old Style",Georgia,serif;font-weight:600;font-size:clamp(20px,2.6vmin,26px);line-height:1.15;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.sub{font-size:14px;color:#7A7F8C}
.ev{display:flex;gap:12px;align-items:center;padding:6px 0}.ev+.ev{border-top:1px solid #EFE9DF}
.ev i{width:5px;align-self:stretch;border-radius:3px;background:var(--c,#0A7CFF);flex:0 0 5px}
.ev .tm{flex:0 0 auto;font-family:Literata,"Iowan Old Style",Georgia,serif;font-weight:600;font-size:17px;min-width:52px;font-variant-numeric:tabular-nums}
.ev .tx{min-width:0;flex:1}
.ev b{display:block;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev small{display:block;font-size:13px;color:#7A7F8C;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.none{font-size:15px;color:#7A7F8C}
/* tâches : une pastille par personne, remplie à mesure */
.kids{display:flex;flex-wrap:wrap;gap:10px}
.kid{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:44px}
.pie{width:40px;height:40px;border-radius:50%;background:conic-gradient(var(--c) calc(var(--p) * 1%),color-mix(in srgb,var(--c) 20%,#FFFDF8) 0);display:grid;place-items:center}
.pie span{width:30px;height:30px;border-radius:50%;background:#FFFDF8;display:grid;place-items:center;font-size:12px;font-weight:700;color:#1F2328}
.kid.ok .pie span{background:var(--c);color:#fff;font-size:15px}
.kid small{font-size:12px;color:#7A7F8C;max-width:56px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* repas */
.meal{display:flex;align-items:center;gap:12px}.meal .em{font-size:30px;line-height:1}
/* jour J */
.jj{display:flex;align-items:baseline;gap:8px}.jj b{font-family:Literata,"Iowan Old Style",Georgia,serif;font-size:clamp(34px,5vmin,46px);font-weight:600;line-height:1;color:var(--acc)}
.jj span{font-size:14px;font-weight:600;color:#7A7F8C}
.ph{justify-self:center;background:#fff;padding:10px 10px 28px;border-radius:6px;box-shadow:0 16px 40px rgba(60,40,20,.22);transform:rotate(-2deg);max-width:100%}
.t.phw{background:transparent;box-shadow:none;padding:0;align-items:center;justify-content:center}
.ph img{display:block;width:100%;max-width:300px;aspect-ratio:4/3;object-fit:cover;border-radius:2px}
.hint{position:absolute;left:0;right:0;bottom:max(16px,env(safe-area-inset-bottom));text-align:center;font-size:14px;color:var(--ink2)}
@media (max-width:760px),(orientation:portrait) and (max-width:1000px){
  .f-hv .in2{grid-template-columns:1fr;align-content:center;gap:28px}
  .f-hv .clockw{text-align:center}.f-hv .dots{justify-content:center}
  .f-hv .clock{font-size:clamp(78px,23vw,170px)}
}
@media (max-width:420px){.tiles{gap:10px}.t{padding:13px 14px;border-radius:20px}.f-hv .in2{gap:20px}}
@media (max-height:520px){.f-hv .clock{font-size:clamp(64px,22vh,140px)}.t{padding:11px 14px;gap:5px}}
@media (prefers-reduced-motion:reduce){.v::before{animation:none}}
`;

const meta = (it) => { try { const m = JSON.parse(it.description || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } };
/* même règle que l'Accueil : une routine compte les jours où elle est prévue, une tâche les jours où elle revient */
function dueRoutine(m, now) {
  const wd = ((now.getDay() + 6) % 7) + 1, week = Math.floor(now.getTime() / 604800000);
  if (Array.isArray(m.d) && m.d.indexOf(wd) === -1) return false;
  const n = Number(m.n || 1);
  return !(n > 1 && ((week % n) + n) % n !== 0);
}
function dueChore(m, now) {
  const r = m && m.rep;
  if (!r || typeof r !== 'object') return true;
  const day = sod(now), st = m.rs ? new Date(m.rs + 'T00:00:00') : day;
  if (day < st) return false;
  const n = Math.max(1, Number(r.n) || 1);
  if (r.u === 'w') {
    const mon = (d) => { const x = sod(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); };
    return (r.days || []).includes((day.getDay() + 6) % 7) && Math.round((mon(day) - mon(st)) / 6048e5) % n === 0;
  }
  return Math.round((day - st) / 864e5) % n === 0;
}
const toMinOr = (v, d) => (v && /^\d{1,2}:\d{2}/.test(String(v)) ? toMin(v) : d);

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
    /* toucher : réveil ; glisser à gauche ou à droite : l'autre cadran (Maison / Horloge), qui suit le doigt comme une page d'iOS */
    let p0 = null, drag = false;
    v.addEventListener('pointerdown', (e) => { p0 = [e.clientX, e.clientY, performance.now()]; drag = false; });
    v.addEventListener('pointermove', (e) => {
      if (!p0) return;
      const dx = e.clientX - p0[0], dy = e.clientY - p0[1];
      if (!drag) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { drag = true; try { v.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } } else return; }
      const in2 = v.querySelector('.in2'); if (!in2) return;
      const W = innerWidth, r = dx / W, x = Math.sign(r) * W * (1 - Math.exp(-Math.abs(r) * 1.6)) * 0.62;
      in2.style.transition = 'none'; in2.style.translate = `${x.toFixed(1)}px 0`; in2.style.opacity = String(1 - Math.min(0.55, Math.abs(x) / W * 1.1));
    });
    v.addEventListener('pointercancel', () => { if (drag) this._swEnd(0, 0); p0 = null; drag = false; });
    v.addEventListener('pointerup', (e) => {
      if (!p0) return;
      const dx = e.clientX - p0[0], dt = Math.max(1, performance.now() - p0[2]), was = drag;
      p0 = null; drag = false;
      e.preventDefault();
      if (was) this._swEnd(dx, dx / dt); else this.close();
    });
    v.addEventListener('keydown', (e) => { e.preventDefault(); if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this._face(); else this.close(); });
    this.ph = await photos().then((l) => l.map((x) => URL.createObjectURL(x.b))).catch(() => []);
    this.render();
    requestAnimationFrame(() => v.classList.add('in'));
    this.tick = setInterval(() => { if (inSleep() && this.mode !== 'night') this.mode = 'night'; this.render(); }, 30000);
    this.load();
  }

  _face() { const f = devGet().face === 'big' ? 'hv' : 'big'; devSet({ face: f }); this.render(); }

  _swEnd(dx, vel) {
    const v = this.sr && this.sr.querySelector('.v'), in2 = v && v.querySelector('.in2');
    if (!in2) return;
    const W = innerWidth, go = Math.abs(dx) > Math.min(W * 0.2, 140) || (Math.abs(vel) > 0.35 && Math.abs(dx) > 30), E = 'cubic-bezier(.2,.9,.25,1)';
    const red = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!go || red) { if (go) this._face(); else { in2.style.transition = `translate .38s ${E},opacity .3s ease`; in2.style.translate = '0 0'; in2.style.opacity = '1'; } return; }
    const dir = dx < 0 ? -1 : 1;
    in2.style.transition = 'translate .2s cubic-bezier(.4,0,1,1),opacity .2s ease'; in2.style.translate = `${dir * W * 0.45}px 0`; in2.style.opacity = '0';
    setTimeout(() => {
      if (!this.sr) return;
      this._face();
      const n = this.sr.querySelector('.in2'); if (!n) return;
      n.style.transition = 'none'; n.style.translate = `${-dir * W * 0.3}px 0`; n.style.opacity = '0'; n.getBoundingClientRect();
      n.style.transition = `translate .46s ${E},opacity .32s ease`; n.style.translate = '0 0'; n.style.opacity = '1';
    }, 200);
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
      const fr = await import('/skylight-hub-family/app/firstrun.js?v=0.6.42');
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
    /* tâches du jour : routines et tâches de chacun, pour la tuile « Tâches » */
    const vh = (this.ctx.vhass && this.ctx.vhass()) || h;
    const items = async (ent) => { if (!ent) return []; try { const r = await vh.callWS({ type: 'todo/item/list', entity_id: ent }); return (r && r.items) || []; } catch (e) { return []; } };
    const [chores, ...routs] = await Promise.all([items((cfg.lists || {}).chores), ...profs.map((p) => items(p.routine_entity || p.routine))]);
    this.cache = { at: Date.now(), ev: [...seen.values()].sort((a, b) => a.s - b.s), cdk, chores, routs: Object.fromEntries(profs.map((p, i) => [p.id, routs[i] || []])) };
    if (this.el) this.render();
  }

  /* prochain repas prévu, aujourd'hui ou demain (repas datés, comme l'Accueil) */
  _meal(now, h) {
    const rowsRaw = String((h && h.states['input_text.repas_lignes'] && h.states['input_text.repas_lignes'].state) || 'Midi=1,Soir=1');
    const rows = rowsRaw.split(',').map((x) => x.trim()).filter(Boolean).map((x, i) => { const q = x.split('='); return { n: (q[0] || '').trim(), on: q[1] !== '0', i }; }).filter((r) => r.n);
    const slots = (this.ctx.cfg() || {}).slots || [];
    const at = (n) => { const x = slots.find((y) => String(y.n).toLowerCase() === n.toLowerCase()); return toMinOr(x && x.h, /soir|dîner|diner/i.test(n) ? 1170 : 750); };
    const nm = now.getHours() * 60 + now.getMinutes();
    for (const [d, lbl] of [[sod(now), ''], [new Date(sod(now).getTime() + 864e5), 'Demain · ']]) {
      const st = h && h.states['input_text.repas_d_' + isoDay(d).replace(/-/g, '')];
      const cells = String((st && st.state) || '').split('|');
      for (const r of rows) {
        if (!r.on || (!lbl && at(r.n) < nm - 45)) continue;
        const dish = String(cells[r.i] || '').split('+').map((x) => x.trim()).filter(Boolean)[0];
        if (!dish) continue;
        const a = Array.from(dish), em = /\p{Extended_Pictographic}/u.test(a[0] || '') ? a[0] : '🍽️';
        return { em, t: em === a[0] ? a.slice(1).join('').trim() : dish, c: lbl + r.n };
      }
    }
    return null;
  }

  render() {
    if (!this.sr) return;
    const v = this.sr.querySelector('.v');
    const s = devGet(), w = WALLS[s.wall] || WALLS.fuchsia, face = s.face === 'big' ? 'big' : 'hv';
    [['--b0', w.bg[0]], ['--b1', w.bg[1]], ['--ink', w.ink], ['--ink2', w.ink2], ['--acc', w.acc], ['--blob', w.blob]].forEach(([k, x]) => v.style.setProperty(k, x));
    v.className = `v in f-${face}${w.dark ? ' dark' : ''}${this.mode === 'night' || inSleep(s) ? ' night' : ''}`;
    const now = new Date();
    const h = this.ctx.hass(), cfg = this.ctx.cfg() || {}, profs = this.ctx.profiles();
    const wxId = (s.haWx && h && h.states[s.haWx]) ? s.haWx : (cfg.weather_entity || Object.keys((h && h.states) || {}).find((k) => k.startsWith('weather.')) || '');
    const wst = wxId && h && h.states[wxId];
    const wx = wst && wst.attributes && wst.attributes.temperature != null ? `${WX[wst.state] || ''} ${Math.round(wst.attributes.temperature)}°` : '';
    const left = `<div class="clockw"><div class="clock serif">${hm(now)}</div><div class="date">${esc(dLong(now))}</div>${wx ? `<div class="wx">${esc(wx)}</div>` : ''}${face === 'hv' && profs.length ? `<div class="dots">${profs.map((p) => `<i style="--c:${esc(p.color || '#999')}"></i>`).join('')}</div>` : ''}</div>`;
    if (face === 'big') {
      v.innerHTML = `<div class="in2">${left}</div><div class="hint">Touchez pour revenir · glissez pour changer de cadran</div>`;
      return;
    }
    const c = this.cache, ev = (c && c.ev) || [];
    const t0 = sod(now), t1 = new Date(t0.getTime() + 864e5), t2 = new Date(t0.getTime() + 2 * 864e5);
    const tiles = [];
    /* Agenda : les prochains rendez-vous d'aujourd'hui et de demain */
    const next = ev.filter((e) => (e.ad ? e.s >= t0 : e.s >= new Date(now.getTime() - 30 * 60000)) && e.s < t2).slice(0, 3);
    const evRow = (e) => `<div class="ev" style="--c:${esc((e.ps[0] && e.ps[0].color) || '#0A7CFF')}"><i></i><span class="tm">${e.ad ? 'Jour' : hm(e.s)}</span><span class="tx"><b>${esc(e.t)}</b><small>${e.s < t1 ? 'Aujourd’hui' : 'Demain'} · ${esc(e.ps.map((p) => p.name).join(', '))}</small></span></div>`;
    tiles.push(`<div class="t w2"><span class="lb"><span class="e">📅</span>À venir</span>${next.length ? next.map(evRow).join('') : `<div class="none">${c ? 'Rien de prévu aujourd’hui ni demain.' : 'Chargement…'}</div>`}</div>`);
    /* Tâches : où en est chacun aujourd'hui */
    if (c && profs.length) {
      const kids = profs.map((p) => {
        const r = ((c.routs || {})[p.id] || []).map((it) => ({ it, m: meta(it) })).filter((x) => x.m.t !== 'chore' && dueRoutine(x.m, now));
        const ch = (c.chores || []).map((it) => ({ it, m: meta(it) })).filter((x) => x.m.o === p.id && x.m.t !== 'routine' && dueChore(x.m, now));
        const l = r.concat(ch), dn = l.filter((x) => x.it.status === 'completed').length;
        return { p, dn, tot: l.length };
      }).filter((k) => k.tot);
      if (kids.length) {
        const all = kids.every((k) => k.dn === k.tot);
        tiles.push(`<div class="t"><span class="lb"><span class="e">✅</span>Tâches</span><div class="kids">${kids.slice(0, 5).map((k) => `<span class="kid${k.dn === k.tot ? ' ok' : ''}" style="--c:${esc(k.p.color || '#7A8596')};--p:${Math.round(100 * k.dn / k.tot)}"><span class="pie"><span>${k.dn === k.tot ? '✓' : `${k.dn}/${k.tot}`}</span></span><small>${esc(k.p.name)}</small></span>`).join('')}</div>${all ? '<span class="sub">Tout est fait</span>' : ''}</div>`);
      }
    }
    /* Repas : le prochain prévu */
    const ml = this._meal(now, (this.ctx.vhass && this.ctx.vhass()) || h);
    if (ml) tiles.push(`<div class="t"><span class="lb"><span class="e">🍽️</span>${esc(ml.c)}</span><div class="meal"><span class="em">${ml.em}</span><span class="big">${esc(ml.t)}</span></div></div>`);
    /* Jour J : le plus proche */
    const cdk = (c && c.cdk) || {};
    const lim = new Date(t0.getTime() + (CDH[s.cdh] || 92) * 864e5);
    const cd = ev.find((e) => e.s >= t0 && e.s <= lim && cdk[evKey(e.t, e.s, e.ad, e.rr)]);
    if (cd) {
      const n = Math.round((sod(cd.s) - t0) / 864e5);
      tiles.push(`<div class="t"><span class="lb"><span class="e">${emoOf(cd.t)}</span>Jour J</span><div class="jj">${n > 1 ? `<b>${n}</b><span>jours</span>` : `<b>${n === 1 ? 'Demain' : 'Aujourd’hui'}</b>`}</div><span class="sub">${esc(cd.t)}</span></div>`);
    }
    /* photo de famille, dans son cadre blanc */
    const ph = this.ph && this.ph.length ? this.ph[Math.floor(Date.now() / 60000) % this.ph.length] : '';
    if (ph) tiles.push(`<div class="t phw"><div class="ph"><img src="${ph}" alt=""></div></div>`);
    /* nombre impair de petites tuiles : la dernière prend toute la largeur, pour ne laisser aucun trou */
    if ((tiles.length - 1) % 2 === 1) tiles[tiles.length - 1] = tiles[tiles.length - 1].replace('<div class="t', '<div class="t w2');
    v.innerHTML = `<div class="in2">${left}<div class="tiles">${tiles.join('')}</div></div><div class="hint">Touchez pour revenir · glissez pour changer de cadran</div>`;
  }
}
