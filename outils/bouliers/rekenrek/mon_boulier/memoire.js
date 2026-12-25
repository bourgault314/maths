/*
 * Mon boulier — la mémoire, à part du reste : les écrans ne connaissent que
 * MonBoulierMemoire. Aujourd'hui tout reste sur l'appareil ; pour passer au serveur
 * de suivi, c'est ce fichier-ci qui change.
 */
(function () {
  "use strict";

  const M = window.MonBoulier;
  const E = window.MonBoulierEvaluations;
  const REGLAGES = "mathsgo-mon-boulier";
  const JOURNAL = "mathsgo-mon-boulier-journal";
  const EVALUATIONS = "mathsgo-mon-boulier-evaluations";
  const CARTES = "mathsgo-mon-boulier-jour"; // la carte du nombre du jour, une par classe

  function lire(cle) {
    try { return window.localStorage.getItem(cle); } catch { return null; }
  }
  function ecrire(cle, texte) {
    try { window.localStorage.setItem(cle, texte); return true; } catch { return false; }
  }

  let journal = M.relireJournal(lire(JOURNAL));
  let evaluations = E.relire(lire(EVALUATIONS));

  let cartes = {};
  try { const lues = JSON.parse(lire(CARTES)); if (lues && typeof lues === "object") cartes = lues; } catch { /* une mémoire abîmée ne casse rien */ }

  function rangerJournal() {
    // Appareil plein : on laisse partir la moitié la plus ancienne. Sans mémoire du tout, le bilan dure le temps de la visite.
    if (!ecrire(JOURNAL, M.ecrireJournal(journal))) ecrire(JOURNAL, M.ecrireJournal(journal.slice(-Math.ceil(journal.length / 2))));
  }

  window.MonBoulierMemoire = {
    reglages: () => M.relire(lire(REGLAGES)),
    garderReglages: (reglages) => { ecrire(REGLAGES, JSON.stringify(reglages)); },
    reponses: () => journal,
    noterReponse(serie, contexte, valeur) { M.noter(journal, serie, contexte, valeur, Date.now()); rangerJournal(); },
    noterAide(serie, contexte) { M.noterAide(journal, serie, contexte, Date.now()); rangerJournal(); },
    noterCompte(classe, palier) { M.noterCompte(journal, classe, palier, Date.now()); rangerJournal(); },
    evaluations: () => evaluations,
    noterEvaluation(evaluation) { evaluations.push(evaluation); ecrire(EVALUATIONS, E.ecrire(evaluations)); },
    carteDuJour: (classe) => cartes[classe] ?? null, // telle quelle : jour.js vérifie sa forme
    noterCarteDuJour(classe, carte) { cartes[classe] = carte; ecrire(CARTES, JSON.stringify(cartes)); },
    toutEffacer() { journal = []; evaluations = []; cartes = {}; ecrire(CARTES, "{}"); rangerJournal(); ecrire(EVALUATIONS, "[]"); },
  };
})();
