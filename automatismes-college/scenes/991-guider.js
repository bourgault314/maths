// Des aides qui en disaient trop : elles guident, elles ne donnent plus la réponse (audit du 29/12/2026).
(function (root) {
  "use strict";
  const A = root.AUTO, S = root.SCENES, nb = A.nb, nu = A.nu;
  // retoucher une aide déjà là, par son nom
  const change = (cles, nom, f) => S.aide(cles, q => { q.aides = q.aides.map(a => nu(a.nom).replace(/\s+/g, " ") === nom ? f(a, q) || a : a); return null; });
  const cache = (d, vals) => vals.reduce((t, v) => t.split(`>${nb(v)}</text>`).join(">?</text>"), d);
  // Arrondir : les deux nombres ronds autour sont à trouver
  const bouts = (a, q) => { const v = q.cases[0], e = (q.erreurs || []).map(x => x[0]).filter(x => typeof x === "number"); const l = [...a.d.matchAll(/>([\d\u202f,]+)<\/text>/g)].map(m => +m[1].replace(/\u202f/g, "").replace(",", ".")); return { ...a, d: cache(a.d, [v, ...e, Math.min(...l), Math.max(...l)]) }; };
  change("DEC08a", "La bille", (a, q) => ({ ...bouts(a, q), t: "En bas : les deux nombres ronds les plus proches. Trouve-les, puis pose la bille." }));
  change("DEC08a", "La droite", (a, q) => ({ ...bouts(a, q), t: "Aux deux bouts : les nombres ronds juste avant et juste après. Lequel est le plus proche ?" }));
  // L'après-midi : l'heure de la question n'est pas écrite en bas
  change("GRA05a/1", "Après midi", (a, q) => { const h = q.cases[0], v = a.vue; return { ...a, vue: p => [h, h + 1].reduce((t, x) => t.split(`>${x}\u00a0h</text>`).join(">?</text>"), v(p)) }; });
})(typeof globalThis !== "undefined" ? globalThis : this);
