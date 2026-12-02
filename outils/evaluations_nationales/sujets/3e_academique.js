/* maths&go — Test académique d'automatismes de 3e, académie de La Réunion (lot EN11, 02/12/2026).
   33 questions à quatre choix, passation de novembre 2026 (restitution Grist de l'espace « maths-ac-reunion »). Les
   questions reprennent la liste indicative des automatismes du DNB (codes N1, E1, O2, P1, A1… gardés dans `code`).
   Numéros et lettres A-D : ceux de Grist (ceux des statistiques) ; à l'écran, questions et réponses se mélangent à chaque
   passage (lot EN-M), comme sur la plateforme académique. Le bilan est rangé dans l'ordre de Grist.
   Chaque question a sa version officielle (le texte de Grist ; l'élève lit l'énoncé SANS la description entre parenthèses
   de Grist, la figure suffit — choix de Gwenaël du 02/12) et son jumeau strict (même compétence, même difficulté, mêmes
   pièges ; seuls les nombres, les noms et la présentation changent : CONCEPTION-jumeaux-EN11.md). Les explications des
   pièges sont celles de Grist, avec les nombres du jumeau ; cinq ont été tournées pour la vue prof (Q3 A,
   C, D et Q18 D : « l'élève … » ; Q24 A : sans « s'il », règle du 08/11 ; liste dans la notice du lot). L'académie ne donne pas de repères : pas de groupe au bilan. */
