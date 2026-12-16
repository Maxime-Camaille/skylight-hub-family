/* Démo de Skylight Hub Family : un Home Assistant imité, entièrement dans le navigateur.
   Mêmes commandes que l'intégration (api.py, plan.py), données gardées sur l'appareil
   (localStorage). Aucune donnée réelle : une famille d'exemple, des dates calculées
   à partir d'aujourd'hui. */

const KEY = 'shf-demo-v1';
const VERSION = '0.6.42';
const pad = (n) => String(n).padStart(2, '0');
const dKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const at = (d, h, m = 0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
const uid = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : Math.random().toString(16).slice(2) + Date.now().toString(16));
const offs = (d) => { const o = -d.getTimezoneOffset(), s = o >= 0 ? '+' : '-', a = Math.abs(o); return `${s}${pad(Math.floor(a / 60))}:${pad(a % 60)}`; };
const isoLocal = (d) => `${dKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00${offs(d)}`;
const monday = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const J = (o) => JSON.stringify(o);
const slug = (t) => {
  const s = String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return s || 'p' + uid().slice(0, 4);
};

/* ---------- données d'exemple ---------- */
const PEOPLE = [
  { i: 'tom', n: 'Tom', c: '#007AFF', p: ':🐧', s: true },
  { i: 'zoe', n: 'Zoé', c: '#AF52DE', p: ':🦄', s: true },
  { i: 'lea', n: 'Léa', c: '#FF2D55', p: ':🐱', s: true },
  { i: 'papa', n: 'Papa', c: '#34C759', p: ':🦁', s: false },
  { i: 'maman', n: 'Maman', c: '#FF9500', p: ':🦊', s: false },
];
const item = (summary, desc, status = 'needs_action') => ({ uid: uid(), summary, description: typeof desc === 'string' ? desc : J(desc), status });

