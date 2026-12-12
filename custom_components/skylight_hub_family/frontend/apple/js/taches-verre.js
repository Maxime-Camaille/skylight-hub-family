/* ===== Tâches : prototype « colonnes en verre », à comparer avec la version actuelle (9 déc. 2026).
   Demande de l'utilisateur : « je vois pas du tout d'effet de verre sur les colonnes, il me faut un prototype que je puisse
   switcher sur l'ancienne version ou celle en verre ». Référence : colonnes de Skylight en verre teinté sur une photo floutée.
   Le verre ne se voit que s'il y a quelque chose derrière : la version Verre pose un fond d'écran sous toute l'app (comme iPadOS),
   et les colonnes laissent voir ce fond, flouté et teinté de la couleur de la personne.
   Sélecteur « Actuel / Verre » dans l'en-tête de Tâches, choix dans S.set.tkv ('v1' | 'verre'). Chargé en dernier. */
/* 10 déc. 2026 : le verre devient LE style des colonnes (« maintenant qu'on a un style de verre bien défini, être raccord partout ») ;
   la version Actuel reste dans le code mais n'est plus proposée (plus de sélecteur), et Récompenses prend les mêmes colonnes. */
S.set.tkv='verre';
const tkSw=()=>`<div class="seg tksw" role="group" aria-label="Version des tâches">${[['v1','Actuel'],['verre','Verre']].map(([v,n])=>`<button data-a="tkv" data-v="${v}" class="${S.set.tkv===v?'on':''}" aria-pressed="${S.set.tkv===v}">${n}</button>`).join('')}</div>`;
{const tv0=VIEWS.tasks;VIEWS.tasks=()=>{let h=tv0();if(S.set.tkv==='verre')h=h.replace('<div class="view tk">','<div class="view tk tkg">');return h}}
/* le fond d'écran : seulement sur Tâches en version Verre */
function tkWall(){document.documentElement.classList.toggle('tkg',U.route==='tasks'&&S.set.tkv==='verre')}
{const rv0=VIEWS.rewards;VIEWS.rewards=()=>rv0().replace('<div class="view tk rwv">','<div class="view tk rwv tkg">')}
{const nf1=navFit;navFit=function(){nf1();tkWall()}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-a="tkv"]');if(!t||S.set.tkv===t.dataset.v)return;S.set.tkv=t.dataset.v;save();vt(()=>draw(1))});
if(U.route==='tasks')draw(1);
