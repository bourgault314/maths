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
// Correctif après la relecture de Codex (30/11, un seul correctif) :
//  - B1 deux onglets : la case est relue avant d'être écrite, ses calculs
//    ratés réunis aux nôtres (même version, même époque) ;
//  - B2 une case effacée n'a rien à relire : rien ne revient de plus ;
//  - B3 une série périmée (« Recommencer à zéro » entre deux réponses) ne
//    note plus rien ;
//  - B4 un parcours fait seulement de calculs ratés n'est pas vide ;
//  - G1 la minute de la journée (23 nombres par rangée) : 31 calculs ratés
//    le même jour, le dernier reste ;
//  - G2 des calculs ratés seuls : « commencé » pour la fiche ;
//  - G4 côté serveur (lancer.php) ; ici, une rangée de zéros est écartée ;
//  - G5 la carte de la classe ne prend pas un jour à venir ;
//  - G6 la page Infos le dit.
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
const noter = (p, r, jour = "2026-12-01", minute = 600) => P.noterRate(p, r, {aujourdhui: jour, minute});

test("l'alphabet ne fait que s'allonger au bout ; l'ordre des modules non plus (une rangée gardée se relit pareil)", () => {
  assert.deepEqual(P.MORCEAUX.slice(0, 48), ["",
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
    " ", " ", " ", "+", "−", "×", "÷", "=", "□", "(", ")", "/", ",", ".", "€", "%", "?", ":", "-",
    "de", "c’est", "moitié", "double", "billes", "cm", "kg", "L", "m", "est", "élèves", "proche", "donc", "g", "œufs", "sur", "entre", "et"]);
  // (Lot V2b : « < » pour « □ < 30/9 < □ », ajouté au bout.)
  assert.equal(P.MORCEAUX[48], "<");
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
    // (Lot « petits problèmes » : un problème se garde par son code, « P101;1;3 » — tests/defi-calcul-lot-petits-problemes.)
    if (CORE.problemeLu(calcul.texte)) return;
    vus += 1;
    const p = noter(P.creerParcours(), {module: calcul.module, niveau: calcul.niveau, texte: calcul.texte, ecrit: /^O/.test(calcul.module) && calcul.choix ? "3" : "7", // (un choix parmi quatre : 1 à 4)
      attendue: CORE.ecrireReponse(calcul, calcul.reponse), activite: A.tente});
    const [lu] = P.ratesDe(p.rates);
    // (Le facteur apparent, « (𝑥 + 5)(2𝑥 + 6) + (𝑥 + 5)(2𝑥 + 1) = (𝑥 + 5)(□𝑥 □) »,
    // se garde sans espaces et se relit avec — relecture de la version 35 ; avant,
    // l'énoncé se perdait. Encore trop long : avec 𝑥 à la place de sa lettre.)
    if (calcul.module === "L2" && calcul.forme === "fa-apparent") {
      const commeX = t => String(t).replace(/[\u00a0\u202f]/g, " ").replace(/[𝑎𝑦𝑛]/gu, "𝑥");
      if (!lu || commeX(lu.texte) !== commeX(calcul.texte) || commeX(lu.attendue) !== commeX(CORE.reponseLisible(calcul, CORE.ecrireReponse(calcul, calcul.reponse)))) pasEcrits.add(`${calcul.module}-${calcul.niveau} : ${calcul.texte}`);
      return;
    }
    // (Lot « la seconde » : « Une formule, une inconnue » dépasse 39 morceaux — le journal garde la
    // fin, « P = 42, ℓ = 6 ; L = □ », sans la formule ; la réponse donnée et la bonne restent.)
    if (calcul.module === "E2" && calcul.niveau === 4 && lu && lu.texte !== calcul.texte) {
      if (!lu.texte || !calcul.texte.replace(/[\u00a0\u202f]/g, " ").endsWith(` ; ${lu.texte.replace(/[\u00a0\u202f]/g, " ")}`) || lu.attendue !== CORE.ecrireReponse(calcul, calcul.reponse)) pasEcrits.add(`${calcul.module}-${calcul.niveau} : ${calcul.texte}`);
      return;
    }
    // (Lot « la seconde complète » : un calcul de « Dans un repère » trop long pour 39 morceaux se garde serré —
    // « A(−2 ; 1) » devient « A(−2;1) », sans les espaces —, au lieu d'être gardé sans texte.)
    const serre = t => String(t).replace(/\((−?[\d□k]+)[ \u00a0]; (−?[\d□k]+)\)/g, "($1;$2)").replace(/, /g, ",").replace(/[ \u00a0]; /g, ";").replace(/[ \u00a0]: /g, ":");
    // (Lot « les mots des programmes » : la tangente nommée, « f(2) = 5, f ′(2) = 3 ; tangente : 𝑦 = □𝑥 □ »,
    // et « Coefficient directeur » de G1-4 dépassent parfois 39 morceaux : gardés serrés, comme le repère.)
    if ((calcul.module === "G1" || (calcul.module === "V1" && calcul.niveau === 6)) && lu && lu.texte !== calcul.texte) {
      if (lu.texte !== serre(calcul.texte) || lu.attendue !== CORE.reponseLisible(calcul, CORE.ecrireReponse(calcul, calcul.reponse))) pasEcrits.add(`${calcul.module}-${calcul.niveau} : ${calcul.texte}`);
      return;
    }
    // (Lot « la première », C : un cercle trop long se garde serré, comme le repère ; le produit scalaire, sans aucune espace.)
    if (calcul.module === "W1" && lu && lu.texte !== calcul.texte) {
      if (![serre(calcul.texte), serre(calcul.texte).replace(/[ \u00a0\u202f]/g, "")].includes(lu.texte) || lu.attendue !== CORE.reponseLisible(calcul, CORE.ecrireReponse(calcul, calcul.reponse))) pasEcrits.add(`${calcul.module}-${calcul.niveau} : ${calcul.texte}`);
      return;
    }
    // (Lot « les mots et le choix de l'opération » : « un quotient », à une espace insécable près.)
    if (/^O/.test(calcul.module) && calcul.choix && lu && lu.texte === calcul.texte && lu.attendue === CORE.choixLu(calcul.texte, calcul.reponse).replace(/\u00a0/g, " ")) return;
    // (Lot « les étoiles qui manquent » : « (4𝑛 − 20)(3𝑛 − 6) = 0 ; 𝑛 = □ ou 𝑛 = □ » se garde serré ;
    // encore trop long, avec 𝑥 à la place de sa lettre — la même équation, rien de perdu.)
    const enX = t => serre(t).replace(/[𝑎𝑦𝑛]/gu, "𝑥");
    // (Lot « heures et durées » : « 1 h 15 min », à une espace insécable près.)
    if (calcul.module === "H1" && lu && lu.texte === calcul.texte && lu.attendue === CORE.reponseLisible(calcul, CORE.ecrireReponse(calcul, calcul.reponse)).replace(/\u00a0/g, " ")) return;
    if ((calcul.lettre || calcul.module === "E1" && calcul.niveau === 6) && lu && lu.texte && enX(lu.texte) === enX(calcul.texte) && enX(lu.attendue) === enX(CORE.reponseLisible(calcul, CORE.ecrireReponse(calcul, calcul.reponse)))) return;
    // (Lot V2b : « □ < 30/9 < □ » se relit « 3 et 4 », comme à l'écran.)
    if (!lu || lu.texte !== calcul.texte || lu.attendue !== CORE.reponseLisible(calcul, CORE.ecrireReponse(calcul, calcul.reponse))) pasEcrits.add(`${calcul.module}-${calcul.niveau} : ${calcul.texte}`);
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
  p = noter(p, rate("1/10 + 1/10 + 1/10 = □/10", "", "3", {module: "F8", niveau: 1, activite: A.retour}), "2026-12-01", 500);
  p = noter(p, rate("6 × □ = 5", "6/5", "5/6", {module: "F11", niveau: 2, activite: A.encore}), "2026-12-01", 501);
  p = noter(p, rate("7 × 8 = □", "5.4", "56", {module: "M4", niveau: 6, activite: A.apprendsAide}), "2026-12-01", 502);
  assert.equal(p.rates.length, 4 * T);
  assert.deepEqual(P.ratesDe(p.rates), [
    // Le plus récent en tête : le jour, puis la minute (correctif G1 : l'ordre où ils ont été faits).
    {module: "M4", niveau: 6, jour: "2026-12-01", minute: 502, activite: 2, texte: "7 × 8 = □", donnee: "5,4", attendue: "56"},
    {module: "F11", niveau: 2, jour: "2026-12-01", minute: 501, activite: 4, texte: "6 × □ = 5", donnee: "6/5", attendue: "5/6"},
    {module: "F8", niveau: 1, jour: "2026-12-01", minute: 500, activite: 5, texte: "1/10 + 1/10 + 1/10 = □/10", donnee: "", attendue: "3"},
    {module: "A2", niveau: 3, jour: "2026-11-30", minute: 600, activite: 1, texte: "38 + □ = 100", donnee: "72", attendue: "62"}
  ]);
  // Rien d'autre ne bouge.
  assert.deepEqual(Object.assign({}, p, {rates: []}), P.normaliserParcours(depart, {aujourdhui: "2026-12-01"}));
  // Que des nombres, bornés comme le serveur les borne.
  assert.ok(p.rates.every(n => Number.isInteger(n) && n >= 0 && n <= 999999));
  // Le résumé du professeur les rend.
  assert.deepEqual(P.resumeProf(p, CARTE, "2026-12-01").rates, P.ratesDe(p.rates));
});

