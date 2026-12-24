// Défi calcul, lot 3c « J'écris sur des calculs qui changent » (13/11/2026,
// décision 10 du lot 3) : J'écris tire son calcul à chaque fois, dans la
// sorte (et l'écriture) du J'écris de la leçon, jamais un calcul de la leçon
// ni un de la série. Une recette par niveau donne la consigne, les étapes et
// les dessins. Ce fichier tire des milliers de calculs par niveau et vérifie :
//  - la recette, sur le calcul de la leçon, redonne exactement son J'écris ;
//  - la sorte, l'écriture, les calculs interdits ;
//  - chaque étape est une égalité vraie, la dernière donne la réponse ;
//  - la consigne est vraie et n'écrit jamais la réponse ;
//  - le dessin : un par étape, de la même taille, rien de vert au début, ce
//    qui est trouvé reste trouvé, et aucune réponse écrite avant son étape.
// (DC3C_TIRAGES=5000 node --test … pour en tirer davantage.)

import {enX} from "./aide-defi-calcul-en-x.mjs";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = enX(require("../outils/calcul_mental/defi_calcul_core.js")); // (lot « les étoiles qui manquent » : les mêmes tirages, écrits en 𝑥)
const {part} = require("./morceaux.cjs").morceaux(10); // (un fichier long : en CI, il se partage entre 10 lancements)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const {verifier: verifierExact, evaluer: evaluerExact, ascii: asciiExact} = require("./defi-calcul-verif-exact.cjs");

const TIRAGES = Number(process.env.DC3C_TIRAGES || 1000);
const NIVEAUX = CORE.ORDRE.filter(cle => {
  const trouve = CORE.niveauDe(cle);
  // (Lot « petits problèmes » : J'apprends y va type par type, ses schémas et ses corrections sont vérifiés dans son test.)
  return trouve && trouve.niveau.apprends && !CORE.estProblemes(cle);
});
const VERT = "#147447";
const blanc = texte => String(texte).replace(/[   ]/g, " ");
const graineDe = (cle, g) => (CORE.graineDe ? CORE.graineDe(`${cle}:${g}`) : g * 2654435761) >>> 0;

// ------------------------------------------------- lire une égalité écrite

// Les nombres d'un texte (« 1 000 », « 0,75 ») en valeurs.
const NOMBRE = /\d+(?:[   ]\d{3})*(?:,\d+)?/g;
const valeurDe = texte => Number(texte.replace(/[   ]/g, "").replace(",", "."));
const nombresDe = texte => (String(texte).match(NOMBRE) || []).map(valeurDe);

