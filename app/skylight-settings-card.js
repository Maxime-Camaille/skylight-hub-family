/* skylight-settings-card — écran « Réglages » du style Skylight
 *
 * 15 déc. 2026, l'utilisateur : « je me rends compte qu'on n'est pas du tout ISO avec le menu réglage de Apple […] tout doit
 * être ISO, mais chacun dans leur style ». Les deux styles ont donc les MÊMES rubriques, dans le même ordre :
 *   Famille › Profils
 *   Apparence · Veille · Météo · Comptes à rebours · Alertes · Calendriers
 *   Style de l'application · Plein écran · Revoir les tutoriels
 *   Repartir de zéro · Désinstaller
 * Les réglages propres à l'écran (veille, météo, apparence, son…) sont rangés au même endroit que ceux du style Apple
 * (localStorage « shf-apple-device » et « maison-theme ») : on les retrouve en changeant de style.
 * Le rendu reste celui de Skylight : titres à empattements, cartes blanches arrondies, pastilles douces.
 */

const VER = '0.6.42';
const CORE_URL = `/skylight-hub-family/app/famille-core.js?v=${VER}`;
let CORE = null;
const coreReady = import((typeof window !== 'undefined' && window.FAMILLE_CORE_URL) || CORE_URL)
  .then((m) => { CORE = m; return m; })
  .catch(() => null);
const avatarHtml = (p) => (CORE && CORE.avatarHtml ? CORE.avatarHtml(p) : String((p && p.name) || '?').charAt(0).toUpperCase());
let VEIL = null;
const veil = () => (VEIL ? Promise.resolve(VEIL) : import(`/skylight-hub-family/app/skylight-veille.js?v=${VER}`).then((m) => { VEIL = m; return m; }));

const SF = (n) => `/skylight-hub-family/app/apple/assets/sf/${n}.png`;
const THK = 'maison-theme';
const SAVERS = [[0, 'Jamais'], [1, '1 min'], [5, '5 min'], [10, '10 min']];
const HELLOS = [['toujours', 'Toujours'], ['jour', '1× par jour'], ['jamais', 'Jamais']];
const FACES = [['hv', 'Maison'], ['big', 'Horloge']];
const HORIZ = [['1m', '1 mois'], ['3m', '3 mois'], ['all', 'Tous']];
const LOOKS = [['auto', 'Automatique'], ['light', 'Clair'], ['dark', 'Sombre']];
const PAGES = {
  apparence: ['Apparence', 'sun_max_fill', '#E8F1FF', '#2F6FD6'],
  veille: ['Veille', 'moon_zzz_fill', '#EEEBFF', '#5B4BD1'],
  meteo: ['Météo', 'cloud_sun_fill', '#E4F5FC', '#1E8CB8'],
  rebours: ['Jour J', 'timer', '#FFF1E0', '#D9730D'],
  alertes: ['Alertes', 'bell_fill', '#FDE9E7', '#D2473A'],
  calendriers: ['Calendriers', 'calendar', '#FDE9E7', '#D2473A'],
  style: ['Style de l’application', 'paintbrush_fill', '#F4E9FB', '#9A4CC7'],
};
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const pad = (n) => String(n).padStart(2, '0');
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const sod = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const dShort = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;

