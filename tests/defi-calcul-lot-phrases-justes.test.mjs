// Lot « phrases justes » (23/12/2026) : la phrase de méthode (première aide
// écrite de J'apprends) doit être vraie pour CHAQUE calcul de l'étoile, pas
// seulement pour l'exemple. Avant : « 4 fois 2, c'est 0 », « × 10 : un rang »
// devant × 1 000, « un seul − » devant (−8) × (−5)… Ici, chaque règle est
// recalculée à part, sur des tirages de toute l'étoile.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {RAPPELS_METHODE} = require("../outils/calcul_mental/defi_calcul_rappels.js");

const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const tirage = (cle, graines = 12) => {
  const vus = new Map();
  for (let graine = 1; graine <= graines; graine += 1) for (const genre of ["entraine", "tente"])
    CORE.genererSerie(cle, {graine, genre, total: 25}).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
};
// Chaque phrase dite sur l'étoile : (phrase, calcul écrit) ; `compte` = combien.
const chaque = (cles, verifier) => {
  for (const cle of cles) {
    let compte = 0;
    for (const c of tirage(cle)) {
      const phrase = CORE.rappelDe(c);
      if (phrase === null) continue;
      compte += 1;
      verifier(espaces(phrase), espaces(c.texte), `${cle} « ${espaces(c.texte)} » : ${espaces(phrase)}`);
    }
    assert.ok(compte > 0, `${cle} : aucune phrase`);
  }
};
const nombre = t => Number(t.replace(/ /g, "").replace(",", ".").replace("−", "-"));

test("× 10, × 100, × 1 000 et ÷ : la puissance du calcul, et le bon nombre de rangs", () => {
  const RANGS = {"d’un rang": 10, "de deux rangs": 100, "de trois rangs": 1000};
  chaque(["M2-1", "M2-2", "D2-1", "D2-2", "D2-3", "D2-4", "D3-1", "D3-2", "D3-3"], (p, t, ou) => {
    const m = p.match(/^([×÷]) ([\d ]+) : chaque chiffre (monte|descend) (d’un rang|de deux rangs|de trois rangs)/);
    if (!m) {
      assert.equal(p, "Je compte de combien de rangs chaque chiffre est monté.", ou);
      assert.match(t, /× □/, ou);
      return;
    }
    assert.equal(RANGS[m[4]], nombre(m[2]), ou);
    assert.equal(m[1] === "×", m[3] === "monte", ou);
    assert.ok(t.includes(m[1]), ou);
    assert.match(t, new RegExp(`(^|[×÷] )${m[2]}(?![ ]?\\d|,)`), ou);
  });
});

test("× 0,1, × 0,01, × 0,001 : la bonne division", () => {
  chaque(["D10-1", "D10-2"], (p, t, ou) => {
    const [, decimal, diviseur] = p.match(/^× (0,0*1), c’est ÷ ([\d ]+)\.$/);
    assert.equal(Math.round(nombre(decimal) * nombre(diviseur) * 1e6) / 1e6, 1, ou);
    assert.ok(t.includes(decimal), ou);
  });
});

test("ajouter ou enlever un nombre rond : le bon rang, et « seul le chiffre… » est vrai", () => {
  const RANG = {dizaine: 10, centaine: 100, millier: 1000};
  chaque(["A3-3", "A3-4", "A3-5"], (p, t, ou) => {
    const [, a, signe, b] = t.match(/^([\d ]+) ([+−]) ([\d ]+) = □$/), [x, y] = [nombre(a), nombre(b)];
    const [, geste, k, rang] = p.match(/J’(ajoute|enlève) (\d+) (dizaine|centaine|millier)s?/);
    assert.equal(geste === "ajoute", signe === "+", ou);
    assert.equal(Number(k) * RANG[rang], y, ou);
    const debut = p.match(/^([\d ]+), c’est (\d+) (dizaine|centaine)s?(?: et (\d+) unités?)?\./);
    if (debut) assert.equal(Number(debut[2]) * RANG[debut[3]] + Number(debut[4] || 0), x, ou);
    if (/seul le chiffre/.test(p)) {
      assert.ok(p.includes(`seul le chiffre des ${rang}s change`), ou);
      const ecart = signe === "+" ? x + y : x - y;
      const autres = n => [n % RANG[rang], Math.floor(n / RANG[rang] / 10)];
      assert.deepEqual(autres(ecart), autres(x), ou);
    }
  });
});

