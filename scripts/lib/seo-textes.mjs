// Les titres et descriptions que Google affiche (demande de Gwenaël, 25/12/2026).
//
// Ils ne servent QU'aux balises <title> et <meta name="description"> : les noms
// affichés dans le catalogue et dans les outils restent ceux du catalogue.
// Un titre dit ce que les gens tapent (« flash anzan en ligne », « rekenrek »),
// pas seulement le nom de l'outil. Le mot « gratuit » n'y figure pas (son choix).
// `description` est facultative : sans elle, celle du catalogue est reprise.
// Espace insécable devant « : ? ! », comme dans le reste du site.
// Après une modification : `npm run seo:generer`.
export const SEO_TEXTES = {
  // Calcul mental
  "outils/calcul_mental/flash_anzan.html": {
    title: "Flash anzan en ligne : calcul mental au soroban",
    description: "Entraînement à l’anzan en français, sans inscription : additions et soustractions, vitesse au choix, nombres en flash ou en colonne, et 40 grades du 20e kyu au 20e dan."
  },
  "outils/calcul_mental/epreuves_soroban.html": {
    title: "Épreuves de soroban à imprimer, du 10e au 1er kyu",
    description: "Feuilles d’examen de soroban à imprimer, en français : additions, multiplications, divisions et problèmes, avec le soroban ou de tête, avec le corrigé."
  },
  "outils/calcul_mental/anzan_fois.html": {
    title: "Multiplication et division de tête : anzan en ligne",
    description: "Multiplications et divisions de tête, en français et sans inscription : taille des nombres au choix, explication après chaque erreur, et des grades du 10e kyu au 10e dan."
  },
  "outils/calcul_mental/defi_calcul_modules.html": { title: "Défi calcul : exercices de calcul mental du CP à la première" },
  "outils/calcul_mental/coffres_magiques_solo.html": { title: "Coffres magiques : jeu de calcul mental en ligne, seul" },
  "outils/club_maths/coffres_magiques.html": { title: "Coffres magiques : jeu de calcul mental à deux joueurs" },
  "outils/automatismes/CM_Livret_A5.html": { title: "Livret d’automatismes de maths à imprimer, format A5" },
  "auto/index.html": { title: "Automatismes maths cycle 4 et brevet (DNB) en ligne" },

  // Bouliers
  "outils/bouliers/rekenrek/mon_boulier.html": {
    title: "Mon boulier : rekenrek en ligne pour la GS, le CP et le CE1",
    description: "Rekenrek (boulier) en ligne pour les élèves de GS, CP et CE1 : compter, lire et écrire les nombres, calculer jusqu’à 100. L’appli lit les consignes à voix haute."
  },
  "outils/bouliers/rekenrek/mon_boulier_classe.html": {
    title: "Nombre du jour GS, CP, CE1 : à projeter et à imprimer",
    description: "Avec le rekenrek, en GS, CP et CE1 : le nombre du jour et des questions à projeter pour toute la classe, des fiches à plastifier, des exercices et des évaluations à imprimer avec leur corrigé."
  },
  "outils/bouliers/rekenrek/rekenrek.html": {
    title: "Rekenrek en ligne : boulier interactif à projeter",
    description: "Un rekenrek virtuel en français : manipuler librement les billes, en masquer une partie et annoter la situation projetée en classe."
  },
  "outils/bouliers/rekenrek/rekenrek_FD.html": { title: "Rekenrek : fractions décimales et centièmes" },
  "outils/bouliers/rekenrek/ajouter9_ajouter8.html": { title: "Ajouter 8 ou 9 : calcul mental avec le rekenrek" },
  "outils/bouliers/rekenrek/enlever9_enlever8.html": { title: "Enlever 8 ou 9 : calcul mental avec le rekenrek" },
  "outils/bouliers/rekenrek/force_5.html": { title: "Additions avec appui sur 5 : exercices au rekenrek" },
  "outils/bouliers/rekenrek/force_5_soustraction.html": { title: "Soustractions avec appui sur 5 : exercices au rekenrek" },
  "outils/bouliers/rekenrek/pont_dizaine.html": { title: "Passage de la dizaine : exercices en ligne au rekenrek" },
  "outils/bouliers/rekenrek/boss_final.html": { title: "Challenge calcul : 20 calculs chronométrés avec rekenrek" },
  "outils/bouliers/rekenrek/grignoteur.html": { title: "Le Grignoteur : série de calculs avec aide rekenrek" },
  "outils/bouliers/rekenrek/jeu_des_doubles.html": { title: "Les doubles : exercices en ligne au rekenrek" },
  "outils/bouliers/rekenrek/presque_doubles.html": { title: "Les presque-doubles : exercices en ligne au rekenrek" },
  "outils/bouliers/rekenrek/suivant_precedent.html": { title: "Nombre suivant, nombre précédent : exercices au rekenrek" },
  "outils/bouliers/rekenrek/comparateur.html": { title: "Comparer et ranger des nombres au rekenrek" },
  "outils/bouliers/rekenrek/pousser_des_nombres.html": { title: "Construire un nombre au rekenrek : exercice en ligne" },
  "outils/bouliers/rekenrek/lecture_de_nombres.html": { title: "Lecture flash de nombres au rekenrek" },
  "outils/bouliers/rekenrek/cache-cache.html": { title: "Billes cachées : trouver le complément au rekenrek" },
  "outils/bouliers/rekenrek/tables.html": { title: "Tables de multiplication au rekenrek : exercices en ligne" },
  "outils/bouliers/rekenrek/tables_generateur.html": { title: "Fiches de tables de multiplication avec rekenrek à imprimer" },
  "outils/bouliers/rekenrek/generateur_rekenrek_cartes.html": { title: "Cartes rekenrek à imprimer, recto verso" },
  "outils/bouliers/rekenrek/rekenrek_sheet_generator_somme.html": { title: "Fiches rekenrek à imprimer : doubles, presque-doubles, tables" },
  "outils/bouliers/rekenrek/double_niv1.html": { title: "Fiches de doubles au rekenrek à imprimer, niveau 1" },
  "outils/bouliers/rekenrek/double_niv2.html": { title: "Fiches de doubles au rekenrek à imprimer, niveau 2" },
  "outils/bouliers/rekenrek/presque double.html": { title: "Fiches de presque-doubles au rekenrek à imprimer" },
  "outils/bouliers/rekenrek/cache cache.html": { title: "Compléments à 10, 20 et 100 : fiches rekenrek à imprimer" },
  "outils/bouliers/rekenrek/cache cache barre.html": { title: "Compléments et schémas en barres : fiches rekenrek à imprimer" },
  "outils/bouliers/rekenrek/lecture_0_100_generateur.html": { title: "Lire les nombres de 0 à 100 : fiches rekenrek à imprimer" },
  "outils/bouliers/rekenrek/lecture_0_100_generateur2.html": { title: "Dizaines et unités : fiches rekenrek à imprimer" },
  "outils/bouliers/rekenrek/voisins_generateur_compact.html": { title: "Nombres voisins : fiches rekenrek à imprimer" },
  "outils/bouliers/boulier_montessori/boulier-cycle3-petit.html": { title: "Boulier Montessori en ligne" },
  "outils/bouliers/boulier_montessori/boulier-cycle3-petit-placer-nombres.html": { title: "Boulier Montessori en ligne : placer un nombre" },
  "outils/bouliers/boulier_montessori/boulier-cycle3-petit-additions-soustractions.html": { title: "Boulier Montessori en ligne : additions et soustractions" },
  "outils/bouliers/boulier_montessori/transition_rekenrek-montessori.html": { title: "Du rekenrek au boulier Montessori, jusqu’à 100 billes" },
  "outils/bouliers/soroban/soroban.html": {
    title: "Soroban en ligne : boulier japonais interactif",
    description: "Un soroban virtuel en français : manipuler librement le boulier japonais, choisir le nombre de colonnes et exporter l’image."
  },
  "outils/bouliers/soroban/soroban-placement-nombres.html": { title: "Placer un nombre sur le soroban : exercices en ligne" },
  "outils/bouliers/abaque_de_gerbert/abaque_gerbert.html": { title: "Abaque de Gerbert en ligne, avec zéro" },
  "outils/bouliers/abaque_de_gerbert/abaque_gerbert_addition.html": { title: "Addition sur l’abaque de Gerbert : exercices en ligne" },
  "outils/bouliers/abaque_de_gerbert/abaque_gerbert_soustraction.html": { title: "Soustraction sur l’abaque de Gerbert : exercices en ligne" },
  "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V1.html": { title: "Multiplication sur l’abaque de Gerbert, étape par étape" },

  // Opérations posées
  "outils/soustraction-posee/index.html": { title: "Soustraction posée : comprendre, projeter et imprimer" },
  "outils/addition-posee/addition-posee-interactive.html": { title: "Addition posée : exercices en ligne, entiers et décimaux" },
  "outils/division-posee/division-posee-interactive.html": { title: "Division posée : exercices en ligne, division euclidienne" },

  // Numération, conversions, papiers
  "outils/plateaux_manipulation/glisse_entiers_flex.html": { title: "Glisse-nombre en ligne : multiplier et diviser par 10, 100" },
  "outils/plateaux_manipulation/glisse_nombres_decimaux.html": { title: "Glisse-nombre en ligne pour les nombres décimaux" },
  "outils/plateaux_manipulation/numeration_decimale.html": { title: "Unités, dixièmes, centièmes : plateau de numération décimale" },
  "outils/fabrication_materiel/numeration_decimale_maker.html": { title: "Matériel de numération décimale à imprimer" },
  "outils/fabrication_materiel/cartes_premiers_1_100.html": { title: "Cartes des nombres de 1 à 100 et leurs diviseurs à imprimer" },
  "outils/conversions/conversions_materiel_virtuel.html": { title: "Tableau de conversion interactif : le glisse-unité" },
  "outils/conversions/conversions_materiel.html": { title: "Glisse-unité à imprimer pour les conversions" },
  "outils/conversions/conversions_exerciseur.html": { title: "Exercices de conversion d’unités avec correction" },
  "outils/conversions/defi_conversions.html": { title: "Défi conversions : exercices en ligne du CE1 à la 3e" },
  "outils/conversions/conversions_unites_aires.html": { title: "Unités d’aire : comprendre les conversions" },
  "outils/conversions/conversions_unites_volumes.html": { title: "Unités de volume en 3D : comprendre les conversions" },
  "outils/plateaux_manipulation/maitre_du_temps.html": { title: "Heures, minutes, secondes : disques de temps à manipuler" },
  "outils/papiers-imprimer/index.html": { title: "Papier millimétré, pointé, isométrique, Seyès à imprimer (PDF)" },

  // Fractions, pourcentages, proportionnalité
  "outils/fractions/mur_fractions.html": { title: "Mur de fractions interactif en ligne" },
  "outils/fractions/bandes_fractions.html": { title: "Bandes de fractions à manipuler en ligne" },
  "outils/fractions/disques_fractions.html": { title: "Disques de fractions à manipuler en ligne" },
  "outils/fractions/bandes_maker_v2.html": { title: "Bandes de fractions à imprimer, recto verso" },
  "outils/fractions/disque_maker.html": { title: "Disques de fractions à imprimer et à découper" },
  "outils/fractions/fractions_produit_manipulation.html": { title: "Multiplication de fractions : comprendre avec un schéma" },
  "outils/fractions/un_nombre_trois_ecritures.html": {
    title: "Fractions, décimaux, pourcentages sur la droite graduée",
    description: "Trois droites graduées alignées pour écrire un même nombre en fraction, en écriture décimale et en pourcentage. À projeter ou à imprimer en A4."
  },
  "outils/fractions_multiples_exerciseur.html": { title: "Fraction d’une quantité : exercices à projeter ou à imprimer" },
  "outils/pourcentages_exerciceur.html": { title: "Exercices de pourcentages à projeter ou à imprimer" },
  "outils/plateaux_manipulation/ratio.html": { title: "Ratios et proportions : mélanges de couleurs à comparer" },
  "outils/plateaux_manipulation/puzzle_brousseau.html": { title: "Puzzle de Brousseau en ligne : agrandissement et proportionnalité" },
  "outils/engrenages/engrenages_plateau.html": { title: "Engrenages en ligne : roues dentées à manipuler en maths" },
  "outils/engrenages/engrenages_exerciseur.html": { title: "Exercices sur les engrenages avec correction" },

  // Nombres relatifs, diviseurs, puissances
  "outils/nombres_relatifs/nombres_relatifs_somme_difference.html": { title: "Nombres relatifs avec des jetons : addition et soustraction" },
  "outils/plateaux_manipulation/mur_diviseurs.html": { title: "Diviseurs d’un nombre : le mur des diviseurs" },
  "outils/plateaux_manipulation/mur_diviseurs_pgcd.html": { title: "PGCD et diviseurs communs : le mur des diviseurs" },
  "outils/plateaux_manipulation/pgcd_sachets.html": { title: "PGCD : problème des sachets identiques à manipuler" },
  "outils/plateaux_manipulation/feuille_coupee_puissance.html": { title: "Puissances de 2 : la feuille coupée en deux" },

  // Calcul littéral, équations, problèmes
  "outils/tuiles_algebriques/tuiles_algebriques.html": { title: "Tuiles algébriques en ligne : réduire, développer, factoriser" },
  "outils/tuiles_algebriques/tuiles_algebriques_mode_equation.html": { title: "Tuiles algébriques en ligne : résoudre une équation" },
  "outils/tuiles_algebriques/generateur_tuiles.html": { title: "Tuiles algébriques à imprimer et à découper" },
  "outils/tuiles_algebriques/generateur_exercices_calcul_litteral.html": { title: "Exercices de calcul littéral avec des tuiles algébriques" },
  "outils/equabarre.html": { title: "ÉquaBarre : résoudre une équation avec un schéma en barres" },
  "outils/equasplat.html": { title: "ÉquaSplat : résoudre une équation avec des jetons" },
  "outils/equascribe.html": { title: "ÉquaScribe : résoudre une équation pas à pas" },
  "outils/problemes_barres.html": { title: "Problèmes avec schéma en barres : générateur d’exercices" },
  "outils/inconnues-en-barres/index.html": { title: "Problèmes à deux inconnues avec schémas en barres" },
  "outils/box_barre_final.html": { title: "Combien de billes cachées ? Fiches parties-tout à imprimer" },
  "outils/labo-des-regularites.html": { title: "Patterns et suites de motifs au collège : labo des régularités" },
  "outils/splat.html": { title: "SPLAT! en français : générateur de cartes de maths" },
  "outils/splat_tache_barre.html": { title: "Petit SPLAT! : fiches à imprimer avec schémas en barres" },
  "outils/splat_equations.html": { title: "SPLAT! équations : générateur de cartes" },
  "outils/splat_univers.html": { title: "SPLAT! maths : le jeu en ligne pour les élèves" },
  "outils/livrets_splat.html": { title: "SPLAT! maths : livrets PDF à imprimer et corrigés" },

  // Géométrie, grandeurs, données
  "outils/angles/anglebarre.html": { title: "Somme des angles d’un triangle : AngleBarre, pas à pas" },
  "outils/angles/bandes_magnetiques.html": { title: "Angles à manipuler : bandes magnétiques virtuelles" },
  "outils/angles/gabarits_angles.html": { title: "Gabarits d’angles à manipuler en ligne" },
  "outils/angles/gabarits_angles_generateur.html": {
    title: "Gabarits d’angles à imprimer",
    description: "Créez des gabarits d’angles personnalisés à imprimer : mesures, arcs, couleurs et plusieurs formats par page."
  },
  "outils/angles/generateur-rapporteurs-calque.html": {
    title: "Rapporteur à imprimer sur calque",
    description: "Créez une feuille A4 de rapporteurs sans nombres, gradués ou numérotés, à imprimer sur papier calque. Plusieurs formats par page."
  },
  "outils/pythabarre.html": { title: "Théorème de Pythagore pas à pas : PythaBarre" },
  "outils/plateaux_manipulation/moulin_pythagore.html": { title: "Moulin de Pythagore : puzzles en ligne" },
  "outils/plateaux_manipulation/moulin_pythagore_fiches.html": { title: "Moulin de Pythagore : fiches à imprimer et à découper" },
  "outils/plateaux_manipulation/aire_perimetre_plateau.html": { title: "Aire et périmètre : plateau quadrillé en ligne" },
  "outils/espace/pave_droit.html": { title: "Pavé droit en 3D : perspective et vraie grandeur" },
  "outils/volumes/volume_pave.html": { title: "Volume du pavé droit et du cube : comprendre la formule en 3D" },
  "outils/volumes/pyramides_cube.html": { title: "Volume de la pyramide : trois pyramides forment un cube" },
  "outils/plateaux_manipulation/moyennes.html": { title: "Comprendre la moyenne : égaliser les piles" },
  "outils/plateaux_manipulation/stats_city.html": { title: "Médiane, moyenne et étendue : Stats City" },
  "outils/plateaux_manipulation/le_grand_pari.html": { title: "Somme de deux dés : jeu de probabilités, Le Grand Pari" },

  // Jeux et club maths
  "outils/club_maths/jeu_de_nim.html": { title: "Jeu de Nim en ligne : le bâton rouge" },
  "outils/club_maths/jeu_du_chaos.html": { title: "Jeu du chaos et triangle de Sierpiński" },
  "outils/club_maths/tables_modulaires.html": { title: "Tables de multiplication sur un cercle : tables modulaires" },
  "outils/club_maths/yavalath.html": { title: "Yavalath en ligne : jeu de stratégie" },
  "outils/club_maths/carres_gloutons.html": { title: "Les Carrés gloutons : jeu des petits carrés contre l’ordinateur" },
  "outils/club_maths/soley.html": { title: "Solèy : jeu de fractions en ligne, 105 niveaux" }
};

