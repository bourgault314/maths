// Lot « finir la séance » (24/12/2026) : un élève qui a tout gagné jusqu'à la
// ceinture permise peut toujours faire sa séance du jour — ses calculs du
// jour s'il en a, sinon une petite révision, sans risque pour ses étoiles.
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

test("tout gagné, rien ne revient : la révision, une fois par jour", () => {
  const avant = etat(GAGNE, LENDEMAIN);
  assert.equal(avant.continuer.type, "revision");
  assert.equal(avant.continuer.toutGagne, true);
  assert.equal(avant.continuer.calculs, 30, "au CP, aussi long qu'un paquet du jour");
  assert.equal(avant.but.type, "rien", "pas d'étoile du jour à annoncer");
  assert.equal(etat(GAGNE, J1).continuer.type, "rien", "la séance du jour est déjà faite");

  let p = P.ouvrirSeance(GAGNE, CARTE, opts(LENDEMAIN, {alea: .5}));
  assert.equal(etat(p, LENDEMAIN).aFermer, false, "ouverte et quittée aussitôt : pas finie");
  assert.equal(P.fermerSeance(p, CARTE, opts(LENDEMAIN)).fermee, false);
  const liste = P.tirerRevision(p, CARTE, opts(LENDEMAIN));
  assert.equal(liste.length, 30);
  assert.equal(new Set(liste.slice(0, 21).map(e => `${e.module}-${e.niveau}`)).size, 21, "toutes les étoiles avant d'en refaire une");
  const memoire = etoiles(p);
  liste.forEach((_, i) => {
    p = P.noterRevision(p, {juste: i !== 3, dernier: i === 29}, opts(LENDEMAIN));
    // Laissée en route : elle reprend où elle en était, la même liste.
    if (i === 11) {
      assert.equal(etat(p, LENDEMAIN).continuer.calculs, 18);
      assert.deepEqual(P.tirerRevision(p, CARTE, opts(LENDEMAIN)), liste.slice(12));
    }
  });
  assert.equal(etat(p, LENDEMAIN).continuer.type, "rien", "la page fermée avant le bilan : pas de 2e révision");
  const fin = P.terminerCalculsDuJour(p, opts(LENDEMAIN));
  assert.equal(fin.finie, true);
  assert.equal(faites(fin.parcours, LENDEMAIN), 1);
  assert.equal(etoiles(fin.parcours), memoire, "une erreur ne change aucune étoile");
  assert.equal(fin.parcours.journal.calculs.at(-1), 30);
  assert.equal(fin.parcours.journal.justes.at(-1), 29);
  assert.equal(etat(fin.parcours, LENDEMAIN).continuer.type, "rien");
});

test("tout gagné, plus de 30 points : le paquet du jour finit la séance", () => {
  let p = P.ouvrirSeance(GAGNE, CARTE, opts(SEMAINE, {alea: .5}));
  assert.equal(etat(p, SEMAINE).continuer.type, "paquet");
  P.tirerCalculsDuJour(p, CARTE, opts(SEMAINE)).forEach(q => {
    const appliquer = q.role === "autre" ? P.appliquerAutre : P.appliquerRetour;
    p = appliquer(p, {module: q.module, niveau: q.niveau, juste: true, ms: 2000, type: "P", sorte: 1, carte: q.carte}, opts(SEMAINE)).parcours;
  });
  // La page fermée juste après la dernière réponse, avant le bilan : pas de
  // révision en plus, la séance se ferme à l'ouverture suivante.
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
});

test("une étoile reste à gagner : rien ne change", () => {
  assert.equal(etat(GAGNE, LENDEMAIN, {palier: 2}).continuer.type, "etoile");
  assert.equal(etat(P.creerParcours(), J1).continuer.type, "etoile");
});

test("la révision prend les trois dernières classes, en points comme un paquet du jour", () => {
  const plan = P.normaliserParcours(GAGNE, {aujourdhui: LENDEMAIN});
  // Toutes les étoiles jusqu'à la 5e (étage 7), gagnées et qui ne reviennent pas.
  const etage = new Map();
  CARTE.modules.forEach(m => m.paliers.forEach((n, i) => etage.set(`${m.id}-${i + 1}`, n)));
  let p = plan;
  for (;;) {
    const s = P.continuer(p, CARTE, opts(J1, {sansPaquet: true, palier: 7}));
    if (s.type !== "etoile") break;
    const reponses = Array.from({length: CORE.tailleTentative(`${s.module}-${s.niveau}`)}, () => ({juste: true, ms: 2000}));
    p = P.appliquerTentative(p, {module: s.module, niveau: s.niveau, reponses}, opts(J1, {palier: 7})).parcours;
  }
  const liste = P.tirerRevision(p, CARTE, opts(LENDEMAIN, {palier: 7}));
  const classes = [...new Set(liste.map(e => etage.get(`${e.module}-${e.niveau}`)))].sort();
  assert.deepEqual(classes, [5, 6, 7], "CM2, 6e et 5e");
  assert.equal(liste.reduce((n, e) => n + e.points, 0), 30);
  assert.ok(liste.length >= 15 && liste.length < 30);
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
  assert.match(page, /if \(!s\.aFermer && !s\.tempsEcoule\) return;\s+parcours = PARCOURS\.fermerSeance\(/);
  assert.match(page, /if \(enSeance\(\)\) fermerSeanceEchueApresPassage\(\);\s+envoyerAvantDeFermer\(\);/);
});

test("la ceinture permise monte pendant une révision : le vrai paquet garde ses points", () => {
  // Une étoile du CE1 gagnée le même jour, cachée par le réglage « CP ».
  let p = GAGNE;
  const o2 = opts(J1, {palier: 2});
  const s = P.continuer(p, CARTE, {...o2, sansPaquet: true});
  const reponses = Array.from({length: CORE.tailleTentative(`${s.module}-${s.niveau}`)}, () => ({juste: true, ms: 2000}));
  p = P.appliquerTentative(p, {module: s.module, niveau: s.niveau, reponses}, o2).parcours;
  p = P.fermerSeance(p, CARTE, {...o2, force: true}).parcours;
  p.modules[s.module].e[s.niveau - 1] = LENDEMAIN;
  p = P.ouvrirSeance(p, CARTE, opts(LENDEMAIN, {alea: .5}));
  for (let i = 0; i < 29; i += 1) p = P.noterRevision(p, {juste: true}, opts(LENDEMAIN));
  assert.equal(etat(p, LENDEMAIN).continuer.calculs, 1);
  const o = opts(LENDEMAIN, {palier: 2});
  p = P.commencerPaquet(p, CARTE, o);
  assert.ok(P.tirerCalculsDuJour(p, CARTE, o).some(q => q.module === s.module && q.niveau === s.niveau), "l'étoile qui revient est jouée");
});
