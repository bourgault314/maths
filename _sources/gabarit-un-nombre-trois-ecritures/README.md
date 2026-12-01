# Gabarit « Un nombre, trois écritures » (2 pages A4 paysage, à plastifier)

Trois droites alignées — fractions, décimaux, pourcentages — avec le même 0 et le même 1 :
deux écritures qui tombent sur la même verticale désignent le même nombre.

- recto : de 0 à 3, graduées en dixièmes (pointillés aux entiers) ;
- verso : de 0 à 1, graduées en centièmes (pointillés aux dixièmes).
- sur chaque page, un rectangle vide de 0 à 1 posé au-dessus des droites (pas collé), relié à 0 et à 1
  par des pointillés : on le partage au feutre (en 2, en 4, en 5…) puis on descend le bout de la part sur les droites.

Usage en classe : un gabarit A3 plastifié par groupe, on y écrit au feutre effaçable.

## Fichiers

- `render.py` — la source modifiable : réglages en tête (titre, pages, écarts, tailles),
  puis le dessin. Il écrit `gabarit_un_nombre_trois_ecritures.html` (source lisible) et le PDF public
  `outils/fractions/gabarit_un_nombre_trois_ecritures.pdf`.
- `gabarit_un_nombre_trois_ecritures.html` — produit par `render.py` (ne pas le modifier à la main).

## Régénérer le PDF

`python3 _sources/gabarit-un-nombre-trois-ecritures/render.py` (Playwright + Chromium).
Police DejaVu Sans, celle des fiches de cours : rendre sous Linux, comme les livrets SPLAT!.

## Pied de page

Choix de l'auteur pour ce gabarit : pied centré des fiches de cours (symbole M,
`mathsgo.re · CC BY-NC-SA 4.0`) et « à plastifier » en haut à droite.
