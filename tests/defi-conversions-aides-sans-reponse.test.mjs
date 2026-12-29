// Défi conversions : dans « Les relations des bases » (P1), la relation EST la
// réponse (29/12/2026). Le dessin d'aide et la deuxième aide ne l'écrivent
// plus : l'élève la lit sur la règle, ou compte dix fois 100.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
globalThis.MATHSGO_CONVERSIONS_CARTE = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");

test("P1 : aucune aide n'écrit la relation demandée", () => {
  let objets = 0;
  for (let graine = 1; graine <= 200; graine += 1) {
    G.tente("P1", {graine}).filter(q => q.outil === "objet").forEach(q => {
      if (q.objet.type === "objets") { assert.equal(q.objet.muet, true, q.texte); objets += 1; }
      q.image.forEach(t => assert.doesNotMatch(t, /= mille|: mille/, `${q.texte} : ${t}`));
    });
  }
  assert.ok(objets > 100, `${objets} dessins`);
});

test("C1 et C2 gardent le nombre : la relation y est donnée", () => {
  ["C1", "C2"].forEach(code => {
    for (let graine = 1; graine <= 30; graine += 1) {
      G.tente(code, {graine}).filter(q => q.objet).forEach(q => assert.ok(!q.objet.muet, q.texte));
    }
  });
});
