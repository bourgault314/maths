// Défi calcul — l'évaluation personnalisée, lot 1 « l'aperçu du professeur »
// (17/12/2026) : la règle (outils/calcul_mental/defi_calcul_evaluation.js),
// jouée sur la vraie carte et sur de vrais parcours.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const PARCOURS = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const EVAL = require("../outils/calcul_mental/defi_calcul_evaluation.js");

const CARTE = CORE.carte();
const ETOILES = EVAL.etoilesDeLaCarte(CARTE);
const HAUT = EVAL.etageMax(ETOILES);
const cles = liste => liste.map(x => x.cle);

// Un élève qui a gagné `n` étoiles, ceinture après ceinture, dans l'ordre où
// la carte les ouvre, par de vrais « Je tente » sans faute : son parcours, tel
// que l'appli l'enverrait, et les étoiles gagnées.
function eleveAvec(n, jour = "2027-01-04") {
  let parcours = PARCOURS.creerParcours();
  const gagnees = [];
  for (let etage = 1; etage <= HAUT && gagnees.length < n; etage += 1) {
    let bouge = true;
    while (bouge && gagnees.length < n) {
      bouge = false;
      for (const x of ETOILES) {
        if (x.etage !== etage || gagnees.length >= n || gagnees.includes(x.cle)) continue;
        const fiche = CARTE.modules.find(m => m.id === x.module);
        const reponses = Array.from({length: fiche.tentes[x.niveau - 1]}, () => ({juste: true, ms: 3000}));
        const suite = PARCOURS.appliquerTentative(parcours, {module: x.module, niveau: x.niveau, reponses}, {aujourdhui: jour, carte: CARTE, palier: HAUT});
        if (suite && suite.reussi) { parcours = suite.parcours; gagnees.push(x.cle); bouge = true; }
      }
    }
  }
  assert.equal(gagnees.length, n, `${n} étoiles gagnées`);
  return {parcours, gagnees};
}
const tenuesDe = parcours => EVAL.gagneesDe(PARCOURS.resumeProf(parcours, CARTE, "2027-01-05"));

test("les étoiles de la carte : toutes, une fois, rangées par ceinture, et chacune donne un calcul", () => {
  const plan = PARCOURS.carteEleve(PARCOURS.creerParcours(), CARTE, {aujourdhui: "2027-01-04", palier: HAUT});
  const duMoteur = plan.etages.flatMap(e => e.lignes.flatMap(l => l.etoiles.map(x => `${x.cle}@${e.etage}`))).sort();
  assert.deepEqual(ETOILES.map(x => `${x.cle}@${x.etage}`).sort(), duMoteur, "les mêmes étoiles, aux mêmes ceintures, que la carte de l'élève");
  assert.equal(new Set(cles(ETOILES)).size, ETOILES.length);
  assert.ok(ETOILES.length >= 316, "au moins les 316 étoiles du 17/12/2026");
  assert.equal(HAUT, CORE.PALIERS.length);
  ETOILES.forEach((x, i) => {
    if (i) assert.ok(ETOILES[i - 1].etage <= x.etage, "rangées par ceinture");
    const calcul = CORE.genererUn(x.cle, 12345);
    assert.ok(calcul, `${x.cle} donne un calcul`);
    assert.deepEqual(CORE.genererUn(x.cle, 12345), calcul, `${x.cle} : même graine, même calcul`);
  });
});

test("les étoiles tenues se lisent dans la lecture du moteur", () => {
  const {parcours, gagnees} = eleveAvec(30);
  const tenues = tenuesDe(parcours);
  assert.deepEqual([...tenues].sort(), gagnees.slice().sort());
  assert.equal(tenues.size, PARCOURS.compter(parcours, CARTE).entrees, "le même compte que le moteur");
  assert.equal(EVAL.gagneesDe(null).size, 0);
  assert.equal(EVAL.gagneesDe({modules: [{id: "A1", boites: [0, 2, "3", -1, 1.5]}]}).size, 1, "seule une boîte entière au-dessus de 0 compte");
  assert.equal(tenuesDe(null).size, 0, "un élève sans parcours ne tient rien");
});

