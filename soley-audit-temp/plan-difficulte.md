# Solèy : plan de difficulté pour tout le jeu

Dec 19, 2026 · @Gwenael Bourgault

## En bref

Solèy apprend bien (lagon, canne, pitons) mais fait de moins en moins chercher ensuite : de la forêt à Mafate, 3 niveaux sur 46 offrent de vrais choix. Trois causes mesurées : la boîte contient exactement la solution (48 niveaux sur 73), les fruits sont sur le chemin gagnant (30 niveaux) et quatre niveaux ont la même solution case pour case.

Recommandation : garder chaque niveau facile qui fait apprendre, et construire au-dessus trois couches. **Gagner** reste accessible à tous. **Tous les fruits** demande une vraie recherche, de parcours ou de fractions. **Le défi** de fin de monde mélange les notions de plusieurs mondes. On commence par « Le grand marché » (prêt, tests verts), puis les tunnels, qui deviennent le monde des mélanges.

## Comment l’original crée la difficulté

Tes 9 paquets de captures de Refraction (13 au 19/08, BIBLIOTHEQUE-IDEES.md) montrent six leviers. Aucun n’invente de nouvelle notion : il fait chercher avec ce qu’on sait déjà.

| Levier | Ce que fait l’original | Idées |
| --- | --- | --- |
| Boîte avec du surplus | Dès le niveau 2, plus de pièces que nécessaire, y compris des pièges de calcul (un ÷3 quand il faut des demis) | 1, 18 |
| Le trésor hors du chemin | Gagner est facile ; la pièce à ramasser demande un autre plan, et parfois une fraction précise | 11, 12, 32 |
| Sculpter l’espace | Couloirs qui éliminent les cases, tour du plateau, chambre close, autoroute du bord | 19, 25, 33 |
| Plusieurs sources | Quel soleil sert quelle case : c’est le casse-tête ; parfois un soleil ne sert à rien | 23, 26, 35, 36 |
| Gaspiller exprès | La part perdue devient le trésor, le rayon sacrifié, jeter la moitié du soleil d’entrée | 21, 27, 30 |
| Superposer | Un niveau dur empile 3 à 7 idées connues (3:5 « Double Cross », celui qui t’a le plus résisté) | 34 |

Deux règles de rythme reviennent : chaque notion arrive d’abord dans un niveau simple (idée 29), et la difficulté forte vit dans la couche facultative, pas dans la victoire (idée 32). L’original n’a ni addition, ni loupe, ni passe étroite, ni écritures décimales : pour ces notions, Solèy doit inventer ses propres difficultés.

## Où en est Solèy aujourd’hui

Mesure du 19/12 sur les 73 niveaux, avec le solveur du jeu, relue par Codex. L’image complète, niveau par niveau, est dans le projet (soley-audit/niveaux-recherche/bilan-73-niveaux.png).

| Monde | Simples exprès | Vrais choix | Un point à revoir | Risque fort de résolution mécanique |
| --- | --- | --- | --- | --- |
| Lagon | 6 | 4 | 1 | 0 |
| Canne | 4 | 4 | 1 | 0 |
| Pitons | 3 | 3 | 1 | 0 |
| Forêt | 3 | 1 | 2 | 2 |
| Volcan | 2 | 1 | 3 | 1 |
| Soleils | 2 | 0 | 4 | 2 |
| Marché | 3 | 0 | 0 | 3 |
| Tunnels | 2 | 0 | 0 | 5 |
| Mafate | 0 | 1 | 4 | 1 |

Les 4 défis (Cinq sixièmes, Les douzièmes, Le grand réseau, Le sommet) sont hors de ce tableau.

Ce qui manque, dans l’ordre de gravité :

1. **Les fruits montrent le chemin.** Dans 30 niveaux, la route qui gagne ramasse tout. Le fruit sert de balise au lieu d’être un trésor.
2. **La boîte donne la réponse.** 48 niveaux n’ont aucune pièce de calcul en trop. Et les rares pièges se voient tout de suite (un ÷3 quand on veut des quarts).
3. **Des niveaux se répètent.** Trois quarts, Un et demi, L’étiquette 0,75 et Remise de 25 % ont la même solution, case pour case ; Écritures décimales reprend le plateau de Trois écritures.
4. **Les tunnels sont des couloirs.** Une seule route, que des miroirs en trop : on suit la galerie, on ne pense pas aux fractions.
5. **Pas de niveau qui mélange les mondes.** Chaque monde garde sa notion pour lui ; rien ne demande d’additionner ET de comparer ET de lire un pourcentage dans le même plateau.

## Nos propres difficultés à inventer

Quinze types de recherche, rangés en quatre familles (les trois derniers viennent de toi). Chacun utilise des pièces qui existent déjà ; aucun ne demande de nouvelle mécanique au moteur, sauf mention.

### Recherche mathématique : il faut calculer avant de poser