// Une expression écrite (« 2 × (15 − (5 + 3)) », « 1/6 de 42 € », « double
// de 14 », « 38 dizaines ») en nombre, ou null si elle a des mots.
function evaluer(expression) {
  let t = blanc(expression)
    .replace(/double de/g, "2 ×").replace(/moitié de/g, "0,5 ×")
    .replace(/(\d+(?:,\d+)?) dizaines/g, "($1 × 10)")
    // (Lot « la 6e complète » : « 12 dixièmes », « 42 centièmes », « 35 % »,
    // « 25 % de 48 ».)
    .replace(/(\d+(?: \d{3})*) dixièmes/g, "($1 ÷ 10)").replace(/(\d+(?: \d{3})*) centièmes/g, "($1 ÷ 100)")
    .replace(/(\d+(?:,\d+)?) % de/g, "($1 ÷ 100) ×").replace(/(\d+(?:,\d+)?) %/g, "($1 ÷ 100)")
    .replace(/(\d+)\/(\d+(?: \d{3})*) de/g, "($1 / $2) ×")
    .replace(/ (g|kg|L|m|cm|€|billes|élèves)\b/g, "").replace(/ €/g, "")
    // (Lot 5e-B1 : un carré, un cube — « 7² » vaut 7 × 7.)
    .replace(/(\d+)²/g, "($1 × $1)").replace(/(\d+)³/g, "($1 × $1 × $1)");
  // (Lot 4e-B1 : toutes les puissances — « 6⁴ », « (−5)² », « 3^7 » — et la
  // racine d'un carré parfait, « √81 ».)
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  // (Lot 3e-A : les exposants négatifs — « 10⁻³ », « 10^−2 » — valent
  // 1 divisé par la puissance.)
  const puissance = (base, exp) => {
    const n = Number(String(exp).replace("−", "-"));
    if (n === 0) return "1";
    const p = `(${Array(Math.abs(n)).fill(base).join(" × ")})`;
    return n > 0 ? p : `(1 ÷ ${p})`;
  };
  // (Lot « la seconde complète » : le carré d'une racine, « (√5)² », vaut 5.)
  t = t.replace(/\(√(\d+)\)²/g, "$1");
  t = t.replace(/(\((?:−)?\d+(?:,\d+)?\)|\d+(?: \d{3})*(?:,\d+)?)(?:\^(−?\d+)|(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))/g,
    (_, base, a, b) => puissance(base, a || [...b].map(c => (c === "⁻" ? "−" : SUP.indexOf(c))).join("")))
    .replace(/√(\d+)/g, (_, n) => (Number.isInteger(Math.sqrt(n)) ? String(Math.sqrt(n)) : `√${n}`));
  if (/[a-zA-Zéèàù?√]/.test(t)) return null;
  const jetons = t.match(/\d+(?: \d{3})*(?:,\d+)?|[()+−×÷/]/g);
  if (!jetons || jetons.join("").replace(/ /g, "") !== t.replace(/ /g, "")) return null;
  let i = 0;
  const lire = () => {
    const j = jetons[i++];
    if (j === "(") { const v = somme(); i += 1; return v; }
    // (Lot 5e-A2 : un nombre négatif, « −3 + 8 », « 5 + (−8) ».)
    if (j === "−") return -lire();
    return valeurDe(j);
  };
  const fraction = () => {
    let v = lire();
    while (jetons[i] === "/") { i += 1; v /= lire(); }
    return v;
  };
  const produit = () => {
    let v = fraction();
    while (jetons[i] === "×" || jetons[i] === "÷") { const op = jetons[i++]; const w = fraction(); v = op === "×" ? v * w : v / w; }
    return v;
  };
  const somme = () => {
    let v = produit();
    while (jetons[i] === "+" || jetons[i] === "−") { const op = jetons[i++]; const w = produit(); v = op === "+" ? v + w : v - w; }
    return v;
  };
  const v = somme();
  return i === jetons.length ? v : null;
}
const proches = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
// Une égalité (« a = b = c ») vraie : chaque membre lisible a la même valeur.
// (Lot « les manques du collège » : les étapes des dix étoiles — comparer
// avec une case < = >, « Dans 14,07, les dixièmes : □ », l'encadrement
// « 18,0 < 18,089 < □ », la proportionnalité « 4 → 20 ; 20 → □ »… — relues
// par le vérificateur indépendant ; null pour une autre étoile.)
const ETOILES_DES_MANQUES = /^(?:N1|N2|P7|M15)-\d+$|^F11-4$/;
// (Lot « retouches », v24, 𝑥² = a : « Un positif : 𝑥 = □ », « Un négatif :
// 𝑥 = □ » — les deux cases du schéma ; le nombre est une solution, du bon
// signe.)
const etapeMemeCarre = (etape, calcul) => {
  const m = /^Un (positif|négatif) : 𝑥 = □$/u.exec(blanc(etape.texte));
  if (!m || !Array.isArray(calcul.attendus)) return null;
  const v = Number(etape.reponse);
  return (m[1] === "positif" ? v > 0 : v < 0) && calcul.attendus.some(a => CORE.memeNombre(a, v));
};
// (« Le signe du produit : □ » : + ou −, recompté sur le calcul, où chaque
// « − » d'une multiplication ou d'une division est celui d'un facteur.)
const etapeSigne = (etape, calcul) => {
  if (!/^Le signe du (?:produit|quotient) : □$/.test(blanc(etape.texte))) return null;
  const negatif = (String(calcul.texte).split("=")[0].match(/−/g) || []).length % 2 === 1;
  return etape.choix.length === 2 && etape.choix.includes(etape.reponse) && CORE.choixLu(etape.texte, etape.reponse) === (negatif ? "−" : "+");
};
// (Lot « la première » : une étape des suites ou du second degré — « u₁ = 2 × 1 + 3 = □ », « □ × ? × ? = 64 »
// (les « ? » valent la case), « Δ = (−2)² − 4 × 1 × (−15) = □ » — devient « expression = □ », recalculée par le
// vérificateur indépendant.)
function etapePremiere(etape, cle) {
  if (!/^(S1|Q1)-/.test(cle)) return null;
  const r = CORE.formaterNombre(etape.reponse);
  const ecrite = etape.reponse < 0 ? `(${r})` : r;
  const t = blanc(etape.texte).replace(/^(?:[uαβΔ][₀-₉ₙ₊]*|q|r) = /u, "").replace(/\?/g, ecrite);
  const m = t.split(" = ");
  if (m.length !== 2) return null;
  if (m[1] === "□") return verifierExact({texte: `${m[0]} = □`, reponse: etape.reponse}).ok;
  if (m[0].includes("□")) return verifierExact({texte: `${m[0].replace("□", ecrite)} = □`, reponse: valeurDe(m[1].replace("−", "-"))}).ok;
  return null;
}
// (Lot « la première », B : la dérivation, l'exponentielle — une ligne de
// calcul après « ; » (« f ′(𝑥) = 3𝑥² ; 3 × (−2)² = □ »), vraie une fois
// remplie ; « f(2) = □ », « f ′(2) = □ » sur la fonction du calcul (sa
// dérivée prise à part, par une différence) ; sinon un calcul de l'étoile,
// vérifié par le vérificateur indépendant.)
// (Lot « la première », C : « 𝑥 + 6 = 𝑥 − □ » — le nombre qui va dans
// la case, au signe près ; « r² = 4 ; r = □ » — la racine ; le reste par
// le vérificateur, une case de la rangée comprise (son code, CORE.trigoLu) ;
// le mélange des évolutions, par son étoile d'origine.)
function etapePremiereC(etape, cle, calcul) {
  if (!/^(T1|W1|P9)-/.test(cle) || !calcul) return null;
  const t = blanc(etape.texte);
  let m;
  if ((m = /^([𝑥𝑦]) ([+−]) (\d+) = \1 − □$/u.exec(t))) return etape.reponse === (m[2] === "+" ? -1 : 1) * Number(m[3]);
  if ((m = /^r² = (\d+) ; r = □$/u.exec(t))) return etape.reponse * etape.reponse === Number(m[1]) && etape.reponse > 0;
  const o = calcul.origine || calcul;
  try { return verifierExact({module: o.module, niveau: o.niveau, texte: etape.texte, reponse: etape.reponse}).ok; } catch (e) { return false; }
}
function etapePremiereB(etape, cle, calcul) {
  if (/^(T1|W1|P9)-/.test(cle)) return etapePremiereC(etape, cle, calcul);
  if (!/^(V1|V2)-/.test(cle) || !calcul) return null;
  const t = blanc(etape.texte);
  const r = CORE.formaterNombre(etape.reponse);
  const ecrite = etape.reponse < 0 ? `(${r})` : r;
  const apres = t.split(" ; ").pop();
  if (apres !== t) {
    const v = egaliteVraie(apres.replace("□", ecrite));
    if (v !== null) return v;
  }
  const m = /^f( ′)?\((−?\d+)\) = □$/u.exec(t);
  const fonction = /^f\(𝑥\) = ([^;]+) ;/u.exec(blanc(calcul.texte));
  if (m && fonction) {
    const f = x => { const q = evaluerExact(asciiExact(fonction[1]).replace(/x/g, `(${x})`)); return Number(q.n) / Number(q.d); };
    const a = Number(m[2].replace("−", "-"));
    const v = m[1] ? (f(a + 1e-3) - f(a - 1e-3)) / 2e-3 : f(a);
    return Math.abs(v - etape.reponse) < 1e-4 * Math.max(1, Math.abs(v));
  }
  try { return verifierExact({module: calcul.module, niveau: calcul.niveau, texte: etape.texte, reponse: etape.reponse}).ok; } catch (e) { return false; }
}
const etapeDesManques = (etape, cle) => (ETOILES_DES_MANQUES.test(cle) ? verifierExact({texte: etape.texte, reponse: etape.reponse}).ok : null);
// (Lot « les étoiles qui manquent » : arrondir avant de calculer, « 62 ≈ □ » ; « Le dixième d’avant : □ » ;
// « 3𝑥 = 7, donc 6𝑥 − 1 = □ » passe par « 6𝑥 = □ » ; « Dans 6,34, les dixièmes : □ ».)
const etapeManquante = (etape, cle, calcul) => {
  const nb = x => Number(x.replace(/[  ]/g, "").replace(",", ".").replace("−", "-"));
  const t = blanc(etape.texte);
  let m;
  if (cle === "N2-3" && (m = t.match(/^([\d ]+) ≈ □$/))) { const p = /centaine/.test(calcul.texte) ? 100 : 10; return Math.round(nb(m[1]) / p) * p === etape.reponse; }
  if (cle === "N2-4" && (m = t.match(/^Le dixième d’(avant|après) : □$/))) { const x = nb(blanc(calcul.texte).match(/< ([\d,]+) </)[1]); return proches(etape.reponse, (Math.floor(x * 10 + 1e-9) + (m[1] === "après" ? 1 : 0)) / 10); }
  if (cle === "E4-2" && (m = t.match(/^(\d*)𝑥 = □$/u))) { const [, a, c] = blanc(calcul.texte).match(/^(\d*)𝑥 = (\d+), donc/u); return proches(etape.reponse, nb(m[1] || "1") / nb(a || "1") * nb(c)); }
  if (cle === "N1-7" && (m = t.match(/^Dans ([\d,]+), (les dixièmes|les centièmes|les unités|la partie entière) : □$/))) { const x = nb(m[1]); return Math.floor((m[2] === "les dixièmes" ? x * 10 : m[2] === "les centièmes" ? x * 100 : x) + 1e-9) % (m[2] === "la partie entière" ? 1e9 : 10) === etape.reponse; }
  return null;
};
function egaliteVraie(texte) {
  const membres = blanc(texte).split(" = ").map(evaluer);
  if (membres.some(v => v === null) || membres.length < 2) return null;
  return membres.every(v => proches(v, membres[0]));
}
// Lot 4e-B2 : les pourcentages et les équations en deux temps — « × 1,36 →
// 136 % », « × 1,36 : hausse de 36 % », « 180 augmenté de 5 % = 189 »,
// « 480 diminué de 25 % = 360 », « 3𝑥 = 40 − 13 = 27 » (le calcul du milieu
// donne le nombre de droite, et ce nombre est a fois la solution). null : pas
// une telle écriture.
function ecritureB2(texte, calcul) {
  const t = blanc(texte);
  const nb = x => valeurDe(x);
  let m;
  // (Lot 3e-B : « 𝑥 = 12 ou 𝑥 = −12 », les deux solutions de l'équation.)
  if ((m = t.match(/^𝑥 = ([−\d ,]+) ou 𝑥 = ([−\d ,]+)$/u)) && Array.isArray(calcul.attendus)) {
    const lues = [m[1], m[2]].map(x => nb(x.replace("−", "-"))).sort((u, w) => u - w);
    const voulues = [...calcul.attendus].sort((u, w) => u - w);
    return lues.every((v, i) => Math.abs(v - voulues[i]) < 1e-9);
  }
  // (Lot 3e-B : « De 40 à 30, c’est une baisse de 25 %. » — le taux retrouvé.)
  if ((m = /^De ([\d ,]+) à ([\d ,]+), c’est une (hausse|baisse) de ([\d ,]+) %\.$/.exec(t))) return proches(nb(m[1]) * (m[3] === "hausse" ? 100 + nb(m[4]) : 100 - nb(m[4])) / 100, nb(m[2]));
  if ((m = /^× ([\d ,]+) → ([\d ,]+) %$/.exec(t))) return proches(nb(m[1]) * 100, nb(m[2]));
  if ((m = /^× ([\d ,]+) : (hausse|baisse) de ([\d ,]+) %$/.exec(t))) return proches(nb(m[1]) * 100, m[2] === "hausse" ? 100 + nb(m[3]) : 100 - nb(m[3]));
  if ((m = /^([\d ,]+) (augmenté|diminué) de ([\d ,]+) % = ([\d ,]+)$/.exec(t))) return proches(nb(m[1]) * (m[2] === "augmenté" ? 100 + nb(m[3]) : 100 - nb(m[3])) / 100, nb(m[4]));
  // (Lot 3e-B : un coefficient négatif, « −9𝑥 = −70 − 20 = −90 », et 𝑥²,
  // « 𝑥² = 49 + 15 = 64 » — deux solutions opposées, leur carré.)
  if ((m = /^(−?\d*)𝑥(²?) = (.+) = ([−\d ,]+)$/.exec(t))) {
    const [milieu, fin] = [evaluer(m[3]), evaluer(m[4])];
    if (milieu === null || fin === null) return null;
    const a = m[1] === "" ? 1 : m[1] === "−" ? -1 : Number(m[1].replace("−", "-"));
    const r = Array.isArray(calcul && calcul.reponse) ? Number(calcul.reponse[0]) : Number(calcul && calcul.reponse);
    return proches(milieu, fin) && (!Number.isFinite(r) || proches(a * (m[2] ? r * r : r), fin));
  }
  // (Lot « ajouts de la 3e », Développer et réduire : « 4𝑥 × (+7) = 28𝑥 »,
  // « 4𝑥 × 𝑥 = 4𝑥² », « 28𝑥 − 6𝑥 = 22𝑥 » — une égalité de deux écritures
  // en 𝑥, vraie pour 𝑥 = 2 et pour 𝑥 = 3.)
  if (t.includes("𝑥")) {
    const avec = v => t.replace(/\(\+/g, "(").replace(/(\d)𝑥/g, "$1 × 𝑥").replace(/𝑥²/g, `(${v} × ${v})`).replace(/𝑥/g, `(${v})`);
    const vraies = [2, 3].map(v => egaliteVraie(avec(v)));
    // (Seulement « vrai » : une équation, « 3𝑥 = 27 », n'est pas une identité
    // — elle passe aux lecteurs d'après.)
    if (vraies.every(v => v === true)) return true;
  }
  return null;
}
// Lot 7e-2 (choix de Gwenaël) : la fraction d'une quantité s'écrit en mots,
// sans signe = (« Une part, c’est 50 g. », « 1/10 de 500 g, c’est 50 g. »,
// « La moitié de 14 L, c’est 7 L. ») : la phrase est vraie quand son nombre
// est la part, la moitié dite, pour le calcul `calcul`. null : pas une telle
// phrase.
function phraseVraie(texte, calcul) {
  const t = blanc(texte);
  const nb = x => valeurDe(x);
  let m;
  if (calcul.module === "H1") {
    // (Lot « heures et durées » : tout en minutes — ou en secondes —, des deux côtés.)
    const mots = {"une demi-heure": 30, "un quart d’heure": 15, "trois quarts d’heure": 45};
    const lu = u => {
      const x = blanc(u);
      const n = v => Number(v.replace(",", "."));
      let k;
      if (mots[x]) return mots[x];
      if ((k = /^([\d,]+) h(?: (\d+)(?: min)?)?$/.exec(x))) return 60 * n(k[1]) + Number(k[2] || 0);
      if ((k = /^(\d+) min (\d+) s$/.exec(x))) return 60 * Number(k[1]) + Number(k[2]);
      return (k = /^(\d+)(?: (?:min|s))?$/.exec(x)) ? Number(k[1]) : NaN;
    };
    if ((m = /^(\d+) (min|s|h) : (\d+) fois (60|24) \2$/.exec(t))) return Math.floor(Number(m[1]) / Number(m[4])) === Number(m[3]);
    if ((m = /^(?:De )?(.+?)(?: à | → )(.+) : (.+)$/.exec(t))) return Math.abs(lu(m[2]) - lu(m[1]) - lu(m[3])) < 1e-9;
    if ((m = /^(.+) ([+−]) (.+) = (.+)$/.exec(t))) {
      // (« 8 + 37 = 45 min », « 4 + 1 = 5 h » : la même unité partout.)
      const signe = m[2] === "+" ? 1 : -1;
      const nus = /^\d+$/.test(m[1]) && /^\d+$/.test(m[3]);
      return nus ? Number(m[1]) + signe * Number(m[3]) === parseInt(m[4], 10) : lu(m[1]) + signe * lu(m[3]) === lu(m[4]);
    }
    if ((m = /^(.+) = (.+)$/.exec(t))) return Math.abs(lu(m[1]) - lu(m[2])) < 1e-9;
    return null;
  }
  if ((m = /^Une part, c’est ([\d ,]+) (\S+)\.$/.exec(t)) && calcul.f3) return proches(nb(m[1]), calcul.f3.N / calcul.f3.d) && m[2] === calcul.f3.unite;
  // (Lot 7c, F4 : « Une part, c’est 50 g. », « 3/10 de 500 g, c’est 150 g. ».)
  if ((m = /^Une part, c’est ([\d ,]+) (\S+)\.$/.exec(t)) && calcul.f4) return proches(nb(m[1]), calcul.f4.N / calcul.f4.d) && m[2] === calcul.f4.unite;
  if ((m = /^(\d+)\/(\d+) de ([\d ,]+) (\S+), c’est ([\d ,]+) \4\.$/.exec(t))) return proches(nb(m[5]), nb(m[3]) * Number(m[1]) / Number(m[2]));
  if ((m = /^1\/(\d+) de ([\d ,]+) (\S+), c’est ([\d ,]+) \3\.$/.exec(t))) return proches(nb(m[4]), nb(m[2]) / Number(m[1]));
  if ((m = /^La moitié de ([\d ,]+) (\S+), c’est ([\d ,]+) \2\.$/.exec(t))) return proches(nb(m[3]), nb(m[1]) / 2);
  // (Lot « la 6e complète », « Où va la virgule ? » : « 3,7 est proche de
  // 4 » — l'arrondi à l'unité, au dixième sous 1 ; « 3,8 × 2,9 est proche de
  // 10 » — la puissance de 10 la plus proche ; « 37 × 29 = 1 073, donc 3,7 ×
  // 2,9 = 10,73 » — deux égalités vraies.)
  if ((m = /^(.+) est proche de ([\d ,]+)$/.exec(t))) {
    const v = evaluer(m[1]);
    if (v === null) return null;
    // (Lot V2b : à partir de 10, l'arrondi au premier chiffre — 32 → 30, 98 → 100.)
    const unChiffre = x => { const p = 10 ** Math.floor(Math.log10(x)); return Math.round(x / p) * p; };
    if (/^[\d ,]+$/.test(m[1])) return proches(nb(m[2]), v >= 10 ? unChiffre(v) : v >= 1 ? Math.round(v) : Math.round(v * 10) / 10);
    return proches(nb(m[2]), 10 ** Math.round(Math.log10(v)));
  }
  if ((m = /^(.+), donc (.+)$/.exec(t))) return egaliteVraie(m[1]) === true && egaliteVraie(m[2]) === true;
  // (Lot « la seconde complète » : sortir un carré, « √48 = 4√3 » — 4² × 3 = 48.)
  if ((m = /^√([\d ]+) = (\d+)√(\d+)$/.exec(t))) return nb(m[2]) ** 2 * nb(m[3]) === nb(m[1]);
  // (Lot 4e-B1 : un encadrement, « 5 < √30 < 6 » — les carrés dans l'ordre.)
  if ((m = /^([\d ,]+) < √(\d+) < ([\d ,]+)$/.exec(t))) return nb(m[1]) ** 2 < Number(m[2]) && Number(m[2]) < nb(m[3]) ** 2 && nb(m[3]) === nb(m[1]) + 1;
  // (Lot V2, « Pourcentage, décimal, proportion » : « 3 sur 10 = 30 sur 100 ».)
  if ((m = /^([\d ,]+) sur ([\d ,]+) = ([\d ,]+) sur ([\d ,]+)$/.exec(t))) return proches(nb(m[1]) / nb(m[2]), nb(m[3]) / nb(m[4]));
  if ((m = /^([\d ,]+) sur ([\d ,]+), c’est ([\d ,]+) %\.$/.exec(t))) return proches(nb(m[1]) / nb(m[2]) * 100, nb(m[3]));
  // (Lot 5e-C2a : « 4𝑥 = 28 ; 𝑥 = 7 » — l'équation, 𝑥 remplacé par la
  // réponse dans ses deux côtés.)
  if ((m = /^(.+) = (.+) ; 𝑥 = (.+)$/.exec(t))) {
    // (Lot « ajouts de la 3e » : « −5(𝑥 + 2) = 35 », « −(𝑥 − 9) = 16 » —
    // le nombre devant la parenthèse la multiplie.)
    const remplacer = cote => evaluer(cote.replace(/(\d)𝑥/g, "$1 × 𝑥").replace(/(\d)\(/g, "$1 × (").replace(/(^|[^\d)])−\(/g, "$1−1 × (").replace(/𝑥/g, `(${m[3]})`));
    const [g, d] = [remplacer(m[1]), remplacer(m[2])];
    return g === null || d === null ? null : proches(g, d);
  }
  // (Lot 5e-C2b : le calcul littéral — « 6𝑥 + 𝑥 = 7𝑥 », « 3 × 2𝑥 = 6𝑥 »,
  // « 3𝑥 + 5𝑥 = (3 + 5)𝑥 = 8𝑥 » : vraie pour 𝑥 = 2 et pour 𝑥 = 3.)
  if (/𝑥/u.test(t) && / = /.test(t) && !/;|Pour/.test(t)) {
    // (Lot 3e-B : une case signée remplie d'un positif, « (𝑥 5)² », se lit
    // « (𝑥 + 5)² » ; une parenthèse au carré, « (𝑥 − 5)² », est la
    // parenthèse fois elle-même ; « (𝑥 + 2)(𝑥 − 2) », le produit.)
    const signee = t.replace(/([𝑥²³)]) (\d)/gu, "$1 + $2");
    const carres = u => {
      let k;
      while ((k = u.search(/\)[²³]/u)) >= 0) {
        let n = 0, j = k;
        for (; j >= 0; j -= 1) { if (u[j] === ")") n += 1; if (u[j] === "(") n -= 1; if (n === 0) break; }
        if (j < 0) return u;
        const g = u.slice(j, k + 1);
        u = u.slice(0, j) + `(${u[k + 1] === "²" ? `${g} × ${g}` : `${g} × ${g} × ${g}`})` + u.slice(k + 2);
      }
      return u;
    };
    const pour = x => signee.split(" = ").map(cote => evaluer(carres(cote.replace(/(\d|\))𝑥/gu, "$1 × 𝑥").replace(/𝑥/gu, `(${x})`).replace(/(\d)\(/g, "$1 × (").replace(/\)\(/g, ") × ("))));
    const deux = [pour(2), pour(3)];
    if (deux.flat().some(v => v === null)) return null;
    return deux.every(membres => membres.every(v => proches(v, membres[0])));
  }
  // (Lot 4e-A2 : « En haut, il reste : 1 » — ce qui reste du numérateur,
  // du dénominateur, une fois les facteurs communs barrés.)
  // (Lot « la fraction simplifiée dès la 4e », 19/12 : « Au numérateur, il reste : 1 ».)
  if ((m = /^Au (numérateur|dénominateur), il reste : (\d+)$/.exec(t)) && calcul.fq) return Number(m[2]) === calcul.fq[m[1] === "numérateur" ? "haut" : "bas"];
  // (« L’inverse de 0,4 = 5/2 » : le produit des deux vaut 1.)
  if ((m = /^l’inverse de (.+) = (.+)$/.exec(t))) {
    const [a, b] = [evaluer(m[1]), evaluer(m[2])];
    return a === null || b === null ? null : proches(a * b, 1);
  }
  // (Lot « décomposition en deux cases » : « Dans la table de 7, juste avant
  // 51 : 49 » — le plus grand multiple de 7 qui ne dépasse pas 51.)
  if ((m = /^Dans la table de (\d+), juste avant (\d+) : (\d+)$/.exec(t))) {
    const [d, a, x] = [m[1], m[2], m[3]].map(Number);
    return x % d === 0 && x <= a && a - x < d;
  }
  return null;
}
const avecReponse = (texte, reponse, ecrite = null) => (blanc(texte).includes("□/□") && ecrite
  // (Lot 6 « fraction à deux cases » : « 3 × □/□ = 2 » → « 3 × 2/3 = 2 ».)
  ? blanc(texte).replace("□/□", ecrite)
  : blanc(texte).replace(CORE.CASE, CORE.formaterNombre(reponse).replace(/[  ]/g, " ")));

