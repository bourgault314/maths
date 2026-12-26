// La page d'un élève dans Ma classe : _serveur/public/prof/mon_boulier_bilan.js, sans écran.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { evaluer, hasard, parcoursComplet, parcoursPire } from "../scripts/generer-parcours-reference-mon-boulier.mjs";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const E = require("../outils/bouliers/rekenrek/mon_boulier/evaluations.js");
const P = require("../outils/bouliers/rekenrek/mon_boulier/parcours.js");
const B = require("../_serveur/public/prof/mon_boulier_bilan.js")(M, E, P);

const jour = (j, i = 0) => new Date(2026, 11, j, 9, 0, i).getTime();
const l = (a, m, n, t, plus = {}) => ({ t, c: 1, a, p: 20, m, n, e: [], ...plus });
const suite = (a, m, j, justes, sur, plus = {}) => Array.from({ length: sur }, (_, i) => l(a, m, 11 + (i % 9), jour(j, i), i < justes ? plus : { ...plus, e: [10] }));
const page = (journal, evaluations = []) => B.page(evaluations.reduce(P.noterEvaluation, journal.reduce(P.noter, P.creer())));
const rangee = (b, id) => b.niveaux.flatMap((n) => n.groupes.flatMap((g) => g.rangees)).find((r) => r.id === id);
const rate = (une, erreurs) => ({ ...une, q: une.q.map((q, i) => (erreurs[i] ? { ...q, n: erreurs[i][0], k: erreurs[i][0], r: erreurs[i][1] } : { ...q, r: null })) });

test("rien reçu, ou trop peu de réponses : rien n'est affirmé", () => {
  assert.equal(B.page(null), null);
  const b = page(suite(M.LIRE, "chiffres", 26, 0, 4));
  assert.deepEqual([b.reprendre, b.juge, b.prets, b.progres], [[], false, [], []]);
  assert.equal(rangee(b, "lis-chiffres").etat, "encours");
});

