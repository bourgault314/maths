# Épreuves de soroban à imprimer — le barème (26/12/2026)

Le moteur est `outils/calcul_mental/epreuves_soroban_core.js`. Rien n'est
enregistré, ni sur l'appareil ni sur un serveur.

## Ce qui vient du Japon (日本珠算連盟, shuzan.jp)

Un seul système, celui d'Anzan. Lu sur https://www.shuzan.jp/kentei/shuzan/,
https://www.shuzan.jp/kentei/anzan/ et sur les feuilles modèles
(`/kentei/mihon/shu-*.pdf` et `an-*.pdf`).

- **Avec le soroban** : 10 colonnes. Nombres par colonne et chiffres : 10e et 9e
  5 × 2, 8e 8 × 2, 7e 10 × 2, 6e 3 chiffres, 5e 4, 4e 5, pré-3e 5 puis 6, 3e 6,
  pré-2e 7, 2e 8, pré-1er 9, 1er 10. Soustractions dans les colonnes 3, 5, 7 et 9
  seulement (1 au 10e et au 9e, 2 au 8e, 3 au 7e, 4 ensuite), jamais dans les deux
  premières lignes ni la dernière.
- **Multiplications**, chiffres des deux nombres ensemble : 3, 3, 4, 4, 5, 6, 7, 7,
  7, 8, 9, 10, 11. **Divisions**, diviseur et résultat : à partir du 8e, 3, 4, 4, 5,
  6, 6, 6, 7, 8, 9, 10.
- **Virgules** à partir du pré-3e. Les dix premiers calculs s'arrondissent au
  millième, les dix derniers, en argent, à l'unité (ici, l'euro).
- **Temps et points** : 20 min, 200 points, réussi à 60 (10e) ou 120 (9e à 7e) ;
  30 min, 300 points, réussi à 210 (6e à 4e) puis 240.
- **De tête** : 12 min, 500 points, réussi à 400. Du 10e au 7e, la même feuille de
  50 colonnes, réussie à 250, 300, 350 et 400.

## Ce qui est à nous

- **Les problèmes**, à partir du pré-3e. L'autre grande fédération (全珠連) les
  propose en option à ce niveau. Le temps (15 min), les points (10 chacun) et
  les textes sont les nôtres : une feuille à part, hors de l'épreuve.
- **Pré-1er de tête** : les soustractions des colonnes de dix nombres sont
  supposées, comme au 1er ; la feuille modèle n'a pas été relue.
- La mise en page et le numéro de feuille.

## Règles à tenir

- **Un numéro donne toujours la même feuille** : un professeur peut réimprimer un
  corrigé plus tard. Toute retouche du tirage change les feuilles déjà
  imprimées ; `tests/epreuves-soroban.test.mjs` en garde l'empreinte.
- Les virgules sont des entiers (BigInt), jamais des nombres flottants. Un
  résultat qui tombe pile au milieu de deux arrondis est refusé.
- On écrit « soroban », jamais « boulier » (demande de Gwenaël).
