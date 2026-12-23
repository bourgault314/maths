# Batterie de tests Solèy (SOLEY.md §5)

Cette batterie est OBLIGATOIRE avant tout push touchant `outils/club_maths/soley.html`.
Elle pilote un vrai navigateur (Chromium via Playwright) et s'appuie sur l'API de test
exposée par le jeu : `window.SOLEY = {openLevel, simulate, state, LV, solve(i)}`.

## Lancer

```bash
# 1. Une seule fois : installer Playwright
pip install playwright
python -m playwright install chromium

# 2. Tester la version déployée (mathsgo.re)
python tests/soley/test_soley.py

# 3. Tester la copie locale AVANT un push (serveur intégré, chemins /assets/ résolus)
python tests/soley/test_soley.py --root .
```

Code retour 0 = tout est vert. `--headed` ouvre le navigateur pour observer.

## Ce que la batterie vérifie (numérotation de SOLEY.md §5)

| # | Contrôle | Méthode |
|---|---|---|
| T1 | Cohérence des données de chaque niveau : bornes, chevauchements (soleils, cases, roches, fruits, passes, pièces scellées), outils valides, `sol` posable (outils existants, cases libres, pas de doublon), clés de sauvegarde uniques | lecture de `SOLEY.LV` dans la page |
| T2 | `solve(i)` gagne pour TOUS les niveaux | `SOLEY.solve(i).win` sur les 60 niveaux |
| T3 | Tous les fruits sont ramassés par la solution de référence | `simulate().fruits` après chaque `solve` |
| T4 | Test négatif : une passe étroite bloque un rayon trop épais (contournement du niveau « Les demi-tunnels » perdant, rayon 1/1 tronqué une demi-case avant la passe) + contrôle positif (les 1/2 traversent) | montage manuel de `state.placed` |
| T5 | Écrans réellement masqués : `getComputedStyle` sur `#home`, `#lvscreen`, `#play` au chargement puis en naviguant AU CLIC (piège de spécificité #id vs .classe) | clics réels sur `.wrow` et `.lvcard` |
| T6 | Paysage (viewport 844×390) : zéro défilement de page, plateau à gauche de la colonne, clic précis sur une case avec letterbox pris en compte (même règle de correspondance que `boardClick`), victoire de bout en bout (cinématique puis fenêtre de fin), sauvegarde locale écrite | clics réels + `mouse.click` aux coordonnées calculées |
| T7 | Zéro erreur JavaScript (exceptions non rattrapées ET `console.error`) sur l'ensemble des passes | écouteurs `pageerror` / `console` |
| T8 | Progression verrouillée (chantier 1) : seuils ⌈5/8⌉ exacts par monde (lagon à 9 niveaux → forêt à 6), accueil neuf tout fermé sauf le lagon, clic sur monde fermé sans effet + condition lisible (seuil + découvertes), déblocage après 6 réussites semées dont les 3 découvertes, étoiles sur les cartes, mode classe `?classe` (tout ouvert + badge), zéro défilement horizontal téléphone | API SOLEY + `localStorage` semé avant chargement + clics réels |
| T9 | Chantier « Comprendre » (lot 1) : « Les quatre quarts » gagne par sa `sol` (1/4 exact dans chaque maison), le point de cours s'affiche après la victoire d'une découverte (pas d'un niveau ordinaire), panneau C3 avec QUATRE rayons terminaux + carte de savoir, prédire à révélation (réponse absente avant le toucher), « Revoir » rejoue, « J'ai compris ! » mène à la fenêtre de victoire, pas de réaffichage au rejeu + « Revoir le cours » sur la carte, condition « dont ses 3 découvertes », mode classe cours compris, vieille sauvegarde sans champ `cours` chargée telle quelle, stabilité 320 px et 402 px (cours + chaînes CALC corrigées R1) | victoires réelles via `solve`, clics réels, `SOLEY.montrerCours` |

## Vérificateurs de lots : retirés le 11/11/2026

Les seize `verifier-*.mjs` comparaient le dépôt à une référence git datée pour
prouver qu'UN lot ne touchait que ce qu'il annonçait. Ils échouaient tous depuis
les lots suivants (audit des tests du 11/11/2026) : ils ont quitté le dépôt. Pour
en relire un : `git show 603f902e:tests/soley/<nom>`.

`verifier-atelier.mjs`, `verifier-decoupage.mjs`, `verifier-lot-canne.mjs`,
`verifier-lot-cours-repartis.mjs`, `verifier-lot-cueillette.mjs`,
`verifier-lot-moitie-du-quart.mjs`, `verifier-lot-niveaux-durs.mjs`,
`verifier-lot-pitons-cours.mjs`, `verifier-lot-pitons-demenagement.mjs`,
`verifier-lot-pitons-etoffage.mjs`, `verifier-lot-porte.mjs`,
`verifier-lot-recouper.mjs`, `verifier-lot-sixieme.mjs`, `verifier-lot-verite.mjs`,
`verifier-lot-vocabulaire.mjs`, `verifier-lot1-comprendre.mjs`.

Ce qui doit rester vrai du jeu est gardé par `test_soley.py` et `test_atelier.py`
(lancés par `npm run verifier:navigateur`) et par les `*.test.mjs` de Solèy.

## Mesurer la difficulté (lot du 15/08, SOLEY.md §5 point 13)

Deux familles à ne pas confondre :

```bash
# MESURER — force brute sur l'espace éclairé, rejoue simulate() du vrai moteur.
# Graines fixes : les chiffres du RAPPORT-ESSAI-NIVEAUX-DURS.md se rejouent.
# --budget est le plafond de nœuds : le rapport a mesuré à 1,6 M, le script en
# prend 400 000 par défaut. Sans lui, les niveaux marqués [BUDGET ATTEINT]
# rendent un PLANCHER (« Le grand tri » : 15 522 au lieu de 21 249).
node tests/soley/solveur-etalon.mjs --monde canne --sans-libre --budget 1600000

# PROUVER — le lot ne touche que ce qu'il annonce : un vérificateur de lot, écrit
# dans le dossier du lot (modèle : git show 603f902e:tests/soley/verifier-lot-niveaux-durs.mjs).
```

`atelier-niveaux.mjs` (carte ASCII + plans trouvés), `carte-fruits.mjs` (où poser un
fruit pour qu'il se mérite) et `tailleur-champs.mjs` (recuit local) servent à
CONCEVOIR, pas à contrôler. `semeur-champs.mjs` est gardé comme preuve d'échec :
c'est lui qui a établi qu'au-delà d'environ 40 % d'obstacles le champ interdit au
lieu d'orienter. `atelier-niveaux.mjs … --sert` dit quelles passes et quelles pièces ne
changent rien ; `jouer.cjs` ouvre un niveau ou un plateau à l'essai dans le vrai jeu, coup
par coup, avec une image. La méthode est dans `GUIDE-NIVEAUX-SOLEY.md`.

## Détails qui comptent

- Le choix de cookies « refusé » est posé dans `localStorage` AVANT le chargement :
  aucune bannière n'intercepte les clics, aucune mesure d'audience n'est déclenchée.
- La passe paysage utilise un contexte NEUF (sauvegarde vierge) : le test « Bonus
  sauvegarde » prouve que la victoire écrit bien la clé stable `monde:nom`.
- `solve(i)` déclenche la cinématique ; la batterie purge les minuteries en rouvrant
  un niveau (`openLevel`) après la série.
- Si le jeu évolue (nouvelle pièce, nouveau champ de niveau), compléter T1
  (types d'outils, champs) et relancer la batterie AVANT le push.
