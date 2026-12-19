/* Pont entre l'application Apple et l'intégration Home Assistant.
 *
 * Chargé AVANT tous les autres scripts. Deux modes :
 *   - dans Home Assistant (cadre affiché par le panneau) : on lit les données de
 *     l'intégration, on construit l'état de l'application, puis on charge les
 *     scripts ; chaque `save()` renvoie les changements à l'intégration ;
 *   - seule (ouverte directement, pour le développement) : données d'exemple.
 *
 * RÈGLE : les deux thèmes partagent EXACTEMENT les mêmes données. On écrit dans
 * le format des cartes Skylight (listes `todo.*`, description JSON) ; ce que
 * seule l'application Apple sait faire s'ajoute en champs supplémentaires, sans
 * jamais retirer un champ existant (on repart toujours de la description lue).
 */
(function () {
  'use strict';
  const SCRIPTS = ['emoji', 'agenda', 'app', 'mural', 'rewards', 'accueil', 'taches-verre', 'profils'];
  /* dans Home Assistant seulement : les rendez-vous viennent des vrais calendriers */
  const HA_SCRIPTS = SCRIPTS.concat(['ha-cal']);
  const D = 'skylight_hub_family';
  const VER = (document.currentScript && (document.currentScript.src.match(/[?&]v=([^&]+)/) || [])[1]) || '';

  /* L'hôte : le panneau qui contient ce cadre (même origine). */
  function panelHost() {
    try {
      const fe = window.frameElement;
      const root = fe && fe.getRootNode && fe.getRootNode();
      const host = root && root.host;
      return host && host._hass ? host : null;
    } catch (e) { return null; }
  }

  /* Verre sans calcul inutile (19 déc. 2026, tablette d'entrée de gamme : Tâches et Récompenses à 15 images/s).
     Mesuré sur la tablette : le flou n'est pas cher en lui-même (Accueil, Calendrier, Repas : 58 images/s). Il le devient
     dès que quelque chose bouge à l'écran (emoji qui flottent, fiche qui s'ouvre, étoiles qui volent) : le navigateur
     recalcule alors TOUS les flous à chaque image. Or une plaque de verre posée sur le fond uni de l'app floute… un aplat :
     le flou d'une couleur unie est cette même couleur. Pour ces plaques, on peint directement la couleur que le verre
     produirait (fond filtré par saturation et luminosité, puis la teinte de la plaque par-dessus) : même rendu au pixel près,
     sans aucun calcul à chaque image. Le vrai flou reste partout où quelque chose passe derrière : barre d'onglets sur la
     liste qui défile, fiches, menus, veille sur son fond d'écran, célébration.
     Une plaque n'est aplatie que si, derrière elle, il n'y a que le fond de l'app (aucun parent peint, rien d'autre en
     dessous) et que ni elle ni ses parents ne flottent (fixe, collant, absolu) : rien ne pourra jamais passer derrière. */
  (function verrePlat() {
    const D = document;
    try { if (localStorage.getItem('skylight.verrePlat') === 'off') return; } catch (e) { /* ignore */ } // pour comparer
    const parse = (c) => {
      let m = /^rgba?\(([^)]+)\)$/.exec(c);
      if (m) { const v = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); return [v[0] / 255, v[1] / 255, v[2] / 255, v.length > 3 ? v[3] : 1]; }
      m = /^color\(srgb ([^)]+)\)$/.exec(c);
      if (m) { const v = m[1].split(/[\s\/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
      return null;
    };
    const css = (c) => `rgb(${c.slice(0, 3).map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255)).join(',')})`;
    const over = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
    const cl = (x) => Math.min(1, Math.max(0, x));
    // le filtre du verre appliqué à une couleur unie (le flou d'un aplat ne change rien) ; null si un autre filtre est en jeu
    const filt = (f, c) => {
      let [r, g, b] = c; const re = /([a-z-]+)\(([^)]*)\)/g; let m, n = 0;
      while ((m = re.exec(f))) {
        n++; const v = parseFloat(m[2]) / (/%/.test(m[2]) ? 100 : 1);
        if (m[1] === 'blur') continue;
        if (m[1] === 'saturate') { const s = v; [r, g, b] = [cl((0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b), cl((0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b), cl((0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b)]; continue; }
        if (m[1] === 'brightness') { [r, g, b] = [cl(r * v), cl(g * v), cl(b * v)]; continue; }
        return null;
      }
      return n ? [r, g, b, 1] : null;
    };
    const flou = (cs) => { const f = cs.backdropFilter || cs.webkitBackdropFilter; return f && f !== 'none' ? f : ''; };
    const vide = (cs) => { const c = parse(cs.backgroundColor); return (!c || c[3] === 0) && cs.backgroundImage === 'none'; };
    // une boîte qui ne peint rien elle-même (conteneur transparent sans texte propre, sans bord ni ombre ni pseudo-élément)
    const muet = (e) => {
      if (/^(IMG|SVG|CANVAS|VIDEO|IFRAME|INPUT|svg)$/.test(e.tagName)) return false;
      const w = D.defaultView, cs = w.getComputedStyle(e);
      if (!vide(cs) || cs.boxShadow !== 'none' || flou(cs) || cs.outlineStyle !== 'none' || parseFloat(cs.borderTopWidth) || parseFloat(cs.borderBottomWidth) || parseFloat(cs.borderLeftWidth) || parseFloat(cs.borderRightWidth)) return false;
      for (const ps of ['::before', '::after']) if (w.getComputedStyle(e, ps).content !== 'none') return false;
      for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return false;
      return true;
    };
    // derrière el : rien que le fond de l'app (renvoie sa couleur), sinon null
    function fondUni(el) {
      const w = D.defaultView, root = D.documentElement;
      let socle = null;
      for (let e = el; e && e !== root; e = e.parentElement) {
        const cs = w.getComputedStyle(e);
        // 19 déc. 2026 (Repas sur tablette : 14 tuiles gardaient leur vrai flou, posées sur une carte blanche) : un parent d'une
        // seule couleur opaque, sans image, sans ombre intérieure ni pseudo-élément, est un fond uni aussi bien que celui de l'app
        if (e !== el && e !== D.body && !vide(cs)) {
          const c = parse(cs.backgroundColor);
          if (c && c[3] === 1 && cs.backgroundImage === 'none' && cs.opacity === '1' && cs.filter === 'none' && cs.mixBlendMode === 'normal' && !ombres(cs.boxShadow).some((o) => !o || o.inset) && ['::before', '::after'].every((ps) => w.getComputedStyle(e, ps).content === 'none')) { socle = c; break; }
          return null;
        }
        if (/^(fixed|sticky|absolute)$/.test(cs.position) || cs.opacity !== '1' || cs.transform !== 'none' && e !== el || cs.filter !== 'none' || cs.mixBlendMode !== 'normal') return null;
      }
      const bc = parse(w.getComputedStyle(D.body).backgroundColor), hc = parse(w.getComputedStyle(root).backgroundColor);
      const bg = socle || (bc && bc[3] === 1 ? bc : hc && hc[3] === 1 ? hc : null); if (!bg) return null;
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null;
      const anc = new Set(); for (let e = el.parentElement; e; e = e.parentElement) anc.add(e);
      for (const [x, y] of [[.5, .5], [.08, .08], [.92, .08], [.08, .92], [.92, .92]]) {
        const px = r.left + r.width * x, py = r.top + r.height * y;
        if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) continue;
        // la liste va du dessus vers le dessous : ce qui est au-dessus de la plaque (veille, fiche…) ne compte pas
        let dessous = false;
        for (const e of D.elementsFromPoint(px, py)) { if (e === el || el.contains(e) || anc.has(e)) { dessous = true; continue; } if (!dessous || muet(e)) continue; return null; }
      }
      return bg;
    }
    // ---- la bande de réfraction (::after) des barres : on la « cuit » une fois dans une image, exactement comme le
    // navigateur la calcule (fond de l'app + matière du ::before avec ses reflets, bords en miroir, même flou, mêmes réglages)
    const CAN = (() => { try { const c = D.createElement('canvas').getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } })();
    const split = (str) => { const out = []; let d = 0, cur = ''; for (const ch of str) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
    const ombres = (str) => str === 'none' ? [] : split(str).map((x) => { const m = /^((?:rgba?|color)\([^)]*\))\s+(.*)$/.exec(x); if (!m) return null; const rest = m[2].split(/\s+/); const inset = rest.includes('inset'); const n = rest.filter((t) => t !== 'inset').map(parseFloat); return { c: m[1], x: n[0] || 0, y: n[1] || 0, b: n[2] || 0, s: n[3] || 0, inset }; });
    const rrect = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    // image W×H (px CSS) déjà dessinée dans src (à la résolution k) → même image passée au filtre, bords en miroir
    function filtrer(src, W, H, k, f) {
      const bl = /blur\(([\d.]+)px\)/.exec(f); const m = Math.ceil(3 * (bl ? parseFloat(bl[1]) : 0) * k) + 2;
      const w = src.width, h = src.height, P = D.createElement('canvas'); P.width = w + 2 * m; P.height = h + 2 * m; const p = P.getContext('2d');
      for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) {
        const fx = ox !== 0, fy = oy !== 0, x = m + ox * w, y = m + oy * h;
        p.save(); p.translate(x + (fx ? w : 0), y + (fy ? h : 0)); p.scale(fx ? -1 : 1, fy ? -1 : 1); p.drawImage(src, 0, 0); p.restore();
      }
      const O = D.createElement('canvas'); O.width = w; O.height = h; const o = O.getContext('2d');
      o.filter = f.replace(/blur\(([\d.]+)px\)/, (_, v) => `blur(${parseFloat(v) * k}px)`); o.drawImage(P, -m, -m);
      return O;
    }
    function cuireBande(el, b, a, mat, grad) {
      if (!CAN) return '';
      const r = el.getBoundingClientRect(), W = r.width, H = r.height; if (W < 4 || H < 4) return '';
      const rad = b.borderTopLeftRadius; if (/\s/.test(rad.trim()) || /%/.test(rad)) return ''; const R = parseFloat(rad) || 0;
      const k = Math.min(2, devicePixelRatio || 1), S = D.createElement('canvas'); S.width = Math.round(W * k); S.height = Math.round(H * k);
      const c = S.getContext('2d'); c.scale(k, k);
      const bg = fondUni(el); if (!bg) return '';
      c.fillStyle = css(bg); c.fillRect(0, 0, W, H);
      c.save(); c.beginPath(); rrect(c, 0, 0, W, H, R); c.clip();
      c.fillStyle = css(mat); c.fillRect(0, 0, W, H);
      if (grad) { const g = c.createLinearGradient(0, 0, 0, H * grad[1]); const t = grad[0]; g.addColorStop(0, `rgba(${t.slice(0, 3).map((x) => Math.round(x * 255)).join(',')},${t[3]})`); g.addColorStop(1, `rgba(${t.slice(0, 3).map((x) => Math.round(x * 255)).join(',')},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H * grad[1]); }
      const FAR = 4 * (W + H);
      for (const o of ombres(b.boxShadow)) {
        if (!o) return ''; if (!o.inset) continue;
        c.save(); c.beginPath(); c.rect(-FAR - 2 * W, -2 * H, 5 * W, 5 * H); rrect(c, -FAR + o.x + o.s, o.y + o.s, W - 2 * o.s, H - 2 * o.s, Math.max(0, R - o.s));
        c.shadowColor = o.c; c.shadowBlur = o.b * k; c.shadowOffsetX = FAR * k; c.shadowOffsetY = 0; c.fillStyle = '#000'; c.fill('evenodd'); c.restore();
      }
      c.restore();
      try { return filtrer(S, W, H, k, flou(a)).toDataURL(); } catch (e) { return ''; }
    }
    const CUITS = new Map(); // bandes déjà cuites, gardées d'une vue à l'autre (une vue redessinée a des éléments neufs)
    const HOTE = '.nav,.tabs,.tsrch,.nav3,.pop,.sh,.sp,.tt,.ask,.alb,.pkp,.wx,.tb .seg,.tb .flt';
    const PROPS = ['-webkit-backdrop-filter', 'backdrop-filter', 'background-color', '--gfb', '--gfa'];
    // on ne retire que ce qu'on a posé (et on remet une éventuelle valeur d'origine) : le reste du style de l'app n'est pas touché
    // Tablette (19 déc. 2026, « les changements de vue … toujours lents ») : la couleur posée à la place du verre est la
    // même que celle qu'on voit, mais les boutons ont un fondu de couleur ; il partait de la couleur d'avant et la tablette
    // redessinait le bouton pendant 200 ms à chaque vue. On pose donc sans fondu, puis on rend le fondu tel quel.
    const CALMES = [];
    const calmer = (el) => { if (!el._gft) { el._gft = [el.style.getPropertyValue('transition'), el.style.getPropertyPriority('transition')]; CALMES.push(el); } el.style.setProperty('transition', 'none', 'important'); };
    const reveiller = () => {
      if (!CALMES.length) return; void D.body.offsetWidth; // une seule mise à jour du style, avec la couleur finale et sans fondu
      for (const el of CALMES.splice(0)) { const [v, pr] = el._gft; el._gft = null; if (v) el.style.setProperty('transition', v, pr); else el.style.removeProperty('transition'); }
    };
    function rendre(el) {
      calmer(el); el.classList.remove('gflat', 'gflatp');
      const o = el._gfo || {}; el._gfo = null;
      for (const k of PROPS) { if (o[k]) el.style.setProperty(k, o[k][0], o[k][1]); else el.style.removeProperty(k); }
    }
    const garder = (el) => { const o = {}; for (const k of PROPS) { const v = el.style.getPropertyValue(k); if (v) o[k] = [v, el.style.getPropertyPriority(k)]; } el._gfo = o; };
    // décide, en LISANT seulement, ce qu'il faut peindre pour la plaque el (null : on n'y touche pas)
    function decider(el) {
      const w = D.defaultView;
      const cs = w.getComputedStyle(el); const f = flou(cs);
      if (f) {
        const bg = fondUni(el); if (!bg) return null; const fc = filt(f, bg); const own = parse(cs.backgroundColor); if (!fc || !own) return null;
        return { cls: 'gflat', set: [['-webkit-backdrop-filter', 'none', 'important'], ['backdrop-filter', 'none', 'important'], ['background-color', css(over(own, fc)), 'important']] };
      }
      if (!el.matches(HOTE)) return null;
      // la barre elle-même ne doit rien peindre sous ses couches de verre (sinon ce n'est plus un aplat derrière)
      if (!vide(cs) || ombres(cs.boxShadow).some((o) => !o || o.inset)) return null;
      const b = w.getComputedStyle(el, '::before'), a = w.getComputedStyle(el, '::after');
      const fb = flou(b); if (!fb) return null;
      const bg = fondUni(el); if (!bg) return null;
      const f1 = filt(fb, bg), bc = parse(b.backgroundColor); if (!f1 || !bc) return null;
      const mat = over(bc, f1); // la matière (::before) : teinte posée sur le fond filtré
      let grad = null;
      if (b.backgroundImage !== 'none') { const m = /^linear-gradient\((rgba?\([^)]*\)|color\([^)]*\)), rgba\(0, 0, 0, 0\) ([\d.]+)%\)$/.exec(b.backgroundImage); if (!m) return null; grad = [parse(m[1]), parseFloat(m[2]) / 100]; }
      // la bande (::after) : sans image exacte, on ne touche à rien (le vrai flou reste)
      const set = [['--gfb', css(mat), '']];
      if (flou(a)) { const r = el.getBoundingClientRect(); const k = [r.width, r.height, css(mat), b.boxShadow, flou(a), devicePixelRatio].join('|'); const kg = [k, b.borderTopLeftRadius, grad ? JSON.stringify(grad) : '', css(bg)].join('|'); const img = el._gfk === k ? el._gfu : (CUITS.get(kg) || cuireBande(el, b, a, mat, grad)); if (!img) return null; CUITS.set(kg, img); if (CUITS.size > 40) CUITS.delete(CUITS.keys().next().value); el._gfk = k; el._gfu = img; set.push(['--gfa', `url(${img})`, '']); }
      return { cls: 'gflatp', set };
    }
    const poser = (el, dec) => { garder(el); calmer(el); for (const [k, v, pr] of dec.set) el.style.setProperty(k, v, pr); el.classList.add(dec.cls); };
    // ce qui, chez une plaque déjà peinte, oblige à tout revoir : ses classes, l'apparence, sa taille
    const cle = (el) => { const r = el.getBoundingClientRect(); return el.className.replace(/\s*\bgflatp?\b/g, '') + '|' + matchMedia('(prefers-color-scheme: dark)').matches + '|' + Math.round(r.width) + 'x' + Math.round(r.height); };
    // ---- écran de veille : les tuiles de verre floutent le fond d'écran, qui ne bouge pas. On cuit une fois, pour chaque
    // tuile, l'image exacte que son verre montre (le morceau de fond d'écran sous elle, bords en miroir, même flou, même
    // saturation) ; les aiguilles peuvent tourner sans que le navigateur refloute tout à chaque image.
    const IMGS = new Map();
    const image = (u) => { let i = IMGS.get(u); if (!i) { i = new Image(); i.onload = plan; i.src = u; IMGS.set(u, i); if (IMGS.size > 8) IMGS.delete(IMGS.keys().next().value); } return i.complete && i.naturalWidth !== undefined ? i : null; };
    const VPROPS = ['-webkit-backdrop-filter', 'backdrop-filter', 'background-image', 'background-size', 'background-repeat', 'background-position', 'background-origin', 'background-clip'];
    function veilleRendre(t) { t.classList.remove('gveil'); const o = t._gvo || {}; t._gvo = null; for (const k of VPROPS) { if (o[k]) t.style.setProperty(k, o[k][0], o[k][1]); else t.style.removeProperty(k); } }
    function veille() {
      const amb = D.querySelector('.amb.sleep'); if (!amb) return;
      const tiles = [...amb.querySelectorAll('.hv-t')];
      const w = D.defaultView, bgEl = amb.querySelector('.hv-bg');
      const bcs = bgEl && w.getComputedStyle(bgEl);
      const ok = CAN && bcs && bcs.display !== 'none' && bcs.opacity === '1' && bcs.filter === 'none';
      const m = ok && /^url\("?(.*?)"?\)$/.exec(bcs.backgroundImage);
      const img = m && image(m[1]);
      for (const t of tiles) {
        if (!img) { if (t.classList.contains('gveil')) veilleRendre(t); continue; }
        const tr = t.getBoundingClientRect(), br = bgEl.getBoundingClientRect();
        const vite = [m[1].length, Math.round(tr.left * 4), Math.round(tr.top * 4), Math.round(tr.width * 4), Math.round(tr.height * 4), Math.round(br.width), Math.round(br.height), devicePixelRatio].join('|');
        if (t.classList.contains('gveil')) { if (t._gvq === vite) continue; veilleRendre(t); }
        const cs = w.getComputedStyle(t), f = flou(cs), own = parse(cs.backgroundColor);
        if (!f || !own || own[3] !== 0 || tr.width < 4 || tr.height < 4 || !filt(f, [0, 0, 0, 1])) continue;
        const k = Math.min(2, devicePixelRatio || 1);
        const key = [m[1].length, m[1].slice(-60), Math.round(tr.left * 4), Math.round(tr.top * 4), Math.round(tr.width * 4), Math.round(tr.height * 4), Math.round(br.left), Math.round(br.top), Math.round(br.width), Math.round(br.height), f, k].join('|');
        let url = t._gvk === key ? t._gvu : '';
        if (!url) {
          try {
            const W = tr.width, H = tr.height, S = D.createElement('canvas'); S.width = Math.round(W * k); S.height = Math.round(H * k);
            const c = S.getContext('2d'); c.scale(k, k); c.translate(-tr.left, -tr.top);
            const ac = parse(w.getComputedStyle(amb).backgroundColor); if (ac) { c.fillStyle = css(ac); c.fillRect(tr.left, tr.top, W, H); }
            const bc = parse(bcs.backgroundColor); if (bc && bc[3] > 0) { c.fillStyle = `rgba(${bc.slice(0, 3).map((x) => Math.round(x * 255)).join(',')},${bc[3]})`; c.fillRect(br.left, br.top, br.width, br.height); }
            // « cover », centré, dans la boîte du fond d'écran (proportions de l'image, ou de son viewBox pour un SVG)
            let iw = img.naturalWidth, ih = img.naturalHeight; const vb = /viewBox%3D%22[\d.]+%20[\d.]+%20([\d.]+)%20([\d.]+)|viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/.exec(m[1]);
            if (vb) { iw = parseFloat(vb[1] || vb[3]); ih = parseFloat(vb[2] || vb[4]); }
            if (!iw || !ih) continue;
            const sc = Math.max(br.width / iw, br.height / ih), dw = iw * sc, dh = ih * sc;
            c.save(); c.beginPath(); c.rect(br.left, br.top, br.width, br.height); c.clip(); c.drawImage(img, br.left + (br.width - dw) / 2, br.top + (br.height - dh) / 2, dw, dh); c.restore();
            url = filtrer(S, W, H, k, f).toDataURL();
          } catch (e) { url = ''; }
          if (!url) continue;
          t._gvk = key; t._gvu = url;
        }
        const o = {}; for (const p of VPROPS) { const v = t.style.getPropertyValue(p); if (v) o[p] = [v, t.style.getPropertyPriority(p)]; } t._gvo = o;
        const lst = (v, add) => (v && v !== 'none' ? v + ', ' : '') + add;
        const n = cs.backgroundImage === 'none' ? 0 : split(cs.backgroundImage).length;
        const keep = (v, d) => n ? split(v).slice(0, n).join(', ') + ', ' + d : d;
        t.style.setProperty('-webkit-backdrop-filter', 'none', 'important'); t.style.setProperty('backdrop-filter', 'none', 'important');
        t.style.setProperty('background-image', lst(cs.backgroundImage, `url(${url})`), 'important');
        t.style.setProperty('background-size', keep(cs.backgroundSize, '100% 100%'), 'important');
        t.style.setProperty('background-repeat', keep(cs.backgroundRepeat, 'no-repeat'), 'important');
        t.style.setProperty('background-position', keep(cs.backgroundPosition, '0% 0%'), 'important');
        t.style.setProperty('background-origin', keep(cs.backgroundOrigin, 'border-box'), 'important');
        t.style.setProperty('background-clip', keep(cs.backgroundClip, 'border-box'), 'important');
        t.classList.add('gveil'); t._gvq = vite;
      }
    }
    let tid = 0, mo = null;
    function passe() {
      tid = 0; if (!D.body) return;
      // veille ouverte : l'app est cachée dessous, on ne s'occupe que de la veille
      if (D.documentElement.classList.contains('ambon')) { veille(); if (mo) mo.takeRecords(); return; }
      // lectures d'abord, écritures ensuite (jamais l'une après l'autre : la tablette recalculerait tout à chaque fois)
      const cands = [...D.querySelectorAll('.pane *, .nav')].filter((el) => !el.closest('.sh,.pop,.sp,.ask,.pkp,.amb,.cel,.hel'));
      const neufs = [], revoir = [];
      for (const el of cands) {
        if (el.classList.contains('gflat') || el.classList.contains('gflatp')) { if (el._gfc !== cle(el) || !fondUni(el)) revoir.push(el); continue; }
        const dec = decider(el); if (dec) neufs.push([el, dec]);
      }
      if (revoir.length) { revoir.forEach(rendre); for (const el of revoir) { const dec = decider(el); if (dec) neufs.push([el, dec]); } }
      const cles = neufs.map(([el]) => el); for (const [el, dec] of neufs) poser(el, dec);
      const dans = new Set(cands); D.querySelectorAll('.gflat,.gflatp').forEach((el) => { if (!dans.has(el)) rendre(el); });
      reveiller();
      for (const el of cles) el._gfc = cle(el);
      veille();
      if (mo) mo.takeRecords(); // nos propres retouches ne relancent pas une passe
    }
    const plan = () => { if (!tid) tid = setTimeout(passe, 250); };
    // Tablette (19 déc. 2026, « l'ouverture de la modale … c'est toujours pas fluide ») : la passe lit la page entière ; lancée
    // 250 ms après chaque changement, elle tombait en plein milieu de l'animation d'ouverture des fiches et la faisait saccader.
    // Ce qui se passe dans les fiches, menus et animations posés par-dessus (#ov, étoiles, célébration…) ne change rien aux
    // plaques de la page : on l'ignore. Et quand une vue entière est redessinée, la passe se fait tout de suite, avant la
    // première image : la vue apparaît directement avec son verre définitif, au lieu d'être peinte avec le vrai flou (très
    // lourd pour la tablette) puis repeinte un quart de seconde plus tard.
    const utile = (t) => t && t.nodeType === 1 && (t.closest('#shell') || t.closest('.amb'));
    const observe = (recs) => {
      let sur = false, maint = false;
      for (const r of recs) {
        const t = r.target;
        if (t === D.body) { for (const n of [...r.addedNodes, ...r.removedNodes]) if (n.nodeType === 1 && (n.id === 'shell' || n.classList.contains('amb'))) sur = true; continue; }
        if (!utile(t)) continue;
        sur = true; if (r.type === 'childList' && (t.id === 'pane' || t.id === 'navcal')) maint = true;
      }
      if (maint) { if (tid) clearTimeout(tid); passe(); } else if (sur) plan();
    };
    const go = () => {
      mo = new MutationObserver(observe);
      mo.observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      D.addEventListener('transitionend', (e) => { if (e.target.classList && e.target.classList.contains('slw')) plan(); }, true);
      addEventListener('resize', plan); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', plan); plan();
    };
    if (D.body) go(); else D.addEventListener('DOMContentLoaded', go);
  })();

  function loadScripts(list, done) {
    const next = (i) => {
      if (i >= list.length) { if (done) done(); return; }
      const s = document.createElement('script');
      s.src = `js/${list[i]}.js${VER ? '?v=' + VER : ''}`;
      s.async = false;
      s.onload = () => next(i + 1);
      s.onerror = () => next(i + 1);
      document.body.appendChild(s);
    };
    next(0);
  }

  const host = panelHost();
  if (!host) { window.HA = null; loadScripts(SCRIPTS); return; }

  /* ------------------------------------------------------------ outils */
  const ws = (msg) => host._hass.callWS(Object.assign({}, msg, { type: `${D}/${msg.type}` }));
  const meta = (it) => { try { const v = JSON.parse((it && it.description) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const p2 = (n) => String(n).padStart(2, '0');
  const localDay = (t) => { const d = t ? new Date(t) : new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  const clone = (o) => JSON.parse(JSON.stringify(o === undefined ? null : o));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const hex = (h) => { const m = String(h || '').replace('#', ''); return m.length >= 6 ? [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16)) : null; };
  const dist = (a, b) => (a && b ? (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 : 1e9);

  /* Clés internes d'une lettre : le code de l'application s'appuie sur une
     lettre par personne (classes `p-x`, identifiants de routine). On évite
     `x` et `f`, réservés (plusieurs personnes, famille). */
  const KEYS = 'abcdeghijklmnopqrstuvwyz'.split('');

  const APP = () => window.__app;
  const HA = window.HA = {
    host, ws, ready: false, keyOf: {}, idOf: {}, items: {}, snap: null, busy: false, again: false,
    cfg: null, starsPer: 10,
  };

  /* ------------------------------------------------------------ lecture */
  async function readAll() {
    const cfg = await ws({ type: 'config' });
    const L = cfg.lists || {};
    const keys = [L.profiles || 'todo.profils', L.chores || 'todo.taches_famille', L.rewards || 'todo.recompenses', L.recipes || 'todo.plats'];
    (cfg.profiles || []).forEach((p) => { if (p.routine) keys.push(p.routine); });
    const lists = {};
    await Promise.all(keys.map(async (k) => {
      try { lists[k] = ((await ws({ type: 'list', entity: k })).items) || []; } catch (e) { lists[k] = []; }
    }));
    /* repas datés : de 5 semaines avant à 8 semaines après le lundi en cours */
    const mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    const at = (n) => { const d = new Date(mon); d.setDate(d.getDate() + n); return localDay(d.getTime()); };
    let plan = { plan: {}, slots: [] };
    try { plan = await ws({ type: 'plan_get', start: at(-35), end: at(56) }); } catch (e) { /* ancienne intégration */ }
    return { cfg, lists, plan };
  }

  /* La palette de l'application est connue après le chargement de profils.js :
     on la lit à la demande. */
  const pal = () => (typeof PAL !== 'undefined' ? PAL : null); // eslint-disable-line no-undef
  function palOf(m) {
    const P = pal();
    if (!P) return m.pc || 'bleu';
    if (m.pc && P[m.pc]) return m.pc;
    const a = hex(m.a || m.c);
    let best = 'bleu', bd = 1e12;
    Object.entries(P).forEach(([id, v]) => { const d = dist(a, hex(v[1][2])); if (d < bd) { bd = d; best = id; } });
    return best;
  }

  /* Historique des étoiles (le plus récent d'abord) : chaque gain et chaque perte, avec sa raison. */
  function readLog(cfg) {
    return (cfg.star_log || []).map((x) => ({ who: (HA.keyOf || {})[x.p] || null, d: Number(x.d) || 0, v: Number(x.v) || 0, why: x.w || '', em: x.e || '', k: x.k || '', at: Date.parse(x.t) || 0 }))
      .filter((x) => x.who && x.d).reverse();
  }

  function build(data) {
    const { cfg, lists } = data;
    const L = cfg.lists || {};
    HA.cfg = cfg;
    window.__FAMILY = cfg.family_name || '';
    HA.lists = { profiles: L.profiles || 'todo.profils', chores: L.chores || 'todo.taches_famille', rewards: L.rewards || 'todo.recompenses', recipes: L.recipes || 'todo.plats' };
    HA.starsPer = Number(cfg.stars_per_task) || 10;
    HA.items = {};
    Object.entries(lists).forEach(([k, arr]) => { HA.items[k] = {}; arr.forEach((it) => { HA.items[k][it.uid] = it; }); });

    /* ---- profils */
    const profItems = lists[HA.lists.profiles] || [];
    const P = [], IMG = {}, prof = {}, stars = {};
    HA.keyOf = {}; HA.idOf = {}; HA.profUid = {}; HA.routineOf = {};
    /* La lettre d'une personne ne dépend PAS de l'ordre des colonnes (sinon déplacer une colonne changerait
       toutes les lettres) : elle suit l'ordre de création des profils. L'ordre d'affichage, lui, suit `ord`. */
    const profs = cfg.profiles || [];
    const itemOf = (p) => profItems.find((x) => (meta(x).i || '') === p.id) || profItems.find((x) => x.summary === p.name);
    const keyFor = {};
    profs.map((p, i) => { const j = profItems.indexOf(itemOf(p)); return { id: p.id, at: j < 0 ? 1e6 + i : j }; })
      .sort((x, y) => x.at - y.at).forEach((x, n) => { keyFor[x.id] = KEYS[n] || ('q' + n); });
    profs.forEach((p, i) => {
      const k = keyFor[p.id] || KEYS[i] || ('q' + i);
      HA.keyOf[p.id] = k; HA.idOf[k] = p.id; HA.routineOf[k] = p.routine;
      const it = itemOf(p);
      if (it) HA.profUid[k] = it.uid;
      const m = it ? meta(it) : { c: p.color, a: p.accent };
      P.push([k, p.name]);
      const ph = p.photo || '';
      if (ph) IMG[k] = ph;
      prof[k] = { n: p.name, col: m.pc || '', img: ph, _hex: m.a || p.accent || p.color };
      stars[k] = Number((cfg.stars || {})[p.id]) || 0;
    });
    const key = (pid) => (pid ? HA.keyOf[pid] || null : null);

    /* ---- tâches ponctuelles (todo.taches_famille) */
    const tasks = (lists[HA.lists.chores] || []).map((it) => {
      const m = meta(it);
      return {
        id: it.uid, t: it.summary || '', who: key(m.o), pool: !!m.grab, per: m.p || 'afternoon', em: m.e || '',
        done: it.status === 'completed', dd: it.status === 'completed' ? (m.done || localDay()) : null,
        st: Number(m.s) || HA.starsPer, ln: m.ln || undefined, rep: m.rep || undefined,
        s: m.rs ? new Date(m.rs + 'T00:00:00').getTime() : undefined,
      };
    });

    /* ---- routines : une liste par personne, un item par (personne, moment).
       L'application regroupe les items identiques en une seule définition. */
    const rts = [], rt = {}, today = localDay();
    const groups = new Map();
    (cfg.profiles || []).forEach((p) => {
      const k = key(p.id);
      (lists[p.routine] || []).forEach((it) => {
        const m = meta(it);
        const days = (Array.isArray(m.d) && m.d.length ? m.d : [1, 2, 3, 4, 5, 6, 7]).map((d) => (Number(d) + 6) % 7).sort();
        const g = m.g || [it.summary, m.e || '', Number(m.s) || HA.starsPer, days.join(''), Number(m.n) || 1].join('|');
        let r = groups.get(g);
        if (!r) {
          r = { id: 'h' + rts.length, t: it.summary || '', em: m.e || '', st: Number(m.s) || HA.starsPer, who: [], pers: [], rep: { u: 'w', n: Number(m.n) || 1, days }, s: 0, _u: {} };
          groups.set(g, r); rts.push(r);
        }
        const per = m.p || 'morning';
        if (!r.who.includes(k)) r.who.push(k);
        if (!r.pers.includes(per)) r.pers.push(per);
        r._u[k + per] = it.uid;
        if (it.status === 'completed') rt[today + k + r.id + per[0]] = true;
      });
    });

    /* ---- récompenses : l'historique EST la liste (items « completed ») */
    const rewards = [], rwlog = [];
    (lists[HA.lists.rewards] || []).forEach((it) => {
      const m = meta(it);
      const at = m.d ? new Date(m.d + 'T12:00:00').getTime() : 0;
      if (it.status === 'completed') rwlog.push({ t: it.summary || '', em: m.e || '', who: key(m.by || m.o), cost: Number(m.c) || 0, at, _uid: it.uid });
      if (it.status === 'completed' && m.copy) return;
      rewards.push({ id: it.uid, t: it.summary || '', who: key(m.o), cost: Number(m.c) || 0, em: m.e || '', done: it.status === 'completed', rep: !!m.rep, n: it.status === 'completed' ? 1 : (Number(m.n) || 0), at });
    });
    rwlog.sort((a, b) => b.at - a.at);

    /* ---- repas datés : même planning que la vue Repas de Skylight */
    const mc = ((data.plan && data.plan.slots) || []).map((x) => ({ id: x.id, n: x.n, h: x.h || '', c: x.c || '#8E8E93', ic: x.ic || '', on: x.on !== false, main: !!x.main }));
    const plan = {};
    let nd = 0;
    Object.entries((data.plan && data.plan.plan) || {}).forEach(([day, cell]) => {
      plan[day] = {};
      Object.entries(cell || {}).forEach(([slot, dishes]) => {
        plan[day][slot] = (dishes || []).map((x) => ({ id: 'p' + (nd++), t: x.t, em: x.e || '', who: (x.w || []).map(key).filter(Boolean), left: x.l !== undefined && x.l !== null ? x.l : undefined }));
      });
    });
    const dishes = (lists[HA.lists.recipes] || []).map((it) => {
      const m = meta(it); let t = String(it.summary || ''), em = m.e || '';
      /* anciens plats Skylight « 🍕 Pizza » : l'emoji était dans le titre */
      const sp = t.indexOf(' '), head = sp > 0 ? t.slice(0, sp) : '';
      if (head && !/[\p{L}\p{N}]/u.test(head) && [...head].some((c) => c.codePointAt(0) >= 0x2190)) { em = em || head; t = t.slice(sp + 1).trim(); }
      return { id: it.uid, t, em, n: Number(m.n) || 0 };
    });

    const slog = readLog(cfg);
    return { P, IMG, prof, stars, tasks, rts, rt, rewards, rwlog, mc, plan, dishes, slog };
  }

  /* ------------------------------------------------------------ état initial
     Ce que l'application lit au démarrage (voir app.js). Les réglages propres
     à l'appareil (ville, veille…) restent dans le navigateur. */
  function initialState(b) {
    let local = {};
    try { local = JSON.parse(localStorage.getItem('shf-apple-device') || '{}') || {}; } catch (e) { local = {}; }
    return {
      ev: [], tasks: b.tasks, rts: b.rts, rt: b.rt, stars: b.stars, rewards: b.rewards, rwlog: b.rwlog, slog: b.slog,
      plan: b.plan, dishes: b.dishes, mc: b.mc.length ? b.mc : undefined, prof: b.prof, set: local.set || {}, agv: 1, cdv: 1,
    };
  }

  function snapshot(S) {
    const A = window.__app;
    return clone({ tasks: S.tasks, rts: S.rts, rt: S.rt, stars: S.stars, rewards: S.rewards, prof: S.prof, plan: S.plan, mc: S.mc, dishes: S.dishes, order: A && A.order ? A.order() : null });
  }

  /* ------------------------------------------------------------ écriture */
  const pid = (k) => HA.idOf[k];
  function descFor(list, uid, extra) {
    const it = (HA.items[list] || {})[uid];
    const m = Object.assign(meta(it), extra);
    Object.keys(m).forEach((x) => { if (m[x] === undefined || m[x] === null) delete m[x]; });
    return JSON.stringify(m);
  }
  async function todo(list, op, args) {
    const r = await ws(Object.assign({ type: 'todo', entity: list, op }, args));
    const it = r && r.item;
    if (it) { (HA.items[list] = HA.items[list] || {})[it.uid] = it; }
    if (op === 'remove' && args.item_uid && HA.items[list]) delete HA.items[list][args.item_uid];
    return it;
  }

  /* Étoiles d'une tâche cochée : la règle de Skylight (une seule fois par
     jour, marqueur `cd`). Renvoie le changement de description à écrire. */
  async function credit(list, uid, k, n, done) {
    if (!k || !pid(k) || !(n > 0)) return {};
    const item = (HA.items[list] || {})[uid] || {};
    const m = meta(item);
    const today = localDay();
    const why = { why: (item.summary || '').slice(0, 80), em: m.e || null, kind: list === HA.lists.chores ? 'task' : 'routine' };
    if (done) {
      if (m.cd === today) return {};
      await ws(Object.assign({ type: 'stars', profile: pid(k), delta: n }, why));
      return { cd: today };
    }
    if (m.cd !== today) return {};
    const cur = Number(HA.serverStars[pid(k)] || 0);
    const back = Math.min(n, Math.max(0, cur));
    if (back > 0) await ws(Object.assign({ type: 'stars', profile: pid(k), delta: -back }, why, { kind: 'undo' }));
    return back >= n ? { cd: null } : {};
  }

  async function syncProfiles(S, O) {
    const P = pal();
    for (const k of Object.keys(S.prof || {})) {
      const a = S.prof[k], b = (O.prof || {})[k] || {};
      const uid = HA.profUid[k];
      if (!uid || (a.n === b.n && a.col === b.col && a.img === b.img)) continue;
      const v = P && P[a.col];
      const extra = { pc: a.col || undefined, p: a.img || undefined };
      /* comme l’onboarding : la même teinte vive pour c et a (Skylight en tire le pastel de la colonne) */
      if (v) { extra.a = v[1][2]; extra.c = v[1][2]; }
      await todo(HA.lists.profiles, 'update', { item_uid: uid, rename: a.n, description: descFor(HA.lists.profiles, uid, extra) });
      HA.profilesChanged = true;
    }
  }

  /* Ordre des colonnes : le même champ `ord` que le style Skylight (1, 2, 3… de gauche à droite). */
  async function syncOrder(O) {
    const A = window.__app, now = A && A.order ? A.order() : null;
    if (!now || !O.order || now.join() === O.order.join()) return;
    for (let i = 0; i < now.length; i++) {
      const uid = HA.profUid[now[i]];
      if (!uid) continue;
      if (Number(meta((HA.items[HA.lists.profiles] || {})[uid]).ord) === i + 1) continue;
      await todo(HA.lists.profiles, 'update', { item_uid: uid, description: descFor(HA.lists.profiles, uid, { ord: i + 1 }) });
      HA.profilesChanged = true;
    }
  }

  async function syncTasks(S, O) {
    const L = HA.lists.chores;
    const before = new Map((O.tasks || []).map((t) => [t.id, t]));
    const now = new Set();
    for (const t of S.tasks || []) {
      now.add(t.id);
      const o = before.get(t.id);
      const fields = { t: 'chore', o: t.who ? pid(t.who) : null, grab: t.pool || !t.who ? 1 : null, e: t.em || null, s: t.st || null, p: t.per || null, ln: t.ln || null, rep: t.rep || null, rs: t.rep && t.s ? localDay(t.s) : null };
      if (!o || !HA.items[L] || !HA.items[L][t.id]) {
        if (o) continue;
        const it = await todo(L, 'add', { item: t.t, description: JSON.stringify(Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== null))) });
        if (it) { HA.remap.set(t.id, it.uid); t.id = it.uid; if (t.done) await todo(L, 'update', { item_uid: it.uid, status: 'completed' }); }
        continue;
      }
      const doneNow = !!t.done, doneBefore = !!o.done;
      let extra = {};
      if (doneNow !== doneBefore) {
        const k = t.who || o.who;
        extra = await credit(L, t.id, k, t.st || HA.starsPer, doneNow);
        HA.toggleStars[k] = (HA.toggleStars[k] || 0) + (doneNow ? 1 : -1) * (t.st || 0);
        if (doneNow) { extra.done = localDay(); if (t.pool) extra.by = pid(t.who); }
      }
      const changed = !same([o.t, o.who, o.pool, o.per, o.em, o.st, o.rep], [t.t, t.who, t.pool, t.per, t.em, t.st, t.rep]);
      if (!changed && doneNow === doneBefore) continue;
      await todo(L, 'update', {
        item_uid: t.id, rename: t.t, status: doneNow ? 'completed' : 'needs_action',
        description: descFor(L, t.id, Object.assign({}, fields, extra)),
      });
    }
    for (const o of O.tasks || []) if (!now.has(o.id) && HA.items[L] && HA.items[L][o.id]) await todo(L, 'remove', { item_uid: o.id });
  }

  async function syncRoutines(S, O) {
    const today = localDay();
    const before = new Map((O.rts || []).map((r) => [r.id, r]));
    const keep = new Set();
    for (const r of S.rts || []) {
      const o = before.get(r.id);
      r._u = r._u || {};
      const days = ((r.rep && r.rep.days && r.rep.days.length) ? r.rep.days : [0, 1, 2, 3, 4, 5, 6]).map((d) => d + 1);
      const fields = { t: 'routine', e: r.em || null, s: r.st || null, d: days, n: (r.rep && r.rep.n) || 1 };
      for (const k of r.who) {
        const list = HA.routineOf[k];
        if (!list) continue;
        for (const per of r.pers) {
          const slot = k + per;
          let uid = r._u[slot];
          const doneNow = !!S.rt[today + k + r.id + per[0]];
          const doneBefore = !!(O.rt || {})[today + k + r.id + per[0]];
          if (!uid || !(HA.items[list] || {})[uid]) {
            const it = await todo(list, 'add', { item: r.t, description: JSON.stringify(Object.assign({}, fields, { p: per })) });
            if (!it) continue;
            uid = r._u[slot] = it.uid;
            if (doneNow) await todo(list, 'update', { item_uid: uid, status: 'completed' });
            keep.add(list + uid);
            continue;
          }
          keep.add(list + uid);
          let extra = {};
          if (doneNow !== doneBefore) {
            extra = await credit(list, uid, k, r.st || HA.starsPer, doneNow);
            HA.toggleStars[k] = (HA.toggleStars[k] || 0) + (doneNow ? 1 : -1) * (r.st || 0);
          }
          const changed = !o || !same([o.t, o.em, o.st, o.rep], [r.t, r.em, r.st, r.rep]);
          if (!changed && doneNow === doneBefore) continue;
          await todo(list, 'update', { item_uid: uid, rename: r.t, status: doneNow ? 'completed' : 'needs_action', description: descFor(list, uid, Object.assign({}, fields, { p: per }, extra)) });
        }
      }
    }
    /* items de routine qui ne correspondent plus à rien : retirés */
    for (const o of O.rts || []) {
      for (const [slot, uid] of Object.entries(o._u || {})) {
        const list = HA.routineOf[slot[0]];
        if (list && !keep.has(list + uid) && (HA.items[list] || {})[uid]) await todo(list, 'remove', { item_uid: uid });
      }
    }
  }

  async function syncRewards(S, O) {
    const L = HA.lists.rewards;
    const before = new Map((O.rewards || []).map((r) => [r.id, r]));
    const now = new Set();
    for (const r of S.rewards || []) {
      now.add(r.id);
      const o = before.get(r.id);
      const fields = { e: r.em || null, c: r.cost, o: r.who ? pid(r.who) : null, rep: r.rep ? 1 : null };
      if (!o || !(HA.items[L] || {})[r.id]) {
        if (o) continue;
        const it = await todo(L, 'add', { item: r.t, description: JSON.stringify(Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== null))) });
        if (it) { HA.remap.set(r.id, it.uid); r.id = it.uid; }
        continue;
      }
      const redeemed = (r.n || 0) > (o.n || 0) || (r.done && !o.done);
      const changed = !same([o.t, o.em, o.cost, o.who, o.rep, o.done], [r.t, r.em, r.cost, r.who, r.rep, r.done]);
      if (redeemed) {
        const by = pid(r.who);
        if (r.rep) {
          /* récompense réutilisable : elle reste, et l'échange est noté dans
             l'historique comme un item « completed » marqué `copy` */
          const it = await todo(L, 'add', { item: r.t, description: JSON.stringify({ e: r.em, c: r.cost, o: by, by, d: localDay(), copy: 1 }) });
          if (it) await todo(L, 'update', { item_uid: it.uid, status: 'completed' });
        } else {
          await todo(L, 'update', { item_uid: r.id, rename: r.t, status: 'completed', description: descFor(L, r.id, Object.assign({}, fields, { by, d: localDay() })) });
          continue;
        }
      }
      if (changed) await todo(L, 'update', { item_uid: r.id, rename: r.t, status: r.done ? 'completed' : 'needs_action', description: descFor(L, r.id, fields) });
    }
    for (const o of O.rewards || []) if (!now.has(o.id) && (HA.items[L] || {})[o.id]) await todo(L, 'remove', { item_uid: o.id });
  }

  /* Étoiles : le serveur fait foi. Ce qui n'est pas expliqué par une tâche
     cochée (don d'étoiles, échange d'une récompense) est envoyé tel quel. */
  async function syncStars(S, O) {
    const done = (window.__SW || []).slice();
    for (const k of Object.keys(S.stars || {})) {
      if (!pid(k)) continue;
      let diff = (Number(S.stars[k]) || 0) - (Number((O.stars || {})[k]) || 0) - (HA.toggleStars[k] || 0);
      /* chaque don, retrait ou échange part avec sa raison (file remplie par l'application) */
      const q = (window.__SW || []).filter((x) => x.k === k);
      for (const x of q) {
        if (!diff || Math.sign(x.d) !== Math.sign(diff)) continue;
        const d = Math.abs(x.d) <= Math.abs(diff) ? x.d : diff;
        await ws({ type: 'stars', profile: pid(k), delta: d, why: x.w || null, em: x.e || null, kind: x.kind || null });
        diff -= d;
      }
      if (diff) await ws({ type: 'stars', profile: pid(k), delta: diff, kind: 'undo', why: 'Correction' });
    }
    window.__SW = (window.__SW || []).filter((x) => !done.includes(x));
  }

  /* Repas datés : une case (date, créneau) envoyée dès qu'elle change. */
  const cellOut = (arr) => (arr || []).filter((x) => x && String(x.t || '').trim()).map((x) => {
    const o = { t: String(x.t).trim() };
    if (x.em) o.e = x.em;
    const w = (x.who || []).map(pid).filter(Boolean);
    if (w.length) o.w = w;
    if (x.left !== undefined && x.left !== null) o.l = String(x.left);
    return o;
  });
  async function syncMeals(S, O) {
    const a = S.plan || {}, b = O.plan || {};
    const days = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const day of days) {
      const slotsIds = new Set([...Object.keys(a[day] || {}), ...Object.keys(b[day] || {})]);
      for (const slot of slotsIds) {
        const now = cellOut((a[day] || {})[slot]), was = cellOut((b[day] || {})[slot]);
        if (!same(now, was)) await ws({ type: 'plan_set', date: day, slot, dishes: now });
      }
    }
    const mcOut = (v) => (v || []).map((x) => ({ id: x.id, n: x.n, h: x.h || '', c: x.c || '', ic: x.ic || '', on: x.on !== false, main: !!x.main }));
    if (S.mc && !same(mcOut(S.mc), mcOut(O.mc))) await ws({ type: 'slots_set', slots: mcOut(S.mc) });
    /* « Mes plats » = la liste todo.plats de Skylight (emoji et compteur en plus) */
    const L = HA.lists.recipes;
    const before = new Map((O.dishes || []).map((d) => [d.id, d]));
    const now = new Set();
    for (const d of S.dishes || []) {
      now.add(d.id);
      const o = before.get(d.id);
      if (!o || !(HA.items[L] || {})[d.id]) {
        if (o) continue;
        const it = await todo(L, 'add', { item: d.t, description: JSON.stringify({ e: d.em || undefined, n: d.n || undefined }) });
        if (it) { HA.remap.set(d.id, it.uid); d.id = it.uid; }
        continue;
      }
      if (!same([o.t, o.em, o.n], [d.t, d.em, d.n])) await todo(L, 'update', { item_uid: d.id, rename: d.t, description: descFor(L, d.id, { e: d.em || null, n: d.n || null }) });
    }
    for (const o of O.dishes || []) if (!now.has(o.id) && (HA.items[L] || {})[o.id]) await todo(L, 'remove', { item_uid: o.id });
  }

  async function flush() {
    if (!HA.ready || !APP().S) return;
    if (HA.busy) { HA.again = true; return; }
    HA.busy = true;
    const S = APP().S;
    const O = HA.snap;
    HA.snap = snapshot(S);
    HA.toggleStars = {}; HA.remap = new Map(); HA.profilesChanged = false;
    try {
      HA.serverStars = ((await ws({ type: 'config' })).stars) || {};
      await syncProfiles(S, O);
      await syncOrder(O);
      await syncTasks(S, O);
      await syncRoutines(S, O);
      await syncRewards(S, O);
      await syncStars(S, O);
      await syncMeals(S, O);
      /* après écriture : soldes réels, et identifiants donnés par le serveur */
      const cfg = await ws({ type: 'config' });
      let redraw = HA.remap.size > 0;
      Object.entries(HA.keyOf).forEach(([id, k]) => {
        const v = Number((cfg.stars || {})[id]) || 0;
        if (S.stars[k] !== v) { S.stars[k] = v; redraw = true; }
      });
      const lg = readLog(cfg);
      if (JSON.stringify(lg) !== JSON.stringify(S.slog || [])) { S.slog = lg; redraw = true; }
      HA.snap = snapshot(S);
      if (HA.profilesChanged && host._refreshData) host._refreshData();
      if (redraw && APP()) APP().draw();
    } catch (e) {
      console.warn('[skylight] synchronisation', e);
      if (APP()) APP().toast('Enregistrement impossible, nouvel essai…');
      HA.snap = O;
      setTimeout(flush, 3000);
    } finally {
      HA.busy = false;
      if (HA.again) { HA.again = false; flush(); }
    }
  }

  let timer = null;
  HA.save = function (S) {
    try { localStorage.setItem('shf-apple-device', JSON.stringify({ set: S.set || {} })); } catch (e) { /* plein */ }
    clearTimeout(timer);
    timer = setTimeout(flush, 250);
  };

  /* Relire ce que l'autre thème (ou une autre tablette) a changé. Jamais
     pendant une fiche ouverte ni pendant un envoi. */
  HA.reload = async function () {
    if (!HA.ready || HA.busy || timer && HA.pending) return;
    const ov = document.getElementById('ov');
    if (ov && ov.childElementCount) return;
    try {
      const b = build(await readAll());
      const S = APP().S;
      /* les personnes aussi (photo, nom, couleur, ordre changés dans l'autre style ou sur un autre appareil) */
      if (typeof window.peopleSync === 'function' && window.peopleSync(b) === 'reset') { location.reload(); return; }
      Object.assign(S, { tasks: b.tasks, rts: b.rts, rt: b.rt, stars: b.stars, rewards: b.rewards, rwlog: b.rwlog, slog: b.slog, plan: b.plan, dishes: b.dishes });
      if (b.mc.length) S.mc = b.mc;
      HA.snap = snapshot(S);
      if (APP()) APP().draw();
    } catch (e) { /* hors ligne : on garde l'état */ }
  };


  /* ------------------------------------------------------------ propre à Home Assistant
   * Météo de Home Assistant (plus aucun appel à internet), réglages de
   * l'intégration dans Plus (style, plein écran, calendriers, tutoriels,
   * repartir de zéro) et tutoriels de première visite. */
  const FR_URL = `/skylight-static/firstrun.js${VER ? '?v=' + VER : ''}`;
  let FR = null;
  const firstrun = () => (FR ? Promise.resolve(FR) : import(FR_URL).then((m) => { FR = m; return m; }));
  const W2C = { 'clear-night': 0, sunny: 0, partlycloudy: 2, cloudy: 3, fog: 45, rainy: 61, pouring: 65, 'snowy-rainy': 67, snowy: 71, hail: 96, lightning: 95, 'lightning-rainy': 95, windy: 3, 'windy-variant': 3, exceptional: 3 };
  const wcode = (c) => (W2C[c] != null ? W2C[c] : 3);
  function autoWx() {
    const st = host._hass.states || {};
    const ids = Object.keys(st).filter((id) => id.startsWith('weather.') && st[id].state !== 'unavailable' && st[id].state !== 'unknown');
    for (const p of ['weather.forecast_home', 'weather.home', 'weather.forecast_maison', 'weather.meteo', 'weather.maison']) if (ids.indexOf(p) !== -1) return p;
    return ids[0] || '';
  }
  const wxEnt = () => { const S = APP().S, st = host._hass.states || {}; const e = S.set && S.set.haWx; return e && st[e] ? e : autoWx(); };
  let wxBusyHA = 0;
  async function haWxLoad(force) {
    const S = APP().S;
    const ent = wxEnt();
    const st = ent && host._hass.states[ent];
    /* le nom affiché : le lieu de Home Assistant, sinon le nom de l'entité */
    const cfg = host._hass.config || {};
    S.set.city = { n: cfg.location_name || (st && st.attributes && st.attributes.friendly_name) || 'Maison', lat: cfg.latitude || 0, lon: cfg.longitude || 0 };
    if (!st) { WX = null; wxPaint(); return; }
    if (wxBusyHA) return;
    if (!force && WX && WX.ha === ent && Date.now() - WX.at < 15 * 6e4) return;
    wxBusyHA = 1;
    const h = [], v = [], c = [];
    const push = (t, temp, code) => { if (typeof temp === 'number' && isFinite(t)) { h.push(t); v.push(temp); c.push(code); } };
    try {
      let list = null;
      const sf = +((((host._hass.states || {})[ent] || {}).attributes || {}).supported_features) || 0;
      for (const type of ['hourly', 'daily']) {
        if (!(sf & (type === 'hourly' ? 2 : 1))) continue;
        try {
          const r = await host._hass.callWS({ type: 'call_service', domain: 'weather', service: 'get_forecasts', service_data: { type }, target: { entity_id: ent }, return_response: true });
          const f = r && r.response && r.response[ent] && r.response[ent].forecast;
          if (Array.isArray(f) && f.length) { list = { type, f }; break; }
        } catch (e) { /* ce type n'est pas proposé */ }
      }
      if (list && list.type === 'hourly') {
        list.f.forEach((x) => push(new Date(x.datetime).getTime(), x.temperature, wcode(x.condition)));
      } else if (list) {
        list.f.forEach((x) => {
          const d0 = new Date(x.datetime); d0.setHours(0, 0, 0, 0);
          const hi = x.temperature, lo = typeof x.templow === 'number' ? x.templow : hi - 6;
          for (let i = 0; i < 24; i++) push(d0.getTime() + i * 36e5, +(lo + (hi - lo) * (0.5 + 0.5 * Math.sin((i - 9) / 24 * 2 * Math.PI))).toFixed(1), wcode(x.condition));
        });
      }
      const now = Date.now(), cur = st.attributes && st.attributes.temperature;
      if (!h.length || h[0] > now) {
        const t0 = new Date(); t0.setMinutes(0, 0, 0);
        for (let i = -1; i < 24; i++) push(t0.getTime() + i * 36e5, typeof cur === 'number' ? cur : 0, wcode(st.state));
        h.sort((a, b) => a - b);
      }
      WX = { at: Date.now(), demo: 0, ha: ent, lat: S.set.city.lat, lon: S.set.city.lon, h, v, c };
    } catch (e) { /* on garde la dernière météo */ }
    wxBusyHA = 0;
    wxPaint();
  }

  function haSettings() {
    const cfg = HA.cfg || {};
    const sq = (i, c) => `<span class="sq" style="--q:${c}" aria-hidden="true">${ic(i, 17)}</span>`;
    return `<section class="grp" aria-label="Application"><h2 class="gh">Application</h2><div class="card lst st">
      <a class="row" href="#/more/style">${sq('i-paint', '#AF52DE')}<b>Style de l’application</b><span class="rv">Apple</span>${ic('i-r', 13)}</a>
      <button class="row" role="switch" aria-checked="${!!cfg.kiosk}" data-a="hakiosk">${sq('i-slider', '#30B0C7')}<b>Plein écran</b><i class="tsw" aria-hidden="true"></i></button>
      <button class="row" data-a="hatour">${sq('i-sparkles', '#FF9500')}<b>Revoir les tutoriels</b>${ic('i-r', 13)}</button>
    </div><p class="gf">Le plein écran masque la barre et le menu de Home Assistant, pour une tablette au mur.</p></section>
    <section class="grp" aria-label="Données"><div class="card lst st"><button class="row" data-a="hacopy"><b style="color:var(--blue,#007AFF)">Enregistrer une copie</b></button><button class="row" data-a="hafresh"><b style="color:var(--red,#FF3B30)">Repartir de zéro</b></button><button class="row" data-a="hauninst"><b style="color:var(--red,#FF3B30)">Désinstaller Skylight Hub Family</b></button></div>
    <p class="gf">Vos calendriers iCloud et Google ne sont jamais touchés.</p></section>`;
  }

  /* D'où vient chaque calendrier (14 déc. 2026, « on a juste une liste d'icônes rouges, on n'a aucune idée
     de ce que c'est ni à qui ça appartient »). Home Assistant le sait : l'intégration qui l'a créé (CalDAV
     pour iCloud, Google, calendrier local) et le compte (titre de l'entrée, souvent l'adresse). Lu une fois. */
  let CALMETA = null, calMetaBusy = false;
  function calMeta() {
    if (CALMETA || calMetaBusy || !host._hass) return CALMETA || {};
    calMetaBusy = true;
    Promise.all([
      host._hass.callWS({ type: 'config/entity_registry/list' }).catch(() => []),
      host._hass.callWS({ type: 'config_entries/get' }).catch(() => []),
    ]).then(([ents, entries]) => {
      const title = {};
      (entries || []).forEach((e) => { title[e.entry_id] = e.title || ''; });
      const m = {};
      (ents || []).forEach((e) => { if (e.entity_id && e.entity_id.startsWith('calendar.')) m[e.entity_id] = { p: e.platform || '', acc: title[e.config_entry_id] || '' }; });
      CALMETA = m;
      if (typeof PF !== 'undefined' && PF && typeof drawPF === 'function') drawPF(); else draw();
    }).finally(() => { calMetaBusy = false; });
    return {};
  }
  const SRC = {
    apple: { n: 'iCloud', o: 0, logo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.71,19.5C17.88,20.74 17,21.95 15.66,21.97C14.32,22 13.89,21.18 12.37,21.18C10.84,21.18 10.37,21.95 9.1,22C7.79,22.05 6.8,20.68 5.96,19.47C4.25,17 2.94,12.45 4.7,9.39C5.57,7.87 7.13,6.91 8.82,6.88C10.1,6.86 11.32,7.75 12.11,7.75C12.89,7.75 14.37,6.68 15.92,6.84C16.57,6.87 18.39,7.1 19.56,8.82C19.47,8.88 17.39,10.1 17.41,12.63C17.44,15.65 20.06,16.66 20.09,16.67C20.06,16.74 19.67,18.11 18.71,19.5M13,3.5C13.73,2.67 14.94,2.04 15.94,2C16.07,3.17 15.6,4.35 14.9,5.19C14.21,6.04 13.07,6.7 11.95,6.61C11.8,5.46 12.36,4.26 13,3.5Z"/></svg>' },
    google: { n: 'Google Agenda', o: 1, logo: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>' },
    ha: { n: 'Home Assistant', o: 2, logo: '<svg viewBox="0 0 240 240" aria-hidden="true"><path fill="currentColor" d="M120.001 0c-3.787 0-7.573 1.499-10.444 4.49L12.211 105.905a25.921 25.921 0 0 0-2.098 2.501 35.25 35.25 0 0 0-1.960 2.942c-3.010 5.021-5.285 11.318-6.074 16.898-.03.21-.088.429-.11.636a27.355 27.355 0 0 0-.213 3.317v93.023a14.78 14.78 90 0 0 14.78 14.78h90.92L67.422 198.29a20.2 20.2 90 1 1 12.542-13.06l31.17 32.474V98.726a20.2 20.2 90 1 1 17.734 0v83.44l31.001-32.299a20.2 20.2 90 1 1 12.267 13.357l-43.269 45.082V240h94.9a14.479 14.479 90 0 0 14.478-14.479v-93.314c0-1.059-.069-2.168-.214-3.314-.7-5.73-3.06-12.327-6.183-17.537a35.801 35.801 0 0 0-1.955-2.937 26.271 26.271 0 0 0-2.102-2.506L130.444 4.486C127.573 1.494 123.786-.002 120.001 0"/></svg>' },
    other: { n: 'Autre source', o: 3, logo: '' },
  };
  function calSrc(id) {
    const m = calMeta()[id] || {};
    const p = m.p || '';
    const k = p.indexOf('google') !== -1 ? 'google' : p === 'caldav' ? 'apple' : p === 'local_calendar' ? 'ha' : 'other';
    return { k, n: k === 'other' && p ? p : SRC[k].n, o: SRC[k].o, logo: SRC[k].logo, acc: k === 'ha' ? '' : (m.acc || '') };
  }
  /* Tuile de la source : logo Apple sur blanc, G de Google sur blanc, maison de Home Assistant sur bleu. */
  const calTile = (s) => `<span class="cal-src s-${s.k}" aria-hidden="true">${s.logo || ic('i-cal', 17)}</span>`;
  /* Qui l'utilise déjà (sauf la personne qu'on modifie). */
  function calOwners(id, exceptId) {
    return ((HA.cfg && HA.cfg.profiles) || []).filter((p) => p.id !== exceptId && ((p.calendars && p.calendars.length ? p.calendars : (p.calendar ? [p.calendar] : [])).indexOf(id) >= 0)).map((p) => p.name);
  }
  /* Les calendriers rangés par compte, comme Réglages › Calendrier › Comptes sur l'iPhone. */
  function calGroups(exceptId) {
    const st = (host._hass && host._hass.states) || {};
    const g = {};
    Object.keys(st).filter((id) => id.startsWith('calendar.')).forEach((id) => {
      const s = calSrc(id);
      const key = s.k + '|' + s.acc;
      (g[key] = g[key] || { s, rows: [] }).rows.push({ id, n: (st[id].attributes && st[id].attributes.friendly_name) || id, own: calOwners(id, exceptId) });
    });
    return Object.values(g).sort((a, b) => a.s.o - b.s.o || a.s.acc.localeCompare(b.s.acc, 'fr'))
      .map((x) => (x.rows.sort((a, b) => a.n.localeCompare(b.n, 'fr')), x));
  }
  /* « ICLOUD · adresse » : le nom du service en capitales comme les en-têtes d'iOS, l'adresse telle quelle. */
  const calHead = (s) => s.acc ? `${esc(s.n)} · <span class="acc">${esc(s.acc)}</span>` : esc(s.n);
  const calSub = (own) => own.length ? 'Calendrier de ' + own.join(', ') : 'Pas encore utilisé';

  /* Fiche « Modifier le profil » : ses calendriers (même enregistrement que Réglages › Calendriers). */
  window.HAPROF = {
    groups(k) { return calGroups(HA.idOf[k]); },
    tile: calTile, head: calHead, sub: calSub,
    cals(k) {
      const p = ((HA.cfg && HA.cfg.profiles) || []).find((x) => x.id === HA.idOf[k]);
      return p ? (p.calendars && p.calendars.length ? p.calendars : (p.calendar ? [p.calendar] : [])).slice() : null;
    },
    all() {
      const st = (host._hass && host._hass.states) || {};
      return Object.keys(st).filter((id) => id.startsWith('calendar.'))
        .map((id) => ({ id, n: (st[id].attributes && st[id].attributes.friendly_name) || id }))
        .sort((a, b) => a.n.localeCompare(b.n, 'fr'));
    },
    async save(k, list) {
      try {
        await ws({ type: 'calendars', profile: HA.idOf[k], calendars: list });
        HA.cfg = await ws({ type: 'config' });
        if (window.SHF) SHF.refresh();
        if (HA.cal && HA.cal.refresh) HA.cal.refresh(true);
        draw();
      } catch (err) { toast('Impossible : ' + ((err && err.message) || err)); }
    },
  };

  function calPage() {
    const cfg = HA.cfg || {};
    const st = host._hass.states || {};
    const any = Object.keys(st).some((id) => id.startsWith('calendar.'));
    const profs = cfg.profiles || [];
    const body = profs.map((p) => {
      const mine = (p.calendars && p.calendars.length ? p.calendars : (p.calendar ? [p.calendar] : []));
      const groups = calGroups(p.id);
      return `<section class="grp" aria-label="${esc(p.name)}"><h2 class="gh">${esc(p.name)}</h2>${any ? groups.map((g) => `<h3 class="gh cal-gh">${calHead(g.s)}</h3><div class="card lst st">${g.rows.map((c) => `<button class="row" data-a="hacal" data-p="${esc(p.id)}" data-c="${esc(c.id)}" role="checkbox" aria-checked="${mine.indexOf(c.id) >= 0}">${calTile(g.s)}<b>${esc(c.n)}<small>${esc(calSub(c.own))}</small></b>${mine.indexOf(c.id) >= 0 ? ic('i-ok', 15) : ''}</button>`).join('')}</div>`).join('') : '<div class="card lst st"><div class="row"><b>Aucun calendrier dans Home Assistant</b></div></div>'}</section>`;
    }).join('');
    return `<div class="view plus sub"><header class="vh"><div><a class="kick bk" href="#/more">${ic('i-l', 14)}Réglages</a><h1 class="r">Calendriers</h1></div></header>${body}
      <p class="gf" style="margin:0 20px 30px">Cochez le ou les calendriers de chaque personne. Pour ajouter un compte Apple ou Google : Paramètres de Home Assistant › Appareils et services › Ajouter une intégration (CalDAV pour Apple, Google Agenda).</p></div>`;
  }

  /* Plus › Style de l’application : les deux styles expliqués, on touche celui qu’on veut (comme dans le style Skylight). */
  const STYLES = [
    ['apple', 'Apple', 'Liquid Glass, Accueil, veille et calendrier Jour, Semaine, Mois, façon iPadOS et iOS 26.', 'i-sparkles', '#AF52DE'],
    ['skylight', 'Skylight Calendar', 'Le tableau familial chaleureux, proche de Skylight Calendar.', 'i-cal', '#FF9500'],
  ];
  function stylePage() {
    const rows = STYLES.map(([id, n, d, i, c]) => {
      const on = id === 'apple';
      return `<button class="row" data-a="hatheme" data-v="${id}" role="radio" aria-checked="${on}"><span class="sq" style="--q:${c}" aria-hidden="true">${ic(i, 17)}</span><b>${n}<small>${d}</small></b>${on ? ic('i-ok', 15) : ''}</button>`;
    }).join('');
    return `<div class="view plus sub">${vhead('Style de l’application')}<div class="pl-h"><a class="bk" href="#/more">${ic('i-l', 14)}Réglages</a><h2 class="pl-t r">Style de l’application</h2></div>
      <section class="grp" aria-label="Style"><div class="card lst st" role="radiogroup" aria-label="Style de l’application">${rows}</div>
      <p class="gf">Les deux styles affichent les mêmes données : famille, calendriers, tâches, repas et étoiles. Vous pouvez changer quand vous voulez.</p></section></div>`;
  }

  function tourView() {
    if (typeof U === 'undefined' || !U) return '';
    if (U.route === 'more') return U.sub === 'profils' ? 'profils' : (U.sub ? '' : 'reglages');
    return { home: 'accueil', cal: 'calendrier', meals: 'repas', tasks: 'taches', rewards: 'recompenses' }[U.route] || '';
  }
  let tourT = 0;
  function maybeTour() {
    clearTimeout(tourT);
    tourT = setTimeout(async () => {
      const v = tourView();
      const ov = document.getElementById('ov');
      if (!v || (ov && ov.childElementCount) || document.querySelector('.amb.on,.amb-on')) return;
      try {
        const m = await firstrun();
        if (tourView() !== v) return;
        if (!HA.cfg.tours || typeof HA.cfg.tours !== 'object') HA.cfg.tours = {};
        m.showTour(document.body, { key: 'apple:' + v, view: v, tours: HA.cfg.tours, callWS: (msg) => host._hass.callWS(msg) });
      } catch (e) { /* le tutoriel ne bloque jamais l'app */ }
    }, 650);
  }

  function haExtras() {
    const A = APP();
    /* météo */
    window.wxLoad = haWxLoad;
    window.geoFind = function () {};
    const mw0 = window.muWx;
    window.muWx = function () {
      const top = String(mw0()).split('<section class="grp" aria-label="Ville">')[0];
      const st = host._hass.states || {};
      const ids = Object.keys(st).filter((id) => id.startsWith('weather.'));
      const cur = wxEnt();
      return `${top}<section class="grp" aria-label="Source"><h2 class="gh">Source</h2><div class="card lst st mu">${ids.length ? ids.map((id) => `<button class="row" data-a="hawx" data-v="${esc(id)}">${ic('i-wcsun', 16)}<b>${esc((st[id].attributes && st[id].attributes.friendly_name) || id)}<small>${esc(id)}</small></b>${id === cur ? ic('i-ok', 15) : ''}</button>`).join('') : '<div class="row"><span class="rv mu-none">Aucune météo dans Home Assistant. Ajoutez l’intégration Met.no (Paramètres › Appareils et services).</span></div>'}</div>
        <p class="gf">La météo vient de Home Assistant${WX && WX.at ? ' · mise à jour à ' + hm(WX.at) : ''}. Rien n’est demandé à internet par l’application.</p></section>`;
    };
    /* Plus */
    MSUB.calendriers = ['Calendriers', 'i-cal', '#FF3B30'];
    MSUB.style = ['Style de l’application', 'i-paint', '#AF52DE'];
    const mv0 = window.moreV;
    window.moreV = function () {
      if (U.sub === 'calendriers') return calPage();
      if (U.sub === 'style') return stylePage();
      /* En haut de Réglages : le logo et le nom de l'app, pas la date, l'heure et la météo (14 déc. 2026, « pas besoin de remettre
         le header avec la date, l'heure et la météo dans une vue de réglage »). */
      const v = (HA.cfg && HA.cfg.version) ? 'Version ' + HA.cfg.version : '';
      const appHead = `<header class="vh top pl-app"><img class="pl-ic" src="assets/icon/icon.svg" alt="" width="60" height="60"><div class="pl-id"><h1 class="r">Skylight Hub Family</h1><span>Réglages${v ? ' · ' + v : ''}</span></div></header>`;
      return String(mv0()).replace(/<header class="vh top">[\s\S]*?<\/header>\s*<h2 class="pl-t r">Réglages<\/h2>/, appHead).replace(/<a class="row" href="#\/more\/style">[\s\S]*?<\/a>/, '').replace(/<section class="grp" aria-label="Données">[\s\S]*?<\/section>/, haSettings())
        /* le logo et le nom ne s'affichent qu'en haut (15 déc. 2026, « il apparaît 2 fois, une fois en haut, une fois en bas ») */
        .replace(/<div class="appid">[\s\S]*?<\/div>/, '')
        /* le nom de la famille, modifiable ici (16 déc. 2026) : c'est lui qui s'affiche en haut de chaque écran */
        .replace(/(<section class="grp" aria-label="Famille"><div class="card lst st">)([\s\S]*?<\/div>)(<\/section>)/, (m, a, b, c) => `${a}<label class="row st-name"><b>Nom</b><input class="fam-in" data-ha="fam" maxlength="40" placeholder="Facultatif" autocomplete="off" enterkeyhint="done" value="${esc((HA.cfg && HA.cfg.family_name && HA.cfg.family_name !== 'Ma famille') ? HA.cfg.family_name : '')}"></label>${b}<p class="gf">Le nom de la famille s’affiche en haut de chaque écran, s’il y a la place.</p>${c}`);
    };
    /* nom de la famille : enregistré quand on quitte le champ ou qu'on valide */
    document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches && e.target.matches('input[data-ha="fam"]')) e.target.blur(); });
    document.addEventListener('change', async (e) => {
      const t = e.target;
      if (!t.matches || !t.matches('input[data-ha="fam"]')) return;
      const v = t.value.trim();
      if (v === famName()) return;
      try {
        await ws({ type: 'settings', family_name: v });
        HA.cfg.family_name = v; window.__FAMILY = v;
        if (window.SHF) SHF.refresh();
        draw(); toast(v ? 'Nom enregistré' : 'Nom retiré');
      } catch (err) { toast('Impossible : ' + ((err && err.message) || err)); }
    });
    VIEWS.more = window.moreV;
    document.addEventListener('click', async (e) => {
      const t = e.target.closest && e.target.closest('[data-a^="ha"]');
      if (!t) return;
      const a = t.dataset.a;
      if (!/^ha(theme|kiosk|tour|cal|wx|menu|fresh|copy|uninst)$/.test(a)) return;
      e.stopPropagation(); e.preventDefault();
      try {
        if (a === 'hawx') { A.S.set.haWx = t.dataset.v; save(); WX = null; await haWxLoad(true); draw(); }
        else if (a === 'hatheme') { if (t.dataset.v === 'skylight' && window.SHF && SHF.setTheme) await SHF.setTheme('skylight'); }
        else if (a === 'hakiosk') { const on = !(HA.cfg && HA.cfg.kiosk); await ws({ type: 'settings', kiosk: on }); HA.cfg.kiosk = on; if (window.SHF) SHF.refresh(); draw(); toast(on ? 'Plein écran activé' : 'Plein écran désactivé'); }
        else if (a === 'hamenu') { SHF.toggleMenu(); }
        else if (a === 'hatour') { await ws({ type: 'tour', reset: true }); HA.cfg.tours = {}; toast('Les tutoriels s’afficheront à nouveau'); maybeTour(); }
        else if (a === 'hafresh') {
          const m = await firstrun();
          const ok = await m.confirmAlert(document.body, { title: 'Repartir de zéro ?', text: 'Les profils, tâches, étoiles, récompenses et repas seront effacés, ainsi que les calendriers créés par l’application, puis l’accueil guidé recommencera. Vos calendriers iCloud et Google ne sont pas touchés. Cette action est définitive.', ok: 'Tout effacer', danger: true });
          if (!ok) return;
          await ws({ type: 'fresh_start' });
          try { window.top.location.reload(); } catch (x) { location.reload(); }
        } else if (a === 'hacopy') {
          const cfg = await ws({ type: 'config' });
          const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
          const l = document.createElement('a'); const d = new Date(); const p2 = (n) => String(n).padStart(2, '0');
          l.href = URL.createObjectURL(blob); l.download = 'skylight-' + d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + '.json';
          document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 2000);
          toast('Copie enregistrée');
        } else if (a === 'hauninst') {
          const m = await firstrun();
          const ok = await m.confirmAlert(document.body, { title: 'Désinstaller ?', text: 'La famille, les profils, les tâches, les étoiles, les récompenses, les repas, les réglages et les calendriers créés par l’application seront effacés. C’est définitif : pensez à « Enregistrer une copie » avant. Vos calendriers iCloud, Google et ceux qui existaient avant ne sont pas touchés.', ok: 'Tout effacer', danger: true });
          if (!ok) return;
          await ws({ type: 'wipe' });
          await m.confirmAlert(document.body, { title: 'Il reste deux gestes', text: '1. Dans Home Assistant : Paramètres › Appareils et services › Skylight Hub Family › Supprimer, puis retirez-la de la Marketplace. 2. Redémarrez Home Assistant : le raccourci disparaît.', ok: 'J’ai compris', cancel: null });
          try { window.top.location.reload(); } catch (x) { location.reload(); }
        } else if (a === 'hacal') {
          const p = (HA.cfg.profiles || []).find((x) => x.id === t.dataset.p);
          if (!p) return;
          const list = (p.calendars && p.calendars.length ? p.calendars : (p.calendar ? [p.calendar] : [])).slice();
          const i = list.indexOf(t.dataset.c);
          if (i >= 0) list.splice(i, 1); else list.push(t.dataset.c);
          await ws({ type: 'calendars', profile: p.id, calendars: list });
          HA.cfg = await ws({ type: 'config' });
          if (window.SHF) SHF.refresh();
          if (HA.cal && HA.cal.refresh) HA.cal.refresh(true);
          draw();
        }
      } catch (err) { toast('Impossible : ' + ((err && err.message) || err)); }
    }, true);
    window.addEventListener('hashchange', maybeTour);
    haWxLoad(true);
    setInterval(() => haWxLoad(false), 15 * 6e4);
  }

  /* couleurs : un profil créé par Skylight prend la teinte la plus proche */
  HA.palOf = (p) => palOf({ a: p && p._hex });

  /* ------------------------------------------------------------ démarrage */
  readAll().then((data) => {
    const b = build(data);
    window.__P0 = b.P;
    window.__IMG0 = b.IMG;
    window.__S0 = initialState(b);
    window.__FAMILY = data.cfg.family_name || '';
    /* une classe `p-<lettre>` par personne (le CSS n'en prévoit que quelques-unes) */
    const st = document.createElement('style');
    st.textContent = b.P.map(([k]) => `.p-${k}{--t:var(--${k}-t);--k:var(--${k}-k);--c:var(--${k}-c)}`).join('');
    document.head.appendChild(st);
    loadScripts(HA_SCRIPTS, () => {
      HA.ready = true;
      try { haExtras(); } catch (e) { console.warn('skylight: réglages HA', e); }
      Object.values(APP().S.prof || {}).forEach((p) => { delete p._hex; });
      if (typeof window.applyProf === 'function') window.applyProf();
      HA.snap = snapshot(APP().S);
      if (APP()) APP().draw();
      maybeTour();
      setInterval(HA.reload, 30000);
      /* le serveur prévient à chaque enregistrement (autre appareil, thème Skylight) : on relit tout de suite */
      try {
        const conn = host._hass && host._hass.connection;
        if (conn) {
          let t = 0;
          const off = conn.subscribeMessage(() => { clearTimeout(t); t = setTimeout(() => HA.reload(), 300); }, { type: `${D}/subscribe` });
          window.addEventListener('pagehide', () => { Promise.resolve(off).then((f) => { if (typeof f === 'function') f(); }).catch(() => {}); });
        }
      } catch (e) { /* l'interrogation toutes les 30 s reste le filet */ }
      document.addEventListener('visibilitychange', () => { if (!document.hidden) HA.reload(); });
    });
  }).catch((e) => {
    document.body.innerHTML = `<p style="font:17px -apple-system,system-ui;padding:40px;color:#3C3C43">Impossible de lire les données de l’application.<br><small>${String(e && e.message || e)}</small></p>`;
  });
})();
