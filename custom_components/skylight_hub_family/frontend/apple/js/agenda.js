/* ===== Agenda complet : répétition, journée entière, rappels =====
   Chargé AVANT app.js : uniquement des fonctions (S, U, sod, ad… sont lus à l'appel).
   Modèle d'évènement : {id,t,pl,who,s,f, ad?, rr?, ex?, al?, cd?}
   - ad : journée entière ; s = début du 1er jour, f = début du jour qui suit le dernier (exclusif).
   - rr : répétition {u:'d'|'w'|'m'|'y', n, days?:[0..6 lun→dim], until?: début du dernier jour possible}.
   - ex : jours (début de jour) retirés de la série (« cet évènement uniquement »).
   - al : alerte, en minutes avant le début (journée entière : -540 = le jour même à 9 h, 900 = la veille à 9 h…).
   Une occurrence a l'id "base@jour" ; evGet() la reconstruit. */
const DAY=864e5,wdOf=t=>(new Date(t).getDay()+6)%7;
const atTod=(d,t)=>{const x=new Date(t),y=new Date(d);y.setHours(x.getHours(),x.getMinutes(),0,0);return y.getTime()};
function occE(e,d){const r=e.rr,s0=sod(e.s);if(d<s0||(r.until!=null&&d>r.until)||(e.ex&&e.ex.includes(d)))return false;const n=Math.max(1,r.n||1),a=new Date(s0),b=new Date(d);
if(r.u==='d')return Math.round((d-s0)/DAY)%n===0;
if(r.u==='w'){const ds=r.days&&r.days.length?r.days:[wdOf(s0)];return ds.includes(wdOf(d))&&Math.round((mon(d)-mon(s0))/6048e5)%n===0}
if(r.u==='m')return b.getDate()===a.getDate()&&((b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth())%n===0;
if(r.u==='y')return b.getDate()===a.getDate()&&b.getMonth()===a.getMonth()&&(b.getFullYear()-a.getFullYear())%n===0;return false}
const adLen=e=>Math.max(1,Math.round((sod(e.f-1)-sod(e.s))/DAY)+1);
function inst(e,d){const s=e.ad?d:atTod(d,e.s);return{...e,id:e.id+'@'+d,base:e.id,oc:d,s,f:e.ad?ad(d,adLen(e)):s+(e.f-e.s)}}
/* occurrences qui touchent [a,b) */
function evIn(a,b){const out=[];S.ev.forEach(e=>{if(!e.rr||e.hx){if(e.s<b&&e.f>a)out.push(e);return}
const back=e.ad?adLen(e):Math.ceil((e.f-e.s)/DAY);let d=Math.max(sod(e.s),ad(sod(a),-back));const end=e.rr.until!=null?Math.min(b,ad(e.rr.until,1)):b;
for(let i=0;d<end&&i<1500;i++,d=ad(d,1))if(occE(e,d)){const x=inst(e,d);if(x.s<b&&x.f>a)out.push(x)}});return out}
/* prochaine occurrence d'un évènement à partir du jour `from` (comptes à rebours) */
function nextOcc(e,from,to){if(!e.rr||e.hx)return sod(e.s)>=from&&sod(e.s)<=to?e:null;let d=Math.max(sod(e.s),from);const end=e.rr.until!=null?Math.min(to,e.rr.until):to;for(let i=0;d<=end&&i<4000;i++,d=ad(d,1))if(occE(e,d))return inst(e,d);return null}
function evGet(id){const[i,d]=String(id).split('@'),e=S.ev.find(x=>x.id===i);if(!e)return null;return d&&e.rr?inst(e,+d):e}
const onDay=(e,d)=>e.ad?e.s<ad(d,1)&&e.f>d:sod(e.s)===d;
const evBase=x=>S.ev.find(q=>q.id===(x.base||x.id));

/* --- textes --- */
const MOC=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const dLong=t=>{const d=new Date(t);return DL[wdOf(t)]+' '+d.getDate()+' '+MO[d.getMonth()]},dMid=t=>{const d=new Date(t);return DW[wdOf(t)]+' '+d.getDate()+' '+MOC[d.getMonth()]};
function rrTxt(e){const r=e.rr;if(!r)return'';const n=r.n||1,d0=new Date(e.s);let t;
if(r.u==='d')t=n>1?`Tous les ${n} jours`:'Tous les jours';
else if(r.u==='w'){const ds=(r.days&&r.days.length?[...r.days]:[wdOf(e.s)]).sort();const wk=ds.length===5&&ds.join()==='0,1,2,3,4';
 t=n>1?`Toutes les ${n} semaines, `+(wk?'du lundi au vendredi':ds.length===1?'le '+DL[ds[0]]:ds.map(x=>DW[x]).join(' ')):wk?'Du lundi au vendredi':ds.length===7?'Tous les jours':ds.length===1?'Chaque '+DL[ds[0]]:'Chaque semaine : '+ds.map(x=>DW[x]).join(' ')}
else if(r.u==='m')t=(n>1?`Tous les ${n} mois`:'Chaque mois')+', le '+(d0.getDate()===1?'1er':d0.getDate());
else t=(n>1?`Tous les ${n} ans`:'Chaque année')+', le '+d0.getDate()+' '+MO[d0.getMonth()];
return t+(r.until!=null?' · jusqu’au '+dMid(r.until):'')}
const AL_T=[['','Aucune'],['0','À l’heure de l’évènement'],['5','5 min avant'],['15','15 min avant'],['30','30 min avant'],['60','1 h avant'],['1440','1 jour avant']];
const AL_AD=[['','Aucune'],['-540','Le jour même (9:00)'],['900','La veille (9:00)'],['2340','2 jours avant (9:00)']];
const alTxt=e=>e.al==null?'':((e.ad?AL_AD:AL_T).find(x=>+x[0]===e.al&&x[0]!=='')||['','Alerte'])[1];
const RRO=[['','Jamais'],['d','Tous les jours'],['w','Chaque semaine'],['w2','Toutes les 2 semaines'],['m','Chaque mois'],['y','Chaque année']];
const rrKey=r=>!r?'':r.u==='w'&&(r.n||1)===2?'w2':r.u;
function rrForm(F,s){if(!F.rr)return null;const u=F.rr==='w2'?'w':F.rr,o={u,n:F.rr==='w2'?2:1};if(u==='w')o.days=(F.days&&F.days.length?[...F.days]:[wdOf(s)]).sort();if(F.ue==='date'&&F.until){const[y,m,d]=F.until.split('-').map(Number);o.until=Math.max(sod(s),new Date(y,m-1,d).getTime())}return o}

/* --- feuille « cet évènement / les suivants » (comme Calendrier) --- */
let ASK=null;
function scopeAsk(kind,first,ok,cancel){const T={save:['Cet évènement se répète','Enregistrer les modifications pour :','Cet évènement uniquement',first?'Toute la série':'Celui-ci et les suivants',0],del:['Supprimer un évènement répété','Les autres dates de la série ne bougent pas, sauf si vous le choisissez.','Supprimer cet évènement uniquement',first?'Supprimer toute la série':'Supprimer celui-ci et les suivants',1],move:['Déplacer un évènement répété','Déplacer :','Cet évènement uniquement',first?'Toute la série':'Celui-ci et les suivants',0]}[kind];
askEnd();const w=document.createElement('div');w.className='askw';w.innerHTML=`<div class="scrim d" data-k="no"></div><div class="ask" role="alertdialog" aria-modal="true" aria-labelledby="askh" aria-describedby="askp"><h2 id="askh">${T[0]}</h2><p id="askp">${T[1]}</p><button class="${T[4]?'red':''}" data-k="one">${T[2]}</button><button class="${T[4]?'red':''}" data-k="next">${T[3]}</button><button class="cn" data-k="no">Annuler</button></div>`;
document.body.appendChild(w);ASK={w,ok,cancel,prev:document.activeElement};w.addEventListener('click',e=>{const k=e.target.closest('[data-k]');if(!k)return;e.stopPropagation();const A=ASK;askEnd();if(k.dataset.k==='no'){if(A.cancel)A.cancel()}else A.ok(k.dataset.k)});w.querySelector('.ask button').focus()}
function askEnd(){if(!ASK)return;const A=ASK;ASK=null;A.w.classList.add('out');A.w.style.pointerEvents='none';setTimeout(()=>A.w.remove(),reduced()?0:220);if(A.prev&&A.prev.isConnected)A.prev.focus()}
document.addEventListener('keydown',e=>{if(!ASK)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();const A=ASK;askEnd();if(A.cancel)A.cancel()}else if(e.key==='Tab'){e.preventDefault();const bs=[...ASK.w.querySelectorAll('button')],i=bs.indexOf(document.activeElement);bs[(i+(e.shiftKey?-1:1)+bs.length)%bs.length].focus()}},true);

