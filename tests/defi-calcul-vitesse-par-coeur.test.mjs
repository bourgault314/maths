// Défi calcul — lot 14 « la vitesse du par cœur » (demande O5 de Gwenaël,
// planche V-1 validée le 19/12/2026), version 32. Pour chaque étoile « par
// cœur » (type F), le moteur note le temps moyen d'une réponse JUSTE, de
// l'affichage à « Valider » : `vitesses`, trois nombres par étoile [rang ×
// 100 + niveau, réponses justes comptées, moyenne en centièmes de seconde],
// moyenne glissante sur les 10 dernières, un temps plafonné à 20 s. Noté à
// « Je tente » et dans Mes calculs du jour ; jamais pour une procédure
// (type P) ; une réponse fausse ne compte pas. Le professeur le lit
// (resumeProf : `vitesses`, la plus lente d'abord) ; l'élève ne le voit pas.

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
const numero = k => { const {module, niveau} = de(k); return P.CODES ? P.CODES.indexOf(module) * 100 + niveau : null; };

function tente(p, k, liste, options = {}) {
  const x = P.appliquerTentative(p, Object.assign(de(k), {reponses: liste}),
    Object.assign({aujourdhui: J, carte: CARTE, seance: false, palier: 11, ouvertes: new Set([k])}, options));
  assert.ok(!x.refuse, `${k} : Je tente accepté (${x.refuse})`);
  return x.parcours;
}
const justes = (k, ms) => Array.from({length: CORE.tailleTentative(k)}, (_, i) => ({juste: true, ms: Array.isArray(ms) ? ms[i % ms.length] : ms}));
const vitesse = (p, k) => P.vitessesDe(p.vitesses).find(v => v.module === de(k).module && v.niveau === de(k).niveau) || null;

// Une étoile posée à la main, tenue en boîte 3, due aujourd'hui, déjà revenue.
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
const retour = (k, juste, ms) =>
  P.appliquerRetour(tenue(k), Object.assign(de(k), {juste, deuxieme: false, sorte: 1, ms, cause: 0}), {aujourdhui: J, carte: CARTE});

test("version 32 : la clé `vitesses`, vide au départ, la clé de stockage -32", () => {
  assert.equal(P.VERSION, 32);
  assert.equal(P.VERSION_VITESSES, 32);
  assert.equal(CORE.VERSION_CARTE, 32);
  assert.equal(P.CLE_STOCKAGE, "mathsgo-defi-calcul-progression-32");
  assert.equal(P.CLE_STOCKAGE_31, "mathsgo-defi-calcul-progression-31");
  assert.deepEqual(P.creerParcours().vitesses, []);
  assert.deepEqual([P.SEUILS.vitesse.sur, P.SEUILS.vitesse.plafondMs], [10, 20000]);
});

test("Je tente, étoile par cœur : la moyenne de ses réponses justes, en centièmes", () => {
  const p = tente(P.creerParcours(), "A1-1", justes("A1-1", [1500, 2500]));
  const v = vitesse(p, "A1-1");
  assert.equal(v.reponses, CORE.tailleTentative("A1-1"));
  assert.ok(v.centiemes >= 150 && v.centiemes <= 250, `entre 1,5 s et 2,5 s (${v.centiemes})`);
  // Une réponse fausse ne compte pas ; un temps absent ou nul non plus.
  const avec = justes("A1-4", 2000).map((r, i) => (i === 0 ? {juste: false, ms: 9000} : i === 1 ? {juste: true, ms: 0} : r));
  const q = tente(P.creerParcours(), "A1-4", avec);
  assert.deepEqual([vitesse(q, "A1-4").reponses, vitesse(q, "A1-4").centiemes], [CORE.tailleTentative("A1-4") - 2, 200]);
});

test("un temps est plafonné à 20 s ; la moyenne glisse sur les 10 dernières", () => {
  let p = tente(P.creerParcours(), "A1-1", justes("A1-1", 60000));
  assert.equal(vitesse(p, "A1-1").centiemes, 2000, "20 s au plus");
  for (let i = 0; i < 60; i += 1) P.noterVitesse(p, "A1", 0, 1000);
  assert.ok(vitesse(p, "A1-1").centiemes <= 110, `les anciennes lenteurs sont oubliées (${vitesse(p, "A1-1").centiemes})`);
});

test("une procédure (type P) n'est jamais notée", () => {
  assert.equal(CARTE.modules.find(m => m.id === "A2").types[0], "P");
  const p = tente(P.creerParcours(), "A2-1", justes("A2-1", 2000));
  assert.deepEqual(p.vitesses, []);
});

test("Mes calculs du jour : un calcul juste d'une étoile par cœur est noté, un faux non", () => {
  const juste = retour("M4-5", true, 3200);
  assert.deepEqual([vitesse(juste.parcours, "M4-5").reponses, vitesse(juste.parcours, "M4-5").centiemes], [1, 320]);
  const faux = retour("M4-5", false, 3200);
  assert.deepEqual(faux.parcours.vitesses, []);
  // Une procédure, même juste : rien.
  assert.deepEqual(retour("A2-1", true, 3200).parcours.vitesses, []);
});

test("relue : une progression de version 31 n'a pas de vitesses ; une liste trafiquée est nettoyée", () => {
  const p = tente(P.creerParcours(), "A1-1", justes("A1-1", 2000));
  const relu = P.normaliserParcours(JSON.parse(JSON.stringify(p)), {aujourdhui: J});
  assert.deepEqual(relu.vitesses, p.vitesses, "version 32 : gardées");
  const vieille = JSON.parse(JSON.stringify(p)); vieille.version = 31;
  assert.deepEqual(P.normaliserParcours(vieille, {aujourdhui: J}).vitesses, [], "version 31 : rien");
  assert.deepEqual(P.normaliserVitesses([numero("A1-1"), 3, 250, 999999, 1, 1, numero("A1-4"), 0, 10, numero("A1-5"), 2, 5000, "x"]),
    [numero("A1-1"), 3, 250], "une étoile inconnue, un compte nul, une moyenne hors bornes : écartés");
});

test("deux appareils : pour une étoile, celle qui a compté le plus de réponses gagne", () => {
  const a = [numero("A1-1"), 4, 300, numero("A1-4"), 9, 150];
  const b = [numero("A1-1"), 7, 500, numero("M4-5"), 2, 410];
  assert.deepEqual(P.fusionnerVitesses(a, b), [numero("A1-1"), 7, 500, numero("A1-4"), 9, 150, numero("M4-5"), 2, 410]);
  assert.deepEqual(P.fusionnerVitesses(b, a), P.fusionnerVitesses(a, b), "dans les deux sens");
});

test("le professeur : resumeProf rend les vitesses, la plus lente d'abord", () => {
  let p = tente(P.creerParcours(), "A1-1", justes("A1-1", 1800));
  p = tente(p, "A1-4", justes("A1-4", 6800));
  p = tente(p, "A1-5", justes("A1-5", 3400));
  const r = P.resumeProf(p, CARTE, J);
  assert.deepEqual(r.vitesses.map(v => [`${v.module}-${v.niveau}`, v.centiemes]), [["A1-4", 680], ["A1-5", 340], ["A1-1", 180]]);
});
