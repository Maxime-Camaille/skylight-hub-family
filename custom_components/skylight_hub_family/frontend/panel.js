/* Skylight Hub Family — panneau applicatif (v0.3.0)
 *
 * Page plein écran enregistrée par l'intégration `famille`. Elle réutilise le
 * tronc commun (barre, jetons, profils) et monte les cartes réelles SANS
 * Lovelace : les modules sont importés directement.
 *
 * Principe : pour chaque vue, on lit la configuration de la carte dans le
 * dashboard `famille-home` (on déballe la coque si la vue en a une), puis on
 * monte cette carte telle quelle. Une seule mécanique pour les six vues.
 * C'est une transition : ces configurations deviendront des réglages de l'app.
 */

const CORE_URL = '/skylight-static/famille-core.js?v=0.6.52';
const THEME_URL = '/skylight-static/themes/index.js?v=0.6.52';
/* Premier lancement et tutoriels (style Apple, communs aux deux thèmes). */
const FIRSTRUN_URL = '/skylight-static/firstrun.js?v=0.6.52';
let FIRSTRUN = null;
const firstrun = () => (FIRSTRUN ? Promise.resolve(FIRSTRUN) : import(FIRSTRUN_URL).then((m) => { FIRSTRUN = m; return m; }));
const DASH = 'famille-home';

/* Version du code CHARGÉ, lue dans l'URL du module (`?v=` posé par l'intégration).
   Sert à détecter qu'une mise à jour a été installée pendant que l'onglet est
   ouvert : l'app se recharge alors d'elle-même, pour que l'utilisateur n'ait
   jamais à le faire. */
const SELF_VERSION = (String(import.meta.url).match(/[?&]v=([^&]+)/) || [])[1] || '';
const PROFILES = 'todo.profils';

let CORE = null;
let THEMES = null;
/* Clavier et fiches, comme Apple (14 déc. 2026, l'utilisateur : « dès qu'on ouvre un menu, le clavier rétrécit toute la modale…
   naviguer dans cette modale devient un enfer »). Sur iPad à l'horizontale, le clavier prend la moitié de l'écran : la fiche ne
   peut pas être plus grande que ce qui reste. Apple évite donc le clavier tant qu'on n'en a pas besoin :
   1. une fiche ne fait plus apparaître le clavier toute seule (sauf la recherche) : il vient quand on touche un champ ;
   2. glisser dans une fiche ferme le clavier (comme dans Notes ou Réglages) : toute la place revient.
   Sur un écran à souris ou au clavier physique, rien ne change. */
function shfKeyboardManners(win) {
  if (!win || win.__shfKbm) return;
  win.__shfKbm = 1;
  const doc = win.document;
  const coarse = () => win.matchMedia('(pointer:coarse)').matches;
  const TEXT = 'input:not([type]),input[type=text],input[type=search],input[type=email],input[type=number],input[type=tel],input[type=url],input[type=password],textarea';
  const DLG = '.sh,.pop,.panel,.ask,[role=dialog],dialog,.sheet';
  let tapEl = null;
  doc.addEventListener('pointerdown', (e) => { tapEl = e.composedPath()[0]; }, true);
  [win.HTMLInputElement.prototype, win.HTMLTextAreaElement.prototype].forEach((P) => {
    const f0 = P.focus;
    P.focus = function (...a) {
      try {
        if (coarse() && this.matches(TEXT)) {
          /* seule exception : la recherche (on l'ouvre pour taper) */
          const self = tapEl && (tapEl === this || (this.labels && [...this.labels].some((l) => l.contains(tapEl))));
          if (this.closest(DLG) && !self && this.id !== 'sq' && !this.hasAttribute('data-kbd')) return undefined;
        }
      } catch (e) { /* on laisse faire */ }
      return f0.apply(this, a);
    };
  });
  let y0 = null, from = null;
  doc.addEventListener('touchstart', (e) => { y0 = e.touches.length === 1 ? e.touches[0].clientY : null; from = e.composedPath()[0]; }, { passive: true, capture: true });
  doc.addEventListener('touchmove', (e) => {
    if (y0 === null || Math.abs(e.touches[0].clientY - y0) < 14) return;
    y0 = null;
    let a = doc.activeElement;
    while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    if (!a || !a.matches || !a.matches(TEXT) || !a.closest(DLG)) return;
    if (from && (from === a || (a.contains && a.contains(from)))) return;
    a.blur();
  }, { passive: true, capture: true });
}
shfKeyboardManners(window);
const SHF_TEXT = 'input:not([type]),input[type=text],input[type=search],input[type=email],input[type=number],input[type=tel],input[type=url],input[type=password],textarea,[contenteditable=""],[contenteditable=true]';
function shfIsText(el) { try { return !!(el && el.matches && el.matches(SHF_TEXT)); } catch (e) { return false; } }
/* un champ de saisie a-t-il le focus (dans l'app, ses ombres ou le cadre du style Apple) ? */
function shfEditing() {
  let a = document.activeElement;
  for (let i = 0; a && i < 12; i++) {
    if (a.shadowRoot && a.shadowRoot.activeElement) { a = a.shadowRoot.activeElement; continue; }
    if (a.localName === 'iframe') { try { a = a.contentDocument && a.contentDocument.activeElement; continue; } catch (e) { return false; } }
    break;
  }
  return shfIsText(a);
}
window.__shfKeyboardManners = shfKeyboardManners;

const ready = import(CORE_URL).then((m) => { CORE = m; return m; }).catch(() => null);
const themesReady = import(THEME_URL).then((m) => { THEMES = m; return m; }).catch(() => null);

/* Le nuancier de l'application (14 teintes vives, mêmes valeurs que
 * `COLORS` dans skylight-profiles-card.js). L'ordre est celui de la fiche
 * profil, pour qu'une couleur choisie ici se retrouve au même endroit. */
const OB_KEY = 'skylight.onboarding.v1';
const OB_COLORS = [
  '#2E9E63', '#A8D46A', '#4FC3D0', '#0F5F6E', '#4677A8', '#8E5BD9', '#D9548C',
  '#C2185B', '#C22F2F', '#E0622A', '#7A4B2A', '#A9762F', '#F5A623', '#2B3038',
];

/* Barre de Home Assistant, montrée quand le plein écran est désactivé sur un écran étroit
 * (téléphone) : c'est la barre que chaque page de HA affiche sur téléphone, avec son
 * bouton ☰ qui ouvre le menu de HA. En plein écran, elle disparaît. */
const HABAR_CSS = `.habar{display:none;box-sizing:border-box;flex:0 0 auto;height:calc(56px + var(--shf-bt,0px));
  padding:var(--shf-bt,0px) 4px 0;align-items:center;
  background:var(--app-header-background-color,var(--primary-color,#03a9f4));color:var(--app-header-text-color,#fff);
  border-bottom:var(--app-header-border-bottom,none);font-family:var(--ha-font-family-body,Roboto,system-ui,sans-serif)}
:host(.shf-bar) .habar{display:flex}
.habar button{flex:0 0 auto;width:48px;height:48px;margin:0;padding:0;border:0;border-radius:50%;background:none;color:inherit;
  display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.habar button:active{background:rgba(127,127,127,.22)}
.habar button:focus-visible{outline:2px solid currentColor;outline-offset:-4px}
.habar svg{width:24px;height:24px;fill:currentColor}
.habar span{margin-left:20px;font-size:20px;font-weight:400;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`;
const habarHtml = (title) => `<header class="habar"><button type="button" data-habar aria-label="Menu de Home Assistant">`
  + `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z"/></svg></button>`
  + `<span>${esc(title)}</span></header>`;

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toDataUri(url) {
  if (!url) return Promise.resolve(null);
  if (String(url).indexOf('data:') === 0) return Promise.resolve(url);
  return fetch(url, { credentials: 'same-origin' })
    .then((r) => r.blob())
    .then((b) => new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = () => res(null);
      fr.readAsDataURL(b);
    }))
    .catch(() => null);
}

