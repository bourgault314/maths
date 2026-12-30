/* Défi calcul — « J'apprends » par types de calculs (23/12/2026).
 *
 * Rien ne touche à l'écran ici : les types d'une étoile, et le compte des
 * points d'un type. La page (defi_calcul_modules.html) dessine et joue.
 *
 *   un type  une ligne de la liste (« 3 − (−4) »), avec un numéro FIXE
 *            (gardé avec les marques : ne jamais le réutiliser) ;
 *   un cas   ce que J'apprends fait déjà passer (CORE.casDApprendre) ; un
 *            type en a un ou plusieurs, reconnus à leurs axes ;
 *   une étoile absente de TYPES n'a qu'une règle : une seule ligne.
 *
 * Règles de Gwenaël (23/12/2026) : 2 places sous chaque aide, puis « Sans
 * aide » (une place pour CHAQUE cas, et deux au moins). UN SEUL point, à la
 * place du calcul en cours : juste, il avance d'une place, et passe à
 * l'onglet d'après ; faux, il recule d'une place. À la
 * première place d'une aide, un faux le laisse là ; deux de suite le ramènent
 * à l'aide d'avant.
 * Toucher un onglet garde le calcul.
 *
 * Les étoiles par cœur : « Sans aide » est une pile de cartes mélangées, une
 * par fait. Sue, la carte s'en va ; ratée, elle revient après trois autres.
 */
