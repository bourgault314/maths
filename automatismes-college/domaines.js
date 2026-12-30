// Automatismes du collège — l'image et les couleurs de chaque titre.
// Les images viennent de icones-jour.js : elles changent chaque jour, les mêmes pour toute la classe et pour le professeur.
(function (root) {
  "use strict";
  const ETO = (f, c) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8z" fill="${f}" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const D = {
    "Nombres et calculs": { c: "#0b67b2", s: "#eaf5ff", i: "nombres" },
    "Calcul littéral": { c: "#7b42b4", s: "#f5edff", i: "litteral" },
    "Proportionnalité et fonctions": { c: "#c95d0c", s: "#fff2e7", i: "fonctions" },
    "Grandeurs et mesures": { c: "#067a8e", s: "#e6f7fa", i: "grandeurs" },
    "Espace et géométrie": { c: "#087f78", s: "#e8f8f5", i: "geometrie" },
    "Données et probabilités": { c: "#be3e68", s: "#fff0f5", i: "donnees" },
    "Programmes": { c: "#4f5fb3", s: "#eef0ff", i: "programmes" },
    "Pour aller plus loin": { c: "#6b7785", s: "#f2f3f5", ic: ETO("#e6ebef", "#6b7785") },
    "Pour préparer la seconde": { c: "#6a2fa0", s: "#f3ebfa", ic: ETO("#eadcf6", "#6a2fa0") }
  };
  const I = root.ICONES_TITRES(new Date()), de = n => D[n] || D["Pour aller plus loin"];
  // le découpage de l'image de géométrie porte un nom différent à chaque affichage ; l'image est resserrée sur son cadre
  let n = 0; const image = d => { if (d.ic) return d.ic; n += 1; return I[d.i].replace(/truchet-\d+/g, "truchet-t" + n).replace('viewBox="0 0 36 36"', 'viewBox="2.6 2.6 30.8 30.8" aria-hidden="true"'); };
  root.DOMAINES = { image: t => image(de(t)), style: t => `--a:${de(t).c};--s:${de(t).s}` };
})(window);
