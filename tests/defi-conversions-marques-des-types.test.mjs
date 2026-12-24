// Défi conversions, version 5 (24/12/2026) : `types`, les types de questions
// réussis ou à revoir dans « J'apprends ». Un nombre par étoile, au format de
// Défi calcul (version 34) : quatre compteurs de 0 à 999 qui ne font que
// monter, et au-dessus les pertes de l'étoile. Rien ne doit se perdre entre
// deux appareils, et une marque perdue ne doit pas revenir d'une vieille copie.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const charger = createRequire(import.meta.url);
const P = charger("../outils/conversions/defi_conversions_parcours.js");
const CARTE = charger("../outils/conversions/conversions_carte.js");
const J = "2026-12-24";
const jour = n => P.ajouterJours(J, n);
const json = JSON.stringify;
const copie = x => JSON.parse(json(x));
const PAR_COEUR = ["R1", "P1", "R3", "R4", "R5", "P2", "P3", "P4", "R8", "R10"];
const nombre = (p, code) => p.types[P.RANG[code] - 1] || 0;

test("un type : jamais fait, réussi, à revoir ; la même marque ne bouge rien", () => {
  let p = P.creer();
  assert.deepEqual(P.marquesDe(p, "C1"), [null, null, null, null]);
  p = P.noterTypes(p, "C1", {1: "appris", 2: "ok", 3: "revoir"});
  assert.deepEqual(P.marquesDe(p, "C1"), ["ok", "ok", "revoir", null]);
  assert.equal(nombre(p, "C1"), 2 + 1 * 1000 + 3 * 1000 ** 2);
  assert.equal(json(P.noterTypes(p, "C1", {1: "appris", 2: "ok", 3: "revoir"})), json(p));
  assert.equal(json(P.noterTypes(p, "C1", {1: "ok"})), json(p), "« Je tente » ne retire pas « appris »");
  p = P.noterTypes(p, "C1", {1: "revoir", 3: "ok"});
  assert.deepEqual(P.marquesDe(p, "C1"), ["revoir", "ok", "ok", null]);
  p = P.noterTypes(p, "C1", {1: "ok"});
  assert.deepEqual(P.marquesDe(p, "C1"), ["ok", "ok", "ok", null]);
  assert.deepEqual(P.marquesDe(p, "C2"), [null, null, null, null], "l'étoile voisine n'a rien reçu");
});

test("une demande abîmée ne note rien", () => {
  const vide = json(P.creer());
  for (const marques of [null, "ok", {}, {0: "ok"}, {5: "ok"}, {1: "toString"}, {1: true}, {1: "Rania"}]) assert.equal(json(P.noterTypes(P.creer(), "C1", marques)), vide, json(marques));
  assert.equal(json(P.noterTypes(P.creer(), "Z9", {1: "ok"})), vide);
  assert.deepEqual(P.marquesDe(P.creer(), "Z9"), [null, null, null, null]);
});

test("les dix étoiles par cœur n'ont pas de types ; les cinquante-quatre autres en ont", () => {
  assert.deepEqual([...P.TYPES.sans].sort(), [...PAR_COEUR].sort());
  assert.deepEqual(CARTE.ETOILES.filter(e => e.parCoeur).map(e => e.code).sort(), [...PAR_COEUR].sort(), "la carte dit la même chose");
  for (const code of P.CODES_GARDES) assert.equal(nombre(P.noterTypes(P.creer(), code, {1: "ok"}), code), PAR_COEUR.includes(code) ? 0 : 1, code);
});

test("noter un type ne change ni la boîte, ni la date de retour, ni le journal, ni la séance", () => {
  let p = P.gagner(P.creer(), "C1", J, {parTente: true}).parcours;
  const {types: avant, ...reste} = p;
  const {types: apres, ...memeReste} = P.noterTypes(p, "C1", {1: "revoir", 2: "appris"});
  assert.notDeepEqual(apres, avant);
  assert.equal(json(memeReste), json(reste));
  p = P.noterTypes(p, "C1", {1: "appris"});
  const garde = json(p.types);
  p = P.noterRetour(p, "C1", "attend", jour(1), 1);
  p = P.noterRetour(p, "C1", "retrouve", jour(1), 1);
  assert.equal(json(p.types), garde, "un retour raté puis retrouvé garde les marques");
});

