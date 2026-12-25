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
    journalMax: 40000, // plus d'un an à cent réponses par jour ; ensuite les plus anciennes sortent
  };

  // Une classe → ses paliers, et ses vitesses de flash (en secondes, de la plus lente à la plus rapide).
  // voix : l'appli lit d'elle-même les consignes tant que l'enfant n'a pas appris à lire (GS, CP).
  const CLASSES = [
    { id: "gs", paliers: [5, 10], flash: [5, 3], lettres: false, tete: false, voix: true },
    { id: "cp", paliers: [10, 20, 59, 100], flash: [4, 2, 1], lettres: true, tete: true, voix: true },
    { id: "ce", paliers: [20, 100], flash: [2, 1, 0.5], lettres: true, tete: true, voix: false },
  ];

  const COMPTER = 0, CONSTRUIRE = 1, LIRE = 2, ECRIRE = 3, FLASH = 4, VOISIN = 5, COMPARER = 6, CACHEES = 7;
  // « -tete » : la même question sans voir les billes, une fois qu'on a su la faire avec.
  const PORTES = {
    [COMPTER]: ["seul"],
    [CONSTRUIRE]: ["oreille", "chiffres", "lettres"],
    [LIRE]: ["chiffres", "lettres"],
    [ECRIRE]: ["oreille", "lettres"],
    [VOISIN]: ["apres", "avant", "apres-tete", "avant-tete"],
    [COMPARER]: ["plus", "moins", "plus-tete", "moins-tete"],
    [CACHEES]: ["billes", "billes-tete"],
  };

  // Comparer demande deux bouliers à l'écran : jusqu'à 20. Les billes cachées complètent à 5, 10, 20 ou 100.
  function activites(palier) {
    return [COMPTER, CONSTRUIRE, LIRE, ECRIRE, FLASH, VOISIN]
      .concat(palier <= 20 ? [COMPARER] : [], palier === 59 ? [] : [CACHEES]);
  }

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

  function portes(classe, activite) {
    if (activite === FLASH) return CLASSES[classe].flash.map((s) => `flash-${s}`);
    return PORTES[activite].filter((p) => (p !== "lettres" || CLASSES[classe].lettres) && (!p.endsWith("-tete") || CLASSES[classe].tete));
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

  function melanger(palier, hasard = Math.random) {
    const paquet = Array.from({ length: palier }, (_, i) => i + 1);
    for (let i = paquet.length - 1; i > 0; i -= 1) {
      const j = Math.floor(hasard() * (i + 1));
      [paquet[i], paquet[j]] = [paquet[j], paquet[i]];
    }
    return paquet;
  }

  // ---- Une série de questions, sans fin (le haut du paquet est la fin du tableau) ----

  function nouvelleSerie(palier, hasard = Math.random, { activite = LIRE, porte = "" } = {}) {
    return questionSuivante({ palier, activite, porte, paquet: melanger(palier, hasard), nombre: 0, bonnes: 0, erreurs: 0 }, hasard);
  }

  // À partir du nombre tiré : ce que le boulier montre, et la réponse attendue.
  function poser(serie, hasard) {
    const { activite, palier, nombre } = serie;
    const porte = serie.porte.replace("-tete", "");
    serie.montre = nombre;
    serie.attendu = nombre;
    if (activite === VOISIN && porte === "apres") serie.montre = nombre - 1;
    if (activite === VOISIN && porte === "avant") serie.attendu = nombre - 1;
    if (activite === CACHEES) serie.montre = palier - nombre;
    if (activite === COMPARER) {
      let autre = 1 + Math.floor(hasard() * (palier - 1));
      if (autre >= nombre) autre += 1;
      serie.paire = hasard() < 0.5 ? [nombre, autre] : [autre, nombre];
      serie.attendu = porte === "plus" ? Math.max(nombre, autre) : Math.min(nombre, autre);
    }
    return serie;
  }

  function questionSuivante(serie, hasard = Math.random) {
    if (serie.paquet.length <= REGLES.ecartApresErreur) serie.paquet = melanger(serie.palier, hasard).concat(serie.paquet);
    // Jamais deux fois de suite le même nombre.
    let i = serie.paquet.length - 1;
    while (i > 0 && serie.paquet[i] === serie.nombre) i -= 1;
    serie.nombre = serie.paquet.splice(i, 1)[0];
    serie.essais = 0;
    serie.etat = "cherche";
    return poser(serie, hasard);
  }

  // etat : « cherche » → « juste », ou « encore » → « juste » ou « montre ».
  function repondre(serie, valeur) {
    if (serie.etat === "juste" || serie.etat === "montre") return serie.etat;
    if (valeur === serie.attendu) {
      serie.bonnes += 1;
      serie.etat = "juste";
      return serie.etat;
    }
    serie.essais += 1;
    if (serie.essais === 1) {
      serie.erreurs += 1;
      serie.paquet.splice(Math.max(0, serie.paquet.length - REGLES.ecartApresErreur), 0, serie.nombre);
    }
    serie.etat = serie.essais >= (serie.activite === COMPARER ? 1 : REGLES.essais) ? "montre" : "encore";
    return serie.etat;
  }

  // Le bravo arrive à 10, 20, 30… au moment où la bonne réponse tombe.
  function estBravo(serie) {
    return serie.etat === "juste" && serie.bonnes % REGLES.bravoTousLes === 0;
  }

  // Quatre réponses en lettres : la bonne et trois voisines, rangées.
  function choixEnLettres(n, palier) {
    const choix = [n];
    for (const ecart of [1, -1, 10, -10, 2, -2, 3, -3, 4]) {
      const v = n + ecart;
      if (choix.length < 4 && v >= 0 && v <= palier) choix.push(v);
    }
    return choix.sort((a, b) => a - b);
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
  // { t: instant, c: classe, a: activité, p: palier, m: porte, n: nombre attendu, e: réponses fausses }
  // Une question est réussie du premier coup quand « e » est vide.

  function noter(journal, serie, contexte, valeur, instant) {
    if (serie.etat === "juste" && serie.essais === 0) journal.push({ t: instant, ...contexte, p: serie.palier, n: serie.attendu, e: [] });
    else if (serie.etat !== "juste" && serie.essais === 1) journal.push({ t: instant, ...contexte, p: serie.palier, n: serie.attendu, e: [valeur] });
    else if (serie.etat !== "juste") journal[journal.length - 1].e.push(valeur);
    if (journal.length > REGLES.journalMax) journal.splice(0, journal.length - REGLES.journalMax);
    return journal;
  }

  // Compter jusqu'au bout du palier : une ligne, sans erreur possible.
  function noterCompte(journal, classe, palier, instant) {
    journal.push({ t: instant, c: classe, a: COMPTER, p: palier, m: "seul", n: palier, e: [] });
    return journal;
  }

  // Rangé court (des listes, l'instant en secondes) : une réponse tient en une quarantaine de caractères.
  function ecrireJournal(journal) {
    return JSON.stringify(journal.map(({ t, c, a, p, m, n, e }) => [Math.floor(t / 1000), c, a, p, m, n, e]));
  }

  const entier = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;

  function relireJournal(texte) {
    let lu = null;
    try { lu = JSON.parse(texte); } catch { return []; }
    if (!Array.isArray(lu)) return [];
    return lu.filter((l) => Array.isArray(l)).map(([t, c, a, p, m, n, e]) => ({ t: t * 1000, c, a, p, m, n, e }))
      .filter((l) => Number.isFinite(l.t) && entier(l.c, 0, CLASSES.length - 1) && entier(l.a, COMPTER, CACHEES)
        && entier(l.p, 1, 100) && entier(l.n, 0, 100) && typeof l.m === "string" && /^[a-z]+(-([\d.]+|tete))?$/.test(l.m)
        && Array.isArray(l.e) && l.e.every((x) => entier(x, 0, 999)))
      .slice(-REGLES.journalMax);
  }

  // Un nombre se juge sur ses quatre dernières questions, là où on le construit, le lit ou l'écrit :
  // « revoir » si la moitié ou plus étaient fausses au premier coup ; « connu » si au moins deux
  // questions, la dernière juste et une erreur au plus sur quatre ; sinon « encours ».
  function etatNombre(lignes) {
    const vues = lignes.slice(-4);
    if (vues.length === 0) return "";
    const fausses = vues.filter((l) => l.e.length > 0).length;
    if (fausses * 2 >= vues.length) return "revoir";
    if (vues.length >= 2 && vues.at(-1).e.length === 0 && fausses * 4 <= vues.length) return "connu";
    return "encours";
  }

  function bilan(journal) {
    const activites = new Map();
    const nombres = new Map();
    const confusions = new Map();
    let justes = 0;
    let total = 0;
    for (const l of journal) {
      const k = [l.a, l.p, l.m].join("|");
      if (!activites.has(k)) activites.set(k, { a: l.a, p: l.p, m: l.m, total: 0, justes: 0, fausses: 0 });
      const ligne = activites.get(k);
      ligne.total += 1;
      if (l.e.length) ligne.fausses += 1; else ligne.justes += 1;
      if (l.a === COMPTER) continue;
      total += 1;
      if (l.e.length === 0) justes += 1;
      if (l.a === COMPARER) continue;
      if (l.a <= FLASH) {
        if (!nombres.has(l.n)) nombres.set(l.n, []);
        nombres.get(l.n).push(l);
      }
      for (const reponse of l.e) {
        const c = `${l.n}|${reponse}`;
        if (!confusions.has(c)) confusions.set(c, { n: l.n, reponse, fois: 0, activites: [] });
        const conf = confusions.get(c);
        conf.fois += 1;
        if (!conf.activites.includes(l.a)) conf.activites.push(l.a);
      }
    }
    return {
      total, justes, fausses: total - justes,
      activites: [...activites.values()].sort((x, y) => x.a - y.a || x.p - y.p || (x.m < y.m ? -1 : 1)),
      nombres: [...nombres].map(([n, lignes]) => ({ n, total: lignes.length, fausses: lignes.filter((l) => l.e.length).length, etat: etatNombre(lignes) })).sort((x, y) => x.n - y.n),
      confusions: [...confusions.values()].sort((x, y) => y.fois - x.fois || x.n - y.n || x.reponse - y.reponse),
    };
  }

  // Les réglages gardés sur l'appareil : la langue, la classe, le palier, la couleur des billes, et la voix
  // (true : lit d'elle-même ; false : au haut-parleur ; null : selon la classe).
  // Ce qui est relu peut être abîmé : on ne garde que ce qui a la bonne forme.
  function relire(texte) {
    const propre = { langue: null, classe: null, palier: null, bleu: false, voix: null };
    let lu = null;
    try { lu = JSON.parse(texte); } catch { return propre; }
    if (!lu || typeof lu !== "object") return propre;
    if (lu.langue === "fr" || lu.langue === "en") propre.langue = lu.langue;
    if (Number.isInteger(lu.classe) && CLASSES[lu.classe]) {
      propre.classe = lu.classe;
      propre.palier = CLASSES[lu.classe].paliers.includes(lu.palier) ? lu.palier : CLASSES[lu.classe].paliers[0];
    }
    propre.bleu = lu.bleu === true;
    if (typeof lu.voix === "boolean") propre.voix = lu.voix;
    return propre;
  }

  const api = {
    REGLES, CLASSES, COMPTER, CONSTRUIRE, LIRE, ECRIRE, FLASH, VOISIN, COMPARER, CACHEES, activites,
    enLettres, portes, secondesFlash, ranger, somme, melanger, nouvelleSerie, questionSuivante, repondre, estBravo,
    choixEnLettres, geste, noter, noterCompte, ecrireJournal, relireJournal, etatNombre, bilan, relire,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else global.MonBoulier = api;
})(typeof globalThis === "object" ? globalThis : this);
