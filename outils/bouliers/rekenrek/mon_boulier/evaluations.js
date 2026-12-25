/*
 * Mon boulier — les évaluations, sans écran. Testé par tests/mon-boulier.test.mjs.
 * Partout la même règle, fixée par Gwenaël le 25/12/2026 : dix questions, un seul essai, réussi à huit.
 * Chaque évaluation dit de quoi ses dix questions sont faites, famille par famille ; le hasard choisit
 * les nombres et l'ordre. Une famille « piège » est une difficulté connue : elle a au moins trois questions,
 * et qui bloque dessus ne passe pas, sauf coup de chance.
 */
(function (global) {
  "use strict";

  const M = typeof module === "object" && module.exports ? require("./core.js") : global.MonBoulier;
  const { CONSTRUIRE, LIRE, ECRIRE, FLASH, VOISIN, COMPARER, CACHEES, CONTINUER, SUITE, RANG, PROBLEMES, DOUBLES,
    DIZAINES, SIGNES, RANGER, DROITE, AJOUTER, ENLEVER, MOITIES, TABLES, PARITE, MONTRER, COLONNES, RETRAIT, DECOMPOSER, COUVERTS } = M;
  const REGLE = M.REGLES.evaluation;

  const u = (n) => n % 10;
  const d = (n) => Math.floor(n / 10);
  const envers = (n) => 10 * u(n) + d(n);
  const entre = (a, b) => (n) => n >= a && n <= b;
  // 23 se lit 32 : les deux existent jusqu'au palier.
  const echangeable = (p) => (n) => n > 20 && n < 100 && u(n) > 0 && u(n) !== d(n) && envers(n) <= p;

  // Une famille : combien de questions, et lesquelles. « nombre » regarde le nombre tiré ; « serie », la question entière.
  const N = (combien, nombre, piege = false) => ({ combien, nombre, piege });
  // La même, prise dans certaines façons de jouer seulement.
  const F = (portes, combien, serie = () => true, piege = false) => ({ combien, serie, piege, portes });
  const PIEGE = true;

  // Dits, ou lus en lettres, ce sont les mots qui trompent.
  const mots = (p) => (p <= 10 ? [N(10, () => true)]
    : p === 20 ? [N(2, entre(1, 10)), N(1, (n) => [11, 12, 20].includes(n)), N(4, entre(13, 16), PIEGE), N(3, entre(17, 19), PIEGE)]
      : p === 59 ? [N(4, entre(11, 16), PIEGE), N(4, echangeable(p), PIEGE), N(1, (n) => n >= 20 && !u(n)), N(1, (n) => n > 16 && u(n) && !echangeable(p)(n))]
        : [N(4, entre(71, 79), PIEGE), N(4, entre(91, 99), PIEGE), N(1, entre(21, 69)), N(1, entre(80, 89))]);
  // En chiffres, c'est leur ordre.
  const chiffres = (p) => (p <= 20 ? mots(p)
    : [N(2, entre(1, 20)), N(4, echangeable(p), PIEGE), N(1, (n) => n > 20 && !u(n)), N(3, (n) => n > 20 && u(n) && !echangeable(p)(n))]);

  const passe = (s) => (s.activite === AJOUTER ? u(s.termes[0]) + u(s.termes[1]) > 10 : u(s.termes[0]) < u(s.termes[1]));
  const ecart = (s) => Math.abs(s.paire[0] - s.paire[1]);
  const difference = (s) => Math.abs(s.termes[0] - s.termes[1]);
  const inverses = (s) => difference(s) > 0 && s.termes[0] > 9 && envers(s.termes[0]) === s.termes[1];
  const seSuivent = (s) => s.ordre.some((x, i) => i && Math.abs(x - s.ordre[i - 1]) === 1);
  const seConfondent = (s) => s.cartes.some((x) => x > 9 && envers(x) !== x && s.cartes.includes(envers(x)));
  const trompeur = (n) => n > 9 && d(n) % 2 !== u(n) % 2; // 34 : le 3 fait dire impair
  const difficile = (s) => s.termes.every((x) => x >= 6 && x <= 9);
  const tout = () => [N(10, () => true)];

  const N3 = (gestes, combien) => F(["etapes"], combien, (s) => s.gestes === gestes, PIEGE);

  const EVALUATIONS = [];
  // portes : les façons de jouer que l'évaluation mélange, ou une fonction de celles que l'appli propose.
  // depuis : la classe où elle commence ; prets : ce qu'il faut réussir à l'entraînement avant, si ce n'est pas « portes » ;
  // choix : combien de réponses possibles ; pause : après combien de questions souffler.
  const ajouter = (id, activite, paliers, portes, familles, plus = {}) => EVALUATIONS.push({ id, activite, paliers, portes, familles, depuis: 0, choix: 11, pause: 0, ...plus });
  const TOUS = [10, 20, 59, 100];
  const CP = { depuis: 1 };
  const CE = { depuis: 2 };
  const melange = (p) => p.filter((q) => ["tout", "melange"].includes(q));
  const sansMelange = (p) => p.filter((q) => !["tout", "melange"].includes(q));

  ajouter("construis-oreille", CONSTRUIRE, TOUS, ["oreille"], mots);
  ajouter("construis-chiffres", CONSTRUIRE, TOUS, ["chiffres"], chiffres);
  ajouter("construis-lettres", CONSTRUIRE, TOUS, ["lettres"], mots, CP);
  ajouter("lis-chiffres", LIRE, TOUS, ["chiffres"], chiffres);
  ajouter("lis-lettres", LIRE, TOUS, ["lettres"], mots, CP);
  ajouter("trouve-oreille", ECRIRE, TOUS, ["oreille"], mots);
  ajouter("trouve-lettres", ECRIRE, TOUS, ["lettres"], mots, CP);
  // La vitesse du milieu ; savoir plus vite, c'est savoir aussi.
  ajouter("flash", FLASH, TOUS, (p) => [p[1]], (p) => (p === 10 ? mots(10)
    : [N(2, entre(1, 10)), N(p === 20 ? 3 : 5, (n) => n > 10 && u(n) >= 7, PIEGE), N(p === 20 ? 5 : 3, (n) => n > 10 && u(n) < 7)]), { prets: (p) => [p.slice(1)] });
  ajouter("continue", CONTINUER, TOUS, (p) => p.slice(-1), (p) => (p <= 20 ? mots(10) : [N(4, (n) => u(n) >= 7, PIEGE), N(6, (n) => u(n) < 7)]));
  ajouter("comptine-suite", SUITE, TOUS, ["suite"], (p) => (p === 100 ? [N(4, entre(70, 79), PIEGE), N(4, entre(90, 99), PIEGE), N(2, (n) => n < 70 && !u(n))]
    : p === 59 ? [N(4, (n) => !u(n), PIEGE), N(4, entre(11, 16), PIEGE), N(2, (n) => n > 16 && u(n))]
      : [N(1, entre(1, 10)), N(4, entre(11, 16), PIEGE), N(1, entre(17, 20)), N(4, entre(21, 30), PIEGE)]));
  ajouter("comptine-rebours", SUITE, TOUS, ["rebours"], (p) => (p === 10 ? tout() : p === 20 ? [N(4, entre(1, 9)), N(6, entre(10, 17), PIEGE)]
    : [N(4, (n) => u(n) >= 8, PIEGE), N(6, (n) => u(n) < 8)])); // 31, 30, 29
  ajouter("comptine-deux", SUITE, TOUS, ["deux"], () => [N(5, (n) => n % 2 === 0), N(5, (n) => n % 2 === 1, PIEGE)]);
  ajouter("file", RANG, [10], ["gauche", "droite", "place"], () => [F(["gauche"], 2), F(["droite"], 4, undefined, PIEGE), F(["place"], 4, undefined, PIEGE)]);
  ajouter("file-vingt", RANG, [20], ["bille"], () => [N(2, entre(1, 10)), N(4, entre(11, 16), PIEGE), N(4, entre(17, 20), PIEGE)]);
  ajouter("dizaines", DIZAINES, TOUS, ["nombre", "dedans"], (p) => [
    F(["nombre"], 1, (s) => !s.unitesDabord), F(["nombre"], 4, (s) => s.unitesDabord, PIEGE), // « 4 unités et 3 dizaines »
    F(["dedans"], p === 20 ? 3 : 4, (s) => s.cherche === "dizaines", PIEGE), F(["dedans"], p === 20 ? 2 : 1, (s) => s.cherche === "unites")], CP);
  ajouter("voisin", VOISIN, TOUS, ["apres", "avant"], (p) => (p <= 20 ? [F(["apres"], 4), F(["avant"], 6, undefined, PIEGE)]
    : [F(["apres"], 1, (s) => !u(s.nombre)), F(["avant"], 3, (s) => !u(s.nombre), PIEGE), // 29 et 30
      F(["apres"], 3, (s) => u(s.nombre) > 0), F(["avant"], 3, (s) => u(s.nombre) > 0)]));
  ajouter("compare", COMPARER, [10, 20], ["plus", "moins"], () => ["plus", "moins"].flatMap((q) => [F([q], 3, (s) => ecart(s) <= 2, PIEGE), F([q], 2, (s) => ecart(s) > 2)]), { choix: 2 });
  ajouter("signes", SIGNES, TOUS, ["seul"], (p) => [F(["seul"], 3, (s) => difference(s) === 0, PIEGE), ...(p > 20 ? [F(["seul"], 3, inverses, PIEGE)] : []),
    F(["seul"], p > 20 ? 2 : 4, (s) => difference(s) > 0 && difference(s) <= 3 && !inverses(s), p <= 20), F(["seul"], p > 20 ? 2 : 3, (s) => difference(s) > 3 && !inverses(s))], { ...CP, choix: 3 });
  ajouter("range", RANGER, TOUS, ["croissant", "decroissant"], (p) => ["croissant", "decroissant"].flatMap((q) => [F([q], 3, (s) => seSuivent(s) || (p > 20 && seConfondent(s)), PIEGE), F([q], 2)]), CP);
  ajouter("ligne", DROITE, TOUS, ["lire", "placer"], () => [F(["lire"], 5, undefined, PIEGE), F(["placer"], 5, undefined, PIEGE)]);
  ajouter("ligne-entre", DROITE, [59, 100], ["entre"], () => [N(5, (n) => u(n) >= 8, PIEGE), N(5, (n) => u(n) < 8)], CP);
  ajouter("cachees", CACHEES, [10, 20, 100], ["billes"], (p) => (p === 10 ? mots(10) : p === 20 ? [N(3, entre(1, 9)), N(7, entre(10, 20), PIEGE)] : [N(2, (n) => !u(n)), N(8, (n) => u(n) > 0, PIEGE)]));
  ajouter("doubles", DOUBLES, TOUS, ["billes"], tout);
  ajouter("moities", MOITIES, TOUS, (p) => p.slice(-1), (p) => (p <= 20 ? tout() : [N(2, (n) => !u(n)), N(8, (n) => u(n) > 0)]), CP);
  ajouter("parite", PARITE, [20, 100], ["seul"], (p) => [N(3, (n) => trompeur(n) && n % 2 === 0, PIEGE), N(2, (n) => !trompeur(n) && n % 2 === 0),
    ...(p === 20 ? [] : [N(2, (n) => trompeur(n) && n % 2 === 1, PIEGE)]), N(p === 20 ? 5 : 3, (n) => !trompeur(n) && n % 2 === 1)], { ...CE, choix: 2 });
  ajouter("problemes", PROBLEMES, TOUS, (p) => sansMelange(p).filter((q) => q !== "etapes"), (p, c) => [
    F(["ajoute", "piste"], 1, (s) => !s.inverse), F(["enleve", "piste"], 1, (s) => s.facon !== "piste" || s.inverse),
    F(["cherche", "deplus", ...(c ? ["ecart"] : [])], 4, (s) => s.facon !== "deplus" || s.inverse, PIEGE), F(["partage", "fois"], 4, undefined, PIEGE)], { prets: (p) => [melange(p)], pause: 5 });
  ajouter("ajoute", AJOUTER, TOUS, sansMelange, (p) => (p === 10 ? [F(["trou"], 4, undefined, PIEGE), F(["petits"], 6)]
    : p === 20 ? [F(["passage"], 4, undefined, PIEGE), F(["trou"], 4, undefined, PIEGE), F(["cinq", "dix", "presque"], 2, (s) => !passe(s))]
      : [F(["passage"], 4, undefined, PIEGE), F(["deux"], 4, undefined, PIEGE), F(["suivante"], 1), F(["unites", "dizaines"], 1)]), { ...CP, prets: (p) => [melange(p), ...["trou", "suivante"].filter((q) => p.includes(q)).map((q) => [q])] });
  ajouter("enleve", ENLEVER, TOUS, sansMelange, (p, c) => (p === 10 ? [F(["petits"], 10)] : p === 20 ? [F(["passage"], 5, undefined, PIEGE), F(["dix"], 3, (s) => s.termes[1] === 10, PIEGE), F(["dix"], 2, (s) => s.termes[1] !== 10)]
    : [F(["passage"], 4, undefined, PIEGE), F(["dizaines"], c === 2 ? 2 : 4), c === 2 ? F(["deux"], 4, undefined, PIEGE) : F(["unites"], 2)]), { ...CP, prets: (p) => [melange(p)] });
  for (const t of [2, 5, 10, 3, 4, 6, 7, 8, 9]) ajouter(`table-${t}`, TABLES, [100], [`table-${t}`], tout, CE);
  ajouter("tables", TABLES, [100], ["toutes", "trou"], () => [F(["toutes"], 4, difficile, PIEGE), F(["trou"], 4, undefined, PIEGE), F(["toutes"], 2, (s) => !difficile(s))], { ...CE, prets: () => [["toutes"], ["trou"]] });
  ajouter("des", MONTRER, [10], ["de"], tout);
  ajouter("doigts", MONTRER, [10], ["doigts"], tout);
  // L'addition posée, boulier caché : la retenue, et le nombre d'un seul chiffre qu'il faut mettre sous les unités.
  const retient = (s) => s.termes.reduce((x, n) => x + u(n), 0) >= 10;
  const inegaux = (s) => s.termes.some((n) => n < 10);
  ajouter("pose", COLONNES, [100], ["aposer", "trois"], () => [F(["aposer"], 3, (s) => retient(s) && !inegaux(s), PIEGE), F(["aposer"], 3, (s) => retient(s) && inegaux(s), PIEGE),
    F(["aposer"], 2, (s) => !retient(s) && !inegaux(s)), F(["trois"], 2, retient)], { ...CP, pause: 5 });
  // Des claquements de mains : rien à voir, rien à recompter.
  ajouter("construis-claps", CONSTRUIRE, [10], ["claps"], mots);
  ajouter("trouve-claps", ECRIRE, [10], ["claps"], mots);
  ajouter("compare-autant", COMPARER, [10], ["autant"], tout, { choix: 3 });
  // Deux étapes : les trois sortes d'histoires, on ajoute puis on enlève, l'inverse, et on enlève deux fois.
  ajouter("problemes-etapes", PROBLEMES, TOUS, ["etapes"], (p) => [N3("+-", 3), N3("-+", 3), N3("--", p === 10 ? 2 : 4), ...(p === 10 ? [N(2, () => true)] : [])], { ...CP, pause: 5 });
  // La soustraction posée, boulier caché : casser une dizaine, ne pas en casser pour rien, et bien placer 43 − 7.
  const deChiffres = (s) => s.termes[1] > 9;
  ajouter("pose-moins", RETRAIT, [100], ["aposer"], () => [F(["aposer"], 4, (s) => M.casse(s.termes) && deChiffres(s), PIEGE),
    F(["aposer"], 3, (s) => M.casse(s.termes) && !deChiffres(s), PIEGE), F(["aposer"], 3, (s) => !M.casse(s.termes) && deChiffres(s), PIEGE)], { ...CE, pause: 5 });

  // Je décompose : le rond partagé, sans boulier. 6, 7, 8 et 9 d'abord ; 5 et 10 sont aussi dans « Billes cachées ».
  const dontLeTout = (...n) => (k) => n.includes(Math.floor(k / 1000));
  ajouter("decompose", DECOMPOSER, [10], ["rond"], () => [N(4, dontLeTout(6, 7), PIEGE), N(4, dontLeTout(8, 9), PIEGE), N(2, dontLeTout(5, 10))]);
  // La table : garder le nombre en tête jusqu'au tiroir, et ne chercher que ce qui manque.
  ajouter("couverts", COUVERTS, [10], ["assiettes", "chiffres", "manque"], () => [F(["assiettes"], 4, (s) => s.nombre >= 5, PIEGE), F(["chiffres"], 2),
    F(["manque"], 4, (s) => s.attendu > 1, PIEGE)], { pause: 5 });

  // Toutes les façons de jouer que le journal et les évaluations peuvent noter (« m »). Le suivi n'enregistre que
  // leur numéro dans cette liste, et celui de l'évaluation dans EVALUATIONS : ajouter à la fin, ne rien déplacer.
  const FACONS = [
    "seul", "oreille", "chiffres", "ecoute", "suite", "rebours", "deux", "gauche", "droite", "place", "billes", "flash-5",
    "flash-3", "flash-1", "apres", "avant", "plus", "moins", "lire", "placer", "ajoute", "enleve", "cherche", "deplus",
    "piste", "partage", "tout", "cinq", "dix", "dix-cache", "fois", "lettres", "cinq-cache", "flash-4", "flash-2",
    "apres-tete", "avant-tete", "plus-tete", "moins-tete", "croissant", "decroissant", "billes-tete", "ecart", "petits",
    "presque", "trou", "melange", "bille", "nombre", "dedans", "passage", "neuf", "dizaines", "dizaines-cache", "entre",
    "unites", "suivante", "flash-0.5", "grandes", "dixneuf", "table-2", "table-5", "table-10", "table-3", "table-4",
    "table-6", "table-7", "table-8", "table-9", "toutes", "petits-tete", "cinq-tete", "presque-tete", "trou-tete",
    "tout-tete", "melange-tete", "seul-tete", "dix-tete", "passage-tete", "neuf-tete", "unites-tete", "dizaines-tete",
    "suivante-tete", "deux-tete", "dixneuf-tete", "grandes-tete", "table-2-tete", "table-5-tete", "table-10-tete",
    "table-3-tete", "table-4-tete", "table-6-tete", "table-7-tete", "table-8-tete", "table-9-tete", "toutes-tete",
    "de", "doigts",
    "posee", "posee-tete", "aposer", "aposer-tete", "trois", "trois-tete",
    "claps", "autant", "autant-tete", "etapes",
    "facons", "rond", "assiettes", "manque",
  ];

  // Les évaluations d'une activité, pour une classe et un palier. De tête quand la classe le propose, boulier caché
  // pour les calculs. « prets » : ce qu'il faut réussir à l'entraînement ; une liste par chose, avec ce qui en fait foi.
  function pour(classe, palier, activite) {
    const possibles = M.activites(palier, Object.keys(M.MENUS).find((m) => M.MENUS[m].includes(activite)), classe);
    if (!possibles.includes(activite)) return [];
    const p = M.portes(classe, activite, palier);
    const deTete = (q) => (M.SANS_BOULIER.includes(activite) || p.includes(`${q}-tete`) ? `${q}-tete` : q);
    return EVALUATIONS.filter((e) => e.activite === activite && e.depuis <= classe && e.paliers.includes(palier)).map((e) => {
      const choisies = typeof e.portes === "function" ? e.portes(p) : e.portes;
      const portes = choisies.map((q) => (p.includes(`${q}-tete`) ? `${q}-tete` : q)).filter((q) => p.includes(q));
      return { ...e, classe, palier, portes, familles: e.familles(palier, classe), prets: e.prets ? e.prets(p).map((l) => l.map(deTete)) : choisies.map((q) => [deTete(q)]) };
    }).filter((e) => e.portes.length > 0); // une façon de jouer que cette classe n'a pas
  }

  // ---- Le tirage ----

  // La même question reconnue d'un essai à l'autre : le nombre ; pour comparer, les deux ; pour un problème, sa sorte aussi.
  const cle = (activite, { m, k, x }) => (activite === COMPARER && m !== "autant" ? [...(x || [])].sort((a, b) => a - b).join() : activite === PROBLEMES ? `${m} ${k}` : String(k));
  const cleDe = (s) => cle(s.activite, { m: s.porte, k: s.tire, x: s.paire });
  // Dans une même évaluation, « 8 ? 1 » et « 1 ? 8 » sont la même question ; quatre cartes à ranger aussi, dans n'importe quel ordre.
  const memeQuestion = (s) => [...(s.activite === SIGNES ? s.termes : s.activite === RANGER ? s.cartes : s.facon === "etapes" ? s.termes : [])].sort((a, b) => a - b).join();
  const histoireDe = (s) => (s.activite === PROBLEMES ? `${s.facon} ${s.histoire}` : "");
  const sorte = (m) => m.replace("-tete", "");

  // Où une famille prend ses questions : des listes de [façon de jouer, nombre], utilisées à tour de rôle.
  // Un calcul est le même quelle que soit la façon qui le propose : une seule liste, chaque calcul une fois.
  function reserves(e, f, hasard) {
    const portes = f.portes ? e.portes.filter((q) => f.portes.includes(sorte(q))) : e.portes;
    const listes = portes.map((q) => M.tirables(e.activite, e.palier, sorte(q)).filter((n) => !f.nombre || f.nombre(n)).map((n) => [q, n]));
    if (e.activite !== AJOUTER && e.activite !== ENLEVER) return M.melanger(listes, hasard);
    return [[...new Map(listes.flat().map((x) => [x[1], x])).values()]];
  }

  // « avant » : les questions de l'essai précédent. Les nombres ratés reviennent, les autres changent autant que possible.
  function tirer(e, avant = [], hasard = Math.random) {
    const vus = new Set(avant.map((q) => cle(e.activite, q)));
    const rates = new Set(avant.filter((q) => q.r !== null).map((q) => `${sorte(q.m)}|${cle(e.activite, q)}`));
    const pris = new Map();
    const deja = new Set();
    const histoires = new Set();
    const questions = [];
    // Un piège choisit d'abord : il a moins de nombres à sa disposition.
    for (const f of [...e.familles].sort((a, b) => b.piege - a.piege)) {
      const listes = reserves(e, f, hasard);
      for (let i = 0; i < f.combien; i += 1) {
        const possibles = M.melanger(listes[i % listes.length], hasard);
        let choisie = null;
        let mieux = Infinity;
        // Certaines questions ont leur part de hasard (l'histoire, l'autre nombre) : on repasse la liste s'il le faut.
        for (let tour = 0; tour < 12 && mieux > 0 && (tour < 4 || mieux >= 1000); tour += 1) {
          for (const [porte, n] of possibles) {
            const serie = M.question(e.palier, e.activite, porte, n, hasard);
            if (f.serie && !f.serie(serie)) continue;
            const c = cleDe(serie);
            const rate = rates.has(`${sorte(porte)}|${c}`);
            const meme = memeQuestion(serie);
            const cout = 1000 * ((pris.get(c) || 0) + (meme && deja.has(meme) ? 5 : 0)) + (deja.has(`${porte} ${c}`) ? 500 : 0) + (vus.has(c) && !rate ? 100 : 0) + (rates.size && !rate ? 10 : 0) + (histoires.has(histoireDe(serie)) ? 1 : 0);
            if (cout < mieux) { choisie = serie; mieux = cout; }
            if (mieux === 0) break;
          }
        }
        pris.set(cleDe(choisie), (pris.get(cleDe(choisie)) || 0) + 1);
        deja.add(memeQuestion(choisie)).add(`${choisie.porte} ${cleDe(choisie)}`);
        if (histoireDe(choisie)) histoires.add(histoireDe(choisie));
        questions.push(choisie);
      }
    }
    return ordonner(e, questions, avant, hasard);
  }

  // L'ordre : au hasard, sans deux fois de suite le même nombre, la même histoire ou la même réponse quand on peut l'éviter
  // (quatre fois de suite s'il n'y a que deux ou trois réponses), et sans recommencer par la même question.
  function ordonner(e, questions, avant, hasard) {
    const serre = e.choix <= 3 ? 3 : 1;
    const defaut = (s, i, l) => {
      if (i === 0) return avant.length && cleDe(s) === cle(e.activite, avant[0]) ? 1 : 0;
      const meme = cleDe(s) === cleDe(l[i - 1]) || (e.activite !== COMPARER && s.tire === l[i - 1].tire);
      const histoire = histoireDe(s) && histoireDe(s) === histoireDe(l[i - 1]);
      // Quand il n'y a que cinq questions possibles, chacune passe deux fois : loin l'une de l'autre.
      const proche = l.slice(Math.max(0, i - 3), i).some((x) => cleDe(x) === cleDe(s));
      return (meme ? 4 : 0) + (proche ? 2 : 0) + (histoire ? 2 : 0) + (i >= serre && l.slice(i - serre, i).every((x) => x.attendu === s.attendu) ? 1 : 0);
    };
    let mieux = questions;
    let moins = Infinity;
    for (let essai = 0; essai < 200 && moins > 0; essai += 1) {
      const melangees = M.melanger(questions, hasard);
      // Une fois sur deux, les répétitions passent après : c'est ce qui les éloigne quand il y en a beaucoup.
      const premiere = (s, i) => melangees.findIndex((x) => cleDe(x) === cleDe(s)) === i;
      const ordre = essai % 2 ? [...melangees.filter(premiere), ...melangees.filter((s, i) => !premiere(s, i))] : melangees;
      const n = ordre.reduce((somme, s, i) => somme + defaut(s, i, ordre), 0);
      if (n < moins) { mieux = ordre; moins = n; }
    }
    return mieux;
  }

  // ---- À l'entraînement ----

  // Les nombres où l'on se trompe le plus, pour qu'ils viennent assez souvent avant l'évaluation. Jusqu'à 10, aucun : le paquet suffit.
  function pieges(classe, palier, activite, porte) {
    if (palier <= 10) return [];
    const nombres = M.tirables(activite, palier, porte, classe);
    if (activite === M.MANUSCRIT) return palier === 100 ? [100] : []; // le seul à trois chiffres : sans cela, il ne viendrait presque jamais
    if (activite === VOISIN) return nombres.filter((n) => !u(n));
    if ((activite === AJOUTER || activite === ENLEVER) && ["tout", "melange"].includes(porte)) return M.calculs(activite, palier, "passage");
    if (activite === COLONNES && porte === "aposer") return nombres.filter((n) => n < 10000 || n % 1000 < 10); // 28 + 6
    if (activite === RETRAIT) return porte === "aposer" ? nombres.filter((n) => n % 1000 < 10) : []; // 43 − 7
    if (activite === TABLES && porte === "toutes") return nombres.filter((n) => difficile({ termes: [Math.floor(n / 1000), n % 1000] }));
    const e = pour(classe, palier, activite).find((x) => x.portes.includes(porte)) || pour(classe, palier, activite)[0];
    const durs = e ? e.familles.filter((f) => f.piege && f.nombre) : [];
    return nombres.filter((n) => durs.some((f) => f.nombre(n)));
  }

  // Prêt : huit des dix dernières questions justes du premier coup, dans la même classe et au même palier.
  function assezJustes(journal, { classe, palier, activite }, facons) {
    const vues = [];
    for (let i = journal.length - 1; i >= 0 && vues.length < REGLE.questions; i -= 1) {
      const l = journal[i];
      if (l.a === activite && l.c === classe && l.p === palier && facons.includes(l.m)) vues.push(l);
    }
    return vues.length === REGLE.questions && vues.filter(M.reussie).length >= REGLE.valide;
  }

  // Prête à passer : chaque chose que l'évaluation demande est réussie à l'entraînement.
  const prete = (journal, e) => e.prets.every((l) => assezJustes(journal, e, l));

  // Quelle évaluation porte sur cette façon de jouer (« m », comme dans le journal).
  function evaluationDe(classe, palier, activite, m) {
    const liste = pour(classe, palier, activite);
    return liste.find((e) => e.prets.some((l) => l.includes(m))) || liste.find((e) => e.portes.map(sorte).includes(sorte(m))) || (liste.length === 1 ? liste[0] : null);
  }

  // À la fin d'un entraînement, le gros bouton : { evaluer: e }, { porte: m } (la façon qui manque), { apres: e } (déjà réussie) ou null (continuer).
  function ensuite(journal, evaluations, classe, palier, activite, m) {
    const ici = { classe, palier, activite };
    const e = evaluationDe(classe, palier, activite, m);
    if (!e || !assezJustes(journal, ici, e.prets.find((l) => l.includes(m)) || [m])) return null;
    if (valide(evaluations, e)) return { apres: e };
    const manque = e.prets.filter((l) => !assezJustes(journal, ici, l));
    if (manque.length === 0) return { evaluer: e };
    if (e.prets.some((l) => l.includes(m))) return { porte: manque[0][0] };
    // Une étape avant celles que l'évaluation demande : la même sans le boulier, ou la façon suivante.
    if (manque.some((l) => l.includes(`${m}-tete`))) return { porte: `${m}-tete` };
    const p = M.portes(classe, activite, palier);
    const suivante = p[p.indexOf(p.includes(m) ? m : sorte(m)) + 1];
    return { porte: suivante ? suivante + (M.SANS_BOULIER.includes(activite) && m.endsWith("-tete") ? "-tete" : "") : manque[0][0] };
  }

  // Après une évaluation réussie : la façon de jouer d'après qui a une évaluation pas encore réussie. Sinon null : l'activité suivante.
  function porteApres(evaluations, e) {
    const p = M.portes(e.classe, e.activite, e.palier);
    const liste = pour(e.classe, e.palier, e.activite).filter((x) => x.id !== e.id && !valide(evaluations, x));
    return p.slice(p.indexOf(e.portes.at(-1)) + 1).find((q) => liste.some((x) => x.portes.includes(q))) ?? null;
  }

  // Après une évaluation ratée : la façon où il y a le plus d'erreurs, en commençant par ces nombres-là.
  function aRevoir(evaluation) {
    const rates = evaluation.q.filter((q) => q.r !== null);
    const combien = (m) => rates.filter((q) => q.m === m).length;
    const m = rates.map((q) => q.m).reduce((a, b) => (combien(b) > combien(a) ? b : a));
    return { porte: m, dabord: [...new Set(rates.filter((q) => q.m === m).map(aReprendre))] };
  }
  // Le nombre qui rouvre une question : celui tiré ; pour un problème en deux étapes, tout le calcul.
  function aReprendre({ m, k, n, x = [] }) {
    return m === "etapes" && x.length === 3 && M.gestesEnDeux(x, n) ? M.codeEtapes(x, n) : k;
  }

  // ---- Les évaluations finies ----
  // { t: instant, c: classe, p: palier, e: évaluation, s: seuil, q: [{ m: façon de jouer, k: nombre tiré, n: attendu, r: répondu, ou null si juste, x: nombres tirés en plus }] }

  const ligne = (serie, r) => {
    const x = { [SIGNES]: serie.termes, [RANGER]: serie.cartes, [COMPARER]: serie.paire, [PROBLEMES]: serie.termes }[serie.activite];
    return { m: serie.porte, k: serie.tire, n: serie.attendu, r, ...(x ? { x: [...x] } : {}) };
  };
  const parId = (id) => EVALUATIONS.find((e) => e.id === id);
  const activiteDe = (evaluation) => parId(evaluation.e).activite;
  // La question telle qu'elle s'écrit : « 8+5 », « 34 ? 43 » ; vide quand le nombre suffit.
  function ecrite(evaluation, q) {
    const activite = activiteDe(evaluation);
    if ([SIGNES, RANGER, COMPARER].includes(activite)) return (q.x || []).join(" ? ");
    return activite === PROBLEMES ? "" : M.ecriture(M.question(evaluation.p, activite, q.m, q.k));
  }
  const note = (evaluation) => evaluation.q.filter((q) => q.r === null).length;
  const reussie = (evaluation) => note(evaluation) >= evaluation.s;
  const memes = (evaluations, e) => evaluations.filter((x) => x.e === e.id && x.c === e.classe && x.p === e.palier);
  // Une évaluation ratée ensuite n'enlève rien.
  const valide = (evaluations, e) => memes(evaluations, e).some(reussie);
  const derniere = (evaluations, e) => memes(evaluations, e).at(-1);
  // Le combientième essai c'était.
  const essai = (evaluations, x) => evaluations.filter((y) => y.e === x.e && y.c === x.c && y.p === x.p && y.t <= x.t).length;
  function activiteValide(evaluations, classe, palier, activite) {
    const liste = pour(classe, palier, activite);
    return liste.length > 0 && liste.every((e) => valide(evaluations, e));
  }
  // Une activité est faite, à cette classe et à ce palier, quand ses évaluations sont réussies. Là où il n'y en a pas,
  // dix bonnes réponses du premier coup suffisent ; pour « Je compte », être allé jusqu'au bout une fois.
  function faite(evaluations, journal, classe, palier, activite) {
    if (pour(classe, palier, activite).length > 0) return activiteValide(evaluations, classe, palier, activite);
    const bonnes = journal.filter((l) => l.a === activite && l.c === classe && l.p === palier && M.reussie(l)).length;
    return bonnes >= (activite === M.COMPTER ? 1 : M.REGLES.bravoTousLes);
  }
  const groupeFait = (evaluations, journal, classe, palier, menu) => M.activites(palier, menu, classe).every((a) => faite(evaluations, journal, classe, palier, a));
  // La prochaine à faire : la première du menu qui ne l'est pas encore. Rien n'est fermé pour autant.
  const prochaine = (evaluations, journal, classe, palier, menu) => M.activites(palier, menu, classe).find((a) => !faite(evaluations, journal, classe, palier, a)) ?? null;

  // Rangé court, rien que des nombres et des noms connus : [t, c, p, e, s, [[m, k, n, r, …x], …]], l'instant en secondes.
  function ecrire(evaluations) {
    return JSON.stringify(evaluations.slice(-M.REGLES.evaluationsMax).map(({ t, c, p, e, s, q }) => [Math.floor(t / 1000), c, p, e, s, q.map(({ m, k, n, r, x = [] }) => [m, k, n, r, ...x])]));
  }
  function relire(texte) {
    let lu = null;
    try { lu = JSON.parse(texte); } catch { return []; }
    if (!Array.isArray(lu)) return [];
    const bonneQuestion = ({ m, k, n, r, x = [] }) => typeof m === "string" && M.PORTE.test(m) && M.entier(k, 0, 100100) && M.entier(n, 0, 100)
      && (r === null || M.entier(r, 0, 999)) && x.length <= 4 && x.every((y) => M.entier(y, 0, 100));
    return lu.filter((l) => Array.isArray(l) && Array.isArray(l[5]) && l[5].every(Array.isArray))
      .map(([t, c, p, e, s, q]) => ({ t: t * 1000, c, p, e, s, q: q.map(([m, k, n, r, ...x]) => ({ m, k, n, r, ...(x.length ? { x } : {}) })) }))
      .filter((l) => Number.isFinite(l.t) && M.CLASSES[l.c]?.paliers.includes(l.p) && parId(l.e)
        && M.entier(l.q.length, 1, 20) && M.entier(l.s, 1, l.q.length) && l.q.every(bonneQuestion))
      .slice(-M.REGLES.evaluationsMax);
  }

  const api = { REGLE, EVALUATIONS, FACONS, pour, prete, evaluationDe, tirer, pieges, ensuite, porteApres, aRevoir, aReprendre, ligne, ecrite, activiteDe, note, reussie, valide, derniere, essai, activiteValide, faite, groupeFait, prochaine, ecrire, relire };
  if (typeof module === "object" && module.exports) module.exports = api;
  else global.MonBoulierEvaluations = api;
})(typeof globalThis === "object" ? globalThis : this);
