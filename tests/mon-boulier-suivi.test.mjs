import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { hasard, jouer, parcoursComplet, parcoursPire, PIRE, REFERENCE } from "../scripts/generer-parcours-reference-mon-boulier.mjs";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const P = require("../outils/bouliers/rekenrek/mon_boulier/parcours.js");
const lireJson = (chemin) => JSON.parse(readFileSync(chemin, "utf8"));
const lire = (chemin) => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");

// Chaque activité de chaque classe, avec chacune de ses portes, avec et sans le boulier.
function* situations() {
  for (const [c, { paliers }] of M.CLASSES.entries()) {
    for (const p of paliers) {
      for (const menu of M.groupes(p, c)) {
        for (const a of M.activites(p, menu, c)) {
          for (const m of M.portes(c, a, p)) {
            if (a === M.COMPTER || m === "ecoute") continue; // sans question posée
            yield { c, p, a, m };
            if (M.SANS_BOULIER.includes(a) && !m.endsWith("-tete")) yield { c, p, a, m: `${m}-tete` };
          }
        }
      }
    }
  }
}

test("toutes les portes et tous les paliers de l'appli ont leur rang ; une porte nouvelle s'ajoute à la fin de PORTES", () => {
  const manquantes = new Set(["seul", "ecoute"].filter((m) => !P.PORTES.includes(m)));
  for (const { p, m } of situations()) {
    if (!P.PORTES.includes(m)) manquantes.add(m);
    assert.ok(P.PALIERS.includes(p), `palier ${p}`);
  }
  assert.deepEqual([...manquantes], []);
  assert.equal(new Set(P.PORTES).size, P.PORTES.length);
  // Le rang est dans les réponses déjà enregistrées : cette liste ne se réordonne pas.
  assert.deepEqual([P.PORTES[0], P.PORTES[32], P.PORTES[43], P.PORTES.indexOf("toutes-tete")], ["seul", "lire", "flash-5", 95]);
});

test("aller et retour : le journal de chaque activité revient à l'identique, calcul et erreurs compris", () => {
  const h = hasard(7);
  let instant = new Date(2026, 11, 26, 9, 0, 0).getTime();
  let vues = 0;
  for (const { c, p, a, m } of situations()) {
    // La page garde la porte « -tete » dans le journal, la série ne la reçoit que sans le suffixe pour les calculs.
    const tete = M.SANS_BOULIER.includes(a);
    const serie = M.nouvelleSerie(p, h, { activite: a, porte: tete ? m.replace("-tete", "") : m });
    for (let q = 0; q < 5; q += 1) {
      instant += 5000;
      const journal = [];
      jouer(journal, serie, c, q % 3, instant, h, q > 2); // les deux dernières fois, l'aide
      journal.forEach((l) => { l.m = m; });
      const rendu = P.lignes(journal.reduce(P.noter, P.creer()));
      assert.deepEqual(rendu, journal, JSON.stringify(journal));
      M.questionSuivante(serie, h);
      vues += 1;
    }
  }
  assert.ok(vues > 500);
});

test("le bilan de l'enfant est le même, lu dans l'appareil ou dans le suivi", () => {
  const parcours = parcoursComplet();
  const journal = P.lignes(parcours);
  assert.deepEqual(M.bilan(M.relireJournal(M.ecrireJournal(journal))), M.bilan(journal));
  const r = P.resumeProf(parcours);
  const questions = journal.filter((l) => l.a !== M.COMPTER); // « Je compte » n'est pas une question
  assert.ok(questions.length < journal.length);
  assert.equal(r.questions, questions.length);
  assert.equal(r.justes, questions.filter((l) => !l.e.length && !l.h).length);
  assert.deepEqual([r.jours, r.dernier], [5, "2027-01-02"]);
  assert.equal(P.resumeTuile(parcours).texte, `${r.justes} bonnes réponses`);
  assert.deepEqual(P.resumeTuile(P.creer()), { vide: true, justes: 0, texte: "" });
});

