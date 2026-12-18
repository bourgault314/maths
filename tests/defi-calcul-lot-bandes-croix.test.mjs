// Lot « bandes et croix » (11/12/2026, validé par Gwenaël le 09/12 et le
// 11/12) :
//  1) les bandes à toucher (fractions) : les bandes qui viennent d'arriver
//     s'entourent de vert un instant, puis le vert s'efface ; il ne reste
//     plus jusqu'au bout (le bug vu le 07/12 : le 1/2, puis les sixièmes,
//     restaient entourés de vert même sur l'écran final) ;
//  2) la droite des relatifs (Passer sous zéro, Relatifs décimaux, Le nombre
//     manquant) : les nombres placés sont de petites croix, plus des ronds
//     (un rond cachait la graduation), comme la droite des carrés.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const graine = g => Math.imul(g, 2654435761) >>> 0;

test("bandes : le vert des bandes neuves pendant le jeu, jamais à la fin", () => {
  let etat = AIDES.bandesDepart([{d: 2}]);
  const etapes = [{geste: "couper", piece: 0, en: 3}];
  etat = AIDES.bandesGeste(etat, {piece: 0}, etapes);
  assert.ok(etat.fini);
  assert.ok(etat.pieces.every(p => p.neuf));
  const pendant = AIDES.bandesSvg({pieces: etat.pieces, a: 1, grad: 1, fini: false});
  assert.equal((pendant.match(/class="dc-bande-neuve"/g) || []).length, 3);
  const fin = AIDES.bandesSvg({pieces: etat.pieces, a: 1, grad: 1, fini: true});
  assert.doesNotMatch(fin, /dc-bande-neuve/);
  // L'image « Avec le dessin » (toujours finie) n'a jamais de vert.
  assert.doesNotMatch(AIDES.bandesSvg({pieces: etat.pieces, a: 1, grad: 1, fini: true, image: true}), /dc-bande-neuve/);
});

test("bandes : l'outil oublie les bandes neuves aussitôt dessinées, et le vert s'efface", () => {
  const src = lire("../outils/calcul_mental/defi_calcul_aides.js");
  const jouer = src.slice(src.indexOf("function bandesManip"), src.indexOf("function gesteAttendu", src.indexOf("function bandesManip")));
  assert.match(jouer, /dessiner\(\);\s*\/\/[^\n]*\n\s*jeu = Object\.assign\(\{\}, jeu, \{pieces: jeu\.pieces\.map\(p => \(p\.neuf \?/);
  const css = lire("../outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\.dc-bandes-scene \.dc-bande-neuve \{ animation: dc-bande-neuve [^;]*forwards; \}/);
  assert.match(css, /@keyframes dc-bande-neuve \{ 0%, 55% \{ opacity: 1; \} 100% \{ opacity: 0; \} \}/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.dc-bandes-scene \.dc-bande-neuve \{ animation: none; \} \}/);
});

test("droite des relatifs : des croix, plus de ronds (Passer sous zéro, Relatifs décimaux, Le nombre manquant)", () => {
  let droites = 0;
  for (const cle of ["R1-1", "R2-2", "R4-2"]) {
    for (let g = 1; g <= 12; g += 1) {
      const serie = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
      for (const c of [...serie, ...(serie.reserve || [])]) {
        for (const image of [CORE.aideDe(c), CORE.imageDe(c)]) {
          if (!image) continue;
          for (const etat of [{}, {masque: true}, {masque: true, fini: true}]) {
            const svg = AIDES.dessinerImage(Object.assign({}, image, etat));
            for (const morceau of svg.split('<svg class="dc-relatifs dc-droite-relatifs"').slice(1)) {
              const dessin = morceau.slice(0, morceau.indexOf("</svg>"));
              droites += 1;
              assert.doesNotMatch(dessin, /<circle/, `${cle} ${c.texte}`);
              assert.match(dessin, /class="dc-croix"/, `${cle} ${c.texte}`);
            }
          }
        }
      }
    }
  }
  assert.ok(droites > 100, `droites vues : ${droites}`);
});

test("la page charge les dessins du lot (cache 20261217-16)", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261217-16`)));
  assert.match(page, /defi_calcul\.css\?v=20261217-16/);
});
