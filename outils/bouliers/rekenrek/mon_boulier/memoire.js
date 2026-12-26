/*
 * Mon boulier — la mémoire, à part du reste : les écrans ne connaissent que
 * MonBoulierMemoire. Sans compte, tout reste sur l'appareil. L'élève venu de Mon
 * espace a sa propre case, envoyée au serveur de suivi (parcours.js, suivi.js).
 */
(function () {
  "use strict";

  const M = window.MonBoulier;
  const P = window.MonBoulierParcours;
  const E = window.MonBoulierEvaluations;
  const REGLAGES = "mathsgo-mon-boulier";
  const REGLAGES_ELEVE = "mathsgo-mon-boulier-reglages";
  const JOURNAL = "mathsgo-mon-boulier-journal";
  const EVALUATIONS = "mathsgo-mon-boulier-evaluations";
  const CARTES = "mathsgo-mon-boulier-jour"; // la carte du nombre du jour, une par classe

  // Un exercice ouvert par le professeur depuis Ma classe : ni l'élève de l'onglet, ni l'appareil ; tout s'oublie en partant.
  const voir = window.MON_BOULIER_VOIR || null;

  function lire(cle) {
    if (voir) return null;
    try { return window.localStorage.getItem(cle); } catch { return null; }
  }
  function ecrire(cle, texte) {
    if (voir) return true;
    try { window.localStorage.setItem(cle, texte); return true; } catch { return false; }
  }

  let surChangement = () => {};
  const suivi = !voir && window.MonBoulierSuivi && P ? window.MonBoulierSuivi.creer({
    surRepere: () => { if (quiJoue() !== joueur) reprendre(); surChangement("repere"); },
    surParcours: () => { reprendre(); surChangement("parcours"); },
  }) : null;
  const suivie = () => Boolean(suivi && suivi.actif());

  // Venue de Mon espace, mais son lien a expiré : elle peut jouer, sans rien lire ni changer de ce que l'appareil garde à un autre.
  const inconnue = () => Boolean(suivi && !suivie() && (suivi.attente() || suivi.client?.entreeRefusee));
  const quiJoue = () => (suivie() ? "suivie" : inconnue() ? "inconnue" : "appareil");
  const surAppareil = (cle, texte) => inconnue() || ecrire(cle, texte);
  let joueur = "";
  let courante = null; // la ligne de la question en cours, voir retrouverCourante

  let journal = [];
  let evaluations = [];
  let cartes = {};
  function relireCartes() {
    try { const lues = JSON.parse(lire(CARTES)); return lues && typeof lues === "object" ? lues : {}; } catch { return {}; } // une mémoire abîmée ne casse rien
  }
  function reprendre() {
    if (joueur && joueur !== quiJoue()) courante = null; // la question en cours était à quelqu'un d'autre
    joueur = quiJoue();
    const parcours = suivie() ? suivi.lire() : null;
    const gardee = (cle) => (inconnue() ? null : lire(cle));
    journal = parcours ? P.lignes(parcours) : M.relireJournal(gardee(JOURNAL));
    evaluations = parcours ? P.evaluations(parcours) : E.relire(gardee(EVALUATIONS));
    cartes = parcours ? Object.fromEntries(M.CLASSES.map((_, c) => [c, P.carteDuJour(parcours, c)])) : inconnue() ? {} : relireCartes();
  }
  reprendre();

  function rangerJournal() {
    // Appareil plein : on laisse partir la moitié la plus ancienne. Sans mémoire du tout, le bilan dure le temps de la visite.
    if (!surAppareil(JOURNAL, M.ecrireJournal(journal))) ecrire(JOURNAL, M.ecrireJournal(journal.slice(-Math.ceil(journal.length / 2))));
  }
  // La ligne de la question en cours. Des réponses venues du serveur peuvent refaire le journal pendant que l'enfant
  // cherche : la ligne revient alors à la fin, où core.js note l'essai suivant.
  function retrouverCourante(serie) {
    if (serie.essais === 0 || !courante || journal.at(-1) === courante) return;
    const seconde = (l) => Math.floor(l.t / 1000);
    journal = journal.filter((l) => !(seconde(l) === seconde(courante) && l.a === courante.a && l.n === courante.n && l.m === courante.m));
    journal.push(courante);
  }
  // La dernière ligne du journal vient d'arriver, ou de recevoir une erreur de plus, ou l'aide.
  function garderDerniere() {
    courante = journal.at(-1);
    if (suivie()) suivi.ecrire(P.noter(suivi.lire(), journal.at(-1)));
    else rangerJournal();
  }
  // Les réglages d'une élève suivie sont les siens, pas ceux de la tablette.
  const cleReglages = () => (suivie() ? suivi.cleEleve(REGLAGES_ELEVE) : REGLAGES);

  window.MonBoulierMemoire = {
    voir: () => voir,
    reglages: () => M.relire(inconnue() ? null : lire(cleReglages())),
    garderReglages: (reglages) => { const cle = cleReglages(); if (cle) surAppareil(cle, JSON.stringify(reglages)); },
    reponses: () => journal,
    noterReponse(serie, contexte, valeur) { retrouverCourante(serie); M.noter(journal, serie, contexte, valeur, Date.now()); garderDerniere(); },
    noterAide(serie, contexte) { retrouverCourante(serie); M.noterAide(journal, serie, contexte, Date.now()); garderDerniere(); },
    noterCompte(classe, palier) { M.noterCompte(journal, classe, palier, Date.now()); garderDerniere(); },
    evaluations: () => evaluations,
    noterEvaluation(evaluation) {
      evaluations.push(evaluation);
      if (suivie()) suivi.ecrire(P.noterEvaluation(suivi.lire(), evaluation));
      else surAppareil(EVALUATIONS, E.ecrire(evaluations));
    },
    carteDuJour: (classe) => cartes[classe] ?? null, // telle quelle : jour.js vérifie sa forme
    // « cle » : la seule boîte que l'enfant vient de faire bouger.
    noterCarteDuJour(classe, carte, cle) {
      cartes[classe] = carte;
      if (suivie()) suivi.ecrire(P.noterCarte(suivi.lire(), classe, carte, Date.now(), cle));
      else surAppareil(CARTES, JSON.stringify(cartes));
    },
    toutEffacer() { if (suivie()) return; journal = []; evaluations = []; cartes = {}; surAppareil(CARTES, "{}"); rangerJournal(); surAppareil(EVALUATIONS, "[]"); },

    // Le suivi : une élève est-elle reconnue ; vient-elle de son espace (même si son lien a expiré) ; sa ligne ; le retour.
    suivie,
    deMonEspace: () => Boolean(suivi && (suivi.actif() || suivi.attente() || suivi.client.entreeRefusee)),
    dessinerRepere: (element) => { if (suivi) suivi.dessinerBloc(element); },
    adresseEspace: () => (suivi ? suivi.adresseEspace() : ""),
    // pret() quand on sait qui joue ; change("repere" ou "parcours") ensuite, à chaque nouvelle du serveur.
    demarrer(pret, change) {
      const attendre = Boolean(suivi && suivi.attente());
      if (!attendre) pret();
      surChangement = attendre ? () => {} : change;
      if (suivi) Promise.resolve(suivi.lancer()).then(() => { if (attendre) { reprendre(); surChangement = change; pret(); } });
    },
  };
})();
