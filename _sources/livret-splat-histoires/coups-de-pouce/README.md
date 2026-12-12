# Les histoires de SPLAT! — les coups de pouce (12/12/2026)

Pour chaque problème des trois livrets d'histoires (fiches H1 à H15), **la carte SPLAT! qui se cache sous
l'histoire** et une phrase qui fait le lien (ce que sont les jetons, ce que cache chaque tache). À donner à l'élève
qui a cherché et qui reste bloqué. Un PDF par partie : une couverture, puis une page par fiche (6 pages A4).

Sur le site : `outils/livrets_splat.html`, entrée « Les histoires de SPLAT! », le lien « 💡 Coups de pouce » sous
les corrigés de chaque partie → `outils/livret_splat_histoires_N_coups_de_pouce.pdf`.

Les livrets des histoires et leurs corrigés ne changent pas : ces scripts **lisent** `livret-N/problemes.py`,
`graines.py`, `habillage.py`, `render.py` (MONDES) et `livret-1/commun.css`.

## Refaire les trois PDF

Sous Linux, Playwright et Chromium (comme les livrets). **`system-ui` doit être DejaVu Sans** (le `fonts.conf` de
`livret-1/README.md`) : avec Inter, les mots sont mal écrits sur les taches ; `render.py` s'arrête si une autre police entre
dans un PDF. `HISTOIRES_SORTIE` : le dossier de travail.

1. `HISTOIRES_SORTIE=<dossier> python3 coups-de-pouce/tirer.py` — tire dans l'outil la carte de chaque problème
   (`graines.CARTES`, tirage direct `gen*(makeRng(graine))`, paquets de l'habillage) → `cartes.json` et `planche.png`.
2. `HISTOIRES_SORTIE=<dossier> python3 coups-de-pouce/render.py` — met en page et imprime
   `livret_splat_histoires_{1,2,3}_coups_de_pouce.pdf`, puis copier ces trois fichiers dans `outils/`.

Variables : `MATHS_RACINE` (par défaut, la racine de ce dépôt), `PORT`, `CHROMIUM` (chemin d'un Chromium, sinon
`channel="chromium"`).

## Ce que le rendu contrôle (il s'arrête sinon)

- chaque carte a les nombres de son énoncé : total, paquets visibles, valeurs cachées = celles de l'habillage
  (Enquête, Classique), total de chaque plateau (Système), équilibre et paquets (balance) ;
- chaque phrase de lien nomme toutes les taches de la carte, et seulement elles ;
- les PDF n'ont que Poppins, DejaVu Sans et SplatLettres ;
- aucune page, aucun bloc, aucun dessin ne déborde ; les titres d'en-tête tiennent sur une ligne.

## Choix

- 4.2, 6.2 et 13.2 (on y cherche le tout) : l'outil n'a pas de carte où le total est l'inconnue. Leur carte est **composée
  ici** (`TOUT`, décision de Gwenaël du 12/12/2026) : « TOTAL ? », une tache dont on dit le nombre, des indices pour les
  autres, avec les taches d'une carte de l'outil (4.1, 6.1, 13.1). Le rendu contrôle les taches, les nombres et le total.
- Les couleurs des taches sont permutées quand l'histoire nomme une couleur (`VOULU` : 3.3, 5.3, 7.2, 7.3, 8.3,
  10.2, 12.3, 12.4, 15.1) : la tache rouge cache le bâton rouge. Les nombres ne changent pas.
- Trois plateaux (10.2, 10.4, 15.4) : alignés sur une ligne, pour un dessin plus grand.
- Les phrases de lien sont dans `render.py` (`LEG`).
