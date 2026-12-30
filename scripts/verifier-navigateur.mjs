#!/usr/bin/env node
/*
 * Les recettes au navigateur de maths&go — celles que « node --test » ne découvre pas.
 *
 * Avant le 11/11/2026, vingt-cinq recettes de tests/ (des .cjs sans « .test. » dans le nom,
 * plus les deux batteries Python de Solèy) ne tournaient que si quelqu'un pensait à les
 * lancer à la main : l'audit des tests en a trouvé de rouges depuis septembre sans que
 * personne le voie. Ce script les rassemble et les lance.
 *
 *   node scripts/verifier-navigateur.mjs              les recettes des applis touchées par la
 *                                                     branche (par rapport à origin/main),
 *                                                     plus les contrôles rapides du catalogue
 *   node scripts/verifier-navigateur.mjs --tout       toutes les recettes (≈ 30 min)
 *   node scripts/verifier-navigateur.mjs --appli coffres   les recettes d'une appli
 *   node scripts/verifier-navigateur.mjs --liste      ce qui existe, sans rien lancer
 *
 * « npm run verifier » l'appelle à la fin, en mode ciblé : un lot qui touche Coffres
 * magiques joue les recettes de Coffres, et rien de ce qui ne le concerne pas.
 *
 * Une dépendance absente (Playwright, jsdom, @napi-rs/canvas, Playwright pour Python) est
 * une ERREUR, jamais un vert par omission. Ces dépendances ne sont pas dans le dépôt (la CI
 * ne fait pas d'installation) : elles se cherchent dans l'installation de Node, dans
 * NODE_PATH, puis dans le dossier « outils-tests » posé À CÔTÉ du dépôt (le même pour le
 * dossier principal et pour chaque worktree), puis dans ~/Developer/MathsGo-Code/outils-tests
 * (pour un worktree rangé ailleurs), ou dans MATHSGO_OUTILS_TESTS. Version de
 * Playwright : 1.65.0 (celle de l'audit) — avec 1.63, l'horloge de page.clock ne fait pas
 * avancer la séance de defi-calcul-g1-ecrans.cjs, qui rougit sans défaut de l'appli.
 *
 * Gardé par tests/verifier-navigateur.test.mjs : toute recette de tests/ que node --test
 * ne découvre pas doit figurer ici (RECETTES) ou être écartée avec sa raison (ECARTEES).
 */

