// Les schémas en barres de Gwenaël, avec les nombres de la question.
(function (root) {
  "use strict";
  const A = root.AUTO, D = root.DESSINS, S = root.SCENES, C = D.C, nu = t => A.nu(t), co = q => nu(q.correction);
  // la barre de Pythagore : en haut le carré de l'hypoténuse, dessous les deux autres carrés bout à bout
  const carre = t => (+t.replace(",", ".")) ** 2;
  const pyth = q => {
    const t = co(q); let m = t.match(/([\d,]+)²\s*([+−])\s*([\d,]+)²/), n = m && [m[1], m[3]];
    if (!m) { m = t.match(/²\s*=\s*(\d+)\s*([+−])\s*(\d+)/); if (!m) return null; n = [m[1], m[3]].map(x => String(Math.sqrt(+x))); if (n.some(x => /\./.test(x))) return null; }
    const plus = m[2] === "+", a = carre(n[0]), b = carre(n[1]);
    return { nom: "Schéma en barres", d: plus ? D.modele([["", [[a, n[0] + "²"], [b, n[1] + "²"]], "?"]]) : D.modele([["", [[b, n[1] + "²"], [a - b, "?", "o"]], n[0] + "²"]]),
      t: plus ? "En haut : le carré de l’hypoténuse. En bas : les deux autres carrés, bout à bout." : "En haut : le carré de l’hypoténuse. En bas : les deux autres carrés. Lequel manque ?" };
  };
  S.aide(["GEO12b/0", "GEO13a/0", "GEO13b/0", "GEO13c/0", "GEO13d/0"], q => pyth(q), { place: 1 });
  S.aide("GEO12a/1", () => ({ nom: "Schéma en barres", d: D.modele([["", [[16, "côté²"], [9, "côté²"]], "hypoténuse²"]]), t: "La barre du haut est aussi longue que les deux du bas réunies. Quel côté va en haut ?" }), { place: 1 });

  // un demi, c'est cinq dixièmes ; un quart, c'est vingt-cinq centièmes
  S.aide(["FRA01c/0", "FRA01c/1"], q => {
    if (/quart/.test(co(q))) { let c = ""; for (let i = 0; i < 100; i += 1) c += D.rect(100 + 14 * (i % 10), 8 + 14 * Math.floor(i / 10), 14, 14, { f: i % 10 < 5 && i < 50 ? C.fOrange : "#fff", c: "#9bb6cb", w: 1 }); return { nom: "Le carré de cent cases", d: D.svg(156, c + D.rect(100, 8, 140, 140, { w: 2.4 }) + D.ligne(170, 8, 170, 148, { w: 2.4 }) + D.ligne(100, 78, 240, 78, { w: 2.4 }), "Un carré de cent cases, coupé en quatre"), t: "Le grand carré vaut 1. Il a 100 petites cases : chacune vaut 0,01. Combien de cases dans un quart ?" }; }
    if (!/\d,\d/.test(S.nu(q.enonce + " " + (q.gabarit || "") + " " + (q.correction || "") + " " + (q.choix || []).join(" ")))) return null;
    let c = D.txt(20, 10, "1 unité, coupée en deux", { a: "start", s: 13, c: C.gris }) + D.rect(20, 20, 150, 34, { f: C.fOrange, c: C.orange, w: 2 }) + D.rect(170, 20, 150, 34, { c: C.orange, w: 2 }) + D.txt(95, 37, "un demi", { s: 15, halo: false }) + D.txt(20, 74, "la même unité, coupée en dix", { a: "start", s: 13, c: C.gris }); for (let i = 0; i < 10; i += 1) c += D.rect(20 + 30 * i, 84, 30, 34, { f: i < 5 ? C.fBleu : "#fff", c: C.bleu, w: 1.6 }); return { nom: "Couper en dix", d: D.svg(126, c + D.ligne(170, 14, 170, 62, { c: C.violet, w: 2.4, d: "5 4" }) + D.ligne(170, 82, 170, 124, { c: C.violet, w: 2.4, d: "5 4" }), "Un demi et des dixièmes"), t: "Combien de dixièmes dans un demi ?" };
  }, { place: 1 });
})(globalThis);
