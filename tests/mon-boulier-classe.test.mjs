// « Mon boulier en classe » : fiches du nombre du jour et questions pour l'ardoise, sans écran.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const C = require("../outils/bouliers/rekenrek/mon_boulier/classe.js");
const partout = M.CLASSES.flatMap(({ paliers }, classe) => paliers.map((palier) => ({ classe, palier })));

// « 25 − 12 + 6 » ou « 4 × 7 », calculé de gauche à droite.
function calculer(texte) {
  let total = 0;
  let signe = "+";
  for (const x of texte.split(" ")) {
    if ("+−×".includes(x)) signe = x;
    else if (signe === "×") total *= Number(x);
    else total += signe === "+" ? Number(x) : -Number(x);
  }
  return total;
}

test("une fiche n'a jamais de case vide ni deux fois la même, quel que soit le nombre", () => {
  for (const ici of partout) {
    for (const [nom, cases] of C.fiches(ici.classe, ici.palier)) {
      for (const n of C.nombres(ici.palier)) {
        const prises = C.casesPour(cases, { ...ici, n });
        assert.equal(new Set(prises).size, cases.length, `${nom} ${n}`);
        for (const g of prises) assert.ok(C.CASES[g].va({ ...ici, n }), `${nom} ${n} ${g}`);
      }
    }
  }
});

test("au hasard : un nombre qui va avec les quatre cases, jamais deux fois de suite le même", () => {
  for (const ici of partout) {
    for (const [nom, cases] of C.fiches(ici.classe, ici.palier)) {
      let dernier = 0;
      for (let i = 0; i < 40; i += 1) {
        const n = C.nombreAuHasard(cases, ici, dernier);
        assert.notEqual(n, dernier);
        assert.deepEqual(C.casesPour(cases, { ...ici, n }), cases, `${nom} ${n}`);
        dernier = n;
      }
    }
  }
});

test("les décompositions et les écritures font bien le nombre", () => {
  for (let n = 3; n <= 100; n += 1) {
    assert.ok(C.coupes(n).length, String(n));
    for (const [a, b] of C.coupes(n)) assert.ok(a > 0 && b > 0 && a + b === n);
    if (n > 10) for (const e of C.ecritures(n)) assert.equal(calculer(e), n, e);
  }
});

test("toutes les activités de l'appli de l'élève sont là, sauf « Je trouve le nombre », réuni avec « J'écris »", () => {
  const ordre = (l) => [...l].sort((a, b) => a - b);
  for (const { classe, palier } of partout) {
    const eleve = Object.keys(M.MENUS).flatMap((m) => M.activites(palier, m, classe)).filter((a) => a !== M.ECRIRE && !(a === M.CACHEES && palier === 5));
    assert.deepEqual(ordre(C.questionsPour(classe, palier).map((q) => q.activite)), ordre(eleve));
  }
});

test("chaque façon donne le bon nombre de questions, et le calcul d'un problème tombe juste", () => {
  for (const { classe, palier } of partout) {
    for (const q of C.questionsPour(classe, palier)) {
      const facons = q.facons(classe, palier, q.activite);
      assert.ok(facons.some(([p]) => p === C.faconDepart(facons)), q.id);
      for (const [facon] of facons) {
        const liste = C.tirer({ classe, palier, id: q.id, facon, combien: 10 });
        assert.equal(liste.length, q.id === "compter" ? 1 : 10);
        for (const s of q.id === "problemes" ? liste : []) {
          const calcul = C.calculDuProbleme(s);
          assert.ok(calcul.includes(`[${s.attendu}]`), calcul);
          if (classe === 0) assert.doesNotMatch(calcul, /[+−×=]/);
          else {
            const [gauche, droite] = calcul.replaceAll("[", "").replaceAll("]", "").split(" = ");
            assert.equal(calculer(gauche), Number(droite), calcul);
          }
        }
      }
    }
  }
});