test("le réglage : toujours lisible", () => {
  assert.deepEqual(EVAL.normaliserReglage(null, 11), {sorte: "niveauPlus", de: 1, a: 1, taille: 40, calculs: 30});
  assert.deepEqual(EVAL.normaliserReglage({sorte: "x", de: 9, a: 3, taille: 1e9, calculs: -4}, 11), {sorte: "niveauPlus", de: 9, a: 9, taille: 100, calculs: 5});
  assert.deepEqual(EVAL.normaliserReglage({sorte: "niveau", de: 0, a: 99}, 11), {sorte: "niveau", de: 1, a: 11, taille: 40, calculs: 30});
});

test("les trois sacs", () => {
  const tenues = tenuesDe(eleveAvec(200).parcours);
  const jusquAuCM2 = ETOILES.filter(x => x.etage <= 5);
  const auDela = ETOILES.filter(x => x.etage > 5 && tenues.has(x.cle));
  assert.ok(auDela.length > 0, "cet élève a des étoiles après le CM2");
  assert.deepEqual(cles(EVAL.sacDe(ETOILES, tenues, {sorte: "niveau", de: 1, a: 5})), cles(jusquAuCM2), "tout le niveau, c'est tout");
  assert.deepEqual(cles(EVAL.sacDe(ETOILES, tenues, {sorte: "niveauPlus", de: 1, a: 5})).sort(), cles([...jusquAuCM2, ...auDela]).sort(), "le niveau + ses étoiles en plus");
  assert.deepEqual(cles(EVAL.sacDe(ETOILES, tenues, {sorte: "etoiles", de: 4, a: 5})).sort(), [...tenues].sort(), "seulement ses étoiles : le niveau ne compte pas");
  // Un niveau qui ne part pas du CP : rien d'en dessous, même gagné.
  const sac = EVAL.sacDe(ETOILES, tenues, {sorte: "niveauPlus", de: 3, a: 5});
  assert.ok(sac.every(x => x.etage >= 3));
  assert.equal(sac.filter(x => x.etage <= 5).length, ETOILES.filter(x => x.etage >= 3 && x.etage <= 5).length);
  // Un élève qui n'a rien : son niveau entier quand même.
  assert.equal(EVAL.sacDe(ETOILES, new Set(), {sorte: "niveauPlus", de: 1, a: 5}).length, jusquAuCM2.length);
  assert.equal(EVAL.sacDe(ETOILES, new Set(), {sorte: "etoiles"}).length, 0);
});

test("la liste : la même pour la même graine, une autre pour un autre élève, dans le sac, sans doublon", () => {
  const sac = EVAL.sacDe(ETOILES, new Set(), {sorte: "niveau", de: 1, a: 5});
  const g1 = EVAL.graineEleve(2027, 41);
  const g2 = EVAL.graineEleve(2027, 42);
  const l1 = EVAL.listeDe(sac, g1, 40);
  assert.equal(l1.length, 40);
  assert.equal(new Set(cles(l1)).size, 40);
  assert.ok(l1.every(x => sac.some(y => y.cle === x.cle)));
  assert.deepEqual(cles(EVAL.listeDe(sac.slice().reverse(), g1, 40)).sort(), cles(l1).sort(), "l'ordre du sac ne change pas la liste");
  assert.deepEqual(EVAL.listeDe(sac, g1, 40), l1);
  assert.notDeepEqual(cles(EVAL.listeDe(sac, g2, 40)), cles(l1), "un autre élève, une autre liste");
  assert.notEqual(EVAL.graineEleve(2028, 41), g1, "une autre évaluation, une autre graine");
  assert.equal(EVAL.listeDe(sac.slice(0, 12), g1, 40).length, 12, "un petit sac : tout le sac");
  assert.equal(EVAL.listeDe([], g1, 40).length, 0);
});

