/* ===== Profils : modifier une personne de la famille (10 déc. 2026).
   L'utilisateur : « en tout cas il n'y a aucune interface pour modifier les profils ! ». Chez Skylight, la section Profiles de l'app permet de
   changer le nom, la couleur et la photo ou l'avatar d'un profil (voir docs/skylight-faq.md § 2.1). Ici : Plus › Profils (liste façon Réglages),
   puis une feuille « Modifier le profil » : photo (Memoji ou photo de l'appareil), nom, couleur.
   Couleurs : 20 teintes (`PAL`), vert et bleu compris ; deux personnes n'ont jamais la même couleur. Si une personne prend le vert,
   la couleur « famille » des journées entières passe à la première couleur libre de `FAMX`. Annuler partout (snap + toast). Chargé en dernier. */
const PAL={rouge:["Rouge", ["#FFDAD7", "#A3150C", "#FF3B30"], ["#451C19", "#FFB1AB", "#FF453A"]],
 corail:["Corail", ["#FFE4DE", "#924633", "#FF7A59"], ["#47312D", "#FFBEAC", "#FF8A6B"]],
 orange:["Orange", ["#FFEACC", "#8A4B00", "#FF9500"], ["#3D2A10", "#FFC27A", "#FF9F0A"]],
 jaune:["Jaune", ["#FFF3C4", "#7A5A00", "#FFCC00"], ["#3D3310", "#FFE27A", "#FFD60A"]],
 citron:["Citron", ["#EDF4D7", "#586B1F", "#A4C639"], ["#394026", "#CAE37D", "#B5D84A"]],
 vert:["Vert", ["#D8F5DE", "#1B6E33", "#34C759"], ["#173A22", "#8EE6A8", "#30D158"]],
 sapin:["Sapin", ["#D5E8DD", "#226640", "#2E8B57"], ["#253C33", "#9BDDBE", "#4CC28A"]],
 menthe:["Menthe", ["#CCF4F2", "#006B66", "#00C7BE"], ["#294243", "#86ECE8", "#63E6E2"]],
 cyan:["Cyan", ["#D6EFF4", "#0E5F6D", "#30B0C7"], ["#12333A", "#8FE0EE", "#40C8E0"]],
 ciel:["Ciel", ["#D6EFFA", "#1D6384", "#32ADE6"], ["#2A3F49", "#99E1FF", "#64D2FF"]],
 bleu:["Bleu", ["#CCE4FF", "#0054B0", "#007AFF"], ["#193049", "#95CAFF", "#0A84FF"]],
 indigo:["Indigo", ["#DEDDFA", "#2F2C8F", "#5856D6"], ["#24234A", "#BDBBFF", "#5E5CE6"]],
 lavande:["Lavande", ["#EBE8FC", "#5E5594", "#9B8CF2"], ["#373549", "#D0CAFF", "#ABA0FF"]],
 violet:["Violet", ["#EFDCF8", "#6E2A90", "#AF52DE"], ["#33203F", "#E2B9F5", "#BF5AF2"]],
 prune:["Prune", ["#E8D8E6", "#85377A", "#8E3A82"], ["#3B2A3A", "#E1B6DB", "#C065B3"]],
 fuchsia:["Fuchsia", ["#F9D9EE", "#9B2C74", "#E040A8"], ["#44283C", "#F8B2DF", "#F05CBB"]],
 rose:["Rose", ["#FFD5DD", "#A30D2C", "#FF2D55"], ["#43202A", "#FFB0C2", "#FF375F"]],
 marron:["Marron", ["#EFE4D6", "#5E4326", "#A2845E"], ["#33291D", "#E2CBAE", "#AC8E68"]],
 ardoise:["Ardoise", ["#DEE5EB", "#425C71", "#5A7D9A"], ["#2F353C", "#BDCEDC", "#7F9FBA"]],
 graphite:["Graphite", ["#E8E8E9", "#5C5C5F", "#8E8E93"], ["#343436", "#CACACD", "#98989D"]]};
