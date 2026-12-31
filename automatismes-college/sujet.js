// Automatismes du collège — le sujet d'une évaluation pour un élève : le même
// calcul chez l'élève et chez le professeur. no : "e0", "e1"… ou "jour", puis "jour1", "jour2"… quand le professeur autorise à refaire : d’autres nombres.
(function (root) {
  "use strict"; const A = root.AUTO, EV = root.MATHSGO_DEFI_CALCUL_EVALUATION, T = EV.etoilesDeLaCarte(A.carte()).map(x => Object.assign(x, { etage: A.parId(x.module).classe })).sort((a, b) => a.etage - b.etage);
  root.ETOILES_EV = T;
  root.SUJET = (e, code, resume, no) => {
    if (/^jour/.test(no) && e.cle) no += "|" + e.cle; /* la clé du jour n’arrive chez l’élève qu’à l’ouverture */ const g = EV.graineEleve(e.graine, e.commune ? "tous" : code), choisies = e.etoiles && e.etoiles.length ? new Set(e.etoiles) : null, r = { sorte: e.sorte, de: e.de, a: e.a, taille: e.taille, calculs: e.calculs };
    const sac = choisies ? T.filter(x => choisies.has(x.module)) : EV.sacDe(T, EV.gagneesDe(resume), r), liste = choisies ? sac : EV.listeDe(sac, g, e.taille), pas = EV.passageDe(liste, EV.hacher(`${g}|${no}`), e.calculs, !!choisies), vus = new Map();
    return pas.map(x => { const n = vus.get(x.module) || 0, et = A.parId(x.module); vus.set(x.module, n + 1); const s = (A.hacher(`${g}|${no}|${x.module}`) + n) % et.sortes.length; return A.question(x.module, s, x.graine); });
  };
})(window);
