// Défi conversions : la carte et la progression (sans navigateur).
//   - la carte : 54 codes (carte v4), rangs uniques, paliers 10 / 16 / 9 / 6 / 8 / 5
//     vus par l'élève (E1 et D7, au palier 1, construits au lot A2 bis ; C9 et
//     Q11, carte v4, ajoutées au lot 3b) ;
//   - le format version 3 (lot 3 de la reprise, 05/12/2026 : la carte à
//     étoiles de Défi calcul), sa renormalisation ; une version 1 ou 2
//     repart de zéro (aucun élève n'a joué) ;
//   - les étoiles : la carte d'une ligne, « Je tente », la leçon, les
//     boîtes et les retours (« Mes conversions du jour »), l'étoile qui
//     part, les ceintures, la séance de 10 minutes ;
//   - la fusion : la check-list du modèle commun (AGENTS.md, fiche § 3.3).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const CARTE = require("../outils/conversions/conversions_carte.js");
const P = require("../outils/conversions/defi_conversions_parcours.js");

// Lot B1-1 : le parcours de l'élève (les paliers prêts) ; R3 à R6, prêtes
// dans le palier 2 en construction, n'y entrent pas encore.
// (Lot B2-3b-2 : le palier 2 s'ouvre ; les tests du palier 1 gardent ses
// dix étapes.)
const PRETS = CARTE.PARCOURS.filter(c => CARTE.etape(c).palier === 1);
const J = "2026-11-11";
const hier = P.ajouterJours(J, -1);

test("la carte v4 : 54 étapes, codes et rangs figés, paliers 10/16/9/6/8/5 vus par l'élève", () => {
  assert.equal(CARTE.ETAPES.length, 54);
  assert.deepEqual(CARTE.ETAPES.map(e => e.rang), Array.from({length: 54}, (_, i) => i + 1));
  assert.deepEqual(CARTE.ETAPES.map(e => e.code), P.CODES.slice(0, 54), "les 54 étapes : les 54 premiers codes du moteur (puis les 5 étoiles coupées)");
  assert.equal(new Set(CARTE.ETAPES.map(e => e.code)).size, 54);
  CARTE.ETAPES.forEach(e => assert.match(e.code, P.MOTIF_ETOILE));
  assert.deepEqual(CARTE.PALIERS.map(p => p.etapes), [10, 16, 9, 6, 8, 5]);
  assert.equal(CARTE.etape("D2").palier, 1, "La demi-heure, le quart d'heure : palier 1 (BO de cycle 2)");
  assert.equal(CARTE.etape("D2").rang, 21, "son rang ne bouge pas");
  // Les ajouts de la carte v3 : rangs 49 à 52, jamais réutilisés.
  assert.deepEqual(["E1", "D7", "Q10", "A5"].map(c => CARTE.etape(c).rang), [49, 50, 51, 52]);
  assert.deepEqual(["E1", "D7", "Q10", "A5"].map(c => CARTE.etape(c).palier), [1, 1, 2, 2]);
  // Lot 3b : les deux ajouts de la carte v4, rangs 53 et 54.
  assert.deepEqual(["C9", "Q11"].map(c => CARTE.etape(c).rang), [53, 54]);
  assert.deepEqual(["C9", "Q11"].map(c => CARTE.etape(c).palier), [3, 5]);
  // (Lot B3-2 : C9 construite ; lot B3-3 : D3, Q3, Q4 aussi, le palier 3 s'ouvre.)
  assert.ok(CARTE.etape("C9").pret && CARTE.etape("Q11").pret, "C9 construite (B3-2), Q11 aussi (B5-2)");
  // Lot A2 bis : E1 et D7 ne sont plus cachées. Elles prennent leur place
  // dans leur famille (Convertir, Durées), après les étapes déjà en ligne.
  assert.deepEqual(CARTE.ETAPES.filter(e => e.cachee).map(e => e.code), []);
  assert.equal(CARTE.ORDRE.length, 54);
  assert.deepEqual(CARTE.etapesDuPalier(1).map(e => e.code), ["R1", "R2", "P1", "C1", "C2", "E1", "D1", "D2", "D7", "Q1"]);
  assert.ok(CARTE.palierPret(1), "le palier 1 reste prêt");
  assert.ok(CARTE.famillesDuPalier(1).every(f => f.etapes.every(e => !e.cachee)));
  assert.ok(CARTE.etapesDuPalier(2).some(e => e.code === "A5") && CARTE.etapesDuPalier(2).some(e => e.code === "Q10"));
  // Le moteur connaît les nouveaux codes (rang 54 compris).
  assert.equal(P.RANG.A5, 52);
  assert.equal(P.RANG.C9, 53);
  assert.equal(P.RANG.Q11, 54);
  assert.ok(P.MOTIF_ETOILE.test("C9") && P.MOTIF_ETOILE.test("Q11") && !P.MOTIF_ETOILE.test("C10") && !P.MOTIF_ETOILE.test("Q12"));
  assert.equal(CARTE.REPERES.length, 44, "36 repères, les 4 de la planche 7 (lot B1-1), les 3 du lot R1-refonte et le petit gobelet (07/12/2026)");
  CARTE.REPERES.forEach(r => assert.match(r.code, /^[a-z]\d{1,2}$/));
  // Lot A2 ter : la règle (1 mm) rejoint « Mes premiers repères ».
  assert.equal(CARTE.etape("R1").reperes.length, 11);
  assert.equal(CARTE.repere("l1").etape, "R1");
  // Lot R1-refonte : un repère par unité du CE2, dans l'ordre des unités.
  assert.deepEqual(CARTE.etape("R1").reperes.map(c => CARTE.repere(c).unite), ["mm", "cm", "dm", "m", "km", "g", "kg", "t", "cL", "L", "dL"]);
  ["l3", "l4", "l7"].forEach(c => assert.equal(CARTE.repere(c).etape, "R3", c));
  ["m3", "m5"].forEach(c => assert.equal(CARTE.repere(c).etape, "R4", c));
  CARTE.ETAPES.forEach(e => (e.reperes || []).forEach(c => assert.equal(CARTE.repere(c).etape, e.code, `${c} dans ${e.code}`)));
  assert.ok(["l13", "l14", "l15"].every(c => CARTE.repere(c)) && !CARTE.repere("l16"));
});

test("la carte : le palier 1 est entier (10 étapes prêtes, textes complets)", () => {
  assert.deepEqual(PRETS, ["R1", "R2", "P1", "C1", "C2", "E1", "D1", "D2", "D7", "Q1"]);
  PRETS.forEach(code => {
    const e = CARTE.etape(code);
    // (Lot R1-refonte : « Mes premiers repères », un temps par repère.)
    // (Lot « cohérence », 25/11 : « Les relations des bases », un temps par
    // relation et un pour l'autre sens ; un temps de plus pour l'autre sens
    // dans « Les euros et les centimes » et « Heures et minutes ».)
    assert.equal(e.apprends.length, {R1: 11, P1: 11, E1: 4, D1: 4}[code] || 3, code);
    // Lot A2 ter (choix de Gwenaël, le 13/11) : « À retenir » n'a plus de
    // texte quand ses cases (relations, repères) disent tout ; sinon, une ou
    // deux phrases courtes.
    if (e.relations || e.reperes.length) assert.ok(e.retenir === "" || e.retenir.length < 160, code);
    else assert.ok(e.retenir.length > 20 && e.retenir.length < 170 && e.retenir.split(/[.!?](?:\s|$)/).filter(x => x.trim()).length <= 3, `${code} : ${e.retenir.length} signes`);
    assert.ok(e.cahier, code);
  });
  assert.equal(CARTE.etape("P1").relations.length, 10, "10 relations des bases (1 m = 1 000 mm)");
  assert.ok(CARTE.etape("P1").relations.includes(CARTE.typo("1 m = 1 000 mm")));
});