/* Aucun Memoji fourni : chacun ajoute sa photo ou son Memoji depuis l’appareil. */
const MEMO={};
/* Avatars proposés (14 déc. 2026, « il faudrait qu'on se trouve une base d'image en proposition, sinon l'utilisateur n'a que dalle »).
   Les mêmes que le style Skylight, au même format (« :🦊 ») : un avatar choisi d'un côté se retrouve de l'autre. Ils s'affichent sur
   la couleur douce de la personne, comme les avatars emoji de Contacts sur iPhone. */
const AVEMO=["🦊","🐰","🐼","🦄","🐶","🐱","🐸","🐨","🦁","🐵","🐯","🐷","🐻","🐧","🐙","🦋","🐢","🐳"];
const pfPics=img=>{const l=AVEMO.map(e=>':'+e);return img&&!l.includes(img)?[img,...l]:l};
const PDEF={m:'orange',t:'violet',o:'cyan',e:'rose'};
const PN0=Object.assign({},PN);
/* profils par défaut ; refait après « Réinitialiser les données », qui remplace S */
function profInit(){if(!S.prof)S.prof={};ALL.forEach(k=>{const p=S.prof[k]=S.prof[k]||{};if(!p.n)p.n=PN0[k];if(!p.col)p.col=PDEF[k]||(window.HA&&HA.palOf?HA.palOf(p):'bleu');if(!p.img)p.img=MEMO[k]})}
profInit();
const profDark=()=>TH==='dark'||(TH==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);
function applyProf(){profInit();const d=profDark(),st=document.documentElement.style;
 ALL.forEach(k=>{const p=S.prof&&S.prof[k];if(!p)return;PN[k]=p.n;const e=P.find(x=>x[0]===k);if(e)e[1]=p.n;IMG[k]=p.img||MEMO[k];
  const c=(PAL[p.col]||PAL[PDEF[k]]||PAL.bleu)[d?2:1];st.setProperty(`--${k}-t`,c[0]);st.setProperty(`--${k}-k`,c[1]);st.setProperty(`--${k}-c`,c[2])});
 const f=PAL[famCol()][d?2:1];st.setProperty('--f-t',f[0]);st.setProperty('--f-k',f[1]);st.setProperty('--f-c',f[2])}
/* couleur « famille » (journées entières à plusieurs) : le vert, sauf si une personne l'a choisi (10 déc. 2026, l'utilisateur :
   « tant pis si quelqu'un choisit le vert, tu utiliseras une autre couleur ») ; alors la première couleur libre de FAMX */
const FAMX=['vert','prune','ardoise','lavande','marron','corail','sapin'];
function famCol(ex){const used=ALL.map(k=>ex&&ex.k===k?ex.col:S.prof[k].col);return FAMX.find(c=>!used.includes(c))||'vert'}
{const d0=draw;draw=function(...a){applyProf();return d0.apply(this,a)}}
{const a0=applyTheme;applyTheme=function(...a){const r=a0.apply(this,a);applyProf();return r}}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyProf);

/* Plus › Profils : la ligne « Famille » de Plus devient « Profils » (avatars + prénoms) et ouvre la liste. */
MSUB.profils=['Profils','i-pers','#8E8E93'];
const muProf=()=>`<section class="grp" aria-label="Membres de la famille"><div class="card lst st">${ALL.map(k=>`<button class="row prf-r p-${k}" data-a="pfed" data-p="${k}"><span class="prf-av">${avs([k])}</span><b>${esc(PN[k])}<small><i class="prf-dot" aria-hidden="true"></i>${PAL[S.prof[k].col][0]}</small></b>${ic('i-r',13)}</button>`).join('')}</div><p class="gf">Le nom, la photo et la couleur d’une personne changent partout : agenda, tâches, récompenses, repas et veille. Deux personnes n’ont jamais la même couleur.${famCol()!=='vert'?` Le vert étant pris, les journées passées en famille sont en ${PAL[famCol()][0].toLowerCase()}.`:''}</p></section>`;
{const mv0=moreV;moreV=function(){if(U.sub==='profils')return `<div class="view plus sub"><header class="vh"><div><a class="kick bk" href="#/more">${ic('i-l',14)}Réglages</a><h1 class="r">Profils</h1></div></header>${muProf()}</div>`;
 return mv0().replace(/<a class="row st-fam" href="#\/family">/,'<a class="row st-fam" href="#/more/profils">').replace('<b>Famille<small>','<b>Profils<small>').replace(/<a class="row" href="#\/more\/profils">.*?<\/a>/,'')}}
