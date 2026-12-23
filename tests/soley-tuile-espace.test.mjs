// La tuile Solèy de Mon espace (23/12/2026, retour de Gwenaël : « juste le
// petit soleil sur un grand truc blanc, c'est pas joli ») : le ciel de la
// vignette, le médaillon du monde où en est l'élève, un point par monde.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const page = lire("_serveur/public/index.php");
const ui = lire("outils/club_maths/soley/js/ui.js");
const P = createRequire(import.meta.url)("../_serveur/public/prof/soley-parcours.js");

function objet(source, debut, fin) {
  const i = source.indexOf(debut);
  assert.ok(i >= 0, debut);
  return new Function(`return ${source.slice(i + debut.length, source.indexOf(fin, i) + fin.length - 1)}`)();
}
const MONDES = objet(page, "const MONDES_SOLEY = ", "\n  };");
const morceau = (de, a) => page.slice(page.indexOf(de), page.indexOf(a, page.indexOf(de)));

test("les médaillons : les dessins et les teintes de la carte du jeu, un par monde", () => {
  const dessins = objet(ui, "const ICONES_MONDES=", "\n};");
  const teintes = objet(ui, "const TEINTES=", "};");
  assert.deepEqual(Object.keys(MONDES), P.MONDES.map(m => m.id), "les mondes du moteur, dans l'ordre");
  for (const id of Object.keys(MONDES)) {
    assert.equal(MONDES[id].dessin, dessins[id].replace(/\s*\n\s*/g, ""), `${id} : le dessin de ui.js`);
    assert.equal(MONDES[id].teinte, teintes[id], `${id} : la teinte de ui.js`);
  }
});

test("la jauge : le monde le plus loin où l'élève a joué, avec ses niveaux à lui", () => {
  const entree = page.slice(page.indexOf('global: "MathsGoSoleyParcours",'));
  const lecteur = new Function(`return ({${entree.slice(entree.indexOf("lecteur:"), entree.indexOf("\n      }\n") + 8)}}).lecteur;`)();
  assert.equal(lecteur(P, P.creer()), null, "rien de réussi : pas de jauge");
  let p = P.noterVictoire(P.creer(), "lg01", {fruits: 0, pieces: 9}, "2026-12-01");
  assert.deepEqual([lecteur(P, p).monde.id, lecteur(P, p).monde.fait, lecteur(P, p).monde.rang], ["lagon", 1, 1]);
  p = P.noterOuverture(p, "pi01", "2026-12-02");
  p = P.noterOuverture(p, "lg02", "2026-12-03");
  const {monde} = lecteur(P, p);
  assert.deepEqual([monde.id, monde.nom, monde.fait, monde.rang, monde.sur], ["pitons", "Les pitons", 0, 3, 9],
    "revenir au lagon ne fait pas redescendre");
});

test("une jauge abîmée (copie de l'onglet) ne donne ni monde ni dessin inventé", () => {
  const code = morceau("  function mondeSoley(jauge)", "  // Le voyage : un point par monde") + morceau("  const MONDES_SOLEY = {", "  const FLECHE = ");
  const {mondeSoley, medaillonSoley} = new Function("texteCourt", "icone", `${code}\nreturn {mondeSoley, medaillonSoley};`)(t => t.slice(0, 60), cle => `<${cle}>`);
  const bon = {id: "foret", nom: "La forêt", fait: 2, total: 9, rang: 4, sur: 9};
  assert.deepEqual(mondeSoley({monde: bon}), bon);
  for (const faux of [null, {}, {...bon, nom: 3}, {...bon, fait: "2"}, {...bon, rang: -1}, {...bon, total: 1e9}]) assert.equal(mondeSoley({monde: faux}), null);
  for (const id of ["<img>", "constructor", "__proto__", 3, null]) assert.equal(medaillonSoley(id), "<soley>");
  assert.match(medaillonSoley("foret"), /#cdebc6/);
});
