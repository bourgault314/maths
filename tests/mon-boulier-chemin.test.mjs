// Mon boulier : des enfants simulés suivent seulement le gros bouton orange, dans chaque classe et à chaque palier.
// L'essai échoue si une façon de jouer, une évaluation ou une activité est sautée, ou si l'on change de menu trop tôt.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const E = require("../outils/bouliers/rekenrek/mon_boulier/evaluations.js");
const C = require("../outils/bouliers/rekenrek/mon_boulier/chemin.js");
const N = require("../outils/bouliers/rekenrek/mon_boulier/niveaux.js");

const NIVEAUX = M.CLASSES.flatMap((c, classe) => c.paliers.map((palier) => [classe, palier]));
const sorte = (m) => m.replace("-tete", "");
const generateur = (graine) => { let x = graine; return () => { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return (x >>> 8) / 2 ** 24; }; };

// Un enfant : la part de questions justes du premier coup, et combien de fois il rate chaque évaluation avant de la réussir.
function jouer(classe, palier, { justesse, rates }, hasard) {
  const journal = [];
  const evaluations = [];
  const chemin = [];
  const echecs = {};
  const debut = { menu: M.groupes(palier, classe)[0], activite: M.activites(palier, M.groupes(palier, classe)[0], classe)[0] };
  let ici = { ...debut, ...C.entree(journal, evaluations, classe, palier, debut.activite) };
  let t = Date.UTC(2026, 11, 26);
  for (let pas = 0; pas < 3000; pas += 1) {
    const place = () => ({ menu: ici.menu, activite: ici.activite });
    let suite;
    if (ici.evaluer) {
      const e = ici.evaluer;
      echecs[e.id] = (echecs[e.id] ?? -1) + 1;
      const fautes = echecs[e.id] < rates ? 3 : 2;
      evaluations.push({ t: (t += 1000), c: classe, p: palier, e: e.id, s: E.REGLE.valide, q: E.tirer(e, [], hasard).map((s, i) => E.ligne(s, i < fautes ? 0 : null)) });
      const ok = fautes === 2;
      chemin.push({ ...place(), evaluation: e.id, ok });
      if (ok && N.fini(evaluations, journal, classe, palier)) return { chemin, evaluations, journal };
      suite = ok ? C.apresEvaluation(journal, evaluations, e) : { porte: E.aRevoir(evaluations.at(-1)).porte };
    } else if (ici.porte === C.ECOUTE) {
      chemin.push({ ...place(), porte: ici.porte });
      suite = { porte: "suite" };
    } else {
      chemin.push({ ...place(), porte: ici.porte });
      // Une série : dix bonnes réponses, des erreurs en route.
      if (ici.activite === M.COMPTER) journal.push({ t: (t += 1000), c: classe, a: M.COMPTER, p: palier, m: "seul", n: palier, e: [] });
      else for (let i = 0; i < 10; i += 1) journal.push({ t: (t += 1000), c: classe, a: ici.activite, p: palier, m: ici.porte, n: 1, e: hasard() < justesse ? [] : [2] });
      suite = C.apresBravo(journal, evaluations, classe, palier, ici.activite, ici.porte);
      if (suite.encore) {
        const dernieres = journal.slice(-10);
        assert.ok(dernieres.filter(M.reussie).length < E.REGLE.valide, "« Encore » n'est en avant que s'il y a trop d'erreurs");
        suite = { porte: ici.porte };
      }
    }
    if (suite.niveau) return { chemin, evaluations, journal };
    ici = { ...place(), ...suite };
  }
  assert.fail(`${classe} ${palier} : le bouton orange tourne en rond, ${JSON.stringify(chemin.slice(-6))}`);
}

