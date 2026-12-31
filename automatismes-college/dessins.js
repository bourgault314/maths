// Automatismes du collège — les dessins (SVG). Toujours à l'échelle, toujours
// 340 unités de large, textes de 13 au moins. Le vert est réservé à ce qui est trouvé.
(function (root, factory) {
  const api = factory(typeof module === "object" && module.exports ? require("./moteur.js") : root.AUTO);
  if (typeof module === "object" && module.exports) module.exports = api; else root.DESSINS = api;
})(typeof globalThis !== "undefined" ? globalThis : this, A => {
  "use strict";
  const C = { encre: "#143451", bleu: "#0755b8", orange: "#c45a00", violet: "#7b42b4", rouge: "#b3261e", teal: "#087a71", vert: "#147447", gris: "#7d93a3", ligne: "#c9d9e4",
    fBleu: "#dbe9fb", fOrange: "#ffe6cf", fViolet: "#eee3f8", fRouge: "#fde0de", fTeal: "#d5efec", fVert: "#dff4e6", fGris: "#edf3f7", fJaune: "#fff1bf" };
  const L = 340, f1 = x => Math.round(x * 100) / 100;
  const svg = (h, c, alt = "") => `<svg class="des" viewBox="0 0 ${L} ${f1(h)}" role="img" aria-label="${alt.replace(/"/g, "&quot;")}">${c}</svg>`;
  const enSvg = t => String(t).replace(/<i class="x">/g, '<tspan class="x">').replace(/<\/i>/g, "</tspan>");
  const longueur = (t, s = 15) => A.nu(t).length * s * .56;
  // « 3/4 » dans un dessin devient une vraie fraction
  const txt = (x, y, t, o = {}) => /\d\/\d/.test(String(t)) ? txtFr(x, y, String(t), o) : txt1(x, y, t, o);
  const txtFr = (x, y, t, o) => { const s = o.s || 15, z = Math.max(11, s * .84), P = t.split(/(\d+\/\d+)/).filter(Boolean).map(m => { const f = m.match(/^(\d+)\/(\d+)$/); return f ? { f, w: Math.max(longueur(f[1], z), longueur(f[2], z)) + 5 } : { m: m.trim(), w: m.length * s * .53 }; }), T = P.reduce((n, p) => n + p.w, 0); let u = x - (o.a === "start" ? 0 : o.a === "end" ? T : T / 2); return P.map(p => { const c = u + p.w / 2; u += p.w; return p.f ? txt1(c, y - z * .58, p.f[1], { ...o, s: z, a: "middle" }) + ligne(c - p.w / 2 + 1, y, c + p.w / 2 - 1, y, { c: o.c || C.encre, w: 1.6 }) + txt1(c, y + z * .62, p.f[2], { ...o, s: z, a: "middle" }) : p.m ? txt1(c, y, p.m, { ...o, a: "middle" }) : ""; }).join(""); };
  const txt1 = (x, y, t, o = {}) => `<text x="${f1(x)}" y="${f1(y)}" font-size="${o.s || 15}" text-anchor="${o.a || "middle"}" dominant-baseline="${o.b || "central"}" fill="${o.c || C.encre}"${o.halo === false ? "" : ' class="halo"'} font-weight="${o.w || 700}">${enSvg(A.rond(String(t)))}</text>`;
  const ligne = (x1, y1, x2, y2, o = {}) => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${o.c || C.encre}" stroke-width="${o.w || 2}"${o.d ? ` stroke-dasharray="${o.d}"` : ""} stroke-linecap="round"/>`;
  const rect = (x, y, w, h, o = {}) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${o.r || 0}" fill="${o.f || "none"}" stroke="${o.c || C.encre}" stroke-width="${o.w == null ? 1.6 : o.w}"${o.d ? ` stroke-dasharray="${o.d}"` : ""}${o.t != null ? ` data-t="${o.t}" class="tap"` : ""}/>`;
  const rond = (x, y, r, o = {}) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${o.f || "none"}" stroke="${o.c || C.encre}" stroke-width="${o.w == null ? 1.8 : o.w}"${o.d ? ` stroke-dasharray="${o.d}"` : ""}${o.t != null ? ` data-t="${o.t}" class="tap"` : ""}/>`;
  const chemin = (pts, o = {}) => `<path d="M${pts.map(p => f1(p[0]) + " " + f1(p[1])).join("L")}${o.ouvert ? "" : "Z"}" fill="${o.f || "none"}" stroke="${o.c || C.encre}" stroke-width="${o.w == null ? 2 : o.w}" stroke-linejoin="round" stroke-linecap="round"${o.d ? ` stroke-dasharray="${o.d}"` : ""}${o.op ? ` fill-opacity="${o.op}"` : ""}${o.t != null ? ` data-t="${o.t}" class="tap"` : ""}/>`;
  const fleche = (x1, y1, x2, y2, o = {}) => { const a = Math.atan2(y2 - y1, x2 - x1), k = o.k || 9; return ligne(x1, y1, x2 - Math.cos(a) * 3, y2 - Math.sin(a) * 3, o) + chemin([[x2, y2], [x2 - k * Math.cos(a - .45), y2 - k * Math.sin(a - .45)], [x2 - k * Math.cos(a + .45), y2 - k * Math.sin(a + .45)]], { f: o.c || C.encre, c: o.c || C.encre, w: 1 }); };
  const croix = (x, y, o = {}) => { const k = o.k || 5; return ligne(x - k, y - k, x + k, y + k, { c: o.c || C.bleu, w: o.w || 2.6 }) + ligne(x - k, y + k, x + k, y - k, { c: o.c || C.bleu, w: o.w || 2.6 }); };

  const JAUNE = "#ffc400";
  const surligne = (pts, q = {}) => `<path d="M${pts.map(p => f1(p[0]) + " " + f1(p[1])).join("L")}" fill="none" stroke="${q.c || JAUNE}" stroke-width="${q.w || 12}" stroke-opacity="${q.op || (q.c ? .3 : .5)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const tache = (x, y, r = 15, q = {}) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${q.c || JAUNE}" fill-opacity="${q.op || (q.c ? .25 : .45)}"/>`;
  // ajouter à un dessin déjà fait
  const plus = (d, c) => String(d).replace(/<\/svg>$/, c + "</svg>");

  // ---------- géométrie : une figure à l'échelle ----------
  const rad = d => d * Math.PI / 180;
  const pol = (o, r, d) => [o[0] + r * Math.cos(rad(d)), o[1] + r * Math.sin(rad(d))];
  const tourner = (pts, d, o = [0, 0]) => { const c = Math.cos(rad(d)), s = Math.sin(rad(d)), q = {}; for (const k in pts) { const x = pts[k][0] - o[0], y = pts[k][1] - o[1]; q[k] = [o[0] + x * c - y * s, o[1] + x * s + y * c]; } return q; };
  const milieu = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // un triangle ABC par ses trois côtés a = BC, b = AC, c = AB
  const triangleCotes = (a, b, c) => { const x = (b * b + c * c - a * a) / (2 * c); return { A: [0, 0], B: [c, 0], C: [x, Math.sqrt(Math.max(0, b * b - x * x))] }; };
  const triangleAngles = (a, b) => triangleCotes(Math.sin(rad(a)), Math.sin(rad(b)), Math.sin(rad(a + b)));

  // les lettres et les mesures passent toujours au-dessus du surligneur
  const lettresDevant = (c, tout) => { if (/<g[ >]/.test(c) || !tout && !/-opacity=/.test(c)) return c; const t = []; const r = c.replace(/<text .*?<\/text>/gs, x => { t.push(x); return ""; }); return r + t.join(""); };
  function fig(pts, o = {}) {
    const h = o.h || 190, m = o.m == null ? 32 : o.m, mx = o.mx == null ? m + 8 : o.mx, l = o.l || L, dx0 = o.dx || 0;
    const tous = Object.values(pts).concat(...(o.cercles || []).map(([c, r]) => { const p = pts[c] || c; return [[p[0] - r, p[1] - r], [p[0] + r, p[1] + r]]; }), o.cadre || []);
    const x0 = Math.min(...tous.map(p => p[0])), x1 = Math.max(...tous.map(p => p[0])), y0 = Math.min(...tous.map(p => p[1])), y1 = Math.max(...tous.map(p => p[1]));
    const e = o.e || Math.min((l - 2 * mx) / (x1 - x0 || 1), (h - 2 * m) / (y1 - y0 || 1));
    const ox = dx0 + (l - e * (x1 - x0)) / 2 - e * x0, oy = (h + e * (y1 - y0)) / 2 + e * y0;
    const P = p => { const q = typeof p === "string" ? pts[p] : p; return [ox + e * q[0], oy - e * q[1]]; };
    const cen = o.centre ? P(o.centre) : (l => [l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length])(Object.keys(pts).map(k => P(k)));
    let c = "", bo = []; const F = { e, P, h, cen };
    const deux = s => (Array.isArray(s) ? s : s.length === 2 ? [s[0], s[1]] : s.split(" "));
    const trois = s => (Array.isArray(s) ? s : s.length === 3 ? [s[0], s[1], s[2]] : s.split(" "));
    const add = s => { c += s; return F; };
    F.brut = add;
    F.poly = (s, q = {}) => add(chemin((Array.isArray(s) ? s : s.split("")).map(P), { c: C.encre, ...q }));
    F.seg = (s, q = {}) => { const [a, b] = deux(s).map(P); return add(ligne(a[0], a[1], b[0], b[1], { w: 2.2, ...q })); };
    F.droite = (s, q = {}) => { const [a, b] = deux(s).map(P), k = q.k == null ? 22 : q.k, n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; return add(ligne(a[0] - u[0] * k, a[1] - u[1] * k, b[0] + u[0] * (q.k2 == null ? k : q.k2), b[1] + u[1] * (q.k2 == null ? k : q.k2), { w: 2, ...q })); };
    F.vect = (s, q = {}) => { const [a, b] = deux(s).map(P); return add(fleche(a[0], a[1], b[0], b[1], { w: 2.4, ...q })); };
    F.cercle = (p, r, q = {}) => { const a = P(p); return add(rond(a[0], a[1], r * e, q)); };
    F.pt = (s, q = {}) => { (Array.isArray(s) ? s : [s]).forEach(p => { const a = P(p); add(q.croix ? croix(a[0], a[1], { k: 4, c: q.c || C.encre, w: 2 }) : rond(a[0], a[1], 3, { f: q.c || C.encre, w: 0 })); }); return F; };
    F.nom = (s, q = {}) => { (Array.isArray(s) ? s : s.split("")).forEach(n => { const a = P(n); let v = q.dir || [a[0] - cen[0], a[1] - cen[1]]; const k = Math.hypot(...v) || 1; add(txt(a[0] + v[0] / k * 14, a[1] + v[1] / k * 14, q.t || n, { s: 16, c: q.c })); }); return F; };
    F.mes = (s, t, q = {}) => { const [a, b] = deux(s).map(P), mi = [a[0] + (b[0] - a[0]) * (q.k || .5), a[1] + (b[1] - a[1]) * (q.k || .5)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let v = [-(b[1] - a[1]) / n, (b[0] - a[0]) / n]; if ((v[0] * (mi[0] - cen[0]) + v[1] * (mi[1] - cen[1]) < 0) !== !!q.dedans) v = [-v[0], -v[1]]; const w = longueur(t, q.s || 15) / 2, d = 6 + Math.abs(v[0]) * w + Math.abs(v[1]) * 8 + (q.plus || 0); bo.push([mi[0] + v[0] * d, mi[1] + v[1] * d, w, 0]); return add(txt(mi[0] + v[0] * d, mi[1] + v[1] * d, t, { c: q.c, s: q.s }).replace("<text ", t === "?" ? `<text data-vx="${f1(v[0])}" ` : "<text ")); };
    F.angD = s => { const [a, b, d] = trois(s).map(P); return [Math.atan2(a[1] - b[1], a[0] - b[0]), Math.atan2(d[1] - b[1], d[0] - b[0])]; };
    F.droit = (s, q = {}) => { const [a, b] = F.angD(s), o1 = P(trois(s)[1]), k = q.k || 11, p1 = [o1[0] + k * Math.cos(a), o1[1] + k * Math.sin(a)], p2 = [o1[0] + k * Math.cos(b), o1[1] + k * Math.sin(b)]; return add(chemin([p1, [p1[0] + p2[0] - o1[0], p1[1] + p2[1] - o1[1]], p2], { ouvert: 1, c: q.c || C.rouge, w: 1.8 })); };
    F.arc = (s, t, q = {}) => {
      let [a, b] = F.angD(s); const o1 = P(trois(s)[1]), r = q.r || 22; let d = b - a; while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI; if (q.rentrant) d = d > 0 ? d - 2 * Math.PI : d + 2 * Math.PI;
      const p1 = [o1[0] + r * Math.cos(a), o1[1] + r * Math.sin(a)], p2 = [o1[0] + r * Math.cos(a + d), o1[1] + r * Math.sin(a + d)], col = q.c || C.bleu;
      c += `<path d="M${f1(o1[0])} ${f1(o1[1])}L${f1(p1[0])} ${f1(p1[1])}A${r} ${r} 0 ${Math.abs(d) > Math.PI ? 1 : 0} ${d > 0 ? 1 : 0} ${f1(p2[0])} ${f1(p2[1])}Z" fill="${q.f || col}" fill-opacity="${q.op || .16}" stroke="none"/><path d="M${f1(p1[0])} ${f1(p1[1])}A${r} ${r} 0 ${Math.abs(d) > Math.PI ? 1 : 0} ${d > 0 ? 1 : 0} ${f1(p2[0])} ${f1(p2[1])}" fill="none" stroke="${col}" stroke-width="2.2"/>`;
      if (q.n) for (let i = 0; i < q.n; i += 1) { const m1 = a + d / 2 + (i - (q.n - 1) / 2) * .14; c += ligne(o1[0] + (r - 5) * Math.cos(m1), o1[1] + (r - 5) * Math.sin(m1), o1[0] + (r + 5) * Math.cos(m1), o1[1] + (r + 5) * Math.sin(m1), { c: col, w: 2 }); }
      if (t) { const m1 = a + d / 2, w = longueur(t, 15) / 2 + 3, demi = Math.abs(d) / 2, sin = Math.min(1, Math.sin(Math.min(demi, Math.PI / 2))), d0 = q.dist || Math.max(r + 5 + Math.abs(Math.cos(m1)) * w + Math.abs(Math.sin(m1)) * 8, Math.min(98, 14 / sin)), so = o1.map(f1).join(), bout = (k, u) => [o1[0] + k * Math.cos(u), o1[1] + k * Math.sin(u)], /* à la place du « ? » viendra une mesure, plus large */ large = t === "?" ? longueur("88°", 15) / 2 + 3 : w, dec = u => t === "?" ? 8.4 * Math.cos(u) : 0, libre = (k, u) => { const z = bout(k, u); return Math.min(99, ...bo.filter(b => b[3] !== so).map(b => Math.max(Math.abs(b[0] - z[0] - dec(u)) - b[2] - large, Math.abs(b[1] - z[1]) - 15))); }; /* deux nombres ne se touchent jamais : un peu plus loin, ou un peu de côté dans l'angle */ let dist = d0, mm = m1; if (!q.dist && libre(d0, m1) < 1) { let best = libre(d0, m1); chercher: for (const z of [6, 12, 18, 24, 30, -5]) for (const v of [0, .22, -.22, .4, -.4]) { const x = libre(d0 + z, m1 + v * demi); if (x > best + .5) { best = x; dist = d0 + z; mm = m1 + v * demi; } if (best >= 1) break chercher; } } const pp = bout(dist, mm); bo.push([pp[0] + dec(mm), pp[1], large, so]); c += txt(pp[0], pp[1], t, { c: q.ct || col }).replace("<text ", t === "?" ? `<text data-vx="${f1(Math.cos(m1))}" ` : "<text "); }
      return F;
    };
    F.cod = (s, n = 1, q = {}) => { const [a, b] = deux(s).map(P), k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / k, (b[1] - a[1]) / k], m0 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (let i = 0; i < n; i += 1) { const t = (i - (n - 1) / 2) * 5, p = [m0[0] + u[0] * t, m0[1] + u[1] * t]; c += ligne(p[0] - u[1] * 6 - u[0] * 2, p[1] + u[0] * 6 - u[1] * 2, p[0] + u[1] * 6 + u[0] * 2, p[1] - u[0] * 6 + u[1] * 2, { c: q.c || C.rouge, w: 2 }); } return F; };
    F.txt = (p, t, q = {}) => { const a = P(p); return add(txt(a[0] + (q.dx || 0), a[1] + (q.dy || 0), t, q)); };
    // le surligneur jaune montre ce que je regarde ; vert : ce qui est trouvé
    F.pts = pts;
    F.sur = (s, q = {}) => { const [a, b] = deux(s).map(P); return add(surligne([a, b], q)); };
    F.spot = (p, r = 15, q = {}) => { const a = P(p); return add(tache(a[0], a[1], r, q)); };
    F.plein = (s, q = {}) => add(chemin((Array.isArray(s) ? s : s.split("")).map(P), { f: JAUNE, c: "none", w: 0, op: .4, ...q }));
    F.avecC = fn => { const g = c, b = bo.slice(); fn(F); const r = c; c = g; bo = b; return r; };
    F.avec = fn => svg(h, lettresDevant(F.avecC(fn)), F.alt || "Figure");
    F.svg = alt => { F.alt = alt; return svg(h, lettresDevant(c), alt || "Figure"); }; F.c = () => c;
    return F;
  }

  // ---------- repère gradué ----------
  function repere(o) {
    const w = o.l || 330, h = o.h || 230, mg = o.mg == null ? 30 : o.mg, md = 16, mh = 16, mb = o.mb == null ? 24 : o.mb, { x0, x1, y0, y1 } = o, px = o.px || 1, py = o.py || 1;
    let ex = (w - mg - md) / (x1 - x0), ey = (h - mh - mb) / (y1 - y0); if (o.norme) ex = ey = Math.min(ex, ey);
    const ox = mg + ((w - mg - md) - ex * (x1 - x0)) / 2 + (L - w) / 2, X = x => ox + ex * (x - x0), Y = y => h - mb - ey * (y - y0); let c = ""; const grad = [], traces = [];
    // chaque nombre se pose du côté de l’axe où aucune courbe ne passe
    const boite = (g, [x, y, a]) => { const l = g.t.length * 8.4, x1 = a === "end" ? x - l : a === "start" ? x : x - l / 2; return [x1 - 1.5, y - 8.5, x1 + l + 1.5, y + 8.5]; }, gene = b => traces.reduce((s, p) => { for (let i = 1; i < p.length; i += 1) { const u = p[i - 1], v = p[i]; if (u[0] <= b[0] && v[0] <= b[0] || u[0] >= b[2] && v[0] >= b[2] || u[1] <= b[1] && v[1] <= b[1] || u[1] >= b[3] && v[1] >= b[3]) continue; for (let k = 0; k <= 12; k += 1) { const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / 12, y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / 12; if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) s += 1; } } return s; }, 0);
    const nombres = () => { const pris = grad.filter(g => g.p).map(g => boite(g, g.p)), croise = b => pris.reduce((k, p) => k + (b[0] < p[2] && b[2] > p[0] && b[1] < p[3] - 3 && b[3] > p[1] + 3 ? 20 : 0), 0);
      grad.map(g => [gene(boite(g, g.l[0])), g]).sort((a, b) => a[0] - b[0]).forEach(([, g]) => { if (g.p) return; g.p = g.l.map((z, i) => { const b = boite(g, z); return [gene(b) + croise(b) + i * 1.5, z]; }).sort((a, b) => a[0] - b[0])[0][1]; pris.push(boite(g, g.p)); }); return grad.map(g => txt(g.p[0], g.p[1], g.t, { ...g.o, a: g.p[2] || "middle" })).join(""); };
    for (let x = x0; x <= x1 + 1e-9; x += px) c += ligne(X(x), Y(y0), X(x), Y(y1), { c: "#dbe6ee", w: 1 });
    for (let y = y0; y <= y1 + 1e-9; y += py) c += ligne(X(x0), Y(y), X(x1), Y(y), { c: "#dbe6ee", w: 1 });
    const ax = Math.max(y0, Math.min(0, y1)), ay = Math.max(x0, Math.min(0, x1)), nx = o.nx || px, ny = o.ny || py;
    c += fleche(X(x0), Y(ax), X(x1) + 10, Y(ax), { w: 1.8, k: 7 }) + fleche(X(ay), Y(y0), X(ay), Y(y1) - 10, { w: 1.8, k: 7 });
    if (o.nombres !== false) {
      for (let x = Math.ceil(x0 / nx) * nx; x <= x1 + 1e-9; x += nx) if (Math.abs(x) > 1e-9 || ay === x0 && x0 !== 0) grad.push({ t: A.nb(x), o: { s: 15, w: 600 }, l: [[X(x), Y(ax) + 12], ...(ax > y0 ? [[X(x), Y(ax) - 12]] : [])] });
      for (let y = Math.ceil(y0 / ny) * ny; y <= y1 + 1e-9; y += ny) if (Math.abs(y) > 1e-9 || ax === y0 && y0 !== 0) grad.push({ t: A.nb(y), o: { s: 15, w: 600 }, l: [[X(ay) - 6, Y(y) + (Math.abs(y + ny) < 1e-9 && ey * ny < 24 && ay > x0 ? 4 : 0), "end"], ...(ay > x0 ? [[X(ay) + 6, Y(y), "start"]] : [])] });
      { const d = ay > x0 && ex * px < 30, g0 = [X(ay) - 6, Y(ax) + 12, "end"], d0 = [X(ay) + (d ? 4 : 6), Y(ax) + 12, "start"]; grad.push({ t: "0", o: { s: 15, w: 600 }, l: d ? [d0] : ay > x0 ? [g0, d0, ...(ax > y0 ? [[X(ay) - 6, Y(ax) - 12, "end"], [X(ay) + 6, Y(ax) - 12, "start"]] : [])] : [g0] }); }
    }
    if (o.tx) grad.push({ t: o.tx, o: { s: 13, w: 700, c: C.gris }, l: [[X(x1) + 8, Y(ax) - 12, "end"], [X(x1) + 8, Y(ax) - 26, "end"]] });
    if (o.ty) c += txt(X(ay) + 7, Y(y1) - 5, o.ty, { s: 13, a: "start", w: 700, c: C.gris });
    const fond = c, R = { X, Y, h, bloque: p => { traces.push(p.map(z => [X(z[0]), Y(z[1])])); return R; } };
    R.brut = s => { c += s; return R; };
    R.cibles = (q = {}) => { const l = q.liste || []; if (!q.liste) for (let x = x0; x <= x1; x += px) for (let y = y0; y <= y1; y += py) l.push([x, y]); l.forEach(([x, y]) => { c += `<circle class="cible" data-p="${x},${y}" tabindex="0" role="button" aria-label="Point ${x} ; ${y}" cx="${f1(X(x))}" cy="${f1(Y(y))}" r="${f1(Math.min(ex * px, ey * py) * .47)}"/>`; }); return R; };
    R.courbe = (fn, q = {}) => { const a = q.a == null ? x0 : q.a, b = q.b == null ? x1 : q.b, n = q.n || 80, pts = []; for (let i = 0; i <= n; i += 1) { const x = a + (b - a) * i / n, y = fn(x); if (y >= y0 - 1e-6 && y <= y1 + 1e-6) pts.push([X(x), Y(y)]); } traces.push(pts); c += chemin(pts, { ouvert: 1, c: q.c || C.bleu, w: q.w || 2.8, d: q.d }); return R; };
    R.brisee = (pts, q = {}) => { traces.push(pts.map(p => [X(p[0]), Y(p[1])])); c += chemin(pts.map(p => [X(p[0]), Y(p[1])]), { ouvert: 1, c: q.c || C.bleu, w: 2.8 }); if (q.pts) pts.forEach(p => { c += rond(X(p[0]), Y(p[1]), 3.2, { f: q.c || C.bleu, w: 0 }); }); return R; };
    R.trait = (a, b, q = {}) => { c += ligne(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), { c: C.orange, w: 2.2, d: "5 5", ...q }); return R; };
    R.fl = (a, b, q = {}) => { c += fleche(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), { c: C.orange, w: 2.4, ...q }); return R; };
    R.pt = (p, n, q = {}) => { if (!grad.some(g => g.p)) { const x = X(p[0]), y = Y(p[1]); traces.push([[x - 5, y - 5], [x + 5, y + 5]], [[x - 5, y + 5], [x + 5, y - 5]]); if (n) { const u = x + (q.dx == null ? 11 : q.dx), v = y + (q.dy == null ? -11 : q.dy); traces.push([[u - 5, v - 5], [u + 5, v + 5]], [[u - 5, v + 5], [u + 5, v - 5]]); } } c += croix(X(p[0]), Y(p[1]), { k: 4.5, c: q.c || C.encre, w: 2.4 }); if (n) c += txt(X(p[0]) + (q.dx == null ? 11 : q.dx), Y(p[1]) + (q.dy == null ? -11 : q.dy), n, { s: 15, c: q.c }); return R; };
    R.txt = (p, t, q = {}) => { c += txt(X(p[0]) + (q.dx || 0), Y(p[1]) + (q.dy || 0), t, q); return R; };
    R.sur = (pts, q = {}) => { c += surligne(pts.map(p => [X(p[0]), Y(p[1])]), q); return R; };
    R.spot = (p, r, q) => { c += tache(X(p[0]), Y(p[1]), r, q); return R; };
    R.avec = fn => { const g = c; fn(R); const s = svg(h, g + nombres() + c.slice(g.length), R.alt || "Graphique"); c = g; return s; };
    R.svg = alt => { R.alt = alt; return svg(h, c + nombres(), alt || "Graphique"); }; return R;
  }

  // ---------- droite graduée ----------
  function droite(o) {
    const h = o.h || 84, y = o.y || 46, g = 24, X = v => g + (L - 2 * g) * (v - o.min) / (o.max - o.min); let c = o.fleche === false ? ligne(g, y, L - g, y, { w: 2 }) : fleche(8, y, L - 6, y, { w: 2, k: 8 });
    const n = Math.round((o.max - o.min) / o.pas);
    for (let i = 0; i <= n; i += 1) { const v = o.min + i * o.pas, gr = o.gros ? Math.abs(v / o.gros - Math.round(v / o.gros)) < 1e-6 : true; c += ligne(X(v), y - (gr ? 9 : 5), X(v), y + (gr ? 9 : 5), { w: gr ? 2.2 : 1.5 }); }
    { const l = (o.noms || []).slice().sort((a, b) => a[0] - b[0]), nu = t => String(t).replace(/<[^>]+>/g, "").length * 4.1 + 2, dx = l.map(() => 0); for (let i = 1; i < l.length; i += 1) { const m = nu(l[i - 1][1]) + nu(l[i][1]) + 4 - (X(l[i][0]) + dx[i] - X(l[i - 1][0]) - dx[i - 1]); if (m > 0 && m < 14 && !/</.test(l[i][1] + l[i - 1][1])) { dx[i - 1] -= m / 2; dx[i] += m / 2; } } l.forEach(([v, t, q], i) => { c += txt(X(v) + dx[i], y + 23, t, { s: 15, ...(q || {}) }); }); }
    (o.pts || []).forEach(([v, t, q]) => { c += croix(X(v), y, { c: (q && q.c) || C.bleu, k: 5 }) + (t ? txt(X(v), y - (o.sauts || []).reduce((m, z) => Math.abs(z[0] - v) < 1e-9 || Math.abs(z[1] - v) < 1e-9 ? Math.max(m, Math.min(26, 10 + Math.abs(X(z[1]) - X(z[0])) / 3) + 13) : m, 22), t, { s: 16, c: (q && q.c) || C.bleu }) : ""); });
    (o.sauts || []).forEach(([a, b, t, q]) => { const xa = X(a), xb = X(b), hh = Math.min(26, 10 + Math.abs(xb - xa) / 3), col = (q && q.c) || C.orange; c += `<path d="M${f1(xa)} ${y - 8}Q${f1((xa + xb) / 2)} ${f1(y - 8 - 2 * hh + 8)} ${f1(xb)} ${y - 8}" fill="none" stroke="${col}" stroke-width="2"/>` + (t ? txt((xa + xb) / 2, y - hh - 12, t, { s: 13, c: col }) : ""); });
    return svg(h, c + (o.plus ? o.plus(X, y) : ""), o.alt || "Droite graduée");
  }

  // ---------- statistiques ----------
  function barres(noms, vals, o = {}) {
    const h = o.h || 200, max = o.max, pas = o.pas, g = 34, b = 26, t = 18, Y = v => h - b - (h - b - t) * v / max, w = (L - g - 8) / noms.length; let c = "";
    for (let v = 0; v <= max + 1e-9; v += pas) { c += ligne(g, Y(v), L - 6, Y(v), { c: v ? "#d5e2eb" : C.encre, w: v ? 1 : 2 }); if (!o.nums || Math.round(v / pas) % o.nums === 0) c += txt(g - 6, Y(v), A.nb(v), { s: 13, a: "end", w: 600 }); }
    noms.forEach((n, i) => { const k = (o.vif || []).includes(i); if (vals[i] != null) c += rect(g + w * i + w * .2, Y(vals[i]), w * .6, h - b - Y(vals[i]), { f: k ? C.fOrange : C.fBleu, c: k ? C.orange : C.bleu, w: 2 }); c += txt(g + w * (i + .5), h - 11, n, { s: 13 }); if (o.trait && o.trait.includes(i)) c += ligne(g, Y(vals[i]), g + w * (i + .5), Y(vals[i]), { c: C.orange, d: "5 5", w: 2.2 }); if (o.dits && o.dits[i] != null) c += txt(g + w * (i + .5), Y(vals[i]) - 9, o.dits[i], { c: C.vert }); });
    if (o.titre) c += txt(g, 7, o.titre, { s: 13, a: "start", c: C.gris });
    return svg(h, c + (o.plus ? o.plus(i => g + w * (i + .5), Y) : ""), "Diagramme en bâtons");
  }
  const TEINTES = [[C.fBleu, C.bleu], [C.fOrange, C.orange], [C.fViolet, C.violet], [C.fTeal, C.teal], [C.fRouge, C.rouge], [C.fJaune, "#8a6a00"]];
  function secteurs(parts, o = {}) {
    const h = o.h || 180, R = h / 2 - 8, cx = o.cx || L / 2, cy = h / 2; let a = -Math.PI / 2, c = "";
    const tot = parts.reduce((s, p) => s + p.v, 0);
    parts.forEach((p, i) => { const d = 2 * Math.PI * p.v / tot, b = a + d, [f, s] = TEINTES[(p.k == null ? i : p.k) % 6]; c += `<path d="M${f1(cx)} ${f1(cy)}L${f1(cx + R * Math.cos(a))} ${f1(cy + R * Math.sin(a))}A${R} ${R} 0 ${d > Math.PI ? 1 : 0} 1 ${f1(cx + R * Math.cos(b))} ${f1(cy + R * Math.sin(b))}Z" fill="${p.f || f}" stroke="${o.trait || s}" stroke-width="1.8" stroke-linejoin="round"${p.t != null ? ` data-t="${p.t}" class="tap"` : ""}/>`; const m = (a + b) / 2, k = o.k || .62; if (p.n) (Array.isArray(p.n) ? p.n : [p.n]).forEach((n, j, l) => { c += txt(cx + R * k * Math.cos(m), cy + R * k * Math.sin(m) + (j - (l.length - 1) / 2) * 16, n, { s: 14, c: p.c || C.encre, halo: false }); }); a = b; });
    return svg(h, c + (o.plus || ""), "Diagramme circulaire");
  }
  const tableau = (lignes, o = {}) => `<table class="tab${o.petit ? " petit" : ""}"><tbody>${lignes.map((l, i) => "<tr>" + l.map((x, j) => { const te = (o.tete !== false && j === 0) || (o.haut && i === 0); const cl = o.vif && o.vif(i, j); return `<${te ? "th" : "td"}${cl ? ` class="${cl === true ? "vif" : cl}"` : ""}>${x}</${te ? "th" : "td"}>`; }).join("") + "</tr>").join("")}</tbody></table>`;

  // ---------- quadrillage ----------
  function grille(nx, ny, o = {}) {
    const e = o.e || Math.min(26, 320 / nx, 210 / ny), w = nx * e, ox = (L - w) / 2, oy = o.oy || 6, h = ny * e + oy + 6, X = x => ox + x * e, Y = y => oy + (ny - y) * e; let c = "";
    for (let i = 0; i <= nx; i += 1) c += ligne(X(i), oy, X(i), oy + ny * e, { c: "#cfdde7", w: 1 });
    for (let j = 0; j <= ny; j += 1) c += ligne(ox, Y(j), ox + w, Y(j), { c: "#cfdde7", w: 1 });
    const Q = { X, Y, e, h }; Q.brut = s => { c += s; return Q; };
    Q.poly = (pts, q = {}) => { c += chemin(pts.map(p => [X(p[0]), Y(p[1])]), { f: C.fBleu, c: C.bleu, ...q }); return Q; };
    Q.case = (x, y, q = {}) => { c += rect(X(x), Y(y + 1), e, e, { f: C.fBleu, c: C.bleu, w: 1.4, ...q }); return Q; };
    Q.seg = (a, b, q = {}) => { c += ligne(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), q); return Q; };
    Q.fl = (a, b, q = {}) => { c += fleche(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), { w: 2.4, ...q }); return Q; };
    Q.pt = (p, n, q = {}) => { c += croix(X(p[0]), Y(p[1]), { k: 4, c: q.c || C.encre, w: 2.2 }); if (n) c += txt(X(p[0]) + (q.dx == null ? 10 : q.dx), Y(p[1]) + (q.dy == null ? -10 : q.dy), n, { c: q.c, s: 14 }); return Q; };
    Q.txt = (p, t, q = {}) => { c += txt(X(p[0]) + (q.dx || 0), Y(p[1]) + (q.dy || 0), t, q); return Q; };
    Q.cibles = (q = {}) => { const m = q.m || 0; for (let x = m; x <= nx - m; x += 1) for (let y = m; y <= ny - m; y += 1) c += `<circle class="cible" data-p="${x},${y}" tabindex="0" role="button" aria-label="Point ${x + 1}, ${y + 1}" cx="${f1(X(x))}" cy="${f1(Y(y))}" r="${f1(e * .47)}"/>`; return Q; };
    Q.sur = (pts, q = {}) => { c += surligne(pts.map(p => [X(p[0]), Y(p[1])]), q); return Q; };
    Q.spot = (p, r, q) => { c += tache(X(p[0]), Y(p[1]), r, q); return Q; };
    Q.avec = fn => { const g = c; fn(Q); const s = svg(h, lettresDevant(c), Q.alt || "Figure sur un quadrillage"); c = g; return s; };
    Q.svg = alt => { Q.alt = alt; return svg(h, lettresDevant(c), alt || "Figure sur un quadrillage"); }; return Q;
  }

  // ---------- solides ----------
  function cubes(H, o = {}) { // H[y][x] : hauteurs ; y = 0 au fond
    const ny = H.length, nx = H[0].length, mz = Math.max(...H.flat()), e = o.e || Math.min(30, 300 / ((nx + ny) * .87), 180 / ((nx + ny) * .5 + mz)), cx = e * .87, cy = e * .5, w = (nx + ny) * cx, ox = (L - w) / 2 + ny * cx, oy = 8 + mz * e, P = (x, y, z) => [ox + (x - y) * cx, oy + (x + y) * cy - z * e];
    let c = ""; const h = 16 + mz * e + (nx + ny) * cy;
    for (let z = 0; z < mz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1) if (H[y][x] > z) { const T = o.teinte && o.teinte(x, y, z), F = T || ["#e4effc", "#b9d5f6", "#8fbbee"]; const s = { c: "#24507f", w: 1.3 }; c += chemin([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], { ...s, f: F[0] }) + chemin([P(x, y + 1, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x, y + 1, z)], { ...s, f: F[1] }) + chemin([P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x + 1, y, z)], { ...s, f: F[2] }); }
    if (o.fleches) { const a = P(nx / 2, ny + .2, 0), b = P(nx + .2, ny / 2, 0), v = (p, s, t, k) => { const u = [s * .87, .5], q = [p[0] + u[0] * 27, p[1] + u[1] * 27], n = [-u[1], u[0]], m = [p[0] + u[0] * 10, p[1] + u[1] * 10]; return ligne(q[0], q[1], m[0], m[1], { c: k, w: 3.4 }) + chemin([p, [m[0] + n[0] * 6, m[1] + n[1] * 6], [m[0] - n[0] * 6, m[1] - n[1] * 6]], { f: k, c: k, w: 1 }) + txt(q[0] + s * 6, q[1] + 11, t, { s: 17, c: k }); }; c += v(a, -1, "face", C.orange) + v(b, 1, "droite", C.violet); }
    return svg(h + (o.fleches ? 26 : 0), c, "Assemblage de cubes");
  }
  const P3 = (x, y, z, e, ox, oy) => [ox + e * (x + .45 * y), oy - e * (z + .38 * y)];
  // pavé a × b × c (largeur, profondeur, hauteur)
  function pave(a, b, c0, o = {}) {
    const h = o.h || 170, wt = a + .45 * b, ht = c0 + .38 * b, e = Math.min((L - 130) / wt, (h - 50) / ht), ox = (L - e * wt) / 2 + (o.dx || 0), oy = h - (h - e * ht) / 2 - 4, p = (x, y, z) => P3(x, y, z, e, ox, oy); const col = o.c || C.bleu, k = { c: col, w: 2 };
    let c = chemin([p(0, 0, 0), p(a, 0, 0), p(a, 0, c0), p(0, 0, c0)], { ...k, f: "#eaf3fe" }) + chemin([p(a, 0, 0), p(a, b, 0), p(a, b, c0), p(a, 0, c0)], { ...k, f: "#cfe2fa" }) + chemin([p(0, 0, c0), p(a, 0, c0), p(a, b, c0), p(0, b, c0)], { ...k, f: "#dcebfd" });
    const d = { c: col, w: 1.6, d: "5 5" }, q = p(0, b, 0); [p(0, 0, 0), p(a, b, 0), p(0, b, c0)].forEach(s => { c += ligne(q[0], q[1], s[0], s[1], d); });
    if (o.la) { const m = milieu(p(0, 0, 0), p(a, 0, 0)); c += txt(m[0], m[1] + 14, o.la, { c: o.ca }); }
    if (o.lb) { const m = milieu(p(a, 0, 0), p(a, b, 0)); c += txt(m[0] + 8, m[1] + 9, o.lb, { a: "start", c: o.cb }); }
    if (o.lc) { const m = milieu(p(0, 0, 0), p(0, 0, c0)); c += txt(m[0] - 8, m[1], o.lc, { a: "end", c: o.cc }); }
    (o.noms || []).forEach(([n, x, y, z, dx, dy]) => { const s = p(x * a, y * b, z * c0); c += txt(s[0] + dx, s[1] + dy, n, { s: 15 }); });
    return svg(h, c + (o.plus ? o.plus(p) : ""), o.alt || "Pavé droit");
  }
  const ell = (x, y, rx, ry, o = {}) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${o.f || "none"}" stroke="${o.c || C.bleu}" stroke-width="2"${o.d ? ' stroke-dasharray="5 5"' : ""}/>`;
  const demiEll = (x, y, rx, ry, bas, o = {}) => `<path d="M${f1(x - rx)} ${f1(y)}A${f1(rx)} ${f1(ry)} 0 0 ${bas ? 0 : 1} ${f1(x + rx)} ${f1(y)}" fill="none" stroke="${o.c || C.bleu}" stroke-width="2"${o.d ? ' stroke-dasharray="5 5"' : ""}/>`;
  function rondSolide(sorte, r, H, o = {}) { // cylindre, cone, boule
    const h = o.h || 170, x = L / 2, e = Math.min(100 / r, sorte === "boule" ? 1e9 : (h - 46) / (H + .6 * r), (h - 24) / (sorte === "boule" ? 2 * r : 1)), R = r * e, b = R * .3; let c = "";
    if (sorte === "boule") { c = rond(x, h / 2, R, { f: "#eaf3fe", c: C.bleu, w: 2 }) + demiEll(x, h / 2, R, b, 1) + demiEll(x, h / 2, R, b, 0, { d: 1 }) + rond(x, h / 2, 2.6, { f: C.encre, w: 0 }); if (o.lr) c += ligne(x, h / 2, x + R, h / 2, { c: C.orange, w: 2.4 }) + txt(x + R / 2, h / 2 - 11, o.lr, { c: C.orange }); return svg(h, c, "Boule"); }
    const Hh = H * e, yb = (h + Hh) / 2 + 2, yh = yb - Hh;
    if (sorte === "cylindre") c = `<path d="M${f1(x - R)} ${f1(yh)}V${f1(yb)}A${f1(R)} ${f1(b)} 0 0 0 ${f1(x + R)} ${f1(yb)}V${f1(yh)}" fill="#eaf3fe" stroke="${C.bleu}" stroke-width="2"/>` + demiEll(x, yb, R, b, 0, { d: 1 }) + ell(x, yh, R, b, { f: "#dcebfd" });
    else c = `<path d="M${f1(x - R)} ${f1(yb)}L${x} ${f1(yh)}L${f1(x + R)} ${f1(yb)}A${f1(R)} ${f1(b)} 0 0 1 ${f1(x - R)} ${f1(yb)}" fill="#eaf3fe" stroke="${C.bleu}" stroke-width="2" stroke-linejoin="round"/>` + demiEll(x, yb, R, b, 0, { d: 1 });
    if (o.lr) c += rond(x, sorte === "cylindre" ? yh : yb, 2.4, { f: C.encre, w: 0 }) + ligne(x, sorte === "cylindre" ? yh : yb, x + R, sorte === "cylindre" ? yh : yb, { c: C.orange, w: 2.4 }) + (sorte === "cylindre" ? txt(x + R / 2, yh - 11 - b * .87, o.lr, { c: C.orange }) : txt(x + R / 2, yb + b + 12, o.lr, { c: C.orange }));
    if (o.lh) { if (sorte === "cone") c += ligne(x, yh, x, yb, { c: C.violet, d: "5 5" }) + txt(x - 6, yb - Hh * .32, o.lh, { c: C.violet, a: "end" }); else c += fleche(x + R + 14, yb, x + R + 14, yh, { c: C.violet, k: 7 }) + fleche(x + R + 14, yh, x + R + 14, yb, { c: C.violet, k: 7 }) + txt(x + R + 22, (yb + yh) / 2, o.lh, { c: C.violet, a: "start" }); }
    if (o.ld) c += ligne(x - R, yh, x + R, yh, { c: C.orange, w: 2.4 }) + txt(x, yh - b - 10, o.ld, { c: C.orange });
    return svg(h, c + (o.plus ? o.plus(x, yb, yh, R, b) : ""), sorte === "cylindre" ? "Cylindre" : "Cône");
  }
  function polyedre(S, F, o = {}) { // S : sommets 3D, F : faces visibles, o.caches : arêtes cachées
    const h = o.h || 170, brut = S.map(s => [s[0] + .45 * s[1], s[2] + .38 * s[1]]), x0 = Math.min(...brut.map(p => p[0])), x1 = Math.max(...brut.map(p => p[0])), y0 = Math.min(...brut.map(p => p[1])), y1 = Math.max(...brut.map(p => p[1])), e = Math.min((L - 100) / (x1 - x0), (h - 40) / (y1 - y0)), P = brut.map(p => [(L - e * (x1 - x0)) / 2 + e * (p[0] - x0), h - (h - e * (y1 - y0)) / 2 - e * (p[1] - y0)]); let c = "";
    const tons = ["#eaf3fe", "#cfe2fa", "#dcebfd", "#e3effd"]; F.forEach((f, i) => { c += chemin(f.map(k => P[k]), { f: o.vif === i ? C.fOrange : tons[i % 4], c: o.c || C.bleu }); }); (o.caches || []).forEach(([a, b]) => { c += ligne(P[a][0], P[a][1], P[b][0], P[b][1], { c: C.bleu, w: 1.6, d: "5 5" }); });
    return svg(h, c + (o.plus ? o.plus(P) : ""), o.alt || "Solide");
  }

  // ---------- hasard ----------
  const COULEURS = { rouge: ["#e2574c", "#8e1c14"], bleue: ["#4b8fe2", "#0b3f86"], verte: ["#4db07a", "#125c36"], jaune: ["#f4c945", "#7a5a00"], noire: ["#4a5560", "#1a2026"] };
  function urne(liste, o = {}) {
    const n = liste.length, k = n <= 5 ? n : Math.ceil(n / 2), rg = Math.ceil(n / k), r = 14, w = k * 34 + 20, h = rg * 34 + 22, x0 = (L - w) / 2; let c = `<path d="M${x0} 8V${h}Q${x0} ${h + 8} ${x0 + 8} ${h + 8}H${x0 + w - 8}Q${x0 + w} ${h + 8} ${x0 + w} ${h}V8" fill="#f6fafc" stroke="${C.gris}" stroke-width="2.4"/>`;
    liste.forEach((b, i) => { const [f, s] = COULEURS[b.c] || ["#fff", C.encre], x = x0 + 27 + (i % k) * 34, y = 24 + Math.floor(i / k) * 34; if ((o.vif || []).includes(i)) c += tache(x, y, 17.5, { c: o.vert ? C.vert : JAUNE, op: o.vert ? .5 : .8 }); c += `<g data-t="${i}" class="tap">` + rond(x, y, r, { f, c: s, w: 2 }) + txt(x, y + .5, b.n != null ? b.n : b.c[0].toUpperCase(), { s: 14, c: b.c === "jaune" || !COULEURS[b.c] ? C.encre : "#fff", halo: false, w: 800 }) + "</g>"; });
    return svg(h + 14, c + (o.plus || ""), "Sac de boules");
  }

  // ---------- chaîne d'opérations ----------
  // boites : ["?", ["× 3"], "□"…] : nombres et flèches en alternance
  function chaine(bx, fl, o = {}) {
    const n = bx.length, w = Math.min(70, (L - 12) / (n + (n - 1) * .75)), g = (L - 12 - n * w) / Math.max(1, n - 1); let c = ""; const y = 44;
    bx.forEach((t, i) => { const x = 6 + i * (w + g), q = (o.vert || []).includes(i); c += rect(x, y - 18, w, 36, { r: 9, f: q ? C.fVert : "#f4f9fe", c: q ? C.vert : C.bleu, w: 2 }) + txt(x + w / 2, y + 1, t, { s: 16, c: q ? C.vert : C.encre, halo: false }); if (i < n - 1) { c += fleche(x + w + 3, y, x + w + g - 3, y, { c: C.orange, k: 7 }) + txt(x + w + g / 2, y - 15, fl[i], { s: 14, c: C.orange }); if (o.retour) c += fleche(x + w + g - 3, y + 36, x + w + 3, y + 36, { c: C.violet, k: 7 }) + txt(x + w + g / 2, y + 51, o.retour[i], { s: 14, c: C.violet }); } });
    return svg(o.retour ? 112 : 70, c, "Chaîne d’opérations");
  }

  // ---------- blocs de programme ----------
  const TEINTE_BLOC = { ev: "ev", mv: "mv", va: "va", bo: "bo", ap: "ap" };
  const progs = []; // les programmes dessinés pour la question en cours, relus par l’aide « pas à pas »
  function blocs(l, o = {}) { if (!o.muet) progs.push(l); let k = -1; const f = (b, niv) => { k += 1; const i = k, vif = o.vif === i || (Array.isArray(o.vif) && o.vif.includes(i)); const [t, x, dans, sinon] = b; const s = A.rond(x).replace(/\[([^\]]*)\]/g, '<span class="val">$1</span>').replace(/\{([^}]*)\}/g, (m, v) => `<span class="var">${A.rond(v)}</span>`); return `<div class="bl ${TEINTE_BLOC[t]}${vif ? " vif" : ""}"${o.tap ? ` data-t="${i}"` : ""}><span class="li">${s}</span>${dans ? `<div class="in">${dans.map(d => f(d, niv + 1)).join("")}</div>${sinon ? `<span class="li">sinon</span><div class="in">${sinon.map(d => f(d, niv + 1)).join("")}</div>` : ""}<span class="fin"></span>` : ""}</div>`; }; const lg = (b, n) => Math.max(b[1].replace(/<[^>]*>|[\[\]{}]/g, "").length + 2 * n + (b[1].match(/[\[{]/g) || []).length, ...[...(b[2] || []), ...(b[3] || [])].map(d => lg(d, n + 1))), m = Math.max(...l.map(b => lg(b, 0))); return `<div class="blocs${m > 29 ? " bt2" : m > 24 ? " bt1" : ""}">${l.map(b => f(b, 0)).join("")}</div>`; }

  // ---------- dessins des aides ----------
  // piles de cubes à égaliser : je prends un cube, je le pose sur une autre pile
  function piles(v, o = {}) { const n = v.length, mx = o.mx || Math.max(...v), u = Math.min(17, 150 / (mx + 1.4)), w = Math.min(60, 320 / n), h = (mx + 1.5) * u + 6; let c = "";
    v.forEach((x, i) => { const X = 170 - n * w / 2 + (i + .5) * w, s = TEINTES[i % 5]; c += `<g data-t="${i}" class="tap"><rect x="${X - w / 2}" y="0" width="${w}" height="${h + 24}" fill="#fff" fill-opacity="0"/>`; for (let k = 0; k < x; k += 1) c += rect(X - u / 2, h - (k + 1) * u, u, u, { r: 3, f: s[0], c: s[1], w: 1.8 }); if (o.main === i) c += rect(X - u / 2, h - (x + 1) * u - 9, u, u, { r: 3, f: C.orange, c: C.orange, w: 1.8 }); c += ligne(X - w / 2 + 6, h + 1, X + w / 2 - 6, h + 1, { w: 2 }) + (o.sans ? "" : txt(X, h + 14, x + (o.main === i ? 1 : 0), { s: 15, c: o.ok ? C.vert : C.encre })) + "</g>"; });
    return svg(h + 26, c, "Des piles de cubes"); }
  // les déplacements qui mettent toutes les piles à la même hauteur
  function nivelerPiles(v) { const e = [v.slice()], m = v.reduce((a, b) => a + b, 0) / v.length; for (let g = 0; g < 60; g += 1) { const w = e[e.length - 1].slice(), a = w.indexOf(Math.max(...w)), b = w.indexOf(Math.min(...w)); if (w[a] <= m) break; w[a] -= 1; w[b] += 1; e.push(w); } return e; }
  const jeuPiles = v => ({ geste: "jeu", debut: { v, m: null }, d: piles(v), dessin: e => piles(e.v, { main: e.m, mx: Math.max(...v) + 1 }), toucher: (e, t) => { const i = +t, w = e.v.slice(); if (e.m == null) { if (!w[i]) return e; w[i] -= 1; return { v: w, m: i }; } if (w[i] > Math.max(...v)) return e; w[i] += 1; return { v: w, m: null }; } });
  // un arbre des choix à deux étages
  function arbre(a, b, f) { const N = a.length * b.length, w = 326 / N; let c = "", z = ""; a.forEach((x, i) => { const X = 7 + w * b.length * (i + .5); c += ligne(170, 8, X, 46, { c: C.bleu, w: 1.8 }); z += rond(X, 56, 12, { f: "#fff", c: C.bleu, w: 1.8 }) + txt(X, 57, x, { s: 14, c: C.bleu, halo: false }); b.forEach((y, j) => { const Y = 7 + w * (i * b.length + j + .5), k = f && f(i, j); c += ligne(X, 68, Y, 104, { c: k ? C.orange : "#9bb6cb", w: k ? 3 : 1.6 }); z += txt(Y, 114, y, { s: w < 15 ? 12 : 14, c: C.orange }); }); }); return svg(124, c + z, "Un arbre des choix"); }
  // schéma en barres à l'échelle : lignes = [nom, [[longueur, texte, couleur?]…], total?] ; couleur : "o" orange, "v" vert, "n" vide
  const modele = (L, o = {}) => { const T = { o: [C.fOrange, C.orange], v: [C.fVert, C.vert], n: ["#fff", C.gris], b: [C.fBleu, C.bleu] }, g = Math.max(0, ...L.map(l => l[0] ? longueur(String(l[0])) * .95 + 10 : 0)), x0 = 8 + g, W = 332 - x0, M = o.max || Math.max(...L.map(l => l[1].reduce((s, p) => s + p[0], 0))), e = W / M, h = o.h || 34; let y = 4, c = ""; const ch = L.some(l => l[1].some(p => /^[?𝑥x]$/.test(String(p[1]).trim()))); const som = l => l[1].reduce((s, p) => s + p[0], 0), lie = i => L[i + 1] && !o.libre && L[i + 1][2] == null && Math.abs(som(L[i]) - som(L[i + 1])) < 1e-6 && (o.colle || (L[i][1].length === 1) !== (L[i + 1][1].length === 1)); L.forEach((l, i) => { let x = x0, bas = 0; const w = l[1].reduce((s, p) => s + p[0], 0) * e; if (l[2] != null) { const q = /^[?𝑥x]$/.test(String(l[2]).trim()); c += rect(x0, y, w, 28, { f: q ? C.fOrange : "#f1f5f9", c: q ? C.orange : C.encre, w: 2 }) + txt(Math.max(x0 + longueur(String(l[2])) / 2 + 3, x0 + w / 2), y + 14.5, l[2], { s: 15, halo: false }); y += 28; } if (l[0]) c += txt(x0 - 8, y + h / 2, l[0], { s: 14, a: "end" }); l[1].forEach(([n, t, k]) => { if (ch && !o.brut) { if (/^[?𝑥x]$/.test(String(t).trim())) k = "o"; else if (k === "o" && t !== "" && t != null) k = "b"; } const z = T[k || "b"], p = n * e; c += rect(x, y, p, h, { f: z[0], c: z[1], w: 2 }); if (t != null && t !== "") { const lt = longueur(String(t)), sous = l[1].length > 1 && lt * .8 > p - 3 && !lie(i), dehors = lt * .86 > p && l[1].length === 1 && x + p + lt + 8 < 332; if (sous) bas = 15; c += sous ? txt(x + p / 2, y + h + 9, t, { s: 13 }) : dehors ? txt(x + p + 7, y + h / 2, t, { s: 15, a: "start" }) : txt(x + p / 2, y + h / 2, t, { s: lt > p - 4 ? 12 : 15, halo: false }); } x += p; }); y += h + bas + (lie(i) ? 0 : 12); }); return svg(y - 6, c, o.alt || "Schéma en barres"); };
  return { lettresDevant, modele, piles, nivelerPiles, jeuPiles, arbre, JAUNE, surligne, tache, plus, C, L, svg, txt, ligne, rect, rond, chemin, fleche, croix, rad, pol, tourner, milieu, triangleCotes, triangleAngles, fig, repere, droite, barres, secteurs, TEINTES, tableau, grille, cubes, pave, rondSolide, polyedre, ell, demiEll, urne, COULEURS, chaine, blocs, progs, longueur };
});
