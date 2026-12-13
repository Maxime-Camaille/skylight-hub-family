/* skylight-settings-card — écran « Réglages »
 *
 * type: custom:skylight-settings-card
 * profiles_entity: todo.profils
 * kiosk_entity:    input_boolean.mode_kiosque
 *
 * Contenu : diagnostic d'installation (prérequis ✓ / ✗), mode kiosque, version.
 * La barre latérale vient de la coque (custom:skylight-shell-card).
 * Le mode kiosque est appliqué par kiosk-mode, branché sur le booléen dans la
 * config du dashboard (`kiosk_mode:` + template), pas ici.
 */

const CORE_URL = '/skylight-static/famille-core.js?v=0.6.0';
let CORE = null;
const coreReady = import((typeof window !== 'undefined' && window.FAMILLE_CORE_URL) || CORE_URL)
  .then((m) => { CORE = m; return m; })
  .catch(() => null);

/* Ce que CET appareil voit vraiment : version du tronc commun chargée, taille
   annoncée, taille réellement visible, densité. Deux bugs d'affichage sur trois
   venaient d'un désaccord entre ces nombres — et on ne peut pas les deviner. */
function displayProbe() {
  try {
    const w = Math.round(window.innerWidth);
    const h = Math.round(window.innerHeight);
    const cw = Math.round(document.documentElement.clientWidth);
    const ch = Math.round(document.documentElement.clientHeight);
    const ver = (CORE && CORE.CORE_VERSION) || '?';
    const dpr = Math.round((window.devicePixelRatio || 1) * 10) / 10;
    return ver + ' \u00b7 ' + w + '\u00d7' + h + ' \u00b7 visible ' + cw + '\u00d7' + ch + ' \u00b7 @' + dpr;
  } catch (e) { return '?'; }
}