(function (racine) {
  "use strict";
  const POINTS = 2;
  const FAUX_PERMIS = 4;

  // « 3/6 □ 3/4 » : « Autant de parts, mais les quarts sont plus grands que
  // les sixièmes. »
  const NOMS_DES_PARTS = {2: "demis", 3: "tiers", 4: "quarts", 5: "cinquièmes", 6: "sixièmes", 7: "septièmes", 8: "huitièmes", 9: "neuvièmes", 10: "dixièmes", 11: "onzièmes", 12: "douzièmes"};
  function partsComparees(texte) {
    const [grand, petit] = (texte.match(/\/\d+/g) || []).map(d => Number(d.slice(1))).sort((a, b) => a - b).map(d => NOMS_DES_PARTS[d]);
    return grand && petit && grand !== petit ? `Autant de parts, mais les ${grand} sont plus grands que les ${petit}.` : "Autant de parts : je regarde lesquelles sont les plus grandes.";
  }

  // `axes` : un calcul est du type s'il porte l'un d'eux (CORE.axesDuJeTente).
  // L'exemple d'« On te montre » : celui de la leçon, sauf si le type en
  // écrit un, tiré avec cette graine.
  const TABLE = {
    "R3-1": [
      {n: 1, nom: "", axes: ["écriture r-moins-neg"], exemple: "3 − (−4) = □", graine: 1, phrase: "− (−4), c’est + 4."},
      {n: 2, nom: "", axes: ["écriture r-pos-moins-pos"], exemple: "9 − (+3) = □", graine: 1, phrase: "− (+3), c’est − 3."},
      {n: 3, nom: "", axes: ["écriture r-neg-moins-neg", "écriture r-res-neg"], exemple: "−4 − (−7) = □", graine: 1, phrase: "− (−7), c’est + 7."},
      {n: 4, nom: "", axes: ["écriture r-neg-moins-pos"], exemple: "−5 − (+3) = □", graine: 1, phrase: "− (+3), c’est − 3."}
    ],
    // (24/12/2026 : la somme arrive en premier dans la liste, mais prend le
    // numéro 2 — le 1 reste aux trous, avec les ✓ déjà gagnés.)
    "A1-4": [
      {n: 2, nom: "Trouver la somme", axes: ["sorte 0"], exemple: "4 + 2 = □", graine: 1, phrase: "4 et 2 ensemble, ça fait 6."},
      {n: 1, nom: "Trouver le nombre manquant", axes: ["sorte 1","sorte 2"]}
    ],
    "A1-5": [
      {n: 2, nom: "Trouver la somme", axes: ["sorte 0"], exemple: "5 + 3 = □", graine: 1, phrase: "5 et 3 ensemble, ça fait 8."},
      {n: 1, nom: "Trouver le nombre manquant", axes: ["sorte 1","sorte 2"]}
    ],
    "A1-3": [
      {n: 1, nom: "Soustraire", axes: ["sorte 0"]},
      {n: 2, nom: "Trouver le nombre manquant", axes: ["sorte 1","sorte 2"], exemple: "□ + 7 = 13", graine: 3, phrase: "De 7 à 13 : 3 + 3, ça fait 6."},
      {n: 3, nom: "Trouver ce qu’on enlève", axes: ["sorte 3"], exemple: "13 − □ = 7", graine: 2}
    ],
    // Lot « les étoiles qui manquent » (23/12/2026) : noms et phrases de la
    // page validée par Gwenaël.
    "A11-2": [
      {n: 1, nom: "Soustraire à 20, 30… 90", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "Soustraire 1 ou 2", axes: ["sorte 2"], exemple: "17 − 2 = □", graine: 1}
    ],
    "A5-6": [
      {n: 1, nom: "", axes: null}
    ],
    "M1-14": [
      {n: 1, nom: "Doubles", axes: ["sorte 0","sorte 1"], exemple: "double de 15 = □", graine: 2},
      {n: 2, nom: "Moitiés", axes: ["sorte 2","sorte 3"], exemple: "moitié de 50 = □", graine: 1}
    ],
    "N1-5": [
      {n: 1, nom: "Même dénominateur", axes: ["sorte 0"], phrase: "Les parts sont pareilles : je compare combien il y en a."},
      {n: 2, nom: "Numérateur 1", axes: ["sorte 1"], exemple: "1/3 □ 1/5", graine: 1, phrase: "Plus on coupe, plus les parts sont petites."},
      {n: 3, nom: "Comparer à 1", axes: ["sorte 2"], exemple: "4/4 □ 1", graine: 1, phrase: "4 quarts, c’est 1."}
    ],
    "N1-6": [
      {n: 1, nom: "Même numérateur", axes: ["sorte 0"], exemple: "5/12 □ 5/9", graine: 1, phrase: "Autant de parts, mais les neuvièmes sont plus grands que les douzièmes.", phraseDuCalcul: partsComparees},
      {n: 2, nom: "Un dénominateur multiple de l’autre", axes: ["sorte 1","sorte 2","sorte 3"], phrase: "Je mets au même dénominateur, puis je compare les numérateurs."}
    ],
    "N1-7": [
      {n: 1, nom: "Pas le même nombre de chiffres", axes: ["sorte 0","sorte 2","sorte 3"], phrase: "Je complète avec des 0, puis je compare rang par rang."},
      {n: 2, nom: "Un zéro à la fin", axes: ["sorte 1"], exemple: "4,7 □ 4,70", graine: 1, phrase: "Un zéro à la fin de la partie décimale ne change rien."}
    ],
    "N1-8": [
      {n: 1, nom: "Comparer à 1", axes: ["sorte 0"], phrase: "9 neuvièmes, c’est 1. 10 neuvièmes, c’est plus."},
      {n: 2, nom: "Comparer à 1/2", axes: ["sorte 1"], exemple: "7/18 □ 1/2", graine: 1, phrase: "La moitié de 18, c’est 9 : 1/2 = 9/18."}
    ],
    "N2-3": [
      {n: 1, nom: "Une somme", axes: ["sorte 0"], phrase: "J’arrondis chaque nombre à la centaine, puis je calcule."},
      {n: 2, nom: "Une différence", axes: ["sorte 1"], exemple: "À la centaine : 1 494 − 203 ≈ □", graine: 4, phrase: "J’arrondis chaque nombre à la centaine, puis je calcule."},
      {n: 3, nom: "Un produit", axes: ["sorte 2"], exemple: "À la dizaine : 52 × 37 ≈ □", graine: 4, phrase: "J’arrondis chaque nombre à la dizaine, puis je calcule."},
      {n: 4, nom: "Un quotient", axes: ["sorte 3"], exemple: "À la centaine : 597 ÷ 2 ≈ □", graine: 1, phrase: "J’arrondis à la centaine, puis je calcule."}
    ],
    "N2-4": [
      {n: 1, nom: "Entre deux décimaux", axes: ["sorte 0"], phrase: "3,4 = 3,40 et 3,5 = 3,50 : il y a 3,41, 3,42…"},
      {n: 2, nom: "Encadrer au dixième", axes: ["sorte 1"], exemple: "Au dixième : □ < 4,37 < □", graine: 1, phrase: "Je garde les dixièmes : 4,3, puis le dixième d’après."}
    ],
    "E4-1": [
      {n: 1, nom: "𝑥 divisé par un nombre", montre: "Barre", axes: ["sorte 1"], phrase: "𝑥 est divisé par 3 : je multiplie par 3 des deux côtés."},
      {n: 2, nom: "𝑥 moins un nombre", montre: "Barre", axes: ["sorte 0"], exemple: "𝑥 − 8 = 15 ; 𝑥 = □", graine: 1, phrase: "On a enlevé 8 : j’ajoute 8 des deux côtés."},
      {n: 3, nom: "Avec des décimaux", montre: "Barre", axes: ["sorte 2","sorte 3"], exemple: "𝑥 + 1,5 = 4,2 ; 𝑥 = □", graine: 1, phrase: "On a ajouté 1,5 : j’enlève 1,5 des deux côtés."}
    ],
    "E4-2": [
      {n: 1, nom: "Multiplier ou diviser", axes: ["sorte 0"], phrase: "Je n’ai pas besoin de trouver 𝑥 : je multiplie les deux côtés par 2."},
      {n: 2, nom: "Ajouter ou soustraire", axes: ["sorte 1"], exemple: "3𝑥 = 7, donc 3𝑥 + 2 = □", graine: 1, phrase: "J’ajoute 2 des deux côtés."},
      {n: 3, nom: "Les deux à la suite", axes: ["sorte 3"], exemple: "3𝑥 = 7, donc 6𝑥 − 1 = □", graine: 1, phrase: "D’abord × 2 des deux côtés, puis − 1."},
      {n: 4, nom: "Avec deux lettres", axes: ["sorte 2"], exemple: "𝑎 + 𝑏 = 10, donc 2𝑎 + 2𝑏 = □", graine: 1, phrase: "Je multiplie toute la somme par 2."}
    ],
    "E4-3": [
      {n: 1, nom: "Le sens ne change pas", axes: ["sorte 0"], exemple: "5𝑥 ⩾ 35 ; 𝑥 □ □", graine: 2, phrase: "Je divise par 5, un nombre positif : le sens ne change pas."},
      {n: 2, nom: "Le sens change", axes: ["sorte 1"], exemple: "−3𝑥 > 12 ; 𝑥 □ □", graine: 1, phrase: "Je divise par −3, un nombre négatif : le sens change."}
    ],
    "L5-1": [
      {n: 1, nom: "Additionner des 𝑥", axes: ["sorte 0"], phrase: "J’additionne des 𝑥 : je compte combien j’en ai."},
      {n: 2, nom: "Multiplier des 𝑥", axes: ["sorte 1"], exemple: "𝑥 × 𝑥 = □", graine: 1, phrase: "𝑥 multiplié par lui-même : c’est 𝑥 au carré."},
      {n: 3, nom: "Avec 1 ou 2", axes: ["sorte 2"], exemple: "2𝑥 − 𝑥 = □", graine: 1, phrase: "𝑥, c’est 1𝑥."},
      {n: 4, nom: "Dit avec des mots", axes: ["sorte 3"], exemple: "Le double de 𝑥 = □", graine: 1, phrase: "Le double, c’est 2 fois. Le carré, c’est le nombre multiplié par lui-même."}
    ],
    "L5-2": [
      {n: 1, nom: "Seulement des 𝑥²", montre: "Tuiles", axes: ["sorte 0","sorte 1"], phrase: "J’ajoute des 𝑥² entre eux."},
      {n: 2, nom: "Des 𝑥² et des 𝑥", montre: "Tuiles", axes: ["sorte 2","sorte 3"], exemple: "2𝑥² − 3𝑥 + 𝑥² = □𝑥² − 3𝑥", graine: 1, phrase: "Les 𝑥² ensemble. Les 𝑥 restent à part : ce ne sont pas les mêmes termes."}
    ],
    "L5-3": [
      {n: 1, nom: "", axes: null, montre: "Tuiles"}
    ],
    "L2-5": [
      {n: 1, nom: "Un nombre devant la parenthèse", axes: ["sorte 0","sorte 1","sorte 2","sorte 3"]},
      {n: 2, nom: "Un signe − devant la parenthèse", axes: ["sorte 4"], exemple: "−(4𝑥 − 7) = □𝑥 □", graine: 2, phrase: "Le − change tous les signes de la parenthèse."}
    ],
    "X2-1": [
      {n: 1, nom: "Compter les facteurs", axes: ["sorte 0","sorte 1","sorte 2"]},
      {n: 2, nom: "Exposant 1 ou 0", axes: ["sorte 3"], exemple: "5⁰ = □", graine: 1, phrase: "À chaque marche vers le bas, je divise par 5."}
    ],
    "M1-4": [
      {n: 1, nom: "Moitié", axes: ["sorte 0"]},
      {n: 2, nom: "Retrouver le nombre de départ", axes: ["sorte 1"], exemple: "moitié de □ = 41", graine: 1}
    ],
    "M2-2": [
      {n: 1, nom: "Multiplier par 10, 100, 1 000", axes: ["sorte 0","sorte 3","sorte 2"]},
      {n: 2, nom: "Diviser", axes: ["sorte 1"], exemple: "850 ÷ 10 = □", graine: 3}
    ],
    "C3-1": [
      {n: 1, nom: "Une seule opération", axes: ["sorte 0","sorte 2","sorte 1"]},
      {n: 2, nom: "Calculer d’abord un côté", axes: ["sorte 3"], exemple: "42 − 36 = □ ÷ 4", graine: 3}
    ],
    "C3-2": [
      {n: 1, nom: "Avec une addition", axes: ["sorte 0"]},
      {n: 2, nom: "Avec une soustraction", axes: ["sorte 1"], exemple: "266 − 13 = □ − 16", graine: 2}
    ],
    "F5-2": [
      {n: 1, nom: "Recomposer", axes: ["sorte 0"]},
      {n: 2, nom: "Encadrer", axes: ["sorte 2"], exemple: "□ < 16/9 < □", graine: 2},
      {n: 3, nom: "Décomposer", axes: ["sorte 1"], exemple: "56/9 = □ + □/9", graine: 1}
    ],
    "F8-3": [
      {n: 1, nom: "Avec un entier", axes: ["sorte 2","sorte 3"]},
      {n: 2, nom: "Même dénominateur", axes: ["sorte 0","sorte 1"], exemple: "7/8 + 2/8 = □/8", graine: 1}
    ],
    "C3-3": [
      {n: 1, nom: "Avec une addition", axes: ["sorte 0"]},
      {n: 2, nom: "Avec une soustraction", axes: ["sorte 1"], exemple: "358 − 85 = □ − 82", graine: 1}
    ],
    "F9-3": [
      {n: 1, nom: "Avec deux fractions", axes: ["sorte 0","sorte 1","sorte 2"]},
      {n: 2, nom: "Avec des entiers", axes: ["sorte 3"], exemple: "(1 + 1/6) + (2 + 1/3) = 3 + □/6", graine: 1}
    ],
    "P7-4": [
      {n: 1, nom: "Diviser", axes: ["sorte 0","sorte 1"], exemple: "5 m → 35 € ; 1 m → □ €", graine: 1},
      {n: 2, nom: "Ajouter", axes: ["sorte 2"], exemple: "6 kg → 18 € ; 3 kg → 9 € ; 9 kg → □ €", graine: 1},
      {n: 3, nom: "Passer par 1", axes: ["sorte 3"]}
    ],
    "F11-2": [
      {n: 1, nom: "La fraction est un quotient", axes: ["écriture quotient","écriture division","écriture quotient-numerateur"], exemple: "18/9 = □", graine: 1},
      {n: 2, nom: "Multiplier par le dénominateur", axes: ["écriture produit","écriture fraction","écriture fraction-gauche"]}
    ],
    "P7-1": [
      {n: 1, nom: "Multiplier ou diviser", axes: ["sorte 0","sorte 1"], exemple: "9 → 18 ; 27 → □", graine: 1},
      {n: 2, nom: "Passer par une autre valeur", axes: ["sorte 2"]},
      {n: 3, nom: "Ajouter", axes: ["sorte 3"], exemple: "2 → 8 ; 5 → 20 ; 7 → □", graine: 1}
    ],
    "P1-1": [
      {n: 1, nom: "Pourcentage et décimal", axes: ["sorte 0"]},
      {n: 2, nom: "Une proportion en pourcentage", axes: ["sorte 1"], exemple: "9 sur 10, c’est □ %.", graine: 1}
    ],
    "F11-4": [
      {n: 1, nom: "On connaît une part", axes: ["sorte 0","sorte 3"], exemple: "1/8 de □ = 4", graine: 1},
      {n: 2, nom: "On connaît plusieurs parts", axes: ["sorte 1","sorte 2"]}
    ],
    "D16-1": [
      {n: 1, nom: "Estimer", axes: ["sorte 0"]},
      {n: 2, nom: "Avec un produit connu", axes: ["sorte 1"], exemple: "34 × 43 = 1 462, donc 3,4 × 4,3 = □", graine: 1}
    ],
    "P2-1": [
      {n: 1, nom: "50 %, 25 %, 20 %, 10 %", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "75 %", axes: ["sorte 2"], exemple: "75 % de 24 = □", graine: 1}
    ],
    "D14-3": [
      {n: 1, nom: "Ajouter", axes: ["sorte 0"]},
      {n: 2, nom: "Soustraire", axes: ["sorte 1"], exemple: "6,8 − 6,26 = □", graine: 7},
      {n: 3, nom: "Multiplier", axes: ["sorte 2"], exemple: "3,96 × 10 = □", graine: 2}
    ],
    "R1-1": [
      {n: 1, nom: "L’opposé", axes: ["sorte 3"], exemple: "l’opposé de −4 = □", graine: 1},
      {n: 2, nom: "Avancer ou reculer", axes: ["sorte 1","sorte 0","sorte 2"]}
    ],
    "R2-1": [
      {n: 1, nom: "Signes contraires", axes: ["sorte 3","sorte 2","sorte 1"]},
      {n: 2, nom: "Même signe", axes: ["sorte 0"], exemple: "−7 + (−3) = □", graine: 2}
    ],
    "R2-2": [
      {n: 1, nom: "Ajouter", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "Soustraire", axes: ["sorte 2"], exemple: "−1,25 − (−0,5) = □", graine: 1}
    ],
    "R4-2": [
      {n: 1, nom: "Dans une addition", axes: ["sorte 2","sorte 0","sorte 3"]},
      {n: 2, nom: "Dans une soustraction", axes: ["sorte 1"], exemple: "1 − □ = 4", graine: 2}
    ],
    "X1-3": [
      {n: 1, nom: "Les cubes", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "Un carré dans un calcul", axes: ["sorte 2","sorte 3"], exemple: "3² + 3 = □", graine: 1},
      {n: 3, nom: "Un carré, puis × et + ou −", axes: ["sorte 4"], exemple: "3 × 5² − 7 = □", graine: 4, phrase: "Le carré d’abord, puis la multiplication, puis la soustraction.",
        phraseDuCalcul: texte => `Le carré d’abord, puis la multiplication, puis ${texte.includes(" + ") ? "l’addition" : "la soustraction"}.`}
    ],
    "D13-1": [
      {n: 1, nom: "× 0,5", axes: ["sorte 0","sorte 2"]},
      {n: 2, nom: "× 0,25", axes: ["sorte 1","sorte 3"], exemple: "12 × 0,25 = □", graine: 1}
    ],
    "D15-1": [
      {n: 1, nom: "÷ 0,1", axes: ["sorte 1"], exemple: "2,7 ÷ 0,1 = □", graine: 1},
      {n: 2, nom: "÷ 0,5", axes: ["sorte 0"]},
      {n: 3, nom: "÷ 0,25", axes: ["sorte 2"], exemple: "1,5 ÷ 0,25 = □", graine: 1}
    ],
    "D6-1": [
      {n: 1, nom: "", axes: null, exemple: "4,5 + 1,2 = □", graine: 2, phrase: "Les unités : 4 + 1. Les dixièmes, dans le carré : 5 + 2."}
    ],
    "D14-2": [
      {n: 1, nom: "Ajouter", axes: ["sorte 0"]},
      {n: 2, nom: "Soustraire", axes: ["sorte 1"], exemple: "7,61 − 5,4 = □", graine: 6},
      {n: 3, nom: "Multiplier", axes: ["sorte 2"], exemple: "1,1 × 0,4 = □", graine: 2},
      {n: 4, nom: "Diviser", axes: ["sorte 3"], exemple: "8 ÷ 0,25 = □", graine: 2}
    ],
    // Lot « les mots et le choix de l'opération » (23/12/2026).
    "O1-1": [
      {n: 1, nom: "La somme", axes: ["sorte 0"]},
      {n: 2, nom: "La différence", axes: ["sorte 1"], exemple: "La différence entre 12 et 3 = □", graine: 1},
      {n: 3, nom: "Le produit", axes: ["sorte 2"], exemple: "Le produit de 8 par 3 = □", graine: 1}
    ],
    "O1-2": [
      {n: 1, nom: "Le quotient", axes: ["sorte 0"]},
      {n: 2, nom: "Somme, différence, produit", axes: ["sorte 1", "sorte 2", "sorte 3"], exemple: "Le produit de 12 par 4 = □", graine: 1}
    ],
    // (Lot « heures et durées », 23/12/2026.)
    "H1-2": [
      {n: 1, nom: "J’ajoute ou j’enlève des quarts d’heure", axes: ["sorte 0"], exemple: "un quart d’heure + une demi-heure = □ min", graine: 1},
      {n: 2, nom: "Dans la même heure", axes: ["sorte 1"], exemple: "De 8 h 30 à 8 h 45 : □ min", graine: 1},
      {n: 3, nom: "Je passe par l’heure pile", axes: ["sorte 2"], exemple: "De 15 h 45 à 16 h 15 : □ min", graine: 1},
      {n: 4, nom: "Des heures entières", axes: ["sorte 3"], exemple: "De midi à 20 h : □ h", graine: 1}
    ],
    "H1-3": [
      {n: 1, nom: "Des heures aux minutes", axes: ["sorte 0"]},
      {n: 2, nom: "Des minutes aux heures", axes: ["sorte 1"], exemple: "130 min = □ h □ min", graine: 1}
    ],
    "H1-4": [
      {n: 1, nom: "Dans la même heure", axes: ["sorte 0"], exemple: "De 8 h 30 à 8 h 50 : □ min", graine: 1},
      {n: 2, nom: "Jusqu’à l’heure pile", axes: ["sorte 1"], exemple: "De 8 h 35 à 9 h : □ min", graine: 1},
      {n: 3, nom: "Je passe par l’heure pile", axes: ["sorte 2"]}
    ],
    "H1-5": [
      {n: 1, nom: "Moins d’une heure", axes: ["sorte 0"]},
      {n: 2, nom: "Plus d’une heure", axes: ["sorte 1"], exemple: "De 8 h 52 à 11 h 37 : □ h □ min", graine: 1}
    ],
    "H1-6": [
      {n: 1, nom: "J’ajoute des minutes", axes: ["sorte 0"], exemple: "7 h 43 + 52 min = □ h □", graine: 1},
      {n: 2, nom: "J’ajoute des heures et des minutes", axes: ["sorte 1"], exemple: "7 h 43 + 1 h 34 min = □ h □", graine: 1},
      {n: 3, nom: "Je recule", axes: ["sorte 2"], exemple: "10 h 10 − 15 min = □ h □", graine: 1}
    ],
    "H1-7": [
      {n: 1, nom: "Des minutes aux secondes", axes: ["sorte 0", "sorte 3"]},
      {n: 2, nom: "Des secondes aux minutes", axes: ["sorte 1"], exemple: "200 s = □ min □ s", graine: 1},
      {n: 3, nom: "J’ajoute deux durées", axes: ["sorte 2"], exemple: "2 min 45 s + 1 min 30 s = □ min □ s", graine: 1}
    ],
    "H1-9": [
      {n: 1, nom: "Une durée en minutes", axes: ["sorte 0"], exemple: "17 h 40 + 110 min = □ h □", graine: 1},
      {n: 2, nom: "Plusieurs fois une durée", axes: ["sorte 1"], exemple: "4 × 1 h 20 min = □ h □ min", graine: 1},
      {n: 3, nom: "Des heures à virgule", axes: ["sorte 2"], exemple: "2,25 h = □ h □ min", graine: 1},
      {n: 4, nom: "Des heures aux jours", axes: ["sorte 3"], exemple: "50 h = □ j □ h", graine: 1}
    ],
    "O1-3": [
      {n: 1, nom: "Sans parenthèses", axes: ["cas nm-somme sans", "cas nm-diff sans"]},
      {n: 2, nom: "Avec des parenthèses", axes: ["cas nm-somme avec", "cas nm-diff avec", "cas nm-produit avec", "cas nm-quotient avec"], exemple: "(6 + 4) × 7 est □", graine: 1}
    ],
    "O1-4": [
      {n: 1, nom: "Sans parenthèses", axes: ["sorte 0"], exemple: "La somme de 13 et du quotient de 16 par 2 = □", graine: 1},
      {n: 2, nom: "Avec des parenthèses", axes: ["sorte 1", "sorte 2"]}
    ],
    "O2-1": [
      {n: 1, nom: "Réunir ou enlever", axes: ["sorte 0"], exemple: "Il y avait 24 œufs. 4 sont cassés. Combien d’œufs entiers reste-t-il ? □", graine: 2},
      {n: 2, nom: "Comparer", axes: ["sorte 1"], exemple: "Léo a 30 billes. Il en a 5 de plus que Zoé. Combien de billes a Zoé ? □", graine: 1},
      {n: 3, nom: "Des paquets égaux", axes: ["sorte 2", "sorte 3"]}
    ],
    "O2-2": [
      {n: 1, nom: "Fois plus", axes: ["sorte 0"]},
      {n: 2, nom: "Fois moins", axes: ["sorte 1"], exemple: "Zoé a 40 cartes. Léo en a 2 fois moins. Combien de cartes a Léo ? □", graine: 1},
      {n: 3, nom: "De plus, de moins", axes: ["sorte 2", "sorte 3"], exemple: "Un jeu coûte 24 €. C’est 3 € de plus qu’un livre. Combien coûte le livre ? □", graine: 1}
    ],
    "O2-3": [
      {n: 1, nom: "Réunir ou enlever", axes: ["sorte 0", "sorte 1"]},
      {n: 2, nom: "Un prix, une quantité", axes: ["sorte 2"], exemple: "1 kg de mangues coûte 6 €. J’en achète 0,5 kg. Combien vais-je payer ? □", graine: 1},
      {n: 3, nom: "Partager", axes: ["sorte 3"], exemple: "0,5 kg de fraises coûte 3 €. Combien coûte 1 kg ? □", graine: 1}
    ],
    "N1-3": [
      {n: 1, nom: "Même dénominateur", axes: ["écriture cf-meme"], exemple: "5/11 □ 8/11", graine: 1},
      {n: 2, nom: "Dénominateurs différents", axes: ["sorte 1","sorte 2"]},
      {n: 3, nom: "Même numérateur", axes: ["écriture cf-num"], exemple: "3/10 □ 3/7", graine: 2},
      {n: 4, nom: "Comparer à 1 ou à 1/2", axes: ["sorte 3"], exemple: "8/3 □ 6/7", graine: 1, phrase: "Je compare chaque fraction à 1."}
    ],
    "P1-2": [
      {n: 1, nom: "Pourcentage et décimal", axes: ["sorte 0"], exemple: "1,15 = □ %", graine: 1},
      {n: 2, nom: "Avec une fraction", axes: ["sorte 2","sorte 3","sorte 1"]}
    ],
    "E1-1": [
      {n: 1, nom: "𝑥 + b = c", axes: ["sorte 0","sorte 3"]},
      {n: 2, nom: "a𝑥 = c", axes: ["sorte 1","sorte 2"], exemple: "4𝑥 = 44 ; 𝑥 = □", graine: 2}
    ],
    "L2-1": [
      {n: 1, nom: "Seulement des 𝑥", axes: ["sorte 0","sorte 2","sorte 4"], exemple: "3𝑥 + 2𝑥 = □𝑥", graine: 1},
      {n: 2, nom: "Des 𝑥 et des nombres", axes: ["sorte 3"]}
    ],
    "R5-2": [
      {n: 1, nom: "Diviser", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "Le facteur manquant", axes: ["sorte 2","sorte 3"], exemple: "9 × □ = −36", graine: 4}
    ],
    "R6-1": [
      {n: 1, nom: "Ajouter", axes: ["sorte 0"], exemple: "6 + (−10) = □", graine: 2},
      {n: 2, nom: "Soustraire", axes: ["sorte 2"]},
      {n: 3, nom: "Multiplier", axes: ["sorte 1"], exemple: "−7 × (−2) = □", graine: 3},
      {n: 4, nom: "Diviser", axes: ["sorte 3"], exemple: "−15 ÷ (−5) = □", graine: 1}
    ],
    "F15-2": [
      {n: 1, nom: "Ajouter, soustraire", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "Multiplier", axes: ["sorte 2"], exemple: "7/8 × (−5/7) = □/□", graine: 2},
      {n: 3, nom: "Diviser", axes: ["sorte 3"], exemple: "3/7 ÷ (−3/5) = □/□", graine: 2}
    ],
    "N1-4": [
      {n: 1, nom: "Fractions positives", axes: ["cas cq-entier des positifs","écriture cq-quelc"], exemple: "31/7 □ 4", graine: 3},
      {n: 2, nom: "Nombres négatifs", axes: ["cas cq-entier des négatifs","écriture cq-neg"]},
      {n: 3, nom: "Puissances de 10", axes: ["écriture cq-puiss"], exemple: "6 × 10³ □ 3 × 10⁴", graine: 1}
    ],
    "X2-2": [
      {n: 1, nom: "Avec parenthèses", axes: ["sorte 0","sorte 2"]},
      {n: 2, nom: "Sans parenthèses", axes: ["sorte 1"], exemple: "−4² = □", graine: 1}
    ],
    "L2-6": [
      {n: 1, nom: "Seulement des 𝑥", axes: ["sorte 0","sorte 1"], exemple: "−𝑥 + 5𝑥 = □𝑥", graine: 1},
      {n: 2, nom: "Des 𝑥 et des nombres", axes: ["sorte 2"]}
    ],
    "L2-4": [
      {n: 1, nom: "Multiplier", axes: ["sorte 3","sorte 1","sorte 0"]},
      {n: 2, nom: "Ajouter", axes: ["sorte 2"], exemple: "4𝑥 + 6𝑥 = □𝑥", graine: 1}
    ],
    "X5-1": [
      {n: 1, nom: "Puissances de 10", axes: ["sorte 0","sorte 1"], exemple: "2 × 10⁻³ = □", graine: 1},
      {n: 2, nom: "Exposant 0", axes: ["sorte 3"], exemple: "6⁰ = □", graine: 1},
      {n: 3, nom: "Autres nombres", axes: ["sorte 2"]}
    ],
    "X7-3": [
      {n: 1, nom: "Multiplier", axes: ["sorte 2"], exemple: "3⁹ × 3⁻⁵ = 3^□", graine: 5},
      {n: 2, nom: "Diviser", axes: ["sorte 4","sorte 0","sorte 1"]},
      {n: 3, nom: "Même exposant", axes: ["sorte 3"], exemple: "10³ ÷ 5³ = □³", graine: 1}
    ],
    "X5-2": [
      {n: 1, nom: "Multiplier", axes: ["sorte 0","sorte 1","sorte 3"]},
      {n: 2, nom: "Diviser", axes: ["sorte 2"], exemple: "10³ ÷ 10⁻⁴ = 10^□", graine: 1}
    ],
    "X6-1": [
      {n: 1, nom: "Écrire en notation scientifique", axes: ["sorte 0","sorte 2","sorte 1"]},
      {n: 2, nom: "Lire la notation scientifique", axes: ["sorte 3"], exemple: "2,5 × 10⁻⁵ = □", graine: 1}
    ],
    "F15-3": [
      {n: 1, nom: "Ajouter, soustraire", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "Multiplier", axes: ["sorte 2"], exemple: "(−2/5) × (−15/4) = □/□", graine: 2},
      {n: 3, nom: "Diviser", axes: ["sorte 3"], exemple: "−6/5 ÷ (−4/3) = □/□", graine: 1}
    ],
    // (Lot « les cas du brevet », 30/12/2026 : 2𝑥 + 3 = 8 va avec a𝑥 + b = c.)
    "E1-4": [
      {n: 1, nom: "a𝑥 = c", axes: ["sorte 0","cas d’un coup"]},
      {n: 2, nom: "a𝑥 + b = c", axes: ["sorte 1","sorte 2","cas avec une étape"], exemple: "20 − 9𝑥 = −70 ; 𝑥 = □", graine: 2},
      {n: 3, nom: "𝑥 des deux côtés", axes: ["sorte 4"], exemple: "𝑥 + 8 = 5𝑥 − 8 ; 𝑥 = □", graine: 1}
    ],
    "E3-1": [
      {n: 1, nom: "Un nombre devant la parenthèse", axes: ["sorte 0"]},
      {n: 2, nom: "Un signe − devant", axes: ["sorte 2"], exemple: "−(𝑥 + 2) = −8 ; 𝑥 = □", graine: 5},
      {n: 3, nom: "𝑥 des deux côtés", axes: ["sorte 1"], exemple: "3(𝑥 + 2) = 𝑥 + 18 ; 𝑥 = □", graine: 2}
    ],
    "L2-9": [
      {n: 1, nom: "Facteur commun", axes: ["sorte 0"]},
      {n: 2, nom: "L’opposé", axes: ["sorte 2"], exemple: "−(6𝑥 + 2) = □𝑥 □", graine: 1},
      {n: 3, nom: "Une parenthèse en commun", axes: ["sorte 1"], exemple: "(𝑥 + 4)(𝑥 + 4) + (𝑥 + 4)(𝑥 + 3) = (𝑥 + 4)(□𝑥 □)", graine: 2},
      {n: 4, nom: "Tout trouver", axes: ["sorte 3"], exemple: "6𝑥² − 9𝑥 = □𝑥(□𝑥 − □)", graine: 1, phrase: "Je cherche d’abord le plus grand facteur commun."}
    ],
    // Lot « les cas du brevet » (30/12/2026, page validée par Gwenaël).
    "L2-3": [
      {n: 1, nom: "Compléter", axes: ["sorte 0","sorte 1","sorte 2"]},
      {n: 2, nom: "Tout trouver", axes: ["sorte 3"], exemple: "15𝑥 + 10 = □(□𝑥 + □)", graine: 1, phrase: "Je cherche d’abord le plus grand facteur commun."}
    ],
    "P3-1": [
      {n: 1, nom: "Avec 10 % et 5 %", axes: ["sorte 0","sorte 1","sorte 2","sorte 3"]},
      {n: 2, nom: "Avec 1 %", axes: ["sorte 4"], exemple: "12 % de 300 = □", graine: 1, phrase: "Je cherche d’abord 1 %."}
    ],
    "P3-2": [
      {n: 1, nom: "Avec 10 % et 5 %", axes: ["sorte 0","sorte 1","sorte 2"]},
      {n: 2, nom: "Sur 100", axes: ["sorte 3"], exemple: "13 = □ % de 25", graine: 1, phrase: "J’écris la fraction, puis je la mets sur 100."}
    ],
    "E1-5": [
      {n: 1, nom: "Trouver les solutions", axes: ["sorte 0","sorte 1","sorte 2"]},
      {n: 2, nom: "Combien de solutions ?", axes: ["sorte 3"], exemple: "𝑥² = 7 ; nombre de solutions : □", graine: 1, phrase: "Deux nombres opposés ont le même carré. Un carré n’est jamais négatif."}
    ],
    "C5-2": [
      {n: 1, nom: "Produit", axes: ["sorte 1"]},
      {n: 2, nom: "Carré", axes: ["sorte 2"], exemple: "49² = □", graine: 1},
      {n: 3, nom: "Différence de carrés", axes: ["sorte 0"], exemple: "27² − 23² = □", graine: 2}
    ],
    "L2-8": [
      {n: 1, nom: "(a + b)² et (a − b)²", axes: ["sorte 0"]},
      {n: 2, nom: "(a + b)(a − b)", axes: ["sorte 1"], exemple: "(4𝑥 + 3)(4𝑥 − 3) = □𝑥² □𝑥 □", graine: 1},
      {n: 3, nom: "Factoriser une différence", axes: ["sorte 2"], exemple: "16𝑥² − 9 = (4𝑥 − □)(4𝑥 + □)", graine: 1},
      {n: 4, nom: "Factoriser un carré", axes: ["sorte 3"], exemple: "𝑥² + 10𝑥 + 25 = (𝑥 □)²", graine: 7}
    ],
    "P5-1": [
      {n: 1, nom: "Partager le total", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "On connaît une part", axes: ["sorte 2"], exemple: "En 1 : 6, la 2e part vaut 102. La 1re vaut □.", graine: 3}
    ],
    "P8-1": [
      {n: 1, nom: "Simplifier", axes: ["sorte 0"]},
      {n: 2, nom: "La part du total", axes: ["sorte 2"], exemple: "En 5 : 1, la 2e part = □/□ du total.", graine: 2},
      {n: 3, nom: "L’écart", axes: ["sorte 1"], exemple: "En 3 : 7, la 2e part a 8 de plus. Le total vaut □.", graine: 3}
    ],
    "X8-2": [
      {n: 1, nom: "Puissances d’un même nombre", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "Une fraction à une puissance", axes: ["sorte 2"], exemple: "(5/2)⁻³ = □/□", graine: 1}
    ],
    "X9-1": [
      {n: 1, nom: "Multiplier", axes: ["sorte 0"]},
      {n: 2, nom: "Diviser", axes: ["sorte 1"], exemple: "√54 ÷ √6 = □", graine: 1},
      {n: 3, nom: "Carré et racine carrée", axes: ["sorte 2","sorte 3"], exemple: "(4√2)² = □", graine: 1}
    ],
    "X9-2": [
      {n: 1, nom: "De √50 à 5√2", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "De 5√2 à √50", axes: ["sorte 2"], exemple: "2√7 = √□", graine: 1},
      {n: 3, nom: "Ajouter", axes: ["sorte 3"], exemple: "√18 + √32 = □√□", graine: 1}
    ],
    "R7-1": [
      {n: 1, nom: "Calculer la distance", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "Trouver 𝑥", axes: ["sorte 2"], exemple: "|𝑥 + 1| = 4 ; 𝑥 = □ ou 𝑥 = □", graine: 1}
    ],
    "R7-2": [
      {n: 1, nom: "Trouver l’intervalle", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "Trouver le centre", axes: ["sorte 2"], exemple: "𝑥 ∈ [−6 ; 8] ⟺ |𝑥 − □| ⩽ □", graine: 1}
    ],
    "E2-2": [
      {n: 1, nom: "𝑥 au dénominateur", axes: ["sorte 0","sorte 1"], exemple: "32/𝑥 = 8 ; 𝑥 = □", graine: 1},
      {n: 2, nom: "𝑥 ± b au dénominateur", axes: ["sorte 2"]}
    ],
    "E2-3": [
      {n: 1, nom: "Le sens ne change pas", axes: ["écriture iq-pos","cas iq-deux le sens reste"], exemple: "6𝑥 − 7 ⩽ −37 ⟺ 𝑥 □ □", graine: 1},
      {n: 2, nom: "Le sens change", axes: ["écriture iq-neg","cas iq-deux le sens change"]}
    ],
    "L3-1": [
      {n: 1, nom: "Développer", axes: ["sorte 0","sorte 3"]},
      {n: 2, nom: "Factoriser un carré", axes: ["sorte 1"], exemple: "25𝑥² + 30𝑥 + 9 = (□𝑥 □)²", graine: 1},
      {n: 3, nom: "Factoriser une différence", axes: ["sorte 2"], exemple: "25𝑥² − 9 = (□𝑥 □)(□𝑥 □)", graine: 1}
    ],
    "P6-4": [
      {n: 1, nom: "Un pourcentage d’un pourcentage", axes: ["sorte 1"]},
      {n: 2, nom: "Le pourcentage cherché", axes: ["sorte 2"], exemple: "□ % de 60 % = 12 %", graine: 1}
    ],
    "X9-3": [
      {n: 1, nom: "(a + b)(a − b)", axes: ["sorte 1"], exemple: "(3√2 − 5)(3√2 + 5) = □", graine: 2},
      {n: 2, nom: "Carré", axes: ["sorte 0"]},
      {n: 3, nom: "Développer", axes: ["sorte 2"], exemple: "3√3(√3 − 4) = □ □√3", graine: 1}
    ],
    "L3-3": [
      {n: 1, nom: "Un entier et une fraction", axes: ["sorte 0"]},
      {n: 2, nom: "Un dénominateur multiple", axes: ["sorte 1"], exemple: "4/𝑥 − 3/(3𝑥) = □/(3𝑥)", graine: 1},
      {n: 3, nom: "Deux dénominateurs", axes: ["sorte 2"], exemple: "2/𝑥 + 4/(𝑥 + 4) = (□𝑥 □)/(𝑥(𝑥 + 4))", graine: 1}
    ],
    "G1-1": [
      {n: 1, nom: "Milieu", axes: ["sorte 0"]},
      {n: 2, nom: "Vecteur", axes: ["sorte 1"], exemple: "A(8 ; −5), B(5 ; −2) ; AB⃗ : (□ ; □)", graine: 3},
      {n: 3, nom: "Retrouver un point", axes: ["sorte 2"], exemple: "A(9 ; 7), milieu de [AB] : M(2 ; 3) ; B(□ ; □)", graine: 1}
    ],
    "G1-2": [
      {n: 1, nom: "Somme, différence", axes: ["sorte 0"]},
      {n: 2, nom: "Déterminant", axes: ["sorte 1","sorte 3"], exemple: "u⃗(−3 ; 4), v⃗(−1 ; 4) ; det(u⃗, v⃗) = □", graine: 3},
      {n: 3, nom: "Colinéaires", axes: ["sorte 2"], exemple: "u⃗(3 ; 1), v⃗(6 ; k) colinéaires : k = □", graine: 1}
    ],
    "G1-3": [
      {n: 1, nom: "Distance", axes: ["sorte 0","sorte 1","sorte 3"]},
      {n: 2, nom: "Norme", axes: ["sorte 2"], exemple: "u⃗(6 ; 8) ; ‖u⃗‖ = □", graine: 2}
    ],
    "G1-4": [
      {n: 1, nom: "Coefficient directeur", axes: ["sorte 0","sorte 3"]},
      {n: 2, nom: "Ordonnée à l’origine", axes: ["sorte 1"], exemple: "𝑦 = 5𝑥 + p passe par A(1 ; 1) ; p = □", graine: 4},
      {n: 3, nom: "Équation de la droite", axes: ["sorte 2"], exemple: "A(1 ; 7), B(3 ; 3) ; (AB) : 𝑦 = □𝑥 □", graine: 1}
    ],
    "S1-1": [
      {n: 1, nom: "Un terme", axes: ["sorte 0","sorte 2","sorte 3"]},
      {n: 2, nom: "La raison", axes: ["sorte 1"], exemple: "u₀ = −10 ; u₆ = −28 ; r = □", graine: 2}
    ],
    "S1-2": [
      {n: 1, nom: "Un terme", axes: ["sorte 0","sorte 2"]},
      {n: 2, nom: "La raison", axes: ["sorte 1"], exemple: "u₁ = 11 ; u₂ = 22 ; q = □", graine: 1}
    ],
    "S1-4": [
      {n: 1, nom: "1 + 2 + … + n", axes: ["sorte 0"]},
      {n: 2, nom: "Suite arithmétique", axes: ["sorte 1"], exemple: "6 + 10 + 14 + 18 = □", graine: 2},
      {n: 3, nom: "Suite géométrique", axes: ["sorte 2"], exemple: "1 + 3 + 9 + 27 = □", graine: 1}
    ],
    "Q1-3": [
      {n: 1, nom: "L’autre racine", axes: ["sorte 0"]},
      {n: 2, nom: "Trouver les racines", axes: ["sorte 1"], exemple: "deux racines de somme 10 et de produit 21 : □ et □", graine: 1},
      {n: 3, nom: "Écrire le trinôme", axes: ["sorte 2"], exemple: "racines −3 et 7 : 𝑥² □𝑥 □", graine: 1}
    ],
    "Q1-5": [
      {n: 1, nom: "Forme canonique", axes: ["sorte 0"]},
      {n: 2, nom: "Lire le sommet", axes: ["sorte 1"], exemple: "parabole 𝑦 = 3(𝑥 − 3)² − 2 : sommet (□ ; □)", graine: 1},
      {n: 3, nom: "Trouver le sommet", axes: ["sorte 2"], exemple: "parabole 𝑦 = 𝑥² − 2𝑥 + 10 : sommet (□ ; □)", graine: 1}
    ],
    "V1-2": [
      {n: 1, nom: "Puissances", axes: ["sorte 0","sorte 1"]},
      {n: 2, nom: "1/𝑥 et 1/𝑥²", axes: ["sorte 2"], exemple: "(4/𝑥)′ = □/𝑥²", graine: 1},
      {n: 3, nom: "Racine carrée", axes: ["sorte 3"], exemple: "(6√𝑥)′ = □/√𝑥", graine: 1}
    ],
    "V1-5": [
      {n: 1, nom: "Inverse", axes: ["sorte 0"]},
      {n: 2, nom: "Quotient", axes: ["sorte 1"], exemple: "((𝑥 + 2)/(𝑥 − 1))′ = □/(𝑥 − 1)²", graine: 2},
      {n: 3, nom: "Produit", axes: ["sorte 2"], exemple: "((𝑥 − 5)(𝑥 − 1))′ = □𝑥 □", graine: 2},
      {n: 4, nom: "Puissance", axes: ["sorte 3"], exemple: "((2𝑥 − 1)²)′ = □(2𝑥 − 1)", graine: 1}
    ],
    "V2-1": [
      {n: 1, nom: "Les règles", axes: ["sorte 0","sorte 1","sorte 2"]},
      {n: 2, nom: "Équations", axes: ["sorte 3"], exemple: "e^(4𝑥 − 2) = e^(2𝑥 + 4) ; 𝑥 = □", graine: 1}
    ],
    "V2-2": [
      {n: 1, nom: "e^(a𝑥 + b)", axes: ["sorte 0","sorte 1","sorte 3"]},
      {n: 2, nom: "Un produit", axes: ["sorte 2"], exemple: "((−2𝑥 + 5)e^(𝑥))′ = (−2𝑥 □)e^(𝑥)", graine: 1}
    ],
    "T1-1": [
      {n: 1, nom: "Convertir en radians", axes: ["sorte 0","sorte 1","sorte 3"]},
      {n: 2, nom: "Convertir en degrés", axes: ["sorte 2"], exemple: "2π/5 = □°", graine: 1}
    ],
    "W1-1": [
      {n: 1, nom: "Produit scalaire", axes: ["sorte 0"]},
      {n: 2, nom: "Norme au carré", axes: ["sorte 1"], exemple: "u⃗(4 ; −1) : ‖u⃗‖² = □", graine: 2},
      {n: 3, nom: "Orthogonaux", axes: ["sorte 2"], exemple: "u⃗(−2 ; k) · v⃗(−6 ; 4) = 0 : k = □", graine: 4}
    ],
    "W1-2": [
      {n: 1, nom: "Avec l’angle", axes: ["sorte 0"]},
      {n: 2, nom: "∥u ± v∥²", axes: ["sorte 1"], exemple: "‖u⃗‖ = 4, ‖v⃗‖ = 3, u⃗ · v⃗ = 1 : ‖u⃗ + v⃗‖² = □", graine: 1},
      {n: 3, nom: "(u + v) · (u − v)", axes: ["sorte 2"], exemple: "‖u⃗‖ = 7, ‖v⃗‖ = 6 : (u⃗ + v⃗) · (u⃗ − v⃗) = □", graine: 1}
    ],
    "W1-3": [
      {n: 1, nom: "Lire l’équation", axes: ["sorte 0"]},
      {n: 2, nom: "Trouver r²", axes: ["sorte 1"], exemple: "centre (0 ; −5), passe par A(−3 ; −6) : r² = □", graine: 1},
      {n: 3, nom: "Équation développée", axes: ["sorte 2"], exemple: "𝑥² + 𝑦² − 4𝑥 + 10𝑦 = 4 : centre (□ ; □)", graine: 2}
    ],
    "P9-1": [
      {n: 1, nom: "Augmenter, diminuer", axes: ["sorte 0"]},
      {n: 2, nom: "Retrouver la valeur de départ", axes: ["sorte 1"], exemple: "□ augmenté de 50 % = 24", graine: 1},
      {n: 3, nom: "Le taux", axes: ["sorte 2"], exemple: "De 72 à 108, c’est une hausse de □ %.", graine: 5},
      {n: 4, nom: "Deux évolutions", axes: ["sorte 3"], exemple: "+80 % puis +10 % ; taux global : □ %", graine: 1}
    ]
  };
  // Les étoiles « Problèmes » : leurs types sont écrits avec leurs histoires
  // (defi_calcul_enonces.js) ; une étoile de plus n'a rien à écrire ici.
  const PROBLEMES = typeof module === "object" && module.exports ? require("./defi_calcul_problemes.js") : racine.MATHSGO_DEFI_CALCUL_PROBLEMES;
  if (PROBLEMES) PROBLEMES.cles.forEach(cle => { TABLE[cle] = PROBLEMES.typesDe(cle).map((type, i) => ({n: i + 1, nom: type, axes: [`sorte ${i}`]})); });
  Object.values(TABLE).forEach(types => { types.forEach(t => { Object.freeze(t.axes); Object.freeze(t); }); Object.freeze(types); });
  const TYPES = Object.freeze(TABLE);
  const UNE_REGLE = Object.freeze([Object.freeze({n: 1, nom: "", axes: null})]);
  const typesDe = cle => TYPES[cle] || UNE_REGLE;
  const estDuType = (type, axes) => !type.axes || type.axes.some(axe => axes.includes(axe));
  const typeDuCalcul = (cle, axes) => typesDe(cle).find(type => estDuType(type, axes)) || null;

  // ---------------------------------------------------- les noms des onglets
  // Un mot, celui du dessin. « t3-pile » range des dessins très différents :
  // son nom se lit étoile par étoile.
  const NOMS = Object.freeze({
    "perles": "Perles", "glisse": "Glisser", "toucher": "Toucher", "bandes": "Bandes", "billes": "Billes", "jetons": "Jetons",
    "manip:carre": "Colorier", "manip:carre-op": "Colorier",
    "jetons-relatifs": "Jetons", "points": "Points", "presque-double": "Double", "carre": "Carré", "carre-op": "Carrés",
    "deux-barres": "Barres", "barres": "Barres", "barres-fois": "Barres", "bande": "Bande", "barre-droite": "Barre", "bandes-droite": "Barre",
    "tout-parts": "Barre", "parts": "Barre", "dix-fois": "Barre", "paquets": "Barre", "partage": "Barre", "fois-part": "Barre", "barre-cent": "Barre",
    "gabarit-pourcent": "Barre", "equation": "Barre", "rectangle": "Rectangle", "facteur-commun": "Rectangle", "carre-quadrille": "Carré",
    "carre-produit": "Carré", "cube": "Cube", "droite-sauts": "Droite", "droite-relatifs": "Droite", "sauts-comptes": "Droite", "droite-carres": "Droite",
    "trois-droites": "Droites", "tableau-rang": "Tableau", "tableau-fleches": "Tableau", "numeration": "Tableau", "table-produits": "Table",
    "multiples-communs": "Multiples", "arbre-facteurs": "Arbre", "chaine": "Flèches", "fois-fraction": "Flèches", "fois-fractions": "Flèches",
    "fractions-fleches": "Flèches", "decimaux-en-ligne": "En ligne", "avec-lignes": "En ligne", "facteurs": "En ligne", "termes": "En ligne",
    "fractions-chaine": "En ligne", "facteurs-relatifs": "Les signes", "relatifs-ranges": "Les signes", "parentheses": "Étapes",
    "mur-fractions": "Mur", "meme-ecart": "Écart", "escalier-puissances": "Escalier", "ligne-scientifique": "Étapes", "arrondis": "Arrondis", "litteral": "Tableau"
  });
  // « t3-pile » : le nom de ce qui s'y voit d'abord, sinon des étapes écrites.
  const PILES = Object.freeze([["jour", "Droite"], ["jours", "Droites"], ["horloge", "Horloge"], ["cadran", "Horloge"], ["cadrans", "Horloge"], ["graduee", "Droite"], ["temps", "Axe"], ["paquets", "Barre"], ["tuiles", "Tuiles"], ["aire", "Tuiles"], ["double", "Droites"], ["repere", "Repère"], ["cercle", "Cercle"], ["tableau", "Tableau"], ["grille", "Tableau"], ["cote", "Tableau"],
    ["uneBarre", "Barre"], ["barres", "Barres"], ["cent", "Carré"], ["carreX", "Carré"], ["fleches", "Flèches"], ["droite", "Droite"], ["accolade", "Accolade"], ["schema", "Barres"]]);
  // (Un schéma dit son nom : « Rectangle » pour un produit.)
  const nomDuSchema = image => (((image && image.blocs) || []).find(b => b && b.schema && b.schema.nom) || {schema: {}}).schema.nom || "";
  const nomDeLaPile = image => (image && image.nom) || nomDuSchema(image) || (((image && image.blocs) || []).some(b => b && b.image && b.image.sorte === "tableau") ? "Tableau" : "") || (PILES.find(([bloc]) => ((image && image.blocs) || []).some(b => b && (b.genre === bloc || b.type === bloc || b.t === bloc || bloc in b))) || ["", "Étapes"])[1];
  // Le même outil peut dessiner autre chose : le nom suit le dessin.
  const nomDuDessin = image => {
    if (!image) return "";
    if (image.nom) return image.nom;
    if (image.outil === "fractions-chaine") return image.carre ? "Carré" : image.barre || image.unite ? "Barre" : image.paquets ? "Paquets" : "";
    if (image.outil === "litteral") return ["aire", "tuiles", "rectangle", "produit"].includes(image.sorte) ? "Tuiles" : image.sorte === "familles" ? "En ligne" : "";
    if (image.outil === "equation") return image.sorte === "splat" ? "Flèches" : "";
    return "";
  };
  const nomDeLAide = (cle, outil, {manip = false, image = null} = {}) => (manip && NOMS[`manip:${outil}`]) || (outil === "t3-pile" ? nomDeLaPile(image) : nomDuDessin(image) || NOMS[outil] || "Schéma");
  // De la plus concrète à la plus abstraite : ce qui se compte, ce qui se
  // mesure, puis ce qui s'écrit.
  const RANGS = ["Horloge", "Perles", "Double", "Billes", "Points", "Jetons", "Pièces", "Colorier", "Bandes", "Glisser", "Toucher", "Tuiles", "Taches", "Carrés", "Carré", "Cube", "Barres", "Mur", "Barre", "Bande", "Rectangle", "Paquets", "Droites", "Droite", "Repère", "Quadrillage", "Parabole", "Courbe", "Colonnes", "Cercle", "Axe", "Tableau"];
  // (La table de 10 : sa phrase parle de dizaines, le tableau passe avant.)
  const TABLEAU_D_ABORD = ["M4-8"];
  const rangDeLAide = (nom, cle) => (nom === "Tableau" && TABLEAU_D_ABORD.includes(cle) ? -1 : RANGS.includes(nom) ? RANGS.indexOf(nom) : RANGS.length);

  // ------------------------------------------------- le point qui avance
  // `aides` : le nombre d'onglets d'aide ; le suivant est « Sans aide ».
  // `ici` : l'onglet ouvert ; `places` : où en est le point dans chacun.
  // `cartes` : « Sans aide » est une pile, une carte par cas.
  function commencer({aides, cas, seul = false, parCoeur = false, cartes = false, hasard = Math.random}) {
    return {aides, cas: cas.slice(), places: Array(aides + 1).fill(0), faux: 0, parCoeur, fauxDuCas: {}, deSuite: 0, ensemble: 0, ici: seul ? aides : 0,
      pile: cartes ? melanger(cas, hasard) : null, sues: [], revues: []};
  }
  // La phrase du type pour CE calcul. Celle de la table est écrite pour
  // l'exemple : avec ses nombres, elle ne va qu'à lui ; `phraseDuCalcul`
  // l'écrit pour les autres (« les quarts sont plus grands que les sixièmes »).
  function phraseDe(type, calcul, exemple = null) {
    if (!type.phrase || !calcul || (exemple && calcul.texte === exemple.texte)) return type.phrase || "";
    if (type.phraseDuCalcul) return type.phraseDuCalcul(calcul.texte);
    return /\d/.test(type.phrase) ? "" : type.phrase;
  }
  const estSeul = (etat, onglet = etat.ici) => onglet === etat.aides;
  const nombreDePlaces = (etat, onglet) => (estSeul(etat, onglet) ? Math.max(POINTS, etat.cas.length) : POINTS);
  // La place du point dans l'onglet ouvert ; −1 dans les autres.
  const placeDuPoint = (etat, onglet) => (onglet === etat.ici ? etat.places[onglet] : -1);
  // Le cas du prochain calcul : sans aide, celui de la place du point ; avec
  // une aide, chaque cas à son tour.
  function prochainCas(etat, dernier = null) {
    if (estSeul(etat) && etat.pile) {
      // (La carte qu'il vient de faire avec une aide : pas tout de suite.)
      if (etat.pile.length > 1 && etat.pile[0] === dernier) etat.pile.push(etat.pile.shift());
      return etat.pile[0];
    }
    const i = estSeul(etat) ? etat.places[etat.ici] : etat.cas.indexOf(dernier) + 1;
    return etat.cas[i % etat.cas.length];
  }
  // Rend vrai si le point est sorti de l'onglet, par la droite.
  function avancer(etat) {
    etat.places[etat.ici] += 1;
    if (etat.places[etat.ici] < nombreDePlaces(etat, etat.ici)) return false;
    etat.places[etat.ici] = 0;
    return true;
  }
  // (Avec une aide) Deux faux de suite à la première place : l'aide d'avant.
  function reculerAvecAide(etat) {
    if (etat.places[etat.ici] > 0) { reculer(etat); return; }
    etat.deSuite += 1;
    if (etat.deSuite < 2 || etat.ici === 0) return;
    etat.deSuite = 0;
    etat.ici -= 1;
    etat.places[etat.ici] = POINTS - 1;
  }
  const reculer = etat => { etat.places[etat.ici] = Math.max(0, etat.places[etat.ici] - 1); };
  // « On fait ensemble » (Gwenaël, 26/12/2026 : le seul bouton d'aide) : rien
  // n'est compté faux. Deux de suite, sans avoir répondu entre les deux :
  // l'aide d'avant (`proche` : la dernière aide qui dessine ce calcul, quand
  // il est sans aide). Rend vrai si l'onglet a changé.
  function fairEnsemble(etat, proche = etat.aides - 1) {
    etat.ensemble += 1;
    if (etat.ensemble < 2) return false;
    etat.ensemble = 0;
    const vers = estSeul(etat) ? proche : etat.ici - 1;
    if (vers < 0) return false;
    etat.deSuite = 0;
    etat.ici = vers;
    return true;
  }
  // ------------------------------------------------------ la pile de cartes
  function melanger(liste, hasard) {
    const l = liste.slice();
    for (let i = l.length - 1; i > 0; i -= 1) {
      const j = Math.floor(hasard() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  }
  const ECART = 3;
  // Les tables dans l'autre sens (nombre manquant, puis « ÷ » au CE2) ne sont pas des faits
  // par cœur pour le moteur, mais se récitent aussi : huit cartes, partagées entre les sortes
  // de question, chacune sur un fait différent.
  const HUIT_CARTES = ["M4-1", "M4-2", "M4-10"];
  const faitDeLaTable = c => [...(c.texte.match(/\d+/g) || []).map(Number), Number(c.reponse)].sort((a, b) => a - b).join(" ");
  // `reserve` : cas → ses calculs. Rend les cartes : carte → ses calculs.
  function cartesDe(cle, reserve, hasard = Math.random) {
    if (!HUIT_CARTES.includes(cle)) return reserve;
    const cartes = {}, pris = new Set(), sortes = Object.entries(reserve);
    sortes.forEach(([cas, calculs], rang) => {
      const combien = Math.floor((8 + sortes.length - 1 - rang) / sortes.length);
      const faits = [...new Set(calculs.map(faitDeLaTable))];
      const libres = [...melanger(faits.filter(f => !pris.has(f)), hasard), ...melanger(faits.filter(f => pris.has(f)), hasard)];
      libres.slice(0, combien).forEach((fait, i) => {
        pris.add(fait);
        cartes[`${cas} · ${i + 1}`] = calculs.filter(c => faitDeLaTable(c) === fait);
      });
    });
    return cartes;
  }
  const aDesCartes = (cle, parCoeur) => parCoeur || HUIT_CARTES.includes(cle);

  // ------------------------------------------------------ les paires à relier
  // Deux écritures d'un même nombre, à découvrir avant de les réciter : là où
  // les chiffres ne se recopient pas (3/10 = 0,3 n'en a pas besoin).
  const DES_PAIRES = ["F1-2", "F1-3", "P1-4"];
  // Rend [[« 0,75 », « 3/4 »]…] : une paire par fait, la fraction la plus simple.
  function pairesDe(cle, calculs) {
    if (!DES_PAIRES.includes(cle)) return [];
    const ecrit = c => c.texte.replace("□", String(c.reponse).replace(".", ",").replace(/^(\d)(\d{3})$/, "$1\u00a0$2"));
    const paires = new Map();
    calculs.forEach(c => {
      const cotes = ecrit(c).split("=").map(t => t.trim());
      const fraction = cotes.find(t => /^\d[\d\s]*\/\d[\d\s]*$/.test(t)), nombre = cotes.find(t => !t.includes("/"));
      if (!fraction || !nombre || nombre === "1") return;
      const bas = t => Number(t.split("/")[1].replace(/\s/g, ""));
      if (!paires.has(nombre) || bas(fraction) < bas(paires.get(nombre))) paires.set(nombre, fraction);
    });
    return [...paires];
  }
  // Les cartes qu'il lui reste à savoir (sans celles remises pour attendre).
  const resteEnPile = etat => etat.pile.filter(c => !etat.revues.includes(c)).length;
  // Juste sans rien regarder : la carte s'en va. Sinon elle repasse après
  // trois autres ; s'il n'en reste pas assez, des cartes déjà sues attendent
  // avec elle (elles ne comptent plus).
  function repondreCarte(etat, {juste, cas, aideVue, reprise}) {
    const p = etat.pile;
    if (p.includes(cas)) p.splice(p.indexOf(cas), 1);
    if (juste && !aideVue && !reprise) {
      if (etat.revues.includes(cas)) etat.revues.splice(etat.revues.indexOf(cas), 1);
      else etat.sues.push(cas);
      return resteEnPile(etat) ? "suivant" : "fini";
    }
    // (Une carte déjà sue, ratée quand elle repasse, est à savoir de nouveau.)
    if (etat.revues.includes(cas)) etat.revues.splice(etat.revues.indexOf(cas), 1);
    if (etat.sues.includes(cas)) etat.sues.splice(etat.sues.indexOf(cas), 1);
    etat.sues.filter(c => !p.includes(c)).slice(0, Math.max(0, ECART - p.length)).forEach(c => { p.push(c); etat.revues.push(c); });
    p.splice(ECART, 0, cas);
    if (juste) return "suivant";
    etat.fauxDuCas[cas] = (etat.fauxDuCas[cas] || 0) + 1;
    return etat.fauxDuCas[cas] >= FAUX_PERMIS ? "arret" : "aide";
  }
  // Une réponse. `aideVue` : il a regardé une aide pendant ce calcul ;
  // `reprise` : le calcul raté sans aide, refait avec l'aide.
  // Rend ce qui suit : "suivant" (un nouveau calcul), "aide" (le même calcul,
  // avec l'aide), "fini" (le type est réussi) ou "arret" (trop de faux).
  function repondre(etat, {juste, cas = null, aideVue = false, reprise = false}) {
    etat.ensemble = 0;
    if (estSeul(etat) && etat.pile) return repondreCarte(etat, {juste, cas, aideVue, reprise});
    if (estSeul(etat)) {
      if (juste) return !aideVue && !reprise && avancer(etat) ? "fini" : "suivant";
      reculer(etat);
      // (Par cœur : les faux se comptent fait par fait.)
      etat.faux += 1;
      etat.fauxDuCas[cas] = (etat.fauxDuCas[cas] || 0) + 1;
      return (etat.parCoeur ? etat.fauxDuCas[cas] : etat.faux) >= FAUX_PERMIS ? "arret" : "aide";
    }
    // Le calcul refait ne fait pas bouger le point : retour à « Sans aide ».
    if (reprise) { etat.ici = etat.aides; return "suivant"; }
    if (!juste) { reculerAvecAide(etat); return "suivant"; }
    etat.deSuite = 0;
    if (avancer(etat)) etat.ici += 1;
    return "suivant";
  }

  // --------------------------------------------------- les marques de la liste
  // Un compteur par type, qui ne fait que monter : 0 rien, impair ✓, pair « à
  // revoir ». Deux appareils se réunissent en gardant le plus grand.
  const marqueDe = compteur => (!compteur ? "" : compteur % 2 ? "ok" : "revoir");
  function marquer(compteur, marque) {
    const c = compteur || 0;
    if (marqueDe(c) === marque) return c;
    return marque === "ok" ? c + 1 : c === 0 ? 2 : c + 1;
  }
  // « Commencer » : les types à revoir d'abord, puis ceux jamais réussis ;
  // `sauf` : celui qu'il vient de rater passe après les autres.
  function aProposer(types, compteurs, sauf = null) {
    const de = m => types.filter(t => marqueDe(compteurs[t.n]) === m);
    const file = [...de("revoir"), ...de("")];
    return file.find(t => t.n !== sauf) || file[0] || null;
  }
  // « Je tente » : un type est réussi si tous ses calculs sont justes ; un
  // type que le tirage n'a pas posé garde sa marque.
  function marquerTentative(cle, compteurs, reponses) {
    const apres = Object.assign({}, compteurs);
    typesDe(cle).forEach(type => {
      const siens = reponses.filter(r => typeDuCalcul(cle, r.axes) === type);
      if (siens.length) apres[type.n] = marquer(apres[type.n], siens.every(r => r.juste) ? "ok" : "revoir");
    });
    return apres;
  }

  const API = Object.freeze({POINTS, FAUX_PERMIS, TYPES, typesDe, estDuType, typeDuCalcul, nomDeLAide, rangDeLAide, commencer, estSeul, nombreDePlaces, placeDuPoint, resteEnPile, aDesCartes, cartesDe, pairesDe, melanger, prochainCas, phraseDe, repondre, fairEnsemble, marqueDe, marquer, aProposer, marquerTentative});
  if (typeof module === "object" && module.exports) module.exports = API;
  else racine.MATHSGO_DEFI_CALCUL_TYPES = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
