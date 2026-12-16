/* Mode sombre du style Skylight.
 *
 * Les écrans Skylight écrivent leurs couleurs en dur (près de 900). Plutôt que de les doubler une
 * à une, on les repeint au moment où elles arrivent dans la page : chaque feuille de style et
 * chaque attribut `style` / `fill` / `stroke` passe par darkCss(), qui raisonne par rôle :
 *   - fond (background, border, ombre…) : les fonds clairs deviennent sombres, les pastels des
 *     personnes deviennent des teintes profondes de la même couleur ;
 *   - texte (color, fill, stroke…) : l'encre sombre devient claire, le blanc reste blanc ;
 *   - le reste (variables --ev, --pb…) : les extrêmes s'inversent, les couleurs vives restent.
 * Les photos et les emoji ne sont pas touchés. Revenir en clair remet les couleurs d'origine.
 *
 * Réglage partagé avec le style Apple : localStorage « maison-theme » = auto | light | dark.
 */

const THK = 'maison-theme';
export const look = () => { try { return localStorage.getItem(THK) || 'auto'; } catch (e) { return 'auto'; } };
const MQ = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
export const isDark = () => { const l = look(); return l === 'dark' || (l === 'auto' && !!(MQ && MQ.matches)); };

/* ---------- couleurs ---------- */
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
function parse(c) {
  let m = c.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map((x) => x + x).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  m = c.match(/^rgba?\(\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)$/i);
  if (m) {
    let a = m[4] == null ? 1 : (String(m[4]).endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
    return { r: +m[1], g: +m[2], b: +m[3], a };
  }
  if (/^white$/i.test(c)) return { r: 255, g: 255, b: 255, a: 1 };
  if (/^black$/i.test(c)) return { r: 0, g: 0, b: 0, a: 1 };
  return null;
}
function toHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return { h, s, l };
}
function fromHsl(h, s, l) {
  if (!s) { const v = Math.round(l * 255); return { r: v, g: v, b: v }; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return { r: Math.round(f(h + 1 / 3) * 255), g: Math.round(f(h) * 255), b: Math.round(f(h - 1 / 3) * 255) };
}
const out = ({ r, g, b }, a) => (a >= 0.999 ? '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('') : `rgba(${r},${g},${b},${+a.toFixed(3)})`);

/* rôle : 'bg' (fond), 'fg' (texte, traits), 'any' (on ne sait pas) */
export function darkColor(c, role) {
  const p = parse(c);
  if (!p) return c;
  const { h, s, l } = toHsl(p);
  const neutral = s < 0.16 || (l > 0.93 && s < 0.5);
  let L = l, S = s, A = p.a;
  /* noir translucide : ombres et voiles — inchangé ; blanc translucide : reflets, qu'on adoucit */
  if (p.a < 0.6 && l < 0.08) return c;
  if (p.a < 0.6 && l > 0.94) { return role === 'fg' ? c : out(p, p.a * 0.32); }
  if (role === 'fg') {
    if (neutral) L = l < 0.62 ? 0.95 - l * 0.55 : l;
    else if (l < 0.42) { L = 0.86 - l * 0.35; S = Math.min(s, 0.55); }
    else if (l < 0.62) { L = 0.66 + (l - 0.42) * 0.3; }
  } else if (role === 'bg') {
    if (neutral) L = l >= 0.5 ? 0.105 + (1 - l) * 0.95 : Math.max(l, 0.22);
    else if (l > 0.72) { L = 0.2 + (1 - l) * 0.55; S = Math.min(s, 0.42); }
    else if (l > 0.58) { L = 0.4 + (l - 0.58) * 0.25; S = Math.min(s, 0.62); }
    else if (l < 0.25) L = Math.max(l, 0.22);
  } else {
    if (neutral) L = l >= 0.5 ? 0.105 + (1 - l) * 0.95 : 0.95 - l * 0.55;
    else if (l > 0.72) { L = 0.2 + (1 - l) * 0.55; S = Math.min(s, 0.42); }
    else if (l > 0.58) { L = 0.4 + (l - 0.58) * 0.25; S = Math.min(s, 0.62); }
    else if (l < 0.3) { L = 0.86 - l * 0.35; S = Math.min(s, 0.55); }
  }
  return out(fromHsl(h, clamp(S), clamp(L)), A);
}

const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b/g;
const FG_PROPS = /^(color|fill|stroke|caret-color|-webkit-text-fill-color|text-decoration-color|accent-color|stop-color|outline-color|column-rule-color)$/i;
const BG_PROPS = /^(background|background-color|background-image|border|border-[a-z-]*|box-shadow|outline|text-shadow|filter)$/i;
const roleOf = (prop) => (FG_PROPS.test(prop) ? 'fg' : (BG_PROPS.test(prop) ? 'bg' : 'any'));
const mapValue = (prop, val) => {
  const r = roleOf(prop.trim());
  return val.replace(COLOR_RE, (c) => darkColor(c, r === 'bg' && /shadow/i.test(prop) ? 'bg' : r));
};

const cssCache = new Map();
export function darkCss(css) {
  if (!css) return css;
  const hit = cssCache.get(css);
  if (hit != null) return hit;
  const res = css.replace(/([-a-zA-Z]+)(\s*:\s*)([^;{}]+)/g, (m, prop, sep, val) => (COLOR_RE.test(val) ? (COLOR_RE.lastIndex = 0, prop + sep + mapValue(prop, val)) : (COLOR_RE.lastIndex = 0, m)));
  if (cssCache.size > 400) cssCache.clear();
  cssCache.set(css, res);
  return res;
}

/* ---------- repeindre la page ---------- */
const ORIG = new WeakMap(); /* nœud → { text } ou { attrs: {nom: valeur d'origine} } */
const MINE = new WeakMap(); /* nœud → dernière valeur écrite par nous (pour ignorer notre propre écriture) */
const ATTRS = ['style', 'fill', 'stroke', 'stop-color'];
const SKIP = (el) => el.closest && el.closest('[data-nodark]');

function paintStyle(st, on) {
  const o = ORIG.get(st);
  const cur = st.textContent;
  if (o && o.mine === cur) { if (!on) { st.textContent = o.text; ORIG.delete(st); } return; }
  if (!on) return;
  const d = darkCss(cur);
  ORIG.set(st, { text: cur, mine: d });
  if (d !== cur) st.textContent = d;
}
function paintAttr(el, name, on) {
  const v = el.getAttribute(name);
  let o = ORIG.get(el);
  const mine = MINE.get(el) || {};
  if (v != null && mine[name] === v) { if (!on && o && o.attrs && name in o.attrs) { el.setAttribute(name, o.attrs[name]); delete mine[name]; } return; }
  if (!on || v == null) return;
  const d = name === 'style' ? darkCss(v) : darkColor(v.trim(), 'fg');
  if (!o) { o = { attrs: {} }; ORIG.set(el, o); }
  if (!o.attrs) o.attrs = {};
  o.attrs[name] = v;
  mine[name] = d; MINE.set(el, mine);
  if (d !== v) el.setAttribute(name, d);
}

const OBS = new Map(); /* shadowRoot → MutationObserver */
let ON = false;
function walk(root, on) {
  if (!root) return;
  const nodes = root.querySelectorAll ? root.querySelectorAll('*') : [];
  for (const el of nodes) {
    if (el.tagName === 'IFRAME') continue;
    if (SKIP(el)) continue;
    if (el.tagName === 'STYLE') paintStyle(el, on);
    for (const a of ATTRS) if (el.hasAttribute(a)) paintAttr(el, a, on);
    if (el.shadowRoot) watch(el.shadowRoot);
  }
}
function watch(root) {
  if (OBS.has(root)) { if (ON) walk(root, true); return; }
  const mo = new MutationObserver((muts) => {
    if (!ON) return;
    for (const m of muts) {
      if (m.type === 'attributes') { if (!SKIP(m.target)) paintAttr(m.target, m.attributeName, true); continue; }
      if (m.type === 'characterData') { const st = m.target.parentNode; if (st && st.tagName === 'STYLE') paintStyle(st, true); continue; }
      if (m.target && m.target.tagName === 'STYLE') { paintStyle(m.target, true); continue; }
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1 || n.tagName === 'IFRAME' || SKIP(n)) continue;
        if (n.tagName === 'STYLE') paintStyle(n, true);
        for (const a of ATTRS) if (n.hasAttribute(a)) paintAttr(n, a, true);
        if (n.shadowRoot) watch(n.shadowRoot);
        walk(n, true);
      }
    }
  });
  mo.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  OBS.set(root, mo);
  if (ON) walk(root, true);
}

/* Certaines cartes ouvrent leur zone d'affichage (shadowRoot) seulement au premier dessin, une fois
   déjà dans la page : on la surveille dès sa création. */
if (typeof Element !== 'undefined' && !Element.prototype.__shfDark) {
  const orig = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (init) {
    const r = orig.call(this, init);
    if (/^(SKYLIGHT|FAMILLE)-/.test(this.tagName)) queueMicrotask(() => watch(r));
    return r;
  };
  Element.prototype.__shfDark = true;
}

/* Le panneau appelle apply(shadowRoot, host) au démarrage et à chaque changement de réglage. */
export function apply(root, host, allowed = true) {
  const want = !!allowed && isDark();
  if (want === ON && OBS.has(root)) return want;
  ON = want;
  if (host) { host.style.colorScheme = want ? 'dark' : ''; host.toggleAttribute('data-dark', want); }
  if (want) watch(root);
  /* revenir en clair : chaque nœud reprend sa couleur d'origine */
  for (const r of OBS.keys()) walk(r, want);
  return want;
}
if (MQ && MQ.addEventListener) MQ.addEventListener('change', () => window.dispatchEvent(new CustomEvent('skylight-look-changed', { detail: { look: look() } })));
