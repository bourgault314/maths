import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { evaluer, hasard, jouer, parcoursComplet, parcoursPire, PIRE, REFERENCE } from "../scripts/generer-parcours-reference-mon-boulier.mjs";

const require = createRequire(import.meta.url);
const M = require("../outils/bouliers/rekenrek/mon_boulier/core.js");
const E = require("../outils/bouliers/rekenrek/mon_boulier/evaluations.js");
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
  // Une classe de plus dans core.js : CLASSES de parcours.js doit suivre, sinon ses réponses ne partent pas.
  const derniere = M.CLASSES.length - 1;
  const une = (c) => P.lignes(P.noter(P.creer(), { t: 1798000000000, c, a: M.LIRE, p: 10, m: "chiffres", n: 7, e: [] })).length;
  assert.deepEqual([une(derniere), une(derniere + 1)], [1, 0]);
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
  assert.deepEqual([r.jours, r.dernier], [7, "2027-01-04"]);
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

test("une copie plus ancienne garde les réponses d'une appli plus récente, sans les montrer", () => {
  const recente = parcoursComplet();
  const jour = 20900;
  const nouvelles = [[jour, 100, ((P.PORTES.length + 2) * 8 + 1) * 160 + P.ACTIVITES.length * 4, 708, 0, 0], [jour, 110, 161 * 4 + P.ACTIVITES.length * 4, 708, 9, 0]];
  recente.reponses[1].push(...nouvelles.flat());
  const evaluation = [jour, 120, ((P.EVALUATIONS.length + 1) * 8 + 1) * 4, 8 * 21 + 10, ...Array(10).fill([(P.PORTES.length + 2) * 101 + 7, 7, 0, 0, 0]).flat()];
  recente.evaluations[1] = [...(recente.evaluations[1] || []), ...evaluation];
  const texte = (p) => JSON.stringify(P.pourServeur(p));
  const contient = (p) => [...nouvelles, evaluation].every((r) => texte(p).includes(r.join(",")));
  assert.equal(P.lignes(recente).length, P.lignes(parcoursComplet()).length);
  assert.equal(P.evaluations(recente).length, P.evaluations(parcoursComplet()).length);
  assert.ok(contient(recente));
  // L'onglet ancien note une réponse, puis fusionne avec le serveur : rien ne se perd.
  const apres = P.noter(recente, { t: P.lignes(recente).at(-1).t + 9000, c: 0, a: M.LIRE, p: 10, m: "chiffres", n: 7, e: [] });
  assert.ok(contient(apres) && contient(P.fusionner(apres, parcoursComplet())) && contient(P.fusionner(parcoursComplet(), apres)));
  assert.equal(P.lignes(apres).length, P.lignes(recente).length + 1);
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
  assert.deepEqual(Object.keys(envoye), ["version", "epoque", "reponses", "evaluations", "carnet", "cartes", "boites", "vus"]);
  assert.ok(feuilles(envoye).every(Number.isInteger));
});

test("les évaluations : la liste figée est celle de l'appli, et chacune revient à l'identique", () => {
  // Le rang est dans ce qui est enregistré : une évaluation nouvelle s'ajoute à la fin.
  assert.deepEqual([...P.EVALUATIONS], E.EVALUATIONS.map((e) => e.id));
  assert.deepEqual(E.FACONS.filter((m) => !P.PORTES.includes(m)), []);
  assert.equal(E.REGLE.questions, P.QUESTIONS_MAX);
  const h = hasard(11);
  let instant = new Date(2026, 11, 26, 9).getTime();
  let toutes = P.creer();
  let combien = 0;
  for (const [c, { paliers }] of M.CLASSES.entries()) {
    for (const p of paliers) {
      for (const a of M.groupes(p, c).flatMap((menu) => M.activites(p, menu, c))) {
        for (const e of E.pour(c, p, a)) {
          const une = evaluer(c, p, a, e.id, [0, 4, 9], (instant += 61000), h);
          assert.deepEqual(P.evaluations(P.noterEvaluation(P.creer(), une)), [une], e.id);
          toutes = P.noterEvaluation(toutes, une);
          combien += 1;
        }
      }
    }
  }
  assert.ok(combien <= P.EVALUATIONS_MAX, "une réussite à chaque évaluation de l'appli tient, du début à la fin");
  assert.equal(P.evaluations(toutes).length, combien);
});

