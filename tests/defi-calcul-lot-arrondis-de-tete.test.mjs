// Lot « des arrondis de tête » (24/12/2026, remarque de Gwenaël : « 5/9 et
// 1/9, comment tu veux qu'il fasse ça de tête ? »). « Arrondir au dixième, au
// centième » (N2-2) ne pose plus de fraction : des nombres à virgule, dont ceux
// où le dernier chiffre tire de l'autre côté (5,283 ≈ 5,3). Les erreurs et les
// retours gardés sur une fraction restent lisibles.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const RETENIR = require("../outils/calcul_mental/defi_calcul_retenir.js");
const CLE = "N2-2";
const nombre = t => Number(t.replace(/\s/g, "").replace(",", "."));

test("plus une fraction : Je tente, J'apprends, les séries, les retours, la leçon, « À retenir »", () => {
  const vus = new Map();
  const voir = c => vus.set(c.texte, c);
  for (let g = 1; g <= 300; g += 1) CORE.genererTentative(CLE, {graine: g}).forEach(voir);
  for (let g = 1; g <= 20; g += 1) {
    CORE.genererSerie(CLE, {graine: g, genre: "entraine", total: 60, ordonne: false}).forEach(voir);
    CORE.casDApprendre(CLE, {graine: g}).flatMap(c => c.calculs).forEach(voir);
    for (let sorte = 0; sorte <= 5; sorte += 1) voir(CORE.calculDeRetour(CLE, {jour: "2026-12-24", empreinte: g, compteur: g, sorte}));
  }
  const niveau = CORE.niveauDe(CLE).niveau;
  [niveau.apprends.calculs.montre, niveau.apprends.calculs.ecris].forEach(voir);
  assert.ok(vus.size > 400, `${vus.size} calculs`);
  vus.forEach((c, texte) => assert.doesNotMatch(texte, /\//, texte));
  assert.doesNotMatch(niveau.bilan || niveau.apprends.bilan, /\d\/\d|…/);
  assert.doesNotMatch(JSON.stringify(RETENIR), /2\/3 = 0,666/);
});

test("la sorte qui remplace : trois chiffres, le dernier tire de l'autre côté, la réponse est juste", () => {
  const vus = new Map();
  for (let g = 1; g <= 400; g += 1) {
    const deux = CORE.genererTentative(CLE, {graine: g}).filter(c => c.forme === "ad-trompe");
    assert.equal(deux.length, 2, `deux par « Je tente » (graine ${g})`);
    deux.forEach(c => vus.set(c.texte, c));
  }
  assert.ok(vus.size >= 100, `${vus.size} calculs`);
  vus.forEach((c, texte) => {
    const m = texte.match(/^Arrondi au dixième\s: (\d+),(\d)(\d)(\d) ≈ □$/);
    assert.ok(m, texte);
    const centiemes = Number(m[3]), milliemes = Number(m[4]);
    assert.ok(centiemes < 5 ? milliemes > 5 : milliemes < 5, texte);
    const attendu = (Number(m[1]) * 10 + Number(m[2]) + (centiemes >= 5 ? 1 : 0)) / 10;
    assert.equal(Number(c.reponse), attendu, texte);
  });
});

test("les numéros gardés dans les progressions ne bougent pas", () => {
  assert.deepEqual(CORE.sortesDe(CLE).map(s => s.n), [0, 1, 2, 3, 4]);
  const formes = {"ad-dixieme": 1, "ad-centieme": 2, "ad-retenue": 3, "ad-trompe": 4, "ad-milieu": 5};
  for (let g = 1; g <= 30; g += 1) CORE.genererTentative(CLE, {graine: g}).forEach(c => assert.equal(CORE.numeroDeSorte(c), formes[c.forme], c.texte));
  // Un retour raté sur une fraction (sorte 4) revient sur un nombre à virgule.
  for (let e = 1; e <= 30; e += 1) assert.equal(CORE.calculDeRetour(CLE, {jour: "2026-12-25", empreinte: e, compteur: 3, sorte: 4}).forme, "ad-trompe");
});

test("une erreur gardée sur une fraction se relit telle quelle, et J'apprends s'ouvre avec elle", () => {
  let parcours = P.creerParcours();
  const jour = "2026-12-20";
  const anciennes = [["au centième", "2/3", "0,66", "0,67"], ["au dixième", "5/9", "", "0,6"], ["au centième", "1/9", "9", "0,11"]]
    .map(([rang, fraction, ecrit, attendue]) => ({texte: `Arrondi ${rang}\u00a0: ${fraction} ≈ □`, ecrit, attendue}));
  anciennes.forEach((r, i) => {
    parcours = P.noterRate(parcours, {module: "N2", niveau: 2, activite: P.ACTIVITES.tente, ...r}, {aujourdhui: jour, minute: 600 + i});
  });
  const relu = P.normaliserParcours(JSON.parse(JSON.stringify(parcours)), {aujourdhui: "2026-12-24"});
  const rates = P.ratesDe(relu.rates).reverse();
  const net = t => t.replace(/[\s\u00a0]/g, "");
  assert.deepEqual(rates.map(r => [net(r.texte), r.donnee, r.attendue]), anciennes.map(r => [net(r.texte), r.ecrit, r.attendue]));
  for (let g = 1; g <= 20; g += 1) {
    const cas = CORE.casDApprendre(CLE, {graine: g, rates: rates.map(r => r.texte)});
    assert.equal(cas.length, CORE.casDApprendre(CLE, {graine: g}).length);
    cas.flatMap(c => c.calculs).forEach(c => assert.doesNotMatch(c.texte, /\//));
  }
});
