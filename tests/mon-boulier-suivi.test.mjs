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
  assert.equal(r.questions, journal.length);
  assert.equal(r.justes, journal.filter((l) => !l.e.length && !l.h).length);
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
