/* Calendriers Home Assistant pour le thème Apple.
 *
 * Mêmes rendez-vous, mêmes commandes que la carte Calendrier de Skylight :
 *   - lecture : /api/calendars/<calendrier> de Home Assistant, pour chaque
 *     calendrier relié à une personne (iCloud, Google, local…) ;
 *   - création : calendar/event/create de Home Assistant (accepte la
 *     répétition) ;
 *   - modification et suppression : skylight_hub_family/cal_event (iCloud en
 *     direct, sinon par l'entité de Home Assistant).
 *
 * Rendez-vous à plusieurs : une copie dans le calendrier de chaque
 * participant. Des copies identiques (même titre, mêmes heures) dans les
 * calendriers de plusieurs personnes s'affichent comme UN rendez-vous avec
 * plusieurs participants ; le modifier ou le supprimer agit sur toutes.
 *
 * Rappels : gardés par l'intégration (skylight_hub_family/cal_alert), car
 * Home Assistant ne les enregistre pas dans les calendriers.
 *
 * Chargé après les scripts de l'application : remplace evSave, evDel et
 * evMove pour les rendez-vous venus de Home Assistant (champ `hx`).
 */
(function () {
  'use strict';
  const HA = window.HA;
  if (!HA) return;
  const hass = () => HA.host._hass;
  const p2 = (n) => String(n).padStart(2, '0');
  const dKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  const hmS = (t) => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const local = (t) => `${dKey(t)}T${hmS(t)}:00`;
  /* heure exacte avec son décalage : juste même si la tablette et Home
     Assistant ne sont pas réglés sur le même fuseau */
  const abs = (t) => { const d = new Date(t), o = -d.getTimezoneOffset(), a = Math.abs(o); return `${local(t)}${o >= 0 ? '+' : '-'}${p2(Math.floor(a / 60))}:${p2(a % 60)}`; };
  const BACK = 42, FWD = 120;
  const BYD = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

  /* ---------------------------------------------------- répétition */
  function toRRULE(rr, allday) {
    if (!rr) return '';
    const f = { d: 'DAILY', w: 'WEEKLY', m: 'MONTHLY', y: 'YEARLY' }[rr.u];
    if (!f) return '';
    let s = 'FREQ=' + f;
    if ((rr.n || 1) > 1) s += ';INTERVAL=' + rr.n;
    if (rr.u === 'w' && rr.days && rr.days.length) s += ';BYDAY=' + rr.days.slice().sort().map((i) => BYD[i]).join(',');
    if (rr.until != null) {
      if (allday) s += ';UNTIL=' + dKey(rr.until).replace(/-/g, '');
      else { const e = new Date(rr.until); e.setHours(23, 59, 59, 0); s += ';UNTIL=' + e.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); }
    }
    return s;
  }
  function fromRRULE(str) {
    if (!str) return null;
    const m = {};
    String(str).replace(/^RRULE:/i, '').split(';').forEach((kv) => { const [k, v] = kv.split('='); if (k) m[k.toUpperCase()] = v || ''; });
    const u = { DAILY: 'd', WEEKLY: 'w', MONTHLY: 'm', YEARLY: 'y' }[m.FREQ];
    if (!u) return null;
    const rr = { u, n: +m.INTERVAL || 1 };
    if (m.BYDAY) rr.days = m.BYDAY.split(',').map((x) => BYD.indexOf(x.replace(/^[-+\d]+/, ''))).filter((i) => i >= 0);
    if (m.UNTIL) { const y = m.UNTIL; rr.until = new Date(+y.slice(0, 4), +y.slice(4, 6) - 1, +y.slice(6, 8)).getTime(); }
    return rr;
  }

  /* Clé d'un rappel : ne dépend pas du calendrier (les copies partagent le
     rappel). Série connue : titre + répétition + heure ; sinon titre + début. */
  const alertKey = (t, s, allday, rrule) => (rrule
    ? `${t}|R|${rrule}|${allday ? 'J' : hmS(s)}`
    : `${t}|${allday ? dKey(s) : local(s).slice(0, 16)}`);

  const hash = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const when = (x) => {
    if (!x) return null;
    if (typeof x === 'string') x = /^\d{4}-\d{2}-\d{2}$/.test(x) ? { date: x } : { dateTime: x };
    if (x.date) { const [y, m, d] = x.date.split('-').map(Number); return { t: new Date(y, m - 1, d).getTime(), ad: true }; }
    if (x.dateTime) return { t: new Date(x.dateTime).getTime(), ad: false };
    return null;
  };

  /* ---------------------------------------------------- personnes */
  const profiles = () => (HA.cfg && HA.cfg.profiles) || [];
  const profOf = (k) => profiles().find((p) => HA.keyOf[p.id] === k);
  const everyone = () => profiles().map((p) => HA.keyOf[p.id]).filter(Boolean);
  function owners() {
    const o = {};
    profiles().forEach((p) => (p.calendars || []).forEach((c) => { (o[c] = o[c] || []).push(HA.keyOf[p.id]); }));
    return o;
  }

  /* ---------------------------------------------------- lecture */
  HA.cal = { loaded: false, failed: false, busy: false };
  async function load() {
    const own = owners();
    const ents = Object.keys(own);
    const a = new Date(); a.setHours(0, 0, 0, 0); a.setDate(a.getDate() - BACK);
    const b = new Date(a); b.setDate(b.getDate() + BACK + FWD);
    const qs = `?start=${encodeURIComponent(a.toISOString())}&end=${encodeURIComponent(b.toISOString())}`;
    const groups = new Map();
    let fails = 0;
    await Promise.all(ents.map(async (ent) => {
      let arr;
      try { arr = await hass().callApi('GET', 'calendars/' + ent + qs); } catch (e) { fails += 1; return; }
      (Array.isArray(arr) ? arr : []).forEach((ev) => {
        const s = when(ev.start), f = when(ev.end);
        if (!s || !f) return;
        const t = (ev.summary || '').trim() || 'Sans titre';
        const gk = [t.toLowerCase(), s.t, f.t, s.ad ? 1 : 0].join('|');
        let g = groups.get(gk);
        if (!g) { g = { t, pl: '', s: s.t, f: f.t, ad: s.ad, who: new Set(), src: [], rrule: '' }; groups.set(gk, g); }
        own[ent].forEach((k) => { if (k) g.who.add(k); });
        g.src.push({ ent, uid: ev.uid || '', rid: ev.recurrence_id || '', rrule: ev.rrule || '', t: ev.summary || '', s: s.t, ad: s.ad });
        if (!g.pl && ev.location) g.pl = ev.location;
        if (!g.rrule && ev.rrule) g.rrule = ev.rrule;
      });
    }));
    HA.cal.failed = ents.length > 0 && fails === ents.length;
    if (HA.cal.failed) return null;
    const alerts = (HA.cfg && HA.cfg.cal_alerts) || {};
    const cds = (HA.cfg && HA.cfg.cal_countdowns) || {};
    const out = [];
    groups.forEach((g, gk) => {
      const e = { id: 'h' + hash(gk), t: g.t, pl: g.pl, who: [...g.who], s: g.s, f: g.f, hx: { src: g.src, rrule: g.rrule } };
      if (g.ad) e.ad = true;
      const rr = fromRRULE(g.rrule);
      if (rr) e.rr = rr;
      const k1 = alertKey(g.t, g.s, g.ad, g.rrule), k2 = alertKey(g.t, g.s, g.ad, '');
      if (alerts[k1] != null) e.al = alerts[k1]; else if (alerts[k2] != null) e.al = alerts[k2];
      if (cds[k1] || cds[k2]) e.cd = true;
      out.push(e);
    });
    HA.cal.loaded = true;
    return out;
  }

  async function refresh(force) {
    if (HA.cal.busy && !force) return;
    const ov = document.getElementById('ov');
    if (!force && ov && ov.childElementCount) return;
    try {
      const evs = await load();
      if (!evs) return;
      /* seuls les rendez-vous des calendriers ; rien d'inventé */
      S.ev = evs;
      draw();
    } catch (e) { /* hors ligne : on garde ce qu'on a */ }
  }
  HA.cal.refresh = refresh;

  /* ---------------------------------------------------- écriture */
  /* noms de champs de Home Assistant (calendar/event/create) */
  const slot = (o) => (o.ad
    ? { dtstart: dKey(o.s), dtend: dKey(o.f) }
    : { dtstart: abs(o.s), dtend: abs(o.f) });

  async function setAlert(o, rrule) {
    const key = alertKey(o.t, o.s, o.ad, rrule);
    await HA.ws({ type: 'cal_alert', key, minutes: o.al == null ? null : o.al, countdown: !!o.cd });
    HA.cfg.cal_alerts = HA.cfg.cal_alerts || {};
    if (o.al == null) delete HA.cfg.cal_alerts[key]; else HA.cfg.cal_alerts[key] = o.al;
    HA.cfg.cal_countdowns = HA.cfg.cal_countdowns || {};
    if (o.cd) HA.cfg.cal_countdowns[key] = true; else delete HA.cfg.cal_countdowns[key];
  }

  function targetsFor(who) {
    const ks = who && who.length ? who : everyone();
    const out = [], miss = [];
    ks.forEach((k) => {
      const p = profOf(k);
      const c = p && (p.calendars || [])[0];
      if (!c) { if (p) miss.push(p.name); return; }
      if (!out.includes(c)) out.push(c);
    });
    return { out, miss };
  }

  async function createOn(ents, o, rrule) {
    for (const ent of ents) {
      const event = Object.assign({ summary: o.t }, slot(o));
      if (o.pl) event.location = o.pl;
      if (rrule) event.rrule = rrule;
      await hass().callWS({ type: 'calendar/event/create', entity_id: ent, event });
    }
  }

  async function create(o) {
    const { out, miss } = targetsFor(o.who);
    if (!out.length) throw new Error(miss.length ? `Aucun calendrier n’est relié à ${miss.join(', ')}.` : 'Aucun calendrier n’est relié aux participants.');
    const rrule = toRRULE(o.rr, o.ad);
    await createOn(out, o, rrule);
    if (o.al != null || o.cd) await setAlert(o, rrule);
  }

  /* une copie existante : titre + début suffisent à iCloud (pas d'identifiant dans HA) */
  function target(x, op) {
    const p = { type: 'cal_event', op, entity_id: x.ent, uid: x.uid };
    if (!x.uid) { p.match_summary = x.t; p.match_start = x.ad ? dKey(x.s) : local(x.s); }
    return p;
  }
  const occId = (x) => x.rid || (x.ad ? dKey(x.s) : local(x.s));

  async function update(base, o, sc) {
    const own = owners();
    const src = base.hx.src;
    const now = new Set(o.who && o.who.length ? o.who : everyone());
    const one = sc === 'one';
    const rrule = one ? '' : toRRULE(o.rr, o.ad);
    const had = new Set();
    for (const x of src) {
      const ks = own[x.ent] || [];
      ks.forEach((k) => had.add(k));
      if (ks.some((k) => now.has(k))) {
        const p = target(x, 'update');
        p.summary = o.t; p.allday = !!o.ad;
        p.start = o.ad ? dKey(o.s) : new Date(o.s).toISOString();
        p.end = o.ad ? dKey(o.f) : new Date(o.f).toISOString();
        if (one && x.rrule) p.recurrence_id = occId(x);
        if (!one) { p.location = o.pl || ''; if (x.rrule || o.rr) p.rrule = rrule; }
        await HA.ws(p);
      } else {
        const p = target(x, 'delete');
        if (one && x.rrule) p.recurrence_id = occId(x);
        await HA.ws(p);
      }
    }
    /* participants ajoutés : une copie dans leur calendrier */
    const added = [...now].filter((k) => !had.has(k));
    if (added.length) {
      const { out } = targetsFor(added);
      const known = new Set(src.map((x) => x.ent));
      await createOn(out.filter((c) => !known.has(c)), o, rrule);
    }
    if (base.al !== o.al || !!base.cd !== !!o.cd || base.t !== o.t || base.s !== o.s) {
      if ((base.al != null || base.cd) && (base.t !== o.t || base.s !== o.s)) await HA.ws({ type: 'cal_alert', key: alertKey(base.t, base.s, base.ad, base.hx.rrule), minutes: null, countdown: false });
      await setAlert(o, base.hx.rrule && !one ? (rrule || base.hx.rrule) : '');
    }
  }

  async function remove(base, sc) {
    for (const x of base.hx.src) {
      const p = target(x, 'delete');
      if (sc === 'one' && x.rrule) p.recurrence_id = occId(x);
      await HA.ws(p);
    }
    if (base.al != null && sc !== 'one') await HA.ws({ type: 'cal_alert', key: alertKey(base.t, base.s, base.ad, base.hx.rrule), minutes: null });
  }

  /* ---------------------------------------------------- branchement */
  const why = (e) => (e && (e.message || (e.error && e.error.message))) || 'Le calendrier a refusé la modification.';
  async function run(job, ok) {
    HA.cal.busy = true;
    try {
      await job();
      await refresh(true);
      toast(ok);
      return true;
    } catch (e) {
      toast(why(e));
      await refresh(true);
      return false;
    } finally { HA.cal.busy = false; }
  }
  const isSeries = (b) => !!(b && b.hx && b.hx.rrule);

  const evSave0 = window.evSave, evDel0 = window.evDel, evMove0 = window.evMove;
  window.evSave = function (F, o) {
    const base = F.id ? S.ev.find((q) => q.id === F.id) : null;
    if (F.id && !(base && base.hx)) return evSave0(F, o);
    const go = (sc) => { close(); U.date = sod(o.s); draw(0); run(() => (base ? update(base, o, sc) : create(o)), base ? 'Évènement modifié' : 'Évènement ajouté'); };
    if (isSeries(base)) scopeAsk('save', true, (sc) => go(sc === 'one' ? 'one' : 'all')); else go('all');
  };
  window.evDel = function (id) {
    const base = S.ev.find((q) => q.id === id) || (typeof evGet === 'function' ? evGet(id) : null);
    if (!(base && base.hx)) return evDel0(id);
    const go = (sc) => { close(); run(() => remove(base, sc), sc === 'one' ? 'Évènement supprimé' : (base.hx.src.length > 1 ? 'Évènement supprimé pour tous' : 'Évènement supprimé')); };
    if (isSeries(base)) scopeAsk('del', true, (sc) => go(sc === 'one' ? 'one' : 'all')); else go('all');
  };
  window.evMove = function (x, dd, dm) {
    const base = S.ev.find((q) => q.id === (x.base || x.id));
    if (!(base && base.hx)) return evMove0(x, dd, dm);
    const sh = (t) => ad(t, dd) + dm * 6e4;
    const o = Object.assign({}, base, { s: sh(base.s), f: sh(base.f) });
    const go = (sc) => run(() => update(base, o, sc), 'Évènement déplacé · ' + hm(o.s));
    if (isSeries(base)) scopeAsk('move', true, (sc) => go(sc === 'one' ? 'one' : 'all'), () => draw()); else go('all');
  };

  /* premier chargement, puis toutes les minutes et au retour sur l'app */
  refresh(true);
  setInterval(() => refresh(false), 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(false); });
})();