test("la carte : les textes ont leurs espaces insécables", () => {
  // (Lot 3b-2 : le crédit d'une illustration cite sa licence, « CC BY-SA 3.0 ».)
  const textes = JSON.stringify(CARTE.ETAPES) + JSON.stringify(CARTE.REPERES.map(r => Object.assign({}, r, {credit: ""})));
  assert.doesNotMatch(textes, /\d \d{3}(?!\d)/, "milliers séparés par une espace normale");
  assert.doesNotMatch(textes, /\d (?:cm|mm|km|kg|cL|dL|min)\b/, "espace normale avant une unité");
  assert.doesNotMatch(textes, /\d\.\d/, "point décimal");
});

// ------------------------------------------------------------------
// VERSION 3 (lot 3 de la reprise, 05/12/2026) : la carte à étoiles.
const LIGNES = [1, 2, 3, 4, 5, 6].flatMap(n => CARTE.lignesDuPalier(n).map(l => ({palier: n, codes: l.etoiles.map(e => e.code)})));
const PALIERS_ETOILES = {};
[1, 2, 3, 4, 5, 6].forEach(n => { PALIERS_ETOILES[n] = CARTE.etoilesDuPalier(n).map(e => e.code); });
const E = P.E;
const gagner = (p, code, jour, parTente = false) => P.gagner(p, code, jour, {parTente}).parcours;

test("version 3 : les 64 étoiles, la même liste que la carte ; mêmes données → même JSON", () => {
  assert.equal(P.VERSION, 5);
  assert.deepEqual([...P.CODES].sort(), CARTE.ETOILES.map(e => e.code).sort(), "le moteur et la carte ont les mêmes étoiles");
  CARTE.ETOILES.forEach(e => { assert.match(e.code, P.MOTIF_ETOILE); assert.equal(P.RANG[e.code], e.rang, e.code); });
  assert.ok(!P.MOTIF_ETOILE.test("C10") && !P.MOTIF_ETOILE.test("Q12") && !P.MOTIF_ETOILE.test("R1b"));
  assert.deepEqual(LIGNES.flatMap(l => l.codes).sort(), [...P.CODES].sort(), "chaque étoile est dans une ligne, une seule fois");
  const p = P.creer();
  assert.deepEqual(p, {version: 5, epoque: 0, etoiles: {}, faits: {}, ceintures: [null, null, null, null, null, null], seances: {}, rates: {}, gestes: [], carnet: [], types: []});
  assert.equal(P.estVide(p), true);
  const a = gagner(gagner(P.creer(), "R1", J), "C1", J, true);
  const b = gagner(gagner(P.creer(), "C1", J, true), "R1", J);
  assert.equal(JSON.stringify(a), JSON.stringify(b), "l'ordre des gestes ne change pas le JSON");
  assert.equal(JSON.stringify(P.normaliser(JSON.parse(JSON.stringify(a)))), JSON.stringify(a));
});

test("version 3 : la renormalisation jette ce qui est faux ; une version 1 ou 2 repart de zéro", () => {
  const sale = {version: 3, epoque: 4, etoiles: {R1: [9, "2026-13-40", "hier", -3, 99, 7, 99, 5000, 99, 5, "x"], ZZ: [2, J, J, 0, 0, 0, 0, 0, 0, 0, J], C1: "non", R2: [2, J]},
    ceintures: ["2026-11-01", "faux"], seances: {a: [J], 1: [J, 5000, -2, 1, 1, 1, 1, 1, 999999, 12, 3]}};
  const n = P.normaliser(sale);
  assert.deepEqual(Object.keys(n.etoiles).filter(c => !P.MOTIF_ETOILE.test(c)), [], "aucun code inconnu");
  assert.equal(n.etoiles.C1, undefined);
  if (n.etoiles.R1) {
    assert.ok(n.etoiles.R1[E.boite] >= 0 && n.etoiles.R1[E.boite] <= 7);
    assert.ok(n.etoiles.R1[E.tentes] >= 0 && n.etoiles.R1[E.tentes] <= 9);
    assert.ok(n.etoiles.R1[E.retours] <= 999 && n.etoiles.R1[E.sorte] <= 60 && n.etoiles.R1[E.attente] <= 1);
  }
  assert.deepEqual(n.ceintures, ["2026-11-01", null, null, null, null, null]);
  Object.values(n.seances).forEach(s => { assert.equal(s.length, 11); assert.ok(s[P.I.secondes] <= P.SEUILS.secondes && s[P.I.posees] <= 999 && s[P.I.justes] >= 0); });
  assert.equal(JSON.stringify(P.normaliser(n)), JSON.stringify(n), "stable");
  [null, 7, "x", [], {version: 99}].forEach(x => assert.equal(P.estVide(P.normaliser(x)), true));
  // Les anciennes versions : zéro, et l'époque 0 (relecture Codex du lot 5,
  // point 4 : un document qu'on ne sait pas lire ne gagne jamais une fusion).
  const v2 = {version: 2, epoque: 3, etapes: {R1: [J, J, J, 2, 0, 0, 0, J, J, 5]}, reperes: {l1: [J, 1]}, seances: {1: [J, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 5, 1]}};
  const depuis2 = P.normaliser(v2);
  assert.equal(depuis2.version, P.VERSION);
  assert.equal(depuis2.epoque, 0);
  assert.equal(P.estVide(depuis2), true);
  assert.equal(P.estVide(P.normaliser({version: 1, epoque: 0, etapes: {R1: [J, J, J]}})), true);
});

test("la carte d'une ligne : la première étoile est ouverte, la suivante s'ouvre quand celle d'avant a été gagnée une fois", () => {
  const ligne = LIGNES.find(l => l.codes[0] === "C1").codes;
  assert.ok(ligne.length >= 3);
  let p = P.creer();
  assert.deepEqual(P.etatsDeLaLigne(p, ligne).map(x => x.etat), ["aGagner"].concat(ligne.slice(1).map(() => "fermee")));
  p = gagner(p, ligne[0], J);
  assert.deepEqual(P.etatsDeLaLigne(p, ligne).slice(0, 3).map(x => x.etat), ["gagnee", "aGagner", "fermee"]);
  // Perdue : elle est à regagner, et la suivante reste ouverte.
  p = P.noterRetour(p, ligne[0], "attend", P.ajouterJours(J, 1), 1);
  p = P.noterRetour(p, ligne[0], "perdue", P.ajouterJours(J, 1));
  const etats = P.etatsDeLaLigne(p, ligne);
  assert.deepEqual(etats.slice(0, 3).map(x => x.etat), ["aGagner", "aGagner", "fermee"]);
  assert.equal(etats[0].perdue, true);
  // Trois arrêts dans la leçon : « à voir en classe », la suivante reste fermée.
  let q = P.creer();
  [1, 2, 3].forEach(() => { q = P.noterLecon(q, ligne[0], "arretee", J); });
  const e2 = P.etatsDeLaLigne(q, ligne);
  assert.equal(e2[0].aVoir, true);
  assert.deepEqual(e2.slice(0, 2).map(x => x.etat), ["aGagner", "fermee"]);
});

