// Les parcours de référence de Solèy (étape 3, 18/12/2026), tels que
// outils/club_maths/soley/js/parcours.js les ENVOIE au serveur (pourServeur).
// Ils servent de garde-fou entre le jeu et le serveur (_serveur/tests/lancer.php) :
//  - parcours-reference-soley.json : un parcours réaliste, construit PAR LE
//    MOTEUR (noterOuverture, noterVictoire, noterCoupDePouce, noterCours) sur
//    plusieurs jours — il doit ressortir IDENTIQUE du filtre du serveur ;
//  - parcours-pire-soley.json : le plus gros parcours que le moteur accepte
//    d'envoyer (depasse() nul) : chaque niveau rempli au maximum (dix jours
//    d'essai, tous les champs), des niveaux à venir jusqu'à la limite — le
//    serveur doit l'accepter (pas de 413) ;
//  - parcours-trop-gros-soley.json : le même avec UN niveau de plus, que le
//    moteur refuse (depasse() non nul) — le serveur doit le refuser aussi (413).
// Si le moteur gagne un champ, ces fichiers changent
// (tests/soley-parcours-reference.test.mjs le vérifie), et le test PHP casse
// tant que lib/applis.php n'est pas complété.
//
// Usage : node scripts/generer-parcours-reference-soley.mjs
//   (réécrit les trois fichiers de _serveur/tests/)

import {createRequire} from "node:module";
import {writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const M = require("../outils/club_maths/soley/js/parcours.js");

const jourDe = (debut, k) => new Date(Date.UTC(2026, debut[0] - 1, debut[1] + k)).toISOString().slice(0, 10);

// Un élève sur un mois : le lagon presque fini, quelques niveaux de la canne,
// un niveau qui résiste (joué trois jours, Coup de pouce ouvert), des points
// de cours vus.
export function parcoursReference() {
  let p = M.creer();
  const lagon = M.CARTE_NIVEAUX.filter(l => l[1] === M.MONDES[0].id).map(l => l[0]);
  const canne = M.CARTE_NIVEAUX.filter(l => l[1] === M.MONDES[1].id).map(l => l[0]);
  lagon.slice(0, 6).forEach((id, k) => {
    const jour = jourDe([11, 2], k);
    p = M.noterOuverture(p, id, jour);
    p = M.noterVictoire(p, id, {fruits: 12 + k, pieces: 9 - (k % 3)}, jour);
  });
  // Un niveau joué deux jours avant d'être réussi.
  p = M.noterOuverture(p, lagon[6], "2026-11-09");
  p = M.noterOuverture(p, lagon[6], "2026-11-10");
  p = M.noterVictoire(p, lagon[6], {fruits: 20, pieces: 7}, "2026-11-10");
  canne.slice(0, 3).forEach((id, k) => {
    const jour = jourDe([11, 16], k);
    p = M.noterOuverture(p, id, jour);
    p = M.noterVictoire(p, id, {fruits: 8 + k, pieces: 11}, jour);
  });
  // Le niveau qui résiste.
  ["2026-11-23", "2026-11-24", "2026-11-26"].forEach(jour => { p = M.noterOuverture(p, canne[3], jour); });
  p = M.noterCoupDePouce(p, canne[3], "2026-11-26");
  M.COURS.slice(0, 3).forEach((c, k) => { p = M.noterCours(p, c[0], jourDe([11, 2], 7 * k)); });
  return M.pourServeur(p);
}

const JOURS_ESSAI = Array.from({length: 10}, (_, k) => jourDe([10, 1], k));

// n niveaux remplis au maximum : ceux de la carte, puis les identifiants à
// venir (jusqu'à 99 par monde), comme le test du pire cas du moteur.
function plein(nombre) {
  let base = M.creer();
  for (let k = 0; k < 70; k++) {
    const jour = jourDe([9, 1], k);
    base = M.noterOuverture(base, M.CARTE_NIVEAUX[0][0], jour);
  }
  const q = M.normaliser(base);
  const ids = M.CARTE_NIVEAUX.map(l => l[0]);
  M.MONDES.forEach(m => { for (let k = 1; k <= 99; k++) ids.push(m.code + String(k).padStart(2, "0")); });
  q.n = {};
  Array.from(new Set(ids)).slice(0, nombre).forEach(id => {
    q.n[id] = {r: "2026-11-30", f: 20, p: 99, o: "2026-09-01", d: "2026-11-30", j: JOURS_ESSAI, i: true, e: 9999, t: 86400, g: 9999, s: 86400};
  });
  q.c = {};
  M.COURS.forEach(c => { q.c[c[0]] = "2026-11-09"; });
  q.dernier = 903;
  q.ordre = 999999;
  // (Relecture Codex n°4, R3, 19/12/2026 : le jour de la dernière victoire.)
  q.v = "2026-11-30";
  return M.pourServeur(q);
}

// Le plus gros que le moteur accepte, et le premier qu'il refuse.
export function pireEtTropGros() {
  let n = 1;
  while (M.depasse(plein(n + 1)) === null) n++;
  return {pire: plein(n), trop: plein(n + 1), niveaux: n};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ici = (nom) => fileURLToPath(new URL(`../_serveur/tests/${nom}`, import.meta.url));
  const {pire, trop, niveaux} = pireEtTropGros();
  writeFileSync(ici("parcours-reference-soley.json"), JSON.stringify(parcoursReference(), null, 2) + "\n");
  writeFileSync(ici("parcours-pire-soley.json"), JSON.stringify(pire) + "\n");
  writeFileSync(ici("parcours-trop-gros-soley.json"), JSON.stringify(trop) + "\n");
  console.log(`parcours de référence, pire cas (${niveaux} niveaux, ${JSON.stringify(M.mesurer(pire))}) et trop gros (${JSON.stringify(M.mesurer(trop))}) écrits.`);
}
