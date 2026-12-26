# Anzan × ÷ — le barème (26/12/2026)

La grille est dans `outils/calcul_mental/anzan_fois_core.js` (`LIGNES`). Les
multiplications et les divisions ont la même : une division est toujours une
multiplication lue à l'envers, elle tombe juste.

## Ce qui vient du Japon (日本珠算連盟, shuzan.jp)

- **Kyu** (https://www.shuzan.jp/kentei/anzan/) : une feuille de 12 minutes, 30
  multiplications, 30 divisions et des colonnes ; réussie à 400 points sur 500.
  On y compte les chiffres des deux nombres ensemble (en division : diviseur et
  résultat). 6e, 5e et 4e kyu : 3 ; 3e et 2e : 4 ; 1er : 5 ; les « pré » mêlent
  moitié-moitié. Les 3 chiffres sont des 2 × 1, les 4 du 3e kyu des 3 × 1, ceux
  du 2e kyu des 2 × 2 (feuilles modèles an-6, an-3 et an-2.pdf).
- **Dan** (https://www.shuzan.jp/kentei/dani/dani0011.html) : 60 calculs en 3
  minutes, et une feuille à part pour chaque opération. Nos 1-20 : dix 2 × 3 et
  dix 3 × 2 ; 21-40 : seize 3 × 3, deux 2 × 4, deux 4 × 2 ; 41-60 : dix 3 × 4 et
  dix 4 × 3. Même chose en division (diviseur et résultat). `FEUILLE` est
  exactement ce tableau.
- **Seuils des dan** : 100 points sur 300 au 1er dan, puis 20 de plus par dan
  jusqu'à 260 au 9e, et 290 au 10e, soit 20, 24, … 52 et 58 justes sur 60. Lus
  sur https://www.kani-math.com/anzan-kentei/dan, qui cite la fédération ; pas
  retrouvés sur le site officiel.

## Ce qui est à nous

- **10e à 7e kyu** (« Les bases ») : au Japon, ces grades n'ont ni × ni ÷. Ici,
  ils mènent des tables au 2 chiffres × 1 chiffre, une difficulté à la fois.
- **Les étapes** et leurs temps. La dernière étape des 6e, pré-3e, 3e, pré-2e,
  2e, pré-1er et 1er kyu dure 70 s pour dix calculs : × et ÷ font 300 des 500
  points, donc à peu près 7 des 12 minutes pour 60 calculs. Le Japon demande les
  mêmes nombres aux 6e, 5e et 4e kyu ; ici, on va plus vite de l'un à l'autre
  (70, 60, 50 s).
- **8 sur 10** pour une étape de kyu : les 80 % japonais.
- **« Passer »**, sur la feuille des dan seulement : sur le papier, on saute un
  calcul trop long.

## Règles à tenir

- Le **numéro** d'une étape ne change jamais (grade × 100 + 10, 20, 30…). Une
  étape ajoutée entre deux autres prend un numéro entre les deux : personne ne
  perd ce qu'il a réussi, et rien n'est à convertir.
- Le texte d'une étape est vrai pour CHACUN de ses calculs
  (`tests/anzan-fois.test.mjs` réécrit les promesses et tire des milliers de
  séries).
