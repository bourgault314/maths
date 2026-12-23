// Défi calcul, lot « séries gardées » (23/12/2026) : le tirage d'une série
// choisie, pris dans la page elle-même — jamais deux fois le même calcul.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const EVAL = require("../outils/calcul_mental/defi_calcul_evaluation.js");
const page = fs.readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const source = /function tirerLaSerie\([\s\S]*?\n {6}\}\n/.exec(page)[0];
const tirer = new Function("EVAL", "CORE", `${source}; return tirerLaSerie;`)(EVAL, CORE);
const ETOILES = EVAL.etoilesDeLaCarte(CORE.carte());

test("une série choisie ne pose pas deux fois le même calcul", () => {
  const cles = new Set(["R1-1", "R2-1", "R3-1", "C2-2", "L2-1", "E1-1"]);
  const etoiles = ETOILES.filter(x => cles.has(x.cle));
  assert.equal(etoiles.length, 6);
  for (let graine = 1; graine <= 60; graine += 1) {
    const textes = tirer(etoiles, graine, 30).map(x => x.calcul.texte);
    assert.equal(textes.length, 30);
    assert.equal(new Set(textes).size, 30, `graine ${graine}`);
  }
});

test("une étoile qui a peu de calculs donne quand même la série entière", () => {
  for (const x of ETOILES.filter((_, i) => i % 12 === 0)) assert.equal(tirer([x], 7, 30).length, 30, x.cle);
});

test("la même graine redonne la même série", () => {
  const etoiles = ETOILES.slice(0, 5);
  const textes = () => tirer(etoiles, 99, 20).map(x => x.calcul.texte);
  assert.deepEqual(textes(), textes());
});
