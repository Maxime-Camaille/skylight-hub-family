/* Maison — Récompenses : page #/rewards (une colonne par personne), fiche récompense, donner ou retirer des étoiles.
   Chargé après app.js et mural.js, partage leurs globales (S, U, save, draw, snap, restore, toast, ov, ovSet, close, cel, ic, avs, esc, PN, P, ALL, emoN, dShort…).
   Logique reprise de Skylight (docs/skylight-faq.md § 2.9) : récompense rattachée à une personne, récurrente ou non, échange avec célébration,
   don ou retrait d'étoiles à plusieurs personnes avec tableau Avant → Après ; tout est annulable. */

/* emoji proposé d'après le titre (comme les plats et les évènements) */
const RWDIC=`🎮:jeu|jeux|jeu video|console|switch|playstation|ps5|xbox|minecraft|fortnite|roblox
📺:ecran|tele|television|youtube|dessin anime|dessins animes
🎬:film|cinema|cine|serie|netflix
🍿:popcorn|choisir le film
🍕:pizza
🍔:burger|mcdo|mcdonald|fast food|frites
🍦:glace|sorbet
🍰:dessert|gateau|patisserie|crepe|gaufre
🍬:bonbon|bonbons|sucette|friandise
🍫:chocolat
🍝:restaurant|resto|diner
📖:histoire|livre|lecture|bd|manga|conte
🧸:peluche|doudou|jouet
🚀:lego|playmobil|construction|fusee
🪆:poupee|barbie
✨:sticker|stickers|autocollant|paillettes
🎨:dessin|peinture|coloriage|pate a modeler|bricolage
⚽:foot|football|ballon|match
🏊:piscine|natation|baignade
🚲:velo|trottinette|roller|skate
🎡:fete foraine|manege|attraction|parc d attraction|disney
🦁:zoo|aquarium|ferme
🛝:parc|aire de jeux|toboggan|trampoline
🏕️:camping|cabane
🎵:musique|chanson|karaoke|concert|danse
🛌:grasse matinee|coucher tard|veiller|soiree pyjama|pyjama
👫:copain|copine|ami|amie|amis|pote|dormir chez|inviter
💶:argent|euro|euros|sous|tirelire|argent de poche
📱:telephone|portable|smartphone|tablette
🎁:cadeau|surprise
💆:massage|spa|bain
☕:cafe|petit dejeuner au lit
📡:domotique|capteur`;
const RWM={};RWDIC.split('\n').forEach(l=>{const i=l.indexOf(':');l.slice(i+1).split('|').forEach(k=>{RWM[k]=l.slice(0,i)})});
const RWRX=new RegExp('(?:^| )('+Object.keys(RWM).sort((a,b)=>b.length-a.length).join('|')+')s?(?![a-z])');
const rwEm=t=>{const m=RWRX.exec(emoN(t));return m?RWM[m[1]]:(ekAuto(t,'r')||'🎁')};
const RWEMO=['🎁','🎮','📺','🎬','🍿','🍕','🍦','🍰','🍬','📖','🧸','🚀','🪆','✨','🎨','⚽','🏊','🚲','🎡','🦁','🛝','🎵','🛌','👫','💶','📱','🌟','🏆'];

/* anciennes sauvegardes : récurrentes de la démo, historique */
(function(){let ch=0;if(!S.rwlog){S.rwlog=[];ch=1}S.rewards.forEach(r=>{if(r.rep===undefined){r.rep=['30 minutes de jeu','Choisir le film','Une histoire en plus','Stickers'].includes(r.t);if(r.rep&&r.done){r.done=false;r.n=1}ch=1}});if(ch)save()})();