// -------------------------------------------------------------- les dessins

function nombresDuDessin(svg) {
  const nombres = new Set();
  for (const [, texte] of svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)) {
    const net = texte.replace(/[   ]/g, "").replace(/^[+−×÷-]/, "");
    if (/^\d+(,\d+)?$/.test(net)) nombres.add(Number(net.replace(",", ".")));
    const resultat = net.match(/=(\d+(,\d+)?)$/);
    if (resultat) nombres.add(Number(resultat[1].replace(",", ".")));
  }
  return nombres;
}
const vertsDe = svg => (svg.match(new RegExp(`(fill|stroke)="${VERT}"`, "g")) || []).length;
const viewBox = svg => svg.match(/viewBox="([^"]+)"/)[1];
// Les fractions et les décimaux de F1 : une graduation (« 1 », « 0,2 ») n'est
// pas une réponse écrite trop tôt — leur contrôle est à part.
const FRACTIONS = new Set(["F1", "F2", "F3", "F5", "F6", "F8", "F4", "F9", "F11", "F7", "F12", "F13", "F15"]); // (lot 4e-A2 : les fractions × et ÷)

function verifierDessins(cle, calcul, ecris) {
  const id = cle.split("-")[0];
  assert.equal(ecris.dessins.length, ecris.etapes.length + 1, `${cle} ${calcul.texte} : un dessin avant la première étape, puis un par étape`);
  // (La flèche d'un vecteur, dessinée au-dessus de sa lettre : deux tspan
  // sans couleur dans le morceau, ils ne comptent pas.)
  const sansFleches = svg => svg.replace(/<tspan dx="[^"]*" dy="[^"]*" font-size="[^"]*">→<\/tspan>/g, "").replace(/<tspan dx="[^"]*" dy="[^"]*">([^<]*)<\/tspan>/g, "$1");
  const svgs = ecris.dessins.map(image => sansFleches(AIDES.dessinerImage(image)));
  const taille = viewBox(svgs[0]);
  svgs.forEach((svg, k) => assert.equal(viewBox(svg), taille, `${cle} ${calcul.texte} : le dessin ${k} a la taille du premier`));
  const revele = AIDES.dessinerImage(ecris.solution.image);
  assert.equal(viewBox(revele), taille, `${cle} ${calcul.texte} : la réponse donnée a la même taille`);
  // (Lot 3e-B : « J'enlève 4 de chaque côté : » est une consigne écrite en vert,
  // comme sur la planche des équations — ce n'est pas un morceau trouvé.)
  // (Lot « ajouts de la 3e » : « Tout d’un côté : » de 𝑥² = a, par la factorisation, aussi.)
  const consignesVertes = (svgs[0].match(/de chaque côté :|Tout d’un côté :/g) || []).length * 2;
  // (Lot « la seconde » : la phrase d'en-tête du dessin, écrite en vert —
  // « Je pars de 100. », « 3 paquets de 2 : … » — une ligne d'un seul
  // morceau, sans nombre trouvé ; « Distances : intervalles », l'intervalle
  // en vert sur la droite, ses bornes en « ? ».)
  // (Lot « la seconde complète » : G1 aussi ; un en-tête avec un exposant, « 𝑥² = 18 : … » de E2-5, tous ses morceaux en vert.)
  const enTete = /^(X8|X9|R7|E2|L3|P6|G1|S1|Q1|V1|V2|T1|W1|P9|E4)-/.test(cle) /* (lot « la première » ; B : V1, V2 ; C : T1, W1, P9) */ ? (svgs[0].match(new RegExp(`<text [^>]*fill="${VERT}">(?:<tspan[^>]*fill="${VERT}">[^<]*</tspan>)+</text>`, "g")) || []).reduce((n, t) => n + vertsDe(t), 0) : 0;
  // (T1 : « π, c'est 180° ; π/4, c'est ? °. », la ligne d'en-tête garde son « ? » jusqu'à la première étape.)
  const enTeteAngle = /^T1-/.test(cle) ? (svgs[0].match(/<text [^>]*>(?:<tspan[^>]*>[^<]*<\/tspan>)+<\/text>/g) || []).filter(t => /180°/.test(t) && />\?</.test(t)).reduce((n, t) => n + vertsDe(t), 0) : 0;
  const intervalle = cle === "R7-2" ? (svgs[0].match(new RegExp(`<(line|path)[^>]*stroke="${VERT}"`, "g")) || []).length : 0;
  // (Lot « soustraction en ligne », planche N12 : « 80, c’est 70 + 10. », la consigne du calcul en ligne, en vert.)
  const consigneEnLigne = /class="dc-decimaux-en-ligne"/.test(svgs[0]) ? (svgs[0].match(/>[^<]*c’est [^<]*<\/text>/g) || []).length : 0;
  assert.equal(vertsDe(svgs[0]) - consignesVertes - enTete - enTeteAngle - intervalle - consigneEnLigne - (cle === "E4-3" ? 1 : 0) /* (le sens, donné avant l’étape : « 𝑥 ⩾ ? ») */, 0, `${cle} ${calcul.texte} : rien de vert avant la première étape`);
  assert.notEqual(svgs[svgs.length - 1], svgs[0], `${cle} ${calcul.texte} : le dessin se remplit`);
  svgs.forEach((svg, k) => {
    if (k > 0) assert.ok(vertsDe(svg) >= vertsDe(svgs[k - 1]), `${cle} ${calcul.texte} : le dessin ${k} perd un morceau trouvé`);
  });
  // (Lot 5e-A2 : la droite graduée écrit ses graduations — c'est l'outil.)
  // (Lot 5e-B2 : la table de multiplication écrit tous ses nombres — c'est l'outil, on y cherche.)
  // (Lot 4e-B1 : la droite des carrés écrit ses carrés — c'est l'outil.)
  // (Lot 5e-C1 : les lignes de multiples et les trois droites écrivent leurs nombres — c'est l'outil ;
  // « Dénominateurs plus grands » écrit ses flèches « × 2 » dès le début, comme les fractions.)
  if (!FRACTIONS.has(id) && cle !== "F10-2" && !["droite-relatifs", "table-produits", "multiples-communs", "trois-droites", "droite-carres"].includes(ecris.dessins[0].outil)) {
    // (Comparer : le 1, 5 ou 3 de la dernière étape est le code de <, = ou >, pas un nombre écrit.)
    // (Une réponse à choisir : « Où va la virgule ? » montre les trois choix dès le début, sans dire le bon.)
    const choisies = new Set(ecris.etapes.flatMap(etape => etape.choix || []));
    const reponses = ecris.etapes.map(etape => (CORE.caseDeComparaison(etape.texte, 0) || choisies.has(Number(etape.reponse)) ? NaN : Number(etape.reponse)));
    // (Les nombres du calcul et de la consigne sont écrits dès le début :
    // double de 15 = 10 + 10 + 5 + 5, le 10 du dessin n'est pas « 5 + 5 ».)
    // Les chiffres du calcul aussi : dans le tableau de numération, 800 ÷ 100
    // écrit son 8 dans sa colonne avant que l'élève ait trouvé 8.
    const chiffres = (String(calcul.texte).match(/\d/g) || []).map(Number);
    const ecrits = new Set([...nombresDe(calcul.texte), ...nombresDe(ecris.consigne || ""), ...chiffres]);
    // Une réponse est une donnée quand une étape d'avant (ou la sienne)
    // l'écrit déjà comme nombre du calcul : 46 + □ = 100 passe par 50, et
    // « 50 + □ = 100 » vaut 50 — le point 50 n'est pas la réponse. Au
    // contraire, 236 + 4 = 240 : 240 n'est écrit qu'après (« 240 + 3 »).
    const donnee = j => ecris.etapes.slice(0, j + 1).some(etape => nombresDe(etape.texte).includes(reponses[j]));
    svgs.forEach((svg, k) => {
      const trouvees = new Set(reponses.slice(0, k));
      const interdites = reponses.map((r, j) => (j >= k && !trouvees.has(r) && !ecrits.has(r) && !donnee(j) ? r : null)).filter(r => r !== null);
      for (const n of nombresDuDessin(svg)) assert.ok(!interdites.includes(n), `${cle} ${calcul.texte} : ${n} est écrit dans le dessin ${k}, avant d'être trouvé`);
    });
    return;
  }
  // Les fractions : la réponse n'est pas écrite avant l'étape qui la trouve.
  const n = ecris.etapes.length;
  const premiere = ecris.etapes.findIndex(etape => CORE.memeNombre(etape.reponse, calcul.reponse));
  ecris.dessins.forEach((d, k) => {
    if (k > premiere) return;
    if (d.outil === "barre-droite" && d.bas) assert.ok(String(d.bas.texte).includes("?") && !d.bas.trouve, `${cle} ${calcul.texte} : l'accolade garde « ? » au dessin ${k}`);
    // (Lot C4d : en F9, la case des flèches est le numérateur réécrit — la
    // première ligne —, pas la réponse.)
    // (Lot « les fractions de 6e » : les cinquièmes — la case des flèches est
    // la fraction en dixièmes, la première ligne ; la réponse est le décimal
    // au bout, « = ? », caché jusqu'à la dernière.)
    if (d.outil === "fois-fraction" && d.apres) assert.ok(d.apres.cache, `${cle} ${calcul.texte} : le décimal reste à trouver au dessin ${k}`);
    else if (d.outil === "fois-fraction" && calcul.module !== "F9") assert.ok(!d.trouve, `${cle} ${calcul.texte} : la case reste à trouver au dessin ${k}`);
    if (d.outil === "fois-fraction" && calcul.module === "F9" && k === 0) assert.ok(!d.trouve && !d.montre, `${cle} ${calcul.texte} : la case à trouver au dessin 0`);
    // (Lot « les fractions de 6e » : la fraction cherchée de « Fraction et
    // quotient », 3 × □/3 = 2 puis 3 × □/□ = 2 — la part s'écrit « 2/3 » dès
    // le numérateur trouvé, comme les crochets d'avant, choix du 18/11.)
    if (d.outil === "tout-parts" && !(calcul.module === "F11" && calcul.ecrite && k >= 1)) assert.ok(!d.trouve, `${cle} ${calcul.texte} : la part reste à trouver au dessin ${k}`);
  });
  const fin = ecris.dessins[n];
  // (Lot 6 : la fraction cherchée écrit « 2/3 » sur ses crochets.)
  if (fin.outil === "barre-droite") assert.ok((fin.bas && fin.bas.trouve) || Object.values(fin.ecrits || {}).some(e => e.trouve) || (fin.haut || []).some(h => h.trouve && h.texte === calcul.ecrite), `${cle} ${calcul.texte} : le dernier dessin écrit la réponse`);
}

