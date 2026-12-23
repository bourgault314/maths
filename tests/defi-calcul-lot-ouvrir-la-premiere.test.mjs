// Lot « ouvrir la première » de Défi calcul (23/12/2026, choix de Gwenaël) :
// « La première », spécialité maths (l'étage 11, vingt-quatre étoiles), se
// voit par tout le monde. Ce qui fait foi : le défaut du moteur, le premier
// choix du serveur et la dernière ligne du réglage du professeur disent la
// même chose ; une classe réglée plus bas ne bouge pas.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const CARTE = CORE.carte();
const etages = palier => P.carteEleve(P.creerParcours(), CARTE, {aujourdhui: "2026-12-23", palier}).etages.map(e => e.etage);
const jusqua = n => Array.from({length: n}, (_, i) => i + 1);

test("sans réglage (visiteur, classe où rien n'est choisi) : la carte va jusqu'à la première", () => {
  assert.equal(P.SEUILS.seance.paliers, 11);
  assert.equal(P.reglagesParDefaut().palier, 11);
  assert.equal(P.reglagesDeSeance({}).palier, 11);
  assert.deepEqual(P.carteEleve(P.creerParcours(), CARTE, {aujourdhui: "2026-12-23"}).etages.map(e => e.etage), jusqua(11));
});

test("avec un réglage : la classe garde sa ceinture, la seconde comprise", () => {
  for (const n of jusqua(11)) {
    const {palier} = P.reglagesDeSeance({"defi-calcul": {etage: n}});
    assert.equal(palier, n);
    assert.deepEqual(etages(palier), jusqua(n));
  }
  // L'ancien « 4 », tout, est toujours tout.
  assert.equal(P.reglagesDeSeance({"defi-calcul": {palier: 4}}).palier, 11);
});

test("les vingt-quatre étoiles ; « Continuer » commence toujours au CP", () => {
  const carte = P.carteEleve(P.creerParcours(), CARTE, {aujourdhui: "2026-12-23"});
  assert.equal(carte.etages[10].total, 24);
  assert.equal(carte.courant, 1);
});

test("le serveur et la page du professeur : 11 est le défaut, plus rien en préparation", () => {
  assert.match(lire("_serveur/public/lib/applis.php"), /'etage' => \['choix' => \[11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10\]\]/);
  const prof = lire("_serveur/public/prof/index.php");
  const lignes = prof.slice(prof.indexOf("const PALIERS_CALCUL = "), prof.indexOf("const minutesValable"));
  assert.match(lignes, /\[11, "Ceinture noire, 2e dan · première[^"]*", "Ceinture noire, 2e dan · première[^"]*"\]\];/);
  assert.doesNotMatch(lignes, /", true\]/);
  for (const f of ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"]) {
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f);
  }
});
