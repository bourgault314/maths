// Lot « Imprimer dans Ma classe » (23/12/2026) : le professeur imprime la série
// cochée, ou une série gardée. La fiche se compose dans la page de Défi calcul.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const prof = lire("../_serveur/public/prof/index.php");
const page = lire("../outils/calcul_mental/defi_calcul_modules.html");

test("l'adresse porte les étoiles et le nombre de calculs, après le « # », et rien d'autre", () => {
  const debut = prof.indexOf("  function imprimerSerieEval(");
  const code = prof.slice(debut, prof.indexOf("\n  }\n", debut) + 4);
  const ouvertes = [];
  new Function("window", "APPLI_CALCUL", `${code}\nreturn imprimerSerieEval;`)({open: (...x) => ouvertes.push(x)}, "https://mathsgo.re/page.html")(["M7-3", "D6-2"], 20);
  assert.deepEqual(ouvertes, [["https://mathsgo.re/page.html#imprimer=M7-3,D6-2&calculs=20", "_blank", "noopener"]]);
});

test("Ma classe : le geste, et le bouton d'une série gardée", () => {
  assert.match(prof, /bi\.disabled = !choix\.cles\.length;/);
  assert.match(prof, /imprimerSerieEval\(choix\.cles, etat\.calculsChoix\)/);
  assert.match(prof, /geste\("Imprimer", serie\.nom, \(\) => imprimerSerieEval\(cles, serie\.calculs\)\)/);
});

test("la page : jamais avec un code d'élève ni le mode professeur, des étoiles connues seulement", () => {
  const debut = page.indexOf("      function imprimerDepuisMaClasse(");
  const code = page.slice(debut, page.indexOf("\n      }\n", debut));
  assert.match(code, /\$\("dc-onglets"\)\.hidden \|\| !peutEffacer\(\)/);
  assert.match(code, /poserSerie\(c, /, "le tri des étoiles d'une série rangée");
  assert.match(code, /if \(!c\.choisies\.size\) return;/);
  assert.ok(page.indexOf("      imprimerDepuisMaClasse();") > page.indexOf("// [aiguillage:fin]"), "après l'arrivée d'un élève");
});
