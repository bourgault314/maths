// Défi calcul, lot « un seul outil » (19/12/2026, planche U-v1 validée par
// Gwenaël) : « Je choisis les étoiles ». La règle (tous les calculs demandés,
// chaque étoile autant de fois qu'il faut), le serveur, et ce que disent les
// deux pages. La chaîne entière : tests/defi-calcul-lot-outil-unique.cjs
// (navigateur, hors CI) et _serveur/tests/lancer.php.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const lire = f => fs.readFileSync(path.join(racine, f), "utf8");
const require = createRequire(import.meta.url);
const EVAL = require("../outils/calcul_mental/defi_calcul_evaluation.js");
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const ETOILES = EVAL.etoilesDeLaCarte(CORE.carte());

const compte = poses => { const n = new Map(); poses.forEach(x => n.set(x.cle, (n.get(x.cle) || 0) + 1)); return [...n.values()].sort((a, b) => a - b); };

test("la règle : avec les étoiles choisies, tous les calculs demandés ; sans, deux fois au plus comme avant", () => {
  const deux = ETOILES.filter(x => x.etage === 8).slice(0, 2);
  const trois = ETOILES.filter(x => x.etage === 8).slice(0, 3);
  assert.equal(EVAL.calculsPossibles(2, 10), 4, "sans choix : deux étoiles, quatre calculs");
  assert.equal(EVAL.calculsPossibles(2, 10, true), 10, "étoiles choisies : dix calculs");
  assert.equal(EVAL.calculsPossibles(0, 10, true), 0, "aucune étoile : rien");
  assert.equal(EVAL.calculsPossibles(1, 40, true), 40);
  for (const graine of [1, 7, 20270125, 2147483646]) {
    assert.deepEqual(compte(EVAL.passageDe(deux, graine, 10, true)), [5, 5], "2 étoiles, 10 calculs : 5 chacune");
    assert.deepEqual(compte(EVAL.passageDe(trois, graine, 10, true)), [3, 3, 4], "3 étoiles, 10 calculs : 3, 3 et 4");
    assert.deepEqual(compte(EVAL.passageDe(deux.slice(0, 1), graine, 20, true)), [20], "une étoile : 20 fois");
    assert.equal(EVAL.passageDe(deux, graine, 10).length, 4, "sans choix : rien ne change");
    assert.deepEqual(EVAL.passageDe(trois, graine, 10, false), EVAL.passageDe(trois, graine, 10), "faux ou absent : pareil");
    // Chaque calcul a sa graine : la même étoile ne redonne pas le même calcul.
    const graines = EVAL.passageDe(deux, graine, 10, true).map(x => x.graine);
    assert.equal(new Set(graines).size, 10, "dix graines différentes");
    // Le même passage quand on le refait (une reprise après une coupure).
    assert.deepEqual(EVAL.passageDe(deux, graine, 10, true), EVAL.passageDe(deux, graine, 10, true));
  }
  // Plus d'étoiles que de calculs : une étoile par calcul, sans doublon.
  const douze = ETOILES.filter(x => x.etage === 8).slice(0, 12);
  const poses = EVAL.passageDe(douze, 5, 10, true);
  assert.equal(new Set(poses.map(x => x.cle)).size, 10);
});

test("la règle est la même chez le professeur (copie octet pour octet)", () => {
  assert.equal(lire("_serveur/public/prof/defi_calcul_evaluation.js"), lire("outils/calcul_mental/defi_calcul_evaluation.js"));
});

test("le serveur : « choix » dans le réglage, tous les calculs demandés, quelques élèves seulement", () => {
  const lib = lire("_serveur/public/lib/evaluation_calcul.php");
  assert.match(lib, /\$choix = array_key_exists\('choix', \$brut\) \? \$brut\['choix'\] : false;\s+if \(!is_bool\(\$choix\)\) return null;/, "vrai ou faux, rien d'autre");
  assert.match(lib, /return evaluation_calcul_au_choix\(\$evaluation\) \? \$calculs : min\(\$calculs, 2 \* \$etoiles\);/, "le total d'un passage");
  assert.match(lib, /\$total = total_passage_evaluation_calcul\(\$evaluation, count\(\$liste\)\);/);
  assert.match(lib, /'choix' => evaluation_calcul_au_choix\(\$evaluation\),\s+'dernier' => array_values\(\$parEtoile\),/, "l'élève reçoit « choix » et son dernier entraînement");
  assert.match(lib, /'inscrits' => evaluation_calcul_au_choix\(\$evaluation\) && \$evaluation\['commune'\] === null\s+\? count\(array_intersect_key\(\$propres, \$eleves\)\) : count\(\$eleves\),/, "les concernés seulement");
});

