// Défi calcul — correctif « tour complet » des retours (lot « corrections de
// la 3e », 09/12/2026 ; trouvé par la vérification de nuit du 08/12).
// Règle des retours, point 5 : le calcul qui compte est pris parmi les sortes
// pas encore revues, jusqu'à ce que toutes soient passées ; puis un nouveau
// tour commence. Quand une étoile avait moins de sortes que de cartes dans son
// tour (Toutes les tables dans tous les sens : 3 sortes, 4 cartes), les sortes
// tournaient par 3 et les tours par 4 : un tour pouvait sauter une sorte
// (10 à 14 % des tours dans 4 étoiles). Maintenant, une liste plus courte que
// le tour est rebattue à chaque tour et reprise depuis son début.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const C = require("../outils/calcul_mental/defi_calcul_core.js");
const {part} = require("./morceaux.cjs").morceaux(5); // (un fichier long : en CI, ses étoiles se partagent entre 5 lancements)

const cles = [];
for (const p of C.PALIERS) if (C.LIGNES[p.n]) for (const [, ks] of C.LIGNES[p.n]) for (const k of ks) cles.push(k);
const SEULES = process.env.TOUR_SEULES ? process.env.TOUR_SEULES.split(",") : null;

// « Réduire » (5e) : un repli rarissime de la recherche du calcul (0,4 % des
// tours, une autre cause), laissé tel quel — dit dans la notice.
const TOLERANCE = {"L2-1": 0.02};

test("le tour complet : dans chaque tour, chaque sorte (ou chaque fait) passe", () => {
  const fautes = [];
  part(SEULES || cles).forEach(cle => {
    const T = C.tourDeRetour(cle);
    const pf = C.parFaits(cle);
    const tournant = C.tournantDeRetour(cle);
    const sorte = c => (pf ? "fait:" + tournant.de(c) : "sorte:" + C.numeroDeSorte(c));
    const toutes = new Set();
    for (let e = 0; e < 12; e += 1) for (let g = 0; g < 3 * T; g += 1) {
      const c = C.calculDeRetour(cle, {jour: "2026-12-" + String(1 + (g % 28)).padStart(2, "0"), empreinte: (e * 2654435761) >>> 0, compteur: g});
      if (c) toutes.add(sorte(c));
    }
    let tours = 0, manques = 0, exemple = null;
    for (let e = 0; e < 12; e += 1) {
      const empreinte = ((e * 40503 + 17) * 2654435761) >>> 0;
      for (let k = 0; k < 4; k += 1) {
        const vus = new Set();
        for (let g = k * T; g < (k + 1) * T; g += 1) {
          const c = C.calculDeRetour(cle, {jour: "2026-11-" + String(1 + (g % 28)).padStart(2, "0"), empreinte, compteur: g});
          if (c) vus.add(sorte(c));
        }
        tours += 1;
        const manque = [...toutes].filter(v => !vus.has(v));
        if (manque.length) { manques += 1; exemple = exemple || manque; }
      }
    }
    if (manques > tours * (TOLERANCE[cle] || 0)) fautes.push(`${cle} : ${manques} tours sur ${tours} sans ${exemple}`);
  });
  assert.ok(SEULES || cles.length >= 250, `${cles.length} étoiles`);
  assert.deepEqual(fautes, []);
});
