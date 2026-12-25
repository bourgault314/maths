// Lot « journal des étoiles » de Défi calcul (13/12/2026 ; lot 1 de la vue
// prof, ordre choisi par Gwenaël le 13/12 : « on suit Fable ») :
//  1. le journal des étoiles (`gestes`) : chaque geste sur chaque étoile,
//     avec son jour — « Je tente » raté, J'apprends arrêté, ratée au retour
//     (puis retrouvée), partie, gagnée à « Je tente », gagnée après
//     J'apprends, regagnée ; pas les retours réussis ;
//  2. 100 calculs ratés au lieu de 30 ;
//  version 25 du parcours ; le serveur garde ces listes entières.
// LOT RÉDUIT (14/12, choix de Gwenaël) : les séances, les minutes et les
// jours restent ceux du moteur en ligne (60 gardés, leur compte, leur
// réunion) — ce lot n'y touche pas. La réunion différée entre deux onglets
// (événement « storage ») est retirée : voir « le lot réduit », plus bas.
// L'élève ne voit rien de neuf ; la page du professeur lit `gestes`
// (resumeProf) sans l'afficher encore.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const J = "2026-12-10";
const DEMAIN = "2026-12-11";
const six = Array.from({length: 12}, () => ({juste: true, ms: 2000}));
const rate = Array.from({length: 12}, () => ({juste: false, ms: 2000}));
const N = jour => Math.round((Date.parse(jour) - Date.parse("2026-01-01")) / 86400000);
const quoi = p => P.gestesDe(p.gestes).map(g => `${g.jour} ${g.module}-${g.niveau} ${g.quoi}`);

const tente = (p, reponses, jour = J, module = "A1", niveau = 1) =>
  P.appliquerTentative(p, {module, niveau, reponses}, {aujourdhui: jour, carte: CARTE}).parcours;
const vuTout = (p, jour = J, module = "A1", niveau = 1) => {
  p = P.noterLeconCommencee(p, {module, niveau}, {aujourdhui: jour});
  const reponses = [{juste: true, outil: "image"}, {juste: true, outil: "image"},
    {juste: true, outil: "aucun", cas: 0, role: "essai"}, {juste: true, outil: "aucun", cas: 1, role: "essai"}];
  return P.appliquerSerie(p, {module, niveau, genre: "apprends", reponses, causes: {}, cas: 2}, {aujourdhui: jour, carte: CARTE}).parcours;
};
const arreter = (p, jour = J, module = "A1", niveau = 1) => {
  p = P.noterLeconCommencee(p, {module, niveau}, {aujourdhui: jour});
  const reponses = Array.from({length: 4}, (_, i) => ({juste: false, outil: "aucun", cas: 0, role: i % 2 ? "pareil" : "essai"}));
  return P.appliquerSerie(p, {module, niveau, genre: "apprends", reponses, causes: {}, cas: 3, tempsFini: true}, {aujourdhui: jour, carte: CARTE}).parcours;
};
const retour = (p, jour, plus) => P.appliquerRetour(p, {module: "A1", niveau: 1, ms: 2000, type: "P", cause: 0, sorte: 1, ...plus},
  {aujourdhui: jour, carte: CARTE});

