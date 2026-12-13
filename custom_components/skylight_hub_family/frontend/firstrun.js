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
  ensureFont();
  seen[opts.key] = 1;
  const el = document.createElement('div');
  el.className = 'shf-tour';
  const sr = el.attachShadow({ mode: 'open' });
  const [eyebrow, title, list] = t;
  sr.innerHTML = `<style>${CSS}</style><div class="fr"><div class="tw" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="sh-mask"></div><div class="sh"><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1>${feats(list)}
    <div class="foot"><button class="btn" data-ok>Continuer</button></div></div></div></div>`;
  host.appendChild(el);
  const done = () => {
    const tw = sr.querySelector('.tw');
    tw.classList.add('out');
    setTimeout(() => el.remove(), 260);
    document.removeEventListener('keydown', onKey, true);
    try { if (opts.callWS) opts.callWS({ type: 'skylight_hub_family/tour', key: opts.key }); } catch (e) { /* ignore */ }
  };
  const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); done(); } };
  document.addEventListener('keydown', onKey, true);
  sr.querySelector('[data-ok]').onclick = done;
  setTimeout(() => { try { sr.querySelector('[data-ok]').focus(); } catch (e) { /* ignore */ } }, 50);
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
   - Apple : « bonjour » écrit à la main, comme le « hello » des appareils Apple, en français.
     Tracé : police monotrait Hershey « cursive » (domaine public), lissée, d'un seul geste par lettre.
   - Skylight : les pastilles de la famille, puis « Bonjour » et le nom de la famille, dans la typographie du style Skylight. */
