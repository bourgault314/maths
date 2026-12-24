// Défi calcul, lot « le jour validé » (04/12/2026).
//  1. Remarque d'une élève (« ma journée n'est pas validée ») ; choix de
//     Gwenaël : TOUT travail compte, comme dans Défi tables — le jour est
//     validé (Mon espace, fiche du professeur) dès que l'élève a fait au
//     moins un calcul : un « Je tente » (même raté), une série de
//     J'apprends, Mes calculs du jour — depuis la carte ou par « Continuer ».
//     Ouvrir l'appli sans rien faire, non. Deux appareils le même jour : un
//     seul jour. Sans changer le format des données (`jours`, noté depuis le
//     correctif F4, gardé 60 jours au lieu de 14).
//  2. La 5e est finie : tout le monde la voit (choix de Gwenaël du 04/12) —
//     le défaut devient 7 ; une classe réglée sur la 6e la garde cachée.
//  3. La page du professeur nomme l'étage 7 « 5e » (l'onglet de la grille
//     disait « 7 ») et écrit « des calculs » pour un jour sans séance dont le
//     module n'est plus connu (question à choix du 04/12).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const CARTE = CORE.carte();

const MARDI = "2026-12-01", MERCREDI = "2026-12-02", JEUDI = "2026-12-03", VENDREDI = "2026-12-04";
const o = (jour, extra = {}) => Object.assign({aujourdhui: jour, carte: CARTE}, extra);
const exiger = (r, quoi) => { assert.equal(r.refuse, undefined, `${quoi} : ${r.refuse}`); return r.parcours; };
const [M, N] = ["A1", 1]; // « Sommes jusqu'à 10 », la première étoile
const six = () => Array.from({length: 6}, () => ({juste: true, ms: 1500}));
const deuxFaux = () => [{juste: false, ms: 1500}, {juste: false, ms: 1500}];
const tenter = (p, jour, reussi, extra) => exiger(P.appliquerTentative(p, {module: M, niveau: N, reponses: reussi ? six() : deuxFaux(), causes: {}}, o(jour, extra)), `« Je tente » le ${jour}`);
const apprendre = (p, jour, nombre = 4) => exiger(P.appliquerSerie(p, {module: M, niveau: N, genre: "apprends", manip: true, tempsFini: true,
  reponses: Array.from({length: nombre}, () => ({juste: true, outil: "perles"}))}, o(jour)), `J'apprends le ${jour}`);
const repondre = (p, jour, juste) => {
  const l = P.normaliserParcours(p, {aujourdhui: jour}).modules[M];
  const deuxieme = Boolean(l.x[N - 1] & 2);
  return exiger(P.appliquerRetour(p, {module: M, niveau: N, juste, ms: 1500, deuxieme, premierLe: deuxieme ? l.q[N - 1] : undefined, cause: juste ? 0 : 1}, o(jour)), `retour le ${jour}`);
};
const joursDe = (p, jour) => P.resumeSuivi(p, {aujourdhui: jour}).jours.map(j => j.jour);
const lignesDe = (p, quand, jour) => (P.resumeSuivi(p, {aujourdhui: quand}).jours.find(j => j.jour === jour) || {lignes: []}).lignes;

// ------------------------------------------------------------- le jour validé

test("un « Je tente » RATÉ depuis la carte valide son jour (avant : rien) ; la ligne dit le module, sans comptes", () => {
  const p = tenter(P.creerParcours(), MARDI, false);
  assert.deepEqual(P.normaliserParcours(p).seances, [], "ce n'est pas une séance");
  assert.deepEqual(joursDe(p, VENDREDI), [MARDI]);
  assert.equal(P.resumeSuivi(p, {aujourdhui: VENDREDI}).dernier, MARDI);
  assert.deepEqual(lignesDe(p, VENDREDI, MARDI), [{hors: 1, calculs: null, justes: null, nouveautes: null, prouvees: null, rouges: null, modules: [M]}]);
});

test("un « Je tente » réussi, une série de J'apprends seule, Mes calculs du jour seuls : chacun valide son jour", () => {
  let p = tenter(P.creerParcours(), MARDI, true);
  assert.deepEqual(joursDe(p, MARDI), [MARDI], "le « Je tente » réussi");
  const retour = P.normaliserParcours(p).modules[M].e[N - 1]; // le jour où l'étoile revient
  assert.ok(retour > MARDI);
  p = repondre(p, retour, true);
  assert.deepEqual(joursDe(p, retour), [MARDI, retour], "Mes calculs du jour, seuls");
  assert.deepEqual(lignesDe(p, retour, retour).map(l => [l.hors, l.modules]), [[1, [M]]]);
  const q = apprendre(P.creerParcours(), JEUDI);
  assert.deepEqual(joursDe(q, VENDREDI), [JEUDI], "J'apprends, une série arrêtée en route");
});

