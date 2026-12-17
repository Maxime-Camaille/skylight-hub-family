<div align="center">

<img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/icon.png" width="112" alt="">

# Skylight Hub Family

**L'écran familial pour Home Assistant.**<br>
Agendas, tâches, repas et récompenses de toute la famille, sur une tablette au mur.

[![Version](https://img.shields.io/github/v/release/Maxime-Camaille/skylight-hub-family?label=version&color=8b5cf6)](https://github.com/Maxime-Camaille/skylight-hub-family/releases)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.10%2B-41bdf5?logo=homeassistant&logoColor=white)](https://www.home-assistant.io)
![100 % local](https://img.shields.io/badge/donn%C3%A9es-100%20%25%20locales-34c759)
![Français](https://img.shields.io/badge/langue-fran%C3%A7ais-lightgrey)

[Installation](#installation) · [Les écrans](#les-écrans) · [Questions](#questions) · [Signaler un problème](https://github.com/Maxime-Camaille/skylight-hub-family/issues)

<img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/apercu.gif" width="760" alt="Aperçu : le bonjour, puis l'accueil, le calendrier, les tâches, les repas, les récompenses et les deux styles">

</div>

> [!NOTE]
> Ce projet évolue activement et a d'abord été conçu pour ma propre famille. S'il vous est utile, n'hésitez pas à l'utiliser et à donner votre avis !

## C'est quoi ?

Une application plein écran qui s'ajoute à Home Assistant, pensée pour une tablette posée ou accrochée au mur : iPad, vieille tablette Android, écran tactile…

- 🗓️ **Les agendas de toute la famille**, reliés à vos calendriers iCloud, Google ou locaux
- ✅ **Tâches et routines** par personne, avec des étoiles à gagner
- 🍝 **Les repas de la semaine**, avec vos plats préférés sous la main
- 🎁 **Des récompenses** à échanger contre les étoiles
- 🌙 **Un écran de veille** quand personne n'y touche
- ✨ **Deux styles** au choix : Apple ou Skylight, mêmes données
- 🔒 **Tout reste chez vous** : aucun compte, aucun service en ligne

## Les écrans

### Accueil

La journée de chacun d'un coup d'œil : le prochain rendez-vous, la météo, le repas, les routines en cours, le champion d'hier et ce qui arrive bientôt.

<img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/apple-accueil.gif" width="680" alt="Accueil en style Apple">

<details><summary>Voir en style Skylight</summary><br><img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/skylight-accueil.png" width="680" alt="Accueil en style Skylight"></details>

### Calendrier

Jour, semaine ou mois. Chaque personne a sa couleur. Un rendez-vous à plusieurs apparaît une seule fois, dans l'agenda de chacun.

<img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/apple-calendrier.gif" width="680" alt="Calendrier en style Apple">

<details><summary>Voir en style Skylight</summary><br><img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/skylight-calendrier.png" width="680" alt="Calendrier en style Skylight"></details>

### Tâches

Une colonne par personne, des routines du matin et du soir, des tâches libres pour le premier qui les fait. Chaque tâche cochée rapporte des étoiles, et la dernière de la journée se fête.

<img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/apple-taches.gif" width="680" alt="Tâches en style Apple">

<details><summary>Voir en style Skylight</summary><br><img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/skylight-taches.png" width="680" alt="Tâches en style Skylight"></details>

### Repas

La semaine en cours et la suivante. On choisit un plat parmi les siens, on glisse un repas d'un jour à l'autre, on prévoit les restes.

<img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/apple-repas.gif" width="680" alt="Repas en style Apple">

<details><summary>Voir en style Skylight</summary><br><img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/skylight-repas.png" width="680" alt="Repas en style Skylight"></details>

### Récompenses

Les étoiles gagnées s'échangent contre ce que vous avez décidé ensemble. L'historique dit d'où vient chaque étoile.

<img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/apple-recompenses.gif" width="680" alt="Récompenses en style Apple">

<details><summary>Voir en style Skylight</summary><br><img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/skylight-recompenses.png" width="680" alt="Récompenses en style Skylight"></details>

### Écran de veille

Quand personne n'y touche, l'écran passe en veille : l'heure, la météo, les prochains rendez-vous. On glisse pour changer de cadran, on touche pour revenir.

<img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/apple-veille.gif" width="680" alt="Écran de veille en style Apple">

<details><summary>Voir en style Skylight</summary><br><img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/skylight-veille.png" width="680" alt="Écran de veille en style Skylight"></details>

### Deux styles

Apple ou Skylight : on choisit au premier lancement et on change quand on veut dans les Réglages. Les données sont les mêmes ; une tâche ajoutée dans un style apparaît dans l'autre.

<img src="https://raw.githubusercontent.com/Maxime-Camaille/skylight-hub-family/main/docs/media/deux-styles.gif" width="680" alt="Passage du style Apple au style Skylight">

## Installation

Il faut **Home Assistant 2026.10 ou plus récent**.

[![Ouvrir dans la Marketplace de Home Assistant](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Maxime-Camaille&repository=skylight-hub-family&category=integration)

1. Touchez le bouton ci-dessus : la page de **Skylight Hub Family** s'ouvre dans la Marketplace de votre Home Assistant. Touchez **Installer** : Home Assistant installe et ajoute l'intégration tout seul.
2. **Skylight Hub** apparaît dans la barre latérale : un accueil guidé vous accompagne (famille, personnes, calendriers, style).

<details><summary>Installation manuelle</summary><br>

1. Dans la **Marketplace**, ajoutez ce dépôt comme dépôt personnalisé : `https://github.com/Maxime-Camaille/skylight-hub-family`, catégorie **Intégration**, puis installez-le.
2. Si Skylight Hub n'apparaît pas dans la barre latérale : **Paramètres › Appareils et services › Ajouter une intégration** › « Skylight Hub Family ».

Sans la Marketplace : copiez le dossier `custom_components/skylight_hub_family/` dans le dossier `custom_components/` de Home Assistant, redémarrez, puis faites l'étape 2.

</details>

## Questions

<details><summary>Où sont mes données ?</summary><br>

Dans votre Home Assistant, dans un seul fichier : `.storage/skylight_hub_family.data`. L'application n'appelle aucun service extérieur : pas de compte, pas de statistiques, polices incluses. La météo vient de l'entité météo de Home Assistant.

</details>

<details><summary>Quels calendriers puis-je relier ?</summary><br>

Ceux que Home Assistant connaît déjà : iCloud (CalDAV), Google ou local. Vous pouvez aussi en créer un depuis l'accueil guidé. L'application lit les rendez-vous, et peut en créer, modifier et supprimer.

</details>

<details><summary>Est-ce que l'application crée des entités ?</summary><br>

Non. Profils, tâches, repas, étoiles et réglages restent dans le fichier de l'application. Seuls les calendriers sont des calendriers Home Assistant, pour rester de vrais calendriers.

</details>

<details><summary>Une mise à jour efface-t-elle mes données ?</summary><br>

Non. Une mise à jour remplace seulement le code. Pour tout effacer volontairement : **Réglages › Repartir de zéro**.

</details>

<details><summary>Comment l'afficher en plein écran ?</summary><br>

Activez **Plein écran** dans les Réglages de l'application : la barre latérale de Home Assistant disparaît, sans module à installer.

</details>

<details><summary>Et si je désinstalle ?</summary><br>

Supprimer l'intégration retire le panneau, efface les données de l'application et les calendriers locaux qu'elle a créés. Vos calendriers iCloud, Google et ceux qui existaient avant ne sont jamais touchés.

</details>