VIEWS.more=moreV;
/* fiche Famille : bouton « Modifier » dans l'en-tête */
{const fv0=familyV;familyV=function(){return fv0().replace(/(<header class="vh"><div><div class="kick">La famille<\/div><h1 class="r">[^<]*<\/h1><\/div>)/,`$1<button class="btn sec prf-edit" data-a="pfed" data-p="${U.fp}" aria-label="Modifier le profil de ${esc(PN[U.fp])}">${ic('i-pen',15)}<span>Modifier</span></button>`)};VIEWS.family=familyV}

/* ---------- feuille « Modifier le profil » ---------- */
let PF=null;
/* ouverture façon iPadOS 26 : la feuille sort de ce qu'on a touché (ligne de la liste, bouton Modifier) et y rentre à la fermeture ;
   avant, c'était le fondu générique des feuilles (l'utilisateur : « c'est quoi cette vieille animation ? ») */
function pfOpen(k,src){const p=S.prof[k];PF={k,n:p.n,col:p.col,img:p.img,cals:window.HAPROF?HAPROF.cals(k):null,pos:ALL.indexOf(k)};drawPF(1);const sh=ov.querySelector('.sh.pf');
 /* sur tablette ET sur téléphone : la feuille sort de ce qu'on a touché (on mesure sa place finale sans animation) */
 if(src&&sh){sh.style.animation='none';const r=src.getBoundingClientRect(),q=sh.getBoundingClientRect();sh.style.animation='';
  sh.style.setProperty('--zb',getComputedStyle(sh).transform==='none'?'translate(0,0)':(innerWidth>820?'translate(-50%,-50%)':'translateX(-50%)'));
  sh.style.setProperty('--zx',Math.round(r.left+r.width/2-(q.left+q.width/2))+'px');sh.style.setProperty('--zy',Math.round(r.top+r.height/2-(q.top+q.height/2))+'px');
  sh.style.setProperty('--zs',Math.max(.1,Math.min(.5,r.height/q.height)).toFixed(3));sh.classList.add('zm');anc(src)}}