test("la liste suit les étoiles sans bouger pour rien", () => {
  for (let eleve = 1; eleve <= 60; eleve += 1) {
    const graine = EVAL.graineEleve(7, eleve);
    const tenues = new Set(cles(ETOILES.slice(0, 100 + eleve)));
    const reglage = {sorte: "niveauPlus", de: 1, a: 5};
    const avant = cles(EVAL.listeDe(EVAL.sacDe(ETOILES, tenues, reglage), graine, 40));
    // Il gagne une étoile DE SON NIVEAU : rien ne bouge.
    const duNiveau = ETOILES.find(x => x.etage <= 5 && !tenues.has(x.cle));
    if (duNiveau) {
      const apres = cles(EVAL.listeDe(EVAL.sacDe(ETOILES, new Set([...tenues, duNiveau.cle]), reglage), graine, 40));
      assert.deepEqual(apres, avant, "une étoile du niveau gagnée ne change pas la liste");
    }
    // Il gagne une étoile AU-DELÀ : elle entre ou non, et en chasse une au plus.
    const auDela = ETOILES.find(x => x.etage > 5 && !tenues.has(x.cle));
    const apres = cles(EVAL.listeDe(EVAL.sacDe(ETOILES, new Set([...tenues, auDela.cle]), reglage), graine, 40));
    const sorties = avant.filter(c => !apres.includes(c));
    const entrees = apres.filter(c => !avant.includes(c));
    assert.ok(sorties.length <= 1 && entrees.length === sorties.length, "une étoile au-delà en chasse une au plus");
    if (entrees.length) assert.equal(entrees[0], auDela.cle);
  }
});

test("la part des étoiles gagnées dans la liste suit leur part dans le sac", () => {
  // 105 étoiles tenues sur les 150 jusqu'au CM2 : 70 % ; sur 400 élèves, la
  // liste de 40 en porte 28 en moyenne.
  const jusquAuCM2 = ETOILES.filter(x => x.etage <= 5).length;
  const tenues = new Set(cles(ETOILES.slice(0, 105)));
  let somme = 0;
  const N = 400;
  for (let eleve = 1; eleve <= N; eleve += 1) {
    somme += EVAL.apercuEleve(ETOILES, tenues, {sorte: "niveauPlus", de: 1, a: 5}, EVAL.graineEleve(3, eleve)).aLui;
  }
  const attendu = 40 * 105 / jusquAuCM2;
  assert.ok(Math.abs(somme / N - attendu) < 0.6, `moyenne ${somme / N}, attendue ${attendu}`);
});

test("un passage : une étoile par calcul, deux fois au plus, des calculs qui se tirent", () => {
  const sac = EVAL.sacDe(ETOILES, new Set(), {sorte: "niveau", de: 1, a: 8});
  const liste = EVAL.listeDe(sac, 99, 40);
  const p = EVAL.passageDe(liste, 1, 30);
  assert.equal(p.length, 30);
  assert.equal(new Set(cles(p)).size, 30, "30 étoiles différentes dans une liste de 40");
  assert.ok(p.every(x => cles(liste).includes(x.cle)));
  assert.deepEqual(EVAL.passageDe(liste, 1, 30), p, "même graine, même passage");
  assert.notDeepEqual(cles(EVAL.passageDe(liste, 2, 30)), cles(p), "un autre passage, un autre tirage");
  p.forEach(x => assert.ok(CORE.genererUn(x.cle, x.graine), `${x.cle} donne un calcul`));
  // Une liste de 20 : 30 calculs, 10 étoiles deux fois, avec deux calculs différents de graine.
  const court = EVAL.passageDe(liste.slice(0, 20), 1, 30);
  assert.equal(court.length, 30);
  const fois = new Map();
  court.forEach(x => fois.set(x.cle, (fois.get(x.cle) || 0) + 1));
  assert.equal(fois.size, 20);
  assert.ok([...fois.values()].every(n => n >= 1 && n <= 2));
  assert.equal(new Set(court.map(x => `${x.cle}|${x.graine}`)).size, 30);
  // Une liste de 8 : 16 calculs, pas 30.
  assert.equal(EVAL.passageDe(liste.slice(0, 8), 1, 30).length, 16);
  assert.equal(EVAL.calculsPossibles(8, 30), 16);
  assert.equal(EVAL.calculsPossibles(0, 30), 0);
  assert.equal(EVAL.passageDe([], 1, 30).length, 0);
  // Deux entraînements montrent presque toute la liste (37 ou 38 sur 40 en moyenne).
  let vues = 0;
  for (let k = 0; k < 200; k += 1) vues += new Set([...cles(EVAL.passageDe(liste, 2 * k, 30)), ...cles(EVAL.passageDe(liste, 2 * k + 1, 30))]).size;
  assert.ok(vues / 200 > 36.5 && vues / 200 < 38.5, `deux entraînements : ${vues / 200} étoiles vues`);
});

