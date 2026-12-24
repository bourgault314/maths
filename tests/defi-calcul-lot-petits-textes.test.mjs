// Lot « petits textes des dessins » (17/12/2026), vérification des écrans
// du 16/12 : au téléphone, beaucoup de dessins des aides écrivaient sous
// 11 px (droites graduées, rangs, relatifs, escaliers, piles de la 3e…).
//  1. un plancher : après chaque mise à l'échelle, un texte de dessin qui
//     tombe sous 11 px grandit (jusqu'à 1,5 fois), seulement s'il reste
//     dans le dessin et dans sa case, et ne touche aucun autre texte ;
//  2. les longues phrases des piles (3e, seconde) se coupent en lignes au
//     lieu d'élargir tout le dessin ;
//  3. dans « À retenir », la pile reste à une hauteur raisonnable.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const page = lire("outils/calcul_mental/defi_calcul_modules.html");
const css = lire("outils/calcul_mental/defi_calcul.css");

test("le plancher des textes de dessin", () => {
  assert.match(page, /const PLANCHER_TEXTE = Object\.freeze\(\{px: 11\.3, grandit: 1\.5\}\);/);
  assert.match(page, /function plancherDessin\(svg\) \{/);
  assert.match(page, /document\.querySelectorAll\("\.dc-aide svg"\)/);
  // Un texte reste dans sa case ; une case qui ne tient que lui grandit avec
  // lui, et reprend sa taille à la mesure suivante.
  assert.match(page, /i\.seule = !!i\.case && infos\.filter\(j => dans\(j\.r, i\.case, \.5\)\)\.length === 1;/);
  assert.match(page, /function grandirCase\(c, nc\) \{/);
  assert.match(page, /svg\.querySelectorAll\("\[data-plancher\]"\)/);
  // Après l'échelle, et à chaque dessin qui apparaît.
  assert.match(page, /alignerPaveAToi\(\);\s*plancherTextes\(\);/);
  // (Lot « racines d'un seul tenant », 19/12/2026 : les traits des racines
  // que le plancher pose ne relancent pas la mesure.)
  assert.match(page, /new MutationObserver\(liste => \{ if \(!liste\.every\(parLesRacines\)\) prevoirPlancher\(\); \}\)\.observe\(document\.body, \{childList: true, subtree: true\}\)/);
});

const pile = cle => {
  for (let g = 1; g <= 5; g += 1) {
    for (const c of CORE.niveauDe(cle).niveau.composer(CORE.mulberry32(g * 7919), 40, [])) {
      const image = CORE.imageDe(c);
      if (image && image.outil === "t3-pile") return {image, svg: AIDES.dessinerImage(image)};
    }
  }
  return null;
};
const largeur = svg => Number(svg.match(/viewBox="0 0 (\d+)/)[1]);

test("les longues phrases des piles se coupent en lignes", () => {
  // G1-4 : « Le coefficient directeur, la pente : ce qui monte ÷ ce qui avance. »
  for (const cle of ["G1-4", "T1-3", "E2-3"]) {
    const p = pile(cle);
    assert.ok(p, cle);
    const dessins = (p.svg.match(/<text/g) || []).length;
    assert.ok(dessins > 0, cle);
    assert.ok(largeur(p.svg) <= 600, `${cle} : ${largeur(p.svg)}`);
  }
  const g = pile("G1-4").svg;
  assert.ok(largeur(g) <= 400, `G1-4 : ${largeur(g)}`);
});

test("une pile sans phrase longue ne change pas", () => {
  // Une ligne avec une fraction écrite reste entière.
  const p = pile("N1-3");
  assert.ok(p);
  assert.match(p.svg, /8\/11|>8</);
});

test("« À retenir » : la pile garde une hauteur raisonnable", () => {
  assert.match(css, /\.dc-retenir \.dc-aide svg\.dc-t3-pile \{ max-height: calc\(30dvh \* var\(--retenir-z, 1\) \* var\(--retenir-g, 1\)\); \}/);
});
