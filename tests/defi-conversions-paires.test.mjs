// Le jeu de paires des repères (08/12/2026) : dans « J'apprends » seulement,
// de 6 à 8 paires d'une même grandeur (deux parties pour « Mes premiers
// repères », choix de Gwenaël du 08/12 ; 5 pour les volumes, il n'y en a
// pas plus). Rien n'est enregistré, rien ne compte pour l'étoile.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
const require = createRequire(import.meta.url);
const G = require("../outils/conversions/conversions_generateurs.js");
const CARTE = require("../outils/conversions/conversions_carte.js");

const ATTENDU = {R1: [5, 6], R3: [8], R4: [8], R5: [8], R8: [6], R10: [5]};

test("les étoiles de repères ont leur jeu, les autres non", () => {
  for (const code of ["R2", "R6", "R7", "R9", "P1", "C1", "D3", "Q2"]) assert.equal(G.partiesPaires(code), null, code);
  for (const [code, ns] of Object.entries(ATTENDU)) assert.equal(G.partiesPaires(code).length, ns.length, code);
});

test("chaque partie : n paires, une grandeur (sauf R1 partie 2), deux cartes par repère, chaque objet a sa mesure", () => {
  for (const [code, ns] of Object.entries(ATTENDU)) {
    ns.forEach((n, k) => {
      for (let graine = 0; graine < 200; graine += 1) {
        const p = G.partiePaires(code, k, graine);
        assert.equal(p.n, n, `${code} ${k}`);
        assert.equal(p.cartes.length, 2 * n);
        const objets = p.cartes.filter(c => c.sorte === "objet");
        const mesures = p.cartes.filter(c => c.sorte === "mesure");
        assert.equal(objets.length, n);
        assert.equal(new Set(objets.map(c => c.repere)).size, n);
        const grandeurs = new Set(objets.map(c => CARTE.repere(c.repere).grandeur));
        if (!(code === "R1" && k === 1)) assert.equal(grandeurs.size, 1, `${code} ${k} une grandeur`);
        // Toutes les paires se trouvent : un couplage parfait objet ↔ mesure.
        const reste = mesures.map(c => c.texte);
        objets.forEach(o => {
          const i = reste.indexOf(o.mesure);
          assert.ok(i >= 0, `${code} ${o.repere} a sa mesure`);
          reste.splice(i, 1);
        });
        objets.forEach(o => assert.ok(p.phrases[o.repere].includes(o.mesure), `${code} ${o.repere} phrase`));
      }
    });
  }
});

test("vontEnsemble : un objet et sa mesure, jamais deux objets ni deux mesures", () => {
  const p = G.partiePaires("R4", 0, 7);
  const o = p.cartes.find(c => c.sorte === "objet");
  const m = p.cartes.find(c => c.sorte === "mesure" && c.texte === o.mesure);
  assert.ok(G.vontEnsemble(o, m) && G.vontEnsemble(m, o));
  assert.ok(!G.vontEnsemble(o, o));
  assert.ok(!G.vontEnsemble(m, Object.assign({}, m)));
});

test("même graine, même partie ; graines différentes, parties différentes", () => {
  assert.deepEqual(G.partiePaires("R3", 0, 42), G.partiePaires("R3", 0, 42));
  const vues = new Set();
  for (let g = 0; g < 30; g += 1) vues.add(G.partiePaires("R3", 0, g).cartes.map(c => c.texte).join("|"));
  assert.ok(vues.size > 20);
});

test("le jeu n'est que dans J'apprends : Je tente ne l'appelle pas, rien n'est enregistré", () => {
  const html = readFileSync(new URL("../outils/conversions/defi_conversions.html", import.meta.url), "utf8");
  const debut = html.indexOf("function jeuPaires(");
  assert.ok(debut > 0);
  const corps = html.slice(debut, html.indexOf("\n    function aRetenir(", debut));
  assert.ok(!/noterSeance|sauver|P\.\w+\(|localStorage|etat\.parcours/.test(corps), "rien d'enregistré");
  const appels = [...html.matchAll(/jeuPaires\(/g)].map(m => m.index);
  const montre = html.indexOf("function lignesListe(");
  const finMontre = html.indexOf("\n    function ", montre + 30);
  appels.filter(i => i < debut || i > debut + corps.length).forEach(i => assert.ok(i > montre && i < finMontre, "appelé depuis la liste de J'apprends seulement"));
});