test("gagner : boîte 2 (demain), même du premier coup à « Je tente »", () => {
  let r = P.gagner(P.creer(), "R1", J, {parTente: true});
  assert.equal(r.duPremierCoup, true);
  assert.deepEqual(r.parcours.etoiles.R1.slice(0, 3), [2, P.ajouterJours(J, 1), J]);
  // Après un « Je tente » raté : boîte 2.
  r = P.gagner(P.noterTenteRate(P.creer(), "R1", J), "R1", J, {parTente: true});
  assert.equal(r.duPremierCoup, false);
  assert.deepEqual(r.parcours.etoiles.R1.slice(0, 2), [2, P.ajouterJours(J, 1)]);
  // Après une leçon commencée : boîte 2. Par la leçon : boîte 2, leçon finie.
  r = P.gagner(P.noterLecon(P.creer(), "R1", "commencee", J), "R1", J, {parTente: true});
  assert.equal(r.duPremierCoup, false);
  r = P.gagner(P.creer(), "R1", J, {parTente: false});
  assert.deepEqual([r.parcours.etoiles.R1[E.boite], r.parcours.etoiles.R1[E.lecon]], [2, 2]);
  // Une étoile tenue ne se regagne pas ; un code inconnu ne fait rien.
  const tenue = r.parcours;
  assert.equal(JSON.stringify(P.gagner(tenue, "R1", P.ajouterJours(J, 1), {parTente: true}).parcours), JSON.stringify(tenue));
  assert.equal(P.estVide(P.gagner(P.creer(), "ZZ", J).parcours), true);
  // Regagnée après avoir été perdue : boîte 2, jamais « du premier coup ».
  let p = P.noterRetour(P.noterRetour(tenue, "R1", "attend", J, 1), "R1", "perdue", J);
  r = P.gagner(p, "R1", J, {parTente: true});
  assert.equal(r.duPremierCoup, false);
  assert.equal(r.parcours.etoiles.R1[E.boite], 2);
  assert.equal(r.parcours.etoiles.R1[E.gagnee], J, "le jour du premier gain ne change pas");
});

test("les retours : juste, la boîte monte (1, 1, 3, 7, 14, 30, 60 jours) ; l'accident ; l'étoile qui part", () => {
  let p = gagner(P.creer(), "R1", J);
  let jour = J;
  const attendus = [3, 7, 14, 30, 60, 60];
  attendus.forEach((delai, k) => {
    jour = p.etoiles.R1[E.echeance];
    assert.deepEqual(P.retoursDus(p, P.ajouterJours(jour, -1)), [], `retour ${k + 1} : pas dû la veille`);
    assert.deepEqual(P.retoursDus(p, jour), ["R1"]);
    p = P.noterRetour(p, "R1", "juste", jour);
    assert.equal(p.etoiles.R1[E.echeance], P.ajouterJours(jour, delai), `retour ${k + 1}`);
  });
  assert.equal(p.etoiles.R1[E.boite], 7, "la boîte 7 est la dernière");
  assert.equal(p.etoiles.R1[E.retours], 6);
  // L'accident : fausse puis juste. Rien ne bouge, elle revient demain, la
  // sorte ratée est gardée pour le prochain retour.
  jour = p.etoiles.R1[E.echeance];
  p = P.noterRetour(p, "R1", "attend", jour, 2);
  assert.deepEqual([p.etoiles.R1[E.boite], p.etoiles.R1[E.attente], p.etoiles.R1[E.sorte]], [7, 1, 2]);
  assert.deepEqual(P.paquetDuJour(p, jour).paquet, [{code: "R1", numero: 6, sorte: 2, attente: true, complet: true, faits: null}], "la 2e question attend, même après avoir fermé la page");
  p = P.noterRetour(p, "R1", "retrouve", jour, 2);
  assert.deepEqual([p.etoiles.R1[E.boite], p.etoiles.R1[E.attente], p.etoiles.R1[E.sorte], p.etoiles.R1[E.echeance]], [7, 0, 2, P.ajouterJours(jour, 1)]);
  assert.deepEqual(P.paquetDuJour(p, P.ajouterJours(jour, 1)).paquet, [{code: "R1", numero: 7, sorte: 2, attente: false, complet: true, faits: null}]);
  // Un retour juste efface la sorte ratée.
  const q = P.noterRetour(p, "R1", "juste", P.ajouterJours(jour, 1));
  assert.equal(q.etoiles.R1[E.sorte], 0);
  // Deux fois fausse : l'étoile part ; le jour de son premier gain reste.
  jour = P.ajouterJours(jour, 1);
  p = P.noterRetour(P.noterRetour(p, "R1", "attend", jour, 1), "R1", "perdue", jour);
  assert.deepEqual([p.etoiles.R1[E.boite], p.etoiles.R1[E.echeance], p.etoiles.R1[E.perdue], p.etoiles.R1[E.gagnee]], [0, null, 1, J]);
  assert.equal(P.estTenue(p, "R1"), false);
  assert.deepEqual(P.retoursDus(p, P.ajouterJours(jour, 90)), []);
  // Un retour sur une étoile non tenue, ou une issue inconnue : rien.
  assert.equal(JSON.stringify(P.noterRetour(p, "R1", "juste", jour)), JSON.stringify(p));
  assert.equal(JSON.stringify(P.noterRetour(q, "R1", "nimporte", jour)), JSON.stringify(q));
});

test("Mes conversions du jour : les plus anciennes dues d'abord, 10 étoiles au plus ; une horloge fausse ne cache rien", () => {
  let p = P.creer();
  const codes = PALIERS_ETOILES[1].concat(PALIERS_ETOILES[2].slice(0, 4));
  codes.forEach((c, i) => { p = gagner(p, c, P.ajouterJours(J, -(i % 3) - 1)); });
  const du = P.paquetDuJour(p, P.ajouterJours(J, 1));
  assert.equal(du.total, 14);
  assert.equal(du.paquet.length, 10);
  assert.equal(du.reste, 4);
  const echeances = du.paquet.map(x => p.etoiles[x.code][E.echeance]);
  assert.deepEqual(echeances, echeances.slice().sort(), "les plus anciennes d'abord");
  assert.deepEqual(P.paquetDuJour(P.creer(), J), {paquet: [], reste: 0, total: 0});
  // Un dernier geste daté dans l'avenir (horloge fausse) : l'étoile est due.
  const futur = gagner(P.creer(), "R1", P.ajouterJours(J, 40), true);
  assert.deepEqual(P.retoursDus(futur, J), ["R1"]);
});

