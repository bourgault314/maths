// Défi calcul, lot « deux appareils » (29/11/2026, correctif du 30/11 : le
// « lot simplifié » choisi par Gwenaël après la relecture de Codex) — vieux
// code B4 et G2, rapport C de l'audit du 28/11 (« Deux appareils peuvent
// masquer une difficulté »). Un téléphone resté hors connexion, un onglet
// resté ouvert depuis la veille et l'ordinateur du collège, partis du même
// état : leur fusion, dans tous les ordres, garde ce qui s'est passé.
//  1. une réussite plus récente n'est jamais effacée par un vieux raté (le
//     dernier geste réglé de l'étoile, `w`) ; le même jour, le plus prudent
//     (un calcul faux avant une réussite, une perte avant les deux) — un
//     regain vient après la perte ;
//  2. les essais d'une étoile pas tenue (« Je tente » ratés, J'apprends
//     arrêté) se réunissent par le plus grand de chaque compte : deux essais
//     joués sans connexion sur deux appareils comptent pour UN (limite
//     connue, gardée), mais rien d'autre ne disparaît ; le jour du dernier
//     raté est le plus récent et ne recule jamais, même sur un appareil dont
//     l'horloge recule ;
//  3. le compte des arrêts s'arrête à 9 (il tournait, 10 → 7) ;
//  4. la version 15 se relit sans rien perdre ; la page du professeur dit la
//     règle du 29/11 (« ratée au retour, elle est partie »).
// Chaque scénario de la relecture de Codex du 30/11 est rejoué ici, avec le
// résultat du lot simplifié.

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
// (Lot 5e-A, version 19 : neuf étages — `ceintures`, `paliers` et `quarts` ont
// neuf places ; une copie d'avant en a six, complétées de vides à la relecture.)
const neufPlaces = (champ, v) => (["ceintures", "paliers", "quarts"].includes(champ) && Array.isArray(v) && v.length >= 6 && v.length < 11 ? [...v, ...Array(11 - v.length).fill(champ === "quarts" ? 0 : null)] : v); // (lot CP « Jusqu’à 20 » : dix places, la seconde ; lot « la première » : onze)
const CARTE = CORE.carte();
const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const copie = x => JSON.parse(JSON.stringify(x));

// Deux onglets : deux sources (chaque onglet tire la sienne).
const TELEPHONE = 1137;
const COLLEGE = 4821;
const o = (jour, source) => ({aujourdhui: jour, carte: CARTE, source});
const six = () => Array.from({length: 6}, () => ({juste: true, ms: 1500}));
const deuxFaux = () => [{juste: false, ms: 1500}, {juste: false, ms: 1500}];
const exiger = (r, quoi) => { assert.equal(r.refuse, undefined, `${quoi} : ${r.refuse}`); return r.parcours; };
const [M, N] = ["A1", 1]; // « Sommes jusqu'à 10 »
const tenter = (p, jour, source, reussi) => exiger(P.appliquerTentative(p, {module: M, niveau: N, reponses: reussi ? six() : deuxFaux(), causes: reussi ? {} : {1: 2}}, o(jour, source)), `« Je tente » le ${jour}`);
const arreter = (p, jour, source) => exiger(P.appliquerSerie(p, {module: M, niveau: N, genre: "apprends", manip: true, tempsFini: true,
  reponses: Array.from({length: 4}, () => ({juste: false, outil: "perles"}))}, o(jour, source)), `J'apprends le ${jour}`);
const repondre = (p, jour, source, juste) => {
  const l = P.normaliserParcours(p, {aujourdhui: jour}).modules[M];
  const deuxieme = Boolean(l.x[N - 1] & 2);
  return exiger(P.appliquerRetour(p, {module: M, niveau: N, juste, ms: 1500, deuxieme, premierLe: deuxieme ? l.q[N - 1] : undefined, cause: juste ? 0 : 1}, o(jour, source)), `retour le ${jour}`);
};
const rater = (p, jour, source) => repondre(repondre(p, jour, source, false), jour, source, false);
// Ce que la page du professeur lit (resumeProf), pour l'étoile.
function vue(p, jour) {
  const m = P.resumeProf(p, CARTE, jour).modules.find(x => x.id === M);
  const i = N - 1;
  return {boite: m.boites[i], grille: m.grille[i], tentes: m.tentes[i], tenteLe: m.tenteLe[i], arrets: m.arrets[i], perdues: m.perdues[i], retour: m.echeances[i]};
}
// La fusion dans les deux ordres : la même ; puis ce que lit le professeur.
function fusion(a, b, jour) {
  const ab = P.fusionner(a, b, {aujourdhui: jour, carte: CARTE});
  const ba = P.fusionner(b, a, {aujourdhui: jour, carte: CARTE});
  assert.deepEqual(ab, ba, "fusion(téléphone, collège) = fusion(collège, téléphone)");
  assert.deepEqual(P.fusionner(ab, a, {aujourdhui: jour, carte: CARTE}), ab, "le téléphone qui revient ne change rien");
  assert.deepEqual(P.fusionner(ab, b, {aujourdhui: jour, carte: CARTE}), ab, "l'ordinateur qui revient ne change rien");
  return vue(ab, jour);
}
const VIDE = P.normaliserParcours({}, {aujourdhui: "2026-11-09"});
// Gagnée le 20/11 (un « Je tente » raté la veille : boîte 2, retour le 21).
const GAGNEE = tenter(tenter(VIDE, "2026-11-19", TELEPHONE, false), "2026-11-20", TELEPHONE, true);

test("1. deux « Je tente » ratés, un sur chaque appareil sans connexion (09/11 au téléphone, 12/11 au collège) : un essai (le plus grand des deux comptes — limite connue du lot simplifié), mais daté du 12/11, le plus récent", () => {
  const a = tenter(VIDE, "2026-11-09", TELEPHONE, false);
  const b = tenter(VIDE, "2026-11-12", COLLEGE, false);
  assert.deepEqual(fusion(a, b, "2026-11-12"), {boite: 0, grille: "essai", tentes: 1, tenteLe: "2026-11-12", arrets: 0, perdues: 0, retour: null});
  // Sur un seul appareil (ou après une synchronisation entre les deux) : deux.
  const seul = tenter(a, "2026-11-12", COLLEGE, false);
  assert.deepEqual(fusion(seul, a, "2026-11-12"), {boite: 0, grille: "essai", tentes: 2, tenteLe: "2026-11-12", arrets: 0, perdues: 0, retour: null});
});

test("2. deux « Je tente » ratés le même jour sur deux appareils sans connexion : un essai ; le même essai revu deux fois : un", () => {
  const a = tenter(VIDE, "2026-11-12", TELEPHONE, false);
  const b = tenter(VIDE, "2026-11-12", COLLEGE, false);
  assert.equal(fusion(a, b, "2026-11-12").tentes, 1);
  assert.equal(fusion(a, copie(a), "2026-11-12").tentes, 1);
});