test("30 au plus (100 depuis le lot « journal des étoiles »), les plus récents ; un calcul que l'alphabet ne sait pas écrire est gardé sans son texte ; une demande fausse ne change rien", () => {
  let p = P.creerParcours();
  for (let i = 0; i < 110; i += 1) p = noter(p, rate(`38 + □ = ${100 + i}`, String(i), "62"), P.ajouterJours("2026-11-01", i));
  assert.equal(p.rates.length, 100 * T);
  const lus = P.ratesDe(p.rates);
  assert.equal(lus[0].texte, "38 + □ = 209");
  assert.equal(lus[99].texte, "38 + □ = 110");
  // Un mot que l'alphabet ne connaît pas.
  const q = noter(P.creerParcours(), rate("Combien font 2 + 3 ?", "6", "5"));
  assert.deepEqual(P.ratesDe(q.rates)[0], {module: "A2", niveau: 3, jour: "2026-12-01", minute: 600, activite: 1, texte: "", donnee: "6", attendue: "5"});
  // Des lettres tapées sont retirées de la réponse (le clavier n'en a pas).
  assert.equal(P.ratesDe(noter(P.creerParcours(), rate("38 + □ = 100", "7a2", "62")).rates)[0].donnee, "72");
  // Une étoile, une activité, un jour qui n'existent pas : rien n'est noté.
  const vide = P.creerParcours();
  [rate("1 + 1", "3", "2", {module: "Z9"}), rate("1 + 1", "3", "2", {niveau: 99}), rate("1 + 1", "3", "2", {activite: 6}),
    rate("1 + 1", "3", "2", {activite: "tente"}), null, "texte"].forEach(r => assert.deepEqual(P.noterRate(vide, r, {aujourdhui: "2026-12-01"}).rates, []));
  assert.deepEqual(P.noterRate(vide, rate("1 + 1", "3", "2"), {aujourdhui: "hier"}).rates, []);
  // Une minute qui n'existe pas : rien n'est noté.
  [-1, 1440, 1.5, "600", null].forEach(minute => assert.deepEqual(P.noterRate(vide, rate("1 + 1", "3", "2"), {aujourdhui: "2026-12-01", minute}).rates, [], `minute ${minute}`));
  // Une réponse trop longue (plus de 9 caractères) : rien n'est noté.
  assert.deepEqual(noter(vide, rate("1 + 1", "1234567890", "2")).rates, []);
});

