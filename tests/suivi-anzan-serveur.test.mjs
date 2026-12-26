// Lot « Qui voit quoi », lot 4a (23/10/2026) : le serveur de suivi apprend
// Anzan. Ce fichier épingle le TEXTE des fichiers PHP et de l'espace élève (le
// test PHP de _serveur/tests/lancer.php, lui, fait passer les parcours par le
// vrai serveur) : les listes d'applis, la tuile et son dessin, verifier.php.

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const catalogue = lire("_serveur/public/lib/applis.php");
const espace = lire("_serveur/public/index.php");

test("l'API élève accepte « flash-anzan », et le professeur peut le proposer à une classe ou le donner à un élève", () => {
  assert.match(lire("_serveur/public/api/parcours.php"), /const APPLIS_CONNUES = \['defi-tables', 'coffres', 'flash-anzan', 'anzan-fois', 'defi-calcul', 'automatismes', 'defi-conversions', 'splat', 'soley', 'mon-boulier'\];/,
    "sans « flash-anzan » ici, le premier envoi de l'appli répondrait « 400 Application inconnue »");
  assert.match(lire("_serveur/public/api/prof.php"), /const APPLIS_PROPOSABLES = \['defi-tables', 'coffres', 'flash-anzan', 'anzan-fois', 'defi-calcul', 'automatismes', 'defi-conversions', 'splat', 'cours', 'soley', 'mon-boulier'\];/,
    "« Ce que voit Rania » et « Activités de la classe » passent par cette liste");
  const cles = [...catalogue.matchAll(/^\s{4}'([a-z0-9-]+)' => \[$/gm)].map(m => m[1]);
  assert.deepEqual(cles, ["defi-tables", "coffres", "flash-anzan", "anzan-fois", "defi-calcul", "automatismes", "defi-conversions", "splat", "cours", "soley", "mon-boulier"],
    "Anzan juste après Coffres : les applis de calcul mental ensemble, dans l'ordre du catalogue du site");
});

test("la tuile de Mon espace : le soroban comme dessin, et une ligne « N calculs · M jours d'entraînement » lue par le moteur", () => {
  // (23/12/2026 : le boulier est vivant, il affiche les jours d'entraînement ;
  // ses billes sont jouées dans suivi-menu-eleves.test.mjs.)
  assert.match(espace, /if \(ANZANS\.includes\(cle\)\) return boulier\(0, cle\);/, "Anzan a son dessin (sinon : les quatre points par défaut)");
  const jauges = espace.slice(espace.indexOf("  const JAUGES = {"), espace.indexOf("  const moteursEnCours = {};"));
  assert.match(jauges, /"flash-anzan": \{\s*url: "prof\/flash_anzan_parcours\.js\?v=<\?= htmlspecialchars\(\$versionAnzan, ENT_QUOTES\) \?>",\s*global: "MathsGoFlashAnzanParcours",/);
  assert.match(jauges, /const resume = P\.resumeTuile\(brut\);\s*if \(resume\.vide\) return null;/,
    "rien tant qu'aucun calcul n'est fait");
  // Lot B1 : les mots sont ceux du moteur (le résumé, et les grades nommés par nomGrade).
  assert.match(jauges, /return \{lignes: \[\{texte: resume\.texte, bonus: ""\}\], texte: resume\.texte,\s*grade: nom\(prof\.grade\), colonne: nom\(prof\.gradeColonne\),[\s\S]*?jours: Number\.isInteger\(prof\.jours\) \? prof\.jours : 0\};/);
  assert.doesNotMatch(jauges.slice(jauges.indexOf('"flash-anzan"')), /innerHTML/, "rien du serveur ne devient du HTML");
});

test("verifier.php contrôle le moteur Anzan servi localement", () => {
  const verifier = lire("_serveur/public/verifier.php");
  assert.match(verifier, /verif\(\$lignes, "Moteur Anzan servi localement", function \(\) \{\s*\$chemin = __DIR__ \. '\/prof\/flash_anzan_parcours\.js';/);
  assert.match(verifier, /'MathsGoFlashAnzanParcours'/);
});