// -------------------------------------------------------- les vérifications

const VOISINS = new Set();
function verifierEcris(cle, tire, lecon) {
  const {calcul, ecris} = tire;
  const modele = lecon.calculs.ecris;
  const nom = `${cle} ${calcul.texte}`;
  // La sorte et l'écriture de la leçon ; jamais un calcul de la leçon.
  // (Lot « parcours d'une étoile » : une sorte voisine, dans la même
  // écriture, convient quand la sorte de la leçon a moins de 3 calculs assez
  // durs — J'écris variait trop peu. L'écriture reste celle de la leçon.)
  if (CORE.sorteDansNiveau(cle, calcul) !== CORE.sorteDansNiveau(cle, modele)) VOISINS.add(cle);
  assert.equal(calcul.forme, modele.forme, `${nom} : l'écriture de la leçon`);
  assert.equal(`${calcul.module}-${calcul.niveau}`, cle, `${nom} : un calcul du niveau`);
  assert.ok(!lecon.textes.includes(calcul.texte) && calcul.texte !== lecon.calculs.montre.texte, `${nom} : pas un calcul de la leçon`);
  // Les étapes : vraies, une case chacune, la dernière donne la réponse.
  assert.ok(ecris.etapes.length >= 1);
  ecris.etapes.forEach((etape, k) => {
    // (Lot 6 : ou la fraction à deux cases, « □/□ », qui est une réponse.)
    assert.equal(etape.texte.replace("□/□", CORE.CASE).split(CORE.CASE).length, 2, `${nom} : l'étape ${k + 1} a une case`);
    assert.ok(Number.isFinite(Number(etape.reponse)), `${nom} : l'étape ${k + 1} a une réponse`);
    const ecrite = avecReponse(etape.texte, etape.reponse, etape.ecrite);
    // (Lot « ajouts de la 3e » : la dernière étape est le calcul lui-même,
    // « En 3 : 5, la 2e part a 24 de plus. La 1re vaut □. », « −4(𝑥 + 2) =
    // 20 ; 𝑥 = □ » — vraie quand sa réponse est celle du calcul, que le
    // vérificateur indépendant du test du lot recalcule.)
    if (etape.texte === calcul.texte && CORE.memeNombre(etape.reponse, calcul.reponse)) return;
    assert.equal(etapeSigne(etape, calcul) ?? etapeManquante(etape, `${calcul.module}-${calcul.niveau}`, calcul) ?? ecritureB2(ecrite, calcul) ?? egaliteVraie(ecrite) ?? phraseVraie(ecrite, calcul) ?? etapeManquante(etape, `${calcul.module}-${calcul.niveau}`, calcul) ?? etapeMemeCarre(etape, calcul) ?? etapeDesManques(etape, `${calcul.module}-${calcul.niveau}`) ?? etapePremiere(etape, `${calcul.module}-${calcul.niveau}`) ?? etapePremiereB(etape, `${calcul.module}-${calcul.niveau}`, calcul), true, `${nom} : l'étape « ${etape.texte} » → ${etape.reponse} est vraie`);
  });
  // (Lot « décomposition » : un calcul à deux cases — les étapes trouvent
  // l'entier, puis le reste ; la dernière donne la dernière case.)
  if (CORE.enPlusieursCases(calcul)) {
    // (Lot « la seconde complète » : « 𝑥 = □√□ ou 𝑥 = □√□ » — les étapes trouvent le nombre sous la racine puis
    // le nombre devant ; les deux solutions s'écrivent ensuite, ±, sans étape de plus.)
    if (`${calcul.module}-${calcul.niveau}` === "E2-5") {
      assert.ok(ecris.etapes.some(e => e.reponse === calcul.attendus[1]) && ecris.etapes.some(e => e.reponse === Math.abs(calcul.attendus[0])), `${nom} : les étapes trouvent la racine et le nombre devant`);
      assert.deepEqual(ecris.reponse, calcul.reponse, nom);
    }
    else if (CORE.enProduit(calcul)) assert.ok(ecris.etapes.some(e => calcul.attendus.includes(e.reponse)), `${nom} : une étape trouve une case`);
    // (Lot 3e-B : « 𝑥 = □ ou 𝑥 = □ », les cases dans n'importe quel ordre —
    // les étapes trouvent les deux solutions, la dernière en donne une.)
    else if (calcul.cases && calcul.cases.ordre === "libre") {
      calcul.attendus.forEach(v => assert.ok(ecris.etapes.some(e => e.reponse === v), `${nom} : une étape trouve ${v}`));
      assert.ok(calcul.attendus.includes(ecris.etapes[ecris.etapes.length - 1].reponse), `${nom} : la dernière étape donne une case`);
    // (Lot « la seconde » : « 𝑥 □ □ », la première case est le sens — il ne s'écrit pas dans J'écris, une ligne = un nombre.)
    } else if (!CORE.caseDeSens(calcul.texte, 0)) assert.ok(ecris.etapes.some(e => e.reponse === calcul.attendus[0]), `${nom} : une étape trouve la première case`);
    if (!(calcul.cases && calcul.cases.ordre === "libre") && `${calcul.module}-${calcul.niveau}` !== "E2-5") assert.equal(ecris.etapes[ecris.etapes.length - 1].reponse, calcul.attendus[calcul.attendus.length - 1], `${nom} : la dernière étape donne la dernière case`);
    assert.deepEqual(ecris.reponse, calcul.reponse, nom);
  } else {
    assert.ok(CORE.memeNombre(ecris.etapes[ecris.etapes.length - 1].reponse, calcul.reponse), `${nom} : la dernière étape donne la réponse`);
    assert.ok(CORE.memeNombre(ecris.reponse, calcul.reponse), nom);
  }
  // La consigne : vraie quand elle est une égalité sans « ? » ; jamais la
  // réponse (sauf si le calcul lui-même l'écrit).
  const consigne = blanc(ecris.consigne || "");
  const dansLeCalcul = new Set(nombresDe(calcul.texte));
  if (consigne.includes(" = ") && !consigne.includes("?")) {
    const vraie = egaliteVraie(consigne);
    if (vraie !== null) assert.equal(vraie, true, `${nom} : la consigne « ${consigne} » est vraie`);
  }
  // (Sauf quand la leçon elle-même le fait : F1-1, « 7/10 = ? » écrit le 10.)
  const voulu = [lecon.ecris.consigne || "", ...lecon.ecris.etapes.map(e => e.texte)].some(t => nombresDe(t).some(x => proches(x, Number(modele.reponse))))
    && !nombresDe(modele.texte).some(x => proches(x, Number(modele.reponse)));
  if (!dansLeCalcul.has(Number(calcul.reponse)) && !voulu) {
    assert.ok(!nombresDe(consigne).some(x => proches(x, Number(calcul.reponse))), `${nom} : la consigne « ${consigne} » n'écrit pas la réponse`);
    // Les étapes grisées non plus (elles se voient dès le début).
    ecris.etapes.forEach(etape => assert.ok(!nombresDe(etape.texte).some(x => proches(x, Number(calcul.reponse))), `${nom} : l'étape « ${etape.texte} » n'écrit pas la réponse`));
  }
  // « Dans 234, le chiffre des dizaines est 3. »
  const chiffre = consigne.match(/^Dans ([\d ]+), le chiffre des (dizaines|centaines|milliers) est (\d)\.$/);
  if (chiffre) {
    const rang = {dizaines: 10, centaines: 100, milliers: 1000}[chiffre[2]];
    assert.equal(Math.floor(valeurDe(chiffre[1]) / rang) % 10, Number(chiffre[3]), `${nom} : ${consigne}`);
  }
  verifierDessins(cle, calcul, ecris);
}