test("3. J'apprends arrêté deux fois au téléphone, une fois au collège, sans connexion : deux arrêts (le plus grand) ; trois sur un appareil : « à voir en classe »", () => {
  const a = arreter(arreter(VIDE, "2026-11-09", TELEPHONE), "2026-11-10", TELEPHONE);
  const b = arreter(VIDE, "2026-11-12", COLLEGE);
  assert.deepEqual(fusion(a, b, "2026-11-12"), {boite: 0, grille: "essai", tentes: 0, tenteLe: null, arrets: 2, perdues: 0, retour: null});
  assert.deepEqual(fusion(arreter(a, "2026-11-12", COLLEGE), b, "2026-11-12"), {boite: 0, grille: "classe", tentes: 0, tenteLe: null, arrets: 3, perdues: 0, retour: null});
});

test("4. (B4) retours réussis le 21 et le 24 au téléphone, le retour du 21 raté au collège : l'étoile reste, en boîte 4 — la réussite la plus récente n'est pas effacée ; la perte est comptée", () => {
  const a = repondre(repondre(GAGNEE, "2026-11-21", TELEPHONE, true), "2026-11-24", TELEPHONE, true);
  const b = rater(GAGNEE, "2026-11-21", COLLEGE);
  assert.deepEqual(fusion(a, b, "2026-11-24"), {boite: 4, grille: "tenu", tentes: 0, tenteLe: null, arrets: 0, perdues: 1, retour: "2026-12-01"});
});

test("5. retour réussi le 21 au téléphone, raté le 22 au collège : le raté est le plus récent, l'étoile part", () => {
  const a = repondre(GAGNEE, "2026-11-21", TELEPHONE, true);
  const b = rater(GAGNEE, "2026-11-22", COLLEGE);
  assert.deepEqual(fusion(a, b, "2026-11-22"), {boite: 0, grille: "perdue", tentes: 0, tenteLe: null, arrets: 0, perdues: 1, retour: null});
});

test("6. le même retour, le même jour : réussi d'un côté, raté (perdue) de l'autre — elle part ; perdue puis regagnée — regagnée, en boîte 2", () => {
  const reussi = repondre(GAGNEE, "2026-11-21", TELEPHONE, true);
  const perdue = rater(GAGNEE, "2026-11-21", COLLEGE);
  assert.equal(fusion(reussi, perdue, "2026-11-21").grille, "perdue");
  const regagnee = tenter(perdue, "2026-11-21", COLLEGE, true);
  assert.deepEqual(fusion(reussi, regagnee, "2026-11-21"), {boite: 2, grille: "gagnee", tentes: 0, tenteLe: null, arrets: 0, perdues: 1, retour: "2026-11-22"});
});

test("7. le même retour, le même jour : réussi d'un côté, premier calcul faux de l'autre — le 2e calcul est attendu (la prudence) ; il se pose, et la fin du retour décide", () => {
  const reussi = repondre(GAGNEE, "2026-11-21", TELEPHONE, true);
  const attend = repondre(GAGNEE, "2026-11-21", COLLEGE, false);
  const f = P.fusionner(reussi, attend, {aujourdhui: "2026-11-21", carte: CARTE});
  assert.deepEqual(f, P.fusionner(attend, reussi, {aujourdhui: "2026-11-21", carte: CARTE}));
  assert.deepEqual([f.modules[M].b[0], f.modules[M].x[0] & 2], [2, 2], "boîte 2, le 2e calcul attend");
  // Le 2e calcul juste : retrouvé, elle revient demain — au-dessus de la réussite de l'autre côté.
  const retrouve = repondre(f, "2026-11-21", COLLEGE, true);
  assert.deepEqual(fusion(reussi, retrouve, "2026-11-21"), {boite: 2, grille: "gagnee", tentes: 0, tenteLe: null, arrets: 0, perdues: 0, retour: "2026-11-22"});
});

test("8. le premier calcul faux d'un côté, rien de l'autre : le 2e calcul reste attendu", () => {
  const a = repondre(GAGNEE, "2026-11-21", TELEPHONE, false);
  const f = P.fusionner(a, GAGNEE, {aujourdhui: "2026-11-21", carte: CARTE});
  assert.deepEqual(f, P.fusionner(GAGNEE, a, {aujourdhui: "2026-11-21", carte: CARTE}));
  assert.equal(f.modules[M].x[0] & 2, 2);
  assert.equal(f.modules[M].q[0], "2026-11-21");
});

test("9. une étoile gagnée d'un côté n'est jamais défaite par des essais ratés de l'autre ; deux gains chacun de son côté : le plus prudent (boîte 2)", () => {
  const gagnee = tenter(VIDE, "2026-11-20", TELEPHONE, true);
  const ratee = tenter(arreter(VIDE, "2026-11-21", COLLEGE), "2026-11-22", COLLEGE, false);
  assert.equal(fusion(gagnee, ratee, "2026-11-22").boite, 4, "gagnée du premier coup au téléphone : boîte 4");
  // (Lot « parcours d'une étoile » : J'apprends, ses cas vus, puis « Je tente » gagné.)
  const lecon = tenter(exiger(P.appliquerSerie(VIDE, {module: M, niveau: N, genre: "apprends", manip: true, cas: 1,
    reponses: [{juste: true, outil: "perles"}, {juste: true, outil: "perles"}, {juste: true, outil: "dessin"}, {juste: true, outil: "dessin"}, {juste: true, outil: "aucun", cas: 0, role: "essai"}]}, o("2026-11-20", COLLEGE)), "J'apprends fini"), "2026-11-20", COLLEGE, true);
  assert.equal(P.normaliserParcours(lecon, {aujourdhui: "2026-11-20"}).modules[M].b[0], 2);
  assert.equal(fusion(gagnee, lecon, "2026-11-20").boite, 2);
});

// ------------------------------------------------------- les propriétés

