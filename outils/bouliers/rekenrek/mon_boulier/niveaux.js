/*
 * Mon boulier — passer au niveau d'après, sans écran. Testé par tests/mon-boulier-niveaux.test.mjs.
 * Un niveau, c'est une classe et un palier. Rien n'est fermé : l'appli propose la suite, l'enfant la touche ou non.
 * À part de evaluations.js, dont le serveur de suivi garde une copie : ceci ne regarde que l'élève.
 */
(function (global) {
  "use strict";

  const M = typeof module === "object" && module.exports ? require("./core.js") : global.MonBoulier;
  const E = typeof module === "object" && module.exports ? require("./evaluations.js") : global.MonBoulierEvaluations;
  const C = typeof module === "object" && module.exports ? require("./chemin.js") : global.MonBoulierChemin;

  const activites = (classe, palier) => M.groupes(palier, classe).flatMap((menu) => M.activites(palier, menu, classe));

  // Fini : toutes les évaluations du niveau sont réussies. Là où il n'y en a pas (jusqu'à 5), toutes les activités sont faites.
  function fini(evaluations, journal, classe, palier) {
    const liste = activites(classe, palier);
    const aPasser = liste.flatMap((a) => E.pour(classe, palier, a));
    return aPasser.length > 0 ? aPasser.every((e) => E.valide(evaluations, e)) : liste.every((a) => C.finie(journal, evaluations, classe, palier, a));
  }

  // Le premier niveau d'après qui n'est pas fini : plus loin dans la classe, puis la classe suivante. Sinon null : c'est le bout.
  function suite(evaluations, journal, classe, palier) {
    const tous = M.CLASSES.flatMap((c, i) => c.paliers.map((p) => ({ classe: i, palier: p })));
    const ici = tous.findIndex((n) => n.classe === classe && n.palier === palier);
    return tous.slice(ici + 1).find((n) => !fini(evaluations, journal, n.classe, n.palier)) ?? null;
  }

  const api = { fini, suite };
  if (typeof module === "object" && module.exports) module.exports = api;
  else global.MonBoulierNiveaux = api;
})(typeof globalThis === "object" ? globalThis : this);
