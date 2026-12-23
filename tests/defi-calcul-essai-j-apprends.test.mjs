// L'étoile d'essai du nouveau « J'apprends » (23/12/2026) : les types de
// « Soustraire un relatif » et le compte des points.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const T = require("../outils/calcul_mental/defi_calcul_types.js");
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");

test("chaque cas de J'apprends et chaque calcul de « Je tente » a un type, et un seul", () => {
  Object.entries(T.TYPES).forEach(([cle, types]) => {
    const vus = new Set();
    for (let graine = 1; graine <= 8; graine += 1) {
      const calculs = [...CORE.casDApprendre(cle, {graine}).flatMap(c => c.calculs), ...CORE.genererTentative(cle, {graine})];
      calculs.forEach(c => {
        assert.equal(types.filter(t => t.cas.includes(c.forme)).length, 1, `${cle} : ${c.texte} (${c.forme})`);
        vus.add(c.forme);
      });
    }
    types.flatMap(t => t.cas).forEach(cas => assert.ok(vus.has(cas), `${cle} : ${cas} n'est jamais tiré`));
    assert.equal(new Set(types.map(t => t.n)).size, types.length, "un numéro par type");
  });
});

test("2 justes sous chaque aide, 2 sans aide : le type est réussi", () => {
  const e = T.commencer({aides: 2, cas: ["a"]});
  const juste = () => T.repondre(e, {cas: "a", juste: true});
  assert.equal(juste(), "suivant"); assert.equal(e.ici, 0);
  juste(); assert.equal(e.ici, 1);
  juste(); juste(); assert.equal(e.ici, 2);
  assert.equal(juste(), "suivant");
  assert.equal(juste(), "fini");
});

test("deux cas : un juste de chaque, sans aide", () => {
  const e = T.commencer({aides: 1, cas: ["a", "b"], seul: true});
  T.repondre(e, {cas: "a", juste: true});
  assert.equal(T.prochainCas(e, "a"), "b");
  assert.equal(T.repondre(e, {cas: "a", juste: true}), "suivant", "deux fois le même cas ne suffit pas");
  assert.equal(T.repondre(e, {cas: "b", juste: true}), "fini");
});

test("un faux ne retire rien ; le calcul refait et l'aide regardée ne donnent pas de point", () => {
  const e = T.commencer({aides: 2, cas: ["a"], seul: true});
  T.repondre(e, {cas: "a", juste: true});
  assert.equal(T.repondre(e, {cas: "a", juste: false}), "aide");
  assert.deepEqual(T.pointsDe(e, 2), {faits: 1, voulus: 2});
  e.ici = 1;
  assert.equal(T.repondre(e, {cas: "a", juste: true, reprise: true}), "suivant");
  assert.equal(e.ici, 2);
  assert.deepEqual(e.points, [0, 0]);
  assert.equal(T.repondre(e, {cas: "a", juste: true, aideVue: true}), "suivant");
  assert.equal(T.repondre(e, {cas: "a", juste: true}), "fini");
});

test("4 faux sans aide : on s'arrête, le type est à revoir, un autre est proposé", () => {
  const e = T.commencer({aides: 2, cas: ["a"], seul: true});
  const suites = [1, 2, 3, 4].map(() => { e.ici = 2; return T.repondre(e, {cas: "a", juste: false}); });
  assert.deepEqual(suites, ["aide", "aide", "aide", "arret"]);
  const types = T.typesDe("R3-1");
  assert.equal(T.aProposer(types, {1: 2}, 1).n, 2);
  assert.equal(T.aProposer(types, {1: 1, 2: 2, 3: 0}).n, 2, "à revoir d'abord");
  assert.equal(T.aProposer(types, {1: 2, 2: 1, 3: 1, 4: 1}, 1).n, 1, "seul à revoir : lui");
  assert.equal(T.aProposer(types, {1: 1, 2: 1, 3: 1, 4: 1}), null);
});

test("les marques ne font que monter", () => {
  let c = 0;
  c = T.marquer(c, "ok"); assert.equal(c, 1);
  c = T.marquer(c, "ok"); assert.equal(c, 1);
  c = T.marquer(c, "revoir"); assert.equal(c, 2);
  c = T.marquer(c, "ok"); assert.equal(c, 3);
  assert.equal(T.marquer(0, "revoir"), 2);
  const apres = T.marquerTentative("R3-1", {4: 1}, [{forme: "r-moins-neg", juste: true}, {forme: "r-res-neg", juste: true}, {forme: "r-neg-moins-neg", juste: false}]);
  assert.deepEqual(apres, {1: 1, 3: 2, 4: 1});
});

test("sans l'adresse d'essai, la page ne change pas", () => {
  const page = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /const ESSAI_TYPES = Boolean\(TYPES\) && \(REQUETE\.get\("essai-types"\) === "1" \|\| window\.MATHSGO_ESSAI_TYPES === true\);/);
});
