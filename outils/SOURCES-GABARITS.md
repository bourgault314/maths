# Sources et signature des PDF imprimables

Ce document est l'inventaire technique des 54 PDF publics de maths&go.

## Référence graphique

- Logo maître : `assets/img/mathsgo-logo.png`
- Copie optimisée pour les surimpressions PDF :
  `assets/img/mathsgo-logo-print.png`
- Logo de l'IREMI de La Réunion : `assets/img/logos/irem/logo-print.png` (le nom du fichier garde `irem`)
- Adresse imprimée : `mathsgo.re`
- Gabarit sans en-tête : mention d’usage à gauche, signature compacte à droite.
- Gabarits plastifiables publics : « Gabarit plastifiable » à gauche ; petit symbole M (5,5 mm)
  suivi de `mathsgo.re` à droite ;
  licence existante conservée au centre, plus discrète.
- Fiche avec en-tête : logo en haut à droite et adresse seule en pied.
- Anciennes variantes avec la baseline « Manipuler • Comprendre • Progresser » :
  interdites dans les PDF publics.

## Périmètre des gabarits plastifiables

Le catalogue publie 26 gabarits PDF plastifiables. Le fichier historique
`addition-posee/gabarit-addition-posee.pdf` est une copie technique du gabarit
d'addition décimale : il est régénéré lui aussi pour préserver les anciens
liens, mais ne constitue pas un 27e gabarit. Les deux outils HTML de construction
de gabarits d'angles ne font pas partie de ce lot.

Depuis le 25 septembre 2026, les 25 gabarits plastifiables de ce lot portent uniquement
le petit symbole M suivi de `mathsgo.re`. Le gabarit « Un nombre, trois écritures »
(1er décembre 2026) porte, à la demande de l'auteur, le pied centré des fiches de cours :
symbole M puis `mathsgo.re · CC BY-NC-SA 4.0`, et « à plastifier » en haut à droite. Les logos des autres ressources ne sont pas modifiés.

## PDF possédant une source LaTeX

Ces 18 documents sont entièrement modifiables et recompilables :

| PDF public | Source |
|---|---|
| `angles/fiche_angles_triangles.pdf` | `angles/_fiche_angles_triangles.tex` |
| `angles/gabarit_somme_angles_triangle.pdf` | `angles/_gabarit_somme_angles_triangle.tex` |
| `fiche_reciproque_thales.pdf` | `_fiche_reciproque_thales.tex` |
| `fiche_thales_criteres_a_verifier.pdf` | `_fiche_thales_criteres_a_verifier.tex` |
| `fiche_thales_direct_a_verifier.pdf` | `_fiche_thales_direct_a_verifier.tex` |
| `gabarit_criteres_divisibilite.pdf` | `_gabarit_criteres_divisibilite.tex` |
| `gabarit_droites_graduees.pdf` | `_gabarit_droites_graduees.tex` |
| `gabarit_pourcentages_double_ligne_graduee.pdf` | `_gabarit_pourcentages_double_ligne_graduee.tex` |
| `gabarit_proportionnalite_double_ligne_graduee.pdf` | `_gabarit_proportionnalite_double_ligne_graduee.tex` |
| `gabarit_proportionnalite_tableau_sans_coefficient.pdf` | `_gabarit_proportionnalite_tableau_sans_coefficient.tex` |
| `gabarit_reperes_plan.pdf` | `_gabarit_reperes_plan.tex` |
| `gabarits_enquetes_additive.pdf` | `_gabarits_enquetes_additive.tex` |
| `gabarits_enquetes_multiplicative.pdf` | `_gabarits_enquetes_multiplicative.tex` |
| `gabarits_pourcentages.pdf` | `_gabarits_pourcentages.tex` |
| `gabarits_proportionnalite_tableaux.pdf` | `_gabarits_proportionnalite_tableaux.tex` |
| `gabarit_reciproque_pythagore.pdf` | `_gabarit_reciproque_pythagore.tex` |
| `multiples_et_fractions_d_une_quantite.pdf` | `_multiples_et_fractions_d_une_quantite.tex` |
| `pythabarre_recto_verso.pdf` | `_pythabarre_recto_verso.tex` |

