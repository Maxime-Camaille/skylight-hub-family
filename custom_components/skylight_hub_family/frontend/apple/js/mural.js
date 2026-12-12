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
/* « hello » au réveil, animé comme sur les appareils Apple : le h s'écrit, puis « ello » d'un seul trait.
   Tracé : composant « Apple Hello Effect » de Chánh Đại (MIT, voir LICENCES-TIERS.md), relevé du « hello » d'Apple. */
const HELLO=[['M8.69214 166.553C36.2393 151.239 61.3409 131.548 89.8191 98.0295C109.203 75.1488 119.625 49.0228 120.122 31.0026C120.37 17.6036 113.836 7.43883 101.759 7.43883C88.3598 7.43883 79.9231 17.6036 74.7122 40.9363C69.005 66.5793 64.7866 96.0036 54.1166 190.356',.42,0,'cubic-bezier(.3,0,.35,1)'],['M55.1624 181.135C60.6251 133.114 81.4118 98.0479 107.963 98.0479C123.844 98.0479 133.937 110.703 131.071 128.817C129.457 139.487 127.587 150.405 125.408 163.06C122.869 178.941 130.128 191.348 152.122 191.348C184.197 191.348 219.189 173.523 237.097 145.915C243.198 136.509 245.68 128.073 245.928 119.884C246.176 104.996 237.739 93.8296 222.851 93.8296C203.992 93.8296 189.6 115.17 189.6 142.465C189.6 171.745 205.481 192.341 239.208 192.341C285.066 192.341 335.86 137.292 359.199 75.8585C365.788 58.513 368.26 42.4065 368.26 31.1512C368.26 17.8057 364.042 7.55823 352.131 7.55823C340.469 7.55823 332.777 16.6141 325.829 30.9129C317.688 47.4967 311.667 71.4162 309.203 98.4549C303 166.301 316.896 191.348 349.936 191.348C390 191.348 434.542 135.534 457.286 75.6686C463.803 58.513 466.275 42.4065 466.275 31.1512C466.275 17.8057 462.057 7.55823 450.146 7.55823C438.484 7.55823 430.792 16.6141 423.844 30.9129C415.703 47.4967 409.682 71.4162 407.218 98.4549C401.015 166.301 414.911 191.348 444.416 191.348C473.874 191.348 489.877 165.67 499.471 138.402C508.955 111.447 520.618 94.8221 544.935 94.8221C565.035 94.8221 580.916 109.71 580.916 137.75C580.916 168.768 560.792 192.093 535.362 192.341C512.984 192.589 498.285 174.475 499.774 147.179C501.511 116.907 519.873 94.8221 543.943 94.8221C557.839 94.8221 569.51 100.999 578.682 107.725C603.549 125.866 622.709 114.656 630.047 96.7186',2.4,.34,'cubic-bezier(.42,0,.58,1)']];
let HEL=null,HELT=0;
function hello(){if(HEL)return;const c=HVW[curWall()].h,r=reduced();HEL=document.createElement('div');HEL.className='hello';HEL.setAttribute('role','img');HEL.setAttribute('aria-label','hello');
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
