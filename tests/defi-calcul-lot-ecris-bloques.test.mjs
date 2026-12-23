// Lot « J'écris bloqués » (17/12/2026), trouvé par la vérification de nuit
// de tous les écrans (16/12) :
//  1. « Une part, c'est □ kg. » (J'écris de F3-1, F3-2, F3-3, F4-1, F4-2)
//     était pris pour une case de comparaison (< = >) : les chiffres y
//     étaient refusés. Une comparaison n'a que des nombres, jamais un mot.
//  2. Seconde « Distance dans un repère » (G1-3) : J'écris demande un écart
//     négatif (« −3 − 2 = □ ») ; la touche « − » manquait.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const negatif = r => (Array.isArray(r) ? r : [r]).some(x => /^[−-]\d/.test(String(x)));

// Tous les calculs d'une étoile : la leçon, 15 J'écris tirés, des séries.
function calculsDe(cle) {
  const tr = CORE.niveauDe(cle);
  const lecon = tr.niveau.apprends;
  const l = [];
  if (lecon && lecon.calculs) for (const c of Object.values(lecon.calculs)) if (c && c.texte) l.push(c);
  if (lecon && lecon.ecris && lecon.ecris.etapes) l.push(...lecon.ecris.etapes);
  for (let graine = 1; graine <= 15; graine++) {
    const t = CORE.ecrisTire(cle, {graine});
    if (t && t.ecris && t.ecris.etapes) l.push(...t.ecris.etapes);
  }
  for (let graine = 1; graine <= 3; graine++) for (const genre of ["tente", "entraine"]) {
    const s = CORE.genererSerie(cle, {graine, genre});
    l.push(...s, ...(s.reserve || []));
  }
  return {tr, l};
}

test("« Une part, c'est □ kg. » n'est pas une comparaison ; seules les étoiles « Comparer » en ont", () => {
  for (const t of ["Une part, c’est □ kg.", "1/10 de 500 g, c’est □ g.", "La moitié de 14\u00a0L, c’est □ L."]) {
    assert.equal(CORE.caseDeComparaison(t, 0), false, t);
    assert.equal(CORE.caseDeSens(t, 0), false, t);
  }
  for (const t of ["3,5 □ 3,45", "−3 □ −5", "3/4 □ 7/8", "−3 □ −22/7"]) assert.equal(CORE.caseDeComparaison(t, 0), true, t);
  const avec = new Set();
  for (const cle of CORE.carte().ordre) for (const c of calculsDe(cle).l) if (CORE.caseDeComparaison(c.texte, 0)) avec.add(cle);
  assert.deepEqual([...avec].sort(), ["N1-1", "N1-2", "N1-3", "N1-4", "N1-5", "N1-6", "N1-7", "N1-8"]);
});

test("une réponse négative a toujours la touche « − » (G1-3 compris)", () => {
  const sans = [];
  for (const cle of CORE.carte().ordre) {
    const {tr, l} = calculsDe(cle);
    for (const c of l) if (negatif(c.reponse) && !CORE.signeDuTexte(tr.module.id, c.texte, tr.niveau.n)) sans.push(`${cle} ${c.texte}`);
  }
  assert.deepEqual(sans, []);
  assert.equal(CORE.signeDuTexte("G1", "−3 − 2 = □", 3), true);
});

test("la copie du prof est la même que le moteur de l'appli", () => {
  assert.equal(lire("_serveur/public/prof/defi_calcul_core.js"), lire("outils/calcul_mental/defi_calcul_core.js"));
});
