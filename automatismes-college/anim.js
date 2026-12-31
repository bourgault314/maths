// Automatismes du collège — les cours animés (« On fait ensemble »).
// Même principe que Défi calcul : d'une étape à l'autre, ce qui était là reste,
// ce qui change glisse, se trace ou se colore, ce qui part s'efface.
(function (root) {
  "use strict";
  const D = 620, SVG = "http://www.w3.org/2000/svg";
  const calme = () => root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let encours = null; // une seule animation à la fois
  const arreter = () => { if (!encours) return; const e = encours; encours = null; if (e.tour) root.cancelAnimationFrame(e.tour); e.minuteurs.forEach(clearTimeout); e.mouv.forEach(m => { try { m.cancel(); } catch (x) { /* déjà fini */ } }); e.fin.forEach(f => f()); };

  // les morceaux d'un dessin : chaque enfant ; un groupe simple s'ouvre d'un cran
  function morceaux(svg) { const l = []; const voir = (e, prof) => { if (/^(defs|title|clipPath|mask|style)$/.test(e.localName)) return; if (e.localName === "g" && prof < 2 && !e.getAttribute("transform") && !e.hasAttribute("clip-path") && !e.hasAttribute("opacity")) { [...e.children].forEach(x => voir(x, prof + 1)); return; } l.push(e); }; [...svg.children].forEach(e => voir(e, 0)); return l; }
  const NUM = { line: ["x1", "y1", "x2", "y2"], circle: ["cx", "cy", "r"], ellipse: ["cx", "cy", "rx", "ry"], rect: ["x", "y", "width", "height"], text: ["x", "y"] };
  const nombres = s => (String(s).match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number), squelette = s => String(s).replace(/-?\d*\.?\d+(?:e-?\d+)?/g, "#");
  // deux morceaux « de même sorte » : l'un peut devenir l'autre
  const sorte = e => { const t = e.localName; if (t === "text") return "text|" + e.textContent + "|" + e.getAttribute("font-size"); if (t === "path") return "path|" + squelette(e.getAttribute("d")) + "|" + (e.getAttribute("stroke-dasharray") || "") + "|" + (e.getAttribute("fill") === "none" ? 0 : 1); if (NUM[t]) return t + "|" + (e.getAttribute("stroke-dasharray") || ""); return null; };
  const geo = e => e.localName === "path" ? nombres(e.getAttribute("d")) : (NUM[e.localName] || []).map(k => +e.getAttribute(k) || 0);
  const ecart = (a, b) => { const x = geo(a), y = geo(b); if (x.length !== y.length) return 1e9; let s = 0; x.forEach((v, i) => { s += Math.abs(v - y[i]); }); const c = k => (a.getAttribute(k) || "") !== (b.getAttribute(k) || "") ? 40 : 0; return s / Math.max(1, x.length) + c("stroke") + c("fill"); };
  // les points d'un tracé (sans les rayons ni les drapeaux des arcs), et le mouvement (glisser, tourner, agrandir) qui mène de l'un à l'autre
  const NB = { M: 2, L: 2, Q: 4, C: 6, T: 2, S: 4 };
  function points(d) { const l = []; for (const m of String(d).matchAll(/([A-Za-z])([^A-Za-z]*)/g)) { const c = m[1], v = nombres(m[2]); if (/[zZ]/.test(c)) continue; if (c === "A") { for (let i = 0; i + 6 < v.length; i += 7) l.push([v[i + 5], v[i + 6]]); } else if (NB[c]) for (let i = 0; i + 1 < v.length; i += 2) l.push([v[i], v[i + 1]]); else return null; } return l; }
  const drapeaux = d => [...String(d).matchAll(/A([^A-Za-z]*)/g)].map(m => { const v = nombres(m[1]); return v[3] + "" + v[4]; }).join();
  function deplacement(da, db) { const a = points(da), b = points(db); if (!a || !b || a.length !== b.length || a.length < 2 || drapeaux(da) !== drapeaux(db)) return null; let i = 0, j = 1, m = 0; b.forEach((p, x) => b.forEach((q, y) => { const e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e > m) { m = e; i = x; j = y; } })); if (m < 1) return null; const ux = b[j][0] - b[i][0], uy = b[j][1] - b[i][1], vx = a[j][0] - a[i][0], vy = a[j][1] - a[i][1], n = ux * ux + uy * uy, c = (ux * vx + uy * vy) / n, s = (ux * vy - uy * vx) / n, f = ([x, y]) => [a[i][0] + c * (x - b[i][0]) - s * (y - b[i][1]), a[i][1] + s * (x - b[i][0]) + c * (y - b[i][1])]; if (b.some((p, k) => { const q = f(p); return Math.hypot(q[0] - a[k][0], q[1] - a[k][1]) > 1.2; })) return null; const g = b.reduce((z, p) => [z[0] + p[0] / b.length, z[1] + p[1] / b.length], [0, 0]), h = f(g); return { g, dx: h[0] - g[0], dy: h[1] - g[1], a: Math.atan2(s, c) * 180 / Math.PI, k: Math.hypot(c, s) }; }
  const long = e => Math.hypot(e.x2.baseVal.value - e.x1.baseVal.value, e.y2.baseVal.value - e.y1.baseVal.value);
  const accord = (a, e) => { if (e.localName === "path" && /A/.test(e.getAttribute("d"))) return !!deplacement(a.getAttribute("d"), e.getAttribute("d")); if (e.localName === "line") { const x = geo(a), y = geo(e), u = long(a), v = long(e); return a.getAttribute("stroke-width") === e.getAttribute("stroke-width") && (Math.max(u, v) < 2.2 * Math.min(u, v) || Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) < 1); } return true; };
  const doux = q => (q < .5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q));

  function passer(zone, avantHTML, apresHTML, o = {}) {
    arreter(); const lire = t => { const b = document.createElement("div"); b.innerHTML = t || ""; return b; }, A = lire(avantHTML); if (o.poser !== false) zone.innerHTML = apresHTML || "";
    if (calme() || !zone.animate) return 0;
    const E = encours = { mouv: [], minuteurs: [], fin: [], tour: 0, inter: [] }, mv = (e, images, delai, duree, opt) => { const m = e.animate(images, { duration: duree || D, delay: delai || 0, easing: "cubic-bezier(.3,.7,.3,1)", fill: "backwards", ...opt }); E.mouv.push(m); return m; };
    let fin = 0; const na = A.querySelectorAll("svg.des"), nb = zone.querySelectorAll("svg.des");
    if (nb.length) nb.forEach((s, i) => { fin = Math.max(fin, dessin(E, mv, na[i] && na.length === nb.length ? na[i] : null, s, i * 500)); });
    fin = Math.max(fin, tableaux(E, mv, A, zone), calculs(E, mv, A, zone), blocs(E, mv, A, zone));
    if (E.inter.length) { const t0 = performance.now(), pas = t => { if (encours !== E) return; let reste = false; E.inter.forEach(f => { if (f(t - t0)) reste = true; }); E.tour = reste ? root.requestAnimationFrame(pas) : 0; }; E.fin.push(() => E.inter.forEach(f => f(1e9))); pas(t0); }
    E.minuteurs.push(setTimeout(() => { if (encours === E) arreter(); }, fin + 400)); return fin;
  }

  function dessin(E, mv, ancien, neuf, depart) {
    const N = morceaux(neuf), O = ancien ? morceaux(ancien) : [], pris = new Set(), paire = new Map(), idem = new Set();
    const h = e => e.outerHTML; const sac = new Map(); O.forEach((e, i) => { const k = h(e); if (!sac.has(k)) sac.set(k, []); sac.get(k).push(i); });
    N.forEach(e => { const l = sac.get(h(e)); if (l && l.length) { pris.add(l.shift()); idem.add(e); } });
    const rN = N.filter(e => !idem.has(e)), rO = O.map((e, i) => [e, i]).filter(z => !pris.has(z[1]));
    // apparier ce qui reste, sorte par sorte, au plus proche
    const par = new Map(); rO.forEach(z => { const k = sorte(z[0]); if (k) { if (!par.has(k)) par.set(k, []); par.get(k).push(z); } });
    rN.forEach(e => { const k = sorte(e), l = k && par.get(k); if (!l || !l.length) return; let m = -1, d = 1e9; l.forEach((z, i) => { const x = ecart(z[0], e); if (x < d && accord(z[0], e)) { d = x; m = i; } }); const lim = e.localName === "text" ? 400 : e.localName === "line" ? 70 : 130; if (m >= 0 && d < lim) { paire.set(e, l[m][0]); pris.add(l[m][1]); l.splice(m, 1); } });
    // deux dessins qui n'ont presque rien en commun : l'un s'efface, l'autre se construit
    if (!idem.size && paire.size < .7 * Math.max(N.length, O.length)) { paire.clear(); pris.clear(); }
    let fin = depart, t = depart + (paire.size ? 0 : 60);
    // 1. ce qui s'en va
    if (ancien) { const partis = O.filter((_, i) => !pris.has(i)); if (partis.length) { const g = document.createElementNS(SVG, "g"); partis.forEach(e => g.append(e.cloneNode(true))); g.setAttribute("pointer-events", "none"); neuf.append(g); mv(g, [{ opacity: 1 }, { opacity: 0 }], depart, 320, { fill: "both" }); E.fin.push(() => g.remove()); t = Math.max(t, depart + 160); } }
    // 2. ce qui bouge ou se colore
    let bouge = 0; paire.forEach((a, e) => { const x = geo(a), y = geo(e), meme = x.every((v, i) => Math.abs(v - y[i]) < .05); ["fill", "stroke"].forEach(k => { const u = a.getAttribute(k), v = e.getAttribute(k); if (u && v && u !== v && u !== "none" && v !== "none") mv(e, [{ [k]: u }, { [k]: v }], depart, D); }); if (meme) return; bouge = 1; const dep = e.localName === "path" && /A/.test(e.getAttribute("d")) ? deplacement(a.getAttribute("d"), e.getAttribute("d")) : null; if (dep) { const o = e.getAttribute("transform"), T = q => { const z = 1 - q; return `translate(${dep.dx * z} ${dep.dy * z}) rotate(${dep.a * z} ${dep.g[0]} ${dep.g[1]}) translate(${dep.g[0]} ${dep.g[1]}) scale(${1 + (dep.k - 1) * z}) translate(${-dep.g[0]} ${-dep.g[1]})`; }; let bout = false; if (!o) { E.inter.push(ms => { if (bout) return false; const q = Math.max(0, Math.min(1, (ms - depart) / (D * 1.6))); if (q >= 1) { e.removeAttribute("transform"); bout = true; } else e.setAttribute("transform", T(doux(q))); return !bout; }); return; } }
      const vrai = e.localName === "path" ? e.getAttribute("d") : null, sq = vrai && vrai.split(/-?\d*\.?\d+(?:e-?\d+)?/), noms = NUM[e.localName], duree = D * 1.35; let fini = false;
      E.inter.push(ms => { if (fini) return false; const q = Math.max(0, Math.min(1, (ms - depart) / duree)), k = doux(q), z = x.map((v, i) => v + (y[i] - v) * k); if (vrai) e.setAttribute("d", q >= 1 ? vrai : sq.map((s, i) => s + (i < z.length ? Math.round(z[i] * 100) / 100 + (/^\s*$/.test(sq[i + 1] || "x") ? " " : "") : "")).join("")); else noms.forEach((n, i) => e.setAttribute(n, q >= 1 ? y[i] : z[i])); if (q >= 1) fini = true; return !fini; }); });
    if (bouge) t = Math.max(t, depart + D * 1.6);
    // 3. ce qui arrive : les traits se tracent, les surfaces s'ouvrent, les textes viennent après
    const V = rN.filter(e => !paire.has(e)); if (!V.length) return Math.max(fin, t); const n = V.length, max = Math.min(2600, 420 + n * 130), pas = n > 1 ? Math.min(260, max / n) : 0;
    V.forEach((e, i) => { const d = t + i * pas; fin = Math.max(fin, d + D); const k = e.localName, vide = (e.getAttribute("fill") || "") === "none", tiret = e.hasAttribute("stroke-dasharray");
      if (k === "line" && !tiret || k === "path" && vide && !tiret && e.getTotalLength) { let L = 0; try { L = k === "line" ? Math.hypot(e.x2.baseVal.value - e.x1.baseVal.value, e.y2.baseVal.value - e.y1.baseVal.value) : e.getTotalLength(); } catch (x) { L = 0; } if (L > 14) { const cap = e.getAttribute("stroke-linecap"); mv(e, [{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L, opacity: cap ? 0 : 1 }, { opacity: 1, offset: .05 }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0, opacity: 1 }], d, Math.min(900, 260 + L * 3)); return; } }
      if (k === "line" && tiret) { const y = geo(e); let fini = false; mv(e, [{ opacity: 0 }, { opacity: 1 }], d, 90); E.inter.push(ms => { if (fini) return false; const q = Math.max(0, Math.min(1, (ms - d) / 560)); e.setAttribute("x2", y[0] + (y[2] - y[0]) * doux(q)); e.setAttribute("y2", y[1] + (y[3] - y[1]) * doux(q)); fini = q >= 1; if (fini) { e.setAttribute("x2", y[2]); e.setAttribute("y2", y[3]); } return !fini; }); return; }
      if (k === "text") { e.style.transformBox = "fill-box"; e.style.transformOrigin = "center"; if (e.hasAttribute("transform")) mv(e, [{ opacity: 0 }, { opacity: 1 }], d, 320); else mv(e, [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "scale(1.18)", offset: .7 }, { opacity: 1, transform: "scale(1)" }], d, 420); return; }
      if (k === "circle" || k === "rect") { e.style.transformBox = "fill-box"; e.style.transformOrigin = k === "rect" ? "left center" : "center"; if (!e.hasAttribute("transform")) { mv(e, k === "rect" ? [{ opacity: 0, transform: "scaleX(.2)" }, { opacity: 1, transform: "scaleX(1)" }] : [{ opacity: 0, transform: "scale(.2)" }, { opacity: 1, transform: "scale(1)" }], d, 420); return; } }
      mv(e, [{ opacity: 0 }, { opacity: 1 }], d, 420); });
    return fin;
  }
  // un tableau : seules les cases qui changent bougent, l'une après l'autre
  function tableaux(E, mv, A, Z) { let fin = 0; const ta = [...A.querySelectorAll("table.tab")]; [...Z.querySelectorAll("table.tab")].forEach((t, k) => { const c = [...t.querySelectorAll("td,th")], v = ta[k] ? [...ta[k].querySelectorAll("td,th")] : [], nc = x => (x.closest("table").rows.length + "/" + x.closest("tr").cells.length), meme = v.length === c.length && nc(v[0]) === nc(c[0]); const ch = c.filter((x, i) => !meme || v[i].innerHTML !== x.innerHTML || v[i].className !== x.className), pas = Math.min(180, 1800 / Math.max(1, ch.length)); ch.forEach((x, i) => { const j = c.indexOf(x), txt = !meme || v[j].innerHTML !== x.innerHTML; fin = Math.max(fin, i * pas + 500); mv(x, txt ? [{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "scale(1.08)", offset: .7 }, { opacity: 1, transform: "none" }] : [{ backgroundColor: "#fff" }, { backgroundColor: getComputedStyle(x).backgroundColor }], i * pas, 480); }); }); return fin; }
  // un calcul écrit : les lignes nouvelles arrivent une par une, comme au tableau
  function calculs(E, mv, A, Z) { let fin = 0; const ca = [...A.querySelectorAll(".cal")].map(x => x.innerHTML.split(/<br\s*\/?>/)); [...Z.querySelectorAll(".cal")].forEach((c, k) => { const vu = ca[k] || [], html = c.innerHTML, l = html.split(/<br\s*\/?>/); c.innerHTML = l.map(x => `<span class="lg">${x}</span>`).join("<br>"); E.fin.push(() => { if (c.isConnected) c.innerHTML = html; }); let n = 0; [...c.querySelectorAll(".lg")].forEach((s, i) => { s.style.display = "inline-block"; if (vu.includes(l[i])) return; const d = 80 + n * 650; n += 1; fin = Math.max(fin, d + 600); mv(s, [{ opacity: 0, clipPath: "inset(-10% 100% -10% 0)" }, { opacity: 1, clipPath: "inset(-10% 0% -10% 0)" }], d, 620); }); }); return fin; }
  // un programme : l'instruction en cours se colore, les nouvelles arrivent
  function blocs(E, mv, A, Z) { let fin = 0; const la = [...A.querySelectorAll(".blocs .li")]; const lb = [...Z.querySelectorAll(".blocs .li")], meme = la.length === lb.length; lb.forEach((x, i) => { if (!meme) { fin = Math.max(fin, i * 120 + 400); mv(x, [{ opacity: 0, transform: "translateX(-14px)" }, { opacity: 1, transform: "none" }], i * 120, 380); } else if (la[i].className !== x.className || (la[i].getAttribute("style") || "") !== (x.getAttribute("style") || "") || la[i].parentNode.className !== x.parentNode.className) { fin = 600; mv(x, [{ transform: "none" }, { transform: "scale(1.06)", offset: .5 }, { transform: "none" }], 0, 560); } }); return fin; }

  // un geste joué tout seul : la vue passe de 0 à 1, puis le dessin de l'étape prend la place
  function jouer(zone, vue, duree, apres) { arreter(); if (calme()) { apres(); return 0; } const E = encours = { mouv: [], minuteurs: [], fin: [], tour: 0, inter: [] }, t0 = performance.now() + 250, mh = (zone.querySelector("svg.des") || { style: {} }).style.maxHeight; let der = null; const pas = t => { if (encours !== E || !zone.isConnected) return; const q = Math.max(0, Math.min(1, (t - t0) / duree)), s = vue(doux(q)); if (s !== der) { zone.innerHTML = s; der = s; const m = zone.querySelector("svg.des"); if (m && mh) m.style.maxHeight = mh; } if (q < 1) E.tour = root.requestAnimationFrame(pas); else { E.tour = 0; E.minuteurs.push(setTimeout(() => { if (encours !== E) return; encours = null; apres(der); }, 350)); } }; zone.innerHTML = der = vue(0); E.tour = root.requestAnimationFrame(pas); return duree + 600; }
  root.ANIM = { passer, jouer, arreter, calme };
})(window);
