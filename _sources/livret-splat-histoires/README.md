# Les histoires de SPLAT! — les sources des trois livrets

Les problèmes de SPLAT! écrits en histoires : trois livrets (parties 1 à 3, fiches H1 à H15),
chacun avec trois corrigés (schéma avec « ? », schéma avec une lettre, en équations). Sur le site :
`outils/livrets_splat.html`, la 7e entrée, sous les six mondes (`#histoires`).

**Ouvertes à tous le 29/11/2026** (lot de publication, après l'audit Codex du 29/11 et les décisions de
Gwenaël). Les Histoires sont ouvertes depuis la septième entrée de la page des livrets SPLAT!, sous les six mondes.
Historique : en essai derrière la clé `?essai=1` du 15 au 17/10/2026, ouvertes du 17 au 21/10 (lot A), remises
« en préparation » (carte grisée) du 21/10 au 29/11/2026. La clé `?essai=1` ne règle plus que les mondes.

| Dossier | Sur le site | Fiches | Pages (élève) | Pages (chaque corrigé) |
|---|---|---|---|---|
| `livret-1/` | partie 1 | H1 à H5 | 8 (2 feuilles A3) | 16, dont 3 blanches avant le dos (4 feuilles A3) |
| `livret-2/` | partie 2 | H6 à H10 | 8 (2 feuilles A3) | 16, dont 3 blanches avant le dos (4 feuilles A3) |
| `livret-3/` | partie 3 | H11 à H15 | 12 (3 feuilles A3) | 16, dont 1 blanche avant le dos (4 feuilles A3) |

