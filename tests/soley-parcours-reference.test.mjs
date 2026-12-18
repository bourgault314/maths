// Solèy, étape 3 (18/12/2026) : les parcours de référence du serveur
// (_serveur/tests/parcours-*-soley.json) sont ceux que produit le moteur
// d'aujourd'hui, et le pire cas est bien la frontière de depasse() : le plus
// gros parcours que le jeu accepte d'envoyer, puis un niveau de plus, refusé.
// Le test PHP (_serveur/tests/lancer.php) vérifie que le serveur dit pareil.
// Si ce test rougit : node scripts/generer-parcours-reference-soley.mjs

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {parcoursReference, pireEtTropGros} from "../scripts/generer-parcours-reference-soley.mjs";

const require = createRequire(import.meta.url);
const M = require("../outils/club_maths/soley/js/parcours.js");
const lire = (nom) => JSON.parse(readFileSync(new URL(`../_serveur/tests/${nom}`, import.meta.url), "utf8"));

test("le parcours de référence de Solèy est à jour", () => {
  assert.deepEqual(lire("parcours-reference-soley.json"), parcoursReference());
});

test("le pire parcours accepté par le jeu et le premier refusé sont à jour", () => {
  const {pire, trop} = pireEtTropGros();
  assert.deepEqual(lire("parcours-pire-soley.json"), pire);
  assert.deepEqual(lire("parcours-trop-gros-soley.json"), trop);
});

test("le pire cas est la frontière exacte de depasse()", () => {
  const pire = lire("parcours-pire-soley.json");
  const trop = lire("parcours-trop-gros-soley.json");
  assert.equal(M.depasse(pire), null, JSON.stringify(M.mesurer(pire)));
  assert.notEqual(M.depasse(trop), null, JSON.stringify(M.mesurer(trop)));
  assert.equal(Object.keys(trop.n).length, Object.keys(pire.n).length + 1);
  // Le compte du moteur est celui du serveur (strlen de json_encode) : le
  // parcours n'a que des nombres, des booléens et des dates, rien que PHP
  // écrirait autrement (pas de « / », pas d'accent).
  assert.doesNotMatch(JSON.stringify(trop), /[\/\u0080-\uffff]/);
  assert.ok(M.CARTE_NIVEAUX.length < Object.keys(pire.n).length, "la carte d'aujourd'hui tient largement");
});

test("le catalogue du serveur déclare les clés et les motifs du moteur", () => {
  const applis = readFileSync(new URL("../_serveur/public/lib/applis.php", import.meta.url), "utf8");
  const bloc = applis.slice(applis.indexOf("    'soley' => ["));
  const cles = bloc.match(/'cles' => \[([^\]]*)\]/)[1].match(/'([^']+)'/g).map(c => c.slice(1, -1));
  assert.deepEqual(cles, [...M.CLES_SERVEUR]);
  const motifs = bloc.match(/'motifs' => \[(.*)\],\n/)[1].match(/'([^']+)'/g).map(c => c.slice(1, -1));
  assert.deepEqual(motifs, M.motifsPhp());
  assert.match(bloc, /'disponible' => true/);
  assert.match(bloc, /'url' => 'https:\/\/mathsgo\.re\/outils\/club_maths\/soley\.html'/);
});
