/* skylight-hub-calendar-card — vue Calendrier maison, sans Daylight.
 *
 * Config fournie par le panneau :
 *   title, profiles[{id,name,color,accent,pastel,photo,calendar}],
 *   time_entity, weather_entity, days (4)
 *
 * Lecture : calendar.get_events (services HA, return_response).
 * Création : calendar.create_event sur un calendrier qui l'autorise
 * (local en général ; Google/Apple peuvent refuser).
 * Pas de suppression/édition : HA n'expose pas l'uid des événements.
 */

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const sameDay = (a, b) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dateKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const FR_DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const FR_DAYS_LONG = FR_DAYS;
const FR_MONTHS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const FR_MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const WEATHER = {
  sunny: '☀️', 'clear-night': '🌙', partlycloudy: '⛅', cloudy: '☁️', rainy: '🌦️',
  pouring: '🌧️', snowy: '❄️', 'snowy-rainy': '🌨️', fog: '🌫️', windy: '🌬️',
  'windy-variant': '🌬️', lightning: '🌩️', 'lightning-rainy': '⛈️', hail: '🌨️', exceptional: '⚠️',
};
const dayShort = (d) => {
  const s = FR_DAYS[d.getDay()];
  return s.charAt(0).toUpperCase() + s.slice(1, 3) + '.';
};
/* Jour / Semaine / Mois, comme le style Apple. Le choix est gardé sur l'appareil. */
const CAL_MODES = [['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois']];
const calMode = () => { try { const m = localStorage.getItem('skylight-cal-mode'); return CAL_MODES.some(([v]) => v === m) ? m : 'week'; } catch (e) { return 'week'; } };
const mondayOf = (d) => { const x = startOfDay(d); return addDays(x, -((x.getDay() + 6) % 7)); };
const monthsBetween = (a, b) => (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
const timeShort = (d) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const parseWhen = (v) => {
  if (v == null) return null;
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const isAllDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const whenRaw = (v) => (v && typeof v === 'object') ? (v.dateTime || v.date) : v;
const isAllDayRaw = (v) => (v && typeof v === 'object' ? !!v.date : isAllDay(v));

/* Rappels : mêmes clés que le thème Apple (gardés par l'intégration). */
/* La bannière vit au-dessus de toute l'app (n'importe quel écran, et l'écran de veille), pas seulement dans le calendrier,
   avec le petit carillon du style Apple, sauf si « Son des alertes » est coupé dans Réglages › Alertes. */
let ACX = null;
if (typeof window !== 'undefined') {
  const unlock = () => { try { if (!ACX) ACX = new (window.AudioContext || window.webkitAudioContext)(); if (ACX.state === 'suspended') ACX.resume(); } catch (e) { /* sans son */ } };
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
}
const soundOn = () => { try { return ((JSON.parse(localStorage.getItem('shf-apple-device') || '{}') || {}).set || {}).als !== false; } catch (e) { return true; } };
export function chime() {
  if (!ACX || !soundOn()) return;
  try {
    const t = ACX.currentTime;
    [[880, 0], [1318.5, 0.16]].forEach(([f, o]) => {
      const g = ACX.createGain(), os = ACX.createOscillator();
      os.type = 'sine'; os.frequency.value = f;
      g.gain.setValueAtTime(0, t + o); g.gain.linearRampToValueAtTime(0.22, t + o + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + o + 0.9);
      os.connect(g).connect(ACX.destination); os.start(t + o); os.stop(t + o + 1);
    });
  } catch (e) { /* sans son */ }
}
export function alertBar() {
  let host = document.getElementById('shf-alerts');
  if (!host) {
    host = document.createElement('div'); host.id = 'shf-alerts';
    const sr = host.attachShadow({ mode: 'open' });
    sr.innerHTML = `<style>
.alertbar{position:fixed;top:max(14px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:2147483001;display:flex;flex-direction:column;gap:8px;width:min(420px,92vw);font-family:var(--skylight-sans,Figtree,system-ui,sans-serif)}
.alertbar button{display:flex;align-items:center;gap:10px;text-align:left;border:0;border-radius:16px;padding:12px 14px;background:#fff;box-shadow:0 12px 34px rgba(15,23,42,.22);font:inherit;cursor:pointer;border-left:5px solid var(--ac,#0A7CFF);animation:in .35s cubic-bezier(.2,.9,.3,1.2)}
.alertbar b{display:block;font-size:14px;color:#1F2328}.alertbar small{display:block;font-size:12px;color:#5C6370}
@keyframes in{from{opacity:0;transform:translateY(-12px)}}
</style><div class="alertbar" role="region" aria-label="Rappels"></div>`;
    document.body.appendChild(host);
  }
  return host.shadowRoot.querySelector('.alertbar');
}
/* Répétition : mêmes choix que le thème Apple (règle iCalendar). */
const REP = [['', 'Jamais'], ['FREQ=DAILY', 'Chaque jour'], ['FREQ=WEEKLY', 'Chaque semaine'], ['FREQ=WEEKLY;INTERVAL=2', 'Toutes les 2 semaines'], ['FREQ=MONTHLY', 'Chaque mois'], ['FREQ=YEARLY', 'Chaque année']];
const repOf = (rr) => { const r = String(rr || '').replace(/^RRULE:/, ''); const hit = REP.find(([v]) => v && v === r); return hit ? hit[0] : (r ? r : ''); };
const AL_T = [['', 'Aucune'], ['0', 'À l’heure de l’événement'], ['5', '5 min avant'], ['15', '15 min avant'], ['30', '30 min avant'], ['60', '1 h avant'], ['1440', '1 jour avant']];
const AL_AD = [['', 'Aucune'], ['-540', 'Le jour même (9:00)'], ['900', 'La veille (9:00)'], ['2340', '2 jours avant (9:00)']];
const alertKey = (title, s, allDay, rrule) => {
  const t = String(title || '').trim() || 'Sans titre';
  if (rrule) return `${t}|R|${rrule}|${allDay ? 'J' : timeShort(s)}`;
  return `${t}|${allDay ? dateKey(s) : dateKey(s) + 'T' + timeShort(s)}`;
};
const alertText = (m, allDay) => {
  if (m == null) return '';
  const f = (allDay ? AL_AD : AL_T).find((x) => x[0] !== '' && Number(x[0]) === Number(m));
  return f ? f[1] : 'Rappel';
};

const CSS = `
:host{display:block;height:100%;font-family:var(--skylight-sans,Figtree,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif);color:#1F2328;--line:#E9EAF1;--muted:#8A8F9C}
*,*::before,*::after{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit}
.app{height:100%;display:flex;flex-direction:column;background:#fff;overflow:hidden}
.hdr{flex:0 0 auto;display:flex;align-items:center;gap:16px;padding:16px 22px 6px;min-width:0}
.hl{display:flex;align-items:baseline;gap:14px;min-width:0;overflow:hidden}
.title{font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:26px;font-weight:700;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0}
.time{font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:26px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap}
.cdt{font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:26px;font-weight:500;white-space:nowrap}
.weather{display:inline-flex;align-items:center;gap:6px;font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:26px;font-weight:500;white-space:nowrap;color:inherit}
.hc{display:flex;align-items:center;gap:8px;margin-left:auto;flex:0 0 auto}
.nav{width:36px;height:36px;border:0;border-radius:50%;background:#F2F4F7;display:grid;place-items:center;cursor:pointer;color:#2B2F38}
.nav:hover{background:#E8EBF1}
.nav svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.range{font-size:15px;font-weight:600;color:#2B2F38;white-space:nowrap;padding:0 4px}
.todaybtn{border:0;background:#F2F4F7;border-radius:999px;height:36px;padding:0 15px;font-size:13px;font-weight:650;cursor:pointer;white-space:nowrap}
.todaybtn:hover{background:#E8EBF1}
.add{border:0;background:#0A7CFF;color:#fff;border-radius:999px;height:36px;padding:0 15px;font-size:13px;font-weight:650;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.add:hover{background:#0668D8}
.pills{flex:0 0 auto;display:flex;gap:10px;padding:8px 22px 12px;overflow-x:auto;scrollbar-width:none}
.pills::-webkit-scrollbar{display:none}
.pill{flex:1 1 0;min-width:150px;display:flex;align-items:center;justify-content:center;gap:8px;height:40px;border-radius:999px;border:1.5px solid var(--pc);background:var(--pb);font-size:12.5px;font-weight:650;letter-spacing:-.005em;white-space:nowrap;overflow:hidden}
.pill.ghost{background:transparent;border:1.5px dashed #CFC7B8;color:#8B8B90;cursor:pointer;font:inherit;padding:0}
.pill.ghost .pa{background:#EFEAE0;color:#8B8B90}
.pill.ghost .plus{width:20px;height:20px;border-radius:50%;background:#007AFF;color:#fff;display:grid;place-items:center;font-size:14px;font-weight:700;line-height:1;flex:0 0 20px}
.pill.ghost .addlbl{color:#007AFF;font-weight:650;background:none;border:0;height:auto;padding:0}
.mask{position:fixed;inset:0;background:rgba(24,24,28,.42);display:grid;place-items:center;padding:18px;z-index:40}
.cfgbox{background:#fff;border-radius:20px;max-width:640px;width:100%;padding:20px 22px;box-shadow:0 24px 60px rgba(20,20,30,.3);max-height:calc(var(--shf-h,100vh)*0.86);display:flex;flex-direction:column}
.cfgbox h3{margin:0;font-size:18px;letter-spacing:-.015em}
.cfgsub{font-size:13px;color:#8B8B90;margin:4px 0 10px;line-height:1.45}
.cfgerr{background:#FFF5F3;border:1px solid #F3DCD6;color:#7A3B31;border-radius:10px;padding:8px 10px;font-size:12.5px;margin-bottom:8px}
.cfglist{overflow:auto;min-height:0}
.cfgrow{display:flex;flex-direction:column;gap:6px;padding:10px 0;border-top:1px solid #F3F1ED}
.cfgrow:first-child{border-top:0}
.cfgnm{font-size:14.5px;font-weight:650}
.cfgchips{display:flex;gap:6px;flex-wrap:wrap}
.cfgchip{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px 0 6px;border-radius:999px;border:1px solid #E3E7EE;background:#fff;font:inherit;font-size:12px;font-weight:600;color:#5B6472;cursor:pointer}
.cfgchip .pa{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:10px;background:#F1F3F6;overflow:hidden}
.cfgchip.on{border-color:#007AFF;background:#F4F8FE;color:#0A66D6}
.cfgempty{padding:18px 0;font-size:13px;color:#8B8B90}
.cfgfoot{display:flex;align-items:center;gap:10px;margin-top:12px}
.cfgbtn{height:38px;padding:0 16px;border-radius:19px;border:0;background:#007AFF;color:#fff;font:inherit;font-size:13.5px;font-weight:650;cursor:pointer}
.cfgbtn.ghost{background:none;color:#6B6B70}
.pa{width:26px;height:26px;flex:0 0 26px;border-radius:50%;overflow:hidden;background:var(--ac);display:grid;place-items:center;color:#fff;font-size:11px;font-weight:700}
.pa img{width:100%;height:100%;object-fit:cover;display:block}
.pn{overflow:hidden;text-overflow:ellipsis}
.note{margin:0 22px 10px;padding:10px 14px;border-radius:12px;background:#F4F7FB;color:#4A505E;font-size:13px;line-height:1.35;display:flex;align-items:center;gap:10px;flex:0 0 auto}
.note button{margin-left:auto;border:1px solid #D6E2F5;background:#fff;border-radius:9px;padding:6px 11px;font-size:12px;font-weight:650;cursor:pointer;white-space:nowrap}
.note.err{background:#FDECEA;color:#8A1F1A}
.grid.sl-next{animation:slnx .24s cubic-bezier(.2,.8,.2,1)}.grid.sl-prev{animation:slpv .24s cubic-bezier(.2,.8,.2,1)}
@keyframes slnx{from{transform:translateX(36px);opacity:.35}to{transform:none;opacity:1}}@keyframes slpv{from{transform:translateX(-36px);opacity:.35}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.grid.sl-next,.grid.sl-prev{animation:none}}
.grid{flex:1 1 auto;min-height:0;display:grid;touch-action:pan-y;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:1px;background:var(--line);border-top:1px solid var(--line);overflow:hidden}
.day{background:#fff;display:flex;flex-direction:column;min-height:0;min-width:0}
.dh{flex:0 0 auto;display:flex;align-items:center;justify-content:center;gap:8px;padding:14px 8px 12px;border-bottom:1px solid var(--line);margin:0 14px;font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:23px;font-weight:600;letter-spacing:-.01em}
.dd{font-variant-numeric:lining-nums}
.day.today .dd{background:#F66951;color:#fff;border-radius:50%;width:1.65em;height:1.65em;display:grid;place-items:center;padding-bottom:.08em}
.de{flex:1 1 auto;min-height:0;overflow-y:auto;padding:12px 12px 18px;display:flex;flex-direction:column;gap:8px;scrollbar-width:thin}
.empty{padding:26px 6px;text-align:center;font-size:13px;color:#9AA0AC}
.loading{padding:22px 6px;text-align:center;font-size:13px;color:#9AA0AC}
.ev{position:relative;min-width:0;cursor:pointer;border-radius:14px;background:var(--ev);padding:10px 42px 10px 12px;min-height:54px;display:flex;flex-direction:column;gap:3px;box-shadow:0 1px 2px rgba(31,35,40,.04)}
.evt{font-size:13.5px;font-weight:700;line-height:1.22;color:#1F2328;overflow-wrap:anywhere}
.evm{font-size:11.5px;font-weight:500;color:#3F4653;opacity:.88;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.evo{position:absolute;right:8px;bottom:8px;width:24px;height:24px;border-radius:50%;overflow:hidden;background:var(--ac);display:grid;place-items:center;color:#fff;font-size:10px;font-weight:700;box-shadow:0 0 0 1.5px #fff}
.evo img{width:100%;height:100%;object-fit:cover;display:block}
.evos{position:absolute;right:8px;bottom:8px;display:flex;flex-direction:row-reverse}
.evos .evo{position:static;margin-left:-7px}
.evos .evo:last-child{margin-left:0}
.ev.multi{padding-right:58px}
.evb{font-size:11px;margin-left:4px;opacity:.75}
.alertbar{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;gap:8px;width:min(420px,92vw)}
.alertbar button{display:flex;align-items:center;gap:10px;text-align:left;border:0;border-radius:16px;padding:12px 14px;background:#fff;box-shadow:0 12px 34px rgba(15,23,42,.22);font:inherit;cursor:pointer;border-left:5px solid var(--ac,#0A7CFF)}
.alertbar b{display:block;font-size:14px;color:#1F2328}
.alertbar small{display:block;font-size:12px;color:#5C6370}
.scrim{position:fixed;inset:0;background:rgba(18,22,32,.32);backdrop-filter:blur(2px);z-index:40}
.sheet{position:fixed;left:50%;top:calc(50% + var(--shf-sat,0px)/2);transform:translate(-50%,-50%);width:min(460px,92vw);max-height:calc(var(--shf-h,100vh)*0.88 - var(--shf-sat,0px));overflow:auto;background:#fff;border-radius:22px;box-shadow:0 24px 70px rgba(15,23,42,.28);padding:20px 20px 16px;z-index:41}
.stitle{font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:22px;font-weight:600;margin:0 0 14px}
.slab{display:flex;flex-direction:column;gap:6px;font-size:12.5px;font-weight:650;color:#4A505E;margin-bottom:10px}
.slab input{border:1.5px solid #DDE3EC;border-radius:11px;height:42px;padding:0 12px;font:inherit;font-size:14.5px;font-weight:500;color:#1F2328;background:#fff;outline:none}
.slab input:focus{border-color:#0A7CFF;box-shadow:0 0 0 3px rgba(10,124,255,.12)}
.slab select{appearance:none;-webkit-appearance:none;border:1.5px solid #DDE3EC;border-radius:11px;height:42px;padding:0 36px 0 12px;font:inherit;font-size:14.5px;font-weight:500;color:#1F2328;outline:none;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M7 10l5 5 5-5' fill='none' stroke='%237A8596' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat right 10px center/18px}
.slab select:focus{border-color:#0A7CFF;box-shadow:0 0 0 3px rgba(10,124,255,.12)}
.srow{display:grid;grid-template-columns:1.15fr .85fr .85fr;gap:8px}
.srow .slab{margin-bottom:8px}
.calpick{display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 10px}
.calpick button{border:1.5px solid #DDE3EC;background:#fff;border-radius:999px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer}
.calpick button.on{border-color:#0A7CFF;background:#EAF3FF;color:#0A5FD0}
.serr{font-size:12.5px;color:#8A1F1A;background:#FDECEA;border-radius:10px;padding:8px 10px;margin:4px 0 10px;line-height:1.35}
.sfine{font-size:11.5px;color:#8A8F9C;line-height:1.35;margin:0 0 12px}
.sbtns{display:flex;gap:8px;justify-content:flex-end}
/* Fiche plus haute que l'écran (téléphone) : Annuler / Créer restent collés en bas de la fiche, visibles sans défiler. */
.sheet>.sbtns{position:sticky;bottom:-16px;z-index:2;background:#fff;margin:6px -20px -16px;padding:10px 20px 16px;box-shadow:0 -1px 0 #EEF1F5}
.sbtns button{height:42px;border-radius:12px;padding:0 16px;font-size:13.5px;font-weight:650;cursor:pointer}
.sbtns .cancel{border:1px solid #DDE3EC;background:#fff}
.sbtns .go{border:0;background:#0A7CFF;color:#fff}
.sbtns .go:disabled{opacity:.45;cursor:default}.sbtns .del{border:0;background:#FDECEA;color:#B3261E}.dmeta{font-size:13.5px;line-height:1.5;color:#4A505E;margin:0 0 12px}.allrow{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:#4A505E;margin:2px 0 10px;cursor:pointer}.allrow{justify-content:space-between;font-size:15px;font-weight:600;color:#1F2430;min-height:44px;margin:2px 0 8px}.allrow input{-webkit-appearance:none;appearance:none;position:relative;flex:none;width:51px;height:31px;margin:0;border-radius:16px;background:#E3E6EC;transition:background .2s ease;cursor:pointer;outline:none}.allrow input::after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.18),0 0 0 .5px rgba(0,0,0,.04);transition:transform .22s cubic-bezier(.3,1.3,.5,1)}.allrow input:checked{background:#34C759}.allrow span small{display:block;font-size:12.5px;font-weight:400;color:#8A8F9C;margin-top:2px;line-height:1.35}.cdrow{margin-top:4px}.allrow input:checked::after{transform:translateX(20px)}.allrow input:focus-visible{box-shadow:0 0 0 3px rgba(10,124,255,.35)}

/* Jour / Semaine / Mois */
.grid.week .ev{padding-right:34px}.grid.week .evo{width:22px;height:22px;right:6px;bottom:6px}.grid.week .ev.multi{padding-right:12px;padding-bottom:30px}
.seg{display:inline-flex;background:#F2F4F7;border-radius:999px;padding:3px;gap:2px;height:36px}
.seg button{border:0;background:none;border-radius:999px;padding:0 13px;font-size:13px;font-weight:600;color:#5B6472;cursor:pointer;white-space:nowrap}
.seg button.on{background:#fff;color:#1F2328;box-shadow:0 1px 3px rgba(31,35,40,.12)}
.todaybtn.here{color:#9AA0AC}
.grid.dayv .ph{font-family:inherit;font-size:15px;font-weight:700;gap:9px;justify-content:flex-start;border-bottom:0;margin:12px 12px 2px;padding:7px 14px 7px 7px;border-radius:999px;background:var(--pb)}
.grid.dayv .ph .pa{width:30px;height:30px;flex-basis:30px;font-size:12px}
.grid.month{display:flex;flex-direction:column;gap:0;background:#fff}
.mhead{flex:0 0 auto;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-bottom:1px solid var(--line)}
.mh{padding:8px 10px;font-size:12px;font-weight:650;color:#8B8F98;text-transform:uppercase;letter-spacing:.04em}
.mbody{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:repeat(var(--rows),minmax(0,1fr));gap:1px;background:var(--line)}
.mcell{border:0;background:#fff;text-align:left;padding:6px 6px 4px;display:flex;flex-direction:column;gap:3px;min-height:0;min-width:0;overflow:hidden;cursor:pointer}
.mcell:hover{background:#FAFBFC}
.mcell.out{background:#FBFAF8}.mcell.out .md{color:#B8BCC4}
.md{font-family:var(--skylight-serif,Literata,Georgia,serif);font-size:16px;font-weight:600;width:28px;height:28px;display:grid;place-items:center;border-radius:50%;flex:0 0 auto;font-variant-numeric:lining-nums}
.mcell.today .md{background:#F66951;color:#fff}
.mcs{display:flex;flex-direction:column;gap:3px;min-height:0;overflow:hidden}
.mc{display:block;font-size:11px;font-weight:600;line-height:1.25;color:#1F2328;background:var(--ev);border-radius:6px;padding:2px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mc i{display:none}.mc b{font-weight:500;color:#4A505E}
.mm{font-size:10.5px;font-weight:600;color:#8B8F98;padding:0 6px}
@media (max-width:899px){
  .hdr{padding:8px 12px 2px;gap:6px;flex-wrap:wrap}
  .hl{flex:1 1 100%;gap:8px;min-width:0}
  .title{flex:0 1 auto;min-width:0;font-size:19px}
  .time{font-size:16px}
  .cdt,.title{font-size:18px}
  .weather{font-size:16px;gap:4px}
  .hc{flex:1 1 100%;margin-left:0;justify-content:space-between;gap:5px;padding:2px 0 4px}
  .range{font-size:11px;padding:0 2px}
  .todaybtn{display:none}
  .add{height:32px;padding:0 10px;font-size:12px}
  .add .lbl{display:none}
  .nav{width:32px;height:32px}
  .pills{padding:4px 12px 8px;gap:6px}
  /* Téléphone : chaque pastille prend la largeur de son contenu (prénom entier, « + Ajouter »
     compris) et la rangée défile au doigt, au lieu d'écraser les prénoms. */
  .pill,.pill.ghost{flex:0 0 auto;min-width:0;height:34px;font-size:12px;gap:6px;padding:0 12px 0 5px}
  .pa{width:22px;height:22px;flex:0 0 22px;font-size:9.5px}
  .grid{grid-template-columns:repeat(2,1fr);grid-auto-rows:1fr}
  .dh{font-size:17px;padding:8px 4px 7px;margin:0 8px;gap:5px}
  .de{padding:8px 8px 12px;gap:6px}
  .ev{padding:8px 36px 8px 10px;min-height:46px;border-radius:12px}
  .evt{font-size:12px}
  .evm{font-size:10.5px}
  .evo{width:21px;height:21px;right:6px;bottom:6px;font-size:9px}
  .note{margin:0 12px 8px;font-size:12px}
  .hc{flex-wrap:wrap;row-gap:6px}
  .seg{order:-1;flex:1 1 100%;height:34px}
  .seg button{flex:1 1 0;font-size:12.5px;padding:0 6px}
  .grid.week,.grid.dayv{grid-template-columns:1fr;grid-auto-rows:auto;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:calc(96px + var(--shf-sab,env(safe-area-inset-bottom,0px)));background:#fff;gap:0}
  .grid.week,.grid.dayv{display:block}
  .grid.week .day,.grid.dayv .day{display:block;border-bottom:1px solid var(--line)}
  .grid.week .dh{justify-content:flex-start;margin:0 12px;padding:10px 2px 6px;border-bottom:0}
  .grid.week .de,.grid.dayv .de{overflow:visible;padding:2px 12px 12px}
  .grid.week .empty,.grid.dayv .empty{padding:2px 2px 4px;text-align:left}
  .grid.dayv .ph{margin:10px 12px 6px;font-size:13.5px}
  .grid.month{padding-bottom:calc(92px + var(--shf-sab,env(safe-area-inset-bottom,0px)))}
  .mh{padding:6px 0;text-align:center;font-size:10.5px}
  .mcell{align-items:center;padding:4px 2px;gap:4px}
  .md{font-size:14px;width:26px;height:26px}
  .mcs{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:3px}
  .mc{width:7px;height:7px;padding:0;border-radius:50%;font-size:0;background:var(--ac)}
  .mc b{display:none}
  .mm{display:none}

  .srow{grid-template-columns:1fr 1fr}
  .srow .slab:first-child{grid-column:1/-1}
}
`;

class SkylightCalendarCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._offset = 0;
    this._moff = 0;
    this._mode = calMode();
    this._events = {};
    this._loading = false;
    this._loaded = false;
    this._err = '';
    this._key = '';
    this._dialog = false;
    this._calCfg = null;
    this._draft = null;
    this._detail = null;
    this._edit = null;
    this._tick = null;
    this._dayKey = '';
    this._calSig = '';
    this._lastFetch = 0;
    this._refreshTimer = null;
  }

  connectedCallback() {
    this._render();
    if (!this._tick) this._tick = setInterval(() => { this._clock(); this._checkAlerts(); }, 30000);
  }

  disconnectedCallback() {
    if (this._tick) clearInterval(this._tick);
    this._tick = null;
  }

  setConfig(cfg) {
    this._cfg = cfg || {};
    this._offset = 0;
    this._moff = 0;
    this._key = '';
    this._events = {};
    this._loaded = false;
    this._dialog = false;
    this._draft = null;
    this._detail = null;
    this._edit = null;
    this._render();
    this._refresh(true);
  }

  set hass(h) {
    this._hass = h;
    if (!this._cfg) return;
    const sig = this._allCals().map((id) => {
      const st = h.states && h.states[id];
      return id + ':' + (st ? st.state + '|' + st.last_updated : '');
    }).join(';');
    if (sig !== this._calSig) {
      this._calSig = sig;
      if (!this._refreshTimer) {
        this._refreshTimer = setTimeout(() => { this._refreshTimer = null; this._refresh(true); }, 350);
      }
    }
    if (this._keyFor() !== this._key) this._refresh(true);
    else this._clock();
  }

  _profiles() { return (this._cfg && this._cfg.profiles) || []; }
  /* Plusieurs calendriers par personne : `calendars` est la source, `calendar`
     reste le premier (compatibilité avec les anciennes données). */
  _cals(p) {
    const a = p && p.calendars;
    if (Array.isArray(a) && a.length) return a.filter(Boolean);
    return p && p.calendar ? [p.calendar] : [];
  }
  _allCals() {
    const out = [];
    for (const p of this._withCal()) for (const id of this._cals(p)) if (out.indexOf(id) === -1) out.push(id);
    return out;
  }
  _withCal() { return this._profiles().filter((p) => this._cals(p).length); }
  _features(p) {
    const id = this._cals(p)[0];
    const st = this._hass && this._hass.states && this._hass.states[id];
    return st && st.attributes ? Number(st.attributes.supported_features || 0) : 0;
  }
  _creatable() { return this._withCal().filter((p) => (this._features(p) & 1) !== 0); }
  /* Jour : un jour (une colonne par personne sur tablette). Semaine : lundi → dimanche.
     Mois : la grille du mois, semaines complètes. _offset compte en jours, _moff en mois. */
  _anchor() { return addDays(startOfDay(new Date()), Number(this._offset) || 0); }
  _month1() { const t = new Date(); return new Date(t.getFullYear(), t.getMonth() + (Number(this._moff) || 0), 1); }
  _start() {
    if (this._mode === 'month') return mondayOf(this._month1());
    if (this._mode === 'day') return this._anchor();
    return mondayOf(this._anchor());
  }
  _dayCount() {
    if (this._mode === 'day') return 1;
    if (this._mode === 'week') return 7;
    const m1 = this._month1(), last = new Date(m1.getFullYear(), m1.getMonth() + 1, 0);
    return Math.round((mondayOf(last) - this._start()) / 864e5) + 7;
  }
  _days() { const n = this._dayCount(), a = this._start(); return Array.from({ length: n }, (_, i) => addDays(a, i)); }
  /* le jour « en cours » de la vue : aujourd'hui s'il y est, sinon le premier jour (le 1er du mois en vue Mois) */
  _focusDay() {
    const t = startOfDay(new Date());
    if (this._mode === 'month') { const m1 = this._month1(); return (t.getMonth() === m1.getMonth() && t.getFullYear() === m1.getFullYear()) ? t : m1; }
    const d = this._days(); return d.some((x) => sameDay(x, t)) ? t : d[0];
  }
  _step(dir) { if (this._mode === 'month') { this._moff = (Number(this._moff) || 0) + dir; this._key = ''; this._slide = dir > 0 ? 'next' : 'prev'; this._refresh(false); return; } this._shift(dir * (this._mode === 'day' ? 1 : 7)); }
  _setMode(m, day) {
    if (m === this._mode && !day) return;
    const t = startOfDay(new Date());
    const f = day || this._focusDay();
    this._mode = m;
    try { localStorage.setItem('skylight-cal-mode', m); } catch (e) { /* ignore */ }
    if (m === 'month') this._moff = monthsBetween(t, f);
    else this._offset = Math.round((startOfDay(f) - t) / 864e5);
    this._key = '';
    this._refresh(false);
  }
  _isHome() { return this._mode === 'month' ? !(Number(this._moff) || 0) : this._days().some((x) => sameDay(x, startOfDay(new Date()))); }
  _keyFor() { return this._allCals().join(',') + '|' + this._mode + '|' + dateKey(this._start()) + '|' + this._dayCount(); }

  _time() {
    const st = this._hass && this._hass.states && this._hass.states[(this._cfg && this._cfg.time_entity) || 'sensor.heure_actuelle'];
    const v = st && String(st.state || '');
    if (/^\d{1,2}:\d{2}/.test(v)) return v.slice(0, 5);
    const d = new Date();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  _weather() {
    /* même météo que les autres vues : celle de Réglages › Météo, sinon celle de la carte, sinon la première de Home Assistant */
    const states = (this._hass && this._hass.states) || {};
    let dev = '';
    try { dev = ((JSON.parse(localStorage.getItem('shf-apple-device') || '{}') || {}).set || {}).haWx || ''; } catch (e) { dev = ''; }
    let ent = (dev && states[dev] ? dev : '') || (this._cfg && this._cfg.weather_entity && states[this._cfg.weather_entity] ? this._cfg.weather_entity : '');
    if (!ent) {
      const ids = Object.keys(states).filter((id) => id.startsWith('weather.') && states[id].state && states[id].state !== 'unavailable' && states[id].state !== 'unknown');
      ent = ['weather.forecast_home', 'weather.home', 'weather.forecast_maison', 'weather.meteo', 'weather.maison'].find((x) => ids.indexOf(x) !== -1) || ids[0] || '';
    }
    const st = states[ent];
    if (!st) return '';
    const cond = String(st.state || '').replace(/^weather\./, '');
    const temp = st.attributes && st.attributes.temperature;
    const icon = WEATHER[cond] || '🌤️';
    return icon + (temp != null ? ` ${Math.round(Number(temp))}°` : '');
  }

  _face(p, size = 24) {
    const raw = String((p && p.photo) || '');
    if (raw.charAt(0) === ':') return `<span style="font-size:${Math.round(size * 0.58)}px;line-height:1">${esc(raw.slice(1))}</span>`;
    if (raw && /^(data:|https?:|\/)/.test(raw)) return `<img src="${esc(raw)}" alt="">`;
    return esc(((p && p.name) || '?').charAt(0).toUpperCase());
  }

  async _refresh(force) {
    if (!this._hass) return;
    const key = this._keyFor();
    if (!force && key === this._key) return;
    this._key = key;
    this._dayKey = dateKey(startOfDay(new Date()));
    this._lastFetch = Date.now();
    this._calSig = this._allCals().map((id) => {
      const st = this._hass.states && this._hass.states[id];
      return id + ':' + (st ? st.state + '|' + st.last_updated : '');
    }).join(';');
    const ents = this._allCals();
    if (!ents.length) {
      this._events = {};
      this._loading = false;
      this._loaded = true;
      this._err = '';
      this._render();
      return;
    }
    /* Fenêtre en mémoire : on charge large (une semaine avant, deux après) pour que changer de
       semaine s'affiche tout de suite ; la semaine demandée hors fenêtre s'affiche aussitôt (vide),
       puis se remplit. Avant, chaque flèche attendait iCloud/Google (1 à 2 s) avant d'afficher. */
    const vStart = this._start(), vEnd = addDays(vStart, this._dayCount());
    const sig = ents.join(',');
    const win = this._win;
    const covered = win && win.sig === sig && win.from <= vStart && win.to >= vEnd;
    if (covered && !force) { this._loaded = true; this._loading = false; this._render(); return; }
    if (!this._loaded) {
      this._loading = true;
    }
    this._render();
    this._err = '';
    const ticket = (this._ticket = (this._ticket || 0) + 1);
    try {
      const start = addDays(vStart, -7);
      const end = addDays(vEnd, 14);
      const qs = `?start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
      let failures = 0;
      const cfgP = this._hass.callWS({ type: 'skylight_hub_family/config' }).catch(() => null);
      const results = await Promise.all(ents.map(async (id) => {
        try {
          const arr = await this._hass.callApi('GET', 'calendars/' + id + qs);
          if (!Array.isArray(arr)) throw new Error('réponse inattendue');
          return [id, arr];
        } catch (e) {
          failures += 1;
          return [id, []];
        }
      }));
      if (ticket !== this._ticket) return; /* une autre semaine a été demandée entre-temps */
      const next = {};
      for (const [id, arr] of results) next[id] = arr;
      this._events = next;
      if (failures < ents.length) this._win = { sig, from: start, to: end, at: Date.now() };
      /* rappels gardés par l'intégration (communs avec le thème Apple) */
      const c = await cfgP;
      if (c) { this._alerts = c.cal_alerts || {}; this._cds = c.cal_countdowns || {}; }
      if (failures === ents.length) this._err = 'Impossible de charger les calendriers reliés.';
    } catch (e) {
      this._err = (e && e.message) || 'Impossible de charger les calendriers.';
      this._events = {};
    }
    this._loaded = true;
    this._loading = false;
    this._render();
    this._checkAlerts();
  }

  _shift(n) {
    this._offset = (Number(this._offset) || 0) + n;
    this._key = '';
    this._slide = n > 0 ? 'next' : 'prev';
    this._refresh(false);
  }

  _clock() {
    const clock = this.shadowRoot && this.shadowRoot.querySelector('[data-clock]');
    if (clock) clock.textContent = this._time();
    const w = this.shadowRoot && this.shadowRoot.querySelector('[data-weather]');
    if (w) w.textContent = this._weather();
    const today = dateKey(startOfDay(new Date()));
    if (this._dayKey && today !== this._dayKey) this._refresh(true);
    if (!this._dialog && !this._detail && Date.now() - (this._lastFetch || 0) > 60000) this._refresh(true);
  }

  _openDialog() {
    if (!this._creatable().length) return;
    const day = this._focusDay();
    const now = new Date();
    const same = sameDay(day, now);
    const start = new Date(day);
    if (same) {
      const mins = now.getMinutes() < 30 ? 0 : 30;
      start.setHours(now.getHours(), mins, 0, 0);
    } else {
      start.setHours(9, 0, 0, 0);
    }
    const end = new Date(start);
    end.setHours(end.getHours() + 1);
    this._dialog = true;
    this._detail = null;
    this._edit = null;
    this._draft = {
      title: '',
      date: dateKey(day),
      start: timeShort(start),
      end: timeShort(end),
      profile: this._creatable()[0].id,
      who: [this._creatable()[0].id],
      alert: '',
      loc: '',
      rep: '',
      allday: false,
      err: '',
    };
    this._render();
  }

  _closeDialog() {
    this._dialog = false;
    this._draft = null;
    this._detail = null;
    this._edit = null;
    this._render();
  }

  _readForm() {
    const root = this.shadowRoot;
    const v = (id) => (root.getElementById(id) || {}).value || '';
    const d = this._draft || {};
    return {
      title: v('evt-title'), date: v('evt-date'), start: v('evt-start'), end: v('evt-end'),
      allday: !!(root.getElementById('evt-allday') || {}).checked,
      alert: v('evt-alert'),
      cd: !!(root.getElementById('evt-cd') || {}).checked,
      loc: v('evt-loc').trim(),
      rep: v('evt-rep'),
      who: (d.who || []).slice(), profile: d.profile, err: '',
    };
  }

  /* Dates du formulaire → { s, e, sIso, eIso } ou un message d'erreur. */
  _slotOf(f) {
    if (!f.title.trim()) return 'Donne un titre à l’événement.';
    if (!f.date) return 'Renseigne la date.';
    if (f.allday) {
      const d0 = parseWhen(f.date);
      if (!d0) return 'Date invalide.';
      return { s: d0, e: addDays(d0, 1), sIso: f.date, eIso: dateKey(addDays(d0, 1)) };
    }
    if (!f.start || !f.end) return 'Renseigne les heures.';
    const s = new Date(`${f.date}T${f.start}:00`);
    let e = new Date(`${f.date}T${f.end}:00`);
    /* une fin plus tôt que le début : l'événement finit le lendemain (23 h → 0 h) */
    if (s.getTime() && e.getTime() && e <= s && f.end < f.start) e = addDays(e, 1);
    if (!(s.getTime() && e.getTime()) || e <= s) return 'L’heure de fin doit être après le début.';
    return { s, e, sIso: s.toISOString(), eIso: e.toISOString() };
  }

  async _createOn(prof, title, slot, allday, extra = {}) {
    /* `calendar/event/create` (et non le service create_event) : c'est la
       seule voie qui accepte une répétition. */
    const event = { summary: title, dtstart: slot.sIso, dtend: slot.eIso };
    if (extra.loc) event.location = extra.loc;
    if (extra.rep) event.rrule = extra.rep;
    await this._hass.callWS({ type: 'calendar/event/create', entity_id: this._cals(prof)[0], event });
  }

  /* cd : compte à rebours (undefined = inchangé). Même clé et même stockage que le style Apple. */
  async _setAlert(key, minutes, cd) {
    const msg = { type: 'skylight_hub_family/cal_alert', key, minutes: minutes === '' || minutes == null ? null : Number(minutes) };
    if (cd !== undefined) {
      msg.countdown = !!cd;
      this._cds = this._cds || {};
      if (cd) this._cds[key] = true; else delete this._cds[key];
    }
    await this._hass.callWS(msg);
    this._alerts = this._alerts || {};
    if (minutes === '' || minutes == null) delete this._alerts[key]; else this._alerts[key] = Number(minutes);
  }

  async _create() {
    const root = this.shadowRoot;
    if (!root) return;
    if (this._edit) { await this._saveEdit(); return; }
    const f = this._readForm();
    this._draft = f;
    const slot = this._slotOf(f);
    if (typeof slot === 'string') { f.err = slot; this._render(); return; }
    const profs = this._creatable().filter((p) => f.who.includes(p.id));
    if (!profs.length) { f.err = 'Choisis au moins une personne.'; this._render(); return; }
    const title = f.title.trim();
    try {
      for (const p of profs) await this._createOn(p, title, slot, f.allday, f);
      if (f.alert !== '' || f.cd) await this._setAlert(alertKey(title, slot.s, f.allday, f.rep || ''), f.alert, f.cd ? true : undefined);
      this._dialog = false;
      this._draft = null;
      this._key = '';
      await this._refresh(true);
    } catch (err) {
      f.err = (err && err.message) || 'Création impossible sur ce calendrier.';
      this._render();
    }
  }

  _target(copy, item, op) {
    const p = { type: 'skylight_hub_family/cal_event', op, entity_id: copy.entity || copy.prof.calendar, uid: copy.ev.uid || '' };
    if (!copy.ev.uid) {
      /* HA n'expose pas l'uid des événements CalDAV : l'API retrouve
         l'événement par son titre + son début. */
      p.match_summary = copy.ev.summary || '';
      p.match_start = item.allDay ? dateKey(item.s) : dateKey(item.s) + 'T' + timeShort(item.s) + ':00';
    }
    return p;
  }

  async _saveEdit() {
    const root = this.shadowRoot;
    if (!root || !this._edit) return;
    const item = this._edit.item;
    const f = this._readForm();
    this._draft = f;
    const slot = this._slotOf(f);
    if (typeof slot === 'string') { f.err = slot; this._render(); return; }
    if (!f.who.length) { f.err = 'Choisis au moins une personne.'; this._render(); return; }
    const title = f.title.trim();
    const one = !!(item.ev.rrule && this._edit.scope === 'one');
    const rid = item.allDay ? dateKey(item.s) : dateKey(item.s) + 'T' + timeShort(item.s) + ':00';
    const copies = item.copies && item.copies.length ? item.copies : [{ ev: item.ev, prof: item.prof, entity: item.entity }];
    try {
      const kept = new Set();
      for (const c of copies) {
        if (f.who.includes(c.prof.id)) {
          kept.add(c.prof.id);
          const payload = Object.assign(this._target(c, item, 'update'), { summary: title, start: slot.sIso, end: slot.eIso, allday: f.allday, location: f.loc || '' });
          if (one) payload.recurrence_id = rid;
          else if (f.rep !== repOf(item.ev.rrule)) payload.rrule = f.rep || '';
          await this._hass.callWS(payload);
        } else {
          const payload = this._target(c, item, 'delete');
          if (one || (c.ev.rrule && this._edit.scope === 'one')) payload.recurrence_id = rid;
          await this._hass.callWS(payload);
        }
      }
      /* participants ajoutés : une copie dans leur calendrier */
      for (const p of this._creatable().filter((x) => f.who.includes(x.id) && !kept.has(x.id))) {
        await this._createOn(p, title, slot, f.allday, { loc: f.loc, rep: one ? '' : f.rep });
      }
      const old = this._alertOf(item);
      const key = alertKey(title, slot.s, f.allday, one ? '' : (item.ev.rrule || ''));
      const oldCd = this._cdOf(item);
      if (old && old.key !== key) await this._setAlert(old.key, null);
      if (oldCd && oldCd !== key) await this._setAlert(oldCd, null, false);
      if ((old ? String(old.m) : '') !== f.alert || (old && old.key !== key) || !!oldCd !== f.cd || (oldCd && oldCd !== key)) await this._setAlert(key, f.alert, f.cd);
      this._dialog = false;
      this._draft = null;
      this._edit = null;
      this._detail = null;
      this._key = '';
      await this._refresh(true);
    } catch (err) {
      f.err = (err && err.message) || 'Modification impossible sur ce calendrier.';
      this._render();
    }
  }

  _dayEvents(day) {
    /* Rendez-vous à plusieurs : une copie dans le calendrier de chaque
       participant. Des copies identiques (même titre, mêmes heures) chez
       plusieurs personnes ne font qu'UN rendez-vous, avec tous ses visages. */
    const groups = new Map();
    for (const p of this._withCal()) {
      for (const entity of this._cals(p)) {
        for (const ev of this._events[entity] || []) {
          const allDay = isAllDayRaw(ev.start);
          const s = parseWhen(whenRaw(ev.start));
          const e = parseWhen(whenRaw(ev.end)) || (s ? addDays(s, 1) : null);
          if (!s) continue;
          const visible = allDay ? (s <= day && (!e || day < e)) : sameDay(s, day);
          if (!visible) continue;
          const key = [String(ev.summary || '').trim().toLowerCase(), s.getTime(), e ? e.getTime() : 0, allDay ? 1 : 0].join('|');
          let g = groups.get(key);
          if (!g) { g = { ev, prof: p, entity, allDay, s, e, copies: [], profs: [] }; groups.set(key, g); }
          g.copies.push({ ev, prof: p, entity });
          if (!g.profs.includes(p)) g.profs.push(p);
        }
      }
    }
    const out = [...groups.values()];
    out.sort((a, b) => {
      if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
      return (a.s ? a.s.getTime() : 0) - (b.s ? b.s.getTime() : 0);
    });
    return out;
  }

  _cdOf(item) {
    const c = this._cds || {};
    const k1 = alertKey(item.ev.summary, item.s, item.allDay, item.ev.rrule || '');
    const k2 = alertKey(item.ev.summary, item.s, item.allDay, '');
    return c[k1] ? k1 : (c[k2] ? k2 : '');
  }

  _alertOf(item) {
    const a = this._alerts || {};
    const k1 = alertKey(item.ev.summary, item.s, item.allDay, item.ev.rrule || '');
    const k2 = alertKey(item.ev.summary, item.s, item.allDay, '');
    if (a[k1] != null) return { key: k1, m: a[k1] };
    if (a[k2] != null) return { key: k2, m: a[k2] };
    return null;
  }

  _eventHtml(item, idx) {
    const { ev, prof, allDay, s, e } = item;
    const profs = item.profs && item.profs.length ? item.profs : [prof];
    const when = allDay ? 'Toute la journée' : `${timeShort(s)} – ${timeShort(e || s)}`;
    const al = this._alertOf(item);
    const multi = profs.length > 1;
    const bg = multi
      ? `background:linear-gradient(135deg,${profs.slice(0, 3).map((p) => esc(p.pastel || '#EAF1FC')).join(',')})`
      : '';
    const faces = profs.slice(0, 3).map((p) => `<span class="evo" style="--ac:${esc(p.accent || p.color || '#7A8596')}">${this._face(p, 24)}</span>`).join('');
    return `<article class="ev${multi ? ' multi' : ''}" data-ev="${idx}" role="button" tabindex="0" style="--ev:${esc(prof.pastel || '#EAF1FC')};--ac:${esc(prof.accent || prof.color || '#7A8596')};${bg}" aria-label="${esc((ev.summary || 'Sans titre') + ', ' + when + ', ' + profs.map((p) => p.name).join(', '))}">
      <div class="evt">${esc(ev.summary || 'Sans titre')}</div>
      <div class="evm">${esc(when)}${al ? '<span class="evb" aria-label="Rappel">🔔</span>' : ''}</div>
      ${multi ? `<span class="evos">${faces}</span>` : faces.replace('class="evo" style', 'class="evo" data-one style')}
    </article>`;
  }

  _render() {
    if (!this._cfg) return;
    const root = this.shadowRoot;
    if (!root) return;
    /* le nom de la famille en titre, comme sur toutes les vues (16 déc. 2026) ; sans nom, la date */
    const famRaw = String(window.__shfFamily || '').trim();
    const fam = famRaw === 'Ma famille' ? '' : famRaw;
    const dShort = (() => { const s0 = new Date().toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }); return s0.charAt(0).toUpperCase() + s0.slice(1); })();
    const title = fam || dShort;
    const days = this._days();
    const today = startOfDay(new Date());
    const withCal = this._withCal();
    const mode = this._mode;
    const range = (() => {
      if (mode === 'month') { const m1 = this._month1(); const t = FR_MONTHS_LONG[m1.getMonth()]; return t.charAt(0).toUpperCase() + t.slice(1) + ' ' + m1.getFullYear(); }
      if (mode === 'day') { const d = days[0]; return `${FR_DAYS_LONG[d.getDay()]} ${d.getDate()} ${FR_MONTHS_LONG[d.getMonth()]}`; }
      const a = days[0];
      const b = days[days.length - 1];
      return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} ${FR_MONTHS[b.getMonth()]}` : `${a.getDate()} ${FR_MONTHS[a.getMonth()]} – ${b.getDate()} ${FR_MONTHS[b.getMonth()]}`;
    })();
    const pills = this._profiles().map((p) => {
      const style = `--pb:${esc(p.pastel || '#F1F3F6')};--pc:${esc(p.pastel || '#E3E7EE')};--ac:${esc(p.accent || p.color || '#7A8596')}`;
      if (this._cals(p).length) {
        return `<div class="pill" style="${style}"><span class="pa">${this._face(p, 26)}</span><span class="pn">${esc(p.name || '')}</span></div>`;
      }
      /* Sans calendrier : c'est une action, pas un état. Un tap ouvre la
         configuration des calendriers sur cette personne. */
      return `<button class="pill ghost" type="button" data-addcal="${esc(p.id)}" style="${style}" aria-label="Ajouter un calendrier à ${esc(p.name || '')}">
        <span class="pa">${this._face(p, 26)}</span><span class="pn">${esc(p.name || '')}</span><span class="plus">+</span><span class="addlbl">Ajouter</span></button>`;
    }).join('');
    const note = this._err
      ? `<div class="note err">${esc(this._err)}</div>`
      : (withCal.length ? '' : `<div class="note">Aucun calendrier relié à un profil.<button data-profiles type="button">Ouvrir Profils</button></div>`);
    this._evIndex = [];
    const evList = (items, empty) => (this._loading ? '<div class="loading">Chargement…</div>' : (items.length ? items.map((it) => { const idx = this._evIndex.push(it) - 1; return this._eventHtml(it, idx); }).join('') : `<div class="empty">${empty}</div>`));
    let gridHtml = '';
    if (mode === 'month') {
      const m = this._month1().getMonth();
      const head = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((x) => `<div class="mh">${x}</div>`).join('');
      const cells = days.map((d) => {
        const items = this._loading ? [] : this._dayEvents(d);
        const chips = items.slice(0, 3).map((it) => `<span class="mc" style="--ev:${esc(it.prof.pastel || '#EAF1FC')};--ac:${esc(it.prof.accent || it.prof.color || '#7A8596')}"><i></i><b>${esc(it.allDay ? '' : timeShort(it.s) + ' ')}</b>${esc(it.ev.summary || 'Sans titre')}</span>`).join('');
        const more = items.length > 3 ? `<span class="mm">+ ${items.length - 3} autre${items.length - 3 > 1 ? 's' : ''}</span>` : '';
        const label = `${FR_DAYS_LONG[d.getDay()]} ${d.getDate()} ${FR_MONTHS_LONG[d.getMonth()]}, ${items.length ? items.length + ' rendez-vous' : 'aucun rendez-vous'}`;
        return `<button type="button" class="mcell${d.getMonth() !== m ? ' out' : ''}${sameDay(d, today) ? ' today' : ''}" data-mday="${dateKey(d)}" aria-label="${esc(label)}"><span class="md">${d.getDate()}</span><span class="mcs">${chips}${more}</span></button>`;
      }).join('');
      gridHtml = `<div class="grid month" style="--rows:${days.length / 7}"><div class="mhead">${head}</div><div class="mbody">${cells}</div></div>`;
    } else if (mode === 'day') {
      const d = days[0];
      const items = this._dayEvents(d);
      const cols = withCal.length > 1 ? withCal : null;
      const colHtml = cols
        ? cols.map((p) => `<section class="day pcol" style="--pb:${esc(p.pastel || '#F1F3F6')};--ac:${esc(p.accent || p.color || '#7A8596')}">
            <div class="dh ph"><span class="pa">${this._face(p, 26)}</span><span class="pn">${esc(p.name || '')}</span></div>
            <div class="de">${evList(items.filter((it) => it.profs.includes(p)), 'Rien de prévu')}</div></section>`).join('')
        : `<section class="day${sameDay(d, today) ? ' today' : ''}"><div class="dh"><span class="dn">${dayShort(d)}</span><span class="dd">${d.getDate()}</span></div><div class="de">${evList(items, 'Aucun événement')}</div></section>`;
      gridHtml = `<div class="grid dayv" style="--cols:${cols ? cols.length : 1}">${colHtml}</div>`;
    } else {
      gridHtml = `<div class="grid week" style="--cols:${days.length}">${days.map((d) => `<section class="day${sameDay(d, today) ? ' today' : ''}" data-dkey="${dateKey(d)}">
        <div class="dh"><span class="dn">${dayShort(d)}</span><span class="dd">${d.getDate()}</span></div>
        <div class="de">${evList(this._dayEvents(d), 'Aucun événement')}</div>
      </section>`).join('')}</div>`;
    }
    const seg = `<div class="seg" role="tablist" aria-label="Affichage">${CAL_MODES.map(([v, l]) => `<button type="button" role="tab" data-mode="${v}" aria-selected="${v === mode}"${v === mode ? ' class="on"' : ''}>${l}</button>`).join('')}</div>`;

    /* chaque rafraîchissement redessine la page : on garde la position de défilement de la même vue */
    const og = root.querySelector('.grid');
    const keepTop = og && this._gridKey === this._keyFor() ? og.scrollTop : null;
    this._gridKey = this._keyFor();
    const sheet = this._dialog ? this._dialogHtml(this._creatable()) : (this._detail ? this._detailHtml() : '');
    const cfgSheet = this._calCfg ? this._calCfgHtml() : '';
    root.innerHTML = `<style>${CSS}</style>
      <div class="app">
        <div class="hdr">
          <div class="hl"><h1 class="title">${esc(title)}</h1>${fam ? `<span class="cdt">${esc(dShort)}</span>` : ''}<span class="time" data-clock>${esc(this._time())}</span><span class="weather" data-weather>${esc(this._weather())}</span></div>
          <div class="hc">
            ${seg}
            <button class="nav" data-prev type="button" aria-label="Précédent"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
            <span class="range">${esc(range)}</span>
            <button class="nav" data-next type="button" aria-label="Suivant"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
            <button class="todaybtn${this._isHome() ? ' here' : ''}" data-today type="button">Aujourd’hui</button>
            ${this._creatable().length ? `<button class="add" data-add type="button"><span style="font-size:16px;line-height:1">+</span><span class="lbl">Ajouter</span></button>` : ''}
          </div>
        </div>
        ${pills ? `<div class="pills">${pills}</div>` : ''}
        ${note}
        ${gridHtml}
      </div>
      ${sheet}${cfgSheet}`;
    /* pas la place pour le nom : il s'efface et la date redevient le titre (même règle que les autres vues) */
    if (fam) {
      const hl = root.querySelector('.hl'); const tEl = root.querySelector('.hl .title'); const cd = root.querySelector('.hl .cdt');
      if (hl && hl.offsetWidth && (hl.scrollWidth > hl.clientWidth + 1 || tEl.scrollWidth > tEl.clientWidth + 1)) { tEl.textContent = dShort; if (cd) cd.remove(); }
    }
    this._bind();
    const ng = root.querySelector('.grid');
    if (ng && keepTop) ng.scrollTop = keepTop;
  }

  _openConfig(profileId) {
    const profs = this._profiles();
    const assign = {};
    const before = {};
    for (const p of profs) {
      assign[p.id] = this._cals(p).slice();
      before[p.id] = assign[p.id].join(',');
    }
    this._calCfg = { profile: profileId || (profs[0] && profs[0].id) || '', assign, before, err: '' };
    this._dialog = false;
    this._detail = null;
    this._render();
  }

  _allCalendars() {
    const st = (this._hass && this._hass.states) || {};
    return Object.values(st)
      .filter((x) => x.entity_id && x.entity_id.indexOf('calendar.') === 0 && x.state !== 'unavailable')
      .map((x) => ({ id: x.entity_id, name: (x.attributes && x.attributes.friendly_name) || x.entity_id }))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  _calCfgHtml() {
    const c = this._calCfg;
    const profs = this._profiles();
    const rows = this._allCalendars().map((cal) => {
      const chips = profs.map((p) => {
        const on = (c.assign[p.id] || []).indexOf(cal.id) !== -1;
        return `<button class="cfgchip${on ? ' on' : ''}" type="button" data-cfg-chip="${esc(cal.id)}:${esc(p.id)}"><span class="pa">${this._face(p, 18)}</span>${esc(p.name || '')}</button>`;
      }).join('');
      return `<div class="cfgrow"><div class="cfgnm">${esc(cal.name)}</div><div class="cfgchips">${chips}</div></div>`;
    }).join('');
    return `<div class="mask"><div class="cfgbox">
      <h3>Calendriers</h3>
      <p class="cfgsub">Choisis ce que chaque personne voit. Un calendrier peut être sur plusieurs personnes.</p>
      ${c.err ? `<div class="cfgerr">${esc(c.err)}</div>` : ''}
      <div class="cfglist">${rows || '<div class="cfgempty">Aucun calendrier dans Home Assistant.</div>'}</div>
      <div class="cfgfoot"><button class="cfgbtn ghost" type="button" data-cfg-close>Annuler</button><span style="flex:1"></span><button class="cfgbtn" type="button" data-cfg-save>Enregistrer</button></div>
    </div></div>`;
  }

  async _saveCalCfg() {
    const c = this._calCfg;
    if (!c) return;
    const changed = this._profiles().filter((p) => (c.assign[p.id] || []).join(',') !== c.before[p.id]);
    try {
      for (const p of changed) {
        await this._hass.callWS({ type: 'skylight_hub_family/calendars', profile: p.id, calendars: c.assign[p.id] || [] });
      }
      this._calCfg = null;
      this._key = '';
      this._calSig = '';
      await this._refresh(true);
    } catch (e) {
      c.err = (e && e.message) || 'Enregistrement impossible.';
      this._render();
    }
  }

  _dialogHtml(withCal) {
    const d = this._draft || {};
    const edit = !!this._edit;
    const who = d.who || [];
    const profs = withCal.map((p) => `<button type="button" class="${who.includes(p.id) ? 'on' : ''}" data-who="${esc(p.id)}" aria-pressed="${who.includes(p.id)}">${esc(p.name || '')}</button>`).join('');
    const opts = (d.allday ? AL_AD : AL_T).map(([v, l]) => `<option value="${v}"${String(d.alert || '') === v ? ' selected' : ''}>${esc(l)}</option>`).join('');
    return `<div class="scrim" data-close></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-label="${edit ? 'Modifier l’événement' : 'Nouvel événement'}">
        <h2 class="stitle">${edit ? 'Modifier l’événement' : 'Nouvel événement'}</h2>
        <label class="slab">Titre<input id="evt-title" maxlength="80" placeholder="Rendez-vous, école…" value="${esc(d.title || '')}"></label>
        <div class="srow">
          <label class="slab">Date<input id="evt-date" type="date" value="${esc(d.date || '')}"></label>
          <label class="slab">Début<input id="evt-start" type="time" value="${esc(d.start || '')}"></label>
          <label class="slab">Fin<input id="evt-end" type="time" value="${esc(d.end || '')}"></label>
        </div>
        <label class="allrow"><span>Toute la journée</span><input type="checkbox" role="switch" id="evt-allday"${d.allday ? ' checked' : ''}></label>
        ${edit && this._edit.item.ev.rrule ? `<label class="slab">Appliquer à</label>
          <div class="calpick scopepick">
            <button type="button" class="${(this._edit.scope || 'one') === 'one' ? 'on' : ''}" data-scope="one">Cette occurrence</button>
            <button type="button" class="${this._edit.scope === 'all' ? 'on' : ''}" data-scope="all">Toute la série</button>
          </div>` : ''}
        <label class="slab">Lieu<input id="evt-loc" maxlength="120" placeholder="Facultatif" value="${esc(d.loc || '')}"></label>
        <label class="slab">Pour qui</label><div class="calpick">${profs}</div>
        <div class="srow">
          <label class="slab">Répétition<select id="evt-rep"${edit && this._edit.item.ev.rrule && (this._edit.scope || 'one') === 'one' ? ' disabled' : ''}>${(REP.some(([v]) => v === (d.rep || '')) ? REP : REP.concat([[d.rep, 'Personnalisée']])).map(([v, l]) => `<option value="${esc(v)}"${(d.rep || '') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          <label class="slab">Rappel<select id="evt-alert">${opts}</select></label>
        </div>
        <label class="allrow cdrow"><span>Compter les jours<small>Jusqu’au jour J, à l’Accueil et en veille.</small></span><input type="checkbox" role="switch" id="evt-cd"${d.cd ? ' checked' : ''}></label>
        ${d.err ? `<div class="serr">${esc(d.err)}</div>` : ''}
        <p class="sfine">${edit ? 'La modification est écrite dans le calendrier de chaque participant.' : 'Avec plusieurs personnes, l’événement est ajouté dans le calendrier de chacune.'}</p>
        <div class="sbtns"><button class="cancel" type="button" data-close>Annuler</button><button class="go" type="button" data-create>${edit ? 'Enregistrer' : 'Créer'}</button></div>
      </div>`;
  }

  _openDetail(idx) {
    const item = this._evIndex && this._evIndex[idx];
    if (!item) return;
    this._dialog = false;
    this._draft = null;
    this._edit = null;
    this._detail = { item, confirm: false, err: '' };
    this._render();
  }

  _openEdit() {
    const d = this._detail;
    if (!d || !d.item) return;
    const { ev, prof, allDay, s, e } = d.item;
    /* Par défaut on modifie UNE occurrence (moins destructif) ; le sélecteur
       permet d'appliquer à toute la série. */
    this._edit = { item: d.item, scope: 'one' };
    this._detail = null;
    this._dialog = true;
    this._draft = {
      title: ev.summary || '',
      date: dateKey(s),
      start: timeShort(s),
      end: timeShort(e || s),
      profile: prof.id,
      who: (d.item.profs && d.item.profs.length ? d.item.profs : [prof]).map((p) => p.id),
      alert: (() => { const a = this._alertOf(d.item); return a ? String(a.m) : ''; })(),
      cd: !!this._cdOf(d.item),
      loc: ev.location || '',
      rep: repOf(ev.rrule),
      allday: allDay,
      err: '',
    };
    this._render();
  }

  _detailHtml() {
    const d = this._detail;
    if (!d || !d.item) return '';
    const { ev, prof, allDay, s, e } = d.item;
    const when = allDay ? 'Toute la journée' : `${timeShort(s)} – ${timeShort(e || s)}`;
    const loc = ev.location ? `<br>${esc(ev.location)}` : '';
    return `<div class="scrim" data-close></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-label="Événement">
        <h2 class="stitle">${esc(ev.summary || 'Sans titre')}</h2>
        <div class="dmeta">${esc(when)}<br>${esc((d.item.profs && d.item.profs.length ? d.item.profs : [prof]).map((p) => p.name || '').join(', '))}${loc}${(() => { const a = this._alertOf(d.item); return a ? '<br>🔔 ' + esc(alertText(a.m, allDay)) : ''; })()}</div>
        ${d.err ? `<div class="serr">${esc(d.err)}</div>` : ''}
        ${ev.rrule ? '<p class="sfine">Événement récurrent : la modification porte sur toute la série ; la suppression peut ne viser qu’une occurrence.</p>' : ''}
        ${d.confirm ? `<p class="sfine">${ev.rrule ? 'Supprimer seulement cette occurrence, ou toute la série ?' : 'Supprimer cet événement ?'}</p>` : ''}
        <div class="sbtns">${d.confirm
          ? (ev.rrule
            ? '<button class="cancel" data-close type="button">Annuler</button><button class="del" data-del-one type="button">Cette occurrence</button><button class="del" data-del-all type="button">Toute la série</button>'
            : '<button class="cancel" data-close type="button">Annuler</button><button class="del" data-del-all type="button">Confirmer</button>')
          : '<button class="cancel" data-close type="button">Fermer</button><button class="cancel" data-edit-event type="button">Modifier</button><button class="del" data-del type="button">Supprimer</button>'}</div>
      </div>`;
  }

  async _deleteDetail(scope) {
    const d = this._detail;
    if (!d || !d.item) return;
    const item = d.item;
    const copies = item.copies && item.copies.length ? item.copies : [{ ev: item.ev, prof: item.prof, entity: item.entity }];
    const rid = item.allDay ? dateKey(item.s) : dateKey(item.s) + 'T' + timeShort(item.s) + ':00';
    try {
      for (const c of copies) {
        const payload = this._target(c, item, 'delete');
        /* `scope === 'one'` : l'API exclut cette date de la série (EXDATE)
           au lieu de supprimer l'événement entier. */
        if (scope === 'one' && c.ev.rrule) payload.recurrence_id = rid;
        else if (c.ev.recurrence_id && !c.ev.rrule) payload.recurrence_id = c.ev.recurrence_id;
        await this._hass.callWS(payload);
      }
      const old = this._alertOf(item);
      if (old && scope !== 'one') await this._setAlert(old.key, null);
      this._detail = null;
      this._key = '';
      await this._refresh(true);
    } catch (err) {
      d.err = (err && err.message) || 'Suppression impossible sur ce calendrier.';
      this._render();
    }
  }

  /* Rappels : bannière quand l'app est ouverte (Home Assistant ne les gère pas). */
  _checkAlerts() {
    if (!this._alerts || !Object.keys(this._alerts).length) return;
    const now = Date.now();
    let seen = {};
    try { seen = JSON.parse(localStorage.getItem('shf-alx') || '{}') || {}; } catch (e) { seen = {}; }
    const today = startOfDay(new Date());
    const fresh = [];
    for (const day of [today, addDays(today, 1), addDays(today, 2), addDays(today, 3)]) {
      for (const it of this._dayEvents(day)) {
        const a = this._alertOf(it);
        if (!a) continue;
        const at = it.s.getTime() - a.m * 60000;
        const k = a.key + '@' + it.s.getTime();
        if (at <= now && at > now - 10 * 60000 && !seen[k]) { seen[k] = now; fresh.push(it); }
      }
    }
    Object.keys(seen).forEach((k) => { if (seen[k] < now - 4 * 864e5) delete seen[k]; });
    try { localStorage.setItem('shf-alx', JSON.stringify(seen)); } catch (e) { /* ignore */ }
    if (!fresh.length) return;
    const bar = alertBar();
    chime();
    fresh.forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'alert');
      b.style.setProperty('--ac', (it.prof && (it.prof.accent || it.prof.color)) || '#0A7CFF');
      const when = it.allDay ? 'Aujourd’hui' : `${timeShort(it.s)} – ${timeShort(it.e || it.s)}`;
      b.innerHTML = `<span aria-hidden="true">🔔</span><span><b>${esc(it.ev.summary || 'Sans titre')}</b><small>${esc(when)} · ${esc(it.profs.map((p) => p.name).join(', '))}</small></span>`;
      b.addEventListener('click', () => b.remove());
      bar.prepend(b);
      setTimeout(() => b.remove(), 15 * 60000);
    });
  }

  /* Semaine sur téléphone : les jours sont les uns sous les autres, on amène aujourd'hui en haut. */
  _scrollToday(force) {
    const root = this.shadowRoot;
    const g = root && root.querySelector('.grid.week');
    if (!g || g.scrollHeight <= g.clientHeight + 2) return;
    const k = this._keyFor();
    if (!force && this._scrolled === k) return;
    this._scrolled = k;
    const t = g.querySelector('.day.today');
    if (t) g.scrollTop = t.offsetTop - g.offsetTop;
  }

  _bind() {
    const root = this.shadowRoot;
    if (!root) return;
    const on = (sel, ev, fn) => root.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, fn));
    on('[data-prev]', 'click', () => this._step(-1));
    on('[data-next]', 'click', () => this._step(1));
    on('[data-today]', 'click', () => {
      if (this._mode === 'month') { const o = Number(this._moff) || 0; if (!o) return; this._moff = 0; this._slide = o > 0 ? 'prev' : 'next'; }
      else { const o = Number(this._offset) || 0; if (this._isHome() && (this._mode !== 'day' || !o)) { this._scrollToday(true); return; } this._offset = 0; this._slide = o > 0 ? 'prev' : 'next'; }
      this._key = ''; this._refresh(false);
    });
    on('[data-mode]', 'click', (e) => this._setMode(e.currentTarget.getAttribute('data-mode')));
    on('[data-mday]', 'click', (e) => { const [y, mo, da] = e.currentTarget.getAttribute('data-mday').split('-').map(Number); this._setMode('day', new Date(y, mo - 1, da)); });
    /* glisser le doigt sur le calendrier : semaine (ou jours) suivante / précédente */
    const grid = root.querySelector('.grid');
    if (grid && !grid._sw) {
      grid._sw = 1;
      let x0 = 0, y0 = 0, t0 = 0, on2 = false;
      grid.addEventListener('touchstart', (e) => { if (e.touches.length !== 1) { on2 = false; return; } on2 = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); }, { passive: true });
      grid.addEventListener('touchend', (e) => {
        if (!on2) return; on2 = false;
        const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4 || Date.now() - t0 > 800) return;
        this._step(dx < 0 ? 1 : -1);
      }, { passive: true });
      grid.addEventListener('touchcancel', () => { on2 = false; }, { passive: true });
      if (this._slide) { grid.classList.add('sl-' + this._slide); this._slide = ''; }
    }
    if (!this._loading) this._scrollToday(false);
    on('[data-add]', 'click', () => this._openDialog());
    on('[data-close]', 'click', () => this._closeDialog());
    on('[data-create]', 'click', () => this._create());
    on('[data-ev]', 'click', (e) => this._openDetail(Number(e.currentTarget.getAttribute('data-ev'))));
    on('[data-edit-event]', 'click', () => this._openEdit());
    on('[data-scope]', 'click', (e) => {
      if (!this._edit) return;
      this._edit.scope = e.currentTarget.getAttribute('data-scope');
      { const r = root.getElementById('evt-rep'); if (r) r.disabled = this._edit.scope === 'one' && !!this._edit.item.ev.rrule; }
      root.querySelectorAll('[data-scope]').forEach((b) => {
        b.classList.toggle('on', b.getAttribute('data-scope') === this._edit.scope);
      });
    });
    on('[data-del]', 'click', () => {
      if (!this._detail) return;
      if (!this._detail.confirm) { this._detail.confirm = true; this._render(); return; }
      this._deleteDetail('all');
    });
    on('[data-del-one]', 'click', () => this._deleteDetail('one'));
    on('[data-del-all]', 'click', () => this._deleteDetail('all'));
    const allday = root.getElementById('evt-allday');
    if (allday) {
      const sync = () => root.querySelectorAll('#evt-start,#evt-end').forEach((el) => {
        el.disabled = allday.checked;
        el.style.opacity = allday.checked ? '.4' : '1';
      });
      allday.addEventListener('change', sync);
      /* les choix de rappel ne sont pas les mêmes pour une journée entière */
      allday.addEventListener('change', () => {
        const sel = root.getElementById('evt-alert');
        if (!sel) return;
        sel.innerHTML = (allday.checked ? AL_AD : AL_T).map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('');
      });
      sync();
    }
    on('[data-addcal]', 'click', (e) => {
      const id = e.currentTarget.getAttribute('data-addcal');
      const prof = this._profiles().find((x) => x.id === id);
      this.dispatchEvent(new CustomEvent('skylight-calendar-config', {
        detail: { profile: id, name: (prof && prof.name) || '' },
        bubbles: true,
        composed: true,
      }));
    });
    on('[data-cfg-chip]', 'click', (e) => {
      const [cid, pid] = e.currentTarget.getAttribute('data-cfg-chip').split(':');
      const a = this._calCfg && this._calCfg.assign;
      if (!a || !a[pid]) return;
      const i = a[pid].indexOf(cid);
      if (i === -1) a[pid].push(cid); else a[pid].splice(i, 1);
      this._render();
    });
    on('[data-cfg-save]', 'click', () => this._saveCalCfg());
    on('[data-cfg-close]', 'click', () => { this._calCfg = null; this._render(); });
    on('[data-profiles]', 'click', () => {
      try { window.dispatchEvent(new CustomEvent('skylight-navigate', { detail: { view: 'profils' } })); } catch (e) { /* ignore */ }
    });
    on('[data-who]', 'click', (e) => {
      const id = e.currentTarget.getAttribute('data-who');
      if (!this._draft) return;
      const w = this._draft.who = this._draft.who || [];
      const i = w.indexOf(id);
      if (i === -1) w.push(id); else w.splice(i, 1);
      e.currentTarget.classList.toggle('on', i === -1);
      e.currentTarget.setAttribute('aria-pressed', String(i === -1));
    });
  }
}

if (!customElements.get('skylight-hub-calendar-card')) {
  customElements.define('skylight-hub-calendar-card', SkylightCalendarCard);
}
