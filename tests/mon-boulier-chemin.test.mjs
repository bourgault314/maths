// Mon boulier : des enfants simulés suivent seulement le gros bouton orange, dans chaque classe et à chaque palier.
// La grande section a sa règle : les dix premières réponses du jour donnent la coche, sinon l'étape revient un autre jour.
// L'essai échoue si une façon de jouer, une évaluation ou une activité est sautée, ou si l'on change de menu trop tôt.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const E = require("../outils/bouliers/rekenrek/mon_boulier/evaluations.js");
const C = require("../outils/bouliers/rekenrek/mon_boulier/chemin.js");
const J = require("../outils/bouliers/rekenrek/mon_boulier/jour.js");
const P = require("../outils/bouliers/rekenrek/mon_boulier/parcours.js");
const N = require("../outils/bouliers/rekenrek/mon_boulier/niveaux.js");

const LUNDI = Date.UTC(2026, 11, 28, 8);
const JOUR = 86400000;
// Le CP et le CE1 : entraînements puis évaluations.
const NIVEAUX = M.CLASSES.flatMap((c, classe) => c.paliers.map((palier) => [classe, palier])).filter(([classe]) => classe > 0);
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
  let t = LUNDI;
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
      suite = ok ? C.apresEvaluation(journal, evaluations, e, t) : { porte: E.aRevoir(evaluations.at(-1)).porte };
    } else if (ici.porte === C.ECOUTE) {
      chemin.push({ ...place(), porte: ici.porte });
      suite = { porte: "suite" };
    } else {
      chemin.push({ ...place(), porte: ici.porte });
      // Une série : dix bonnes réponses, des erreurs en route.
      if (ici.activite === M.COMPTER) journal.push({ t: (t += 1000), c: classe, a: M.COMPTER, p: palier, m: "seul", n: palier, e: [] });
      else for (let i = 0; i < 10; i += 1) journal.push({ t: (t += 1000), c: classe, a: ici.activite, p: palier, m: ici.porte, n: 1, e: hasard() < justesse ? [] : [2] });
      suite = C.apresBravo(journal, evaluations, classe, palier, ici.activite, ici.porte, t);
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
    // Tous les entraînements d'abord, puis les évaluations ; pour les tables, chacune après la sienne.
    if (activite !== M.TABLES) {
      const premiere = etapes.findIndex((x) => x.evaluation);
      const avant = premiere < 0 ? etapes : etapes.slice(0, premiere);
      for (const q of C.entrainements({ classe, palier, activite })) assert.ok(avant.some((x) => x.porte === q), `${ou}, activité ${activite} : « ${q} » n'est pas entraînée avant la première évaluation`);
    }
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

// ---- La grande section, jour après jour ----

// Une vraie série de l'appli, jusqu'à dix bonnes réponses ; « sait » : juste du premier coup, ou non.
function serie(journal, { palier, activite, porte }, sait, horloge) {
  if (activite === M.COMPTER) { M.noterCompte(journal, 0, palier, horloge()); return; }
  const s = M.nouvelleSerie(palier, Math.random, { activite, porte, classe: 0 });
  for (let garde = 0; garde < 400; garde += 1) {
    const juste = sait();
    const facon = M.enFacons(s) ? M.aTrouver(s)[0] : null;
    if (!juste) { s.essais = 1; s.etat = "encore"; M.noter(journal, s, { c: 0, a: activite, m: porte }, 99, horloge()); }
    s.etat = "juste"; s.bonnes += 1;
    if (juste) { s.essais = 0; M.noter(journal, s, { c: 0, a: activite, m: porte }, s.attendu, horloge()); }
    if (facon) s.trouvees.push(facon);
    if (M.estBravo(s)) return;
    M.questionSuivante(s);
  }
}
function vivre(palier, justesse, hasard, { parSeance = Infinity, joursMax = 200 } = {}) {
  const journal = [];
  const evaluations = [];
  const chemin = [];
  let t = LUNDI;
  const horloge = () => (t += 5000);
  const depart = () => {
    const [refaire] = C.aRefaire(journal, evaluations, 0, palier, t);
    if (refaire) return refaire;
    for (const menu of M.groupes(palier, 0)) for (const activite of M.activites(palier, menu, 0)) if (C.aJouer(journal, evaluations, 0, palier, activite, t)) return { menu, activite, ...C.entree(journal, evaluations, 0, palier, activite, t) };
    return null;
  };
  for (let jour = 0; jour < joursMax; jour += 1) {
    t = LUNDI + jour * JOUR;
    let ici = depart();
    assert.ok(ici, "chaque jour, il y a de quoi jouer tant que le niveau n'est pas fini");
    for (let n = 0; ici; n += 1) {
      assert.ok(n < 300, `le bouton orange tourne en rond : ${JSON.stringify(chemin.slice(-5))}`);
      assert.equal(ici.evaluer, undefined, "jamais d'évaluation sur le bouton orange");
      chemin.push({ jour, menu: ici.menu, activite: ici.activite, porte: ici.porte });
      if (ici.porte === C.ECOUTE) { ici = { ...ici, porte: "suite" }; continue; }
      const avant = C.entrainee(journal, evaluations, 0, palier, ici.activite, ici.porte);
      serie(journal, { palier, ...ici }, () => hasard() < justesse(jour), horloge);
      for (const e of C.gagnees(journal, evaluations, 0, palier, ici.activite)) evaluations.push(e);
      assert.ok(!avant || C.entrainee(journal, evaluations, 0, palier, ici.activite, ici.porte), "une coche ne s'en va jamais");
      const suite = C.apresBravo(journal, evaluations, 0, palier, ici.activite, ici.porte, t);
      if (suite.niveau) return { chemin, evaluations, journal, jours: jour + 1 };
      if (suite.demain || n + 1 >= parSeance) break;
      ici = { menu: ici.menu, activite: ici.activite, ...suite };
    }
  }
  return assert.fail("le niveau n'est jamais fini");
}

test("grande section : l'enfant qui sait finit le jour même, dans l'ordre, sans refaire une étape", () => {
  for (const palier of [5, 10]) {
    const vie = vivre(palier, () => 1, generateur(3));
    assert.equal(vie.jours, 1);
    verifierGrandeSection(palier, vie);
    const etapes = vie.chemin.map((x) => `${x.activite} ${x.porte}`);
    assert.equal(new Set(etapes).size, etapes.length, "aucune étape deux fois");
    const suivies = vie.chemin.filter((x, i) => x.activite !== vie.chemin[i - 1]?.activite).map((x) => x.activite);
    assert.deepEqual(suivies, M.groupes(palier, 0).flatMap((menu) => M.activites(palier, menu, 0)), "les activités dans l'ordre des menus");
  }
});

function verifierGrandeSection(palier, { chemin, evaluations, journal }) {
  for (const menu of M.groupes(palier, 0)) for (const activite of M.activites(palier, menu, 0)) {
    for (const q of M.portes(0, activite, palier)) assert.ok(chemin.some((x) => x.activite === activite && x.porte === q), `jusqu'à ${palier}, activité ${activite} : « ${q} » est sautée`);
    assert.ok(C.finie(journal, evaluations, 0, palier, activite));
    for (const e of E.pour(0, palier, activite)) assert.ok(E.valide(evaluations, e), `${e.id} : la coche est gardée`);
  }
  assert.ok(N.fini(evaluations, journal, 0, palier));
  // Jamais deux fois la même étape le même jour, sauf celles qui gardent l'ancienne règle.
  const vues = chemin.filter((x) => C.parJour({ classe: 0, activite: x.activite })).map((x) => `${x.jour} ${x.activite} ${x.porte}`);
  assert.equal(new Set(vues).size, vues.length, "une étape ne revient pas le même jour");
  // Le format gardé, sur l'appareil et pour le suivi, les reprend telles quelles.
  assert.deepEqual(E.relire(E.ecrire(evaluations)), evaluations.map((e) => ({ ...e, t: Math.floor(e.t / 1000) * 1000 })));
  for (const e of evaluations) assert.deepEqual(P.evaluations(P.noterEvaluation(P.creer(), e)).map((x) => [x.e, E.note(x)]), [[e.e, E.note(e)]]);
}

test("grande section : l'enfant qui apprend revient un autre jour, et finit", () => {
  for (const palier of [5, 10]) for (let graine = 1; graine <= 6; graine += 1) {
    const vie = vivre(palier, (jour) => Math.min(0.97, 0.6 + 0.08 * jour), generateur(31 * graine + palier), graine % 2 ? { parSeance: 6 } : {});
    assert.ok(vie.jours > 1);
    verifierGrandeSection(palier, vie);
  }
});

test("grande section : les dix premières réponses du jour, et rien d'autre", () => {
  const dix = (m, t, justes, combien = 10) => Array.from({ length: combien }, (_, i) => ({ t: t + 1000 * i, c: 0, a: M.MONTRER, p: 10, m, n: 1 + (i % 10), e: i < combien - justes ? [2] : [] }));
  const apres = (journal, m, t) => C.apresBravo(journal, C.gagnees(journal, [], 0, 10, M.MONTRER), 0, 10, M.MONTRER, m, t);
  const sue = (journal) => C.entrainee(journal, [], 0, 10, M.MONTRER, "de");
  assert.equal(sue(dix("de", LUNDI, 8)), true);
  assert.equal(sue(dix("de", LUNDI, 7)), false);
  assert.equal(sue(dix("de", LUNDI, 9, 9)), false, "neuf réponses : pas encore dix");
  // Raté puis tout juste le même jour : pas de coche, une marque, et les doigts ensuite.
  const samedi = [...dix("de", LUNDI, 6), ...dix("de", LUNDI + 60000, 10)];
  assert.equal(sue(samedi), false);
  assert.equal(C.aRevenir(samedi, [], 0, 10, M.MONTRER, "de"), true);
  assert.deepEqual(C.aRefaire(samedi, [], 0, 10, LUNDI + 90000), [], "pas le même jour");
  assert.deepEqual(apres(samedi, "de", LUNDI + 90000), { porte: "doigts" });
  // Le lendemain, elle attend en premier ; réussie, la coche.
  const lendemain = LUNDI + JOUR;
  assert.deepEqual(C.aRefaire(samedi, [], 0, 10, lendemain), [{ menu: "compte", activite: M.MONTRER, porte: "de" }]);
  const dimanche = [...samedi, ...dix("de", lendemain, 9)];
  assert.equal(sue(dimanche), true);
  assert.equal(C.aRevenir(dimanche, [], 0, 10, M.MONTRER, "de"), false);
  const [gagnee] = C.gagnees(dimanche, [], 0, 10, M.MONTRER);
  assert.deepEqual([gagnee.e, E.note(gagnee), gagnee.q.length, gagnee.t], ["des", 9, 10, lendemain + 9000]);
  // Un jour raté ensuite n'enlève rien ; ce qui était gagné avant la règle le reste.
  assert.equal(sue([...dimanche, ...dix("de", lendemain + JOUR, 2)]), true);
  assert.equal(sue([...dix("de", Date.UTC(2026, 11, 26, 9), 6), ...dix("de", Date.UTC(2026, 11, 26, 9, 5), 10)]), true);
  // Le CP ne change pas.
  assert.deepEqual(C.gagnees(dix("de", LUNDI, 10).map((l) => ({ ...l, c: 1 })), [], 1, 10, M.MONTRER), []);
});

test("grande section : la coche gagnée ouvre « Le nombre du jour » et une évaluation à plusieurs façons les veut toutes", () => {
  const { evaluations } = vivre(10, () => 1, generateur(9));
  assert.ok(J.carte({ classe: 0, evaluations, jour: 20900 }), "la carte vient sans évaluation passée à part");
  const cote = (m, t) => Array.from({ length: 10 }, (_, i) => ({ t: t + 1000 * i, c: 0, a: M.RANG, p: 10, m, n: i + 1, e: [] }));
  const deux = [...cote("gauche", LUNDI), ...cote("droite", LUNDI + 60000)];
  assert.deepEqual(C.gagnees(deux, [], 0, 10, M.RANG), []);
  assert.deepEqual(C.gagnees([...deux, ...cote("place", LUNDI + JOUR)], [], 0, 10, M.RANG).map((e) => e.e), ["file"]);
});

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

test("CP, doigts et dés : les entraînements, puis les évaluations", () => {
  const doigts = (p) => jouer(1, p, ENFANTS["réussit tout"], generateur(5)).chemin.filter((x) => x.activite === M.MONTRER).map((x) => x.evaluation ? `évaluation ${x.evaluation}` : x.porte);
  assert.deepEqual(doigts(10), ["de", "doigts", "évaluation des", "évaluation doigts"]);
});

test("CE1, les tables : l'évaluation juste après chaque table", () => {
  const { chemin } = jouer(2, 100, ENFANTS["réussit tout"], generateur(5));
  const tables = chemin.filter((x) => x.activite === M.TABLES).map((x) => x.evaluation ?? x.porte);
  assert.deepEqual(tables.slice(0, 6), ["table-2", "table-2-tete", "table-2", "table-5", "table-5-tete", "table-5"]);
  assert.equal(tables.at(-1), "tables");
});

test("une évaluation n'est proposée que si son entraînement est réussi ; arrêtée, l'activité reprend au même endroit", () => {
  let t = 0;
  const serie = (m, justes) => Array.from({ length: 10 }, (_, i) => ({ t: (t += 1000), c: 1, a: M.MONTRER, p: 10, m, n: 1, e: i < justes ? [] : [2] }));
  const [des, doigts] = E.pour(1, 10, M.MONTRER);
  const passee = (e) => ({ t: (t += 1000), c: 1, p: 10, e: e.id, s: 8, q: E.tirer(e).map((s) => E.ligne(s, null)) });
  const pret = [...serie("de", 10), ...serie("doigts", 8)];
  assert.equal(C.apresBravo(pret, [], 1, 10, M.MONTRER, "doigts").evaluer.id, "des");
  assert.deepEqual(C.apresBravo([...serie("de", 10), ...serie("doigts", 7)], [], 1, 10, M.MONTRER, "doigts"), { encore: true });
  // Les dés réussis un jour, ratés depuis : l'entraînement d'abord.
  assert.deepEqual(C.entree([...pret, ...serie("de", 5)], [], 1, 10, M.MONTRER), { porte: "de" });
  // Arrêtée entre les deux évaluations : la seconde attend.
  assert.equal(C.entree(pret, [passee(des)], 1, 10, M.MONTRER).evaluer.id, doigts.id);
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

test("la coche d'une activité : toutes les façons de jouer en grande section, toutes les évaluations ensuite", () => {
  const dix = (a, m, p, combien = 10) => Array.from({ length: combien }, (_, i) => ({ t: 1000 * i, c: 0, a, p, m, n: 1, e: [] }));
  const finie = (journal, p, a, evaluations = []) => C.finie(journal, evaluations, 0, p, a);
  const [des, doigts] = [dix(M.MONTRER, "de", 5), dix(M.MONTRER, "doigts", 5)];
  assert.equal(finie(des, 5, M.MONTRER), false, "les dés seuls ne suffisent pas");
  assert.equal(finie([...des, ...doigts], 5, M.MONTRER), true);
  assert.equal(C.entrainee(des, [], 0, 5, M.MONTRER, "de"), true);
  assert.equal(C.entrainee(des, [], 0, 5, M.MONTRER, "doigts"), false);
  const cp = [...dix(M.MONTRER, "de", 10), ...dix(M.MONTRER, "doigts", 10)].map((l) => ({ ...l, c: 1 }));
  assert.equal(C.finie(cp, [], 1, 10, M.MONTRER), false, "au CP, il faut les évaluations");
  // Leur règle ne change pas : dix réussites, ou aller au bout.
  for (const p of [5, 10]) {
    assert.equal(finie(dix(M.MANUSCRIT, "billes", p), p, M.MANUSCRIT), true);
    assert.equal(finie(dix(M.TRACER, "seul", p, 9), p, M.TRACER), false);
    assert.equal(finie(dix(M.COMPTER, "seul", p, 1), p, M.COMPTER), true);
  }
});

test("« Changer d'activité » : la suivante du même menu, puis le menu suivant, sans revenir sur ce qui est fini", () => {
  const finies = (...activites) => activites.flatMap((a) => E.pour(0, 10, a)).map((e, i) => ({ t: 1000 * i, c: 0, p: 10, e: e.id, s: 8, q: E.tirer(e).map((s) => E.ligne(s, null)) }));
  const autre = (a, evaluations = []) => C.autreActivite([], evaluations, 0, 10, a);
  assert.deepEqual(autre(M.MONTRER), { menu: "compte", activite: M.CONSTRUIRE });
  assert.deepEqual(autre(M.MONTRER, finies(M.CONSTRUIRE)), { menu: "compte", activite: M.CONTINUER });
  assert.deepEqual(autre(M.RANG), { menu: "ecrit", activite: M.LIRE });
  assert.deepEqual(autre(M.PROBLEMES), { menu: "compte", activite: M.COMPTER });
});
