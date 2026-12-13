# Skylight Hub Family

Application familiale **plein écran** pour Home Assistant : calendrier, tâches,
récompenses, repas, profils. Elle s'installe comme un panneau dans la barre
latérale, et **toutes ses données restent chez vous**.

## Ce qui la distingue

- **Aucune entité créée** : profils, tâches, routines, récompenses, repas,
  étoiles et réglages vivent dans un fichier de l'intégration
  (`.storage/skylight_hub_family.data`). Rien à créer, rien à nommer, aucun
  risque de collision avec vos entités existantes.
- **Un écran d'accueil** au premier lancement : nom de la famille, personnes,
  et pour chacune un calendrier à relier ou à créer.
- **Seuls les calendriers sont des objets de Home Assistant** — c'est voulu :
  les rendez-vous doivent rester de vrais calendriers (Google, CalDAV, local).

## Calendrier

Reliez un calendrier **Google, Apple (iCloud/CalDAV) ou local** déjà ajouté à
Home Assistant, ou créez-en un depuis le premier lancement. L'application lit
les rendez-vous et peut en **créer, modifier et supprimer** (titre, lieu,
journée entière, répétition). Pour iCloud, que Home Assistant ne sait pas
modifier, l'application parle directement au serveur d'Apple avec les
identifiants déjà enregistrés dans Home Assistant.

- **Rendez-vous à plusieurs** : une copie est créée dans le calendrier de chaque
  participant, et l'application les affiche comme un seul rendez-vous. Modifier
  ou supprimer depuis l'application met à jour toutes les copies.
- **Rappels** : Home Assistant ne les enregistre pas dans les calendriers ; ils
  sont gardés par l'application et s'affichent quand elle est ouverte.

## Confidentialité

Toutes les données de l'application (famille, profils, tâches, routines,
récompenses, repas, étoiles) restent dans
`.storage/skylight_hub_family.data` sur votre Home Assistant. L'application
n'appelle aucun service tiers : pas de CDN, pas d'analytique, polices
embarquées. Les calendriers restent ceux de Home Assistant (Google, Apple/CalDAV
ou local selon vos intégrations).

## Mises à jour

Une mise à jour remplace uniquement le code de l'intégration : le fichier
`.storage/skylight_hub_family.data` n'est pas touché, vos données restent.

## Repartir de zéro

**Réglages → « Repartir de zéro »** (dans les deux thèmes) **efface toutes les
données** de l'application (profils, tâches, routines, étoiles, récompenses,
repas, réglages) ainsi que les calendriers locaux qu'elle a créés, puis rouvre
l'accueil guidé et les tutoriels, comme une première installation. Les
calendriers iCloud, Google et ceux qui existaient avant ne sont jamais touchés.
L'action est définitive : une confirmation est demandée.

## Thèmes

Deux thèmes, mêmes données : **Apple** (Liquid Glass, iPadOS 26) et
**Skylight Calendar**. On les choisit au premier lancement, puis dans
**Réglages → Style de l'application** (thème Apple) ou **Réglages → Thème**
(thème Skylight). Une tâche, un repas ou un rendez-vous ajouté dans un thème
apparaît dans l'autre. L'architecture et les règles d'isolation sont dans
[THEMES.md](THEMES.md).

## Prérequis

- Home Assistant 2026.10 ou plus récent.
- Aucune carte externe : la vue Calendrier est intégrée à l'application.

## Installation

1. **HACS** → menu → *Dépôts personnalisés* → ajouter
   `https://github.com/Maxime-Camaille/skylight-hub-family` en catégorie
   **Intégration**.
2. Installer **Skylight Hub Family**, puis **redémarrer Home Assistant**.
3. **Réglages → Appareils et services → Ajouter une intégration →
   « Skylight Hub Family »**.
4. Une entrée **Skylight Hub** apparaît dans la barre latérale.

Installation manuelle équivalente : copier
`custom_components/skylight_hub_family/` dans le dossier `custom_components/`
de Home Assistant, puis redémarrer.

## Premier lancement

Un accueil guidé, au style Apple, demande le nom de la famille, les personnes
(prénom, couleur parmi 20) et pour chacune un calendrier à **relier** ou à
**créer** ; on peut aussi ajouter un compte iCloud ou Google. Il propose enfin
le thème. Chaque vue montre ensuite un court tutoriel la première fois ;
**Réglages → Revoir les tutoriels** les réaffiche.

La météo vient de l'entité météo de Home Assistant (aucun service internet).

## Plein écran

L'interrupteur **Plein écran** (écran Réglages) masque la barre latérale de
Home Assistant et affiche l'application comme une application. Aucun plugin
n'est nécessaire pour cela.

## Remise à zéro

Chaque nuit à 4 h, l'intégration décoche les routines terminées et retire les
tâches familiales faites. C'est une tâche planifiée de l'intégration — plus
d'automatisation Home Assistant.

## Désinstallation

Supprimer l'intégration retire le panneau et **efface les données de
l'application** (et ses sauvegardes), ainsi que les **calendriers locaux créés
par l'application**. Les calendriers Google, iCloud et les calendriers locaux
qui existaient déjà ne sont jamais touchés.