export const BONJOUR_PATHS = [['M10.0 97.4 L11.3 95.8 L13.1 93.7 L15.3 91.2 L17.7 88.3 L20.3 85.2 L23.0 81.8 L26.0 77.9 L29.5 73.3 L33.2 68.4 L36.7 63.7 L40.0 59.3 L42.5 55.8 L44.4 53.2 L45.7 51.3 L46.6 49.9 L47.3 48.6 L48.1 47.2 L49.0 45.4 L50.2 43.0 L51.4 40.3 L52.7 37.5 L53.9 34.8 L54.8 32.1 L55.5 29.7 L56.0 27.6 L56.3 25.7 L56.4 23.9 L56.3 22.2 L56.0 20.7 L55.5 19.3 L54.9 18.0 L54.1 16.8 L53.1 15.8 L51.9 14.9 L50.6 14.3 L49.0 14.1 L47.2 14.3 L44.9 14.9 L42.5 15.8 L40.1 16.8 L37.9 18.0 L36.0 19.3 L34.6 20.6 L33.4 22.0 L32.4 23.6 L31.4 25.3 L30.5 27.3 L29.5 29.7 L28.4 32.4 L27.3 35.3 L26.3 38.5 L25.2 42.1 L24.1 46.1 L23.0 50.6 L21.9 55.8 L20.6 61.7 L19.4 68.1 L18.2 74.7 L17.2 81.0 L16.5 87.0 L16.1 92.8 L15.8 98.7 L15.7 104.6 L15.8 109.9 L16.1 114.6 L16.5 118.2 L17.2 120.6 L18.2 122.1 L19.4 122.8 L20.6 123.0 L21.9 123.2 L23.0 123.4 L24.0 123.8 L24.9 124.0 L25.9 124.1 L26.9 124.0 L28.1 123.8 L29.5 123.4 L31.3 122.9 L33.4 122.3 L35.6 121.5 L37.9 120.5 L40.3 119.4 L42.5 118.2 L44.8 116.8 L47.1 115.3 L49.4 113.7 L51.7 111.9 L53.7 109.9 L55.5 107.8 L57.1 105.5 L58.4 103.0 L59.6 100.3 L60.6 97.6 L61.4 94.9 L62.0 92.2 L62.3 89.2 L62.3 85.6 L62.0 82.1 L61.8 79.1 L61.7 77.1 L62.0 76.6 L62.7 78.1 L63.7 81.4 L64.9 85.7 L66.1 90.3 L67.4 94.4 L68.5 97.4 L69.6 99.2 L70.5 100.5 L71.4 101.3 L72.4 101.8 L73.6 102.2 L75.1 102.6 L76.8 103.0 L78.9 103.2 L81.2 103.3 L83.5 103.2 L85.8 103.0 L88.1 102.6 L90.4 102.0 L92.9 101.1 L95.4 100.0 L97.7 98.9 L99.7 98.0 L101.1 97.4',0.363,0,'cubic-bezier(.35,0,.4,1)'],['M140.1 76.6 L138.7 76.5 L136.7 76.4 L134.4 76.3 L131.9 76.2 L129.4 76.3 L127.1 76.6 L124.9 77.1 L122.5 77.9 L120.2 78.9 L117.9 79.9 L115.9 80.9 L114.1 81.8 L112.6 82.6 L111.4 83.3 L110.4 84.1 L109.5 84.9 L108.6 85.8 L107.6 87.0 L106.4 88.4 L105.2 90.1 L103.9 91.9 L102.8 93.7 L101.8 95.6 L101.1 97.4 L100.6 99.1 L100.4 100.9 L100.3 102.6 L100.4 104.3 L100.6 106.1 L101.1 107.8 L101.7 109.6 L102.5 111.5 L103.5 113.3 L104.7 115.1 L106.0 116.8 L107.6 118.2 L109.4 119.4 L111.4 120.5 L113.7 121.5 L116.0 122.3 L118.3 122.9 L120.6 123.4 L122.8 123.8 L124.9 124.0 L127.1 124.1 L129.3 124.0 L131.4 123.8 L133.6 123.4 L135.8 122.9 L138.2 122.1 L140.5 121.1 L142.8 120.1 L144.8 119.1 L146.6 118.2 L148.1 117.4 L149.3 116.7 L150.3 115.9 L151.2 115.1 L152.1 114.2 L153.1 113.0 L154.3 111.6 L155.5 109.9 L156.8 108.1 L157.9 106.3 L158.9 104.4 L159.6 102.6 L160.1 100.9 L160.3 99.1 L160.4 97.4 L160.3 95.7 L160.1 93.9 L159.6 92.2 L159.0 90.4 L158.2 88.5 L157.2 86.7 L156.0 84.9 L154.7 83.2 L153.1 81.8 L151.2 80.5 L149.0 79.3 L146.6 78.2 L144.2 77.4 L142.0 76.8 L140.1 76.6 L138.6 76.8 L137.2 77.4 L136.0 78.2 L135.0 79.3 L134.2 80.5 L133.6 81.8 L133.1 83.2 L132.9 84.9 L132.8 86.7 L132.9 88.5 L133.1 90.4 L133.6 92.2 L134.2 94.0 L135.0 95.9 L136.0 97.7 L137.2 99.5 L138.6 101.2 L140.1 102.6 L141.8 103.8 L143.7 104.9 L145.8 105.9 L148.1 106.6 L150.5 107.3 L153.1 107.8 L156.1 108.2 L159.4 108.4 L162.9 108.5 L166.4 108.4 L169.7 108.2 L172.6 107.8 L175.3 107.2 L177.7 106.5 L180.0 105.5 L182.0 104.5 L183.9 103.5 L185.6 102.6 L187.0 101.9 L188.1 101.3 L188.9 100.7 L189.7 99.9 L190.8 98.9 L192.1 97.4 L193.9 95.3 L196.0 92.6 L198.2 89.6 L200.6 86.6 L202.9 83.9 L205.2 81.8 L207.4 80.2 L209.7 78.9 L212.1 77.9 L214.3 77.2 L216.4 76.7 L218.2 76.6 L219.7 76.8 L221.1 77.5 L222.2 78.5 L223.2 79.7 L224.0 80.8 L224.7 81.8 L225.1 82.5 L225.4 82.9 L225.5 83.4 L225.4 84.1 L225.1 85.2 L224.7 87.0 L224.0 89.6 L223.0 93.0 L221.8 96.7 L220.6 100.7 L219.3 104.5 L218.2 107.8 L217.0 110.9 L215.8 114.0 L214.5 116.9 L213.3 119.6 L212.4 121.8 L211.7 123.4',0.353,0.393,'cubic-bezier(.35,0,.4,1)'],['M218.2 107.8 L218.8 106.7 L219.6 105.3 L220.6 103.6 L221.8 101.6 L223.1 99.6 L224.7 97.4 L226.5 95.0 L228.5 92.2 L230.8 89.3 L233.1 86.4 L235.4 83.8 L237.7 81.8 L239.9 80.3 L242.0 79.1 L244.2 78.2 L246.4 77.5 L248.5 77.0 L250.7 76.6 L252.9 76.2 L255.3 76.0 L257.6 75.9 L259.9 76.0 L261.9 76.2 L263.7 76.6 L265.2 77.1 L266.6 77.7 L267.8 78.5 L268.8 79.5 L269.6 80.6 L270.2 81.8 L270.7 83.2 L270.9 84.7 L271.0 86.3 L270.9 88.1 L270.7 90.1 L270.2 92.2 L269.4 94.6 L268.3 97.2 L267.0 100.0 L265.6 102.8 L264.5 105.4 L263.7 107.8 L263.3 109.9 L263.0 111.9 L262.9 113.7 L263.0 115.3 L263.3 116.8 L263.7 118.2 L264.4 119.4 L265.4 120.5 L266.6 121.5 L267.8 122.3 L269.1 122.9 L270.2 123.4 L271.2 123.8 L272.1 124.0 L273.1 124.1 L274.1 124.0 L275.3 123.8 L276.7 123.4 L278.6 122.9 L280.8 122.1 L283.2 121.1 L285.6 120.1 L287.9 119.1 L289.7 118.2 L291.1 117.5 L292.1 116.9 L293.0 116.3 L293.8 115.5 L294.8 114.5 L296.2 113.0 L298.2 110.8 L300.6 108.0 L303.1 104.9 L305.6 101.8 L307.8 99.2 L309.2 97.4',0.168,0.776,'cubic-bezier(.35,0,.4,1)'],['M328.8 50.6 L328.7 51.2 L328.5 52.1 L328.4 53.2 L328.3 54.2 L328.4 55.1 L328.8 55.8 L329.5 56.1 L330.7 56.3 L332.0 56.4 L333.3 56.3 L334.5 56.1 L335.3 55.8 L335.7 55.1 L336.0 54.2 L336.1 53.2 L336.0 52.1 L335.7 51.2 L335.3 50.6 L334.5 50.3 L333.3 50.2 L332.0 50.2 L330.7 50.4 L329.5 50.5 L328.8 50.6',0.08,0.974,'cubic-bezier(.35,0,.4,1)'],['M309.2 97.4 L311.3 93.8 L314.5 87.8 L318.2 81.1 L321.3 75.8 L322.9 73.7 L322.3 76.6 L318.4 86.5 L311.9 102.4 L304.0 121.5 L295.7 141.0 L288.4 158.1 L283.2 170.3 L280.3 176.9 L278.9 180.1 L278.3 181.0 L278.2 180.7 L277.8 180.2 L276.7 180.7 L274.8 182.0 L272.6 183.2 L270.2 184.2 L267.8 185.1 L265.6 185.7 L263.7 185.9 L262.2 185.7 L260.8 185.1 L259.6 184.2 L258.6 183.2 L257.8 182.0 L257.2 180.7 L256.7 179.3 L256.5 177.8 L256.4 176.1 L256.5 174.3 L256.7 172.4 L257.2 170.3 L257.8 168.0 L258.4 165.4 L259.2 162.8 L260.3 160.0 L261.8 157.3 L263.7 154.6 L266.2 152.0 L269.2 149.2 L272.6 146.5 L276.2 143.9 L279.8 141.3 L283.2 139.0 L286.5 136.9 L290.0 135.0 L293.4 133.2 L296.7 131.5 L299.9 130.0 L302.7 128.6 L305.2 127.5 L307.3 126.7 L309.2 126.0 L311.2 125.3 L313.3 124.5 L315.7 123.4 L318.6 122.0 L321.8 120.5 L325.1 118.9 L328.5 117.1 L331.9 115.1 L335.3 113.0 L338.7 110.5 L342.5 107.6 L346.2 104.6 L349.7 101.6 L352.7 99.2 L354.8 97.4',0.311,1.084,'cubic-bezier(.35,0,.4,1)'],['M393.8 76.6 L392.4 76.5 L390.4 76.4 L388.1 76.3 L385.6 76.2 L383.1 76.3 L380.8 76.6 L378.6 77.1 L376.2 77.9 L373.9 78.9 L371.6 79.9 L369.6 80.9 L367.8 81.8 L366.3 82.6 L365.1 83.3 L364.1 84.1 L363.2 84.9 L362.3 85.8 L361.3 87.0 L360.1 88.4 L358.9 90.1 L357.6 91.9 L356.5 93.7 L355.5 95.6 L354.8 97.4 L354.3 99.1 L354.1 100.9 L354.0 102.6 L354.1 104.3 L354.3 106.1 L354.8 107.8 L355.4 109.6 L356.2 111.5 L357.2 113.3 L358.4 115.1 L359.7 116.8 L361.3 118.2 L363.1 119.4 L365.1 120.5 L367.4 121.5 L369.7 122.3 L372.1 122.9 L374.3 123.4 L376.5 123.8 L378.6 124.0 L380.8 124.1 L383.0 124.0 L385.1 123.8 L387.3 123.4 L389.5 122.9 L391.9 122.1 L394.2 121.1 L396.5 120.1 L398.5 119.1 L400.3 118.2 L401.8 117.4 L403.0 116.7 L404.0 115.9 L404.9 115.1 L405.8 114.2 L406.8 113.0 L408.0 111.6 L409.2 109.9 L410.5 108.1 L411.6 106.3 L412.6 104.4 L413.3 102.6 L413.8 100.9 L414.0 99.1 L414.1 97.4 L414.0 95.7 L413.8 93.9 L413.3 92.2 L412.7 90.4 L411.9 88.5 L410.9 86.7 L409.7 84.9 L408.4 83.2 L406.8 81.8 L405.0 80.5 L402.7 79.3 L400.3 78.2 L397.9 77.4 L395.7 76.8 L393.8 76.6 L392.3 76.8 L390.9 77.4 L389.7 78.2 L388.8 79.3 L387.9 80.5 L387.3 81.8 L386.9 83.2 L386.6 84.9 L386.5 86.7 L386.6 88.5 L386.9 90.4 L387.3 92.2 L387.9 94.0 L388.8 95.9 L389.7 97.7 L390.9 99.5 L392.3 101.2 L393.8 102.6 L395.5 103.8 L397.4 104.9 L399.5 105.9 L401.8 106.6 L404.2 107.3 L406.8 107.8 L409.8 108.2 L413.1 108.4 L416.6 108.5 L420.1 108.4 L423.4 108.2 L426.3 107.8 L429.0 107.2 L431.4 106.5 L433.7 105.5 L435.7 104.5 L437.6 103.5 L439.3 102.6 L440.7 101.9 L441.8 101.4 L442.6 101.0 L443.4 100.3 L444.5 99.2 L445.9 97.4 L447.9 94.2 L450.7 89.7 L453.6 84.7 L456.2 80.2 L458.1 77.2 L458.9 76.6 L458.1 79.0 L456.0 83.9 L453.2 90.2 L450.2 97.0 L447.6 103.2 L445.9 107.8 L445.0 110.8 L444.6 113.0 L444.6 114.6 L444.9 115.9 L445.3 117.0 L445.9 118.2 L446.5 119.4 L447.3 120.5 L448.3 121.5 L449.5 122.3 L450.8 122.9 L452.4 123.4 L454.1 123.8 L456.2 124.0 L458.5 124.1 L460.8 124.0 L463.1 123.8 L465.4 123.4 L467.5 122.9 L469.7 122.3 L471.9 121.5 L474.0 120.5 L476.2 119.4 L478.4 118.2 L480.5 116.8 L482.7 115.3 L484.9 113.7 L487.1 111.9 L489.2 109.9 L491.4 107.8 L493.7 105.3 L496.2 102.4 L498.7 99.3 L501.0 96.4 L503.0 94.0 L504.4 92.2',0.409,1.425,'cubic-bezier(.35,0,.4,1)'],['M510.9 76.6 L509.3 80.2 L507.1 85.4 L504.4 91.5 L501.7 97.8 L499.5 103.4 L497.9 107.8 L497.1 110.8 L496.7 113.0 L496.7 114.6 L496.9 115.9 L497.4 117.0 L497.9 118.2 L498.6 119.4 L499.6 120.5 L500.7 121.5 L502.0 122.3 L503.2 122.9 L504.4 123.4 L505.4 123.8 L506.3 124.0 L507.2 124.1 L508.3 124.0 L509.4 123.8 L510.9 123.4 L512.8 122.9 L515.0 122.1 L517.4 121.1 L519.8 120.1 L522.0 119.1 L523.9 118.2 L525.3 117.5 L526.3 116.9 L527.2 116.3 L528.0 115.5 L529.0 114.5 L530.4 113.0 L532.2 111.0 L534.3 108.6 L536.5 105.9 L538.9 103.0 L541.2 100.1 L543.4 97.4 L545.7 94.7 L548.0 92.0 L550.3 89.3 L552.6 86.6 L554.7 84.1 L556.4 81.8 L558.0 79.5 L559.3 77.2 L560.5 75.0 L561.5 73.1 L562.3 71.8 L562.9 71.4 L563.1 72.0 L562.7 73.7 L562.1 75.9 L561.7 78.3 L561.9 80.4 L562.9 81.8 L565.2 82.3 L568.5 82.4 L572.3 82.1 L576.2 81.8 L579.7 81.6 L582.5 81.8 L584.4 82.3 L585.8 82.9 L586.9 83.7 L587.8 84.7 L588.4 85.8 L589.0 87.0 L589.4 88.4 L589.7 89.9 L589.8 91.5 L589.7 93.4 L589.4 95.3 L589.0 97.4 L588.2 99.8 L587.0 102.6 L585.7 105.5 L584.4 108.4 L583.2 111.0 L582.5 113.0 L582.0 114.5 L581.7 115.5 L581.7 116.3 L581.7 116.9 L582.0 117.5 L582.5 118.2 L583.2 119.1 L584.1 120.1 L585.3 121.1 L586.6 122.1 L587.8 122.9 L589.0 123.4 L590.0 123.8 L590.9 124.0 L591.8 124.1 L592.8 124.0 L594.0 123.8 L595.5 123.4 L597.3 122.9 L599.6 122.1 L602.0 121.1 L604.4 120.1 L606.6 119.1 L608.5 118.2 L609.9 117.5 L610.9 116.9 L611.7 116.3 L612.6 115.5 L613.6 114.5 L615.0 113.0 L616.9 110.8 L619.3 108.0 L621.9 104.9 L624.4 101.8 L626.5 99.2 L628.0 97.4',0.271,1.864,'cubic-bezier(.35,0,.4,1)']];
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
path{fill:none;stroke:#fff;stroke-width:11;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;opacity:0}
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