test("« Continuer » : l'étoile proposée, « Je tente » d'abord, la leçon après un raté", () => {
  let p = P.creer();
  assert.deepEqual(P.etoileSuivante(p, LIGNES), {code: "R1", palier: 1, action: "tente"});
  p = P.noterTenteRate(p, "R1", J);
  // Raté : une autre étoile ouverte de la ceinture passe devant ; sinon la leçon.
  const s = P.etoileSuivante(p, LIGNES);
  assert.notEqual(s.code, "R1");
  assert.equal(s.palier, 1);
  assert.equal(s.action, "tente");
  const seule = [{palier: 1, codes: ["R1", "R2"]}];
  assert.deepEqual(P.etoileSuivante(p, seule), {code: "R1", palier: 1, action: "apprends"});
  assert.deepEqual(P.etoileSuivante(P.noterLecon(P.creer(), "R1", "commencee", J), seule), {code: "R1", palier: 1, action: "apprends"});
  // (06/12/2026 : la leçon finie ne donne plus l'étoile ; « Continuer »
  // mène alors à « Je tente », même après un « Je tente » raté avant elle.)
  let finie = P.noterLecon(P.noterTenteRate(P.creer(), "R1", J), "R1", "commencee", J);
  finie = P.noterLecon(finie, "R1", "finie", J);
  assert.deepEqual([finie.etoiles.R1[E.boite], finie.etoiles.R1[E.lecon]], [0, 2], "la leçon finie ne donne pas l'étoile");
  assert.deepEqual(P.etoileSuivante(finie, seule), {code: "R1", palier: 1, action: "tente"});
  assert.equal(P.noterLecon(finie, "R1", "commencee", J).etoiles.R1[E.lecon], 1, "une leçon rouverte redevient commencée");
  // `eviter` : l'étoile qu'on vient de jouer n'est pas reproposée tout de suite.
  assert.notEqual(P.etoileSuivante(P.creer(), LIGNES, {eviter: "R1"}).code, "R1");
  assert.equal(P.etoileSuivante(P.creer(), seule, {eviter: "R1"}).code, "R1", "s'il n'y en a pas d'autre, c'est elle");
  // La ceinture 1 finie : la première étoile de la ceinture 2 ; tout fini : rien.
  let q = P.creer();
  PALIERS_ETOILES[1].forEach(c => { q = gagner(q, c, J, true); });
  assert.equal(P.etoileSuivante(q, LIGNES).palier, 2);
  [2, 3, 4, 5, 6].forEach(n => PALIERS_ETOILES[n].forEach(c => { q = gagner(q, c, J, true); }));
  assert.equal(P.etoileSuivante(q, LIGNES), null);
});

test("les ceintures : toutes les étoiles tenues en même temps ; gagnée, elle reste", () => {
  let p = P.creer();
  PALIERS_ETOILES[1].slice(0, -1).forEach(c => { p = gagner(p, c, J, true); });
  let r = P.majCeintures(p, PALIERS_ETOILES, J);
  assert.deepEqual(r.nouvelles, []);
  assert.deepEqual(P.ceintures(p, PALIERS_ETOILES)[0], {n: 1, total: 10, tenues: 9, gagnee: false, jour: null});
  p = gagner(p, PALIERS_ETOILES[1][9], J, true);
  r = P.majCeintures(p, PALIERS_ETOILES, J);
  assert.deepEqual(r.nouvelles, [1]);
  p = r.parcours;
  assert.deepEqual(P.majCeintures(p, PALIERS_ETOILES, P.ajouterJours(J, 1)).nouvelles, [], "une ceinture ne se gagne qu'une fois");
  // Une étoile part : la ceinture reste.
  const jour = P.ajouterJours(J, 7);
  p = P.noterRetour(P.noterRetour(p, "R1", "attend", jour, 1), "R1", "perdue", jour);
  assert.deepEqual(P.ceintures(p, PALIERS_ETOILES)[0], {n: 1, total: 10, tenues: 9, gagnee: true, jour: J});
  assert.deepEqual(P.ceintures(p, PALIERS_ETOILES).map(c => c.total), [10, 17, 11, 8, 8, 10], "64 étoiles");
});

test("« Je tente » : on va au bout ; une erreur permise, aucune pour une étoile tout en choix", () => {
  const t = (n, faux) => Array.from({length: n}, (_, k) => k >= faux);
  assert.deepEqual(P.suivreTente(t(7, 1), 7, 1), {justes: 6, erreurs: 1, fini: true, reussi: true, perdu: false, pourGagner: 6});
  assert.equal(P.suivreTente(t(7, 2), 7, 1).reussi, false);
  assert.equal(P.suivreTente(t(8, 1), 8, 0).reussi, false);
  assert.equal(P.suivreTente(t(8, 0), 8, 0).reussi, true);
  assert.equal(P.suivreTente(t(5, 0), 8, 0).fini, false, "pas fini avant la dernière question");
  CARTE.ETOILES.forEach(e => assert.equal(e.fauxPermis, e.toutChoix ? 0 : 1, e.code));
});

test("« À toi » : l'outil 2 justes, l'image 2 justes, puis 5 justes parmi les 6 dernières sans aide ; 25 au plus", () => {
  const r = (juste, outil, jnsp = false) => ({juste, outil, jnsp});
  let liste = [];
  assert.equal(P.suivreEntrainement(liste).outil, "outil");
  liste = [r(true, "outil"), r(true, "outil")];
  assert.equal(P.suivreEntrainement(liste).outil, "image");
  liste.push(r(true, "image"), r(true, "image"));
  assert.equal(P.suivreEntrainement(liste).outil, "aucun");
  [1, 2, 3, 4].forEach(() => liste.push(r(true, "aucun")));
  assert.equal(P.suivreEntrainement(liste).reussi, false);
  // Une erreur sans aide : l'image revient pour une question, la fenêtre est gardée.
  liste.push(r(false, "aucun"));
  let s = P.suivreEntrainement(liste);
  assert.deepEqual([s.outil, s.justes, s.reussi], ["image", 4, false]);
  liste.push(r(true, "image"));
  assert.equal(P.suivreEntrainement(liste).outil, "aucun");
  liste.push(r(true, "aucun"));
  s = P.suivreEntrainement(liste);
  assert.deepEqual([s.justes, s.reussi, s.fini], [5, true, true], "5 justes parmi les 6 dernières : une erreur ne remet pas tout à zéro");
  // « Je ne sais pas » : une erreur, l'outil revient, la fenêtre repart de zéro.
  const jnsp = [r(true, "outil"), r(true, "outil"), r(true, "image"), r(true, "image"), r(true, "aucun"), r(false, "aucun", true)];
  s = P.suivreEntrainement(jnsp);
  assert.deepEqual([s.outil, s.justes], ["outil", 0]);
  // 25 questions au plus.
  const longue = Array.from({length: 25}, () => r(false, "outil"));
  assert.deepEqual([P.suivreEntrainement(longue).fini, P.suivreEntrainement(longue).reussi], [true, false]);
  assert.equal(P.suivreEntrainement(longue.slice(0, 24)).fini, false);
});