const rwStars=n=>`${n} étoile${n>1?'s':''}`;
const rwDay=k=>items(k).reduce((n,x)=>n+(x.st||0),0);
/* Historique des étoiles : chaque gain et chaque perte, avec sa raison (enregistré par le serveur). */
const SLK={task:'Tâche faite',routine:'Routine faite',give:'Bonus',take:'Retrait',reward:'Récompense échangée',undo:'Annulation',set:'Correction'};
const slogOf=k=>(S.slog||[]).filter(x=>x.who===k);
const slTxt=x=>x.why||(x.k==='take'?'Étoiles retirées':x.k==='give'?'Étoiles données':x.d>0?'Étoiles gagnées':'Étoiles perdues');
const slEm=x=>(x.em&&x.em!=='➖')?x.em:x.k==='reward'?'🎁':x.k==='undo'||x.k==='set'?'↩️':x.d>0?'⭐':`<i class="ic i-minus sl-mi"></i>`;
const slShort=t=>sod(t)===today()?slTime(t):rwWhen(t);
const slTime=t=>{const d=new Date(t);return d.getHours()+' h '+String(d.getMinutes()).padStart(2,'0')};
const slRow=(x,mini)=>`<button class="sl-r" data-a="rwsld" data-i="${(S.slog||[]).indexOf(x)}"${mini?'':' data-from="h"'} aria-label="${esc(slTxt(x))}, ${x.d>0?'plus':'moins'} ${rwStars(Math.abs(x.d))}, ${slShort(x.at)}. Voir le détail"><span class="sl-em" aria-hidden="true">${slEm(x)}</span><span class="sl-t"><b>${esc(slTxt(x))}</b><small>${mini?slShort(x.at):`${SLK[x.k]||''}${SLK[x.k]?' · ':''}${slTime(x.at)}`}</small></span><span class="sl-d ${x.d>0?'pos':'neg'}" aria-label="${x.d>0?'plus':'moins'} ${rwStars(Math.abs(x.d))}">${x.d>0?'+':'−'}${Math.abs(x.d)}${ic('i-star',12)}</span></button>`;
/* Détail d'une ligne de l'historique (14 déc. 2026, l'utilisateur : « quand on clique dessus ça fait quoi ? on voit
   qu'il y a eu étoiles retirées, mais on connaît pas la raison ») : la raison en entier, le type, la date et l'heure
   exactes, et le solde avant → après. Ouvert depuis « Tout l'historique », la flèche y ramène. */
function slDet(i,from){const x=(S.slog||[])[+i];if(!x)return;const k=x.who,neg=x.d<0,n=Math.abs(x.d),v=Number.isFinite(x.v)?x.v:null,dt=new Date(x.at);
const when=dt.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+' à '+slTime(x.at);
const row=(l,r)=>`<div class="tf-row sl-dr"><span class="tf-rl">${l}</span><span class="sl-dv">${r}</span></div>`;
ovSet(`<div class="scrim d" data-a="x"></div><div class="sh tf hs sld p-${k}" role="dialog" aria-modal="true" aria-labelledby="sldh"><header class="tf-bar">${from?`<button class="tf-x" data-a="rwhist" data-p="${k}" aria-label="Retour à l’historique">${ic('i-l',17)}</button>`:`<button class="tf-x" data-a="x" aria-label="Fermer">${ic('i-x',17)}</button>`}<h2 id="sldh">${neg?'Étoiles retirées':'Étoiles gagnées'}</h2>${from?`<button class="tf-x" data-a="x" aria-label="Fermer">${ic('i-x',17)}</button>`:'<span></span>'}</header><div class="tf-b">
<div class="sld-top"><span class="sld-em" aria-hidden="true">${slEm(x)}</span><b class="sld-n ${neg?'neg':'pos'}">${neg?'−':'+'}${n}${ic('i-star',24)}</b><p class="sld-why${x.why?'':' none'}">${x.why?esc(x.why):'Aucune raison n’a été donnée.'}</p></div>
<section class="tf-g">${row('Pour',`${avs([k],24)} ${esc(PN[k])}`)}${row('Type',SLK[x.k]||(x.d>0?'Gain':'Retrait'))}${row('Quand',when)}${v!==null?row('Solde',`${v-x.d} → <b>${v}</b>${ic('i-star',13)}`):''}</section>
</div></div>`)}
function slOpen(k){const l=slogOf(k),s=S.stars[k],groups=[];l.forEach(x=>{const lab=rwWhen(x.at),g=groups.at(-1);if(g&&g.lab===lab)g.l.push(x);else groups.push({lab,l:[x]})});
const won=l.filter(x=>x.d>0&&sod(x.at)===today()).reduce((n,x)=>n+x.d,0);
ovSet(`<div class="scrim d" data-a="x"></div><div class="sh tf hs p-${k}" role="dialog" aria-modal="true" aria-labelledby="slh"><header class="tf-bar"><button class="tf-x" data-a="x" aria-label="Fermer">${ic('i-x',17)}</button><h2 id="slh">Étoiles de ${esc(PN[k])}</h2><span></span></header><div class="tf-b">
<div class="sl-top">${avs([k],56)}<div><b class="sl-n">${s}${ic('i-star',22)}</b><small>${s>1?'étoiles à dépenser':'étoile à dépenser'}${won?` · +${won} gagnées aujourd’hui`:''}</small></div></div>
${groups.length?groups.map(g=>`<div class="tf-lab">${g.lab.charAt(0).toUpperCase()+g.lab.slice(1)}</div><section class="tf-g sl-g">${g.l.map(x=>slRow(x)).join('')}</section>`).join(''):'<p class="tf-sub sl-0">Rien pour l’instant. Chaque tâche faite, chaque bonus et chaque récompense échangée s’affichera ici.</p>'}
</div></div>`)}
const rwWhen=t=>{const d=Math.round((today()-sod(t))/864e5);return d<=0?'aujourd’hui':d===1?'hier':dShort(t)};
/* récompenses en cours d'une personne : celles qu'on peut échanger d'abord, puis les plus proches */
const rwList=k=>{const s=S.stars[k];return S.rewards.filter(r=>r.who===k&&!r.done).sort((a,b)=>Math.max(0,a.cost-s)-Math.max(0,b.cost-s)||a.cost-b.cost)};