test("deux appareils : la fusion ne perd rien, ne double rien, et ne dépend pas de l'ordre", () => {
  const h = hasard(3);
  const lignes = [];
  const serie = M.nouvelleSerie(10, h, { activite: M.LIRE, porte: "chiffres" });
  for (let i = 0; i < 60; i += 1) {
    jouer(lignes, serie, 0, i % 7 === 0 ? 1 : 0, new Date(2026, 11, 26 + (i % 4), 9, i, 0).getTime(), h);
    M.questionSuivante(serie, h);
  }
  const de = (liste) => liste.reduce(P.noter, P.creer());
  const [a, b, tout] = [de(lignes.slice(0, 40)), de(lignes.slice(25)), de(lignes)];
  assert.deepEqual(P.fusionner(a, b), P.fusionner(b, a));
  assert.deepEqual(P.fusionner(a, b).reponses, tout.reponses);
  assert.deepEqual(P.fusionner(tout, tout), tout);
  // La même question, une erreur de plus : l'état d'après gagne.
  const une = { t: lignes[0].t, c: 0, a: M.LIRE, p: 10, m: "chiffres", n: 7, e: [6] };
  const deux = { ...une, e: [6, 8] };
  assert.deepEqual(P.lignes(P.fusionner(de([deux]), de([une]))), [deux]);
  // L'aide demandée après une erreur : la même question, comptée une fois, ni juste ni fausse.
  const aidee = { ...une, h: 1 };
  assert.deepEqual(P.lignes(P.fusionner(de([aidee]), de([une]))), [aidee]);
  assert.deepEqual(Object.values(de([{ ...une, e: [], h: 1 }]).carnet), [[1, 0]]);
  // Le professeur a remis à zéro : son époque gagne en bloc.
  assert.deepEqual(P.fusionner({ ...P.creer(), epoque: 3 }, tout), { ...P.creer(), epoque: 3 });
});

test("ce qui est abîmé ou d'une autre version est écarté, jamais rendu", () => {
  for (const faux of [null, 3, "x", [], {}, { version: 2, epoque: 9, reponses: { 1: [1, 2] } }, { version: 1, reponses: [], carnet: "x" }, { version: 1, carnet: { 20813: [3, 9], 0: [1, 1], x: [2, 1] } }]) {
    assert.deepEqual(P.normaliser(faux), P.creer());
  }
  const p = parcoursComplet();
  const abime = structuredClone(p);
  abime.reponses[1][6] = -4;
  assert.equal(P.lignes(abime).length, P.lignes(p).length - 1);
  const inconnue = structuredClone(p);
  inconnue.reponses[1][2] = 999999; // une porte d'une version à venir
  assert.equal(P.lignes(inconnue).length, P.lignes(p).length - 1);
});

test("les plus anciennes réponses sortent, le carnet des jours garde le compte", () => {
  const pire = parcoursPire();
  assert.equal(P.lignes(pire).length, 2000);
  const ligne = { t: new Date(2027, 11, 1, 9, 0, 0).getTime(), c: 0, a: M.LIRE, p: 10, m: "chiffres", n: 7, e: [] };
  const apres = P.noter(pire, ligne);
  assert.equal(P.lignes(apres).length, 2000);
  assert.deepEqual(P.lignes(apres).at(-1), ligne);
  assert.equal(P.resumeProf(apres).jours, 300);
});

test("les parcours de référence du serveur sont à jour", () => {
  assert.deepEqual(lireJson(REFERENCE), parcoursComplet());
  assert.deepEqual(lireJson(PIRE), parcoursPire());
});

test("rien d'autre que des nombres ne part : ni prénom, ni texte, ni voix, ni tracé", () => {
  const feuilles = (x) => (x && typeof x === "object" ? Object.values(x).flatMap(feuilles) : [x]);
  const envoye = P.pourServeur({ ...parcoursComplet(), prenom: "Léa", trace: [[1, 2]] });
  assert.deepEqual(Object.keys(envoye), ["version", "epoque", "reponses", "carnet"]);
  assert.ok(feuilles(envoye).every(Number.isInteger));
});

