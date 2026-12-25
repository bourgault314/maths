// L'appli ouverte DANS Mon espace (24/12/2026, relecture de Codex : D1 et D3).
//
// Quand l'élève ouvre Mon espace par l'icône de son écran d'accueil, l'appli
// s'affiche dans un cadre plein écran (fenetre-applis.js, serveur de suivi).
// Sa flèche et « Se déconnecter » chargent Mon espace, qui referme le cadre.
// Réseau lent ou coupé, cette page n'arrivait pas : l'élève d'avant pouvait
// revenir par le geste « précédent », ou une page d'erreur prenait l'écran.
//
// Ce fichier prévient donc Mon espace DIRECTEMENT, sans réseau :
//  — la flèche touchée : l'adresse de retour (?retour=1) ;
//  — le code oublié par l'appli juste après un geste : ?oublier=1 ;
//  — un script de l'appli qui n'arrive pas : « ← Mon espace » reste dessus.
// Le chemin d'avant continue en même temps : si Mon espace n'écoute pas
// encore, rien ne change. Le message ne part que vers suivi.mathsgo.re et ne
// contient jamais le code. Hors du cadre, ce fichier ne fait rien.
(function () {
  "use strict";
  if (!window.parent || window.parent === window) return;
  var ESPACE = window.location.origin, VRAI = "https://suivi.mathsgo.re";
  var CLE = "mathsgo-suivi-code";
  var connecte = false;
  var canal = null;

  // Mon espace répond à « je suis là » par un canal, à cette page seule.
  window.addEventListener("message", function (evenement) {
    if (evenement.origin !== ESPACE || evenement.source !== window.parent) return;
    if (evenement.data && evenement.data.type === "mathsgo-fenetre-canal") canal = evenement.ports[0] || null;
  });
  function rentrer(adresse) {
    try { if (canal) canal.postMessage(adresse); } catch (_) {}
  }
  function aUnCode() {
    try { return Boolean(window.sessionStorage.getItem(CLE)); } catch (_) { return false; }
  }
  // L'appli avait un code et n'en a plus : l'élève s'est déconnecté.
  // (Une appli qui finit d'envoyer la dernière réponse lève
  // mathsgoDepartEnCours, puis lance « mathsgo-depart » : prévenir avant
  // fermerait le cadre, et l'envoi avec. On dit seulement que l'élève s'en va :
  // un « précédent » pendant ces deux secondes ne rouvre pas son espace.)
  function verifier() {
    if (window.mathsgoDepartEnCours) {
      if (connecte && !aUnCode()) {
        try { window.parent.postMessage({type: "mathsgo-fenetre-depart"}, ESPACE); } catch (_) {}
      }
      return;
    }
    if (aUnCode()) { connecte = true; return; }
    if (!connecte) return;
    connecte = false;
    rentrer("?oublier=1");
  }

  try { window.parent.postMessage({type: "mathsgo-fenetre-la"}, ESPACE); } catch (_) {}

  // La couleur du haut (25/12/2026). L'écran d'accueil de l'appli pose
  // --haut-menu dans son style ; les autres écrans, rien. Mon espace met cette
  // couleur derrière l'heure du téléphone. Dite seulement quand elle change.
  var couleur = "";
  var aVoir = false;
  function direLaCouleur() {
    aVoir = false;
    var neuve = window.getComputedStyle(document.documentElement).getPropertyValue("--haut-menu").trim();
    if (neuve === couleur) return;
    couleur = neuve;
    try { window.parent.postMessage({type: "mathsgo-fenetre-couleur", couleur: neuve}, ESPACE); } catch (_) {}
  }
  function regarder() {
    if (aVoir) return;
    aVoir = true;
    window.requestAnimationFrame(direLaCouleur);
  }
  if (typeof MutationObserver === "function") {
    new MutationObserver(regarder).observe(document, {subtree: true, childList: false, attributes: true, attributeFilter: ["class", "hidden"]});
    window.addEventListener("resize", regarder);
    window.addEventListener("load", regarder);
    regarder();
  }
  // Un script de l'appli en échec pendant l'ouverture : la page finit de se
  // charger quand même, sans marcher. (Pas après : l'élève travaille.)
  window.addEventListener("error", function (evenement) {
    var script = evenement.target;
    if (!script || script.tagName !== "SCRIPT" || document.readyState === "complete") return;
    if (String(script.src).indexOf(window.location.origin + "/") !== 0 || /\/compteur\.js/.test(script.src)) return;
    try { window.parent.postMessage({type: "mathsgo-fenetre-incomplete"}, ESPACE); } catch (_) {}
  }, true);
  ["click", "submit", "keydown"].forEach(function (type) {
    // Avant l'appli (elle avait un code ?), puis juste après elle.
    window.addEventListener(type, function () { verifier(); window.setTimeout(verifier, 0); }, true);
    window.addEventListener(type, verifier);
  });
  window.addEventListener("mathsgo-depart", verifier);
  window.addEventListener("pagehide", function () { window.mathsgoDepartEnCours = false; verifier(); });
  window.addEventListener("click", function (evenement) {
    var lien = evenement.target && evenement.target.closest ? evenement.target.closest("a[href]") : null;
    if (!lien || evenement.button !== 0 || lien.origin !== VRAI || lien.pathname !== "/") return;
    evenement.preventDefault();
    rentrer(lien.search + lien.hash);
  });
})();
