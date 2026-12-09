// Défi calcul — le vérificateur indépendant (audit de la 5e, 04/12/2026 ;
// lot 5e-D, règle 32 ; lot CE1-6e : les moitiés, les doubles, les fractions
// d'une quantité). Il NE se sert PAS du code de l'appli : il remplace
// chaque case □ par la réponse attendue et teste l'égalité en rationnels
// exacts (BigInt). Avec 𝑥 : une équation (« 4𝑥 = 7 ; 𝑥 = □/□ ») se vérifie
// en remplaçant 𝑥 par la solution ; une identité (« 3(2𝑥 − 5) = □𝑥 − □ »,
// « 6𝑥 + 9 = 3(□𝑥 + □) », « 3𝑥 + 5 + 2𝑥 − 1 = □𝑥 + □ ») pour six valeurs
// de 𝑥 — deux polynômes du premier degré égaux en deux points sont égaux.
// Lot 4e-B1 : les exposants en chiffres en exposant (« 2⁵ ») et la case en
// exposant (« 3^□ ») ; la racine d'un carré parfait (« √81 », « √□ ») ;
// l'encadrement d'une racine, « □ < √17 < □ ».
// Lot 4e-A2 : une fraction écrite (« 3/8 ») est un seul nombre — « 3/4 ÷
// 3/8 » se lit (3/4) ÷ (3/8) ; « l’inverse de 5/3 » est 1 ÷ (5/3) ; « 3/4
// de 2/9 » est 3/4 × 2/9 ; une réponse « −20/49 ».
//
//   const {verifier} = require("./defi-calcul-verif-exact.cjs");
//   verifier(calcul) → {ok, detail}
"use strict";
const pgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
class Q {
  constructor(n, d = 1n) { if (d < 0n) { n = -n; d = -d; } const g = pgcd(n, d) || 1n; this.n = n / g; this.d = d / g; }
  static of(s) {
    s = String(s);
    const neg = s.startsWith("-");
    if (neg) s = s.slice(1);
    if (s.includes("/")) { const [a, b] = s.split("/"); const q = Q.of(a).div(Q.of(b)); return neg ? q.neg() : q; }
    const [i, f = ""] = s.split(".");
    const q = new Q(BigInt(i + f), 10n ** BigInt(f.length));
    return neg ? q.neg() : q;
  }
  add(o) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return this.add(o.neg()); }
  neg() { return new Q(-this.n, this.d); }
  mul(o) { return new Q(this.n * o.n, this.d * o.d); }
  div(o) { if (o.n === 0n) throw new Error("division par 0"); return new Q(this.n * o.d, this.d * o.n); }
  // (Lot 3e-A : un exposant négatif, 10⁻³ = 1/10³.)
  pow(k) { let r = new Q(1n); for (let i = 0; i < Math.abs(k); i += 1) r = r.mul(this); return k < 0 ? new Q(1n).div(r) : r; }
  eq(o) { return this.n === o.n && this.d === o.d; }
  toString() { return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`; }
}
// Une expression en ASCII (« 3*(2x-5) », « 12/4+3 »), 𝑥 valant `x` (un Q).
function evaluer(src, x = null) {
  const t = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === " ") { i += 1; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j += 1;
      // (Une fraction écrite, « 3/8 » : un seul nombre.)
      if (src[j] === "/" && /[0-9]/.test(src[j + 1] || "")) { j += 1; while (j < src.length && /[0-9]/.test(src[j])) j += 1; }
      t.push({k: "n", v: Q.of(src.slice(i, j))}); i = j; continue;
    }
    t.push({k: c}); i += 1;
  }
  // (La multiplication sous-entendue : « 3(… », « 2x », « )x », « )( ».)
  const u = [];
  t.forEach(cur => {
    const p = u[u.length - 1];
    if (p && (p.k === "n" || p.k === ")" || p.k === "x") && (cur.k === "(" || cur.k === "x" || (cur.k === "n" && p.k !== "n"))) u.push({k: "*"});
    u.push(cur);
  });
  let p = 0;
  const voir = () => u[p];
  const prendre = () => u[p++];
  function prim() {
    const tk = prendre();
    if (!tk) throw new Error("fin");
    if (tk.k === "n") return tk.v;
    if (tk.k === "x") { if (!x) throw new Error("𝑥 sans valeur"); return x; }
    if (tk.k === "(") { const v = somme(); if ((prendre() || {}).k !== ")") throw new Error(")"); return v; }
    if (tk.k === "-") return puissance().neg();
    if (tk.k === "+") return puissance();
    throw new Error(`morceau ${tk.k}`);
  }
  function puissance() {
    let b = prim();
    while (voir() && voir().k === "^") {
      prendre();
      const e = prim();
      if (e.d !== 1n) throw new Error("exposant non entier");
      b = b.pow(Number(e.n));
    }
    return b;
  }
  function produit() { let v = puissance(); while (voir() && (voir().k === "*" || voir().k === "/" || voir().k === ":")) { const o = prendre().k; const r = puissance(); v = o === "*" ? v.mul(r) : v.div(r); } return v; }
  function somme() { let v = produit(); while (voir() && (voir().k === "+" || voir().k === "-")) { const o = prendre().k; const r = produit(); v = o === "+" ? v.add(r) : v.sub(r); } return v; }
  const v = somme();
  if (p !== u.length) throw new Error(`reste : ${src}`);
  return v;
}
// Le texte d'un calcul en ASCII : − → -, × → *, ÷ → /, 1,5 → 1.5, 𝑥 → x.
function ascii(s) {
  return String(s).replace(/(\d)[   ](?=\d{3}(?!\d))/g, "$1").replace(/[  ]/g, " ")
    .replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, ":")
    // (Lot 4e-B1 : tous les exposants écrits en chiffres en exposant, « 10⁶ ».)
    // (Lot 3e-A : l'exposant négatif, « 10⁻³ » ; entre parenthèses, pour que
    // « 4⁹/4⁶ » ne se lise pas « 4^(9/4)^6 ».)
    .replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, e => `^(${e.startsWith("⁻") ? "-" : ""}${[...e.replace("⁻", "")].map(ch => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(ch)).join("")})`)
    .replace(/(\d),(\d)/g, "$1.$2").replace(/𝑥/g, "x").replace(/’/g, "'");
}
// Les valeurs attendues des cases, dans l'ordre (en texte ASCII).
function valeursDesCases(c) {
  if (Array.isArray(c.attendus)) return c.attendus.map(v => String(v));
  if (Array.isArray(c.reponse)) return c.reponse.map(v => String(v));
  if (typeof c.ecrite === "string" && /^[−-]?\d+\/\d+$/.test(c.ecrite)) return [c.ecrite.replace("−", "-")];
  const r = Number(c.reponse);
  return [Number.isInteger(r) ? String(r) : r.toFixed(12).replace(/0+$/, "")];
}
const VALEURS_X = ["0", "1", "2", "5", "-3", "7/3"].map(v => Q.of(v));
function verifier(c) {
  let s = ascii(c.texte);
  let m;
  if ((m = s.match(/^Pour x = (-?[\d.]+) ?: (.*)$/))) s = m[2].replace(/x/g, `(${m[1]})`);
  s = s.replace(/l'oppos[ée] de (-?[\d.]+)/g, "(-($1))").replace(/le carr[ée] de (□|-?[\d.]+)/g, "($1)^2");
  // (Lot CE1-6e : « moitié de 52 », « double de 141 », « 3/4 de 7 m, c'est □ m. ».)
  s = s.replace(/moiti[ée] de (□|[\d.]+)/g, "(($1)/2)").replace(/double de (□|[\d.]+)/g, "(2*($1))");
  if ((m = s.match(/^(\d+)\/(\d+) de ([\d.]+) [^,]*, c'est (□|[\d.]+) [^=]*$/))) s = `${m[1]}/${m[2]}*${m[3]} = ${m[4]}`;
  // (Lot 4e-A2 : « l'inverse de 5/3 », « 3/4 de 2/9 ».)
  s = s.replace(/l'inverse de (-?[\d.]+(?:\/\d+)?)/g, "(1:($1))").replace(/(\d+\/\d+) de (\d+\/\d+)/g, "($1)*($2)");
  // (Lot 4e-B2 : le coefficient — « Hausse de 15 % : × □ », « × 0,92 :
  // baisse de □ % » ; « 60 augmenté de 25 % », « 120 diminué de 75 % » ;
  // le pourcentage cherché, « 18 = □ % de 60 ».)
  s = s.replace(/^(Hausse|Baisse) de (□|[\d.]+) % : \* (□|[\d.]+)$/, (m, sens, t, k) => `1 ${sens === "Hausse" ? "+" : "-"} (${t})/100 = ${k}`)
    .replace(/^\* (□|[\d.]+) : (hausse|baisse) de (□|[\d.]+) %$/, (m, k, sens, t) => `${k} = 1 ${sens === "hausse" ? "+" : "-"} (${t})/100`)
    .replace(/([\d.]+) augment[ée] de (□|[\d.]+) %/g, "($1*(1+($2)/100))").replace(/([\d.]+) diminu[ée] de (□|[\d.]+) %/g, "($1*(1-($2)/100))");
  s = s.replace(/(□|\d+(?:\.\d+)?) % de (\d+(?:\.\d+)?)/g, "($1/100*$2)").replace(/(□|\d+(?:\.\d+)?) %/g, "($1/100)");
  const cases = valeursDesCases(c);
  // (Lot 4e-B1 : « □ < √17 < □ » — deux entiers qui se suivent, le carré du
  // premier sous le nombre, celui du second au-dessus.)
  if ((m = s.match(/^(□|\d+) < √(\d+) < (□|\d+)$/))) {
    const vals = [...cases];
    const [a, b] = [m[1], m[3]].map(t => BigInt(t === "□" ? vals.shift() : t));
    m = [m[0], m[2]];
    const n = BigInt(m[1]);
    return {ok: b === a + 1n && a * a < n && n < b * b, detail: `${a} < √${n} < ${b}`};
  }
  // Une équation : « 4x = 7 ; x = □/□ ».
  if ((m = s.match(/^(.*) ; x = (.*)$/))) {
    const [g, d] = m[1].split(" = ");
    const xv = Q.of(cases.length === 2 && /□\/□/.test(m[2]) ? `${cases[0]}/${cases[1]}` : cases[0]);
    const ok = evaluer(g, xv).eq(evaluer(d, xv));
    return {ok, detail: `x = ${xv}`};
  }
  // Une décomposition en produit : « 56 = □ × □ ». (Lot 3e-A : seulement
  // celle-là — « 84 = 2² × □ × □ » se lit plus bas, case après case.)
  if (/^\d+ = □ \* □$/.test(s)) {
    const [g] = s.split(" = ");
    const ok = evaluer(g).eq(Q.of(cases[0]).mul(Q.of(cases[1])));
    return {ok, detail: `${cases[0]} × ${cases[1]}`};
  }
  // (Lot « plages de tête » : le signe dans la case — « □𝑥 □ », « □ □𝑥 » :
  // la case collée à un terme porte son signe, elle s'ajoute.)
  s = s.replace(/([\dx)□]) (?=□)/g, "$1 + ");
  // Une fraction à deux cases : « 5/6 + 3/8 = □/□ ».
  if (/□\/□/.test(s)) s = s.replace("□/□", `(${cases.length > 1 ? `${cases[0]}/${cases[1]}` : cases[0]})`);
  else { let k = 0; s = s.replace(/□/g, () => `(${cases[Math.min(k++, cases.length - 1)]})`); }
  // (Lot 4e-B1 : « √81 », « √(49) » — la racine exacte d'un carré parfait,
  // et rien d'autre.)
  s = s.replace(/√\(?(\d+)\)?/g, (tout, n) => {
    const v = BigInt(n);
    let r = BigInt(Math.round(Math.sqrt(Number(n))));
    while (r * r > v) r -= 1n;
    while ((r + 1n) * (r + 1n) <= v) r += 1n;
    if (r * r !== v) throw new Error(`√${n} n'est pas entière`);
    return `(${r})`;
  });
  const membres = s.split(" = ");
  const [g, d] = membres;
  if (d === undefined) return {ok: false, detail: "pas de ="};
  // (Lot 3e-A : une chaîne d'égalités, « 8 = 2 × 2 × 2 = 2^□ » : chaque
  // membre vaut le premier.)
  if (membres.length > 2 && !/x/.test(s)) {
    const faux = membres.slice(1).find(m => !evaluer(g).eq(evaluer(m)));
    return {ok: !faux, detail: faux ? `${g} contre ${faux}` : "chaîne"};
  }
  // Une identité en 𝑥 : vraie pour six valeurs.
  if (/x/.test(s)) {
    const faux = VALEURS_X.find(x => !evaluer(g, x).eq(evaluer(d, x)));
    return {ok: !faux, detail: faux ? `faux pour x = ${faux}` : "identité"};
  }
  const ok = evaluer(g).eq(evaluer(d));
  return {ok, detail: `${evaluer(g)} contre ${evaluer(d)}`};
}
module.exports = {verifier, Q, evaluer, ascii};