Pour les recompiler, depuis la racine du dépôt :

```bash
bash scripts/compiler-gabarits.sh
```

Cette commande régénère également `gabarits_partage_equitable_2_3_4_5.pdf`
ainsi que les six gabarits d'opérations posées produits en Python.
Ce document n'a pas de source éditable : son PDF d'origine est conservé dans
`_source_gabarits_partage_equitable.pdf`, puis la signature publique est créée
par `scripts/uniformiser-signature-pdf.py`.

## PDF possédant une source HTML

Ces documents sont écrits en HTML + CSS, puis imprimés en PDF par Chromium :

| PDF public | Source |
|---|---|
| `cours_criteres_divisibilite.pdf` | `../_sources/cours-criteres-divisibilite/cours_criteres_divisibilite.html` |
| `fractions/gabarit_un_nombre_trois_ecritures.pdf` | `../_sources/gabarit-un-nombre-trois-ecritures/render.py` |
| `tuiles_algebriques/livret_litteral_vert_rouge.pdf` | `../_sources/livret-litteral/livret_litteral.html` |
| `tuiles_algebriques/livret_litteral_blanc_gris.pdf` | `../_sources/livret-litteral/livret_litteral.html` |

Le texte se modifie directement dans le HTML. Pour régénérer les PDF :

```bash
python3 _sources/cours-criteres-divisibilite/render.py
python3 _sources/gabarit-un-nombre-trois-ecritures/render.py
python3 _sources/livret-litteral/render.py
```

