// Défi conversions — « l'outil une fois par sorte » (05/12/2026, choix de
// Gwenaël). Dans « À toi », l'aide suit la SORTE de question :
//   - G.lecon(code) : les questions de l'étoile rangées par sorte ;
//   - P.suivreLecon(reponses, sortes) : l'aide et la sorte de la question
//     suivante, et quand la leçon est réussie.
// Avant : l'outil pour les 2 premières réponses justes, l'image pour les 2
// suivantes, quelle que soit la sorte — dans 50 étoiles sur 59, une sorte au
// moins n'avait jamais ni outil ni image (69 sortes sur 183).
//   node --test tests/defi-conversions-aide-par-sorte.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const C = require("../outils/conversions/conversions_carte.js");
const G = require("../outils/conversions/conversions_generateurs.js");
const P = require("../outils/conversions/defi_conversions_parcours.js");

// (24/12/2026 : le cas rare d'une autre étape, « A1.grand » dans A2, a sa
// place dans la leçon : il tombe à « Je tente ».)
const sortesApprises = e => [...new Set([...e.sortes.flat(), ...e.rares, ...e.hors])]
  .filter(id => id.includes(".") || G.sortes(e.etape, {toutes: true}).some(s => s.id === id && (!s.fait || !e.parCoeur)));
// Un élève qui répond tout juste : la suite des questions posées.
function toutJuste(sortes) {
  const reponses = [];
  const suite = [];
  let s = P.suivreLecon(reponses, sortes);
  while (!s.fini) {
    suite.push([s.outil, s.sorte]);
    reponses.push({juste: true, outil: s.outil, sorte: s.sorte});
    s = P.suivreLecon(reponses, sortes);
  }
  return {suite, fin: s};
}

test("la leçon de chaque étoile : toutes ses sortes, trois questions au moins pour chacune", () => {
  C.ETOILES.forEach(e => {
    [3, 77, 20261205].forEach(graine => {
      const l = G.lecon(e.code, {graine});
      assert.deepEqual(l.sortes.slice().sort(), sortesApprises(e).sort(), `${e.code} : toutes les sortes de l'étoile`);
      l.sortes.forEach(id => {
        const q = l.questions.filter(x => x.sorteLecon === id);
        // (Une question de cours n'a parfois que deux formes : « Un carré de
        // 1 km de côté a une aire de… », ou 1 mm.)
        const cours = G.sortes(e.etape, {toutes: true}).some(x => x.id === id && x.fait);
        assert.ok(q.length >= (cours ? 2 : 3), `${e.code}, ${id} : ${q.length} questions`);
        assert.ok(q.every(x => G.sorte(x).id === id.split(".").pop()), `${e.code}, ${id} : la bonne sorte`);
        assert.equal(new Set(q.map(x => x.cleBase || x.cle)).size, q.length, `${e.code}, ${id} : pas de doublon`);
      });
      assert.ok(l.questions.every(x => x.etoile === e.code), `${e.code} : les questions portent l'étoile`);
    });
  });
});

test("tout juste : chaque sorte a son outil, puis passe sans aide ; 9 à 12 questions", () => {
  const longueurs = {};
  C.ETOILES.forEach(e => {
    const {sortes} = G.lecon(e.code, {graine: 3});
    const {suite, fin} = toutJuste(sortes);
    assert.ok(fin.reussi, `${e.code} : réussie`);
    sortes.forEach(id => {
      assert.ok(suite.some(([o, s]) => o === "outil" && s === id), `${e.code}, ${id} : une question avec l'outil`);
      assert.ok(suite.some(([o, s]) => o === "aucun" && s === id), `${e.code}, ${id} : une question sans aide`);
    });
    const aidees = suite.filter(([o]) => o !== "aucun").length;
    assert.equal(aidees, Math.max(4, sortes.length), `${e.code} : les questions aidées`);
    assert.equal(suite.length - aidees, Math.max(5, sortes.length), `${e.code} : les questions sans aide`);
    assert.ok(suite.length >= 9 && suite.length <= 12, `${e.code} : ${suite.length} questions`);
    longueurs[suite.length] = (longueurs[suite.length] || 0) + 1;
  });
  // (07/12/2026 : D6 a six sortes, 12 questions.)
  assert.deepEqual(longueurs, {9: 58, 10: 4, 12: 2});
});

