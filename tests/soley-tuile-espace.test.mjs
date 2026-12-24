// La tuile Solèy de Mon espace (23/12/2026, choix de Gwenaël) : un dessin fixe,
// l'île vue du large sous un soleil aux cinq rayons, comme le drapeau ; dessous,
// le monde où en est l'élève et ses soleils.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const page = lire("_serveur/public/index.php");
const P = createRequire(import.meta.url)("../_serveur/public/prof/soley-parcours.js");

const morceau = (de, a) => page.slice(page.indexOf(de), page.indexOf(a, page.indexOf(de)));

test("la jauge : le monde le plus loin où l'élève a joué", () => {
  const entree = page.slice(page.indexOf('global: "MathsGoSoleyParcours",'));
  const lecteur = new Function(`return ({${entree.slice(entree.indexOf("lecteur:"), entree.indexOf("\n      }\n") + 8)}}).lecteur;`)();
  assert.deepEqual(lecteur(P, P.creer()), {neuve: true, monde: {id: "lagon", nom: "Le lagon"}, soleils: 0}, "rien de réussi : le premier monde, sans compteur à zéro (Gwenaël, 23/12/2026)");
  let p = P.noterVictoire(P.creer(), "lg01", {fruits: 0, pieces: 9}, "2026-12-01");
  assert.deepEqual(lecteur(P, p).monde, {id: "lagon", nom: "Le lagon"});
  p = P.noterOuverture(p, "pi01", "2026-12-02");
  p = P.noterOuverture(p, "lg02", "2026-12-03");
  assert.deepEqual(lecteur(P, p).monde, {id: "pitons", nom: "Les pitons"}, "revenir au lagon ne fait pas redescendre");
});

test("une jauge abîmée (copie de l'onglet) ne donne pas de monde inventé", () => {
  const code = morceau("  function mondeSoley(jauge)", "  // Le dessin d'une porte pour CET élève");
  const mondeSoley = new Function("texteCourt", `${code}\nreturn mondeSoley;`)(t => t.slice(0, 60));
  const bon = {id: "foret", nom: "La forêt"};
  assert.deepEqual(mondeSoley({monde: bon}), bon);
  for (const faux of [null, {}, {...bon, nom: 3}, {...bon, nom: ""}, "foret"]) assert.equal(mondeSoley({monde: faux}), null);
});