test("lot 3c : chaque recette redonne le J'écris de la leçon, sur son calcul", () => {
  assert.equal(NIVEAUX.length, 350, "lot « Décimaux : un peu de tout » : D14-3 ; lot « la première », C : sept de plus ; lot « la première », B : huit de plus ; lot « les manques du collège » : dix de plus ; lot « la seconde » : seize de plus ; lot « ajouts de la 3e » : quatre de plus ; lot 3e-A : sept de plus ; lot CP « Jusqu'à 20 » : « Passer 10 avec 7 et 6 » ; lot « J'apprends des tables » : les six bases des tables ont leur leçon ; lot « compléter le cycle 4 » : trois de plus ; lot 4e-B2 : onze de plus ; lot 4e-B1 : huit de plus ; lot 4e-A2 : sept de plus ; lot 4e-A1 : cinq de plus ; lot 5e-C2b : trois de plus ; lot 5e-C2a : une de plus ; lot 5e-C1 : cinq de plus ; lot 5e-B2 : cinq de plus ; lot 5e-A2 : six relatifs ; lot V2 : 169 étoiles, dont 6 bases des tables sans leçon (151 avant) ; lot « la 6e complète » : dix de plus (141 avant) ; lot 6 « programmes 2 » : F9-1 et F6-2 ; lot 7a : D5, D6, D7 en plus ; lot 7b : D8, D9, M13 ; lot 7c : F4, F9, F11 ; lot 7d : M11, A9, C4, M9 ; lot K1b : neuf de plus (132 avant)"); // (lot 3e-B : treize de plus) // (lot « la première » : neuf de plus)
  const memes = x => blanc(JSON.stringify(x));
  NIVEAUX.forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    const ecris = CORE.ecrisDuCalcul(cle, lecon.calculs.ecris);
    assert.ok(ecris, `${cle} : une recette`);
    assert.equal(blanc(ecris.consigne || ""), blanc(lecon.ecris.consigne || ""), `${cle} : la consigne`);
    // (Correctif « programmes 2 » : une recette peut dire elle-même ce
    // qu'elle cache — `caches` ; on compare ce que J'écris cache vraiment.)
    const sans = etapes => etapes.map(({texte, reponse}) => ({texte, reponse}));
    assert.equal(memes(sans(ecris.etapes)), memes(sans(lecon.ecris.etapes)), `${cle} : les étapes`);
    assert.equal(memes(CORE.cachesEcris(ecris.etapes, lecon.calculs.ecris.texte)), memes(CORE.cachesEcris(lecon.ecris.etapes, lecon.calculs.ecris.texte)), `${cle} : ce qui est caché`);
    assert.equal(memes(ecris.dessins), memes(lecon.ecris.dessins), `${cle} : les dessins`);
    assert.equal(memes(ecris.solution), memes(lecon.ecris.solution), `${cle} : la réponse donnée`);
  });
});