function rwCard(r){const s=S.stars[r.who],can=s>=r.cost,p=Math.min(100,Math.round(s/r.cost*100));
return `<div class="rwc${can?' ok':''}"><button class="rwc-m" data-a="rwed" data-id="${r.id}" data-lpe="rw:${r.id}" aria-label="${esc(r.t)}, ${rwStars(r.cost)}${r.rep?', plusieurs fois':''}. Modifier"><span class="rwc-em" aria-hidden="true">${r.em}</span><span class="rwc-t"><b>${esc(r.t)}</b><small>Coûte ${r.cost}${ic('i-star',12)}${r.rep?`<span aria-hidden="true">·</span><span class="rwc-rep">${ic('i-rep',12)}Plusieurs fois</span>`:''}</small></span></button>
<div class="rwc-f"><span class="rwc-bar" role="progressbar" aria-label="${esc(r.t)} : ${Math.min(s,r.cost)} étoiles sur ${r.cost}" aria-valuemin="0" aria-valuemax="${r.cost}" aria-valuenow="${Math.min(s,r.cost)}"><i style="width:${p}%"></i></span>${can?`<button class="rwc-go" data-a="rwgo" data-id="${r.id}" aria-label="Échanger ${esc(r.t)} contre ${rwStars(r.cost)}">Échanger</button>`:`<span class="rwc-need">Il manque <b>${r.cost-s}</b>${ic('i-star',12)}</span>`}</div></div>`}

function rwLane(k){const l=rwList(k),h=slogOf(k).slice(0,4),s=S.stars[k];
return `<section class="tk-lane rwl p-${k}" id="rw-${k}" aria-label="${PN[k]}, ${rwStars(s)}"><header class="rwl-h"><button class="tk-av tk-avb" data-a="pfed" data-p="${k}" aria-label="Modifier ${esc(PN[k])}">${avs([k])}</button><button class="rwl-hb" data-a="rwhist" data-p="${k}" aria-label="${PN[k]} : ${rwStars(s)} à dépenser. Voir l’historique"><span class="rwl-n"><b class="tk-name">${PN[k]}</b><span class="rwl-st" data-star="${k}">${ic('i-star',16)}<b class="r">${s}</b>à dépenser</span></span>${ic('i-r',14)}</button></header>
<div class="rwl-b" data-keep="rb-${k}">${l.map(rwCard).join('')||`<p class="rwl-e"><span class="tk-ze" aria-hidden="true">🎁</span>Pas encore de récompense. Une sortie, un jeu, un dessert&nbsp;?</p>`}<button class="rwl-add" data-a="rwnew" data-p="${k}">${ic('i-p',15)}Ajouter une récompense</button>
<div class="rwl-dl">Historique des étoiles</div>${h.length?`<div class="sl-g sl-mini">${h.map(x=>slRow(x,1)).join('')}</div><button class="rwl-all" data-a="rwhist" data-p="${k}">Tout l’historique${ic('i-r',12)}</button>`:'<p class="rwl-e sl-0">Les étoiles gagnées et dépensées s’afficheront ici.</p>'}</div></section>`}

