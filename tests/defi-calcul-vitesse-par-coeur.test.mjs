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

const T0 = Date.UTC(2026, 10, 23, 8, 0, 0); // le 23/11/2026, 8 h UTC
const SECONDE0 = Math.floor((T0 - Date.UTC(2026, 0, 1)) / 1000);
function tente(p, k, liste, options = {}) {
  const x = P.appliquerTentative(p, Object.assign(de(k), {reponses: liste}),
    Object.assign({aujourdhui: J, carte: CARTE, seance: false, palier: 11, ouvertes: new Set([k]), maintenant: T0}, options));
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
const retour = (k, juste, ms, p = tenue(k), maintenant = T0) =>
  P.appliquerRetour(p, Object.assign(de(k), {juste, deuxieme: false, sorte: 1, ms, cause: 0}), {aujourdhui: J, carte: CARTE, maintenant});

test("version 32 : la clé `vitesses`, vide au départ, la clé de stockage -32", () => {
  assert.equal(P.VERSION, 32);
  assert.equal(P.VERSION_VITESSES, 32);
  assert.equal(CORE.VERSION_CARTE, 32);
  assert.equal(P.CLE_STOCKAGE, "mathsgo-defi-calcul-progression-32");
  assert.equal(P.CLE_STOCKAGE_31, "mathsgo-defi-calcul-progression-31");
  assert.deepEqual(P.creerParcours().vitesses, []);
  assert.deepEqual({...P.SEUILS.vitesse}, {sur: 10, plafondMs: 20000});
});

test("Je tente, étoile par cœur : chaque réponse juste, à sa seconde, avec son temps ; la moyenne exacte", () => {
  const n = CORE.tailleTentative("A1-1");
  const p = tente(P.creerParcours(), "A1-1", justes("A1-1", [1500, 2500]));
  const v = vitesse(p, "A1-1");
  assert.equal(v.reponses, Math.min(n, 10));
  assert.equal(p.vitesses.length, 3 * Math.min(n, 10));
  assert.equal(p.vitesses[p.vitesses.length - 2], SECONDE0, "la dernière finit à l'instant de l'envoi");
  // Une réponse fausse ne compte pas ; un temps absent ou nul non plus.
  const avec = justes("A1-4", 2000).map((r, i) => (i === 0 ? {juste: false, ms: 9000} : i === 1 ? {juste: true, ms: 0} : r));
  const q = tente(P.creerParcours(), "A1-4", avec);
  assert.deepEqual([vitesse(q, "A1-4").reponses, vitesse(q, "A1-4").centiemes], [Math.min(CORE.tailleTentative("A1-4") - 2, 10), 200]);
});

test("un temps est plafonné à 20 s ; la moyenne est celle des 10 dernières, exactement (relecture de Codex, point 3)", () => {
  const p = P.creerParcours();
  for (let i = 0; i < 10; i += 1) P.noterVitesse(p, "A1", 0, 60000, T0 + i * 60000);
  assert.deepEqual([vitesse(p, "A1-1").reponses, vitesse(p, "A1-1").centiemes], [10, 2000], "20 s au plus");
  for (let i = 10; i < 20; i += 1) P.noterVitesse(p, "A1", 0, 1000, T0 + i * 60000);
  assert.deepEqual([vitesse(p, "A1-1").reponses, vitesse(p, "A1-1").centiemes], [10, 100], "10 lentes puis 10 rapides : 1,0 s");
  assert.equal(p.vitesses.length, 30, "10 réponses gardées, pas plus");
});

test("une procédure (type P) n'est jamais notée ; lue dans une liste trafiquée, le professeur ne la voit pas", () => {
  assert.equal(CARTE.modules.find(m => m.id === "A2").types[0], "P");
  const p = tente(P.creerParcours(), "A2-1", justes("A2-1", 2000));
  assert.deepEqual(p.vitesses, []);
  const trafique = Object.assign(P.creerParcours(), {vitesses: [numero("A2-1"), SECONDE0, 888, numero("A1-1"), SECONDE0, 250]});
  assert.deepEqual(P.resumeProf(trafique, CARTE, J).vitesses.map(v => `${v.module}-${v.niveau}`), ["A1-1"]);
});

test("Mes calculs du jour : un calcul juste d'une étoile par cœur est noté, un faux non, un premier retour non", () => {
  const juste = retour("M4-5", true, 3200);
  assert.deepEqual([vitesse(juste.parcours, "M4-5").reponses, vitesse(juste.parcours, "M4-5").centiemes], [1, 320]);
  assert.deepEqual(retour("M4-5", false, 3200).parcours.vitesses, []);
  assert.deepEqual(retour("A2-1", true, 3200).parcours.vitesses, [], "une procédure, même juste : rien");
  // Un premier retour (l'étoile jamais revenue) : ses trois calculs n'ont qu'un temps — rien n'est noté.
  const neuf = tenue("M4-5");
  neuf.modules.M4.a[4] = 0;
  const premier = P.appliquerRetour(neuf, {module: "M4", niveau: 5, juste: true, deuxieme: false, sorte: 1, ms: 3200, cause: 0,
    premier: {calculs: 3, faux: 0}}, {aujourdhui: J, carte: CARTE, maintenant: T0});
  if (!premier.refuse && premier.mouvement && premier.mouvement.premierRetour) assert.deepEqual(premier.parcours.vitesses, []);
});

test("relue : une progression de version 31 n'a pas de vitesses ; une liste trafiquée est nettoyée", () => {
  const p = tente(P.creerParcours(), "A1-1", justes("A1-1", 2000));
  const relu = P.normaliserParcours(JSON.parse(JSON.stringify(p)), {aujourdhui: J});
  assert.deepEqual(relu.vitesses, p.vitesses, "version 32 : gardées");
  const vieille = JSON.parse(JSON.stringify(p)); vieille.version = 31;
  assert.deepEqual(P.normaliserParcours(vieille, {aujourdhui: J}).vitesses, [], "version 31 : rien");
  assert.deepEqual(P.normaliserVitesses([numero("A1-1"), 5, 250, 999999, 1, 1, numero("A1-4"), 0, 10, numero("A1-5"), 2, 5000,
    numero("A1-1"), 5, 250, numero("A1-6"), 1000000000, 100, "x"]),
    [numero("A1-1"), 5, 250], "une étoile inconnue, une seconde nulle ou trop grande, un temps hors bornes, un doublon : écartés");
});

test("deux appareils (relecture de Codex, point 1) : la réunion des réponses, rien de perdu, rien de compté deux fois", () => {
  // Un départ commun de 4 réponses à 2 s ; A ajoute 1 s, B ajoute 5 s.
  const base = P.creerParcours();
  for (let i = 0; i < 4; i += 1) P.noterVitesse(base, "A1", 0, 2000, T0 + i * 60000);
  const a = JSON.parse(JSON.stringify(base)); P.noterVitesse(a, "A1", 0, 1000, T0 + 10 * 60000);
  const b = JSON.parse(JSON.stringify(base)); P.noterVitesse(b, "A1", 0, 5000, T0 + 11 * 60000);
  const ab = P.fusionnerVitesses(a.vitesses, b.vitesses);
  assert.deepEqual(ab, P.fusionnerVitesses(b.vitesses, a.vitesses), "dans les deux sens");
  const v = P.vitessesDe(ab)[0];
  assert.deepEqual([v.reponses, v.centiemes], [6, 233], "6 réponses, 2,33 s");
  // Plus de 10 en tout : les 10 plus récentes.
  const c = P.creerParcours();
  for (let i = 0; i < 8; i += 1) P.noterVitesse(c, "A1", 0, 3000, T0 + (20 + i) * 60000);
  assert.equal(P.vitessesDe(P.fusionnerVitesses(ab, c.vitesses))[0].reponses, 10);
});

test("le professeur : resumeProf rend les vitesses, la plus lente d'abord", () => {
  let p = tente(P.creerParcours(), "A1-1", justes("A1-1", 1800));
  p = tente(p, "A1-4", justes("A1-4", 6800));
  p = tente(p, "A1-5", justes("A1-5", 3400));
  const r = P.resumeProf(p, CARTE, J);
  assert.deepEqual(r.vitesses.map(v => [`${v.module}-${v.niveau}`, v.centiemes]), [["A1-4", 680], ["A1-5", 340], ["A1-1", 180]]);
});
