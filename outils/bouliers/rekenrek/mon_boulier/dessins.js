/*
 * Mon boulier — le canard, la mare et la cuillère, repris tels quels de appli.js pour la version à projeter.
 * À la mise en ligne, appli.js les lira ici : un seul dessin pour les deux pages.
 */
(function (global) {
  "use strict";

  const CORPS = "M15 5C21 5 25 9.5 25 14.5C25 18 23.5 20 22.6 21.8C22 23.2 23 24 25 24C31 24.2 36 23.3 40.3 19.3C41.8 18 43.2 19 43 21C42.5 32 36 41 23 41C12 41 5 36.5 5 29.5C5 25.5 7.2 23.3 8.6 21.6C6.8 19.8 5.8 17.3 5.8 14.3C5.8 9 10 5 15 5Z";
  const CANARD = (couleur) => `<path d="${CORPS}" fill="${couleur}"/><path d="M5.5 32C9 37 15 38 22 37.6C32 37 39 31 42.6 24C41 35 33.5 41 23 41C13 41 6.5 37.5 5.5 32ZM10 22.6C14 25 19.5 24.6 22.6 21.8L24 17.5C21 21.5 15 23 8.6 21.6Z" fill="${couleur === "#fff" ? "#16304f" : "#7a2d00"}" opacity=".17"/><path d="${CORPS}" fill="none" stroke="#16304f" stroke-width="1.9" stroke-linejoin="round"/><path d="M19.5 29.5C24 28 30 29 35.5 27C35 32.5 31 35.5 26.5 35C22.5 34.6 20 32.5 19.5 29.5Z" fill="${couleur}" stroke="#16304f" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.3 13.4C5 13 1.5 14 -.5 16.2C-1 17 -.5 17.7 .3 17.9C1.5 19.6 5.5 19.8 8.2 18.2C9.6 17 9.7 14.6 8.3 13.4Z" fill="#f58220" stroke="#16304f" stroke-width="1.6" stroke-linejoin="round"/><path d="M.3 17.9C3 17.9 5 17.5 6.6 16.5" fill="none" stroke="#16304f" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="14" cy="12.2" rx="2" ry="2.5" fill="#16304f"/><circle cx="13.4" cy="11.3" r=".8" fill="#fff"/><path d="M17.5 7.6C19.6 8.4 21.2 10 21.9 12" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".75"/>`;
  const CUILLERE = (couleur) => `<path d="M5 1c3.200 0 4.500 3.400 4.500 6.600 0 3.300-1.500 5.700-3.200 6.500l.9 21.900a2.200 2.200 0 0 1-4.400 0l.9-21.900C2 13.300.5 10.900.5 7.600.5 4.400 1.800 1 5 1z" fill="${couleur}" stroke="#16304f" stroke-width="1.300" stroke-linejoin="round"/>`;
  const MARE = '<svg class="mare" viewBox="0 0 40 44" aria-hidden="true"><ellipse cx="20" cy="31" rx="19" ry="11" fill="#4aa3df" stroke="#16304f" stroke-width="1.9"/><path d="M8 29c3-2.5 5-2.5 8 0s5 2.5 8 0M17 36c3-2.5 5-2.5 8 0s5 2.5 8 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M31 27C31 19 31.5 13 33 7M35 28C35 22 36 18 38 14" fill="none" stroke="#2e7d4f" stroke-width="2.2" stroke-linecap="round"/><path d="M32.9 9.5L34.3 3.5" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/></svg>';

  global.MonBoulierDessins = { CANARD, CUILLERE, MARE };
})(globalThis);