function rewardsV(){const first=U.intro;U.intro=0;const tot=ALL.reduce((n,k)=>n+S.stars[k],0),k=location.hash.split('/')[2];
if(first&&ALL.includes(k))setTimeout(()=>{const e=document.getElementById('rw-'+k),L=document.querySelector('.tk-lanes');if(e&&L)L.scrollLeft=e.offsetLeft-L.offsetLeft-parseFloat(getComputedStyle(L).paddingLeft)});
return `<div class="view tk rwv">${vhead('Récompenses',`<span class="rw-gt"><button class="btn sec" data-a="rwgive" aria-label="Donner des étoiles">${ic('i-p',16)}<span>Donner des étoiles</span></button><button class="btn sec" data-a="rwtake" aria-label="Retirer des étoiles">${ic('i-minus2',16)}<span>Retirer des étoiles</span></button></span><button class="btn" data-a="rwnew" aria-label="Nouvelle récompense">${ic('i-giftf',16)}<span>Nouvelle récompense</span></button>`)}<div class="tk-lanes">${ALL.map(rwLane).join('')}</div></div>`}

/* fiche Famille : les 3 premières, mêmes cartes */
function rwFam(k){const l=rwList(k).slice(0,3);return (l.map(rwCard).join('')||'<p class="rwl-e"><span class="tk-ze" aria-hidden="true">🎁</span>Aucune récompense pour l’instant.</p>')+`<button class="rwl-add" data-a="rwnew" data-p="${k}">${ic('i-p',15)}Ajouter une récompense</button>`}

/* ---------- échanger ---------- */
function rwGo(id){const r=S.rewards.find(x=>x.id===id);if(!r||S.stars[r.who]<r.cost)return;const b=snap(),k=r.who;
S.stars[k]-=r.cost;(window.__SW=window.__SW||[]).push({k,d:-r.cost,w:r.t,e:r.em,kind:'reward'});(S.slog=S.slog||[]).unshift({who:k,d:-r.cost,v:S.stars[k],why:r.t,em:r.em,k:'reward',at:Date.now()});r.n=(r.n||0)+1;r.at=Date.now();if(!r.rep)r.done=true;S.rwlog.unshift({t:r.t,em:r.em,who:k,cost:r.cost,at:r.at});S.rwlog=S.rwlog.slice(0,60);save();draw();
const left=S.stars[k],un=restore(b);
cel(k,{rain:[r.em,'⭐',r.em,'✨'],k:'Récompense échangée',t:`${r.em} ${esc(r.t)}`,s:`Bien mérité, ${esc(PN[k])} !${r.rep?' Tu pourras l’avoir encore avec de nouvelles étoiles.':''}`,st:left?`Il te reste <b>${left}</b>${ic('i-star',18)}`:`Plus d’étoiles pour l’instant : tes tâches t’en rapporteront d’autres !`,undo:()=>{un();toast('Échange annulé')}});
toast(`${r.t} : échangée`,un)}

