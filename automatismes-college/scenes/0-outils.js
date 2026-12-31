// Les scènes : des aides qui bougent ou se manipulent, ajoutées après coup aux types de questions.
// Une scène montre le plus souvent un autre exemple ; l'aide suivante revient aux nombres de la question.
(function (root) {
  "use strict";
  const A = root.AUTO, D = root.DESSINS, C = D.C, S = root.SCENES = {};
  const borne = x => Math.max(0, Math.min(1, x));
  S.e = (a, b, p) => a + (b - a) * p; // entre a et b
  S.ph = (p, a, b) => { const x = borne((p - a) / (b - a)); return x * x * (3 - 2 * x); }; // l'avancement d'une phase, en douceur
  S.li = (p, a, b) => borne((p - a) / (b - a));
  S.dire = (...l) => p => l.reduce((t, z) => (p >= z[0] - 1e-9 ? z[1] : t), l[0][1]);
  S.nu = t => String(t == null ? "" : t).replace(/<[^>]+>/g, "").replace(/[\u00a0\u202f]/g, " ");
  // ajoute une aide : f(q) rend l'aide, une liste d'aides, ou rien ; o.place (0 : en premier), o.ote : les noms remplacés
  // la réponse attendue, en texte : une aide à exemple fixe prend un autre exemple quand le sien donne la même
  S.rep = q => (q.cases || []).map(c => String(c).replace(".", ",").replace("−", "-")).join("/");
  S.aide = (cles, f, o = {}) => [].concat(cles).forEach(cle => { const [id, k] = cle.split("/"), e = A.parId(id); if (!e) throw new Error("scène sans étoile : " + cle); (k == null ? e.sortes : [e.sortes[+k]]).forEach(s => { if (!s) throw new Error("scène sans type : " + cle); s.scenes = (s.scenes || []).concat({ f, o }); if (s.brut) return; s.brut = s.tirer; const moi = { ...s, tirer: x => { D.progs.length = 0; return s.brut.call(moi, x); } }; s.tirer = r => { const q = moi.tirer(r); s.scenes.forEach(z => { const n = [].concat(z.f(q, s) || []); if (!n.length) return; const ot = [].concat(z.o.ote || []); q.aides = q.aides.filter(a => !ot.includes(a.nom)); q.aides.splice(z.o.place == null ? 0 : z.o.place, 0, ...n); }); return q; }; }); });
  // « 3/4 » dans une légende devient une vraie fraction
  const fr = t => String(t == null ? "" : t).replace(/(−?)(\d+)\/(\d+)/g, (_, m, a, b) => { const f = `<span class="fr"><span>${a}</span><span>${b}</span></span>`; return m ? `<span style="white-space:nowrap">${m}${f}</span>` : f; }), avec = d => typeof d === "function" ? (...z) => fr(d(...z)) : fr(d);
  S.glisse = (nom, vue, dire, o = {}) => (dire = avec(dire), { nom, geste: "glisse", vue, dire: typeof dire === "function" ? dire : undefined, t: typeof dire === "function" ? dire(0) : dire, d: vue(0), ...o });
  S.jeu = (nom, debut, dessin, toucher, dire, o = {}) => (dire = avec(dire), { nom, geste: "jeu", debut, dessin, toucher, dire: typeof dire === "function" ? dire : undefined, t: typeof dire === "function" ? dire(debut) : dire, d: dessin(debut), ...o });
  S.calc = t => `<div class="cal">${t}</div>`;
  S.fond = (x, y, w, h, t, o = {}) => D.rect(x, y, w, h, { r: 7, f: o.f || "#fff", c: o.c || C.gris, w: o.w || 1.8 }) + (t == null ? "" : D.txt(x + w / 2, y + h / 2 + 1, t, { s: o.s || 15, c: o.ct || C.encre, halo: false }));
  S.bulle = (x, y, t) => { const w = Math.max(30, D.longueur(String(t), 15) + 16); return `<path d="M${x} ${y}h${w}v24h-${w - 14}l-10 9v-9h-4z" fill="#fff" stroke="${C.violet}" stroke-width="1.8" stroke-linejoin="round"/>` + D.txt(x + w / 2, y + 12.5, t, { s: 15, halo: false }); };
  // un bonhomme simple ; h : sa hauteur
  S.bonhomme = (x, y, h, c = C.bleu, o = {}) => { const r = h * .16, m = o.marche ? Math.sin(o.marche) * h * .16 : h * .1; return D.rond(x, y - h + r, r, { f: C.fOrange, c, w: 1.8 }) + D.ligne(x, y - h + 2 * r, x, y - h * .36, { c, w: 2.4 }) + D.ligne(x, y - h * .36, x - m, y, { c, w: 2.4 }) + D.ligne(x, y - h * .36, x + m, y, { c, w: 2.4 }) + D.ligne(x, y - h * .56, x - m, y - h * .42, { c, w: 2 }) + D.ligne(x, y - h * .56, x + m, y - h * .42, { c, w: 2 }); };
})(typeof globalThis !== "undefined" ? globalThis : this);
