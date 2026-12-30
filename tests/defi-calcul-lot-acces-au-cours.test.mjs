// Lot « accès au cours » (24/12/2026) : « À retenir » s'ouvre depuis le
// panneau d'une étoile (gagnée comprise), depuis la correction d'un « Je
// tente » raté, et depuis la liste de J'apprends ; jamais pendant « Je tente ».
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const page = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../outils/calcul_mental/defi_calcul.css", import.meta.url), "utf8");
const fonction = (nom, fin) => page.slice(page.indexOf(`function ${nom}(`), page.indexOf(fin, page.indexOf(`function ${nom}(`)));

test("le panneau de l'étoile : le lien, sauf sur une étoile fermée", () => {
  const panneau = fonction("ouvrirPanneau", "function calculsDuJourParEtoile(");
  assert.match(panneau, /e\.etat === "gagnee" \|\| \(e\.etat !== "fermee" && [^\n]*petits\.push\(lienRetenirDuPanneau\(/);
});

test("après « Je tente » : seulement s'il est raté", () => {
  const [gagne, rate] = fonction("renderBilanTente", "function renderBilanDuJour(").split("} else {");
  assert.doesNotMatch(gagne, /lienRetenir/);
  assert.match(rate, /lienRetenirDuBilan\(/);
  assert.match(page, /if \(!suivi\.reussi\) liens = deuxLiens\(lienRetenirDuBilan\(/);
});

test("« Revenir », la flèche et le retour du navigateur ramènent d'où l'on vient", () => {
  assert.match(fonction("ouvrirCours", "function aidesDuCalcul("), /revient \? \[japBouton\("Revenir", "primary", revient\)\]/);
  assert.match(fonction("arreterTentative", "const DELAI_SUIVANT"), /if \(japEcran && japEcran\.revenir\) \{ japEcran\.revenir\(\); return; \}/);
  assert.match(fonction("retourNavigateur", "[retour-navigateur:fin]"), /japEcran\.revenir\(\);/);
});

test("la liste de J'apprends : la flèche se voit, et le livre dit son nom", () => {
  assert.doesNotMatch(css, /\.jap-liste[^{]*#game-menu \{ visibility: hidden/);
  assert.match(page, /classList\.toggle\("livre-nomme", livre && ecran\.nom === "liste"\)/);
  assert.match(css, /\.livre-nomme \.status #bouton-lecon \.game-menu-label \{ display: inline/);
});

test("le dessin du cours ouvert par le livre s'agrandit comme à la fin", () => {
  assert.match(fonction("ouvrirCours", "function aidesDuCalcul("), /agrandirDessinDuCours\(zone, deborde\);/);
});
