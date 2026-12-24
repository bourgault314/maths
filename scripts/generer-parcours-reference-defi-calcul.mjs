// La progression de référence de Défi calcul : une progression COMPLÈTE telle
// que defi_calcul_mon_parcours.js la produit, dans son format (version 13
// depuis le lot K1b « les bases en trois classes », 26/11/2026 : six étages,
// neuf étoiles de plus ; version 14 depuis le lot P1, 27/11 : la sorte ratée dans `x`) — les 74 modules,
// toutes les étoiles dans une boîte (1 à 7), toutes les causes, la séance et
// son plan, les dates. Elle sert de garde-fou entre l'appli et le serveur
// (lot 2b) : le serveur ne garde que ce qu'il connaît (lib/progression.php),
// et ce fichier doit ressortir identique de son filtre. Si l'appli gagne un
// champ, la référence change (tests/defi-calcul-mon-parcours.test.mjs le
// vérifie).
//
// Usage :
//   node scripts/generer-parcours-reference-defi-calcul.mjs            (affiche la référence)
//   node scripts/generer-parcours-reference-defi-calcul.mjs --ecrire   (écrit
//       _serveur/tests/parcours-reference-defi-calcul.json)

import {createRequire} from "node:module";
import {writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const PARCOURS = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");

// Les clés que le serveur déclare pour « defi-calcul » (lib/applis.php), en
// plus des 74 codes de module et des numéros de cause. Version 12 : par
// étoile `b`, `e`, `a`, `x`, `r`, `q`, `pe`, `d`, `s`, `ar`, `g` ; la séance
// `jour`, `etape`, `n`, `i`, `g`, `p`, `j`, `parts` ; le journal et ses onze
// listes ; `ceintures`, `paliers`, `quarts`.
// Correctif K1 (26/11/2026) : `prenom` n'en est plus — le prénom d'un
// visiteur sans code reste sur l'appareil, le paquet envoyé ne le porte pas
// et le serveur ne le garderait pas ; `parts` (ce que chaque onglet a fait
// dans la séance ouverte) s'ajoute.
// Lot P1 (27/11/2026), version 14 : aucune clé de plus — la sorte d'un calcul
// raté à un retour (0 à 60) est rangée dans `x`, × 4 (0 à 243).
// Lot « deux appareils » (29/11/2026, correctif du 30/11), version 16 : par
// étoile `w` (le dernier geste réglé).
// Lot V3 « les calculs ratés » (30/11/2026), version 18 : `rates`.
// Lot 5e-A (02/12/2026), version 19 : aucune clé de plus (cinq modules
// neufs, neuf ceintures).
// Lot « Jusqu'à 20 » (08/12/2026), version 20 : aucune clé de plus (sept
// modules neufs, dix ceintures).
// Lot « correctifs de la relecture 3e-B » (09/12/2026), version 21 : aucune
// clé de plus (la version monte pour qu'une page de version 20 restée ouverte
// se recharge au lieu de perdre des calculs ratés aux mots neufs).
// Lot « ajouts de la 3e » (09/12/2026), version 22 : aucune clé de plus
// (trois mots neufs au journal des calculs ratés, règle 50).
// Lot « la seconde » (09-10/12/2026), version 23 : aucune clé de plus
// (une deuxième table de mots au journal des calculs ratés, règle 50).
// Lot « les manques du collège » (10/12/2026), version 24 : aucune clé de
// sorte neuve ; quatre codes de module de plus (N1, N2, P7, M15), F11 une
// place de plus, neuf mots au journal.
// Lot « journal des étoiles » (13/12/2026), version 25 : `gestes` (le
// journal des étoiles) ; 100 calculs ratés.
// Lot « le carnet de l'année » (17/12/2026), version 30 : `carnet` (un jour
// de travail par rangée de quatre nombres, 300 jours).
// Lot « Je fais le point » (19/12/2026), version 32 : `points` (un point par
// rangée de six nombres, 20 points).
export const CLES_DECLAREES = Object.freeze(["version", "epoque", "modules", "vu", "b", "e", "a", "x", "r", "q", "pe", "d", "s", "ar", "g", "w", "m", "v", "c",
  "seance", "jour", "etape", "n", "i", "p", "j", "parts", "seances", "journal", "calculs", "justes", "nouveautes", "prouvees", "rouges", "minutes", "numero",
  "seuls", "seulsJustes", "tests", "testsRates", "jours", "ceintures", "paliers", "quarts", "rates", "gestes", "carnet", "points"]);

// Lot V3 « les calculs ratés » : la liste `rates`, telle que noterRate
// l'écrit. La référence : six calculs ratés, un par activité (« Je ne sais
// pas » compris), dont un en fraction et un calcul que l'alphabet ne sait pas
// écrire (gardé sans son texte). Le pire cas : trente calculs, chaque nombre
// à sa plus grande largeur (six chiffres ; le jour le plus lointain, la
// dernière minute de la journée — correctif après Codex, G1).
export function ratesComplets({pire = false} = {}) {
  let p = PARCOURS.creerParcours();
  if (pire) {
    const neufs = "9".repeat(PARCOURS.RATES.calcul * PARCOURS.RATES.parNombre);
    // (Lots « mots et opérations », « heures et durées » : les étoiles O et H
    // gardent leur calcul en quelques nombres, jamais à la plus grande largeur.)
    const dernier = PARCOURS.CODES.filter(code => !/^[OH]\d/.test(code)).pop();
    for (let i = 0; i < PARCOURS.RATES.garder; i += 1) {
      p = PARCOURS.noterRate(p, {module: dernier, niveau: PARCOURS.NIVEAUX[dernier], texte: neufs, ecrit: "9".repeat(9), attendue: "9".repeat(8) + String(i % 10),
        activite: PARCOURS.ACTIVITES.retour}, {aujourdhui: "2047-05-20", minute: 1439});
    }
    return p.rates;
  }
  const A = PARCOURS.ACTIVITES;
  [["A2", 3, "38 + □ = 100", "72", "62", A.tente, "2026-11-20", 615],
    ["M4", 6, "7 × 8 = □", "54", "56", A.retour, "2026-11-21", 482],
    ["F8", 1, "1/10 + 1/10 + 1/10 = □/10", "", "3", A.apprends, "2026-11-22", 1003],
    ["D16", 1, "38 × 29 = 1\u202f102, donc 3,8 × 2,9 = □", "110,2", "11,02", A.apprendsAide, "2026-11-23", 840],
    ["F11", 2, "6 × □ = 5", "6/5", "5/6", A.encore, "2026-11-24", 9],
    ["A1", 1, "Combien font 2 + 3 ?", "6", "5", A.tente, "2026-11-25", 1200]]
    .forEach(([module, niveau, texte, ecrit, attendue, activite, jour, minute]) => {
      p = PARCOURS.noterRate(p, {module, niveau, texte, ecrit, attendue, activite}, {aujourdhui: jour, minute});
    });
  return p.rates;
}

// Lot « journal des étoiles » : la liste `gestes`, telle que le moteur
// l'écrit. La référence : trois jours, les sept gestes. Le pire cas : la
// liste pleine (2 000 nombres), un jour par geste — un jour s'écrit en six
// chiffres, plus large qu'un geste —, l'étoile la plus haute, le jour le
// plus lointain.
export function gestesComplets({pire = false} = {}) {
  const G = PARCOURS.GESTES;
  const etoile = (id, niveau) => (PARCOURS.CODES.indexOf(id) * 100 + niveau) * G.base;
  if (pire) {
    const dernier = PARCOURS.CODES[PARCOURS.CODES.length - 1];
    const brut = [];
    for (let k = 0; brut.length < G.garder; k += 1) brut.push(G.jour + 7810 - (G.garder / 2) + 1 + k, etoile(dernier, PARCOURS.NIVEAUX[dernier]) + G.regagnee);
    return PARCOURS.normaliserGestes(brut);
  }
  return PARCOURS.normaliserGestes([
    G.jour + 322, etoile("A2", 3) + G.tenteRate, etoile("A2", 3) + G.gagneeApprends, etoile("M4", 6) + G.arrete,
    G.jour + 323, etoile("M4", 6) + G.rateRetour, etoile("F8", 1) + G.gagneeTente,
    G.jour + 324, etoile("D16", 1) + G.partie, etoile("D16", 1) + G.regagnee]);
}

// Lot « le carnet de l'année » : la liste `carnet`. La référence : deux
// jours d'octobre déjà sortis des séances (le reste se recopie des séances
// et des jours à la relecture). Le pire cas : 300 jours, les plus lointains
// (quatre chiffres), les plus grands nombres.
export function carnetComplet({pire = false} = {}) {
  const S = PARCOURS.SEUILS.carnet;
  if (pire) {
    const brut = [];
    for (let k = 0; k < S.garder; k += 1) brut.push(7811 - S.garder + 1 + k, S.minutes, S.calculs, S.calculs);
    return PARCOURS.normaliserCarnet(brut);
  }
  return PARCOURS.normaliserCarnet([274, 12, 24, 19, 276, -1, 0, 0]);
}

// Lot « Je fais le point » : la liste `points`. La référence : deux points
// (toutes ses étoiles, puis ses étoiles du CP). Le pire cas : 20 points, les
// plus grands nombres.
export function pointsComplets({pire = false} = {}) {
  const S = PARCOURS.SEUILS.points;
  const haut = Math.max(...S.calculs);
  if (pire) {
    const brut = [];
    for (let k = 0; k < S.garder; k += 1) brut.push(999999 - k, 999980 + k, 7811 - S.garder + 1 + k, 11, haut, haut);
    return PARCOURS.normaliserPoints(brut);
  }
  return PARCOURS.normaliserPoints([412345, 1, 320, 0, 17, 20, 98765, 2, 324, 1, 9, 10]);
}

// Le jour de la relecture : fixe, pour que la référence ne dépende pas de
// l'horloge du poste (toutes ses dates sont avant lui).
const JOUR = "2026-11-25";

// `entier` : toutes les étoiles des 74 modules dans une boîte.
// `pire` : le pire cas pour la TAILLE — aucune étoile tenue, mais toutes
// gagnées un jour, solides un jour, perdues trois fois, « à voir en classe »
// avec leur jour de retour, deux « Je tente » ratés et leur jour, le
// compteur au plus haut : quatre dates par étoile et les plus grands nombres.
export function parcoursComplet({causes = 8, entier = false, pire = false} = {}) {
  const p = PARCOURS.creerParcours();
  p.epoque = 3;
  // Le prénom reste sur l'appareil : le paquet envoyé au serveur le vide.
  p.prenom = "";
  PARCOURS.CODES.forEach((id, index) => {
    const k = PARCOURS.NIVEAUX[id];
    const jour = `2026-10-${String(1 + (index % 28)).padStart(2, "0")}`;
    const boites = Array.from({length: k}, (_, i) => 1 + ((index + i) % PARCOURS.SEUILS.revision.boites));
    p.modules[id] = pire ? {
      vu: jour,
      b: Array.from({length: k}, () => 0),
      e: Array.from({length: k}, () => "2026-11-20"),
      a: Array.from({length: k}, () => 1),
      x: Array.from({length: k}, () => 0),
      r: Array.from({length: k}, () => PARCOURS.SEUILS.tente.essais),
      q: Array.from({length: k}, () => "2026-11-19"),
      pe: Array.from({length: k}, () => PARCOURS.SEUILS.retour.perdues),
      d: Array.from({length: k}, () => "2026-09-15"),
      s: Array.from({length: k}, () => "2026-09-29"),
      ar: Array.from({length: k}, () => 29),
      g: Array.from({length: k}, () => PARCOURS.SEUILS.compteur),
      // Version 16 : le dernier geste réglé, à sa plus grande valeur (le plus
      // de chiffres).
      w: Array.from({length: k}, () => PARCOURS.W_MAX),
      // Version 34 : les marques des types, à leur plus grande valeur.
      m: Array.from({length: k}, () => PARCOURS.MARQUES.max),
      // Version 36 : les paquets des petits problèmes, à leur plus grande valeur.
      ...(PARCOURS.PAQUETS.modules.includes(id) ? {v: Array.from({length: k}, () => PARCOURS.PAQUETS.max)} : {}),
      c: Object.fromEntries(Array.from({length: causes}, (_, c) => [String(c + 1), PARCOURS.SEUILS.compteur]))
    } : {
      vu: jour,
      b: boites,
      e: boites.map(boite => PARCOURS.echeanceDeBoite(boite, jour)),
      a: Array.from({length: k}, (_, i) => (index + i) % 2),
      // Le 2e calcul qui attend (2), un retour raté (1), les deux (3) ; lot
      // P1 : la sorte ratée au-dessus, × 4 (60 au plus : la plus grande).
      x: Array.from({length: k}, (_, i) => (index + i) % 4 + ((index + i) % 3 ? 0 : 4 * (PARCOURS.SEUILS.sortes - ((index + i) % 50)))),
      // Rien de tenté ni d'arrêté sur une étoile tenue.
      r: Array.from({length: k}, () => 0),
      q: Array.from({length: k}, () => null),
      pe: Array.from({length: k}, (_, i) => (index + i) % 4),
      // Les deux dates de chaque étoile (le pire cas : toutes posées).
      d: Array.from({length: k}, () => "2026-09-15"),
      s: Array.from({length: k}, () => "2026-09-29"),
      ar: Array.from({length: k}, () => 0),
      g: Array.from({length: k}, (_, i) => (i ? 1 + index + i : PARCOURS.SEUILS.compteur)),
      // Version 16 : le dernier geste réglé de chaque étoile tenue (le jour
      // `vu`, rang 0 — réussie — ou 2 — retrouvée au 2e calcul) ; pas d'essai
      // sur une étoile tenue.
      w: boites.map((_, i) => (PARCOURS.indexDuJour(jour) + 1) * PARCOURS.W_RANGS + ((index + i) % 2 ? 2 : 0)),
      // Version 34 : les types réussis (1), à revoir (2), pas faits (0).
      m: boites.map((_, i) => ((index + i) % 3) + 32 * ((index + i) % 2) + 32 * 32 * (i % 3)),
      // Version 36 : les problèmes déjà donnés, type par type (base 1 024).
      ...(PARCOURS.PAQUETS.modules.includes(id) ? {v: boites.map((_, i) => 5 + i + 1024 * 7 + 1024 ** 2 * (index % 20) + (i % 2 ? 0 : 3 * 1024 ** 3))} : {}),
      c: Object.fromEntries(Array.from({length: causes}, (_, c) => [String(c + 1), PARCOURS.SEUILS.compteur]))
    };
  });
  // Le dernier module n'est qu'à moitié tenu : une étoile sans boîte n'a pas
  // d'échéance (null), et le serveur doit la rendre telle quelle.
  if (!entier && !pire) {
    const dernier = p.modules[PARCOURS.CODES[PARCOURS.CODES.length - 1]];
    dernier.b = dernier.b.map((boite, i) => (i === 0 ? boite : 0));
    // Le niveau 2 : J'apprends arrêté 3 fois (« à voir en classe », repris
    // sans aide : 3 × 3 + 2), il revient le 2026-11-04 (son échéance), deux
    // « Je tente » ratés, le dernier le 2026-10-27 ; le niveau 3 : arrêté une
    // fois au dessin (3 × 1 + 1), sans échéance, perdu une fois (il garde le
    // jour où il a été gagné), un « Je tente » raté.
    dernier.ar = dernier.b.map((_, i) => (i === 1 ? 11 : i === 2 ? 4 : 0));
    dernier.e = dernier.e.map((jour, i) => (i === 0 ? jour : i === 1 ? "2026-11-04" : null));
    dernier.r = dernier.b.map((_, i) => (i === 1 ? 2 : i === 2 ? 1 : 0));
    dernier.q = dernier.b.map((_, i) => (i === 1 ? "2026-10-27" : i === 2 ? "2026-10-28" : null));
    dernier.x = dernier.b.map((_, i) => (i === 0 ? 2 : 0));
    dernier.d = dernier.b.map((_, i) => (i === 1 ? null : "2026-09-15"));
    dernier.s = dernier.b.map((_, i) => (i === 0 ? "2026-09-29" : null));

  }
  // Lot « deux appareils » (version 16) : un module de trois niveaux (C5,
  // le dernier module n'en a qu'un depuis la version 15 ; X7 depuis le lot
  // 5e-A, version 19 : C5 n'a plus que deux niveaux). Le niveau 1, tenu :
  // son dernier geste réglé. Le niveau 2, jamais gagné : pas de geste réglé,
  // deux « Je tente » ratés et un arrêt de J'apprends. Le niveau 3, perdu une
  // fois le 2026-10-26 (rang 3) : un « Je tente » raté depuis.
  if (!entier && !pire) {
    const c5 = p.modules.X7;
    c5.b = [c5.b[0], 0, 0];
    c5.e = [c5.e[0], null, null];
    c5.x = [c5.x[0], 0, 0];
    c5.r = [0, 2, 1];
    c5.q = [null, "2026-10-27", "2026-10-28"];
    c5.ar = [0, 4, 0];
    c5.pe = [c5.pe[0], 0, 1];
    c5.d = ["2026-09-15", null, "2026-09-15"];
    c5.s = ["2026-09-29", null, null];
    c5.w = [(PARCOURS.indexDuJour("2026-10-20") + 1) * PARCOURS.W_RANGS, 0, (PARCOURS.indexDuJour("2026-10-26") + 1) * PARCOURS.W_RANGS + 3];
  }
  // La séance ouverte : son identité, son compteur, son plan à cinq nombres
  // (15 minutes, un paquet obligé de 10 étoiles, 3 étapes de la carte), et ce
  // qu'elle a fait (dix nombres, les plus grands) ; le journal des 60 séances
  // (onze listes, les plus grands nombres : le pire cas pour la taille).
  // Ses parts (correctif K1) : huit onglets, onze nombres chacun (la source,
  // puis ses dix comptes), les plus grands — `j` en est la somme, bornée.
  const plein = [999, 999, 999, 999, 5400, 99, 999, 999, 999, 999];
  p.seance = {jour: "2026-10-28", etape: 2, n: 60, i: 9999, g: 9999, p: [1, 15, 1, 10, 3], j: plein,
    parts: [].concat(...Array.from({length: 8}, (_, i) => [9992 + i, ...plein]))};
  p.seances = Array.from({length: PARCOURS.SEUILS.seance.garder}, (_, i) => PARCOURS.ajouterJours("2026-09-01", Math.floor(i / 2)));
  const garder = PARCOURS.SEUILS.seance.garder;
  p.journal = {calculs: Array(garder).fill(999), justes: Array(garder).fill(999), nouveautes: Array(garder).fill(99),
    prouvees: Array(garder).fill(999), rouges: Array(garder).fill(999), minutes: Array(garder).fill(90),
    // Le numéro de chaque séance (les plus grands, le pire cas).
    numero: Array.from({length: garder}, (_, i) => 999999 - i),
    seuls: Array(garder).fill(999), seulsJustes: Array(garder).fill(999), tests: Array(garder).fill(999), testsRates: Array(garder).fill(999)};
  // Lot K1b : six étages. Trois ceintures gagnées, trois pas encore (une
  // date, puis null : le serveur doit garder les null à leur place) ; trois
  // tests de ceinture joués, pas à la suite ; un remplissage gardé.
  // (Lot 5e-A, version 19 : neuf places ; lot « Jusqu'à 20 », version 20 :
  // dix.)
  p.ceintures = ["2026-10-02", "2026-10-08", "2026-10-20", null, null, null, null, null, null, null];
  p.paliers = ["2026-10-01", null, "2026-10-19", "2026-10-21", null, null, null, null, null, null];
  p.quarts = [0, 0, 0, 1, 2, 3, 0, 0, 0, 0];
  // Une séance dont rien n'est connu : -1 partout, gardé par le filtre.
  Object.keys(p.journal).forEach(champ => { p.journal[champ][0] = -1; });
  p.jours = Array.from({length: PARCOURS.SEUILS.jours.garder}, (_, i) => PARCOURS.ajouterJours("2026-10-15", i));
  // Lot V3 : les calculs ratés.
  p.rates = ratesComplets({pire});
  // Lot « journal des étoiles » : le journal des étoiles.
  p.gestes = gestesComplets({pire});
  // Lot « le carnet de l'année » : le carnet.
  p.carnet = carnetComplet({pire});
  // Lot « Je fais le point » : les points.
  p.points = pointsComplets({pire});
  return PARCOURS.normaliserParcours(p, {aujourdhui: JOUR});
}

// Correctif 5e-A (relecture de Codex du 02/12) : le MAJORANT de la place sur
// le serveur. Le pire cas ci-dessus est une progression que le moteur sait
// écrire ; celui-ci met chaque champ de chaque étoile à sa plus grande
// largeur, même quand deux valeurs ne vont pas ensemble dans le jeu (une
// boîte, un « Je tente » raté et une échéance à la fois) : les 252 places,
// réservées et neuves comprises, douze causes à deux chiffres, neuf dates de
// ceinture et de test. Aucune progression ne peut être plus grosse. Il ne
// passe pas par normaliserParcours (qui le ramènerait au jeu) : c'est le
// filtre du serveur qui doit le garder entier (lancer.php).
export function majorantParChamp() {
  const p = JSON.parse(JSON.stringify(parcoursComplet({pire: true, causes: PARCOURS.SEUILS.causes})));
  delete p.prenom;
  const S = PARCOURS.SEUILS;
  const date = "2026-11-20";
  // x : raté (1) + 2e calcul (2) + la sorte × 4 (60 au plus) ; ar : 9 arrêts × 3 + la reprise « seul ».
  const xMax = 1 + 2 + 4 * S.sortes;
  const arMax = 9 * 3 + PARCOURS.REPRISE.seul;
  PARCOURS.CODES.forEach(id => {
    const fois = valeur => Array.from({length: PARCOURS.NIVEAUX[id]}, () => valeur);
    p.modules[id] = {vu: date, b: fois(S.revision.boites), e: fois(date), a: fois(1), x: fois(xMax), r: fois(S.tente.essais), q: fois(date),
      pe: fois(S.retour.perdues), d: fois(date), s: fois(date), ar: fois(arMax), g: fois(S.compteur), w: fois(PARCOURS.W_MAX), m: fois(PARCOURS.MARQUES.max),
      ...(PARCOURS.PAQUETS.modules.includes(id) ? {v: fois(PARCOURS.PAQUETS.max)} : {}),
      // (D14 et L2 gardent plus de causes que les autres : SEUILS.causesPar.)
      c: Object.fromEntries(Array.from({length: Math.max(S.causes, S.causesPar[id] || 0)}, (_, i) => [String(99 - i), S.compteur]))};
  });
  p.ceintures = Array.from({length: S.ceintures.nombre}, () => date);
  p.paliers = Array.from({length: S.ceintures.nombre}, () => date);
  p.quarts = Array.from({length: S.ceintures.nombre}, () => S.ceintures.quarts - 1);
  // Le reste à sa plus grande largeur aussi : l'époque, la séance, et la
  // première séance du journal (−1 dans le pire cas : « rien de connu »).
  p.epoque = 1000000;
  Object.assign(p.seance, {etape: S.seance.etapes, n: S.compteur});
  p.seance.p[4] = 99;
  Object.keys(p.journal).forEach(champ => { p.journal[champ][0] = p.journal[champ][1]; });
  // (Lot « journal des étoiles » : chaque nombre du journal des étoiles à
  // six chiffres — un geste au plus haut que le serveur accepte.)
  p.gestes = Array.from({length: PARCOURS.GESTES.garder}, (_, i) => i % 2 ? 799999 : 907810);
  // (Lot « le carnet de l'année » : 300 jours, chaque nombre à sa plus
  // grande largeur — le jour à quatre chiffres, des minutes à trois.)
  const S2 = PARCOURS.SEUILS.carnet;
  p.carnet = [].concat(...Array.from({length: S2.garder}, (_, i) => [7811 - i, S2.minutes, S2.calculs, S2.calculs]));
  // (Lot « Je fais le point » : 20 points, chaque nombre à sa plus grande
  // largeur.)
  const S3 = PARCOURS.SEUILS.points;
  p.points = [].concat(...Array.from({length: S3.garder}, (_, i) => [999999 - i, 999999 - i, 7811 - i, 11, 30, 30]));
  return p;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--majorant")) {
    const cible = new URL("../_serveur/tests/parcours-majorant-defi-calcul.json", import.meta.url);
    writeFileSync(cible, JSON.stringify(majorantParChamp()) + "\n");
    console.log(`Majorant écrit : ${fileURLToPath(cible)}`);
    process.exit(0);
  }
  const json = JSON.stringify(parcoursComplet(), null, 2) + "\n";
  if (process.argv.includes("--ecrire")) {
    const cible = new URL("../_serveur/tests/parcours-reference-defi-calcul.json", import.meta.url);
    writeFileSync(cible, json);
    console.log(`Référence écrite : ${fileURLToPath(cible)}`);
  } else {
    process.stdout.write(json);
  }
}
