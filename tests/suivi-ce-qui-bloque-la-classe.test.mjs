// « Ma classe », La classe : la carte « Ce qui bloque la classe » (24/12/2026).
//
// Ce qui bloque PLUSIEURS élèves en ce moment, toutes applis ensemble. Le
// test exécute pointsDuCours(), telle qu'elle est écrite dans la page, avec
// les règles des onglets remplacées par de petites listes.

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const page = readFileSync(new URL("../_serveur/public/prof/index.php", import.meta.url), "utf8");

function bloc(debut) {
  const position = page.indexOf(debut);
  assert.ok(position >= 0, `la page doit contenir « ${debut} »`);
  let profondeur = 0;
  // Le corps de la fonction : à partir de l'accolade qui suit ses paramètres.
  for (let i = page.indexOf(") {", position) + 2; i < page.length; i += 1) {
    if (page[i] === "{") profondeur += 1;
    else if (page[i] === "}" && --profondeur === 0) return page.slice(position, i + 1);
  }
  throw new Error("bloc non fermé");
}

const pointsDuCours = new Function("etoilesBloquees", "blocagesConv", "PARCOURS", `
  const CALCUL_CORE = {}, CONV = {}, CONV_CARTE = {}, SEUIL_FRAGILES = 3;
  ${page.match(/const POUR_LE_COURS = .*;/)[0]}
  ${bloc("function pointsDuCours(")}
  return pointsDuCours;`)(
  lu => (lu.bloque || []).map(cle => ({cle})),
  lu => (lu.bloque || []).map(cle => ({etoile: {cle}})),
  {fragilesDeLaClasse: ([p]) => p.map(cle => ({cle, libelle: cle, eleves: 1}))});

let numero = 0;
const bilan = applis => {
  numero += 1;
  return {parApp: Object.fromEntries(Object.entries(applis).map(([cle, x]) => [cle, {eleve: {id: numero, ...x}}]))};
};
const classe = (...liste) => new Map(liste.map((b, i) => [i, b]));

test("un point ne compte qu'à partir de deux élèves, le plus partagé d'abord", () => {
  const points = pointsDuCours(classe(
    bilan({"defi-calcul": {lu: {bloque: ["A5-2", "M1-3"]}}, soley: {lu: {lisible: true, bloqueSur: {id: "lagon-8"}}}}),
    bilan({"defi-calcul": {lu: {bloque: ["M1-3"]}}, soley: {lu: {lisible: true, bloqueSur: {id: "lagon-8"}}}}),
    bilan({"defi-calcul": {lu: {bloque: ["M1-3"]}}, "defi-conversions": {lu: {bloque: ["D7"]}}})));
  assert.deepEqual(points.map(p => [p.appli, p.eleves.length]), [["defi-calcul", 3], ["soley", 2]]);
  assert.equal(points[0].etoile.cle, "M1-3");
});

test("personne ne bloque, ou chacun sur un point différent : rien", () => {
  assert.deepEqual(pointsDuCours(classe()), []);
  assert.deepEqual(pointsDuCours(classe(bilan({}), bilan({soley: {lu: {lisible: true, bloqueSur: null}}}),
    bilan({"defi-calcul": {lu: {bloque: ["A1-1"]}}}), bilan({"defi-calcul": {lu: {bloque: ["A1-4"]}}}))), []);
});

test("Défi tables : une seule ligne, trois calculs au plus, chacun raté par trois élèves ou plus", () => {
  const eleve = (...faits) => bilan({"defi-tables": {parcours: faits, lu: {}}});
  const [ligne, ...autres] = pointsDuCours(classe(
    eleve("7-8", "6-7"), eleve("7-8", "6-7"), eleve("7-8", "6-7"), eleve("7-8", "3-4"), eleve("3-4")));
  assert.equal(autres.length, 0);
  assert.deepEqual(ligne.faits.map(f => [f.libelle, f.eleves.length]), [["7-8", 4], ["6-7", 3]]);
  assert.equal(ligne.eleves.length, 4, "un élève en difficulté sur deux calculs compte une fois");
});

test("l'exemple est le dernier calcul raté sur cette étoile, jamais sur une autre", () => {
  const rate = (module, niveau, jour) => ({module, niveau, jour});
  const [point] = pointsDuCours(classe(
    bilan({"defi-calcul": {lu: {bloque: ["M1-3"], rates: [rate("M1", 3, "2026-12-20"), rate("A1", 1, "2026-12-23")]}}}),
    bilan({"defi-calcul": {lu: {bloque: ["M1-3"], rates: [rate("M1", 3, "2026-12-22")]}}})));
  assert.deepEqual(point.rate, rate("M1", 3, "2026-12-22"));
});

test("la carte se vide avec la vue, et n'écrit aucun prénom d'elle-même", () => {
  assert.match(page.match(/const ZONES_LA_CLASSE = \[[^\]]*\]/)[0], /"lc-cours-liste"/);
  assert.match(bloc("function viderZonesClasse("), /"lc-cours"/);
  assert.doesNotMatch(bloc("function dessinerPourLeCours("), /nomAffiche|lienFiche|innerHTML/);
});

// Gwenaël avait cru, devant « Pour le prochain cours », devoir la remplir.
test("le titre dit ce que la carte montre, et qu'elle se remplit toute seule", () => {
  assert.match(page, /<h2>Ce qui bloque la classe <small>calculé d’après le travail des élèves/);
  assert.doesNotMatch(page, /Pour le prochain cours/);
});
