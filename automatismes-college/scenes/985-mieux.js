// Deux aides ajoutées après la dernière relecture : chercher soi-même le carreau, et ne pas confondre « toujours 3 » et « 3 fois ».
(function (root) {
  "use strict";
  const D = root.DESSINS, S = root.SCENES, C = D.C, { ph, dire, glisse, jeu } = S, NB = "\u00a0", nu = q => S.nu([].concat(q.enonce).join(" ")), virg = x => String(Math.round(x * 100) / 100).replace(".", ",");
  const T = (x, y, t, o = {}) => D.txt(x, y, t, { s: 14, halo: false, ...o }), G = (x, y, t, o = {}) => T(x, y, t, { a: "start", ...o }), pg = (a, b) => (b ? pg(b, a % b) : a);

  // les deux longueurs de l'énoncé, à couper en carreaux entiers : l'élève essaie, le reste se voit
  S.aide("GEO13d/0", q => {
    const N = (nu(q).match(/\d+(?:,\d+)?/g) || []).map(t => +t.replace(",", ".")); if (N.length !== 2) return null;
    const dix = N.some(x => x % 1), un = NB + (/\d cm/.test(nu(q)) ? "cm" : "m"), [a, b] = N.map(x => Math.round(x * (dix ? 10 : 1))).sort((x, y) => y - x), g = pg(a, b), v = x => virg(x / (dix ? 10 : 1)) + un; if (g < 2) return null;
    const ch = [...new Set([g, ...[2, 3, 4, 5, 6, 7, 10, 20].filter(x => x !== g && x < b && a / x < 31)])].slice(0, 4).sort((x, y) => x - y); if (ch.length < 3) return null;
    const L = 290, barre = (y, l, t) => { const w = L * l / a, n = t ? Math.floor(l / t) : 0, c = L * (t || 0) / a; let s = D.rect(24, y, w, 28, { f: "#fff", c: C.encre, w: 2 }); for (let i = 0; i < n; i += 1) s += D.rect(24 + i * c, y, c, 28, { f: C.fBleu, c: C.bleu, w: 1.4 }); if (t && l % t) s += D.rect(24 + n * c, y, w - n * c, 28, { f: C.fOrange, c: C.orange, w: 1.8 }); return s; };
    const bon = t => t && !(a % t) && !(b % t);
    const moins = /−/.test(S.nu(q.correction)), A1 = a / g, B1 = b / g;
    // le bon carreau trouvé : le triangle, mesuré en carreaux
    const trianglE = () => { const h = moins ? Math.sqrt(A1 * A1 - B1 * B1) : B1, l = moins ? B1 : A1, k = Math.min(150 / l, 104 / h), x = 26, y = 122, X = x + l * k, Y = y - h * k; return D.svg(146, D.chemin([[x, y], [X, y], [X, Y]], { f: C.fBleu, c: C.encre, w: 2.4 }) + D.chemin([[X - 10, y], [X - 10, y - 10], [X, y - 10]], { ouvert: 1, c: C.rouge, w: 2 }) + D.ligne(x, y, X, Y, { c: C.violet, w: 4 }) + T((x + X) / 2, y + 14, l) + (moins ? G(X + 8, (y + Y) / 2, "?", { s: 17, c: C.orange }) : G(X + 8, (y + Y) / 2, B1)) + T((x + X) / 2 - 14, (y + Y) / 2 - 12, moins ? A1 : "?", { s: moins ? 14 : 17, c: moins ? C.violet : C.orange }) + G(212, 34, `1 carreau : ${v(g)}`, { s: 13 }) + G(212, 62, "en carreaux :", { s: 13 }) + G(212, 86, moins ? `?² = ${A1}² − ${B1}²` : `?² = ${A1}² + ${B1}²`, { s: 16, c: C.orange }), "Le triangle mesuré en carreaux"); };
    return jeu("Chercher le carreau", 0, t => t === g ? trianglE() : D.svg(146, G(24, 14, v(a) + (bon(t) ? ` : ${a / t} carreaux` : "")) + barre(24, a, t) + G(24, 82, v(b) + (bon(t) ? ` : ${b / t} carreaux` : "")) + barre(92, b, t), "Deux longueurs coupées en carreaux"), (t, k) => +k, t => (!t ? "Voici tes deux longueurs. Choisis un carreau qui les remplit toutes les deux, sans reste." : !bon(t) ? "Il reste un morceau orange : ce carreau ne convient pas. Essaie-en un autre." : t < g ? "Pas de reste. Mais il existe un carreau plus grand, avec moins de carreaux." : `${v(a)}, c’est ${A1} carreaux ; ${v(b)}, c’est ${B1} carreaux. ${moins ? "L’hypoténuse est connue : à son carré, j’enlève le carré de l’autre côté." : "L’hypoténuse manque : j’ajoute les deux carrés."} Trouve « ? » en carreaux, puis reviens aux ${/cm/.test(un) ? "centimètres" : "mètres"}.`), { boutons: ch.map(t => [String(t), v(t)]), essai: ch });
  }, { place: 2 });

  // une sortie constante n'est pas une multiplication
  S.aide("FON06a/0", q => !(q.multi || q.choix || []).some(t => /↦\s*−?\d+$/.test(S.nu(t).trim())) ? null : glisse("Toujours 3, ou 3 fois ?", p => {
    const n = p < .3 ? 1 : p < .6 ? 2 : 4, u = 18, bl = (y, k, c, f) => Array.from({ length: k }, (_, i) => D.rect(92 + i * u, y, u, 26, { f, c, w: 1.6 })).join("");
    return D.svg(132, G(8, 16, `𝑥 = ${n}`, { s: 16 }) + G(8, 48, "𝑥 ↦ 3𝑥", { s: 16, c: C.bleu }) + bl(34, 3 * n, C.bleu, C.fBleu) + G(8, 92, "𝑥 ↦ 3", { s: 16, c: C.orange }) + bl(78, 3, C.orange, C.fOrange) + G(92, 122, n > 1 ? `en haut ${3 * n}, en bas encore 3` : "en haut 3, en bas 3", { s: 14 }), "Trois fois x, et toujours trois");
  }, dire([0, "Un exemple : « 3 fois 𝑥 » en haut, « toujours 3 » en bas. Pour 𝑥 = 1, les deux donnent 3."], [.3, "𝑥 double. En haut, le résultat double. En bas, rien ne bouge."], [.6, "Linéaire : 𝑥 est toujours multiplié par un même nombre, même négatif, et rien n’est ajouté. En bas, le résultat ne dépend pas de 𝑥."]), { duree: 5500 }), { place: 2 });
})(typeof globalThis !== "undefined" ? globalThis : this);
