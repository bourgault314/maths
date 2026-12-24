// Lot « finir la séance » (24/12/2026) : un élève qui a tout gagné jusqu'à la
// ceinture permise peut toujours finir sa journée — ses calculs du jour
// s'il en a, sinon rien à faire (choix de Gwenaël) : son jour compte quand il
// ouvre l'appli. Et ses minutes faites, la séance compte toujours.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const J1 = "2027-01-04";
const opts = (jour, plus = {}) => ({aujourdhui: jour, palier: 1, carte: CARTE, ...plus});
const etat = (p, jour, plus) => P.etatSeance(p, CARTE, opts(jour, plus));
const faites = (p, jour) => p.seances.filter(j => j === jour).length;

// Tout le CP gagné du premier coup le même jour (retour à 7 jours).
function toutLeCP() {
  let p = P.ouvrirSeance(P.creerParcours(), CARTE, opts(J1, {alea: .3}));
  for (;;) {
    const s = P.continuer(p, CARTE, opts(J1, {sansPaquet: true}));
    if (s.type !== "etoile") break;
    const reponses = Array.from({length: CORE.tailleTentative(`${s.module}-${s.niveau}`)}, () => ({juste: true, ms: 2000}));
    p = P.appliquerTentative(p, {module: s.module, niveau: s.niveau, reponses}, opts(J1)).parcours;
  }
  return P.fermerSeance(p, CARTE, opts(J1, {force: true})).parcours;
}
const GAGNE = toutLeCP();
const LENDEMAIN = P.ajouterJours(J1, 1);
const SEMAINE = P.ajouterJours(J1, 7);
const etoiles = p => JSON.stringify(Object.entries(p.modules).map(([id, m]) => [id, m.b, m.e, m.g, m.x]));

const compter = (p, jour, plus) => P.compterJourSansRien(p, CARTE, opts(jour, plus));

test("tout gagné, rien à revoir : le jour compte une fois, sans rien inventer", () => {
  assert.equal(etat(GAGNE, LENDEMAIN).continuer.type, "rien");
  const un = compter(GAGNE, LENDEMAIN);
  assert.equal(un.compte, true);
  assert.equal(faites(un.parcours, LENDEMAIN), 1);
  assert.equal(etoiles(un.parcours), etoiles(GAGNE));
  // Rien n'est connu de ce jour : ni calculs, ni minutes (-1), pour le professeur.
  Object.values(un.parcours.journal).forEach(liste => { if (Array.isArray(liste)) assert.equal(liste.at(-1), -1); });
  assert.equal(compter(un.parcours, LENDEMAIN).compte, false, "une seule fois");
  assert.equal(faites(P.normaliserParcours(un.parcours, {aujourdhui: LENDEMAIN}), LENDEMAIN), 1);
  // Deux appareils : un seul jour.
  const deux = P.fusionner(un.parcours, compter(GAGNE, LENDEMAIN).parcours, {aujourdhui: LENDEMAIN});
  assert.equal(faites(deux.parcours || deux, LENDEMAIN), 1);
});

test("le jour ne compte pas tout seul s'il reste quelque chose à faire", () => {
  assert.equal(compter(GAGNE, LENDEMAIN, {palier: 2}).compte, false, "des étoiles à gagner");
  assert.equal(compter(GAGNE, SEMAINE).compte, false, "des étoiles reviennent");
  assert.equal(compter(P.creerParcours(), J1).compte, false, "un élève neuf");
  assert.equal(compter(P.ouvrirSeance(GAGNE, CARTE, opts(LENDEMAIN)), LENDEMAIN).compte, false, "une séance est ouverte");
});

test("tout gagné, plus de 30 points : le paquet du jour finit la séance", () => {
  let p = P.ouvrirSeance(GAGNE, CARTE, opts(SEMAINE, {alea: .5}));
  assert.equal(etat(p, SEMAINE).continuer.type, "paquet");
  P.tirerCalculsDuJour(p, CARTE, opts(SEMAINE)).forEach(q => {
    const appliquer = q.role === "autre" ? P.appliquerAutre : P.appliquerRetour;
    p = appliquer(p, {module: q.module, niveau: q.niveau, juste: true, ms: 2000, type: "P", sorte: 1, carte: q.carte}, opts(SEMAINE)).parcours;
  });
  // La page fermée juste après la dernière réponse, avant le bilan : la séance
  // se ferme à l'ouverture suivante.
  const recharge = P.noterPaquetFini(p, {aujourdhui: SEMAINE});
  assert.equal(etat(recharge, SEMAINE).continuer.type, "rien");
  assert.equal(etat(recharge, SEMAINE).aFermer, true);
  assert.equal(faites(P.fermerSeance(recharge, CARTE, opts(SEMAINE)).parcours, SEMAINE), 1);
  const fin = P.terminerCalculsDuJour(p, opts(SEMAINE));
  assert.ok(fin.encore > 0, "il en reste, au choix de l'élève");
  assert.equal(fin.finie, true);
  assert.equal(faites(fin.parcours, SEMAINE), 1);
});

test("un 2e calcul attend depuis la veille : lui d'abord", () => {
  let p = P.ouvrirSeance(GAGNE, CARTE, opts(SEMAINE, {alea: .5}));
  p = P.normaliserParcours(p, {aujourdhui: SEMAINE});
  const q = P.tirerCalculsDuJour(p, CARTE, opts(SEMAINE)).find(x => x.role === "compte");
  p = P.appliquerRetour(p, {module: q.module, niveau: q.niveau, juste: false, ms: 2000, type: "P", sorte: 1, carte: q.carte}, opts(SEMAINE)).parcours;
  // Les autres étoiles ne reviennent que plus tard.
  Object.entries(p.modules).forEach(([id, m]) => m.e.forEach((e, i) => { if (e && !(id === q.module && i === q.niveau - 1)) m.e[i] = "2027-03-01"; }));
  const demain = P.ajouterJours(SEMAINE, 1);
  assert.equal(etat(p, demain).continuer.type, "paquet");
  assert.equal(compter(p, demain).compte, false);
});

test("une étoile reste à gagner : rien ne change", () => {
  assert.equal(etat(GAGNE, LENDEMAIN, {palier: 2}).continuer.type, "etoile");
  assert.equal(etat(P.creerParcours(), J1).continuer.type, "etoile");
});

test("ses minutes faites, la séance compte, même sans étoile gagnée et sans calcul du jour", () => {
  let p = P.ouvrirSeance(P.creerParcours(), CARTE, opts(J1, {alea: .5}));
  p = P.noterTemps(p, 599);
  assert.equal(etat(p, J1).tempsEcoule, false, "9 minutes 59 : pas encore");
  p = P.noterTemps(p, 1);
  assert.equal(etat(p, J1).tempsEcoule, true);
  const fin = P.fermerSeance(p, CARTE, opts(J1, {force: true}));
  assert.equal(fin.fermee, true);
  assert.equal(faites(fin.parcours, J1), 1);
  assert.equal(etat(fin.parcours, J1).continuer.type, "etoile", "l'étoile reste à gagner");
  // La page le demande en revenant à la carte et en se fermant (joué dans la
  // vraie page, Chrome et Safari : leçon, « Je tente » ratés, paquet entamé).
  const page = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /if \(s\.aFermer \|\| s\.tempsEcoule\) \{[^}]*parcours = PARCOURS\.fermerSeance\(/);
  assert.match(page, /if \(enSeance\(\)\) fermerSeanceEchueApresPassage\(\);\s+envoyerAvantDeFermer\(\);/);
});
