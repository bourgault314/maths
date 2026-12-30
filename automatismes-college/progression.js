// Automatismes du collège — la progression d'un élève : ce qu'on enregistre.
// Un seul objet JSON par élève, prêt pour le serveur (même principe que Défi calcul).
// Rien d'identifiant ici : ni prénom, ni code.
(function (root, factory) { const api = factory(); if (typeof module === "object" && module.exports) module.exports = api; else root.PROG = api; })(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";
  const VERSION = 1, VERSION_MIN = 1, PLAFOND = 120000;
  const DELAIS = [0, 1, 3, 7, 14, 30, 60];           // boîte 1 à 6, en jours
  const ETAT = { neuve: 0, cours: 1, gagnee: 2, perdue: 3 };
  // e : une étoile. s état, b boîte, p prochain jour, g jour gagné, n retours réussis ou non,
  //     t essais, a types appris (bits), f fautes par type [vues, fausses], m dernier jour modifié, c moment du dernier changement d’état (par 5 minutes)
  //     x type raté au dernier retour (son rang + 1, 0 aucun), v types déjà revus dans le tour (bits), u 1 quand le premier retour est réussi
  // j : une journée. q questions, k justes, g étoiles gagnées, r retours faits, s secondes
  // d : dernières erreurs, 100 au plus : [jour, étoile, type, graine, réponse]
  // b : sujets « Comme au brevet », 20 au plus : [jour, points sur 6, types, justes]
  // v : évaluations. h : empreintes des deux dernières séries (sur l'appareil, pas envoyé)
  const neuf = () => ({ app: "automatismes", v: VERSION, e: {}, j: {}, d: [], b: [], v2: {}, h: {}, c: null, m: 0, ep: 0 });
  // ep : l’époque, relevée par le serveur quand le professeur revient à une version d’avant
  const jourDe = (d = new Date()) => { const x = new Date(d); return Math.floor((Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())) / 864e5); };
  const dateDe = j => new Date(j * 864e5);
  function lire(o) {
    if (!o || typeof o !== "object" || o.app !== "automatismes") return neuf();
    if (Number(o.v) > VERSION) { const e = new Error("progression plus récente que l’appli"); e.code = "version"; throw e; }
    const p = Object.assign(neuf(), o); ["e", "j", "v2", "h"].forEach(k => { if (!p[k] || typeof p[k] !== "object" || Array.isArray(p[k])) p[k] = {}; }); if (!Array.isArray(p.d)) p.d = []; if (!Array.isArray(p.b)) p.b = [];
    // une ligne abîmée ne bloque pas l’appli : elle est laissée de côté
    const bon = x => x && typeof x === "object"; p.e = Object.fromEntries(Object.entries(p.e).filter(z => bon(z[1]) && Array.isArray(z[1].f))); ["j", "v2", "h"].forEach(k => { p[k] = Object.fromEntries(Object.entries(p[k]).filter(z => bon(z[1]))); }); p.d = p.d.filter(Array.isArray); p.b = p.b.filter(Array.isArray);
    return p;
  }
  const et = (p, id) => p.e[id] || (p.e[id] = { s: 0, b: 0, p: 0, g: 0, n: 0, t: 0, a: 0, f: [], m: 0, x: 0, v: 0, u: 0 });
  const voir = (p, id) => p.e[id] || { s: 0, b: 0, p: 0, g: 0, n: 0, t: 0, a: 0, f: [], m: 0 };
  const jr = (p, j) => p.j[j] || (p.j[j] = { q: 0, k: 0, g: 0, r: 0, s: 0 });
  const moment = jour => { const d = new Date(); return (jour - 20000) * 288 + Math.floor((d.getHours() * 60 + d.getMinutes()) / 5); };
  function repondre(p, q, juste, rep, jour, secondes = 0) {
    const e = et(p, q.etoile), f = e.f[q.sorte] || (e.f[q.sorte] = [0, 0]); f[0] += 1; if (!juste) f[1] += 1; for (let i = 0; i < e.f.length; i += 1) if (!e.f[i]) e.f[i] = [0, 0];
    e.m = jour; const j = jr(p, jour); j.q += 1; if (juste) j.k += 1; j.s += Math.max(0, Math.min(90, Math.round(secondes)));
    if (!juste) { p.d.push([jour, q.etoile, q.sorte, q.graine, rep == null ? null : rep]); if (p.d.length > 100) p.d.splice(0, p.d.length - 100); }
    p.m += 1;
  }
  function appris(p, id, sorte, jour) { const e = et(p, id); e.a |= 1 << sorte; if (!e.s) { e.s = ETAT.cours; e.c = moment(jour); } e.m = jour; p.m += 1; }
  // fin d'un « Je tente ». Le premier retour : 7 jours si l'étoile est gagnée
  // du premier coup sans leçon (l'élève savait déjà), le lendemain sinon (il
  // vient d'apprendre : l'oubli est le plus fort le premier jour).
  function finTentative(p, id, gagne, jour) {
    const e = et(p, id), premier = !e.t && !e.a && !e.g; e.t += 1; e.m = jour; p.m += 1;
    if (!gagne) { if (!e.s) { e.s = ETAT.cours; e.c = moment(jour); } return e; }
    if (e.s !== ETAT.gagnee) { jr(p, jour).g += 1; e.s = ETAT.gagnee; e.c = moment(jour); e.b = premier ? 3 : 1; e.p = jour + DELAIS[e.b]; e.g = e.g || jour; e.x = 0; e.v = 0; e.u = premier ? 1 : 0; }
    return e;
  }
  // Les retours : la règle de Défi calcul (REGLE-DES-RETOURS.md, 6 décembre 2026).
  // Premier retour d'une étoile apprise : 2 ou 3 questions, de types différents
  // quand il y en a. Tout juste, elle monte ; 1 faux, elle revient demain ; 2 faux, elle part.
  // Ensuite une seule question compte. Fausse, une deuxième pareille : juste, l'étoile
  // reste et ce type revient demain ; fausse, l'étoile part. Les autres types passent
  // s'il reste de la place (« autre ») : ils ne font jamais monter l'étoile.
  // tours : le nombre de types de l'étoile, pour savoir quand le tour est fini.
  function finRetour(p, id, issue, jour, o = {}) {
    const e = et(p, id), s = o.sorte, n = o.types || 1; if (e.s !== ETAT.gagnee) return e; e.m = jour; e.c = moment(jour); p.m += 1; if (!o.autre) { e.n += 1; jr(p, jour).r += 1; }
    [].concat(s == null ? [] : s).forEach(k => { e.v = (e.v || 0) | (1 << k); }); if ((e.v || 0) >= (1 << n) - 1) e.v = 0;
    if (o.autre && issue === "juste") return e; if (issue === "repris") { e.p = jour + 1; e.x = (o.ratee == null ? [].concat(s == null ? -1 : s)[0] : o.ratee) + 1; return e; } e.x = 0; if (issue === "juste") e.u = 1;
    if (issue === "juste") { e.b = Math.min(6, e.b + 1); e.p = jour + DELAIS[e.b]; } else { e.s = ETAT.perdue; e.b = 0; e.p = 0; e.v = 0; e.u = 0; }
    return e;
  }
  // une faute au retour, la deuxième question pas encore posée : si l'élève s'en va, ce type l'attend
  const attend = (p, id, sorte, jour) => { const e = et(p, id); e.x = sorte + 1; e.c = moment(jour); p.m += 1; };
  // Le paquet du jour : `place` questions au plus. D'abord les types ratés la veille, puis la
  // question qui compte de chaque étoile revenue (la plus en retard d'abord), puis les autres types.
  const PAQUET = 15, ETOILES_MAX = 8; // quand plus d’étoiles attendent, le paquet garde ses 15 questions mais prend plus d’étoiles (une question chacune) : le retard fond deux fois plus vite
  function paquet(p, jour, connues, types, hasard, place = PAQUET) {
    const l = dues(p, jour, connues), max = l.length > ETOILES_MAX ? place : ETOILES_MAX, out = [], n = id => types(id), tour = id => { const e = p.e[id], t = []; for (let k = 0; k < n(id); k += 1) if (!((e.v || 0) & (1 << k)) && k !== (e.x || 0) - 1) t.push(k); return t; };
    const prend = (id, sortes, premier) => { if (out.length >= max) return false; if (out.length && out.reduce((s, z) => s + z.sortes.length, 0) + sortes.length > place) return false; out.push({ id, sortes, premier, autre: false }); return true; };
    const pose = id => { const e = p.e[id], r = e.x && e.x <= n(id) ? [e.x - 1] : []; if (e.u) return prend(id, r.length ? r : [hasard.parmi(tour(id).length ? tour(id) : [0])], false); const k = Math.max(2, Math.min(3, n(id))), s = [...r, ...hasard.melange(Array.from({ length: n(id) }, (_, i) => i).filter(i => !r.includes(i)))]; while (s.length < k) s.push(s[s.length % n(id)]); return prend(id, s.slice(0, k), true); };
    [...l.filter(id => p.e[id].x), ...l.filter(id => !p.e[id].x)].every(pose); let reste = place - out.reduce((s, z) => s + z.sortes.length, 0);
    out.filter(z => !z.premier).map(z => [z.id, tour(z.id).filter(k => k !== z.sortes[0])]).forEach(([id, t]) => { if (reste > 0 && t.length) { out.push({ id, sortes: [hasard.parmi(t)], premier: false, autre: true }); reste -= 1; } });
    return out;
  }
  const dues = (p, jour, connues) => Object.keys(p.e).filter(id => p.e[id].s === ETAT.gagnee && p.e[id].p <= jour && (!connues || connues(id))).sort((a, b) => p.e[a].p - p.e[b].p || p.e[a].b - p.e[b].b || (a < b ? -1 : 1));
  const gagnees = p => Object.keys(p.e).filter(id => p.e[id].s === ETAT.gagnee);
  function retenirSerie(p, id, empreintes) { const h = p.h[id] || []; p.h[id] = [empreintes, ...h].slice(0, 2); }
  const dejaVues = (p, id) => (p.h[id] || []).flat();
  // deux appareils. a : ici ; b : ce que garde le serveur ; base : le dernier état commun, s'il est connu.
  // Étoile par étoile, le dernier changement d'état gagne (répondre sans rien changer ne compte pas) ;
  // les compteurs s'ajoutent depuis la base, sinon le plus grand reste ; une copie rendue la première reste.
  function fusionner(a, b, base) {
    if ((a.ep || 0) !== (b.ep || 0)) { const g = JSON.parse(JSON.stringify((a.ep || 0) > (b.ep || 0) ? a : b)); g.h = a.h; return g; }
    if (base && (base.ep || 0) !== (b.ep || 0)) base = null;
    const plus = (x, y, z) => { x = x || 0; y = y || 0; return base ? Math.max(x, y + Math.max(0, x - (z || 0))) : Math.max(x, y); };
    const r = neuf(), rang = e => [e.g ? 1 : 0, e.c || 0, e.n || 0, e.t || 0, e.m || 0, e.b || 0]; r.ep = a.ep || 0;
    const mieux = (x, y, b0) => { if (!x) return y; if (!y) return x; const u = rang(x), v = rang(y); let z = x; for (let i = 0; i < u.length; i += 1) if (u[i] !== v[i]) { z = u[i] > v[i] ? x : y; break; } const f = []; for (let i = 0; i < Math.max(x.f.length, y.f.length); i += 1) { const s = x.f[i] || [0, 0], t = y.f[i] || [0, 0]; const o = (b0 && b0.f[i]) || [0, 0]; f[i] = base ? [plus(s[0], t[0], o[0]), plus(s[1], t[1], o[1])] : s[0] >= t[0] ? s : t; } return Object.assign({}, z, { n: plus(x.n, y.n, b0 && b0.n), t: plus(x.t, y.t, b0 && b0.t), m: Math.max(x.m || 0, y.m || 0), a: x.a | y.a, f, g: x.g && y.g ? Math.min(x.g, y.g) : x.g || y.g }); };
    new Set([...Object.keys(a.e), ...Object.keys(b.e)]).forEach(k => { r.e[k] = mieux(a.e[k], b.e[k], base && base.e[k]); });
    new Set([...Object.keys(a.j), ...Object.keys(b.j)]).forEach(k => { const x = a.j[k], y = b.j[k]; const z = (base && base.j[k]) || {}; r.j[k] = !x ? y : !y ? x : base ? Object.fromEntries(["q", "k", "g", "r", "s"].map(c => [c, plus(x[c], y[c], z[c])])) : x.q >= y.q ? x : y; });
    const vus = new Set(); r.d = [...a.d, ...b.d].filter(x => { const k = JSON.stringify(x); if (vus.has(k)) return false; vus.add(k); return true; }).sort((x, y) => x[0] - y[0]).slice(-100);
    const vb = new Set(); r.b = [...(a.b || []), ...(b.b || [])].filter(x => { const k = JSON.stringify(x); if (vb.has(k)) return false; vb.add(k); return true; }).sort((x, y) => x[0] - y[0]).slice(-20);
    r.v2 = Object.assign({}, b.v2, a.v2); Object.keys(b.v2).forEach(k => { const x = a.v2[k], y = b.v2[k]; if (x && y) { const u = x.r || 0, v = y.r || 0, z = u === v ? (x.o && y.o && ["j", "k", "n", "x"].every(c => (x.o[c] || 0) === (y.o[c] || 0)) && x.o.r.length > y.o.r.length ? x.o : y.o || x.o) : u > v ? x.o : y.o; r.v2[k] = { e: Math.max(x.e || 0, y.e || 0), o: z || null }; if (u || v) r.v2[k].r = Math.max(u, v); } }); /* r : le prof a permis de refaire ; la copie d’avant ne revient pas */ r.h = a.h; r.c = a.c || b.c; r.m = Math.max(a.m, b.m) + 1; return r;
  }
  // ---------- ce qui part au serveur : des nombres et des codes d'étoiles, aucun texte ----------
  // Une question se refait avec (étoile, type, graine) ; une réponse tapée devient un nombre.
  const SIGNES = "0123456789,-.", LARGEUR = 14;
  const numero = id => { let m = /^([A-Z])([A-Z])([A-Z])(\d\d)([a-z])$/.exec(id); if (m) { const l = c => c.charCodeAt(0) - 65; return (((l(m[1]) * 26 + l(m[2])) * 26 + l(m[3])) * 100 + +m[4]) * 26 + m[5].charCodeAt(0) - 97 + 1; } m = /^CB(\d\d)$/.exec(id); return m ? 1e8 + +m[1] : 0; };
  const nom = n => { if (n >= 1e8) return "CB" + String(n - 1e8).padStart(2, "0"); n -= 1; const s = n % 26, k = Math.floor(n / 26), u = k % 100, l = Math.floor(k / 100), c = x => String.fromCharCode(65 + x); return n < 0 ? "" : c(Math.floor(l / 676)) + c(Math.floor(l / 26) % 26) + c(l % 26) + String(u).padStart(2, "0") + String.fromCharCode(97 + s); };
  const texte = t => { let n = 1; for (const c of String(t).replace(/\u2212/g, "-").replace(/[^0-9,.-]/g, "").slice(0, 12)) n = n * 13 + SIGNES.indexOf(c); return n; };
  const clair = n => { let t = ""; while (n > 1) { t = SIGNES[n % 13] + t; n = Math.floor(n / 13); } return t; };
  const rangee = (tete, id, type, graine, rep) => { const r = rep == null ? [0, 0] : Array.isArray(rep) ? (rep.length && typeof rep[0] === "string" ? [3, rep.length, ...rep.map(texte)] : [2, rep.length, ...rep]) : typeof rep === "string" ? [4, 1, texte(rep)] : [1, 1, rep]; const l = [tete, numero(id), type, Number(graine) || 0, ...r].slice(0, LARGEUR); return l.slice(0, 6 + Math.min(8, l[5])); };
  const ligneDe = l => { const v = l.slice(6, 6 + Math.min(8, l[5])), rep = [null, v[0], v, v.map(clair), clair(v[0] || 1)][l[4]]; return [l[0], nom(l[1]), l[2], l[3], rep === undefined ? null : rep]; };
  const parts = (l, n) => { const r = []; for (let i = 0; i + n <= (l || []).length; i += n) r.push(l.slice(i, i + n)); return r; };
  // des rangées de longueur variable : leur sixième nombre dit combien de nombres suivent
  const rangees = l => { const r = []; l = l || []; for (let i = 0; i + 6 <= l.length;) { const n = 6 + Math.max(0, Math.min(8, l[i + 5])); r.push(l.slice(i, i + n)); i += n; } return r; };
  const OCTETS = 56000;            // le serveur refuse au-delà de 60 000
  function emballer(p) {
    const o = { version: VERSION, epoque: p.ep || 0, classe: p.c || 0, compte: p.m || 0, etoiles: {}, jours: {}, rates: [], brevets: [], copies: {} };
    // le serveur jette tout nombre au-dessus d'un million : les petites marques tiennent ensemble sous 917 504
    Object.keys(p.e).forEach(id => { const e = p.e[id]; if (numero(id)) o.etoiles[id] = [e.s, e.b, e.p, e.g, e.n, e.t, (e.a || 0) + 256 * (e.v || 0) + 65536 * (Math.min(6, e.x || 0) + (e.u ? 7 : 0)), e.m, e.c, ...(e.f || []).flatMap(x => x || [0, 0])].map(x => x || 0); });
    Object.keys(p.j).map(Number).sort((a, b) => b - a).slice(0, 400).forEach(j => { const x = p.j[j]; o.jours[j] = [x.q, x.k, x.g, x.r, x.s].map(z => z || 0); });
    p.d.slice(-100).forEach(x => { o.rates.push(...rangee(x[0], x[1], x[2], x[3], x[4])); });
    (p.b || []).slice(-20).forEach(x => { const t = (x[2] || []).slice(0, 9).map(z => { const [id, s] = z.split("/"); return numero(id) * 10 + +s; }); while (t.length < 9) t.push(0); o.brevets.push(x[0], Math.round(x[1] * 10), parseInt("1" + (x[3] || ""), 2), ...t); });
    const jourC = k => (p.v2[k].o ? p.v2[k].o.j : 0), cop = Object.keys(p.v2).filter(k => { const x = p.v2[k]; return x.e || x.r || x.o; }); cop.forEach(k => { const x = p.v2[k]; o.copies[k] = { essais: x.e || 0, refaire: x.r || 0, note: x.o ? [x.o.j, x.o.k, x.o.n, ...(x.o.x ? [x.o.x] : [])] : [], reponses: x.o ? x.o.r.flatMap(q => rangee(q[4], q[0], q[1], q[2], q[3])) : [] }; });
    // trop plein : on retire le détail des plus vieilles copies, puis les simples entraînements. Une note ou un « à refaire » n'est
    // jamais retiré : si tout ne tient toujours pas, le serveur refuse et l'élève le lit (« Ton travail ne part plus »).
    const gros = () => JSON.stringify(o).length > OCTETS, det = cop.filter(k => o.copies[k].reponses.length).sort((x, y) => jourC(x) - jourC(y)), der = det.pop();
    for (const k of det) { if (!gros()) break; o.copies[k].reponses = []; }
    for (const k of cop) { if (!gros()) break; if (!p.v2[k].o && !p.v2[k].r) delete o.copies[k]; }
    if (der && gros()) o.copies[der].reponses = [];
    return o;
  }
  function deballer(o) {
    if (!o) return neuf(); if (Number(o.version) > VERSION) { const e = new Error("progression plus récente que l’appli"); e.code = "version"; throw e; }
    const p = neuf(); p.c = o.classe || null; p.m = o.compte || 0; p.ep = o.epoque || 0;
    Object.keys(o.etoiles || {}).forEach(id => { const l = o.etoiles[id]; if (Array.isArray(l) && l.length >= 9) p.e[id] = { s: l[0], b: l[1], p: l[2], g: l[3], n: l[4], t: l[5], a: l[6] & 255, v: (l[6] >> 8) & 255, ...(h => (h > 15 ? { x: h & 15, u: 1 } : { x: h % 7, u: h > 6 ? 1 : 0 }))(l[6] >> 16), f: parts(l.slice(9), 2), m: l[7], ...(l[8] ? { c: l[8] } : {}) }; });
    Object.keys(o.jours || {}).forEach(j => { const [q, k, g, r, s] = o.jours[j]; p.j[j] = { q, k, g, r, s }; });
    p.d = rangees(o.rates).map(ligneDe).filter(x => x[1]);
    p.b = parts(o.brevets, 12).map(l => [l[0], l[1] / 10, l.slice(3).filter(Boolean).map(z => nom(Math.floor(z / 10)) + "/" + z % 10), l[2].toString(2).slice(1)]);
    Object.keys(o.copies || {}).forEach(k => { const c = o.copies[k], x = { e: c.essais || 0, o: null }; if (c.refaire) x.r = c.refaire; if ((c.note || []).length >= 3) x.o = { j: c.note[0], k: c.note[1], n: c.note[2], ...(c.note[3] ? { x: c.note[3] } : {}), r: rangees(c.reponses).map(l => { const z = ligneDe(l); return [z[1], z[2], z[3], z[4], z[0]]; }) }; p.v2[k] = x; });
    return p;
  }
  // la marque d'un sujet : portée par la copie, elle dit au professeur si l'élève a passé une version d'avant
  const marque = e => { let n = 2166136261; for (const c of JSON.stringify([e.graine, e.cle || "", e.sorte, e.de, e.a, e.taille, e.calculs, !!e.commune, (e.etoiles || []).slice().sort()])) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0; return n % 99999 + 1; };
  // lecture du professeur, et de evaluation.js (gagneesDe)
  const resumeProf = p => ({ modules: Object.keys(p.e).map(id => ({ id, boites: [p.e[id].s === ETAT.gagnee ? p.e[id].b : 0] })) });
  return { VERSION, VERSION_MIN, PLAFOND, DELAIS, ETAT, neuf, lire, et, voir, jourDe, dateDe, repondre, appris, finTentative, finRetour, attend, paquet, PAQUET, dues, gagnees, retenirSerie, dejaVues, fusionner, emballer, deballer, marque, numero, nom, resumeProf };
});