/* ---------- fiche récompense ---------- */
let RF=null;
function rwOpen(id,k){const r=id&&S.rewards.find(x=>x.id===id);RF=r?{id,t:r.t,em:r.em,emSet:1,who:[r.who],cost:r.cost,rep:!!r.rep,emo:0}:{t:'',em:'',emSet:0,who:k?[k]:[],cost:20,rep:false,emo:0};drawRF(1)}
const rfOk=F=>F.t.trim()&&F.who.length&&F.cost>0;
function drawRF(first){const F=RF,ok=rfOk(F),sc=ov.querySelector('.tf-b'),y=sc?sc.scrollTop:0,em=F.em||(F.t.trim()?rwEm(F.t):'');
const day=F.who.length===1?rwDay(F.who[0]):0;
const inner=`<header class="tf-bar"><button class="tf-x" data-a="x" aria-label="Annuler">${ic('i-x',17)}</button><h2 id="rfh">${F.id?'Modifier la récompense':'Nouvelle récompense'}</h2><button class="tf-ok" data-a="rfok" ${ok?'':'disabled'}>${F.id?'OK':'Ajouter'}</button></header><div class="tf-b">
<section class="tf-g tf-tt"><button class="tf-emw em-ed${em?'':' e0'}" data-a="rfem" aria-expanded="${!!F.emo}" aria-label="${em?'Changer l’emoji ('+em+')':'Choisir un emoji'}"><span class="em-v">${em||ic('i-gift',20)}</span><i class="em-b" aria-hidden="true"><svg class="em-pn" viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(45 12 12)"><rect x="9" y="1.5" width="6" height="3.6" rx="1.4" fill="currentColor"/><rect x="9" y="6.3" width="6" height="11" fill="currentColor"/><path d="M9 18.6h6l-3 4.4z" fill="currentColor"/></g></svg></i></button><input data-rf="t" placeholder="Ex. : 30 min de jeu, sortie au parc…" value="${esc(F.t)}" aria-label="Titre" maxlength="60" autocomplete="off"></section>
${F.emo?ekPanel({ctx:'r',cur:em,act:'rfemv',base:RWEMO,title:F.t}):''}
<div class="tf-lab">Pour</div><section class="tf-g"><div class="tf-who" role="group" aria-label="Personnes">${P.map(([q,nm])=>`<button class="p-${q}" aria-pressed="${F.who.includes(q)}" data-a="rfw" data-p="${q}"><span class="tf-av">${avs([q])}<i>${ic('i-ok',12)}</i></span><small>${nm}</small></button>`).join('')}</div>${F.who.length?F.who.length>1?'<p class="tf-sub">Une récompense par personne : chacune avance avec ses propres étoiles.</p>':'':`<p class="tf-sub">${F.id?'Choisis une personne.':'Choisis au moins une personne.'}</p>`}</section>
<div class="tf-lab">Coût</div><section class="tf-g">${wheel('rfc',5,500,5,F.cost,'étoiles','Coût en étoiles')}${day?`<p class="tf-sub">${esc(PN[F.who[0]])} gagne jusqu’à ${day} étoiles par jour avec ses routines et ses tâches : environ ${Math.max(1,Math.ceil(F.cost/day))} jour${Math.ceil(F.cost/day)>1?'s':''} pour l’obtenir.</p>`:''}</section>
<div class="tf-lab">Après l’échange</div><section class="tf-g"><button class="tf-row" role="switch" aria-checked="${F.rep}" data-a="rfrep"><span class="tf-ico" style="--b:#34C759">${ic('i-rep',17)}</span><span class="tf-rl">Plusieurs fois</span><i class="tsw" aria-hidden="true"></i></button><p class="tf-sub">${F.rep?'Reste dans la liste après chaque échange : on peut l’avoir encore, par exemple « 30 min d’écran ».':'Disparaît une fois échangée, par exemple un jouet.'}</p></section>
${F.id?`<button class="dl" data-a="rfdel">Supprimer la récompense</button>`:''}</div>`;
const cur=ov.querySelector('.sh.rf');if(first||!cur)ovSet(`<div class="scrim d" data-a="x"></div><div class="sh tf rf" role="dialog" aria-modal="true" aria-labelledby="rfh">${inner}</div>`);else cur.innerHTML=inner;
const b2=ov.querySelector('.tf-b');b2.scrollTop=y;wheelsInit(ov);if(first&&!F.id)ov.querySelector('[data-rf=t]').focus()}
WH.rfc=v=>{if(RF){RF.cost=v;drawRF()}};
function rfSave(){const F=RF;if(!rfOk(F))return;const b=snap(),em=F.em||rwEm(F.t),t=F.t.trim();
if(F.id){const r=S.rewards.find(x=>x.id===F.id);Object.assign(r,{t,em,who:F.who[0],cost:F.cost,rep:F.rep});save();close();RF=null;draw();toast('Récompense modifiée',restore(b));return}
F.who.forEach((k,i)=>S.rewards.push({id:'w'+Date.now()+i,t,em,who:k,cost:F.cost,rep:F.rep,done:false,n:0,at:0}));save();close();RF=null;draw();
toast(F.who.length>1?`${t} : ajoutée pour ${F.who.length} personnes`:`${t} : ajoutée pour ${PN[F.who[0]]}`,restore(b))}

