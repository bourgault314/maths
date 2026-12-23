import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

// 23/12/2026 : la droite au-dessus du boulier (lot « relier », 01/11) trace un
// saut à chaque geste. Le nouveau « J'apprends » l'avait perdue, dans « On te
// montre » et dans l'onglet Perles. Dans l'onglet, le dernier nombre — la
// réponse — est « ? », remplacé par ce que l'élève tape.
const require = createRequire(import.meta.url);
const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const C = require("../outils/calcul_mental/defi_calcul_core.js");
const page = lire("outils/calcul_mental/defi_calcul_modules.html");
const aides = lire("outils/calcul_mental/defi_calcul_aides.js");

const AVEC = ["A1-1", "A1-2", "A1-3", "A1-4", "A1-5", "A1-6", "A1-8", "A1-9", "A10-1", "A10-2", "A2-1", "A2-2", "A2-3", "A11-1", "A11-2", "A11-4", "A3-1", "A4-1", "A4-2", "A5-1", "A5-2", "A5-3", "A6-1", "A6-2", "A6-3", "A7-1", "A7-2", "A8-1"];

test("les deux écrans du boulier demandent la droite, sauf pour les doubles en rangées", () => {
  assert.match(page, /const avecDroite = manip => manip\.outil === "perles" && !manip\.rangees;/);
  assert.match(page, /AIDES\.perles100\(lieu, Object\.assign\(\{\}, perles, \{demo: true, droite: avecDroite\(perles\)\}\)\)/, "On te montre");
  assert.match(page, /sansReponse: true,\s+droite: Boolean\(serie\.points\) && avecDroite\(manipulation\),/, "l'onglet Perles");
  for (const cle of AVEC) {
    const manips = C.casDApprendre(cle, {graine: 1}).flatMap(c => c.calculs).map(c => C.manipulationDe(c)).filter(m => m && m.outil === "perles");
    assert.ok(manips.some(m => !m.rangees && m.gestes.length), `${cle} : des gestes à reporter sur la droite`);
  }
});

test("l'élève répond lui-même : le dernier nombre de la droite est « ? », rempli à la frappe", () => {
  assert.match(aides, /droite\.innerHTML = pointsDansLeDessin\(droiteSauts\(\{/);
  assert.match(aides, /\.\.\.\(sansReponse && faits === gestes\.length \? \{inconnues: \[faits\]\} : \{acquis: faits \? \[faits\] : \[\]\}\)/);
});