(function (racine) {
  "use strict";
  const { nb, frac, lettre, svg, MOINS, de } = racine.EN;

  const c = (html, juste, erreur) => ({ html, juste: Boolean(juste), erreur: erreur || "" });
  const AUTO = (notion, libelle) => ({ appli: "Automatismes", notion, libelle, url: `/automatismes/?notions=${notion}&nombre=8` });
  const rel = (x) => (x < 0 ? MOINS + nb(Math.abs(x)) : nb(x));
  const dec = (x) => nb(String(Math.round(x * 1e6) / 1e6).replace(".", ","));
  const pos = (x) => (x < 0 ? `(${rel(x)})` : rel(x)); // un relatif négatif dans un calcul : entre parenthèses
  const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
  const pw = (b, e) => `${b}<sup>${e}</sup>`;
  const distincts = (choix) => new Set(choix.map((x) => x.html.replace(/<[^>]+>/g, ""))).size === choix.length;
  const LETTRES = ["x", "x", "a", "n", "t", "y"];
  const L = (l) => lettre(l);
  // Monôme « k·l » comme sur une copie : 1·x → x.
  const mono = (k, l) => `${k === 1 ? "" : k}${L(l)}`;
  const EN_LETTRES = { 2: "deux", 3: "trois", 4: "quatre", 5: "cinq" };

  // ---------- Figures (redessinées d'après les captures du questionnaire élève ; le style des autres tests) ----------
  const TRAIT = "#1d2733", GRIS = "#8a96a3", QUADRI = "#c9cfd6";
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const txt = (x, y, t, taille = 16, ancre = "middle", extra = "") => `<text x="${f1(x)}" y="${f1(y)}" font-size="${taille}" text-anchor="${ancre}"${/ fill=/.test(extra) ? "" : ` fill="${TRAIT}"`}${extra}>${t}</text>`;
  const seg = (A, B, l = 1.8, coul = TRAIT, extra = "") => `<line x1="${f1(A[0])}" y1="${f1(A[1])}" x2="${f1(B[0])}" y2="${f1(B[1])}" stroke="${coul}" stroke-width="${l}"${extra}/>`;
  const GRAS = ' font-weight="700"';
  function fleche(pointe, dir, t = 9) {
    const n = Math.hypot(dir[0], dir[1]), dx = dir[0] / n, dy = dir[1] / n, px = -dy, py = dx;
    const p1 = [pointe[0] - dx * t * 1.5 + px * t * 0.6, pointe[1] - dy * t * 1.5 + py * t * 0.6];
    const p2 = [pointe[0] - dx * t * 1.5 - px * t * 0.6, pointe[1] - dy * t * 1.5 - py * t * 0.6];
    return `<polygon points="${[pointe, p1, p2].map((p) => p.map(f1).join(",")).join(" ")}" fill="${TRAIT}"/>`;
  }
  // Un point : une croix (règle de Gwenaël, pas de rond).
  const croix = ([x, y], r = 7, l = 2.6) => seg([x - r, y - r], [x + r, y + r], l) + seg([x - r, y + r], [x + r, y - r], l);
  const unit = (A, B) => { const d = [B[0] - A[0], B[1] - A[1]], n = Math.hypot(d[0], d[1]); return [d[0] / n, d[1] / n]; };
  function angleDroit(S, P, Q, t = 14) {
    const a = unit(S, P), b = unit(S, Q);
    const p1 = [S[0] + a[0] * t, S[1] + a[1] * t], p2 = [p1[0] + b[0] * t, p1[1] + b[1] * t], p3 = [S[0] + b[0] * t, S[1] + b[1] * t];
    return `<polyline points="${[p1, p2, p3].map((p) => p.map(f1).join(",")).join(" ")}" fill="none" stroke="${TRAIT}" stroke-width="1.5"/>`;
  }
  function trait(A, B, k = 8) { // codage d'une longueur : un petit trait au milieu
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], u = unit(A, B), n = [-u[1], u[0]];
    return seg([M[0] - n[0] * k, M[1] - n[1] * k], [M[0] + n[0] * k, M[1] + n[1] * k], 1.8);
  }
  const triangle = (pts) => `<polygon points="${pts.map((p) => p.map(f1).join(",")).join(" ")}" fill="none" stroke="${TRAIT}" stroke-width="2.4" stroke-linejoin="miter"/>`;
  const LEGENDE = "La figure n’est pas dessinée en vraie grandeur.";
  // Nom d'un sommet, écarté du centre du triangle.
  function nomSommet(S, G, nom, d = 22) {
    const u = unit(G, S);
    return txt(S[0] + u[0] * d, S[1] + u[1] * d + 7, nom, 22, "middle", GRAS);
  }
  // Tourne (quart de tour k fois) et retourne un triangle, puis le place dans un cadre l × h (marge m).
  function placer(pts, quarts, miroir, l, h, m) {
    let P = pts.map(([x, y]) => [miroir ? -x : x, y]);
    for (let k = 0; k < quarts; k++) P = P.map(([x, y]) => [-y, x]);
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
    const e = Math.min((l - 2 * m) / (Math.max(...xs) - Math.min(...xs)), (h - 2 * m) / (Math.max(...ys) - Math.min(...ys)));
    const ox = (l - (Math.max(...xs) - Math.min(...xs)) * e) / 2, oy = (h - (Math.max(...ys) - Math.min(...ys)) * e) / 2;
    return P.map(([x, y]) => [ox + (x - Math.min(...xs)) * e, oy + (y - Math.min(...ys)) * e]);
  }

  // Q15 — droite graduée (pas 0,5), un point sur une graduation.
  function droiteGraduee(lo, hi, m, nom) {
    const W = 440, x0 = 26, x1 = 400, y = 52, k = (x1 - x0) / (hi - lo), X = (v) => x0 + (v - lo) * k;
    let s = seg([10, y], [428, y], 2) + fleche([432, y], [1, 0]);
    for (let v = lo; v <= hi + 1e-9; v += 0.5) {
      const entier = Math.abs(v - Math.round(v)) < 1e-9, h = entier ? 10 : 6;
      s += seg([X(v), y - h], [X(v), y + h], entier ? 2 : 1.6);
      if (entier) s += txt(X(v), y + 32, rel(Math.round(v)), 18);
    }
    s += croix([X(m), y], 8, 3) + txt(X(m), y - 18, nom, 18, "middle", GRAS);
    return svg(W, 96, s, `Droite graduée de ${rel(lo)} à ${rel(hi)} ; le point ${nom} est placé sur une graduation`);
  }

  // Q16 — repère de −4 à 4 et de −3 à 3, un point à un nœud du quadrillage.
  function repere(px, py, nom) {
    const u = 40, xmin = -4, xmax = 4, ymin = -3, ymax = 3, ox = 26 - xmin * u, oy = 30 + ymax * u;
    const X = (v) => ox + v * u, Y = (v) => oy - v * u;
    let s = "";
    for (let i = xmin; i <= xmax; i++) s += seg([X(i), Y(ymax)], [X(i), Y(ymin)], 1, QUADRI);
    for (let j = ymin; j <= ymax; j++) s += seg([X(xmin), Y(j)], [X(xmax), Y(j)], 1, QUADRI);
    s += seg([X(xmin) - 10, oy], [X(xmax) + 14, oy], 2.2) + fleche([X(xmax) + 20, oy], [1, 0]);
    s += seg([ox, Y(ymin) + 10], [ox, Y(ymax) - 14], 2.2) + fleche([ox, Y(ymax) - 20], [0, -1]);
    s += txt(X(xmax) + 18, oy + 22, "𝑥", 17) + txt(ox + 16, Y(ymax) - 10, "𝑦", 17, "start");
    for (let i = xmin; i <= xmax; i++) if (i) s += txt(X(i), oy + 20, rel(i), 14);
    for (let j = ymin; j <= ymax; j++) if (j) s += txt(ox - 7, Y(j) + 5, rel(j), 14, "end");
    s += txt(ox - 7, oy + 20, "0", 14, "end");
    s += croix([X(px), Y(py)], 8, 3) + txt(X(px) - 10, Y(py) - 16, nom, 18, "middle", GRAS);
    return svg(380, 310, s, `Repère gradué de ${rel(xmin)} à ${xmax} et de ${rel(ymin)} à ${ymax} ; le point ${nom} est placé à un nœud du quadrillage`);
  }

  // Q17 — triangle rectangle et isocèle d'après le codage, dessiné « pas isocèle à l'œil ».
  function triangleCode(noms, quarts, miroir) {
    // S (angle droit), P, Q : SP dessiné plus long que SQ (280 contre 210), comme sur le sujet.
    const [S, P, Q] = placer([[0, 0], [280, 0], [0, -210]], quarts, miroir, 380, 290, 44);
    const G = [(S[0] + P[0] + Q[0]) / 3, (S[1] + P[1] + Q[1]) / 3];
    const s = triangle([S, P, Q]) + angleDroit(S, P, Q, 18) + trait(S, Q) + trait(S, P)
      + nomSommet(S, G, noms[0]) + nomSommet(P, G, noms[1]) + nomSommet(Q, G, noms[2]) + txt(190, 312, LEGENDE, 14);
    return svg(380, 324, s, `Triangle ${noms.join("")} : un angle droit codé en ${noms[0]}, les côtés ${noms[0]}${noms[1]} et ${noms[0]}${noms[2]} codés de même longueur`);
  }

  // Q23 — hexagone régulier ABCDEF de centre O (six triangles équilatéraux), toujours le même.
  const HEXA = "ABCDEF";
  function hexagone() {
    const cx = 170, cy = 135, r = 100, ang = (i) => ((60 + 60 * i) * Math.PI) / 180; // A à 60°, B à 120°… F à 0°
    const P = [...HEXA].map((_, i) => [cx + r * Math.cos(ang(i)), cy - r * Math.sin(ang(i))]);
    let s = `<polygon points="${P.map((p) => p.map(f1).join(",")).join(" ")}" fill="#fff4c2" stroke="${TRAIT}" stroke-width="2.2" stroke-linejoin="miter"/>`;
    for (const p of P) s += seg([cx, cy], p, 1.8);
    [...HEXA].forEach((n, i) => { s += txt(cx + (r + 22) * Math.cos(ang(i)), cy - (r + 22) * Math.sin(ang(i)) + 7, n, 20, "middle", GRAS); });
    s += txt(cx, cy - 20, "O", 19, "middle", `${GRAS} stroke="#fff4c2" stroke-width="6" paint-order="stroke"`);
    return svg(340, 270, s, "Hexagone régulier ABCDEF de centre O, partagé en six triangles équilatéraux");
  }

  // Q24 — triangle rectangle, deux côtés de l'angle droit donnés, le troisième demandé.
  function triangleRectangle(noms, a, b, quarts, miroir) {
    // noms : [sommet de l'angle droit, extrémité du côté a, extrémité du côté b]. Le dessin suit à peu près les longueurs.
    const ra = Math.max(0.7, Math.min(1.45, a / b));
    const [R, X, Y] = placer([[0, 0], [0, -220 * Math.min(1, ra)], [220 * Math.min(1, 1 / ra), 0]], quarts, miroir, 340, 300, 54);
    const G = [(R[0] + X[0] + Y[0]) / 3, (R[1] + X[1] + Y[1]) / 3];
    const cote = (A, B, t) => { const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], u = unit(G, M); return txt(M[0] + u[0] * 20, M[1] + u[1] * 20 + 7, t, 20); };
    const s = triangle([R, X, Y]) + angleDroit(R, X, Y, 18) + nomSommet(R, G, noms[0]) + nomSommet(X, G, noms[1]) + nomSommet(Y, G, noms[2])
      + cote(R, X, String(a)) + cote(R, Y, String(b)) + cote(X, Y, "?") + txt(170, 322, LEGENDE, 14);
    return svg(340, 334, s, `Triangle ${noms.join("")} rectangle en ${noms[0]} ; ${noms[0]}${noms[1]} = ${a}, ${noms[0]}${noms[2]} = ${b}, la longueur ${noms[1]}${noms[2]} est demandée`);
  }

  // Q29 — quatre graphiques (grille 0..4 × 0..3), une droite rouge chacun.
  function quatreGraphiques(droites) {
    // Correctif EN11 (Codex, 02/12) : au téléphone, les graduations étaient à moins de 10 px. Figure resserrée (480 au lieu
    // de 520 de large) et nombres plus grands : environ 14 px sur un écran de 390 px.
    const gw = 236, gh = 200, u = 44, v = 40;
    let s = "";
    droites.forEach(([[a1, b1], [a2, b2]], k) => {
      const ox = 32 + (k % 2) * gw, oy = 170 + Math.floor(k / 2) * gh, X = (x) => ox + x * u, Y = (y) => oy - y * v;
      s += seg([X(0) - 6, oy], [X(4) + 18, oy], 1.8) + fleche([X(4) + 24, oy], [1, 0], 7);
      s += seg([ox, oy + 6], [ox, Y(3) - 14], 1.8) + fleche([ox, Y(3) - 20], [0, -1], 7);
      for (let i = 1; i <= 4; i++) s += seg([X(i), oy - 4], [X(i), oy + 4], 1.5) + txt(X(i), oy + 24, String(i), 19);
      for (let j = 1; j <= 3; j++) s += seg([ox - 4, Y(j)], [ox + 4, Y(j)], 1.5) + txt(ox - 9, Y(j) + 7, String(j), 19, "end");
      s += txt(ox - 9, oy + 24, "0", 19, "end");
      s += seg([X(a1), Y(b1)], [X(a2), Y(b2)], 3, "#b3261e");
      s += txt(ox + 12, Y(3) - 16, `Situation ${k + 1}`, 19, "start", GRAS);
    });
    return svg(480, 406, s, `Quatre graphiques numérotés de 1 à 4, une droite dans chacun`);
  }

  // Q32 — script Scratch (programme de calcul « − a » puis « × b »).
  function scratch(a, b) {
    const h = 44, gap = 4, larg = (t, taille = 17) => t.length * taille * 0.53;
    // Correctif EN11 (Codex, 02/12) : les couleurs de Scratch, foncées pour que le texte blanc se lise (contraste ≥ 4,5:1 ;
    // il était de 1,8 à 2,4:1). Les familles restent reconnaissables : événements, capteurs, variables, apparence, opérateurs.
    const SOMBRE = { "#9a6a00": "#7a5300", "#1f6f94": "#175675", "#b35400": "#8a4100", "#6b3fd6": "#5230ad" };
    const bloc = (y, w, coul, dedans, chapeau) => `<rect x="10" y="${y}" width="${f1(w)}" height="${h}" rx="${chapeau ? 14 : 6}" fill="${coul}" stroke="${SOMBRE[coul]}" stroke-width="1.5"/>` + dedans;
    const mot = (x, y, t) => txt(x, y + 28, t, 18, "start", ' fill="#ffffff" font-weight="700"');
    const pastille = (x, y, t, fond = "#ffffff", coul = TRAIT, bord = "none") => {
      const w = larg(t) + 22;
      return [`<rect x="${f1(x)}" y="${y + 8}" width="${f1(w)}" height="28" rx="14" fill="${fond}" stroke="${bord}"/>` + txt(x + w / 2, y + 28, t, 17, "middle", ` fill="${coul}"`), w];
    };
    const variable = (x, y, t) => {
      const w = larg(t) + 26;
      return [`<rect x="${f1(x)}" y="${y + 8}" width="${f1(w)}" height="28" rx="5" fill="#8a4100"/>` + txt(x + 10, y + 28, t + " ▾", 17, "start", ' fill="#ffffff" font-weight="700"'), w + 12];
    };
    let y = 10, s = "";
    s += bloc(y, 270, "#9a6a00", mot(22, y, "quand") + `<path d="M86,${y + 12} v22 M86,${y + 12} h14 l-3 5 l3 5 h-14" stroke="#1f7a1f" stroke-width="2.5" fill="#4cbf56"/>` + mot(110, y, "est cliqué"), true);
    y += h + gap;
    const [p, pw1] = pastille(118, y, "Choisir un nombre");
    s += bloc(y, 118 + pw1 + 110, "#1f6f94", mot(22, y, "demander") + p + mot(118 + pw1 + 10, y, "et attendre"));
    y += h + gap;
    for (const contenu of ["reponse", ["−", a], ["*", b]]) {
      const [v, vw] = variable(86, y, "Résultat");
      let x = 86 + vw, dedans = mot(22, y, "mettre") + v + mot(x, y, "à"), fin;
      x += 22;
      if (contenu === "reponse") {
        const [q, w] = pastille(x, y, "réponse", "#1f6f94", "#ffffff", "#a9d6ec");
        dedans += q; fin = x + w;
      } else {
        const [op, n] = contenu;
        const [q, w] = pastille(x + 6, y, "Résultat", "#b35400", "#ffffff", "#ffd2a8");
        const [qn, wn] = pastille(x + 6 + w + 30, y, String(n));
        const gw = 6 + w + 30 + wn + 6;
        dedans += `<rect x="${f1(x)}" y="${y + 5}" width="${f1(gw)}" height="34" rx="17" fill="#2e7d32" stroke="#1f5c22"/>` + q
          + txt(x + 6 + w + 15, y + 28, op, 18, "middle", ' fill="#ffffff" font-weight="700"') + qn;
        fin = x + gw;
      }
      s += bloc(y, fin + 4, "#b35400", dedans);
      y += h + gap;
    }
    const [q1, w1] = pastille(166, y, "Le programme de calcul donne");
    const [q2, w2] = pastille(166 + w1 + 34, y, "Résultat", "#b35400", "#ffffff", "#ffd2a8");
    const gw = 166 + w1 + 34 + w2 + 8 - 64;
    const dedans = mot(22, y, "dire") + `<rect x="64" y="${y + 5}" width="${f1(gw)}" height="34" rx="17" fill="#2e7d32" stroke="#1f5c22"/>`
      + txt(76, y + 28, "regroupe", 17, "start", ' fill="#ffffff" font-weight="700"') + q1 + txt(166 + w1 + 17, y + 28, "et", 17, "middle", ' fill="#ffffff" font-weight="700"') + q2;
    const largeur = 64 + gw + 2;
    s += bloc(y, largeur, "#6b3fd6", dedans);
    return svg(Math.round(largeur) + 24, y + h + 12, s, `Script Scratch : quand le drapeau est cliqué, demander « Choisir un nombre », mettre Résultat à réponse, mettre Résultat à Résultat − ${a}, mettre Résultat à Résultat * ${b}, dire « Le programme de calcul donne » et Résultat`);
  }

  // Q33 — feuille de tableur : une colonne d'étiquettes (ou non), deux colonnes de nombres, la colonne du résultat ;
  // la case demandée (vide) est encadrée.
  const COL = "ABCDE";
  function tableur(colonnes, lignes, cible) {
    // colonnes : [{ titre, valeurs:[…] }] (dans l'ordre à partir de A) ; lignes : nombre de lignes de données ; cible : [col, ligne].
    const W0 = 46, largeurs = colonnes.map((col) => Math.max(96, Math.round(Math.max(...[col.titre, ...col.valeurs.map(String)].map((t) => t.length)) * 9 + 22)));
    const xs = [10, 10 + W0];
    largeurs.forEach((w) => xs.push(xs[xs.length - 1] + w));
    const ys = [10, 52];
    for (let j = 0; j <= lignes; j++) ys.push(ys[ys.length - 1] + 48);
    const fond = "#eef1f8", X = xs[xs.length - 1], Yb = ys[ys.length - 1];
    let s = `<rect x="${xs[0]}" y="${ys[0]}" width="${X - xs[0]}" height="${Yb - ys[0]}" fill="#ffffff"/>`;
    s += `<rect x="${xs[0]}" y="${ys[0]}" width="${X - xs[0]}" height="${ys[1] - ys[0]}" fill="${fond}"/>`;
    s += `<rect x="${xs[0]}" y="${ys[0]}" width="${W0}" height="${Yb - ys[0]}" fill="${fond}"/>`;
    const [cc, cl] = cible, cadre = (remplir) => `<rect x="${xs[cc + 1] + 1.5}" y="${ys[cl] + 1.5}" width="${xs[cc + 2] - xs[cc + 1] - 3}" height="${ys[cl + 1] - ys[cl] - 3}" fill="${remplir ? "#eef8ef" : "none"}" stroke="#2e7d32" stroke-width="3"/>`;
    s += cadre(true);
    for (const x of xs) s += seg([x, ys[0]], [x, Yb], 1.2, GRIS);
    for (const y of ys) s += seg([xs[0], y], [X, y], 1.2, GRIS);
    colonnes.forEach((col, i) => {
      const mx = (xs[i + 1] + xs[i + 2]) / 2;
      s += txt(mx, 38, COL[i], 18, "middle", GRAS) + txt(mx, ys[1] + 31, col.titre, 17);
      col.valeurs.forEach((v, j) => { if (v !== "") s += txt(mx, ys[j + 2] + 31, String(v), 17); });
    });
    for (let j = 1; j <= lignes + 1; j++) s += txt((xs[0] + xs[1]) / 2, ys[j] + 31, String(j), 18, "middle", GRAS);
    s += cadre(false);
    const nomCible = COL[cc] + cl;
    return svg(X + 10, Yb + 10, s, `Feuille de calcul : en ligne 1, ${colonnes.map((col, i) => `${col.titre} en ${COL[i]}1`).join(", ")} ; la case ${nomCible} est vide et encadrée`);
  }

  // ---------- Les 33 questions (numéros et lettres de Grist) ----------
  const Q = [];
  const NOMS_POINTS = ["M", "N", "P", "R", "K", "T", "E", "G"];
  const TRIANGLES = [["A", "B", "C"], ["P", "Q", "R"], ["R", "S", "T"], ["E", "F", "G"], ["M", "N", "P"], ["I", "J", "K"], ["K", "L", "M"]];
  const unDe = (r, liste) => r.parmi(liste);

  // ===== Nombres et calculs =====
  // Q1 (N1) — 1,5 = 3/2
  Q.push({
    num: 1, domaine: "NC", code: "N1", competence: "Écrire un nombre décimal sous forme de fraction",
    entrainement: AUTO("NC08", "Écritures d’un même nombre"),
    generer(r, officiel) {
      const k = officiel ? 1 : r.parmi([2, 3, 4, 6, 7, 8, 9]);
      return {
        enonce: `Le nombre ${k},5 s’écrit aussi …`,
        choix: [
          c(frac(k, 5), false, `Juxtapose les deux chiffres de l’écriture décimale : lit « ${k},5 » comme « ${k} sur 5 ».`),
          c(frac(1, 2), false, `Ne garde que la partie décimale 0,5 = 1/2, ou confond ${k},5 et 0,5.`),
          c(frac(2 * k + 1, 2), true),
          c(frac(`${k}5`, 100), false, `Écrit ${k},5 comme « ${k}5 centièmes » : confusion entre ${k},5 et 0,${k}5 (rang de la virgule).`),
        ],
      };
    },
  });

  // Q2 (N1) — 2/5 = 0,4
  const FRACS_Q2 = [[1, 5], [4, 5], [1, 4], [1, 8]];
  Q.push({
    num: 2, domaine: "NC", code: "N1", competence: "Donner l’écriture décimale d’une fraction",
    entrainement: AUTO("NC08", "Écritures d’un même nombre"),
    generer(r, officiel) {
      const [a, b] = officiel ? [2, 5] : r.parmi(FRACS_Q2);
      return {
        enonce: `La fraction ${frac(a, b)} s’écrit aussi :`,
        choix: [
          c(dec(b / a), false, `Divise le dénominateur par le numérateur (${b} ÷ ${a} = ${dec(b / a)}) : lit la fraction à l’envers.`),
          c(dec(a / b), true),
          c(`0,${a}${b}`, false, `Écrit « ${a} sur ${b} » comme « 0,${a}${b} » : juxtapose numérateur et dénominateur après la virgule${officiel ? " (ou confond avec 1/4)" : ""}.`),
          c(`${b},${a}`, false, `Juxtapose dénominateur et numérateur : ${b},${a} ; la fraction n’est pas vue comme un quotient.`),
        ],
      };
    },
  });

  // Q3 (N1) — écriture scientifique de 0,0048
  Q.push({
    num: 3, domaine: "NC", code: "N1", competence: "Donner l’écriture scientifique d’un nombre inférieur à 1",
    entrainement: AUTO("NC16", "Notation scientifique"),
    generer(r, officiel) {
      let m = 4, n = 8, e = 3;
      if (!officiel) do { m = r.entier(1, 9); n = r.entier(1, 9); e = r.parmi([3, 4]); } while (m === 4 && n === 8 && e === 3);
      const nombre = `0,${"0".repeat(e - 1)}${m}${n}`;
      return {
        enonce: `Quelle est l’écriture scientifique de ${nombre} ?`,
        choix: [
          c(`${m}${n} × ${pw(10, MOINS + (e + 1))}`, false, `Donne une écriture égale au nombre, mais non scientifique : le coefficient ${m}${n} dépasse 10.`),
          c(`${m},${n} × ${pw(10, MOINS + e)}`, true),
          c(`${m},${n} × ${pw(10, e)}`, false, "Inverse le signe de l’exposant : le nombre est inférieur à 1, mais la puissance choisie l’agrandit."),
          c(`${m},${n} × ${pw(10, MOINS + (e + 1))}`, false, "Compte un rang de trop en décalant la virgule."),
        ],
      };
    },
  });

  // Q4 (N2) — le plus grand de quatre négatifs
  Q.push({
    num: 4, domaine: "NC", code: "N2", competence: "Comparer des nombres relatifs décimaux",
    entrainement: AUTO("NC02", "Comparer des nombres"),
    generer(r, officiel) {
      let k = 3, a = 8, b = 5, cc = 5;
      if (!officiel) do { k = r.entier(1, 6); a = r.entier(3, 9); b = r.entier(1, 9); cc = r.entier(1, 9); } while (k === 3 && a === 8 && b === 5 && cc === 5);
      const A = `${MOINS}${k},${a}`, B = `${MOINS}${k},${a - 1}${b}`, C = `${MOINS}${k},${a - 1}`, D = `${MOINS}${k},${a - 2}${cc}`;
      return {
        enonce: "Quel nombre est le plus grand ?",
        choix: [
          c(A, false, "Compare les valeurs absolues et conserve leur ordre au lieu de l’inverser."),
          c(B, false, `Peut privilégier ${a - 1}${b} comme une partie entière indépendante, sans comparer les nombres complets.`),
          c(C, false, `Peut conclure que ${C} dépasse ${D} parce que son écriture a moins de chiffres décimaux.`),
          c(D, true),
        ],
      };
    },
  });

  // Q5 (N3) — −5 + 3 × (−2)
  Q.push({
    num: 5, domaine: "NC", code: "N3", competence: "Calculer avec des relatifs en respectant les priorités",
    entrainement: AUTO("NC07", "Priorités opératoires"),
    generer(r, officiel) {
      let a = 5, b = 3, k = 2, ch;
      do {
        if (!officiel) { a = r.entier(2, 9); b = r.entier(2, 5); k = r.entier(2, 5); }
        ch = [
          c(rel(-a - b * k), true),
          c(rel((a - b) * k), false, `Calcule de gauche à droite : (${MOINS}${a} + ${b}) × (${MOINS}${k}) = ${rel((a - b) * k)}.`),
          c(rel(b * k - a), false, `Rend le produit positif : ${MOINS}${a} + ${b * k} = ${rel(b * k - a)}.`),
          c(rel(a + b * k), false, `Effectue ${a} + ${b} × ${k} en supprimant tous les signes négatifs.`),
        ];
      } while (!officiel && (!(a > b && b * k > a) || !distincts(ch) || (a === 5 && b === 3 && k === 2)));
      return { enonce: `Calculer ${MOINS}${a} + ${b} × (${MOINS}${k}).`, choix: ch };
    },
  });

  // Q6 (N3) — 2 + 3 × 10²
  Q.push({
    num: 6, domaine: "NC", code: "N3", competence: "Calculer avec une puissance en respectant les priorités",
    entrainement: AUTO("NC07", "Priorités opératoires"),
    generer(r, officiel) {
      let a = 2, b = 3;
      if (!officiel) do { a = r.entier(2, 9); b = r.entier(2, 9); } while (a === b || (a === 2 && b === 3));
      return {
        enonce: `Calculer ${a} + ${b} × 10².`,
        choix: [
          c(nb((a + b) * 100), false, `Additionne avant de multiplier : (${a} + ${b}) × 10² = ${nb((a + b) * 100)}.`),
          c(nb(a + 20 * b), false, `Lit 10² comme 10 × 2 = 20 : ${a} + ${b} × 20 = ${nb(a + 20 * b)} (confusion carré / double).`),
          c(nb(a + 100 * b * b), false, `Élève le produit ${b} × 10 au carré : ${a} + ${10 * b}² = ${nb(a + 100 * b * b)} (la puissance n’est pas appliquée en premier).`),
          c(nb(a + 100 * b), true),
        ],
      };
    },
  });

  // Q7 (N5) — 3/4 + 1/8
  const ADD_Q7 = [];
  for (const b of [3, 4, 5]) for (let a = 1; a < b; a++) for (let cc = 1; cc < 2 * b; cc += 2)
    if (pgcd(a, b) === 1 && pgcd(cc, 2 * b) === 1 && 2 * a + cc < 2 * b && pgcd(2 * a + cc, 2 * b) === 1 && !(a === 3 && b === 4 && cc === 1)
      // Correctif EN11 (vérification Codex du 02/12) : les quatre réponses ont quatre VALEURS différentes (1/4 + 1/8 donnait
      // 3/12 et 2/8, deux pièges qui valent 1/4).
      && new Set([(a + cc) / (3 * b), (a + cc) / (2 * b), (2 * a + cc) / (2 * b), (2 * a + cc) / (3 * b)].map((v) => v.toFixed(9))).size === 4) ADD_Q7.push([a, b, cc]);
  Q.push({
    num: 7, domaine: "NC", code: "N5", competence: "Additionner deux fractions (un dénominateur multiple de l’autre)",
    entrainement: AUTO("NC11", "Additionner et soustraire des fractions"),
    generer(r, officiel) {
      const [a, b, cc] = officiel ? [3, 4, 1] : r.parmi(ADD_Q7);
      return {
        enonce: `Calculer ${frac(a, b)} + ${frac(cc, 2 * b)}`,
        choix: [
          c(frac(a + cc, 3 * b), false, "Additionne les numérateurs et les dénominateurs séparément."),
          c(frac(a + cc, 2 * b), false, `Choisit ${2 * b} comme dénominateur commun sans transformer le numérateur ${a}.`),
          c(frac(2 * a + cc, 2 * b), true),
          c(frac(2 * a + cc, 3 * b), false, `Transforme correctement ${a} en ${2 * a}, mais additionne encore les dénominateurs ${b} et ${2 * b}.`),
        ],
      };
    },
  });

  // Q8 (N6) — 25 % de 80
  Q.push({
    num: 8, domaine: "NC", code: "N6", competence: "Calculer 25 % d’une quantité",
    entrainement: AUTO("PF03", "Pourcentage d’une quantité"),
    generer(r, officiel) {
      const N = officiel ? 80 : r.parmi([40, 60, 120, 160, 200, 240, 400]);
      return {
        enonce: `Combien valent 25 % de ${N} ?`,
        choix: [
          c(nb(N / 4), true),
          c(nb(N - 25), false, `Soustrait 25 à ${N}, comme si le pourcentage était une quantité.`),
          c(nb(25 * N), false, `Calcule 25 × ${N} en oubliant la division par 100.`),
          c(nb(N + 25), false, `Ajoute 25 à ${N}, comme si le pourcentage était une quantité à ajouter.`),
        ],
      };
    },
  });

  // Q9 (N7) — 12²
  Q.push({
    num: 9, domaine: "NC", code: "N7", competence: "Calculer le carré d’un nombre",
    entrainement: AUTO("NC14", "Carrés, cubes et racines carrées"),
    generer(r, officiel) {
      const n = officiel ? 12 : r.parmi([6, 7, 8, 9, 11]);
      return {
        enonce: `Quelle est la valeur de ${n}² ?`,
        choix: [
          c(String(2 * n), false, `Interprète le carré comme le double : ${n} × 2.`),
          c(`${n}2`, false, "Accole le chiffre de l’exposant à l’écriture de la base."),
          c(nb(n * n), true),
          c(String(10 * n), false, `Confond ${n}² avec le produit familier ${n} × 10.`),
        ],
      };
    },
  });

  // Q10 (N8) — 2 109 divisible par 3
  Q.push({
    num: 10, domaine: "NC", code: "N8", competence: "Utiliser les critères de divisibilité",
    entrainement: AUTO("NC17", "Critères de divisibilité et exemples"),
    generer(r, officiel) {
      let chiffres = [2, 1, 0, 9];
      if (!officiel) {
        let somme;
        do {
          const autre = r.entier(1, 9), d1 = r.entier(1, 9);
          chiffres = r.suivant() < 0.5 ? [d1, 0, autre, 9] : [d1, autre, 0, 9];
          somme = chiffres.reduce((x, y) => x + y, 0);
        } while (somme % 3 !== 0 || somme % 9 === 0 || chiffres.join("") === "2109");
      }
      const N = Number(chiffres.join("")), S = chiffres.reduce((x, y) => x + y, 0);
      return {
        enonce: `Le nombre ${nb(N)} est divisible…`,
        choix: [
          c("par 5.", false, "Ne maîtrise pas le critère de divisibilité par 5 (dernier chiffre 0 ou 5)."),
          c("par 10.", false, "Ne maîtrise pas le critère de divisibilité par 10 (dernier chiffre 0) ; peut se fier au 0 présent dans l’écriture."),
          c("par 3.", true),
          c("par 9.", false, `Étend à 9 le critère vérifié pour 3 (la somme des chiffres, ${S}, n’est pas un multiple de 9), ou se fie au dernier chiffre 9.`),
        ],
      };
    },
  });

  // Q11 (N10) — réduire 5x + 3 − 2x + 4
  Q.push({
    num: 11, domaine: "NC", code: "N10", competence: "Réduire une expression littérale",
    entrainement: AUTO("NC20", "Réduire et simplifier une expression"),
    generer(r, officiel) {
      let a = 5, b = 3, k = 2, d = 4, l = "x";
      if (!officiel) do { a = r.entier(3, 9); b = r.entier(1, 8); k = r.entier(2, 7); d = r.entier(2, 9); l = r.parmi(LETTRES); }
      while (!(a > k + 1 && b < d) || (a === 5 && b === 3 && k === 2 && d === 4));
      return {
        enonce: `Réduire l’expression ${mono(a, l)} + ${b} − ${mono(k, l)} + ${d}.`,
        choix: [
          c(`${mono(a - k, l)} − ${d - b}`, false, `Étend le signe moins au terme +${d} et calcule ${b} − ${d} au lieu de ${b} + ${d}.`),
          c(mono(a + b - k + d, l), false, `Additionne tous les coefficients et constantes, puis conserve abusivement ${L(l)} : (${a} + ${b} − ${k} + ${d})${L(l)}.`),
          c(`${mono(a + k, l)} + ${b + d}`, false, `Oublie le signe moins devant ${mono(k, l)} et calcule ${mono(a, l)} + ${mono(k, l)}.`),
          c(`${mono(a - k, l)} + ${b + d}`, true),
        ],
      };
    },
  });

  // Q12 (N10) — x² + 2x pour x = −3
  Q.push({
    num: 12, domaine: "NC", code: "N10", competence: "Calculer la valeur d’une expression pour une valeur négative",
    entrainement: AUTO("NC21", "Substituer et tester une égalité"),
    generer(r, officiel) {
      const k = officiel ? 3 : r.parmi([4, 5]), b = officiel ? 2 : r.parmi([2, 3]), l = officiel ? "x" : r.parmi(LETTRES);
      return {
        enonce: `Pour ${L(l)} = ${MOINS}${k}, quelle est la valeur de ${L(l)}² + ${mono(b, l)} ?`,
        choix: [
          c(rel(-k * k - b * k), false, `Calcule (${MOINS}${k})² comme ${MOINS}${k * k}, puis ajoute ${MOINS}${b * k}.`),
          c(rel(k * k - b * k), true),
          c(rel(k * k + b * k), false, `Remplace ${L(l)} par ${k} ou rend positif le produit ${b} × (${MOINS}${k}).`),
          c(rel(-2 * k - b * k), false, `Interprète ${L(l)}² comme ${L(l)} × 2 : (${MOINS}${k}) × 2 + ${b} × (${MOINS}${k}) = ${rel(-2 * k - b * k)}.`),
        ],
      };
    },
  });

  // Q13 (N10) — factoriser 6x + 18
  Q.push({
    num: 13, domaine: "NC", code: "N10", competence: "Factoriser par un facteur commun",
    entrainement: AUTO("NC24", "Factoriser par facteur commun"),
    generer(r, officiel) {
      let a = 6, b = 3, l = "x";
      if (!officiel) do { a = r.entier(2, 9); b = r.entier(2, 9); l = r.parmi(LETTRES); } while (a * b - a === b || (a === 6 && b === 3));
      return {
        enonce: `Quelle expression est une forme factorisée de ${mono(a, l)} + ${a * b} ?`,
        choix: [
          c(`${a}(${L(l)} + ${b})`, true),
          c(`${a}(${L(l)} + ${a * b})`, false, `Met ${a} en facteur dans le premier terme seulement et laisse ${a * b} inchangé.`),
          c(`${a}(${L(l)} + ${a * b - a})`, false, `Soustrait ${a} à ${a * b} au lieu de diviser ${a * b} par ${a}.`),
          c(mono(a + a * b, l), false, `Réunit des termes non semblables en calculant (${a} + ${a * b})${L(l)}.`),
        ],
      };
    },
  });

  // Q14 (N11) — 3x + 6 = 24
  Q.push({
    num: 14, domaine: "NC", code: "N11", competence: "Résoudre une équation du premier degré",
    entrainement: AUTO("NC27", "Équations à une ou deux étapes"),
    generer(r, officiel) {
      // a𝑥 + b = d, solution s entière ; b multiple de a (les quatre réponses tombent juste), tous les pièges positifs.
      let a = 3, b = 6, s = 6, l = "x", d, ch;
      do {
        if (!officiel) { a = r.entier(2, 5); b = a * r.entier(1, 3); s = r.entier(2, 9); l = r.parmi(LETTRES); }
        d = a * s + b;
        ch = [
          c(String(d - b), false, `Soustrait ${b}, mais oublie de diviser par ${a} (${mono(a, l)} = ${d - b} donne ${L(l)} = ${d - b}).`),
          c(String((d + b) / a), false, `Ajoute ${b} au lieu de le soustraire avant de diviser par ${a} (${d + b} ÷ ${a} = ${(d + b) / a}).`),
          c(String(s), true),
          c(String(d / a - b), false, `Divise ${d} par ${a} sans diviser aussi le terme ${b} (${d / a} − ${b} = ${d / a - b}) : opération non appliquée aux deux membres.`),
        ];
      } while (!officiel && (b > 9 || d > 60 || d / a - b <= 0 || !distincts(ch) || (a === 3 && b === 6 && s === 6)));
      return { enonce: `Quel nombre est solution de l’équation ${mono(a, l)} + ${b} = ${d} ?`, choix: ch };
    },
  });

  // ===== Espace et géométrie =====
  // Q15 (E1) — abscisse d'un point sur une droite graduée
  Q.push({
    num: 15, domaine: "EG", code: "E1", competence: "Lire l’abscisse d’un point sur une droite graduée",
    entrainement: AUTO("EG01", "Droite graduée"),
    generer(r, officiel) {
      let k = 1, lo = -3, nom = "M";
      if (!officiel) do {
        k = r.parmi([1, 2, 3]); nom = r.parmi(NOMS_POINTS);
        const debuts = [-5, -4, -3, -2].filter((x) => x < -k - 0.5 && x + 4 >= 0); // le point jamais au bord, le zéro sur la droite
        lo = r.parmi(debuts);
      } while (k === 1 && lo === -3 && nom === "M");
      const m = -(k + 0.5);
      return {
        enonce: `Quelle est l’abscisse du point ${nom} ?`,
        figure: droiteGraduee(lo, lo + 4, m, nom),
        choix: [
          c(rel(-(k + 1.5)), false, `Compte un demi vers la gauche à partir de ${rel(-(k + 1))} au lieu d’aller vers la droite.`),
          c(dec(k + 0.5), false, "Lit la distance à zéro et oublie le signe négatif."),
          c(rel(-k), false, "Ignore la graduation intermédiaire et retient la graduation entière voisine."),
          c(rel(m), true),
        ],
      };
    },
  });

  // Q16 (E1) — coordonnées d'un point
  Q.push({
    num: 16, domaine: "EG", code: "E1", competence: "Lire les coordonnées d’un point dans un repère",
    entrainement: AUTO("EG02", "Coordonnées dans le plan"),
    generer(r, officiel) {
      let a = 3, b = 2, nom = "P";
      if (!officiel) do { a = r.entier(1, 4); b = r.entier(1, 3); nom = r.parmi(NOMS_POINTS); } while (a === b || (a === 3 && b === 2 && nom === "P"));
      const co = (x, y) => `(${rel(x)} ; ${rel(y)})`;
      return {
        enonce: `Quelles sont les coordonnées du point ${nom} ?`,
        figure: repere(-a, b, nom),
        choix: [
          c(co(-a, b), true),
          c(co(b, -a), false, "Inverse l’ordre abscisse et ordonnée."),
          c(co(a, b), false, "Oublie le signe négatif de l’abscisse à gauche de l’origine."),
          c(co(-a, -b), false, "Donne un signe négatif à l’ordonnée malgré la position au-dessus de l’axe horizontal."),
        ],
      };
    },
  });

  // Q17 (E2) — nature d'un triangle d'après son codage
  Q.push({
    num: 17, domaine: "EG", code: "E2", competence: "Lire le codage d’une figure",
    entrainement: AUTO("EG04", "Figures et codages"), disposition: "ligne",
    generer(r, officiel) {
      // noms : [sommet de l'angle droit, les deux autres] ; quarts de tour et retournement du dessin.
      let noms = ["A", "B", "C"], quarts = 0, miroir = false;
      if (!officiel) do {
        noms = r.melanger(r.parmi(TRIANGLES)); quarts = r.entier(0, 3); miroir = r.suivant() < 0.5;
      } while (noms.join("") === "ABC" && quarts === 0 && !miroir);
      const [S, P, Qn] = noms, nom = [S, P, Qn].slice().sort().join("");
      return {
        enonce: `D’après le codage, le triangle ${nom} est…`,
        figure: triangleCode(noms, quarts, miroir),
        choix: [
          c("équilatéral.", false, "Étend le codage de deux côtés égaux au troisième côté et néglige l’angle droit."),
          c(`rectangle en ${S}, mais non isocèle.`, false, `Prend en compte l’angle droit, mais pas l’égalité ${S}${[P, Qn].sort()[0]} = ${S}${[P, Qn].sort()[1]} (se fie au dessin).`),
          c(`isocèle et rectangle en ${S}.`, true),
          c("isocèle, mais non rectangle.", false, "Prend en compte les côtés égaux, mais pas le codage de l’angle droit."),
        ],
      };
    },
  });

  // Q18 (E3) — troisième angle d'un triangle
  const ANGLES_5 = [15, 25, 35, 45, 55, 65, 75, 85];
  Q.push({
    num: 18, domaine: "EG", code: "E3", competence: "Utiliser la somme des angles d’un triangle",
    entrainement: AUTO("EG07", "Angles d’un triangle"),
    generer(r, officiel) {
      let a = 45, b = 65;
      if (!officiel) do { a = r.parmi(ANGLES_5); b = r.parmi(ANGLES_5); }
      while (a >= b || a + b < 60 || a + b > 150 || [90, a, b].includes(180 - a - b) || (a === 45 && b === 65));
      const S = a + b;
      return {
        enonce: `Deux angles d’un triangle mesurent ${a}° et ${b}°. Quelle est la mesure du troisième angle ?`,
        choix: [
          c(`${S}°`, false, "Donne la somme des deux angles connus sans la soustraire à 180°."),
          c(`${180 - S}°`, true),
          c(`${S + 180}°`, false, `Ajoute 180° à la somme des deux angles au lieu de la soustraire (${a} + ${b} + 180).`),
          c(`${S - 10}°`, false, `Additionne ${a} et ${b} sans la retenue (${S - 10}) : une fragilité en calcul posé plutôt qu’une méconnaissance de la propriété.`),
        ],
      };
    },
  });

  // Q19 (E4) — 1,5 h en minutes
  Q.push({
    num: 19, domaine: "EG", code: "E4", competence: "Convertir une durée décimale en minutes",
    entrainement: AUTO("GM03", "Durées et horaires"),
    generer(r, officiel) {
      const k = officiel ? 1 : r.entier(2, 5);
      return {
        enonce: `À combien de minutes correspond ${k},5 h ?`,
        choix: [
          c(`${60 * k + 5} min`, false, `Lit ${k},5 h comme ${k} h et 5 min.`),
          c(`${100 * k + 50} min`, false, "Utilise une conversion décimale × 100 au lieu de × 60."),
          c(`${60 * k + 50} min`, false, `Lit ${k},5 h comme ${k} h 50 min, puis calcule ${60 * k} + 50 : confusion entre écriture décimale et h/min.`),
          c(`${60 * k + 30} min`, true),
        ],
      };
    },
  });

  // Q20 (E5) — périmètre d'un rectangle
  Q.push({
    num: 20, domaine: "EG", code: "E5", competence: "Calculer le périmètre d’un rectangle",
    entrainement: AUTO("EG08", "Périmètres"),
    generer(r, officiel) {
      let Lg = 8, l = 3, u = "cm", ch;
      do {
        if (!officiel) { Lg = r.entier(4, 12); l = r.entier(2, 9); u = r.parmi(["cm", "cm", "m"]); }
        ch = [
          c(`${Lg + l} ${u}`, false, "Calcule seulement la somme de deux côtés voisins."),
          c(`${Lg * l} ${u}`, false, "Multiplie longueur et largeur : confusion entre aire et périmètre."),
          c(`${2 * (Lg + l)} ${u}`, true),
          c(`${2 * Lg + l} ${u}`, false, `Oublie un côté de ${l} ${u} : ${Lg} + ${Lg} + ${l}.`),
        ];
      } while (!officiel && (Lg <= l || !distincts(ch) || (Lg === 8 && l === 3 && u === "cm")));
      return { enonce: `Un rectangle a une longueur de ${Lg} ${u} et une largeur de ${l} ${u}. Quel est son périmètre ?`, choix: ch };
    },
  });

  // Q21 (E6) — aire d'un triangle
  Q.push({
    num: 21, domaine: "EG", code: "E6", competence: "Calculer l’aire d’un triangle",
    entrainement: AUTO("EG09", "Aires"),
    generer(r, officiel) {
      let b = 8, h = 3, ch;
      do {
        if (!officiel) { b = r.entier(6, 12); h = r.entier(3, 9); }
        ch = [
          c(`${(b * h) / 2} cm²`, true),
          c(`${b * h} cm²`, false, "Oublie de diviser le produit base × hauteur par 2."),
          c(`${b + h} cm²`, false, "Additionne la base et la hauteur au lieu de les multiplier."),
          c(`${(b * h) / 4} cm²`, false, "Divise deux fois par 2 : prend la moitié de la base et de la hauteur avant de multiplier."),
        ];
      } while (!officiel && ((b * h) % 4 !== 0 || b === h || !distincts(ch) || (b === 8 && h === 3)));
      return { enonce: `Un triangle a une base de ${b} cm et une hauteur correspondante de ${h} cm. Quelle est son aire ?`, choix: ch };
    },
  });

  // Q22 (E7) — volume d'un pavé droit
  Q.push({
    num: 22, domaine: "EG", code: "E7", competence: "Calculer le volume d’un pavé droit",
    entrainement: AUTO("EG22", "Volumes de prismes et cylindres"),
    generer(r, officiel) {
      let a = 5, b = 3, h = 2, ch;
      do {
        if (!officiel) { a = r.entier(3, 7); b = r.entier(2, 6); h = r.entier(2, 7); }
        ch = [
          c(`${a + b + h} cm³`, false, "Additionne les trois dimensions au lieu de les multiplier."),
          c(`${a * b} cm³`, false, `Calcule l’aire de la base ${a} × ${b} et oublie la hauteur.`),
          c(`${a * b + h} cm³`, false, `Multiplie longueur et largeur, puis ajoute la hauteur au lieu de la multiplier : ${a} × ${b} + ${h} = ${a * b + h}.`),
          c(`${a * b * h} cm³`, true),
        ];
      } while (!officiel && (a <= b || h === a || h === b || !distincts(ch) || (a === 5 && b === 3 && h === 2)));
      return { enonce: `Un pavé droit mesure ${a} cm de long, ${b} cm de large et ${h} cm de haut. Quel est son volume ?`, choix: ch };
    },
  });

  // Q23 (E8) — translation dans un hexagone régulier
  Q.push({
    num: 23, domaine: "EG", code: "E8", competence: "Trouver l’image d’une figure par une translation",
    entrainement: AUTO("EG15", "Translations"), disposition: "ligne",
    generer(r, officiel) {
      // j : la configuration tournée de j crans ; sens : 1 (celle du sujet) ou −1 (lue dans l'autre sens).
      let j = 0, sens = 1;
      if (!officiel) do { j = r.entier(0, 5); sens = r.parmi([1, -1]); } while (j === 0 && sens === 1);
      const P = (i) => HEXA[(((sens * (j + i)) % 6) + 6) % 6]; // P(0) → P(5) : le vecteur ; triangle P(1) P(2) O
      const tri = (t) => `Le triangle ${t}`;
      const horaire = sens === 1 ? "dans le sens des aiguilles d’une montre" : "dans le sens inverse des aiguilles d’une montre";
      // Le mauvais vecteur (de P(1) vers P(0)) n'est horizontal que si c'est un côté AB ou DE de la figure.
      const paire = [P(0), P(1)].sort().join("");
      const glisse = paire === "AB" || paire === "DE" ? `glissement horizontal, comme ${P(2)} vers O` : `comme ${P(2)} vers O`;
      return {
        enonce: `La figure est un hexagone régulier ABCDEF de centre O, composé de l’assemblage de 6 triangles équilatéraux. Par la translation qui transforme le point ${P(0)} en ${P(5)}, quelle est l’image du triangle ${P(1)}${P(2)}O ?`,
        figure: hexagone(), long: true,
        choix: [
          c(tri(`${P(2)}${P(3)}O`), false, `Effectue une symétrie d’axe (${P(2)}${P(5)}) (effet miroir : ${P(1)} tombe sur ${P(3)}, ${P(2)} et O restent fixes) au lieu d’un glissement.`),
          c(tri(`${P(0)}${P(1)}O`), false, `Effectue une rotation de centre O (de 60°, ${horaire}) : O reste fixe, le triangle pivote au lieu de glisser.`),
          c(tri(`${P(0)}O${P(5)}`), false, `Effectue bien une translation, mais avec un mauvais vecteur : fait glisser ${P(1)}, premier sommet nommé, sur ${P(0)}, premier point lu dans la consigne (${glisse}), au lieu d’utiliser le vecteur de ${P(0)} vers ${P(5)}.`),
          c(tri(`O${P(3)}${P(4)}`), true),
        ],
      };
    },
  });

  // Q24 (E9) — égalité de Pythagore
  Q.push({
    num: 24, domaine: "EG", code: "E9", competence: "Écrire l’égalité de Pythagore",
    entrainement: AUTO("EG10", "Pythagore"),
    generer(r, officiel) {
      // noms : [sommet de l'angle droit, extrémité du premier côté donné, extrémité du second] ; p, q : leurs longueurs.
      let noms = ["B", "A", "C"], p = 3, q = 4, quarts = 0, miroir = false;
      if (!officiel) do {
        noms = r.melanger(r.parmi(TRIANGLES)); p = r.entier(2, 9); q = r.entier(2, 9); quarts = r.entier(0, 3); miroir = r.suivant() < 0.5;
      } while (p === q || (noms.join("") === "BAC" && p === 3 && q === 4));
      const [R, X, Y] = noms, nom = [R, X, Y].slice().sort().join(""), hyp = [X, Y].sort().join("");
      const c1 = [R, X].sort().join(""), c2 = [R, Y].sort().join("");
      const grand = Math.max(p, q), petit = Math.min(p, q);
      // Sur le sujet, les deux côtés donnés sont nommés dans l'ordre alphabétique des segments (AB puis BC) ; la figure
      // montre BC à la verticale, BA à l'horizontale.
      const [l1, v1, l2, v2] = c1 < c2 ? [c1, p, c2, q] : [c2, q, c1, p];
      return {
        enonce: `Le triangle ${nom} est rectangle en ${R}. On sait que ${l1} = ${v1} cm et ${l2} = ${v2} cm. Quelle égalité permet de calculer ${hyp} ?`,
        figure: officiel ? triangleRectangle(["B", "C", "A"], 4, 3, 0, false) : triangleRectangle([R, X, Y], p, q, quarts, miroir),
        choix: [
          c(`${hyp}² = ${grand}² − ${petit}²`, false, "Utilise une différence de carrés, comme pour chercher un côté de l’angle droit."),
          c(`${hyp} = ${v1} + ${v2}`, false, "Remplace la somme des carrés par une somme de longueurs."),
          c(`${hyp}² = ${v1}² + ${v2}²`, true),
          c(`${hyp}² = (${v1} + ${v2})²`, false, "Confond somme des carrés et carré de la somme."),
        ],
      };
    },
  });

  // ===== Données et probabilités =====
  // Q25 (O2) — probabilité
  const COULEURS = [["rouges", "rouge"], ["bleues", "bleue"], ["vertes", "verte"], ["jaunes", "jaune"], ["noires", "noire"], ["blanches", "blanche"]];
  Q.push({
    num: 25, domaine: "DP", code: "O2", competence: "Calculer une probabilité",
    entrainement: AUTO("DP06", "Probabilité d’un événement"),
    generer(r, officiel) {
      let a = 3, b = 5, ca = COULEURS[0], cb = COULEURS[1];
      if (!officiel) do { a = r.entier(2, 6); b = r.entier(3, 9); [ca, cb] = r.melanger(COULEURS); }
      while (a >= b || pgcd(a, b) !== 1 || b === 2 * a || (a === 3 && b === 5 && ca === COULEURS[0] && cb === COULEURS[1]));
      return {
        enonce: `Un sac contient ${a} boules ${ca[0]} et ${b} boules ${cb[0]}, indiscernables au toucher. On tire une boule au hasard. Quelle est la probabilité d’obtenir une ${ca[1]} ?`,
        choix: [
          c(frac(a, a + b), true),
          c(frac(a, b), false, "Prend le nombre de boules non favorables comme dénominateur."),
          c(frac(1, 2), false, "Considère les deux couleurs comme deux issues équiprobables malgré les effectifs différents."),
          c(frac(b, a + b), false, `Calcule la probabilité de l’événement contraire : obtenir une boule ${cb[1]}.`),
        ],
      };
    },
  });

  // Q26 (O3) — fréquence en pourcentage
  const FREQ = [
    ["viennent à vélo", "ceux qui ne viennent pas à vélo"], ["prennent le bus", "ceux qui ne prennent pas le bus"],
    ["mangent à la cantine", "ceux qui ne mangent pas à la cantine"], ["font partie d’un club de sport", "ceux qui ne font pas partie d’un club de sport"],
  ];
  Q.push({
    num: 26, domaine: "DP", code: "O3", competence: "Calculer une fréquence en pourcentage",
    entrainement: AUTO("DP02", "Effectifs et fréquences"),
    generer(r, officiel) {
      let n = 20, k = 6, ctx = FREQ[0], ch;
      do {
        if (!officiel) { n = r.parmi([20, 25, 50]); k = r.entier(2, 20); ctx = r.parmi(FREQ); }
        const p = (100 * k) / n;
        ch = [
          c(`${k} %`, false, "Confond effectif et fréquence en pourcentage."),
          c(`${100 - p} %`, false, `Calcule la fréquence de ${ctx[1]} : ${n - k}/${n}.`),
          c(`${dec(p / 100)} %`, false, `Ajoute le symbole % au nombre décimal ${dec(p / 100)} sans le convertir.`),
          c(`${p} %`, true),
        ];
      } while (!officiel && (!Number.isInteger((100 * k) / n) || (100 * k) / n < 10 || (100 * k) / n > 40 || !distincts(ch) || (n === 20 && k === 6)));
      return { enonce: `Dans un groupe de ${n} élèves, ${k} ${ctx[0]}. Quelle est la fréquence des élèves qui ${ctx[0]} ?`, choix: ch };
    },
  });

  // Q27 (O4) — moyenne de trois nombres
  Q.push({
    num: 27, domaine: "DP", code: "O4", competence: "Calculer une moyenne",
    entrainement: AUTO("DP03", "Moyennes"),
    generer(r, officiel) {
      let v = [4, 6, 11], ch;
      do {
        if (!officiel) v = [r.entier(1, 20), r.entier(1, 20), r.entier(1, 20)].sort((x, y) => x - y);
        const S = v[0] + v[1] + v[2];
        ch = [
          c(String(S), false, "Donne la somme sans diviser par le nombre de valeurs."),
          c(String(S / 3), true),
          c(dec(S / 2), false, "Divise systématiquement par 2, même si la série comporte trois valeurs."),
          c(String(v[1]), false, "Donne la valeur centrale de la série ordonnée : confusion entre médiane et moyenne."),
        ];
      } while (!officiel && (new Set(v).size < 3 || (v[0] + v[1] + v[2]) % 3 !== 0 || (v[0] + v[1] + v[2]) % 2 === 0 || !distincts(ch) || v.join() === "4,6,11"));
      return { enonce: `On considère la série de nombres : ${v.join(" ; ")}. Quelle est la moyenne de cette série ?`, choix: ch };
    },
  });

  // Q28 (O5) — médiane de cinq nombres
  Q.push({
    num: 28, domaine: "DP", code: "O5", competence: "Déterminer une médiane",
    entrainement: AUTO("DP04", "Médiane et étendue"),
    generer(r, officiel) {
      let v = [3, 9, 1, 7, 20], ch;
      do {
        if (!officiel) v = Array.from({ length: 5 }, () => r.entier(1, 20));
        const t = v.slice().sort((x, y) => x - y), S = v.reduce((x, y) => x + y, 0);
        ch = [
          c(String(t[2]), true),
          c(String(v[2]), false, "Prend la valeur au milieu de la liste initiale sans la trier."),
          c(String(t[3]), false, "Prend la quatrième valeur après tri : erreur de rang ou de comptage."),
          c(String(S / 5), false, `Calcule la moyenne : (${v.join(" + ")}) ÷ 5 = ${S / 5}.`),
        ];
      } while (!officiel && (new Set(v).size < 5 || v.reduce((x, y) => x + y, 0) % 5 !== 0 || !distincts(ch) || v.join() === "3,9,1,7,20"));
      return { enonce: `On considère la série de nombres : ${v.join(" ; ")}. Quelle est la médiane de cette série ?`, choix: ch };
    },
  });

  // ===== Proportionnalité et fonctions =====
  // Q29 (P1) — reconnaître une proportionnalité sur un graphique
  const PIEGES_Q29 = {
    lineaire: "",
    decroissante: "Retient une droite (points alignés) sans contrôler le passage par l’origine ; peut aussi penser qu’une diminution régulière relève de la proportionnalité.",
    affine: "Confond fonction affine et fonction linéaire : une droite croissante lui suffit, sans vérifier le passage par l’origine.",
    constante: "Prend une grandeur constante (droite horizontale) pour une situation de proportionnalité : confond « constante » et « coefficient constant ».",
  };
  const DROITES_Q29 = {
    lineaire: [[[0, 0], [4, 3]], [[0, 0], [4, 2]], [[0, 0], [2, 3]], [[0, 0], [3, 3]], [[0, 0], [4, 1]]],
    decroissante: [[[0, 3], [4, 0]], [[0, 3], [3, 0]], [[0, 2], [4, 0]], [[0, 3], [2, 0]], [[0, 3], [4, 1]]],
    affine: [[[0, 1], [4, 3]], [[0, 1], [2, 3]], [[0, 2], [4, 3]], [[0, 1], [4, 2]], [[0, 2], [2, 3]]],
    constante: [[[0, 2], [4, 2]], [[0, 1], [4, 1]], [[0, 3], [4, 3]]],
  };
  const SORTES = ["lineaire", "decroissante", "affine", "constante"];
  Q.push({
    num: 29, domaine: "PF", code: "P1", competence: "Reconnaître une proportionnalité sur un graphique",
    entrainement: AUTO("PF01", "Reconnaître une proportionnalité"),
    generer(r, officiel) {
      let ordre = SORTES, droites = SORTES.map((s) => DROITES_Q29[s][0]);
      if (!officiel) do { ordre = r.melanger(SORTES); droites = ordre.map((s) => r.parmi(DROITES_Q29[s])); }
      while (ordre.join() === SORTES.join() && droites.every((d, k) => d === DROITES_Q29[SORTES[k]][0]));
      return {
        enonce: "Quel graphique traduit une situation de proportionnalité ?",
        figure: quatreGraphiques(droites),
        // « La situation 1 » à « La situation 4 » restent rangées (étiquettes, lot EN-M) : la place de la bonne réponse
        // est déjà tirée (ordre des graphiques).
        choix: ordre.map((s, k) => c(`La situation ${k + 1}`, s === "lineaire", PIEGES_Q29[s])),
        melange: false, rangees: true,
      };
    },
  });

  // Q30 (P2) — proportionnalité : prix de m objets
  const OBJETS = ["cahiers", "stylos", "classeurs", "croissants", "tickets de bus"];
  Q.push({
    num: 30, domaine: "PF", code: "P2", competence: "Calculer une quatrième proportionnelle",
    entrainement: AUTO("PF02", "Calculer en proportionnalité"),
    generer(r, officiel) {
      let n = 3, m = 5, u = 2, obj = "cahiers";
      if (!officiel) do { n = r.entier(2, 4); m = r.entier(n + 1, 9); u = r.entier(2, 6); obj = r.parmi(OBJETS); }
      while (m % n === 0 || (n === 3 && m === 5 && u === 2 && obj === "cahiers"));
      const P = n * u, [nom, suite] = obj === "tickets de bus" ? ["tickets", " de bus"] : [obj, ""];
      return {
        enonce: `J’achète ${EN_LETTRES[n]} ${nom}${suite} identiques. Je paye ${P} €. Combien vais-je payer si j’achète ${m} de ces mêmes ${nom} ?`,
        choix: [
          c(`${P + m - n} €`, false, `Ajoute ${m - n} € parce qu’on ajoute ${m - n} ${nom} : modèle additif.`),
          c(`${m * u} €`, true),
          c(`${P * m} €`, false, `Multiplie ${P} par ${m} en considérant ${P} € comme le prix d’un seul ${nom.replace(/s$/, "")}.`),
          c(`${u} €`, false, "Calcule seulement le prix unitaire et s’arrête."),
        ],
      };
    },
  });

  // Q31 (P3) — baisse de 20 %
  const ARTICLES = ["Un article", "Un livre", "Un sac", "Un ballon", "Un jeu"];
  Q.push({
    num: 31, domaine: "PF", code: "P3", competence: "Appliquer une baisse en pourcentage",
    entrainement: AUTO("PF04", "Augmentations et réductions"),
    generer(r, officiel) {
      let P = 60, art = "Un article";
      if (!officiel) do { P = r.parmi([40, 50, 70, 80, 90, 120, 150, 200]); art = r.parmi(ARTICLES); } while (P === 60 && art === "Un article");
      return {
        enonce: `${art} coûte ${P} €. Son prix baisse de 20 %. Quel est son nouveau prix ?`,
        choix: [
          c(`${P - 20} €`, false, "Soustrait 20 € au lieu de 20 % du prix initial."),
          c(`${P / 5} €`, false, "Donne le montant de la réduction au lieu du prix final."),
          c(`${P + P / 5} €`, false, "Ajoute la réduction, comme s’il s’agissait d’une augmentation."),
          c(`${P - P / 5} €`, true),
        ],
      };
    },
  });

  // ===== Pensée informatique =====
  // Q32 (A1) — programme de calcul Scratch
  Q.push({
    num: 32, domaine: "PI", code: "A1", competence: "Exécuter un programme de calcul (Scratch)",
    entrainement: AUTO("PI01", "Exécuter un programme de calcul"),
    generer(r, officiel) {
      let n = 5, a = 2, b = 3, ch;
      do {
        if (!officiel) { n = r.entier(4, 9); a = r.entier(2, 5); b = r.entier(2, 5); }
        ch = [
          c(rel((n - a) * b), true),
          c(rel(n * b - a), false, `Inverse les étapes : ${n} × ${b} − ${a} = ${rel(n * b - a)}.`),
          c(rel((a - n) * b), false, `Inverse l’ordre des termes dans la soustraction : (${a} − ${n}) × ${b} = ${rel((a - n) * b)}.`),
          c(rel(n - a * b), false, `Ne multiplie que le ${a} : ${n} − ${a} × ${b} = ${rel(n - a * b)} (traduction sans parenthèses).`),
        ];
      } while (!officiel && (a === b || n <= a || !distincts(ch) || (n === 5 && a === 2 && b === 3)));
      return { enonce: `On choisit le nombre ${n}. Quel est le résultat de ce programme de calcul ?`, figure: scratch(a, b), choix: ch };
    },
  });

  // Q33 (A1) — formule de tableur
  const TABLEURS = [
    { titres: ["Prix unitaire (€)", "Quantité", "Prix total (€)"], quoi: "le prix total", etiquette: "Article", noms: ["Stylo", "Cahier", "Gomme"],
      plus: "le prix unitaire et la quantité", div: "Divise le prix unitaire par la quantité : confusion avec une recherche de prix unitaire.", x: [2, 3, 4, 5], y: [3, 4, 5, 6, 8] },
    { titres: ["Longueur (m)", "Largeur (m)", "Aire (m²)"], quoi: "l’aire", etiquette: "Pièce", noms: ["Salon", "Chambre", "Cuisine"],
      plus: "la longueur et la largeur", div: "Divise la longueur par la largeur : confusion entre aire et rapport des deux côtés.", x: [4, 5, 6, 7, 8], y: [2, 3, 4] },
    { titres: ["Prix d’un ticket (€)", "Nombre de tickets", "Prix total (€)"], quoi: "le prix total", etiquette: "Trajet", noms: ["Bus", "Car", "Navette"],
      plus: "le prix d’un ticket et le nombre de tickets", div: "Divise le prix d’un ticket par le nombre de tickets : confusion avec une recherche de prix unitaire.", x: [2, 3, 4], y: [5, 6, 8, 10] },
  ];
  Q.push({
    num: 33, domaine: "PI", code: "A1", competence: "Écrire une formule dans un tableur",
    entrainement: AUTO("PI04", "Formules de tableur"),
    generer(r, officiel) {
      // t : le contexte ; ligne : la ligne demandée ; avecNoms : une colonne d'étiquettes en A (les nombres en B et C).
      let t = TABLEURS[0], ligne = 2, avecNoms = false, xs = [3], ys = [5];
      if (!officiel) do {
        t = r.parmi(TABLEURS); ligne = r.parmi([2, 3, 4]); avecNoms = r.suivant() < 0.5;
        xs = Array.from({ length: ligne - 1 }, () => r.parmi(t.x)); ys = Array.from({ length: ligne - 1 }, () => r.parmi(t.y));
      } while (t === TABLEURS[0] && ligne === 2 && !avecNoms && xs[0] === 3 && ys[0] === 5);
      const d = avecNoms ? 1 : 0, X = COL[d], Y = COL[d + 1], Z = COL[d + 2];
      const colonnes = [
        ...(avecNoms ? [{ titre: t.etiquette, valeurs: t.noms.slice(0, ligne - 1) }] : []),
        { titre: t.titres[0], valeurs: xs }, { titre: t.titres[1], valeurs: ys }, { titre: t.titres[2], valeurs: xs.map(() => "") },
      ];
      return {
        enonce: `Quelle formule faut-il saisir en ${Z}${ligne} pour calculer ${t.quoi} ?`,
        figure: tableur(colonnes, ligne - 1, [d + 2, ligne]),
        choix: [
          c(`=${X}${ligne}+${Y}${ligne}`, false, `Additionne ${t.plus} au lieu de les multiplier.`),
          c(`=${X}1*${Y}1`, false, "Référence la ligne des titres au lieu de la ligne des données."),
          c(`=${X}${ligne}*${Y}${ligne}`, true),
          c(`=${X}${ligne}/${Y}${ligne}`, false, t.div),
        ],
      };
    },
  });

  racine.EN_SUJETS = racine.EN_SUJETS || {};
  racine.EN_SUJETS["3e-academique"] = {
    id: "3e-academique",
    // Lot EN11 (choix de Gwenaël du 02/12) : son propre groupe sur l'accueil, « Le test de l'académie ».
    famille: "Test de l’académie",
    niveau: "3e",
    titre: "Automatismes",
    annee: 2026,
    source: "Test académique d’automatismes de 3e, académie de La Réunion, passation de novembre 2026.",
    // Pas de lien public (la restitution Grist demande une clé), pas de licence connue : la source seule.
    sourceHtml: "Questions : test d’automatismes de 3e de l’académie de La\u00a0Réunion (passation de novembre 2026).",
    consignes: "Sans calculatrice. Pour chaque question, une seule réponse est juste.",
    domaines: { NC: "Nombres et calculs", EG: "Espace et géométrie", DP: "Données et probabilités", PF: "Proportionnalité et fonctions", PI: "Pensée informatique" },
    // L'académie ne donne pas de repères : pas de groupe au bilan.
    seuils: null,
    sansReperes: "L’académie ne donne pas de repères pour ce test : pas de groupe.",
    officiels: [{ cle: "novembre-2026", annee: 2026, titre: "Le test de novembre 2026", detail: "Les 33 vraies questions du test d’automatismes de l’académie de La\u00a0Réunion." }],
    questions: Q,
  };
})(typeof window !== "undefined" ? window : globalThis);
