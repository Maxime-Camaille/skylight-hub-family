/* Thème « Apple » — l'application façon iPadOS / iOS 26 (Liquid Glass).
 *
 * Ce thème n'habille pas les cartes Skylight : c'est une application complète,
 * servie depuis `../apple/` (index.html, css/, js/, assets/). Le panneau
 * l'affiche dans un cadre de même origine qui occupe tout le panneau, et lui
 * passe la connexion Home Assistant (voir `_paintApp()` dans panel.js et
 * `apple/js/ha-bridge.js`).
 *
 * Données : EXACTEMENT les mêmes que Skylight (même stockage, mêmes commandes
 * `skylight_hub_family/*`, même format). On bascule d'un thème à l'autre sans
 * rien perdre.
 *
 * Isolation : rien de ce thème n'entre dans le shadow root du panneau ni dans
 * les cartes. `skylight.js` et les cartes ne sont jamais touchés.
 */

export const APPLE = {
  id: 'apple',
  name: 'Apple',
  description: 'L’application façon iPadOS et iOS 26 : Liquid Glass, Accueil, veille, calendrier Jour, Semaine et Mois.',
  status: 'ready',
  /* Application complète : le panneau ne monte aucune carte. */
  app: '/skylight-hub-family/app/apple/index.html',
  tokens: {},
  css: '',
};