test("lot 3c : la leçon elle-même passe les mêmes contrôles", () => {
  NIVEAUX.forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    // (Le calcul de la leçon est, par définition, un calcul de la leçon.)
    const {calcul, ecris} = {calcul: lecon.calculs.ecris, ecris: lecon.ecris};
    const ecrite = avecReponse(ecris.etapes[0].texte, ecris.etapes[0].reponse, ecris.etapes[0].ecrite);
    // (Lot « la seconde » : comme dans les tirages, une étape qui est le calcul lui-même, « |−9 − (−2)| = □ »,
    // est vraie quand sa réponse est celle du calcul — le vérificateur indépendant du test du lot la recalcule.)
    if (!(ecris.etapes[0].texte === calcul.texte && CORE.memeNombre(ecris.etapes[0].reponse, calcul.reponse)))
      assert.equal(etapeSigne(ecris.etapes[0], calcul) ?? etapeManquante(ecris.etapes[0], cle, calcul) ?? ecritureB2(ecrite, calcul) ?? egaliteVraie(ecrite) ?? phraseVraie(ecrite, calcul) ?? etapeDesManques(ecris.etapes[0], cle) ?? etapePremiere(ecris.etapes[0], cle) ?? etapePremiereB(ecris.etapes[0], cle, calcul), true, `${cle} : ${ecris.etapes[0].texte}`);
    verifierDessins(cle, Object.assign({}, calcul, {module: calcul.module, niveau: 0}), ecris);
  });
});