test("la retenue des décimaux se dit au rang où elle se fait", () => {
  chaque(["D4-3"], (p, t, ou) => {
    assert.doesNotMatch(p, /−/, ou);
    const [, a, b] = t.match(/^([\d,]+) \+ (.+) = □$/);
    const chiffres = b.includes("/") ? {10: 1, 100: 2, 1000: 3}[nombre(b.split("/")[1])] : b.split(",")[1].length;
    const detail = p.match(/^(\d+) dixièmes? \+ (\d+) dixièmes? = (\d+) dixièmes : 1 unité et (\d+) dixièmes?\.$/);
    if (detail) {
      assert.equal(chiffres, 1, ou);
      assert.equal(detail[1], a.split(",")[1][0], ou);
      assert.equal(Number(detail[1]) + Number(detail[2]), Number(detail[3]), ou);
      assert.equal(Number(detail[3]) - 10, Number(detail[4]), ou);
    } else assert.equal(p, ["", "10 dixièmes font 1 unité.", "10 centièmes font 1 dixième.", "10 millièmes font 1 centième."][chiffres], ou);
  });
});

test("les tables et les produits : l'égalité dite est juste", () => {
  const valeur = expression => expression.split(/ ([+−]) /).reduce((total, morceau, i, tous) => i % 2 ? total : total + (tous[i - 1] === "−" ? -1 : 1) * morceau.split(" × ").reduce((x, y) => x * nombre(y), 1), 0);
  chaque(["M4-3", "M8-3", "M9-2", "M5-2", "M1-12", "M3-2", "M12-1"], (p, t, ou) => {
    const zero = p.match(/^(\d+) fois (\d+), c’est (\d+)\.$/);
    if (zero) assert.equal(Number(zero[1]) * Number(zero[2]), Number(zero[3]), ou);
    if (p === "× 2, c’est le double.") assert.match(t, /(^|× )2( ×| =)/, ou);
    const egal = p.match(/^([\d ]+(?: × [\d ]+)?), c’est ([\d ]+(?: [×+−] [\d ]+)+)(?: : .*)?\.$/);
    if (egal) {
      assert.equal(valeur(egal[1]), valeur(egal[2]), ou);
      assert.ok(t.includes(egal[1]), ou);
      assert.doesNotMatch(egal[2], /\+ 0$/, ou);
    }
    const saut = p.match(/^Je compte de 25 en 25, (\d+) fois\.$/);
    if (saut) assert.match(t, new RegExp(`(^${saut[1]} × 25|25 × ${saut[1]}) = □$`), ou);
    const groupes = p.match(/^([\d ]+), c’est (\d+) (dizaine|centaine|millier)s?/);
    if (groupes) assert.equal(nombre(groupes[1]), Number(groupes[2]) * {dizaine: 10, centaine: 100, millier: 1000}[groupes[3]], ou);
  });
});

test("priorités : l'opération nommée est dans le calcul, la parenthèse d'abord s'il y en a une", () => {
  chaque(["C2-1", "C2-2", "C2-3", "C2-4", "R6-2"], (p, t, ou) => {
    const sans = t.replace(/\(−[\d,]+\)/g, "n").replace(/^−/, "");
    for (const signe of p.match(/[+×÷−]/g) || []) if (!/^Que des/.test(p)) assert.ok(sans.includes(` ${signe} `), ou);
    if (/^Que des \+/.test(p)) assert.doesNotMatch(t, /[×÷]/, ou);
    if (/^Que des ×/.test(p)) assert.doesNotMatch(sans, / [+−] /, ou);
    assert.equal(/parenthèse/.test(p), sans.includes("("), ou);
  });
});

test("relatifs : le nombre de −, et les jetons du même signe", () => {
  chaque(["R5-1"], (p, t, ou) => {
    const combien = (t.split(" = ")[0].match(/−/g) || []).length;
    assert.equal(p, combien === 2 ? "Je compte les − : deux, le produit est positif." : "Je compte les − : un seul, le produit est négatif.", ou);
  });
  chaque(["R2-1", "R6-1"], (p, t, ou) => {
    const [, a, op, b] = t.match(/^\(?(−?[\d,]+)\)? ([+−]) \(?([+−]?[\d,]+)\)? = □$/);
    const x = nombre(a), y = nombre(b.replace("+", "")) * (op === "−" ? -1 : 1);
    // (Une soustraction : ce que l'élève fait des jetons, « J’enlève 11. »,
    // ou l'écriture, « − (−7), c’est + 7. ».)
    if (op === "−") {
      assert.equal(p, /^[+−]/.test(b) ? `− (${b}), c’est ${b[0] === "−" ? "+" : "−"} ${b.slice(1)}.` : `J’enlève ${b}.`, ou);
      return;
    }
    assert.equal(p, x > 0 === y > 0 ? `Que des ${x > 0 ? "+" : "−"} : je les compte tous ensemble.` : "Un + et un − font 0 : je les enlève par paires.", ou);
  });
  chaque(["R1-1"], (p, t, ou) => { if (/je passe sous zéro/.test(p)) assert.doesNotMatch(t, /^−/, ou); });
});