test("la séance : notée, son temps de travail du jour, 150 séances au plus", () => {
  let p = P.creer();
  const s = {id: 12, posees: 3, justes: 2, tentes: 1, reussis: 1, lecons: 0, gagnees: 1, perdues: 0, secondes: 245.4};
  let r = P.noterSeance(p, s, J);
  p = r.parcours;
  assert.equal(r.ordre, 1);
  assert.deepEqual(Object.values(p.seances)[0], [J, 3, 2, 1, 1, 0, 1, 0, 245, 12, 1]);
  // Notée de nouveau (même identifiant) le lendemain : elle garde son jour et son ordre.
  r = P.noterSeance(p, Object.assign({}, s, {secondes: 400, ordre: r.ordre, jour: r.jour}), P.ajouterJours(J, 1));
  p = r.parcours;
  assert.deepEqual(Object.values(p.seances)[0], [J, 3, 2, 1, 1, 0, 1, 0, 400, 12, 1]);
  p = P.noterSeance(p, {id: 13, secondes: 250}, J).parcours;
  assert.equal(P.secondesDuJour(p, J), 650);
  assert.equal(P.secondesDuJour(p, hier), 0);
  assert.ok(P.secondesDuJour(p, J) >= P.SEUILS.minutes * 60, "10 minutes : « Séance terminée »");
  assert.equal(P.noterSeance(p, {id: "x"}, J).ordre, null);
  for (let k = 1; k <= 170; k += 1) p = P.noterSeance(p, {id: 1000 + k, secondes: 9999}, P.ajouterJours(J, k)).parcours;
  assert.equal(Object.keys(p.seances).length, P.SEUILS.seances);
  assert.ok(Object.values(p.seances).every(x => x[P.I.secondes] <= P.SEUILS.secondes));
  assert.ok(!P.listes(p).some(x => x[P.I.id] === 12), "les plus anciennes sortent");
});

test("fusion : deux appareils, dans les deux sens ; le geste le plus récent gagne, étoile par étoile", () => {
  const base = gagner(P.creer(), "R1", hier);
  // A : le retour de R1, juste. B : une autre étoile, et une séance.
  let a = P.noterRetour(base, "R1", "juste", J);
  a = P.noterSeance(a, {id: 900, posees: 1, justes: 1, secondes: 60}, J).parcours;
  let b = gagner(base, "C1", J, true);
  b = P.noterSeance(b, {id: 30, tentes: 1, reussis: 1, gagnees: 1, secondes: 90}, J).parcours;
  const ab = P.fusionner(a, b);
  assert.equal(JSON.stringify(ab), JSON.stringify(P.fusionner(b, a)), "même résultat dans les deux sens");
  assert.equal(ab.etoiles.R1[E.boite], 3);
  assert.equal(ab.etoiles.C1[E.boite], 2);
  assert.equal(Object.keys(ab.seances).length, 2);
  assert.equal(P.secondesDuJour(ab, J), 150);
  assert.equal(JSON.stringify(P.fusionner(ab, ab)), JSON.stringify(ab), "rouvrir ne change rien");
  assert.equal(JSON.stringify(P.fusionner(ab, a)), JSON.stringify(ab));
  // Perdue aujourd'hui sur un appareil, vieille copie tenue sur l'autre : perdue.
  const perdue = P.noterRetour(P.noterRetour(base, "R1", "attend", J, 1), "R1", "perdue", J);
  const f = P.fusionner(perdue, base);
  assert.equal(f.etoiles.R1[E.boite], 0);
  assert.equal(f.etoiles.R1[E.gagnee], hier, "le premier gain reste");
  assert.equal(f.etoiles.R1[E.perdue], 1);
  // Les ceintures : la date la plus ancienne ; une ceinture ne se perd pas.
  const c1 = P.creer(); c1.ceintures[0] = J;
  const c2 = P.creer(); c2.ceintures[0] = hier; c2.ceintures[1] = J;
  assert.deepEqual(P.fusionner(c1, c2).ceintures.slice(0, 3), [hier, J, null]);
  // L'époque la plus haute gagne tout (« Effacer mon historique »).
  const efface = P.creer(); efface.epoque = 1;
  assert.equal(P.estVide(P.fusionner(ab, efface)), true);
  assert.equal(P.fusionner(efface, ab).epoque, 1);
  // Une donnée abîmée d'un côté ne casse rien.
  assert.equal(JSON.stringify(P.fusionner(ab, {version: 3, etoiles: "x", seances: 4})), JSON.stringify(ab));
});

test("fusion : 400 paires de parcours joués au hasard — symétrique, réouverture muette, rien d'inventé", () => {
  let graine = 7;
  const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
  const choisir = l => l[Math.floor(hasard() * l.length)];
  const codes = PALIERS_ETOILES[1].concat(["Q2b", "C9b"]);
  const jouer = (p, jours) => {
    for (let k = 0; k < 25; k += 1) {
      const jour = P.ajouterJours(J, Math.floor(hasard() * jours));
      const code = choisir(codes);
      const g = choisir([0, 1, 2, 3, 4, 5, 6, 7]);
      if (g === 0) p = P.noterTenteRate(p, code, jour);
      else if (g === 1) p = P.noterLecon(p, code, choisir(["commencee", "arretee"]), jour);
      else if (g === 2 || g === 3) p = P.gagner(p, code, jour, {parTente: hasard() < 0.5}).parcours;
      else if (g === 4 || g === 5) p = P.noterRetour(p, code, choisir(["juste", "juste", "attend", "retrouve", "perdue"]), jour, 1 + Math.floor(hasard() * 3));
      else if (g === 6) p = P.majCeintures(p, PALIERS_ETOILES, jour).parcours;
      else p = P.noterSeance(p, {id: 1 + Math.floor(hasard() * 999), posees: Math.floor(hasard() * 7), secondes: Math.floor(hasard() * 700)}, jour).parcours;
    }
    return p;
  };
  for (let n = 0; n < 400; n += 1) {
    const base = jouer(P.creer(), 10);
    const a = jouer(base, 30);
    const b = jouer(base, 30);
    const ab = P.fusionner(a, b);
    assert.equal(JSON.stringify(ab), JSON.stringify(P.fusionner(b, a)), `paire ${n} : dans les deux sens`);
    assert.equal(JSON.stringify(P.fusionner(ab, a)), JSON.stringify(ab), `paire ${n} : rouvrir ne change rien`);
    assert.equal(JSON.stringify(P.fusionner(ab, b)), JSON.stringify(ab), `paire ${n} : rouvrir ne change rien (b)`);
    assert.equal(JSON.stringify(P.normaliser(JSON.parse(JSON.stringify(ab)))), JSON.stringify(ab), `paire ${n} : stable`);
    codes.forEach(code => {
      const [ea, eb, e] = [a, b, ab].map(x => P.etoileDe(x, code));
      if (ea[E.gagnee] || eb[E.gagnee]) assert.ok(e[E.gagnee], `paire ${n} : ${code} a été gagnée`);
      assert.ok(e[E.boite] === ea[E.boite] || e[E.boite] === eb[E.boite], `paire ${n} : ${code}, une boîte que personne n'avait`);
      assert.equal(e[E.perdue], Math.max(ea[E.perdue], eb[E.perdue]), `paire ${n} : ${code}`);
    });
    ab.ceintures.forEach((d, k) => assert.equal(Boolean(d), Boolean(a.ceintures[k] || b.ceintures[k]), `paire ${n} : ceinture ${k + 1}`));
  }
});

test("le pire cas tient dans les bornes du serveur (2 000 clés, 40 000 octets)", () => {
  const p = {version: 3, epoque: 1000000, etoiles: {}, ceintures: Array(6).fill("2026-12-31"), seances: {}};
  P.CODES.forEach(c => { p.etoiles[c] = [7, "2026-12-31", "2026-12-01", 9, 9, 2, 9, 999, 60, 1, "2026-12-31"]; });
  for (let k = 1; k <= 150; k += 1) p.seances[String(k)] = ["2026-12-31", 999, 999, 99, 99, 99, 99, 99, 7200, 999000 + k, 999000 + k];
  const n = P.normaliser(p);
  assert.equal(Object.keys(n.etoiles).length, 64);
  assert.equal(n.etoiles.R1.join(), p.etoiles.R1.join(), "le pire cas est bien gardé tel quel");
  const m = P.mesurer(p);
  assert.ok(m.cles <= 300, `${m.cles} clés (le serveur en accepte 2 000)`);
  assert.ok(m.octets <= 20000, `${m.octets} octets (le serveur accepte 40 000)`);
});