// Des histoires tirées au hasard (une graine fixe) : un tronc commun, puis
// trois appareils qui jouent trois étoiles, se synchronisent parfois, et une
// fusion finale.
function histoires(nombre) {
  let graine = 2911;
  const alea = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
  const choisir = l => l[Math.floor(alea() * l.length)];
  const ETOILES = [["A1", 1], ["A1", 2], ["M1", 1]];
  const jours = Array.from({length: 40}, (_, i) => P.ajouterJours("2026-11-01", i));
  const geste = (p, jour, source) => {
    const [module, niveau] = choisir(ETOILES);
    const options = o(jour, source);
    const l = P.normaliserParcours(p, {aujourdhui: jour}).modules[module];
    const i = niveau - 1;
    let r;
    if (l && l.b[i] > 0) {
      if (l.e[i] > jour) return p;
      const deuxieme = Boolean(l.x[i] & 2);
      r = P.appliquerRetour(p, {module, niveau, juste: alea() < 0.6, ms: 1500, deuxieme, premierLe: deuxieme ? l.q[i] : undefined, cause: 1}, options);
    } else {
      const t = alea();
      if (t < 0.45) r = P.appliquerTentative(p, {module, niveau, reponses: alea() < 0.5 ? six() : deuxFaux(), causes: {2: 1}}, options);
      else if (t < 0.8) r = P.appliquerSerie(p, {module, niveau, genre: "apprends", manip: true, tempsFini: true, reponses: Array.from({length: 4}, () => ({juste: false, outil: "perles"}))}, options);
      else r = P.appliquerSerie(p, {module, niveau, genre: "apprends", manip: true, reponses: [{juste: true, outil: "perles"}, {juste: true, outil: "perles"}, {juste: true, outil: "dessin"}, {juste: true, outil: "dessin"}, ...Array.from({length: 6}, () => ({juste: true, outil: "aucun"}))]}, options);
    }
    return r && !r.refuse ? r.parcours : p;
  };
  const F = (x, y, j) => P.fusionner(x, y, {aujourdhui: j, carte: CARTE});
  const liste = [];
  for (let n = 0; n < nombre; n += 1) {
    let indice = 0;
    const avance = () => { indice = Math.min(jours.length - 1, indice + (alea() < 0.5 ? 0 : 1 + Math.floor(alea() * 3))); return jours[indice]; };
    let base = {};
    for (let k = 0; k < 1 + Math.floor(alea() * 8); k += 1) base = geste(base, avance(), 1);
    const appareils = [base, base, base];
    const avant = [base, base, base];
    for (let k = 0; k < 4 + Math.floor(alea() * 12); k += 1) {
      const d = Math.floor(alea() * 3);
      const j = avance();
      if (alea() < 0.15) appareils[d] = F(appareils[d], appareils[Math.floor(alea() * 3)], j);
      else { avant[d] = appareils[d]; appareils[d] = geste(appareils[d], j, 100 + d); }
    }
    liste.push({jour: jours[indice], appareils, avant, ETOILES});
  }
  return liste;
}

test("sur 800 histoires de trois appareils : fusion(A, B) = fusion(B, A), fusion(A, A) = A, une vieille copie ne change rien, l'ordre des fusions ne compte pas, un appareil garde tout ce qu'il a fait depuis une copie, le jour du dernier raté ne recule pas", () => {
  const F = (x, y, j) => P.fusionner(x, y, {aujourdhui: j, carte: CARTE});
  const S = (x, j) => JSON.stringify(P.normaliserParcours(x, {aujourdhui: j}));
  for (const {jour: j, appareils: [A, B, C], avant, ETOILES} of histoires(800)) {
    const ab = F(A, B, j);
    assert.equal(S(ab, j), S(F(B, A, j), j), "fusion(A, B) = fusion(B, A)");
    assert.equal(S(F(A, A, j), j), S(A, j), "fusion(A, A) = A");
    assert.equal(S(F(ab, A, j), j), S(ab, j), "fusion(fusion(A, B), A) = fusion(A, B)");
    assert.equal(S(F(ab, C, j), j), S(F(A, F(B, C, j), j), j), "fusion(fusion(A, B), C) = fusion(A, fusion(B, C))");
    [A, B, C].forEach((d, i) => assert.equal(S(F(d, avant[i], j), j), S(d, j), "un appareil garde son travail contre sa copie d'avant"));
    const f = P.normaliserParcours(ab, {aujourdhui: j});
    ETOILES.forEach(([m, n]) => {
      const jours = [A, B].map(x => P.normaliserParcours(x, {aujourdhui: j}).modules[m]).filter(l => l && l.r[n - 1] && !l.b[n - 1]).map(l => l.q[n - 1]).sort();
      const l = f.modules[m];
      if (jours.length && l && l.r[n - 1] && !l.b[n - 1]) assert.ok(l.q[n - 1] >= jours[jours.length - 1], `${m}-${n} : le jour du dernier raté ne recule pas`);
    });
  }
});

// ------------------------------------------- la relecture de Codex du 30/11

// Chaque scénario du rapport (C:\\…\\defi-calcul-lot-deux-appareils-CODEX-RAPPORT.md),
// rejoué par les gestes du moteur, avec le résultat du lot simplifié.
const sur = (m, n) => ({
  tenter: (p, jour, source, reussi) => exiger(P.appliquerTentative(p, {module: m, niveau: n, reponses: reussi ? six() : deuxFaux(), causes: reussi ? {} : {1: 2}}, o(jour, source)), `« Je tente » ${m}-${n} le ${jour}`),
  arreter: (p, jour, source) => exiger(P.appliquerSerie(p, {module: m, niveau: n, genre: "apprends", manip: true, tempsFini: true,
    reponses: Array.from({length: 4}, () => ({juste: false, outil: "perles"}))}, o(jour, source)), `J'apprends ${m}-${n} le ${jour}`),
  vue: (p, jour) => {
    const x = P.resumeProf(p, CARTE, jour).modules.find(l => l.id === m);
    const i = n - 1;
    return {boite: x.boites[i], grille: x.grille[i], tentes: x.tentes[i], tenteLe: x.tenteLe[i], arrets: x.arrets[i], perdues: x.perdues[i], retour: x.echeances[i]};
  }
});
// Trois appareils : les deux regroupements, puis la vue.
function fusion3(a, b, c, jour, etoile = sur(M, N)) {
  const F = (x, y) => P.fusionner(x, y, {aujourdhui: jour, carte: CARTE});
  const gauche = F(F(a, b), c);
  assert.deepEqual(gauche, F(a, F(b, c)), "(A + B) + C = A + (B + C)");
  assert.deepEqual(gauche, F(F(c, a), b), "(C + A) + B : le même");
  return etoile.vue(gauche, jour);
}
// Les copies de version 15 des scénarios de bascule, jouées par le moteur de la version 15 (main eb94f33,
// étoile « Sommes jusqu'à 10 ») : gagnée le 20 (leçon ouverte, boîte 2) ; perdue au retour du 22 ;
// J'apprends arrêté les 22, 23 et 24 (jamais gagnée) ; le retour du 21 réussi (boîte 3) ; « Je tente »
// raté les 20, 21, 22 et 23 (jamais gagnée).
const V15 = Object.freeze({"gagnee20":{"version":15,"modules":{"A1":{"vu":"2026-11-20","b":[2,0,0],"e":["2026-11-21",null,null],"a":[1,0,0],"x":[0,0,0],"r":[0,0,0],"q":[null,null,null],"pe":[0,0,0],"d":["2026-11-20",null,null],"s":[null,null,null],"ar":[0,0,0],"g":[1,0,0],"c":{}}}},"perdue22":{"version":15,"modules":{"A1":{"vu":"2026-11-22","b":[0,0,0],"e":[null,null,null],"a":[1,0,0],"x":[0,0,0],"r":[0,0,0],"q":[null,null,null],"pe":[1,0,0],"d":["2026-11-20",null,null],"s":[null,null,null],"ar":[0,0,0],"g":[3,0,0],"c":{"1":2}}}},"troisArrets":{"version":15,"modules":{"A1":{"vu":"2026-11-24","b":[0,0,0],"e":[null,null,null],"a":[0,0,0],"x":[0,0,0],"r":[0,0,0],"q":[null,null,null],"pe":[0,0,0],"d":[null,null,null],"s":[null,null,null],"ar":[10,0,0],"g":[3,0,0],"c":{}}}},"retour21":{"version":15,"modules":{"A1":{"vu":"2026-11-21","b":[3,0,0],"e":["2026-11-24",null,null],"a":[1,0,0],"x":[0,0,0],"r":[0,0,0],"q":[null,null,null],"pe":[0,0,0],"d":["2026-11-20",null,null],"s":[null,null,null],"ar":[0,0,0],"g":[2,0,0],"c":{}}}},"quatreRates":{"version":15,"modules":{"A1":{"vu":"2026-11-23","b":[0,0,0],"e":[null,null,null],"a":[0,0,0],"x":[0,0,0],"r":[2,0,0],"q":["2026-11-23",null,null],"pe":[0,0,0],"d":[null,null,null],"s":[null,null,null],"ar":[0,0,0],"g":[4,0,0],"c":{"1":8}}}}});
const en16 = (v, jour) => P.normaliserParcours(copie(v), {aujourdhui: jour});