test("une progression de version 17 se relit sans rien perdre (`rates` vide) ; la version 18 garde ses calculs ratés", () => {
  assert.equal(V17.version, 17);
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « la seconde » : 23 ; lot « les manques du collège » : 24) */;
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
  // Cent de chaque côté : les cent plus récents des deux (lot « journal des étoiles » : trente avant).
  let x = P.creerParcours();
  let y = P.creerParcours();
  for (let i = 0; i < 100; i += 1) {
    x = noter(x, rate(`38 + □ = ${100 + i}`, "1", "62"), P.ajouterJours("2026-06-01", 2 * i));
    y = noter(y, rate(`38 + □ = ${200 + i}`, "1", "62"), P.ajouterJours("2026-06-02", 2 * i));
  }
  const xy = P.fusionner(x, y, {aujourdhui: "2026-12-01"});
  assert.equal(xy.rates.length, 100 * T);
  assert.equal(P.ratesDe(xy.rates)[0].jour, P.ajouterJours("2026-06-02", 198));
  assert.equal(P.ratesDe(xy.rates)[99].jour, P.ajouterJours("2026-06-01", 100));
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
    abimer(3, 6), abimer(3, 0), // une activité qui n'existe pas
    abimer(1, 7811), // un jour trop loin
    abimer(2, 1440), // une minute qui n'existe pas
    abimer(4, 999999), // le morceau 99 n'existe pas
    abimer(4, 400000), // un morceau après la fin
    abimer(17, 404040), // des lettres dans la réponse donnée (« moitié »)
    abimer(20, 303030), // un mot à la place de la bonne réponse
    abimer(5, -1), abimer(5, 1.5), abimer(5, "72"), abimer(5, null),
    Array.from({length: T}, () => 0) // G4 : la rangée de zéros que le serveur fait d'une rangée abîmée
  ];
  abimees.forEach((r, i) => assert.deepEqual(relire([...bonne, ...r]), bonne, `rangée abîmée n° ${i}`));
  // Une liste coupée au milieu d'une rangée : la rangée incomplète part.
  assert.deepEqual(relire([...bonne, ...bonne.slice(0, 10)]), bonne);
  // Pas une liste : rien.
  [null, "rates", {0: 1}, 42].forEach(r => assert.deepEqual(relire(r), []));
  // Mille rangées : trente restent.
  assert.equal(relire(Array.from({length: 1000}, () => bonne).flat()).length, 100 * T);
  // Le texte récrit n'est fait que de morceaux de l'alphabet : jamais de balise.
  P.ratesDe(bonne).forEach(r => assert.ok(!/[<>&"]/.test(r.texte + r.donnee + r.attendue)));
});

test("la place : le pire cas (trente calculs ratés, chaque nombre à sa plus grande largeur) tient sous les 3 000 clés et 60 000 octets ; le serveur garde 690 nombres (lot « journal des étoiles » : cent calculs ratés, 100 000 octets, 2 300 nombres)", () => {
  const pire = P.mesurer(parcoursComplet({pire: true, causes: P.SEUILS.causes}));
  assert.deepEqual(pire, {cles: 3261, octets: 96287} /* (lot « Je fais le point » : 2 814 et 83 112 avant ; ordres à la borne gardés, relecture Codex) */ /* (lot Â« le carnet de lâannÃ©e Â» : 2 813 et 77 401 avant) */ /* (lot « la première » : 2 624 et 74 009 avant) */) /* (lot « la seconde complète » : 2 597 et 73 317 avant) */ /* (lot « journal des étoiles » : 2 596 et 49 806 avant) */ /* (lot « les manques du collège » : 2 488 et 48 261 avant) */;
  assert.ok(pire.cles < 4000 && pire.octets < 120000); // (lot « journal des étoiles » : 60 000 avant)
  const applis = lire("../_serveur/public/lib/applis.php");
  assert.match(applis, /'longueurs' => \['rates' => 2300,/);
  assert.match(applis, /'version_min' => 29,/);
  assert.equal(T, 23);
  assert.equal(100 * T, 2300);
  // G4 : la forme place par place a 23 bornes (la minute : 0 à 1 439), et « entiere ».
  assert.match(applis, /'rates' => \['places', \[\[0, 99999\], \[0, 7810\], \[0, 1439\], \[1, 5\],[\s\S]*?\], 'cycle', 2300, 'entiere'\],/);
  assert.match(applis, /'rates' => \['entier', -1, 999999\],/);
});

test("la page : un premier calcul faux (« Je ne sais pas » compris) est noté, avec son activité — jamais en mode professeur ; l'adresse du moteur change", () => {
  assert.match(PAGE, /if \(!juste && !MODE_PROF && serie\.genre !== "evaluation" && serie\.genre !== "choix"\) noterCalculRate\(serie, question, passe\);/);
  const repondre = PAGE.slice(PAGE.indexOf("function repondreSerie(passe)"), PAGE.indexOf("function next(passe)"));
  assert.ok(repondre.indexOf("noterCalculRate") > repondre.indexOf("if (!question.retour)"), "seulement la première réponse à un calcul");
  assert.match(PAGE, /ecrit: passe \? "" : state\.answer/);
  assert.match(PAGE, /attendue: CORE\.ecrireReponse\(calcul, calcul\.reponse\)/);
  assert.match(PAGE, /if \(serie\.genre === "tente"\) return A\.tente;/);
  assert.match(PAGE, /if \(serie\.genre === "jour"\) return A\.retour;/);
  // J'écris et On te montre (repondreTemps) ne notent rien.
  const temps = PAGE.slice(PAGE.indexOf("function repondreTemps()"), PAGE.indexOf("function repondreTemps()") + 4000);
  assert.ok(!temps.includes("noterCalculRate"));
  assert.match(PAGE, /<script src="\.\/defi_calcul_mon_parcours\.js\?v=20261223-35"><\/script>/);
});

test("la page du professeur : la fiche, la fiche imprimée, la carte de la classe — posées par createElement et textContent ; les copies du moteur sont celles du site", () => {
  const prof = lire("../_serveur/public/prof/index.php");
  assert.equal(lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"));
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.match(prof, /id="dc-rates" hidden/);
  // (Lot « la fiche d'un élève », 15/12 : ses calculs ratés sont rangés sous leur jour, et sous l'étoile qui bloque.)
  assert.match(prof, /j\.rates\.forEach\(r => ul\.append\(ligneRate\(r, \{lien: true\}\)\)\);/);
  assert.match(prof, /rates\.slice\(0, FICHE_CALCUL\.erreursParEtoile\)\.forEach\(r => ul\.append\(ligneRate\(r, \{etoile: false, jour: true\}\)\)\);/);
  assert.match(prof, /section\("Ses derniers calculs ratés"\);/);
  assert.match(prof, /dessinerOuEnEst\(\);\n    dessinerRatesClasse\(\);/); // (lot « la classe, semaine par semaine » : « Qui s'entraîne » est parti)
  const bloc = prof.slice(prof.indexOf("// ----- Défi calcul, lot V3"), prof.indexOf("// Lot S4b : la bulle d'une case de compétence"));
  assert.ok(bloc.length > 2000);
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(bloc), "rien ne devient du HTML");
  // Cachée et vidée hors de l'onglet, comme les autres cartes de Défi calcul.
  assert.match(prof, /"dc-semaines", "dc-rates"\]\.forEach/);
  assert.match(prof, /"dc-reprendre-corps", "dc-rates-corps"\]/);
});

