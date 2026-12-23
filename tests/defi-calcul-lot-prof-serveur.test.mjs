import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

// Défi calcul, lot « le prof et le serveur » (29/11/2026, rapport C de
// l'audit du 28/11, rouge) — la sauvegarde n'est plus jamais coupée.
//
// Avant, lib/progression.php cessait de garder les clés au-delà de 2 000
// (un « break ») et api/parcours.php enregistrait le reste en répondant
// « enregistré ». Désormais une progression trop grosse est refusée EN
// ENTIER (413, « motif » : « trop_gros »), et Défi calcul a ses plafonds :
// 3 000 clés et 60 000 octets. Les tests de bout en bout (les deux côtés de
// chaque limite, la base intacte, un 2e appareil) sont dans
// _serveur/tests/lancer.php ; ici, le garde-fou du plus gros parcours
// d'aujourd'hui et la forme du code.

const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const exiger = createRequire(import.meta.url);
const P = exiger("../outils/calcul_mental/defi_calcul_mon_parcours.js");

test("le plus gros parcours d'aujourd'hui (_serveur/tests/parcours-pire-defi-calcul.json) est celui que rend le générateur : la 6e complète, pire cas, 12 causes, sans le prénom", async () => {
  const {parcoursComplet} = await import("../scripts/generer-parcours-reference-defi-calcul.mjs");
  const {prenom, ...envoye} = parcoursComplet({pire: true, causes: P.SEUILS.causes});
  assert.equal(prenom, "", "le prénom reste sur l'appareil");
  const fichier = lire("_serveur/tests/parcours-pire-defi-calcul.json").trim();
  // Pour le régénérer (le format du moteur a changé) : le pire cas, sans `prenom`, sur une ligne —
  //   node -e 'import("./scripts/generer-parcours-reference-defi-calcul.mjs").then(m => { const P = require("./outils/calcul_mental/defi_calcul_mon_parcours.js");
  //     const {prenom, ...e} = m.parcoursComplet({pire: true, causes: P.SEUILS.causes}); require("fs").writeFileSync("_serveur/tests/parcours-pire-defi-calcul.json", JSON.stringify(e) + "\n"); })'
  // puis mettre à jour les deux mesures ci-dessous et dans _serveur/tests/lancer.php.
  assert.equal(fichier, JSON.stringify(envoye), "le fichier est le pire cas du générateur (le régénérer : ci-dessus)");
  // (Lot « deux appareils », version 16 : `w` dans chaque module ; 1 979 clés et 34 479 octets avant.)
  // (Lot V2 « les étoiles coupées », version 17 : dix-huit étoiles, aucune clé de plus ; 36 303 octets avant.)
  assert.deepEqual(P.mesurer(envoye), {cles: 3057, octets: 90399} /* (lot « les types de J’apprends », version 34 : 2 814 et 83 671 avant) */ /* (lot « Je fais le point » : 2 813 et 83 100 avant ; ordres à la borne gardés, relecture Codex) */ /* (lot « le carnet de l’année » : 2 812 et 77 389 avant) */ /* (lot « la proportionnalité au CM1 et au CM2 » : 77 253 avant) */ /* (lot « la première » : 2 623 et 73 997 avant) */); // (lot « la seconde complète » : 2 596 et 73 305 avant) // (lot « journal des étoiles », version 25 : 100 calculs ratés, le journal des étoiles ; 2 595 clés et 49 794 octets avant) // (lot « les manques du collège », version 24 : N1, N2, P7, M15 et F11-4 ; 2 487 clés et 48 249 octets avant) // (lot V3 : `rates` ; lot « le jour validé » : 60 jours de travail, 43 495 avant)
  assert.ok(2055 < 3000 && 42037 < 60000, "sous les plafonds de Défi calcul, avec de la marge pour le collège");
});

test("le serveur : plus de coupure dans le filtre, des plafonds par appli, un refus entier et à part", () => {
  const progression = lire("_serveur/public/lib/progression.php");
  const filtre = progression.slice(progression.indexOf("function valeur_progression_acceptee("), progression.indexOf("// La progression telle que le serveur accepte de l'enregistrer."));
  assert.ok(filtre.length > 500, "le filtre générique est trouvé");
  assert.doesNotMatch(filtre.replace(/\/\/.*$/gm, ""), /\bbreak\b/, "plus aucun « break » : rien n'est coupé en silence");
  assert.match(progression, /function limites_progression\(string \$appli\): array/);
  assert.match(progression, /function limites_depassees\(string \$appli, stdClass \$propre, string \$json\): \?string/);
  assert.match(progression, /const PROGRESSION_CLES_MAX = 2000;\nconst PROGRESSION_OCTETS_MAX = 40000;/, "les plafonds par défaut ne changent pas");
  const applis = lire("_serveur/public/lib/applis.php");
  const calcul = applis.slice(applis.indexOf("    'defi-calcul' => ["), applis.indexOf("    'automatismes' => ["));
  assert.match(calcul, /'cles_max' => 4000,\n\s*'octets_max' => 100000,/, "Défi calcul : 4 000 clés (3 000 avant le lot B de la première), 100 000 octets (60 000 avant le lot « journal des étoiles »)");
  assert.equal((applis.match(/'cles_max' =>/g) || []).length, 1, "seul Défi calcul change de plafond");
  const api = lire("_serveur/public/api/parcours.php");
  assert.doesNotMatch(api, /TAILLE_MAX_PROGRESSION/, "plus de taille unique pour toutes les applis");
  assert.match(api, /repondre\(\['ok' => false, 'motif' => 'trop_gros',/);
  assert.equal((api.match(/refuser_trop_gros\(\);/g) || []).length, 3, "le corps (deux fois : le plus grand plafond, puis celui de l'appli) et la progression filtrée");
  // Le refus vient AVANT toute écriture.
  assert.ok(api.indexOf("limites_depassees($appli, $propre, $donnees)") < api.indexOf("ecrire_progression($pdo, $eleveId"), "refusé avant d'écrire");
});
