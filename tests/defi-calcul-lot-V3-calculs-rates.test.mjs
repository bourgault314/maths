// Défi calcul — lot V3 « les calculs ratés » (30/11/2026, choix de Gwenaël
// du 29/11 à 22 h 47 : voir OÙ ses élèves se trompent, garder les 30
// derniers calculs ratés de chaque élève). Ce que le test garde :
//  - tous les calculs que l'appli pose aujourd'hui s'écrivent avec
//    l'alphabet fermé du moteur (MORCEAUX), et toutes leurs réponses avec
//    l'alphabet des réponses ; l'alphabet et l'ordre des modules ne font que
//    s'allonger au bout ;
//  - noterRate garde le calcul, la réponse donnée (« Je ne sais pas »
//    compris), la bonne, l'étoile, le jour, l'activité ; 30 au plus, les plus
//    récents ; rien d'autre ne bouge ;
//  - une progression de version 17 se relit sans rien perdre ;
//  - deux appareils : chaque calcul raté une fois, la même réunion dans les
//    deux sens ; « Effacer mon historique » vide la liste ;
//  - « Et un pirate ? » : une rangée abîmée (un mot inventé, des lettres
//    dans une réponse, une étoile ou une activité qui n'existe pas, une
//    liste coupée) est écartée entière ;
//  - la place : le pire cas tient sous les plafonds de Défi calcul ;
//  - la page : un premier calcul faux est noté, jamais en mode professeur.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {parcoursComplet} from "../scripts/generer-parcours-reference-defi-calcul.mjs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const V17 = JSON.parse(lire("../_serveur/tests/parcours-version-17-defi-calcul.json"));
const PAGE = lire("../outils/calcul_mental/defi_calcul_modules.html");
const A = P.ACTIVITES;
const T = P.RATES.taille;

const rate = (texte, ecrit, attendue, plus = {}) => Object.assign({module: "A2", niveau: 3, texte, ecrit, attendue, activite: A.tente}, plus);
const noter = (p, r, jour = "2026-12-01") => P.noterRate(p, r, {aujourdhui: jour});

test("l'alphabet ne fait que s'allonger au bout ; l'ordre des modules non plus (une rangée gardée se relit pareil)", () => {
  assert.deepEqual(P.MORCEAUX.slice(0, 49), ["",
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
    " ", " ", " ", "+", "−", "×", "÷", "=", "□", "(", ")", "/", ",", ".", "€", "%", "?", ":", "-",
    "de", "c’est", "moitié", "double", "billes", "cm", "kg", "L", "m", "est", "élèves", "proche", "donc", "g", "œufs", "sur", "entre", "et"]);
  assert.ok(P.MORCEAUX.length <= 100, "99 morceaux au plus (deux chiffres chacun)");
  assert.deepEqual(P.CODES.slice(0, 75), ["A1", "A10", "A11", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9",
    "M4", "M1", "M2", "M3", "M5", "M6", "M13", "M7", "M8", "M9", "M10", "M11", "M12", "C1", "C3", "C4",
    "D1", "D2", "D3", "D4", "D5", "D6", "D7", "D8", "D9", "F2", "F1", "F3", "F4", "F5", "F6", "F8", "F9", "F11",
    "D10", "D11", "D12", "D13", "D14", "D15", "F7", "F10", "F12", "F13", "P1", "P2", "P3", "P4", "R1", "R2", "R3", "R4", "R5", "R6",
    "X1", "X2", "X3", "X4", "X5", "X6", "X7", "C2", "C5", "D16"]);
  assert.deepEqual(A, {tente: 1, apprendsAide: 2, apprends: 3, encore: 4, retour: 5});
});

test("tous les calculs que l'appli pose aujourd'hui s'écrivent (« Je tente », J'apprends, les retours), avec leur bonne réponse", () => {
  let vus = 0;
  const pasEcrits = new Set();
  const ok = calcul => {
    if (!calcul || !calcul.texte) return;
    vus += 1;
    const p = noter(P.creerParcours(), {module: calcul.module, niveau: calcul.niveau, texte: calcul.texte, ecrit: "7",
      attendue: CORE.ecrireReponse(calcul, calcul.reponse), activite: A.tente});
    const [lu] = P.ratesDe(p.rates);
    if (!lu || lu.texte !== calcul.texte || lu.attendue !== CORE.ecrireReponse(calcul, calcul.reponse)) pasEcrits.add(`${calcul.module}-${calcul.niveau} : ${calcul.texte}`);
  };
  CORE.ORDRE.forEach(cle => {
    for (let g = 1; g <= 6; g += 1) {
      CORE.genererTentative(cle, {graine: g * 2654435761 >>> 0}).forEach(ok);
      const serie = CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25});
      serie.forEach(ok);
      (serie.reserve || []).forEach(ok);
      for (let sorte = 0; sorte < 4; sorte += 1) ok(CORE.genererUn(cle, g * 31 + sorte, {tour: sorte, sorte}));
    }
  });
  assert.ok(vus > 30000, `${vus} calculs`);
  assert.deepEqual([...pasEcrits].slice(0, 10), [], "un calcul de l'appli ne s'écrit pas : ajouter son mot AU BOUT de MORCEAUX");
});

