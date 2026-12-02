/* maths&go — Évaluations nationales : les réglages de l'appli (lot EN11, 02/12/2026). Un seul endroit, lu par l'accueil
   et par l'écran d'un test.
   masques : les tests cachés. Un test masqué disparaît de l'accueil (son titre de groupe aussi s'il reste seul) et son
   adresse ramène à l'accueil. Pour masquer le test académique de 3e : masques: ["3e-academique"] ; pour le remettre :
   masques: []. Rien d'autre à toucher. */
(function (racine) {
  "use strict";
  racine.EN_REGLAGES = { masques: [] };
})(typeof window !== "undefined" ? window : globalThis);