test("le bilan du professeur : rien n'est affirmé avec trop peu de réponses ; acquise, bloque, nombres ratés et réussis, chiffres à l'envers", () => {
  const jour = (j, i) => new Date(2026, 11, j, 9, 0, i).getTime();
  const l = (a, n, i, plus = {}, m = "chiffres", j = 26) => ({ t: jour(j, i), c: 0, a, p: 10, m, n, e: [], ...plus });
  assert.deepEqual(P.bilanProf([]).nombres, { rates: [], reussis: [] });
  assert.equal(P.bilanProf([]).suite, "");

  // Quatre erreurs de suite : trop peu pour dire que ça bloque.
  const quatre = [1, 2, 3, 4].map((n) => l(M.LIRE, n, n, { e: [9] }));
  assert.deepEqual([P.bilanProf(quatre).competences[0].etat, P.bilanProf(quatre).bloque.length], ["peu", 0]);
  assert.equal(P.bilanProf([...quatre, l(M.LIRE, 5, 5, { h: 1 })]).bloque[0].phrase, "Lire un nombre, jusqu’à 10");

  // Dix justes en un jour : en cours ; revenues un autre jour : acquise.
  const dix = Array.from({ length: 10 }, (_, i) => l(M.LIRE, i + 1, i));
  assert.equal(P.bilanProf(dix).competences[0].etat, "encours");
  const deuxJours = P.bilanProf([l(M.LIRE, 1, 0, {}, "chiffres", 25), ...dix]);
  assert.deepEqual(deuxJours.sait.map((e) => e.phrase), ["Lire un nombre, jusqu’à 10"]);

  // Trois réponses à un autre niveau n'effacent pas ce qui est acquis.
  assert.equal(P.bilanProf([l(M.LIRE, 1, 0, {}, "chiffres", 25), ...dix, ...[1, 2, 3].map((n) => l(M.LIRE, n, 50 + n, { p: 5, h: 1 }))]).competences[0].etat, "acquise");

  // Chaque départ se juge à part, et le conseil suit l'étape qui bloque.
  const cinq = [25, 26].flatMap((j) => Array.from({ length: 5 }, (_, i) => l(M.CONTINUER, 6 + i, i, {}, "cinq", j)));
  const r = P.bilanProf([...cinq, ...Array.from({ length: 6 }, (_, i) => l(M.CONTINUER, 13, 100 + i, { e: [12] }, "dix"))]);
  assert.deepEqual([r.sait[0].phrase, r.bloque[0].phrase], ["Repartir de 5", "Repartir de 10"]);
  assert.match(r.suite, /à partir de 10/);
  assert.ok(!r.pasVues.some((x) => x.cle === "calculer"), "le calcul n'est pas annoncé en grande section");

  // Raté deux fois sur trois : souvent raté ; une seule erreur ne suffit pas ; demander l'aide n'est pas se tromper.
  const n = P.bilanProf([l(M.LIRE, 7, 1, { e: [6] }), l(M.LIRE, 7, 2, { e: [8] }), l(M.LIRE, 7, 3), ...[11, 12].map((i) => l(M.LIRE, 6, i, { h: 1 })), l(M.LIRE, 8, 4, { e: [9] }), ...[5, 6, 7].map((i) => l(M.LIRE, 3, i))]).nombres;
  assert.deepEqual(n, { rates: [{ n: 7, fois: 2, sur: 3 }], reussis: [3] });

  assert.equal(P.bilanProf([l(M.MANUSCRIT, 63, 1, { v: 3 }, "billes"), l(M.MANUSCRIT, 13, 2, { v: 1 }, "billes")]).competences[0].mesure, "À l’envers : le 3 (2 fois), le 6.");
  assert.equal(P.enSuites([1, 2, 3, 5, 7, 8]), "1 à 3, 5, 7, 8");
});