test("noterRate : le calcul, la réponse donnée, la bonne, l'étoile, le jour, l'activité ; « Je ne sais pas » ; une fraction ; rien d'autre ne bouge", () => {
  const depart = P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 1, reponses: Array.from({length: P.calculsDeTentative(CARTE, "A1", 1)}, () => ({juste: true, ms: 1500}))},
    {aujourdhui: "2026-11-30", carte: CARTE}).parcours;
  let p = noter(depart, rate("38 + □ = 100", "72", "62"), "2026-11-30");
  p = noter(p, rate("1/10 + 1/10 + 1/10 = □/10", "", "3", {module: "F8", niveau: 1, activite: A.retour}));
  p = noter(p, rate("6 × □ = 5", "6/5", "5/6", {module: "F11", niveau: 2, activite: A.encore}));
  p = noter(p, rate("7 × 8 = □", "5.4", "56", {module: "M4", niveau: 6, activite: A.apprendsAide}));
  assert.equal(p.rates.length, 4 * T);
  assert.deepEqual(P.ratesDe(p.rates), [
    // Le plus récent jour en tête ; dans un jour, rangés par leurs nombres (l'étoile d'abord, à rebours).
    {module: "F11", niveau: 2, jour: "2026-12-01", activite: 4, texte: "6 × □ = 5", donnee: "6/5", attendue: "5/6"},
    {module: "F8", niveau: 1, jour: "2026-12-01", activite: 5, texte: "1/10 + 1/10 + 1/10 = □/10", donnee: "", attendue: "3"},
    {module: "M4", niveau: 6, jour: "2026-12-01", activite: 2, texte: "7 × 8 = □", donnee: "5,4", attendue: "56"},
    {module: "A2", niveau: 3, jour: "2026-11-30", activite: 1, texte: "38 + □ = 100", donnee: "72", attendue: "62"}
  ]);
  // Rien d'autre ne bouge.
  assert.deepEqual(Object.assign({}, p, {rates: []}), P.normaliserParcours(depart, {aujourdhui: "2026-12-01"}));
  // Que des nombres, bornés comme le serveur les borne.
  assert.ok(p.rates.every(n => Number.isInteger(n) && n >= 0 && n <= 999999));
  // Le résumé du professeur les rend.
  assert.deepEqual(P.resumeProf(p, CARTE, "2026-12-01").rates, P.ratesDe(p.rates));
});

test("30 au plus, les plus récents ; un calcul que l'alphabet ne sait pas écrire est gardé sans son texte ; une demande fausse ne change rien", () => {
  let p = P.creerParcours();
  for (let i = 0; i < 40; i += 1) p = noter(p, rate(`38 + □ = ${100 + i}`, String(i), "62"), P.ajouterJours("2026-11-01", i));
  assert.equal(p.rates.length, 30 * T);
  const lus = P.ratesDe(p.rates);
  assert.equal(lus[0].texte, "38 + □ = 139");
  assert.equal(lus[29].texte, "38 + □ = 110");
  // Un mot que l'alphabet ne connaît pas.
  const q = noter(P.creerParcours(), rate("Combien font 2 + 3 ?", "6", "5"));
  assert.deepEqual(P.ratesDe(q.rates)[0], {module: "A2", niveau: 3, jour: "2026-12-01", activite: 1, texte: "", donnee: "6", attendue: "5"});
  // Des lettres tapées sont retirées de la réponse (le clavier n'en a pas).
  assert.equal(P.ratesDe(noter(P.creerParcours(), rate("38 + □ = 100", "7a2", "62")).rates)[0].donnee, "72");
  // Une étoile, une activité, un jour qui n'existent pas : rien n'est noté.
  const vide = P.creerParcours();
  [rate("1 + 1", "3", "2", {module: "Z9"}), rate("1 + 1", "3", "2", {niveau: 99}), rate("1 + 1", "3", "2", {activite: 6}),
    rate("1 + 1", "3", "2", {activite: "tente"}), null, "texte"].forEach(r => assert.deepEqual(P.noterRate(vide, r, {aujourdhui: "2026-12-01"}).rates, []));
  assert.deepEqual(P.noterRate(vide, rate("1 + 1", "3", "2"), {aujourdhui: "hier"}).rates, []);
  // Une réponse trop longue (plus de 9 caractères) : rien n'est noté.
  assert.deepEqual(noter(vide, rate("1 + 1", "1234567890", "2")).rates, []);
});