Le livret « Calcul littéral » (31 pages) sort en deux versions depuis la même source :
tuiles vertes et rouges (les couleurs de l'appli) et tuiles blanches et grises.
Son `render.py` refait d'abord tous les calculs du livret (`verifier_calculs.py`),
puis s'arrête si une police manque ou si quelque chose déborde d'une page.
Il remplace depuis le 6 novembre 2026 l'ancien livret sans source, qui existait aussi
en bleu et jaune et en couleurs Mathigon : ces deux versions ont été retirées du site.

La signature `mathsgo.re · CC BY-NC-SA 4.0` est écrite dans le HTML lui-même : elle
survit à une régénération, sans repasser par `scripts/ajouter-licence-pdf.py`.

## PDF sans source exacte

Les 10 documents suivants ne possèdent pas de code permettant de modifier leur
contenu pédagogique :

- les trois `detective_des_grandeurs_*.pdf` ;
- `fractions/gabarits_fractions.pdf` ;
- `fractions_multiples_problemes.pdf` ;
- les quatre PDF de `nombres_relatifs/` ;
- `pourcentages_recherche.pdf`.

Leur signature peut néanmoins être remise à jour après import d'un nouveau PDF :

```bash
bash scripts/uniformiser-pdf-sans-source.sh
```

Ce traitement se fait en place. Il doit être lancé sur un PDF d'origine nouvellement
importé, et non à chaque compilation générale.

## PDF possédant des sources Python et JSON

Le livret `chat-cest-toi-le-chat.pdf` et sa variante
`chat-cest-toi-le-chat-cartes-compactes.pdf` sont entièrement modifiables. Le
premier propose quatre grandes cartes par page ; le second, huit cartes portrait
sur une feuille A4 paysage. Leurs sources sont conservées dans
`../_sources/chat-le-chat/` : modèle du jeu, données des 20 séries, générateurs et
vérification exhaustive. La procédure de régénération est décrite dans le
`README.md` de ce dossier. Une publication ordinaire réutilise les PDF déjà
validés sans exécuter cette chaîne.

## Gabarits possédant une source Python

Les deux gabarits de division sont produits par un même générateur ReportLab :

| PDF public | Source |
|---|---|
| `division-posee/gabarit-division-euclidienne.pdf` | `division-posee/_generer_gabarits.py` |
| `division-posee/gabarit-division-decimale.pdf` | `division-posee/_generer_gabarits.py` |

Pour les régénérer depuis la racine du dépôt :

```bash
python3 outils/division-posee/_generer_gabarits.py
```

Le script utilise le logo canonique d’impression et écrit directement la
signature `mathsgo.re · CC BY-NC-SA 4.0` dans chaque page.

Les deux gabarits d’addition sont également produits par un même générateur
ReportLab. L’ancienne adresse du gabarit reste une copie du gabarit décimal pour
ne pas casser les liens déjà partagés :

| PDF public | Source |
|---|---|
| `addition-posee/gabarit-addition-entiere.pdf` | `addition-posee/_generer_gabarit.py` |
| `addition-posee/gabarit-addition-decimale.pdf` | `addition-posee/_generer_gabarit.py` |
| `addition-posee/gabarit-addition-posee.pdf` | copie de compatibilité produite par `addition-posee/_generer_gabarit.py` |

Pour les régénérer depuis la racine du dépôt :

```bash
python3 outils/addition-posee/_generer_gabarit.py
```

Les deux gabarits de soustraction sont produits de la même manière :

| PDF public | Source |
|---|---|
| `soustraction-posee/gabarit-soustraction-entiere.pdf` | `soustraction-posee/_generer_gabarit.py` |
| `soustraction-posee/gabarit-soustraction-decimale.pdf` | `soustraction-posee/_generer_gabarit.py` |

```bash
python3 outils/soustraction-posee/_generer_gabarit.py
```

## Fiches imprimées directement depuis un outil

Les quatorze fiches `plateaux_manipulation/fiches_moulin/moulin-pythagore-<clé>.pdf`
n'ont pas de mise en page propre : elles sont **imprimées depuis le plateau**
`plateaux_manipulation/moulin_pythagore.html`, dont le bouton « Fiche »
fabrique déjà les cinq pages (les deux moulins à découper, le bilan,
l'application chiffrée, les moulins vides, les mini-moulins). La source de la
fiche est donc le plateau lui-même, et il n'existe pas de seconde version à
tenir à jour.

Le script de génération et sa procédure sont dans
`../_sources/moulin-pythagore/` :

```bash
node _sources/moulin-pythagore/generer_fiches.mjs
```

Il écrit aussi les miniatures `assets/img/thumbnails/pythagore/moulin-fiche-*.png`
(+ `.webp`) et la miniature du catalogue `moulin-fiches-catalogue.png`. La liste
des découpages est lue dans le menu du plateau, pas recopiée. Ces fiches portent
la signature `mathsgo.re · CC BY-NC-SA 4.0` et le logo en haut à droite parce que
le plateau les dessine ainsi.

**Police.** La fiche déclare elle-même sa police (`assets/fonts/Poppins-*.woff2`)
au lieu d'emprunter celle du poste. Sans cela, chaque machine imprimerait dans
la sienne — un poste Windows en Segoe UI, un serveur Linux en DejaVu Sans — et
les fiches changeraient toutes d'allure au moindre passage du générateur, sans
qu'une ligne de contenu ait bougé. Le script s'arrête si la police ne se charge
pas, plutôt que de produire des PDF dans une autre police.

Ces PDF ne sont pas déclarés un par un dans le catalogue : ils sont réunis
par la page `plateaux_manipulation/moulin_pythagore_fiches.html`, seule entrée
publique, comme le fait déjà `chat/index.html` pour ses cartes.

## Ressource projetée possédant des sources Python et JSON

L'activité collective `chat-cest-toi-le-chat-projection.html` est générée depuis
le même dossier `../_sources/chat-le-chat/`. Le fichier `projection_cases.json`
contient l'exemple guidé et les défis projetés ; `gen_projection.py` construit la
page publique à partir de ces données. Chaque élève peut chercher depuis sa
place, avant une vérification collective des quatre cartes. La procédure de
régénération et de contrôle est décrite dans le `README.md` du dossier source.

## Classement public

Les PDF sont tous déclarés dans `assets/js/catalogue-refonte-data.js` et dans
`sitemap.xml`. Leur classement visible se fait par domaine et notion dans le
catalogue ; leur chemin physique historique n'a pas été déplacé afin de préserver
les liens publics existants.

Le symbole compact utilise `assets/img/logos/mathsgo/m-print.png`, dérivé de `m.svg`.