1. **Le budget exact.** Le soleil vaut 1 et les cases demandent 1/2, 1/3 et 1/6 : rien ne doit se perdre. L’élève doit trouver comment 1 se découpe en 1/2 + 1/3 + 1/6 avant de poser quoi que ce soit.
2. **Plusieurs façons d’écrire la même part.** 3/4 = 1/2 + 1/4 = 1/4 × 3. La boîte offre les deux chemins ; un seul tient sur le plateau à cause des roches ou des passes.
3. **Le piège qui commence bien.** Le leurre lance un plan crédible et échoue pour une raison qu’on peut expliquer. Exemples vérifiés par Codex : couper en 3 parce qu’il y a 3 cases (Le grand marché) ; 2/3 passe sous les passes mais ne refait pas 1 (Les demi-tunnels) ; fabriquer 3/4 au mauvais endroit et obtenir 3/4 + 1/2 = 5/4 (L’impasse aux letchis).
4. **Le soleil qui ne vaut pas 1.** Un soleil de 2/3 ou de 3/2 : il faut calculer ce qu’il donne une fois coupé, au lieu de reconnaître un dessin connu.
5. **La case à remplir avec deux soleils.** Deux soleils de valeurs différentes, une case à 5/6 : lequel couper, lequel garder entier ?
6. **Comparer avant de passer.** Plusieurs rayons arrivent devant une passe étroite ; un seul doit la franchir. Il faut savoir lequel est assez fin (1/3 ou 1/4 ? 2/3 ou 3/4 ?).

### Recherche de parcours : il faut organiser l’espace

7. **La galerie latérale.** Dans un couloir, une poche cachée qu’on n’atteint qu’en détournant une partie du rayon.
8. **Le croisement obligé.** Deux rayons doivent se croiser sans se gêner pour atteindre des cases inversées.
9. **Le rayon sacrifié.** Le fruit se cueille par un rayon qui meurt juste après ; l’élève croit d’abord que ce chemin est inutile.

### Les fruits qui se méritent : la couche tout ramasser

10. **Le fruit hors du chemin.** Gagner ne le ramasse jamais. Il faut un autre plan, plus long ou plus malin.
11. **Le fruit à valeur partout.** Un letchi 1/6 ne se cueille qu’avec un rayon de 1/6 : la collection devient un exercice de fabrication de fractions. Aujourd’hui, seule la canne l’utilise.
12. **Le fruit au mauvais endroit.** Le fruit est sur un rayon que la solution normale n’a aucune raison de créer, par exemple derrière la part qu’on jette.

### Tes idées du 19/12 : la combinaison unique

Ton constat : les passes (les briques « ≤ ») et les additions n’ont jamais fait chercher une combinaison. Il y avait toujours un seul choix. Trois types nouveaux en découlent, et ce sont eux que je mettrais en tête :

13. **Les passes qui font comparer.** Plusieurs rayons de valeurs proches arrivent (1/2, 2/3, 3/4, 1/3…) devant des passes « ≤ 1/2 » ou « ≤ 2/3 ». Une seule répartition fait passer chaque rayon au bon endroit. Il faut comparer 2/3 et 3/4 pour de vrai, pas seulement voir que 1 est trop gros.
14. **Plusieurs combinaisons, une seule juste.** La boîte permet de fabriquer plusieurs sommes : 2/3 + 1/2, 1/3 + 1/2, 2/3 + 1/4… Une seule donne la case, par exemple 7/6, ou une écriture décimale comme 1,25 = 1 + 1/4 ou 0,75 = 1/2 + 1/4. L’élève doit calculer chaque somme avant de choisir.
15. **L’économie de briques.** Pour faire 2/3 avec un soleil de 2 : couper en 2, puis chaque moitié en 3, et recoller (3 pièces) ? Ou couper le 2 en 3 directement (1 pièce) ? La boîte est juste assez fournie pour que seule la version économe laisse une pièce pour l’autre case. On fait chercher le calcul le plus malin.

Ces trois types se combinent avec les écritures du marché (une case affichée 0,75 ou 125 %), avec la loupe (×2, ×3) et avec les soleils qui ne valent pas 1.

### Les mondes mélangés

Un plateau peut demander plusieurs notions à la fois : une case écrite 0,75 qu’il faut remplir avec une lentille (marché + forêt), une passe qui ne laisse passer que les rayons ≤ 25 % (pitons + marché ; afficher la passe en % est un petit ajout au moteur), un soleil de 3/2 et une loupe (soleils + volcan). Les tunnels, aujourd’hui « Révisions » sans rien de nouveau, deviennent le monde des mélanges : chaque niveau croise deux mondes déjà joués. Mafate reste le monde expert, avec des mélanges de trois notions.

## La règle des trois couches et le gabarit d’un monde

Chaque niveau d’entraînement a trois couches, comme dans l’original, que tu avais aimé : « tout finir, ça allait, mais avoir les fruits, c’était dur ».

| Couche | Petit soleil | Pour qui | Ce qui la rend dure |
| --- | --- | --- | --- |
| Gagner | ☀ | Tous les élèves | Rien de caché : la notion du monde, appliquée une fois |
| Tous les fruits | ☀☀ | Ceux qui cherchent | Un fruit hors du chemin ou à valeur ; jamais une balise |
| Pièces minimales | ☀☀☀ | Les experts | Trouver le plan le plus court, souvent différent de celui des fruits |