test("une progression de version 17 se relit sans rien perdre (`rates` vide) ; la version 18 garde ses calculs ratés", () => {
  assert.equal(V17.version, 17);
  assert.equal(P.VERSION, 18);
  const relue = P.normaliserParcours(V17, {aujourdhui: "2026-12-01"});
  const commeV18 = P.normaliserParcours(Object.assign({}, V17, {version: 18, rates: []}), {aujourdhui: "2026-12-01"});
  assert.deepEqual(relue, commeV18);
  assert.deepEqual(relue.rates, []);
  // Une copie de version 17 qui porterait des calculs ratés (aucune page de
  // version 17 ne les écrit) : ils ne sont pas lus.
  const avec = noter(P.creerParcours(), rate("38 + □ = 100", "72", "62"));
  assert.deepEqual(P.normaliserParcours(Object.assign({}, V17, {rates: avec.rates}), {aujourdhui: "2026-12-01"}).rates, []);
  // Reçue du serveur en version 17 : la page la récrit une fois en 18.
  assert.equal(P.recevoir(relue, V17, {aujourdhui: "2026-12-01", carte: CARTE}).apporte, true);
});

test("deux appareils : chaque calcul raté une fois, la même réunion dans les deux sens ; l'époque la plus haute gagne ; « Effacer mon historique » vide la liste", () => {
  let commun = noter(P.creerParcours(), rate("38 + □ = 100", "72", "62"), "2026-11-28");
  let a = noter(commun, rate("7 × 8 = □", "54", "56", {module: "M4", niveau: 6}), "2026-11-29");
  let b = noter(commun, rate("6 × □ = 5", "6/5", "5/6", {module: "F11", niveau: 2}), "2026-11-30");
  // Le même calcul raté deux fois, de la même façon, sur un appareil.
  b = noter(b, rate("38 + □ = 100", "72", "62"), "2026-11-28");
  const ab = P.fusionner(a, b, {aujourdhui: "2026-12-01"});
  const ba = P.fusionner(b, a, {aujourdhui: "2026-12-01"});
  assert.deepEqual(ab.rates, ba.rates);
  assert.deepEqual(P.ratesDe(ab.rates).map(r => r.texte), ["6 × □ = 5", "7 × 8 = □", "38 + □ = 100", "38 + □ = 100"]);
  assert.deepEqual(P.fusionner(ab, ab, {aujourdhui: "2026-12-01"}).rates, ab.rates, "réunir deux fois ne change rien");
  assert.deepEqual(P.fusionner(ab, a, {aujourdhui: "2026-12-01"}).rates, ab.rates);
  // Trente de chaque côté : les trente plus récents des deux.
  let x = P.creerParcours();
  let y = P.creerParcours();
  for (let i = 0; i < 30; i += 1) {
    x = noter(x, rate(`38 + □ = ${100 + i}`, "1", "62"), P.ajouterJours("2026-10-01", 2 * i));
    y = noter(y, rate(`38 + □ = ${200 + i}`, "1", "62"), P.ajouterJours("2026-10-02", 2 * i));
  }
  const xy = P.fusionner(x, y, {aujourdhui: "2026-12-01"});
  assert.equal(xy.rates.length, 30 * T);
  assert.equal(P.ratesDe(xy.rates)[0].jour, "2026-11-29");
  assert.equal(P.ratesDe(xy.rates)[29].jour, "2026-10-31");
  // Effacer mon historique (remettreAZero) : une époque plus haute, sans calcul raté — elle gagne.
  const neuf = P.remettreAZero(ab);
  assert.deepEqual(neuf.rates, []);
  assert.deepEqual(P.fusionner(ab, neuf, {aujourdhui: "2026-12-01"}).rates, []);
  assert.deepEqual(P.fusionner(neuf, ab, {aujourdhui: "2026-12-01"}).rates, []);
});

