// Lot « aides concrètes » de Défi calcul (23/12/2026), demandé par Gwenaël :
// « avant l'abstrait, passer par le concret » ; les jetons s'échangent, 10
// contre 1 et 1 contre 10 ; un « ? » simple, sans case.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const tirer = cle => {
  const niveau = CORE.niveauDe(cle).niveau, vus = new Map();
  for (let g = 1; g <= 10; g += 1) niveau.composer(CORE.mulberry32(g), 30, []).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
};

test("les jetons, à côté du boulier : le bon départ, le bon nombre de gestes, jamais la réponse avant la fin", () => {
  ["A4-2", "A5-1", "A6-1", "A10-2"].forEach(cle => {
    const avec = tirer(cle).map(c => [c, CORE.manipulationsDe(c).find(o => o.outil === "jetons")]).filter(([, o]) => o);
    assert.ok(avec.length > 3, `${cle} : ${avec.length}`);
    avec.forEach(([c, o]) => {
      const change = o.pas.reduce((s, p) => s + p.chiffre * 10 ** p.rang, 0) * o.signe;
      assert.equal(o.depart + change, c.reponse, c.texte);
      assert.ok(o.colonnes.length >= 2 && !o.consigne.includes(` ${c.reponse} `), c.texte);
    });
  });
});

test("le « ? » d'un calcul écrit dans le dessin n'a pas de case autour", () => {
  const svg = AIDES.dessinerImage({outil: "partage", n: 72, d: 3, morceaux: [60, 12], masque: true});
  const points = [...svg.matchAll(/<rect ([^>]*)\/><text[^>]*>\?<\/text>/g)].filter(m => /stroke="(?!none)/.test(m[1]));
  assert.ok(/\?/.test(svg));
  assert.equal(points.length, 0, points.map(m => m[0]).join("\n"));
});
