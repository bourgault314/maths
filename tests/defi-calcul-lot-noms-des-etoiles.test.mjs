// Défi calcul, lot « noms des étoiles » (25/12/2026) : les noms relus un par un
// avec Gwenaël. Un nom dit l'opération avec les mots du programme, il est
// unique, et « retrancher » ou « retirer » n'y sont plus : on soustrait.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {test} from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const espaces = texte => texte.replace(/[\u00a0\u202f]/g, " ");
const nom = cle => espaces(CORE.nomCompetence(cle));

test("les noms relus : le calcul se lit dans le nom", () => {
  assert.deepEqual(["A2-1", "A2-4", "A10-2", "A11-2", "M9-1", "F10-2", "E1-2", "L2-2", "X3-2"].map(nom), [
    "Compléter : de 73 à 80", "Compléter : de 450 à 1 000", "Ajouter 2, 3… 9 en passant la dizaine", "Soustraire 1, 2… 9",
    "Multiplier par 9, par 19", "Fractions + et − : dénominateurs plus grands", "Équations : 3𝑥 + 5 = 20", "Développer : 4(5𝑥 + 3)", "Encadrer une racine carrée"]);
});

test("aucun nom en double ; ni « retrancher », ni « retirer », ni « un chiffre » pour un nombre", () => {
  const noms = CORE.ORDRE.map(nom);
  assert.equal(new Set(noms.map(n => n.toLowerCase())).size, noms.length);
  const lignes = Object.values(CORE.LIGNES).flatMap(etage => etage.map(([titre]) => espaces(titre)));
  for (const texte of [...noms, ...lignes, ...CORE.MODULES.map(m => espaces(m.nom))]) {
    assert.doesNotMatch(texte, /retranch|retir|(?:ajouter|soustraire) un chiffre/i, texte);
  }
});

test("une fraction sans chiffre, 𝑥/2, est dessinée elle aussi, jamais écrite avec une barre oblique", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.ok(CORE.ORDRE.some(cle => nom(cle).includes("𝑥/2")));
  assert.ok(page.includes("morceau.split(/((?:\\d+|𝑥)\\/\\d+)/u)"));
});

test("la page du professeur reçoit les mêmes noms", () => {
  for (const fichier of ["defi_calcul_core.js", "defi_calcul_enonces.js"]) {
    assert.equal(lire(`_serveur/public/prof/${fichier}`), lire(`outils/calcul_mental/${fichier}`), fichier);
  }
});
