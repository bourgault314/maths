/*
 * Mon boulier — « Le nombre du jour », sans écran, d'après les cartes de Gwenaël : un nombre au centre,
 * quatre petites questions autour. Une seule carte par jour. Elle apparaît quand l'enfant a réussi, en évaluation,
 * de quoi remplir ses quatre cases, et ne demande que ce qui est réussi : elle sert à réviser. Chaque compétence a sa
 * boîte, invisible : réussie, elle revient après 3 jours, une semaine, un mois ; ratée, le lendemain ; ratée encore,
 * l'activité repasse en bleu dans son menu. Une évaluation réussie n'est jamais retirée. Testé par tests/mon-boulier.test.mjs.
 */
(function (global) {
  "use strict";

  const M = typeof module === "object" && module.exports ? require("./core.js") : global.MonBoulier;
  const E = typeof module === "object" && module.exports ? require("./evaluations.js") : global.MonBoulierEvaluations;
  const { CONSTRUIRE, LIRE, VOISIN, CACHEES, TRACER, DOUBLES, DIZAINES, DROITE, AJOUTER, ENLEVER, MOITIES, MANUSCRIT, DECOMPOSER, CADRE, COMPARER, SIGNES, SUITE, PARITE, PROBLEMES, ECRIRE, FLASH, MONTRER, COLONNES, RETRAIT, TABLES } = M;

  // Le plus petit nombre du jour à chaque palier : jusqu'à 100, on ne demande pas ce qu'on sait de 3.
  const DEBUTS = { 5: 2, 10: 4, 20: 6, 59: 11, 100: 11 };
  const nombres = (palier) => Array.from({ length: palier - DEBUTS[palier] + 1 }, (_, i) => DEBUTS[palier] + i);

  // Les nombres de chaque activité, gardés : le tirage les relit souvent.
  const listes = new Map();
  const gardee = (cle, faire) => { if (!listes.has(cle)) listes.set(cle, faire()); return listes.get(cle); };
  const existe = (activite, palier, porte, k, classe = 0) => gardee([activite, palier, porte, classe].join(), () => new Set(M.tirables(activite, palier, porte, classe))).has(k);
  // Les calculs rangés par ce qu'on y cherche : ceux qui partent de n, ou ceux qui font n.
  const calculsDe = (activite, palier, porte, quoi, n) => gardee([activite, palier, porte, quoi].join(), () => {
    const range = new Map();
    for (const k of M.tirables(activite, palier, porte)) {
      const s = quoi === "depart" ? Math.floor(k / 1000) : M.question(palier, activite, porte, k).attendu;
      if (!range.has(s)) range.set(s, []);
      range.get(s).push(k);
    }
    return range;
  }).get(n) || [];
  const auSort = (liste, hasard) => liste[Math.floor(hasard() * liste.length)];
  // Le nombre du jour, plus ou moins un petit nombre ; au-delà de 10, en changeant de dizaine.
  function calcul(activite, { n, palier, hasard }) {
    const porte = palier === 10 ? "petits" : "passage";
    const liste = calculsDe(activite, palier, porte, "depart", n);
    return liste.length > 0 && [[activite, porte, palier, auSort(liste, hasard)]];
  }
  // Une opération dont le résultat est le nombre du jour.
  function quiFait(activite, porte, { n, palier, hasard }) {
    const liste = calculsDe(activite, palier, porte, "resultat", n);
    return liste.length > 0 && [[activite, porte, palier, auSort(liste, hasard)]];
  }
  // Chaque case de la carte → ses questions [activité, façon, palier, nombre tiré, en plus], ou rien si elle ne va pas avec ce nombre.
  const CASES = {
    construire: ({ n, palier }) => [[CONSTRUIRE, "chiffres", palier, n]],
    // Celles-ci cachent le nombre : c'est leur réponse.
    lire: ({ n, palier }) => [[LIRE, "chiffres", palier, n]],
    flash: ({ n, palier, classe }) => [[FLASH, M.portes(classe, FLASH, palier)[1], palier, n]],
    claps: ({ n, palier }) => [[ECRIRE, "claps", palier, n]],
    doigts: ({ n, palier }) => [[MONTRER, "doigts", palier, n]],
    des: ({ n, palier }) => [[MONTRER, "de", palier, n]],
    etapes: ({ n, palier }) => existe(PROBLEMES, palier, "etapes", n) && [[PROBLEMES, "etapes", palier, n]],
    posee: (c) => quiFait(COLONNES, "aposer", c),
    retrait: (c) => quiFait(RETRAIT, "aposer", c),
    table: (c) => quiFait(TABLES, "toutes", c),
    // Les billes partent de la façon habituelle, une rangée puis l'autre : elle ne compte donc pas.
    autrement: ({ n, palier }) => palier <= 20 && n >= 3 && n <= 18 && [[DECOMPOSER, "facons", n > 10 ? 20 : 10, n, { trouvees: [M.ranger(n, 20)] }]],
    ecrire: ({ n, palier, classe }) => [classe === 0 && n < 10 ? [TRACER, "seul", palier, n] : [MANUSCRIT, "oreille", palier, n]],
    cadre: ({ n, palier }) => palier <= 20 && [[CADRE, "seul", n > 10 ? 20 : 10, n]],
    completer: ({ n, palier }) => {
      const but = palier === 5 ? 5 : n <= 10 ? 10 : palier === 20 ? 20 : palier === 100 ? 100 : 0;
      if (but) return n < but && [[CACHEES, "billes", but, but - n]];
      return n % 10 > 0 && existe(AJOUTER, palier, "suivante", 1000 * n + 10 - (n % 10)) && [[AJOUTER, "suivante", palier, 1000 * n + 10 - (n % 10)]];
    },
    voisins: ({ n, palier }) => n < palier && [[VOISIN, "avant", palier, n], [VOISIN, "apres", palier, n + 1]],
    double: ({ n, palier }) => palier > 5 && existe(DOUBLES, palier, "billes", n) && [[DOUBLES, "billes", palier, n]],
    moitie: ({ n, palier, classe }) => {
      const [porte] = M.portes(classe, MOITIES, palier);
      return existe(MOITIES, palier, porte, n) && [[MOITIES, porte, palier, n]];
    },
    partage: ({ n, hasard }) => n >= 5 && n <= 10 && [[DECOMPOSER, "rond", 10, 1000 * n + 1 + Math.floor(hasard() * (n - 1))]],
    dizaines: ({ n, palier }) => n > 10 && [["dizaines", Math.floor(n / 10)], ["unites", n % 10]].map(([cherche, attendu]) => [DIZAINES, "dedans", palier, n, { cherche, attendu }]),
    lettres: ({ n, palier }) => [[LIRE, "lettres", palier, n]],
    ligne: ({ n, palier }) => existe(DROITE, palier, "placer", n) && [[DROITE, "placer", palier, n]],
    // Un autre nombre, tiré au hasard ; une fois lus et comparés sans boulier, avec le signe.
    comparer: ({ n, palier, classe }) => (classe === 0 ? [[COMPARER, "plus", palier, n]] : [[SIGNES, "seul", palier, n]]),
    suite: ({ n, palier }) => existe(SUITE, palier, "suite", n + 3) && [[SUITE, "suite", palier, n + 3]],
    parite: ({ n, palier, classe }) => existe(PARITE, palier, "seul", n, classe) && [[PARITE, "seul", palier, n]],
    // L'histoire part du nombre du jour : s'il était la réponse, il n'y aurait rien à chercher.
    probleme: ({ n, palier }) => [[PROBLEMES, "enleve", palier, n]],
    plus: (c) => calcul(AJOUTER, c),
    moins: (c) => calcul(ENLEVER, c),
    dixautour: ({ n, palier }) => existe(ENLEVER, palier, "dizaines", 1000 * n + 10) && existe(AJOUTER, palier, "dizaines", 1000 * n + 10)
      && [[ENLEVER, "dizaines", palier, 1000 * n + 10], [AJOUTER, "dizaines", palier, 1000 * n + 10]],
  };
  // La première case : construire le nombre donné, ou le découvrir.
  const premieresPour = (classe, palier) => ["construire", "lire", "flash", ...(palier <= 10 ? ["doigts", "des"] : []), ...(classe === 0 ? ["claps"] : ["etapes"]),
    ...(classe && palier === 100 ? ["posee"] : []), ...(classe === 2 && palier === 100 ? ["retrait", "table"] : [])];
  const casesPour = (classe, palier) => ["completer", "double", "voisins", "suite", "comparer", "probleme",
    ...(classe === 0 ? ["autrement", "ecrire", "cadre", "partage"] : ["lettres", "moitie", "plus", "moins"]),
    ...(classe && palier <= 20 ? ["cadre"] : []), ...(classe === 1 && palier <= 20 ? ["partage", "autrement"] : []),
    ...(classe && palier >= 20 ? ["dizaines"] : []), ...(palier > 20 ? ["dixautour", "ligne"] : []), ...(classe === 2 ? ["parite"] : [])];

  function possibles(classe, palier, n, hasard = Math.random) {
    return [...premieresPour(classe, palier), ...casesPour(classe, palier)].map((genre) => ({ genre, questions: CASES[genre]({ n, palier, classe, hasard }) })).filter((c) => c.questions);
  }

  // Ce qu'il faut avoir réussi pour chaque case : [évaluation, palier]. Le cadre va avec « Je construis », tracer et écrire
  // avec « Je trouve le nombre » : ils n'ont pas d'évaluation à eux. « Je décompose » n'en a une que jusqu'à 10.
  function evaluationsDe(genre, palier, classe) {
    const ids = { construire: ["construis-chiffres"], cadre: ["construis-chiffres"], lire: ["lis-chiffres"], ecrire: ["trouve-oreille"], autrement: ["decompose"], partage: ["decompose"],
      completer: [palier === 59 ? "ajoute" : "cachees"], voisins: ["voisin"], double: ["doubles"], moitie: ["moities"], dizaines: ["dizaines"], lettres: ["lis-lettres"], ligne: ["ligne"], dixautour: ["ajoute", "enleve"], plus: ["ajoute"], moins: ["enleve"],
      comparer: [classe === 0 ? "compare" : "signes"], suite: ["comptine-suite"], parite: ["parite"], probleme: ["problemes"],
      flash: ["flash"], claps: ["trouve-claps"], doigts: ["doigts"], des: ["des"], etapes: ["problemes-etapes"], posee: ["pose"], retrait: ["pose-moins"], table: ["tables"] }[genre];
    return ids.map((id) => [id, id === "decompose" ? 10 : palier]);
  }
  function acquises(evaluations, classe, palier) {
    const reussie = ([id, p]) => evaluations.some((x) => x.e === id && x.c === classe && x.p === p && E.reussie(x));
    return [...premieresPour(classe, palier), ...casesPour(classe, palier)].filter((g) => evaluationsDe(g, palier, classe).every(reussie));
  }

  // Un hasard qui redonne la même chose à partir de la même graine : le même jour, la carte ne change pas.
  function hasardDe(graine) {
    let x = 1 + ((graine * 48271 + 11) % 2147483646);
    const suivant = () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
    for (let i = 0; i < 5; i += 1) suivant();
    return suivant;
  }
  // Le jour, en numéro, à l'heure de l'appareil.
  const numeroDuJour = (date) => Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  // Une carte à partir de ce qui est gardé : { j: jour, o: son rang ce jour-là, p: palier, n: nombre, g: ses quatre cases, e: où elles en sont,
  // r: les boîtes, v: les nombres déjà vus }. Rien si ce n'est pas une vraie carte.
  function depuis(garde, classe) {
    const { j, p, n, g, e } = garde || {};
    if (!M.entier(j, 0, 99999) || !M.CLASSES[classe]?.paliers.includes(p) || p < 10 || !nombres(p).includes(n) || !Array.isArray(g) || g.length !== 4 || !Array.isArray(e)) return null;
    if (!premieresPour(classe, p).includes(g[0]) || new Set(g).size !== 4 || !g.slice(1).every((x) => casesPour(classe, p).includes(x))) return null;
    const cases = g.map((genre, i) => ({ genre, questions: CASES[genre]({ n, palier: p, classe, hasard: hasardDe(j) }), etape: 0, rate: false, etat: ["juste", "montre"].includes(e[i]) ? e[i] : "" }));
    return cases.every((c) => c.questions) ? { classe, palier: p, jour: j, rang: M.entier(garde.o, 1, 99) ? garde.o : 1, nombre: n, donne: g[0] === "construire", ici: 0, cases, revu: revuDe(garde, classe), vus: Array.isArray(garde.v) ? garde.v.filter((x) => nombres(p).includes(x)).slice(-99) : [] } : null;
  }
  const garder = (c) => ({ j: c.jour, o: c.rang, p: c.palier, n: c.nombre, g: c.cases.map((x) => x.genre), e: c.cases.map((x) => x.etat), r: c.revu, v: c.vus });

  // Les boîtes : « double|10 » → [dernier jour où on l'a vu, 0 : réussi, 1 : raté, 2 : raté encore, sa boîte, jour où il doit revenir].
  const ATTENTES = [3, 7, 30]; // en jours
  function revuDe(garde, classe) {
    const connus = M.CLASSES[classe].paliers.flatMap((p) => [...premieresPour(classe, p), ...casesPour(classe, p)].map((g) => `${g}|${p}`));
    const bon = ([cle, v]) => connus.includes(cle) && Array.isArray(v) && [99999, 2, ATTENTES.length, 99999].every((max, i) => M.entier(v[i], 0, max));
    return Object.fromEntries(Object.entries(garde?.r && typeof garde.r === "object" ? garde.r : {}).filter(bon));
  }
  // Réussie quand son jour est venu, elle passe à la boîte suivante ; revue en avance, elle garde sa date.
  function noter(avant, jour, juste) {
    const [, etat = 0, boite = 0, du = 0] = avant || [];
    // Deux fois le même jour, c'est encore la première : il faut l'avoir ratée un autre jour pour la dire à retravailler.
    if (!juste) return [jour, etat && avant[0] === jour ? etat : Math.min(2, etat + 1), 0, jour + 1];
    if (avant && jour < du) return [jour, 0, boite, du];
    const suivante = Math.min(ATTENTES.length, boite + 1);
    return [jour, 0, suivante, jour + ATTENTES[suivante - 1]];
  }

  // ---- Le tirage ----
  // Au plus grand palier où l'enfant en a réussi assez : une première case et trois autres, pour au moins la moitié des nombres.
  // D'abord les compétences, puis un nombre qui va avec elles : celle qui attend depuis le plus longtemps est toujours servie ;
  // une autre qui ne va avec aucun nombre possible attend la fois d'après.
  // « garde » : la carte d'avant. Rend { p: palier, n: nombre, g: les quatre cases, v: les nombres vus }, ou rien.
  function tirer({ classe, evaluations, jour, garde = null }) {
    const revu = revuDe(garde, classe);
    const dejaVus = Array.isArray(garde?.v) ? garde.v : [];
    const hasard = hasardDe(jour * 7 + classe + (garde?.j === jour ? 1000 * garde.n : 0));
    const aRevoir = (g, p) => { const [, etat = 0, , du = 0] = revu[`${g}|${p}`] || []; return etat > 0 && du <= jour; };
    // Ratée, puis son jour est venu (le plus ancien d'abord), puis celles qu'on revoit en avance (la moins récente d'abord).
    const rang = (g, p) => { const [vu = 0, , , du = 0] = revu[`${g}|${p}`] || []; return aRevoir(g, p) ? du - 1e6 : du <= jour ? du : 1e6 + vu; };
    const paliers = [...M.CLASSES[classe].paliers].reverse().filter((x) => x > 5);
    // Un palier plus petit où quelque chose a été raté revient aussi, mais jamais deux cartes de suite : on continue d'avancer.
    const avecRates = paliers.filter((p) => p !== garde?.p && Object.keys(revu).some((cle) => cle.endsWith(`|${p}`) && aRevoir(...cle.split("|"))));
    for (const p of [...avecRates, ...paliers]) {
      const sues = acquises(evaluations, classe, p);
      const premiere = (g) => premieresPour(classe, p).includes(g);
      const vont = new Map(nombres(p).map((n) => [n, possibles(classe, p, n).map((c) => c.genre).filter((g) => sues.includes(g))]));
      let liste = nombres(p).filter((n) => vont.get(n).some(premiere) && vont.get(n).filter((g) => !premiere(g)).length >= 3);
      if (liste.length * 2 < nombres(p).length) continue;
      const vus = dejaVus.filter((n) => liste.includes(n));
      liste = liste.filter((n) => n !== garde?.n); // jamais deux fois de suite le même nombre
      const ordre = M.melanger(sues, hasard).sort((a, b) => rang(a, p) - rang(b, p));
      let debut = null;
      const autres = [];
      // Au premier tour, pas plus de deux cases ratées la dernière fois : il reste toujours de quoi réussir.
      for (const prudent of [true, false]) {
        for (const g of ordre) {
          if (autres.includes(g) || (premiere(g) ? debut !== null : autres.length === 3)) continue;
          if (prudent && aRevoir(g, p) && [debut, ...autres].filter((x) => x && aRevoir(x, p)).length === 2) continue;
          const reste = liste.filter((n) => vont.get(n).includes(g));
          if (!reste.length) continue;
          if (premiere(g)) debut = g; else autres.push(g);
          liste = reste;
        }
      }
      // Parmi les nombres qui restent, un de ceux qu'on a vus il y a le plus longtemps.
      const age = (n) => vus.lastIndexOf(n);
      const moins = Math.min(...liste.map(age));
      const n = M.melanger(liste.filter((x) => age(x) === moins), hasard)[0];
      return { p, n, g: [debut, ...M.melanger(autres, hasard)], v: [...vus.filter((x) => x !== n), n] };
    }
    return null;
  }
  function carte(quoi) {
    const tirage = tirer(quoi);
    return tirage && depuis({ j: quoi.jour, o: quoi.garde?.j === quoi.jour ? Math.min(99, (M.entier(quoi.garde.o, 1, 99) ? quoi.garde.o : 1) + 1) : 1, ...tirage, e: [], r: revuDe(quoi.garde, quoi.classe) }, quoi.classe);
  }

  // Les activités à retravailler, là où elles se trouvent dans les menus.
  function aRetravailler(garde, classe, palier) {
    const noms = { construire: CONSTRUIRE, cadre: CONSTRUIRE, lire: LIRE, lettres: LIRE, ecrire: MANUSCRIT, voisins: VOISIN, double: DOUBLES, moitie: MOITIES, dizaines: DIZAINES, ligne: DROITE,
      dixautour: AJOUTER, plus: AJOUTER, moins: ENLEVER, partage: DECOMPOSER, autrement: DECOMPOSER, comparer: classe ? SIGNES : COMPARER, suite: SUITE, parite: PARITE, probleme: PROBLEMES,
      flash: FLASH, claps: ECRIRE, doigts: MONTRER, des: MONTRER, etapes: PROBLEMES, posee: COLONNES, retrait: RETRAIT, table: TABLES };
    return Object.entries(revuDe(garde, classe)).filter(([, v]) => v[1] === 2).map(([cle]) => cle.split("|")).map(([g, p]) => [g === "completer" ? (p === "59" ? AJOUTER : CACHEES) : noms[g], ["partage", "autrement"].includes(g) ? 10 : Number(p)])
      .filter(([, p]) => p === palier).map(([a]) => a);
  }

  const meme = (a, b) => a.jour === b.jour && a.rang === b.rang && a.palier === b.palier && a.nombre === b.nombre && a.cases.every((x, i) => x.genre === b.cases[i].genre);
  // La carte ouverte reprend les boîtes de la mémoire et les cases faites ailleurs. Rend faux quand la mémoire en a une autre,
  // ou plus aucune : celle de l'écran est dépassée.
  function actualiser(c, gardee) {
    if (!gardee || !meme(c, gardee)) return false;
    c.revu = gardee.revu;
    c.cases.forEach((x, i) => { x.etat ||= gardee.cases[i].etat; });
    return true;
  }

  // Tant que l'enfant n'a pas trouvé le nombre caché, le reste attend.
  const connu = (c) => c.donne || c.cases[0].etat !== "";
  const finie = (c) => c.cases.every((x) => x.etat);
  // La case conseillée : la première pas encore faite.
  const prochaine = (c) => { const i = c.cases.findIndex((x) => !x.etat); return i < 0 ? null : i; };
  // Une question est finie. Rend vrai quand la case en a encore une. Ratée, la case garde la réponse montrée : elle reviendra demain.
  // « juste » vide (null) : on n'a pas pu savoir (une écriture illisible). La case est faite, sa boîte ne bouge pas.
  function avancer(c, juste) {
    const x = c.cases[c.ici];
    x.rate ||= juste === false;
    x.douteux ||= juste === null;
    x.etape += 1;
    if (x.etape < x.questions.length) return true;
    x.etat = x.rate || x.douteux ? "montre" : "juste";
    if (x.douteux && !x.rate) return false;
    const cle = `${x.genre}|${c.palier}`;
    c.revu[cle] = noter(c.revu[cle], c.jour, !x.rate);
    return false;
  }
  // Le hasard d'une question (l'autre nombre, l'histoire) est celui du jour : la carte peut la redessiner.
  const question = (c, [activite, porte, palier, k, plus = {}]) => Object.assign(M.question(palier, activite, porte, k, hasardDe(c.jour * 31 + c.nombre)), JSON.parse(JSON.stringify(plus)));

  const api = { nombres, premieresPour, casesPour, possibles, evaluationsDe, acquises, aRetravailler, numeroDuJour, noter, tirer, depuis, garder, carte, meme, actualiser, connu, finie, prochaine, avancer, question };
  if (typeof module === "object" && module.exports) module.exports = api;
  else global.MonBoulierJour = api;
})(typeof globalThis === "object" ? globalThis : this);