test("Codex, bloquant 1 : trois appareils (« Je tente » raté 4 fois ; J'apprends arrêté 2 fois ; arrêté 1 fois) — le même résultat dans tous les ordres : 2 ratés, 2 arrêts (le plus grand de chaque compte) ; sur A1-1 et sur A10-4 (moitié du haut)", () => {
  for (const [m, n] of [["A1", 1], ["A10", 4]]) {
    const e = sur(m, n);
    let a = VIDE;
    ["2026-11-20", "2026-11-21", "2026-11-22", "2026-11-23"].forEach(jour => { a = e.tenter(a, jour, 11, false); });
    const b = e.arreter(e.arreter(VIDE, "2026-11-18", 12), "2026-11-19", 12);
    const c = e.arreter(VIDE, "2026-11-24", 13);
    assert.deepEqual(fusion3(a, b, c, "2026-11-24", e), {boite: 0, grille: "essai", tentes: 2, tenteLe: "2026-11-23", arrets: 2, perdues: 0, retour: null}, `${m}-${n}`);
  }
  // Le 2e cas : un raté le 23 et quatre arrêts (25 → 28) d'un côté, un raté le 24 de l'autre : un raté, le 24 ; quatre arrêts.
  let a = tenter(VIDE, "2026-11-23", 11, false);
  ["2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28"].forEach(jour => { a = arreter(a, jour, 11); });
  const b = tenter(VIDE, "2026-11-24", 12, false);
  assert.deepEqual(fusion(a, b, "2026-11-28"), {boite: 0, grille: "classe", tentes: 1, tenteLe: "2026-11-24", arrets: 4, perdues: 0, retour: null});
});

test("Codex, bloquant 2 : deux onglets (sources 19 et 20) le même jour — un raté (comme deux arrêts : un) ; plus d'identifiant à confondre", () => {
  assert.equal(fusion(tenter(VIDE, "2026-11-12", 19, false), tenter(VIDE, "2026-11-12", 20, false), "2026-11-12").tentes, 1);
  assert.equal(fusion(arreter(VIDE, "2026-11-12", 19), arreter(VIDE, "2026-11-12", 20), "2026-11-12").arrets, 1);
});

test("Codex, bloquant 3 : neuf arrêts, la copie, un 10e arrêt sur l'original — 9 arrêts, et la copie ne change rien", () => {
  let p = VIDE;
  for (let k = 0; k < 9; k += 1) p = arreter(p, "2026-11-18", 2);
  const copieFaite = copie(p);
  const dix = arreter(p, "2026-11-18", 2);
  assert.deepEqual(P.fusionner(dix, copieFaite, {aujourdhui: "2026-11-18", carte: CARTE}), P.normaliserParcours(dix, {aujourdhui: "2026-11-18"}));
  assert.equal(fusion(dix, copieFaite, "2026-11-18").arrets, 9);
});

test("Codex, bloquant 4 : l'horloge recule — (1) deux ratés, le dernier connu le 25 ; (2) un 1er calcul faux le 24, puis une perte datée du 21 d'un côté et le 2e calcul juste le 24 de l'autre : « perdue » (la prudence du même jour), plus jamais le rang d'une étoile retrouvée", () => {
  const le25 = tenter(VIDE, "2026-11-25", 1, false);
  assert.deepEqual(fusion(tenter(le25, "2026-11-24", 1, false), copie(le25), "2026-11-25"), {boite: 0, grille: "essai", tentes: 2, tenteLe: "2026-11-25", arrets: 0, perdues: 0, retour: null});
  const gagnee = tenter(P.noterLeconCommencee(VIDE, {module: M, niveau: N}, o("2026-11-20", 1)), "2026-11-20", 1, true);
  assert.deepEqual(vue(gagnee, "2026-11-20").boite, 2);
  const faux24 = repondre(gagnee, "2026-11-24", 1, false);
  const perdue21 = repondre(faux24, "2026-11-21", 2, false);
  const retrouvee24 = repondre(faux24, "2026-11-24", 3, true);
  const w = x => P.normaliserParcours(x, {aujourdhui: "2026-11-24"}).modules[M].w[0];
  assert.ok(w(perdue21) !== w(retrouvee24), "deux rangs différents");
  assert.deepEqual([w(perdue21) % 5, w(retrouvee24) % 5], [3, 2], "la perte garde son rang (3), la retrouvée le sien (2)");
  assert.deepEqual(fusion(perdue21, retrouvee24, "2026-11-24"), {boite: 0, grille: "perdue", tentes: 0, tenteLe: null, arrets: 0, perdues: 1, retour: null});
});

test("Codex, bloquant 5 : gagnée le 20 ; perdue le 21 puis raté le 23 d'un côté, perdue le 22 puis raté le 24 de l'autre — un raté (limite connue), le dernier le 24 ; perdue une fois", () => {
  const gagnee = tenter(P.noterLeconCommencee(VIDE, {module: M, niveau: N}, o("2026-11-20", 1)), "2026-11-20", 1, true);
  const a = tenter(rater(gagnee, "2026-11-21", 2), "2026-11-23", 2, false);
  const b = tenter(rater(gagnee, "2026-11-22", 3), "2026-11-24", 3, false);
  assert.deepEqual(fusion(a, b, "2026-11-24"), {boite: 0, grille: "perdue", tentes: 1, tenteLe: "2026-11-24", arrets: 0, perdues: 1, retour: null});
});

