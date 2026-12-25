/*
 * Mon boulier — le moteur, sans écran : nombres en lettres, niveaux par classe,
 * tirage des questions, journal des réponses et bilan. Testé par tests/mon-boulier.test.mjs.
 */
(function (global) {
  "use strict";

  // Les règles du jeu, réunies ici pour se changer en un seul endroit.
  // Entraînement libre (choix de Gwenaël, 25/12/2026) : toutes les dix bonnes réponses, un bravo
  // propose « Continuer » ou « Changer d'activité ». Ni étoile, ni case marquée comme faite.
  const REGLES = {
    bravoTousLes: 10,
    essais: 2, // après deux erreurs sur un nombre, le boulier montre la réponse (une seule pour comparer : il n'y a que deux choix)
    ecartApresErreur: 2, // un nombre raté revient après ce nombre d'autres questions
    evaluation: { questions: 10, valide: 8 }, // un seul essai par question, partout la même règle (voir evaluations.js)
    piegesSurDix: 3, // au-delà de 10, au moins trois questions sur dix là où l'on se trompe le plus
    evaluationsMax: 2000, // les plus récentes, à part du journal
    journalMax: 40000, // plus d'un an à cent réponses par jour ; ensuite les plus anciennes sortent
  };

  // Une classe → ses paliers, et ses vitesses de flash (en secondes, de la plus lente à la plus rapide).
  // voix : l'appli lit d'elle-même les consignes tant que l'enfant n'a pas appris à lire (GS, CP).
  const CLASSES = [
    { id: "gs", paliers: [5, 10], flash: [5, 3, 1], lettres: false, tete: false, voix: true, claps: true, autant: true },
    { id: "cp", paliers: [10, 20, 59, 100], flash: [4, 2, 1], lettres: true, tete: true, voix: true },
    { id: "ce", paliers: [20, 100], flash: [2, 1, 0.5], lettres: true, tete: true, voix: false },
  ];

  const COMPTER = 0, CONSTRUIRE = 1, LIRE = 2, ECRIRE = 3, FLASH = 4, VOISIN = 5, COMPARER = 6, CACHEES = 7,
    CONTINUER = 8, SUITE = 9, RANG = 10, PROBLEMES = 11, TRACER = 12, DOUBLES = 13,
    DIZAINES = 14, SIGNES = 15, RANGER = 16, DROITE = 17, AJOUTER = 18, ENLEVER = 19, MOITIES = 20, TABLES = 21, PARITE = 22, MANUSCRIT = 23,
    MONTRER = 24, COLONNES = 25, RETRAIT = 26, // doigts et dés, addition posée, soustraction posée
    DECOMPOSER = 27, COUVERTS = 28, // je décompose, la table
    CADRE = 29; // le cadre à dix cases, seulement dans « Le nombre du jour » (jour.js)
  // « -tete » : la même question sans voir les billes, une fois qu'on a su la faire avec.
  const PORTES = {
    [COMPTER]: ["seul"],
    [CONSTRUIRE]: ["oreille", "chiffres", "lettres", "claps"], // « claps » : compter des claquements de mains, en grande section
    [LIRE]: ["chiffres", "lettres"],
    [ECRIRE]: ["oreille", "lettres", "claps"],
    [MANUSCRIT]: ["billes", "oreille", "lettres"],
    [VOISIN]: ["apres", "avant", "apres-tete", "avant-tete"],
    [COMPARER]: ["plus", "moins", "autant", "plus-tete", "moins-tete"], // « autant » : autant de billes que de canards, en grande section
    [CACHEES]: ["billes", "billes-tete"],
    [RANG]: ["gauche", "droite", "place"],
    [DIZAINES]: ["nombre", "dedans"],
    [SIGNES]: ["seul"],
    [RANGER]: ["croissant", "decroissant"],
    [PARITE]: ["seul"],
    [TABLES]: [2, 5, 10, 3, 4, 6, 7, 8, 9].map((t) => `table-${t}`).concat(["toutes", "trou"]),
    [TRACER]: ["seul"],
    [MONTRER]: ["de", "doigts"],
    [DOUBLES]: ["billes", "billes-tete"],
    [COLONNES]: ["posee", "aposer", "trois"],
    [RETRAIT]: ["posee", "aposer"],
    [DECOMPOSER]: ["facons", "rond", "trois"], // toutes les façons sur deux rangées, le rond partagé, puis trois rangées au CP
    [COUVERTS]: ["assiettes", "chiffres", "manque"],
  };

  // Cinq groupes, chacun dans l'ordre où l'on apprend : peu de cases à l'écran, pour qui ne lit pas encore.
  // Les numéros des activités sont dans le journal : ils ne changent pas.
  const MENUS = {
    compte: [COMPTER, MONTRER, CONSTRUIRE, CONTINUER, SUITE, RANG, DIZAINES],
    ecrit: [LIRE, ECRIRE, TRACER, MANUSCRIT, FLASH],
    compare: [VOISIN, COMPARER, COUVERTS, SIGNES, RANGER, DROITE],
    cherche: [CACHEES, DECOMPOSER, DOUBLES, MOITIES, PARITE, PROBLEMES],
    calcule: [AJOUTER, ENLEVER, COLONNES, RETRAIT, TABLES],
  };
  // Où chaque activité a du sens : [du palier, au palier, à partir de la classe, jusqu'à la classe].
  const LIMITES = {
    [CONTINUER]: [10, 100], [COMPARER]: [5, 20], [RANG]: [5, 20], [TRACER]: [5, 10], [MONTRER]: [5, 10], [DOUBLES]: [10, 100], [DIZAINES]: [20, 100, 1],
    [SIGNES]: [10, 100, 1], [RANGER]: [10, 100, 1], [AJOUTER]: [10, 100, 1], [ENLEVER]: [10, 100, 1], [MOITIES]: [10, 100, 1], [TABLES]: [100, 100, 2], [PARITE]: [20, 100, 2], [COLONNES]: [100, 100, 1], [RETRAIT]: [100, 100, 2],
    [DECOMPOSER]: [10, 10], [COUVERTS]: [5, 10, 0, 0],
  };

  function activites(palier, menu, classe = 0) {
    return MENUS[menu].filter((a) => {
      const [min, max, des = 0, jusque = 2] = LIMITES[a] || [5, 100];
      return palier >= min && palier <= max && classe >= des && classe <= jusque && !(a === CACHEES && palier === 59);
    });
  }

  // Les groupes qui ont quelque chose à proposer : « Je calcule » attend le CP.
  const groupes = (palier, classe = 0) => Object.keys(MENUS).filter((m) => activites(palier, m, classe).length > 0);

  const FR = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
  const FR_DIZAINES = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];
  const EN = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const EN_DIZAINES = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

  function enLettres(n, langue) {
    if (langue === "en") {
      if (n < 20) return EN[n];
      if (n === 100) return "one hundred";
      return EN_DIZAINES[Math.floor(n / 10)] + (n % 10 ? `-${EN[n % 10]}` : "");
    }
    if (n < 20) return FR[n];
    if (n === 100) return "cent";
    if (n === 80) return "quatre-vingts";
    if (n > 80) return `quatre-vingt-${FR[n - 80]}`;
    const dizaine = n >= 60 ? 6 : Math.floor(n / 10);
    const reste = n - dizaine * 10;
    if (reste === 0) return FR_DIZAINES[dizaine];
    return FR_DIZAINES[dizaine] + (reste === 1 || reste === 11 ? "-et-" : "-") + FR[reste];
  }

  // Rang dans une file, jusqu'à vingt : « premier », « 1er ».
  const FR_RANGS = ["", "premier", "deuxième", "troisième", "quatrième", "cinquième", "sixième", "septième", "huitième", "neuvième", "dixième", "onzième", "douzième", "treizième", "quatorzième", "quinzième", "seizième", "dix-septième", "dix-huitième", "dix-neuvième", "vingtième"];
  const EN_RANGS = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth"];
  function rang(n, langue, enChiffres = false) {
    if (!enChiffres) return (langue === "en" ? EN_RANGS : FR_RANGS)[n];
    if (langue === "en") return n + ({ 1: "st", 2: "nd", 3: "rd" }[n] || "th");
    return n + (n === 1 ? "er" : "e");
  }

  // Je continue : partir de 5, de 10 ou de dizaines entières sans les recompter, puis sans même les voir (« -cache »).
  // La grande section va au-delà de dix : c'est là qu'on apprend à ne plus repartir de un.
  function portesContinuer(classe, palier) {
    if (palier > 20) return ["dizaines", "dizaines-cache"];
    if (palier === 20) return ["dix", "dix-cache"];
    return classe === 0 ? ["cinq", "dix", "dix-cache"] : ["cinq", "cinq-cache"];
  }

  // Les additions et les soustractions, une façon de faire à la fois (celles des outils du site), puis mélangées.
  // Chaque règle dit quels calculs y entrent ; « passage » change de dizaine, « neuf » ajoute ou enlève 8 ou 9.
  const u = (n) => n % 10;
  const CALCULS = {
    [AJOUTER]: {
      petits: (a, b, p) => p === 10,
      cinq: (a, b, p) => (p === 10 ? a === 5 || b === 5 : p === 20 && a >= 5 && b >= 5 && a < 10 && b < 10),
      dix: (a, b, p) => p === 20 && (a === 10 || b === 10),
      passage: (a, b, p) => b < 10 && u(a) + b > 10 && (p === 20 ? a < 10 && a > 1 && b > 1 : p > 20 && a > 10),
      presque: (a, b, p) => p <= 20 && Math.abs(a - b) === 1,
      neuf: (a, b, p) => p >= 20 && (b === 9 || (b === 8 && p === 20)) && (p === 20 || a > 10),
      dixneuf: (a, b, p) => p === 100 && a > 10 && (b === 9 || b === 19 || b === 29), // au CE1, à la place de « neuf »
      trou: (a, b, p) => p === 10 || (p === 20 && a <= 10 && b <= 10), // les tables d'addition dans l'autre sens : 4 + ? = 12
      unites: (a, b, p) => p > 20 && a > 10 && b < 10 && u(a) && u(a) + b < 10,
      dizaines: (a, b, p) => p > 20 && u(b) === 0 && a > 10,
      suivante: (a, b, p) => p > 20 && b < 10 && u(a) && u(a) + b === 10,
      deux: (a, b, p) => p > 20 && a > 10 && b > 10 && u(a) && u(b),
    },
    [ENLEVER]: {
      petits: (a, b, p) => p === 10,
      cinq: (a, b, p) => p === 10 && a > 5 && (b === 5 || a - b === 5),
      dix: (a, b, p) => p === 20 && a > 10 && (b === 10 || a - b === 10),
      passage: (a, b, p) => b < 10 && (p === 20 ? a > 10 && a < 19 && b > a - 10 && b > 1 : p > 20 && a > 10 && u(a) < b),
      neuf: (a, b, p) => p >= 20 && (b === 9 || (b === 8 && p === 20)) && a > (p === 20 ? 10 : 20),
      unites: (a, b, p) => p > 20 && a > 10 && b < 10 && u(a) >= b,
      dizaines: (a, b, p) => p > 20 && u(b) === 0 && a > 10,
      deux: (a, b, p) => p > 20 && a > 10 && b > 10 && u(a) && u(b),
    },
  };
  function calculs(activite, palier, facon) {
    const liste = [];
    for (let a = 1; a <= palier; a += 1) {
      for (let b = 1; activite === AJOUTER ? a + b <= palier : b < a; b += 1) {
        const regles = CALCULS[activite];
        // « melange » : tout, sauf enlever un nombre à deux chiffres.
        const melees = Object.keys(regles).filter((f) => !(facon === "melange" && f === "deux"));
        if (facon === "tout" || facon === "melange" ? melees.some((f) => regles[f](a, b, palier)) : regles[facon](a, b, palier)) liste.push(1000 * a + b);
      }
    }
    return liste;
  }

  // ---- L'addition posée ----
  // Au CP : deux ou trois nombres d'un ou deux chiffres, avec et sans retenue mélangées. L'un d'eux au moins a deux chiffres.
  // Tout tient sur les dix rangées du boulier : les dizaines, puis une rangée d'unités par nombre.
  const dizainesDe = (n) => Math.floor(n / 10);
  const sommeDe = (termes, f = (n) => n) => termes.reduce((s, n) => s + f(n), 0);
  // Trois nombres : 28 + 8 + 56, le petit au milieu, rangés dans 28568 (28, 56, 8).
  const termesPoses = (porte, k) => (porte === "trois" ? [Math.floor(k / 1000), k % 10, Math.floor((k % 1000) / 10)] : [Math.floor(k / 1000), k % 1000]);
  function additionsPosees(porte) {
    const tient = (termes) => sommeDe(termes) < 100 && sommeDe(termes, dizainesDe) + termes.length <= 10;
    const nombres = Array.from({ length: 98 }, (_, i) => i + 1);
    const deuxChiffres = nombres.filter((n) => n > 10);
    if (porte === "trois") return deuxChiffres.flatMap((a) => deuxChiffres.flatMap((b) => nombres.slice(1, 9).filter((c) => u(a) && u(b) && tient([a, b, c])).map((c) => 1000 * a + 10 * b + c)));
    return nombres.flatMap((a) => nombres.filter((b) => (a > 10 || b > 10) && a !== 10 && b !== 10 && (u(a) || u(b)) && tient([a, b])).map((b) => 1000 * a + b));
  }
  // ---- La soustraction posée ----
  // Au CE1, par « cassage », comme dans l'outil « Soustraction posée » du site : 43 − 17, on casse une dizaine, 13 unités.
  // Sur le boulier, rien à échanger : une rangée pleine est déjà dix billes. Écarts trop petits exclus : 43 − 38 se compte de tête.
  const casse = ([a, b]) => u(a) < u(b);
  function soustractionsPosees() {
    const nombres = Array.from({ length: 98 }, (_, i) => i + 2);
    return nombres.flatMap((a) => nombres.filter((b) => a - b >= 10 && u(b)).map((b) => 1000 * a + b));
  }
  // Le boulier suit le calcul. Les unités d'abord séparées, puis regroupées : dix billes font une rangée pleine, la retenue.
  function plateauPose({ activite, termes, etape }, regroupe = etape === "d") {
    if (activite === RETRAIT) return ranger(termes[0] - (etape === "d" ? u(termes[1]) : 0), 100);
    const unites = sommeDe(termes, u);
    const rangees = Array(sommeDe(termes, dizainesDe)).fill(10).concat(regroupe ? [...Array(dizainesDe(unites)).fill(10), u(unites)] : termes.map(u));
    return rangees.concat(Array(10).fill(0)).slice(0, 10);
  }
  // Ce que l'enfant a écrit : { lignes: [[dizaine, unité], …], u, r, d }, des chiffres ou "". Le total que cela donnerait :
  // une retenue oubliée, un 6 posé sous les dizaines se reconnaissent ensuite dans les erreurs.
  // Pour une soustraction, « r » dit combien de dizaines restent après en avoir cassé une ; vide, on n'a rien cassé.
  function valeurPosee({ activite, termes, etape }, { lignes, u: unite, r: retenue, d: dizaine }) {
    if (activite === RETRAIT && etape !== "d") {
      const [x, y] = etape === "place" ? lignes.map(([p, q]) => 10 * Number(p) + Number(q)) : [10 * (retenue === "" ? dizainesDe(termes[0]) : Number(retenue)) + Number(unite), 10 * dizainesDe(termes[1])];
      return Math.max(0, x - y);
    }
    if (etape === "place") return sommeDe(lignes, ([x, y]) => 10 * Number(x) + Number(y));
    if (etape === "u") return 10 * (sommeDe(termes, dizainesDe) + Number(retenue)) + Number(unite);
    return 10 * Number(dizaine) + Number(unite);
  }
  // Les nombres posés sont ceux de l'opération, zéro des unités compris. Pour une addition, l'ordre est libre ; pour une soustraction, non.
  function bienPlace({ activite, termes }, { lignes }) {
    const range = (l) => (activite === RETRAIT ? l : [...l].sort((a, b) => a - b)).join();
    return lignes.every((l) => l[1] !== "") && range(lignes.map(([x, y]) => 10 * Number(x) + Number(y))) === range(termes);
  }
  // Pendant l'évaluation, tout se juge à la fin : le résultat, puis les nombres recopiés et la retenue. Un résultat juste
  // ne suffit pas s'ils sont faux ; une retenue gardée en tête, sans l'écrire, est permise. « valeur » reste ce que
  // l'enfant a écrit : une réponse fausse égale à la réponse attendue dit « bon résultat, opération mal posée ».
  function jugerPose(serie, ecrit) {
    const valeur = valeurPosee({ ...serie, etape: "d" }, ecrit);
    const bienEcrite = (!serie.porte.startsWith("aposer") || bienPlace(serie, ecrit)) && (ecrit.r === "" || valeurPosee({ ...serie, etape: "u" }, ecrit) === serie.attendu);
    return { valeur, juste: valeur === serie.attendu && bienEcrite };
  }
  // Une colonne après l'autre. « suite » : elle est juste, il en reste.
  function verifierColonne(serie, ecrit) {
    if (estFinie(serie)) return serie.etat;
    const { termes, etape } = serie;
    const bienPose = etape !== "place" || bienPlace(serie, ecrit);
    const valeur = valeurPosee(serie, ecrit);
    // Des nombres mal recopiés qui font le même total : à refaire, sans compter d'erreur.
    if (!bienPose && valeur === serie.attendu) { serie.etat = "encore"; return serie.etat; }
    if (valeur !== serie.attendu || etape === "d") return repondre(serie, valeur);
    serie.etape = etape === "place" ? "u" : "d";
    serie.etat = "cherche";
    return "suite";
  }

  // Les histoires, dans l'ordre du programme de maternelle (2025) ; chercher l'écart entre deux collections vient au CP.
  const portesProblemes = (classe, palier) => ["ajoute", "enleve", "cherche", "deplus", "piste", "partage"].concat(palier >= 10 ? ["fois"] : [], classe > 0 ? ["ecart"] : [], ["tout"], classe > 0 ? ["etapes"] : []);

  // Les histoires écrites pour chaque sorte (histoires.js) : combien vont avec tous les nombres, combien en tout.
  // Les dernières ne servent que jusqu'à 20 : on ne mange pas 57 gâteaux. Dans « deplus » et « piste »,
  // une histoire sur deux va dans l'autre sens : « de moins que », « tu recules ».
  const HISTOIRES = { ajoute: [4, 6], enleve: [4, 6], partage: [3, 5], cherche: [4, 5], ecart: [2, 4], deplus: [4, 4], piste: [4, 4], fois: [4, 4], etapes: [8, 8] };
  // « Tout mélangé » : la sorte d'histoire est tirée avec le nombre, dans le même paquet.
  const HISTOIRES_MELEES = Object.keys(HISTOIRES);
  const MELE = 100000;

  // Les problèmes en deux étapes du CP : on ajoute et on enlève, avec des nombres jusqu'à 30, comme dans le programme.
  // Pour chaque histoire de histoires.js, les deux gestes : « des gens descendent, puis d'autres montent », c'est « -+ ».
  const ETAPES = ["-+", "+-", "-+", "+-", "--", "--", "--", "+-"];
  const faire = (n, signe, x) => (signe === "+" ? n + x : n - x);
  // Les nombres possibles, rangés par gestes puis par réponse. La réponse n'est jamais un nombre de l'énoncé : il faut calculer.
  const deuxEtapes = {};
  function calculsEnDeux(palier) {
    const max = Math.min(palier, 30);
    if (deuxEtapes[max]) return deuxEtapes[max];
    const range = {};
    for (const gestes of new Set(ETAPES)) {
      range[gestes] = new Map();
      for (let a = 3; a <= max; a += 1) for (let b = 2; b <= 12; b += 1) for (let c = 2; c <= 12; c += 1) {
        const milieu = faire(a, gestes[0], b);
        const n = faire(milieu, gestes[1], c);
        if (b === c || milieu < 2 || milieu > max || n < 2 || n > max || [a, b, c].includes(n)) continue;
        if (!range[gestes].has(n)) range[gestes].set(n, []);
        range[gestes].get(n).push([a, b, c]);
      }
    }
    deuxEtapes[max] = range;
    return range;
  }
  // Les deux gestes, retrouvés à partir des trois nombres et de la réponse : un seul couple va avec.
  const GESTES = [...new Set(ETAPES)];
  const gestesEnDeux = ([a, b, c], n) => GESTES.find((g) => faire(faire(a, g[0], b), g[1], c) === n);
  // Pour reprendre un problème raté avec les mêmes nombres : les gestes, puis les trois nombres, en un seul nombre.
  const codeEtapes = ([a, b, c], n) => 1e6 * (1 + GESTES.indexOf(gestesEnDeux([a, b, c], n))) + 1e4 * a + 100 * b + c;
  function lireEtapes(code) {
    const gestes = GESTES[Math.floor(code / 1e6) - 1];
    if (!gestes) return null;
    const termes = [Math.floor(code / 1e4) % 100, Math.floor(code / 100) % 100, code % 100];
    return { gestes, termes, nombre: faire(faire(termes[0], gestes[0], termes[1]), gestes[1], termes[2]) };
  }
  // Un problème repris et la réponse seule désignent le même nombre : jamais l'un juste après l'autre.
  const nombreTire = (tire) => (tire >= 1e6 ? lireEtapes(tire)?.nombre ?? tire : tire);
  function repriseEtapes(code, palier) {
    const lu = lireEtapes(code);
    if (!lu) return null;
    const { gestes, termes, nombre } = lu;
    const connus = calculsEnDeux(palier)[gestes].get(nombre) || [];
    return connus.some((t) => t.join() === termes.join()) ? { gestes, termes, nombre } : null;
  }

  function portes(classe, activite, palier = CLASSES[classe].paliers.at(-1)) {
    if (activite === CONTINUER) return portesContinuer(classe, palier);
    if (activite === SUITE) return ["ecoute", "suite"].concat(palier > 5 ? ["rebours"] : [], ["deux"], palier === 100 ? ["dizaines"] : []);
    // Au-delà de dixième, les rangs se lisent sur les vingt billes : la quatorzième, c'est une rangée et quatre.
    if (activite === RANG && palier === 20) return PORTES[RANG].concat(["bille"]);
    if (activite === PROBLEMES) return portesProblemes(classe, palier);
    if (activite === MOITIES) return [classe === 2 && palier === 100 ? "grandes" : "seul"];
    if (activite === DROITE) return ["lire", "placer"].concat(palier > 20 ? ["entre"] : []);
    if (activite === AJOUTER || activite === ENLEVER) {
      // Enlever un nombre à deux chiffres en changeant de dizaine attend le CE1.
      const dela = (f) => (activite === ENLEVER && f === "deux" && classe < 2) || (activite === AJOUTER && f === (classe < 2 || palier < 100 ? "dixneuf" : "neuf"));
      return Object.keys(CALCULS[activite]).filter((f) => !dela(f) && calculs(activite, palier, f).length > 3).concat([activite === ENLEVER && classe < 2 ? "melange" : "tout"]);
    }
    if (activite === FLASH) return CLASSES[classe].flash.map((s) => `flash-${s}`);
    if (activite === DECOMPOSER) return PORTES[activite].filter((p) => p !== "trois" || classe > 0);
    return PORTES[activite].filter((p) => (p !== "lettres" || CLASSES[classe].lettres) && (!["claps", "autant"].includes(p) || CLASSES[classe][p]) && (!p.endsWith("-tete") || CLASSES[classe].tete));
  }

  function secondesFlash(porte) {
    return Number(String(porte).replace("flash-", ""));
  }

  // Les rangées du boulier pour montrer n : les rangées du haut se remplissent d'abord.
  function ranger(n, palier) {
    return Array.from({ length: Math.ceil(palier / 10) }, (_, r) => Math.max(0, Math.min(10, n - 10 * r)));
  }

  function somme(rangees) {
    return rangees.reduce((a, b) => a + b, 0);
  }

  function melanger(nombres, hasard = Math.random) {
    const paquet = [...nombres];
    for (let i = paquet.length - 1; i > 0; i -= 1) {
      const j = Math.floor(hasard() * (i + 1));
      [paquet[i], paquet[j]] = [paquet[j], paquet[i]];
    }
    return paquet;
  }

  // ---- Une série de questions, sans fin (le haut du paquet est la fin du tableau) ----

  const de = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  // La comptine : le pas, et jusqu'où elle va. Quatre nombres se suivent ; le dernier manque.
  const comptine = (porte, palier) => ({
    suite: { pas: 1, max: Math.max(30, palier) },
    rebours: { pas: -1, max: palier },
    deux: { pas: 2, max: Math.max(20, palier) },
    dizaines: { pas: 10, max: 100 },
  }[porte]);

  // Les nombres qu'une série fait tourner.
  function tirables(activite, palier, porte, classe = 0) {
    if (activite === PROBLEMES && porte === "tout") {
      // Autant de chaque sorte : les listes courtes sont répétées.
      const listes = portesProblemes(classe, palier).filter((p) => p !== "tout" && p !== "etapes").map((p) => tirables(PROBLEMES, palier, p).map((n) => MELE * HISTOIRES_MELEES.indexOf(p) + n));
      const longue = Math.max(...listes.map((l) => l.length));
      return listes.flatMap((l) => Array(Math.round(longue / l.length)).fill(l).flat());
    }
    if (activite === CONTINUER) return porte.startsWith("cinq") ? de(6, 10) : porte.startsWith("dizaines") ? de(11, palier).filter((n) => n % 10) : de(11, 20);
    if (activite === SUITE) {
      const { pas, max } = comptine(porte, palier);
      if (pas < 0) return de(1, Math.max(2, max - 3));
      return de(1 + 3 * pas, max).filter((n) => pas < 10 || n % 10 === 0);
    }
    if (activite === RANG) return porte === "bille" ? de(2, 20) : de(1, Math.min(10, palier));
    if (activite === TRACER) return de(0, 9);
    if (activite === DOUBLES) return palier <= 20 ? de(1, palier / 2) : [11, 12, 13, 14, 15, 20, 25, 30, 35, 40, 45, 50].filter((n) => 2 * n <= palier);
    // Au CP, les dizaines se coupent en deux (46, c'est 40 et 6) ; au CE1, toutes (70, c'est 60 et 10).
    if (activite === MOITIES) return de(palier > 20 ? 10 : 1, palier / 2).map((n) => 2 * n).filter((n) => palier <= 20 || porte === "grandes" || n % 20 < 10);
    if (activite === PROBLEMES && porte === "etapes") {
      const sortes = Object.values(calculsEnDeux(palier));
      return de(2, palier).filter((n) => sortes.filter((s) => s.has(n)).length > 1);
    }
    if (activite === PROBLEMES && porte === "partage") return de(1, Math.floor(palier / 2));
    if (activite === PROBLEMES && porte === "fois") return de(2, 5).flatMap((a) => de(2, 10).filter((b) => a * b <= palier).map((b) => 1000 * a + b));
    if (activite === PARITE) return de(1, Math.min(palier, 99));
    if (activite === PROBLEMES) return de(2, palier);
    if (activite === ENLEVER && (porte === "dix" || porte === "cinq")) {
      // « 14 − 10 » sort deux fois plus que « 14 − 4 », qui répond toujours 10. De même « 8 − 5 » et « 8 − 3 ».
      const liste = calculs(activite, palier, porte);
      return liste.concat(liste.filter((n) => n % 1000 === (porte === "dix" ? 10 : 5)));
    }
    if (activite === AJOUTER || activite === ENLEVER) return calculs(activite, palier, porte);
    if (activite === COLONNES) return additionsPosees(porte);
    if (activite === RETRAIT) return soustractionsPosees();
    if (activite === TABLES) {
      const tables = porte.startsWith("table-") ? [Number(porte.slice(6))] : de(2, 10);
      return tables.flatMap((t) => de(1, 10).map((n) => 1000 * n + t));
    }
    // Le tout, puis la partie qu'on voit : 8005, c'est 8, avec 5 déjà là.
    if (activite === DECOMPOSER) return porte === "rond" ? de(4, palier).flatMap((n) => de(1, n - 1).map((a) => 1000 * n + a)) : porte === "trois" ? de(5, 8) : de(5, palier);
    if (activite === COUVERTS && porte === "manque") return de(2, palier).flatMap((n) => de(1, n - 1).map((a) => 1000 * n + a));
    if (activite === MANUSCRIT) return de(1, palier); // une case par chiffre
    if (activite === DIZAINES) return de(11, palier);
    if (activite === RANGER || activite === SIGNES) return de(1, palier);
    if (activite === DROITE) return de(1, palier).filter((n) => (porte === "entre" ? n > 10 && n % 10 : n % 5));
    return de(1, palier);
  }

  // Le boulier se cache d'un geste pendant ces calculs-là : « avec », puis « sans », dans la même série.
  const SANS_BOULIER = [AJOUTER, ENLEVER, MOITIES, TABLES, COLONNES, RETRAIT];

  // Un paquet neuf : chaque nombre une fois. Au-delà de 10, les pièges trop rares reviennent plus souvent :
  // trois par dizaine de cartes. Sans piège, ou s'il y en a déjà assez, le paquet est simplement mélangé.
  function battre(nombres, pieges, hasard) {
    const parDix = REGLES.piegesSurDix;
    if (pieges.length === 0 || pieges.length * 10 >= nombres.length * parDix) return melanger(nombres, hasard);
    const autres = melanger(nombres.filter((n) => !pieges.includes(n)), hasard);
    const paquet = [];
    let durs = [];
    while (autres.length) {
      if (durs.length < parDix) durs = melanger(pieges, hasard).concat(durs);
      paquet.push(...melanger([...autres.splice(-(10 - parDix)), ...durs.splice(-parDix)], hasard));
    }
    return paquet;
  }

  // « avant » : la série jouée la dernière fois au même endroit. On continue son paquet au lieu d'en battre un neuf :
  // en rouvrant une activité, on ne retombe pas sur les nombres qu'on vient de voir.
  // « dabord » : les nombres par lesquels commencer (ceux d'une évaluation ratée).
  function nouvelleSerie(palier, hasard = Math.random, { activite = LIRE, porte = "", avant = null, pieges = [], dabord = [], classe = 0 } = {}) {
    const nombres = tirables(activite, palier, porte, classe);
    return questionSuivante({ palier, activite, porte, nombres, pieges, paquet: (avant ? avant.paquet : battre(nombres, pieges, hasard)).concat(dabord.filter((n) => nombres.includes(n) || (activite === PROBLEMES && porte === "etapes" && repriseEtapes(n, palier))).reverse()), tire: avant ? avant.tire : null, recents: avant ? avant.recents : [], rates: avant ? avant.rates : [], bonnes: 0, erreurs: 0 }, hasard);
  }

  // Doigts levés pour montrer n avec une main : les façons qu'on voit vraiment (0 : le pouce, 4 : l'auriculaire).
  const DOIGTS = [[], [[0], [1]], [[0, 1], [1, 2]], [[0, 1, 2], [1, 2, 3], [2, 3, 4]], [[1, 2, 3, 4], [0, 1, 2, 3]], [[0, 1, 2, 3, 4]]];
  // Les images changent à chaque question : la main gauche ou la droite, d'autres doigts, un dé tourné.
  // Au-delà de cinq, il faut les deux mains ; une fois sur deux, l'une des deux est pleine (8, c'est 5 et 3).
  function montrer(serie, hasard) {
    const { nombre, porte } = serie;
    const auHasard = (liste) => liste[Math.floor(hasard() * liste.length)];
    const plus = porte === "de" ? 6 : 5;
    const deux = nombre > plus || (porte === "doigts" && nombre > 1 && hasard() < 0.3);
    let a = nombre;
    if (deux) {
      const possibles = de(Math.max(1, nombre - plus), Math.min(plus, nombre - 1));
      a = porte === "doigts" && nombre > 5 && hasard() < 0.5 ? auHasard([5, nombre - 5]) : auHasard(possibles);
    }
    const parts = deux ? [a, nombre - a] : [a];
    const miroir = hasard() < 0.5;
    serie.parts = parts;
    // Deux mains : les pouces l'un vers l'autre, comme quand quelqu'un nous montre ses paumes.
    serie.images = parts.map((n, i) => (porte === "de" ? { points: n, tourne: hasard() < 0.5 } : { doigts: auHasard(DOIGTS[n]), miroir: deux ? i === 0 : miroir }));
  }

  // ---- Je décompose ----
  // Toutes les façons de couper n en k morceaux, au moins une bille par rangée. 5 et 3, ou 3 et 5 : la même façon.
  const facons = (n, k, max = n) => (k === 1 ? (n <= max ? [[n]] : [])
    : de(Math.ceil(n / k), Math.min(max, n - k + 1)).reverse().flatMap((a) => facons(n - a, k - 1, a).map((reste) => [a, ...reste])));
  const enFacons = ({ activite, porte }) => activite === DECOMPOSER && porte !== "rond";
  const rangeesDe = (serie) => (serie.porte === "trois" ? 3 : 2);
  const faconsDe = (serie) => facons(serie.nombre, rangeesDe(serie), Math.min(10, serie.nombre)); // dix billes par rangée, pas plus
  const memeFacon = (a, b) => [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
  const aTrouver = (serie) => faconsDe(serie).filter((f) => !serie.trouvees.some((t) => memeFacon(f, t)));
  // Une question par façon. Une rangée vide, ou une façon déjà trouvée : à refaire, sans compter d'erreur.
  function essayerFacon(serie, rangees) {
    if (estFinie(serie)) return serie.etat;
    const total = somme(rangees);
    if (total === serie.nombre) {
      if (rangees.includes(0)) return "vide";
      if (serie.trouvees.some((t) => memeFacon(t, rangees))) return "deja";
      serie.trouvees.push([...rangees]);
    }
    repondre(serie, total);
    if (serie.etat === "montre") serie.trouvees.push(aTrouver(serie)[0]);
    return serie.etat;
  }

  // ---- La table ----
  // Les assiettes changent de place à chaque question, et les cuillères sont en vrac dans le tiroir : il faut retenir
  // le nombre, pas copier le dessin. Des rangs de quatre assiettes au plus, espacées au hasard, qui ne se touchent jamais.
  const TABLE = { large: 120, place: 24, haut: 28, parRang: 4 };
  function dresser(serie, hasard) {
    const rangs = Array(serie.palier === 5 ? 2 : 3).fill(0);
    for (let i = 0; i < serie.nombre; i += 1) {
      const libres = de(0, rangs.length - 1).filter((r) => rangs[r] < TABLE.parRang);
      rangs[libres[Math.floor(hasard() * libres.length)]] += 1;
    }
    serie.assiettes = melanger(rangs.flatMap((n, y) => {
      const reste = TABLE.large - n * TABLE.place;
      return Array.from({ length: n }, () => hasard() * reste).sort((a, b) => a - b).map((x, i) => [Math.round(x + i * TABLE.place), y * TABLE.haut]);
    }), hasard);
    // Chaque cuillère du tiroir : son angle, puis son petit décalage, de -1 à 1.
    serie.vrac = Array.from({ length: serie.palier === 5 ? 8 : 12 }, () => [Math.round((hasard() - 0.5) * 44) + (hasard() < 0.5 ? 180 : 0), hasard() * 2 - 1, hasard() * 2 - 1]);
  }

  // À partir du nombre tiré : ce que le boulier montre, et la réponse attendue.
  function poser(serie, hasard) {
    const { activite, palier } = serie;
    serie.nombre = serie.tire;
    let porte = serie.porte.replace("-tete", "");
    if (activite === PROBLEMES && porte === "tout") {
      porte = HISTOIRES_MELEES[Math.floor(serie.tire / MELE)];
      serie.nombre = serie.tire % MELE;
    }
    const reprise = activite === PROBLEMES && porte === "etapes" ? repriseEtapes(serie.tire, palier) : null;
    if (reprise) serie.nombre = reprise.nombre;
    serie.facon = porte; // la façon de jouer de cette question-là : « tout mélangé » en change à chaque fois
    const { nombre } = serie;
    serie.montre = nombre;
    serie.attendu = nombre;
    if (enFacons(serie)) serie.trouvees ||= [];
    if (porte === "rond" || porte === "manque") {
      serie.nombre = Math.floor(nombre / 1000);
      serie.montre = nombre % 1000;
      serie.attendu = serie.nombre - serie.montre;
    }
    if (activite === COUVERTS) dresser(serie, hasard);
    if (activite === VOISIN && porte === "apres") serie.montre = nombre - 1;
    if (activite === VOISIN && porte === "avant") serie.attendu = nombre - 1;
    if (activite === CACHEES) serie.montre = palier - nombre;
    if (activite === CONTINUER) serie.montre = porte.startsWith("cinq") ? 5 : Math.floor((nombre - 1) / 10) * 10;
    if (activite === DOUBLES) serie.attendu = 2 * nombre;
    if (activite === SUITE) {
      const { pas } = comptine(porte, palier);
      serie.bande = [3, 2, 1].map((k) => nombre - k * pas);
    }
    if (activite === DIZAINES) {
      serie.unitesDabord = hasard() < 0.3; // « 4 unités et 3 dizaines » : on ne lit pas seulement les chiffres dans l'ordre
      // Jusqu'à 20, « combien de dizaines ? » se répond presque toujours 1 : on demande plus souvent les unités.
      if (porte === "nombre") serie.montre = 0;
      else {
        serie.cherche = hasard() < (palier === 20 ? 0.25 : 0.5) ? "dizaines" : "unites";
        serie.attendu = serie.cherche === "dizaines" ? Math.floor(nombre / 10) : nombre % 10;
      }
    }
    if (activite === SIGNES) {
      // Une fois sur six le même nombre, une fois sur trois les chiffres échangés (34 et 43), sinon au hasard.
      const x = hasard();
      const envers = Number([...String(nombre)].reverse().join(""));
      const autre = x < 0.17 ? nombre : x < 0.5 && nombre > 9 && envers > 9 && envers <= palier ? envers : 1 + Math.floor(hasard() * palier);
      serie.termes = [nombre, autre];
      serie.attendu = Math.sign(nombre - autre) + 1; // 0 : « < », 1 : « = », 2 : « > »
    }
    if (activite === RANGER) {
      // Au-delà de 10, trois fois sur dix, deux cartes faciles à confondre : 34 et 43, ou 34 et 35.
      const envers = 10 * u(nombre) + Math.floor(nombre / 10);
      const proche = palier > 20 && nombre < 100 && u(nombre) && envers !== nombre && envers <= palier && hasard() < 0.5 ? envers : nombre < palier ? nombre + 1 : nombre - 1;
      const piege = palier > 10 && hasard() < REGLES.piegesSurDix / 10 ? [proche] : [];
      const autres = piege.concat(melanger(de(1, palier).filter((n) => n !== nombre && !piege.includes(n)), hasard)).slice(0, 3);
      serie.cartes = melanger([nombre, ...autres], hasard);
      serie.ordre = [...serie.cartes].sort((a, b) => (porte === "croissant" ? a - b : b - a));
      serie.poses = 0;
      serie.attendu = serie.ordre[0];
    }
    if (activite === DROITE) {
      serie.debut = palier <= 10 ? 0 : Math.floor(nombre / 10) * 10;
      if (porte === "entre") serie.attendu = serie.debut;
    }
    if (activite === COLONNES) {
      serie.termes = termesPoses(porte, nombre);
      serie.attendu = sommeDe(serie.termes);
      serie.etape = porte === "aposer" ? "place" : "u"; // poser les nombres, puis les unités (« u »), puis les dizaines (« d »)
    }
    if (activite === RETRAIT) {
      serie.termes = [Math.floor(nombre / 1000), nombre % 1000];
      serie.attendu = serie.termes[0] - serie.termes[1];
      serie.etape = porte === "aposer" ? "place" : "u";
    }
    if (activite === MOITIES) serie.attendu = nombre / 2;
    if (activite === MONTRER) montrer(serie, hasard);
    if (activite === PARITE) serie.attendu = nombre % 2; // 0 : pair, 1 : impair
    if ([AJOUTER, ENLEVER, TABLES].includes(activite) || (activite === PROBLEMES && porte === "fois")) {
      const [a, b] = [Math.floor(nombre / 1000), nombre % 1000];
      serie.termes = [a, b];
      serie.montre = a;
      serie.attendu = activite === AJOUTER ? a + b : activite === ENLEVER ? a - b : a * b;
      // Des additions et des tables à trou : 34 + ? = 40, 3 × ? = 12.
      serie.trou = (activite === AJOUTER && porte === "suivante") || porte === "trou";
      serie.total = serie.attendu;
      if (serie.trou) serie.attendu = b;
    }
    if (activite === PROBLEMES) {
      serie.montre = 0;
      const [grandes, toutes] = HISTOIRES[porte];
      const taille = porte === "partage" ? 2 * nombre : nombre;
      // Jamais la même histoire deux fois de suite.
      const histoires = de(0, (taille > 20 && porte !== "fois" ? grandes : toutes) - 1)
        .filter((h) => `${porte} ${h}` !== serie.derniereHistoire && (porte !== "etapes" || (reprise ? ETAPES[h] === reprise.gestes : calculsEnDeux(palier)[ETAPES[h]].has(nombre))));
      serie.histoire = histoires[Math.floor(hasard() * histoires.length)];
      serie.derniereHistoire = `${porte} ${serie.histoire}`;
      serie.inverse = (porte === "deplus" || porte === "piste") && serie.histoire % 2 === 1;
      // La réponse 1 sortirait trop souvent : quand elle tombe, on retire une fois.
      const partie = () => 1 + Math.floor(hasard() * (nombre - 1));
      const reponse = (x) => (porte === "enleve" || (porte === "piste" && serie.inverse) ? nombre - x : x);
      let b = partie();
      if (reponse(b) === 1) b = partie();
      if (porte === "ajoute" || porte === "deplus") serie.termes = [nombre - b, b];
      if (porte === "piste") {
        serie.termes = serie.inverse ? [nombre, b] : [nombre - b, b];
        if (serie.inverse) serie.attendu = nombre - b;
      }
      if (porte === "enleve") { serie.termes = [nombre, b]; serie.attendu = nombre - b; }
      if (porte === "etapes") {
        serie.gestes = ETAPES[serie.histoire];
        const possibles = reprise ? [reprise.termes] : calculsEnDeux(palier)[serie.gestes].get(nombre);
        serie.termes = possibles[Math.floor(hasard() * possibles.length)];
        serie.milieu = faire(serie.termes[0], serie.gestes[0], serie.termes[1]);
      }
      if (porte === "partage") serie.termes = [2 * nombre, 2];
      if (porte === "cherche" || porte === "ecart") { serie.termes = [nombre - b, nombre]; serie.attendu = b; }
    }
    if (activite === COMPARER && porte === "autant") {
      // Trois bouliers : le bon, un autre à une bille près, et un troisième. Les canards sont en désordre : il faut compter.
      const pres = nombre === 1 ? 2 : nombre === palier || hasard() < 0.5 ? nombre - 1 : nombre + 1;
      const loin = de(Math.max(1, nombre - 3), Math.min(palier, nombre + 3)).filter((n) => n !== nombre && n !== pres);
      serie.paire = melanger([nombre, pres, loin[Math.floor(hasard() * loin.length)]], hasard);
      serie.places = melanger(de(0, 11), hasard).slice(0, nombre);
    } else if (activite === COMPARER) {
      // Plus d'une fois sur deux, deux nombres proches : ce sont eux qui apprennent à comparer.
      const proches = [nombre - 2, nombre - 1, nombre + 1, nombre + 2].filter((n) => n >= 1 && n <= palier);
      let autre;
      // Pas deux fois de suite les deux mêmes nombres : après 2 et 3, pas 3 et 2.
      do {
        autre = 1 + Math.floor(hasard() * (palier - 1));
        if (autre >= nombre) autre += 1;
        if (hasard() < 0.4) autre = proches[Math.floor(hasard() * proches.length)];
      } while (serie.paire && serie.paire.includes(nombre) && serie.paire.includes(autre));
      serie.paire = hasard() < 0.5 ? [nombre, autre] : [autre, nombre];
      serie.attendu = porte === "plus" ? Math.max(nombre, autre) : Math.min(nombre, autre);
    }
    serie.place = Math.floor(hasard() * 4); // où tombe la bonne réponse quand il y a quatre choix
    return serie;
  }

  // Le boulier au début de la question, puis quand la réponse est connue.
  function plateau(serie, fini = false) {
    const { activite, palier, nombre, montre, attendu } = serie;
    const grand = palier > 20;
    if (activite === COLONNES || activite === RETRAIT) return fini ? ranger(attendu, 100) : plateauPose(serie);
    if (activite === DOUBLES) return grand ? [...ranger(nombre, 50), ...ranger(nombre, 50)] : [nombre, nombre];
    // D'une façon à la suivante, les billes restent en place : une de moins ici, une de plus là.
    if (enFacons(serie)) return serie.trouvees.at(-1) ? [...serie.trouvees.at(-1)] : Array(rangeesDe(serie)).fill(0);
    if (activite === DECOMPOSER || activite === COUVERTS) return [];
    if (activite === CADRE) return ranger(fini ? nombre : 0, palier);
    if (activite === RANG && serie.porte === "bille") return [10, 10];
    if (activite === PARITE) return grand ? [] : [Math.ceil(nombre / 2), Math.floor(nombre / 2)]; // deux par deux
    if (activite === MOITIES) return !grand ? (fini ? [attendu, attendu] : ranger(nombre, 20)) : fini ? [...ranger(attendu, 50), ...ranger(attendu, 50)] : ranger(nombre, 100);
    // Une table se voit : tant de rangées de tant de billes.
    if (activite === TABLES) return Array.from({ length: 10 }, (_, r) => (r < serie.termes[0] ? serie.termes[1] : 0));
    if (activite === AJOUTER) {
      const [a, b] = serie.termes;
      if (fini) return ranger(serie.total, Math.max(20, palier));
      return !grand && !serie.trou && a <= 10 && b <= 10 ? [a, b] : ranger(a, Math.max(20, palier));
    }
    if (activite === PROBLEMES && serie.facon === "fois" && serie.termes[0] <= palier / 10) return fini ? Array.from({ length: Math.ceil(palier / 10) }, (_, r) => (r < serie.termes[0] ? serie.termes[1] : 0)) : ranger(0, palier);
    if (activite === DIZAINES) return ranger(fini ? nombre : montre, palier);
    // Les billes cachées restent où elles sont : c'est le rideau qui s'ouvre.
    const n = fini && activite !== CACHEES ? attendu : activite === CONSTRUIRE || activite === ECRIRE ? 0 : montre;
    return ranger(n, activite === CONTINUER && palier === 10 && !serie.porte.startsWith("cinq") ? 20 : palier);
  }

  // Une façon de faire, montrée après une erreur puis avec la réponse : 8 + 5 = 8 + 2 + 3. Vide quand il n'y a rien à couper.
  function chemin(serie) {
    const { activite, termes, nombre } = serie;
    if (activite === MOITIES && nombre > 20 && nombre % 20) return `${(nombre - (nombre % 20)) / 2} + ${(nombre % 20) / 2}`;
    if (serie.trou || (activite !== AJOUTER && activite !== ENLEVER)) return "";
    const [a, b] = termes;
    if (activite === AJOUTER) {
      if (b === 19 || b === 29) return `${a} + ${b + 1} − 1`;
      if (b === 9 || b === 8) return a + b > 10 ? `${a} + 10 − ${10 - b}` : "";
      if (serie.porte === "presque") return `${Math.min(a, b)} + ${Math.min(a, b)} + 1`;
      if (serie.porte === "cinq" && a > 5 && b > 5) return `5 + 5 + ${a - 5} + ${b - 5}`;
      if (b < 10 && u(a) + b > 10) return `${a} + ${10 - u(a)} + ${b - 10 + u(a)}`;
      return b > 10 && u(b) ? `${a} + ${b - u(b)} + ${u(b)}` : "";
    }
    if ((b === 9 || b === 8) && a > 10 && u(a) < b) return `${a} − 10 + ${10 - b}`;
    if (b < 10 && a > 10 && u(a) === 0) return `${a - 10} + 10 − ${b}`;
    if (b < 10 && u(a) && u(a) < b) return `${a} − ${u(a)} − ${b - u(a)}`;
    return b > 10 && u(b) ? `${a} − ${b - u(b)} − ${u(b)}` : "";
  }

  // Le calcul tel qu'on l'écrit, pour le détail des erreurs ; vide ailleurs.
  function ecriture({ activite, porte, termes, trou, total, nombre, montre, attendu }) {
    const signe = { [AJOUTER]: "+", [ENLEVER]: "−", [TABLES]: "×", [COLONNES]: "+", [RETRAIT]: "−" }[activite];
    if (signe) return trou ? `${termes[0]}${signe}?=${total}` : termes.join(signe);
    if (porte === "rond" || porte === "manque") return `${montre}+?=${nombre}`;
    if (activite === DOUBLES) return `${nombre}+${nombre}`;
    return activite === MOITIES ? `${nombre}÷2` : "";
  }

  function questionSuivante(serie, hasard = Math.random) {
    // Je décompose : on garde le nombre tant qu'il reste des façons à trouver.
    if (serie.trouvees?.length && aTrouver(serie).length) return poser(vierge(serie), hasard);
    if (serie.paquet.length <= REGLES.ecartApresErreur) serie.paquet = battre(serie.nombres, serie.pieges, hasard).concat(serie.paquet);
    // Jamais deux fois de suite le même nombre.
    // Quand il y a de quoi varier, un nombre attend aussi trois questions, sauf s'il a été raté.
    const { paquet, rates, recents } = serie;
    const [dernier, vus] = [nombreTire(serie.tire), recents.map(nombreTire)];
    const attend = (n) => nombreTire(n) === dernier || (serie.nombres.length > 8 && vus.includes(nombreTire(n)) && !rates.includes(n));
    let i = paquet.length - 1;
    while (i > 0 && attend(paquet[i])) i -= 1;
    if (attend(paquet[i])) i = Math.max(0, paquet.findLastIndex((n) => nombreTire(n) !== dernier));
    serie.tire = paquet.splice(i, 1)[0];
    serie.recents = [...recents, serie.tire].slice(-3);
    serie.rates = rates.filter((n) => n !== serie.tire);
    if (enFacons(serie)) serie.trouvees = [];
    return poser(vierge(serie), hasard);
  }
  // « poussees » : compté par l'écran pendant « Je construis » ; « miroir », pendant « J'écris » : 1, les unités à l'envers ; 2, les dizaines.
  const vierge = (serie) => Object.assign(serie, { aide: false, essais: 0, poussees: 0, miroir: 0, etat: "cherche" });

  // Une question toute prête, sur ce nombre-là.
  const question = (palier, activite, porte, k, hasard = Math.random) => poser({ palier, activite, porte, nombres: [], paquet: [], tire: k, recents: [], rates: [], bonnes: 0, erreurs: 0, aide: false, essais: 0, poussees: 0, etat: "cherche" }, hasard);

  // Un nombre raté, ou montré, revient deux questions plus tard.
  function revenir(serie) {
    if (serie.trouvees && serie.rates.includes(serie.tire)) return; // une seule fois par nombre, pas une par façon
    // Une petite série presque finie : on la complète d'abord, sinon il reviendrait tout de suite.
    if (serie.paquet.length < REGLES.ecartApresErreur) serie.paquet = battre(serie.nombres, serie.pieges || [], Math.random).concat(serie.paquet);
    const tire = serie.facon === "etapes" ? codeEtapes(serie.termes, serie.attendu) : serie.tire; // les mêmes nombres, pas seulement la même réponse
    serie.paquet.splice(Math.max(0, serie.paquet.length - REGLES.ecartApresErreur), 0, tire);
    serie.rates.push(tire);
  }

  // etat : « cherche » → « juste », ou « encore » → « juste » ou « montre ». Après l'aide : « refait », ou « encore ».
  const estFinie = (serie) => ["juste", "montre", "refait"].includes(serie.etat);
  function repondre(serie, valeur) {
    if (estFinie(serie)) return serie.etat;
    if (serie.aide) {
      serie.etat = valeur === serie.attendu ? "refait" : "encore";
      return serie.etat;
    }
    if (valeur === serie.attendu) {
      serie.bonnes += 1;
      serie.etat = "juste";
      return serie.etat;
    }
    serie.essais += 1;
    if (serie.essais === 1) {
      serie.erreurs += 1;
      revenir(serie);
    }
    serie.etat = serie.essais >= ([COMPARER, SIGNES, PARITE].includes(serie.activite) ? 1 : REGLES.essais) ? "montre" : "encore";
    return serie.etat;
  }

  // L'enfant ne sait pas : la réponse se montre, puis il la refait lui-même (« refaire »), sans que rien ne compte.
  // Le nombre revient deux questions plus tard, comme un nombre raté.
  function aider(serie) {
    if (estFinie(serie)) return serie.etat;
    if (serie.essais === 0 && !serie.aide) revenir(serie);
    if (serie.activite === RANGER) serie.poses = serie.ordre.length;
    serie.aide = true;
    serie.etat = "montre";
    return serie.etat;
  }
  function refaire(serie) {
    serie.etat = "cherche";
    if (serie.activite !== RANGER) return;
    serie.poses = 0;
    serie.attendu = serie.ordre[0];
  }

  // Le moins de poussées pour construire n : une par rangée, 13 c'est dix puis trois.
  const pousseesMini = (n) => Math.ceil(n / 10);

  // Ranger : on touche les cartes dans l'ordre. « suite » : c'est la bonne, il en reste.
  function toucherCarte(serie, valeur) {
    if (estFinie(serie)) return serie.etat;
    if (valeur === serie.attendu && serie.poses < serie.ordre.length - 2) {
      serie.poses += 1;
      serie.attendu = serie.ordre[serie.poses];
      serie.etat = "cherche";
      return "suite";
    }
    const etat = repondre(serie, valeur);
    // Il n'en reste plus qu'une : elle se pose seule.
    if (estFinie(serie)) serie.poses = serie.ordre.length;
    return etat;
  }

  // Le bravo arrive à 10, 20, 30… au moment où la bonne réponse tombe.
  function estBravo(serie) {
    return serie.etat === "juste" && serie.bonnes % REGLES.bravoTousLes === 0;
  }

  // Quatre réponses rangées : la bonne et trois voisines, dont une à un près. « place » (0 à 3) : combien sont
  // plus petites. Tirée à chaque question, sinon la bonne réponse serait presque toujours le deuxième bouton.
  function choixVoisins(n, palier, place) {
    const ecarts = [1, 10, 2, 3];
    const petits = ecarts.map((e) => n - e).filter((v) => v >= 0);
    const grands = ecarts.map((e) => n + e).filter((v) => v <= palier);
    const avant = Math.max(3 - grands.length, Math.min(place, petits.length));
    return [n, ...petits.slice(0, avant), ...grands.slice(0, 3 - avant)].sort((a, b) => a - b);
  }
  // Entre deux dizaines : quatre dizaines qui se suivent, la bonne à la place tirée, sans passer la dizaine qui ferme
  // le palier (60 quand on compte jusqu'à 59).
  function choixDizaines(d, palier, place) {
    const debut = Math.max(0, Math.min(10 * Math.ceil(palier / 10) - 30, d - 10 * place));
    return [0, 10, 20, 30].map((k) => debut + k);
  }

  // ---- La voix ----
  // La plus naturelle parmi celles de l'appareil. Apple range sous fr-FR et en-GB, souvent en tête, de vieilles voix
  // de synthèse (Eddy, Flo, Mamie…) : elles ne servent que s'il n'y a rien d'autre.
  const VOIX_ROBOT = /^(eddy|flo|grandma|grandpa|grand-m[eè]re|grand-p[eè]re|mamie|papi|papy|jacques|reed|rocko|sandy|shelley)(?![a-zà-ÿ])/i;
  const VOIX_DOUCE = /audrey|aur[eé]lie|marie|julie|hortense|denise|serena|kate|stephanie|martha|hazel|susan|sonia|libby/i;
  function meilleureVoix(voix, langue) {
    const note = (v) => (VOIX_ROBOT.test(v.name) || /eloquence/i.test(v.voiceURI || "") ? -100 : 0)
      + (/^(fr[-_]fr|en[-_]gb)/i.test(v.lang) ? 20 : 0)
      + (v.localService ? 10 : 0) // les voix en ligne sautent parfois des phrases
      + (/premium|enhanced|am[eé]lior[eé]e|natural/i.test(`${v.name} ${v.voiceURI}`) ? 5 : 0)
      + (VOIX_DOUCE.test(v.name) ? 3 : 0);
    return voix.filter((v) => v.lang.toLowerCase().startsWith(langue)).reduce((a, v) => (a && note(a) >= note(v) ? a : v), null);
  }

  // ---- Le geste sur le boulier ----
  // Toucher la bille i de la rangée r : quelles billes bougent, et combien il en reste à gauche.
  // « un » : une seule bille à la fois (Je compte) ; « dix » : une rangée entière à la fois.
  function geste(rangees, r, i, facon, palier) {
    const n = rangees[r];
    const versGauche = i >= n;
    if (!facon) return versGauche ? { de: n, a: i, reste: i + 1, versGauche } : { de: i, a: n - 1, reste: i, versGauche };
    const place = Math.min(10, palier - 10 * r);
    const parDix = facon === "dix" && place === 10;
    if (versGauche) {
      if (n >= place || (r > 0 && rangees[r - 1] < 10)) return null;
      return parDix ? { de: 0, a: 9, reste: 10, versGauche } : { de: n, a: n, reste: n + 1, versGauche };
    }
    if (r + 1 < rangees.length && rangees[r + 1] > 0) return null;
    return parDix ? { de: 0, a: 9, reste: 0, versGauche } : { de: n - 1, a: n - 1, reste: n - 1, versGauche };
  }

  // ---- Le journal : une ligne par question posée, sur l'appareil seulement ----
  // { t: instant, c: classe, a: activité, p: palier, m: porte, n: nombre attendu, e: réponses fausses, o: calcul écrit }
  // et, quand il y a lieu, g : poussées pour construire le nombre ; h : 1 si l'enfant a demandé l'aide ;
  // v : dans « J'écris », les chiffres faits à l'envers (1 : les unités ; 2 : les dizaines ; 3 : les deux), sans compter d'erreur.
  // Une question est réussie du premier coup quand « e » est vide et qu'il n'y a pas eu d'aide.
  const reussie = (l) => l.e.length === 0 && !l.h;

  function ligneDe(serie, contexte, instant, e) {
    const o = ecriture(serie);
    return { t: instant, ...contexte, p: serie.palier, n: serie.attendu, e, ...(o ? { o } : {}), ...(serie.miroir ? { v: serie.miroir } : {}) };
  }

  function noter(journal, serie, contexte, valeur, instant) {
    const ligne = (e) => ligneDe(serie, contexte, instant, e);
    if (serie.etat === "juste" && serie.essais === 0) journal.push({ ...ligne([]), ...(serie.poussees ? { g: Math.min(999, serie.poussees) } : {}) });
    else if (serie.etat !== "juste" && serie.essais === 1) journal.push(ligne([valeur]));
    else if (serie.etat !== "juste") journal[journal.length - 1].e.push(valeur);
    if (serie.miroir) journal.at(-1).v = serie.miroir;
    if (journal.length > REGLES.journalMax) journal.splice(0, journal.length - REGLES.journalMax);
    return journal;
  }

  // L'aide s'ajoute à la ligne de la question si l'enfant avait déjà essayé.
  function noterAide(journal, serie, contexte, instant) {
    if (serie.essais === 0) journal.push(ligneDe(serie, contexte, instant, []));
    journal.at(-1).h = 1;
    if (serie.miroir) journal.at(-1).v = serie.miroir;
    return journal;
  }

  // Compter jusqu'au bout du palier : une ligne, sans erreur possible.
  function noterCompte(journal, classe, palier, instant) {
    journal.push({ t: instant, c: classe, a: COMPTER, p: palier, m: "seul", n: palier, e: [] });
    return journal;
  }

  // Rangé court (des listes, l'instant en secondes) : une réponse tient en une quarantaine de caractères.
  function ecrireJournal(journal) {
    return JSON.stringify(journal.map(({ t, c, a, p, m, n, e, o = null, g = null, h = null, v = null }) => {
      const ligne = [Math.floor(t / 1000), c, a, p, m, n, e, o, g, h, v];
      while (ligne.at(-1) === null) ligne.pop();
      return ligne;
    }));
  }

  const PORTE = /^[a-z]+(-[\d.]+)?(-(tete|cache))?$/;
  const entier = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;

  function relireJournal(texte) {
    let lu = null;
    try { lu = JSON.parse(texte); } catch { return []; }
    if (!Array.isArray(lu)) return [];
    return lu.filter((l) => Array.isArray(l)).map(([t, c, a, p, m, n, e, o = null, g = null, h = null, v = null]) => ({ t: t * 1000, c, a, p, m, n, e, ...(o === null ? {} : { o }), ...(g === null ? {} : { g }), ...(h === null ? {} : { h }), ...(v === null ? {} : { v }) }))
      .filter((l) => Number.isFinite(l.t) && entier(l.c, 0, CLASSES.length - 1) && entier(l.a, COMPTER, COUVERTS)
        && entier(l.p, 1, 100) && entier(l.n, 0, 100) && typeof l.m === "string" && PORTE.test(l.m)
        && (l.o === undefined || /^[\d+−×÷=?]{3,12}$/.test(l.o))
        && (l.g === undefined || entier(l.g, 1, 999)) && (l.h === undefined || l.h === 1) && (l.v === undefined || entier(l.v, 1, 3))
        && Array.isArray(l.e) && l.e.every((x) => entier(x, 0, 999)))
      .slice(-REGLES.journalMax);
  }

  // Un nombre se juge sur ses quatre dernières questions, là où on le construit, le lit ou l'écrit :
  // « revoir » si la moitié ou plus étaient fausses au premier coup ; « connu » si au moins deux
  // questions, la dernière juste et une erreur au plus sur quatre ; sinon « encours ».
  function etatNombre(lignes) {
    const vues = lignes.slice(-4);
    if (vues.length === 0) return "";
    const fausses = vues.filter((l) => !reussie(l)).length;
    if (fausses * 2 >= vues.length) return "revoir";
    if (vues.length >= 2 && reussie(vues.at(-1)) && fausses * 4 <= vues.length) return "connu";
    return "encours";
  }

  function bilan(journal) {
    const activites = new Map();
    const nombres = new Map();
    const confusions = new Map();
    const poussees = { total: 0, mini: 0 }; // nombres construits, et combien avec le moins de poussées possible
    let justes = 0;
    let aidees = 0;
    const aides = new Map(); // nombre ou calcul → combien de fois avec l'aide
    let total = 0;
    for (const l of journal) {
      const k = [l.a, l.p, l.m].join("|");
      if (!activites.has(k)) activites.set(k, { a: l.a, p: l.p, m: l.m, total: 0, justes: 0, fausses: 0, aidees: 0 });
      const ligne = activites.get(k);
      ligne.total += 1;
      if (l.h) ligne.aidees += 1; else if (l.e.length) ligne.fausses += 1; else ligne.justes += 1;
      if (l.a === COMPTER) continue;
      total += 1;
      if (reussie(l)) justes += 1;
      if (l.h) {
        aidees += 1;
        const c = l.o || String(l.n);
        aides.set(c, (aides.get(c) || 0) + 1);
      }
      if (l.g && l.n > 1) { poussees.total += 1; if (l.g <= pousseesMini(l.n)) poussees.mini += 1; }
      if ([COMPARER, RANG, SIGNES, RANGER, PARITE].includes(l.a)) continue;
      if (l.a <= FLASH || l.a === MANUSCRIT) {
        if (!nombres.has(l.n)) nombres.set(l.n, []);
        nombres.get(l.n).push(l);
      }
      for (const reponse of l.e) {
        if (reponse === l.n) continue; // bon résultat, opération mal posée : pas une confusion de nombres
        const c = `${l.o || ""}|${l.n}|${reponse}`;
        if (!confusions.has(c)) confusions.set(c, { ...(l.o ? { o: l.o } : {}), n: l.n, reponse, fois: 0, activites: [] });
        const conf = confusions.get(c);
        conf.fois += 1;
        if (!conf.activites.includes(l.a)) conf.activites.push(l.a);
      }
    }
    return {
      total, justes, fausses: total - justes - aidees, aidees, poussees, aides: [...aides].sort((x, y) => y[1] - x[1]),
      activites: [...activites.values()].sort((x, y) => x.a - y.a || x.p - y.p || (x.m < y.m ? -1 : 1)),
      nombres: [...nombres].map(([n, lignes]) => ({ n, total: lignes.length, fausses: lignes.filter((l) => !reussie(l)).length, etat: etatNombre(lignes) })).sort((x, y) => x.n - y.n),
      confusions: [...confusions.values()].sort((x, y) => y.fois - x.fois || x.n - y.n || x.reponse - y.reponse),
    };
  }

  // Les réglages gardés sur l'appareil : la langue, la classe, le palier, la couleur des billes, et la voix
  // (true : lit d'elle-même ; false : au haut-parleur ; null : selon la classe), et le petit son de réussite.
  // Ce qui est relu peut être abîmé : on ne garde que ce qui a la bonne forme.
  function relire(texte) {
    const propre = { langue: null, classe: null, palier: null, bleu: false, voix: null, son: true };
    let lu = null;
    try { lu = JSON.parse(texte); } catch { return propre; }
    if (!lu || typeof lu !== "object") return propre;
    if (lu.langue === "fr" || lu.langue === "en") propre.langue = lu.langue;
    if (Number.isInteger(lu.classe) && CLASSES[lu.classe]) {
      propre.classe = lu.classe;
      propre.palier = CLASSES[lu.classe].paliers.includes(lu.palier) ? lu.palier : CLASSES[lu.classe].paliers[0];
    }
    propre.bleu = lu.bleu === true;
    propre.son = lu.son !== false;
    if (typeof lu.voix === "boolean") propre.voix = lu.voix;
    return propre;
  }

  const api = {
    REGLES, CLASSES, COMPTER, CONSTRUIRE, LIRE, ECRIRE, FLASH, VOISIN, COMPARER, CACHEES,
    CONTINUER, SUITE, RANG, PROBLEMES, TRACER, DOUBLES, DIZAINES, SIGNES, RANGER, DROITE, AJOUTER, ENLEVER, MOITIES, TABLES, PARITE, MANUSCRIT, MONTRER, COLONNES, RETRAIT, DECOMPOSER, COUVERTS, CADRE,
    MENUS, TABLE, facons, faconsDe, aTrouver, enFacons, essayerFacon, casse, plateauPose, valeurPosee, verifierColonne, meilleureVoix, groupes, activites, rang, plateau, chemin, ecriture, calculs, toucherCarte, SANS_BOULIER,
    enLettres, portes, secondesFlash, ranger, somme, melanger, nouvelleSerie, questionSuivante, repondre, estBravo,
    choixVoisins, choixDizaines, gestesEnDeux, codeEtapes, jugerPose, geste, aider, refaire, estFinie, pousseesMini, noter, noterAide, noterCompte, ecrireJournal, relireJournal, etatNombre, bilan, relire,
    tirables, question, reussie, entier, PORTE, HISTOIRES,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else global.MonBoulier = api;
})(typeof globalThis === "object" ? globalThis : this);