test("sans code : stocké sur l'appareil, Effacer monte l'époque", () => {
  const boite = new Map();
  const stockage = {getItem: k => (boite.has(k) ? boite.get(k) : null), setItem: (k, v) => boite.set(k, v), removeItem: k => boite.delete(k)};
  P.sauver(stockage, gagner(P.creer(), "R1", J));
  assert.equal(P.charger(stockage).etoiles.R1[E.gagnee], J);
  const vide = P.effacer(stockage);
  assert.equal(vide.epoque, 1);
  assert.equal(P.estVide(P.charger(stockage)), true);
  assert.ok(boite.has(P.CLE_STOCKAGE));
  assert.equal(P.estVide(P.charger(null)), true, "sans stockage : un parcours vide");
});

test("la page : la carte est l'accueil ; plus de « Je valide », de « Je me souviens » ni de « Tu connais déjà ? »", () => {
  const html = fs.readFileSync(new URL("../outils/conversions/defi_conversions.html", import.meta.url), "utf8");
  ["function jeTente(", "function jApprends(", "function conversionsDuJour(", "function ouvrirPanneau(", "function ecranEtoileGagnee(", "function seanceTerminee("].forEach(f => assert.ok(html.includes(f), f));
  ["function jeValide(", "function jeMeSouviens(", "function avantDePartir(", "function introTest(", "function monParcours(", "function accueilProf("].forEach(f => assert.ok(!html.includes(f), f));
  assert.match(html, /const CORRIGER_TOUT_DE_SUITE = false;/, "« Je tente » : la correction à la fin (choix de Gwenaël du 05/12)");
  ["Tu connais déjà", "Étape validée", "Légende des conversions", "Avant de partir"].forEach(t => assert.ok(!html.includes(t), t));
});

test("lots B2-3b-2, B6-3, B3-3, B4-2 et B5-2 : les paliers 2, 6, 3, 4 et 5 s'ouvrent à l'élève ; tout le parcours est prêt", () => {
  // Lot B1-1 : une étape prête d'un palier en construction n'entre pas dans
  // le parcours (palierPret). Lot B2-3b-2 : Q10 construite, le palier 2 a
  // ses 16 étapes, Mon parcours le montre. Lot B6-3 : Q9 construite, le
  // palier 6 (4e, 3e) a ses 5 étapes et s'ouvre ; les paliers 3 à 5
  // restent cachés (on les construit après, lots B3 à B5).
  assert.equal(CARTE.palierPret(2), true, "le palier 2 est prêt");
  assert.equal(CARTE.palierPret(6), true, "le palier 6 est prêt");
  // (Lot B3-3 : D3, Q3, Q4 construites, le palier 3 a ses 9 étapes et
  // s'ouvre ; les paliers 4 et 5 restent cachés.)
  assert.equal(CARTE.palierPret(3), true, "le palier 3 est prêt");
  assert.deepEqual(CARTE.etapesDuPalier(3).map(e => e.code), ["R7", "R8", "R9", "C9", "A1", "A2", "D3", "Q3", "Q4"]);
  assert.deepEqual(CARTE.etapesDuPalier(6).map(e => e.code), ["D6", "G1", "P5", "P6", "Q9"]);
  // (Lot B4-2 : D4, D5, Q6 construites, le palier 4 a ses 6 étapes et
  // s'ouvre ; le palier 5 reste caché.)
  assert.equal(CARTE.palierPret(4), true, "le palier 4 est prêt");
  assert.deepEqual(CARTE.etapesDuPalier(4).map(e => e.code), ["A3", "V1", "D4", "D5", "Q5", "Q6"]);
  // (Lot B5-2 : V4, Q7, Q8, Q11 construites, le palier 5 a ses 8 étapes et
  // s'ouvre ; les six paliers sont prêts.)
  assert.equal(CARTE.palierPret(5), true, "le palier 5 est prêt");
  assert.deepEqual(CARTE.etapesDuPalier(5).map(e => e.code), ["A4", "R10", "V2", "V3", "V4", "Q7", "Q8", "Q11"]);
  assert.equal(CARTE.etapesDuPalier(2).length, 16);
  assert.deepEqual([...CARTE.PRETES], CARTE.ORDRE.filter(c => CARTE.etape(c).pret));
  assert.deepEqual([...CARTE.PARCOURS], CARTE.PRETES.filter(c => CARTE.palierPret(CARTE.etape(c).palier)));
  assert.deepEqual([...CARTE.PARCOURS], [1, 2, 3, 4, 5, 6].flatMap(n => CARTE.etapesDuPalier(n)).map(e => e.code), "les six paliers, dans l'ordre");
  CARTE.PARCOURS.forEach(c => assert.ok(CARTE.palierPret(CARTE.etape(c).palier), `${c} : palier pas prêt`));
  assert.equal(CARTE.PARCOURS.length, 54, "les 54 étapes");
  // (Lot 3 de la reprise : la suite d'une ceinture finie est dans les tests
  // de la version 3, « Continuer » et « les ceintures ».)
  // Les textes des paliers 2 et 6 sont complets, comme au palier 1.
  // (Au palier 6, 250 signes au plus : les règles de la 4e sont plus
  // longues ; « À retenir » mesuré à l'écran aux lots B6-1 et B6-2.)
  // (Lot B4-2 : au palier 4 aussi, 250 signes au plus.)
  // (Lot B5-2 : au palier 5 aussi.)
  [2, 3, 4, 5, 6].flatMap(n => CARTE.etapesDuPalier(n)).forEach(e => {
    // (Lot « cohérence » : un temps de plus pour l'autre sens ; les préfixes pour les trois unités ; l'échelle de chaque grandeur.)
    assert.equal(e.apprends.length, {P2: 5, P3: 6, P4: 6, C6: 4, A1: 4, P5: 4, G1: 4, Q2: 4}[e.code] || 3, e.code);
    if (e.reperes.length) assert.equal(e.retenir, "", e.code);
    else assert.ok(e.retenir.length > 20 && e.retenir.length < (e.palier >= 4 ? 250 : 200), `${e.code} : ${e.retenir.length} signes`);
    assert.ok(e.cahier, e.code);
  });
  // Leurs textes sont complets, comme au palier 1.
  ["R3", "R4", "R5", "R6"].forEach(code => {
    const e = CARTE.etape(code);
    assert.equal(e.apprends.length, 3, code);
    if (e.reperes.length) assert.equal(e.retenir, "", code);
    else assert.ok(e.retenir.length > 20 && e.retenir.length < 170, `${code} : ${e.retenir.length} signes`);
    assert.ok(e.cahier, code);
    e.reperes.forEach(c => assert.equal(CARTE.repere(c).etape, code, `${c} n'est pas un repère de ${code}`));
  });
  assert.deepEqual(CARTE.REPERES.filter(r => ["R3", "R4", "R5"].includes(r.etape)).map(r => r.code).sort(),
    ["R3", "R4", "R5"].flatMap(c => CARTE.etape(c).reperes).sort(), "chaque repère du CM1 est au carnet de son étape");
  // La page : le parcours pour l'élève, toutes les étapes prêtes pour le professeur.
  const html = fs.readFileSync(new URL("../outils/conversions/defi_conversions.html", import.meta.url), "utf8");
  assert.match(html, /const PRETS = PROF \? CARTE\.PRETES : CARTE\.PARCOURS;/);
});