test("l'aperçu d'un élève : les nombres que le professeur lit", () => {
  const tenues = tenuesDe(eleveAvec(60).parcours);
  const jusquAuCM2 = ETOILES.filter(x => x.etage <= 5).length;
  const a = EVAL.apercuEleve(ETOILES, tenues, {sorte: "niveauPlus", de: 1, a: 5}, 5);
  assert.equal(a.gagnees, 60);
  assert.deepEqual(a.niveau, {total: jusquAuCM2, gagnees: 60});
  assert.deepEqual(a.sac, {total: jusquAuCM2, gagnees: 60});
  assert.equal(a.liste.length, 40);
  assert.equal(a.aLui + a.pasGagnees, 40);
  assert.equal(a.aLui, a.liste.filter(x => tenues.has(x.cle)).length);
  assert.equal(a.calculs, 30);
  assert.equal(a.part, a.aLui === 40 ? "tout" : a.aLui >= 20 ? "moitie" : "moins");
  // Seulement ses étoiles : tout est à lui.
  const b = EVAL.apercuEleve(ETOILES, tenues, {sorte: "etoiles"}, 5);
  assert.equal(b.part, "tout");
  assert.equal(b.sac.total, 60);
  assert.equal(b.aLui, 40);
  // 12 étoiles seulement : 24 calculs.
  const c = EVAL.apercuEleve(ETOILES, new Set(cles(ETOILES.slice(0, 12))), {sorte: "etoiles"}, 5);
  assert.equal(c.liste.length, 12);
  assert.equal(c.calculs, 24);
  // Rien : rien à poser.
  const d = EVAL.apercuEleve(ETOILES, new Set(), {sorte: "etoiles"}, 5);
  assert.equal(d.part, "vide");
  assert.equal(d.calculs, 0);
  // Tout le niveau pour un élève qui a tout : toute sa liste est à lui.
  const e = EVAL.apercuEleve(ETOILES, new Set(cles(ETOILES)), {sorte: "niveau", de: 6, a: 8}, 5);
  assert.equal(e.part, "tout");
  assert.ok(e.liste.every(x => x.etage >= 6 && x.etage <= 8));
});

test("le fichier servi au professeur est la copie exacte de celui de l'appli, et ne touche à rien", () => {
  const original = readFileSync(join(racine, "outils/calcul_mental/defi_calcul_evaluation.js"));
  const copie = readFileSync(join(racine, "_serveur/public/prof/defi_calcul_evaluation.js"));
  assert.ok(original.equals(copie), "cp outils/calcul_mental/defi_calcul_evaluation.js _serveur/public/prof/");
  const texte = original.toString("utf8");
  assert.doesNotMatch(texte, /localStorage|sessionStorage|fetch\(|XMLHttpRequest|document\.|Math\.random|Date\b/, "ni appareil, ni réseau, ni page, ni hasard, ni horloge");
});
