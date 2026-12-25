// Défi calcul — les petits problèmes à calculer de tête (étoiles
// « Problèmes » : O3 le CE2, O4 le CM1, O5 le CM2, O6 la 6e, O7 la 5e, O8 la
// 4e, O9 la 3e).
//
// Les ÉNONCÉS sont dans defi_calcul_enonces.js, une étoile par classe et par
// numéro : seulement des données, aucune ligne de code à écrire pour en
// ajouter. Ce fichier-ci les lit :
//  - il remplace les nombres, écrit la question, calcule la réponse et la
//    phrase de la correction (« 30 − 6 = 24, puis 24 ÷ 2 = 12 billes ») ;
//  - il dessine l'aide décrite par l'énoncé (treize sortes de schémas) ;
//  - il range les histoires en PAQUETS (voir « Le paquet », plus bas).
// Le noyau (defi_calcul_core.js) en fait des calculs comme les autres.
//
// Un numéro d'histoire, une version, un jeu de nombres : le carnet des
// erreurs de l'élève garde « P101;1;3 ». Une fois en ligne, un énoncé ne
// change plus de sens et ses nombres restent à leur place.
(function initProblemes(root, factory) {
  let enonces = null;
  if (typeof module === "object" && module.exports) {
    try { enonces = require("./defi_calcul_enonces.js"); } catch (_) { enonces = null; }
    module.exports = factory(enonces);
  } else root.MATHSGO_DEFI_CALCUL_PROBLEMES = factory(root.MATHSGO_DEFI_CALCUL_ENONCES || null);
})(typeof globalThis !== "undefined" ? globalThis : this, enonces => {
  "use strict";

  // La clé de chaque étoile, son étage sur la carte (3 : le CE2… 9 : la 3e)
  // et sa place. Définitif : des progressions d'élèves y sont attachées. (O5 :
  // « Deux inconnues », écrite la première, garde le numéro 1.)
  const CLES = Object.freeze({
    1: "O3-1", 2: "O3-2", 3: "O3-3", 4: "O4-1", 5: "O4-2", 7: "O5-1", 6: "O5-2",
    8: "O6-1", 9: "O6-2", 10: "O7-1", 11: "O7-2", 12: "O8-1", 13: "O8-2", 14: "O9-1"
  });
  const ETAGES = Object.freeze({O3: 3, O4: 4, O5: 5, O6: 6, O7: 7, O8: 8, O9: 9});
  // L'étoile de la carte qui prépare celle-ci, plus bas (null : aucune).
  const DESSOUS = Object.freeze({
    "O3-1": ["A7-1"], "O3-2": ["M4-7"], "O3-3": ["A7-1"], "O4-1": ["O3-2"], "O4-2": ["O3-3"], "O5-1": ["O4-1"], "O5-2": ["O4-1"],
    "O6-1": ["O5-2"], "O6-2": ["O5-1"], "O7-1": ["O6-2"], "O7-2": ["O6-2"], "O8-1": ["O7-2"], "O8-2": ["O7-2"], "O9-1": ["O8-2"]
  });

  const CASE = "□";
  const NB = "\u00a0";
  const moins = n => (n < 0 ? "−" : "");
  // 1234.5 → « 1 234,5 ».
  function ecrire(n) {
    const v = Math.round(Math.abs(n) * 1e6) / 1e6;
    const [entier, reste] = String(v).split(".");
    return `${moins(n)}${entier.length > 3 ? entier.replace(/\B(?=(\d{3})+(?!\d))/g, NB) : entier}${reste ? `,${reste}` : ""}`;
  }
  const deux = n => String(n).padStart(2, "0");
  // 463 → « 7 h 43 » ; 45 → « 45 min » (une durée), « 0 h 45 » (une heure).
  function ecrireHeure(n, heure = false) {
    const [h, m] = [Math.floor(n / 60), Math.round(n % 60)];
    if (!h && !heure) return `${m}${NB}min`;
    return m ? `${h}${NB}h${NB}${deux(m)}` : `${h}${NB}h`;
  }
  function ecrireSecondes(n) {
    const [m, s] = [Math.floor(n / 60), Math.round(n % 60)];
    return !m ? `${s}${NB}s` : s ? `${m}${NB}min${NB}${s}${NB}s` : `${m}${NB}min`;
  }
  const PARTS_EN_MOTS = Object.freeze({2: "la moitié", 3: "le tiers", 4: "le quart", 5: "le cinquième", 6: "le sixième", 10: "le dixième"});
  // La fraction la plus simple d'un nombre (0,75 → [3, 4]).
  function enFraction(x) {
    for (let d = 1; d <= 400; d += 1) if (Math.abs(x * d - Math.round(x * d)) < 1e-7) return [Math.round(x * d), d];
    return [Math.round(x * 1000), 1000];
  }
  const ecrireFraction = x => { const [n, d] = enFraction(x); return d === 1 ? ecrire(n) : `${moins(n)}${Math.abs(n)}/${d}`; };

  // ------------------------------------------------- lire un petit calcul
  // « (t-e)/2 » : + − * /, ~ (quotient entier), % (reste), ^ (quotient
  // arrondi au-dessus), les parenthèses, des lettres et des nombres. Un arbre
  // {v} | {l} | {op, g, d} ; jamais de code exécuté.
  const ARBRES = new Map();
  function lire(expression) {
    const source = String(expression);
    if (ARBRES.has(source)) return ARBRES.get(source);
    // (« !12 » : un nombre trouvé, écrit par la correction dans un schéma.)
    const s = source.replace(/\s/g, "").replace(/−/g, "-").replace(/^!/, "");
    let i = 0;
    const refus = () => { throw new Error(`calcul illisible : ${source}`); };
    const atome = () => {
      if (s[i] === "-") { i += 1; const a = atome(); return a.v !== undefined ? {v: -a.v} : {op: "-", g: {v: 0}, d: a}; }
      if (s[i] === "(") { i += 1; const a = somme(); if (s[i] !== ")") refus(); i += 1; return a; }
      const m = /^\d+(\.\d+)?/.exec(s.slice(i));
      if (m) { i += m[0].length; return {v: Number(m[0])}; }
      if (/[a-zA-Z]/.test(s[i] || "")) { i += 1; return {l: s[i - 1]}; }
      return refus();
    };
    const suite = (ops, dessous) => () => {
      let g = dessous();
      while (s[i] && ops.includes(s[i])) { const op = s[i]; i += 1; g = {op, g, d: dessous()}; }
      return g;
    };
    const produit = suite("*/~%^", atome);
    const somme = suite("+-", produit);
    const arbre = somme();
    if (i < s.length) refus();
    ARBRES.set(source, arbre);
    return arbre;
  }
  // Un nombre décimal débarrassé de l'erreur de l'ordinateur ; un tiers reste
  // un tiers (arrondi, 15 − 15 × 2/3 donnait 4,999999995, et 5 était refusé).
  const arrondi = v => { const net = Math.round(v * 1e6) / 1e6; return Math.abs(net - v) < 1e-9 * Math.max(1, Math.abs(v)) ? net : v; };
  const OPERATIONS = Object.freeze({
    "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b, "/": (a, b) => a / b,
    "~": (a, b) => Math.floor(a / b + 1e-9), "%": (a, b) => a - b * Math.floor(a / b + 1e-9), "^": (a, b) => Math.ceil(a / b - 1e-9)
  });
  function valeurDe(arbre, nombres) {
    if (arbre.v !== undefined) return arbre.v;
    if (arbre.l !== undefined) {
      if (!Object.prototype.hasOwnProperty.call(nombres, arbre.l)) throw new Error(`lettre inconnue : ${arbre.l}`);
      return nombres[arbre.l];
    }
    return arrondi(OPERATIONS[arbre.op](valeurDe(arbre.g, nombres), valeurDe(arbre.d, nombres)));
  }
  const evalue = (expression, nombres) => valeurDe(lire(expression), nombres);
  const COMPARER = Object.freeze({">=": (a, b) => a >= b, "<=": (a, b) => a <= b, "==": (a, b) => a === b, "!=": (a, b) => a !== b, ">": (a, b) => a > b, "<": (a, b) => a < b});
  function lireCondition(condition) {
    const m = /^(.+?)(>=|<=|==|!=|>|<)(.+)$/.exec(String(condition));
    if (!m) throw new Error(`condition illisible : ${condition}`);
    return m.slice(1);
  }

  // ------------------------------------------------- écrire l'énoncé
  // Ce que mesure chaque lettre : "h" (une heure, une durée), "s" (des
  // secondes), "" (un nombre) — lu dans l'énoncé, « {a:h} ».
  function mesuresDe(version) {
    const mesures = {};
    version.enonce.join(" ").replace(/\{(\w)(?::([hs]))?/g, (_, l, m) => { mesures[l] = m || ""; });
    return mesures;
  }
  const prixEcrit = v => (Number.isInteger(v) ? ecrire(v) : `${ecrire(Math.trunc(v))},${deux(Math.round(Math.abs(v % 1) * 100))}`);
  function phraseEcrite(phrase, nombres) {
    return phrase.replace(/\{(\w)(?::([hsfF]))?\}(?=([\s\u00a0]*€)?)/g, (_, l, forme, euro) => {
      const v = nombres[l];
      if (forme === "h") return ecrireHeure(v);
      if (forme === "s") return ecrireSecondes(v);
      if (forme === "f") return PARTS_EN_MOTS[v];
      if (forme === "F") return PARTS_EN_MOTS[v].replace(/^l/, "L");
      return euro ? prixEcrit(v) : ecrire(v);
    });
  }
  // La réponse écrite avec son unité : « 12 billes », « 3,50 € », « 6 h 15 ».
  function reponseLue(version, r) {
    const u = version.unite || "";
    if (u === "h" || u === "heure") return ecrireHeure(r, u === "heure");
    if (u === "s") return ecrireSecondes(r);
    if (u === "fraction") return ecrireFraction(r);
    if (u === "€") return `${prixEcrit(r)}${NB}€`;
    // (« 6e étage », « 50° » : collés au nombre.)
    return u ? `${ecrire(r)}${/^(e |°$)/.test(u) ? "" : NB}${u}` : ecrire(r);
  }

  // ------------------------------------------------- la phrase de la correction
  // Les étapes du calcul, dans l'ordre où on les fait : « 30 − 6 = 24, puis
  // 24 ÷ 2 = 12 billes. »
  // Le calcul d'un énoncé dit la réponse ; la correction prend le chemin
  // qu'on fait de tête. « 84 × 25 ÷ 100 » : 84 ÷ 4. « 24 ÷ (2/3) » : 24 ÷ 2,
  // puis × 3. « 3 ÷ 24 × 80 » : 24 ÷ 3 = 8, puis 80 ÷ 8.
  const N = v => ({v});
  const O = (op, g, d) => ({op, g, d});
  const entier = v => Math.abs(v - Math.round(v)) < 1e-9;
  const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
  function deTete(a, nombres) {
    if (!a.op) return a;
    const val = x => valeurDe(x, nombres);
    const g = deTete(a.g, nombres);
    const d = deTete(a.d, nombres);
    const n = O(a.op, g, d);
    const quotient = x => x.op === "/" && !x.g.op && !x.d.op && !entier(val(x));
    if (a.op !== "*" && a.op !== "/") return n;
    // Un pourcentage : p % = a/n.
    const cent = x => x.v === 100;
    const simple = p => { const k = pgcd(Math.round(p), 100); return entier(p) && p > 0 ? [p / k, 100 / k] : null; };
    const fois = (x, k) => (k === 1 ? x : O("*", x, N(k)));
    const sur = (x, k) => (k === 1 ? x : O("/", x, N(k)));
    const pour = (t, p) => { const f = simple(val(p)); return f ? (f[1] === 20 && f[0] === 1 ? O("/", O("/", t, N(10)), N(2)) : fois(sur(t, f[1]), f[0])) : null; };
    const produit = (x, test) => (x.op === "*" ? (test(x.g) ? x.d : test(x.d) ? x.g : null) : null);
    if (a.op === "/" && cent(d) && g.op === "*") {
      const [t, p] = nombres.p !== undefined && g.g.l === "p" ? [g.d, g.g] : [g.g, g.d];
      const facile = (x, y) => { const f = simple(val(y)); return f && entier(val(x) / f[1]); };
      const chemin = facile(t, p) || !facile(p, t) ? pour(t, p) : pour(p, t);
      if (chemin) return chemin;
    }
    if (a.op === "*" && g.op === "/" && cent(g.d)) { const chemin = pour(g.g, d); if (chemin) return chemin; }
    if (a.op === "*" && d.op === "/" && cent(d.d)) { const chemin = pour(g, d.g); if (chemin) return chemin; }
    const part = a.op === "/" ? produit(g, cent) : g.op === "/" && cent(d) ? g.g : g.op === "/" && cent(g.d) ? null : d.op === "/" && cent(g) ? d.g : null;
    if (part && !(a.op === "*" && g.op !== "/" && d.op !== "/")) {
      const tout = a.op === "/" ? d : g.op === "/" ? g.d : d.d;
      const [c, t] = [val(part), val(tout)];
      if (entier(c) && entier(t) && c > 0) {
        const k = pgcd(c, t);
        // Un pourcentage connu, on cherche le tout : « 90 €, c'est 75 % » =
        // 3/4, donc 90 ÷ 3 = 30, puis 30 × 4 = 120. (« 100 ÷ 5 × 6 » tombe
        // juste aussi, mais ne part plus des 90 € de l'histoire.)
        const connu = tout.l === "p" || (tout.op === "-" && cent(tout.g));
        const f = simple(t);
        if (connu && f && entier(c / f[0])) return fois(sur(part, f[0]), f[1]);
        // (« 9 € sur 50 € » : combien pour 100 ; « 20 sur 80 » : un quart.)
        if (entier(100 / t)) return fois(part, 100 / t);
        if (entier(t / c)) return O("/", N(100), O("/", tout, part));
        if (entier(100 / (t / k))) return fois(O("/", N(100), N(t / k)), c / k);
        if (f && entier(c / f[0])) return fois(sur(part, f[0]), f[1]);
      }
    }
    // Une fraction : diviser par a/b, c'est ÷ a puis × b.
    const reste = x => x.op === "-" && x.g.v === 1 && quotient(x.d);
    if (a.op === "/" && quotient(d)) return deTete(O("*", O("/", g, d.g), d.d), nombres);
    if (a.op === "/" && reste(d)) return O("*", O("/", g, O("-", d.d.d, d.d.g)), d.d.d);
    if (a.op === "/" && d.op && !entier(val(d))) {
      const [x, y] = enFraction(val(d));
      if (y <= 12) return fois(sur(g, x), y);
    }
    if (a.op === "*" && reste(d)) return O("*", O("/", g, d.d.d), O("-", d.d.d, d.d.g));
    if (a.op === "*" && quotient(d) && entier(val(g))) return deTete(O("*", O("/", g, d.d), d.g), nombres);
    if (a.op === "/" && d.op === "/" && !entier(val(d))) return deTete(O("*", O("/", g, d.g), d.d), nombres);
    // « x ÷ y × z » quand x ÷ y ne tombe pas juste.
    if (a.op === "*" && g.op === "/" && !entier(val(g)) && entier(val(g.g)) && entier(val(d)) && entier(val(g.g) * val(d) / val(g.d))) {
      const [x, y, z] = [g.g, g.d, d];
      if (entier(val(z) / val(y))) return O("*", x, O("/", z, y));
      if (entier(val(y) / val(x))) return O("/", z, O("/", y, x));
      if (entier(val(y) / val(z)) && val(z) !== 1) return O("/", x, O("/", y, z));
      const k = pgcd(val(y), val(z));
      if (k > 1 && entier(val(x) / (val(y) / k))) return O("*", O("/", x, N(val(y) / k)), N(val(z) / k));
      return O("/", O("*", x, z), y);
    }
    return n;
  }
  // « 2 m », en centimètres : `a*100` quand l'énoncé dit « {a} m ».
  const CONVERSIONS = Object.freeze({m100: "cm", L100: "cL", km1000: "m", kg1000: "g", L1000: "mL", t1000: "kg", m1000: "mm"});
  function conversionDe(version, ecrit) {
    const c = /^(\w)\*(1000?)(?:\+(\w))?$/.exec(ecrit);
    const m = c && new RegExp(`\\{${c[1]}\\}[\\s\\u00a0]*(km|m|kg|L|t)(?![\\wéèà²])`).exec(version.enonce.join(" "));
    const en = m && CONVERSIONS[`${m[1]}${c[2]}`];
    return en && m[1] !== version.unite ? {l: c[1], de: m[1], en, reste: c[3]} : null;
  }
  const SIGNES = Object.freeze({"+": "+", "-": "−", "*": "×", "/": "÷"});
  // (`brut` : le calcul comme il est écrit, sans chercher un autre chemin.)
  function etapesDe(version, nombres, brut = false) {
    const mesures = mesuresDe(version);
    const enFractions = version.unite === "fraction";
    const duree = {h: 1, heure: 1, s: 1}[version.unite] ? (version.unite === "s" ? "s" : "h") : "";
    const lignes = [];
    const dit = (v, mesure) => (version.unite === "€" && !mesure && !entier(v) ? prixEcrit(v) : mesure === "h" ? ecrireHeure(v) : mesure === "s" ? ecrireSecondes(v) : enFractions ? ecrireFraction(v) : ecrire(v));
    const visite = a => {
      if (a.v !== undefined) return {v: a.v, mesure: null, texte: dit(a.v, "")};
      if (a.l !== undefined) { const v = nombres[a.l]; const mesure = mesures[a.l] || ""; return {v, mesure, texte: dit(v, mesure)}; }
      const g = visite(a.g);
      const d = visite(a.d);
      const v = arrondi(OPERATIONS[a.op](g.v, d.v));
      // (Une fraction de l'énoncé, « 3/4 », n'est pas une division à faire.)
      if (enFractions && a.op === "/" && Number.isInteger(g.v) && Number.isInteger(d.v)) return {v, mesure: "", texte: `${g.v}/${d.v}`};
      const somme = a.op === "+" || a.op === "-";
      // (« 1 h, combien de fois 12 minutes ? » : 60 ÷ 12 = 5, pas une durée.)
      const enMinutes = a.op === "/" && g.mesure && !d.mesure && !duree;
      if (enMinutes) {
        // (17 h 20 − 16 h = 1 h 20, puis 80 ÷ 8 : 1 h 20, c'est 80 min.)
        const avant = g.v >= 60 && lignes.find(l => l.v === g.v && l.mesure === "h" && !l.dite && l.texte.endsWith(` = ${ecrireHeure(g.v)}`));
        if (avant) { avant.texte += `, soit ${ecrire(g.v)}${NB}min`; avant.dite = true; }
        g.texte = ecrire(g.v);
        g.mesure = "";
      }
      const mesure = somme || a.op === "*" ? g.mesure || d.mesure || "" : a.op === "/" && !d.mesure ? g.mesure || "" : "";
      const bout = (x, droite) => {
        const converti = somme && mesure && !x.mesure;
        const t = converti ? dit(x.v, mesure) : x.texte;
        // (4 × 20 = 80, puis 14 h + 1 h 20 : 80 min, c'est 1 h 20.)
        const avant = converti && (mesure === "h" || mesure === "s") && x.v >= 60 && lignes.find(l => l.v === x.v && !l.mesure && !l.dite && l.texte.endsWith(` = ${ecrire(x.v)}`));
        if (avant) { avant.texte += `${NB}${mesure === "h" ? "min" : "s"}, soit ${t}`; avant.dite = true; }
        return droite && /^−/.test(t) ? `(${t})` : t;
      };
      const resultat = dit(v, mesure);
      if (SIGNES[a.op]) {
        // (0 + a, a × 1 : rien à dire.)
        // (Un 1 qu'on vient de calculer se dit : 4 − 3 = 1, puis 5 × 1 = 5.)
        const dit1 = x => Boolean(x.op) && lignes.some(l => l.v === 1);
        if ((somme && d.v === 0 && a.d.v === 0) || ("*/".includes(a.op) && d.v === 1 && !dit1(a.d))) return g;
        if (a.op === "*" && g.v === 1 && !dit1(a.g)) return d;
        const ligne = `${bout(g)} ${SIGNES[a.op]} ${bout(d, true)} = ${resultat}`;
        if (!lignes.some(l => l.texte === ligne)) lignes.push({texte: ligne, v, mesure});
      } else {
        // (Un partage avec un reste : « 26 = 6 × 4 + 2 ».)
        const q = Math.floor(g.v / d.v + 1e-9);
        const reste = arrondi(g.v - q * d.v);
        const partage = `${g.texte} = ${ecrire(q)} × ${d.texte}${reste ? ` + ${ecrire(reste)}` : ""}`;
        if (!lignes.some(l => l.texte === partage)) lignes.push({texte: partage, v, mesure: "", partage: true});
      }
      return {v, mesure, texte: resultat};
    };
    const fin = visite(brut || version.direct || (!Array.isArray(version.aide) && version.aide.t === "droite") || enFractions || duree || (Array.isArray(version.aide) && version.aide[0].t === "parts" && version.aide[1].t === "fleches") || (version.calcul.match(/\w\*1000?(?!\d)/g) || []).some(x => conversionDe(version, x)) || Object.values(mesures).some(Boolean) ? lire(version.calcul) : deTete(lire(version.calcul), nombres));
    return {lignes, fin, duree};
  }
  // (« 63 chaises, c'est moins que 70 chaises » ; une heure est avant une autre.)
  const DIRE_COMPARAISON = (a, b, heure) => (a > b ? (heure ? ", c’est après" : ", c’est plus que") : a < b ? (heure ? ", c’est avant" : ", c’est moins que") : ", c’est autant que");
  // « 16 sur 20 » : 16/20 = 80/100 = 80 %. (« 16 × 5 = 80 % » serait faux :
  // 16 × 5 vaut 80, pas 0,8.) Les autres calculs : « = 30, soit 30 % ».
  function pourcentage(version, nombres, r, oui, lignes, lue) {
    const a = lire(version.calcul);
    const cent = x => x && x.v === 100;
    const [haut, bas] = a.op === "/" && a.g.op === "*" && cent(a.g.d) ? [a.g.g, a.d] : a.op === "*" && cent(a.d) && a.g.op === "/" ? [a.g.g, a.g.d] : [];
    let texte;
    if (haut) {
      const etape = x => (x.op ? `${ecrire(valeurDe(x.g, nombres))} ${SIGNES[x.op]} ${ecrire(valeurDe(x.d, nombres))} = ${ecrire(valeurDe(x, nombres))}` : null);
      const [h, b] = [valeurDe(haut, nombres), valeurDe(bas, nombres)];
      texte = [...[haut, bas].map(etape).filter(Boolean), `${ecrire(h)}/${ecrire(b)}${b === 100 ? "" : ` = ${ecrire(r)}/100`} = ${lue}`].join(", puis ");
    } else texte = `${lignes.map(l => l.texte).join(", puis ")}, soit ${lue}`;
    if (version.ouiNon) texte += suiteOuiNon(version, nombres, r, oui);
    return `${texte.charAt(0).toUpperCase()}${texte.slice(1)}.`;
  }
  function suiteOuiNon(version, nombres, r, oui) {
    const [g, , d] = lireCondition(version.ouiNon);
    const o = Object.assign({}, nombres, {r});
    const [a, b] = [evalue(g, o), evalue(d, o)];
    const ecrit = v => reponseLue(version, v);
    return `. ${ecrit(a)}${DIRE_COMPARAISON(a, b, version.unite === "heure")} ${ecrit(b)} : ${oui ? "oui" : "non"}`;
  }
  function correctionDe(version, nombres, r, oui) {
    if (version.raison) return version.raison;
    const {lignes, fin, duree} = etapesDe(version, nombres);
    const lue = reponseLue(version, r);
    if (version.unite === "%") return pourcentage(version, nombres, r, oui, lignes, lue);
    let texte = lignes.map(l => l.texte).join(", puis ");
    const derniere = lignes[lignes.length - 1];
    if (!texte) texte = lue;
    else if (derniere.partage) texte += ` : ${lue}`;
    else if (duree && !fin.mesure && r >= 60) texte += `${NB}${duree === "s" ? "s" : "min"}, soit ${lue}`;
    else texte = texte.slice(0, texte.lastIndexOf(" = ") + 3) + lue;
    if (version.ouiNon) texte += suiteOuiNon(version, nombres, r, oui);
    return `${texte.charAt(0).toUpperCase()}${texte.slice(1)}.`;
  }

  // ------------------------------------------------- résoudre le schéma
  // Toutes les valeurs d'un schéma, les cases vides comprises : la correction
  // les écrit. Le schéma se résout seul, sans regarder le calcul.
  const CHERCHE = new Set(["?", "_"]);
  const connu = v => v !== undefined && !Number.isNaN(v);
  function completer(v, regles) {
    for (let tour = 0; tour < 8; tour += 1) {
      Object.entries(regles).forEach(([k, essais]) => {
        for (const essai of essais) {
          if (connu(v[k])) return;
          const r = essai(v);
          if (connu(r) && Number.isFinite(r)) v[k] = arrondi(r);
        }
      });
    }
    return v;
  }
  function resoudre(aide, nombres) {
    // (Au second schéma, « _ » est le nombre trouvé au premier ; mais si ce
    // schéma écrit A lui-même, « _ » y est un autre nombre, à calculer.)
    const attend = nombres.A === undefined || /A/.test(JSON.stringify(Object.assign({}, aide, {t: "", noms: null, barres: aide.barres && aide.barres.map(b => Object.assign({}, b, {nom: ""})), cherche: ""})));
    const e = s => (s === undefined || s === null || s === "?" || (s === "_" && attend) ? undefined : evalue(s === "_" ? "A" : s, nombres));
    const lus = (...cles) => Object.fromEntries(cles.map(k => [k, e(aide[k])]));
    switch (aide.t) {
      case "parties": {
        const parties = aide.parties.map(e);
        let tout = e(aide.tout);
        const somme = parties.filter(connu).reduce((a, b) => a + b, 0);
        if (!connu(tout)) tout = arrondi(somme);
        return {parties: parties.map(p => (connu(p) ? p : arrondi(tout - somme))), tout};
      }
      case "comparer":
        return completer(lus("grand", "petit", "ecart", "tout"), {
          grand: [v => v.petit + v.ecart, v => v.tout - v.petit], petit: [v => v.grand - v.ecart, v => v.tout - v.grand, v => (v.tout - v.ecart) / 2],
          ecart: [v => v.grand - v.petit], tout: [v => v.grand + v.petit]
        });
      case "fois":
        return completer(lus("k", "grand", "petit", "ecart", "tout"), {
          grand: [v => v.petit * v.k, v => v.tout - v.petit, v => v.petit + v.ecart],
          petit: [v => v.grand / v.k, v => v.tout / (v.k + 1), v => v.ecart / (v.k - 1), v => v.tout - v.grand],
          k: [v => v.grand / v.petit], ecart: [v => v.grand - v.petit], tout: [v => v.grand + v.petit]
        });
      case "fleches":
      case "droite": {
        const suite = aide.suite;
        const etats = suite.map((s, i) => (i % 2 ? undefined : e(s)));
        const pas = suite.map((s, i) => (i % 2 ? {op: s[0], v: e(s.slice(1))} : null));
        const inverse = {"+": "-", "-": "+", "*": "/", "/": "*"};
        for (let tour = 0; tour < 8; tour += 1) {
          for (let i = 1; i < suite.length; i += 2) {
            const p = pas[i];
            if (connu(p.v) && connu(etats[i - 1]) && !connu(etats[i + 1])) etats[i + 1] = arrondi(OPERATIONS[p.op](etats[i - 1], p.v));
            if (connu(p.v) && connu(etats[i + 1]) && !connu(etats[i - 1])) etats[i - 1] = arrondi(OPERATIONS[inverse[p.op]](etats[i + 1], p.v));
            if (!connu(p.v) && connu(etats[i - 1]) && connu(etats[i + 1])) p.v = arrondi({"+": etats[i + 1] - etats[i - 1], "-": etats[i - 1] - etats[i + 1], "*": etats[i + 1] / etats[i - 1], "/": etats[i - 1] / etats[i + 1]}[p.op]);
          }
        }
        return {etats, pas};
      }
      case "parts": {
        const plus = /^(.+)\+\?$/.exec(aide.part || "");
        // (« 1/A » : autant de parts que le dit la fraction trouvée avant.)
        const parts = e(aide.k);
        const v = {k: connu(parts) && Math.abs(parts - Math.round(parts)) < 1e-6 ? Math.round(parts) : parts, reste: aide.reste === undefined ? 0 : e(aide.reste), tout: e(aide.tout), part: plus ? undefined : e(aide.part)};
        completer(v, {k: [x => (x.tout - x.reste) / x.part], part: [x => (x.tout - x.reste) / x.k], reste: [x => x.tout - x.k * x.part], tout: [x => x.k * x.part + x.reste]});
        if (plus) { v.base = e(plus[1]); v.plus = arrondi(v.part - v.base); }
        return v;
      }
      case "fraction":
      case "pourcent": {
        const cent = aide.t === "pourcent";
        const v = {n: cent ? 100 : e(aide.sur), k: cent ? e(aide.p) : e(aide.prises), tout: e(aide.tout), prise: e(aide.prise), autre: e(aide.autre), une: cent ? undefined : e(aide.une)};
        return completer(v, {
          une: [x => x.tout / x.n, x => x.prise / x.k, x => x.autre / (x.n - x.k)], tout: [x => x.une * x.n, x => x.prise + x.autre],
          prise: [x => x.une * x.k, x => x.tout - x.autre], autre: [x => x.tout - x.prise], k: [x => x.prise / x.une]
        });
      }
      case "tableau": {
        const c = aide.colonnes.map(l => l.map(e));
        const somme = () => {
          if (aide.somme) [0, 1].forEach(j => { if (!connu(c[2][j]) && connu(c[0][j]) && connu(c[1][j])) c[2][j] = arrondi(c[0][j] + c[1][j]); });
        };
        somme();
        const plein = c.find(l => l.every(connu));
        const k = plein ? plein[1] / plein[0] : undefined;
        c.forEach(l => { if (!connu(l[1]) && connu(l[0])) l[1] = arrondi(l[0] * k); if (!connu(l[0]) && connu(l[1])) l[0] = arrondi(l[1] / k); });
        somme();
        return {colonnes: c};
      }
      case "grille":
        return completer(lus("lignes", "colonnes", "total"), {total: [v => v.lignes * v.colonnes], lignes: [v => v.total / v.colonnes], colonnes: [v => v.total / v.lignes]});
      case "arbre": {
        const branches = aide.branches.map(e);
        const produit = branches.filter(connu).reduce((a, b) => a * b, 1);
        const total = connu(e(aide.total)) ? e(aide.total) : produit;
        return {branches: branches.map(b => (connu(b) ? b : arrondi(total / produit))), total};
      }
      case "paquets": {
        const tout = e(aide.tout);
        if (aide.parts !== undefined) { const k = e(aide.parts); const part = Math.floor(tout / k + 1e-9); return {tout, parts: k, part, reste: arrondi(tout - k * part)}; }
        const de = e(aide.de);
        const pleins = Math.floor(tout / de + 1e-9);
        const reste = arrondi(tout - pleins * de);
        return {tout, de, pleins, reste, paquets: reste ? pleins + 1 : pleins, manque: reste ? arrondi(de - reste) : 0};
      }
      case "egalite": {
        const [d, p] = [aide.debuts.map(x => e(x) || 0), aide.pas.map(e)];
        return {debuts: d, pas: p, k: arrondi((d[0] - d[1]) / (p[1] - p[0]))};
      }
      case "rangees":
        return {part: e(aide.part)};
      case "regroupe":
      case "barres": {
        const barres = aide.barres.map(b => ({nom: b.nom, parts: e(b.parts), plus: b.plus === undefined ? 0 : e(b.plus), moins: b.moins === undefined ? 0 : e(b.moins), vaut: e(b.vaut), brut: b}));
        const reste = b => b.plus - b.moins;
        let part = e(aide.part);
        if (!connu(part)) {
          const vaut = barres.find(b => connu(b.vaut) && b.parts);
          if (connu(e(aide.tout))) part = (e(aide.tout) - barres.reduce((s, b) => s + reste(b), 0)) / barres.reduce((s, b) => s + b.parts, 0);
          else if (aide.egales) part = (reste(barres[1]) - reste(barres[0])) / (barres[0].parts - barres[1].parts);
          else if (vaut) part = (vaut.vaut - reste(vaut)) / vaut.parts;
        }
        part = arrondi(part);
        const longueurs = barres.map(b => arrondi(b.parts * part + reste(b)));
        return {part, barres, longueurs, tout: arrondi(longueurs.reduce((a, b) => a + b, 0))};
      }
      default:
        return {};
    }
  }
  // LES PARTAGES INÉGAUX, comme dans Splat (Gwenaël, 24/12/2026) : deux
  // schémas à la suite. D'abord comparer, une barre par personne, faites avec
  // la même part ; puis regrouper, le total en haut et toutes les parts bout à
  // bout dessous. Rend le schéma de comparaison, ou null si ce n'en est pas un.
  function partageDe(aide) {
    if (aide.tout === undefined || aide.tout === "?") return null;
    if (aide.t === "barres") return aide.egales ? null : aide;
    if (!["comparer", "fois"].includes(aide.t) || aide.k === "?" || (aide.grand !== "?" && aide.petit !== "?")) return null;
    const [grand, petit] = aide.noms.map(nom => ({nom, parts: 1}));
    const cherche = aide.grand === "?";
    if (aide.t === "fois") return Object.assign({t: "barres", part: cherche ? "_" : "?", barres: [petit, Object.assign(grand, {parts: aide.k})], tout: aide.tout}, cherche ? {cherche: grand.nom} : {});
    return {t: "barres", part: "?", tout: aide.tout, barres: cherche ? [grand, Object.assign(petit, {moins: aide.ecart})] : [petit, Object.assign(grand, {plus: aide.ecart})]};
  }

  // Ce que le schéma trouve à la place de son « ? ».
  function trouve(aide, v) {
    const parmi = (...cles) => { const k = cles.find(c => aide[c] === "?"); return k === undefined ? undefined : v[k]; };
    switch (aide.t) {
      case "parties": return aide.tout === "?" ? v.tout : v.parties[aide.parties.indexOf("?")];
      case "fleches":
      case "droite": { const i = aide.suite.findIndex(s => s.includes("?")); if (aide.entier) return arrondi(v.etats[v.etats.length - 1] - v.etats[0]); return i < 0 ? undefined : i % 2 ? v.pas[i].v : v.etats[i]; }
      case "egalite": return v.k;
      case "parts": return /\+\?$/.test(aide.part || "") ? v.plus : parmi("k", "part", "reste", "tout");
      case "fraction": return aide.prises === "?" ? v.k : parmi("tout", "prise", "autre", "une");
      case "pourcent": return aide.p === "?" ? v.k : parmi("tout", "prise", "autre");
      case "tableau": return v.colonnes.flat()[aide.colonnes.flat().indexOf("?")];
      case "arbre": return aide.total === "?" ? v.total : v.branches[aide.branches.indexOf("?")];
      case "barres": return aide.part === "?" && !aide.cherche ? v.part : aide.tout === "?" ? v.tout : v.longueurs[aide.barres.findIndex(b => b.nom === aide.cherche)];
      default: return parmi("grand", "petit", "ecart", "k", "tout", "lignes", "colonnes", "total", "pleins", "reste", "paquets", "manque", "part");
    }
  }

  // ------------------------------------------------- dessiner le schéma
  // Les formes de defi_calcul_aides.js (t3pSchema), dans un cadre de 360 de
  // large : `r` un rectangle, `t` des morceaux centrés, `a` une accolade
  // couchée, `v` une accolade debout (vers la droite), `f` une flèche, `p` un
  // pont fléché, `l` un trait. Le nombre cherché : `cache: 0`. Une case
  // trouvée en chemin : `cache: 1`, vide jusqu'à la correction.
  const figer = o => { Object.values(o).forEach(x => { if (x && typeof x === "object" && !Object.isFrozen(x)) figer(x); }); return Object.freeze(o); };
  const R = (x, y, w, h, fond = "bleu", plus = {}) => Object.assign({r: [x, y, w, h], fond}, plus);
  const A = (x1, x2, y, haut = false) => ({a: [x1, x2, y], haut});
  const V = (x, y1, y2) => ({v: [x, y1, y2]});
  const L = (x1, y1, x2, y2, fort = false) => ({l: [x1, y1, x2, y2], fort});
  const largeurDe = (t, taille) => Array.from(String(t)).reduce((x, c) => x + (/[\s\u00a0\u202f]/.test(c) ? .3 : /[×÷−+=]/.test(c) ? .72 : /[,’.()|]/.test(c) ? .4 : /[mwMW%€]/.test(c) ? .95 : /[ijltf]/.test(c) ? .45 : /[A-ZÉÀ]/.test(c) ? .76 : .69) * taille, 0);
  const UNITES_COURTES = /^(€|°C|kg|g|t|m|cm|mm|km|m²|cm²|L|cL|mL|min|%)$/;

  // (`place` : où commence la barre et ce qu'elle mesure ; deux schémas
  // d'un même énoncé gardent la même échelle, voir schemasDe.)
  const PLEINE = Object.freeze({x: 20, w: 320});
  const cleDe = x => Math.round(x * 1e6);
  // (`vue` : une étape de la correction, voir filmDe. Ce qui est trouvé
  // s'écrit en vert ; le reste attend.)
  function dessiner(version, nombres, aide, numero, nombresDuDessin, {x: X, w: W, vue = null, sansLegende = false} = PLEINE) {
    const mesures = mesuresDe(version);
    const o = nombresDuDessin;
    const v = resoudre(aide, o);
    // (Un pourcentage cherché : les autres nombres du schéma n'en sont pas.)
    const unite = UNITES_COURTES.test(version.unite || "") && version.unite !== "%" ? version.unite : "";
    // L'unité s'écrit à côté d'un nombre que l'énoncé donne dans cette unité
    // (« 200 g », puis une réponse en kg : pas « 200 kg »), et de la réponse.
    const avecUnite = new Set(unite ? [...version.enonce.join(" ").matchAll(/\{(\w)\}[\s\u00a0]*([^\s\u00a0.,?!:;]+)/g)].filter(m => m[2] === unite).map(m => m[1]) : []);
    const memeUnite = brut => brut === "?" || brut[0] === "!" || (String(brut).match(/[a-zA-Z]/g) || []).some(l => avecUnite.has(l));
    const fractions = version.unite === "fraction" || (aide.t === "parties" && aide.tout === "1");
    // La mesure d'un petit calcul (« a+b » : des minutes si a en est une).
    const mesureDe = s => {
      const lettres = String(s).match(/[a-zA-Z]/g) || [];
      return lettres.map(l => mesures[l]).find(Boolean) || "";
    };
    const deLaReponse = {h: "h", heure: "h", s: "s"}[version.unite] || "";
    const tout = JSON.stringify(aide).match(/"[^"]*"/g) || [];
    const commune = aide.mesure || tout.map(t => (/^"[^"a-zA-Z]*[a-zA-Z]([^a-zA-Z"][^"]*)?"$/.test(t) ? mesureDe(t) : "")).find(Boolean) || deLaReponse;
    // (`+` : une durée qui s'ajoute, jamais une heure du jour, « 0 h 45 ».)
    const dire = (x, mesure, u, ajoute = false) => (mesure === "h" ? ecrireHeure(x, version.unite === "heure" && !ajoute && aide.t === "droite") : mesure === "s" ? ecrireSecondes(x)
      : fractions && !Number.isInteger(x) ? ecrireFraction(x) : version.unite === "€" && (u === "€" || !Number.isInteger(x)) ? `${prixEcrit(x)}${u ? `${NB}€` : ""}` : u ? `${ecrire(x)}${NB}${u}` : ecrire(x));
    // L'INCONNUE : « ? » du CE2 au CM2, une lettre à partir de la 6e
    // (Gwenaël, 24/12/2026). Une seule lettre par énoncé, celle de l'équation
    // quand il y en a une ; elle ne nomme qu'un nombre : l'autre, s'il y en a
    // un, reste « ? ». Une ligne dit ce qu'elle veut dire.
    const {lettre} = version.inconnue || {};
    const deLettre = !lettre ? undefined : version.inconnue.valeur !== undefined ? version.inconnue.valeur : aide.cherche ? v.part : undefined;
    let nommee = "";
    const signeDe = (valeur, dit = "ce que je cherche") => {
      if (!lettre || (deLettre !== undefined && Math.abs(deLettre - valeur) > 1e-9)) return "?";
      nommee = nommee || dit;
      return lettre;
    };
    const estLettre = valeur => deLettre !== undefined && Math.abs(deLettre - valeur) < 1e-9;
    // Un petit calcul de l'énoncé, « 24 + 12 » : l'aide l'écrit, sans le
    // faire. (Une fraction du tout : la fraction. « 3 m » : pas « 300 cm ».)
    const aCalculer = brut => /[a-zA-Z\d)][-+*/][a-zA-Z\d(]/.test(brut) && !brut.includes("1440+") && !(fractions && /^\w+\/\w+$/.test(brut));
    const calculEcrit = (brut, mesure, apresSigne = false) => {
      const nb = x => ecrire(evalue(x, o));
      const f = /^(\w)(?:\*(\w))?\/(\w+)$/.exec(brut);
      if (f && aide.t === "parties" && f[1] === aide.tout && f[3] !== "100") return `${f[2] ? nb(f[2]) : 1}/${nb(f[3])}`;
      if (f && aide.t === "parties" && f[1] === aide.tout && f[2]) return `${nb(f[2])}${NB}%`;
      const c = conversionDe(version, brut);
      if (c) return `${nb(c.l)}${NB}${c.de}${c.reste ? `${NB}${nb(c.reste)}` : ""}`;
      const rang = {"+": 1, "-": 1, "*": 2, "/": 2, "~": 2, "%": 2, "^": 2};
      const ecrit = a => {
        if (!a.op) { const x = valeurDe(a, o); if (a.v === 1440 && mesure === "h") return `24${NB}h`; return dire(x, a.l ? (mesure ? mesures[a.l] || "" : "") : "", ""); }
        const bout = (x, droite) => { const t = ecrit(x); return (droite && /^−/.test(t)) || x.op && (rang[x.op] < rang[a.op] || (droite && rang[x.op] === rang[a.op])) ? `(${t})` : t; };
        return `${bout(a.g)} ${SIGNES[a.op] || "÷"} ${bout(a.d, true)}`;
      };
      const t = ecrit(lire(brut));
      return apresSigne && rang[lire(brut).op] === 1 ? `(${t})` : t;
    };
    // Un morceau : la valeur écrite, ou la case qui la cache.
    const morceau = (ecrit, valeur, {u = unite, mesure = commune, avant = "", apres = ""} = {}) => {
      const brut = typeof ecrit === "string" ? ecrit : "";
      if (u === unite && conversionDe(version, brut)) u = conversionDe(version, brut).en;
      const fraction = fractions && /^(\w+)\/(\w+)$/.exec(brut);
      const texte = `${avant}${fraction ? `${ecrire(evalue(fraction[1], o))}/${ecrire(evalue(fraction[2], o))}` : dire(valeur, mesure, u && (u !== unite || conversionDe(version, brut) || (memeUnite(brut) && !(numero && brut === "?"))) ? u : "", Boolean(avant))}${apres}`;
      const seul = brut === "?" && !numero;
      const calcul = aCalculer(brut);
      const attend = (brut === "?" && numero) || brut === "_" || (/A/.test(brut) && brut[0] !== "!");
      if (vue) {
        // (La correction : rien à taper, tout est écrit.)
        if (brut[0] === "!" || vue.fin && (seul || attend || calcul) || (attend ? vue.connus : calcul ? vue.tous || vue.connus : new Set()).has(cleDe(valeur))) return {t: seul && mesure === "h" && version.unite === "minutes" ? (frappeDe(texte, valeur) || {}).vu || texte : texte, vert: true};
        if (seul) {
          const f = frappeDe(texte, valeur) || {};
          return {t: Array.isArray(f.frappe) && f.frappe.length === 1 ? `${f.avant || ""}${signeDe(valeur, vue.dit)}${f.frappe[0]}` : signeDe(valeur, vue.dit), bleu: true};
        }
        if (attend) return estLettre(valeur) ? {t: `${avant}${signeDe(valeur, aide.t === "barres" ? "une part" : "ce que je cherche d’abord")}${apres}`, bleu: true} : {t: "", vide: true};
        return calcul ? {t: `${avant}${calculEcrit(brut, mesure, /−/.test(avant))}${apres}`} : {t: texte};
      }
      if (seul) { const t = signeDe(valeur); return Object.assign({t, vu: texte, cache: 0, ensuite: true}, t === "?" ? null : {lettre: true}, frappeDe(texte, valeur)); }
      // (Au second schéma, A : le nombre trouvé au premier. Il attend, vide :
      // l'aide ne fait pas le premier calcul. Nommé par l'équation, il porte
      // sa lettre ; de même une part, quand on cherche autre chose.)
      if (attend) return estLettre(valeur) && valeur !== undefined ? {t: `${avant}${signeDe(valeur, aide.t === "barres" ? "une part" : "ce que je cherche d’abord")}${apres}`, bleu: true} : {t: "?", vu: texte, cache: 1, ensuite: true, vide: true};
      if (calcul) return {t: `${avant}${calculEcrit(brut, mesure, /−/.test(avant))}${apres}`, vu: texte, cache: 1, attend: true};
      return {t: texte};
    };
    // Le « ? » du schéma, un seul, se remplit pendant que l'élève tape (règle
    // de Gwenaël) : ce qui précède le nombre (« + »), les cases où il
    // s'écrit, et ce qui le suit (« kg », « parts »). Rien quand on répond
    // par oui ou par non : le nombre du schéma n'est pas la réponse.
    function frappeDe(texte, valeur) {
      if (version.ouiNon) return null;
      if (version.unite === "fraction") return {frappe: "fraction"};
      if (deLaReponse) return {frappe: valeur < 60 && version.unite !== "heure" ? [deLaReponse === "h" ? `${NB}min` : `${NB}s`] : deLaReponse === "h" ? [`${NB}h${NB}`, `${NB}min`] : [`${NB}min${NB}`, `${NB}s`]};
      const [, devant, , apres = ""] = /^([^\d]*?)(−?\d[\d\s,]*?)(\s*[^\d\s,].*)?$/.exec(texte);
      // (Un changement de −8 : l'élève tape aussi le signe.)
      const avant = devant.startsWith("−") && evalue(version.calcul, nombres) < 0 ? "" : devant;
      // (« Combien de minutes ? » : 1 h 50 au schéma, l'élève tape 110.)
      if (/^\s*h/.test(apres)) return {frappe: [`${NB}min`], avant, vu: `${avant}${ecrire(valeur)}${NB}min`};
      return {frappe: [apres], avant};
    }
    const mots = texte => ({t: texte});
    // (Un petit calcul, puis son résultat à la même place : le plus long.)
    const largeDe = (z, taille) => Math.max(z.vu !== undefined ? largeurDe(z.vu, taille) : 0, z.vu === undefined || z.attend ? largeurDe(/^\d+\/\d+$/.test(z.t) ? z.t.split("/")[1] : z.t, taille) : 0);
    // Le changement porté par une flèche : « + 4 » ; ajouter −4 s'écrit
    // « − 4 », la flèche va à gauche.
    const changement = (s, p, extra) => {
      const contraire = p.v < 0 && "+-".includes(p.op);
      return morceau(s.slice(1), contraire ? -p.v : p.v, Object.assign({u: ""}, extra, {avant: `${SIGNES[contraire ? (p.op === "+" ? "-" : "+") : p.op]}${NB}`}));
    };
    // (`serres` : les textes plus larges que leur place, même rapetissés.)
    const serres = [];
    // Un texte centré, rapetissé s'il ne tient pas dans `place`.
    const T = (x, y, m, {place = 0, taille = 20, ...plus} = {}) => {
      const large = [].concat(m).reduce((n, z) => n + largeDe(z, taille), 0);
      const finale = place && large > place ? Math.max(11, Math.floor(taille * place / large)) : taille;
      if (place && large * finale / taille > place) serres.push({t: [].concat(m).map(z => z.vu || z.t).join(""), trop: Math.round(large * finale / taille - place)});
      return Object.assign({t: [x, y], m: [].concat(m), taille: finale}, plus);
    };
    // Le nom d'une barre ou d'une ligne ne passe jamais sous le dessin : trop
    // long, il s'écrit sur deux lignes.
    const NOM = 17;
    const lignesDuNom = (texte, place) => {
      const bouts = String(texte).split(/ |(?<=-)/);
      if (largeurDe(texte, NOM) <= place || bouts.length < 2) return [texte];
      const coupes = bouts.slice(1).map((_, i) => [bouts.slice(0, i + 1).join(" ").replace(/- /g, "-"), bouts.slice(i + 1).join(" ")]);
      return coupes.sort((a, b) => Math.max(...a.map(t => largeurDe(t, NOM))) - Math.max(...b.map(t => largeurDe(t, NOM))))[0];
    };
    const nom = (texte, y, place = 84) => {
      const lignes = lignesDuNom(texte, place);
      return lignes.map((t, i) => T(4, lignes.length > 1 ? y - 9 + 18 * i : y, mots(t), {place, taille: NOM, ancre: "start"}));
    };
    // La place à laisser pour des noms, entre `bas` et `haut`.
    const placeDesNoms = (noms, bas, haut) => borner(Math.max(...noms.map(t => Math.max(...lignesDuNom(t, bas - 8).map(l => largeurDe(l, NOM))))) + 18, bas, haut);
    const borner = (x, bas, haut) => Math.max(bas, Math.min(haut, x));
    // Des largeurs en proportion, avec un minimum, pour remplir `total`.
    const largeurs = (valeurs, total, mini) => {
      const poids = valeurs.map(x => Math.max(1e-9, Math.abs(x)));
      const somme = poids.reduce((a, b) => a + b, 0);
      const libres = poids.map(p => Math.max(mini, total * p / somme));
      const trop = libres.reduce((a, b) => a + b, 0) - total;
      const marge = libres.reduce((a, b) => a + (b - mini), 0);
      return libres.map(w => w - (marge > 0 ? trop * (w - mini) / marge : 0));
    };
    const TONS = ["bleu", "orange", "blanc", "bleu"];
    const formes = [];
    // LES LONGUEURS : un petit nombre n'est jamais plus long qu'un grand. Ce
    // que chaque longueur dessinée vaut, pour les tests et l'échelle commune :
    // {v la valeur, s ce qu'écrit l'énoncé, x, w}.
    const longs = [];
    const long = (valeur, source, x, w) => { longs.push({v: valeur, s: source === undefined ? "" : String(source), x, w}); return w; };
    const MINI = 14;
    // La rangée d'étiquettes d'une barre : dans sa case, ou dehors, reliée
    // par un trait, quand la case est trop étroite pour qu'on la lise.
    const sorties = cases => cases.filter(c => c.m && largeDe(c.m, 14) > c.w - 5);
    function rangee(cases, y, H, dessus = true, taille = 20) {
      const dehors = sorties(cases);
      cases.filter(c => c.m && !dehors.includes(c)).forEach(c => formes.push(T(c.x + c.w / 2, y + H / 2 + (c.ecart ? 3 : 7), c.m, {place: c.w - 5, taille, ...(c.halo ? {halo: true} : {})})));
      const place = dehors.map(c => ({c, l: largeDe(c.m, 16) + 8, au: c.x + c.w / 2}));
      place.forEach((z, i) => { z.au = Math.max(z.au, z.l / 2 + 2, i ? place[i - 1].au + (place[i - 1].l + z.l) / 2 : 0); });
      for (let i = place.length - 1; i >= 0; i -= 1) place[i].au = Math.min(place[i].au, i === place.length - 1 ? 358 - place[i].l / 2 : place[i + 1].au - (place[i + 1].l + place[i].l) / 2);
      // (Une case qui attend, vide : pas de trait vers rien.)
      place.forEach(({c, au}) => formes.push(...(c.m.vide ? [] : [L(c.x + c.w / 2, dessus ? y : y + H, au, dessus ? y - 6 : y + H + 6, true)]), T(au, dessus ? y - 10 : y + H + 21, c.m, {taille: 16})));
    }
    // « 4 tricycles à 3 roues et 5 vélos » : la partie se dessine comme elle est
    // dite, 3, 3, 3, 3. Le calcul reste à faire. (Trouvé : une seule case.)
    function couper(brut, {x, w}) {
      const m = /^(\w+)([*+])(\w+)$/.exec(String(brut));
      if (!m || /A/.test(brut) || (vue && (vue.fin || (vue.tous || vue.connus).has(cleDe(evalue(brut, o)))))) return null;
      if (conversionDe(version, brut)) return null;
      const [a, b] = [evalue(m[1], o), evalue(m[3], o)];
      const bouts = m[2] === "+" ? [a, b] : a <= 10 && Number.isInteger(a) ? Array(a).fill(b) : null;
      if (!bouts) return null;
      const total = bouts.reduce((n, z) => n + z, 0);
      const larges = bouts.map(z => w * z / total);
      if (bouts.some((z, i) => largeurDe(dire(z, commune, ""), 13) > larges[i] - 4)) return null;
      return (y, H, ton) => { let g = x; return bouts.flatMap((z, i) => { g += larges[i]; return [R(g - larges[i], y, larges[i], H, ton), T(g - larges[i] / 2, y + H / 2 + 7, mots(dire(z, commune, "")), {place: larges[i] - 4})]; }); };
    }
    let h = 100;
    let lu = "";
    switch (aide.t) {
      case "parties": {
        if (fractions) {
          // La barre coupée en parts égales : le dénominateur commun.
          const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
          const n = [...v.parties, v.tout].map(p => enFraction(p)[1]).reduce((a, b) => a * b / pgcd(a, b), 1);
          // (Le total cherché, au-dessus de la barre.)
          const total = aide.tout === "?";
          const y = total || v.tout < 1 - 1e-9 ? 54 : 6;
          // (La barre, c'est le tout entier : 5/6 d'un réservoir en laisse 1/6
          // vide, en pointillés, et le 5/6 s'écrit au-dessus.)
          const U = W / Math.max(1, v.tout);
          let x = X;
          if (y > 6) formes.push(A(X + 2, X + U * v.tout - 2, 50, true), T(borner(X + U * v.tout / 2, 20, 340), 24, morceau(aide.tout, v.tout)));
          long(v.tout, aide.tout, X, U * v.tout);
          v.parties.forEach((p, i) => {
            const w = long(p, aide.parties[i], x, U * p);
            formes.push(R(x, y, w, 46, aide.parties[i] === "?" ? "blanc" : TONS[i]));
            for (let k = 1; k < Math.round(p * n); k += 1) formes.push(L(x + k * U / n, y, x + k * U / n, y + 46));
            formes.push(A(x + 1, x + w - 1, y + 50), T(x + w / 2, y + 88, morceau(aide.parties[i], p), {place: Math.max(w, 34)}));
            x += w;
          });
          if (v.tout < 1 - 1e-9) formes.push(R(x, y, X + W - x, 46, "tirets"));
          h = y + 98;
          lu = total ? "Des parts mises bout à bout, et leur total." : `Une barre entière coupée en ${n} parts égales.`;
          break;
        }
        const w = largeurs(v.parties, W, MINI);
        let x = X;
        const cases = v.parties.map((p, i) => { const c = {x, w: long(p, aide.parties[i], x, w[i]), m: morceau(aide.parties[i], p)}; x += w[i]; return c; });
        const coupes = cases.map((c, i) => couper(aide.parties[i], c));
        long(v.tout, aide.tout, X, W);
        const seules = cases.filter((_, i) => !coupes[i]);
        const y = sorties(seules).length ? 30 : 6;
        cases.forEach((c, i) => formes.push(...(coupes[i] ? coupes[i](y, 42, TONS[i]) : [R(c.x, y, c.w, 42, TONS[i])])));
        rangee(seules, y, 42);
        formes.push(A(X + 2, X + W - 2, y + 48), T(borner(X + W / 2, 46, 314), y + 86, morceau(aide.tout, v.tout)));
        h = y + 94;
        lu = `${v.parties.length} parties mises bout à bout, et leur total.`;
        break;
      }
      case "comparer": {
        const [nomG, nomP] = aide.noms || ["", ""];
        const avecTout = aide.tout !== undefined;
        const x = placeDesNoms([nomG, nomP], 92, 124);
        const l = long(v.grand, aide.grand, x, ((avecTout ? 268 : 352) - x) * W / 320);
        const p = long(v.petit, aide.petit, x, borner(l * v.petit / v.grand, MINI, l - MINI));
        long(v.ecart, aide.ecart, x + p, l - p);
        if (avecTout) long(v.tout, aide.tout, x, l + p);
        // (L'écart : une flèche à deux pointes, du bout de la petite barre au
        // bout de la grande.)
        const [enHaut, enBas] = [couper(aide.grand, {x, w: l}), couper(aide.petit, {x, w: p})];
        formes.push(...nom(nomG, 33), ...(enHaut ? enHaut(6, 42, "bleu") : [R(x, 6, l, 42), T(x + l / 2, 34, morceau(aide.grand || "_", v.grand), {place: l - 6})]),
          ...nom(nomP, 75), ...(enBas ? enBas(48, 42, "orange") : [R(x, 48, p, 42, "orange")]), L(x + l, 50, x + l, 90, true), {d: [x + p + 1, 80, x + l - 1]});
        const cases = [...(enBas ? [] : [{x, w: p, m: morceau(aide.petit || "_", v.petit)}]), {x: x + p, w: l - p, m: aide.ecart === undefined ? null : morceau(aide.ecart, v.ecart), ecart: true}];
        rangee(cases, 48, 42, false);
        if (sorties(cases).length) h = 118;
        if (avecTout) formes.push(V(x + l + 6, 8, 88), T(x + l + 24, 55, morceau(aide.tout, v.tout), {place: 66, ancre: "start"}));
        lu = `Deux barres, ${nomG} en haut, ${nomP} dessous, plus courte${avecTout ? ", et le total des deux" : ""}.`;
        break;
      }
      case "fois": {
        const [nomG, nomP] = aide.noms;
        const avecTout = aide.tout !== undefined;
        const x = placeDesNoms([nomG, nomP], 92, 124);
        const l = ((avecTout ? 268 : 352) - x) * W / 320;
        const inconnu = aide.k === "?";
        const n = v.k;
        const w = Math.max(MINI, l / n);
        long(v.grand, aide.grand, x, l);
        long(v.petit, aide.petit, x, w);
        long(v.ecart, aide.ecart, x + w, l - w);
        const [yG, yP] = [30, 80];
        if (inconnu) formes.push(R(x, yG, l, 42), T(x + l / 2, yG + 28, morceau("?", v.k, {u: "", mesure: "", apres: `${NB}fois`})));
        else for (let i = 0; i < Math.ceil(n - 1e-9); i += 1) formes.push(R(x + i * w, yG, Math.min(w, l - i * w), 42));
        const haut = aide.grand !== undefined ? [x, l, aide.grand, v.grand] : aide.ecart !== undefined ? [x + w, l - w, aide.ecart, v.ecart] : null;
        if (haut) formes.push(A(haut[0] + 2, haut[0] + haut[1] - 2, 27, true), T(haut[0] + haut[1] / 2, 9, morceau(haut[2], haut[3]), {taille: 18}));
        formes.push(...nom(nomG, yG + 27), ...nom(nomP, yP + 27), R(x, yP, w, 42, "orange"));
        // (La grande barre connue et l'écart cherché : il manque ce bout à la
        // petite barre.)
        const manque = aide.grand !== undefined && aide.ecart !== undefined;
        if (manque) formes.push(R(x + w, yP, l - w, 42, "tirets"), T(x + w + (l - w) / 2, yP + 28, morceau(aide.ecart, v.ecart), {place: l - w - 6}));
        {
          const m = morceau(aide.petit || "_", v.petit);
          if (!manque && largeurDe(m.vu || m.t, 18) > w - 4 && !avecTout) formes.push(T(x + w + 8, yP + 28, m, {taille: 18, ancre: "start"}));
          else formes.push(T(x + w / 2, yP + 28, m, {place: w - 4, taille: 19}));
        }
        if (avecTout) formes.push(V(x + l + 6, 32, 120), T(x + l + 24, 83, morceau(aide.tout, v.tout), {place: 66, ancre: "start"}));
        h = 126;
        lu = `Une petite barre, ${nomP}. Au-dessus, ${inconnu ? "plusieurs" : ecrire(v.k)} fois la même barre, ${nomG}.`;
        break;
      }
      case "fleches": {
        const n = (aide.suite.length + 1) / 2;
        const w = {2: 104, 3: 82, 4: 64}[n];
        const ecart = (352 - n * w) / (n - 1);
        aide.suite.forEach((s, i) => {
          const x = 4 + Math.floor(i / 2) * (w + ecart);
          if (i % 2 === 0) { formes.push(R(x, 40, w, 42, s === "?" ? "orange" : s === "_" ? "blanc" : "bleu", {rond: true}), T(x + w / 2, 68, morceau(s, v.etats[i], {mesure: mesureDe(s) || commune}), {place: w - 8})); return; }
          const de = x + w + 4;
          const a = x + w + ecart - 4;
          const p = v.pas[i];
          const fois = "*/".includes(p.op);
          formes.push({f: [de, 61, a, 61]}, T((de + a) / 2, 30, changement(s, p, {mesure: fois ? "" : mesureDe(s.slice(1)) || commune}), {place: ecart + 34, taille: 19}));
        });
        h = 90;
        lu = "Ce qui se passe, dans l’ordre, une flèche par étape.";
        break;
      }
      case "droite": {
        const etats = v.etats.filter((_, i) => i % 2 === 0);
        // (Une nuit : minuit est marqué, et 30 h 15 s'écrit 6 h 15.)
        const nuit = ["h", "heure"].includes(version.unite) && Math.max(...etats) > 1440 && Math.min(...etats) < 1440;
        const rangs = [...new Set(etats.concat(etats.some(x => x < 0) && etats.some(x => x > 0) ? [0] : [], nuit ? [1440] : []))].sort((a, b) => a - b);
        // (En proportion, mais jamais deux graduations trop serrées.)
        const mini = Math.min(64, 288 / Math.max(1, rangs.length - 1));
        const ecarts = rangs.length > 1 ? largeurs(rangs.slice(1).map((x, i) => x - rangs[i]), 288, mini) : [];
        const place = new Map([[rangs[0], rangs.length > 1 ? 36 : 180]]);
        rangs.slice(1).forEach((x, i) => place.set(x, place.get(rangs[i]) + ecarts[i]));
        // (Les ponts qui se recouvrent s'étagent, le plus long en haut.)
        const ponts = aide.suite.map((s, i) => (i % 2 ? {s, i, de: place.get(v.etats[i - 1]), a: place.get(v.etats[i + 1])} : null)).filter(Boolean);
        // (`entier` : le grand pont, que la correction découpe en petits.)
        if (aide.entier) ponts.push({s: aide.entier, i: -1, de: place.get(v.etats[0]), a: place.get(v.etats[v.etats.length - 1]), pas: {op: "+", v: arrondi(v.etats[v.etats.length - 1] - v.etats[0])}});
        ponts.slice().sort((a, b) => Math.abs(a.a - a.de) - Math.abs(b.a - b.de)).forEach((p, k, tries) => {
          const [g, d] = [Math.min(p.de, p.a), Math.max(p.de, p.a)];
          const dessous = tries.slice(0, k).filter(q => Math.min(q.de, q.a) < d - 1 && Math.max(q.de, q.a) > g + 1).map(q => q.rang);
          p.rang = dessous.length ? Math.max(...dessous) + 1 : 0;
        });
        // (Deux nombres voisins ne se touchent pas.)
        const libre = Math.min(74, ...ecarts.map(e => e - 5));
        const axe = 66 + 36 * Math.max(...ponts.map(p => p.rang));
        formes.push({f: [6, axe, 354, axe]});
        rangs.forEach(x => {
          formes.push(L(place.get(x), axe - 7, place.get(x), axe + 7, true));
          const i = etats.indexOf(x);
          if (nuit && (i < 0 || x === 1440)) { formes.push(T(place.get(x), axe + 28, mots("minuit"), {taille: 16, place: libre})); return; }
          const s = i < 0 ? "0" : aide.suite.filter((_, j) => j % 2 === 0)[etats.findIndex((y, j) => y === x && CHERCHE.has(aide.suite[2 * j])) >= 0 ? etats.findIndex((y, j) => y === x && CHERCHE.has(aide.suite[2 * j])) : i];
          formes.push(T(place.get(x), axe + 28, morceau(s, nuit && x > 1440 ? x - 1440 : x), {taille: 18, place: libre}));
        });
        ponts.forEach(({s, i, de, a, rang}) => {
          const haut = axe - 40 - 36 * rang;
          formes.push({p: [de, a, axe - 9, haut]});
        });
        ponts.forEach(({s, i, de, a, rang, pas = v.pas[i]}) => {
          const haut = axe - 40 - 36 * rang;
          // (Le blanc derrière le nombre n'efface pas les pieds d'un pont voisin.)
          const large = Math.min(largeurDe(ecrire(pas.v), 18) / 2 + 20, Math.max(14, Math.abs(a - de) / 2 - 2));
          if (ponts.length > 2) formes.push({e: [(de + a) / 2 - large, haut - 24, 2 * large, 21]});
          formes.push(T((de + a) / 2, haut - 8, changement(s, pas), {taille: 18, place: ponts.length > 1 ? Math.abs(a - de) + 2 : 0}));
        });
        // (`noms` : qui est au premier point, qui est au dernier.)
        if (aide.noms) [etats[0], etats[etats.length - 1]].forEach((x, i) => formes.push(T(borner(place.get(x), 50, 310), axe + 50, mots(aide.noms[i]), {taille: 16, place: 2 * Math.min(borner(place.get(x), 50, 310), 360 - borner(place.get(x), 50, 310)) - 2})));
        h = axe + (aide.noms ? 58 : 36);
        lu = "Une droite graduée, et un pont par changement.";
        break;
      }
      case "parts": {
        // (Un nombre de parts trouvé au premier schéma : pas dessiné d'avance.)
        const inconnu = aide.k === "?" || (/A/.test(aide.k) && !(vue && (vue.fin || vue.connus.has(cleDe(v.k)))));
        const serre = !inconnu && v.k > 8;
        if (aide.boucle) {
          // Autour d'un étang, le tour se referme : autant d'arbres que
          // d'écarts. (Combien d'arbres ? On n'en dessine que trois.)
          const [cx, cy, rayon] = [180, 66, 48];
          const angle = i => 2 * Math.PI * i / v.k - Math.PI / 2;
          formes.push({c: [cx, cy, rayon], fond: "bleu"}, T(cx, cy + 7, morceau(aide.tout, v.tout), {place: 84}));
          for (let i = 0; i < (inconnu ? 3 : v.k); i += 1) formes.push({c: [cx + rayon * Math.cos(angle(i)), cy + rayon * Math.sin(angle(i)), 6], fond: "orange"});
          const milieu = angle(.5);
          formes.push(T(cx + (rayon + 12) * Math.cos(milieu), cy + (rayon + 12) * Math.sin(milieu) + 4, morceau(aide.part, v.part), {taille: 18, ancre: "start"}));
          if (inconnu) formes.push(T(cx - rayon - 14, cy + 7, mots("…")));
          formes.push(T(cx, cy + rayon + 30, inconnu ? morceau("?", v.k, {u: "", mesure: "", apres: `${NB}${aide.boucle}`}) : {t: `${ecrire(v.k)}${NB}${aide.boucle}`}, {taille: 18}));
          h = cy + rayon + 38;
          lu = `Un tour fermé, ${inconnu ? "des" : ecrire(v.k)} ${aide.boucle} à égale distance.`;
          break;
        }
        const plus = v.base !== undefined;
        const large = aide.reste === undefined || !v.reste ? 0 : Math.max(MINI, W * v.reste / v.tout);
        long(v.tout, aide.tout, X, W);
        // (Beaucoup de parts, ou on ne sait pas combien : les premières, « … »,
        // la dernière. Chacune garde sa vraie longueur.)
        const w = long(v.part, aide.part, X, Math.max(MINI, (W - large) / v.k));
        const coupee = (inconnu || serre) && v.k > 1;
        const [avant, apres] = !coupee ? [v.k, 0] : !Number.isInteger(v.k) || v.k < 3 ? [1, 0] : v.k < 4 ? [1, 1] : [2, 1];
        // (De petites parts élargies : le reste leur laisse la place, il n'en
        // recouvre aucune.)
        const reste = large && long(v.reste, aide.reste, X, Math.min(large, W - (coupee ? (avant + apres) * w + 30 : v.k * w)));
        const fin = X + W - reste;
        const parts = Array.from({length: Math.ceil(avant - 1e-9)}, (_, i) => X + i * w).concat(apres ? [fin - w] : []);
        const cases = plus ? [] : parts.filter((_, i) => !i || aide.part !== "_").map(x => ({x, w, m: morceau(aide.part, v.part)}));
        // (Trop étroites : l'unité s'enlève, puis une seule est dite, dehors.)
        if (sorties(cases).length) cases.forEach(c => { c.m = morceau(aide.part, v.part, {u: ""}); });
        if (sorties(cases).length) { cases.length = 1; cases[0].m = morceau(aide.part, v.part); }
        if (reste) cases.push({x: fin, w: reste, m: morceau(aide.reste, v.reste), halo: Boolean(aide.retire)});
        const y = sorties(cases).length ? 30 : 6;
        parts.forEach((x, i) => {
          formes.push(R(x, y, w, 44, "bleu"));
          if (plus) formes.push(T(x + w / 2, y + 19, {t: dire(v.base, commune, "")}, {place: w - 6, taille: 17}), T(x + w / 2, y + 38, i ? {t: "+ …"} : morceau("?", v.plus, {u: "", avant: "+ "}), {place: w - 6, taille: 17}));
        });
        if (coupee) {
          const [g, d] = [X + avant * w, fin - apres * w];
          formes.push(R(g, y, d - g, 44, "blanc"), T((g + d) / 2, y + 28, mots("…")));
        }
        if (reste) formes.push(R(fin, y, reste, 44, aide.retire ? "hache" : "orange"));
        rangee(cases, y, 44);
        // (`retire` : le reste enlevé, l'accolade ne prend plus que les parts.)
        const bout = aide.retire ? fin : X + W;
        formes.push(A(X + 2, bout - 2, y + 50), T(borner((X + bout) / 2, 46, 314), y + 88, morceau(aide.retire || aide.tout, aide.retire ? evalue(aide.retire, o) : v.tout)));
        if (inconnu || serre) formes.push(T(borner((X + fin) / 2, 60, 300), y + 114, morceau(String(aide.k), v.k, {u: "", mesure: "", apres: `${NB}parts`}), {taille: 18}));
        h = y + (inconnu || serre ? 122 : 96);
        lu = `${inconnu ? "Des parts égales" : v.k === 1 ? "Une part" : `${ecrire(v.k)} parts égales`}${aide.reste === undefined ? "" : ", et un reste"}. Dessous, le tout.`;
        break;
      }
      case "fraction": {
        const n = v.n;
        const w = W / n;
        const inconnu = aide.prises === "?";
        const pris = inconnu ? 0 : v.k;
        long(v.tout, aide.tout, X, W);
        if (!inconnu) { long(v.prise, aide.prise, X, pris * w); long(v.autre, aide.autre, X + pris * w, W - pris * w); }
        // (Le nombre dans une barre en haut, les parts juste dessous : le même
        // dessin que dans les étoiles « Fraction d'une quantité ».)
        for (let i = 0; i < n; i += 1) formes.push(R(X + i * w, 44, w, 42, i < pris ? "orange" : "bleu"));
        formes.push(R(X, 6, W, 38, "blanc"), T(X + W / 2, 32, aide.tout === undefined ? mots("le tout") : morceau(aide.tout, v.tout), {place: W - 8}));
        if (w > 34) formes.push(T(X + w / 2, 72, morceau(aide.une || "_", v.une, {u: ""}), {place: w - 4}));
        if (inconnu) formes.push(T(180, 112, morceau("?", v.k, {u: "", mesure: "", apres: `${NB}parts sur ${ecrire(n)}${aide.prise === undefined ? "" : `, ${dire(v.prise, commune, unite)}`}`})));
        else {
          const coupe = X + pris * w;
          if (aide.prise !== undefined) formes.push(A(X + 2, coupe - 2, 92), T(borner((X + coupe) / 2, 46, 314), 130, morceau(aide.prise, v.prise)));
          if (aide.autre !== undefined) formes.push(A(coupe + 2, X + W - 2, 92), T(borner((coupe + X + W) / 2, 46, 314), 130, morceau(aide.autre, v.autre)));
        }
        h = inconnu ? 120 : aide.prise === undefined && aide.autre === undefined ? 94 : 138;
        lu = `Une barre coupée en ${ecrire(n)} parts égales${inconnu ? "" : `, dont ${ecrire(pris)} en orange`}.`;
        break;
      }
      case "pourcent": {
        const w = long(v.prise, aide.prise, X, borner(W * v.k / 100, MINI, W - MINI));
        long(v.autre, aide.autre, X + w, W - w);
        long(v.tout, aide.tout, X, W);
        const m = morceau(aide.p, v.k, {u: "%", mesure: ""});
        // (Une petite partie : son pourcentage s'écrit dessous.)
        const dehors = largeurDe(m.vu || m.t, 12) > w - 2;
        const bas = dehors ? 24 : 0;
        formes.push(R(X, 44, w, 42, "orange"), R(X + w, 44, W - w, 42), A(X + 2, X + W - 2, 40, true),
          T(borner(X + W / 2, 60, 300), 20, aide.tout === undefined ? mots("100 %") : [mots(`100${NB}% : `), morceau(aide.tout, v.tout)]),
          dehors ? T(borner(X + w / 2, 24, 336), 104, m, {taille: 16}) : T(X + w / 2, 72, m, {place: w - 2}));
        // (Les deux étiquettes du bas ne se touchent pas.)
        const deux = aide.prise !== undefined && aide.autre !== undefined;
        const milieu = borner(X + w / 2, 40, 320);
        // (La correction : l'autre partie, une fois trouvée.)
        const trouvee = vue && aide.prise === undefined && aide.autre !== undefined && v.prise !== v.k && vue.connus.has(cleDe(v.prise));
        if (trouvee && borner(X + w + (W - w) / 2, 46, 320) - milieu > 70) formes.push(A(X + 2, X + w - 2, 92 + bas), T(milieu, 130 + bas, {t: dire(v.prise, commune, ""), vert: true}));
        if (aide.prise !== undefined) formes.push(A(X + 2, X + w - 2, 92 + bas), T(milieu, 130 + bas, morceau(aide.prise, v.prise)));
        if (aide.autre !== undefined) formes.push(A(X + w + 2, X + W - 2, 92 + bas), T(borner(X + w + (W - w) / 2, deux ? milieu + 80 : 46, 320), 130 + bas, morceau(aide.autre, v.autre)));
        h = (aide.prise === undefined && aide.autre === undefined ? 94 : 138) + bas;
        lu = "Une barre pour 100 %, la partie en orange.";
        break;
      }
      case "tableau": {
        const n = v.colonnes.length;
        // (Une ligne porte son unité dans son nom : « masse (kg) ».)
        const valeur = (i, j) => morceau(aide.colonnes[i][j], v.colonnes[i][j], {u: "", mesure: mesureDe(aide.colonnes.map(c => c[j]).join(" ")) || (aide.colonnes.some(c => c[j] === "?") ? deLaReponse : "")});
        const x0 = placeDesNoms(aide.noms, 96, 132);
        // (La correction : une flèche en haut, la même en bas, « × 3 ».)
        const D = aide.fleches ? 42 : 0;
        const fleches = (places, bas) => (aide.fleches || []).forEach(({de, a, dit}) => {
          const [g, d] = [places[de], places[a]];
          const s = d > g ? 1 : -1;
          formes.push({p: [g + 4 * s, d - 4 * s, D + 2, D - 14]}, T((g + d) / 2, D - 21, mots(dit), {taille: 17}), {p: [g + 4 * s, d - 4 * s, bas, bas + 16]}, T((g + d) / 2, bas + 35, mots(dit), {taille: 17}));
        });
        if (version.double && !aide.somme) {
          // La double droite graduée (CM1, CM2) : une graduation par colonne,
          // rangées de la plus petite à la plus grande.
          const ordre = v.colonnes.map((c, i) => [c[0], i]).sort((a, b) => a[0] - b[0]);
          const largeDe = i => Math.max(...[0, 1].map(j => { const m = valeur(i, j); return largeurDe(m.vu || m.t, 15); }));
          // (À l'échelle ; deux graduations ne se rapprochent que jusqu'à ce
          // que leurs nombres se touchent.)
          const mini = Math.max(...ordre.map(([, i], k) => (largeDe(i) + (k ? largeDe(ordre[k - 1][1]) : 10)) / 2 + 8));
          const ecarts = largeurs(ordre.map(([x], k) => x - (k ? ordre[k - 1][0] : 0)), 318 - x0, Math.min(mini, (318 - x0) / n));
          let x = x0 + 8;
          formes.push({f: [x0, 40 + D, 356, 40 + D]}, {f: [x0, 76 + D, 356, 76 + D]}, ...nom(aide.noms[0], 45 + D, x0 - 8), ...nom(aide.noms[1], 81 + D, x0 - 10), L(x, 33 + D, x, 83 + D, true), T(x, 24 + D, mots("0"), {taille: 17}), T(x, 104 + D, mots("0"), {taille: 17}));
          const places = [];
          ordre.forEach(([, i], k) => {
            x += ecarts[k];
            places[i] = x;
            long(ordre[k][0], aide.colonnes[i][0], x0 + 8, x - x0 - 8);
            formes.push(L(x, 33 + D, x, 83 + D, true), T(x, 24 + D, valeur(i, 0), {taille: mini > (318 - x0) / n ? 15 : 17, place: 66}), T(x, 104 + D, valeur(i, 1), {taille: mini > (318 - x0) / n ? 15 : 17, place: 66}));
          });
          fleches(places, 112 + D);
          h = 112 + 2 * D;
          lu = `Deux droites graduées ensemble : ${aide.noms.join(" et ")}.`;
          break;
        }
        // (Un calcul écrit dans une case, « 15 h 05 − 13 h 20 », l'élargit.)
        const ecrit = Math.max(0, ...aide.colonnes.flat().map(c => (aCalculer(String(c)) ? largeurDe(calculEcrit(c, mesureDe(c) || commune), 13) + 12 : 0)));
        const w = Math.min(Math.max(86, ecrit), (356 - x0) / n);
        aide.noms.forEach((t, j) => {
          formes.push(...nom(t, 34 + D + j * 42, x0 - 10));
          v.colonnes.forEach((_, i) => formes.push(R(x0 + i * w, 6 + D + j * 42, w, 42, aide.colonnes[i][j] === "?" ? "blanc" : j ? "orange" : "bleu"), T(x0 + i * w + w / 2, 34 + D + j * 42, valeur(i, j), {place: w - 8})));
        });
        fleches(v.colonnes.map((_, i) => x0 + i * w + w / 2), 92 + D);
        h = 96 + 2 * D;
        lu = `Un tableau : ${aide.noms.join(" et ")}.`;
        break;
      }
      case "grille": {
        const inconnu = CHERCHE.has(aide.lignes) || CHERCHE.has(aide.colonnes);
        const [li, co] = [v.lignes, v.colonnes];
        const petit = !inconnu && li <= 8 && co <= 15 && Number.isInteger(li) && Number.isInteger(co);
        const c = petit ? Math.min(20, 220 / co, 84 / li) : 0;
        // (Un grand rectangle garde le rapport de ses côtés ; deux
        // rectangles de même contenu, la même échelle, voir schemasDe.)
        const geo = /^(cm|m|km|cm²|m²|km²)$/.test(version.unite || "");
        const [cx, cy] = aide.echelle || (geo ? [Math.min(200 / co, 84 / li), Math.min(200 / co, 84 / li)] : [190 / co, 78 / li]);
        const [w, hh] = petit && !aide.echelle ? [c * co, c * li] : [Math.max(76, cx * co), Math.max(36, cy * li)];

        const x = 200 - w / 2;
        const u = {cm: "cm", m: "m", km: "km", "cm²": "cm", "m²": "m", "km²": "km"}[version.unite] || "";
        const cote = u && /[²]/.test(version.unite || "") ? {u} : u && !inconnu ? {u} : {u: inconnu ? u : ""};
        formes.push(R(x, 28, w, hh));
        if (petit) {
          for (let i = 1; i < co; i += 1) formes.push(L(x + i * w / co, 28, x + i * w / co, 28 + hh));
          for (let i = 1; i < li; i += 1) formes.push(L(x, 28 + i * hh / li, x + w, 28 + i * hh / li));
        }
        const total = morceau(aide.total, v.total, {u: /[²]/.test(version.unite || "") ? version.unite : ""});
        formes.push(T(200, 18, morceau(aide.colonnes, co, cote), {taille: 19}), T(x - 8, 28 + hh / 2 + 7, morceau(aide.lignes, li, cote), {taille: 19, ancre: "end"}));
        formes.push(petit ? T(200, 28 + hh + 26, total) : T(200, 28 + hh / 2 + 8, total));
        h = 28 + hh + (petit ? 34 : 8);
        lu = `Un rectangle : ${ecrire(petit ? li : 0) === "0" ? "deux côtés et ce qu’il contient" : `${ecrire(li)} lignes de ${ecrire(co)}`}.`;
        break;
      }
      case "arbre": {
        // Un choix ouvert à chaque étage, les autres fermés : le dessin tient
        // au téléphone, le nombre de branches se compte à chaque étage.
        const n = v.branches.length;
        const etage = 34;
        let [x1, x2] = [20, 340];
        let source = 180;
        v.branches.forEach((b, k) => {
          const y = 8 + k * (etage + 8);
          const montre = Math.min(b, 6);
          const pas = (x2 - x1) / montre;
          for (let i = 0; i < montre; i += 1) formes.push(L(source, y, x1 + pas * (i + .5), y + etage - 8), R(x1 + pas * (i + .5) - 7, y + etage - 8, 14, 12, i === 0 ? "orange" : "bleu", {rond: true}));
          source = x1 + pas / 2;
          const large = Math.max(150, pas);
          x1 = Math.max(4, source - large / 2);
          x2 = x1 + large;
        });
        const y = 8 + n * (etage + 8) + 18;
        const ligne = v.branches.flatMap((b, i) => [i ? {t: " × "} : null, morceau(aide.branches[i], b, {u: "", mesure: ""})]).filter(Boolean).concat([{t: " = "}, morceau(aide.total, v.total, {u: "", mesure: ""})]);
        formes.push({t: [180, y], m: ligne, taille: 20});
        h = y + 10;
        lu = `Un arbre : à chaque étage, un choix parmi ${v.branches.map(ecrire).join(", puis ")}.`;
        break;
      }
      case "paquets": {
        if (aide.parts !== undefined) {
          const k = v.parts;
          const reste = v.reste ? long(v.reste, aide.reste, X, Math.max(MINI, W * v.reste / v.tout)) : 0;
          const w = long(v.part, aide.part, X, Math.max(MINI, (W - reste) / k));
          long(v.tout, aide.tout, X, W);
          const fin = X + W - reste;
          const parts = k > 8 ? [X, X + w, fin - w] : Array.from({length: k}, (_, i) => X + i * w);
          const cases = [];
          if (aide.part !== undefined) cases.push({x: X, w, m: morceau(aide.part, v.part, {u: ""})});
          if (reste) cases.push({x: fin, w: reste, m: aide.reste === undefined ? mots("reste") : morceau(aide.reste, v.reste, {u: ""})});
          const y = sorties(cases).length ? 30 : 6;
          parts.forEach(x => formes.push(R(x, y, w, 44)));
          if (k > 8) formes.push(R(X + 2 * w, y, fin - X - 3 * w, 44, "blanc"), T((X + fin + w) / 2, y + 28, mots("…")));
          if (reste) formes.push(R(fin, y, reste, 44, "orange"));
          rangee(cases, y, 44);
          formes.push(A(X + 2, X + W - 2, y + 50), T(X + W / 2, y + 88, morceau(aide.tout, v.tout, {u: ""})), T(borner((X + fin) / 2, 80, 280), y + 114, mots(`${ecrire(k)}${NB}parts égales`), {taille: 17}));
          h = y + 122;
          lu = `${ecrire(k)} parts égales et un reste.`;
          break;
        }
        const n = v.pleins;
        const serre = n > 5 || CHERCHE.has(aide.pleins) || CHERCHE.has(aide.paquets);
        const montre = serre ? 4 : n;
        // (Le dernier paquet a la même taille que les autres : rempli d'un
        // côté, vide de l'autre.)
        const w = long(v.de, aide.de, X, W / (montre + 1));
        const dernier = X + montre * w;
        const plein = long(v.reste, aide.reste, dernier, v.reste ? borner(w * v.reste / v.de, MINI, w - MINI) : 0);
        const cases = [];
        for (let i = 0; i < montre; i += 1) {
          const points = serre && i === 2;
          cases.push({x: X + i * w, w, m: points ? mots("…") : morceau("n", v.de, {u: ""}), fond: points ? "blanc" : "bleu"});
        }
        if (v.reste) {
          cases.push({x: dernier, w: plein, m: aide.reste === undefined ? null : morceau(aide.reste, v.reste, {u: ""}), fond: "orange"},
            {x: dernier + plein, w: long(v.manque, aide.manque, dernier + plein, w - plein), m: aide.manque === undefined ? null : morceau(aide.manque, v.manque, {u: ""}), fond: "tirets"});
        }
        const y = sorties(cases).length ? 30 : 6;
        cases.forEach(c => formes.push(R(c.x, y, c.w, 44, c.fond)));
        rangee(cases, y, 44);
        formes.push(A(X + 2, dernier + plein - 2, y + 50), T((X + dernier + plein) / 2, y + 88, morceau(aide.tout, v.tout, {u: ""})));
        const compte = aide.pleins !== undefined ? morceau(aide.pleins, v.pleins, {u: "", apres: `${NB}pleins`}) : aide.paquets !== undefined ? morceau(aide.paquets, v.paquets, {u: "", apres: `${NB}en tout`}) : null;
        if (compte) formes.push(T(180, y + 114, compte, {taille: 18}));
        h = y + (compte ? 122 : 96);
        lu = `Des paquets de ${ecrire(v.de)}, le dernier n’est pas plein.`;
        break;
      }
      case "barres": {
        const noms = aide.barres.map(b => b.nom);
        const x0 = placeDesNoms(noms, Math.min(90, Math.max(30, ...noms.map(t => largeurDe(t, NOM) + 10))), 120);
        // À droite : ce que vaut une barre entière (« = 25 km », « ? »),
        // puis l'accolade et le total.
        const valeurs = v.barres.map((b, i) => {
          const vaut = aide.cherche === b.nom ? "?" : b.brut.vaut;
          return vaut === undefined || b.brut.muet ? null : morceau(vaut, v.longueurs[i], {avant: "= "});
        });
        const aCote = m => (m ? Math.min(70, largeurDe(m.vu || m.t, 18) + 10) : 0);
        const bord = 356 - (aide.tout !== undefined ? 84 : 0);
        // Une même échelle pour toutes : la part, ce qui s'ajoute, ce qui
        // s'enlève. (Un bout trop petit s'élargit juste assez pour se lire.)
        const BOUT = 5 + Math.max(17, ...v.barres.flatMap(b => [b.parts ? [b.plus, b.brut.plus] : 0, [b.moins, b.brut.moins]]).filter(z => z && z[0]).map(([x, ecrit]) => largeurDe(`+ ${aCalculer(String(ecrit)) ? calculEcrit(ecrit, commune) : dire(x, commune, "")}`, 14)));
        const valeurDe = b => b.parts * v.part + b.plus;
        const echelle = Math.min(...v.barres.map((b, i) => (bord - x0 - aCote(valeurs[i]) - (b.plus && b.parts ? BOUT : 0)) / valeurDe(b)), 110 / v.part);
        // (Une part cherchée garde la place de son « ? ».)
        // (Beaucoup de parts : elles rétrécissent, le total reste à l'écran.)
        const tient = Math.min(...v.barres.map((b, i) => (b.parts ? (bord - x0 - aCote(valeurs[i]) - (b.plus ? BOUT : 0)) / b.parts : Infinity)));
        const w = long(v.part, aide.part, x0, Math.max(CHERCHE.has(aide.part) ? Math.min(28, tient) : MINI, v.part * echelle));
        const plus = Math.min(echelle, ...v.barres.map((b, i) => (b.plus > v.part ? (bord - x0 - aCote(valeurs[i]) - b.parts * w) / b.plus : Infinity)));
        const taille = x => (x < v.part ? Math.min(w, Math.max(BOUT, x * echelle)) : Math.max(w, x * plus));
        const bout = (x, source) => long(x, source, x0, taille(x));
        // (Ce qui s'enlève peut dépasser une part : « 3 parts, 8 de moins ».)
        const ote = b => Math.min(b.parts * w - 6, taille(b.moins));
        const H = aide.barres.length > 2 ? 34 : 40;
        const longueurs = v.barres.map(b => b.parts * w + (b.plus ? bout(b.plus, b.brut.plus) : 0));
        const longueur = Math.max(...longueurs);
        // (La part écrite une seule fois quand elle est cherchée, et pas à
        // côté d'une barre qui dit déjà ce qu'elle vaut.)
        const dite = v.barres.findIndex((z, i) => z.parts && !(valeurs[i] && z.parts === 1 && !z.plus && !z.moins));
        v.barres.forEach((b, i) => {
          const y = 6 + i * (H + 6);
          const s = b.brut;
          formes.push(...nom(b.nom, y + H / 2 + 6, x0 - 8));
          for (let k = 0; k < b.parts; k += 1) {
            formes.push(R(x0 + k * w, y, w, H));
            const place = Math.min(w, b.parts * w - (b.moins ? ote(b) : 0) - k * w) - 4;
            const parti = k < (b.brut.ote || 0);
            if (parti) formes.push(R(x0 + k * w, y, w, H, "hache"));
            const m = morceau(aide.part, v.part, {u: w > 60 && aide.part[0] !== "!" && !lettre ? unite : ""});
            // (Une part presque toute enlevée : son nombre n'y tient pas.)
            const tientLa = place > w - 5 || largeurDe(m.vu || m.t, 12) <= place + 2;
            if (aide.part !== undefined && tientLa && place > (CHERCHE.has(aide.part) ? 7 : 16)) formes.push(T(x0 + k * w + (place + 4) / 2, y + H / 2 + 7, m, {place, taille: 18, ...(parti ? {halo: true} : {})}));
          }
          const x = x0 + b.parts * w;
          if (b.plus) {
            const l = aide.egales ? longueur - b.parts * w : longueurs[i] - b.parts * w;
            // (`otePlus` : ce qu'on en retire, hachuré ; `reste`, ce qui reste.)
            const parti = s.otePlus ? (s.reste ? borner(l * evalue(s.otePlus, o) / b.plus, 26, l - 30) : l) : 0;
            if (parti < l) formes.push(R(x, y, l - parti, H, "orange"), T(x + (l - parti) / 2, y + H / 2 + 7, morceau(s.reste || s.plus, s.reste ? evalue(s.reste, o) : b.plus, {u: b.parts ? "" : unite, avant: b.parts && !s.reste ? "+ " : ""}), {place: l - parti - 4, taille: 18}));
            if (parti) formes.push(R(x + l - parti, y, parti, H, "hache"), T(x + l - parti / 2, y + H / 2 + 7, mots(dire(evalue(s.otePlus, o), commune, "")), {place: parti - 4, taille: 18, halo: true}));
          }
          if (b.moins) {
            const l = long(b.moins, s.moins, x - ote(b), ote(b));
            formes.push(R(x - l, y, l, H, "tirets"), T(x - l / 2, y + H / 2 + 7, morceau(s.moins, b.moins, {u: "", avant: "− "}), {place: l - 3, taille: 17}));
          }
          if (valeurs[i]) formes.push(T(x0 + longueurs[i] + 6, y + H / 2 + 7, valeurs[i], {taille: 18, ancre: "start", place: 66}));
        });
        const debord = Math.max(...longueurs.map((l, i) => l + aCote(valeurs[i])));
        const bas = 6 + aide.barres.length * (H + 6) - 6;
        if (aide.tout !== undefined) formes.push(V(x0 + debord + 4, 8, bas - 2), T(x0 + debord + 22, (8 + bas) / 2 + 7, morceau(aide.tout, v.tout), {place: 64, ancre: "start"}));
        h = bas + 8;
        lu = `Des barres faites avec la même part : ${aide.barres.map(b => b.nom).join(", ")}.`;
        break;
      }
      case "regroupe": {
        // (Ce qui manque à une barre, « 6 de moins » : on le rajoute au total,
        // et toutes les parts deviennent pareilles. Cette barre se met au bout.)
        const barres = v.barres.filter(b => !b.moins).concat(v.barres.filter(b => b.moins));
        const bouts = barres.flatMap((b, i) => [
          ...Array.from({length: b.parts}, () => ({i, valeur: v.part, fond: "bleu", m: morceau(aide.part, v.part, {u: ""})})),
          ...(b.plus ? [{i, valeur: b.plus, fond: "orange", m: morceau(b.brut.plus, b.plus, {u: ""})}] : [])]);
        const manque = barres.filter(b => b.moins);
        const w = largeurs(bouts.map(b => b.valeur), W, Math.min(26, W / bouts.length));
        let x = X;
        bouts.forEach((b, k) => { b.x = x; b.w = w[k]; x += w[k]; });
        const echelle = W / bouts.reduce((s, b) => s + b.valeur, 0);
        const ajout = manque.map(b => ({m: morceau(b.brut.moins, b.moins, {u: "", avant: "+ "}), w: Math.max(MINI, b.moins * echelle), x: 0}));
        let fin = X + W;
        ajout.slice().reverse().forEach(a => { a.x = fin - a.w; fin = a.x; });
        const y = sorties(ajout).length ? 30 : 6;
        formes.push(R(X, y, fin - X, 36, "blanc"), T((X + fin) / 2, y + 25, morceau(aide.tout, v.tout), {place: fin - X - 8}));
        ajout.forEach(a => formes.push(R(a.x, y, a.w, 36, "tirets")));
        rangee(ajout, y, 36, true, 18);
        const bas = y + 36;
        bouts.forEach(b => formes.push(R(b.x, bas, b.w, 42, b.fond)));
        ajout.forEach(a => formes.push(R(a.x, bas, a.w, 42, "tirets")));
        // (Ce qui dépasse une part ne se lit que sur les parts encore entières.)
        const visibles = bouts.map(b => ({x: b.x, w: Math.min(b.x + b.w, Math.max(b.x, fin)) - b.x, m: b.m, fond: b.fond})).filter(b => b.w > 22);
        const dehors = sorties(visibles.filter(b => b.fond === "orange"));
        visibles.filter(b => !dehors.includes(b)).forEach(b => formes.push(T(b.x + b.w / 2, bas + 28, b.m, {place: b.w - 4, taille: 19})));
        // Dessous, à qui sont ces parts. (Un bout trop étroit : son nombre
        // s'écrit avec le nom.)
        let suivant = X;
        const noms = barres.map((b, i) => {
          const siens = bouts.filter(z => z.i === i);
          const d = siens[siens.length - 1];
          const a = Math.min(d.x + d.w, b.moins ? ajout[manque.indexOf(b)].x : Infinity);
          const c = {de: suivant, a, nom: b.nom, cherche: aide.cherche === b.nom};
          suivant = d.x + d.w;
          return c;
        });
        noms.forEach(c => {
          if (c.a - c.de > 8) formes.push(A(c.de + 2, c.a - 2, bas + 46));
          c.x = borner((c.de + c.a) / 2, 30, 330);
          c.lignes = lignesDuNom(c.nom, c.a - c.de - 4);
          c.w = Math.max(...c.lignes.map(t => largeurDe(t, NOM)));
        });
        // (Deux noms qui se toucheraient : un sur deux descend d'une ligne.)
        const serres = noms.some((c, i) => i && c.x - noms[i - 1].x < (c.w + noms[i - 1].w) / 2 + 8);
        noms.forEach((c, i) => { c.y = bas + 76 + (serres && i % 2 ? 18 * Math.max(...noms.map(z => z.lignes.length)) : 0); });
        const fond = Math.max(...noms.map(c => c.y + 18 * (c.lignes.length - 1)));
        noms.forEach((c, i) => {
          c.lignes.forEach((t, k) => formes.push(T(c.x, c.y + 18 * k, mots(t), {place: 2 * Math.min(c.x, 360 - c.x) - 2, taille: NOM})));
          if (c.cherche) formes.push(T(c.x, fond + 22, morceau("?", v.longueurs[v.barres.indexOf(barres[i])]), {taille: 19}));
        });
        dehors.forEach(b => formes.push(T(b.x + b.w / 2, bas + 27, b.m, {place: b.w + 6, taille: 13})));
        h = fond + 6 + (aide.cherche ? 22 : 0);
        lu = `Le total en haut. Dessous, ${bouts.length} morceaux bout à bout${manque.length ? ", après avoir ajouté ce qui manque" : ""}.`;
        break;
      }
      case "egalite": {
        // Deux offres, deux bassins : 𝑥 fois le même pas, et ce qu'il y a au
        // début ; les deux barres finissent pareil. (`otePas`, `oteDebut` : ce
        // qu'on retire des deux côtés, hachuré.)
        const x0 = placeDesNoms(aide.noms, 60, 110);
        const total = Math.max(...v.pas.map((p, i) => p * v.k + Math.max(0, v.debuts[i])));
        const u = (350 - x0) / total;
        const fois = p => (vue && (vue.fin || vue.connus.has(cleDe(v.k))) ? [{t: `${ecrire(v.k)} × ${ecrire(p)}`, vert: true}] : [morceau("?", v.k, {u: "", mesure: ""}), {t: ` × ${ecrire(p)}`}]);
        // (La plus petite allure laisse voir la différence : ce qu'on retire a
        // la même longueur des deux côtés.)
        const larges = v.debuts.map(d => (d ? borner(Math.abs(d) * u, 46, 350 - x0 - 96) : 0));
        const lent = v.pas[0] <= v.pas[1] ? 0 : 1;
        const avance = i => (v.debuts[i] > 0 ? larges[i] : 0);
        if (v.debuts[lent] > 0 && v.debuts[1 - lent] > 0) larges[1 - lent] = Math.min(larges[1 - lent], 350 - x0 - 96 - 60);
        if (v.debuts[lent] > 0) larges[lent] = borner(larges[lent], Math.min(avance(1 - lent) + 60, 350 - x0 - 96), 350 - x0 - 96);
        const commun = 350 - x0 - avance(lent);
        aide.noms.forEach((t, i) => {
          const y = 6 + i * 48;
          formes.push(...nom(t, y + 27, x0 - 8));
          const [p, d] = [v.pas[i], v.debuts[i]];
          const otes = [aide.otePas ? evalue(aide.otePas, o) : 0, aide.oteDebut ? evalue(aide.oteDebut, o) : 0];
          const large = larges[i];
          const pas = 350 - x0 - (d > 0 ? large : 0);
          const dessous = p === otes[0] ? 0 : p - otes[0];
          const parti = otes[0] ? Math.min(pas, commun) : 0;
          if (parti) formes.push(R(x0, y, parti, 42, "hache"), T(x0 + parti / 2, y + 28, fois(otes[0]), {place: parti - 6, taille: 19, halo: true}));
          if (parti < pas) formes.push(R(x0 + parti, y, pas - parti, 42), T(x0 + parti + (pas - parti - (d < 0 ? large : 0)) / 2, y + 28, fois(dessous || p), {place: pas - parti - (d < 0 ? large : 0) - 6, taille: 19}));
          if (d < 0) formes.push(R(350 - large, y, large, 42, "tirets"), T(350 - large / 2, y + 28, morceau(String(aide.debuts[i]).slice(1), -d, {u: "", avant: "− "}), {place: large - 4, taille: 18}));
          if (d > 0) {
            const reste = d - otes[1];
            const m = otes[1] ? (reste ? avance(1 - i) : large) : 0;
            const g = 350 - large;
            if (reste) formes.push(R(g, y, large - m, 42, "orange"), T(g + (large - m) / 2, y + 28, otes[1] ? {t: ecrire(reste), vert: true} : morceau(aide.debuts[i], d, {u: ""}), {place: large - m - 4, taille: 18}));
            if (m) formes.push(R(350 - m, y, m, 42, "hache"), T(350 - m / 2, y + 28, mots(ecrire(otes[1])), {place: m - 4, taille: 18, halo: true}));
          }
        });
        h = 102;
        lu = `Deux barres de même longueur : ${aide.noms.join(" et ")}.`;
        break;
      }
      case "rangees": {
        // (La correction d'un partage, comme dans les Enquêtes de Splat : les
        // parts rangées, ce qu'on retire hachuré en haut et en bas. Le nombre
        // trouvé s'écrit en haut ; en bas, l'inconnue reste.)
        const n = aide.parts;
        const w = largeurs([...Array(n).fill(v.part), ...aide.ote], W, MINI);
        const places = w.map((_, i) => X + w.slice(0, i).reduce((a, b) => a + b, 0));
        const fin = X + w.slice(0, n).reduce((a, b) => a + b, 0);
        const otes = aide.ote.map((x, i) => ({x: places[n + i], w: w[n + i], m: mots(dire(x, commune, "")), halo: true}));
        const y = sorties(otes).length ? 30 : 6;
        if (aide.partage) for (let i = 0; i < n; i += 1) formes.push(R(places[i], y, w[i], 38, "blanc"), T(places[i] + w[i] / 2, y + 26, {t: dire(v.part, commune, ""), vert: true}, {place: w[i] - 4, taille: 19}));
        else formes.push(R(X, y, fin - X, 38, "blanc"), T((X + fin) / 2, y + 26, {t: dire(aide.haut, commune, unite), vert: true}, {place: fin - X - 8}));
        for (let i = 0; i < n; i += 1) formes.push(R(places[i], y + 38, w[i], 42), T(places[i] + w[i] / 2, y + 66, morceau("?", v.part, {u: ""}), {place: w[i] - 4, taille: 19}));
        otes.forEach(c => formes.push(R(c.x, y, c.w, 38, "hache"), R(c.x, y + 38, c.w, 42, "hache")));
        rangee(otes, y, 38, true, 18);
        otes.filter(c => largeDe(c.m, 14) <= c.w - 5).forEach(c => formes.push(T(c.x + c.w / 2, y + 66, c.m, {place: c.w - 5, taille: 18, halo: true})));
        formes.push(A(X + 2, fin - 2, y + 86), T((X + fin) / 2, y + 124, [mots(`${n} × `), morceau("?", v.part, {u: ""})], {taille: 19}));
        h = y + 132;
        lu = `${n} parts pareilles${aide.ote.length ? ", et ce qui est retiré, hachuré" : ""}.`;
        break;
      }
      case "dit": {
        // Une question qui met sur la voie, sur une à trois lignes.
        const lignes = [];
        aide.texte.split(" ").forEach(m => {
          const fin = lignes.length - 1;
          if (fin >= 0 && largeurDe(`${lignes[fin]} ${m}`, 18) < 330) lignes[fin] += ` ${m}`; else lignes.push(m);
        });
        formes.push(R(4, 4, 352, 20 + lignes.length * 26, "bleu", {rond: true}), ...lignes.map((t, i) => T(180, 32 + i * 26, mots(t.replace(/ (?=[?!:;])/g, NB)), {taille: 18, place: 340})));
        h = 30 + lignes.length * 26;
        lu = aide.texte;
        break;
      }
      default:
        throw new Error(`aide inconnue : ${aide.t}`);
    }
    // (Ce que veut dire la lettre, à chaque fois : la première aussi.)
    // (Deux schémas qui la portent : une seule ligne, sous le second.)
    if (nommee && !sansLegende) { formes.push(T(180, h + 15, [{t: lettre, bleu: true}, mots(`${NB}: ${vue && vue.dit ? vue.dit : nommee}`)], {taille: 19, place: 352})); h += 22; }
    return {schema: figer({w: 360, h, formes, lu, nom: "Schéma", serres, longs: longs.filter(z => z.v !== undefined && Number.isFinite(z.v)), choix: Boolean(version.ouiNon || deLaReponse || version.unite === "fraction")}), nommee, valeur: trouve(aide, v)};
  }
  // ------------------------------------------------- la correction déroulée
  // Il s'est trompé : les étapes une par une, avec les nombres de son problème
  // (Gwenaël, 24/12/2026). D'abord l'énoncé, tel que l'aide le dessine ; puis
  // un calcul à la fois, écrit en vert ; à la fin la réponse, et « Je
  // vérifie » quand on peut refaire le total. Les partages suivent les
  // Enquêtes de Splat : je compare, je regroupe, je retire, je partage.
  // Rend [{schemas, phrase}], ou null : une seule étape, le schéma rempli.
  const joindre = liste => (liste.length > 1 ? `${liste.slice(0, -1).join(", ")} et ${liste[liste.length - 1]}` : liste[0]);
  const parenthese = t => (/^−/.test(t) ? `(${t})` : t);
  // (`court` : ces deux étapes-là aussi, l'énoncé puis la réponse, pour « On
  // fait ensemble ».)
  function filmDe(version, nombres, pret, court = false) {
    if (version.raison) return null;
    const {resultat: r, oui} = pret;
    const mesures = mesuresDe(version);
    const lue = reponseLue(version, r);
    const suite = version.ouiNon ? suiteOuiNon(version, nombres, r, oui) : "";
    const nb = v => (version.unite === "€" ? prixEcrit(v) : ecrire(v));
    const connus = new Set();
    // (Un nombre retrouvé une deuxième fois redevient le dernier trouvé.)
    const savoir = cle => { if (cle !== attendu) connus.delete(cle); connus.add(cle); };
    const etapes = [];
    // (Le second schéma attend le nombre trouvé au premier : un « 20 »
    // trouvé avant n'est pas encore le sien.)
    let attendu = null;
    const vueDe = (plus = {}) => {
      const tous = [...connus];
      return Object.assign({connus: new Set(connus), apres: new Set(attendu === null ? tous : tous.includes(attendu) ? tous.slice(tous.indexOf(attendu)) : []), fin: false}, plus);
    };
    const poser = (aides, phrase, plus, extra = nombres) => etapes.push({aides, vue: vueDe(plus), nombres: extra, phrase});
    // Les petits calculs de l'énoncé qu'un schéma écrit sans les faire.
    const calculs = ecrits => {
      const lignes = [];
      ecrits.filter(x => typeof x === "string" && /[a-zA-Z\d)][-+*/][a-zA-Z\d(]/.test(x) && !/A/.test(x)).forEach(x => etapesDe(Object.assign({}, version, {calcul: x, ouiNon: ""}), nombres, true).lignes.forEach(l => { if (!lignes.some(z => z.texte === l.texte)) lignes.push(l); }));
      return lignes;
    };
    const dabord = lignes => `D’abord : ${lignes.map(l => l.texte).join(", puis ")}.`;
    const lit = v => `!${arrondi(v)}`;
    // (Un petit calcul fait : son résultat, en vert. Un nombre donné reste.)
    const net1 = (ecrit, valeur) => (/[a-zA-Z\d)][-+*/][a-zA-Z\d(]/.test(ecrit) ? lit(valeur) : ecrit);
    const netsDe = (barres, v) => barres.map((b, i) => Object.assign({}, b, b.plus ? {plus: net1(b.plus, v.barres[i].plus)} : {}, b.moins ? {moins: net1(b.moins, v.barres[i].moins)} : {}));
    const majuscule = t => `${t.charAt(0).toUpperCase()}${t.slice(1)}`;
    const aides = [].concat(version.aide);
    const fin = () => {
      if (etapes.length < 2) return null;
      const dessins = etapes.map(e => schemasSimples(version, e.nombres, e.aides, e.vue));
      const haut = Math.max(...dessins.map(d => d.reduce((n, z) => n + z.h, 0)));
      // (Une seule hauteur : d'une étape à l'autre, rien ne saute.)
      return figer(dessins.map((d, i) => ({phrase: etapes[i].phrase, schemas: d.map((z, k) => Object.assign({}, z, k === d.length - 1 ? {h: z.h + haut - d.reduce((n, x) => n + x.h, 0)} : {}))})));
    };

    const [une] = aides;
    const premier = aides.length > 1 ? trouve(une, resoudre(une, nombres)) : undefined;
    // Les lignes du calcul, l'une après l'autre : chaque nombre trouvé s'écrit
    // à sa place dans les schémas.
    const parLignes = (dessins, {depuis = 0, enonce = true} = {}) => {
      const bouts = correctionDe(version, nombres, r, oui).replace(/\.$/, "").split(", puis ");
      // (Un pourcentage s'écrit autrement qu'il se calcule : 6/20 = 30/100.)
      const calculees = etapesDe(version, nombres).lignes;
      const lignes = version.unite !== "%" ? calculees : bouts.map(texte => calculees.find(l => l.texte === texte || l.texte === `${texte.charAt(0).toLowerCase()}${texte.slice(1)}`) || {v: Number(texte.split(" = ")[1].replace(/\s/g, "").replace(",", ".").replace(/[^\d.].*$/, ""))});
      if (dessins.length > 1 && attendu === null && lignes.some(l => cleDe(l.v) === cleDe(premier))) attendu = cleDe(premier);
      if (enonce) poser(dessins, `${rappelDe(version, nombres)}`);
      const conversions = [...new Set(JSON.stringify(dessins).match(/(?<=")\w\*1000?(?=[+"])/g) || [])].map(x => [x, conversionDe(version, x)]).filter(([x, c]) => c && !lignes.some(l => Math.abs(l.v - evalue(x, nombres)) < 1e-9));
      if (!court && bouts.length < 2 && dessins.length < 2 && !conversions.length) { etapes.length = 0; return; }
      if (conversions.length) {
        conversions.forEach(([x]) => savoir(cleDe(evalue(x, nombres))));
        poser(dessins, `Je convertis : ${conversions.map(([x, c]) => `${ecrire(nombres[c.l])}${NB}${c.de} = ${ecrire(evalue(x, nombres))}${NB}${c.en}`).join(", ")}.`);
      }
      // Un nombre que le schéma demande et que le calcul ne donne pas
      // (« 6 ÷ 2 » en tête de colonne) se calcule aussi, avant le reste.
      // (Un nombre entier et une seule fois : 1/3 du tout reste une fraction.)
      const cellules = version.unite === "fraction" ? [] : (JSON.stringify(dessins).match(/"[^"]*"/g) || []).map(x => x.slice(1, -1).replace(/^[-+*\/]/, "")).filter(x => /^[\w()+*\/-]+$/.test(x) && !/[a-z]{2}|A|_|1440/.test(x) && /[-+*/]/.test(x) && !conversionDe(version, x));
      const seuls = calculs(cellules.filter(x => Number.isInteger(evalue(x, nombres)) && !lignes.some(l => Math.abs(l.v - evalue(x, nombres)) < 1e-9)));
      if (seuls.length) {
        seuls.forEach(l => savoir(cleDe(l.v)));
        poser(dessins, dabord(seuls));
      }
      lignes.slice(0, depuis).forEach(l => savoir(cleDe(l.v)));
      bouts.slice(depuis).forEach((t, i, reste) => {
        if (lignes[depuis + i]) savoir(cleDe(lignes[depuis + i].v));
        const derniere = i === reste.length - 1;
        poser(dessins, `Je calcule : ${t}.`, derniere ? {fin: true} : {});
      });
    };

    // UN PARTAGE INÉGAL. (`deja` : la première étape est passée.)
    const partager = (partage, ici, {deja = false} = {}) => {
      const dit = partage.cherche ? "une part" : undefined;
      const v = resoudre(Object.assign({}, partage, {part: "?"}), ici);
      const ajouts = v.barres.filter(b => b.plus).map(b => b.plus);
      const manques = v.barres.filter(b => b.moins).map(b => b.moins);
      const n = v.barres.reduce((s, b) => s + b.parts, 0);
      const base = Object.assign({}, partage, {part: "?"});
      delete base.cherche;
      if (!deja) poser([base], "Je compare : les parts bleues sont pareilles.", {dit}, ici);
      const lignes = calculs([partage.tout, ...partage.barres.flatMap(b => [b.plus, b.moins])]);
      const net = Object.assign({}, base, {tout: net1(partage.tout, v.tout), barres: netsDe(partage.barres, v)});
      if (lignes.length) poser([net], dabord(lignes), {dit}, ici);
      const enPlus = ajouts.length ? `, et ${joindre(ajouts.map(nb))} en plus` : "";
      const enMoins = manques.length ? `${ajouts.length ? " ;" : ", mais"} il manque ${joindre(manques.map(nb))}` : "";
      poser([Object.assign({}, net, {t: "regroupe"})], `Je regroupe tout : ${n} parts pareilles${enPlus}${enMoins}.`, {dit}, ici);
      const apres = arrondi(v.tout - ajouts.reduce((a, b) => a + b, 0));
      const plein = arrondi(apres + manques.reduce((a, b) => a + b, 0));
      const rangees = {t: "rangees", parts: n, part: lit(v.part), haut: plein, ote: ajouts};
      const phrases = [];
      if (ajouts.length) phrases.push(`Je retire ${joindre(ajouts.map(nb))}, en haut et en bas : ${[v.tout, ...ajouts].map(nb).join(" − ")} = ${nb(apres)}.`);
      if (manques.length) phrases.push(`J’ajoute ${joindre(manques.map(nb))}${ajouts.length ? "" : ", en haut et en bas"} : ${[apres, ...manques].map(nb).join(" + ")} = ${nb(plein)}.`);
      if (phrases.length) poser([rangees], phrases.join(" "), {dit}, ici);
      poser([Object.assign({}, rangees, {partage: true})], `Je partage en ${n} : ${nb(plein)} ÷ ${n} = ${nb(v.part)}.`, {dit}, ici);
      // Je réponds, je vérifie : les deux barres, avec leurs nombres.
      const barres = net.barres.map((b, i) => Object.assign({}, b, {vaut: lit(v.longueurs[i])}, v.barres[i].parts === 1 && !v.barres[i].plus && !v.barres[i].moins ? {muet: true} : {}));
      const k = partage.barres.findIndex(b => b.nom === partage.cherche);
      let trouvee = "";
      if (k >= 0) {
        const b = v.barres[k];
        const calcul = `${b.parts > 1 ? `${b.parts} × ` : ""}${nb(v.part)}${b.plus ? ` + ${nb(b.plus)}` : ""}${b.moins ? ` − ${nb(b.moins)}` : ""}`;
        if (calcul !== nb(v.part)) trouvee = `${majuscule(b.nom)} : ${calcul} = ${nb(v.longueurs[k])}. `;
      }
      poser([Object.assign({}, net, {part: lit(v.part), barres})], `${trouvee}Je réponds : ${lue}${suite}. Je vérifie : ${v.longueurs.map(nb).join(" + ")} = ${nb(v.tout)}.`, {fin: true}, ici);
    };

    // DEUX BARRES ÉGALES faites avec la même part : je retire pareil des deux
    // côtés.
    const egaliser = aide => {
      const v = resoudre(aide, nombres);
      const dit = aide.cherche ? "une part" : undefined;
      const [a, b] = v.barres.map(z => ({parts: z.parts, plus: z.plus, moins: z.moins}));
      const base = Object.assign({}, aide, {part: "?"});
      delete base.cherche;
      const dessin = (plus = []) => Object.assign({}, base, {barres: [a, b].map((z, i) => Object.assign({nom: aide.barres[i].nom, parts: z.parts}, z.plus ? {plus: String(z.plus)} : {}, z.moins ? {moins: String(z.moins)} : {}, plus[i]))});
      poser([base], "Les deux barres sont pareilles.", {dit});
      const lignes = calculs(aide.barres.flatMap(z => [z.plus, z.moins]));
      if (lignes.length) poser([dessin()], dabord(lignes), {dit});
      const manque = a.moins + b.moins;
      if (manque) {
        const autre = a.moins ? b : a;
        poser([(() => { const avant = autre.plus; autre.plus = arrondi(avant + manque); a.moins = 0; b.moins = 0; return dessin(); })()], `J’ajoute ${nb(manque)} des deux côtés${autre.plus === manque ? "" : ` : ${nb(autre.plus - manque)} + ${nb(manque)} = ${nb(autre.plus)}`}.`, {dit});
      }
      const p = Math.min(a.parts, b.parts);
      const reste = Math.abs(a.parts - b.parts);
      const ote = [{ote: p}, {ote: p}];
      poser([dessin(ote)], `Je retire ${p} part${p > 1 ? "s" : ""} des deux côtés : ${Math.max(a.parts, b.parts)} − ${p} = ${reste}.`, {dit});
      const q = Math.min(a.plus, b.plus);
      const net = arrondi(Math.max(a.plus, b.plus) - q);
      if (q) poser([dessin([a, b].map((z, i) => Object.assign({}, ote[i], {otePlus: lit(q)}, z.plus > q ? {reste: lit(z.plus - q)} : {})))], `Je retire aussi ${nb(q)} des deux côtés : ${nb(q + net)} − ${nb(q)} = ${nb(net)}.`, {dit});
      const part = reste > 1 ? `${reste} parts font ${nb(net)} : ${nb(net)} ÷ ${reste} = ${nb(v.part)}. ` : `Une part fait ${nb(net)}. `;
      const ecrit = z => `${z.parts > 1 ? `${z.parts} × ` : ""}${nb(v.part)}${z.plus ? ` + ${nb(z.plus)}` : ""}${z.moins ? ` − ${nb(z.moins)}` : ""}`;
      const total = nb(v.longueurs[0]);
      poser([Object.assign({}, base, {part: lit(v.part)})], `${part}Je réponds : ${lue}${suite}. Je vérifie : ${v.barres.map(z => (ecrit(z) === total ? total : `${ecrit(z)} = ${total}`)).join(" et ")}.`, {fin: true});
    };

    // DEUX OFFRES : la même chose à chaque fois, et un départ différent.
    // (`suivant` : le second schéma, qui porte la vraie question ; il reste
    // affiché, et « Je vérifie » attend la fin.)
    const comparerDeux = (aide, suivant = null) => {
      const v = resoudre(aide, nombres);
      let debuts = v.debuts.slice();
      const dessin = plus => Object.assign({}, aide, {debuts: debuts.map(d => (d ? String(d) : null))}, plus);
      const pose = (d, phrase, plus) => poser(suivant ? [d, suivant] : [d], phrase, plus);
      pose(aide, "Je cherche quand les deux barres sont pareilles.");
      const manque = -Math.min(0, ...debuts);
      if (manque) {
        const [avant] = debuts.filter(d => d > 0);
        debuts = debuts.map(d => arrondi(d + manque));
        pose(dessin({}), `J’ajoute ${nb(manque)} des deux côtés : ${nb(avant)} + ${nb(manque)} = ${nb(avant + manque)}.`);
      }
      const [petit, grand] = v.pas.slice().sort((x, y) => x - y);
      pose(dessin({otePas: lit(petit)}), `Je retire ${version.inconnue.lettre || "?"} × ${nb(petit)} des deux côtés : ${nb(grand)} − ${nb(petit)} = ${nb(grand - petit)}.`);
      const q = Math.min(...debuts);
      const net = Math.max(...debuts) - q;
      if (q) pose(dessin({otePas: lit(petit), oteDebut: lit(q)}), `Je retire aussi ${nb(q)} des deux côtés : ${nb(net + q)} − ${nb(q)} = ${nb(net)}.`);
      const verif = v.pas.map((p, i) => `${nb(v.k)} × ${nb(p)}${v.debuts[i] ? ` ${v.debuts[i] > 0 ? "+" : "−"} ${nb(Math.abs(v.debuts[i]))}` : ""} = ${nb(v.k * p + v.debuts[i])}`).join(" et ");
      savoir(cleDe(v.k));
      const trouve1 = `${nb(net)} ÷ ${nb(grand - petit)} = ${nb(v.k)}.`;
      if (suivant) pose(aide, trouve1, {});
      else pose(aide, `${trouve1} Je réponds : ${lue}${suite}. Je vérifie : ${verif}.`, {fin: true});
      return verif;
    };

    // DES PARTS ÉGALES ET UN RESTE : je retire le reste, puis je partage.
    const sansReste = aide => {
      const v = resoudre(aide, nombres);
      const lignes = calculs([aide.tout, aide.part, aide.reste, aide.k]);
      poser([aide], "J’enlève d’abord le reste.");
      const net = Object.assign({}, aide, lignes.length ? Object.fromEntries(["tout", "part", "reste", "k"].filter(c => /[-+*/]/.test(aide[c] || "")).map(c => [c, lit(v[c])])) : {});
      if (lignes.length) poser([net], dabord(lignes));
      const parts = arrondi(v.tout - v.reste);
      poser([Object.assign({}, net, {retire: lit(parts)})], `Je retire ${nb(v.reste)}, en haut et en bas : ${nb(v.tout)} − ${nb(v.reste)} = ${nb(parts)}.`);
      poser([net], `Je partage : ${nb(parts)} ÷ ${aide.k === "?" ? nb(v.part) : nb(v.k)} = ${aide.k === "?" ? nb(v.k) : nb(v.part)}. Je réponds : ${lue}${suite}. Je vérifie : ${nb(v.k)} × ${nb(v.part)} + ${nb(v.reste)} = ${nb(v.tout)}.`, {fin: true});
    };

    // UNE PART CONNUE, LE TOTAL CHERCHÉ : une barre après l'autre.
    const barreParBarre = aide => {
      const v = resoudre(aide, nombres);
      const connue = v.barres.findIndex(b => connu(b.vaut));
      const lignes = calculs(aide.barres.flatMap(b => [b.plus, b.moins]));
      poser([aide], "Toutes les barres sont faites avec la même part.");
      const barres = netsDe(aide.barres, v);
      if (lignes.length) poser([Object.assign({}, aide, {barres: barres.slice()})], dabord(lignes));
      const c = v.barres[connue];
      if (c.parts > 1 || c.plus || c.moins) {
        const net = arrondi(c.vaut - c.plus + c.moins);
        const calcul = [c.plus ? `${nb(c.vaut)} − ${nb(c.plus)} = ${nb(net)}` : c.moins ? `${nb(c.vaut)} + ${nb(c.moins)} = ${nb(net)}` : "", c.parts > 1 ? `${nb(net)} ÷ ${c.parts} = ${nb(v.part)}` : ""].filter(Boolean).join(", puis ");
        poser([Object.assign({}, aide, {part: lit(v.part), barres: barres.slice()})], `${majuscule(c.nom)} : ${calcul}. C’est une part.`);
      }
      const part = c.parts > 1 || c.plus || c.moins ? lit(v.part) : aide.part;
      const dites = [];
      v.barres.forEach((b, i) => {
        if (i === connue) return;
        barres[i] = Object.assign({}, barres[i], {vaut: lit(v.longueurs[i])});
        const calcul = `${b.parts > 1 ? `${b.parts} × ` : ""}${nb(v.part)}${b.plus ? ` + ${nb(b.plus)}` : ""}${b.moins ? ` − ${nb(b.moins)}` : ""}`;
        if (calcul !== nb(v.part)) dites.push(`${majuscule(b.nom)} : ${calcul} = ${nb(v.longueurs[i])}`);
      });
      const plein = Object.assign({}, aide, {part, barres});
      delete plein.cherche;
      if (aide.tout === undefined) { poser([plein], `${dites.join(". ")}. Je réponds : ${lue}${suite}.`, {fin: true}); return; }
      if (dites.length) poser([plein], `${dites.join(". ")}.`);
      poser([plein], `J’ajoute tout : ${v.longueurs.map(nb).join(" + ")} = ${lue}${suite}.`, {fin: true});
    };

    // UNE SUITE DE CHANGEMENTS, droite ou flèches : un saut à la fois. Une
    // heure passe par l'heure pile : 8 h 52, 9 h, 9 h 37.
    const sauter = aide => {
      const v = resoudre(aide, nombres);
      const heures = Object.values(mesures).includes("h");
      // UNE NUIT : on passe par minuit.
      const [soir, , matin] = v.etats;
      if (heures && aide.suite.length === 3 && soir < 1440 && matin > 1440) {
        const [avant, apres] = [1440 - soir, matin - 1440];
        const cherche = aide.suite[0] === "?";
        poser([aide], rappelDe(version, nombres));
        const tout = Object.assign({}, aide, {entier: aide.suite[1], suite: [aide.suite[0], `+${lit(avant)}`, "1440", `+${lit(apres)}`, String(matin)]});
        if (cherche) {
          poser([tout], `Je recule jusqu’à minuit : ${ecrireHeure(apres)}. Il reste ${ecrireHeure(matin - soir)} − ${ecrireHeure(apres)} = ${ecrireHeure(avant)}.`);
          poser([tout], `Je recule encore : 24${NB}h − ${ecrireHeure(avant)} = ${lue}${suite}.`, {fin: true});
        } else {
          poser([tout], `Je passe par minuit : ${ecrireHeure(avant)} avant, ${ecrireHeure(apres)} après.`);
          poser([tout], `J’ajoute : ${ecrireHeure(avant)} + ${ecrireHeure(apres)} = ${lue}${suite}.`, {fin: true});
        }
        return true;
      }
      if (Object.values(mesures).includes("s") || v.etats.some((x, i) => i % 2 === 0 && (heures && (x < 0 || x > 1440))) || /1440/.test(JSON.stringify(aide.suite))) return false;
      const fois = aide.suite.some((s, i) => i % 2 && "*/".includes(s[0]));
      if (fois && heures) return false;
      const minutes = x => (x >= 60 || x === 0 ? ecrireHeure(x) : `${x}${NB}min`);
      const [etat, saut] = heures ? [x => ecrireHeure(x, version.unite === "heure"), minutes] : [nb, nb];
      let ecrits = aide.suite.slice();
      const parHeure = heures && ecrits.length === 3 && !/[-*/]/.test(ecrits[1].slice(1)) && ecrits[1][0] === "+";
      if (parHeure) {
        const [d, , f] = v.etats;
        const m = f - d;
        const [H, rang] = [Math.floor(m / 60) * 60, ecrits.findIndex(s => /\?/.test(s))];
        const pile = x => Math.ceil(x / 60) * 60;
        // (Trouver la durée : jusqu'à l'heure pile, les heures, le reste.
        // Trouver une heure : d'abord les heures entières.)
        let sauts;
        if (rang === 1) { const p = pile(d); const q = Math.floor(f / 60) * 60; sauts = p <= q ? [p - d, q - p, f - q] : [m]; }
        else if (rang === 2) { const p = pile(d + H); sauts = p > d + H && p < f ? [H, p - d - H, f - p] : [H, f - d - H]; }
        else { const p = Math.floor((f - H) / 60) * 60; sauts = p < f - H && p > d ? [p - d, f - H - p, H] : [f - H - d, H]; }
        sauts = sauts.filter(Boolean);
        if (sauts.length < 2) return false;
        const points = sauts.reduce((l, s) => [...l, l[l.length - 1] + s], [d]);
        const suiteDe = (cache, bonds = lit) => points.flatMap((x, i) => (i ? [`+${bonds(sauts[i - 1])}`, cache(x, i)] : [cache(x, 0)]));
        poser([aide], rappelDe(version, nombres));
        if (rang === 1) {
          const tout = Object.assign({}, aide, {mesure: "h", entier: aide.suite[1], suite: suiteDe((x, i) => (i && i < sauts.length ? lit(x) : String(x)))});
          poser([tout], `Je passe par ${points.length > 3 ? "les heures piles" : "l’heure pile"} : ${sauts.map((s, i) => `${saut(s)} jusqu’à ${etat(points[i + 1])}`).join(", ")}.`);
          const parties = version.unite === "h" && m >= 60 ? sauts.map(saut) : sauts.map(ecrire);
          poser([tout], `J’ajoute : ${parties.join(" + ")} = ${lue}${suite}.`, {fin: true});
          return true;
        }
        const ordre = rang === 2 ? sauts : sauts.slice().reverse();
        ecrits = suiteDe((x, i) => (i === (rang === 2 ? sauts.length : 0) ? "?" : i === (rang === 2 ? 0 : sauts.length) ? String(x) : "_"), String);
        poser([Object.assign({}, aide, {suite: ecrits.slice()})], `${rang === 2 ? "J’avance" : "Je recule"} de ${saut(m)} en ${sauts.length} fois : ${ordre.map(saut).join(", puis ")}.`);
      } else {
        const lignes = calculs(ecrits.map((s, i) => (i % 2 ? s.slice(1) : s)));
        poser([aide], rappelDe(version, nombres));
        if (lignes.length) {
          ecrits = ecrits.map((s, i) => { const [signe, x] = i % 2 ? [s[0], s.slice(1)] : ["", s]; return /[a-zA-Z\d)][-+*/][a-zA-Z\d(]/.test(x) ? `${signe}${lit(i % 2 ? v.pas[i].v : v.etats[i])}` : s; });
          poser([Object.assign({}, aide, {suite: ecrits.slice()})], dabord(lignes));
        }
      }
      const w = resoudre(Object.assign({}, aide, {suite: ecrits}), nombres);
      const inconnus = new Set(ecrits.map((s, i) => (CHERCHE.has(i % 2 ? s.slice(1) : s) ? i : -1)).filter(i => i >= 0));
      const INVERSE = {"+": "-", "-": "+", "*": "/", "/": "*"};
      while (inconnus.size) {
        let fait = null;
        for (const i of inconnus) {
          if (i % 2) {
            if (inconnus.has(i - 1) || inconnus.has(i + 1)) continue;
            const [a, b, op] = [w.etats[i - 1], w.etats[i + 1], w.pas[i].op];
            const [g, d] = op === "+" || op === "*" ? [b, a] : [a, b];
            fait = {i, texte: `${etat(g)} ${"*/".includes(op) ? "÷" : "−"} ${parenthese(etat(d))}`, v: w.pas[i].v, dit: saut};
          } else {
            const avant = i > 0 && !inconnus.has(i - 1) && !inconnus.has(i - 2);
            const apres = i < ecrits.length - 1 && !inconnus.has(i + 1) && !inconnus.has(i + 2);
            if (!avant && !apres) continue;
            const [j, de, op] = avant ? [i - 1, i - 2, w.pas[i - 1].op] : [i + 1, i + 2, INVERSE[w.pas[i + 1].op]];
            fait = {i, texte: `${etat(w.etats[de])} ${SIGNES[op]} ${parenthese(saut(w.pas[j].v))}`, v: w.etats[i], dit: etat};
          }
          break;
        }
        if (!fait) { etapes.length = 0; return false; }
        inconnus.delete(fait.i);
        const derniere = !inconnus.size;
        if (!derniere) ecrits[fait.i] = `${fait.i % 2 ? ecrits[fait.i][0] : ""}${lit(fait.v)}`;
        poser([Object.assign({}, aide, {suite: ecrits.slice()})], `Je calcule : ${fait.texte} = ${derniere ? `${lue}${suite}` : fait.dit(fait.v)}.`, derniere ? {fin: true} : {});
      }
      if (etapes.length < 3) { etapes.length = 0; return false; }
      return true;
    };

    // PROPORTIONNEL : la même flèche en haut et en bas, « × 3 ». Pas de nombre
    // entier d'un coup : par un nombre plus petit (souvent 1).
    // (`suivant` : le second schéma, affiché dessous ; la réponse est là-bas.)
    const proportionnel = (aide, suivant = null) => {
      if (aide.somme) return false;
      const v = resoudre(aide, nombres);
      const garde = aide.colonnes.map((c, i) => i).filter(i => !(aide.colonnes[i].includes("_") && aide.colonnes.length > 2));
      if (garde.length !== 2 || Object.values(mesures).some(Boolean)) return false;
      const inconnue = garde.findIndex(i => aide.colonnes[i].includes("?"));
      if (inconnue < 0) return false;
      const colonnes = [garde[1 - inconnue], garde[inconnue]].map(i => aide.colonnes[i]);
      const [connue, cherchee] = [garde[1 - inconnue], garde[inconnue]].map(i => v.colonnes[i]);
      const lignes = calculs(colonnes.flat());
      const ligne = colonnes[1].indexOf("?");
      const [a, b] = [connue[1 - ligne], cherchee[1 - ligne]];
      const x = connue[ligne];
      if (!Number.isInteger(a) || !Number.isInteger(b) || a <= 0 || b <= 0 || a === b) return false;
      const nets = colonnes.map((c, i) => c.map((s, j) => (s !== "?" && /[a-zA-Z\d)][-+*/][a-zA-Z\d(]/.test(s) ? lit([connue, cherchee][i][j]) : s)));
      const garder = (liste, plus) => Object.assign({}, aide, {colonnes: liste}, plus);
      const pose = (d, phrase, plus) => poser(suivant ? [d, suivant] : [d], phrase, plus);
      const repondre = (d, phrase) => {
        if (suivant) savoir(cleDe(premier));
        pose(d, `${phrase} = ${suivant ? nb(premier) : `${lue}${suite}`}.`, suivant ? {} : {fin: true});
      };
      const g = pgcd(a, b);
      const [bas, haut] = [a / g, b / g];
      const milieu = x / bas;
      if (Math.abs(milieu * 100 - Math.round(milieu * 100)) > 1e-7) return false;
      pose(garder(colonnes, {fleches: []}), "Les deux lignes changent ensemble : je cherche la flèche.");
      if (lignes.length) pose(garder(nets, {fleches: []}), dabord(lignes));
      if (bas === 1 || haut === 1) {
        const [signe, k] = bas === 1 ? ["×", haut] : ["÷", bas];
        const fleches = [{de: 0, a: 1, dit: `${signe} ${ecrire(k)}`}];
        pose(garder(nets, {fleches}), Math.min(a, b) === 1 ? `De ${ecrire(a)} à ${ecrire(b)}, la flèche : ${signe} ${ecrire(k)}, en haut et en bas.` : `${ecrire(Math.max(a, b))} ÷ ${ecrire(Math.min(a, b))} = ${ecrire(k)}. La flèche : ${signe} ${ecrire(k)}, en haut et en bas.`);
        repondre(garder(nets, {fleches}), `${nb(x)} ${signe} ${ecrire(k)}`);
        return true;
      }
      const passe = ligne ? [lit(g), lit(milieu)] : [lit(milieu), lit(g)];
      const trois = [nets[0], passe, nets[1]];
      const fleches = [{de: 0, a: 1, dit: `÷ ${ecrire(bas)}`}, {de: 1, a: 2, dit: `× ${ecrire(haut)}`}];
      pose(garder(trois, {fleches: fleches.slice(0, 1)}), `Je passe par ${ecrire(g)} : ${ecrire(a)} ÷ ${ecrire(bas)} = ${ecrire(g)} et ${nb(x)} ÷ ${ecrire(bas)} = ${nb(milieu)}.`);
      repondre(garder(trois, {fleches: version.double ? fleches.slice(1) : fleches}), `Puis × ${ecrire(haut)} : ${ecrire(g)} × ${ecrire(haut)} = ${ecrire(b)} et ${nb(milieu)} × ${ecrire(haut)}`);
      return true;
    };

    if (aides.length === 1) {
      const partage = partageDe(une);
      if (partage) partager(partage, nombres);
      else if (une.t === "barres" && une.egales) egaliser(une);
      else if (une.t === "barres") barreParBarre(une);
      else if (une.t === "egalite") comparerDeux(une);
      else if (une.t === "parts" && une.reste !== undefined && une.reste !== "?" && une.tout !== "?" && (une.k === "?" || une.part === "?")) sansReste(une);
      else if (["droite", "fleches"].includes(une.t)) { if (!sauter(une)) parLignes(aides); }
      else if (une.t === "tableau") { if (!proportionnel(une)) parLignes(aides); }
      else parLignes(aides);
      return fin();
    }
    if (etapesDe(version, nombres).lignes.some(l => cleDe(l.v) === cleDe(premier))) attendu = cleDe(premier);
    const ensuite = Object.assign({}, nombres, {A: premier});
    if (une.t === "egalite") {
      attendu = cleDe(premier);
      const verif = comparerDeux(une, aides[1]);
      const {lignes} = etapesDe(version, nombres);
      const deja = lignes.findIndex(l => Math.abs(l.v - premier) < 1e-9 && l.texte.includes("÷")) + 1;
      const bouts = correctionDe(version, nombres, r, oui).replace(/\.$/, "").split(", puis ").slice(deja);
      bouts.forEach((t, i) => { const derniere = i === bouts.length - 1; savoir(cleDe(lignes[deja + i].v)); poser(aides, `Je calcule : ${t}.${derniere ? ` Je vérifie : ${verif}.` : ""}`, derniere ? {fin: true} : {}); });
      return fin();
    }
    const partage = partageDe(aides[1]);
    if (partage) {
      const {lignes} = etapesDe(version, nombres);
      const deja = lignes.findIndex(l => Math.abs(l.v - premier) < 1e-9) + 1;
      if (deja) {
        poser(aides.map(a => partageDe(a) || a), rappelDe(version, nombres));
        const seconde = JSON.parse(JSON.stringify(partage).replace(/"([A_])"/g, (tout, x) => (x === "A" ? `"${lit(premier)}"` : tout)));
        lignes.slice(0, deja).forEach(l => { savoir(cleDe(l.v)); poser(aides.map(a => partageDe(a) || a), `Je calcule : ${l.texte}.`); });
        partager(seconde, ensuite);
        return fin();
      }
    }
    const dessins = aides.map(a => partageDe(a) || a);
    const {lignes} = etapesDe(version, nombres);
    // Ce qui reste d'un tout, que le calcul ne dit pas : 1/2 + 1/3 = 5/6, il
    // reste 1/6.
    if (une.t === "parties" && une.parties.includes("?") && attendu === null && !correctionDe(version, nombres, r, oui).replace(/[\s.]+$/, "").split(", puis ").some(t => t.split(" = ")[1] === nb(premier))) {
      const v = resoudre(une, nombres);
      const autres = v.parties.filter((x, i) => une.parties[i] !== "?");
      const enParts = v.tout === 1;
      const dit = enParts ? ecrireFraction : nb;
      const pris = arrondi(autres.reduce((a, b) => a + b, 0));
      poser(dessins, rappelDe(version, nombres));
      savoir(cleDe(premier));
      attendu = cleDe(premier);
      poser(dessins, enParts ? `${autres.map(dit).join(" + ")} = ${dit(pris)}. Il reste ${dit(premier)}.` : `Je calcule : ${[v.tout, ...autres].map(dit).join(" − ")} = ${dit(premier)}${v.tout === 100 && /%/.test(version.enonce.join(" ")) ? `. Il reste ${dit(premier)}${NB}%` : ""}.`);
      parLignes(dessins, {enonce: false});
      return fin();
    }
    // D'une heure à l'autre, par les heures piles ; puis la suite.
    const suivantes = (rang, seconds) => {
      const bouts = correctionDe(version, nombres, r, oui).replace(/\.$/, "").split(", puis ");
      lignes.slice(0, rang).forEach(l => savoir(cleDe(l.v)));
      bouts.slice(rang).forEach((t, i, reste) => { savoir(cleDe(lignes[rang + i].v)); poser(seconds, `Je calcule : ${t}.`, i === reste.length - 1 ? {fin: true} : {}, ensuite); });
    };
    const rangDuPremier = lignes.findIndex(l => cleDe(l.v) === cleDe(premier)) + 1;
    if (une.t === "droite" && rangDuPremier === 1 && une.suite.length === 3 && une.suite[1] === "+?" && Object.values(mesures).includes("h")) {
      const [d, , f] = resoudre(une, nombres).etats;
      const [p, q] = [Math.ceil(d / 60) * 60, Math.floor(f / 60) * 60];
      const sauts = (p <= q ? [p - d, q - p, f - q] : [f - d]).filter(Boolean);
      if (sauts.length > 1) {
        const points = sauts.reduce((l, x) => [...l, l[l.length - 1] + x], [d]);
        const minutes = x => (x >= 60 ? ecrireHeure(x) : `${x}${NB}min`);
        const droite = Object.assign({}, une, {mesure: "h", entier: une.suite[1], suite: points.flatMap((x, i) => (i ? [`+${lit(sauts[i - 1])}`, i < sauts.length ? lit(x) : String(x)] : [String(x)]))});
        poser(dessins, rappelDe(version, nombres));
        poser([droite, aides[1]], `Je passe par ${sauts.length > 2 ? "les heures piles" : "l’heure pile"} : ${sauts.map((x, i) => `${minutes(x)} jusqu’à ${ecrireHeure(points[i + 1])}`).join(", ")}.`, {}, ensuite);
        attendu = cleDe(premier);
        savoir(attendu);
        // (Écrit comme le calcul suivant le reprend : 60 ÷ 3, ou 1 h 45 − 15 min.)
        const total = lignes[1].texte.startsWith(`${ecrire(premier)} `) && premier >= 60 ? `${ecrire(premier)}${NB}min` : lignes[0].texte.split(" = ").pop();
        poser([droite, aides[1]], `J’ajoute : ${sauts.map(/h/.test(total) ? minutes : ecrire).join(" + ")} = ${total}.`, {}, ensuite);
        suivantes(1, [droite, aides[1]]);
        return fin();
      }
    }
    // Un tableau, puis un autre calcul : la flèche d'abord ; puis le
    // second schéma, avec le nombre trouvé. Les deux restent affichés.
    if (une.t === "tableau" && rangDuPremier && rangDuPremier < lignes.length && !/A/.test(JSON.stringify(une.colonnes))) {
      attendu = cleDe(premier);
      // (La place des flèches reste gardée : la taille ne saute pas.)
      const places = [Object.assign({}, une, {fleches: []}), aides[1]];
      if (proportionnel(une, aides[1])) {
        // (Un calcul fait à part, que le second schéma reprend.)
        const dites = etapes.map(e => e.phrase).join(" ");
        const seconds = lignes.slice(rangDuPremier).map(l => ` ${l.texte} `).join("");
        const oubliees = lignes.slice(0, rangDuPremier - 1).filter(l => !dites.includes(l.texte) && seconds.includes(` ${ecrire(l.v)} `));
        if (oubliees.length) {
          oubliees.forEach(l => savoir(cleDe(l.v)));
          poser(places, `Je calcule aussi : ${oubliees.map(l => l.texte).join(", puis ")}.`);
        }
        suivantes(rangDuPremier, places);
        return fin();
      }
      etapes.length = 0;
    }
    parLignes(dessins);
    return fin();
  }
  const A_L_ECHELLE = new Set(["parties", "comparer", "fois", "parts", "fraction", "pourcent", "paquets"]);
  // (Pas plus courte que ça : il faut encore lire ce qu'on y écrit.)
  const PLUS_COURTE = .4;
  // Les schémas d'un énoncé, un ou deux (le premier donne « A », ou la case
  // « _ » du second), et l'équation au-dessus quand il y en a une.
  function schemasDe(version, nombres) {
    const aides = [].concat(version.aide).map(aide => partageDe(aide) || aide);
    const suite = aides.length > 1 ? Object.assign({}, nombres, {A: dessiner(version, nombres, aides[0], 1, nombres).valeur}) : nombres;
    // (Un partage inégal porte la suite : le même, regroupé.)
    return schemasSimples(version, nombres, aides).map((schema, i) => {
      const partage = partageDe(aides[i]);
      if (!partage || (aides.length > 1 && !i)) return schema;
      const parts = resoudre(partage, suite).barres;
      const {schema: regroupe} = dessiner(version, nombres, Object.assign({}, partage, {t: "regroupe"}), 0, suite);
      return figer(Object.assign({}, schema, {regroupe, parts: parts.reduce((s, b) => s + b.parts, 0), plus: parts.some(b => b.plus), moins: parts.some(b => b.moins)}));
    });
  }
  function schemasSimples(version, nombres, aides, vue = null) {
    const place = {...PLEINE, vue};
    if (aides.length === 1) return [dessiner(version, nombres, aides[0], 0, nombres, place).schema];
    const premier = dessiner(version, nombres, aides[0], 1, nombres, place);
    const suite = premier.valeur === undefined ? nombres : Object.assign({}, nombres, {A: premier.valeur});
    const seconde = {...PLEINE, vue: vue && Object.assign({}, vue, {connus: vue.apres, tous: vue.connus})};
    // Deux rectangles de même contenu (6 lignes de 20, 8 lignes de 15) : une
    // seule échelle, l'un est plus large, l'autre plus haut.
    if (aides.every(a => a.t === "grille")) {
      const [a, b] = [resoudre(aides[0], nombres), resoudre(aides[1], suite)];
      const echelle = [190 / Math.max(a.colonnes, b.colonnes), 78 / Math.max(a.lignes, b.lignes)];
      return aides.map((aide, i) => dessiner(version, nombres, Object.assign({}, aide, {echelle}), i ? 0 : 1, i ? suite : nombres, i ? seconde : place).schema);
    }
    const second = dessiner(version, nombres, aides[1], 0, suite, seconde);
    const sansLegende = Boolean(premier.nommee) && premier.nommee === second.nommee;
    let [un, deux] = [sansLegende ? dessiner(version, nombres, aides[0], 1, nombres, {...place, sansLegende}) : premier, second].map(d => d.schema);
    if (!aides.every(a => A_L_ECHELLE.has(a.t))) return [un, deux];
    // Le nombre trouvé au premier schéma garde sa longueur au second : la
    // plus grande des deux barres raccourcit. (Trois tours : les bouts trop
    // petits pour être lus ne suivent pas tout à fait.)
    let [w1, w2, x2] = [PLEINE.w, PLEINE.w, PLEINE.x];
    for (let tour = 0; tour < 3; tour += 1) {
      const ici = un.longs.find(z => z.s === "?");
      const la = deux.longs.find(z => z.s === "A") || deux.longs.find(z => z.s === "_" && Math.abs(z.v - premier.valeur) < 1e-9);
      if (!ici || !la || Math.abs(ici.w / la.w - 1) < .02) break;
      const rapport = ici.w * w2 / (la.w * w1);
      [w1, w2] = [PLEINE.w * Math.max(PLUS_COURTE, Math.min(1, 1 / rapport)), PLEINE.w * Math.max(PLUS_COURTE, Math.min(1, rapport))];
      // (La barre qui détaille un bout de la première se range dessous.)
      x2 = la.w > .98 * deux.longs.reduce((m, z) => Math.max(m, z.w), 0) ? Math.min(ici.x, PLEINE.x + PLEINE.w - w2) : PLEINE.x;
      un = dessiner(version, nombres, aides[0], 1, nombres, {x: PLEINE.x, w: w1, vue, sansLegende}).schema;
      deux = dessiner(version, nombres, aides[1], 0, suite, {x: x2, w: w2, vue: seconde.vue}).schema;
    }
    return [un, deux];
  }
  const LETTRES = Object.freeze({x: "𝑥", y: "𝑦", a: "𝑎", n: "𝑛"});
  // Un côté d'équation : « a*L+b » → « 4𝑛 + 5 ».
  function coteEcrit(expression, nombres, lettre) {
    const rang = {"+": 1, "-": 1, "*": 2, "/": 2};
    const ecrit = a => {
      if (a.v !== undefined) return ecrire(a.v);
      if (a.l !== undefined) return a.l === "L" ? lettre : ecrire(nombres[a.l]);
      const entoure = (x, stricte) => { const t = ecrit(x); return x.op && (rang[x.op] < rang[a.op] || (stricte && rang[x.op] === rang[a.op])) ? `(${t})` : t; };
      const [g, d] = [entoure(a.g), entoure(a.d, a.op !== "+" && a.op !== "*")];
      if (a.op === "*") {
        const [x, y] = /^[\d,]/.test(g) ? [g, d] : [d, g];
        if (/^[\d,]+$/.test(x) && /^[𝑥𝑦𝑎𝑛(]/u.test(y)) return x === "1" ? y : `${x}${y}`;
        return `${g} × ${d}`;
      }
      if (a.op === "/" && a.g.l === "L") return `${g}/${d}`;
      return `${g} ${SIGNES[a.op]} ${d}`;
    };
    return ecrit(lire(expression));
  }
  // Le nombre que nomme la lettre d'une équation (elle est du premier degré).
  function solutionDe(version, nombres) {
    const ecart = L => version.equation.map(c => evalue(c, Object.assign({}, nombres, {L}))).reduce((a, b) => a - b);
    return arrondi(ecart(0) / (ecart(0) - ecart(1)));
  }
  // L'inconnue d'un énoncé : « ? » à l'école, une lettre au collège — celle de
  // l'équation, sinon elle change d'une histoire à l'autre.
  function inconnueDe(classe, n, version, nombres) {
    if (/^C/.test(classe)) return {};
    // (Pas une lettre que l'énoncé emploie déjà : « le prix de 𝑥 tours ».)
    const texte = version.enonce.join(" ");
    const libres = [...new Set(["nxya"[n % 4], ..."nxya"])].filter(l => !texte.includes(LETTRES[l]));
    return {lettre: LETTRES[version.equation ? version.lettre || "x" : libres[0]], valeur: version.equation ? solutionDe(version, nombres) : undefined};
  }
  function equationDe(version, nombres) {
    if (!version.equation) return "";
    const lettre = LETTRES[version.lettre || "x"];
    return version.equation.map(c => coteEcrit(c, nombres, lettre)).join(" = ");
  }

  // ------------------------------------------------- la phrase d'aide
  // Une phrase courte, la même partout pour la même question.
  const RAPPELS = Object.freeze({
    parties: a => (a.tout === "?" ? "Je connais les parties. Je cherche le total." : "Je connais le total. Je cherche la partie qui manque."),
    comparer: a => (a.ecart === "?" ? "Je cherche l’écart entre les deux." : a.tout === "?" ? "Je trouve d’abord l’autre barre, puis le total."
      : a.tout !== undefined ? (a.grand === "?" ? "J’ajoute l’écart : j’ai deux grandes barres égales." : "J’enlève l’écart : il reste deux barres égales.") : a.grand === "?" ? "Je cherche la barre la plus longue." : "Je cherche la barre la plus courte."),
    fois: a => (a.k === "?" ? "Je cherche combien il y a de petites barres dans la grande." : a.tout === "?" ? "Je compte toutes les petites barres."
      : a.tout !== undefined || a.ecart !== undefined && a.ecart !== "?" ? "Je cherche d’abord ce que vaut une petite barre."
        : a.grand === "?" ? "La grande barre vaut plusieurs fois la petite." : a.ecart === "?" ? "L’écart, c’est les petites barres en plus." : "Je partage la grande barre en parts égales."),
    fleches: a => (a.suite[0] === "?" ? "Je remonte les flèches : je fais le contraire." : a.suite[a.suite.length - 1] === "?" ? "Je suis les flèches, dans l’ordre." : "Je cherche ce qui manque entre le début et la fin."),
    droite: (a, o) => (a.suite[0] === "?" ? "Je recule sur la droite depuis la fin." : a.suite[a.suite.length - 1] === "?" ? `${sensDe(a, o)} sur la droite, un pont à la fois.` : "Je cherche la longueur du pont."),
    parts: a => (a.k === "?" ? "Je cherche combien il y a de parts dans le tout." : a.reste !== undefined && a.reste !== "?" && a.tout !== "?" ? "J’enlève d’abord le reste, puis je partage."
      : a.tout === "?" ? (a.reste === undefined ? "Les parts sont égales. Je cherche le tout." : "Des parts égales, et une partie en plus. Je cherche le tout.") : a.reste === "?" ? "Je calcule toutes les parts, puis ce qui reste." : "Je partage le tout en parts égales."),
    fraction: a => (a.prises === "?" ? "Je cherche combien vaut une part, puis combien de parts." : "Je cherche d’abord combien vaut une part."),
    pourcent: (a, o, direct) => `100 %, c’est le tout.${direct ? "" : partDuTout(a, o)}`,
    tableau: a => (a.colonnes.some(c => c[0] === "1") ? "Je cherche d’abord pour 1." : a.somme ? (a.colonnes[2].includes("?") ? "J’ajoute les deux premières colonnes." : "J’enlève une colonne à l’autre.") : "Je multiplie, ou je divise, les deux lignes par le même nombre."),
    grille: a => (a.total === "?" ? "Je compte des lignes toutes pareilles." : "Je partage en lignes égales."),
    arbre: () => "Pour chaque choix, je compte tous les choix suivants.",
    paquets: () => "Je fais des paquets pleins, puis je regarde ce qui reste.",
    barres: a => (a.egales ? "J’enlève la même chose des deux côtés." : "Je cherche d’abord ce que vaut une part."),
    egalite: () => "Je retire la même chose des deux côtés.",
    dit: () => ""
  });
  // (Tous les ponts vont à droite, tous à gauche, ou des deux côtés.)
  const sensDe = (a, o) => {
    // (Un pont fait de A, le nombre trouvé au premier schéma : son signe suffit.)
    const l = /A/.test(a.suite.join("")) ? null : resoudre(a, o).etats.filter((_, i) => i % 2 === 0);
    const pas = l ? l.slice(1).map((x, i) => x - l[i]) : a.suite.filter((_, i) => i % 2).map(x => (x[0] === "-" ? -1 : 1));
    return pas.every(x => x >= 0) ? "J’avance" : pas.every(x => x <= 0) ? "Je recule" : "Je me déplace";
  };
  // « 75 %, c'est 3/4 du tout » : quand le tout est à trouver, on part de là.
  const partDuTout = (a, o) => {
    if (a.p === undefined || a.p === "?" || /A/.test(`${a.p}${a.prise}${a.autre}`)) return "";
    const [donne, p] = a.prise !== undefined && a.prise !== "?" ? [a.prise, evalue(a.p, o)] : a.autre !== undefined && a.autre !== "?" ? [a.autre, 100 - evalue(a.p, o)] : [];
    // (Le tout connu : 25 % de 80, c'est 80 ÷ 4.)
    const dePart = Number(evalue(a.p, o));
    const [k, m] = Number.isInteger(dePart) && dePart > 0 ? enFraction(dePart / 100) : [];
    if (a.tout !== undefined && a.tout !== "?") return m <= 10 && !/A/.test(a.tout) && Number.isInteger(evalue(a.tout, o) / m) ? ` ${ecrire(dePart)}${NB}%, c’est ${k}/${m} du tout.` : "";
    if (donne === undefined || !Number.isInteger(p) || p <= 0) return "";
    const [n, d] = enFraction(p / 100);
    if (!Number.isInteger(evalue(donne, o) / n)) return "";
    return donne === a.prise ? ` ${ecrire(p)}${NB}%, c’est ${n}/${d} du tout.` : ` Il reste ${ecrire(p)}${NB}%, c’est ${n}/${d} du tout.`;
  };
  const rappelDe = (version, nombres) => {
    const a = [].concat(version.aide);
    // (Un ratio, une quantité connue : une part, puis les parts cherchées.)
    if (a.length === 2 && a.every(x => x.t === "parts") && a[0].part === "?" && a[1].part === "A" && a[1].reste === undefined) return "Je cherche d’abord ce que vaut une part.";
    return RAPPELS[a[a.length - 1].t](a[a.length - 1], nombres, version.direct);
  };

  // ------------------------------------------------- un énoncé prêt
  const ETOILES = new Map();
  ((enonces && enonces.ETOILES) || []).forEach(e => { if (CLES[e.etoile]) ETOILES.set(CLES[e.etoile], e); });
  const cles = Object.freeze([...ETOILES.keys()].sort());
  const TIRAGES = 5;
  // Chaque histoire à sa place : son numéro → {cle, type, rang, histoire}. (Un
  // type a 16 histoires, ou plus : « Avec un schéma », trois types, en a 18.)
  const PLACES = new Map();
  ETOILES.forEach((e, cle) => e.types.forEach((t, type) => t.histoires.forEach((histoire, rang) => PLACES.set(histoire.n, Object.freeze({cle, type, rang, histoire})))));
  const estCle = cle => ETOILES.has(String(cle));
  const etoile = cle => ETOILES.get(String(cle)) || null;
  const typesDe = cle => (estCle(cle) ? etoile(cle).types.map(t => t.nom) : []);
  const combien = (cle, type) => etoile(cle).types[type].histoires.length;
  // L'étoile d'une histoire, par son numéro : 101 → « O3-1 ».
  const cleDeHistoire = n => (PLACES.has(n) ? PLACES.get(n).cle : null);

  // Ce qui dit la touche « virgule » et la touche « − » : une réponse de
  // l'étoile au moins en a besoin.
  const unDesTirages = (cle, test) => etoile(cle).types.some(t => t.histoires.some(h => h.versions.some((_, v) => h.versions[v].tirages.some((__, j) => test(enonce(h.n, v, j))))));
  const virgule = cle => unDesTirages(cle, e => e.oui === null && e.unite !== "fraction" && !Number.isInteger(e.resultat));
  const signe = cle => unDesTirages(cle, e => e.oui === null && e.resultat < 0);
  // « À retenir » : ce que dit l'étoile, sinon la phrase de toutes.
  const retenir = cle => etoile(cle).retenir || {phrase: "Je lis tout. Je cherche ce que je connais et ce qu’on me demande.", lignes: []};

  const PRETS = new Map();
  // `n` le numéro de l'histoire, `v` la version (0 ou 1), `j` le jeu de
  // nombres (0 à 4).
  function enonce(n, v, j) {
    const ici = PLACES.get(n);
    const brut = ici && ici.histoire.versions[v];
    if (!brut || !brut.tirages[j]) return null;
    const {cle, type} = ici;
    const e = etoile(cle);
    const place = `${n};${v};${j}`;
    if (PRETS.has(place)) return PRETS.get(place);
    const version = Object.assign({}, brut, {double: e.classe === "CM1" || e.classe === "CM2"});
    const nombres = Object.fromEntries(version.nombres.split("").map((l, i) => [l, version.tirages[j][i]]));
    const r = evalue(version.calcul, nombres);
    version.inconnue = inconnueDe(e.classe, n, version, nombres);
    const phrases = version.enonce.map(p => phraseEcrite(p, nombres).replace(/ (?=[?!:;»€])/g, NB).replace(/« /g, `«${NB}`));
    // Une durée de moins d'une heure se tape en minutes seules : « □ min »,
    // jamais « 0 h 48 min » ; de même « □ s ». Une heure s'écrit « □ h □ »
    // (10 h 50), une durée « □ h □ min ».
    const u = (version.unite === "h" || version.unite === "s") && r < 60 ? {h: "min", s: "s seules"}[version.unite] : version.unite || "";
    let oui = null;
    if (version.ouiNon === "oui" || version.ouiNon === "non") oui = version.ouiNon === "oui";
    else if (version.ouiNon) { const [g, op, d] = lireCondition(version.ouiNon); const o = Object.assign({}, nombres, {r}); oui = COMPARER[op](evalue(g, o), evalue(d, o)); }
    const aRemplir = oui !== null ? CASE : u === "heure" ? `${CASE} h ${CASE}` : u === "h" ? `${CASE} h ${CASE} min` : u === "s" ? `${CASE} min ${CASE} s`
      : u === "s seules" ? `${CASE} s` : u === "fraction" ? `${CASE}/${CASE}` : u ? `${CASE}${u === "°" ? "" : " "}${u}` : CASE;
    const pret = {
      n, v, j, cle, type, phrases, aRemplir, texte: `${phrases.join(" ")} ${aRemplir}`.replace(/ /g, " "),
      court: `P${n};${v + 1};${j + 1}`, unite: u === "s seules" ? "s" : u, resultat: r, oui,
      // Ce que l'élève tape : un nombre ; deux cases (heures, minutes) ; une
      // fraction ; 1 pour oui, 2 pour non.
      reponse: oui !== null ? (oui ? 1 : 2) : r,
      cases: oui === null && (u === "h" || u === "heure" || u === "s") ? [Math.floor(r / 60), r % 60] : null,
      nomsDesCases: u === "s" ? ["les minutes", "les secondes"] : ["les heures", "les minutes"],
      ecrite: oui !== null ? "" : u === "fraction" ? ecrireFraction(r) : u === "€" && !Number.isInteger(r) ? prixEcrit(r) : "",
      lue: oui !== null ? (oui ? "oui" : "non") : reponseLue(version, r),
      correction: correctionDe(version, nombres, r, oui), rappel: rappelDe(version, nombres)
    };
    // (Les schémas ne se dessinent que quand on les regarde.)
    let schemas = null;
    Object.defineProperty(pret, "schemas", {enumerable: false, get() { if (!schemas) schemas = Object.freeze(schemasDe(version, nombres)); return schemas; }});
    Object.defineProperty(pret, "equation", {enumerable: false, value: version.equation ? {ligne: equationDe(version, nombres), lettre: LETTRES[version.lettre || "x"]} : null});
    // Les étapes de la correction, une par une (null : une seule, le schéma
    // rempli) : [{schemas, phrase}].
    let film;
    Object.defineProperty(pret, "film", {enumerable: false, get() { if (film === undefined) film = filmDe(version, nombres, pret); return film; }});
    // (Pas « court » : c'est le nom du numéro de l'énoncé, « P643;1;2 ».)
    let bref;
    Object.defineProperty(pret, "filmBref", {enumerable: false, get() { if (bref === undefined) bref = pret.film || !pret.rappel || !pret.correction.includes("=") ? null : filmDe(version, nombres, pret, true); return bref; }});
    ["phrases", "cases", "nomsDesCases"].forEach(k => { if (pret[k]) Object.freeze(pret[k]); });
    Object.freeze(pret);
    PRETS.set(place, pret);
    return pret;
  }
  // « P101;1;3 » → l'énoncé ; null si ce n'est pas un problème.
  function deCourt(court) {
    const m = /^P(\d{3,4});([12]);([1-5])$/.exec(String(court));
    return m ? enonce(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - 1) : null;
  }
  // Un énoncé retrouvé d'après son texte (la page, le carnet et le tableau du
  // professeur n'ont parfois que lui). Les textes d'une étoile sont rangés à
  // la première recherche.
  const net = t => String(t).replace(/[\s\u00a0\u202f\u2060]/g, "").replace(/[□?].*$/, "");
  const PAR_TEXTE = new Map();
  let ranges = false;
  const LUS = new Map();
  function deTexte(texte) {
    const t = String(texte == null ? "" : texte);
    if (t.length < 30 || !t.includes("?") || !cles.length) return null;
    if (LUS.has(t)) return LUS.get(t);
    if (!ranges) {
      ranges = true;
      cles.forEach(cle => etoile(cle).types.forEach(type => type.histoires.forEach(h => h.versions.forEach((version, v) => version.tirages.forEach((d, j) => {
        const nombres = Object.fromEntries(version.nombres.split("").map((l, i) => [l, d[i]]));
        PAR_TEXTE.set(version.enonce.map(p => phraseEcrite(p, nombres)).join("").replace(/[\s\u00a0\u202f\u2060]/g, ""), [h.n, v, j]);
      })))));
    }
    // (Sans la case et l'unité d'après : « … Combien ? □ billes ».)
    const sansCase = t.replace(/[\s\u00a0\u202f\u2060]/g, "").replace(/□.*$/, "");
    const trouve = PAR_TEXTE.get(sansCase);
    const lu = trouve ? enonce(...trouve) : null;
    if (LUS.size > 3000) LUS.clear();
    LUS.set(t, lu);
    return lu;
  }

  // ------------------------------------------------- le paquet
  //
  // Demande de Gwenaël du 23/12/2026 : « il ne faut pas qu'un élève puisse y
  // arriver par mémoire du problème ». Chaque type a 16 histoires, chacune en
  // deux versions (le même décor, un autre calcul) et cinq jeux de nombres.
  //  - Une histoire ne revient jamais avant que toutes les autres du type soient
  //    passées : un paquet de cartes, dans un ordre propre à l'élève.
  //  - Quand elle revient, c'est toujours l'AUTRE version, avec d'autres
  //    nombres.
  // Un COMPTEUR par type dit combien de cartes sont passées. Il suffit : la
  // carte numéro c d'un élève se retrouve toujours. Il ne fait que monter, et
  // suit l'élève sur son compte (defi_calcul_mon_parcours.js, liste `v`).
  const melange = (n, graine) => {
    let a = graine >>> 0;
    const rng = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const liste = Array.from({length: n}, (_, i) => i);
    for (let i = n - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [liste[i], liste[j]] = [liste[j], liste[i]]; }
    return liste;
  };
  const brouiller = (...nombres) => {
    let h = 2166136261;
    nombres.join(":").split("").forEach(c => { h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; });
    h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0;
    return (h ^ (h >>> 15)) >>> 0;
  };
  const ORDRES = new Map();
  function ordreDe(cle, type, graine) {
    const place = `${cle}:${type}:${graine}`;
    if (!ORDRES.has(place)) {
      if (ORDRES.size > 500) ORDRES.clear();
      ORDRES.set(place, melange(combien(cle, type), brouiller(place)));
    }
    return ORDRES.get(place);
  }
  const reste = (a, n) => ((a % n) + n) % n;
  // La carte numéro `c` (0, 1, 2… ; −1 : celle d'avant la première) du type
  // `type` (0 à 3), pour l'élève `graine`.
  function carte(cle, type, c, graine) {
    const e = etoile(cle);
    const H = combien(cle, type);
    const histoire = e.types[type].histoires[ordreDe(cle, type, graine)[reste(c, H)]];
    const tour = Math.floor(c / H);
    const depart = brouiller(graine, cle, histoire.n);
    // (Deux tours de suite : l'autre version, et jamais le même jeu de
    // nombres ; un même énoncé ne revient qu'au bout de dix tours.)
    return enonce(histoire.n, reste(depart + tour, 2), reste((depart >>> 3) + 2 * tour, TIRAGES));
  }
  // L'exemple d'« On te montre », avant la carte `c` : l'histoire la plus
  // récente qui se résout comme elle, mêmes opérations et même nombre cherché
  // au schéma. (Montrer une soustraction avant une multiplication n'aide
  // pas.) Sinon les mêmes opérations, sinon la même dernière opération, sinon
  // la carte d'avant. Jamais une des trois prochaines cartes.
  const OPERATIONS_DE = version => (version.calcul.match(/[-+*/%]|sup|ent/g) || []).slice().sort().join("");
  const chercheDe = version => [].concat(version.aide).map(a => `${a.t}:${Object.keys(a).filter(k => k !== "t").flatMap(k => (Array.isArray(a[k]) ? a[k].flat().map((x, i) => (/\?/.test(String(x)) ? `${k}${i}` : null)) : [a[k] === "?" ? k : null])).filter(Boolean).join(",")}`).join("+");
  function exemple(cle, type, c, graine) {
    const versionDe = e => PLACES.get(e.n).histoire.versions[e.v];
    const but = versionDe(carte(cle, type, c, graine));
    const avant = Array.from({length: Math.max(1, combien(cle, type) - 3)}, (_, i) => carte(cle, type, c - 1 - i, graine));
    const fin = version => OPERATIONS_DE({calcul: version.calcul.replace(/\(.*\)/, "")}).slice(-1);
    const essais = [
      v => OPERATIONS_DE(v) === OPERATIONS_DE(but) && chercheDe(v) === chercheDe(but),
      v => OPERATIONS_DE(v) === OPERATIONS_DE(but),
      v => fin(v) === fin(but)
    ];
    for (const essai of essais) { const e = avant.find(x => essai(versionDe(x))); if (e) return e; }
    return avant[0];
  }
  // La place, dans le paquet, de la prochaine fois où l'histoire `n` viendra
  // à partir du compteur `c` : c'est là que saute le compteur quand elle est
  // passée.
  function apres(cle, n, c, graine) {
    const {type, rang} = PLACES.get(n);
    return borner(c + reste(ordreDe(cle, type, graine).indexOf(rang) - c, combien(cle, type)) + 1, combien(cle, type));
  }
  // Le compteur d'un parcours (0 à COMPTEUR_MAX) : au bout, il recule d'un
  // nombre entier de tours complets (dix tours : tout est repassé).
  const COMPTEUR_MAX = 1023;
  const borner = (c, H) => (c > COMPTEUR_MAX - H ? c - 20 * H : c);

  return Object.freeze({
    CLES, ETAGES, DESSOUS, combien, virgule, signe, retenir, TIRAGES, COMPTEUR_MAX, cles, estCle, etoile, typesDe, cleDeHistoire,
    evalue, resoudre, trouve, enonce, deCourt, deTexte, carte, exemple, apres, brouiller, melange, ecrire, ecrireHeure
  });
});
