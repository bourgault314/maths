// Lot EN-N (choix de Gwenaël du 02/12/2026, après EN-M où tout se mélange) :
// - chaque question porte SON numéro du sujet (PDF, Grist, bilan), jamais sa place dans le passage ; l'avancement ne se
//   voit que par la barre (le compteur reste pour les lecteurs d'écran) ;
// - dans la vue prof (?prof=1), une grille des numéros du sujet : un clic projette la question dans l'ordre du sujet,
//   réponses dans l'ordre du PDF, sans rien valider ni garder.
// Les écrans eux-mêmes sont mesurés au navigateur (tests/evaluations-nationales-accueil-ecrans.cjs et la recette du lot).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const lire = (c) => readFileSync(new URL("../" + c, import.meta.url), "utf8");
const html = lire("outils/evaluations_nationales/evaluation.html"), js = lire("outils/evaluations_nationales/evaluation.js");
for (const m of html.matchAll(/<script src="\.\/((?:sujets\/)?[\w]+\.js)\?v=[^"]+"><\/script>/g))
  if (m[1] !== "evaluation.js") require(`../outils/evaluations_nationales/${m[1]}`);
const { hasard, construire } = globalThis.EN, S = globalThis.EN_SUJETS;

test("EN-N : la question affiche son numéro du sujet, jamais sa place dans le passage", () => {
  assert.match(js, /\$\("#q-num"\)\.textContent = `Question \$\{it\.q\.num\}`;/);
  assert.doesNotMatch(js, /`Question \$\{i \+ 1\}`/);
  assert.doesNotMatch(js, /du sujet`/);
  // L'avancement : la barre, et un texte pour les lecteurs d'écran seulement.
  assert.match(html, /<span id="compteur" class="lecteur">/);
  assert.match(html, /\.lecteur\{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect\(0 0 0 0\)/);
  assert.match(js, /`Avancement : \$\{i \+ 1\} sur \$\{items\.length\}`/);
});

test("EN-N : dans chaque test, les numéros du sujet sont uniques (un numéro désigne une seule question)", () => {
  for (const [id, s] of Object.entries(S)) {
    const nums = s.questions.map((q) => q.num);
    assert.equal(new Set(nums).size, nums.length, id);
    // Un passage mélangé garde les numéros : la question 23 reste la 23, où qu'elle tombe.
    const its = construire(s, hasard(1), (s.officiels || [])[0] || null, null, undefined, hasard(99));
    assert.deepEqual(its.map((it) => it.q.num).sort((a, b) => a - b), nums.slice().sort((a, b) => a - b), id);
  }
});

test("EN-N : la grille de la vue prof — seulement avec ?prof=1, une grille par sujet officiel, projection dans l'ordre du PDF", () => {
  assert.match(html, /<div id="projeter" class="projeter" hidden><\/div>/);
  assert.match(js, /zone\.hidden = !vueProf;\n    if \(!vueProf\) return;/);
  assert.match(js, /officiels\.map\(\(o, k\) => \{/);
  // Un autre sujet officiel : seulement ses questions qui diffèrent du premier (4e 2024-2025 : Q1 et Q6).
  assert.match(js, /filter\(\(it\) => empreinte\(it\) !== premier\.get\(it\.q\.num\)\)/);
  // Graine 1 et pas de hasard d'ordre : le sujet officiel tel que publié.
  assert.match(js, /const items = construire\(sujet, hasard\(1\), officiel, null, officiel, null\);/);
  // Rien ne se valide ni ne se garde : « Question suivante », « Toutes les questions », « Arrêter » sans confirmation.
  assert.match(js, /if \(passation\.projection\) \{\n      if \(passation\.i < passation\.items\.length - 1\) \{ passation\.i\+\+; afficherQuestion\(\); \} else accueil\(\);\n      return;\n    \}/);
  assert.match(js, /\(passation\.projection \? accueil\(\) : repondre\(null\)\)/);
  assert.match(js, /if \(passation\.projection \|\| confirmerAbandon\(\)\) accueil\(\);/);
  // La bonne réponse n'est jamais montrée pendant une question (rien dans afficherQuestion ne lit .juste).
  const affiche = js.slice(js.indexOf("function afficherQuestion()"), js.indexOf("function afficherGrille("));
  assert.doesNotMatch(affiche, /\.juste/);
});
