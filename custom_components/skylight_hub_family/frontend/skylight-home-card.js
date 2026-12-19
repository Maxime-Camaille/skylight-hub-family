/* skylight-home-card — l'Accueil du style Skylight.
 *
 * Même contenu que l'Accueil du style Apple (l'utilisateur : « tout doit être ISO, mais chacun dans son style ») :
 *   À suivre (le rendez-vous en cours ou le prochain), Aujourd'hui (la journée, ou demain le soir venu), Météo,
 *   le prochain Repas, la Routine du moment, À faire, Bientôt (comptes à rebours) et le Champion d'hier.
 * Habillage Skylight : aplats pastel opaques, coins de 26 px, titres Literata, pas de verre.
 * Tablette : tout tient sur un écran, sans défiler (une liste trop longue finit par « + N autres »).
 * Téléphone : À suivre et Aujourd'hui en grand, puis les petits widgets deux par rangée.
 *
 * Données : les mêmes que les autres vues. Listes `todo` (tâches, routines), calendriers HA de chaque personne,
 * repas datés (`input_text.repas_d_AAAAMMJJ`), et la configuration de l'intégration (créneaux, étoiles, comptes à rebours).
 */

const VER = '0.6.51';
const CORE_URL = `/skylight-static/famille-core.js?v=${VER}`;
let CORE = null;
const coreReady = import((typeof window !== 'undefined' && window.FAMILLE_CORE_URL) || CORE_URL)
  .then((m) => { CORE = m; return m; })
  .catch(() => null);
let VEIL = null;
const veilReady = import(`/skylight-static/skylight-veille.js?v=${VER}`).then((m) => { VEIL = m; return m; }).catch(() => null);

