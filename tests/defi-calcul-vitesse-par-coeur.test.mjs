// Défi calcul — lot 14 « la vitesse du par cœur » (demande O5 de Gwenaël,
// planche V-1 validée le 19/12/2026), version 32. Pour chaque étoile « par
// cœur » (type F), le moteur garde les 10 dernières réponses JUSTES, chacune
// avec son temps (de l'affichage à « Valider ») : `vitesses`, quatre nombres
// par réponse [rang × 100 + niveau, ordre, identifiant, centièmes] — le
// modèle commun de la fusion (AGENTS.md) : un identifiant tiré au hasard,
// un ordre (le plus grand connu, plus un), jamais l'heure. Un temps plafonné
// à 20 s. Noté à « Je tente » et dans Mes calculs du jour (pas au premier
// retour) ; jamais pour une procédure (type P) ; une réponse fausse ne
// compte pas. Deux appareils : l'union par identifiant. Le professeur lit la
// moyenne exacte de ces 10 dernières (resumeProf : `vitesses`, la plus lente
// d'abord) ; l'élève ne le voit pas.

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

// Un hasard fixe, pour des identifiants qui se rejouent.
const graine = (n = 1) => { let x = n; return () => { x = (x * 48271) % 2147483647; return x / 2147483647; }; };
function tente(p, k, liste, options = {}) {
  const x = P.appliquerTentative(p, Object.assign(de(k), {reponses: liste}),
    Object.assign({aujourdhui: J, carte: CARTE, seance: false, palier: 11, ouvertes: new Set([k]), hasard: graine(7)}, options));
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
const retour = (k, juste, ms, p = tenue(k)) =>
  P.appliquerRetour(p, Object.assign(de(k), {juste, deuxieme: false, sorte: 1, ms, cause: 0}), {aujourdhui: J, carte: CARTE, hasard: graine(3)});

test("version 32 : la clé `vitesses`, vide au départ, la clé de stockage -32", () => {
  assert.equal(P.VERSION, 32);
  assert.equal(P.VERSION_VITESSES, 32);
  assert.equal(CORE.VERSION_CARTE, 32);
  assert.equal(P.CLE_STOCKAGE, "mathsgo-defi-calcul-progression-32");
  assert.equal(P.CLE_STOCKAGE_31, "mathsgo-defi-calcul-progression-31");
  assert.deepEqual(P.creerParcours().vitesses, []);
  assert.deepEqual({...P.SEUILS.vitesse}, {sur: 10, plafondMs: 20000});
  assert.deepEqual([P.VITESSES.taille, P.VITESSES.ordreMax, P.VITESSES.idMax], [4, 99999, 999999]);
});

test("Je tente, étoile par cœur : chaque réponse juste, son ordre, son identifiant, son temps ; la moyenne exacte", () => {
  const n = Math.min(CORE.tailleTentative("A1-1"), 10);
  const p = tente(P.creerParcours(), "A1-1", justes("A1-1", [1500, 2500]));
  const v = vitesse(p, "A1-1");
  assert.equal(v.reponses, n);
  assert.equal(p.vitesses.length, 4 * n);
  const lignes = Array.from({length: n}, (_, i) => p.vitesses.slice(4 * i, 4 * i + 4));
  assert.deepEqual(lignes.map(l => l[1]), Array.from({length: n}, (_, i) => i + 1), "ordres 1, 2, 3…");
  assert.equal(new Set(lignes.map(l => l[2])).size, n, "des identifiants tous différents");
  // Une réponse fausse ne compte pas ; un temps absent ou nul non plus.
  const avec = justes("A1-4", 2000).map((r, i) => (i === 0 ? {juste: false, ms: 9000} : i === 1 ? {juste: true, ms: 0} : r));
  const q = tente(P.creerParcours(), "A1-4", avec);
  assert.deepEqual([vitesse(q, "A1-4").reponses, vitesse(q, "A1-4").centiemes], [Math.min(CORE.tailleTentative("A1-4") - 2, 10), 200]);
});

test("relecture de Codex (2e) : deux réponses rapides au même centième restent deux réponses", () => {
  // 4 000 ms ×4, puis 601 et 603 ms : arrondies, les deux dernières font 60 centièmes chacune.
  const reponses = [4000, 4000, 4000, 4000, 601, 603].map(ms => ({juste: true, ms}));
  const p = P.creerParcours();
  reponses.forEach(r => P.noterVitesse(p, "A1", 0, r.ms, graine(5)));
  const v = vitesse(p, "A1-1");
  assert.deepEqual([v.reponses, v.centiemes], [6, Math.round((4 * 400 + 60 + 60) / 6)]);
  // Même avec le même tirage à chaque fois : l'identifiant change.
  const q = P.creerParcours();
  for (let i = 0; i < 6; i += 1) P.noterVitesse(q, "A1", 0, 600, () => 0.5);
  assert.equal(vitesse(q, "A1-1").reponses, 6);
});

test("l'ordre du temps est l'ordre noté, pas le temps : une réponse à 5 s puis une à 0,6 s, puis 9 à 2 s", () => {
  const p = P.creerParcours();
  const h = graine(11);
  P.noterVitesse(p, "A1", 0, 5000, h);
  P.noterVitesse(p, "A1", 0, 600, h);
  for (let i = 0; i < 9; i += 1) P.noterVitesse(p, "A1", 0, 2000, h);
  const v = vitesse(p, "A1-1");
  assert.deepEqual([v.reponses, v.centiemes], [10, Math.round((60 + 9 * 200) / 10)], "c'est la réponse à 5 s, la plus ancienne, qui sort");
});

test("un temps est plafonné à 20 s ; la moyenne est celle des 10 dernières, exactement", () => {
  const p = P.creerParcours();
  const h = graine(2);
  for (let i = 0; i < 10; i += 1) P.noterVitesse(p, "A1", 0, 60000, h);
  assert.deepEqual([vitesse(p, "A1-1").reponses, vitesse(p, "A1-1").centiemes], [10, 2000], "20 s au plus");
  for (let i = 0; i < 10; i += 1) P.noterVitesse(p, "A1", 0, 1000, h);
  assert.deepEqual([vitesse(p, "A1-1").reponses, vitesse(p, "A1-1").centiemes, vitesse(p, "A1-1").dixiemes], [10, 100, 10], "10 lentes puis 10 rapides : 1,0 s");
  assert.equal(p.vitesses.length, 40, "10 réponses gardées, pas plus");
});

test("l'ordre ne se resserre jamais (3e relecture de Codex) : à la borne, plus rien n'est noté ; une vieille copie ne fait rien perdre", () => {
  const n = P.CODES.indexOf("A1") * 100 + 1;
  assert.equal(P.VITESSES.ordreMax, 99999);
  // Une étoile à l'ordre 9 990…9 999 (l'ancienne borne) : les réponses suivantes prennent 10 000, 10 001…
  const vieille = Array.from({length: 10}, (_, i) => [n, 9990 + i, 100 + i, 600]).flat();
  const p = Object.assign(P.creerParcours(), {vitesses: vieille.slice()});
  for (let i = 0; i < 10; i += 1) P.noterVitesse(p, "A1", 0, 1000, graine(60 + i));
  assert.deepEqual(P.vitessesDe(p.vitesses).map(v => [v.reponses, v.dixiemes]), [[10, 10]]);
  // Réunie avec la vieille copie, dans les deux sens : les neuves restent.
  for (const f of [P.fusionnerVitesses(p.vitesses, vieille), P.fusionnerVitesses(vieille, p.vitesses)]) {
    assert.deepEqual(P.vitessesDe(f).map(v => [v.reponses, v.dixiemes]), [[10, 10]]);
  }
  // À la borne : plus rien n'est noté, rien de ce qui est gardé ne bouge.
  const plein = Object.assign(P.creerParcours(), {vitesses: [n, 99999, 7, 300]});
  P.noterVitesse(plein, "A1", 0, 1000, graine(1));
  assert.deepEqual(plein.vitesses, [n, 99999, 7, 300]);
});

test("le tri suit le temps affiché : 3,05 s (3,1 s) avant 3,048 s (3,0 s)", () => {
  const a = numero("A1-1"), b = numero("A1-2");
  const v = P.vitessesDe([a, 1, 1, 304, a, 2, 2, 304, a, 3, 3, 304, a, 4, 4, 304, a, 5, 5, 308, b, 1, 1, 305]);
  assert.deepEqual(v.map(x => [`${x.module}-${x.niveau}`, x.centiemes, x.dixiemes]), [["A1-2", 305, 31], ["A1-1", 305, 30]]);
});

test("une procédure (type P) n'est jamais notée ; lue dans une liste trafiquée, le professeur ne la voit pas", () => {
  assert.equal(CARTE.modules.find(m => m.id === "A2").types[0], "P");
  const p = tente(P.creerParcours(), "A2-1", justes("A2-1", 2000));
  assert.deepEqual(p.vitesses, []);
  const trafique = Object.assign(P.creerParcours(), {vitesses: [numero("A2-1"), 1, 9, 888, numero("A1-1"), 1, 9, 250]});
  assert.deepEqual(P.resumeProf(trafique, CARTE, J).vitesses.map(v => `${v.module}-${v.niveau}`), ["A1-1"]);
});

test("Mes calculs du jour : un calcul juste d'une étoile par cœur est noté, un faux non, un premier retour non", () => {
  const juste = retour("M4-5", true, 3200);
  assert.deepEqual([vitesse(juste.parcours, "M4-5").reponses, vitesse(juste.parcours, "M4-5").centiemes], [1, 320]);
  assert.deepEqual(retour("M4-5", false, 3200).parcours.vitesses, []);
  assert.deepEqual(retour("A2-1", true, 3200).parcours.vitesses, [], "une procédure, même juste : rien");
  // Un premier retour : l'étoile dans la boîte d'entrée, rien d'attendu ; ses trois calculs n'ont qu'un temps.
  const neuf = tenue("M4-5");
  neuf.modules.M4.b[4] = P.SEUILS.revision.entree;
  neuf.modules.M4.w[4] = 0;
  for (const faux of [0, 1, 2]) {
    const r = P.appliquerRetour(P.normaliserParcours(JSON.parse(JSON.stringify(neuf)), {aujourdhui: J}),
      {module: "M4", niveau: 5, juste: faux === 0, deuxieme: false, sorte: 1, ms: 3200, cause: 0, premier: {calculs: 3, faux}},
      {aujourdhui: J, carte: CARTE, hasard: graine(1)});
    assert.ok(!r.refuse, `premier retour, ${faux} faux : accepté (${r.refuse})`);
    if (faux === 1) assert.deepEqual([r.mouvement.secondAVenir, r.mouvement.accident], [false, true], "c'est bien un premier retour (un faux : retrouvée)");
    assert.deepEqual(r.parcours.vitesses, [], `premier retour, ${faux} faux : rien de noté`);
  }
});

test("relue : une progression de version 31 n'a pas de vitesses ; une liste trafiquée est nettoyée", () => {
  const p = tente(P.creerParcours(), "A1-1", justes("A1-1", 2000));
  const relu = P.normaliserParcours(JSON.parse(JSON.stringify(p)), {aujourdhui: J});
  assert.deepEqual(relu.vitesses, p.vitesses, "version 32 : gardées");
  const vieille = JSON.parse(JSON.stringify(p)); vieille.version = 31;
  assert.deepEqual(P.normaliserParcours(vieille, {aujourdhui: J}).vitesses, [], "version 31 : rien");
  assert.deepEqual(P.normaliserVitesses([numero("A1-1"), 5, 77, 250, 999999, 1, 1, 1, numero("A1-4"), 0, 3, 10, numero("A1-5"), 2, 4, 5000,
    numero("A1-1"), 5, 77, 250, numero("A1-6"), 100000, 1, 100, numero("A1-7"), 1, 1000000, 100, "x"]),
    [numero("A1-1"), 5, 77, 250], "une étoile inconnue, un ordre nul ou trop grand, un identifiant trop grand, un temps hors bornes, un doublon : écartés");
});

test("deux appareils : l'union par identifiant, rien de perdu, rien de compté deux fois, le même dans les deux sens", () => {
  // Un départ commun de 4 réponses à 2 s ; A ajoute 1 s, B ajoute 5 s (relecture de Codex, point 1).
  const base = P.creerParcours();
  const h = graine(9);
  for (let i = 0; i < 4; i += 1) P.noterVitesse(base, "A1", 0, 2000, h);
  const a = JSON.parse(JSON.stringify(base)); P.noterVitesse(a, "A1", 0, 1000, graine(21));
  const b = JSON.parse(JSON.stringify(base)); P.noterVitesse(b, "A1", 0, 5000, graine(22));
  const ab = P.fusionnerVitesses(a.vitesses, b.vitesses);
  assert.deepEqual(ab, P.fusionnerVitesses(b.vitesses, a.vitesses), "dans les deux sens");
  assert.deepEqual(P.fusionnerVitesses(ab, ab), ab, "réunie avec elle-même : rien ne change");
  const v = P.vitessesDe(ab)[0];
  assert.deepEqual([v.reponses, v.centiemes], [6, 233], "6 réponses, 2,33 s");
  // Après la fusion, une réponse de plus prend l'ordre suivant.
  const c = {vitesses: ab};
  P.noterVitesse(c, "A1", 0, 3000, graine(30));
  assert.equal(c.vitesses[c.vitesses.length - 3], 6);
  // Plus de 10 en tout : les 10 dernières.
  for (let i = 0; i < 8; i += 1) P.noterVitesse(c, "A1", 0, 3000, graine(40 + i));
  assert.equal(P.vitessesDe(P.fusionnerVitesses(ab, c.vitesses))[0].reponses, 10);
});

test("le professeur : resumeProf rend les vitesses, la plus lente d'abord, en centièmes et en dixièmes", () => {
  let p = tente(P.creerParcours(), "A1-1", justes("A1-1", 1800));
  p = tente(p, "A1-4", justes("A1-4", 6800));
  p = tente(p, "A1-5", justes("A1-5", 3400));
  const r = P.resumeProf(p, CARTE, J);
  assert.deepEqual(r.vitesses.map(v => [`${v.module}-${v.niveau}`, v.centiemes, v.dixiemes]), [["A1-4", 680, 68], ["A1-5", 340, 34], ["A1-1", 180, 18]]);
  // Un seul arrondi : 3,048 s de moyenne s'affiche 3,0 s.
  const n = numero("A1-1");
  const q = P.vitessesDe([n, 1, 1, 304, n, 2, 2, 304, n, 3, 3, 304, n, 4, 4, 304, n, 5, 5, 308]);
  assert.deepEqual([q[0].centiemes, q[0].dixiemes], [305, 30]);
});