/* --- enregistrer, supprimer, déplacer avec la bonne portée --- */
const evId=()=>'u'+Date.now()+Math.floor(Math.random()*1e3);
function evSave(F,o){const b=snap(),fin=m=>{save();U.date=sod(o.s);close();draw(0);toast(m,restore(b))};
if(!F.id){o.id=evId();S.ev.push(o);save();U.date=sod(o.s);close();draw(0);toast('Évènement ajouté');return}
const base=S.ev.find(q=>q.id===F.id);if(!base){o.id=F.id;S.ev.push(o);fin('Évènement modifié');return}
if(!base.rr||F.oc==null){const keep=base.ex&&o.rr&&sod(o.s)===sod(base.s)?{ex:base.ex}:{};Object.keys(base).forEach(k=>delete base[k]);Object.assign(base,o,keep,{id:F.id});fin('Évènement modifié');return}
const first=F.oc===sod(base.s),same=sod(o.s)===F.oc;
const apply=sc=>{if(sc==='one'){base.ex=[...(base.ex||[]),F.oc];const n={...o,id:evId()};delete n.rr;S.ev.push(n)}
else if(!o.rr){if(first)S.ev=S.ev.filter(q=>q!==base);else base.rr={...base.rr,until:ad(F.oc,-1)};S.ev.push({...o,id:evId()})}
else if(first){const ex=same&&base.ex?base.ex:null;Object.keys(base).forEach(k=>{if(k!=='id')delete base[k]});Object.assign(base,o);if(ex)base.ex=ex}
else{const ex=same&&base.ex?base.ex.filter(x=>x>F.oc):[];base.rr={...base.rr,until:ad(F.oc,-1)};const n={...o,id:evId()};if(ex.length)n.ex=ex;S.ev.push(n)}
fin('Évènement modifié')};
if(!o.rr){apply('next');return}scopeAsk('save',first,apply)}
function evDel(id){const x=evGet(id);if(!x)return;const base=evBase(x);if(!base)return;
const go=sc=>{const b=snap();if(!base.rr||x.oc==null||sc==='next'&&x.oc===sod(base.s))S.ev=S.ev.filter(q=>q!==base);else if(sc==='one')base.ex=[...(base.ex||[]),x.oc];else base.rr={...base.rr,until:ad(x.oc,-1)};save();close();draw();toast(sc==='next'&&base.rr&&x.oc!==sod(base.s)?'Évènements supprimés':'Évènement supprimé',restore(b))};
if(base.rr&&x.oc!=null)scopeAsk('del',x.oc===sod(base.s),go);else go()}
function evMove(x,dd,dm){const sh=t=>ad(t,dd)+dm*6e4,ns=sh(x.s),nf=sh(x.f);
if(!x.base){const b=snap();x.s=ns;x.f=nf;save();draw();toast('Évènement déplacé · '+hm(ns),restore(b));return}
const base=evBase(x);if(!base)return draw();const first=x.oc===sod(base.s);
scopeAsk('move',first,sc=>{const b=snap(),o={...base,s:ns,f:nf};delete o.id;delete o.ex;
if(sc==='one'){base.ex=[...(base.ex||[]),x.oc];delete o.rr;S.ev.push({...o,id:evId()})}
else{if(o.rr.u==='w'&&dd%7)o.rr={...o.rr,days:(o.rr.days&&o.rr.days.length?o.rr.days:[wdOf(x.oc)]).map(v=>((v+dd)%7+7)%7).sort()};
 if(first){const ex=base.ex?base.ex.map(v=>ad(v,dd)):null;Object.keys(base).forEach(k=>{if(k!=='id')delete base[k]});Object.assign(base,o);if(ex)base.ex=ex}
 else{base.rr={...base.rr,until:ad(x.oc,-1)};S.ev.push({...o,id:evId()})}}
save();draw();toast('Évènement déplacé · '+hm(ns),restore(b))},()=>draw())}

