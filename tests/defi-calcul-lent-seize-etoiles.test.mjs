// Défi calcul — la règle « juste, mais lent » réduite à 16 étoiles (choix de
// Gwenaël du 19/12/2026, 13 h 53). Dans Mes calculs du jour, un calcul juste
// tapé en plus de 5 s (mesurées jusqu'à Valider) ne fait pas monter
// l'étoile — elle revient demain — SEULEMENT pour les 16 étoiles à savoir
// sans réfléchir (`SEUILS.jour.lentes`). Les 23 autres étoiles « par cœur »
// (type F) n'ont plus de règle de lenteur. Rien d'autre ne change : le
// premier retour n'a toujours pas de lenteur, « Je tente » compte toujours
// ses lents à part, une procédure (type P) n'a pas de règle de temps.

import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();

const J = "2026-11-23";
const plus = (n, jour = J) => P.ajouterJours(jour, n);
const de = k => { const [module, n] = k.split("-"); return {module, niveau: Number(n)}; };

const SEIZE = ["A1-1", "A1-2", "A1-4", "A1-5", "A1-6", "M4-3", "M4-4", "M4-5", "M4-6", "M4-7", "M4-8", "M1-1", "M1-2", "X1-1", "X1-2", "X3-1"];
const LES_AUTRES = ["A1-7", "A1-8", "A1-9", "M1-5", "M1-6", "M1-7", "M1-8", "M1-10", "M1-11", "M1-12", "M1-13", "M5-1", "M5-2", "D8-1",
  "F2-1", "F2-2", "F1-1", "F1-2", "F1-3", "F1-4", "D10-2", "P1-4",
  // (Version 35 : « Doubles et moitiés à savoir » du CE1, « Heures et minutes à savoir », « Durées à savoir ».)
  "M1-14", "H1-1", "H1-8"];

// Les étoiles « par cœur » de la carte, dans son ordre.
const parCoeur = () => CARTE.modules.flatMap(m => m.types.map((t, i) => (t === "F" ? `${m.id}-${i + 1}` : null)).filter(Boolean));

// Une étoile posée à la main (comme dans defi-calcul-lot-K1-carte) : tenue
// en boîte 3, due aujourd'hui, déjà revenue (pas un premier retour).
function tenue(k) {
  const {module, niveau} = de(k);
  const p = P.creerParcours();
  const n = P.NIVEAUX[module];
  const liste = v => Array.from({length: n}, () => v);
  p.modules[module] = {vu: plus(-10), b: liste(0), e: liste(null), a: liste(0), x: liste(0), r: liste(0), q: liste(null), pe: liste(0), d: liste(null), s: liste(null), ar: liste(0), g: liste(0), c: {}};
  const ligne = p.modules[module];
  ligne.b[niveau - 1] = 3; ligne.e[niveau - 1] = J; ligne.d[niveau - 1] = plus(-10); ligne.a[niveau - 1] = 1; ligne.g[niveau - 1] = 1;
  return P.normaliserParcours(p, {aujourdhui: J});
}
const retour = (k, ms, plusRetour = {}) =>
  P.appliquerRetour(tenue(k), Object.assign(de(k), {juste: true, deuxieme: false, sorte: 1, ms, cause: 0}, plusRetour), {aujourdhui: J, carte: CARTE});
const boite = (r, k) => r.parcours.modules[de(k).module].b[de(k).niveau - 1];
const echeance = (r, k) => r.parcours.modules[de(k).module].e[de(k).niveau - 1];

test("la liste : 16 étoiles « lentes », toutes par cœur ; les 25 autres par cœur n'y sont pas", () => {
  assert.deepEqual([...P.SEUILS.jour.lentes], SEIZE);
  assert.ok(Object.isFrozen(P.SEUILS.jour.lentes));
  assert.equal(P.SEUILS.jour.lentMs, 5000, "toujours 5 s");
  const f = parCoeur();
  assert.equal(f.length, 41);
  SEIZE.forEach(k => assert.ok(f.includes(k), `${k} est par cœur`));
  assert.deepEqual(f.filter(k => !SEIZE.includes(k)).sort(), [...LES_AUTRES].sort(), "les 25 autres");
});

test("les 16 étoiles : juste mais lent (plus de 5 s), elle ne monte pas et revient demain ; rapide, elle monte", () => {
  SEIZE.forEach(k => {
    const lent = retour(k, 7000);
    assert.deepEqual([lent.mouvement.lent, lent.mouvement.monte, lent.mouvement.rate, boite(lent, k), echeance(lent, k)], [true, false, false, 3, plus(1)], k);
    const vite = retour(k, 3000);
    assert.deepEqual([vite.mouvement.lent, vite.mouvement.monte, boite(vite, k)], [false, true, 4], k);
    // 5 s pile : pas lent (au-delà de 5 s seulement, comme avant).
    assert.equal(retour(k, 5000).mouvement.lent, false, k);
  });
});

test("les 22 autres étoiles par cœur : juste, même lent, elle monte", () => {
  LES_AUTRES.forEach(k => {
    const lent = retour(k, 12000);
    assert.deepEqual([lent.mouvement.lent, lent.mouvement.monte, boite(lent, k)], [false, true, 4], k);
    assert.notEqual(echeance(lent, k), plus(1), `${k} : sa nouvelle échéance, pas demain`);
  });
});

test("rien d'autre ne change : une procédure n'a pas de règle de temps ; un faux reste un faux ; « Je tente » compte ses lents à part", () => {
  const procedure = CARTE.modules.flatMap(m => m.types.map((t, i) => (t === "P" ? `${m.id}-${i + 1}` : null)).filter(Boolean))[0];
  assert.equal(retour(procedure, 20000).mouvement.lent, false);
  assert.equal(retour(procedure, 20000).mouvement.monte, true);
  // Un calcul faux d'une des 16 : le 2e calcul est attendu, comme avant.
  const faux = retour("M4-7", 9000, {juste: false});
  assert.deepEqual([faux.mouvement.secondAVenir, faux.mouvement.lent], [true, false]);
  assert.equal(P.SEUILS.tente.lentMs, 5000);
});
