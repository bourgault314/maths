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
  abs() { return this.n < 0n ? this.neg() : this; }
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
    // (Lot seconde : la valeur absolue, « |10 − (−3)| », lue « @(…) ».)
    if (tk.k === "@") return prim().abs();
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
// Lot seconde (10/12/2026) : les écritures de la seconde, lues à part —
// les racines qui ne tombent pas juste (a√b, b sans carré), la valeur
// absolue, l'intervalle autour d'un centre, les inéquations (la case du
// sens : 1 <, 2 ⩽, 3 >, 4 ⩾), les formules à une inconnue, les évolutions.
const SENS = ["", "<", "⩽", ">", "⩾"];
const INVERSE = {"<": ">", ">": "<", "⩽": "⩾", "⩾": "⩽"};
// n = a² × b, b sans facteur carré.
function rad(n) {
  let a = 1, b = Number(n);
  for (let k = 2; k * k <= b; k += 1) while (b % (k * k) === 0) { b /= k * k; a *= k; }
  return [a, b];
}
const sansCarre = b => rad(b)[0] === 1;
const racineEntiere = n => { const [a, b] = rad(n); return b === 1 ? a : null; };
function seconde(s, c) {
  const cases = valeursDesCases(c).map(v => Q.of(v));
  let m;
  // (La leçon montre une case remplie : « √72 = □√2 », « 𝑥 ∈ [□ ; 5] »,
  // « 𝑥 □ −4 » — les nombres écrits prennent leur place dans les cases.)
  if ((m = s.match(/^(.*?)(□|-?\d+)√(□|\d+)$/)) && /^√\d+ = $/.test(m[1]) && /\d/.test(m[2] + m[3])) {
    const vals = [...cases];
    const [a, b] = [m[2], m[3]].map(t => (t === "□" ? vals.shift() : Q.of(t)));
    return seconde(`${m[1]}□√□`, {attendus: [a.toString(), b.toString()]});
  }
  if ((m = s.match(/^(.*⟺ x ∈ \[)(□|-?\d+) ; (□|-?\d+)\]$/)) && /\d/.test(m[2] + m[3])) {
    const vals = [...cases];
    const [a, b] = [m[2], m[3]].map(t => (t === "□" ? vals.shift() : Q.of(t)));
    return seconde(`${m[1]}□ ; □]`, {attendus: [a.toString(), b.toString()]});
  }
  if ((m = s.match(/^(.*⟺ x □ )(-?\d+)$/))) return seconde(`${m[1]}□`, {attendus: [cases[0].toString(), m[2]]});
  const N = cases.map(q => (q.d === 1n ? Number(q.n) : NaN));
  // Les racines.
  if ((m = s.match(/^√(\d+) ([*:]) √(\d+) = □$/))) {
    const [a, b] = [Q.of(m[1]), Q.of(m[3])];
    const sous = m[2] === "*" ? a.mul(b) : a.div(b);
    return {ok: cases[0].n >= 0n && cases[0].mul(cases[0]).eq(sous), detail: `√${sous} = ${cases[0]}`};
  }
  if ((m = s.match(/^\((\d+)√(\d+)\)\^\(2\) = □$/))) return {ok: cases[0].eq(Q.of(m[1]).mul(Q.of(m[1])).mul(Q.of(m[2]))), detail: `${m[0]}`};
  if ((m = s.match(/^√\(\((-?\d+)\)\^\(2\)\) = □$/))) return {ok: cases[0].eq(Q.of(m[1]).abs()), detail: `|${m[1]}|`};
  if ((m = s.match(/^√(\d+) = □√□$/))) return {ok: N[0] > 1 && N[1] > 1 && sansCarre(N[1]) && N[0] * N[0] * N[1] === Number(m[1]), detail: `${N[0]}√${N[1]}`};
  if ((m = s.match(/^(\d+)√(\d+) = √□$/))) return {ok: N[0] === Number(m[1]) ** 2 * Number(m[2]), detail: `√${N[0]}`};
  if ((m = s.match(/^√(\d+) \+ √(\d+) = □√□$/))) {
    const [p, q] = [Number(m[1]) / N[1], Number(m[2]) / N[1]].map(x => (Number.isInteger(x) ? racineEntiere(x) : null));
    return {ok: sansCarre(N[1]) && N[1] > 1 && p !== null && q !== null && p + q === N[0], detail: `${p} + ${q} = ${N[0]}, √${N[1]}`};
  }
  // L'intervalle autour d'un centre.
  if ((m = s.match(/^\|x ([+-]) (\d+)\| ⩽ (\d+) ⟺ x ∈ \[□ ; □\]$/))) {
    const centre = Q.of(m[1] === "-" ? m[2] : `-${m[2]}`);
    const r = Q.of(m[3]);
    return {ok: cases[0].eq(centre.sub(r)) && cases[1].eq(centre.add(r)), detail: `[${cases[0]} ; ${cases[1]}]`};
  }
  if ((m = s.match(/^x ∈ \[(-?\d+) ; (-?\d+)\] ⟺ \|x - □\| ⩽ □$/))) {
    const [a, b] = [Q.of(m[1]), Q.of(m[2])];
    return {ok: cases[0].add(cases[0]).eq(a.add(b)) && cases[1].add(cases[1]).eq(b.sub(a)), detail: `centre ${cases[0]}, rayon ${cases[1]}`};
  }
  // L'inéquation : g − d = p𝑥 + q ; la frontière −q/p ; le sens retourné
  // si p < 0.
  if ((m = s.match(/^(.*) ([<>⩽⩾]) (.*) ⟺ x □ □$/))) {
    const f = x => evaluer(m[1], x).sub(evaluer(m[3], x));
    const q = f(Q.of(0));
    const p = f(Q.of(1)).sub(q);
    if (p.n === 0n) return {ok: false, detail: "pas de 𝑥"};
    const borne = q.neg().div(p);
    const sens = p.n > 0n ? m[2] : INVERSE[m[2]];
    return {ok: SENS[N[0]] === sens && cases[1].eq(borne), detail: `𝑥 ${sens} ${borne}`};
  }
  // La formule : « A = L × ℓ ; A = 70, L = 10 ; ℓ = □ ».
  if ((m = s.match(/^([A-Za-zℓ]) = ([^;]+) ; ([^;]+) ; ([A-Za-zℓ]) = □$/))) {
    const vals = {[m[4]]: cases[0]};
    m[3].split(", ").forEach(a => { const [k, v] = a.split(" = "); vals[k] = Q.of(v); });
    const lettres = new Set([m[1], ...(m[2].match(/[A-Za-zℓ]/g) || [])]);
    if ([...lettres].some(k => !vals[k]) || Object.keys(vals).length !== lettres.size) return {ok: false, detail: "lettres"};
    const sub = t => t.replace(/[A-Za-zℓ]/g, k => `(${vals[k]})`);
    return {ok: evaluer(sub(m[1])).eq(evaluer(sub(m[2]))), detail: `${m[4]} = ${cases[0]}`};
  }
  // Deux évolutions : (1 + a)(1 + b) = 1 + □.
  if ((m = s.match(/^([+-][\d.]+) % puis ([+-][\d.]+) % ; taux global : □ %$/))) {
    const k = t => Q.of(1).add(Q.of(t.replace("+", "")).div(Q.of(100)));
    return {ok: k(m[1]).mul(k(m[2])).eq(k(cases[0].toString())), detail: `${m[1]} puis ${m[2]} : ${cases[0]}`};
  }
  // Revenir au départ : (1 ± a)(1 ∓ □) = 1, le sens contraire.
  if ((m = s.match(/^(Hausse|Baisse) de ([\d.]+) %, pour revenir : (hausse|baisse) de □ %$/))) {
    const t = x => Q.of(x).div(Q.of(100));
    const aller = m[1] === "Hausse" ? Q.of(1).add(t(m[2])) : Q.of(1).sub(t(m[2]));
    const retour = m[3] === "hausse" ? Q.of(1).add(cases[0].div(Q.of(100))) : Q.of(1).sub(cases[0].div(Q.of(100)));
    return {ok: m[1].toLowerCase() !== m[3] && aller.mul(retour).eq(Q.of(1)), detail: `${m[0]} : ${cases[0]}`};
  }
  return null;
}
// Lot « les manques du collège » (10/12/2026) : comparer (« 3,5 □ 3,45 »,
// la case garde un code : 1 <, 5 =, 3 >), arrondir (« Arrondi au dixième :
// 3,147 ≈ □ », « Arrondi au centième : 2/3 ≈ □ » ; au milieu, celui du
// dessus), la proportionnalité de tête (« 4 → 300 ; 6 → □ »), retrouver le
// tout (« 2/5 de □ = 12 », « 25 % de □ = 8 »), le plus petit multiple
// commun (compté, pas calculé par le pgcd).
const SIGNES_MC = {1: "<", 5: "=", 3: ">"};
function manques(s, c) {
  const cases = valeursDesCases(c).map(v => Q.of(v));
  let m;
  if ((m = s.match(/^([^□=≈;:→]+) □ ([^□=≈;:→]+)$/)) && !/ de /.test(s)) {
    const [a, b] = [evaluer(m[1]), evaluer(m[2])];
    const d = a.sub(b);
    const vrai = d.n === 0n ? "=" : d.n < 0n ? "<" : ">";
    return {ok: SIGNES_MC[Number(c.reponse)] === vrai, detail: `${a} ${vrai} ${b}`};
  }
  if ((m = s.match(/^Arrondi (à l'unité|au dixième|au centième) : (-?[\d.]+(?:\/\d+)?) ≈ □$/))) {
    const p = {"à l'unité": 0, "au dixième": 1, "au centième": 2}[m[1]];
    const k = 10n ** BigInt(p);
    const x = Q.of(m[2]).mul(new Q(k));
    // (Au milieu, celui du dessus : ⌊x + 1/2⌋.)
    const plus = x.add(new Q(1n, 2n));
    const bas = plus.n >= 0n ? plus.n / plus.d : -((-plus.n + plus.d - 1n) / plus.d);
    const r = new Q(bas, k);
    return {ok: cases[0].eq(r), detail: `${m[2]} ≈ ${r}`};
  }
  // (Le □ à droite ou à gauche de sa flèche : toutes les paires, le même
  // coefficient.)
  // (Lot « aides du programme » : une unité à chaque nombre, « 4 h → 300 L ;
  // 6 h → □ L » — la même à gauche partout, la même à droite partout.)
  const nus = (() => {
    const u = s.match(/^(?:□|[\d.]+) (kg|m|h) → (?:□|[\d.]+) (€|kg|L)(?= ;)/);
    if (!u) return s;
    const lignes = s.split(" ; ");
    const forme = new RegExp(`^(□|[\\d.]+) ${u[1]} → (□|[\\d.]+) ${u[2]}$`);
    return lignes.every(l => forme.test(l)) ? lignes.map(l => l.replace(forme, "$1 → $2")).join(" ; ") : s;
  })();
  if (/^(?:(?:□|[\d.]+) → (?:□|[\d.]+)(?: ; |$))+$/.test(nus) && (nus.match(/□/g) || []).length === 1) {
    const paires = nus.split(" ; ").map(t => t.split(" → ").map(x => (x === "□" ? cases[0] : Q.of(x))));
    const k = paires[0][1].div(paires[0][0]);
    return {ok: paires.every(([x, y]) => y.eq(x.mul(k))) && cases[0].n > 0n, detail: `× ${k}`};
  }
  if ((m = s.match(/^(\d+)\/(\d+) de □ = ([\d.]+)$/))) {
    return {ok: Q.of(`${m[1]}/${m[2]}`).mul(cases[0]).eq(Q.of(m[3])), detail: `le tout ${cases[0]}`};
  }
  if ((m = s.match(/^(\d+) % de □ = ([\d.]+)$/))) {
    return {ok: Q.of(m[1]).div(Q.of(100)).mul(cases[0]).eq(Q.of(m[2])), detail: `le tout ${cases[0]}`};
  }
  if ((m = s.match(/^Le plus petit multiple commun de (\d+) et (\d+) : □$/))) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    let n = Math.max(a, b);
    while (n % a || n % b) n += 1;
    return {ok: cases[0].eq(Q.of(String(n))), detail: `${n}`};
  }
  // (Les étapes de J'écris : « Dans 14,07, les dixièmes : □ », « La
  // distance de −1 à 0 : □ », l'encadrement « 18,0 < 18,089 < □ » — la
  // case est le nombre rond d'après, au rang du nombre de gauche.)
  if ((m = s.match(/^Dans ([\d.]+), (les unités|les dixièmes|les centièmes|les millièmes|la partie entière) : □$/))) {
    const [ent, dec = ""] = m[1].split(".");
    const v = {"la partie entière": ent, "les unités": ent.slice(-1), "les dixièmes": dec[0] || "0", "les centièmes": dec[1] || "0", "les millièmes": dec[2] || "0"}[m[2]];
    return {ok: cases[0].eq(Q.of(String(Number(v)))), detail: v};
  }
  if ((m = s.match(/^La distance de (-?[\d.]+) à 0 : □$/))) {
    const x = Q.of(m[1]);
    return {ok: cases[0].eq(x.n < 0n ? x.neg() : x), detail: "|x|"};
  }
  if ((m = s.match(/^([\d.]+) < ([\d.]+)(…?) < □$/))) {
    const p = (m[1].split(".")[1] || "").length;
    const pas = new Q(1n, 10n ** BigInt(p));
    const [a, x, r] = [Q.of(m[1]), Q.of(m[2]), cases[0]];
    const vrai = r.eq(a.add(pas)) && a.sub(x).n < 0n && x.sub(r).n < 0n;
    return {ok: vrai, detail: `${m[1]} < ${m[2]} < ${a.add(pas)}`};
  }
  return null;
}
const VALEURS_X = ["0", "1", "2", "5", "-3", "7/3"].map(v => Q.of(v));
// Lot « la seconde complète » (15/12/2026) : les écritures neuves, relues
// sans le moteur — un repère (milieu, vecteur, combinaison, déterminant,
// colinéaires, distance, norme, pente, ordonnée à l'origine), les racines
// avec une identité (p + q√b), 𝑥² = a en racine, la lettre en bas sur un
// même dénominateur (vérifiée en plusieurs valeurs de 𝑥).
function versJs(t) {
  return t.replace(/\^\(/g, "**(").replace(/(\d)√(\d+)/g, "$1*Math.sqrt($2)").replace(/√(\d+)/g, "Math.sqrt($1)")
    .replace(/(\d)x/g, "$1*x").replace(/(\d|\)|x)\(/g, "$1*(").replace(/\)(\d|x|M)/g, ")*$1");
}
function sansCarreSc(b) {
  for (let k = 2; k * k <= b; k += 1) if (b % (k * k) === 0) return false;
  return b > 1;
}
function secondeComplete(s, c) {
  const cases = valeursDesCases(c);
  const prends = t => (t === "□" ? cases.shift() : t);
  const V = "(□|-?\\d+(?:\\.\\d+)?)";
  const P = "\\((-?\\d+) ; (-?\\d+)\\)";
  const q = t => Q.of(String(t));
  let m;
  const couple = (x, y, ax, ay) => ({ok: q(prends(x)).eq(ax) && q(prends(y)).eq(ay), detail: `(${ax} ; ${ay})`});
  if ((m = s.match(new RegExp(`^A${P}, B${P} ; milieu de \\[AB\\] : \\(${V} ; ${V}\\)$`)))) {
    const [xa, ya, xb, yb] = m.slice(1, 5).map(q);
    return couple(m[5], m[6], xa.add(xb).div(Q.of(2)), ya.add(yb).div(Q.of(2)));
  }
  if ((m = s.match(new RegExp(`^A${P}, milieu de \\[AB\\] : M${P} ; B\\(${V} ; ${V}\\)$`)))) {
    const [xa, ya, xm, ym] = m.slice(1, 5).map(q);
    return couple(m[5], m[6], xm.mul(Q.of(2)).sub(xa), ym.mul(Q.of(2)).sub(ya));
  }
  if ((m = s.match(new RegExp(`^A${P}, B${P} ; AB⃗ : \\(${V} ; ${V}\\)$`)))) {
    const [xa, ya, xb, yb] = m.slice(1, 5).map(q);
    return couple(m[5], m[6], xb.sub(xa), yb.sub(ya));
  }
  if ((m = s.match(new RegExp(`^u⃗${P}, v⃗${P} ; (\\d*)u⃗ ([+-]) v⃗ : \\(${V} ; ${V}\\)$`)))) {
    const [a, b, cc, d] = m.slice(1, 5).map(q);
    const k = Q.of(m[5] || "1");
    const sg = m[6] === "+" ? Q.of(1) : Q.of(-1);
    return couple(m[7], m[8], k.mul(a).add(sg.mul(cc)), k.mul(b).add(sg.mul(d)));
  }
  if ((m = s.match(new RegExp(`^u⃗${P}, v⃗${P} ; det\\(u⃗, v⃗\\) = ${V}$`)))) {
    const [a, b, cc, d] = m.slice(1, 5).map(q);
    const r = a.mul(d).sub(b.mul(cc));
    return {ok: q(prends(m[5])).eq(r), detail: `det = ${r}`};
  }
  if ((m = s.match(new RegExp(`^u⃗${P}, v⃗\\((-?\\d+) ; k\\) colinéaires : k = ${V}$`)))) {
    const [a, b, cc] = m.slice(1, 4).map(q);
    const k = q(prends(m[4]));
    return {ok: a.mul(k).sub(b.mul(cc)).eq(Q.of(0)), detail: `det(u⃗, v⃗) = ${a} × k − ${b} × ${cc}`};
  }
  const carre = (xa, ya, xb, yb) => xb.sub(xa).mul(xb.sub(xa)).add(yb.sub(ya).mul(yb.sub(ya)));
  if ((m = s.match(new RegExp(`^A${P}, B${P} ; AB(\\^\\(2\\))? = (√)?${V}$`)))) {
    const d2 = carre(...m.slice(1, 5).map(q));
    const r = q(prends(m[7]));
    if (m[5] || m[6]) return {ok: r.eq(d2), detail: `AB² = ${d2}`};
    return {ok: r.mul(r).eq(d2) && r.n >= 0n, detail: `AB² = ${d2}`};
  }
  if ((m = s.match(new RegExp(`^u⃗${P} ; ‖u⃗‖ = ${V}$`)))) {
    const d2 = carre(Q.of(0), Q.of(0), q(m[1]), q(m[2]));
    const r = q(prends(m[3]));
    return {ok: r.mul(r).eq(d2) && r.n >= 0n, detail: `‖u⃗‖² = ${d2}`};
  }
  if ((m = s.match(new RegExp(`^A${P}, B${P} ; coefficient directeur de \\(AB\\) : m = ${V}$`)))) {
    const [xa, ya, xb, yb] = m.slice(1, 5).map(q);
    const r = yb.sub(ya).div(xb.sub(xa));
    return {ok: q(prends(m[5])).eq(r), detail: `m = ${r}`};
  }
  if ((m = s.match(new RegExp(`^𝑦 = (-?\\d*)x \\+ p passe par A${P} ; p = ${V}$`, "u")))) {
    const pente = Q.of(m[1] === "" ? "1" : m[1] === "-" ? "-1" : m[1]);
    const r = q(m[3]).sub(pente.mul(q(m[2])));
    return {ok: q(prends(m[4])).eq(r), detail: `p = ${r}`};
  }
  if ((m = s.match(new RegExp(`^A${P}, B${P} ; \\(AB\\) : 𝑦 = ${V}x ${V}$`, "u")))) {
    const [xa, ya, xb, yb] = m.slice(1, 5).map(q);
    const pente = yb.sub(ya).div(xb.sub(xa));
    return couple(m[5], m[6], pente, ya.sub(pente.mul(xa)));
  }
  // 𝑥² = a : les deux solutions, a√b avec b sans carré.
  if ((m = s.match(/^(.*x\^\(2\).*) = (-?\d+) ; x = (□|-?\d+)√(□|\d+) ou x = (□|-?\d+)√(□|\d+)$/))) {
    const [k1, b1, k2, b2] = [m[3], m[4], m[5], m[6]].map(t => Number(prends(t)));
    const gauche = new Function("x", `return ${versJs(m[1])};`);
    const x1 = k1 * Math.sqrt(b1);
    const x2 = k2 * Math.sqrt(b2);
    const ok = [x1, x2].every(x => Math.abs(gauche(x) - Number(m[2])) < 1e-9) && b1 === b2 && sansCarreSc(b1) && k1 === -k2 && k1 !== 0;
    return {ok, detail: `x = ${k1}√${b1} ou x = ${k2}√${b2}`};
  }
  // Racines et identités : p + q√b, entiers.
  if (/√/.test(s) && /\(/.test(s) && !/√\(/.test(s) && !/ ; |:/.test(s) && (m = s.match(/^(.+) = (□|-?\d+)(?:( [+-] | )(□|-?\d+)?√(\d+))?$/))) {
    const p = Number(prends(m[2]));
    let qq = 0;
    if (m[5]) {
      const brut = m[4] === undefined ? "1" : prends(m[4]);
      qq = Number(brut) * (m[3] === " - " ? -1 : 1);
    }
    const gauche = new Function(`return ${versJs(m[1])};`)();
    const ok = Number.isInteger(p) && Number.isInteger(qq) && Math.abs(gauche - (p + qq * Math.sqrt(Number(m[5] || 0)))) < 1e-9 && (!m[5] || sansCarreSc(Number(m[5])));
    return {ok, detail: `${gauche} contre ${p} + ${qq}√${m[5] || 0}`};
  }
  // La lettre en bas : le même dénominateur.
  if (/\/x|\/\(/.test(s) && (m = s.match(/^(.+) = (?:\((□|-?\d+)x (□|[+-] \d+)\)|(□|-?\d+))\/(.+)$/))) {
    let haut;
    if (m[4] !== undefined) haut = `(${prends(m[4])})`;
    else {
      const p = prends(m[2]);
      const qv = m[3] === "□" ? prends("□") : m[3].replace(/ /g, "");
      haut = `((${p})*x + (${qv}))`;
    }
    const gauche = new Function("x", `return ${versJs(m[1])};`);
    const droite = new Function("x", `return ${haut} / (${versJs(m[5])});`);
    const ok = [1.7, 2.3, 4.1, -0.6].every(x => Math.abs(gauche(x) - droite(x)) < 1e-9);
    return {ok, detail: `${m[1]} contre ${haut}/${m[5]}`};
  }
  return null;
}
// Lot « la première » (16/12/2026) : les suites et le second degré, relus
// sans le moteur. Une suite se recalcule terme à terme (arithmétique,
// géométrique, ou par sa relation de récurrence) ; une somme se refait
// terme à terme (« … » : la progression des trois premiers) ; un trinôme se
// lit terme à terme (Δ = b² − 4ac), et une écriture (factorisée, canonique)
// se compare au trinôme en cinq valeurs de 𝑥 (deux polynômes du second
// degré égaux en trois points sont égaux).
const INDICES = {"₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "ₙ": "n", "₊": "+"};
function texte1re(t) {
  return String(t).replace(/[  ]/g, " ").replace(/u([₀-₉ₙ₊]+)/g, (m, i) => `u[${[...i].map(ch => INDICES[ch]).join("")}]`)
    .replace(/−/g, "-").replace(/𝑥/g, "x").replace(/(\d),(\d)/g, "$1.$2").replace(/’/g, "'").replace(/(\d) (?=\d{3}\b)/g, "$1");
}
// Un polynôme en x, en JavaScript : « -2x² + 5x - 3 », « 2(x + 1)² - 3 », « -(x - 2)(x + 4) ».
function poly(t) {
  const js = t.replace(/²/g, "**2").replace(/(\d)x/g, "$1*x").replace(/(\d|\))\(/g, "$1*(").replace(/^-\(/, "-1*(").replace(/^-x\*\*2/, "-(x**2)");
  return x => Function("x", `return ${js};`)(x);
}
const memePoly = (f, g) => [-3, -1, 0, 2, 5].every(x => Math.abs(f(x) - g(x)) < 1e-9);
// Un trinôme écrit terme à terme, dans n'importe quel ordre : [a, b, c].
function coefficients(t) {
  const termes = t.replace(/\s+/g, "").replace(/-/g, "+-").split("+").filter(Boolean);
  const abc = [0, 0, 0];
  termes.forEach(m => {
    let r;
    if ((r = m.match(/^(-?\d*(?:\.\d+)?)x²$/))) abc[0] += r[1] === "" ? 1 : r[1] === "-" ? -1 : Number(r[1]);
    else if ((r = m.match(/^(-?\d*(?:\.\d+)?)x$/))) abc[1] += r[1] === "" ? 1 : r[1] === "-" ? -1 : Number(r[1]);
    else if ((r = m.match(/^-?\d+(?:\.\d+)?$/))) abc[2] += Number(m);
    else throw new Error(`terme illisible : ${m}`);
  });
  return abc;
}
const valeurDe = v => Number(Q.of(String(v)).n) / Number(Q.of(String(v)).d);
function premiere(texte, c) {
  const s = texte1re(texte);
  const cases = valeursDesCases(c).map(valeurDe);
  const egal = (x, y) => Math.abs(x - y) < 1e-9;
  // (« On te montre » écrit une des cases : « 𝑥 = −2 ou 𝑥 = □ », « (𝑥 □)(𝑥 − 3) ».)
  const lu = [...cases];
  const val = tok => (tok === "□" ? lu.shift() : Number(tok.replace(/ /g, "")));
  const C = "(□|[+-] ?\\d+(?:\\.\\d+)?)";
  let m;
  // Une suite : des termes donnés, une raison, ou une relation de récurrence.
  if (/^u\[\d+\] = /.test(s) || /^u\[n\+1\]/.test(s)) {
    const parties = s.split(" ; ");
    const cherche = parties.pop();
    const connus = new Map();
    let r = null, q = null, rec = null;
    parties.forEach(p => {
      let k;
      if ((k = p.match(/^u\[(\d+)\] = (-?[\d.]+)$/))) connus.set(Number(k[1]), Number(k[2]));
      else if ((k = p.match(/^r = (-?[\d.]+)$/))) r = Number(k[1]);
      else if ((k = p.match(/^q = (-?[\d.]+(?:\/\d+)?)$/))) q = valeurDe(k[1]);
      else if ((k = p.match(/^u\[n\+1\] = (.+)$/))) rec = k[1];
      else throw new Error(`partie illisible : ${p}`);
    });
    const [[i0, v0], [i1, v1] = []] = [...connus];
    if ((m = cherche.match(/^r = □$/))) return {ok: egal(cases[0], (v1 - v0) / (i1 - i0)), detail: "raison"};
    if ((m = cherche.match(/^q = □$/))) {
      const d = i1 - i0;
      const marche = x => egal(v0 * x ** d, v1);
      // (Une raison qui se devine à un signe près serait deux réponses.)
      return {ok: marche(cases[0]) && !(cases[0] !== 0 && marche(-cases[0])), detail: `raison ${d}`};
    }
    const k = Number((cherche.match(/^u\[(\d+)\] = □$/) || [])[1]);
    if (Number.isNaN(k)) return null;
    let attendu;
    if (r !== null) attendu = v0 + (k - i0) * r;
    else if (q !== null) attendu = v0 * q ** (k - i0);
    else if (rec !== null) {
      const f = Function("U", "n", `return ${rec.replace(/u\[n\]/g, "U").replace(/(\d)U/g, "$1*U").replace(/(\d)n\b/g, "$1*n").replace(/÷/g, "/").replace(/×/g, "*")};`);
      let u = v0;
      for (let n = i0; n < k; n += 1) u = f(u, n);
      attendu = u;
    } else return null;
    return {ok: egal(cases[0], attendu), detail: `${attendu}`};
  }
  // Une somme, terme à terme.
  if ((m = s.match(/^([\d +…]+) = □$/)) && /\+/.test(m[1])) {
    const termes = m[1].split(" + ").map(t => t.trim());
    let somme = 0;
    const i = termes.indexOf("…");
    if (i < 0) somme = termes.reduce((a, t) => a + Number(t), 0);
    else {
      const [a, b, d] = termes.slice(0, 3).map(Number);
      const fin = Number(termes[termes.length - 1]);
      const arith = b - a === d - b, geo = !arith && b * b === a * d;
      if (!arith && !geo) return {ok: false, detail: "ni arithmétique ni géométrique"};
      for (let u = a; arith ? u <= fin : u <= fin; u = arith ? u + (b - a) : u * (b / a)) somme += u;
    }
    return {ok: egal(cases[0], somme), detail: `${somme}`};
  }
  // Le discriminant.
  if ((m = s.match(/^(.+) : Δ = □$/))) {
    const [a, b, cc] = coefficients(m[1]);
    return {ok: a !== 0 && egal(cases[0], b * b - 4 * a * cc), detail: `${b * b - 4 * a * cc}`};
  }
  // Les deux racines : chacune annule le trinôme, et elles diffèrent.
  if ((m = s.match(/^(.+) = 0 ; x = (□|-?[\d.]+) ou x = (□|-?[\d.]+)$/))) {
    const f = poly(m[1]);
    const [x1, x2] = [val(m[2]), val(m[3])];
    return {ok: x1 !== x2 && [x1, x2].every(x => egal(f(x), 0)), detail: "racines"};
  }
  if ((m = s.match(/^(.+) = 0, une racine (-?[\d.]+) ; l'autre : □$/))) {
    const f = poly(m[1]);
    const r = Number(m[2]);
    return {ok: egal(f(r), 0) && egal(f(cases[0]), 0) && !egal(cases[0], r), detail: "l'autre racine"};
  }
  if ((m = s.match(/^deux racines de somme (-?\d+) et de produit (-?\d+) : □ et □$/))) {
    return {ok: egal(cases[0] + cases[1], Number(m[1])) && egal(cases[0] * cases[1], Number(m[2])), detail: "somme et produit"};
  }
  if ((m = s.match(/^racines (-?\d+) et (-?\d+) : x² □x □$/))) {
    const [r1, r2] = [Number(m[1]), Number(m[2])];
    return {ok: egal(cases[0], -(r1 + r2)) && egal(cases[1], r1 * r2), detail: "le trinôme"};
  }
  // Factorisé, canonique : la même fonction.
  if ((m = s.match(new RegExp(`^(.+) = (-?\\d*)\\(x ${C}\\)\\(x ${C}\\)$`)))) {
    const k = m[2] === "" ? 1 : m[2] === "-" ? -1 : Number(m[2]);
    const [p, q] = [val(m[3]), val(m[4])];
    return {ok: memePoly(poly(m[1]), x => k * (x + p) * (x + q)), detail: "factorisé"};
  }
  if ((m = s.match(new RegExp(`^(.+) = \\(x ${C}\\)² ${C}$`)))) {
    const [p, q] = [val(m[2]), val(m[3])];
    return {ok: memePoly(poly(m[1]), x => (x + p) ** 2 + q), detail: "canonique"};
  }
  // Le sommet : là où la fonction est la plus basse (ou la plus haute).
  if ((m = s.match(/^parabole (?:y|𝑦) = (.+) : sommet \(□ ; □\)$/))) {
    const f = poly(m[1]);
    const [a] = [f(1) + f(-1) - 2 * f(0)].map(x => x / 2);
    const [xs, ys] = cases;
    const ok = a !== 0 && egal(f(xs), ys) && egal(f(xs + 1), f(xs - 1)) && egal(f(xs + 1) - ys, a);
    return {ok, detail: "sommet"};
  }
  return null;
}

// Lot « la première », partie B (16/12/2026) : la dérivation et
// l'exponentielle, relues sans le moteur. Chaque écriture devient une
// fonction de x en JavaScript (« e^(2𝑥) » : Math.exp, « √𝑥 » : Math.sqrt,
// « 𝑥³ » : x ** 3), les cases remplies par la réponse. Une dérivée se
// compare à la pente mesurée de très près (f(x + h) − f(x − h)) ÷ 2h, en
// cinq valeurs de x ; deux écritures égales le sont en cinq valeurs.
const SUP = {"⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-"};
function jsDe(t, cases) {
  const lu = [...cases];
  let s = String(t).replace(/[  ]/g, " ").replace(/𝑥/g, "x").replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
  // Les cases : « □/□ » est un seul nombre (la fraction réponse) ; une case
  // signée (« □x □ ») ajoute son nombre.
  s = s.replace(/\^□/g, "**□");
  s = s.replace(/□\/□/g, () => `(${lu.shift()})`);
  s = s.replace(/(\S?)(\s*)□/g, (m, avant, esp) => (esp && /[\dx)²³]/.test(avant) ? `${avant} +(${lu.shift()})` : `${avant}${esp}(${lu.shift()})`));
  s = s.replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => `**(${[...m].map(ch => SUP[ch]).join("")})`);
  s = s.replace(/\^\(/g, "^").replace(/e\^/g, "Q(").replace(/√x/g, "R(x)").replace(/e/g, "K");
  s = s.replace(/([\dx)K])\s*(?=[xQRK(])/g, "$1*");
  // (« -x**2 » : JavaScript veut « -1*x**2 ».)
  s = s.replace(/(^|[(\s=*/+-])-(?=\s*[\dxQRK(])/g, "$1-1*");
  // (« Q(2*x + 1) » : la parenthèse de « e^( » se ferme d'elle-même.)
  return s;
}
const fonctionDe = js => x => Function("x", "Q", "R", "K", `return ${js};`)(x, Math.exp, Math.sqrt, Math.E);
const procheB = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const XS = [0.7, 1.3, 2.1, 2.9, 3.6];
const deriveeDe = (g, x) => { const h = 1e-5; return (g(x + h) - g(x - h)) / (2 * h); };
function premiereB(texte, c) {
  let cases = valeursDesCases(c).map(valeurDe);
  let s = String(texte).replace(/[\u00a0\u202f]/g, " ");
  let m;
  // Le taux de variation : (f(b) − f(a)) ÷ (b − a).
  if ((m = s.match(/^f\(𝑥\) = (.+) ; taux de variation entre (−?\d+) et (−?\d+) = (.+)$/u))) {
    const g = fonctionDe(jsDe(m[1], []));
    const [a, b] = [m[2], m[3]].map(t => Number(t.replace("−", "-")));
    const taux = (g(b) - g(a)) / (b - a);
    return {ok: procheB(cases[0], taux), detail: `${taux}`};
  }
  // Le nombre dérivé.
  if ((m = s.match(/^f\(𝑥\) = (.+) ; f ′\((−?\d+)\) = (.+)$/u))) {
    const g = fonctionDe(jsDe(m[1], []));
    const a = Number(m[2].replace("−", "-"));
    const d = deriveeDe(g, a);
    return {ok: Math.abs(cases[0] - d) < 1e-4, detail: `${d}`};
  }
  // La tangente : la pente f ′(a), le nombre seul f(a) − a f ′(a).
  // (f(a) et f ′(a) donnés : « f(2) = 9, f ′(2) = −2 ; 𝑦 = □𝑥 □ », le a se lit dans f(a).)
  // (« On te montre » : la pente déjà écrite, « 𝑦 = 6𝑥 □ ».)
  let pente = null;
  const ecrite = s.match(/ : 𝑦 = (−?\d+)𝑥 □$/u);
  if (ecrite) { pente = Number(ecrite[1].replace("−", "-")); s = s.replace(/ : 𝑦 = (−?\d+)𝑥 □$/u, " : 𝑦 = □𝑥 □"); cases = [pente, ...cases]; }
  if (!/ ; tangente en /u.test(s) && (m = s.match(/^(f\((−?\d+)\) = −?\d+, f ′\(−?\d+\) = −?\d+) ; tangente : 𝑦 = □𝑥 □$/u))) m = [m[0], m[1], m[2]];
  else m = s.match(/^(.+) ; tangente en (−?\d+) : 𝑦 = □𝑥 □$/u);
  if (m) {
    const a = Number(m[2].replace("−", "-"));
    let fa, fpa, k;
    if ((k = m[1].match(/^f\((−?\d+)\) = (−?\d+), f ′\((−?\d+)\) = (−?\d+)$/u))) {
      [fa, fpa] = [k[2], k[4]].map(t => Number(t.replace("−", "-")));
      if (Number(k[1].replace("−", "-")) !== a || Number(k[3].replace("−", "-")) !== a) return {ok: false, detail: "a"};
    } else if ((k = m[1].match(/^f\(𝑥\) = (.+)$/u))) {
      const g = fonctionDe(jsDe(k[1], []));
      fa = g(a); fpa = deriveeDe(g, a);
    } else return null;
    return {ok: Math.abs(cases[0] - fpa) < 1e-4 && Math.abs(cases[1] - (fa - a * fpa)) < 1e-4, detail: `${fpa} ; ${fa - a * fpa}`};
  }
  // Une dérivée : « (…)′ = … ».
  if ((m = s.match(/^\((.+)\)′ = (.+)$/u))) {
    const g = fonctionDe(jsDe(m[1], []));
    const h = fonctionDe(jsDe(m[2], cases));
    return {ok: XS.every(x => Math.abs(h(x) - deriveeDe(g, x)) < 1e-4 * Math.max(1, Math.abs(h(x)))), detail: "dérivée"};
  }
  // Une équation avec e : la solution rend les deux côtés égaux.
  if ((m = s.match(/^(.+) = (.+) ; 𝑥 = □$/u))) {
    const [g, h] = [fonctionDe(jsDe(m[1], [])), fonctionDe(jsDe(m[2], []))];
    const x = cases[0];
    return {ok: procheB(Math.log(g(x)), Math.log(h(x))), detail: "équation"};
  }
  // Une règle de l'exponentielle : les deux côtés égaux, en logarithme.
  if ((m = s.match(/^(.+) = (e\^□|e\^\(□𝑥 □\))$/u))) {
    const g = fonctionDe(jsDe(m[1], []));
    const h = fonctionDe(jsDe(m[2], cases));
    return {ok: XS.every(x => procheB(Math.log(g(x)), Math.log(h(x)))), detail: "règle"};
  }
  return null;
}
// Lot « la première », partie C : la trigonométrie (la case reçoit un
// code, 1 « 0 » … 5 « 1 », négatif avec « − »), le produit scalaire, les
// cercles.
const TRIGO = [0, 0.5, Math.SQRT2 / 2, Math.sqrt(3) / 2, 1];
const valeurTrigo = code => Math.sign(code) * TRIGO[Math.abs(code) - 1];
const nb = t => Number(String(t).replace(/−/g, "-").replace(",", "."));
// Un angle écrit « 3π/4 », « −π/6 », « π », « 0 », ou « 135° » : en degrés.
function degresDe(t) {
  let m;
  if ((m = t.match(/^(−?\d+)°$/u))) return nb(m[1]);
  if (t === "0") return 0;
  if ((m = t.match(/^(−?)(\d*)π(?:\/(\d+))?$/u))) return (m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : 1) * 180 / (m[3] ? Number(m[3]) : 1);
  return null;
}
function enJs(t) {
  return String(t).replace(/𝑥/g, "x").replace(/𝑦/g, "y").replace(/−/g, "-").replace(/²/g, "**2").replace(/(\d)([xy(])/g, "$1*$2");
}
function premiereC(texte, c) {
  const s = String(texte).replace(/[  ]/g, " ");
  const cases = valeursDesCases(c).map(valeurDe);
  const proche = (a, b) => Math.abs(a - b) < 1e-9;
  let m;
  // Degrés → radians, « 135° = □π/□ » (« On te montre » : « 135° = 3π/□ »).
  if ((m = s.match(/^(\d+)° = (□|\d+)π\/(□|\d+)$/u))) {
    const lu = [...cases];
    const [p, q] = [m[2], m[3]].map(x => (x === "□" ? lu.shift() : Number(x)));
    const g = (a, b) => (b ? g(b, a % b) : a);
    return {ok: proche(p / q, Number(m[1]) / 180) && g(p, q) === 1, detail: `${p}/${q}`};
  }
  // Radians → degrés, « 5π/6 = □° ».
  if ((m = s.match(/^(\S+) = □°$/u))) return {ok: proche(cases[0], degresDe(m[1])), detail: `${degresDe(m[1])}`};
  // Un cosinus, un sinus : le code de la valeur.
  if ((m = s.match(/^(cos|sin)\((\S+)\) = □$/u))) {
    const d = degresDe(m[2]);
    const v = (m[1] === "cos" ? Math.cos : Math.sin)(d * Math.PI / 180);
    return {ok: Math.abs(valeurTrigo(Number(c.reponse)) - v) < 1e-9, detail: `${v}`};
  }
  // Le produit scalaire en coordonnées.
  if ((m = s.match(/^u⃗\((−?\d+) ; (−?\d+)\) · v⃗\((−?\d+) ; (−?\d+)\) = □$/u))) {
    const [a, b, x, y] = m.slice(1).map(nb);
    return {ok: proche(cases[0], a * x + b * y), detail: `${a * x + b * y}`};
  }
  if ((m = s.match(/^u⃗\((−?\d+) ; (−?\d+)\) : ‖u⃗‖² = □$/u))) return {ok: proche(cases[0], nb(m[1]) ** 2 + nb(m[2]) ** 2), detail: "norme"};
  if ((m = s.match(/^u⃗\((−?\d+) ; k\) · v⃗\((−?\d+) ; (−?\d+)\) = 0 : k = □$/u))) {
    const [a, x, y] = m.slice(1).map(nb);
    return {ok: proche(a * x + cases[0] * y, 0), detail: "orthogonal"};
  }
  // Avec l'angle, la bilinéarité : deux vecteurs qui ont ces normes, cet angle
  // (ou ce produit scalaire), puis le calcul en coordonnées.
  if ((m = s.match(/^‖u⃗‖ = (?:‖v⃗‖ = )?(\d+)(?:, ‖v⃗‖ = (\d+))?(.*)$/u))) {
    const a = nb(m[1]);
    const b = m[2] ? nb(m[2]) : a;
    const reste = m[3];
    let k;
    const u = [a, 0];
    const parAngle = d => [b * Math.cos(d * Math.PI / 180), b * Math.sin(d * Math.PI / 180)];
    const ps = (p, q) => p[0] * q[0] + p[1] * q[1];
    if ((k = reste.match(/^, \(u⃗, v⃗\) = (\S+) : u⃗ · v⃗ = □$/u))) return {ok: Math.abs(cases[0] - ps(u, parAngle(degresDe(k[1])))) < 1e-9, detail: "angle"};
    if ((k = reste.match(/^, u⃗ · v⃗ = (−?\d+) : ‖u⃗ ([+−]) v⃗‖² = □$/u))) {
      const cosT = nb(k[1]) / (a * b);
      const v = [b * cosT, b * Math.sqrt(1 - cosT * cosT)];
      const w = k[2] === "+" ? [u[0] + v[0], u[1] + v[1]] : [u[0] - v[0], u[1] - v[1]];
      return {ok: Math.abs(cases[0] - ps(w, w)) < 1e-9, detail: "bilinéarité"};
    }
    if (/^ : \(u⃗ \+ v⃗\) · \(u⃗ − v⃗\) = □$/u.test(reste)) {
      const v = parAngle(37);
      return {ok: Math.abs(cases[0] - ps([u[0] + v[0], u[1] + v[1]], [u[0] - v[0], u[1] - v[1]])) < 1e-9, detail: "différence"};
    }
    return null;
  }
  // Un cercle : le centre et le rayon rendent l'équation vraie en quatre points.
  if ((m = s.match(/^(.+) = (−?\d+) : centre \((□|−?\d+) ; (□|−?\d+)\)(?:, rayon (□|\d+))?$/u))) {
    const lu = [...cases];
    const [a, b] = [m[3], m[4]].map(x => (x === "□" ? lu.shift() : nb(x)));
    const g = Function("x", "y", `return ${enJs(m[1])} - (${enJs(m[2])});`);
    // (Le centre : là où l'équation est symétrique en 𝑥 et en 𝑦.)
    const centre = [1, 2, 3].every(h => proche(g(a + h, b), g(a - h, b)) && proche(g(a, b + h), g(a, b - h)));
    if (m[5] === undefined) return {ok: centre, detail: "centre"};
    const r = m[5] === "□" ? lu.shift() : nb(m[5]);
    return {ok: centre && [0, 1, 2, 3].every(t => Math.abs(g(a + r * Math.cos(t), b + r * Math.sin(t))) < 1e-9), detail: "cercle"};
  }
  if ((m = s.match(/^centre \((−?\d+) ; (−?\d+)\), passe par A\((−?\d+) ; (−?\d+)\) : r² = □$/u))) {
    const [a, b, x, y] = m.slice(1).map(nb);
    return {ok: proche(cases[0], (x - a) ** 2 + (y - b) ** 2), detail: "r²"};
  }
  return null;
}
// Lot « les étoiles qui manquent » (23/12/2026). Un calcul sur quatre s'écrit
// avec 𝑎, 𝑦 ou 𝑛 : une seule lettre, lue 𝑥. Les écritures neuves : « 𝑎 + 𝑎 =
// □ » (une carte : 𝑥, 2𝑥, 3𝑥, 4𝑥, 𝑥², 𝑥³, six codes par lettre), « À la
// centaine : 499 + 199 ≈ □ », « Au dixième : □ < 4,37 < □ », « 1,9 < □ < 2 »,
// « Le plus grand diviseur commun de 21 et 15 : □ », « 3𝑥 = 8, donc 9𝑥 = □ »,
// « 𝑎 + 𝑏 = 10, donc 2𝑎 + 2𝑏 = □ », « −3𝑥 > 12 ; 𝑥 □ □ ».
const LETTRES_L5 = ["𝑥", "𝑎", "𝑦", "𝑛"];
function etoilesQuiManquent(c) {
  const brut = String(c.texte);
  const cases = valeursDesCases(c).map(v => Q.of(v));
  let m;
  if (c.module === "L5" && c.niveau === 1) {
    // (Lot « les cas du brevet » : 24 codes, un signe, puis trois cartes de
    // plus par lettre : la moitié, le suivant, le précédent.)
    const code = Number(c.reponse) - 6, neuf = code >= 26, lettre = LETTRES_L5[neuf ? Math.floor((code - 26) / 3) : Math.floor(code / 6)];
    if (code < 0 || !lettre || !brut.includes(lettre)) return {ok: false, detail: `la carte ${c.reponse}`};
    const s = ascii(brut.split(lettre).join("𝑥")).replace(/^Le double de x/, "2*x").replace(/^Le carré de x/, "x^2")
      .replace(/^Le triple de x/, "3*x").replace(/^La moitié de x/, "x/2").replace(/^Le nombre qui suit x/, "x+1").replace(/^Le nombre qui précède x/, "x-1");
    const carte = neuf ? ["x/2", "x+1", "x-1"][(code - 26) % 3] : ["x", "2*x", "3*x", "4*x", "x^2", "x^3"][code % 6];
    if (!(m = s.match(/^(.*) = □$/))) return {ok: false, detail: "écriture non lue"};
    return {ok: [2, 3, 5, 7].every(x => evaluer(m[1], Q.of(x)).eq(evaluer(carte, Q.of(x)))), detail: carte};
  }
  const lettres = new Set(brut.match(/[𝑥𝑎𝑏𝑦𝑛]/gu) || []);
  const s = ascii(lettres.size === 1 ? brut.replace(/[𝑎𝑦𝑛]/gu, "𝑥") : brut);
  if ((m = s.match(/^À la (dizaine|centaine) : ([\d.]+) ([-+*]) ([\d.]+) ≈ □$/))) {
    const p = m[1] === "dizaine" ? 10 : 100;
    const rond = t => Math.floor((Number(t) + p / 2) / p) * p;
    const facteur = m[3] === "*" && Number(m[4]) < 10 ? Number(m[4]) : rond(m[4]);
    const v = evaluer(`${rond(m[2])}${m[3]}${facteur}`);
    return {ok: cases[0].eq(v), detail: `environ ${v}`};
  }
  if ((m = s.match(/^Au dixième : □ < ([\d.]+) < □$/))) {
    const x = Q.of(m[1]), pas = new Q(1n, 10n);
    return {ok: cases[1].sub(cases[0]).eq(pas) && x.sub(cases[0]).n > 0n && cases[1].sub(x).n > 0n && cases[0].mul(Q.of(10)).d === 1n, detail: `${cases[0]} < ${x} < ${cases[1]}`};
  }
  if ((m = s.match(/^([\d.]+) < □ < ([\d.]+)$/))) return {ok: cases[0].sub(Q.of(m[1])).n > 0n && Q.of(m[2]).sub(cases[0]).n > 0n, detail: `entre ${m[1]} et ${m[2]}`};
  if ((m = s.match(/^Le plus grand diviseur commun de (\d+) et (\d+) : □$/))) {
    let d = Math.min(Number(m[1]), Number(m[2]));
    while (Number(m[1]) % d || Number(m[2]) % d) d -= 1;
    return {ok: cases[0].eq(Q.of(d)), detail: `${d}`};
  }
  if ((m = s.match(/^(.+) = (-?[\d.]+), donc (.+) = □$/))) {
    // (𝑎 + 𝑏 : 𝑎 au choix, 𝑏 ce qu'il faut ; sinon 𝑥 se trouve.)
    const valeur = (t, x, b) => evaluer(t.replace(/𝑎/gu, "x").replace(/𝑏/gu, b ? `(${b})` : "x"), x);
    const but = Q.of(m[2]);
    const affine = (t, f) => { const q = f(t, Q.of(0)), p = f(t, Q.of(1)).sub(q); return [p, q]; };
    if (!/𝑏/u.test(s)) {
      const [p, q] = affine(m[1], valeur);
      const x = but.sub(q).div(p);
      return {ok: valeur(m[3], x).eq(cases[0]), detail: `𝑥 = ${x}`};
    }
    const ok = [1, 4, 9].every(a => {
      const enB = t => new Q(1n).mul(evaluer(t.replace(/𝑎/gu, `(${a})`).replace(/𝑏/gu, "x"), Q.of(0)));
      const q = enB(m[1]), p = evaluer(m[1].replace(/𝑎/gu, `(${a})`).replace(/𝑏/gu, "x"), Q.of(1)).sub(q);
      const b = but.sub(q).div(p);
      return evaluer(m[3].replace(/𝑎/gu, `(${a})`).replace(/𝑏/gu, "x"), b).eq(cases[0]);
    });
    return {ok, detail: `${m[3]} = ${cases[0]}`};
  }
  if ((m = s.match(/^(-?\d*)x ([<>⩽⩾]) (-?[\d.]+) ; x □ □$/))) {
    const a = Q.of(m[1] === "-" ? -1 : m[1] || 1), borne = Q.of(m[3]).div(a);
    const sens = a.n > 0n ? m[2] : INVERSE[m[2]];
    return {ok: SENS[Number(cases[0].n)] === sens && cases[1].eq(borne), detail: `𝑥 ${sens} ${borne}`};
  }
  return null;
}
function verifier(c) {
  const em = etoilesQuiManquent(c);
  if (em) return em;
  // (Une seule lettre, autre que 𝑥 : la même chose que 𝑥.)
  if (/[𝑎𝑦𝑛]/u.test(c.texte) && !/[𝑥𝑏]/u.test(c.texte) && new Set(c.texte.match(/[𝑎𝑦𝑛]/gu)).size === 1) c = Object.assign({}, c, {texte: c.texte.replace(/[𝑎𝑦𝑛]/gu, "𝑥")});
  if (/^(?:T1|W1)$/.test(c.module || "")) {
    const pr = premiereC(c.texte, c);
    return pr || {ok: false, detail: "écriture de la première (partie C) non lue"};
  }
  if (/^(?:V1|V2)$/.test(c.module || "")) {
    const pr = premiereB(c.texte, c);
    return pr || {ok: false, detail: "écriture de la première (partie B) non lue"};
  }
  if (/^(?:S1|Q1)$/.test(c.module || "")) {
    const pr = premiere(c.texte, c);
    return pr || {ok: false, detail: "écriture de la première non lue"};
  }
  // (Lot « les mots du programme », 20/12 : « Le quart de 32 L, c’est □ L. »,
  // « Le tiers de 12 = □ » = « 1/4 de … », « 1/3 de … » ; « Le cube de 4 = □ »,
  // « 4 au cube = □ » = « 4³ » ; « La racine carrée de 49 = □ » = « √49 » ;
  // « f(𝑥) = 3𝑥 + 5 ; image de −2 : □ » = « Pour 𝑥 = −2 : 3𝑥 + 5 = □ » ;
  // « f(𝑥) = 2𝑥 − 3 ; antécédent de 7 : □ » = « 2𝑥 − 3 = 7 ; 𝑥 = □ ».)
  let s = ascii(String(c.texte).replace(/^Le quart de /, "1/4 de ").replace(/^Le tiers de /, "1/3 de ")
    .replace(/^Le cube de (\d+)/, "$1³").replace(/^(\d+) au cube/, "$1³").replace(/^La racine carrée de (\d+)/, "√$1"));
  let m;
  if ((m = s.match(/^f\(x\) = (.*) ; image de (-?[\d.]+) : □$/))) s = `Pour x = ${m[2]} : ${m[1]} = □`;
  if ((m = s.match(/^f\(x\) = (.*) ; antécédent de (-?[\d.]+) : □$/))) s = `${m[1]} = ${m[2]} ; x = □`;
  if ((m = s.match(/^(\d+)\/(\d+) de ([\d.]+) = (□)$/))) s = `${m[1]}/${m[2]}*${m[3]} = □`;
  if ((m = s.match(/^Pour x = (-?[\d.]+) ?: (.*)$/))) s = m[2].replace(/x/g, `(${m[1]})`);
  const sc = secondeComplete(s, c);
  if (sc) return sc;
  const sec = seconde(s, c) || manques(s, c);
  if (sec) return sec;
  s = s.replace(/\|([^|]+)\|/g, "@($1)");
  s = s.replace(/l'oppos[ée] de (-?[\d.]+)/g, "(-($1))").replace(/[lL]e carr[ée] de (□|-?[\d.]+)/g, "($1)^2")
    // (Lot « contenu », 20/12 : « 7 au carré = □ », « □ au carré = 49 ».)
    .replace(/(□|-?[\d.]+) au carr[ée]/g, "($1)^2");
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
    .replace(/(□|[\d.]+) augment[ée] de (□|[\d.]+) %/g, "($1*(1+($2)/100))").replace(/(□|[\d.]+) diminu[ée] de (□|[\d.]+) %/g, "($1*(1-($2)/100))");
  // (Lot seconde : un pourcentage de pourcentage, « 75 % de 20 % = □ % » ;
  // le tout cherché, « 30 % de □ = 147 ».)
  s = s.replace(/(□|\d+(?:\.\d+)?) % de (□|\d+(?:\.\d+)?) %/g, "($1/100*($2/100))");
  s = s.replace(/(□|\d+(?:\.\d+)?) % de (□|\d+(?:\.\d+)?)/g, "($1/100*$2)").replace(/(□|\d+(?:\.\d+)?) %/g, "($1/100)");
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
  // (Lot 3e-B : le taux d'évolution — « De 80 à 68, c'est une baisse de
  // □ %. » : 80 × (1 − □/100) = 68.)
  // (Le « □ % » est déjà lu « (□/100) », plus haut.)
  if ((m = s.match(/^De ([\d.]+) à ([\d.]+), c'est une (hausse|baisse) de \(□\/100\)\.$/))) {
    const t = Q.of(cases[0]);
    const ok = Q.of(m[1]).mul(Q.of(1).add(m[3] === "hausse" ? t.div(Q.of(100)) : t.div(Q.of(100)).neg())).eq(Q.of(m[2])) && t.n > 0n;
    return {ok, detail: `${m[1]} → ${m[2]} : ${m[3]} de ${t} %`};
  }
  // (Lot 3e-B : le ratio — « 60 partagé en 1 : 2 : 3 → □, □ et □ » : des
  // parts proportionnelles aux nombres du ratio, qui font le total ; « En
  // 2 : 3, la 1re part vaut 12. La 2e vaut □. », « … Le total vaut □. ».)
  if ((m = s.match(/^(\d+) partagé en ([\d : ]+) → (.*)$/))) {
    const ratio = m[2].split(" : ").map(x => Q.of(x));
    // (« 30 partagé en 2 : 3 → □ et 18 » : la leçon montre une part.)
    const vals = [...cases];
    const parts = m[3].split(/, | et /).map(t => Q.of(t === "□" ? vals.shift() : t));
    const somme = ratio.reduce((u, v) => u.add(v), Q.of(0));
    const ok = parts.length === ratio.length && parts.every((x, i) => x.mul(somme).eq(Q.of(m[1]).mul(ratio[i])));
    return {ok, detail: `${m[1]} en ${m[2]} : ${parts.join(", ")}`};
  }
  if ((m = s.match(/^En (\d+) : (\d+), la (1re|2e) part vaut (\d+)\. (La 1re|La 2e|Le total) vaut □\.$/))) {
    const ratio = [Q.of(m[1]), Q.of(m[2])];
    const connue = m[3] === "1re" ? 0 : 1;
    const unite = Q.of(m[4]).div(ratio[connue]);
    const voulu = m[5] === "Le total" ? unite.mul(ratio[0].add(ratio[1])) : unite.mul(ratio[m[5] === "La 1re" ? 0 : 1]);
    const ok = voulu.eq(Q.of(cases[0])) && !(m[5] === `La ${m[3]}`);
    return {ok, detail: `${m[0]} : ${voulu}`};
  }
  // (Lot « ajouts de la 3e » : les ratios plus durs — « 12 : 18 = 2 : □ »
  // (deux ratios égaux : a × □ = b × c) ; « En 2 : 5, la 2e part a 21 de
  // plus. La 1re vaut □. » (l'écart vaut 5 − 2 parts) ; « En 3 : 5, la 1re
  // part = □/□ du total. » (3 parts sur 8 ; une fraction égale est juste).)
  if ((m = s.match(/^(\d+) : (\d+) = (\d+) : □$/))) {
    const x = Q.of(cases[0]);
    const ok = Q.of(m[1]).mul(x).eq(Q.of(m[2]).mul(Q.of(m[3])));
    return {ok, detail: `${m[1]} : ${m[2]} = ${m[3]} : ${x}`};
  }
  if ((m = s.match(/^En (\d+) : (\d+), la 2e part a (\d+) de plus\. (La 1re|La 2e|Le total) vaut □\.$/))) {
    const ratio = [Q.of(m[1]), Q.of(m[2])];
    const unite = Q.of(m[3]).div(ratio[1].sub(ratio[0]));
    const voulu = m[4] === "Le total" ? unite.mul(ratio[0].add(ratio[1])) : unite.mul(ratio[m[4] === "La 1re" ? 0 : 1]);
    return {ok: voulu.eq(Q.of(cases[0])), detail: `${m[0]} : ${voulu}`};
  }
  if ((m = s.match(/^En (\d+) : (\d+), la (1re|2e) part = □\/□ du total\.$/))) {
    const ratio = [Q.of(m[1]), Q.of(m[2])];
    const voulu = ratio[m[3] === "1re" ? 0 : 1].div(ratio[0].add(ratio[1]));
    return {ok: voulu.eq(Q.of(cases[0])), detail: `${m[0]} : ${voulu}`};
  }
  // (Lot 3e-B : deux solutions — « x² = 49 ; x = □ ou x = □ », « (x + 5)(x
  // − 2) = 0 ; x = □ ou x = □ » : les deux cases vérifient l'équation, et
  // sont différentes — une équation du second degré n'en a pas d'autre.)
  if ((m = s.match(/^(.*) ; x = □ ou x = □$/))) {
    const [g, d] = m[1].split(" = ");
    const [x1, x2] = cases.map(v => Q.of(v));
    const ok = cases.length === 2 && !x1.eq(x2) && [x1, x2].every(xv => evaluer(g, xv).eq(evaluer(d, xv)));
    return {ok, detail: `x = ${x1} ou x = ${x2}`};
  }
  // (Lot « les cas du brevet » : « x² = −4 ; nombre de solutions : □ ».)
  if ((m = s.match(/^x\^\(?2\)? = \(?(-?\d+)\)? ; nombre de solutions : □$/))) {
    const n = Number(m[1]) > 0 ? 2 : Number(m[1]) === 0 ? 1 : 0;
    return {ok: cases.length === 1 && Number(cases[0]) === n, detail: `${n} solution(s)`};
  }
  // Une équation : « 4x = 7 ; x = □/□ ».
  if ((m = s.match(/^(.*) ; x = (.*)$/))) {
    const [g, d] = m[1].split(" = ");
    // (Lot « la seconde complète » : « 𝑥 = □/3 », le dénominateur écrit.)
    const bas = /^□\/(\d+)$/.exec(m[2]);
    const xv = Q.of(cases.length === 2 && /□\/□/.test(m[2]) ? `${cases[0]}/${cases[1]}` : bas ? `${cases[0]}/${bas[1]}` : cases[0]);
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
  // Une identité en 𝑥 : vraie pour six valeurs. (Lot 3e-B : un quotient,
  // « 12x³ ÷ (6x²) », n'a pas de valeur en 0 — cinq valeurs alors.)
  if (/x/.test(s)) {
    const essais = VALEURS_X.filter(x => { try { evaluer(g, x); evaluer(d, x); return true; } catch (e) { if (/division par 0/.test(e.message)) return false; throw e; } });
    if (essais.length < 5) return {ok: false, detail: "trop peu de valeurs"};
    const faux = essais.find(x => !evaluer(g, x).eq(evaluer(d, x)));
    return {ok: !faux, detail: faux ? `faux pour x = ${faux}` : "identité"};
  }
  const ok = evaluer(g).eq(evaluer(d));
  return {ok, detail: `${evaluer(g)} contre ${evaluer(d)}`};
}
module.exports = {verifier, Q, evaluer, ascii};