Règles pour les fruits, à partir de maintenant :

- un fruit n’est jamais posé sur un rayon que **seule** la bonne solution crée : sinon il montre le chemin ;
- un fruit facile reste permis pour encourager, mais sur un rayon que tout le monde fait (juste après le soleil, par exemple) ;
- au moins un fruit par niveau d’entraînement demande un autre plan que la victoire la plus simple.

Gabarit d’un monde (7 à 10 niveaux) :

1. **Découverte** : simple, sans piège, avec cours (ne bouge pas).
2. **Entraînement 1 et 2** : la notion avec un piège qui commence bien, gagner reste court.
3. **Recherche de parcours** : espace sculpté, fruits durs.
4. **Recherche mathématique** : budget exact ou deux écritures de la même part.
5. **Mélange** : la notion du monde croisée avec celle d’un monde précédent.
6. **Défi facultatif** en fin de monde : superposition de 3 idées, sans Indice, sans compter pour ouvrir le monde suivant.

Un ajout de niveau ordinaire relève le seuil d’ouverture du monde suivant. Les niveaux de recherche les plus durs entrent donc comme défis facultatifs, et le seuil ne bouge pas.

## Le plan monde par monde

| Monde | Ce qu’on garde | Ce qu’on change | À ajouter |
| --- | --- | --- | --- |
| Lagon | Les 5 découvertes, les 4 niveaux qui font chercher | La moitié de la moitié : son fruit tombe tout seul | Rien |
| Canne | Tout (le monde le plus réussi) | Le tour du champ : un piège de calcul | Rien |
| Pitons | Les 3 cours | La crête des passes : un piège de calcul | Un niveau « comparer avant de passer » (type 6) |
| Forêt | Les découvertes Deux tiers et Trois quarts | La clairière, Le tamis : couloirs à ouvrir ; fruits de La passe étroite et Les huitièmes | Un budget exact (type 1) |
| Volcan | La loupe, Trois demis | Deux neuvièmes ; certifier le Défi du volcan | Deux écritures de la même part (3/4 = 1/4 × 3 = 1/2 + 1/4) |
| Soleils | Les deux premiers | Un et demi, Quatre tiers : casser la répétition ; Les soleils jumeaux se gagne en 2 pièces | Deux soleils pour une case (type 5) |
| Marché | Écritures décimales, Les pourcentages, L’addition du marché | Le grand marché (prêt) ; puis Remise de 25 % redessinée ; L’étiquette 0,75 en dernier (seuil serré) | Un mélange marché + pitons |
| Tunnels | Le serpent, Le prisme scellé | Les 5 couloirs : coupes à choisir et galeries latérales | Devient le monde des mélanges (un niveau par paire de mondes) |
| Mafate | Le sommet | Les verrous du cirque ; fruits de La passe de la Rivière et du Labyrinthe des remparts | Mélanges de 3 notions |

Ordre des lots, un monde à la fois, chacun montré en avant/après avant d’aller en ligne :

1. **Le grand marché** : prêt, batterie verte, attend ton oui.
2. **Réparer la mesure** : le solveur surestime les choix dans les tunnels (défaut trouvé par Codex). Sans ça, on ne peut pas juger les retouches suivantes.
3. **Tunnels pilotes** : Les demi-tunnels et L’impasse aux letchis (pièges déjà vérifiés), puis les 3 autres couloirs.
4. **Casser les répétitions** : marché et soleils.
5. **Les fruits monde par monde** : 12 niveaux prioritaires (forêt, volcan, soleils, tunnels, Mafate).
6. **Bouton Mesurer dans ton atelier** : pour que tu juges toi-même un niveau (plus courte victoire, victoire avec tous les fruits, pièges, premières poses possibles).
7. **Les nouveaux niveaux** : un de recherche par monde de la forêt à Mafate, puis les mélanges des tunnels.

## Garde-fous et questions

Garde-fous, à chaque retouche :

- les noms des niveaux ne changent pas, pour ne casser aucune sauvegarde d’élève ;
- chaque monde garde assez de niveaux « certifiés faisables » pour ouvrir le suivant (le marché n’a aucune marge aujourd’hui) ;
- le solveur vérifie qu’aucun piège ne crée un raccourci (Codex a montré qu’une loupe ×2 dans Quatre tiers ferait gagner en 2 pièces) ;
- un piège n’est jamais la dernière pièce de la boîte, et sa place varie ;
- les découvertes et les cours ne bougent pas ;
- contre-avis Codex, puis avant/après en portrait et en paysage, avant de te montrer.

Questions pour toi, à trancher au fil des lots :

- [ ] Les tunnels deviennent-ils le monde des mélanges ? (ma recommandation : oui)
- [ ] Les fruits à valeur sortent-ils de la canne pour aller partout ? (ma recommandation : oui, à partir de la forêt)
- [ ] Les niveaux de recherche les plus durs entrent-ils comme défis facultatifs, pour ne pas relever les seuils ? (ma recommandation : oui)
- [ ] Faire tester 2 ou 3 niveaux avant/après par quelques élèves, sans Indice, pour voir s’ils cherchent vraiment ?
