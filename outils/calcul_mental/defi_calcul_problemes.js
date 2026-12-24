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
    return `. ${ecrit(a)} ${DIRE_COMPARAISON(a, b)} ${ecrit(b)} : ${oui ? "oui" : "non"}`;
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
  const largeurDe = (t, taille) => Array.from(String(t)).reduce((x, c) => x + (/[\s\u00a0\u202f]/.test(c) ? .3 : /[×÷−+=]/.test(c) ? .72 : /[,’.()|]/.test(c) ? .4 : /[mwMW%€]/.test(c) ? .95 : /[ijltf]/.test(c) ? .45 : /[A-ZÉÀ]/.test(c) ? .76 : .69) * taille, 0);
  const UNITES_COURTES = /^(€|°C|kg|g|t|m|cm|mm|km|m²|cm²|L|cL|mL|min|%)$/;

  // (`place` : où commence la barre et ce qu'elle mesure ; deux schémas
  // d'un même énoncé gardent la même échelle, voir schemasDe.)
  const PLEINE = Object.freeze({x: 20, w: 320});
  function dessiner(version, nombres, aide, numero, nombresDuDessin, {x: X, w: W} = PLEINE) {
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
      if (deLaReponse) return {frappe: valeur < 60 && version.unite !== "heure" ? [deLaReponse === "h" ? `${NB}min` : `${NB}s`] : deLaReponse === "h" ? [`${NB}h${NB}`, `${NB}min`] : [`${NB}min${NB}`, `${NB}s`]};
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
    // Le nom d'une barre ou d'une ligne ne passe jamais sous le dessin : trop
    // long, il s'écrit sur deux lignes.
    const NOM = 15;
    const lignesDuNom = (texte, place) => {
      const bouts = String(texte).split(/ |(?<=-)/);
      if (largeurDe(texte, NOM) <= place || bouts.length < 2) return [texte];
      const coupes = bouts.slice(1).map((_, i) => [bouts.slice(0, i + 1).join(" ").replace(/- /g, "-"), bouts.slice(i + 1).join(" ")]);
      return coupes.sort((a, b) => Math.max(...a.map(t => largeurDe(t, NOM))) - Math.max(...b.map(t => largeurDe(t, NOM))))[0];
    };
    const nom = (texte, y, place = 84) => {
      const lignes = lignesDuNom(texte, place);
      return lignes.map((t, i) => T(4, lignes.length > 1 ? y - 8 + 16 * i : y, mots(t), {place, taille: NOM, ancre: "start"}));
    };
    // La place à laisser pour des noms, entre `bas` et `haut`.
    const placeDesNoms = (noms, bas, haut) => borner(Math.max(...noms.map(t => Math.max(...lignesDuNom(t, bas - 8).map(l => largeurDe(l, NOM))))) + 14, bas, haut);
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
    const sorties = cases => cases.filter(c => c.m && largeurDe(c.m.vu || c.m.t, 14) > c.w - 5);
    function rangee(cases, y, H, dessus = true, taille = 20) {
      const dehors = sorties(cases);
      cases.filter(c => c.m && !dehors.includes(c)).forEach(c => formes.push(T(c.x + c.w / 2, y + H / 2 + 7, c.m, {place: c.w - 5, taille})));
      const place = dehors.map(c => ({c, l: largeurDe(c.m.vu || c.m.t, 16) + 8, au: c.x + c.w / 2}));
      place.forEach((z, i) => { z.au = Math.max(z.au, z.l / 2 + 2, i ? place[i - 1].au + (place[i - 1].l + z.l) / 2 : 0); });
      for (let i = place.length - 1; i >= 0; i -= 1) place[i].au = Math.min(place[i].au, i === place.length - 1 ? 358 - place[i].l / 2 : place[i + 1].au - (place[i + 1].l + place[i].l) / 2);
      // (Une case qui attend, vide : pas de trait vers rien.)
      place.forEach(({c, au}) => formes.push(...(c.m.vide ? [] : [L(c.x + c.w / 2, dessus ? y : y + H, au, dessus ? y - 6 : y + H + 6, true)]), T(au, dessus ? y - 10 : y + H + 21, c.m, {taille: 16})));
    }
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
          let x = X;
          if (total) formes.push(A(X + 2, X + W - 2, 50, true), T(X + W / 2, 24, morceau("?", v.tout)));
          long(v.tout, aide.tout, X, W);
          v.parties.forEach((p, i) => {
            const w = long(p, aide.parties[i], x, W * p / v.tout);
            formes.push(R(x, y, w, 46, aide.parties[i] === "?" ? "blanc" : TONS[i]));
            for (let k = 1; k < Math.round(p * n); k += 1) formes.push(L(x + k * W / (n * v.tout), y, x + k * W / (n * v.tout), y + 46));
            formes.push(A(x + 1, x + w - 1, y + 50), T(x + w / 2, y + 88, morceau(aide.parties[i], p), {place: Math.max(w, 34)}));
            x += w;
          });
          h = y + 98;
          lu = total ? "Des parts mises bout à bout, et leur total." : `Une barre entière coupée en ${n} parts égales.`;
          break;
        }
        const w = largeurs(v.parties, W, MINI);
        let x = X;
        const cases = v.parties.map((p, i) => { const c = {x, w: long(p, aide.parties[i], x, w[i]), m: morceau(aide.parties[i], p)}; x += w[i]; return c; });
        long(v.tout, aide.tout, X, W);
        const y = sorties(cases).length ? 30 : 6;
        cases.forEach((c, i) => formes.push(R(c.x, y, c.w, 42, TONS[i])));
        rangee(cases, y, 42);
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
        formes.push(...nom(nomG, 33), R(x, 6, l, 42), ...nom(nomP, 75), R(x, 48, p, 42, "orange"), R(x + p, 48, l - p, 42, "tirets"));
        formes.push(T(x + l / 2, 34, morceau(aide.grand || "_", v.grand)));
        const cases = [{x, w: p, m: morceau(aide.petit || "_", v.petit)}, {x: x + p, w: l - p, m: aide.ecart === undefined ? null : morceau(aide.ecart, v.ecart)}];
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
        const reste = aide.reste === undefined || !v.reste ? 0 : long(v.reste, aide.reste, X, Math.max(MINI, W * v.reste / v.tout));
        long(v.tout, aide.tout, X, W);
        // (Beaucoup de parts, ou on ne sait pas combien : les premières, « … »,
        // la dernière. Chacune garde sa vraie longueur.)
        const w = long(v.part, aide.part, X, Math.max(MINI, (W - reste) / v.k));
        const coupee = (inconnu || serre) && v.k > 1;
        const [avant, apres] = !coupee ? [v.k, 0] : !Number.isInteger(v.k) || v.k < 3 ? [1, 0] : v.k < 4 ? [1, 1] : [2, 1];
        const fin = X + W - reste;
        const parts = Array.from({length: Math.ceil(avant - 1e-9)}, (_, i) => X + i * w).concat(apres ? [fin - w] : []);
        const cases = plus ? [] : parts.filter((_, i) => !i || !CHERCHE.has(aide.part)).map(x => ({x, w, m: morceau(aide.part, v.part)}));
        // (Trop étroites : l'unité s'enlève, puis une seule est dite, dehors.)
        if (sorties(cases).length) cases.forEach(c => { c.m = morceau(aide.part, v.part, {u: ""}); });
        if (sorties(cases).length) { cases.length = 1; cases[0].m = morceau(aide.part, v.part); }
        if (reste) cases.push({x: fin, w: reste, m: morceau(aide.reste, v.reste)});
        const y = sorties(cases).length ? 30 : 6;
        parts.forEach((x, i) => {
          formes.push(R(x, y, w, 44, "bleu"));
          if (plus) formes.push(T(x + w / 2, y + 19, {t: dire(v.base, commune, "")}, {place: w - 6, taille: 17}), T(x + w / 2, y + 38, i ? {t: "+ …"} : morceau("?", v.plus, {u: "", avant: "+ "}), {place: w - 6, taille: 17}));
        });
        if (coupee) {
          const [g, d] = [X + avant * w, fin - apres * w];
          formes.push(R(g, y, d - g, 44, "blanc"), T((g + d) / 2, y + 28, mots("…")));
        }
        if (reste) formes.push(R(fin, y, reste, 44, "orange"));
        rangee(cases, y, 44);
        formes.push(A(X + 2, X + W - 2, y + 50), T(borner(X + W / 2, 46, 314), y + 88, morceau(aide.tout, v.tout)));
        if (inconnu || serre) formes.push(T(borner((X + fin) / 2, 60, 300), y + 114, inconnu ? morceau("?", v.k, {u: "", mesure: "", apres: `${NB}parts`}) : {t: `${ecrire(v.k)}${NB}parts`}, {taille: 18}));
        h = y + (inconnu || serre ? 122 : 96);
        lu = `${inconnu ? "Des" : ecrire(v.k)} parts égales${aide.reste === undefined ? "" : ", et un reste"}. Dessous, le tout.`;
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
          formes.push({f: [x0, 40, 356, 40]}, {f: [x0, 76, 356, 76]}, ...nom(aide.noms[0], 45, x0 - 8), ...nom(aide.noms[1], 81, x0 - 10), L(x, 33, x, 83, true), T(x, 24, mots("0"), {taille: 17}), T(x, 104, mots("0"), {taille: 17}));
          ordre.forEach(([, i], k) => {
            x += ecarts[k];
            long(ordre[k][0], aide.colonnes[i][0], x0 + 8, x - x0 - 8);
            formes.push(L(x, 33, x, 83, true), T(x, 24, valeur(i, 0), {taille: mini > (318 - x0) / n ? 15 : 17, place: 66}), T(x, 104, valeur(i, 1), {taille: mini > (318 - x0) / n ? 15 : 17, place: 66}));
          });
          h = 112;
          lu = `Deux droites graduées ensemble : ${aide.noms.join(" et ")}.`;
          break;
        }
        const w = Math.min(86, (356 - x0) / n);
        aide.noms.forEach((t, j) => {
          formes.push(...nom(t, 34 + j * 42, x0 - 10));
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
          return vaut === undefined ? null : morceau(vaut, v.longueurs[i], {avant: "= "});
        });
        const aCote = m => (m ? Math.min(70, largeurDe(m.vu || m.t, 18) + 10) : 0);
        const bord = 356 - (aide.tout !== undefined ? 84 : 0);
        // Une même échelle pour toutes : la part, ce qui s'ajoute, ce qui
        // s'enlève. (Un bout trop petit s'élargit juste assez pour se lire.)
        const BOUT = 5 + Math.max(17, ...v.barres.flatMap(b => [b.parts ? b.plus : 0, b.moins]).filter(Boolean).map(x => largeurDe(`+ ${dire(x, commune, "")}`, 12)));
        const valeurDe = b => b.parts * v.part + b.plus;
        const echelle = Math.min(...v.barres.map((b, i) => (bord - x0 - aCote(valeurs[i]) - (b.plus && b.parts ? BOUT : 0)) / valeurDe(b)), 110 / v.part);
        // (Une part cherchée garde la place de son « ? ».)
        const w = long(v.part, aide.part, x0, Math.max(aide.part === "?" ? 28 : MINI, v.part * echelle));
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
            if (aide.part !== undefined && place > 16) formes.push(T(x0 + k * w + (place + 4) / 2, y + H / 2 + 7, morceau(aide.part, v.part, {u: w > 60 ? unite : ""}), {place, taille: 18}));
          }
          const x = x0 + b.parts * w;
          if (b.plus) {
            const l = aide.egales ? longueur - b.parts * w : longueurs[i] - b.parts * w;
            formes.push(R(x, y, l, H, "orange"), T(x + l / 2, y + H / 2 + 7, morceau(s.plus, b.plus, {u: b.parts ? "" : unite, avant: b.parts ? "+ " : ""}), {place: l - 4, taille: 18}));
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
        noms.forEach((c, i) => { c.y = bas + 76 + (serres && i % 2 ? 16 * Math.max(...noms.map(z => z.lignes.length)) : 0); });
        const fond = Math.max(...noms.map(c => c.y + 16 * (c.lignes.length - 1)));
        noms.forEach((c, i) => {
          c.lignes.forEach((t, k) => formes.push(T(c.x, c.y + 16 * k, mots(t), {place: 2 * Math.min(c.x, 360 - c.x) - 2, taille: NOM})));
          if (c.cherche) formes.push(T(c.x, fond + 22, morceau("?", v.longueurs[v.barres.indexOf(barres[i])]), {taille: 19}));
        });
        dehors.forEach(b => formes.push(T(b.x + b.w / 2, bas + 27, b.m, {place: b.w + 6, taille: 13})));
        h = fond + 6 + (aide.cherche ? 22 : 0);
        lu = `Le total en haut. Dessous, ${bouts.length} morceaux bout à bout${manque.length ? ", après avoir ajouté ce qui manque" : ""}.`;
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
    return {schema: figer({w: 360, h, formes, lu, nom: "Schéma", longs: longs.filter(z => z.v !== undefined && Number.isFinite(z.v)), choix: Boolean(version.ouiNon || deLaReponse || version.unite === "fraction")}), valeur: trouve(aide, v)};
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
  function schemasSimples(version, nombres, aides) {
    if (aides.length === 1) return [dessiner(version, nombres, aides[0], 0, nombres).schema];
    const premier = dessiner(version, nombres, aides[0], 1, nombres);
    const suite = Object.assign({}, nombres, {A: premier.valeur});
    // Deux rectangles de même contenu (6 lignes de 20, 8 lignes de 15) : une
    // seule échelle, l'un est plus large, l'autre plus haut.
    if (aides.every(a => a.t === "grille")) {
      const [a, b] = [resoudre(aides[0], nombres), resoudre(aides[1], suite)];
      const echelle = [190 / Math.max(a.colonnes, b.colonnes), 78 / Math.max(a.lignes, b.lignes)];
      return aides.map((aide, i) => dessiner(version, nombres, Object.assign({}, aide, {echelle}), i ? 0 : 1, i ? suite : nombres).schema);
    }
    let [un, deux] = [premier, dessiner(version, nombres, aides[1], 0, suite)].map(d => d.schema);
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
      un = dessiner(version, nombres, aides[0], 1, nombres, {x: PLEINE.x, w: w1}).schema;
      deux = dessiner(version, nombres, aides[1], 0, suite, {x: x2, w: w2}).schema;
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
    // Une durée de moins d'une heure se tape en minutes seules : « □ min »,
    // jamais « 0 h 48 min » ; de même « □ s ».
    const u = (version.unite === "h" || version.unite === "s") && r < 60 ? {h: "min", s: "s seules"}[version.unite] : version.unite || "";
    let oui = null;
    if (version.ouiNon === "oui" || version.ouiNon === "non") oui = version.ouiNon === "oui";
    else if (version.ouiNon) { const [g, op, d] = lireCondition(version.ouiNon); const o = Object.assign({}, nombres, {r}); oui = COMPARER[op](evalue(g, o), evalue(d, o)); }
    const aRemplir = oui !== null ? CASE : u === "h" || u === "heure" ? `${CASE} h ${CASE} min` : u === "s" ? `${CASE} min ${CASE} s`
      : u === "s seules" ? `${CASE} s` : u === "fraction" ? `${CASE}/${CASE}` : u ? `${CASE} ${u}` : CASE;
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