test("la moitié de réussites ou moins : à reprendre, avec l'erreur, un conseil et l'adresse de l'exercice sur les nombres ratés", () => {
  const b = page([l(M.LIRE, "chiffres", 13, jour(26, 1), { e: [16] }), l(M.LIRE, "chiffres", 16, jour(26, 2), { e: [13] }), l(M.LIRE, "chiffres", 14, jour(26, 3), { e: [4] }), ...[17, 18, 19].map((n, i) => l(M.LIRE, "chiffres", n, jour(26, 10 + i)))]);
  assert.equal(b.reprendre.length, 1);
  const [x] = b.reprendre;
  assert.deepEqual([x.nom, x.evaluation, x.justes, x.sur, x.precis], ["Je lis, en chiffres, jusqu’à 20", false, 3, 6, "Confond 13 et 16."]);
  assert.ok(x.conseil);
  assert.match(x.lien, /#voir=1&c=1&p=20&a=2&m=chiffres&d=13\.16\.14$/);
});

test("une évaluation ratée est à refaire ; s'entraîner depuis la rend prête ; réussie, elle le reste", () => {
  const h = hasard(4);
  const base = evaluer(1, 20, M.CONSTRUIRE, "construis-oreille", [], jour(24), h);
  const ratee = rate(base, [[13, 16], [16, 13], [15, 14]]);
  const avant = suite(M.CONSTRUIRE, "oreille", 23, 10, 10);
  const b = page(avant, [ratee]);
  assert.equal(rangee(b, "construis-oreille").etat, "refaire", "les bonnes réponses d'avant l'évaluation ne rendent pas prêt");
  assert.deepEqual([b.reprendre[0].evaluation, b.reprendre[0].justes, b.reprendre[0].precis, b.reprendre[0].conseil],
    [true, 7, "Confond 13 et 16.", "Dire « treize, dix et trois » en poussant les billes."]);
  const depuis = page([...avant, ...suite(M.CONSTRUIRE, "oreille", 25, 10, 10)], [ratee]);
  assert.deepEqual([rangee(depuis, "construis-oreille").etat, depuis.prets.map((x) => x.nom), depuis.reprendre], ["prete", ["Je construis, à l’écoute"], []]);
  const reussie = { ...base, t: jour(26) };
  const apres = page([...avant, ...suite(M.CONSTRUIRE, "oreille", 28, 0, 10)], [ratee, reussie, { ...ratee, t: jour(27) }]);
  assert.equal(rangee(apres, "construis-oreille").etat, "reussie", "ni une évaluation ratée ensuite, ni l'entraînement, n'enlèvent rien");
  assert.equal(rangee(apres, "construis-oreille").passages.length, 3);
});

test("la compétence n'est acquise que par l'évaluation : dix justes à l'entraînement disent seulement « prêt »", () => {
  const b = page(suite(M.LIRE, "chiffres", 26, 10, 10));
  assert.equal(rangee(b, "lis-chiffres").etat, "prete");
  assert.equal(b.niveaux[0].reussies, 0);
});

test("en progrès : les dix dernières contre les dix d'avant", () => {
  assert.deepEqual(page([...suite(M.LIRE, "chiffres", 24, 4, 10), ...suite(M.LIRE, "chiffres", 25, 9, 10)]).progres, [{ nom: "Je lis, en chiffres", avant: 4, apres: 9 }]);
  assert.deepEqual(page([...suite(M.LIRE, "chiffres", 24, 8, 10), ...suite(M.LIRE, "chiffres", 25, 9, 10)]).progres, []);
});

test("un onglet par niveau : le compte des évaluations de l'appli, et le niveau du moment ouvert", () => {
  const b = page([l(M.LIRE, "chiffres", 7, jour(24), { p: 10 }), l(M.LIRE, "chiffres", 14, jour(26))]);
  assert.deepEqual(b.niveaux.map((n) => [n.nom, n.courant]), [["Jusqu’à 10", false], ["Jusqu’à 20", true]]);
  for (const n of b.niveaux) {
    const attendues = M.groupes(n.p, n.c).flatMap((g) => M.activites(n.p, g, n.c)).flatMap((a) => E.pour(n.c, n.p, a));
    assert.equal(n.total, attendues.length);
  }
  // La grande section et le CP au même palier ne se mélangent pas.
  assert.deepEqual(page([l(M.LIRE, "chiffres", 7, jour(24), { c: 0, p: 10 }), l(M.LIRE, "chiffres", 7, jour(26), { p: 10 })]).niveaux.map((n) => n.nom), ["GS, jusqu’à 10", "CP, jusqu’à 10"]);
});

test("les nombres : souvent raté, à revoir, réussi, pas assez vu ; demander l'aide n'est pas se tromper", () => {
  const b = page([l(M.LIRE, "chiffres", 7, jour(26, 1), { e: [6] }), l(M.LIRE, "chiffres", 7, jour(26, 2), { e: [6] }), l(M.LIRE, "chiffres", 7, jour(26, 3)),
    ...[4, 5, 10].map((i) => l(M.LIRE, "chiffres", 6, jour(26, i), { h: 1 })), ...[6, 7, 8].map((i) => l(M.LIRE, "chiffres", 3, jour(26, i))), l(M.LIRE, "chiffres", 2, jour(26, 9)),
    l(M.MANUSCRIT, "billes", 13, jour(26, 20), { v: 1 })]);
  const etat = (n) => b.nombres.cases[n - 1].etat;
  assert.deepEqual([etat(7), etat(6), etat(3), etat(2), etat(20)], ["rate", "revoir", "reussi", "non", "non"]);
  assert.deepEqual([b.nombres.confusions, b.nombres.envers, b.nombres.cases.length], [[{ attendu: 7, repondu: 6, fois: 2 }], [3], 20]);
});

test("toutes les façons de jouer et toutes les évaluations ont un nom, un conseil et des erreurs lisibles", () => {
  const h = hasard(9);
  for (const [c, { paliers }] of M.CLASSES.entries()) {
    for (const p of paliers) {
      for (const a of M.groupes(p, c).flatMap((g) => M.activites(p, g, c))) {
        if (a === M.COMPTER || a === M.TRACER) continue;
        for (const m of M.portes(c, a, p).filter((x) => x !== "ecoute")) {
          assert.ok(B.nomDeFacon(a, m) || M.portes(c, a, p).filter((x) => !x.endsWith("-tete")).length === 1, `${a} ${m} : sans nom`);
          assert.ok(B.conseiller(a, m, p, null), `${a} ${m} : sans conseil`);
        }
        const noms = E.pour(c, p, a).map(B.nomDeLEvaluation);
        assert.equal(new Set(noms).size, noms.length, `${a}, ${p} : ${noms}`);
        for (const e of E.pour(c, p, a)) {
          const [x] = page([], [evaluer(c, p, a, e.id, Array.from({ length: 10 }, (_, i) => i), jour(26), h)]).reprendre;
          assert.match(x.precis, /\d|pair/, e.id);
          assert.doesNotMatch(`${x.precis}${x.conseil}${x.nom}`, /undefined|NaN|null/, e.id);
        }
      }
    }
  }
});

test("le parcours de référence et le plus gros possible se lisent", () => {
  assert.equal(B.page(parcoursComplet()).evaluations.passees, 5);
  assert.ok(B.page(parcoursPire()));
});

test("l'aide demandée à chaque fois se dit, sans inventer d'erreur", () => {
  assert.equal(page(suite(M.LIRE, "chiffres", 26, 5, 5, { h: 1 })).reprendre[0].precis, "L’aide a servi 5 fois.");
});

test("l'addition posée : deux ou trois nombres reviennent entiers, et la retenue oubliée a son conseil", () => {
  const pose = (m, n, o, t, e = []) => ({ t, c: 1, a: M.COLONNES, p: 100, m, n, e, o });
  const journal = [pose("trois", 92, "28+8+56", jour(26, 1), [72]), pose("aposer", 34, "28+6", jour(26, 2), [88]), ...[3, 4, 5, 6].map((i) => pose("trois", 81, "46+7+28", jour(26, i), [61]))];
  assert.deepEqual(P.lignes(journal.reduce(P.noter, P.creer())), journal);
  const [x] = page(journal).reprendre;
  assert.equal(x.nom, "Je pose l’addition, trois nombres, jusqu’à 100");
  assert.equal(x.precis, "Pour 46 + 7 + 28, arrive à 61, 4 fois.");
  assert.match(x.conseil, /retenue/);
  assert.match(x.lien, /&a=25&m=trois&d=46287\.28568$/);
  // Les nombres du lien sont bien ceux que l'appli sait tirer.
  assert.ok([28568, 46287].every((k) => M.tirables(M.COLONNES, 100, "trois", 1).includes(k)));
  const ratee = page([], [evaluer(1, 100, M.COLONNES, "pose", [0, 1, 2], jour(26), hasard(5))]).reprendre[0];
  assert.ok(ratee.evaluation && ratee.justes === 7 && ratee.precis, JSON.stringify(ratee));
});

test("la soustraction posée : le calcul revient entier, et chaque erreur a son conseil", () => {
  const pose = (m, n, o, i, e = []) => ({ t: jour(26, i), c: 2, a: M.RETRAIT, p: 100, m, n, e, o });
  const journal = [pose("aposer", 36, "43−7", 1, [46]), ...[2, 3, 4, 5].map((i) => pose("aposer", 35, "54−19", i, [45]))];
  assert.deepEqual(P.lignes(journal.reduce(P.noter, P.creer())), journal);
  const [x] = page(journal).reprendre;
  assert.deepEqual([x.nom, x.precis], ["Je pose la soustraction, à poser, jusqu’à 100", "Pour 54 − 19, arrive à 45, 4 fois."]);
  assert.match(x.conseil, /dizaine cassée n’est plus là/);
  assert.match(x.lien, /&a=26&m=aposer&d=54019\.43007$/);
  assert.equal(page([1, 2, 3, 4, 5].map((i) => pose("posee", 26, "53−27", i, [0]))).reprendre[0].precis, "Pour 53 − 27, se trompe dans le calcul, 5 fois.");
  const conseil = (m, o, n, r) => B.conseiller(M.RETRAIT, m, 100, { n, r, o });
  assert.match(conseil("posee", "54−19", 35, 34), /^Casser une dizaine/);
  assert.match(conseil("posee", "58−13", 45, 44), /sans rien casser/);
  assert.match(conseil("aposer", "43−7", 36, 34), /^Casser une dizaine/);
  assert.match(B.conseiller(M.RETRAIT, "posee", 100, null), /les unités d’abord/);
  // Bon résultat, mais 44 − 18 posé au lieu de 43 − 17 : ce qui est écrit est vrai, et le conseil parle de la pose.
  const mal = { a: M.RETRAIT, m: "aposer", p: 100, n: 26, r: 26, o: "43−17" };
  assert.equal(B.ecrireErreur(mal), "43 − 17, bon résultat, mais opération mal posée");
  assert.match(B.conseiller(M.RETRAIT, "aposer", 100, mal), /^Reposer l’opération/);
  assert.equal(B.conseiller(M.COLONNES, "trois", 100, { n: 90, r: 90, o: "69+3+18" }), "Refaire l’opération ensemble et regarder la retenue.");
  assert.equal(page([1, 2, 3, 4, 5].map((i) => pose("aposer", 26, "43−17", i, [26]))).reprendre[0].precis, "Pour 43 − 17, opération mal posée, 5 fois.");
});

test("le nombre du jour : chaque case a son activité, son conseil et son exercice ; l'alerte dit la bonne", () => {
  const J = require("../outils/bouliers/rekenrek/mon_boulier/jour.js");
  for (const c of [0, 1, 2]) for (const p of M.CLASSES[c].paliers.filter((x) => x > 5)) for (const g of [...J.premieresPour(c, p), ...J.casesPour(c, p)]) {
    const ici = ["autrement", "partage"].includes(g) ? 10 : p;
    const [a, m] = B.jeuDuJour(g, c, ici);
    assert.deepEqual(J.aRetravailler({ r: { [`${g}|${p}`]: [20813, 2, 0, 20814] } }, c, ici), [a], `${g} ${c} ${p}`);
    assert.ok(M.portes(c, a, ici).includes(m) && M.tirables(a, ici, m, c).length, `${g} ${c} ${p} : ${m}`);
    assert.ok(B.conseiller(a, m, ici, null), `${g} : un conseil`);
  }
  const t = jour(27);
  const parcours = P.noterCarte(P.noter(P.creer(), l(M.LIRE, "chiffres", 13, t)), 1, { j: 20814, o: 1, p: 20, n: 13, g: ["construire", "double", "plus", "moins"], e: ["", "", "", ""], r: { "double|20": [20814, 2, 0, 20815], "plus|20": [20814, 1, 0, 20815] }, v: [13] }, t);
  const b = B.page(parcours);
  assert.deepEqual([b.reprendre.length, b.revoir.length], [0, 1]);
  assert.deepEqual([b.revoir[0].nom, b.revoir[0].jour, b.revoir[0].conseil], ["Les doubles, avec le boulier, jusqu’à 20".replace(", avec le boulier", B.nomDeFacon(M.DOUBLES, "billes") ? ", avec le boulier" : ""), "2026-12-27", "Pousser deux fois le même nombre, puis tout regarder."]);
  assert.match(b.revoir[0].lien, /#voir=1&c=1&p=20&a=13&m=billes$/);
});

test("la dernière séance : le nombre du jour fini, puis « Une autre carte » pas commencée, reste la dernière", () => {
  const cases = ["construire", "double", "plus", "moins"];
  const carte = (o, e, r) => ({ j: 20814, o, p: 20, n: 13, g: cases, e, r, v: [13] });
  const matin = P.noter(P.creer(), l(M.LIRE, "chiffres", 13, jour(27)));
  const plusTard = jour(27) + 300000;
  const finie = P.noterCarte(matin, 1, carte(1, [1, 1, 1, 1], { "double|20": [20814, 1, 0, 20817] }), plusTard);
  const suivante = P.noterCarte(finie, 1, carte(2, ["", "", "", ""], { "double|20": [20814, 1, 0, 20817] }), plusTard + 60000);
  assert.equal(P.cartesCommencees(suivante).length, 0);
  assert.deepEqual([B.page(suivante).derniere.nom, B.page(suivante).derniere.jour], ["Le nombre du jour", "2026-12-27"]);
  const apres = P.noter(suivante, l(M.LIRE, "chiffres", 14, plusTard + 120000));
  assert.equal(B.page(apres).derniere.nom, "Je lis, en chiffres");
});

test("je décompose et la table : l'erreur, le conseil et l'exercice disent la même question", () => {
  const cinq = (a, m, n, r, o) => page([1, 2, 3, 4, 5].map((i) => ({ t: jour(26, i), c: 0, a, p: 10, m, n, e: [r], ...(o ? { o } : {}) }))).reprendre[0];
  const vus = [
    [cinq(M.DECOMPOSER, "facons", 8, 7), "Je décompose, toutes les façons, jusqu’à 10", "Faire 8 sur deux rangées, a mis 7 billes, 5 fois.", /passer une seule bille/, /&a=27&m=facons&d=8$/],
    [cinq(M.DECOMPOSER, "rond", 3, 2, "5+?=8"), "Je décompose, le rond partagé, jusqu’à 10", "Pour 5 + ? = 8, a répondu 2, 5 fois.", /en cacher une partie/, /&a=27&m=rond&d=8005$/],
    [cinq(M.COUVERTS, "assiettes", 6, 5), "La table, une cuillère par assiette, jusqu’à 10", "Pour 6 assiettes, a pris 5 cuillères, 5 fois.", /redire le nombre/, /&a=28&m=assiettes&d=6$/],
    [cinq(M.COUVERTS, "chiffres", 6, 5), "La table, le nombre écrit, jusqu’à 10", "Pour 6 cuillères à rapporter, a pris 5 cuillères, 5 fois.", /Lire le nombre/, /&a=28&m=chiffres&d=6$/],
    [cinq(M.COUVERTS, "manque", 2, 7, "5+?=7"), "La table, ce qui manque, jusqu’à 10", "Pour 5 + ? = 7, a pris 7 cuillères, 5 fois.", /déjà posées/, /&a=28&m=manque&d=7005$/],
  ];
  vus.forEach(([x, nom, precis, conseil, lien]) => { assert.deepEqual([x.nom, x.precis], [nom, precis]); assert.match(x.conseil, conseil); assert.match(x.lien, lien); });
});

test("autant que : les canards de l'erreur, et l'exercice s'ouvre sur ce nombre", () => {
  const vue = (n, r, i) => ({ t: jour(26, i), c: 0, a: M.COMPARER, p: 10, m: "autant", n, e: [r] });
  const [x] = page([1, 2, 3, 4, 5].map((i) => vue(7, 6, i))).reprendre;
  assert.deepEqual([x.nom, x.precis], ["Je compare, autant, jusqu’à 10", "Autant que 7 canards, a choisi 6, 5 fois."]);
  assert.match(x.conseil, /canards/);
  assert.match(x.lien, /&a=6&m=autant&d=7$/);
  const ratee = page([], [evaluer(0, 10, M.COMPARER, "compare-autant", [0, 1, 2], jour(26), hasard(8))]);
  assert.match(ratee.reprendre[0].precis, /^Autant que \d+ canards?, a choisi \d+\.$/);
});

test("les problèmes en deux étapes : le calcul se retrouve, et s'arrêter en chemin a son conseil", () => {
  for (let k = 1; k < 40; k += 1) {
    const une = evaluer(1, 20, M.PROBLEMES, "problemes-etapes", [], jour(26), hasard(k));
    for (const q of une.q) {
      const [a, b, c] = q.x;
      const texte = B.ecrireErreur({ ...q, a: M.PROBLEMES, p: 20, r: 1 });
      const [, x, g1, y, g2, z] = /^(\d+) ([+−]) (\d+) ([+−]) (\d+), a répondu 1$/.exec(texte) || [];
      assert.deepEqual([x, y, z].map(Number), [a, b, c], texte);
      const milieu = a + (g1 === "+" ? b : -b);
      assert.equal(milieu + (g2 === "+" ? c : -c), q.n);
      assert.match(B.conseiller(M.PROBLEMES, "etapes", 20, { ...q, r: milieu }), /après le premier geste/);
      assert.match(B.conseiller(M.PROBLEMES, "etapes", 20, { ...q, r: 0 }), /en deux fois/);
    }
  }
  // « Faire ensemble » rouvre le calcul dont parle la phrase, mêmes nombres et mêmes gestes.
  const ratee = evaluer(1, 20, M.PROBLEMES, "problemes-etapes", [0, 1, 2], jour(26), hasard(3));
  const x = page([], [ratee]).reprendre[0];
  const premier = Number(/&d=(\d+)/.exec(x.lien)[1]);
  const s = M.nouvelleSerie(20, hasard(9), { activite: M.PROBLEMES, porte: "etapes", classe: 1, dabord: [premier] });
  const [, a, g1, b, g2, c] = /^Pour (\d+) ([+−]) (\d+) ([+−]) (\d+),/.exec(x.precis);
  assert.deepEqual([s.termes, s.gestes.replace(/-/g, "−")], [[a, b, c].map(Number), g1 + g2], x.precis);
  const entrainement = [1, 2, 3, 4, 5].map((i) => l(M.PROBLEMES, "etapes", 9, jour(26, i), { e: [12] }));
  assert.equal(page(entrainement).reprendre[0].precis, "En deux étapes : a répondu 12 au lieu de 9, 5 fois.");
});

// ---- La seconde relecture (25/12/2026) ----

test("« Faire ensemble » sur un calcul raté commence par ce calcul, à trou ou en table aussi", () => {
  const h = hasard(12);
  let vues = 0;
  for (const [c, { paliers }] of M.CLASSES.entries()) for (const p of paliers) for (const a of [M.AJOUTER, M.ENLEVER, M.TABLES, M.COLONNES, M.RETRAIT, M.DECOMPOSER, M.COUVERTS, M.DOUBLES, M.MOITIES]) {
    if (!Object.keys(M.MENUS).some((g) => M.activites(p, g, c).includes(a))) continue;
    for (const m of M.portes(c, a, p)) {
      const serie = M.nouvelleSerie(p, h, { activite: a, porte: m, classe: c });
      const o = M.ecriture(serie);
      const lignes = Array.from({ length: 5 }, (_, i) => ({ t: jour(26, i), c, a, p, m, n: serie.attendu, e: [serie.attendu + 1], o }));
      assert.match(page(lignes).reprendre[0].lien, new RegExp(`&d=${serie.tire}$`), `${o} ${m}`);
      vues += 1;
    }
  }
  assert.ok(vues > 40);
});

test("trop peu de réponses par façon de jouer, ou par nombre : on ne juge pas ; l'aide se voit à part", () => {
  const b = page([...suite(M.VOISIN, "avant", 25, 0, 3), ...suite(M.VOISIN, "apres", 26, 0, 2)]);
  assert.deepEqual([b.juge, b.reprendre], [false, []]);
  const deux = [1, 2].map((i) => l(M.LIRE, "chiffres", 7, jour(26, i), { e: [6] }));
  assert.equal(page(deux).nombres.cases[6].etat, "non");
  assert.equal(page([...deux, l(M.LIRE, "chiffres", 7, jour(26, 3), { e: [6] })]).nombres.cases[6].etat, "rate");
  assert.deepEqual(rangee(page([l(M.LIRE, "chiffres", 7, jour(26), { h: 1 }), ...deux]), "lis-chiffres").aidees, [true, false, false]);
});

test("les conseils et les phrases suivent l'erreur", () => {
  assert.doesNotMatch(B.conseiller(M.CONSTRUIRE, "oreille", 10, { n: 2, r: 3 }), /5 billes/);
  assert.match(B.conseiller(M.CONSTRUIRE, "oreille", 20, { n: 7, r: 8 }), /5 billes/);
  assert.doesNotMatch(B.conseiller(M.COLONNES, "posee", 100, { n: 45, r: 44, o: "23+22" }), /retenue/);
  assert.match(B.conseiller(M.COLONNES, "posee", 100, { n: 83, r: 73, o: "28+55" }), /retenue/);
  assert.doesNotMatch(B.conseiller(M.COLONNES, "aposer", 100, { n: 45, r: 35, o: "23+22" }), /retenue/);
  assert.equal(B.ecrireErreur({ a: M.COMPARER, m: "plus", p: 20, n: 8, r: 7 }), "le plus grand : a répondu 7 au lieu de 8");
  assert.equal(B.ecrireErreur({ a: M.DIZAINES, m: "dedans", p: 100, n: 2, r: 22, k: 22 }), "combien dans 22, a répondu 22");
});

test("une évaluation réussie ne se perd pas, même après des centaines d'essais", () => {
  const h = hasard(8);
  const sortes = M.CLASSES.flatMap(({ paliers }, c) => paliers.flatMap((p) => [...new Set(Object.keys(M.MENUS).flatMap((g) => M.activites(p, g, c)))].flatMap((a) => E.pour(c, p, a).map((e) => [c, p, a, e.id]))));
  let parcours = P.creer();
  const gagnees = sortes.slice(0, 100);
  gagnees.forEach(([c, p, a, id], i) => { parcours = P.noterEvaluation(parcours, evaluer(c, p, a, id, [], jour(1, i), h)); });
  sortes.forEach(([c, p, a, id], i) => { parcours = P.noterEvaluation(parcours, evaluer(c, p, a, id, [0, 1, 2, 3], jour(2, i), h)); });
  const restent = P.evaluations(parcours);
  assert.equal(restent.length, P.EVALUATIONS_MAX);
  assert.equal(restent.filter(E.reussie).length, 100);
});

test("une évaluation dont les nombres sont effacés ne casse pas la page", () => {
  const abimee = evaluer(1, 20, M.COMPARER, "compare", [0, 1, 2], jour(26), hasard(2));
  abimee.q.forEach((q) => { delete q.x; });
  assert.equal(rangee(page([], [abimee]), "compare").etat, "refaire");
  const e = E.pour(1, 20, M.COMPARER)[0];
  assert.equal(E.tirer(e, abimee.q, hasard(3)).length, 10);
});

test("« Faire ensemble » ouvre d'abord le calcul dont parle la phrase, et le conseil va avec", () => {
  const pose = (n, r, o, i) => ({ t: jour(26, i), c: 1, a: M.COLONNES, p: 100, m: "posee", n, e: [r], o });
  const [x] = page([pose(45, 44, "23+22", 1), pose(67, 66, "35+32", 2), pose(83, 73, "28+55", 3), pose(83, 73, "28+55", 4), pose(59, 58, "24+35", 5)]).reprendre;
  assert.match(x.precis, /28 \+ 55/);
  assert.match(x.conseil, /retenue/);
  assert.match(x.lien, /&d=28055\.23022\./);
});

test("deux nombres pris l'un pour l'autre : l'exercice commence par celui du conseil", () => {
  const h = hasard(6);
  const ratee = rate(evaluer(1, 20, M.CONSTRUIRE, "construis-oreille", [], jour(26), h), [[13, 12], [17, 13], [13, 17]]);
  const [x] = page([], [ratee]).reprendre;
  assert.match(x.conseil, /treize/);
  assert.match(x.lien, /&d=13\.17/);
  const [y] = page([[13, 12], [17, 13], [13, 17], [15, 14], [18, 17]].map(([n, r], i) => l(M.CONSTRUIRE, "oreille", n, jour(26, i), { e: [r] }))).reprendre;
  assert.match(y.conseil, /treize/);
  assert.match(y.lien, /&d=13\./);
});