test("deux sortes : comme avant (outil, outil, image, image, puis 5 sans aide)", () => {
  const {suite} = toutJuste(["a", "b"]);
  assert.deepEqual(suite.map(([o]) => o), ["outil", "outil", "image", "image", "aucun", "aucun", "aucun", "aucun", "aucun"]);
  assert.deepEqual(suite.slice(0, 4).map(([, s]) => s), ["a", "b", "b", "a"]);
  assert.deepEqual(toutJuste(["a"]).suite.map(([o]) => o), ["outil", "outil", "image", "image", "aucun", "aucun", "aucun", "aucun", "aucun"]);
});

test("une erreur : l'aide revient sur la même sorte", () => {
  const ids = ["a", "b", "c"];
  const reponses = [];
  const jouer = (juste, jnsp = false) => {
    const s = P.suivreLecon(reponses, ids);
    reponses.push({juste, jnsp, outil: s.outil, sorte: s.sorte});
    return `${s.outil}:${s.sorte}`;
  };
  // Le début : une erreur avec l'outil garde l'outil et la sorte.
  assert.deepEqual([jouer(true), jouer(false), jouer(true), jouer(true)], ["outil:a", "outil:b", "outil:b", "outil:c"]);
  assert.equal(jouer(true), "image:c");
  // Sans aide : une erreur ramène l'image, sur la même sorte ; puis la même sorte sans aide.
  assert.deepEqual([jouer(true), jouer(false), jouer(true), jouer(true)], ["aucun:a", "aucun:b", "image:b", "aucun:b"]);
  // Deux erreurs de suite : l'outil.
  assert.deepEqual([jouer(false), jouer(false), jouer(true)], ["aucun:c", "image:c", "outil:c"]);
  // « Je ne sais pas » : l'outil tout de suite.
  assert.deepEqual([jouer(false, true), jouer(true)], ["aucun:a", "outil:a"]);
  // L'outil est revenu : la fenêtre repart de zéro, chaque sorte repasse.
  let s = P.suivreLecon(reponses, ids);
  assert.equal(s.justes, 0);
  for (let k = 0; k < 4; k += 1) { assert.equal(P.suivreLecon(reponses, ids).reussi, false); jouer(true); }
  s = P.suivreLecon(reponses, ids);
  assert.equal(s.reussi, false, "4 justes sans aide : pas encore");
  jouer(true);
  assert.equal(P.suivreLecon(reponses, ids).reussi, true);
});

test("jamais réussi sans une sorte ; 25 questions au plus", () => {
  const ids = ["a", "b", "c"];
  const reponses = [];
  for (let k = 0; k < 25; k += 1) {
    const s = P.suivreLecon(reponses, ids);
    assert.equal(s.reussi, false, `question ${k + 1}`);
    assert.equal(s.fini, false);
    // L'élève rate toujours la sorte c, sans aide.
    reponses.push({juste: !(s.sorte === "c" && s.outil === "aucun"), outil: s.outil, sorte: s.sorte});
  }
  const s = P.suivreLecon(reponses, ids);
  assert.deepEqual([s.fini, s.reussi], [true, false]);
});

test("les étoiles coupées ont leur leçon", () => {
  const coupees = C.ETOILES.filter(e => e.montre);
  assert.deepEqual(coupees.map(e => e.code).sort(), ["C9b", "D3b", "P6b", "Q11b", "Q2", "Q2b", "Q9b", "Q9c", "Q9d", "Q9e", "Q9f"]);
  coupees.forEach(e => {
    e.montre.forEach(k => assert.ok(C.etape(e.etape).apprends[k], `${e.code} : le temps ${k + 1} existe`));
    // Une sorte que les temps gardés ne montrent pas a son exemple déjà fait.
    sortesApprises(e).filter(id => !id.includes(".")).forEach(id => assert.ok(G.exemple(e.etape, id, {graine: 5}), `${e.code}, ${id} : un exemple`));
  });
  assert.ok(C.etoile("C9b").retenir.includes("2,007"));
  assert.ok(C.etoile("Q9b").retenir.includes("pouce"));
  assert.equal(C.etoile("C5").montre, null);
  assert.equal(C.etoile("C5").retenir, null);
});
