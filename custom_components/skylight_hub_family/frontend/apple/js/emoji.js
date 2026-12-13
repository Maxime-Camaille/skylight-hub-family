/* ===== Panneau d'emoji façon clavier d'iOS (10 déc. 2026) =====
   L'utilisateur : « Skylight ouvre carrément un panneau complet d'emoji avec plusieurs catégories ; là on est limité,
   et l'algo va devoir s'étoffer en même temps ».
   - Un catalogue par catégories, chaque emoji avec ses mots-clés en français (la recherche et la suggestion automatique s'en servent).
   - ekPanel(contexte, emoji choisi, action, attributs) : champ de recherche, Suggestions (selon le titre puis selon le contexte),
     Récents, puis toutes les catégories ; barre de catégories en bas comme le clavier d'iOS.
   - ekAuto(titre, contexte) : l'emoji le plus probable pour un titre (tâches, plats, récompenses, rendez-vous).
   Chargé avant app.js : n'utilise rien d'app.js au chargement. */
const ekN=s=>(s||'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
/* Mots vides retirés avant de comparer (« laver ses dents » = « laver les dents » = « laver dents »). */
const EKSTOP=new Set('le la les l un une des du de d sa son ses mon ma mes ton ta tes notre nos votre vos leur leurs se s au aux a et en pour avec sur dans y il elle on je tu nous vous ils elles ce cette ces faire fait'.split(' '));
const ekK=s=>ekN(s).split(' ').filter(w=>w&&!EKSTOP.has(w)).join(' ');
const EKC=[
['mai','Maison et ménage','i-ek-mai',`🧹 balai|balayer|menage|nettoyer|poussiere|ranger|aspirateur|passer l aspirateur|aspirer
🧽 eponge|vaisselle|frotter|nettoyer|laver
🧼 savon|laver les mains|mains|lavage
🧴 creme|lotion|shampoing|gel douche
🧺 linge|lessive|panier|etendre|plier|vetements sales|machine
🫧 bulles|lessive|savon|propre
🪣 seau|serpilliere|laver le sol|sol
🧻 papier toilette|pq|rouleau
🗑️ poubelle|poubelles|dechets|sortir les poubelles|ordures
♻️ recyclage|tri|trier|recycler|verre|carton
🛏️ lit|faire son lit|draps|chambre|dormir|sieste
🛋️ canape|salon|coussins
🪑 chaise|table|mettre la table|debarrasser
🚪 porte|fermer|entree
🪟 fenetre|vitres|carreaux
🛁 bain|baignoire|salle de bain
🚿 douche|se doucher
🚽 toilettes|wc
🪥 brosse a dents|dents|se brosser les dents|laver les dents|brosser les dents
🪒 rasoir|se raser|barbe
🧸 jouets|ranger les jouets|peluche|doudou
🪴 plante|plantes|arroser|jardinage|pot
💡 lampe|ampoule|lumiere|eteindre
🔌 prise|brancher|charger|chargeur
🔋 batterie|recharger|piles
🧯 extincteur|securite
🔑 cles|clef|clé|fermer a cle
🪜 echelle|bricolage
🔨 marteau|bricolage|reparer|clou
🪛 tournevis|reparer|vis|monter
🔧 cle|reparer|plomberie|reparation
🧰 boite a outils|outils|bricolage
🪚 scie|bois|bricolage
🧲 aimant|frigo
🧊 glacons|congelateur|degivrer
❄️ congelateur|froid|neige
🧷 epingle|couture
🧵 couture|recoudre|fil|bouton
🪡 aiguille|couture|repriser
👕 t shirt|vetements|habiller|s habiller|tenue|repasser
👖 pantalon|jean|vetements
🧦 chaussettes|ranger les chaussettes|appairer
👟 chaussures|baskets|ranger les chaussures
👞 chaussures|cirer
🧥 manteau|veste|accrocher
🧤 gants|hiver
🧣 echarpe|hiver
🎒 cartable|sac|sac a dos|preparer le sac|ecole
👜 sac|sac a main
🛒 courses|supermarche|acheter|liste de courses|caddie
🧾 facture|ticket|papiers|administratif|impots
📦 colis|carton|demenagement|livraison|poste
📬 courrier|boite aux lettres|lettres
📮 poster|lettre|poste
🧳 valise|vacances|bagages|preparer la valise
🛠️ outils|bricolage|reparer|entretien
🏠 maison|a la maison|domicile|foyer
🏡 jardin|maison|exterieur
🌱 semer|potager|jardin|graines
🍂 feuilles|ramasser les feuilles|automne
⛏️ creuser|jardin
🌿 herbe|tondre|pelouse
🚗 voiture|laver la voiture|garage
🐾 animal|nourrir|litiere`],
['cui','Repas et cuisine','i-ek-cui',`🍽️ repas|table|mettre la table|diner|dejeuner|manger
🥣 bol|petit dejeuner|cereales|soupe
🍳 oeuf|oeufs|cuisine|cuisiner|poele
🥞 crepes|pancakes|gouter
🧇 gaufres|gaufre
🥐 croissant|viennoiserie|boulangerie
🥖 baguette|pain|boulangerie
🍞 pain|tartine|toast|sandwich de mie
🥪 sandwich|pique nique
🧀 fromage|raclette|fondue
🥗 salade|crudites
🍲 soupe|potee|plat mijote|pot au feu|ragout
🍜 nouilles|ramen|bouillon|pho
🍝 pates|spaghetti|bolognaise|lasagnes
🍕 pizza
🍔 burger|hamburger
🍟 frites
🌭 hot dog|saucisse
🌮 tacos
🌯 wrap|burrito
🥙 kebab|pita|falafel
🍣 sushi|japonais
🍱 bento|japonais
🍛 curry|riz au curry|indien
🍚 riz
🥘 paella|plat|cocotte
🍗 poulet|cuisse|roti
🍖 viande|cotes|barbecue
🥩 steak|boeuf|viande
🥓 bacon|lardons
🐟 poisson|saumon|cabillaud
🦐 crevettes|fruits de mer
🦪 huitres|moules|fruits de mer
🥟 raviolis|dim sum
🥫 conserve|boite
🧂 sel|assaisonner
🫕 fondue
🥧 tarte|quiche|tourte
🍰 gateau|patisserie|dessert
🎂 anniversaire|gateau d anniversaire
🧁 cupcake|muffin
🍪 cookie|biscuits|gouter
🍫 chocolat
🍬 bonbon|bonbons|sucrerie
🍭 sucette
🍩 donut|beignet
🍦 glace|creme glacee
🍨 coupe glacee|dessert
🍿 popcorn|cinema
🥛 lait|verre de lait
☕ cafe|preparer le cafe|petit dejeuner
🍵 the|tisane
🧃 jus|brique|gouter
🥤 soda|boisson
🧋 bubble tea
💧 eau|boire|bouteille|gourde|arroser
🍷 vin|apero
🍺 biere|apero
🥂 champagne|trinquer|fete
🧊 glacons
🥡 restes|a emporter|boite|tupperware
🍴 couverts|cuisine
🔪 couteau|couper|eplucher
🥄 cuillere|remuer
🫙 bocal|confiture
🍯 miel
🧈 beurre
🥜 cacahuetes|noix`],
['fru','Fruits et légumes','i-ek-fru',`🍎 pomme|pommes|fruit
🍏 pomme verte
🍐 poire
🍊 orange|clementine|mandarine
🍋 citron
🍌 banane
🍉 pasteque
🍇 raisin
🍓 fraise|fraises
🫐 myrtilles|fruits rouges
🍒 cerises
🍑 peche|abricot
🥭 mangue
🍍 ananas
🥥 noix de coco
🥝 kiwi
🍅 tomate|tomates
🥑 avocat
🍆 aubergine
🥔 pomme de terre|patates|puree
🥕 carotte|carottes
🌽 mais
🌶️ piment
🫑 poivron
🥒 concombre|courgette
🥬 salade verte|epinards|chou
🥦 brocoli|legumes
🧄 ail
🧅 oignon
🍄 champignons
🫘 haricots|lentilles
🌰 chataigne|marrons
🫛 petits pois`],
['per','Personnes et visages','i-ek-per',`😀 sourire|content|joie
😄 rire|heureux
😊 gentil|content
🥰 amour|calin|bisous
😍 adore|j adore
😎 cool|lunettes de soleil
🤩 genial|super
🥳 fete|bravo
😴 dormir|sieste|fatigue|dodo
🤒 malade|fievre
🤧 rhume|mouchoir
😷 masque|malade
🤕 blesse|bobo
😢 triste|pleurer
😡 colere|en colere
🤔 reflechir|question
🤗 calin
👋 bonjour|coucou|au revoir
👍 bravo|ok|bien
👏 applaudir|bravo
🙌 hourra|victoire
💪 muscle|force|courage|sport
🙏 merci|s il te plait
✋ stop|main
🤝 aider|accord|entraide
🧠 cerveau|reflechir|memoire
🦷 dent|dentiste|dents
👀 regarder|yeux
👂 oreille|ecouter
👃 nez|se moucher
💇 coiffeur|cheveux|coupe
💅 ongles|manucure
🧖 detente|spa
👶 bebe
🧒 enfant
👦 garcon
👧 fille
👨 papa|homme
👩 maman|femme
👴 papi|grand pere
👵 mamie|grand mere
👪 famille
👨‍👩‍👧‍👦 famille|tous ensemble
🧑‍🍳 chef|cuisinier|cuisiner
🧑‍🏫 professeur|maitresse|maitre
🧑‍⚕️ medecin|docteur
👮 police
🧑‍🚒 pompier
🧑‍🔧 reparateur|plombier
🤰 enceinte|grossesse
🫂 calin|reconfort`],
['eco','École et travail','i-ek-eco',`📚 devoirs|livres|etudier|lecons|reviser
📖 lire|lecture|livre|histoire
📕 livre|cahier
📓 cahier|carnet
📒 classeur
📝 devoir|exercices|ecrire|note|controle|examen
✏️ crayon|dessin|ecrire|devoirs
🖍️ crayons de couleur|colorier|coloriage
🖊️ stylo|signer|ecrire
✂️ ciseaux|decouper|bricolage
📏 regle|mesurer|geometrie
📐 equerre|geometrie|maths
🧮 calcul|maths|boulier|compter
🔢 nombres|chiffres|maths
🔤 alphabet|lettres|lire
🎓 diplome|ecole|etudes|bac
🏫 ecole|college|lycee|classe
🎒 cartable|rentree
🖥️ ordinateur|ecran
💻 ordinateur portable|travail|devoirs en ligne|teletravail
📱 telephone|portable|ecran
⌨️ clavier|taper
🖨️ imprimer|imprimante
📎 trombone|papiers
📌 punaise|rappel
🗂️ ranger les papiers|classement|dossiers
📅 calendrier|rendez vous|date
🗓️ planning|agenda|semaine
⏰ reveil|se lever|alarme|heure
⏱️ minuteur|chrono
💼 travail|bureau|reunion
📊 graphique|resultats
🔬 science|microscope|experience
🔭 telescope|astronomie|etoiles
🧪 experience|chimie
🌍 geographie|monde|planete
🗺️ carte|geographie
🎨 peinture|dessin|arts plastiques|colorier
🎼 solfege|musique
🧩 puzzle|jeu|reflexion`],
['act','Activités et sport','i-ek-act',`⚽ foot|football|match
🏀 basket|basketball
🏈 rugby|football americain
⚾ baseball
🎾 tennis
🏐 volley|volleyball
🏓 ping pong|tennis de table
🏸 badminton
🥊 boxe
🥋 judo|karate|arts martiaux
🤸 gym|gymnastique|roue
🧘 yoga|meditation|relaxation|calme
🏊 piscine|natation|nager
🚴 velo|cyclisme
🛹 skate
🛼 roller|patins
⛸️ patinoire|patin a glace
⛷️ ski
🏂 snowboard
🏃 courir|course|jogging|footing
🚶 marcher|promenade|balade|marche
🧗 escalade
🏇 equitation|cheval
🤾 handball
⛳ golf
🎣 peche
🏋️ musculation|sport|salle de sport
🤺 escrime
🩰 danse classique|ballet|danse
💃 danse|danser
🎹 piano|musique|solfege
🎸 guitare|musique
🎻 violon
🥁 batterie|percussions
🎺 trompette
🎷 saxophone
🪈 flute
🎤 chanter|chant|karaoke
🎧 ecouter de la musique|casque|podcast
🎵 musique|chanson
🎬 film|cinema
📺 tele|television|dessin anime|ecran
🎮 jeux video|console|manette|jouer
🕹️ jeu video|arcade
🎲 jeu de societe|des|jouer
♟️ echecs
🃏 cartes|jeu de cartes
🧩 puzzle
🪁 cerf volant
🎯 objectif|cible|flechettes
🎳 bowling
🎪 cirque
🎭 theatre
🎨 peindre|dessiner|atelier
🧶 tricot|laine
📷 photo|photographie
🏕️ camping|camper
🛝 parc|toboggan|aire de jeux
🎡 fete foraine|manege
🎢 parc d attractions
🏆 trophee|victoire|gagner|champion
🥇 medaille|premier
🎖️ medaille|recompense`],
['ani','Animaux et nature','i-ek-ani',`🐶 chien|promener le chien|toutou
🐱 chat|chaton
🐈 chat|litiere|nourrir le chat
🐕 chien|sortir le chien
🐰 lapin
🐹 hamster
🐭 souris
🐦 oiseau|perruche
🐠 poisson rouge|aquarium
🐢 tortue
🦎 lezard
🐴 cheval|poney
🐔 poule|poulailler|oeufs
🐄 vache|ferme
🐷 cochon
🐑 mouton
🦆 canard
🐝 abeille
🦋 papillon
🐞 coccinelle
🐌 escargot
🐻 ours
🐼 panda
🦁 lion|zoo
🐯 tigre
🦊 renard
🐸 grenouille
🐵 singe
🦒 girafe
🐘 elephant
🦄 licorne
🐉 dragon
🦖 dinosaure
🐬 dauphin
🐳 baleine
🌸 fleur|printemps
🌻 tournesol|fleur
🌷 tulipe|fleurs
🌹 rose|fleurs
💐 bouquet|fleurs
🌳 arbre|foret|parc
🌲 sapin|foret
🍁 automne|feuille
🌵 cactus
☀️ soleil|matin|journee|beau temps
🌤️ eclaircies|meteo
🌧️ pluie|parapluie
⛈️ orage
❄️ neige|hiver
☃️ bonhomme de neige
🌈 arc en ciel
🌙 lune|soir|nuit|coucher
⭐ etoile|etoiles
🔥 feu|cheminee
🌊 mer|vague|plage
⛰️ montagne|randonnee`],
['voy','Voyages et lieux','i-ek-voy',`🚗 voiture|conduire|trajet
🚕 taxi
🚌 bus|car|ramassage scolaire
🚎 navette
🚑 ambulance|urgences
🚒 pompiers
🚓 police
🚲 velo|bicyclette
🛴 trottinette
🏍️ moto
🚂 train|gare
🚆 train|tgv
🚇 metro
🚊 tram|tramway
✈️ avion|vol|aeroport|voyage
🚀 fusee|espace
⛵ bateau|voile
🚢 bateau|croisiere
⛽ essence|faire le plein|station
🅿️ parking|garer
🗺️ carte|itineraire|voyage
🧭 boussole|orientation
🏖️ plage|vacances|mer
🏝️ ile|vacances
🏔️ montagne|ski
🏕️ camping
🏠 maison
🏢 bureau|immeuble
🏥 hopital
🏦 banque
🏪 superette|epicerie
🏬 magasin|centre commercial|shopping
🏛️ musee|mairie
⛪ eglise|messe
🏟️ stade
🎠 manege
🏰 chateau
🗼 tour eiffel|paris
🌍 voyage|monde
🛫 depart|decollage
🛬 arrivee
🎫 billet|ticket`],
['obj','Objets','i-ek-obj',`📱 telephone|appeler
☎️ appeler|telephone fixe
📞 appel|telephoner
💻 ordinateur
⌚ montre
📷 appareil photo|photos
🎥 camera|video
🔦 lampe torche
🕯️ bougie
💊 medicament|cachet|vitamines|pilule
💉 vaccin|piqure
🩹 pansement|bobo
🩺 medecin|docteur|visite medicale|pediatre
🌡️ thermometre|temperature|fievre
🧪 analyse|prise de sang
👓 lunettes|opticien
🕶️ lunettes de soleil
💰 argent|economies|tirelire
💶 argent de poche|euros|payer
💳 carte bancaire|payer
🏷️ etiquette|prix
🎁 cadeau|surprise|offrir
🎈 ballon|fete
🔔 cloche|rappel|sonner
📣 annonce
⏳ sablier|attendre|temps
⌛ temps|minuteur
🛎️ sonnette
🔒 cadenas|fermer|verrouiller
🗝️ cle ancienne
🪞 miroir
🧸 doudou|nounours
🪀 yoyo
🧩 jeu
🎒 sac
👑 couronne|roi|reine
💎 diamant|precieux
🪥 brosse a dents
🧴 creme solaire
🪮 peigne|se coiffer|cheveux
💄 maquillage
🧢 casquette
⛱️ parasol
☂️ parapluie
🧯 extincteur`],
['fet','Fêtes et symboles','i-ek-fet',`🎉 fete|bravo|felicitations
🎊 fete|confettis
🥳 anniversaire|fete
🎂 anniversaire
🎄 noel|sapin de noel
🎅 pere noel|noel
🤶 mere noel
⛄ hiver|noel
🎃 halloween|citrouille
👻 halloween|fantome
🐣 paques|poussin
🥚 paques|oeuf
🐰 lapin de paques
💝 saint valentin|amour
❤️ coeur|amour
🧡 coeur orange
💛 coeur jaune
💚 coeur vert
💙 coeur bleu
💜 coeur violet
🖤 coeur noir
🤍 coeur blanc
✨ magique|etincelles|brillant
⭐ etoile|recompense
🌟 etoile brillante|bravo
💫 etoile filante
🔥 en feu|serie
✅ fait|termine|valide|ok
☑️ case cochee|a faire
✔️ coche|fait
❌ non|annule
❗ important|urgent
❓ question
⚠️ attention|danger
🚫 interdit
💯 cent|parfait
🔴 rouge
🟠 orange
🟡 jaune
🟢 vert
🔵 bleu
🟣 violet
🏁 arrivee|fin|termine
🚩 drapeau|objectif
🇫🇷 france|francais
🕊️ paix
☮️ paix
♻️ recyclage
💤 dodo|sommeil`]];
/* Index : emoji → mots-clés normalisés ; liste par catégorie (sans doublon dans une catégorie). */
const EKI={},EKL={};
EKC.forEach(([id,,,d])=>{EKL[id]=[];d.split('\n').forEach(l=>{l=l.trim();if(!l)return;const i=l.indexOf(' '),e=l.slice(0,i),kw=l.slice(i+1).split('|').map(ekK).filter(Boolean);if(!EKL[id].includes(e))EKL[id].push(e);(EKI[e]=EKI[e]||[]).push(...kw)})});
/* Catégories que la suggestion automatique regarde d'abord, selon le contexte. */
const EKCTX={t:['mai','eco','per','ani','act','obj','cui','voy','fet','fru'],m:['cui','fru'],r:['act','fet','cui','obj','voy','ani','per','eco'],e:['eco','act','voy','obj','per','fet','cui','ani','mai','fru']};
/* Toutes les correspondances d'un texte, de la plus probable à la moins probable.
   Mot-clé entier trouvé dans le titre (pluriel compris) : score fort, d'autant plus que le mot-clé est long (« sortir les poubelles » bat « poubelle »).
   Début de mot (≥ 4 lettres, « aspir » → aspirateur) : score faible. Bonus si l'emoji appartient aux catégories du contexte. */
function ekMatch(s,ctx){const t=' '+ekK(s)+' ';if(t.length<3)return [];const words=t.trim().split(' '),cats=EKCTX[ctx]||EKCTX.e,sc={};
 for(const e in EKI){let best=0;for(const k of EKI[e]){if(t.includes(' '+k+' ')||t.includes(' '+k+'s ')||t.includes(' '+k+'x ')){best=Math.max(best,10+k.length*2)}else if(k.length>=4&&words.some(w=>w.length>=4&&(k.startsWith(w)||w.startsWith(k)))){best=Math.max(best,3+Math.min(k.length,8))}}
  if(best){const ci=cats.findIndex(c=>EKL[c].includes(e));best+=ci<0?0:(cats.length-ci)*.6;sc[e]=best}}
 return Object.keys(sc).sort((a,b)=>sc[b]-sc[a]).map(e=>[e,sc[e]])}
/* L'emoji le plus probable, ou '' si rien n'est assez sûr (un simple début de mot ne suffit pas pour choisir à la place de la personne). */
const ekAuto=(s,ctx)=>{const m=ekMatch(s,ctx);if(!m.length||m[0][1]<12)return '';if(ctx==='m'&&!EKL.cui.includes(m[0][0])&&!EKL.fru.includes(m[0][0]))return '';return m[0][0]};
/* Récents (24 au plus), gardés avec les données de la famille. */
const ekRec=()=>(typeof S==='object'&&S&&Array.isArray(S.emr))?S.emr:[];
function ekUse(e){if(!e||typeof S!=='object'||!S)return;S.emr=[e,...ekRec().filter(x=>x!==e)].slice(0,24);if(typeof save==='function')save()}
const ekBtn=(e,cur,act,at)=>`<button data-a="${act}" data-v="${e}" ${at||''} aria-pressed="${cur===e}" aria-label="${e}">${e}</button>`;
/* Le panneau. ctx : t (tâche), m (plat), r (récompense). base : la liste courte d'avant, montrée en Suggestions. title : le titre tapé.
   auto : un bouton « Automatique » (valeur vide) en tête, pour laisser l'app choisir selon le titre. */
function ekPanel(o){const {ctx,cur,act,at,base,title,auto}=o,sug=[];
 ekMatch(title||'',ctx).slice(0,8).forEach(([e])=>{if(!sug.includes(e))sug.push(e)});(base||[]).forEach(e=>{if(!sug.includes(e))sug.push(e)});
 const ord=(EKCTX[ctx]||[]),cats=[...EKC].sort((x,y)=>{const i=ord.indexOf(x[0]),j=ord.indexOf(y[0]);return (i<0?99:i)-(j<0?99:j)}),rec=ekRec(),tabs=[['sug','Suggestions','i-sparkles'],...(rec.length?[['rec','Récents','i-clock']]:[]),...cats.map(([id,n,i])=>[id,n,i])];
 const sec=(id,n,list,pre)=>`<h4 class="ek-h" data-ekh="${id}">${n}</h4><div class="ek-r">${pre||''}${list.map(e=>ekBtn(e,cur,act,at)).join('')}</div>`;
 const autoB=auto?`<button class="ek-au" data-a="${act}" data-v="" ${at||''} aria-pressed="${!cur}" aria-label="Emoji automatique, choisi d’après le titre">${typeof ic==='function'?ic('i-sparkle',15):'✦'}<small>Auto</small></button>`:'';
 return `<section class="tf-g ekp" role="group" aria-label="Choisir un emoji" data-ekctx="${ctx}">
<label class="ek-s">${typeof ic==='function'?ic('i-find',15):''}<input class="ek-q" type="search" data-ek="1" placeholder="Rechercher un emoji" aria-label="Rechercher un emoji" autocomplete="off" enterkeyhint="search"></label>
<div class="ek-g" tabindex="-1"><div class="ek-res" hidden><h4 class="ek-h">Résultats</h4><div class="ek-r" data-ekres></div><p class="ek-none" hidden>Aucun emoji pour cette recherche.</p></div><div class="ek-all">
${sec('sug',title&&title.trim()?'Suggestions pour « '+(typeof esc==='function'?esc(title.trim()):title.trim())+' »':'Suggestions',sug.slice(0,32),autoB)}
${rec.length?sec('rec','Récents',rec):''}
${cats.map(([id,n])=>sec(id,n,EKL[id])).join('')}</div></div>
<nav class="ek-t" aria-label="Catégories d’emoji">${tabs.map(([id,n,i],j)=>`<button type="button" data-ekc="${id}" aria-label="${n}" title="${n}" class="${j?'':'on'}">${typeof ic==='function'?ic(i,17):''}</button>`).join('')}</nav></section>`}
/* Recherche dans le panneau : mise à jour sur place (pas de redessin de la feuille). */
document.addEventListener('input',e=>{const q=e.target.closest&&e.target.closest('.ek-q');if(!q)return;const p=q.closest('.ekp'),res=p.querySelector('.ek-res'),all=p.querySelector('.ek-all'),box=p.querySelector('[data-ekres]'),none=p.querySelector('.ek-none'),v=q.value.trim();
 if(!v){res.hidden=true;all.hidden=false;return}
 const ref=p.querySelector('.ek-r button[data-a]:not(.ek-au)'),act=ref?ref.dataset.a:'',di=ref&&ref.dataset.i!=null?`data-i="${ref.dataset.i}"`:'';
 const m=ekMatch(v,p.dataset.ekctx).map(x=>x[0]);/* la recherche montre aussi les débuts de mots (« pou » → poubelle, poulet) */
 const n=ekN(v);if(n.length>=2)for(const e in EKI){if(!m.includes(e)&&EKI[e].some(k=>k.split(' ').some(w=>w.startsWith(n))))m.push(e)}
 box.innerHTML=m.slice(0,64).map(e=>ekBtn(e,'',act,di)).join('');none.hidden=m.length>0;res.hidden=false;all.hidden=true;p.querySelector('.ek-g').scrollTop=0});
/* Barre des catégories : aller à la section ; la catégorie visible s'allume pendant le défilement. */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ekc]');if(!b)return;e.preventDefault();e.stopPropagation();const p=b.closest('.ekp'),g=p.querySelector('.ek-g'),q=p.querySelector('.ek-q');if(q&&q.value){q.value='';q.dispatchEvent(new Event('input',{bubbles:true}))}const h=p.querySelector(`[data-ekh="${b.dataset.ekc}"]`);if(h)g.scrollTo({top:g.scrollTop+h.getBoundingClientRect().top-g.getBoundingClientRect().top-2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});p.querySelectorAll('[data-ekc]').forEach(x=>x.classList.toggle('on',x===b));p._ekLock=Date.now()+600},true);
document.addEventListener('scroll',e=>{const g=e.target;if(!g.classList||!g.classList.contains('ek-g'))return;const p=g.closest('.ekp');if(p._ekLock&&Date.now()<p._ekLock)return;const gt=g.getBoundingClientRect().top;let cur=null;p.querySelectorAll('.ek-all [data-ekh]').forEach(h=>{if(h.getBoundingClientRect().top-gt<=8)cur=h.dataset.ekh});if(cur)p.querySelectorAll('[data-ekc]').forEach(x=>x.classList.toggle('on',x.dataset.ekc===cur))},true);
/* Chaque emoji choisi dans un panneau rejoint les Récents. */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.ekp .ek-r button[data-v]');if(b&&b.dataset.v)ekUse(b.dataset.v)},true);
/* Pendant la frappe du titre d'une tâche, l'encadré d'emoji montre l'emoji qui sera choisi automatiquement. */
document.addEventListener('input',e=>{if(!e.target.matches||!e.target.matches('[data-tf=t]')||typeof TF!=='object'||!TF||TF.em)return;const b=document.querySelector('#ov .tf-emw[data-a=tfem]');if(!b)return;const a=ekAuto(e.target.value,'t'),v=b.querySelector('.em-v');if(!v)return;v.innerHTML=a?`<span class="ek-ag">${a}</span>`:(typeof ic==='function'?ic('i-p',18):'+');b.classList.toggle('e0',!a)});
