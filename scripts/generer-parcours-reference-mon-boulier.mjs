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
const E = require("../outils/bouliers/rekenrek/mon_boulier/evaluations.js");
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

// Une évaluation passée comme dans la page ; `fautes` : le rang des questions ratées.
export function evaluer(classe, palier, activite, id, fautes, instant, h) {
  const e = E.pour(classe, palier, activite).find((x) => x.id === id);
  const q = E.tirer(e, [], h).map((serie, i) => E.ligne(serie, fautes.includes(i) ? (serie.attendu ? serie.attendu - 1 : serie.attendu + 1) : null));
  return { t: Math.floor(instant / 1000) * 1000, c: classe, p: palier, e: id, s: E.REGLE.valide, q };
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
  for (const [jour, c, p, a, id, fautes] of [
    ["2026-12-30", 0, 10, M.CONSTRUIRE, "construis-oreille", [1, 4, 7]], ["2027-01-02", 0, 10, M.CONSTRUIRE, "construis-oreille", [2]],
    ["2027-01-03", 0, 10, M.COMPARER, "compare", [0, 5, 6]], ["2027-01-03", 0, 10, M.PROBLEMES, "problemes", [3]], ["2027-01-03", 1, 20, M.RANGER, "range", [0, 9]],
  ]) parcours = P.noterEvaluation(parcours, evaluer(c, p, a, id, fautes, (instant = Math.max(instant + 1000, minuit(jour))), h));
  // Le nombre du jour : une carte commencée, une compétence ratée deux fois.
  const jour = Math.round(Date.parse("2027-01-04T00:00:00Z") / 86400000);
  parcours = P.noterCarte(parcours, 0, { j: jour, p: 10, n: 7, g: ["construire", "double", "completer", "voisins"], e: ["juste", "montre", "", ""], r: { "construire|10": [jour, 0, 2, jour + 7], "double|10": [jour, 2, 0, jour + 1] }, v: [5, 9, 7] }, minuit("2027-01-04"));
  return P.pourServeur(parcours);
}

// Toutes les places pleines, chaque nombre au plus long.
export function parcoursPire() {
  const reponses = {};
  const situation = ((P.PORTES.length - 1) * 8 + P.PALIERS.length - 1) * 160 + (P.ACTIVITES.length - 1) * 4 + 2;
  let seconde = 80000;
  let jour = 20814;
  const rangees = Array.from({ length: P.REPONSES_MAX }, () => {
    seconde += 1;
    if (seconde > 86399) { seconde = 80000; jour += 1; }
    return [jour, seconde, situation, 102009, 4003, 2001];
  });
  for (let i = 0; i < P.REPONSES_MAX / P.PAR_LISTE; i += 1) reponses[i + 1] = rangees.slice(i * P.PAR_LISTE, (i + 1) * P.PAR_LISTE).flat();
  // Des nombres à ranger, tous ratés : la question la plus longue.
  const question = [(P.PORTES.length - 1) * 101 + 100, 100, 1000, 10403, 10403];
  const evaluations = {};
  for (let i = 0; i < P.EVALUATIONS_MAX; i += 1) {
    const situation = ((P.EVALUATIONS.length - 1 - (i % 3)) * 8 + P.PALIERS.length - 1) * 4 + 2;
    (evaluations[1 + Math.floor(i / P.EVALUATIONS_PAR_LISTE)] ||= []).push(20814, 80000 + i, situation, 10 * 21 + 10, ...Array(P.QUESTIONS_MAX).fill(question).flat());
  }
  const parClasse = (liste) => ({ 1: liste, 2: liste, 3: liste });
  const cartes = parClasse([20814, 86399, 504, 27, 26, 25, 24, 2, 2, 2, 2]);
  const boites = parClasse(Array.from({ length: P.BOITES_MAX }, (_, i) => [8 * (100 + Math.floor(i / 5)) + (i % 5), 20814, 86399, 2, 3, 20844, 20801, 20807]).flat());
  const vus = parClasse(Array.from({ length: P.VUS_MAX }, (_, i) => 100 - i));
  const carnet = Object.fromEntries(Array.from({ length: P.JOURS_MAX }, (_, i) => [20814 - P.JOURS_MAX + 1 + i, [99999, 99999]]));
  return P.pourServeur({ version: P.VERSION, epoque: 1000000, reponses, evaluations, carnet, cartes, boites, vus });
}

export const REFERENCE = fileURLToPath(new URL("../_serveur/tests/parcours-reference-mon-boulier.json", import.meta.url));
export const PIRE = fileURLToPath(new URL("../_serveur/tests/parcours-pire-mon-boulier.json", import.meta.url));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(REFERENCE, `${JSON.stringify(parcoursComplet(), null, 1)}\n`);
  writeFileSync(PIRE, `${JSON.stringify(parcoursPire())}\n`);
}
