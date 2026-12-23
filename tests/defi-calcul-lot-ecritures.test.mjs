// Lot « écritures » (17/12/2026), trouvé par la vérification de nuit de
// tous les écrans (16/12) :
//  1. Au téléphone, un long calcul passait à la ligne avant « = □ » ou au
//     milieu de « 𝑥 = □ ou 𝑥 = □ » : il passe maintenant après le dernier
//     « ; » (hors parenthèses et crochets : « [□ ; □] » reste entier) ou
//     après « : » devant la question (« colinéaires : » puis « k = □ »).
//  2. Une ligne qui ne tient toujours pas se coupe une fois de plus
//     (« A(3 ; −3), B(7 ; −1) ; » / « coefficient directeur de (AB) : » /
//     « m = □ ») au lieu de sortir du cadre.
//  3. J'écris de V2-2 montrait « e^(3𝑥 + 2) » brut : l'exposant entre
//     parenthèses reste un seul morceau d'étape.
//  4. La barre d'une fraction est aussi large que la plus large des deux
//     parties (« 1/□ », « 3/(𝑥 + 4) »).
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const page = lire("outils/calcul_mental/defi_calcul_modules.html");
const css = lire("outils/calcul_mental/defi_calcul.css");

test("les coupures : après « ; » hors parenthèses, après « : » devant la question", () => {
  assert.match(page, /\[new RegExp\(`;\$\{B\}\+`, "g"\), 1, true, true\]/);
  // (Lot « petits défauts d'écran », 19/12/2026 : « Δ » compte comme une lettre, « 𝑥² + 4𝑥 + 2 : Δ = □ ».)
  assert.match(page, /\[new RegExp\(`\$\{B\}:\$\{B\}\+\(\?=\[a-zA-Zà-ÿΔ\]\|\\uD835\)`, "g"\), 2, true, true\]/);
  assert.match(page, /for \(const \[motif, garde, fin, horsParentheses\] of FACONS\)/);
  assert.match(page, /const dedans = texte =>/);
  // « ; » et « : » passent avant la coupure devant le dernier « = ».
  const i = page.indexOf("[new RegExp(`;${B}+`, \"g\"), 1, true, true]");
  const j = page.indexOf("[new RegExp(`${B}+(?==)`, \"g\"), 0, true]");
  assert.ok(i > 0 && j > i);
});

test("une ligne trop large se coupe encore une fois", () => {
  assert.match(page, /function couperCalcul\(expression, ligne\)/);
  assert.match(page, /couperCalcul\(expression, plusLarge\)/);
});

test("l'exposant entre parenthèses reste un seul morceau d'étape", () => {
  assert.match(page, /const enMorceaux = /);
  assert.match(page, /lesMorceaux = enMorceaux\(morceaux\)/);
});

test("la barre de fraction prend la largeur de la plus large des parties", () => {
  assert.match(css, /\.dc-frac > \.dc-frac-num, \.dc-frac > \.dc-frac-den \{ align-self: stretch; \}/);
});

test("le cache", () => {
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261223-12`)));
  assert.match(page, /defi_calcul\.css\?v=20261223-12/);
});

test("« Le plus petit multiple commun » puis « de 14 et 6 : □ »", () => {
  assert.match(page, /\[new RegExp\(`\(\?<=commun\)\$\{B\}\+\(\?=de\$\{B\}\)`\), 0, false\]/);
});