test("Et un pirate ? une rangée abîmée est écartée entière, les autres restent ; une liste trop longue est coupée", () => {
  const bonne = noter(P.creerParcours(), rate("38 + □ = 100", "72", "62")).rates;
  const relire = rates => P.normaliserParcours(Object.assign(P.creerParcours(), {rates}), {aujourdhui: "2026-12-01"}).rates;
  assert.deepEqual(relire(bonne), bonne);
  const abimer = (place, valeur) => { const r = bonne.slice(); r[place] = valeur; return r; };
  const abimees = [
    abimer(0, 99999), // une étoile qui n'existe pas
    abimer(0, 300 + 9), // A2 n'a pas de niveau 9
    abimer(2, 6), abimer(2, 0), // une activité qui n'existe pas
    abimer(1, 7811), // un jour trop loin
    abimer(3, 999999), // le morceau 99 n'existe pas
    abimer(3, 400000), // un morceau après la fin
    abimer(16, 404040), // des lettres dans la réponse donnée (« moitié »)
    abimer(19, 303030), // un mot à la place de la bonne réponse
    abimer(5, -1), abimer(5, 1.5), abimer(5, "72"), abimer(5, null)
  ];
  abimees.forEach((r, i) => assert.deepEqual(relire([...bonne, ...r]), bonne, `rangée abîmée n° ${i}`));
  // Une liste coupée au milieu d'une rangée : la rangée incomplète part.
  assert.deepEqual(relire([...bonne, ...bonne.slice(0, 10)]), bonne);
  // Pas une liste : rien.
  [null, "rates", {0: 1}, 42].forEach(r => assert.deepEqual(relire(r), []));
  // Mille rangées : trente restent.
  assert.equal(relire(Array.from({length: 1000}, () => bonne).flat()).length, 30 * T);
  // Le texte récrit n'est fait que de morceaux de l'alphabet : jamais de balise.
  P.ratesDe(bonne).forEach(r => assert.ok(!/[<>&"]/.test(r.texte + r.donnee + r.attendue)));
});

test("la place : le pire cas (trente calculs ratés, chaque nombre à sa plus grande largeur) tient sous les 3 000 clés et 60 000 octets ; le serveur garde 660 nombres", () => {
  const pire = P.mesurer(parcoursComplet({pire: true, causes: P.SEUILS.causes}));
  assert.deepEqual(pire, {cles: 2056, octets: 41899});
  assert.ok(pire.cles < 3000 && pire.octets < 60000);
  const applis = lire("../_serveur/public/lib/applis.php");
  assert.match(applis, /'longueurs' => \['rates' => 660\]/);
  assert.match(applis, /'version_min' => 18,/);
  assert.equal(30 * T, 660);
});

test("la page : un premier calcul faux (« Je ne sais pas » compris) est noté, avec son activité — jamais en mode professeur ; l'adresse du moteur change", () => {
  assert.match(PAGE, /if \(!juste && !MODE_PROF\) noterCalculRate\(serie, question, passe\);/);
  const repondre = PAGE.slice(PAGE.indexOf("function repondreSerie(passe)"), PAGE.indexOf("function next(passe)"));
  assert.ok(repondre.indexOf("noterCalculRate") > repondre.indexOf("if (!question.retour)"), "seulement la première réponse à un calcul");
  assert.match(PAGE, /ecrit: passe \? "" : state\.answer/);
  assert.match(PAGE, /attendue: CORE\.ecrireReponse\(calcul, calcul\.reponse\)/);
  assert.match(PAGE, /if \(serie\.genre === "tente"\) return A\.tente;/);
  assert.match(PAGE, /if \(serie\.genre === "jour"\) return A\.retour;/);
  // J'écris et On te montre (repondreTemps) ne notent rien.
  const temps = PAGE.slice(PAGE.indexOf("function repondreTemps()"), PAGE.indexOf("function repondreTemps()") + 4000);
  assert.ok(!temps.includes("noterCalculRate"));
  assert.match(PAGE, /<script src="\.\/defi_calcul_mon_parcours\.js\?v=20261130-6"><\/script>/);
});

test("la page du professeur : la fiche, la fiche imprimée, la carte de la classe — posées par createElement et textContent ; les copies du moteur sont celles du site", () => {
  const prof = lire("../_serveur/public/prof/index.php");
  assert.equal(lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"));
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.match(prof, /id="dc-rates" hidden/);
  assert.match(prof, /cellule\.append\(blocRatesEleve\(lu\)\);/);
  assert.match(prof, /section\("Ses derniers calculs ratés"\);/);
  assert.match(prof, /dessinerRatesClasse\(\);\n    dessinerQuiSentraine\(\);/);
  const bloc = prof.slice(prof.indexOf("// ----- Défi calcul, lot V3"), prof.indexOf("function dessinerQuiSentraine()"));
  assert.ok(bloc.length > 2000);
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(bloc), "rien ne devient du HTML");
  // Cachée et vidée hors de l'onglet, comme les autres cartes de Défi calcul.
  assert.match(prof, /"dc-aider", "dc-rates"\]\.forEach/);
  assert.match(prof, /"dc-reprendre-corps", "dc-rates-corps"\]/);
});