function drawPF(first){const F=PF,ok=F.n.trim().length>0,taken=Object.fromEntries(ALL.filter(q=>q!==F.k).map(q=>[S.prof[q].col,q])),pal=PAL[F.col][profDark()?2:1];
 const pics=pfPics(F.img);
 const inner=`<header class="tf-bar"><button class="tf-x" data-a="x" aria-label="Annuler">${ic('i-x',17)}</button><h2 id="pfh">Modifier le profil</h2><button class="tf-ok" data-a="pfok" ${ok?'':'disabled'}>OK</button></header><div class="tf-b">
<div class="prf-hero" style="--pc:${pal[2]};--pt:${pal[0]}"><span class="prf-big">${F.img?faceIn(F.img):`<b class="avi" aria-hidden="true">${esc((F.n.trim()||'?').charAt(0).toUpperCase())}</b>`}</span><b>${esc(F.n.trim()||'Sans nom')}</b></div>
<div class="tf-lab">Photo</div><section class="tf-g"><div class="prf-pics" role="radiogroup" aria-label="Photo">${pics.map((s,i)=>`<button role="radio" aria-checked="${F.img===s}" data-a="pfimg" data-v="${i}" aria-label="${s[0]===':'?'Avatar '+s.slice(1):'Photo de l’appareil'}">${faceIn(s)}</button>`).join('')}<label class="prf-up" aria-label="Choisir une photo">${ic('i-cam',20)}<input type="file" accept="image/*" data-pf="up" hidden></label></div><p class="tf-sub">Un avatar, ou une photo de l’appareil (recadrée en rond).</p></section>
<div class="tf-lab">Nom</div><section class="tf-g"><input data-pf="n" value="${esc(F.n)}" aria-label="Nom" maxlength="24" autocomplete="off" placeholder="Prénom"></section>
<div class="tf-lab">Place dans les colonnes</div><section class="tf-g"><div class="prf-pos"><button data-a="pfmv" data-v="-1" ${F.pos<=0?'disabled':''} aria-label="Vers la gauche">${ic('i-l',15)}<span>Gauche</span></button><b aria-live="polite">${F.pos+1}<small> sur ${ALL.length}</small></b><button data-a="pfmv" data-v="1" ${F.pos>=ALL.length-1?'disabled':''} aria-label="Vers la droite"><span>Droite</span>${ic('i-r',15)}</button></div><p class="tf-sub">L’ordre des colonnes dans Tâches et Récompenses, de gauche à droite.</p></section>
<div class="tf-lab">Couleur</div><section class="tf-g"><div class="prf-cols" role="radiogroup" aria-label="Couleur">${Object.entries(PAL).map(([id,[nm,l,d]])=>{const c=(profDark()?d:l)[2],who=taken[id];return `<button role="radio" aria-checked="${F.col===id}" data-a="pfcol" data-v="${id}" style="--q:${c}" ${who?'disabled':''} aria-label="${nm}${who?', déjà pris par '+esc(PN[who]):''}"><i>${who?avs([who]):F.col===id?ic('i-ok',14):''}</i><small>${nm}</small></button>`}).join('')}</div><p class="tf-sub">Une couleur déjà prise affiche le Memoji de la personne qui l’a.${famCol(F)!=='vert'?` Le vert sera alors pris : les journées passées en famille seront en ${PAL[famCol(F)][0].toLowerCase()}.`:''}</p></section>${F.cals?`<div class="tf-lab">Calendrier</div>${(()=>{const G=HAPROF.groups(F.k);return G.length?G.map(g=>`<div class="tf-lab pf-acc">${HAPROF.head(g.s)}</div><section class="tf-g pf-cals">${g.rows.map(c=>{const on=F.cals.includes(c.id);return `<button class="tf-row" role="checkbox" aria-checked="${on}" data-a="pfcal" data-v="${esc(c.id)}">${HAPROF.tile(g.s)}<span class="tf-rl">${esc(c.n)}<small>${esc(HAPROF.sub(c.own))}</small></span>${on?`<span class="pf-ck">${ic('i-ok',15)}</span>`:''}</button>`}).join('')}</section>`).join(''):`<section class="tf-g pf-cals"><p class="tf-sub" style="margin:12px 0">Aucun calendrier dans Home Assistant.</p></section>`})()}<p class="tf-sub">Ses rendez-vous s’affichent dans l’app, à sa couleur. Pour relier un compte Apple ou Google : Paramètres de Home Assistant › Appareils et services › Ajouter une intégration (CalDAV pour Apple, Google Agenda).</p>`:''}</div>`;
 const cur=ov.querySelector('.sh.pf');if(first||!cur)ovSet(`<div class="scrim d" data-a="x"></div><div class="sh tf pf" role="dialog" aria-modal="true" aria-labelledby="pfh">${inner}</div>`);else{const y=cur.querySelector('.tf-b').scrollTop;cur.innerHTML=inner;cur.querySelector('.tf-b').scrollTop=y}}