test("l'étoile perdue perd ses marques, et une vieille copie ne les ramène pas", () => {
  let p = P.gagner(P.creer(), "C1", J, {parTente: true}).parcours;
  p = P.noterTypes(p, "C1", {1: "appris", 2: "ok"});
  p = P.noterTypes(p, "C2", {1: "ok"});
  const vieille = copie(p);
  p = P.noterRetour(p, "C1", "attend", jour(1), 1);
  p = P.noterRetour(p, "C1", "perdue", jour(1), 1);
  assert.deepEqual(P.marquesDe(p, "C1"), [null, null, null, null]);
  assert.deepEqual(P.marquesDe(p, "C2"), ["ok", null, null, null], "l'autre étoile garde les siennes");
  assert.equal(nombre(p, "C1"), 1000 ** 4, "une perte");
  for (const f of [P.fusionner(p, vieille), P.fusionner(vieille, p)]) assert.equal(json(f.types), json(p.types));
  // Perdue sans aucune marque : la perte se compte quand même.
  let q = P.gagner(P.creer(), "C3", J, {parTente: true}).parcours;
  const ailleurs = P.noterTypes(copie(q), "C3", {1: "ok"});
  q = P.noterRetour(P.noterRetour(q, "C3", "attend", jour(1), 1), "C3", "perdue", jour(1), 1);
  assert.deepEqual(P.marquesDe(P.fusionner(ailleurs, q), "C3"), [null, null, null, null]);
  // Et ce qui est réussi après la perte reste.
  p = P.noterTypes(p, "C1", {2: "appris"});
  assert.deepEqual(P.marquesDe(P.fusionner(vieille, p), "C1"), [null, "ok", null, null]);
});

test("dix-neuf pertes sont comptées, là où l'étoile s'arrête à neuf ; 999 au plus", () => {
  let p = P.creer();
  for (let i = 0; i < 19; i++) {
    p = P.gagner(p, "C1", jour(2 * i), {parTente: true}).parcours;
    p = P.noterRetour(P.noterRetour(p, "C1", "attend", jour(2 * i + 1), 1), "C1", "perdue", jour(2 * i + 1), 1);
  }
  assert.equal(nombre(p, "C1"), 19 * 1000 ** 4);
  p.types[P.RANG.C1 - 1] = 999 * 1000 ** 4 + 1;
  p = P.gagner(p, "C1", jour(50), {parTente: true}).parcours;
  p = P.noterRetour(P.noterRetour(p, "C1", "attend", jour(51), 1), "C1", "perdue", jour(51), 1);
  assert.equal(nombre(p, "C1"), 999 * 1000 ** 4);
});

test("au bout d'un compteur, la marque reste juste", () => {
  let p = P.creer();
  for (let i = 0; i < 800; i++) {
    const marque = ["ok", "revoir", "appris", "revoir"][i % 4];
    p = P.noterTypes(p, "C1", {4: marque});
    assert.equal(P.marquesDe(p, "C1")[3], marque === "revoir" ? "revoir" : "ok");
    assert.ok(nombre(p, "C1") < 1000 ** 4, "rien ne déborde sur les pertes");
  }
});

