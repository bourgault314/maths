/*
 * Mon boulier — « Le nombre du jour », sans écran, d'après les cartes de Gwenaël : un nombre au centre,
 * quatre petites questions autour. Les questions sont celles des autres activités. Testé par tests/mon-boulier.test.mjs.
 */
(function (global) {
  "use strict";

  const M = typeof module === "object" && module.exports ? require("./core.js") : global.MonBoulier;
  const { CONSTRUIRE, LIRE, VOISIN, CACHEES, TRACER, DOUBLES, DIZAINES, DROITE, AJOUTER, ENLEVER, MOITIES, MANUSCRIT, DECOMPOSER, CADRE } = M;

  // Le plus petit nombre du jour à chaque palier : jusqu'à 100, on ne demande pas ce qu'on sait de 3.
  const DEBUTS = { 5: 2, 10: 4, 20: 6, 59: 11, 100: 11 };
  const nombres = (palier) => Array.from({ length: palier - DEBUTS[palier] + 1 }, (_, i) => DEBUTS[palier] + i);

  const existe = (activite, palier, porte, k, classe) => M.tirables(activite, palier, porte, classe).includes(k);
  // Chaque case de la carte → ses questions [activité, façon, palier, nombre tiré, en plus], ou rien si elle ne va pas avec ce nombre.
  const CASES = {
    construire: ({ n, palier }) => [[CONSTRUIRE, "chiffres", palier, n]],
    lire: ({ n, palier }) => [[LIRE, "chiffres", palier, n]],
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
    dixautour: ({ n, palier }) => existe(ENLEVER, palier, "dizaines", 1000 * n + 10) && existe(AJOUTER, palier, "dizaines", 1000 * n + 10)
      && [[ENLEVER, "dizaines", palier, 1000 * n + 10], [AJOUTER, "dizaines", palier, 1000 * n + 10]],
  };
  const casesPour = (classe, palier) => (classe === 0 ? ["autrement", "ecrire", "cadre", "completer", "double", "voisins", "partage"]
    : palier <= 20 ? ["completer", "lettres", "double", "moitie", "partage", "dizaines", "voisins", "autrement", "cadre"]
      : ["completer", "lettres", "dizaines", "voisins", "double", "moitie", "dixautour", "ligne"]);

  function possibles(classe, palier, n, hasard = Math.random) {
    return casesPour(classe, palier).map((genre) => ({ genre, questions: CASES[genre]({ n, palier, classe, hasard }) })).filter((c) => c.questions);
  }

  // Un hasard qui redonne la même chose à partir de la même graine : le même jour, toute la classe a la même carte.
  function hasardDe(graine) {
    let x = 1 + ((graine * 48271 + 11) % 2147483646);
    const suivant = () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
    for (let i = 0; i < 5; i += 1) suivant();
    return suivant;
  }
  // Le jour, en numéro, à l'heure de l'appareil.
  const numeroDuJour = (date) => Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  // Chaque nombre passe une fois avant que l'un d'eux revienne ; jamais le même deux jours de suite.
  function nombreDuJour(palier, jour) {
    const liste = nombres(palier);
    const paquet = (tour) => M.melanger(liste, hasardDe(1000 * tour + palier));
    const tour = Math.floor(jour / liste.length);
    const ici = paquet(tour);
    if (ici[0] === paquet(tour - 1).at(-1)) [ici[0], ici[1]] = [ici[1], ici[0]];
    return ici[jour % liste.length];
  }

  // La carte. La première du jour donne le nombre ; la suivante montre le boulier, et l'enfant trouve le nombre ; et ainsi de suite.
  function carte({ classe, palier, jour, tour = 0, vus = [] }) {
    const hasard = tour ? Math.random : hasardDe(jour * 7 + classe * 3 + palier);
    const restent = nombres(palier).filter((n) => !vus.includes(n));
    const nombre = tour ? M.melanger(restent, hasard)[0] : nombreDuJour(palier, jour);
    const donne = tour % 2 === 0;
    const premiere = donne ? "construire" : "lire";
    const cases = [{ genre: premiere, questions: CASES[premiere]({ n: nombre, palier }) }, ...M.melanger(possibles(classe, palier, nombre, hasard), hasard).slice(0, 3)];
    return { classe, palier, jour, tour, nombre, donne, ici: 0, cases: cases.map((c) => ({ ...c, etape: 0, rate: false, essais: 0, etat: "" })) };
  }

  // Tant que l'enfant n'a pas trouvé le nombre caché, le reste attend.
  const connu = (c) => c.donne || c.cases[0].etat !== "";
  const finie = (c) => c.cases.every((x) => x.etat);
  // La case conseillée : la première pas encore faite ; une case ratée attend que les autres soient faites.
  function prochaine(c) {
    const restent = c.cases.map((x, i) => ({ i, ...x })).filter((x) => !x.etat);
    return restent.sort((a, b) => a.essais - b.essais || a.i - b.i)[0]?.i ?? null;
  }
  // Une question est finie. Rend vrai quand la case en a encore une. Ratée, la case revient une fois ;
  // ensuite elle garde la réponse montrée : personne ne reste coincé.
  function avancer(c, juste) {
    const x = c.cases[c.ici];
    x.rate ||= !juste;
    x.etape += 1;
    if (x.etape < x.questions.length) return true;
    x.etape = 0;
    x.essais += 1;
    if (!x.rate) x.etat = "juste";
    else if (x.essais > 1 || (!c.donne && c.ici === 0)) x.etat = "montre";
    x.rate = false;
    return false;
  }
  const question = ([activite, porte, palier, k, plus = {}]) => Object.assign(M.question(palier, activite, porte, k), structuredClone(plus));

  const api = { DEBUTS, nombres, casesPour, possibles, numeroDuJour, nombreDuJour, carte, connu, finie, prochaine, avancer, question };
  if (typeof module === "object" && module.exports) module.exports = api;
  else global.MonBoulierJour = api;
})(typeof globalThis === "object" ? globalThis : this);