test("la page de l'élève : ce que le professeur demande, les étoiles dans l'encadré, « Tes scores »", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /choix: brut\.choix === true,/);
  assert.match(page, /EVAL\.passageDe\(dansLaListe, graineEtoiles, e\.calculs, e\.choix\)/, "les calculs du passage suivent « choix »");
  assert.equal((page.match(/EVAL\.calculsPossibles\([^)]*\)/g) || []).every(x => /e\.choix\)$/.test(x)), true, "chaque compte de calculs suit « choix »");
  assert.match(page, /`\$\{pluriel\(n, "étoile"\)\} · \$\{pluriel\(combien, "calcul"\)\} · autant de fois que tu veux\.`/);
  assert.match(page, /const peu = e\.choix && n <= ETOILES_DANS_LA_CARTE_EVAL;/);
  assert.match(page, /`Tes scores sur \$\{sur\}`/);
  assert.match(page, /la dernière fois/);
  // Un élève sans liste ne voit pas l'encadré (quelques élèves seulement).
  // (Relecture Codex : même l'évaluation LANCÉE pour un groupe reste cachée à qui n'en est pas.)
  assert.match(page, /const montree = Boolean\(corrige \|\| \(e && \(e\.liste \|\| \(officielle && !e\.choix\)\)\)\);/);
  // La page dit au serveur qu'elle connaît ce lot ; sans ce mot, le serveur lui cache une évaluation au choix.
  assert.match(page, /JSON\.stringify\(Object\.assign\(\{code: codeSuivi, outil: 2\}, corps \|\| \{\}\)\)/);
  const api = lire("_serveur/public/api/evaluation-calcul.php");
  assert.match(api, /evaluation_calcul_pour_cet_eleve\(\$pdo, evaluation_calcul_en_cours\(\$pdo, \(int\)\$eleve\['classe_id'\]\), \$eleveId, \(\$corps\['outil'\] \?\? null\) === 2\)/);
  assert.match(lire("_serveur/public/lib/evaluation_calcul.php"), /if \(!\$saitChoix\) return null;\s+\$liste = liste_de_l_eleve_evaluation_calcul\(\$pdo, \$evaluation, \$eleveId\);\s+return \$liste === null \|\| \$liste === \[\] \? null : \$evaluation;/);
});

test("la page du professeur : le troisième choix, pour qui, « Faire travailler ce groupe »", () => {
  const prof = lire("_serveur/public/prof/index.php");
  assert.match(prof, /\["choix", "Je choisis les étoiles"\]/);
  assert.match(prof, /\[\["classe", "Toute la classe"\], \["quelques", "Quelques élèves"\]\]/);
  assert.match(prof, /liste: choix\.commune \? "commune" : "chacun", minutes: etat\.minutes, choix: true\}/, "le réglage envoyé dit « choix »");
  assert.match(prof, /const NOM_CHOIX_EVAL = "Ton professeur te demande";/);
  assert.match(prof, /el\("button", "", "Faire travailler ce groupe"\)/);
  assert.match(prof, /travailler\.disabled = Boolean\(evalCalculEnCours\(\)\);/, "une seule évaluation à la fois");
  // Chacun ne reçoit que ce qu'il a raté, parmi les étoiles cochées ; rien de raté : rien reçu (relecture Codex).
  assert.match(prof, /const siennes = selon \? cles\.filter\(cle => etat\.rates\.has\(eleve\.id\) && etat\.rates\.get\(eleve\.id\)\.has\(cle\)\) : cles;\s+if \(!siennes\.length\) return;\s+listes\[eleve\.id\] = siennes;/);
  // La confirmation n'envoie que dans la classe de la question (relecture Codex).
  assert.match(prof, /if \(!classe \|\| classe\.id !== classeId \|\| generation !== generationEvalCalcul \|\| !evalCalculPermis\(\) \|\| evalCalculEnCours\(\)\) return;\s+const fait = await gesteEvalCalcul\("evalcalcul\.ouvrir", aEnvoyer,/);
  // Ce qui vient des résultats quitte le formulaire avec eux.
  assert.match(prof, /if \(evalApercu && evalApercu\.rates\) \{ evalApercu\.rates = null;/);
  assert.match(prof, /const corps = \$\("dc-eval-corps"\);\s+if \(corps\) corps\.textContent = "";/, "et ce qui en est dessiné");
  assert.match(prof, /repondants: passes\.filter\(o => o\.repondues > 0\)\.length,/);
  // Un seul élève : aucun chiffre projeté ne dit son résultat.
  assert.match(prof, /const plusieurs = c\.repondants >= 2;\s+if \(c\.pourcent !== null && plusieurs\)/);
  assert.match(prof, /if \(fermee && ratees\.length && plusieurs\)/);
  // Aucun prénom ni code d'élève n'est écrit ailleurs que dans la carte du professeur.
  assert.doesNotMatch(prof.slice(prof.indexOf("function dessinerChoixEval"), prof.indexOf("function faireTravaillerGroupeEval")), /\.code\b/, "pas de code d'élève dans le formulaire");
});

test("le temps par calcul, à côté de la durée (lot « temps et ceinture », 23/12/2026)", () => {
  const prof = lire("_serveur/public/prof/index.php");
  const debut = prof.indexOf("  function motParCalculEval(");
  const fin = prof.indexOf("\n  }\n", debut);
  assert.ok(debut > 0 && fin > debut);
  const mot = new Function(`const pluriel = (n, un) => n + " " + un + (n > 1 ? "s" : ""); ${prof.slice(debut, fin + 4)}; return motParCalculEval;`)();
  assert.equal(mot(20, 30), "soit 40 secondes par calcul", "l'exemple de Gwenaël");
  assert.equal(mot(5, 10), "soit 30 secondes par calcul");
  assert.equal(mot(10, 10), "soit 1 minute par calcul");
  assert.equal(mot(20, 10), "soit 2 minutes par calcul");
  assert.equal(mot(15, 10), "soit 1 min 30 s par calcul");
  assert.equal(mot(5, 40), "soit environ 8 secondes par calcul", "7,5 : arrondi, et on le dit");
  assert.equal(mot(15, 40), "soit environ 23 secondes par calcul");
  assert.equal(mot(0, 30), "", "sans limite de temps");
  assert.equal(mot(20, 0), "", "aucun calcul");
});
