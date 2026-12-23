// Lot « calculs lourds » de Défi calcul (19/12/2026) — le rapport Codex du
// 14/12 (« quels calculs alléger sur téléphone ? »), sur trois étoiles ; la
// seconde (« Retrouver la valeur de départ », « Deux évolutions »,
// « Multiplier des racines ») était déjà réglée par le lot « la seconde
// complète ».
//  1. 3e « Développer deux parenthèses », sorte « un nombre devant 𝑥 » : les
//     nombres seuls de 1 à 5, au moins un produit croisé sous 10 (plus de
//     « (4𝑥 − 9)(3𝑥 − 8) », −32 − 27) ; un moins et deux moins restent.
//  2. 3e « Partager selon un ratio » : plus de 10 parts en tout, une part
//     vaut 10 au plus (plus de « 196 partagé en 3 : 6 : 5 », 196 ÷ 14).
//  3. 4e « Deux opérations sur les fractions » : le + ou le − ne demande pas
//     un dénominateur commun au-delà de 12 ; avant une division, la
//     parenthèse a le même dénominateur, un 1, ou l'un multiple de l'autre
//     (plus de « (1/6 + 1/4) ÷ 7/8 ») et la somme sur le dénominateur commun
//     a un numérateur de 9 au plus (relecture Codex du 19/12 : plus de
//     « (1/6 + 3/2) ÷ 7/2 »).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");

const TIRAGES = 600;
const chaque = (cle, faire) => {
  for (let g = 1; g <= TIRAGES; g += 1) CORE.genererTentative(cle, {graine: g * 13 + 1, essai: g % 4, base: g * 31 + 7}).forEach(c => faire(c, g));
};
const pgcd = (a, b) => (b ? pgcd(b, a % b) : Math.abs(a));

test("Développer deux parenthèses : un nombre devant 𝑥, les nombres seuls de 1 à 5, un produit croisé sous 10", () => {
  const signes = new Set();
  let coef = 0;
  chaque("L2-7", c => {
    if (c.forme !== "dv-coef") return;
    coef += 1;
    const m = c.texte.replace(/[𝑎𝑦𝑛]/gu, "𝑥").match(/^\((\d)𝑥 − (\d)\)\((\d)𝑥 ([−+]) (\d)\)/);
    assert.ok(m, c.texte);
    const [p, a, q, b] = [+m[1], +m[2], +m[3], +m[5]];
    assert.ok(a <= 5 && b <= 5, c.texte);
    assert.ok(Math.min(p * b, q * a) < 10, c.texte);
    assert.ok(Math.abs(c.reponse[2]) <= 25 && Math.abs(c.reponse[1]) <= 29, c.texte);
    signes.add(m[4]);
  });
  assert.ok(coef >= TIRAGES, `${coef} calculs « un nombre devant 𝑥 »`);
  assert.deepEqual([...signes].sort(), ["+", "−"], "un moins et deux moins, les deux");
});

test("Partager selon un ratio : plus de 10 parts, une part vaut 10 au plus", () => {
  const vus = new Set();
  chaque("P5-1", c => {
    vus.add(c.forme);
    if (c.forme === "ra-part") return;
    const somme = c.px.parts.reduce((s, p) => s + p, 0);
    if (somme > 10) assert.ok(c.px.u <= 10, c.texte);
  });
  assert.deepEqual([...vus].sort(), ["ra-deux", "ra-part", "ra-trois"]);
});

test("Deux opérations sur les fractions : dénominateur commun 12 au plus, parenthèse simple avant une division", () => {
  const evaluer = n => {
    if (Array.isArray(n)) return n;
    const [a, b] = [evaluer(n.g), evaluer(n.d)];
    const r = {"+": [a[0] * b[1] + b[0] * a[1], a[1] * b[1]], "−": [a[0] * b[1] - b[0] * a[1], a[1] * b[1]], "×": [a[0] * b[0], a[1] * b[1]], "÷": [a[0] * b[1], a[1] * b[0]]}[n.op];
    const d = pgcd(r[0], r[1]) * Math.sign(r[1]);
    return [r[0] / d, r[1] / d];
  };
  const somme = n => (Array.isArray(n) ? null : n.op === "+" || n.op === "−" ? n : somme(n.g) || somme(n.d));
  const formes = new Set();
  chaque("F15-1", c => {
    formes.add(c.forme);
    const s = somme(c.fq.arbre);
    const [da, db] = [evaluer(s.g)[1], evaluer(s.d)[1]];
    const simple = da === db || da === 1 || db === 1 || da % db === 0 || db % da === 0;
    if (c.forme === "fo-par-quot") {
      assert.ok(simple, c.texte);
      // (Relecture Codex du 19/12 : la somme sur le dénominateur commun, avant simplification, a un numérateur de 9 au plus.)
      const [a, b] = [evaluer(s.g), evaluer(s.d)];
      const d = da / pgcd(da, db) * db;
      assert.ok(Math.abs(a[0] * d / da + (s.op === "−" ? -1 : 1) * b[0] * d / db) <= 9, c.texte);
    }
    else assert.ok(simple || da / pgcd(da, db) * db <= 12, c.texte);
  });
  assert.deepEqual([...formes].sort(), ["fo-par-fois", "fo-par-quot", "fo-prod", "fo-quot"]);
});