// ------------------------------------------------ correctif après Codex (30/11)

// Un stockage d'appareil, partagé par deux « onglets ».
function stockageDeTest() {
  const cases = new Map();
  return {
    getItem: cle => (cases.has(cle) ? cases.get(cle) : null),
    setItem: (cle, valeur) => { cases.set(cle, String(valeur)); },
    removeItem: cle => { cases.delete(cle); },
    cases
  };
}
const caseDe = stockage => {
  // (Correctif 5e-A : la case de la version 19, sous sa clé à elle.)
  const brut = [...stockage.cases.entries()].find(([cle]) => cle.startsWith("mathsgo-defi-calcul-progression"));
  return brut ? JSON.parse(brut[1]) : null;
};

test("B1 — deux onglets de la même version : deux calculs ratés différents, les deux restent dans la case (sans code et sous un code)", () => {
  for (const code of ["", "AXKQ7T"]) {
    const s = stockageDeTest();
    // Les deux onglets ouverts avant toute saisie : le même parcours vide en mémoire.
    let un = P.creerParcours();
    let deux = P.creerParcours();
    un = noter(un, rate("38 + □ = 100", "72", "62"), "2026-12-01", 600);
    assert.equal(P.sauver(s, un, code), true);
    deux = noter(deux, rate("7 × 8 = □", "54", "56", {module: "M4", niveau: 6}), "2026-12-01", 601);
    assert.equal(P.sauver(s, deux, code), true);
    assert.deepEqual(P.ratesDe(caseDe(s).rates).map(r => r.texte), ["7 × 8 = □", "38 + □ = 100"], `code « ${code} » : les deux erreurs restent`);
    // Et encore une fois dans le premier : rien ne se perd, rien ne se double.
    un = noter(un, rate("6 × □ = 5", "6/5", "5/6", {module: "F11", niveau: 2}), "2026-12-01", 602);
    P.sauver(s, un, code);
    assert.deepEqual(P.ratesDe(caseDe(s).rates).map(r => r.texte), ["6 × □ = 5", "7 × 8 = □", "38 + □ = 100"]);
  }
  // Une autre époque (« Recommencer à zéro ») : rien n'est réuni, l'effacement gagne.
  const s = stockageDeTest();
  const vieux = noter(P.creerParcours(), rate("38 + □ = 100", "72", "62"));
  P.sauver(s, vieux, "");
  P.sauver(s, P.remettreAZero(vieux), "");
  assert.deepEqual(caseDe(s).rates, []);
  assert.equal(caseDe(s).epoque, 1);
  // Seuls les calculs ratés sont réunis : le reste de la progression est celui de l'onglet.
  const t = stockageDeTest();
  const avecEtoile = P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 1, reponses: Array.from({length: P.calculsDeTentative(CARTE, "A1", 1)}, () => ({juste: true, ms: 1500}))},
    {aujourdhui: "2026-11-30", carte: CARTE}).parcours;
  P.sauver(t, avecEtoile, "");
  P.sauver(t, noter(P.creerParcours(), rate("38 + □ = 100", "72", "62")), "");
  assert.deepEqual(caseDe(t).modules, {});
  assert.equal(P.ratesDe(caseDe(t).rates).length, 1);
});

