/* Recherche — style Skylight (même contenu que la recherche du style Apple).
 *
 * Cherche dans les rendez-vous (un mois en arrière, quatre mois devant), les tâches et
 * routines, les repas prévus à partir d'aujourd'hui et les récompenses. Un résultat
 * ouvre la vue qui le contient ; un rendez-vous ouvre le calendrier sur son jour.
 *
 * openSearch(root, ctx)
 *   root : le shadowRoot du panneau (la fenêtre s'y pose, au-dessus de tout)
 *   ctx  : { app, hass, vhass, go(view, extra) }
 */

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const DAYS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const sod = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const meta = (it) => { try { const m = JSON.parse((it && it.description) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } };
const whenOf = (v) => (v && typeof v === 'object' ? (v.dateTime || v.date) : v);
const parse = (v) => {
  const s = whenOf(v);
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  const d = new Date(s); return isNaN(d) ? null : d;
};
const dayLabel = (d) => {
  const t = sod(new Date()), x = sod(d), n = Math.round((x - t) / 864e5);
  if (n === 0) return 'Aujourd’hui';
  if (n === 1) return 'Demain';
  if (n === -1) return 'Hier';
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

const ICON = {
  cal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M3.8 9.6h16.4M8 3v3.4M16 3v3.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  task: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.2 12.3l2.6 2.6 5-5.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  meal: '<svg viewBox="0 0 24 24"><path d="M7 3v7.5M4.6 3v5.2a2.4 2.4 0 0 0 4.8 0V3M7 10.5V21M16.8 21V3c-2.4 1.3-3.6 4-3.6 7.6 0 1.6.9 2.4 2.1 2.4h1.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  find: '<svg viewBox="0 0 24 24"><circle cx="10.6" cy="10.6" r="6.6" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M15.6 15.6l4.9 4.9" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>',
};

const CSS = `
.ss-scrim{position:fixed;inset:0;z-index:80;background:rgba(24,26,32,.34);opacity:0;transition:opacity .2s ease}
.ss-scrim.on{opacity:1}
.ss{position:fixed;z-index:81;left:50%;top:calc(var(--shf-sat,0px) + 7vh);transform:translate(-50%,-8px);opacity:0;transition:opacity .2s ease,transform .24s cubic-bezier(.2,.8,.2,1);
  width:min(620px,calc(100vw - 28px));max-height:calc(var(--shf-h,100vh) - var(--shf-sat,0px) - 12vh);display:flex;flex-direction:column;
  background:#FBFAF7;border-radius:24px;box-shadow:0 30px 80px rgba(20,22,30,.28);overflow:hidden;font-family:var(--skylight-sans,Figtree,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif);color:#1F2328}
.ss.on{opacity:1;transform:translate(-50%,0)}
.ss-top{display:flex;align-items:center;gap:10px;padding:16px 16px 12px}
.ss-f{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:10px;height:48px;padding:0 16px;border-radius:16px;background:#fff;border:1.5px solid #E7E2D8}
.ss-f:focus-within{border-color:#1F2328}
.ss-f svg{width:20px;height:20px;flex:0 0 20px;color:#8B8F98}
.ss-f input{flex:1 1 auto;min-width:0;border:0;outline:0;background:none;font:inherit;font-size:17px;font-weight:500;color:#1F2328}
.ss-f input::placeholder{color:#A3A7AF}
.ss-x{flex:0 0 auto;border:0;background:none;font:inherit;font-size:15px;font-weight:650;color:#1F2328;cursor:pointer;padding:10px 4px;white-space:nowrap}
.ss-r{overflow-y:auto;padding:0 12px 16px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.ss-h{font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:16px;font-weight:600;margin:12px 6px 6px}
.ss-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:0;background:#fff;border-radius:14px;padding:10px 12px;margin:0 0 6px;font:inherit;color:inherit;cursor:pointer;box-shadow:0 1px 2px rgba(31,35,40,.05)}
.ss-row:active{transform:scale(.99)}
.ss-ic{width:36px;height:36px;flex:0 0 36px;border-radius:50%;display:grid;place-items:center;background:var(--pb,#F1F3F6);color:var(--ac,#5B6472);font-size:18px;overflow:hidden}
.ss-ic svg{width:19px;height:19px}
.ss-t{min-width:0;flex:1 1 auto}
.ss-t b{display:block;font-size:15px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ss-t small{display:block;font-size:12.5px;color:#7C8494;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ss-e{padding:26px 10px 30px;text-align:center;font-size:14px;color:#8B8F98;line-height:1.45}
@media (max-width:899px){
  .ss{top:calc(var(--shf-sat,0px) + 10px);width:calc(100vw - 16px);max-height:calc(var(--shf-h,100vh) - var(--shf-sat,0px) - 20px);border-radius:22px}
  .ss-top{padding:12px 12px 8px}
  .ss-r{padding:0 8px 12px}
}
@media (prefers-reduced-motion:reduce){.ss,.ss-scrim{transition:none}}
`;

async function gather(ctx) {
  const app = ctx.app || {};
  const profiles = app.profiles || [];
  const byId = Object.fromEntries(profiles.map((p) => [p.id, p]));
  const lists = app.lists || {};
  const out = { ev: [], tasks: [], meals: [], rewards: [] };
  const list = (entity) => (entity ? ctx.vhass.callWS({ type: 'todo/item/list', entity_id: entity }).then((r) => (r && r.items) || []).catch(() => []) : Promise.resolve([]));

  /* rendez-vous : chaque calendrier une seule fois ; les copies liées (même titre, même heure) ne comptent qu'une fois */
  const now = new Date();
  const from = new Date(now.getTime() - 30 * 864e5), to = new Date(now.getTime() + 120 * 864e5);
  const qs = `?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`;
  const calOwner = {};
  for (const p of profiles) for (const c of (p.calendars || (p.calendar ? [p.calendar] : []))) if (c && !calOwner[c]) calOwner[c] = p;
  const evP = Promise.all(Object.keys(calOwner).map((id) => ctx.hass.callApi('GET', 'calendars/' + id + qs).then((a) => (Array.isArray(a) ? a : [])).catch(() => []).then((a) => a.map((e) => ({ e, p: calOwner[id] })))));

  const routineIds = profiles.map((p) => p.routine || p.routine_entity).filter(Boolean);
  const [evs, chores, rewards, ...routines] = await Promise.all([evP, list(lists.chores || 'todo.taches_famille'), list(lists.rewards || 'todo.recompenses'), ...routineIds.map(list)]);

  const seen = new Set();
  for (const { e, p } of evs.flat()) {
    const s = parse(e.start); if (!s) continue;
    const k = fold(e.summary) + '|' + s.getTime();
    if (seen.has(k)) continue; seen.add(k);
    out.ev.push({ t: e.summary || 'Sans titre', pl: e.location || '', s, allDay: !!(e.start && e.start.date) || /^\d{4}-\d{2}-\d{2}$/.test(String(e.start)), p });
  }
  out.ev.sort((a, b) => Math.abs(a.s - now) - Math.abs(b.s - now));

  for (const it of chores) {
    const m = meta(it);
    out.tasks.push({ t: it.summary || '', done: it.status === 'completed', p: byId[m.o] || null, kind: 'Tâche' });
  }
  routines.forEach((items, i) => {
    const p = profiles.find((x) => (x.routine || x.routine_entity) === routineIds[i]) || null;
    for (const it of items) out.tasks.push({ t: it.summary || '', done: it.status === 'completed', p, kind: 'Routine' });
  });

  const slots = (app.slots && app.slots.length ? app.slots : [{ n: 'Midi' }, { n: 'Soir' }]).map((x) => x.n || '');
  const today = sod(now);
  for (const [iso, txt] of Object.entries(app.plan_text || {})) {
    const [y, mo, d] = iso.split('-').map(Number); const day = new Date(y, mo - 1, d);
    if (day < today) continue;
    String(txt || '').split('|').forEach((cell, si) => {
      cell.split('+').map((x) => x.trim()).filter(Boolean).forEach((dish) => out.meals.push({ t: dish, day, slot: slots[si] || '' }));
    });
  }
  out.meals.sort((a, b) => a.day - b.day);

  for (const it of rewards) {
    const m = meta(it);
    if (it.status === 'completed') continue;
    out.rewards.push({ t: it.summary || '', e: m.e || '', c: m.c, p: byId[m.o] || null });
  }
  return out;
}

let PASTEL = (c) => c;
const tint = (p) => (p ? `--pb:${esc(PASTEL(p.color) || '#F1F3F6')};--ac:${esc(p.accent || p.color || '#5B6472')}` : '');

function results(data, q) {
  const f = fold(q.trim());
  if (!f) return '<div class="ss-e">Cherchez un rendez-vous, une tâche, un plat ou une récompense.</div>';
  const has = (s) => fold(s).includes(f);
  const groups = [];
  const ev = data.ev.filter((e) => has(e.t + ' ' + e.pl)).slice(0, 8).map((e, i) => `<button class="ss-row" type="button" data-k="ev" data-i="${data.ev.indexOf(e)}" style="${tint(e.p)}">
      <span class="ss-ic">${ICON.cal}</span><span class="ss-t"><b>${esc(e.t)}</b><small>${esc(dayLabel(e.s) + (e.allDay ? ' · toute la journée' : ' · ' + pad2(e.s.getHours()) + ':' + pad2(e.s.getMinutes())) + (e.p ? ' · ' + e.p.name : '') + (e.pl ? ' · ' + e.pl : ''))}</small></span></button>`);
  if (ev.length) groups.push(`<div class="ss-h">Rendez-vous</div>${ev.join('')}`);
  const tk = data.tasks.filter((t) => has(t.t)).slice(0, 8).map((t) => `<button class="ss-row" type="button" data-k="taches" style="${tint(t.p)}">
      <span class="ss-ic">${ICON.task}</span><span class="ss-t"><b>${esc(t.t)}</b><small>${esc(t.kind + ' · ' + (t.p ? t.p.name : 'N’importe qui') + (t.done ? ' · faite' : ''))}</small></span></button>`);
  if (tk.length) groups.push(`<div class="ss-h">Tâches</div>${tk.join('')}`);
  const ml = data.meals.filter((m) => has(m.t)).slice(0, 8).map((m) => {
    const em = (m.t.match(/^\p{Extended_Pictographic}️?/u) || [''])[0];
    return `<button class="ss-row" type="button" data-k="repas-test"><span class="ss-ic" style="--pb:#FFF1DE">${em ? esc(em) : ICON.meal}</span><span class="ss-t"><b>${esc(em ? m.t.slice(em.length).trim() : m.t)}</b><small>${esc(dayLabel(m.day) + (m.slot ? ' · ' + m.slot.toLowerCase() : ''))}</small></span></button>`;
  });
  if (ml.length) groups.push(`<div class="ss-h">Repas</div>${ml.join('')}`);
  const rw = data.rewards.filter((r) => has(r.t)).slice(0, 8).map((r) => `<button class="ss-row" type="button" data-k="recompenses" style="${tint(r.p)}">
      <span class="ss-ic">${r.e ? esc(r.e) : ICON.star}</span><span class="ss-t"><b>${esc(r.t)}</b><small>${esc((r.p ? r.p.name : 'Pour tous') + (r.c ? ' · ' + r.c + ' ★' : ''))}</small></span></button>`);
  if (rw.length) groups.push(`<div class="ss-h">Récompenses</div>${rw.join('')}`);
  return groups.length ? groups.join('') : `<div class="ss-e">Aucun résultat pour « ${esc(q.trim())} ».</div>`;
}

export function openSearch(root, ctx) {
  if (root.querySelector('.ss')) return;
  if (ctx.pastel) PASTEL = ctx.pastel;
  if (!root.querySelector('style[data-ss]')) { const st = document.createElement('style'); st.setAttribute('data-ss', ''); st.textContent = CSS; root.appendChild(st); }
  const scrim = document.createElement('div');
  scrim.className = 'ss-scrim';
  const box = document.createElement('div');
  box.className = 'ss';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Recherche');
  box.innerHTML = `<div class="ss-top"><label class="ss-f">${ICON.find}<input type="search" placeholder="Rechercher" aria-label="Rechercher" autocomplete="off" enterkeyhint="search"></label><button class="ss-x" type="button">Fermer</button></div><div class="ss-r"><div class="ss-e">Chargement…</div></div>`;
  root.appendChild(scrim);
  root.appendChild(box);
  requestAnimationFrame(() => { scrim.classList.add('on'); box.classList.add('on'); });
  const input = box.querySelector('input');
  const res = box.querySelector('.ss-r');
  let data = null;
  const paint = () => { res.innerHTML = data ? results(data, input.value) : '<div class="ss-e">Chargement…</div>'; };
  const close = () => {
    scrim.classList.remove('on'); box.classList.remove('on');
    document.removeEventListener('keydown', onKey, true);
    setTimeout(() => { scrim.remove(); box.remove(); }, 220);
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  document.addEventListener('keydown', onKey, true);
  scrim.addEventListener('click', close);
  box.querySelector('.ss-x').addEventListener('click', close);
  input.addEventListener('input', paint);
  res.addEventListener('click', (e) => {
    const b = e.target.closest('.ss-row'); if (!b) return;
    const k = b.getAttribute('data-k');
    close();
    if (k === 'ev') { const it = data.ev[Number(b.getAttribute('data-i'))]; ctx.go('calendrier', it ? { day: sod(it.s) } : null); }
    else ctx.go(k);
  });
  setTimeout(() => input.focus({ preventScroll: true }), 60);
  gather(ctx).then((d) => { data = d; paint(); }).catch(() => { data = { ev: [], tasks: [], meals: [], rewards: [] }; paint(); });
}
