// Lot « le hasard des tirages » de Défi calcul (20/12/2026, demande de
// Gwenaël : « il faut jouer tous les tirages et vérifier si on a fait des
// erreurs dans le hasard, il faut le corriger »). Toutes les étoiles jouées
// en masse (200 « Je tente », 100 J'apprends, les calculs du jour) : trois
// défauts du hasard, corrigés ici.
//  - « Diviser, le facteur manquant » (R5-2) : le quotient décimal tombait
//    toujours sur −÷− (64 % des −÷− décimaux), jamais sur « −4,8 ÷ 4 » ni
//    « 0,6 ÷ (−0,2) ». Maintenant : un seul quotient décimal et un seul
//    facteur décimal par « Je tente », les entiers d'abord, et le cas de
//    signes du quotient décimal tourne (−÷+, +÷−, −÷−, un tiers chacun).
//  - « Avec l'angle, la bilinéarité » (W1-2) : toujours « ‖u⃗‖ = ‖v⃗‖ = 4,
//    (u⃗, v⃗) = 2π/3 », jamais π/3 — la case se lisait au premier « = », un
//    faux cas rare imposé à chaque fois. π/3 et 2π/3 tournent.
//  - « Les règles ensemble » (X8-2) : toujours « (1/5)⁻² = □ », jamais
//    « (2/3)⁻² = □/□ » — même faux cas.
// J'apprends ne change pas (ses cas de R5-2 restent en entiers d'abord).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");

const N = 300;
const tirages = cle => Array.from({length: N}, (_, i) => CORE.genererTentative(cle, {graine: i + 1}));
const decimal = c => /\d,\d/.test(String(c.texte)) || !Number.isInteger(Number(c.reponse));

test("R5-2 : un seul quotient décimal et un seul facteur décimal par « Je tente », six entiers au moins", () => {
  tirages("R5-2").forEach((t, i) => {
    assert.equal(t.length, CORE.tailleTentative("R5-2"), `#${i + 1}`);
    const quotients = t.filter(c => /÷/.test(c.texte));
    const facteurs = t.filter(c => /□/.test(c.texte) && /×/.test(c.texte));
    assert.equal(quotients.filter(decimal).length, 1, `#${i + 1} : ${t.map(c => c.texte).join(" ; ")}`);
    assert.ok(facteurs.filter(decimal).length <= 1, `#${i + 1}`);
    assert.ok(t.filter(c => !decimal(c)).length >= 6, `#${i + 1}`);
  });
});

test("R5-2 : le quotient décimal tourne entre −÷+, +÷− et −÷− ; chaque cas de signes du quotient dans chaque « Je tente »", () => {
  const cas = c => {
    const [a, b] = String(c.texte).split("÷");
    return `${/^\s*−/.test(a) ? "−" : "+"}÷${/−/.test(b.split("=")[0]) ? "−" : "+"}`;
  };
  const decimaux = {};
  tirages("R5-2").forEach((t, i) => {
    const quotients = t.filter(c => /÷/.test(c.texte));
    ["−÷+", "+÷−", "−÷−"].forEach(s => assert.ok(quotients.some(c => cas(c) === s), `#${i + 1} : ${s}`));
    quotients.filter(decimal).forEach(c => { decimaux[cas(c)] = (decimaux[cas(c)] || 0) + 1; });
  });
  ["−÷+", "+÷−", "−÷−"].forEach(s => {
    const part = (decimaux[s] || 0) / N;
    assert.ok(part > 0.25 && part < 0.42, `${s} décimal : ${Math.round(100 * part)} %`);
  });
  // (Avant : 64 % des −÷− étaient décimaux.)
  const moinsMoins = tirages("R5-2").flat().filter(c => /÷/.test(c.texte) && cas(c) === "−÷−");
  assert.ok(moinsMoins.filter(decimal).length / moinsMoins.length < 0.25);
});

test("R5-2 : J'apprends garde ses cas de signes en entiers, le décimal à la fin", () => {
  for (let g = 1; g <= 30; g += 1) {
    const cas = CORE.casDApprendre("R5-2", {graine: g});
    const premiers = cas.map(c => c.calculs[0]);
    const entiers = premiers.filter(c => /÷/.test(c.texte) && !decimal(c));
    assert.ok(entiers.some(c => /^−\d+ ÷ \d/.test(c.texte)), `#${g} −÷+`);
    assert.ok(entiers.some(c => /^\d+ ÷ \(−/.test(c.texte)), `#${g} +÷−`);
    assert.ok(entiers.some(c => /^−\d+ ÷ \(−/.test(c.texte)), `#${g} −÷−`);
    const rangDecimal = premiers.findIndex(decimal);
    assert.ok(rangDecimal > premiers.findIndex(c => !decimal(c)), `#${g}`);
  }
});

test("W1-2 : π/3 et 2π/3 à tour de rôle, π dans chaque « Je tente »", () => {
  const compte = {};
  tirages("W1-2").forEach((t, i) => {
    const angles = t.filter(c => c.forme === "sa-angle").map(c => String(c.texte).replace(/[\u00a0\u202f]/g, " ").match(/\) = ([^:]+?) :/)[1]);
    assert.ok(angles.includes("π"), `#${i + 1}`);
    angles.filter(a => a !== "π").forEach(a => { compte[a] = (compte[a] || 0) + 1; });
  });
  assert.ok(compte["π/3"] >= 0.4 * N && compte["2π/3"] >= 0.4 * N, JSON.stringify(compte));
});

test("X8-2 : la puissance négative d'une fraction quelconque tombe aussi, « (1/n)⁻² = □ » n'est plus dans chaque « Je tente »", () => {
  let unSurN = 0;
  let quelconque = 0;
  tirages("X8-2").forEach((t, i) => {
    assert.ok(t.some(c => /\)⁻/.test(c.texte) && /^\(\d+\/\d+\)/.test(c.texte)), `#${i + 1} : un exposant négatif`);
    if (t.some(c => /^\(1\/\d+\)⁻²? = □$/.test(String(c.texte).replace(/[  ]/g, " ")))) unSurN += 1;
    if (t.some(c => /^\((?!1\/)\d+\/\d+\)⁻[²³] = □\/□$/.test(String(c.texte).replace(/[  ]/g, " ")))) quelconque += 1;
  });
  assert.ok(unSurN < 0.3 * N, `(1/n)⁻² = □ : ${unSurN} sur ${N}`);
  assert.ok(quelconque > 0.5 * N, `(a/b)⁻ⁿ = □/□ : ${quelconque} sur ${N}`);
});

test("la page charge le moteur neuf, le serveur a la même copie", async () => {
  const fs = await import("node:fs");
  const page = fs.readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /defi_calcul_core\.js\?v=20261223-34/);
  const a = fs.readFileSync(new URL("../outils/calcul_mental/defi_calcul_core.js", import.meta.url));
  const b = fs.readFileSync(new URL("../_serveur/public/prof/defi_calcul_core.js", import.meta.url));
  assert.ok(a.equals(b));
});