const CSS = `
:host{display:block;height:100%;font-family:var(--skylight-sans,Figtree,system-ui,sans-serif);color:#1F2328;background:#fff;
  --ink2:#8A8F9C;--line:#E9EAF1;--card:#fff;--page:#fff;--soft:#F6F4F0;--blue:#0A66D6}
*,*::before,*::after{box-sizing:border-box}
button{font:inherit;color:inherit}
.page{height:100%;display:flex;flex-direction:column;background:var(--page)}
.hdr{flex:0 0 auto;display:flex;align-items:center;gap:14px;padding:16px max(22px,calc((100% - 760px)/2)) 12px}
.hdr img{width:52px;height:52px;border-radius:12px;flex:0 0 52px;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.hdr h1{margin:0;font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:26px;font-weight:600;letter-spacing:-.01em;line-height:1.1}
.hdr .sub{display:block;font-size:13px;color:var(--ink2);margin-top:3px}
.back{display:inline-flex;align-items:center;gap:4px;border:0;background:none;padding:6px 8px 6px 0;color:var(--blue);font-size:15px;font-weight:600;cursor:pointer}
.back::before{content:'‹';font-size:24px;line-height:.8;margin-top:-2px}
.hdr.sub2{flex-direction:column;align-items:flex-start;gap:2px}
.body{flex:1 1 auto;min-height:0;overflow:auto;padding:4px 22px 0;display:block;-webkit-overflow-scrolling:touch}
.wrap{width:100%;max-width:760px;margin:0 auto;padding-bottom:28px;box-sizing:border-box}
.grp{margin-bottom:22px}
.gt{font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:17px;font-weight:600;letter-spacing:-.01em;margin:0 4px 9px}
.gf{font-size:13px;line-height:1.5;color:var(--ink2);margin:8px 6px 0}
.gf b{color:#4A505E}
.card{background:var(--card);border:1px solid var(--line);border-radius:20px;overflow:hidden}
.row{display:flex;align-items:center;gap:12px;padding:11px 16px;position:relative;min-height:54px;width:100%;border:0;background:none;text-align:left}
button.row,label.row{cursor:pointer}
.row+.row::before{content:'';position:absolute;left:62px;right:0;top:0;height:1px;background:var(--line)}
.row.np+.row::before,.row.np::before{left:16px}
.avs{display:flex;flex:0 0 auto}.avs .av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;overflow:hidden;color:#fff;font-weight:700;font-size:15px;border:2px solid var(--card);margin-left:-10px}.avs .av:first-child{margin-left:0}.avs .av img{width:100%;height:100%;object-fit:cover}
.ic{width:34px;height:34px;flex:0 0 34px;border-radius:10px;background:var(--q,#EAF2FD);display:grid;place-items:center}
.ic i{width:19px;height:19px;background:var(--qi,#0A66D6);-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}
.rl{flex:1;min-width:0}
.rl b{display:block;font-size:15.5px;font-weight:600;letter-spacing:-.01em}
.rl span{display:block;font-size:13px;color:var(--ink2);margin-top:2px;line-height:1.35}
.val{font-size:14.5px;color:#5A6074;white-space:nowrap;max-width:46%;overflow:hidden;text-overflow:ellipsis}
.chev{color:#C2C6D0;font-size:22px;line-height:1;margin-left:-4px}
.ok{color:var(--blue);font-size:18px;font-weight:700}
.sw{width:51px;height:31px;border-radius:999px;background:#E3E6EC;position:relative;flex:0 0 51px;transition:background .2s}
.sw::after{content:'';position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.18);transition:transform .22s cubic-bezier(.3,1.3,.5,1)}
.sw.on{background:#34C759}.sw.on::after{transform:translateX(20px)}
.seg{display:flex;background:var(--soft);border-radius:12px;padding:3px;gap:2px;flex-wrap:nowrap}
.seg button{border:0;background:none;border-radius:9px;padding:7px 11px;font-size:13.5px;font-weight:600;color:#5A6074;cursor:pointer;white-space:nowrap}
.seg button.on{background:#fff;color:#1F2328;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.row.stack{flex-wrap:wrap}.row.stack .seg{margin-left:46px}
.fam-in{flex:1 1 auto;min-width:0;max-width:16rem;margin-left:auto;text-align:right;font:inherit;font-size:15px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--soft);color:inherit}
input[type=time]{font:inherit;font-size:15px;border:1px solid var(--line);border-radius:10px;padding:6px 10px;background:var(--soft);color:inherit}
.walls{display:flex;gap:12px;flex-wrap:wrap}
.walls button{width:46px;height:46px;border-radius:12px;border:0;cursor:pointer;box-shadow:inset 0 0 0 .5px rgba(0,0,0,.15)}
.walls button.on{box-shadow:0 0 0 2.5px #fff,0 0 0 5px var(--blue)}
.phs{display:flex;gap:8px;flex-wrap:wrap;padding:0 16px 14px 62px}
.phs span{position:relative;width:64px;height:64px;border-radius:10px;overflow:hidden;background:var(--soft)}
.phs img{width:100%;height:100%;object-fit:cover}
.phs button{position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:13px;line-height:22px;padding:0;cursor:pointer}
.add{display:inline-flex;align-items:center;gap:6px;border-radius:999px;background:#EEF4FF;color:var(--blue);font-size:13.5px;font-weight:650;padding:7px 12px;cursor:pointer}
.add input{display:none}
.looks{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:16px}
.look{border:0;background:none;cursor:pointer;display:grid;justify-items:center;gap:8px;padding:0}
.look .pv{width:100%;max-width:150px;aspect-ratio:4/3;border-radius:14px;border:1px solid var(--line);overflow:hidden;display:grid;grid-template-columns:22% 1fr;position:relative}
.look .pv i{display:block}
.look .pv .r{background:#F3EFE8}.look .pv .m{background:#fff;padding:12%;display:grid;gap:8%;align-content:start}
.look .pv .m b{display:block;height:9px;border-radius:5px;background:#E3DDD3}.look .pv .m b:first-child{width:60%;background:#C9C2B6}
.look .pv.dk .r{background:#2A2A2C}.look .pv.dk .m{background:#1C1C1E}.look .pv.dk .m b{background:#3A3A3C}.look .pv.dk .m b:first-child{background:#5A5A5E}
.look .pv.au{background:linear-gradient(135deg,#fff 50%,#1C1C1E 50%)}
.look .pv.au .r,.look .pv.au .m{background:transparent}
.look span{font-size:14px;font-weight:600;color:#5A6074}
.look .dot{width:22px;height:22px;border-radius:50%;border:1.5px solid #C2C6D0;display:grid;place-items:center;color:#fff;font-size:13px}
.look.on .dot{background:var(--blue);border-color:var(--blue)}.look.on span{color:#1F2328}
.cdx{display:flex;align-items:center;gap:14px;padding:16px}
.cdx .e{font-size:34px}.cdx .n{margin-left:auto;text-align:center;font-family:var(--skylight-serif,Literata,Georgia,serif)}
.cdx .n b{display:block;font-size:30px;line-height:1;font-weight:600}.cdx .n small{font-size:12px;color:var(--ink2)}
.em{width:34px;height:34px;flex:0 0 34px;border-radius:10px;background:var(--soft);display:grid;place-items:center;font-size:19px}
.none{font-size:14px;color:var(--ink2);padding:14px 16px}
.dng b{color:#C0392B}
.btn{height:36px;padding:0 14px;border-radius:18px;border:0;font:inherit;font-size:13px;font-weight:650;cursor:pointer;white-space:nowrap}
.btn.primary{background:var(--f-brand,#007AFF);color:#fff}
.btn.soft{background:#F1F6FF;color:#0A66D6}
.btn.ghost{background:none;color:#6B7280}
.btn.danger{background:#C0392B;color:#fff}
.btn[disabled]{opacity:.45;cursor:default}
.mask{position:fixed;inset:0;background:rgba(24,24,28,.42);display:grid;place-items:center;padding:18px;z-index:30}
.sheet{background:#fff;border-radius:20px;max-width:560px;width:100%;padding:20px 22px;box-shadow:0 24px 60px rgba(20,20,30,.3);max-height:calc(var(--shf-h,100vh)*0.9);overflow:auto}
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
.stepline .rl b{font-size:14px}.stepline .rl span{font-size:12px}
.err{margin:16px;padding:14px;border-radius:12px;background:#FDF2F0;color:#FF3B30;font-size:13px}
@media (max-width:600px){.hdr{padding:12px 12px 10px}.hdr h1{font-size:21px}.hdr img{width:44px;height:44px;flex-basis:44px}.body{padding:2px 12px 0}.wrap{padding-bottom:calc(112px + var(--shf-sab,env(safe-area-inset-bottom,0px)))}.row{padding:11px 13px}
  .row.stack .seg{margin-left:0;width:100%}.row.stack .seg button{flex:1}.phs{padding-left:13px}.looks{gap:8px;padding:14px 10px}}
`;

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (name, bg, fg) => `<span class="ic" style="--q:${bg};--qi:${fg}"><i style="--m:url(${SF(name)})"></i></span>`;
const seg = (list, cur, act) => `<div class="seg" role="radiogroup">${list.map(([v, n]) => `<button type="button" role="radio" class="${String(cur) === String(v) ? 'on' : ''}" aria-checked="${String(cur) === String(v)}" data-act="${act}" data-v="${esc(v)}">${esc(n)}</button>`).join('')}</div>`;

class SkylightSettingsCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._built = false;
    this._page = '';
    this._uninstall = null;  /* null | confirm | guide */
    this._ph = null;         /* photos de veille : [{ id, url }] */
    this._up = null;         /* rendez-vous à venir (comptes à rebours, alertes) */
    this._onDev = () => this._paint();
  }

  setConfig(config) {
    this._cfg = config || {};
    this._built = false;
    if (this.shadowRoot) this.shadowRoot.innerHTML = '';
  }

  getCardSize() { return 14; }

  connectedCallback() { window.addEventListener('skylight-device-changed', this._onDev); }
  disconnectedCallback() { window.removeEventListener('skylight-device-changed', this._onDev); }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._built) this._build();
    const kiosk = this._kioskOn();
    if (first || kiosk !== this._kioskWas) { this._kioskWas = kiosk; this._paint(); }
  }

  _kioskEnt() { return (this._cfg && this._cfg.kiosk_entity) || 'input_boolean.mode_kiosque'; }
  _st(e) { return this._hass && this._hass.states ? this._hass.states[e] : null; }
  _kioskOn() { const s = this._st(this._kioskEnt()); return !!(s && s.state === 'on'); }
  _dev() { return VEIL ? VEIL.devGet() : { sleep: { on: true, a: '22:00', b: '06:30' }, saver: 5, cdh: '3m', face: 'hv', wall: 'fuchsia', hello: 'jour', als: true, haWx: '' }; }
  _look() { try { return localStorage.getItem(THK) || 'auto'; } catch (e) { return 'auto'; } }

  _build() {
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="page"><header class="hdr" id="hdr"></header><div class="body"><div class="wrap" id="wrap"></div></div></div><div id="ov"></div>`;
    this._built = true;
    this.shadowRoot.addEventListener('click', (e) => this._click(e));
    this.shadowRoot.addEventListener('change', (e) => this._change(e));
    this.shadowRoot.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.in === 'fam') e.target.blur(); });
    veil().then(() => this._paint()).catch(() => {});
    this._paint();
    /* « Choisir un rendez-vous » depuis l'Accueil (widget Bientôt vide) : ouvre la page Compte à rebours */
    this._onAct = () => { let a = ''; try { a = sessionStorage.getItem('shf-act') || ''; } catch (e) { /* rien */ }
      if (a !== 'rebours') return; try { sessionStorage.removeItem('shf-act'); } catch (e) { /* rien */ } this._go('rebours'); };
    window.addEventListener('skylight-act', this._onAct);
    this._onAct();
  }

  _go(page) {
    this._page = page;
    this._paint();
    const b = this.shadowRoot.querySelector('.body'); if (b) b.scrollTop = 0;
    if (page === 'veille' && !this._ph) this._loadPhotos();
    if ((page === 'rebours' || page === 'alertes' || page === '') && !this._up) this._loadUpcoming();
  }

  /* ---------------- pages ---------------- */
  _paint() {
    if (!this._built) return;
    const hdr = this.shadowRoot.getElementById('hdr'), wrap = this.shadowRoot.getElementById('wrap');
    if (!hdr || !wrap) return;
    const p = PAGES[this._page];
    const ver = this._cfg.version ? 'Version ' + this._cfg.version : '';
    hdr.className = p ? 'hdr sub2' : 'hdr';
    hdr.innerHTML = p
      ? `<button class="back" type="button" data-act="back">Réglages</button><h1>${esc(p[0])}</h1>`
      : `<img src="/skylight-hub-family/app/apple/assets/icon/icon.svg" alt=""><div><h1>Skylight Hub Family</h1><span class="sub">Réglages${ver ? ' · ' + esc(ver) : ''}</span></div>`;
    try {
      wrap.innerHTML = p ? this['_p_' + this._page]() : this._main();
    } catch (e) { wrap.innerHTML = `<div class="err">Réglages : ${esc(e && e.message)}</div>`; }
    this.shadowRoot.getElementById('ov').innerHTML = this._uninstallHtml();
  }

  _main() {
    const s = this._dev();
    const profs = this._cfg.profiles || [];
    const look = (LOOKS.find(([v]) => v === this._look()) || LOOKS[0])[1];
    const veilleV = s.sleep && s.sleep.on ? `${s.sleep.a} – ${s.sleep.b}` : (s.saver ? `Après ${s.saver} min` : 'Manuelle');
    const wx = this._wxId(), wst = wx && this._st(wx);
    const meteoV = wst ? `${(wst.attributes && wst.attributes.friendly_name) || wx}${wst.attributes && wst.attributes.temperature != null ? ' · ' + Math.round(wst.attributes.temperature) + '°' : ''}` : 'Aucune';
    const cds = this._upCds();
    const nCal = new Set(profs.flatMap((x) => x.calendars || [])).size;
    const val = {
      apparence: look, veille: veilleV, meteo: meteoV,
      rebours: this._up ? (cds.length ? `${cds[0].t} · ${this._jTxt(cds[0])}` : 'Aucun') : '',
      alertes: s.als === false ? 'Sans son' : 'Avec son',
      calendriers: nCal ? `${nCal} calendrier${nCal > 1 ? 's' : ''}` : 'Aucun',
      style: 'Skylight',
    };
    const row = (id) => { const [n, i, bg, fg] = PAGES[id]; return `<button class="row" type="button" data-go="${id}">${ic(i, bg, fg)}<span class="rl"><b>${esc(n)}</b></span><span class="val">${esc(val[id] || '')}</span><span class="chev">›</span></button>`; };
    const famRaw = String(window.__shfFamily || '').trim();
    const fam = famRaw === 'Ma famille' ? '' : famRaw;
    return `
      <div class="grp"><div class="card">
        <label class="row">${ic('house_fill', '#F1EFEA', '#6B6458')}<span class="rl"><b>Nom</b></span><input class="fam-in" data-in="fam" maxlength="40" placeholder="Facultatif" autocomplete="off" enterkeyhint="done" value="${esc(fam)}"></label>
        <button class="row" type="button" data-act="profils">${profs.length ? `<span class="avs">${profs.slice(0, 4).map((x) => `<span class="av" style="background:${esc(x.color || '#B9C2CF')}">${avatarHtml(x)}</span>`).join('')}</span>` : ic('person_2_fill', '#F1EFEA', '#6B6458')}<span class="rl"><b>Profils</b><span>${esc(profs.map((x) => x.name).join(', ') || 'Aucune personne')}</span></span><span class="chev">›</span></button>
      </div><p class="gf">Le nom de la famille s’affiche en haut de chaque écran, s’il y a la place.</p></div>
      <div class="grp"><div class="gt">Écran</div><div class="card">${['veille', 'meteo', 'rebours', 'alertes', 'calendriers'].map(row).join('')}</div></div>
      <div class="grp"><div class="gt">Application</div><div class="card">
        ${row('style')}
        <button class="row" type="button" data-act="kiosk" role="switch" aria-checked="${this._kioskOn()}">${ic('display', '#E6F4F7', '#1C8AA0')}<span class="rl"><b>Plein écran</b></span><span class="sw${this._kioskOn() ? ' on' : ''}"></span></button>
        <button class="row" type="button" data-act="tours">${ic('sparkles', '#FFF1E0', '#D9730D')}<span class="rl"><b>Revoir les tutoriels</b></span><span class="chev">›</span></button>
      </div><p class="gf">Le plein écran masque la barre et le menu de Home Assistant, pour une tablette posée ou accrochée au mur.</p></div>
      <div class="grp"><div class="gt">Données</div><div class="card">
        <button class="row np" type="button" data-act="copy"><span class="rl"><b style="color:var(--blue)">Enregistrer une copie</b><span>Sauvegarde tout dans un fichier.</span></span></button>
        <button class="row np dng" type="button" data-act="fresh"><span class="rl"><b>Repartir de zéro</b><span>Efface tout et relance l’accueil guidé.</span></span></button>
        <button class="row np dng" type="button" data-act="uninstall"><span class="rl"><b>Désinstaller Skylight Hub Family</b><span>Retire l’application.</span></span><span class="chev">›</span></button>
      </div></div>`;
  }

  _p_apparence() {
    const cur = this._look();
    return `<div class="grp"><div class="card"><div class="looks" role="radiogroup" aria-label="Apparence">${LOOKS.map(([v, n]) => `<button class="look${cur === v ? ' on' : ''}" type="button" role="radio" aria-checked="${cur === v}" data-act="look" data-v="${v}"><span class="pv ${v === 'dark' ? 'dk' : v === 'auto' ? 'au' : ''}"><i class="r"></i><i class="m"><b></b><b></b><b></b></i></span><span>${n}</span><i class="dot">${cur === v ? '✓' : ''}</i></button>`).join('')}</div></div>
      <p class="gf">« Automatique » suit le réglage clair ou sombre de la tablette. Le même choix s’applique au style Apple.</p></div>`;
  }

  _p_veille() {
    const s = this._dev(), sl = s.sleep || {};
    const how = sl.on && s.saver ? `L’écran se met en veille de ${sl.a} à ${sl.b}, et aussi après ${s.saver} min sans activité le reste de la journée.`
      : sl.on ? `L’écran se met en veille de ${sl.a} à ${sl.b}.`
        : s.saver ? `L’écran se met en veille après ${s.saver} min sans activité.` : 'La veille ne se lance jamais toute seule : utilisez « Mettre en veille maintenant ».';
    const W = (VEIL && VEIL.WALLS) || {};
    const ph = this._ph || [];
    return `
      <div class="grp"><div class="gt">Mise en veille</div><div class="card">
        <button class="row" type="button" data-act="sleep" role="switch" aria-checked="${!!sl.on}">${ic('moon_zzz_fill', '#EEEBFF', '#5B4BD1')}<span class="rl"><b>Veille programmée</b></span><span class="sw${sl.on ? ' on' : ''}"></span></button>
        ${sl.on ? `<label class="row np"><span class="rl"><b>De</b></span><input type="time" data-in="a" value="${esc(sl.a)}"></label><label class="row np"><span class="rl"><b>À</b></span><input type="time" data-in="b" value="${esc(sl.b)}"></label>` : ''}
        <div class="row stack">${ic('timer', '#FFF1E0', '#D9730D')}<span class="rl"><b>Après inactivité</b></span>${seg(SAVERS, s.saver, 'saver')}</div>
      </div><p class="gf">${esc(how)}${sl.on ? ' Pendant la plage programmée, l’écran est assombri et se rendort après une minute sans activité.' : ''}</p></div>
      <div class="grp"><div class="gt">Au réveil</div><div class="card">
        <div class="row stack">${ic('sparkles', '#FFF1E0', '#D9730D')}<span class="rl"><b>Animation « Bonjour »</b></span>${seg(HELLOS, s.hello || 'jour', 'hello')}</div>
      </div><p class="gf">Touchez l’écran pour revenir là où vous étiez.</p></div>
      <div class="grp"><div class="gt">Écran de veille</div><div class="card">
        <div class="row stack">${ic('clock_fill', '#E8F1FF', '#2F6FD6')}<span class="rl"><b>Cadran</b><span>${s.face === 'big' ? 'Une grande horloge, rien d’autre.' : 'L’heure, la météo, les rendez-vous à venir et les jours J à venir.'}</span></span>${seg(FACES, s.face === 'big' ? 'big' : 'hv', 'face')}</div>
        <div class="row stack">${ic('paintbrush_fill', '#F4E9FB', '#9A4CC7')}<span class="rl"><b>Fond</b><span>Ne concerne que l’écran de veille.</span></span><div class="walls" role="radiogroup" aria-label="Fond de la veille">${Object.entries(W).map(([k, w]) => `<button type="button" role="radio" aria-checked="${s.wall === k}" aria-label="${esc(w.n)}" title="${esc(w.n)}" class="${s.wall === k ? 'on' : ''}" data-act="wall" data-v="${k}" style="background:${VEIL && VEIL.wallCss ? VEIL.wallCss(w) : '#eee'}"></button>`).join('')}</div></div>
        <div class="row">${ic('photo', '#E7F6EC', '#2E8B57')}<span class="rl"><b>Photos</b><span>${ph.length ? ph.length + ' photo' + (ph.length > 1 ? 's' : '') + ' · une nouvelle chaque minute' : 'Ajoutez des photos : elles s’affichent dans un cadre, sur le cadran Maison.'}</span></span><label class="add">＋ Ajouter<input type="file" accept="image/*" multiple data-in="ph"></label></div>
        ${ph.length ? `<div class="phs">${ph.map((x) => `<span><img src="${x.url}" alt=""><button type="button" data-act="phx" data-v="${esc(x.id)}" aria-label="Retirer cette photo">×</button></span>`).join('')}</div>` : ''}
      </div><p class="gf">Les photos restent sur cet appareil et sont aussi utilisées par le style Apple.</p></div>
      <div class="grp"><div class="card"><button class="row" type="button" data-act="sleepnow">${ic('moon_fill', '#EEEBFF', '#5B4BD1')}<span class="rl"><b style="color:var(--blue)">Mettre en veille maintenant</b></span></button></div>
      <p class="gf">Ces réglages sont propres à cet écran : une autre tablette peut avoir les siens.</p></div>`;
  }

  _wxId() {
    const s = this._dev(), st = (this._hass && this._hass.states) || {};
    if (s.haWx && st[s.haWx]) return s.haWx;
    if (this._cfg.weather_entity && st[this._cfg.weather_entity]) return this._cfg.weather_entity;
    const ids = Object.keys(st).filter((k) => k.startsWith('weather.') && st[k].state !== 'unavailable');
    for (const p of ['weather.forecast_home', 'weather.home', 'weather.forecast_maison', 'weather.meteo', 'weather.maison']) if (ids.includes(p)) return p;
    return ids[0] || '';
  }

  _p_meteo() {
    const st = (this._hass && this._hass.states) || {};
    const ids = Object.keys(st).filter((k) => k.startsWith('weather.'));
    const cur = this._wxId();
    return `<div class="grp"><div class="gt">Source</div><div class="card">${ids.length ? ids.map((id) => {
      const a = st[id].attributes || {};
      return `<button class="row" type="button" data-act="wx" data-v="${esc(id)}">${ic('cloud_sun_fill', '#E4F5FC', '#1E8CB8')}<span class="rl"><b>${esc(a.friendly_name || id)}</b><span>${a.temperature != null ? Math.round(a.temperature) + '° · ' : ''}${esc(id)}</span></span>${id === cur ? '<span class="ok">✓</span>' : ''}</button>`;
    }).join('') : '<div class="none">Aucune météo dans Home Assistant. Ajoutez l’intégration Met.no (Paramètres › Appareils et services).</div>'}</div>
      <p class="gf">La météo vient de Home Assistant : l’application ne demande rien à internet. Elle s’affiche en haut de chaque écran et sur l’écran de veille.</p></div>`;
  }

  _jN(e) { return Math.round((sod(e.s) - sod(new Date())) / 864e5); }
  _jTxt(e) { const n = this._jN(e); return n <= 0 ? 'aujourd’hui' : n === 1 ? 'demain' : 'dans ' + n + ' jours'; }
  _upCds() {
    if (!this._up || !VEIL) return [];
    const s = this._dev(), cdk = this._cfg.cal_countdowns || {}, lim = new Date(sod(new Date()).getTime() + (VEIL.CDH[s.cdh] || 92) * 864e5);
    const seen = new Set();
    return this._up.filter((e) => {
      if (e.s > lim || seen.has(e.t) || !cdk[VEIL.evKey(e.t, e.s, e.ad, e.rr)]) return false;
      seen.add(e.t); return true;
    });
  }

  _p_rebours() {
    const s = this._dev(), l = this._upCds(), ex = l[0];
    return `<div class="grp"><div class="card"><div class="cdx"><span class="e" aria-hidden="true">${ex ? '⭐' : '🎂'}</span><span class="rl"><b>${esc(ex ? ex.t : 'Anniversaire de Léa')}</b><span>${esc(ex ? dShort(ex.s) : 'samedi 9 janvier')}</span></span><span class="n"><b>${ex ? Math.max(0, this._jN(ex)) : 12}</b><small>jours</small></span></div></div>
      <p class="gf">L’app compte les jours qui restent avant un grand moment : vacances, anniversaire, sortie… À l’Accueil et sur l’écran de veille.</p>
      <p class="gf"><b>Pour l’activer</b> : touchez un rendez-vous du calendrier, puis « Modifier » et « Compter les jours ».</p></div>
      <div class="grp"><div class="card"><div class="row stack">${ic('timer', '#FFF1E0', '#D9730D')}<span class="rl"><b>Montrer jusqu’à</b></span>${seg(HORIZ, s.cdh || '3m', 'cdh')}</div></div>
      <p class="gf">Les rendez-vous plus lointains attendront d’être assez proches pour apparaître.</p></div>
      <div class="grp"><div class="gt">À venir</div><div class="card">${!this._up ? '<div class="none">Chargement…</div>' : l.length ? l.map((e) => `<div class="row"><span class="em" aria-hidden="true">⭐</span><span class="rl"><b>${esc(e.t)}</b><span>${esc(dShort(e.s))}</span></span><span class="val">${esc(this._jTxt(e))}</span></div>`).join('') : '<div class="none">Aucun jour J pour le moment.</div>'}</div></div>`;
  }

  _p_alertes() {
    const s = this._dev(), al = this._cfg.cal_alerts || {};
    const wk = new Date(sod(new Date()).getTime() + 8 * 864e5);
    const l = (this._up || []).filter((e) => e.s >= new Date(Date.now() - 36e5) && e.s < wk && VEIL && (al[VEIL.evKey(e.t, e.s, e.ad, e.rr)] != null || al[VEIL.evKey(e.t, e.s, e.ad, '')] != null)).slice(0, 6);
    return `<div class="grp"><div class="gt">Bannière</div><div class="card">
        <button class="row" type="button" data-act="als" role="switch" aria-checked="${s.als !== false}">${ic('bell_fill', '#FDE9E7', '#D2473A')}<span class="rl"><b>Son des alertes</b></span><span class="sw${s.als !== false ? ' on' : ''}"></span></button>
        <button class="row" type="button" data-act="altest">${ic('calendar', '#E8F1FF', '#2F6FD6')}<span class="rl"><b>Essayer une alerte</b></span><span class="chev">›</span></button>
      </div><p class="gf">Choisissez un « Rappel » dans un rendez-vous. Le moment venu, une bannière apparaît en haut de l’écran, même en veille, avec un petit carillon.</p></div>
      <div class="grp"><div class="gt">Cette semaine</div><div class="card">${!this._up ? '<div class="none">Chargement…</div>' : l.length ? l.map((e) => `<div class="row">${ic('bell_fill', '#FDE9E7', '#D2473A')}<span class="rl"><b>${esc(e.t)}</b><span>${esc(dShort(e.s))}${e.ad ? '' : ' à ' + hm(e.s)}</span></span></div>`).join('') : '<div class="none">Aucune alerte prévue dans les 7 prochains jours.</div>'}</div></div>`;
  }

  _p_calendriers() {
    const profs = this._cfg.profiles || [];
    return `<div class="grp"><div class="card">${profs.length ? profs.map((p) => {
      const cals = p.calendars || [];
      const names = cals.map((c) => { const st = this._st(c); return (st && st.attributes && st.attributes.friendly_name) || c; });
      return `<div class="row"><span class="ic" style="--q:${esc(p.color || '#EAF2FD')}"><b style="color:#fff;font-size:15px">${esc((p.name || '?').slice(0, 1).toUpperCase())}</b></span><span class="rl"><b>${esc(p.name)}</b><span>${esc(names.join(', ') || 'Aucun calendrier')}</span></span></div>`;
    }).join('') : '<div class="none">Aucune personne.</div>'}</div></div>
      <div class="grp"><div class="card"><button class="row" type="button" data-act="calcfg">${ic('calendar', '#FDE9E7', '#D2473A')}<span class="rl"><b style="color:var(--blue)">Choisir les calendriers de chacun</b></span><span class="chev">›</span></button></div>
      <p class="gf">Pour ajouter un compte Apple ou Google : Paramètres de Home Assistant › Appareils et services › Ajouter une intégration (CalDAV pour Apple, Google Agenda).</p></div>`;
  }

  _p_style() {
    const themes = (this._cfg && this._cfg.themes) || [{ id: 'skylight', name: 'Skylight Calendar', status: 'ready' }, { id: 'apple', name: 'Apple', status: 'ready' }];
    const cur = (this._cfg && this._cfg.theme) || 'skylight';
    return `<div class="grp"><div class="card" role="radiogroup" aria-label="Style de l’application">${themes.map((t) => {
      const on = cur === t.id, coming = t.status && t.status !== 'ready';
      return `<button class="row" type="button" role="radio" aria-checked="${on}" data-act="theme" data-v="${esc(t.id)}"${coming ? ' disabled' : ''}>${t.id === 'apple' ? ic('sparkles', '#F4E9FB', '#9A4CC7') : ic('calendar', '#FFF1E0', '#D9730D')}<span class="rl"><b>${esc(t.name)}</b><span>${esc(coming ? 'Bientôt disponible' : (t.description || ''))}</span></span>${on ? '<span class="ok">✓</span>' : ''}</button>`;
    }).join('')}</div>
      <p class="gf">Les deux styles affichent les mêmes données : famille, calendriers, tâches, repas et étoiles. Vous pouvez changer quand vous voulez.</p></div>`;
  }

  /* ---------------- données ---------------- */
  async _loadPhotos() {
    const m = await veil().catch(() => null); if (!m) return;
    (this._ph || []).forEach((x) => URL.revokeObjectURL(x.url));
    const l = await m.photoList();
    this._ph = l.map((x) => ({ id: x.id, url: URL.createObjectURL(x.b) }));
    if (this._page === 'veille') this._paint();
  }

  async _loadUpcoming() {
    const h = this._hass; if (!h || !h.callApi) return;
    this._up = this._up || null;
    const s = this._dev();
    const from = sod(new Date()), to = new Date(from.getTime() + 366 * 864e5);
    const cals = [...new Set((this._cfg.profiles || []).flatMap((p) => p.calendars || []))];
    const out = [];
    await Promise.all(cals.map(async (id) => {
      try {
        const l = await h.callApi('GET', `calendars/${id}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`);
        (l || []).forEach((e) => {
          const ad = !!(e.start && e.start.date && !e.start.dateTime);
          out.push({ t: e.summary || 'Sans titre', s: new Date(ad ? e.start.date + 'T00:00:00' : (e.start.dateTime || e.start)), ad, rr: e.rrule || '' });
        });
      } catch (e) { /* calendrier indisponible */ }
    }));
    const seen = new Set();
    this._up = out.filter((e) => { const k = e.t + '|' + e.s.getTime(); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.s - b.s);
    void s;
    this._paint();
  }

  /* ---------------- actions ---------------- */
  _set(patch) { if (VEIL) VEIL.devSet(patch); this._paint(); }

  async _click(e) {
    const g = e.target.closest('[data-go]');
    if (g) { this._go(g.dataset.go); return; }
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const a = t.dataset.act, v = t.dataset.v, s = this._dev();
    const h = this._hass;
    if (a === 'back') this._go('');
    else if (a === 'profils') window.dispatchEvent(new CustomEvent('skylight-navigate', { detail: { view: 'profils' } }));
    else if (a === 'calcfg') window.dispatchEvent(new CustomEvent('skylight-calendar-config'));
    else if (a === 'kiosk') { if (h) h.callService('input_boolean', this._kioskOn() ? 'turn_off' : 'turn_on', { entity_id: this._kioskEnt() }); }
    else if (a === 'look') {
      try { localStorage.setItem(THK, v); } catch (x) { /* ignore */ }
      window.dispatchEvent(new CustomEvent('skylight-look-changed', { detail: { look: v } }));
      this._paint();
    }
    else if (a === 'sleep') this._set({ sleep: Object.assign({}, s.sleep, { on: !(s.sleep && s.sleep.on) }) });
    else if (a === 'saver') this._set({ saver: Number(v) });
    else if (a === 'hello') this._set({ hello: v });
    else if (a === 'face') this._set({ face: v });
    else if (a === 'wall') this._set({ wall: v });
    else if (a === 'cdh') this._set({ cdh: v });
    else if (a === 'wx') this._set({ haWx: v });
    else if (a === 'als') this._set({ als: s.als === false });
    else if (a === 'altest') this._testAlert();
    else if (a === 'sleepnow') window.dispatchEvent(new CustomEvent('skylight-veille-now'));
    else if (a === 'phx') { const m = await veil(); await m.photoDel(v); this._loadPhotos(); }
    else if (a === 'theme') this._setTheme(v);
    else if (a === 'tours') {
      if (!h) return;
      h.callWS({ type: 'skylight_hub_family/tour', reset: true })
        .then(() => { try { window.dispatchEvent(new CustomEvent('skylight-tours-reset')); } catch (x) { /* ignore */ } })
        .catch(() => {});
    }
    else if (a === 'fresh') this._fresh();
    else if (a === 'copy') this._exportJson();
    else if (a === 'uninstall') { this._uninstall = 'confirm'; this._paint(); }
    else if (a === 'u-cancel' || a === 'u-finish') { this._uninstall = null; this._paint(); }
    else if (a === 'u-export') this._exportJson();
    else if (a === 'u-delete') this._doWipe();
  }

  async _change(e) {
    const t = e.target, k = t.dataset && t.dataset.in;
    if (!k) return;
    const s = this._dev();
    if ((k === 'a' || k === 'b') && t.value) this._set({ sleep: Object.assign({}, s.sleep, { [k]: t.value }) });
    else if (k === 'ph' && t.files && t.files.length) { const m = await veil(); await m.photoAdd(t.files); t.value = ''; this._loadPhotos(); }
    else if (k === 'fam') {
      const v = t.value.trim();
      const h = this._hass;
      if (!h) return;
      try {
        await h.callWS({ type: 'skylight_hub_family/settings', family_name: v });
        window.__shfFamily = v;
        this._note(v ? 'Nom enregistré' : 'Nom retiré');
      } catch (err) { this._note('Impossible : ' + ((err && err.message) || err)); }
    }
    else if (k === 'utype') { const d = this.shadowRoot.querySelector('[data-act="u-delete"]'); if (d) d.disabled = t.value.trim().toUpperCase() !== 'SUPPRIMER'; }
  }

  /* petit message de confirmation, avec le toast commun et ses styles */
  _note(msg) {
    if (!CORE || !CORE.toast) return;
    if (!this.shadowRoot.getElementById('toastcss')) { const st = document.createElement('style'); st.id = 'toastcss'; st.textContent = CORE.TOAST_CSS || ''; this.shadowRoot.appendChild(st); }
    CORE.toast(this.shadowRoot, msg, { tone: 'ok' });
  }

  _testAlert() {
    let host = document.getElementById('shf-alerts');
    if (!host) {
      host = document.createElement('div'); host.id = 'shf-alerts';
      const sr = host.attachShadow({ mode: 'open' });
      sr.innerHTML = `<style>.alertbar{position:fixed;top:max(14px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:2147483001;display:flex;flex-direction:column;gap:8px;width:min(420px,92vw);font-family:var(--skylight-sans,Figtree,system-ui,sans-serif)}
.alertbar button{display:flex;align-items:center;gap:10px;text-align:left;border:0;border-radius:16px;padding:12px 14px;background:#fff;box-shadow:0 12px 34px rgba(15,23,42,.22);font:inherit;cursor:pointer;border-left:5px solid var(--ac,#0A7CFF);animation:in .35s cubic-bezier(.2,.9,.3,1.2)}
.alertbar b{display:block;font-size:14px;color:#1F2328}.alertbar small{display:block;font-size:12px;color:#5C6370}@keyframes in{from{opacity:0;transform:translateY(-12px)}}</style><div class="alertbar" role="region" aria-label="Rappels"></div>`;
      document.body.appendChild(host);
    }
    const bar = host.shadowRoot.querySelector('.alertbar');
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'alert');
    const at = new Date(Date.now() + 5 * 60000);
    b.innerHTML = `<span aria-hidden="true">🔔</span><span><b>Exemple d’alerte</b><small>${hm(at)} · Voilà à quoi ressemble un rappel</small></span>`;
    b.addEventListener('click', () => b.remove());
    bar.prepend(b);
    setTimeout(() => b.remove(), 12000);
    if (this._dev().als !== false) {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)(), t0 = ctx.currentTime;
        [[880, 0], [1318.5, 0.16]].forEach(([f, o]) => { const g = ctx.createGain(), os = ctx.createOscillator(); os.type = 'sine'; os.frequency.value = f; g.gain.setValueAtTime(0, t0 + o); g.gain.linearRampToValueAtTime(0.22, t0 + o + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + o + 0.9); os.connect(g).connect(ctx.destination); os.start(t0 + o); os.stop(t0 + o + 1); });
        setTimeout(() => ctx.close(), 1500);
      } catch (x) { /* sans son */ }
    }
  }

  async _fresh() {
    const h = this._hass;
    if (!h) return;
    let ok = false;
    try {
      const m = await import(`/skylight-hub-family/app/firstrun.js?v=${VER}`);
      ok = await m.confirmAlert(document.body, { light: true, title: 'Repartir de zéro ?', text: 'Les profils, tâches, étoiles, récompenses et repas seront effacés, ainsi que les calendriers créés par l’application, puis l’accueil guidé recommencera. Vos calendriers iCloud et Google ne sont pas touchés. Cette action est définitive.', ok: 'Tout effacer', danger: true });
    } catch (e) { ok = window.confirm('Repartir de zéro ? Toutes les données de l’application seront effacées.'); }
    if (!ok) return;
    try { await h.callWS({ type: 'skylight_hub_family/fresh_start' }); location.reload(); } catch (e) { /* ignore */ }
  }

  _uninstallHtml() {
    if (!this._uninstall) return '';
    if (this._uninstall === 'confirm') {
      return '<div class="mask"><div class="sheet">'
        + '<h3>Retirer Skylight Hub Family ?</h3>'
        + '<div class="ss">Cette action est définitive : ce qui est listé ci-dessous ne pourra pas être récupéré, sauf si vous enregistrez une copie.</div>'
        + '<div class="blk gone"><b>Ce qui sera effacé</b><ul><li>La famille et les profils</li><li>Les repas</li><li>Les tâches, les étoiles et les récompenses</li><li>Les réglages de l’application</li><li>Les calendriers créés par l’application</li></ul></div>'
        + '<div class="blk stays"><b>Ce qui ne change pas</b><ul><li>Vos calendriers Apple, Google, et ceux qui existaient avant l’application</li><li>Le reste de votre Home Assistant</li></ul></div>'
        + '<div class="foot2"><button class="btn soft" type="button" data-act="u-export">Garder une copie</button><span class="hint2" style="margin:0">Un fichier avec la famille, les repas et les étoiles.</span></div>'
        + '<div style="margin-top:14px"><div style="font-size:12.5px;font-weight:650;margin-bottom:6px">Pour confirmer, tapez SUPPRIMER</div>'
        + '<input class="inp2" data-in="utype" placeholder="SUPPRIMER" autocomplete="off"><div class="hint2">Cette étape évite une suppression par erreur.</div></div>'
        + '<div class="foot2"><button class="btn ghost" type="button" data-act="u-cancel">Annuler</button><span class="sp"></span>'
        + '<button class="btn danger" type="button" data-act="u-delete" disabled>Supprimer et continuer</button></div>'
        + '</div></div>';
    }
    return '<div class="mask"><div class="sheet">'
      + '<h3>Il reste deux gestes</h3>'
      + '<div class="ss">Ce que vous aviez saisi dans l’application a été effacé. Pour la retirer complètement :</div>'
      + '<div style="margin-top:12px">'
      + '<div class="stepline"><span class="n">1</span><div class="rl"><b>Supprimer l’application</b><span>Paramètres › Appareils et services › Skylight Hub Family › Supprimer, puis retirez-la de la Marketplace.</span></div></div>'
      + '<div class="stepline"><span class="n">2</span><div class="rl"><b>Redémarrer Home Assistant</b><span>Le raccourci Skylight disparaît au redémarrage.</span></div></div>'
      + '</div>'
      + '<div class="hint2" style="margin-top:10px">L’application ne peut pas se retirer elle-même : c’est Home Assistant qui installe et désinstalle.</div>'
      + '<div class="foot2"><span class="sp"></span><button class="btn primary" type="button" data-act="u-finish">J’ai terminé</button></div>'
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
        a.download = 'skylight-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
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
      .catch(() => { this._uninstall = 'confirm'; this._paint(); });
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
}

customElements.define('skylight-settings-card', SkylightSettingsCard);
coreReady.then(() => {
  document.querySelectorAll('skylight-settings-card').forEach((el) => {
    if (el && el._built && el._paint) el._paint();
  });
});
window.customCards = window.customCards || [];
window.customCards.push({ type: 'skylight-settings-card', name: 'Skylight Réglages', description: 'Réglages de l’app Famille' });