function pfSave(){const F=PF;if(!F||!F.n.trim())return;const b=snap(),p=S.prof[F.k],old=p.n,moved=F.pos!==ALL.indexOf(F.k);p.n=F.n.trim();p.col=F.col;p.img=F.img;if(moved)pfMove(F.k,F.pos);
 if(F.cals&&window.HAPROF){const was=HAPROF.cals(F.k)||[];if(was.join('|')!==F.cals.join('|'))HAPROF.save(F.k,F.cals.slice())}save();close();PF=null;draw();toast(old!==p.n?`${old} s’appelle maintenant ${p.n}`:moved?`Colonne de ${p.n} déplacée`:`Profil de ${p.n} modifié`,restore(b))}
/* Ordre des colonnes (14 déc. 2026, « décaler une personne à gauche ou à droite », dans les deux styles) : on réordonne P et ALL
   sur place (tout le reste de l'app les lit), l'enregistrement écrit le même champ `ord` que le style Skylight. */
function pfMove(k,to){const i=ALL.indexOf(k);if(i<0||to===i)return;const e=P.splice(P.findIndex(x=>x[0]===k),1)[0];P.splice(to,0,e);ALL.splice(0,ALL.length,...P.map(x=>x[0]))}
/* Les personnes changées ailleurs (style Skylight, autre appareil) : nom, photo, couleur et ordre, sans recharger.
   Renvoie 'reset' si une personne a été ajoutée ou retirée (alors on recharge l'app). */
window.peopleSync=function(b){const np=b.P;if(np.length!==P.length||np.some(([k])=>!(k in PN)))return 'reset';
 let ch=0;np.forEach(([k,n])=>{const q=S.prof[k]=S.prof[k]||{},r=b.prof[k]||{};const col=r.col||(window.HA&&HA.palOf?HA.palOf(r):q.col);
  if(q.n!==r.n||(q.img||'')!==(r.img||'')||(col&&q.col!==col)){q.n=r.n;q.img=r.img||'';if(col)q.col=col;PN0[k]=r.n;ch=1}});
 if(np.map(x=>x[0]).join()!==ALL.join()){P.splice(0,P.length,...np.map(([k])=>[k,S.prof[k].n]));ALL.splice(0,ALL.length,...np.map(x=>x[0]));ch=1}
 if(ch)applyProf();return ch?'changed':'same'};
/* photo de l'appareil : recadrée en carré, réduite à 256 px (tient dans le stockage local) */
function pfPhoto(file){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,256,256);if(PF){PF.img=c.toDataURL('image/jpeg',.85);drawPF()}};im.src=r.result};r.readAsDataURL(file)}
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a,v=t.dataset.v;
 if(a==='pfed'){e.preventDefault();return pfOpen(t.dataset.p,t)}
 if(!PF||!ov.querySelector('.sh.pf'))return;
 if(a==='pfok')return pfSave();
 if(a==='pfcol'&&!t.disabled){PF.col=v;drawPF()}
 if(a==='pfmv'&&!t.disabled){PF.pos=Math.max(0,Math.min(ALL.length-1,PF.pos+(+v)));drawPF()}
 if(a==='pfcal'&&PF.cals){const i=PF.cals.indexOf(v);if(i>=0)PF.cals.splice(i,1);else PF.cals.push(v);drawPF()}
 if(a==='pfimg'){const pics=pfPics(PF.img);PF.img=pics[+v];drawPF()}
 if(a==='x')PF=null});
document.addEventListener('input',e=>{const t=e.target;if(PF&&t.dataset&&t.dataset.pf==='n'){PF.n=t.value;const ok=ov.querySelector('.sh.pf [data-a=pfok]');if(ok)ok.disabled=!t.value.trim();const h=ov.querySelector('.prf-hero b');if(h)h.textContent=t.value.trim()||'Sans nom'}});
document.addEventListener('change',e=>{const t=e.target;if(PF&&t.dataset&&t.dataset.pf==='up'&&t.files&&t.files[0])pfPhoto(t.files[0])});
applyProf();if(typeof route==='function'&&/^#\/more\/profils/.test(location.hash))route();else draw(1);