const CSS = `
:host{--skylight-sans:var(--theme-sans,Figtree,system-ui,-apple-system,"Segoe UI",sans-serif);
  --skylight-serif:var(--theme-serif,Literata,"Iowan Old Style",Georgia,serif);
  display:block;height:var(--shf-h,100vh);overflow:hidden;background:#fff;color:#1F2328;
  font-family:var(--skylight-sans)}
.app{display:flex;box-sizing:border-box;height:var(--shf-h,100vh);overflow:hidden;background:#fff;padding-top:calc(var(--shf-sat,0px) + var(--shf-sag,0px))}
/* En kiosque, l'app se pose par-dessus la mise en page de HA : masquer la
   sidebar ne suffit pas, son conteneur garde une colonne de 255 px. */
:host(.skylight-kiosk){position:fixed;inset:0;width:100vw;height:var(--shf-h,100vh);z-index:9999}
.main{flex:1 1 auto;min-width:0;height:100%;display:flex;flex-direction:column;overflow:hidden}
.body{position:relative;flex:1 1 auto;min-height:0;overflow:hidden}
.view{position:absolute;inset:0;display:none}
.view.on{display:block}
.placeholder{height:100%;display:grid;place-items:center;padding:32px;text-align:center;color:#8A8F9C;font-size:14px;line-height:1.5}
.err{padding:24px;color:#D9534F;font-size:13px;line-height:1.5}
.loading{height:100%;display:grid;place-items:center;color:#8A8F9C;font-size:13px}
/* le placeholder de chargement disparait des qu'une vue est montee */
.body:has(.view.on) > .loading{display:none}
.logo img{width:100%;height:100%;display:block;object-fit:cover;border-radius:inherit}
/* Le tronc commun ne bascule contour/plein que sous 900 px : sur grand écran,
   les deux dessins s'afficheraient l'un sous l'autre. */
.rail .ri svg.fl,.tabbar .ri svg.fl{display:none}
.rail .ri.on svg.fl,.tabbar .ri.on svg.fl{display:block}
.rail .ri.on svg.ov,.tabbar .ri.on svg.ov{display:none}
/* ---------- installation (onboarding) — porté de maquettes/onboarding_exemple ---------- */
.onb{min-height:100vh;display:flex;flex-direction:column;background:#FAF9F7;color:#1B1B1D;
  font-family:Figtree,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  -webkit-font-smoothing:antialiased;
  --o-ink:#1B1B1D;--o-ink2:#3C3C3E;--o-muted:#8B8B90;--o-muted2:#A8A8AC;
  --o-line:#EBE8E3;--o-line2:#E4E1DB;--o-blue:#007AFF;--o-blue2:#0A66D6;
  --o-blue050:#F4F8FE;--o-blue100:#E3EDFD;--o-blue200:#CFE0FB;--o-lav:#E4DBFC;
  --o-sand:#FDE2CB;--o-mint:#D6F0DE;--o-green:#34C759;--o-red:#F66951;
  --o-card:#fff;--o-shadow:0 1px 2px rgba(28,28,30,.04),0 10px 30px rgba(28,32,45,.06);
  --o-soft:0 18px 50px rgba(30,55,110,.10)}
.o-previewbar{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 14px;background:#1B1B1D;color:#F5F3EF;font-size:12px;font-weight:600;line-height:1.3;z-index:60}
.o-previewbar span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.o-previewbar button{border:0;border-radius:999px;background:rgba(255,255,255,.16);color:#fff;font:inherit;font-size:12px;font-weight:700;padding:6px 12px;cursor:pointer;flex:0 0 auto}
.o-pvnav{display:flex;align-items:center;gap:8px}
.o-pvnav b{font-size:11.5px;font-weight:600;letter-spacing:.02em;opacity:.85;white-space:nowrap}
.o-pvnav button{width:26px;height:26px;padding:0;display:grid;place-items:center;font-size:16px;line-height:1}
.o-screen{animation:oStep .32s cubic-bezier(.2,.8,.2,1) both}
@keyframes oStep{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.o-screen{animation:none}}
.onb.preview .o-wrap{min-height:calc(100vh - 38px)}
.onb .nm,.onb .nm b{font-family:inherit;letter-spacing:inherit}\n.o-wrap{min-height:100vh;display:flex;flex-direction:column;max-width:1024px;margin:0 auto;width:100%}
.o-screen{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}
.o-left{display:none}
.o-right{flex:1 1 auto;display:flex;flex-direction:column;min-height:0;padding:0 24px}
.o-content{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}
.o-prog{display:flex;gap:6px;justify-content:center;padding:14px 0 4px}
.o-prog.left{justify-content:flex-start;padding-left:0}
.o-prog i{display:block;width:26px;height:4px;border-radius:2px;background:#DEDBD6}
.o-prog i.on{background:var(--o-blue)}
.o-h1{font-size:34px;line-height:1.206;letter-spacing:.006em;font-weight:700;margin:0;color:var(--o-ink)}
.o-h1.sm{font-size:30px}
.o-sub{font-size:17px;line-height:1.38;letter-spacing:-.01em;color:var(--o-muted);margin:12px 0 0;font-weight:400}
.o-sub.tight{font-size:15.5px;line-height:1.4}
.o-eyebrow{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--o-muted2);font-weight:600}
.o-appicon{border-radius:22%;overflow:hidden;box-shadow:0 6px 18px rgba(0,90,220,.18);display:block}
.o-btn{display:flex;align-items:center;justify-content:center;height:52px;border-radius:26px;background:var(--o-blue);color:#fff;
  font:inherit;font-size:17px;font-weight:600;letter-spacing:-.01em;box-shadow:0 1px 2px rgba(16,24,40,.08);width:100%;border:0;cursor:pointer}
.o-btn:active{transform:scale(.985)}
.o-btn.ghost{background:transparent;color:var(--o-blue);box-shadow:none;font-weight:500}
.o-btn.dim{background:#E8E6E2;color:#A9A7A4;box-shadow:none}
.o-btn.soft{background:var(--o-blue100);color:var(--o-blue2);box-shadow:none}
.o-btnrow{display:flex;gap:10px;align-items:center}
.o-back{flex:0 0 auto;width:96px;height:52px;display:flex;align-items:center;justify-content:center;font-size:17px;color:var(--o-muted);font-weight:500;letter-spacing:-.01em;background:none;border:0;font-family:inherit;cursor:pointer}
.o-foot{flex:0 0 auto;padding:0;margin-top:auto}
.o-legal{text-align:center;font-size:13px;color:var(--o-muted2);margin-top:12px;letter-spacing:-.005em}
.o-link{display:block;text-align:center;font-size:15px;color:var(--o-blue);font-weight:500;margin-top:14px;background:none;border:0;font-family:inherit;cursor:pointer;width:100%}
.o-benefits{display:flex;flex-direction:column;gap:16px;margin-top:22px;text-align:left;width:100%}
.o-ben{display:flex;gap:13px;align-items:flex-start}
.o-ben .ic{flex:0 0 auto;width:38px;height:38px;border-radius:12px;background:var(--o-blue100);display:flex;align-items:center;justify-content:center}
.o-ben .tx{font-size:15px;line-height:1.32;color:var(--o-ink2);letter-spacing:-.008em}
.o-ben .tx b{font-weight:650;color:var(--o-ink);font-size:15.5px;display:block;margin-bottom:1px;letter-spacing:-.012em}
.o-field{margin-top:22px}
.o-field .lab{font-size:13px;font-weight:600;color:var(--o-ink2);letter-spacing:-.005em;margin:0 0 7px 2px}
.o-input{height:54px;border-radius:15px;background:#fff;border:1.5px solid var(--o-line2);display:flex;align-items:center;padding:0 16px;
  font-family:inherit;font-size:17px;letter-spacing:-.012em;color:var(--o-ink);box-shadow:0 1px 2px rgba(28,28,30,.03);width:100%;outline:none}
.o-input:focus{border-color:var(--o-blue);box-shadow:0 0 0 3.5px rgba(0,122,255,.12)}
.o-input::placeholder{color:#B4B2AE}
.o-preview{margin-top:14px;background:#fff;border:1px solid var(--o-line);border-radius:16px;padding:13px 15px;display:flex;align-items:center;gap:12px;box-shadow:0 6px 18px rgba(28,32,45,.045)}
.o-preview .meta{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--o-muted2);font-weight:600;margin-top:2px}
.o-preview .nm{font-size:16px;font-weight:650;letter-spacing:-.015em}
.o-av{border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:650;letter-spacing:-.01em;flex:0 0 auto}
.o-people{display:flex;flex-direction:column;gap:8px;margin-top:16px}
.o-prow{display:flex;align-items:center;gap:11px;background:#fff;border:1px solid var(--o-line);border-radius:15px;padding:8px 12px 8px 10px;box-shadow:0 1px 2px rgba(28,28,30,.025);cursor:pointer;transition:border-color .15s,box-shadow .15s}
.o-prow.editing{border-color:var(--o-blue);box-shadow:0 0 0 3px rgba(10,124,255,.12)}
.o-prow .edit{width:26px;height:26px;border-radius:50%;background:#F2F0EC;display:grid;place-items:center;flex:0 0 26px;border:0;cursor:pointer;padding:0}
.o-prow .edit:hover{background:#E8E6E2}
.o-edithead{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-size:13px;color:#5B6472;letter-spacing:-.005em}
.o-edithead button{background:none;border:0;color:var(--o-blue);font:inherit;font-size:13px;font-weight:600;cursor:pointer;padding:4px}
.plus.save{background:var(--o-blue)}
.plus:disabled{opacity:.45;cursor:default}
.o-prow .nm{font-size:15.5px;font-weight:650;letter-spacing:-.012em;line-height:1.15}
.o-prow .sub{font-size:12.5px;color:var(--o-muted);letter-spacing:-.004em;margin-top:2px}
.o-prow .x{width:26px;height:26px;border-radius:50%;background:#F2F0EC;display:flex;align-items:center;justify-content:center;flex:0 0 auto;border:0;cursor:pointer}
.o-addzone{margin-top:14px;background:#fff;border:1px solid var(--o-line);border-radius:18px;padding:14px;box-shadow:0 8px 24px rgba(28,32,45,.05)}
.o-addzone .row1{display:flex;gap:10px;align-items:center}
.o-addzone .mini{height:44px;border-radius:12px;border:1.5px solid var(--o-line2);display:flex;align-items:center;padding:0 13px;font-size:15.5px;color:var(--o-ink);flex:1 1 auto;letter-spacing:-.01em;background:none;font-family:inherit;outline:none;min-width:0}
.o-addzone .mini::placeholder{color:#B4B2AE}
.o-addzone .mini:focus{border-color:var(--o-blue)}
.o-addzone .plus{width:32px;height:32px;border-radius:50%;background:var(--o-blue100);display:grid;place-items:center;border:0;cursor:pointer;flex:0 0 32px}
.o-addzone .plus.save{background:var(--o-blue)}
.o-addzone .plus.save svg path{stroke:#fff}
.o-addzone .plus:disabled{opacity:.45;cursor:default}
.o-swatches{display:flex;gap:6px;margin-top:12px;flex-wrap:wrap;align-items:center}

.o-sw{width:26px;height:26px;border-radius:50%;flex:0 0 auto;display:flex;align-items:center;justify-content:center;position:relative;border:0;cursor:pointer;padding:0}
.o-sw.on::after{content:"";width:26px;height:26px;border-radius:50%;border:2px solid rgba(255,255,255,.95);position:absolute;inset:0;box-shadow:0 0 0 2px rgba(28,28,30,.10)}
.o-togglerow{display:flex;align-items:center;justify-content:space-between;margin-top:14px;padding-top:12px;border-top:1px solid #F1EFEB;gap:12px}
.o-togglerow .lab{font-size:13.5px;color:var(--o-ink2);letter-spacing:-.008em;max-width:210px;line-height:1.25;text-align:left}
.o-tg{width:48px;height:29px;border-radius:15px;background:#E3E1DD;position:relative;flex:0 0 auto;border:0;cursor:pointer;padding:0}
.o-tg.on{background:var(--o-blue)}
.o-tg::after{content:"";position:absolute;top:2.5px;left:2.5px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2)}
.o-tg.on::after{left:21.5px}
.o-selrow{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid var(--o-line);border-radius:15px;padding:11px 12px;box-shadow:0 1px 2px rgba(28,28,30,.025);position:relative;flex-wrap:wrap}
.o-selrow .nm{font-size:15.5px;font-weight:650;letter-spacing:-.012em}
.o-selrow .sub{font-size:12px;color:var(--o-muted);margin-top:1px}
.o-select{-webkit-appearance:none;appearance:none;border:1px solid #DCE8FA;background:var(--o-blue050);color:var(--o-blue2);border-radius:11px;
  padding:7px 26px 7px 9px;font-family:inherit;font-size:12.5px;font-weight:600;letter-spacing:-.008em;cursor:pointer;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='9' height='6' viewBox='0 0 9 6'><path d='M1 1.2 4.5 4.8 8 1.2' stroke='%230A66D6' stroke-width='1.7' fill='none' stroke-linecap='round'/></svg>");
  background-repeat:no-repeat;background-position:right 9px center}
.o-select.alt{background-color:#F7F5F1;border-color:#EAE7E2;color:#8B8B90;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='9' height='6' viewBox='0 0 9 6'><path d='M1 1.2 4.5 4.8 8 1.2' stroke='%238B8B90' stroke-width='1.7' fill='none' stroke-linecap='round'/></svg>")}
.o-callist{flex:1 1 100%;display:flex;gap:8px;align-items:center;margin-top:2px}
.o-callist .o-select{flex:1 1 auto;font-size:13px;padding:8px 26px 8px 10px}
.o-calrow{display:flex;flex-direction:column;gap:8px;padding:12px 0;border-top:1px solid #F1EFEB}
.o-calrow:first-child{border-top:0}
.o-calhead{display:flex;align-items:center;gap:10px}
.o-calname{font-size:15px;font-weight:650}
.o-calsrc{font-size:12.5px;color:#8B8B90;margin-top:1px}
.o-calchips{display:flex;gap:6px;flex-wrap:wrap}
.o-chip{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px 0 6px;border-radius:999px;border:1px solid #E3E7EE;background:#fff;font:inherit;font-size:12px;font-weight:600;color:#5B6472;cursor:pointer}
.o-chip .av{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:9.5px;font-weight:700}
.o-chip.on{border-color:#007AFF;background:#F4F8FE;color:#0A66D6}
.o-ways{display:grid;gap:10px;margin-top:16px}
.o-way{display:flex;align-items:center;gap:12px;border:1px solid #EBE8E3;border-radius:14px;padding:12px 14px;background:#fff}
.o-way .ic{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;font-size:19px;background:#F5F3EF;flex:0 0 38px}
.o-way .nm{font-size:14.5px;font-weight:650}
.o-way .sub{font-size:12.5px;color:#8B8B90;margin-top:1px}
.o-way .go{margin-left:auto;flex:0 0 auto}
.o-mask{position:absolute;inset:0;background:rgba(24,24,28,.42);display:grid;place-items:center;padding:18px;z-index:6}
.o-mask .box{background:#fff;border-radius:20px;max-width:460px;padding:20px 22px;box-shadow:0 24px 60px rgba(20,20,30,.3)}
.o-mask h3{margin:0 0 8px;font-size:17px}
.o-mask p{margin:0 0 8px;font-size:13px;color:#5B6472;line-height:1.5}
.o-mask .btns{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
.o-inp{width:100%;height:44px;margin-top:8px;border:1.5px solid #E0DCD6;border-radius:12px;padding:0 13px;font:inherit;font-size:14.5px;background:#fff}
.o-hint2{font-size:11.8px;color:#8B8B90;margin:7px 0 0;line-height:1.4}
.o-btn.ghost{background:none;color:#6B6B70}
.o-table{margin-top:22px;background:#fff;border:1px solid var(--o-line);border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(28,32,45,.055)}
.o-table .r{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-top:1px solid #F2F0EC;font-size:15px;letter-spacing:-.01em;color:var(--o-ink2)}
.o-table .r:first-child{border-top:0}
.o-table .n{font-size:15px;font-weight:650;color:var(--o-ink);font-variant-numeric:tabular-nums;background:#F5F3EF;border-radius:8px;min-width:30px;height:26px;display:flex;align-items:center;justify-content:center;padding:0 7px}
.o-pillsum{display:inline-flex;align-items:center;gap:8px;background:#fff;border:1px solid var(--o-line);border-radius:999px;padding:10px 16px;font-size:14.5px;color:var(--o-ink2);letter-spacing:-.01em;box-shadow:0 4px 14px rgba(28,32,45,.05);white-space:nowrap}
.o-pillsum b{font-weight:650;color:var(--o-ink)}
.o-dotsep{width:3px;height:3px;border-radius:50%;background:#CFCCC7;flex:0 0 3px}
.o-check{width:84px;height:84px;border-radius:50%;background:var(--o-green);display:flex;align-items:center;justify-content:center;box-shadow:0 14px 34px rgba(52,199,89,.28);position:relative}
.o-check::after{content:"";position:absolute;inset:-14px;border-radius:50%;background:rgba(52,199,89,.10)}
.o-err{background:#FDECEA;color:#8A1F1A;border-radius:12px;padding:10px 12px;font-size:13px;margin-top:14px}
.o-footrow{display:flex;gap:10px;align-items:center}
.o-phone-only{display:flex;flex-direction:column;align-items:center}
.o-ready-body{display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:18px}
.o-ready{position:relative;width:100%;max-width:430px;margin:0 auto;padding:10px}
.o-ready-back{position:absolute;inset:24px -6px -6px 24px;border-radius:24px;background:linear-gradient(180deg,#F4F8FE,#EAF2FD)}
.o-ready-card{position:relative;background:#fff;border-radius:20px;padding:12px;box-shadow:0 18px 50px rgba(24,44,84,.12),0 2px 6px rgba(24,44,84,.05)}
.o-ready-top{display:flex;align-items:baseline;justify-content:space-between;padding:2px 4px 10px;font-size:15px;font-weight:700;letter-spacing:-.02em}
.o-ready-top span{font-size:12px;color:var(--o-muted2);font-weight:600;font-variant-numeric:tabular-nums}
.o-ready-cols{display:grid;gap:8px}
.o-rcol{background:#FBFAF8;border:1px solid #F1EFEB;border-radius:13px;padding:8px;display:flex;flex-direction:column;gap:6px}
.o-rhead{display:flex;align-items:center;gap:5px;min-width:0}
.o-rhead b{font-size:10px;font-weight:650;letter-spacing:-.005em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.o-rstar{margin-left:auto;display:flex;align-items:center;opacity:.8}
.o-rtile{background:#fff;border-radius:9px;padding:6px;display:flex;flex-direction:column;gap:4px;box-shadow:0 3px 8px rgba(28,40,70,.05)}
.o-rtile i{display:block;height:13px;border-radius:4px}
.o-rtile i.g{height:7px;background:#F1F4F9;width:72%}
.o-rtile i.g.short{width:54%}
.o-ready-check{position:absolute;top:-14px;right:-10px;width:64px;height:64px;box-shadow:0 12px 28px rgba(52,199,89,.32)}
.o-ready-check svg{width:30px;height:30px}
.o-welcome{flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding-top:22px}
.o-welcome-foot{margin-top:28px;width:100%;max-width:420px;display:flex;flex-direction:column;align-items:center}

/* illustrations (tablette) */
.o-appprev{background:#fff;border:1px solid var(--o-line);border-radius:20px;box-shadow:var(--o-shadow);padding:15px 16px 14px;overflow:hidden;width:100%}
.o-appprev .top{display:flex;align-items:flex-start;justify-content:space-between}
.o-appprev .nm{font-size:19px;font-weight:700;letter-spacing:-.02em}
.o-appprev .clock{font-size:19px;font-weight:600;letter-spacing:-.02em;color:var(--o-muted2);font-variant-numeric:tabular-nums}
.o-appprev .pills{display:flex;gap:6px;margin-top:11px;flex-wrap:wrap}
.o-ppill{display:flex;align-items:center;gap:6px;background:#F7F5F1;border-radius:999px;padding:4px 9px 4px 4px;font-size:11.5px;color:var(--o-ink2);letter-spacing:-.005em}
.o-appprev .cols{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:13px}
.o-daycol{background:#FBFAF8;border:1px solid #F1EFEB;border-radius:12px;padding:8px}
.o-daycol .d{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--o-muted2);font-weight:600;margin-bottom:7px;display:flex;justify-content:space-between}
.o-ev{height:20px;border-radius:6px;margin-bottom:5px}
.o-ev:last-child{margin-bottom:0}
.o-cols3{display:grid;grid-template-columns:repeat(3,1fr);gap:11px;padding:16px;border-radius:22px;background:linear-gradient(180deg,#F4F8FE,#EEF4FD);width:100%}
.o-col3{display:flex;flex-direction:column;gap:7px;align-items:stretch}
.o-col3 .h{display:flex;align-items:center;gap:5px;font-size:10.5px;font-weight:650;letter-spacing:-.005em;color:var(--o-ink2);opacity:.9}
.o-col3 .tile{background:#fff;border-radius:11px;padding:7px;box-shadow:0 6px 16px rgba(28,40,70,.07);display:flex;flex-direction:column;gap:4px}
.o-col3 .star{align-self:flex-start;background:#fff;border-radius:999px;padding:3px 7px;font-size:10px;font-weight:650;color:var(--o-ink2);box-shadow:0 4px 10px rgba(28,40,70,.08);display:flex;align-items:center;gap:3px}
.o-week{background:#fff;border:1px solid var(--o-line);border-radius:20px;box-shadow:var(--o-shadow);padding:14px;width:100%}
.o-week .head{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px}
.o-week .hd{text-align:center;font-size:10px;letter-spacing:.07em;text-transform:uppercase;color:var(--o-muted2);font-weight:600}
.o-week .med{width:26px;height:26px;border-radius:50%;background:var(--o-red);color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;margin:4px auto 0;box-shadow:0 5px 12px rgba(246,105,81,.32)}
.o-week .cells{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.o-week .c{background:#FBFAF8;border:1px solid #F2F0EC;border-radius:10px;height:74px;padding:6px;display:flex;flex-direction:column;gap:4px}
.o-week .c.hi{background:#F6FAFF;border-color:#E3EDFD}
.o-illu-panel{background:linear-gradient(180deg,#F4F8FE,#EDF4FD);border-radius:24px;padding:16px;width:100%}

/* feuille de choix (remplace les menus natifs) */
.o-sheetwrap{position:fixed;inset:0;z-index:90;display:flex;align-items:flex-end;justify-content:center}
.o-sheet-backdrop{position:absolute;inset:0;background:rgba(20,20,25,.28);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px)}
.o-sheet{position:relative;width:100%;max-width:520px;max-height:84vh;overflow:auto;background:#fff;border-radius:22px 22px 0 0;padding:10px 12px 14px;box-shadow:0 -12px 50px rgba(0,0,0,.22);animation:o-sheet-in .22s cubic-bezier(.2,.8,.2,1)}
@keyframes o-sheet-in{from{transform:translateY(22px);opacity:.5}to{transform:none;opacity:1}}
.o-sheet-grab{width:36px;height:4px;border-radius:2px;background:#D8D6D2;margin:2px auto 10px}
.o-sheet-title{font-size:17px;font-weight:650;letter-spacing:-.015em;text-align:center;margin:2px 0 2px}
.o-sheet-sub{font-size:12.5px;color:var(--o-muted);text-align:center;margin-bottom:10px;line-height:1.3}
.o-sheet-list{display:flex;flex-direction:column;gap:2px;margin-top:4px}
.o-sheet-opt{display:flex;align-items:center;gap:10px;width:100%;padding:12px 10px;border-radius:13px;background:none;border:0;text-align:left;font-family:inherit;cursor:pointer}
.o-sheet-opt:hover,.o-sheet-opt.on{background:#F5F7FA}
.o-sheet-opt .tx{flex:1 1 auto;display:flex;flex-direction:column;gap:2px;min-width:0}
.o-sheet-opt .tx b{font-size:15.5px;font-weight:600;letter-spacing:-.012em;color:var(--o-ink)}
.o-sheet-opt .tx span{font-size:12.5px;color:var(--o-muted);line-height:1.3}
.o-sheet-opt svg{flex:0 0 auto}
.o-sheet-empty{padding:16px 10px;font-size:13px;color:var(--o-muted);text-align:center;line-height:1.35}
.o-sheet-cancel{margin-top:8px;width:100%;height:50px;border-radius:13px;background:#F2F0EC;border:0;font-family:inherit;font-size:16px;font-weight:600;color:var(--o-ink);cursor:pointer}
button.o-select{display:inline-flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
@keyframes o-sheet-pop{from{transform:scale(.97);opacity:.5}to{transform:none;opacity:1}}
@media (min-width:900px){
  .o-phone-only{display:none}
  .o-welcome{align-items:flex-start;text-align:left}
  .o-welcome-foot{align-items:flex-start}
  .o-welcome-foot .o-btn{max-width:300px}
  .o-welcome-foot .o-legal{text-align:left;margin-left:4px}
  .o-br{display:none}
  .o-ready-body{align-items:flex-start;text-align:left}
  .o-content{justify-content:center}
  .o-sheetwrap{align-items:center}
  .o-sheet{border-radius:22px;max-width:420px;padding:14px 14px 16px;animation:o-sheet-pop .18s cubic-bezier(.2,.8,.2,1)}
  .o-sheet-grab{display:none}
  .o-wrap{max-width:1120px}
  .o-screen{display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:clamp(24px,4vw,56px);align-items:stretch;padding:0 clamp(24px,3vw,48px);min-height:calc(100vh - 24px)}
  .o-left{display:flex;align-items:center;justify-content:center;min-width:0}
  .o-right{padding:36px 0 8px;justify-content:flex-start;min-height:0}
  .o-foot{padding:0}
  .o-h1{font-size:35px}
}
@media (max-width:899px){
  .o-split-phone{display:flex;flex-direction:column}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

/* ---------- v2 : pages provisoires ---------- */
.v2page{height:100%;overflow:auto;padding:28px 24px;box-sizing:border-box}
.v2page h1{font-family:var(--skylight-serif,Georgia,serif);font-size:26px;margin:0 0 6px}
.v2note{font-size:12.5px;color:#8A8F9C;margin:16px 0 0;line-height:1.5}
.v2list{list-style:none;padding:0;margin:18px 0 0;display:grid;gap:8px;max-width:720px}
.v2list li{display:flex;align-items:center;gap:12px;background:#F6F8FB;border-radius:14px;padding:12px 16px;font-size:15px}
.v2list .dot{width:26px;height:26px;border-radius:50%;flex:0 0 26px}
.v2list .cal{margin-left:auto;font-size:12px;color:#8A8F9C;font-family:ui-monospace,monospace}
.v2empty{color:#8A8F9C;margin:18px 0}
`;


/* Écran qui ne se soulève plus (14 déc. 2026, « je peux toujours soulever toute l'interface »).
   Dans l'app Home Assistant de l'iPhone, la page entière est posée dans une couche qui défile et
   rebondit, et le réglage CSS « overscroll-behavior » ne l'arrête pas toujours. Au premier
   mouvement du doigt, on regarde si un élément sous le doigt peut vraiment défiler dans ce sens
   (une colonne, une liste, le tableau des repas…). Si oui, le geste lui appartient ; sinon, on
   l'annule : rien d'autre ne bouge, et la page ne se soulève plus. Les gestes propres à l'app
   (glisser les jours, tirer pour recharger) reçoivent toujours le doigt. */
/* Clavier de l'iPhone dans le style Apple (cadre) : pour montrer le champ touché, iOS fait défiler
   la page DU CADRE elle-même, et même ses conteneurs « overflow:hidden », bien au-delà de leur
   contenu. Le panneau n'en voit rien : l'app remontait sous l'heure et le fond noir de l'app
   apparaissait au-dessus du clavier. L'app ne défile jamais à ce niveau-là (seules ses listes
   défilent) : on remet donc à zéro tout défilement de la page du cadre et de ses conteneurs fixes,
   à chaque défilement et pendant l'animation du clavier. */
function shfPin(win) {
  if (!win || win.__shfPin) return;
  const doc = win.document;
  const fix = () => {
    try {
      if (win.scrollX || win.scrollY) win.scrollTo(0, 0);
      for (const e of [doc.documentElement, doc.body]) {
        if (e && (e.scrollTop || e.scrollLeft)) { e.scrollTop = 0; e.scrollLeft = 0; }
      }
    } catch (e) { /* cadre fermé */ }
  };
  const onScroll = (ev) => {
    const t = ev.target;
    if (t === doc || t === doc.documentElement || t === doc.body || t === win) { fix(); return; }
    /* un conteneur qui ne doit pas défiler (overflow hidden/clip) : iOS seul l'a fait bouger */
    if (t && t.nodeType === 1 && (t.scrollTop || t.scrollLeft)) {
      /* axe par axe : une rangée qui défile en largeur (colonnes, repas) reste libre en largeur */
      const cs = win.getComputedStyle(t), no = (o) => o === 'hidden' || o === 'clip';
      if (t.scrollTop && no(cs.overflowY)) t.scrollTop = 0;
      if (t.scrollLeft && no(cs.overflowX)) t.scrollLeft = 0;
    }
  };
  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
  win.addEventListener('scroll', fix, { passive: true });
  if (win.visualViewport) {
    win.visualViewport.addEventListener('scroll', fix);
    win.visualViewport.addEventListener('resize', fix);
  }
  /* pendant que le clavier monte (≈ ½ s), iOS peut redéfiler : on repasse derrière lui */
  doc.addEventListener('focusin', () => { for (const t of [0, 60, 160, 320, 520, 800]) setTimeout(fix, t); }, true);
  win.__shfPin = fix;
}

