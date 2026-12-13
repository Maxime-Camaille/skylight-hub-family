/* Skylight Hub Family — premier lancement (onboarding) et tutoriels de première visite.
 *
 * Un seul module, au style Apple, partagé par les deux thèmes :
 *   - `mountOnboarding(root, ctx)` : l'installation guidée (famille, personnes,
 *     calendriers, apparence). Le panneau l'affiche tant que l'installation
 *     n'est pas faite, quel que soit le thème.
 *   - `showTour(host, opts)` : la fiche « Voici … » montrée la première fois
 *     qu'on ouvre une vue. Le panneau (thème Skylight) et l'application Apple
 *     (dans son cadre) l'appellent tous les deux ; ce qui a été vu est gardé
 *     dans les données de l'intégration (commande `tour`), donc vaut pour tous
 *     les appareils de la maison.
 *
 * Tout est dessiné dans une racine fantôme : rien ne fuit dans la page hôte,
 * rien de la page hôte ne s'y mêle.
 */

const BASE = '/skylight-static/';
const SF = (n) => `${BASE}apple/assets/sf/${n}.png`;
const OB_KEY = 'skylight.onboarding.apple.v1';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Le nuancier des profils : les 20 teintes du thème Apple (accent clair, accent sombre). */
export const PALETTE = [
  ['rouge', 'Rouge', '#FF3B30'], ['corail', 'Corail', '#FF7A59'], ['orange', 'Orange', '#FF9500'],
  ['jaune', 'Jaune', '#FFCC00'], ['citron', 'Citron', '#A4C639'], ['vert', 'Vert', '#34C759'],
  ['sapin', 'Sapin', '#2E8B57'], ['menthe', 'Menthe', '#00C7BE'], ['cyan', 'Cyan', '#30B0C7'],
  ['ciel', 'Ciel', '#32ADE6'], ['bleu', 'Bleu', '#007AFF'], ['indigo', 'Indigo', '#5856D6'],
  ['lavande', 'Lavande', '#9B8CF2'], ['violet', 'Violet', '#AF52DE'], ['prune', 'Prune', '#8E3A82'],
  ['fuchsia', 'Fuchsia', '#E040A8'], ['rose', 'Rose', '#FF2D55'], ['marron', 'Marron', '#A2845E'],
  ['ardoise', 'Ardoise', '#5A7D9A'], ['graphite', 'Graphite', '#8E8E93'],
];
const colorName = (hex) => (PALETTE.find((p) => p[2].toLowerCase() === String(hex || '').toLowerCase()) || [0, 'Couleur'])[1];

/* Police : SF sur les appareils Apple, Inter (embarquée) ailleurs. Une
   @font-face ne vaut pas dans une racine fantôme : on la pose une fois dans le document. */
function ensureFont() {
  if (document.getElementById('shf-firstrun-font')) return;
  const st = document.createElement('style');
  st.id = 'shf-firstrun-font';
  st.textContent = `@font-face{font-family:"SHF Inter";src:url(${BASE}apple/assets/fonts/inter-latin.woff2) format("woff2");font-weight:100 900;font-display:swap}`;
  document.head.appendChild(st);
}

const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.fr{--bg:#F2F2F7;--card:#fff;--ink:#000;--ink2:rgba(60,60,67,.6);--ink3:rgba(60,60,67,.3);--sep:rgba(60,60,67,.18);
  --blue:#007AFF;--red:#FF3B30;--green:#34C759;--fill:rgba(118,118,128,.12);--sheet:#F2F2F7;--mask:rgba(0,0,0,.28);
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","SHF Inter",system-ui,"Segoe UI",Roboto,sans-serif;
  -webkit-font-smoothing:antialiased;color:var(--ink);letter-spacing:-.01em;-webkit-tap-highlight-color:transparent}