test("Codex, bloquant 6 : la bascule — (1) perdue hors ligne en version 15 le 22, retour du 21 réussi en version 16 ailleurs : boîte 3, la perte comptée (limite connue : un geste de l'ANCIENNE page juste avant la mise à jour) ; (2) trois arrêts en version 15, un raté en 16 : les trois arrêts restent, « à voir en classe »", () => {
  const b = repondre(en16(V15.gagnee20, "2026-11-21"), "2026-11-21", 2, true);
  const r1 = P.recevoir(copie(V15.perdue22), b, {aujourdhui: "2026-11-22", carte: CARTE});
  assert.deepEqual(vue(r1.parcours, "2026-11-22"), {boite: 3, grille: "tenu", tentes: 0, tenteLe: null, arrets: 0, perdues: 1, retour: "2026-11-24"});
  const r2 = P.recevoir(copie(V15.troisArrets), tenter(VIDE, "2026-11-21", 2, false), {aujourdhui: "2026-11-24", carte: CARTE});
  assert.deepEqual(vue(r2.parcours, "2026-11-24"), {boite: 0, grille: "classe", tentes: 1, tenteLe: "2026-11-21", arrets: 3, perdues: 0, retour: null});
});

test("Codex, bloquant 7 : trois copies de version 15 se départagent comme en version 15 (limite connue, le défaut d'ordre compris) — elle ne part jamais, et dès que l'étoile est rejouée en version 16, l'ordre ne compte plus", () => {
  const J = "2026-11-23";
  const [a, b, c] = [V15.gagnee20, V15.quatreRates, V15.retour21].map(v => en16(v, J));
  const F = (x, y) => P.fusionner(x, y, {aujourdhui: J, carte: CARTE});
  const gauche = F(F(a, b), c);
  const droite = F(a, F(b, c));
  assert.deepEqual([vue(gauche, J).boite, vue(droite, J).boite], [2, 3], "le défaut de la version 15 : boîte 2 ou 3 selon l'ordre");
  [gauche, droite].forEach(x => assert.ok(vue(x, J).boite > 0, "elle reste tenue"));
  const ligne = P.normaliserParcours(gauche, {aujourdhui: J}).modules[M];
  const rejouee = repondre(gauche, ligne.e[0] > J ? ligne.e[0] : J, 4, true);
  const jour = P.normaliserParcours(rejouee, {aujourdhui: J}).modules[M].vu;
  const G = (x, y) => P.fusionner(x, y, {aujourdhui: jour, carte: CARTE});
  assert.deepEqual(G(G(rejouee, a), G(b, c)), G(G(G(rejouee, c), b), a));
  assert.deepEqual(G(G(rejouee, a), G(b, c)), P.normaliserParcours(rejouee, {aujourdhui: jour}));
});

test("Codex, gênant 1 : deux regains puis deux pertes, une sur chaque appareil — deux pertes (`pe` : le plus grand, limite connue) ; la grille dit « perdue »", () => {
  const base = rater(tenter(VIDE, "2026-11-20", 1, true), "2026-11-27", 1);
  const perdreAuRetour = (p, source) => rater(p, P.normaliserParcours(p, {aujourdhui: "2026-11-27"}).modules[M].e[0], source);
  const a = perdreAuRetour(tenter(base, "2026-11-27", 2, true), 2);
  const b = perdreAuRetour(tenter(base, "2026-11-28", 3, true), 3);
  assert.deepEqual(fusion(a, b, "2026-11-30"), {boite: 0, grille: "perdue", tentes: 0, tenteLe: null, arrets: 0, perdues: 2, retour: null});
});

test("Codex, gênant 2 : une horloge très en avance (le 21/05/2047) — sa perte passe devant le retour réussi du 27/11 ailleurs (limite connue, en cas de conflit seulement) ; `w` reste dans ses bornes", () => {
  const base = tenter(VIDE, "2026-11-20", 1, true);
  const a = rater(base, "2047-05-21", 3);
  const b = repondre(base, "2026-11-27", 2, true);
  assert.equal(fusion(a, b, "2026-11-27").grille, "perdue");
  assert.ok(P.normaliserParcours(a, {aujourdhui: "2047-05-21"}).modules[M].w[0] <= P.W_MAX);
});

// Des histoires plus longues : jusqu'à cinq onglets, plus de quatre essais par étoile, des retours, et
// parfois une horloge qui recule de quelques jours.
function histoiresLongues(nombre) {
  let graine = 3011;
  const alea = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
  const ETOILES = [["A1", 1], ["A1", 2]];
  const jours = Array.from({length: 60}, (_, i) => P.ajouterJours("2026-11-01", i));
  const geste = (p, jour, source) => {
    const [module, niveau] = ETOILES[Math.floor(alea() * ETOILES.length)];
    const options = o(jour, source);
    const l = P.normaliserParcours(p, {aujourdhui: jour}).modules[module];
    const i = niveau - 1;
    let r;
    if (l && l.b[i] > 0) {
      const deuxieme = Boolean(l.x[i] & 2);
      r = P.appliquerRetour(p, {module, niveau, juste: alea() < 0.5, ms: 1500, deuxieme, premierLe: deuxieme ? l.q[i] : undefined, cause: 1}, options);
    } else {
      const t = alea();
      if (t < 0.5) r = P.appliquerTentative(p, {module, niveau, reponses: alea() < 0.25 ? six() : deuxFaux(), causes: {2: 1}}, options);
      else if (t < 0.92) r = P.appliquerSerie(p, {module, niveau, genre: "apprends", manip: true, tempsFini: true, reponses: Array.from({length: 4}, () => ({juste: false, outil: alea() < 0.5 ? "perles" : "dessin"}))}, options);
      else r = P.appliquerSerie(p, {module, niveau, genre: "apprends", manip: true, reponses: [{juste: true, outil: "perles"}, {juste: true, outil: "perles"}, {juste: true, outil: "dessin"}, {juste: true, outil: "dessin"}, ...Array.from({length: 6}, () => ({juste: true, outil: "aucun"}))]}, options);
    }
    return r && !r.refuse ? r.parcours : p;
  };
  const F = (x, y, j) => P.fusionner(x, y, {aujourdhui: j, carte: CARTE});
  const liste = [];
  for (let n = 0; n < nombre; n += 1) {
    const combien = 2 + Math.floor(alea() * 4);
    let indice = 0;
    const avance = () => {
      if (alea() < 0.08) return jours[Math.max(0, indice - 1 - Math.floor(alea() * 3))];
      indice = Math.min(jours.length - 1, indice + (alea() < 0.6 ? 0 : 1 + Math.floor(alea() * 3)));
      return jours[indice];
    };
    let base = {};
    for (let k = 0; k < Math.floor(alea() * 6); k += 1) base = geste(base, avance(), 1);
    const appareils = Array.from({length: combien}, () => base);
    const lignees = Array.from({length: combien}, () => [base]);
    for (let k = 0; k < 10 + Math.floor(alea() * 30); k += 1) {
      const d = Math.floor(alea() * combien);
      const j = avance();
      if (alea() < 0.12) appareils[d] = F(appareils[d], appareils[Math.floor(alea() * combien)], j);
      else appareils[d] = geste(appareils[d], j, 200 + d);
      lignees[d].push(appareils[d]);
    }
    liste.push({jour: jours[indice], appareils, lignees, ETOILES});
  }
  return liste;
}