test("un jeu réussi ne dit rien des autres jeux de sa compétence, et un jeu qui bloque se voit toujours", () => {
  const serie = (a, m, j, debut, justes, sur) => Array.from({ length: sur }, (_, i) => ({ t: new Date(2026, 11, j, 9, 0, debut + i).getTime(), c: 2, a, p: 20, m, n: 5, e: i < justes ? [] : [4] }));
  const pair = [...serie(M.PARITE, "nombre", 25, 0, 4, 4), ...serie(M.PARITE, "nombre", 26, 0, 6, 6)];
  const seul = P.bilanProf(pair);
  assert.deepEqual(seul.sait.map((e) => e.phrase), ["Pair ou impair, jusqu’à 20"]);
  assert.equal(seul.competences[0].etat, "encours");
  const deux = P.bilanProf([...serie(M.CACHEES, "billes", 24, 0, 0, 5), ...pair]);
  assert.deepEqual([deux.competences[0].etat, deux.bloque.map((e) => e.phrase)], ["bloque", ["Billes cachées, jusqu’à 20"]]);
  assert.equal(deux.suite, "« Billes cachées », avec des nombres plus petits.");
  const enlever = P.bilanProf(serie(M.ENLEVER, "seul", 26, 0, 1, 1));
  assert.deepEqual([enlever.suite, enlever.juge], ["Continuer « J’enlève », jusqu’à 20, avec le boulier.", false]);
});

// Un appareil d'élève sans navigateur : `serveur` répond à chaque lecture ou envoi.
const CODE = "ABCDEF";
function stockage(depart = {}) {
  const m = new Map(Object.entries(depart));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i], get length() { return m.size; } };
}
const reponse = (donnees) => ({ status: 200, headers: { get: () => null }, json: async () => ({ ok: true, version_min: 1, ...donnees }) });
const attendre = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const ligneA = (n, i, plus = {}) => ({ t: new Date(2026, 11, 26, 9, 0, i).getTime(), c: 0, a: M.LIRE, p: 10, m: "chiffres", n, e: [], ...plus });

test("deux onglets du même élève : aucun n'efface les réponses de l'autre", () => {
  const local = stockage();
  const onglet = () => P.creerClient({ stockage: () => local, stockageSession: () => stockage({ [P.CLE_CODE]: CODE }), fetch: async () => { throw new Error("hors ligne"); }, navigator: {} });
  const a = onglet();
  const b = onglet();
  a.sauverParcours(P.noter(a.parcours, ligneA(5, 1)));
  b.sauverParcours(P.noter(b.parcours, ligneA(7, 2)));
  assert.deepEqual(P.lignes(P.charger(local, CODE)).map((l) => l.n), [5, 7]);
  a.quitterSuivi();
  b.quitterSuivi();
});

test("fermer pendant un envoi : la réponse arrivée depuis reste à envoyer, même si le navigateur refuse le paquet", async () => {
  const envois = [];
  const c = P.creerClient({
    stockage: ((s) => () => s)(stockage()), stockageSession: ((s) => () => s)(stockage({ [P.CLE_CODE]: CODE })), navigator: { sendBeacon: () => false },
    fetch: (url, o) => {
      const corps = JSON.parse(o.body);
      if (!corps.parcours) return Promise.resolve(reponse(corps.lire ? { existe: false } : { prenom: "Léa" }));
      return new Promise((r) => envois.push({ n: P.lignes(corps.parcours).length, finir: (revision) => r(reponse({ revision })) }));
    },
  });
  c.demarrerSuivi();
  await c.pret();
  c.sauverParcours(P.noter(c.parcours, ligneA(5, 1)));
  c.envoyerMaintenant();
  c.sauverParcours(P.noter(c.parcours, ligneA(7, 2)));
  c.envoyerAvantDeFermer();
  assert.deepEqual(envois.map((e) => e.n), [1, 2], "refusé par sendBeacon, le paquet part autrement");
  envois[0].finir(1);
  await attendre();
  assert.equal(c.sync.dirty, true);
  assert.equal(envois.length, 3, "la page vit encore : la suite repart");
  c.quitterSuivi();
});