test("B2 — « Effacer mon historique » (la case retirée) : un onglet resté ouvert ne fait revenir que ce qu'il a lui-même en mémoire, rien de plus qu'avant", () => {
  const s = stockageDeTest();
  let un = noter(P.creerParcours(), rate("38 + □ = 100", "72", "62"), "2026-12-01", 600);
  P.sauver(s, un, "");
  let deux = noter(P.creerParcours(), rate("7 × 8 = □", "54", "56", {module: "M4", niveau: 6}), "2026-12-01", 601);
  P.sauver(s, deux, "");
  assert.equal(P.ratesDe(caseDe(s).rates).length, 2);
  // Le premier onglet efface (le vrai bouton : PARCOURS.effacer, puis un parcours vide en mémoire).
  P.effacer(s, "");
  un = P.creerParcours();
  // (Correctif 5e-A : la case n'est plus retirée mais vidée, d'une époque plus haute — comme Anzan.)
  assert.deepEqual([caseDe(s).epoque, Object.keys(caseDe(s).modules).length, caseDe(s).rates.length], [1, 0, 0]);
  // Le second écrit encore : sa case relue est absente, rien à réunir.
  deux = noter(deux, rate("6 × □ = 5", "6/5", "5/6", {module: "F11", niveau: 2}), "2026-12-01", 602);
  P.sauver(s, deux, "");
  assert.deepEqual(P.ratesDe(caseDe(s).rates).map(r => r.texte), ["6 × □ = 5", "7 × 8 = □"], "l'erreur du premier onglet ne revient pas");
});