test(`lot 3c : ${TIRAGES} tirages par niveau — sorte, étapes, consigne, dessins`, () => {
  const resume = [];
  part(NIVEAUX).forEach(cle => {
    const lecon = CORE.niveauDe(cle).niveau.apprends;
    const vus = new Set();
    for (let g = 1; g <= TIRAGES; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: graineDe(cle, g)});
      assert.ok(tire, `${cle} : un calcul tiré (graine ${g})`);
      if (!vus.has(tire.calcul.texte)) verifierEcris(cle, tire, lecon);
      vus.add(tire.calcul.texte);
    }
    resume.push(`${cle} ${vus.size}`);
    assert.ok(vus.size >= 1, cle);
  });
  // (Les étoiles où une sorte voisine est venue, pour la notice.)
  if (VOISINS.size) console.log(`J’écris d’une sorte voisine : ${[...VOISINS].join(", ")}`);
});

test("lot 3c : la même graine rend le même calcul ; une autre en rend souvent un autre", () => {
  part(NIVEAUX).forEach(cle => {
    const a = CORE.ecrisTire(cle, {graine: 12345});
    const b = CORE.ecrisTire(cle, {graine: 12345});
    assert.equal(a.calcul.texte, b.calcul.texte, cle);
    const autres = new Set(Array.from({length: 40}, (_, g) => CORE.ecrisTire(cle, {graine: g + 1}).calcul.texte));
    // Les niveaux « par cœur » de fractions n'ont que 1 ou 2 calculs possibles.
    // (Lot C1 : J'écris n'est jamais plus facile que l'exemple de « On te
    // montre » ; dans « Fractions égales : multiplier », l'exemple 3/4 = □/12
    // est le plus dur de son écriture — un seul calcul reste, jusqu'au lot C3
    // qui prend un exemple moyen.)
    // (Lot « la 6e complète » : D10-2, par cœur, n'a que trois écritures en fraction.)
    // (Lot V2 : P1-4, les pourcentages usuels — en « 1/□ », seuls 25 % et 50 %.)
    // (Lot « heures et durées » : les deux étoiles par cœur, 9 et 12 cartes, un fait par écriture.)
    assert.ok(autres.size >= (["F2-1", "F2-2", "F1-2", "F6-1", "D10-2", "P1-4", "H1-1", "H1-8"].includes(cle) ? 1 : 2), `${cle} : ${autres.size} calcul(s) en 40 tirages`);
  });
});

