// Lot « quatre aides guidées » (23/12/2026 ; planches v1 à v3 relues par
// Gwenaël) : ces calculs demandaient la réponse d'un coup « Avec le
// schéma » ; ils se jouent une étape après l'autre.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const tirage = cle => {
  const vus = new Map();
  for (let g = 1; g <= 60; g += 1) {
    const s = CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25});
    [...s, ...(s.reserve || [])].forEach(c => vus.set(c.texte, c));
  }
  return [...vus.values()];
};
const texteDe = image => espaces(AIDES.dessinerImage(image)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");
const etapesDe = c => CORE.dessinAEtapesDe(c);
const questions = e => e.etapes.map(x => [espaces(x.texte), x.reponse]);

test("C5-1 : la somme des facteurs, puis le produit ; le calcul en entier, l'accolade sous le produit", () => {
  const calculs = tirage("C5-1");
  assert.ok(calculs.length > 80);
  calculs.forEach(c => {
    const e = etapesDe(c);
    const {k, total} = c.donnees;
    assert.equal(e.etapes.length, 2, c.texte);
    assert.equal(e.etapes[0].reponse, total);
    assert.equal(e.etapes[1].reponse, k * total);
    assert.equal(e.etapes[1].reponse, c.reponse);
    assert.equal(e.suite[0].gauche, c.texte.replace(/ = .*$/, ""));
    assert.equal(e.suite[0].sous, true);
    // (Un seul « ? » dans le dessin, celui de la question en cours.)
    assert.equal((texteDe(e.dessins[0]).match(/\?/g) || []).length, 1, c.texte);
    assert.equal((texteDe(e.dessins[1]).match(/\?/g) || []).length, 1, c.texte);
    assert.ok(texteDe(e.dessins[2]).includes(`= ${espaces(CORE.formaterNombre(c.reponse))}`), c.texte);
  });
  const c = calculs.find(x => x.forme === "f-droite");
  assert.match(espaces(etapesDe(c).etapes[0].texte), /= □ × \d+$/);
});

test("P2-1 : 75 %, une part puis trois parts ; 50, 25, 20 et 10 % ne changent pas", () => {
  const calculs = tirage("P2-1");
  const trois = calculs.filter(c => c.p2.a === 75);
  assert.ok(trois.length > 5);
  trois.forEach(c => {
    const e = etapesDe(c);
    const {N, p} = c.p2;
    assert.deepEqual(questions(e), [[`25 % de ${N} = ${N} ÷ 4 = □`, p], [`75 % de ${N} = 3 × ${p} = □`, 3 * p]]);
    assert.equal((AIDES.dessinerImage(e.dessins[0]).match(/dc-miroir/g) || []).length, 4, "la part s'écrit dans les quatre");
    assert.ok(texteDe(e.dessins[1]).includes(`75 % de ${N} = |?`), texteDe(e.dessins[1]));
  });
  calculs.filter(c => c.p2.a !== 75).forEach(c => assert.ok(!(etapesDe(c) && etapesDe(c).suite), c.texte));
  // (« 1 % d'un nombre » : 100 parts ne porteraient pas leur nombre — sa barre de 100 cases reste.)
  tirage("P2-2").forEach(c => assert.ok(!(etapesDe(c) && etapesDe(c).suite), c.texte));
});

test("les produits de relatifs : toucher, compter, le signe, calculer ; pas de numéro avant le compte", () => {
  let vus = 0;
  ["R5-1", "R5-3", "R6-1"].forEach(cle => tirage(cle).forEach(c => {
    const e = etapesDe(c);
    const facteurs = c.donnees.facteurs;
    const guide = Boolean(e && e.sansSigne && facteurs);
    if (!guide) {
      // (Les paquets de jetons et les sommes gardent leur dessin ; les
      // quotients : le test d'après.)
      if (cle === "R5-3") assert.fail(c.texte);
      return;
    }
    vus += 1;
    const n = facteurs.filter(x => x < 0).length;
    assert.equal(e.etapes[0].geste.total, n);
    assert.equal(e.etapes[1].reponse, n);
    assert.equal(e.etapes[2].reponse, c.reponse);
    assert.equal(e.etapes[2].signeDevant, c.reponse < 0, c.texte);
    assert.equal(/= −□$/.test(espaces(e.etapes[2].texte)), c.reponse < 0);
    assert.ok(espaces(e.etapes[2].question).includes(n % 2 ? "impair : le produit est négatif" : "pair : le produit est positif"));
    const debut = AIDES.dessinerImage(e.dessins[0]);
    assert.equal((debut.match(/data-geste="/g) || []).length, n);
    assert.equal((debut.match(/data-geste-faux="/g) || []).length, facteurs.length - n);
    assert.ok(!debut.includes("#c62828"), "rien n'est montré avant le geste");
    [0, 1].forEach(k => assert.ok(!/[①②③④⑤]|négatif|pair/.test(AIDES.dessinerImage(e.dessins[k])), `${c.texte}, étape ${k + 1}`));
  }));
  assert.ok(vus > 100);
});

test("les divisions de relatifs et le facteur manquant : le même chemin, un seul « ? »", () => {
  const vus = new Set();
  ["R5-2", "R6-1"].forEach(cle => tirage(cle).filter(c => c.donnees && c.donnees.connu !== undefined).forEach(c => {
    const e = etapesDe(c);
    assert.ok(e && e.sansSigne, c.texte);
    const {quotient, produit, connu} = c.donnees;
    const n = [produit, connu].filter(x => x < 0).length;
    vus.add(`${Boolean(quotient)} ${n}`);
    assert.equal(e.etapes[0].geste.total, n);
    assert.equal(e.etapes[1].reponse, n);
    assert.equal(e.etapes[2].reponse, c.reponse);
    assert.equal(c.reponse < 0, n % 2 === 1, c.texte);
    assert.equal(e.etapes[2].signeDevant, c.reponse < 0);
    assert.equal(e.etapes[2].texte.includes("−□"), c.reponse < 0, e.etapes[2].texte);
    assert.ok(!/[×÷] −□/.test(espaces(e.etapes[2].texte)), `pas deux signes de suite : ${e.etapes[2].texte}`);
    const debut = AIDES.dessinerImage(e.dessins[0]);
    assert.equal((debut.match(/data-geste="/g) || []).length, n);
    assert.ok(!debut.includes("#c62828"), "rien n'est montré avant le geste");
    e.dessins.slice(0, 3).forEach((d, k) => {
      const points = AIDES.dessinerImage(d).match(/>[^<]*\?</g) || [];
      assert.ok(points.length <= 1, `${c.texte}, étape ${k + 1} : ${points.length} « ? »`);
    });
    const fin = AIDES.dessinerImage(e.corrige).replace(/<[^>]+>/g, "");
    assert.ok(!fin.includes("?") && !fin.includes("distance à zéro"), fin);
  }));
  assert.deepEqual([...vus].sort(), ["false 1", "false 2", "true 1", "true 2"]);
});

test("D14-2 : un produit de deux décimaux prend l'aide en ligne de D12-1", () => {
  const calculs = tirage("D14-2").filter(c => c.origine && c.origine.module === "D12");
  assert.ok(calculs.length > 5);
  calculs.forEach(c => {
    const e = etapesDe(c);
    assert.equal(e.dessins[0].outil, "decimaux-en-ligne", c.texte);
    assert.equal(e.etapes.length, 2);
    assert.equal(e.etapes[1].reponse, c.reponse);
    assert.equal(e.tape, true);
  });
});
