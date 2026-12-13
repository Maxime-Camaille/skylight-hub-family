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
/* « bonjour » au réveil, écrit d'un seul geste comme sur l'écran de bienvenue des iPhone en français.
   Tracé : relevé (squelette, puis ordre d'écriture) sur une capture de cet écran, lissé. */
const HELLO=[['M9.0 120.7 L10.8 120.2 L12.6 119.5 L16.3 118.3 L19.9 117.1 L23.6 115.8 L26.8 114.1 L29.3 112.0 L31.0 109.4 L32.2 106.3 L33.1 102.7 L34.4 99.5 L36.4 96.7 L39.0 94.2 L42.0 91.9 L44.9 89.6 L47.5 86.8 L49.8 83.6 L51.9 80.1 L53.8 76.4 L55.7 72.8 L57.4 69.2 L58.9 65.5 L60.3 61.9 L61.8 58.2 L63.0 54.6 L64.0 50.9 L65.0 47.3 L65.7 43.6 L66.3 40.0 L66.7 36.3 L66.9 32.7 L66.6 29.1 L65.7 25.6 L64.0 22.5 L61.5 20.0 L58.4 18.7 L55.1 18.6 L51.7 19.6 L48.7 21.5 L46.0 24.2 L43.7 27.3 L41.5 30.5 L39.6 33.9 L38.0 37.4 L36.6 40.9 L35.4 44.4 L34.5 48.0 L33.6 51.7 L32.8 55.3 L32.0 59.0 L31.3 62.6 L30.6 66.2 L30.1 69.9 L29.9 73.5 L29.6 77.2 L29.4 80.8 L29.6 84.5 L30.1 88.1 L30.9 91.6 L31.5 95.1 L32.0 98.6 L32.5 102.1 L32.3 105.6 L32.5 109.1 L33.2 112.6 L34.4 116.0 L36.1 119.0 L38.6 121.8 L41.4 124.1 L44.4 125.9 L47.8 127.1 L51.3 127.8 L54.9 127.9 L58.6 127.6 L62.2 126.8 L65.7 125.4 L68.9 123.4 L71.9 120.9 L74.3 118.0 L76.2 114.8 L77.7 111.3 L78.9 107.8 L79.7 104.2 L80.3 100.5 L80.9 96.7 L81.2 92.9 L80.9 89.1 L80.2 85.3 L79.6 82.7 L79.3 81.7 L79.4 82.1 L80.5 83.9 L82.5 86.5 L85.1 88.8 L88.0 90.6 L91.4 91.8 L95.0 92.3 L98.7 92.8 L102.3 93.1 L106.0 93.2 L109.6 93.1 L113.3 92.9 L116.8 92.2 L120.0 90.9 L122.9 89.0 L125.5 86.5 L128.0 83.6 L130.5 80.8 L133.2 78.2 L136.3 75.9 L139.7 74.1 L143.2 72.8 L146.8 72.1 L150.5 71.9 L154.1 72.4 L157.6 73.4 L160.9 74.8 L164.0 76.7 L166.8 79.1 L169.1 81.8 L170.9 84.9 L171.7 88.3 L172.2 91.8 L172.0 95.4 L171.4 99.1 L170.7 102.7 L169.8 106.3 L168.5 110.0 L166.9 113.5 L164.9 116.8 L162.3 119.9 L159.3 122.5 L156.1 124.6 L152.6 126.2 L149.0 127.2 L145.3 127.6 L141.7 127.6 L138.1 127.2 L134.6 126.2 L131.3 124.6 L128.4 122.5 L126.0 119.9 L124.2 116.8 L122.9 113.5 L122.0 110.0 L121.6 106.3 L121.4 102.7 L121.4 99.1 L122.0 95.6 L123.0 92.1 L124.5 88.7 L126.4 85.5 L128.7 82.6 L131.2 79.8 L134.0 77.5 L137.0 75.4 L140.4 73.8 L143.9 72.7 L147.5 72.1 L151.2 71.9 L154.8 72.5 L158.3 73.7 L161.7 75.3 L164.7 77.3 L167.5 79.9 L170.0 83.0 L172.6 85.8 L175.4 88.3 L178.4 90.3 L181.8 91.8 L185.4 92.3 L189.1 92.8 L192.7 92.9 L196.4 92.6 L200.0 92.1 L203.7 91.3 L207.3 90.3 L211.0 89.3 L214.2 89.1 L216.7 89.9 L218.3 91.5 L219.1 94.1 L219.1 97.6 L218.7 101.2 L218.0 104.9 L217.2 108.5 L216.4 112.2 L215.5 115.8 L214.6 119.5 L214.2 121.9 L214.0 123.0 L214.2 122.5 L214.6 120.6 L215.5 117.3 L216.4 113.6 L217.2 110.0 L218.0 106.3 L218.6 102.7 L219.0 99.1 L219.3 95.4 L219.6 91.8 L220.3 88.1 L221.6 84.5 L223.5 81.3 L226.1 78.6 L229.3 76.4 L232.8 74.8 L236.5 73.7 L240.1 72.8 L243.8 72.1 L247.4 71.8 L251.1 72.1 L254.6 73.2 L257.8 75.1 L260.4 77.8 L262.3 81.0 L263.5 84.5 L263.9 88.1 L263.9 91.8 L263.5 95.4 L263.0 99.1 L262.6 102.7 L262.3 106.3 L262.0 110.0 L262.2 113.6 L262.7 117.3 L264.0 120.6 L266.1 123.4 L268.9 125.6 L272.2 127.1 L275.9 127.8 L279.5 127.9 L283.2 127.6 L286.8 126.8 L290.4 125.4 L293.9 123.7 L297.3 121.5 L300.5 119.0 L303.7 116.7 L306.9 114.5 L310.3 112.2 L313.2 109.7 L315.7 107.1 L317.7 104.0 L319.2 100.5 L319.9 96.9 L320.6 93.2 L321.4 89.6 L321.8 85.9 L322.2 82.3 L322.7 78.6 L323.0 76.2 L323.1 75.1 L323.1 75.6 L322.8 77.5 L322.4 80.8 L321.9 84.5 L321.4 88.1 L320.8 91.8 L320.2 95.4 L319.5 99.1 L318.7 102.7 L318.6 106.3 L318.6 110.0 L318.7 113.6 L319.0 117.3 L319.3 120.9 L319.0 124.6 L318.6 128.2 L318.3 131.9 L318.0 135.7 L317.3 139.3 L316.5 142.9 L315.8 146.6 L314.9 150.2 L314.2 153.7 L313.6 157.4 L312.9 161.0 L312.0 164.7 L310.9 168.3 L309.1 171.8 L307.1 175.0 L304.6 177.7 L301.7 179.7 L298.3 181.0 L294.8 181.4 L291.2 181.2 L288.0 180.0 L285.2 177.9 L283.0 175.2 L281.5 172.0 L281.1 168.3 L281.5 164.8 L282.9 161.5 L284.9 158.4 L287.7 155.6 L290.9 153.3 L294.2 151.4 L297.7 149.9 L301.4 148.9 L305.0 148.3 L308.5 147.6 L311.9 146.4 L315.2 145.3 L318.6 144.0 L321.9 142.5 L325.4 141.0 L329.1 139.9 L332.7 138.4 L336.2 136.7 L339.6 134.6 L342.8 132.6 L345.7 130.3 L348.5 127.8 L351.1 125.2 L353.6 122.4 L356.2 119.8 L359.1 117.4 L361.8 114.9 L364.1 112.3 L366.1 109.6 L367.6 106.3 L368.3 102.7 L368.9 99.1 L369.6 95.4 L370.6 91.9 L372.0 88.4 L373.7 85.1 L375.9 82.0 L378.4 79.2 L381.1 76.7 L384.2 74.7 L387.6 73.2 L391.1 72.2 L394.7 71.8 L398.4 71.9 L401.9 72.8 L405.2 74.1 L408.4 76.0 L411.5 78.3 L414.0 81.1 L415.9 84.2 L417.0 87.5 L417.6 91.0 L417.6 94.7 L417.3 98.3 L416.7 102.0 L416.1 105.6 L415.1 109.3 L413.7 112.8 L411.8 116.1 L409.6 119.2 L406.8 121.8 L403.7 123.8 L400.4 125.4 L396.9 126.6 L393.2 127.2 L389.6 127.5 L386.0 127.2 L382.5 126.3 L379.1 124.7 L376.2 122.5 L373.4 119.9 L371.1 117.0 L369.5 113.8 L368.6 110.4 L368.0 107.1 L368.2 103.4 L368.6 99.8 L369.3 96.1 L370.4 92.5 L371.8 88.8 L373.6 85.3 L375.9 82.1 L378.4 79.2 L381.1 76.7 L384.2 74.7 L387.6 73.2 L391.1 72.2 L394.7 71.8 L398.4 71.9 L401.9 72.8 L405.2 74.1 L408.4 76.0 L411.5 78.3 L414.0 81.1 L416.4 83.9 L419.1 86.4 L421.8 88.4 L424.7 89.9 L428.2 90.7 L432.0 91.3 L435.8 91.6 L439.6 91.6 L443.4 91.6 L447.2 91.3 L450.9 90.6 L454.5 90.0 L457.7 88.8 L460.6 86.9 L463.1 84.5 L465.1 81.6 L466.5 77.9 L467.5 74.8 L468.1 73.2 L468.1 73.1 L467.5 74.4 L466.6 77.2 L465.4 80.8 L464.4 84.5 L463.5 88.1 L463.0 91.8 L462.7 95.4 L462.7 99.1 L462.5 102.7 L462.5 106.3 L462.7 110.0 L463.1 113.6 L464.0 117.1 L465.4 120.3 L467.6 123.3 L470.4 125.6 L473.6 127.2 L477.1 128.1 L480.7 128.4 L484.4 127.9 L488.0 126.9 L491.5 125.4 L495.0 123.8 L498.5 121.9 L501.6 119.6 L504.1 117.0 L506.0 114.1 L507.1 110.7 L507.6 107.1 L507.7 103.4 L508.0 99.8 L508.5 96.1 L509.0 92.5 L509.8 88.8 L510.5 85.2 L511.2 81.6 L511.7 77.9 L511.5 74.4 L510.8 71.1 L509.9 68.1 L509.2 66.5 L509.0 66.2 L509.6 67.3 L510.5 69.6 L511.4 72.9 L511.7 76.4 L511.4 80.1 L510.6 83.7 L509.9 87.4 L509.2 91.0 L508.6 94.7 L508.2 98.3 L507.9 102.0 L507.6 105.6 L507.3 109.3 L507.4 112.9 L508.0 116.4 L509.2 119.8 L511.2 122.7 L514.1 125.0 L517.3 126.6 L520.8 127.6 L524.5 127.9 L528.1 127.6 L531.8 126.8 L535.4 125.4 L538.9 123.7 L542.3 121.5 L545.5 119.0 L548.4 116.4 L551.0 113.6 L553.5 110.6 L555.7 107.4 L557.6 104.0 L559.2 100.5 L560.7 96.9 L562.0 93.2 L563.3 89.6 L564.4 85.9 L565.6 82.3 L566.8 78.6 L568.4 75.6 L570.4 73.2 L573.1 71.8 L576.3 71.1 L579.9 71.2 L583.6 71.6 L587.2 72.4 L590.8 73.4 L594.1 75.1 L596.5 77.5 L598.3 80.4 L599.2 83.7 L599.0 87.4 L598.4 91.0 L597.7 94.7 L596.8 98.3 L595.9 102.0 L595.4 105.6 L595.1 109.3 L595.1 112.9 L595.5 116.6 L596.7 120.1 L598.6 123.0 L601.1 125.3 L604.1 126.9 L607.6 127.6 L611.3 127.6 L614.9 127.1 L618.4 125.7 L621.6 123.8 L624.5 121.5 L626.9 119.0 L628.0 117.6 L629.0 116.3',2.4,0,'cubic-bezier(.45,.05,.4,1)'],['M327.6 35.6 L330.2 37.1',0.12,2.45,'ease-out']];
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