Chaque dossier a son README (ce qui est propre au livret) ; la fabrication commune (la carte
cachée de chaque problème, l'habillage, les contrôles du rendu, `fonts.conf`) est décrite dans
`livret-1/README.md`. `tout.js`, commun aux trois : le dessin du corrigé des problèmes « on cherche le
tout » (4.2, 6.2, 13.2 — 17/10/2026), qui n'ont pas de carte.

**Lot A (17/10/2026, après l'audit du 17/10)** : textes précisés (« même valeur », 9.2 la frise, H5 en
masses et en longueurs…), un problème « on cherche le tout » par livret, « Je vérifie » qui vérifie aussi
chaque indice, plus aucune écriture de corrigé sous 4,5 pt.

**Lot B « énoncés » (21/10/2026, après l'audit Codex du 21/10, décisions de Gwenaël)** : énoncés retouchés, textes
aussi courts (nombres, cartes et graines inchangés) : 1.4 (futsal), 5.2, 14.2 et 15.2 (« Tous les sacs d’une même sorte
ont la même masse. »), 8.4 (20 kg de fournitures), 11.4 (« un wagon de Malo »), 12.1 (« Préparer la pâte »), 13.2 (« Son
parcours à vélo »), 14.1 (« une part de gâteau »), 15.3 (une phrase) ; H14.1 et H14.2 corrigés en **« je recopie »**
(`livret-3/corrige.js`, `__carteRecopie` ; `livret-3/graines.py`, `RECOPIE`) ; « Je vérifie » des exemples et des défis :
le total ET chaque indice. Les livrets de l'Enquête et l'outil ne changent pas (décision du 07/10).

**Lot de publication (29/11/2026, après l'audit Codex du 29/11, décisions de Gwenaël)** :
- **les trois corrigés à 2 problèmes par page**, l'un sous l'autre (comme H14 et H15) : `deux_par_page.py` et
  `deux_par_page.js`, communs aux trois livrets (le travail du 21/10, mis de côté alors, repris sur le main du jour).
  Le dessin de chaque corrigé est essayé à plusieurs largeurs (Enquête : ① et ② plus étroits ; Système : la zone des
  étapes), puis en une ou deux colonnes coupées entre deux étapes ; on garde celui qui écrit le plus gros. Puis, dans la
  page, un **plancher d'écriture** remonte ce qui reste plus petit ; le rendu s'arrête si une écriture remontée en touche
  une autre. Chaque fiche sur deux pages, « (suite) » sur la seconde ; couvertures, exemples et dos des corrigés aux mêmes
  tailles. **Chaque corrigé a 16 pages** (A4 comme à plier, des pages blanches avant le dos), soit 4 feuilles A3,
  imposées 16|1 · 2|15 · 14|3 · 4|13 · 12|5 · 6|11 · 10|7 · 8|9. Les livrets de l'élève gardent leur mise en page ;
- **le contrôle dans le PDF** : après chaque corrigé, `render.py` mesure chaque écriture du PDF de sortie à sa taille sur
  le papier (`mesure_polices.py`, appelé par `deux_par_page.controle_pdf`) et s'arrête sous **7 pt**, ou sous **8 pt** pour
  les calculs, « Je réponds » et « Je vérifie » (l'ancien seuil de 4,5 pt ne vaut plus que pour les dessins de l'élève).
  Les tailles des blocs d'une page de corrigé, contrôlées à l'écran, sont figées avant l'impression
  (`deux_par_page.JS_FIGER`) : Chromium recalculait la grille à l'impression ;
- textes (audit du 29/11) : 4.2 (les masses par sac), 9.2 (la frise démêlée), 9.4 (« Les bouteilles d’un même format
  contiennent autant d’eau. »), 11.3 (« de même valeur que ceux de Lou »), 13.2 (« Quelle est la durée totale des trois
  épreuves ? »), 15.3 (« les activités d’une même sorte ») ; réponses de 7.4 (« La partie sur la mer… ») et 12.1 (« La
  préparation de la pâte… », « préparation » dans les barres et les contrôles) ; titres de 7.4 et 12.2 (`titre1` dans
  `habillage.py`) ; résumé de H14 sur la couverture du livret 3 ; défi 2 du livret 2 (« Le don couvre la dépense… ») ;
- « Je vérifie » : la ligne du total pour 4.2, 6.2 et 13.2 ; l'ordre de l'énoncé pour 5.1, 5.3, 5.4 et 10.1 ;
- H9.1 et H9.2 : la barre dans l'ordre de l'énoncé, en deux groupes, puis « Je regroupe » (`habillage.py`, clé `regroupe`) ;
- H11 en équations : « Je retire … des deux côtés » au premier retrait (comme le monde 5) ;
- « je complète » : les trois morceaux du schéma regroupé ont la même longueur (`habit.js`, `enqueteLargeursCases`) ;
- apostrophes courbes ; `nb()` lie toujours un nombre et son unité ; le pied en `#334155` (photocopie).

**Relecture du 06/12/2026 (langue, justesse, cohérence ; décisions de Gwenaël)** — aucune erreur de calcul trouvée :
- couvertures : la tache **cache** des jetons, elle n'est pas un groupe. Livret 1 : « Les 26 élèves sont les 26 jetons :
  la tache noire cache les filles, la tache verte cache les garçons » (`livret-1/render.py` vérifie que la carte dit bien
  que la verte en cache 8 de plus) ; livret 2 : « …chaque tache cache les coquillages d’un enfant » ; livret 3 : « Chaque
  paquet est caché sous une tache… » ;
- `nb()` des trois livrets : un nombre ne se sépare plus du mot qui le suit (« 2 fois », « 3 dessins »), et un mot composé
  ne se coupe plus à son tiret (« grand‑mère », « pop‑corn », « met‑il ») ;
- 2.1 « Combien de buts chaque équipe a‑t‑elle marqués ? » ; 15.4 « Combien coûte un billet ? un pop‑corn ? un soda ? » ;
- corrigés : 7.4 « Schéma de comparaison — je remplace le volcan » et « La partie sur la mer dure donc… » ; défi 2 du
  livret 2 en « avant / maintenant » (l’histoire n’a ni matin ni soir) ; 9.1-9.2 en équations « 23 − 5 », « 86 − 6 »
  après l’équation regroupée (`habillage.py`, clé `moinsRegroupe`).

**Coups de pouce (12/12/2026)** : un PDF par partie, la carte SPLAT! cachée sous chaque problème et une phrase de
lien, sous les corrigés de la page des livrets. Sources et fabrication : `coups-de-pouce/README.md`. Les livrets et leurs
corrigés ne changent pas.

## Refaire un livret (un texte, un nombre ou une graine changés)

1. `MATHS_RACINE=<racine du dépôt> HISTOIRES_SORTIE=<dossier> python3 livret-N/render.py`
   — sous Linux, Playwright 1.56.0 et le vrai Chromium, avec le `fonts.conf` de `livret-1/README.md`.
   Le rendu s'arrête tout seul si une carte n'a plus les nombres de son énoncé, s'il reste un mot
   de l'outil dans un dessin, si une page déborde, si une police inattendue entre dans un PDF, si
   une ligne du corrigé en équations est fausse, ou si une écriture d'un corrigé est sous 7 pt (8 pt pour un calcul)
   dans le PDF.
2. `python3 publier.py N <dossier> <racine du dépôt>` : copie les 8 PDF dans `outils/` sous leur
   nom du site et refait la miniature de la couverture (png et webp).
3. Si la couverture a changé : bumper le `?v=` de sa miniature dans `outils/livrets_splat.html`.
4. Les textes des corrigés sont contrôlés à 7 pt minimum, calculs, réponses et vérifications à 8 pt minimum, à la
   taille d'impression indiquée (A4 à 100 %, ou A3 à 100 % pour le livret à plier) : `render.py` le fait sur chaque PDF ;
   à la main : `python3 mesure_polices.py <les PDF>` (PyMuPDF).

| Rendu par `render.py` | Publié dans `outils/` |
|---|---|
| `Les-histoires-de-SPLAT-livret-N.pdf` · `…-a-plier.pdf` | `livret_splat_histoires_N.pdf` · `…_a_plier.pdf` |
| `…-corrige.pdf` (schéma, « ? ») | `livret_splat_histoires_N_correction.pdf` |
| `…-corrige-lettre.pdf` (schéma, 𝑥) | `livret_splat_histoires_N_correction_lettre.pdf` |
| `…-corrige-equations.pdf` | `livret_splat_histoires_N_correction_equations.pdf` |

(et chacun son `…_a_plier.pdf`). Les trois livrets ont été rendus le 15/10/2026 sur main 980fed5
(#991) : identiques, page à page, aux PDF relus. Rendus à nouveau le 17/10/2026 sur main acc576b (#1007)
pour le lot A : comparés page à page à ceux du site, seules les pages touchées ont changé. Rendus à nouveau le 29/11/2026 sur main 2784ab9 (#1323) pour le lot de publication. Rendus à nouveau le 06/12/2026 sur main 9a2dbe7 (#1383) pour la relecture : le
rendu du main sans changement redonne les PDF du site à l’identique (livret 1, page à page), puis seules les pages touchées
ont changé. (Ce jour-là, le conteneur n’avait que le Chromium 1243 : Playwright 1.56.0 le trouve si
`/opt/pw-browsers/chromium-1194/chrome-linux` pointe vers `chromium-1243/chrome-linux64`.)
