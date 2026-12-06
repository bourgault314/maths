// Correctif « l'impasse des perles » de Défi calcul (06/12/2026, audit du
// point de vue de l'élève ; accord de Gwenaël du 06/12) : dans J'apprends de
// « Sommes jusqu'à 5 » (A1-1), « n + 0 » était posé avec les perles et la
// consigne « Retire 0 perle. » (gestes [0]) : aucun geste possible, aucun
// bouton, l'élève restait bloqué. plusPerles ne fait plus de perles pour un
// saut nul. Ce test vérifie, sur toutes les étoiles, qu'aucune manipulation
// ne demande un geste nul (un dessin sans geste, comme les doubles
// d’A1-7, garde ses gestes vides : il se montre, il ne se manipule pas).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");

test("aucune manipulation ne demande un geste nul (« Retire 0 perle »)", () => {
  const fautifs = [];
  for (const cle of CORE.ORDRE) {
    for (let graine = 1; graine <= 30; graine += 1) {
      for (const calcul of CORE.genererSerie(cle, {graine, genre: "entraine", total: 9})) {
        const m = CORE.manipulationDe(calcul);
        if (m && Array.isArray(m.gestes) && m.gestes.some(g => g === 0)) fautifs.push(`${cle} ${calcul.texte}`);
      }
    }
  }
  assert.deepEqual([...new Set(fautifs)], []);
});

test("« n + 0 » n'a plus de perles, « n + 1 » en garde", () => {
  const plus = (n, d) => ({module: "A1", niveau: 1, forme: "somme", texte: `${n} + ${d} = □`, reponse: n + d, donnees: {n, d, m: n + d}});
  assert.equal(CORE.manipulationDe(plus(3, 0)), null);
  const un = CORE.manipulationDe(plus(3, 1));
  assert.ok(un && un.gestes.every(g => g !== 0));
});
