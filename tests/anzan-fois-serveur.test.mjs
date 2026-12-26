// Anzan × ÷ côté serveur (26/12/2026) : la copie du parcours, et la liste de ce
// que le serveur garde. Le reste : tests/anzan-fois-suivi.test.mjs.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";
import {parcoursComplet, pireParcours} from "../scripts/generer-parcours-reference-anzan-fois.mjs";

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const P = createRequire(import.meta.url)("../outils/calcul_mental/anzan_fois_parcours.js");
const PHP = lire("_serveur/public/lib/applis.php");

test("la copie du serveur est le fichier du site, octet pour octet", () => {
  assert.equal(lire("_serveur/public/prof/anzan_fois_parcours.js"), lire("outils/calcul_mental/anzan_fois_parcours.js"));
});

test("le serveur accepte ce que le moteur envoie, et rien d'autre", () => {
  const i = PHP.indexOf("'anzan-fois' => [");
  const bloc = PHP.slice(i, PHP.indexOf("\n    ],", i));
  const liste = nom => [...new RegExp(`'${nom}' => \\[([^\\]]*)\\]`).exec(bloc)[1].matchAll(/'([^']*)'/g)].map(m => m[1]);
  assert.deepEqual(liste("cles"), P.CLES_SERVEUR);
  assert.deepEqual(liste("mots"), P.MOTS_SERVEUR);
  assert.ok(bloc.includes(`'motifs' => ['${P.MOTIF_SEANCES_PHP}']`), P.MOTIF_SEANCES_PHP);
  for (const v of ["version_min", "version_max", "version_sans_declaration"]) assert.ok(bloc.includes(`'${v}' => ${P.VERSION},`), v);
  const reference = JSON.parse(lire("_serveur/tests/parcours-reference-anzan-fois.json"));
  assert.deepEqual(reference, JSON.parse(JSON.stringify(parcoursComplet())), "node scripts/generer-parcours-reference-anzan-fois.mjs");
  const pire = pireParcours();
  assert.equal(Object.keys(pire.seances).length, 500);
  assert.ok(JSON.stringify(pire).length < 39000, `${JSON.stringify(pire).length} octets`);
});