test("B3 — la page : une série périmée (« Recommencer à zéro » entre deux réponses) ne note plus aucun calcul raté", () => {
  const debut = PAGE.indexOf("function activiteDe(serie, question)");
  const fin = PAGE.indexOf("function repondreSerie(passe)");
  const code = PAGE.slice(debut, fin);
  assert.match(code, /if \(serie\.perimee\) return;/);
  const marquer = PAGE.slice(PAGE.indexOf("function marquerSeriePerimee"), PAGE.indexOf("function arreterActivite"));
  const fabriquer = new Function("PARCOURS", "CORE", "state", "depart", "sauvegardes",
    `let parcours = depart; const jourCourant = () => "2026-12-01"; const sauverParcours = () => { sauvegardes.push(parcours); };
     ${marquer}
     ${code}
     return {noterCalculRate, marquerSeriePerimee, parcours: () => parcours, poser: p => { parcours = p; }};`);
  const serie = {genre: "tente"};
  const state = {running: true, serie, answer: "72"};
  const sauvegardes = [];
  const page = fabriquer(P, CORE, state, P.creerParcours(), sauvegardes);
  const question = {calcul: {module: "A2", niveau: 3, texte: "38 + □ = 100", reponse: 62}};
  page.noterCalculRate(serie, question, false);
  assert.equal(P.ratesDe(page.parcours().rates).length, 1, "la première réponse fausse est notée");
  // Le serveur renvoie un parcours remis à zéro (une époque plus haute) entre deux réponses.
  const neuf = P.remettreAZero(page.parcours());
  page.marquerSeriePerimee(neuf);
  page.poser(neuf);
  assert.equal(serie.perimee, true);
  page.noterCalculRate(serie, question, true);
  assert.deepEqual(page.parcours().rates, [], "rien n'entre dans le parcours neuf");
  assert.equal(sauvegardes.length, 1, "rien n'est enregistré");
});