// Les pages dont le titre du catalogue convient déjà pour Google. Tout nouvel
// outil a son entrée dans SEO_TEXTES ; cette liste ne s'allonge que si le titre
// du catalogue dit déjà ce que les gens tapent.
export const TITRES_DU_CATALOGUE_SUFFISANTS = [
  "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V2.html",
  "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V3.html",
  "outils/chat/index.html",
  "outils/addition-posee/addition-posee.html",
  "outils/soustraction-posee/soustraction-posee.html",
  "outils/multiplication-posee/multiplication-posee.html",
  "outils/division-posee/division-posee.html",
  "outils/fabrication_materiel/grille_de_nombres.html",
  "outils/nombres_relatifs/nombres_relatifs_somme_differenceD.html",
  "outils/nombres_relatifs/nombres_relatifs_somme_differenceB.html",
  "outils/nombres_relatifs/nombres_relatifs_somme_differenceBClaire.html",
  "outils/nombres_relatifs/nombres_relatifs_somme_differenceC.html",
  "outils/plateaux_manipulation/cubes_construction.html",
  "outils/splat_intro.html",
  "outils/splat_diaporama.html",
  "jeux-cadeaux/luciole.html",
  "jeux-cadeaux/dodo.html",
  "jeux-cadeaux/touche-la-case.html",
  "outils/calcul_mental/defi_tables.html",
  "cps/bilan-s1.html",
  "cps/bingos-rentree.html",
  "cps/portrait-chinois.html",
  "cps/module-attention.html",
  "cps/quiz-decouverte.html",
  "cps/bilan-quiz-decouverte.html"
];