test("la version 25, sa case de l'appareil ; le noyau annonce la même ; le serveur accepte encore la version 24 (il est déposé avant la page)", () => {
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */;
  assert.equal(P.VERSION_24, 24);
  assert.equal(CORE.VERSION_CARTE, 36);
  assert.equal(P.CLE_STOCKAGE, "mathsgo-defi-calcul-progression-36");
  assert.equal(P.creerParcours().version, 36);
  assert.deepEqual(P.creerParcours().gestes, []);
  const applis = lire("../_serveur/public/lib/applis.php");
  // (Lot « la seconde complète », version 26 : le serveur accepte encore la 25.)
  assert.match(applis, /'version_min' => 29,/, "reste 25 : le serveur est déposé AVANT la page (relecture de Codex du 14/12, point 2)");
  assert.match(lire("../outils/calcul_mental/defi_calcul_modules.html"), /defi_calcul_mon_parcours\.js\?v=20261225-2/);
  assert.equal(lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"), "la copie du professeur");
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"), "la copie du professeur");
});

test("« Je tente » : gagnée du premier coup (5), ratée (1), puis gagnée après J'apprends (6)", () => {
  const gagnee = tente(P.creerParcours(), six);
  assert.deepEqual(gagnee.gestes, [900000 + N(J), (1) * 8 + 5]);
  assert.deepEqual(quoi(gagnee), [`${J} A1-1 gagneeTente`]);
  let p = tente(P.creerParcours(), rate, J, "A2", 1);
  assert.deepEqual(quoi(p), [`${J} A2-1 tenteRate`]);
  p = vuTout(p, DEMAIN, "A2", 1);
  assert.deepEqual(quoi(p), [`${J} A2-1 tenteRate`], "tous les cas vus : rien de noté (l'étoile n'est pas gagnée)");
  p = tente(p, six, DEMAIN, "A2", 1);
  assert.deepEqual(quoi(p), [`${DEMAIN} A2-1 gagneeApprends`, `${J} A2-1 tenteRate`], "du plus récent au plus ancien");
});

test("J'apprends arrêté (2), une fois par arrêt ; deux « Je tente » ratés le même jour restent deux", () => {
  let p = arreter(P.creerParcours());
  assert.deepEqual(quoi(p), [`${J} A1-1 arrete`]);
  p = tente(tente(p, rate), rate);
  assert.deepEqual(quoi(p), [`${J} A1-1 tenteRate`, `${J} A1-1 tenteRate`, `${J} A1-1 arrete`], "dans un jour : rangés par code");
  assert.equal(p.gestes.filter(v => v >= P.GESTES.jour).length, 1, "le jour s'écrit une fois");
});

test("les retours : réussi, rien ; un faux puis juste, « ratée au retour » (3) ; deux faux, « partie » (4) ; regagnée (7)", () => {
  // (Leçon ouverte : pas « du premier coup » — elle revient le lendemain,
  // son premier retour se joue en 3 calculs.)
  const gagnee = tente(P.noterLeconCommencee(P.creerParcours(), {module: "A1", niveau: 1}, {aujourdhui: "2026-12-01"}), six, "2026-12-01");
  assert.equal(gagnee.modules.A1.e[0], "2026-12-02");
  const premierJuste = retour(gagnee, "2026-12-02", {juste: true, deuxieme: false, premier: {calculs: 3, faux: 0}});
  assert.equal(premierJuste.mouvement.monte, true);
  assert.deepEqual(quoi(premierJuste.parcours), ["2026-12-01 A1-1 gagneeTente"], "un retour réussi n'est pas noté");
  const unFaux = retour(gagnee, "2026-12-02", {juste: false, deuxieme: false, premier: {calculs: 3, faux: 1}});
  assert.equal(unFaux.mouvement.accident, true);
  assert.deepEqual(quoi(unFaux.parcours), ["2026-12-02 A1-1 rateRetour", "2026-12-01 A1-1 gagneeTente"]);
  const p = premierJuste.parcours;
  const jour = p.modules.A1.e[0];
  const premierFaux = retour(p, jour, {juste: false, deuxieme: false});
  assert.equal(premierFaux.mouvement.secondAVenir, true);
  assert.equal(premierFaux.parcours.gestes.length, p.gestes.length, "le premier calcul faux seul : rien encore");
  const retrouve = retour(premierFaux.parcours, jour, {juste: true, deuxieme: true, premierLe: jour});
  assert.equal(retrouve.mouvement.accident, true);
  assert.equal(quoi(retrouve.parcours)[0], `${jour} A1-1 rateRetour`);
  const partie = retour(premierFaux.parcours, jour, {juste: false, deuxieme: true, premierLe: jour});
  assert.equal(partie.mouvement.perdue, true);
  assert.deepEqual(quoi(partie.parcours).slice(0, 1), [`${jour} A1-1 partie`]);
  const regagnee = tente(partie.parcours, six, jour);
  assert.deepEqual(quoi(regagnee).slice(0, 2), [`${jour} A1-1 partie`, `${jour} A1-1 regagnee`], "le même jour : la perte, puis le regain");
});

test("deux appareils : rien de perdu, rien de doublé, le même résultat dans les deux sens", () => {
  const base = tente(P.creerParcours(), six, "2026-12-01");
  const a = tente(base, rate, J, "A1", 2);
  const b = tente(tente(base, rate, J, "A2", 1), rate, J, "A2", 1);
  const ab = P.fusionner(a, b, {aujourdhui: J, carte: CARTE});
  const ba = P.fusionner(b, a, {aujourdhui: J, carte: CARTE});
  assert.deepEqual(ab.gestes, ba.gestes);
  assert.deepEqual(quoi(ab), [`${J} A1-2 tenteRate`, `${J} A2-1 tenteRate`, `${J} A2-1 tenteRate`, "2026-12-01 A1-1 gagneeTente"]);
  assert.deepEqual(P.fusionner(ab, ab, {aujourdhui: J, carte: CARTE}).gestes, ab.gestes, "la même copie : rien ne bouge");
  // Deux onglets du même appareil : sauver réunit les gestes de la case.
  const cases = new Map();
  const stockage = {getItem: k => cases.has(k) ? cases.get(k) : null, setItem: (k, v) => cases.set(k, v), removeItem: k => cases.delete(k)};
  assert.equal(P.sauver(stockage, a, null), true);
  assert.equal(P.sauver(stockage, b, null), true);
  const lu = P.charger(stockage, null);
  assert.deepEqual(lu.gestes, ab.gestes);
});

test("le journal plein : les jours les plus anciens partent, entiers ; ce qui ne se lit pas est écarté seul", () => {
  const brut = [];
  for (let jour = 0; jour < 300; jour += 1) brut.push(900000 + jour, 1 * 8 + 1, 2 * 8 + 1, 3 * 8 + 2, 4 * 8 + 5, 5 * 8 + 6, 6 * 8 + 7, 7 * 8 + 4);
  const propre = P.normaliserGestes(brut);
  assert.ok(propre.length <= P.GESTES.garder);
  assert.equal(propre.length, 1993, "249 jours de 8 nombres, et la marque du dernier jour parti");
  assert.deepEqual(propre.slice(0, 2), [800000 + 50, 900000 + 51], "les 51 premiers jours sont partis : le dernier, le jour 50, est retenu en tête");
  assert.deepEqual(P.normaliserGestes([13, 900010, 13, 0, -1, 1.5, "9", 9 * 8 + 0, 99999 * 8 + 1, 900010, 2 * 8 + 3, 907811, 1 * 8 + 1]),
    [900010, 19, 13], "avant tout jour, code 0, étoile inconnue, un jour hors bornes (et ce qui le suit) : écartés");
  assert.deepEqual(P.normaliserGestes([900005, 9, 900003, 10]), [900003, 10, 900005, 9], "les jours remis dans l'ordre");
});

test("la version 24 se relit sans rien perdre : `gestes` vide, les 30 calculs ratés et les séances restent", () => {
  let p = tente(P.creerParcours(), six, "2026-12-01");
  for (let i = 0; i < 30; i += 1) p = P.noterRate(p, {module: "A1", niveau: 1, texte: `${i} + 1 = □`, ecrit: "0", attendue: String(i + 1), activite: 1}, {aujourdhui: "2026-12-01", minute: i});
  const v24 = JSON.parse(JSON.stringify({...p, version: 24, gestes: [900000, 13]}));
  const relu = P.normaliserParcours(v24, {aujourdhui: J});
  assert.equal(relu.version, 36);
  assert.deepEqual(relu.gestes, [], "pas de journal dans une version 24");
  assert.equal(relu.rates.length, 30 * P.RATES.taille);
  assert.deepEqual(relu.modules.A1.b, p.modules.A1.b);
});

test("100 calculs ratés : le 101e fait partir le plus ancien", () => {
  assert.equal(P.RATES.garder, 100);
  let p = P.creerParcours();
  for (let i = 0; i < 101; i += 1) p = P.noterRate(p, {module: "A1", niveau: 1, texte: `${i} + 1 = □`, ecrit: "0", attendue: String(i + 1), activite: 1}, {aujourdhui: J, minute: i});
  assert.equal(p.rates.length, 100 * P.RATES.taille);
  const lus = P.ratesDe(p.rates);
  assert.equal(lus.length, 100);
  assert.equal(lus[0].texte, "100 + 1 = □");
  assert.equal(lus[99].texte, "1 + 1 = □", "« 0 + 1 » est parti");
});

test("les séances et les jours ne changent pas : 60 gardés, comme en ligne", () => {
  assert.equal(P.SEUILS.seance.garder, 60);
  assert.equal(P.SEUILS.jours.garder, 60);
  assert.equal(P.bornesDuSuivi, undefined);
  assert.equal(P.debutConnuDesSeances, undefined);
});

test("resumeProf rend le journal des étoiles, du plus récent au plus ancien", () => {
  const p = tente(tente(P.creerParcours(), six, "2026-12-01"), rate, J, "A1", 2);
  assert.equal(p.modules.A1.r[1], 1);
  const lu = P.resumeProf(p, CARTE, J);
  assert.deepEqual(lu.gestes, [{jour: J, module: "A1", niveau: 2, quoi: "tenteRate"}, {jour: "2026-12-01", module: "A1", niveau: 1, quoi: "gagneeTente"}]);
});

test("le serveur : les longueurs déclarées, la borne des listes, le plafond d'octets, la page « Ce qui est enregistré »", () => {
  const applis = lire("../_serveur/public/lib/applis.php");
  const progression = lire("../_serveur/public/lib/progression.php");
  assert.match(applis, /'octets_max' => 120000,/);
  assert.match(applis, /'quarts', 'rates', 'gestes'(?:, 'carnet')?(?:, 'points')?\]/); // (lot « le carnet de l’année » : `carnet` après ; lot « Je fais le point » : `points`)
  assert.match(applis, /'longueurs' => \['rates' => 2300, 'gestes' => 2000(?:, 'carnet' => 1200)?(?:, 'points' => 120)?\],/);
  assert.match(applis, /'seances' => \['liste', \['date'\]\],/, "les séances : la longueur d'avant");
  assert.match(applis, /'gestes' => \['liste', \['entier', 0, 999999, 907811\], 2000\],/, "relecture de Codex, point 7 : un jour illisible passe tel quel ; 2e relecture, point 6 : au-dessus, un jour illisible");
  assert.match(applis, /'seance\.p' => \['places', \[\[0, 1\], \[0, 15\], \[0, 1\], \[0, 30\], \[0, 99\]\]\],/, "2e relecture, point 7 : le reste du paquet, 30 points au plus");
  assert.match(progression, /if \(is_int\(\$valeur\) && \$valeur > \$max && array_key_exists\(3, \$forme\)\) return \(int\)\$forme\[3\];/);
  assert.ok(P.GESTE_MAX < P.GESTES.coupe, "un geste reste sous la marque");
  assert.match(applis, /'cycle', 2300, 'entiere'\]/);
  assert.match(progression, /const PROGRESSION_LONGUEUR_MAX = 2500;/);
  assert.doesNotMatch(progression, /min\(1000,/);
  assert.match(lire("../_serveur/public/infos.php"), /<p>Pour Défi calcul(?: et Défi conversions)?, on garde aussi le journal des étoiles : le jour où l’élève gagne, perd ou regagne une étoile, (?:la rate quand elle revient, )?rate un essai ou arrête une leçon\.[^<]*les jours les plus anciens partent/);
  assert.ok(P.GESTES.jour + 7810 <= 907810 && (99999 * 100 + 99) * 0 + (100 * 999 + 99 + 1) * 8 - 1 < P.GESTES.jour, "un geste et un jour ne se confondent pas");
});

