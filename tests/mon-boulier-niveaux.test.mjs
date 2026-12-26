// Mon boulier : quand un niveau est fini, et où mène « Passer à la suite ».
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const E = require("../outils/bouliers/rekenrek/mon_boulier/evaluations.js");
const P = require("../outils/bouliers/rekenrek/mon_boulier/parcours.js");
const N = require("../outils/bouliers/rekenrek/mon_boulier/niveaux.js");

const NIVEAUX = M.CLASSES.flatMap((c, classe) => c.paliers.map((palier) => [classe, palier]));
const activites = (c, p) => M.groupes(p, c).flatMap((m) => M.activites(p, m, c));
let instant = Date.UTC(2026, 11, 1);
const passer = (e, fautes = 0) => ({ t: (instant += 60000), c: e.classe, p: e.palier, e: e.id, s: E.REGLE.valide, q: E.tirer(e).map((s, i) => E.ligne(s, i < fautes ? 0 : null)) });
const toutes = (c, p) => activites(c, p).flatMap((a) => E.pour(c, p, a)).map((e) => passer(e));
// Dix bonnes réponses du premier coup dans chaque façon de jouer de chaque activité (la comptine à écouter n'en demande pas).
const entraine = (c, p) => activites(c, p).flatMap((a) => M.portes(c, a, p).filter((m) => m !== "ecoute").flatMap((m) => Array.from({ length: 10 }, () => ({ t: (instant += 1000), c, a, p, m, n: 1, e: [] }))));

test("un niveau est fini quand toutes ses évaluations sont réussies, pas avant", () => {
  for (const [c, p] of NIVEAUX.filter(([, palier]) => palier > 5)) {
    const evaluations = toutes(c, p);
    assert.ok(evaluations.length > 0);
    assert.equal(N.fini([], entraine(c, p), c, p), false, "l'entraînement ne suffit pas");
    assert.equal(N.fini(evaluations, [], c, p), true, `${c} ${p}`);
    evaluations.forEach((_, i) => assert.equal(N.fini(evaluations.filter((x, j) => j !== i), [], c, p), false, `${c} ${p} : il en manque une`));
  }
});

test("une évaluation ratée ne compte pas, et une ratée ensuite n'enlève rien", () => {
  const evaluations = toutes(0, 10);
  const e = E.pour(0, 10, M.CONSTRUIRE)[0];
  const sans = evaluations.filter((x) => x.e !== e.id);
  assert.equal(N.fini([...sans, passer(e, 3)], [], 0, 10), false);
  assert.equal(N.fini([...sans, passer(e, 2)], [], 0, 10), true);
  assert.equal(N.fini([...evaluations, passer(e, 10)], [], 0, 10), true);
});

test("jusqu'à 5, sans évaluation : toutes les activités faites", () => {
  const journal = entraine(0, 5);
  assert.equal(N.fini([], [], 0, 5), false);
  assert.equal(N.fini([], journal, 0, 5), true);
  assert.equal(N.fini([], journal.filter((l) => l.a !== M.LIRE), 0, 5), false);
});

test("la suite : le palier d'après, puis la classe d'après, puis plus rien", () => {
  NIVEAUX.forEach(([c, p], i) => {
    const apres = NIVEAUX[i + 1];
    assert.deepEqual(N.suite(toutes(c, p), entraine(c, p), c, p), apres ? { classe: apres[0], palier: apres[1] } : null);
  });
});

test("la suite saute un niveau déjà fini", () => {
  assert.deepEqual(N.suite([...toutes(1, 10), ...toutes(1, 20)], [], 1, 10), { classe: 1, palier: 59 });
  assert.equal(N.suite([...toutes(2, 20), ...toutes(2, 100)], [], 2, 20), null);
});

test("avec le suivi, le niveau qu'on vient de finir est bien vu fini, et mène à la suite", () => {
  // Le serveur garde 138 évaluations : celles des tout premiers niveaux finissent par sortir, jamais celles du niveau en cours.
  let parcours = P.creer();
  NIVEAUX.forEach(([c, p], i) => {
    if (p === 5) return;
    parcours = toutes(c, p).reduce(P.noterEvaluation, parcours);
    const evaluations = P.evaluations(parcours);
    assert.equal(N.fini(evaluations, [], c, p), true, `${c} ${p}`);
    const apres = NIVEAUX[i + 1];
    assert.deepEqual(N.suite(evaluations, [], c, p), apres ? { classe: apres[0], palier: apres[1] } : null);
  });
});
