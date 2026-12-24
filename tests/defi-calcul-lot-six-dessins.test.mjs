// Lot « les phrases de méthode » (24/12/2026) : les six dessins corrigés avec
// la page validée par Gwenaël — l'aide ne donne plus la réponse, et une petite
// case vide garde la place d'un nombre qui viendra.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");

const calculs = (cle, garder = () => true) => {
  const vus = new Map();
  for (let graine = 1; graine <= 60; graine += 1) CORE.genererSerie(cle, {graine, ordonne: false, total: 8}).filter(garder).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
};
const lu = image => AIDES.dessinerImage(image).replace(/<[^>]+>/g, "|").replace(/[\u00a0\u202f]/g, " ");
const recette = (cle, c) => CORE.ecrisDuCalcul(cle, c);

test("× et ÷ de fractions : le signe se demande d'abord, deux boutons, et l'aide ne le dit pas avant", () => {
  let vus = 0;
  ["F15-2", "F15-3"].forEach(cle => calculs(cle, c => /[×÷]/.test(c.texte) && /−/.test(c.texte)).forEach(c => {
    const r = recette(cle, c);
    if (!r) return;
    const [signe] = r.etapes;
    assert.match(signe.texte, /^Le signe du (produit|quotient) : □$/, c.texte);
    assert.deepEqual(signe.choix.map(CORE.trigoLu), ["+", "−"]);
    assert.equal(CORE.trigoLu(signe.reponse), c.reponse < 0 ? "−" : "+", c.texte);
    assert.equal(CORE.caseACode(signe.texte, 0), true);
    assert.equal(CORE.ecritureDeCase(signe.texte, 0, String(signe.reponse)), c.reponse < 0 ? "−" : "+");
    assert.doesNotMatch(lu(r.dessins[0]), /est (négatif|positif)/, c.texte);
    assert.match(lu(r.dessins[1]), /négatif|positif/, c.texte);
    assert.doesNotMatch(String(r.consigne), /= −/, c.texte);
    vus += 1;
  }));
  assert.ok(vus > 60, `${vus} calculs`);
});

test("inéquations simples : l'aide ne dit pas si le sens change", () => {
  calculs("E4-3").forEach(c => assert.doesNotMatch(lu(CORE.aideDe(c)), /le sens/, c.texte));
});

test("où va la virgule : les trois réponses se lisent sous l'aide, jusqu'aux boutons", () => {
  calculs("D16-1").forEach(c => {
    const {dessins} = recette("D16-1", c);
    [0, 1, 2].forEach(k => assert.match(lu(dessins[k]), /À la fin, je choisis/, c.texte));
    assert.doesNotMatch(lu(dessins[3]), /À la fin/, c.texte);
  });
});

test("estimer : une droite à la fois, celle du nombre à arrondir", () => {
  calculs("N2-3").forEach(c => {
    const {dessins} = recette("N2-3", c);
    const [a, b] = [c.px.a, c.px.b];
    const droite = (k, n) => (AIDES.dessinerImage(dessins[k]).replace(/aria-label="[^"]*"/, "").split("est proche de")[0].replace(/[\u00a0\u202f]/g, "").match(/>\d+</g) || []).includes(`>${n}<`);
    assert.ok(droite(0, a), `${c.texte} : ${a}`);
    if (!/÷/.test(c.texte)) assert.ok(droite(1, b), `${c.texte} : ${b}`);
  });
});

test("le nombre qui viendra garde sa petite case : jamais « = √3 »", () => {
  calculs("X9-3").forEach(c => {
    const texte = lu(CORE.aideDe(c)).replace(/\|/g, "");
    assert.doesNotMatch(texte, /√\d+ [+−] \d*√\d+ = √/, c.texte);
  });
});