const SANS = 'var(--skylight-sans,Figtree,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif)';
const SERIF = 'var(--skylight-serif,Literata,Georgia,serif)';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const sod = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const toMin = (s) => { const m = String(s || '').match(/(\d{1,2})[:h](\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const dur = (ms) => { const m = Math.max(1, Math.round(ms / 60000)); if (m < 60) return `${m} min`; const h = Math.floor(m / 60), r = m % 60; return r ? `${h} h ${pad(r)}` : `${h} h`; };
const parseMeta = (it) => { try { const m = JSON.parse(it.description || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } };

const WX = {
  sunny: ['☀️', 'Ensoleillé'], 'clear-night': ['🌙', 'Nuit claire'], partlycloudy: ['⛅', 'Partiellement nuageux'], cloudy: ['☁️', 'Nuageux'],
  rainy: ['🌦️', 'Pluie'], pouring: ['🌧️', 'Averses'], snowy: ['❄️', 'Neige'], 'snowy-rainy': ['🌨️', 'Neige et pluie'], fog: ['🌫️', 'Brouillard'],
  windy: ['🌬️', 'Venteux'], 'windy-variant': ['🌬️', 'Venteux'], lightning: ['🌩️', 'Orages'], 'lightning-rainy': ['⛈️', 'Orages'], hail: ['🌨️', 'Grêle'], exceptional: ['⚠️', 'Alerte météo'],
};
const PER = { morning: ['Routine du matin', '🌤️'], afternoon: ['Routine de l’après-midi', '☀️'], evening: ['Routine du soir', '🌙'] };

const CSS = `
:host{display:block;height:100%;max-height:var(--shf-h,100vh);overflow:hidden;font-family:${SANS};color:#1F2328;background:#fff}
*,*::before,*::after{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit}
.page{display:flex;flex-direction:column;height:100%;min-width:0;overflow:hidden;background:#fff}
.grid{flex:1 1 auto;min-height:0;display:grid;gap:12px;padding:6px 14px 14px;
  grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:auto minmax(0,1fr) minmax(0,1fr);grid-template-areas:var(--a4)}
.grid .w{position:relative;min-width:0;min-height:0;overflow:hidden;border-radius:26px;background:var(--bg,#F3F5F8);padding:16px 18px;display:flex;flex-direction:column;border:0;text-align:left;cursor:pointer}
.grid .w:active{filter:brightness(.97)}
.grid .hd{display:flex;align-items:center;gap:8px;margin:0 0 10px;flex:0 0 auto}
.grid .hd h2{margin:0;font-family:${SERIF};font-size:21px;font-weight:600;letter-spacing:-.01em;line-height:1.15;display:flex;align-items:center;gap:8px;min-width:0}
.grid .hd h2 .em{font-family:${SANS};font-size:18px}
.grid .hd .go{margin-left:auto;font-size:13px;font-weight:600;color:#5A6074;white-space:nowrap}
.grid .hd .n{margin-left:auto;font-family:${SERIF};font-size:24px;font-weight:600}
.grid .lst{flex:1 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:7px}
.grid .more{flex:0 0 auto;font-size:13px;font-weight:600;color:#5A6074;padding:6px 2px 0}
.grid .row{display:flex;align-items:center;gap:11px;min-width:0;padding:9px 11px;border-radius:16px;background:rgba(255,255,255,.72)}
.grid .row b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* Petite carte « À faire » (deux cartes par rangée, téléphone) : le titre passe à la ligne
   (trois lignes au plus) au lieu d'être coupé après deux mots, comme dans le style Apple. */
.grid .w.td.sm .row b{white-space:normal;text-overflow:clip;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;line-height:1.2;overflow-wrap:break-word}
.grid .row small{display:block;font-size:12.5px;color:#5A6074;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.grid .row .tx{min-width:0;flex:1}
.grid .row .em{font-size:22px;flex:0 0 auto;width:28px;text-align:center}
.grid .tm{flex:0 0 52px;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
.grid .tm small{font-weight:500}
.grid .bar{width:4px;align-self:stretch;border-radius:4px;background:var(--c,#7A8596);flex:0 0 4px}
.grid .avs{display:flex;flex:0 0 auto}
.grid .av{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;overflow:hidden;color:#fff;font-weight:700;font-size:12.5px;border:2px solid #fff;margin-left:-8px;background:var(--c,#7A8596)}
.grid .av:first-child{margin-left:0}
.grid .av img{width:100%;height:100%;object-fit:cover}
.grid .past{opacity:.45}
.grid .now{display:flex;align-items:center;gap:6px;color:#F66951;font-size:12px;font-weight:700;flex:0 0 auto}
.grid .now i{flex:1;height:2px;border-radius:2px;background:#F66951}
.grid .ads{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;flex:0 0 auto}
.grid .ad{display:flex;align-items:center;gap:6px;padding:5px 10px 5px 5px;border-radius:999px;background:var(--p,#fff);font-size:13px;font-weight:600;max-width:100%}
.grid .ad .av{width:22px;height:22px;font-size:10px;border-width:0}
.grid .ad span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.grid .empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:4px;color:#5A6074;font-size:14px}
.grid .empty b{font-family:${SERIF};font-size:20px;color:#1F2328;font-weight:600}

/* À suivre */
.grid .hero{justify-content:center;gap:6px}
.grid .hero .eb{font-size:13px;font-weight:700;color:#4A505E;display:flex;align-items:center;gap:6px;text-transform:none}
.grid .hero .eb .dot{width:8px;height:8px;border-radius:50%;background:#F66951}
.grid .hero .tt{font-family:${SERIF};font-size:27px;font-weight:600;letter-spacing:-.015em;line-height:1.12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.grid .hero .sub{display:flex;align-items:center;gap:10px;font-size:14px;color:#4A505E}
.grid .hero .sub .avs{margin-left:auto}
.grid .btn{display:inline-flex;align-items:center;gap:6px;margin-top:6px;height:38px;padding:0 16px;border-radius:999px;border:0;background:#1F2328;color:#fff;font-weight:700;font-size:14px;cursor:pointer}

/* Météo */
.grid .wx{background:linear-gradient(160deg,#CFE3FA,#E9F2FD);justify-content:space-between}
.grid .wx.nt{background:linear-gradient(160deg,#C9CCEB,#E7E8F7)}
.grid .wx .ct{font-size:14px;font-weight:700;color:#3A4050}
.grid .wx .t{font-family:${SERIF};font-size:46px;font-weight:500;line-height:1;letter-spacing:-.02em}
.grid .wx .st{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:600}
.grid .wx .st .em{font-size:20px}
.grid .wx .mm{font-size:12.5px;color:#4A505E;margin-top:2px}

/* Repas */
.grid .ml{background:#FFF1DF;gap:6px}
.grid .ml .lb{font-size:13px;font-weight:700;color:#7A5A2E}
.grid .ml .dish{display:flex;align-items:center;gap:10px;min-width:0}
.grid .ml .dish .em{font-size:30px;flex:0 0 auto}
.grid .ml .dish b{font-family:${SERIF};font-size:20px;font-weight:600;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.grid .ml .dish small{display:block;font-size:12.5px;color:#7A5A2E}

/* Routine */
.grid .rt{background:#F0EDFB}
.grid .kid{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:18px;background:rgba(255,255,255,.72);min-width:0}
.grid .ring{position:relative;width:50px;height:50px;flex:0 0 50px}
.grid .ring svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.grid .ring .av{position:absolute;inset:9px;width:auto;height:auto;margin:0;border:0;font-size:13px}
.grid .kid .tx{min-width:0;flex:1}
.grid .kid b{display:block;font-size:15px;font-weight:700}
.grid .kid small{display:block;font-size:12.5px;color:#5A6074;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.grid .kid .ct{font-size:14px;font-weight:700;color:#4A505E;flex:0 0 auto}
.grid .kid.ok small{color:#2E9E63;font-weight:600}

/* À faire */
.grid .td{background:#E7F4EC}
.grid .ck{width:22px;height:22px;border-radius:50%;border:2px solid #8A9A90;flex:0 0 22px;background:#fff}
.grid .late{color:#D2473A;font-weight:700}
.grid .emp .empty{gap:12px}

/* Bientôt */
.grid .cd{background:#FCE9EE}
.grid .cdn{flex:0 0 auto;text-align:center;min-width:44px}
.grid .cdn b{font-family:${SERIF};font-size:22px;font-weight:600;line-height:1}
.grid .cdn small{font-size:11px;color:#5A6074}

/* Champion d'hier */
.grid .win{background:linear-gradient(160deg,#FFF0C2,#FFF8E3);align-items:center;justify-content:center;text-align:center;gap:6px}
.grid .win .lb{font-size:13px;font-weight:700;color:#7A5A12}
.grid .win .crowns{display:flex;gap:8px;margin-top:14px}
.grid .win .crown{position:relative}
.grid .win .crown .av{width:58px;height:58px;font-size:22px;border:3px solid #fff;margin:0}
.grid .win .crown i{position:absolute;top:-14px;left:50%;transform:translateX(-50%);font-style:normal;font-size:20px}
.grid .win .nm{font-family:${SERIF};font-size:21px;font-weight:600}
.grid .win .pts{font-size:13.5px;font-weight:700;color:#7A5A12}

/* téléphone : À suivre et Aujourd'hui en grand, puis deux petits widgets par rangée ; on peut défiler */
@media (max-width:820px){
  .grid{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none;grid-auto-rows:max-content;grid-template-areas:var(--a1);overflow-y:auto;
    padding:4px 12px calc(112px + var(--shf-sab,env(safe-area-inset-bottom,0px)));align-content:start}
  .grid .w{padding:14px 14px}
  .grid .day .lst{max-height:none}
  .grid .sm{aspect-ratio:1/1}
  .grid .sm.solo{aspect-ratio:auto;min-height:150px}
  .grid .sm .hd .go{display:none}
  .grid .sm .kid small{display:none}
  .grid .sm .kid{padding:7px 9px;gap:9px}
  .grid .wx,.grid .emp{display:none}
  .grid .hero .tt{font-size:23px}
  .grid .hd h2{font-size:18px}
  .grid .row{padding:8px 10px}
}
`;

class SkylightHomeCard extends HTMLElement {
  setConfig(c) { this._cfg = Object.assign({}, c || {}); }
  getCardSize() { return 12; }

  set hass(h) {
    this._hass = h;
    if (!this._built) { coreReady.then(() => this._build()); return; }
    const now = Date.now();
    if (!this._last || now - this._last > 30000) this._render();
    if (!this._loaded || now - this._loaded > 5 * 60000) this._load();
  }

  connectedCallback() {
    this._ro = this._ro || new ResizeObserver(() => { this._fit(); this._fitLists(); });
    this._ro.observe(this);
    this._vis = () => { if (document.visibilityState === 'visible') this._load(); };
    document.addEventListener('visibilitychange', this._vis);
    if (this._built) this._load();
  }

  disconnectedCallback() {
    if (this._ro) this._ro.disconnect();
    document.removeEventListener('visibilitychange', this._vis);
  }

  _fit() {
    if (window.__shfKb) return; /* clavier ouvert : la carte garde sa taille, le clavier passe par-dessus */
    if (!this.isConnected) return;
    const par = this.parentElement;
    const ph = par ? par.clientHeight : 0;
    const top = this.getBoundingClientRect().top;
    let h = ph > 60 ? ph : (window.innerHeight - top - 10);
    h = Math.max(320, Math.min(h, window.innerHeight));
    if (Math.abs((parseFloat(this.style.height) || 0) - h) > 1) this.style.height = h + 'px';
  }

  _build() {
    if (this._built || !CORE) return;
    this._root = this.attachShadow({ mode: 'open' });
    this._root.innerHTML = `<style>${CORE.coreCss()}${CSS}</style><div class="page">${CORE.headerHtml({ variant: 'flat', dayNav: false, actions: [] })}<div class="grid" id="grid"></div></div>`;
    this._grid = this._root.getElementById('grid');
    this._grid.addEventListener('click', (e) => {
      const t = e.target.closest('[data-go]');
      if (!t) return;
      if (t.dataset.act) { try { sessionStorage.setItem('shf-act', t.dataset.act); } catch (er) { /* rien */ } }
      CORE.go('/famille-home/' + t.dataset.go);
      if (t.dataset.act) setTimeout(() => window.dispatchEvent(new CustomEvent('skylight-act')), 60);
    });
    this._built = true;
    this._fit();
    this._render();
    this._load();
  }

  /* ---------- données ---------- */

  _profiles() { return (this._cfg && this._cfg.profiles) || []; }

  async _items(ent) {
    const h = this._hass;
    if (!h || !ent) return [];
    try { const r = await h.callWS({ type: 'todo/item/list', entity_id: ent }); return (r && r.items) || []; } catch (e) { return []; }
  }

  async _load() {
    const h = this._hass;
    if (!h || this._loading) return;
    this._loading = true;
    this._loaded = Date.now();
    try {
      /* les comptes à rebours et rappels ont besoin de l'outil commun : on l'attend avant d'afficher */
      await veilReady;
      const profs = this._profiles();
      const [app, chores, ...routines] = await Promise.all([
        h.callWS({ type: 'skylight_hub_family/config' }).catch(() => ({})),
        this._items(this._cfg.chores_entity),
        ...profs.map((p) => this._items(p.routine_entity)),
      ]);
      this._app = app || {};
      this._chores = chores;
      this._routines = {};
      profs.forEach((p, i) => { this._routines[p.id] = routines[i] || []; });
      await this._loadEvents();
      await this._loadForecast();
    } finally {
      this._loading = false;
      this._render();
    }
  }

  async _loadEvents() {
    const h = this._hass;
    if (!h || !h.callApi) { this._ev = []; return; }
    const cals = new Map();
    this._profiles().forEach((p) => (Array.isArray(p.calendars) && p.calendars.length ? p.calendars : (p.calendar ? [p.calendar] : [])).forEach((c) => {
      if (!cals.has(c)) cals.set(c, []);
      cals.get(c).push(p);
    }));
    const cdk = (this._app && this._app.cal_countdowns) || {};
    const dev = VEIL ? VEIL.devGet() : {};
    const horizon = Object.keys(cdk).length ? ((VEIL && VEIL.CDH && VEIL.CDH[dev.cdh]) || 92) : 3;
    const from = sod(new Date());
    const to = addD(from, horizon);
    const out = [];
    await Promise.all([...cals.entries()].map(async ([id, ps]) => {
      try {
        const l = await h.callApi('GET', `calendars/${id}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`);
        (l || []).forEach((e) => {
          const ad = !!(e.start && e.start.date && !e.start.dateTime);
          const s = new Date(ad ? e.start.date + 'T00:00:00' : (e.start.dateTime || e.start));
          const f = new Date(ad ? ((e.end && e.end.date) || e.start.date) + 'T00:00:00' : ((e.end && e.end.dateTime) || e.end || s));
          out.push({ t: e.summary || 'Sans titre', s, f: f > s ? f : new Date(s.getTime() + (ad ? 864e5 : 36e5)), ad, rr: e.rrule || '', loc: e.location || '', ps });
        });
      } catch (e) { /* un calendrier indisponible n'empêche pas les autres */ }
    }));
    /* un même rendez-vous copié dans le calendrier de chaque participant n'apparaît qu'une fois */
    const seen = new Map();
    out.forEach((e) => { const k = e.t + '|' + e.s.getTime(); if (seen.has(k)) { const x = seen.get(k); e.ps.forEach((p) => { if (!x.ps.includes(p)) x.ps.push(p); }); } else seen.set(k, { ...e, ps: [...e.ps] }); });
    this._ev = [...seen.values()].sort((a, b) => a.s - b.s);
  }

  async _loadForecast() {
    const h = this._hass, id = this._wxId();
    this._fc = null;
    if (!h || !id || !h.callService) return;
    try {
      const r = await h.callService('weather', 'get_forecasts', { type: 'daily' }, { entity_id: id }, false, true);
      const resp = (r && r.response) || {};
      const f = resp[id] && resp[id].forecast;
      if (Array.isArray(f) && f[0]) this._fc = f[0];
    } catch (e) { /* pas de prévisions : on n'affiche que l'instant */ }
  }

  _wxId() {
    const h = this._hass;
    if (!h) return '';
    const dev = VEIL ? VEIL.devGet() : {};
    if (dev.haWx && h.states[dev.haWx]) return dev.haWx;
    if (this._cfg.weather_entity && h.states[this._cfg.weather_entity]) return this._cfg.weather_entity;
    return Object.keys(h.states).find((k) => k.startsWith('weather.')) || '';
  }

  /* ---------- rendu ---------- */

  _av(p, extra = '') {
    if (!p) return '';
    return `<span class="av" style="--c:${esc(p.accent || p.color || '#7A8596')};background:${esc(p.color || '#7A8596')}${extra}">${CORE.avatarHtml(p)}</span>`;
  }

  _avs(ps, n = 3) { return ps && ps.length ? `<span class="avs">${ps.slice(0, n).map((p) => this._av(p)).join('')}</span>` : ''; }

  _tint(ps) { return ps && ps[0] ? CORE.mix('#ffffff', ps[0].color || '#DDE3EA', 0.32) : '#EEF1F6'; }

  _hero(now) {
    const nx = (this._ev || []).find((e) => !e.ad && e.f > now && sod(e.s) <= addD(sod(now), 1));
    if (!nx) {
      return `<div class="w hero" style="grid-area:hero;--bg:#EEF1F6" data-go="calendrier"><span class="eb">À suivre</span><div class="tt">Rien de prévu</div><div class="sub">Ni aujourd’hui ni demain. Profitez-en.</div></div>`;
    }
    const on = nx.s <= now, tm = sod(nx.s).getTime() !== sod(now).getTime();
    const eb = on ? `<span class="dot"></span>En cours · encore ${dur(nx.f - now)}` : tm ? `À suivre · Demain à ${hm(nx.s)}` : `À suivre · Dans ${dur(nx.s - now)}`;
    return `<div class="w hero" style="grid-area:hero;--bg:${this._tint(nx.ps)}" data-go="calendrier">
      <span class="eb">${eb}</span><div class="tt">${esc(nx.t)}</div>
      <div class="sub"><span>${hm(nx.s)} – ${hm(nx.f)}${nx.loc ? ' · ' + esc(nx.loc) : ''}</span>${this._avs(nx.ps)}</div></div>`;
  }

  _day(now) {
    const t0 = sod(now);
    const of = (d) => (this._ev || []).filter((e) => e.s < addD(d, 1) && e.f > d);
    let d = t0, list = of(t0), tmw = false;
    if (!list.some((e) => !e.ad && e.f > now) && !list.some((e) => e.ad)) {
      const l2 = of(addD(t0, 1));
      if (l2.length) { d = addD(t0, 1); list = l2; tmw = true; }
    }
    const ads = list.filter((e) => e.ad), tl = list.filter((e) => !e.ad).sort((a, b) => a.s - b.s);
    const rows = [];
    let nowPut = tmw;
    tl.forEach((e) => {
      if (!nowPut && e.s > now) { rows.push(`<div class="now"><span>${hm(now)}</span><i></i></div>`); nowPut = true; }
      rows.push(`<div class="row${e.f <= now ? ' past' : ''}"><span class="bar" style="--c:${esc((e.ps[0] && (e.ps[0].accent || e.ps[0].color)) || '#7A8596')}"></span><span class="tm">${hm(e.s)}<small><br>${hm(e.f)}</small></span><span class="tx"><b>${esc(e.t)}</b>${e.loc ? `<small>${esc(e.loc)}</small>` : ''}</span>${this._avs(e.ps)}</div>`);
    });
    if (!nowPut && tl.length) rows.push(`<div class="now"><span>${hm(now)}</span><i></i></div>`);
    const title = tmw ? `Demain <span style="font-family:${SANS};font-size:14px;font-weight:600;color:#5A6074">${cap(DAYS[d.getDay()])} ${d.getDate()}</span>` : 'Aujourd’hui';
    const body = rows.length || ads.length
      ? `${ads.length ? `<div class="ads">${ads.map((e) => `<span class="ad" style="--p:${this._tint(e.ps)}">${e.ps[0] ? this._av(e.ps[0]) : ''}<span>${esc(e.t)}</span></span>`).join('')}</div>` : ''}<div class="lst fit">${rows.join('')}</div>`
      : `<div class="empty"><b>Journée libre</b><span>Aucun rendez-vous aujourd’hui ni demain.</span><span class="btn">＋ Ajouter un rendez-vous</span></div>`;
    return `<div class="w day" style="grid-area:day;--bg:#F1F4F9" data-go="calendrier"><div class="hd"><h2><span class="em">📅</span>${title}</h2><span class="go">Calendrier ›</span></div>${body}</div>`;
  }

  _wx() {
    const h = this._hass, id = this._wxId(), st = id && h && h.states[id];
    if (!st || !st.attributes || st.attributes.temperature == null) return '';
    const [em, lb] = WX[st.state] || ['🌡️', st.state];
    const fc = this._fc;
    const hi = fc && fc.temperature != null ? Math.round(fc.temperature) : null;
    const lo = fc && fc.templow != null ? Math.round(fc.templow) : null;
    const name = (st.attributes.friendly_name || 'Météo').replace(/^(Météo|Forecast)\s*/i, '') || 'Maison';
    return `<div class="w wx${st.state === 'clear-night' ? ' nt' : ''}" style="grid-area:wx" data-go="reglages"><span class="ct">${esc(name)}</span><span class="t">${Math.round(st.attributes.temperature)}°</span><div><span class="st"><span class="em">${em}</span>${esc(lb)}</span>${hi != null ? `<div class="mm">Max. ${hi}° · Min. ${lo != null ? lo + '°' : '–'}</div>` : ''}</div></div>`;
  }

  _meal(now) {
    const h = this._hass;
    const rowsRaw = String((h && h.states['input_text.repas_lignes'] && h.states['input_text.repas_lignes'].state) || 'Midi=1,Soir=1');
    const rows = rowsRaw.split(',').map((s) => s.trim()).filter(Boolean).map((s, i) => { const p = s.split('='); return { name: (p[0] || '').trim(), on: p[1] !== '0', i }; }).filter((r) => r.name);
    const slots = (this._app && this._app.slots) || [];
    const timeOf = (name) => { const s = slots.find((x) => String(x.n).toLowerCase() === name.toLowerCase()); return toMin(s && s.h) ?? (/soir|dîner|diner/i.test(name) ? 19 * 60 + 30 : 12 * 60 + 30); };
    const nm = now.getHours() * 60 + now.getMinutes();
    for (const [d, lbl] of [[sod(now), ''], [addD(sod(now), 1), 'Demain']]) {
      const ent = 'input_text.repas_d_' + dkey(d).replace(/-/g, '');
      const cells = String((h && h.states[ent] && h.states[ent].state) || '').split('|');
      for (const r of rows) {
        if (!r.on) continue;
        if (!lbl && timeOf(r.name) < nm - 45) continue;
        const dishes = String(cells[r.i] || '').split('+').map((x) => x.trim()).filter(Boolean);
        if (!dishes.length) continue;
        const t = timeOf(r.name);
        const lab = `${lbl ? lbl + ' · ' : ''}${r.name} · ${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
        return `<div class="w ml sm" style="grid-area:ml" data-go="repas-test"><span class="lb">🍽️ ${esc(lab)}</span>${dishes.slice(0, 2).map((x) => {
          const a = Array.from(x), e = /\p{Extended_Pictographic}/u.test(a[0] || '') ? a[0] : '🍽️', l = e === a[0] ? a.slice(1).join('').trim() : x;
          return `<div class="dish"><span class="em">${e}</span><span><b>${esc(l)}</b></span></div>`;
        }).join('')}${dishes.length > 2 ? `<span class="more">+ ${dishes.length - 2} autre${dishes.length > 3 ? 's' : ''}</span>` : ''}</div>`;
      }
    }
    return `<div class="w ml sm" style="grid-area:ml" data-go="repas-test"><span class="lb">🍽️ Repas</span><div class="dish"><span class="em">🍽️</span><span><b>Rien de prévu</b><small>Planifier la semaine</small></span></div></div>`;
  }

  _period(now) {
    const h = now.getHours(), ev = Number((this._app && this._app.evening_from) || this._cfg.evening_from || 16);
    return h < 4 || h >= ev ? 'evening' : h < 12 ? 'morning' : 'afternoon';
  }

  _due(m, now) {
    const wd = ((now.getDay() + 6) % 7) + 1, week = Math.floor(now.getTime() / 604800000);
    if (Array.isArray(m.d) && m.d.indexOf(wd) === -1) return false;
    const n = Number(m.n || 1);
    return !(n > 1 && ((week % n) + n) % n !== 0);
  }

  _repToday(m, now) {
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

  _routine(now) {
    const per = this._period(now);
    const kids = this._profiles().map((p) => {
      const l = (this._routines && this._routines[p.id] || []).map((it) => ({ it, m: parseMeta(it) }))
        .filter((x) => x.m.t !== 'chore' && (x.m.p || 'morning') === per && this._due(x.m, now));
      return { p, l };
    }).filter((k) => k.l.length);
    if (!kids.length) return '';
    const R = 19.5, C = 2 * Math.PI * R;
    return `<div class="w rt sm" style="grid-area:rt" data-go="taches"><div class="hd"><h2><span class="em">${PER[per][1]}</span>${PER[per][0]}</h2><span class="go">Tâches ›</span></div><div class="lst fit">${kids.map(({ p, l }) => {
      const dn = l.filter((x) => x.it.status === 'completed').length, nx = l.find((x) => x.it.status !== 'completed');
      const acc = p.accent || p.color || '#7A8596';
      return `<div class="kid${nx ? '' : ' ok'}"><span class="ring"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="${R}" fill="none" stroke="rgba(31,35,40,.10)" stroke-width="3.5"/><circle cx="22" cy="22" r="${R}" fill="none" stroke="${esc(acc)}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${(C * dn / l.length).toFixed(1)} ${C.toFixed(1)}"/></svg>${this._av(p)}</span><span class="tx"><b>${esc(p.name)}</b><small>${nx ? 'Ensuite : ' + esc((nx.m.e ? nx.m.e + ' ' : '') + (nx.it.summary || '')) : 'Tout est fait 🎉'}</small></span><span class="ct">${dn}/${l.length}</span></div>`;
    }).join('')}</div></div>`;
  }

  _todo(now) {
    const byId = Object.fromEntries(this._profiles().map((p) => [p.id, p]));
    const list = (this._chores || []).map((it) => ({ it, m: parseMeta(it) }))
      .filter((x) => x.it.status !== 'completed' && x.m.t !== 'routine' && this._repToday(x.m, now) && (!x.m.o || byId[x.m.o]));
    if (!list.length) return `<div class="w td sm emp" style="grid-area:td" data-go="taches" data-act="task-add"><div class="hd"><h2><span class="em">✅</span>À faire</h2></div><div class="empty"><span>Rien à faire pour l’instant.</span><span class="btn">＋ Ajouter une tâche</span></div></div>`;
    const today = dkey(now);
    return `<div class="w td sm" style="grid-area:td" data-go="taches"><div class="hd"><h2><span class="em">✅</span>À faire</h2><span class="n">${list.length}</span></div><div class="lst fit">${list.map(({ it, m }) => {
      const p = byId[m.o], late = !m.rep && it.due && String(it.due).slice(0, 10) < today;
      return `<div class="row"><span class="ck"></span><span class="tx"><b>${esc((m.e ? m.e + ' ' : '') + (it.summary || ''))}</b><small>${late ? '<span class="late">En retard</span> · ' : ''}${p ? esc(p.name) : 'N’importe qui'}</small></span>${p ? this._av(p) : ''}</div>`;
    }).join('')}</div></div>`;
  }

  _countdowns(now) {
    const cdk = (this._app && this._app.cal_countdowns) || {};
    const t0 = sod(now);
    const l = VEIL ? (this._ev || []).filter((e) => e.s >= t0 && cdk[VEIL.evKey(e.t, e.s, e.ad, e.rr)]).slice(0, 5) : [];
    if (!l.length) return `<div class="w cd sm emp" style="grid-area:cd" data-go="reglages" data-act="rebours"><div class="hd"><h2><span class="em">🎉</span>Bientôt</h2></div><div class="empty"><span>Un anniversaire, des vacances ? Comptez les jours.</span><span class="btn">＋ Choisir un rendez-vous</span></div></div>`;
    return `<div class="w cd sm" style="grid-area:cd" data-go="calendrier"><div class="hd"><h2><span class="em">🎉</span>Bientôt</h2></div><div class="lst fit">${l.map((e) => {
      const n = Math.round((sod(e.s) - t0) / 864e5);
      return `<div class="row"><span class="tx"><b>${esc(e.t)}</b><small>${cap(DAYS[e.s.getDay()])} ${e.s.getDate()} ${MONTHS[e.s.getMonth()]}</small></span><span class="cdn">${n > 1 ? `<b>${n}</b><small><br>jours</small>` : `<b style="font-size:16px">${n === 1 ? 'Demain' : 'Aujourd’hui'}</b>`}</span></div>`;
    }).join('')}</div></div>`;
  }

  _champion(now) {
    const y0 = dkey(addD(sod(now), -1)), sum = {}, nb = {};
    ((this._app && this._app.star_log) || []).forEach((x) => {
      if (!x.p || !x.t || dkey(new Date(x.t)) !== y0 || x.k === 'reward' || x.k === 'take') return;
      sum[x.p] = (sum[x.p] || 0) + Number(x.d || 0);
      if (x.d > 0 && (x.k === 'task' || x.k === 'routine')) nb[x.p] = (nb[x.p] || 0) + 1;
    });
    const best = Math.max(0, ...Object.values(sum));
    if (best <= 0) return '';
    const champs = this._profiles().filter((p) => sum[p.id] === best);
    if (!champs.length) return '';
    return `<div class="w win sm" style="grid-area:win" data-go="recompenses"><span class="lb">🏆 ${champs.length > 1 ? 'Champions d’hier' : 'Champion d’hier'}</span><div class="crowns">${champs.slice(0, 3).map((p) => `<span class="crown">${this._av(p)}<i>👑</i></span>`).join('')}</div><span class="nm">${esc(champs.map((p) => p.name).join(' et '))}</span><span class="pts">+${best} ★${champs.length === 1 && nb[champs[0].id] ? ` · ${nb[champs[0].id]} tâche${nb[champs[0].id] > 1 ? 's' : ''}` : ''}</span></div>`;
  }

  _render() {
    if (!this._built || !this._hass) return;
    this._last = Date.now();
    try { CORE.paintHeaderLive(this._root, this._hass, this._cfg); } catch (e) { /* en-tête facultatif */ }
    const now = new Date();
    const hero = this._hero(now), day = this._day(now), wx = this._wx(), ml = this._meal(now);
    const rt = this._routine(now), td = this._todo(now), cd = this._countdowns(now), win = this._champion(now);
    /* bento 4 colonnes, comme l'Accueil Apple : en haut À suivre, Météo, Repas ; puis Aujourd'hui à gauche sur deux rangées,
       Routine et À faire à droite ; Bientôt et Champion prennent la place libre */
    /* comme l'Accueil Apple (16 déc. 2026, l'utilisateur : « aucun intérêt à mettre un giga calendrier qui prend toute la place si y a
       rien dedans ») : Aujourd'hui n'occupe qu'une rangée à gauche, Bientôt (ou Champion) dessous ; Routine et À faire à droite.
       À faire et Bientôt vides restent à leur place sur tablette, avec de quoi les remplir ; sur téléphone ils n'apparaissent pas. */
    const top = wx ? 'hero hero wx ml' : 'hero hero ml ml';
    const R = [rt && 'rt', 'td'].filter(Boolean), L = ['cd', win && 'win'].filter(Boolean);
    const r2 = `day day ${R[0]} ${R[0]}`, r3 = `${L[0]} ${L[1] || L[0]} ${R[1] || R[0]} ${R[1] || R[0]}`;
    const a4 = `"${top}" "${r2}" "${r3}"`;
    const emp = (h) => h.includes(' emp"');
    const right = [rt && 'rt', !emp(td) && 'td', !emp(cd) && 'cd', win && 'win'].filter(Boolean);
    const sm = ['ml', ...right];
    const a1 = `"hero hero" "day day" ${sm.reduce((o, z, i) => (i % 2 ? o : o + `"${z} ${sm[i + 1] || z}" `), '')}`;
    this._grid.style.setProperty('--a4', a4);
    this._grid.style.setProperty('--a1', a1);
    this._grid.innerHTML = hero + day + wx + ml + rt + td + cd + win;
    /* téléphone : le dernier petit widget, seul sur sa rangée, s'étire en largeur au lieu de devenir un grand carré */
    if (sm.length % 2) { const last = this._grid.querySelector(`[style*="grid-area:${sm[sm.length - 1]}"]`); if (last) last.classList.add('solo'); }
    requestAnimationFrame(() => this._fitLists());
  }

  /* une liste trop longue pour sa case : on retire les dernières lignes et on dit combien il en reste */
  _fitLists() {
    if (!this._grid) return;
    this._grid.querySelectorAll('.lst.fit').forEach((l) => {
      const w = l.closest('.w');
      const old = w.querySelector('.more');
      if (old) old.remove();
      const rows = [...l.children].filter((c) => !c.classList.contains('now'));
      rows.forEach((r) => { r.style.display = ''; });
      if (window.matchMedia('(max-width:820px)').matches && !w.classList.contains('sm')) return;
      let hidden = 0;
      const over = () => l.scrollHeight > l.clientHeight + 1;
      if (!over()) return;
      const m = document.createElement('div');
      m.className = 'more';
      w.appendChild(m);
      const hide = (r) => { r.style.display = 'none'; hidden++; m.textContent = `+ ${hidden} autre${hidden > 1 ? 's' : ''}`; };
      /* d'abord les rendez-vous passés, puis les dernières lignes ; la première ligne visible reste toujours */
      rows.filter((r) => r.classList.contains('past')).forEach((r) => { if (over()) hide(r); });
      for (let i = rows.length - 1; i > 0 && over(); i--) if (rows[i].style.display !== 'none') hide(rows[i]);
      if (!hidden) m.remove();
    });
  }
}

if (!customElements.get('skylight-home-card')) customElements.define('skylight-home-card', SkylightHomeCard);