function shfNoBounce(doc) {
  if (!doc || doc.__shfNoBounce) return;
  const win = doc.defaultView || window;
  let x0 = 0, y0 = 0, decided = false, block = false;
  const canScroll = (el, dx, dy) => {
    if (!el || el.nodeType !== 1) return false;
    const cs = win.getComputedStyle(el);
    if (Math.abs(dy) >= Math.abs(dx)) {
      if (!/(auto|scroll)/.test(cs.overflowY) || el.scrollHeight <= el.clientHeight + 1) return false;
      return dy > 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1;
    }
    if (!/(auto|scroll)/.test(cs.overflowX) || el.scrollWidth <= el.clientWidth + 1) return false;
    return dx > 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
  };
  doc.addEventListener('touchstart', (e) => {
    decided = false; block = false;
    if (e.touches.length !== 1) { decided = true; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true, capture: true });
  doc.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 1) return;
    if (!decided) {
      const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
      decided = true;
      const path = e.composedPath ? e.composedPath() : [e.target];
      const t = path[0];
      const field = t && t.nodeType === 1 && t.matches && t.matches('input[type=range],textarea');
      block = !field && !path.some((el) => el !== doc.documentElement && el !== doc.body && canScroll(el, dx, dy));
    }
    if (block && doc.__shfOn !== false && e.cancelable) e.preventDefault();
  }, { passive: false, capture: true });
  doc.__shfNoBounce = true;
}

class FamillePanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._built = false;
    this._view = 'accueil';
    this._mounted = {};
    this._profiles = [];
    this._cfgs = {};
  }

  set panel(v) { this._panel = v; }
  set route(v) { this._route = v; }
  set narrow(v) { this._narrow = v; this._syncBar(); }

  _trace(msg) {
    try { (window.__familleTrace = window.__familleTrace || []).push(String(msg)); } catch (e) { /* ignore */ }
  }

  set hass(h) {
    this._hass = h;
    this._proxy = null;
    if (!this._built) { this._built = true; this._init(); }
    const ph = this._appHass();
    for (const m of Object.values(this._mounted)) {
      if (m && m.el) { try { m.el.hass = ph; } catch (e) { /* ignore */ } }
    }
    this._pushApp();
    this._syncKiosk();
    this._fitSoon();
    this._subscribeChanges();
  }

  /* Le serveur prévient à chaque enregistrement (autre appareil, autre thème, échéance de 4 h) :
     on relit les données, et les vues ouvertes se mettent à jour d'elles-mêmes. */
  _subscribeChanges() {
    const conn = this._hass && this._hass.connection;
    if (!conn || this._subConn === conn) return;
    this._subConn = conn;
    try {
      this._subOff = conn.subscribeMessage(() => {
        clearTimeout(this._subT);
        this._subT = setTimeout(() => this._refreshData(), 250);
      }, { type: 'skylight_hub_family/subscribe' });
      if (this._subOff && this._subOff.catch) this._subOff.catch(() => { this._subConn = null; });
    } catch (e) { this._subConn = null; }
  }

  /* ---------- hauteur et zones de sécurité ----------
   * Le panneau prend exactement la hauteur visible sous son bord haut : ni plus (la barre
   * d'onglets passait sous le bas de l'écran et toute la page glissait dans l'app
   * Home Assistant), ni moins. Les marges de l'encoche et de la barre d'accueil sont
   * transmises au style Apple, dont le cadre ne les voit pas (env() vaut 0 dans un iframe). */
  connectedCallback() {
    shfNoBounce(document);
    document.__shfOn = true;
    if (!this._onFit) {
      this._onFit = () => this._fitSoon();
      /* Un champ touché (style Skylight ici, style Apple dans le cadre) : le clavier monte en
         ≈ ½ s et iOS fait défiler la page pendant ce temps. On recale l'app tout au long. */
      this._onFocusKb = () => this._kbBurst();
      document.addEventListener('focusin', this._onFocusKb, true);
      document.addEventListener('focusout', this._onFocusKb, true);
      window.addEventListener('resize', this._onFit);
      window.addEventListener('orientationchange', this._onFit);
      /* Tablette tactile : au premier toucher, l'app passe en vrai plein écran (barres d'Android masquées). */
      this._onTouchFs = () => this._touchFullscreen();
      document.addEventListener('pointerup', this._onTouchFs, true);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', this._onFit);
        window.visualViewport.addEventListener('scroll', this._onFit);
        window.addEventListener('scroll', this._onFit, { passive: true });
      }
    }
    this._fitSoon();
  }

  /* iPad, iPhone : sur iOS, tirer l'écran fait « rebondir » toute la page de Home Assistant,
     même quand rien n'y défile, et découvre son fond noir sous l'app. Tant que l'app est
     ouverte, la page ne rebondit plus (le défilement se fait dans les listes de l'app) et
     son fond prend la couleur de l'app : rien de noir ne peut apparaître. */
  _lockRoot() {
    let st = document.getElementById('shf-root-lock');
    if (!st) {
      st = document.createElement('style');
      st.id = 'shf-root-lock';
      document.head.appendChild(st);
    }
    let bg = '';
    try {
      const fd = this._frame && this._frame.isConnected && this._frame.contentDocument;
      if (fd && fd.body) bg = getComputedStyle(fd.body).backgroundColor;
    } catch (e) { /* cadre pas encore prêt */ }
    if (!bg || bg === 'rgba(0, 0, 0, 0)') {
      const el = this.shadowRoot && (this.shadowRoot.querySelector('.app') || this.shadowRoot.firstElementChild);
      for (const x of [el, this]) {
        if (!x) continue;
        const c = getComputedStyle(x).backgroundColor;
        if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') { bg = c; break; }
      }
    }
    const css = 'html,body{overscroll-behavior:none!important}' + (bg ? `html,body{background-color:${bg}!important}` : '');
    if (st.textContent !== css) st.textContent = css;
  }

  _unlockRoot() {
    const st = document.getElementById('shf-root-lock');
    if (st) st.remove();
  }

  _fitSoon() {
    if (this._fitRaf) return;
    this._fitRaf = requestAnimationFrame(() => { this._fitRaf = 0; this._fit(); });
  }

  _kbBurst() {
    for (const t of [0, 50, 120, 250, 400, 600, 900, 1300]) setTimeout(() => this._fit(), t);
  }

  /* Clavier de l'iPhone : pour montrer le champ, iOS fait défiler la page de Home Assistant
     elle-même, ou l'un des conteneurs de HA autour de l'app, même s'ils ne défilent jamais
     d'habitude. L'app remontait alors sous l'heure et le fond noir apparaissait sous elle.
     Rien autour de l'app ne doit défiler : on remet tout à zéro, de l'app jusqu'à la page. */
  _unscroll() {
    const moved = [];
    try {
      if (window.scrollX || window.scrollY) { moved.push('page ' + Math.round(window.scrollY)); window.scrollTo(0, 0); }
      let n = this;
      while (n) {
        n = n.assignedSlot || n.parentNode || n.host || null;
        if (n && n.nodeType === 1 && (n.scrollTop || n.scrollLeft)) {
          moved.push((n.localName || '?') + ' ' + Math.round(n.scrollTop));
          n.scrollTop = 0; n.scrollLeft = 0;
        }
      }
    } catch (e) { /* rien */ }
    return moved;
  }

  _fit() {
    if (!this.isConnected) return;
    const moved = this._unscroll();
    let probe = document.getElementById('skylight-safe-probe');
    if (!probe) {
      probe = document.createElement('div');
      probe.id = 'skylight-safe-probe';
      probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;'
        /* L'app Home Assistant transmet les marges de l'écran dans --app-safe-area-inset-* ;
           env() peut y valoir 0. On lit donc d'abord ses variables, comme le fait HA lui-même. */
        + 'padding-top:var(--app-safe-area-inset-top,env(safe-area-inset-top,0px));'
        + 'padding-bottom:var(--app-safe-area-inset-bottom,env(safe-area-inset-bottom,0px))';
      document.body.appendChild(probe);
    }
    const cs = getComputedStyle(probe);
    const safeTop = parseFloat(cs.paddingTop) || 0;
    const safeBottom = parseFloat(cs.paddingBottom) || 0;
    const kiosk = this.classList.contains('skylight-kiosk');
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    /* Clavier ouvert (iPhone) : la partie visible de l'écran rétrécit et iOS la fait glisser
       vers le haut. L'app suit cette partie visible — elle s'arrête au-dessus du clavier et
       se décale d'autant — au lieu de garder la taille de l'écran entier : sinon tout
       remontait sous l'heure et un fond noir apparaissait au-dessus du clavier. */
    const vv = window.visualViewport;
    /* Android (app HA) : la fenêtre elle-même rapetisse quand le clavier monte. On garde la
       hauteur d'avant pour que l'app ne rétrécisse pas, le clavier passe par-dessus. */
    const vw = window.innerWidth || 0;
    const ed = shfEditing();
    if (!ed || vw !== this._fullW) { this._fullW = vw; this._fullVh = vh; }
    const shrunk = ed && this._fullVh && vh < this._fullVh - 120;
    const kb = !!(vv && vv.height < vh - 80) || !!shrunk;
    const prevShift = this._shift || 0;
    /* Position du panneau sans notre décalage. Clavier fermé, c'est sa place normale (0 en plein
       écran, sous la barre de HA sinon) : on la retient. Clavier ouvert, iOS peut faire glisser la
       partie visible (offsetTop) ET toute la page (défilement de la fenêtre, même quand elle ne
       défile pas d'habitude) pour montrer le champ : la place du panneau change alors. Le décalage
       ramène son haut exactement en haut de la partie visible, quel que soit le glissement d'iOS. */
    const natural = this.getBoundingClientRect().top - prevShift;
    if (!kb) this._baseTop = kiosk ? 0 : Math.max(0, natural);
    const base = kiosk ? 0 : (this._baseTop || 0);
    const top = kb ? base : (kiosk ? 0 : Math.max(0, natural));
    const shift = kb ? Math.round((vv.offsetTop || 0) + base - natural) : 0;
    /* Clavier ouvert : même sans décalage, le panneau garde une transformation. Elle fait de lui
       le cadre de référence des fiches « position:fixed » du style Skylight : elles se centrent
       alors dans la partie visible, au-dessus du clavier, au lieu de l'écran entier. */
    if (shift !== prevShift || kb !== !!this._kb) {
      this._shift = shift; this._kb = kb;
      this.style.transform = kb ? `translateY(${shift}px)` : '';
    }
    /* Clavier ouvert : l'app garde TOUTE sa hauteur (16 déc. 2026, l'utilisateur : « Le clavier passe
       au-dessus de l'interface. C'est pas genre il vient rogner toute l'interface »). Avant, elle
       suivait la partie visible : colonnes et fiches rapetissaient de moitié sur iPad. Désormais le
       clavier recouvre le bas de l'app, comme dans les apps d'Apple, et seule la fiche ouverte
       remonte, juste assez pour montrer le champ touché (voir _reveal). */
    const fullH = shrunk ? this._fullVh : vh;
    const h = Math.max(200, Math.round(fullH - top));
    if (this._fitH !== h) { this._fitH = h; this.style.setProperty('--shf-h', h + 'px'); }
    this.style.removeProperty('--shf-cmh');
    /* partie visible de l'écran (en coordonnées de la page) : le clavier est en dessous */
    /* les cartes du style Skylight ne se remesurent pas tant que le clavier est là (Android : la fenêtre rapetisse) */
    window.__shfKb = kb;
    this._kbH = kb ? Math.max(0, fullH - (shrunk ? vh : vv.height)) : 0;
    this._vis = kb ? (shrunk ? { top: 0, bottom: vh } : { top: vv.offsetTop || 0, bottom: (vv.offsetTop || 0) + vv.height }) : null;
    const satRaw = Math.max(0, Math.round(safeTop - top));
    /* Avec la barre de HA, c'est elle qui couvre l'encoche ; l'app commence en dessous. */
    const bar = this.classList.contains('shf-bar');
    this.style.setProperty('--shf-bt', (bar ? satRaw : 0) + 'px');
    const sat = bar ? 0 : satRaw;
    const sab = kb ? 0 : Math.max(0, Math.round(safeBottom));
    /* Le style Skylight (même document) lit les mêmes marges par ces variables. */
    this.style.setProperty('--shf-sat', sat + 'px');
    /* Sous l'encoche, une marge de plus : aucun titre ne vient toucher la Dynamic Island (Réglages arrivait pile dessous). */
    this.style.setProperty('--shf-sag', (sat ? 10 : 0) + 'px');
    this.style.setProperty('--shf-sab', sab + 'px');
    this._lockRoot();
    const f = this._frame;
    if (f && f.isConnected) {
      try {
        const de = f.contentDocument && f.contentDocument.documentElement;
        if (de) { de.style.setProperty('--sat', sat + 'px'); de.style.setProperty('--sab', sab + 'px'); }
        if (f.contentWindow && f.contentWindow.__shfPin) f.contentWindow.__shfPin();
      } catch (e) { /* cadre pas encore prêt */ }
    }
    this._reveal(safeTop);
  }

  /* Le champ touché reste visible au-dessus du clavier, sans rien rétrécir : la fiche qui le
     contient remonte (au plus jusqu'en haut de l'écran), puis, si cela ne suffit pas, sa liste
     défile. Clavier fermé, tout reprend sa place. Même règle pour les deux styles. */
  _reveal(safeTop) {
    const vis = this._vis;
    const moved = this._revealed || (this._revealed = new Set());
    const reset = () => {
      for (const el of moved) {
        el.style.translate = el.__shfT0 || '';
        if (el.__shfTr !== undefined) { const t = el.__shfTr; setTimeout(() => { el.style.transition = t; }, 320); delete el.__shfTr; }
        if (el.__shfPb !== undefined) { el.style.paddingBottom = el.__shfPb; delete el.__shfPb; }
        delete el.__shfDy;
      }
      moved.clear();
    };
    if (!vis) { reset(); return; }
    /* le champ actif, dans l'app Skylight (ombres) ou dans le cadre du style Apple */
    let a = document.activeElement, dx = 0, dy = 0, win = window;
    for (;;) {
      if (a && a.shadowRoot && a.shadowRoot.activeElement) { a = a.shadowRoot.activeElement; continue; }
      if (a && a.localName === 'iframe') {
        try {
          const d = a.contentDocument; if (!d || !d.activeElement) break;
          const r = a.getBoundingClientRect(); dx += r.left; dy += r.top;
          win = a.contentWindow; a = d.activeElement; continue;
        } catch (e) { break; }
      }
      break;
    }
    if (!a || !shfIsText(a)) return;
    /* la fiche : premier parent « position:fixed » (on traverse les ombres) */
    let sheet = null;
    for (let n = a.parentNode; n; n = n.parentNode || n.host) {
      if (n.nodeType !== 1) continue;
      if (n === this || n.localName === 'html' || n.localName === 'body') break;
      if (win.getComputedStyle(n).position === 'fixed') { sheet = n; break; }
    }
    const margin = 16;
    const r = a.getBoundingClientRect();
    const fieldBottom = r.bottom + dy;
    let need = fieldBottom + margin - vis.bottom;
    if (sheet) {
      const cur = sheet.__shfDy || 0;
      const sr = sheet.getBoundingClientRect();
      /* décalage réellement appliqué à cet instant (il peut être en pleine animation) */
      const tr = String(win.getComputedStyle(sheet).translate || '').split(/\s+/);
      const live = tr.length > 1 ? -(parseFloat(tr[1]) || 0) : 0;
      const top0 = sr.top + dy + live, bottom0 = sr.bottom + dy + live;
      const minTop = vis.top + Math.max(12, safeTop + 8);
      /* place disponible au-dessus de la fiche (sans notre décalage) */
      const room = Math.max(0, top0 - minTop);
      /* Comme une fiche d'iPhone : elle remonte avec le clavier et vient reposer juste au-dessus,
         sans changer de taille (16 déc. 2026, l'utilisateur : « quand y a la place de remonter la
         modale c'est pas censé le faire ? »). Avant, elle ne bougeait que si le champ touché était
         caché, et le bas de la fiche restait sous le clavier. Pas assez de place : elle monte
         jusqu'en haut de l'écran, et sa liste défile. */
      need = fieldBottom + margin - vis.bottom + live;
      const want = Math.max(0, Math.min(room, Math.max(need, bottom0 - vis.bottom)));
      if (Math.abs(want - cur) > 1) {
        if (!moved.has(sheet)) { sheet.__shfT0 = sheet.style.translate || ''; moved.add(sheet); }
        sheet.__shfDy = want;
        if (sheet.__shfTr === undefined) {
          sheet.__shfTr = sheet.style.transition;
          const t0 = win.getComputedStyle(sheet).transition;
          sheet.style.transition = (t0 && !/^all 0s/.test(t0) ? t0 + ',' : '') + 'translate .3s cubic-bezier(.32,.72,0,1)';
        }
        sheet.style.translate = want ? `0 ${-Math.round(want)}px` : (sheet.__shfT0 || '');
      }
      need -= want;
    }
    if (need <= 1) return;
    /* encore caché : la liste qui contient le champ défile (on lui ajoute de la place en bas si besoin) */
    for (let n = a.parentNode; n && n !== sheet; n = n.parentNode || n.host) {
      if (n.nodeType !== 1) continue;
      const cs = win.getComputedStyle(n);
      if (!/(auto|scroll)/.test(cs.overflowY)) continue;
      if (n.__shfPb === undefined) {
        n.__shfPb = n.style.paddingBottom;
        n.style.paddingBottom = `calc(${cs.paddingBottom} + ${Math.round(this._kbH || 0)}px)`;
        moved.add(n);
      }
      n.scrollTop += Math.ceil(need);
      break;
    }
  }

  /* ---------- mode kiosque ----------
   * Kiosk Mode est un plugin Lovelace : il n'est pas chargé sur un panneau, et
   * sa règle vit dans la configuration d'un dashboard — elle ne peut donc rien
   * faire ici. On masque nous-mêmes la barre de HA, dans le shadow root qui la
   * contient, et on retire la règle en quittant la page. */
  _drawerRoot() {
    if (this._kioskRoot) return this._kioskRoot;
    const seen = [];
    const walk = (r) => {
      try {
        r.querySelectorAll('*').forEach((n) => {
          if (n.tagName === 'HA-DRAWER' || n.tagName === 'HA-SIDEBAR') seen.push(n);
          if (n.shadowRoot) walk(n.shadowRoot);
        });
      } catch (e) { /* ignore */ }
    };
    walk(document);
    const first = seen[0];
    this._kioskRoot = first ? first.getRootNode() : null;
    return this._kioskRoot;
  }

  /* Barre de HA (voir HABAR_CSS) : écran étroit et plein écran désactivé. */
  _syncBar() {
    const on = !!(this._narrow && this._app && !this._app.kiosk);
    if (on === this._barOn) return;
    this._barOn = on;
    this.classList.toggle('shf-bar', on);
    this._fitSoon();
  }

  _wireBar() {
    const b = this.shadowRoot && this.shadowRoot.querySelector('[data-habar]');
    if (b) b.addEventListener('click', () => this.dispatchEvent(new Event('hass-toggle-menu', { bubbles: true, composed: true })));
  }

  _barTitle() { return (this._panel && this._panel.title) || 'Skylight Hub Family'; }

  _syncKiosk() {
    this._syncBar();
    const on = !!(this._app && this._app.kiosk);
    if (on === this._kioskOn) return;
    this._kioskOn = on;
    this.classList.toggle('skylight-kiosk', on);
    this._fitSoon();
    const root = this._drawerRoot();
    if (!root || !root.getElementById) return;
    let style = root.getElementById('skylight-kiosk');
    if (!on) {
      if (style) style.remove();
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      return;
    }
    if (!style) {
      style = document.createElement('style');
      style.id = 'skylight-kiosk';
      root.appendChild(style);
    }
    style.textContent = 'ha-sidebar{display:none!important}'
      + 'ha-drawer{--mdc-drawer-width:0px!important}';
  }

  /* Vrai plein écran (barres de la tablette masquées), sans réglage à chercher : sur un écran
     tactile, pendant l'accueil guidé ou quand le plein écran de l'app est activé, le premier
     toucher le déclenche. Le navigateur exige un geste de l'utilisateur, d'où le toucher.
     Après un retour Android (qui en sort), le toucher suivant y revient. */
  _touchFullscreen() {
    const d = document;
    if (d.fullscreenElement || !d.fullscreenEnabled || !d.documentElement.requestFullscreen) return;
    if (!window.matchMedia('(pointer:coarse)').matches) return;
    /* Tablettes seulement : sur un téléphone, l'heure, la batterie et les boutons du téléphone restent visibles. */
    if (Math.min(screen.width || 0, screen.height || 0) < 560) return;
    const onboarding = !!(this.shadowRoot && this.shadowRoot.querySelector('.ob'));
    if (!onboarding && !(this._app && this._app.kiosk)) return;
    if (this._fsAt && Date.now() - this._fsAt < 1500) return;
    this._fsAt = Date.now();
    try { const p = d.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* refusé */ }
  }

  _removeKiosk() {
    try {
      this.classList.remove('skylight-kiosk');
      const root = this._kioskRoot;
      const style = root && root.getElementById ? root.getElementById('skylight-kiosk') : null;
      if (style) style.remove();
      this._kioskOn = null;
    } catch (e) { /* ignore */ }
  }

  disconnectedCallback() {
    if (this._subOff) { Promise.resolve(this._subOff).then((off) => { if (typeof off === 'function') off(); }).catch(() => {}); this._subOff = null; this._subConn = null; }
    document.__shfOn = false;   /* hors de l'app, les autres pages de HA défilent comme d'habitude */
    this._removeKiosk();
    this._unlockRoot();
    if (this._onFit) {
      window.removeEventListener('resize', this._onFit);
      window.removeEventListener('orientationchange', this._onFit);
      if (this._onFocusKb) {
        document.removeEventListener('focusin', this._onFocusKb, true);
        document.removeEventListener('focusout', this._onFocusKb, true);
      }
      if (this._onTouchFs) document.removeEventListener('pointerup', this._onTouchFs, true);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', this._onFit);
        window.visualViewport.removeEventListener('scroll', this._onFit);
        window.removeEventListener('scroll', this._onFit);
      }
      this._onFit = null;
    }
    if (this._onLoc) window.removeEventListener('location-changed', this._onLoc);
    if (this._onNav) window.removeEventListener('skylight-navigate', this._onNav);
    if (this._onProfiles) window.removeEventListener('skylight-profiles-changed', this._onProfiles);
    if (this._onLook) window.removeEventListener('skylight-look-changed', this._onLook);
    if (this._onTheme) window.removeEventListener('skylight-theme-changed', this._onTheme);
    if (this._onVeilleNow) window.removeEventListener('skylight-veille-now', this._onVeilleNow);
    if (this._veille) { this._veille.stop(); this._veille = null; }
  }

  /* Écran de veille du style Skylight : mêmes réglages que celui du style Apple (le style Apple a le sien, dans son cadre). */
  async _syncVeille() {
    const want = !!(this._app && this._app.onboarding_done) && !this._appTheme() && this.isConnected;
    if (!want) { if (this._veille) { this._veille.stop(); this._veille = null; } return; }
    if (this._veille) return;
    try {
      const m = await import(`/skylight-static/skylight-veille.js?v=${encodeURIComponent(SELF_VERSION || '')}`);
      if (this._veille || this._appTheme()) return;
      this._veille = new m.SkylightVeille({
        hass: () => this._hass,
        /* même accès que les cartes : listes de tâches et repas servis par l'application */
        vhass: () => (this._hass ? this._appHass() : null),
        profiles: () => (this._app && this._app.profiles) || [],
        family: () => (this._app && this._app.family_name) || '',
        cfg: () => this._app || {},
        busy: () => !(this._app && this._app.onboarding_done),
      });
      this._veille.start();
      if (!this._onVeilleNow) {
        this._onVeilleNow = () => { if (this._veille) this._veille.open('now'); };
        window.addEventListener('skylight-veille-now', this._onVeilleNow);
      }
    } catch (e) { this._trace('veille ' + (e && e.message)); }
  }

  _reloadProfiles() {
    if (this._profTimer) clearTimeout(this._profTimer);
    this._profTimer = setTimeout(async () => {
      try {
        await this._load();
        if (!this._app || !this._app.onboarding_done) return;
        this._mounted = {};
        const body = this.shadowRoot.getElementById('body');
        if (body) body.innerHTML = '';
        await this._show(this._view);
      } catch (e) { this._trace('profiles-reload ' + (e && e.message)); }
    }, 250);
  }
  async _init() {
    await ready;
    await themesReady;
    if (!CORE) {
      this.shadowRoot.innerHTML = `<div class="err">Tronc commun introuvable (${esc(CORE_URL)}).</div>`;
      return;
    }
    this._paint();
    /* Les cartes sont du code d'époque dashboard : certaines poussent l'URL
       `/famille-home/<vue>`. Dans la V2, on ne quitte pas l'app : on change de
       vue et on remet l'URL du panneau. */
    this._onLoc = () => {
      if (!this.isConnected) return;
      const m = String(location.pathname).match(/^\/famille-home(?:\/([^/?#]+))?/);
      if (!m) return;
      try { history.replaceState(null, '', '/skylight'); } catch (e) { /* ignore */ }
      this._show(m[1] || 'accueil');
    };
    window.addEventListener('location-changed', this._onLoc);
    this._onNav = (e) => {
      const v = e && e.detail && e.detail.view;
      if (v) this._show(v);
    };
    window.addEventListener('skylight-navigate', this._onNav);
    this._onCalCfg = () => this._openCalendars();
    window.addEventListener('skylight-calendar-config', this._onCalCfg);
    this._onToursReset = () => { if (this._app) this._app.tours = {}; this._tour(this._view); };
    window.addEventListener('skylight-tours-reset', this._onToursReset);
    this._onProfiles = () => this._reloadProfiles();
    window.addEventListener('skylight-profiles-changed', this._onProfiles);
    this._onLook = () => this._applyDark();
    window.addEventListener('skylight-look-changed', this._onLook);
    this._onTheme = async (e) => {
      const id = e && e.detail && e.detail.theme;
      if (!id || !THEMES) return;
      /* « hello » plein écran : le nouveau style se met en place dessous, puis l'animation s'efface. */
      if (this._app && this._app.onboarding_done && this._app.theme !== id) {
        try {
          const m = await firstrun();
          const colors = (this._app.profiles || []).map((p) => p.accent || p.color).filter(Boolean);
          await m.showHello(document.body, { style: id === 'skylight' ? 'skylight' : 'apple', family: this._app.family_name || '', colors }).covered;
        } catch (err) { /* sans animation */ }
      }
      const wasApp = !!this._frame;
      try { THEMES.applyTheme(this, id); } catch (err) { /* le thème ne casse pas l'app */ }
      if (this._app) this._app.theme = id;
      if (!this._app || !this._app.onboarding_done) return;
      try { this._cfgs = this._buildConfigs(this._app, this._app.profiles || [], null); } catch (err) { /* garde l'ancienne */ }
      if (this._appTheme()) { this._paintApp(); return; }
      if (wasApp) { this._frame = null; this._mounted = {}; this._paint(); this._show(this._view || 'accueil'); }
      this._syncVeille();
    };
    window.addEventListener('skylight-theme-changed', this._onTheme);
    await this._load();
    /* Plein écran dès l'ouverture, sans attendre la prochaine mise à jour de hass. */
    this._syncKiosk();
    if (THEMES) {
      try { THEMES.applyTheme(this, this._app && this._app.theme); } catch (e) { /* fallback base */ }
    }
    if (false) {
      this._obPreview = true;
      this._renderOnboarding();
      return;
    }
    if (!this._app || !this._app.onboarding_done) {
      if (this._app && this._app.existing) this._renderOnboarding();
      else await this._renderAppleOnboarding();
      return;
    }
    if (this._appTheme()) this._paintApp();
    else await this._show(this._view);
    this._syncVeille();

    /* Surveillance de version : si une mise à jour a été installée alors que
       l'onglet était ouvert, on recharge de soi-même. Jamais pendant une
       saisie, jamais en arrière-plan, et une seule fois par version. */
    if (SELF_VERSION) {
      if (this._verTimer) clearInterval(this._verTimer);
      this._verTimer = setInterval(() => this._checkVersion(), 60000);
      setTimeout(() => this._checkVersion(), 4000);
    }
  }

  async _checkVersion() {
    try {
      const cfg = await this._hass.callWS({ type: 'skylight_hub_family/config' });
      if (!cfg || !cfg.version || cfg.version === SELF_VERSION) return;
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      /* ne pas arracher une saisie en cours */
      const ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
      if (ae && ae.shadowRoot && ae.shadowRoot.activeElement) return;
      const key = 'skylight-applied-' + cfg.version;
      try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (e) { /* stockage indisponible */ }
      this._trace('version ' + SELF_VERSION + ' -> ' + cfg.version + ' : rechargement');
      location.reload();
    } catch (e) { /* le contrôle ne casse jamais l'app */ }
  }

  /* ---------- coquille ---------- */

  _items() {
    return CORE.NAV.map((n) => Object.assign({}, n, {
      view: n.view || String(n.path || '').split('/').pop(),
    }));
  }

  _btn(n) {
    const ic = CORE.NAV_ICON[n.icon] || CORE.NAV_ICON.check;
    const on = n.view === (this._view === 'profils' ? 'reglages' : this._view);
    return `<button class="ri${on ? ' on' : ''}" type="button" data-view="${esc(n.view)}" aria-current="${on ? 'page' : 'false'}">${ic.o}${ic.f}<span class="tx">${esc(n.label)}</span></button>`;
  }

  /* CSS du thème actif, à inclure DANS le premier <style>.
     Sans ça, `_paint()` peint le panneau avec le CSS de base (Skylight) et
     `applyTheme()` ne remplace qu'après : on voit l'ancienne interface pendant
     une frame — le « thème Apple superposé au thème Skylight ». */
  _themeCss() {
    try {
      const id = this._themeId || (this._app && this._app.theme) || 'skylight';
      const t = THEMES && THEMES.THEMES ? THEMES.THEMES[id] : null;
      return t && t.css ? t.css : '';
    } catch (e) { return ''; }
  }

  /* ---------- thème « application complète » (Apple) ----------
   * Un thème qui déclare `app` n'habille pas les cartes : c'est une application
   * entière, affichée dans un cadre de MÊME ORIGINE qui occupe tout le panneau.
   * Le cadre reçoit `window.SHF` (connexion HA, configuration, rafraîchissement,
   * changement de thème) ; il lit et écrit les mêmes données que les cartes. */
  _appTheme() {
    if (!THEMES || !THEMES.resolveTheme) return null;
    const t = THEMES.resolveTheme(this._themeId || (this._app && this._app.theme));
    return t && t.app ? t : null;
  }

  /* Mode sombre : seulement dans le style Apple (16 déc. 2026). La vraie app Skylight n'en a pas,
     et le repeint automatique rendait des textes illisibles (tutoriels). On appelle encore apply()
     avec false pour remettre en clair un écran qui aurait été repeint. */
  async _applyDark() {
    try {
      const m = await import(`/skylight-static/skylight-dark.js?v=${encodeURIComponent(SELF_VERSION || '')}`);
      m.apply(this.shadowRoot, this, false);
    } catch (e) { this._trace('dark ' + (e && e.message)); }
  }

  _paintApp() {
    this._applyDark();
    const t = this._appTheme();
    if (!t) return;
    const src = `${t.app}?v=${encodeURIComponent(SELF_VERSION || '')}`;
    if (this._frame && this._frame.isConnected && this._frame.dataset.src === src) { this._pushApp(); return; }
    this._mounted = {};
    /* Hauteur : la place réellement disponible sous le haut du panneau (--shf-h, voir _fit).
       100vh débordait dans l'app Home Assistant, qui place le panneau sous la barre d'état. */
    this.shadowRoot.innerHTML = `<style>:host{display:flex;flex-direction:column;height:var(--shf-h,100dvh);overflow:hidden;overscroll-behavior:none;background:#F2F2F7}
:host(.skylight-kiosk){position:fixed;inset:0;width:100vw;height:var(--shf-h,100dvh);z-index:9999}
@media(prefers-color-scheme:dark){:host{background:#000}}
iframe{display:block;flex:1 1 auto;min-height:0;width:100%;height:auto;border:0}
${HABAR_CSS}</style>
${habarHtml(this._barTitle())}<iframe title="Skylight Hub Family" allow="fullscreen; autoplay; clipboard-read; clipboard-write"></iframe>`;
    this._wireBar();
    const f = this.shadowRoot.querySelector('iframe');
    f.dataset.src = src;
    this._frame = f;
    f.addEventListener('load', () => { this._pushApp(); this._fit(); try { shfNoBounce(f.contentDocument); shfPin(f.contentWindow);
      f.contentDocument.addEventListener('focusin', () => this._kbBurst(), true);
      f.contentDocument.addEventListener('focusout', () => this._kbBurst(), true);
      f.contentDocument.addEventListener('pointerup', () => this._touchFullscreen(), true); } catch (e) { /* cadre pas prêt */ } });
    f.src = src;
  }

  _pushApp() {
    const f = this._frame;
    if (!f || !f.isConnected || !this._hass) return;
    let w;
    try { w = f.contentWindow; } catch (e) { return; }
    if (!w) return;
    const host = this;
    const bridge = w.SHF || (w.SHF = {
      get hass() { return host._hass; },
      get app() { return host._app; },
      version: SELF_VERSION,
      callWS: (msg) => host._hass.callWS(msg),
      callService: (d, s, data, target) => host._hass.callService(d, s, data, target),
      refresh: () => host._refreshData(),
      setTheme: async (id) => {
        await host._hass.callWS({ type: 'skylight_hub_family/settings', theme: id });
        window.dispatchEvent(new CustomEvent('skylight-theme-changed', { detail: { theme: id } }));
      },
      toggleMenu: () => host.dispatchEvent(new Event('hass-toggle-menu', { bubbles: true, composed: true })),
      get narrow() { return !!host._narrow; },
    });
    try { w.dispatchEvent(new w.CustomEvent('shf-update', { detail: bridge })); } catch (e) { /* le cadre recharge */ }
  }

  _paint() {
    this._frame = null;
    const items = this._items();
    const main = items.filter((n) => !n.last);
    const bottom = items.filter((n) => n.last);
    this.shadowRoot.innerHTML = `<style>${CORE.coreCss()}
${CORE.NAV_CSS}
${CSS}
${this._themeCss()}
${HABAR_CSS}
:host(.shf-bar) .app{height:calc(var(--shf-h,100vh) - 56px - var(--shf-bt,0px))}</style>
      ${habarHtml(this._barTitle())}<div class="app">
        <nav class="rail" aria-label="Navigation">
          <div class="logo"><img src="/skylight-static/icon.png" alt="Skylight Hub Family"></div>
          <button class="rsrch" type="button" data-search aria-label="Rechercher" title="Rechercher">${(CORE.NAV_ICON.search || CORE.NAV_ICON.check).o}</button>
          ${main.map((n) => this._btn(n)).join('')}
          ${bottom.length ? `<div class="sp"></div><div class="rule"></div>${bottom.map((n) => this._btn(n)).join('')}` : ''}
        </nav>
        <div class="main">
          <div class="body" id="body"><div class="loading">Chargement…</div></div>
        </div>
        <nav class="tabbar" aria-label="Navigation">${this._barItems().shown.map((n) => this._btn(n)).join('')}${this._barItems().rest.length ? `<button class="ri" type="button" data-more aria-haspopup="dialog">${(CORE.NAV_ICON.dots || CORE.NAV_ICON.check).o}${(CORE.NAV_ICON.dots || CORE.NAV_ICON.check).f}<span class="tx">Plus</span></button>` : ''}</nav>
      </div>`;
    this.shadowRoot.querySelectorAll('button[data-view]').forEach((b) => {
      b.addEventListener('click', () => this._show(b.dataset.view));
    });
    const more = this.shadowRoot.querySelector('.tabbar [data-more]');
    if (more) more.addEventListener('click', () => this._moreSheet());
    this.shadowRoot.querySelectorAll('[data-search]').forEach((b) => b.addEventListener('click', () => this._search()));
    this._wireBar();
    this._applyDark();
  }

  _active() {
    this.shadowRoot.querySelectorAll('button[data-view]').forEach((b) => {
      /* Profils s'ouvre depuis Réglages : c'est Réglages qui reste allumé. */
      const cur = this._view === 'profils' ? 'reglages' : this._view;
      const on = b.dataset.view === cur;
      b.classList.toggle('on', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
    /* téléphone : « Plus » s'allume quand la vue affichée est rangée dedans (Profils, Réglages…) */
    const more = this.shadowRoot.querySelector('.tabbar [data-more]');
    if (more) more.classList.toggle('on', this._view === 'profils' || this._barItems().rest.some((n) => n.view === this._view));
  }

  /* Barre du bas (téléphone) : les vues principales, puis « Plus » pour le reste, comme dans le style Apple. */
  _barItems() {
    const items = this._items();
    const barable = items.filter((n) => n.bar && !n.last);
    /* Mêmes onglets et même ordre que le style Apple : Accueil, Calendrier, Repas, Tâches,
       puis « Plus » (Récompenses, Réglages). Cinq cases au plus : au-delà, les libellés
       (« Récompenses ») ne tiennent plus sur un téléphone et se font couper. */
    const cle = (n) => String(n.view || '').replace(/-.*$/, '');
    let shown = ['accueil', 'calendrier', 'repas', 'taches'].map((k) => barable.find((n) => cle(n) === k)).filter(Boolean);
    if (shown.length < 4) shown = barable.slice(0, 4);
    return { shown, rest: items.filter((n) => shown.indexOf(n) === -1) };
  }

  _moreSheet() {
    const root = this.shadowRoot;
    const old = root.querySelectorAll('.f-navscrim,.f-navsheet');
    if (old.length) { old.forEach((n) => n.remove()); this._active(); return; }
    const { rest } = this._barItems();
    const scrim = document.createElement('div');
    scrim.className = 'f-navscrim';
    const sheet = document.createElement('div');
    sheet.className = 'f-navsheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Plus');
    sheet.innerHTML = `<button class="f-navfind" type="button" data-find>${(CORE.NAV_ICON.search || CORE.NAV_ICON.check).o}<span>Rechercher</span></button>` + rest.map((n) => `<button class="f-navrow" type="button" data-go="${esc(n.view)}">${(CORE.NAV_ICON[n.icon] || CORE.NAV_ICON.check).o}<span>${esc(n.label)}</span></button>`).join('');
    root.appendChild(scrim);
    root.appendChild(sheet);
    requestAnimationFrame(() => scrim.classList.add('on'));
    const close = () => { scrim.remove(); sheet.remove(); this._active(); };
    scrim.addEventListener('click', close);
    sheet.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { close(); this._show(b.dataset.go); }));
    sheet.querySelector('[data-find]').addEventListener('click', () => { close(); this._search(); });
  }

  /* Recherche (style Skylight) : rendez-vous, tâches, repas, récompenses — comme le style Apple. */
  async _search() {
    const m = await import(`/skylight-static/skylight-search.js?v=${encodeURIComponent(SELF_VERSION || '')}`);
    m.openSearch(this.shadowRoot, {
      app: this._app || {},
      hass: this._hass,
      vhass: this._appHass(),
      pastel: (c) => (CORE && CORE.pastelOf ? CORE.pastelOf(c) : c),
      go: async (view, extra) => {
        await this._show(view);
        const mt = this._mounted[view];
        if (extra && extra.day && mt && mt.el && mt.el._setMode) mt.el._setMode('day', extra.day);
      },
    });
  }

  /* ---------- installation (onboarding) — porté de maquettes/onboarding_exemple ---------- */

  _oIcon(name, c = '#007AFF', s = 20) {
    const open = `<svg viewBox="0 0 24 24" width="${s}" height="${s}" xmlns="http://www.w3.org/2000/svg" fill="none">`;
    const paths = {
      spark: `<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" fill="${c}"/><path d="M18.2 15.6l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="${c}" opacity=".55"/>`,
      bolt: `<path d="M13.4 2.5 4.8 13.2c-.5.6-.1 1.5.7 1.5h4.9l-1.6 6.6c-.2.9.9 1.4 1.5.7l8.6-10.7c.5-.6.1-1.5-.7-1.5h-4.9l1.6-6.6c.2-.9-.9-1.4-1.5-.7z" fill="${c}"/>`,
      people: `<circle cx="9" cy="8.6" r="3.4" stroke="${c}" stroke-width="1.9"/><path d="M3 19.4c.6-3.2 3-4.9 6-4.9s5.4 1.7 6 4.9" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/><circle cx="17.6" cy="9.6" r="2.5" stroke="${c}" stroke-width="1.7" opacity=".55"/><path d="M16.4 14.8c2.4.2 4 1.7 4.6 4.2" stroke="${c}" stroke-width="1.7" stroke-linecap="round" opacity=".55"/>`,
      cal: `<rect x="3" y="4.5" width="18" height="16.5" rx="4" stroke="${c}" stroke-width="1.9"/><path d="M3.5 9.5h17" stroke="${c}" stroke-width="1.9"/><path d="M8 2.8v3.4M16 2.8v3.4" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/><circle cx="8.6" cy="14" r="1.5" fill="${c}"/><circle cx="13" cy="14" r="1.5" fill="${c}"/>`,
      check: `<rect x="3" y="3" width="18" height="18" rx="5.5" stroke="${c}" stroke-width="1.9"/><path d="M7.8 12.3l2.9 2.9 5.6-6" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
      star: `<path d="M12 3.2l2.5 5.3 5.8.8-4.2 4.1 1 5.8-5.1-2.8-5.1 2.8 1-5.8L3.7 9.3l5.8-.8z" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>`,
      meal: `<rect x="3.2" y="11.6" width="17.6" height="3.4" rx="1.7" fill="${c}" opacity=".28"/><path d="M4.6 11.2c.9-3.4 3.7-5.4 7.4-5.4s6.5 2 7.4 5.4" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/><path d="M5.4 15.4c0 2.9 2.9 5.2 6.6 5.2s6.6-2.3 6.6-5.2" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/>`,
    };
    return open + (paths[name] || '') + '</svg>';
  }

  _oAv(init, color, size = 36) {
    return `<span class="o-av" style="width:${size}px;height:${size}px;background:${esc(color)};font-size:${Math.round(size * 0.42)}px">${esc(init)}</span>`;
  }

  _oAppIcon(size) {
    return `<img class="o-appicon" src="/skylight-static/icon.png" width="${size}" height="${size}" style="width:${size}px;height:${size}px" alt="">`;
  }

  _oProgress(n, total = 3, left = false) {
    return `<div class="o-prog${left ? ' left' : ''}">${Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
  }

  _oBenefits() {
    return `<div class="o-benefits">
      <div class="o-ben"><span class="ic">${this._oIcon('check', '#007AFF', 21)}</span><span class="tx"><b>Chacun ses tâches</b>Les routines du matin et du soir, pour chaque personne.</span></div>
      <div class="o-ben"><span class="ic">${this._oIcon('star', '#007AFF', 21)}</span><span class="tx"><b>Des étoiles à gagner</b>Chaque tâche cochée en rapporte ; elles s'échangent.</span></div>
      <div class="o-ben"><span class="ic">${this._oIcon('cal', '#007AFF', 21)}</span><span class="tx"><b>Les repas et le calendrier</b>La semaine entière, et les rendez-vous de tous.</span></div>
    </div>`;
  }

  _oPreviewApp(name) {
    const people = (this._ob.people || []).slice(0, 3);
    const fallback = [{ name: 'Camille', color: '#7FA9E8' }, { name: 'Léo', color: '#79CBA6' }];
    const list = people.length ? people : fallback;
    return `<div class="o-appprev">
      <div class="top"><div class="nm">${esc(name || 'Ma famille')}</div><div class="clock">9:35</div></div>
      <div class="pills">${list.map((p) => `<span class="o-ppill">${this._oAv((p.name || '?')[0], p.color, 18)}${esc(p.name)}</span>`).join('')}</div>
      <div class="cols">
        <div class="o-daycol"><div class="d"><span>Lun.</span><span>9</span></div>
          <div class="o-ev" style="background:#CFE0FB;width:100%"></div><div class="o-ev" style="background:#E4DBFC;width:72%"></div><div class="o-ev" style="background:#EAF1FC;width:88%"></div><div class="o-ev" style="background:#D6F0DE;width:64%"></div><div class="o-ev" style="background:#EAF1FC;width:80%"></div></div>
        <div class="o-daycol"><div class="d"><span>Mar.</span><span>10</span></div>
          <div class="o-ev" style="background:#FDE2CB;width:84%"></div><div class="o-ev" style="background:#D6F0DE;width:100%"></div><div class="o-ev" style="background:#EAF1FC;width:64%"></div><div class="o-ev" style="background:#CFE0FB;width:74%"></div><div class="o-ev" style="background:#EAF1FC;width:52%"></div></div>
      </div>
    </div>`;
  }

  _oBoard() {
    const bcol = (ini, name, pastel, accent, pills) => `
      <div style="background:${pastel};border-radius:12px;padding:7px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;align-items:center;gap:5px">
          <span style="width:19px;height:19px;border-radius:50%;background:#fff;color:${accent};display:grid;place-items:center;font-size:9px;font-weight:700">${ini}</span>
          <span style="font-size:10.5px;font-weight:600;color:#1F2328">${name}</span>
          <span style="margin-left:auto;display:flex;gap:3px">${pills.map((p) => `<i style="font-style:normal;background:rgba(255,255,255,.9);border-radius:999px;padding:1px 5px;font-size:8px;font-weight:700;color:#1F2328">${p}</i>`).join('')}</span>
        </div>
        <div style="font-size:8.5px;font-weight:600;color:rgba(31,35,40,.5)">Matin</div>
        ${[[14, 'rgba(255,255,255,.95)'], [10, 'rgba(255,255,255,.7)']].map(([h, c]) => `<div style="background:#fff;border-radius:9px;padding:5px 6px;display:flex;flex-direction:column;gap:3px"><span style="height:${h}px;border-radius:4px;background:${c}"></span><span style="height:5px;width:70%;border-radius:3px;background:#F1F4F9"></span></div>`).join('')}
      </div>`;
    return `<div style="width:100%;max-width:420px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 10px 26px rgba(24,44,84,.14),0 1px 2px rgba(24,44,84,.08);text-align:left">
      <div style="display:flex;align-items:baseline;gap:8px;padding:10px 12px 8px"><b style="font-size:12.5px;letter-spacing:-.01em">Ma famille</b><span style="font-size:11px;color:#8B8B90">9:41</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:0 10px 10px">
        ${bcol('C', 'Camille', '#CFE0FB', '#4677A8', ['✓ 1/3', '★ 320'])}
        ${bcol('L', 'Léo', '#D6F0DE', '#2E9E63', ['✓ 0/2', '★ 45'])}
      </div>
    </div>`;
  }

  _oColumns() {
    const list = (this._ob.people && this._ob.people.length ? this._ob.people : [
      { name: 'Camille', color: '#7FA9E8' }, { name: 'Léo', color: '#79CBA6' }, { name: 'Papa', color: '#F0A0B4' },
    ]).slice(0, 3);
    return `<div class="o-cols3">${list.map((p) => {
      const tone = (CORE && CORE.pastelOf) ? CORE.pastelOf(p.color) : '#EAF1FC';
      return `
      <div class="o-col3">
        <div class="h">${this._oAv((p.name || '?')[0].toUpperCase(), p.color, 20)} ${esc(p.name)}</div>
        <div class="tile"><div style="height:16px;border-radius:5px;background:${tone}"></div><div style="height:10px;border-radius:4px;background:#F1F4F9;width:70%"></div></div>
        <div class="tile"><div style="height:10px;border-radius:4px;background:#F1F4F9;width:60%"></div><div style="height:16px;border-radius:5px;background:${tone}"></div></div>
        <div class="star">${this._oIcon('star', '#8A6A16', 10)} <span style="opacity:.7">2</span></div>
      </div>`;
    }).join('')}</div>`;
  }

  _oWeek() {
    return `<div class="o-week">
      <div class="head"><div class="hd">Lun.</div><div class="hd">Mar.</div><div class="hd">Mer.</div><div class="hd">Jeu.</div></div>
      <div class="head" style="margin:0 0 10px"><div style="text-align:center;font-size:12px;color:#9B9990">7</div><div class="med">8</div><div style="text-align:center;font-size:12px;color:#9B9990">9</div><div style="text-align:center;font-size:12px;color:#9B9990">10</div></div>
      <div class="cells">
        <div class="c"><div class="o-ev" style="background:#CFE0FB;height:16px;border-radius:5px;width:100%"></div><div class="o-ev" style="background:#EAF1FC;height:12px;border-radius:4px;width:76%"></div></div>
        <div class="c hi"><div class="o-ev" style="background:#D6F0DE;height:16px;border-radius:5px;width:94%"></div><div class="o-ev" style="background:#FDE2CB;height:12px;border-radius:4px;width:70%"></div><div class="o-ev" style="background:#E4DBFC;height:12px;border-radius:4px;width:86%"></div></div>
        <div class="c"><div class="o-ev" style="background:#E4DBFC;height:16px;border-radius:5px;width:88%"></div></div>
        <div class="c"><div class="o-ev" style="background:#FDE2CB;height:16px;border-radius:5px;width:100%"></div><div class="o-ev" style="background:#EAF1FC;height:12px;border-radius:4px;width:64%"></div></div>
      </div>
    </div>`;
  }

  _oShapes() {
    return `<svg viewBox="0 0 340 200" width="100%" height="auto" style="display:block" xmlns="http://www.w3.org/2000/svg">
      <circle cx="170" cy="100" r="82" fill="#F1F6FD"/>
      <rect x="112" y="112" width="116" height="34" rx="17" fill="#E3EDFD"/>
      <rect x="100" y="80" width="100" height="34" rx="17" fill="#EAF1FC"/>
      <rect x="126" y="48" width="132" height="34" rx="17" fill="#CFE0FB" opacity=".85"/>
      <circle cx="228" cy="60" r="9" fill="#E4DBFC"/>
      <circle cx="112" cy="134" r="7" fill="#D6F0DE"/>
    </svg>`;
  }

  _oCheckAvatars() {
    const list = (this._ob.people && this._ob.people.length ? this._ob.people : [{ color: '#7FA9E8' }, { color: '#79CBA6' }, { color: '#F0A0B4' }, { color: '#B3A0EA' }]).slice(0, 4);
    return `<div style="display:flex;flex-direction:column;align-items:center;gap:26px">
      <div class="o-check"><svg viewBox="0 0 24 24" width="40" height="40" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M5 12.6l4.6 4.6L19 6.8" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
      <div style="display:flex;justify-content:center;padding-left:6px">${list.map((p) => `<div style="margin-left:-8px">${this._oAv((p.name || '?')[0], p.color, 64)}</div>`).join('')}</div>
    </div>`;
  }

  _oCalendars() {
    const st = (this._hass && this._hass.states) || {};
    return Object.values(st)
      .filter((s) => s.entity_id && s.entity_id.indexOf('calendar.') === 0 && s.state !== 'unavailable')
      .map((s) => ({ id: s.entity_id, name: (s.attributes && s.attributes.friendly_name) || s.entity_id }))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  _obClearDraft() {
    try { localStorage.removeItem(OB_KEY); } catch (e) { /* stockage indisponible */ }
  }

  _obSave() {
    if (this._obPreview) return;
    const ob = this._ob;
    if (!ob || ob.step === 'existing') return;
    try {
      if (typeof ob.step === 'number' && ob.step >= 5) { localStorage.removeItem(OB_KEY); return; }
      localStorage.setItem(OB_KEY, JSON.stringify({
        step: ob.step,
        family: ob.family || '',
        people: ob.people || [],
        draft: ob.draft || { name: '', color: OB_COLORS[0], cal: true },
        updated: Date.now(),
      }));
    } catch (e) { /* stockage indisponible */ }
  }

  _obRestore() {
    if (this._app && this._app.existing) { this._obClearDraft(); return null; }
    try {
      const raw = localStorage.getItem(OB_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object' || typeof d.step !== 'number') return null;
      if (d.updated && Date.now() - d.updated > 7 * 86400000) { this._obClearDraft(); return null; }
      if (d.step >= 5) { this._obClearDraft(); return null; }
      d.step = Math.max(0, Math.min(4, d.step));
      if (typeof d.family !== 'string') d.family = '';
      if (!Array.isArray(d.people)) d.people = [];
      d.people = d.people.filter((p) => p && typeof p.name === 'string' && p.name.trim()).map((p) => ({
        name: String(p.name).slice(0, 20),
        color: typeof p.color === 'string' ? p.color : OB_COLORS[0],
        cal: !!p.cal,
        mode: ['create', 'link', 'later'].indexOf(p.mode) >= 0 ? p.mode : (p.cal ? 'create' : 'later'),
        calendar: typeof p.calendar === 'string' ? p.calendar : '',
      }));
      if (!d.draft || typeof d.draft !== 'object') d.draft = { name: '', color: OB_COLORS[0], cal: true };
      d.draft = {
        name: String(d.draft.name || '').slice(0, 20),
        color: typeof d.draft.color === 'string' ? d.draft.color : OB_COLORS[0],
        cal: d.draft.cal !== false,
      };
      return d;
    } catch (e) { return null; }
  }

  _renderOnboarding() {
    const cfg = !!this._obConfig;
    const bar = cfg
      ? `<div class="o-previewbar"><span>Calendriers</span><span style="flex:1 1 auto"></span><button id="o-cfg-close" type="button">Fermer</button></div>`
      : (this._obPreview
      ? `<div class="o-previewbar">
          <span>Aperçu — rien n'est enregistré</span>
          <div class="o-pvnav" role="group" aria-label="Navigation de l'aperçu">
            <button type="button" data-pv="prev" aria-label="Écran précédent">‹</button>
            <b id="o-pv-step">Écran 1</b>
            <button type="button" data-pv="next" aria-label="Écran suivant">›</button>
          </div>
          <button id="o-preview-exit" type="button">Quitter</button>
        </div>`
      : '');
    this.shadowRoot.innerHTML = `<style>${CORE.coreCss()}${CSS}</style><div class="onb${this._obPreview ? ' preview' : ''}">${bar}<div class="o-wrap" id="ob"></div></div>`;
    const keep = cfg && this._ob;
    const saved = keep ? null : this._obRestore();
    if (!keep) this._ob = {
      step: saved ? saved.step : ((this._app && this._app.existing) ? 'existing' : 0),
      family: saved ? saved.family : '',
      people: saved ? saved.people : [],
      draft: saved ? saved.draft : { name: '', color: OB_COLORS[0], cal: true },
      edit: -1,
      err: null,
      busy: false,
      report: null,
      sheet: null,
    };
    if (cfg) {
      this._ob.step = 3;
      const close = this.shadowRoot.getElementById('o-cfg-close');
      if (close) close.addEventListener('click', () => this._closeCalendars());
    }
    if (this._obPreview) {
      this._ob.step = 0;
      this._ob.family = '';
      this._ob.people = [];
      this._ob.draft = { name: '', color: OB_COLORS[0], cal: true };
      this._ob.edit = -1;
      this._ob.err = null;
      /* Paramètres du studio : ?onboarding=1&step=3&scenario=famille
         — permet de juger un écran précis sans traverser tout le parcours. */
      const params = new URLSearchParams(location.search || '');
      const asked = Number(params.get('step'));
      if (Number.isFinite(asked) && asked >= 0 && asked <= 5) this._ob.step = asked;
      const exit = this.shadowRoot.getElementById('o-preview-exit');
      if (exit) exit.addEventListener('click', () => { location.href = '/skylight'; });
      const pvBar = this.shadowRoot.querySelector('.o-previewbar');
      const pvLabel = this.shadowRoot.getElementById('o-pv-step');
      const go = (d) => {
        const cur = typeof this._ob.step === 'number' ? this._ob.step : 0;
        this._ob.step = Math.max(0, Math.min(5, cur + d));
        if (pvLabel) pvLabel.textContent = 'Écran ' + (this._ob.step + 1) + ' / 6';
        this._obPaint();
      };
      if (pvBar) {
        pvBar.querySelector('[data-pv="prev"]').addEventListener('click', () => go(-1));
        pvBar.querySelector('[data-pv="next"]').addEventListener('click', () => go(1));
      }
      if (pvLabel) pvLabel.textContent = 'Écran ' + ((typeof this._ob.step === 'number' ? this._ob.step : 0) + 1) + ' / 6';
    }
    this._obPaint();
  }

  _oboFoot(html) {
    return `<div class="o-foot">${html}</div>`;
  }

  _obPaint() {
    const root = this.shadowRoot.getElementById('ob');
    if (!root) return;
    const ob = this._ob;
    this._obSave();
    const step = ob.step;
    if (step !== 3) ob.sheet = null;
    const family = ob.family || 'Ma famille';
    let left = '';
    let body = '';
    let foot = '';

    if (step === 'existing') {
      const profs = (this._app && this._app.profiles) || [];
      const stars = Object.values((this._app && this._app.stars) || {}).reduce((a, b) => a + (Number(b) || 0), 0);
      let tasks = 0;
      for (const items of Object.values((this._app && this._app.lists) || {})) tasks += (items || []).length;
      body = `<div style="padding-top:24px"><h2 class="o-h1 sm">Des données<br>existent déjà</h2>
        <p class="o-sub tight">Tu as déjà une famille sur cet appareil. Reprends-la, ou pars d'une famille vide.</p>
        <div class="o-table"><div class="r"><span>${esc((this._app && this._app.family_name) || 'Ma famille')}</span><span class="n">${profs.length}</span></div>
          <div class="r"><span>Profils</span><span class="n">${profs.length}</span></div>
          <div class="r"><span>Tâches et routines</span><span class="n">${tasks}</span></div>
          <div class="r"><span>Étoiles cumulées</span><span class="n">${stars}</span></div></div></div>`;
      foot = this._oboFoot(`<button class="o-btn soft" id="o-reuse" type="button">Reprendre mes données</button><button class="o-btn ghost" id="o-fresh" type="button" style="margin-top:6px">Repartir de zéro</button>`);
      root.innerHTML = `<div class="o-screen"><div class="o-left"></div><div class="o-right"><div class="o-content">${body}</div>${foot}</div></div>`;
      root.querySelector('#o-reuse').addEventListener('click', () => this._obInstall(true));
      root.querySelector('#o-fresh').addEventListener('click', () => { ob.step = 1; this._obPaint(); });
      return;
    }

    if (step === 0) {
      left = this._oBoard();
      body = `<div class="o-welcome">
        ${this._oAppIcon(52)}<h2 class="o-h1" style="margin-top:16px">Ta famille,<br>au même endroit.</h2>
        <p class="o-sub" style="max-width:420px">Les tâches de chacun, les étoiles gagnées, les repas de la semaine et les rendez-vous.</p>
        <div style="width:100%;text-align:left;margin-top:20px">${this._oBenefits()}</div>
        <div class="o-welcome-foot"><button class="o-btn" id="o-go" type="button">Commencer</button><div class="o-legal">2 minutes · tout reste chez toi</div></div>
      </div>`;
      foot = '';
      root.innerHTML = `<div class="o-screen"><div class="o-left">${left}</div><div class="o-right"><div class="o-content">${body}</div>${foot}</div></div>`;
      root.querySelector('#o-go').addEventListener('click', () => { ob.step = 1; this._obPaint(); });
      return;
    }

    if (step === 1) {
      left = `<div class="o-illu-panel" style="max-width:446px;padding:20px">${this._oPreviewApp(family)}</div>`;
      body = `${this._oProgress(1)}<div style="padding-top:26px"><h2 class="o-h1">Comment s'appelle<br>ta famille ?</h2>
        <p class="o-sub">C'est le nom affiché en haut de chaque écran.</p></div>
        <div class="o-field"><div class="lab">Nom de la famille</div><input class="o-input" id="o-fam" maxlength="40" placeholder="Ma famille" autocomplete="off" value="${esc(ob.family)}"></div>
        <div class="o-preview"><span id="o-prev-av">${this._oAv((family[0] || 'M').toUpperCase(), '#B4A6E6', 38)}</span><div><div class="nm" id="o-prev-nm">${esc(family)}</div></div></div>`;
      foot = this._oboFoot(`<div class="o-btnrow"><button class="o-back" id="o-back" type="button">Retour</button><button class="o-btn" id="o-next" type="button">Continuer</button></div>`);
      root.innerHTML = `<div class="o-screen"><div class="o-left">${left}</div><div class="o-right"><div class="o-content">${body}</div>${foot}</div></div>`;
      const inp = root.querySelector('#o-fam');
      const nm = root.querySelector('#o-prev-nm');
      const av = root.querySelector('#o-prev-av');
      const sync = () => {
        ob.family = inp.value;
        this._obSave();
        const v = inp.value.trim() || 'Ma famille';
        nm.textContent = v;
        av.innerHTML = this._oAv((v[0] || 'M').toUpperCase(), '#B4A6E6', 38);
        const pv = root.querySelector('.o-appprev .nm');
        if (pv) pv.textContent = v;
      };
      inp.addEventListener('input', sync);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') root.querySelector('#o-next').click(); });
      root.querySelector('#o-back').addEventListener('click', () => { ob.family = inp.value.trim(); ob.step = 0; this._obPaint(); });
      root.querySelector('#o-next').addEventListener('click', () => { ob.family = inp.value.trim() || 'Ma famille'; ob.step = 2; this._obPaint(); });
      setTimeout(() => inp.focus(), 40);
      return;
    }

    if (step === 2) {
      left = this._oColumns();
      const editing = (ob.edit != null && ob.edit >= 0 && ob.edit < ob.people.length) ? ob.edit : -1;
      const rows = ob.people.map((p, i) => `<div class="o-prow${i === editing ? ' editing' : ''}" data-row="${i}">
        ${this._oAv((p.name[0] || '?').toUpperCase(), p.color, 34)}
        <div style="flex:1 1 auto;min-width:0"><div class="nm">${esc(p.name)}</div><div class="sub">${i === editing ? 'Modification en cours' : (p.mode === 'create' ? 'Calendrier à créer' : (p.mode === 'link' ? 'Calendrier relié' : 'Sans calendrier'))}</div></div>
        <button class="edit" data-edit="${i}" type="button" aria-label="Modifier ${esc(p.name)}"><svg viewBox="0 0 24 24" width="13" height="13" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M4 20l4.3-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z" stroke="#8B8B90" stroke-width="1.8" stroke-linejoin="round"/></svg></button>
        <button class="x" data-rm="${i}" type="button" aria-label="Retirer ${esc(p.name)}"><svg viewBox="0 0 24 24" width="12" height="12" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="#8B8B90" stroke-width="2.4" stroke-linecap="round"/></svg></button>
      </div>`).join('');
      const canNext = ob.people.length > 0 && editing < 0;
      body = `${this._oProgress(2)}<div style="padding-top:22px"><h2 class="o-h1 sm">Qui vit ici ?</h2>
        <p class="o-sub tight">Ajoute les personnes du foyer. Tu pourras en ajouter d'autres plus tard.</p></div>
        <div class="o-people">${rows || ''}</div>
        <div class="o-addzone">
          ${editing >= 0 ? `<div class="o-edithead"><span>Modifier ${esc(ob.people[editing].name)}</span><button id="o-cancel" type="button">Annuler</button></div>` : ''}
          <div class="row1"><input class="mini" id="o-pname" maxlength="20" placeholder="Prénom" autocomplete="off" value="${esc(ob.draft.name)}"><button class="plus${editing >= 0 ? ' save' : ''}" id="o-add" type="button" aria-label="${editing >= 0 ? 'Enregistrer' : 'Ajouter'}">${editing >= 0 ? '<svg viewBox="0 0 24 24" width="15" height="15" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M5 12.5l4.2 4.2L19 7" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '<svg viewBox="0 0 24 24" width="14" height="14" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M12 5v14M5 12h14" stroke="#007AFF" stroke-width="2.6" stroke-linecap="round"/></svg>'}</button></div>
          <div class="o-swatches">${OB_COLORS.map((c) => `<button class="o-sw${c === ob.draft.color ? ' on' : ''}" type="button" data-color="${c}" style="background:${c}" aria-label="Couleur ${c}">${c === ob.draft.color ? '<svg viewBox="0 0 24 24" width="13" height="13" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M5 12.5l4.2 4.2L19 7" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</button>`).join('')}</div>

        </div>
        ${ob.err ? `<div class="o-err">${esc(ob.err)}</div>` : ''}`;
      foot = this._oboFoot(`<div class="o-btnrow"><button class="o-back" id="o-back" type="button">Retour</button><button class="o-btn${canNext ? '' : ' dim'}" id="o-next" type="button" ${canNext ? '' : 'disabled'}>Continuer</button></div>`);
      root.innerHTML = `<div class="o-screen"><div class="o-left">${left}</div><div class="o-right"><div class="o-content">${body}</div>${foot}</div></div>`;
      const name = root.querySelector('#o-pname');
      const addBtn = root.querySelector('#o-add');
      const commit = () => {
        const v = name.value.trim();
        if (!v) return;
        if (editing >= 0) {
          const p = ob.people[editing];
          p.name = v;
          p.color = ob.draft.color;
        } else {
          ob.people.push({ name: v, color: ob.draft.color, cal: false, mode: 'later', calendar: '' });
        }
        ob.edit = -1;
        ob.draft = { name: '', color: OB_COLORS[0], cal: true };
        this._obPaint();
      };
      addBtn.disabled = !name.value.trim();
      name.addEventListener('input', () => { ob.draft.name = name.value; this._obSave(); addBtn.disabled = !name.value.trim(); });
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') commit(); });
      addBtn.addEventListener('click', commit);
      root.querySelectorAll('.o-sw').forEach((b) => b.addEventListener('click', () => {
        ob.draft.color = b.dataset.color;
        this._obSave();
        const tick = '<svg viewBox="0 0 24 24" width="13" height="13" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M5 12.5l4.2 4.2L19 7" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        root.querySelectorAll('.o-sw').forEach((x) => {
          const on = x === b;
          x.classList.toggle('on', on);
          x.innerHTML = on ? tick : '';
        });
      }));

      root.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); this._obStartEdit(Number(b.dataset.edit)); }));
      root.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); ob.people.splice(Number(b.dataset.rm), 1); ob.edit = -1; this._obPaint(); }));
      root.querySelectorAll('[data-row]').forEach((r) => r.addEventListener('click', (e) => { if (e.target.closest('button')) return; this._obStartEdit(Number(r.dataset.row)); }));
      const cancel = root.querySelector('#o-cancel');
      if (cancel) cancel.addEventListener('click', () => { ob.edit = -1; ob.draft = { name: '', color: OB_COLORS[0], cal: true }; this._obPaint(); });
      root.querySelector('#o-back').addEventListener('click', () => {
        if (editing >= 0) { ob.edit = -1; ob.draft = { name: '', color: OB_COLORS[0], cal: true }; this._obPaint(); return; }
        ob.step = 1;
        this._obPaint();
      });
      root.querySelector('#o-next').addEventListener('click', () => { if (!canNext) return; ob.step = 3; this._obPaint(); });
      setTimeout(() => { name.focus(); name.select(); }, 40);
      return;
    }

    if (step === 3) {
      left = this._oWeek();
      const cals = this._oCalendars();
      const mine = (calId) => ob.people.findIndex((p) => p.mode === 'link' && p.calendar === calId);
      const chip = (c, j) => {
        const p = ob.people[j];
        const on = this._obConfig
          ? (p.calendars || []).indexOf(c.id) !== -1
          : mine(c.id) === j;
        return `<button class="o-chip${on ? ' on' : ''}" type="button" data-assign="${esc(c.id)}:${j}"><span class="av" style="background:${esc(p.color)}">${esc(((p.name || '?')[0] || '?').toUpperCase())}</span>${esc(p.name)}</button>`;
      };
      const rows = cals.map((c) => `
        <div class="o-calrow">
          <div class="o-calhead"><div style="flex:1 1 auto;min-width:0"><div class="o-calname">${esc(c.name)}</div><div class="o-calsrc">${esc(c.id)}</div></div></div>
          <div class="o-calchips">${ob.people.map((p, j) => chip(c, j)).join('')}</div>
        </div>`).join('');
      const ways = `
        <div class="o-ways">
          <div class="o-way"><span class="ic">🍎</span><div><div class="nm">Mon calendrier Apple</div><div class="sub">iCloud, environ 2 minutes, une seule fois</div></div><button class="o-btn soft go" type="button" data-prov="apple">Connecter</button></div>
          <div class="o-way"><span class="ic">🔵</span><div><div class="nm">Mon calendrier Google</div><div class="sub">Environ 10 minutes, une seule fois</div></div><button class="o-btn soft go" type="button" data-prov="google">Connecter</button></div>
          <div class="o-way"><span class="ic">🏠</span><div><div class="nm">Créer un calendrier</div><div class="sub">Dans Home Assistant, chez toi, immédiat</div></div><button class="o-btn soft go" type="button" data-local>Créer</button></div>
        </div>`;
      const showWays = !cals.length || ob.add;
      body = `${this._oProgress(3)}<div style="padding-top:22px"><h2 class="o-h1 sm">${showWays ? 'Ajoute un calendrier' : 'Tes calendriers'}</h2>
        <p class="o-sub tight">${showWays ? 'Apple, Google, ou un calendrier créé dans Home Assistant. Tu choisis une fois, et il apparaît pour la personne que tu veux.' : 'Ce que l’app affiche, et pour qui. Tu pourras modifier à tout moment dans Profils.'}</p></div>
        ${showWays ? ways : `<div class="o-people" style="margin-top:18px;gap:2px">${rows}</div><div style="margin-top:14px"><button class="o-btn soft" type="button" data-addcal-open>＋ Ajouter un calendrier</button></div>`}
        ${ob.err ? `<div class="o-err">${esc(ob.err)}</div>` : ''}
        ${ob.provider === 'apple' ? `<div class="o-mask"><div class="box"><h3>Ton calendrier Apple</h3>
          <p style="margin-top:6px">Ton identifiant Apple, et un mot de passe d’application (16 caractères). Pas ton mot de passe de compte.</p>
          <input class="o-inp" id="ap-user" placeholder="prenom@icloud.com" autocomplete="off">
          <input class="o-inp" id="ap-pass" placeholder="xxxx-xxxx-xxxx-xxxx" autocomplete="off">
          <p class="o-hint2">Mot de passe d’application : Réglages → ton nom → Connexion et sécurité → Mot de passe d’application.</p>
          ${ob.err ? `<div class="o-err">${esc(ob.err)}</div>` : ''}
          <div class="btns"><button class="o-btn ghost" type="button" data-prov-close>Annuler</button><button class="o-btn" type="button" data-apple-connect>${ob.busy ? 'Connexion…' : 'Connecter'}</button></div></div></div>` : (ob.provider === 'google' ? `<div class="o-mask"><div class="box"><h3>Ton calendrier Google</h3>
          <p style="margin-top:6px">Google demande une autorisation de sa part, une seule fois. Elle se fait dans Home Assistant :</p>
          <p><b>Paramètres → Appareils et services → Ajouter une intégration → Google</b></p>
          <p>Une fois autorisé, reviens ici : tes calendriers apparaîtront dans la liste.</p>
          <p class="o-hint2">L’app ne voit jamais ton mot de passe Google, et ne demande pas accès à tes mails.</p>
          <div class="btns"><button class="o-btn" type="button" data-prov-close>J’ai compris</button></div></div></div>` : '')}`;
      foot = this._obConfig
        ? this._oboFoot(`<div class="o-btnrow"><button class="o-back" id="o-cancel" type="button">Annuler</button><span style="flex:1 1 auto"></span><button class="o-btn" id="o-save" type="button">Enregistrer</button></div>`)
        : this._oboFoot(`<div class="o-btnrow"><button class="o-back" id="o-back" type="button">Retour</button><span style="flex:1 1 auto"></span><button class="o-back" id="o-later" type="button" style="border:0">Configurer plus tard</button><button class="o-btn" id="o-next" type="button">Continuer</button></div>`);
      root.innerHTML = `<div class="o-screen"><div class="o-left">${left}</div><div class="o-right"><div class="o-content">${body}</div>${foot}</div></div>`;
      root.querySelectorAll('[data-assign]').forEach((b) => b.addEventListener('click', () => {
        const [cid, js] = b.dataset.assign.split(':');
        const j = Number(js);
        const p = ob.people[j];
        if (!p) return;
        if (this._obConfig) {
          const list = (p.calendars || []).slice();
          const i = list.indexOf(cid);
          if (i === -1) list.push(cid); else list.splice(i, 1);
          p.calendars = list;
          p.mode = list.length ? 'link' : 'later';
          p.calendar = list[0] || '';
        } else if (p.mode === 'link' && p.calendar === cid) { p.mode = 'later'; p.calendar = ''; }
        else { p.mode = 'link'; p.calendar = cid; }
        ob.err = null;
        this._obPaint();
      }));
      root.querySelectorAll('[data-prov]').forEach((b) => b.addEventListener('click', () => { ob.provider = b.dataset.prov; ob.err = null; this._obPaint(); }));
      const addOpen = root.querySelector('[data-addcal-open]');
      if (addOpen) addOpen.addEventListener('click', () => { ob.add = true; ob.err = null; this._obPaint(); });
      const appleGo = root.querySelector('[data-apple-connect]');
      if (appleGo) appleGo.addEventListener('click', () => this._obConnectApple());
      const pc = root.querySelector('[data-prov-close]');
      if (pc) pc.addEventListener('click', () => { ob.provider = null; this._obPaint(); });
      root.querySelectorAll('[data-local]').forEach((b) => b.addEventListener('click', () => this._obCreateLocal()));
      const backBtn = root.querySelector('#o-back');
      if (backBtn) backBtn.addEventListener('click', () => {
        if (ob.add && cals.length) { ob.add = false; this._obPaint(); return; }
        ob.step = 2;
        this._obPaint();
      });
      const laterBtn = root.querySelector('#o-later');
      if (laterBtn) laterBtn.addEventListener('click', () => { ob.people.forEach((p) => { if (p.mode === 'link' && !p.calendar) { p.mode = 'later'; } }); ob.err = null; ob.step = 4; this._obPaint(); });
      const cancelBtn = root.querySelector('#o-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', () => this._closeCalendars());
      const saveBtn = root.querySelector('#o-save');
      if (saveBtn) saveBtn.addEventListener('click', () => this._saveCalendars());
      root.querySelector('#o-next').addEventListener('click', () => {
        const missing = ob.people.find((p) => p.mode === 'link' && !p.calendar);
        if (missing) { ob.err = 'Choisis un calendrier pour ' + missing.name + ', ou passe à « Plus tard ».'; this._obPaint(); return; }
        ob.err = null;
        ob.step = 4;
        this._obPaint();
      });
      return;
    }

    if (step === 4) {
      left = this._oShapes();
      const create = ob.people.filter((p) => p.mode === 'create').length;
      const link = ob.people.filter((p) => p.mode === 'link' && p.calendar).length;
      body = `${this._oProgress(3)}<div style="padding-top:22px"><h2 class="o-h1 sm">Voilà ce qui va<br>être créé</h2>
        <p class="o-sub tight">Les personnes vivent dans l'application. Seuls les calendriers demandés deviennent des objets Home Assistant.</p></div>
        <div class="o-table">
          <div class="r"><span>Personnes</span><span class="n">${ob.people.length}</span></div>
          <div class="r"><span>Calendriers à créer</span><span class="n">${create}</span></div>
          <div class="r"><span>Calendriers reliés</span><span class="n">${link}</span></div>
          <div class="r"><span>Autres entités</span><span class="n">0</span></div>
        </div>
        ${ob.err ? `<div class="o-err">${esc(ob.err)}</div>` : ''}`;
      foot = this._oboFoot(`<div class="o-btnrow"><button class="o-back" id="o-back" type="button" ${ob.busy ? 'disabled' : ''}>Retour</button><button class="o-btn" id="o-install" type="button" ${ob.busy ? 'disabled' : ''}>${ob.busy ? 'Création…' : 'Terminer'}</button></div>`);
      root.innerHTML = `<div class="o-screen"><div class="o-left">${left}</div><div class="o-right"><div class="o-content">${body}</div>${foot}</div></div>`;
      root.querySelector('#o-back').addEventListener('click', () => { ob.step = 3; this._obPaint(); });
      root.querySelector('#o-install').addEventListener('click', () => this._obInstall(false));
      return;
    }

    /* prêt */
    const rep = ob.report || {};
    const profs = (rep.config && rep.config.profiles) || (this._obPreview ? (ob.people || []) : []);
    const cals = profs.filter((p) => p.calendar).length;
    const famName = (rep.config && rep.config.family_name) || ob.family || 'Ma famille';
    left = this._oReadyIllu(profs, famName);
    body = `<div class="o-ready-body">
      <div class="o-phone-only" style="gap:18px">${this._oCheckAvatars()}</div>
      <h2 class="o-h1" style="margin-top:30px">Ta famille <br class="o-br">est prête.</h2>
      <p class="o-sub" style="max-width:420px">Les tâches, les étoiles et les repas t'attendent.</p>
      <div class="o-pillsum" style="margin-top:22px"><b>${esc(famName)}</b><span class="o-dotsep"></span>${profs.length} personne${profs.length > 1 ? 's' : ''}<span class="o-dotsep"></span>${cals} calendrier${cals > 1 ? 's' : ''}</div>
    </div>`;
    foot = this._oboFoot(`<button class="o-btn" id="o-enter" type="button">Entrer dans Skylight Hub Family</button>`);
    root.innerHTML = `<div class="o-screen"><div class="o-left">${left}</div><div class="o-right"><div class="o-content">${body}</div>${foot}</div></div>`;
    root.querySelector('#o-enter').addEventListener('click', () => this._obEnter());
  }

  _oReadyIllu(profs, family) {
    const list = (profs && profs.length ? profs : (this._ob.people || [])).slice(0, 3);
    if (!list.length) return this._oCheckAvatars();
    const cols = list.map((p) => {
      const tone = (CORE && CORE.pastelOf) ? CORE.pastelOf(p.color) : '#EAF1FC';
      const name = p.name || '';
      return `<div class="o-rcol">
        <div class="o-rhead">${this._oAv((name[0] || '?').toUpperCase(), p.color || '#7FA9E8', 18)}<b>${esc(name)}</b><span class="o-rstar">${this._oIcon('star', '#B08A20', 10)}</span></div>
        <div class="o-rtile"><i style="background:${tone}"></i><i class="g"></i></div>
        <div class="o-rtile"><i class="g short"></i><i style="background:${tone}"></i></div>
      </div>`;
    }).join('');
    return `<div class="o-ready">
      <div class="o-ready-back"></div>
      <div class="o-ready-card">
        <div class="o-ready-top"><b>${esc(family || 'Ma famille')}</b><span>9:41</span></div>
        <div class="o-ready-cols" style="grid-template-columns:repeat(${list.length},1fr)">${cols}</div>
      </div>
      <div class="o-check o-ready-check"><svg viewBox="0 0 24 24" width="30" height="30" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M5 12.6l4.6 4.6L19 6.8" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    </div>`;
  }
  _obStartEdit(i) {
    const ob = this._ob;
    const p = ob.people[i];
    if (!p) return;
    ob.edit = i;
    ob.draft = { name: p.name, color: p.color, cal: p.cal };
    this._obPaint();
    setTimeout(() => {
      const el = this.shadowRoot.getElementById('o-pname');
      if (el) { el.focus(); el.select(); }
    }, 40);
  }

  async _obCreateLocal() {
    const ob = this._ob;
    if (!ob || ob.busy) return;
    if (this._obPreview) {
      ob.err = "Aperçu : la création d’un calendrier n’est pas exécutée ici.";
      this._obPaint();
      return;
    }
    try {
      ob.busy = true;
      const flow = await this._hass.callApi('POST', 'config/config_entries/flow', { handler: 'local_calendar' });
      await this._hass.callApi('POST', 'config/config_entries/flow/' + flow.flow_id, { calendar_name: 'Famille', import: 'create_empty' });
      setTimeout(() => { ob.busy = false; this._obPaint(); }, 1200);
    } catch (e) {
      ob.busy = false;
      ob.err = "Création impossible : " + ((e && e.message) || e);
      this._obPaint();
    }
  }

  async _obConnectApple() {
    const ob = this._ob;
    if (!ob || ob.busy) return;
    const root = this.shadowRoot;
    const user = (root.getElementById('ap-user') || {}).value || '';
    const pass = (root.getElementById('ap-pass') || {}).value || '';
    if (!user.trim() || !pass.trim()) {
      ob.err = 'Renseigne ton identifiant Apple et le mot de passe d’application.';
      this._obPaint();
      return;
    }
    ob.busy = true;
    ob.err = null;
    this._obPaint();
    try {
      const flow = await this._hass.callApi('POST', 'config/config_entries/flow', { handler: 'caldav' });
      await this._hass.callApi('POST', 'config/config_entries/flow/' + flow.flow_id, {
        url: 'https://caldav.icloud.com',
        username: user.trim(),
        password: pass.trim(),
        verify_ssl: true,
      });
      setTimeout(() => {
        ob.busy = false;
        ob.provider = null;
        ob.add = false;
        this._obPaint();
      }, 1500);
    } catch (e) {
      ob.busy = false;
      ob.err = 'Connexion impossible : ' + ((e && e.message) || e);
      this._obPaint();
    }
  }

  _openCalendars() {
    const profs = (this._app && this._app.profiles) || [];
    this._obConfig = true;
    this._ob = {
      step: 3,
      family: (this._app && this._app.family_name) || '',
      people: profs.map((p) => {
        const cals = (p.calendars && p.calendars.length ? p.calendars : (p.calendar ? [p.calendar] : [])).slice();
        return { id: p.id, name: p.name, color: p.accent || p.color || '#4677A8', mode: cals.length ? 'link' : 'later', calendar: cals[0] || '', calendars: cals };
      }),
      draft: { name: '', color: OB_COLORS[0], cal: true },
      edit: -1,
      err: null,
      busy: false,
      report: null,
      sheet: null,
      provider: null,
      add: false,
    };
    this._renderOnboarding();
  }

  _closeCalendars() {
    this._obConfig = false;
    this._ob = null;
    this._mounted = {};
    if (this._appTheme()) { this._paintApp(); return; }
    this._paint();
    this._show(this._view || 'accueil');
  }

  async _saveCalendars() {
    const ob = this._ob;
    if (!ob || ob.busy) return;
    ob.busy = true;
    ob.err = null;
    try {
      for (const p of ob.people) {
        if (!p.id) continue;
        await this._hass.callWS({ type: 'skylight_hub_family/calendars', profile: p.id, calendars: p.calendars || [] });
      }
    } catch (e) {
      ob.busy = false;
      ob.err = 'Enregistrement impossible : ' + ((e && e.message) || e);
      this._obPaint();
      return;
    }
    ob.busy = false;
    await this._closeCalendars();
  }

  _obOpenSheet(kind, i) {
    const ob = this._ob;
    if (!ob || !ob.people[i]) return;
    ob.sheet = { kind, person: i };
    this._obPaint();
  }

  _oSheetOpt(kind, person, value, label, desc, on) {
    return `<button class="o-sheet-opt${on ? ' on' : ''}" data-sheet-opt="${kind}" data-value="${esc(value)}" data-person="${person}" type="button">
      <span class="tx"><b>${esc(label)}</b>${desc ? `<span>${esc(desc)}</span>` : ''}</span>
      ${on ? '<svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M5 12.5l4.2 4.2L19 7" stroke="#0A7CFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}
    </button>`;
  }

  _oSheetHtml() {
    const ob = this._ob;
    const s = ob && ob.sheet;
    if (!s) return '';
    const p = ob.people[s.person];
    if (!p) return '';
    const cals = this._oCalendars();
    let title = 'Calendrier de ' + p.name;
    let sub = 'Choisis ce qui doit être fait.';
    let opts = '';
    if (s.kind === 'mode') {
      const mode = p.mode || 'later';
      opts = [
        ['create', 'Créer un calendrier', 'Un calendrier local dans Home Assistant.'],
        ['link', 'Relier un calendrier', 'Un calendrier déjà connecté (Google, Apple, CalDAV…).'],
        ['later', 'Plus tard', 'Aucun calendrier pour cette personne.'],
      ].map(([v, l, d]) => this._oSheetOpt('mode', s.person, v, l, d, mode === v)).join('');
    } else {
      sub = 'Les calendriers déjà connectés à Home Assistant.';
      opts = cals.length ? cals.map((c) => this._oSheetOpt('cal', s.person, c.id, c.name, '', p.calendar === c.id)).join('') : '<div class="o-sheet-empty">Aucun calendrier connecté. Choisis « Créer un calendrier » ou « Plus tard ».</div>';
    }
    return `<div class="o-sheetwrap" id="o-sheet">
      <div class="o-sheet-backdrop" data-sheet-close></div>
      <div class="o-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="o-sheet-grab"></div>
        <div class="o-sheet-title">${esc(title)}</div>
        <div class="o-sheet-sub">${esc(sub)}</div>
        <div class="o-sheet-list">${opts}</div>
        <button class="o-sheet-cancel" data-sheet-close type="button">Annuler</button>
      </div>
    </div>`;
  }

  async _obInstall(keep) {
    const ob = this._ob;
    if (ob.busy) return;
    if (this._obPreview) {
      if (!keep) {
        const missing = ob.people.find((p) => p.mode === 'link' && !p.calendar);
        if (missing) { ob.err = 'Choisis un calendrier pour ' + missing.name + '.'; ob.step = 3; this._obPaint(); return; }
      }
      ob.err = null;
      ob.busy = false;
      ob.report = { preview: true };
      ob.step = 5;
      this._obPaint();
      return;
    }
    if (!keep) {
      const missing = ob.people.find((p) => p.mode === 'link' && !p.calendar);
      if (missing) { ob.err = 'Choisis un calendrier pour ' + missing.name + '.'; ob.step = 3; this._obPaint(); return; }
    }
    ob.busy = true;
    ob.err = null;
    this._obPaint();
    try {
      const res = await this._hass.callWS({
        type: 'skylight_hub_family/onboard',
        family_name: keep ? ((this._app && this._app.family_name) || 'Ma famille') : (ob.family || 'Ma famille'),
        people: keep ? [] : ob.people.map((p) => ({
          name: p.name,
          color: p.color,
          create_calendar: p.mode === 'create',
          calendar: p.mode === 'link' ? (p.calendar || '') : '',
        })),
        keep: !!keep,
      });
      if (res && res.ok === false) throw new Error("L'installation a renvoyé une erreur.");
      ob.report = res || {};
      ob.busy = false;
      ob.step = 5;
      this._obPaint();
    } catch (e) {
      ob.busy = false;
      ob.err = 'Création impossible : ' + ((e && e.message) || e);
      this._obPaint();
    }
  }

  /* Premier lancement au style Apple (firstrun.js), quel que soit le thème. */
  async _renderAppleOnboarding() {
    let m = null;
    try { m = await firstrun(); } catch (e) { this._trace('firstrun ' + (e && e.message)); }
    if (!m) { this._renderOnboarding(); return; }
    this._frame = null;
    this._mounted = {};
    this.shadowRoot.innerHTML = '';
    this._obApple = m.mountOnboarding(this.shadowRoot, {
      hass: () => this._hass,
      reset: (this._app && this._app.reset_at) || 0,
      done: (theme, info) => this._obAppleDone(theme, info),
    });
  }

  /* Fin de l'accueil guidé (15 déc. 2026, l'utilisateur : « à la toute fin, quand ils arrivent sur leur interface, il faut
     mettre aussi le bonjour, adapté au style choisi ») : le « bonjour » du style choisi couvre l'écran, l'application se met
     en place dessous, puis il s'efface (au plus tôt après sa durée normale, au plus tard une fois l'app prête). */
  async _obAppleDone(theme, info) {
    const t0 = Date.now();
    let hello = null;
    try {
      const m = await firstrun();
      hello = m.showHello(document.body, { style: theme === 'skylight' ? 'skylight' : 'apple', family: (info && info.family) || '', colors: (info && info.colors) || [], hold: true });
      await hello.covered;
    } catch (e) { hello = null; }
    try {
      this._obApple = null;
      this._mounted = {};
      await this._load();
      this._syncKiosk();
      if (THEMES) { try { THEMES.applyTheme(this, theme || (this._app && this._app.theme)); } catch (e) { /* thème de base */ } }
      if (this._appTheme()) this._paintApp();
      else { this._paint(); await this._show(this._view || 'accueil'); }
      this._syncVeille();
    } finally {
      if (hello) setTimeout(() => hello.end(false), Math.max(0, hello.dur - (Date.now() - t0)));
    }
  }

  /* Tutoriel de première visite d'une vue (thème Skylight ; le thème Apple
     montre les siens depuis son cadre). */
  async _tour(view) {
    if (this._appTheme() || this._obConfig) return;
    let m = null;
    try { m = await firstrun(); } catch (e) { return; }
    if (!m || this._view !== view || this._appTheme()) return;
    const app = this._app || {};
    if (!app.tours || typeof app.tours !== 'object') app.tours = {};
    const v = view === 'repas-test' ? 'repas' : view;
    m.showTour(this.shadowRoot, { key: 'skylight:' + v, view: v, light: true, tours: app.tours, callWS: (msg) => this._hass.callWS(msg) });
  }

  async _obEnter() {
    if (this._obPreview) { location.href = '/skylight'; return; }
    this._mounted = {};
    await this._load();
    if (this._appTheme()) { this._paintApp(); return; }
    this._paint();
    await this._show(this._view);
  }

  /* ---------- données ---------- */

  async _load() {
    /* 1. La configuration de l'application : réglages, listes, repas, profils.
       C'est la seule source de vérité — plus aucun dashboard n'est requis. */
    let app = null;
    try {
      app = await this._hass.callWS({ type: 'skylight_hub_family/config' });
    } catch (e) {
      this._trace('app-err ' + (e && e.message));
    }
    this._app = app || {};
    window.__shfFamily = this._app.family_name || '';
    if (this._app && this._app.onboarding_done) this._obClearDraft();
    this._profiles = (app && app.profiles) || [];

    /* 2. Plus de repli sur un dashboard : chez un nouvel arrivant il n'existe
       pas, et une application qui marche ici mais pas là-bas ne vaut rien. */
    const inner = null;

    this._cfgs = this._buildConfigs(this._app, this._profiles, inner);
    this._trace('cfgs:' + Object.keys(this._cfgs).join(','));
  }

  /* Fabrique la configuration de chaque vue à partir des réglages de l'app. */
  _buildConfigs(app, profiles, inner) {
    const lists = (app && app.lists) || {};
    const meals = (app && app.meals) || {};
    const time = (app && app.time_entity) || 'sensor.heure_actuelle';
    /* pas de nom en dur : le tronc commun choisit la météo disponible */
    const weather = (app && app.weather_entity) || '';
    const stars = (app && app.stars_per_task) || 10;
    const evening = (app && app.evening_from) || 16;
    const profs = (profiles || []).map((p) => ({
      id: p.id, name: p.name, color: p.color, accent: p.accent,
      routine_entity: p.routine_entity, photo: p.photo, glyph: p.glyph, stars: p.stars,
      /* le compteur réellement créé : sans ça, une installation « de zéro » qui
         suffixe les noms afficherait les soldes de l'ancienne installation */
      stars_entity: p.stars_entity || '',
    }));

    const cal = {
      type: 'custom:skylight-hub-calendar-card',
      profiles: (profiles || []).map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        accent: p.accent || p.color,
        pastel: (CORE && CORE.pastelOf) ? CORE.pastelOf(p.color) : (p.color || '#EAF1FC'),
        photo: p.photo || '',
        calendar: p.calendar || '',
        calendars: Array.isArray(p.calendars) ? p.calendars : (p.calendar ? [p.calendar] : []),
      })),
      time_entity: time,
      weather_entity: weather,
      days: 4,
    };

    /* Repas DATÉS : chaque jour affiché est une vraie date (`input_text.repas_d_AAAAMMJJ`).
       Semaine 1 = la semaine en cours, semaine 2 = la suivante (sélecteur S1/S2).
       Le panneau traduit ces clés vers le planning daté de l'intégration. */
    const dates = Object.keys((app && app.plan_text) || {}).sort();
    const dayList = (from) => dates.slice(from, from + 7).map((iso) => {
      const d = new Date(iso + 'T12:00:00');
      const w = d.toLocaleDateString('fr-FR', { weekday: 'long' });
      return { label: w.charAt(0).toUpperCase() + w.slice(1), date: iso, entity: 'input_text.repas_d_' + iso.replace(/-/g, '') };
    });
    const days = dayList(0);
    const days2 = dayList(7);

    return {
      accueil: {
        type: 'custom:skylight-home-card',
        chores_entity: lists.chores || 'todo.taches_famille',
        time_entity: time,
        weather_entity: weather,
        evening_from: evening,
        profiles: (profiles || []).map((p) => ({
          id: p.id, name: p.name, color: p.color, accent: p.accent || p.color, photo: p.photo, face: p.face, glyph: p.glyph,
          routine_entity: p.routine_entity || p.routine || '',
          calendars: Array.isArray(p.calendars) ? p.calendars : (p.calendar ? [p.calendar] : []),
        })),
      },
      calendrier: cal,
      taches: {
        type: 'custom:skylight-tasks-card',
        chores_entity: lists.chores || 'todo.taches_famille',
        profiles_entity: lists.profiles || 'todo.profils',
        time_entity: time,
        weather_entity: weather,
        stars_per_task: stars,
        evening_from: evening,
        family_initial: (app && app.initial) || 'M',
        profiles: profs,
      },
      recompenses: {
        type: 'custom:skylight-rewards-card',
        rewards_entity: lists.rewards || 'todo.recompenses',
        profiles_entity: lists.profiles || 'todo.profils',
        time_entity: time,
        weather_entity: weather,
        stars_per_task: stars,
        profiles: profs,
      },
      'repas-test': {
        type: 'custom:skylight-meals-v2',
        days,
        days2,
        rows: [{ label: 'Midi', band: '#EEF6F6', pill: '#D3E9E9' }, { label: 'Soir', band: '#FFF3E2', pill: '#FEE1B6' }],
        library: lists.recipes || 'todo.plats',
        rows_entity: 'input_text.repas_lignes',
        colors_entity: 'input_text.repas_couleurs',
        report_entity: 'input_text.repas_report',
        time_entity: time,
        weather_entity: weather,
        profiles: profs,
      },
      profils: {
        type: 'custom:skylight-profiles-card',
        entity: lists.profiles || 'todo.profils',
        avatars: [],
      },
      reglages: {
        type: 'custom:skylight-settings-card',
        profiles_entity: lists.profiles || 'todo.profils',
        kiosk_entity: (app && app.kiosk_entity) || 'input_boolean.mode_kiosque',
        family_name: (app && app.family_name) || 'Ma famille',
        evening_from: evening,
        stars_per_task: stars,
        version: (app && app.version) || '',
        theme: (app && app.theme) || 'skylight',
        has_backup: !!(app && app.has_backup),
        weather_entity: weather,
        profiles: (profiles || []).map((p) => ({ id: p.id, name: p.name, color: p.color, photo: p.photo, face: p.face, glyph: p.glyph, calendars: Array.isArray(p.calendars) ? p.calendars : (p.calendar ? [p.calendar] : []) })),
        cal_countdowns: (app && app.cal_countdowns) || {},
        cal_alerts: (app && app.cal_alerts) || {},
        themes: (THEMES && THEMES.themeList) ? THEMES.themeList() : [{ id: 'skylight', name: 'Skylight Calendar', status: 'ready' }],
      },
    };
  }

  /* ---------- modules ---------- */

  async _resources() {
    if (this._resList) return this._resList;
    let list = [];
    try {
      list = await Promise.race([
        this._hass.callWS({ type: 'lovelace/resources' }),
        new Promise((r) => setTimeout(() => r([]), 3000)),
      ]);
    } catch (e) { list = []; }
    this._resList = (list || []).map((r) => String(r.url || '')).filter((u) => u && u.indexOf('[inline]') !== 0);
    return this._resList;
  }

  async _urlFor(tag) {
    const v = (this._app && this._app.version) || '';
    return `/skylight-static/${tag}.js${v ? '?v=' + v : ''}`;
  }

  async _ensure(tag, importUrl) {
    if (customElements.get(tag)) return true;
    if (!importUrl) return false;
    this._trace('import ' + importUrl);
    try {
      await Promise.race([
        import(importUrl),
        new Promise((_r, rej) => setTimeout(() => rej(new Error('import trop long')), 8000)),
      ]);
    } catch (e) { this._trace('import-err ' + (e && e.message)); }
    return !!customElements.get(tag);
  }

  /* Certaines cartes (Tâches, Récompenses…) dessinent leur propre barre : elle
     pointe vers /famille-home/… et ferait double emploi ici. */
  _stripCardNav(el) {
    try {
      const root = el.shadowRoot;
      if (!root) return;
      const add = () => {
        if (root.querySelector('style[data-skylight-nav]')) return;
        const st = document.createElement('style');
        st.setAttribute('data-skylight-nav', '1');
        st.textContent = '.rail,.tabbar,.logo{display:none!important}.f-navscrim,.f-navsheet{display:none!important}';
        root.appendChild(st);
      };
      add();
      this._navObs = this._navObs || [];
      this._navObs.push(new MutationObserver(add));
      this._navObs[this._navObs.length - 1].observe(root, { childList: true });
    } catch (e) { this._trace('strip-err ' + (e && e.message)); }
  }

  async _card(wrap, tag, cfg, url) {
    const ok = await this._ensure(tag, url);
    if (!ok) {
      wrap.innerHTML = `<div class="err">Le module « ${esc(tag)} » n'est pas disponible (${esc(url)}).</div>`;
      return null;
    }
    const el = document.createElement(tag);
    if (typeof el.setConfig !== 'function') {
      wrap.innerHTML = `<div class="err">Élément « ${esc(tag)} » non défini après import.</div>`;
      return null;
    }
    el.style.height = '100%';
    el.style.display = 'block';
    try { el.setConfig(cfg); } catch (e) {
      wrap.innerHTML = `<div class="err">Configuration refusée par « ${esc(tag)} » : ${esc(e && e.message)}</div>`;
      this._trace('setconfig-err ' + (e && e.message));
      return null;
    }
    wrap.appendChild(el);
    try { el.hass = this._appHass(); } catch (e) { this._trace('hass-err ' + (e && e.message)); }
    /* Le CSS du thème entre dans la carte AVANT son premier rendu utile.
       Avant, un balayage toutes les 500 ms s'en chargeait : la carte
       apparaissait d'abord en Skylight, puis basculait. */
    try {
      if (THEMES && typeof THEMES.onCard === 'function') THEMES.onCard(this, el);
    } catch (e) { this._trace('theme-card-err ' + (e && e.message)); }
    this._trace('ok ' + tag);
    return el;
  }

  /* ---------- vues ---------- */

  async _show(view) {
    this._view = view;
    this._active();
    const body = this.shadowRoot.getElementById('body');
    if (!body) return;
    if (!this._mounted[view]) {
      try {
        const m = await this._mount(body, view);
        this._mounted[view] = m;
      } catch (e) {
        this._trace('mount-err ' + (e && e.message));
        let wrap = body.querySelector('.view');
        if (!wrap) { wrap = document.createElement('div'); wrap.className = 'view'; body.appendChild(wrap); }
        wrap.innerHTML = `<div class="err">Vue « ${esc(view)} » : ${esc(e && e.message)}</div>`;
        this._mounted[view] = { wrap };
      }
    }
    /* une navigation plus récente a pu prendre la main pendant le montage */
    if (this._view !== view) return;
    for (const [k, m] of Object.entries(this._mounted)) {
      if (m && m.wrap) m.wrap.classList.toggle('on', k === view);
    }
    setTimeout(() => window.dispatchEvent(new Event('resize')), 40);
    setTimeout(() => this._tour(view), 450);
  }

  /* ---------- adaptateur : les cartes parlent à Home Assistant, la V2 répond ---------- */

  _virtualStates() {
    const st = Object.assign({}, this._hass.states);
    const app = this._app || {};
    /* Masque les entités d'une éventuelle installation v1 : la V2 ne lit QUE
       ses propres données, même sur une instance qui contient déjà tout. */
    for (const key of Object.keys(st)) {
      if (/^(input_text\.repas_|input_number\.ordre_colonne|counter\.etoiles_|input_boolean\.mode_kiosque)/.test(key)) {
        delete st[key];
      }
    }
    for (const extra of ['couleurs', 'report']) {
      const key = 'input_text.repas_' + extra;
      st[key] = { entity_id: key, state: String((app.meals || {})[key] || ''), attributes: {} };
    }
    for (const p of app.profiles || []) {
      const id = 'counter.etoiles_' + p.id;
      st[id] = { entity_id: id, state: String((app.stars || {})[p.id] || 0), attributes: {} };
    }
    for (const [ent, val] of Object.entries(app.meals || {})) {
      if (/^input_text\.repas_(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)2?$/.test(ent)) continue; // anciens repas (avant les dates)
      st[ent] = { entity_id: ent, state: String(val == null ? '' : val), attributes: {} };
    }
    /* repas datés et créneaux, lus dans le planning de l'intégration */
    for (const [iso, val] of Object.entries(app.plan_text || {})) {
      const key = 'input_text.repas_d_' + iso.replace(/-/g, '');
      st[key] = { entity_id: key, state: String(val || ''), attributes: {} };
    }
    st['input_text.repas_lignes'] = { entity_id: 'input_text.repas_lignes', state: String(app.plan_rows || ''), attributes: {} };
    st['input_boolean.mode_kiosque'] = {
      entity_id: 'input_boolean.mode_kiosque',
      state: app.kiosk ? 'on' : 'off',
      attributes: {},
    };
    st['input_number.ordre_colonne_a_faire'] = {
      entity_id: 'input_number.ordre_colonne_a_faire',
      state: String(app.order || 0),
      attributes: { min: 0, max: 20, step: 1 },
    };
    /* Listes (tâches, routines, récompenses, profils) : un état qui change dès que leur contenu change.
       Les vues comparent état + date de mise à jour pour savoir quand relire : sans ces états, une photo
       modifiée dans Tâches n'arrivait dans Récompenses qu'au rechargement de la page. */
    if (this._listSigApp !== app) {
      this._listSigApp = app;
      const hash = (v) => { const t = JSON.stringify(v || null); let x = 5381; for (let i = 0; i < t.length; i++) x = ((x << 5) + x + t.charCodeAt(i)) | 0; return String(x >>> 0); };
      const sigs = {};
      for (const [ent, items] of Object.entries(app.lists || {})) if (/^todo\./.test(ent)) sigs[ent] = [String((items || []).length), hash(items)];
      sigs[PROFILES] = [String((app.profiles || []).length), hash(app.profiles)];
      this._listSigs = sigs;
    }
    for (const [ent, [n, h]] of Object.entries(this._listSigs || {})) {
      if (!st[ent]) st[ent] = { entity_id: ent, state: n, attributes: {}, last_updated: h, last_changed: h };
      else st[ent] = Object.assign({}, st[ent], { last_updated: h + '|' + (st[ent].last_updated || '') });
    }
    const now = new Date();
    st['sensor.heure_actuelle'] = {
      entity_id: 'sensor.heure_actuelle',
      state: String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'),
      attributes: {},
    };
    return st;
  }

  _appHass() {
    if (this._proxy) return this._proxy;
    const self = this;
    const real = this._hass;
    this._proxy = new Proxy(real, {
      get(target, prop) {
        if (prop === 'states') return self._virtualStates();
        if (prop === 'callWS') return (msg) => self._routeWS(msg);
        if (prop === 'callService') return (d, s, data, tgt, ...rest) => self._routeService(d, s, data, tgt, ...rest);
        const v = target[prop];
        return typeof v === 'function' ? v.bind(target) : v;
      },
    });
    return this._proxy;
  }

  async _routeWS(msg) {
    if (msg && msg.type === 'todo/item/list') {
      const r = await this._hass.callWS({ type: 'skylight_hub_family/list', entity: msg.entity_id });
      return { items: (r && r.items) || [] };
    }
    if (msg && msg.type === 'skylight_hub_family/plan_leftovers') {
      const r = await this._hass.callWS(msg);
      await this._refreshData();
      return r;
    }
    return this._hass.callWS(msg);
  }

  async _routeService(domain, service, data, target, notifyOnError, returnResponse) {
    const d = data || {};
    let ent = d.entity_id || (target && target.entity_id) || '';
    if (Array.isArray(ent)) ent = ent[0];
    try {
      if (domain === 'todo' && service === 'get_items') {
        const r = await this._hass.callWS({ type: 'skylight_hub_family/list', entity: ent });
        const items = (r && r.items) || [];
        if (returnResponse === true) return { response: { [ent]: { items } } };
        return { response: { [ent]: { items } } };
      }
      if (domain === 'input_number' && ent === 'input_number.ordre_colonne_a_faire') {
        await this._hass.callWS({ type: 'skylight_hub_family/settings', order: Number(d.value || 0) });
        await this._refreshData();
        return;
      }
      if (domain === 'todo') {
        const op = service === 'add_item' ? 'add'
          : service === 'update_item' ? 'update'
            : service === 'remove_item' ? 'remove'
              : service === 'remove_completed_items' ? 'remove_completed' : null;
        if (op) {
          await this._hass.callWS({
            type: 'skylight_hub_family/todo',
            entity: ent,
            op,
            item: d.item,
            item_uid: d.item,
            rename: d.rename,
            description: d.description,
            status: d.status,
          });
          await this._refreshData();
          return;
        }
      }
      if (domain === 'script' && (service === 'etoiles' || service === 'turn_on') && d.profil) {
        const msg = { type: 'skylight_hub_family/stars', profile: d.profil, delta: Number(d.delta || 0) };
        if (d.why) msg.why = String(d.why).slice(0, 80);
        if (d.kind) msg.kind = d.kind;
        if (d.em) msg.em = String(d.em).slice(0, 16);
        await this._hass.callWS(msg);
        await this._refreshData();
        return;
      }
      if (domain === 'counter') {
        const m = /^counter\.etoiles_(.+)$/.exec(ent);
        if (m) {
          if (service === 'set_value') {
            await this._hass.callWS({ type: 'skylight_hub_family/stars', profile: m[1], value: Number(d.value || 0) });
          } else {
            const delta = service === 'increment' ? 1 : service === 'decrement' ? -1 : 0;
            await this._hass.callWS({ type: 'skylight_hub_family/stars', profile: m[1], delta });
          }
          await this._refreshData();
          return;
        }
      }
      if (domain === 'calendar' && service === 'delete_event') {
        /* Home Assistant n'a pas de service `calendar.delete_event` : la
           suppression passe par WebSocket. Si le calendrier ne l'autorise pas
           (Google, par exemple), on le dit clairement au lieu de laisser
           remonter « Service not found ». */
        const st = this._hass.states && this._hass.states[ent];
        const flags = st && st.attributes ? Number(st.attributes.supported_features || 0) : 0;
        if (!(flags & 2)) {
          throw new Error('Ce calendrier autorise seulement la création depuis Home Assistant (Google, par exemple) : supprimez l\'événement depuis l\'application du calendrier.');
        }
        if (!d.uid) {
          throw new Error('Home Assistant ne transmet pas l\'identifiant de cet événement à l\'application : supprimez-le depuis l\'application Calendrier de Home Assistant.');
        }
        const payload = { type: 'calendar/event/delete', entity_id: ent, uid: d.uid };
        if (d.recurrence_id) payload.recurrence_id = d.recurrence_id;
        if (d.recurrence_range) payload.recurrence_range = d.recurrence_range;
        await this._hass.callWS(payload);
        await this._refreshData();
        return;
      }
      if (domain === 'input_text' && service === 'set_value') {
        const md = String(ent).match(/^input_text\.repas_d_(\d{4})(\d{2})(\d{2})$/);
        if (md) {
          await this._hass.callWS({ type: 'skylight_hub_family/plan_text', date: `${md[1]}-${md[2]}-${md[3]}`, value: String(d.value == null ? '' : d.value) });
          await this._refreshData();
          return;
        }
        if (ent === 'input_text.repas_lignes') {
          await this._hass.callWS({ type: 'skylight_hub_family/slots_text', value: String(d.value == null ? '' : d.value) });
          await this._refreshData();
          return;
        }
        /* Garde-fou : seules les clés de repas connues sont acceptées. Une carte
           qui se tromperait d'`entity_id` ne doit pas créer de clé parasite. */
        if (!/^input_text\.repas_(couleurs|report)$/.test(ent)) {
          this._trace('input_text ignore ' + ent);
          return;
        }
        await this._hass.callWS({ type: 'skylight_hub_family/text', entity: ent, value: String(d.value == null ? '' : d.value) });
        await this._refreshData();
        return;
      }
      if (domain === 'input_boolean' && ent === 'input_boolean.mode_kiosque'
        && (service === 'turn_on' || service === 'turn_off')) {
        await this._hass.callWS({ type: 'skylight_hub_family/settings', kiosk: service === 'turn_on' });
        await this._refreshData();
        return;
      }
    } catch (e) {
      this._trace('route-err ' + (e && e.message));
    }
    return this._hass.callService(domain, service, data, target, notifyOnError, returnResponse);
  }

  async _refreshData() {
    try {
      this._app = await this._hass.callWS({ type: 'skylight_hub_family/config' });
      window.__shfFamily = this._app.family_name || '';
      this._cfgs = this._buildConfigs(this._app, this._app.profiles || [], null);
      this._proxy = null;
      this._pushApp();
      const ph = this._appHass();
      for (const m of Object.values(this._mounted)) {
        if (m && m.el) { try { m.el.hass = ph; } catch (e) { /* ignore */ } }
      }
      this._syncKiosk();
    } catch (e) {
      this._trace('refresh-err ' + (e && e.message));
    }
  }

  async _mount(body, view) {
    const wrap = document.createElement('div');
    wrap.className = 'view';
    wrap.dataset.view = view;
    body.appendChild(wrap);

    /* Un thème peut FOURNIR SES PROPRES ÉCRANS.
       C'est ce qui permet une vraie refonte : le thème ne réhabille pas les
       cartes, il rend son propre DOM (dans le shadow root du panneau, donc son
       CSS s'applique sans traverser de frontière). Skylight n'implémente rien :
       il garde exactement les cartes d'origine. */
    if (THEMES && typeof THEMES.renderView === 'function') {
      try {
        if (THEMES.renderView(this, view, wrap)) return { wrap, themed: true };
      } catch (e) {
        this._trace('theme-view-err ' + (e && e.message));
      }
    }

    const cfg = this._cfgs[view];
    if (!cfg || !cfg.type) {
      wrap.innerHTML = `<div class="placeholder">${CORE.emptyHtml('\u{1F6A7}', 'Cette vue n\u2019a pas encore de configuration.')}</div>`;
      return { wrap };
    }
    const type = String(cfg.type);
    if (type.indexOf('custom:') !== 0) {
      wrap.innerHTML = `<div class="placeholder">${CORE.emptyHtml('\u{1F6A7}', 'Carte standard non gérée par le panneau.')}</div>`;
      return { wrap };
    }
    const tag = type.slice(7);
    const url = await this._urlFor(tag);
    const el = await this._card(wrap, tag, cfg, url);
    if (el) this._stripCardNav(el);
    return { wrap, el };
  }
}

if (!customElements.get('skylight-hub-panel')) customElements.define('skylight-hub-panel', FamillePanel);