const CSS = `
:host{display:block;height:100%;font-family:var(--skylight-sans,Figtree,system-ui,sans-serif);color:#1F2328;background:#fff}
*,*::before,*::after{box-sizing:border-box}
.page{height:100%;display:flex;flex-direction:column;background:#fff}
.hdr{flex:0 0 70px;display:flex;align-items:baseline;gap:14px;padding:0 22px}
.hdr h1{margin:0;font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:26px;font-weight:600;letter-spacing:-.01em}
.hdr .sub{font-size:12.5px;color:#8A8F9C}
.body{flex:1 1 auto;min-height:0;overflow:auto;padding:0 22px 22px;display:flex;justify-content:center}
.wrap{width:100%;max-width:760px}
.grp{margin-bottom:16px}
.gt{font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:17px;font-weight:600;letter-spacing:-.01em;margin:0 4px 9px}
.card{background:#fff;border:1px solid #E9EAF1;border-radius:20px;overflow:hidden}
.row{display:flex;align-items:center;gap:12px;padding:12px 16px;position:relative;min-height:52px;width:100%;border:0;background:none;font:inherit;color:inherit;text-align:left}
button.row{cursor:pointer}
.row+.row::before{content:'';position:absolute;left:16px;right:0;top:0;height:1px;background:#E9EAF1}
.rl{flex:1;min-width:0}
.rl b{display:block;font-size:15px;font-weight:600;letter-spacing:-.01em}
.rl span{display:block;font-size:12.5px;color:#8A8F9C;margin-top:2px}
.val{font-size:14px;color:#5A6074;font-weight:500;white-space:nowrap}
.ic{width:34px;height:34px;flex:0 0 34px;border-radius:10px;background:#EAF2FD;display:grid;place-items:center;color:#0A66D6}.sw{width:44px;height:26px;border-radius:999px;background:#D8DEE6;position:relative;flex:0 0 44px;transition:background .15s}
.sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2);transition:left .15s}
.sw.on{background:var(--f-blue,#007AFF)}
.sw.on::after{left:21px}
.st{width:22px;height:22px;border-radius:50%;flex:0 0 22px;display:grid;place-items:center;font-size:12px;font-weight:800;color:#fff}
.st.ok{background:#2E9E63}
.st.ko{background:#D9534F}
.st.opt{background:#C7CEDA}
.acc{cursor:pointer}
.acc .chev{color:#C7CEDA;font-size:18px;line-height:1;transition:transform .18s ease;display:inline-block}
.acc.open .chev{transform:rotate(90deg)}
.accbody{display:none}
.accbody.open{display:block}
.tag{font-size:11px;font-weight:600;border-radius:999px;padding:3px 8px;background:#F1F4F7;color:#5A6074}
.tag.ko{background:#FDECEA;color:#FF3B30}
.theme[disabled]{opacity:.55;cursor:default}
.theme.on .rl b{color:var(--f-brand,#007AFF)}
.theme .tag{white-space:nowrap}
.foot{font-size:12px;color:#8A8F9C;text-align:center;margin-top:8px;line-height:1.5}
.empty{padding:18px;font-size:13px;color:#8A8F9C}
.err{margin:16px;padding:14px;border-radius:12px;background:#FDF2F0;color:#FF3B30;font-size:13px}
.btn{height:36px;padding:0 14px;border-radius:18px;border:0;font:inherit;font-size:13px;font-weight:650;cursor:pointer;white-space:nowrap}
.btn.primary{background:var(--f-brand,#007AFF);color:#fff}
.btn.soft{background:#F1F6FF;color:#0A66D6}
.btn.ghost{background:none;color:#6B7280}
.btn.danger{background:#C0392B;color:#fff}
.btn[disabled]{opacity:.45;cursor:default}
.dangerrow .rl b{color:#C0392B}
.mask{position:fixed;inset:0;background:rgba(24,24,28,.42);display:grid;place-items:center;padding:18px;z-index:30}
.sheet{background:#fff;border-radius:20px;max-width:560px;width:100%;padding:20px 22px;box-shadow:0 24px 60px rgba(20,20,30,.3);max-height:90vh;overflow:auto}
.sheet h3{margin:0;font-size:18px;letter-spacing:-.015em}
.sheet .ss{font-size:13px;color:#8A8F9C;margin-top:3px;line-height:1.45}
.blk{margin-top:12px;border-radius:12px;padding:10px 12px;font-size:12.8px;line-height:1.5}
.blk.gone{background:#FFF5F3;border:1px solid #F3DCD6;color:#7A3B31}
.blk.stays{background:#F3F8F4;border:1px solid #DCEBE0;color:#2F5A3C}
.blk b{display:block;font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:4px;opacity:.8}
.blk ul{margin:0;padding-left:17px}
.inp2{width:100%;height:42px;border:1.5px solid #E9EAF1;border-radius:11px;padding:0 12px;font:inherit;font-size:14px;background:#fff}
.hint2{font-size:12px;color:#8A8F9C;margin-top:5px}
.foot2{display:flex;gap:9px;align-items:center;margin-top:14px}
.foot2 .sp{flex:1}
.stepline{display:flex;align-items:center;gap:11px;padding:11px 0;border-top:1px solid #F1F4F7}
.stepline:first-of-type{border-top:0}
.stepline .n{width:22px;height:22px;border-radius:50%;background:#EEF4FF;color:#0A66D6;display:grid;place-items:center;font-size:11.5px;font-weight:700;flex:0 0 22px}
.stepline .rl b{font-size:14px}
.stepline .rl span{font-size:12px}
@media (max-width:600px){.hdr{flex:0 0 60px;padding:0 12px}.hdr h1{font-size:20px}.body{padding:0 12px 88px}.row{padding:11px 13px}}
`;

class SkylightSettingsCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._built = false;
    this._profiles = [];
    this._loaded = false;
    this._kioskMod = null;   /* Kiosk Mode présent ? (null = pas encore vérifié) */
    this._uninstall = null;  /* null | confirm | guide */

  }

  setConfig(config) {
    this._cfg = config || {};
    this._built = false;
    if (this.shadowRoot) this.shadowRoot.innerHTML = '';
    this._loaded = false;
  }

  getCardSize() { return 14; }

  set hass(hass) {
    this._hass = hass;
    if (!this._built) this._build();
    const st = hass && hass.states && hass.states[this._kioskEnt()];
    const sig = (st ? st.state : 'absent') + '|' + Object.keys((hass && hass.states) || {}).length;
    if (sig !== this._sig) { this._sig = sig; this._paint(); }
    if (!this._loaded) this._load();
  }

  _kioskEnt() { return (this._cfg && this._cfg.kiosk_entity) || 'input_boolean.mode_kiosque'; }
  _profEnt() { return (this._cfg && this._cfg.profiles_entity) || 'todo.profils'; }

  _load() {
    const h = this._hass;
    if (!h || !h.callWS) return;
    this._loaded = true;

    /* Kiosk Mode (immersion) : détecté par le fichier qu'il sert.
       Daylight (calendrier). On les détecte par le fichier qu'ils servent. */
    if (this._kioskMod === null) this._probe('/hacsfiles/kiosk-mode/kiosk-mode.js', '_kioskMod');

    h.callWS({ type: 'todo/item/list', entity_id: this._profEnt() })
      .then((r) => {
        this._profiles = ((r && r.items) || []).map((it) => {
          let m = {};
          try { m = JSON.parse(it.description || '{}') || {}; } catch (e) { m = {}; }
          return { name: it.summary || '', id: m.i || '', cal: m.k || '' };
        });
        this._paint();
      })
      .catch(() => { this._loaded = false; });
  }

  _build() {
    try {
      this.shadowRoot.innerHTML = '<style>' + CSS + '</style>'
        + '<div class="page"><header class="hdr"><h1>Réglages</h1><span class="sub" id="sub"></span></header>'
        + '<div class="body"><div class="wrap" id="wrap"></div></div></div>';
      this._built = true;
      this._paint();
    } catch (e) {
      this.shadowRoot.innerHTML = '<div class="err">Réglages : ' + (e && e.message) + '</div>';
    }
  }

  _esc(s) { return CORE && CORE.esc ? CORE.esc(s) : String(s == null ? '' : s); }
  _st(e) { return this._hass && this._hass.states ? this._hass.states[e] : null; }

  /* présence d'un module HACS : on regarde s'il est défini, sinon s'il est servi */
  _probe(url, key) {
    fetch(url, { method: 'HEAD' })
      .then((r) => { this[key] = r.ok || r.status === 405 || r.status === 206; this._paint(); })
      .catch(() => { this[key] = false; this._paint(); });
  }

  _countStates(prefix) {
    const st = (this._hass && this._hass.states) || {};
    return Object.keys(st).filter((k) => k.indexOf(prefix) === 0).length;
  }

  _repasCount() {
    const j = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
    return j.filter((d) => !!this._st('input_text.repas_' + d)).length;
  }

  /* ---- diagnostic -------------------------------------------------- */
  _checks() {
    /* V2 : plus aucune entité à vérifier — les données vivent dans l'app. */
    const n = (this._profiles || []).length;
    return [
      { ok: n > 0, label: 'Registre des profils', hint: n ? n + ' personne' + (n > 1 ? 's' : '') : 'aucune personne enregistrée' },
      { ok: true, label: 'Données de l\u2019application', hint: 'stockées dans Home Assistant, sans aucune entité' },
      { ok: this._countStates('calendar.') > 0, label: 'Calendriers', hint: this._countStates('calendar.') + ' calendrier(s) dans Home Assistant' },
      { ok: true, label: 'Remise à zéro des routines', hint: 'gérée par l\u2019intégration, chaque nuit à 4 h' },
      { ok: true, label: 'Mode plein écran', hint: 'géré par l\u2019application, sans plugin' },
    ];
    const ids = this._profiles.map((p) => p.id).filter(Boolean);
    const hasAll = (prefix, list) => list.length > 0 && list.every((id) => !!this._st(prefix + id));
    const routines = ids.filter((id) => this._st('todo.routines_' + id));
    const counters = ids.filter((id) => this._st('counter.etoiles_' + id));

    const out = [];
    out.push({
      ok: !!this._st('todo.profils') && n > 0,
      label: 'Registre des profils',
      hint: n ? n + ' personne' + (n > 1 ? 's' : '') : 'aucune personne enregistrée',
    });
    out.push({
      ok: !!this._st('todo.taches_famille') && !!this._st('todo.recompenses') && !!this._st('todo.plats'),
      label: 'Listes de l\u2019app',
      hint: 'tâches, récompenses, plats',
    });
    out.push({
      ok: n > 0 && routines.length === n,
      label: 'Listes de routines',
      hint: n ? routines.length + ' sur ' + n : 'à créer',
    });
    out.push({
      ok: n > 0 && counters.length === n,
      label: 'Compteurs d\u2019étoiles',
      hint: n ? counters.length + ' sur ' + n : 'à créer',
    });
    out.push({
      ok: !!this._st('input_number.ordre_colonne_a_faire'),
      label: 'Ordre des colonnes',
      hint: 'input_number.ordre_colonne_a_faire',
    });
    out.push({
      ok: !!this._st('sensor.heure_actuelle'),
      label: 'Capteur d\u2019heure',
      hint: 'sensor.heure_actuelle',
    });
    out.push({
      ok: !!this._st('script.etoiles') && !!this._st('script.taches_remise_a_zero'),
      label: 'Scripts (étoiles, remise à zéro)',
      hint: 'script.etoiles · script.taches_remise_a_zero',
    });
    out.push({
      ok: !!this._st('automation.taches_remise_a_zero_4h'),
      label: 'Remise à zéro automatique',
      hint: 'chaque nuit à 4 h',
    });
out.push({
      ok: this._countStates('calendar.') > 0,
      label: 'Calendriers',
      hint: this._countStates('calendar.') + ' calendrier(s) dans Home Assistant',
    });
    out.push({
      ok: this._repasCount() === 7,
      label: 'Champs des repas',
      hint: this._repasCount() + ' sur 7 (input_text.repas_*)',
    });
    out.push({
      ok: !!this._st(this._kioskEnt()),
      label: 'Entité du mode plein écran',
      hint: this._kioskEnt(),
    });
    out.push({
      ok: this._kioskMod === true,
      label: 'Kiosk Mode (plugin HACS)',
      hint: this._kioskMod === null ? 'vérification…'
        : (this._kioskMod ? 'immersion : la barre HA est masquée'
          : 'indispensable — c\u2019est lui qui empêche de sortir de l\u2019app vers Home Assistant'),
    });
    out.push({
      ok: !!this._st('weather.forecast_maison'),
      label: 'Météo (facultatif)',
      hint: 'weather.forecast_maison',
      opt: true,
    });
    return out;
  }

  _paint() {
    if (!this._built) return;
    const root = this.shadowRoot;
    const wrap = root.getElementById('wrap');
    const sub = root.getElementById('sub');
    if (!wrap) return;

    const checks = this._checks();
    const req = checks.filter((c) => !c.opt);
    const ok = req.filter((c) => c.ok).length;
    const allOk = ok === req.length;
    const kioskOn = this._st(this._kioskEnt()) && this._st(this._kioskEnt()).state === 'on';
    const name = (this._cfg && this._cfg.family_name) || 'Famille';
    const themes = (this._cfg && this._cfg.themes) || [
      { id: 'skylight', name: 'Skylight Calendar', status: 'ready' },
      { id: 'apple', name: 'Apple', status: 'coming' },
    ];
    const theme = (this._cfg && this._cfg.theme) || 'skylight';

    if (sub) sub.textContent = name + ' · ' + ok + ' / ' + req.length + ' prérequis';

    const row = (c) => (
      '<div class="row"><span class="st ' + (c.ok ? 'ok' : (c.opt ? 'opt' : 'ko')) + '">'
      + (c.ok ? '✓' : (c.opt ? '·' : '✕')) + '</span>'
      + '<span class="rl"><b>' + this._esc(c.label) + '</b><span>' + this._esc(c.hint) + '</span></span>'
      + (c.ok ? '<span class="tag">OK</span>' : (c.opt ? '<span class="tag">option</span>' : '<span class="tag ko">manquant</span>'))
      + '</div>'
    );

    /* volet : fermé quand tout va bien, ouvert dès qu'il manque quelque chose */
    const autoOpen = !allOk;
    const open = (this._open === null || this._open === undefined) ? autoOpen : this._open;
    const missing = req.length - ok;

    wrap.innerHTML =
      '<div class="grp"><div class="gt">Installation</div><div class="card">'
      + '<button class="row acc' + (open ? ' open' : '') + '" id="acc">'
      + '<span class="st ' + (allOk ? 'ok' : 'ko') + '">' + (allOk ? '✓' : '!') + '</span>'
      + '<span class="rl"><b>Prérequis de l\u2019application</b>'
      + '<span>' + ok + ' sur ' + req.length + ' validé' + (ok > 1 ? 's' : '')
      + (allOk ? ' · tout est en place' : ' · ' + missing + ' manquant' + (missing > 1 ? 's' : ''))
      + '</span></span>'
      + '<span class="chev">›</span></button>'
      + '<div class="accbody' + (open ? ' open' : '') + '" id="accbody">' + checks.map(row).join('') + '</div>'
      + '</div></div>'

      + '<div class="grp"><div class="gt">Affichage</div><div class="card">'
      + '<button class="row" id="kiosk"><span class="ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4"/></svg></span><span class="rl"><b>Plein écran</b>'
      + '<span>Masque la barre de Home Assistant, comme une application.</span></span>'
      + '<span class="sw' + (kioskOn ? ' on' : '') + '"></span></button>'
      + '</div></div>'

      + '<div class="grp"><div class="gt">Thème</div><div class="card">'
      + themes.map((t) => {
        const on = theme === t.id;
        const coming = t.status && t.status !== 'ready';
        const ic = t.id === 'apple'
          ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/><path d="M18.5 15l.7 2.1 2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7.7-2.1z"/></svg>'
          : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M9 9v11M15 9v11"/></svg>';
        return '<button class="row theme' + (on ? ' on' : '') + '" data-theme="' + this._esc(t.id) + '"' + (coming ? ' disabled' : '') + '>'
          + '<span class="ic">' + ic + '</span>'
          + '<span class="rl"><b>' + this._esc(t.name) + '</b><span>' + this._esc(coming ? 'Bientôt disponible' : (t.description || '')) + '</span></span>'
          + (coming ? '<span class="tag">Bientôt</span>' : (on ? '<span class="tag">Actif</span>' : '<span class="tag">Choisir</span>'))
          + '</button>';
      }).join('')
      + '</div></div>'

      + '<div class="grp"><div class="gt">Aide et données</div><div class="card">'
      + '<button class="row" type="button" data-tours><span class="ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg></span>'
      + '<span class="rl"><b>Revoir les tutoriels</b><span>Les fiches d’aide s’afficheront à nouveau sur chaque écran.</span></span><span class="chev">›</span></button>'
      + (this._cfg && this._cfg.has_backup
        ? '<button class="row" type="button" data-restore><span class="ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></span>'
          + '<span class="rl"><b>Récupérer mes anciennes données</b><span>Celles mises de côté par « Repartir de zéro ».</span></span><span class="chev">›</span></button>'
        : '')
      + '<button class="row" type="button" data-fresh><span class="ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg></span>'
      + '<span class="rl"><b>Repartir de zéro</b><span>Rouvre l’accueil guidé et les tutoriels. Vos données sont mises de côté, pas effacées.</span></span><span class="chev">›</span></button>'
      + '</div></div>'

      + '<div class="grp"><div class="gt">Application</div><div class="card">'
      + '<div class="row"><span class="rl"><b>Version</b><span>App Famille</span></span>'
      + '<span class="val">' + this._esc(this._cfg.version || '0.1.0') + '</span></div>'
      /* témoin d'affichage : ce que CET appareil voit vraiment. Sert à savoir
         si le client a bien chargé la dernière version, et quelle taille il
         annonce — les deux causes de bug qu'on ne peut pas deviner à distance. */
      + '<div class="row"><span class="rl"><b>Affichage mesuré</b><span>Tronc commun, fenêtre, zone visible</span></span>'
      + '<span class="val" style="font-size:11px">' + this._esc(displayProbe()) + '</span></div>'
      + '</div></div>'

      + '<div class="grp"><div class="gt">Désinstallation</div><div class="card">'
      + '<div class="row dangerrow"><span class="rl"><b>Désinstaller Skylight Hub Family</b><span>Retire l’application et efface ce que tu y as saisi, avec les calendriers qu’elle a créés. Tes calendriers Apple et Google restent.</span></span>'
      + '<button class="btn soft" type="button" data-uninstall>Désinstaller…</button></div>'
      + '</div></div>'

      + this._uninstallHtml();

    const k = root.getElementById('kiosk');
    if (k) k.addEventListener('click', () => this._toggleKiosk());

    root.querySelectorAll('.theme[data-theme]').forEach((b) => {
      if (b.disabled) return;
      b.addEventListener('click', () => this._setTheme(b.dataset.theme));
    });

    const tr = root.querySelector('[data-tours]');
    if (tr) tr.addEventListener('click', () => {
      const h = this._hass;
      if (!h) return;
      h.callWS({ type: 'skylight_hub_family/tour', reset: true })
        .then(() => { try { window.dispatchEvent(new CustomEvent('skylight-tours-reset')); } catch (e) { /* ignore */ } })
        .catch(() => {});
    });
    const rs = root.querySelector('[data-restore]');
    if (rs) rs.addEventListener('click', async () => {
      const h = this._hass;
      if (!h) return;
      let ok = false;
      try {
        const m = await import('/skylight-static/firstrun.js?v=0.6.0');
        ok = await m.confirmAlert(document.body, { title: 'Récupérer vos anciennes données ?', text: 'Les profils, tâches, étoiles et repas mis de côté reviennent. Ce que vous avez créé depuis sera remplacé.', ok: 'Récupérer', danger: true });
      } catch (e) { ok = window.confirm('Récupérer vos anciennes données ? Ce que vous avez créé depuis sera remplacé.'); }
      if (!ok) return;
      try { await h.callWS({ type: 'skylight_hub_family/restore_backup' }); location.reload(); } catch (e) { /* ignore */ }
    });
    const fr = root.querySelector('[data-fresh]');
    if (fr) fr.addEventListener('click', async () => {
      const h = this._hass;
      if (!h) return;
      let ok = false;
      try {
        const m = await import('/skylight-static/firstrun.js?v=0.6.0');
        ok = await m.confirmAlert(document.body, { title: 'Repartir de zéro ?', text: 'L’application redevient neuve : accueil guidé et tutoriels. Vos profils, tâches, étoiles et repas sont mis de côté, et « Récupérer mes anciennes données » les remet en place. Les calendriers ne sont pas touchés.', ok: 'Repartir de zéro', danger: true });
      } catch (e) { ok = window.confirm('Repartir de zéro ? Vos données seront mises de côté.'); }
      if (!ok) return;
      try { await h.callWS({ type: 'skylight_hub_family/fresh_start' }); location.reload(); } catch (e) { /* ignore */ }
    });
    const u = root.querySelector('[data-uninstall]');
    if (u) u.addEventListener('click', () => { this._uninstall = 'confirm'; this._paint(); });
    const uc = root.querySelector('[data-u-cancel]');
    if (uc) uc.addEventListener('click', () => { this._uninstall = null; this._paint(); });
    const ug = root.querySelector('[data-u-guide]');
    if (ug) ug.addEventListener('click', () => { this._uninstall = 'guide'; this._paint(); });
    const ue = root.querySelector('[data-u-export]');
    if (ue) ue.addEventListener('click', () => this._exportJson());
    const ut = root.querySelector('#u-type');
    const ud = root.querySelector('[data-u-delete]');
    if (ut && ud) {
      ut.addEventListener('input', () => { ud.disabled = ut.value.trim().toUpperCase() !== 'SUPPRIMER'; });
      ud.addEventListener('click', () => this._doWipe());
    }
    root.querySelectorAll('[data-u-open]').forEach((b) => b.addEventListener('click', () => {
      window.open(b.dataset.uOpen, '_blank', 'noopener');
    }));
    const uf = root.querySelector('[data-u-finish]');
    if (uf) uf.addEventListener('click', () => { this._uninstall = null; this._paint(); });

    const acc = root.getElementById('acc');
    const accBody = root.getElementById('accbody');
    if (acc && accBody) {
      acc.addEventListener('click', () => {
        const isOpen = accBody.classList.contains('open');
        this._open = !isOpen;
        accBody.classList.toggle('open', !isOpen);
        acc.classList.toggle('open', !isOpen);
      });
    }
  }

  _uninstallHtml() {
    if (!this._uninstall) return '';
    if (this._uninstall === 'confirm') {
      return '<div class="mask"><div class="sheet">'
        + '<h3>Retirer Skylight Hub Family ?</h3>'
        + '<div class="ss">Cette action est définitive : ce qui est listé ci-dessous ne pourra pas être récupéré, sauf si tu enregistres une copie.</div>'
        + '<div class="blk gone"><b>Ce qui sera effacé</b><ul><li>La famille et les profils</li><li>Les repas de la semaine</li><li>Les étoiles et les récompenses</li><li>Les réglages de l’application (thème, affichage)</li><li>Les calendriers créés par l’application pendant l’installation</li></ul></div>'
        + '<div class="blk stays"><b>Ce qui ne change pas</b><ul><li>Tes calendriers Apple, Google, et ceux qui existaient avant l’application</li><li>Le reste de ton Home Assistant</li></ul></div>'
        + '<div class="foot2"><button class="btn soft" type="button" data-u-export>Garder une copie</button><span class="hint2" style="margin:0">Un fichier avec la famille, les repas et les étoiles.</span></div>'
        + '<div style="margin-top:14px"><div style="font-size:12.5px;font-weight:650;margin-bottom:6px">Pour confirmer, tapez SUPPRIMER</div>'
        + '<input class="inp2" id="u-type" placeholder="SUPPRIMER" autocomplete="off"><div class="hint2">Cette étape évite une suppression par erreur.</div></div>'
        + '<div class="foot2"><button class="btn ghost" type="button" data-u-cancel>Annuler</button><span class="sp"></span>'
        + '<button class="btn danger" type="button" data-u-delete disabled>Supprimer et continuer</button></div>'
        + '</div></div>';
    }
    return '<div class="mask"><div class="sheet">'
      + '<h3>Il reste trois gestes</h3>'
      + '<div class="ss">Ce que tu avais saisi dans l’application a été effacé. Pour la retirer complètement :</div>'
      + '<div style="margin-top:12px">'
      + '<div class="stepline"><span class="n">1</span><div class="rl"><b>Supprimer l’intégration</b><span>Paramètres → Appareils et services → Skylight Hub Family → Supprimer</span></div><button class="btn soft" type="button" data-u-open="/config/integrations/integration/skylight_hub_family">Ouvrir</button></div>'
      + '<div class="stepline"><span class="n">2</span><div class="rl"><b>Retirer de HACS</b><span>HACS → Skylight Hub Family → Retirer</span></div><button class="btn soft" type="button" data-u-open="/hacs">Ouvrir</button></div>'
      + '<div class="stepline"><span class="n">3</span><div class="rl"><b>Redémarrer Home Assistant</b><span>Le raccourci Skylight disparaît au redémarrage.</span></div><button class="btn soft" type="button" data-u-open="/developer-tools/restart">Redémarrer</button></div>'
      + '</div>'
      + '<div class="hint2" style="margin-top:10px">L’application ne peut pas se retirer elle-même : c’est Home Assistant et HACS qui installent et désinstallent.</div>'
      + '<div class="foot2"><span class="sp"></span><button class="btn primary" type="button" data-u-finish>J’ai terminé</button></div>'
      + '</div></div>';
  }

  _exportJson() {
    const h = this._hass;
    if (!h || !h.callWS) return;
    h.callWS({ type: 'skylight_hub_family/config' })
      .then((cfg) => {
        const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        const d = new Date();
        a.href = URL.createObjectURL(blob);
        a.download = 'skylight-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      })
      .catch(() => { /* l'export reste optionnel */ });
  }

  _doWipe() {
    const h = this._hass;
    if (!h || !h.callWS) return;
    h.callWS({ type: 'skylight_hub_family/wipe' })
      .then(() => { this._uninstall = 'guide'; this._paint(); })
      .catch((e) => { this._uninstall = 'confirm'; this._paint(); });
  }

  _setTheme(id) {
    const h = this._hass;
    if (!h || !h.callWS) return;
    h.callWS({ type: 'skylight_hub_family/settings', theme: id })
      .then(() => {
        if (this._cfg) this._cfg.theme = id;
        this._paint();
        try { window.dispatchEvent(new CustomEvent('skylight-theme-changed', { detail: { theme: id } })); } catch (e) { /* ignore */ }
      })
      .catch(() => { /* le réglage reste inchangé */ });
  }

  _toggleKiosk() {
    const h = this._hass;
    if (!h) return;
    const on = this._st(this._kioskEnt()) && this._st(this._kioskEnt()).state === 'on';
    h.callService('input_boolean', on ? 'turn_off' : 'turn_on', { entity_id: this._kioskEnt() });
  }
}

customElements.define('skylight-settings-card', SkylightSettingsCard);
coreReady.then(() => {
  document.querySelectorAll('skylight-settings-card').forEach((el) => {
    if (el && el._built && el._paint) el._paint();
  });
});
window.customCards = window.customCards || [];
window.customCards.push({ type: 'skylight-settings-card', name: 'Skylight Réglages', description: 'Diagnostic d’installation et réglages de l’app Famille' });