function seed(empty) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const T = dKey(today);
  const data = {
    onboarding_done: !empty, family_name: empty ? null : 'Famille Martin', initial: empty ? null : 'M',
    kiosk: true, theme: 'apple', stars_per_task: 10, evening_from: 16, order: 0,
    lists: {}, meals: {}, stars: {}, star_log: [], tours: {}, cal_alerts: {}, cal_countdowns: {},
    slots: [
      { id: 'midi', n: 'Midi', h: '12:30', c: '#FF9500', ic: 'i-sun', on: true, main: true },
      { id: 'soir', n: 'Soir', h: '19:30', c: '#5856D6', ic: 'i-moon', on: true, main: true },
    ],
    plan: {},
  };
  const cals = {};
  if (empty) return { data, cals };
  /* famille d'exemple : les tutoriels de première visite sont déjà vus (l'accueil guidé les montre) */
  for (const th of ['apple', 'skylight']) for (const v of ['accueil', 'calendrier', 'taches', 'recompenses', 'profils', 'reglages', 'repas']) data.tours[th + ':' + v] = true;
  const L = data.lists;
  L['todo.profils'] = PEOPLE.map((p, k) => item(p.n, { i: p.i, c: p.c, a: p.c, p: p.p, s: p.s, r: 'todo.routines_' + p.i, k: 'calendar.' + p.i, kk: ['calendar.' + p.i], ord: k + 1 }));
  for (const p of PEOPLE) { L['todo.routines_' + p.i] = []; cals['calendar.' + p.i] = []; }
  const R = (who, t, e, per) => L['todo.routines_' + who].push(item(t, { t: 'routine', p: per, e, s: 5 }));
  R('tom', "S'habiller", '👕', 'morning'); R('tom', 'Faire son lit', '🛏️', 'morning'); R('tom', 'Se brosser les dents', '🪥', 'evening'); R('tom', 'Préparer son cartable', '🎒', 'evening');
  R('zoe', 'Petit-déjeuner', '🥣', 'morning'); R('zoe', 'Lire une histoire', '📖', 'evening'); R('zoe', 'Ranger les jouets', '🧸', 'evening');
  R('lea', 'Devoirs', '✏️', 'afternoon'); R('lea', 'Douche', '🚿', 'evening'); R('lea', 'Se brosser les dents', '🪥', 'evening');
  const daily = { u: 'd', n: 1, days: [] };
  L['todo.taches_famille'] = [
    item('Vider le lave-vaisselle', { t: 'chore', grab: 1, e: '🧽', s: 10, p: 'morning', rep: daily, rs: T }),
    item('Mettre la table', { t: 'chore', o: 'tom', e: '🍽️', s: 5, p: 'evening', rep: daily, rs: T }),
    item('Nourrir le chat', { t: 'chore', o: 'zoe', e: '🐈', s: 5, p: 'morning', rep: daily, rs: T }),
    item('Arroser les plantes', { t: 'chore', o: 'lea', e: '🪴', s: 10, rep: { u: 'w', n: 1, days: [2, 5] }, rs: T }),
    item('Sortir les poubelles', { t: 'chore', o: 'papa', e: '🗑️', s: 10, p: 'evening', rep: { u: 'w', n: 1, days: [0, 3] }, rs: T }),
    item('Faire les courses', { t: 'chore', o: 'maman', e: '🛒', s: 10 }),
    item('Ranger le garage', { t: 'chore', grab: 1, e: '🧰', s: 20 }),
  ];
  L['todo.recompenses'] = [
    item('30 min de tablette', { e: '📱', c: 25, o: 'lea', rep: 1 }),
    item('Une glace', { e: '🍦', c: 15, o: 'tom', rep: 1 }),
    item('Choisir le film du vendredi', { e: '🎬', c: 40, rep: 1 }),
    item('Sortie au parc d’attractions', { e: '🎢', c: 200 }),
  ];
  const dishes = [['Pizza maison', '🍕'], ['Pâtes au pesto', '🍝'], ['Soupe de potiron', '🎃'], ['Gratin dauphinois', '🥔'], ['Tacos', '🌮'], ['Salade niçoise', '🥗'], ['Crêpes', '🥞'], ['Poulet rôti', '🍗'], ['Risotto', '🍚'], ['Quiche lorraine', '🥧']];
  L['todo.plats'] = dishes.map(([t, e]) => item(t, { e, n: 1 }));
  const mon = monday(today);
  for (let i = 0; i < 14; i++) {
    if (i % 7 === 6) continue;
    const d = dKey(addDays(mon, i)), a = dishes[(i * 3) % dishes.length], b = dishes[(i * 3 + 1) % dishes.length];
    data.plan[d] = { midi: [{ t: a[0], e: a[1] }], soir: i % 5 === 2 ? [{ t: 'Restes', e: '🥡', l: a[0] }] : [{ t: b[0], e: b[1] }] };
  }
  data.stars = { tom: 35, zoe: 18, lea: 22 };
  const ago = (h) => isoLocal(new Date(Date.now() - h * 3600e3));
  data.star_log = [
    { p: 'tom', d: 5, v: 30, w: 'Se brosser les dents', e: '🪥', k: 'routine', t: ago(20) },
    { p: 'lea', d: 10, v: 25, w: 'A aidé sa sœur à ranger sa chambre', e: '⭐', k: 'give', t: ago(18) },
    { p: 'lea', d: -3, v: 22, w: 'Dispute à table', e: '➖', k: 'take', t: ago(17) },
    { p: 'zoe', d: 5, v: 18, w: 'Lire une histoire', e: '📖', k: 'routine', t: ago(15) },
    { p: 'tom', d: 5, v: 35, w: 'Mettre la table', e: '🍽️', k: 'task', t: ago(3) },
  ];
  /* rendez-vous, autour d'aujourd'hui */
  const ev = (cal, summary, start, end, extra = {}) => cals[cal].push({ uid: uid(), summary, start, end, description: '', location: extra.location || null, rrule: extra.rrule || null, exdates: [] });
  const dt = (n, h, m = 0) => isoLocal(at(addDays(today, n), h, m));
  const dd = (n) => dKey(addDays(today, n));
  ev('calendar.lea', 'Dentiste', dt(0, 9), dt(0, 9, 45), { location: 'Cabinet du Dr Petit' });
  ev('calendar.papa', 'Réunion d’équipe', dt(0, 14), dt(0, 15, 30));
  ev('calendar.maman', 'Yoga', dt(0, 18, 30), dt(0, 19, 30));
  ev('calendar.tom', 'Sortie scolaire', dd(1), dd(2));
  ev('calendar.maman', 'Courses', dt(1, 17, 30), dt(1, 18, 30));
  ev('calendar.zoe', 'Piano', dt(-((today.getDay() + 4) % 7) + 7, 17), dt(-((today.getDay() + 4) % 7) + 7, 18), { rrule: 'FREQ=WEEKLY' });
  ev('calendar.tom', 'Foot', dt((6 - today.getDay() + 7) % 7, 10), dt((6 - today.getDay() + 7) % 7, 11, 30), { rrule: 'FREQ=WEEKLY', location: 'Stade municipal' });
  ev('calendar.lea', 'Danse', dt(2, 16, 30), dt(2, 17, 30));
  ev('calendar.papa', 'Garage : révision', dt(3, 8, 30), dt(3, 9, 30));
  ev('calendar.maman', 'Anniversaire de mamie', dd(5), dd(6));
  ev('calendar.papa', 'Vacances à la mer', dd(9), dd(16));
  ev('calendar.maman', 'Vacances à la mer', dd(9), dd(16));
  ev('calendar.zoe', 'Vaccin', dt(4, 11), dt(4, 11, 30), { location: 'Pédiatre' });
  data.cal_countdowns = { ['Vacances à la mer|' + dd(9)]: true, ['Anniversaire de mamie|' + dd(5)]: true };
  return { data, cals };
}