// ------------------------------------------- relecture de Codex du 14/12

const caseVide = () => {
  const cases = new Map();
  return {getItem: k => (cases.has(k) ? cases.get(k) : null), setItem: (k, v) => cases.set(k, String(v)), removeItem: k => cases.delete(k),
    key: i => [...cases.keys()][i], get length() { return cases.size; }};
};
const options = {aujourdhui: J, carte: CARTE};

test("Codex 3 — deux onglets : chacun gagne une étoile et range sa case ; les deux étoiles restent, et leurs gains, dans les deux ordres", () => {
  for (const ordre of [[0, 1], [1, 0]]) {
    const s = caseVide();
    const onglets = [tente(P.creerParcours(), six, J, "A1", 1), tente(P.creerParcours(), six, J, "A2", 1)];
    let dernier = null;
    ordre.forEach(i => { dernier = P.sauverReuni(s, onglets[i], null, options); });
    assert.ok(dernier.modules.A1.b[0] > 0 && dernier.modules.A2.b[0] > 0, `${ordre} : le parcours que la page garde et envoie a les deux étoiles`);
    const lu = P.charger(s, null);
    assert.ok(lu.modules.A1.b[0] > 0 && lu.modules.A2.b[0] > 0, `${ordre} : la case aussi`);
    assert.deepEqual(quoi(lu), [`${J} A1-1 gagneeTente`, `${J} A2-1 gagneeTente`]);
    // Ranger encore, sans rien de neuf : rien ne bouge.
    assert.deepEqual(P.sauverReuni(s, dernier, null, options), dernier);
  }
  // « Effacer mon historique » (une époque plus haute) entre les deux : l'onglet resté sur l'ancienne époque ne fait rien revenir.
  const s = caseVide();
  const a = tente(P.creerParcours(), six, J, "A1", 1);
  P.sauverReuni(s, a, null, options);
  P.sauverReuni(s, P.remettreAZero(P.charger(s, null)), null, options);
  const b = P.sauverReuni(s, tente(P.creerParcours(), six, J, "A2", 1), null, options);
  assert.deepEqual([Object.keys(b.modules), b.gestes], [[], []], "l'époque la plus haute gagne en bloc");
  // Une case écrite par une page plus récente : rien n'est écrit.
  const recente = caseVide();
  recente.setItem(P.CLE_STOCKAGE, JSON.stringify({version: 37, epoque: 0, modules: {}}) /* (lot « la première ») */);
  assert.equal(P.sauverReuni(recente, a, null, options), null);
  // La page range sa case par sauverReuni, et garde le parcours réuni.
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /const reuni = PARCOURS\.sauverReuni\(storage\(\), parcours, codeSuivi, optionsFusion\(\), memoireCase\);\n\s*if \(reuni\) \{[^}]*marquerSeriePerimee\(reuni\);\s*parcours = reuni;\s*\}/);
});