// ------------------------------------------------ lot « cohérence » (25/11/2026)
// Ce qui est demandé a été montré : les sortes de questions de chaque étape,
// « À toi » qui les fait toutes passer, l'exemple déjà fait d'une sorte
// que la leçon ne montre pas, les leçons complétées.
const GEN = require("../outils/conversions/conversions_generateurs.js");
const graineCoh = (i, d) => 1 + ((i * 7919 + d) % 99999);
const PRETES = CARTE.ORDRE.filter(c => CARTE.etape(c).pret);

test("lot cohérence : chaque question a sa sorte, chaque sorte est tirée", () => {
  PRETES.forEach(code => {
    const sortes = GEN.sortes(code);
    assert.ok(sortes.length >= 2 && sortes.length <= 7, `${code} : ${sortes.length} sortes`);
    assert.equal(new Set(sortes.map(s => s.id)).size, sortes.length, `${code} : deux sortes de même nom`);
    const vues = new Set();
    for (let i = 0; i < 150; i += 1) {
      ["valide", "entraine", "retour", "test"].forEach(usage => GEN.serie(code, {usage, graine: graineCoh(i, 1061)}).forEach(q => {
        const s = GEN.sorte(q);
        assert.notEqual(s.id, "?", `${code} : sans sorte — ${q.texte}`);
        vues.add(s.id);
      }));
    }
    sortes.forEach(s => assert.ok(vues.has(s.id), `${code} : la sorte « ${s.id} » n'est jamais tirée`));
    // Un fait à savoir, hors d'« À toi », est montré par la leçon.
    sortes.filter(s => s.fait).forEach(s => assert.equal(s.montree, true, `${code} : le fait « ${s.id} » n'est pas montré`));
  });
});

test("lot cohérence : « À toi » fait passer toutes les sortes dans ses 9 premières questions", () => {
  const {avecOutil, sansOutil} = P.SEUILS.entraine;
  const tete = 2 * avecOutil + sansOutil;
  assert.equal(tete, 9, "le minimum d'« À toi » (2 avec l'outil, 2 avec l'image, 5 sans aide)");
  PRETES.forEach(code => {
    const voulues = GEN.sortes(code).filter(s => !s.fait).map(s => s.id);
    assert.ok(voulues.length <= tete, `${code} : plus de sortes que de questions`);
    for (let i = 0; i < 200; i += 1) {
      const graine = graineCoh(i, 60133);
      const s = GEN.serie(code, {usage: "entraine", graine});
      assert.equal(s.length, 25, `${code}/${graine}`);
      const debut = new Set(s.slice(0, tete).map(q => GEN.sorte(q).id));
      voulues.forEach(id => assert.ok(debut.has(id), `${code}/${graine} : « ${id} » n'est pas dans les ${tete} premières`));
      // La tête monte : jamais une question plus facile après une plus difficile.
      s.slice(1, tete).forEach((q, k) => assert.ok(q.degre >= s[k].degre, `${code}/${graine} : la question ${k + 2} redescend`));
      s.forEach((q, k) => assert.equal(q.place, k + 1, `${code}/${graine} : place`));
      // Même graine, même série.
      if (i < 5) assert.deepEqual(GEN.serie(code, {usage: "entraine", graine}).map(q => q.cle), s.map(q => q.cle), `${code}/${graine}`);
    }
  });
});

test("lot cohérence : une sorte jamais montrée a son exemple, juste, et qui n'est pas la question qui suit", () => {
  let n = 0;
  PRETES.forEach(code => {
    GEN.sortes(code).filter(s => s.montree === false).forEach(so => {
      for (let i = 0; i < 40; i += 1) {
        const graine = graineCoh(i, 4409);
        const s = GEN.serie(code, {usage: "entraine", graine});
        const suit = s.find(q => GEN.sorte(q).id === so.id);
        assert.ok(suit, `${code}/${graine} : pas de question « ${so.id} »`);
        const x = GEN.exemple(code, so.id, {graine, exclure: s.flatMap(q => [q.cle, q.cleBase || q.cle]), apres: suit.cleBase || suit.cle});
        assert.ok(x, `${code}/${graine} : pas d'exemple pour « ${so.id} »`);
        assert.equal(GEN.sorte(x).id, so.id, `${code}/${graine}`);
        assert.notEqual(x.cleBase || x.cle, suit.cleBase || suit.cle, `${code}/${graine} : l'exemple est la question qui suit`);
        assert.ok(!GEN.clesExemples(code).includes(x.cle), `${code}/${graine} : l'exemple est un temps de la leçon`);
        assert.ok(x.correction && x.correction.length >= 1 && x.correction.length <= 3, `${code} : la méthode de l'exemple`);
        const saisie = x.forme === "associer" ? x.bonnes : x.forme === "ranger" ? x.ordre : x.forme === "plusieurs" ? x.bons : x.choix ? x.bon : x.reponse;
        assert.equal(GEN.verifier(x, saisie).juste, true, `${code}/${graine} : la réponse de l'exemple — ${x.texte}`);
        n += 1;
      }
    });
  });
  assert.ok(n > 2000);
});

test("lot cohérence : les leçons montrent les deux sens et tous les faits", () => {
  const temps = code => CARTE.etape(code).apprends.map(a => CARTE.typo(`${a.question.avant} ${a.question.reponse} ${a.question.apres}`));
  // « Les relations des bases » : les 10 relations, chacune dans un temps, et l'autre sens.
  CARTE.etape("P1").relations.forEach(r => assert.ok(temps("P1").includes(r), `P1 : « ${r} » n'est pas montrée`));
  assert.ok(temps("P1").includes(CARTE.typo("100 cm = 1 m")));
  // L'autre sens, que « Je valide » demande : un temps de la leçon.
  [["E1", "400 c = 4 €"], ["D1", "130 min = 2 h 10 min"], ["P4", "1 000 mL = 1 L"], ["A1", "100 cm² = 1 dm²"], ["P5", "1 000 Mo = 1 Go"],
    ["G1", "72 km/h = 1 200 m/min"], ["C6", "250 mL = 1⁄4 L"]].forEach(([code, t]) => assert.ok(temps(code).includes(CARTE.typo(t)), `${code} : « ${t} »`));
  // Les relations du CM1 : l'échelle des trois grandeurs dans la leçon.
  ["P3", "P4"].forEach(code => {
    const g = CARTE.etape(code).apprends.filter(a => a.aide.type === "echelle").map(a => a.aide.grandeur);
    ["longueur", "masse", "contenance"].forEach(x => assert.ok(g.includes(x), `${code} : l'échelle des ${x}s`));
  });
  // Les préfixes : les six, pour les trois unités de base.
  const bases = CARTE.etape("P2").apprends.filter(a => a.aide.type === "numeration").map(a => `${a.aide.base}/${a.aide.sens}`);
  ["m/plus", "m/moins", "g/moins", "L/plus"].forEach(x => assert.ok(bases.includes(x), `P2 : ${x}`));
});

