// « J'apprends » par types : la pile de cartes des étoiles par cœur (oui de
// Gwenaël, 23/12/2026).
import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";
const TYPES = createRequire(import.meta.url)("../outils/calcul_mental/defi_calcul_types.js");

const alea = graine => () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
const debut = (cas, graine = 7) => TYPES.commencer({aides: 1, cas, seul: true, parCoeur: true, cartes: true, hasard: alea(graine)});
const lettres = n => Array.from({length: n}, (_, i) => `c${i}`);
// Joue la pile ; `sait(carte, fois)` dit s'il répond juste.
function jouer(etat, sait, max = 200) {
  const vues = [], fois = {};
  for (let i = 0, dernier = null; i < max; i += 1) {
    const cas = TYPES.prochainCas(etat, dernier);
    fois[cas] = (fois[cas] || 0) + 1;
    vues.push(cas);
    const suite = TYPES.repondre(etat, {juste: sait(cas, fois[cas]), cas});
    dernier = cas;
    if (suite === "fini" || suite === "arret") return {vues, suite, fois};
    if (suite === "aide") {
      // Le même calcul, avec l'aide.
      etat.ici = 0;
      assert.equal(TYPES.repondre(etat, {juste: true, cas, reprise: true}), "suivant");
      assert.equal(TYPES.estSeul(etat), true);
    }
  }
  assert.fail("la pile ne finit pas");
}

test("tout su : chaque carte passe une fois, dans le désordre", () => {
  for (let n = 5; n <= 12; n += 1) {
    const {vues, suite} = jouer(debut(lettres(n)), () => true);
    assert.equal(suite, "fini");
    assert.equal(vues.length, n);
    assert.deepEqual([...vues].sort(), lettres(n).sort());
  }
  const ordres = new Set(Array.from({length: 20}, (_, g) => jouer(debut(lettres(8), g + 1), () => true).vues.join()));
  assert.ok(ordres.size > 15);
});

test("une carte ratée revient après trois autres, même la dernière", () => {
  for (let n = 5; n <= 12; n += 1) for (let ratee = 0; ratee < n; ratee += 1) {
    let rang = -1;
    const {vues, suite, fois} = jouer(debut(lettres(n)), (cas, f) => { rang += 1; return !(rang === ratee && f === 1); });
    assert.equal(suite, "fini");
    const carte = vues[ratee];
    assert.equal(fois[carte], 2);
    assert.equal(vues.lastIndexOf(carte) - ratee, 4, `${n} cartes, ratée en ${ratee}`);
  }
});

test("quatre faux sur la même carte : à revoir ; des faux répartis : non", () => {
  assert.equal(jouer(debut(lettres(8)), cas => cas !== "c3").suite, "arret");
  assert.equal(jouer(debut(lettres(8)), (cas, f) => f > 3).suite, "fini");
});

test("juste après avoir regardé une aide : la carte repasse", () => {
  const etat = debut(lettres(6)), cas = TYPES.prochainCas(etat);
  assert.equal(TYPES.repondre(etat, {juste: true, cas, aideVue: true}), "suivant");
  assert.equal(TYPES.resteEnPile(etat), 6);
  assert.equal(etat.pile.indexOf(cas), 3);
});

test("le compte des cartes ne remonte pas quand des cartes sues attendent", () => {
  const etat = debut(lettres(5));
  for (let i = 0; i < 4; i += 1) TYPES.repondre(etat, {juste: true, cas: TYPES.prochainCas(etat)});
  assert.equal(TYPES.resteEnPile(etat), 1);
  TYPES.repondre(etat, {juste: false, cas: TYPES.prochainCas(etat)});
  assert.equal(TYPES.resteEnPile(etat), 1);
  assert.equal(etat.pile.length, 4);
});

test("sans pile, rien ne change", () => {
  const etat = TYPES.commencer({aides: 1, cas: ["a", "b"], seul: true});
  assert.equal(etat.pile, null);
  assert.equal(TYPES.repondre(etat, {juste: true, cas: "a"}), "suivant");
  assert.equal(TYPES.repondre(etat, {juste: true, cas: "b"}), "fini");
});

const CORE = createRequire(import.meta.url)("../outils/calcul_mental/defi_calcul_core.js");
const reserveDe = (cle, graine) => Object.fromEntries(CORE.casDApprendre(cle, {graine}).map(c => [c.cle, c.calculs]));

test("les étoiles par cœur ont une carte par fait, de 5 à 12", () => {
  const cles = CORE.carte().ordre.filter(cle => CORE.niveauDe(cle).niveau.type === "F");
  assert.equal(cles.length, 41) /* (version 35 : M1-14, H1-1 et H1-8 ; 38 avant) */;
  cles.forEach(cle => {
    // (« Sommes jusqu'à 7 », « jusqu'à 9 » : une pile par type, la somme puis les trous.)
    const pile = ["A1-4", "A1-5"].includes(cle) ? TYPES.typesDe(cle).length : 1;
    const n = Object.keys(TYPES.cartesDe(cle, reserveDe(cle, 3))).length / pile;
    assert.ok(n >= (cle === "M1-14" ? 4 : 5) && n <= 12, `${cle} : ${n}`);
  });
});

test("les tables dans l'autre sens : 8 cartes, 8 faits différents ; nombre manquant au CE1, ÷ au CE2", () => {
  for (const cle of ["M4-1", "M4-2", "M4-10"]) for (let g = 1; g <= 60; g += 1) {
    const cartes = Object.values(TYPES.cartesDe(cle, reserveDe(cle, g), alea(g)));
    assert.equal(cartes.length, 8);
    const faits = cartes.map(calculs => {
      const f = new Set(calculs.map(c => [...c.texte.match(/\d+/g).map(Number), c.reponse].sort((a, b) => a - b).join(" ")));
      assert.equal(f.size, 1);
      return [...f][0];
    });
    assert.equal(new Set(faits).size, 8);
    assert.equal(cartes.filter(calculs => calculs[0].texte.includes("÷")).length, cle === "M4-10" ? 8 : 0);
  }
});

test("les paires : assez de choix, jamais deux étiquettes de même valeur", () => {
  const valeur = t => { const s = t.replace(/\s/g, "").replace(",", "."); return s.endsWith("%") ? parseFloat(s) / 100 : s.includes("/") ? s.split("/")[0] / s.split("/")[1] : Number(s); };
  for (const cle of ["F1-2", "F1-3", "P1-4"]) for (let g = 1; g <= 20; g += 1) {
    const paires = TYPES.pairesDe(cle, Object.values(reserveDe(cle, g)).flat());
    assert.ok(paires.length >= 5, cle);
    paires.forEach(([a, b]) => { assert.ok(Math.abs(valeur(a) - valeur(b)) < 1e-9, `${a} ${b}`); assert.doesNotMatch(a + b, / (?!%)/); });
    assert.equal(new Set(paires.map(p => valeur(p[0]).toFixed(6))).size, paires.length);
  }
  assert.deepEqual(TYPES.pairesDe("M4-7", Object.values(reserveDe("M4-7", 1)).flat()), []);
});
