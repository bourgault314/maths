// Lot « fiches à imprimer » (23/12/2026) : une série cochée devient une fiche
// (entraînement ou évaluation, feuille entière ou demi-feuille, une à quatre
// versions). La mise en page se mesure dans un navigateur : voir la recette
// tests/defi-calcul-lot-fiches-a-imprimer-ecrans.cjs.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const FICHE = require("../outils/calcul_mental/defi_calcul_fiche.js");
const lire = f => readFileSync(new URL(`../outils/calcul_mental/${f}`, import.meta.url), "utf8");
const page = lire("defi_calcul_modules.html");
const css = lire("defi_calcul_fiche.css");

test("les réponses à plusieurs cases retrouvent leur case, ou sont écrites en entier", () => {
  const v = (texte, reponse) => FICHE.valeursDesCases({texte, reponse});
  assert.deepEqual(v("3/5 − 1/5 = □/□", "2/5"), ["2", "5"]);
  assert.deepEqual(v("135 partagé en 3 : 2 : 4 → □, □ et □", "45, 30 et 60"), ["45", "30", "60"]);
  assert.deepEqual(v("milieu : (□ ; □)", "(−3 ; −4)"), ["−3", "−4"]);
  assert.equal(v("5 − 9 = □", "−4"), null, "une seule case : rien à répartir");
  assert.equal(v("22 = □ × 4 + □", "5 × 4 + 2"), null, "trois nombres pour deux cases : la réponse entière");
  assert.equal(v("2(3𝑥 + 1) = □𝑥 + □", "6𝑥 + 2"), null, "une lettre : la réponse entière");
});

test("la page charge la fiche, et l'impression ne garde qu'elle", () => {
  assert.match(page, /defi_calcul_fiche\.css\?v=/);
  assert.match(page, /defi_calcul_fiche\.js\?v=/);
  assert.ok(page.indexOf('id="fiche-a-imprimer"') < page.indexOf('id="retenir-image"'), "la fiche passe avant les écrans : les flèches des dessins sont trouvées chez elle");
  assert.match(css, /html\.imprime-fiche body > :not\(#fiche-a-imprimer\) \{ display: none !important; \}/);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /\d(?:vw|dvh|vh)\b/, "rien ne dépend de la taille de l'écran");
});

test("le cours de la fiche est celui de l'appli : une seule fonction le dessine", () => {
  assert.equal(page.split("function dessinerRetenir(").length, 2);
  assert.equal((page.match(/dessinerRetenir\(/g) || []).length, 3, "l'écran « À retenir », la fiche, et la fonction");
});