test("sur 400 histoires longues (jusqu'à cinq onglets, plus de quatre essais par étoile, une horloge qui recule parfois) : les trois égalités, l'ordre des fusions ne compte pas, un appareil garde son état face à n'importe laquelle de ses copies d'avant, `w` et `ar` ne redescendent jamais", () => {
  const F = (x, y, j) => P.fusionner(x, y, {aujourdhui: j, carte: CARTE});
  const S = (x, j) => JSON.stringify(P.normaliserParcours(x, {aujourdhui: j}));
  let plusDeQuatre = 0;
  for (const {jour: j, appareils, lignees, ETOILES} of histoiresLongues(400)) {
    const [A, B, C = appareils[0]] = appareils;
    const ab = F(A, B, j);
    assert.equal(S(ab, j), S(F(B, A, j), j), "fusion(A, B) = fusion(B, A)");
    assert.equal(S(F(A, A, j), j), S(A, j), "fusion(A, A) = A");
    assert.equal(S(F(ab, B, j), j), S(ab, j), "une copie qui revient ne change rien");
    assert.equal(S(F(ab, C, j), j), S(F(A, F(B, C, j), j), j), "(A + B) + C = A + (B + C)");
    assert.equal(S(appareils.reduce((x, y) => F(x, y, j)), j), S(appareils.reduceRight((x, y) => F(x, y, j)), j), "tous les onglets, dans un ordre ou dans l'autre");
    // (`vu`, le jour où le module a été joué pour la dernière fois, recule avec une horloge qui
    // recule : la fusion garde le plus récent. Il ne règle aucune étoile ; il est mis de côté ici.)
    const sansVu = (x, jour) => S(Object.assign({}, x, {modules: Object.fromEntries(Object.entries(P.normaliserParcours(x, {aujourdhui: jour}).modules).map(([m, l]) => [m, Object.assign({}, l, {vu: null})]))}), jour);
    lignees.forEach((lignee, d) => {
      const ancienne = lignee[Math.floor(lignee.length / 2)];
      assert.equal(sansVu(F(appareils[d], ancienne, j), j), sansVu(appareils[d], j), "un appareil garde son état face à une copie d'avant");
      const essais = {};
      for (let k = 1; k < lignee.length; k += 1) {
        ETOILES.forEach(([m, n]) => {
          const avant = P.normaliserParcours(lignee[k - 1], {aujourdhui: j}).modules[m];
          const apres = P.normaliserParcours(lignee[k], {aujourdhui: j}).modules[m];
          if (!avant || !apres) return;
          assert.ok(apres.w[n - 1] >= avant.w[n - 1], "`w` ne redescend jamais");
          if (!apres.b[n - 1] && apres.w[n - 1] === avant.w[n - 1]) {
            assert.ok(apres.ar[n - 1] >= avant.ar[n - 1], "`ar` ne redescend jamais tant que l'étoile n'a rien réglé");
            assert.ok(apres.r[n - 1] >= avant.r[n - 1], "les « Je tente » ratés non plus");
            if (avant.q[n - 1] && apres.q[n - 1]) assert.ok(apres.q[n - 1] >= avant.q[n - 1], "ni le jour du dernier raté");
            // Un essai de plus sur cette étoile (un raté, un arrêt, ou un raté au plafond qui change le jour).
            if (apres.ar[n - 1] !== avant.ar[n - 1] || apres.r[n - 1] !== avant.r[n - 1] || apres.q[n - 1] !== avant.q[n - 1] || lignee[k] !== lignee[k - 1]) {
              const cle = `${m}-${n}-${apres.w[n - 1]}`;
              essais[cle] = (essais[cle] || 0) + 1;
            }
          }
        });
      }
      if (Object.values(essais).some(nombre => nombre > 4)) plusDeQuatre += 1;
    });
  }
  assert.ok(plusDeQuatre > 100, `des appareils avec plus de quatre essais sur une étoile (${plusDeQuatre})`);
});

// ------------------------------------------------------- le format (version 16)

