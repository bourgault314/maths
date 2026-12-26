/*
 * Mon boulier en classe — la version à projeter, sans écran : les fiches du nombre du jour (d'après les cartes de Gwenaël),
 * les questions pour l'ardoise, et leur tirage. Les nombres viennent de core.js et les pièges d'evaluations.js.
 * Rien n'est noté ni gardé sur les élèves. Testé par tests/mon-boulier-classe.test.mjs.
 */
(function (global) {
  "use strict";

  const noeud = typeof module === "object" && module.exports;
  const M = noeud ? require("./core.js") : global.MonBoulier;
  const E = noeud ? require("./evaluations.js") : global.MonBoulierEvaluations;
  const u = (n) => n % 10;
  const de = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  // ---- Le nombre du jour ----
  const but = (n, palier) => (n < 10 || palier <= 10 ? (palier === 5 ? 5 : 10) : palier <= 20 ? 20 : palier === 59 ? 10 * Math.ceil(n / 10) : 100);
  const doubles = (palier) => M.tirables(M.DOUBLES, Math.max(10, palier), "billes");
  // Chaque case : son titre, et avec quels nombres elle va.
  const CASES = {
    construire: { titre: () => "Construis-le", va: () => true },
    lire: { titre: () => "Quel est ce nombre ?", va: () => true },
    autrement: { titre: () => "Construis-le d’une autre façon", va: ({ n, palier }) => palier <= 20 && n >= 3 && n <= 18 },
    ecrire: { titre: () => "Écris-le", va: () => true },
    cadre: { titre: ({ n }) => (n > 10 ? "Cadre à 20 cases" : "Cadre à 10 cases"), va: ({ palier }) => palier <= 20 },
    completer: { titre: ({ n, palier }) => `Complète à ${but(n, palier)}`, va: ({ n, palier }) => n < but(n, palier) },
    lettres: { titre: () => "Écris-le en lettres", va: ({ classe }) => classe > 0 },
    double: { titre: () => "Double-le", va: ({ n, palier, classe }) => (classe === 2 && palier > 20 ? n <= 50 : doubles(palier).includes(n)) },
    moitie: { titre: () => "Partage-le en deux parts égales", va: ({ n, palier, classe }) => classe > 0 && M.tirables(M.MOITIES, Math.max(10, palier), M.portes(classe, M.MOITIES, palier)[0]).includes(n) },
    partage: { titre: () => "Partie, partie, tout", va: ({ n }) => n >= 3 },
    barres: { titre: () => "Schéma en barres", va: ({ n, classe }) => classe > 0 && n >= 3 },
    famille: { titre: () => "Famille d’égalités", va: ({ n, classe }) => classe > 0 && n >= 3 },
    decomposer: { titre: () => "Décompose-le de plusieurs façons", va: ({ n, classe }) => classe > 0 && n > 10 },
    dizaines: { titre: () => "Dizaines et unités", va: ({ n, classe }) => classe > 0 && n > 10 },
    voisins: { titre: () => "Juste avant, juste après", va: ({ n, palier }) => n < palier },
    dixautour: { titre: () => "Dix de moins, dix de plus", va: ({ n, palier }) => palier > 20 && n >= 10 && n + 10 <= palier },
    ligne: { titre: ({ classe }) => (classe ? "Place-le sur la demi-droite" : "Place-le sur la bande"), va: ({ n, palier }) => palier > 20 || n <= 10 },
    parite: { titre: () => "Pair ou impair ?", va: ({ classe }) => classe === 2 },
    doigts: { titre: () => "Montre-le avec les doigts", va: ({ n }) => n <= 10 },
    des: { titre: () => "Dessine les points des dés", va: ({ n, palier }) => palier <= 20 && n <= 12 },
    canards: { titre: () => "Entoure autant de canards", va: ({ n, classe }) => classe === 0 && n <= 10 },
    dessin: { titre: () => "Dessine-le", va: () => true },
    suite: { titre: () => "Continue à compter", va: ({ n, palier }) => n + 3 <= Math.max(10, palier) },
    rebours: { titre: () => "Compte à l’envers", va: ({ n, classe }) => classe > 0 && n >= 4 },
    comparer: { titre: () => "Un plus petit, un plus grand", va: ({ n, classe, palier }) => classe > 0 && n < palier },
    encadrer: { titre: () => "Dizaine avant, dizaine après", va: ({ n, palier }) => palier > 20 && u(n) > 0 },
    probleme: { titre: () => "Invente un problème", va: ({ n, classe }) => classe > 0 && n >= 3 },
    savoir: { titre: ({ n }) => `Qu’est-ce que tu sais sur ${n} ?`, va: () => true },
  };
  // Les fiches toutes prêtes, ses cartes d'abord, puis d'autres : [nom, cases]. « Qu'est-ce que tu sais… » n'a que deux grandes cases.
  function fiches(classe, palier) {
    if (palier > 20) return [
      ["Dix de plus, dix de moins", ["construire", "completer", "dixautour", "double"]],
      ["Décomposer", ["construire", "decomposer", "ligne", "double"]],
      ["Dizaines et unités", ["construire", "lettres", "dizaines", "voisins"]],
      ["Nombre à deviner", ["lire", "lettres", "completer", "voisins"]],
      ["Compter, encadrer", ["construire", "suite", "rebours", "encadrer"]],
      ["Inventer un problème", ["construire", "probleme", "dessin", "decomposer"]],
      ["Tout ce qu’on sait", ["construire", "savoir"]],
    ];
    if (classe === 0) return [
      ["Montrer un nombre", ["construire", "autrement", "ecrire", "cadre"]],
      ["Compléter, doubler", ["construire", "completer", "ecrire", "double"]],
      ["Partager", ["construire", "partage", "voisins", "cadre"]],
      ["Nombre à deviner", ["lire", "ecrire", "completer", "voisins"]],
      ["Doigts et dés", ["construire", "doigts", "des", "ecrire"]],
      ["Avec les canards", ["construire", "canards", "dessin", "suite"]],
      ["Tout ce qu’on sait", ["construire", "savoir"]],
    ];
    return [
      ["Compléter, doubler", ["construire", "completer", "lettres", "double"]],
      ["Schéma en barres", ["construire", "lettres", "barres", "famille"]],
      ["Partie, partie, tout", ["construire", "lettres", "partage", "famille"]],
      ["Montrer un nombre", ["construire", "autrement", "ecrire", "cadre"]],
      ["Nombre à deviner", ["lire", "lettres", "completer", "voisins"]],
      ["Doigts et dés", ["construire", "doigts", "des", "lettres"]],
      ["Compter, comparer", ["construire", "suite", "rebours", "comparer"]],
      ["Inventer un problème", ["construire", "probleme", "barres", "famille"]],
      ["Tout ce qu’on sait", ["construire", "savoir"]],
    ];
  }
  const nombres = (palier) => de(palier > 20 ? 11 : palier === 20 ? 6 : 2, palier);
  const possibles = (contexte) => Object.keys(CASES).filter((g) => g !== "savoir" && CASES[g].va(contexte));
  // Une case qui ne va pas avec ce nombre laisse sa place à la première qui va : le tableau n'a jamais de trou.
  function casesPour(voulues, contexte) {
    const vont = possibles(contexte);
    const prises = voulues.filter((g) => g === "savoir" || vont.includes(g));
    return voulues.map((g) => {
      if (prises.includes(g)) return g;
      const autre = vont.find((x) => !prises.includes(x) && !["lire", "construire"].includes(x));
      prises.push(autre);
      return autre;
    });
  }
  // Sur une fiche vide, une case va si elle va avec au moins un nombre du niveau. Lire un nombre caché n'y a pas de sens.
  const possiblesSansNombre = ({ classe, palier }) => Object.keys(CASES).filter((g) => !["savoir", "lire"].includes(g) && nombres(palier).some((n) => CASES[g].va({ n, classe, palier })));
  // Des fiches nouvelles, une par nombre donné : le boulier, et trois autres cases. Chaque case sert avant qu'une autre
  // revienne ; les quatre vont ensemble avec ce nombre, même quand il ne sera pas imprimé (jamais « Double-le » avec
  // « Dizaines et unités » jusqu'à 20 : aucun nombre n'irait avec les deux).
  function fichesNouvelles({ classe, palier }, pour, hasard = Math.random) {
    const vues = new Set(fiches(classe, palier).map(([, cases]) => [...cases].sort().join()));
    const servies = {};
    return pour.map((n) => {
      const vont = possibles({ n, classe, palier }).filter((g) => !["construire", "lire"].includes(g));
      let cases = [];
      for (let essai = 0; essai < 20; essai += 1) {
        cases = ["construire", ...M.melanger(vont, hasard).sort((a, b) => (servies[a] || 0) - (servies[b] || 0) + (essai > 5 ? hasard() * 3 - 1.5 : 0)).slice(0, 3)];
        if (!vues.has([...cases].sort().join())) break;
      }
      vues.add([...cases].sort().join());
      for (const g of cases) servies[g] = (servies[g] || 0) + 1;
      return ["construire", ...M.melanger(cases.slice(1), hasard)];
    });
  }
  // Un nombre au hasard, avec lequel toutes les cases vont ; jamais le même deux fois de suite.
  function nombreAuHasard(voulues, { classe, palier }, dernier = 0, hasard = Math.random) {
    const autres = nombres(palier).filter((n) => n !== dernier);
    const bons = autres.filter((n) => voulues.every((g) => CASES[g].va({ n, classe, palier })));
    const liste = bons.length ? bons : autres;
    return liste[Math.floor(hasard() * liste.length)];
  }
  // Combien de nombres vont avec toutes ces cases : autant de fiches différentes.
  const combienVont = (voulues, { classe, palier }) => Math.max(1, nombres(palier).filter((n) => voulues.every((g) => CASES[g].va({ n, classe, palier }))).length);
  // Les façons de couper le nombre en deux, la plus parlante d'abord : 14, c'est 10 et 4, puis le reste. Deux parts égales
  // en dernier : la famille d'égalités n'y a que deux égalités.
  function coupes(n) {
    const toutes = n <= 20 ? de(1, Math.floor(n / 2)).map((b) => [n - b, b]) : [[n - u(n), u(n)], ...de(1, Math.floor(n / 10)).map((d) => [n - 10 * d, 10 * d])].filter(([a, b]) => a > 0 && b > 0);
    const note = ([a, b]) => ((a === 10 && b !== 10) || (n > 20 && u(a) === 0 && b < 10) ? 0 : a !== b && (a === 5 || b === 5) ? 1 : a === b ? 3 : 2);
    const vues = new Set();
    return toutes.sort((x, y) => note(x) - note(y)).filter(([a, b]) => { const cle = [a, b].sort().join(); return !vues.has(cle) && vues.add(cle); });
  }
  // Quelques écritures du nombre, pour lancer la discussion : ce ne sont pas les seules.
  function ecritures(n, palier = 100) {
    const [d, r] = [Math.floor(n / 10), u(n)];
    const liste = [
      r ? `${10 * d} + ${r}` : `${n - 10} + 10`,
      d > 1 && d < 7 ? Array(d).fill(10).concat(r || []).join(" + ") : "",
      n % 2 === 0 ? `${n / 2} + ${n / 2}` : `${(n - 1) / 2} + ${(n - 1) / 2} + 1`,
      r >= 5 && 10 * d + 10 <= palier ? `${10 * d + 10} − ${10 - r}` : r ? `${10 * d - 5} + ${5 + r}` : `${n - 5} + 5`,
      `${n - 1} + 1`,
    ];
    return [...new Set(liste.filter(Boolean))].slice(0, 4);
  }
  function savoirs({ n, classe, palier }) {
    const mot = (x) => M.enLettres(x, "fr");
    const [d, r] = [Math.floor(n / 10), u(n)];
    const voisins = n < palier;
    if (classe === 0) return [voisins ? `Il vient après ${n - 1} et avant ${n + 1}` : `Il vient juste après ${n - 1}`, n > 5 ? `C’est ${5} et ${n - 5}` : n > 1 ? `C’est ${n - 1} et 1` : "", voisins ? `Il manque ${but(n, palier) - n} pour faire ${but(n, palier)}` : n === 10 ? "On le montre avec tous les doigts des deux mains" : "On le montre avec tous les doigts d’une main", n % 2 ? "" : `C’est ${n / 2} et ${n / 2}`].filter(Boolean);
    return [`Il s’écrit « ${mot(n)} »`, n > 9 ? `${d} dizaine${d > 1 ? "s" : ""} et ${r} unité${r > 1 ? "s" : ""}` : `Il manque ${10 - n} pour faire 10`, voisins ? `Il est entre ${n - 1} et ${n + 1}` : `Il vient juste après ${n - 1}`,
      n % 2 ? (classe === 2 ? "Il est impair" : "") : classe === 2 ? `Il est pair : ${n / 2} + ${n / 2}` : `C’est ${n / 2} + ${n / 2}`, n > 10 && n < but(n, palier) ? `${n} + ${but(n, palier) - n} = ${but(n, palier)}` : ""].filter(Boolean);
  }

  // ---- Les questions pour l'ardoise ----
  // Seulement ce qui s'écrit, se montre avec les doigts ou se construit sur un vrai boulier : rien à toucher à l'écran pour répondre.
  const AJOUTS = { petits: "Jusqu’à 10", cinq: "Avec 5", dix: "Avec 10", passage: "Passer la dizaine", presque: "Presque doubles", neuf: "Ajouter 8 ou 9", dixneuf: "Ajouter 9, 19, 29", trou: "À trou", unites: "Des unités", dizaines: "Des dizaines", suivante: "Dizaine suivante", deux: "Deux grands nombres", tout: "Tout mélangé", melange: "Tout mélangé" };
  const PROBLEMES = { ajoute: "On ajoute", enleve: "On enlève", cherche: "Qu’est-ce qui a changé ?", deplus: "De plus, de moins", piste: "Avance, recule", partage: "On partage", fois: "Plusieurs fois", ecart: "Combien de plus ?", tout: "Tout mélangé", etapes: "En deux étapes" };
  const noms = (table) => (classe, palier, activite) => M.portes(classe, activite, palier).filter((p) => table[p]).map((p) => [p, table[p]]);
  const fixes = (...liste) => (classe, palier, activite) => liste.filter(([p]) => M.portes(classe, activite, palier).includes(p));
  // Les mêmes activités que l'appli de l'élève, sous les mêmes noms et dans le même ordre. « Je trouve le nombre » manque
  // exprès : à l'ardoise, trouver un nombre ou l'écrire, c'est la même chose ; il est dans « J'écris ».
  const QUESTIONS = [
    { id: "compter", nom: "Je compte", activite: M.COMPTER, facons: fixes(["seul", ""]) },
    { id: "mains", nom: "Doigts et dés", activite: M.MONTRER, facons: fixes(["doigts", "Les doigts"], ["de", "Les dés"]) },
    { id: "construire", nom: "Je construis", activite: M.CONSTRUIRE, facons: fixes(["chiffres", "En chiffres"], ["oreille", "J’écoute"], ["lettres", "En lettres"]) },
    { id: "continuer", nom: "Je continue", activite: M.CONTINUER, facons: noms({ cinq: "À partir de 5", dix: "À partir de 10", dizaines: "À partir des dizaines" }) },
    { id: "suite", nom: "La comptine", activite: M.SUITE, facons: noms({ suite: "Et après ?", rebours: "À l’envers", deux: "De deux en deux", dizaines: "De dix en dix" }) },
    { id: "file", nom: "Dans la file", activite: M.RANG, facons: fixes(["place", "Quelle est sa place ?"], ["gauche", "Montre le canard"]) },
    { id: "dizaines", nom: "Dizaines et unités", activite: M.DIZAINES, facons: fixes(["nombre", "Quel est ce nombre ?"], ["dedans", "Combien dedans ?"]) },
    { id: "billes", nom: "Je lis", activite: M.LIRE, facons: fixes(["chiffres", "En chiffres"], ["lettres", "En lettres"]) },
    { id: "tracer", nom: "Je trace", activite: M.TRACER, facons: fixes(["seul", ""]) },
    { id: "ecrire", nom: "J’écris", activite: M.MANUSCRIT, facons: fixes(["oreille", "J’écoute"], ["lettres", "En lettres"]) },
    { id: "flash", nom: "Flash", activite: M.FLASH, facons: (classe, palier) => M.portes(classe, M.FLASH, palier).map((p) => [p, `${String(M.secondesFlash(p)).replace(".", ",")} s`]) },
    { id: "voisin", nom: "Le voisin", activite: M.VOISIN, facons: fixes(["apres", "Juste après"], ["avant", "Juste avant"]) },
    { id: "comparer", nom: "Je compare", activite: M.COMPARER, facons: fixes(["plus", "Le plus"], ["moins", "Le moins"], ["autant", "Autant"]) },
    { id: "couverts", nom: "La table", activite: M.COUVERTS, facons: fixes(["assiettes", "Je vois les assiettes"], ["manque", "Combien en manque-t-il ?"]) },
    { id: "signes", nom: "Plus petit, plus grand", activite: M.SIGNES, facons: fixes(["seul", ""]) },
    { id: "ranger", nom: "Je range", activite: M.RANGER, facons: fixes(["croissant", "Du plus petit au plus grand"], ["decroissant", "Du plus grand au plus petit"]) },
    { id: "ligne", nom: "La ligne", activite: M.DROITE, facons: fixes(["lire", "Quel nombre ?"], ["placer", "Où est-il ?"], ["entre", "Entre deux dizaines"]) },
    { id: "cachees", nom: "Billes cachées", activite: M.CACHEES, facons: fixes(["billes", ""]) },
    { id: "decomposer", nom: "Je décompose", activite: M.DECOMPOSER, facons: fixes(["facons", "Sur deux rangées"], ["rond", "Le rond partagé"], ["trois", "Sur trois rangées"]) },
    { id: "doubles", nom: "Les doubles", activite: M.DOUBLES, facons: fixes(["billes", ""]) },
    { id: "moities", nom: "Les moitiés", activite: M.MOITIES, facons: (classe, palier) => M.portes(classe, M.MOITIES, palier).map((p) => [p, ""]) },
    { id: "parite", nom: "Pair ou impair", activite: M.PARITE, facons: fixes(["seul", ""]) },
    { id: "problemes", nom: "Petits problèmes", activite: M.PROBLEMES, facons: noms(PROBLEMES) },
    { id: "ajouter", nom: "J’ajoute", activite: M.AJOUTER, facons: noms(AJOUTS) },
    { id: "enlever", nom: "J’enlève", activite: M.ENLEVER, facons: noms({ ...AJOUTS, neuf: "Enlever 8 ou 9" }) },
    { id: "posee", nom: "Je pose l’addition", activite: M.COLONNES, facons: fixes(["aposer", "Deux nombres"], ["trois", "Trois nombres"]) },
    { id: "retrait", nom: "Je pose la soustraction", activite: M.RETRAIT, facons: fixes(["aposer", ""]) },
    { id: "tables", nom: "Les tables", activite: M.TABLES, facons: (classe, palier) => M.portes(classe, M.TABLES, palier).map((p) => [p, p === "toutes" ? "Toutes" : p === "trou" ? "À trou" : `× ${p.slice(6)}`]) },
  ];
  const menuDe = (q) => Object.keys(M.MENUS).find((m) => M.MENUS[m].includes(q.activite));
  const questionsPour = (classe, palier) => QUESTIONS.filter((q) => M.activites(palier, menuDe(q), classe).includes(q.activite)
    && !(q.id === "cachees" && palier === 5)); // cinq billes sur une tige n'existent pas en vrai
  // « Tout mélangé » d'abord proposé quand il existe.
  const faconDepart = (facons) => (facons.find(([p]) => p === "tout" || p === "melange" || p === "toutes") || facons[0])[0];

  // Ce que la classe borne plus bas que l'appli : on ne trace pas 8 jusqu'à 5, et on n'écrit pas 28 jusqu'à 10. La comptine
  // dite avec toute la classe va plus loin (« ecrite » : sur papier, ou parmi d'autres questions).
  const comptineEcrite = (palier, facon) => ({ suite: de(3, Math.max(10, palier)), deux: de(6, Math.max(10, palier)) }[facon]);
  const bornes = ({ activite, palier, facon, ecrite }) => (activite === M.TRACER && palier === 5 ? de(0, 5) : activite === M.SUITE && ecrite && palier <= 20 ? comptineEcrite(palier, facon) : null);

  function tirer({ classe, palier, id, facon, combien, ecrite = false, activite = QUESTIONS.find((q) => q.id === id).activite }, hasard = Math.random) {
    const permis = bornes({ activite, palier, facon, ecrite });
    if (permis) {
      const paquet = [];
      while (paquet.length < combien) { const suite = M.melanger(permis, hasard); if (suite[0] === paquet.at(-1)) suite.reverse(); paquet.push(...suite); }
      return paquet.slice(0, combien).map((n) => ({ ...M.question(palier, activite, facon, n, hasard), classe }));
    }
    const pieges = E.pieges(classe, palier, activite, facon) || [];
    const serie = M.nouvelleSerie(palier, hasard, { activite, porte: facon, pieges, classe });
    const total = activite === M.COMPTER ? 1 : combien; // compter ensemble : une seule fois, jusqu'au bout
    const liste = [JSON.parse(JSON.stringify(serie))];
    while (liste.length < total) liste.push(JSON.parse(JSON.stringify(M.questionSuivante(serie, hasard))));
    return liste.map(({ paquet, nombres: tous, pieges: durs, rates, recents, ...q }) => ({ ...q, classe }));
  }

  // « Un peu de tout », pour le début de l'heure : des questions rapides, d'activités toutes différentes tant qu'il en reste.
  // Rien à compter jusqu'au bout, à tracer, à écouter ni à regarder en un éclair.
  function tirerDeTout({ classe, palier, combien }, hasard = Math.random) {
    const liste = questionsPour(classe, palier).filter((q) => !["compter", "tracer", "flash"].includes(q.id)).map((q) => [q, q.facons(classe, palier, q.activite).filter(([p]) => p !== "oreille")]).filter(([, facons]) => facons.length);
    const choisies = [];
    while (choisies.length < combien) choisies.push(...M.melanger(liste, hasard));
    return choisies.slice(0, combien).map(([q, facons]) => tirer({ classe, palier, id: q.id, facon: facons[Math.floor(hasard() * facons.length)][0], combien: 1, ecrite: true }, hasard)[0]);
  }

  // ---- À imprimer ----
  // Combien de questions tiennent sur une feuille : des petites en deux colonnes de dix (s'il y a assez de nombres pour
  // ne pas répéter les mêmes trois fois), des histoires par cinq.
  const PETITES = ["signes", "ajouter", "enlever", "tables", "doubles", "moities", "parite"];
  const parFeuille = ({ id, activite }, { classe, palier, facon }) => (id === "problemes" ? 5 : PETITES.includes(id) && classe > 0 && M.tirables(activite, palier, facon).length >= 15 ? 20 : 10);
  // Tout s'imprime, sauf « Je compte », qui se fait ensemble sur le boulier. Au CP, on trace aussi les nombres de 11 à 20.
  const imprimables = (classe, palier) => QUESTIONS.filter((q) => q.id !== "compter" && (questionsPour(classe, palier).includes(q) || (q.id === "tracer" && classe === 1 && palier === 20)));
  // Des façons de jouer de l'appli qui n'ont leur place que sur papier : au tableau, le professeur les fait lui-même.
  const EN_PLUS = {
    construire: [[M.CONSTRUIRE, "claps", "Les claquements"]], ecrire: [[M.ECRIRE, "claps", "Les claquements"]],
    file: [[M.RANG, "droite", "Dans l’autre sens"], [M.RANG, "bille", "Jusqu’à la vingtième bille"]], couverts: [[M.COUVERTS, "chiffres", "En chiffres"]],
    posee: [[M.COLONNES, "posee", "Déjà posée"]], retrait: [[M.RETRAIT, "posee", "Déjà posée"]],
  };
  const enPlus = (classe, palier, q) => (EN_PLUS[q.id] || []).filter(([activite, porte]) => M.portes(classe, activite, palier).includes(porte));
  const faconsPapier = (classe, palier, q) => {
    const facons = q.facons(classe, palier, q.activite);
    const plus = enPlus(classe, palier, q).map(([, porte, nom]) => [porte, nom]);
    return [...facons.map(([porte, nom]) => [porte, plus.length && !nom ? "Je la pose" : nom]), ...plus];
  };
  // « Je trace » : une ligne par chiffre, dans l'ordre. Le reste vient du même tirage que les questions pour l'ardoise.
  function exercice(reglage, hasard = Math.random) {
    const q = QUESTIONS.find((x) => x.id === reglage.id);
    if (q.id === "tracer") return (reglage.palier === 20 ? de(11, 20) : reglage.palier === 5 ? de(0, 5) : M.tirables(M.TRACER, reglage.palier, "seul")).map((nombre) => ({ activite: M.TRACER, porte: "seul", nombre, attendu: nombre, palier: reglage.palier, classe: reglage.classe }));
    const [autre] = enPlus(reglage.classe, reglage.palier, q).find(([, porte]) => porte === reglage.facon) || [];
    // De deux en deux jusqu'à 10 : cinq questions existent, pas dix.
    const combien = q.id === "suite" && reglage.palier <= 10 && reglage.facon === "deux" ? 5 : parFeuille(q, reglage);
    return tirer({ ...reglage, combien, ecrite: true, activite: autre || q.activite }, hasard);
  }
  // Une feuille mélangée : plusieurs activités à la suite, quelques questions de chacune. Au départ, une activité par grande
  // case de l'appli ; de préférence une que l'élève fait seul, sans dictée.
  const DITES = ["oreille", "claps"];
  const faconSeule = (classe, palier, q) => faconDepart(faconsPapier(classe, palier, q).filter(([p]) => !DITES.includes(p)).concat(faconsPapier(classe, palier, q)));
  const EXERCICES = 6; // au plus, sur une feuille mélangée
  function melange(classe, palier, hasard = Math.random) {
    const liste = imprimables(classe, palier).filter((q) => q.id !== "flash" && !DITES.includes(faconSeule(classe, palier, q)));
    const choisies = Object.keys(M.MENUS).map((m) => liste.filter((q) => menuDe(q) === m)).filter((l) => l.length).map((l) => l[Math.floor(hasard() * l.length)]);
    while (choisies.length > 4) choisies.splice(Math.floor(hasard() * choisies.length), 1);
    for (const q of M.melanger(liste, hasard)) if (choisies.length < 4 && !choisies.includes(q)) choisies.push(q);
    return QUESTIONS.filter((q) => choisies.includes(q)).map((q) => ({ id: q.id, facon: faconSeule(classe, palier, q) }));
  }
  // Les questions d'un exercice de la feuille mélangée, en deux versions : B prend d'abord ce qui n'est pas dans A.
  // Ce qui se dit ou se montre est le même pour tous : les deux versions se font en même temps.
  function questionsMelees(reglage, combien, hasard = Math.random) {
    const cle = (s) => JSON.stringify([s.nombre, s.termes, s.montre, s.paire, s.cartes]);
    const tirees = [];
    for (let i = 0; i < 4 && tirees.length < 2 * combien; i += 1) for (const s of M.melanger(exercice(reglage, hasard), hasard)) if (!tirees.some((x) => cle(x) === cle(s))) tirees.push(s);
    const a = tirees.slice(0, combien);
    if (DITES.includes(reglage.facon) || reglage.id === "flash") return [a, a];
    const b = tirees.slice(combien, 2 * combien);
    let reste = M.melanger(a, hasard);
    if (!b.length && reste.every((s, i) => s === a[i])) reste = [...a.slice(1), ...a.slice(0, 1)]; // au moins un autre ordre
    return [a, [...b, ...reste].slice(0, a.length)];
  }
  // Les évaluations sont celles de l'appli : mêmes familles de questions, mêmes pièges, dix questions.
  const EVALUEES = { oreille: "J’écoute", chiffres: "En chiffres", lettres: "En lettres", claps: "Les claquements", suite: "Et après ?", rebours: "À l’envers", deux: "De deux en deux",
    "compare-autant": "Autant", compare: "Le plus, le moins", ligne: "Lire et placer", "ligne-entre": "Entre deux dizaines", problemes: "En une étape", "problemes-etapes": "En deux étapes", des: "Les dés", doigts: "Les doigts", tables: "Toutes" };
  const nomEvaluation = (e) => EVALUEES[e.id] || (e.id.startsWith("table-") ? `× ${e.id.slice(6)}` : EVALUEES[e.id.split("-")[1]] || "");
  // La comptine s'y arrête au palier de la feuille ; de deux en deux jusqu'à 10, il n'y a pas dix questions.
  const surFeuille = (e) => (e.id === "comptine-suite" && e.palier <= 20 ? { ...e, familles: (e.palier === 20 ? [[2, 4, 10], [5, 11, 16], [3, 17, 20]] : [[10, 4, 10]]).map(([combien, a, b]) => ({ combien, piege: false, nombre: (n) => n >= a && n <= b })) } : e);
  const evaluationsPour = (classe, palier, q) => E.pour(classe, palier, q.activite === M.MANUSCRIT ? M.ECRIRE : q.activite).filter((e) => !(e.id === "comptine-deux" && palier <= 10)).map(surFeuille).map((e) => ({ e, id: e.id, nom: nomEvaluation(e) }));
  // Deux voisins n'ont pas la même feuille : la version B évite les questions de la version A tant qu'il en reste d'autres.
  function versions(e, hasard = Math.random) {
    const nue = (s) => ({ ...s, classe: e.classe });
    const a = E.tirer(e, [], hasard);
    return [a.map(nue), E.tirer(e, a.map((s) => E.ligne(s, null)), hasard).map(nue)];
  }

  // Le calcul d'un problème, écrit comme on l'apprend dans la classe : pas de signe en grande section, pas de « × » au CP.
  // La réponse est entre crochets : dans « 25 + [24] = 49 », on cherchait 24.
  function calculDuProbleme({ facon, termes: t, attendu, inverse, gestes, classe }) {
    const rep = `[${attendu}]`;
    const egal = classe === 0 ? ", c’est " : " = ";
    const plus = (...x) => x.join(classe === 0 ? " et " : " + ");
    const signe = (g) => (g === "+" ? "+" : "−");
    if (facon === "etapes") return `${t[0]} ${signe(gestes[0])} ${t[1]} ${signe(gestes[1])} ${t[2]} = ${rep}`;
    if (facon === "fois") return (classe === 2 ? t.join(" × ") : plus(...Array(t[0]).fill(t[1]))) + egal + rep;
    if (facon === "partage") return plus(rep, rep) + egal + t[0];
    if (facon === "cherche" || facon === "ecart") return plus(t[0], rep) + egal + t[1];
    if (classe === 0 && facon === "piste" && inverse) return `${t[0]}, on recule de ${t[1]}, c’est ${rep}`;
    if (facon === "enleve" || (facon === "piste" && inverse)) return classe === 0 ? `${t[0]}, on enlève ${t[1]}, il reste ${rep}` : `${t[0]} − ${t[1]} = ${rep}`;
    return plus(...t) + egal + rep;
  }

  const consigneComptine = (facon) => ({ rebours: "Compte à l’envers. Quel nombre vient ensuite ?", deux: "Compte de deux en deux. Quel nombre vient ensuite ?", dizaines: "Compte de dix en dix. Quel nombre vient ensuite ?" }[facon] || "Continue à compter. Quel nombre vient ensuite ?");

  const api = { consigneComptine, combienVont, CASES, but, fiches, nombres, possibles, possiblesSansNombre, casesPour, fichesNouvelles, nombreAuHasard, coupes, ecritures, savoirs, QUESTIONS, menuDe, questionsPour, faconDepart, tirer, tirerDeTout, imprimables, faconsPapier, EXERCICES, faconSeule, melange, questionsMelees, exercice, evaluationsPour, versions, calculDuProbleme };
  if (noeud) module.exports = api;
  else global.MonBoulierClasse = api;
})(typeof globalThis === "object" ? globalThis : this);