/* ---------- donner ou retirer des étoiles ---------- */
let GS=null;
function gsOpen(neg){GS={who:[],n:5,neg:!!neg,why:''};drawGS(1)}
function drawGS(first){const F=GS,sc=ov.querySelector('.tf-b'),y=sc?sc.scrollTop:0,d=F.neg?-F.n:F.n,ok=F.who.length>0;
const rows=F.who.map(k=>{const a=S.stars[k],z=Math.max(0,a+d);return `<div class="gs-r p-${k}" role="group" aria-label="${PN[k]} : ${a} étoiles, puis ${z}">${avs([k])}<b aria-hidden="true">${PN[k]}</b><span class="gs-v" aria-hidden="true">${a}<span class="gs-ar">→</span><strong class="${d<0?'neg':'pos'}">${z}</strong>${ic('i-star',13)}</span></div>`}).join('');
const inner=`<header class="tf-bar"><button class="tf-x" data-a="x" aria-label="Annuler">${ic('i-x',17)}</button><h2 id="gsh">${F.neg?'Retirer des étoiles':'Donner des étoiles'}</h2><button class="tf-ok" data-a="gsok" ${ok?'':'disabled'}>${F.neg?'Retirer':'Donner'}</button></header><div class="tf-b">
<div class="seg tf-k" role="radiogroup" aria-label="Donner ou retirer">${[[0,'Donner','i-p'],[1,'Retirer','i-minus']].map(([v,n,i])=>`<button role="radio" class="${+F.neg===v?'on':''}" aria-checked="${+F.neg===v}" data-a="gsm" data-v="${v}">${ic(i,15)}${n}</button>`).join('')}</div>
<p class="tf-hint">${F.neg?'Pour corriger une erreur ou après un écart. Le total ne descend jamais sous zéro.':'Pour un geste qui n’est pas une tâche : une bonne note, un coup de main, de la gentillesse.'}</p>
<div class="tf-lab">À qui</div><section class="tf-g"><div class="tf-who" role="group" aria-label="Personnes">${P.map(([q,nm])=>`<button class="p-${q}" aria-pressed="${F.who.includes(q)}" data-a="gsw" data-p="${q}"><span class="tf-av">${avs([q])}<i>${ic('i-ok',12)}</i></span><small>${nm}</small></button>`).join('')}</div>${ok?'':'<p class="tf-sub">Choisis une ou plusieurs personnes.</p>'}</section>
<div class="tf-lab">Combien</div><section class="tf-g">${wheel('gsn',1,100,1,F.n,'étoiles','Nombre d’étoiles')}</section>
<div class="tf-lab">Pourquoi <span class="tf-opt">(facultatif)</span></div><section class="tf-g"><input class="gs-why" data-gs="why" placeholder="${F.neg?'Ex. : erreur de saisie':'Ex. : a aidé sa sœur'}" value="${esc(F.why)}" aria-label="Pourquoi (facultatif)" maxlength="60" autocomplete="off"></section>
${ok?`<div class="tf-lab">Avant → après</div><section class="tf-g gs-t" aria-label="Avant et après">${rows}</section>`:''}</div>`;
const cur=ov.querySelector('.sh.gs');if(first||!cur)ovSet(`<div class="scrim d" data-a="x"></div><div class="sh tf gs" role="dialog" aria-modal="true" aria-labelledby="gsh">${inner}</div>`);else cur.innerHTML=inner;
ov.querySelector('.tf-b').scrollTop=y;wheelsInit(ov)}
WH.gsn=v=>{if(GS){GS.n=v;drawGS()}};
function gsSave(){const F=GS;if(!F.who.length)return;const b=snap(),d=F.neg?-F.n:F.n,w=F.why.trim();window.__SW=window.__SW||[];S.slog=S.slog||[];
F.who.forEach(k=>{const a=S.stars[k],z=Math.max(0,a+d);S.stars[k]=z;if(z!==a){const e={k,d:z-a,w:w||null,e:F.neg?null:'⭐',kind:F.neg?'take':'give'};window.__SW.push(e);S.slog.unshift({who:k,d:z-a,v:z,why:w,em:e.e,k:e.kind,at:Date.now()})}});save();close();GS=null;draw();
F.who.forEach(k=>document.querySelectorAll(`[data-star="${k}"]`).forEach(s=>{s.classList.remove('bump');void s.offsetWidth;s.classList.add('bump')}));
const names=F.who.map(k=>PN[k]),who=names.length>1?names.slice(0,-1).join(', ')+' et '+names.at(-1):names[0];
toast(`${d>0?'+':'−'}${F.n} ${F.n>1?'étoiles':'étoile'} ${d>0?'pour':'à'} ${who}${F.why.trim()?' · '+F.why.trim():''}`,restore(b))}

