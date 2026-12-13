/* ===== Lot A : l'écran vit tout seul (météo, comptes à rebours, veille façon HomeView) =====
   Chargé après app.js : partage S, U, save, draw, ic, esc, today, ad, sod, hm, DL, MO, P, PN, ALL, IMG… */
const SET0={city:{n:'Paris',lat:48.8566,lon:2.3522},sleep:{on:true,a:'22:00',b:'06:30'},saver:5,cdh:'3m',face:'hv',wall:'fuchsia',hello:'jour'};
if(!S.set)S.set=JSON.parse(JSON.stringify(SET0));
for(const k in SET0)if(S.set[k]==null)S.set[k]=JSON.parse(JSON.stringify(SET0[k]));

/* --- comptes à rebours ------------------------------------------------------------------ */
const EVD=`🎂:anniversaire|anniv=
🎄:noel|reveillon|marche de noel|sapin
🎆:nouvel an|saint sylvestre
⛷️:ski|sports d hiver|luge
🏖️:vacances|plage|mer
✈️:voyage|avion|vol|aeroport
🧳:week end|weekend|sejour
💍:mariage
🩰:spectacle|danse|gala
🎵:concert|chorale|musique|solfege
🎬:cinema|film
⚽:foot|football|match
🏊:piscine|natation
🎒:rentree|ecole
📝:examen|bac|brevet|controle
🦷:dentiste|orthodontiste
🩺:medecin|docteur|pediatre|vaccin
🎃:halloween
🐣:paques
🎉:fete|soiree|boum|anniversaire de mariage
🍕:pizza
🥐:brunch
🍽️:restaurant|resto|diner chez
🏕️:camping
🦁:zoo|parc
📦:demenagement
🎁:cadeau|fete des peres|fete des meres`;
const EVM={};EVD.split('\n').forEach(l=>{const i=l.indexOf(':');l.slice(i+1).split('|').forEach(k=>{EVM[k.replace(/=$/,'')]=l.slice(0,i)})});
const EVRX=new RegExp('(?:^| )('+Object.keys(EVM).sort((a,b)=>b.length-a.length).join('|')+')s?(?![a-z])');
const evEm=e=>{const m=EVRX.exec(emoN(e.t));return m?EVM[m[1]]:(ekAuto(e.t,'e')||'📅')};
const CDH={'1m':31,'3m':92,all:36500};
const cdList=()=>{const t=today(),lim=ad(t,CDH[S.set.cdh]||92);return S.ev.filter(e=>e.cd).map(e=>nextOcc(e,t,lim)).filter(Boolean).sort((a,b)=>a.s-b.s)};
const jN=e=>Math.round((sod(e.s)-today())/864e5);
const jTxt=n=>n===0?'Aujourd’hui':n===1?'Demain':'J-'+n;
const MOS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'],dShort=t=>{const d=new Date(t);return DW[(d.getDay()+6)%7]+' '+d.getDate()+' '+MOS[d.getMonth()]};
/* évènements de démonstration avec compte à rebours (aussi ajoutés une fois aux données existantes) */
function cdSeed(){const t=today(),y=new Date(t).getFullYear(),xm=new Date(y,11,24).getTime()<t?new Date(y+1,11,24).getTime():new Date(y,11,24).getTime(),at=(d,h,m=0)=>d+(h*60+m)*6e4,mk=(id,t0,a,b,ti,pl,who)=>({id,t:ti,pl,who,s:at(t0,...a),f:at(t0,...b),cd:true});
return[mk('cd0',ad(t,11),[18],[19,30],'Spectacle de danse','Salle des fêtes',['o','m']),mk('cd1',xm,[19],[23,30],'Réveillon de Noël','Chez Mamie',ALL),mk('cd2',ad(t,19),[15],[18],'Anniversaire de Lina','Maison',ALL),mk('cd3',ad(t,68),[8],[9],'Départ au ski','Les Arcs',ALL)]}
if(!S.cdv){S.cdv=1;const have=new Set(S.ev.map(e=>e.id));S.ev=S.ev.concat(cdSeed().filter(e=>!have.has(e.id)));save()}
{const seed0=seed;seed=function(){const o=seed0();o.ev=o.ev.concat(cdSeed());o.cdv=1;o.set=JSON.parse(JSON.stringify(SET0));return o}}

function cdCard(){const l=cdList().slice(0,4);if(!l.length)return '';return `<section class="card cdc" aria-labelledby="cdc-h"><h2 class="r" id="cdc-h">Bientôt</h2><div class="cdl">${l.map(e=>{const n=jN(e);return `<a class="cdr" href="#/cal" data-a="mucd" data-id="${e.id}" aria-label="${esc(e.t)}, ${n>1?'dans '+n+' jours':jTxt(n).toLowerCase()}"><span class="cde" aria-hidden="true">${evEm(e)}</span><span class="cdt"><b>${esc(e.t)}</b><small>${dShort(e.s)}</small></span><span class="cdn r" aria-hidden="true">${n>1?`<b>${n}</b><small>jours</small>`:`<b class="w">${jTxt(n)}</b>`}</span></a>`}).join('')}</div></section>`}

/* --- météo (Open-Meteo, sans clé ; repli sur une météo d'exemple si Internet est inaccessible) --- */
const WXK='maison-wx';let WX=null;try{WX=JSON.parse(localStorage.getItem(WXK))}catch(x){}
const WXC=c=>c===0?['Dégagé','i-wsun','i-wmoon']:c<=2?['Éclaircies','i-wcsun','i-wcloud']:c===3?['Couvert','i-wcloud']:c<=48?['Brouillard','i-wfog']:c<=67||(c>=80&&c<=82)?['Pluie','i-wrain']:c<=77||c===85||c===86?['Neige','i-wsnow']:['Orage','i-wbolt'];
const wxIc=(c,day=1)=>{const w=WXC(c);return day||!w[2]?w[1]:w[2]};
function wxDemo(){const t0=today(),h=[],v=[],c=[],seq=[3,2,61,2,3,0,71];for(let d=0;d<7;d++)for(let i=0;i<24;i++){const ts=ad(t0,d)+i*36e5;h.push(ts);v.push(+(6+d%3+3.5*Math.sin((i-9)/24*2*Math.PI)).toFixed(1));c.push(i<7||i>19?(seq[d]===0?0:3):seq[d])}return{at:Date.now(),demo:1,lat:S.set.city.lat,lon:S.set.city.lon,h,v,c}}
function wxNow(){if(!WX)return null;const t=Date.now();let i=WX.h.findIndex(x=>x>t)-1;if(i<0)i=WX.h[0]<=t?WX.h.length-1:0;const hr=new Date(t).getHours();return{t:WX.v[i],c:WX.c[i],day:hr>=7&&hr<19}}
function wxAt(ts){if(!WX)return null;const i=WX.h.findIndex(x=>x>ts)-1;if(i<0||ts-WX.h[i]>36e5)return null;const hr=new Date(ts).getHours();return{t:WX.v[i],c:WX.c[i],day:hr>=7&&hr<19}}
function wxRange(d){if(!WX)return null;const a=WX.h.map((x,i)=>[x,i]).filter(([x])=>sod(x)===d).map(([,i])=>WX.v[i]);return a.length?[Math.round(Math.min(...a)),Math.round(Math.max(...a))]:null}
let wxBusy=0;
function wxLoad(force){if(window.HA)return;/* dans Home Assistant : météo de HA (ha.js) */const c=S.set.city;if(wxBusy)return;if(!force&&WX&&!WX.demo&&WX.lat===c.lat&&Date.now()-WX.at<30*6e4)return;wxBusy=1;
const u=`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&hourly=temperature_2m,weather_code&timezone=auto&forecast_days=7`;
const ctl=typeof AbortController!=='undefined'?new AbortController():null,to=setTimeout(()=>ctl&&ctl.abort(),8000);
fetch(u,ctl?{signal:ctl.signal}:{}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{WX={at:Date.now(),demo:0,lat:c.lat,lon:c.lon,h:j.hourly.time.map(s=>new Date(s).getTime()),v:j.hourly.temperature_2m,c:j.hourly.weather_code};try{localStorage.setItem(WXK,JSON.stringify(WX))}catch(x){}}).catch(()=>{if(!WX||WX.demo||WX.lat!==c.lat||Date.now()-WX.at>12*36e5)WX=wxDemo()}).finally(()=>{clearTimeout(to);wxBusy=0;wxPaint()})}
const wxKick=()=>{const w=wxNow();return w?`<span class="wxk" title="${WXC(w.c)[0]}${WX.demo?' (météo d’exemple)':''}">${ic(wxIc(w.c,w.day),15)}${Math.round(w.t)}°</span>`:''};
/* met à jour ce qui affiche la météo sans tout redessiner */
function wxPaint(){document.querySelectorAll('[data-wx]').forEach(n=>{n.innerHTML=wxKick()});if(U.route==='more'&&!document.querySelector('.ms-q:focus'))draw();if(AMB)ambPaint()}