test("lot cohérence : l'outil d'une relation à savoir est l'objet ou l'échelle de la leçon, plus le glisse-unité", () => {
  for (let i = 0; i < 60; i += 1) {
    GEN.serie("P1", {usage: "entraine", graine: graineCoh(i, 77)}).filter(q => ["conv", "fois"].includes(q.donnees.type)).forEach(q => {
      assert.equal(q.outil, "objet", q.texte);
      // (Repères et relations, 07/12/2026 : les repères à la place des barres.)
      assert.ok(["objets", "verre", "balance"].includes(q.objet.type), q.texte);
      // vers l'unité plus grande : les petites unités se regroupent
      if (q.donnees.type === "conv" && q.objet.type === "objets") assert.equal(Boolean(q.objet.regrouper), GEN.sorte(q).id === "grand", q.texte);
    });
    ["P2", "P3", "P4"].forEach(code => GEN.serie(code, {usage: "entraine", graine: graineCoh(i, 77)}).filter(q => q.glisse && ["conv", "fois"].includes(q.donnees.type)).forEach(q => {
      assert.equal(q.outil, "echelle", `${code} : ${q.texte}`);
      assert.equal(q.echelleOutil.marque.length, 2);
      assert.doesNotMatch(q.echelleOutil.note, /=/, "l'échelle ne donne pas le nombre");
    }));
  }
});

// ------------------------------------------------ lot « police » (25/11/2026)
// Nunito sur tous les appareils, servie par le site : plus d'Inter, que ni
// le site ni les appareils des élèves n'avaient.
test("lot police : Nunito, servie par le site, sur tous les appareils", () => {
  const css = fs.readFileSync(new URL("../outils/conversions/defi_conversions.css", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../outils/conversions/defi_conversions.html", import.meta.url), "utf8");
  const polices = fs.readFileSync(new URL("../assets/vendor/polices/polices.css", import.meta.url), "utf8");
  const sansNotes = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const familles = [...sansNotes.matchAll(/font-family:\s*([^;}]+)/g)].map(m => m[1].trim());
  assert.ok(familles.includes('Nunito, "Segoe UI", system-ui, sans-serif'), "la police de l'appli commence par Nunito");
  familles.forEach(f => assert.ok(f === "inherit" || /^Nunito,/.test(f), `une autre police est demandée : ${f}`));
  assert.doesNotMatch(sansNotes, /\bInter\b|ui-rounded/, "ni Inter ni la police d'Apple");
  assert.match(html, /<link rel="stylesheet" href="\.\.\/\.\.\/assets\/vendor\/polices\/polices\.css">/);
  assert.ok(html.indexOf("polices/polices.css") < html.indexOf("defi_conversions.css"), "les polices avant la feuille de l'appli");
  const pre = html.match(/<link rel="preload" href="\.\.\/\.\.\/assets\/vendor\/polices\/([\w-]+\.woff2)" as="font" type="font\/woff2" crossorigin>/);
  assert.ok(pre, "Nunito demandée tout de suite");
  assert.ok(fs.existsSync(new URL(`../assets/vendor/polices/${pre[1]}`, import.meta.url)), "le fichier préchargé existe");
  assert.ok(polices.includes(`url(./${pre[1]})`) && /font-family: "Nunito"/.test(polices), "le fichier préchargé est celui de Nunito dans polices.css");
  assert.match(html, /document\.fonts\.load\("900 1rem Nunito"\)\.then\(partir, partir\);\s*setTimeout\(partir, 1500\);/, "le premier écran attend Nunito, 1,5 s au plus");
  // Nunito n'a pas « → » : avec une hauteur de ligne « normale », la police
  // de secours de l'appareil (Segoe UI) faisait grandir « Suivant → » d'un
  // pixel par rapport à « Valider » (retour de Code, 25/11).
  assert.match(sansNotes, /\.btn \{[^}]*line-height: 1\.333;[^}]*\}/, "le bouton a une hauteur de ligne fixée");
  // Retour de Code n° 2 : la zone ne se réajuste que pour un vrai
  // changement de taille du cadre (sinon une boucle d'un cinquième de pixel).
  assert.match(html, /Math\.abs\(r\.width - cadreVu\.l\) < 1 && Math\.abs\(r\.height - cadreVu\.h\) < 1\) return;/, "le cadre n'est réajusté que pour un changement d'un pixel ou plus");
});

// ------------------------------------- lot « la multiplication » (25/11/2026)
// Sous la relation du glisse-unité, la ligne « donc 3 L = 3 × 10 dL » (la
// valeur est recalculée dans conversions-generateurs.test.mjs).
test("lot la multiplication : la ligne « donc » sous la relation de l'outil", () => {
  const css = fs.readFileSync(new URL("../outils/conversions/defi_conversions.css", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../outils/conversions/defi_conversions.html", import.meta.url), "utf8");
  const aides = fs.readFileSync(new URL("../outils/conversions/defi_conversions_aides.js", import.meta.url), "utf8");
  assert.match(aides, /const donc = gen\(\)\.doncOutil\(question\);\s*if \(donc\) zone\.appendChild\(el\("div", "rel-donc", carte\(\)\.typo\(donc\)\)\);/, "l'outil écrit la ligne sous la relation");
  assert.ok(aides.indexOf('el("div", "rel petite", question.relation)') < aides.indexOf('"rel-donc"'), "la relation d'abord, la ligne dessous");
  assert.match(css, /\.rel-donc \{[^}]*font-weight: 800;[^}]*\}/);
  assert.match(css, /@media \(max-width: 899px\) \{\s*\.zone:has\(\.rel-donc\) \{ padding-top: 2\.125rem; \}/, "au téléphone, la relation monte à côté de l'étiquette");
  // Le cadre se réajuste à l'image suivante (« ResizeObserver loop » au grand écran).
  assert.match(html, /requestAnimationFrame\(\(\) => ajusterZone\(cadre\.querySelector\("\.zone"\)\)\);/);
  // (Lot 3 de la reprise, 05/12 : la feuille et les scripts touchés ont un
  // cachet plus récent ; les générateurs gardent celui du lot 2.)
  assert.ok(html.includes("conversions_carte.js?v=20261224-prix"), "conversions_carte.js rechargé");
  // (25/12/2026 : la chasse et les cartes de la première étoile.)
  assert.ok(html.includes("defi_conversions_aides.js?v=20261225-chasse"), "defi_conversions_aides.js rechargé");
  // (Lot C, 12/12/2026 : juste et faux plus clairs, la feuille seule.)
  // (14/12/2026 : le fait dessiné se réduit au petit iPhone, même sans « donc… ».)
  assert.ok(html.includes("defi_conversions.css?v=20261225-chasse"), "defi_conversions.css rechargé");
  // (Lot F, 12/12/2026 : le moteur en version 4, son propre cachet.)
  assert.ok(html.includes("defi_conversions_parcours.js?v=20261225-reglages"), "defi_conversions_parcours.js rechargé (lot F)");
  // (14/12/2026 : l'autre sens une fois dans « Les relations des bases ».)
  assert.ok(html.includes("conversions_generateurs.js?v=20261225-voisines"), "conversions_generateurs.js rechargé (sens des relations)");
});
