/* Solèy — l'entrée de l'élève venu de son espace (étape 2 du branchement au
   serveur de suivi, 18/12/2026). Premier script du <head> de soley.html, SANS
   defer : il passe avant que la page ne se dessine. Repris du <head> de Coffres
   magiques (coffres_magiques_solo.html), en JavaScript ancien (pas de const,
   pas d'URLSearchParams) : quoi qu'il arrive au reste, le billet sort de la
   barre d'adresse avant tout. Un fichier plutôt qu'un script dans la page :
   soley.html n'a aucun script incorporé (tests/soley-public.test.mjs).

   L'espace élève ouvre le jeu avec un BILLET (#b=…, usage unique, deux
   minutes), jamais le code ; soley/js/parcours.js l'échange ensuite contre le
   code. Le code ne doit apparaître dans AUCUNE adresse : une adresse reste dans
   l'historique et s'affiche quand la page est projetée. Un #code= ou un #fiche=
   tapé à la main n'ouvre rien : il est seulement effacé.

   Sans billet ni code dans l'onglet (le visiteur), ce script ne fait rien
   d'autre que lire l'adresse et l'onglet. Les ateliers ne le chargent jamais. */
(function (window) {
  "use strict";
  // present : l'adresse portait un paramètre « b », même vide (correctif de la
  // relecture Codex n°1, point 2, 18/12/2026) : une entrée par billet a
  // commencé, quelle que soit sa valeur. Un billet vide est une entrée
  // REFUSÉE, jamais « pas d'entrée » (qui reprendrait l'ancien code).
  var entree = {billet: "", present: false};
  var reste = [];
  var aEffacer = false;
  try {
    var brut = String(window.location.hash || "").replace(/^#/, "");
    if (brut) {
      var morceaux = brut.split("&");
      for (var i = 0; i < morceaux.length; i++) {
        var egal = morceaux[i].indexOf("=");
        var cle = egal < 0 ? morceaux[i] : morceaux[i].slice(0, egal);
        var valeur = egal < 0 ? "" : morceaux[i].slice(egal + 1);
        try { cle = decodeURIComponent(cle); valeur = decodeURIComponent(valeur); } catch (e) {}
        if (cle === "code" || cle === "fiche") aEffacer = true;
        else if (cle === "b") { entree.present = true; if (!entree.billet) entree.billet = valeur; }
        else if (morceaux[i]) reste.push(morceaux[i]);
      }
    }
  } catch (e) {}
  window.MATHSGO_ENTREE = entree;
  // Une entrée par billet est une entrée NEUVE (point 2 de la relecture Codex,
  // 18/12/2026) : l'identité que l'onglet gardait (code, prénom, dernier
  // geste, réglages de la classe) s'efface ICI, AVANT que l'adresse soit
  // nettoyée. Sinon, un rechargement pendant le chargement des scripts
  // trouvait une adresse propre et l'ancien code : le jeu s'ouvrait au nom de
  // l'élève précédent. La marque « mathsgo-soley-entree » dit qu'une entrée a
  // commencé dans cet onglet : rechargé avant l'échange, le jeu sait qu'il
  // n'est pas chez un visiteur (une entrée inachevée est refusée, jamais la
  // sauvegarde de l'appareil). soley/js/parcours.js l'efface quand le billet
  // a donné un code ; « Se déconnecter » vide tout l'onglet (?sortie=1).
  var codeOnglet = "";
  var marque = "";
  try {
    var onglet = window.sessionStorage;
    if (entree.present) {
      onglet.removeItem("mathsgo-suivi-code");
      onglet.removeItem("mathsgo-suivi-identite");
      onglet.removeItem("mathsgo-suivi-dernier-geste");
      onglet.removeItem("mathsgo-soley-reglages");
      onglet.setItem("mathsgo-soley-entree", "1");
    }
    codeOnglet = onglet.getItem("mathsgo-suivi-code") || "";
    marque = onglet.getItem("mathsgo-soley-entree") || "";
  } catch (e) {}
  // L'élève qui arrive de son espace (un billet, ou son code déjà dans
  // l'onglet) a son en-tête dès le premier affichage : pas de pied, la flèche
  // vers Mon espace. Tant qu'on ne sait pas
  // QUI entre (un billet à échanger), la carte des mondes attend : ce pourrait
  // être la progression d'un autre élève. soley/js/suivi.js confirme ensuite.
  // Relecture Codex n°2 (C2, bloquant, 18/12/2026) : sous un code DÉJÀ dans
  // l'onglet aussi, la carte attend la première lecture du serveur (« Chargement… ») —
  // une victoire gagnée sur la case de l'appareil pendant que le serveur
  // répondait était effacée par une restauration du professeur. Le visiteur
  // n'attend jamais.
  try {
    if (entree.present || codeOnglet || marque) {
      window.document.documentElement.className += " suivi-eleve";
      if (entree.billet || codeOnglet) window.document.documentElement.className += " suivi-attente";
    }
  } catch (e) {}
  // Le serveur du suivi va répondre avant la carte : on ouvre la connexion tout de
  // suite, pendant que les scripts arrivent (23/12/2026). Jamais pour le visiteur.
  try {
    if (entree.billet || codeOnglet) {
      var lien = window.document.createElement("link");
      lien.rel = "preconnect";
      lien.href = "https://suivi.mathsgo.re";
      lien.crossOrigin = "anonymous";
      window.document.head.appendChild(lien);
    }
  } catch (e) {}
  if (aEffacer || entree.present) {
    try {
      window.history.replaceState(null, "", window.location.pathname
        + window.location.search + (reste.length ? "#" + reste.join("&") : ""));
    } catch (e) {}
  }
  // Un lien #b= posé sur une page DÉJÀ ouverte n'est pas un nouveau document :
  // ce script ne rejouerait pas. On recharge.
  try {
    window.addEventListener("hashchange", function () {
      var hash = String(window.location.hash || "");
      if (/(^#|&)(code|fiche|b)(=|&|$)/.test(hash)) window.location.reload();
    });
  } catch (e) {}
})(window);