/* --- bandeau du calendrier : journée entière + repas (une seule bande, n'apparaît que s'il y a quelque chose) --- */
function band(ds){const v=vis().filter(e=>e.ad),day=U.view==='day',adOf=d=>v.filter(e=>onDay(e,d)).sort((a,b)=>a.s-b.s||(b.f-b.s)-(a.f-a.s)||(a.id<b.id?-1:1));/* le bandeau « toute la journée » est TOUJOURS là (11 déc. 2026, « quand la semaine d'après n'en a pas, la barre s'enlève et toute l'interface bouge ») : vide, il garde la hauteur d'une ligne, comme Calendrier sur iPad */const none=!ds.some(d=>adOf(d).length);
const adCell=(d,i)=>{const l=adOf(d);if(!l.length)return'';const mx=day?3:1,sh=l.slice(0,mx),rest=l.length-sh.length;
 return `<span class="adr">${sh.map(e=>`<button class="adc p-${cls(e)}${e.s<d&&i>0?' l':''}${e.f>ad(d,1)&&i<ds.length-1?' r':''}"${(()=>{const st=[];if(ad(d,1)<=today())st.push('--pd:1');if(!(e.s<d&&i>0)&&e.f>ad(d,1)&&i<ds.length-1){let k=1;while(i+k<ds.length&&e.f>ds[i+k])k++;st.push('--sp:'+k)}return st.length?` style="${st.join(';')}"`:''})()} data-a="ev" data-id="${e.id}" aria-label="${esc(e.t)}, toute la journée, ${e.who.map(k=>PN[k]).join(', ')}"><b>${esc(e.t)}</b><span class="adw" aria-hidden="true">${evAv(ord(e.who))}</span></button>`).join('')}${rest?`<button class="adm" data-a="adl" data-d="${d}" aria-label="${rest} autre${rest>1?'s':''} évènement${rest>1?'s':''} sur la journée">+${rest}</button>`:''}</span>`};
return `<div class="hmr${none?' hmr0':''}" role="group" aria-label="Toute la journée">${ds.map((d,i)=>`<div>${adCell(d,i)}</div>`).join('')}</div>`}