test("le format : version 16, une liste de plus par module (`w`, une case par étoile) ; plus d'identifiants d'essai `es` (lot simplifié) ; le serveur déclare `w`, avec ses bornes", () => {
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */; // (lot V2 : 17, le format de la version 16 ne change pas)
  assert.equal(P.VERSION_16, 16);
  assert.equal(P.VERSION_15, 15);
  const ligne = P.normaliserParcours(tenter(VIDE, "2026-11-20", TELEPHONE, false), {aujourdhui: "2026-11-20"}).modules[M];
  assert.equal(ligne.w.length, P.NIVEAUX[M]);
  assert.equal("es" in ligne, false, "plus de `es`");
  assert.deepEqual([P.ESSAIS, P.ID_MAX, P.ID_JOUR], [undefined, undefined, undefined]);
  assert.equal(P.W_MAX, 39059);
  // Une copie qui porterait encore `es` (le premier jet du lot) : le champ est oublié.
  assert.equal("es" in P.normaliserParcours({version: 16, modules: {A1: {b: [0, 0, 0], es: [40484, 0, 0, 0]}}}, {aujourdhui: "2026-11-20"}).modules.A1, false);
  const applis = lire("_serveur/public/lib/applis.php");
  const bloc = applis.slice(applis.indexOf("'defi-calcul' => ["), applis.indexOf("'automatismes' => ["));
  assert.match(bloc, /'version_min' => 29,/); // (lot V2)
  assert.match(bloc, /'modules\.\*\.w' => \['liste', \['entier', 0, 39059\]\],\n/);
  assert.match(bloc, /'w' => \['entier', 0, 39059\],\n/);
  assert.match(bloc, /'g', 'w', 'm', 'v', 'c',/); // (lot « J'apprends » : les marques des types, `m`)
  assert.ok(!/'es'|modules\.\*\.es/.test(bloc), "le serveur ne déclare plus `es`");
  // Les deux copies du moteur sont les mêmes.
  assert.equal(lire("_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("outils/calcul_mental/defi_calcul_mon_parcours.js"));
});

test("le dernier geste réglé `w` : le jour et le rang (0 réussi, 1 le 2e calcul attend, 2 retrouvé, 3 perdue, 4 regagnée) ; il ne redescend jamais, même sur un appareil dont l'horloge recule, et garde son VRAI rang (correctif du 30/11)", () => {
  const rang = (p, jour) => { const w = P.normaliserParcours(p, {aujourdhui: jour}).modules[M].w[0]; return [Math.floor(w / 5) - 1, w % 5]; };
  const J = P.indexDuJour("2026-11-21");
  assert.deepEqual(rang(GAGNEE, "2026-11-20"), [J - 1, 0], "gagnée le 20");
  const attend = repondre(GAGNEE, "2026-11-21", TELEPHONE, false);
  assert.deepEqual(rang(attend, "2026-11-21"), [J, 1]);
  assert.deepEqual(rang(repondre(attend, "2026-11-21", TELEPHONE, true), "2026-11-21"), [J, 2]);
  const perdue = repondre(attend, "2026-11-21", TELEPHONE, false);
  assert.deepEqual(rang(perdue, "2026-11-21"), [J, 3]);
  assert.deepEqual(rang(tenter(perdue, "2026-11-21", TELEPHONE, true), "2026-11-21"), [J, 4]);
  assert.deepEqual(rang(tenter(perdue, "2026-11-23", TELEPHONE, true), "2026-11-23"), [J + 2, 0], "regagnée un autre jour : un gain ordinaire");
  // L'horloge recule (le 19 après une perte du 21) : regagnée « le jour même » de la perte, au-dessus.
  assert.deepEqual(rang(tenter(perdue, "2026-11-19", TELEPHONE, true), "2026-11-19"), [J, 4]);
  // Un premier calcul faux le 24, puis l'horloge au 21 : la perte prend le jour du 24 (rang plus haut) ;
  // un retour réussi daté du 21 après un retour réussi du 24 : le jour suivant (rang égal), rang 0.
  const le24 = repondre(GAGNEE, "2026-11-24", TELEPHONE, false);
  assert.deepEqual(rang(repondre(le24, "2026-11-21", TELEPHONE, false), "2026-11-21"), [J + 3, 3]);
  const reussi24 = repondre(GAGNEE, "2026-11-24", TELEPHONE, true);
  const ligne = P.normaliserParcours(reussi24, {aujourdhui: "2026-11-24"}).modules[M];
  assert.deepEqual(rang(repondre(reussi24, ligne.e[0], TELEPHONE, true), ligne.e[0]), [P.indexDuJour(ligne.e[0]), 0]);
});

test("le compte des arrêts s'arrête à 9 (correctif du 30/11 ; il tournait, 10 → 7) : un 10e arrêt ne le fait pas redescendre, la reprise ne recule pas, et la copie d'avant le 10e ne change rien", () => {
  let p = VIDE;
  for (let k = 0; k < 9; k += 1) p = arreter(p, "2026-11-18", 2);
  const neuf = P.normaliserParcours(p, {aujourdhui: "2026-11-18"}).modules[M].ar[0];
  assert.equal(Math.floor(neuf / 3), 9);
  const avant = copie(p);
  const dix = arreter(p, "2026-11-18", 2);
  const ar = P.normaliserParcours(dix, {aujourdhui: "2026-11-18"}).modules[M].ar[0];
  assert.equal(Math.floor(ar / 3), 9, "le 10e arrêt : toujours 9");
  assert.ok(ar >= neuf, "`ar` ne redescend jamais");
  const f = P.fusionner(dix, avant, {aujourdhui: "2026-11-18", carte: CARTE});
  assert.deepEqual(f, P.normaliserParcours(dix, {aujourdhui: "2026-11-18"}));
  assert.equal(vue(f, "2026-11-18").grille, "classe");
  // « À voir en classe » au 3e arrêt, « Continuer » bloqué au 2e : inchangés.
  assert.equal(P.SEUILS.apprends.arrets, 3);
  assert.equal(P.SEUILS.continuer.arrets, 2);
  const deux = arreter(arreter(VIDE, "2026-11-18", 2), "2026-11-18", 2);
  assert.equal(vue(deux, "2026-11-18").grille, "essai");
  assert.equal(vue(arreter(deux, "2026-11-18", 2), "2026-11-18").grille, "classe");
});

test("« Je tente » raté sur un appareil dont l'horloge recule (le 25, puis le 24) : deux ratés, le dernier connu le 25 (correctif du 30/11)", () => {
  const le25 = tenter(VIDE, "2026-11-25", TELEPHONE, false);
  const recul = tenter(le25, "2026-11-24", TELEPHONE, false);
  assert.deepEqual(vue(recul, "2026-11-25"), {boite: 0, grille: "essai", tentes: 2, tenteLe: "2026-11-25", arrets: 0, perdues: 0, retour: null});
  assert.deepEqual(fusion(recul, copie(le25), "2026-11-25"), vue(recul, "2026-11-25"));
});

test("un vieux « Je tente » raté d'avant un regain ne ressort pas après une nouvelle perte : un appareil garde son état face à sa copie d'avant (pourquoi les essais se réunissent seulement à `w` égal)", () => {
  const perdue = rater(tenter(VIDE, "2026-11-01", TELEPHONE, true), "2026-11-08", TELEPHONE);
  const ratee = tenter(perdue, "2026-11-09", TELEPHONE, false);
  let p = tenter(ratee, "2026-11-10", TELEPHONE, true);
  const retour = P.normaliserParcours(p, {aujourdhui: "2026-11-10"}).modules[M].e[0];
  p = rater(p, retour, TELEPHONE);
  assert.deepEqual(vue(p, retour), {boite: 0, grille: "perdue", tentes: 0, tenteLe: null, arrets: 0, perdues: 2, retour: null});
  assert.deepEqual(fusion(p, ratee, retour), vue(p, retour), "le raté du 09 reste oublié");
});

test("la version 15 se relit sans rien perdre (le témoin joué par le moteur de la version 15, main eb94f33) : chaque champ à sa place, `w` vide ; elle est récrite une fois en version 16", () => {
  const v15 = JSON.parse(lire("_serveur/tests/parcours-version-15-defi-calcul.json"));
  assert.equal(v15.version, 15);
  const jour = "2026-12-01";
  const lu = P.normaliserParcours(copie(v15), {aujourdhui: jour});
  assert.equal(lu.version, 36); // (lot V2)
  assert.deepEqual(Object.keys(lu.modules), Object.keys(v15.modules));
  // (Lot V2 : les étoiles neuves au bout de leur ligne, vides ; la sorte gardée des étoiles changées effacée.)
  const CHANGEES = {A1: [0, 1], M1: [0, 1, 4, 5], M4: [0, 1], M5: [0], F1: [0], P1: [0]};
  Object.entries(v15.modules).forEach(([id, l]) => {
    Object.keys(l).forEach(champ => {
      const attendu = champ === "x" ? l.x.map((x, i) => ((CHANGEES[id] || []).includes(i) ? x & 3 : x)) : l[champ];
      assert.deepEqual(Array.isArray(l[champ]) ? lu.modules[id][champ].slice(0, l[champ].length) : lu.modules[id][champ], attendu, `${id}.${champ}`);
    });
    assert.deepEqual(lu.modules[id].w, Array(P.NIVEAUX[id]).fill(0), `${id}.w`);
  });
  ["epoque", "seance", "seances", "journal", "jours", "ceintures", "paliers", "quarts"].forEach(champ => assert.deepEqual(lu[champ], neufPlaces(champ, v15[champ]), champ));
  const r = P.recevoir(P.creerParcours(), copie(v15), {aujourdhui: jour, carte: CARTE});
  assert.deepEqual([r.lectureSeule, r.apporte, r.parcours.version], [false, true, 36], "récrite une fois");
  assert.equal(P.recevoir(r.parcours, copie(Object.assign({}, r.parcours, {prenom: ""})), {aujourdhui: jour, carte: CARTE}).apporte, false, "une seule fois");
  // Ce qu'on sait d'avant se départage comme en version 15 : une copie de version 15 (le même
  // état) ne défait rien de ce qu'un appareil a joué depuis en version 16.
  const joue = repondre(lu, "2026-12-01", COLLEGE, true);
  assert.deepEqual(P.fusionner(joue, copie(v15), {aujourdhui: jour, carte: CARTE}), P.normaliserParcours(joue, {aujourdhui: jour}));
  assert.deepEqual(P.fusionner(copie(v15), joue, {aujourdhui: jour, carte: CARTE}), P.normaliserParcours(joue, {aujourdhui: jour}));
  // Les deux « Je tente » ratés de A10-1 en version 15, un de plus de chaque côté en 16 : rien ne descend.
  const encore = exiger(P.appliquerTentative(lu, {module: "A10", niveau: 1, reponses: deuxFaux()}, o(jour, COLLEGE)), "« Je tente » sur A10-1");
  const autre = exiger(P.appliquerTentative(lu, {module: "A10", niveau: 1, reponses: deuxFaux()}, o(jour, TELEPHONE)), "« Je tente » sur A10-1");
  const f = P.fusionner(encore, autre, {aujourdhui: jour, carte: CARTE});
  assert.deepEqual([f.modules.A10.r[0], f.modules.A10.q[0]], [2, jour]);
});

test("la place : le pire cas (2 055 clés, 36 315 octets avec le prénom vide) tient sous les 3 000 clés et 60 000 octets de Défi calcul ; la référence et le pire cas du serveur sont ceux du générateur", async () => {
  const {parcoursComplet} = await import("../scripts/generer-parcours-reference-defi-calcul.mjs");
  const pire = P.mesurer(parcoursComplet({pire: true, causes: P.SEUILS.causes}));
  assert.deepEqual(pire, {cles: 3261, octets: 96287} /* (lot « Je fais le point » : 2 814 et 83 112 avant ; ordres à la borne gardés, relecture Codex) */ /* (lot Â« le carnet de lâannÃ©e Â» : 2 813 et 77 401 avant) */ /* (lot « la première » : 2 624 et 74 009 avant) */) /* (lot « la seconde complète » : 2 597 et 73 317 avant) */ /* (lot « journal des étoiles » : 2 596 et 49 806 avant) */ /* (lot « les manques du collège » : 2 488 et 48 261 avant) */; // (lot V2 : dix-huit étoiles, aucune clé de plus ; lot V3 : `rates`, trente calculs ratés)
  assert.ok(pire.cles < 4000 && pire.octets < 120000); // (lot « journal des étoiles » : 60 000 avant)
  // Le collège (trois modules de plus, une quinzaine d'étoiles) : une marge de plus de 900 clés et 23 000 octets.
  // (Lot V2 : 22 461 octets de marge — une étoile coûte quelque 70 octets au pire.)
  // (Lot « le jour validé » : 60 jours de travail au lieu de 14 — 15 895 octets de marge.)
  // (Lot CP « Jusqu'à 20 », version 20 : toutes les places de la 3e et de la seconde sont déjà là —
  // 620 clés et 12 875 octets de marge, pour le lycée.)
  // (Lot « corrections de la 3e », version 21 : quatre modules réservés d'une place — 512 clés et 11 739 octets
  // de marge.)
  // (Lot « les manques du collège », version 24 : dix étoiles de plus — 404 clés et 10 194 octets de marge.)
  // (Lot « journal des étoiles », version 25 : 100 calculs ratés, le journal des étoiles — le plafond passe à
  // 100 000 octets : 403 clés et 16 743 octets de marge.)
  // (Lot « la seconde complète », version 26 : sept étoiles, un module de plus — 376 clés et 25 991 octets de marge ;
  // de quoi porter la première, une quarantaine d'étoiles.)
  // (Lot « la première », version 27 : neuf étoiles et sept modules (S1, Q1 et les cinq places réservées) — 187 clés et
  // 22 735 octets de marge. Les lots suivants de la première devront d'abord monter le plafond des clés.)
  // (Version 35, avec les marques des types à cinq compteurs : le plafond passe à 120 000 octets :
  // 970 clés et 27 743 octets de marge ; le majorant, champ par champ, 97 798 octets.)
  assert.ok(4000 - pire.cles >= 150 && 120000 - pire.octets > 20000); // (4 000 clés depuis le lot « la première », partie B) // (lot V3 : 18 101 octets de marge ; correctif V3, la minute : 17 951 ; lot 5e-A, la table du collège : 809 clés, 16 493 octets)
  const {prenom, ...envoye} = parcoursComplet({pire: true, causes: P.SEUILS.causes});
  assert.equal(lire("_serveur/tests/parcours-pire-defi-calcul.json").trim(), JSON.stringify(envoye));
  assert.equal(lire("_serveur/tests/parcours-reference-defi-calcul.json"), JSON.stringify(parcoursComplet(), null, 2) + "\n");
});

test("la page du professeur, « À aider » : « Ratée au retour, elle est partie : l'élève peut la regagner tout de suite… » (choix de Gwenaël du 29/11) ; plus « elle revient le lendemain »", () => {
  const page = lire("_serveur/public/prof/index.php");
  const aider = page.slice(page.indexOf("function aiderDe(bilan)"), page.indexOf("function feliciterDe(bilan)"));
  assert.ok(aider.length > 500, "aiderDe est trouvée");
  assert.ok(aider.includes("\"Ratée au retour, elle est partie : l’élève peut la regagner tout de suite à « Je tente », ou revoir d’abord J’apprends.\""));
  assert.ok(!page.includes("Ratée une fois, elle revient le lendemain"));
});

test("VERSION : le manifeste du serveur est celui de ce lot (ou d'un lot fusionné après)", () => {
  assert.match(lire("_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|deux-appareils|V1-tirage|V2-etoiles-coupees|V3-calculs-rates|V2b-melange|V2c-retours|decomposition|5e-A|5e-A2|5e-B1|5e-B2|5e-C1|5e-C2a|retours-03-12|5e-C2b|5e-D|CE1-6e|jour-valide|4e-A1|4e-A1-correctif|variete-tirages|4e-A2|4e-B1|parcours-etoile|correctif-impasse-perles|4e-B2|ouvrir-4e|reparations-audit|completer-cycle4|retours|plages-de-tete|japprends-tables|cp-jusqua-20|3e-A|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-lot-5-serveur$|^lot defi-conversions-ma-classe-lot-a$/m);
});
