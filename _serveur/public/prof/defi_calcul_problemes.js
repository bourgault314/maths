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
    const s = source.replace(/\s/g, "").replace(/−/g, "-");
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
    return u ? `${ecrire(r)}${NB}${u}` : ecrire(r);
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
        // (« 9 € sur 50 € » : combien pour 100 ; « 20 sur 80 » : un quart.)
        if (entier(100 / t)) return fois(part, 100 / t);
        if (entier(t / c)) return O("/", N(100), O("/", tout, part));
        if (entier(100 / (t / k))) return fois(O("/", N(100), N(t / k)), c / k);
        const f = simple(t);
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
      const k = pgcd(val(y), val(z));
      if (k > 1 && entier(val(x) / (val(y) / k))) return O("*", O("/", x, N(val(y) / k)), N(val(z) / k));
      return O("/", O("*", x, z), y);
    }
    return n;
  }
  const SIGNES = Object.freeze({"+": "+", "-": "−", "*": "×", "/": "÷"});
  function etapesDe(version, nombres) {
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
      if (enMinutes) { g.texte = ecrire(g.v); g.mesure = ""; }
      const mesure = somme || a.op === "*" ? g.mesure || d.mesure || "" : a.op === "/" && !d.mesure ? g.mesure || "" : "";
      const bout = (x, droite) => {
        const t = somme && mesure && !x.mesure ? dit(x.v, mesure) : x.texte;
        return droite && /^−/.test(t) ? `(${t})` : t;
      };
      const resultat = dit(v, mesure);
      if (SIGNES[a.op]) {
        // (0 + a, a × 1 : rien à dire.)
        if ((somme && d.v === 0 && a.d.v === 0) || ("*/".includes(a.op) && d.v === 1)) return g;
        if (a.op === "*" && g.v === 1) return d;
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
    const fin = visite(enFractions || duree || Object.values(mesures).some(Boolean) ? lire(version.calcul) : deTete(lire(version.calcul), nombres));
    return {lignes, fin, duree};
  }
  const DIRE_COMPARAISON = (a, b) => (a > b ? "est plus grand que" : a < b ? "est plus petit que" : "est égal à");
  function correctionDe(version, nombres, r, oui) {
    if (version.raison) return version.raison;
    const {lignes, fin, duree} = etapesDe(version, nombres);
    const lue = reponseLue(version, r);
    let texte = lignes.map(l => l.texte).join(", puis ");
    const derniere = lignes[lignes.length - 1];
    if (!texte) texte = lue;
    else if (derniere.partage) texte += ` : ${lue}`;
    else if (duree && !fin.mesure) texte += `${NB}${duree === "s" ? "s" : "min"}, soit ${lue}`;
    else texte = texte.slice(0, texte.lastIndexOf(" = ") + 3) + lue;
    if (version.ouiNon) {
      const [g, , d] = lireCondition(version.ouiNon);
      const o = Object.assign({}, nombres, {r});
      const [a, b] = [evalue(g, o), evalue(d, o)];
      const ecrit = v => reponseLue(version, v);
      texte += `. ${ecrit(a)} ${DIRE_COMPARAISON(a, b)} ${ecrit(b)} : ${oui ? "oui" : "non"}`;
    }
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
  // Ce que le schéma trouve à la place de son « ? ».
  function trouve(aide, v) {
    const parmi = (...cles) => { const k = cles.find(c => aide[c] === "?"); return k === undefined ? undefined : v[k]; };
    switch (aide.t) {
      case "parties": return aide.tout === "?" ? v.tout : v.parties[aide.parties.indexOf("?")];
      case "fleches":
      case "droite": { const i = aide.suite.findIndex(s => s.includes("?")); return i % 2 ? v.pas[i].v : v.etats[i]; }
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
  const largeurDe = (t, taille) => Array.from(String(t)).reduce((x, c) => x + (/[\s\u00a0\u202f]/.test(c) ? .3 : /[×÷−+=]/.test(c) ? .72 : /[,’]/.test(c) ? .3 : .6) * taille, 0);
  const UNITES_COURTES = /^(€|°C|kg|g|t|m|cm|mm|km|m²|cm²|L|cL|mL|min|%)$/;

  function dessiner(version, nombres, aide, numero, nombresDuDessin) {
    const mesures = mesuresDe(version);
    const o = nombresDuDessin;
    const v = resoudre(aide, o);
    // (Un pourcentage cherché : les autres nombres du schéma n'en sont pas.)
    const unite = UNITES_COURTES.test(version.unite || "") && version.unite !== "%" ? version.unite : "";
    // L'unité s'écrit à côté d'un nombre que l'énoncé donne dans cette unité
    // (« 200 g », puis une réponse en kg : pas « 200 kg »), et de la réponse.
    const avecUnite = new Set(unite ? [...version.enonce.join(" ").matchAll(/\{(\w)\}[\s\u00a0]*([^\s\u00a0.,?!:;]+)/g)].filter(m => m[2] === unite).map(m => m[1]) : []);
    const memeUnite = brut => brut === "?" || (String(brut).match(/[a-zA-Z]/g) || []).some(l => avecUnite.has(l));
    const fractions = version.unite === "fraction" || (aide.t === "parties" && aide.tout === "1");
    // La mesure d'un petit calcul (« a+b » : des minutes si a en est une).
    const mesureDe = s => {
      const lettres = String(s).match(/[a-zA-Z]/g) || [];
      return lettres.map(l => mesures[l]).find(Boolean) || "";
    };
    const deLaReponse = {h: "h", heure: "h", s: "s"}[version.unite] || "";
    const tout = JSON.stringify(aide).match(/"[^"]*"/g) || [];
    const commune = tout.map(t => (/^"[^"a-zA-Z]*[a-zA-Z]([^a-zA-Z"][^"]*)?"$/.test(t) ? mesureDe(t) : "")).find(Boolean) || deLaReponse;
    // (`+` : une durée qui s'ajoute, jamais une heure du jour, « 0 h 45 ».)
    const dire = (x, mesure, u, ajoute = false) => (mesure === "h" ? ecrireHeure(x, version.unite === "heure" && !ajoute && aide.t === "droite") : mesure === "s" ? ecrireSecondes(x)
      : fractions && !Number.isInteger(x) ? ecrireFraction(x) : version.unite === "€" && (u === "€" || !Number.isInteger(x)) ? `${prixEcrit(x)}${u ? `${NB}€` : ""}` : u ? `${ecrire(x)}${NB}${u}` : ecrire(x));
    // Un morceau : la valeur écrite, ou la case qui la cache.
    const morceau = (ecrit, valeur, {u = unite, mesure = commune, avant = "", apres = ""} = {}) => {
      const brut = typeof ecrit === "string" ? ecrit : "";
      const fraction = fractions && /^(\w+)\/(\w+)$/.exec(brut);
      const texte = `${avant}${fraction ? `${ecrire(evalue(fraction[1], o))}/${ecrire(evalue(fraction[2], o))}` : dire(valeur, mesure, u && (u !== unite || (memeUnite(brut) && !(numero && brut === "?"))) ? u : "", Boolean(avant))}${apres}`;
      if (brut === "?") return numero ? {t: "?", vu: texte, cache: 1, ensuite: true, vide: true} : Object.assign({t: "?", vu: texte, cache: 0, ensuite: true}, frappeDe(texte, valeur));
      // (Au second schéma, A : le nombre trouvé au premier. Il attend, vide :
      // l'aide ne fait pas le premier calcul.)
      if (brut === "_" || brut === "A") return {t: "?", vu: texte, cache: 1, ensuite: true, vide: true};
      return {t: texte};
    };
    // Le « ? » du schéma, un seul, se remplit pendant que l'élève tape (règle
    // de Gwenaël) : ce qui précède le nombre (« + »), les cases où il
    // s'écrit, et ce qui le suit (« kg », « parts »). Rien quand on répond
    // par oui ou par non : le nombre du schéma n'est pas la réponse.
    function frappeDe(texte, valeur) {
      if (version.ouiNon) return null;
      if (version.unite === "fraction") return {frappe: "fraction"};
      if (deLaReponse) return {frappe: deLaReponse === "h" ? [`${NB}h${NB}`, `${NB}min`] : [`${NB}min${NB}`, `${NB}s`]};
      const [, devant, , apres = ""] = /^([^\d]*?)(−?\d[\d\s,]*?)(\s*[^\d\s,].*)?$/.exec(texte);
      // (Un changement de −8 : l'élève tape aussi le signe.)
      const avant = devant.startsWith("−") && evalue(version.calcul, nombres) < 0 ? "" : devant;
      // (« Combien de minutes ? » : 1 h 50 au schéma, l'élève tape 110.)
      if (/^\s*h/.test(apres)) return {frappe: [`${NB}min`], avant, vu: `${avant}${ecrire(valeur)}${NB}min`};
      return {frappe: [apres], avant};
    }
    const mots = texte => ({t: texte});
    // Le changement porté par une flèche : « + 4 » ; ajouter −4 s'écrit
    // « − 4 », la flèche va à gauche.
    const changement = (s, p, extra) => {
      const contraire = p.v < 0 && "+-".includes(p.op);
      return morceau(s.slice(1), contraire ? -p.v : p.v, Object.assign({u: ""}, extra, {avant: `${SIGNES[contraire ? (p.op === "+" ? "-" : "+") : p.op]}${NB}`}));
    };
    // Un texte centré, rapetissé s'il ne tient pas dans `place`.
    const T = (x, y, m, {place = 0, taille = 20, ...plus} = {}) => {
      const large = [].concat(m).reduce((n, z) => n + largeurDe(z.vu !== undefined ? z.vu : z.t, taille), 0);
      return Object.assign({t: [x, y], m: [].concat(m), taille: place && large > place ? Math.max(12, Math.floor(taille * place / large)) : taille}, plus);
    };
    const nom = (texte, y, place = 84) => T(4, y, mots(texte), {place, taille: 16, ancre: "start"});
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
    let h = 100;
    let lu = "";
    switch (aide.t) {
      case "parties": {
        if (fractions) {
          // La barre coupée en parts égales : le dénominateur commun.
          const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
          const n = v.parties.map(p => enFraction(p)[1]).reduce((a, b) => a * b / pgcd(a, b), 1);
          // (Le total cherché, au-dessus de la barre.)
          const total = aide.tout === "?";
          const y = total ? 54 : 6;
          let x = 20;
          if (total) formes.push(A(22, 338, 50, true), T(180, 24, morceau("?", v.tout)));
          v.parties.forEach((p, i) => {
            const w = 320 * p / v.tout;
            formes.push(R(x, y, w, 46, aide.parties[i] === "?" ? "blanc" : TONS[i]));
            for (let k = 1; k < Math.round(p * n); k += 1) formes.push(L(x + k * 320 / (n * v.tout), y, x + k * 320 / (n * v.tout), y + 46));
            formes.push(A(x + 1, x + w - 1, y + 50), T(x + w / 2, y + 88, morceau(aide.parties[i], p), {place: Math.max(w, 34)}));
            x += w;
          });
          h = y + 98;
          lu = total ? "Des parts mises bout à bout, et leur total." : `Une barre entière coupée en ${n} parts égales.`;
          break;
        }
        const w = largeurs(v.parties, 320, v.parties.length > 3 ? 62 : v.parties.length > 2 ? 78 : 88);
        let x = 20;
        v.parties.forEach((p, i) => { formes.push(R(x, 6, w[i], 42, TONS[i]), T(x + w[i] / 2, 34, morceau(aide.parties[i], p), {place: w[i] - 8})); x += w[i]; });
        formes.push(A(22, 338, 54), T(180, 92, morceau(aide.tout, v.tout)));
        lu = `${v.parties.length} parties mises bout à bout, et leur total.`;
        break;
      }
      case "comparer": {
        const [nomG, nomP] = aide.noms || ["", ""];
        const avecTout = aide.tout !== undefined;
        const [x, l] = [92, avecTout ? 176 : 260];
        const p = borner(l * .6, 80, l - 72);
        formes.push(nom(nomG, 33), R(x, 6, l, 42), nom(nomP, 75), R(x, 48, p, 42, "orange"), R(x + p, 48, l - p, 42, "tirets"));
        formes.push(T(x + l / 2, 34, morceau(aide.grand || "_", v.grand)), T(x + p / 2, 76, morceau(aide.petit || "_", v.petit), {place: p - 8}));
        if (aide.ecart !== undefined) formes.push(T(x + p + (l - p) / 2, 76, morceau(aide.ecart, v.ecart), {place: l - p - 6}));
        if (avecTout) formes.push(V(x + l + 6, 8, 88), T(x + l + 24, 55, morceau(aide.tout, v.tout), {place: 66, ancre: "start"}));
        lu = `Deux barres, ${nomG} en haut, ${nomP} dessous, plus courte${avecTout ? ", et le total des deux" : ""}.`;
        break;
      }
      case "fois": {
        const [nomG, nomP] = aide.noms;
        const avecTout = aide.tout !== undefined;
        const [x, l] = [92, avecTout ? 176 : 260];
        const inconnu = aide.k === "?";
        const n = inconnu ? 4 : v.k;
        const w = l / n;
        const [yG, yP] = [30, 80];
        if (inconnu) formes.push(R(x, yG, l, 42), T(x + l / 2, yG + 28, morceau("?", v.k, {u: "", mesure: "", apres: `${NB}fois`})));
        else for (let i = 0; i < Math.ceil(n - 1e-9); i += 1) formes.push(R(x + i * w, yG, Math.min(w, l - i * w), 42));
        const haut = aide.grand !== undefined ? [x, l, aide.grand, v.grand] : aide.ecart !== undefined ? [x + w, l - w, aide.ecart, v.ecart] : null;
        if (haut) formes.push(A(haut[0] + 2, haut[0] + haut[1] - 2, 27, true), T(haut[0] + haut[1] / 2, 9, morceau(haut[2], haut[3]), {taille: 18}));
        formes.push(nom(nomG, yG + 27), nom(nomP, yP + 27), R(x, yP, w, 42, "orange"));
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
        ponts.slice().sort((a, b) => Math.abs(a.a - a.de) - Math.abs(b.a - b.de)).forEach((p, k, tries) => {
          const [g, d] = [Math.min(p.de, p.a), Math.max(p.de, p.a)];
          const dessous = tries.slice(0, k).filter(q => Math.min(q.de, q.a) < d - 1 && Math.max(q.de, q.a) > g + 1).map(q => q.rang);
          p.rang = dessous.length ? Math.max(...dessous) + 1 : 0;
        });
        const axe = 66 + 36 * Math.max(...ponts.map(p => p.rang));
        formes.push({f: [6, axe, 354, axe]});
        rangs.forEach(x => {
          formes.push(L(place.get(x), axe - 7, place.get(x), axe + 7, true));
          const i = etats.indexOf(x);
          if (i < 0 && nuit) { formes.push(T(place.get(x), axe + 28, mots("minuit"), {taille: 16, place: 74})); return; }
          const s = i < 0 ? "0" : aide.suite.filter((_, j) => j % 2 === 0)[etats.findIndex((y, j) => y === x && CHERCHE.has(aide.suite[2 * j])) >= 0 ? etats.findIndex((y, j) => y === x && CHERCHE.has(aide.suite[2 * j])) : i];
          formes.push(T(place.get(x), axe + 28, morceau(s, nuit && x > 1440 ? x - 1440 : x), {taille: 18, place: 74}));
        });
        ponts.forEach(({s, i, de, a, rang}) => {
          const haut = axe - 40 - 36 * rang;
          formes.push({p: [de, a, axe - 9, haut]});
        });
        ponts.forEach(({s, i, de, a, rang}) => {
          const haut = axe - 40 - 36 * rang;
          const large = largeurDe(ecrire(v.pas[i].v), 18) / 2 + 20;
          if (ponts.length > 2) formes.push({e: [(de + a) / 2 - large, haut - 24, 2 * large, 21]});
          formes.push(T((de + a) / 2, haut - 8, changement(s, v.pas[i]), {taille: 18}));
        });
        // (`noms` : qui est au premier point, qui est au dernier.)
        if (aide.noms) [etats[0], etats[etats.length - 1]].forEach((x, i) => formes.push(T(borner(place.get(x), 40, 320), axe + 50, mots(aide.noms[i]), {taille: 16, place: 110})));
        h = axe + (aide.noms ? 58 : 36);
        lu = "Une droite graduée, et un pont par changement.";
        break;
      }
      case "parts": {
        const inconnu = aide.k === "?";
        const serre = !inconnu && v.k > 8;
        const n = inconnu || serre ? 4 : v.k;
        const reste = aide.reste === undefined ? 0 : 84;
        const w = (320 - reste) / n;
        const plus = v.base !== undefined;
        for (let i = 0; i < n; i += 1) {
          const points = (inconnu || serre) && i === n - 2;
          const x = 20 + i * w;
          formes.push(R(x, 6, w, 44, points ? "blanc" : "bleu"));
          if (points) formes.push(T(x + w / 2, 34, mots("…")));
          else if (plus) formes.push(T(x + w / 2, 25, {t: dire(v.base, commune, "")}, {place: w - 6, taille: 17}), T(x + w / 2, 44, i ? {t: "+ …"} : morceau("?", v.plus, {u: "", avant: "+ "}), {place: w - 6, taille: 17}));
          else if (!CHERCHE.has(aide.part) || !i) {
            const m = morceau(aide.part, v.part);
            const etroit = largeurDe(m.vu || m.t, 20) > w - 6;
            formes.push(T(x + w / 2, 34, etroit ? morceau(aide.part, v.part, {u: ""}) : m, {place: w - 4}));
          }
        }
        if (reste) formes.push(R(20 + n * w, 6, reste, 44, "orange"), T(20 + n * w + reste / 2, 34, morceau(aide.reste, v.reste), {place: reste - 6}));
        formes.push(A(22, 338, 56), T(180, 94, morceau(aide.tout, v.tout)));
        if (inconnu || serre) formes.push(T(20 + n * w / 2, 120, inconnu ? morceau("?", v.k, {u: "", mesure: "", apres: `${NB}parts`}) : {t: `${ecrire(v.k)}${NB}parts`}, {taille: 18}));
        h = inconnu || serre ? 128 : 102;
        lu = `${inconnu ? "Des" : ecrire(v.k)} parts égales${reste ? ", et un reste" : ""}. Dessous, le tout.`;
        break;
      }
      case "fraction": {
        const n = v.n;
        const w = 320 / n;
        const inconnu = aide.prises === "?";
        const pris = inconnu ? 0 : v.k;
        for (let i = 0; i < n; i += 1) formes.push(R(20 + i * w, 44, w, 42, i < pris ? "orange" : "bleu"));
        formes.push(A(22, 338, 40, true), T(180, 20, aide.tout === undefined ? mots("le tout") : morceau(aide.tout, v.tout)));
        if (w > 34) formes.push(T(20 + w / 2, 72, morceau(aide.une || "_", v.une, {u: ""}), {place: w - 4}));
        if (inconnu) formes.push(T(180, 112, morceau("?", v.k, {u: "", mesure: "", apres: `${NB}parts sur ${ecrire(n)}${aide.prise === undefined ? "" : `, ${dire(v.prise, commune, unite)}`}`})));
        else {
          const coupe = 20 + pris * w;
          if (aide.prise !== undefined) formes.push(A(22, coupe - 2, 92), T(borner((20 + coupe) / 2, 46, 314), 130, morceau(aide.prise, v.prise)));
          if (aide.autre !== undefined) formes.push(A(coupe + 2, 338, 92), T(borner((coupe + 340) / 2, 46, 314), 130, morceau(aide.autre, v.autre)));
        }
        h = inconnu ? 120 : aide.prise === undefined && aide.autre === undefined ? 94 : 138;
        lu = `Une barre coupée en ${ecrire(n)} parts égales${inconnu ? "" : `, dont ${ecrire(pris)} en orange`}.`;
        break;
      }
      case "pourcent": {
        const w = aide.p === "?" ? 130 : borner(320 * v.k / 100, 60, 260);
        formes.push(R(20, 44, w, 42, "orange"), R(20 + w, 44, 320 - w, 42), A(22, 338, 40, true),
          T(180, 20, aide.tout === undefined ? mots("100 %") : [mots(`100${NB}% : `), morceau(aide.tout, v.tout)]),
          T(20 + w / 2, 72, morceau(aide.p, v.k, {u: "%", mesure: ""}), {place: w - 6}));
        if (aide.prise !== undefined) formes.push(A(22, 18 + w, 92), T(borner(20 + w / 2, 46, 314), 130, morceau(aide.prise, v.prise)));
        if (aide.autre !== undefined) formes.push(A(22 + w, 338, 92), T(borner(20 + w + (320 - w) / 2, 46, 314), 130, morceau(aide.autre, v.autre)));
        h = aide.prise === undefined && aide.autre === undefined ? 94 : 138;
        lu = "Une barre pour 100 %, la partie en orange.";
        break;
      }
      case "tableau": {
        const n = v.colonnes.length;
        // (Une ligne porte son unité dans son nom : « masse (kg) ».)
        const valeur = (i, j) => morceau(aide.colonnes[i][j], v.colonnes[i][j], {u: "", mesure: mesureDe(aide.colonnes.map(c => c[j]).join(" ")) || (aide.colonnes.some(c => c[j] === "?") ? deLaReponse : "")});
        const nomsLongs = Math.max(...aide.noms.map(t => largeurDe(t, 15)));
        const x0 = borner(nomsLongs + 12, 70, 132);
        if (version.double && !aide.somme) {
          // La double droite graduée (CM1, CM2) : une graduation par colonne,
          // rangées de la plus petite à la plus grande.
          const ordre = v.colonnes.map((c, i) => [c[0], i]).sort((a, b) => a[0] - b[0]);
          const ecarts = largeurs(ordre.map(([x], k) => x - (k ? ordre[k - 1][0] : 0)), 344 - x0 - 26, Math.min(62, (318 - x0) / n));
          let x = x0 + 8;
          formes.push({f: [x0, 40, 356, 40]}, {f: [x0, 76, 356, 76]}, nom(aide.noms[0], 45, x0 - 10), nom(aide.noms[1], 81, x0 - 10), L(x, 33, x, 83, true), T(x, 24, mots("0"), {taille: 17}), T(x, 104, mots("0"), {taille: 17}));
          ordre.forEach(([, i], k) => {
            x += ecarts[k];
            formes.push(L(x, 33, x, 83, true), T(x, 24, valeur(i, 0), {taille: 18, place: 66}), T(x, 104, valeur(i, 1), {taille: 18, place: 66}));
          });
          h = 112;
          lu = `Deux droites graduées ensemble : ${aide.noms.join(" et ")}.`;
          break;
        }
        const w = Math.min(86, (356 - x0) / n);
        aide.noms.forEach((t, j) => {
          formes.push(nom(t, 34 + j * 42, x0 - 10));
          v.colonnes.forEach((_, i) => formes.push(R(x0 + i * w, 6 + j * 42, w, 42, aide.colonnes[i][j] === "?" ? "blanc" : j ? "orange" : "bleu"), T(x0 + i * w + w / 2, 34 + j * 42, valeur(i, j), {place: w - 8})));
        });
        h = 96;
        lu = `Un tableau : ${aide.noms.join(" et ")}.`;
        break;
      }
      case "grille": {
        const inconnu = CHERCHE.has(aide.lignes) || CHERCHE.has(aide.colonnes);
        const [li, co] = [v.lignes, v.colonnes];
        const petit = !inconnu && li <= 8 && co <= 15 && Number.isInteger(li) && Number.isInteger(co);
        const c = petit ? Math.min(20, 220 / co, 84 / li) : 0;
        const [w, hh] = petit ? [c * co, c * li] : [190, 78];
        const x = 200 - w / 2;
        const u = {cm: "cm", m: "m", km: "km", "cm²": "cm", "m²": "m", "km²": "km"}[version.unite] || "";
        const cote = u && /[²]/.test(version.unite || "") ? {u} : u && !inconnu ? {u} : {u: inconnu ? u : ""};
        formes.push(R(x, 28, w, hh));
        if (petit) {
          for (let i = 1; i < co; i += 1) formes.push(L(x + i * c, 28, x + i * c, 28 + hh));
          for (let i = 1; i < li; i += 1) formes.push(L(x, 28 + i * c, x + w, 28 + i * c));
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
          const n = Math.min(k, 8);
          const w = 236 / n;
          for (let i = 0; i < n; i += 1) {
            formes.push(R(20 + i * w, 6, w, 44));
            if (k > 8 && i === 6) formes.push(T(20 + i * w + w / 2, 34, mots("…")));
            else if (aide.part !== undefined ? !i : false) formes.push(T(20 + i * w + w / 2, 34, morceau(aide.part, v.part, {u: ""}), {place: w - 4}));
          }
          formes.push(R(256, 6, 84, 44, "orange"), T(298, 34, aide.reste === undefined ? mots("reste") : morceau(aide.reste, v.reste, {u: ""}), {place: 76}),
            A(22, 338, 56), T(180, 94, morceau(aide.tout, v.tout, {u: ""})), T(138, 120, mots(`${ecrire(k)}${NB}parts égales`), {taille: 17}));
          h = 128;
          lu = `${ecrire(k)} parts égales et un reste.`;
          break;
        }
        const n = v.pleins;
        const serre = n > 5 || CHERCHE.has(aide.pleins) || CHERCHE.has(aide.paquets);
        const montre = serre ? 4 : n;
        const w = (320 - 96) / montre;
        for (let i = 0; i < montre; i += 1) {
          const points = serre && i === 2;
          formes.push(R(20 + i * w, 6, w, 44, points ? "blanc" : "bleu"), T(20 + i * w + w / 2, 34, points ? mots("…") : morceau("n", v.de, {u: ""}), {place: w - 6}));
        }
        const x = 20 + montre * w;
        const dernier = 96;
        const plein = dernier * borner(v.reste / v.de, .45, .55);
        formes.push(R(x, 6, plein, 44, "orange"), R(x + plein, 6, dernier - plein, 44, "tirets"));
        if (aide.reste !== undefined) formes.push(T(x + plein / 2, 34, morceau(aide.reste, v.reste, {u: ""}), {place: plein - 4}));
        if (aide.manque !== undefined) formes.push(T(x + plein + (dernier - plein) / 2, 34, morceau(aide.manque, v.manque, {u: ""}), {place: dernier - plein - 4}));
        formes.push(A(22, x + plein - 2, 56), T((20 + x + plein) / 2, 94, morceau(aide.tout, v.tout, {u: ""})));
        const compte = aide.pleins !== undefined ? morceau(aide.pleins, v.pleins, {u: "", apres: `${NB}pleins`}) : aide.paquets !== undefined ? morceau(aide.paquets, v.paquets, {u: "", apres: `${NB}en tout`}) : null;
        if (compte) formes.push(T(180, 120, compte, {taille: 18}));
        h = compte ? 128 : 102;
        lu = `Des paquets de ${ecrire(v.de)}, le dernier n’est pas plein.`;
        break;
      }
      case "barres": {
        const long = Math.max(...aide.barres.map(b => largeurDe(b.nom, 16)));
        const x0 = borner(long * 1.08 + 12, 30, 96);
        // À droite : ce que vaut une barre entière (« = 25 km », « ? »),
        // puis l'accolade et le total.
        const valeurs = v.barres.map((b, i) => {
          const vaut = aide.cherche === b.nom ? "?" : b.brut.vaut;
          return vaut === undefined ? null : morceau(vaut, v.longueurs[i], {avant: "= "});
        });
        const aCote = m => (m ? Math.min(70, largeurDe(m.vu || m.t, 18) + 10) : 0);
        const bord = 356 - (aide.tout !== undefined ? 84 : 0);
        const PLUS = 46;
        const seul = b => !b.parts && b.plus;
        const w = Math.min(76, ...v.barres.map((b, i) => (b.parts ? (bord - x0 - aCote(valeurs[i]) - (b.plus ? PLUS : 0)) / b.parts : 76)));
        const H = aide.barres.length > 2 ? 34 : 40;
        const longueurs = v.barres.map((b, i) => (seul(b) ? Math.min(bord - x0 - aCote(valeurs[i]), Math.max(90, Math.max(...v.barres.map(z => z.parts)) * w)) : b.parts * w + (b.plus ? PLUS : 0)));
        const longueur = Math.max(...longueurs);
        // (La part écrite une seule fois quand elle est cherchée, et pas à
        // côté d'une barre qui dit déjà ce qu'elle vaut.)
        const dite = v.barres.findIndex((z, i) => z.parts && !(valeurs[i] && z.parts === 1 && !z.plus && !z.moins));
        v.barres.forEach((b, i) => {
          const y = 6 + i * (H + 6);
          const s = b.brut;
          formes.push(nom(b.nom, y + H / 2 + 6, x0 - 6));
          for (let k = 0; k < b.parts; k += 1) {
            formes.push(R(x0 + k * w, y, w, H));
            const place = w - (b.moins && k === b.parts - 1 ? Math.min(44, w * .8) : 0) - 4;
            if (aide.part !== undefined && place > 16 && !(CHERCHE.has(aide.part) && (k || i !== dite))) formes.push(T(x0 + k * w + (place + 4) / 2, y + H / 2 + 7, morceau(aide.part, v.part, {u: w > 60 ? unite : ""}), {place, taille: 18}));
          }
          const x = x0 + b.parts * w;
          if (b.plus) {
            const l = aide.egales ? longueur - b.parts * w : longueurs[i] - b.parts * w;
            formes.push(R(x, y, l, H, "orange"), T(x + l / 2, y + H / 2 + 7, morceau(s.plus, b.plus, {u: b.parts ? "" : unite, avant: b.parts ? "+ " : ""}), {place: l - 4, taille: 18}));
          }
          if (b.moins) {
            const l = Math.min(44, w * .8);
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
    return {schema: figer({w: 360, h, formes, lu, nom: "Schéma", choix: Boolean(version.ouiNon || deLaReponse || version.unite === "fraction")}), valeur: trouve(aide, v)};
  }
  // Les schémas d'un énoncé, un ou deux (le premier donne « A », ou la case
  // « _ » du second), et l'équation au-dessus quand il y en a une.
  function schemasDe(version, nombres) {
    const aides = [].concat(version.aide);
    if (aides.length === 1) return [dessiner(version, nombres, aides[0], 0, nombres).schema];
    const premier = dessiner(version, nombres, aides[0], 1, nombres);
    return [premier.schema, dessiner(version, nombres, aides[1], 0, Object.assign({}, nombres, {A: premier.valeur})).schema];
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
      : a.tout !== undefined ? "J’enlève l’écart : il reste deux barres égales." : a.grand === "?" ? "Je cherche la barre la plus longue." : "Je cherche la barre la plus courte."),
    fois: a => (a.k === "?" ? "Je cherche combien de petites barres dans la grande." : a.tout === "?" ? "Je compte toutes les petites barres."
      : a.tout !== undefined || a.ecart !== undefined && a.ecart !== "?" ? "Je cherche d’abord ce que vaut une petite barre."
        : a.grand === "?" ? "La grande barre vaut plusieurs fois la petite." : a.ecart === "?" ? "L’écart, c’est les petites barres en plus." : "Je partage la grande barre en parts égales."),
    fleches: a => (a.suite[0] === "?" ? "Je remonte les flèches : je fais le contraire." : a.suite[a.suite.length - 1] === "?" ? "Je suis les flèches, dans l’ordre." : "Je cherche ce qui manque entre le début et la fin."),
    droite: a => (a.suite[0] === "?" ? "Je recule sur la droite depuis la fin." : a.suite[a.suite.length - 1] === "?" ? "J’avance sur la droite, un pont à la fois." : "Je cherche la longueur du pont."),
    parts: a => (a.k === "?" ? "Je cherche combien de parts dans le tout." : a.reste !== undefined && a.reste !== "?" && a.tout !== "?" ? "J’enlève d’abord le reste, puis je partage."
      : a.tout === "?" ? "Les parts sont égales. Je cherche le tout." : a.reste === "?" ? "Je calcule toutes les parts, puis ce qui reste." : "Je partage le tout en parts égales."),
    fraction: a => (a.prises === "?" ? "Je cherche combien vaut une part, puis combien de parts." : "Je cherche d’abord combien vaut une part."),
    pourcent: () => "100 %, c’est le tout.",
    tableau: a => (a.colonnes.some(c => c[0] === "1") ? "Je cherche d’abord pour 1." : a.somme ? (a.colonnes[2].includes("?") ? "J’ajoute les deux premières colonnes." : "J’enlève une colonne à l’autre.") : "Je multiplie, ou je divise, les deux lignes par le même nombre."),
    grille: a => (a.total === "?" ? "Je compte des lignes toutes pareilles." : "Je partage en lignes égales."),
    arbre: () => "Pour chaque choix, je compte tous les choix suivants.",
    paquets: () => "Je fais des paquets pleins, puis je regarde ce qui reste.",
    barres: a => (a.egales ? "J’enlève la même chose des deux côtés." : "Je cherche d’abord ce que vaut une part."),
    dit: () => ""
  });
  const rappelDe = version => { const a = [].concat(version.aide); return RAPPELS[a[a.length - 1].t](a[a.length - 1]); };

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
    const phrases = version.enonce.map(p => phraseEcrite(p, nombres).replace(/ (?=[?!:;»€])/g, NB).replace(/« /g, `«${NB}`));
    const u = version.unite || "";
    let oui = null;
    if (version.ouiNon === "oui" || version.ouiNon === "non") oui = version.ouiNon === "oui";
    else if (version.ouiNon) { const [g, op, d] = lireCondition(version.ouiNon); const o = Object.assign({}, nombres, {r}); oui = COMPARER[op](evalue(g, o), evalue(d, o)); }
    const aRemplir = oui !== null ? CASE : u === "h" || u === "heure" ? `${CASE} h ${CASE} min` : u === "s" ? `${CASE} min ${CASE} s`
      : u === "fraction" ? `${CASE}/${CASE}` : u ? `${CASE} ${u}` : CASE;
    const pret = {
      n, v, j, cle, type, phrases, aRemplir, texte: `${phrases.join(" ")} ${aRemplir}`.replace(/ /g, " "),
      court: `P${n};${v + 1};${j + 1}`, unite: u, resultat: r, oui,
      // Ce que l'élève tape : un nombre ; deux cases (heures, minutes) ; une
      // fraction ; 1 pour oui, 2 pour non.
      reponse: oui !== null ? (oui ? 1 : 2) : r,
      cases: oui === null && (u === "h" || u === "heure" || u === "s") ? [Math.floor(r / 60), r % 60] : null,
      nomsDesCases: u === "s" ? ["les minutes", "les secondes"] : ["les heures", "les minutes"],
      ecrite: oui !== null ? "" : u === "fraction" ? ecrireFraction(r) : u === "€" && !Number.isInteger(r) ? prixEcrit(r) : "",
      lue: oui !== null ? (oui ? "oui" : "non") : reponseLue(version, r),
      correction: correctionDe(version, nombres, r, oui), rappel: rappelDe(version)
    };
    // (Les schémas ne se dessinent que quand on les regarde.)
    let schemas = null;
    Object.defineProperty(pret, "schemas", {enumerable: false, get() { if (!schemas) schemas = Object.freeze(schemasDe(version, nombres)); return schemas; }});
    Object.defineProperty(pret, "equation", {enumerable: false, value: version.equation ? {ligne: equationDe(version, nombres), lettre: LETTRES[version.lettre || "x"]} : null});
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
    evalue, resoudre, trouve, enonce, deCourt, deTexte, carte, apres, brouiller, melange, ecrire, ecrireHeure
  });
});