test("puissances et exponentielles : la règle de l'opération posée", () => {
  chaque(["X7-3"], (p, t, ou) => {
    const bases = [...t.split(" = ")[0].matchAll(/(\d+)[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g)].map(m => m[1]);
    assert.equal(/^Même nombre/.test(p), bases[0] === bases[1], ou);
    assert.equal(/ajoute|multiplie/.test(p), t.includes("×"), ou);
  });
  chaque(["V2-1"], (p, t, ou) => {
    if (/ajoute/.test(p)) assert.match(t, / × e/, ou);
    if (/soustrais/.test(p)) assert.match(t, / ÷ e/, ou);
    if (/multiplie/.test(p)) assert.match(t, /^\(e.*\)[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+ =/, ou);
    if (/égaux/.test(p)) assert.doesNotMatch(t, / [×÷] e/, ou);
  });
});

test("même somme, même écart : ce que l'un gagne, l'autre le perd", () => {
  chaque(["C3-2", "C3-3"], (p, t, ou) => {
    if (t.split(" = ")[0].includes("+")) assert.match(p, /^Un nombre augmente de (\d+), l’autre diminue de \1 : la somme ne change pas\.$/, ou);
    else assert.doesNotMatch(p, /somme/, ou);
  });
});

test("F9-1, F9-2, F9-3 : le bon dénominateur, en parts entières", () => {
  const PARTS = {demi: 2, tiers: 3, quart: 4, cinquième: 5, sixième: 6, septième: 7, huitième: 8, neuvième: 9, dixième: 10, onzième: 11, douzième: 12, quatorzième: 14, quinzième: 15, seizième: 16, "dix-huitième": 18, vingtième: 20, "vingt-quatrième": 24, trentième: 30};
  const parts = mot => PARTS[mot] || PARTS[mot.replace(/s$/, "")] || Number.parseInt(mot, 10);
  chaque(["F9-1", "F9-2", "F9-3"], (p, t, ou) => {
    const but = Number(t.match(/\/(\d+)$/)[1]);
    const egal = p.match(/^(\d+)\/(\d+), c’est (\S+) (\S+)\.$/), tout = p.match(/^J’écris tout en (\S+)\.$/);
    if (egal) {
      assert.match(egal[3], /^\d+$/, ou);
      assert.equal(parts(egal[4]), but, ou);
      assert.notEqual(Number(egal[2]), but, `la phrase ne dit rien : ${ou}`);
      assert.equal(Number(egal[1]) * but, Number(egal[3]) * Number(egal[2]), ou);
    }
    if (tout) assert.equal(parts(tout[1]), but, ou);
  });
});

test("les phrases reprises, mot pour mot", () => {
  const dit = (cle, texte, outil) => { const p = RAPPELS_METHODE[cle]({texte: texte.replace(/(\d) (?=\d{3})/g, "$1\u00a0")}, outil); return p && espaces(p); };
  const attendu = [
    ["D13-1", "38 × 0,25 = □", "× 0,25, c’est le quart."],
    ["M13-3", "220 ÷ 8 = □", "÷ 8 : je coupe trois fois en deux."],
    ["D16-1", "21 × 4,7 est proche de □", "J’arrondis : 21 ≈ 20 et 4,7 ≈ 5."],
    ["F2-1", "1 = 2/□", "Je compte les parts : combien pour faire 1 ?"] /* (« 2 demis, c’est 1 » donnait la réponse : enlevé, oui de Gwenaël du 24/12) */,
    ["F11-4", "1/10 de □ = 2", "1 part, c’est 2."],
    ["F15-2", "8/3 ÷ 5/2 = □/□", "Diviser par une fraction, c’est multiplier par son inverse."],
    ["P8-1", "En 7 : 8, la 2e part a 5 de plus. La 1re vaut □.", "La 2e part a 1 part de plus que la 1re : 1 part = 5."],
    ["C3-1", "□ − 20 = 8 359", "Je cherche le tout."],
    ["X9-2", "2√10 = √□", null],
    ["W1-2", "‖u⃗‖ = 8, ‖v⃗‖ = 6 : (u⃗ + v⃗) · (u⃗ − v⃗) = □", null]
  ];
  for (const [cle, texte, phrase] of attendu) {
    const dites = [undefined, ...new Set(require("../outils/calcul_mental/defi_calcul_rappels.js").DONNEES[cle].map(e => e.outil))].map(o => dit(cle, texte, o));
    assert.ok(dites.includes(phrase), `${cle} « ${texte} » : ${JSON.stringify(dites)}`);
  }
});
