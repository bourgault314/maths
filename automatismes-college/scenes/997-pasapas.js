// Le pas à pas de Gwenaël (AngleBarre, PythaBarre, ÉquaBarre) :
// les étapes se font DANS la barre (je réunis, je barre en haut et en bas, j'écris ce qui reste),
// et l'aide abstraite est une vraie rédaction (la phrase, l'égalité, je remplace, je calcule, je conclus).
// Les deux suivent les mêmes étapes. L'élève remplit ; la dernière étape reste pour lui.
(function (root) {
  "use strict";
  const A = root.AUTO, D = root.DESSINS, S = root.SCENES, C = D.C, NB = A.NB, nu = t => A.nu(t), X = "𝑥", ang = s => `<span class="ang">${s}</span>`, V = "\uE000", teinte = (s, k) => `<span class="ang" style="color:${k[1]}">${s}</span>`;
  const val = t => +String(t).replace(/[\u202f\u00a0 ]/g, "").replace(",", "."), nb = x => A.nb(A.arr(x)), nom = a => nu(a.nom).replace(/\s+/g, " ");
  const BL = [C.fBleu, C.bleu], VI = [C.fViolet, C.violet], OR = [C.fOrange, C.orange], VE = [C.fVert, C.vert], TOUT = ["#f1f5f9", C.encre];
  // ---------- la barre : des rangées de même largeur, collées ----------
  // un morceau : { n: longueur, t: texte, k: couleurs, barre: hachuré, case: numéro de la case à remplir }
  const HT = 34;
  const hachure = (x, y, w, h) => { let c = ""; for (let d = 9 - h; d < w; d += 9) { const a = Math.max(0, d), b = Math.min(w, d + h); if (b - a > 1) c += D.ligne(x + a, y + h - (a - d), x + b, y + h - (b - d), { c: "#94a3b8", w: 1.5 }); } return c; };
  const rangee = (y, L, larg, tot, v, actif, h = HT, mil = 170) => { let x = mil - larg / 2, c = ""; L.forEach(m => { const w = m.n / tot * larg, k = m.barre ? ["#eef2f6", "#7d93a3"] : m.k || BL, s = Math.max(11, Math.min(m.s || 16, w * (String(nu(m.t || "")).length < 3 ? .5 : .32)));
    // « 12² » écrit au-dessus de sa case, dans le même morceau
    if (m.case != null) { const a = m.case === actif, t = (v[m.case] ? String(v[m.case]).replace("-", "−") : "…") + (m.u || ""), e = m.sur ? 19 : m.av ? 20 : 0; c += `<g data-g="${m.case}" class="case-b" role="button" aria-label="Case à remplir">` + D.rect(x, y, w, h, { f: m.av ? k[0] : "#fff", c: k[1], w: 2 }) + (m.sur ? rangee(y, m.sur, w, m.n, v, -1, 21, x + w / 2) : m.av ? D.txt(x + w / 2, y + 12, m.av, { s: 15, halo: false }) : "") + D.rect(x + 3.5, y + 3.5 + e, w - 7, h - 7 - e, { f: a ? "#fff8dc" : "#fff", c: a ? C.bleu : "#9bb6cb", w: a ? 2.4 : 1.4 }) + D.txt(x + w / 2, y + e + (h - e) / 2, t, { s: Math.max(11, Math.min(17, (w - 8) / Math.max(1, t.length) * 1.7)), halo: false }) + "</g>"; }
    else { c += D.rect(x, y, w, h, { f: k[0], c: k[1], w: 2 }); if (m.barre) c += hachure(x, y, w, h); if (m.t != null && m.t !== "") c += D.txt(x + w / 2, y + h / 2, m.t, { s, halo: !!m.barre, c: m.barre ? "#5b7083" : m.ct || C.encre }); if (m.angle) { const l = s * 1.05, a = x + w / 2, b = y + h / 2 - s * .62; c += `<path d="M${a - l} ${b}L${a} ${b - 4}L${a + l} ${b}" fill="none" stroke="${C.encre}" stroke-width="1.6"/>`; } } x += w; }); return c; };
  const barre = (R, v = [], actif = -1, o = {}) => { const tot = R[0].reduce((s, m) => s + m.n, 0), h = o.h || HT; return D.svg(8 + (o.rangs || R.length) * h, R.map((L, i) => rangee(4 + i * h, L, 324, tot, v, actif, h)).join(""), "Schéma en barres"); };
  // une aide « à étapes » : lignes = [{ v, t, bouton, h, avant }], voir(k, v, actif) dessine la barre
  const etapes = (n, L, voir, fin, plus = {}) => ({ nom: n, geste: "etapes", lignes: L, barre: voir, d: voir ? voir(0, [], -1) : "", t: L[0].t, fin, ...plus });
  const place = (q, noms, a) => { const i = q.aides.findIndex(x => noms.includes(nom(x))); if (i < 0) q.aides.push(a); else q.aides[i] = a; };

  // ---------- la somme des angles d'un triangle ----------
  function angles(q) {
    const c = q.cases[0], tr = nu(q.gabarit).match(/[A-Z]{3}/)[0], e = nu(q.enonce), t = e.match(/([A-Z]{3}) = (\d+)° et ([A-Z]{3}) = (\d+)°/), m = nu(q.correction).match(/(\d+) \+ (\d+) =/), dr = nu(q.correction).match(/90 − (\d+) =/); let n1, n2, a, b;
    if (t) { [n1, a, n2, b] = [t[1], +t[2], t[3], +t[4]]; } else { const [x, y, z] = tr; n1 = z + x + y; n2 = x + z + y; if (m) { a = +m[1]; b = +m[2]; } else if (dr) { a = 90; b = +dr[1]; } else return; }
    if (a + b + c !== 180) return; const s = a + b, h = { h: 47 }, A1 = { n: a, t: a + "°", k: BL }, B1 = { n: b, t: b + "°", k: VI }, reste = { n: c, t: tr, angle: 1, k: OR, s: 15 }, tout = [{ n: 180, t: "180°", k: TOUT }], pris = { n: s, t: s + "°", barre: 1 };
    // 45° et 35° se réunissent : leur total prend leur place, puis on le barre en haut et en bas ; en haut s'écrit ce que l'élève tape
    const voir = (k, v, i) => k === 0 ? barre([tout, [{ n: s, case: 0, u: "°", k: BL, sur: [A1, B1] }, reste]], v, i, h) : k === 1 ? barre([tout, [{ n: s, t: s + "°", k: VI }, reste]], v, i, h) : barre([[pris, { n: c, t: "⟦0⟧", k: TOUT }], [pris, reste]], v, i, h);
    place(q, ["Schéma en barres"], etapes("Schéma en barres", [{ v: [s], t: "Je réunis les deux angles connus. Combien mesurent-ils ensemble ?", indice: `Ajoute ${a}° et ${b}°.` }, { v: [], bouton: `Barrer ${s}° en haut et en bas`, t: `Cette partie mesure ${s}°. Je l’enlève aux deux barres.` }], voir, "Combien de degrés reste-t-il en haut ?"));
    place(q, ["Calcul guidé", "Calcul"], { ...etapes("Calcul rédigé", [
      { h: `<span class="phr">La somme des trois angles d’un triangle fait ${V}°.</span>`, v: [180], t: "J’écris d’abord la propriété.", indice: "Mis bout à bout, les trois angles font un demi-tour." },
      { avant: [`${teinte(n1, BL)} + ${teinte(n2, VI)} + ${teinte(tr, OR)} = 180°`], h: `${V}° + ${V}° + ${teinte(tr, OR)} = 180°`, v: [a, b], t: "Je remplace les angles connus par leurs mesures.", indice: "La lettre du milieu donne le sommet de l’angle." },
      { h: `${V}° + ${teinte(tr, OR)} = 180°`, v: [s], t: "Je réunis les angles connus.", indice: `Ajoute ${a}° et ${b}°.` }], null, `J’enlève ${s}° : il reste l’angle cherché. Calcule, puis conclus.`, { dernier: `${teinte(tr, OR)} = 180° − ${s}°` }), redige: 1 });
  }
  S.aide(["GEO06a/0", "GEO06a/1", "GEO06a/2"], q => { angles(q); return null; });

  // ---------- Pythagore ----------
  function pyth(q) {
    const n = nu(q.gabarit).match(/^([A-Z])([A-Z])/), m = nu(q.correction).match(/= ([\d,\u202f]+)² ([+−]) ([\d,\u202f]+)² =/); if (!n || !m) return;
    const hyp = m[2] === "+", L = [...new Set([...String(q.dessin).matchAll(/>([A-Z])<\/text>/g)].map(z => z[1]))], tr = n[1] + n[2], u = val(m[1]), w = val(m[3]); if (L.length !== 3) return;
    const autre = L.find(z => !tr.includes(z)), dr = hyp ? autre : n[1], P = `Le triangle ${L.join("")} est rectangle en ${dr}, donc d’après le théorème de Pythagore :`, U = A.arr(u * u), W = A.arr(w * w), R = A.arr(hyp ? U + W : U - W), q2 = z => nb(z) + "²";
    if (hyp) { const h = { n: R, t: tr + "²", k: OR }, c1 = dr + n[1], c2 = dr + n[2];
const voir = (k, v, i) => k === 0 ? barre([[h], [{ n: U, case: 0, av: q2(u), k: BL }, { n: W, case: 1, av: q2(w), k: VI }]], v, i, { h: 50 }) : k === 1 ? barre([[h], [{ n: R, case: 0, k: OR, sur: [{ n: U, t: nb(U), k: BL }, { n: W, t: nb(W), k: VI }] }]], v, i, { h: 50 }) : barre([[h], [{ n: R, t: nb(R), k: OR }]], v, i, { h: 50 });
      place(q, ["Schéma en barres"], etapes("Schéma en barres", [{ v: [U, W], t: "En haut, le carré de l’hypoténuse. En bas, les deux autres carrés. Calcule-les.", indice: `${q2(u)}, c’est ${nb(u)} × ${nb(u)}.` }, { v: [R], t: "Je réunis les deux carrés. Combien en tout ?" }], voir, `${tr}² = ${nb(R)}. Quelle longueur, multipliée par elle-même, donne ${nb(R)} ?`));
      place(q, ["Calcul guidé", "Calcul"], { ...etapes("Calcul rédigé", [{ avant: [`<span class="phr">${P}</span>`, `${tr}² = ${c1}² + ${c2}²`], h: `${tr}² = ${V}² + ${V}²`, v: [u, w], t: "Je remplace les longueurs connues.", indice: "Lis chaque longueur sur la figure." }, { h: `${tr}² = ${V} + ${V}`, v: [U, W], t: "Je calcule chaque carré.", indice: `${q2(u)}, c’est ${nb(u)} × ${nb(u)}.` }, { h: `${tr}² = ${V}`, v: [R], t: "J’ajoute." }], null, `Quelle longueur, fois elle-même, donne ${nb(R)} ?`, { dernier: `${tr} = ${A.rac(nb(R))}` }), redige: 1 });
    } else { const hy = n[2] + autre, k1 = dr + autre, reste = { n: R, t: tr + "²", k: OR };
      const voir = (k, v, i) => k === 0 ? barre([[{ n: U, case: 0, av: q2(u), k: TOUT }], [{ n: W, case: 1, av: q2(w), k: BL }, reste]], v, i, { h: 50 }) : k === 1 ? barre([[{ n: U, t: nb(U), k: TOUT }], [{ n: W, t: nb(W), k: BL }, reste]], [], -1, { h: 50 }) : barre([[{ n: W, t: nb(W), barre: 1 }, k === 2 ? { n: R, case: 0, k: TOUT } : { n: R, t: nb(R), k: TOUT }], [{ n: W, t: nb(W), barre: 1 }, reste]], v, i, { h: 50 });
      place(q, ["Schéma en barres"], etapes("Schéma en barres", [{ v: [U, W], t: "En haut, le carré de l’hypoténuse. Calcule les deux carrés connus.", indice: `${q2(u)}, c’est ${nb(u)} × ${nb(u)}.` }, { v: [], bouton: `Barrer ${nb(W)} en haut et en bas`, t: `Je garde seulement ${tr}². J’enlève ${nb(W)} aux deux barres.` }, { v: [R], t: "Combien reste-t-il en haut ?" }], voir, `${tr}² = ${nb(R)}. Quelle longueur, multipliée par elle-même, donne ${nb(R)} ?`));
      place(q, ["Calcul guidé", "Calcul"], { ...etapes("Calcul rédigé", [{ avant: [`<span class="phr">${P}</span>`, `${hy}² = ${k1}² + ${tr}²`], h: `${V}² = ${V}² + ${tr}²`, v: [u, w], t: "Je remplace les longueurs connues.", indice: "Lis chaque longueur sur la figure." }, { h: `${V} = ${V} + ${tr}²`, v: [U, W], t: "Je calcule chaque carré.", indice: `${q2(u)}, c’est ${nb(u)} × ${nb(u)}.` }, { h: `${tr}² = ${nb(U)} − ${nb(W)} = ${V}`, v: [R], t: `J’enlève ${nb(W)} de chaque côté.` }], null, `Quelle longueur, fois elle-même, donne ${nb(R)} ?`, { dernier: `${tr} = ${A.rac(nb(R))}` }), redige: 1 });
    }
  }
  S.aide(["GEO13a/0", "GEO13b/0"], q => { pyth(q); return null; });

  // ---------- les équations : un autre exemple, car la question demande justement l'étape ----------
  const suite = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  // les égalités, l'une sous l'autre, le signe = toujours à la même place ; entre deux, ce que je fais des deux côtés
  const lignesEq = (L, y0, k, s = 16) => { let y = y0, c = ""; L.slice(0, k).forEach((l, i) => { const der = i === k - 1; if (l.op) { c += D.txt(76, y - 1, l.op + " ↓", { s: 14, c: C.bleu }) + D.txt(264, y - 1, "↓ " + l.op, { s: 14, c: C.bleu }); y += 20; } const co = l.fin && der ? C.vert : der ? C.encre : "#5b7083"; c += D.txt(158, y, l.g, { s, a: "end", c: co }) + D.txt(170, y, "=", { s, c: der ? C.bleu : "#5b7083" }) + D.txt(182, y, l.d, { s, a: "start", c: co }); y += 23; }); return c; };
  function equation(q) {
    const t = nu(q.enonce) + nu(q.dessin || ""), moins = /𝑥 ?−/.test(t), n = (t.match(/(\d+)𝑥/) || [])[1]; let a, b, x;
    if (moins) [a, b, x] = n === "4" ? [5, 2, 4] : [4, 3, 6]; else [a, b, x] = n === "8" ? [5, 4, 7] : [8, 6, 9];
    const T = a * x, r = moins ? T - b : T + b, xs = (z, o = {}) => suite(a, () => ({ n: x, t: z, k: z === X ? OR : VE, ...o })), H = 34;
    const op1 = `${moins ? "+" : "−"} ${b}`, lignesDe = dec => [{ g: `${a}${X} ${moins ? "−" : "+"} ${b}`, d: `${r}` }, ...(moins || !dec ? [] : [{ g: `${a}${X} + ${b}`, d: `${T} + ${b}` }]), { op: op1, g: `${a}${X}`, d: `${T}` }, { op: `÷ ${a}`, g: X, d: `${x}`, fin: 1 }], EQ = lignesDe(true), EC = lignesDe(false);
    const Z = (R, k) => D.svg(4 + 2 * H + (moins ? 114 : 138), R.map((L, i) => rangee(4 + i * H, L, 324, moins ? T : r, [], -1, H)).join("") + lignesEq(EQ, 4 + 2 * H + 18, k), "Schéma en barres");
    const n9 = suite(a, () => ({ n: x, t: String(x), k: TOUT })), bb = { n: b, t: String(b), k: BL }, bx = { ...bb, barre: 1 };
    const vues = moins ? [
      [Z([[{ n: r, t: String(r), k: TOUT }, bx], xs(X)], 1), `Un exemple : ${a}${X} − ${b} = ${r}. J’ai enlevé ${b} aux ${a}${X} : il reste ${r}.`],
      [Z([[{ n: r, t: String(r), k: TOUT }, bb], xs(X)], 1), `J’ajoute ${b} pour remettre ce qui manque. Les ${a}${X} sont de nouveau entiers.`],
      [Z([[{ n: T, t: String(T), k: TOUT }], xs(X)], 2), `En haut, ${r} + ${b} = ${T}. Donc ${a}${X} = ${T}.`],
      [Z([n9, xs(X)], 3), `Je partage ${T} en ${a} parts égales : ${T} ÷ ${a} = ${x}.`],
      [Z([n9, xs(String(x))], 3), `Chaque ${X} vaut ${x}. Je vérifie : ${a} × ${x} − ${b} = ${r}.`]
    ] : [
      [Z([[{ n: r, t: String(r), k: TOUT }], [...xs(X), bb]], 1), `Un exemple : ${a}${X} + ${b} = ${r}. En bas, ${a} fois ${X}, puis ${b}. En haut, ${r}.`],
      [Z([[{ n: T, t: String(T), k: TOUT }, bb], [...xs(X), bb]], 2), `${r} − ${b} = ${T}, donc ${r} = ${T} + ${b}. Je vois ${b} aussi en haut.`],
      [Z([[{ n: T, t: String(T), k: TOUT }, bx], [...xs(X), bx]], 3), `J’enlève ${b} des deux côtés. Il reste ${a}${X} = ${T}.`],
      [Z([[...n9, bx], [...xs(X), bx]], 4), `Je partage ${T} en ${a} parts égales : chaque ${X} vaut ${x}.`]
    ];
    place(q, ["Schéma en barres"], { nom: "Schéma en barres", d: "", t: "", vues });
    const Y = k => D.svg(150, lignesEq(EC, 20, k, 19) + (k > 3 ? D.txt(170, 138, `${a} × ${x} ${moins ? "−" : "+"} ${b} = ${r} : c’est vrai.`, { s: 15, c: C.vert }) : ""), "Une équation résolue ligne par ligne");
    q.aides.push({ nom: "Calcul rédigé", d: "", t: "", vues: [[Y(1), "Un exemple. J’écris l’équation."], [Y(2), `${moins ? `On a enlevé ${b} à ${a}${X}. J’ajoute ${b}` : `On a ajouté ${b} à ${a}${X}. J’enlève ${b}`} de chaque côté.`], [Y(3), `${a} fois ${X} : je divise par ${a} de chaque côté.`], [Y(4), `Je vérifie, puis je conclus : la solution est ${x}. À toi, avec ton équation.`]] });
  }
  S.aide(["LIT14a/0", "LIT14a/1"], q => { equation(q); return null; });
  S.pasBarre = { barre, etapes, place, angles, pyth, equation };
})(typeof globalThis !== "undefined" ? globalThis : this);