test("Codex 4 — le journal plein : un jour parti ne revient pas, quel que soit l'ordre des réunions", () => {
  const recent = [];
  for (let jour = 200; recent.length < 1997; jour += 1) recent.push(900000 + jour, 9, 10);
  const S = P.normaliserGestes(recent);
  const A = [900100, 9];
  const B = [900100, 9, 10, 11];
  const F = P.fusionnerGestes;
  const resultats = [F(F(A, B), S), F(A, F(B, S)), F(F(A, S), B), F(B, F(A, S)), F(S, F(B, A))];
  resultats.forEach((r, i) => assert.deepEqual(r, resultats[0], `regroupement ${i}`));
  assert.ok(resultats[0].length <= P.GESTES.garder);
  assert.equal(resultats[0][0], 800100, "le jour 100 est parti, et retenu");
  assert.ok(!P.gestesDe(resultats[0]).some(g => g.jour === P.ajouterJours("2026-01-01", 100)));
  // Une vieille copie qui revient après le départ du jour : rien ne bouge, et rien ne repart.
  let x = resultats[0];
  for (let k = 0; k < 6; k += 1) {
    const suivant = F(x, k % 2 ? A : B);
    assert.deepEqual(suivant, x, `réception ${k + 1}`);
    x = suivant;
  }
  // Un geste noté un jour déjà parti (une horloge revenue très en arrière) : rien.
  const p = Object.assign(P.creerParcours(), {gestes: x});
  const apres = tente(p, rate, "2026-04-11", "A1", 1);
  assert.deepEqual(apres.gestes, x);
});

test("Codex 7 — un jour illisible : ses gestes ne glissent jamais sur le jour d'avant, lus ici ou après le serveur", () => {
  assert.deepEqual(P.normaliserGestes([900010, 13, 907811, 9, 900012, 9]), [900010, 13, 900012, 9]);
  // Ce que le serveur rend (il laisse passer 907 811, un nombre au-delà de 999 999 devient 0) se lit pareil.
  assert.deepEqual(P.normaliserGestes([900010, 13, 907811, 9, 0, 900012, 9]), [900010, 13, 900012, 9]);
  // Un seul geste abîmé (0) ne fait rien perdre à ses voisins.
  assert.deepEqual(P.normaliserGestes([900010, 13, 0, 9]), [900010, 9, 13]);
  // (2e relecture, point 6 : 1 000 000 lu tel quel = un jour illisible ; le serveur en fait 907 811 — même résultat.)
  assert.deepEqual(P.normaliserGestes([900010, 13, 1000000, 9, 900012, 9]), [900010, 13, 900012, 9]);
  assert.deepEqual(P.normaliserGestes([900010, 13, 907811, 9, 900012, 9]), [900010, 13, 900012, 9]);
  assert.match(lire("../_serveur/public/lib/applis.php"), /'gestes' => \['liste', \['entier', 0, 999999, 907811\], 2000\]/);
});