test("une évaluation est à part : ni question d'entraînement, ni perdue entre deux appareils, et une ligne abîmée s'écarte seule", () => {
  const h = hasard(12);
  const a = evaluer(0, 10, M.CONSTRUIRE, "construis-oreille", [0, 1, 2], new Date(2026, 11, 26, 9).getTime(), h);
  const b = evaluer(0, 10, M.LIRE, "lis-chiffres", [], new Date(2026, 11, 27, 9).getTime(), h);
  const [pa, pb] = [P.noterEvaluation(P.creer(), a), P.noterEvaluation(P.creer(), b)];
  assert.deepEqual(P.fusionner(pa, pb), P.fusionner(pb, pa));
  const deux = P.fusionner(pa, pb);
  assert.deepEqual(P.evaluations(deux), [a, b]);
  assert.deepEqual(P.fusionner(deux, deux), deux);
  assert.equal(P.estVide(pa), false);
  const r = P.resumeProf(deux);
  assert.deepEqual([r.questions, r.jours, r.dernier], [0, 2, "2026-12-27"]);
  assert.deepEqual(P.resumeSuivi(deux, "2026-12-27").jours.map((j) => j.lignes[0]), [
    { questions: 0, justes: 0, evaluations: 1, reussies: 0 }, { questions: 0, justes: 0, evaluations: 1, reussies: 1 }]);
  // Une réponse notée ensuite ne touche pas aux évaluations.
  assert.deepEqual(P.evaluations(P.noter(deux, { t: b.t, c: 0, a: M.LIRE, p: 10, m: "chiffres", n: 7, e: [] })), [a, b]);
  const abime = structuredClone(deux);
  abime.evaluations[1][4] = 99999;
  assert.deepEqual(P.evaluations(abime), [b]);
});

test("trop d'évaluations : la dernière et la dernière réussie de chacune restent", () => {
  const h = hasard(13);
  const jour = (i) => new Date(2026, 8, 1, 8, i).getTime();
  const reussie = evaluer(0, 10, M.LIRE, "lis-chiffres", [], jour(0), h);
  const seule = evaluer(0, 10, M.FLASH, "flash", [1, 2, 3], jour(1), h);
  let parcours = [reussie, seule].reduce(P.noterEvaluation, P.creer());
  for (let i = 0; i < P.EVALUATIONS_MAX + 20; i += 1) parcours = P.noterEvaluation(parcours, evaluer(0, 10, M.LIRE, "lis-chiffres", [0, 1, 2], jour(2 + i), h));
  const gardees = P.evaluations(parcours);
  assert.equal(gardees.length, P.EVALUATIONS_MAX);
  assert.deepEqual(gardees.slice(0, 2), [reussie, seule]);
});

