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
/* logos officiels des sources de calendrier (les mêmes que dans les Réglages du style Apple) */
const LOGO = {apple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.71,19.5C17.88,20.74 17,21.95 15.66,21.97C14.32,22 13.89,21.18 12.37,21.18C10.84,21.18 10.37,21.95 9.1,22C7.79,22.05 6.8,20.68 5.96,19.47C4.25,17 2.94,12.45 4.7,9.39C5.57,7.87 7.13,6.91 8.82,6.88C10.1,6.86 11.32,7.75 12.11,7.75C12.89,7.75 14.37,6.68 15.92,6.84C16.57,6.87 18.39,7.1 19.56,8.82C19.47,8.88 17.39,10.1 17.41,12.63C17.44,15.65 20.06,16.66 20.09,16.67C20.06,16.74 19.67,18.11 18.71,19.5M13,3.5C13.73,2.67 14.94,2.04 15.94,2C16.07,3.17 15.6,4.35 14.9,5.19C14.21,6.04 13.07,6.7 11.95,6.61C11.8,5.46 12.36,4.26 13,3.5Z"/></svg>', google: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>', ha: '<svg viewBox="0 0 240 240" aria-hidden="true"><path fill="currentColor" d="M120.001 0c-3.787 0-7.573 1.499-10.444 4.49L12.211 105.905a25.921 25.921 0 0 0-2.098 2.501 35.25 35.25 0 0 0-1.960 2.942c-3.010 5.021-5.285 11.318-6.074 16.898-.03.21-.088.429-.11.636a27.355 27.355 0 0 0-.213 3.317v93.023a14.78 14.78 90 0 0 14.78 14.78h90.92L67.422 198.29a20.2 20.2 90 1 1 12.542-13.06l31.17 32.474V98.726a20.2 20.2 90 1 1 17.734 0v83.44l31.001-32.299a20.2 20.2 90 1 1 12.267 13.357l-43.269 45.082V240h94.9a14.479 14.479 90 0 0 14.478-14.479v-93.314c0-1.059-.069-2.168-.214-3.314-.7-5.73-3.06-12.327-6.183-17.537a35.801 35.801 0 0 0-1.955-2.937 26.271 26.271 0 0 0-2.102-2.506L130.444 4.486C127.573 1.494 123.786-.002 120.001 0"/></svg>'};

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
@media(prefers-color-scheme:dark){.fr:not(.light){--bg:#000;--card:#1C1C1E;--ink:#fff;--ink2:rgba(235,235,245,.6);--ink3:rgba(235,235,245,.3);
  --sep:rgba(84,84,88,.6);--blue:#0A84FF;--red:#FF453A;--green:#30D158;--fill:rgba(118,118,128,.24);--sheet:#1C1C1E;--mask:rgba(0,0,0,.5)}}
button{font:inherit;color:inherit;letter-spacing:inherit;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
input,select{font:inherit;letter-spacing:inherit;color:inherit}
.sym{display:inline-block;background:currentColor;-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat;flex:0 0 auto}

/* ---------- installation ---------- */
.ob{position:fixed;inset:0;z-index:20;background:var(--bg);overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column}
/* Rien sous la barre de boutons d'Android (l'app Home Assistant dessine l'écran jusqu'en bas) ni sous la barre d'accueil de l'iPhone. */
.ob{padding-bottom:env(safe-area-inset-bottom,0px)}
.ob-top{position:sticky;top:0;z-index:2;flex:none;height:68px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 20px;
  background:color-mix(in srgb,var(--bg) 82%,transparent);-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%)}
/* Retour : un rond bien visible, décollé du bord, comme les boutons de navigation d'iOS 26. */
.ob-back{justify-self:start;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;color:var(--ink);
  background:var(--card);box-shadow:0 1px 3px rgba(0,0,0,.08),0 0 0 .5px rgba(0,0,0,.07);transition:transform .15s}
.ob-back:active{transform:scale(.92)}
.ob-back .sym{width:15px;height:24px;margin-left:-3px;--m:url(${SF('chevron_left')})}
.ob-back[hidden]{visibility:hidden;display:grid}
/* Où on en est : « Étape 2 sur 5 » et une barre en 5 segments ; celui de l'étape se remplit en arrivant. */
.ob-prog{grid-column:2;display:flex;flex-direction:column;align-items:center;gap:7px}
.ob-prog b{font-size:13px;line-height:16px;font-weight:600;color:var(--ink2);letter-spacing:.01em}
.ob-bar{display:flex;gap:5px}
.ob-bar i{position:relative;width:30px;height:5px;border-radius:3px;background:var(--fill);overflow:hidden}
.ob-bar i::after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--blue);transform:scaleX(0);transform-origin:left}
.ob-bar i.done::after,.ob-bar i.cur::after{transform:none}
.ob-bar.fwd i.cur::after{transform:scaleX(0);animation:obFill .55s .12s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes obFill{to{transform:none}}
@media (prefers-reduced-motion:reduce){.ob-bar.fwd i.cur::after{animation:none;transform:none}}
.ob-page{flex:1 0 auto;width:100%;max-width:560px;margin:0 auto;padding:8px 20px 28px;display:flex;flex-direction:column}
/* Changement d'étape façon iPhone (18 déc. 2026) : la page part d'un côté pendant que la suivante arrive de l'autre.
   Un simple choix dans l'étape (personne, apparence, calendrier) ne rejoue plus rien. */
.ob.turning{overflow:hidden}
.ob-page.in{animation:obIn .46s cubic-bezier(.32,.72,0,1) both}
.ob-page.in.back{animation-name:obBack}
.ob-page.first{animation:obFade .5s ease-out both}
.ob-page.out{position:absolute;margin:0;pointer-events:none;animation:obOut .3s cubic-bezier(.4,0,1,1) both}
.ob-page.out.back{animation-name:obOutBack}
.ob-page.in .ob-hero .glyph,.ob-page.in .done-mark{animation:obGlyph .55s .08s cubic-bezier(.3,1.4,.5,1) both}
@keyframes obIn{from{opacity:0;transform:translateX(48px)}to{opacity:1;transform:none}}
@keyframes obBack{from{opacity:0;transform:translateX(-48px)}to{opacity:1;transform:none}}
@keyframes obOut{to{opacity:0;transform:translateX(-48px)}}
@keyframes obOutBack{to{opacity:0;transform:translateX(48px)}}
@keyframes obFade{from{opacity:0}to{opacity:1}}
@keyframes obGlyph{from{opacity:0;transform:scale(.55)}to{opacity:1;transform:none}}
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
.src{flex:none;width:30px;height:30px;border-radius:7px;display:grid;place-items:center;background:#fff;box-shadow:0 0 0 .5px rgba(0,0,0,.14)}
.src svg{width:18px;height:18px;display:block}.src.apple{color:#000}.src.ha{color:#18BCF2}.src.none{background:var(--fill);box-shadow:none;color:var(--ink2)}.src.none .sym{width:18px;height:18px}
.row.cal{min-height:58px;--inset:58px}
.row.cal .txt span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row.cal .ck{flex:none;width:22px;height:22px;color:var(--blue);opacity:0;-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat;background:currentColor;--m:url(${SF('checkmark')})}
.row.cal.on .ck{opacity:1}
.row.cal[aria-disabled=true]{opacity:.45}
.grp-h.acc{display:flex;align-items:center;gap:6px;text-transform:none;letter-spacing:0;font-size:13px}
.grp-h.acc b{font-weight:600;text-transform:uppercase;letter-spacing:.02em}
.row .txt span.who-cal{display:flex;align-items:center;gap:6px;min-width:0}.row .txt .who-cal span.src{display:grid;margin-top:0;font-size:0}/* la règle des sous-titres (gris clair en sombre) recolorait le logo : pomme blanche sur carré blanc (16 déc. 2026) */.row .txt .who-cal span.src.apple{color:#000}.row .txt .who-cal span.src.ha{color:#18BCF2}.row .txt .who-cal span.src.none{color:var(--ink2)}.who-cal .src{width:20px;height:20px;border-radius:5px}.who-cal .src svg{width:12px;height:12px}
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
.note{display:flex;gap:8px;align-items:flex-start;justify-content:center;max-width:420px;white-space:nowrap;font-size:13px;line-height:18px;color:var(--ink2);text-align:left}
.note .sym{width:14px;height:16px;margin-top:1px;--m:url(${SF('lock_fill')})}
@media (max-width:340px){.note{white-space:normal}}
.looks{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:30px}
.look{display:flex;flex-direction:column;align-items:center;gap:12px}
.look b{font-size:15px;font-weight:600}
.radio{width:24px;height:24px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--ink3);display:grid;place-items:center}
.look.on .radio{background:var(--blue);box-shadow:none}
.look.on .radio::after{content:"";width:12px;height:12px;background:#fff;-webkit-mask:url(${SF('checkmark')}) center/contain no-repeat;mask:url(${SF('checkmark')}) center/contain no-repeat}
/* Étape Apparence (15 déc. 2026, 3e version). L'utilisateur : « c'est pas représentatif du style Apple ou du style Skylight […]
   pas juste une capture d'écran d'une vue ». Chaque carte est donc l'emblème de son style, son « bonjour » :
   - Apple : le « bonjour » écrit à la main sur les couleurs vives et floues de l'accueil d'iOS, derrière une plaque de verre
     (flou, reflets sur les bords) : la matière d'Apple, rien d'autre ;
   - Skylight : fond papier crème, pastilles de couleur pleines, « Bonjour » en grandes lettres à empattements.
   Pas de logo de marque : ils ne peuvent pas figurer dans une application publiée par un tiers. */
.emb{width:100%;aspect-ratio:4/3;border-radius:22px;position:relative;overflow:hidden;container-type:inline-size;isolation:isolate;
  box-shadow:0 0 0 .5px var(--sep),0 10px 26px rgba(0,0,0,.12);transition:box-shadow .2s}
.look.on .emb{box-shadow:0 0 0 3px var(--blue),0 10px 26px rgba(0,0,0,.14)}
.emb.ap{background:#F7D6E4}
.emb.ap .bl{position:absolute;border-radius:50%;filter:blur(9cqw)}
.emb.ap .b1{width:92%;height:62%;left:4%;top:18%;background:#E0367E;animation:eb1 7s ease-in-out infinite alternate}
.emb.ap .b2{width:52%;height:62%;right:-14%;top:-16%;background:#8A5CFF;opacity:.85;animation:eb2 8s ease-in-out infinite alternate}
.emb.ap .b3{width:46%;height:58%;left:-10%;bottom:-18%;background:#FF9FC8;opacity:.8;animation:eb3 9s ease-in-out infinite alternate}
@keyframes eb1{to{transform:translate(4%,-5%) scale(1.06) rotate(10deg)}}@keyframes eb2{to{transform:translate(-8%,8%) scale(.92)}}@keyframes eb3{to{transform:translate(8%,-6%) scale(1.08)}}
.emb.ap .gp{position:absolute;left:10%;right:10%;top:23%;bottom:23%;border-radius:8cqw;background:rgba(255,255,255,.14);
  -webkit-backdrop-filter:blur(2.4cqw) saturate(180%);backdrop-filter:blur(2.4cqw) saturate(180%);
  box-shadow:inset 0 1.5px 0 rgba(255,255,255,.95),inset 0 0 0 1px rgba(255,255,255,.5),inset 0 -1px 0 rgba(255,255,255,.3),inset 0 0 6cqw rgba(255,255,255,.16),0 4cqw 9cqw rgba(110,20,70,.22);
  display:grid;place-items:center}
.emb.ap svg{width:82%;overflow:visible;filter:drop-shadow(0 .4cqw 1.6cqw rgba(0,0,0,.14))}
.emb.ap .hw{fill:none;stroke:#fff;stroke-width:14.6;stroke-linecap:round;stroke-linejoin:round}.emb.ap .hd{fill:#fff}
.emb.sk{background:linear-gradient(180deg,#FBF9F5,#F4EFE7);display:flex;flex-direction:column;align-items:center;justify-content:center;
  box-shadow:inset 0 0 0 1px rgba(60,40,20,.07),0 0 0 .5px var(--sep),0 10px 26px rgba(0,0,0,.1)}
.look.on .emb.sk{box-shadow:inset 0 0 0 1px rgba(60,40,20,.07),0 0 0 3px var(--blue),0 10px 26px rgba(0,0,0,.12)}
.emb.sk .dots{display:flex;gap:2.6cqw;margin-bottom:4.4cqw}
.emb.sk .dots i{width:5.2cqw;height:5.2cqw;border-radius:50%;background:var(--c)}
.emb.sk b{font-family:Literata,"Iowan Old Style",Georgia,"Times New Roman",serif;font-weight:600;font-size:17cqw;line-height:1;letter-spacing:-.02em;color:#1F2328}
.emb.sk small{font-family:Figtree,system-ui,-apple-system,sans-serif;font-size:4.8cqw;color:#8A8F9C;margin-top:3cqw}
@media(prefers-reduced-motion:reduce){.emb.ap .bl{animation:none}}
@media(prefers-reduced-transparency:reduce){.emb.ap .gp{-webkit-backdrop-filter:none;backdrop-filter:none;background:rgba(255,255,255,.35)}}
.reassure{display:flex;gap:10px;align-items:flex-start;margin:26px auto 0;max-width:520px;padding:12px 14px;border-radius:14px;background:var(--card);font-size:14px;line-height:19px;color:var(--ink2);text-align:left}
.reassure .sym{width:24px;height:24px;color:var(--blue);margin-top:-1px}
.reassure b{color:var(--ink);font-weight:600}
.know{text-align:left}
.veil{padding:14px 16px 12px;text-align:left}.vtx{margin:0;font-size:15px;line-height:20px;color:var(--ink)}
.walls{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0 4px}

.vprev{margin:22px auto 26px!important;max-width:100%}
@media(min-width:601px){.vprev.vprev{width:min(100%,420px);padding:18px}}
@container(min-width:601px) and (max-height:900px){.vprev.vprev{width:min(100%,360px);margin:16px auto 20px!important}}
.wall{all:unset;cursor:pointer;display:grid;justify-items:center;gap:6px;-webkit-tap-highlight-color:transparent}
.ws{width:58px;height:58px;border-radius:14px;display:grid;place-items:center;box-shadow:inset 0 0 0 .5px rgba(0,0,0,.12);transition:box-shadow .2s}
.ws .sym{width:22px;height:22px;color:var(--ck,#fff);opacity:0;transform:scale(.6);transition:opacity .2s,transform .25s cubic-bezier(.3,1.5,.5,1)}
.wall.on .ws{box-shadow:0 0 0 2.5px var(--card),0 0 0 5px var(--blue)}.wall.on .ws .sym{opacity:1;transform:none}
.wall:focus-visible .ws{outline:3px solid var(--blue);outline-offset:4px}
.wn{font-size:13px;color:var(--ink2)}.wall.on .wn{color:var(--ink);font-weight:600}
.vnote{margin:12px 0 0;font-size:13px;line-height:18px;color:var(--ink2)}
.vprev{position:relative;display:flex;align-items:center;gap:16px;aspect-ratio:16/10;margin:4px 0 22px;padding:22px;border-radius:22px;color:#fff;overflow:hidden;box-shadow:0 0 0 6px #1C1C1E,0 18px 40px rgba(0,0,0,.22);transition:background .35s ease}
.vprev{container-type:inline-size;width:100%;box-sizing:border-box}
.vl{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}
.vc{font-size:clamp(32px,15cqi,72px);font-weight:700;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.vprev.sk .vc{font-family:var(--skylight-serif,Literata,Georgia,serif);font-weight:600;letter-spacing:-.01em}
.vd{font-size:14px;font-weight:600;opacity:.85;text-transform:capitalize}
.vdots{display:flex;gap:5px;margin-top:6px}.vdots i{width:10px;height:10px;border-radius:50%;background:var(--c);box-shadow:0 0 0 1.5px rgba(255,255,255,.7)}
.vr{flex:0 0 38%;display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:16px;background:rgba(255,255,255,.16);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.vprev.sk{color:var(--ink);box-shadow:0 0 0 6px #FFFDF8,0 0 0 7px rgba(0,0,0,.08),0 18px 40px rgba(60,40,20,.16)}
.vprev.sk .vd{opacity:1;color:var(--ink2)}
.vt{flex:0 0 46%;display:grid;grid-template-columns:1fr 1fr;gap:6px}
.vprev.sk .vr,.vs{background:#FFFDF8;color:#1F2328;border-radius:12px;padding:8px 9px;box-shadow:0 4px 12px rgba(60,40,20,.10);-webkit-backdrop-filter:none;backdrop-filter:none}
.vprev.sk .vr{grid-column:span 2;gap:5px}
.vs{display:flex;flex-direction:column;gap:4px}.vs small,.vprev.sk .vr small{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#8A8F9C;opacity:1}
.vs b{font-size:18px;line-height:1}
.vpies{display:flex;gap:3px}.vpies i{width:14px;height:14px;border-radius:50%;background:conic-gradient(var(--c) calc(var(--p) * 1%),#EFE9DF 0)}
.vprev.sk .vev i{height:16px}
.vr small{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;opacity:.8}
.vev{display:flex;align-items:center;gap:7px}.vev i{width:4px;height:22px;border-radius:2px;background:var(--c)}.vev em{display:block;height:9px;border-radius:5px;background:currentColor;opacity:.35}
/* Changement de couleur en fondu : un dégradé ne s'anime pas, donc le nouveau fond arrive par-dessus, en fondu,
   puis devient le fond de l'aperçu (16 déc. 2026 : « dans la transition entre chaque couleur y a un souci »). */
.vfade{position:absolute;inset:0;border-radius:inherit;opacity:0;transition:opacity .45s ease;pointer-events:none}
.vprev>:not(.vfade){position:relative;z-index:1}
.vprev.sk :not(.vfade){transition:color .45s ease}
@media (prefers-reduced-motion:reduce){.vprev,.vprev *{transition:none!important}}
.know .row.tall{align-items:flex-start;padding-top:11px;padding-bottom:11px}.know .txt b{white-space:normal}.know .txt span{white-space:normal;line-height:18px;margin-top:2px}
.kic{margin-top:2px;width:30px;height:30px;border-radius:8px;display:grid;place-items:center;color:#fff;flex:0 0 auto;margin-right:12px}.kic .sym{width:23px;height:23px}
.look .d2{font-size:13px;line-height:17px;color:var(--ink2);text-align:center;max-width:300px;margin-top:-6px}
@media(max-width:560px){.looks{gap:12px}.looks .emb{border-radius:18px}.look .d2{font-size:12px;line-height:16px}}
@media(min-width:700px){.looks{width:min(880px,calc(100vw - 80px));margin-left:50%;transform:translateX(-50%);gap:28px}}
/* Tablette à l'horizontale (16 déc. 2026, « l'écran est coupé et slidable vers le bas ») : les cartes prennent la
   hauteur qui reste une fois le titre, les textes et le bouton placés, pour que l'étape tienne sans défiler. */
/* Les tailles d'écran se lisent sur la zone utile de l'accueil guidé (sans la barre de boutons d'Android ni la
   barre d'accueil de l'iPhone), pas sur la fenêtre entière (19 déc. 2026, tablette : bouton par-dessus la liste). */
.ob{container-type:size}
@container(min-width:700px) and (max-height:1000px){
  .ob-hero .glyph{width:48px;height:48px}.ob-hero{padding-top:4px}.foot{padding-top:22px}.ob-hero .sub{max-width:600px}
  .looks{margin-top:22px}.looks .emb{max-width:max(200px,calc((100cqh - 546px) * 4 / 3))}
  .looks~.reassure{margin-top:18px}.looks~.foot{padding-top:22px}
}
@container(min-width:700px) and (max-height:700px){
  /* Tablette Android à l'horizontale (18 déc. 2026, 1024 × 552 avec la barre de boutons) : l'accueil tient
     sur l'écran, sans défiler, la liste restant sur une colonne comme sur iPhone. */
  .ob-top{height:68px}
  .ob-page{max-width:660px}
  .ob-icon{width:56px;height:56px}
  h1{font-size:28px;line-height:34px;margin-top:10px}
  .ob-hero h1 br{display:none}
  .ob-hero .sub{margin-top:4px}
  .feats{max-width:600px;gap:14px;margin-top:18px}
  .feat .ic{width:36px;height:36px;flex-basis:36px;border-radius:9px}
  .feat b{font-size:16px;line-height:20px}
  .feat span{font-size:14px;line-height:18px}
  .foot{padding-top:16px}
  .looks .emb{max-width:max(120px,calc((100cqh - 502px) * 4 / 3))}
}
/* Toutes tailles d'écran (18 déc. 2026, « ça doit s'adapter à toute taille d'écran ») :
   1. le bouton du bas reste toujours visible ; si l'étape est trop longue, seul le contenu défile dessous ;
   2. les écrans peu hauts se resserrent, quelle que soit leur largeur ;
   3. les écrans plus larges que hauts mettent Calendriers et Écran de veille sur deux colonnes. */
.ob .ob-page{padding-bottom:0}
.ob .foot{position:sticky;bottom:0;z-index:1;margin-left:-20px;margin-right:-20px;padding-left:20px;padding-right:20px;padding-bottom:28px;
  background:linear-gradient(to bottom,color-mix(in srgb,var(--bg) 0%,transparent),var(--bg) 18px)}
.wsp{display:none}
/* Page de bienvenue, sur tous les écrans : la même petite marge (28 px) au-dessus du logo et sous la phrase du bas.
   La place libre va d'abord autour de la liste (jusqu'à 96 px de chaque côté), puis, sur les grands écrans,
   le tout se centre. Le texte garde sa taille ; un peu d'air entre les fonctionnalités quand il y a la place. */
.ob:has(.ob-icon) .ob-top{display:none}
.ob-page:has(.ob-icon){justify-content:center;padding-top:28px}
.ob-page:has(.ob-icon) .ob-hero{padding-top:0}
.ob-page:has(.ob-icon) .wsp{display:block;flex:1 1 0;min-height:18px;max-height:96px}
.ob-page:has(.ob-icon) .feats{margin:0 auto;gap:clamp(14px,calc((100cqh - 420px) / 10),22px)}
.ob .ob-page:has(.ob-icon) .foot{margin-top:0;padding-top:0;padding-bottom:28px}
.cols{display:block}.c2only{display:none}
/* « Tout est prêt » (18 déc. 2026) : rien à faire en haut (ni retour ni étapes), la barre s'efface et la page se
   centre ; sur un écran plus large que haut, le récapitulatif à gauche et « Bon à savoir » à droite. */
.ob:has(.done-mark) .ob-top{display:none}
.ob-page:has(.done-mark){justify-content:center;padding-top:28px}
.ob-hero.fin-h{padding-top:12px}
.ob-page:has(.done-mark) .cols.fin{margin:auto 0}
.ob .ob-page:has(.done-mark) .foot{margin-top:0}
/* Une icône en tête de chaque étape (18 déc. 2026) : elle rapetisse avec la hauteur de l'écran au lieu de
   disparaître, et ne s'efface que sur un téléphone tenu à l'horizontale. */
@container (max-height:760px){.ob-hero .glyph{width:40px;height:40px}.ob-hero{padding-top:2px}}
@container (max-height:680px){.ob-hero .glyph{width:32px;height:32px}}
@container (max-height:620px){.ob .ob-hero{padding-top:0}.ob-hero .glyph{width:28px;height:28px}.ob-hero .glyph+h1{margin-top:2px}}
@container (max-height:540px){.ob-hero .glyph{display:none}}
@media (max-height:700px){
  h1{font-size:28px;line-height:34px;margin-top:6px}
  .ob-hero .sub{font-size:15px;line-height:20px;margin-top:4px}
  .grp{margin-top:20px}.grp-h{margin:22px 16px -14px}
  .row.tall{min-height:54px}
  .ob .foot{padding-top:16px;padding-bottom:20px}
}
@container (max-height:700px){
  h1{font-size:28px;line-height:34px;margin-top:6px}
  .ob-hero .sub{font-size:15px;line-height:20px;margin-top:4px}
  .grp{margin-top:20px}.grp-h{margin:22px 16px -14px}
  .row.tall{min-height:54px}
  .ob .foot{padding-top:16px;padding-bottom:20px}
}
@container (min-width:800px) and (max-height:860px){
  .ob-page:has(.cols){max-width:940px}
  .ob-page:has(.cols) .ob-hero .sub{max-width:720px}
  .cols{display:grid;grid-template-columns:1fr 1fr;gap:36px;align-items:start}
  .c2only{display:block}
  .cols.v{grid-template-columns:1.1fr 1fr;align-items:center}
  .cols.fin{grid-template-columns:1fr 1.15fr;align-items:center}
  .cols.fin .ob-hero.fin-h{padding-top:0}
  .cols.fin .grp-h{margin-top:0}
  .cols.v .vprev.vprev{width:100%;margin:18px 0 0!important}
}
.done-mark{width:88px;height:88px;border-radius:50%;background:var(--green);display:grid;place-items:center;color:#fff;animation:pop .5s cubic-bezier(.3,1.5,.5,1) both}
.done-mark .sym{width:42px;height:42px;--m:url(${SF('checkmark')})}
@keyframes pop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}
.faces{display:flex;justify-content:center;margin-top:22px}
.faces .av{margin-left:-10px;box-shadow:0 0 0 3px var(--bg)}
.faces .av:first-child{margin-left:0}

/* ---------- fiches (personne, compte) ---------- */
.sh-wrap{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:24px 24px calc(24px + env(safe-area-inset-bottom,0px))}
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
.av.emo{background:color-mix(in srgb,var(--c) 24%,#fff);line-height:1}
.av.ph{overflow:hidden;background:var(--fill)}.av.ph img{width:100%;height:100%;object-fit:cover;display:block}
@media(prefers-color-scheme:dark){.fr:not(.light) .av.emo{background:color-mix(in srgb,var(--c) 34%,#1C1C1E)}}
.pics{display:grid;grid-template-columns:repeat(auto-fill,minmax(48px,1fr));gap:12px 6px;padding:16px}
.pic{justify-self:center;width:48px;height:48px;border-radius:50%;position:relative;display:grid;place-items:center}
.pic .av{pointer-events:none}
.pic.on::before{content:"";position:absolute;inset:-4px;border-radius:50%;box-shadow:0 0 0 2.5px var(--blue)}
.pic.up{background:var(--fill);color:var(--blue)}.pic.up .sym{width:28px;height:28px}
.pic.up input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
.row.danger{color:var(--red);justify-content:center;font-size:17px}
.help{font-size:13px;line-height:18px;color:var(--ink2);margin:8px 16px 0}
.help b{color:var(--ink);font-weight:600}
@media(max-width:600px){
  .sh-wrap{align-items:flex-end;padding:0}
  .sh{width:100%;border-radius:22px 22px 0 0;max-height:calc(100% - 40px);animation-name:shUp;padding-bottom:calc(22px + env(safe-area-inset-bottom,0px))}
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
/* Avatars proposés : les mêmes que dans la fiche Profils (deux styles), au même format « :🦊 », pour que la personne
   retrouve ensuite son avatar partout. `face` vide = l'initiale du prénom ; sinon un avatar « :emoji » ou une photo. */
const AVEMO = ['🦊', '🐰', '🐼', '🦄', '🐶', '🐱', '🐸', '🐨', '🦁', '🐵', '🐯', '🐷', '🐻', '🐧', '🐙', '🦋', '🐢', '🐳'];
function avatar(name, color, size, face) {
  const box = `--c:${esc(color)};width:${size}px;height:${size}px`;
  if (face && face.charAt(0) === ':') return `<span class="av emo" style="${box};font-size:${Math.round(size * 0.6)}px">${esc(face.slice(1))}</span>`;
  if (face) return `<span class="av ph" style="${box}"><img src="${esc(face)}" alt=""></span>`;
  const ini = (String(name || '?').trim()[0] || '?').toUpperCase();
  return `<span class="av" style="${box};font-size:${Math.round(size * 0.42)}px">${esc(ini)}</span>`;
}
/* Fin de l'accueil guidé : seulement ce qu'il est utile de savoir tout de suite (l'utilisateur : « les réglages, c'est le
   truc pas fun par excellence […] un compromis sur les fonctionnalités utiles »). Le reste se découvre dans Réglages. */
const KNOW = [
  ['paintbrush_fill', '#AF52DE', 'Style de l’application', 'Skylight ou Apple : changez quand vous voulez, rien n’est perdu.'],
  ['display', '#007AFF', 'Plein écran', 'Activé : la barre de Home Assistant est masquée, comme sur une tablette au mur.'],
  ['person_2_fill', '#8E8E93', 'Profils', 'Prénom, avatar, couleur et calendrier de chacun.'],
  ['sparkles', '#34C759', 'Revoir les tutoriels', 'Les fiches d’aide de chaque écran réapparaissent.'],
];
/* Couleurs de l'écran de veille : les mêmes que dans l'app (HVW de la veille Apple, palette claire h du « bonjour »).
   bg = fond du bonjour Skylight, tout en douceur. */
export const WALLS = {
  fuchsia: { n: 'Fuchsia', g: ['#3A1462', '#962266'], s: '#C9559C', h: ['#F7D6E4', '#E0367E', '#8A5CFF', '#FF9FC8'], bg: '#FBEFF4' },
  indigo: { n: 'Indigo', g: ['#0F1247', '#2F36A8'], s: '#5E66E0', h: ['#DCE0FF', '#4B52E0', '#2FA4FF', '#B58CFF'], bg: '#F0F1FC' },
  lagon: { n: 'Lagon', g: ['#032F2D', '#0F625D'], s: '#2E9C8E', h: ['#D5F3EE', '#12968A', '#3FB7E8', '#F2D46B'], bg: '#ECF7F4' },
  orange: { n: 'Orange', g: ['#5E1C01', '#A44606'], s: '#D46E16', h: ['#F8E3CB', '#FF3B1F', '#FFB000', '#FF2D7A'], bg: '#FDF2E7' },
};
/* Fonds de la veille du style Skylight : mêmes clés, mais des aplats pastel « papier » (repris de skylight-veille.js) */
const SKY_WALLS = {
  fuchsia: { n: 'Rose', bg: ['#FDF0F1', '#F5D3DA'], ink: '#3D1F29', ink2: '#8A5A68', blob: '#F2B3C2' },
  indigo: { n: 'Nuit', bg: ['#2A3654', '#18213A'], ink: '#FBF7F0', ink2: '#B9C1D6', blob: '#3E4D74' },
  lagon: { n: 'Sauge', bg: ['#F1F6F0', '#D3E4D7'], ink: '#1F3A2C', ink2: '#5E7A69', blob: '#B7D5C0' },
  orange: { n: 'Abricot', bg: ['#FFF4E8', '#FAD9BC'], ink: '#4A2A12', ink2: '#946A4A', blob: '#F6C49A' },
};
const skyBg = (w) => `radial-gradient(circle at 78% 18%,${w.blob} 0,transparent 55%),linear-gradient(160deg,${w.bg[0]},${w.bg[1]})`;
/* Nouveau fond posé en fondu au-dessus de l'ancien ; touches rapides : chaque fond s'empile, le dernier arrivé fait le ménage. */
const fadeBg = (pv, bg) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { pv.querySelectorAll('.vfade').forEach((x) => x.remove()); pv.style.background = bg; return; }
  const f = document.createElement('span'); f.className = 'vfade'; f.style.background = bg;
  const last = pv.querySelectorAll('.vfade'); (last.length ? last[last.length - 1] : null) ? last[last.length - 1].after(f) : pv.prepend(f);
  void f.offsetWidth; f.style.opacity = '1';
  const done = () => { if (!f.isConnected) return; const all = pv.querySelectorAll('.vfade'); if (all[all.length - 1] !== f) return; pv.style.background = bg; all.forEach((x) => x.remove()); };
  f.addEventListener('transitionend', done, { once: true }); setTimeout(done, 700);
};
const wallBg = (w) => `radial-gradient(circle at 75% 22%,${w.s} 0,transparent 58%),linear-gradient(135deg,${w.g[1]},${w.g[0]})`;
const DEV_KEY = 'shf-apple-device';
function deviceWall() {
  try { const w = (JSON.parse(localStorage.getItem(DEV_KEY) || '{}').set || {}).wall; return WALLS[w] ? w : 'fuchsia'; } catch (e) { return 'fuchsia'; }
}
function setDeviceWall(w) {
  try { const d = JSON.parse(localStorage.getItem(DEV_KEY) || '{}'); d.set = d.set || {}; d.set.wall = w; localStorage.setItem(DEV_KEY, JSON.stringify(d)); } catch (e) { /* plein */ }
}
function feats(list) {
  return `<div class="feats">${list.map(([icon, color, title, text]) => `<div class="feat"><span class="ic" style="background:${color}">${sym(icon)}</span><div><b>${esc(title)}</b><span>${esc(text)}</span></div></div>`).join('')}</div>`;
}

/* =====================================================================
 * Installation
 * ===================================================================== */

export function mountOnboarding(root, ctx) {
  ensureFont();
  const rs = Number(ctx.reset) || 0;
  const st = loadDraft(rs) || { step: 0, family: '', people: [], look: 'apple' };
  if (!WALLS[st.wall]) st.wall = deviceWall();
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
  /* Source et compte de chaque calendrier (iCloud, Google, Home Assistant), lus une fois dans Home Assistant,
     pour ranger la liste par compte au lieu d'une suite de noms sans origine. */
  let calMeta = null;
  const loadCalMeta = () => {
    if (calMeta || !ctx.hass() || !ctx.hass().callWS) return;
    calMeta = {};
    const h = ctx.hass();
    Promise.all([h.callWS({ type: 'config/entity_registry/list' }).catch(() => []), h.callWS({ type: 'config_entries/get' }).catch(() => [])])
      .then(([ents, entries]) => {
        const title = {};
        (entries || []).forEach((e) => { title[e.entry_id] = e.title || ''; });
        (ents || []).forEach((e) => { if (e.entity_id && e.entity_id.indexOf('calendar.') === 0) calMeta[e.entity_id] = { p: e.platform || '', acc: title[e.config_entry_id] || '' }; });
        if (st.step === 3) paint();
      });
  };
  const calGroup = (id) => {
    const m = (calMeta && calMeta[id]) || {};
    const p = m.p || '';
    if (p.indexOf('google') !== -1) return { o: 1, label: 'Google Agenda' + (m.acc ? ' · ' + m.acc : '') };
    if (p === 'caldav') return { o: 0, label: 'iCloud' + (m.acc ? ' · ' + m.acc : '') };
    if (p === 'local_calendar') return { o: 2, label: 'Home Assistant' };
    return { o: 3, label: p ? p : 'Calendriers de Home Assistant' };
  };
  /* Prochain rendez-vous d'un calendrier (Home Assistant le donne avec le calendrier) : c'est ce
     qui permet de reconnaître « Domicile » ou « Calendrier » parmi des noms qui se ressemblent. */
  const nextEv = (id) => {
    const h = ctx.hass(); const s = h && h.states && h.states[id]; const a = (s && s.attributes) || {};
    if (!a.message || !a.start_time) return 'Aucun rendez-vous à venir';
    const d = new Date(String(a.start_time).replace(' ', 'T'));
    if (isNaN(d)) return 'Prochain : ' + a.message;
    const j = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
    return 'Prochain : ' + a.message + ' · ' + j + (a.all_day ? '' : ', ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
  };
  const srcOf = (id) => { const p = ((calMeta && calMeta[id]) || {}).p || ''; return p.indexOf('google') !== -1 ? 'google' : p === 'caldav' ? 'apple' : 'ha'; };
  const tile = (k) => `<span class="src ${k}">${LOGO[k] || ''}</span>`;
  const save = () => { try { localStorage.setItem(OB_KEY, JSON.stringify({ rs, step: st.step, family: st.family, people: st.people, look: st.look, wall: st.wall, at: Date.now() })); } catch (e) { /* ignore */ } };
  let turn = 'first'; // « first » à l'ouverture, « step » à un changement d'étape, rien pour un simple rafraîchissement
  // Un double toucher sur « Continuer » ne saute pas d'étape : un seul changement par demi-seconde.
  const go = (n) => { const t = Date.now(); if (t - (go.at || 0) < 450) return; go.at = t; dir = n < st.step ? 'back' : 'fwd'; st.step = n; st.err = null; save(); turn = 'step'; paint(); };
  const top = (n) => `<div class="ob-top"><button class="ob-back" data-back aria-label="Retour" ${n === 0 || n === 6 ? 'hidden' : ''}>${sym('chevron_left')}</button>
    ${n > 0 && n < 6 ? `<div class="ob-prog"><b>Étape ${n} sur 5</b><div class="ob-bar ${dir === 'fwd' && turn === 'step' ? 'fwd' : ''}" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => `<i class="${i < n ? 'done' : i === n ? 'cur' : ''}"></i>`).join('')}</div></div>` : ''}</div>`;

  function paint() {
    const n = st.step;
    let html = '';
    if (n === 0) {
      html = `<div class="ob-hero"><img class="ob-icon" src="${BASE}apple/assets/icon/icon-512.png" alt="">
        <h1>Bienvenue dans <br>Skylight Hub Family</h1>
        <p class="sub">L'organisation de toute la famille, sur un seul écran.</p></div>
        <i class="wsp" aria-hidden="true"></i>${feats([
          ['calendar', '#FF3B30', 'Le calendrier de chacun', 'Les rendez-vous de toute la famille, depuis Apple, Google ou Home Assistant.'],
          ['checkmark_circle_fill', '#34C759', 'Tâches et routines', 'Le matin, le soir, les corvées : chacun voit ce qu’il a à faire.'],
          ['star_fill', '#FF9500', 'Des étoiles à gagner', 'Chaque tâche cochée rapporte des étoiles, à échanger contre des récompenses.'],
          ['fork_knife', '#5856D6', 'Les repas de la semaine', 'Le midi et le soir, prévus à l’avance pour tout le monde.'],
        ])}<i class="wsp" aria-hidden="true"></i>
        <div class="foot"><button class="btn" data-next>Continuer</button>
          <div class="note">${sym('lock_fill')}<span>Vos données restent dans votre Home Assistant.</span></div></div>`;
    } else if (n === 1) {
      html = `<div class="ob-hero">${sym('house_fill', 'glyph')}<h1>Votre famille</h1>
        <p class="sub">Ce nom s'affiche en haut de l'application.</p></div>
        <div class="grp"><label class="row static"><span class="lab">Nom</span><input id="fam" maxlength="40" placeholder="Famille Martin" autocomplete="off" value="${esc(st.family)}"></label></div>
        <p class="grp-f">Par exemple « Famille Martin » ou « Chez nous ».</p>
        <div class="foot"><button class="btn" data-next>Continuer</button></div>`;
    } else if (n === 2) {
      const rows = st.people.map((p, i) => `<button class="row tall" data-person="${i}">${avatar(p.name, p.color, 40, p.face)}<span class="txt"><b>${esc(p.name)}</b><span>${esc(colorName(p.color))}</span></span>${sym('chevron_right', 'chev')}</button>`).join('');
      html = `<div class="ob-hero">${sym('person_2_fill', 'glyph')}<h1>Qui vit ici ?</h1>
        <p class="sub">Ajoutez chaque membre du foyer. Chacun aura sa couleur, ses tâches et ses étoiles.</p></div>
        <div class="grp">${rows}<button class="row add" data-add>${sym('plus_circle_fill')}Ajouter une personne</button></div>
        <p class="grp-f">Vous pourrez en ajouter ou en modifier plus tard dans les Réglages.</p>
        <div class="foot"><button class="btn" data-next ${st.people.length ? '' : 'disabled'}>Continuer</button></div>`;
    } else if (n === 3) {
      loadCalMeta();
      const cals = calendars();
      const taken = (id, i) => st.people.some((p, j) => j !== i && p.cal === id);
      const label = (p) => {
        if (p.cal === '__new') return 'Nouveau calendrier';
        if (!p.cal) return 'Aucun';
        const c = cals.find((x) => x.id === p.cal);
        return c ? c.name : 'Aucun';
      };
      const rows = st.people.map((p, i) => {
        const c = cals.find((x) => x.id === p.cal);
        const sub = p.cal === '__new' ? `<span class="who-cal">${tile('ha')}Nouveau calendrier « ${esc(p.name)} »</span>`
          : c ? `<span class="who-cal">${tile(srcOf(c.id))}${esc(calGroup(c.id).label.split(' · ')[0])} · ${esc(c.name)}</span>`
          : 'Pas encore choisi — touchez pour choisir';
        return `<button class="row tall" data-pcal="${i}">${avatar(p.name, p.color, 40, p.face)}<span class="txt"><b>${esc(p.name)}</b><span>${sub}</span></span>${sym('chevron_right', 'chev')}</button>`;
      }).join('');
      html = `<div class="ob-hero">${sym('calendar', 'glyph')}<h1>Calendriers</h1>
        <p class="sub">Touchez chaque personne et choisissez le calendrier où sont ses rendez-vous, celui de son iPhone ou de Google. Ses rendez-vous s'afficheront dans l'application, à sa couleur.</p></div>
        <div class="cols"><div class="col"><div class="grp-h c2only">Calendrier de chacun</div>
        <div class="grp">${rows}</div>
        <p class="grp-f">Pas de calendrier pour quelqu'un (un enfant par exemple) ? Choisissez « Créer un calendrier » ou « Aucun ». Vous pourrez changer plus tard dans les Réglages.</p></div>
        <div class="col"><div class="grp-h">Ajouter un compte</div>
        <div class="grp">
          <button class="row tall" data-acct="apple">${tile('apple')}<span class="txt"><b>Calendrier Apple</b><span>iCloud · environ 2 minutes</span></span>${sym('chevron_right', 'chev')}</button>
          <button class="row tall" data-acct="google">${tile('google')}<span class="txt"><b>Google Agenda</b><span>Se fait dans Home Assistant</span></span>${sym('chevron_right', 'chev')}</button>
        </div>
        <p class="grp-f">Une fois le compte ajouté, ses calendriers se choisissent en touchant une personne.</p></div></div>
        <div class="foot"><button class="btn" data-next>Continuer</button></div>`;
    } else if (n === 4) {
      const dots = (st.people.length ? st.people.map((p) => p.color) : ['#F66951', '#F5B93E', '#4CAF7A', '#4677A8']).slice(0, 6);
      const fam = (st.family || '').trim();
      const emb = (cls) => cls === 'apple'
        ? `<div class="emb ap" aria-hidden="true"><i class="bl b1"></i><i class="bl b2"></i><i class="bl b3"></i><div class="gp"><svg viewBox="0 0 638 200"><path class="hw" d="${BONJOUR.d}"/><circle class="hd" cx="${BONJOUR.dot[0]}" cy="${BONJOUR.dot[1]}" r="${BONJOUR.dot[2]}"/></svg></div></div>`
        : `<div class="emb sk" aria-hidden="true"><span class="dots">${dots.map((c) => `<i style="--c:${esc(c)}"></i>`).join('')}</span><b>Bonjour</b>${fam ? `<small>${esc(fam)}</small>` : ''}</div>`;
      html = `<div class="ob-hero">${sym('paintbrush_fill', 'glyph')}<h1>Apparence</h1>
        <p class="sub">Choisissez le style de l'application.</p></div>
        <div class="looks" role="radiogroup">
          <button class="look ${st.look === 'apple' ? 'on' : ''}" data-look="apple" role="radio" aria-checked="${st.look === 'apple'}">${emb('apple')}<b>Apple</b><span class="d2">La matière d’iOS 26 : du verre translucide, du flou et des reflets.</span><span class="radio"></span></button>
          <button class="look ${st.look === 'skylight' ? 'on' : ''}" data-look="skylight" role="radio" aria-checked="${st.look === 'skylight'}">${emb('sky')}<b>Skylight</b><span class="d2">Des couleurs pleines et douces, des titres à empattements, un esprit papier.</span><span class="radio"></span></button>
        </div>
        <div class="reassure">${sym('arrow_counterclockwise')}<span>Changeable dans Réglages : vos tâches, repas et rendez-vous restent les mêmes.</span></div>
        <div class="foot"><button class="btn" data-next>Continuer</button></div>`;
    } else if (n === 5) {
      /* Écran de veille : une étape à part (l'utilisateur : « si on rajoute aussi l'écran de veille, ça va commencer à
         être beaucoup pour une seule étape »). L'aperçu suit le style choisi juste avant. */
      const sky = st.look === 'skylight', TW = sky ? SKY_WALLS : WALLS, bgOf = sky ? skyBg : wallBg;
      const w = TW[st.wall] || TW.fuchsia;
      const now = new Date();
      const hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      const day = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
      const cols = (st.people.length ? st.people.map((p) => p.color) : ['#F66951', '#4677A8']).slice(0, 5);
      html = `<div class="ob-hero vh">${sym('moon_stars_fill', 'glyph')}<h1>Écran de veille</h1>
        <p class="sub">La nuit, ou quand l’écran est au repos : l’heure, la météo et le programme du jour.</p></div>
        <div class="cols v"><div class="col">${sky ? `<div class="vprev sk" style="background:${skyBg(w)};--ink:${w.ink};--ink2:${w.ink2}" aria-hidden="true">
          <div class="vl"><b class="vc">${hm}</b><span class="vd">${esc(day)}</span><span class="vdots">${cols.map((c) => `<i style="--c:${esc(c)}"></i>`).join('')}</span></div>
          <div class="vt"><span class="vr"><small>À venir</small>${cols.slice(0, 2).map((c, i) => `<span class="vev" style="--c:${esc(c)}"><i></i><em style="width:${i ? 52 : 70}%"></em></span>`).join('')}</span>
            <span class="vs"><small>Tâches</small><span class="vpies">${cols.slice(0, 3).map((c, i) => `<i style="--c:${esc(c)};--p:${[100, 60, 30][i]}"></i>`).join('')}</span></span>
            <span class="vs"><small>Repas</small><b>🍝</b></span></div>
        </div>` : `<div class="vprev ap" style="background:${wallBg(w)}" aria-hidden="true">
          <div class="vl"><b class="vc">${hm}</b><span class="vd">${esc(day)}</span></div>
          <div class="vr"><small>À venir</small>${cols.slice(0, 2).map((c, i) => `<span class="vev" style="--c:${esc(c)}"><i></i><em style="width:${i ? 52 : 70}%"></em></span>`).join('')}</div>
        </div>`}</div>
        <div class="col"><div class="grp-h">Couleur</div>
        <div class="grp veil"><div class="walls" role="radiogroup" aria-label="Couleur de l’écran de veille">${Object.entries(TW).map(([k, x]) => `<button class="wall ${st.wall === k ? 'on' : ''}" role="radio" aria-checked="${st.wall === k}" data-wall="${k}"><span class="ws" style="background:${bgOf(x)};--ck:${sky ? x.ink : '#fff'}">${sym('checkmark')}</span><span class="wn">${esc(x.n)}</span></button>`).join('')}</div></div>
        <p class="grp-f">Cette couleur ne s’applique qu’à la veille. Horaires et photos : Réglages › Veille.</p></div></div>
        ${st.err ? `<p class="err">${esc(st.err)}</p>` : ''}
        <div class="foot"><button class="btn" data-install ${st.busy ? 'disabled' : ''}>${st.busy ? 'Préparation…' : 'Créer ma famille'}</button></div>`;
    } else {
      const fam = st.family || 'Ma famille';
      const ncal = st.people.filter((p) => p.cal).length;
      html = `<div class="cols fin"><div class="col"><div class="ob-hero fin-h"><div class="done-mark">${sym('checkmark')}</div>
        <h1>Tout est prêt</h1>
        <p class="sub">La première fois que vous ouvrirez un écran, il vous montrera l'essentiel.</p>
        <div class="faces">${st.people.slice(0, 6).map((p) => avatar(p.name, p.color, 52, p.face)).join('')}</div></div></div>
        <div class="col"><div class="grp-h">Bon à savoir · dans Réglages</div>
        <div class="grp know">${KNOW.map(([i, c, t, x]) => `<div class="row tall static"><span class="kic" style="background:${c}">${sym(i)}</span><span class="txt"><b>${esc(t)}</b><span>${esc(x)}</span></span></div>`).join('')}</div></div></div>
        <div class="foot"><button class="btn" data-enter>Commencer</button></div>`;
    }
    // Une simple mise à jour (calendriers arrivés de Home Assistant…) attend la fin du changement d'étape.
    if (!turn && ob.classList.contains('turning')) { clearTimeout(paint.d); paint.d = setTimeout(paint, 500); return; }
    const how = turn; turn = '';
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const old = how === 'step' && !still ? ob.querySelector('.ob-page') : null;
    let ghost = null;
    if (old) {
      const r = old.getBoundingClientRect(), o = ob.getBoundingClientRect();
      ghost = old.cloneNode(true);
      ghost.className = 'ob-page out' + (dir === 'back' ? ' back' : '');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.cssText = `top:${r.top - o.top}px;left:${r.left - o.left}px;width:${r.width}px;height:${r.height}px`;
    }
    const keep = how ? 0 : ob.scrollTop;
    const cls = how === 'step' ? 'in' + (dir === 'back' ? ' back' : '') : how === 'first' ? 'first' : '';
    ob.innerHTML = top(n) + `<div class="ob-page ${cls}">${html}</div>`;
    ob.scrollTop = keep;
    if (ghost) {
      ob.appendChild(ghost); ob.classList.add('turning');
      clearTimeout(paint.t);
      paint.t = setTimeout(() => { ob.classList.remove('turning'); ob.querySelectorAll('.ob-page.out').forEach((g) => g.remove()); }, 480);
    }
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
      qa('[data-pcal]').forEach((b) => { b.onclick = () => openCal(Number(b.dataset.pcal)); });
      qa('[data-acct]').forEach((b) => { b.onclick = () => openAccount(b.dataset.acct); });
    }
    if (n === 4) {
      qa('[data-look]').forEach((b) => { b.onclick = () => { st.look = b.dataset.look; save(); paint(); }; });
    }
    if (n === 5) {
      ob.querySelectorAll('[data-wall]').forEach((b) => { b.onclick = () => {
        st.wall = b.dataset.wall; save();
        ob.querySelectorAll('[data-wall]').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
        const pv = q('.vprev'); if (pv) { if (st.look === 'skylight') { const x = SKY_WALLS[st.wall]; fadeBg(pv, skyBg(x)); pv.style.setProperty('--ink', x.ink); pv.style.setProperty('--ink2', x.ink2); } else fadeBg(pv, wallBg(WALLS[st.wall])); }
      }; });
      q('[data-install]').onclick = install;
    }
    if (n === 6) {
      q('[data-enter]').onclick = () => { setDeviceWall(st.wall); clearDraft(); ctx.done(st.look, { family: (st.family || '').trim(), colors: st.people.map((p) => p.color), wall: st.wall }); };
    }
  }

  /* --- fiche personne --- */
  function openPerson(i) {
    const editing = i >= 0;
    const used = st.people.filter((p, j) => j !== i).map((p) => p.color);
    const free = PALETTE.find((c) => used.indexOf(c[2]) < 0);
    const d = editing ? Object.assign({ face: '' }, st.people[i]) : { name: '', color: (free || PALETTE[10])[2], cal: '', face: '' };
    const close = () => { sheetHost.innerHTML = ''; };
    const photo = d.face && d.face.charAt(0) !== ':' ? d.face : '';
    const picsHtml = () => {
      const opt = (v, inner, label) => `<button class="pic${d.face === v ? ' on' : ''}" role="radio" aria-checked="${d.face === v}" data-face="${esc(v)}" aria-label="${esc(label)}">${inner}</button>`;
      return opt('', avatar(d.name || '?', d.color, 44), 'Initiale du prénom')
        + AVEMO.map((e) => opt(':' + e, avatar('', d.color, 44, ':' + e), 'Avatar ' + e)).join('')
        + (photo ? opt(photo, avatar('', d.color, 44, photo), 'Photo de l’appareil') : '')
        + `<label class="pic up" aria-label="Choisir une photo de l’appareil">${sym('camera_fill')}<input type="file" accept="image/*" data-up></label>`;
    };
    const refresh = () => {
      sheetHost.querySelector('#big').innerHTML = avatar(d.name || '?', d.color, 96, d.face);
      const box = sheetHost.querySelector('.pics');
      if (box) { box.innerHTML = picsHtml(); bindPics(); }
    };
    const bindPics = () => {
      sheetHost.querySelectorAll('[data-face]').forEach((b) => { b.onclick = () => { d.face = b.dataset.face; refresh(); }; });
      const up = sheetHost.querySelector('[data-up]');
      if (up) up.onchange = () => {
        const f = up.files && up.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          const im = new Image();
          im.onload = () => {
            const s = Math.min(im.width, im.height), c = document.createElement('canvas');
            c.width = c.height = 256;
            c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 256, 256);
            d.face = c.toDataURL('image/jpeg', 0.85);
            refresh();
          };
          im.src = r.result;
        };
        r.readAsDataURL(f);
      };
    };
    const draw = () => {
      sheetHost.innerHTML = `<div class="sh-wrap"><div class="sh-mask" data-x></div><div class="sh" role="dialog" aria-modal="true" aria-label="${editing ? 'Modifier' : 'Nouvelle personne'}">
        <div class="sh-bar"><button class="l" data-x>Annuler</button><b>${editing ? esc(d.name || 'Modifier') : 'Nouvelle personne'}</b><button class="r" data-ok ${d.name.trim() ? '' : 'disabled'}>OK</button></div>
        <div class="sh-in">
          <div class="sh-big" id="big">${avatar(d.name || '?', d.color, 96, d.face)}</div>
          <div class="grp"><label class="row static"><span class="lab">Prénom</span><input id="pn" maxlength="20" placeholder="Prénom" autocomplete="off" value="${esc(d.name)}"></label></div>
          <div class="grp-h">Photo</div>
          <div class="grp"><div class="pics" role="radiogroup" aria-label="Photo">${picsHtml()}</div></div>
          <p class="grp-f">Un avatar, une photo de l’appareil, ou simplement l’initiale du prénom. Modifiable ensuite dans Réglages › Profils.</p>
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
        if (!d.face) refresh(); else sheetHost.querySelector('#big').innerHTML = avatar(d.name || '?', d.color, 96, d.face);
        if (editing) title.textContent = d.name || 'Modifier';
      };
      pn.onkeydown = (e) => { if (e.key === 'Enter' && !ok.disabled) ok.click(); };
      sheetHost.querySelectorAll('[data-sw]').forEach((b) => {
        b.onclick = () => {
          if (used.indexOf(b.dataset.sw) >= 0) return;
          d.color = b.dataset.sw;
          sheetHost.querySelectorAll('[data-sw]').forEach((x) => x.classList.toggle('on', x === b));
          refresh();
        };
      });
      sheetHost.querySelectorAll('[data-x]').forEach((b) => { b.onclick = close; });
      bindPics();
      ok.onclick = () => {
        const name = d.name.trim().slice(0, 20);
        if (!name) return;
        if (editing) st.people[i] = Object.assign(st.people[i], { name, color: d.color, face: d.face || '' });
        else st.people.push({ name, color: d.color, cal: '', face: d.face || '' });
        save(); close(); paint();
      };
      const rm = sheetHost.querySelector('[data-rm]');
      if (rm) rm.onclick = () => { st.people.splice(i, 1); save(); close(); paint(); };
      setTimeout(() => pn.focus(), 80);
    };
    draw();
  }

  /* --- fiche compte (Apple, Google) --- */
  /* --- fiche « le calendrier de X » : les calendriers rangés par compte (logo, adresse du compte),
     chacun avec son prochain rendez-vous pour le reconnaître ; un toucher choisit et referme. --- */
  function openCal(i) {
    const p = st.people[i];
    const close = () => { sheetHost.innerHTML = ''; };
    const draw = () => {
      const cals = calendars();
      const g = {};
      cals.forEach((c) => { const k = calGroup(c.id); (g[k.label] = g[k.label] || { o: k.o, rows: [] }).rows.push(c); });
      const groups = Object.entries(g).sort((a, b) => a[1].o - b[1].o || a[0].localeCompare(b[0], 'fr')).map(([label, x]) => {
        const [kind, acc] = label.split(' · ');
        const k = srcOf(x.rows[0].id);
        return `<div class="grp-h acc"><b>${esc(kind)}</b>${acc ? `<span>· ${esc(acc)}</span>` : ''}</div><div class="grp">${x.rows.map((c) => {
          const other = st.people.find((q, j) => j !== i && q.cal === c.id);
          return `<button class="row cal${p.cal === c.id ? ' on' : ''}" data-pick="${esc(c.id)}" ${other ? 'aria-disabled="true"' : ''}>${tile(k)}<span class="txt"><b>${esc(c.name)}</b><span>${other ? 'Déjà choisi pour ' + esc(other.name) : esc(nextEv(c.id))}</span></span><i class="ck"></i></button>`;
        }).join('')}</div>`;
      }).join('');
      sheetHost.innerHTML = `<div class="sh-wrap"><div class="sh-mask" data-x></div><div class="sh" role="dialog" aria-modal="true" aria-label="Calendrier de ${esc(p.name)}">
        <div class="sh-bar"><button class="l" data-x>Annuler</button><b>Calendrier de ${esc(p.name)}</b><span></span></div>
        <div class="sh-in">
          <p class="help" style="margin-top:4px">Touchez le calendrier où sont les rendez-vous de ${esc(p.name)}. Le prochain rendez-vous de chacun est indiqué pour vous aider à le reconnaître.</p>
          ${groups || '<p class="help">Aucun calendrier pour l’instant dans Home Assistant.</p>'}
          <div class="grp-h">Autres choix</div>
          <div class="grp">
            <button class="row cal${p.cal === '__new' ? ' on' : ''}" data-pick="__new">${tile('ha')}<span class="txt"><b>Créer un calendrier « ${esc(p.name)} »</b><span>Rien que pour l’application, dans Home Assistant</span></span><i class="ck"></i></button>
            <button class="row cal${!p.cal ? ' on' : ''}" data-pick="">${`<span class="src none">${sym('minus_circle_fill', '')}</span>`}<span class="txt"><b>Aucun pour l’instant</b><span>${esc(p.name)} n’aura pas de rendez-vous affichés</span></span><i class="ck"></i></button>
          </div>
          <div class="grp-h">Les calendriers de ${esc(p.name)} ne sont pas là ?</div>
          <div class="grp">
            <button class="row tall" data-acct="apple">${tile('apple')}<span class="txt"><b>Ajouter son compte Apple</b><span>Ses calendriers iCloud · environ 2 minutes</span></span>${sym('chevron_right', 'chev')}</button>
            <button class="row tall" data-acct="google">${tile('google')}<span class="txt"><b>Ajouter son compte Google</b><span>Se fait dans Home Assistant</span></span>${sym('chevron_right', 'chev')}</button>
          </div>
          <p class="help">Chaque compte apparaît sous son adresse e-mail : celle que ${esc(p.name)} utilise sur son iPhone ou sur Google.</p>
        </div></div></div>`;
      sheetHost.querySelectorAll('[data-x]').forEach((b) => { b.onclick = close; });
      sheetHost.querySelectorAll('[data-pick]').forEach((b) => {
        b.onclick = () => { if (b.getAttribute('aria-disabled') === 'true') return; st.people[i].cal = b.dataset.pick; save(); close(); paint(); };
      });
      sheetHost.querySelectorAll('[data-acct]').forEach((b) => { b.onclick = () => openAccount(b.dataset.acct); });
    };
    loadCalMeta();
    draw();
    /* la source et le compte de chaque calendrier arrivent un instant après : on redessine */
    setTimeout(() => { if (sheetHost.querySelector('[data-pick]')) draw(); }, 700);
  }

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
        family_name: (st.family || '').trim(),
        people: st.people.map((p) => ({
          name: p.name,
          color: p.color,
          face: p.face || '',
          create_calendar: p.cal === '__new',
          calendar: p.cal && p.cal !== '__new' ? p.cal : '',
        })),
        keep: false,
      });
      if (res && res.ok === false) throw new Error("l'installation a renvoyé une erreur");
      // L'app reste en plein écran après l'accueil guidé (réglable ensuite).
      await ctx.hass().callWS({ type: 'skylight_hub_family/settings', theme: st.look, kiosk: true });
      st.busy = false;
      go(6);
    } catch (e) {
      st.busy = false;
      st.err = 'Création impossible : ' + ((e && e.message) || e);
      paint();
    }
  }

  paint();
  return { repaint: paint };
}

/* Accueil guidé en cours sur cet appareil : il reprend où il en était (page rechargée…), sauf si l'app a été remise
   à zéro depuis (Réglages › Repartir de zéro, désinstallation) : on repart alors de la bienvenue. */
function loadDraft(reset) {
  try {
    const d = JSON.parse(localStorage.getItem(OB_KEY) || 'null');
    if (!d || typeof d.step !== 'number' || (d.at && Date.now() - d.at > 7 * 86400000)) return null;
    if ((Number(d.rs) || 0) !== (Number(reset) || 0)) { clearDraft(); return null; }
    d.step = Math.max(0, Math.min(5, d.step));
    d.people = Array.isArray(d.people) ? d.people.filter((p) => p && p.name).map((p) => ({ name: String(p.name).slice(0, 20), color: p.color || '#007AFF', cal: p.cal || '', face: typeof p.face === 'string' ? p.face : '' })) : [];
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
    ['house_fill', '#00A99D', 'Les tâches libres', 'Une colonne pour les tâches sans personne désignée : le premier qui en fait une gagne ses étoiles.'],
  ]],
  repas: ['Repas', 'La semaine, midi et soir', [
    ['fork_knife', '#5856D6', 'Prévoir les repas', 'Touchez une case pour choisir un plat, ou en écrire un nouveau.'],
    ['hand_point_up_left_fill', '#34C759', 'Déplacer un repas', 'Gardez le doigt sur un plat, puis faites-le glisser vers un autre jour.'],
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
  sr.innerHTML = `<style>${CSS}</style><div class="fr${opts.light ? ' light' : ''}"><div class="tw" role="dialog" aria-modal="true" aria-label="${esc(title)}">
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
export function confirmAlert(host, { title, text, ok = 'OK', cancel = 'Annuler', danger = false, light = false }) {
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
</style><div class="fr${light ? ' light' : ''}"><div class="al" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><div class="sh-mask"></div>
<div class="box"><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="b"${cancel == null ? ' style="grid-template-columns:1fr"' : ''}>${cancel == null ? '' : `<button data-c>${esc(cancel)}</button>`}<button data-o class="${danger ? 'd' : ''}">${esc(ok)}</button></div></div></div></div>`;
    (host || document.body).appendChild(el);
    const end = (v) => { el.remove(); resolve(v); };
    const c = sr.querySelector('[data-c]');
    if (c) c.onclick = () => end(false);
    sr.querySelector('[data-o]').onclick = () => end(true);
  });
}

/* Accueil au changement de style. Les deux variantes couvrent l'écran ; `covered` est résolu quand l'écran est caché
   (on change de style dessous), puis l'accueil s'efface seul ou d'un toucher.
   - Apple : « bonjour » écrit à la main d'un seul geste, comme sur l'écran de bienvenue des iPhone en français.
     Tracé : relevé sur une capture de cet écran, recalé au centre des lettres et lissé (pointes gardées), point du j à part ; relief vitré d'iOS 26 par un filtre d'éclairage.
   - Skylight : les pastilles de la famille, puis « Bonjour » et le nom de la famille, dans la typographie du style Skylight. */
/* Le trait du « bonjour » s'écrit du « b » vers le « r » : sa longueur réelle, en pixels du dessin, sert de pointillé.
   (Une longueur relative, pathLength, n'était pas toujours respectée par Safari : le mot apparaissait par morceaux.) */
export function helloLen(root) {
  const p = root && root.querySelector('.hw');
  if (!p || !p.getTotalLength) return;
  const L = Math.ceil(p.getTotalLength()) + 2;
  p.removeAttribute('pathLength');
  p.style.strokeDasharray = L + ' ' + L;
  p.style.setProperty('--hl', L + 'px');
}

export const BONJOUR = { d: 'M11.3 121.2 C12.3 121.1 15.4 120.7 17.1 120.3 C18.8 119.9 20.1 119.3 21.5 118.7 C22.9 118.1 24.2 117.4 25.6 116.6 C26.9 115.9 28.3 115.1 29.6 114.4 C30.9 113.6 32.4 113.0 33.6 112.1 C34.7 111.2 35.8 110.1 36.6 108.9 C37.5 107.8 37.7 106.2 38.5 104.9 C39.2 103.6 40.0 102.4 40.9 101.3 C41.9 100.2 43.3 99.4 44.4 98.4 C45.5 97.4 46.6 96.3 47.6 95.1 C48.6 93.9 49.6 92.6 50.5 91.3 C51.4 90.0 52.3 88.6 53.2 87.2 C54.0 85.8 54.8 84.4 55.7 83.0 C56.5 81.5 57.3 80.1 58.1 78.6 C58.9 77.2 59.7 75.7 60.5 74.3 C61.2 72.8 61.9 71.3 62.6 69.7 C63.3 68.2 63.9 66.7 64.6 65.2 C65.2 63.6 65.8 62.1 66.4 60.5 C67.0 58.9 67.5 57.4 68.0 55.8 C68.6 54.2 69.0 52.6 69.5 51.0 C70.0 49.3 70.5 47.7 70.9 46.1 C71.2 44.4 71.6 42.8 71.9 41.1 C72.1 39.4 72.2 37.7 72.3 36.0 C72.4 34.3 72.4 32.6 72.2 31.0 C72.1 29.3 71.8 27.6 71.2 26.1 C70.7 24.6 69.8 23.1 68.7 22.0 C67.6 21.0 66.1 20.1 64.6 19.7 C63.1 19.2 61.4 19.0 59.9 19.2 C58.3 19.5 56.8 20.2 55.5 21.1 C54.1 21.9 52.9 23.1 51.8 24.4 C50.7 25.6 49.7 26.9 48.8 28.3 C47.8 29.7 47.0 31.1 46.2 32.6 C45.3 34.0 44.5 35.5 43.8 37.0 C43.1 38.5 42.5 40.1 42.0 41.7 C41.4 43.2 41.0 44.9 40.6 46.5 C40.1 48.1 39.7 49.7 39.4 51.4 C39.0 53.0 38.6 54.7 38.3 56.3 C37.9 58.0 37.6 59.6 37.3 61.3 C37.0 63.0 36.7 64.7 36.4 66.4 C36.2 68.0 35.9 69.7 35.7 71.5 C35.5 73.2 35.3 74.9 35.2 76.6 C35.1 78.3 35.1 80.0 35.0 81.7 C35.0 83.5 34.9 85.2 34.9 86.9 C34.8 88.5 34.7 90.2 34.9 91.9 C35.1 93.5 35.6 95.1 36.1 96.7 C36.5 98.2 37.3 99.7 37.6 101.3 C37.9 102.9 37.8 104.5 37.9 106.1 C38.0 107.8 37.8 109.5 38.1 111.0 C38.4 112.6 39.1 114.2 39.8 115.6 C40.6 117.0 41.5 118.4 42.6 119.7 C43.6 121.0 44.8 122.2 46.0 123.2 C47.3 124.3 48.7 125.2 50.2 125.9 C51.6 126.6 53.3 127.2 54.9 127.5 C56.5 127.9 58.2 128.0 59.9 128.0 C61.5 128.1 63.2 127.9 64.8 127.6 C66.5 127.2 68.1 126.6 69.6 125.9 C71.1 125.2 72.5 124.3 73.8 123.3 C75.1 122.3 76.3 121.2 77.4 120.0 C78.6 118.7 79.6 117.4 80.4 116.0 C81.3 114.6 82.1 113.1 82.7 111.5 C83.4 110.0 83.9 108.4 84.4 106.8 C84.8 105.2 85.1 103.5 85.4 101.8 C85.8 100.2 86.2 98.6 86.6 96.9 C87.0 95.3 87.6 93.7 87.7 92.1 C87.8 90.5 87.6 89.0 87.2 87.5 C86.9 86.1 86.0 84.7 85.4 83.5 C84.8 82.2 84.0 80.8 83.5 79.9 C83.0 79.1 82.6 78.4 82.4 78.1 C82.8 78.8 84.0 80.9 84.8 82.2 C85.6 83.5 86.2 84.9 87.1 86.0 C88.0 87.2 89.0 88.3 90.2 89.1 C91.4 90.0 92.9 90.5 94.4 91.0 C95.8 91.5 97.4 92.0 99.1 92.3 C100.7 92.7 102.3 93.0 104.0 93.2 C105.7 93.4 107.4 93.5 109.1 93.5 C110.8 93.4 112.6 93.2 114.2 92.9 C115.9 92.7 117.6 92.4 119.2 92.0 C120.9 91.7 122.6 91.5 124.0 90.8 C125.5 90.2 126.8 89.1 128.0 88.1 C129.2 87.0 130.2 85.6 131.3 84.4 C132.4 83.1 133.4 81.8 134.6 80.7 C135.8 79.5 137.0 78.3 138.3 77.3 C139.7 76.3 141.1 75.4 142.6 74.5 C144.0 73.7 145.6 72.9 147.1 72.4 C148.7 71.9 150.5 71.6 152.1 71.6 C153.8 71.6 155.5 71.9 157.2 72.3 C158.8 72.6 160.4 73.2 162.0 73.8 C163.5 74.4 165.0 75.2 166.4 76.1 C167.8 77.0 169.2 78.0 170.4 79.2 C171.6 80.3 172.8 81.6 173.8 83.0 C174.7 84.4 175.8 85.9 176.3 87.4 C176.8 89.0 176.8 90.8 176.7 92.4 C176.6 94.1 176.0 95.8 175.7 97.5 C175.3 99.2 175.0 100.9 174.6 102.5 C174.2 104.2 173.8 105.8 173.2 107.4 C172.7 109.0 172.1 110.5 171.3 112.0 C170.6 113.5 169.7 115.0 168.7 116.4 C167.7 117.7 166.7 119.0 165.5 120.2 C164.3 121.4 163.0 122.5 161.6 123.4 C160.2 124.4 158.7 125.2 157.2 125.8 C155.7 126.5 154.0 127.0 152.4 127.3 C150.8 127.6 149.1 127.7 147.4 127.7 C145.8 127.7 144.1 127.6 142.5 127.2 C140.9 126.9 139.3 126.4 137.8 125.7 C136.3 125.1 134.9 124.2 133.6 123.2 C132.3 122.1 131.1 120.9 130.1 119.6 C129.2 118.3 128.3 116.8 127.7 115.3 C127.1 113.7 126.6 112.1 126.3 110.4 C126.0 108.8 125.9 107.0 125.8 105.3 C125.8 103.6 126.0 101.9 126.0 100.2 C126.1 98.5 126.0 96.7 126.2 95.0 C126.5 93.4 126.8 91.7 127.5 90.1 C128.1 88.6 129.2 87.2 130.2 85.8 C131.2 84.4 132.3 83.1 133.4 81.9 C134.6 80.7 135.8 79.5 137.1 78.4 C138.3 77.3 139.7 76.3 141.2 75.4 C142.6 74.5 144.1 73.6 145.6 73.0 C147.2 72.4 148.8 71.9 150.5 71.7 C152.1 71.5 153.9 71.7 155.6 71.9 C157.2 72.2 158.9 72.7 160.5 73.2 C162.0 73.8 163.6 74.4 165.0 75.3 C166.5 76.1 167.9 77.0 169.1 78.0 C170.4 79.1 171.6 80.2 172.7 81.4 C173.8 82.6 174.7 84.0 175.8 85.2 C176.9 86.4 177.9 87.6 179.1 88.5 C180.4 89.4 182.0 89.9 183.5 90.4 C185.0 91.0 186.6 91.4 188.2 91.8 C189.8 92.3 191.4 92.7 193.0 93.0 C194.7 93.2 196.4 93.4 198.1 93.3 C199.7 93.3 201.4 93.0 203.1 92.5 C204.7 92.1 206.2 91.5 207.8 90.9 C209.3 90.3 210.8 89.5 212.4 89.0 C214.0 88.5 215.7 87.7 217.2 87.8 C218.7 87.9 220.3 88.5 221.2 89.6 C222.1 90.6 222.4 92.6 222.5 94.1 C222.6 95.7 222.3 97.4 222.0 99.1 C221.8 100.7 221.4 102.3 221.0 103.9 C220.7 105.5 220.2 107.1 219.9 108.6 C219.5 110.2 219.1 111.8 218.7 113.3 C218.4 114.8 218.1 116.3 217.7 117.8 C217.4 119.3 217.0 121.1 216.8 122.2 C216.5 123.3 216.3 124.1 216.2 124.5 C216.4 123.8 216.9 121.7 217.3 120.2 C217.6 118.7 217.9 117.1 218.2 115.6 C218.6 114.1 218.9 112.5 219.3 110.9 C219.7 109.3 220.1 107.8 220.5 106.1 C220.9 104.5 221.3 102.9 221.7 101.2 C222.0 99.6 222.3 97.9 222.5 96.3 C222.7 94.6 222.6 92.9 222.7 91.3 C222.9 89.6 222.7 87.9 223.1 86.4 C223.5 84.8 224.2 83.3 225.1 82.0 C226.0 80.7 227.2 79.5 228.5 78.7 C229.8 77.8 231.4 77.3 232.9 76.7 C234.4 76.1 235.9 75.5 237.4 74.9 C238.9 74.2 240.4 73.5 242.0 72.9 C243.5 72.4 245.1 71.8 246.7 71.6 C248.3 71.4 250.0 71.5 251.6 71.7 C253.3 71.9 254.9 72.4 256.4 73.1 C257.9 73.7 259.4 74.6 260.7 75.6 C261.9 76.7 263.1 78.0 263.9 79.4 C264.8 80.8 265.4 82.4 265.7 84.0 C266.1 85.7 266.2 87.4 266.3 89.1 C266.3 90.8 266.1 92.5 265.9 94.2 C265.7 95.9 265.4 97.6 265.1 99.3 C264.8 101.0 264.5 102.7 264.3 104.3 C264.1 106.0 264.1 107.7 264.0 109.4 C264.0 111.1 264.0 112.8 264.1 114.4 C264.3 116.1 264.5 117.8 265.0 119.3 C265.6 120.8 266.5 122.2 267.6 123.4 C268.8 124.5 270.2 125.4 271.7 126.1 C273.2 126.8 274.9 127.2 276.5 127.5 C278.2 127.8 279.9 128.0 281.6 127.9 C283.3 127.8 285.0 127.6 286.6 127.2 C288.3 126.9 289.9 126.3 291.5 125.6 C293.0 125.0 294.5 124.1 296.0 123.3 C297.4 122.4 298.9 121.4 300.2 120.4 C301.5 119.3 302.8 118.2 304.0 117.0 C305.2 115.9 306.3 114.5 307.4 113.4 C308.6 112.2 309.7 111.0 310.9 109.9 C312.2 108.9 313.6 108.1 314.8 107.0 C315.9 106.0 317.1 105.0 318.0 103.7 C318.9 102.5 319.4 100.9 320.0 99.4 C320.5 97.9 320.9 96.3 321.3 94.7 C321.7 93.1 322.0 91.5 322.3 89.9 C322.6 88.3 322.8 86.7 323.0 85.1 C323.2 83.5 323.5 81.9 323.7 80.3 C323.9 78.7 324.2 77.0 324.3 75.5 C324.4 74.0 324.4 72.0 324.4 71.3 C324.4 71.8 324.5 73.2 324.4 74.4 C324.3 75.7 324.1 77.4 323.9 78.9 C323.7 80.4 323.4 82.0 323.2 83.5 C323.0 85.1 322.8 86.7 322.6 88.3 C322.3 89.9 322.0 91.6 321.7 93.2 C321.3 94.8 320.9 96.5 320.5 98.1 C320.2 99.7 319.6 101.3 319.5 102.9 C319.3 104.6 319.3 106.2 319.5 107.8 C319.6 109.5 320.1 111.1 320.3 112.7 C320.5 114.4 320.6 116.1 320.6 117.7 C320.6 119.4 320.5 121.1 320.4 122.8 C320.3 124.5 320.1 126.2 319.8 127.8 C319.6 129.5 319.2 131.2 319.1 132.9 C318.9 134.5 318.9 136.3 318.8 137.9 C318.7 139.6 318.6 141.3 318.2 142.9 C317.9 144.6 317.0 146.1 316.5 147.7 C316.1 149.3 315.9 151.0 315.7 152.7 C315.4 154.3 315.3 156.0 315.0 157.7 C314.8 159.4 314.4 161.0 314.0 162.6 C313.5 164.3 312.9 165.8 312.3 167.4 C311.6 168.9 310.9 170.4 310.0 171.9 C309.1 173.3 308.2 174.6 307.0 175.8 C305.9 177.0 304.5 178.1 303.1 178.9 C301.7 179.7 300.0 180.3 298.4 180.6 C296.9 180.9 295.1 180.9 293.5 180.6 C291.9 180.3 290.3 179.7 289.0 178.9 C287.6 178.1 286.3 176.9 285.4 175.7 C284.4 174.4 283.7 172.9 283.2 171.4 C282.7 169.8 282.5 168.1 282.5 166.5 C282.6 164.9 282.9 163.2 283.5 161.7 C284.1 160.2 285.2 158.8 286.2 157.5 C287.3 156.2 288.5 155.1 289.9 154.0 C291.2 153.0 292.6 152.1 294.1 151.3 C295.6 150.5 297.1 149.9 298.7 149.3 C300.3 148.7 301.9 148.1 303.5 147.7 C305.1 147.3 306.8 147.0 308.4 146.7 C310.1 146.4 311.8 146.5 313.4 146.1 C315.0 145.7 316.4 145.0 318.0 144.3 C319.5 143.7 320.9 142.8 322.4 142.2 C324.0 141.6 325.6 141.3 327.2 140.7 C328.8 140.2 330.3 139.6 331.8 138.9 C333.4 138.2 334.8 137.4 336.3 136.6 C337.8 135.7 339.2 134.9 340.6 134.0 C342.0 133.0 343.4 132.0 344.7 131.0 C346.1 129.9 347.4 128.8 348.6 127.7 C349.9 126.6 351.1 125.4 352.2 124.2 C353.4 123.0 354.5 121.7 355.6 120.5 C356.7 119.2 357.8 118.0 358.9 116.8 C360.1 115.7 361.4 114.7 362.5 113.6 C363.6 112.4 364.8 111.4 365.6 110.1 C366.4 108.8 366.8 107.2 367.3 105.7 C367.7 104.1 367.9 102.5 368.3 100.9 C368.6 99.3 368.9 97.6 369.3 96.0 C369.7 94.4 370.1 92.8 370.8 91.2 C371.4 89.7 372.2 88.2 373.0 86.7 C373.9 85.3 374.8 83.9 375.8 82.6 C376.9 81.3 378.0 80.0 379.2 78.8 C380.4 77.7 381.7 76.6 383.1 75.6 C384.5 74.7 385.9 73.7 387.5 73.1 C389.0 72.4 390.7 71.9 392.3 71.7 C394.0 71.5 395.7 71.7 397.4 71.9 C399.1 72.2 400.7 72.6 402.3 73.1 C403.9 73.7 405.5 74.4 406.9 75.3 C408.4 76.1 409.8 77.1 411.1 78.2 C412.4 79.3 413.6 80.5 414.7 81.8 C415.9 83.1 417.1 84.5 417.8 86.1 C418.5 87.6 418.9 89.3 418.9 91.0 C419.0 92.7 418.4 94.5 418.1 96.2 C417.9 97.9 417.6 99.7 417.3 101.4 C417.0 103.1 416.7 104.8 416.3 106.4 C415.8 108.0 415.2 109.6 414.5 111.2 C413.8 112.7 413.0 114.2 412.1 115.6 C411.1 117.0 410.1 118.4 408.9 119.6 C407.8 120.8 406.5 122.0 405.1 123.0 C403.8 123.9 402.3 124.8 400.7 125.5 C399.2 126.2 397.5 126.6 395.9 126.9 C394.2 127.3 392.5 127.4 390.8 127.4 C389.1 127.5 387.4 127.4 385.8 127.1 C384.1 126.8 382.5 126.3 381.0 125.6 C379.5 124.9 378.1 123.9 376.9 122.9 C375.6 121.8 374.5 120.5 373.5 119.2 C372.4 117.9 371.3 116.6 370.5 115.2 C369.6 113.8 368.6 112.4 368.1 110.9 C367.6 109.3 367.6 107.6 367.6 105.9 C367.7 104.3 368.1 102.6 368.3 100.9 C368.6 99.2 368.9 97.6 369.3 95.9 C369.7 94.3 370.2 92.6 370.8 91.1 C371.4 89.6 372.3 88.1 373.1 86.6 C374.0 85.2 374.9 83.8 375.9 82.4 C376.9 81.1 378.0 79.9 379.3 78.7 C380.5 77.6 381.8 76.5 383.2 75.6 C384.6 74.6 386.1 73.7 387.6 73.1 C389.2 72.4 390.8 71.9 392.5 71.7 C394.1 71.5 395.9 71.7 397.5 71.9 C399.2 72.2 400.9 72.6 402.5 73.2 C404.0 73.8 405.6 74.5 407.0 75.3 C408.5 76.2 409.8 77.2 411.1 78.3 C412.4 79.3 413.5 80.5 414.7 81.7 C415.8 82.8 416.8 84.2 418.0 85.3 C419.2 86.3 420.3 87.5 421.7 88.2 C423.0 89.0 424.6 89.4 426.2 89.9 C427.7 90.4 429.3 90.8 430.9 91.2 C432.5 91.6 434.2 92.1 435.8 92.3 C437.5 92.5 439.2 92.7 440.9 92.6 C442.5 92.4 444.2 92.1 445.8 91.7 C447.4 91.2 449.0 90.6 450.5 90.1 C452.0 89.5 453.6 89.0 455.0 88.4 C456.5 87.8 458.0 87.4 459.2 86.6 C460.5 85.8 461.5 84.7 462.4 83.6 C463.2 82.4 463.9 81.0 464.5 79.7 C465.1 78.3 465.6 76.9 465.9 75.5 C466.3 74.1 466.5 72.4 466.6 71.3 C466.7 70.2 466.6 69.4 466.6 69.0 C466.5 69.8 466.6 72.2 466.3 73.7 C466.1 75.2 465.7 76.6 465.2 78.0 C464.8 79.4 464.0 80.8 463.5 82.3 C463.0 83.8 462.4 85.3 462.1 86.8 C461.9 88.4 462.1 90.1 462.1 91.8 C462.1 93.5 462.2 95.2 462.2 96.9 C462.2 98.6 462.0 100.3 461.9 102.1 C461.8 103.8 461.7 105.5 461.7 107.2 C461.7 108.9 461.7 110.7 461.9 112.4 C462.1 114.1 462.4 115.8 463.0 117.3 C463.5 118.9 464.3 120.5 465.3 121.8 C466.3 123.1 467.6 124.3 468.9 125.2 C470.3 126.1 471.8 126.9 473.4 127.4 C475.0 127.9 476.7 128.3 478.3 128.4 C480.0 128.5 481.7 128.3 483.4 128.0 C485.0 127.7 486.6 127.1 488.2 126.5 C489.7 125.8 491.1 125.0 492.5 124.1 C493.9 123.2 495.2 122.2 496.5 121.2 C497.8 120.2 499.2 119.3 500.3 118.2 C501.4 117.1 502.5 115.9 503.3 114.6 C504.0 113.2 504.4 111.6 504.8 110.0 C505.1 108.4 505.3 106.8 505.5 105.1 C505.7 103.4 505.9 101.8 506.1 100.1 C506.3 98.4 506.6 96.7 506.8 95.0 C507.1 93.4 507.4 91.7 507.8 90.0 C508.1 88.4 508.4 86.7 508.7 85.1 C509.0 83.5 509.4 81.8 509.6 80.2 C509.9 78.6 510.2 77.0 510.2 75.5 C510.2 73.9 510.2 72.4 509.7 71.0 C509.3 69.6 508.2 68.1 507.6 67.1 C507.0 66.1 506.4 65.4 506.2 65.1 C506.2 65.1 505.8 64.6 506.2 65.2 C506.7 65.8 508.0 67.6 508.7 68.9 C509.4 70.2 510.0 71.7 510.2 73.2 C510.4 74.7 510.2 76.3 510.0 77.9 C509.8 79.5 509.5 81.1 509.2 82.7 C508.9 84.4 508.5 86.0 508.2 87.6 C507.9 89.3 507.6 91.0 507.3 92.6 C507.0 94.3 506.8 96.0 506.5 97.7 C506.3 99.4 506.1 101.1 505.9 102.8 C505.7 104.5 505.5 106.2 505.3 107.9 C505.2 109.6 504.8 111.3 504.9 113.0 C505.0 114.6 505.4 116.3 506.0 117.7 C506.7 119.2 507.8 120.5 508.9 121.7 C510.1 122.9 511.3 124.0 512.7 124.9 C514.1 125.8 515.6 126.4 517.2 126.9 C518.8 127.3 520.5 127.5 522.1 127.6 C523.8 127.7 525.5 127.6 527.2 127.3 C528.8 127.1 530.5 126.6 532.1 126.0 C533.7 125.4 535.2 124.6 536.6 123.7 C538.1 122.8 539.5 121.8 540.8 120.8 C542.2 119.7 543.5 118.7 544.7 117.5 C546.0 116.3 547.2 115.1 548.3 113.8 C549.4 112.5 550.5 111.1 551.5 109.8 C552.5 108.4 553.4 106.9 554.3 105.5 C555.1 104.1 556.0 102.6 556.8 101.1 C557.5 99.6 558.1 98.1 558.7 96.5 C559.3 94.9 559.7 93.3 560.2 91.7 C560.7 90.2 561.2 88.6 561.7 87.0 C562.2 85.5 562.7 83.9 563.2 82.4 C563.7 80.9 564.2 79.4 564.9 77.9 C565.5 76.5 566.2 74.9 567.1 73.8 C568.1 72.7 569.4 71.6 570.8 71.2 C572.2 70.8 573.9 71.1 575.5 71.3 C577.1 71.4 578.7 71.8 580.4 72.0 C582.0 72.3 583.6 72.6 585.2 73.0 C586.8 73.4 588.4 73.8 589.8 74.5 C591.2 75.2 592.7 76.1 593.7 77.3 C594.8 78.5 595.5 80.0 596.0 81.5 C596.4 83.0 596.4 84.8 596.3 86.4 C596.2 88.1 595.8 89.7 595.5 91.4 C595.2 93.0 594.8 94.6 594.4 96.3 C594.0 97.9 593.6 99.5 593.2 101.2 C592.9 102.8 592.6 104.5 592.4 106.1 C592.2 107.8 592.2 109.5 592.2 111.1 C592.2 112.8 592.2 114.5 592.5 116.1 C592.8 117.7 593.2 119.3 593.9 120.7 C594.7 122.1 595.8 123.5 597.0 124.5 C598.2 125.5 599.7 126.4 601.2 126.9 C602.7 127.5 604.4 127.8 606.0 127.9 C607.6 127.9 609.3 127.8 610.8 127.4 C612.4 127.0 614.0 126.4 615.4 125.7 C616.8 124.9 618.2 124.0 619.4 123.0 C620.6 122.0 621.7 120.9 622.7 119.7 C623.7 118.6 624.7 117.0 625.4 116.1 C626.0 115.1 626.5 114.4 626.7 114.0', dot: [329.9, 37.2, 10.5] };
export function showHello(host, opts = {}) {
  const reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const sky = opts.style === 'skylight';
  const W = WALLS[opts.wall] || WALLS[deviceWall()];
  const SW = SKY_WALLS[opts.wall] || SKY_WALLS[deviceWall()];
  const el = document.createElement('div');
  const sr = el.attachShadow({ mode: 'open' });
  const base = `.hello{position:fixed;inset:0;z-index:2147483002;overflow:hidden;display:grid;place-items:center;opacity:0;transition:opacity .35s ease;cursor:default}
.hello.in{opacity:1}.hello.out{opacity:0;transition-duration:.5s;pointer-events:none}.hello.skip{transition-duration:.2s}`;
  if (sky) {
    const cols = (opts.colors && opts.colors.length ? opts.colors : ['#F66951', '#F5B93E', '#4CAF7A', '#4677A8']).slice(0, 8);
    const fam = String(opts.family || '').trim();
    sr.innerHTML = `<style>${base}
.hello{background:linear-gradient(160deg,${SW.bg[0]},${SW.bg[1]});color:${SW.ink};font-family:Figtree,system-ui,-apple-system,"Segoe UI",sans-serif}
.w{display:grid;justify-items:center;gap:18px;text-align:center;padding:24px}
.dots{display:flex;gap:12px}
.dots i{width:22px;height:22px;border-radius:50%;background:var(--c);transform:scale(0);box-shadow:0 2px 6px rgba(0,0,0,.08)}
.hello.in .dots i{animation:pop .45s cubic-bezier(.3,1.5,.5,1) calc(.25s + var(--k) * .08s) forwards}
h1{margin:0;font-family:Literata,"Iowan Old Style",Georgia,serif;font-weight:600;font-size:clamp(48px,11vmin,96px);letter-spacing:-.02em;line-height:1;opacity:0;transform:translateY(14px)}
p{margin:0;font-size:clamp(17px,3.2vmin,24px);color:${SW.ink2};opacity:0;transform:translateY(10px)}
.hello.in h1{animation:rise .7s cubic-bezier(.2,.8,.2,1) .7s forwards}
.hello.in p{animation:rise .7s cubic-bezier(.2,.8,.2,1) .95s forwards}
@keyframes pop{to{transform:scale(1)}}@keyframes rise{to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.hello.in .dots i,.hello.in h1,.hello.in p{animation:none;transform:none;opacity:1}}
</style><div class="hello" role="img" aria-label="Bonjour${fam ? ' ' + esc(fam) : ''}"><div class="w"><div class="dots">${cols.map((c, k) => `<i style="--c:${esc(c)};--k:${k}"></i>`).join('')}</div><h1>Bonjour</h1>${fam ? `<p>${esc(fam)}</p>` : ''}</div></div>`;
  } else {
    sr.innerHTML = `<style>${base}
.hello{background:${W.h[0]}}
.hello i{position:absolute;border-radius:50%;filter:blur(clamp(40px,7vmin,90px))}
.hb1{width:min(88vw,96vmin);height:58vmin;left:calc(50% - min(44vw,48vmin));top:calc(50% - 30vmin);background:${W.h[1]};animation:hb1 7s ease-in-out infinite alternate}
.hb2{width:46vmin;height:46vmin;right:-8vmin;top:-10vmin;background:${W.h[2]};opacity:.85;animation:hb2 8s ease-in-out infinite alternate}
.hb3{width:40vmin;height:44vmin;left:-6vmin;bottom:-8vmin;background:${W.h[3]};opacity:.75;animation:hb3 9s ease-in-out infinite alternate}
@keyframes hb1{to{transform:translate(4vmin,-3vmin) scale(1.08) rotate(12deg)}}@keyframes hb2{to{transform:translate(-6vmin,5vmin) scale(.92)}}@keyframes hb3{to{transform:translate(5vmin,-4vmin) scale(1.1)}}
svg{position:relative;width:min(70vw,80vmin);overflow:visible;filter:drop-shadow(0 2px 10px rgba(0,0,0,.12))}.hello .hw{fill:none;stroke:#fff;stroke-width:14.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1;stroke-dashoffset:var(--hl,1);opacity:0}.hello .hd{fill:#fff;opacity:0;transform-box:fill-box;transform-origin:center;transform:scale(.2)}.hello.in .hw{animation:hdraw 2.5s cubic-bezier(.42,.08,.38,1) .15s forwards,hfade .25s ease .15s forwards}.hello.in .hd{animation:hdot .4s cubic-bezier(.3,1.45,.5,1) 1.3s forwards}@keyframes hdraw{to{stroke-dashoffset:0}}@keyframes hfade{to{opacity:1}}@keyframes hdot{to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.hello i{animation:none}.hello .hw{stroke-dashoffset:0}.hello .hd{transform:none}.hello.in .hw,.hello.in .hd{animation:hfade .4s ease forwards}}
</style><div class="hello" role="img" aria-label="bonjour"><i class="hb1"></i><i class="hb2"></i><i class="hb3"></i><svg viewBox="0 0 638 200" aria-hidden="true"><defs><filter id="hbt" x="-10%" y="-30%" width="120%" height="160%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="2.6" result="b"/><feDiffuseLighting in="b" surfaceScale="3" diffuseConstant="1.2" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="60"/></feDiffuseLighting><feSpecularLighting in="b" surfaceScale="3" specularConstant=".7" specularExponent="22" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="60"/></feSpecularLighting><feFlood flood-color="#FFF7F9" result="c"/><feBlend in="c" in2="d" mode="multiply" result="m"/><feComposite in="m" in2="s" operator="arithmetic" k2="1" k3=".6" result="t"/><feComposite in="t" in2="SourceAlpha" operator="in"/></filter></defs><g filter="url(#hbt)"><path class="hw" pathLength="1" d="${BONJOUR.d}"/><circle class="hd" cx="${BONJOUR.dot[0]}" cy="${BONJOUR.dot[1]}" r="${BONJOUR.dot[2]}"/></g></svg></div>`;
  }
  (host || document.body).appendChild(el);
  const h = sr.querySelector('.hello');
  helloLen(h);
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
  const dur = reduced ? 1400 : (sky ? 3000 : 3700);
  // `hold` : c'est l'appelant qui referme (après avoir mis l'app en place dessous), au plus tôt après `dur`.
  if (!opts.hold) timer = setTimeout(() => end(false), dur);
  return { covered, end, dur };
}