test("Codex 9 — la même copie reçue deux fois ne double rien ; la même erreur faite deux fois sur un appareil compte deux ; une fois sur chacun de deux appareils, une (limite connue)", () => {
  const base = P.creerParcours();
  const une = tente(base, rate, J, "A1", 1);
  const compte = p => quoi(p).filter(q => q === `${J} A1-1 tenteRate`).length;
  assert.equal(compte(P.fusionner(une, une, options)), 1, "la même copie, deux fois");
  assert.equal(compte(tente(une, rate, J, "A1", 1)), 2, "deux fois sur le même appareil");
  assert.equal(compte(P.fusionner(une, tente(base, rate, J, "A1", 1), options)), 1, "une fois sur chacun de deux appareils hors ligne : une — la fiche lit des gestes vus, pas un compte exact");
});

// Des séances finies, une par jour (comme tests/defi-calcul-lot-K1-donnees.test.mjs).
function seance(p, jour, alea) {
  p = P.ouvrirSeance(p, CARTE, {aujourdhui: jour, alea});
  P.tirerCalculsDuJour(p, CARTE, {aujourdhui: jour, maximum: 999}).forEach(c => {
    let r = P.appliquerRetour(p, {module: c.module, niveau: c.niveau, juste: true, ms: 1500, type: "P"}, {aujourdhui: jour});
    if (r.mouvement.secondAVenir) r = P.appliquerRetour(r.parcours, {module: c.module, niveau: c.niveau, juste: true, ms: 1500, type: "P"}, {aujourdhui: jour});
    p = r.parcours;
  });
  p = P.noterTemps(p, 120);
  p = P.terminerCalculsDuJour(p, {aujourdhui: jour, carte: CARTE}).parcours;
  return P.seanceOuverte(p, jour) ? P.fermerSeance(p, CARTE, {aujourdhui: jour, force: true}).parcours : p;
}
const DEBUT = "2026-08-01";
function quatreVingts() {
  let p = P.creerParcours();
  for (let n = 0; n < 80; n += 1) p = seance(p, P.ajouterJours(DEBUT, n), (n % 97 + 1) / 100);
  return p;
}
// Ce qu'une page d'avant la version 25 gardait : les `garder` dernières séances, le compte entier.
function gardees(p, version, debut, fin) {
  const q = JSON.parse(JSON.stringify(p));
  q.version = version;
  q.seances = q.seances.slice(debut, fin);
  P.JOURNAL.forEach(champ => { q.journal[champ] = q.journal[champ].slice(debut, fin); });
  return q;
}

test("Codex 8 — la page vérifie que le navigateur a pris l'envoi de fermeture ; refusé (un gros paquet), l'envoi ordinaire part, et l'onglet qui revient renvoie", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /return Boolean\(navigator\.sendBeacon\) && navigator\.sendBeacon\(SUIVI_URL \+ "\/api\/parcours\.php",\s*new Blob\(\[paquet\], \{type: "text\/plain;charset=UTF-8"\}\)\) === true;/);
  assert.match(page, /annulerEnvoiGroupe\(\);\n\s*if \(!parti\) envoyerMaintenant\(\);/);
  assert.match(page, /if \(envoiPossible\(\) && sync\.dirty\) envoyerParcours\(\);/);
});

// ---------------------------------------------------------------------------
// 2e relecture de Codex (14/12/2026). Le test « du relecteur hostile » (toutes
// les réunions, au plafond) est à part : tests/defi-calcul-lot-journal-des-etoiles-fusions.test.mjs.

// Les trois copies de la 2e relecture : A = séances 21 à 80 (version 24, compte 80), B = 1 à 6 (compte 6),
// C = 1 à 60 (compte 60), toutes de la même histoire de 80 séances.
function troisCopies(p) {
  const a = gardees(p, 24, 20, 80);
  const b = gardees(p, 23, 0, 6);
  b.seance.n = 6;
  const c = gardees(p, 24, 0, 60);
  c.seance.n = 60;
  return [a, b, c];
}
function toutesLesReunions(copies, o) {
  if (copies.length === 1) return [copies[0]];
  const resultats = [];
  copies.forEach((x, i) => copies.forEach((y, j) => {
    if (i !== j) toutesLesReunions([P.fusionner(x, y, o), ...copies.filter((_, k) => k !== i && k !== j)], o).forEach(r => resultats.push(r));
  }));
  return resultats;
}

// ------------------------------------------------------- le lot réduit
//
// 14/12, après la 4e relecture de Codex : la réunion DIFFÉRÉE des écritures
// d'un autre onglet (événement « storage », 3e livraison) est retirée en
// entier. Elle causait trois défauts : une étoile de la case sans code qui
// rejoignait l'élève qui se connecte ; la 21e écriture qui chassait la seule
// preuve d'un gain ; un onglet fermé avant la réunion. Deux onglets ne se
// réunissent plus qu'au rangement (sauverReuni : synchrone, la case du code
// DU MOMENT, relue en entier dès qu'elle a changé).
const PAGE_ELEVE = lire("../outils/calcul_mental/defi_calcul_modules.html");
const codeA = "ABCD23";
const codeB = "WXYZ45";