/* ---------- actions ---------- */
function rwAct(a,t){const v=t.dataset.v;
if(a==='rwgo')return rwGo(t.dataset.id);
if(a==='rwnew')return rwOpen(null,t.dataset.p||(U.route==='family'?U.fp:null));
if(a==='rwed')return rwOpen(t.dataset.id);
if(a==='rwgive')return gsOpen();if(a==='rwtake')return gsOpen(1);if(a==='rwhist')return slOpen(t.dataset.p);if(a==='rwsld')return slDet(t.dataset.i,t.dataset.from)}
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a,v=t.dataset.v;
if(RF&&ov.querySelector('.sh.rf')&&a.startsWith('rf')){const F=RF;
 if(a==='rfok')return rfSave();
 if(a==='rfrep')F.rep=!F.rep;
 else if(a==='rfem')F.emo=!F.emo;
 else if(a==='rfemv'){F.em=v;F.emSet=1;F.emo=0}
 else if(a==='rfw'){const k=t.dataset.p;if(F.id)F.who=[k];else F.who=F.who.includes(k)?F.who.filter(x=>x!==k):ALL.filter(x=>x===k||F.who.includes(x))}
 else if(a==='rfdel'){const b=snap(),r=S.rewards.find(x=>x.id===F.id);S.rewards=S.rewards.filter(x=>x.id!==F.id);save();close();RF=null;draw();toast(`${r.t} : supprimée`,restore(b));return}
 drawRF();return}
if(GS&&ov.querySelector('.sh.gs')&&a.startsWith('gs')){const F=GS;
 if(a==='gsok')return gsSave();
 if(a==='gsm')F.neg=v==='1';
 else if(a==='gsw'){const k=t.dataset.p;F.who=F.who.includes(k)?F.who.filter(x=>x!==k):ALL.filter(x=>x===k||F.who.includes(x))}
 drawGS();return}});
document.addEventListener('input',e=>{const d=e.target.dataset;
if(d.rf==='t'&&RF){RF.t=e.target.value;if(!RF.emSet){const em=RF.t.trim()?rwEm(RF.t):'',w=ov.querySelector('[data-a=rfem]');if(w){w.querySelector('.em-v').innerHTML=em||ic('i-gift',20);w.classList.toggle('e0',!em)}}const b=ov.querySelector('.tf-ok');if(b)b.disabled=!rfOk(RF)}
else if(d.gs==='why'&&GS)GS.why=e.target.value});
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(RF&&e.target.dataset.rf==='t'){e.preventDefault();rfSave()}else if(GS&&e.target.dataset.gs==='why'){e.preventDefault();gsSave()}});
if(U.route==='rewards')draw(0);
