/* Icône de la barre latérale du panneau « Skylight Hub Family ».
 *
 * Chargée au démarrage du frontend par add_extra_js_url (voir __init__.py) : un module
 * de panneau arriverait trop tard, la barre latérale étant peinte avant.
 *
 * Version monochrome de l'icône de l'application (trois cartes empilées, la dernière
 * cochée). Une seule couleur : currentColor,
 * donc thème clair/sombre et onglet actif.
 */

const SKYLIGHT_MAISON =
  'M3.35 2.51 2.96 2.62 2.61 2.81 2.30 3.07 2.05 3.38 1.86 3.73 1.74 4.12 1.70 4.52 1.70 7.53 1.74 7.93 1.86 8.32 2.05 8.67 2.30 8.98 2.61 9.24 2.96 9.43 3.06 9.46 3.09 9.37 3.17 9.17 3.36 8.81 3.49 8.62 3.74 8.31 3.90 8.15 4.21 7.90 4.40 7.77 4.76 7.59 4.96 7.50 5.35 7.38 5.57 7.34 5.97 7.30 6.08 7.29 18.77 7.29 18.77 4.52 18.73 4.12 18.62 3.73 18.43 3.38 18.17 3.07 17.86 2.81 17.51 2.62 17.12 2.51 16.72 2.47 3.75 2.47ZM5.30 8.60 4.94 8.79 4.63 9.04 4.38 9.35 4.19 9.71 4.07 10.09 4.03 10.49 4.03 13.51 4.07 13.91 4.19 14.29 4.38 14.65 4.63 14.96 4.94 15.21 5.30 15.40 5.40 15.43 5.42 15.35 5.51 15.14 5.70 14.79 5.82 14.60 6.08 14.29 6.24 14.13 6.55 13.87 6.73 13.75 7.09 13.56 7.30 13.47 7.68 13.36 7.90 13.31 8.30 13.27 8.41 13.27 20.25 13.27 20.36 13.27 20.76 13.31 20.98 13.36 21.10 13.39 21.10 10.49 21.07 10.09 20.95 9.71 20.76 9.35 20.50 9.04 20.19 8.79 19.84 8.60 19.46 8.48 19.06 8.44 6.08 8.44 5.68 8.48ZM7.63 14.57 7.28 14.76 6.97 15.02 6.71 15.33 6.52 15.68 6.41 16.07 6.37 16.47 6.37 19.48 6.41 19.88 6.52 20.27 6.71 20.62 6.97 20.93 7.28 21.19 7.63 21.38 8.02 21.49 8.41 21.53 20.25 21.53 20.65 21.49 21.04 21.38 21.39 21.19 21.70 20.93 21.95 20.62 22.14 20.27 22.26 19.88 22.30 19.48 22.30 17.77 22.18 17.94 20.14 20.13 19.88 20.34 19.57 20.48 19.23 20.54 18.90 20.51 18.58 20.39 18.30 20.19 17.21 19.17 16.99 18.91 16.85 18.60 16.80 18.26 16.83 17.93 16.95 17.61 17.15 17.33 17.41 17.12 17.72 16.98 18.05 16.92 18.39 16.95 18.71 17.07 18.98 17.27 19.13 17.40 20.28 16.17 20.54 15.95 20.85 15.81 21.18 15.75 21.52 15.79 21.84 15.91 22.11 16.10 22.28 16.31 22.26 16.07 22.14 15.68 21.95 15.33 21.70 15.02 21.39 14.76 21.04 14.57 20.65 14.46 20.25 14.42 8.41 14.42 8.02 14.46ZM8.56 18.47 8.45 18.45 8.34 18.42 8.23 18.38 8.13 18.33 8.03 18.28 7.94 18.21 7.86 18.13 7.78 18.05 7.71 17.96 7.66 17.86 7.61 17.76 7.57 17.65 7.54 17.55 7.53 17.43 7.52 17.32 7.53 17.21 7.54 17.10 7.57 16.99 7.61 16.88 7.66 16.78 7.71 16.68 7.78 16.59 7.86 16.51 7.94 16.43 8.03 16.36 8.13 16.31 8.23 16.26 8.34 16.22 8.45 16.19 8.56 16.18 8.67 16.17 13.37 16.17 13.48 16.18 13.59 16.19 13.70 16.22 13.81 16.26 13.91 16.31 14.00 16.36 14.10 16.43 14.18 16.51 14.25 16.59 14.32 16.68 14.38 16.78 14.43 16.88 14.47 16.99 14.49 17.10 14.51 17.21 14.52 17.32 14.51 17.43 14.49 17.55 14.47 17.65 14.43 17.76 14.38 17.86 14.32 17.96 14.25 18.05 14.18 18.13 14.10 18.21 14.00 18.28 13.91 18.33 13.81 18.38 13.70 18.42 13.59 18.45 13.48 18.47 13.37 18.47 8.67 18.47Z';

window.customIconsets = window.customIconsets || {};
window.customIconsets.skylight = async () => ({
  path: SKYLIGHT_MAISON,
  viewBox: '0 0 24 24',
});

/* La vraie icône de l'application dans la barre latérale (15 déc. 2026, l'utilisateur : « l'icône de l'app est très mal
   faite, tu as dû la retracer toi-même au lieu de prendre l'image d'origine »). Home Assistant ne dessine dans sa
   barre que des pictogrammes d'une couleur ; le tracé ci-dessus reste donc en secours, et l'entrée de l'app reçoit
   à la place l'image d'origine (assets/icon), dans la taille et l'emplacement de l'icône. La barre étant redessinée
   par Home Assistant (ouverture, réduction, réordonnancement), un observateur la remet chaque fois. */
(() => {
  const SRC = '/skylight-static/apple/assets/icon/icon-192.png';
  const PANEL_HREF = '/skylight';
  const findSidebar = () => {
    const ha = document.querySelector('home-assistant');
    const main = ha && ha.shadowRoot && ha.shadowRoot.querySelector('home-assistant-main');
    return main && main.shadowRoot && main.shadowRoot.querySelector('ha-sidebar');
  };
  const paint = (sb) => {
    const root = sb && sb.shadowRoot;
    if (!root) return;
    root.querySelectorAll('ha-md-list-item').forEach((li) => {
      const a = li.shadowRoot && li.shadowRoot.querySelector('a[href]');
      const href = (a && a.getAttribute('href')) || li.getAttribute('href') || '';
      if (href !== PANEL_HREF) return;
      const icon = li.querySelector('ha-icon[slot="start"]');
      if (!icon || li.querySelector('img.shf-app-icon')) return;
      const img = document.createElement('img');
      img.className = 'shf-app-icon';
      img.slot = 'start';
      img.src = SRC;
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.style.cssText = 'width:24px;height:24px;border-radius:22.4%;display:block;flex:none;object-fit:cover';
      icon.style.display = 'none';
      icon.after(img);
    });
  };
  let watched = null;
  const watch = () => {
    const sb = findSidebar();
    if (!sb || !sb.shadowRoot) return false;
    paint(sb);
    if (watched !== sb) {
      watched = sb;
      new MutationObserver(() => paint(sb)).observe(sb.shadowRoot, { childList: true, subtree: true });
    }
    return true;
  };
  /* la barre arrive après ce script, et Home Assistant peut la recréer (téléphone, plein écran) : on la cherche vite
     au démarrage, puis on revérifie de temps en temps ; l'observateur fait le reste. */
  let n = 0;
  const fast = setInterval(() => { if (watch() || ++n > 120) clearInterval(fast); }, 500);
  setInterval(watch, 3000);
})();