test("lot réduit — la page n'écoute plus les écritures des autres onglets : aucune réunion hors d'un rangement", () => {
  assert.doesNotMatch(PAGE_ELEVE, /addEventListener\(\s*["']storage["']/);
  assert.doesNotMatch(PAGE_ELEVE, /noterEcritureDUnAutreOnglet|reunirLesEcrituresDesAutres|ecrituresDesAutres/);
  // La case n'est écrite que par sauverCase (sauverReuni), avec le code du moment.
  assert.match(PAGE_ELEVE, /const reuni = PARCOURS\.sauverReuni\(storage\(\), parcours, codeSuivi, optionsFusion\(\), memoireCase\);\n\s*if \(reuni\) \{[^}]*marquerSeriePerimee\(reuni\);\s*parcours = reuni;\s*\}/);
  assert.equal((PAGE_ELEVE.match(/PARCOURS\.sauverReuni\(/g) || []).length, 1, "un seul endroit range la case");
  assert.doesNotMatch(PAGE_ELEVE, /PARCOURS\.sauver\(storage\(\)/, "plus aucune écriture sans relecture");
});

test("lot réduit, défaut 1 — une étoile de la case sans code ne rejoint jamais un élève, ni l'étoile d'un élève un autre élève ou la case sans code", () => {
  const s = caseVide();
  // Quelqu'un joue sans code sur cet appareil : A2 dans la case sans code.
  P.sauverReuni(s, tente(P.creerParcours(), six, J, "A2", 1), null, options, {});
  // Un élève se connecte (code A), gagne A1, range — dix fois, pendant que la case sans code change encore.
  let a = tente(P.creerParcours(), six, J, "A1", 1);
  const memA = {};
  for (let k = 0; k < 10; k += 1) {
    a = P.sauverReuni(s, a, codeA, options, memA);
    P.sauverReuni(s, tente(P.charger(s, null), rate, J, "M2", 1), null, options, {});
  }
  // Un autre élève (code B) sur le même appareil : F2.
  P.sauverReuni(s, tente(P.creerParcours(), six, J, "F2", 1), codeB, options, {});
  a = P.sauverReuni(s, a, codeA, options, memA);
  const [sans, deA, deB] = [P.charger(s, null), P.charger(s, codeA), P.charger(s, codeB)];
  assert.deepEqual(Object.keys(a.modules), ["A1"], "la mémoire de l'élève A : son étoile seule");
  assert.deepEqual(Object.keys(deA.modules), ["A1"], "la case de l'élève A");
  assert.deepEqual(quoi(deA), [`${J} A1-1 gagneeTente`], "son journal : ses gestes seuls");
  assert.deepEqual(Object.keys(deB.modules), ["F2"], "la case de l'élève B");
  assert.deepEqual(quoi(deB), [`${J} F2-1 gagneeTente`]);
  assert.deepEqual(Object.keys(sans.modules).sort(), ["A2", "M2"], "la case sans code : rien d'un élève");
  assert.ok(!quoi(sans).some(g => /A1-1|F2-1/.test(g)));
  // Les trois cases sont trois clés différentes.
  assert.equal(new Set([P.cleStockage(null, s), P.cleStockage(codeA, s), P.cleStockage(codeB, s)]).size, 3);
});

test("lot réduit, défaut 2 — après 25 écritures d'un autre onglet (plus que les 20 de l'ancienne file), l'étoile gagnée une seule fois est toujours dans la case", () => {
  for (const code of [null, codeA]) {
    const s = caseVide();
    // L'onglet A gagne A1 et range UNE fois ; il n'écrira plus.
    P.sauverReuni(s, tente(P.creerParcours(), six, J, "A1", 1), code, options, {});
    // L'onglet B, ouvert avant (il ne connaît pas A1), range 25 fois de suite, avec sa mémoire.
    let b = tente(P.creerParcours(), six, J, "A2", 1);
    const memB = {};
    for (let k = 0; k < 25; k += 1) {
      b = P.sauverReuni(s, tente(b, rate, J, "M2", 1), code, options, memB);
      assert.ok(P.charger(s, code).modules.A1.b[0] > 0, `écriture ${k + 1} : A1 est dans la case`);
    }
    const lu = P.charger(s, code);
    assert.ok(lu.modules.A1.b[0] > 0 && lu.modules.A2.b[0] > 0 && b.modules.A1.b[0] > 0, "les deux étoiles, dans la case et dans la mémoire de B");
    assert.equal(quoi(lu).filter(g => g === `${J} A1-1 gagneeTente`).length, 1, "le gain de A1 : une fois au journal");
    assert.equal(quoi(lu).filter(g => g === `${J} M2-1 tenteRate`).length, 25, "les 25 « Je tente » ratés de B");
  }
});

test("lot réduit, défaut 2 (suite) — deux onglets qui rangent à tour de rôle, 30 fois chacun, chacun avec ses gains : rien ne se perd, rien ne se double", () => {
  const s = caseVide();
  const etoiles = ["A1", "A2", "M2", "D1", "F2", "M4"];
  let [a, b] = [P.creerParcours(), P.creerParcours()];
  const [memA, memB] = [{}, {}];
  const gagnees = new Set();
  for (let k = 0; k < 30; k += 1) {
    if (k < 3) { a = tente(a, six, J, etoiles[k], 1); gagnees.add(etoiles[k]); }
    a = P.sauverReuni(s, a, codeA, options, memA);
    if (k < 3) { b = tente(b, six, J, etoiles[3 + k], 1); gagnees.add(etoiles[3 + k]); }
    b = P.sauverReuni(s, b, codeA, options, memB);
    const lu = P.charger(s, codeA);
    gagnees.forEach(m => assert.ok(lu.modules[m] && lu.modules[m].b[0] > 0, `tour ${k} : ${m} est dans la case`));
  }
  a = P.sauverReuni(s, a, codeA, options, memA);
  assert.deepEqual(P.normaliserParcours(a, {aujourdhui: J}), P.normaliserParcours(b, {aujourdhui: J}), "les deux onglets ont fini par la même chose");
  assert.deepEqual(quoi(a).sort(), etoiles.map(m => `${J} ${m}-1 gagneeTente`).sort(), "six gains, chacun une fois");
});

test("lot réduit, défaut 3 — un onglet gagne une étoile, range et FERME aussitôt : l'autre onglet, au rangement suivant, la garde (rien n'attend plus une minuterie)", () => {
  const s = caseVide();
  let b = P.sauverReuni(s, tente(P.creerParcours(), six, J, "A2", 1), codeA, options, {});
  const memB = {};
  b = P.sauverReuni(s, b, codeA, options, memB);
  // L'onglet A : ouvert, gagne A1, range, fermé. Personne ne le prévient de rien, il ne rangera plus.
  P.sauverReuni(s, tente(P.charger(s, codeA), six, J, "A1", 1), codeA, options, {});
  // B range à son tour, tout de suite (synchrone) : il relit la case, qui a changé.
  b = P.sauverReuni(s, tente(b, rate, J, "M2", 1), codeA, options, memB);
  const lu = P.charger(s, codeA);
  assert.ok(lu.modules.A1.b[0] > 0 && lu.modules.A2.b[0] > 0 && b.modules.A1.b[0] > 0);
  assert.deepEqual(quoi(lu).sort(), [`${J} A1-1 gagneeTente`, `${J} A2-1 gagneeTente`, `${J} M2-1 tenteRate`]);
  // Et si B ferme lui aussi sans jamais ranger : la case garde ce que A y a mis (rien n'a été écrasé).
  const s2 = caseVide();
  P.sauverReuni(s2, tente(P.creerParcours(), six, J, "A2", 1), codeA, options, {});
  P.sauverReuni(s2, tente(P.charger(s2, codeA), six, J, "A1", 1), codeA, options, {});
  const lu2 = P.charger(s2, codeA);
  assert.ok(lu2.modules.A1.b[0] > 0 && lu2.modules.A2.b[0] > 0);
});

test("lot réduit, limite connue — une case écrasée par une écriture qui ne passe pas par sauverReuni (deux onglets au même instant) : l'onglet écrasé remet son étoile à son rangement suivant", () => {
  const s = caseVide();
  const a = tente(P.creerParcours(), six, J, "A1", 1);
  const b = tente(P.creerParcours(), six, J, "A2", 1);
  const memB = {};
  P.sauverReuni(s, b, null, options, memB);
  s.setItem(P.CLE_STOCKAGE, JSON.stringify(P.normaliserParcours(a, {aujourdhui: J})));
  const bRattrape = P.sauverReuni(s, b, null, options, memB);
  const lu = P.charger(s, null);
  assert.ok(lu.modules.A1.b[0] > 0 && lu.modules.A2.b[0] > 0 && bRattrape.modules.A1.b[0] > 0, "les deux étoiles");
  assert.deepEqual(quoi(lu), [`${J} A1-1 gagneeTente`, `${J} A2-1 gagneeTente`]);
});

test("Codex 2-4 — la page retient ce qu'elle a écrit : tant que la case n'a pas changé, elle n'est pas relue ; changée par un autre onglet, elle l'est", () => {
  const s = caseVide();
  let lectures = 0;
  const compte = Object.assign({}, s, {getItem: k => { if (k === P.CLE_STOCKAGE) lectures += 1; return s.getItem(k); }, setItem: s.setItem, key: s.key});
  Object.defineProperty(compte, "length", {get: () => s.length});
  const memA = {};
  const memB = {};
  let a = P.sauverReuni(compte, tente(P.creerParcours(), six, J, "A1", 1), null, options, memA);
  lectures = 0;
  a = P.sauverReuni(compte, tente(a, rate, J, "M2", 1), null, options, memA);
  assert.ok(lectures <= 3, `${lectures} lectures : une pour savoir que rien n'a changé (et la version)`);
  // Un autre onglet (sa propre mémoire) range une étoile : la case a changé, A la relit et garde tout.
  P.sauverReuni(compte, tente(P.creerParcours(), six, J, "A2", 1), null, options, memB);
  a = P.sauverReuni(compte, a, null, options, memA);
  const lu = P.charger(s, null);
  assert.ok(lu.modules.A1.b[0] > 0 && lu.modules.A2.b[0] > 0 && a.modules.A2.b[0] > 0);
  assert.deepEqual(quoi(lu).sort(), [`${J} A1-1 gagneeTente`, `${J} A2-1 gagneeTente`, `${J} M2-1 tenteRate`]);
  // Le même résultat qu'en relisant à chaque fois.
  const sans = caseVide();
  let b = P.sauverReuni(sans, tente(P.creerParcours(), six, J, "A1", 1), null, options);
  b = P.sauverReuni(sans, tente(b, rate, J, "M2", 1), null, options);
  P.sauverReuni(sans, tente(P.creerParcours(), six, J, "A2", 1), null, options);
  b = P.sauverReuni(sans, b, null, options);
  assert.deepEqual(a, b);
  assert.equal(s.getItem(P.CLE_STOCKAGE), sans.getItem(P.CLE_STOCKAGE));
});

test("Codex 2-5 — une marque ailleurs qu'en tête du journal est écartée seule : elle n'efface aucun jour", () => {
  assert.deepEqual(P.normaliserGestes([900010, 13, 807810, 9, 900012, 9]), [900010, 9, 13, 900012, 9]);
  assert.deepEqual(P.normaliserGestes([800005, 807810, 900010, 13]), [800005, 900010, 13], "la 2e coupe en tête : écartée (une seule de chaque)");
  assert.deepEqual(P.normaliserGestes([700300, 900010, 13, 600200]), [900010, 13], "de 600 000 à 799 999 : rien, écarté seul");
  assert.deepEqual(P.normaliserGestes([900010, 13, 700300, 9]), [900010, 9, 13]);
  // Et une tentative suivante se note.
  const p = Object.assign(P.creerParcours(), {gestes: P.normaliserGestes([900010, 13, 807810, 9])});
  assert.ok(quoi(tente(p, rate, J, "A1", 1)).includes(`${J} A1-1 tenteRate`));
});

test("Relecture finale — le cache d'un onglet ne prend pas pour sienne une écriture intercalée", () => {
  for (const code of [null, codeA]) {
    const s = caseVide();
    const cle = P.cleStockage(code, s);
    const memA = {};
    const a = tente(P.creerParcours(), six, J, "A1", 1);
    const b = P.noterRate(tente(P.creerParcours(), six, J, "A2", 1),
      {module: "A2", niveau: 1, texte: "2 + 1 = □", ecrit: "4", attendue: "3", activite: 1}, {aujourdhui: J, minute: 600});
    // B lit la case juste après l'écriture de A, la complète, puis ferme.
    const ecrire = s.setItem;
    s.setItem = (k, texte) => {
      ecrire(k, texte);
      if (k !== cle) return;
      s.setItem = ecrire;
      P.sauverReuni(s, b, code, options, {});
    };
    const local = P.sauverReuni(s, a, code, options, memA);
    const complet = P.charger(s, code);
    assert.equal(P.ratesDe(complet.rates).length, 1);
    assert.equal(quoi(complet).length, 2);
    const suite = P.sauverReuni(s, tente(local, rate, J, "M2", 1), code, options, memA);
    for (const p of [suite, P.charger(s, code)]) {
      assert.deepEqual(p.rates, complet.rates, "le calcul raté de B reste présent");
      assert.ok(p.modules.A1.b[0] && p.modules.A2.b[0]);
      assert.deepEqual(quoi(p).sort(), [...quoi(complet), J + " M2-1 tenteRate"].sort());
    }
  }
});

test("Relecture finale — la remise à zéro dans un autre onglet périme la série en cours", () => {
  const extraire = (a, b) => PAGE_ELEVE.slice(PAGE_ELEVE.indexOf("function " + a + "("), PAGE_ELEVE.indexOf("function " + b + "("));
  const fabriquer = new Function("PARCOURS", "CORE", "state", "storage", "codeSuivi", "optionsFusion", "jourCourant", `
    let parcours = PARCOURS.charger(storage(), codeSuivi), pageAncienne = false;
    const MODE_PROF = false, memoireCase = {}, verifierPageAncienne = () => false;
    let nonGarde = false;
    ${extraire("marquerSeriePerimee", "arreterActivite")}
    ${extraire("sauverCase", "sauverParcours")}
    ${extraire("activiteDe", "repondreSerie")}
    const sauverParcours = sauverCase;
    return {noterCalculRate, parcours: () => parcours};
  `);
  for (const code of [null, codeA]) {
    const s = caseVide();
    const serie = {genre: "tente"};
    const page = fabriquer(P, CORE, {running: true, serie, answer: "72"}, () => s, code, () => options, () => J);
    const q = {calcul: {module: "A2", niveau: 3, texte: "38 + □ = 100", reponse: 62}};
    page.noterCalculRate(serie, q, false);
    assert.equal(P.ratesDe(page.parcours().rates).length, 1);
    assert.ok(!serie.perimee);
    P.sauverReuni(s, P.remettreAZero(P.charger(s, code)), code, options, {});
    page.noterCalculRate(serie, q, false);
    assert.equal(page.parcours().epoque, 1);
    page.noterCalculRate(serie, q, true);
    assert.deepEqual(P.charger(s, code).rates, [], "la série précédente ne verse aucune erreur dans la nouvelle époque");
    assert.equal(serie.perimee, true, "finish doit ignorer aussi le bilan de cette série");
  }
});
