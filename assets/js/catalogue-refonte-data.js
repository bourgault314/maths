window.MATHSGO_CATALOGUE = {
  "schemaVersion": 5,
  "generatedAt": "2026-08-10T00:00:00.000Z",
  "description": "Catalogue des ressources maths&go : domaines, notions, collections et facettes cumulables.",
  "uses": [
    {
      "id": "manipuler",
      "label": "Manipuler"
    },
    {
      "id": "projeter",
      "label": "Projeter"
    },
    {
      "id": "imprimer",
      "label": "Imprimer"
    },
    {
      "id": "entrainer",
      "label": "S’entraîner"
    }
  ],
  "types": [
    {
      "id": "plateau",
      "label": "Plateaux & manipulations"
    },
    {
      "id": "exerciseur",
      "label": "Exercices interactifs"
    },
    {
      "id": "generateur",
      "label": "Générateurs"
    },
    {
      "id": "imprimable",
      "label": "À imprimer"
    }
  ],
  "filters": [
    {
      "id": "materiel-imprimer",
      "label": "Matériel à imprimer"
    },
    {
      "id": "generateur-exercices",
      "label": "Générateurs d’exercices"
    }
  ],
  "facets": [
    {
      "id": "manipuler",
      "label": "Manipuler"
    },
    {
      "id": "entrainer",
      "label": "S’entraîner"
    },
    {
      "id": "generer",
      "label": "Créer / personnaliser"
    },
    {
      "id": "gabarits",
      "label": "Gabarits et matériel"
    },
    {
      "id": "imprimer",
      "label": "Prêt à imprimer"
    },
    {
      "id": "activites",
      "label": "Activités et séances"
    },
    {
      "id": "cours",
      "label": "Cours et progressions"
    },
    {
      "id": "jeux",
      "label": "Jeux / explorations"
    }
  ],
  "collections": [
    {
      "id": "bouliers",
      "title": "Bouliers et abaques",
      "domain": "nombres-calculs",
      "notions": ["numeration"],
      "hub": "bouliers/index.html",
      "hiddenFromBrowse": true,
      "collapseInNotion": true
    },
    {
      "id": "addition-posee",
      "title": "Addition posée",
      "domain": "nombres-calculs",
      "notions": ["calculs-poses"],
      "hub": "addition-posee/index.html",
      "hiddenFromBrowse": true,
      "collapseInNotion": true,
      "navigation": "hub",
      "presentation": "operation"
    },
    {
      "id": "soustraction-posee",
      "title": "Soustraction posée",
      "domain": "nombres-calculs",
      "notions": ["calculs-poses"],
      "hub": "soustraction-posee/index.html",
      "hiddenFromBrowse": true,
      "collapseInNotion": true,
      "navigation": "hub",
      "presentation": "operation"
    },
    {
      "id": "multiplication-posee",
      "title": "Multiplication posée",
      "domain": "nombres-calculs",
      "notions": ["calculs-poses"],
      "hub": "multiplication-posee/index.html",
      "hiddenFromBrowse": true,
      "collapseInNotion": true,
      "navigation": "hub",
      "presentation": "operation"
    },
    {
      "id": "division-posee",
      "title": "Division posée",
      "domain": "nombres-calculs",
      "notions": ["calculs-poses"],
      "hub": "division-posee/index.html",
      "hiddenFromBrowse": true,
      "collapseInNotion": true,
      "navigation": "hub",
      "presentation": "operation"
    },
    {
      "id": "rekenrek",
      "title": "Rekenrek",
      "domain": "nombres-calculs",
      "notions": ["numeration"],
      "hub": "bouliers/rekenrek/index.html",
      "role": "progression",
      "parent": "bouliers",
      "rang": 1
    },
    {
      "id": "montessori",
      "title": "Boulier Montessori",
      "domain": "nombres-calculs",
      "notions": ["numeration"],
      "hub": "bouliers/boulier_montessori/index.html",
      "parent": "bouliers",
      "rang": 2
    },
    {
      "id": "soroban",
      "title": "Soroban",
      "domain": "nombres-calculs",
      "notions": ["numeration"],
      "hub": "bouliers/soroban/index.html",
      "parent": "bouliers",
      "rang": 4
    },
    {
      "id": "gerbert",
      "title": "Abaque de Gerbert",
      "domain": "nombres-calculs",
      "notions": ["numeration"],
      "hub": "bouliers/abaque_de_gerbert/index.html",
      "role": "progression-courte",
      "parent": "bouliers",
      "rang": 3
    },
    {
      "id": "tuiles-algebriques",
      "title": "Tuiles algébriques",
      "domain": "algebre",
      "notions": ["calcul-litteral", "equations"],
      "hub": "tuiles_algebriques/index.html",
      "hiddenFromBrowse": false,
      "collapseInNotion": true
    },
    {
      "id": "splat",
      "title": "SPLAT!",
      "domain": "algebre",
      "notions": ["calcul-litteral", "equations"],
      "hub": "splat/index.html",
      "featured": true,
      "hiddenFromBrowse": false,
      "collapseInNotion": true
    }
  ],
  "resourceClassifications": {
    "outils/papiers-imprimer/index.html": {
      "primaryNotion": "construction-geometrique",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": [
        "papier",
        "feuille",
        "carreaux",
        "quadrillage",
        "millimetre",
        "seyes",
        "pointille",
        "pointe",
        "isometrique",
        "repere",
        "imprimer"
      ],
      "thumbnail": "outils/papiers-imprimer/apercus/catalogue.svg?v=1",
      "cardDescription": "Petits carreaux, millimétré, papier pointé, repères et Seyès : choisissez parmi 15 modèles A4 à imprimer."
    },
    "outils/inconnues-en-barres/index.html": {
      "primaryNotion": "schemas-barres",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/schemas-barres/inconnues.png?v=1",
      "collections": [],
      "tags": ["schema-barres", "inconnues", "substitution", "modele-en-barres", "resolution-problemes"],
      "cardDescription": "Deux quantités inconnues en schémas en barres : remplacer, retirer, partager, puis vérifier. Pour la projection en classe."
    },
    "https://www.youtube.com/watch?v=_ubBAAgLiok": {
      "primaryNotion": "numeration",
      "primaryGroup": "cours",
      "thumbnail": "assets/img/thumbnails/bouliers/gerbert-video-origine.png?v=1",
      "collections": ["bouliers", "gerbert"],
      "tags": ["abaque", "gerbert", "histoire", "video"],
      "rang": 1,
      "cardDescription": "D’où vient l’abaque de Gerbert, à quoi il servait, et comment s’en servir en classe."
    },
    "https://iremi.univ-reunion.fr/?p=617": {
      "primaryNotion": "numeration",
      "primaryGroup": "cours",
      "thumbnail": "assets/img/thumbnails/bouliers/reference-busser.png?v=1",
      "collections": ["bouliers", "gerbert"],
      "tags": ["abaque", "jetons", "irem"],
      "rang": 2,
      "cardDescription": "Article de l’IREMI de La Réunion sur l’abaque à jetons, par Alain Busser."
    },
    "https://www.univ-irem.fr/chapitre-2-de-l-abaque-a-jetons-au-calcul-pose": {
      "primaryNotion": "numeration",
      "primaryGroup": "cours",
      "thumbnail": "assets/img/thumbnails/bouliers/reference-daval-tournes.png?v=1",
      "collections": ["bouliers", "gerbert"],
      "tags": ["abaque", "jetons", "calcul-pose", "irem"],
      "rang": 3,
      "cardDescription": "Du geste sur l’abaque à jetons jusqu’à la technique de calcul posé, par Nathalie Daval et Dominique Tournès."
    },
    "cps/bilan-s1.html": {
      "primaryNotion": "competences-psychosociales",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["cps", "bilan", "connaissance-de-soi", "engagement"],
      "thumbnail": "cps/assets/bilan-s1/livret-exterieur.webp",
      "cardDescription": "Un livret en quatre pages pour faire le point et choisir la suite. À imprimer sur une feuille A3 recto verso."
    },
    "cps/bingos-rentree.html": {
      "primaryNotion": "rentree-cohesion",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["rentree", "cohesion", "cps", "communication", "ecoute", "faire-connaissance", "college", "imprimer"],
      "thumbnail": "cps/assets/bingos-rentree/carte-catalogue.webp",
      "cardTitle": "Bingos de rentrée",
      "cardDescription": "Trois bingos prêts à imprimer pour faire connaissance, créer du lien et amorcer les échanges en 5e, 4e et 3e."
    },
    "cps/portrait-chinois.html": {
      "primaryNotion": "rentree-cohesion",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["cps", "cohesion", "connaissance-de-soi", "emotions", "besoins", "forces-de-caractere", "imprimer", "college"],
      "thumbnail": "cps/assets/portrait-chinois/carte-catalogue.webp",
      "cardTitle": "Défi du Portrait chinois",
      "cardDescription": "Douze « Si j’étais… » pour apprendre à se connaître, puis un retour réflexif avec une échelle de ressenti."
    },
    "cps/module-attention.html": {
      "primaryNotion": "competences-psychosociales",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["cps", "attention", "neurosciences", "distracteurs", "concentration", "diaporama", "imprimer", "college"],
      "thumbnail": "cps/assets/module-attention/carte-catalogue.webp",
      "cardTitle": "Module Attention",
      "cardDescription": "Deux séances de 55 min pour comprendre l’attention et les distracteurs : diaporamas, fiches à coller, feuilles de route."
    },
    "cps/quiz-decouverte.html": {
      "primaryNotion": "competences-psychosociales",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["cps", "dopamine", "quiz", "rentree", "connaissance-de-soi", "college"],
      "thumbnail": "cps/assets/quiz-decouverte/page-1.png",
      "cardTitle": "Quiz découverte CPS & dopamine",
      "cardDescription": "Six questions à projeter pour faire un état des lieux en début d'année, avec sa fiche réponse à imprimer."
    },
    "cps/bilan-quiz-decouverte.html": {
      "primaryNotion": "competences-psychosociales",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["cps", "dopamine", "bilan", "quiz", "rentree", "college"],
      "thumbnail": "cps/assets/bilan-quiz-decouverte/vue-1.png",
      "cardTitle": "Bilan du quiz découverte",
      "cardDescription": "Les réponses de la classe reprises question par question, puis ce que veut dire une classe Dopamine."
    },
    "outils/box_barre_final.html": { "primaryNotion": "schemas-barres", "primaryGroup": "activites", "thumbnail": "assets/img/thumbnails/schemas-barres/box-logic.png?v=1", "collections": [], "tags": ["boite", "schema-barres"] },
    "outils/box_pasbarre_final.html": { "primaryNotion": "calcul-litteral", "primaryGroup": "activites", "collections": [], "tags": ["boite", "archive"] },
    "outils/tuiles_algebriques/tuiles_algebriques.html": {
      "primaryNotion": "calcul-litteral",
      "primaryGroup": "manipuler",
      "collections": ["tuiles-algebriques"],
      "tags": ["tuiles-algebriques", "expression", "developpement", "reduction", "manipulation"],
      "thumbnail": "assets/img/thumbnails/tuiles-algebriques/plateau-expressions.png?v=3",
      "cardDescription": "Taper ou composer une expression avec les tuiles x², x et 1, puis la réduire, la développer ou la factoriser."
    },
    "outils/tuiles_algebriques/tuiles_algebriques_mode_equation.html": {
      "primaryNotion": "equations",
      "primaryGroup": "manipuler",
      "collections": ["tuiles-algebriques"],
      "tags": ["tuiles-algebriques", "equation", "premier-degre", "balance", "manipulation"],
      "thumbnail": "assets/img/thumbnails/tuiles-algebriques/plateau-equations.png?v=3",
      "cardDescription": "Poser puis résoudre une équation du premier degré en manipulant les deux membres."
    },
    "outils/detective_des_grandeurs_additive__1.pdf": { "primaryNotion": "schemas-barres", "primaryGroup": "activites", "collections": [], "tags": ["schema-barres", "resolution-problemes", "enquete"] },
    "outils/detective_des_grandeurs_additive__2.pdf": { "primaryNotion": "schemas-barres", "primaryGroup": "activites", "collections": [], "tags": ["schema-barres", "resolution-problemes", "enquete"] },
    "outils/detective_des_grandeurs_multiplicative__1.pdf": { "primaryNotion": "schemas-barres", "primaryGroup": "activites", "collections": [], "tags": ["schema-barres", "resolution-problemes", "enquete"] },
    "outils/equabarre.html": {
      "primaryNotion": "schemas-barres",
      "primaryGroup": "manipuler",
      "collections": [],
      "alsoInCollections": ["splat"],
      "tags": ["schema-barres", "equation", "inconnue"],
      "thumbnail": "assets/img/thumbnails/splat/equabarre.png?v=4",
      "cardDescription": "Représenter une équation par deux schémas en barres et transformer les deux membres pas à pas."
    },
    "outils/equascribe.html": {
      "primaryNotion": "equations",
      "primaryGroup": "manipuler",
      "collections": ["splat"],
      "tags": ["equation", "inconnue", "resolution", "splat", "redaction"],
      "thumbnail": "assets/img/thumbnails/splat/equascribe.png?v=3",
      "cardTitle": "ÉquaScribe — en chantier",
      "cardDescription": "Résoudre l’équation elle-même avec les gestes de Splat, en écrivant soi-même tous les nombres — le plateau en aide."
    },
    "outils/equasplat.html": {
      "primaryNotion": "equations",
      "primaryGroup": "manipuler",
      "collections": ["splat"],
      "tags": ["equation", "inconnue", "jetons", "splat"],
      "thumbnail": "assets/img/thumbnails/splat/equasplat.png?v=5",
      "cardDescription": "Construire une équation avec des taches et des jetons puis agir de la même façon sur les deux membres."
    },
    "outils/gabarits_enquetes_additive.pdf": { "primaryNotion": "schemas-barres", "primaryGroup": "imprimer", "collections": [], "tags": ["schema-barres", "resolution-problemes", "gabarit"] },
    "outils/gabarits_enquetes_multiplicative.pdf": { "primaryNotion": "schemas-barres", "primaryGroup": "imprimer", "collections": [], "tags": ["schema-barres", "resolution-problemes", "gabarit"] },
    "outils/gabarits_partage_equitable_2_3_4_5.pdf": { "primaryNotion": "schemas-barres", "primaryGroup": "imprimer", "collections": [], "tags": ["schema-barres", "resolution-problemes", "gabarit"] },
    "outils/sheet_generator_schema_partie_tout.html": { "primaryNotion": "schemas-barres", "primaryGroup": "generer", "collections": [], "tags": ["ancien-index", "schema-barres"] },
    "outils/tuiles_algebriques/livret_litteral_blanc_gris.pdf": { "primaryNotion": "calcul-litteral", "primaryGroup": "cours", "collections": ["tuiles-algebriques"], "tags": ["tuiles-algebriques"] },
    "outils/tuiles_algebriques/livret_litteral_vert_rouge.pdf": { "primaryNotion": "calcul-litteral", "primaryGroup": "cours", "collections": ["tuiles-algebriques"], "tags": ["tuiles-algebriques"] },
    "outils/fabrication_materiel/maths_barre.html": { "primaryNotion": "schemas-barres", "primaryGroup": "generer", "collections": [], "tags": ["schema-barres", "reference-technique"] },
    "outils/labo-des-regularites.html": {
      "primaryNotion": "patterns",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["patterns", "generalisation", "laboratoire", "regularites", "algebre", "figures"],
      "thumbnail": "assets/img/thumbnails/patterns-card.svg?v=2",
      "cardDescription": "Observer de beaux motifs, prévoir une étape puis généraliser en reliant chaque terme d’une expression au dessin."
    },
    "outils/club_maths/jeu_de_nim.html": {
      "primaryNotion": "strategie",
      "primaryGroup": "jeux",
      "collections": [],
      "tags": ["jeu", "strategie", "anticipation", "invariant"],
      "thumbnail": "assets/img/thumbnails/jeux/jeu-nim.svg?v=1",
      "cardDescription": "Chercher une stratégie gagnante en retirant 1, 2 ou 3 bâtons sans prendre le bâton rouge."
    },
    "outils/club_maths/soley.html": {
      "primaryGroup": "jeux",
      "collections": [],
      "tags": ["jeu", "strategie", "casse-tete", "fractions", "partage", "quotient", "equivalences", "addition-fractions", "multiplication-fractions", "comparaison-fractions", "decimaux", "pourcentages", "labyrinthe", "tunnels", "pieces-scellees", "cycle-3", "cycle-4", "la-reunion"],
      "thumbnail": "assets/img/thumbnails/jeux/soley.svg?v=4",
      "cardDescription": "Guider les rayons, partager et recomposer des fractions dans 105 casse-têtes progressifs aux couleurs de La Réunion."
    },
    "outils/club_maths/yavalath.html": {
      "primaryNotion": "strategie",
      "primaryGroup": "jeux",
      "collections": [],
      "tags": ["jeu", "strategie", "alignement", "hexagones"],
      "thumbnail": "assets/img/thumbnails/jeux/yavalath.svg?v=2",
      "cardDescription": "Aligner quatre pions sur le plateau hexagonal sans perdre en formant d’abord une ligne de trois."
    },
    "jeux-cadeaux/luciole.html": {
      "primaryNotion": "jeux-courts",
      "primaryGroup": "jeux",
      "collections": [],
      "tags": [
        "jeu",
        "jeu-court",
        "luciole",
        "Mémoire",
        "observation"
      ],
      "shortGame": "luciole",
      "thumbnail": "assets/img/thumbnails/jeux/luciole.svg?v=2",
      "cardDescription": "Observe puis retrouve les chemins de lumière, dans le bon ordre."
    },
    "jeux-cadeaux/dodo.html": {
      "primaryNotion": "jeux-courts",
      "primaryGroup": "jeux",
      "collections": [],
      "tags": [
        "jeu",
        "jeu-court",
        "dodo",
        "tec-tec",
        "La Réunion",
        "Adresse",
        "anticipation"
      ],
      "shortGame": "dodo",
      "thumbnail": "assets/img/thumbnails/jeux/dodo.svg?v=tec-tec-1",
      "cardDescription": "Traverse La Réunion en sautant, rebondissant et volant. Découverte avec points de reprise ou Défi en une seule vie."
    },
    "jeux-cadeaux/galets.html": {
      "primaryNotion": "jeux-courts",
      "primaryGroup": "jeux",
      "collections": [],
      "tags": [
        "jeu",
        "jeu-court",
        "galets",
        "anticipation",
        "équilibre"
      ],
      "shortGame": "galets",
      "thumbnail": "assets/img/thumbnails/jeux/galets.svg?v=2",
      "cardDescription": "Prépare les appuis, place les galets et résous douze défis d’équilibre dans une rivière réunionnaise."
    },
    "jeux-cadeaux/touche-la-case.html": {
      "primaryNotion": "jeux-courts",
      "primaryGroup": "jeux",
      "collections": [],
      "tags": [
        "jeu",
        "jeu-court",
        "inhibition",
        "Attention",
        "règle"
      ],
      "shortGame": "cases",
      "thumbnail": "assets/img/thumbnails/jeux/touche-la-case.svg?v=1",
      "cardDescription": "Une règle s’affiche en grand, puis elle disparaît : il faut la garder en tête. Elle tient trois niveaux, puis elle s’inverse."
    },
    "outils/club_maths/carres_gloutons.html": {
      "primaryGroup": "jeux",
      "collections": [],
      "tags": ["jeu", "strategie", "anticipation", "points-et-carres", "ordinateur"],
      "shortGame": "carres-gloutons",
      "thumbnail": "assets/img/thumbnails/jeux/carres-gloutons.svg?v=5",
      "cardDescription": "Fermer plus de carrés que Gloubi, anticiper les chaînes et éviter de lui offrir les derniers segments."
    },
    "outils/club_maths/coffres_magiques.html": {
      "primaryNotion": "strategie",
      "primaryGroup": "jeux",
      "collections": [],
      "tags": ["jeu", "calcul-mental", "duel", "quatre-operations", "somme", "difference", "produit", "quotient", "chronometre"],
      "thumbnail": "assets/img/thumbnails/jeux/coffres-magiques.svg?v=2",
      "cardTitle": "Coffres magiques — solo ou duo",
      "cardDescription": "Choisir le duel à deux (20 s par tour) ou l’entraînement solo guidé sur les quatre opérations."
    },
    "outils/club_maths/tables_modulaires.html": {
      "primaryNotion": "explorations",
      "primaryGroup": "jeux",
      "collections": [],
      "tags": ["exploration", "tables", "modulo", "courbes", "cercle"],
      "thumbnail": "assets/img/thumbnails/jeux/tables-modulaires.svg?v=2",
      "cardDescription": "Relier les multiples sur un cercle et observer les courbes produites par les tables modulaires."
    },
    "outils/club_maths/jeu_du_chaos.html": {
      "primaryNotion": "explorations",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["exploration", "fractale", "hasard", "sierpinski", "scratch"],
      "thumbnail": "assets/img/thumbnails/jeux/jeu-chaos.svg?v=1",
      "cardDescription": "Faire émerger le triangle de Sierpiński par une expérience aléatoire, puis prolonger avec Scratch."
    },
    "outils/plateaux_manipulation/le_grand_pari.html": {
      "primaryNotion": "explorations",
      "primaryGroup": "jeux",
      "collections": [],
      "tags": ["probabilites", "frequences", "des", "sommes", "simulation"],
      "thumbnail": "assets/img/thumbnails/jeux/grand-pari.svg?v=1",
      "cardDescription": "Parier sur la somme de deux ou trois dés puis comparer les fréquences observées."
    },
    "outils/plateaux_manipulation/aire_perimetre_plateau.html": {
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["aire", "perimetre", "quadrillage", "figures"],
      "thumbnail": "assets/img/thumbnails/notions/aire-perimetre.svg?v=1",
      "cardDescription": "Construire des figures sur quadrillage et comparer simultanément leur aire et leur périmètre."
    },
    "outils/plateaux_manipulation/maitre_du_temps.html": {
      "primaryNotion": "temps-durees",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["temps", "durees", "heures", "minutes", "secondes", "conversion"],
      "thumbnail": "assets/img/thumbnails/notions/disques-temps.svg?v=1",
      "cardDescription": "Manipuler des disques recto verso pour relier heures, minutes et secondes."
    },
    "outils/plateaux_manipulation/cubes_construction.html": {
      "primaryNotion": "espace-constructions",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["espace", "cubes", "volume", "scene3d", "construction", "outil-externe"],
      "thumbnail": "assets/img/thumbnails/notions/scene3d.svg?v=1",
      "cardDescription": "Ouvrir l’outil externe SCÈNE3D pour construire, faire tourner et dénombrer des assemblages de cubes."
    },
    "outils/plateaux_manipulation/stats_city.html": {
      "primaryNotion": "statistiques",
      "primaryGroup": "entrainer",
      "collections": [],
      "tags": ["statistiques", "mediane", "moyenne", "etendue", "donnees"],
      "thumbnail": "assets/img/thumbnails/notions/stats-city.png?v=3",
      "cardDescription": "Ranger et construire une ville de données pour travailler médiane, moyenne et étendue."
    },
    "outils/plateaux_manipulation/moyennes.html": {
      "primaryNotion": "statistiques",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["moyenne", "repartition", "equilibrage", "decimaux", "blocs"],
      "thumbnail": "assets/img/thumbnails/notions/moyenne.svg?v=2",
      "cardDescription": "Déplacer ou couper des blocs pour égaliser les piles et donner du sens à la moyenne."
    },
    "outils/plateaux_manipulation/glisse_entiers_flex.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["numeration", "entiers", "valeur-position", "multiplier", "diviser"],
      "thumbnail": "assets/img/thumbnails/numeration/glisse-entiers.png?v=2",
      "cardDescription": "Faire glisser les chiffres dans le tableau de numération et visualiser les changements de valeur."
    },
    "outils/plateaux_manipulation/glisse_nombres_decimaux.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["numeration", "decimaux", "valeur-position", "dixiemes", "centiemes"],
      "thumbnail": "assets/img/thumbnails/numeration/glisse-decimaux.png?v=2",
      "cardDescription": "Déplacer les chiffres de part et d’autre de la virgule dans un tableau de numération décimale."
    },
    "outils/plateaux_manipulation/numeration_decimale.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["numeration", "decimaux", "unites", "dixiemes", "centiemes", "fractions"],
      "thumbnail": "assets/img/thumbnails/numeration/plateau-decimal.png?v=2",
      "cardDescription": "Couper et fusionner unités, dixièmes et centièmes pour construire les écritures décimales et fractionnaires."
    },
    "outils/fabrication_materiel/numeration_decimale_maker.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["numeration", "decimaux", "materiel", "imprimer", "generateur"],
      "thumbnail": "assets/img/thumbnails/numeration/maker-decimal.png?v=2",
      "cardDescription": "Préparer des planches d’unités, dixièmes et centièmes personnalisées pour l’impression."
    },
    "outils/addition-posee/addition-posee.html": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "manipuler",
      "collections": ["addition-posee"],
      "tags": ["addition", "calcul-pose", "entiers", "decimaux", "pas-a-pas", "retenues"],
      "thumbnail": "assets/img/thumbnails/numeration/addition-posee.svg?v=2",
      "cardDescription": "Une addition d’entiers ou de décimaux expliquée colonne par colonne, avec les retenues rendues visibles."
    },
    "outils/addition-posee/addition-posee-interactive.html": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "entrainer",
      "collections": ["addition-posee"],
      "tags": ["addition", "calcul-pose", "entiers", "decimaux", "entrainement", "retenues", "aide"],
      "thumbnail": "assets/img/thumbnails/numeration/addition-posee-interactive.svg?v=1",
      "cardDescription": "Placer soi-même les termes en option, puis compléter une addition d’entiers ou de décimaux avec des erreurs localisées."
    },
    "outils/addition-posee/gabarit-addition-posee.pdf": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "imprimer",
      "collections": ["addition-posee"],
      "tags": ["addition", "calcul-pose", "decimaux", "gabarit", "plastifier", "retenues", "virgule"],
      "thumbnail": "assets/img/thumbnails/numeration/gabarit-addition-posee.png?v=1",
      "cardDescription": "Ancienne adresse conservée pour ouvrir le gabarit décimal sans casser les liens déjà partagés."
    },
    "outils/addition-posee/gabarit-addition-entiere.pdf": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "imprimer",
      "collections": ["addition-posee"],
      "tags": ["addition", "calcul-pose", "entiers", "gabarit", "plastifier", "retenues"],
      "thumbnail": "assets/img/thumbnails/numeration/gabarit-addition-entiere.png?v=2",
      "cardDescription": "Une grande grille A4 paysage sans virgule, avec de larges cases pour poser une addition d’entiers."
    },
    "outils/addition-posee/gabarit-addition-decimale.pdf": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "imprimer",
      "collections": ["addition-posee"],
      "tags": ["addition", "calcul-pose", "decimaux", "gabarit", "plastifier", "retenues", "virgule"],
      "thumbnail": "assets/img/thumbnails/numeration/gabarit-addition-decimale.png?v=2",
      "cardDescription": "Une grande grille A4 paysage avec une colonne dédiée pour aligner les virgules des nombres décimaux."
    },
    "outils/soustraction-posee/soustraction-posee.html": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "manipuler",
      "collections": ["soustraction-posee"],
      "tags": ["soustraction", "calcul-pose", "difference", "echange", "emprunt", "entiers", "decimaux", "pas-a-pas"],
      "thumbnail": "assets/img/thumbnails/numeration/soustraction-posee.svg?v=1",
      "cardDescription": "Une soustraction d’entiers ou de décimaux expliquée colonne après colonne, avec les échanges rendus visibles."
    },
    "outils/soustraction-posee/gabarit-soustraction-entiere.pdf": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "imprimer",
      "collections": ["soustraction-posee"],
      "tags": ["soustraction", "calcul-pose", "difference", "echange", "emprunt", "entiers", "gabarit", "plastifier"],
      "thumbnail": "assets/img/thumbnails/numeration/gabarit-soustraction-entiere.png?v=1",
      "cardDescription": "Une grande grille A4 paysage sans virgule, avec un espace dédié aux échanges."
    },
    "outils/soustraction-posee/gabarit-soustraction-decimale.pdf": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "imprimer",
      "collections": ["soustraction-posee"],
      "tags": ["soustraction", "calcul-pose", "difference", "echange", "emprunt", "decimaux", "gabarit", "plastifier", "virgule"],
      "thumbnail": "assets/img/thumbnails/numeration/gabarit-soustraction-decimale.png?v=1",
      "cardDescription": "Une grille A4 paysage dédiée aux nombres décimaux, avec une colonne grisée pour aligner les virgules."
    },
    "outils/multiplication-posee/multiplication-posee.html": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "manipuler",
      "collections": ["multiplication-posee"],
      "tags": ["multiplication", "calcul-pose", "entiers", "decimaux", "pas-a-pas", "retenues", "produits-partiels", "decalage"],
      "thumbnail": "assets/img/thumbnails/numeration/multiplication-posee.svg?v=1",
      "cardDescription": "Une multiplication d’entiers ou de décimaux expliquée chiffre par chiffre, avec les retenues, décalages et produits partiels visibles."
    },
    "outils/division-posee/division-posee.html": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "manipuler",
      "collections": ["division-posee"],
      "tags": ["division", "calcul-pose", "euclidienne", "decimale", "pas-a-pas", "table"],
      "thumbnail": "assets/img/thumbnails/numeration/division-posee.svg?v=2",
      "cardDescription": "Entrer le dividende et le diviseur, puis afficher la division euclidienne ou décimale étape par étape avec la table du diviseur."
    },
    "outils/division-posee/division-posee-interactive.html": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "entrainer",
      "collections": ["division-posee"],
      "tags": ["division", "calcul-pose", "euclidienne", "entrainement", "interactif", "aide", "table"],
      "thumbnail": "assets/img/thumbnails/numeration/division-posee-interactive.svg?v=1",
      "cardDescription": "Poser soi-même une division euclidienne, vérifier chaque bloc et demander des indices progressifs ou la table du diviseur."
    },
    "outils/division-posee/gabarit-division-euclidienne.pdf": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "imprimer",
      "collections": ["division-posee"],
      "tags": ["division", "euclidienne", "gabarit", "plastifier", "imprimer"],
      "thumbnail": "assets/img/thumbnails/numeration/gabarit-division-euclidienne.png?v=3",
      "cardDescription": "Un gabarit A4 à plastifier avec anticipation, potence, table du diviseur et relation de vérification."
    },
    "outils/division-posee/gabarit-division-decimale.pdf": {
      "primaryNotion": "calculs-poses",
      "primaryGroup": "imprimer",
      "collections": ["division-posee"],
      "tags": ["division", "decimale", "gabarit", "plastifier", "imprimer"],
      "thumbnail": "assets/img/thumbnails/numeration/gabarit-division-decimale.png?v=3",
      "cardDescription": "Un gabarit A4 séparé pour poser une division décimale et choisir la précision du quotient."
    },
    "auto/index.html": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "entrainer",
      "collections": [],
      "hiddenFromNotions": ["calcul-mental"],
      "tags": ["automatismes", "cycle-4", "dnb", "entrainement", "diaporama", "interactif"],
      "thumbnail": "assets/img/thumbnails/automatismes/entrainement-cycle4.svg?v=1",
      "cardDescription": "Choisir le niveau, les domaines et le mode pour lancer une séance interactive ou un diaporama."
    },
    "outils/calcul_mental/coffres_magiques_solo.html": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "entrainer",
      "collections": [],
      "tags": ["calcul-mental", "quatre-operations", "coffres", "aide", "correction-visuelle", "entrainement"],
      "thumbnail": "assets/img/thumbnails/calcul-mental/coffres-magiques-solo.svg?v=3",
      "cardTitle": "Coffres magiques — solo ou duo",
      "cardDescription": "Choisir l’entraînement solo guidé (10 coffres) ou le duel à deux de 20 à 45 secondes par tour selon le niveau."
    },
    "outils/calcul_mental/defi_tables.html": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "entrainer",
      "collections": [],
      "tags": ["calcul-mental", "tables", "multiplication", "division", "facteur-manquant", "entrainement", "chronometre"],
      "thumbnail": "assets/img/thumbnails/calcul-mental/defi-tables.svg?v=1",
      "cardDescription": "Apprendre une table, s’entraîner, la valider, et suivre sur une grille les calculs déjà sus."
    },
    "outils/calcul_mental/fiche_tables_multiplication.pdf": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["calcul-mental", "tables", "multiplication", "revision", "imprimable"],
      "thumbnail": "assets/img/thumbnails/calcul-mental/fiche-tables-multiplication.png?v=3",
      "cardDescription": "Toutes les tables écrites en entier sur une page A4, à relire ou à coller dans le cahier."
    },
    "outils/calcul_mental/fiche_parcours_tables.pdf": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["calcul-mental", "tables", "multiplication", "suivi", "imprimable"],
      "thumbnail": "assets/img/thumbnails/calcul-mental/fiche-parcours-tables.png?v=8",
      "cardDescription": "La fiche de suivi vide : carte des tables et grille des 36 calculs, à photocopier et à remplir à la main."
    },
    "outils/calcul_mental/cartes_tables.pdf": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["calcul-mental", "tables", "multiplication", "cartes", "memorisation", "imprimable"],
      "thumbnail": "assets/img/thumbnails/calcul-mental/cartes-tables.png?v=2",
      "cardDescription": "Les cartes recto verso des tables de 2 à 10 : le calcul devant, la réponse derrière, à découper."
    },
    "outils/calcul_mental/defi_calcul_modules.html": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "entrainer",
      "collections": [],
      "tags": ["calcul-mental", "additions", "soustractions", "complements", "doubles", "decimaux", "fractions"],
      "thumbnail": "assets/img/thumbnails/calcul-mental/defi-calcul-modules.svg?v=2",
      "cardDescription": "Le calcul mental, étoile par étoile : additions, tables, fractions, décimaux, équations, du CP à la première."
    },
    "outils/calcul_mental/flash_anzan.html": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "entrainer",
      "collections": ["soroban"],
      "tags": ["calcul-mental", "soroban", "anzan", "additions", "soustractions", "entrainement"],
      "thumbnail": "assets/img/thumbnails/calcul-mental/flash-anzan.svg?v=3",
      "cardDescription": "Additionner de tête une suite de nombres, affichés un par un (Flash) ou écrits en colonne."
    },
    "outils/calcul_mental/anzan_fois.html": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "entrainer",
      "collections": ["soroban"],
      "tags": ["calcul-mental", "soroban", "anzan", "multiplications", "divisions", "entrainement"],
      "thumbnail": "assets/img/thumbnails/calcul-mental/anzan-fois.svg?v=1",
      "cardDescription": "Multiplier et diviser de tête, des tables aux grands nombres, avec des grades à passer."
    },
    "outils/calcul_mental/epreuves_soroban.html": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "imprimer",
      "collections": ["soroban"],
      "tags": ["calcul-mental", "soroban", "anzan", "additions", "multiplications", "divisions", "imprimer"],
      "thumbnail": "assets/img/thumbnails/calcul-mental/epreuves-soroban.svg?v=1",
      "cardDescription": "Des épreuves de soroban prêtes à imprimer, du 10e au 1er kyu, avec le corrigé."
    },
    "outils/automatismes/CM_Livret_A5.html": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["automatismes", "livret", "a5", "imprimer", "tous-domaines"],
      "thumbnail": "assets/img/thumbnails/automatismes/livret-a5.svg?v=1",
      "cardDescription": "Composer puis imprimer un livret A5 de six blocs pouvant mobiliser tous les domaines."
    },
    "outils/problemes_barres_M974.html": { "primaryNotion": "schemas-barres", "primaryGroup": "generer", "collections": [], "tags": ["schema-barres", "resolution-problemes", "version-travail"] },
    "outils/nombres_relatifs/nombres_relatifs_somme_difference.html": {
      "primaryNotion": "relatifs",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["nombres-relatifs", "plateau-manipulation"],
      "cardDescription": "Modéliser additions et soustractions de nombres relatifs avec des jetons positifs, négatifs et des paires nulles."
    },
    "outils/nombres_relatifs/nombres_relatifs_somme_differenceB.html": {
      "primaryNotion": "relatifs",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["nombres-relatifs", "plateau-manipulation"],
      "cardDescription": "Transformer une soustraction de nombres relatifs en manipulant des jetons et des paires nulles."
    },
    "outils/nombres_relatifs/nombres_relatifs_somme_differenceBClaire.html": {
      "primaryNotion": "relatifs",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["nombres-relatifs", "plateau-manipulation"],
      "cardDescription": "Manipuler additions et soustractions de relatifs dans une interface claire adaptée à la projection."
    },
    "outils/nombres_relatifs/nombres_relatifs_somme_differenceC.html": {
      "primaryNotion": "relatifs",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["nombres-relatifs", "plateau-manipulation"],
      "cardDescription": "Passer de la soustraction à l’addition de l’opposé puis simplifier les paires de jetons."
    },
    "outils/nombres_relatifs/nombres_relatifs_somme_differenceD.html": {
      "primaryNotion": "relatifs",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["nombres-relatifs", "plateau-manipulation"],
      "cardDescription": "Manipuler les nombres relatifs avec rangement, simplification animée et retour en arrière."
    },
    "https://digipad.app/p/1754235/397f3f517445b": {
      "primaryNotion": "calcul-litteral",
      "primaryGroup": "cours",
      "collections": ["splat"],
      "tags": ["splat", "cycle-3", "pensee-algebrique", "progression", "digipad"],
      "thumbnail": "assets/img/thumbnails/splat/progression-cycle-3.svg?v=1",
      "cardDescription": "Une progression expliquée pas à pas pour développer la pensée algébrique avec SPLAT! au cycle 3."
    },
    "outils/splat_univers.html": {
      "primaryNotion": "calcul-litteral",
      "primaryGroup": "jeux",
      "cardTitle": "L\u2019univers SPLAT!",
      "collections": ["splat"],
      "tags": ["splat", "cycle-3", "parcours", "jeu", "schema-barres"],
      "thumbnail": "assets/img/thumbnails/splat/univers-splat.svg?v=2",
      "cardDescription": "Le parcours des \u00e9l\u00e8ves : six mondes \u00e0 jouer en ligne, du cycle 3 au cycle 4 (relatifs), une \u00e9toile par s\u00e9rie r\u00e9ussie."
    },
    "outils/splat.html": {
      "primaryNotion": "calcul-litteral",
      "primaryGroup": "generer",
      "cardTitle": "SPLAT!",
      "collections": ["splat"],
      "tags": ["splat", "inconnue", "relation", "jetons", "cartes"],
      "thumbnail": "assets/img/thumbnails/splat/splat.png?v=6",
      "cardDescription": "Générer des cartes où une tache cache une quantité de jetons et faire raisonner sur l’inconnue."
    },
    "outils/splat_tache_barre.html": {
      "primaryNotion": "calcul-litteral",
      "primaryGroup": "generer",
      "cardTitle": "Petit SPLAT!",
      "collections": ["splat"],
      "tags": ["splat", "inconnue", "schema-barres", "fiche", "imprimer"],
      "thumbnail": "assets/img/thumbnails/splat/petit-splat.png?v=5",
      "cardDescription": "Composer une fiche de Petits Splats avec jetons cachés et schémas en barres à compléter."
    },
    "outils/splat_equations.html": {
      "primaryNotion": "equations",
      "primaryGroup": "generer",
      "cardTitle": "SPLAT! — équations",
      "collections": ["splat"],
      "tags": ["schema-barres", "equation", "inconnue", "splat", "cartes"],
      "thumbnail": "assets/img/thumbnails/splat/splat-equations.png?v=6",
      "cardDescription": "Générer des cartes d’équations où les deux côtés contiennent des jetons et des quantités cachées."
    },
    "outils/livrets_splat.html": {
      "primaryNotion": "calcul-litteral",
      "primaryGroup": "imprimer",
      "cardTitle": "Les livrets SPLAT!",
      "collections": ["splat"],
      "tags": ["splat", "livret", "schema-barres", "equation", "inconnue", "imprimer"],
      "thumbnail": "assets/img/thumbnails/splat/livrets-splat.png?v=3",
      "cardDescription": "Tous les livrets SPLAT! à plier, du monde 1 au monde 6, avec leurs corrigés."
    },
    "outils/splat_intro.html": { "primaryNotion": "calcul-litteral", "primaryGroup": "classe", "collections": ["splat"], "tags": ["splat", "introduction", "film"] },
    "outils/splat_diaporama.html": { "primaryNotion": "calcul-litteral", "primaryGroup": "classe", "collections": ["splat"], "tags": ["splat", "introduction", "diaporama"] },
    "outils/splat_comment_on_joue.mp4": { "primaryNotion": "calcul-litteral", "primaryGroup": "classe", "collections": ["splat"], "tags": ["splat", "introduction", "video"], "newTab": true },
    "outils/splat_comment_on_joue_diaporama.pdf": { "primaryNotion": "calcul-litteral", "primaryGroup": "classe", "collections": ["splat"], "tags": ["splat", "introduction", "diaporama"], "newTab": true },
    "outils/tuiles_algebriques/generateur_exercices_calcul_litteral.html": {
      "primaryNotion": "calcul-litteral",
      "primaryGroup": "generer",
      "collections": ["tuiles-algebriques"],
      "tags": ["tuiles-algebriques", "exerciseur", "fiche", "developper", "reduire"],
      "thumbnail": "assets/img/thumbnails/tuiles-algebriques/generateur-exercices.png?v=3",
      "cardDescription": "Créer une fiche avec les tuiles : écrire, réduire, l’opposé, développer, factoriser — sujet et corrigé."
    },
    "outils/tuiles_algebriques/generateur_tuiles.html": {
      "primaryNotion": "calcul-litteral",
      "primaryGroup": "generer",
      "collections": ["tuiles-algebriques"],
      "tags": ["tuiles-algebriques", "materiel", "imprimer", "decouper", "generateur"],
      "thumbnail": "assets/img/thumbnails/tuiles-algebriques/tuiles-decouper.png?v=2",
      "cardDescription": "Personnaliser une planche de tuiles algébriques à imprimer et à découper."
    },
    "outils/fractions_multiples_problemes.pdf": {
      "primaryNotion": "fractions",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["fractions", "multiples", "divisibilite", "problemes"],
      "thumbnail": "assets/img/thumbnails/fractions/fractions-multiples-problemes.png?v=2",
      "cardDescription": "Résoudre et inventer des problèmes de fractions d’une quantité à partir de schémas en barres."
    },
    "outils/chat/index.html": {
      "primaryGroup": "jeux",
      "collections": [],
      "tags": ["reperage-spatial", "cycle-1", "cycle-2", "cycle-3", "cycle-4", "maternelle", "ecole-elementaire", "college", "moyenne-section", "grande-section", "cp", "communication", "cooperation", "devant-derriere", "gauche-droite", "jeu-collectif", "jeu-en-ligne", "familles", "projection", "placement", "vrai-faux", "imprimable", "cartes-grand-format", "cartes-compactes", "recto-verso", "decouper", "cerceaux", "cercles-au-sol", "guide-pedagogique", "regles", "solutions"],
      "thumbnail": "assets/img/thumbnails/reperage/chat-cest-toi-le-chat-monde.png?v=1",
      "cardDescription": "Quatre chats, six cercles, quatre cartes à rendre vraies : jouer en ligne, projeter les défis en classe ou imprimer les cartes."
    },
    "outils/fractions_multiples_exerciseur.html": {
      "primaryNotion": "fractions",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["fractions", "multiples", "divisibilite", "exerciseur"],
      "thumbnail": "assets/img/thumbnails/fractions/generateur-fractions-multiples.png?v=2",
      "cardDescription": "Projeter ou imprimer des questions sur les parts, les multiples et les fractions d’une quantité, ou laisser l’élève s’entraîner en autonomie, avec un score."
    },
    "outils/multiples_et_fractions_d_une_quantite.pdf": {
      "primaryNotion": "fractions",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["fractions", "multiples", "divisibilite", "quantite", "gabarit", "plastifier", "imprimable"],
      "thumbnail": "assets/img/thumbnails/fractions/fractions-quantite.png?v=3",
      "cardDescription": "Un gabarit plastifiable à compléter pour représenter la moitié, le quart, le tiers, le double, le triple et d’autres rapports simples."
    },
    "outils/fractions/fractions_produit_manipulation.html": {
      "primaryNotion": "fractions",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["fractions", "produit", "aire", "manipulation"],
      "thumbnail": "assets/img/thumbnails/fractions/produit-fractions.png?v=2",
      "cardDescription": "Visualiser le produit de deux fractions en superposant des partages horizontaux et verticaux."
    },
    "outils/fractions/gabarits_fractions.pdf": {
      "primaryNotion": "fractions",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["fractions", "gabarits", "bandes", "imprimer"],
      "thumbnail": "assets/img/thumbnails/fractions/gabarits-fractions.png?v=2",
      "cardDescription": "Imprimer des bandes de fractions colorées et une version à compléter."
    },
    "outils/fractions/gabarit_un_nombre_trois_ecritures.pdf": {
      "primaryNotion": "fractions",
      "alsoInNotions": ["pourcentages"],
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["gabarit", "plastifier", "fractions", "decimaux", "pourcentages", "droite-graduee"],
      "thumbnail": "assets/img/thumbnails/fractions/gabarit-un-nombre-trois-ecritures.png?v=2",
      "cardDescription": "Trois droites alignées, fractions, décimaux et pourcentages : même verticale, même nombre. Un rectangle de 0 à 1 à partager au-dessus."
    },
    "outils/fractions/un_nombre_trois_ecritures.html": {
      "primaryNotion": "fractions",
      "alsoInNotions": ["pourcentages"],
      "primaryGroup": "manipuler",
      "alsoInGroups": ["generer"],
      "collections": [],
      "tags": ["droite-graduee", "fractions", "decimaux", "pourcentages", "partage", "projeter", "gabarit", "imprimer"],
      "thumbnail": "assets/img/thumbnails/fractions/un-nombre-trois-ecritures-tableau.png?v=2",
      "cardDescription": "Couper la barre et voir naître les graduations, reporter la part, faire apparaître fraction, décimal et pourcentage. Puis imprimer son gabarit."
    },
    "outils/fractions/disque_maker.html": {
      "primaryNotion": "fractions",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["fractions", "disques", "generateur", "imprimer"],
      "thumbnail": "assets/img/thumbnails/fractions/generateur-disques.png?v=2",
      "cardDescription": "Créer des disques fractionnaires personnalisés prêts à imprimer et à découper."
    },
    "outils/fractions/bandes_maker_v2.html": {
      "primaryNotion": "fractions",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["fractions", "bandes", "generateur", "imprimer"],
      "thumbnail": "assets/img/thumbnails/fractions/generateur-bandes.png?v=2",
      "cardDescription": "Créer des bandes fractionnaires recto verso avec les dénominateurs et couleurs choisis."
    },
    "outils/fractions/mur_fractions.html": {
      "primaryNotion": "fractions",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["fractions", "mur", "equivalences", "comparaison"],
      "thumbnail": "assets/img/thumbnails/fractions/mur-fractions.png?v=2",
      "cardDescription": "Construire un mur de fractions pour comparer les parts et repérer des équivalences."
    },
    "outils/fractions/bandes_fractions.html": {
      "primaryNotion": "fractions",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["fractions", "bandes", "manipulation"],
      "thumbnail": "assets/img/thumbnails/fractions/bandes-fractions.png?v=2",
      "cardDescription": "Manipuler des bandes fractionnaires et composer des égalités de longueurs."
    },
    "outils/fractions/disques_fractions.html": {
      "primaryNotion": "fractions",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["fractions", "disques", "manipulation"],
      "thumbnail": "assets/img/thumbnails/fractions/disques-fractions.png?v=2",
      "cardDescription": "Assembler et comparer des secteurs de disques pour représenter des fractions."
    },
    "outils/fabrication_materiel/cartes_premiers_1_100.html": {
      "primaryNotion": "divisibilite",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["divisibilite", "nombres-premiers", "decomposition", "diviseurs", "cartes"],
      "thumbnail": "assets/img/thumbnails/divisibilite/cartes-nombres.png?v=1",
      "cardDescription": "Créer des cartes recto verso avec décomposition, critères et listes de diviseurs."
    },
    "outils/fabrication_materiel/grille_de_nombres.html": {
      "primaryNotion": "divisibilite",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["divisibilite", "grille", "crible", "nombres-entiers"],
      "thumbnail": "assets/img/thumbnails/divisibilite/grille-numerique.png?v=1",
      "cardDescription": "Composer une grille numérique personnalisée, de 1 à 100 ou sur une plage choisie."
    },
    "outils/plateaux_manipulation/mur_diviseurs.html": {
      "primaryNotion": "divisibilite",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["divisibilite", "diviseurs", "multiplication", "mur"],
      "thumbnail": "assets/img/thumbnails/divisibilite/mur-diviseurs.png?v=1",
      "cardDescription": "Visualiser tous les diviseurs d’un nombre sous forme de lignes de parts égales."
    },
    "outils/plateaux_manipulation/mur_diviseurs_pgcd.html": {
      "primaryNotion": "divisibilite",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["divisibilite", "diviseurs-communs", "pgcd", "mur"],
      "thumbnail": "assets/img/thumbnails/divisibilite/mur-diviseurs-pgcd.png?v=1",
      "cardDescription": "Comparer deux murs de diviseurs pour repérer les diviseurs communs et le PGCD."
    },
    "outils/plateaux_manipulation/pgcd_sachets.html": {
      "primaryNotion": "divisibilite",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["divisibilite", "partage", "paquets", "diviseurs-communs", "pgcd"],
      "thumbnail": "assets/img/thumbnails/divisibilite/partages-pgcd.png?v=1",
      "cardDescription": "Chercher le plus grand nombre de paquets identiques en manipulant deux quantités."
    },
    "outils/cours_criteres_divisibilite.pdf": {
      "primaryNotion": "divisibilite",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["divisibilite", "criteres", "cours", "imprimer"],
      "thumbnail": "assets/img/thumbnails/divisibilite/cours-criteres-divisibilite.png?v=1",
      "cardDescription": "Le cours en une page : ce que veut dire « divisible », puis les critères pour 2, 5, 10 (chiffre des unités) et 3, 9 (somme des chiffres)."
    },
    "outils/gabarit_criteres_divisibilite.pdf": {
      "primaryNotion": "divisibilite",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["divisibilite", "criteres", "gabarit", "imprimer"],
      "thumbnail": "assets/img/thumbnails/divisibilite/gabarit-criteres-divisibilite.png?v=1",
      "cardDescription": "Tester un nombre avec les critères de 2, 3, 5, 9 et 10 : chiffre des unités d'un côté, somme des chiffres de l'autre."
    },
    "outils/gabarit_droites_graduees.pdf": {
      "primaryNotion": "relatifs",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["gabarit", "plastifier", "droite-graduee", "graduations", "nombres-relatifs", "fractions", "decimaux"],
      "thumbnail": "assets/img/thumbnails/relatifs/gabarit-droites-graduees.png?v=3",
      "cardDescription": "Deux pages plastifiables sans zéro ni valeurs imposés : droite vierge, graduations de 1 cm et 5 mm, puis graduation millimétrique."
    },
    "outils/gabarit_reperes_plan.pdf": {
      "primaryNotion": "reperage",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["gabarit", "plastifier", "repere", "coordonnees", "coordonnees-positives", "quadrillage", "axes", "origine"],
      "thumbnail": "assets/img/thumbnails/reperage/gabarit-reperes-plan.png?v=1",
      "cardDescription": "Six repères plastifiables : origine centrée, décalée ou en bas à gauche pour les coordonnées positives, avec ou sans quadrillage."
    },
    "outils/plateaux_manipulation/feuille_coupee_puissance.html": {
      "primaryNotion": "puissances",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["puissances", "exposants", "doublement", "narration-recherche"],
      "thumbnail": "assets/img/thumbnails/puissances/decoupage-puissances.png?v=1",
      "cardDescription": "Découper une feuille virtuellement pour observer le doublement du nombre de morceaux et de l’épaisseur."
    },
    "outils/engrenages/engrenages_plateau.html": {
      "primaryNotion": "proportionnalite",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["proportionnalite", "engrenages", "ratio", "sens-rotation", "vitesse"],
      "thumbnail": "assets/img/thumbnails/proportionnalite/engrenages.png?v=1",
      "cardDescription": "Manipuler des roues dentées pour relier nombres de dents, sens de rotation et rapports de vitesses."
    },
    "outils/engrenages/engrenages_exerciseur.html": {
      "primaryNotion": "proportionnalite",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["proportionnalite", "engrenages", "exerciseur", "ratio", "sens-rotation"],
      "thumbnail": "assets/img/thumbnails/proportionnalite/exercices-engrenages.png?v=1",
      "cardDescription": "Générer des questions illustrées sur les engrenages, avec réponse et correction détaillée."
    },
    "outils/plateaux_manipulation/ratio.html": {
      "primaryNotion": "proportionnalite",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["proportionnalite", "ratio", "fractions", "pourcentages", "schema-barres"],
      "thumbnail": "assets/img/thumbnails/proportionnalite/labo-ratios.png?v=1",
      "cardDescription": "Composer un mélange et observer simultanément son ratio, ses fractions et ses pourcentages."
    },
    "outils/plateaux_manipulation/puzzle_brousseau.html": {
      "primaryNotion": "proportionnalite",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["proportionnalite", "agrandissement", "reduction", "puzzle", "brousseau"],
      "thumbnail": "assets/img/thumbnails/proportionnalite/puzzle-brousseau.png?v=2",
      "cardDescription": "Étudier agrandissement et réduction à partir des six pièces du puzzle de Brousseau."
    },
    "outils/gabarits_pourcentages.pdf": {
      "primaryNotion": "pourcentages",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["pourcentages", "gabarits", "schema-barres", "imprimer"],
      "thumbnail": "assets/img/thumbnails/pourcentages/gabarits-pourcentages.png?v=1",
      "cardDescription": "Imprimer des schémas en barres partagés en demis, quarts, cinquièmes, dixièmes et centièmes."
    },
    "outils/pourcentages_exerciceur.html": {
      "primaryNotion": "pourcentages",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["pourcentages", "exerciseur", "diaporama", "fiche", "evolutions"],
      "thumbnail": "assets/img/thumbnails/pourcentages/generateur-pourcentages.png?v=1",
      "cardDescription": "Composer un diaporama ou une fiche sur les parts, les taux, le tout et les évolutions."
    },
    "outils/gabarit_pourcentages_double_ligne_graduee.pdf": {
      "primaryNotion": "pourcentages",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["pourcentages", "double-ligne-graduee", "grandeur", "gabarit", "imprimer"],
      "thumbnail": "assets/img/thumbnails/pourcentages/double-ligne-graduee.png?v=1",
      "cardDescription": "Mettre en correspondance un pourcentage et une grandeur sur des doubles lignes graduées."
    },
    "outils/pourcentages_recherche.pdf": {
      "primaryNotion": "pourcentages",
      "primaryGroup": "activites",
      "collections": [],
      "tags": ["pourcentages", "enquetes", "problemes", "recherche", "schema-barres"],
      "thumbnail": "assets/img/thumbnails/pourcentages/recherche-pourcentages.png?v=1",
      "cardDescription": "Mener des missions et enquêtes progressives à partir de schémas en barres et de situations concrètes."
    },
    "outils/conversions/defi_conversions.html": {
      "primaryNotion": "conversions",
      "primaryGroup": "entrainer",
      "collections": [],
      "tags": ["conversions", "unites", "longueurs", "masses", "contenances", "durees", "aires", "volumes"],
      "thumbnail": "assets/img/thumbnails/conversions/defi-conversions.svg?v=1",
      "cardDescription": "Apprendre à convertir, étoile par étoile, du CE1 à la 3e : repères, relations, conversions, durées et problèmes."
    },
    "outils/conversions/conversions_exerciseur.html": {
      "primaryNotion": "conversions",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["conversions", "unites", "ordres-de-grandeur", "exerciseur", "diaporama"],
      "thumbnail": "assets/img/thumbnails/conversions/generateur-conversions.png?v=1",
      "cardDescription": "Projeter des questions de conversion et d’ordre de grandeur, ou laisser l’élève s’entraîner en autonomie, avec un score."
    },
    "outils/conversions/conversions_materiel.html": {
      "primaryNotion": "conversions",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["conversions", "glisse-unite", "materiel", "imprimer", "generateur"],
      "thumbnail": "assets/img/thumbnails/conversions/glisse-unite-imprimer.png?v=1",
      "cardDescription": "Créer un glisse-unité personnalisé à imprimer et à assembler pour la classe."
    },
    "outils/conversions/conversions_materiel_virtuel.html": {
      "primaryNotion": "conversions",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["conversions", "glisse-unite", "decimaux", "manipulation", "tableau"],
      "thumbnail": "assets/img/thumbnails/conversions/glisse-unite.png?v=1",
      "cardDescription": "Déplacer l’unité de mesure et les chiffres dans un glisse-unité virtuel."
    },
    "outils/conversions/conversions_unites_aires.html": {
      "primaryNotion": "conversions",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["conversions", "aires", "unites-carrees", "manipulation", "visualisation"],
      "thumbnail": "assets/img/thumbnails/conversions/unites-aires.png?v=1",
      "cardDescription": "Visualiser la relation entre unités d’aire en décomposant un carré unité."
    },
    "outils/conversions/conversions_unites_volumes.html": {
      "primaryNotion": "conversions",
      "alsoInNotions": ["volumes"],
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["conversions", "volumes", "unites-cubes", "3d", "visualisation"],
      "thumbnail": "assets/img/thumbnails/conversions/unites-volumes.png?v=1",
      "cardDescription": "Explorer en 3D la relation entre millimètre cube, centimètre cube et unités supérieures."
    },
    "outils/angles/anglebarre.html": {
      "primaryNotion": "triangles-proprietes",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["angles", "triangle", "somme-des-angles", "raisonnement"],
      "thumbnail": "assets/img/thumbnails/angles/anglebarre.png?v=1",
      "cardDescription": "Résoudre pas à pas des problèmes sur la somme des angles d’un triangle à l’aide d’un schéma en barres."
    },
    "outils/angles/gabarit_somme_angles_triangle.pdf": {
      "primaryNotion": "triangles-proprietes",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["angles", "triangle", "somme-des-angles", "schema-barres", "gabarit", "plastifier", "imprimable"],
      "thumbnail": "assets/img/thumbnails/angles/gabarit-somme-angles-triangle.png?v=2",
      "cardDescription": "Un gabarit à plastifier pour écrire l’égalité avec les lettres, remplacer par les nombres, calculer l’angle cherché et rédiger la conclusion."
    },
    "outils/angles/bandes_magnetiques.html": {
      "primaryNotion": "construction-geometrique",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["angles", "bandes-magnetiques", "construction", "rapporteur", "manipulation"],
      "thumbnail": "assets/img/thumbnails/angles/bandes-magnetiques.png?v=2",
      "cardDescription": "Construire librement des angles et des figures avec des bandes magnétiques, un rapporteur et une équerre."
    },
    "outils/angles/gabarits_angles.html": {
      "primaryNotion": "angles",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["angles", "gabarits", "comparaison", "rapporteur", "manipulation"],
      "thumbnail": "assets/img/thumbnails/angles/gabarits-angles.png?v=1",
      "cardDescription": "Superposer, comparer et mesurer des gabarits d’angles directement sur un plateau interactif."
    },
    "outils/angles/gabarits_angles_generateur.html": {
      "primaryNotion": "angles",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["angles", "gabarits", "generateur", "imprimer", "materiel"],
      "thumbnail": "assets/img/thumbnails/angles/generateur-gabarits.png?v=2",
      "cardDescription": "Composer une planche de gabarits d’angles aux mesures, couleurs et formats choisis."
    },
    "outils/angles/generateur-rapporteurs-calque.html": {
      "primaryNotion": "angles",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["angles", "rapporteur", "generateur", "calque", "imprimer"],
      "thumbnail": "assets/img/thumbnails/angles/rapporteurs-calque.png?v=1",
      "cardDescription": "Créer une feuille A4 de rapporteurs personnalisés à imprimer sur papier calque."
    },
    "outils/problemes_barres.html": {
      "primaryNotion": "schemas-barres",
      "primaryGroup": "generer",
      "collections": [],
      "tags": ["schema-barres", "resolution-problemes", "generateur", "partie-tout", "equation"],
      "thumbnail": "assets/img/thumbnails/schemas-barres/generateur-problemes.png?v=1",
      "cardDescription": "Générer et résoudre pas à pas des problèmes avec schéma en barres, équation et fiche imprimable."
    },
    "outils/espace/pave_droit.html": {
      "primaryNotion": "espace-constructions",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": [
        "pave-droit",
        "perspective",
        "espace",
        "pythagore",
        "solides"
      ],
      "thumbnail": "assets/img/thumbnails/espace/pave-droit-espace.svg?v=2",
      "cardDescription": "Faire tourner le pav\u00e9, sortir le triangle rectangle cach\u00e9 dans le solide, et r\u00e9cup\u00e9rer la figure pour une fiche."
    },
    "outils/volumes/volume_pave.html": {
      "primaryNotion": "volumes",
      "alsoInNotions": ["espace-constructions"],
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["volume", "pave-droit", "cube", "cubes-unites", "couches", "formule"],
      "thumbnail": "assets/img/thumbnails/volumes/volume-pave.png?v=1",
      "cardDescription": "Remplir un pavé ou un cube de cubes unités, rangée par rangée puis couche par couche, pour comprendre V = L × ℓ × h."
    },
    "outils/volumes/pyramides_cube.html": {
      "primaryNotion": "volumes",
      "alsoInNotions": ["espace-constructions"],
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["volume", "pyramide", "cube", "tiers", "assemblage", "formule"],
      "thumbnail": "assets/img/thumbnails/volumes/pyramides-cube.png?v=1",
      "cardDescription": "Assembler trois pyramides identiques pour reformer un cube : le volume d’une pyramide est le tiers de celui du cube."
    },
    "outils/plateaux_manipulation/moulin_pythagore.html": {
      "primaryNotion": "pythagore",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["puzzle", "aires", "pythagore"],
      "thumbnail": "assets/img/thumbnails/moulin-pythagore-capture.svg?v=7",
      "cardDescription": "Déplacer les pièces de puzzles pour visualiser l’égalité des aires du théorème de Pythagore."
    },
    "outils/plateaux_manipulation/moulin_pythagore_fiches.html": {
      "primaryNotion": "pythagore",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["pythagore", "puzzle", "aires", "decouper", "imprimable"],
      "thumbnail": "assets/img/thumbnails/pythagore/moulin-fiches-catalogue.png?v=1",
      "cardDescription": "Les quatorze découpages du moulin en fiches A4 à photocopier : moulins à découper, bilan, application et moulins vides."
    },
    "outils/pythabarre.html": {
      "primaryNotion": "pythagore",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["schema-barres", "moulin", "pythagore"],
      "thumbnail": "assets/img/thumbnails/pythabarre-capture.svg?v=6",
      "cardDescription": "Dérouler le théorème pas à pas avec le calcul, le schéma en barres et le moulin de Pythagore."
    },
    "outils/pythabarre_recto_verso.pdf": {
      "primaryNotion": "pythagore",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["schema-barres", "moulin", "pythagore", "gabarit", "imprimable"],
      "thumbnail": "assets/img/thumbnails/pythagore/gabarit-pythagore.png?v=2",
      "cardDescription": "Guider pas à pas le calcul d’une longueur avec les carrés colorés, le schéma en barres et une rédaction structurée."
    },
    "outils/gabarit_reciproque_pythagore.pdf": {
      "primaryNotion": "pythagore",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["pythagore", "reciproque", "contraposee", "gabarit", "imprimable"],
      "thumbnail": "assets/img/thumbnails/pythagore/gabarit-reciproque-pythagore.png?v=2",
      "cardDescription": "Comparer séparément le carré du plus grand côté et la somme des deux autres carrés, puis rédiger la conclusion adaptée."
    },
    "outils/fiche_thales_direct_a_verifier.pdf": {
      "primaryNotion": "thales",
      "primaryGroup": "cours",
      "collections": [],
      "tags": ["thales", "theoreme-direct", "longueur", "proportionnalite", "gabarit", "plastifier", "imprimable"],
      "thumbnail": "assets/img/thumbnails/thales/thales-direct-a-verifier.png?v=3",
      "cardDescription": "Un gabarit guidé à imprimer et plastifier pour associer les côtés, écrire les rapports et calculer une longueur."
    },
    "outils/fiche_reciproque_thales.pdf": {
      "primaryNotion": "thales",
      "primaryGroup": "cours",
      "collections": [],
      "tags": ["thales", "reciproque", "contraposee", "gabarit", "plastifier", "imprimable"],
      "thumbnail": "assets/img/thumbnails/thales/reciproque-contraposee.png?v=3",
      "cardDescription": "Un gabarit guidé à imprimer et plastifier pour choisir les rapports, vérifier la disposition et conclure par réciproque ou contraposée."
    },
    "outils/fiche_thales_criteres_a_verifier.pdf": {
      "primaryNotion": "thales",
      "primaryGroup": "cours",
      "collections": [],
      "tags": ["thales", "reciproque", "contraposee", "criteres", "gabarit", "plastifier", "imprimable"],
      "thumbnail": "assets/img/thumbnails/thales/tester-parallelisme-a-verifier.png?v=3",
      "cardDescription": "Un gabarit guidé à imprimer et plastifier pour calculer et comparer les rapports, puis tester le parallélisme."
    },
    "outils/gabarits_proportionnalite_tableaux.pdf": {
      "primaryNotion": "proportionnalite",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["proportionnalite", "tableau", "gabarit", "imprimable"],
      "thumbnail": "assets/img/thumbnails/proportionnalite/gabarits-tableaux.png?v=1"
    },
    "outils/gabarit_proportionnalite_double_ligne_graduee.pdf": {
      "primaryNotion": "proportionnalite",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["proportionnalite", "double-ligne-graduee", "gabarit", "imprimable"],
      "thumbnail": "assets/img/thumbnails/proportionnalite/double-ligne-graduee.png?v=2"
    },
    "outils/gabarit_proportionnalite_tableau_sans_coefficient.pdf": {
      "primaryNotion": "proportionnalite",
      "primaryGroup": "imprimer",
      "collections": [],
      "tags": ["proportionnalite", "tableau", "sans-coefficient", "gabarit", "imprimable"],
      "thumbnail": "assets/img/thumbnails/proportionnalite/tableau-sans-coefficient.png?v=1"
    },
    "outils/angles/fiche_angles_triangles.pdf": { "primaryNotion": "triangles-proprietes", "primaryGroup": "imprimer", "collections": [], "tags": ["angles", "triangles", "imprimable"], "thumbnail": "assets/img/thumbnails/angles/fiche-angles-triangles.png?v=1" },
    "outils/bouliers/abaque_de_gerbert/abaque_gerbert_addition.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/abaque-gerbert-addition.png?v=1",
      "collections": ["gerbert"],
      "tags": ["abaque", "addition", "echange", "entrainement"],
      "rang": 1,
      "cardDescription": "S’entraîner aux additions sur l’abaque de Gerbert avec échanges, validation et nouveau calcul."
    },
    "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V1.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/abaque-gerbert-multiplication-v1.png?v=1",
      "collections": ["gerbert"],
      "tags": ["abaque", "multiplication", "entrainement"]
    },
    "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V2.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/abaque-gerbert-multiplication-v2.png?v=1",
      "collections": ["gerbert"],
      "tags": ["abaque", "multiplication", "entrainement"]
    },
    "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V3.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/abaque-gerbert-multiplication-v3.png?v=1",
      "collections": ["gerbert"],
      "tags": ["abaque", "multiplication", "entrainement"]
    },
    "outils/bouliers/abaque_de_gerbert/abaque_gerbert_soustraction.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/abaque-gerbert-soustraction.png?v=1",
      "collections": ["gerbert"],
      "tags": ["abaque", "soustraction", "echange", "entrainement"],
      "rang": 2,
      "cardDescription": "S’entraîner aux soustractions sur l’abaque de Gerbert avec échanges et vérification."
    },
    "outils/bouliers/abaque_de_gerbert/abaque_gerbert.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "manipuler",
      "thumbnail": "assets/img/thumbnails/bouliers/abaque-gerbert.png?v=1",
      "collections": ["gerbert"],
      "tags": ["abaque", "numeration", "valeur-position", "manipulation"],
      "cardDescription": "Poser et déplacer les apices pour représenter des nombres et effectuer des échanges sur l’abaque."
    },
    "outils/bouliers/rekenrek/ajouter9_ajouter8.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/ajouter9-ajouter8.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "addition", "ajouter-8", "ajouter-9", "entrainement"],
      "cardDescription": "S’entraîner à ajouter 8 ou 9 en s’appuyant sur le passage par la dizaine."
    },
    "auto/": {
      "primaryNotion": "calcul-mental",
      "primaryGroup": "entrainer",
      "collections": [],
      "tags": ["automatismes", "archive", "entrainement"]
    },
    "outils/bouliers/rekenrek/rekenrek_FD.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "manipuler",
      "thumbnail": "assets/img/thumbnails/bouliers/rekenrek-fd.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "centiemes", "fractions", "decimaux", "manipulation"],
      "rang": 3,
      "cardDescription": "Représenter des centièmes et passer entre écriture décimale, fractionnaire et monétaire sur un rekenrek."
    },
    "outils/bouliers/boulier_montessori/boulier-cycle3-petit-additions-soustractions.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/boulier-cycle3-petit-additions-soustractions.png?v=1",
      "collections": ["montessori"],
      "tags": ["boulier-montessori", "addition", "soustraction", "entrainement"],
      "cardDescription": "Effectuer des additions et des soustractions sur le boulier Montessori, puis vérifier le résultat."
    },
    "outils/bouliers/boulier_montessori/boulier-cycle3-petit-placer-nombres.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/boulier-cycle3-petit-placer-nombres.png?v=1",
      "collections": ["montessori"],
      "tags": ["boulier-montessori", "numeration", "valeur-position", "entrainement"],
      "cardDescription": "Composer le nombre demandé sur le boulier Montessori et vérifier chaque réponse."
    },
    "outils/bouliers/boulier_montessori/boulier-cycle3-petit.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "manipuler",
      "thumbnail": "assets/img/thumbnails/bouliers/boulier-cycle3-petit.png?v=1",
      "collections": ["montessori"],
      "tags": ["boulier-montessori", "numeration", "valeur-position", "manipulation"],
      "cardDescription": "Manipuler librement un boulier Montessori et relier les boules à l’écriture du nombre."
    },
    "outils/bouliers/boulier_montessori/transition_rekenrek-montessori.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "manipuler",
      "thumbnail": "assets/img/thumbnails/bouliers/transition-rekenrek-montessori.png?v=1",
      "collections": ["montessori", "rekenrek"],
      "tags": ["rekenrek", "boulier-montessori", "numeration", "manipulation"],
      "rang": 2,
      "cardDescription": "Faire le lien entre le Rekenrek et le boulier Montessori en faisant varier les couleurs et l’organisation du boulier jusqu’à 100 billes."
    },
    "outils/bouliers/rekenrek/rekenrek.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "manipuler",
      "thumbnail": "assets/img/thumbnails/bouliers/rekenrek-interactif.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "numeration", "subitisation", "manipulation"],
      "rang": 1,
      "cardDescription": "Manipuler librement les billes du rekenrek, masquer une partie et annoter la situation projetée."
    },
    "outils/plateaux_manipulation/engrenages_plateau.html": {
      "primaryNotion": "proportionnalite",
      "primaryGroup": "manipuler",
      "collections": [],
      "tags": ["proportionnalite", "engrenages", "ratio", "manipulation"]
    },
    "outils/bouliers/rekenrek/enlever9_enlever8.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/enlever9-enlever8.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "soustraction", "enlever-8", "enlever-9", "entrainement"],
      "cardDescription": "S’entraîner à enlever 8 ou 9 avec trois niveaux, une aide rekenrek et un score."
    },
    "outils/bouliers/rekenrek/force_5.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/force-5.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "addition", "structure-du-5", "entrainement"],
      "cardDescription": "S’entraîner aux additions en utilisant la structure du 5 sur le rekenrek."
    },
    "outils/bouliers/rekenrek/force_5_soustraction.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/force-5-soustraction.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "soustraction", "structure-du-5", "entrainement"],
      "cardDescription": "S’entraîner aux soustractions avec une aide rekenrek révélable et trois niveaux."
    },
    "outils/bouliers/rekenrek/generateur_rekenrek_cartes.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/generateur-rekenrek-cartes.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "cartes", "generateur", "imprimer"],
      "cardDescription": "Créer des cartes rekenrek recto verso en choisissant la plage de nombres, les couleurs et le calibrage."
    },
    "outils/bouliers/rekenrek/lecture_0_100_generateur2.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/lecture-0-100-generateur2.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "dizaines", "unites", "generateur", "imprimer"],
      "cardDescription": "Créer des fiches ou flashcards reliant dizaines, unités, écritures chiffrées et mots-nombres."
    },
    "outils/bouliers/rekenrek/lecture_0_100_generateur.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/lecture-0-100-generateur.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "lecture", "nombres", "generateur", "imprimer"],
      "cardDescription": "Créer des fiches de lecture de nombres sur rekenrek, avec correction ou cartes recto verso."
    },
    "outils/bouliers/rekenrek/voisins_generateur_compact.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/voisins-generateur-compact.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "nombres-voisins", "generateur", "imprimer"],
      "cardDescription": "Composer des fiches sur le nombre précédent, le suivant et les voisins dans une plage choisie."
    },
    "outils/nombres_relatifs/nombres_relatifs_couleur_mathsgo.pdf": {
      "primaryNotion": "relatifs",
      "primaryGroup": "cours",
      "collections": [],
      "tags": ["nombres-relatifs", "jetons", "progression", "cours"],
      "cardDescription": "Suivre une progression sur l’addition et la soustraction des nombres relatifs avec des jetons aux couleurs maths&go."
    },
    "outils/nombres_relatifs/nombres_relatifs_vert_rouge_ecriture_blanche.pdf": {
      "primaryNotion": "relatifs",
      "primaryGroup": "cours",
      "collections": [],
      "tags": ["nombres-relatifs", "jetons", "progression", "cours"],
      "cardDescription": "Suivre une progression sur l’addition et la soustraction des nombres relatifs avec des jetons rouges et verts à écriture blanche."
    },
    "outils/nombres_relatifs/nombres_relatifs_gris_blanc.pdf": {
      "primaryNotion": "relatifs",
      "primaryGroup": "cours",
      "collections": [],
      "tags": ["nombres-relatifs", "jetons", "progression", "cours"],
      "cardDescription": "Suivre une progression sur l’addition et la soustraction des nombres relatifs avec des jetons gris et blancs."
    },
    "outils/nombres_relatifs/nombres_relatifs_vert_rouge_contour_noir.pdf": {
      "primaryNotion": "relatifs",
      "primaryGroup": "cours",
      "collections": [],
      "tags": ["nombres-relatifs", "jetons", "progression", "cours"],
      "cardDescription": "Suivre une progression sur l’addition et la soustraction des nombres relatifs avec des jetons rouges et verts à contour noir."
    },
    "outils/bouliers/rekenrek/boss_final.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/boss-final.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "calcul-mental", "defi", "entrainement"]
    },
    "outils/bouliers/rekenrek/grignoteur.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/grignoteur.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "calcul-mental", "entrainement"],
      "cardDescription": "Répondre à une série de calculs, suivre son score et révéler le rekenrek en cas de besoin."
    },
    "outils/bouliers/rekenrek/pont_dizaine.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/pont-dizaine.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "passage-dizaine", "addition", "entrainement"],
      "cardDescription": "S’entraîner aux calculs qui franchissent la dizaine avec vérification et aide visuelle."
    },
    "outils/bouliers/rekenrek/jeu_des_doubles.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/jeu-des-doubles.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "doubles", "calcul-mental", "entrainement"],
      "cardDescription": "S’entraîner aux doubles par plages et niveaux avec une vérification immédiate."
    },
    "outils/bouliers/rekenrek/suivant_precedent.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/suivant-precedent.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "precedent", "suivant", "entrainement"],
      "cardDescription": "Trouver le nombre précédent ou suivant, puis vérifier la réponse avec l’appui du rekenrek."
    },
    "outils/bouliers/rekenrek/presque_doubles.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/presque-doubles.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "presque-doubles", "calcul-mental", "entrainement"],
      "cardDescription": "S’entraîner aux presque-doubles en mode visuel, libre ou mental avec aide révélable."
    },
    "outils/bouliers/rekenrek/double_niv1.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/doubles-fiches-niv1.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "doubles", "generateur", "imprimer"],
      "cardDescription": "Générer des grilles imprimables sur les doubles de niveau 1 avec pièges et correction."
    },
    "outils/bouliers/rekenrek/double_niv2.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/doubles-fiches-niv2.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "doubles", "generateur", "imprimer"],
      "cardDescription": "Générer des grilles imprimables sur les doubles de niveau 2, avec ou sans correction."
    },
    "outils/bouliers/rekenrek/rekenrek_sheet_generator_2_difference.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/rekenrek-sheet-generator-2-difference.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "difference", "generateur", "imprimer"]
    },
    "outils/bouliers/rekenrek/rekenrek_sheet_generator_somme.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/rekenrek-sheet-generator-somme.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "somme", "generateur", "imprimer"]
    },
    "outils/bouliers/rekenrek/cache cache.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/cache-cache-fiches.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "complements", "generateur", "imprimer"],
      "cardDescription": "Générer des planches de compléments à 10, 20 ou 100 sur rekenrek, avec correction."
    },
    "outils/bouliers/rekenrek/presque double.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/presque-doubles-fiches.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "presque-doubles", "generateur", "imprimer"],
      "cardDescription": "Générer des grilles imprimables sur les presque-doubles avec choix des pièges et de l’affichage."
    },
    "outils/bouliers/rekenrek/cache cache barre.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/cache-cache-barre-fiches.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "complements", "schema-barres", "generateur", "imprimer"],
      "cardDescription": "Générer des fiches de compléments sur rekenrek accompagnées de schémas en barres."
    },
    "outils/bouliers/rekenrek/tables_generateur.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "generer",
      "thumbnail": "assets/img/thumbnails/bouliers/tables-generateur.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "tables", "multiplication", "division", "generateur", "imprimer"],
      "cardDescription": "Générer des fiches de tables de multiplication et de division avec affichage rekenrek et correction."
    },
    "outils/bouliers/rekenrek/cache-cache.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/cache-cache.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "complements", "rideau", "entrainement"],
      "cardDescription": "Déterminer combien de billes sont cachées derrière le rideau, puis vérifier la réponse."
    },
    "outils/bouliers/rekenrek/comparateur.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/comparateur.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "comparaison", "rangement", "entrainement"],
      "cardDescription": "Comparer et ranger des quantités représentées sur rekenrek à travers cinq niveaux progressifs."
    },
    "outils/bouliers/rekenrek/mon_boulier.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/mon-boulier.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "numeration", "entrainement"],
      "cardDescription": "S’entraîner seul à compter, lire, écrire les nombres et calculer jusqu’à 100, avec la voix qui lit les consignes."
    },
    "outils/bouliers/rekenrek/mon_boulier_classe.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "manipuler",
      "thumbnail": "assets/img/thumbnails/bouliers/mon-boulier-classe.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "numeration", "imprimer"],
      "cardDescription": "Avec toute la classe, de la GS au CE1 : projeter le nombre du jour ou des questions pour l’ardoise, imprimer des fiches à plastifier, des exercices et des évaluations."
    },
    "outils/bouliers/rekenrek/pousser_des_nombres.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/pousser-des-nombres.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "composer-un-nombre", "numeration", "entrainement"],
      "cardDescription": "Pousser les billes pour construire le nombre demandé, puis valider la représentation."
    },
    "outils/bouliers/rekenrek/lecture_de_nombres.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/lecture-de-nombres.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "lecture-flash", "subitisation", "entrainement"],
      "cardDescription": "Lire une configuration affichée brièvement sur le rekenrek puis saisir le nombre observé."
    },
    "outils/bouliers/soroban/soroban-placement-nombres.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/soroban-placement-nombres.png?v=1",
      "collections": ["soroban"],
      "tags": ["soroban", "placer-un-nombre", "numeration", "entrainement"],
      "cardDescription": "Placer le nombre demandé sur le soroban, vérifier automatiquement et suivre son score."
    },
    "outils/bouliers/soroban/soroban.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "manipuler",
      "thumbnail": "assets/img/thumbnails/bouliers/soroban-interactif.png?v=1",
      "collections": ["soroban"],
      "tags": ["soroban", "numeration", "valeur-position", "manipulation"],
      "cardDescription": "Manipuler librement un soroban, adapter le nombre de colonnes et exporter la représentation."
    },
    "outils/bouliers/rekenrek/tables.html": {
      "primaryNotion": "numeration",
      "primaryGroup": "entrainer",
      "thumbnail": "assets/img/thumbnails/bouliers/tables.png?v=1",
      "collections": ["rekenrek"],
      "tags": ["rekenrek", "tables", "multiplication", "entrainement"],
      "cardDescription": "S’entraîner aux tables de multiplication sur un grand rekenrek avec niveaux et vérification."
    }
  },
  "resourceFamilies": [
    {
      "id": "splat-comment-on-joue",
      "title": "Comment on joue ?",
      "description": "Présenter SPLAT! à la classe : le film, la vidéo ou le diaporama.",
      "cardDescription": "Le film et le diaporama : à voir en ligne ou à télécharger.",
      "thumbnail": "assets/img/thumbnails/splat/comment-on-joue.png?v=2",
      "hideCount": true,
      "group": "classe",
      "rang": 7,
      "labels": {
        "outils/splat_intro.html": "Voir le film en ligne",
        "outils/splat_diaporama.html": "Le diaporama en ligne",
        "outils/splat_comment_on_joue.mp4": "La vidéo (MP4)",
        "outils/splat_comment_on_joue_diaporama.pdf": "Le diaporama (PDF)"
      },
      "lignes": [
        { "titre": "Le film", "voir": "outils/splat_intro.html", "telecharger": "outils/splat_comment_on_joue.mp4" },
        { "titre": "Le diaporama", "voir": "outils/splat_diaporama.html", "telecharger": "outils/splat_comment_on_joue_diaporama.pdf" }
      ],
      "paths": [
        "outils/splat_intro.html",
        "outils/splat_diaporama.html",
        "outils/splat_comment_on_joue.mp4",
        "outils/splat_comment_on_joue_diaporama.pdf"
      ]
    },
    {
      "id": "gerbert-multiplications",
      "title": "Abaque de Gerbert — Multiplications",
      "description": "Trois manières de poser une multiplication sur l’abaque de Gerbert.",
      "cardDescription": "Trois façons de poser une multiplication sur l’abaque : guidée étape par étape, directe, ou directe avec superposition.",
      "thumbnail": "assets/img/thumbnails/bouliers/abaque-gerbert-multiplication-v3.png?v=1",
      "group": "entrainer",
      "rang": 3,
      "labels": {
        "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V1.html": "Guidée, étape par étape",
        "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V2.html": "Directe",
        "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V3.html": "Directe, avec superposition"
      },
      "paths": [
        "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V1.html",
        "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V2.html",
        "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V3.html"
      ]
    },
    {
      "id": "gabarits-proportionnalite-tableaux",
      "title": "Tableaux de proportionnalité",
      "description": "Choisir un tableau avec ou sans affichage du coefficient de proportionnalité.",
      "cardDescription": "Deux versions à imprimer selon que le coefficient de proportionnalité doit apparaître ou non.",
      "thumbnail": "assets/img/thumbnails/proportionnalite/gabarits-tableaux.png?v=1",
      "group": "imprimer",
      "labels": {
        "outils/gabarits_proportionnalite_tableaux.pdf": "Avec coefficient",
        "outils/gabarit_proportionnalite_tableau_sans_coefficient.pdf": "Sans coefficient"
      },
      "paths": [
        "outils/gabarits_proportionnalite_tableaux.pdf",
        "outils/gabarit_proportionnalite_tableau_sans_coefficient.pdf"
      ]
    },
    {
      "id": "cours-tuiles-algebriques",
      "title": "Parcours de calcul littéral avec les tuiles",
      "description": "Choisir la version graphique du parcours.",
      "cardDescription": "Une progression de huit activités et bilans, avec des tuiles vertes et rouges ou blanches et grises.",
      "thumbnail": "assets/img/thumbnails/tuiles-algebriques/livrets.png?v=2",
      "group": "cours",
      "labels": {
        "outils/tuiles_algebriques/livret_litteral_vert_rouge.pdf": "Vert et rouge",
        "outils/tuiles_algebriques/livret_litteral_blanc_gris.pdf": "Blanc et gris"
      },
      "paths": [
        "outils/tuiles_algebriques/livret_litteral_vert_rouge.pdf",
        "outils/tuiles_algebriques/livret_litteral_blanc_gris.pdf"
      ]
    },
    {
      "id": "plateaux-nombres-relatifs",
      "title": "Plateaux de manipulation",
      "description": "Choisir le plateau de nombres relatifs.",
      "cardDescription": "Manipuler les jetons, former des paires zéro, additionner et soustraire.",
      "thumbnail": "assets/img/thumbnails/relatifs/plateaux-relatifs.png?v=1",
      "group": "manipuler",
      "labels": {
        "outils/nombres_relatifs/nombres_relatifs_somme_difference.html": "Version A — addition et soustraction",
        "outils/nombres_relatifs/nombres_relatifs_somme_differenceB.html": "Version B — soustraction",
        "outils/nombres_relatifs/nombres_relatifs_somme_differenceBClaire.html": "Version B claire",
        "outils/nombres_relatifs/nombres_relatifs_somme_differenceC.html": "Version C — expert",
        "outils/nombres_relatifs/nombres_relatifs_somme_differenceD.html": "Version D — expert avec annulation"
      },
      "paths": [
        "outils/nombres_relatifs/nombres_relatifs_somme_difference.html",
        "outils/nombres_relatifs/nombres_relatifs_somme_differenceB.html",
        "outils/nombres_relatifs/nombres_relatifs_somme_differenceBClaire.html",
        "outils/nombres_relatifs/nombres_relatifs_somme_differenceC.html",
        "outils/nombres_relatifs/nombres_relatifs_somme_differenceD.html"
      ]
    },
    {
      "id": "cours-nombres-relatifs",
      "title": "Parcours — nombres relatifs avec des jetons",
      "description": "Choisir la version graphique du parcours.",
      "cardDescription": "Une progression sur l’addition et la soustraction proposée avec plusieurs styles de jetons.",
      "thumbnail": "assets/img/thumbnails/relatifs/cours-relatifs.png?v=1",
      "group": "cours",
      "labels": {
        "outils/nombres_relatifs/nombres_relatifs_couleur_mathsgo.pdf": "Couleurs maths&go",
        "outils/nombres_relatifs/nombres_relatifs_vert_rouge_ecriture_blanche.pdf": "Rouge et vert",
        "outils/nombres_relatifs/nombres_relatifs_gris_blanc.pdf": "Gris et blanc",
        "outils/nombres_relatifs/nombres_relatifs_vert_rouge_contour_noir.pdf": "Contour noir"
      },
      "paths": [
        "outils/nombres_relatifs/nombres_relatifs_couleur_mathsgo.pdf",
        "outils/nombres_relatifs/nombres_relatifs_vert_rouge_ecriture_blanche.pdf",
        "outils/nombres_relatifs/nombres_relatifs_gris_blanc.pdf",
        "outils/nombres_relatifs/nombres_relatifs_vert_rouge_contour_noir.pdf"
      ]
    },
    {
      "id": "detective-des-grandeurs",
      "title": "Détective des grandeurs",
      "description": "Choisir une série de problèmes additifs ou multiplicatifs.",
      "cardDescription": "Des enquêtes progressives pour identifier les grandeurs et modéliser les relations.",
      "thumbnail": "assets/img/thumbnails/schemas-barres/detective-grandeurs.png?v=1",
      "group": "activites",
      "labels": {
        "outils/detective_des_grandeurs_additive__1.pdf": "Situations additives — série 1",
        "outils/detective_des_grandeurs_additive__2.pdf": "Situations additives — série 2",
        "outils/detective_des_grandeurs_multiplicative__1.pdf": "Situations multiplicatives"
      },
      "paths": [
        "outils/detective_des_grandeurs_additive__1.pdf",
        "outils/detective_des_grandeurs_additive__2.pdf",
        "outils/detective_des_grandeurs_multiplicative__1.pdf"
      ]
    },
    {
      "id": "gabarits-schemas-barres",
      "title": "Gabarits de schémas en barres",
      "description": "Choisir le gabarit à imprimer selon la structure du problème.",
      "cardDescription": "Des supports guidés pour les enquêtes additives, multiplicatives et les partages équitables.",
      "thumbnail": "assets/img/thumbnails/schemas-barres/gabarits-enquetes.png?v=1",
      "group": "imprimer",
      "labels": {
        "outils/gabarits_enquetes_additive.pdf": "Enquêtes additives",
        "outils/gabarits_enquetes_multiplicative.pdf": "Enquêtes multiplicatives",
        "outils/gabarits_partage_equitable_2_3_4_5.pdf": "Partages équitables en 2, 3, 4 ou 5"
      },
      "paths": [
        "outils/gabarits_enquetes_additive.pdf",
        "outils/gabarits_enquetes_multiplicative.pdf",
        "outils/gabarits_partage_equitable_2_3_4_5.pdf"
      ]
    }
  ],
  "domains": [
    {
      "id": "nombres-calculs",
      "title": "Nombres et calculs",
      "short": "Comprendre les nombres, calculer et raisonner.",
      "color": "#0b67b2",
      "soft": "#eaf5ff"
    },
    {
      "id": "proportionnalite-mesures",
      "title": "Proportionnalité, fonctions et grandeurs",
      "short": "Comparer, mesurer, représenter des dépendances et modéliser.",
      "color": "#d86b16",
      "soft": "#fff2e7"
    },
    {
      "id": "algebre",
      "title": "Calcul littéral et algèbre",
      "short": "Représenter l’inconnu, généraliser et résoudre.",
      "color": "#7b42b4",
      "soft": "#f5edff"
    },
    {
      "id": "geometrie",
      "title": "Espace et géométrie",
      "short": "Construire, manipuler et démontrer.",
      "color": "#087f78",
      "soft": "#e8f8f5"
    },
    {
      "id": "donnees",
      "title": "Données, statistiques et probabilités",
      "short": "Organiser, représenter et interpréter des données.",
      "color": "#be3e68",
      "soft": "#fff0f5"
    },
    {
      "id": "informatique",
      "title": "Pensée informatique",
      "short": "Décomposer, programmer et raisonner avec des algorithmes.",
      "color": "#4f5fb3",
      "soft": "#eef0ff"
    },
    {
      "id": "jeux-recherches",
      "title": "Jeux, recherches et explorations",
      "short": "Chercher, conjecturer et élaborer une stratégie.",
      "color": "#2f6d3f",
      "soft": "#edf8ef"
    },
    {
      "id": "cps",
      "title": "Vie de classe",
      "short": "Accueillir les élèves, accompagner le groupe et développer les compétences psychosociales.",
      "color": "#b84f7b",
      "soft": "#fff0f6"
    }
  ],
  "notions": [
    {
      "id": "numeration",
      "title": "Numération",
      "domain": "nombres-calculs"
    },
    {
      "id": "divisibilite",
      "title": "Nombres entiers et divisibilité",
      "domain": "nombres-calculs"
    },
    {
      "id": "calculs-poses",
      "title": "Calculs posés",
      "domain": "nombres-calculs"
    },
    {
      "id": "relatifs",
      "title": "Nombres relatifs",
      "domain": "nombres-calculs"
    },
    {
      "id": "fractions",
      "title": "Fractions et nombres rationnels",
      "domain": "nombres-calculs"
    },
    {
      "id": "puissances",
      "title": "Puissances",
      "domain": "nombres-calculs"
    },
    {
      "id": "racines-carrees",
      "title": "Racines carrées",
      "domain": "nombres-calculs"
    },
    {
      "id": "calcul-mental",
      "title": "Calcul mental",
      "domain": "nombres-calculs"
    },
    {
      "id": "proportionnalite",
      "title": "Proportionnalité et ratios",
      "domain": "proportionnalite-mesures"
    },
    {
      "id": "pourcentages",
      "title": "Pourcentages",
      "domain": "proportionnalite-mesures"
    },
    {
      "id": "fonctions",
      "title": "Fonctions",
      "domain": "proportionnalite-mesures"
    },
    {
      "id": "conversions",
      "title": "Conversions",
      "domain": "proportionnalite-mesures"
    },
    {
      "id": "aires-perimetres",
      "title": "Aires et périmètres",
      "domain": "proportionnalite-mesures"
    },
    {
      "id": "volumes",
      "title": "Volumes",
      "domain": "proportionnalite-mesures"
    },
    {
      "id": "temps-durees",
      "title": "Temps et durées",
      "domain": "proportionnalite-mesures"
    },
    {
      "id": "calcul-litteral",
      "title": "Expressions littérales et tuiles",
      "domain": "algebre"
    },
    {
      "id": "equations",
      "title": "Équations et représentations",
      "domain": "algebre"
    },
    {
      "id": "schemas-barres",
      "title": "Schémas en barres",
      "domain": "algebre"
    },
    {
      "id": "patterns",
      "title": "Patterns et généralisation",
      "domain": "algebre"
    },
    {
      "id": "construction-geometrique",
      "title": "Construire et manipuler",
      "domain": "geometrie"
    },
    {
      "id": "angles",
      "title": "Angles",
      "domain": "geometrie"
    },
    {
      "id": "triangles",
      "title": "Triangles",
      "domain": "geometrie"
    },
    {
      "id": "triangles-proprietes",
      "title": "Propriétés des triangles",
      "domain": "geometrie",
      "parent": "triangles"
    },
    {
      "id": "pythagore",
      "title": "Pythagore",
      "domain": "geometrie",
      "parent": "triangles"
    },
    {
      "id": "thales",
      "title": "Thalès",
      "domain": "geometrie",
      "parent": "triangles"
    },
    {
      "id": "reperage",
      "title": "Repérage",
      "domain": "geometrie"
    },
    {
      "id": "mesures-geometriques",
      "title": "Aires et périmètres",
      "domain": "geometrie"
    },
    {
      "id": "espace-constructions",
      "title": "Espace, solides et patrons",
      "domain": "geometrie"
    },
    {
      "id": "transformations",
      "title": "Transformations",
      "domain": "geometrie"
    },
    {
      "id": "parallelogrammes",
      "title": "Parallélogrammes",
      "domain": "geometrie"
    },
    {
      "id": "statistiques",
      "title": "Statistiques",
      "domain": "donnees"
    },
    {
      "id": "probabilites",
      "title": "Probabilités",
      "domain": "donnees"
    },
    {
      "id": "pensee-informatique",
      "title": "Pensée informatique",
      "domain": "informatique"
    },
    {
      "id": "strategie",
      "title": "Jeux de stratégie",
      "domain": "jeux-recherches"
    },
    {
      "id": "explorations",
      "title": "Explorations mathématiques",
      "domain": "jeux-recherches"
    },
    {
      "id": "jeux-courts",
      "title": "Jeux courts",
      "domain": "jeux-recherches"
    },
    {
      "id": "rentree-cohesion",
      "title": "Rentrée et cohésion",
      "domain": "cps"
    },
    {
      "id": "competences-psychosociales",
      "title": "Compétences psychosociales",
      "domain": "cps"
    },
    {
      "id": "bilans-cps",
      "title": "Bilans et connaissance de soi",
      "domain": "cps"
    }
  ],
  "resources": [
    {
      "id": "outils-papiers-imprimer-index-html",
      "title": "Papiers à imprimer",
      "description": "Choisissez votre papier à imprimer : petits carreaux de 5 mm, millimétré, pointé, isométrique, repères, Seyès et lignes. 15 modèles A4 en PDF.",
      "path": "outils/papiers-imprimer/index.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "construction-geometrique"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "papier",
        "feuille",
        "petits carreaux",
        "5 mm",
        "5x5",
        "quadrillage",
        "millimétré",
        "Seyès",
        "pointé",
        "isométrique",
        "triangulaire",
        "repère",
        "lignes",
        "portées",
        "musique",
        "PDF",
        "A4"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "inconnues-en-barres",
      "title": "Inconnues en barres",
      "description": "Résolvez pas à pas des problèmes à deux quantités inconnues avec des schémas en barres (modèle de Singapour) : remplacer, retirer, partager, puis vérifier.",
      "path": "outils/inconnues-en-barres/index.html",
      "domains": ["algebre"],
      "notions": ["schemas-barres"],
      "uses": ["projeter"],
      "types": ["generateur"],
      "filters": ["generateur-exercices"],
      "keywords": ["inconnue", "deux inconnues", "substitution", "remplacer", "schémas en barres", "modèle en barres", "méthode de Singapour", "préalgèbre", "cycle 3", "cycle 4"],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "reference-gerbert-video-origine",
      "title": "L’abaque de Gerbert — origine, histoire, utilisation",
      "description": "Vidéo de présentation : d’où vient l’abaque de Gerbert, à quoi il servait et comment on s’en sert aujourd’hui.",
      "path": "https://www.youtube.com/watch?v=_ubBAAgLiok",
      "domains": ["nombres-calculs"],
      "notions": ["numeration"],
      "uses": ["projeter"],
      "types": [],
      "filters": [],
      "keywords": ["abaque", "gerbert", "histoire", "vidéo", "numération"],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "reference-abaque-busser",
      "title": "L’abaque de Gerbert, par Alain Busser",
      "description": "Article de l’IREMI de La Réunion sur l’abaque à jetons et son usage en classe.",
      "path": "https://iremi.univ-reunion.fr/?p=617",
      "domains": ["nombres-calculs"],
      "notions": ["numeration"],
      "uses": ["projeter"],
      "types": [],
      "filters": [],
      "keywords": ["abaque", "jetons", "irem", "réunion", "busser"],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "reference-abaque-daval-tournes",
      "title": "De l’abaque à jetons au calcul posé, par Nathalie Daval et Dominique Tournès",
      "description": "Chapitre de l’IREM retraçant le passage de l’abaque à jetons aux techniques de calcul posé.",
      "path": "https://www.univ-irem.fr/chapitre-2-de-l-abaque-a-jetons-au-calcul-pose",
      "domains": ["nombres-calculs"],
      "notions": ["numeration"],
      "uses": ["projeter"],
      "types": [],
      "filters": [],
      "keywords": ["abaque", "jetons", "calcul posé", "irem", "histoire"],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-abaque-de-gerbert-abaque-gerbert-addition-html",
      "title": "Abaque de Gerbert – Additions",
      "description": "S’entraîner aux additions sur l’abaque de Gerbert avec échanges, validation et nouveau calcul.",
      "path": "outils/bouliers/abaque_de_gerbert/abaque_gerbert_addition.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "plateau",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-abaque-de-gerbert-abaque-gerbert-multiplication-v1-html",
      "title": "Abaque de Gerbert – Multiplication guidée",
      "description": "Poser une multiplication sur l’abaque de Gerbert, étape par étape, avec un guidage complet.",
      "path": "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V1.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "plateau",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-abaque-de-gerbert-abaque-gerbert-multiplication-v2-html",
      "title": "Abaque de Gerbert – Multiplication directe",
      "description": "Poser une multiplication sur l’abaque de Gerbert par la méthode directe.",
      "path": "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V2.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "plateau",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-abaque-de-gerbert-abaque-gerbert-multiplication-v3-html",
      "title": "Abaque de Gerbert – Multiplication avec superposition",
      "description": "Poser une multiplication sur l’abaque de Gerbert par la méthode directe, avec superposition des produits partiels.",
      "path": "outils/bouliers/abaque_de_gerbert/abaque_gerbert_multiplication_V3.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "plateau",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-abaque-de-gerbert-abaque-gerbert-soustraction-html",
      "title": "Abaque de Gerbert – Soustractions",
      "description": "S’entraîner aux soustractions sur l’abaque de Gerbert avec échanges et vérification.",
      "path": "outils/bouliers/abaque_de_gerbert/abaque_gerbert_soustraction.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "plateau",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-abaque-de-gerbert-abaque-gerbert-html",
      "title": "Abaque de Gerbert avec zéro",
      "description": "Poser et déplacer les apices pour représenter des nombres et effectuer des échanges sur l’abaque.",
      "path": "outils/bouliers/abaque_de_gerbert/abaque_gerbert.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-aire-perimetre-plateau-html",
      "title": "Aire et périmètre",
      "description": "Un plateau quadrillé pour construire des figures et comparer leur aire et leur périmètre.",
      "path": "outils/plateaux_manipulation/aire_perimetre_plateau.html",
      "domains": [
        "proportionnalite-mesures",
        "geometrie"
      ],
      "notions": [
        "aires-perimetres",
        "mesures-geometriques"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-ajouter9-ajouter8-html",
      "title": "Ajouter 8 ou 9",
      "description": "S’entraîner à ajouter 8 ou 9 en s’appuyant sur le passage par la dizaine.",
      "path": "outils/bouliers/rekenrek/ajouter9_ajouter8.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-angles-anglebarre-html",
      "title": "AngleBarre",
      "description": "Résolvez pas à pas des problèmes sur la somme des angles d’un triangle quelconque, rectangle, isocèle ou équilatéral.",
      "path": "outils/angles/anglebarre.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "triangles-proprietes"
      ],
      "uses": [
        "projeter",
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-conversions-conversions-unites-aires-html",
      "title": "Unités d’aire",
      "description": "Visualisez la relation entre les unités d’aire en décomposant un carré unité.",
      "path": "outils/conversions/conversions_unites_aires.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "conversions"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-conversions-conversions-unites-volumes-html",
      "title": "Unités de volume en 3D",
      "description": "Explorez en 3D les relations entre millimètre cube, centimètre cube et unités supérieures.",
      "path": "outils/conversions/conversions_unites_volumes.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "conversions",
        "volumes"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-automatismes-automatismes-mathsgo-html",
      "title": "Automatismes",
      "description": "Générez des diaporamas d’automatismes mathématiques variés, avec aides visuelles et corrections, pour le collège et la préparation au DNB.",
      "path": "auto/",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "dnb",
        "cycle 4",
        "diaporama"
      ],
      "kind": "tool",
      "status": "hidden",
      "featured": false,
      "recent": false
    },
    {
      "id": "auto-index-html",
      "title": "Automatismes Cycle 4 – DNB",
      "description": "Outil d’automatismes de mathématiques pour le cycle 4 et le DNB : entraînez vos élèves en vidéoprojection ou sur téléphone, avec aides et corrections.",
      "path": "auto/index.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "dnb",
        "cycle 4",
        "diaporama"
      ],
      "kind": "tool",
      "status": "published",
      "featured": true,
      "recent": false
    },
    {
      "id": "outils-angles-bandes-magnetiques-html",
      "title": "Bandes magnétiques",
      "description": "Construisez et manipulez des angles avec des bandes magnétiques virtuelles, un rapporteur, une équerre et des outils de dessin.",
      "path": "outils/angles/bandes_magnetiques.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "construction-geometrique"
      ],
      "uses": [
        "projeter",
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-rekenrek-fd-html",
      "title": "Rekenrek — fractions et centièmes",
      "description": "Représenter des centièmes et passer entre écriture décimale, fractionnaire et monétaire sur un rekenrek.",
      "path": "outils/bouliers/rekenrek/rekenrek_FD.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration",
        "fractions"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-boulier-montessori-boulier-cycle3-petit-additions-soustractions-html",
      "title": "Boulier Montessori — opérations",
      "description": "Effectuer des additions et des soustractions sur le boulier Montessori, puis vérifier le résultat.",
      "path": "outils/bouliers/boulier_montessori/boulier-cycle3-petit-additions-soustractions.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "plateau",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-boulier-montessori-boulier-cycle3-petit-placer-nombres-html",
      "title": "Boulier Montessori – Placer le nombre",
      "description": "Composer le nombre demandé sur le boulier Montessori et vérifier chaque réponse.",
      "path": "outils/bouliers/boulier_montessori/boulier-cycle3-petit-placer-nombres.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "plateau",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-boulier-montessori-boulier-cycle3-petit-html",
      "title": "Boulier Montessori",
      "description": "Manipuler librement un boulier Montessori et relier les boules à l’écriture du nombre.",
      "path": "outils/bouliers/boulier_montessori/boulier-cycle3-petit.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-boulier-montessori-transition-rekenrek-montessori-html",
      "title": "Du Rekenrek au boulier Montessori",
      "description": "Faire le lien entre le Rekenrek et le boulier Montessori en faisant varier les couleurs et l’organisation du boulier jusqu’à 100 billes.",
      "path": "outils/bouliers/boulier_montessori/transition_rekenrek-montessori.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-rekenrek-html",
      "title": "Rekenrek interactif",
      "description": "Manipuler librement les billes du rekenrek, masquer une partie et annoter la situation projetée.",
      "path": "outils/bouliers/rekenrek/rekenrek.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-box-barre-final-html",
      "title": "BOX LOGIC — L'INTÉGRALE",
      "description": "Générer et imprimer des séries de « boîtes » : combien de billes sont cachées ? Un entraînement au raisonnement en parties et tout.",
      "path": "outils/box_barre_final.html",
      "domains": ["algebre", "nombres-calculs"],
      "notions": [
        "schemas-barres"
      ],
      "uses": ["projeter", "imprimer"],
      "types": [],
      "filters": [],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-box-pasbarre-final-html",
      "title": "BOX LOGIC — L'INTÉGRALE",
      "description": "Une ressource maths&go pour travailler schémas en barres et problèmes.",
      "path": "outils/box_pasbarre_final.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "projeter"
      ],
      "types": [],
      "filters": [],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "tool",
      "status": "hidden",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-tuiles-algebriques-tuiles-algebriques-html",
      "title": "Tuiles algébriques — expressions",
      "description": "Tapez ou composez une expression avec les tuiles x², x et 1, puis réduisez-la, développez-la ou factorisez-la.",
      "path": "outils/tuiles_algebriques/tuiles_algebriques.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "tuiles algébriques"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-tuiles-algebriques-tuiles-algebriques-mode-equation-html",
      "title": "Tuiles algébriques — équations",
      "description": "Posez puis résolvez une équation du premier degré en manipulant les deux membres.",
      "path": "outils/tuiles_algebriques/tuiles_algebriques_mode_equation.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "tuiles algébriques"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-club-maths-jeu-du-chaos-html",
      "title": "Jeu du chaos",
      "description": "Une exploration aléatoire qui fait apparaître le triangle de Sierpiński et propose un prolongement avec Scratch.",
      "path": "outils/club_maths/jeu_du_chaos.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "strategie",
        "explorations"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "plateau",
        "imprimable"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-club-maths-tables-modulaires-html",
      "title": "Tables modulaires",
      "description": "Une exploration visuelle des courbes créées par les tables de multiplication sur un cercle.",
      "path": "outils/club_maths/tables_modulaires.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "strategie",
        "explorations"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-detective-des-grandeurs-additive-1-pdf",
      "title": "Détective des grandeurs — situations additives 1",
      "description": "Une première série d’enquêtes additives pour identifier les grandeurs et leurs relations.",
      "path": "outils/detective_des_grandeurs_additive__1.pdf",
      "domains": ["algebre", "nombres-calculs"],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-detective-des-grandeurs-additive-2-pdf",
      "title": "Détective des grandeurs — situations additives 2",
      "description": "Neuf pages d’enquêtes additives progressives, de la combinaison à la comparaison.",
      "path": "outils/detective_des_grandeurs_additive__2.pdf",
      "domains": ["algebre", "nombres-calculs"],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-detective-des-grandeurs-multiplicative-1-pdf",
      "title": "Détective des grandeurs — situations multiplicatives",
      "description": "Trois pages d’enquêtes multiplicatives sur les groupes égaux, les comparaisons et les partages.",
      "path": "outils/detective_des_grandeurs_multiplicative__1.pdf",
      "domains": ["algebre", "nombres-calculs"],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-engrenages-engrenages-plateau-html",
      "title": "Engrenages",
      "description": "Manipulez des roues dentées pour étudier les rapports de vitesses, les sens de rotation et les positions relatives.",
      "path": "outils/engrenages/engrenages_plateau.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "proportionnalite"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "engrenages"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-engrenages-plateau-html",
      "title": "Engrenages",
      "description": "Une ressource maths&go pour travailler proportionnalité et ratios.",
      "path": "outils/plateaux_manipulation/engrenages_plateau.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "proportionnalite"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "engrenages"
      ],
      "kind": "tool",
      "status": "review",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-enlever9-enlever8-html",
      "title": "Enlever 8 ou 9",
      "description": "S’entraîner à enlever 8 ou 9 avec trois niveaux, une aide rekenrek et un score.",
      "path": "outils/bouliers/rekenrek/enlever9_enlever8.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-equabarre-html",
      "title": "ÉquaBarre",
      "description": "Représentez une équation par deux schémas en barres et transformez les deux membres pas à pas.",
      "path": "outils/equabarre.html",
      "domains": ["algebre", "nombres-calculs"],
      "notions": [
        "equations",
        "schemas-barres"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-equascribe-html",
      "title": "ÉquaScribe",
      "description": "Résolvez l’équation elle-même avec les gestes de Splat, en écrivant vous-même tous les nombres — le plateau reste en aide.",
      "path": "outils/equascribe.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "equations",
        "calcul-litteral"
      ],
      "uses": [
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "splat",
        "inconnue",
        "équation",
        "rédaction",
        "sevrage"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-equasplat-html",
      "title": "ÉquaSplat",
      "description": "Construisez une équation avec des taches et des jetons puis agissez de la même façon sur les deux membres.",
      "path": "outils/equasplat.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations",
        "schemas-barres"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "splat",
        "inconnue",
        "relation",
        "calcul littéral"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-feuille-coupee-puissance-html",
      "title": "Puissances par découpage",
      "description": "Découper une feuille virtuellement pour observer le doublement du nombre de morceaux et de l’épaisseur.",
      "path": "outils/plateaux_manipulation/feuille_coupee_puissance.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "puissances"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-force-5-html",
      "title": "Force 5 — additions",
      "description": "S’entraîner aux additions en utilisant la structure du 5 sur le rekenrek.",
      "path": "outils/bouliers/rekenrek/force_5.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-force-5-soustraction-html",
      "title": "Force 5 — soustractions",
      "description": "S’entraîner aux soustractions avec une aide rekenrek révélable et trois niveaux.",
      "path": "outils/bouliers/rekenrek/force_5_soustraction.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fractions-fractions-produit-manipulation-html",
      "title": "Produit de fractions",
      "description": "Visualiser le produit de deux fractions en superposant des partages horizontaux et verticaux.",
      "path": "outils/fractions/fractions_produit_manipulation.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "fractions"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "fraction",
        "partage"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fractions-multiples-problemes-pdf",
      "title": "Fractions et multiples — problèmes",
      "description": "Résoudre et inventer des problèmes de fractions d’une quantité à partir de schémas en barres.",
      "path": "outils/fractions_multiples_problemes.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "fractions",
        "divisibilite"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "fraction",
        "partage"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-gabarit-reperes-plan-pdf",
      "title": "Gabarit — repères du plan",
      "description": "Six repères A4 à plastifier : origine centrée, décalée ou en bas à gauche pour les coordonnées positives, avec ou sans quadrillage de 5 mm.",
      "path": "outils/gabarit_reperes_plan.pdf",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "reperage"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "gabarit",
        "repère du plan",
        "coordonnées",
        "coordonnées positives",
        "quadrillage",
        "origine",
        "axes",
        "plastifiable"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-chat-index-html",
      "title": "Chat, c’est toi le chat !",
      "description": "Le jeu de repérage spatial « Chat, c’est toi le chat ! » sous toutes ses formes : jouer en ligne, projeter des défis en classe, ou imprimer le guide et les cartes pour jouer avec des cerceaux.",
      "path": "outils/chat/index.html",
      "domains": [
        "geometrie",
        "jeux-recherches"
      ],
      "notions": [
        "reperage",
        "strategie"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer"
      ],
      "types": [
        "exerciseur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "cycle 1",
        "cycle 2",
        "cycle 3",
        "cycle 4",
        "maternelle",
        "école élémentaire",
        "collège",
        "grande section",
        "CP",
        "repérage spatial",
        "positionnement dans l’espace",
        "communication",
        "coopération",
        "devant",
        "derrière",
        "gauche",
        "droite",
        "chat",
        "cerceaux",
        "jeu coopératif",
        "jeu en ligne",
        "familles",
        "projection",
        "jeu collectif",
        "cartes à imprimer",
        "guide pédagogique",
        "solutions",
        "48 séries",
        "4 niveaux"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-angles-gabarits-angles-html",
      "title": "Gabarits d’angles",
      "description": "Manipulez, superposez et comparez des gabarits d’angles avec un rapporteur, une équerre, une règle et des outils de dessin.",
      "path": "outils/angles/gabarits_angles.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "angles"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-angles-fiche-angles-triangles-pdf",
      "title": "Fiche — angles dans les triangles",
      "description": "Une fiche progressive à imprimer pour calculer, vérifier et raisonner avec la somme des angles d’un triangle.",
      "path": "outils/angles/fiche_angles_triangles.pdf",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "angles",
        "triangles",
        "triangles-proprietes"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "somme des angles",
        "triangle rectangle",
        "triangle isocèle"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-angles-gabarit-somme-angles-triangle-pdf",
      "title": "Gabarit — somme des angles d’un triangle",
      "description": "Un gabarit plastifiable pour calculer un angle inconnu avec un schéma en barres et rédiger proprement, avec un exemple entièrement rédigé au verso.",
      "path": "outils/angles/gabarit_somme_angles_triangle.pdf",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "angles",
        "triangles",
        "triangles-proprietes"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "gabarit",
        "gabarits",
        "plastifier",
        "plastifiable",
        "somme des angles",
        "angles d’un triangle",
        "180°",
        "angle inconnu",
        "schéma en barres",
        "AngleBarre",
        "rédaction"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-angles-gabarits-angles-generateur-html",
      "title": "Générateur de gabarits d’angles",
      "description": "Créez gratuitement des gabarits d’angles personnalisés à imprimer : mesures, arcs, couleurs et plusieurs formats par page.",
      "path": "outils/angles/gabarits_angles_generateur.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "angles"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-gabarits-enquetes-additive-pdf",
      "title": "Gabarits d’enquêtes additives",
      "description": "Deux pages de gabarits guidés pour représenter et résoudre les enquêtes additives.",
      "path": "outils/gabarits_enquetes_additive.pdf",
      "domains": ["algebre", "nombres-calculs"],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-gabarits-enquetes-multiplicative-pdf",
      "title": "Gabarits d’enquêtes multiplicatives",
      "description": "Sept pages de gabarits pour représenter les structures multiplicatives et vérifier les calculs.",
      "path": "outils/gabarits_enquetes_multiplicative.pdf",
      "domains": ["algebre", "nombres-calculs"],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fractions-gabarits-fractions-pdf",
      "title": "Gabarits de fractions",
      "description": "Imprimer des bandes de fractions colorées et une version à compléter.",
      "path": "outils/fractions/gabarits_fractions.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "fractions"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "fraction",
        "partage"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fractions-gabarit-un-nombre-trois-ecritures-pdf",
      "title": "Gabarit — un nombre, trois écritures",
      "description": "Trois pages A4 paysage à plastifier : un rectangle de 0 à 1 à partager, puis trois droites alignées pour écrire un même nombre en fraction, en écriture décimale et en pourcentage (de 0 à 3 en dixièmes, de 0 à 1 en centièmes, puis de 0 à 1 en huitièmes).",
      "path": "outils/fractions/gabarit_un_nombre_trois_ecritures.pdf",
      "domains": [
        "nombres-calculs",
        "proportionnalite-mesures"
      ],
      "notions": [
        "fractions",
        "pourcentages"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "gabarit",
        "plastifiable",
        "fraction",
        "fractions",
        "nombres décimaux",
        "écriture décimale",
        "pourcentage",
        "pourcentages",
        "droite graduée",
        "écritures équivalentes"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-fractions-un-nombre-trois-ecritures-html",
      "title": "Un nombre, trois écritures — au tableau",
      "description": "Trois droites alignées, fractions, écriture décimale et pourcentages, de 0 à 1, 2, 3, 4 ou 5. On coupe la barre de 0 à 1 et chaque coupure descend en graduation sur les trois droites, on coupe chaque part en deux, on reporte la part 1/n, on fait apparaître les écritures d'une graduation. Les réglages choisissent le partage et les droites affichées ; Imprimer donne la feuille A4 paysage à plastifier.",
      "path": "outils/fractions/un_nombre_trois_ecritures.html",
      "domains": [
        "nombres-calculs",
        "proportionnalite-mesures"
      ],
      "notions": [
        "fractions",
        "pourcentages"
      ],
      "uses": [
        "projeter",
        "manipuler",
        "imprimer"
      ],
      "types": [
        "plateau",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "droite graduée",
        "graduations",
        "partage de l'unité",
        "fraction",
        "fractions",
        "huitièmes",
        "tiers",
        "quarts",
        "fractions égales",
        "nombres décimaux",
        "écriture décimale",
        "pourcentage",
        "pourcentages",
        "écritures équivalentes",
        "gabarit"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-gabarits-partage-equitable-2-3-4-5-pdf",
      "title": "Gabarits de partage équitable",
      "description": "Des gabarits à imprimer pour partager équitablement une quantité en deux, trois, quatre ou cinq parts.",
      "path": "outils/gabarits_partage_equitable_2_3_4_5.pdf",
      "domains": ["algebre", "nombres-calculs"],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-gabarits-pourcentages-pdf",
      "title": "Gabarits de pourcentages",
      "description": "Des schémas en barres à compléter ou déjà partagés en demis, quarts, cinquièmes, dixièmes et centièmes.",
      "path": "outils/gabarits_pourcentages.pdf",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "pourcentages"
      ],
      "uses": [
        "imprimer",
        "projeter"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-engrenages-engrenages-exerciseur-html",
      "title": "Générateur d’exercices — engrenages",
      "description": "Générez des questions illustrées sur les engrenages, avec réponse et correction détaillée.",
      "path": "outils/engrenages/engrenages_exerciseur.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "proportionnalite"
      ],
      "uses": [
        "projeter",
        "imprimer",
        "entrainer"
      ],
      "types": [
        "generateur"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "engrenages"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fabrication-materiel-cartes-premiers-1-100-html",
      "title": "Générateur de cartes de nombres",
      "description": "Créer des cartes recto verso avec décomposition, critères et listes de diviseurs.",
      "path": "outils/fabrication_materiel/cartes_premiers_1_100.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "divisibilite",
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "diviseurs",
        "décomposition",
        "nombres premiers",
        "cartes"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-generateur-rekenrek-cartes-html",
      "title": "Générateur de cartes Rekenrek",
      "description": "Créer des cartes rekenrek recto verso en choisissant la plage de nombres, les couleurs et le calibrage.",
      "path": "outils/bouliers/rekenrek/generateur_rekenrek_cartes.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-conversions-defi-conversions-html",
      "title": "Défi conversions",
      "description": "Apprendre à convertir des mesures, étoile par étoile : longueurs, masses, contenances, durées, aires, volumes et problèmes, du CE1 à la 3e.",
      "path": "outils/conversions/defi_conversions.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "conversions"
      ],
      "uses": [
        "entrainer",
        "projeter"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "conversions",
        "unités de mesure",
        "étoiles et ceintures",
        "par cœur"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-conversions-conversions-exerciseur-html",
      "title": "Générateur de conversions",
      "description": "Générez des questions de conversion et d’ordre de grandeur avec aides visuelles et correction.",
      "path": "outils/conversions/conversions_exerciseur.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "conversions"
      ],
      "uses": [
        "projeter",
        "imprimer",
        "entrainer"
      ],
      "types": [
        "generateur"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fractions-multiples-exerciseur-html",
      "title": "Générateur de fractions et multiples",
      "description": "Composer un diaporama ou une fiche sur les parts, les multiples et les fractions d’une quantité.",
      "path": "outils/fractions_multiples_exerciseur.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "fractions",
        "divisibilite"
      ],
      "uses": [
        "projeter",
        "imprimer",
        "entrainer"
      ],
      "types": [
        "generateur"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "fraction",
        "partage"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-conversions-conversions-materiel-html",
      "title": "Générateur de glisse-unité à imprimer",
      "description": "Créez un glisse-unité personnalisé à imprimer et à assembler pour la classe.",
      "path": "outils/conversions/conversions_materiel.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "conversions"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-pourcentages-exerciceur-html",
      "title": "Générateur de pourcentages",
      "description": "Générez un diaporama ou une fiche sur les parts, les pourcentages, le tout et les évolutions.",
      "path": "outils/pourcentages_exerciceur.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "pourcentages"
      ],
      "uses": [
        "entrainer",
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-sheet-generator-schema-partie-tout-html",
      "title": "Ancien menu des schémas en barres",
      "description": "Ancien index conservé pour assurer la continuité des liens.",
      "path": "outils/sheet_generator_schema_partie_tout.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "tool",
      "status": "hidden",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fractions-disque-maker-html",
      "title": "Générateur de disques de fractions",
      "description": "Créer des disques fractionnaires personnalisés prêts à imprimer et à découper.",
      "path": "outils/fractions/disque_maker.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "fractions"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "fraction",
        "partage"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fractions-bandes-maker-v2-html",
      "title": "Générateur de bandes de fractions",
      "description": "Créer des bandes fractionnaires recto verso avec les dénominateurs et couleurs choisis.",
      "path": "outils/fractions/bandes_maker_v2.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "fractions"
      ],
      "uses": [
        "imprimer",
        "projeter"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "fraction",
        "partage"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-lecture-0-100-generateur2-html",
      "title": "Générateur Rekenrek — dizaines et unités",
      "description": "Créer des fiches ou flashcards reliant dizaines, unités, écritures chiffrées et mots-nombres.",
      "path": "outils/bouliers/rekenrek/lecture_0_100_generateur2.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-lecture-0-100-generateur-html",
      "title": "Générateur Rekenrek — lecture de 0 à 100",
      "description": "Créer des fiches de lecture de nombres sur rekenrek, avec correction ou cartes recto verso.",
      "path": "outils/bouliers/rekenrek/lecture_0_100_generateur.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-voisins-generateur-compact-html",
      "title": "Générateur Rekenrek — nombres voisins",
      "description": "Composer des fiches sur le nombre précédent, le suivant et les voisins dans une plage choisie.",
      "path": "outils/bouliers/rekenrek/voisins_generateur_compact.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-conversions-conversions-materiel-virtuel-html",
      "title": "Glisse-unité virtuel",
      "description": "Déplacez l’unité de mesure et les chiffres dans un tableau de conversion interactif.",
      "path": "outils/conversions/conversions_materiel_virtuel.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "conversions"
      ],
      "uses": [
        "projeter",
        "manipuler",
        "imprimer"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-glisse-entiers-flex-html",
      "title": "Glisse-entiers",
      "description": "Un tableau de numération pour faire glisser les chiffres et comprendre la valeur de position dans les entiers.",
      "path": "outils/plateaux_manipulation/glisse_entiers_flex.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "nombres entiers"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-addition-posee-addition-posee-html",
      "title": "Addition posée pas à pas",
      "description": "Une addition d’entiers ou de décimaux expliquée colonne par colonne, avec les retenues rendues visibles.",
      "path": "outils/addition-posee/addition-posee.html",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["manipuler", "projeter"],
      "types": ["exerciseur"],
      "filters": [],
      "keywords": ["addition posée", "addition décimale", "retenue", "somme", "termes", "pas à pas"],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-addition-posee-addition-posee-interactive-html",
      "title": "À toi de poser l’addition",
      "description": "Une addition d’entiers ou de décimaux à poser en option puis à compléter colonne par colonne, avec des erreurs localisées et des indices progressifs.",
      "path": "outils/addition-posee/addition-posee-interactive.html",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["entrainer"],
      "types": ["exerciseur"],
      "filters": [],
      "keywords": ["addition posée", "addition décimale", "entraînement", "retenue", "somme", "aide"],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-addition-posee-gabarit-pdf",
      "title": "Gabarit — addition posée (ancienne adresse)",
      "description": "Ancienne adresse conservée pour ouvrir le gabarit décimal sans casser les liens déjà partagés.",
      "path": "outils/addition-posee/gabarit-addition-posee.pdf",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["imprimer", "entrainer"],
      "types": ["imprimable"],
      "filters": ["materiel-imprimer"],
      "keywords": ["addition posée", "addition décimale", "gabarit", "plastifier", "retenue", "virgule"],
      "kind": "document",
      "status": "hidden",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-addition-posee-gabarit-entiere-pdf",
      "title": "Gabarit — addition d’entiers",
      "description": "Une grande grille A4 paysage sans virgule, avec de larges cases pour poser une addition d’entiers.",
      "path": "outils/addition-posee/gabarit-addition-entiere.pdf",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["imprimer", "entrainer"],
      "types": ["imprimable"],
      "filters": ["materiel-imprimer"],
      "keywords": ["addition posée", "addition entière", "nombres entiers", "gabarit", "plastifier", "retenue"],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-addition-posee-gabarit-decimale-pdf",
      "title": "Gabarit — addition de décimaux",
      "description": "Une grande grille A4 paysage avec une colonne dédiée pour aligner les virgules des nombres décimaux.",
      "path": "outils/addition-posee/gabarit-addition-decimale.pdf",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["imprimer", "entrainer"],
      "types": ["imprimable"],
      "filters": ["materiel-imprimer"],
      "keywords": ["addition posée", "addition décimale", "nombres décimaux", "gabarit", "plastifier", "retenue", "virgule"],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-soustraction-posee-soustraction-posee-html",
      "title": "Soustraction posée pas à pas",
      "description": "Une soustraction d’entiers ou de décimaux expliquée colonne après colonne, avec les échanges rendus visibles.",
      "path": "outils/soustraction-posee/soustraction-posee.html",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["manipuler", "projeter"],
      "types": ["exerciseur"],
      "filters": [],
      "keywords": ["soustraction", "soustraction posée", "différence", "échange", "emprunt", "nombres entiers", "nombres décimaux", "pas à pas"],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-soustraction-posee-gabarit-entiere-pdf",
      "title": "Gabarit — soustraction d’entiers",
      "description": "Une grande grille A4 paysage sans virgule, avec un espace dédié aux échanges.",
      "path": "outils/soustraction-posee/gabarit-soustraction-entiere.pdf",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["imprimer", "entrainer"],
      "types": ["imprimable"],
      "filters": ["materiel-imprimer"],
      "keywords": ["soustraction", "soustraction posée", "différence", "échange", "emprunt", "nombres entiers", "gabarit", "plastifier"],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-soustraction-posee-gabarit-decimale-pdf",
      "title": "Gabarit — soustraction de décimaux",
      "description": "Une grille A4 paysage dédiée aux nombres décimaux, avec une colonne grisée pour aligner les virgules.",
      "path": "outils/soustraction-posee/gabarit-soustraction-decimale.pdf",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["imprimer", "entrainer"],
      "types": ["imprimable"],
      "filters": ["materiel-imprimer"],
      "keywords": ["soustraction", "soustraction posée", "différence", "échange", "emprunt", "nombres décimaux", "gabarit", "plastifier", "virgule"],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-multiplication-posee-multiplication-posee-html",
      "title": "Multiplication posée pas à pas",
      "description": "Une multiplication d’entiers ou de décimaux expliquée chiffre par chiffre, avec les retenues, décalages et produits partiels visibles.",
      "path": "outils/multiplication-posee/multiplication-posee.html",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["manipuler", "projeter"],
      "types": ["exerciseur"],
      "filters": [],
      "keywords": ["multiplication posée", "multiplication décimale", "retenue", "produit partiel", "décalage", "pas à pas"],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-division-posee-division-posee-html",
      "title": "Division posée pas à pas",
      "description": "Une division euclidienne ou décimale guidée étape par étape, avec la table du diviseur toujours visible.",
      "path": "outils/division-posee/division-posee.html",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["manipuler", "projeter"],
      "types": ["exerciseur"],
      "filters": [],
      "keywords": ["division posée", "division euclidienne", "division décimale", "quotient", "reste", "pas à pas"],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-division-posee-division-posee-interactive-html",
      "title": "À toi de poser la division",
      "description": "Une division euclidienne à compléter par blocs, avec validation, indices progressifs et table du diviseur facultative.",
      "path": "outils/division-posee/division-posee-interactive.html",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["entrainer"],
      "types": ["exerciseur"],
      "filters": [],
      "keywords": ["division posée", "division euclidienne", "entraînement", "quotient", "reste", "aide", "table"],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-division-posee-gabarit-euclidienne-pdf",
      "title": "Gabarit — division euclidienne",
      "description": "Une fiche A4 épurée à glisser sous pochette pour anticiper, poser et vérifier une division euclidienne.",
      "path": "outils/division-posee/gabarit-division-euclidienne.pdf",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["imprimer", "entrainer"],
      "types": ["imprimable"],
      "filters": ["materiel-imprimer"],
      "keywords": ["division euclidienne", "gabarit", "potence", "plastifier", "reste"],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-division-posee-gabarit-decimale-pdf",
      "title": "Gabarit — division décimale",
      "description": "Une fiche A4 séparée pour anticiper, poser et vérifier une division avec un quotient décimal.",
      "path": "outils/division-posee/gabarit-division-decimale.pdf",
      "domains": ["nombres-calculs"],
      "notions": ["calculs-poses"],
      "uses": ["imprimer", "entrainer"],
      "types": ["imprimable"],
      "filters": ["materiel-imprimer"],
      "keywords": ["division décimale", "gabarit", "potence", "plastifier", "quotient"],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-plateaux-manipulation-glisse-nombres-decimaux-html",
      "title": "Glisse-nombres décimaux",
      "description": "Un tableau interactif pour déplacer les chiffres entre unités, dixièmes et centièmes.",
      "path": "outils/plateaux_manipulation/glisse_nombres_decimaux.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "nombres entiers"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fabrication-materiel-grille-de-nombres-html",
      "title": "Grille de nombres à imprimer",
      "description": "Composer une grille numérique personnalisée, de 1 à 100 ou sur une plage choisie.",
      "path": "outils/fabrication_materiel/grille_de_nombres.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "divisibilite",
        "numeration"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "grille numérique",
        "crible",
        "nombres entiers"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-nombres-relatifs-nombres-relatifs-couleur-mathsgo-pdf",
      "title": "Livret de nombres relatifs — couleurs maths&go",
      "description": "Suivre une progression sur l’addition et la soustraction des nombres relatifs avec des jetons aux couleurs maths&go.",
      "path": "outils/nombres_relatifs/nombres_relatifs_couleur_mathsgo.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "relatifs"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-nombres-relatifs-nombres-relatifs-vert-rouge-ecriture-blanche-pdf",
      "title": "Livret de nombres relatifs — écriture blanche",
      "description": "Suivre une progression sur l’addition et la soustraction des nombres relatifs avec des jetons rouges et verts à écriture blanche.",
      "path": "outils/nombres_relatifs/nombres_relatifs_vert_rouge_ecriture_blanche.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "relatifs"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-nombres-relatifs-nombres-relatifs-gris-blanc-pdf",
      "title": "Livret de nombres relatifs — gris et blanc",
      "description": "Suivre une progression sur l’addition et la soustraction des nombres relatifs avec des jetons gris et blancs.",
      "path": "outils/nombres_relatifs/nombres_relatifs_gris_blanc.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "relatifs"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-nombres-relatifs-nombres-relatifs-vert-rouge-contour-noir-pdf",
      "title": "Livret de nombres relatifs — vert et rouge",
      "description": "Suivre une progression sur l’addition et la soustraction des nombres relatifs avec des jetons rouges et verts à contour noir.",
      "path": "outils/nombres_relatifs/nombres_relatifs_vert_rouge_contour_noir.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "relatifs"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-club-maths-jeu-de-nim-html",
      "title": "Jeu de Nim — le bâton rouge",
      "description": "Un jeu de retrait pour chercher, formuler et tester une stratégie gagnante.",
      "path": "outils/club_maths/jeu_de_nim.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "strategie"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-club-maths-soley-html",
      "title": "Solèy — partage les rayons du soleil",
      "description": "Un jeu de réflexion en 105 niveaux pour partager, additionner, multiplier et comparer des fractions dans neuf mondes inspirés de La Réunion.",
      "path": "outils/club_maths/soley.html",
      "domains": [
        "jeux-recherches",
        "nombres-calculs"
      ],
      "notions": [
        "strategie",
        "fractions"
      ],
      "uses": [
        "manipuler",
        "entrainer"
      ],
      "types": [
        "plateau",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "fractions",
        "jeu de réflexion",
        "partage",
        "quotient",
        "fractions équivalentes",
        "addition de fractions",
        "multiplication de fractions",
        "comparaison de fractions",
        "nombres décimaux",
        "pourcentages",
        "labyrinthes",
        "tunnels",
        "pièces scellées",
        "La Réunion",
        "cycle 3",
        "cycle 4",
        "6e",
        "5e",
        "4e",
        "3e"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-plateaux-manipulation-ratio-html",
      "title": "Labo des proportions",
      "description": "Composez des mélanges à deux, trois ou quatre couleurs et comparez ratios, fractions et pourcentages.",
      "path": "outils/plateaux_manipulation/ratio.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "proportionnalite"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-boss-final-html",
      "title": "Le Challenge Calcul",
      "description": "Un défi chronométré de vingt calculs, avec aide rekenrek, minuteur et score.",
      "path": "outils/bouliers/rekenrek/boss_final.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-le-grand-pari-html",
      "title": "Le Grand Pari — sommes de dés",
      "description": "Un jeu de probabilités pour parier sur une somme et observer sa fréquence avec deux ou trois dés.",
      "path": "outils/plateaux_manipulation/le_grand_pari.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "explorations"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-grignoteur-html",
      "title": "Le Grignoteur",
      "description": "Répondre à une série de calculs, suivre son score et révéler le rekenrek en cas de besoin.",
      "path": "outils/bouliers/rekenrek/grignoteur.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-pont-dizaine-html",
      "title": "Le Pont de la Dizaine",
      "description": "S’entraîner aux calculs qui franchissent la dizaine avec vérification et aide visuelle.",
      "path": "outils/bouliers/rekenrek/pont_dizaine.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-tuiles-algebriques-livret-litteral-blanc-gris-pdf",
      "title": "Livret de calcul littéral — blanc et gris",
      "description": "Un livret d’activités de calcul littéral avec des tuiles en blanc et gris.",
      "path": "outils/tuiles_algebriques/livret_litteral_blanc_gris.pdf",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "tuiles algébriques"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-tuiles-algebriques-livret-litteral-vert-rouge-pdf",
      "title": "Livret de calcul littéral — vert et rouge",
      "description": "Un livret d’activités de calcul littéral avec des tuiles vertes et rouges.",
      "path": "outils/tuiles_algebriques/livret_litteral_vert_rouge.pdf",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "tuiles algébriques"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-automatismes-cm-livret-a5-html",
      "title": "Livret d’automatismes A5",
      "description": "Un générateur de livret A5 en six blocs, personnalisable avec des automatismes issus de tous les domaines.",
      "path": "outils/automatismes/CM_Livret_A5.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "dnb",
        "cycle 4",
        "diaporama"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-maitre-du-temps-html",
      "title": "Disques de temps",
      "description": "Des disques recto verso pour manipuler les équivalences entre heures, minutes et secondes.",
      "path": "outils/plateaux_manipulation/maitre_du_temps.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "temps-durees"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fabrication-materiel-numeration-decimale-maker-html",
      "title": "Matériel de numération décimale",
      "description": "Un générateur de planches personnalisables d’unités, dixièmes et centièmes à imprimer.",
      "path": "outils/fabrication_materiel/numeration_decimale_maker.html",
      "domains": [
        "nombres-calculs",
        "proportionnalite-mesures"
      ],
      "notions": [
        "numeration",
        "proportionnalite"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "nombres décimaux"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fabrication-materiel-maths-barre-html",
      "title": "MathsBars — générateur de schémas en barres",
      "description": "Une ressource maths&go pour travailler schémas en barres et problèmes.",
      "path": "outils/fabrication_materiel/maths_barre.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "projeter"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "tool",
      "status": "hidden",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-espace-pave-droit-html",
      "title": "Le pav\u00e9 droit dans l\u2019espace",
      "description": "Faire tourner un pav\u00e9 droit, comparer le dessin en perspective et l\u2019objet r\u00e9el, surligner un triangle et le rabattre en vraie forme, puis r\u00e9cup\u00e9rer la figure en SVG ou en PNG pour une fiche.",
      "path": "outils/espace/pave_droit.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "espace-constructions",
        "pythagore"
      ],
      "uses": [
        "projeter",
        "manipuler",
        "imprimer"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "pav\u00e9 droit",
        "perspective cavali\u00e8re",
        "vue de dessus",
        "ar\u00eates cach\u00e9es",
        "triangle rectangle dans un solide",
        "grande diagonale",
        "Pythagore dans l\u2019espace",
        "rabattement",
        "sch\u00e9ma de pav\u00e9 droit pour une fiche",
        "export SVG"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-volumes-volume-pave-html",
      "title": "Le volume du pavé droit et du cube",
      "description": "Remplir un pavé droit ou un cube avec des cubes unités : une rangée, une couche, puis toutes les couches, pour comprendre la formule V = L × ℓ × h et faire tourner le solide.",
      "path": "outils/volumes/volume_pave.html",
      "domains": [
        "proportionnalite-mesures",
        "geometrie"
      ],
      "notions": [
        "volumes",
        "espace-constructions"
      ],
      "uses": [
        "projeter",
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "volume du pavé droit",
        "volume du cube",
        "cube unité",
        "centimètre cube",
        "couches",
        "longueur × largeur × hauteur",
        "côté au cube",
        "aire de la base × hauteur"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-volumes-pyramides-cube-html",
      "title": "Trois pyramides, un cube",
      "description": "Déplacer et tourner trois pyramides identiques qui s’aimantent pour reformer un cube : le volume d’une pyramide est le tiers de celui du cube.",
      "path": "outils/volumes/pyramides_cube.html",
      "domains": [
        "proportionnalite-mesures",
        "geometrie"
      ],
      "notions": [
        "volumes",
        "espace-constructions"
      ],
      "uses": [
        "projeter",
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "volume de la pyramide",
        "tiers du cube",
        "aire de la base × hauteur ÷ 3",
        "pyramide",
        "puzzle 3D"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-plateaux-manipulation-moulin-pythagore-html",
      "title": "Moulin de Pythagore",
      "description": "Déplacez les pièces de puzzles pour visualiser l’égalité des aires du théorème de Pythagore.",
      "path": "outils/plateaux_manipulation/moulin_pythagore.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "pythagore"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-moulin-pythagore-fiches-html",
      "title": "Moulin de Pythagore — les fiches à imprimer",
      "description": "Les quatorze découpages du Moulin de Pythagore en fiches A4 prêtes à photocopier : les deux moulins à découper, le bilan, une application chiffrée, des moulins vides et des mini-moulins.",
      "path": "outils/plateaux_manipulation/moulin_pythagore_fiches.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "pythagore"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "puzzle de Pythagore",
        "Périgal",
        "Bhaskara",
        "Liu Hui",
        "tangram",
        "découpage",
        "fiche à photocopier",
        "carré de l’hypoténuse"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-multiples-et-fractions-d-une-quantite-pdf",
      "title": "Gabarit — fractions et multiples d’une quantité",
      "description": "Un gabarit plastifiable à compléter pour représenter la moitié, le quart, le tiers, le double, le triple et d’autres rapports simples.",
      "path": "outils/multiples_et_fractions_d_une_quantite.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "fractions",
        "divisibilite"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "fraction",
        "partage",
        "gabarit",
        "plastifiable",
        "moitié",
        "quart",
        "tiers",
        "double",
        "triple"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fractions-mur-fractions-html",
      "title": "Mur de fractions",
      "description": "Construire un mur de fractions pour comparer les parts et repérer des équivalences.",
      "path": "outils/fractions/mur_fractions.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "fractions"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "fraction",
        "partage"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-mur-diviseurs-html",
      "title": "Mur des diviseurs",
      "description": "Visualiser tous les diviseurs d’un nombre sous forme de lignes de parts égales.",
      "path": "outils/plateaux_manipulation/mur_diviseurs.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "divisibilite"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "diviseurs",
        "multiplication",
        "mur"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-mur-diviseurs-pgcd-html",
      "title": "Mur des diviseurs et PGCD",
      "description": "Comparer deux murs de diviseurs pour repérer les diviseurs communs et le PGCD.",
      "path": "outils/plateaux_manipulation/mur_diviseurs_pgcd.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "divisibilite"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "diviseurs communs",
        "pgcd",
        "mur"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-numeration-decimale-html",
      "title": "Plateau de numération décimale",
      "description": "Un plateau pour couper, fusionner et relier unités, dixièmes, centièmes, fractions et écritures décimales.",
      "path": "outils/plateaux_manipulation/numeration_decimale.html",
      "domains": [
        "nombres-calculs",
        "proportionnalite-mesures"
      ],
      "notions": [
        "numeration",
        "proportionnalite"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "nombres décimaux"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-gabarit-droites-graduees-pdf",
      "title": "Gabarit — droites graduées",
      "description": "Deux pages A4 paysage à plastifier, sans zéro ni valeurs imposés : une droite vierge, des graduations de 1 cm et 5 mm, puis une droite millimétrique.",
      "path": "outils/gabarit_droites_graduees.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "relatifs",
        "fractions",
        "numeration"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "gabarit",
        "droite graduée",
        "graduations",
        "nombres relatifs",
        "fractions",
        "nombres décimaux",
        "plastifiable"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-nombres-relatifs-nombres-relatifs-somme-difference-html",
      "title": "Nombres relatifs — sommes et différences",
      "description": "Modéliser additions et soustractions de nombres relatifs avec des jetons positifs, négatifs et des paires nulles.",
      "path": "outils/nombres_relatifs/nombres_relatifs_somme_difference.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "relatifs"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-nombres-relatifs-nombres-relatifs-somme-differenced-html",
      "title": "Nombres relatifs — soustraction experte",
      "description": "Manipuler les nombres relatifs avec rangement, simplification animée et retour en arrière.",
      "path": "outils/nombres_relatifs/nombres_relatifs_somme_differenceD.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "relatifs"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-nombres-relatifs-nombres-relatifs-somme-differenceb-html",
      "title": "Nombres relatifs — soustraction avec des jetons",
      "description": "Transformer une soustraction de nombres relatifs en manipulant des jetons et des paires nulles.",
      "path": "outils/nombres_relatifs/nombres_relatifs_somme_differenceB.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "relatifs"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-nombres-relatifs-nombres-relatifs-somme-differencebclaire-html",
      "title": "Nombres relatifs — sommes et différences en couleurs claires",
      "description": "Manipuler additions et soustractions de relatifs dans une interface claire adaptée à la projection.",
      "path": "outils/nombres_relatifs/nombres_relatifs_somme_differenceBClaire.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "relatifs"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-nombres-relatifs-nombres-relatifs-somme-differencec-html",
      "title": "Nombres relatifs — soustraction, niveau expert",
      "description": "Passer de la soustraction à l’addition de l’opposé puis simplifier les paires de jetons.",
      "path": "outils/nombres_relatifs/nombres_relatifs_somme_differenceC.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "relatifs"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-moyennes-html",
      "title": "Moyenne — égaliser les piles",
      "description": "Une manipulation de blocs entiers ou décimaux pour construire la moyenne par répartition.",
      "path": "outils/plateaux_manipulation/moyennes.html",
      "domains": [
        "donnees"
      ],
      "notions": [
        "statistiques"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-pgcd-sachets-html",
      "title": "Partages en sachets et PGCD",
      "description": "Chercher le plus grand nombre de paquets identiques en manipulant deux quantités.",
      "path": "outils/plateaux_manipulation/pgcd_sachets.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "divisibilite"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "partage",
        "paquets",
        "diviseurs communs",
        "pgcd"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-cours-criteres-divisibilite-pdf",
      "title": "Cours critères de divisibilité",
      "description": "Une page de cours explicite à coller dans le cahier : ce que veut dire « divisible » (reste égal à 0), critères pour 2, 5 et 10 avec le chiffre des unités, critères pour 3 et 9 avec la somme des chiffres, pièges à éviter.",
      "path": "outils/cours_criteres_divisibilite.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "divisibilite"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "critères de divisibilité",
        "divisible",
        "chiffre des unités",
        "somme des chiffres",
        "cours"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-gabarit-criteres-divisibilite-pdf",
      "title": "Gabarit critères de divisibilité",
      "description": "Un gabarit à imprimer et plastifier pour tester un nombre : chiffre des unités pour 2, 5 et 10, somme des chiffres pour 3 et 9, avec un exemple rédigé au verso.",
      "path": "outils/gabarit_criteres_divisibilite.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "divisibilite"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "critères de divisibilité",
        "divisible par 2",
        "somme des chiffres",
        "gabarit"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-patterns-html",
      "title": "Labo des régularités — Patterns",
      "description": "Observer, prolonger, expliquer et généraliser des motifs au collège.",
      "path": "outils/labo-des-regularites.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "patterns"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur"
      ],
      "filters": [],
      "keywords": [],
      "thumbnail": "assets/img/thumbnails/patterns-card.svg?v=2",
      "cardDescription": "Observer de beaux motifs, prévoir une étape puis généraliser en reliant chaque terme d’une expression au dessin.",
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-fractions-bandes-fractions-html",
      "title": "Bandes de fractions",
      "description": "Manipuler des bandes fractionnaires et composer des égalités de longueurs.",
      "path": "outils/fractions/bandes_fractions.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "fractions"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "fraction",
        "partage"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fractions-disques-fractions-html",
      "title": "Disques de fractions",
      "description": "Assembler et comparer des secteurs de disques pour représenter des fractions.",
      "path": "outils/fractions/disques_fractions.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "fractions"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "fraction",
        "partage"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-gabarit-pourcentages-double-ligne-graduee-pdf",
      "title": "Pourcentages — double ligne graduée",
      "description": "Des doubles lignes graduées à imprimer pour relier pourcentages, grandeurs et unités.",
      "path": "outils/gabarit_pourcentages_double_ligne_graduee.pdf",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "pourcentages"
      ],
      "uses": [
        "imprimer",
        "projeter"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-problemes-barres-html",
      "title": "Problèmes en barres",
      "description": "Générez et résolvez pas à pas des problèmes avec schéma en barres, équation et fiche imprimable.",
      "path": "outils/problemes_barres.html",
      "domains": ["algebre", "nombres-calculs"],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-problemes-barres-m974-html",
      "title": "Problèmes en barres — M974",
      "description": "Une ressource maths&go pour travailler schémas en barres et problèmes.",
      "path": "outils/problemes_barres_M974.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "schemas-barres"
      ],
      "uses": [
        "projeter"
      ],
      "types": [
        "generateur"
      ],
      "filters": [],
      "keywords": [
        "problèmes",
        "modélisation"
      ],
      "kind": "tool",
      "status": "review",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-puzzle-brousseau-html",
      "title": "Puzzle de Brousseau",
      "description": "Agrandissez ou réduisez les six pièces du puzzle de Brousseau pour étudier la proportionnalité et la conservation des angles.",
      "path": "outils/plateaux_manipulation/puzzle_brousseau.html",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "proportionnalite"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-pythabarre-html",
      "title": "PythaBarre",
      "description": "Déroulez le théorème pas à pas avec le calcul, le schéma en barres et le moulin de Pythagore.",
      "path": "outils/pythabarre.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "pythagore",
        "schemas-barres"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-pythabarre-recto-verso-pdf",
      "title": "Gabarit Pythagore",
      "description": "Un gabarit à imprimer pour calculer une longueur avec les carrés colorés, le schéma en barres et une rédaction pas à pas.",
      "path": "outils/pythabarre_recto_verso.pdf",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "pythagore",
        "schemas-barres"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "triangle rectangle",
        "hypoténuse",
        "moulin de Pythagore",
        "gabarit Pythagore"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-gabarit-reciproque-pythagore-pdf",
      "title": "Gabarit réciproque et contraposée de Pythagore",
      "description": "Un gabarit à imprimer pour identifier le plus grand côté, effectuer les deux calculs séparément, les comparer et conclure correctement.",
      "path": "outils/gabarit_reciproque_pythagore.pdf",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "pythagore"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "triangle rectangle",
        "plus grand côté",
        "réciproque de Pythagore",
        "contraposée de Pythagore",
        "gabarit"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-angles-generateur-rapporteurs-calque-html",
      "title": "Rapporteurs à imprimer sur calque",
      "description": "Créez gratuitement une feuille A4 de rapporteurs sans nombres, gradués ou numérotés, à imprimer sur papier calque. Plusieurs formats par page.",
      "path": "outils/angles/generateur-rapporteurs-calque.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "angles"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-pourcentages-recherche-pdf",
      "title": "Pourcentages — missions et enquêtes",
      "description": "Quatre pages de missions et d’enquêtes progressives sur les pourcentages : schémas en barres, problèmes, promotions, taux de réduction et prix initial.",
      "path": "outils/pourcentages_recherche.pdf",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "pourcentages"
      ],
      "uses": [
        "imprimer",
        "projeter"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [],
      "keywords": [],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-cubes-construction-html",
      "title": "SCÈNE3D — assemblages de cubes",
      "description": "Un accès à SCÈNE3D, outil de Mathix et de l’IREM Paris-Nord pour manipuler des assemblages de cubes.",
      "path": "outils/plateaux_manipulation/cubes_construction.html",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "espace-constructions"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-jeu-des-doubles-html",
      "title": "Rekenrek — entraînement aux doubles",
      "description": "S’entraîner aux doubles par plages et niveaux avec une vérification immédiate.",
      "path": "outils/bouliers/rekenrek/jeu_des_doubles.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-suivant-precedent-html",
      "title": "Rekenrek - Le Voisin (Suivant/Précédent)",
      "description": "Trouver le nombre précédent ou suivant, puis vérifier la réponse avec l’appui du rekenrek.",
      "path": "outils/bouliers/rekenrek/suivant_precedent.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-presque-doubles-html",
      "title": "Rekenrek — entraînement aux presque-doubles",
      "description": "S’entraîner aux presque-doubles en mode visuel, libre ou mental avec aide révélable.",
      "path": "outils/bouliers/rekenrek/presque_doubles.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-double-niv1-html",
      "title": "Générateur Rekenrek — doubles, niveau 1",
      "description": "Générer des grilles imprimables sur les doubles de niveau 1 avec pièges et correction.",
      "path": "outils/bouliers/rekenrek/double_niv1.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-double-niv2-html",
      "title": "Générateur Rekenrek — doubles, niveau 2",
      "description": "Générer des grilles imprimables sur les doubles de niveau 2, avec ou sans correction.",
      "path": "outils/bouliers/rekenrek/double_niv2.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-rekenrek-sheet-generator-2-difference-html",
      "title": "REKENREK — Générateur de fiches",
      "description": "Une ressource maths&go pour travailler numération.",
      "path": "outils/bouliers/rekenrek/rekenrek_sheet_generator_2_difference.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer",
        "entrainer"
      ],
      "types": [
        "exerciseur",
        "generateur",
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "review",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-rekenrek-sheet-generator-somme-html",
      "title": "Générateur Rekenrek — fiches",
      "description": "Composer une fiche à imprimer : doubles, presque doubles, grands doubles ou tables, avec ou sans correction.",
      "path": "outils/bouliers/rekenrek/rekenrek_sheet_generator_somme.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer",
        "entrainer"
      ],
      "types": [
        "exerciseur",
        "generateur",
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-jeu-rideau-html",
      "title": "Générateur Rekenrek — compléments cachés",
      "description": "Générer des planches de compléments à 10, 20 ou 100 sur rekenrek, avec correction.",
      "path": "outils/bouliers/rekenrek/cache cache.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-presque-double-html",
      "title": "Générateur Rekenrek — presque-doubles",
      "description": "Générer des grilles imprimables sur les presque-doubles avec choix des pièges et de l’affichage.",
      "path": "outils/bouliers/rekenrek/presque double.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-cache-cache-barre-html",
      "title": "Générateur Rekenrek — schémas et compléments",
      "description": "Générer des fiches de compléments sur rekenrek accompagnées de schémas en barres.",
      "path": "outils/bouliers/rekenrek/cache cache barre.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-tables-generateur-html",
      "title": "Générateur Rekenrek — tables de multiplication",
      "description": "Générer des fiches de tables de multiplication et de division avec affichage rekenrek et correction.",
      "path": "outils/bouliers/rekenrek/tables_generateur.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-cache-cache-rideau-millimetre-html",
      "title": "Rekenrek — perles cachées",
      "description": "Déterminer combien de billes sont cachées derrière le rideau, puis vérifier la réponse.",
      "path": "outils/bouliers/rekenrek/cache-cache.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-comparateur-html",
      "title": "Rekenrek — comparer et ranger",
      "description": "Comparer et ranger des quantités représentées sur rekenrek à travers cinq niveaux progressifs.",
      "path": "outils/bouliers/rekenrek/comparateur.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-mon-boulier-html",
      "title": "Mon boulier",
      "description": "S’entraîner seul à compter, lire, écrire les nombres et calculer jusqu’à 100, avec la voix qui lit les consignes.",
      "path": "outils/bouliers/rekenrek/mon_boulier.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "numération",
        "compter",
        "GS",
        "CP"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-mon-boulier-classe-html",
      "title": "Mon boulier en classe",
      "description": "Avec toute la classe, de la GS au CE1 : projeter le nombre du jour ou des questions pour l’ardoise, imprimer des fiches à plastifier, des exercices et des évaluations.",
      "path": "outils/bouliers/rekenrek/mon_boulier_classe.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "plateau",
        "generateur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "nombre du jour",
        "numération",
        "évaluation",
        "GS",
        "CP",
        "CE1"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-pousser-des-nombres-html",
      "title": "Rekenrek — construire un nombre",
      "description": "Pousser les billes pour construire le nombre demandé, puis valider la représentation.",
      "path": "outils/bouliers/rekenrek/pousser_des_nombres.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-lecture-de-nombres-html",
      "title": "Rekenrek — lecture flash",
      "description": "Lire une configuration affichée brièvement sur le rekenrek puis saisir le nombre observé.",
      "path": "outils/bouliers/rekenrek/lecture_de_nombres.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-soroban-soroban-placement-nombres-html",
      "title": "Soroban interactif — Entraînement (vérification auto)",
      "description": "Placer le nombre demandé sur le soroban, vérifier automatiquement et suivre son score.",
      "path": "outils/bouliers/soroban/soroban-placement-nombres.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "plateau",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-soroban-soroban-html",
      "title": "Soroban interactif",
      "description": "Manipuler librement un soroban, adapter le nombre de colonnes et exporter la représentation.",
      "path": "outils/bouliers/soroban/soroban.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "reference-splat-cycle-3-digipad",
      "title": "SPLAT! cycle 3 — une progression possible",
      "description": "Une progression expliquée pas à pas pour développer la pensée algébrique avec SPLAT! au cycle 3.",
      "path": "https://digipad.app/p/1754235/397f3f517445b",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations",
        "schemas-barres"
      ],
      "uses": [
        "projeter"
      ],
      "types": [],
      "filters": [],
      "keywords": [
        "splat",
        "cycle 3",
        "pensée algébrique",
        "progression",
        "inconnue",
        "schéma en barres",
        "digipad"
      ],
      "kind": "document",
      "status": "hidden",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-splat-univers-html",
      "title": "L\u2019univers SPLAT! \u2014 le parcours des \u00e9l\u00e8ves",
      "description": "Six mondes \u00e0 jouer en ligne, du cycle 3 au cycle 4 (relatifs), avec validation en ligne et \u00e9toiles au m\u00e9rite.",
      "path": "outils/splat_univers.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations",
        "schemas-barres"
      ],
      "uses": [
        "manipuler",
        "entrainer"
      ],
      "types": [
        "jeu",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "splat",
        "cycle 3",
        "cycle 4",
        "parcours",
        "pens\u00e9e alg\u00e9brique",
        "sch\u00e9ma en barres"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-splat-html",
      "title": "SPLAT! — relations et inconnues",
      "description": "Générez des cartes où une tache cache une quantité de jetons et faites raisonner sur l’inconnue.",
      "path": "outils/splat.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations",
        "schemas-barres"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "splat",
        "inconnue",
        "relation",
        "calcul littéral"
      ],
      "kind": "tool",
      "status": "published",
      "featured": true,
      "recent": false
    },
    {
      "id": "outils-splat-tache-barre-html",
      "title": "Petit SPLAT! — fiches et schémas en barres",
      "description": "Composez une fiche de Petits Splats avec jetons cachés et schémas en barres à compléter.",
      "path": "outils/splat_tache_barre.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations",
        "schemas-barres"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "splat",
        "inconnue",
        "relation",
        "calcul littéral",
        "problèmes",
        "modélisation"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-splat-equations-html",
      "title": "SPLAT! — équations",
      "description": "Générez des cartes d’équations où les deux côtés contiennent des jetons et des quantités cachées.",
      "path": "outils/splat_equations.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations",
        "schemas-barres"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "splat",
        "inconnue",
        "relation",
        "calcul littéral"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-livrets-splat",
      "title": "Les livrets SPLAT! — les fiches de chaque monde à plier",
      "description": "Les livrets des six mondes SPLAT! et les histoires de SPLAT!, avec leurs PDF à imprimer et leurs corrigés.",
      "path": "outils/livrets_splat.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations",
        "schemas-barres"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "splat",
        "livret",
        "livrets",
        "schéma en barres",
        "équation",
        "paquets de jetons",
        "inconnue",
        "correction",
        "cycle 3",
        "cycle 4",
        "nombres relatifs",
        "QR code",
        "A3",
        "à plier"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-splat-intro-html",
      "title": "Comment on joue à SPLAT! — le film",
      "description": "Le film qui présente SPLAT! : compter les jetons, la tache qui tombe, le schéma en barres, puis vérifier sous la tache. Il s’arrête à chaque question pour laisser chercher la classe.",
      "path": "outils/splat_intro.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations"
      ],
      "uses": [
        "projeter"
      ],
      "types": [],
      "filters": [],
      "keywords": [
        "splat",
        "comment jouer",
        "règle du jeu",
        "film",
        "présenter",
        "introduction"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-splat-diaporama-html",
      "title": "Comment on joue à SPLAT! — le diaporama en ligne",
      "description": "Le diaporama qui présente SPLAT! à la classe, diapo par diapo : on avance au clic ou avec les flèches, pour s’arrêter, laisser chercher et expliquer.",
      "path": "outils/splat_diaporama.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations"
      ],
      "uses": [
        "projeter"
      ],
      "types": [],
      "filters": [],
      "keywords": [
        "splat",
        "comment jouer",
        "diaporama",
        "présenter",
        "introduction"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-splat-comment-on-joue-mp4",
      "title": "Comment on joue à SPLAT! — la vidéo",
      "description": "Le film de présentation de SPLAT! en vidéo MP4, à télécharger pour le passer sans connexion ou le déposer sur l’ENT.",
      "path": "outils/splat_comment_on_joue.mp4",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations"
      ],
      "uses": [
        "projeter"
      ],
      "types": [],
      "filters": [],
      "keywords": [
        "splat",
        "comment jouer",
        "vidéo",
        "mp4",
        "télécharger",
        "introduction"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-splat-comment-on-joue-diaporama-pdf",
      "title": "Comment on joue à SPLAT! — le diaporama",
      "description": "Le diaporama de présentation de SPLAT! en PDF, à projeter diapo par diapo pour s’arrêter, laisser chercher et expliquer.",
      "path": "outils/splat_comment_on_joue_diaporama.pdf",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral",
        "equations"
      ],
      "uses": [
        "projeter"
      ],
      "types": [],
      "filters": [],
      "keywords": [
        "splat",
        "comment jouer",
        "diaporama",
        "pdf",
        "télécharger",
        "introduction"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-plateaux-manipulation-stats-city-html",
      "title": "Stats City",
      "description": "Une ville de données pour manipuler la médiane, la moyenne et l’étendue.",
      "path": "outils/plateaux_manipulation/stats_city.html",
      "domains": [
        "donnees"
      ],
      "notions": [
        "statistiques"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "plateau",
        "exerciseur"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-bouliers-rekenrek-tables-html",
      "title": "Tables de multiplication",
      "description": "S’entraîner aux tables de multiplication sur un grand rekenrek avec niveaux et vérification.",
      "path": "outils/bouliers/rekenrek/tables.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "numeration"
      ],
      "uses": [
        "manipuler",
        "projeter",
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "boulier",
        "rekenrek",
        "soroban",
        "abaque",
        "numération",
        "calcul mental"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-tuiles-algebriques-generateur-exercices-calcul-litteral-html",
      "title": "Générateur d’exercices avec les tuiles",
      "description": "Créez une fiche d’exercices avec les tuiles : écrire, réduire, l’opposé, développer, factoriser, avec son corrigé.",
      "path": "outils/tuiles_algebriques/generateur_exercices_calcul_litteral.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral"
      ],
      "uses": [
        "projeter",
        "imprimer",
        "entrainer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "generateur-exercices"
      ],
      "keywords": [
        "tuiles algébriques"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-tuiles-algebriques-generateur-tuiles-html",
      "title": "Tuiles algébriques à découper",
      "description": "Personnalisez une planche de tuiles algébriques à imprimer et à découper.",
      "path": "outils/tuiles_algebriques/generateur_tuiles.html",
      "domains": [
        "algebre"
      ],
      "notions": [
        "calcul-litteral"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "generateur",
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "tuiles algébriques"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "outils-fiche-thales-direct-a-verifier-pdf",
      "title": "Gabarit Thalès — calculer une longueur",
      "description": "Un gabarit guidé à imprimer et plastifier pour associer les côtés, écrire les rapports et calculer une longueur.",
      "path": "outils/fiche_thales_direct_a_verifier.pdf",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "thales"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "théorème de Thalès",
        "longueur",
        "tableau de proportionnalité",
        "gabarit",
        "plastifiable"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-fiche-reciproque-thales-pdf",
      "title": "Gabarit Thalès — réciproque et contraposée",
      "description": "Un gabarit guidé à imprimer et plastifier pour choisir les rapports, vérifier la disposition et conclure par réciproque ou contraposée.",
      "path": "outils/fiche_reciproque_thales.pdf",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "thales"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "réciproque",
        "contraposée",
        "droites parallèles",
        "rapports",
        "gabarit",
        "plastifiable"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-fiche-thales-criteres-a-verifier-pdf",
      "title": "Gabarit Thalès — tester un parallélisme",
      "description": "Un gabarit guidé à imprimer et plastifier pour calculer et comparer les rapports, puis tester le parallélisme.",
      "path": "outils/fiche_thales_criteres_a_verifier.pdf",
      "domains": [
        "geometrie"
      ],
      "notions": [
        "thales"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "réciproque",
        "contraposée",
        "critère de parallélisme",
        "gabarit",
        "plastifiable"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-gabarits-proportionnalite-tableaux-pdf",
      "title": "Proportionnalité — tableaux",
      "description": "Trois gabarits de tableaux de proportionnalité : coloré, vierge et à colonnes larges.",
      "path": "outils/gabarits_proportionnalite_tableaux.pdf",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "proportionnalite"
      ],
      "uses": [
        "imprimer",
        "projeter"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "tableau de proportionnalité",
        "coefficient"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-gabarit-proportionnalite-double-ligne-graduee-pdf",
      "title": "Proportionnalité — double ligne graduée",
      "description": "Deux modèles de double ligne graduée pour relier visuellement deux grandeurs proportionnelles.",
      "path": "outils/gabarit_proportionnalite_double_ligne_graduee.pdf",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "proportionnalite"
      ],
      "uses": [
        "imprimer",
        "projeter"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "double ligne graduée",
        "grandeurs"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-gabarit-proportionnalite-tableau-sans-coefficient-pdf",
      "title": "Proportionnalité — tableau sans coefficient",
      "description": "Trois tableaux à compléter sans faire apparaître le coefficient de proportionnalité.",
      "path": "outils/gabarit_proportionnalite_tableau_sans_coefficient.pdf",
      "domains": [
        "proportionnalite-mesures"
      ],
      "notions": [
        "proportionnalite"
      ],
      "uses": [
        "imprimer",
        "projeter"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "tableau de proportionnalité",
        "sans coefficient"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-club-maths-yavalath-html",
      "title": "Yavalath",
      "description": "Un jeu d’alignement sur plateau hexagonal où une ligne de quatre gagne mais une ligne de trois fait perdre.",
      "path": "outils/club_maths/yavalath.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "strategie"
      ],
      "uses": [
        "manipuler",
        "projeter"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": false
    },
    {
      "id": "jeux-courts-luciole",
      "title": "La Luciole",
      "description": "Observe puis retrouve les chemins de lumière, dans le bon ordre.",
      "path": "jeux-cadeaux/luciole.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "jeux-courts"
      ],
      "uses": [
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "jeu court",
        "luciole",
        "Mémoire",
        "observation"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "jeux-courts-dodo",
      "title": "Tec-tec bondissant",
      "description": "Traverse La Réunion en sautant, rebondissant et volant. Découverte avec points de reprise ou Défi en une seule vie.",
      "path": "jeux-cadeaux/dodo.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "jeux-courts"
      ],
      "uses": [
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "jeu court",
        "dodo",
        "tec-tec",
        "La Réunion",
        "Adresse",
        "anticipation"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "jeux-courts-galets",
      "title": "La pile de galets",
      "description": "Prépare les appuis, place les galets et résous douze défis d’équilibre dans une rivière réunionnaise.",
      "path": "jeux-cadeaux/galets.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "jeux-courts"
      ],
      "uses": [
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "jeu court",
        "galets",
        "anticipation",
        "équilibre"
      ],
      "kind": "tool",
      "status": "hidden",
      "featured": false,
      "recent": true
    },
    {
      "id": "jeux-courts-touche-la-case",
      "title": "Touche la case qui…",
      "description": "Une règle s’affiche en grand, puis elle disparaît : il faut la garder en tête. Elle tient trois niveaux, puis elle s’inverse.",
      "path": "jeux-cadeaux/touche-la-case.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "jeux-courts"
      ],
      "uses": [
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "jeu court",
        "inhibition",
        "Attention",
        "règle"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-club-maths-carres-gloutons-html",
      "title": "Les Carrés gloutons",
      "description": "Un jeu de stratégie contre l’ordinateur où chaque segment peut fermer un carré ou préparer une chaîne pour l’adversaire.",
      "path": "outils/club_maths/carres_gloutons.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "strategie",
        "jeux-courts"
      ],
      "uses": [
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "jeu des points et carrés",
        "ordinateur",
        "anticipation"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-club-maths-coffres-magiques-html",
      "title": "Coffres magiques — à deux",
      "description": "Un jeu de calcul mental en duo — 20 à 45 secondes par tour selon le niveau, premier à cinq clés — avec aussi un mode solo guidé sur les quatre opérations.",
      "path": "outils/club_maths/coffres_magiques.html",
      "domains": [
        "jeux-recherches"
      ],
      "notions": [
        "strategie"
      ],
      "uses": [
        "manipuler"
      ],
      "types": [
        "plateau"
      ],
      "filters": [],
      "keywords": [
        "calcul mental à deux",
        "quatre opérations",
        "somme différence produit quotient",
        "jeu des clés"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-calcul-mental-coffres-magiques-solo-html",
      "title": "Coffres magiques — solo",
      "description": "Un entraînement guidé de dix coffres sur les quatre opérations, avec la possibilité de passer au duel à deux de 20 à 45 secondes par tour selon le niveau.",
      "path": "outils/calcul_mental/coffres_magiques_solo.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "entrainer"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "quatre opérations",
        "calcul mental solo",
        "dix clés"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-calcul-mental-defi-tables-html",
      "title": "Défi tables",
      "description": "Un parcours table par table pour apprendre, s’entraîner et valider, une grille des 36 calculs qui garde la trace de ce qui est su, et un réglage libre avec produits, nombres manquants et divisions.",
      "path": "outils/calcul_mental/defi_tables.html",
      "seoTitle": "Défi tables : apprendre et réviser les tables de multiplication",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "entrainer",
        "projeter"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "tables de multiplication",
        "facteur manquant",
        "divisions liées",
        "entraînement sans chronomètre",
        "25 questions chronométrées",
        "suivi des tables acquises",
        "révision des calculs mal sus"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-calcul-mental-fiche-tables-multiplication-pdf",
      "title": "Mes tables de multiplication — fiche de révision",
      "description": "Toutes les tables écrites en entier sur une page A4, à relire, à coller dans le cahier ou à emporter à la maison.",
      "path": "outils/calcul_mental/fiche_tables_multiplication.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "tables de multiplication",
        "fiche de révision",
        "table de 2 à 10",
        "à coller dans le cahier"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-calcul-mental-fiche-parcours-tables-pdf",
      "title": "Mon parcours des tables — fiche à remplir",
      "description": "La fiche de suivi vide de Défi tables : la carte des tables et la grille des 36 calculs, à photocopier et à remplir à la main.",
      "path": "outils/calcul_mental/fiche_parcours_tables.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "suivi des tables",
        "fiche à remplir",
        "grille des calculs",
        "tables acquises"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-calcul-mental-cartes-tables-pdf",
      "title": "Cartes des tables de multiplication — recto verso à découper",
      "description": "Onze cartes par table, de 2 à 10, une couleur par table : le calcul devant, la réponse derrière. À imprimer en recto verso sur papier épais (160 g ou plus, sinon la réponse se voit par transparence), bord long, puis à découper et à retourner pour se tester — un PDF par table dans Défi tables, toutes les tables ici.",
      "path": "outils/calcul_mental/cartes_tables.pdf",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "imprimer",
        "entrainer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "cartes des tables",
        "tables de multiplication",
        "cartes recto verso",
        "réactivation",
        "à découper"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-calcul-mental-defi-calcul-modules-html",
      "title": "Défi calcul",
      "description": "Apprendre et s’entraîner au calcul mental, étoile par étoile : additions, tables, fractions, décimaux, nombres relatifs, équations et problèmes, du CP à la première.",
      "path": "outils/calcul_mental/defi_calcul_modules.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "entrainer",
        "projeter"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "additions et soustractions",
        "compléments",
        "doubles et moitiés",
        "étoile par étoile"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-calcul-mental-flash-anzan-html",
      "title": "Anzan + −",
      "description": "Des nombres qui apparaissent un par un, ou écrits en colonne, à additionner de tête : l’entraînement au calcul mental du soroban.",
      "path": "outils/calcul_mental/flash_anzan.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "entrainer",
        "projeter"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "flash anzan",
        "soroban",
        "anzan",
        "additions et soustractions",
        "calcul en colonne"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-calcul-mental-anzan-fois-html",
      "title": "Anzan × ÷",
      "description": "Des multiplications et des divisions à faire de tête, des tables aux grands nombres : l’entraînement au calcul mental du soroban.",
      "path": "outils/calcul_mental/anzan_fois.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "entrainer",
        "projeter"
      ],
      "types": [
        "exerciseur"
      ],
      "filters": [],
      "keywords": [
        "multiplication mentale",
        "division mentale",
        "soroban",
        "anzan",
        "multiplications et divisions",
        "tables de multiplication"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "outils-calcul-mental-epreuves-soroban-html",
      "title": "Épreuves de soroban à imprimer",
      "description": "Des feuilles pour passer un kyu ou s’entraîner, avec le soroban ou de tête : additions, multiplications, divisions et problèmes, avec le corrigé.",
      "path": "outils/calcul_mental/epreuves_soroban.html",
      "domains": [
        "nombres-calculs"
      ],
      "notions": [
        "calcul-mental"
      ],
      "uses": [
        "generer",
        "imprimer"
      ],
      "types": [
        "generateur"
      ],
      "filters": [],
      "keywords": [
        "soroban",
        "épreuve de kyu",
        "examen de soroban",
        "feuille d’exercices",
        "anzan",
        "examen de kyu"
      ],
      "kind": "tool",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "cps-bilan-s1-html",
      "title": "Bilan guidé de fin du premier semestre",
      "description": "Un livret de quatre pages à imprimer sur une feuille A3 recto verso, pour faire le point sur son semestre et choisir la suite.",
      "path": "cps/bilan-s1.html",
      "domains": [
        "cps"
      ],
      "notions": [
        "competences-psychosociales",
        "bilans-cps"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [],
      "keywords": [
        "compétences psychosociales",
        "bilan élève",
        "connaissance de soi",
        "engagement"
      ],
      "kind": "document",
      "status": "published",
      "featured": true,
      "recent": true
    },
    {
      "id": "cps-bingos-rentree-html",
      "title": "Bingos de rentrée pour le collège",
      "description": "Trois bingos de rentrée prêts à imprimer pour les niveaux 5e, 4e et 3e afin de faire connaissance, créer du lien et mobiliser l'écoute et la prise de parole.",
      "path": "cps/bingos-rentree.html",
      "domains": [
        "cps"
      ],
      "notions": [
        "rentree-cohesion"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "rentrée",
        "cohésion",
        "faire connaissance",
        "CPS",
        "communication",
        "écoute",
        "collège",
        "cinquième",
        "quatrième",
        "troisième"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "cps-portrait-chinois-html",
      "title": "Défi du Portrait chinois",
      "description": "Une fiche recto-verso prête à imprimer pour apprendre à se connaître et à mieux connaître les autres, avec son retour réflexif et son échelle de ressenti.",
      "path": "cps/portrait-chinois.html",
      "domains": [
        "cps"
      ],
      "notions": [
        "rentree-cohesion"
      ],
      "uses": [
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "portrait chinois",
        "cohésion",
        "connaissance de soi",
        "CPS",
        "émotions",
        "besoins",
        "forces de caractère",
        "vie de classe",
        "collège"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "cps-module-attention-html",
      "title": "Module Attention",
      "description": "Deux séances de neurosciences pour comprendre ce qu’est l’attention, ce qui la fait perdre et comment la garder : diaporamas à projeter, fiches à coller et feuilles de route pour la co-animation.",
      "path": "cps/module-attention.html",
      "domains": [
        "cps"
      ],
      "notions": [
        "competences-psychosociales"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "attention",
        "concentration",
        "distracteurs",
        "neurosciences",
        "apprendre à apprendre",
        "gorille",
        "ATOLE",
        "Lachaux",
        "CPS",
        "vie de classe",
        "diaporama",
        "collège"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "cps-quiz-decouverte-html",
      "title": "Quiz découverte CPS & dopamine",
      "description": "Diaporama de 6 questions pour faire un état des lieux en début d'année (avec fiche réponse imprimable).",
      "path": "cps/quiz-decouverte.html",
      "domains": [
        "cps"
      ],
      "notions": [
        "competences-psychosociales"
      ],
      "uses": [
        "projeter",
        "imprimer"
      ],
      "types": [
        "imprimable"
      ],
      "filters": [
        "materiel-imprimer"
      ],
      "keywords": [
        "compétences psychosociales",
        "CPS",
        "dopamine",
        "quiz",
        "rentrée",
        "état des lieux",
        "diaporama",
        "collège"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    },
    {
      "id": "cps-bilan-quiz-decouverte-html",
      "title": "Bilan du quiz découverte",
      "description": "Diaporama des réponses de la classe, question par question, et introduction du projet Dopamine.",
      "path": "cps/bilan-quiz-decouverte.html",
      "domains": [
        "cps"
      ],
      "notions": [
        "competences-psychosociales"
      ],
      "uses": [
        "projeter"
      ],
      "types": [],
      "filters": [],
      "keywords": [
        "compétences psychosociales",
        "CPS",
        "dopamine",
        "bilan",
        "réponses de la classe",
        "diaporama",
        "rentrée",
        "collège"
      ],
      "kind": "document",
      "status": "published",
      "featured": false,
      "recent": true
    }
  ]
};
