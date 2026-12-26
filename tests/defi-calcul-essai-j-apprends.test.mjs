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
        const siens = types.filter(t => T.estDuType(t, CORE.axesDuJeTente(cle, c)));
        assert.equal(siens.length, 1, `${cle} : ${c.texte} (${siens.map(t => t.n)})`);
        vus.add(siens[0].n);
      });
    }
    types.forEach(t => assert.ok(vus.has(t.n), `${cle} : le type ${t.n} n'est jamais tiré`));
    // (Lot « petits problèmes » : une leçon par type, prise dans ses histoires.)
    if (!CORE.estProblemes(cle)) assert.ok(types.filter(t => !t.exemple).length <= 1, `${cle} : un seul type prend l'exemple de la leçon`);
    assert.equal(new Set(types.map(t => t.n)).size, types.length, "un numéro par type");
  });
});

const place = e => [e.ici, e.places[e.ici]];

test("le point avance d'une place à chaque juste, et passe d'un onglet à l'autre", () => {
  const e = T.commencer({aides: 2, cas: ["a"]});
  const vues = [place(e)];
  const suites = [];
  for (let i = 0; i < 6; i += 1) { suites.push(T.repondre(e, {juste: true})); vues.push(place(e)); }
  assert.deepEqual(vues.slice(0, 6), [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]]);
  assert.deepEqual(suites, [...Array(5).fill("suivant"), "fini"]);
  const f = T.commencer({aides: 2, cas: ["a"]});
  assert.deepEqual([0, 1, 2].map(i => T.placeDuPoint(f, i)), [0, -1, -1], "un seul point");
});

test("« On fait ensemble » : rien n'est compté ; deux de suite, l'aide d'avant ; une réponse remet à zéro", () => {
  const cas = ["a", "b"];
  const e = T.commencer({aides: 2, cas});
  T.fairEnsemble(e); T.fairEnsemble(e);
  assert.equal(e.ici, 0, "à la première aide : il y reste");
  e.ici = 1; e.places[1] = 1;
  assert.equal(T.fairEnsemble(e), false);
  T.repondre(e, {juste: false});
  assert.equal(T.fairEnsemble(e), false, "il a répondu entre les deux");
  assert.equal(T.fairEnsemble(e), true);
  assert.equal(e.ici, 0);
  e.ici = 2; e.places[2] = 1;
  T.fairEnsemble(e); T.fairEnsemble(e, 0);
  assert.deepEqual([e.ici, e.places[2], e.faux], [0, 1, 0], "sans aide : la dernière aide qui dessine le calcul, le point gardé, rien de faux");
  const sans = T.commencer({aides: 0, cas});
  T.fairEnsemble(sans); T.fairEnsemble(sans);
  assert.equal(sans.ici, 0, "un type sans aucune aide");
});

test("la phrase du type : celle de l'exemple pour lui seul, celle du calcul pour les autres", () => {
  const [parts] = T.typesDe("N1-6"), carre = T.typesDe("X1-3")[2], avecNombres = T.typesDe("R3-1")[0];
  assert.equal(T.phraseDe(parts, null), parts.phrase);
  assert.equal(T.phraseDe(parts, {texte: "3/6 □ 3/4"}), "Autant de parts, mais les quarts sont plus grands que les sixièmes.");
  assert.match(T.phraseDe(carre, {texte: "5 × 3² + 4 = □"}), /puis l’addition\.$/);
  assert.match(T.phraseDe(carre, {texte: "2 × 4² − 9 = □"}), /puis la soustraction\.$/);
  assert.equal(T.phraseDe(avecNombres, {texte: "5 − (−2) = □"}, {texte: "3 − (−4) = □"}), "");
  assert.equal(T.phraseDe(avecNombres, {texte: "3 − (−4) = □"}, {texte: "3 − (−4) = □"}), avecNombres.phrase);
});

test("faux avec une aide : une place de moins ; deux de suite à la première, l'aide d'avant", () => {
  const e = T.commencer({aides: 2, cas: ["a"]});
  [true, true, true].forEach(juste => T.repondre(e, {juste}));
  assert.deepEqual(place(e), [1, 1]);
  T.repondre(e, {juste: false}); assert.deepEqual(place(e), [1, 0]);
  T.repondre(e, {juste: false}); assert.deepEqual(place(e), [1, 0], "un faux : il reste");
  T.repondre(e, {juste: false}); assert.deepEqual(place(e), [0, 1], "deux de suite : l'aide d'avant");
  T.repondre(e, {juste: false}); T.repondre(e, {juste: false}); T.repondre(e, {juste: false});
  assert.deepEqual(place(e), [0, 0], "jamais avant la première aide");
  const f = T.commencer({aides: 2, cas: ["a"]});
  f.ici = 1;
  T.repondre(f, {juste: false}); T.repondre(f, {juste: true}); T.repondre(f, {juste: false});
  assert.deepEqual(place(f), [1, 0]);
  T.repondre(f, {juste: false}); assert.deepEqual(place(f), [1, 0], "un juste entre les deux : on recompte");
});

test("deux cas ou plus : une place pour chacun, sans aide", () => {
  const e = T.commencer({aides: 1, cas: ["a", "b", "c"], seul: true});
  assert.equal(T.nombreDePlaces(e, 1), 3);
  const poses = [];
  let suite = "suivant";
  while (suite === "suivant") { poses.push(T.prochainCas(e)); suite = T.repondre(e, {juste: true}); }
  assert.deepEqual(poses, ["a", "b", "c"]);
  assert.equal(suite, "fini");
});

test("faux sans aide : le même calcul avec l'aide, puis « Sans aide » une place plus bas", () => {
  const e = T.commencer({aides: 2, cas: ["a"], seul: true});
  T.repondre(e, {juste: true});
  assert.deepEqual(place(e), [2, 1]);
  assert.equal(T.repondre(e, {juste: false}), "aide");
  e.ici = 1;
  assert.equal(T.repondre(e, {juste: true, reprise: true}), "suivant");
  assert.deepEqual(place(e), [2, 0]);
  assert.equal(T.repondre(e, {juste: true, aideVue: true}), "suivant");
  assert.deepEqual(place(e), [2, 0], "l'aide regardée : le point ne bouge pas");
  T.repondre(e, {juste: true});
  assert.equal(T.repondre(e, {juste: true}), "fini");
});

test("4 faux sans aide : on s'arrête, le type est à revoir, un autre est proposé", () => {
  const e = T.commencer({aides: 2, cas: ["a"], seul: true});
  const suites = [1, 2, 3, 4].map(() => { e.ici = 2; return T.repondre(e, {juste: false}); });
  assert.deepEqual(suites, ["aide", "aide", "aide", "arret"]);
  const f = T.commencer({aides: 1, cas: ["a", "b"], seul: true, parCoeur: true});
  const faits = ["a", "a", "a", "b", "b", "b", "a"].map(cas => { f.ici = 1; return T.repondre(f, {cas, juste: false}); });
  assert.deepEqual(faits, [...Array(6).fill("aide"), "arret"], "par cœur : 4 faux sur le même fait");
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
  const apres = T.marquerTentative("R3-1", {4: 1}, [{axes: ["écriture r-moins-neg"], juste: true}, {axes: ["écriture r-res-neg"], juste: true}, {axes: ["écriture r-neg-moins-neg"], juste: false}]);
  assert.deepEqual(apres, {1: 1, 3: 2, 4: 1});
});

test("l'étoile d'essai ne s'ouvre que sur la page d'essai", () => {
  const page = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /const ESSAI_TYPES = Boolean\(TYPES\) && window\.MATHSGO_ESSAI_TYPES === true;/);
});
