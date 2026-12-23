// Lot « une question à la fois » (23/12/2026, demande de Gwenaël) : dans les
// tables, chaque réponse ajoutait une ligne sous la bande ; sur ordinateur,
// le clavier descendait jusqu'à sortir de l'écran, puis la bande rapetissait
// au « Bravo ». Une liste de lignes `fil` tient maintenant sur deux lignes,
// du début à la fin (l'écran : defi-calcul-lot-une-question-a-la-fois-ecrans.cjs).
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
const css = lire("../outils/calcul_mental/defi_calcul.css");

test("la page ne montre que la question en cours et une ligne à côté", () => {
  assert.match(page, /const deuxLignes = lesEtapes\.length > 1 && lesEtapes\.some\(e => e\.fil\);/);
  assert.match(page, /if \(deuxLignes && !etape\.finSeule && \(index < premiereVue \|\| index > courante\)\) return;/);
  assert.match(page, /const premiereVue = finSeule \? courante : courante - 1;/);
  assert.doesNotMatch(page, /if \(etape\.fil && !revelees && index > serie\.etape\) return;/);
  // La place de la ligne du dessus, gardée dès la première question.
  assert.match(page, /if \(deuxLignes && premiereVue < 0 && lignes\.firstElementChild\)/);
  assert.match(css, /\.dc-deux-lignes > span\.dc-place \.cel \{ visibility: hidden; \}/);
});

test("rien ne pousse « Valider » hors de l'écran : la taille se recalcule", () => {
  assert.equal(page.split("garderValiderAEcran();").length - 1, 2, "J'apprends et « Avec le schéma »");
  assert.match(page, /function garderValiderAEcran\(\) \{[^}]*scrollHeight > carte\.clientHeight && bouton\.getBoundingClientRect\(\)\.bottom > carte\.getBoundingClientRect\(\)\.bottom - 2\) ajusterEchelle\(\);/);
});

test("ce qui ne se voit plus en bas reste dans le dessin : chaque case de la bande trouvée", () => {
  ["M4-3", "M4-4", "M4-5", "M4-6", "M4-7", "M4-8"].forEach(cle => {
    const {represente} = CORE.niveauDe(cle).niveau.apprends;
    const fils = represente.etapes.filter(e => e.fil).length;
    assert.ok(fils >= 6, `${cle} : ${fils} lignes`);
    represente.dessins.slice(0, fils + 1).forEach((d, i) => assert.equal(d.trouvees.length, i, `${cle}, après ${i} réponses`));
  });
});