test("un exercice ouvert depuis Ma classe : l'adresse dit lequel, et la mémoire ne lit ni ne garde rien", () => {
  const adresse = new URL(P.lienDe({ c: 1, p: 20, a: M.CONSTRUIRE, m: "oreille", dabord: [13, 16] }));
  assert.equal(adresse.hash, "#voir=1&c=1&p=20&a=1&m=oreille&d=13.16");
  const appareil = stockage({ "mathsgo-mon-boulier-journal": "[]" });
  const fenetre = {
    MonBoulier: M, MonBoulierEvaluations: E, MonBoulierParcours: P, localStorage: appareil, MON_BOULIER_VOIR: { voir: "1" },
    MonBoulierSuivi: { creer: () => { throw new Error("l'élève de l'onglet ne doit pas être reconnu"); } },
  };
  new Function("window", lire("outils/bouliers/rekenrek/mon_boulier/memoire.js"))(fenetre);
  const memoire = fenetre.MonBoulierMemoire;
  const serie = M.nouvelleSerie(10, hasard(3), { activite: M.LIRE, porte: "chiffres" });
  M.repondre(serie, serie.attendu);
  memoire.noterReponse(serie, { c: 0, a: M.LIRE, m: "chiffres" }, serie.attendu);
  memoire.noterEvaluation(evaluer(0, 10, M.LIRE, "lis-chiffres", [], Date.now(), hasard(1)));
  memoire.garderReglages({ classe: 1 });
  assert.equal(memoire.suivie(), false);
  assert.deepEqual([appareil.length, appareil.getItem("mathsgo-mon-boulier-journal")], [1, "[]"]);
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
    stockage: ((s) => () => s)(stockage()), stockageSession: ((s) => () => s)(stockage({ [P.CLE_CODE]: CODE, "mathsgo-suivi-dernier-geste": String(Date.now()) })), navigator: { sendBeacon: () => false },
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
    MonBoulier: M, MonBoulierEvaluations: E, MonBoulierParcours: P, localStorage: stockage(),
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

test("le nombre du jour d'une élève suivie va dans son parcours, jamais sur l'appareil ; sans code, l'inverse", () => {
  const garde = { j: 20814, o: 1, p: 10, n: 7, g: ["construire", "double", "completer", "voisins"], e: ["juste", "", "", ""], r: { "construire|10": [20814, 0, 1, 20817] }, v: [7] };
  const ouvrir = (actif) => {
    const appareil = stockage();
    const etat = { parcours: P.creer() };
    const fenetre = { MonBoulier: M, MonBoulierEvaluations: E, MonBoulierParcours: P, localStorage: appareil,
      MonBoulierSuivi: { creer: (o) => { etat.recu = o.surParcours; return { actif: () => actif, attente: () => false, lire: () => etat.parcours, ecrire: (p) => { etat.parcours = p; } }; } } };
    const charger = () => { new Function("window", lire("outils/bouliers/rekenrek/mon_boulier/memoire.js"))(fenetre); return fenetre.MonBoulierMemoire; };
    return { appareil, etat, charger };
  };
  const suivie = ouvrir(true);
  suivie.charger().noterCarteDuJour(0, garde);
  assert.deepEqual(P.carteDuJour(suivie.etat.parcours, 0), garde);
  assert.equal(suivie.appareil.getItem("mathsgo-mon-boulier-jour"), null);
  assert.deepEqual(suivie.charger().carteDuJour(0), garde);
  // Le professeur a remis à zéro : la carte part aussi.
  const memoire = suivie.charger();
  suivie.etat.parcours = P.creer();
  suivie.etat.recu();
  assert.equal(memoire.carteDuJour(0), null);
  const libre = ouvrir(false);
  libre.charger().noterCarteDuJour(0, garde);
  assert.deepEqual(libre.etat.parcours, P.creer());
  assert.deepEqual(libre.charger().carteDuJour(0), garde);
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
  assert.equal(noms.length, M.COUVERTS + 1);
});

test("la page lit le billet avant tout, puis charge le moteur du suivi avant la mémoire", () => {
  const page = lire("outils/bouliers/rekenrek/mon_boulier.html");
  const ordre = ["MATHSGO_ENTREE", "mon-espace-fenetre.js", "mon_boulier/core.js", "mon_boulier/evaluations.js", "mon_boulier/jour.js", "mon_boulier/parcours.js", "code-en-cases.js", "mon_boulier/suivi.js", "mon_boulier/memoire.js", "mon_boulier/appli.js"].map((m) => page.indexOf(m));
  assert.ok(ordre.every((i, k) => i > 0 && (!k || i > ordre[k - 1])), String(ordre));
  assert.equal(new Set([...page.matchAll(/mon_boulier\/[a-z]+\.(?:js|css)\?v=([\w-]+)/g)].map((m) => m[1])).size, 1, "une seule version");
});

test("le nombre du jour : sa carte et ses boîtes se rangent, se relisent et se fusionnent", () => {
  const J = require("../outils/bouliers/rekenrek/mon_boulier/jour.js");
  const tout = [0, 1, 2].flatMap((c) => M.CLASSES[c].paliers.filter((p) => p > 5).flatMap((p) => [...J.premieresPour(c, p), ...J.casesPour(c, p)].map((g) => [c, `${g}|${p}`])));
  assert.deepEqual([...new Set(tout.map(([, cle]) => cle.split("|")[0]))].filter((g) => !P.CASES_DU_JOUR.includes(g)), [], "une case nouvelle s'ajoute à la fin de CASES_DU_JOUR");
  for (const c of [0, 1, 2]) assert.ok(tout.filter(([x]) => x === c).length <= P.BOITES_MAX);

  // Une vraie carte, écrite puis relue par jour.js.
  const evaluations = tout.filter(([c]) => c === 1).flatMap(([c, cle]) => { const [g, p] = cle.split("|"); return J.evaluationsDe(g, Number(p), c); }).map(([e, p]) => ({ c: 1, p, e, s: 8, q: Array(10).fill({ r: null }) }));
  const jour = 20814, midi = new Date(2026, 11, 27, 12, 0, 0).getTime();
  const carte = J.carte({ classe: 1, evaluations, jour });
  J.avancer(carte, false);
  const garde = J.garder(carte);
  const un = P.noterCarte(P.creer(), 1, garde, midi);
  assert.deepEqual(P.carteDuJour(un, 1), garde);
  assert.deepEqual(J.garder(J.depuis(P.carteDuJour(un, 1), 1)), garde);
  assert.deepEqual([P.carteDuJour(un, 0), P.carteDuJour(P.creer(), 1), P.carteDuJour(null, 1)], [null, null, null]);
  assert.deepEqual(P.normaliser(JSON.parse(JSON.stringify(un))), un);
  assert.deepEqual(P.noter(un, ligneA(5, 1)).cartes, un.cartes, "une réponse d'entraînement n'y touche pas");

  const alerteDe = (etat) => P.noterCarte(P.creer(), 1, { ...garde, r: { "double|10": [jour, etat, 0, jour + 1] } }, midi);

  // Deux appareils : la carte avancée reste devant une carte vide ouverte plus tard ; une réussite du soir passe après l'échec du matin.
  const vide = P.noterCarte(P.creer(), 1, { ...garde, e: ["", "", "", ""], r: {} }, midi + 60000);
  assert.deepEqual(P.fusionner(un, vide), P.fusionner(vide, un));
  assert.deepEqual(P.carteDuJour(P.fusionner(un, vide), 1), garde);
  const [cle] = Object.keys(garde.r);
  const soir = P.noterCarte(un, 1, { ...garde, r: { [cle]: [jour, 0, 0, jour + 1] } }, midi + 3600000);
  assert.deepEqual(P.fusionner(un, soir), P.fusionner(soir, un));
  assert.equal(P.carteDuJour(P.fusionner(soir, un), 1).r[cle][1], 0);

  // Une carte se garde entière : la plus avancée, puis la dernière touchée. « Une autre carte » passe devant celle d'avant, même finie.
  const boite = "double|10";
  const poser = (o, n, e, t, r = {}) => P.noterCarte(P.creer(), 1, { ...garde, o, n, e, r, v: [n] }, midi + t);
  const [n1, n2, n3] = [20, 30, 40];
  const [vide1, deux, manquee, finie] = [["", "", "", ""], ["juste", "juste", "", ""], ["juste", "montre", "", ""], ["juste", "juste", "juste", "juste"]];
  const cartes = [poser(1, n1, deux, 0), poser(1, n1, manquee, 5000), poser(1, n1, finie, 0), poser(2, n2, vide1, 9000), poser(3, n3, vide1, 9500), poser(2, n1, deux, 100), P.creer(),
    ...[[0, 0], [1, 60000], [2, 120000]].map(([etat, t]) => poser(1, n2, vide1, t, { [boite]: [jour, etat, 0, jour + 1] }))];
  const carteDe = (...x) => P.carteDuJour(x.reduce(P.fusionner), 1);
  assert.deepEqual(carteDe(cartes[0], cartes[1]).e, manquee, "autant de cases : la dernière touchée");
  assert.deepEqual(carteDe(cartes[2], cartes[1]).e, finie);
  assert.equal(carteDe(cartes[2], cartes[3]).n, n2);
  // Quel que soit l'ordre des synchronisations, tous les appareils finissent d'accord ; et se relire ne change rien.
  for (const x of cartes) {
    assert.deepEqual(P.fusionner(x, x), P.normaliser(x));
    for (const y of cartes) {
      const xy = P.fusionner(x, y);
      assert.deepEqual(xy, P.fusionner(y, x));
      assert.deepEqual(P.fusionner(xy, x), xy);
      for (const z of cartes) assert.deepEqual(P.fusionner(xy, z), P.fusionner(x, P.fusionner(y, z)));
    }
  }
  // Ratée deux jours : l'alerte tient à la synchronisation, même après une réussite plus tôt dans la première journée.
  const jouee = (parcours, ...essais) => essais.reduce((p, [j, juste, heure = 0]) => {
    const r = P.carteDuJour(p, 1)?.r || {};
    return P.noterCarte(p, 1, { ...garde, j, r: { ...r, [boite]: J.noter(r[boite], j, juste) } }, midi + (j - jour) * 86400000 + heure * 60000, boite);
  }, parcours);
  const etatDe = (p) => P.carteDuJour(p, 1).r[boite][1];
  const alertee = jouee(P.creer(), [jour, true], [jour, false, 60], [jour + 1, false]);
  assert.equal(etatDe(alertee), 2);
  assert.deepEqual(P.fusionner(alertee, alertee), alertee);
  assert.equal(etatDe(jouee(P.creer(), [jour, false], [jour, false, 20])), 1, "deux fois le même jour : une seule");
  // Le deuxième échec de la journée prend son heure : il passe après une réussite faite entre les deux sur l'autre appareil.
  assert.equal(etatDe(P.fusionner(jouee(P.creer(), [jour, false], [jour, false, 20]), jouee(P.creer(), [jour, true, 10]))), 1);
  // Ratée avant minuit, réussie juste après sur la même carte : c'est la réussite qui reste.
  const nuit = jouee(P.creer(), [jour, false, 11 * 60 + 59]);
  assert.equal(etatDe(P.fusionner(nuit, P.noterCarte(nuit, 1, { ...garde, r: { [boite]: [jour, 0, 0, jour + 1] } }, midi + 12 * 3600000 + 20000, boite))), 0);
  // La même seconde (après minuit, sur deux appareils) : la réussite reste.
  const [oui, non] = [true, false].map((juste) => jouee(jouee(P.creer(), [jour - 1, false]), [jour, juste, 12 * 60 + 1]));
  for (const x of [P.fusionner(oui, non), P.fusionner(non, oui)]) assert.equal(etatDe(x), 0);
  // Une écriture illisible : la case est faite, le jour compte, la boîte n'a pas bougé.
  const illisible = P.noterCarte(P.creer(), 1, { ...garde, e: ["montre", "", "", ""], r: {} }, midi);
  assert.deepEqual([illisible.boites, Object.keys(illisible.carnet)], [undefined, [String(jour)]]);

  // Une seule boîte bouge : un écran resté ouvert ne ramène pas l'ancien état des autres.
  const perime = P.noterCarte(alerteDe(2), 1, { ...garde, r: { [boite]: [jour - 3, 0, 1, jour], "voisins|10": [jour, 0, 1, jour + 3] } }, midi + 5000, "voisins|10");
  assert.deepEqual([P.carteDuJour(perime, 1).r[boite][1], P.carteDuJour(perime, 1).r["voisins|10"][1]], [2, 0]);

  // L'alerte du professeur : ratée deux fois ; elle part à la réussite.
  const alerte = P.noterCarte(un, 1, { ...garde, r: { "double|10": [jour, 2, 0, jour + 1] } }, midi);
  assert.deepEqual(P.aRevoirDuJour(alerte).map(({ c, p, genre, jour: j }) => [c, p, genre, j]), [[1, 10, "double", "2026-12-27"]]);
  assert.deepEqual(P.aRevoirDuJour(P.noterCarte(alerte, 1, { ...garde, r: { "double|10": [jour + 1, 0, 1, jour + 4] } }, midi + 86400000)), []);

  // Une case d'une appli plus récente se garde sans se montrer ; une rangée abîmée s'en va.
  const futur = JSON.parse(JSON.stringify(un));
  futur.boites[2].push(8 * 90 + 1, jour, 0, 2, 0, jour);
  futur.boites[2].push(-1, 0, 0, 0, 0, 0);
  assert.equal(P.normaliser(futur).boites[2].length, un.boites[2].length + 6);
  assert.deepEqual(P.carteDuJour(futur, 1), garde);
  assert.deepEqual(P.aRevoirDuJour(futur), []);
});

test("un code sans l'instant du dernier geste : « C'est toujours toi ? » d'abord, et rien ne part", async () => {
  const appels = [];
  const c = P.creerClient({
    stockage: ((s) => () => s)(stockage()), stockageSession: ((s) => () => s)(stockage({ [P.CLE_CODE]: CODE })), navigator: { sendBeacon: () => false },
    fetch: (url) => { appels.push(url); return Promise.resolve(reponse({ existe: false })); },
  });
  c.demarrerSuivi();
  await attendre();
  assert.deepEqual(appels, []);
  c.verifierGarde();
  assert.equal(c.gardeVisible, true);
  assert.deepEqual(appels, []);
});

test("pendant « C'est toujours toi ? », la réponse d'un envoi déjà parti ne fait rien repartir ; le bon code relance", async () => {
  const appels = [];
  let finir = null;
  let heure = Date.now();
  const Horloge = class extends Date { constructor(...x) { super(...(x.length ? x : [heure])); } static now() { return heure; } };
  const c = P.creerClient({
    stockage: ((s) => () => s)(stockage()), navigator: { sendBeacon: () => false }, horloge: Horloge,
    stockageSession: ((s) => () => s)(stockage({ [P.CLE_CODE]: CODE, "mathsgo-suivi-dernier-geste": String(heure) })),
    fetch: (url, o) => {
      const corps = JSON.parse(o.body);
      if (corps.parcours) { appels.push("envoi"); return new Promise((r) => { finir = () => r(reponse({ revision: 1 })); }); }
      appels.push(corps.lire ? "lire" : "identite");
      return corps.lire ? Promise.resolve(reponse({ existe: false })) : Promise.reject(new Error("panne"));
    },
  });
  c.demarrerSuivi();
  await c.pret();
  c.sauverParcours(P.noter(c.parcours, ligneA(5, 1)));
  c.envoyerMaintenant();
  await attendre();
  heure += 11 * 60000;
  c.verifierGarde();
  assert.equal(c.gardeVisible, true);
  const avant = appels.length;
  finir();
  await attendre();
  assert.deepEqual(appels.slice(avant), []);
  assert.equal(c.repondreGarde(true, CODE), true);
  await attendre();
  assert.deepEqual(appels.slice(avant), ["identite"]);
});

test("un lien expiré ne montre rien de ce que l'appareil garde à un autre, et n'y touche pas", () => {
  const appareil = stockage();
  const client = { entreeRefusee: null };
  let repere = null;
  const fenetre = { MonBoulier: M, MonBoulierEvaluations: E, MonBoulierParcours: P, localStorage: appareil,
    MonBoulierSuivi: { creer: (o) => { repere = o.surRepere; return { actif: () => false, attente: () => false, client }; } } };
  new Function("window", lire("outils/bouliers/rekenrek/mon_boulier/memoire.js"))(fenetre);
  const memoire = fenetre.MonBoulierMemoire;
  const jouer = () => {
    const serie = M.nouvelleSerie(10, hasard(3), { activite: M.LIRE, porte: "chiffres" });
    M.repondre(serie, serie.attendu);
    memoire.noterReponse(serie, { c: 0, a: M.LIRE, m: "chiffres" }, serie.attendu);
    memoire.noterEvaluation({ t: Date.now(), c: 0, p: 10, e: "lis-chiffres", s: 8, q: E.tirer(E.pour(0, 10, M.LIRE)[0], [], hasard(2)).map((s) => E.ligne(s, null)) });
  };
  jouer();
  const cles = ["mathsgo-mon-boulier-journal", "mathsgo-mon-boulier-evaluations", "mathsgo-mon-boulier-jour", "mathsgo-mon-boulier"];
  const garde = () => cles.map((c) => appareil.getItem(c));
  const avant = garde();
  assert.ok(avant[0] && avant[1]);
  client.entreeRefusee = "expire";
  repere();
  assert.deepEqual([memoire.reponses().length, memoire.evaluations().length], [0, 0]);
  jouer();
  assert.equal(memoire.reponses().length, 1, "elle joue, le temps de la visite");
  memoire.toutEffacer();
  memoire.garderReglages({ classe: 2 });
  assert.deepEqual(garde(), avant);
  client.entreeRefusee = null;
  repere();
  assert.deepEqual([memoire.reponses().length, memoire.evaluations().length], [1, 1], "le visiteur retrouve les siennes");
  // Sa première erreur ne ramène pas la dernière réponse de l'élève.
  const serie = M.nouvelleSerie(10, hasard(4), { activite: M.LIRE, porte: "chiffres" });
  const faux = (serie.attendu + 1) % 11;
  M.repondre(serie, faux);
  memoire.noterReponse(serie, { c: 1, a: M.LIRE, m: "chiffres" }, faux);
  assert.equal(memoire.reponses().length, 2);
});