/* ---------- état gardé sur l'appareil ---------- */
let ST;
function load() {
  try { ST = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { ST = null; }
  return ST;
}
function store() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { /* plein */ } }
export function resetDemo(mode, theme) {
  ST = seed(mode === 'fresh');
  if (theme) ST.data.theme = theme;
  store();
}
export function hasDemo() { return !!load(); }

/* ---------- repas (portage de plan.py) ---------- */
const SEP = ' + ', LEFT = '🥡';
const isEmo = (tok) => !!tok && !/[\p{L}\p{N}]/u.test(tok) && [...tok].some((c) => c.codePointAt(0) >= 0x2190);
const slots = (d) => (Array.isArray(d.slots) && d.slots.length ? d.slots : (d.slots = seed(true).data.slots));
function cleanDish(x) {
  if (typeof x === 'string') x = { t: x };
  if (!x || typeof x !== 'object') return null;
  const t = String(x.t || '').trim(); if (!t) return null;
  const o = { t: t.slice(0, 120) };
  if (x.e) o.e = String(x.e).slice(0, 16);
  if (Array.isArray(x.w) && x.w.length) o.w = x.w.map(String).slice(0, 20);
  if (x.l !== undefined && x.l !== null && x.l !== false) o.l = String(x.l).slice(0, 120);
  return o;
}
function setCell(d, day, slot, dishes) {
  const plan = d.plan || (d.plan = {});
  const clean = (dishes || []).map(cleanDish).filter(Boolean);
  const cell = plan[day] || (plan[day] = {});
  if (clean.length) cell[slot] = clean; else delete cell[slot];
  if (!Object.keys(cell).length) delete plan[day];
}
const dishText = (x) => { const left = 'l' in x; const t = left ? (x.l ? `Restes de ${x.l}` : 'Restes') : x.t; const e = x.e || (left ? LEFT : ''); return e ? `${e} ${t}` : t; };
function parseDish(text) {
  text = text.trim();
  const i = text.indexOf(' '), head = i < 0 ? text : text.slice(0, i), rest = i < 0 ? '' : text.slice(i + 1);
  let o = rest && isEmo(head) ? { t: rest.trim(), e: head } : { t: text };
  const low = o.t.toLowerCase();
  if (low === 'restes' || low.startsWith('restes de ')) o = { t: 'Restes', e: o.e || LEFT, l: low !== 'restes' ? o.t.slice(10).trim() : '' };
  return o;
}
const cellText = (ds) => ds.map(dishText).join(SEP);
const dayText = (d, day) => { const c = (d.plan || {})[day] || {}; return slots(d).map((s) => cellText(c[s.id] || [])).join('|'); };
const rowsText = (d) => slots(d).map((s) => `${s.n}=${s.on !== false ? 1 : 0}`).join(',');
function windowText(d) { const m = monday(), o = {}; for (let i = 0; i < 14; i++) { const k = dKey(addDays(m, i)); o[k] = dayText(d, k); } return o; }
function setDayText(d, day, value) {
  const segs = String(value || '').split('|'), cell = (d.plan || {})[day] || {};
  slots(d).forEach((s, idx) => {
    const text = idx < segs.length ? segs[idx].trim() : '';
    const cur = cell[s.id] || [];
    if (cellText(cur) === text) return;
    const olds = Object.fromEntries(cur.map((x) => [dishText(x), x]));
    setCell(d, day, s.id, text ? text.split(SEP).filter((t) => t.trim()).map((t) => olds[t.trim()] || parseDish(t)) : []);
  });
}
function leftovers(d, day, sid) {
  const mains = slots(d).filter((s) => s.on !== false && s.main).map((s) => s.id);
  if (!mains.includes(sid)) return -1;
  const plan = d.plan || (d.plan = {});
  const get = (x, s) => [...(((plan[dKey(x)] || {})[s]) || [])];
  const step = (x, s, dir) => { const i = mains.indexOf(s) + dir; if (i >= mains.length) return [addDays(x, 1), mains[0]]; if (i < 0) return [addDays(x, -1), mains[mains.length - 1]]; return [x, mains[i]]; };
  const start = new Date(day + 'T00:00:00');
  let src = '', x = start, s = sid;
  for (let k = 0; k < 4; k++) { [x, s] = step(x, s, -1); const prev = get(x, s); if (prev.length) { const l = prev.find((y) => 'l' in y); src = l ? (l.l || '') : prev.map((y) => y.t).join(' et '); break; } }
  let carry = get(start, sid);
  setCell(d, day, sid, [{ t: 'Restes', e: LEFT, l: src }]);
  x = start; s = sid; let moved = 0;
  while (carry.length && moved < 500) { [x, s] = step(x, s, 1); const nxt = get(x, s); setCell(d, dKey(x), s, carry); moved++; carry = nxt; }
  return moved;
}
function setRowsText(d, value) {
  const cur = Object.fromEntries(slots(d).map((s) => [s.n.toLowerCase(), s])), out = [];
  for (const part of String(value || '').split(',')) {
    const [n0, shown = ''] = part.split('='), n = (n0 || '').trim(); if (!n) continue;
    let s = cur[n.toLowerCase()];
    if (!s) { s = { id: slug(n), n, h: '', c: '#8E8E93', ic: '', on: true, main: false }; const ids = new Set([...out, ...Object.values(cur)].map((y) => y.id)); while (ids.has(s.id)) s.id += '_'; }
    out.push({ ...s, on: shown.trim() !== '0' });
  }
  if (out.length) d.slots = out;
}

