// Automatismes du collège — une classe d'essai : des élèves inventés, simulés
// avec les vraies règles (mêmes questions, mêmes erreurs, mêmes retours).
(function (root) {
  "use strict";
  const A = root.AUTO, P = root.PROG;
  const NOMS = [["Inès", "B", .93, .9], ["Malo", "C", .88, .8], ["Aya", "D", .82, .9], ["Tom", "F", .74, .7], ["Lina", "G", .7, .8], ["Noé", "H", .66, .5], ["Sofia", "K", .62, .8], ["Yanis", "L", .6, .6], ["Zoé", "M", .55, .7], ["Adam", "P", .5, .4], ["Lou", "R", .42, .6], ["Ilyes", "T", .8, .12]];
  // une réponse fausse plausible : une erreur prévue, sinon rien
  function fausse(q, r) {
    const n = v => A.nb(v).replace(/[\u202f\u00a0]/g, "").replace("−", "-");
    if (q.cases) { const l = (q.erreurs || []).map(e => Array.isArray(e[0]) ? e[0] : [e[0]]).filter(v => v.length === q.cases.length && v.every(x => typeof x === "number" && isFinite(x))).filter(v => !A.corriger(q, v.map(n)).juste); return l.length && r.oui(.85) ? r.parmi(l).map(n) : null; }
    if (q.choix) return r.parmi(q.choix.map((_, i) => i).filter(i => i !== q.bon));
    if (q.ordre) return q.ordre.slice().reverse(); if (q.multi) { const l = q.bons.slice(); if (l.length > 1 && r.oui()) l.pop(); else l.push(q.multi.findIndex((_, i) => !q.bons.includes(i))); return l.sort((a, b) => a - b); }
    const e = (q.erreurs || []).filter(x => typeof x[0] === "string"); return e.length ? r.parmi(e)[0] : null;
  }
  // l'ordre proposé par « Commencer » : les titres tournent
  const suite = niveau => { const f = new Set(), l = []; let d = null, e; while ((e = A.tourne(niveau, x => f.has(x.id), x => !f.has(x.id), d))) { f.add(e.id); l.push(e); d = A.titreDe(e); } return l; };
  function simuler(niveau, force, assidu, graine, auj, jours = 34) {
    const r = A.hasard(graine), p = P.neuf(), carte = suite(niveau), dur = {}; carte.forEach(e => { dur[e.id] = e.sortes.map(() => (r.oui(.22) ? -.3 : .04)); });
    const savoir = (e, s) => Math.max(.12, Math.min(.98, force + dur[e.id][s] + .05 * (P.voir(p, e.id).t || 0) + (P.voir(p, e.id).a & (1 << s) ? .16 : 0)));
    // la question n'est fabriquée que pour une réponse fausse : la classe d'essai s'ouvre tout de suite
    const poser = (e, k, j) => { const g = r.ent(1, 1e9), ok = r() < savoir(e, k); P.repondre(p, { etoile: e.id, sorte: k, graine: g }, ok, ok ? null : fausse(A.question(e.id, k, g, true), r), j, r.ent(8, 40)); return ok; };
    const serie = e => { const n = A.taille(e), l = []; while (l.length < n) l.push(...r.melange(e.sortes.map((_, i) => i))); l.length = n; return l; };
    for (let j = auj - jours; j <= auj; j += 1) {
      const sem = new Date(j * 864e5).getUTCDay(); if (sem === 0 || sem === 6 || r() > assidu * .75) continue; if (assidu < .2 && j > auj - 9) break;
      P.paquet(p, j, id => A.parId(id), id => A.parId(id).sortes.length, r).forEach(z => { const e = A.parId(z.id), o = { types: e.sortes.length, autre: z.autre, sorte: z.sortes }; let f = 0; z.sortes.forEach(k => { if (!poser(e, k, j)) { f += 1; o.ratee = k; } }); if (f && !z.premier && !poser(e, z.sortes[0], j)) f = 2; P.finRetour(p, z.id, !f ? "juste" : f === 1 ? "repris" : "rate", j, o); });
      for (let n = r.ent(1, 2); n > 0; n -= 1) { const e = carte.find(x => P.voir(p, x.id).s === 3) || carte.filter(x => P.voir(p, x.id).s !== 2)[r.ent(0, 1)]; if (!e) break; if (P.voir(p, e.id).t > 0 || r.oui(.4)) e.sortes.forEach((_, s) => { if (r.oui(.8)) { poser(e, s, j); P.appris(p, e.id, s, j); } }); const qs = serie(e), k = qs.filter(s => poser(e, s, j)).length; P.finTentative(p, e.id, k >= qs.length - A.permis(qs.length), j); }
    }
    return p;
  }
  root.ESSAI = { NOMS, simuler, fausse };
})(typeof window !== "undefined" ? window : globalThis);
