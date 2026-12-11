/* Petit SPLAT! cycle 2, lot C (11/12/2026) — le crayon des cartes à dessiner d'un mélange imprimé :
   ce qui se vérifie sans navigateur (le comportement : tests/petit-splat-crayon-regression.cjs). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("../outils/splat_tache_barre.html", import.meta.url), "utf8");

test("crayon : seulement « Mélange » + « On cherche » du cycle 2 (les livrets d'avant ne bougent pas)", () => {
  assert.match(html, /function crayonMelange\(\) \{\n\s+const ex = document\.getElementById\('gameMode'\);\n\s+return !!ex && ex\.value === 'mix' && getChercheMode\(\) !== 'partie';/);
});
test("crayon : fiche imprimée seulement, cartes à dessiner seulement, et sa ligne de consigne", () => {
  assert.match(html, /if \(!isTBI && item\.mode === 'construct' && !item\.kind && crayonMelange\(\)\)\n\s+htmlContent \+= `<div class="crayon-dessin">\$\{CRAYON_SVG\}<\/div>`;/);
  assert.match(html, /if \(crayonMelange\(\)\) html \+= ligne\(`<span class="crayon-consigne">\$\{CRAYON_SVG\}<\/span>\\u00a0: dessine les jetons\.`\);/);
  /* dessin au trait noir : lisible imprimé en noir et blanc */
  assert.match(html, /const CRAYON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#111827"/);
});