@media(prefers-color-scheme:dark){.fr{--bg:#000;--card:#1C1C1E;--ink:#fff;--ink2:rgba(235,235,245,.6);--ink3:rgba(235,235,245,.3);
  --sep:rgba(84,84,88,.6);--blue:#0A84FF;--red:#FF453A;--green:#30D158;--fill:rgba(118,118,128,.24);--sheet:#1C1C1E;--mask:rgba(0,0,0,.5)}}
button{font:inherit;color:inherit;letter-spacing:inherit;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
input,select{font:inherit;letter-spacing:inherit;color:inherit}
.sym{display:inline-block;background:currentColor;-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat;flex:0 0 auto}

/* ---------- installation ---------- */
.ob{position:fixed;inset:0;z-index:20;background:var(--bg);overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column}
.ob-top{position:sticky;top:0;z-index:2;height:52px;display:flex;align-items:center;padding:0 12px;
  background:color-mix(in srgb,var(--bg) 82%,transparent);-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%)}
.ob-back{display:flex;align-items:center;gap:2px;color:var(--blue);font-size:17px;height:44px;padding:0 6px;border-radius:10px}
.ob-back .sym{width:13px;height:21px;--m:url(${SF('chevron_left')})}
.ob-back[hidden]{display:none}
.ob-steps{margin-left:auto;margin-right:6px;display:flex;gap:6px}
.ob-steps i{width:7px;height:7px;border-radius:50%;background:var(--ink3)}
.ob-steps i.on{background:var(--ink)}
.ob-page{flex:1 0 auto;width:100%;max-width:560px;margin:0 auto;padding:8px 20px 28px;display:flex;flex-direction:column;animation:obIn .38s cubic-bezier(.2,.8,.2,1) both}
.ob-page.back{animation-name:obBack}
@keyframes obIn{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:none}}
@keyframes obBack{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}
.ob-hero{display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:12px}
.ob-hero .glyph{width:64px;height:64px;color:var(--blue)}
.ob-icon{width:96px;height:96px;border-radius:22.5%;box-shadow:0 10px 30px rgba(0,0,0,.14),0 0 0 .5px rgba(0,0,0,.06);display:block}
h1{font-size:34px;line-height:41px;font-weight:700;letter-spacing:.012em;margin:18px 0 0}
.sub{font-size:17px;line-height:23px;color:var(--ink2);margin:10px 0 0;max-width:460px}
.feats{display:flex;flex-direction:column;gap:22px;margin:34px auto 0;max-width:440px;width:100%}
.feat{display:flex;gap:16px;align-items:flex-start;text-align:left}
.feat .ic{width:44px;height:44px;border-radius:11px;display:grid;place-items:center;flex:0 0 44px;color:#fff}
.feat .ic .sym{width:24px;height:24px}
.feat b{display:block;font-size:17px;line-height:22px;font-weight:600}
.feat span{display:block;font-size:15px;line-height:20px;color:var(--ink2);margin-top:2px}
.grp{background:var(--card);border-radius:12px;margin-top:28px;overflow:hidden}
.grp-h{font-size:13px;line-height:18px;color:var(--ink2);text-transform:uppercase;letter-spacing:.02em;margin:28px 16px -22px}
.grp-f{font-size:13px;line-height:18px;color:var(--ink2);margin:8px 16px 0}
.row{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 16px;position:relative;width:100%;text-align:left}
.row+.row::before{content:"";position:absolute;top:0;right:0;left:var(--inset,16px);height:.5px;background:var(--sep)}
.row.tall{min-height:60px;--inset:68px}
.row .lab{font-size:17px;flex:0 0 auto}
.row .val{margin-left:auto;font-size:17px;color:var(--ink2);display:flex;align-items:center;gap:6px;min-width:0}
.row .chev{width:8px;height:14px;color:var(--ink3);--m:url(${SF('chevron_right')})}
.row .txt{flex:1 1 auto;min-width:0}
.row .txt b{display:block;font-size:17px;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .txt span{display:block;font-size:13px;color:var(--ink2);margin-top:1px}
.row.add{color:var(--blue);font-size:17px}
.row.add .sym{width:22px;height:22px;--m:url(${SF('plus_circle_fill')})}
.row:active{background:var(--fill)}
.row.static:active{background:none}
.row input{flex:1 1 auto;min-width:0;border:0;outline:0;background:none;font-size:17px;height:44px;text-align:right;color:var(--ink)}
.row input::placeholder{color:var(--ink3)}
.av .sym{width:54%;height:54%}
.av{border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:600;flex:0 0 auto;
  background:linear-gradient(180deg,color-mix(in srgb,var(--c) 78%,#fff),var(--c))}
.pop{position:relative;margin-left:auto;display:flex;align-items:center;max-width:62%}
.pop span{font-size:17px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pop .sym{width:10px;height:15px;margin-left:5px;color:var(--ink3);--m:url(${SF('chevron_up')});-webkit-mask-size:10px 7px;mask-size:10px 7px;-webkit-mask-position:center 1px;mask-position:center 1px;position:relative}
.pop .sym::after{content:"";position:absolute;inset:0;background:currentColor}
.pop select{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer;-webkit-appearance:none;appearance:none}
.err{color:var(--red);font-size:15px;margin:14px 16px 0}
.foot{margin-top:auto;padding-top:32px;display:flex;flex-direction:column;align-items:center;gap:10px}
.btn{width:100%;max-width:360px;height:50px;border-radius:25px;background:var(--blue);color:#fff;font-size:17px;font-weight:600}
.btn:disabled{opacity:.35;cursor:default}
.btn:not(:disabled):active{filter:brightness(.88)}
.link{color:var(--blue);font-size:17px;height:44px;padding:0 10px}
.note{display:flex;gap:8px;align-items:flex-start;max-width:420px;font-size:13px;line-height:18px;color:var(--ink2);text-align:left}
.note .sym{width:14px;height:16px;margin-top:1px;--m:url(${SF('lock_fill')})}
.looks{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:30px}
.look{display:flex;flex-direction:column;align-items:center;gap:12px}
.look .mini{width:100%;aspect-ratio:4/3;border-radius:16px;overflow:hidden;box-shadow:0 0 0 .5px var(--sep),0 8px 24px rgba(0,0,0,.08);position:relative;transition:box-shadow .2s}
.look.on .mini{box-shadow:0 0 0 3px var(--blue),0 8px 24px rgba(0,0,0,.1)}
.look b{font-size:15px;font-weight:600}
.radio{width:24px;height:24px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--ink3);display:grid;place-items:center}
.look.on .radio{background:var(--blue);box-shadow:none}
.look.on .radio::after{content:"";width:12px;height:12px;background:#fff;-webkit-mask:url(${SF('checkmark')}) center/contain no-repeat;mask:url(${SF('checkmark')}) center/contain no-repeat}
.mini.apple{background:linear-gradient(135deg,#E9EEF8,#F6F1F4)}
.mini.apple .sb{position:absolute;left:6%;top:8%;bottom:8%;width:22%;border-radius:10px;background:rgba(255,255,255,.62);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.9),0 4px 10px rgba(0,0,0,.06)}
.mini.apple .sb i{display:block;height:6%;margin:14% 12% 0;border-radius:3px;background:rgba(0,0,0,.12)}
.mini.apple .sb i:first-child{background:#007AFF;opacity:.85}
.mini.apple .cols{position:absolute;left:32%;right:5%;top:8%;bottom:8%;display:grid;grid-template-columns:repeat(3,1fr);gap:6%}
.mini.apple .cols i{border-radius:10px;background:color-mix(in srgb,var(--c) 26%,rgba(255,255,255,.7));box-shadow:inset 0 0 0 .5px rgba(255,255,255,.9),0 3px 8px rgba(0,0,0,.05)}
.mini.sky{background:#FAF9F7}
.mini.sky .sb{position:absolute;left:0;top:0;bottom:0;width:15%;background:#fff;box-shadow:1px 0 0 #EBE8E3}
.mini.sky .sb i{display:block;width:44%;aspect-ratio:1;margin:30% auto 0;border-radius:6px;background:#E3E1DD}
.mini.sky .sb i:first-child{background:#CFE0FB}
.mini.sky .cols{position:absolute;left:20%;right:4%;top:9%;bottom:9%;display:grid;grid-template-columns:repeat(3,1fr);gap:5%}
.mini.sky .cols i{border-radius:8px;background:color-mix(in srgb,var(--c) 22%,#fff)}
.done-mark{width:88px;height:88px;border-radius:50%;background:var(--green);display:grid;place-items:center;color:#fff;animation:pop .5s cubic-bezier(.3,1.5,.5,1) both}
.done-mark .sym{width:42px;height:42px;--m:url(${SF('checkmark')})}
@keyframes pop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}
.faces{display:flex;justify-content:center;margin-top:22px}
.faces .av{margin-left:-10px;box-shadow:0 0 0 3px var(--bg)}
.faces .av:first-child{margin-left:0}

/* ---------- fiches (personne, compte) ---------- */
.sh-wrap{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:24px}
.sh-mask{position:absolute;inset:0;background:var(--mask);animation:fade .25s both}
.sh{position:relative;width:min(540px,100%);max-height:calc(100% - 20px);overflow:auto;background:var(--sheet);border-radius:22px;
  box-shadow:0 30px 80px rgba(0,0,0,.28);animation:shIn .38s cubic-bezier(.2,.9,.25,1) both;padding-bottom:22px}
@keyframes shIn{from{transform:translateY(40px) scale(.98);opacity:0}to{transform:none;opacity:1}}
@keyframes fade{from{opacity:0}to{opacity:1}}
.sh-bar{position:sticky;top:0;z-index:1;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;height:56px;padding:0 8px;background:var(--sheet)}
.sh-bar b{font-size:17px;font-weight:600;text-align:center}
.sh-bar .l{justify-self:start}.sh-bar .r{justify-self:end;font-weight:600}
.sh-bar button{color:var(--blue);font-size:17px;height:44px;padding:0 10px}
.sh-bar button:disabled{color:var(--ink3);cursor:default}
.sh-in{padding:0 20px}
.sh-in .grp{margin-top:20px}
.sh-big{display:flex;flex-direction:column;align-items:center;margin-top:6px}
.swatches{display:grid;grid-template-columns:repeat(5,1fr);gap:14px 8px;padding:16px}
.sw{justify-self:center;width:40px;height:40px;border-radius:50%;background:var(--c);position:relative;display:grid;place-items:center}
.sw.on::before{content:"";position:absolute;inset:-5px;border-radius:50%;box-shadow:0 0 0 2.5px var(--c)}
.sw.on::after{content:"";width:18px;height:18px;background:#fff;-webkit-mask:url(${SF('checkmark')}) center/contain no-repeat;mask:url(${SF('checkmark')}) center/contain no-repeat}
.sw.taken{opacity:.28}
.row.danger{color:var(--red);justify-content:center;font-size:17px}
.help{font-size:13px;line-height:18px;color:var(--ink2);margin:8px 16px 0}
.help b{color:var(--ink);font-weight:600}
@media(max-width:600px){
  .sh-wrap{align-items:flex-end;padding:0}
  .sh{width:100%;border-radius:22px 22px 0 0;max-height:calc(100% - 40px);animation-name:shUp}
  @keyframes shUp{from{transform:translateY(100%)}to{transform:none}}
  h1{font-size:30px;line-height:36px}
  .looks{gap:10px}
}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

/* ---------- tutoriel de première visite ---------- */
.tw{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px}
.tw .sh{padding:44px 36px 28px;width:min(500px,100%);border-radius:28px}
.tw.out .sh{animation:shOut .26s ease-in both}.tw.out .sh-mask{animation:fadeOut .26s both}
@keyframes shOut{to{transform:translateY(30px) scale(.98);opacity:0}}
@keyframes fadeOut{to{opacity:0}}
.tw h1{text-align:center;margin:0;font-size:32px;line-height:38px}
.tw .eyebrow{text-align:center;font-size:15px;font-weight:600;color:var(--blue);margin-bottom:6px}
.tw .feats{margin-top:30px;gap:24px}
.tw .foot{padding-top:34px}
@media(max-width:600px){.tw{align-items:flex-end;padding:0}.tw .sh{border-radius:28px 28px 0 0;padding:36px 24px calc(24px + env(safe-area-inset-bottom))}
  .tw.out .sh{animation-name:shDown}@keyframes shDown{to{transform:translateY(100%)}}}
`;

function sym(name, cls = '') {
  return `<i class="sym ${cls}" style="--m:url(${SF(name)})"></i>`;
}
function avatar(name, color, size) {
  const ini = (String(name || '?').trim()[0] || '?').toUpperCase();
  return `<span class="av" style="--c:${esc(color)};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px">${esc(ini)}</span>`;
}
function feats(list) {
  return `<div class="feats">${list.map(([icon, color, title, text]) => `<div class="feat"><span class="ic" style="background:${color}">${sym(icon)}</span><div><b>${esc(title)}</b><span>${esc(text)}</span></div></div>`).join('')}</div>`;
}

/* =====================================================================
 * Installation
 * ===================================================================== */

export function mountOnboarding(root, ctx) {
  ensureFont();
  const st = loadDraft() || { step: 0, family: '', people: [], look: 'apple' };
  st.err = null;
  st.busy = false;
  st.sheet = null;
  let dir = 'fwd';

  root.innerHTML = `<style>${CSS}</style><div class="fr"><div class="ob" id="ob"></div><div id="sheet"></div></div>`;
  const ob = root.getElementById ? root.getElementById('ob') : root.querySelector('#ob');
  const sheetHost = root.getElementById ? root.getElementById('sheet') : root.querySelector('#sheet');

  const calendars = () => {
    const states = (ctx.hass() && ctx.hass().states) || {};
    return Object.values(states)
      .filter((s) => s.entity_id && s.entity_id.indexOf('calendar.') === 0 && s.state !== 'unavailable')
      .map((s) => ({ id: s.entity_id, name: (s.attributes && s.attributes.friendly_name) || s.entity_id }))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  };
  const save = () => { try { localStorage.setItem(OB_KEY, JSON.stringify({ step: st.step, family: st.family, people: st.people, look: st.look, at: Date.now() })); } catch (e) { /* ignore */ } };
  const go = (n) => { dir = n < st.step ? 'back' : 'fwd'; st.step = n; st.err = null; save(); paint(); ob.scrollTop = 0; };
  const top = (n) => `<div class="ob-top"><button class="ob-back" data-back ${n === 0 || n === 5 ? 'hidden' : ''}>${sym('chevron_left')}Retour</button>
    ${n > 0 && n < 5 ? `<div class="ob-steps" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div>`;

  function paint() {
    const n = st.step;
    let html = '';
    if (n === 0) {
      html = `<div class="ob-hero"><img class="ob-icon" src="${BASE}apple/assets/icon/icon-512.png" alt="">
        <h1>Bienvenue dans<br>Skylight Hub Family</h1>
        <p class="sub">L'organisation de toute la famille, sur un seul écran.</p></div>
        ${feats([
          ['calendar', '#FF3B30', 'Le calendrier de chacun', 'Les rendez-vous de toute la famille, depuis vos calendriers Apple, Google ou Home Assistant.'],
          ['checkmark_circle_fill', '#34C759', 'Tâches et routines', 'Le matin, le soir, les corvées : chacun voit ce qu’il a à faire.'],
          ['star_fill', '#FF9500', 'Des étoiles à gagner', 'Chaque tâche cochée rapporte des étoiles, à échanger contre des récompenses.'],
          ['fork_knife', '#5856D6', 'Les repas de la semaine', 'Le midi et le soir, prévus à l’avance pour tout le monde.'],
        ])}
        <div class="foot"><button class="btn" data-next>Continuer</button>
          <div class="note">${sym('lock_fill')}<span>Tout reste chez vous : vos données sont enregistrées dans Home Assistant, jamais sur internet.</span></div></div>`;
    } else if (n === 1) {
      html = `<div class="ob-hero">${sym('house_fill', 'glyph')}<h1>Votre famille</h1>
        <p class="sub">Ce nom s'affiche en haut de l'application.</p></div>
        <div class="grp"><label class="row static"><span class="lab">Nom</span><input id="fam" maxlength="40" placeholder="Famille Martin" autocomplete="off" value="${esc(st.family)}"></label></div>
        <p class="grp-f">Par exemple « Famille Martin » ou « Chez nous ».</p>
        <div class="foot"><button class="btn" data-next>Continuer</button></div>`;
    } else if (n === 2) {
      const rows = st.people.map((p, i) => `<button class="row tall" data-person="${i}">${avatar(p.name, p.color, 40)}<span class="txt"><b>${esc(p.name)}</b><span>${esc(colorName(p.color))}</span></span>${sym('chevron_right', 'chev')}</button>`).join('');
      html = `<div class="ob-hero">${sym('person_2_fill', 'glyph')}<h1>Qui vit ici ?</h1>
        <p class="sub">Ajoutez chaque membre du foyer. Chacun aura sa couleur, ses tâches et ses étoiles.</p></div>
        <div class="grp">${rows}<button class="row add" data-add>${sym('plus_circle_fill')}Ajouter une personne</button></div>
        <p class="grp-f">Vous pourrez en ajouter ou en modifier plus tard dans les Réglages.</p>
        <div class="foot"><button class="btn" data-next ${st.people.length ? '' : 'disabled'}>Continuer</button></div>`;
    } else if (n === 3) {
      const cals = calendars();
      const taken = (id, i) => st.people.some((p, j) => j !== i && p.cal === id);
      const label = (p) => {
        if (p.cal === '__new') return 'Nouveau calendrier';
        if (!p.cal) return 'Aucun';
        const c = cals.find((x) => x.id === p.cal);
        return c ? c.name : 'Aucun';
      };
      const rows = st.people.map((p, i) => `<div class="row tall static">${avatar(p.name, p.color, 40)}<span class="txt"><b>${esc(p.name)}</b></span>
        <label class="pop"><span>${esc(label(p))}</span><i class="sym"></i>
          <select data-cal="${i}" aria-label="Calendrier de ${esc(p.name)}">
            <option value="" ${!p.cal ? 'selected' : ''}>Aucun</option>
            <option value="__new" ${p.cal === '__new' ? 'selected' : ''}>Nouveau calendrier « ${esc(p.name)} »</option>
            ${cals.length ? `<optgroup label="Calendriers de Home Assistant">${cals.map((c) => `<option value="${esc(c.id)}" ${p.cal === c.id ? 'selected' : ''} ${taken(c.id, i) ? 'disabled' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>` : ''}
          </select></label></div>`).join('');
      html = `<div class="ob-hero">${sym('calendar', 'glyph')}<h1>Calendriers</h1>
        <p class="sub">Chacun peut afficher son propre calendrier : Apple, Google, ou un nouveau calendrier créé dans Home Assistant.</p></div>
        <div class="grp">${rows}</div>
        <p class="grp-f">« Nouveau calendrier » en crée un dans Home Assistant, rien que pour l'application.</p>
        <div class="grp-h">Ajouter un compte</div>
        <div class="grp">
          <button class="row tall" data-acct="apple"><span class="av" style="--c:#8E8E93;width:40px;height:40px;background:#000">${sym('calendar', '')}</span><span class="txt"><b>Calendrier Apple</b><span>iCloud · environ 2 minutes</span></span>${sym('chevron_right', 'chev')}</button>
          <button class="row tall" data-acct="google"><span class="av" style="--c:#4285F4;width:40px;height:40px">${sym('calendar', '')}</span><span class="txt"><b>Google Agenda</b><span>Se fait dans Home Assistant</span></span>${sym('chevron_right', 'chev')}</button>
        </div>
        <p class="grp-f">Une fois le compte ajouté, ses calendriers apparaissent dans la liste ci-dessus.</p>
        <div class="foot"><button class="btn" data-next>Continuer</button></div>`;
    } else if (n === 4) {
      const cols = (st.people.length ? st.people : [{ color: '#FF9500' }, { color: '#34C759' }, { color: '#AF52DE' }]).slice(0, 3);
      const mini = (cls) => `<div class="mini ${cls}"><div class="sb"><i></i><i></i><i></i><i></i></div><div class="cols">${cols.map((p) => `<i style="--c:${esc(p.color)}"></i>`).join('')}</div></div>`;
      html = `<div class="ob-hero">${sym('paintbrush_fill', 'glyph')}<h1>Apparence</h1>
        <p class="sub">Choisissez le style de l'application. Vous pourrez en changer à tout moment dans les Réglages.</p></div>
        <div class="looks" role="radiogroup">
          <button class="look ${st.look === 'apple' ? 'on' : ''}" data-look="apple" role="radio" aria-checked="${st.look === 'apple'}">${mini('apple')}<b>Apple</b><span class="radio"></span></button>
          <button class="look ${st.look === 'skylight' ? 'on' : ''}" data-look="skylight" role="radio" aria-checked="${st.look === 'skylight'}">${mini('sky')}<b>Skylight</b><span class="radio"></span></button>
        </div>
        ${st.err ? `<p class="err">${esc(st.err)}</p>` : ''}
        <div class="foot"><button class="btn" data-install ${st.busy ? 'disabled' : ''}>${st.busy ? 'Préparation…' : 'Créer ma famille'}</button></div>`;
    } else {
      const fam = st.family || 'Ma famille';
      const ncal = st.people.filter((p) => p.cal).length;
      html = `<div class="ob-hero" style="padding-top:40px"><div class="done-mark">${sym('checkmark')}</div>
        <h1>Tout est prêt</h1>
        <p class="sub">La première fois que vous ouvrirez un écran, il vous montrera l'essentiel.</p>
        <div class="faces">${st.people.slice(0, 6).map((p) => avatar(p.name, p.color, 52)).join('')}</div></div>
        <div class="grp">
          <div class="row static"><span class="lab">Famille</span><span class="val">${esc(fam)}</span></div>
          <div class="row static"><span class="lab">Personnes</span><span class="val">${st.people.length}</span></div>
          <div class="row static"><span class="lab">Calendriers</span><span class="val">${ncal}</span></div>
          <div class="row static"><span class="lab">Apparence</span><span class="val">${st.look === 'apple' ? 'Apple' : 'Skylight'}</span></div>
        </div>
        <div class="foot"><button class="btn" data-enter>Commencer</button></div>`;
    }
    ob.innerHTML = top(n) + `<div class="ob-page ${dir === 'back' ? 'back' : ''}">${html}</div>`;
    wire(n);
  }

  function wire(n) {
    const q = (s) => ob.querySelector(s);
    const qa = (s) => ob.querySelectorAll(s);
    const back = q('[data-back]');
    if (back) back.onclick = () => go(Math.max(0, n - 1));
    const next = q('[data-next]');
    if (n === 1) {
      const inp = q('#fam');
      inp.oninput = () => { st.family = inp.value; save(); };
      inp.onkeydown = (e) => { if (e.key === 'Enter') next.click(); };
      setTimeout(() => inp.focus(), 60);
      next.onclick = () => { st.family = inp.value.trim(); go(2); };
      return;
    }
    if (next) next.onclick = () => { if (!next.disabled) go(n + 1); };
    if (n === 2) {
      qa('[data-person]').forEach((b) => { b.onclick = () => openPerson(Number(b.dataset.person)); });
      q('[data-add]').onclick = () => openPerson(-1);
    }
    if (n === 3) {
      qa('[data-cal]').forEach((s) => {
        s.onchange = () => { st.people[Number(s.dataset.cal)].cal = s.value; save(); paint(); };
      });
      qa('[data-acct]').forEach((b) => { b.onclick = () => openAccount(b.dataset.acct); });
    }
    if (n === 4) {
      qa('[data-look]').forEach((b) => { b.onclick = () => { st.look = b.dataset.look; save(); paint(); }; });
      q('[data-install]').onclick = install;
    }
    if (n === 5) q('[data-enter]').onclick = () => { clearDraft(); ctx.done(st.look); };
  }

  /* --- fiche personne --- */
  function openPerson(i) {
    const editing = i >= 0;
    const used = st.people.filter((p, j) => j !== i).map((p) => p.color);
    const free = PALETTE.find((c) => used.indexOf(c[2]) < 0);
    const d = editing ? Object.assign({}, st.people[i]) : { name: '', color: (free || PALETTE[10])[2], cal: '' };
    const close = () => { sheetHost.innerHTML = ''; };
    const draw = () => {
      sheetHost.innerHTML = `<div class="sh-wrap"><div class="sh-mask" data-x></div><div class="sh" role="dialog" aria-modal="true" aria-label="${editing ? 'Modifier' : 'Nouvelle personne'}">
        <div class="sh-bar"><button class="l" data-x>Annuler</button><b>${editing ? esc(d.name || 'Modifier') : 'Nouvelle personne'}</b><button class="r" data-ok ${d.name.trim() ? '' : 'disabled'}>OK</button></div>
        <div class="sh-in">
          <div class="sh-big" id="big">${avatar(d.name || '?', d.color, 96)}</div>
          <div class="grp"><label class="row static"><span class="lab">Prénom</span><input id="pn" maxlength="20" placeholder="Prénom" autocomplete="off" value="${esc(d.name)}"></label></div>
          <div class="grp-h">Couleur</div>
          <div class="grp"><div class="swatches">${PALETTE.map((c) => `<button class="sw ${c[2] === d.color ? 'on' : ''} ${used.indexOf(c[2]) >= 0 ? 'taken' : ''}" style="--c:${c[2]}" data-sw="${c[2]}" aria-label="${c[1]}${used.indexOf(c[2]) >= 0 ? ' (déjà prise)' : ''}"></button>`).join('')}</div></div>
          <p class="grp-f">Chaque personne a sa propre couleur, partout dans l'application.</p>
          ${editing ? '<div class="grp"><button class="row danger" data-rm>Supprimer la personne</button></div>' : ''}
        </div></div></div>`;
      const pn = sheetHost.querySelector('#pn');
      const ok = sheetHost.querySelector('[data-ok]');
      const title = sheetHost.querySelector('.sh-bar b');
      pn.oninput = () => {
        d.name = pn.value;
        ok.disabled = !d.name.trim();
        sheetHost.querySelector('#big').innerHTML = avatar(d.name || '?', d.color, 96);
        if (editing) title.textContent = d.name || 'Modifier';
      };
      pn.onkeydown = (e) => { if (e.key === 'Enter' && !ok.disabled) ok.click(); };
      sheetHost.querySelectorAll('[data-sw]').forEach((b) => {
        b.onclick = () => {
          if (used.indexOf(b.dataset.sw) >= 0) return;
          d.color = b.dataset.sw;
          sheetHost.querySelectorAll('[data-sw]').forEach((x) => x.classList.toggle('on', x === b));
          sheetHost.querySelector('#big').innerHTML = avatar(d.name || '?', d.color, 96);
        };
      });
      sheetHost.querySelectorAll('[data-x]').forEach((b) => { b.onclick = close; });
      ok.onclick = () => {
        const name = d.name.trim().slice(0, 20);
        if (!name) return;
        if (editing) st.people[i] = Object.assign(st.people[i], { name, color: d.color });
        else st.people.push({ name, color: d.color, cal: '' });
        save(); close(); paint();
      };
      const rm = sheetHost.querySelector('[data-rm]');
      if (rm) rm.onclick = () => { st.people.splice(i, 1); save(); close(); paint(); };
      setTimeout(() => pn.focus(), 80);
    };
    draw();
  }

  /* --- fiche compte (Apple, Google) --- */
  function openAccount(kind) {
    const close = () => { sheetHost.innerHTML = ''; };
    if (kind === 'google') {
      sheetHost.innerHTML = `<div class="sh-wrap"><div class="sh-mask" data-x></div><div class="sh" role="dialog" aria-modal="true" aria-label="Google Agenda">
        <div class="sh-bar"><span></span><b>Google Agenda</b><button class="r" data-x>OK</button></div>
        <div class="sh-in">
          <p class="help" style="margin-top:4px">Google demande votre autorisation une seule fois. Elle se donne dans Home Assistant :</p>
          <div class="grp">
            <div class="row static"><span class="txt"><b>1. Ouvrez Paramètres</b><span>Dans la barre latérale de Home Assistant</span></span></div>
            <div class="row static"><span class="txt"><b>2. Appareils et services</b><span>Puis « Ajouter une intégration »</span></span></div>
            <div class="row static"><span class="txt"><b>3. Cherchez « Google Agenda »</b><span>Et suivez les étapes</span></span></div>
          </div>
          <p class="help">Revenez ensuite ici : vos calendriers Google apparaîtront dans la liste. L'application ne voit jamais votre mot de passe.</p>
        </div></div></div>`;
      sheetHost.querySelectorAll('[data-x]').forEach((b) => { b.onclick = close; });
      return;
    }
    let busy = false;
    let err = '';
    const draw = (u = '', pw = '') => {
      sheetHost.innerHTML = `<div class="sh-wrap"><div class="sh-mask" data-x></div><div class="sh" role="dialog" aria-modal="true" aria-label="Calendrier Apple">
        <div class="sh-bar"><button class="l" data-x>Annuler</button><b>Calendrier Apple</b><button class="r" data-ok ${busy ? 'disabled' : ''}>${busy ? 'Connexion…' : 'Connecter'}</button></div>
        <div class="sh-in">
          <div class="grp">
            <label class="row static"><span class="lab">Identifiant</span><input id="au" type="email" placeholder="nom@icloud.com" autocomplete="off" value="${esc(u)}"></label>
            <label class="row static"><span class="lab">Mot de passe</span><input id="ap" type="password" placeholder="xxxx-xxxx-xxxx-xxxx" autocomplete="off" value="${esc(pw)}"></label>
          </div>
          ${err ? `<p class="err">${esc(err)}</p>` : ''}
          <p class="help">Utilisez un <b>mot de passe d'application</b>, pas celui de votre compte : sur l'iPhone, Réglages › votre nom › Connexion et sécurité › Mots de passe pour app.</p>
          <p class="help">La connexion se fait entre Home Assistant et Apple. Les identifiants restent dans Home Assistant.</p>
        </div></div></div>`;
      sheetHost.querySelectorAll('[data-x]').forEach((b) => { b.onclick = close; });
      sheetHost.querySelector('[data-ok]').onclick = async () => {
        const user = sheetHost.querySelector('#au').value.trim();
        const pass = sheetHost.querySelector('#ap').value.trim();
        if (!user || !pass) { err = 'Renseignez votre identifiant Apple et le mot de passe d’application.'; draw(user, pass); return; }
        busy = true; err = ''; draw(user, pass);
        try {
          const hass = ctx.hass();
          const flow = await hass.callApi('POST', 'config/config_entries/flow', { handler: 'caldav' });
          const res = await hass.callApi('POST', 'config/config_entries/flow/' + flow.flow_id, {
            url: 'https://caldav.icloud.com', username: user, password: pass, verify_ssl: true,
          });
          if (res && res.type === 'form' && res.errors) throw new Error(Object.values(res.errors).join(', ') || 'identifiants refusés');
          busy = false; close();
          setTimeout(paint, 1500);
          setTimeout(paint, 4000);
        } catch (e) {
          busy = false;
          err = 'Connexion impossible : ' + ((e && (e.message || e.body && e.body.message)) || e);
          draw(user, pass);
        }
      };
    };
    draw();
  }

  async function install() {
    if (st.busy) return;
    st.busy = true; st.err = null; paint();
    try {
      const res = await ctx.hass().callWS({
        type: 'skylight_hub_family/onboard',
        family_name: (st.family || '').trim() || 'Ma famille',
        people: st.people.map((p) => ({
          name: p.name,
          color: p.color,
          create_calendar: p.cal === '__new',
          calendar: p.cal && p.cal !== '__new' ? p.cal : '',
        })),
        keep: false,
      });
      if (res && res.ok === false) throw new Error("l'installation a renvoyé une erreur");
      // L'app reste en plein écran après l'accueil guidé (réglable ensuite).
      await ctx.hass().callWS({ type: 'skylight_hub_family/settings', theme: st.look, kiosk: true });
      st.busy = false;
      go(5);
    } catch (e) {
      st.busy = false;
      st.err = 'Création impossible : ' + ((e && e.message) || e);
      paint();
    }
  }

  paint();
  return { repaint: paint };
}

function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(OB_KEY) || 'null');
    if (!d || typeof d.step !== 'number' || (d.at && Date.now() - d.at > 7 * 86400000)) return null;
    d.step = Math.max(0, Math.min(4, d.step));
    d.people = Array.isArray(d.people) ? d.people.filter((p) => p && p.name).map((p) => ({ name: String(p.name).slice(0, 20), color: p.color || '#007AFF', cal: p.cal || '' })) : [];
    d.family = typeof d.family === 'string' ? d.family : '';
    d.look = d.look === 'skylight' ? 'skylight' : 'apple';
    return d;
  } catch (e) { return null; }
}
function clearDraft() { try { localStorage.removeItem(OB_KEY); } catch (e) { /* ignore */ } }

/* =====================================================================
 * Tutoriels de première visite
 * ===================================================================== */

const TOURS = {
  accueil: ['Accueil', 'Votre journée en un coup d’œil', [
    ['calendar', '#FF3B30', 'Aujourd’hui', 'Les prochains rendez-vous de toute la famille.'],
    ['fork_knife', '#5856D6', 'Les repas', 'Ce qui est prévu ce midi et ce soir.'],
    ['checkmark_circle_fill', '#34C759', 'Les routines', 'Où en est chacun dans ses tâches du jour.'],
  ]],
  calendrier: ['Calendrier', 'Les rendez-vous de toute la famille', [
    ['calendar', '#FF3B30', 'Chacun sa couleur', 'Chaque rendez-vous porte la couleur de la personne concernée.'],
    ['plus_circle_fill', '#007AFF', 'Ajouter un rendez-vous', 'Touchez + : il est enregistré dans le calendrier de chaque participant, sur son téléphone aussi.'],
    ['bell_fill', '#FF9500', 'Les rappels', 'Choisissez un rappel : l’écran vous prévient quand l’application est ouverte.'],
  ]],
  taches: ['Tâches', 'Chacun sait ce qu’il a à faire', [
    ['sunrise_fill', '#FF9500', 'Routines du matin et du soir', 'Les mêmes gestes chaque jour, dans la colonne de chacun.'],
    ['checkmark_circle_fill', '#34C759', 'Cochez quand c’est fait', 'Touchez une tâche pour la cocher. Elle passe en bas de la colonne.'],
    ['star_fill', '#FFCC00', 'Des étoiles à la clé', 'Chaque tâche cochée rapporte des étoiles à son auteur.'],
  ]],
  repas: ['Repas', 'La semaine, midi et soir', [
    ['fork_knife', '#5856D6', 'Prévoir les repas', 'Touchez une case pour choisir un plat, ou en écrire un nouveau.'],
    ['book_fill', '#A2845E', 'Mes plats', 'Les plats que vous préparez souvent sont gardés pour aller plus vite.'],
    ['calendar_badge_plus', '#007AFF', 'Deux semaines', 'Passez à la semaine suivante pour vous organiser à l’avance.'],
  ]],
  recompenses: ['Récompenses', 'Les étoiles se transforment en récompenses', [
    ['gift_fill', '#FF2D55', 'Des récompenses à choisir', 'Un film, une sortie, un dessert : à vous de les inventer.'],
    ['star_fill', '#FFCC00', 'Échanger ses étoiles', 'Quand il y a assez d’étoiles, touchez « Échanger ».'],
    ['hand_raised_fill', '#FF9500', 'Un coup de pouce', 'Les parents peuvent donner ou retirer des étoiles à tout moment.'],
  ]],
  profils: ['Profils', 'Les membres de la famille', [
    ['person_2_fill', '#007AFF', 'Chacun son profil', 'Un nom, une couleur et une photo pour chaque personne.'],
    ['calendar', '#FF3B30', 'Son calendrier', 'Reliez le calendrier de chacun pour voir ses rendez-vous.'],
  ]],
  reglages: ['Réglages', 'Faites-en votre application', [
    ['paintbrush_fill', '#AF52DE', 'Apparence', 'Passez du style Apple au style Skylight quand vous voulez.'],
    ['display', '#30B0C7', 'Plein écran', 'Idéal pour une tablette au mur : le menu de Home Assistant disparaît.'],
    ['questionmark_circle', '#8E8E93', 'Revoir les tutoriels', 'Ces fiches peuvent être affichées à nouveau.'],
  ]],
};
export const TOUR_VIEWS = Object.keys(TOURS);

/* Les symboles sont des images (masques CSS) chargées à la demande : sans préchargement, les
 * icônes d'une fiche apparaissaient l'une après l'autre. On les charge en avance, et une fiche
 * attend les siennes (au plus 700 ms) avant de s'afficher. */
const SYM_READY = {};
function preloadSyms(names) {
  return Promise.all(names.map((n) => {
    if (!SYM_READY[n]) {
      const im = new Image();
      im.src = SF(n);
      SYM_READY[n] = (im.decode ? im.decode() : new Promise((r) => { im.onload = im.onerror = r; })).catch(() => {});
    }
    return SYM_READY[n];
  }));
}
setTimeout(() => {
  try { preloadSyms([...new Set(Object.values(TOURS).flatMap((t) => t[2].map((r) => r[0])))]); } catch (e) { /* ignore */ }
}, 1200);

/* Montre la fiche de la vue si elle n'a pas encore été vue.
 *   host : élément auquel accrocher la fiche (document.body dans l'app Apple,
 *          la racine fantôme du panneau dans le thème Skylight)
 *   opts : { key, view, tours, callWS } — `tours` est l'objet déjà vu
 *          (config.tours), `callWS` enregistre la clé quand on ferme. */
export function showTour(host, opts) {
  const t = TOURS[opts.view];
  if (!t || !host) return false;
  const seen = opts.tours || {};
  if (seen[opts.key]) return false;
  if (host.querySelector && host.querySelector('.shf-tour')) return false;
  if (host.__shfTourWait) return false;
  ensureFont();
  seen[opts.key] = 1;
  const el = document.createElement('div');
  el.className = 'shf-tour';
  const sr = el.attachShadow({ mode: 'open' });
  const [eyebrow, title, list] = t;
  sr.innerHTML = `<style>${CSS}</style><div class="fr"><div class="tw" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="sh-mask"></div><div class="sh"><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1>${feats(list)}
    <div class="foot"><button class="btn" data-ok>Continuer</button></div></div></div></div>`;
  const done = () => {
    const tw = sr.querySelector('.tw');
    tw.classList.add('out');
    setTimeout(() => el.remove(), 260);
    document.removeEventListener('keydown', onKey, true);
    try { if (opts.callWS) opts.callWS({ type: 'skylight_hub_family/tour', key: opts.key }); } catch (e) { /* ignore */ }
  };
  const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); done(); } };
  sr.querySelector('[data-ok]').onclick = done;
  host.__shfTourWait = true;
  Promise.race([preloadSyms(list.map((r) => r[0])), new Promise((r) => setTimeout(r, 700))]).then(() => {
    host.__shfTourWait = false;
    host.appendChild(el);
    document.addEventListener('keydown', onKey, true);
    setTimeout(() => { try { sr.querySelector('[data-ok]').focus(); } catch (e) { /* ignore */ } }, 50);
  });
  return true;
}

/* Alerte façon iOS (deux boutons). Renvoie une promesse : true si confirmé. */
export function confirmAlert(host, { title, text, ok = 'OK', cancel = 'Annuler', danger = false }) {
  ensureFont();
  return new Promise((resolve) => {
    const el = document.createElement('div');
    const sr = el.attachShadow({ mode: 'open' });
    sr.innerHTML = `<style>${CSS}
.al{position:fixed;inset:0;z-index:2147483001;display:grid;place-items:center;padding:24px}
.al .box{position:relative;width:min(300px,100%);border-radius:22px;overflow:hidden;text-align:center;animation:pop .3s cubic-bezier(.3,1.3,.5,1) both;
  background:color-mix(in srgb,var(--card) 84%,transparent);-webkit-backdrop-filter:blur(30px) saturate(180%);backdrop-filter:blur(30px) saturate(180%);box-shadow:0 20px 60px rgba(0,0,0,.25)}
.al h2{font-size:17px;font-weight:600;margin:20px 18px 0}
.al p{font-size:13px;line-height:18px;margin:6px 18px 18px;color:var(--ink)}
.al .b{display:grid;grid-template-columns:1fr 1fr;border-top:.5px solid var(--sep)}
.al .b button{height:46px;font-size:17px;color:var(--blue)}
.al .b button+button{border-left:.5px solid var(--sep);font-weight:600}
.al .b button.d{color:var(--red)}
</style><div class="fr"><div class="al" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><div class="sh-mask"></div>
<div class="box"><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="b"><button data-c>${esc(cancel)}</button><button data-o class="${danger ? 'd' : ''}">${esc(ok)}</button></div></div></div></div>`;
    (host || document.body).appendChild(el);
    const end = (v) => { el.remove(); resolve(v); };
    sr.querySelector('[data-c]').onclick = () => end(false);
    sr.querySelector('[data-o]').onclick = () => end(true);
  });
}

/* Accueil au changement de style. Les deux variantes couvrent l'écran ; `covered` est résolu quand l'écran est caché
   (on change de style dessous), puis l'accueil s'efface seul ou d'un toucher.
   - Apple : « bonjour » écrit à la main d'un seul geste, comme sur l'écran de bienvenue des iPhone en français.
     Tracé : relevé (squelette, puis ordre d'écriture) sur une capture de cet écran, lissé.
   - Skylight : les pastilles de la famille, puis « Bonjour » et le nom de la famille, dans la typographie du style Skylight. */
export const BONJOUR_PATHS = [['M9.0 120.7 L10.8 120.2 L12.6 119.5 L16.3 118.3 L19.9 117.1 L23.6 115.8 L26.8 114.1 L29.3 112.0 L31.0 109.4 L32.2 106.3 L33.1 102.7 L34.4 99.5 L36.4 96.7 L39.0 94.2 L42.0 91.9 L44.9 89.6 L47.5 86.8 L49.8 83.6 L51.9 80.1 L53.8 76.4 L55.7 72.8 L57.4 69.2 L58.9 65.5 L60.3 61.9 L61.8 58.2 L63.0 54.6 L64.0 50.9 L65.0 47.3 L65.7 43.6 L66.3 40.0 L66.7 36.3 L66.9 32.7 L66.6 29.1 L65.7 25.6 L64.0 22.5 L61.5 20.0 L58.4 18.7 L55.1 18.6 L51.7 19.6 L48.7 21.5 L46.0 24.2 L43.7 27.3 L41.5 30.5 L39.6 33.9 L38.0 37.4 L36.6 40.9 L35.4 44.4 L34.5 48.0 L33.6 51.7 L32.8 55.3 L32.0 59.0 L31.3 62.6 L30.6 66.2 L30.1 69.9 L29.9 73.5 L29.6 77.2 L29.4 80.8 L29.6 84.5 L30.1 88.1 L30.9 91.6 L31.5 95.1 L32.0 98.6 L32.5 102.1 L32.3 105.6 L32.5 109.1 L33.2 112.6 L34.4 116.0 L36.1 119.0 L38.6 121.8 L41.4 124.1 L44.4 125.9 L47.8 127.1 L51.3 127.8 L54.9 127.9 L58.6 127.6 L62.2 126.8 L65.7 125.4 L68.9 123.4 L71.9 120.9 L74.3 118.0 L76.2 114.8 L77.7 111.3 L78.9 107.8 L79.7 104.2 L80.3 100.5 L80.9 96.7 L81.2 92.9 L80.9 89.1 L80.2 85.3 L79.6 82.7 L79.3 81.7 L79.4 82.1 L80.5 83.9 L82.5 86.5 L85.1 88.8 L88.0 90.6 L91.4 91.8 L95.0 92.3 L98.7 92.8 L102.3 93.1 L106.0 93.2 L109.6 93.1 L113.3 92.9 L116.8 92.2 L120.0 90.9 L122.9 89.0 L125.5 86.5 L128.0 83.6 L130.5 80.8 L133.2 78.2 L136.3 75.9 L139.7 74.1 L143.2 72.8 L146.8 72.1 L150.5 71.9 L154.1 72.4 L157.6 73.4 L160.9 74.8 L164.0 76.7 L166.8 79.1 L169.1 81.8 L170.9 84.9 L171.7 88.3 L172.2 91.8 L172.0 95.4 L171.4 99.1 L170.7 102.7 L169.8 106.3 L168.5 110.0 L166.9 113.5 L164.9 116.8 L162.3 119.9 L159.3 122.5 L156.1 124.6 L152.6 126.2 L149.0 127.2 L145.3 127.6 L141.7 127.6 L138.1 127.2 L134.6 126.2 L131.3 124.6 L128.4 122.5 L126.0 119.9 L124.2 116.8 L122.9 113.5 L122.0 110.0 L121.6 106.3 L121.4 102.7 L121.4 99.1 L122.0 95.6 L123.0 92.1 L124.5 88.7 L126.4 85.5 L128.7 82.6 L131.2 79.8 L134.0 77.5 L137.0 75.4 L140.4 73.8 L143.9 72.7 L147.5 72.1 L151.2 71.9 L154.8 72.5 L158.3 73.7 L161.7 75.3 L164.7 77.3 L167.5 79.9 L170.0 83.0 L172.6 85.8 L175.4 88.3 L178.4 90.3 L181.8 91.8 L185.4 92.3 L189.1 92.8 L192.7 92.9 L196.4 92.6 L200.0 92.1 L203.7 91.3 L207.3 90.3 L211.0 89.3 L214.2 89.1 L216.7 89.9 L218.3 91.5 L219.1 94.1 L219.1 97.6 L218.7 101.2 L218.0 104.9 L217.2 108.5 L216.4 112.2 L215.5 115.8 L214.6 119.5 L214.2 121.9 L214.0 123.0 L214.2 122.5 L214.6 120.6 L215.5 117.3 L216.4 113.6 L217.2 110.0 L218.0 106.3 L218.6 102.7 L219.0 99.1 L219.3 95.4 L219.6 91.8 L220.3 88.1 L221.6 84.5 L223.5 81.3 L226.1 78.6 L229.3 76.4 L232.8 74.8 L236.5 73.7 L240.1 72.8 L243.8 72.1 L247.4 71.8 L251.1 72.1 L254.6 73.2 L257.8 75.1 L260.4 77.8 L262.3 81.0 L263.5 84.5 L263.9 88.1 L263.9 91.8 L263.5 95.4 L263.0 99.1 L262.6 102.7 L262.3 106.3 L262.0 110.0 L262.2 113.6 L262.7 117.3 L264.0 120.6 L266.1 123.4 L268.9 125.6 L272.2 127.1 L275.9 127.8 L279.5 127.9 L283.2 127.6 L286.8 126.8 L290.4 125.4 L293.9 123.7 L297.3 121.5 L300.5 119.0 L303.7 116.7 L306.9 114.5 L310.3 112.2 L313.2 109.7 L315.7 107.1 L317.7 104.0 L319.2 100.5 L319.9 96.9 L320.6 93.2 L321.4 89.6 L321.8 85.9 L322.2 82.3 L322.7 78.6 L323.0 76.2 L323.1 75.1 L323.1 75.6 L322.8 77.5 L322.4 80.8 L321.9 84.5 L321.4 88.1 L320.8 91.8 L320.2 95.4 L319.5 99.1 L318.7 102.7 L318.6 106.3 L318.6 110.0 L318.7 113.6 L319.0 117.3 L319.3 120.9 L319.0 124.6 L318.6 128.2 L318.3 131.9 L318.0 135.7 L317.3 139.3 L316.5 142.9 L315.8 146.6 L314.9 150.2 L314.2 153.7 L313.6 157.4 L312.9 161.0 L312.0 164.7 L310.9 168.3 L309.1 171.8 L307.1 175.0 L304.6 177.7 L301.7 179.7 L298.3 181.0 L294.8 181.4 L291.2 181.2 L288.0 180.0 L285.2 177.9 L283.0 175.2 L281.5 172.0 L281.1 168.3 L281.5 164.8 L282.9 161.5 L284.9 158.4 L287.7 155.6 L290.9 153.3 L294.2 151.4 L297.7 149.9 L301.4 148.9 L305.0 148.3 L308.5 147.6 L311.9 146.4 L315.2 145.3 L318.6 144.0 L321.9 142.5 L325.4 141.0 L329.1 139.9 L332.7 138.4 L336.2 136.7 L339.6 134.6 L342.8 132.6 L345.7 130.3 L348.5 127.8 L351.1 125.2 L353.6 122.4 L356.2 119.8 L359.1 117.4 L361.8 114.9 L364.1 112.3 L366.1 109.6 L367.6 106.3 L368.3 102.7 L368.9 99.1 L369.6 95.4 L370.6 91.9 L372.0 88.4 L373.7 85.1 L375.9 82.0 L378.4 79.2 L381.1 76.7 L384.2 74.7 L387.6 73.2 L391.1 72.2 L394.7 71.8 L398.4 71.9 L401.9 72.8 L405.2 74.1 L408.4 76.0 L411.5 78.3 L414.0 81.1 L415.9 84.2 L417.0 87.5 L417.6 91.0 L417.6 94.7 L417.3 98.3 L416.7 102.0 L416.1 105.6 L415.1 109.3 L413.7 112.8 L411.8 116.1 L409.6 119.2 L406.8 121.8 L403.7 123.8 L400.4 125.4 L396.9 126.6 L393.2 127.2 L389.6 127.5 L386.0 127.2 L382.5 126.3 L379.1 124.7 L376.2 122.5 L373.4 119.9 L371.1 117.0 L369.5 113.8 L368.6 110.4 L368.0 107.1 L368.2 103.4 L368.6 99.8 L369.3 96.1 L370.4 92.5 L371.8 88.8 L373.6 85.3 L375.9 82.1 L378.4 79.2 L381.1 76.7 L384.2 74.7 L387.6 73.2 L391.1 72.2 L394.7 71.8 L398.4 71.9 L401.9 72.8 L405.2 74.1 L408.4 76.0 L411.5 78.3 L414.0 81.1 L416.4 83.9 L419.1 86.4 L421.8 88.4 L424.7 89.9 L428.2 90.7 L432.0 91.3 L435.8 91.6 L439.6 91.6 L443.4 91.6 L447.2 91.3 L450.9 90.6 L454.5 90.0 L457.7 88.8 L460.6 86.9 L463.1 84.5 L465.1 81.6 L466.5 77.9 L467.5 74.8 L468.1 73.2 L468.1 73.1 L467.5 74.4 L466.6 77.2 L465.4 80.8 L464.4 84.5 L463.5 88.1 L463.0 91.8 L462.7 95.4 L462.7 99.1 L462.5 102.7 L462.5 106.3 L462.7 110.0 L463.1 113.6 L464.0 117.1 L465.4 120.3 L467.6 123.3 L470.4 125.6 L473.6 127.2 L477.1 128.1 L480.7 128.4 L484.4 127.9 L488.0 126.9 L491.5 125.4 L495.0 123.8 L498.5 121.9 L501.6 119.6 L504.1 117.0 L506.0 114.1 L507.1 110.7 L507.6 107.1 L507.7 103.4 L508.0 99.8 L508.5 96.1 L509.0 92.5 L509.8 88.8 L510.5 85.2 L511.2 81.6 L511.7 77.9 L511.5 74.4 L510.8 71.1 L509.9 68.1 L509.2 66.5 L509.0 66.2 L509.6 67.3 L510.5 69.6 L511.4 72.9 L511.7 76.4 L511.4 80.1 L510.6 83.7 L509.9 87.4 L509.2 91.0 L508.6 94.7 L508.2 98.3 L507.9 102.0 L507.6 105.6 L507.3 109.3 L507.4 112.9 L508.0 116.4 L509.2 119.8 L511.2 122.7 L514.1 125.0 L517.3 126.6 L520.8 127.6 L524.5 127.9 L528.1 127.6 L531.8 126.8 L535.4 125.4 L538.9 123.7 L542.3 121.5 L545.5 119.0 L548.4 116.4 L551.0 113.6 L553.5 110.6 L555.7 107.4 L557.6 104.0 L559.2 100.5 L560.7 96.9 L562.0 93.2 L563.3 89.6 L564.4 85.9 L565.6 82.3 L566.8 78.6 L568.4 75.6 L570.4 73.2 L573.1 71.8 L576.3 71.1 L579.9 71.2 L583.6 71.6 L587.2 72.4 L590.8 73.4 L594.1 75.1 L596.5 77.5 L598.3 80.4 L599.2 83.7 L599.0 87.4 L598.4 91.0 L597.7 94.7 L596.8 98.3 L595.9 102.0 L595.4 105.6 L595.1 109.3 L595.1 112.9 L595.5 116.6 L596.7 120.1 L598.6 123.0 L601.1 125.3 L604.1 126.9 L607.6 127.6 L611.3 127.6 L614.9 127.1 L618.4 125.7 L621.6 123.8 L624.5 121.5 L626.9 119.0 L628.0 117.6 L629.0 116.3',2.4,0,'cubic-bezier(.45,.05,.4,1)'],['M327.6 35.6 L330.2 37.1',0.12,2.45,'ease-out']];
export function showHello(host, opts = {}) {
  const reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const sky = opts.style === 'skylight';
  const el = document.createElement('div');
  const sr = el.attachShadow({ mode: 'open' });
  const base = `.hello{position:fixed;inset:0;z-index:2147483002;overflow:hidden;display:grid;place-items:center;opacity:0;transition:opacity .35s ease;cursor:default}
.hello.in{opacity:1}.hello.out{opacity:0;transition-duration:.5s;pointer-events:none}.hello.skip{transition-duration:.2s}`;
  if (sky) {
    const cols = (opts.colors && opts.colors.length ? opts.colors : ['#F66951', '#F5B93E', '#4CAF7A', '#4677A8']).slice(0, 8);
    const fam = String(opts.family || '').trim();
    sr.innerHTML = `<style>${base}
.hello{background:#FAF9F7;color:#1F2328;font-family:Figtree,system-ui,-apple-system,"Segoe UI",sans-serif}
.w{display:grid;justify-items:center;gap:18px;text-align:center;padding:24px}
.dots{display:flex;gap:12px}
.dots i{width:22px;height:22px;border-radius:50%;background:var(--c);transform:scale(0);box-shadow:0 2px 6px rgba(0,0,0,.08)}
.hello.in .dots i{animation:pop .45s cubic-bezier(.3,1.5,.5,1) calc(.25s + var(--k) * .08s) forwards}
h1{margin:0;font-family:Literata,"Iowan Old Style",Georgia,serif;font-weight:600;font-size:clamp(48px,11vmin,96px);letter-spacing:-.02em;line-height:1;opacity:0;transform:translateY(14px)}
p{margin:0;font-size:clamp(17px,3.2vmin,24px);color:#8A8F9C;opacity:0;transform:translateY(10px)}
.hello.in h1{animation:rise .7s cubic-bezier(.2,.8,.2,1) .7s forwards}
.hello.in p{animation:rise .7s cubic-bezier(.2,.8,.2,1) .95s forwards}
@keyframes pop{to{transform:scale(1)}}@keyframes rise{to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.hello.in .dots i,.hello.in h1,.hello.in p{animation:none;transform:none;opacity:1}}
</style><div class="hello" role="img" aria-label="Bonjour${fam ? ' ' + esc(fam) : ''}"><div class="w"><div class="dots">${cols.map((c, k) => `<i style="--c:${esc(c)};--k:${k}"></i>`).join('')}</div><h1>Bonjour</h1>${fam ? `<p>${esc(fam)}</p>` : ''}</div></div>`;
  } else {
    sr.innerHTML = `<style>${base}
.hello{background:#F7D6E4}
.hello i{position:absolute;border-radius:50%;filter:blur(clamp(40px,7vmin,90px))}
.hb1{width:min(88vw,96vmin);height:58vmin;left:calc(50% - min(44vw,48vmin));top:calc(50% - 30vmin);background:#E0367E;animation:hb1 7s ease-in-out infinite alternate}
.hb2{width:46vmin;height:46vmin;right:-8vmin;top:-10vmin;background:#8A5CFF;opacity:.85;animation:hb2 8s ease-in-out infinite alternate}
.hb3{width:40vmin;height:44vmin;left:-6vmin;bottom:-8vmin;background:#FF9FC8;opacity:.75;animation:hb3 9s ease-in-out infinite alternate}
@keyframes hb1{to{transform:translate(4vmin,-3vmin) scale(1.08) rotate(12deg)}}@keyframes hb2{to{transform:translate(-6vmin,5vmin) scale(.92)}}@keyframes hb3{to{transform:translate(5vmin,-4vmin) scale(1.1)}}
svg{position:relative;width:min(70vw,80vmin);overflow:visible;filter:drop-shadow(0 2px 10px rgba(0,0,0,.12))}
path{fill:none;stroke:#fff;stroke-width:10;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;opacity:0}
.hello.in path{animation:hdraw var(--hd) var(--he) calc(var(--hw) + .15s) forwards,hfade .2s ease calc(var(--hw) + .15s) forwards}
@keyframes hdraw{to{stroke-dashoffset:0}}@keyframes hfade{to{opacity:1}}
@media(prefers-reduced-motion:reduce){.hello i{animation:none}path{stroke-dashoffset:0}.hello.in path{animation:hfade .4s ease forwards}}
</style><div class="hello" role="img" aria-label="bonjour"><i class="hb1"></i><i class="hb2"></i><i class="hb3"></i><svg viewBox="0 0 638 200" aria-hidden="true">${BONJOUR_PATHS.map(([d, t, w, e]) => `<path pathLength="1" d="${d}" style="--hd:${t}s;--hw:${w}s;--he:${e}"/>`).join('')}</svg></div>`;
  }
  (host || document.body).appendChild(el);
  const h = sr.querySelector('.hello');
  let done = false, timer = 0;
  const end = (skip) => {
    if (done) return; done = true; clearTimeout(timer);
    if (skip) h.classList.add('skip');
    h.classList.add('out');
    setTimeout(() => el.remove(), skip || reduced ? 220 : 520);
  };
  const covered = new Promise((res) => {
    requestAnimationFrame(() => requestAnimationFrame(() => { h.classList.add('in'); setTimeout(res, 380); }));
  });
  covered.then(() => { h.addEventListener('pointerdown', (e) => { e.preventDefault(); end(true); }); });
  timer = setTimeout(() => end(false), reduced ? 1400 : (sky ? 3000 : 3600));
  return { covered, end };
}