/* --- photos de la tuile photo de la veille (IndexedDB, sur cet appareil) ---------------------------------- */
let PH=[],PHDB=null;
const phDb=()=>PHDB||(PHDB=new Promise((res,rej)=>{try{const r=indexedDB.open('maison-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}));
const phTx=(m,f)=>phDb().then(db=>new Promise((res,rej)=>{const tx=db.transaction('p',m),st=tx.objectStore('p'),q=f(st);tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>rej(tx.error)}));
function phLoad(){phTx('readonly',st=>st.getAll()).then(l=>{PH=(l||[]).sort((a,b)=>a.id<b.id?-1:1).map(x=>({id:x.id,url:URL.createObjectURL(x.b)}));if(U.route==='more')draw()}).catch(()=>{})}
function phShrink(f){return new Promise(res=>{const img=new Image(),u=URL.createObjectURL(f);img.onload=()=>{const k=Math.min(1,2400/Math.max(img.width,img.height)),cv=document.createElement('canvas');cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(u);cv.toBlob(b=>res(b||f),'image/jpeg',.86)};img.onerror=()=>{URL.revokeObjectURL(u);res(null)};img.src=u})}
async function phAdd(files){let n=0;for(const f of files){if(!/^image\//.test(f.type))continue;const b=await phShrink(f);if(!b)continue;const id='p'+Date.now()+'-'+(n++);try{await phTx('readwrite',st=>st.put({id,b}))}catch(e){}PH.push({id,url:URL.createObjectURL(b)})}draw();toast(n?`${n} photo${n>1?'s':''} ajoutée${n>1?'s':''} à la veille`:'Aucune image n’a pu être ajoutée')}
function phDel(id){const x=PH.find(p=>p.id===id);if(!x)return;PH=PH.filter(p=>p.id!==id);phTx('readwrite',st=>st.delete(id)).catch(()=>{});draw();toast('Photo retirée de la veille')}

/* --- veille : programmée (plage horaire) et/ou après un délai sans activité ------------------------------------------------------ */
let IDLE=Date.now(),AMB=null,AMBK=null,AMBT=0,AMBS=0;
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const inSleep=()=>{const s=S.set.sleep;if(!s.on)return false;const a=toMin(s.a),b=toMin(s.b),m=nowMin();return a<=b?m>=a&&m<b:m>=a||m<b};
['pointerdown','keydown','wheel','touchstart'].forEach(t=>addEventListener(t,()=>{IDLE=Date.now()},{capture:true,passive:true}));
function ambTick(){if(AMB){ambPaint();return}if(document.querySelector('.cel')||HEL)return;const id=Date.now()-IDLE;if((inSleep()&&id>=6e4)||(S.set.saver&&id>=S.set.saver*6e4))ambOpen('sleep')}
setInterval(ambTick,5000);
const nextEv=()=>{const t=Date.now();return evIn(t,ad(today(),2)).filter(e=>!e.ad).sort((a,b)=>a.s-b.s)};
const whenTxt=e=>{const d=sod(e.s);return e.s<=Date.now()?'En cours':d===today()?hm(e.s):d===ad(today(),1)?'Demain '+hm(e.s):dShort(e.s)+' '+hm(e.s)};
function ambOpen(k){const was=AMBK;AMBK=k;if(typeof HEL!=='undefined'&&HEL)helloEnd();if(!AMB){AMB=document.createElement('div');AMB.id='amb';AMB.tabIndex=-1;AMB.setAttribute('role','dialog');AMB.setAttribute('aria-modal','true');AMB.addEventListener('dragstart',e=>e.preventDefault());AMB.addEventListener('click',e=>{if(AMB&&AMB._sw){AMB._sw=0;e.preventDefault();return}const f=e.target.closest('[data-face]');if(f){setFace(f.dataset.face);return}e.preventDefault();ambClose()});AMB.addEventListener('pointerdown',e=>{if(!AMB)return;AMB._p=[e.clientX,e.clientY];AMB._sw=0;lpStop();const t=e.target.closest('a.hv-t');if(t&&!e.button){t.classList.add('lp');AMB._lt=t;AMB._lT=setTimeout(()=>{if(AMB&&AMB._lt===t){lpStop();tileOpen(t)}},LPMS)}});AMB.addEventListener('pointermove',e=>{if(AMB&&AMB._lt&&AMB._p&&Math.hypot(e.clientX-AMB._p[0],e.clientY-AMB._p[1])>10)lpStop()});['pointercancel','pointerleave'].forEach(k=>AMB.addEventListener(k,lpStop));AMB.addEventListener('contextmenu',e=>e.preventDefault());AMB.addEventListener('pointerup',e=>{lpStop();if(!AMB||!AMB._p||AMBK!=='sleep')return;const dx=e.clientX-AMB._p[0],dy=e.clientY-AMB._p[1];AMB._p=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3){AMB._sw=1;faceStep(dx<0?1:-1)}});document.body.appendChild(AMB);document.documentElement.classList.add('ambon');requestAnimationFrame(()=>AMB&&AMB.classList.add('in'));AMB.focus({preventScroll:true})}
AMB.className='amb '+k+(AMB.classList.contains('in')?' in':'');AMB.setAttribute('aria-label','Veille : touchez pour réveiller Maison');
if(k==='sleep'&&was!=='sleep'){clearInterval(AMBT);AMBT=0;AMB.dataset.wall='';AMB.innerHTML=`<div class="hv-bg" aria-hidden="true"></div><div class="slw"></div><div class="sl-dots" role="group" aria-label="Cadrans">${FACES.map(([f,n])=>`<button data-face="${f}" aria-label="Cadran ${n}"><i></i></button>`).join('')}</div>`}
ambPaint();wxLoad()}
function ambPaint(){if(!AMB)return;const d=new Date();paintSleep(d,`${DL[(d.getDay()+6)%7]} ${d.getDate()} ${MO[d.getMonth()]}`,wxNow())}
/* --- cadrans de veille, façon Apple HomeView : tuiles de verre sur un fond coloré, horloge à aiguilles --- */
const FACES=[['hv','Maison'],['big','Horloge']];
const curFace=()=>FACES.some(x=>x[0]===S.set.face)?S.set.face:'hv';
function setFace(f){S.set.face=f;save();ambPaint()}
function faceStep(n){const i=FACES.findIndex(x=>x[0]===curFace());setFace(FACES[(i+n+FACES.length)%FACES.length][0])}
/* fonds : dégradé + grands arcs, comme les fonds d'écran de HomeView. hs = sous-titres, fb/fn = cadran Horloge */
const HVW={
fuchsia:{n:'Fuchsia',g:['#3A1462','#962266'],s:['#C9559C','#5E1050','#5530B0','#E0679F'],hs:'#FFD3F1',fb:'#F7CAD8',fn:'#C92A63',h:['#F7D6E4','#E0367E','#8A5CFF','#FF9FC8']},
indigo:{n:'Indigo',g:['#0F1247','#2F36A8'],s:['#5E66E0','#1A1E73','#6B45D9','#8F95F0'],hs:'#D6D9FF',fb:'#CDD1FF',fn:'#3A3FC2',h:['#DCE0FF','#4B52E0','#2FA4FF','#B58CFF']},
lagon:{n:'Lagon',g:['#032F2D','#0F625D'],s:['#2E9C8E','#06403D','#178477','#6CC9BB'],hs:'#C3F5EC',fb:'#BFEDE3',fn:'#0B6E64',h:['#D5F3EE','#12968A','#3FB7E8','#F2D46B']},
orange:{n:'Orange',g:['#5E1C01','#A44606'],s:['#D46E16','#7A2702','#B84F0C','#E8913C'],hs:'#FFF0E2',fb:'#FFE1C2',fn:'#F56A00',fd:'#C94E00',sw:['#FF9A2E','#E2600A'],h:['#F8E3CB','#FF3B1F','#FFB000','#FF2D7A']}};
if(S.set.wall==='sable')S.set.wall='orange';
const curWall=()=>HVW[S.set.wall]?S.set.wall:'fuchsia';
function hvSvg(k){const p=HVW[k],[a,b]=p.g,[c1,c2,c3,c4]=p.s;
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}" stop-opacity=".95"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></linearGradient><linearGradient id="b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${c2}" stop-opacity=".2"/></linearGradient><linearGradient id="c" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${c3}" stop-opacity=".9"/><stop offset="1" stop-color="${c3}" stop-opacity=".1"/></linearGradient><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c4}" stop-opacity=".7"/><stop offset="1" stop-color="${c4}" stop-opacity="0"/></linearGradient></defs><rect width="1600" height="1000" fill="url(#g)"/><circle cx="260" cy="-120" r="640" fill="url(#a)" opacity=".75"/><path d="M-80 760C380 520 820 980 1680 420V1080H-80Z" fill="url(#b)" opacity=".8"/><circle cx="1330" cy="1180" r="720" fill="url(#c)" opacity=".7"/><path d="M820-60C1020 260 1180 330 1680 300V-60Z" fill="url(#d)" opacity=".6"/><ellipse cx="760" cy="520" rx="170" ry="980" transform="rotate(38 760 520)" fill="${c4}" opacity=".13"/></svg>`}
const hvUrl=k=>`url("data:image/svg+xml,${encodeURIComponent(hvSvg(k))}")`;
/* aiguilles : rotation CSS continue, calée sur l'heure par un délai négatif (clkSync) */
const hands=(L)=>`<g class="hn h"><line x1="50" y1="52" x2="50" y2="${50-L[0]*.25}" class="hn-s"/><line x1="50" y1="${50-L[0]*.25}" x2="50" y2="${50-L[0]}" class="hn-w"/></g><g class="hn m"><line x1="50" y1="52" x2="50" y2="${50-L[1]*.18}" class="hn-s"/><line x1="50" y1="${50-L[1]*.18}" x2="50" y2="${50-L[1]}" class="hn-w"/></g><g class="hn s"><line x1="50" y1="${50+L[2]*.2}" x2="50" y2="${50-L[2]}" class="hn-sec"/></g><circle cx="50" cy="50" r="1.6" class="hn-c"/>`;
function clkSync(root){const d=new Date(),s=d.getSeconds()+d.getMilliseconds()/1e3,m=d.getMinutes()*60+s,h=(d.getHours()%12)*3600+m;
root.querySelectorAll('.hn').forEach(g=>{g.style.animationDelay=-(g.classList.contains('h')?h:g.classList.contains('m')?m:s)+'s'})}
let DIAL='';const dial=()=>DIAL||(DIAL=Array.from({length:60},(_,i)=>{const a=i*6,big=i%5===0;return `<line x1="50" y1="${big?3.2:3.4}" x2="50" y2="${big?7:5.2}" class="${big?'tk5':'tk'}" transform="rotate(${a} 50 50)"/>`}).join('')+Array.from({length:12},(_,i)=>{const n=i+1,a=n*Math.PI/6,x=50+35.5*Math.sin(a),y=50-35.5*Math.cos(a);return `<text x="${x.toFixed(2)}" y="${(y+3.9).toFixed(2)}">${n}</text>`}).join(''));
const clockSvg=()=>`<svg class="aclk" viewBox="0 0 100 100" aria-hidden="true">${dial()}${hands([22,33,40])}</svg>`;
/* tuiles */
const tile=(cls,go,lab,inner,d)=>`<a class="hv-t ${cls}" href="#/${go}"${d!=null?` data-d="${d}"`:''} aria-label="${esc(lab)}, maintenir pour ouvrir">${inner}</a>`;
const tLab=(t,s)=>`<span class="hv-l"><b>${esc(t)}</b>${s?`<span>${esc(s)}</span>`:''}</span>`;
function nextMeal(){const nm=nowMin();for(const[d,l]of[[today(),''],[ad(today(),1),' · demain']])for(const c of mcv()){if(!l&&toMin(c.h)<nm-45)continue;const x=slot(d,c.id)[0];if(x)return{t:mlab(x),c:c.n+l,d}}return null}
/* bento : la grille se recompose selon les tuiles présentes (repas et compte à rebours sont facultatifs), sans case vide */
function hvLay(ids){const W=innerWidth,H=innerHeight,n=ids.length,[x,y,z]=ids;
if(W<=H&&W<=600){const r=['w w','k p','e e'];if(n)r.push(n>1?`${x} ${y}`:`${x} ${x}`);return{c:2,r}}
if(W<=H){const r=['w w k','w w p'];if(n===3)r.push(`e e ${x}`,`${y} ${z} ${z}`);else if(n===2)r.push('e e e',`${x} ${y} ${y}`);else r.push(n?`e e ${x}`:'e e e');return{c:3,r}}
return{c:4,r:['w w k p','w w e e',n===3?`${x} ${y} ${z} ${z}`:n===2?`${x} ${x} ${y} ${y}`:`${x} ${x} ${x} ${x}`]}}
/* tuile Calendrier : le widget de la référence de l'utilisateur (mois et jour en grand, semaine sur un arc centrée sur aujourd'hui, wkArc partagé avec la barre latérale), le prochain rendez-vous dessous */
function arcTile(d,ev){const t0=today(),dt=new Date(t0),Mo=MO[dt.getMonth()],lab=ev?`${ev.t} · ${whenTxt(ev)}`:'Rien de prévu aujourd’hui ni demain';
return tile('t-e t-arc','cal',`Calendrier, ${DW[(dt.getDay()+6)%7].replace('.','')} ${dt.getDate()} ${Mo}. ${ev?'Prochain : '+lab:lab}.`,
`<span class="t-kw"><span class="kw-h"><b class="r kw-dm">${dt.getDate()} ${Mo}</b></span>${wkArc(t0,0)}</span><span class="arc-x">${ev?`<span class="hv-av">${avs(ev.who.slice(0,3))}</span>`:''}<span>${esc(lab)}</span></span>`,ev?sod(ev.s):t0)}
function hvGrid(d){const w=wxNow(),r=wxRange(today()),city=S.set.city.n.split(',')[0]+(WX&&WX.demo?' · exemple':''),
ev=nextEv()[0],cd=cdList()[0],pr=ALL.map(prog),dn=pr.reduce((a,x)=>a+x[0],0),tot=pr.reduce((a,x)=>a+x[1],0),ml=nextMeal(),ph=PH.length?PH[Math.floor(Date.now()/6e4)%PH.length]:null;
const wxT=w?tile('t-w','home',`Météo ${city} : ${Math.round(w.t)} degrés, ${WXC(w.c)[0]}`,`<span class="hv-big r">${Math.round(w.t)}°</span><span class="hv-wb">${r?`<span class="hv-mm">${ic('i-down')}<span>${r[0]}°</span></span>`:'<span></span>'}${tLab(WXC(w.c)[0],city)}${r?`<span class="hv-mm">${ic('i-up')}<span>${r[1]}°</span></span>`:'<span></span>'}</span>`):tile('t-w','home','Météo',`<span class="hv-big r">–</span><span class="hv-wb"><span></span>${tLab('Météo','Chargement…')}<span></span></span>`);
const evT=arcTile(d,ev);
const n=cd?jN(cd):0,sm={a:tile('t-a','tasks',`Tâches : ${dn} sur ${tot} faites`,`${ic(tot&&dn===tot?'i-seal':'i-task')}${tLab('Tâches',tot?(dn===tot?'Tout est fait':`${dn} sur ${tot} faites`):'Rien aujourd’hui')}`)};
if(ml)sm.b=tile('t-b','meals',`${ml.c} : ${ml.t}`,`${ic('i-meal')}${tLab(ml.t,ml.c)}`,ml.d);
if(cd)sm.c=tile('t-c','cal',`${cd.t} : ${n>1?'dans '+n+' jours':jTxt(n)}`,`${n>1?`<span class="hv-n r">${n}<i>jours</i></span>`:ic('i-timer')}${tLab(cd.t,n>1?dShort(cd.s):jTxt(n))}`,sod(cd.s));
const L=hvLay(Object.keys(sm)),used=L.r.join(' '),span=used.split(' ').filter(x=>x==='a').length;
if(span>1)sm.a=tile('t-a hv-wide','tasks',`Tâches : ${dn} sur ${tot} faites`,`<span class="hv-rg">${ALL.map((k,i)=>`<span class="hv-pp">${ring(k,100,pr[i][0],pr[i][1])}<small>${pr[i][1]?(pr[i][0]===pr[i][1]?'Fini':`${pr[i][0]}/${pr[i][1]}`):'Libre'}</small></span>`).join('')}</span>${tLab('Tâches',tot?(dn===tot?'Tout est fait':`${dn} sur ${tot} faites`):'Rien aujourd’hui')}`);
return `<div class="hv-g" style="--cols:${L.c};--rows:${L.r.length};grid-template-areas:${L.r.map(x=>`'${x}'`).join(' ')}">${wxT}
<div class="hv-t t-k" role="img" aria-label="Il est ${hm(d)}">${clockSvg()}</div>
${ph?`<div class="hv-t t-p is-ph" role="img" aria-label="Photo de famille"><img src="${ph.url}" alt=""></div>`:`<a class="hv-t t-p" href="#/tasks" aria-label="La famille, ses tâches"><span class="hv-fam">${avs(ALL)}</span></a>`}
${evT}${Object.keys(sm).filter(k=>used.includes(k)).map(k=>sm[k]).join('')}</div>`}
function bigFace(d){return `<div class="bf"><svg class="bf-s" viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="37" class="bf-n">12</text><text x="21" y="72" class="bf-n">9</text><text x="79" y="72" class="bf-n">3</text><text x="50" y="97" class="bf-n">6</text>${hands([21,33,42])}</svg></div><div class="bf-d">${DW[(d.getDay()+6)%7].replace('.','').toUpperCase()} ${d.getDate()}</div>`}
function paintSleep(d,date,w){const f=curFace(),sl=AMB.querySelector('.slw');if(!sl)return;AMB.dataset.fc=f;const wk=curWall(),p=HVW[wk];
if(AMB.dataset.wall!==wk){AMB.dataset.wall=wk;AMB.querySelector('.hv-bg').style.backgroundImage=hvUrl(wk);AMB.style.setProperty('--hs',p.hs);AMB.style.setProperty('--fb',p.fb);AMB.style.setProperty('--fn',p.fn);AMB.style.setProperty('--fd',p.fd||p.fn)}
AMB.classList.toggle('dim',inSleep());
AMB.querySelectorAll('.sl-dots button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.face===f));
const k=d.getMinutes(),dx=((k*37)%41)-20,dy=((k*53)%31)-15;sl.style.transform=`translate(${dx/4}px,${dy/4}px)`;
const h=f==='big'?bigFace(d):hvGrid(d);
if(sl._h!==h){sl._h=h;sl.innerHTML=h;clkSync(sl)}}
/* avec le hello : fondu enchaîné veille → hello ; la veille reste opaque dessous jusqu'à ce que le hello la couvre (sinon l'app transparaît) */
/* tuile ouverte : la vue s'ouvre sur sa donnée (jour de l'évènement ou du compte à rebours, semaine du prochain repas) */
const LPMS=500;function lpStop(){if(!AMB||!AMB._lt)return;clearTimeout(AMB._lT);AMB._lt.classList.remove('lp');AMB._lt=null}
/* maintenir une tuile (ou Entrée sur une tuile choisie au clavier) : hello s'il est dû, puis la page de la tuile */
function tileOpen(t){tileGo(t);if(location.hash!==t.hash)location.hash=t.hash;ambClose()}
function tileGo(t){const d=t.dataset.d;if(d!=null){if(t.hash==='#/meals')U.mw=+d>=ad(mon(Date.now()),7)?'w1':'w0';else U.date=+d}if(location.hash===t.hash)setTimeout(route)}
function ambClose(){if(!AMB)return;const a=AMB,h=helloDue();if(h)hello();AMB=null;AMBK=null;clearInterval(AMBT);AMBT=0;IDLE=Date.now();document.documentElement.classList.remove('ambon');if(h){a.style.pointerEvents='none';setTimeout(()=>a.remove(),reduced()?150:520);return}a.classList.remove('in');setTimeout(()=>a.remove(),reduced()?100:450)}
addEventListener('resize',()=>{if(AMB&&AMBK==='sleep')ambPaint()});
/* « bonjour » au réveil, animé comme le « hello » des appareils Apple, mais en français.
   Tracé : police monotrait Hershey « cursive » (domaine public), lissée, une lettre après l'autre. */
const HELLO=[['M10.0 97.4 L11.3 95.8 L13.1 93.7 L15.3 91.2 L17.7 88.3 L20.3 85.2 L23.0 81.8 L26.0 77.9 L29.5 73.3 L33.2 68.4 L36.7 63.7 L40.0 59.3 L42.5 55.8 L44.4 53.2 L45.7 51.3 L46.6 49.9 L47.3 48.6 L48.1 47.2 L49.0 45.4 L50.2 43.0 L51.4 40.3 L52.7 37.5 L53.9 34.8 L54.8 32.1 L55.5 29.7 L56.0 27.6 L56.3 25.7 L56.4 23.9 L56.3 22.2 L56.0 20.7 L55.5 19.3 L54.9 18.0 L54.1 16.8 L53.1 15.8 L51.9 14.9 L50.6 14.3 L49.0 14.1 L47.2 14.3 L44.9 14.9 L42.5 15.8 L40.1 16.8 L37.9 18.0 L36.0 19.3 L34.6 20.6 L33.4 22.0 L32.4 23.6 L31.4 25.3 L30.5 27.3 L29.5 29.7 L28.4 32.4 L27.3 35.3 L26.3 38.5 L25.2 42.1 L24.1 46.1 L23.0 50.6 L21.9 55.8 L20.6 61.7 L19.4 68.1 L18.2 74.7 L17.2 81.0 L16.5 87.0 L16.1 92.8 L15.8 98.7 L15.7 104.6 L15.8 109.9 L16.1 114.6 L16.5 118.2 L17.2 120.6 L18.2 122.1 L19.4 122.8 L20.6 123.0 L21.9 123.2 L23.0 123.4 L24.0 123.8 L24.9 124.0 L25.9 124.1 L26.9 124.0 L28.1 123.8 L29.5 123.4 L31.3 122.9 L33.4 122.3 L35.6 121.5 L37.9 120.5 L40.3 119.4 L42.5 118.2 L44.8 116.8 L47.1 115.3 L49.4 113.7 L51.7 111.9 L53.7 109.9 L55.5 107.8 L57.1 105.5 L58.4 103.0 L59.6 100.3 L60.6 97.6 L61.4 94.9 L62.0 92.2 L62.3 89.2 L62.3 85.6 L62.0 82.1 L61.8 79.1 L61.7 77.1 L62.0 76.6 L62.7 78.1 L63.7 81.4 L64.9 85.7 L66.1 90.3 L67.4 94.4 L68.5 97.4 L69.6 99.2 L70.5 100.5 L71.4 101.3 L72.4 101.8 L73.6 102.2 L75.1 102.6 L76.8 103.0 L78.9 103.2 L81.2 103.3 L83.5 103.2 L85.8 103.0 L88.1 102.6 L90.4 102.0 L92.9 101.1 L95.4 100.0 L97.7 98.9 L99.7 98.0 L101.1 97.4',0.363,0,'cubic-bezier(.35,0,.4,1)'],['M140.1 76.6 L138.7 76.5 L136.7 76.4 L134.4 76.3 L131.9 76.2 L129.4 76.3 L127.1 76.6 L124.9 77.1 L122.5 77.9 L120.2 78.9 L117.9 79.9 L115.9 80.9 L114.1 81.8 L112.6 82.6 L111.4 83.3 L110.4 84.1 L109.5 84.9 L108.6 85.8 L107.6 87.0 L106.4 88.4 L105.2 90.1 L103.9 91.9 L102.8 93.7 L101.8 95.6 L101.1 97.4 L100.6 99.1 L100.4 100.9 L100.3 102.6 L100.4 104.3 L100.6 106.1 L101.1 107.8 L101.7 109.6 L102.5 111.5 L103.5 113.3 L104.7 115.1 L106.0 116.8 L107.6 118.2 L109.4 119.4 L111.4 120.5 L113.7 121.5 L116.0 122.3 L118.3 122.9 L120.6 123.4 L122.8 123.8 L124.9 124.0 L127.1 124.1 L129.3 124.0 L131.4 123.8 L133.6 123.4 L135.8 122.9 L138.2 122.1 L140.5 121.1 L142.8 120.1 L144.8 119.1 L146.6 118.2 L148.1 117.4 L149.3 116.7 L150.3 115.9 L151.2 115.1 L152.1 114.2 L153.1 113.0 L154.3 111.6 L155.5 109.9 L156.8 108.1 L157.9 106.3 L158.9 104.4 L159.6 102.6 L160.1 100.9 L160.3 99.1 L160.4 97.4 L160.3 95.7 L160.1 93.9 L159.6 92.2 L159.0 90.4 L158.2 88.5 L157.2 86.7 L156.0 84.9 L154.7 83.2 L153.1 81.8 L151.2 80.5 L149.0 79.3 L146.6 78.2 L144.2 77.4 L142.0 76.8 L140.1 76.6 L138.6 76.8 L137.2 77.4 L136.0 78.2 L135.0 79.3 L134.2 80.5 L133.6 81.8 L133.1 83.2 L132.9 84.9 L132.8 86.7 L132.9 88.5 L133.1 90.4 L133.6 92.2 L134.2 94.0 L135.0 95.9 L136.0 97.7 L137.2 99.5 L138.6 101.2 L140.1 102.6 L141.8 103.8 L143.7 104.9 L145.8 105.9 L148.1 106.6 L150.5 107.3 L153.1 107.8 L156.1 108.2 L159.4 108.4 L162.9 108.5 L166.4 108.4 L169.7 108.2 L172.6 107.8 L175.3 107.2 L177.7 106.5 L180.0 105.5 L182.0 104.5 L183.9 103.5 L185.6 102.6 L187.0 101.9 L188.1 101.3 L188.9 100.7 L189.7 99.9 L190.8 98.9 L192.1 97.4 L193.9 95.3 L196.0 92.6 L198.2 89.6 L200.6 86.6 L202.9 83.9 L205.2 81.8 L207.4 80.2 L209.7 78.9 L212.1 77.9 L214.3 77.2 L216.4 76.7 L218.2 76.6 L219.7 76.8 L221.1 77.5 L222.2 78.5 L223.2 79.7 L224.0 80.8 L224.7 81.8 L225.1 82.5 L225.4 82.9 L225.5 83.4 L225.4 84.1 L225.1 85.2 L224.7 87.0 L224.0 89.6 L223.0 93.0 L221.8 96.7 L220.6 100.7 L219.3 104.5 L218.2 107.8 L217.0 110.9 L215.8 114.0 L214.5 116.9 L213.3 119.6 L212.4 121.8 L211.7 123.4',0.353,0.393,'cubic-bezier(.35,0,.4,1)'],['M218.2 107.8 L218.8 106.7 L219.6 105.3 L220.6 103.6 L221.8 101.6 L223.1 99.6 L224.7 97.4 L226.5 95.0 L228.5 92.2 L230.8 89.3 L233.1 86.4 L235.4 83.8 L237.7 81.8 L239.9 80.3 L242.0 79.1 L244.2 78.2 L246.4 77.5 L248.5 77.0 L250.7 76.6 L252.9 76.2 L255.3 76.0 L257.6 75.9 L259.9 76.0 L261.9 76.2 L263.7 76.6 L265.2 77.1 L266.6 77.7 L267.8 78.5 L268.8 79.5 L269.6 80.6 L270.2 81.8 L270.7 83.2 L270.9 84.7 L271.0 86.3 L270.9 88.1 L270.7 90.1 L270.2 92.2 L269.4 94.6 L268.3 97.2 L267.0 100.0 L265.6 102.8 L264.5 105.4 L263.7 107.8 L263.3 109.9 L263.0 111.9 L262.9 113.7 L263.0 115.3 L263.3 116.8 L263.7 118.2 L264.4 119.4 L265.4 120.5 L266.6 121.5 L267.8 122.3 L269.1 122.9 L270.2 123.4 L271.2 123.8 L272.1 124.0 L273.1 124.1 L274.1 124.0 L275.3 123.8 L276.7 123.4 L278.6 122.9 L280.8 122.1 L283.2 121.1 L285.6 120.1 L287.9 119.1 L289.7 118.2 L291.1 117.5 L292.1 116.9 L293.0 116.3 L293.8 115.5 L294.8 114.5 L296.2 113.0 L298.2 110.8 L300.6 108.0 L303.1 104.9 L305.6 101.8 L307.8 99.2 L309.2 97.4',0.168,0.776,'cubic-bezier(.35,0,.4,1)'],['M328.8 50.6 L328.7 51.2 L328.5 52.1 L328.4 53.2 L328.3 54.2 L328.4 55.1 L328.8 55.8 L329.5 56.1 L330.7 56.3 L332.0 56.4 L333.3 56.3 L334.5 56.1 L335.3 55.8 L335.7 55.1 L336.0 54.2 L336.1 53.2 L336.0 52.1 L335.7 51.2 L335.3 50.6 L334.5 50.3 L333.3 50.2 L332.0 50.2 L330.7 50.4 L329.5 50.5 L328.8 50.6',0.08,0.974,'cubic-bezier(.35,0,.4,1)'],['M309.2 97.4 L311.3 93.8 L314.5 87.8 L318.2 81.1 L321.3 75.8 L322.9 73.7 L322.3 76.6 L318.4 86.5 L311.9 102.4 L304.0 121.5 L295.7 141.0 L288.4 158.1 L283.2 170.3 L280.3 176.9 L278.9 180.1 L278.3 181.0 L278.2 180.7 L277.8 180.2 L276.7 180.7 L274.8 182.0 L272.6 183.2 L270.2 184.2 L267.8 185.1 L265.6 185.7 L263.7 185.9 L262.2 185.7 L260.8 185.1 L259.6 184.2 L258.6 183.2 L257.8 182.0 L257.2 180.7 L256.7 179.3 L256.5 177.8 L256.4 176.1 L256.5 174.3 L256.7 172.4 L257.2 170.3 L257.8 168.0 L258.4 165.4 L259.2 162.8 L260.3 160.0 L261.8 157.3 L263.7 154.6 L266.2 152.0 L269.2 149.2 L272.6 146.5 L276.2 143.9 L279.8 141.3 L283.2 139.0 L286.5 136.9 L290.0 135.0 L293.4 133.2 L296.7 131.5 L299.9 130.0 L302.7 128.6 L305.2 127.5 L307.3 126.7 L309.2 126.0 L311.2 125.3 L313.3 124.5 L315.7 123.4 L318.6 122.0 L321.8 120.5 L325.1 118.9 L328.5 117.1 L331.9 115.1 L335.3 113.0 L338.7 110.5 L342.5 107.6 L346.2 104.6 L349.7 101.6 L352.7 99.2 L354.8 97.4',0.311,1.084,'cubic-bezier(.35,0,.4,1)'],['M393.8 76.6 L392.4 76.5 L390.4 76.4 L388.1 76.3 L385.6 76.2 L383.1 76.3 L380.8 76.6 L378.6 77.1 L376.2 77.9 L373.9 78.9 L371.6 79.9 L369.6 80.9 L367.8 81.8 L366.3 82.6 L365.1 83.3 L364.1 84.1 L363.2 84.9 L362.3 85.8 L361.3 87.0 L360.1 88.4 L358.9 90.1 L357.6 91.9 L356.5 93.7 L355.5 95.6 L354.8 97.4 L354.3 99.1 L354.1 100.9 L354.0 102.6 L354.1 104.3 L354.3 106.1 L354.8 107.8 L355.4 109.6 L356.2 111.5 L357.2 113.3 L358.4 115.1 L359.7 116.8 L361.3 118.2 L363.1 119.4 L365.1 120.5 L367.4 121.5 L369.7 122.3 L372.1 122.9 L374.3 123.4 L376.5 123.8 L378.6 124.0 L380.8 124.1 L383.0 124.0 L385.1 123.8 L387.3 123.4 L389.5 122.9 L391.9 122.1 L394.2 121.1 L396.5 120.1 L398.5 119.1 L400.3 118.2 L401.8 117.4 L403.0 116.7 L404.0 115.9 L404.9 115.1 L405.8 114.2 L406.8 113.0 L408.0 111.6 L409.2 109.9 L410.5 108.1 L411.6 106.3 L412.6 104.4 L413.3 102.6 L413.8 100.9 L414.0 99.1 L414.1 97.4 L414.0 95.7 L413.8 93.9 L413.3 92.2 L412.7 90.4 L411.9 88.5 L410.9 86.7 L409.7 84.9 L408.4 83.2 L406.8 81.8 L405.0 80.5 L402.7 79.3 L400.3 78.2 L397.9 77.4 L395.7 76.8 L393.8 76.6 L392.3 76.8 L390.9 77.4 L389.7 78.2 L388.8 79.3 L387.9 80.5 L387.3 81.8 L386.9 83.2 L386.6 84.9 L386.5 86.7 L386.6 88.5 L386.9 90.4 L387.3 92.2 L387.9 94.0 L388.8 95.9 L389.7 97.7 L390.9 99.5 L392.3 101.2 L393.8 102.6 L395.5 103.8 L397.4 104.9 L399.5 105.9 L401.8 106.6 L404.2 107.3 L406.8 107.8 L409.8 108.2 L413.1 108.4 L416.6 108.5 L420.1 108.4 L423.4 108.2 L426.3 107.8 L429.0 107.2 L431.4 106.5 L433.7 105.5 L435.7 104.5 L437.6 103.5 L439.3 102.6 L440.7 101.9 L441.8 101.4 L442.6 101.0 L443.4 100.3 L444.5 99.2 L445.9 97.4 L447.9 94.2 L450.7 89.7 L453.6 84.7 L456.2 80.2 L458.1 77.2 L458.9 76.6 L458.1 79.0 L456.0 83.9 L453.2 90.2 L450.2 97.0 L447.6 103.2 L445.9 107.8 L445.0 110.8 L444.6 113.0 L444.6 114.6 L444.9 115.9 L445.3 117.0 L445.9 118.2 L446.5 119.4 L447.3 120.5 L448.3 121.5 L449.5 122.3 L450.8 122.9 L452.4 123.4 L454.1 123.8 L456.2 124.0 L458.5 124.1 L460.8 124.0 L463.1 123.8 L465.4 123.4 L467.5 122.9 L469.7 122.3 L471.9 121.5 L474.0 120.5 L476.2 119.4 L478.4 118.2 L480.5 116.8 L482.7 115.3 L484.9 113.7 L487.1 111.9 L489.2 109.9 L491.4 107.8 L493.7 105.3 L496.2 102.4 L498.7 99.3 L501.0 96.4 L503.0 94.0 L504.4 92.2',0.409,1.425,'cubic-bezier(.35,0,.4,1)'],['M510.9 76.6 L509.3 80.2 L507.1 85.4 L504.4 91.5 L501.7 97.8 L499.5 103.4 L497.9 107.8 L497.1 110.8 L496.7 113.0 L496.7 114.6 L496.9 115.9 L497.4 117.0 L497.9 118.2 L498.6 119.4 L499.6 120.5 L500.7 121.5 L502.0 122.3 L503.2 122.9 L504.4 123.4 L505.4 123.8 L506.3 124.0 L507.2 124.1 L508.3 124.0 L509.4 123.8 L510.9 123.4 L512.8 122.9 L515.0 122.1 L517.4 121.1 L519.8 120.1 L522.0 119.1 L523.9 118.2 L525.3 117.5 L526.3 116.9 L527.2 116.3 L528.0 115.5 L529.0 114.5 L530.4 113.0 L532.2 111.0 L534.3 108.6 L536.5 105.9 L538.9 103.0 L541.2 100.1 L543.4 97.4 L545.7 94.7 L548.0 92.0 L550.3 89.3 L552.6 86.6 L554.7 84.1 L556.4 81.8 L558.0 79.5 L559.3 77.2 L560.5 75.0 L561.5 73.1 L562.3 71.8 L562.9 71.4 L563.1 72.0 L562.7 73.7 L562.1 75.9 L561.7 78.3 L561.9 80.4 L562.9 81.8 L565.2 82.3 L568.5 82.4 L572.3 82.1 L576.2 81.8 L579.7 81.6 L582.5 81.8 L584.4 82.3 L585.8 82.9 L586.9 83.7 L587.8 84.7 L588.4 85.8 L589.0 87.0 L589.4 88.4 L589.7 89.9 L589.8 91.5 L589.7 93.4 L589.4 95.3 L589.0 97.4 L588.2 99.8 L587.0 102.6 L585.7 105.5 L584.4 108.4 L583.2 111.0 L582.5 113.0 L582.0 114.5 L581.7 115.5 L581.7 116.3 L581.7 116.9 L582.0 117.5 L582.5 118.2 L583.2 119.1 L584.1 120.1 L585.3 121.1 L586.6 122.1 L587.8 122.9 L589.0 123.4 L590.0 123.8 L590.9 124.0 L591.8 124.1 L592.8 124.0 L594.0 123.8 L595.5 123.4 L597.3 122.9 L599.6 122.1 L602.0 121.1 L604.4 120.1 L606.6 119.1 L608.5 118.2 L609.9 117.5 L610.9 116.9 L611.7 116.3 L612.6 115.5 L613.6 114.5 L615.0 113.0 L616.9 110.8 L619.3 108.0 L621.9 104.9 L624.4 101.8 L626.5 99.2 L628.0 97.4',0.271,1.864,'cubic-bezier(.35,0,.4,1)']];
let HEL=null,HELT=0;
function hello(){if(HEL)return;const c=HVW[curWall()].h,r=reduced();HEL=document.createElement('div');HEL.className='hello';HEL.setAttribute('role','img');HEL.setAttribute('aria-label','bonjour');
HEL.style.cssText=`--h0:${c[0]};--h1:${c[1]};--h2:${c[2]};--h3:${c[3]}`;
HEL.innerHTML=`<i class="hb1"></i><i class="hb2"></i><i class="hb3"></i><svg viewBox="0 0 638 200" aria-hidden="true">${HELLO.map(([d,t,w,e])=>`<path pathLength="1" d="${d}" style="--hd:${t}s;--hw:${w}s;--he:${e}"/>`).join('')}</svg>`;
HEL.addEventListener('pointerdown',helloEnd);HEL.addEventListener('click',e=>e.preventDefault());document.body.appendChild(HEL);requestAnimationFrame(()=>requestAnimationFrame(()=>HEL&&HEL.classList.add('in')));HELT=setTimeout(helloEnd,r?1300:3400)}
function helloEnd(e){if(!HEL)return;const h=HEL;HEL=null;clearTimeout(HELT);if(e){h.classList.add('skip');if(e.preventDefault)e.preventDefault()}h.classList.add('out');setTimeout(()=>h.remove(),e||reduced()?220:500)}
/* quand dire hello : toujours, une fois par jour (première sortie de veille de la journée, par défaut) ou jamais */
const HELLOK='maison-hello';
function helloDue(){const m=S.set.hello||'jour';if(m==='jamais')return false;if(m==='toujours')return true;const d=dstr(Date.now());let l='';try{l=localStorage.getItem(HELLOK)}catch(x){}if(l===d)return false;try{localStorage.setItem(HELLOK,d)}catch(x){}return true}
addEventListener('keydown',e=>{if(HEL&&!AMB){e.preventDefault();e.stopImmediatePropagation();helloEnd(e);return}if(AMB){if(e.key==='Tab')return;e.preventDefault();e.stopImmediatePropagation();const fo=document.activeElement;if((e.key==='Enter'||e.key===' ')&&fo&&fo.matches&&fo.matches('#amb a.hv-t')){tileOpen(fo);return}if(AMBK==='sleep'&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))faceStep(e.key==='ArrowRight'?1:-1);else ambClose()}},{capture:true});

/* --- réglages (Plus › Veille, Météo, Comptes à rebours) ------------------------------- */
let GEO=null;
/* Plus : une page par rubrique (comme Réglages d'iOS) ; ici les pages Veille, Météo, Comptes à rebours et le résumé affiché à droite de chaque rubrique */
function muSum(){const s=S.set,sl=s.sleep,w=wxNow();return {veille:sl.on?`${sl.a} – ${sl.b}`:s.saver?`Après ${s.saver} min`:'Manuelle',meteo:s.city.n.split(',')[0]+(w?` · ${Math.round(w.t)}°`:''),rebours:{'1m':'1 mois','3m':'3 mois',all:'Tous'}[s.cdh]||'3 mois'}}
function muSleep(){const s=S.set,sl=s.sleep,saver=[[0,'Jamais'],[1,'1 min'],[5,'5 min'],[10,'10 min']];
const how=sl.on&&s.saver?`L’écran se met en veille de ${sl.a} à ${sl.b}, et aussi après ${s.saver} min sans activité le reste de la journée.`:sl.on?`L’écran se met en veille de ${sl.a} à ${sl.b}.`:s.saver?`L’écran se met en veille après ${s.saver} min sans activité.`:'La veille ne se lance jamais toute seule : utilisez le bouton lune ou « Mettre en veille maintenant ».';
return `<section class="grp" aria-labelledby="g-mu1"><h2 class="gh" id="g-mu1">Mise en veille</h2>
<div class="card lst mu"><button class="row" role="switch" aria-checked="${sl.on}" data-a="musl">${ic('i-zzz',20)}<b>Veille programmée</b><i class="tsw" aria-hidden="true"></i></button>
${sl.on?`<label class="row"><span class="mu-l">De</span><input type="time" data-mu="a" value="${sl.a}"></label><label class="row"><span class="mu-l">À</span><input type="time" data-mu="b" value="${sl.b}"></label>`:''}
<div class="row mu-sv"><span class="mu-svl">${ic('i-timer',20)}<b>Après inactivité</b></span><div class="seg" role="radiogroup" aria-label="Veille après un délai sans activité">${saver.map(([v,n])=>`<button role="radio" class="${s.saver===v?'on':''}" aria-checked="${s.saver===v}" data-a="musv" data-v="${v}">${n}</button>`).join('')}</div></div>
</div>
<p class="gf">${how}${sl.on?' Pendant la plage programmée, l’écran est assombri et se rendort après une minute sans activité.':''}</p></section>
<section class="grp" aria-labelledby="g-mu2"><h2 class="gh" id="g-mu2">Au réveil</h2>
<div class="card lst mu"><div class="row mu-sv"><span class="mu-svl">${ic('i-sparkles',20)}<b>Animation « hello »</b></span><div class="seg" role="radiogroup" aria-label="hello au réveil">${[['toujours','Toujours'],['jour','1× par jour'],['jamais','Jamais']].map(([v,n])=>`<button role="radio" class="${(s.hello||'jour')===v?'on':''}" aria-checked="${(s.hello||'jour')===v}" data-a="muhel" data-v="${v}">${n}</button>`).join('')}</div></div></div>
<p class="gf">Touchez l’écran pour revenir là où vous étiez, ou maintenez une tuile pour ouvrir sa page. Un toucher arrête le « hello ».</p></section>
<section class="grp" aria-labelledby="g-mu3"><h2 class="gh" id="g-mu3">Écran de veille</h2>
<div class="card lst mu mu2"><div class="row mu-sv"><span class="mu-svl">${ic('i-clock',20)}<b>Cadran</b></span><div class="seg" role="radiogroup" aria-label="Cadran de veille">${FACES.map(([v,n])=>`<button role="radio" class="${curFace()===v?'on':''}" aria-checked="${curFace()===v}" data-a="muface" data-v="${v}">${n}</button>`).join('')}</div></div>
<div class="row mu-sv"><span class="mu-svl">${ic('i-paint',20)}<b>Fond</b></span><div class="mu-sw" role="radiogroup" aria-label="Fond de la veille">${Object.entries(HVW).map(([v,o])=>`<button role="radio" aria-checked="${curWall()===v}" aria-label="${o.n}" title="${o.n}" data-a="muwall" data-v="${v}" style="background:linear-gradient(135deg,${(o.sw||[o.s[0]])[0]},${(o.sw||[0,o.g[1]])[1]})"></button>`).join('')}</div></div>
<div class="row mu-ph"><span class="mu-l">Photos</span><span class="rv">${PH.length?PH.length+' photo'+(PH.length>1?'s':''):'Les Memoji'}</span><label class="mu-add">${ic('i-p',14)}Ajouter<input type="file" accept="image/*" multiple data-mu="ph"></label></div>
${PH.length?`<div class="mu-g">${PH.map(p=>`<span class="mu-t"><img src="${p.url}" alt=""><button data-a="muphx" data-id="${p.id}" aria-label="Retirer cette photo">${ic('i-x',12)}</button></span>`).join('')}</div>`:''}
</div>
<p class="gf">Balayez la veille pour passer d’un cadran à l’autre. Les photos changent chaque minute et restent sur cet appareil.</p></section>
<section class="grp" aria-label="Mettre en veille maintenant"><div class="card lst mu"><button class="row mu-go" data-a="musleep">${ic('i-moon',20)}<b>Mettre en veille maintenant</b></button></div></section>`}
let GEOQ='';function muWx(){const s=S.set,w=wxNow(),r=w&&typeof wxRange==='function'?wxRange(today()):null,city=s.city.n.split(',')[0],wk=c=>c<=1?'clr':c<=3?'cld':c<=48?'fog':(c<=67||(c>=80&&c<=82))?'rain':(c<=77||c===85||c===86)?'snow':'storm';
/* Plus › Météo façon iOS 26 (10 déc. 2026, l'utilisateur : « en termes d'interface ça fait très dégueu ») : en tête, la carte de l'app Météo
   (même widget que l'Accueil), puis une vraie barre de recherche iOS (capsule grise, loupe) ; la ville actuelle est une ligne cochée et les
   résultats s'affichent dessous. Plus de champ gris posé dans une ligne. */
const hero=w?`<div class="h2w h2-wx mu-wxh wx-${wk(w.c)}${w.day?'':' nt'}" role="img" aria-label="Météo à ${esc(city)} : ${Math.round(w.t)} degrés, ${WXC(w.c)[0]}${WX&&WX.demo?', météo d’exemple':''}"><span class="h2-wc"><span>${esc(city)}</span>${WX&&WX.demo?'<em>exemple</em>':''}</span><b class="h2-wt">${Math.round(w.t)}°</b><span class="h2-wb">${ic(wxIc(w.c,w.day),20)}<span class="h2-wd">${WXC(w.c)[0]}</span>${r?`<span class="h2-wr">Max. : ${r[1]}° Min. : ${r[0]}°</span>`:''}</span></div>`:'';
const res=GEO?GEO.length?GEO.map((g,i)=>`<button class="row mu-geo" data-a="mugeo" data-i="${i}">${ic('i-pin',16)}<b>${esc(g.name)}<small>${esc([g.admin1,g.country].filter(Boolean).join(', '))}</small></b></button>`).join(''):'<div class="row"><span class="mu-none">Aucune ville trouvée, ou pas d’accès à Internet.</span></div>':'';
return `<section class="grp mu-top" aria-label="Météo actuelle">${hero}</section>
<section class="grp" aria-label="Ville"><h2 class="gh">Ville</h2><label class="mu-srch">${ic('i-find',17)}<input class="ms-q" data-mu="city" value="${esc(GEOQ)}" placeholder="Chercher une ville" autocomplete="off" enterkeyhint="search" aria-label="Chercher une ville"></label>
<div class="card lst st mu">${res||`<div class="row mu-cur">${ic('i-pin',16)}<b>${esc(s.city.n)}</b>${ic('i-ok',15)}</div>`}</div>
<p class="gf">${WX&&WX.demo?'Pas d’accès à Internet ici : la météo affichée est un exemple. Elle sera réelle dès que l’app pourra joindre Open-Meteo.':`Prévisions Open-Meteo${WX?' · mises à jour à '+hm(WX.at):''}. Affichées à l’Accueil, en veille et dans les évènements des 7 prochains jours.`}</p></section>`}
function muCd(){const s=S.set,hz=[['1m','1 mois'],['3m','3 mois'],['all','Tous']],l=cdList();
return `<section class="grp" aria-label="Période"><div class="card lst mu"><div class="row mu-sv"><span class="mu-svl">${ic('i-timer',20)}<b>Afficher sur</b></span><div class="seg" role="radiogroup" aria-label="Comptes à rebours affichés">${hz.map(([v,n])=>`<button role="radio" class="${s.cdh===v?'on':''}" aria-checked="${s.cdh===v}" data-a="mucdh" data-v="${v}">${n}</button>`).join('')}</div></div></div>
<p class="gf">Les évènements marqués « Compte à rebours » apparaissent à l’Accueil et en veille, avec un emoji choisi d’après leur titre.</p></section>
<section class="grp" aria-labelledby="g-cd2"><h2 class="gh" id="g-cd2">À venir</h2><div class="card lst mu">${l.length?l.map(e=>{const n=jN(e);return `<button class="row mu-cd" data-a="mucd" data-id="${e.id}"><span class="mu-em" aria-hidden="true">${evEm(e)}</span><b>${esc(e.t)}<small>${dShort(e.s)}</small></b><span class="rv">${n>1?'dans '+n+' jours':jTxt(n)}</span>${ic('i-r',13)}</button>`}).join(''):'<div class="row"><span class="rv mu-none">Aucun compte à rebours sur cette période. Cochez « Compte à rebours » dans un évènement.</span></div>'}</div></section>`}
function geoFind(q){if(window.HA)return;q=q.trim();if(q.length<2){GEO=null;draw();return}fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=fr&format=json`).then(r=>r.ok?r.json():Promise.reject()).then(j=>{GEO=j.results||[]}).catch(()=>{GEO=[]}).finally(()=>{draw();const i=document.querySelector('[data-mu=city]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}})}
function muAct(a,t){const s=S.set;
if(a==='musl'){s.sleep.on=!s.sleep.on;save();draw()}
else if(a==='musleep')ambOpen('sleep');
else if(a==='muface'){s.face=t.dataset.v;save();draw()}else if(a==='muwall'){s.wall=t.dataset.v;save();draw()}else if(a==='musv'){s.saver=+t.dataset.v;save();draw()}else if(a==='muhel'){s.hello=t.dataset.v;save();draw()}else if(a==='mucdh'){s.cdh=t.dataset.v;save();draw()}
else if(a==='muphx')phDel(t.dataset.id);
else if(a==='mugeo'){const g=GEO[+t.dataset.i];s.city={n:g.name,lat:g.latitude,lon:g.longitude};GEO=null;GEOQ='';save();WX=null;draw();wxLoad(1);toast('Météo : '+g.name)}
else if(a==='mucd'){const e=evGet(t.dataset.id);if(e){U.date=sod(e.s);location.hash='#/cal'}}}
document.addEventListener('change',e=>{const m=e.target.dataset&&e.target.dataset.mu;if(!m)return;const s=S.set;if(m==='a'||m==='b'){if(e.target.value){s.sleep[m]=e.target.value;save()}}else if(m==='ph'){phAdd([...e.target.files]);e.target.value=''}});
let geoT=0;document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.mu==='city'){clearTimeout(geoT);const v=e.target.value;GEOQ=v;geoT=setTimeout(()=>geoFind(v),450)}});

phLoad();wxLoad();setInterval(()=>wxLoad(),15*6e4);
draw(0);