test("ouvrir l'appli sans rien faire, ou J'apprends ouvert puis refermé sans un calcul : pas un jour de travail", () => {
  const p = P.creerParcours();
  assert.deepEqual(joursDe(p, VENDREDI), []);
  assert.deepEqual(P.carteEleve(p, CARTE, {aujourdhui: VENDREDI}).etages.length > 0, true);
  const r = P.appliquerSerie(p, {module: M, niveau: N, genre: "apprends", manip: true, reponses: []}, o(VENDREDI));
  assert.deepEqual(P.normaliserParcours(r.parcours).jours, []);
  assert.deepEqual(joursDe(r.parcours, VENDREDI), []);
  assert.equal(P.appliquerTentative(p, {module: M, niveau: N, reponses: []}, o(VENDREDI)).refuse, "vide");
});

test("une séance le même jour : un seul jour, la ligne de la séance (le travail hors séance ne s'ajoute pas)", () => {
  let p = tenter(P.creerParcours(), MARDI, false);
  p = P.ouvrirSeance(p, CARTE, {aujourdhui: MARDI, alea: 0.25});
  const et = P.continuer(p, CARTE, {aujourdhui: MARDI});
  assert.equal(et.type, "etoile");
  p = P.noterTemps(p, 200);
  p = exiger(P.appliquerSerie(p, {module: et.module, niveau: et.niveau, genre: "apprends", reponses: Array(8).fill({juste: true, outil: "aucun"}), causes: {}}, o(MARDI, {seance: true})), "la séance");
  const lignes = lignesDe(p, VENDREDI, MARDI);
  assert.equal(lignes.length, 1);
  assert.equal(lignes[0].hors, undefined);
  assert.deepEqual(joursDe(p, VENDREDI), [MARDI]);
});

test("deux appareils le même jour : un seul jour ; un jour sur chacun : les deux", () => {
  const depart = P.creerParcours();
  const telephone = tenter(depart, MARDI, false);
  const college = apprendre(depart, MARDI);
  const f = P.fusionner(telephone, college, {aujourdhui: MARDI, carte: CARTE});
  assert.deepEqual(joursDe(f, VENDREDI), [MARDI]);
  assert.equal(lignesDe(f, VENDREDI, MARDI).length, 1);
  const g = P.fusionner(tenter(depart, MARDI, false), apprendre(depart, JEUDI), {aujourdhui: JEUDI, carte: CARTE});
  assert.deepEqual(joursDe(g, VENDREDI), [MARDI, JEUDI]);
});

test("le module d'un jour sans séance : celui joué ce jour-là ; revenu dessus plus tard, le jour reste (sans module : la page écrit « des calculs »)", () => {
  let p = tenter(P.creerParcours(), MARDI, false);
  p = tenter(p, JEUDI, false);
  assert.deepEqual(joursDe(p, VENDREDI), [MARDI, JEUDI]);
  assert.deepEqual(lignesDe(p, VENDREDI, MARDI)[0].modules, [], "mardi : le module n'est plus connu");
  assert.deepEqual(lignesDe(p, VENDREDI, JEUDI)[0].modules, [M]);
  const prof = lire("_serveur/public/prof/index.php");
  assert.match(prof, /if \(!morceaux\.length\) morceaux\.push\(l\.hors === 1 \? "des calculs" : connu\(l\.calculs\) \? "révisions seulement" : "une séance"\);/);
});

test("pas un jour à venir ; les jours de travail sont gardés 60 jours (avant : 14) ; la semaine de l'appli lit les mêmes", () => {
  const p = tenter(P.creerParcours(), JEUDI, false);
  assert.deepEqual(joursDe(p, MERCREDI), [], "jeudi n'est pas encore venu mercredi");
  assert.equal(P.SEUILS.jours.garder, 60);
  let q = P.creerParcours();
  const debut = "2026-09-01";
  for (let i = 0; i < 70; i += 1) q = tenter(q, P.ajouterJours(debut, i), false);
  const lu = P.normaliserParcours(q);
  assert.equal(lu.jours.length, 60);
  assert.equal(lu.jours[0], P.ajouterJours(debut, 10));
  const fin = P.ajouterJours(debut, 69);
  assert.ok(P.semaineEleve(q, CARTE, fin).jours.some(j => j.jour === fin && j.fait));
  // La fiche du professeur : 4 semaines au plus par appel, comme avant.
  assert.ok(joursDe(q, fin).length >= 22 && joursDe(q, fin).length <= 28);
});

test("le format ne change pas : même version de carte, la page lit les mêmes clés", () => {
  assert.equal(CORE.VERSION_CARTE, 34);
  const p = tenter(P.creerParcours(), MARDI, false);
  assert.deepEqual(Object.keys(P.normaliserParcours(p)).sort(), Object.keys(P.creerParcours()).sort());
});

// ------------------------------------------------------------- la 5e ouverte

