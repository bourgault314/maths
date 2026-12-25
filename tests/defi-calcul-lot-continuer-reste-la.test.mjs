// Défi calcul — lot « Continuer reste là » (17/12/2026). Trois défauts
// trouvés en simulant des élèves sur 16 semaines avec le vrai moteur
// (/mnt/project-files/simulation-eleves-semaines/RAPPORT.md), corrigés avec
// l'accord de Gwenaël (planche C-1 validée pour le premier) :
//  1. en fin de séance, quand l'étoile où l'élève en est demande J'apprends
//     (4 minutes) et que ça ne tient plus, « Continuer » sautait au « Je
//     tente » de la première étoile de la carte qui tenait (jusqu'à 7
//     ceintures plus haut). Maintenant : la séance se ferme, l'étoile attend
//     demain (`attend`), le bouton dit « Demain : … » et « Séance terminée »
//     la nomme dans « En route » (le moteur : defi-calcul-lot-K1-correctif,
//     « Codex 7 ») ;
//  2. le calcul qui compte et les autres sortes d'une étoile, le même jour,
//     posaient parfois DEUX FOIS le même calcul (52 étoiles sur 316) ;
//  3. « Milliers dans les grands nombres » (A3-4) : la sorte « − 10 » ne
//     revenait jamais (absente des séries de 10).

import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const lire = chemin => readFile(new URL(chemin, import.meta.url), "utf8");
const JOURS = ["2027-01-11", "2027-02-03", "2027-03-18"];

test("2 — un tour de retours ne pose jamais deux fois le même calcul (les étoiles de la simulation)", () => {
  for (const cle of ["A8-1", "F4-2", "C1-2", "P2-1", "P1-1", "C1-1", "D16-1", "P6-4"]) {
    const T = CORE.tourDeRetour(cle);
    for (let e = 0; e < 4; e += 1) {
      const empreinte = CORE.empreinteDeRetours(`essai-${e}`);
      for (const jour of JOURS) {
        const textes = Array.from({length: 2 * T}, (_, g) => CORE.calculDeRetour(cle, {jour, empreinte, compteur: g}).texte);
        for (let t = 0; t < 2; t += 1) {
          const tour = textes.slice(t * T, (t + 1) * T);
          assert.equal(new Set(tour).size, tour.length, `${cle}, ${jour}, tour ${t} : ${tour.join(" | ")}`);
        }
        // Toujours le même calcul pour le même jour, le même élève et la même carte (deux appareils).
        assert.equal(CORE.calculDeRetour(cle, {jour, empreinte, compteur: T + 1}).texte, textes[T + 1]);
      }
    }
  }
});

test("2 — la carte d'avant n'est pas posée deux fois, quel que soit l'ordre des appels", () => {
  const empreinte = CORE.empreinteDeRetours("ordre");
  const jour = "2027-01-13";
  const dansLOrdre = [5, 6, 7].map(g => CORE.calculDeRetour("A8-1", {jour, empreinte, compteur: g}).texte);
  const aLEnvers = [7, 6, 5].map(g => CORE.calculDeRetour("A8-1", {jour: "2027-01-13", empreinte, compteur: g}).texte).reverse();
  assert.deepEqual(aLEnvers, dansLOrdre);
});

test("3 — « Grands nombres : ajouter, soustraire 600, 4 000… » : toutes les sortes reviennent, « − 10 » comprise", () => {
  const vues = new Map();
  for (let e = 0; e < 6; e += 1) {
    const empreinte = CORE.empreinteDeRetours(`a34-${e}`);
    for (let g = 0; g < 14; g += 1) {
      const n = CORE.numeroDeSorte(CORE.calculDeRetour("A3-4", {jour: "2027-02-01", empreinte, compteur: g}));
      vues.set(n, (vues.get(n) || 0) + 1);
    }
  }
  assert.deepEqual([...vues.keys()].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7]);
  assert.ok(vues.get(1) >= 6, `« − dizaines » ${vues.get(1)} fois sur 84`);
});

test("1 — la page : « Demain : … » sur le bouton, l'étoile qui attend dans « En route »", async () => {
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /else if \(suite\.type === "rien" && suite\.attend\) ecrireAvecFractions\(petit, `Demain : \$\{nomCompetence\(suite\.attend\.module, suite\.attend\.niveau\)\}`\);/);
  assert.match(page, /if \(suite\.type === "rien" && suite\.attend\) state\.seance\.attend = cleDe\(suite\.attend\.module, suite\.attend\.niveau\);/);
  assert.match(page, /const enRoute = \[\.\.\.travail, \.\.\.attend\]/);
  assert.match(page, /e\.rate \? "Demain : J’apprends\." : "Demain, on continue\."/);
});
