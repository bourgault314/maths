// Automatismes du collège — le moteur (29/12/2026).
// Aucun écran ici : le registre des étoiles, le tirage, la lecture des
// réponses. Mêmes règles de tirage que Défi calcul (règles 1 à 62).
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AUTO = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";
  const NB = "\u00a0", FINE = "\u202f", MOINS = "\u2212";

  // ---------- hasard ----------
  function hacher(texte) {
    let h = 0x811c9dc5; const t = String(texte);
    for (let i = 0; i < t.length; i += 1) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return h >>> 0;
  }
  function hasard(graine) {
    let a = graine >>> 0;
    const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.ent = (a1, b1) => a1 + Math.floor(r() * (b1 - a1 + 1));
    r.parmi = l => l[Math.floor(r() * l.length)];
    r.oui = (p = .5) => r() < p;
    r.melange = l => { const c = l.slice(); for (let i = c.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
    r.prendre = (l, n) => r.melange(l).slice(0, n);
    return r;
  }

  // ---------- nombres et écritures ----------
  const arr = (x, n = 6) => { const p = 10 ** n; return Math.round((x + Number.EPSILON * Math.sign(x)) * p) / p; };
  function nb(x) {
    const v = arr(x), s = Math.abs(v).toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
    const [e, d] = s.split(".");
    return (v < 0 ? MOINS : "") + e.replace(/\B(?=(\d{3})+(?!\d))/g, FINE) + (d ? "," + d : "");
  }
  const par = x => (x < 0 ? `(${nb(x)})` : nb(x));
  const pgcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const frac = (n, d) => `<span class="fr"><span>${typeof n === "number" ? nb(n) : n}</span><span>${typeof d === "number" ? nb(d) : d}</span></span>`;
  const irred = (n, d) => { const g = pgcd(n, d) || 1; return [n / g, d / g]; };
  const fracS = (n, d) => { const [a, b] = irred(n, d); return b === 1 ? nb(a) : frac(a, b); };
  const X = "<i class=\"x\">\u{1d465}</i>", F = "<i class=\"x\">\u{1d453}</i>", N = "<i class=\"x\">\u{1d45b}</i>", G = "<i class=\"x\">\u{1d454}</i>";
  const u = (x, unite) => `${nb(x)}${NB}${unite}`;
  const ang = s => `<span class="ang">${s}</span>`;
  const rac = s => `<span class="rac"><span>${s}</span></span>`;

  // les lettres du calcul littéral sont rondes, comme dans Défi calcul (𝑥, 𝑎, 𝑛…) ; un mot (« il y a »), une unité (« 3 m ») ou un point (« A ») reste droit
  const RONDE = L => (L === "h" ? "\u210e" : String.fromCodePoint((L >= "a" ? 0x1d44e : 0x1d434) + L.charCodeAt(0) - (L >= "a" ? 97 : 65)));
  const estLettre = (L, av, ap) => {
    if (/[A-Za-zÀ-ÿœŒ’'\-/]$/.test(av) || /^[A-Za-zÀ-ÿœŒ’'/]|^-[a-z]/.test(ap) || /touche[^A-Za-z]*$/.test(av) || /[∪∩]/.test(av)) return false;
    const colleN = /\d$/.test(av), n = /[\d□…?⟧⟦]\s$/.test(av), seul = !av.trim() && !ap.trim(), suit = /^\s?(?:[=+−×÷²³<>≤≥≠≈]|&[lg]t;)/.test(ap), vient = /[+−×÷(]\s?$/.test(av), fin = /^\s?(?:[.,;:?!)»]|$)/.test(ap);
    if (L === "x" || (/[a-ckmnpt]/.test(L) && /^[\u{1d434}-\u{1d467}]/u.test(ap))) return true;
    if (L === "m" && /^\sarticles/.test(ap)) return true;
    if (/[hR]/.test(L) && /fois\s$/.test(av) && /^\scouches/.test(ap)) return true;
    if (/[hRr]/.test(L) && /(?:hauteur|rayon)\s$/.test(av) && !/^[A-Za-zÀ-ÿ]/.test(ap)) return true;
    if (L === "a" && (/^\sest (?:positif|négatif)/.test(ap) || (/(?:puis|Lis|Pour)\s$/.test(av) && /^(?:[.,]|\savec les)/.test(ap)))) return true;
    if (/[AVPpd]/.test(L) && /Calcule\s$/.test(av) && /^\spour\s/.test(ap)) return true;
    if (/[bknpruv]/.test(L)) return !n || suit;
    if (L === "y") return suit || vient || fin || seul || colleN || /^\s(?:vaut|à|et|ou|ne change|change|:)(?:\s|$)/.test(ap) || /vaut\s$/.test(av);
    if (L === "a") return suit || /si\s$/.test(av) && suit || colleN || seul || /^\s(?:et|ou) b(?![A-Za-zÀ-ÿ])/.test(ap) || (vient && fin) || (fin && !/(?:^|[^A-Za-zÀ-ÿ])(?:y|en|elles?|ils?|on|qui|ne|ça|tu|je)\s$/i.test(av));
    if (L === "c") return suit || vient || colleN || seul || /^\s(?:et h|vaut)/.test(ap);
    if (L === "d" && /\($/.test(av) && /^\)/.test(ap)) return true;
    if (/[hmdt]/.test(L)) return !n && (/^\svaut\s/.test(ap) || /(?:Calcule|c et)\s$/.test(av) || /×\s?$/.test(av) || /^\s?×/.test(ap) || (/^\s?=/.test(ap) && !/=\s*$/.test(av)));
    if (L === "l") return (vient && /^\)/.test(ap)) || /^\s=/.test(ap) && !n || /(?:\bet|L et)\s$/.test(av) && /^\s(?:sont|=)/.test(ap);
    if (/[A-Z]/.test(L)) return !n && ((/\($/.test(av) && /^\s?\+/.test(ap)) || /×\s?$/.test(av) || /^(?:\s?[=×]|[²³])/.test(ap));
    return false;
  };
  const rond = h => {
    if (typeof h !== "string" || h.includes("\u2060") || !/[A-Za-z]/.test(h)) return h; // \u2060 : une lettre qui n’est pas une variable (cartes de l’alphabet)
    let svg = 0, j = ""; const T = h.split(/(<[^>]*>)/).map((t, i) => { if (i % 2) { if (/^<svg/.test(t)) svg = 1; const b = svg || !/^<\/?(?:b|i|em|strong|sup|sub|tspan)\b/.test(t); if (/^<\/svg/.test(t)) svg = 0; if (b) j += "\n"; return [t]; } const z = [t, svg ? -1 : j.length]; if (!svg) j += t; return z; });
    return T.map(([t, d]) => (d == null || d < 0 ? t : t.replace(/&[a-z]+;|[A-Za-z]/g, (L, k) => { if (L.length > 1) return L; const g = d + k; if (!estLettre(L, j.slice(j.lastIndexOf("\n", g - 1) + 1, g), j.slice(g + 1).split("\n")[0])) return L; return RONDE(L); }))).join("");
  };

  // un calcul ne se coupe pas en fin de ligne ; espace insécable devant : ; ? ! % »
  const EXPO = "⁰¹²³⁴⁵⁶⁷⁸⁹⁻", expo = t => t.replace(/([\d)])([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)|([⁰⁴-⁹⁻][⁰¹²³⁴⁵⁶⁷⁸⁹⁻]*)/g, (m, a, b, c) => (a && /^[²³]$/.test(b) && a !== "0" ? m : `${a || ""}<sup class="expo">${[...(b || c)].map(x => "0123456789−"[EXPO.indexOf(x)]).join("")}</sup>`));
  // 5e, 1er : la terminaison en haut
  const ordinal = t => t.replace(/(\d)(ers?|res?|es?)(?![\p{L}\d’])/gu, '$1<sup class="ord">$2</sup>'), ordSvg = d => typeof d !== "string" ? d : d.replace(/>(\d+)(er|e)( [^<]*)?<\/text>/g, (m, n, x, z) => `>${n}<tspan font-size="66%" dy="-.55em">${x}</tspan>${z ? `<tspan dy=".36em">${z}</tspan>` : ""}</text>`);
  const fin = t => ordinal(expo(t)).replace(/\p{L}+(?:-\p{L}+)+/gu, m => (m.length <= 16 && !/expo/.test(m) ? `<span class="nob">${m}</span>` : m));
  const horsSvg = (h, f) => { let s = 0; return h.replace(/(<[^>]*>)|([^<]+)/g, (m, b, t) => { if (b) { if (/^<svg/.test(b)) s = 1; else if (/^<\/svg/.test(b)) s = 0; return b; } return s ? t : f(t); }); };
  const colle = h => typeof h !== "string" ? h : horsSvg(rond(h).replace(/((?:= )?)(<span class="fr"><span>[^<]*<\/span><span>[^<]*<\/span><\/span>)( ?[.,:;?!])?/g, (m, a, f, b) => (a || b ? `<span class="nob">${a.replace(" ", NB)}${f}${(b || "").replace(" ", NB)}</span>` : f)).replace(/(<span class="vec">[^<]*<\/span>)([.,])/g, '<span class="nob">$1$2</span>').replace(/\b(vingt|demi|alternes|cerf)-(volant|cinq|tour|droite|disque|cercle|internes)\b/g, '<span class="nob">$1-$2</span>').replace(/\b([Aa]u)-(dessus|dessous)\b/g, '<span class="nob">$1-$2</span>').replace(/([\wà-ÿ’]+-(?:t-)?(?:on|il|elle|ils|elles|ce|tu|je)\b(?! »))/g, (m, x) => `<span class="nob">${x}</span>`).replace(/(Écris|Exprime|Donne|Calcule|Simplifie|Réduis)-(la|le|les)\b/g, '<span class="nob">$1-$2</span>').replace(/(<[^>]*>)|([^<]+)/g, (m, b, t) => b || t.replace(/ ([+\u2212×÷=≈≠]|&lt;|&gt;) /g, NB + "$1" + NB).replace(/ ([:;?!%»])/g, NB + "$1").replace(/« /g, "«" + NB).replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u202f").replace(/ (de|à|par|sur|en|le|les) (\u2212?\d[\d,\u202f]*) ([?!.])/g, " $1" + NB + "$2" + NB + "$3").replace(/([ ’])(de|à|par|sur|en|le|les|vaut|tape|dit|est|abscisse|ordonnée|rapport) (\u2212?\d[\d,\u202f]*)(\u00a0[?!]|\.(?=[ <]|$))/g, "$1$2" + NB + "$3$4").replace(/\(([^()]{1,16})\)/g, (m, x) => (/;/.test(x) ? m.replace(/ /g, NB) : m)).replace(/(\d|π) (?=(?:[kcdm]?m[²³]?|k?g|m?L|€|h|min|s|km\/h|cm²|cm³)(?![a-zà-ÿ’-]))/g, "$1" + NB).replace(/(\u00a0=\u00a0(?:(?!, )[^=;.:])*?)\u00a0=\u00a0/g, "$1 =" + NB)), fin);
  const cal = d => typeof d !== "string" ? d : (/<t[dh]|class="cal"/.test(d) ? rond(d) : d).replace(/(<t[dh][^>]*>)([^<]*)/g, (m, a, t) => a + ordinal(expo(t.replace(/ ([?!:;%»])/g, NB + "$1").replace(/« /g, "«" + NB)))).replace(/<div class="cal">([\s\S]*?)<\/div>/g, (m, t) => { const n = Math.max(...t.split("<br>").map(x => nu(x.replace(/<\/span><span>/g, "")).length)); return `<div class="cal${n > 26 ? " c3" : n > 20 ? " c2" : n > 15 ? " c1" : ""}">${colle(t)}</div>`; });
  function coller(q) { q.dessin = ordSvg(q.dessin); q.aides = q.aides.map(a => a.d ? { ...a, d: ordSvg(a.d) } : a); q.ensemble = q.ensemble.map(([d, ...z]) => [ordSvg(d), ...z]); q.aides = q.aides.map(a => Object.assign({}, a, { d: cal(a.d), nom: rond(a.nom) }, a.boutons ? { boutons: a.boutons.map(b => (Array.isArray(b) ? b.map(x => (typeof x === "string" && !/^[a-z]$/.test(x) ? rond(x) : x)) : b)) } : {}, a.vues ? { vues: a.vues.map(([d, t]) => [cal(d), t]) } : {})); q.ensemble = q.ensemble.map(([d, t, ...v]) => [cal(d), t, ...v]); ["enonce", "gabarit", "correction"].forEach(k => { q[k] = elider(colle(q[k])); }); ["choix", "multi", "phrases"].forEach(k => { if (q[k]) q[k] = q[k].map(x => elider(colle(x))); }); q.ensemble = q.ensemble.map(([d, t, ...v]) => [d, elider(colle(t)), ...v]); q.aides = q.aides.map(a => Object.assign({}, a, { t: elider(colle(a.t)) }, typeof a.dire === "function" ? { dire: (...z) => elider(colle(a.dire(...z))) } : {}, a.vues ? { vues: a.vues.map(([d, t]) => [d, elider(colle(t))]) } : {})); if (q.erreurs) q.erreurs = q.erreurs.map(([v, t]) => [v, elider(colle(t))]); return q; }

  // ---------- registre ----------
  const CLASSES = Object.freeze([
    { n: 6, nom: "La 6e", court: "6e", ceinture: "Ceinture bleue", couleur: "#0b67b2" },
    { n: 7, nom: "La 5e", court: "5e", ceinture: "Ceinture violette", couleur: "#7b42b4" },
    { n: 8, nom: "La 4e", court: "4e", ceinture: "Ceinture marron", couleur: "#8a4c0a" },
    { n: 9, nom: "La 3e", court: "3e", ceinture: "Ceinture noire", couleur: "#10294a" }
  ]);
  const ETOILES = [], PAR_ID = new Map();
  function etoile(e) {
    if (PAR_ID.has(e.id)) throw new Error("étoile en double : " + e.id);
    if (!e.sortes || !e.sortes.length) throw new Error("sans sorte : " + e.id);
    e.gen = e.gen || 1; // version du générateur : une graine gardée ne se relit qu'avec la même
    ETOILES.push(e); PAR_ID.set(e.id, e); return e;
  }
  // les calculs de brevet : tirés et corrigés comme les autres, mais hors de la carte
  const BREVET = [];
  function brevet(e) { e.gen = 1; e.horsCarte = true; BREVET.push(e); PAR_ID.set(e.id, e); return e; }
  // le découpage : les étoiles de la carte prennent leurs types dans les étoiles sources, qui restent lisibles par leur clé
  const VERS = new Map();
  function decouper(plan, progs) {
    const src = ETOILES.slice(), pris = new Set(), neuf = [];
    Object.keys(plan).forEach(c => Object.entries(plan[c]).forEach(([ligne, L]) => L.forEach(([id, nom, s, t, dire]) => {
      const e = PAR_ID.get(s); if (!e) throw new Error("source inconnue : " + s); if (PAR_ID.has(id)) throw new Error("clé en double : " + id);
      const n = { id, nom, classe: +c, ligne, source: s, types: t, gen: e.gen, sortes: t.map(i => { const k = s + "/" + i; if (!e.sortes[i] || pris.has(k)) throw new Error("type absent ou pris deux fois : " + k); pris.add(k); VERS.set(k, id); return e.sortes[i]; }), retenir: dire.map(x => typeof x === "number" ? e.retenir[x] : x), prog: progs[id] || progs[s.slice(0, 5)] || {} };
      neuf.push(n); PAR_ID.set(id, n);
    })));
    src.forEach(e => e.sortes.forEach((_, i) => { if (!pris.has(e.id + "/" + i)) throw new Error("type sans étoile : " + e.id + "/" + i); }));
    ETOILES.splice(0, ETOILES.length, ...neuf);
  }
  const vers = (id, i) => (PAR_ID.get(VERS.get(id + "/" + i)) || ETOILES.find(e => e.source === id) || {}).id || null;
  const parId = id => PAR_ID.get(id) || null;
  // l'année scolaire décide : le programme de 2026 arrive en 4e à la rentrée 2027, en 3e à la rentrée 2028.
  // En attendant, une 4e ou une 3e suit l'ancien : des étoiles s'ajoutent (ANCIEN), d'autres passent dans « Pour aller plus loin ».
  const an = { force: null }, annee = () => an.force || (d => d.getFullYear() - (d.getMonth() < 7 ? 1 : 0))(new Date()), ANCIEN = {};
  const suitAncien = c => (c === 8 && annee() < 2027) || (c === 9 && annee() < 2028);
  // « En plus » : "seconde" (le nouveau programme, en 3e), "plus" (pas demandé tel quel), "" sinon.
  const ETAGERES = { deja: new Set(), plus: new Set(), annee9: new Set(["GEO17b", "GEO17c", "GEO17f", "GEO18a"]) }; // annee9 : en 4e, le cosinus seulement
  const enPlus = (e, c) => { c = c || e.classe; if (e.classe !== c) return ""; if (c === 9 && suitAncien(c) && e.id === "PRB06b") return "seconde"; if (suitAncien(c) && e.prog.neuf && !(e.prog.ancien && (e.prog.ancien[12 - c] || c === 9))) return c === 9 ? "seconde" : "plus"; return ETAGERES.plus.has(e.id) || (!suitAncien(c) && c >= 8 && e.prog.ancien && !e.prog.neuf) ? "plus" : ""; };
  // l'étagère : ce que la classe d'avant a déjà travaillé, ou la leçon de cette année
  const etagere = (e, c) => { c = c || e.classe; return enPlus(e, c) || (e.classe < c || (e.classe === c && (c === 9 && suitAncien(c) ? ((e.prog.ancien || {})[4] || ANCIEN[8].includes(e.id)) && !ETAGERES.annee9.has(e.id) : ETAGERES.deja.has(e.id))) ? "deja" : "annee"); };
  const NOMS_ETAGERES = { deja: "Vu les années d’avant", annee: "Nouveau cette année", plus: "Pour aller plus loin", seconde: "Pour préparer la seconde" };
  const nomEtagere = (g, c) => (g === "annee" && c ? `Nouveau en ${CLASSES.find(k => k.n === c).court}` : NOMS_ETAGERES[g]);
  const dansClasse = c => ETOILES.filter(e => e.classe === c || (suitAncien(c) && (ANCIEN[c] || []).includes(e.id)));
  // les étoiles de la ceinture, sans celles qui sont en plus cette année
  const ceinture = c => dansClasse(c).filter(e => !enPlus(e, c));
  function lignes(classe) {
    const l = [], rang = ["deja", "annee", "plus", "seconde"];
    dansClasse(classe).forEach(e => { const g = etagere(e, classe), nom = g === "plus" || g === "seconde" ? NOMS_ETAGERES[g] : e.ligne; let x = l.find(y => y.nom === nom && y.etagere === g); if (!x) l.push(x = { nom, etagere: g, etoiles: [] }); x.etoiles.push(e); });
    const o = ORDRE_LIGNES, t = x => TITRES.findIndex(y => y[1].includes(x.nom)), k = x => (t(x) < 0 ? 90 + rang.indexOf(x.etagere) : t(x));
    l.sort((p, q) => k(p) - k(q) || rang.indexOf(p.etagere) - rang.indexOf(q.etagere) || (o.indexOf(p.nom) + 1 || 99) - (o.indexOf(q.nom) + 1 || 99));
    l.forEach(x => { x.titre = t(x) < 0 ? x.nom : TITRES[t(x)][0]; if (x.nom === "Nombres") x.nom = nomNombres(x.etoiles); }); return l;
  }
  // ---------- les titres : les domaines du programme, avec les lignes rangées dedans ----------
  const TITRES = [["Nombres et calculs", ["Nombres", "Multiples et diviseurs"]], ["Calcul littéral", ["Expressions et lettres"]], ["Proportionnalité et fonctions", ["Proportionnalité", "Fonctions et graphiques"]], ["Données et probabilités", ["Statistiques", "Probabilités"]], ["Grandeurs et mesures", ["Durées et vitesses", "Longueurs, aires, volumes"]], ["Espace et géométrie", ["Figures et angles", "Triangles", "Transformations", "Repérage et solides"]], ["Programmes", ["Programmes"]]];
  // sous « Nombres et calculs », la ligne dit de quels nombres il s'agit
  const nomNombres = l => { const m = [["DEC", "décimaux"], ["FRA", "fractions"], ["REL", "relatifs"], ["PUI", "puissances"]].filter(([k]) => l.some(e => e.id.startsWith(k))).map(x => x[1]), t = m.length > 1 ? m.slice(0, -1).join(", ") + " et " + m[m.length - 1] : m[0] || "nombres"; return t === "relatifs" ? "Nombres relatifs" : t[0].toUpperCase() + t.slice(1); };
  const titreDe = e => (TITRES.find(t => t[1].includes(e.ligne)) || [e.ligne])[0];
  const titres = c => { const o = []; lignes(c).forEach(l => { let x = o.find(y => y.nom === l.titre); if (!x) o.push(x = { nom: l.titre, sup: l.etagere === "plus" || l.etagere === "seconde" ? l.etagere : "", lignes: [] }); x.lignes.push(l); }); o.forEach(x => { x.etoiles = x.lignes.flatMap(l => l.etoiles); }); return o; };
  // ce qu'une étoile demande de savoir, quand c'est rangé sous un autre titre
  const AVANT = { PRO02b: ["ESP01a"], FON02e: ["ESP01a"], FON02f: ["ESP01a"], STA10b: ["GEO05c"], GRA09a: ["GEO01c"], GRA09b: ["GEO01c"], GRA09c: ["GEO01c"], GEO12b: ["PUI10c"], GEO13a: ["PUI10c"], GEO16b: ["PRO02c"], GEO18b: ["PRO02c"], TRA05c: ["GRA17a"] };
  // La prochaine étoile neuve, quand l'élève ne choisit pas : on change de titre après chaque étoile gagnée,
  // et chaque titre avance au même pas (un titre deux fois plus long passe deux fois plus souvent).
  // Ce qui a été vu les années d'avant passe devant. faite(e) : gagnée ou à regagner ; dernier : le titre de la dernière étoile gagnée.
  function tourne(c, faite, neuve, dernier) {
    const T = titres(c), ici = new Set(T.flatMap(t => t.etoiles.map(e => e.id)));
    for (const g of ["deja", "annee", "plus", "seconde"]) {
      const l = T.map((t, i) => { const es = t.lignes.filter(x => x.etagere === g).flatMap(x => x.etoiles); return { t, i, e: es.find(neuve), part: (es.filter(faite).length + .5) / es.length }; }).filter(x => x.e); if (!l.length) continue;
      const m = l.filter(x => x.t.nom !== dernier), x = (m.length ? m : l).sort((a, b) => a.part - b.part || a.i - b.i)[0], d = (AVANT[x.e.id] || []).filter(k => ici.has(k)).map(parId).find(neuve); return d || x.e;
    }
    return null;
  }
  // les étoiles réunies : les types changent d'étoile, un ancien identifiant mène à la nouvelle
  const PLACE = new Map();
  function reunir(l) {
    const type = new Map(ETOILES.flatMap(e => e.sortes.map((s, i) => [e.id + "/" + i, s]))), dit = new Map(ETOILES.map(e => [e.id, e.retenir])), pris = new Map();
    l.forEach(([id, t, dire, nom]) => { const e = PAR_ID.get(id); if (!e) throw new Error("réunir : " + id); e.sortes = t.map((k, i) => { if (!type.has(k) || pris.has(k)) throw new Error("réunir : " + k); pris.set(k, id); PLACE.set(k, [id, i]); return type.get(k); }); e.retenir = dire || [...new Set([id, ...t.map(k => k.split("/")[0])].flatMap(k => dit.get(k)))].slice(0, 3); if (nom) e.nom = nom; });
    const finis = new Set(l.flatMap(x => x[1]).map(k => k.split("/")[0])); finis.forEach(id => { [...type.keys()].filter(k => k.startsWith(id + "/")).forEach(k => { if (!pris.has(k)) throw new Error("type oublié : " + k); }); });
    finis.forEach(id => { if (l.some(x => x[0] === id)) return; const ou = PAR_ID.get(pris.get(id + "/0")); PAR_ID.set(id, ou); const i = ETOILES.findIndex(e => e.id === id); ETOILES.splice(i, 1); });
  }
  function couper(id, i, l) { const e = PAR_ID.get(id), s = e.sortes[i]; e.sortes.splice(i, 1, ...l.map(([nom, ok]) => ({ nom, conseil: s.conseil, tirer(r) { let q; for (let k = 0; k < 400; k += 1) { q = s.tirer(r); if (ok(q)) return q; } throw new Error("couper : " + id + " " + nom); } }))); }
  // où se trouve aujourd'hui le type i de l'étoile id
  const place = (id, i) => PLACE.get(id + "/" + i) || [(PAR_ID.get(id) || {}).id || id, i];
  const ORDRE_LIGNES = ["Nombres", "Multiples et diviseurs", "Expressions et lettres", "Proportionnalité", "Fonctions et graphiques", "Statistiques", "Probabilités", "Durées et vitesses", "Longueurs, aires, volumes", "Figures et angles", "Triangles", "Transformations", "Repérage et solides", "Programmes", "Pour aller plus loin", "Pour préparer la seconde"];

  // ---------- une question ----------
  // tirer(r) rend { enonce, dessin, gabarit, cases | choix+bon | multi+bons | touche,
  //   erreurs, correction, ensemble, aides, cle, proche }
  // élisions des mots tirés au hasard : « de équipes » devient « d’équipes », « ce hexagone » « cet hexagone »
  const ASPIRE = /^(huit|hui|haut|hors|hasard|hêtr|hauss|hibou|hérisson|onz|oui|un$|une$|est$|avec$|et$|ou$|à$)/i;
  const elider = t => typeof t !== "string" ? t : t.replace(/(?<![\p{L}’\]>])(de|que|ce) ((?:Inès|Hugo|Adam)(?!\p{L})|[aeiouyhéèêâîôœ]\p{Ll}{2,})/gu, (m, a, b) => ASPIRE.test(b) ? m : a === "ce" ? "cet " + b : a === "de" ? "d’" + b : "qu’" + b).replace(/(?<!\p{L})Ce (hexagone|octogone|angle)/gu, "Cet $1");
  const SEUL = [["portent", "porte"], ["paient", "paie"], ["ont", "a"], ["sont réussis", "est réussi"], ["sont blancs", "est blanc"], ["sont grises", "est grise"], ["sont occupées", "est occupée"], ["sont des chênes", "est un chêne"], ["sont des BD", "est une BD"], ["sont à", "est à"]], seul = t => SEUL.reduce((z, [a, b]) => z.replace(new RegExp(`(^|[^\\d,\u202f])1([ \u00a0])${a}(?![\\wÀ-ÿ])`, "g"), `$11$2${b}`.replace("$11", "$1\u00011")), t).replace(/\u0001/g, ""), un = t => typeof t !== "string" ? t : seul(t).replace(/(^|[^\d,\u202f])1((?:<\/b>)?[ \u00a0\u202f])(part|heure|personne|minute|part égale|jour|cahier|boule|case|point|élève|carreau)[sx]( passées| égales)?(?=[^a-zà-ÿ]|$)/g, (m, a, s, n, p) => `${a}1${s}${n}${p ? p.replace(/s$/, "") : ""}`);
  function question(id, sorte, graine, brut) { // brut : la mise en forme des textes, longue, attend que la question soit choisie
    const e = parId(id); const s = e.sortes[sorte]; const r = hasard(hacher(`${id}|${sorte}|${graine}`));
    let q = s.tirer(r); for (let k = 0; k < 30 && /(^|[^\d,.\u202f])69(?![\d,.\u202f]*\d)/.test([q.enonce, q.gabarit, q.correction, q.dessin, ...(q.ensemble || []).concat(...(q.aides || []).map(a => a.vues || [[a.d, a.t]])).map(x => x[0] + " " + x[1]), ...[].concat(q.cases || [], q.choix || q.multi || [])].join(" ").replace(/<[^>]*>/g, " ")); k += 1) q = s.tirer(r);
    // « 1 part », jamais « 1 parts »
    q.enonce = un(q.enonce); q.correction = un(q.correction); (q.ensemble || []).forEach(x => { x[1] = un(x[1]); }); (q.aides || []).forEach(a => { if (a.t) a.t = un(a.t); });
    // la même question, à écrire : une graine impaire la pose à écrire, une graine paire à choisir
    if (s.ecrire && graine % 2) { const w = s.ecrire(q); if (w) { delete q.choix; delete q.phrases; delete q.bon; delete q.fixe; Object.assign(q, { erreurs: [] }, w); } }
    q.etoile = id; q.sorte = sorte; q.graine = graine; if (s.conseil) q.aides = conseiller(q.aides, s.conseil);
    if (q.choix && !q.fixe) { // la place de la bonne réponse est tirée
      const ordre = r.melange(q.choix.map((_, i) => i));
      q.phrases = q.phrases && ordre.map(i => q.phrases[i]);
      q.choix = ordre.map(i => q.choix[i]); q.bon = ordre.indexOf(q.bon || 0);
    }
    if (q.ordre) { // des étiquettes à ranger : jamais affichées déjà rangées, ni à l’envers
      const n = q.multi.length, b = q.ordre.slice(); let o, k = 0; do { o = r.melange(b); k += 1; } while (k < 40 && (o.join() === b.join() || o.join() === b.slice().reverse().join()));
      const v = i => o.indexOf(i); q.multi = o.map(i => q.multi[i]); q.ordre = b.map(v); q.erreurs = (q.erreurs || []).map(([l, t]) => [l.map(v), t]); q.bons = Array.from({ length: n }, (_, i) => i);
    } else if (q.multi && !q.fixe) { const ordre = r.melange(q.multi.map((_, i) => i)); const b = q.bons; q.multi = ordre.map(i => q.multi[i]); q.bons = b.map(i => ordre.indexOf(i)).sort((a, c) => a - c); }
    if (q.erreurs) q.erreurs = q.erreurs.filter(e => e[1] && !(q.cases && !q.mots && corriger({ ...q, erreurs: [] }, [].concat(e[0]).map(v => String(v).replace(".", ","))).juste) && !(q.touche != null && e[0] === q.touche)).filter((e, i, l) => l.findIndex(z => String(z[0]) === String(e[0])) === i);
    q.cle = q.cle || cleDe(q);
    finir(q);
    return brut === true ? q : coller(q);
  }
  // à la dernière étape, le « ? » du dessin devient la valeur trouvée, en vert ;
  // la correction reprend ce dessin complété
  const VERT = "#147447";
  function trouver(d, v) { if (!d || (d.match(/>\?<\/(text|td)>/g) || []).length !== 1) return d; return d.replace(/<text ((?:(?!<text )[^>])*)>\?<\/text>/, (m, a) => { const vx = +(a.match(/data-vx="([^"]*)"/) || [0, 0])[1], s = +(a.match(/font-size="([^"]*)"/) || [0, 15])[1]; return `<text ${a.replace(/fill="[^"]*"/, `fill="${VERT}"`).replace(/(^| )x="([^"]*)"/, (z, x1, x2) => ` x="${Math.round((+x2 + vx * (v.length - 1) * s * .28) * 100) / 100}"`)}>${v}</text>`; }).replace(/<td([^>]*)>\?<\/td>/, (m, a) => `<td${a}><b class="ok">${v}</b></td>`); }
  const suite = (d, base) => /<\/svg>$/.test(base) && String(d || "").startsWith(base.slice(0, -6)); // le même dessin, complété
  function finir(q) {
    const n = q.ensemble.length - 1; for (let i = 1; i <= n; i += 1) if (!q.ensemble[i][0]) q.ensemble[i] = [q.ensemble[i - 1][0], ...q.ensemble[i].slice(1)]; // une étape sans dessin garde le précédent
    const der = String(q.ensemble[n][0] || ""), deg = /□°/.test(q.gabarit || "") ? "°" : /□.%/.test(q.gabarit || "") && /\d.%<\/text>/.test(der) ? NB + "%" : "";
    if (q.cases && q.cases.length === 1) { const v = ecritCase(q, 0) + (/^□[\s\u00a0\u202f]*π/.test(nu(q.gabarit)) ? "π" : "") + deg; let i = n; while (i > 0 && !q.ensemble[i][0]) i -= 1; const d = q.ensemble[i][0] || q.dessin; q.ensemble[n] = [trouver(d, v), ...q.ensemble[n].slice(1)]; if (q.dessin && !q.dessinCorrige) { q.dessinCorrige = suite(d, q.dessin) ? q.ensemble[n][0] : trouver(q.dessin, v); } }
    else if (q.dessin && !q.dessinCorrige && !q.touche) { const f = q.ensemble[n][0]; if (suite(f, q.dessin)) q.dessinCorrige = f; }
  }
  const nu = h => String(h).replace(/<sup class="expo">([^<]*)<\/sup>/g, (m, x) => [...x].map(c => EXPO["0123456789−".indexOf(c)]).join("")).replace(/<svg[\s\S]*?<\/svg>/g, m => "#" + hacher(m)).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  // l'aide conseillée d'abord, puis sa deuxième ; « Calcul guidé » passe avant les autres, qui restent derrière « Autrement »
  function conseiller(l, paires) { const nom = a => nu(a.nom).replace(/\s+/g, " "), voit = n => l.find(a => nom(a) === n), p = paires.find(z => voit(z[0])); if (!p) return l; const un = voit(p[0]), d = paires.filter(z => z[0] === p[0]).map(z => voit(z[1])).find(a => a && a !== un), g = l.find(a => a.geste === "etapes" && !a.barre && nu(a.nom) !== "Calcul rédigé"), t = (g && g.lignes.length > 1 ? [un, g, d] : [un, d, g]).filter(Boolean); return [...t, ...l.filter(a => !t.includes(a))]; }
  const cleDe = q => nu(q.enonce) + "|" + nu(q.gabarit || "") + "|" + hacher((q.dessin || "") + (q.choix || q.multi || []).map(String).sort().join());
  const reponseCle = q => q.cases ? q.cases.join("/") : q.choix ? nu(q.choix[q.bon]) : q.ordre ? q.ordre.map(i => nu(q.multi[i])).join("/") : q.multi ? q.bons.map(i => nu(q.multi[i])).sort().join("/") : String(q.touche);

  // ---------- une série (« Je tente ») ----------
  // une étoile à deux ou trois réponses possibles pose assez de questions pour qu'on ne la gagne pas au hasard (moins de 3 %)
  const TAILLES = new Map(), auHasard = e => e.sortes.reduce((s, _, i) => { const q = question(e.id, i, 1, true); return s + (q.choix ? 1 / q.choix.length : .02); }, 0) / e.sortes.length;
  const taille = e => { if (e.taille) return e.taille; if (TAILLES.has(e)) return TAILLES.get(e); let n = Math.max(6, Math.min(10, 2 * e.sortes.length)); const p = auHasard(e); while (n < 10 && Math.pow(p, n) + n * Math.pow(p, n - 1) * (1 - p) > .03) n += 1; TAILLES.set(e, n); return n; };
  const permis = n => (n > 10 ? 2 : 1);
  function serie(id, graine, dejaVues = []) {
    const e = parId(id), n = taille(e), r = hasard(hacher("serie|" + id + "|" + graine));
    const vues = new Set(dejaVues), plan = [];
    while (plan.length < n) plan.push(...r.melange(e.sortes.map((_, i) => i)));
    plan.length = n;
    // chaque sorte tombe au moins deux fois ; les places en plus tournent
    let ordre = espacer(plan, r); const poses = [];
    ordre.forEach((sorte, place) => {
      let mieux = null, note = 1e9;
      for (let k = 0; k < (note < 30 ? 12 : note >= 40 && note < 60 ? 16 : 40) && note > 0; k += 1) {
        const gr = hacher(`${graine}|${place}|${k}`), q = question(id, sorte, e.sortes[sorte].ecrire ? gr | 1 : gr, true);
        let p = 0;
        if (poses.some(x => x.cle === q.cle)) p += 100;
        if (q.proche && poses.some(x => x.proche === q.proche)) p += 40;
        if (vues.has(empreinte(q))) p += 10;
        if (poses.length && !q.choix && reponseCle(poses[poses.length - 1]) === reponseCle(q)) p += 5;
        // toujours la même réponse ne doit jamais suffire : au plus n − 2 fois dans la série
        if (q.choix && poses.filter(x => reponseCle(x) === reponseCle(q)).length >= permis(n) * -1 + n - 1) p += 30;
        if (p < note) { note = p; mieux = q; }
      }
      poses.push(mieux);
    });
    return poses.map(coller);
  }
  function espacer(plan, r) {
    for (let k = 0; k < 60; k += 1) { const o = r.melange(plan); if (o.every((s, i) => !i || s !== o[i - 1])) return o; }
    const reste = r.melange(plan), o = [];
    while (reste.length) { const i = reste.findIndex(s => s !== o[o.length - 1]); o.push(...reste.splice(Math.max(0, i), 1)); }
    return o;
  }
  const empreinte = q => hacher(q.etoile + q.cle).toString(36);

  // ---------- des cases à remplir avec des mots (longueurs, signes, cellules) ----------
  // q.mots : les touches. Une case dont la réponse est un texte se remplit avec elles ; ce qui est tapé
  // est gardé par ses numéros de touches (« 0 », « 031 »…). q.signes : les cases où le signe est écrit devant.
  const motDe = (q, v) => [...String(v == null ? "" : v)].map(d => q.mots[+d] || "").join("");
  const estMot = (q, i) => typeof q.cases[i] === "string";
  const avecSigne = v => { const t = String(v).replace("-", "−"); return t === "" ? "" : t[0] === "−" ? "−\u00a0" + t.slice(1) : "+\u00a0" + t; };
  const ecritCase = (q, i) => estMot(q, i) ? q.cases[i].replace(/</g, "&lt;").replace(/>/g, "&gt;") : (q.signes || []).includes(i) ? avecSigne(nb(q.cases[i])) : nb(q.cases[i]);
  // la bonne réponse, telle qu'on la tape
  const frappe = q => q.cases.map((c, i) => !estMot(q, i) ? nb(c) : q.suite ? (() => { let t = c, s = ""; while (t) { const k = q.mots.map((m, j) => [m, j]).filter(z => t.startsWith(z[0])).sort((a, b) => b[0].length - a[0].length)[0]; if (!k) break; s += k[1]; t = t.slice(k[0].length); } return s; })() : String(q.mots.indexOf(c)));
  // les touches − et , dont l'étoile a besoin, et s'il y a plusieurs cases : le même pavé pour toute l'étoile
  const UTILES = new Map();
  function utiles(id) {
    if (UTILES.has(id)) return UTILES.get(id); const e = PAR_ID.get(id), u = { moins: false, virgule: false, plus: false }; if (!e || !e.sortes) return { moins: true, virgule: true, plus: true };
    e.sortes.forEach((s, i) => { for (let g = 0; g < 40; g += 1) { const q = question(id, i, g); if (!q.cases) continue; const l = q.cases.concat(...(q.aides || []).filter(a => a.lignes).flatMap(a => a.lignes.map(z => { if (z.v.length > 1) u.plus = true; return z.v; }))).filter(x => typeof x === "number"); if (q.cases.length > 1) u.plus = true; if (l.some(x => x < 0)) u.moins = true; if (l.some(x => x % 1)) u.virgule = true; } }); UTILES.set(id, u); return u;
  }

  // ---------- lire une réponse ----------
  function lire(texte) {
    const t = String(texte == null ? "" : texte).replace(/[\s\u00a0\u202f]/g, "").replace(/[\u2212\u2013]/g, "-").replace(",", ".");
    return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
  }
  const egal = (a, b) => a != null && Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
  // rend { juste, cases:[bool], vrai?:phrase, phrase?:message }
  function corriger(q, rep) {
    if (q.mots) {
      const w = q.cases.map((c, i) => estMot(q, i) ? motDe(q, (rep || [])[i]) : lire((rep || [])[i])), meme = (a, b) => typeof b === "string" ? a === b : egal(a, b), ok = q.accepte && q.accepte(w) ? w.map(() => true) : q.cases.map((c, i) => meme(w[i], c)), juste = ok.every(Boolean);
      return { juste, cases: ok, phrase: juste ? "" : ((q.erreurs || []).find(([f]) => [].concat(f).every((x, i) => meme(w[i], x))) || [])[1] || "" };
    }
    if (q.cases) {
      const v = (Array.isArray(rep) ? rep : [rep]).map(lire); let ok;
      if (q.libre) { const reste = q.cases.slice(); ok = v.map(x => { const i = reste.findIndex(c => egal(x, c)); if (i < 0) return false; reste.splice(i, 1); return true; }); }
      else if (q.accepte && v.every(x => x != null) && q.accepte(v)) ok = v.map(() => true);
      else ok = q.cases.map((c, i) => egal(v[i], c));
      if (q.fraction && v[0] != null && v[1]) {
        const [n, d] = q.cases, memes = v[0] * d === v[1] * n;
        if (memes && Number.isInteger(v[0]) && Number.isInteger(v[1])) { if (q.fraction === "irred" && !(v[0] === n && v[1] === d)) return { juste: false, cases: [true, true], vrai: "C’est vrai, mais je simplifie encore la fraction." }; ok = [true, true]; }
        else if (memes) return { juste: false, cases: [true, true], vrai: "C’est vrai, mais une fraction s’écrit avec des nombres entiers." };
        else ok = [v[0] === n, v[1] === d];
      }
      const juste = ok.length === q.cases.length && ok.every(Boolean);
      return { juste, cases: ok, phrase: juste ? "" : phraseErreur(q, v) };
    }
    if (q.choix) { const juste = rep === q.bon; return { juste, phrase: juste ? "" : (q.phrases && q.phrases[rep]) || "" }; }
    if (q.ordre) { const l = [].concat(rep || []), s = l.join(), juste = s === q.ordre.join(); return { juste, phrase: juste || l.length < q.ordre.length ? "" : s === q.ordre.slice().reverse().join() ? "C’est l’ordre inverse." : (q.erreurs || []).reduce((p, [v, t]) => p || (v.join() === s ? t : ""), "") }; }
    if (q.multi) {
      const s = (rep || []).slice().sort((a, b) => a - b), juste = s.join() === q.bons.join();
      const trop = s.some(i => !q.bons.includes(i));
      return { juste, phrase: juste ? "" : trop ? "Une réponse cochée est fausse." : "Il en manque." };
    }
    const bons = Array.isArray(q.touche) ? q.touche : [q.touche]; const juste = bons.includes(rep);
    return { juste, phrase: juste ? "" : (q.erreurs || []).reduce((p, [v, t]) => p || (v === rep ? t : ""), "") };
  }
  function phraseErreur(q, v) {
    for (const [faux, texte] of q.erreurs || []) { const l = Array.isArray(faux) ? faux : [faux]; if (l.length === v.length && l.every((x, i) => egal(v[i], x)) && !l.every((x, i) => egal(q.cases[i], x))) return texte; }
    return "";
  }
  // la bonne réponse, écrite dans le gabarit
  function reponseEcrite(q) {
    if (q.ecrit) return `<b class="ok">${q.ecrit}</b>`;
    if (q.cases) { let i = 0; return (q.gabarit || "□").replace(/^\s*=[ \u00a0\u202f]+(?=□)/, "").replace(/□/g, () => `<b class="ok">${ecritCase(q, i++)}</b>`).replace(/((?:^|[^\d,])<b class="ok">[01](?:,\d+)?<\/b>[ \u00a0\u202f]*)([a-zéèêàû]{2,})s(?![a-zéèêàû])/g, (m, d, mot) => /^(foi|moi|mar|repa|temp|pa|ver|dan|san|plu|cm|dm|mm|km)$/.test(mot) ? m : d + mot); }
    { const l = q.multi ? q.bons.map(i => q.multi[i]) : q.choix ? [q.choix[q.bon]] : []; if (l.some(x => /<svg/.test(x))) return `<span class="petits">${l.join("")}</span>`; }
    if (q.choix) return `<b class="ok">${q.choix[q.bon]}</b>`;
    if (q.ordre) return `<b class="ok">${q.ordre.map(i => q.multi[i]).join(q.sens < 0 ? " &gt; " : " &lt; ")}</b>`;
    if (q.multi) return q.bons.map((i, k, l) => `<b class="ok">${k < l.length - 1 ? String(q.multi[i]).replace(/\.$/, "") : q.multi[i]}</b>`).join(" ; ");
    return `<b class="ok">${q.toucheNom || q.touche}</b>`;
  }
  function carte() { return { modules: ETOILES.map(e => ({ id: e.id, paliers: [e.classe] })) }; }

  return { NB, FINE, MOINS, hacher, hasard, arr, nb, par, pgcd, irred, frac, fracS, X, F, N, G, rond, u, ang, rac, CLASSES, ETOILES, BREVET, ORDRE_LIGNES, etoile, brevet, decouper, vers, parId, lignes, ceinture, enPlus, suitAncien, annee, an, ANCIEN, etagere, ETAGERES, NOMS_ETAGERES, nomEtagere, TITRES, titres, titreDe, tourne, AVANT, reunir, couper, place, question, serie, frappe, motDe, estMot, avecSigne, ecritCase, utiles, taille, permis, empreinte, reponseCle, nu, lire, corriger, reponseEcrite, carte };
});