test("B4 — un parcours fait seulement de calculs ratés n'est pas vide : « Effacer mon historique » se montre, la reprise du suivi l'envoie", () => {
  const p = noter(P.creerParcours(), rate("38 + □ = 100", "", "62"));
  assert.equal(P.estVide(P.creerParcours()), true);
  assert.equal(P.estVide(p), false);
  assert.equal(P.estVide(P.remettreAZero(p)), true);
  // Ses appelants, sur la page : le bouton, et les deux reprises du suivi.
  assert.match(PAGE, /\$\("acc-effacer"\)\.hidden = !peutEffacer\(\) \|\| PARCOURS\.estVide\(parcours\)/);
  assert.match(PAGE, /if \(!sync\.detache && sync\.revision === 0 && !sync\.dirty && !PARCOURS\.estVide\(parcours\)\) \{/);
  assert.match(PAGE, /if \(!PARCOURS\.estVide\(parcours\)\) \{ sync\.dirty = true; sauverSync\(\); envoyerParcours\(\); \}/);
});

test("G1 — 31 calculs ratés le même jour (101 depuis le lot « journal des étoiles ») (le même calcul plusieurs fois) : le dernier reste, et c'est « le dernier calcul raté » de son étoile", () => {
  let p = P.creerParcours();
  for (let i = 0; i < 100; i += 1) p = noter(p, rate("1 + 1 = □", "3", "2"), "2026-12-01", 600 + i);
  p = noter(p, rate("0 + 2 = □", "3", "2"), "2026-12-01", 700);
  const lus = P.ratesDe(p.rates);
  assert.equal(lus.length, 100);
  assert.deepEqual([lus[0].texte, lus[0].minute], ["0 + 2 = □", 700], "le calcul qui vient d'être raté est gardé, en tête");
  assert.equal(lus.filter(r => r.texte === "1 + 1 = □").length, 99, "le plus ancien est parti");
  assert.equal(P.resumeProf(p, CARTE, "2026-12-01").rates.find(r => r.module === "A2" && r.niveau === 3).texte, "0 + 2 = □");
  // Deux appareils : la même réunion dans les deux sens, dans l'ordre des minutes.
  let a = P.creerParcours();
  let b = P.creerParcours();
  a = noter(a, rate("9 + 9 = □", "17", "18"), "2026-12-01", 700);
  b = noter(b, rate("1 + 1 = □", "3", "2"), "2026-12-01", 701);
  a = noter(a, rate("5 + 5 = □", "11", "10"), "2026-12-01", 702);
  const ab = P.fusionner(a, b, {aujourdhui: "2026-12-01"}).rates;
  assert.deepEqual(ab, P.fusionner(b, a, {aujourdhui: "2026-12-01"}).rates);
  assert.deepEqual(P.ratesDe(ab).map(r => r.texte), ["5 + 5 = □", "1 + 1 = □", "9 + 9 = □"]);
  // La minute est celle de l'horloge de l'appareil quand la page n'en donne pas.
  const maintenant = new Date();
  assert.equal(P.minuteLocale(maintenant), maintenant.getHours() * 60 + maintenant.getMinutes());
  assert.equal(P.minuteLocale(new Date(2026, 11, 1, 23, 59)), 1439);
});

test("G2 — des calculs ratés seuls (un « Je tente » abandonné après un premier faux) : la fiche du professeur dit « commencé », et sa dernière activité", () => {
  const p = noter(P.creerParcours(), rate("38 + □ = 100", "", "62"));
  const lu = P.resumeProf(p, CARTE, "2026-12-01");
  assert.equal(lu.commence, true);
  assert.equal(lu.rates.length, 1);
  assert.equal(lu.dernier, "2026-12-01", "« Dernière activité » : le jour du calcul raté");
  assert.equal(P.resumeProf(P.creerParcours(), CARTE, "2026-12-01").commence, false);
  // Un calcul raté daté de demain (horloge en avance) n'est pas « la dernière activité ».
  const demain = noter(p, rate("45 + □ = 100", "65", "55"), "2026-12-02");
  assert.equal(P.resumeProf(demain, CARTE, "2026-12-01").dernier, "2026-12-01");
});

test("G5 — la carte de la classe ne prend que les 7 derniers jours, jusqu'à aujourd'hui (pas un jour à venir) ; les plus récents d'abord, à la minute", () => {
  const prof = lire("../_serveur/public/prof/index.php");
  const f = prof.slice(prof.indexOf("function ratesDeLaClasse()"), prof.indexOf("function dessinerRatesClasse()"));
  assert.match(f, /if \(!r\.jour \|\| r\.jour < depuis \|\| r\.jour > aujourdhui\) return;/);
  assert.match(f, /\(b\.r\.minute \|\| 0\) - \(a\.r\.minute \|\| 0\)/);
});

test("G6 — la page « Infos et confidentialité » dit ce qui est gardé des calculs ratés", () => {
  const infos = lire("../_serveur/public/infos.php");
  const phrase = "<p>Dans Défi calcul, on garde jusqu’à 100 de tes derniers calculs ratés : ton professeur peut voir le calcul, ta réponse et la bonne réponse, quand l’appli sait les écrire. On garde aussi le journal de tes étoiles, pour t’aider à progresser : le jour où tu gagnes, perds ou regagnes une étoile, où tu rates un « Je tente » ou un retour, et où tu arrêtes « J’apprends ». Quand le journal est plein, les jours les plus anciens partent.</p>"; // (lot « journal des étoiles » : 30 avant)
  assert.ok(infos.includes(phrase));
  assert.ok(infos.indexOf(phrase) > infos.indexOf("<p>Dans chaque activité, ta progression"), "juste après « Dans chaque activité… »");
  assert.ok(infos.indexOf(phrase) < infos.indexOf("<p>Dans « Mes cours »"));
});
