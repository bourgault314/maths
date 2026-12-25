// Le parcours de référence de Mon boulier : un parcours tel que
// outils/bouliers/rekenrek/mon_boulier/parcours.js l'ENVOIE au serveur
// (pourServeur), et le plus gros possible. Le serveur ne garde que ce qu'il
// connaît (lib/progression.php) : les deux doivent ressortir identiques de son
// filtre (_serveur/tests/lancer.php). Si le format change, ces fichiers changent
// (tests/mon-boulier-suivi.test.mjs le vérifie).
//
// Usage : node scripts/generer-parcours-reference-mon-boulier.mjs
//   (réécrit _serveur/tests/parcours-reference-mon-boulier.json et parcours-pire-mon-boulier.json)

import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const P = require("../outils/bouliers/rekenrek/mon_boulier/parcours.js");

// Un tirage qui rend toujours la même suite.
export function hasard(graine) {
  let x = graine;
  return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
}

// Une question posée puis répondue, comme le fait la page ; `fautes` réponses fausses d'abord, puis l'aide si `aide`.
export function jouer(journal, serie, classe, fautes, instant, h, aide = false) {
  if (serie.activite === M.CONSTRUIRE) serie.poussees = 1 + Math.floor(h() * 4);
  for (let i = 0; i < fautes && !["juste", "montre"].includes(serie.etat); i += 1) {
    const valeur = serie.attendu > 0 && h() < 0.5 ? serie.attendu - 1 : serie.attendu + 1;
    M.repondre(serie, valeur);
    M.noter(journal, serie, { c: classe, a: serie.activite, m: serie.porte }, valeur, instant);
  }
  if (aide && !M.estFinie(serie)) {
    M.noterAide(journal, serie, { c: classe, a: serie.activite, m: serie.porte }, instant);
    M.aider(serie);
  }
  if (!M.estFinie(serie)) {
    const attendu = serie.attendu;
    M.repondre(serie, attendu);
    M.noter(journal, serie, { c: classe, a: serie.activite, m: serie.porte }, attendu, instant);
  }
  return journal;
}

const minuit = (jour) => { const [a, m, j] = jour.split("-").map(Number); return new Date(a, m - 1, j, 16, 0, 0).getTime(); };

export function parcoursComplet() {
  const h = hasard(26);
  const seances = [
    ["2026-12-26", M.CONSTRUIRE, 10, "oreille", 14], ["2026-12-26", M.CONTINUER, 10, "cinq", 10],
    ["2026-12-27", M.LIRE, 10, "chiffres", 12], ["2026-12-28", M.FLASH, 10, "flash-5", 10],
    ["2026-12-30", M.CACHEES, 10, "billes", 11], ["2027-01-02", M.COMPARER, 10, "plus", 10],
    ["2027-01-02", M.PROBLEMES, 10, "ajoute", 6],
  ];
  let parcours = { ...P.creer(), epoque: 2 };
  let instant = 0;
  const lignes = [];
  M.noterCompte(lignes, 0, 10, minuit("2026-12-26") - 60000);
  for (const [jour, activite, palier, porte, questions] of seances) {
    instant = Math.max(instant + 60000, minuit(jour));
    const serie = M.nouvelleSerie(palier, h, { activite, porte });
    for (let q = 0; q < questions; q += 1) {
      jouer(lignes, serie, 0, q % 5 === 2 ? 1 + (q % 2) : 0, instant, h, q % 6 === 2);
      M.questionSuivante(serie, h);
      instant += 9000;
    }
  }
  for (const ligne of lignes) parcours = P.noter(parcours, ligne);
  return P.pourServeur(parcours);
}

// Toutes les places pleines, chaque nombre au plus long.
export function parcoursPire() {
  const reponses = {};
  const situation = ((P.PORTES.length - 1) * 8 + P.PALIERS.length - 1) * 160 + 159;
  let seconde = 80000;
  let jour = 20814;
  const rangees = Array.from({ length: P.REPONSES_MAX }, () => {
    seconde += 1;
    if (seconde > 86399) { seconde = 80000; jour += 1; }
    return [jour, seconde, situation, 10200, 4003, 2001];
  });
  for (let i = 0; i < P.REPONSES_MAX / P.PAR_LISTE; i += 1) reponses[i + 1] = rangees.slice(i * P.PAR_LISTE, (i + 1) * P.PAR_LISTE).flat();
  const carnet = Object.fromEntries(Array.from({ length: P.JOURS_MAX }, (_, i) => [20814 - P.JOURS_MAX + 1 + i, [99999, 99999]]));
  return P.pourServeur({ version: P.VERSION, epoque: 1000000, reponses, carnet });
}

export const REFERENCE = fileURLToPath(new URL("../_serveur/tests/parcours-reference-mon-boulier.json", import.meta.url));
export const PIRE = fileURLToPath(new URL("../_serveur/tests/parcours-pire-mon-boulier.json", import.meta.url));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(REFERENCE, `${JSON.stringify(parcoursComplet(), null, 1)}\n`);
  writeFileSync(PIRE, `${JSON.stringify(parcoursPire())}\n`);
}