test("la 5e se voit sans code et sans clé, pour une classe sans réglage ; pas pour une classe réglée sur la 6e (lot « ouvrir la 4e » : la 4e aussi)", () => {
  const p = P.creerParcours();
  assert.deepEqual(P.reglagesParDefaut(), {minutes: 10, palier: 11}); // (lot « ouvrir la 4e ») // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const sansReglage = P.reglagesDeSeance({}).palier;
  const surLa6e = P.reglagesDeSeance({"defi-calcul": {etage: 6}}).palier;
  assert.equal(sansReglage, 11); // (lot « ajouts de la 3e » : la 3e ouverte, défaut 9) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(surLa6e, 6);
  const etages = palier => P.carteEleve(p, CARTE, {aujourdhui: VENDREDI, palier}).etages.map(e => e.etage);
  assert.deepEqual(etages(sansReglage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ajouts de la 3e » : la 3e ouverte) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.deepEqual(etages(surLa6e), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(etages(4), [1, 2, 3, 4], "une classe réglée sur le CM1 garde son réglage");
  // La carte du professeur (mode prof) : la 5e aussi. (Lot 4e-A1 : la page
  // donne au mode prof le plus haut étage, la 4e cachée comprise.)
  assert.deepEqual(P.carteEleve(p, CARTE, {aujourdhui: VENDREDI, prof: true}).etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.deepEqual(P.carteEleve(p, CARTE, {aujourdhui: VENDREDI, prof: true, palier: P.SEUILS.seance.etagesMax}).etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot 3e-A : la 3e cachée comprise) (lot « la seconde » : 10)
  // La page : plus de clé « ?essai=1 » ; le défaut du moteur sans code et en mode prof.
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  // (Lot « les retours » : « ?essai=1 » revient, pour le mode d’essai « Jour suivant » — plus pour la 5e.)
  assert.doesNotMatch(page, /ESSAI_5E/);
  // (Lot 4e-A1 : sans code, le défaut ; en mode prof, le plus haut étage.)
  assert.match(page, /if \(!codeSuivi\) return PARCOURS\.reglagesParDefaut\(\);/);
});

test("le serveur : 7 était le défaut (rien d'écrit), 6 s'écrit ; lot « ouvrir la 4e » : 8 ; la page du professeur suit (sans « en préparation »)", () => {
  const applis = lire("_serveur/public/lib/applis.php");
  // (Lot 4e-A1 : 8, la 4e en préparation, se règle ; le défaut reste 7.)
  // (Lot « ouvrir la 4e » : 8 est le défaut, en tête ; 7 s'écrit.)
  assert.match(applis, /'etage' => \['choix' => \[11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10\]\]/); // (lot 3e-A : 9 se règle) (lot « la seconde » : 10) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const prof = lire("_serveur/public/prof/index.php");
  assert.doesNotMatch(prof, /5e \(en préparation\)/);
  assert.match(prof, /\[7, "Ceinture violette · 5e", "Ceinture violette · 5e"\],/);
  // (Lot 4e-A1 : « le défaut, c'est tout ce qui est construit » ne tient
  // plus — la 4e est construite, cachée. Le défaut : tout ce qui est OUVERT
  // à tous ; le plus haut : tout ce qui est construit.)
  assert.match(prof, /const PALIER_CALCUL_DEFAUT = Math\.max\(\.\.\.PALIERS_CALCUL\.filter\(ligne => !ligne\[3\]\)\.map\(\(\[n\]\) => n\)\);/);
  assert.equal(P.SEUILS.seance.paliers, 11, "le défaut, tout ce qui est ouvert à tous (lot « ouvrir la 4e »)"); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut)
  assert.equal(P.SEUILS.seance.etagesMax, 11, /* (lot « la première » : 11) */ /* (lot « la seconde » : 10) */ "le plus haut, tout ce qui est construit"); // (lot 3e-A : la 3e)
});

test("la page du professeur nomme chaque étage du collège (l'onglet de la grille disait « 7 »)", () => {
  const prof = lire("_serveur/public/prof/index.php");
  const m = prof.match(/const CLASSES_ETAGES = (\{[^}]*\});/);
  assert.ok(m);
  const classes = Function(`return ${m[1]};`)();
  CORE.PALIERS.forEach(palier => assert.equal(classes[palier.n], palier.classes, `étage ${palier.n}`));
});

test("les copies du serveur sont identiques ; le cache de la page est monté", () => {
  assert.equal(lire("_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("outils/calcul_mental/defi_calcul_mon_parcours.js"));
  assert.equal(lire("_serveur/public/prof/defi_calcul_core.js"), lire("outils/calcul_mental/defi_calcul_core.js"));
  assert.match(lire("outils/calcul_mental/defi_calcul_modules.html"), /defi_calcul_mon_parcours\.js\?v=20261223-23"/);
});
