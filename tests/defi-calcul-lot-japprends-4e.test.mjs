// Lot « revue des J'apprends, la 4e » (17/12/2026 ; planches J1a et J1b) :
// dans toute la ceinture de 4e, le calcul que montre la leçon (« On te
// montre ») ne compte plus comme déjà fait : J'apprends passe aussi par
// son cas, une fois, seul. Rien n'est enlevé. Dans « Fraction × fraction »
// et « Diviser par une fraction », deux fractions sans signe moins d'abord,
// la fraction négative à la fin.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");

const QUATRIEME = ["F7-1", "F12-1", "F12-2", "F13-1", "F13-2", "F13-3", "P3-1", "P3-2", "P3-3", "P4-1", "P4-2", "P4-3",
  "R5-1", "R5-2", "R5-3", "R6-1", "R6-2", "X2-1", "X2-2", "X3-1", "X3-2", "X4-1", "X4-2", "X7-1", "X7-2",
  "E1-2", "E1-3", "L1-3", "L2-4", "L2-5", "L2-6", "F15-1", "F15-2", "R8-1", "N1-4", "O1-4", "L5-1", "L5-2", "L5-3"];
const sansFait = cle => !CORE.niveauDe(cle).niveau.apprends.calculs.montre || /^X3-1$/.test(cle);

test("la liste du lot = toutes les étoiles de la ceinture de 4e", () => {
  const carte = CORE.carte();
  const quatrieme = carte.lignes.filter(l => l.etage === 8).flatMap(l => l.cles).filter(c => !CORE.NEUVES_PB.includes(c)).sort();
  assert.deepEqual(quatrieme, QUATRIEME.slice().sort());
});

test("4e : chaque axe de la leçon est fait seul dans un cas de J'apprends", () => {
  for (const cle of QUATRIEME) {
    if (sansFait(cle)) continue;
    const apprends = CORE.niveauDe(cle).niveau.apprends;
    const lecon = apprends.calculs.montre;
    const cible = new Set(CORE.cibleTentative(cle).axes || []);
    // (Les axes que « Je tente » pose : une case que la leçon seule a ne compte pas.)
    const axesLecon = CORE.axesTentative(cle, lecon).filter(axe => cible.has(axe));
    for (let g = 1; g <= 8; g += 1) {
      const cas = CORE.casDApprendre(cle, {graine: g, exclure: apprends.textes || []});
      const faits = new Set(cas.flatMap(c => c.axes));
      axesLecon.forEach(axe => assert.ok(faits.has(axe), `${cle} graine ${g} : « ${axe} » (leçon ${lecon.texte}) jamais à faire`));
      // (Le calcul même de la leçon n'est pas repris.)
      cas.forEach(c => assert.ok(!c.calculs.some(x => (apprends.textes || []).includes(x.texte)), `${cle} : la leçon reprise`));
    }
  }
});

test("Fraction × fraction, Diviser par une fraction : sans signe moins d'abord, la négative à la fin", () => {
  const formes = {"F12-1": "fx-quelconque", "F13-3": "fd-frac"};
  for (const [cle, forme] of Object.entries(formes)) {
    for (let g = 1; g <= 12; g += 1) {
      const cas = CORE.casDApprendre(cle, {graine: g});
      const positif = cas.findIndex(c => c.calculs.every(x => x.forme === forme && !/−/.test(x.texte)));
      const negatif = cas.findIndex(c => c.axes.includes("cas une fraction négative"));
      assert.ok(positif >= 0, `${cle} graine ${g} : pas de cas sans signe moins`);
      assert.equal(negatif, cas.length - 1, `${cle} graine ${g} : la fraction négative n'est pas à la fin`);
    }
  }
});

test("Je tente ne change pas (seul J'apprends gagne un cas)", () => {
  for (const cle of ["F12-1", "F13-3", "F7-1", "P4-1"]) {
    const a = CORE.genererTentative(cle, {graine: 7}).map(c => c.texte);
    const b = CORE.genererTentative(cle, {graine: 7}).map(c => c.texte);
    assert.deepEqual(a, b);
    assert.ok(!CORE.cibleTentative(cle).axes.includes("cas sans signe moins"));
  }
});

test("copie du prof, cache et VERSION du lot", () => {
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.match(lire("../outils/calcul_mental/defi_calcul_modules.html"), /defi_calcul_core\.js\?v=20261224-10/);
});
