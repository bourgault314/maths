// Épreuves de soroban — le tirage des feuilles (26/12/2026).
// Tout vient de la fédération japonaise 日本珠算連盟 (shuzan.jp) : le tableau des
// kyu et les feuilles modèles, relues une à une. Le détail, les sources et ce qui
// est à nous : _sources/epreuves-soroban/PRECISIONS.md.
// Un nombre à virgule est un entier et un nombre de décimales : {n, d} vaut
// n ÷ 10^d. Les calculs sont faits en entiers (BigInt), jamais à la virgule.
(function (racine, fabrique) {
  const api = fabrique();
  if (typeof module === "object" && module.exports) module.exports = api;
  else racine.MATHSGO_EPREUVES_SOROBAN = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const KYU = [
    {cle: "10", nom: "10e kyu", jp: "十級"}, {cle: "9", nom: "9e kyu", jp: "九級"}, {cle: "8", nom: "8e kyu", jp: "八級"},
    {cle: "7", nom: "7e kyu", jp: "七級"}, {cle: "6", nom: "6e kyu", jp: "六級"}, {cle: "5", nom: "5e kyu", jp: "五級"},
    {cle: "4", nom: "4e kyu", jp: "四級"}, {cle: "p3", nom: "pré-3e kyu", jp: "準三級"}, {cle: "3", nom: "3e kyu", jp: "三級"},
    {cle: "p2", nom: "pré-2e kyu", jp: "準二級"}, {cle: "2", nom: "2e kyu", jp: "二級"}, {cle: "p1", nom: "pré-1er kyu", jp: "準一級"},
    {cle: "1", nom: "1er kyu", jp: "一級"}
  ];
  // Au boulier. colonnes : [combien, nombres, chiffres], soustractions par colonne
  // (colonnes 3, 5, 7 et 9). fois / divise : [combien, chiffres du 1er, chiffres du
  // 2e] — en division, le diviseur puis le résultat. virgules : combien, par
  // moitié (sans unité, puis en euros).
  const BOULIER = {
    "10": {colonnes: [[10, 5, 2]], moins: 1, fois: [[20, 2, 1]], divise: null, minutes: 20, seuil: 60},
    "9": {colonnes: [[10, 5, 2]], moins: 1, fois: [[20, 2, 1]], divise: null, minutes: 20, seuil: 120},
    "8": {colonnes: [[10, 8, 2]], moins: 2, fois: [[10, 3, 1]], divise: [[10, 1, 2]], minutes: 20, seuil: 120},
    "7": {colonnes: [[10, 10, 2]], moins: 3, fois: [[10, 2, 2]], divise: [[10, 1, 3]], minutes: 20, seuil: 120},
    "6": {colonnes: [[10, 10, 3]], moins: 4, fois: [[10, 2, 3], [10, 3, 2]], divise: [[20, 2, 2]], minutes: 30, seuil: 210},
    "5": {colonnes: [[10, 10, 4]], moins: 4, fois: [[16, 3, 3], [2, 4, 2], [2, 2, 4]], divise: [[10, 3, 2], [10, 2, 3]], minutes: 30, seuil: 210},
    "4": {colonnes: [[10, 10, 5]], moins: 4, fois: [[16, 4, 3], [2, 5, 2], [2, 3, 4]], divise: [[16, 3, 3], [2, 2, 4], [2, 4, 2]], minutes: 30, seuil: 210},
    "p3": {colonnes: [[5, 10, 5], [5, 10, 6]], moins: 4, fois: [[16, 4, 3], [2, 5, 2], [2, 3, 4]], divise: [[16, 3, 3], [2, 2, 4], [2, 4, 2]], virgules: 3, minutes: 30, seuil: 240},
    "3": {colonnes: [[10, 10, 6]], moins: 4, fois: [[16, 4, 3], [2, 5, 2], [2, 3, 4]], divise: [[16, 3, 3], [2, 2, 4], [2, 4, 2]], virgules: 5, minutes: 30, seuil: 240},
    "p2": {colonnes: [[10, 10, 7]], moins: 4, fois: [[16, 4, 4], [2, 5, 3], [2, 3, 5]], divise: [[16, 3, 4], [2, 2, 5], [2, 4, 3]], virgules: 5, minutes: 30, seuil: 240},
    "2": {colonnes: [[10, 10, 8]], moins: 4, fois: [[16, 5, 4], [2, 4, 5], [2, 6, 3]], divise: [[16, 4, 4], [2, 3, 5], [2, 5, 3]], virgules: 5, minutes: 30, seuil: 240},
    "p1": {colonnes: [[10, 10, 9]], moins: 4, fois: [[16, 5, 5], [2, 6, 4], [2, 4, 6]], divise: [[16, 4, 5], [2, 3, 6], [2, 5, 4]], virgules: 5, minutes: 30, seuil: 240},
    "1": {colonnes: [[10, 10, 10]], moins: 4, fois: [[16, 6, 5], [2, 5, 6], [2, 7, 4]], divise: [[16, 5, 5], [2, 4, 6], [2, 6, 4]], virgules: 5, minutes: 30, seuil: 240}
  };
  // De tête. chiffres : un nombre, ou la liste des largeurs mêlées dans la colonne.
  // moins : dans les colonnes 3, 5, 7, 9 de chaque dizaine, dès 10 nombres.
  const DEBUT = {colonnes: [[15, 3, 1], [15, 4, 1], [20, 5, 1]], fois: null, divise: null};
  const TETE = {
    "10": {...DEBUT, seuil: 250}, "9": {...DEBUT, seuil: 300}, "8": {...DEBUT, seuil: 350}, "7": {...DEBUT, seuil: 400},
    "6": {colonnes: [[20, 5, [2, 1, 1, 1, 1]]], fois: [[30, 2, 1]], divise: [[30, 1, 2]], seuil: 400},
    "5": {colonnes: [[20, 5, [2, 2, 2, 1, 1]]], fois: [[30, 2, 1]], divise: [[30, 1, 2]], seuil: 400},
    "4": {colonnes: [[20, 5, 2]], fois: [[30, 2, 1]], divise: [[30, 1, 2]], seuil: 400},
    "p3": {colonnes: [[10, 5, 2], [10, 5, 3]], fois: [[15, 2, 1], [15, 3, 1]], divise: [[15, 1, 2], [15, 1, 3]], ordre: true, seuil: 400},
    "3": {colonnes: [[20, 5, 3]], fois: [[30, 3, 1]], divise: [[30, 1, 3]], seuil: 400},
    "p2": {colonnes: [[10, 5, 3], [10, 7, 3]], fois: [[15, 3, 1], [15, 2, 2]], divise: [[15, 1, 3], [15, 2, 2]], ordre: true, seuil: 400},
    "2": {colonnes: [[20, 7, 3]], fois: [[30, 2, 2]], divise: [[30, 2, 2]], seuil: 400},
    "p1": {colonnes: [[10, 7, 3], [10, 10, 3]], fois: [[15, 2, 2], [8, 2, 3], [7, 3, 2]], divise: [[15, 2, 2], [8, 2, 3], [7, 3, 2]], ordre: true, seuil: 400},
    "1": {colonnes: [[20, 10, 3]], fois: [[15, 3, 2], [15, 2, 3]], divise: [[15, 2, 3], [15, 3, 2]], seuil: 400}
  };
  const EPREUVES = {boulier: BOULIER, tete: TETE};
  const AVEC_PROBLEMES = ["p3", "3", "p2", "2", "p1", "1"];
  const PARTIES = ["colonnes", "fois", "divise"];
  const NUMERO_MIN = 10000, NUMERO_MAX = 99999, FEUILLES_MAX = 30;

  // ------------------------------------------------------------- le hasard
  function mulberry32(graine) {
    let t = graine >>> 0;
    return () => {
      t = (t + 0x6d2b79f5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Une feuille = son numéro + l'épreuve + le kyu + la partie : la même feuille
  // ressort toujours, et une partie ne dépend pas des autres.
  function hasardDe(texte) {
    let h = 2166136261;
    for (let i = 0; i < texte.length; i += 1) h = Math.imul(h ^ texte.charCodeAt(i), 16777619);
    const r = mulberry32(h);
    for (let i = 0; i < 4; i += 1) r();
    return r;
  }
  const entre = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const parmi = (r, l) => l[Math.floor(r() * l.length)];
  function melanger(l, r) {
    const m = l.slice();
    for (let i = m.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
    return m;
  }
  // Un nombre de k chiffres, tous différents, comme sur les feuilles japonaises.
  function nombre(r, k, {fin = true, un = true} = {}) {
    for (;;) {
      const c = melanger([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], r).slice(0, k);
      if (c[0] === 0 || (!un && k === 2 && c[0] === 1 && c[1] === 0) || (!fin && c[k - 1] === 0) || (!un && k === 1 && c[0] === 1)) continue;
      return Number(c.join(""));
    }
  }

  // ------------------------------------------------------------- les nombres à virgule
  const DIX = k => 10n ** BigInt(k);
  function simple(n, d) { while (d > 0 && n % 10 === 0) { n /= 10; d -= 1; } return {n, d}; }
  // Arrondi à k décimales de N ÷ D (BigInt). Le 5 monte ; null quand il tombe pile
  // sur un 5 tout seul : on ne pose pas une question qui dépend d'une convention.
  function arrondi(N, D, k) {
    const x = N * DIX(k), q = x / D, reste = (x % D) * 2n;
    if (reste === D) return null;
    return {v: simple(Number(reste > D ? q + 1n : q), k), exact: reste === 0n};
  }
  const valeur = x => x.n / 10 ** x.d;

  // ------------------------------------------------------------- les colonnes
  function colonne(r, nombres, chiffres, moins) {
    for (;;) {
      const largeurs = Array.isArray(chiffres) ? melanger(chiffres, r) : Array(nombres).fill(chiffres);
      const l = [];
      while (l.length < nombres) { const x = nombre(r, largeurs[l.length]); if (!l.includes(x)) l.push(x); }
      if (moins) melanger(Array.from({length: nombres - 3}, (_, i) => i + 2), r).slice(0, moins).forEach(i => { l[i] = -l[i]; });
      let s = 0;
      if (l.every(x => (s += x) > 0)) return {termes: l, resultat: {n: s, d: 0}};
    }
  }
  function colonnes(r, regle) {
    const sortie = [];
    regle.colonnes.forEach(([combien, nombres, chiffres]) => {
      for (let i = 0; i < combien; i += 1) {
        const place = sortie.length % 10;
        const avec = [2, 4, 6, 8].includes(place);
        const moins = !avec ? 0 : regle.moins || (nombres >= 10 ? 4 : 0);
        sortie.push(colonne(r, nombres, chiffres, moins));
      }
    });
    return sortie;
  }

  // ------------------------------------------------------------- × et ÷
  const profils = (r, plan, ordre) => {
    const l = plan.flatMap(([combien, a, b]) => Array(combien).fill([a, b]));
    return ordre ? l : melanger(l, r);
  };
  // Les plus petits nombres, tous d'un même chiffre d'un côté : chaque chiffre
  // revient à peu près autant.
  function suiteDeChiffres(r, combien) {
    const l = [];
    while (l.length < combien) l.push(...melanger([2, 3, 4, 5, 6, 7, 8, 9], r));
    return melanger(l.slice(0, combien), r);
  }
  function cle(c) { return `${c.a.n}/${c.a.d}/${c.b.n}/${c.b.d}`; }

  function fois(r, la, lb, chiffre) {
    const a = nombre(r, la, {un: false}), b = lb === 1 ? chiffre : nombre(r, lb, {un: false});
    return {a: {n: a, d: 0}, b: {n: b, d: 0}, resultat: {n: a * b, d: 0}};
  }
  // Sans unité : une virgule à l'un des deux nombres, ou aux deux ; le résultat
  // au millième.
  function foisVirgule(r, la, lb) {
    for (;;) {
      const a = nombre(r, la, {fin: false}), b = nombre(r, lb, {fin: false});
      const da = parmi(r, [0, 0, 1, 2, la, la, la + 1]);
      const db = parmi(r, [0, 1, 2, lb, lb, lb + 1]);
      if (da + db === 0) continue;
      const x = arrondi(BigInt(a) * BigInt(b), DIX(da + db), 3);
      if (!x || valeur(x.v) < 0.1 || (da >= la && db >= lb && r() < 0.6)) continue;
      return {a: {n: a, d: da}, b: {n: b, d: db}, resultat: x.v, arrondi: !x.exact};
    }
  }
  // En euros : un prix entier, un nombre à virgule ; le résultat à l'euro.
  function foisEuros(r, la, lb) {
    for (;;) {
      const a = nombre(r, la), b = nombre(r, lb, {fin: false}), db = parmi(r, [1, 2, lb, lb, lb + 1]);
      const x = arrondi(BigInt(a) * BigInt(b), DIX(db), 0);
      if (!x || valeur(x.v) < 10) continue;
      return {a: {n: a, d: 0}, b: {n: b, d: db}, resultat: x.v, arrondi: !x.exact, euros: true};
    }
  }
  function divise(r, ld, lq, chiffre) {
    const b = ld === 1 ? chiffre : nombre(r, ld, {un: false}), q = nombre(r, lq, {un: false});
    return {a: {n: b * q, d: 0}, b: {n: b, d: 0}, resultat: {n: q, d: 0}};
  }
  // Juste : le résultat a une à trois décimales, ou la virgule est au diviseur. À
  // arrondir : la division ne finit pas, et le résultat au millième garde ses
  // chiffres (0,126965 ÷ 0,389 ≈ 0,326 sur la feuille japonaise).
  function diviseVirgule(r, ld, lq, aArrondir) {
    for (;;) {
      const b = nombre(r, ld, {fin: false}), q = nombre(r, lq, {fin: false});
      const db = parmi(r, [0, 1, 2, ld, ld, ld + 1]);
      const dq = aArrondir ? (lq < 3 ? 2 : 3) : parmi(r, [0, 1, 2, 3, 3]);
      if (db + dq === 0) continue;
      const a = simple(b * q + (aArrondir ? entre(r, -4, 4) : 0), db + dq);
      if (a.d === 0) continue;
      const x = arrondi(BigInt(a.n) * DIX(db), BigInt(b) * DIX(a.d), 3);
      if (!x || x.exact === Boolean(aArrondir) || valeur(x.v) < 0.1) continue;
      return {a, b: {n: b, d: db}, resultat: x.v, arrondi: !x.exact};
    }
  }
  function diviseEuros(r, ld, lq, aArrondir) {
    for (let essai = 0; ; essai += 1) {
      const b = nombre(r, ld, {fin: false}), db = parmi(r, [1, 2, ld, ld, ld + 1]);
      let q = nombre(r, lq), a;
      if (aArrondir) a = Math.round(b * q / 10 ** db);
      else {
        // Le résultat tombe juste : le prix doit être entier.
        let pas = 10 ** db;
        for (const p of [2, 5]) for (let i = 0; i < db && b % p ** (i + 1) === 0; i += 1) pas /= p;
        const bas = Math.ceil(10 ** (lq - 1) / pas), haut = Math.floor((10 ** lq - 1) / pas);
        if (haut < bas) continue;
        q = pas * entre(r, bas, haut);
        a = b * q / 10 ** db;
        if (lq > 2 && q % 1000 === 0) continue;
      }
      if (!Number.isInteger(a) || a < 2) continue;
      const x = arrondi(BigInt(a) * DIX(db), BigInt(b), 0);
      if (!x || x.exact === Boolean(aArrondir) || x.v.n < 10) continue;
      return {a: {n: a, d: 0}, b: {n: b, d: db}, resultat: x.v, arrondi: !x.exact, euros: true};
    }
  }

  function operations(r, regle, quoi) {
    const plan = regle[quoi];
    if (!plan) return [];
    const liste = profils(r, plan, regle.ordre), n = liste.length, vus = new Set(), sortie = [];
    const chiffres = suiteDeChiffres(r, n);
    // Dès le pré-3e kyu : la première moitié sans unité, la seconde en euros, avec
    // le même nombre de virgules dans chacune ; en division, deux arrondis au plus.
    const euros = regle.minutes === 30 && n === 20;
    const virgule = new Set(), rond = new Set();
    if (regle.virgules) [0, 10].forEach(debut => {
      const places = melanger([1, 2, 3, 4, 5, 6, 7, 8, 9], r).slice(0, regle.virgules);
      places.forEach((p, i) => { virgule.add(debut + p); if (i < (regle.virgules > 3 ? 2 : 1)) rond.add(debut + p); });
    });
    liste.forEach(([a, b], i) => {
      const prix = euros && i >= 10;
      for (;;) {
        let c;
        if (!virgule.has(i)) c = quoi === "fois" ? fois(r, a, b, chiffres[i]) : divise(r, a, b, chiffres[i]);
        else if (quoi === "fois") c = prix ? foisEuros(r, a, b) : foisVirgule(r, a, b);
        else c = prix ? diviseEuros(r, a, b, rond.has(i)) : diviseVirgule(r, a, b, rond.has(i));
        if (vus.has(cle(c))) continue;
        vus.add(cle(c));
        if (prix) c.euros = true;
        sortie.push(c);
        break;
      }
    });
    return sortie;
  }

  // ------------------------------------------------------------- les problèmes
  // Dix problèmes du commerce et de la vie courante, en trois niveaux. Un énoncé
  // rend {texte, resultat, unite, arrondi ("au centime"…), calcul}. Les nombres sont
  // choisis pour que la réponse soit juste ou s'arrondisse sans hésiter.
  const S = "\u202f", I = "\u00a0";
  function ecrire(x) {
    const s = String(Math.abs(x.n)).padStart(x.d + 1, "0");
    const e = s.slice(0, s.length - x.d).replace(/\B(?=(\d{3})+(?!\d))/g, S);
    return (x.n < 0 ? "−" : "") + e + (x.d ? "," + s.slice(-x.d) : "");
  }
  const e = n => ecrire({n, d: 0});
  const prixDe = c => (c % 100 === 0 ? e(c / 100) : ecrire({n: c, d: 2})) + I + "€"; // en centimes
  const v = (n, d) => ecrire(simple(n, d));
  // N ÷ D arrondi à k décimales ; recommence si l'arrondi est ambigu.
  const rep = (N, D, k) => arrondi(BigInt(N), BigInt(D), k);

  const MODELES = [
    // --- niveau 1 : pré-3e et 3e kyu
    [1, "achat", r => { const q = entre(r, 12, 48), p = entre(r, 115, 985); const a = parmi(r, ["cahier", "ananas", "savon", "pot de confiture"]);
      return {texte: `Un ${a} coûte ${prixDe(p)}. Combien coûtent ${q} ${a.replace(/^(cahier|savon|pot)/, "$1s")} ?`, x: rep(q * p, 100, 2), unite: "€", calcul: `${e(q)} × ${v(p, 2)}`}; }],
    [1, "remise", r => { const p = entre(r, 24, 98) * 10, t = parmi(r, [15, 20, 25, 30, 35, 40]);
      return {texte: `Un vélo à ${e(p)}${I}€ est vendu avec ${t}${I}% de réduction. Quel est son nouveau prix ?`, x: rep(p * (100 - t), 100, 2), unite: "€", calcul: `${e(p)} × ${v(100 - t, 2)}`}; }],
    [1, "part", r => { const t = entre(r, 12, 88), n = entre(r, 12, 96) * 25; if (n * t % 100) return null;
      return {texte: `Un collège compte ${e(n)} livres. Les romans en font ${t}${I}%. Combien y a-t-il de romans ?`, x: rep(n * t, 100, 0), unite: "romans", calcul: `${e(n)} × ${v(t, 2)}`}; }],
    [1, "moyenne", r => { const l = Array.from({length: 4}, () => entre(r, 1205, 4980)); const s = l.reduce((a, b) => a + b); if (s % 4) return null;
      return {texte: `Un musée reçoit ${e(l[0])}, ${e(l[1])}, ${e(l[2])} et ${e(l[3])} visites en quatre mois. Combien cela fait-il par mois, en moyenne ?`, x: rep(s, 4, 0), unite: "visites", calcul: `${e(s)} ÷ 4`}; }],
    [1, "vitesse", r => { const d = entre(r, 145, 890), h = parmi(r, [25, 35, 45]); const x = rep(d * 10, h, 1);
      return {texte: `Une voiture parcourt ${d}${I}km en ${v(h, 1)}${I}heures. Quelle est sa vitesse moyenne, au dixième de km/h ?`, x: d * 10 / h > 60 && d * 10 / h < 125 ? x : null, unite: "km/h", calcul: `${d} ÷ ${v(h, 1)}`}; }],
    [1, "kilo", r => { const g = entre(r, 12, 98) * 25, p = entre(r, 120, 1890); if (g % 1000 === 0) return null;
      return {texte: `Des letchis sont à ${prixDe(p)} le kilo. Combien coûtent ${v(g, 3)}${I}kg ? Arrondis au centime.`, x: rep(p * g, 100000, 2), unite: "€", calcul: `${v(p, 2)} × ${v(g, 3)}`}; }],
    [1, "unité", r => { const q = entre(r, 12, 65), p = entre(r, 135, 990); 
      return {texte: `${q} mètres de ruban coûtent ${prixDe(q * p)}. Quel est le prix d’un mètre ?`, x: rep(q * p, q * 100, 2), unite: "€", calcul: `${v(q * p, 2)} ÷ ${q}`}; }],
    [1, "partage", r => { const q = entre(r, 13, 48), n = entre(r, 125, 960);
      return {texte: `On range ${e(q * n)} mangues dans ${q} caisses, autant dans chacune. Combien de mangues par caisse ?`, x: rep(n, 1, 0), unite: "mangues", calcul: `${e(q * n)} ÷ ${q}`}; }],
    [1, "monnaie", r => { const a = entre(r, 12, 39), p = entre(r, 145, 985), b = parmi(r, [200, 300, 400, 500]); if (a * p >= b * 100 || a * p < b * 50) return null;
      return {texte: `On achète ${a} tickets à ${prixDe(p)} l’un et on donne ${b}${I}€. Combien rend-on ?`, x: rep(b * 100 - a * p, 100, 2), unite: "€", calcul: `${b} − ${a} × ${v(p, 2)}`}; }],
    [1, "intérêts", r => { const c = entre(r, 12, 96) * 100, t = parmi(r, [15, 20, 25, 30, 35]), a = entre(r, 2, 6);
      return {texte: `On place ${e(c)}${I}€ à ${v(t, 1)}${I}% par an, sans remettre les intérêts. Combien rapporte ce placement en ${a} ans ?`, x: rep(c * t * a, 1000, 2), unite: "€", calcul: `${e(c)} × ${v(t, 3)} × ${a}`}; }],
    [1, "hausse", r => { const p = entre(r, 150, 980) * 2, t = parmi(r, [5, 10, 15, 25]);
      return {texte: `Un loyer de ${e(p)}${I}€ augmente de ${t}${I}%. Quel est le nouveau loyer ?`, x: rep(p * (100 + t), 100, 2), unite: "€", calcul: `${e(p)} × ${v(100 + t, 2)}`}; }],
    // --- niveau 2 : pré-2e et 2e kyu
    [2, "devise", r => { const c = entre(r, 1050, 1250), n = entre(r, 120, 980) * 5;
      return {texte: `1${I}€ vaut ${v(c, 3)}${I}$. Combien d’euros obtient-on pour ${e(n)}${I}$ ? Arrondis au centime.`, x: rep(n * 1000, c, 2), unite: "€", calcul: `${e(n)} ÷ ${v(c, 3)}`}; }],
    [2, "taux de hausse", r => { const a = entre(r, 12, 96) * 100, t = entre(r, 12, 88) * 5; const b = a + a * t / 1000; if (!Number.isInteger(b)) return null;
      return {texte: `Une ville passe de ${e(a)} à ${e(b)} habitants. De quel pourcentage sa population a-t-elle augmenté ?`, x: rep(t, 10, 1), unite: "%", calcul: `(${e(b)} − ${e(a)}) ÷ ${e(a)}`}; }],
    [2, "prix de départ", r => { const p = entre(r, 48, 960) * 5, t = parmi(r, [12, 15, 20, 25, 30, 35, 40]); if (p * (100 - t) % 100) return null;
      return {texte: `Après une réduction de ${t}${I}%, un ordinateur coûte ${e(p * (100 - t) / 100)}${I}€. Combien coûtait-il avant ?`, x: rep(p, 1, 0), unite: "€", calcul: `${e(p * (100 - t) / 100)} ÷ ${v(100 - t, 2)}`}; }],
    [2, "intérêts en jours", r => { const c = entre(r, 12, 96) * 500, t = entre(r, 15, 48), j = entre(r, 35, 290);
      return {texte: `On emprunte ${e(c)}${I}€ à ${v(t, 1)}${I}% par an, pendant ${j} jours. Combien d’intérêts paie-t-on ? Prends 365 jours par an et arrondis au centime.`, x: rep(c * t * j, 365000, 2), unite: "€", calcul: `${e(c)} × ${v(t, 3)} × ${j} ÷ 365`}; }],
    [2, "marge", r => { const a = entre(r, 120, 980), t = parmi(r, [25, 30, 35, 40, 45, 60]), m = parmi(r, [5, 10, 15, 20]);
      return {texte: `Un magasin achète un meuble ${e(a)}${I}€. Il fixe son prix en ajoutant ${t}${I}%, puis le vend avec ${m}${I}% de réduction. À quel prix le vend-il ? Arrondis au centime.`, x: rep(a * (100 + t) * (100 - m), 10000, 2), unite: "€", calcul: `${e(a)} × ${v(100 + t, 2)} × ${v(100 - m, 2)}`}; }],
    [2, "TVA", r => { const p = entre(r, 1250, 98500), t = parmi(r, [85, 21]);
      return {texte: `Un article coûte ${prixDe(p)} hors taxe. La taxe est de ${v(t, 1)}${I}%. Quel est le prix taxe comprise ? Arrondis au centime.`, x: rep(p * (1000 + t), 100000, 2), unite: "€", calcul: `${v(p, 2)} × ${v(1000 + t, 3)}`}; }],
    [2, "miles", r => { const n = entre(r, 125, 980);
      return {texte: `Un mile vaut 1,609${I}km. Combien de miles y a-t-il dans ${n}${I}km ? Arrondis au dixième.`, x: rep(n * 1000, 1609, 1), unite: "miles", calcul: `${n} ÷ 1,609`}; }],
    [2, "consommation", r => { const d = entre(r, 145, 890), c = entre(r, 45, 82), p = entre(r, 1455, 1890);
      return {texte: `Une voiture consomme ${v(c, 1)}${I}L pour 100${I}km. L’essence est à ${v(p, 3)}${I}€ le litre. Combien coûte un trajet de ${d}${I}km ? Arrondis au centime.`, x: rep(d * c * p, 1000000, 2), unite: "€", calcul: `${d} × ${v(c, 3)} × ${v(p, 3)}`}; }],
    [2, "partage inégal", r => { const a = entre(r, 2, 5), b = entre(r, 3, 7), u = entre(r, 125, 890); if (a === b) return null;
      return {texte: `Deux associations se partagent ${e((a + b) * u)}${I}€ : la première reçoit ${a} parts, la seconde ${b} parts. Combien reçoit la première ?`, x: rep(a * u, 1, 0), unite: "€", calcul: `${e((a + b) * u)} ÷ ${a + b} × ${a}`}; }],
    [2, "densité", r => { const s = entre(r, 145, 985), n = entre(r, 125, 890) * 100;
      return {texte: `Une île de ${s}${I}km² compte ${e(n)} habitants. Combien cela fait-il d’habitants par km² ? Arrondis à l’unité.`, x: rep(n, s, 0), unite: "hab./km²", calcul: `${e(n)} ÷ ${s}`}; }],
    // --- niveau 3 : pré-1er et 1er kyu
    [3, "intérêts composés", r => { const c = entre(r, 12, 96) * 1000, t = entre(r, 12, 48), a = entre(r, 2, 3);
      return {texte: `On place ${e(c)}${I}€ à ${v(t, 1)}${I}% par an. Chaque année, les intérêts s’ajoutent à la somme. Combien a-t-on au bout de ${a} ans ? Arrondis au centime.`, x: rep(BigInt(c) * BigInt(1000 + t) ** BigInt(a), 1000n ** BigInt(a), 2), unite: "€", calcul: `${e(c)} × ${v(1000 + t, 3)}${a === 2 ? "²" : "³"}`}; }],
    [3, "deux remises", r => { const p = entre(r, 1250, 9850) * 10, a = parmi(r, [10, 15, 20, 25, 30]), b = parmi(r, [5, 8, 12]);
      return {texte: `Une cuisine à ${e(p / 10)}${I}€ est soldée à −${a}${I}%, puis encore à −${b}${I}% sur le nouveau prix. Combien coûte-t-elle ? Arrondis au centime.`, x: rep(p / 10 * (100 - a) * (100 - b), 10000, 2), unite: "€", calcul: `${e(p / 10)} × ${v(100 - a, 2)} × ${v(100 - b, 2)}`}; }],
    [3, "prix hors taxe", r => { const p = entre(r, 12500, 985000), t = parmi(r, [85, 21]);
      return {texte: `Une machine coûte ${prixDe(p)}, taxe de ${v(t, 1)}${I}% comprise. Quel est son prix hors taxe ? Arrondis au centime.`, x: rep(p * 1000, 100 * (1000 + t), 2), unite: "€", calcul: `${v(p, 2)} ÷ ${v(1000 + t, 3)}`}; }],
    [3, "capital à placer", r => { const i = entre(r, 125, 980), t = entre(r, 15, 48);
      return {texte: `Quelle somme faut-il placer à ${v(t, 1)}${I}% pour toucher ${e(i)}${I}€ d’intérêts en un an ? Arrondis à l’euro.`, x: rep(i * 1000, t, 0), unite: "€", calcul: `${e(i)} ÷ ${v(t, 3)}`}; }],
    [3, "devises", r => { const n = entre(r, 125, 980) * 1000, y = entre(r, 14550, 18450), f = parmi(r, [15, 20, 25]);
      return {texte: `1${I}€ vaut ${v(y, 2)} yens. Une banque change ${e(n)} yens et garde ${v(f, 1)}${I}% de la somme en euros. Combien donne-t-elle ? Arrondis au centime.`, x: rep(n * 100 * (1000 - f), y * 1000, 2), unite: "€", calcul: `${e(n)} ÷ ${v(y, 2)} × ${v(1000 - f, 3)}`}; }],
    [3, "mélange", r => { const a = entre(r, 12, 48), b = entre(r, 12, 48), p = entre(r, 850, 2450), q = entre(r, 850, 2450);
      return {texte: `On mélange ${a}${I}kg de café à ${prixDe(p)} le kilo et ${b}${I}kg de café à ${prixDe(q)} le kilo. Quel est le prix d’un kilo du mélange ? Arrondis au centime.`, x: Math.abs(p - q) > 150 && a !== b ? rep(a * p + b * q, 100 * (a + b), 2) : null, unite: "€", calcul: `(${a} × ${v(p, 2)} + ${b} × ${v(q, 2)}) ÷ ${a + b}`}; }],
    [3, "bénéfice", r => { const a = entre(r, 250, 980), k = entre(r, 65, 240), t = parmi(r, [32, 35, 38, 45, 48]);
      return {texte: `Un magasin achète ${k} lampes pour ${e(a * k)}${I}€ et revend chacune ${t}${I}% plus cher. Quel est son bénéfice total ? Arrondis au centime.`, x: rep(a * k * t, 100, 2), unite: "€", calcul: `${e(a * k)} × ${v(t, 2)}`}; }],
    [3, "baisse en pour cent", r => { const a = entre(r, 12500, 98500), b = Math.round(a * entre(r, 55, 92) / 100) + entre(r, 1, 9);
      return {texte: `La production passe de ${e(a)} à ${e(b)} tonnes. De quel pourcentage a-t-elle baissé ? Arrondis au dixième.`, x: rep((a - b) * 100, a, 1), unite: "%", calcul: `(${e(a)} − ${e(b)}) ÷ ${e(a)}`}; }]
  ];
  const NIVEAU = {p3: 1, "3": 1, p2: 2, "2": 2, p1: 3, "1": 3};
  function problemes(r, kyu) {
    const niveau = NIVEAU[kyu];
    if (!niveau) return [];
    const du = k => MODELES.filter(m => m[0] === k);
    // Dix sujets différents ; trois du niveau d'avant dès le pré-2e kyu.
    const choix = niveau === 1 ? melanger(du(1), r).slice(0, 10)
      : [...melanger(du(niveau - 1), r).slice(0, 3), ...melanger(du(niveau), r).slice(0, 7)];
    return choix.map(([, sujet, faire]) => {
      for (;;) { const p = faire(r); if (p && p.x) return {sujet, texte: p.texte, resultat: p.x.v, unite: p.unite, calcul: p.calcul, arrondi: !p.x.exact}; }
    });
  }

  // ------------------------------------------------------------- les feuilles
  const regleDe = (epreuve, kyu) => EPREUVES[epreuve][kyu];
  function partiesDe(epreuve, kyu) {
    const g = regleDe(epreuve, kyu);
    return [...PARTIES.filter(p => g[p]), ...(epreuve === "boulier" && AVEC_PROBLEMES.includes(kyu) ? ["problemes"] : [])];
  }
  function partie(epreuve, kyu, numero, quoi, serie = 1) {
    const r = hasardDe(`${epreuve}|${kyu}|${numero}|${quoi}|${serie}`);
    const g = regleDe(epreuve, kyu);
    if (quoi === "problemes") return problemes(r, kyu);
    return quoi === "colonnes" ? colonnes(r, g) : operations(r, g, quoi);
  }
  // Les points : ceux de la fédération.
  function bareme(epreuve, kyu) {
    const g = regleDe(epreuve, kyu), nb = l => (l ? l.reduce((s, x) => s + x[0], 0) : 0);
    const points = {colonnes: 10, fois: 5, divise: 5, problemes: 10};
    const total = p => (p === "problemes" ? 10 : nb(g[p])) * points[p];
    const minutes = epreuve === "tete" ? 12 : g.minutes;
    const max = PARTIES.reduce((s, p) => s + total(p), 0);
    return {points, minutes, seuil: g.seuil, max, total, nombre: p => (p === "problemes" ? 10 : nb(g[p])), calculs: PARTIES.reduce((s, p) => s + nb(g[p]), 0)};
  }
  // Pour s'entraîner sur une partie : sa part du temps de l'épreuve, en secondes.
  // Les problèmes ont un quart d'heure.
  function secondes(epreuve, kyu, quoi) {
    if (quoi === "problemes") return 900;
    const b = bareme(epreuve, kyu);
    return Math.round(b.minutes * 60 * b.total(quoi) / b.max / 30) * 30;
  }
  // Une réponse avec son unité ; une somme qui a des centimes en montre deux.
  function reponse(c) {
    const x = c.resultat, unite = c.euros ? "€" : c.unite || "";
    const t = unite === "€" && x.d === 1 ? ecrire({n: x.n * 10, d: 2}) : ecrire(x);
    return unite ? t + I + unite : t;
  }
  const kyuDe = c => KYU.find(k => k.cle === c) || null;
  function numeroValide(n) { return Number.isInteger(n) && n >= NUMERO_MIN && n <= NUMERO_MAX; }
  const numeroSuivant = (n, i) => NUMERO_MIN + (n - NUMERO_MIN + i) % (NUMERO_MAX - NUMERO_MIN + 1);

  return {KYU, EPREUVES, PARTIES, AVEC_PROBLEMES, MODELES, NUMERO_MIN, NUMERO_MAX, FEUILLES_MAX, kyuDe, regleDe, partiesDe, partie, bareme, secondes, ecrire, reponse, valeur, numeroValide, numeroSuivant};
});