test("lot 3c : jamais un calcul de la série en cours", () => {
  part(NIVEAUX).forEach(cle => {
    for (let g = 1; g <= 30; g += 1) {
      const serie = CORE.genererSerie(cle, {graine: g * 7, genre: "entraine", total: 20, exclure: CORE.niveauDe(cle).niveau.apprends.textes});
      const exclure = serie.map(c => c.texte);
      const tire = CORE.ecrisTire(cle, {graine: g, exclure});
      // Un niveau au tout petit vivier peut n'avoir plus rien : on garde
      // alors le J'écris de la leçon (null).
      if (tire) assert.ok(!exclure.includes(tire.calcul.texte), `${cle} : ${tire.calcul.texte} est déjà dans la série`);
    }
  });
});

test("lot 3c : les décisions de la recette (calculs écartés)", () => {
  const tous = (cle, n = 300) => new Set(Array.from({length: n}, (_, g) => CORE.ecrisTire(cle, {graine: g + 1}).calcul.texte));
  // Doubles : deux morceaux, comme la leçon (pas « double de 8 », pas « double de 124 »).
  // (Lot K1b : les doubles de 11 à 19 sont dans « Doubles de 11 à 20 », M1-7 ;
  // au CP, M1-1 tire un seul morceau, comme sa leçon — double de 9, de 50.)
  for (const t of tous("M1-7")) assert.match(t, /^double de 1\d = /);
  for (const t of tous("M1-1")) assert.match(t, /^double de (\d|10|[2-5]0) = /);
  // Moitiés du CP : 14, 16 (on coupe 10 et le reste), jamais une moitié jusqu'à 10 (un fait).
  for (const t of tous("M1-2")) assert.match(t, /^moitié de 1[46] = /);
  // « Retrancher un chiffre d'une dizaine » : jamais un calcul où le chiffre des
  // dizaines gardées est aussi la réponse de la première étape (70 − 4 : 6 et 6).
  for (const t of tous("A11-2")) { const [n, d] = nombresDe(t); assert.ok(n % 10 === 0 && n / 10 - 1 !== 10 - d, t); }
  for (const t of tous("M1-3")) assert.match(t, /^double de \d\d = /);
  // Repères : au-delà de 4 fois 25 (100 = 4 × 25). (Lot V2 : la table de 25 est M5-2.)
  for (const t of tous("M5-2")) assert.ok(nombresDe(t).some(x => x >= 5 && x <= 7), t);
  // (Lot V2 : « Faire 60 et 100 » — un facteur en dizaines, 100 = 5 × 20, car 5 × 2 = 10.)
  for (const t of tous("M5-1")) assert.match(t, /^(60|100) = \d × □$/);
  // Garder l'égalité : dans le sens de la leçon (365 + 9 = 362 + □).
  for (const t of tous("C3-2")) { const [a, , c] = nombresDe(t); assert.ok(a > c, t); }
  // Fractions égales : au-delà de 12 parts, comme la leçon (les deux flèches) ;
  // F6-1 (lot 7e, programme du CE2) : sur les bandes, comme sa leçon.
  ["F6-1", "F6-3", "F6-4"].forEach(cle => { for (let g = 1; g <= 100; g += 1) assert.equal(CORE.ecrisTire(cle, {graine: g}).ecris.dessins[0].outil, cle === "F6-1" ? "barre-droite" : "fois-fraction", cle); });
  // Dixièmes, comme la leçon. (Lot V2b, retouche D : le décimal à trouver,
  // « □ = 6/10 », « 6/10 = □ ».)
  for (const t of tous("F1-1")) assert.match(t, /^□ = \d\/10$|^\d\/10 = □$/);
  // Fraction d'une quantité : l'unité change, la méthode non.
  assert.ok(tous("F3-2").size >= 5);
});
