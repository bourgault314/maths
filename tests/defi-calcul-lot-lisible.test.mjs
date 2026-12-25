// Lot « lisible » (17/12/2026), vérification des écrans du 16/12 et audit
// élève (B5) :
//  1. Mes calculs du jour : le total ne change plus en route (« 5 / 12 »
//     puis « 7 / 12 » quand une étoile part, plus « 6 / 11 ») ;
//  2. « Mes 2 erreurs » : « ta réponse » devant la réponse barrée ;
//  3. la notice de « Je tente » : 6 calculs, parfois un peu plus ;
//  4. au téléphone, le calcul se coupe avant que l'échelle se cherche
//     (Valider sous le bas à 320 × 568) ;
//  5. Safari ne réduit pas 100dvh dans un cadre zoomé : la hauteur du
//     cadre n'y est pas divisée par l'échelle (--echelle-vh) ;
//  6. l'écran de fin ne défile plus pour ses marges au petit téléphone.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const page = lire("outils/calcul_mental/defi_calcul_modules.html");
const css = lire("outils/calcul_mental/defi_calcul.css");

test("le compteur des calculs du jour garde son total", () => {
  assert.match(page, /function recompterPaquet\(serie\) \{/);
  assert.match(page, /if \(avant > serie\.total\) serie\.sautes = \(serie\.sautes \|\| 0\) \+ avant - serie\.total;/);
  assert.match(page, /compte: `\$\{faits\} \/ \$\{serie\.total \+ sautes\}`/);
  assert.doesNotMatch(page, /serie\.questions\.splice\(serie\.index \+ 1, serie\.questions\.length, \.\.\.reste\);\s*serie\.total = /);
});

test("« ta réponse » devant la réponse barrée", () => {
  assert.match(page, /etiquette\.className = "given-label";/);
  assert.match(page, /etiquette\.textContent = "ta réponse";/);
  assert.match(css, /\.given-label \{/);
});

test("la notice de Je tente", () => {
  assert.match(page, /<b>Je tente\.<\/b> 6&nbsp;calculs sans aide, parfois un peu plus \(les ronds en haut les comptent\)/);
});

test("le calcul se coupe avant que l'échelle se cherche, au téléphone", () => {
  const i = page.indexOf("if (telephone && enJeu) ajusterCalcul();");
  const j = page.indexOf("corps.classList.add(\"mesure-cadre\");");
  assert.ok(i > 0 && j > i);
});

test("Safari : la hauteur du cadre n'est pas divisée par l'échelle", () => {
  assert.match(page, /document\.documentElement\.style\.setProperty\("--echelle-vh", "1"\)/);
  assert.doesNotMatch(css, /vh(?: - var\(--bas-cadre, 0px\)\))? \/ var\(--echelle, 1\)\)/);
  assert.equal((css.match(/var\(--echelle-vh, var\((?:--echelle-cadre, var\()?--echelle, 1\)\)/g) || []).length, 5);
});

test("l'écran de fin au petit téléphone", () => {
  assert.match(css, /@media \(max-width: 620px\) and \(max-height: 640px\) \{\s*body:not\(\.challenge-playing\) \.shell \{ padding-bottom: 8px; \}\s*\.result \{ margin: 16px auto 8px; \}/);
});