/* --- rappels : bannière en verre en haut de l'écran (même en veille) + petit carillon --- */
let ACX=null;const AQ=[];
addEventListener('pointerdown',()=>{if(!ACX){try{ACX=new (window.AudioContext||window.webkitAudioContext)()}catch(x){}}if(ACX&&ACX.state==='suspended')ACX.resume()},{capture:true,passive:true});
function chime(){if(!ACX||(S.set&&S.set.als===false))return;try{const t=ACX.currentTime;[[880,0],[1318.5,.16]].forEach(([f,o])=>{const g=ACX.createGain(),os=ACX.createOscillator();os.type='sine';os.frequency.value=f;g.gain.setValueAtTime(0,t+o);g.gain.linearRampToValueAtTime(.22,t+o+.02);g.gain.exponentialRampToValueAtTime(.001,t+o+.9);os.connect(g).connect(ACX.destination);os.start(t+o);os.stop(t+o+1)})}catch(x){}}
function alWhen(e){const now=Date.now();if(e.ad){const n=Math.round((sod(e.s)-today())/DAY);return n<=0?'Aujourd’hui':n===1?'Demain':'Dans '+n+' jours'}const m=Math.round((e.s-now)/6e4);
if(m<=0)return e.f>now?'Maintenant':'Terminé';if(m<60)return 'Dans '+m+' min';if(sod(e.s)===today())return m<120&&m%60===0?'Dans 1 h':'Aujourd’hui à '+hm(e.s);return sod(e.s)===ad(today(),1)?'Demain à '+hm(e.s):dMid(e.s)+' à '+hm(e.s)}
function alHost(){let h=document.getElementById('alb');if(!h){h=document.createElement('div');h.id='alb';h.setAttribute('role','region');h.setAttribute('aria-label','Alertes');document.body.appendChild(h)}return h}
function alShow(e,sound=true){const h=alHost(),k=e.id+'|'+e.s;if(h.querySelector(`[data-k="${CSS.escape(k)}"]`))return;const el=document.createElement('div');el.className='alb p-'+cls(e);el.dataset.k=k;el.setAttribute('role','alert');el.style.cssText=mixc(e);
el.innerHTML=`<button class="alb-m" data-id="${e.id}" data-d="${sod(e.s)}"><span class="alb-i" aria-hidden="true">${ic('i-cal',18)}</span><span class="alb-t"><small>${alWhen(e)}${e.ad?'':' · '+hm(e.s)+' – '+hm(e.f)}</small><b>${esc(e.t)}</b>${e.pl?`<small>${esc(e.pl)}</small>`:''}</span><span class="alb-a">${avs(e.who.slice(0,3),30)}</span></button><button class="alb-x" aria-label="Fermer l’alerte">${ic('i-x',14)}</button>`;
h.prepend(el);while(h.children.length>3)h.lastChild.remove();if(sound)chime();el._t=setTimeout(()=>alGone(el),Math.max(15*6e4,Math.min(e.f-Date.now(),36e5)))}
function alGone(el){if(!el.isConnected)return;clearTimeout(el._t);el.classList.add('out');setTimeout(()=>el.remove(),260)}
document.addEventListener('click',e=>{const x=e.target.closest('.alb-x');if(x){alGone(x.closest('.alb'));return}const m=e.target.closest('.alb-m');if(!m)return;alGone(m.closest('.alb'));if(typeof AMB!=='undefined'&&AMB&&typeof ambClose==='function')ambClose();U.date=+m.dataset.d;if(U.view==='month')U.view='day';U.st=undefined;if(location.hash!=='#/cal')location.hash='#/cal';else draw(0)});
function alCheck(){if(!S||!S.ev)return;const now=Date.now();S.alx=S.alx||{};let ch=0;
evIn(now-6e5,now+3*DAY).forEach(e=>{if(e.al==null)return;const at=e.s-e.al*6e4,k=e.id+'|'+e.s;if(at<=now&&at>now-10*6e4&&e.f>now-6e4&&!S.alx[k]){S.alx[k]=now;ch=1;alShow(e)}});
Object.keys(S.alx).forEach(k=>{if(S.alx[k]<now-4*DAY){delete S.alx[k];ch=1}});if(ch)save()}
setTimeout(()=>{alCheck();setInterval(alCheck,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)alCheck()})},1200);