import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { delimiter, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const COFFRES = [
  "outils/calcul_mental/coffres_magiques_solo.html",
  "outils/club_maths/coffres_magiques.html",
  "assets/js/coffres-",
  "assets/css/coffres-",
];
const DEFI_CALCUL = ["outils/calcul_mental/defi_calcul", "assets/js/code-en-cases.js", "assets/js/compteur.js"];
const SPLAT = ["outils/splat.html", "assets/js/splat-", "assets/fonts/SplatLettres"];
const AXELLE = ["axelle/"];
const SOLEY = ["outils/club_maths/soley"];
const MON_BOULIER = ["outils/bouliers/rekenrek/mon_boulier"];
const DEFI_CONVERSIONS = ["outils/conversions/defi_conversions", "outils/conversions/conversions_carte.js", "outils/conversions/conversions_generateurs.js"];

/*
 * appli   : le nom donné à --appli ;
 * garde   : préfixes de chemins ; la recette tourne si la branche touche l'un d'eux (ou la recette elle-même) ;
 * plafond : minutes avant de l'arrêter (15 par défaut) ;
 * toujours: rapide, joue à chaque « npm run verifier » ;
 * besoin  : modules Node exigés ; python : batterie Python (Playwright pour Python) ;
 * serveur : la recette attend le site servi à MATHSGO_URL (le script le sert lui-même) ;
 * nodeTest: fichier déjà ramassé par « node --test », dont les cas au navigateur sont SAUTÉS
 *           quand Playwright est introuvable : ici, ils deviennent obligatoires.
 */
export const RECETTES = [
  // Contrôles rapides (jsdom, quelques secondes) : à chaque vérification.
  { fichier: "tests/catalogue-navigation-css-dom.cjs", appli: "catalogue", toujours: true, besoin: ["jsdom"] },
  { fichier: "tests/jeux-courts-navigation-dom.cjs", appli: "jeux-courts", toujours: true, besoin: ["jsdom"] },
  { fichier: "tests/jeux-cadeaux-dom.cjs", appli: "jeux-courts", toujours: true, besoin: ["jsdom"] },

  { fichier: "tests/tec-tec-dom.cjs", appli: "tec-tec", besoin: ["jsdom"],
    garde: ["jeux-cadeaux/tec-tec/", "jeux-cadeaux/core.js", "jeux-cadeaux/app.js"] },
  { fichier: "tests/galets-riviere-dom.cjs", appli: "galets", besoin: ["jsdom", "@napi-rs/canvas"],
    garde: ["jeux-cadeaux/galets-riviere/", "jeux-cadeaux/core.js"] },

  { fichier: "tests/coffres-dialogs-regression.cjs", appli: "coffres", besoin: ["playwright"], garde: COFFRES },
  { fichier: "tests/coffres-solo-learning-regression.cjs", appli: "coffres", besoin: ["playwright"], garde: COFFRES },
  { fichier: "tests/carres-gloutons-layout-regression.cjs", appli: "carres-gloutons", besoin: ["playwright"],
    garde: ["outils/club_maths/carres_gloutons.html", "assets/js/carres-gloutons-embed.js", "assets/js/gloubi-ia.js"] },

  { fichier: "tests/defi-calcul-lot-autre-facon-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-petits-defauts-ecran-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-telephone-couche-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },

  { fichier: "tests/defi-calcul-lot-une-question-a-la-fois-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-correction-sur-le-clavier-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-choisir-son-aide-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-revoir-ses-erreurs-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-correctif-codex-2312-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-je-tente-jusqu-au-bout-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-f1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-g1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-relecture-1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-relecture-2-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-relecture-2b-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-modules-lot-2-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-3c-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-5-revue-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-7-0-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-7a-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-7b-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-7c-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-7d-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 6 « fraction à deux cases » (18/11/2026) : « 6 × □/□ = 5 ».
  { fichier: "tests/defi-calcul-lot-6-fraction-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-F4-correctif-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-C1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-C2-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-C3-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-C4a-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-C4b-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-C4c-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-C4d-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-K1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Le correctif du lot K1 (26/11/2026) : la page (deux appareils, une page plus ancienne, les renvois) et Mon espace
  // avec le VRAI serveur PHP — rejouée aussi quand la lecture d'un parcours change côté serveur (sans PHP sur le
  // poste, ce trajet-là est sauté, et dit).
  { fichier: "tests/defi-calcul-lot-K1-correctif-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/index.php", "_serveur/public/api/parcours.php", "_serveur/public/lib/applis.php", "_serveur/public/lib/progression.php", "_serveur/public/prof/defi_calcul"] },
  // Lot K1b de Défi calcul (26/11/2026) : les bases en trois classes — six onglets sur une rangée (320 px à
  // l'ordinateur), les progressions de version 12 relues, le réglage à chaque étage, les six ceintures, le professeur.
  { fichier: "tests/defi-calcul-lot-K1b-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot P1 de Défi calcul (27/11/2026) : tout est ouvert — la carte (le compte sous chaque ceinture, la même place
  // pour « Continuer » sur les six onglets à l'ordinateur), « Plus facile », « dans une semaine », le bilan raté,
  // « Mes N erreurs », la fin de séance, « Ceinture … ! », un 2e calcul de la même sorte ; aux cinq formats.
  { fichier: "tests/defi-calcul-lot-P1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « la 6e complète » (28/11/2026) : la réponse à choisir, Mes calculs du jour, le bilan, les leçons neuves, l'étage « La 6e ».
  { fichier: "tests/defi-calcul-lot-6e-complete-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « les fractions de 6e » (28/11/2026) : les cinquièmes en dixièmes, « Fraction et quotient » le tout partagé, la place de la touche « , ».
  { fichier: "tests/defi-calcul-lot-fractions-6e-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot correctif du 28/11 de Défi calcul, « l'élève » (29/11/2026) : le panneau après un « Je tente » raté,
  // le bilan « Pas encore. », le panneau du professeur au téléphone, le boulier et le pavé (810 × 980, 1080 × 730,
  // rotations), « Continuer » immobile d'une ceinture à l'autre, la carte cachée avant d'être dessinée.
  { fichier: "tests/defi-calcul-lot-correctif-28-11-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « cinq aides » de Défi calcul (29/11/2026) : 0,01 × □ = 1, les deux conversions et les grandes
  // fractions à étapes (le dessin ne bouge pas d'une case à l'autre), le nombre manquant de « × 11 », chaque
  // correction — téléphone, tablette, ordinateur bas.
  { fichier: "tests/defi-calcul-lot-aides-rouges-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « deux appareils » de Défi calcul (29/11/2026) : la progression de version 15 relue et récrite en 16 ;
  // une tablette sans connexion et l'ordinateur du collège ratent « Je tente » sur la même étoile — après le 409,
  // le serveur garde un essai, le dernier aujourd'hui (correctif du 30/11, lot simplifié).
  { fichier: "tests/defi-calcul-lot-deux-appareils-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot V1 « le tirage » de Défi calcul (30/11/2026) : « Je tente » jusqu'au bout, une ou deux erreurs selon
  // la longueur ; le compte de l'étoile sous « Je tente » ; dix ronds au téléphone et à l'ordinateur.
  { fichier: "tests/defi-calcul-lot-V1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot V2 « les étoiles coupées » de Défi calcul (30/11/2026) : la carte de 169 étoiles (téléphone, tablette,
  // ordinateur), le panneau d'une base des tables (renvoi vers Défi tables), les leçons neuves ou changées
  // (On te montre, J'écris, À retenir, la carte par cœur).
  { fichier: "tests/defi-calcul-lot-V2-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot V2b « Je tente et écritures » de Défi calcul (01/12/2026) : l'encadrement « □ < 30/9 < □ » à deux
  // cases (téléphone, ordinateur ; juste, faux, la correction « 3 et 4 ») ; le retour à la carte sur la
  // ceinture où l'élève était (une étoile du CM1).
  { fichier: "tests/defi-calcul-lot-V2b-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 5e-A de Défi calcul (02/12/2026) : la carte à neuf ceintures (onglets en deux rangs), la 5e cachée
  // (?essai=1), « Quotient et reste : diviseur à deux chiffres » (Je tente, J'apprends, la leçon), et le
  // réglage de la page prof (défaut la 6e) — téléphone et ordinateur (PHP absent : la page prof est sautée).
  { fichier: "tests/defi-calcul-lot-5e-A-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/"] },
  // Lot 5e-A2 de Défi calcul (02/12/2026) : les relatifs + et − (la 5e, cachée), la touche « − » au pavé,
  // la droite graduée et les jetons, la carte à sept onglets.
  { fichier: "tests/defi-calcul-lot-5e-A2-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 5e-B1 de Défi calcul (03/12/2026) : les priorités (l'escalier et ses « = » en colonne), les carrés
  // (le carré quadrillé) et les cubes, le facteur commun — la 5e, cachée.
  { fichier: "tests/defi-calcul-lot-5e-B1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 5e-B2 de Défi calcul (03/12/2026) : « Décomposer avec les tables » (56 = □ × □, toute bonne
  // décomposition, « 1 × 56 » refusé sans compter) et la ligne « Décimaux : × et ÷ » — la 5e, cachée.
  { fichier: "tests/defi-calcul-lot-5e-B2-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 5e-C1 de Défi calcul (03/12/2026) : « Fractions et pourcentages » (les multiples, les trois droites,
  // les 100 cases) et « Remplacer la lettre » (la lettre dans une case, l'escalier) — la 5e, cachée.
  { fichier: "tests/defi-calcul-lot-5e-C1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-5e-C2a-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-retours-03-12-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-5e-C2b-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-5e-D-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-CE1-6e-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « le jour validé » (04/12/2026) : la 5e sur la carte sans réglage, Mon espace (le jour vert sans séance), la
  // page prof (le réglage, l'onglet « 5e », la fiche) — sur le vrai serveur (PHP absent : ces cas ne sont pas joués).
  { fichier: "tests/defi-calcul-lot-jour-valide-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 4e-A1 de Défi calcul (04/12/2026) : « La 4e » cachée (huit ceintures
  // pour un élève réglé à 8, le mode professeur), les cinq étoiles des
  // relatifs × et ÷ jouées, leurs aides, le réglage de la page « Ma classe ».
  { fichier: "tests/defi-calcul-lot-4e-A1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 4e-A2 de Défi calcul (05/12/2026) : la ligne « Fractions : × et ÷ » de la 4e — les sept étoiles
  // jouées (la fraction en haut, puis en bas ; la touche « − »), leurs aides sans barre oblique,
  // « Encore simplifiable » refusé sans compter, « On te montre » de « L’inverse ».
  { fichier: "tests/defi-calcul-lot-4e-A2-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 4e-B1 de Défi calcul (05/12/2026) : « Puissances » et « Puissances de 10 et racines » — les huit
  // étoiles jouées (la case en exposant, la racine, les deux cases de « Encadrer une racine », la touche
  // « − »), leurs aides, les deux écritures neuves mesurées, « On te montre » de « Encadrer une racine ».
  { fichier: "tests/defi-calcul-lot-4e-B1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 3e-A de Défi calcul (08/12/2026) : l'étage 9 « La 3e » ouvert (7 étoiles) ; chaque étoile jouée
  // (plusieurs cases, 1/□, la touche « − »), ses aides, « On te montre ».
  { fichier: "tests/defi-calcul-lot-3e-A-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Mon boulier (26/12/2026) : un enfant qui ne touche que le bouton orange, du premier exercice à la fin du niveau.
  { fichier: "tests/mon-boulier-chemin-ecrans.cjs", appli: "mon-boulier", besoin: ["playwright"], garde: MON_BOULIER },
  // Lot 3e-B de Défi calcul (09/12/2026) : les 13 étoiles neuves de la 3e (cachée), calculs longs
  // sur deux lignes au téléphone, aides, « On te montre ».
  { fichier: "tests/defi-calcul-lot-3e-B-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-ajouts-3e-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « la seconde » de Défi calcul (10/12/2026) : l'étage 10 (16 étoiles, caché), dix onglets en deux rangées au
  // téléphone, les quatre touches < ⩽ > ⩾ des inéquations, les aides neuves (droite à croix, grille de cent).
  { fichier: "tests/defi-calcul-lot-seconde-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Correctif « √((−10)²) » de Défi calcul (16/12/2026) : la barre au-dessus de « (−10)² » seulement, la case après le « = ».
  { fichier: "tests/defi-calcul-correctif-racine-parentheses-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Correctif « le boulier qui tremble » de Défi calcul (17/12/2026) : le rekenrek de l'entraînement ne change plus de taille d'une image à l'autre.
  { fichier: "tests/defi-calcul-boulier-qui-tremble-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 4e-B2 de Défi calcul (06/12/2026) : « Pourcentages » et « La lettre et les équations » — la 4e
  // finie (31 étoiles) ; les onze étoiles jouées (la virgule, la touche « − », les deux cases de
  // « Développer avec un signe − », le signe tapé), leurs aides, « □/100 × 1 200 » empilé.
  { fichier: "tests/defi-calcul-lot-4e-B2-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « parcours d'une étoile » de Défi calcul (05/12/2026) : J'apprends par cas, l'écran « Tu as vu tous les cas », le premier retour, les aides des décimaux.
  { fichier: "tests/defi-calcul-lot-parcours-etoile-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot T1 de Défi calcul (19/12/2026) : par cœur, pas de réponse avant le dessin ; la droite à sauts, un seul « ? » à la fois.
  { fichier: "tests/defi-calcul-lot-T1-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « réparations de l'audit élève » de Défi calcul (06/12/2026) : le bilan des étoiles du jour, l'étoile perdue en
  // pointillés, « Je m'entraîne » sans aide d'abord, deux tours par cas puis « On continue demain ».
  { fichier: "tests/defi-calcul-lot-reparations-audit-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « les retours » de Défi calcul (07/12/2026) : « 12 étoiles reviennent aujourd'hui », le paquet de 30 points
  // (le nom de l'étoile, « Un autre pareil, pour vérifier. », les autres sortes), le bilan et « Encore des calculs
  // du jour », la date du retour dans le panneau, le mode d'essai « Jour suivant ».
  { fichier: "tests/defi-calcul-lot-retours-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot K2 de Défi calcul « le professeur » (28/11/2026) : l'onglet Défi calcul de « Ma classe » (À aider,
  // À reprendre en classe, la grille, Qui s'entraîne, le tableau), la fiche et sa feuille, le réglage en
  // ceintures, « Recommencer Défi calcul à zéro » défait par « Revenir à… » — sur le vrai serveur (PHP absent :
  // rien n'est joué, la recette le dit).
  { fichier: "tests/defi-calcul-lot-K2-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/api/prof.php", "_serveur/public/lib/versions.php"] },
  // Les menus de l'espace prof (24/12/2026) : la colonne de gauche, la page « Applis » et son interrupteur,
  // « Séries et évaluations », les droits des collègues — sur le vrai serveur, du téléphone à l'ordinateur.
  { fichier: "tests/suivi-menus-espace-prof-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/prof/index.php", "_serveur/public/api/prof.php", "_serveur/public/lib/applis.php"] },
  // Lot « Autrement, élève par élève » de Défi calcul (15/12/2026) : la fenêtre « Régler Défi calcul », une ligne
  // par élève réglé autrement, « + Régler un élève autrement… », « Comme la classe », enregistré et relu — sur le
  // vrai serveur, à 360, 390 et à l'ordinateur (PHP absent : rien n'est joué, la recette le dit).
  { fichier: "tests/defi-calcul-autrement-par-eleve-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/prof/index.php", "_serveur/public/api/prof.php", "_serveur/public/lib/applis.php"] },
  // « Régler SPLAT! », la classe sans SPLAT! (26/12/2026) : les mondes de chaque élève, enregistrés et relus — vrai serveur.
  { fichier: "tests/suivi-mondes-par-eleve-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/prof/index.php", "_serveur/public/api/prof.php", "_serveur/public/lib/applis.php"] },
  // Lot « ceinture de départ » de Défi calcul (24/12/2026) : le professeur la règle pour la classe et pour un
  // élève, la carte et « Commencer » de l'élève en partent — vrai serveur, 360, 390 et ordinateur.
  { fichier: "tests/defi-calcul-ceinture-de-depart-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/prof/index.php", "_serveur/public/api/prof.php", "_serveur/public/lib/applis.php"] },
  // Lot « sans répétition » (24/12/2026) : deux « Je tente » de suite, la page rechargée, puis une classe qui part
  // du CM1 et ses calculs du jour du lendemain — d'autres nombres que la veille.
  { fichier: "tests/defi-calcul-lot-sans-repetition-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « entraînement sans répétition » (24/12/2026) : « Je m'entraîne » évite les deux dernières séries — étoile
  // gagnée, J'apprends, onglet « Séries ».
  { fichier: "tests/defi-calcul-lot-entrainement-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « petits problèmes » (24/12/2026) : un élève connecté — l'énoncé jamais coupé à un trait d'union, l'étoile
  // gagnée, les retours, les erreurs relues, la fiche du professeur.
  { fichier: "tests/defi-calcul-lot-petits-problemes-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/"] },
  // Lot « le prof et le serveur » de Défi calcul (29/11/2026) : « À aider » jusqu'à la ceinture ouverte, « À
  // reprendre » sans promesse de projection, « Exemple d'erreur », les parcours reçus, les textes de la fiche
  // et de la bulle — sur le vrai serveur (PHP absent : rien n'est joué, la recette le dit).
  { fichier: "tests/defi-calcul-lot-prof-serveur-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/api/parcours.php", "_serveur/public/lib/progression.php", "_serveur/public/lib/applis.php"] },
  // Lot V3 « les calculs ratés » de Défi calcul (30/11/2026) : la carte « Les calculs ratés » de l'onglet, la
  // fiche de l'élève (« Ses derniers calculs ratés », le dernier raté sous « À surveiller ») et sa feuille
  // imprimée — sur le vrai serveur (PHP absent : rien n'est joué, la recette le dit).
  { fichier: "tests/defi-calcul-lot-V3-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/progression.php", "_serveur/public/lib/applis.php"] },
  // Lot « la fiche d'un élève » de Défi calcul (15/12/2026) : la période du bilan, « Où ça bloque », « Son année »,
  // « Ses semaines » et « Ses étoiles » par nom — sur le vrai serveur (PHP absent : rien n'est joué, la recette le dit).
  { fichier: "tests/defi-calcul-lot-fiche-eleve-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/progression.php", "_serveur/public/lib/applis.php"] },
  // Lot « le carnet de l'année » de Défi calcul (17/12/2026) : un élève de 80 jours (plus que les 60 séances gardées) ;
  // la fiche et la classe remontent jusqu'à sa première semaine — sur le vrai serveur (PHP absent : rien n'est joué).
  { fichier: "tests/defi-calcul-lot-carnet-de-l-annee-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/progression.php", "_serveur/public/lib/applis.php"] },
  // Lot « la classe, semaine par semaine » de Défi calcul (15/12/2026) : la liste du haut de l'onglet, ses périodes,
  // la fiche ouverte d'un prénom avec la même période — sur le vrai serveur (PHP absent : rien n'est joué).
  { fichier: "tests/defi-calcul-lot-classe-semaines-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/progression.php", "_serveur/public/lib/applis.php"] },
  // Évaluation personnalisée de Défi calcul, lot 1 « l'aperçu du professeur » (17/12/2026) : la carte de l'onglet
  // (trois façons de tirer, le niveau, « autrement » pour un élève, la liste de chacun), chaque nombre comparé à la
  // règle, et aucune écriture vers le serveur — sur le vrai serveur (PHP absent : rien n'est joué).
  { fichier: "tests/defi-calcul-lot-evaluation-apercu-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/progression.php", "_serveur/public/lib/applis.php"] },
  // Évaluation personnalisée de Défi calcul, lot 3 « les écrans » (18/12/2026) : toute la chaîne, la page du
  // professeur et celle de deux élèves sur le même vrai serveur — ouvrir l'entraînement, « Ce qui peut tomber »,
  // une étoile fermée qui s'ouvre, s'entraîner, lancer, passer (mêmes étoiles, autres nombres), fermer, le fichier,
  // effacer (PHP absent : rien n'est joué).
  { fichier: "tests/defi-calcul-lot-evaluation-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/evaluation_calcul.php", "_serveur/public/api/evaluation-calcul.php", "_serveur/public/api/prof.php"] },
  // Évaluation de Défi calcul, « Se déconnecter » alors que des réponses attendent encore (24/12/2026) : le message,
  // la file gardée sans le code, l'élève suivant sur le même appareil, le retour (PHP absent : rien n'est joué).
  { fichier: "tests/defi-calcul-evaluation-deconnexion-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/lib/evaluation_calcul.php", "_serveur/public/api/evaluation-calcul.php"] },
  // Défi calcul, la dernière réponse donnée pendant un envoi (25/12/2026) : l'appli cachée, fermée ou quittée juste
  // après, un autre appareil, l'élève suivant sur le même appareil (PHP absent : rien n'est joué).
  { fichier: "tests/defi-calcul-derniere-reponse-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/api/parcours.php"] },
  // Défi calcul, « précédent », page rechargée ou lien touché pendant qu'une déconnexion finit ses envois (25/12/2026) :
  // l'espace de l'élève ne se rouvre pas, dans le navigateur et par l'icône (PHP absent : rien n'est joué).
  // APPLI=defi-tables : la même, pour Défi tables.
  { fichier: "tests/defi-calcul-depart-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "outils/calcul_mental/defi_tables.html", "assets/js/mon-espace-fenetre.js", "_serveur/public/index.php", "_serveur/public/fenetre-applis.js"] },
  { fichier: "tests/defi-calcul-lot-petites-reparations-prof-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/prof/index.php", "_serveur/public/api/prof.php"] },
  { fichier: "tests/defi-calcul-lot-outil-unique.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/evaluation_calcul.php", "_serveur/public/api/evaluation-calcul.php", "_serveur/public/api/prof.php"] },
  // Lot « outil de classe », mode « au tableau, réponse sur le cahier » (19/12/2026) : « Projeter au tableau » dans
  // « Je choisis les étoiles » — diaporama, réponse, corrigé, minuteur, et pas un envoi au serveur.
  { fichier: "tests/defi-calcul-lot-outil-de-classe.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/"] },
  // Lot « Je fais le point » (19/12/2026, version 32) : l'élève se lance un point (avec ou sans code), son score,
  // ses derniers scores, le point rangé avec la progression ; la ligne de la fiche du professeur.
  { fichier: "tests/defi-calcul-lot-je-fais-le-point.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/applis.php", "_serveur/public/lib/progression.php"] },
  // Lot « onglet Séries » (23/12/2026, planches S-1, S-2, S-3) : « ⭐ Mon parcours | 📝 Séries » en haut de la carte,
  // les ceintures sur un rang au téléphone, « Projeter une série » sans compte, la pastille du travail du professeur.
  { fichier: "tests/defi-calcul-lot-onglet-series-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/applis.php"] },
  // Lot « le haut ne bouge plus » (25/12/2026) : la flèche, les onglets et le cadre au même endroit dans « Mon parcours » et « Séries ».
  { fichier: "tests/defi-calcul-lot-haut-stable-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-series-gardees-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/api/prof.php", "_serveur/public/lib/series_calcul.php", "_serveur/public/lib/applis.php"] },
  // Lot « balayer les ceintures » (23/12/2026) : un doigt de côté sur la carte change de ceinture ; plus de compte par ligne.
  { fichier: "tests/defi-calcul-lot-balayer-les-ceintures-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-ecran-de-chargement-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « fiches à imprimer » (23/12/2026) : chaque étoile en fiche, feuille et demi-feuille, et sa correction.
  { fichier: "tests/defi-calcul-lot-fiches-a-imprimer-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « Imprimer dans Ma classe » (23/12/2026) : le geste, l'onglet de la fiche, la série gardée.
  { fichier: "tests/defi-calcul-lot-imprimer-ma-classe-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/series_calcul.php"] },
  // Lot « Ce qui résiste » de Défi calcul (15/12/2026) : la carte de la classe (une étoile difficile à gagner,
  // un vrai calcul raté, les prénoms derrière le nombre) et le tableau à télécharger, sans aucun prénom.
  { fichier: "tests/defi-calcul-lot-ce-qui-resiste-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/", "_serveur/public/lib/progression.php", "_serveur/public/lib/applis.php"] },
  { fichier: "tests/defi-calcul-lot-accueil-carte-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « Mon année » de Défi calcul (15/12/2026) : l'écran de l'élève (sa ceinture, ses jours de la semaine,
  // ses étoiles sur six semaines, ses dernières étoiles), ouvert depuis le nom de la ceinture sur la carte.
  { fichier: "tests/defi-calcul-lot-mon-annee-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « décomposition en deux cases » de Défi calcul (02/12/2026) : « 51/7 = □ + □/7 » et « 31 = □ × 4 + □ »
  // au « Je tente » (juste, faux sur une case, sur les deux ; un reste de 0), le bilan, J'apprends en trois
  // étapes d'une case, le clavier ; la fiche de l'élève dans « Ma classe » (PHP absent : cette partie n'est
  // pas jouée, la recette le dit).
  { fichier: "tests/defi-calcul-lot-decomposition-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"],
    garde: [...DEFI_CALCUL, "_serveur/public/prof/"] },
  // Lot G « C'est vrai, mais… » de Défi calcul (14/12/2026) : la consigne dite avant (bulle du haut), une égalité
  // vraie qui n'a pas la forme demandée refusée sans compter (message orange, cases orange qui restent ouvertes),
  // sur les 11 étoiles concernées, à 390×844, 360×740 et 1440×900.
  { fichier: "tests/defi-calcul-lot-c-est-vrai-mais-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-fraction-simplifiee-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « ouverture rapide » de Défi calcul (14/12/2026) : « Commencer » prêt en moins de 4 s sans aucun vivier
  // fabriqué, la séance démarre, le « Je tente » de trois étoiles lourdes, à 390×844 et 1440×900.
  { fichier: "tests/defi-calcul-lot-ouverture-rapide-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Tous les onglets d’aide de « J’apprends », toutes les étoiles : y aller, revenir, se tromper (24/12/2026).
  { fichier: "tests/defi-calcul-tous-les-onglets-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], plafond: 45, garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-gestes-jusqu-au-bout-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], plafond: 45, garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-montrer-le-calcul-en-cours-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], plafond: 45, garde: DEFI_CALCUL },
  // Ce que Codex a trouvé autour de ce bouton le 26/12/2026.
  { fichier: "tests/defi-calcul-on-fait-ensemble-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-relecture-large-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot A « la distributivité, question en bas » (14/12/2026) : « Avec le dessin » de M8-1, M8-2, M8-3 et
  // M12-2, une seule question en bas à la fois, la frappe recopiée dans le dessin, aucun « ? ».
  { fichier: "tests/defi-calcul-lot-A-distributivite-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « Je ne sais pas, l'étape seule » (14/12/2026) : au milieu d'une aide à étapes, « Je ne sais pas » ne donne
  // que l'étape bloquée (distributivité, escalier, quotient et reste, droite à sauts) ; à la dernière, la correction.
  { fichier: "tests/defi-calcul-lot-je-ne-sais-pas-etape-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lots B, C, F, J « les dernières aides » (14/12/2026) : × 5 en bande et Décimal × 5 (question en bas), trous
  // à deux opérations, Regrouper 2 et 5, deux opérations sur les fractions (on tape dans le dessin), notation
  // scientifique (l'exposant d'abord), Sortir un carré ; dessins lisibles (N1-2, L3-1) ; « Je ne sais pas » au milieu.
  { fichier: "tests/defi-calcul-lot-dernieres-aides-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-gestes-et-questions-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-decimaux-un-peu-de-tout-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « la flèche en cours et les dixièmes qui s'écrivent » (planches N3 et N1, 18/12/2026).
  { fichier: "tests/defi-calcul-lot-fleche-et-dixiemes-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « calcul en ligne » (planche N10, 18/12/2026) : 71 + 9 = 70 + 1 + 9 = 70 + 10 = 80, plus de « 7 | 10 ».
  { fichier: "tests/defi-calcul-lot-calcul-en-ligne-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-lecon-reprend-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « aides validées » de Défi calcul (15/12/2026, planches A-1 à A-3) : × 0,1 tapé dans le dessin (D11-1, D11-2,
  // D12-1), les « ? » du tableau à flèches qui se remplissent (X4-2), le « × » sous le mur et les bandes de 6e (F10-1).
  { fichier: "tests/defi-calcul-aides-validees-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « aides de la recherche » de Défi calcul (18/12/2026, planches V1 à V8) : une question à la fois, la ligne du calcul qui se complète, la droite « même écart », les perles dans la barre, la consigne en dizaines.
  { fichier: "tests/defi-calcul-aides-recherche-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // V9 des aides de la recherche (19/12/2026) : ce que l'élève tape s'écrit aussi dans le dessin, Avec le dessin et J'écris.
  { fichier: "tests/defi-calcul-aides-recherche-v9-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot 9 « les quatre aides » de Défi calcul (23/12/2026) : les taches de SPLAT! et les flèches (E1-3), les sachets de 25 à entourer (M10-3), une seule barre (F11-4), deux droites face à face (F1-2).
  { fichier: "tests/defi-calcul-lot-quatre-aides-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « faisable de tête » de Défi calcul (23/12/2026) : des nombres plus simples dans neuf étoiles, et les parenthèses des négatifs dans les dessins (R5, R6).
  { fichier: "tests/defi-calcul-lot-faisable-de-tete-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-aides-du-programme-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « quatre aides guidées » de Défi calcul (23/12/2026) : mettre en facteur (C5-1), 75 % (P2-1), les produits de relatifs (R5-1, R5-3, R6-1), le produit de deux décimaux (D14-2), une étape après l'autre.
  { fichier: "tests/defi-calcul-lot-aides-guidees-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « le calcul écrit une seule fois » de Défi calcul (23/12/2026) : l'élève tape dans l'encadré du bas, le dessin ne réécrit pas le calcul et garde son « ? » (26 étoiles).
  { fichier: "tests/defi-calcul-lot-calcul-une-fois-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-derniers-defauts-ecran-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-carres-sans-orange-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot E « les pourcentages en une barre » de Défi calcul (14/12/2026, planches 9, 21 et 27) : « Avec le
  // dessin » joué question par question au téléphone et à l'ordinateur (composer, cherché, augmenter, diminuer,
  // le coefficient, partager selon un ratio, l'écart) ; un seul « ? » dans le dessin, la réponse s'y range.
  { fichier: "tests/defi-calcul-lot-pourcentages-une-barre-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « écrans de la séance » (15/12/2026, planche E1) : la classe sous chaque ceinture, le but du jour sans
  // case, « Je tente » allégé, « Ma carte à apprendre » en grand, « Séance terminée » qui dit ce qui a été fait,
  // à 360×740, 390×664 et 1440×900.
  { fichier: "tests/defi-calcul-lot-ecrans-de-la-seance-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-etoile-qui-a-tenu-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « revenir à l'étoile choisie » (16/12/2026) : l'étoile touchée avant les calculs du jour, leur bilan
  // (« Continuer — Tu voulais : … », la pause aussi) rouvre son panneau sans la lancer ; « ← Revenir à la carte »
  // l'oublie ; à 360×740, 390×664 et 1440×900.
  { fichier: "tests/defi-calcul-lot-retour-etoile-choisie-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « Continuer sans code » (30/12/2026) : le visiteur reprend dans la ceinture de sa dernière étoile gagnée ;
  // finie, la plus petite étoile qui reste ; l'élève à code part toujours du CP.
  { fichier: "tests/defi-calcul-continuer-sans-code-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lent-seize-etoiles-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « la seconde complète » (15/12/2026) : les sept étoiles neuves et les étoiles changées jouées dans la
  // vraie page (« On te montre », « Je tente », l'aide) à 360×740, 390×664 et à l'ordinateur ; 23 étoiles en seconde.
  { fichier: "tests/defi-calcul-lot-seconde-complete-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « la première » (16/12/2026) : les neuf étoiles de Suites et Second degré jouées dans la vraie page
  // (« On te montre », « Je tente », l'aide) à 360×740, 390×664 et à l'ordinateur ; onze onglets en deux rangées.
  { fichier: "tests/defi-calcul-lot-premiere-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  // Lot « la proportionnalité au CM1 et au CM2 » (16/12/2026) : P7-3 et P7-4 jouées dans la vraie page (« On te
  // montre », « Je tente », l'aide : la double droite graduée, le tableau pour « passer par 1 ») ; un couple par ligne,
  // les flèches alignées, aussi pour P7-1 et P7-2 ; à 360×740, 390×664 et à l'ordinateur.
  { fichier: "tests/defi-calcul-lot-proportionnalite-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-premiere-b-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },
  { fichier: "tests/defi-calcul-lot-premiere-c-ecrans.cjs", appli: "defi-calcul", besoin: ["playwright"], garde: DEFI_CALCUL },

  // Évaluations nationales, lot EN-A1 : l'accueil de l'appli, l'écran du choix d'un test, le bandeau d'« Explorer les outils ».
  { fichier: "tests/evaluations-nationales-accueil-ecrans.cjs", appli: "evaluations", besoin: ["playwright"],
    garde: ["outils/evaluations_nationales/", "outils/index.html", "assets/css/catalogue-refonte.css"] },
  // Lot EN-D1 : sur ordinateur et au tableau, la question grandit avec l'écran et tient entière dans le cadre.
  { fichier: "tests/evaluations-nationales-taille-ecran-ecrans.cjs", appli: "evaluations", besoin: ["playwright"],
    garde: ["outils/evaluations_nationales/"] },

  { fichier: "tests/defi-conversions-ecrans.cjs", appli: "defi-conversions", besoin: ["playwright"], garde: DEFI_CONVERSIONS },
  // « Projeter une série » (24/12/2026), mode professeur : les réglages, le tableau, le corrigé, puis toutes les étoiles à 6 tailles.
  { fichier: "tests/defi-conversions-projeter-ecrans.cjs", appli: "defi-conversions", besoin: ["playwright"], garde: DEFI_CONVERSIONS },
  // Les réglages de Défi conversions (25/12/2026) : la durée, la ceinture de départ et la dernière ceinture, pour la
  // classe et pour un élève ; la carte et « Commencer » de l'élève en partent — vrai serveur, 360, 390 et ordinateur.
  { fichier: "tests/defi-conversions-reglages-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/prof/index.php", "_serveur/public/api/", "_serveur/public/lib/applis.php", ...DEFI_CONVERSIONS] },
  // Lot 5 de Défi conversions (06/12/2026) : l'onglet de « Ma classe », la fiche d'un élève, la porte de Mon
  // espace, et l'appli ouverte par le billet (ligne de suivi, « ← Mon espace », un geste parti en version 3)
  // — sur le vrai serveur (PHP absent : rien n'est joué, la recette le dit).
  { fichier: "tests/defi-conversions-lot-5-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: [...DEFI_CONVERSIONS, "_serveur/public/prof/", "_serveur/public/index.php", "_serveur/public/api/parcours.php", "_serveur/public/lib/applis.php"] },
  // Le robot du lot A2 : tous les écrans de chaque étape, à 4 tailles, dans Chromium ET WebKit
  // (WebKit s'installe une fois : PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install webkit).
  // lot A2 ter : le robot joue 9 tailles dans deux moteurs (environ 40 min) ; lot 3a : Je me souviens,
  // Avant de partir, Je ne sais pas, les ceintures en plus (Chromium seul : environ 60 min) : plafond 90 min
  { fichier: "tests/defi-conversions-robot.cjs", appli: "defi-conversions", besoin: ["playwright"], garde: DEFI_CONVERSIONS, plafond: 90 },

  { fichier: "tests/splat-enquete-eleve-boutons-regression.cjs", appli: "splat", besoin: ["playwright"], serveur: true, garde: SPLAT },
  { fichier: "tests/splat-enquete-eleve-pas-a-pas-regression.cjs", appli: "splat", besoin: ["playwright"], serveur: true, garde: SPLAT },
  { fichier: "tests/splat-enquete-projection-cadre-regression.cjs", appli: "splat", besoin: ["playwright"], serveur: true, garde: SPLAT },
  { fichier: "tests/splat-enquete-schema-vide-regression.cjs", appli: "splat", besoin: ["playwright"], serveur: true, garde: SPLAT },
  // Petit SPLAT! (outils/splat_tache_barre.html) : le test d'identité (les cartes d'aujourd'hui ne bougent pas), « On cherche » et « Jetons » (groupés par 5).
  { fichier: "tests/petit-splat-identite-regression.cjs", appli: "petit-splat", besoin: ["playwright"], serveur: true, garde: ["outils/splat_tache_barre.html", "tests/fixtures/petit-splat-identite.json"] },
  { fichier: "tests/petit-splat-on-cherche-regression.cjs", appli: "petit-splat", besoin: ["playwright"], serveur: true, garde: ["outils/splat_tache_barre.html"] },
  { fichier: "tests/petit-splat-groupes-regression.cjs", appli: "petit-splat", besoin: ["playwright"], serveur: true, garde: ["outils/splat_tache_barre.html"] },
  { fichier: "tests/petit-splat-crayon-regression.cjs", appli: "petit-splat", besoin: ["playwright"], serveur: true, garde: ["outils/splat_tache_barre.html"] },
  // Fiches « case par case » (?planche=…, 11/12/2026) : chaque carte avec ses réglages, un seul QR qui rejoue la planche.
  { fichier: "tests/petit-splat-planche-regression.cjs", appli: "petit-splat", besoin: ["playwright"], serveur: true, garde: ["outils/splat_tache_barre.html"] },

  { fichier: "tests/axelle-games-regression.cjs", appli: "axelle", besoin: ["playwright"], garde: AXELLE },
  { fichier: "tests/axelle-j2-regression.cjs", appli: "axelle", besoin: ["playwright"], garde: AXELLE },
  { fichier: "tests/axelle-j3-regression.cjs", appli: "axelle", besoin: ["playwright"], garde: AXELLE },
  { fichier: "tests/axelle-j4-j7-regression.cjs", appli: "axelle", besoin: [], garde: AXELLE },

  { fichier: "tests/soley/test_soley.py", appli: "soley", python: true, garde: SOLEY },
  { fichier: "tests/soley/test_atelier.py", appli: "soley", python: true, garde: SOLEY },
  { fichier: "tests/soley/test_atelier_eleve.py", appli: "soley", python: true, garde: SOLEY },
  // Solèy sous un code d'élève (étape 2, 18/12/2026) : le visiteur inchangé (aucun appel, le bouton « Je suis
  // élève »), la question d'import (« Non » laisse soley-save-v5 à l'octet), la victoire, le cours et l'ouverture
  // envoyés à un faux serveur du suivi, « ?classe » ignoré, la pastille « ● Léa » sans casser la barre du jeu.
  { fichier: "tests/suivi-accueil-d-un-coup-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/index.php", "_serveur/public/suivi.css"] },
  { fichier: "tests/suivi-installer-appli-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/index.php", "_serveur/public/infos.php", "_serveur/public/app.webmanifest", "_serveur/public/app-android.webmanifest"] },
  { fichier: "tests/suivi-fenetre-applis-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/index.php", "_serveur/public/fenetre-applis.js", "_serveur/public/lib/entetes.php"] },
  // Tous les niveaux sur 19 tailles d'iPhone et d'iPad : rien de coupé, rien qui se chevauche (25/12/2026).
  { fichier: "tests/soley-tailles-ecrans.cjs", appli: "soley", besoin: ["playwright"], garde: SOLEY },
  { fichier: "tests/code-en-cases-clavier-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/index.php", "_serveur/public/code-en-cases.js", "assets/js/code-en-cases.js"] },
  { fichier: "tests/suivi-tablette-couchee-ecrans.cjs", appli: "suivi", besoin: ["playwright"],
    garde: ["_serveur/public/index.php", "_serveur/public/suivi.css"] },
  { fichier: "tests/soley-suivi-ecrans.cjs", appli: "soley", besoin: ["playwright"], serveur: true,
    garde: [...SOLEY, "assets/js/code-en-cases"] },

  // Déjà dans « node --test », mais leurs cas au navigateur y sont sautés sans Playwright.
  { fichier: "tests/automatismes-interface.test.mjs", appli: "automatismes", nodeTest: true, besoin: ["playwright"], garde: ["automatismes/"] },
  { fichier: "tests/automatismes-accueil-menu.test.mjs", appli: "automatismes", nodeTest: true, besoin: ["playwright"], garde: ["automatismes/"] },
  { fichier: "tests/effacer-historique.test.mjs", appli: "suivi", nodeTest: true, besoin: ["playwright"],
    garde: ["outils/calcul_mental/defi_tables", "outils/calcul_mental/defi_calcul", "outils/calcul_mental/flash_anzan", "assets/js/effacer-historique"] },
  { fichier: "tests/pave-au-toucher.test.mjs", appli: "pave", nodeTest: true, besoin: ["playwright"],
    garde: ["outils/calcul_mental/defi_tables.html", "outils/calcul_mental/defi_calcul", "outils/calcul_mental/flash_anzan.html"] },
  { fichier: "tests/en-tete-commun.test.mjs", appli: "suivi", nodeTest: true, besoin: ["playwright"],
    garde: ["outils/calcul_mental/defi_tables", "outils/calcul_mental/defi_calcul", "outils/calcul_mental/flash_anzan",
      "outils/calcul_mental/coffres_magiques_solo.html", "outils/splat_univers.html", "assets/js/en-tete-commun", "assets/css/en-tete-commun",
      ...SOLEY] },
];

/* Fichiers de tests/ qui ne sont pas des recettes à jouer, chacun avec sa raison. */
export const ECARTEES = [
  { fichier: "tests/aide-defi-calcul-en-x.mjs", raison: "remet en 𝑥 les calculs tirés avec une autre lettre (lot « les étoiles qui manquent ») : un module que les tests chargent, pas une recette." },
  { fichier: "tests/defi-calcul-verif-exact.cjs", raison: "le vérificateur indépendant de Défi calcul (lot 5e-D) : un module que les tests chargent, pas une recette." },
  { fichier: "tests/defi-conversions-exceptions-tombe.cjs", raison: "les absences voulues du test « ce qui tombe » de Défi conversions : un module que tests/defi-conversions-ce-qui-tombe.test.mjs charge, pas une recette." },
  { fichier: "tests/automatismes-v2-reperage-regression.cjs",
    raison: "pilote Automatismes V2, gelé depuis le 21/10/2026 et hors catalogue : à 320 px le repère fait 264 px " +
      "pour 278 exigés, et derrière, un texte de l'aide déborde de l'écran (audit du 11/11/2026). " +
      "À réparer avec la page si la V2 repart, pas avant." },
  { fichier: "tests/automatismes-v2-reperage-planches.mjs", raison: "fabrique des planches de la V2, ne vérifie rien." },
  { fichier: "tests/automatismes-v2-reperage-statistiques.mjs", raison: "mesure statistique de la V2, sans assertion." },
  { fichier: "tests/helpers/moulin-harness.cjs", raison: "harnais importé par les tests du Moulin." },
  { fichier: "tests/morceaux.cjs", raison: "la découpe en morceaux des tests très longs pour la CI : un module que ces tests chargent, pas une recette." },
  { fichier: "tests/outils-carte-attendue.cjs", raison: "ce que la carte de Défi calcul doit montrer, lu dans le moteur : un module que les recettes chargent, pas une recette." },
  { fichier: "tests/coffres-suivi-monde.mjs", raison: "simulateur importé par les tests." },
  { fichier: "tests/defi-tables-faux-monde.mjs", raison: "simulateur importé par les tests." },
  { fichier: "tests/splat-faux-monde.mjs", raison: "simulateur importé par les tests." },
  { fichier: "tests/splat-suivi-monde.mjs", raison: "simulateur importé par les tests." },
  { fichier: "tests/soley-suivi-monde.mjs", raison: "simulateur importé par les tests." },
  { fichier: "tests/suivi-regler-banc.mjs", raison: "banc d'essai importé par les tests du suivi." },
  { fichier: "tests/soley-ma-classe-ecrans.cjs",
    raison: "Solèy, étapes 4 et 5 (19/12/2026) : les écrans de Ma classe sur une copie du VRAI serveur PHP " +
      "(SQLite jetable), que cette suite ne sait pas lancer. À jouer à la main avant un dépôt FTP " +
      "(node tests/soley-ma-classe-ecrans.cjs) ; le moteur est couvert par soley-ma-classe-bloque.test.mjs, " +
      "le serveur par _serveur/tests/lancer.php (jobs « serveur »)." },
  { fichier: "tests/mon-boulier-suivi-ecrans.cjs",
    raison: "Mon boulier et le suivi (25/12/2026) : élève et professeur sur une copie du VRAI serveur PHP, que " +
      "cette suite ne sait pas lancer. À jouer à la main avant un dépôt FTP " +
      "(node tests/mon-boulier-suivi-ecrans.cjs) ; le serveur est couvert par _serveur/tests/lancer.php." },
  { fichier: "tests/suivi-effet-portes-ecrans.cjs",
    raison: "Mon espace, l'effet au toucher des portes (26/12/2026) : lance lui-même un serveur PHP, absent de " +
      "cette suite. À jouer à la main avant un dépôt FTP (node tests/suivi-effet-portes-ecrans.cjs) ; " +
      "un décor : l'ouverture d'une appli est couverte par les autres recettes." },
  { fichier: "tests/soley-niveaux-eleves-ecrans.cjs",
    raison: "Solèy, étape 6 et mesures par niveau (23/12/2026) : visiteur, élève et professeur sur une copie du " +
      "VRAI serveur PHP, que cette suite ne sait pas lancer. À jouer à la main avant un dépôt FTP " +
      "(node tests/soley-niveaux-eleves-ecrans.cjs) ; le serveur est couvert par _serveur/tests/lancer.php." },
  // Lot K1 de Défi calcul « la carte » (25/11/2026) : ces trois recettes jouent des écrans
  // partis avec l'ancien moteur. Ce qui reste vrai est rejoué par defi-calcul-lot-K1-ecrans.cjs.
  { fichier: "tests/defi-calcul-accueil-ecrans.cjs",
    raison: "l'accueil d'avant la carte (Mon module, la pastille des jours, Mon parcours, le test de module) : " +
      "parti au lot K1. Le chargement (cadre caché puis immobile, centré) est repris par defi-calcul-lot-K1-ecrans.cjs." },
  { fichier: "tests/defi-calcul-lot-4-ceintures-ecrans.cjs",
    raison: "les barrettes, l'écran « Nouvelle ceinture » et Mon parcours : partis au lot K1 (la ceinture se remplit " +
      "quart par quart). L'écran de la ceinture gagnée est joué par defi-calcul-lot-P1-ecrans.cjs (lot P1 ; avant, K1)." },
  { fichier: "tests/defi-calcul-lot-F4-ecrans.cjs",
    raison: "le test de palier et le test de module : partis au lot K1 (« Je tente », « Tente toute la ceinture »). " +
      "J'apprends arrêté, le 3e arrêt et la reprise sans aide sont joués par defi-calcul-lot-F4-correctif-ecrans.cjs." },
];

/* Ce qui, touché, fait tout rejouer. */
const TOUT_REJOUER = ["package.json"];

/*
 * Ce script lui-même. Un lot qui ne fait qu'INSCRIRE (ou retoucher) des recettes dans les listes
 * ci-dessus ne rejoue que ces recettes-là ; un changement ailleurs dans le script (la façon de
 * lancer, de choisir, les chemins gardés partagés comme DEFI_CALCUL) rejoue tout.
 * Avant le 15/11/2026, toute retouche du script rejouait les 33 recettes (≈ 75 min, dont le robot
 * de Défi conversions) : le lot EN-A1, qui ajoutait une seule ligne, attendait plus d'une heure.
 */
export const SUITE = "scripts/verifier-navigateur.mjs";
const DEBUT_LISTES = "export const RECETTES = [";
const FIN_LISTES = "/* Ce qui, touché, fait tout rejouer. */";

/* Compare deux versions du script : { tout: true } si autre chose que les listes a changé, sinon
   { tout: false, recettes: [les fichiers des entrées nouvelles ou retouchées] }. */
export function changementDeLaSuite(avant, apres) {
  const couper = (texte) => {
    const t = String(texte).replace(/\r\n/g, "\n");
    const i = t.indexOf(DEBUT_LISTES);
    const j = t.indexOf(FIN_LISTES);
    if (i < 0 || j < i) return null;
    return { reste: t.slice(0, i) + t.slice(j), listes: t.slice(i, j) };
  };
  const a = couper(avant);
  const b = couper(apres);
  if (!a || !b || a.reste !== b.reste) return { tout: true, recettes: [] };
  // Une entrée va de « { fichier: "…" » à la première accolade fermante suivie d'une virgule.
  const entrees = (listes) => new Map([...listes.matchAll(/\{\s*fichier:\s*"([^"]+)"[^}]*\}\s*,/g)]
    .map((m) => [m[1], m[0].replace(/\s+/g, " ")]));
  const ea = entrees(a.listes);
  const eb = entrees(b.listes);
  return { tout: false, recettes: [...eb].filter(([f, t]) => ea.get(f) !== t).map(([f]) => f) };
}

const MODULES = ["playwright", "jsdom", "@napi-rs/canvas"];

function dossiersOutils() {
  const dossiers = [];
  if (process.env.MATHSGO_OUTILS_TESTS) dossiers.push(resolve(process.env.MATHSGO_OUTILS_TESTS, "node_modules"));
  dossiers.push(resolve(RACINE, "..", "outils-tests", "node_modules"));
  // Les worktrees de Claude Code ne sont pas toujours à côté du dépôt (dossier temporaire) :
  // l'emplacement installé chez Gwenaël sert de repli (correctif du 11/11/2026, PR #1165).
  dossiers.push(resolve(homedir(), "Developer", "MathsGo-Code", "outils-tests", "node_modules"));
  return [...new Set(dossiers)].filter((d) => existsSync(d));
}

/* Le NODE_PATH donné aux recettes : celui de l'utilisateur, puis le dossier outils-tests. */
export function cheminModules() {
  const deja = (process.env.NODE_PATH || "").split(delimiter).filter(Boolean);
  return [...deja, ...dossiersOutils().filter((d) => !deja.includes(d))].join(delimiter);
}

/* Où le module se trouve-t-il ? null s'il est introuvable. `seulementNode` : sans le dossier outils-tests. */
export function trouverModule(nom, { seulementNode = false } = {}) {
  const depuis = createRequire(resolve(RACINE, "tests", "x.cjs"));
  try { return depuis.resolve(nom); } catch { /* suite */ }
  if (seulementNode) return null;
  for (const dossier of dossiersOutils()) {
    try { return createRequire(resolve(dossier, "x.cjs")).resolve(nom); } catch { /* suite */ }
  }
  return null;
}

function trouverPython() {
  const essais = process.platform === "win32" ? [["py", ["-3"]], ["python", []], ["python3", []]] : [["python3", []], ["python", []]];
  for (const [commande, avant] of essais) {
    const r = spawnSync(commande, [...avant, "-c", "import playwright"], { encoding: "utf8" });
    if (r.status === 0) return { commande, avant };
  }
  return null;
}

/* Les fichiers que la branche change par rapport à origin/main (commits ET fichiers non commités). */
export function fichiersTouches() {
  const git = (...args) => spawnSync("git", args, { cwd: RACINE, encoding: "utf8" });
  const base = git("merge-base", "HEAD", "origin/main");
  if (base.status !== 0) return null;
  const diff = git("diff", "--name-only", base.stdout.trim());
  const neufs = git("ls-files", "--others", "--exclude-standard");
  if (diff.status !== 0 || neufs.status !== 0) return null;
  return [...diff.stdout.split("\n"), ...neufs.stdout.split("\n")].map((l) => l.trim().replace(/\\/g, "/")).filter(Boolean);
}

/* Le script tel qu'il est sur origin/main (au point de départ de la branche) ; null si illisible. */
function suiteALaBase() {
  const git = (...args) => spawnSync("git", args, { cwd: RACINE, encoding: "utf8" });
  const base = git("merge-base", "HEAD", "origin/main");
  if (base.status !== 0) return null;
  const r = git("show", `${base.stdout.trim()}:${SUITE}`);
  return r.status === 0 ? r.stdout : null;
}

export function concernee(recette, touches) {
  return touches.some((f) => f === recette.fichier || (recette.garde || []).some((g) => f.startsWith(g)));
}

function portLibre() {
  return new Promise((ok, ko) => {
    const s = createServer();
    s.once("error", ko);
    s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); });
  });
}

function lancer(commande, args, env, plafond) {
  return new Promise((fin) => {
    const enfant = spawn(commande, args, { cwd: RACINE, env, stdio: ["ignore", "pipe", "pipe"] });
    let sortie = "";
    const garder = (morceau) => { sortie = (sortie + morceau).slice(-20000); };
    enfant.stdout.on("data", garder);
    enfant.stderr.on("data", garder);
    const minuterie = setTimeout(() => { sortie += `\n(arrêtée au bout de ${plafond / 60000} min)`; enfant.kill(); }, plafond);
    enfant.on("close", (code) => { clearTimeout(minuterie); fin({ code, sortie }); });
    enfant.on("error", (erreur) => { clearTimeout(minuterie); fin({ code: 1, sortie: String(erreur) }); });
  });
}

async function principal() {
  const args = process.argv.slice(2);
  const tout = args.includes("--tout");
  const iAppli = args.indexOf("--appli");
  const appli = iAppli >= 0 ? args[iAppli + 1] : null;
  const depuisVerifier = args.includes("--depuis-verifier");

  if (args.includes("--liste")) {
    for (const r of RECETTES) console.log(`${r.appli.padEnd(16)} ${r.toujours ? "toujours " : "         "}${r.fichier}`);
    console.log("\nÉcartées :");
    for (const e of ECARTEES) console.log(`  ${e.fichier} — ${e.raison}`);
    return 0;
  }

  let choisies;
  let pourquoi;
  if (tout) { choisies = RECETTES; pourquoi = "toutes les recettes (--tout)"; }
  else if (appli) {
    choisies = RECETTES.filter((r) => r.appli === appli);
    if (!choisies.length) { console.error(`Aucune recette pour « ${appli} ». Voir --liste.`); return 1; }
    pourquoi = `l'appli « ${appli} »`;
  } else {
    const touches = fichiersTouches();
    if (touches === null) { choisies = RECETTES; pourquoi = "branche illisible (pas de git ou pas d'origin/main) : par prudence, tout"; }
    else if (touches.some((f) => TOUT_REJOUER.includes(f))) { choisies = RECETTES; pourquoi = "package.json a changé : tout"; }
    else if (touches.includes(SUITE) && (() => {
      const avant = suiteALaBase();
      const c = avant === null ? { tout: true } : changementDeLaSuite(avant, readFileSync(resolve(RACINE, SUITE), "utf8"));
      if (!c.tout) touches.push(...c.recettes);
      return c.tout;
    })()) { choisies = RECETTES; pourquoi = "la façon de lancer les recettes a changé : tout"; }
    else {
      choisies = RECETTES.filter((r) => r.toujours || concernee(r, touches));
      pourquoi = `les applis touchées par la branche (${touches.length} fichier(s) changé(s) depuis origin/main)`;
    }
  }

  /* Dans « npm run verifier », node --test vient de jouer les fichiers nodeTest : si Playwright
     était trouvable sans le dossier outils-tests, leurs cas au navigateur ont déjà tourné.
     (Ne vaut que DANS « npm run verifier » : relancée seule avec un NODE_PATH ajouté, la suite
     se joue sans --depuis-verifier, sinon elle croirait ces quatre fichiers déjà joués.) */
  if (depuisVerifier && trouverModule("playwright", { seulementNode: true })) {
    choisies = choisies.filter((r) => !r.nodeTest);
  }

  const besoins = new Set(choisies.flatMap((r) => r.besoin || []));
  const manquants = MODULES.filter((m) => besoins.has(m) && !trouverModule(m));
  const python = choisies.some((r) => r.python) ? trouverPython() : true;
  if (manquants.length || !python) {
    console.error("\nRecettes au navigateur : il manque de quoi les jouer — ce n'est PAS un vert.");
    if (manquants.length) {
      console.error(`  Modules Node introuvables : ${manquants.join(", ")}.`);
      console.error(`  Installation hors du dépôt, une fois (dossier « outils-tests » à côté de ${RACINE}) :`);
      console.error("    cd .. && mkdir outils-tests && cd outils-tests && npm init -y");
      console.error("    PLAYWRIGHT_SKIP_BROWSER_GC=1 npm install playwright@1.65.0 jsdom@26.1.0 @napi-rs/canvas@1.1.0");
      console.error("    PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install chromium");
    }
    if (!python) console.error("  Playwright pour Python introuvable (batteries Solèy) : pip install playwright && python -m playwright install chromium");
    return 1;
  }

  console.log(`\nRecettes au navigateur — ${pourquoi} : ${choisies.length} recette(s).`);
  if (!choisies.length) return 0;

  const env = { ...process.env, NODE_PATH: cheminModules() };
  let serveur = null;
  if (choisies.some((r) => r.serveur)) {
    const port = await portLibre();
    serveur = spawn(process.execPath, ["scripts/serve-static.mjs", "--port", String(port)], { cwd: RACINE, stdio: "ignore" });
    env.MATHSGO_URL = `http://127.0.0.1:${port}`;
    await new Promise((ok) => setTimeout(ok, 500));
  }

  const echecs = [];
  const debut = Date.now();
  try {
    for (const r of choisies) {
      const t0 = Date.now();
      let res;
      if (r.python) {
        const py = trouverPython();
        res = await lancer(py.commande, [...py.avant, r.fichier, "--root", "."], env, 15 * 60000);
      } else if (r.nodeTest) {
        res = await lancer(process.execPath, ["--test", "--test-reporter=tap", r.fichier], env, 15 * 60000);
        const sautes = /^# skipped (\d+)/m.exec(res.sortie);
        if (res.code === 0 && sautes && Number(sautes[1]) > 0) {
          res = { code: 1, sortie: `${res.sortie}\n${sautes[1]} cas sautés alors que Playwright est là : ce n'est pas un vert.` };
        }
      } else {
        res = await lancer(process.execPath, [r.fichier], env, (r.plafond || 15) * 60000);
      }
      const duree = `${Math.round((Date.now() - t0) / 1000)} s`;
      if (res.code === 0) console.log(`  ✓ ${r.fichier} (${duree})`);
      else {
        console.log(`  ✗ ${r.fichier} (${duree})`);
        echecs.push({ r, sortie: res.sortie });
      }
    }
  } finally {
    if (serveur) serveur.kill();
  }

  for (const { r, sortie } of echecs) {
    console.log(`\n—— ${r.fichier} ——`);
    console.log(sortie.split("\n").slice(-40).join("\n"));
  }
  const minutes = Math.round((Date.now() - debut) / 6000) / 10;
  console.log(`\n${choisies.length - echecs.length} / ${choisies.length} recette(s) vertes en ${minutes} min.`);
  return echecs.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal().then((code) => { process.exitCode = code; }, (erreur) => { console.error(erreur); process.exitCode = 1; });
}