/* ---------- profils et réponse « config » (portage d'api.py) ---------- */
function profiles(d) {
  return ((d.lists || {})['todo.profils'] || []).map((it) => {
    let m = {}; try { m = JSON.parse(it.description || '{}') || {}; } catch (e) { m = {}; }
    let cals = Array.isArray(m.kk) && m.kk.length ? m.kk : (m.k ? [m.k] : []);
    cals = cals.filter((c) => typeof c === 'string' && c.startsWith('calendar.'));
    const name = it.summary || '';
    return { id: m.i || slug(name), name: name || m.i || '', color: m.c || '#DDE3EA', accent: m.a || '#7A8596', photo: m.p || '', calendar: cals[0] || '', calendars: cals, stars: m.s !== false, routine: m.r || '', ord: m.ord || 0 };
  }).sort((a, b) => (a.ord || 0) - (b.ord || 0));
}
function payload() {
  const d = ST.data;
  return {
    version: VERSION, onboarding_done: !!d.onboarding_done, family_name: d.family_name, initial: d.initial,
    kiosk: !!d.kiosk, theme: d.theme || 'skylight', stars_per_task: d.stars_per_task, evening_from: d.evening_from,
    profiles: profiles(d),
    lists: { chores: 'todo.taches_famille', profiles: 'todo.profils', rewards: 'todo.recompenses', recipes: 'todo.plats' },
    meals: d.meals || {}, slots: slots(d), plan_text: windowText(d), plan_rows: rowsText(d),
    stars: d.stars || {}, star_log: (d.star_log || []).slice(-200), cal_alerts: d.cal_alerts || {}, cal_countdowns: d.cal_countdowns || {},
    tours: d.tours || {}, has_backup: false, order: d.order || 0, existing: !!((d.lists || {})['todo.profils'] || []).length,
  };
}

