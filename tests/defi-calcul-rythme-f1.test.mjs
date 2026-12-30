// Défi calcul : ce que les deux PAGES font des réglages de la séance. Lot F1
// « rythme » (07/11/2026) : « nouveautés par séance » ; remplacé au lot 1 « la
// séance » (12/11/2026, planches validées) par la DURÉE (10 ou 15 minutes) et
// JUSQU'OÙ va l'appli (le palier), pour la classe et pour quelques élèves.
// Le moteur est testé dans defi-calcul-lot-1-seance.test.mjs, le serveur
// dans _serveur/tests/lancer.php.
//  - la page de l'élève passe les réglages au moteur PARTOUT où elle lit la
//    séance, les prend dans les deux réponses du serveur (identité, billet),
//    les oublie avec le code, et écrit la durée dans « Comment ça marche ? » ;
//  - la page du professeur les règle dans « Régler Défi calcul » (pour la
//    classe, puis « Autrement pour quelques élèves ») et les envoie : la
//    classe par classes.modifier, chaque élève par eleves.reglages.

import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";

const lire = chemin => readFile(new URL(chemin, import.meta.url), "utf8");

test("page élève : chaque lecture de la séance passe les réglages au moteur", async () => {
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  // (Lot K1 : `etatSeance` remplace `fileSeance` ; la carte et une étoile
  // lisent le palier par optionsCarte.)
  const appels = [...page.matchAll(/PARCOURS\.(etatSeance|ouvrirSeance|fermerSeance)\(([^)]*\))?/g)].map(m => m[0]);
  assert.ok(appels.length >= 4, `${appels.length} appels`);
  appels.forEach(appel => assert.match(appel, /optionsSeance\(/, `sans les réglages : ${appel}`));
  [...page.matchAll(/PARCOURS\.(carteEleve|etatEtoile)\(([^)]*\))?/g)].map(m => m[0])
    .forEach(appel => assert.match(appel, /optionsCarte\(\)/, `sans le palier : ${appel}`));
  assert.match(page, /const optionsCarte = \(\) => \(\{aujourdhui: jourCourant\(\), palier: palierRegle\(\), depart: departRegle\(\), prof: MODE_PROF, ouvertes: clesEvaluation\(\)\}\);/);
  [...page.matchAll(/PARCOURS\.(commencerPaquet|tirerCalculsDuJour|terminerCalculsDuJour)\(parcours, [^\n]*/g)].map(m => m[0])
    .forEach(appel => assert.match(appel, /palier: palierRegle\(\)|\(parcours, options\)/, `sans le palier : ${appel}`)); // (`options` : celles de finish, palier compris)
  // (Lot 5e-A : sans code, « ?essai=1 » ouvrait aussi « La 5e » ; lot « le jour validé » : le défaut l'ouvre, la clé ne sert plus.)
  // (Lot 4e-A1 : en mode professeur, le plus haut étage — la 4e cachée ; sans code, le défaut.)
  assert.match(page, /function reglagesSeance\(\) \{\s*if \(MODE_PROF\) return Object\.assign\(\{\}, PARCOURS\.reglagesParDefaut\(\), \{palier: PARCOURS\.SEUILS\.seance\.etagesMax\}\);\s*if \(!codeSuivi\) return PARCOURS\.reglagesParDefaut\(\);\s*return reglagesDeLEleve;/,
    "10 minutes ; tout en mode professeur, le défaut sans code");
  assert.match(page, /function optionsSeance\(aujourdhui = jourCourant\(\)\) \{\s*return Object\.assign\(\{aujourdhui\}, reglagesSeance\(\), \{depart: departRegle\(\)\}\);/);
  // Le palier aussi là où la séance avance (les étapes jouées). (Lot K1 :
  // « Mon module » et `competenceCourante` sont partis.)
  // (Correctif K1, 26/11 : avec la source de l'onglet, pour le temps réuni de deux appareils.)
  assert.match(page, /const optionsDeBilan = \(\) => \(\{aujourdhui: jourCourant\(\), carte: CARTE, seance: enSeance\(\) && !MODE_PROF, palier: palierRegle\(\), depart: departRegle\(\), source: SOURCE, ouvertes: clesEvaluation\(\)\}\);/);
  assert.doesNotMatch(page, /PARCOURS\.(moduleCourant|competenceCourante|fileSeance)\(/, "plus d'ancien moteur");
  // Les deux réponses du serveur qui portent les réglages.
  assert.equal((page.match(/noterReglages\(code, (?:reponse\.donnees|donnees)\.reglages\)/g) || []).length, 2, "identité et billet");
  assert.match(page, /codeSuivi = code;[\s\S]{0,200}reglagesDeLEleve = PARCOURS\.chargerReglagesOnglet\(stockageSession\(\), code\);/, "un autre code : ses réglages");
  // Relecture de Codex (lot F1) : le réglage reçu vaut même si l'onglet ne
  // peut pas le ranger ; une séance NEUVE relit le réglage (2 s au plus).
  // (Lot « finir la séance » : le jour de cette lecture est noté entre les deux.)
  assert.match(page, /reglagesDeLEleve = PARCOURS\.reglagesDeSeance\(reglages\);\s*(?:reglagesLus = [^;\n]*;\s*)?PARCOURS\.sauverReglagesOnglet\(stockageSession\(\), code, reglages\);/,
    "en mémoire d'abord, rangé ensuite");
  assert.match(page, /async function lancerSeance\(\) \{\s*if \(ouvertureEnCours\) return;\s*if \(!PARCOURS\.seanceOuverte\(parcours, jourCourant\(\)\) && suiviActif\(\) && !suiviHorsLigne\) \{/);
  assert.match(page, /await Promise\.race\(\[rafraichirReglages\(\), new Promise\(fini => window\.setTimeout\(fini, 2000\)\)\]\);/);
  assert.match(page, /if \(sync\.detache\) \{ finAttente\(\); return; \}(?:\s*\/\/[^\n]*)*\s*if \(envoisRetenus\(\)\) \{ demarrageEnAttente = true; finAttente\(\); return; \}\s*demarrageEnAttente = false;\s*rafraichirReglages\(\);/, "la lecture du démarrage est celle qu'on attend");
  // « Comment ça marche ? » : la durée réglée.
  assert.match(page, /<span id="notice-minutes">10&nbsp;minutes<\/span>/);
  assert.match(page, /\$\("notice-minutes"\)\.textContent = `\$\{reglagesSeance\(\)\.minutes\}\\u00a0minutes`;/);
  // Plus rien du lot F1.
  ["nouveautesReglees", "nouveautesDeLaClasse", "notice-nouveautes", "DETAIL_NOUVEAU_RANG", "chose nouvelle"].forEach(mot => assert.ok(!page.includes(mot), mot));
  assert.match(page, /defi_calcul_mon_parcours\.js\?v=20261230-1/, "le moteur change d'adresse");
});

test("page élève : la carte n'a d'étage ouvert que jusqu'au réglage du professeur (lot K1)", async () => {
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  // Le moteur ferme les étages au-delà du palier réglé (carteEleve, palier) ;
  // le mode professeur les ouvre tous (prof: MODE_PROF).
  assert.match(page, /const carteDuJour = \(\) => PARCOURS\.carteEleve\(parcours, CARTE, optionsCarte\(\)\);/);
  // Plus de test de module ni d'escalier borné par palier.
  ["marchesDuTest", "renderParcoursPaliers", "Jusqu’au palier"].forEach(mot => assert.ok(!page.includes(mot), mot));
});
test("page prof : « Régler Défi calcul » — la durée et le palier pour la classe, autrement pour quelques élèves", async () => {
  const page = await lire("../_serveur/public/prof/index.php");
  assert.match(page, /if \(CEINTURES_REGLEES\[cle\]\) corps\.append\(\.\.\.choixCalcul\(\)\);/);
  assert.match(page, /if \(CEINTURES_REGLEES\[cle\]\) \{ corps\.append\(\.\.\.autrementPourQuelquesEleves\(\)\); return; \}/);
  // Relecture Codex du lot 1 : fusion à trois (seul ce que la fenêtre a changé
  // part, posé sur l'état actuel de l'élève) ; les réglages aussi quand l'appli
  // n'est ouverte qu'à quelques élèves ; le bilan nomme les élèves non envoyés.
  assert.match(page, /if \(voulu === valeurPropre\(d, nom, eleve\.id\)\) return;/);
  assert.match(page, /reglages: reglagesVoulus\(eleve, b\.calcul, depart\.calcul\)/);
  assert.doesNotMatch(page, /b\.cle === "defi-calcul" && b\.classeOuverte/);
  assert.match(page, /aChanger\.concat\(aRegler\)\.forEach/);
  assert.match(page, /`Les autres : \$\{c\.minutes\} minutes, /);
  assert.match(page, /"Durée d’une séance"/);
  // (Lot K2 « le professeur », planche K2-6 : le réglage se dit en ceintures.)
  assert.match(page, /"Jusqu’à quelle ceinture"/);
  assert.match(page, /"15 minutes : plus de temps pour apprendre, pour une classe qui en a besoin\."/);
  assert.match(page, /auDela: "Au-delà, l’élève ne voit pas les étages, et ce qu’il y a déjà gagné ne revient pas dans ses calculs du jour\."/);
  // (Lot « Autrement, élève par élève » : l'aide dit aussi quand personne n'est réglé autrement.)
  assert.match(page, /const aide = lignes\.length \? "Le choix de l’élève l’emporte sur celui de la classe\." : "Tous les élèves suivent la classe\.";\s*return \[el\("h3", "", "Autrement pour quelques élèves"\), el\("p", "aide", aide\)/);
  // (Lot K1b : six étages, un par classe ; le réglage part sous le nom « etage ».)
  // (Lot K2 : les mêmes six étages, dits en ceintures, la classe à côté.)
  assert.match(page, /const PALIERS_CALCUL = \[\[1, "Ceinture blanche-jaune · CP", "Ceinture blanche-jaune · CP"\],\s+\[2, "Ceinture jaune · CE1", "Ceinture jaune · CE1"\], \[3, "Ceinture jaune-orange · CE2", "Ceinture jaune-orange · CE2"\],\s+\[4, "Ceinture orange · CM1", "Ceinture orange · CM1"\], \[5, "Ceinture verte · CM2", "Ceinture verte · CM2"\],\s+\[6, "Ceinture bleue · 6e", "Ceinture bleue · 6e"\],[^\]]*\[7, "Ceinture violette · 5e", "Ceinture violette · 5e"\],\s+(\/\/[^\n]*\s+)*\[8, "Ceinture marron · 4e", "Ceinture marron · 4e"\],[\s\S]*?\[9, "Ceinture noire · 3e", "Ceinture noire · 3e"\],\s+(\/\/[^\n]*\s+)*\[10, "Ceinture noire, 1er dan · seconde", "Ceinture noire, 1er dan · seconde"\],\s+(\/\/[^\n]*\s+)*\[11, "Ceinture noire, 2e dan · première spé", "Ceinture noire, 2e dan · première spé"\]\];/); // (lot « la première » : cachée) // (lot « la seconde » : cachée ; lot « un seul ? dans les flèches » : ouverte) (lot « ajouts de la 3e » : la 3e ouverte) (lot 4e-A1 : la 4e en préparation ; lot « ouvrir la 4e » : ouverte, le défaut) (lot 3e-A : la 3e en préparation) (lot 5e-A : la 5e ; lot « le jour validé » : plus « en préparation », le défaut)
  assert.match(page, /const palier = ceintureDe\(r\.etage, cle\) \? r\.etage : CEINTURES_REGLEES\[cle\]\.defaut;/);
  assert.doesNotMatch(page, /r\.palier\b|propre\.palier\b|pourLAppli\.palier\b/, "plus rien ne part ni ne se lit sous l'ancien nom");
  // (Lot « Autrement, élève par élève » : une ligne par ÉLÈVE réglé autrement,
  // plus une ligne par valeur — tests/defi-calcul-lot-autrement-par-eleve.test.mjs.)
  assert.match(page, /const lignes = ordreDeLaFeuille\(eleves \|\| \[\]\)\.filter\(eleve => ids\.has\(eleve\.id\)\)\.map/);
  // L'état de départ, le brouillon, ce qui part.
  assert.match(page, /calcul: CEINTURES_REGLEES\[cle\] \? calculDeLaClasse\(cle\) : null,/);
  assert.match(page, /calcul: etat\.calcul \? copierCalcul\(etat\.calcul\) : null,/);
  assert.match(page, /if \(b\.calcul && b\.calcul\.minutes !== depart\.calcul\.minutes\) pourLAppli\.minutes = b\.calcul\.minutes;/);
  assert.match(page, /if \(b\.calcul && b\.calcul\.palier !== depart\.calcul\.palier\) pourLAppli\.etage = b\.calcul\.palier;/);
  assert.match(page, /if \("minutes" in voulu && neuf\.calcul\.minutes !== b\.calcul\.minutes\) return false;/, "relu après une réponse perdue");
  // (Correctif 5e-A : et « etages » quand l'étage change — une page d'avant le lot ne le dit pas, le serveur la refuse.)
  assert.match(page, /await appelBorne\("eleves\.reglages", Object\.assign\(\{eleve_id: eleve\.id, avant: eleve\.reglages \|\| \{\}, reglages\}, avecEtages\(eleve\.reglages, reglages\)\)\);/, "un élève : avec « avant »");
  assert.match(page, /if \(CEINTURES_REGLEES\[cle\]\) details\.push\(\.\.\.texteCalcul\(calculDeLaClasse\(cle\)\)\);/, "la ligne du haut");
  assert.match(page, /if \(autrement\) morceaux\.push\(`autrement pour \$\{autrement\} élève\$\{autrement > 1 \? "s" : ""\}`\);/);
  // Plus rien du lot F1.
  ["choixNouveautes", "nouveautesPourLaClasse", "texteNouveautes", "Nouveautés par séance\""].forEach(mot => assert.ok(!page.includes(mot), mot));
  // La copie du moteur dans prof/ est identique (suivi-moteur-copie le vérifie aussi).
  assert.equal(await lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"), await lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"));
});

test("serveur : une page d'avant le lot 1 (version 6) ne réécrit pas la progression de Défi calcul", async () => {
  const applis = await lire("../_serveur/public/lib/applis.php");
  const api = await lire("../_serveur/public/api/parcours.php");
  const moteur = await lire("../outils/calcul_mental/defi_calcul_mon_parcours.js");
  // Lot G1 : 5 ; correctif S1 : 6 ; lot 1 « la séance » : 7 (`l` et le plan à
  // 11 nombres, qu'une page de version 6 effacerait).
  // Lot 4 « les ceintures » : 8 (`ceintures`, qu'une page de version 7 effacerait).
  // Lot 6 « programmes 2 » : 9 (F6 et F9 ont un niveau de plus).
  // Lot F4 « personne ne reste bloqué » : 10 (`ar` et `paliers`).
  // Lot C2 : 11 (M1 et D8 en deux niveaux, doubles puis moitiés).
  // Lot K1 « la carte chez l'élève » : 12 (des étoiles, leur compteur ; plus
  // de `ok`, `f`, `t`, `l`).
  // Lot K1b « les bases en trois classes » : 13 (six étages, neuf étoiles de plus).
  // Lot P1 « tout ouvert » : 14 (la sorte d'un calcul raté rangée dans `x`).
  // Lot « la 6e complète » : 15 (F11 a un niveau de plus, D16 arrive).
  assert.match(moteur, /const VERSION = 36;/); // (lot « deux appareils » : 16 ; lot V2 : 17 ; lot V3 : 18)
  const bloc = applis.slice(applis.indexOf("'defi-calcul' => ["), applis.indexOf("'automatismes' => ["));
  assert.match(bloc, /'version_min' => 29,/); // (lot « deux appareils » : 16 ; lot V2 : 17 ; lot V3 : 18)
  assert.equal((applis.match(/'version_min' =>/g) || []).length, 9, "Défi calcul, Défi tables, Coffres, Anzan et Anzan × ÷ (26/12/2026) (les marches du Flash, 28/11/2026), SPLAT!, Défi conversions (lot 5, 06/12/2026), Solèy (étape 3, 18/12/2026), Mon boulier (25/12/2026)");
  assert.match(api, /\$versionMin = CATALOGUE_APPLIS\[\$appli\]\['version_min'\] \?\? null;[\s\S]{0,200}if \(!is_int\(\$version\) \|\| \$version < \$versionMin\) \{\s*erreur\("Page ancienne : recharge la page\.", 400\);/);
  assert.ok(api.indexOf("$versionMin") > api.indexOf("if (!empty($corps['lire']))"));
  assert.ok(api.indexOf("$versionMin") < api.indexOf("$resultat = ecrire_progression("));
  // Le réglage par élève est rangé à part : jamais dans les ajouts.
  assert.match(applis, /function reglages_eleve_recus\(mixed \$recus\): array/);
  assert.match(applis, /foreach \(\$propres\[\$cle\] \?\? \[\] as \$nom => \$valeur\) \$reglage\[\$nom\] = \$valeur;/);
  assert.match(applis, /if \(is_int\(\$defaut\)\) \$listes\[\$nom\] = \$defaut;/, "listes_declarees ne voit que les listes : un choix ne se donne pas « en plus »");
});