function verifier(classe, palier, { chemin, evaluations, journal }) {
  const ou = `${M.CLASSES[classe].id} jusqu'à ${palier}`;
  const attendues = M.groupes(palier, classe).flatMap((menu) => M.activites(palier, menu, classe).map((activite) => ({ menu, activite })));
  // Les activités, une fois chacune, dans l'ordre des menus.
  const suivies = chemin.filter((x, i) => x.activite !== chemin[i - 1]?.activite).map(({ menu, activite }) => ({ menu, activite }));
  assert.deepEqual(suivies, attendues, `${ou} : toutes les activités, dans l'ordre, sans quitter un menu avant la fin`);
  for (const { activite } of attendues) {
    const etapes = chemin.filter((x) => x.activite === activite);
    const jouees = [...new Set(etapes.filter((x) => x.porte).map((x) => sorte(x.porte)))];
    for (const q of M.portes(classe, activite, palier)) assert.ok(jouees.includes(sorte(q)), `${ou}, activité ${activite} : « ${q} » est sautée`);
    // Une évaluation vient après l'entraînement qu'elle demande.
    for (const e of E.pour(classe, palier, activite)) {
      const rang = etapes.findIndex((x) => x.evaluation === e.id);
      assert.ok(rang > 0, `${ou} : l'évaluation ${e.id} est sautée`);
      for (const l of e.prets) assert.ok(etapes.slice(0, rang).some((x) => l.includes(x.porte)), `${ou} : ${e.id} arrive avant ${l}`);
      assert.ok(E.valide(evaluations, e));
    }
    assert.ok(C.finie(journal, evaluations, classe, palier, activite), `${ou} : l'activité ${activite} est finie`);
  }
  assert.ok(N.fini(evaluations, journal, classe, palier), `${ou} : le niveau est fini`);
}

const ENFANTS = {
  "réussit tout": { justesse: 1, rates: 0 },
  "se trompe parfois": { justesse: 0.8, rates: 0 },
  "rate chaque évaluation une fois": { justesse: 1, rates: 1 },
  "se trompe souvent, et rate deux fois": { justesse: 0.65, rates: 2 },
};
for (const [nom, enfant] of Object.entries(ENFANTS)) {
  test(`le bouton orange, du premier exercice à la fin du niveau : un enfant qui ${nom}`, () => {
    for (const [c, p] of NIVEAUX) for (let graine = 1; graine <= (enfant.justesse === 1 ? 2 : 10); graine += 1) verifier(c, p, jouer(c, p, enfant, generateur(97 * graine + p + c)));
  });
}

test("grande section, doigts et dés : l'ordre voulu, avec et sans évaluation", () => {
  const doigts = (p) => jouer(0, p, ENFANTS["réussit tout"], generateur(5)).chemin.filter((x) => x.activite === M.MONTRER).map((x) => x.evaluation ? `évaluation ${x.evaluation}` : x.porte);
  assert.deepEqual(doigts(10), ["de", "évaluation des", "doigts", "évaluation doigts"]);
  assert.deepEqual(doigts(5), E.pour(0, 5, M.MONTRER).length ? ["de", "évaluation des", "doigts", "évaluation doigts"] : ["de", "doigts"]);
});

test("un enfant qui a commencé ailleurs : le menu se finit d'abord, puis les autres", () => {
  const reussie = (e, t) => ({ t, c: 0, p: 10, e: e.id, s: 8, q: E.tirer(e).map((s) => E.ligne(s, null)) });
  const finies = (...activites) => activites.flatMap((a) => E.pour(0, 10, a)).map(reussie);
  // Entré par « Je construis » : après, « Je continue », pas les doigts ; mais les doigts avant le menu suivant.
  assert.equal(C.activiteSuivante([], finies(M.CONSTRUIRE), 0, 10, M.CONSTRUIRE).activite, M.CONTINUER);
  const presque = finies(M.CONSTRUIRE, M.CONTINUER, M.SUITE, M.RANG);
  const compte = [{ t: 1, c: 0, a: M.COMPTER, p: 10, m: "seul", n: 10, e: [] }];
  assert.deepEqual(C.activiteSuivante(compte, presque, 0, 10, M.RANG), { menu: "compte", activite: M.MONTRER, porte: "de" });
  assert.equal(C.activiteSuivante(compte, [...presque, ...finies(M.MONTRER)], 0, 10, M.RANG).menu, "ecrit");
  // Les doigts choisis en premier : ensuite les dés, qu'il n'a pas faits.
  const [des, doigts] = E.pour(0, 10, M.MONTRER);
  assert.deepEqual(C.apresEvaluation([], [reussie(doigts, 1)], doigts), { porte: "de" });
  assert.equal(C.apresEvaluation([], [reussie(doigts, 1), reussie(des, 2)], des).activite, M.CONSTRUIRE);
});
