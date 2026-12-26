/*
 * Mon boulier — où mène le gros bouton orange, sans écran. Testé par tests/mon-boulier-chemin.test.mjs.
 * L'ordre voulu par Gwenaël : une façon de jouer, son évaluation, la façon suivante, puis l'activité d'après du même menu ;
 * le menu suivant seulement quand celui-ci est fini. Rien n'est fermé : l'enfant peut toujours aller ailleurs.
 * À part de evaluations.js, dont le serveur de suivi garde une copie : ceci ne regarde que l'élève.
 */
(function (global) {
  "use strict";

  const M = typeof module === "object" && module.exports ? require("./core.js") : global.MonBoulier;
  const E = typeof module === "object" && module.exports ? require("./evaluations.js") : global.MonBoulierEvaluations;

  const { questions, valide: ASSEZ } = E.REGLE;
  const sorte = (m) => m.replace("-tete", "");
  const ECOUTE = "ecoute"; // la comptine à écouter : aucune question, rien à réussir

  const lignes = (journal, { classe, palier, activite }, facons) => journal.filter((l) => l.a === activite && l.c === classe && l.p === palier && facons.includes(l.m));
  const justes = (liste) => liste.length === questions && liste.filter(M.reussie).length >= ASSEZ;

  // Réussie en ce moment : huit des dix dernières questions, justes du premier coup.
  const reussie = (journal, ici, m) => justes(lignes(journal, ici, [m]).slice(-questions));
  // Déjà réussie un jour, avec ou sans le boulier : on n'y ramène pas.
  function dejaReussie(journal, ici, porte) {
    const vues = lignes(journal, ici, [porte, `${porte}-tete`]);
    return vues.some((_, i) => justes(vues.slice(i, i + questions)));
  }

  const portes = ({ classe, palier, activite }) => M.portes(classe, activite, palier);
  const evaluationsDe = ({ classe, palier, activite }) => E.pour(classe, palier, activite);
  const evaluationDe = ({ classe, palier, activite }, m) => E.evaluationDe(classe, palier, activite, m);
  const aFaire = (journal, ici) => portes(ici).filter((q) => q !== ECOUTE && !dejaReussie(journal, ici, q));

  // Une activité est finie quand son numéro est vert ; sans évaluation, avoir réussi chaque façon de jouer suffit aussi.
  function finie(journal, evaluations, classe, palier, activite) {
    if (E.faite(evaluations, journal, classe, palier, activite)) return true;
    const ici = { classe, palier, activite };
    return activite !== M.COMPTER && evaluationsDe(ici).length === 0 && aFaire(journal, ici).length === 0;
  }

  // La façon de jouer d'après, dans la même activité ; null quand elle est terminée.
  function porteSuivante(journal, evaluations, ici, m) {
    const p = portes(ici);
    const rang = p.indexOf(p.includes(m) ? m : sorte(m));
    const [apres, avant] = [p.slice(rang + 1), p.slice(0, rang)];
    if (evaluationsDe(ici).length === 0) return [...apres, ...avant].find((q) => aFaire(journal, ici).includes(q)) ?? null;
    const aPasser = (q) => { const e = evaluationDe(ici, q); return Boolean(e) && !E.valide(evaluations, e); };
    // Une façon sans évaluation (le flash le plus rapide, compter de dix en dix) se joue aussi, à son tour.
    const libre = (q) => {
      const e = evaluationDe(ici, q);
      const demandees = e ? [...e.portes, ...e.prets.map((l) => l[0])].map(sorte) : [];
      return q !== ECOUTE && !demandees.includes(sorte(q)) && !dejaReussie(journal, ici, q);
    };
    return apres.find((q) => aPasser(q) || libre(q)) ?? avant.find(aPasser) ?? null;
  }

  // Entre deux façons que l'évaluation demande, celle qu'on passerait sans la voir : « 34 + 25 » au CP, entre
  // « jusqu'à la dizaine suivante » et « tout mélangé ».
  function sauteePar(journal, ici, m, vers) {
    const p = portes(ici);
    const rang = (q) => p.indexOf(p.includes(q) ? q : sorte(q));
    const demandees = (evaluationDe(ici, m)?.prets ?? []).flat().map(sorte);
    return p.slice(rang(m) + 1, Math.max(rang(m) + 1, rang(vers))).find((q) => q !== ECOUTE && !demandees.includes(sorte(q)) && !dejaReussie(journal, ici, q));
  }

  // Par où commencer une activité : { porte } ou { evaluer }.
  function entree(journal, evaluations, classe, palier, activite) {
    const ici = { classe, palier, activite };
    const p = portes(ici);
    if (p[0] === ECOUTE && p.every((q) => !dejaReussie(journal, ici, q))) return { porte: ECOUTE };
    if (evaluationsDe(ici).length === 0) return { porte: aFaire(journal, ici)[0] ?? p[0] };
    for (const q of p) {
      const e = evaluationDe(ici, q);
      if (!e || E.valide(evaluations, e)) continue;
      if (!dejaReussie(journal, ici, q)) return { porte: q };
      if (E.prete(journal, e)) return { evaluer: e };
    }
    const reste = evaluationsDe(ici).find((e) => !E.valide(evaluations, e));
    return { porte: reste ? reste.prets.find((l) => !l.some((m) => reussie(journal, ici, m)))[0] : p.find((q) => q !== ECOUTE) };
  }

  // L'activité d'après : la suite du menu, puis ce qui y manque encore, puis les autres menus dans l'ordre.
  function activiteSuivante(journal, evaluations, classe, palier, activite) {
    const menus = M.groupes(palier, classe).map((menu) => ({ menu, liste: M.activites(palier, menu, classe) }));
    const rang = menus.findIndex(({ liste }) => liste.includes(activite));
    const { menu, liste } = menus[rang];
    const place = liste.indexOf(activite);
    const ordre = [{ menu, liste: [...liste.slice(place + 1), ...liste.slice(0, place)] }, ...menus.slice(rang + 1), ...menus.slice(0, rang)];
    for (const m of ordre) {
      const a = m.liste.find((x) => !finie(journal, evaluations, classe, palier, x));
      if (a !== undefined) return { menu: m.menu, activite: a, ...entree(journal, evaluations, classe, palier, a) };
    }
    return { niveau: true };
  }

  // Au bravo : { encore }, { evaluer }, { porte }, { menu, activite, porte ou evaluer }, ou { niveau } quand tout est fini.
  function apresBravo(journal, evaluations, classe, palier, activite, m) {
    const ici = { classe, palier, activite };
    if (activite === M.COMPTER) return activiteSuivante(journal, evaluations, classe, palier, activite);
    if (!reussie(journal, ici, m)) return { encore: true };
    const suite = E.ensuite(journal, evaluations, classe, palier, activite, m);
    if (suite?.evaluer) return suite;
    if (suite?.porte) return { porte: sauteePar(journal, ici, m, suite.porte) ?? suite.porte };
    const porte = porteSuivante(journal, evaluations, ici, m);
    return porte ? { porte } : activiteSuivante(journal, evaluations, classe, palier, activite);
  }

  // Après une évaluation réussie : la façon d'après, sinon l'activité d'après.
  function apresEvaluation(journal, evaluations, e) {
    const porte = porteSuivante(journal, evaluations, e, e.portes.at(-1));
    return porte ? { porte } : activiteSuivante(journal, evaluations, e.classe, e.palier, e.activite);
  }

  const api = { finie, entree, activiteSuivante, apresBravo, apresEvaluation, ECOUTE };
  if (typeof module === "object" && module.exports) module.exports = api;
  else global.MonBoulierChemin = api;
})(typeof globalThis === "object" ? globalThis : this);
