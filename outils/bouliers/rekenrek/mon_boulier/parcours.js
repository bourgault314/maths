// Mon boulier — la progression d'un élève suivi par son professeur (25/12/2026).
//
// L'appli marche sans compte : le journal reste alors sur l'appareil, au format
// de core.js, et ce fichier ne sert pas. L'élève venu de Mon espace (un billet
// #b=… échangé contre son code, jamais le code dans l'adresse) a SA case sur
// l'appareil (la clé porte l'empreinte du code), et ses réponses partent au
// serveur de suivi sous « mon-boulier ».
//
// Ce fichier fait trois choses :
//  1. LE FORMAT ENREGISTRÉ : {version: 1, epoque, reponses: {"1": [entiers],
//     "2": …}, evaluations: {"1": [entiers], …}, carnet: {"20813": [questions, justes], …},
//     cartes: {"1": [entiers], …}, boites: {"1": [entiers], …}, vus: {"1": [entiers], …}}.
//     - `reponses` : les 2 000 dernières questions, six entiers par question,
//       400 questions au plus par liste (le serveur borne la longueur d'une
//       liste) :
//         0 le jour (nombre de jours depuis le 1er janvier 1970)
//         1 la seconde dans la journée : avec le jour, elle reconnaît une même
//           réponse venue de deux appareils
//         2 la situation : ((porte × 8 + palier) × 40 + activité) × 4 + classe,
//           la porte et le palier par leur rang dans PORTES et PALIERS
//         3 le nombre attendu × 101 + le premier terme du calcul ou, pour « Je
//           construis », le nombre de poussées, 100 au plus (0 : aucun) ; plus
//           10 201 × le deuxième terme quand on additionne trois nombres (un chiffre)
//         4 et 5 les réponses fausses, plus 1 (0 : aucune) ; le 4, plus 1 001 par
//           chiffre à l'envers (1 : unités, 2 : dizaines, 3 : les deux) ; le 5,
//           plus 1 001 quand l'enfant a demandé l'aide
//     - `evaluations` : les évaluations finies, à part de l'entraînement ; 54 entiers
//       chacune, 46 par liste. D'abord le jour, la seconde, la situation ((rang dans
//       EVALUATIONS × 8 + palier) × 4 + classe) et seuil × 21 + nombre de questions ;
//       puis cinq par question, dix questions au plus (zéros ensuite) :
//         porte × 101 + attendu ; le nombre tiré ; la réponse fausse plus 1 (0 : juste) ;
//         les nombres de la question deux par deux, (a + 1) × 102 + b + 1 (0 : aucun)
//       Au-delà de 138, la dernière et la dernière réussie de chaque évaluation restent.
//     - `carnet` : [questions, justes du premier coup] sous le numéro de chaque
//       jour de travail, 300 jours : il reste quand les réponses anciennes sortent.
//     - `cartes`, `boites`, `vus` : « Le nombre du jour » (jour.js), une liste par classe (1 : GS, 2 : CP, 3 : CE1).
//       La carte, onze entiers : le jour, la seconde où elle a bougé, le palier et le nombre (rang × 101 + nombre),
//       ses quatre cases (rang dans CASES_DU_JOUR), puis où elles en sont (0 à faire, 1 juste, 2 réponse montrée).
//       Une boîte, huit entiers : la compétence (rang dans CASES_DU_JOUR × 8 + palier), le dernier jour où on l'a vue, la
//       seconde, 0 réussie, 1 ratée ou 2 ratée encore, sa boîte, le jour où elle revient, le jour de la dernière réussite
//       et celui de l'échec d'avant (0 : aucun). `vus` : les nombres déjà donnés.
//     Ni prénom, ni texte, ni durée, ni voix, ni tracé du doigt.
//  2. CE QU'ON EN LIT : le journal de core.js (« Mon bilan » et le détail de
//     l'adulte marchent tels quels), la porte de Mon espace, Ma classe.
//  3. LE CLIENT DU SUIVI (creerClient) : celui d'Anzan, recopié — lecture, envoi
//     groupé (700 ms), relances, conflit 409 puis fusion, sendBeacon à la
//     fermeture, « C'est toujours toi ? » après dix minutes sans geste.
//
// PORTES, EVALUATIONS et CASES_DU_JOUR sont FIGÉES : une porte, une évaluation ou une case de plus s'ajoute À LA FIN d'ici
// (tests/mon-boulier-suivi.test.mjs le vérifie), sinon ses réponses ne partent pas.
//
// Copié octet pour octet dans _serveur/public/prof/mon_boulier_parcours.js
// (tests/suivi-moteur-copie.test.mjs).
(function initMonBoulierParcours(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MonBoulierParcours = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const VERSION = 1;
  const APPLI = "mon-boulier";
  const SUIVI_URL = "https://suivi.mathsgo.re";
  const CLE_STOCKAGE = "mathsgo-mon-boulier-parcours";
  const CLE_SYNC = "mathsgo-mon-boulier-sync";
  const CLE_SEL = "mathsgo-mon-boulier-sel";
  // Les clés d'onglet de toutes les applis suivies, volontairement les mêmes.
  const CLE_CODE = "mathsgo-suivi-code";
  const CLE_IDENTITE = "mathsgo-suivi-identite";
  const CLE_DERNIER_GESTE = "mathsgo-suivi-dernier-geste";

  const PALIERS = Object.freeze([5, 10, 20, 59, 100]);
  const CLASSES = 3; // GS, CP, CE1 : celles de core.js
  // Seules les portes de SANS_BOULIER (core.js) et celles déjà « -tete » ont une forme de tête.
  const PORTES = Object.freeze([
    "seul", "oreille", "chiffres", "lettres", "apres", "avant", "apres-tete", "avant-tete", "plus", "moins", "plus-tete", "moins-tete",
    "billes", "billes-tete", "gauche", "droite", "place", "bille", "nombre", "dedans", "croissant", "decroissant",
    "cinq", "cinq-cache", "dix", "dix-cache", "dizaines", "dizaines-cache", "ecoute", "suite", "rebours", "deux", "lire", "placer", "entre",
    "ajoute", "enleve", "cherche", "deplus", "piste", "partage", "fois", "ecart",
    "flash-5", "flash-4", "flash-3", "flash-2", "flash-1", "flash-0.5",
    "petits", "passage", "presque", "neuf", "dixneuf", "trou", "unites", "suivante", "melange", "tout",
    "petits-tete", "cinq-tete", "dix-tete", "passage-tete", "presque-tete", "neuf-tete", "dixneuf-tete", "trou-tete", "unites-tete", "dizaines-tete",
    "suivante-tete", "deux-tete", "melange-tete", "tout-tete", "seul-tete", "grandes", "grandes-tete",
    "table-2", "table-3", "table-4", "table-5", "table-6", "table-7", "table-8", "table-9", "table-10", "toutes",
    "table-2-tete", "table-3-tete", "table-4-tete", "table-5-tete", "table-6-tete", "table-7-tete", "table-8-tete", "table-9-tete", "table-10-tete", "toutes-tete",
    "de", "doigts", "posee", "posee-tete", "aposer", "aposer-tete", "trois", "trois-tete", "claps", "autant", "autant-tete", "etapes",
    "facons", "rond", "assiettes", "manque"
  ]);
  // Les évaluations de evaluations.js, dans le même ordre.
  const EVALUATIONS = Object.freeze([
    "construis-oreille", "construis-chiffres", "construis-lettres", "lis-chiffres", "lis-lettres", "trouve-oreille", "trouve-lettres",
    "flash", "continue", "comptine-suite", "comptine-rebours", "comptine-deux", "file", "file-vingt", "dizaines", "voisin", "compare", "signes", "range",
    "ligne", "ligne-entre", "cachees", "doubles", "moities", "parite", "problemes", "ajoute", "enleve",
    "table-2", "table-5", "table-10", "table-3", "table-4", "table-6", "table-7", "table-8", "table-9", "tables", "des", "doigts", "pose", "construis-claps", "trouve-claps",
    "compare-autant", "problemes-etapes", "pose-moins", "decompose", "couverts"
  ]);
  // Les noms des activités pour Ma classe : ceux de appli.js, à leur numéro (un test compare).
  const ACTIVITES = Object.freeze(["Je compte", "Je construis", "Je lis", "Je trouve le nombre", "Flash", "Le voisin", "Je compare", "Billes cachées", "Je continue", "La comptine", "Dans la file", "Petits problèmes", "Je trace", "Les doubles", "Dizaines et unités", "Plus petit, plus grand", "Je range", "La ligne", "J’ajoute", "J’enlève", "Les moitiés", "Les tables", "Pair ou impair", "J’écris", "Doigts et dés", "Je pose l’addition", "Je pose la soustraction", "Je décompose", "La table"]);
  // Les cases de « Le nombre du jour » : celles de jour.js.
  const CASES_DU_JOUR = Object.freeze(["construire", "lire", "flash", "claps", "doigts", "des", "etapes", "posee", "retrait", "table",
    "autrement", "ecrire", "cadre", "completer", "voisins", "double", "moitie", "partage", "dizaines", "lettres", "ligne", "comparer", "suite", "parite",
    "probleme", "plus", "moins", "dixautour"]);
  const RANG_PORTE = new Map(PORTES.map((porte, i) => [porte, i]));
  // Les numéros d'activité de core.js dont une réponse garde son calcul.
  const COMPTER = 0, CONSTRUIRE = 1, DOUBLES = 13, AJOUTER = 18, ENLEVER = 19, MOITIES = 20, TABLES = 21, COLONNES = 25, RETRAIT = 26, DECOMPOSER = 27, COUVERTS = 28;

  // Une réponse fausse tient de 0 à 1000 : au-dessus, un pas de plus dit l'aide (place 5) ou les chiffres à l'envers (place 4).
  const PAS = 1001;
  const TROIS = 101 * 101; // au-dessus du nombre attendu et du premier terme : le deuxième de trois nombres
  const LARGEUR = 6; // entiers par réponse
  const PAR_LISTE = 400; // réponses par liste : 2 400 entiers, sous la borne du serveur (2 500)
  const LISTES = 5;
  const REPONSES_MAX = PAR_LISTE * LISTES;
  const JOURS_MAX = 300;
  // Les bornes de chaque place, les mêmes dans _serveur/public/lib/applis.php.
  const BORNES_REPONSE = Object.freeze([[1, 99999], [0, 86399], [0, 999999], [0, 102009], [0, 4003], [0, 2001]]);
  const QUESTIONS_MAX = 10; // par évaluation : la règle de Gwenaël
  const LARGEUR_EVALUATION = 4 + 5 * QUESTIONS_MAX;
  const EVALUATIONS_PAR_LISTE = 46;
  const EVALUATIONS_MAX = 3 * EVALUATIONS_PAR_LISTE;
  const BORNES_EVALUATION = Object.freeze([[1, 99999], [0, 86399], [0, 9999], [0, 440],
    ...Array.from({ length: QUESTIONS_MAX }, () => [[0, 99999], [0, 100100], [0, 1000], [0, 10403], [0, 10403]]).flat()]);
  const BORNES_CARNET = Object.freeze([[0, 99999], [0, 99999]]);
  const ETATS_DU_JOUR = ["", "juste", "montre"];
  const BORNES_CARTE = Object.freeze([[1, 99999], [0, 86399], [0, 504], [0, 99], [0, 99], [0, 99], [0, 99], [0, 2], [0, 2], [0, 2], [0, 2]]);
  const BORNES_BOITE = Object.freeze([[0, 999], [1, 99999], [0, 86399], [0, 2], [0, 9], [0, 99999], [0, 99999], [0, 99999]]);
  const BOITES_MAX = 120; // par classe : toutes les cases à tous les paliers tiennent
  const VUS_MAX = 99;

  function entier(valeur, minimum, maximum, defaut) {
    return Number.isInteger(valeur) ? Math.min(maximum, Math.max(minimum, valeur)) : defaut;
  }

  // Le jour LOCAL de l'appareil (à La Réunion, le jour UTC bascule à 4 h).
  const JOUR_MS = 86400000;
  function numeroDuJour(instant) {
    const d = new Date(instant);
    return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / JOUR_MS);
  }
  const dateDuJour = (numero) => new Date(numero * JOUR_MS).toISOString().slice(0, 10);
  function secondeDuJour(instant) {
    const d = new Date(instant);
    return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  }
  function instantDe(jour, seconde) {
    const d = new Date(jour * JOUR_MS);
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, seconde).getTime();
  }

  // ------------------------------------------------- une réponse ↔ une rangée

  // `ligne` : une ligne du journal de core.js. null : on ne sait pas la ranger.
  function rangeeDe(ligne) {
    const porte = RANG_PORTE.get(ligne.m);
    const palier = PALIERS.indexOf(ligne.p);
    if (porte === undefined || palier < 0) return null;
    const garde = ligne.a === CONSTRUIRE ? Math.min(100, ligne.g || 0) : [AJOUTER, ENLEVER, TABLES, COLONNES, RETRAIT, DECOMPOSER, COUVERTS].includes(ligne.a) ? parseInt(ligne.o, 10) || 0 : 0;
    const trois = ligne.a === COLONNES ? (ligne.o || "").split("+") : [];
    const deuxieme = trois.length === 3 ? Number(trois[1]) : 0;
    const rangee = [
      numeroDuJour(ligne.t), secondeDuJour(ligne.t),
      ((porte * 8 + palier) * 40 + ligne.a) * 4 + ligne.c,
      deuxieme * TROIS + ligne.n * 101 + garde,
      (ligne.e.length > 0 ? ligne.e[0] + 1 : 0) + (ligne.v || 0) * PAS,
      (ligne.e.length > 1 ? ligne.e[1] + 1 : 0) + (ligne.h ? PAS : 0),
    ];
    return rangeeValide(rangee) ? rangee : null;
  }

  // Une activité, une façon de jouer ou une évaluation que cette copie ne connaît pas encore se garde sans se montrer :
  // un onglet resté ouvert, ou le serveur pas encore redéposé, ne fait perdre aucune réponse d'une appli plus récente.
  const lisible = (rangee) => Math.floor(rangee[2] / 4) % 40 < ACTIVITES.length && Boolean(PORTES[Math.floor(rangee[2] / 1280)]);
  const evaluationLisible = (rangee) => Boolean(EVALUATIONS[Math.floor(rangee[2] / 32)])
    && groupes(rangee.slice(4), 5).every(([m], i) => i >= rangee[3] % 21 || Boolean(PORTES[Math.floor(m / 101)]));

  function rangeeValide(rangee) {
    return rangee.every((v, i) => Number.isInteger(v) && v >= BORNES_REPONSE[i][0] && v <= BORNES_REPONSE[i][1])
      && rangee[2] % 4 < CLASSES && Boolean(PALIERS[Math.floor(rangee[2] / 160) % 8]);
  }

  // Le calcul se récrit à partir de l'activité, de la porte, de la réponse attendue et du premier terme.
  function calculDe(a, porte, n, premier, deuxieme) {
    // Le rond partagé, les cuillères qui manquent : la partie déjà là, et ce qu'on cherche.
    if (porte === "rond" || porte === "manque") return `${premier}+?=${premier + n}`;
    if (a === DOUBLES) return `${n / 2}+${n / 2}`;
    if (a === MOITIES) return `${2 * n}÷2`;
    if (!premier) return "";
    const trou = porte.startsWith("trou") || (a === AJOUTER && porte.startsWith("suivante"));
    if (a === COLONNES) return deuxieme ? `${premier}+${deuxieme}+${n - premier - deuxieme}` : `${premier}+${n - premier}`;
    if (a === AJOUTER) return trou ? `${premier}+?=${premier + n}` : `${premier}+${n - premier}`;
    if (a === ENLEVER || a === RETRAIT) return `${premier}−${premier - n}`;
    if (a === TABLES) return trou ? `${premier}×?=${premier * n}` : `${premier}×${n / premier}`;
    return "";
  }

  function ligneDe(rangee) {
    const [jour, seconde, situation, nombre, e1, e2] = rangee;
    const a = Math.floor(situation / 4) % 40;
    const m = PORTES[Math.floor(situation / 1280)];
    const n = Math.floor((nombre % TROIS) / 101);
    const garde = (nombre % TROIS) % 101;
    const o = calculDe(a, m, n, garde, Math.floor(nombre / TROIS));
    return {
      t: instantDe(jour, seconde), c: situation % 4, a, p: PALIERS[Math.floor(situation / 160) % 8], m, n,
      e: [e1 % PAS, e2 % PAS].filter(Boolean).map((e) => e - 1), ...(o ? { o } : {}),
      ...(a === CONSTRUIRE && garde ? { g: garde } : {}), ...(e2 >= PAS ? { h: 1 } : {}), ...(e1 >= PAS ? { v: Math.floor(e1 / PAS) } : {}),
    };
  }

  // ------------------------------------------- une évaluation ↔ une rangée

  const paire = (x, i) => (x.length > i ? (x[i] + 1) * 102 + (x.length > i + 1 ? x[i + 1] + 1 : 0) : 0);
  const nombresDe = (v) => (v ? [Math.floor(v / 102) - 1, (v % 102) - 1].filter((n) => n >= 0) : []);

  // `evaluation` : celle de evaluations.js, { t, c, p, e, s, q }. null : on ne sait pas la ranger.
  function rangeeEvaluationDe({ t, c, p, e, s, q }) {
    const rang = EVALUATIONS.indexOf(e);
    const palier = PALIERS.indexOf(p);
    if (rang < 0 || palier < 0 || q.length > QUESTIONS_MAX || q.some((x) => !RANG_PORTE.has(x.m))) return null;
    const rangee = [numeroDuJour(t), secondeDuJour(t), (rang * 8 + palier) * 4 + c, s * 21 + q.length,
      ...q.flatMap(({ m, k, n, r, x = [] }) => [RANG_PORTE.get(m) * 101 + n, k, r === null ? 0 : r + 1, paire(x, 0), paire(x, 2)])];
    while (rangee.length < LARGEUR_EVALUATION) rangee.push(0);
    return evaluationValide(rangee) ? rangee : null;
  }

  function evaluationValide(rangee) {
    const questions = rangee[3] % 21;
    const seuil = Math.floor(rangee[3] / 21);
    return rangee.length === LARGEUR_EVALUATION && rangee.every((v, i) => Number.isInteger(v) && v >= BORNES_EVALUATION[i][0] && v <= BORNES_EVALUATION[i][1])
      && rangee[2] % 4 < CLASSES && Boolean(PALIERS[Math.floor(rangee[2] / 4) % 8])
      && questions >= 1 && questions <= QUESTIONS_MAX && seuil >= 1 && seuil <= questions;
  }

  function evaluationDe(rangee) {
    const [jour, seconde, situation, regle] = rangee;
    return {
      t: instantDe(jour, seconde), c: situation % 4, p: PALIERS[Math.floor(situation / 4) % 8], e: EVALUATIONS[Math.floor(situation / 32)], s: Math.floor(regle / 21),
      q: groupes(rangee.slice(4), 5).slice(0, regle % 21).map(([mn, k, r, x1, x2]) => {
        const x = nombresDe(x1).concat(nombresDe(x2));
        return { m: PORTES[Math.floor(mn / 101)], k, n: mn % 101, r: r ? r - 1 : null, ...(x.length ? { x } : {}) };
      }),
    };
  }
  const noteDe = (rangee) => groupes(rangee.slice(4), 5).slice(0, rangee[3] % 21).filter((q) => q[2] === 0).length;
  const evaluationReussie = (rangee) => noteDe(rangee) >= Math.floor(rangee[3] / 21);

  // Dans l'ordre du temps, chacune une fois. Trop : la dernière réussie de chaque sorte d'abord (une réussite ne se perd pas), puis la dernière, puis les plus récentes.
  function rangerEvaluations(liste) {
    const parCle = new Map();
    for (const r of [...liste].sort(comparer)) parCle.set(r.slice(0, 3).join(","), r);
    const triees = [...parCle.values()];
    if (triees.length <= EVALUATIONS_MAX) return triees;
    const parSorte = (liste) => [...new Map(liste.map((r) => [r[2], r])).values()].sort(comparer).reverse();
    return [...new Set([...parSorte(triees.filter(evaluationReussie)), ...parSorte(triees), ...triees.reverse()])].slice(0, EVALUATIONS_MAX).sort(comparer);
  }

  // ----------------------------------------------------- le nombre du jour
  //
  // Par classe : { carte: ses onze entiers ou null, boites: [rangées], vus: [nombres] }.

  const dansBornes = (rangee, bornes) => rangee.length === bornes.length && rangee.every((v, i) => Number.isInteger(v) && v >= bornes[i][0] && v <= bornes[i][1]);
  const joursVides = () => Array.from({ length: CLASSES }, () => ({ carte: null, boites: [], vus: [] }));
  const cleBoite = (rangee) => `${CASES_DU_JOUR[Math.floor(rangee[0] / 8)]}|${PALIERS[rangee[0] % 8]}`;

  function lireJours(brut) {
    const liste = (objet, c) => (objet && typeof objet === "object" && Array.isArray(objet[c + 1]) ? objet[c + 1] : []);
    return joursVides().map((_, c) => {
      const carte = liste(brut.cartes, c);
      return {
        carte: dansBornes(carte, BORNES_CARTE) && PALIERS[Math.floor(carte[2] / 101)] ? carte : null,
        boites: groupes(liste(brut.boites, c), BORNES_BOITE.length).filter((r) => dansBornes(r, BORNES_BOITE) && Boolean(PALIERS[r[0] % 8])),
        vus: liste(brut.vus, c).filter((n) => Number.isInteger(n) && n >= 1 && n <= 100),
      };
    });
  }

  const memeCarte = (x, y) => x[0] === y[0] && comparer(x.slice(2, 7), y.slice(2, 7)) === 0;
  // La même carte sur deux appareils : les cases faites sur l'un ou sur l'autre.
  const reunir = (x, y) => [x[0], Math.max(x[1], y[1]), ...x.slice(2, 7), ...x.slice(7).map((e, i) => Math.max(e, y[7 + i]))];
  // « Une autre carte », le même jour : le nombre d'avant est juste avant le sien dans les nombres vus.
  const suit = (x, y) => (x.carte[0] === y.carte[0] && x.carte[2] !== y.carte[2] && x.vus.at(-2) === y.carte[2] % 101 ? 1 : 0);

  // Une compétence revue sur deux appareils : ce qui lui est arrivé en dernier. Et si c'est un échec, « ratée encore »
  // veut dire ratée deux jours différents, sans réussite entre les deux, quel que soit l'appareil.
  function fusionnerBoites(x, y) {
    const [avant, apres] = comparer(x.slice(1), y.slice(1)) <= 0 ? [x, y] : [y, x];
    const reussite = Math.max(x[6], y[6]);
    if (!apres[3]) return [...apres.slice(0, 6), reussite, 0];
    const echecs = [avant[3] ? avant[1] : 0, avant[7], apres[7]].filter((j) => j > reussite && j < apres[1]);
    return [...apres.slice(0, 3), echecs.length ? 2 : 1, ...apres.slice(4, 6), reussite, Math.max(0, ...echecs)];
  }

  // Deux appareils : la carte du jour le plus récent ; le même jour, celle qui suit l'autre, sinon la plus avancée (en
  // ouvrir une vide n'efface pas celle qui est faite), puis la dernière touchée.
  function fusionnerJours(a, b) {
    const avance = (r) => r.slice(7).filter(Boolean).length;
    const ordre = (x, y) => x.carte[0] - y.carte[0] || suit(x, y) - suit(y, x) || avance(x.carte) - avance(y.carte) || comparer(x.carte, y.carte) || comparer(x.vus, y.vus) || x.vus.length - y.vus.length;
    return a.map((x, c) => {
      const y = b[c];
      const [gagne, autre] = !x.carte ? [y, x] : !y.carte || ordre(x, y) >= 0 ? [x, y] : [y, x];
      const boites = new Map();
      for (const r of x.boites.concat(y.boites)) boites.set(r[0], boites.has(r[0]) ? fusionnerBoites(boites.get(r[0]), r) : r);
      return { carte: gagne.carte && autre.carte && memeCarte(gagne.carte, autre.carte) ? reunir(gagne.carte, autre.carte) : gagne.carte, boites: [...boites.values()], vus: autre.vus.filter((n) => !gagne.vus.includes(n)).concat(gagne.vus) };
    });
  }

  function rangerJours(parcours, jours) {
    jours.forEach(({ carte, boites, vus }, c) => {
      const gardees = [...boites].sort((x, y) => comparer(x.slice(1), y.slice(1)) || x[0] - y[0]).slice(-BOITES_MAX).sort(comparer);
      for (const [nom, liste] of [["cartes", carte || []], ["boites", gardees.flat()], ["vus", carte ? [...new Set([...vus].reverse())].reverse().slice(-VUS_MAX) : []]]) {
        if (liste.length) (parcours[nom] ||= {})[c + 1] = liste;
      }
    });
    return parcours;
  }

  // La carte telle que jour.js la garde : { j, p, n, g, e, r, v }. null : aucune, ou une case que cette copie ne connaît pas.
  function carteDuJour(parcours, classe) {
    const { carte, boites, vus } = lireJours(parcours && parcours.version === VERSION ? parcours : {})[classe] || {};
    if (!carte || carte.slice(3, 7).some((g) => !CASES_DU_JOUR[g])) return null;
    return {
      j: carte[0], p: PALIERS[Math.floor(carte[2] / 101)], n: carte[2] % 101, g: carte.slice(3, 7).map((g) => CASES_DU_JOUR[g]), e: carte.slice(7).map((e) => ETATS_DU_JOUR[e]),
      r: Object.fromEntries(boites.filter((r) => CASES_DU_JOUR[Math.floor(r[0] / 8)]).map((r) => [cleBoite(r), [r[1], ...r.slice(3, 6)]])), v: vus,
    };
  }

  // Seules les boîtes qui ont changé prennent l'heure de maintenant (« cle » : une seule a pu bouger) ; celles que cette
  // copie ne connaît pas restent.
  function noterCarte(parcours, classe, garde, instant, cle = null) {
    const lu = lire(parcours);
    const avant = lu.jours[classe];
    const seconde = secondeDuJour(instant);
    const carte = [garde.j, seconde, PALIERS.indexOf(garde.p) * 101 + garde.n, ...garde.g.map((g) => CASES_DU_JOUR.indexOf(g)), ...garde.e.map((e) => ETATS_DU_JOUR.indexOf(e))];
    if (!avant || !dansBornes(carte, BORNES_CARTE)) return normaliser(parcours);
    const boites = new Map(avant.boites.map((r) => [r[0], r]));
    for (const [nom, [vu, ...suite]] of Object.entries(garde.r)) {
      if (cle && nom !== cle) continue;
      const [genre, palier] = nom.split("|");
      const rang = CASES_DU_JOUR.indexOf(genre) * 8 + PALIERS.indexOf(Number(palier));
      const deja = boites.get(rang);
      const echec = !suite[0] || !deja || !deja[3] ? (suite[0] === 2 ? vu - 1 : 0) : deja[1] < vu ? deja[1] : deja[7];
      const neuve = [rang, vu, seconde, ...suite, suite[0] ? (deja ? deja[6] : 0) : vu, echec];
      if (CASES_DU_JOUR.includes(genre) && dansBornes(neuve, BORNES_BOITE) && !(deja && deja[1] === vu && comparer(deja.slice(3, 6), suite) === 0)) boites.set(rang, neuve);
    }
    lu.jours[classe] = { carte, boites: [...boites.values()], vus: garde.v };
    return ranger(lu.epoque, lu.reponses, lu.evaluations, lu.carnet, lu.jours);
  }

  // Pour les séances de Ma classe : la dernière carte de chaque classe, dès qu'une case est faite.
  function cartesCommencees(parcours) {
    return lire(parcours).jours.filter(({ carte }) => carte && carte.slice(7).some(Boolean)).map(({ carte }) => ({
      jour: dateDuJour(carte[0]), t: instantDe(carte[0], carte[1]), faites: carte.slice(7).filter(Boolean).length, justes: carte.slice(7).filter((e) => e === 1).length,
    }));
  }

  // Pour le professeur : ce qui a été raté deux fois de suite, le plus récent d'abord. L'évaluation reste réussie.
  function aRevoirDuJour(parcours) {
    return lire(parcours).jours.flatMap(({ boites }, c) => boites.filter((r) => r[3] === 2 && CASES_DU_JOUR[Math.floor(r[0] / 8)])
      .map((r) => ({ c, p: PALIERS[r[0] % 8], genre: CASES_DU_JOUR[Math.floor(r[0] / 8)], jour: dateDuJour(r[1]), t: r[1] * 86400 + r[2] })))
      .sort((x, y) => y.t - x.t);
  }

  // ------------------------------------------------------------- le format

  function creer() {
    return { version: VERSION, epoque: 0, reponses: {}, evaluations: {}, carnet: {} };
  }

  function groupes(liste, taille) {
    const sortie = [];
    for (let i = 0; i + taille <= liste.length; i += taille) sortie.push(liste.slice(i, i + taille));
    return sortie;
  }

  function rangees(parcours) {
    return Object.keys(parcours.reponses).map(Number).sort((a, b) => a - b).flatMap((k) => groupes(parcours.reponses[k], LARGEUR));
  }

  const comparer = (x, y) => {
    for (let i = 0; i < x.length; i += 1) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  };

  // Range des réponses propres : une par (jour, seconde, situation, nombre) — celle qui a l'aide
  // ou le plus d'erreurs notées, l'état d'après —, dans l'ordre du temps, les plus récentes. Le carnet compte
  // toutes les réponses reçues ; pour un jour déjà compté, le plus grand compte reste.
  function ranger(epoque, liste, evaluations, carnets, jours) {
    const parCle = new Map();
    for (const r of liste) {
      const cle = r.slice(0, 4).join(",");
      const deja = parCle.get(cle);
      if (!deja || comparer(deja.slice(4).reverse(), r.slice(4).reverse()) < 0) parCle.set(cle, r);
    }
    const triees = [...parCle.values()].sort(comparer);
    const compte = new Map();
    for (const r of triees) {
      const c = compte.get(r[0]) || [r[0], 0, 0];
      // « Je compte » n'est pas une question : le jour est marqué, le compte ne bouge pas.
      if (Math.floor(r[2] / 4) % 40 !== COMPTER) {
        c[1] += 1;
        if (!(r[4] % PAS) && !r[5]) c[2] += 1;
      }
      compte.set(r[0], c);
    }
    // Une évaluation marque son jour ; ses questions ne sont pas de l'entraînement.
    for (const r of evaluations) if (!compte.has(r[0])) compte.set(r[0], [r[0], 0, 0]);
    // Une case du nombre du jour aussi.
    for (const { boites } of jours) for (const r of boites) if (!compte.has(r[1])) compte.set(r[1], [r[1], 0, 0]);
    for (const c of carnets) {
      const deja = compte.get(c[0]);
      if (!deja || comparer(deja, c) < 0) compte.set(c[0], c);
    }
    const parcours = creer();
    parcours.epoque = epoque;
    const gardees = triees.slice(-REPONSES_MAX);
    for (let i = 0; i * PAR_LISTE < gardees.length; i += 1) parcours.reponses[i + 1] = gardees.slice(i * PAR_LISTE, (i + 1) * PAR_LISTE).flat();
    const passees = rangerEvaluations(evaluations);
    for (let i = 0; i * EVALUATIONS_PAR_LISTE < passees.length; i += 1) parcours.evaluations[i + 1] = passees.slice(i * EVALUATIONS_PAR_LISTE, (i + 1) * EVALUATIONS_PAR_LISTE).flat();
    parcours.carnet = Object.fromEntries([...compte.values()].sort(comparer).slice(-JOURS_MAX).map(([jour, questions, justes]) => [jour, [questions, justes]]));
    return rangerJours(parcours, jours);
  }

  // À chaque lecture : une rangée abîmée est écartée. Une autre version se lit vide, époque comprise :
  // un document qu'on ne sait pas lire ne gagne jamais une fusion.
  function lire(brut) {
    if (!brut || typeof brut !== "object" || Array.isArray(brut) || brut.version !== VERSION) return { epoque: 0, reponses: [], evaluations: [], carnet: [], jours: joursVides() };
    const listesDe = (objet, combien, largeur, valide) => (objet && typeof objet === "object" && !Array.isArray(objet) ? Array.from({ length: combien }, (_, i) => objet[i + 1]) : [])
      .filter(Array.isArray).flatMap((liste) => groupes(liste, largeur).filter(valide));
    const reponses = listesDe(brut.reponses, LISTES, LARGEUR, rangeeValide);
    const evaluations = listesDe(brut.evaluations, EVALUATIONS_MAX / EVALUATIONS_PAR_LISTE, LARGEUR_EVALUATION, evaluationValide);
    const jours = brut.carnet && typeof brut.carnet === "object" && !Array.isArray(brut.carnet) ? brut.carnet : {};
    const carnet = Object.keys(jours)
      .filter((jour) => /^[1-9]\d{0,4}$/.test(jour) && Array.isArray(jours[jour]) && jours[jour].length === 2
        && jours[jour].every((v, i) => Number.isInteger(v) && v >= BORNES_CARNET[i][0] && v <= BORNES_CARNET[i][1]) && jours[jour][1] <= jours[jour][0])
      .map((jour) => [Number(jour), ...jours[jour]]);
    return { epoque: entier(brut.epoque, 0, 1000000, 0), reponses, evaluations, carnet, jours: lireJours(brut) };
  }

  function normaliser(brut) {
    const lu = lire(brut);
    return ranger(lu.epoque, lu.reponses, lu.evaluations, lu.carnet, lu.jours);
  }

  function estVide(brut) {
    const lu = lire(brut);
    return !lu.reponses.length && !lu.evaluations.length && !lu.carnet.length;
  }

  // La même dans les deux sens. Une époque plus haute (le professeur a restauré) gagne en bloc.
  function fusionner(premier, second) {
    const a = lire(premier);
    const b = lire(second);
    if (a.epoque !== b.epoque) return normaliser(a.epoque > b.epoque ? premier : second);
    return ranger(a.epoque, a.reponses.concat(b.reponses), a.evaluations.concat(b.evaluations), a.carnet.concat(b.carnet), fusionnerJours(a.jours, b.jours));
  }

  function pourServeur(parcours) {
    return normaliser(parcours);
  }

  // Une ligne du journal entre dans le parcours ; la même ligne avec une erreur de plus, ou l'aide, remplace la première.
  function noter(parcours, ligne) {
    const rangee = rangeeDe(ligne);
    const lu = lire(parcours);
    return ranger(lu.epoque, rangee ? lu.reponses.concat([rangee]) : lu.reponses, lu.evaluations, lu.carnet, lu.jours);
  }

  function noterEvaluation(parcours, evaluation) {
    const rangee = rangeeEvaluationDe(evaluation);
    const lu = lire(parcours);
    return ranger(lu.epoque, lu.reponses, rangee ? lu.evaluations.concat([rangee]) : lu.evaluations, lu.carnet, lu.jours);
  }

  // ------------------------------------------------------- ce qu'on en lit

  // Le journal, tel que core.js le connaît (bilan, relecture).
  function lignes(parcours) {
    return rangees(normaliser(parcours)).filter(lisible).map(ligneDe);
  }

  // Les évaluations finies, telles que evaluations.js les connaît, dans l'ordre du temps.
  function evaluations(parcours) {
    return rangerEvaluations(lire(parcours).evaluations).filter(evaluationLisible).map(evaluationDe);
  }

  // L'adresse d'un exercice précis, pour le professeur : l'appli s'ouvre dessus et n'enregistre rien.
  // `dabord` : les nombres tirés par lesquels commencer (ceux qui ont été ratés).
  const ADRESSE_APPLI = "https://mathsgo.re/outils/bouliers/rekenrek/mon_boulier.html";
  function lienDe({ c, p, a, m = "", dabord = [] }) {
    const morceaux = ["voir=1", `c=${c}`, `p=${p}`];
    if (a !== undefined) morceaux.push(`a=${a}`, `m=${m}`);
    if (dabord.length) morceaux.push(`d=${dabord.slice(0, QUESTIONS_MAX).join(".")}`);
    return `${ADRESSE_APPLI}#${morceaux.join("&")}`;
  }

  // Le compte de l'année : { questions, justes, jours, dernier }, et chaque jour.
  function resumeProf(parcours) {
    const parJour = Object.entries(normaliser(parcours).carnet).map(([jour, [questions, justes]]) => ({ jour: dateDuJour(Number(jour)), questions, justes }));
    const somme = (cle) => parJour.reduce((t, j) => t + j[cle], 0);
    return {
      questions: somme("questions"), justes: somme("justes"), jours: parJour.length,
      dernier: parJour.length ? parJour.at(-1).jour : null, commence: parJour.length > 0, parJour,
    };
  }

  // La porte de Mon espace : « 128 bonnes réponses » ; rien tant qu'il n'y en a pas.
  function resumeTuile(parcours) {
    const { justes } = resumeProf(parcours);
    return { vide: !justes, justes, texte: justes ? `${justes} bonne${justes > 1 ? "s" : ""} réponse${justes > 1 ? "s" : ""}` : "" };
  }

  // Pour « Suivre ses élèves » : la forme commune des moteurs suivis (voir defi_tables_mon_parcours.js).
  function resumeSuivi(parcours, options) {
    const o = typeof options === "string" ? { aujourdhui: options } : options || {};
    const aujourdhui = /^\d{4}-\d{2}-\d{2}$/.test(o.aujourdhui || "") ? o.aujourdhui : dateDuJour(numeroDuJour(Date.now()));
    const numero = Math.round(Date.parse(`${aujourdhui}T00:00:00Z`) / JOUR_MS);
    const lundi = numero - ((new Date(numero * JOUR_MS).getUTCDay() + 6) % 7);
    const debut = dateDuJour(lundi - 21);
    const connus = resumeProf(parcours).parJour;
    const passes = connus.filter((j) => j.jour <= aujourdhui);
    const evaluees = lire(parcours).evaluations;
    const lignesDu = ({ jour, questions, justes }) => {
      const siennes = evaluees.filter((r) => dateDuJour(r[0]) === jour);
      return [{ questions, justes, ...(siennes.length ? { evaluations: siennes.length, reussies: siennes.filter(evaluationReussie).length } : {}) }];
    };
    return {
      appli: APPLI, aujourdhui, debut,
      connuDepuis: connus.length >= JOURS_MAX ? connus[0].jour : null,
      dernier: passes.length ? passes.at(-1).jour : null,
      jours: passes.filter((j) => j.jour >= debut).map((j) => ({ jour: j.jour, lignes: lignesDu(j) })),
      aider: [], feliciter: [],
    };
  }

  // ------------------------------------------------------------- empreintes
  //
  // Le même rangement que Défi tables (lot 8) et Coffres : la clé d'une case à code porte
  // l'EMPREINTE du code, pas le code — SHA-256 répété ITERATIONS_EMPREINTE fois
  // de « sel:code », tronqué à 16 caractères, le sel étant tiré une fois par
  // appareil. Qui lit le stockage d'une tablette n'en tire aucun code.

  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const ITERATIONS_EMPREINTE = 10000;
  const LONGUEUR_EMPREINTE = 16;
  const memoEmpreintes = new Map();

  function octetsUtf8(texte) {
    const chaine = String(texte);
    const octets = [];
    for (let i = 0; i < chaine.length; i += 1) {
      let point = chaine.charCodeAt(i);
      if (point >= 0xd800 && point <= 0xdbff && i + 1 < chaine.length) {
        const suivant = chaine.charCodeAt(i + 1);
        if (suivant >= 0xdc00 && suivant <= 0xdfff) {
          point = 0x10000 + ((point - 0xd800) << 10) + (suivant - 0xdc00);
          i += 1;
        }
      }
      if (point < 0x80) octets.push(point);
      else if (point < 0x800) octets.push(0xc0 | (point >> 6), 0x80 | (point & 63));
      else if (point < 0x10000) octets.push(0xe0 | (point >> 12), 0x80 | ((point >> 6) & 63), 0x80 | (point & 63));
      else octets.push(0xf0 | (point >> 18), 0x80 | ((point >> 12) & 63), 0x80 | ((point >> 6) & 63), 0x80 | (point & 63));
    }
    return octets;
  }

  function sha256Octets(source) {
    const octets = source.slice();
    const longueurBits = octets.length * 8;
    octets.push(0x80);
    while (octets.length % 64 !== 56) octets.push(0);
    for (let i = 7; i >= 0; i -= 1) octets.push(Math.floor(longueurBits / Math.pow(2, i * 8)) & 255);
    const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const w = new Array(64);
    for (let debut = 0; debut < octets.length; debut += 64) {
      for (let t = 0; t < 16; t += 1) {
        const o = debut + t * 4;
        w[t] = ((octets[o] << 24) | (octets[o + 1] << 16) | (octets[o + 2] << 8) | octets[o + 3]) >>> 0;
      }
      for (let t = 16; t < 64; t += 1) {
        const x = w[t - 15];
        const y = w[t - 2];
        const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (let t = 0; t < 64; t += 1) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (hh + S1 + ch + SHA256_K[t] + w[t]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    const resultat = [];
    h.forEach(mot => resultat.push((mot >>> 24) & 255, (mot >>> 16) & 255, (mot >>> 8) & 255, mot & 255));
    return resultat;
  }

  function enHex(octets) {
    return octets.map(o => o.toString(16).padStart(2, "0")).join("");
  }

  function sha256Hex(texte) {
    return enHex(sha256Octets(octetsUtf8(texte)));
  }

  // Le sel est-il déjà sur l'appareil ? (charger ne le crée pas.)
  function selPresent(stockage) {
    try {
      const sel = stockage.getItem(CLE_SEL);
      return typeof sel === "string" && /^[0-9a-f]{32}$/.test(sel);
    } catch (_) {
      return false;
    }
  }

  function selAppareil(stockage) {
    try {
      if (!stockage) return "";
      const existant = stockage.getItem(CLE_SEL);
      if (typeof existant === "string" && /^[0-9a-f]{32}$/.test(existant)) return existant;
      const octets = new Array(16);
      let tire = false;
      try {
        const alea = typeof globalThis !== "undefined" && globalThis.crypto && globalThis.crypto.getRandomValues;
        if (alea) {
          const tampon = new Uint8Array(16);
          globalThis.crypto.getRandomValues(tampon);
          for (let i = 0; i < 16; i += 1) octets[i] = tampon[i];
          tire = true;
        }
      } catch (_) {}
      if (!tire) for (let i = 0; i < 16; i += 1) octets[i] = Math.floor(Math.random() * 256);
      const sel = octets.map(o => o.toString(16).padStart(2, "0")).join("");
      stockage.setItem(CLE_SEL, sel);
      return sel;
    } catch (_) {
      return "";
    }
  }

  function empreinteCode(code, sel) {
    const memo = sel + ":" + code;
    const connue = memoEmpreintes.get(memo);
    if (connue) return connue;
    let h = sha256Octets(octetsUtf8(memo));
    for (let i = 1; i < ITERATIONS_EMPREINTE; i += 1) h = sha256Octets(h);
    const empreinte = enHex(h).slice(0, LONGUEUR_EMPREINTE);
    memoEmpreintes.set(memo, empreinte);
    return empreinte;
  }

  function estEmpreinte(valeur) {
    return typeof valeur === "string" && valeur.length === LONGUEUR_EMPREINTE && /^[0-9a-f]+$/.test(valeur);
  }

  // ------------------------------------------------------------- le code élève

  const ALPHABET_CODE = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const LONGUEUR_CODE = 6;

  function normaliserCode(brut) {
    if (typeof brut !== "string") return "";
    return brut.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, LONGUEUR_CODE);
  }

  function codeValide(brut) {
    const code = normaliserCode(brut);
    if (code.length !== LONGUEUR_CODE) return false;
    for (let i = 0; i < code.length; i += 1) if (ALPHABET_CODE.indexOf(code[i]) < 0) return false;
    return true;
  }

  function chargerCode(stockage) {
    try {
      const code = stockage && stockage.getItem(CLE_CODE);
      return codeValide(code) ? normaliserCode(code) : "";
    } catch (_) {
      return "";
    }
  }

  function sauverCode(stockage, brut) {
    try {
      if (!stockage || !codeValide(brut)) return false;
      stockage.setItem(CLE_CODE, normaliserCode(brut));
      return true;
    } catch (_) {
      return false;
    }
  }

  function effacerCode(stockage) {
    try {
      if (stockage) {
        stockage.removeItem(CLE_CODE);
        stockage.removeItem(CLE_IDENTITE);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  const PRENOM_MAX = 24;

  function nettoyerPrenom(valeur) {
    if (typeof valeur !== "string") return "";
    return valeur.replace(/\s+/g, " ").trim().slice(0, PRENOM_MAX);
  }

  function chargerIdentiteOnglet(stockage, code) {
    try {
      const propre = normaliserCode(code || "");
      const brut = stockage && codeValide(propre) ? stockage.getItem(CLE_IDENTITE) : null;
      if (!brut) return null;
      const lu = JSON.parse(brut);
      if (!lu || typeof lu !== "object" || lu.code !== propre) return null;
      return {prenom: nettoyerPrenom(lu.prenom), classe: typeof lu.classe === "string" ? lu.classe.slice(0, 40) : ""};
    } catch (_) {
      return null;
    }
  }

  function sauverIdentiteOnglet(stockage, code, identite) {
    try {
      const propre = normaliserCode(code || "");
      if (!stockage || !codeValide(propre) || !identite || typeof identite !== "object") return false;
      stockage.setItem(CLE_IDENTITE, JSON.stringify({
        code: propre,
        prenom: nettoyerPrenom(identite.prenom),
        classe: typeof identite.classe === "string" ? identite.classe.slice(0, 40) : ""
      }));
      return true;
    } catch (_) {
      return false;
    }
  }

  // ------------------------------------------------------- les cases locales

  // La clé de la case d'un code (ou de l'appareil, sans code : elle n'est jamais écrite,
  // le visiteur garde le journal de memoire.js).
  function cleStockage(code, stockage) {
    const propre = normaliserCode(code || "");
    return codeValide(propre) ? CLE_STOCKAGE + ":" + empreinteCode(propre, selAppareil(stockage)) : CLE_STOCKAGE;
  }

  // Lire n'écrit RIEN, pas même le sel : sans sel, aucune case à code ne peut exister.
  function charger(stockage, code) {
    try {
      if (!stockage || !codeValide(normaliserCode(code || "")) || !selPresent(stockage)) return creer();
      const brut = stockage.getItem(cleStockage(code, stockage));
      return brut ? normaliser(JSON.parse(brut)) : creer();
    } catch (_) {
      return creer();
    }
  }

  function sauver(stockage, parcours, code) {
    try {
      if (!stockage || !codeValide(normaliserCode(code || ""))) return false;
      stockage.setItem(cleStockage(code, stockage), JSON.stringify(normaliser(parcours)));
      return true;
    } catch (_) {
      return false;
    }
  }

  // L'état de synchronisation d'une case, rangé À CÔTÉ d'elle : la dernière
  // révision connue du serveur, si du travail attend d'être envoyé (dirty), si
  // le code a été refusé (detache), quand la case a bougé (maj).
  function cleSync(code, stockage) {
    const propre = normaliserCode(code || "");
    return codeValide(propre) ? CLE_SYNC + ":" + empreinteCode(propre, selAppareil(stockage)) : CLE_SYNC;
  }

  function syncNeutre() {
    return {revision: 0, dirty: false, detache: false, maj: 0};
  }

  function normaliserSync(lu) {
    const sync = syncNeutre();
    if (!lu || typeof lu !== "object") return sync;
    sync.revision = entier(lu.revision, 0, 1000000000, 0);
    sync.dirty = Boolean(lu.dirty);
    sync.detache = Boolean(lu.detache);
    sync.maj = entier(lu.maj, 0, Number.MAX_SAFE_INTEGER, 0);
    return sync;
  }

  function lireSyncBrut(stockage, cle) {
    try {
      const brut = stockage && stockage.getItem(cle);
      return brut ? normaliserSync(JSON.parse(brut)) : syncNeutre();
    } catch (_) {
      return syncNeutre();
    }
  }

  function chargerSync(stockage, code) {
    try {
      return lireSyncBrut(stockage, cleSync(code, stockage));
    } catch (_) {
      return syncNeutre();
    }
  }

  function sauverSync(stockage, code, sync) {
    try {
      if (!stockage) return false;
      stockage.setItem(cleSync(code, stockage), JSON.stringify(normaliserSync(Object.assign(syncNeutre(), sync || {}))));
      return true;
    } catch (_) {
      return false;
    }
  }

  function effacerSync(stockage, code) {
    try {
      if (stockage) stockage.removeItem(cleSync(code, stockage));
      return true;
    } catch (_) {
      return false;
    }
  }

  function clesDuStockage(stockage) {
    const cles = [];
    try {
      if (!stockage || typeof stockage.length !== "number" || typeof stockage.key !== "function") return cles;
      for (let i = 0; i < stockage.length; i += 1) {
        const cle = stockage.key(i);
        if (typeof cle === "string") cles.push(cle);
      }
    } catch (_) {}
    return cles;
  }

  // Vrai si une clé du stockage laisse lire un code élève : ce que le lot 8 de
  // Défi tables interdit, et ce que les tests vérifient après une séance.
  function clesRevelentUnCode(stockage) {
    return clesDuStockage(stockage).some(cle => {
      return cle.split(":").slice(1).some(morceau => morceau.length === LONGUEUR_CODE && codeValide(morceau));
    });
  }

  // La purge : une case à code que personne n'a ouverte depuis 90 jours quitte
  // l'appareil (élève parti, tablette de CDI). Le serveur garde tout. La case
  // active (« garder »), la case sans code et une case sans date ne bougent pas.
  const DUREE_CONSERVATION_MS = 90 * 24 * 60 * 60 * 1000;

  function purger(stockage, options) {
    const o = options || {};
    const maintenant = typeof o.maintenant === "number" ? o.maintenant : Date.now();
    const duree = typeof o.duree === "number" ? o.duree : DUREE_CONSERVATION_MS;
    let retirees = 0;
    try {
      if (!stockage) return 0;
      const gardee = codeValide(o.garder || "") ? cleSync(o.garder, stockage) : null;
      clesDuStockage(stockage).forEach(cle => {
        if (cle.indexOf(CLE_SYNC + ":") !== 0 || cle === gardee) return;
        const empreinte = cle.slice(CLE_SYNC.length + 1);
        if (!estEmpreinte(empreinte)) return;
        const sync = lireSyncBrut(stockage, cle);
        if (!sync.maj || maintenant - sync.maj <= duree) return;
        stockage.removeItem(cle);
        stockage.removeItem(CLE_STOCKAGE + ":" + empreinte);
        retirees += 1;
      });
    } catch (_) {}
    return retirees;
  }

  // ------------------------------------------------------------- le client
  //
  // Ce que porte l'adresse d'entrée : le billet (#b=…) que l'espace élève a mis
  // dans le fragment. Lu par le petit script du <head> de la page (qui le range
  // dans window.MATHSGO_ENTREE et nettoie l'adresse) ; repli ici. Une ancre
  // ordinaire (#enq-bonus) n'est pas une entrée.
  function lireEntree(fenetre) {
    const e = fenetre && fenetre.MATHSGO_ENTREE;
    if (e && typeof e === "object") return {billet: String(e.billet || "")};
    let adresse = "";
    try { adresse = (fenetre && fenetre.location && fenetre.location.hash) || ""; } catch (_) { adresse = ""; }
    const fragment = adresse.replace(/^#/, "");
    if (!/(^|&)b=/.test(fragment)) return {billet: ""};
    try {
      return {billet: new URLSearchParams(fragment).get("b") || ""};
    } catch (_) {
      return {billet: ""};
    }
  }
  const GARDE_INACTIVITE_MS = 10 * 60 * 1000;
  const GARDE_ESSAIS_MAX = 3;
  const ENVOI_GROUPE_MS = 700;
  const PALIERS_RELANCE_MS = [2000, 10000, 60000];

  // Les textes du repère de suivi, les mêmes que Défi tables ; chaque page les
  // dessine à sa façon (bandeau sur la carte, pastille dans les outils).
  const TEXTES = Object.freeze({
    detache: "Ton code ne marche plus · demande le nouveau à ton professeur",
    erreur: "Suivi par ton professeur · impossible d’envoyer ce travail",
    horsLigne: "Suivi par ton professeur · travail gardé ici, pas encore envoyé",
    suivi: "Suivi par ton professeur",
    expire: "Ce lien a expiré, repasse par ton espace",
    injoignable: "Le serveur ne répond pas, repasse par ton espace",
    sortie: "Se déconnecter",
    espace: "Mon espace"
  });

  // env : { fenetre, document, navigator, fetch, stockage(), stockageSession(),
  //         horloge (Date), rendre: {parcours(), repere(), garde()}, enJeu() }
  // Tout est facultatif : sans fenêtre ni réseau, le client reste muet et la
  // case sans code fonctionne comme aujourd'hui.
  function creerClient(env) {
    const o = env || {};
    const fenetre = o.fenetre || (typeof window !== "undefined" ? window : null);
    const doc = o.document || (typeof document !== "undefined" ? document : null);
    const nav = o.navigator || (typeof navigator !== "undefined" ? navigator : null);
    const horloge = o.horloge || Date;
    const appelReseau = o.fetch || (typeof fetch === "function" ? fetch : null);
    const stockage = typeof o.stockage === "function" ? o.stockage : () => {
      try { return fenetre ? fenetre.localStorage : null; } catch (_) { return null; }
    };
    const stockageSession = typeof o.stockageSession === "function" ? o.stockageSession : () => {
      try { return fenetre ? fenetre.sessionStorage : null; } catch (_) { return null; }
    };
    const rendre = Object.assign({parcours() {}, repere() {}, garde() {}}, o.rendre || {});
    const enJeu = typeof o.enJeu === "function" ? o.enJeu : () => false;
    const minuteur = (fn, ms) => (fenetre && typeof fenetre.setTimeout === "function" ? fenetre.setTimeout(fn, ms) : setTimeout(fn, ms));
    const annuler = id => { if (fenetre && typeof fenetre.clearTimeout === "function") fenetre.clearTimeout(id); else clearTimeout(id); };
    const maintenant = () => horloge.now();

    const ENTREE = lireEntree(fenetre);

    // Le code actif : celui de l'onglet, et rien d'autre. Un billet est une
    // entrée NEUVE : l'identité que l'onglet gardait ne compte plus, et le code
    // n'arrive qu'après l'échange avec le serveur.
    if (ENTREE.billet) effacerCode(stockageSession());
    let codeSuivi = ENTREE.billet ? "" : chargerCode(stockageSession());
    purger(stockage(), {maintenant: maintenant(), garder: codeSuivi});
    let parcours = charger(stockage(), codeSuivi);
    let sync = chargerSync(stockage(), codeSuivi);
    let suiviIdentite = chargerIdentiteOnglet(stockageSession(), codeSuivi);
    // « Prêt » : le serveur a été lu (ou n'a pas pu l'être, ou personne n'est
    // suivi) — l'appli attend ce moment pour connaître les réglages du compte
    // et l'historique. Résolu une seule fois, avec {actif, lu}.
    let resoudrePret = null;
    let pretResolu = false;
    const pret = new Promise(resoudre => { resoudrePret = resoudre; });
    function direPret(lu) {
      if (pretResolu) return;
      pretResolu = true;
      resoudrePret({actif: suiviActif(), lu: Boolean(lu)});
    }
    let suiviHorsLigne = false;
    // Rien ne part tant qu'une lecture n'a pas montré que le serveur connaît
    // cette version (« version_min », lib/applis.php) : le site peut être en
    // ligne avant le serveur, le travail reste alors sur l'appareil.
    let serveurPret = false;
    let serveurAncien = false;
    let lectureEnVol = false;
    let envoiEnAttente = null;
    // Vrai tant qu'un envoi groupé est programmé et n'est pas encore parti.
    // Tenu à part de l'identifiant du minuteur : un minuteur qui s'exécute
    // avant de rendre son identifiant (les tests) laisserait l'identifiant
    // debout après le départ.
    let envoiGroupe = false;
    let envoiEnVol = false;
    let renvoiDemande = false;
    let relance = null;
    let echecsSuccessifs = 0;
    let fusionsSuccessives = 0;
    let erreurDefinitive = false;
    let entreeRefusee = null; // "expire" | "injoignable" | null
    let billetEnCours = false;

    function suiviActif() { return Boolean(codeSuivi); }

    function ecrireSync() {
      if (!sync.maj) sync.maj = maintenant();
      sauverSync(stockage(), codeSuivi, sync);
    }

    // Un autre onglet du même élève a pu ranger des réponses depuis : on les garde.
    function sauverCase() {
      if (suiviActif()) parcours = fusionner(parcours, charger(stockage(), codeSuivi));
      sauver(stockage(), parcours, codeSuivi);
    }

    function prenomAffiche() {
      return suiviActif() && suiviIdentite && suiviIdentite.prenom ? suiviIdentite.prenom : "";
    }

    // Un seul point de contact avec le serveur : il n'échoue jamais, il renvoie
    // un statut 0 quand rien n'a répondu.
    async function appelSuivi(chemin, options) {
      if (!appelReseau) return {statut: 0, donnees: null};
      try {
        const controle = typeof AbortController === "function" ? new AbortController() : null;
        const garde = controle ? minuteur(() => controle.abort(), 8000) : null;
        try {
          const reponse = await appelReseau(SUIVI_URL + chemin, Object.assign(
            {cache: "no-store"}, controle ? {signal: controle.signal} : {}, options || {}));
          const donnees = await reponse.json().catch(() => null);
          let reessai = null;
          try {
            const valeur = reponse.headers && reponse.headers.get ? reponse.headers.get("Retry-After") : null;
            if (valeur && /^\d+$/.test(valeur)) reessai = parseInt(valeur, 10);
          } catch (_) {}
          return {statut: reponse.status, donnees, reessai};
        } finally {
          if (garde !== null) annuler(garde);
        }
      } catch (_) {
        return {statut: 0, donnees: null};
      }
    }

    const corpsTexte = objet => ({
      method: "POST",
      headers: {"Content-Type": "text/plain;charset=UTF-8"},
      body: JSON.stringify(objet)
    });

    // Le code ne voyage JAMAIS dans l'adresse d'une requête (journaux de
    // l'hébergeur) : il part dans le corps, comme l'enregistrement.
    // La version du moteur part avec la lecture : le serveur ne sert pas une
    // progression à une page plus ancienne qu'elle.
    function lireParcoursDuServeur(code) {
      return appelSuivi("/api/parcours.php", corpsTexte({code, appli: APPLI, lire: true, version: VERSION}));
    }

    function lireIdentiteDuServeur(code) {
      return appelSuivi("/api/eleve.php", corpsTexte({code}));
    }

    function echangerBillet(billet) {
      return appelSuivi("/api/eleve.php", corpsTexte({billet, appli: APPLI}));
    }

    // base_revision : la révision que cet appareil a lue en dernier. Le serveur
    // refuse (409) d'écrire par-dessus un état qu'on n'a pas vu, et le renvoie :
    // on fusionne, on renvoie.
    function paquetParcours(code, source, baseRevision) {
      const paquet = {code, appli: APPLI, parcours: pourServeur(source)};
      if (Number.isInteger(baseRevision)) paquet.base_revision = baseRevision;
      return JSON.stringify(paquet);
    }

    function envoiPossible() {
      // Lot « code en cases » (exigence de l'audit GPT, F01) : pendant que
      // « C'est toujours toi ? » est posée — ou dès que l'absence a assez duré
      // pour qu'elle le soit —, RIEN ne part : ni envoi groupé, ni relance, ni
      // envoi de fermeture d'onglet. Le travail reste rangé ici et part quand
      // l'élève a retapé son code (ou à sa prochaine entrée sur cet appareil).
      return suiviActif() && !sync.detache && !erreurDefinitive && !envoisRetenus();
    }

    // try : appelée avant que la garde soit déclarée plus bas, elle répond « non ».
    function envoisRetenus() {
      try { return gardeVisible || absenceTropLongue(); } catch (_) { return false; }
    }

    // Envoi groupé : jamais plus d'une fois par 700 ms, jamais deux en même temps.
    function envoyerParcours() {
      if (!envoiPossible()) return;
      annulerEnvoiGroupe();
      envoiGroupe = true;
      envoiEnAttente = minuteur(() => {
        envoiEnAttente = null;
        envoiGroupe = false;
        envoyerMaintenant();
      }, ENVOI_GROUPE_MS);
    }

    function annulerEnvoiGroupe() {
      if (envoiEnAttente !== null) annuler(envoiEnAttente);
      envoiEnAttente = null;
      envoiGroupe = false;
    }

    function envoyerMaintenant() {
      if (!envoiPossible()) return;
      // Pas encore de lecture qui montre un serveur prêt (hors ligne au
      // démarrage) : on relit d'abord ; la lecture fusionne et envoie.
      if (!serveurPret) { if (!serveurAncien && !lectureEnVol) lireEtFusionner(codeSuivi, true); return; }
      if (envoiEnVol) { renvoiDemande = true; return; }
      envoiEnVol = true;
      renvoiDemande = false;
      const code = codeSuivi;
      const base = sync.revision;
      appelSuivi("/api/parcours.php", {
        method: "POST",
        headers: {"Content-Type": "text/plain;charset=UTF-8"},
        body: paquetParcours(code, parcours, base)
      }).then(reponse => {
        envoiEnVol = false;
        // Réponse tardive d'un élève qui n'est plus là : elle ne touche à rien.
        if (code !== codeSuivi) return;
        traiterReponseEnvoi(reponse, base);
      });
    }

    function planifierRelance(delai) {
      if (relance !== null) annuler(relance);
      relance = minuteur(() => {
        relance = null;
        if (sync.dirty) envoyerMaintenant();
      }, delai);
    }

    //  200  parti — on note la révision ; du nouveau pendant le vol repart aussitôt ;
    //  409  l'état a bougé ailleurs — fusion avec ce que le serveur renvoie, sa
    //       révision, renvoi (deux fois de suite au plus, puis 10 s) ;
    //  404  le code ne vaut plus rien — détaché, tout est gardé ici ;
    //  400/413  refusé pour de bon — pas de relance ;
    //  429  trop de demandes — on attend ce que le serveur demande (Retry-After) ;
    //  5xx/0  panne ou coupure — relances à 2 s, 10 s, 60 s, puis au retour du
    //       réseau et au prochain démarrage.
    function traiterReponseEnvoi(reponse, base) {
      const donnees = reponse.donnees;
      if (reponse.statut === 200 && donnees && donnees.ok) {
        sync.revision = Number.isInteger(donnees.revision) ? donnees.revision : base + 1;
        // Du nouveau pendant le vol : soit un envoi direct demandé (renvoiDemande),
        // soit un envoi GROUPÉ encore en attente (relecture de Code, lot 1 SPLAT!, repris ici) —
        // dans les deux cas la case n'est pas à jour sur le serveur, « dirty »
        // reste levé, sinon une fermeture d'onglet avant les 700 ms perdrait la
        // dernière série (sendBeacon ne part que si dirty).
        sync.dirty = renvoiDemande || envoiGroupe;
        echecsSuccessifs = 0;
        fusionsSuccessives = 0;
        suiviHorsLigne = false;
        ecrireSync();
        rendre.repere();
        if (suiviIdentite === null && !envoisRetenus()) chargerIdentite(codeSuivi); // pendant la question, rien ne part
        if (renvoiDemande) envoyerMaintenant();
        return;
      }
      if (reponse.statut === 409 && donnees && donnees.parcours !== undefined) {
        parcours = fusionner(parcours, normaliser(donnees.parcours));
        sync.revision = Number.isInteger(donnees.revision) ? donnees.revision : base;
        sync.dirty = true;
        sauverCase();
        ecrireSync();
        if (!enJeu()) rendre.parcours();
        fusionsSuccessives += 1;
        if (fusionsSuccessives <= 2) envoyerMaintenant();
        else planifierRelance(10000);
        return;
      }
      if (reponse.statut === 404) {
        detacher();
        return;
      }
      if (reponse.statut === 400 || reponse.statut === 413) {
        erreurDefinitive = true;
        suiviHorsLigne = true;
        rendre.repere();
        try { console.warn("Mon boulier : envoi refusé par le serveur (" + reponse.statut + ")", donnees); } catch (_) {}
        return;
      }
      suiviHorsLigne = true;
      rendre.repere();
      if (reponse.statut === 429) {
        planifierRelance((reponse.reessai || 60) * 1000);
        return;
      }
      if (echecsSuccessifs < PALIERS_RELANCE_MS.length) planifierRelance(PALIERS_RELANCE_MS[echecsSuccessifs]);
      echecsSuccessifs += 1;
    }

    // À la fermeture de la page, le navigateur se charge de l'envoi tout seul ;
    // sa réponse ne se lit pas : « dirty » reste levé, le prochain démarrage
    // confirmera (au pire par un 409 sans conséquence).
    function envoyerAvantDeFermer() {
      if (!envoiPossible() || !sync.dirty || !serveurPret) return;
      annulerEnvoiGroupe();
      // Un envoi est en route : son accusé ne vaut pas pour ce qui a été répondu depuis.
      if (envoiEnVol) renvoiDemande = true;
      const paquet = paquetParcours(codeSuivi, parcours, sync.revision);
      try {
        if (nav && typeof nav.sendBeacon === "function") {
          // Refusé au-delà de 64 Kio : on tente alors l'envoi ordinaire.
          if (nav.sendBeacon(SUIVI_URL + "/api/parcours.php", new Blob([paquet], {type: "text/plain;charset=UTF-8"}))) return;
        }
      } catch (_) {}
      appelSuivi("/api/parcours.php", {method: "POST", headers: {"Content-Type": "text/plain;charset=UTF-8"}, body: paquet});
    }

    // Le parcours a bougé sur cet appareil : on range la case, et sous un code
    // on marque « à envoyer » puis on envoie (groupé).
    function noterChangement() {
      sauverCase();
      if (suiviActif()) {
        sync.dirty = true;
        sync.maj = maintenant();
        ecrireSync();
      }
      envoyerParcours();
    }

    function sauverParcours(nouveau) {
      if (nouveau) parcours = normaliser(nouveau);
      noterChangement();
    }

    // Le code a été refusé pour de bon : plus d'envoi, l'élève reste dans SA
    // case, son travail continue de s'y ranger.
    function detacher() {
      sync.detache = true;
      ecrireSync();
      suiviIdentite = null;
      suiviHorsLigne = false;
      if (relance !== null) { annuler(relance); relance = null; }
      rendre.repere();
    }

    function reprendreLesEnvois() {
      if (envoiPossible() && sync.dirty) envoyerMaintenant();
    }

    async function chargerIdentite(code) {
      const reponse = await lireIdentiteDuServeur(code);
      if (code !== codeSuivi) return;
      if (reponse.statut === 200 && reponse.donnees && reponse.donnees.ok) {
        suiviIdentite = {prenom: reponse.donnees.prenom || "", classe: reponse.donnees.classe || ""};
        sauverIdentiteOnglet(stockageSession(), code, suiviIdentite);
      } else if (reponse.statut === 404) {
        suiviIdentite = null;
      }
      rendre.repere();
      if (!enJeu()) rendre.parcours();
    }

    // L'état du repère, pour que chaque page le dessine : etat ∈ cache
    // (personne n'est suivi), refuse (billet refusé), detache, erreur,
    // hors-ligne, ok ; le texte à lire ; prénom et classe à part.
    function etatRepere() {
      if (!suiviActif() && entreeRefusee) {
        return {etat: "refuse", texte: entreeRefusee === "expire" ? TEXTES.expire : TEXTES.injoignable, prenom: "", classe: ""};
      }
      if (!suiviActif()) return {etat: "cache", texte: "", prenom: "", classe: ""};
      const prenom = prenomAffiche();
      const classe = suiviIdentite && suiviIdentite.classe ? suiviIdentite.classe : "";
      if (sync.detache) return {etat: "detache", texte: TEXTES.detache, prenom, classe};
      if (erreurDefinitive) return {etat: "erreur", texte: TEXTES.erreur, prenom, classe};
      if (suiviHorsLigne) return {etat: "hors-ligne", texte: TEXTES.horsLigne, prenom, classe};
      return {etat: "ok", texte: TEXTES.suivi + (prenom ? " · " + prenom : "") + (classe ? " · " + classe : ""), prenom, classe};
    }

    // Adopter un code en cours de route (après l'échange d'un billet) : la case
    // de ce code, son état d'envoi, et rien de l'état d'avant.
    function adopterCode(code) {
      codeSuivi = code;
      noterDernierGeste(maintenant());
      entreeRefusee = null;
      suiviIdentite = null;
      suiviHorsLigne = false;
      erreurDefinitive = false;
      echecsSuccessifs = 0;
      fusionsSuccessives = 0;
      parcours = charger(stockage(), codeSuivi);
      sync = chargerSync(stockage(), codeSuivi);
      rendre.repere();
      rendre.parcours();
    }

    // L'entrée par un billet : l'échange d'abord, puis tout se passe comme si le
    // code était dans l'onglet. Un billet refusé laisse la page sans code et le dit.
    async function entrerParBillet(billet) {
      billetEnCours = true;
      rendre.parcours();
      const reponse = await echangerBillet(billet);
      billetEnCours = false;
      const donnees = reponse.statut === 200 && reponse.donnees && reponse.donnees.ok ? reponse.donnees : null;
      const code = donnees && donnees.type === "entree" ? normaliserCode(donnees.code || "") : "";
      if (!codeValide(code)) {
        entreeRefusee = reponse.statut === 404 || donnees ? "expire" : "injoignable";
        rendre.repere();
        if (!enJeu()) rendre.parcours();
        direPret(false);
        return false;
      }
      adopterCode(code);
      suiviIdentite = {prenom: donnees.prenom || "", classe: donnees.classe || ""};
      sauverIdentiteOnglet(stockageSession(), code, suiviIdentite);
      demarrerSuivi();
      return true;
    }

    // « Se déconnecter » : on envoie ce qui restait, on oublie le code, on
    // revient à la case sans code (celle de l'élève reste sur l'appareil), puis
    // l'espace élève oublie lui aussi ce code dans cet onglet (?oublier=1).
    function quitterSuivi() {
      envoyerAvantDeFermer();
      if (relance !== null) { annuler(relance); relance = null; }
      annulerEnvoiGroupe();
      codeSuivi = "";
      entreeRefusee = null;
      suiviIdentite = null;
      suiviHorsLigne = false;
      erreurDefinitive = false;
      echecsSuccessifs = 0;
      fusionsSuccessives = 0;
      gardeVisible = false;
      gardeErreur = "";
      gardeEssais = 0;
      noterDernierGeste(maintenant());
      effacerCode(stockageSession());
      parcours = charger(stockage(), "");
      sync = chargerSync(stockage(), "");
      rendre.repere();
      rendre.garde();
      rendre.parcours();
      try { fenetre.location.assign(SUIVI_URL + "/?oublier=1"); } catch (_) {}
    }

    // Le garde-fou de temps (Défi tables, lot « appareil partagé ») : après dix
    // minutes sans un geste, ou quand la page redevient visible après une aussi
    // longue absence, on redemande « C'est toujours toi ? » — et il faut RETAPER
    // le code (comparaison locale, aucun appel) ; trois erreurs rendent l'onglet
    // au camarade suivant. L'instant du dernier geste vit dans l'ONGLET (un F5 ne
    // remet pas le compteur à zéro), sous la clé de Défi tables.
    function lireDernierGeste() {
      try {
        const onglet = stockageSession();
        const brut = onglet ? onglet.getItem(CLE_DERNIER_GESTE) : null;
        if (brut !== null && /^\d+$/.test(brut)) {
          const lu = Number(brut);
          if (Number.isFinite(lu) && lu <= maintenant()) return lu;
        }
      } catch (_) {}
      return null; // un code sans instant valide vaut « trop vieux » (AGENTS.md)
    }

    function noterDernierGeste(instant) {
      derniereActivite = instant;
      try {
        const onglet = stockageSession();
        if (onglet) onglet.setItem(CLE_DERNIER_GESTE, String(instant));
      } catch (_) {}
    }

    let derniereActivite = lireDernierGeste();
    let gardeVisible = false;
    let gardeEssais = 0;
    let gardeErreur = "";

    function absenceTropLongue() {
      return suiviActif() && (derniereActivite === null || maintenant() - derniereActivite >= GARDE_INACTIVITE_MS);
    }

    function verifierGarde() {
      if (gardeVisible || !absenceTropLongue()) return false;
      gardeVisible = true;
      gardeEssais = 0;
      gardeErreur = "";
      rendre.garde();
      return true;
    }

    function retenir(evenement) {
      if (!evenement || typeof evenement.preventDefault !== "function") return;
      evenement.preventDefault();
      if (typeof evenement.stopPropagation === "function") evenement.stopPropagation();
    }

    // À brancher sur pointerdown / keydown / touchstart (capture). `dansLaGarde`
    // dit si le geste vise la question elle-même : tant qu'elle est posée, seuls
    // ses boutons répondent.
    function noterActivite(evenement, dansLaGarde) {
      if (gardeVisible) {
        if (!dansLaGarde) retenir(evenement);
        return;
      }
      if (absenceTropLongue()) {
        retenir(evenement);
        verifierGarde();
        return;
      }
      noterDernierGeste(maintenant());
    }

    function nettoyerCodeSaisi(brut) {
      let propre = "";
      const base = normaliserCode(brut);
      for (let i = 0; i < base.length; i += 1) if (ALPHABET_CODE.indexOf(base[i]) >= 0) propre += base[i];
      return propre;
    }

    function repondreGarde(cestMoi, codeTape) {
      if (!cestMoi) {
        gardeErreur = "";
        gardeEssais = 0;
        quitterSuivi();
        return false;
      }
      if (nettoyerCodeSaisi(codeTape) === codeSuivi && suiviActif()) {
        gardeVisible = false;
        gardeErreur = "";
        gardeEssais = 0;
        noterDernierGeste(maintenant());
        rendre.garde();
        // Ce qui attendait pendant la question part maintenant (le démarrage
        // remis à après la question relit le serveur et envoie lui-même).
        if (demarrageEnAttente) demarrerSuivi();
        else {
          if (suiviIdentite === null) chargerIdentite(codeSuivi);
          if (sync.dirty) envoyerParcours();
        }
        return true;
      }
      gardeEssais += 1;
      if (gardeEssais >= GARDE_ESSAIS_MAX) {
        gardeErreur = "";
        gardeEssais = 0;
        quitterSuivi();
        return false;
      }
      gardeErreur = "Ce n’est pas le bon code.";
      rendre.garde();
      return false;
    }

    // Les écouteurs de la page : retour du réseau et retour du cache arrière-
    // avant (ce qui attendait part), fermeture (sendBeacon), gestes et
    // visibilité (la garde), un contrôle par minute.
    let branche = false;
    function brancher() {
      if (branche) return;
      branche = true;
      try {
        if (fenetre && typeof fenetre.addEventListener === "function") {
          fenetre.addEventListener("online", reprendreLesEnvois);
          fenetre.addEventListener("pageshow", evenement => { if (evenement && evenement.persisted) reprendreLesEnvois(); });
          fenetre.addEventListener("pagehide", envoyerAvantDeFermer);
        }
        if (doc && typeof doc.addEventListener === "function") {
          doc.addEventListener("visibilitychange", () => {
            if (doc.visibilityState === "hidden") envoyerAvantDeFermer();
            if (doc.visibilityState === "visible") verifierGarde();
          });
          // Lot « code en cases » : le clic et le clic du milieu aussi (un lien
      // s'ouvre parfois sans « pointerdown » ; repris de l'audit GPT).
      ["pointerdown", "keydown", "touchstart", "click", "auxclick"].forEach(type => {
            doc.addEventListener(type, evenement => {
              const cible = evenement && evenement.target;
              const dansLaGarde = Boolean(cible && typeof cible.closest === "function" && cible.closest("[data-suivi-garde]"));
              noterActivite(evenement, dansLaGarde);
            }, true);
          });
        }
        if (fenetre && typeof fenetre.setInterval === "function") fenetre.setInterval(verifierGarde, 60000);
      } catch (_) {}
      verifierGarde();
      rendre.garde();
    }

    // Au démarrage sous un code : le serveur fait foi, fusion avec la case du
    // code, renvoi seulement si cet appareil apporte quelque chose.
    // Démarrage remis à après la question (relecture GPT, D01) ; var : lue
    // avant que cette ligne ne soit passée, elle vaut « non ».
    var demarrageEnAttente = false;
    function demarrerSuivi() {
      if (!suiviActif()) { direPret(false); return; }
      sauverCode(stockageSession(), codeSuivi);
      // Du travail dans la case et aucune révision confirmée : à envoyer.
      if (!sync.detache && sync.revision === 0 && !sync.dirty && !estVide(parcours)) {
        sync.dirty = true;
        ecrireSync();
      }
      rendre.repere();
      if (sync.detache) { direPret(false); return; }
      // Lot « code en cases », relecture GPT (D01) : rouverte (F5, adresse
      // retapée) alors que la question est due, l'appli ne relit RIEN au serveur
      // — ni l'identité, ni le parcours, ni l'évaluation : le démarrage attend le
      // bon code (repondreGarde le relance).
      if (envoisRetenus()) { demarrageEnAttente = true; direPret(false); return; }
      demarrageEnAttente = false;
      chargerIdentite(codeSuivi);
      lireEtFusionner(codeSuivi, false);
    }

    // Lire le parcours au serveur, fusionner, renvoyer si cet appareil apporte
    // quelque chose. `relance` : une lecture refaite avant un envoi (le
    // démarrage avait trouvé le serveur injoignable) — en cas d'échec, les
    // mêmes paliers que les envois (2 s, 10 s, 60 s), puis plus rien jusqu'au
    // retour du réseau.
    function lireEtFusionner(code, relance) {
      // Après une lecture refaite avant un envoi, l'envoi part tout de suite.
      const partir = () => (relance ? envoyerMaintenant() : envoyerParcours());
      lectureEnVol = true;
      lireParcoursDuServeur(code).then(reponse => {
        lectureEnVol = false;
        if (code !== codeSuivi) { direPret(false); return; }
        if (reponse.statut === 404) {
          detacher();
          if (!enJeu()) rendre.parcours();
          direPret(false);
          return;
        }
        suiviHorsLigne = reponse.statut !== 200 || !reponse.donnees || !reponse.donnees.ok;
        // Un serveur qui ne connaît pas encore l'appli.
        if (!suiviHorsLigne && !(Number.isInteger(reponse.donnees.version_min) && reponse.donnees.version_min >= VERSION)) {
          serveurAncien = true;
          suiviHorsLigne = true;
          try { console.warn("Mon boulier : le serveur de suivi n'est pas encore à jour, rien n'est envoyé."); } catch (_) {}
        }
        if (!suiviHorsLigne) serveurPret = true;
        if (!suiviHorsLigne && reponse.donnees.existe) {
          const distant = normaliser(reponse.donnees.parcours);
          const fusion = fusionner(parcours, distant);
          sync.revision = Number.isInteger(reponse.donnees.revision) ? reponse.donnees.revision : 0;
          // On renvoie seulement si la fusion diffère de ce que le serveur a.
          parcours = fusion;
          sauverCase();
          sync.dirty = JSON.stringify(pourServeur(parcours)) !== JSON.stringify(pourServeur(distant));
          ecrireSync();
          if (sync.dirty) partir();
        } else if (!suiviHorsLigne) {
          sync.revision = 0;
          ecrireSync();
          if (!estVide(parcours)) { sync.dirty = true; ecrireSync(); partir(); }
        } else if (sync.dirty && !serveurAncien) {
          if (!relance) planifierRelance(2000);
          else {
            if (echecsSuccessifs < PALIERS_RELANCE_MS.length) planifierRelance(PALIERS_RELANCE_MS[echecsSuccessifs]);
            echecsSuccessifs += 1;
          }
        }
        rendre.repere();
        if (!enJeu()) rendre.parcours();
        direPret(!suiviHorsLigne);
      });
    }

    // Tout en un, pour une page : brancher les écouteurs, puis entrer (billet
    // ou code d'onglet). Rend une promesse qui se résout quand on sait qui joue.
    async function demarrer() {
      brancher();
      if (ENTREE.billet) return entrerParBillet(ENTREE.billet);
      demarrerSuivi();
      return suiviActif();
    }

    return {
      get codeSuivi() { return codeSuivi; },
      get parcours() { return parcours; },
      get sync() { return sync; },
      get suiviHorsLigne() { return suiviHorsLigne; },
      get suiviIdentite() { return suiviIdentite; },
      get erreurDefinitive() { return erreurDefinitive; },
      get entreeRefusee() { return entreeRefusee; },
      get billetEnCours() { return billetEnCours; },
      pret: () => pret,
      get gardeVisible() { return gardeVisible; },
      get gardeErreur() { return gardeErreur; },
      ENTREE, TEXTES, GARDE_INACTIVITE_MS, GARDE_ESSAIS_MAX,
      suiviActif, prenomAffiche, etatRepere,
      appelSuivi, echangerBillet, lireParcoursDuServeur, paquetParcours,
      envoyerParcours, envoyerMaintenant, envoyerAvantDeFermer,
      sauverParcours,
      demarrer, demarrerSuivi, entrerParBillet, adopterCode, quitterSuivi, brancher,
      verifierGarde, noterActivite, repondreGarde
    };
  }

  return Object.freeze({
    VERSION, APPLI, SUIVI_URL, CLE_STOCKAGE, CLE_SYNC, CLE_SEL, CLE_CODE, CLE_IDENTITE, CLE_DERNIER_GESTE,
    PALIERS, PORTES, EVALUATIONS, ACTIVITES, CASES_DU_JOUR, BORNES_CARTE, BORNES_BOITE, BOITES_MAX, VUS_MAX, LARGEUR, PAR_LISTE, LISTES, REPONSES_MAX, JOURS_MAX, BORNES_REPONSE, BORNES_CARNET,
    QUESTIONS_MAX, LARGEUR_EVALUATION, EVALUATIONS_PAR_LISTE, EVALUATIONS_MAX, BORNES_EVALUATION,
    TEXTES, GARDE_INACTIVITE_MS, GARDE_ESSAIS_MAX, ENVOI_GROUPE_MS, ITERATIONS_EMPREINTE, LONGUEUR_EMPREINTE, LONGUEUR_CODE, DUREE_CONSERVATION_MS,
    creer, normaliser, estVide, fusionner, pourServeur, noter, noterEvaluation, noterCarte, carteDuJour, cartesCommencees, aRevoirDuJour, lignes, evaluations, rangeeDe, ligneDe, lienDe, jourDe: (instant) => dateDuJour(numeroDuJour(instant)), resumeProf, resumeTuile, resumeSuivi,
    sha256Hex, selAppareil, empreinteCode, cleStockage, charger, sauver, cleSync, chargerSync, sauverSync, effacerSync, purger, clesRevelentUnCode,
    normaliserCode, codeValide, chargerCode, sauverCode, effacerCode, nettoyerPrenom, chargerIdentiteOnglet, sauverIdentiteOnglet,
    lireEntree, creerClient
  });
});