test("des réponses venues du serveur pendant une question ne prennent pas son deuxième essai", () => {
  let recu = null;
  let parcours = P.creer();
  const fenetre = {
    MonBoulier: M, MonBoulierParcours: P, localStorage: stockage(),
    MonBoulierSuivi: { creer: (o) => { recu = o.surParcours; return { actif: () => true, lire: () => parcours, ecrire: (p) => { parcours = p; } }; } },
  };
  new Function("window", lire("outils/bouliers/rekenrek/mon_boulier/memoire.js"))(fenetre);
  const memoire = fenetre.MonBoulierMemoire;
  const serie = M.nouvelleSerie(10, hasard(3), { activite: M.LIRE, porte: "chiffres" });
  const contexte = { c: 0, a: M.LIRE, m: "chiffres" };
  const faux = [0, 1].map((i) => (serie.attendu + 1 + i) % 11);
  M.repondre(serie, faux[0]);
  memoire.noterReponse(serie, contexte, faux[0]);
  const ailleurs = { ...ligneA(4, 0, { e: [3] }), t: Date.now() + 60000 };
  parcours = P.noter(parcours, ailleurs);
  recu();
  M.repondre(serie, faux[1]);
  memoire.noterReponse(serie, contexte, faux[1]);
  assert.deepEqual(P.lignes(parcours).map((l) => l.e), [faux, [3]]);
  // Le professeur a remis à zéro pendant la question : rien ne casse.
  parcours = P.creer();
  recu();
  memoire.noterAide(serie, contexte);
  assert.equal(P.lignes(parcours).length, 1);
});

test("chaque activité où l'on répond a sa compétence, une seule", () => {
  const rangees = P.COMPETENCES.flatMap((x) => x.activites);
  assert.equal(new Set(rangees).size, rangees.length);
  assert.deepEqual(P.ACTIVITES.map((_, a) => a).filter((a) => !rangees.includes(a)), [M.COMPTER, M.TRACER]);
});

test("un chiffre à l'envers suit sa réponse, sans compter d'erreur", () => {
  const h = hasard(5);
  const journal = [];
  const serie = M.nouvelleSerie(20, h, { activite: M.MANUSCRIT, porte: "billes" });
  serie.miroir = 1;
  jouer(journal, serie, 1, 0, new Date(2026, 11, 26, 9).getTime(), h);
  assert.deepEqual([journal[0].v, journal[0].e], [1, []]);
  M.questionSuivante(serie, h);
  jouer(journal, serie, 1, 1, new Date(2026, 11, 26, 9, 1).getTime(), h);
  serie.miroir = 3;
  const deux = structuredClone(journal);
  deux[1].v = 3;
  assert.equal(journal[1].v, undefined);
  assert.deepEqual(M.relireJournal(M.ecrireJournal(deux)), deux);
  const parcours = deux.reduce(P.noter, journal.reduce(P.noter, P.creer()));
  assert.deepEqual(P.lignes(parcours), deux);
  assert.deepEqual(Object.values(parcours.carnet), [[2, 1]]);
});

test("les noms des activités de Ma classe sont ceux de l'appli, à leur numéro", () => {
  const noms = JSON.parse(lire("outils/bouliers/rekenrek/mon_boulier/appli.js").match(/^ {6}activites: (\[.*\]),$/m)[1]);
  assert.deepEqual([...P.ACTIVITES], noms);
  assert.equal(noms.length, M.MANUSCRIT + 1);
});

test("la page lit le billet avant tout, puis charge le moteur du suivi avant la mémoire", () => {
  const page = lire("outils/bouliers/rekenrek/mon_boulier.html");
  const ordre = ["MATHSGO_ENTREE", "mon-espace-fenetre.js", "mon_boulier/core.js", "mon_boulier/parcours.js", "code-en-cases.js", "mon_boulier/suivi.js", "mon_boulier/memoire.js", "mon_boulier/appli.js"].map((m) => page.indexOf(m));
  assert.ok(ordre.every((i, k) => i > 0 && (!k || i > ordre[k - 1])), String(ordre));
  assert.equal(new Set([...page.matchAll(/mon_boulier\/[a-z]+\.(?:js|css)\?v=([\w-]+)/g)].map((m) => m[1])).size, 1, "une seule version");
});
