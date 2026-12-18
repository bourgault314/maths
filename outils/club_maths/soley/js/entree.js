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
   d'autre que lire l'adresse. Les ateliers ne le chargent jamais. */
(function (window) {
  "use strict";
  var entree = {billet: ""};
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
        else if (cle === "b") entree.billet = valeur;
        else if (morceaux[i]) reste.push(morceaux[i]);
      }
    }
  } catch (e) {}
  window.MATHSGO_ENTREE = entree;
  // L'élève qui arrive de son espace (un billet, ou son code déjà dans
  // l'onglet) a son en-tête dès le premier affichage : pas de pied, la flèche
  // vers Mon espace. Tant qu'on ne sait pas
  // QUI entre (un billet à échanger), la carte des mondes attend : ce pourrait
  // être la progression d'un autre élève. soley/js/suivi.js confirme ensuite.
  try {
    var codeOnglet = "";
    try { codeOnglet = window.sessionStorage.getItem("mathsgo-suivi-code") || ""; } catch (e) {}
    if (entree.billet || codeOnglet) {
      window.document.documentElement.className += " suivi-eleve";
      if (entree.billet) window.document.documentElement.className += " suivi-attente";
    }
  } catch (e) {}
  if (aEffacer || entree.billet) {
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
      if (/(^#|&)(code|fiche|b)=/.test(hash)) window.location.reload();
    });
  } catch (e) {}
})(window);