/* ---------- calendriers ---------- */
const parseWhen = (v) => { if (!v) return null; const s = String(v).trim(); return s.length === 10 ? new Date(s + 'T00:00:00') : new Date(s); };
const isDay = (v) => typeof v === 'string' && v.length === 10;
const DOW = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
function occurrences(e, from, to) {
  const s0 = parseWhen(e.start), e0 = parseWhen(e.end), dur = e0 - s0, out = [];
  const push = (s) => { const k = isDay(e.start) ? dKey(s) : isoLocal(s); if ((e.exdates || []).includes(k)) return; if (s < to && new Date(+s + dur) > from) out.push(s); };
  if (!e.rrule) { push(s0); return out.map((s) => [s, dur]); }
  const r = Object.fromEntries(String(e.rrule).split(';').map((p) => p.split('=')));
  const iv = Math.max(1, +r.INTERVAL || 1), count = +r.COUNT || 0;
  let until = null;
  if (r.UNTIL) { const u = r.UNTIL; until = new Date(`${u.slice(0, 4)}-${u.slice(4, 6)}-${u.slice(6, 8)}T23:59:59`); }
  const byday = r.BYDAY ? r.BYDAY.split(',').map((x) => DOW[x.slice(-2)]).filter((x) => x !== undefined) : null;
  let n = 0;
  for (let i = 0; i < 2000; i++) {
    let cands = [];
    if (r.FREQ === 'DAILY') cands = [addDays(s0, i * iv)];
    else if (r.FREQ === 'WEEKLY') {
      const base = addDays(s0, i * 7 * iv);
      if (byday) { const wk = addDays(base, -((base.getDay() + 6) % 7)); cands = byday.map((dw) => { const x = addDays(wk, (dw + 6) % 7); x.setHours(s0.getHours(), s0.getMinutes(), 0, 0); return x; }).filter((x) => x >= s0).sort((a, b) => a - b); }
      else cands = [base];
    } else if (r.FREQ === 'MONTHLY') { const x = new Date(s0); x.setMonth(s0.getMonth() + i * iv); cands = [x]; }
    else if (r.FREQ === 'YEARLY') { const x = new Date(s0); x.setFullYear(s0.getFullYear() + i * iv); cands = [x]; }
    else { cands = [s0]; }
    let stop = false;
    for (const c of cands) {
      if ((until && c > until) || (count && n >= count) || c > to) { stop = true; break; }
      n++; push(c);
    }
    if (stop || !['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(r.FREQ)) break;
  }
  return out.map((s) => [s, dur]);
}
function eventsIn(ent, from, to) {
  const out = [];
  for (const e of ST.cals[ent] || []) {
    for (const [s, dur] of occurrences(e, from, to)) {
      const en = new Date(+s + dur), day = isDay(e.start);
      out.push({
        start: day ? { date: dKey(s) } : { dateTime: isoLocal(s) }, end: day ? { date: dKey(en) } : { dateTime: isoLocal(en) },
        summary: e.summary, description: e.description || '', location: e.location || null, uid: e.uid,
        recurrence_id: e.rrule ? (day ? dKey(s).replace(/-/g, '') : isoLocal(s)) : null, rrule: e.rrule || null,
      });
    }
  }
  return out.sort((a, b) => String(a.start.dateTime || a.start.date).localeCompare(String(b.start.dateTime || b.start.date)));
}
const normWhen = (v, allday) => { if (!v) return v; const s = String(v); if (allday || s.length === 10) return s.slice(0, 10); const d = new Date(s); return isNaN(d) ? s : isoLocal(d); };
function ridKey(e, rid) { const d = parseWhen(rid.length === 8 ? `${rid.slice(0, 4)}-${rid.slice(4, 6)}-${rid.slice(6, 8)}` : rid); return isDay(e.start) ? dKey(d) : isoLocal(d); }

/* ---------- météo ---------- */
const COND = ['sunny', 'partlycloudy', 'cloudy', 'rainy', 'partlycloudy', 'sunny', 'cloudy', 'snowy', 'partlycloudy', 'sunny'];
function forecast(type) {
  const now = new Date(), out = [];
  if (type === 'hourly') {
    for (let i = 0; i < 24; i++) { const t = new Date(now); t.setMinutes(0, 0, 0); t.setHours(t.getHours() + i); const h = t.getHours(); out.push({ datetime: t.toISOString(), condition: h < 7 || h > 19 ? 'clear-night' : COND[(i >> 2) % COND.length], temperature: Math.round(6 + 5 * Math.sin((h - 8) / 24 * 2 * Math.PI)), precipitation_probability: (i * 7) % 40 }); }
  } else {
    for (let i = 0; i < 10; i++) { const t = addDays(now, i); t.setHours(12, 0, 0, 0); out.push({ datetime: t.toISOString(), condition: COND[i % COND.length], temperature: 9 + (i % 4), templow: 2 + (i % 3), precipitation_probability: (i * 13) % 70 }); }
  }
  return out;
}

/* ---------- le faux Home Assistant ---------- */
const subs = new Map();
let subId = 0, rev = 0;
function changed() { store(); rev++; for (const cb of subs.values()) { try { cb({ rev }); } catch (e) { /* vue fermée */ } } }
const err = (code, message) => { const e = new Error(message); e.code = code; return Promise.reject({ code, message }); };

async function ws(msg) {
  const d = ST.data, t = String(msg.type || ''), D = 'skylight_hub_family/';
  if (t === D + 'config') return payload();
  if (t === D + 'settings') {
    for (const k of ['kiosk', 'theme', 'stars_per_task', 'evening_from', 'family_name', 'order']) if (k in msg) d[k] = msg[k];
    if ('family_name' in msg) { d.family_name = String(msg.family_name || '').trim(); if (d.family_name) d.initial = d.family_name.slice(0, 1).toUpperCase(); }
    changed(); return payload();
  }
  if (t === D + 'onboard') {
    const fam = String(msg.family_name || '').trim();
    d.family_name = fam; d.initial = (fam.slice(0, 1) || 'M').toUpperCase();
    const created = [];
    if (!msg.keep) {
      (msg.people || []).forEach((p, idx) => {
        const name = String(p.name || '').trim(); if (!name) return;
        const ident = slug(name); let cal = String(p.calendar || '');
        if (p.create_calendar && !cal) { cal = 'calendar.' + ident; ST.cals[cal] = ST.cals[cal] || []; }
        const L = d.lists || (d.lists = {}), items = L['todo.profils'] || (L['todo.profils'] = []), routine = 'todo.routines_' + ident;
        L[routine] = L[routine] || [];
        const meta = { i: ident, c: p.color || '#DDE3EA', a: p.color || '#7A8596', p: String(p.face || ''), s: true, r: routine, k: cal, kc: p.create_calendar && cal ? 'created' : '', ord: idx + 1 };
        const desc = J(Object.fromEntries(Object.entries(meta).filter(([, v]) => v !== '' && v != null)));
        const cur = items.find((it) => slug(it.summary || '') === ident);
        if (cur) { cur.summary = name; cur.description = desc; } else items.push({ uid: uid(), summary: name, description: desc, status: 'needs_action' });
        created.push(ident);
      });
    }
    d.onboarding_done = true; changed();
    return { ok: true, created, config: payload() };
  }
  if (t === D + 'list') return { items: (((d.lists || {})[msg.entity]) || []).map((i) => ({ ...i })) };
  if (t === 'todo/item/list') return { items: (((d.lists || {})[msg.entity_id]) || []).map((i) => ({ ...i })) };
  if (t === D + 'listcreate') { const k = 'todo.routines_' + slug(msg.name); (d.lists || (d.lists = {}))[k] = d.lists[k] || []; changed(); return { entity_id: k }; }
  if (t === D + 'todo') {
    const L = d.lists || (d.lists = {}), items = L[msg.entity] || (L[msg.entity] = []), res = { ok: true }, id = msg.item_uid || msg.item;
    if (msg.op === 'add') { const it = { uid: uid(), summary: msg.item || '', description: msg.description || '', status: 'needs_action' }; items.push(it); res.item = { ...it }; }
    else if (msg.op === 'update') { const it = items.find((x) => x.uid === id || x.summary === id); if (it) { if (msg.rename != null) it.summary = msg.rename; if (msg.description != null) it.description = msg.description; if (msg.status != null) it.status = msg.status; res.item = { ...it }; } }
    else if (msg.op === 'remove') L[msg.entity] = items.filter((x) => x.uid !== id && x.summary !== id);
    else if (msg.op === 'remove_completed') L[msg.entity] = items.filter((x) => x.status !== 'completed');
    else if (msg.op === 'reset') items.forEach((x) => { if (x.status === 'completed') x.status = 'needs_action'; });
    changed(); return res;
  }
  if (t === D + 'stars') {
    const S = d.stars || (d.stars = {}), before = +S[msg.profile] || 0; let cur = before;
    if ('value' in msg) cur = Math.max(0, +msg.value); else if ('delta' in msg) cur = Math.max(0, cur + +msg.delta);
    S[msg.profile] = cur;
    if (cur !== before) { const log = d.star_log || (d.star_log = []); log.push({ p: msg.profile, d: cur - before, v: cur, w: (msg.why || '').trim() || null, e: msg.em || null, k: msg.kind || ('value' in msg ? 'set' : null), t: isoLocal(new Date()) }); d.star_log = log.slice(-200); }
    changed(); return { profile: msg.profile, value: cur };
  }
  if (t === D + 'text') { const m = d.meals || (d.meals = {}); if ('value' in msg) { m[msg.entity] = msg.value; changed(); } return { entity: msg.entity, value: m[msg.entity] || '' }; }
  if (t === D + 'calendars') {
    const cals = (msg.calendars || []).filter((c) => typeof c === 'string' && c.startsWith('calendar.'));
    const it = ((d.lists || {})['todo.profils'] || []).find((x) => { try { return JSON.parse(x.description || '{}').i === msg.profile; } catch (e) { return false; } });
    if (!it) return err('not_found', 'Profil introuvable');
    const m = JSON.parse(it.description || '{}'); m.kk = cals; m.k = cals[0] || ''; it.description = J(m);
    changed(); return { ok: true, calendars: cals };
  }
  if (t === D + 'cal_alert') {
    const key = String(msg.key || '').trim().slice(0, 300), A = d.cal_alerts || (d.cal_alerts = {});
    if (msg.minutes == null) delete A[key]; else A[key] = +msg.minutes;
    if ('countdown' in msg) { const C = d.cal_countdowns || (d.cal_countdowns = {}); if (msg.countdown) C[key] = true; else delete C[key]; }
    changed(); return { ok: true };
  }
  if (t === D + 'tour') { if (msg.reset) d.tours = {}; else if (msg.key) (d.tours || (d.tours = {}))[String(msg.key).slice(0, 60)] = true; changed(); return { ok: true, tours: d.tours || {} }; }
  if (t === D + 'fresh_start' || t === D + 'wipe' || t === D + 'reset') { const th = d.theme; ST = seed(true); ST.data.theme = th; changed(); return { ok: true }; }
  if (t === D + 'plan_get') { const p = d.plan || {}, a = msg.start || '', b = msg.end || '9999'; return { plan: Object.fromEntries(Object.entries(p).filter(([k]) => a <= k && k <= b)), slots: slots(d) }; }
  if (t === D + 'plan_set') { setCell(d, msg.date, msg.slot, msg.dishes); changed(); return { ok: true }; }
  if (t === D + 'plan_leftovers') {
    let sid = String(msg.slot); if (/^\d+$/.test(sid)) { const sl = slots(d); sid = +sid < sl.length ? sl[+sid].id : ''; }
    const moved = leftovers(d, msg.date, sid);
    if (moved < 0) return err('not_main', 'Les restes se placent dans un repas principal.');
    changed(); return { moved };
  }
  if (t === D + 'slots_set') {
    const clean = (msg.slots || []).filter((s) => s && String(s.id || '').trim() && String(s.n || '').trim()).map((s) => ({ id: String(s.id).slice(0, 40), n: String(s.n).slice(0, 40), h: String(s.h || '').slice(0, 5), c: String(s.c || '#8E8E93').slice(0, 9), ic: String(s.ic || '').slice(0, 30), on: s.on !== false, main: !!s.main }));
    if (!clean.length) return err('invalid_slots', 'Au moins un créneau.');
    d.slots = clean; changed(); return { slots: clean };
  }
  if (t === D + 'plan_text') { setDayText(d, msg.date, msg.value || ''); changed(); return { ok: true, value: dayText(d, msg.date) }; }
  if (t === D + 'slots_text') { setRowsText(d, msg.value); changed(); return { ok: true, value: rowsText(d) }; }
  if (t === D + 'cal_event') {
    const list = ST.cals[msg.entity_id] || [], e = list.find((x) => x.uid === msg.uid) || list.find((x) => x.summary.toLowerCase() === String(msg.match_summary || '').toLowerCase());
    if (!e) return err('not_found', 'Événement introuvable.');
    if (msg.op === 'delete') {
      if (msg.recurrence_id && e.rrule) e.exdates = [...(e.exdates || []), ridKey(e, msg.recurrence_id)];
      else ST.cals[msg.entity_id] = list.filter((x) => x !== e);
    } else if (msg.recurrence_id && e.rrule) {
      e.exdates = [...(e.exdates || []), ridKey(e, msg.recurrence_id)];
      list.push({ uid: uid(), summary: msg.summary != null ? msg.summary : e.summary, start: normWhen(msg.start, msg.allday), end: normWhen(msg.end, msg.allday), description: '', location: e.location, rrule: null, exdates: [] });
    } else {
      if (msg.summary != null) e.summary = msg.summary;
      if (msg.start) e.start = normWhen(msg.start, msg.allday);
      if (msg.end) e.end = normWhen(msg.end, msg.allday);
      if (msg.location != null) e.location = msg.location.trim() || null;
      if (msg.rrule != null) e.rrule = msg.rrule.trim() || null;
    }
    changed(); return { ok: true };
  }
  if (t === 'calendar/event/create') {
    const ev = msg.event || {}, list = ST.cals[msg.entity_id] || (ST.cals[msg.entity_id] = []);
    list.push({ uid: uid(), summary: ev.summary || '', start: normWhen(ev.dtstart), end: normWhen(ev.dtend), description: ev.description || '', location: ev.location || null, rrule: ev.rrule || null, exdates: [] });
    changed(); return null;
  }
  if (t === 'calendar/event/delete' || t === 'calendar/event/update') {
    return ws({ type: D + 'cal_event', op: t.endsWith('delete') ? 'delete' : 'update', entity_id: msg.entity_id, uid: msg.uid, recurrence_id: msg.recurrence_id, summary: (msg.event || {}).summary, start: (msg.event || {}).dtstart, end: (msg.event || {}).dtend, location: (msg.event || {}).location, rrule: (msg.event || {}).rrule });
  }
  if (t === 'config/entity_registry/list') return Object.keys(ST.cals).map((id) => ({ entity_id: id, platform: 'local_calendar', name: null, original_name: calName(id), config_entry_id: 'demo_' + id, disabled_by: null, hidden_by: null }));
  if (t === 'config/entity_registry/get') return { entity_id: msg.entity_id, platform: 'local_calendar', name: null, original_name: calName(msg.entity_id), config_entry_id: 'demo_' + msg.entity_id };
  if (t === 'config_entries/get') return Object.keys(ST.cals).map((id) => ({ entry_id: 'demo_' + id, domain: 'local_calendar', title: calName(id), state: 'loaded' }));
  if (t === 'lovelace/resources') return [];
  if (t === 'call_service') {
    const r = await service(msg.domain, msg.service, msg.service_data || {}, msg.target || {});
    return { context: { id: uid() }, response: r };
  }
  if (t === 'sensor/numeric_device_classes') return { numeric_device_classes: [] };
  console.warn('[démo] commande non imitée :', t, msg);
  return null;
}

function calName(id) {
  const p = profiles(ST.data).find((x) => x.calendars.includes(id));
  return p ? p.name : id.replace('calendar.', '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

async function service(domain, svc, data, target) {
  const ent = (data && data.entity_id) || (target && target.entity_id);
  const id = Array.isArray(ent) ? ent[0] : ent;
  if (domain === 'weather' && svc === 'get_forecasts') return { [id || 'weather.forecast_home']: { forecast: forecast((data && data.type) || 'daily') } };
  if (domain === 'todo') {
    const map = { add_item: 'add', update_item: 'update', remove_item: 'remove', remove_completed_items: 'remove_completed' };
    if (svc === 'get_items') return { [id]: { items: (((ST.data.lists || {})[id]) || []).map((i) => ({ ...i })) } };
    if (map[svc]) { await ws({ type: 'skylight_hub_family/todo', entity: id, op: map[svc], item: data.item, item_uid: data.item, rename: data.rename, description: data.description, status: data.status }); return null; }
  }
  if (domain === 'input_text' && svc === 'set_value') { await ws({ type: 'skylight_hub_family/text', entity: id, value: data.value }); return null; }
  return null;
}

function states() {
  const now = new Date().toISOString(), o = {};
  const st = (id, state, attributes) => { o[id] = { entity_id: id, state, attributes, last_changed: now, last_updated: now, context: { id: '' } }; };
  st('weather.forecast_home', 'partlycloudy', { friendly_name: 'Maison', temperature: 8, temperature_unit: '°C', humidity: 72, wind_speed: 14, wind_speed_unit: 'km/h', pressure: 1016, pressure_unit: 'hPa', supported_features: 3 });
  for (const id of Object.keys(ST.cals)) st(id, 'off', { friendly_name: calName(id), message: '', supported_features: 7 });
  st('sun.sun', 'above_horizon', { friendly_name: 'Soleil' });
  st('zone.home', 'zoning', { friendly_name: 'Maison', latitude: 48.85, longitude: 2.35, radius: 100 });
  return o;
}

export function createHass() {
  if (!ST && !load()) resetDemo('family');
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris';
  const connection = {
    connected: true,
    subscribeMessage(cb, msg) {
      if (msg && msg.type === 'skylight_hub_family/subscribe') { const k = ++subId; subs.set(k, cb); return Promise.resolve(() => subs.delete(k)); }
      return Promise.resolve(() => {});
    },
    subscribeEvents() { return Promise.resolve(() => {}); },
    sendMessagePromise: (m) => ws(m),
    addEventListener() {}, removeEventListener() {},
  };
  const hass = {
    connection, connected: true, language: 'fr', selectedLanguage: 'fr',
    locale: { language: 'fr', number_format: 'language', time_format: '24', date_format: 'language', first_weekday: 'monday', time_zone: 'local' },
    user: { id: 'demo', name: 'Démo', is_admin: true, is_owner: true, credentials: [] },
    config: { time_zone: tz, location_name: 'Maison', latitude: 48.85, longitude: 2.35, version: '2026.12.0', unit_system: { temperature: '°C', length: 'km', mass: 'kg', volume: 'L', wind_speed: 'km/h' }, components: ['calendar', 'weather', 'todo', 'local_calendar', 'skylight_hub_family'] },
    themes: { darkMode: false, theme: 'default', themes: {}, default_theme: 'default' }, selectedTheme: null,
    panels: {}, services: {}, dockedSidebar: 'docked', kioskMode: false, enableShortcuts: false, vibrate: false,
    get states() { return states(); },
    hassUrl: (p = '') => location.origin + p,
    auth: { data: { hassUrl: location.origin }, accessToken: '' },
    callWS: (m) => ws(m),
    callService: async (domain, svc, data, target, notify, returnResponse) => { const r = await service(domain, svc, data || {}, target || {}); return returnResponse ? { context: { id: uid() }, response: r } : { context: { id: uid() } }; },
    callApi: async (method, path, body) => {
      const m = /^calendars\/([^?]+)\?(.*)$/.exec(path || '');
      if (method === 'GET' && m) { const q = new URLSearchParams(m[2]); return eventsIn(decodeURIComponent(m[1]), new Date(q.get('start')), new Date(q.get('end'))); }
      if (method === 'GET' && path === 'calendars') return Object.keys(ST.cals).map((id) => ({ entity_id: id, name: calName(id) }));
      if (method === 'POST' && path === 'config/config_entries/flow') return { flow_id: 'demo_flow_' + uid().slice(0, 6), type: 'form', handler: body && body.handler };
      if (method === 'POST' && /^config\/config_entries\/flow\//.test(path)) {
        const name = (body && (body.calendar_name || body.username)) || 'Agenda';
        const id = 'calendar.' + slug(name); ST.cals[id] = ST.cals[id] || []; changed();
        return { type: 'create_entry', result: { entry_id: 'demo_' + id }, title: name };
      }
      if (method === 'DELETE') return { require_restart: false };
      console.warn('[démo] appel non imité :', method, path);
      return null;
    },
    fetchWithAuth: (u, o) => fetch(u, o),
    formatEntityState: (s) => (s && s.state) || '',
    localize: (k) => k,
  };
  return hass;
}
