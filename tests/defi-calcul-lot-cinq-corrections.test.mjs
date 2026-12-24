// Lot « cinq corrections » (24/12/2026, vérification finale, oui de Gwenaël) :
// ce que la relecture des cartes « À retenir » a trouvé ne revient pas.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const RETENIR = require("../outils/calcul_mental/defi_calcul_retenir.js");
const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const carte = cle => JSON.stringify(RETENIR.carte(cle));

test("relatifs : le signe est celui du plus loin de 0, jamais « du plus grand »", () => {
  assert.match(carte("R2-1"), /du signe du plus loin de 0/);
  CORE.carte().ordre.forEach(cle => {
    const {apprends} = CORE.niveauDe(cle).niveau;
    assert.doesNotMatch(`${carte(cle)} ${apprends && apprends.bilan}`, /signe du plus grand/, cle);
  });
});

test("aucun accent circonflexe brut : un exposant a ses parenthèses", () => {
  CORE.carte().ordre.forEach(cle => assert.doesNotMatch(carte(cle) || "", /\^(?!\()/, cle));
});

test("trinôme : on divise par (2a)", () => {
  assert.doesNotMatch(carte("Q1-2"), /÷[\s\u00a0]2a/);
  assert.doesNotMatch(lire("outils/calcul_mental/defi_calcul_core.js"), /"[^"\n]*÷ 2a/);
});

test("les phrases de correction parlent du calcul posé", () => {
  const rappels = lire("outils/calcul_mental/defi_calcul_rappels.js");
  assert.doesNotMatch(rappels, /La puissance, c’est le nombre multiplié par lui-même|on retrouve le tout/);
  assert.doesNotMatch(lire("outils/calcul_mental/defi_calcul_core.js"), /je la sors/);
});

test("la page : la légende seule s'en va, le dessin trop petit s'agrandit", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /dessinerImage\(sansLegendeSeule\(serie\.apprends\.image\)\)/);
  assert.match(page, /agrandirDessinRetenir\(deborde\);/);
  assert.match(lire("outils/calcul_mental/defi_calcul.css"), /\.dc-retenir\.a-cote \{ display: grid;/);
});