/* --- données : la démo passe à l'agenda complet (une seule fois, aussi pour les sauvegardes existantes) --- */
function agDemo(w){return[{id:'ag1',t:'Anniversaire de Mamie',pl:'',who:ALL,ad:true,s:ad(w,3),f:ad(w,4),rr:{u:'y',n:1}},{id:'ag2',t:'Journée pédagogique',pl:'Pas d’école',who:['t','o'],ad:true,s:ad(w,4),f:ad(w,5)},{id:'ag3',t:'Vacances de Noël',pl:'',who:['t','o'],ad:true,s:ad(w,12),f:ad(w,28)}]}
function agMigrate(){if(S.agv)return;S.agv=1;const w=mon(Date.now()),sch=S.ev.filter(e=>e.t==='École'&&/^s\d+$/.test(e.id));
if(sch.length>1){const f=sch.sort((a,b)=>a.s-b.s)[0];S.ev=S.ev.filter(e=>!sch.includes(e)||e===f);f.rr={u:'w',n:1,days:[0,1,2,3,4]};f.ex=[ad(w,4)];for(let d=ad(w,12);d<ad(w,28);d=ad(d,1))if(wdOf(d)<5)f.ex.push(d)}
S.ev.forEach(e=>{if(/^s\d+$/.test(e.id)){if(e.t==='Danse'){e.rr={u:'w',n:1,days:[wdOf(e.s)]};e.al=30}else if(e.t==='Football'){e.rr={u:'w',n:1,days:[wdOf(e.s)]};e.al=60}else if(e.t==='Dentiste')e.al=60}});
const have=new Set(S.ev.map(e=>e.id));S.ev=S.ev.concat(agDemo(w).filter(e=>!have.has(e.id)));save()}

/* --- Plus › Alertes --- */
function muAl(){const on=!(S.set&&S.set.als===false),l=evIn(Date.now(),ad(today(),8)).filter(e=>e.al!=null).sort((a,b)=>a.s-b.s).slice(0,6);
return `<section class="grp" aria-labelledby="g-al1"><h2 class="gh" id="g-al1">Bannière</h2><div class="card lst mu"><button class="row" role="switch" aria-checked="${on}" data-a="alsnd">${ic('i-bell',20)}<b>Son des alertes</b><i class="tsw" aria-hidden="true"></i></button><button class="row" data-a="altest">${ic('i-cal',20)}<b>Essayer une alerte</b>${ic('i-r',13)}</button></div>
<p class="gf">Choisissez « Alerte » dans un évènement. Le moment venu, une bannière apparaît en haut de l’écran, même en veille, avec un petit carillon. Elle reste affichée jusqu’à ce qu’on la ferme, ou au plus tard à la fin de l’évènement.</p></section>
<section class="grp" aria-labelledby="g-al2"><h2 class="gh" id="g-al2">Cette semaine</h2><div class="card lst mu">${l.length?l.map(e=>`<button class="row mu-cd" data-a="ev" data-id="${e.id}"><span class="mu-em" aria-hidden="true">${ic('i-bell',16)}</span><b>${esc(e.t)}<small>${e.ad?dMid(e.s):dMid(e.s)+' à '+hm(e.s)}</small></b><span class="rv">${alTxt(e)}</span></button>`).join(''):'<div class="row"><span class="rv mu-none">Aucune alerte prévue dans les 7 prochains jours.</span></div>'}</div></section>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-a=alsnd],[data-a=altest]');if(!t)return;if(t.dataset.a==='alsnd'){S.set.als=S.set.als===false;save();draw();if(S.set.als!==false)chime()}else{const n=Date.now(),s=n+5*6e4;alShow({id:'test'+n,t:'Exemple d’alerte',pl:'Voilà à quoi ressemble un rappel',who:['m'],s,f:s+36e5})}});
