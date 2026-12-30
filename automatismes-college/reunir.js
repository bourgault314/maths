// Automatismes du collège — les étoiles réunies (audit du 29/12/2026).
// Chargé après les scènes : les types gardent leurs aides, ils changent seulement d'étoile.
// Un ancien identifiant mène à l'étoile qui l'a reçu.
(function (root) {
  "use strict"; const A = root.AUTO;
  // [étoile gardée, types dans l'ordre (étoile/type), à retenir, nouveau nom s'il change]
  // Quand « à retenir » manque, les phrases des étoiles réunies se suivent, sans doublon.
  const R = [
    // 6e
    ["GRA10b", ["GRA10a/0", "GRA10b/0"], ["L’aire, c’est la place à l’intérieur : je compte les carreaux.", "Le périmètre, c’est le tour : je compte les côtés de carreaux."], "Compter une aire, un périmètre"],
    ["GEO01e", ["GEO01d/0", "GEO01e/0"], ["Le milieu partage un segment en deux longueurs égales.", "Le centre est le milieu du diamètre : diamètre = 2 × rayon."], "Utiliser un milieu, un rayon, un diamètre"],
    ["GEO01b", ["GEO01b/0", "GEO01h/0"], ["Deux traits pareils : deux longueurs égales.", "Le petit carré : un angle droit. Le même arc, avec les mêmes traits : des angles égaux."], "Lire les codages d’une figure"],
    ["GEO01a", ["GEO01a/0", "GEO01b/1"], null, "Nommer et écrire droites et segments"],
    ["GEO04a", ["GEO04a/0", "GEO04b/0", "GEO04a/1"], ["Le compas garde une longueur : je pique, j’ouvre, je ne change plus l’ouverture.", "Pour comparer, je reporte la première longueur sur la deuxième."], "Reporter, comparer au compas"],
    ["STA01b", ["STA01b/0", "STA01f/0"], null, "Lire un tableau"],
    ["TRA01a", ["TRA01b/0", "TRA01a/0", "TRA01a/1"], ["Je plie sur la droite : si les deux parties se superposent, c’est un axe de symétrie.", "Une figure peut avoir un axe, plusieurs axes, ou aucun."], "Trouver les axes de symétrie"],
    ["DEC01d", ["DEC01a/1", "DEC01d/0"], null, "Échanger entre deux rangs"],
    ["DEC01a", ["DEC01a/0"]],
    // 5e
    ["DEC07a", ["DEC07b/0", "DEC07a/0", "DEC07a/1"], ["Je cherche d’abord combien vaut une graduation : écart entre deux nombres ÷ nombre d’intervalles.", "Je compte les intervalles, pas les traits."]],
    ["REL01b", ["REL01b/0", "REL01d/0"], ["0, c’est le repère : zéro degré, le niveau de la mer. Au-dessus : positif. En dessous : négatif.", "Ça monte : j’ajoute. Ça descend : j’enlève."]],
    ["PRB01a", ["PRB01a/0", "PRB01a/1", "PRB01a/2", "PRB01b/0"], ["0 : impossible. 1 : certain. 0,5 : une chance sur deux.", "Une probabilité est toujours entre 0 et 1."], "Placer une probabilité entre 0 et 1"],
    ["PRB03a", ["PRB03b/0", "PRB03a/0", "PRB03a/1", "PRB03a/2"], null, "Écrire une probabilité de plusieurs façons"],
    ["GEO07b", ["GEO07b/0", "GEO07b/1", "GEO07f/0"], ["Un angle plat mesure 180°, un angle droit 90°.", "Complémentaires : 90° en tout. Supplémentaires : 180° en tout."]],
    ["GEO05d", ["GEO05f/0", "GEO05d/0"], ["Une équerre a les angles 90°, 45° et 45° ; l’autre 90°, 60° et 30°.", "J’ajoute les angles posés côte à côte."], "Utiliser les angles des équerres"],
    ["GEO08c", ["GEO08d/0", "GEO08c/0"], ["La bissectrice partage un angle en deux angles égaux.", "De l’angle entier au demi-angle, je divise par 2. Dans l’autre sens, je multiplie par 2."], "Reconnaître et utiliser une bissectrice"],
    ["GEO06d", ["GEO11b/0", "GEO06d/0"], ["La somme des trois angles d’un triangle est 180°.", "Deux angles égaux : isocèle. Trois angles de 60° : équilatéral. Un angle de 90° : rectangle."], "Reconnaître un triangle par ses angles"],
    ["GEO03e", ["GEO03e/0", "GEO03f/0"], ["Parallélogramme : les diagonales se coupent en leur milieu, les côtés opposés ont la même longueur.", "Deux angles opposés sont égaux. Deux angles qui se suivent font 180° ensemble."], "Trouver une longueur, un angle dans un parallélogramme"],
    ["GEO08e", ["GEO08b/1", "GEO08e/0"], null, "Connaître le cercle circonscrit"],
    ["GEO08b", ["GEO08b/0"]],
    // 4e
    ["REL03a", ["REL03a/0", "REL03c/0"], ["Deux nombres opposés sont à la même distance de 0, de chaque côté.", "La distance à zéro de −7 est 7 : une distance n’a jamais de signe « − »."], "Donner l’opposé, la distance à zéro"],
    ["LIT12b", ["LIT12a/0", "LIT12b/0", "LIT12b/1"], ["Je remplace la lettre par le nombre, dans chaque membre, et je calcule séparément.", "Si les deux résultats sont égaux, le nombre est une solution."]],
    ["PUI10c", ["PUI10b/0", "PUI10c/0", "PUI10c/1"], null, "Reconnaître un carré, une racine carrée"],
    ["PRB04a", ["PRB04b/0", "PRB04a/0"], ["Le contraire d’un événement : toutes les autres issues. Le contraire de « au moins un », c’est « aucun ».", "Probabilité du contraire = 1 − probabilité de l’événement."], "Utiliser l’événement contraire"],
    ["PRB07b", ["PRB07b/0", "PRB07e/0", "PRB07e/1"], ["Le hasard n’a pas de mémoire : les lancers d’avant ne changent pas le suivant.", "Plus il y a de lancers, plus la fréquence se rapproche en général de la probabilité."]],
    ["GEO10b", ["GEO10b/0", "GEO10c/0"], ["Le segment qui joint les milieux de deux côtés est parallèle au troisième côté.", "Par le milieu d’un côté, une parallèle à un deuxième côté coupe le troisième en son milieu."], "Utiliser la droite des milieux"],
    // 3e
    ["LIT06a", ["LIT06a/1", "LIT06a/0", "LIT06b/0"], ["Je cherche la dernière opération que je ferais en calculant.", "Une addition ou une soustraction : une somme. Une multiplication : un produit."]],
    ["FON07e", ["FON07a/0", "FON07e/0"], ["b : là où la droite coupe l’axe vertical.", "a : ce qu’on monte quand on avance de 1. On descend : a est négatif."], "Lire a et b sur une droite"],
    ["FON07c", ["FON06a/0", "FON06a/1", "FON07c/0"], ["Affine : 𝑓(𝑥) = a𝑥 + b. Sa courbe est une droite.", "Linéaire : 𝑓(𝑥) = a𝑥, donc b = 0. Sa droite passe par l’origine."], "Reconnaître une fonction linéaire, affine"],
    ["FON09b", ["FON09b/0", "FON09c/1"]],
    ["FON09c", ["FON09c/0", "FON09c/2"]],
    ["LIT18b", ["LIT18b/0", "LIT18d/0"], null, "Résoudre une inéquation sur un graphique"],
    ["STA07a", ["STA07a/0", "STA07a/1", "STA07c/0", "STA07c/1"], ["Étendue = plus grande valeur − plus petite valeur.", "Dans un tableau d’effectifs, je prends les valeurs, pas les effectifs."]],
    ["GEO17b", ["GEO17b/0", "GEO17b/1", "GEO17e/0"], ["cos = adjacent ÷ hypoténuse. sin = opposé ÷ hypoténuse.", "tan = opposé ÷ adjacent."]],
    ["GEO17f", ["GEO17f/1", "GEO17f/0", "GEO17g/0"], ["J’écris la formule avec les longueurs de la figure.", "Je connais l’hypoténuse, ou je la cherche : cos ou sin. Elle ne sert pas : tan."], "Calculer un côté avec cos, sin ou tan"],
    ["TRA06b", ["TRA06b/0", "TRA06b/1", "TRA06c/0"], null, "Ajouter deux vecteurs, l’opposé"],
    ["GEO11a", ["GEO11a/0", "GEO11a/1", "GEO11a/2"]]
  ];
  A.reunir(R);
  // un type qui mêlait plusieurs calculs en devient plusieurs : aucune série n'en oublie un
  A.couper("GRA16a", 0, [["Trouver la distance", q => /□.km$/.test(A.nu(q.gabarit))], ["Trouver la vitesse", q => /km\/h/.test(q.gabarit)], ["Trouver la durée", q => /□.(h|min)$/.test(A.nu(q.gabarit))]]);
  A.couper("GRA14b", 0, [["Un prisme", q => !/cylindre/.test(q.enonce)], ["Un cylindre", q => /cylindre/.test(q.enonce)]]);
  A.lier();
  // Les étagères : « Je dois déjà savoir » (travaillé l'année d'avant), « Cette année », et ce qui est en plus.
  A.ETAGERES.deja = new Set("DEC01d DEC01e FRA01a FRA01b FRA01c ARI02a ARI02b PRO01a PRO01b PRO01c STA01a STA01b STA01d STA01e GRA05a GRA05d GRA05e GRA08a GRA10b GRA10c GRA10d GEO01a GEO01b GEO01g GEO03a GEO04a GEO02a TRA01a ESP03a DEC07a DEC08a DEC05a FRA05a FRA05b FRA05c ARI01a ARI01b LIT01a LIT01b LIT01c LIT01d LIT02c PRO02a PRO03a PRO03b PRO03c PRO07a PRB01a PRB03a GEO05a GEO05b GEO05e GEO05c GEO05d GEO07a GEO07b GEO03d GEO03g GEO08c GEO06a GEO06b GEO06c GEO06d GEO11a GEO08b GEO08e TRA02a ESP04a ESP04b ESP04c ESP05a REL03a REL03b LIT05a LIT05b LIT05c LIT12b LIT12c PUI10a FON01b FON01c STA02a STA02b STA03a STA03c STA04a STA04b STA04c PRB07a GRA13a GRA14a GRA14b GRA14c GEO08f TRA03e ESP06a ESP05c FRA07a FRA07b LIT06a LIT09a PRO10a PRO10b FON03b STA07a PRB05a PRB05b PRB05c PRB05d PRB06c GRA15c TRA05d ESP06c".split(" "));
  A.ETAGERES.plus = new Set("STA01c GRA05b TRA02c TRA03d GRA13b GRA13c GEO17d GEO04d GEO03b GEO03c GEO02b ESP03b PRB07d".split(" "));
})(typeof globalThis !== "undefined" ? globalThis : this);