test("deux et trois copies : même résultat dans tous les sens, et la répéter ne change rien", () => {
  let graine = 7;
  const hasard = n => (graine = (graine * 48271) % 2147483647) % n;
  const marques = ["ok", "appris", "revoir"];
  const codes = ["C1", "C2", "Q3", "Q9f", "R6"];
  const vivre = (p, tours) => {
    for (let i = 0; i < tours; i++) {
      const code = codes[hasard(codes.length)];
      if (hasard(6)) p = P.noterTypes(p, code, {[1 + hasard(4)]: marques[hasard(3)]});
      else {
        p = P.gagner(p, code, J, {parTente: true}).parcours;
        p = P.noterRetour(P.noterRetour(p, code, "attend", jour(1), 1), code, "perdue", jour(1), 1);
      }
    }
    return p;
  };
  for (let essai = 0; essai < 60; essai++) {
    const base = vivre(P.creer(), 6);
    const [a, b, c] = [0, 1, 2].map(() => vivre(copie(base), hasard(12)));
    const types = p => json(p.types);
    const ab = P.fusionner(a, b);
    assert.equal(types(ab), types(P.fusionner(b, a)));
    assert.equal(types(P.fusionner(ab, b)), types(ab));
    assert.equal(types(P.fusionner(ab, ab)), types(ab));
    assert.equal(types(P.fusionner(ab, c)), types(P.fusionner(a, P.fusionner(b, c))));
    assert.equal(types(P.fusionner(ab, c)), types(P.fusionner(P.fusionner(c, a), b)));
    assert.equal(json(P.normaliser(copie(ab))), json(ab));
  }
});

test("un parcours de version 4 se relit sans marques et sans rien perdre d'autre", () => {
  let p = P.gagner(P.creer(), "C1", J, {parTente: true}).parcours;
  const v4 = {...copie(p), version: 4, types: [1, 1, 1]};
  delete v4.gestes;
  delete v4.carnet;
  const lu = P.normaliser(v4);
  assert.deepEqual(lu.types, []);
  assert.equal(json(lu.etoiles), json(p.etoiles));
  p = P.noterTypes(p, "C1", {1: "ok"});
  assert.equal(json(P.fusionner(v4, p).types), json(p.types));
  assert.equal(json(P.fusionner(p, v4).types), json(p.types));
});

test("tout effacer efface aussi les marques, même quand une vieille copie revient", () => {
  const p = P.noterTypes(P.creer(), "C1", {1: "ok"});
  assert.equal(P.estVide(p), false, "des types faits, sans étoile : ce n'est pas vide");
  const cases = new Map();
  const stockage = {getItem: c => (cases.has(c) ? cases.get(c) : null), setItem: (c, v) => cases.set(c, String(v)), removeItem: c => cases.delete(c), key: i => [...cases.keys()][i] ?? null, get length() { return cases.size; }};
  P.sauver(stockage, p);
  const vide = P.effacer(stockage);
  assert.deepEqual(vide.types, []);
  assert.deepEqual(P.fusionner(p, vide).types, []);
  assert.deepEqual(P.fusionner(vide, p).types, []);
});

test("une valeur abîmée vaut 0 à sa place ; les autres étoiles ne glissent pas", () => {
  const p = P.noterTypes(P.noterTypes(P.creer(), "C1", {1: "ok"}), "Q9f", {2: "ok"});
  for (const mauvaise of ["Rania", null, -1, 1.5, 10 ** 15, [1], {a: 1}, true]) {
    const sale = copie(p);
    sale.types[P.RANG.C1 - 1] = mauvaise;
    const lu = P.normaliser(sale);
    assert.equal(nombre(lu, "C1"), 0);
    assert.equal(nombre(lu, "Q9f"), 1000);
  }
  for (const types of [{C1: 1}, "abc", 3, null]) assert.deepEqual(P.normaliser({...copie(p), types}).types, []);
  const long = {...copie(p), types: Array(200).fill(1)};
  long.types[P.RANG.R1 - 1] = 5;
  assert.ok(P.normaliser(long).types.length <= P.CODES_GARDES.length);
  assert.equal(nombre(P.normaliser(long), "R1"), 0, "une étoile par cœur reste à 0");
});

test("le pire cas : chaque nombre à sa plus grande largeur, un entier que JavaScript garde exact", () => {
  assert.ok(Number.isSafeInteger(P.TYPES.max));
  const pire = JSON.parse(readFileSync(new URL("../_serveur/tests/parcours-pire-defi-conversions.json", import.meta.url), "utf8"));
  assert.equal(pire.types.filter(n => n === P.TYPES.max).length, P.CODES_GARDES.length - PAR_COEUR.length);
});

test("la page « Ce qui est enregistré » le dit", () => {
  assert.match(readFileSync(new URL("../_serveur/public/infos.php", import.meta.url), "utf8"), /les types de questions réussis ou à revoir dans « J’apprends »/);
});
