# SOLEY.md — Bible du projet Solèy

> Jeu de fractions à rayons de soleil, thème Réunion, pour maths&go (mathsgo.re).
> Ce fichier est la mémoire du projet : toute session (Claude Code, Cowork, autre)
> doit le lire AVANT de toucher au code, et le mettre à jour APRÈS chaque évolution validée.
> La vision du vrai jeu est dans DESIGN-SOLEY.md ; le réservoir d'idées de niveaux
> (analyse des captures de l'original) dans BIBLIOTHEQUE-IDEES.md — tous deux à la racine.
> **Pour créer, retoucher ou juger un NIVEAU : GUIDE-NIVEAUX-SOLEY.md** (23/12/2026), qui réunit tous
> les critères de Gwenael et le catalogue des niveaux ; il l'emporte sur ce fichier en cas de désaccord.
> Agents : `.claude/agents/soley-concepteur.md` et `soley-essayeur.md`.

## 1. Règle d'or

**La source de vérité est ce dépôt.** La version en ligne = ce qui est sur `main`.
Plus jamais de fichier qui circule par chat/GPT/mail : toute modification passe par le dépôt,
sinon les versions divergent (c'est déjà arrivé une fois).

Règles maths&go qui s'appliquent (voir AGENTS.md) : ne jamais publier sans accord explicite
de Gwenael ; lire le dépôt et l'historique récent avant de modifier ; ne modifier que le
nécessaire ; tester mobile ET ordinateur ; compte rendu : problème → cause → solution →
fichiers modifiés → tests → reste à vérifier.

## 2. Le jeu en bref

- Un ou plusieurs soleils émettent des rayons (valeur 1, 2, ou une fraction : 1/2, 1/3…).
- Pièces posables : Miroir (déviation), Prisme ÷2 / ÷3 (partage égal), Lentille + (addition
  de deux rayons), Loupe ×2 / ×3 (multiplication).
- Cases créoles (cibles) : exigent une fraction EXACTE, un seul rayon par case.
- Épaisseur du rayon proportionnelle à sa valeur ; couleur selon le dénominateur réduit
  (demis orangés, tiers bleus, quarts roses, sixièmes verts, huitièmes lilas, neuvièmes cyan, douzièmes pervenche).
- Le rayon reste continu à travers les pièces (même épaisseur/couleur) et tourne NET,
  à angle droit ; le miroir est une barre à 45° orientée par son entrée/sortie
  (réflexion sèche — proposition de la collègue réalisée le 13/08, fini les tubes courbes).
- Obstacles : roches (bloquent), passes étroites `≤ f` (ne laissent passer que les rayons
  assez fins — comparaison visuelle), pièces scellées (pré-posées, indéplaçables, rivets dorés).
- Fruits péi (letchis, mangues, ananas) à ramasser en les traversant. Décoratifs pour l'instant.
- Un rayon peut se perdre (pas d'obligation de tout utiliser), sauf niveaux « rien ne se perd ».
- Victoire : cinématique (rayon qui avance segment par segment, confettis, « Lévé ! »).
- Aide à deux étages : bouton Indice → panneau « Coup de pouce » avec la scène en rayons
  (prisme qui sépare réellement en 2/3 branches, lentille qui cumule, référence « rayon entier = 1 »)
  + le calcul typographié en fractions empilées (avec mise au même dénominateur).
- Sauvegarde locale par clé stable `monde:nom-du-niveau` (survit aux ajouts de niveaux).
  Repli silencieux en mémoire si localStorage indisponible.
  Champs : `done` (réussi), `fruits` (meilleur ramassage), `pieces` (le moins de pièces en prenant TOUS les fruits).
- Progression (chantier 1 du vrai jeu, 13/08) : les mondes se MÉRITENT — un monde s'ouvre
  quand on a réussi ⌈5/8 des niveaux du monde précédent⌉ (jamais 100 %) ; condition affichée
  sur la carte du monde fermé, avec cadenas. Récompenses par niveau : les PETITS SOLEILS
  (pictogramme doré à rayons dessiné maison — jamais le caractère ★) : 1 = réussi ·
  2 = + tous les fruits (acquis d'office si le niveau n'en a pas) · 3 = tous les fruits avec au plus
  autant de pièces que la solution de référence, DANS LA MÊME PARTIE (25/12/2026, Gwenael :
  « on garde le minimum avec fruit » ; sans le fruit, 78 niveaux se gagnent en moins de pièces).
  Chaque soleil porte son nom À LA VICTOIRE et nulle part ailleurs (`nomsSoleils`, engine.js :
  « Fini », « Le fruit », « Le fruit en 5 pièces ») : ni le mot « minimum », ni phrase sur les soleils pendant
  le jeu, ni légende des soleils dans la liste (25/12/2026, Gwenael : « c'est pas clair »). Mode classe pour le professeur : `soley.html?classe` déverrouille
  tout (badge visible). Attention : une victoire jouée en mode classe s'enregistre
  sur l'appareil comme ailleurs (constat Codex 18/12, choix à trancher par Gwenael).
- Plein écran : bouton ⛶ (API fullscreen quand dispo ; sinon mode focus + astuce
  « Ajouter à l'écran d'accueil » sur iOS). Installable (manifest inline + icônes data-URI).
- Paysage : plateau pleine hauteur à gauche, barre/consigne/outils dans colonne droite.

## 3. Les mondes (état à la v6.1 côté Claude — vérifier ce qui est déployé)

| Monde | Palier | Contenu | Niveaux |
|---|---|---|---|
| Le lagon | 6e | découverte, partage égal — dont 5 niveaux-découverte (demi, tiers, quart, sixième, **recouper**), 2 défis | 13 |
| Les champs de canne | 6e | partage JOUÉ à fond : surplus, pièges, fruits à valeur, portes orientées (refonte 08/2026) — **aucune découverte** (le monde reste contournable), mais 2 points de cours `cours` (neuvième, douzième) et 1 explication d'entrée `intro` (les portes) | 9 |
| Les pitons | 6e | équivalences, comparaisons — la 1re passe du jeu s'explique ici (« Quel rayon passe ? ») ; 3 points de cours `cours` : équivalence, écritures, comparaison ; étoffé au lot pitons-1 (« Le sentier des écritures ») ; **en monde 3 depuis le lot pitons-2** (17/08) ; **refonte du 23/12/2026** : 2 niveaux d'entraînement, 5-6-7 refaits, 2 défis | 11 (dont 2 défis) |
| La forêt | 6e | additions (lentille), équivalences — dont 2 niveaux-découverte (somme, même dénominateur) ; depuis le lot pitons-2 elle accueille « La passe étroite » (le 1er niveau du jeu où la lentille est OBLIGATOIRE) et finit sur « Le tamis », son plus dur | 10 |
| Le volcan | 6e | loupes ×, fractions > 1, 1/9 | 7 |
| Les soleils | 6e | soleils multiples / fractionnaires / valeur 2 | 8 |
| Le marché | 6e | 0,5 ; 25 % ; 100 % (écritures) | 6 |
| Les tunnels | Révisions | labyrinthes denses (41-64 % de roches), esprit de l'original | 8 (dont « Le prisme scellé » et « La galerie scellée ») |
| Mafate | Expert | tout combiné, 2 soleils, grands plateaux | 7 (dont « Les verrous du cirque ») |
| La vieille usine | En plus | **à côté du chemin** (25/12/2026, voir plus bas) : des machines scellées en panne | 9 (dont 4 défis) |

**Repris le 25/12/2026** (audit « comme un grand studio », accord de Gwenael sur chaque point) :
- douze plateaux refaits, même nom : La passe étroite, Cinq sixièmes, Un et demi, Écritures décimales, La balance,
  Le tiers et le sixième, Trop gros pour passer, À chacun son soleil, La virgule sous la roche, La galerie des
  sixièmes, Les seizièmes ; « L'étiquette 0,75 » laisse la place à « Rendre la monnaie » (identifiant retiré, jamais réutilisé) ;
- cinq plateaux ajoutés : Le détour du corail, Le cœur (défis du lagon), Droit au but, L'escargot, Le chat (tunnels).
  Lagon 13, tunnels 13 ;
- `virgule:true` sur un niveau écrit ses rayons, son soleil et ses parts en nombres à virgule (`fdec`, levels.js) ;
- les passes étroites sont deux mâchoires de pierre claire à bord doré (`gateSVG`) ; le fond des tunnels est une galerie
  FROIDE (jamais de lave qui luit, règle du 18/12).

**Un monde à côté du chemin** : `aCote:'canne'` dans WORLDS (toujours en dernier). `CHEMIN` = les neuf mondes du sentier ;
le sentier, le monde en cours, « Monde suivant » et les conditions d'ouverture ne regardent que lui. L'usine s'ouvre quand
la canne est réussie et n'ouvre rien : l'élève décide s'il y va. Sur la carte, un petit point (`A_COTE`, ui.js) près de son
dessin (`vieilleUsine`) ; ses fenêtres s'allument quand le monde est réussi. Elle n'est pas proposée comme décor dans
« Crée ton niveau » : la liste du serveur (`SOLEY_NIVEAU_MONDES`) ne la connaît pas.

Paliers relus le 18/12/2026 sur les programmes en vigueur (cycle 3 : BO n° 16 du 17/04/2025 ;
cycle 4 : BO n° 10 du 05/03/2026) : toutes les notions du lagon au marché sont de 6e (le volcan
n'est pas de 4e, Gwenael). Les tunnels n'apportent aucune notion nouvelle : « Révisions ».

Total : 105 niveaux, chacun avec une solution de référence `sol` vérifiée automatiquement.
Depuis la refonte (08/2026), les niveaux retouchés ou nouveaux portent AUSSI un champ
`solMin` : un plan gagnant qui ne ramasse PAS tous les fruits — la batterie prouve
ainsi que le fruit se mérite (règle d'or, idée 11 de la bibliothèque). Deux mécaniques
sont réservées à la canne puis aux mondes avancés : le fruit à valeur `[x,y,[n,d]]`
(cueilli seulement par un rayon valant n/d) et la porte orientée `{porte:côté}` sur
les cibles (0 N, 1 E, 2 S, 3 O — les autres côtés bloquent comme une roche).
Depuis le lot 1 du chantier « Comprendre » (14/08), les niveaux-découverte portent un
champ `dec` qui les relie à leur point de cours (table `COURS` de levels.js).

## 4. Format d'un niveau (données)

```js
{ w:'foret',                 // id du monde
  name:"Trois quarts",       // clé de sauvegarde (NE PAS renommer sans migration)
  sub:"…",                   // consigne SANS donner la solution (question, pas recette)
  hint:"…",                  // texte du Coup de pouce (facultatif)
  cols:9, rows:7,
  suns:[{x,y,dir,val:[n,d]?}],        // dir: 0=haut 1=droite 2=bas 3=gauche ; val par défaut [1,1]
  targets:[{x,y,need:[n,d],disp:"0,75"?}], // disp = écriture affichée (décimal, %, 2/4…)
  rocks:[[x,y],…], fruits:[[x,y],…],
  gates:[{x,y,max:[n,d],sens:'v'?}]?, // passes étroites ; sans `sens` : de gauche à droite (ou l'inverse), 'v' : de haut en bas
  fixed:[[def,x,y],…]?,               // pièces scellées
  tools:[b(in,out), s2(in,o1,o2), s3(in,o1,o2,o3), mg(in1,in2,out), x2(in,out), x3(in,out)],
  sol:[[toolIndex,x,y],…] }           // solution de référence — OBLIGATOIRE
```
Champ `dec:'<id>'` (facultatif) : niveau-découverte, relié à son point de cours dans
la table `COURS` (titre, scène en cascade, textes mot pour mot de la spec, prédire,
phrase-carte). Calculs du Coup de pouce : table `CALC` par nom de niveau, lignes du
type `"1/2 + 1/4 = 2/4 + 1/4 = 3/4"` (rendues en scène de rayons + fractions
empilées) — règle R1 : aucune étape sautée, totaux n/n toujours écrits.

## 5. Qualité : la procédure de test est OBLIGATOIRE avant tout push

API de test exposée : `window.SOLEY = {openLevel, simulate, state, LV, solve(i),
etoiles(i), parNiveau(i), seuilMonde(wi), mondeDeverrouille(wid), reussisMonde(wid), renderHome,
cours(id), montrerCours(id, apresVictoire), fermerCours(), decouvertesMonde(wid),
decouvertesReussies(wid)}` — les cinq dernières sont arrivées avec le chantier
« Comprendre » et manquaient à cette liste jusqu'au 15/08.
`openLevel`/`solve` IGNORENT les verrous (c'est voulu : la batterie joue tout).
Batterie (script Playwright Python, à conserver dans `tests/`) :
1. Cohérence des données de chaque niveau (bornes, chevauchements, outils valides).
2. `solve(i)` gagne pour TOUS les niveaux (solutions de référence).
3. Tous les fruits sont ramassables par la solution de référence.
4. Test négatif : une passe bloque un rayon trop épais.
5. Écrans réellement masqués (`getComputedStyle(#play).display === 'none'` sur l'accueil —
   attention au piège de spécificité #id vs .classe, déjà corrigé une fois).
6. Paysage : zéro défilement de page, clic précis (letterbox pris en compte).
7. Zéro erreur JavaScript.
8. Progression : seuils ⌈5/8⌉ exacts, accueil neuf tout fermé sauf lagon, clic sur monde
   fermé sans effet (condition lisible), déblocage après 6 réussites dont les 3
   découvertes, étoiles sur les cartes, mode classe, zéro défilement horizontal téléphone.
9. Chantier « Comprendre » (lot 1) : « Les quatre quarts » gagne par sa `sol` (1/4 exact
   partout), point de cours affiché après victoire d'une découverte seulement (jamais au
   rejeu), cascade C3 à quatre rayons terminaux, prédire à révélation, « Revoir le
   cours » sur la carte du niveau, vieille sauvegarde sans `cours` intacte, stabilité
   320/402 px. (Le bouton « Revoir » DU PANNEAU n'existe plus depuis le 14/08.)
10. Panneau de cours (T10, depuis le 14/08) : posé d'un coup — aucun `--win-delay`
   dans le corps —, sortie « J'ai compris ! » à la FIN du cours (hors écran tant que
   le panneau déborde, atteignable une fois descendu), flèche de défilement présente
   tant que le panneau déborde et effacée une fois en bas.
11. Refonte (depuis le 14/08 au soir) : chaque niveau à `solMin` gagne SANS tous
   ses fruits (le fruit se mérite — exceptions documentées dans le test), les
   portes orientées acceptent le bon côté et bloquent l'autre, un fruit à valeur
   ignore les rayons d'une autre valeur (contrôle « refonte » de la batterie node).
   **Depuis le 23/12, plus aucune exception au contrôle P2** (« Le tour du lagon », la
   dernière, a un `solMin` de 3 pièces). Celle de « La chambre close » est tombée avec la refonte du niveau —
   son fruit se mérite comme les autres.
12. Pages générées : toute modification de `catalogue-refonte-data.js`
   (descriptions, classement) exige de régénérer les sorties dérivées — au
   moins `outils/toutes-les-ressources.html` (c'est le test seo-publication
   qui le garde). Oubli réel du lot canne, attrapé par la CI.
13. **Mesure de la difficulté (depuis le 15/08).** Tout lot qui redessine des
   niveaux passe par `tests/soley/solveur-etalon.mjs` : force brute sur l'espace
   ÉCLAIRÉ (les poses où chaque pièce reçoit un rayon qu'elle accepte), rejouant
   `simulate()` du vrai moteur — aucune physique réécrite. Graines fixes, donc
   rejouable :
   ```
   node tests/soley/solveur-etalon.mjs --monde canne --sans-libre --budget 1600000
   node tests/soley/solveur-etalon.mjs --monde lagon --sans-libre --budget 1600000
   ```
   **Le `--budget` n'est pas décoratif** : c'est le plafond de nœuds explorés, et
   le rapport a mesuré à 1,6 M là où le script en prend 400 000 par défaut. Sans
   lui, « Le grand tri » sort à `R` = 15 522 au lieu de 21 249 avec la mention
   `[BUDGET ATTEINT : mesure incomplète, R non certifié]`. Cette mention ne donne ni
   plancher ni plafond (corrigé le 18/12/2026 après le contre-avis Codex) : doubler le
   budget peut faire monter R (« Le grand tri ») comme le faire baisser (« Défi du
   volcan » : 2 579 à 400 000, 532 à 800 000).
   Ses trois compagnons servent à concevoir, pas à contrôler : `atelier-niveaux.mjs`
   (champ en carte ASCII + plans trouvés), `carte-fruits.mjs` (où poser un fruit
   pour qu'il se mérite), `tailleur-champs.mjs` (recuit local sur un champ jouable).
   `semeur-champs.mjs` est conservé comme PREUVE D'ÉCHEC : c'est lui qui a établi
   le résultat sur la densité (§6). **Attention à ne pas les confondre avec un
   vérificateur de lot** (modèle `verifier-lot-canne.mjs`) : ils mesurent la
   difficulté, ils ne prouvent pas que l'existant est intact. Cette preuve-là,
   c'est `verifier-lot-niveaux-durs.mjs`.
14. **Lisibilité d'un fruit à valeur (T11, depuis le 15/08).** La fraction d'un
   fruit à valeur se peint DEVANT les rayons. Le contrôle lit l'ORDRE DE PEINTURE
   dans le SVG (`g.fruitval` après le dernier `line.beam`), pas des pixels — et il
   a été vérifié dans les deux sens : rouge sur l'ancien rendu, vert sur le
   correctif. Voir §6, décision « le corps du fruit sous le rayon, sa fraction
   devant ».
15. **Un progrès se réenregistre (T12, depuis le 15/08).** On gagne, on RESTE sur
   le niveau, on pose les pièces qui cueillent le fruit : le fruit doit être
   recompté sans qu'on ait à retirer une pièce d'abord. Le contrôle joue
   « Le tiers de la moitié » (son `solMin` est le préfixe exact de son `sol`) et
   lit `soley-save-v5` aux deux étapes. Vérifié dans les deux sens : rouge sur
   l'ancien rendu, vert sur le correctif.

16. **Un niveau qui ENSEIGNE force sa notion (depuis le 15/08).** Si on retire de
   la boîte toutes les pièces qui portent la notion d'un niveau-découverte, ce
   niveau doit devenir INGAGNABLE — sinon l'élève le finit sans jamais faire le
   geste qu'on prétend lui apprendre. Ce n'est pas un avis : c'est
   `node tests/soley/notion-forcee.mjs <monde> <type>`, à passer sur tout nouveau
   niveau-découverte. **La règle qui décide, vérifiée sur les neuf niveaux de la
   forêt : un niveau force l'addition si et seulement si au moins une de ses cibles
   ne peut PAS être obtenue par un seul rayon** (le soleil suivi d'une suite de
   coupes et d'agrandissements). Corollaire à ne pas oublier en dessinant : une
   case qui demande 1/1 quand le soleil vaut 1 ne forcera JAMAIS la lentille, quel
   que soit le plateau.

17. **Décors et mouvement (T17, depuis le 17/12/2026).** Sur les 73 plateaux : au plus
   25 éléments `.anim`, keyframes en `transform`/`opacity` seulement, cycles ≥ 3 s, un
   fond propre à chacun des neuf mondes ; le bouton « Animations : non » coupe tout,
   écrit `soley-reglages` et laisse `soley-save-v5` identique à l'octet ; décor figé
   pendant un cours ; rien ne bouge sous prefers-reduced-motion. Mesure de perf
   (hors batterie) : CPU ×4 par CDP sur un niveau de tunnels et un de Mafate.

18. **La petite main du niveau 1 (T18, depuis le 18/12/2026).** Au premier niveau du
   lagon, tant qu'il n'est pas réussi : la main glisse le miroir de la boîte jusqu'à la
   case de `sol[0]`, se tait dès qu'un doigt touche l'écran, revient 1,6 s plus tard si
   rien n'est posé, part pour de bon à la première pièce, n'existe sur aucun autre niveau.

19. **Le rattrapage des cours manqués (T19, depuis le 18/12/2026).** `coursSiAbsent` sur
   « Égal ou pas ? » (neuvième, douzième), « Huitièmes ou douzièmes ? », « La crête des passes » et les deux défis des pitons (douzième), « Bouquet
   de neuvièmes » et « Deux neuvièmes » (neuvième) : à l'arrivée, les cours jamais vus,
   l'un après l'autre, chacun noté vu à l'affichage de SON panneau (une page rechargée
   ne perd pas le suivant) ; rien pour qui les a vus à la canne ; « Revoir » sur la
   carte rejoue tous les cours rattrapés déjà vus, même sans réussite du niveau.

**Verrous (node, depuis le 18/12/2026)** : `tests/soley-verrous.test.mjs` rejoue la règle du
moteur et vérifie que chaque monde s'ouvre en ne réussissant que des niveaux FACILES À GAGNER. Depuis
le 23/12, un niveau l'est de deux façons : soit une victoire courte se trouve en 1 800 essais
au plus (`court.essais`, figé dans `tests/soley/minimum-pieces.json`), soit sa mesure est
COMPLÈTE avec R ≤ 2 391 (R figés dans `tests/soley/difficulte-r.json`). Depuis le 19/12,
R = rang espéré exact (E+1)/(G+1), et la mesure est réparée (contre-avis Codex) : une pose
gagnante n'est jamais écartée, une pièce ne « s'enchaîne » plus sur elle-même, une pièce
scellée compte, et la pièce au bout du rayon doit l'accepter. Le plafond est le R de
« Trois quarts » : il se remesure avec lui (`--tout` si la mesure change). L'atelier élève
classe avec la même grandeur (Rth). Une mesure
incomplète (budget atteint) ne certifie rien, ni plancher ni plafond. Un niveau toléré
sans certificat : « La Plaine des Sables » (l'ancien « Défi du volcan »). Plateau retouché ou nouveau : relancer
`node tests/soley/figer-difficulte.mjs` (ne remesure que ce qui a changé).

**Le 3e soleil demande le vrai minimum (node, depuis le 23/12/2026)** : `sol` est la solution
la plus courte qui ramasse TOUS les fruits, pas « une » solution. `tests/soley/minimum-pieces.mjs`
épuise toutes les façons de gagner avec moins de pièces et fige le résultat dans
`minimum-pieces.json` ; `tests/soley-verrous.test.mjs` compare. Plateau nouveau ou retouché :
relancer `node tests/soley/minimum-pieces.mjs`. Le même fichier de tests vérifie que chaque
étiquette en % est bien ce pourcentage du soleil du niveau.

**Batterie de L'atelier (depuis le 15/08), à lancer en plus dès qu'on touche à
`soley-atelier.html` ou `atelier.js` :**
```
python tests/soley/test_atelier.py --root .      # 18 contrôles A1→A13
node tests/soley/rejouer-bloc.mjs <fichier>      # rejoue un bloc exporté (harnais)
```
Le contrôle A8 est le garde-fou du lot : une fausse progression est semée dans
`soley-save-v5` AVANT le chargement, on gagne réellement dans l'atelier, et la clé
doit être identique à l'octet après la victoire. A5b vérifie qu'un niveau gagné
plateau vide est refusé au jeu (sinon la célébration démarre à l'ouverture et le
plateau ne répond plus aux clics — défaut trouvé en construisant le lot).

**Batterie de L'atelier des élèves (depuis le 17/12/2026), dès qu'on touche à
`soley-atelier-eleve.html`, `atelier-eleve.js`, `partage-niveau.js`, `solveur.js`
ou `qr.js` :**
```
node --test tests/soley-atelier-eleve.test.mjs        # lien, validation stricte, solveur = étalon
python tests/soley/test_atelier_eleve.py --root .     # 14 contrôles E1→E14 (parcours complet)
```
E11 est le garde-fou : `soley-save-v5` semée avant le chargement doit être
identique à l'octet après DEUX victoires (son niveau, puis le niveau partagé).

**Le jeu sous un code d'élève (depuis le 18/12/2026), dès qu'on touche à `parcours.js`,
`suivi.js`, `entree.js`, à la sauvegarde d'`engine.js` ou à l'accueil :**
```
node --test tests/soley-suivi.test.mjs tests/soley-parcours.test.mjs
node --test tests/en-tete-commun.test.mjs            # tests « Solèy » au navigateur
MATHSGO_URL=http://127.0.0.1:4173 node tests/soley-suivi-ecrans.cjs
```
La batterie principale (`test_soley.py`) se joue en VISITEUR : elle sème et relit
`soley-save-v5` et passe par `?classe`, deux choses que le jeu ignore sous un code.

## 6. Historique des décisions (ne pas re-débattre sans raison)

- Nom « Solèy » validé. Pièce « Lentille + » validée (PAS « Recolleur »).
- **Une règle de PLATEAU s'explique AVANT de jouer, une notion de MATHS s'enseigne
  après la victoire** (16/08). Trois champs, trois métiers : `dec` enseigne ET jalonne
  (il verrouille le monde suivant) ; `cours` enseigne seulement, après la victoire ;
  `intro` explique **à l'arrivée sur le niveau**, avant la première pièce. Demande de
  Gwenael sur les portes : « ce ne serait pas vraiment un cours, ce serait une
  explication au début » — et c'est juste : un élève qui découvre une contrainte de
  plateau APRÈS avoir gagné a passé son temps à ne pas comprendre pourquoi son rayon
  mourait. Le bandeau du panneau le dit : « Avant de jouer », pas « Point de cours ».
- **Le mot juste d'abord, la formule d'enfant entre parenthèses** (16/08, règle de
  Gwenael : « il faut rester propre mathématiquement »). On écrit **le dénominateur
  (le nombre du bas)**, jamais l'inverse : mettre l'approximation devant reléguerait
  le mot que l'élève doit finir par employer. Vaut pour tous les cours, présents et à
  venir.
- **Les deux gestes coexistent : un clic sélectionne, un glissement pose** (16/08).
  Observation d'élèves, la première du projet : les petits cousins de Gwenael, sur
  téléphone, ont tous voulu TIRER la pièce. C'est le MOUVEMENT qui départage les deux
  gestes — sous le seuil, l'ancien parcours est intact à la ligne près.
- **Une consigne décrit le PLATEAU, pas l'intention** (17/08, lot H). Un texte de
  niveau n'a le droit d'annoncer que ce qu'un contrôle peut vérifier dans ses données :
  le compte réel des cases et leurs valeurs, le contenu réel de la boîte (pas celui de
  la solution), ce qui est **scellé** contre ce qui est **à poser**. Six consignes et
  un indice s'étaient décalés de leur plateau sans qu'une seule ligne de code change —
  c'est le niveau qui avait bougé sous le texte. **Corollaire : le mot « Nouveau » est
  une promesse datée.** Il devient faux dès qu'un monde s'intercale (« Nouveau : DEUX
  soleils » au 45 a été démenti par la canne, qui en montre deux au 16). Tout lot qui
  déplace des niveaux doit relire les « Nouveau » qui suivent.
- **Un vérificateur de lot ne sert que le temps de son lot** (11/11/2026, nettoyage
  des tests : les seize `verifier-*.mjs` de `tests/soley/` ont été RETIRÉS du dépôt ;
  chacun se relit avec `git show 603f902e:tests/soley/<nom>`, la liste est dans
  `tests/soley/README.md`). Un nouveau vérificateur vit dans le dossier du lot, pas
  dans le dépôt. Ce qui suit reste vrai pendant le lot :
- **Un vérificateur de lot est une ARCHIVE : on le laisse mourir, on ne le répare
  pas** (17/08, lot H). Les `tests/soley/verifier-*.mjs` comparent le dépôt à une
  référence git datée ; ils échouent légitimement dès que la suite avance, et aucun
  n'est en CI. Les corriger pour qu'ils repassent au vert leur ferait raconter un lot
  qui n'a pas eu lieu. **On leur ajoute une bannière `ARCHIVE DATÉE` disant depuis
  quand et pourquoi ils échouent — mesuré, pas supposé.** Ce qui doit rester vrai
  vit dans un vrai test (`*.test.mjs`, ramassé par `node --test`), pas dans un
  vérificateur. Même famille que « une bible qui ment est pire qu'une bible
  incomplète » (#408).
- **Un geste neuf réutilise le discriminateur qui existe déjà** (17/08). Quand un
  geste nouveau entre en concurrence avec un geste installé sur la même cible, ne pas
  inventer un troisième vocabulaire : chercher ce qui tranche DÉJÀ dans le code. Sur
  le plateau, le clic voulait dire « enlève-la » ; déplacer une pièce posée n'a donc
  rien inventé, c'est **le même seuil de 10 px** que boîte→plateau. Un seul seuil pour
  tous les gestes du jeu, donc rien de neuf à apprendre pour l'élève. Corollaire de
  sûreté : **un glissement raté ne détruit jamais** — la pièce revient d'où elle vient,
  puisque le retrait a déjà son propre geste. Depuis le 25/12/2026, la ramener DANS LA BOÎTE l'enlève aussi : ce n'est pas un raté,
  c'est ce que font les enfants.
- **Un module partagé se vérifie page par page** (17/08). `ui.js`, `engine.js` et
  `render.js` servent le jeu ET l'atelier. Pour tout ajout, lister les PAGES qui
  chargent le module, puis se demander **quels ID de la nouveauté manquent à
  chacune** : le lot G avait posé son `<div id="cible">` dans `soley.html` seulement,
  et l'atelier a glissé pendant un lot sans jamais allumer sa case — sans erreur, sans
  test rouge, sans le moindre symptôme. C'est la variante « élément absent » du piège
  d'ID déjà connu (le dégradé `sungrad` dupliqué).
- **Une image qui démontre se MESURE, et le contrôle vit en CI** (17/08). La règle du
  lot E était juste mais son outil ne la tenait pas : il recalculait la formule des
  données au lieu d'appeler le dessinateur, et il était daté donc jamais lancé. Le
  test « les cours en bandes démontrent vraiment ce qu'ils affirment »
  (`tests/soley-public.test.mjs`) appelle `construireCours` et mesure les rectangles
  émis ; il couvre **tout** cours à scène `parts`, présent et à venir. Vérifié dans
  les deux sens : fausser une bande le fait échouer.
- **Une notion s'enseigne UNE fois, avant qu'on s'en serve** (16/08). Un monde ne
  redécouvre pas ce qu'un monde précédent a enseigné : c'est ce qui a coûté sa place à
  « Quarts en croix » (15/08) puis à « Les sixièmes » (16/08). Corollaire : une notion
  servie sans cours est une dette, pas un choix — 1/8, 1/9 et 1/12 l'ont été deux jours.
- **Le support d'un point de cours est la bande de fractions ; le rayon reste le support
  du jeu.** Un cours peut donc se passer entièrement de rayons (`scene.murs`, cours
  `recouper`, 16/08) — et il le doit dès que la cascade dépasse deux coupes.
- **UN COURS, UNE PART, LÀ OÙ ELLE ARRIVE** (16/08). Un panneau qui empile plusieurs
  notions ne se lit pas : « beaucoup de choses dans le même truc » (Gwenael, sur
  capture). On coupe donc par notion, et chaque morceau se pose au niveau où sa part
  apparaît POUR LA PREMIÈRE FOIS — première apparition mesurée sur les cases, jamais
  supposée. Le corollaire coûte un champ de code : **enseigner et jalonner sont deux
  métiers.** `dec` fait les deux (il ouvre le cours ET compte dans `decouvertesMonde`) ;
  `cours` ne fait que le premier. Sans cette séparation, poser un cours dans un CHAMP
  le rendrait obligatoire — or la canne doit rester contournable par le chemin de
  l'école, « c'est des cours qui expliquent ce qu'ils viennent faire, pas obligatoires
  pour passer à la suite ». **Ne jamais renommer l'identifiant d'un cours existant** :
  `save.cours` est indexé dessus, et le renommer rejoue le panneau à qui l'a déjà vu.
- **Liens du professeur (17/12/2026).** `soley.html?niveau=<monde>-<n>` ouvre le n-ième
  niveau d'un monde (numéro de sa carte ; les défis viennent après les autres) et
  `soley.html?notion=<id de cours>` ouvre le niveau qui enseigne ce cours (sinon le
  cours seul). Rien n'est déverrouillé d'autre, rien n'est écrit avant une victoire.
- **Trois retouches de cours (audit du 17/12/2026, reprises avec Gwenael le 18/12).**
  On dit toujours **de quoi** est la part (« un demi DE RAYON », « un quart de
  rayon »). Carte `comparaison` : « Plus on coupe le rayon en parts égales, plus chaque
  part est petite » (« plus le dénominateur est grand, plus la part est petite » est
  faux : 3/4 > 1/2 ; « pour une seule part » ne lui plaisait pas). Cours `equivalence` :
  les multiplications sont ÉCRITES, pas racontées — champ d'étape `mult:{de,vers,par}`
  (`multHTML`, engine.js) : 1/2 = 2/4 avec une flèche ×2 en haut et une en bas ; on ne
  dit plus « chaque demi » (on n'en voit qu'un de peint). Cours `moities` : « deux
  moitiés de rayon refont le rayon entier », `1/2 + 1/2 = 2/2 = 1` (R1).
- **Lot 2a : les premiers cours des mondes 5 à 9 (18/12/2026).** Trois cours en champ
  `cours` (ils expliquent, ils ne jalonnent pas : Gwenael, « on peut le sauter ») :
  `loupe` (« La loupe », volcan : `1/3 × 2 = 2/3`, flèche ×2 **seulement en haut**,
  `mult:{…,seulHaut:true}` dessine en bas un trait plat « ne change pas », en miroir
  de `equivalence`), `decimales` (« Écritures décimales », marché : ×5 et ×25 fléchés,
  prédire « Et 3/4 ? » → 0,75, gardé par Gwenael) et `cent-pour-cent` (« L'addition du
  marché » : 2/3 + 1/3 = 3/3 = 1, puis 100 % = 100/100 = 1). Les dixièmes ont leur
  couleur, **vert citron `#b6ef5a`** (`DCOLOR[10]`, choisi sur planche). `bandeLbl`
  centre en hauteur les petites fractions (fs < 15) dans leur case de 44 px. Les
  consignes 45, 46, 53, 54, 55, 56 ne donnent plus la réponse (spec-pedagogie-lot2
  §B7, sans « Tu reconnais ce plateau ? », qui attend la question des doublons) ;
  « 50 % » s'écrit avec l'espace fine insécable U+202F (un seul jeton pour `eqHTML`).
- **Cours `decimales` refait (23/12/2026, demande de Gwenael).** L'ancien passait de
  5/10 (en bandes) à 25/100 sans le montrer. Désormais deux images, chacune suivie de ses
  phrases (`scene.images`) : deux droites graduées parallèles, fractions en haut et
  écritures à virgule en bas (`sceneDroites`), puis 1 € partagé en 4 parts de 25 centimes
  (`echelle`), d'après son cours « Le porte-monnaie ». Les centièmes ne sont pas gradués :
  un trait tous les 3 px ne se lit pas sur un téléphone.
- **Essai « recherche » sur la forêt (18/12/2026).** Bilan au solveur (73 niveaux) : choix
  par pièce posée (λ médian) 5,6 à 6,5 dans les mondes 1-3, 3,4 à 3,8 en forêt, au volcan,
  au marché et aux tunnels — la boîte ne contenait que la solution, chaque pose était
  dictée (« tout est direct », Gwenael). Règle de l'essai : le niveau qui APPREND une
  notion reste simple ; les autres reçoivent un LEURRE qui oblige à penser fractions
  (un ÷3 où il faut des demis ou des huitièmes, des tiers qui passent une passe mais ne
  refont pas un entier). Le leurre ne va JAMAIS en fin de boîte (l'élève apprendrait à
  ignorer la dernière pièce) : `sol` désigne les pièces par leur rang, il faut le
  réindexer. Test « essai recherche » (soley-public). Plateau, solution et clés inchangés ; R ≤ 2 383 tenu (difficulte-r.json).
- **Niveaux défis (17/12/2026, décision de Gwenael après l'audit).** Champ `defi:true` :
  le niveau reste dans son monde, garde sa clé de sauvegarde, mais SORT du seuil de
  déblocage (`idxSeuil` dans engine.js) et se joue sans Indice. Il s'affiche sous la
  grille, sous le titre « Défis ». Premiers défis : « Cinq sixièmes », « Les douzièmes »
  (forêt), « Le grand réseau » (tunnels), « Le sommet » (Mafate). Raison mesurée au
  solveur : pour ouvrir le volcan, la forêt obligeait à battre un niveau à R ≥ 17 354,
  sept fois le plafond « personne n'est bloqué » (2 383) — la mesure du 15/08 était
  fausse. Seuils : forêt → volcan à 5 (au lieu de 7). Audit complet :
  dossier `soley-audit/` du projet Claude (17/12/2026).
- Textes des niveaux = questions, jamais la solution ; l'équation vit dans le Coup de pouce.
- Un seul rayon par case (la lentille sert à additionner, pas la case).
- Couleur par dénominateur RÉDUIT (3/6 s'affiche orange comme 1/2 : c'est voulu, ça montre l'égalité).
- Pas de panneau solaire sur les maisons (jugé moche) ; maisons créoles à lambrequins.
- **Sauvegarde et plein écran (audit Codex du 18/12/2026, PR 1525)** : toute sauvegarde
  lue passe par `propreSauvegarde` (types et bornes : `true` seulement pour victoires et
  cours, fruits entre 0 et le nombre de fruits du niveau, pièces ≥ 1, tableaux refusés,
  champs inconnus gardés). `persist()` relit et FUSIONNE avant d'écrire (victoires et
  cours gardés, le plus de fruits, le moins de pièces). Deux écritures croisées entre
  onglets restent possibles : l'onglet qui reçoit l'événement `storage` fusionne et
  RÉÉCRIT si l'appareil a perdu quelque chose (convergence vers l'union). Sauvegarde
  effacée ailleurs : l'onglet oublie aussi, et une clé absente n'est jamais
  « réparée ». LIMITE ASSUMÉE : un onglet qui gagne à l'instant même d'un effacement,
  ou resté sur l'ancienne version pendant une mise en ligne, peut réécrire l'ancienne
  progression ; pour repartir à zéro, effacer les données du site onglets fermés (une
  « génération » d'effacement a été essayée puis retirée, elle perdait des victoires).
  Scores sans victoire écartés ; fruits au-delà du nombre actuel du niveau (niveau
  refondu) RAMENÉS à ce nombre, jamais effacés (même règle que le parcours élève).
  L'atelier du professeur ignore ces événements. Le musée `soley-v1.html` a sa propre
  clé (`soley-save-musee-v1`) et reprend une seule fois, en lecture, l'ancienne clé. En plein
  écran, seul le plateau est figé (`body.immersive:not(.horsjeu)`) : carte et liste
  défilent. Constat ouvert : le mode classe enregistre les victoires sur l'appareil.
- **Liste des niveaux (18/12/2026, choix de Gwenael)** : deux niveaux par ligne, avec le NOM
  du niveau ; le cours se revoit par un PETIT LOGO LIVRE à l'intérieur du coin haut de la carte (pas posé à cheval sur le bord : « bizarre ») (au
  lieu du gros bouton « Revoir le cours » sous chaque case ; l'étiquette « Cours » écrite
  en gros a été refusée : « c'est pas joli »). Le lagon tient sur un écran de téléphone ; en
  plein écran, la liste reste défilable.
- **La case cible = la maison rose « Villa Soledad » (18/12/2026, choix de Gwenael).**
  L'ancienne case (toit en pointe sur un mur étroit) « faisait phallique ». Gwenael a
  choisi la maison rose bien connue du centre de Cilaos (photo envoyée par lui) : façade
  rose en planches, haut plat à corniche foncée, frise ajourée, porte double et fenêtre
  grises à petits carreaux, perron. Le centre du mur reste à la fraction ; une écriture
  large (0,25, 50 %…) efface porte et fenêtre. La forêt garde son kiosque. Idée pour
  plus tard (Gwenael) : des cases créoles différentes selon le lieu.
  **Lisibilité (18/12)** : sur le rose, la fraction se lisait mal → elle s'écrit sur une
  PLAQUE CRÈME (brun sur crème, comme l'ancienne case). Règle pour toute nouvelle case :
  la fraction garde un fond clair et uni derrière elle.
  **Une case par monde (18/12, demande de Gwenael, d'après de vraies photos)** :
  `caseMonde` (render.js). Lagon = case du bord de mer (blanche, tôle rouge,
  lambrequins) ; canne = case jaune et verte à losanges ; pitons = maison rose (Cilaos) ;
  forêt = kiosque ; volcan = case des Hauts bleu nuit à cheminée (Plaine des Cafres) ;
  soleils = villa blanche à colonnes (rue de Paris) ; marché = boutik sinwa turquoise ;
  tunnels = case du Sud sauvage (tôle crème, toit bleu ciel, volets rouges) ; Mafate =
  case d'îlet verte au toit rouge (choix de Gwenael : pas la rose ; pas de panneau
  solaire, règle ci-dessus). Même cadre et même plaque crème partout (le kiosque de la
  forêt garde son mur clair d'origine) ; pas de « maison de maître » sucrière. Case à
  entrée orientée : pas de porte de façade, seule la palissade dit par où l'on entre.
- Fruits = vraiment péi et reconnaissables.
- Inspiration : Refraction (Center for Game Science, UW, 2010). Mécaniques et pédagogie
  librement reprises (non protégées) ; nom, graphismes, code, niveaux = originaux.
  Original rejouable : flashmuseum.net/game/refraction-5nm (émulation, parfois capricieuse)
  ou app de bureau Flashpoint Archive ; vidéos walkthrough sur YouTube pour captures.
- Progression (13/08, Gwenaël) : seuil de déblocage = ⌈5/8 des niveaux du monde précédent⌉,
  jamais 100 % ; à terme s'y ajouteront les niveaux-découverte (DESIGN-SOLEY.md pilier 1).
- (Remplacé le 25/12/2026 : fruits et minimum se font dans la même partie.) Étoiles calculées sur les MEILLEURS scores enregistrés (fruits maxi, pièces mini), pas sur
  une seule partie parfaite — choix assumé, plus doux pour les élèves.
- Défi de maîtrise (★★★) : « au plus autant de pièces que la solution de référence » —
  le par d'un niveau = la taille de son `sol`. Sans fruits dans un niveau, ★★ vient avec ★.
- Mode classe : paramètre d'URL `?classe`, non persistant (le lien suffit au professeur).
- Anciennes sauvegardes : champ `pieces` additif, rien à migrer ; le 3e soleil apparaît en rejouant.
- Les récompenses s'appellent et se dessinent « petits soleils » (13/08 au soir) — pictogramme
  maison soleilIco/soleilRang dans render.js ; le code garde `etoiles()` en interne (API stable).
- Lambrequins v2 (13/08 au soir) : dentelle à festons et perles qui pend DEVANT la façade
  (ordre de peinture SVG : corps de maison d'abord, dentelle ensuite).
- Seuil ⌈5/8⌉ VALIDÉ définitivement par Gwenaël après essai (13/08 au soir).
- Miroirs à 45° et rayons nets (13/08 nuit, proposition de la collègue) : barre-miroir
  orientée entrée+sortie (diagonale de la somme des directions), réflexion à angle droit,
  plus AUCUNE courbe de rayon (les segments internes portent data-part in/out, l'attribut
  through a disparu). Tout est dans render.js : un revert du commit suffit à revenir.
- Chantier « Comprendre », lot 1 (14/08) : niveau-découverte → point de cours →
  entraînement, appliqué au lagon (cahier des charges : SPEC-COMPRENDRE-LOT1.md, racine
  du dépôt, validé ligne par ligne). Le point de cours s'affiche entre « Lévé ! » et la
  fenêtre des soleils, à la première victoire seulement ; relecture par « Revoir le
  cours » sur la carte du niveau. Sauvegarde : champ additif `save.cours`.
- **R1 — aucune étape sautée, nulle part** (14/08, décision finale de Gwenael) : mise au
  même dénominateur, nombres mixtes, simplifications ET totaux n/n toujours écrits
  (1/2 + 1/2 = 2/2 = 1 ; 1/3 × 3 = 3/3 = 1 ; les partages du type 2 ÷ 2 = 1 restent
  tels quels). Une seule forme d'écriture pour tout le projet — cours et Coup de pouce,
  contenus futurs compris. Le POURQUOI du n/n sera l'objet du cours de la lentille
  (forêt, lot suivant). Règles sœurs gravées pour tous les cours : R2 scènes complètes
  (tous les rayons terminaux visibles), R3 prédire à révélation, R4 phrase-carte
  habillée en carte de savoir.
- Déblocage enrichi (14/08) : seuil ⌈5/8⌉ + les niveaux-découverte du monde précédent
  réussis (la forêt est passée d'elle-même à 6 avec le lagon à 9 niveaux) ; condition
  affichée « …, dont ses 3 découvertes (0/3) ». Badge découverte sur les cartes —
  picto « rayon qui se partage », jamais une étoile. `?classe` déverrouille tout,
  cours compris.
- R5 (14/08, retours de Gwenael sur captures) : dans les cours, l'écriture mathématique
  est ÉTAGÉE et SÉPARÉE du texte (explication courte au-dessus, égalité en fractions
  empilées dessous ; fraction citée dans une phrase = empilée en petit) ; les chaînes
  d'égalités se coupent avant un « = », jamais au milieu d'une somme (Coup de pouce
  compris). Les cours sont courts : la phrase-bilan ne vit que dans la carte de savoir.
- Défis (14/08 au soir, décision DÉFINITIVE — ferme la question ré-ouverte le matin) :
  les défis se jouent sans aucune aide, et ils ne doivent jamais être bloquants.
  Contrainte de conception du chantier 4.
- Scène des cours v9 (14/08, idée de Gwenael — RETOUCHE-ZOOM-v9.md à la racine) : la
  cascade devient VERTICALE, chaque rayon terminal arrive juste au-dessus de SA case
  de la dernière rangée — le mur se lit comme un ZOOM sur les rayons (même axe pour la
  largeur des rayons et la longueur des cases). Traits pointillés de zoom en option
  (à juger sur capture) ; alignement garanti par test. v9.1 (décision sur rendu) :
  PAS de phrase-pont — la scène seule porte le lien entre les deux registres.
- Mention de Refraction (14/08, textes de Gwenael au caractère près) : mention COURTE au
  pied de la page du jeu (« Solèy est librement adapté de Refraction (Center for Game
  Science, université de Washington, 2010). ») ; mention COMPLÈTE dans le panneau
  « D'où vient Solèy ? » ouvert depuis le pied de l'accueil — le jeu n'ayant pas de
  panneau de règles, ce lien en tient lieu. Elle remplace l'ancienne ligne « jeu
  original librement inspiré… ».
- Bandes des cours, suite (14/08) : étages COLLÉS (aucun espace entre les bandes).
  PONT v8 (RETOUCHE-PONT-v8.md, racine du dépôt — remplace le morphing v7, qui
  identifiait les deux représentations sur le MAUVAIS axe : dans le jeu, c'est
  l'ÉPAISSEUR du rayon qui se partage, jamais sa longueur) : la scène a DEUX zones
  synchronisées — en haut le vécu (cascade de rayons avec prismes), en bas la forme
  de l'école (mur de bandes) — reliées par la phrase-pont fixe « Dans le jeu, ta
  part est un rayon plus FIN. Sur la bande, c'est un morceau plus COURT. Même
  partage, même fraction. » Les deux zones grandissent ensemble, au rythme du
  texte : à chaque instant, l'image montre ce que la phrase dit ; jamais de rayon
  entier seul à l'écran. Couleurs des cases = celles du JEU par dénominateur
  (confirmé v8 : la couleur relie les deux zones, la matière les distingue ; les
  bandes jaune/vert des gabarits maths&go restent la référence hors Solèy).
  EN RÉSERVE pour le cours de la lentille (forêt, lot suivant) : l'addition en
  bandes — Gwenael a fourni deux dispositions (bout à bout sur une ligne / en L),
  forme académique à trancher alors.
- DÉCISION SUR MAQUETTE (14/08) : l'écriture étagée passe AUSSI sur le plateau —
  maisons (numérateur/barre/dénominateur dans la façade) et étiquettes de rayons
  (chiffres 20 px, un peu plus gros que la maquette, à la demande de Gwenael), ainsi
  que les étiquettes des scènes en cascade des cours. Restent en slash pour l'instant
  (très petits, à juger sur téléphone) : les passes étroites (≤1/2) et les badges des
  soleils spéciaux. Les écritures non fractionnaires (1, 2, 0,5, 25 %…) ne changent
  pas. Toutes les cases d'un monde gardent la même taille (pied « Revoir le cours »
  réservé sur toute la grille).
- AUDIT À FROID DU LAGON (14/08 — Claude joue les 9 niveaux hors production) et
  retouches qui en découlent. Décisions à ne pas re-débattre :
  1. **Le point de cours ne se déroule plus au chronomètre.** Il s'affiche ENTIER
     dès l'ouverture. Raison de Gwenael : « quand je lis un cours dans un cahier,
     le cours ne s'affiche pas petit à petit » ; une minuterie confisque le rythme
     au lecteur (trente élèves lisent à trente vitesses) et se répète à chaque
     relecture. L'ancien déroulé synchronisé était le pansement d'un défaut réglé
     depuis autrement (scène à deux registres) : la règle « à chaque instant
     l'image montre ce que la phrase dit » est désormais tenue par l'ESPACE —
     chaque étage du mur sous son étape — et non par le temps.
     Corollaire gravé : **on anime ce qui bouge dans le jeu** (propagation des
     rayons, cinématique de victoire), **jamais du texte de cours**.
  2. **Le bouton « Revoir » du panneau disparaît** (sans animation il ne fait plus
     rien) ; la relecture passe par « Revoir le cours » sur la carte du niveau.
  3. **« J'ai compris ! » vit à la FIN du cours, et nulle part ailleurs.** Pour
     sortir, l'élève doit être descendu jusqu'en bas — comme un texte qu'on fait
     défiler avant de pouvoir valider. Le bouton n'est PAS épinglé : le pré-requis
     du défilement est VOULU (décision de Gwenael, 14/08, après l'avoir vu en
     ligne). Si un cours tient dans l'écran, le bouton est là tout de suite, et
     c'est très bien. Le vrai défaut d'origine n'était pas la position du bouton
     mais l'absence de tout signal qu'il y avait une suite : le fond ne ferme pas,
     et rien n'indiquait qu'on pouvait faire défiler — c'est la flèche (décision 4)
     qui le règle. Relevé du dépassement avant correction (3 cours × 3 largeurs) :
     de 0 px (le demi sur 402 px) à 384 px (le quart sur 320 px), 221 px pour le
     quart sur 375 px.
  4. **Flèche de défilement** (idée de Gwenael) : une pastille-flèche pulse au bas
     du panneau UNIQUEMENT s'il reste du contenu sous le bord, et s'efface dès
     qu'on arrive en bas ; on peut appuyer dessus pour descendre d'un écran.
  5. **Pointillés de zoom retirés** des scènes de cours : huit traits qui se
     croisaient en frange floue, alors que l'alignement de chaque rayon terminal
     au-dessus de sa case dit déjà le zoom (même raisonnement que le retrait de la
     phrase-pont en v9.1).
  6. **Étiquettes des rayons terminaux décalées hors du rayon** : elles étaient
     traversées par leur propre trait.
  7. **Un « prédire » révèle un NOM, jamais une STRATÉGIE que le niveau suivant
     demande de trouver** — et on ne pose pas dans un cours une question que la
     consigne du niveau suivant pose déjà. Application : le prédire du tiers est
     retiré (« comment faire des quarts sans prisme ÷4 ? » est la consigne même de
     « Les quatre quarts ») ; celui du quart reste, il nomme le 1/8. En code : le
     bouton « À ton avis… » n'existe que si une `reponse` existe.
  8. **Une carte de savoir ne dit que ce que SON cours démontre.** La carte du
     tiers portait « Plus il y a de parts, plus chaque part est petite » — orpheline
     de l'étape C2-2 (comparaison) retirée à la réduction des cours. Retirée ; la
     phrase attend le futur cours de comparaison (pitons).
  9. **Les trois cours ouvrent de la même façon et disent toujours « parts
     égales »** : « Tu as coupé le rayon en N parts égales : chaque part est … ».
     C'est l'élève qui a coupé, pas le prisme (pilier 1 : il a vécu le geste, le
     cours le nomme). Le cours du quart précise « chaque demi », parce que dans
     « Les quatre quarts » la coupe se fait des deux côtés.
  10. **Titres des cours = la série du vocabulaire** : Le demi, Le tiers, Le quart.
      « La moitié de la moitié » décrit exactement le niveau 7 (un seul demi
      recoupé) et pas le niveau 6 (les deux) : la phrase reste le nom de ce niveau
      et l'énoncé de la carte de savoir, elle ne monte pas en titre.
  11. **Consignes** : écriture étagée comme partout ailleurs (c'est la première
      fraction que l'élève lit) ; typographie française avec espace fine insécable
      autour des guillemets et avant `; : ! ?`. « La part perdue » et « La moitié
      de la moitié » redeviennent des questions — la première donnait son idée, la
      seconde redemandait ce que la carte du niveau précédent venait de dire.
  12. **Fraction des maisons** : la barre touchait le dénominateur (les deux se
      fondaient en une tache à taille réelle). Numérateur et barre remontés, barre
      affinée, dénominateur descendu — TAILLE DES CHIFFRES INCHANGÉE : dans une
      maison, sur un téléphone de 375 px, un chiffre fait déjà ~6 px de haut.
      Question ouverte pour l'habillage : faut-il de plus grosses fractions sur les
      maisons, quitte à simplifier porte et fenêtre ?
  13. **Flèches d'orientation des pièces** : elles partaient du centre et le rond
      ÷n cachait tout leur fût (3 unités de trait visibles sur 15) ; la flèche
      d'entrée n'avait même pas de pointe. Elles démarrent maintenant à côté du
      rond, vont plus loin (36→41), pointe raccourcie (12→9), trait épaissi.

- REFONTE DES NIVEAUX (14/08 au soir — critique fondatrice de Gwenael). Constat :
  les 33 idées de la bibliothèque n'avaient JAMAIS touché un niveau (les 60 niveaux
  datent du 11/08, l'étude de l'original est postérieure) ; diagnostic chiffré dans
  DIAGNOSTIC-REFONTE-NIVEAUX.md (31/61 niveaux à boîte exacte, 135/135 fruits
  ramassés par les solutions de référence : le fruit ne demandait jamais un autre
  plan, la couche ☀☀/☀☀☀ tournait à vide) ; destination de chaque idée dans
  AUDIT-33-IDEES.md. Décisions à ne pas re-débattre :
  1. **Les mécaniques de l'original s'intègrent, pas son rythme.** La somme de
     fractions reste tôt (« on n'est pas obligé d'être pareil » — Gwenael) ; ce
     qu'on prend : surplus, pièges numériques, fruits en bifurcation, difficulté
     par l'espace à notion constante.
  2. **Un monde intercalé entre lagon et forêt : « Les champs de canne »** (la
     coupe = la récolte péi ET le geste du prisme). 8 niveaux, dénominateurs
     2-3-4 + le sixième par composition au sommet, AUCUNE notion nouvelle, aucun
     cours. Spec : SPEC-MONDE-CANNE.md.
  3. **Les cibles restent des cases, partout.** Objection de Gwenael sur les
     charrettes : « pourquoi on verrait les rayons de soleil sur des
     charrettes ? » — la métaphore du jeu est « la lumière nourrit les cases ».
     Dans la canne : les boucans des coupeurs. (Re-peau des cibles par monde au
     chantier Habiller — au lagon, des maisons dans l'eau clochent un peu.)
  4. **Fruits à valeur** (idée 12) : mécanique introduite en douceur par « Le
     letchi difficile » (C2, boîte exacte assumée — c'est une découverte de jeu,
     pas de maths, donc sans cours).
  5. **Portes orientées** (décision du tour du propriétaire, 13/08, qui trouve
     ici sa place) : premières portes à « Le tour du champ » (C5), la porte
     impose le tour sans une ligne de texte ; disponibles ensuite pour les mondes
     avancés et les défis.
  6. **Retouche LÉGÈRE du lagon** (5 niveaux d'entraînement ; le tutoriel
     « Premier rayon » et les 3 découvertes ne bougent pas) : surplus, fruits
     déplacés en bifurcation, pièges s3 — gagner reste facile, la couche
     ☀☀/☀☀☀ gagne des dents. Les noms, grilles, cibles et consignes ne changent
     pas (clés de sauvegarde intactes, preuve : verifier-lot-canne.mjs).
  7. **Le contrôle P2 entre dans la batterie** : tout niveau retouché ou nouveau
     porte un `solMin` gagnant qui ne ramasse pas tout. Exceptions documentées :
     « La chambre close » (la porte force le tour, les fruits sont dessus) et
     « Le tour du lagon » (le tour est sa propre récompense).
     *(15/08 : « La chambre close » a été redessinée, son exception est tombée —
     il n'en reste qu'une, « Le tour du lagon ». Voir §5 point 11.)*
  8. **Sauvegardes face aux retouches : pas de renommage.** Les niveaux
     retouchés gardent leur nom (donc un élève qui les avait réussis les garde) ;
     Gwenael dira aux joueurs de supprimer leurs données de site s'ils veulent
     revivre le monde. Rappel technique : la sauvegarde est le localStorage
     `soley-save-v5`, clé par niveau `monde:nom` ; les petits soleils sont
     recalculés à la volée contre la définition courante (un fruit ajouté ou une
     solution raccourcie peut en retirer un sans rejeu) ; les vrais leviers de
     remise à zéro sont le renommage (nouvelle clé — mais le nom est aussi la
     clé de CALC) ou le passage à `soley-save-v6` (remise à zéro générale).
  9. **Outils de migration morts = archives datées, en place.**
     verifier-lot1-comprendre.mjs (mort avec l'insertion de la canne :
     comparaison par index) et verifier-decoupage.mjs (mort avant) restent dans
     tests/soley/ comme preuves datées de leur lot — ni retirés, ni réparés,
     jamais en CI. *(11/11/2026 : retirés avec les quatorze autres, voir plus
     haut ; toujours lisibles dans l'historique git.)* Chaque nouveau lot apporte SON vérificateur (modèle :
     verifier-lot-canne.mjs).
  10. **L'atelier s'atteint par son URL, et par rien d'autre** (Gwenael, 15/08,
     choix explicite parmi trois options). `soley-atelier.html` n'a aucun lien
     entrant depuis le jeu : ni carte, ni bouton, ni mention. À ne pas confondre
     avec le mode classe `soley.html?classe`, qui ouvre les mondes du JEU —
     l'atelier est une page à part où tout est disponible par nature. L'activité
     élèves « concevez votre niveau » marche dès maintenant en donnant l'adresse
     en classe : le niveau d'un élève ne vit que sur son appareil et la remise
     passe par le bloc exporté. Une entrée visible serait une décision de v2.

- **La difficulté se MESURE** (15/08, lot « niveaux qui résistent »). Cinq grandeurs,
  produites par `solveur-etalon.mjs` (§5 point 13) : `E` espace exploré, `G`
  configurations gagnantes, `R` rang moyen de la première victoire en essais
  aveugles, `prof` plus petit nombre de pièces d'un plan gagnant, et `λ` défini par
  `R = λ^prof` — la largeur du tâtonnement à chaque pose. **Un niveau qui se gagne
  en 2 pièces ou moins est rejeté avant d'être montré** — c'était le défaut mesuré,
  sept des huit niveaux de la canne étaient dans ce cas. *(Le rapport écrit deux fois
  « 3 pièces ou moins » ; cinq des onze niveaux qu'il livre sont pourtant à 3, dont
  « La chambre close ». La règle réellement appliquée est celle-ci, et c'est elle que
  contrôle `verifier-lot-niveaux-durs.mjs`.)* `R` seul ne suffit jamais :
  l'ancienne « Chambre close » affichait `R = 15 929` — le chiffre le plus haut du
  jeu — avec `λ = 2,9`, c'est-à-dire neuf poses dictées l'une après l'autre. Ce
  n'était pas de la recherche, c'était de la longueur. **Allonger un couloir gonfle
  `R` sans faire chercher : toujours lire `prof` et `λ` à côté.** Et `R` reste un
  modèle d'essais aveugles, jamais un chronomètre : il sert à comparer des niveaux
  mesurés pareil, pas à prédire des secondes.
- **La densité n'est PAS le levier** (15/08, mesuré — corrige le diagnostic du 14/08,
  qui visait 40-60 % d'obstacles sur les niveaux tardifs). Un champ tiré au hasard à
  40 % : 60 champs sur 60 n'ont laissé passer aucune chaîne de trois prismes — à
  cette densité le plateau n'oriente plus, il interdit. Un champ dessiné dense à
  couloirs (54 %) reste jouable mais tombe à `λ = 2,4` : il DICTE au lieu de faire
  choisir. Les niveaux qui résistent le mieux tournent entre **14 et 36 %**
  d'obstacles, avec des couloirs longs et une boîte riche. Le vrai levier est la
  **profondeur du plan gagnant minimal** (passer de 2 à 4-5 pièces multiplie `R` par
  `λ²` ou `λ³`) ; la densité sert à une seule chose, mais elle est indispensable :
  **tuer les victoires courtes**, empêcher le plan à 2 pièces d'exister.
- **Le corps du fruit sous le rayon, sa fraction devant** (15/08, demande de Gwenael).
  Les fruits se peignent AVANT les rayons : la lumière passe dessus, et c'est ainsi
  qu'on la voit les cueillir — ça vaut pour les 135 fruits sans badge, dont 31 ont un
  rayon sur leur case. Mais un fruit À VALEUR porte une fraction, et un rayon qui la
  traverse la mange. Le badge est donc sorti dans sa propre passe de `redraw`, après
  les rayons (`fruitValSVG`, classe `g.fruitval`) ; une pièce posée sur la case le
  recouvre toujours, elle occupe la case. **Le défaut dormait depuis la création des
  fruits à valeur** : il n'était jamais apparu parce qu'aucun des 9 fruits à valeur
  n'avait jamais été posé sur un rayon. Le lot du 15/08 en a posé un — le douzième des
  « Deux chemins du sixième » — et l'a révélé. À retenir : **un défaut d'ordre de
  peinture ne se voit que le jour où les données l'exposent** ; c'est la troisième
  fois sur ce jeu (lambrequins, coude des miroirs, ce badge). Contrôle T11, §5 pt 14.
- **On ne dessine plus jamais la solution** (15/08). On fixe l'intention — grille,
  soleils, cases, portes, boîte —, on taille le champ, et c'est le solveur qui trouve
  les plans : `sol` et `solMin` sont des **sorties**, pas des entrées. Preuve à
  rebours que l'ancienne méthode coûtait cher : sur deux niveaux d'avant le lot, le
  solveur a trouvé des victoires PLUS COURTES que le `solMin` qu'on avait dessiné à
  la main (« Le tour du champ » 5 contre 6 pièces, « Quarts en croix » 3 contre 4) —
  on annonçait donc une exigence de maîtrise plus dure qu'elle ne l'était.

### Le sixième entre au lagon (15/08/2026)

1. **« Quarts en croix » est retiré.** Ses cibles étaient exactement celles de
   « La moitié de la moitié » (1/2, 1/4, 1/4) et sa ligne `CALC` était la même au
   caractère près : sur neuf niveaux, le lagon consacrait trois niveaux au quart.
   Le vérificateur du lot le PROUVE au lieu de l'affirmer.
2. **Le trou que ça a révélé** (constat de Gwenael, mesuré ici) : depuis la refonte
   du 15/08, les champs de canne servent 1/6, 1/8, 1/9 et 1/12 sans qu'aucun cours
   ne les ait jamais introduits — et la forêt, APRÈS, les « découvre » encore
   (« Des cases à 1/6 ?! », « Un huitième ?! »). La difficulté avait été mesurée,
   l'ORDRE DES NOTIONS ne l'avait pas été. Le sixième au lagon rend légitimes les
   compositions des mondes suivants.
3. **Deux niveaux, pas un.** Une découverte est PURE (règle du lot 1 « Comprendre ») :
   la remplacer par une découverte aurait rendu le lagon plus facile, l'inverse du
   but. Donc « Les six sixièmes » (découverte, boîte exacte, 1 ÷2 et 2 ÷3) PUIS
   « Le tiers de la moitié » (entraînement taillé au solveur). Le lagon passe à 10
   niveaux, le seuil de la canne à ⌈5×10/8⌉ = 7 (calculé, pas écrit en dur).
4. **Le nom dit le geste**, comme « La moitié de la moitié » : le sixième est le
   TIERS de la moitié. Les deux niveaux se répondent, et la règle générale
   (recouper une part multiplie le dénominateur) se lit dans la comparaison des
   deux cartes de savoir, sans être énoncée abstraitement.
5. **Le cours du sixième ne donne PAS la route `1/3 ÷ 2`** : c'est ce que
   « Les deux chemins du sixième » demande de trouver aux champs de canne. Un
   prédire révèle un NOM, jamais une STRATÉGIE que le jeu demande de chercher
   (règle du 14/08). Il n'a donc pas de prédire du tout : c'est le plus court des
   quatre cours, l'élève sait déjà couper.
6. **Le fruit à valeur reste la découverte de la canne** : le letchi du nouvel
   entraînement est un fruit ordinaire. On ne prend pas à un monde sa seule
   mécanique neuve.
7. **La difficulté est MESURÉE, pas estimée** (`tests/soley/atelier-niveaux.mjs`) :
   « Le tiers de la moitié » demande 4 pièces pour gagner (R = 5 534) et 6 pour
   cueillir le letchi (Rtout = 37 445, 5 plans gagnants sur 35) — la résistance est
   dans la couche ☀☀, pas dans la victoire (idée 32). Le champ n'a été dessiné par
   personne : le solveur a trouvé `sol` et `solMin`.
8. **Les étiquettes des rayons sont CENTRÉES SUR LEUR RAYON**, quelle que soit
   l'orientation — comme dans l'original, que Gwenael a rouvert pour comparer
   (« c'est toujours centré, je pense qu'il va falloir qu'on fasse ça »). Avant, le
   décalage vers le haut faisait deux règles selon l'orientation : posée sur le
   rayon quand il était vertical, flottant au-dessus quand il était horizontal. Ce
   qui rend l'étiquette lisible n'est pas sa place mais son LISERÉ sombre
   (`paint-order:stroke`) — la preuve était déjà à l'écran sur les rayons verticaux.
   Effet de bord heureux : le bug du « 1 » avalé par le soleil disparaît de
   lui-même, puisque le décalage ne ramène plus l'étiquette en arrière vers sa
   source ; un garde-fou la fait tout de même glisser le long du rayon dans les
   4 cas (sur 451) où elle tomberait encore dans un soleil.
   **La couleur est conservée** (l'original écrit en blanc) : chez nous la couleur
   dit le dénominateur réduit, c'est une règle du jeu — l'étiquette de la même
   couleur que son rayon renforce le lien, le blanc le casserait.
   **Écrire la valeur à une taille qui TIENNE dans l'épaisseur a été essayé et
   écarté** : l'épaisseur EST la valeur (entier 24 unités, demi 12, sixième 4 sur
   une case de 100), il ne resterait que 17 px pour l'entier et 8 pour le demi.
   L'étiquette garde donc sa taille pleine et déborde du rayon : c'est ce que fait
   l'original.
9. **Espacement de la fraction** (même œil, même jour) : le dénominateur montait à
   3 unités sous la barre quand le numérateur en avait 5,5 au-dessus, et le halo
   sombre de la barre mangeait le reste. Le dénominateur descend de 10 à 12,5.
   Taille des chiffres inchangée — c'est la même correction que sur les maisons le
   14/08.
10. **Patates de corail au lagon** : les obstacles du lagon ne sont plus des roches
   de basalte. `corailSVG` réutilise EXACTEMENT les trois silhouettes de `rockSVG`
   (la lecture du plateau ne change pas d'un pixel), seule la peau change — sillons
   de corail cerveau, couleur vivante. Même principe que `canneSVG` pour la canne :
   re-peau des obstacles monde par monde (pilier Habiller). Les sept autres mondes
   gardent leur basalte.
11. **Icône du lagon** refaite (bandes sable / eau turquoise / écume de la barrière /
   océan, deux patates de corail) : l'ancienne était un rond turquoise qui, à 46 px,
   ne disait rien. Choix de Gwenael sur planche de quatre pistes.
12. **Une promesse de consigne se prouve au solveur, à la couche où elle est vraie**
   (17/08, lot vérité). Trois mensonges mesurés le même soir : « Recoller les
   morceaux » promettait la lentille pour gagner alors que seule la couche FRUITS la
   force (sans elle, Gtout = 0 sur l'espace éclairé complet — la consigne déplace la
   promesse sur les goyaviers au lieu de la supprimer) ; « L'addition du marché » se
   gagnait sans addition (rangée du soleil libre, et le ×3 « piège » offrait
   1/3 × 3 = 1) — cible redessinée : mur + passes 2/3, l'addition devient
   obligatoire, prouvé par espaces épuisés sans lentille/×2/÷3 ; et le ÷3 piège des
   boîtes 4-5 du lagon montrait la « nouvelle couleur » avant sa découverte —
   remplacé par des ÷2 d'orientation trompeuse, mesurés pour que la résistance
   survive (518→371, 1 907→1 091). Corollaire gravé en test permanent : **le ÷3
   n'apparaît dans aucune boîte avant `dec:'tiers'`**. Cas connu laissé ouvert : le
   ÷2 de « Zigzag dans le corail » (renommé au lot H) précède aussi sa découverte,
   mais sa consigne ne promet rien — décision à prendre (le retirer ferait R 175 → 74).
13. **Les pitons passent devant la forêt, et rendent leurs niveaux à lentille**
   (17/08, lot pitons-2 — décision de Gwenael du 16/08, « sinon les pitons passent,
   oui, je suis d'accord » ; « la comparaison en sixième, c'est plus facile que
   l'addition »). Mesuré avant de bouger : cinq des sept niveaux du monde n'ont
   jamais eu besoin de la lentille ; les deux autres (« La passe étroite »,
   « Le tamis ») déménagent en forêt, où la lentille est chez elle. « La passe
   étroite » devient le premier niveau du jeu où elle est OBLIGATOIRE pour gagner —
   placée APRÈS « Deux tiers » (doctrine du 18/08 : on ne force jamais une
   addition avant de l'avoir apprise ; forcer APRÈS, c'est un puzzle).
   L'équivalence s'enseigne désormais AVANT que la forêt exige les doubles
   écritures. Le verrou reste doux : la forêt s'ouvre par 5 réussites aux pitons,
   dont le plus dur exigé est très sous le plafond « personne n'est bloqué ».
   COÛT ANNONCÉ ET ACCEPTÉ : deux clés de sauvegarde changent (pitons:→foret:),
   les joueurs actuels y perdent deux petits soleils, rejouables en une minute
   (« aujourd'hui les seules sauvegardes au monde sont celles de Gwenael et de ses
   cousins »). Le « Nouveau : la passe ! » suit la première passe du jeu sur
   « Quel rayon passe ? » — l'avertissement du lot H est réglé le jour même du
   déménagement, pas oublié.
14. **La doctrine des additions, et le cours à la cueillette** (18/08, décision de
   Gwenael). Une addition ne se FORCE jamais avant d'avoir été apprise : la
   découverte la force naturellement par sa cible (« Deux tiers » : 2/3 ne s'obtient
   pas d'un seul rayon — règle §5.16, inchangée), et un puzzle peut l'exiger APRÈS
   (« La passe étroite », « Le tamis », « L'addition du marché »). Mais AVANT
   l'apprentissage, on ne force pas : sur « Recoller les morceaux », gagner reste
   libre — et quand l'élève cueille les DEUX goyaviers (qui, eux, exigent la
   lentille, mesuré Gtout = 0 sans elle), il vient de faire sa première addition
   de lui-même : le cours « Recoller deux moitiés » apparaît à CE moment. C'est le
   QUATRIÈME déclencheur, `coursFruits:` — après une victoire qui ramasse tout,
   une seule fois, même registre save.cours ; le bouton « Revoir » de la carte ne
   l'offre qu'une fois mérité (le mode classe ouvre tout). Quatre métiers
   désormais : `dec` enseigne et jalonne · `cours` enseigne après la victoire ·
   `intro` explique avant de jouer · `coursFruits` célèbre le geste accompli.

- **Un compteur se recale sur la vérité mesurée, il ne s'incrémente pas** (18/08).
  Le lot pitons-1 faisait passer la carte du catalogue de « 70 casse-têtes » à
  « 72 » pendant que la méta, la description, l'annuaire et la vignette passaient
  à 73 : il avait ajouté +2 au lieu de rejoindre le compte réel, et le compteur
  mentait déjà d'une unité avant lui (70 pour 71 niveaux). Le test avait été mis à
  jour au même compte — `tests/soley-public.test.mjs` exigeait « 73 niveaux » et
  « 72 casse-têtes » dans **deux lignes consécutives, pour la même ressource**.
  **Un test aligné sur l'erreur la scelle au lieu de la révéler :** l'écart se
  recopiait de lot en lot, invisible à toute batterie. Les quatre compteurs publics
  de Solèy se vérifient ENSEMBLE, jamais un par un : méta de `soley.html`,
  `description` ET `cardDescription` du catalogue, annuaire
  `toutes-les-ressources.html`. La vignette `soley.svg` n'en porte plus depuis le
  23/12/2026 : refaite avec les dessins du jeu (cases du lagon, de Cilaos et de
  Mafate, letchi, mangue, ananas, miroirs, ÷3), elle est à reprendre quand
  `render.js` change ces dessins-là, et son `?v=` à monter dans le catalogue.
- **Un vérificateur de lot et une batterie Playwright lisent l'ARBRE DE TRAVAIL,
  pas le commit qu'on croit tester** (18/08, erreur commise deux fois dans la même
  session). Lancer `verifier-lot-pitons-demenagement.mjs` depuis la pointe d'une
  chaîne où le lot suivant est déjà appliqué sort des ÉCHECS qui décrivent
  exactement le contenu du lot suivant ; lancer `test_soley.py` **sans `--root`**
  depuis la branche d'un lot non fusionné compare les attentes de ce lot au site
  qui porte le précédent. Les deux fois, la remesure au bon endroit est sortie
  TOUT VERT. **Avant toute batterie : quel arbre est sorti, et contre quoi je
  mesure ? Pour le rituel d'après-fusion, `git checkout origin/main` d'abord.**
- **Un paquet reçu d'une autre session décrit le monde du jour où il a été écrit**
  (18/08). Trois commandes avant de croire son mode d'emploi : `git fetch` ;
  contrôler l'existence dans `main` d'un fichier neuf du lot (le lot 1 des quatre
  lots y était DÉJÀ) ; comparer les `index <blob>` du patch aux
  `git rev-parse origin/main:<chemin>` (la base annoncée était périmée de sept
  commits, deux fichiers du catalogue avaient dérivé). **Quand les récits
  divergent, GitHub tranche** — et `git am -3` absorbe une dérive sans conflit,
  mais cela se VÉRIFIE après coup : diffstat conforme à la liste attendue, et le
  contenu des commits intercalés recompté avant/après.

### L'atelier des élèves, étape 1 sans serveur (17/12/2026)
Demande de Gwenael : les élèves créent leurs niveaux, les signent, en jugent la
difficulté, et les autres y jouent ; accessible seulement à partir d'un certain monde.
Décisions prises pour ce lot (à valider par Gwenael) :
- **Ouverture = lagon réussi** (`monteeFaite('lagon')`, le seuil qui ouvre le monde
  suivant, découvertes comprises). La palette suit les mondes RÉUSSIS : lagon →
  miroir, ÷2, ÷3, demis à huitièmes ; canne → 1/9, 1/12, fruits marqués et palissades (ces deux-là aussi par la forêt) ; pitons → passe étroite ;
  forêt → lentille et sommes (3/8, 5/12…) ; volcan → loupes et fractions > 1 ;
  soleils → soleils qui valent 2, 1/2, 1/3. `?classe` ouvre tout.
- **Publiable seulement si l'élève l'a GAGNÉ** : sa pose gagnante devient la `sol`
  du lien. Refusés : niveau gagné plateau vide, aucune maison qui demande une
  fraction, solution qui ne gagne pas.
- **Difficulté mesurée, pas déclarée** : le solveur-étalon (espace éclairé) porté
  dans le navigateur, dans un Worker, budget 150 000 nœuds ou 12 s. Échelle de
  l'audit pédagogique §5.6 : Facile R < 100, Moyen < 1 000, Dur < 10 000,
  Redoutable au-delà (ou aucune victoire trouvée). L'avis de l'élève est affiché à côté.
- **Signature** (refaite le 18/12/2026, décision de Gwenael : « on garde son prénom,
  ou anonyme s'il veut ») : prénom = UN mot en lettres latines (accents compris), ou deux
  reliés par un tiret, 20 car., sans chiffre ni espace (`prenomValide` : « Léa Dupont »,
  alphabets sosies et lettres invisibles refusés, contre-avis Codex) ; ou bouton « Rester
  anonyme » (`a` vide → « d'un auteur anonyme », prénom masqué à l'écran). Limite assumée :
  un nom de famille tapé SEUL ne se distingue pas d'un prénom. **Titre sans texte
  libre** (pas de gros mots possibles) : un lieu (`NOMS_TITRE`, 20, avec genre) + un
  adjectif accordé (`ADJ_TITRE`, 20) + un dessin parmi 12 (`i` 0..11, `DESSINS` dans
  atelier-eleve.js) = 4 800 combinaisons. Un lien dont le titre n'est pas dans les
  listes est refusé. Jamais de nom de famille demandé. Les niveaux gardés sur l'appareil
  par l'ancienne version (titre libre) ne sont pas perdus : plateau gardé, titre oublié,
  « Ancien niveau : choisis-lui un titre » (`decoder(code, true)`, jamais pour un lien reçu).
  La signature en cours (anonymat, lieu, adjectif, avis) est gardée dans `signe`.
- **Pas d'envoi au professeur** (envoi par courriel essayé puis écarté le 18/12/2026 :
  « ce n'est pas une priorité », les élèves partagent entre eux en classe).
- **Bouton dans le jeu** : « Crée ton niveau et partage-le » en pied de la carte,
  visible une fois le lagon réussi (ou en `?classe`).
- **Partage par lien** `#n=` (JSON compact v1 en base64url, ≤ 3 000 car.), QR code
  fait maison (`qr.js`, sans dépendance). Le lien est une DONNÉE EXTERNE : clé
  inconnue, type, borne ou solution perdante → lien refusé entier, jamais « réparé ».
- **Mémoire à part** : `soley-mes-niveaux` (brouillon + 30 liens), relue par la
  même validation. `soley-save-v5` est lue (progression), jamais écrite.
- **Lot « lisibilité » : SVG illustré, pas de 3D ; la plaque-fraction tranche la
  question ouverte du 14/08** (17/12/2026, direction de Gwenael après l'audit visuel
  `soley-audit/audit-visuel.md`, périmètre P1). La case n'a plus ni porte ni fenêtre :
  sa façade est une **plaque crème qui prend presque toute la case** (`PLAQUE` dans
  render.js), sous un **toit rouge à lambrequins en bandeau** (le kiosque de la forêt
  suit le même patron, toit en bardeaux et poteaux). Chiffres de **19 → 38 unités**
  (15 → 32 à deux chiffres) : à 31 px de case, la police passe de 5,9 à 11,8 px ; à
  37 px, de 7,1 à 14,2 px. Écriture étagée conservée ; les autres écritures (1, 0,5,
  25 %) prennent la plus grande taille qui tient (`largeurEm`), « % » précédé d'une
  espace fine insécable à l'affichage seulement. Case servie : fond plus clair, deux
  **fenêtres qui s'allument en or**, anneau vert devenu un carré arrondi au bord de
  la case (un cercle disparaissait derrière la plaque). **Case à porte orientée :
  la maison est rentrée à 80 % et la palissade se peint PAR-DESSUS** (dessin de la
  palissade inchangé) — chiffres à 30 unités, 1,6 fois l'ancienne taille.
  **Fruits redessinés** d'après la maquette (letchi en grappe bosselée, mangue José
  en haricot vert-jaune-rouge, ananas Victoria à grande couronne, goyavier sur rameau
  avec son calice) : contour sombre commun `#3a1d12`, aplats sans dégradé (les
  compteurs les dessinent dans d'autres SVG), mêmes clés, même repère centré. Badge
  du fruit à valeur agrandi (r 19 → 23, chiffres 15 → 19), toujours devant les rayons
  (T11). **Rayons : plus aucun `filter:drop-shadow`** ; halo = second trait
  (`beamhalo`, +10 d'épaisseur, 22 % d'opacité) peint dessous, couleur et épaisseur
  du rayon inchangées ; masqué pendant le tracé de la victoire (`:has(.win-draw)`).
  **Plateau en deux couches** : `g.couche-decor` (fond, grille, obstacles, passes)
  n'est redessinée que si le plateau change ; la couche jeu (tout ce qui suit) est
  refaite à chaque coup et reste À PLAT, en enfants directs du plateau (T11 lit
  l'ordre de peinture parmi eux). C'est le prérequis des animations d'ambiance —
  **qui ne sont PAS dans ce lot**. Restent pour la suite : fonds et obstacles par
  monde, animations, `drop-shadow` des rayons de l'atelier (atelier.js) et des
  scènes de cours (engine.js), étiquettes des passes, pièces posées à 31 px.

- **Lot « décors par monde et mouvement » : un fond et des obstacles par monde,
  une ambiance qui bouge à peine** (17/12/2026, direction de Gwenael : SVG illustré
  et animé, pas de 3D ; plan P2 de l'audit visuel). **Mêmes cases bloquantes, aucune
  donnée ni règle touchée** : seule la peau change, et elle doit se lire « on ne
  passe pas » (silhouette pleine, contour sombre). Table unique `PEAUX` (render.js),
  où le jeu ET l'atelier puisent : lagon = corail branchu rose sur sa patate de
  corail cerveau (le mot « patate de corail » des consignes reste vrai) ; canne =
  touffe à pied commun, feuilles-rubans qui retombent, flèche argentée une touffe sur
  quatre ; pitons = aiguilles à facettes, mousse au pied ; forêt = la fougère du
  16/08 INCHANGÉE (sa couronne respire) ; volcan = basalte à facettes, fissures de
  lave qui pulsent, braises ; soleils = nuages d'orage (monde du ciel) ; marché =
  caisses, sacs de goni, soubiks ; **tunnels (tunnels de lave) et Mafate (remparts à
  crête verte) = murs qui se RACCORDENT** (`contourMur` : chaque case regarde ses
  quatre voisines — on lit des couloirs, plus de « visages tristes »). Fond propre à
  chaque monde (`FONDS`/`fondSVG`, sombre et désaturé : les sept couleurs de rayons
  gardent leur contraste), coupé net au bord du plateau (svg imbriqué). Le vocabulaire
  suit la peau (atelier, `NOMOBST`) ; les consignes existantes restent vraies
  (« roche » des tunnels, « remparts », « muraille »), aucune n'a été modifiée.
  **Animations : uniquement `transform`/`opacity`, cycles ≥ 3 s, ≤ 25 éléments animés
  par plateau** (budget tenu dans `redraw`, au plus un obstacle sur deux ; max mesuré
  14), dans la couche décor ; les fruits se balancent (couche jeu, phase recalée sur
  l'horloge pour ne pas « sauter » à chaque coup). Rien de ce qui se LIT ne bouge
  (cases, fractions, passes, portes). **Coupées** par prefers-reduced-motion et par
  le bouton « Animations : oui/non » de l'accueil (à côté de « D'où vient Solèy ? »),
  mémorisé dans la clé À PART **`soley-reglages`** — jamais dans `soley-save-v5` ;
  **figées pendant un cours ou un Coup de pouce** et onglet caché. Contrôle T17 de
  la batterie (vu rouge quand on retire la règle CSS du réglage).

- **Lot « carte des mondes » : « la montée », de la mer à Mafate** (17/12/2026,
  direction de Gwenael : une présentation des mondes « plus moderne », façon jeu
  mobile, SVG illustré et animé, pas de 3D ; § 4 de l'audit visuel). La liste
  `.wrow` devient une **carte verticale qui défile** : le lagon de l'Ouest en bas
  (océan, récif, lagon turquoise, plage à filaos), puis les champs de canne, les
  pitons, la forêt des Hauts (fougères, cascade), la Fournaise qui sort de la mer de
  nuages (monde des soleils au lever du jour), le marché d'une place des Hauts, le
  champ de lave des tunnels, et Mafate en haut (remparts, îlets) — l'ordre de WORLDS,
  pas la carte exacte de l'île : c'est le geste de « monter dans les Hauts ». Un
  **sentier** relie les neuf médaillons ; **doré jusqu'au monde en cours** (le
  dernier ouvert par la progression — `?classe` ouvre tout mais ne déplace pas le
  joueur), pointillé pâle au-delà ; **petit soleil-joueur** au-dessus du monde en
  cours ; anneau de progression autour de chaque médaillon, compteur ✔ et petits
  soleils sur la plaque. **Mondes fermés dans la brume** (retirée le 23/12/2026 ; pas en mode classe),
  médaillon d'argent, cadenas, **condition entière** de `portesDeMonde` (les deux
  portes du chemin de l'école, « — ou »). La phrase de présentation d'un monde ne
  vit plus que sur l'écran du monde. **Les crochets historiques sont gardés**
  (`.wrow[data-w]`, `.locked`, `.wcond`, `.classebadge`, `#hometot`) : aucun test n'a
  eu à changer. Colonne de 460 px au plus (340 px en téléphone couché, pour voir
  deux mondes), dont le paysage — un SVG cinq fois plus large — continue sur les
  côtés d'un grand écran ; `#wlist` le coupe (zéro défilement horizontal). Compteur
  en pastille collée en haut ; pied (Refraction, Animations, « D'où vient Solèy ? »)
  sur le bleu de l'océan. **À l'ouverture la carte glisse sur le dernier écran du
  trajet jusqu'au monde en cours** ; au retour d'un monde, elle se recadre sans
  mouvement sur le monde quitté. **Entrée dans un monde** : l'écran change tout de
  suite, un voile à la teinte du monde grossit depuis le médaillon (0,42 s) et la
  liste apparaît en fondu — rien n'attend l'animation (la batterie clique et lit
  aussitôt). **Animations** : 22 éléments `.anim` + la respiration du monde en cours,
  `transform`/`opacity` seulement, cycles ≥ 3 s ; coupées par « Animations : non »,
  prefers-reduced-motion (ni voile ni glissé) et onglet caché.

- **Lot « carte péi » : la carte redessinée d'après la liste de Gwenael** (17/12/2026,
  PR #1504). Ses retours : filaos trop grands, « les feuilles touchent le sable » ;
  champs de canne en vrais **carreaux pleins de cannes debout**, qui bougent au vent ;
  montagnes **sans neige**, une chaîne comme vue de Cilaos ; une cascade qui coule et
  dont on voit d'où elle sort ; la lave qui coule, les roches revues ; un tunnel de lave
  **naturel** (« pas construit par l'homme ») ; icônes de Mafate et des pitons à refaire ;
  de vraies constellations (le Scorpion) ; le logo maths&go petit, en bas à côté de
  « D'où vient Solèy ? » ; « du mouvement partout ». **À garder** : le marché forain, le
  ciel, les petites cases de Mafate. **Refusé** : des maisons sur la carte, la neige.
  Dessins faits d'après des photos de l'île (recherche web, pas le navigateur). Le ciel
  monte de `CIEL` = 160 unités au-dessus de Mafate pour les constellations, **calculées
  depuis les coordonnées des étoiles** (Scorpion, Croix du Sud, Orion, Sagittaire).
  **Chaque monde est une zone** (`<g class="zone" data-z>`) qui ne s'anime que quand
  l'élève y est arrivé (sinon `.endormi`) ET qu'elle est à l'écran (sinon `.hors-vue`,
  `animation:none` et pas une pause : Chrome ne lui garde alors aucun calque) —
  `eveillerZones` + une `.vigie` invisible par monde (IntersectionObserver) ; le nœud
  du décor est réutilisé d'un `renderHome` à l'autre. **Ce que coûte le mouvement** :
  Chrome fait un calque par élément animé, plus un calque pour ce qui est dessiné APRÈS
  lui et le recouvre. Donc dans chaque zone les animations sont dessinées à la fin et
  regroupées par rythme (étoiles en 3 groupes, cannes en 3 bandes « risée » par rangée,
  filaos entiers en 3 groupes selon la hauteur du pied, reflets qui glissent dans la
  coulée — un clip — au lieu de 14 paquets), une seule animation par oiseau ou
  chauve-souris (`mt-orbe`, `mt-volette`), et les animations des ailes du décor
  (`.aile`, hors de x −80…480) restent au repos sur un téléphone en portrait (≤ 640 px).
  Mesures (390×844, CDP LayerTree) : 221 → 82 éléments animés ; calques 322 → 37 à 87
  en mode classe selon l'endroit, 87 → 20 à 39 en mode élève (main : 47). Décor
  ≈ 250 Ko de SVG, construit une fois. Règles inchangées : `.anim`,
  `transform`/`opacity`, cycles ≥ 3 s, crochets `.wrow[data-w]`, `.locked`, `.wcond`,
  `.classebadge`, `#hometot`.
  **Retouche du 18/12 (PR #1507)** : « sur la plage, on a l'impression qu'il pleut ».
  Des traits fins, droits et pâles qui descendent se lisent comme de la pluie : aiguilles
  de filaos, bois gris-bleu en traits verticaux, longues tiges grises des flèches de
  canne. Puis : « sur les plages, il n'y a pas d'arbres sur le sable ; ils sont au bord,
  à la liaison entre les champs de canne et la plage » → plus aucun arbre sur le sable,
  seul reste le bois (vert, en boules) de l'arrière-plage ; `mt-balance` supprimé.
  Même jour : **pas d'édifice religieux sur la carte** (demande de Gwenael) : l'église du
  village des pitons est remplacée par deux petites cases.

### Atelier des élèves fiabilisé (18/12/2026, revue Codex des ateliers)
- La victoire est gardée dès que le moteur la constate : `startCelebration` (engine.js) est
  enveloppée par l'atelier élève et appelle `garderVictoire` d'abord ; recharger la page ou
  retoucher « Gagner » pendant l'animation ne la perd plus.
- Le lien affiché est TOUJOURS celui du niveau affiché : toute retouche (plateau, boîte,
  solution, avis, prénom, titre) et « Modifier » dans « Mes niveaux » l'effacent avec son
  QR code et ses messages (`oublierLien`). Une réponse de copie arrivée après coup est
  ignorée (`genLien`).
- Les messages du lien (prêt, 31e niveau retiré, stockage refusé, copie impossible) vivent
  DANS le bloc du lien (`#elliendit`), au-dessus du champ : un seul défilement. Le retrait
  du plus ancien n'est annoncé que si l'écriture a réussi.
- Une adresse qui veut être un partage (`#n…`, `#niveau=`) mais illisible montre l'écran
  « Niveau partagé » avec un conseil adapté ; la version du lien est vérifiée en premier.
  Le bandeau ne garde jamais l'auteur d'un lien précédent.
- Chaque niveau reçu a un nom interne propre (empreinte du code) : deux niveaux du même
  décor ne partagent plus victoires ni défi. Pas de « Défi de maîtrise » sans solution de
  référence (`parNiveau` > 0), ni « au plus 0 pièce ».
- Messages ramenés à l'écran (`montrer`), lien hors de la signature (visible même pour un
  ancien niveau), copie refusée expliquée, compteur « n/30 » et 31e lien annoncé, lignes
  de « Mes niveaux » repérées par leur code (deux onglets).
- Lettres des cases : `LETTRES_CASES` (A–Z) ; le jeu et l'atelier élève restent à 6 maisons.

### Atelier du professeur fiabilisé (18/12/2026, revue Codex des ateliers)
- Un objet « en main » qui n'existe plus ailleurs (déplacement en cours, pièce à sceller)
  n'est jamais lâché : changer d'outil, toucher la boîte, Jouer ou Exporter le reposent
  d'abord (`reposerSiTenu`). Il revient à sa PLACE dans son tableau (`index`) : les lettres
  des maisons ne changent pas après un déplacement, même annulé.
- Export : `txtStr` = `JSON.stringify` (consigne sur plusieurs lignes, guillemets). Un bloc
  périmé (refus d'export, niveau changé depuis) n'est plus copiable. La barre du haut ne
  dit qu'une ligne (« n points à vérifier ») ; la liste est sous « Exporter le niveau ».
- Fraction mal tapée (« 1/0 », « 0 », « a ») : le champ le dit sous lui-même, le niveau
  garde l'ancienne valeur.
- « Jouer » refusé si la boîte est vide (les pièces scellées ne comptent pas) ; import
  refusé si le plateau sort des bornes 5-12 × 4-8 ou si un objet est hors du plateau.
- Lien d'élève : le refus dit QUEL objet est en trop ou manque (soleils, maisons…).
- Contre-avis Codex (même jour) : le brouillon s'enregistre TOUJOURS tel qu'il serait objet
  reposé (`niveauComplet`) — sceller, régler puis déplacer vite, retoucher en tenant un
  objet ne perdent plus rien au rechargement ; la grille ne change pas sous un objet tenu ;
  prendre pour déplacer ne périme plus les solutions (seule la pose le fait) ; un bloc
  exporté s'efface dès que le niveau change et « Copier » ne copie que l'export du niveau
  actuel ; fermer une fiche sur une fraction invalide rend la valeur d'avant ; l'import
  refuse coordonnées non entières et solutions hors plateau ; les réglages pédagogiques
  d'un niveau du jeu (intro, cours, coursSiAbsent, coursFruits, defi) voyagent dans
  `garde` (non lu par le moteur) et ressortent à l'export.

### Ateliers au clavier et au doigt (18/12/2026, revue Codex des ateliers, G13)
- Le focus survit aux redessins (`selecteurDe` / `rendreFocus` : on retient l'élément par
  son id ou ses data-*, puis on le rend à son remplaçant) : plateau, palette, boîte.
- Fiche du professeur : le focus revient à la case ou à la pièce qui l'a ouverte ; Tab
  reste dans la fiche ; changer une direction garde le focus sur le bouton touché.
- Cibles : boutons « mini » 44 px (prof et élève, ✕ de « Mes niveaux » 44 px de large).
  Textes : noms des pièces de la boîte du prof 12 px, sous-titres de l'atelier élève 12 px.
- Contre-avis Codex (même jour) : `garde-focus.js` (les deux ateliers) rend le focus quand
  son élément disparaît, se cache ou se désactive (dernière pièce retirée, 12e colonne…) :
  à son remplaçant, sinon au premier bouton du plus proche conteneur visible, jamais à un
  champ (clavier du téléphone). Fiche du prof vraiment modale : reste de la page `inert`,
  piège Tab au niveau du document, dépliant « flèches une à une » qui reste ouvert, focus
  gardé dans la fiche après « Supprimer » un brouillon. Boîte du prof : la case s'élargit
  pour « Prisme ÷2 » (le nom débordait sur ÷3). Listes : lignes de 44 px, noms longs à la
  ligne, détails à 12 px.
- Limite assumée : à 12 colonnes en portrait, une case du prof fait 28-31 px (la largeur
  de l'écran borne le plateau) ; l'atelier conseille de tourner le téléphone dès 10 colonnes.
  Sur iPhone, Safari ne passe par Tab que sur les champs de saisie (réglage du système).

### Ateliers complétés (23/12/2026, demandes de Gwenael)
- Professeur : les valeurs (soleil, case, fruit, passe) se tapent dans la fiche de l'objet posé.
  Des boutons 1/2, 1/3… ont été essayés puis RETIRÉS (« je préférais ça ») : ne pas les refaire.
  Ajouté : « Défi et points de cours » (`defi`, `intro`, `cours`, `coursFruits`) dans la fiche du
  niveau ; `dec`, `coursSiAbsent` et `solB` restent seulement conservés.
- Professeur : bouton « Mesurer » (`mesurerNiveau`, atelier.js) — le solveur et le budget de
  l'atelier élève (150 000 nœuds ou 12 s, Worker), donc le même verdict ; il s'efface dès que
  le plateau ou la boîte change.
- Élève : fruits marqués et palissades, ouverts par la canne OU la forêt (l'élève peut sauter la
  canne) ; `?classe` ouvre tout. Lien, toujours format v1 : fruit `[x,y]` ou `[x,y,n,d]`,
  maison `[x,y,n,d]` ou `[x,y,n,d,porte]`.
- Élève : flèche ronde « ← » vers le jeu (étapes et niveau reçu) ; une étape faite porte « ✓ »
  (le rond vert de l'étape suivante n'était pas compris).
- `sunSVG` pose un disque jaune uni sous le dégradé : un soleil sans `#sungrad` n'est plus vide.
- **Les gestes de l'atelier élève (23/12/2026 soir, demande de Gwenael : « déplacer facilement »)** :
  même règle que dans le jeu, le MOUVEMENT tranche. Glisser un objet posé (10 px) le déplace, les
  rayons suivent ; case prise, dehors ou Échap : il rentre chez lui. On tire aussi depuis la palette.
  Toucher un objet ouvre sa FICHE (réglages, Copier, Supprimer) ; toucher ailleurs la ferme sans
  rien poser. Pas de mode « main », pas de sélection multiple (écartés avec lui). La gomme reste.
- Pendant un glissement, seul `#eldessin` est refait : retirer la case d'où part le doigt
  couperait le geste sur téléphone.
- L'objet déplacé saute de case en case, sans copie volante, qui le montrait en double et cachait
  le plateau (24/12/2026, Gwenael). Il garde sa taille, au doigt comme à
  la souris, et un cadre entoure la case visée : vert, ou rouge si elle est prise. Tiré de la palette, il vole jusqu'au plateau,
  puis entre dans la case visée (`essayer`). Batterie : E32.
- Annuler / refaire (80 pas, Ctrl+Z, Ctrl+Y) : l'état d'avant revient AVEC sa victoire. L'historique
  vit le temps de la page et s'arrête à « Modifier » un autre niveau.
- Outils en trois volets (Décor, Pièces, Plateau) ; debout, le plateau et la barre restent collés en
  haut quand il reste 150 px dessous (`coller`). Batterie : E20 à E26, à la souris ET au doigt.
- **L'atelier élève sait refaire les niveaux du jeu (23/12/2026 soir)** : 10 × 9, 14 pièces,
  3 soleils, 4 pièces scellées (🔒 dans « Pièces »), toute fraction jusqu'aux 24es (« Autre… »), écritures
  2/4, 0,5, 50 %, prisme ÷3 qui renvoie un rayon en arrière, « Décaler tout ». E27 reconstruit les niveaux du jeu
  bouton par bouton : tout ajout au jeu qui manque à l'atelier la fait échouer. Seul « Le grand
  marché » n'y est pas (50 % d'un soleil qui vaut 2 : il lui faut sa phrase) ; un % n'est offert
  que si tous les soleils valent 1. Ouverture : 2/4 après les pitons, « Autre… » après la forêt,
  virgule, % et pièces scellées après le marché.
- **Tous les sens d'une pièce d'un coup (24/12/2026, Gwenael)** : volet « Pièces » (ex « Boîte ») ; on
  choisit la pièce, puis un toucher sur un sens l'ajoute (8 miroirs, 8 prismes ÷3, 12 des autres, `SENS`).
  Plus de boutons ↻ ⇄ sous chaque pièce. Les pièces continuent de s'ouvrir monde par monde, SANS phrase
  d'explication ajoutée (tout ouvrir d'emblée : proposé, écarté par lui). L'aide « Pose une maison » se lit
  sous le plateau ; Annuler / Refaire portent la flèche dessinée d'EquaSPLAT. Batterie : E30, E31.
- Lien : clés facultatives `x` (scellées) et `u` (écritures, jamais du texte libre : l'écriture se
  calcule). 2/4 voyage comme fraction. Le serveur doit suivre (`lib/soley_niveaux.php`) et annoncer
  `format: 2` ; tant qu'il ne le dit pas, l'atelier retient les niveaux hors `ancienFormat()` et
  l'explique (E29).

### Les univers inventés de « Crée ton niveau » (24/12/2026, demande de Gwenael)
- Huit univers hors de La Réunion, seulement dans l'atelier des élèves (« Loin de La Réunion ») : espace,
  dragons, chats, pyramides, dinosaures, banquise, pirates, jeu vidéo rétro. Aucun niveau du jeu ne s'y passe.
- Depuis le 25/12/2026, les neuf mondes de La Réunion montrent aussi leur paysage pendant qu'on construit (avant : fond bleu uni).
- Tout est dans `univers.js` (chargé AVANT render.js) : fond, six obstacles, maison endormie puis réveillée,
  objet à ramasser, soleil. render.js y passe par `univers(w)`, qui rend `null` si le fichier n'est pas chargé.
- Dessins à nous : aucune marque, aucun personnage ni décor connu, rien d'effrayant, aucun signe religieux,
  jamais de bras tendu. Ni dégradé ni identifiant. Fond sombre. Ce qu'on ramasse se comprend d'un coup d'œil
  (des cristaux dans l'espace : « j'ai pas trop compris » → une étoile filante).
- La variante d'un obstacle suit son rang et non sa case : un chat qu'on déplace reste le même chat. Les blocs
  des pyramides se soudent en murs ; un bloc seul devient une statue.
- Le lien accepte ces univers (`UNIVERS_LIEN`). L'envoi au prof demande que le serveur annonce `format: 3`
  (`SOLEY_NIVEAU_MONDES` dans `lib/soley_niveaux.php`, 25/12) ; sinon, l'atelier le dit et propose le lien. Batterie : E33.

### L'écran de jeu sur téléphone (18/12/2026, revue Codex sur iPhone)
- **La phrase du niveau reste** : Codex a mesuré qu'en portrait le plateau est limité par
  la LARGEUR dans 65 vues sur 70 ; la cacher ne grandit pas une case d'un pixel.
- **Astuce « Tourne ton téléphone »** : un ✕ la ferme ; elle ne revient plus dès que
  l'élève a tourné son téléphone une fois (clé `soley-astuce-rotation`).
- **Ligne d'état** : les cases sans rayon sont regroupées sur une ligne (« Sans rayon :
  A, B et C (1/4). » ou « Sans rayon : A (1/3), C (1/6). »), fond opaque `#1c2848`
  (contraste ≥ 7:1 ; l'ancien fond translucide sur l'orangé descendait à 2,2:1).
- **Boîte** : 80 px au plus en portrait (« juste milieu » demandé par Gwenael : pièces
  lisibles, quatre ou cinq par rangée ; trois sur les plus petits écrans), et la taille
  ne change PLUS pendant une partie (elle sautait de 46 à 70 px au fil des poses) : elle
  est figée à l'ouverture du niveau (`boiteFigee`, place réservée `RESERVE_ETAT` pour
  l'état), et recalculée seulement si l'écran change (taille, plein écran, astuce).
- **Quadrillage** : trait fixe d'un pixel à l'écran (`vector-effect:non-scaling-stroke`),
  reflets du lagon à 6 % : on voit où poser.
- **Petits repères du plateau** : lettres A–F (rond r 17, 24), valeur des soleils en
  fraction posée (comme les fruits), passes « ≤ » à 26 (20 quand le bandeau de la passe
  est trop mince), nombres ENTIERS des rayons à 30 (les fractions des rayons restent à 23).
  La fraction des maisons est déjà au maximum de sa plaque.
- Gardés : les pitons pointus (les pointes restent dans leur case), le bleu profond du lagon.

## 7. Architecture (découpage d'août 2026, statique, sans build, GitHub Pages)

Décision validée : `outils/club_maths/soley.html` RESTE la page publique (URL, sitemap,
catalogue et SEO inchangés) ; elle charge ses modules depuis le sous-dossier `soley/`.
Scripts classiques en fin de body, ordre de chargement OBLIGATOIRE :
```
outils/club_maths/
  soley.html            (coquille : head, écrans, <link> css, <script src> — voir plus bas)
  soley/css/soley.css   (tout le style)
  soley/js/entree.js    (premier script du head, sans defer : billet/code de l'onglet, étape 2)
  soley/js/parcours.js  (UMD : parcours élève, carte des identifiants, client du suivi)
  soley/js/suivi.js     (UMD : habillage de l'élève connecté, question d'import)
  soley/js/levels.js    (fractions + constructeurs de pièces, WORLDS, LV, CALC)
  soley/js/engine.js    (scènes du Coup de pouce, sauvegarde, état, simulate, victoire)
  soley/js/render.js    (SVG : pièces, roches, passes, fruits, cases, soleils, redraw)
  soley/js/ui.js        (écrans, toolbox, boardClick, plein écran, relayout, API SOLEY)
  soley/js/main-guide.js (la petite main du niveau 1, après ui.js ; appelée par openLevel)
  soley-atelier.html    (L'ATELIER : page CACHÉE de conception, voir plus bas)
  soley/js/atelier.js   (le concepteur de niveaux, chargé après les quatre modules)
tests/soley/            (batterie Playwright + procédure + verifier-decoupage.mjs)
```
Étape 1 faite aux CISEAUX : tranches contiguës du fichier d'origine, seul le bloc
« Victoire » (déclarations pures) a été déplacé en fin d'engine.js ; la preuve
octet par octet est rejouable (`node tests/soley/verifier-decoupage.mjs`).
Écarts assumés vs l'idéal thématique, à résorber SEULEMENT à une éventuelle étape
modules ES : fractions/constructeurs vivent dans levels.js (LV en a besoin à
l'évaluation) ; scènes du Coup de pouce et sauvegarde vivent dans engine.js.
Règle : les 4 fichiers restent des scripts classiques (pas de type=module), chacun
commence par "use strict"; et le partage se fait par la portée globale.

**L'atelier Solèy (15/08/2026) — page cachée de conception.**
`outils/club_maths/soley-atelier.html` est le concepteur de niveaux de Gwenael :
grille réglable, palette de tous les objets, boîte à outils, et le VRAI moteur pour
tester ce qu'on vient de poser. Spec complète : `SPEC-ATELIER-NIVEAUX.md` à la racine.
Trois choses à savoir avant d'y toucher :
1. **Statut caché**, comme le musée `soley-v1.html` : `noindex`, hors `sitemap.xml`,
   hors catalogue, et AUCUN lien depuis le jeu (décision de Gwenael du 15/08 : l'URL
   se donne à la main). Une entrée visible serait une décision de v2.
2. **Le lot est purement additif** : les quatre modules, `soley.html` et `soley.css`
   sont inchangés à l'octet. `atelier.js` est chargé APRÈS eux et se sert de leur
   portée partagée ; il réserve au brouillon une place à la fin de `LV` et appelle
   `openLevel` dessus — seul chemin possible, `cur` étant interne aux modules.
   Preuve rejouable : `node tests/soley/verifier-atelier.mjs`.
3. **Le rayon est visible DÈS l'écran de construction** (décision du 15/08, après
   le premier usage réel). L'atelier fait tourner `simulate()` sur le brouillon,
   plateau nu : seuls le soleil, le décor et les pièces SCELLÉES agissent. Ce
   n'est pas un spoiler — c'est exactement l'image que l'élève voit en ouvrant le
   niveau, avant d'avoir posé quoi que ce soit. Sans elle on règle des fractions
   à l'aveugle. L'écran affiche aussi le diagnostic du jeu (ce que chaque case
   reçoit, les fruits sur le trajet).
4. **Deux réserves d'objets, à ne pas confondre** — c'est LA confusion du premier
   essai : le **décor** (soleil, cases, roches, fruits, passes) est posé sur le
   plateau et l'élève ne peut pas y toucher ; la **boîte** est ce que l'élève
   reçoit à côté du plateau et place lui-même. Une pièce de la boîte peut être
   « scellée » sur le plateau : elle passe alors du côté décor (`fixed`).
5. **La sauvegarde du jeu n'est jamais touchée.** `engine.js` LIT `soley-save-v5` dès
   son chargement (`let save=loadSave();`) : il ne suffit donc pas d'éviter de gagner.
   La page pose, AVANT les quatre `<script>`, un rideau sur `Storage.prototype` —
   `getItem` de cette seule clé renvoie `null`, `setItem` de cette seule clé lève une
   erreur, et `persist()` bascule tout seul sur son repli mémoire déjà présent. Les
   autres clés passent normalement (brouillons de l'atelier, consentement).
   **Si cet ordre de chargement s'inverse un jour, la progression de Gwenael est lue.**

**L'atelier des élèves (17/12/2026) — page cachée, lot additif.**
`outils/club_maths/soley-atelier-eleve.html` : même statut caché que l'atelier
(`noindex`, hors sitemap et catalogue, aucun lien depuis le jeu, pas de pied, pas de
compteur). Les quatre modules du jeu sont inchangés ; la page charge ensuite
`partage-niveau.js` (pur : filtres, format du lien, validation stricte),
`solveur.js` (pur : portage de l'étalon, mêmes chiffres prouvés par le test node),
`qr.js` (pur) et `atelier-eleve.js` (l'écran). `solveur-worker.js` recharge
levels + engine + solveur dans un Worker : il déplace `cur` et `state.placed` sans
toucher à la page. Elle ne charge PAS `atelier.js` (IIFE liée à l'écran du
professeur) mais en reprend les gestes : place réservée à la fin de `LV` +
`openLevel`, simulation empruntée, `#winov` comme signal de victoire.
**Différence de rideau avec l'atelier du professeur** : ici `getItem` de
`soley-save-v5` PASSE (la palette lit la progression) ; seuls `setItem` et
`removeItem` sont bloqués. La même page joue un niveau partagé quand l'adresse
porte `#n=…` (bandeau « Niveau de Léa · Dur », son avis, petits soleils comparés
à la solution de l'auteur).

**Le moteur du parcours élève (18/12/2026, étape 1 du branchement au serveur de suivi).**
`soley/js/parcours.js` (UMD, testable par `node --test` ; chargé par AUCUNE page à
l'étape 1, par `soley.html` seul depuis l'étape 2) : identifiants figés des niveaux (`lg01`… deux lettres de monde + numéro
d'ARRIVÉE, jamais réutilisé) et des points de cours (`c01`…), carte réduite (monde, nom,
fruits, par, découverte, défi), format v1 du parcours, fusion (époque en bloc, sinon niveau
par niveau), pont avec la sauvegarde du jeu (`versSauvegarde` / `depuisSauvegarde`),
petits soleils, « Bloque sur », résumés prof et tuile. **Ajouter, retirer ou renommer un
niveau** : `node scripts/soley-carte-parcours.mjs --ecrire` (un niveau neuf reçoit le
numéro suivant de son monde ; un retiré garde sa ligne ; un nom qui a déjà servi est
refusé). Pour un RENOMMAGE : renommer dans `levels.js`, puis
`node scripts/soley-carte-parcours.mjs --renommer lg01 "Nouveau nom" --ecrire` — l'ancien
nom entre dans `ANCIENS_NOMS`, une vieille sauvegarde de l'appareil le retrouve. Sans
`--renommer`, le script voit un retiré et un neuf, et l'élève perd sa réussite. Garde :
`tests/soley-parcours.test.mjs` — la carte rougit si elle n'est pas à jour, et la liste
`EN_SERVICE` (écrite à la main) rougit si un identifiant change de niveau. Relu deux fois
par Codex (gpt-6.3-astra) le 18/12 : 14 puis 9 remarques, traitées (bilan dans la PR #1522).
Le format tient jusqu'à 150 niveaux pleins sous les plafonds par défaut du serveur ; au-delà,
déclarer des plafonds pour Solèy (le test du pire cas rougira avant). Plan complet des étapes : audit du
17/12, partie B.

**Étape 2 : le jeu sous un code d'élève (18/12/2026).** Recopié du modèle de Coffres
magiques (`coffres-parcours.js`, `coffres-suivi.js`), appli `"soley"`.
- **Ordre des scripts** de `soley.html`, OBLIGATOIRE : `entree.js` (dans le head),
  puis en fin de body `parcours.js`, `/assets/js/code-en-cases.js`, `suivi.js`,
  `levels.js`, `engine.js`, `render.js`, `ui.js` (gardé par `tests/soley-public.test.mjs`).
  `entree.js` (ES5) lit `#b=` / `#code=` / `#fiche=`, nettoie l'adresse, pose
  `html.suivi-eleve` (code ou billet) et `html.suivi-attente` (billet) avant le premier
  dessin. `suivi.js` crée son client pendant le chargement d'`engine.js` : son écouteur
  `pageshow` (recharger une page ressortie du cache sous un code) passe donc AVANT tous
  ceux d'`ui.js`.
- **Sans code dans l'onglet, rien ne change** : `soley-save-v5` reste la mémoire, à
  l'octet ; aucun appel au serveur, aucune clé `mathsgo-soley-*`. Le visiteur ne voit
  AUCUN changement : pas de bouton « Je suis élève » (décision de Gwenaël, 18/12/2026 :
  l'élève entre toujours par son espace sur le serveur, jamais par le site).
- **Sous un code** : `loadSave()` lit le parcours de l'élève (`SUIVI.sauvegarde()`,
  traduit par `versSauvegarde`) et `persist()` n'écrit plus rien sur l'appareil ;
  `soley-save-v5` n'est ni lue ni écrite. Le jeu NOTE des événements (jour local) :
  l'ouverture d'un niveau (`openLevel`), la victoire (fruits `sim.fruits.size`, pièces
  `nbPieces`), le Coup de pouce, un point de cours vu (après victoire ou explication
  d'entrée) ; identifiant = `idDuNiveau(lvId(i))`. Le client range le parcours sous
  l'empreinte du code (`mathsgo-soley-parcours`, `-sync`, `-sel`, `-reglages`), envoie
  groupé (700 ms), `sendBeacon` à la fermeture, 409 → fusion → renvoi, garde « C'est
  toujours toi ? » après 10 min. Un parcours trop gros (`depasse()` non nul) ne part
  PAS : traité comme un refus 413. `?classe` est ignoré sous un code. Les réglages de
  la classe (`reglages.soley.mondes`, `.progression`) sont lus et rangés pour l'onglet,
  pas encore appliqués au jeu.
- **La question d'import**, posée UNE fois par code, seulement si le serveur n'a rien
  pour l'élève et que l'appareil a des niveaux réussis : « Ce téléphone a déjà N
  niveaux réussis. Sont-ils à toi ? » [Oui, ce sont les miens] [Non]. Oui = fusion de
  `depuisSauvegarde(soley-save-v5)` dans le parcours ; la sauvegarde de l'appareil
  n'est jamais modifiée, dans aucun des deux cas.
- **L'accueil de l'élève** : exception écrite au modèle commun (AGENTS.md, « Applis
  suivies — modèle commun ») : la ligne `#suivi-repere` en seconde ligne de `#hometot`,
  la flèche ronde à gauche (`?retour=1` sous un code actif). Pas de pied du tout, aucun
  lien vers le site. Dans l'écran de jeu, un point vert devant le sous-titre (24/12/2026,
  voir le journal) ; la barre et le plateau gardent la taille du visiteur.
- **Les deux ateliers** ne chargent jamais le suivi ; leur rideau bloque aussi en
  écriture les clés `mathsgo-soley-*` et les clés communes d'identité
  (`mathsgo-suivi-code`, `-identite`, `-dernier-geste`) — `getItem` passe.
- Tests : `tests/soley-suivi.test.mjs` (client, faux `fetch`, habillage, jeu dans un vm),
  `tests/soley-suivi-ecrans.cjs` (recette au navigateur, faux serveur), les tests
  « Solèy » de `tests/en-tete-commun.test.mjs`, A8 « étape 2 » et E11 « étape 2 » des
  batteries des ateliers. Côté serveur (hors de ce lot) : `lib/applis.php` doit déclarer
  les clés et motifs de Solèy (`CLES_SERVEUR`, `motifsPhp()`) et la copie du moteur dans
  `prof/` avant que l'appli s'ouvre aux classes.

**Étape 2, relecture Codex n°1 (gpt-6.3-astra, 18/12/2026) : vingt points, tous traités.** Un
scénario exécuté par point dans `tests/soley-suivi-codex.test.mjs` (« Codex 1 » … « Codex 20 »,
lectures et écritures de `soley-save-v5` comptées) ; la recette `tests/soley-suivi-ecrans.cjs`
rejoue les plus visibles dans la vraie page. Ce qui a changé :
- **Le suivi manque** (suivi.js ou parcours.js pas chargé) sous une entrée d'élève (billet, marque
  d'entrée, code de l'onglet, `html.suivi-eleve`, `#b=` — reconnue par engine.js sans suivi.js, sur
  la seule page qui a `#suivi-repere`) : `soley-save-v5` n'est ni lue ni écrite (`suiviManquant`) ;
  ui.js pose la carte `#suivi-ferme` « Solèy ne s'est pas bien chargé. » et « ← Mon espace ».
- **L'entrée** : `entree.js` distingue la PRÉSENCE de `b` de sa valeur, efface l'ancienne identité de
  l'onglet (code, identité, dernier geste, réglages) AVANT de nettoyer l'adresse, et pose la marque
  `mathsgo-soley-entree` (sessionStorage) : un billet vide, ou un onglet rechargé avant l'échange,
  est une entrée REFUSÉE (« Ce lien a expiré »), sans appel, jamais l'ancien code ni la mémoire de
  l'appareil. La marque part quand le billet a donné un code.
- **La garde** : un instant de dernier geste absent, illisible ou futur sous un code = absence trop
  longue (la question avant tout appel). Seule une entrée validée remet l'activité à maintenant.
- **Deux onglets du même élève** : chaque écriture de la case relit et fusionne celle de l'appareil ;
  l'événement `storage` de la case de l'élève la fait entrer dans la page (le jeu redessine) ; la
  réponse à la question de l'import n'est jamais effacée par l'autre onglet.
- **« Se déconnecter »** : le circuit commun `https://mathsgo.re/?sortie=1` (tout l'onglet vidé côté
  site, puis Mon espace avec `?oublier=1`) ; le client vide aussi l'onglet lui-même.
- **Liens directs** `?niveau=` / `?notion=` sous une entrée d'élève : ouverts seulement quand l'élève
  est connu (billet échangé, garde passée, serveur lu ou injoignable : `SUIVI.apresEntree`) ; jamais
  sur un refus, un code détaché, Solèy fermé. La carte n'est plus libérée au bout de 6 s pendant
  l'échange du billet.
- **Le client** : modifications NUMÉROTÉES (un accusé ne lève `dirty` que s'il confirme la dernière) ;
  `sendBeacon` refusé → `fetch` keepalive ; reprise des envois au retour de la page (visible) ;
  Retry-After (429) vaut pour tout envoi, fermeture comprise ; un parcours identique à ce que le
  serveur a confirmé ne repart pas (et la réouverture compare APRÈS la fusion) ; aucune relecture
  d'identité pendant la garde ; un client ressorti du cache est ÉTEINT avant `reload()` (rien ne
  part sous l'ancien code) ; la purge des 90 jours ne tourne qu'après une lecture réussie sous un
  code, et jamais sur une case non envoyée.
- **Mémoire pleine** : une écriture de la case refusée par l'appareil se dit (« travail pas encore
  enregistré, ne ferme pas la page ») tant que le serveur n'a pas tout ; elle est retentée.
- **Un cours vu** : une seule fonction, `voirCours(id)` (engine.js : `save.cours`, `persist`, suivi),
  pour la fin de niveau, l'explication d'entrée et « Revoir le cours ».
- **L'import** : la décision se prend à la première lecture EFFECTIVE du serveur (après la garde) ;
  `soley-save-v5` est relue par `propreSauvegarde` (comme le jeu : « 1 » compte, « false » n'est pas
  un cours vu), importée dans l'ÉPOQUE ACTIVE de l'élève, et la réponse n'est retenue que si les
  niveaux sont bien entrés.
- **`propreSauvegarde`** (seul changement possible pour le visiteur, aucun en pratique tant que
  `ANCIENS_NOMS` est vide) : les scores d'une clé ne comptent que si CETTE clé est réussie.
- FTP : côté serveur `prof/soley-parcours.js`, `VERSION` ; côté site `soley.html`,
  `soley/js/entree.js`, `parcours.js`, `suivi.js`, `engine.js`, `ui.js`.
- Constat hors lot : Coffres magiques (`coffres-parcours.js`, `lireDernierGeste`) a le même défaut
  de garde (un instant absent, illisible ou futur vaut « maintenant »), comme SPLAT!, Flash Anzan,
  Défi conversions et Défi tables (qui l'écrit exprès pour une horloge reculée : avec la garde, une
  horloge reculée ne rend pas l'appli muette, l'élève retape son code) — à trancher dans un lot à lui.

**Étape 3 : Solèy ouvert sur le serveur (18/12/2026).** Comme Coffres magiques.
- **Catalogue** (`_serveur/public/lib/applis.php`, clé `soley`) : `url`
  `https://mathsgo.re/outils/club_maths/soley.html`, `disponible` vrai, `version_min` 1,
  `cles` = `CLES_SERVEUR`, `motifs` = `motifsPhp()` (génériques : un niveau ajouté au jeu
  n'exige aucun dépôt), listes typées (`jours`, `j` : dates ; `victoires`, `nouveaux` :
  entiers 0-9999), compteur `n` (« Revenir à… » compte les niveaux joués). Plafonds par
  défaut (2 000 clés, 40 000 octets), les mêmes que `PLAFONDS` du moteur.
- **Copie du moteur** : `_serveur/public/prof/soley-parcours.js` est la copie octet pour
  octet de `outils/club_maths/soley/js/parcours.js` (`tests/suivi-moteur-copie.test.mjs`).
  **Tout lot qui touche `parcours.js` la recopie et l'ajoute à la liste FTP.** Mon espace
  la charge pour la tuile (`resumeTuile` : « 4 niveaux réussis sur 73 », insigne « ☀ 9 ») ;
  Ma classe pour l'onglet Solèy (`resumeProf` : niveaux réussis, soleils, « Bloque sur »,
  dernier jour ; la fiche de l'élève monde par monde, les points de cours vus). Solèy n'a
  pas de `resumeSuivi` : il n'entre pas encore dans « Ma semaine » ni dans les colonnes de
  « La classe » (`sansSemaine` dans `APPLIS` de Ma classe).
- **Parcours de référence** : `node scripts/generer-parcours-reference-soley.mjs` écrit
  `_serveur/tests/parcours-reference-soley.json` (construit par le moteur, doit ressortir
  identique du filtre), `parcours-pire-soley.json` (le plus gros que `depasse()` accepte :
  175 niveaux pleins, 39 915 octets depuis la clé `v` de la relecture n°4 et les cours c18 à c23) et
  `parcours-trop-gros-soley.json` (un niveau de plus, 176 niveaux, 40 134 octets, refusé par
  le jeu ET par le serveur : 413). `tests/soley-parcours-reference.test.mjs`
  vérifie qu'ils sont à jour.
- **Quand Solèy s'ouvre** (idée de Gwenaël) : un réglage de classe, `reglages.soley.
  ouverture`, rangé dans `classes.reglages` (aucune migration). Ma classe › onglet Solèy ›
  « Régler Solèy » › « Pour la classe » : UNE question, « Quand Solèy s'ouvre », trois
  choix — **Toujours ouvert** (0, le DÉFAUT : rien d'écrit, comme toute appli ajoutée à une
  classe ; une classe qui ouvre Solèy n'a rien de plus à régler) ; **Après une séance de
  Défi calcul** (1 : ouvert le jour où l'élève a fini au moins une séance de Défi calcul,
  jour de La Réunion — la liste `seances` de sa progression `defi-calcul`, LUE seulement) ;
  **Je l'ouvre et je le ferme moi-même** (2 fermé, 3 ouvert ; choisir ce mode le laisse
  fermé, la case « Ouvert en ce moment » l'ouvre, jusqu'à ce que le professeur change).
  La ligne de l'onglet le redit (« s'ouvre après une séance de Défi calcul »…). Une classe
  sans Défi calcul qui choisit « après une séance » est prévenue dans la fenêtre.
- **Appliqué par le serveur** (`soley_fermeture`, `lib/applis.php`, la seule règle) :
  fermé, la tuile de Mon espace porte `ferme` (la phrase) et se dessine grisée, sans lien ;
  pas de billet quand Mon espace en demande un pour Solèy (`{code, billet, appli:"soley"}`) ;
  un billet tiré autrement est refusé à l'échange (403, `motif` « ferme », billet consommé) ;
  l'écriture est refusée (403 « ferme », rien n'est écrit) ; la LECTURE reste permise. Les
  phrases : « Solèy s'ouvre après ta séance de Défi calcul. » et « Solèy est fermé pour
  l'instant. » Un élève qui n'a pas Solèy dans son espace n'a pas de réglage : rien ne le
  ferme (il écrit comme pour toute appli retirée).
- **Côté jeu, le minimum** : le client (`parcours.js`) traite un 403 « ferme » comme une
  fermeture (plus d'envoi, le travail reste dans l'onglet, `dirty` levé) et lit `ferme` sur
  la tuile de l'identité ; `suivi.js` pose par-dessus le jeu la carte « Solèy est fermé pour
  l'instant. » avec la phrase du serveur et un seul lien, « ← Mon espace ».
- **Page « ce que Solèy garde »** : `infos.php`, section `#soley` (et une phrase pour les
  parents) — niveaux ouverts et réussis (dates), fruits, pièces, dernier passage, jours
  d'essai, coup de pouce, points de cours vus, jours de jeu ; ni heure, ni temps passé, ni
  texte, ni nom de famille.
- **Tests** : `_serveur/tests/lancer.php` (section « soley-3 » : filtre, plafonds, API,
  les trois ouvertures, séance d'hier ≠ aujourd'hui, billet et écriture refusés, réglage
  malformé, verifier.php), `tests/soley-parcours-reference.test.mjs`,
  `tests/suivi-moteur-copie.test.mjs`, `tests/soley-suivi.test.mjs`.
- **FTP** (sous `_serveur/public/`) : `lib/applis.php`, `api/parcours.php`,
  `api/eleve.php`, `api/prof.php`, `prof/soley-parcours.js` (nouveau), `prof/index.php`,
  `index.php`, `infos.php`, `verifier.php`, `VERSION`. Aucune migration. Côté site
  (GitHub Pages) : `outils/club_maths/soley.html`, `soley/js/parcours.js`,
  `soley/js/suivi.js`, `soley/css/soley.css`.

**Étapes 2 et 3, relecture Codex n°2 (gpt-6.3-astra, 18/12/2026) : tous les points traités.**
Un test qui rougit sur la branche d'avant par point : `tests/soley-suivi-codex2.test.mjs` (jeu et
client), `tests/soley-serveur-codex2.test.mjs` (Mon espace et Ma classe exécutés), section
« soley-codex2 » de `_serveur/tests/lancer.php` ; la recette `tests/soley-suivi-ecrans.cjs`
échange un vrai billet, montre une tuile fermée et un conflit 409. Ce qui a changé :
- **L'élève CONNU avant de jouer** (C2 bloquant, A6, C4 ; décision du chef de chantier) : sous un
  code DÉJÀ dans l'onglet comme sous un billet, `entree.js` pose `html.suivi-attente` : la carte des
  mondes est cachée derrière un « Chargement… » discret (`soley.css`) et les liens directs
  `?niveau=` / `?notion=` attendent (`SUIVI.apresEntree`) que l'élève soit connu : billet échangé,
  garde passée, première lecture du parcours ET de l'identité faites, question de l'import répondue
  si elle est posée (`eleveConnu`, `suivi.js`). Hors ligne, chaque appel abandonne au bout de 8 s :
  la carte se libère, l'élève joue sur la case de l'appareil. Le visiteur : rien n'attend.
- ~~**Le journal des gestes**~~ (C2) : RETIRÉ à la relecture n°3 (voir plus bas) ; on est revenu
  au modèle commun de Coffres magiques.
- **L'entrée refusée** (C1) : billet vide ou expiré, serveur muet pendant l'échange, code détaché
  → une carte BLOQUANTE comme « Solèy est fermé » (`#suivi-ferme`, `data-motif` « expire »,
  « injoignable », « detache ») et un seul lien, « ← Mon espace » ; on ne joue pas. La marque
  `mathsgo-soley-entree` part quand l'élève suit un lien vers Mon espace (`oublierEntree`) ou
  quand un nouveau billet valide donne un code ; sinon elle reste (un rechargement redit le refus).
- **Les accusés** (A4/A7) : `dirty` ne tombe que si le serveur a confirmé la dernière modification
  ET que ce qu'il a confirmé COUVRE la case relue sur l'appareil (l'autre onglet a pu y ajouter un
  niveau). Une case non couverte reste à envoyer (jamais purgée).
- **Les deux écritures de l'appareil** (A16, C5) : la case et son état d'envoi sont contrôlés tous
  les deux, retentés toutes les 15 s ; le repère le dit tout de suite ; la carte de fermeture
  garde l'avertissement « travail pas encore enregistré » (`#suivi-ferme-perte`).
- **La question de l'import** (A13, C3, C4) : décidée UNE fois quand tout est réuni (garde
  passée, identité lue, Solèy ouvert, lecture faite) ; « Oui » relit d'abord la réponse rangée
  (un « Non » dans l'autre onglet l'emporte) ; le lien direct s'ouvre APRÈS sa réponse.
- **Le reste du client** : un 429, même à la lecture, vaut pour tout envoi (A17) ; l'identité
  ratée est relue après la garde, même sans travail à envoyer (A9) ; un client éteint (page
  ressortie du cache) est inerte, déconnexion et garde comprises (A10).
- **Mon espace** (B1, B2) : la copie de la page garde `ferme` (une tuile Solèy fermée le reste
  au retour et hors ligne ; la page se redessine si l'état change). Solèy est une RÉCOMPENSE :
  jamais une étape de « Aujourd'hui » : pas proposé dans « Ma liste » de Ma classe, refusé à
  l'écriture du professeur (« Activité pas ouverte à la classe. »), sauté s'il est déjà dans
  une liste rangée, absent de l'ordre automatique (`dans_le_jour` : false, `appli_du_jour`,
  `HORS_DU_JOUR` des deux pages). Les autres applis : rien ne change. **Remplacé le 24/12/2026**
  par « Le travail du jour » (Gwenaël) : Solèy se coche au choix (un niveau gagné), et peut
  attendre que les séances cochées soient finies (`ouverture` 7) ; voir `_serveur/README.md`.
- **Ma classe** (B3, C6) : une victoire Solèy du jour compte dans le dernier jour d'activité du
  bilan général (`derniereVictoire` de `resumeProf`) ; toujours pas de colonne de semaine. La
  fiche dit les points de cours par leur titre (`INTITULES_COURS` du moteur : « Le sixième »).
- **Le réglage d'ouverture est de CLASSE** (B4) : `reglages_de_classe` du catalogue ;
  `choix_individuels` le refuse pour un élève et l'ignore s'il en traîne un en base. Les
  réglages individuels de Défi calcul n'ont pas bougé (test).
- **Les bornes côté serveur** (B5) : les longueurs (`jours`, `victoires`, `nouveaux` : 60 ;
  `j` : 10) sont déclarées. Les bornes des nombres (fruits ≤ 20, pièces ≤ 99) ne le sont pas :
  le filtre générique (`lib/progression.php`) ne borne un nombre que par `emplacements`, qui ne
  sait pas dire le booléen `i` du Coup de pouce — on n'a pas touché au filtre commun ; le moteur
  relit et écarte (`normaliser`) partout où le parcours est lu (jeu, Mon espace, Ma classe).
- **Minuit à La Réunion** (B6, LIMITE CONNUE) : Défi calcul n'est pas modifié et le serveur ne
  garde de sa progression que la DATE d'écriture (`maj_le`, sans heure) : impossible de savoir à
  quelle heure la séance a été finie. La règle reste « une séance datée du jour de La Réunion » ;
  on ne rouvre jamais sur une séance d'hier. Conséquence : une tablette réglée à l'heure de Paris
  (ou de métropole) date une séance finie entre minuit et 3 h (La Réunion) de la veille — Solèy
  reste fermé jusqu'à une séance datée du jour. En classe (8 h-17 h) cela n'arrive pas ; test
  « soley-codex2 B6 » qui fige ce comportement des deux côtés de minuit.
- FTP (sous `_serveur/public/`) : `lib/applis.php`, `index.php`, `prof/index.php`,
  `prof/soley-parcours.js`, `VERSION`. Aucune migration. Côté site : `outils/club_maths/soley.html`,
  `soley/js/entree.js`, `parcours.js`, `suivi.js`, `soley/css/soley.css`.

**Étapes 2 et 3, relecture Codex n°3 (18/12/2026).** Un test qui rougit quand on retire la
correction, par point : `tests/soley-suivi-codex3.test.mjs` (client et jeu, aides communes dans
`tests/soley-suivi-monde.mjs`), `tests/soley-serveur-codex2.test.mjs` (fin : Mon espace et Ma
classe EXÉCUTÉS dans un faux DOM), section « soley-codex2 » de `_serveur/tests/lancer.php`,
recette `tests/soley-suivi-ecrans.cjs`. Ce qui a changé :
- **Le journal des gestes est RETIRÉ** (décision du chef de chantier) : plus de champ
  `evenements` dans `mathsgo-soley-sync` (un ancien est ignoré puis effacé à la prochaine
  écriture, sans erreur), plus de `rejouer` ni d'`evenementCouvert`. Le parcours est un ÉTAT,
  comme Coffres magiques : `fusionner`, l'époque la plus haute gagne EN BLOC. La protection C2
  reste : sous un code ou un billet, la carte reste sur « Chargement… » jusqu'à la première
  lecture EFFECTIVE du parcours ET de l'identité ; on ne joue hors ligne qu'après une vraie panne
  (réseau ou délai de 8 s dépassé).
- **LIMITE ASSUMÉE** : une restauration (ou remise à zéro) du professeur l'emporte sur un jeu
  hors ligne pas encore envoyé — la même règle que les autres applis du suivi. Test « B1-B5
  (n°3) » qui la fige.
- **La case d'abord** (A1, bloquant) : avant de traiter toute réponse du serveur (lecture, y
  compris `existe:false`, accusé d'écriture, 409), le client relit la case de l'appareil et la
  fusionne (l'autre onglet a pu y écrire). `dirty` ne tombe que si ce que le serveur a confirmé
  couvre la case relue ; l'état d'envoi garde l'empreinte de ce qui est confirmé
  (`sync.confirme`, SHA-256 de `pourServeur`) et la purge ne supprime JAMAIS une case dont
  le contenu n'est pas exactement le confirmé.
- **L'identité** (A2, A3) : reconnue, panne ou refus définitif. Un 404 ou tout refus explicite
  (4xx sauf 408 et 429) → la carte bloquante (« detache »). Rien ne part tant que l'identité est
  en lecture. Une relecture ratée ou repoussée (garde) est retenue (`identiteARelire`) et refaite
  après la garde.
- **Le client éteint** (A4) : `sauverParcours()` et tout autre écrivain public ne font rien après
  `eteindre()`.
- **L'inactivité vérifiée** (A5) avant la décision d'import et avant de libérer le lien direct.
- **Les relances** (A6, A7, B6) : tant que l'écriture de la case ou de l'état d'envoi échoue et
  que le client est actif, une relance est réarmée ; le `Retry-After` le plus LONG est gardé ;
  chaque appel a une échéance de 8 s qui ne dépend pas du `fetch` (au-delà : perdu, une réponse
  tardive est ignorée, « Chargement… » n'est jamais infini) ; au retour du réseau (`online`) et
  au retour sur l'onglet après une panne, identité et parcours sont relus (garde respectée), même
  sans rien à envoyer. Paliers 2 s, 10 s, 60 s, puis on attend un événement.
- **Le bilan de Ma classe** (A10) : `resumeProf` rend `joursVictoire` (toutes les dates de
  réussite des niveaux ET les jours du journal avec victoire) ; `derniereVictoire` et la page
  prennent la plus récente qui n'est pas après le jour du bilan (une date future abîmée ne cache
  pas une vraie victoire, une victoire d'il y a trois mois compte encore).
- **Le journal côté serveur** (A12) : le filtre commun gardait les 60 PREMIERS jours, le moteur les
  60 plus RÉCENTS. Nouvelle option déclarative du catalogue, `par_la_fin` (`lib/progression.php`,
  `listes_par_la_fin`) : Solèy déclare `'jours' => ['journal.victoires', 'journal.nouveaux']`, le
  filtre garde la fin de `jours` et les mêmes positions des listes alignées. Aucune autre appli ne
  la déclare (leurs tests n'ont pas bougé).
- **Minuit** (A13) : la limite connue décrite à la relecture n°2, acceptée.
- **Le jeu inerte** (A15) : derrière « Chargement… », la carte bloquante ou la carte « fermé »,
  le jeu est `inert` et `aria-hidden` (`majInertes`, `suivi.js`) ; le focus est posé APRÈS le lien
  « ← Mon espace » ; `openWorld`, `openLevel` et les liens directs ne font rien tant qu'une carte
  est là (`jeuBloque`, `ui.js`). Vérifié au clavier dans la recette (Tab ne sort pas de la carte).
- **La réponse à l'import** (A17) : si elle n'a pas pu être rangée sur l'appareil, la question ne
  se ferme pas comme définitive : elle le dit (« Ta réponse n'a pas pu être enregistrée sur cet
  appareil… ») et on réessaie ; un autre onglet n'importe pas contre un « Non » pas rangé.
- **Ma classe en mots** (B8) : « Visible par toute la 405 · fermé en ce moment » (et « ouvert en
  ce moment », « s'ouvre après une séance de Défi calcul », « toujours ouvert »).
- FTP (sous `_serveur/public/`) : `lib/applis.php`, `lib/progression.php`, `prof/index.php`,
  `prof/soley-parcours.js`, `VERSION`. Aucune migration. Côté site : `soley/js/parcours.js`,
  `soley/js/suivi.js`, `soley/js/ui.js`, `soley/css/soley.css`.

**Étapes 2 et 3, relecture Codex n°4 (19/12/2026).** Un test qui rougit sur e6a634a et qui
rougit de nouveau quand on retire la correction, par point : `tests/soley-suivi-codex4.test.mjs`
(client, jeu exécuté, et deux scènes dans un vrai navigateur), section « soley-codex4 » de
`_serveur/tests/lancer.php`, recette `tests/soley-suivi-ecrans.cjs` (section 6e). Le journal
des gestes n'est PAS revenu : le parcours reste un état, l'époque la plus haute gagne en bloc.
Le visiteur sans code ne change pas. Ce qui a changé :
- **Une case illisible n'est jamais purgée** (R1) : `lireCase` distingue case absente, case lue
  et case ILLISIBLE (lecture qui lève, contenu qui n'est pas un objet JSON) ; `purger` ne
  supprime qu'une case lue, vide ou exactement égale au confirmé.
- **Le Retry-After vaut aussi pour les lectures** (R2) : pendant l'attente, ni l'identité ni le
  parcours ne partent, même sur `online` ou au retour sur l'onglet ; une lecture est programmée à
  l'expiration, SANS consommer les paliers de panne (2 s, 10 s, 60 s restent pour une vraie
  panne ensuite).
- **Deux lectures, deux compteurs** (R8) : identité et parcours ont chacun leurs paliers et leur
  relance ; la réussite de l'une ne remet pas l'autre à zéro. Au retour sur l'onglet après une
  panne (lecture, écriture ou fermeture), les DEUX sont relues, comme sur `online`, garde et
  délais respectés.
- **La date de la dernière victoire** (R3) : nouvelle clé `v` au premier niveau du parcours (le
  jour de la DERNIÈRE victoire, tous niveaux), fusionnée par la plus récente ; `resumeProf`
  l'ajoute aux jours de victoire. `r` reste la première réussite d'un niveau, et le journal ne
  garde que 60 jours : sans `v`, une deuxième victoire sortie du journal disparaissait du bilan.
  Déclarée dans `lib/applis.php` (`cles`), dite dans `infos.php`. Un serveur pas encore déposé
  retire `v` : le jeu le tolère (au plus un envoi de plus par chargement).
- **`par_la_fin`, la condition écrite** (R4) : le filtre garde les 60 dernières POSITIONS ; le
  moteur trie et dédoublonne avant de garder les 60 plus récents. Ils coïncident pour tout
  parcours écrit par le moteur (jours triés, distincts) ; documenté dans `lib/applis.php`
  plutôt que normalisé (on ne touche pas au filtre commun). Test PHP (T7) : pour chaque autre
  appli, les données filtrées sont IDENTIQUES avec et sans l'étape `par_la_fin` (parcours de
  référence et longues listes), et aucune ne la déclare.
- **Échap derrière la carte** (R5) : les quatre raccourcis globaux de `ui.js` (indice, cours,
  plein écran, à propos) et l'enchaînement des cours (`coursSuivant`, `engine.js`) ne font rien
  tant que `jeuBloque()` ; un cours ouvert quand Solèy se ferme n'enchaîne plus le suivant ni ne
  l'enregistre. Dans la recette clavier.
- **« Non » contre « Oui », la garantie réelle** (R6) : un « Non » qui n'a pas pu être rangé est
  annoncé aux autres onglets ouverts du même élève par `BroadcastChannel`
  (`mathsgo-soley-import`) ; tant qu'il attend, « Oui » n'importe rien ici ni là-bas, il retente
  de ranger le « Non ». LIMITE : un navigateur sans `BroadcastChannel`, ou un onglet ouvert APRÈS
  le « Non », ne l'apprend qu'une fois rangé. **L'élève n'est jamais bloqué** : au deuxième essai
  raté, ou 30 s après le premier, un bouton « Jouer sans importer » ferme la question sans rien
  ranger ni importer ; elle reviendra à une prochaine ouverture (sauf si le « Non » finit par
  être rangé).
- **Le cours `porte` ne revient pas** (R7, régression de la n°3) : pendant le traitement de sa
  propre réponse, la question ne se ferme pas d'elle-même ; le jeu relit sa sauvegarde
  (`surParcours`) AVANT que le lien direct s'ouvre. Vérifié dans un vrai navigateur
  (`?niveau=canne-4`, `#coursov` absent).
- **Le jeu voit l'autre onglet** (R9) : `avecLaCase` dit si la fusion a changé le parcours et
  redessine le jeu (y compris quand l'accusé arrive avant l'événement `storage`).
- **Un billet valide lève l'ancien détachement** (R10) : le même code, reconnu par un billet
  échangé, efface `detache` et refait les deux lectures avant le jeu ; le travail local reste.
- **L'import n'est acquis que rangé** (R11) : si la case ne peut pas être écrite, l'import attend
  (`importEnAttente`), la réponse est retirée, et la case rangée (ou l'accusé du serveur) rend la
  question définitive ; rien n'est perdu ni répondu à tort.
- **Le serveur n'est plus vide** (R12) : une relecture qui trouve un parcours retire la question,
  et « Oui » revérifie la condition au moment d'accepter.
- Les chiffres du pire parcours (R13) : 175 niveaux, 39 801 octets ; refusé à 176 (40 020). Depuis les cours c18 à c22 (lot 2b) : 39 896 et 40 115 ; depuis c23 : 39 915 et 40 134.
- Non retenu, dit tel quel : la comparaison `numero !== modif` (T1) n'a pas de scénario
  observable (les gestes ne font qu'ajouter, `couvertPar` suffit) ; la garde du lien direct dans
  `ui.js` est une défense en profondeur que la carte rend inatteignable.
- FTP (sous `_serveur/public/`) : `lib/applis.php`, `infos.php`, `prof/soley-parcours.js`,
  `VERSION`. Aucune migration. Côté site : `soley/js/parcours.js`, `soley/js/suivi.js`,
  `soley/js/engine.js`, `soley/js/ui.js`.

**Étapes 2 et 3, relecture Codex n°5, la finale (19/12/2026).** Un bloquant, cinq points
secondaires, tous corrigés ; un test par point dans `tests/soley-suivi-codex5.test.mjs`, qui
rougit quand on retire sa correction (vérifié point par point avant le dépôt).
- **Une vieille case ne remplace jamais le parcours du serveur** (B1, bloquant) : stockage
  plein, la page reçoit vingt victoires (révision 29) mais ne peut ranger que la petite fiche
  d'envoi ; rechargée pendant une coupure, elle envoyait sa vieille case (une victoire) avec la
  révision 29, et le serveur, qui avait justement la 29, l'acceptait sans conflit. Désormais
  (`revisionDEnvoi`) la révision rangée sur l'appareil ne vaut que si CETTE page a vu le serveur
  confirmer un parcours ; sinon elle présente 0 : le serveur qui a déjà un parcours répond 409
  avec le sien, on fusionne, on renvoie. Coût : au plus un 409 de plus après un démarrage hors
  ligne.
- **La garde bloque le jeu** (point 1) : `jeuBloque()` vaut aussi pendant « C'est toujours
  toi ? » (`#suivi-garde` visible) ; Échap dans le champ du code n'enchaîne plus de cours.
- **Pas de cours de victoire derrière la carte** (point 2) : Solèy fermé (403) ou code détaché
  pendant l'animation de victoire : le cours n'est ni montré ni noté vu ; la victoire reste.
- **Le jeu relit avant le repère** (point 3) : après une lecture, la sauvegarde du jeu est
  rafraîchie AVANT le repère, qui peut retirer la question de l'import et ouvrir le lien direct
  (le cours `porte` revenait par cette voie-là).
- **Retour sur l'onglet après dix minutes** (point 4) : les deux lectures sont retenues AVANT la
  garde et partent quand l'élève a redonné son code.
- **Un 409 dit aussi « le serveur n'est pas vide »** (point 5) : la question de l'import encore
  ouverte est retirée.
- Contre-épreuve ajoutée : la purge garde un JSON lisible mais qui n'est pas un parcours (`[]`,
  `null`, une chaîne). Celles de R6 (deux codes sur le même canal) et R11 (accusé du serveur
  seul) ont été vérifiées par Codex sur la version actuelle.
- LIMITES dites telles quelles : un « Oui » cliqué PENDANT une relecture qui va trouver un
  parcours importe la sauvegarde de l'appareil (c'est un accord explicite de l'élève, et la
  fusion ne perd rien) ; un accusé d'écriture réussi peut avancer les paliers de relance d'une
  identité en panne (une relecture plus tôt, jamais moins) ; stockage plein ET démarrage hors
  ligne ET page fermée moins d'une demi-seconde après une victoire : cette victoire-là est
  perdue (l'envoi de fermeture présente 0, son 409 ne se lit pas ; le jeu dit de ne pas fermer).
  Aucune victoire confirmée par le serveur n'est jamais perdue (vérification ciblée de Codex).
- FTP (sous `_serveur/public/`) : `prof/soley-parcours.js`, `VERSION`. Côté site :
  `soley/js/parcours.js`, `soley/js/engine.js`, `soley/js/ui.js`.

**Étapes 4 et 5 : Ma classe voit qui bloque, et ouvre le niveau (19/12/2026).** Rien de nouveau
n'est récolté : la page lit ce que le parcours garde déjà (`o`, `d`, `j`, `i`, `f`, `p`).
- **Le moteur** (`parcours.js`, recopié dans `prof/soley-parcours.js`) : `bloqueSur` rend aussi
  `depuis` (le jour de la première ouverture du niveau) ; les niveaux de `resumeProf` rendent
  `fruits` / `fruitsMax` et `pieces` / `par` (null tant que pas réussi) ; `lienDuNiveau(id)` →
  `https://mathsgo.re/outils/club_maths/soley.html?niveau=<monde-n>&classe` (`ADRESSE_JEU`, la
  même que le catalogue ; null pour un niveau inconnu ou retiré). Le lien est relu par
  `niveauDuLien()` d'`ui.js` et `modeClasse` d'`engine.js` (test dans `soley-parcours.test.mjs`).
- **L'onglet Solèy** : colonne « Bloque sur » (le niveau, « 3 jours d'essai · coup de pouce ouvert ·
  depuis le lun. 14/12 », « Voir ce niveau ↗ ») qui TRIE (bloqués d'abord, le plus récent en
  tête) ; au téléphone, « bloque : Le lagon 6 » en rouge sous le prénom (`indice-tel`, comme
  Défi calcul), le lien dans la fiche. Soleils « ☀ 11 / 219 », monde en cours sous les niveaux
  réussis (ordinateur seulement).
- **La fiche** : « Bloque sur : Partage en tiers (Le lagon, niveau 6) », depuis quand, le
  bouton « Voir ce niveau ↗ » ; « Monde en cours » ; fruits et pièces de chaque niveau réussi.
- **« À aider »** de La classe : comme Défi conversions (pas de `resumeSuivi`), la page lit
  « Bloque sur » : un « blocage » Solèy, et « Voir ce niveau ↗ » dans « À voir » de la fiche.
  Même règle que la colonne, sans limite de temps (comme Défi conversions).
- **Remettre Solèy à zéro (23/12/2026)** : le professeur, élève par élève, dans l'onglet
  Solèy de Ma classe (« ⋯ › Recommencer Solèy à zéro »), avec confirmation ; « Revenir à… »
  le défait 7 jours. C'est `eleves.recommencer`, le mécanisme de Défi calcul : parcours vide,
  époque + 1, donc l'ancienne partie ne revient d'aucun appareil. Un parcours vide d'une
  époque montée ne compte plus comme « le serveur n'a rien » : la question « Ce téléphone a
  déjà N niveaux » n'est pas reposée. Les niveaux inventés restent. L'élève ne peut pas le
  faire lui-même depuis le jeu.
- **`?classe` sur l'appareil du professeur** : aucun code d'élève (Ma classe est sur un autre
  domaine, lien `noopener`) : rien ne part au serveur de suivi, aucune clé `mathsgo-*`. Mais une
  victoire jouée s'écrit dans `soley-save-v5` DE L'APPAREIL, comme avant (question ouverte du
  18/12, toujours à trancher).
- Tests : `tests/soley-ma-classe-bloque.test.mjs` (page exécutée : bloqué / pas bloqué / jamais
  joué, tri, fiche, « À aider »), `tests/soley-parcours.test.mjs`, section « soley-4-5 » de
  `_serveur/tests/lancer.php` ; recette `tests/soley-ma-classe-ecrans.cjs` (vrai serveur, vrai jeu).
- FTP (sous `_serveur/public/`) : `prof/index.php`, `prof/soley-parcours.js`, `VERSION`. Aucune
  migration. Côté site : `outils/club_maths/soley/js/parcours.js`.

**Étape 6 : les niveaux des élèves et d'internet (23/12/2026).** Décisions de Gwenael : dix
places par élève, deux en attente au plus ; cinquante niveaux d'internet en attente AU TOTAL,
puis plus personne ne peut envoyer ; rien n'est visible sans son accord ; le coin des niveaux
est sous le lagon, sans cacher la baleine.
- Le serveur ne croit rien : `lib/soley_niveaux.php` relit la forme du plateau, REJOUE la
  solution (portage de `simulate()`, comparé au jeu par `tests/soley-niveaux-serveur.test.mjs`) et
  range le niveau sans le prénom reçu. Toute règle de tir changée dans `engine.js` se change aussi là.
- Un niveau accepté par un collègue vit dans SES classes ; seul l'administrateur ouvre au site.
  Un niveau accepté n'est JAMAIS effacé (ni ménage d'août, ni départ de l'élève ou de la classe,
  sauf suppression du compte du professeur) : il garde son titre et son pseudo, sans lien avec
  l'élève (`oublier_niveaux_soley_de_l_eleve`, `prof_id`). En attente ou refusé, il part avec lui.
- L'élève à code écrit lui-même son PSEUDO et le TITRE (Gwenael, 23/12 : « il faut que je valide,
  donc il n'y a aucun risque ») : courts, lettres latines, chiffres, ponctuation simple, même règle
  dans `texteValide()` et `soley_texte_libre()`. Le professeur les lit à côté du vrai prénom, que
  lui seul voit. Ils ne sont JAMAIS dans le lien `#n=`, qui se copie sans accord : il porte un titre
  tout fait (`titreAuto`), et la carte touchée laisse les vrais dans l'onglet (`nomsDuNiveau`).
  Internet garde les deux listes de mots et l'anonymat.
- Essayé, réussi (Gwenael, 23/12) : `soley_niveaux_joues` garde une ligne par élève et par niveau,
  sans date ; les totaux (`essais`, `reussites`) vivent sur le niveau. L'auteur voit deux nombres,
  jamais qui ; `fait` et `mien` accompagnent la liste sous un code. Rejouer ne gonfle rien.
- Relecture de sécurité du 23/12, corrigée : décision refusée si l'état a changé (`etat`, 409),
  code et droits relus sous verrou, élève sans Solèy refusé, jour sans heure, `e` et `t` jamais
  joints à un nom (tableau, fiche), atelier rechargé au retour arrière.
- Tablette partagée : l'atelier suit le même garde-fou que le jeu (dix minutes, instant du dernier
  geste dans l'onglet, un F5 ne le remet pas à zéro) ; absent, il ne lit rien et rend la page au jeu,
  qui demande « C'est toujours toi ? ». Son rideau laisse seulement AVANCER cet instant.
- Une réussite que le serveur n'a pas confirmée reste dans `soley-reussites-a-dire:CASE` et se redit
  à l'entrée suivante. Au plus 300 acceptés sur le site et 300 par professeur : la liste part entière.
- L'atelier ne charge jamais le suivi : le jeu lui confie `soley-atelier-eleve` (onglet) et envoie
  lui-même ce que l'atelier a déposé dans `soley-niveau-a-proposer`. Un visiteur envoie sans nom.
  Serveur pas encore déposé, ou en panne : ni coin, ni bouton « Proposer » (`peutProposer`).

**Les mesures par niveau (23/12/2026).** Dans le parcours, `e` = pièces posées et `t` = secondes de
jeu, jusqu'à la première réussite, puis figés ; fusion par le plus grand. `ui.js` compte page
visible, deux minutes au plus entre deux gestes. Le serveur n'en donne que des totaux, l'élève
du milieu à partir de trois mesurés (`soley.mesures`) ; `mesuresDesNiveaux()` y joint les noms et les avis (« Trop dur ici », « Défi
trop facile », « Souvent laissé »), à partir de huit élèves. Rien n'est montré aux élèves.
La suite (24/12/2026) : `g` et `s` = les mêmes, de la première réussite jusqu'à TOUS les fruits. `s`
naît à 0 à cette réussite : 0 avec tous les fruits = « du 1er coup » ; absent = réussi avant cette
mesure, pas compté. Rejouer pour le minimum de pièces, fruits manquants, compte aussi dedans.

## 8. Feuille de route (idées validées ou proposées, à prioriser avec Gwenael)

- [ ] Écran de démarrage / splash (image d'accueil du jeu).
- [ ] Rétablir l'installation en app (manifest + icônes, en vrais fichiers dans assets/),
      supprimée lors de la mise en ligne.
- [ ] Revoir l'entrée en matière : aides/tutoriel d'abord, puis jouer — on guide peut-être
      trop pendant les niveaux (idée Gwenael à creuser).
- [ ] Musique et sons (discrets, désactivables — WebAudio ou petits fichiers).
- [ ] Fruits péi = monnaie : débloquer des niveaux bonus / défis (comme les pièces de l'original).
- [ ] Animaux péi à sauver dans les cases (paille-en-queue, tortue, tangue…) — flavor de l'original.
- [ ] Succès / badges. Étoiles de maîtrise (réussir avec un minimum de pièces).
- [ ] Amélioration continue des niveaux et de la difficulté (retours élèves).
- [ ] Éditeur de niveaux pour le professeur.
- [ ] Fiche pédagogique par monde (dossier concours).
- [ ] S'inspirer de l'original par captures d'écran (Gwenael capture → Claude lit les images).

## 9. Journal

- 2026-08-11 : sessions Cowork — v1 (12 niveaux) → v6.1 (60 niveaux, 8 mondes, passes,
  soleils multiples, tunnels, pièces scellées, Coup de pouce, plein écran, PWA).
  Mise en ligne initiale via ChatGPT (+ retouches graphiques/mobile côté GPT — à inventorier).
- 2026-08-13 : état des lieux (session Code). Le jeu vit dans `outils/club_maths/soley.html`
  (https://mathsgo.re/outils/club_maths/soley.html) ; en ligne = main à l'octet près.
  Mise en ligne en 6 PR (#337→#343 du 11/08) : 51 puis 60 niveaux ; les 60 `sol` intacts,
  aucun niveau retiré ni renommé ; 2 consignes reformulées (« Premier rayon », « Zigzag
  dans les roches »). Écarts avec ce fichier : « Le prisme scellé » vit dans Les tunnels
  (forêt = 9 niveaux, tunnels = 8, le tableau §3 dit 10/7) ; pas de manifest PWA inline
  (méta iOS seulement) ; plein écran sans « mode focus » (aide honnête par navigateur,
  bouton masqué quand inutile) ; cinématique de victoire réécrite en propagation
  topologique (chaque tronçon attend ses parents) ; logo dédié mathsgo-logo-soley.png ;
  un test node tests/soley-public.test.mjs (11 tests) était déjà en place. Batterie §5
  créée dans tests/soley/ (Playwright Python) et exécutée sur la version déployée ET la
  copie locale : TOUT VERT (T1→T7 + sauvegarde). Découpage §7 : plan proposé, en attente
  de validation.
- 2026-08-13 (session 2) : découpage en modules, comportement STRICTEMENT identique.
  Plan validé par Gwenaël (option A : soley.html reste la page publique ; scripts
  classiques ; ciseaux seulement). soley.html (1911 lignes) → coquille de 119 lignes
  + soley/css/soley.css + soley/js/{levels,engine,render,ui}.js. Double preuve :
  (1) verifier-decoupage.mjs reconstruit l'original octet par octet (sha256 bfd02ad877b0…,
  seule liberté : bloc Victoire déplacé tel quel en fin d'engine.js, déclarations pures) ;
  (2) batterie §5 complète verte sur la version découpée. tests/soley-public.test.mjs
  adapté (il lisait le script inline par regex) + nouveau test de coquille : 12/12.
  Tableau §3 aligné sur le déployé (forêt 9, tunnels 8 dont le prisme scellé) ;
  feuille de route §8 : ajout « rétablir l'installation en app » (demande Gwenaël).
  Fusion et déploiement vérifiés le jour même : 6/6 fichiers servis identiques aux
  octets committés, batterie complète verte sur mathsgo.re.
- 2026-08-13 (session 3) : rangement des documents du projet — DESIGN-SOLEY.md (cahier
  de conception du vrai jeu) et BIBLIOTHEQUE-IDEES.md (analyse des captures de
  l'original, paquets 1-4) ajoutés à la racine, renvoi en tête de ce fichier.
  Version-témoin « musée » publiée : https://mathsgo.re/outils/club_maths/soley-v1.html
  = le dernier mono-fichier d'avant découpage (sha256 bfd02ad877b0…), à l'identique à
  UNE ligne près : meta robots passé à « noindex, follow » (imposé par le générateur
  SEO du dépôt pour toute page hors catalogue — c'est l'esprit demandé : lien direct
  seulement, ni sitemap ni catalogue). Batterie verte sur le musée et sur la version
  actuelle.
- 2026-08-13 (session 4) : CHANTIER 1 DU VRAI JEU — progression verrouillée + étoiles
  (DESIGN-SOLEY.md pilier 2, ordre et seuil validés par Gwenaël). Mondes verrouillés au
  seuil ⌈5/8 du monde précédent⌉ (5,6,5,5,5,4,5), condition + cadenas sur la carte, clic
  fermé = secousse ; étoiles ★/★★/★★★ sur les cartes et à la victoire (winstars), défi de
  maîtrise = taille de `sol`, rappel en rejouant (defiline) ; compteur d'étoiles à
  l'accueil ; mode classe `?classe` avec badge ; sauvegarde enrichie du champ `pieces`
  (additif). API SOLEY étendue (etoiles, parNiveau, seuilMonde, mondeDeverrouille,
  reussisMonde, renderHome) ; batterie §5 enrichie du point 8 (7 contrôles T8) ; test node
  « progression » ajouté (13/13). Vérifié au navigateur en 375 px (arbre d'accessibilité,
  zéro erreur console) — captures d'écran du panneau indisponibles sur ce poste, rendu à
  juger par Gwenaël sur téléphone après fusion.
- 2026-08-13 (session 4 bis) : chantier 1 fusionné et vérifié en ligne (7/7 fichiers,
  batterie 21/21). Réponses de Gwenaël consignées dans DESIGN-SOLEY.md : les « cours
  déjà écrits » = le Coup de pouce actuel (LA base du pilier 1, rien d'autre à
  chercher) ; retouche décidée EN TÊTE de la prochaine passe : les étoiles deviennent
  des petits soleils (cartes, victoire, compteur d'accueil).
- 2026-08-13 (session 5) : passe de retouches visuelles du chantier 1, validée par les
  retours de Gwenaël. Petits soleils partout (soleilIco/soleilRang dans render.js :
  disque doré à rayons plein/vide — cartes, « Lévé ! », compteur « petits soleils »,
  textes, plus aucun caractère ★ dans le code) ; mini-légende des trois soleils sur
  l'écran des niveaux (#stlegende) ; lambrequins v2 à festons et perles pendant devant
  la façade. Décisions du soir au cahier : seuil 5/8 validé définitivement, « maisons
  à porte orientée » = levier de difficulté (pilier Chercher, principe 7), carnet péi
  confirmé chantier 3. levels.js STRICTEMENT intact. Batterie complète verte (dont
  légende et comptages de soleils), node 13/13.
- 2026-08-13 (session 6, nuit) : miroirs à 45° et rayons nets — le miroir affiche sa
  barre-miroir inclinée (double trait + reflet) orientée par son entrée/sortie, le rayon
  s'y réfléchit net à angle droit ; les trajets internes de toutes les pièces sont des
  lignes brisées (les prismes/lentille/loupes l'étaient déjà, les scènes du Coup de pouce
  aussi — seul le miroir avait une courbe). Plus aucune courbe de rayon dans le code
  (garde-fou au test node, géométrie des barres testée pentes ±1). CHANGEMENT ISOLÉ dans
  render.js seul (levels.js/engine.js/ui.js/css/html intacts) : un simple revert ramène
  les tubes courbes si le rendu déplaît au matin. Comparatif avant/après envoyé à Gwenaël.
  Verdict : PR #356 fusionnée et vérifiée en ligne (7/7 fichiers aux octets committés,
  batterie complète verte sur mathsgo.re) ; le rendu net est resté en place.
- 2026-08-14 : CHANTIER 2 « Comprendre », lot 1 (session Code ; cahier des charges
  SPEC-COMPRENDRE-LOT1.md validé ligne par ligne, entré au dépôt). Le lagon passe à
  9 niveaux (61 au total) : « Moitié-moitié » et « Partage en tiers » promus
  niveaux-découverte (consignes-questions de la spec), « Les quatre quarts » créé
  (4 maisons 1/4, prismes ÷2 seulement — sol vérifiée par simulate). Table COURS
  (C1 demi, C2 tiers, C3 quart) ; panneau « point de cours » inséré entre « Lévé ! »
  et la fenêtre des soleils, première victoire seulement : cascade de partage ANIMÉE
  (délais CSS sur les keyframes de la victoire — zéro minuterie à nettoyer, « Revoir »
  reconstruit le panneau), textes au rythme du dessin, prédire à révélation, phrase-carte
  en carte de savoir. Badge découverte + « Revoir le cours » sur les cartes ;
  save.cours additif ; déblocage = seuil + découvertes, condition affichée. Balayage R1
  de la table CALC : 23 lignes corrigées dans 21 entrées (liste exhaustive et preuve
  « 60 niveaux intacts » : node tests/soley/verifier-lot1-comprendre.mjs). Batterie
  T1→T9 complète verte en local (39 contrôles), node 15/15. DESIGN-SOLEY.md :
  chantier lancé au pilier 1 (guidage dégressif), « passe grand écran » retirée
  (→ pilier 4 principe 8), aide des défis ré-ouverte.
  PASSE 2 (même jour, retours de Gwenael sur les captures — addendum v7 de la spec) :
  règle R5 (écritures étagées séparées du texte, fractions empilées inline dans les
  phrases, chaînes coupées avant les =), cours allégés (textes v7, bilan seulement
  dans la carte), C2-2 réservée au futur cours des passes, cases de niveaux uniformes
  (pied « Revoir le cours » réservé). Maquette « étagé sur le plateau ? » fournie à
  Gwenael (décision ouverte). Batterie re-verte (40 contrôles), node 15/15.
  PASSE 3 (même jour) : Gwenael valide la maquette — écriture étagée SUR LE PLATEAU
  (maisonTxtSVG et beamLblSVG dans render.js) ; slash conservé sur les passes
  étroites et les badges de soleils (à juger sur téléphone). Captures au format
  téléphone (390×844, échelle 3) fournies pour prévisualiser la taille réelle.
  PASSE 4 (même jour) : la scène des cours passe des rayons aux BANDES DE FRACTIONS
  (proposition d'une collègue validée par Gwenael — sceneBandes/bandeLbl dans
  engine.js : mur proportionnel, séparations pointillées, fractions étagées noires,
  couleurs par dénominateur, étages animés) ; fractions des maisons grossies à 19 px
  et des rayons à 23 px (tailles à confirmer sur téléphone). Batterie 40/40.
  PASSE 5 (même jour) : bandes COLLÉES + PONT rayon→bande en tête de scène (le soleil
  et son rayon étiqueté 1 se fondent dans la bande qui se lève — keyframes cours-fondu
  et bande-leve) ; mention Refraction ajoutée (courte au pied de page, complète dans le
  panneau « D'où vient Solèy ? », textes exacts) ; réserve « addition en bandes » pour
  le cours de la lentille. Batterie 41 contrôles, node 15/15.
  PASSE 6 (même jour, RETOUCHE-PONT-v8.md entré au dépôt) : le morphing rayon→bande
  est remplacé par la MISE EN CORRESPONDANCE à deux registres — cascade de rayons en
  haut (sceneCours, étiquettes étagées cEtiq, quatre rayons terminaux re-comptés),
  mur de bandes en bas, phrase-pont fixe entre les deux, TOUT synchronisé étape par
  étape avec le texte (tE(i), jamais de rayon entier seul à l'écran). Batterie et
  node re-verts. PR #357 fusionnée (squash 58054d3e) PENDANT le push de cette passe →
  commit v8 reporté proprement (branche fraîche + cherry-pick) en PR #358, fusionnée
  à son tour ; les deux fusions vérifiées en ligne (7/7 fichiers aux octets, batterie
  complète verte sur mathsgo.re).
- 2026-08-14 : PASSE 7 (v9, RETOUCHE-ZOOM-v9.md entré au dépôt) : cascade VERTICALE —
  soleil en haut, rayons terminaux alignés chacun au-dessus de SA case (une seule
  image : le mur est le zoom des rayons), traits pointillés de zoom en option,
  nouvelle phrase-pont, contrôle d'alignement automatique (node + batterie).
  Décision « défis sans aucune aide, jamais bloquants » gravée (DESIGN pilier 2,
  §6, addendum spec).
- 2026-08-14 : v9.1 — la phrase-pont est retirée des trois points de cours (décision
  de Gwenael sur rendu : la scène seule porte le lien) ; tests de présence inversés,
  CSS nettoyée. Tout le reste des cours validé tel quel.
- 2026-08-14 (audit à froid + retouches du lagon, PR #361, fusionnée en d428f5dd) :
  le lot 1 étant en ligne, le lagon a été joué de bout en bout hors production
  (9 niveaux résolus, 3 cours capturés étape par étape, 375/320/430 px). Ce qui
  tenait : déclenchement du cours, synchronisation des deux registres, alignement
  du zoom v9, totaux R1, chaînage tiers → « Les quatre quarts ». Treize décisions
  en sont sorties (détail et raisons : §6, bloc « AUDIT À FROID DU LAGON ») —
  la principale : le point de cours ne se déroule plus au chronomètre, il s'affiche
  entier, et sa sortie est enfin atteignable (elle tombait jusqu'à 384 px sous le bas
  de l'écran). Aussi : bouton « Revoir » du panneau supprimé, pastille-flèche de
  défilement, pointillés de zoom retirés, étiquettes des rayons dégagées de leur
  trait, prédire du tiers supprimé, carte du tiers resserrée, les trois cours ouverts
  de la même façon avec « parts égales », consignes étagées + typographie française,
  deux consignes redevenues des questions, barre de fraction dégagée dans les maisons,
  flèches d'orientation des pièces enfin visibles. `levels.js` : 61 niveaux, mêmes
  noms dans le même ordre, les 61 `sol` intacts, `CALC`/`WORLDS`/`FRW` inchangés —
  seuls 2 `sub`, 5 textes de cours, le `predire` et la carte du tiers diffèrent
  (preuve : verifier-lot1-comprendre.mjs, étendu aux 2 consignes, 38/38).
  Batterie 43/43 en local ET sur le déployé, node 15/15, 7/7 fichiers servis aux
  octets committés (musée compris), zéro erreur console. Trois contrôles T10 ajoutés
  à la batterie ; c'est l'un d'eux qui a débusqué un reste de minuterie (la carte de
  savoir arrivait encore 1,5 s après le reste). Cahiers à jour : §5 point 10, §6,
  DESIGN-SOLEY.md « Retouches du chantier 2 », SPEC §13.
- 2026-08-14 (soir) : REFONTE DES NIVEAUX, lot 1 — le monde des champs de canne.
  Point de départ : critique de Gwenael (« les idées de la bibliothèque, tu ne les
  as jamais intégrées — il faut que mes élèves cherchent »). Diagnostic chiffré au
  moteur (DIAGNOSTIC-REFONTE-NIVEAUX.md), audit des 33 idées (AUDIT-33-IDEES.md),
  spec (SPEC-MONDE-CANNE.md), puis construction prouvée : 2 ajouts moteur
  rétrocompatibles (fruits à valeur, portes orientées — testés dans les deux sens),
  8 niveaux de la canne gagnants avec fruits mérités (solMin au contraire ne
  ramasse pas tout), 5 niveaux du lagon retouchés à l'identique de nom et de
  grille, bibliothèque complétée des idées 21-33, compteurs publics 60→69.
  Batterie node 16/16 (nouveau contrôle « refonte » : P2 + portes + valeurs),
  verifier-lot-canne.mjs vert (61 niveaux en ligne intacts hors champs autorisés),
  0 erreur console, captures 375 px faites. Retours visuels de Gwenael intégrés
  avant l'envoi (v2) : icône du monde, obstacles dessinés en vraies cannes, badge
  des fruits à valeur agrandi, cases à porte clôturées sur trois côtés. Fusionné
  en PR #363 (squash 97923b14) après audit croisé — la session Code a trouvé LE
  manque du patch (l'annuaire généré toutes-les-ressources.html disait encore
  60 niveaux, corrigé en commit séparé d'une ligne) et vérifié levels.js par un
  diff sémantique indépendant, par nom. Rituel post-fusion : 9/9 fichiers servis
  aux octets (musée témoin non modifié), batterie complète verte sur le déployé
  (69 niveaux, 145 fruits, seuils [0,6,5,6,5,5,5,4,5]). Les textes des niveaux
  (sub) de la canne restent à polir avec Gwenael.
- 2026-08-15 : LA SORTIE DU POINT DE COURS VIT À LA FIN. Troisième correctif arrivé
  tout écrit d'ailleurs (prompt et patch dans un seul fichier) ; consigne inchangée :
  l'appliquer, le re-prouver, ouvrir la PR, ne rien réinventer. « J'ai compris ! »
  n'est plus épinglé au bas du panneau — pour sortir, l'élève doit être descendu
  jusqu'en bas, comme un texte qu'on fait défiler avant de pouvoir valider ; si un
  cours tient dans l'écran, le bouton est là tout de suite, et c'est voulu. Le vrai
  défaut d'origine n'était pas la position du bouton mais l'absence de tout signal
  qu'il y avait une suite : c'est la flèche qui le règle, et elle seule reste
  épinglée (repère `#coursbas` de hauteur nulle, donc hors mise en page ; masqué par
  `visibility` et NON `display` — sortir la flèche de la mise en page supprimerait le
  débordement même qui la déclenche). Contrôle T10 retourné : le bouton DOIT être
  hors écran à l'ouverture tant que le panneau déborde, et atteignable une fois
  descendu. Appliqué sur 66078241 sans conflit, zéro écart prouvé (somme de contrôle
  du patch conforme, 58 lignes +/− identiques une à une, mêmes 5 en-têtes
  `diff --git`). Relevé indépendant en worktree détaché, 12 cas (3 cours ×
  320/375/402/430 px) : dépassement 0 px partout AVANT (barre épinglée), 0 à 405 px
  APRÈS selon le débordement, bouton atteignable en bas dans les douze. Cas limite
  consigné : `deborde` se déclenche au-delà de 8 px quand `enbas` tolère 24 px, donc
  entre les deux (Le demi en 402 px, 18 px à défiler) le bouton est déjà visible et
  la flèche absente — l'invariant du T10 n'y vaut pas, mais le test ne l'exerce pas.
  Retouche de Gwenael sur rendu, en second commit de la même PR : le chevron était le
  caractère « ⌄ », qu'une police pose où elle veut (fin, pâle, trop haut dans son
  rond) — il est désormais DESSINÉ ; la pastille descend sous la ligne de calcul ; et
  surtout le voile de bas de panneau s'arrêtait à 14 px du bord visible, si bien que
  le texte ressortait en pleine lumière sous la zone estompée. Cause à retenir : une
  ancre `position:sticky` s'arrête au bord du CONTENU et non du remplissage (12 px de
  padding bas + 2 px de bordure) ; rattrapé en débords négatifs, les coins arrondis
  du panneau écrêtant proprement ce débord. Preuves : node 16/16, batterie 43
  contrôles verts dont les trois T10, zéro erreur console. PR #365 (squash 5ff87749).
  Rituel post-fusion : Vérifications et Publication vertes, 7/7 fichiers servis
  identiques aux octets committés (musée soley-v1 compris), batterie complète verte
  sur mathsgo.re.
- 2026-08-15 (session Code, lot « L'atelier Solèy ») : le concepteur de niveaux
  entre au dépôt — `outils/club_maths/soley-atelier.html` et
  `outils/club_maths/soley/js/atelier.js`, DEUX fichiers nouveaux et rien d'autre
  côté jeu. Page cachée (noindex, hors sitemap, hors catalogue, aucun lien entrant :
  décision d'accès de Gwenael du 15/08). Deux écrans à bascule : Atelier (grille
  5-12 × 4-8, palette des cinq objets avec fiches de réglage, boîte à outils avec
  rotation et pièces scellées, fiche du niveau) et Jouer (le vrai moteur, la vraie
  célébration). Après victoire, un bandeau d'atelier remplace la fenêtre des petits
  soleils et enregistre `sol` (exige TOUS les fruits) et `solMin`. Brouillons
  auto-enregistrés dans `soley-atelier-v1`, export du bloc prêt à coller dans
  `levels.js` (avec refus si la solution manque et avertissements), import, et
  chargement de n'importe lequel des 69 niveaux pour les retoucher.
  **Deux trouvailles de construction, gravées §7 :** `engine.js` lit la sauvegarde
  au CHARGEMENT du module (d'où le rideau sur `Storage.prototype` posé avant les
  quatre `<script>`), et `parNiveau` lit `LV[i].sol.length` pendant la victoire —
  un brouillon doit donc toujours porter un tableau `sol`, jamais `null`.
  Preuves : batterie de l'atelier 18/18, `verifier-atelier.mjs` 21/21 (les six
  fichiers du jeu intacts à l'octet), batterie du jeu 43 contrôles verte et node
  16/16 inchangés, aller-retour « Le tour du champ » à zéro écart sur 15 champs,
  bloc exporté rejoué dans le vrai moteur. Spec : `SPEC-ATELIER-NIVEAUX.md`.
- 2026-08-15 (lot « des niveaux qui résistent », essai mené par Fable, appliqué et
  contre-audité en session Code) : **la difficulté du jeu est mesurée pour la
  première fois.** Point de départ, le verdict de Gwenael après avoir joué la canne
  en ligne — « jamais plus de trente secondes pour trouver quoi que ce soit » — et
  « les retouches du lagon sont peu visibles ». Premier livrable AVANT tout niveau :
  `tests/soley/solveur-etalon.mjs`, force brute sur l'espace éclairé, rejouant
  `simulate()` du vrai moteur. L'étalonnage a confirmé le ressenti et l'a chiffré :
  médiane de `R` = 45 sur les 8 niveaux de la canne, **sept sur huit gagnés en 1 ou
  2 pièces** ; les deux seuls qui montaient le faisaient par la LONGUEUR (`λ` = 1,8
  et 2,9), pas par la recherche. **11 niveaux redessinés** — 7 à la canne, 4 au
  lagon. Médiane des 7 niveaux de canne : `R` 45 → 1 755 (× 39), `Rtout` 424 →
  18 731 (× 44), profondeur du plan minimal 2 → 4. Dénominateurs nouveaux, tous par
  COMPOSITION de partages (décision de Gwenael du 15/08) : 1/6, 1/8, 1/9, 1/12 ;
  aucune lentille, aucune addition, et la loupe ×2 qui traînait dans la boîte du
  « Grand tri » — une notion du volcan — a été retirée. Trois décisions gravées §6 :
  la difficulté se mesure, la densité n'est pas le levier, on ne dessine plus jamais
  la solution. Le contrôle P2 est RESSERRÉ : « La chambre close » perd son exception,
  il ne reste que « Le tour du lagon ». Fruits 145 → 142 : ils ont été DÉPLACÉS sur
  des cases exigeantes, pas multipliés — un fruit rare vaut mieux que deux gratuits.
  Restés intacts sur décision : « Le letchi difficile » (découverte des fruits à
  valeur, elle doit rester douce), les 3 découvertes du lagon, « Premier rayon », et
  **« Le tour du lagon »** — l'essai sur ce dernier a été ANNULÉ par Fable lui-même,
  sa version gagnait en profondeur mais faisait régresser la couche fruits
  (`Rtout` 21 282 → 1 776 : ses 25 plans gagnants passaient par les mêmes cases,
  impossible d'y poser un fruit rare).
  **Contre-audit indépendant (les outils du lot ne jugent pas le lot) :** diff
  sémantique par clé `monde:nom` et jamais par index — 69 niveaux, mêmes noms dans
  le même ordre (aucune clé de sauvegarde ne bouge), `CALC`/`COURS`/`WORLDS`/`FRW`
  strictement intactes, exactement les 11 niveaux annoncés modifiés et rien d'autre,
  58 `sol` inchangées. Outil versé au dépôt : `verifier-lot-niveaux-durs.mjs`.
  Zéro écart entre le patch reçu et le diff produit (1197 lignes +/− identiques une
  à une, 8 en-têtes `diff --git` identiques). Preuves : node 16/16, batterie du jeu
  43 contrôles verte, batterie de l'atelier 24 contrôles verte (A10 : les 69 niveaux
  ressortent encore identiques de l'atelier). **Et les mesures se rejouent** : le
  solveur relancé ici retombe sur les chiffres du rapport (La croisée : E = 302 775,
  G = 39, dont 3 qui ramassent le letchi ½ ; La chambre close : `R` = 1 754,5 pour
  1 755 annoncé, λ = 12,3 ; Zigzag : 174,6 pour 175). Encore fallait-il qu'il se
  lance : sa garde de module principal comparait `import.meta.url` à
  `file://` + `process.argv[1]`, ce qui n'est jamais vrai sur ce poste — la commande
  documentée sortait EN SILENCE, sans une ligne. Corrigé par `pathToFileURL`, dans un
  commit à part (seul écart au patch reçu).
  **Quatre écarts relevés au passage, ni cachés ni réparés en douce** (le rapport est
  entré au dépôt tel quel, les corrections vivent dans les cahiers) :
  (1) le champ `solB` de « Les deux chemins du sixième » disparaît — le niveau a
  changé de nature, une seule des deux routes mène désormais au douzième ; la ligne
  de `SPEC-MONDE-CANNE.md` qui l'annonçait est corrigée, et le contrôle qui le
  vérifiait est écrit `if (l.solB)`, donc il se saute sans rien dire.
  (2) Le rapport donne pour deux niveaux une profondeur « avant » plus courte que le
  `solMin` du dépôt : le solveur a trouvé mieux que ce qu'on avait dessiné à la main
  — c'est un argument POUR la décision « on ne dessine plus » (§6), pas contre.
  (3) Le tableau du rapport donne 14 % d'obstacles à « Les deux chemins du sixième » :
  c'est son NOMBRE de touffes, pas son pourcentage (14 sur 63 cases = 22 %) ; la
  fourchette « 14 à 36 % » se lit donc 13 à 36 %.
  (4) Le rapport écrit deux fois qu'un niveau gagné « en 3 pièces ou moins » est
  rejeté, alors que cinq des onze niveaux livrés sont à 3 — dont « La chambre close ».
  La règle réellement appliquée, et la seule cohérente avec le défaut de départ
  (sept niveaux sur huit gagnés en 1 ou 2 pièces), est **2 pièces ou moins**.
  **Rappel de méthode confirmé une quatrième fois : un chiffre annoncé dans un
  document reçu n'est bon qu'en ordre de grandeur — toujours remesurer.**
  Ce que le lot assume comme ouvert : les consignes (`sub`) sont des premiers jets à
  polir avec Gwenael, deux espaces de recherche restent bornés par le budget de nœuds
  (leurs `R` sont des planchers), et **rien n'a été testé sur des élèves** — toutes
  ces mesures sont des mesures de machine, la seule preuve qui compte reste une classe.
  **Un défaut de rendu attrapé à la relecture des captures, et corrigé à la demande
  de Gwenael :** le douzième des « Deux chemins du sixième » est le premier fruit à
  valeur du jeu posé sur un rayon, et le rayon lui mangeait son dénominateur. Sa
  question — « comment c'est fait pour les autres ? pourquoi uniquement ici ? » — a
  été traitée comme un contrôle : sur les 142 fruits, 7 seulement portent un badge et
  31 ont un rayon sur leur case, mais l'intersection des deux était VIDE jusqu'à ce
  lot. Le défaut dormait donc depuis la création des fruits à valeur. Correctif : le
  badge sort dans sa propre passe de `redraw`, après les rayons (décision §6) ;
  `atelier.js` appelait `fruitSVG` avec l'argument `val` et a été rapproché du jeu au
  même endroit. Contrôle T11 ajouté et **vérifié dans les deux sens** (rouge sur
  l'ancien rendu, vert sur le correctif). Note : `verifier-atelier.mjs` échoue
  désormais légitimement — son invariant est « le jeu ne bouge pas d'un octet depuis
  b05205ce », et ce lot touche `levels.js` puis `render.js` ; il rejoint les archives
  datées (§6 pt 9), comme `verifier-lot1-comprendre.mjs` avant lui.
  Rapport complet : `RAPPORT-ESSAI-NIVEAUX-DURS.md`.
  **PR #369, fusionnée par Gwenael (squash `2efd8ad1`) et VÉRIFIÉE EN LIGNE :**
  Vérifications et Publication vertes, **9/9 fichiers servis identiques aux octets
  d'`origin/main`** (musée `soley-v1.html` compris, en témoin non modifié), **batterie
  complète du jeu — 44 contrôles avec le nouveau T11 — verte sur mathsgo.re**, batterie
  de l'atelier 24 contrôles verte sur mathsgo.re, `verifier-lot-niveaux-durs.mjs`
  TOUT VERT contre le `main` fusionné, node 16/16. Worktree et branches locale et
  distante nettoyés. Le jeu en ligne est à 69 niveaux et 9 mondes, inchangé — ce lot
  ne change aucun compteur public, donc rien à régénérer côté catalogue (vérifié :
  `catalogue-refonte-data.js` et `toutes-les-ressources.html` ne bougent pas, c'est
  l'oubli qui avait fait rougir la CI au lot canne).
  **La branche a dû être REBASÉE en cours de route** (`4e430b1b`) : #368 et #370 ont
  été fusionnées pendant la session. Heureux hasard — depuis #368 l'atelier dessine
  les rayons, il souffrait donc exactement du même défaut de badge, corrigé au même
  endroit. **Réflexe à garder quand une session dure : `git fetch` + `gh pr view
  --json state,mergeable` régulièrement, Gwenael fusionne en parallèle.** La preuve de
  zéro écart du premier commit a été REJOUÉE après rebase (`levels.js` est le même
  blob dans `0c276e3b` et `4e430b1b`).
- **15/08 (soir) — « le sixième au lagon » (conception Cowork).** Constat de Gwenael
  en jouant : le niveau 8 du lagon ressemble au 7. Vérifié : mêmes cibles, même ligne
  `CALC`. Constat plus grave trouvé au passage : la canne dépense 1/6, 1/8, 1/9, 1/12
  sans cours, et la forêt les « introduit » après. Lot : « Quarts en croix » retiré,
  « Les six sixièmes » (découverte + cours) et « Le tiers de la moitié » (entraînement
  taillé au solveur) ajoutés ; icône du lagon refaite ; étiquettes des rayons CENTRÉES
  SUR LEUR RAYON quelle que soit l'orientation, comme dans l'original (§6, décision 8) —
  le « 1 » avalé par le soleil disparaît du même coup, un garde-fou traitant les 4 cas
  sur 451 où l'étiquette tomberait encore dans un disque (mesuré sur les 70 solutions).
  Compteurs 69 → 70 partout (meta, catalogue, vignette, annuaire régénéré — leçon du
  lot canne). Preuves : `node --test` 16/16, 9 validateurs CI verts, batterie
  Playwright complète verte (dont T8 seuil 7 et « dont ses 4 découvertes »),
  `tests/soley/verifier-lot-sixieme.mjs` 37/37. `verifier-lot-niveaux-durs.mjs`
  échoue désormais LÉGITIMEMENT (il gardait « Quarts en croix ») : en-tête d'archive
  datée ajoutée, conformément à la décision 9 du lot canne.
  **Reste à l'œil de Gwenael** : la chaîne des six sixièmes tient sur deux lignes au
  cours (la plus longue du jeu) ; les consignes « Des cases à 1/6 ?! » / « Un
  huitième ?! » de la forêt sont à réécrire — elles sont fausses depuis la refonte
  du 15/08, PAS depuis ce lot. **Ajouts du soir** : patates de corail au lagon, et
  « Le tour du lagon » remonté en 4 (contenu intact, seule la position change), après
  mesure de tout le lagon au solveur — le monde finissait 10 fois plus facile qu'il
  ne montait.
- **15/08 (nuit) — deux finitions trouvées EN JOUANT.** (1) La perle au bout de
  chaque feston des lambrequins est retirée : à la taille d'une maison, le petit
  rond se lit comme une salissure sous l'arrondi et non comme une breloque
  (« ça fait un peu bizarre ») — les arrondis seuls disent la dentelle. (2) **Un
  progrès ne se réenregistrait pas** : Gwenael gagne « sans le fruit », reste sur
  le niveau, pose les pièces qui le cueillent — et rien n'est recompté. Cause,
  reproduite avant d'être corrigée : `redraw()` ne relançait la victoire que si
  `overlayShown` était retombé à `false`, ce qui n'arrivait qu'en RETIRANT une
  pièce (`ui.js`), à l'ouverture d'un niveau ou à la remise à zéro. **Son
  hypothèse — « j'aurais dû enlever une pièce et refaire valider » — était
  exactement la règle du code.** Sa décision sur le remède : un PROGRÈS relance la
  victoire depuis le début, « Lévé ! » compris ; une pose qui n'améliore rien ne
  relance rien. La condition compare donc le résultat courant au meilleur
  enregistré (plus de fruits, ou moins de pièces). Contrôle T12, vérifié dans les
  deux sens. **Mesure faite au passage, qui ferme un débat : aucun verrou du jeu
  n'oblige à battre un niveau au-delà de 2 383 essais** (le plus dur imposé est
  « Trois quarts », pour ouvrir le volcan ; quatre verrous sur huit restent sous
  650). La règle des ⌈5/8⌉ laisse donc toujours contourner les monstres — un élève
  ne peut pas rester bloqué, et l'idée de « mondes-école toujours ouverts » perd
  sa justification d'accès.
- **15/08 (nuit) — la lentille à moitié servie redit où l'on va.** Troisième défaut
  vu par Gwenael en jouant : dès qu'un rayon entre dans la lentille, son « + »
  s'allume et **les deux autres flèches disparaissent** — on ne sait plus par où le
  second rayon doit arriver, ni par où la somme sortira. Cause : `pieceFlow` ne
  dessine que les rayons RÉELS, et la lentille est la seule pièce qui ne produit
  rien tant qu'elle n'a pas ses deux entrées (les autres rendent toutes leurs
  sorties dès le premier rayon). Correctif : quand elle est incomplète, on
  redessine en gris d'attente les flèches des entrées vides et celle de la sortie,
  exactement celles de la pièce au repos.
- **15/08 (nuit) — la forêt devient un monde-école (lot 1).** Trois défauts, tous
  trouvés par Gwenael en jouant puis chiffrés. (1) **« Recoller les morceaux », le
  niveau qui introduit la lentille, se gagnait SANS elle** — 196 façons, en 3 pièces
  (sa capture : la maison servie par un rayon entier qui contourne les roches, 1
  fruit sur 2). Rogner la boîte ne pouvait pas le sauver : les 3 miroirs de
  l'échappatoire sont inclus dans les 6 pièces de la solution. Redessiner le plateau
  non plus : **sa case demande 1/1, et le soleil vaut 1** — voir la règle du §5
  point 16. Il reste donc l'accueil du monde, mais **cesse d'être une découverte**.
  (2) **La forêt donnait le cas DUR avant le cas SIMPLE** : « Trois quarts »
  (dénominateurs différents) était au niveau 2, « Deux tiers » (même dénominateur)
  au 3. Les deux sont échangés ; ce sont désormais les deux découvertes du monde,
  toutes deux FORCÉES (0 victoire sans lentille sur 816 et 12 778 configurations).
  (3) **La mise au même dénominateur n'était enseignée nulle part**, alors que la
  forêt l'exigeait dès son deuxième niveau. Deux points de cours nouveaux : `somme`
  et `denominateur`.
  **Scène de cours d'un genre NOUVEAU (`sceneSomme`) : partager DESCEND de l'entier
  vers les morceaux, additionner REMONTE des morceaux vers leur somme — ce n'est pas
  une répétition du cours du demi, c'est son inverse, et ça ne peut pas se lire dans
  le même sens (correction de Gwenael).** En bas, les parts bout à bout, puis la même
  longueur recoupée au dénominateur commun, puis l'entier en repère : c'est
  l'ÉGALITÉ DES DEUX PREMIÈRES LONGUEURS qui démontre. Disposition choisie par lui
  sur deux dessins ; celle « en L » a été écartée (l'œil y lit une aire, pas une
  longueur). **L'écriture 2/4 ne peut PAS se montrer avec des rayons — le moteur
  réduit tout seul, un rayon « 2/4 » n'existe pas — elle vit donc uniquement sur les
  bandes.**
  **Le CHEMIN DE L'ÉCOLE, règle de Gwenael** : réussir un monde-école ouvre le champ
  qui suit ET l'école suivante. Un monde a une ou deux portes (`portesDeMonde`), la
  seconde n'existant que si son prédécesseur est un champ ; la carte du monde fermé
  annonce les deux. Les six écoles sont marquées `ecole:true` dans `WORLDS`.
  **Ce n'est pas un déblocage de secours** : mesuré le même jour, aucun verrou
  n'oblige à battre un niveau au-delà de 2 383 essais (le plus dur imposé est
  « Trois quarts », pour ouvrir le volcan). C'est un confort de parcours.
  Consigne des « Huitièmes » réécrite (elle s'étonnait d'un 1/8 que la canne sert
  déjà). Preuves : node 16/16, batterie 46 contrôles (T13 nouveau), `notion-forcee`
  vert sur les deux découvertes. **Restent dehors, exprès** : « Les sixièmes »
  (14 essais, jumeau de « Quarts en croix ») à retirer et remplacer, les deux
  niveaux immesurables, les cours de 1/8, 1/9, 1/12, la peau du monde (kiosques et
  fougères), et la difficulté des fruits — aucun niveau de la forêt n'a de `solMin`.
- **16/08 — la forêt prend sa peau : kiosques et fougères.** Troisième re-peau d'un
  monde. **Les obstacles sont de vraies fougères ARBORESCENTES** : un stipe fibreux
  marqué des cicatrices des frondes tombées, et une couronne de neuf frondes posée à
  son sommet, dont les folioles balaient vers la pointe — c'est ce qui distingue une
  fronde d'un peigne. Premier essai rejeté par Gwenael (« ça ressemble à des
  buissons ») : il reprenait la silhouette de galet de `ROCHES`, comme le corail du
  lagon. **Leçon : la re-peau à silhouette identique ne marche que si la chose
  ressemble déjà à un galet** — le corail oui, la canne et la fougère non, elles ont
  leur port propre. **Et le fruit de la forêt devient le GOYAVIER** — « des ananas dans la forêt, ce
  n'est pas cohérent » : c'est le goyavier de Chine qu'on va cueillir dans les bois
  des Hauts. Nouveau type dans `FRUITS`, `FRW.foret` et `FRNAME`. Les cases
  deviennent des kiosques de pique-nique des Hauts : toit à quatre pentes en
  bardeaux, poteaux de bois, pas de murs, pas de lambrequins — mais la MÊME planche
  claire derrière la fraction, donc le même contraste, et la clôture des portes
  inchangée. La barre de plancher a été descendue sous la planche : à 76 elle
  coupait le dénominateur (règle : la peau ne touche jamais à ce qui se LIT).
  **Deux dettes réglées au passage : la clôture des portes sort en `porteSVG`** (elle
  est du langage, elle doit être identique quelle que soit la peau) **et le choix de
  la peau des obstacles vit désormais dans UNE table, `obstacleSVG(w)`, où le jeu ET
  l'atelier puisent** — l'éditeur dessinait les patates de corail du lagon en basalte
  depuis leur création, faute d'avoir été mis à jour en même temps. `targetSVG` prend
  un cinquième argument `monde` ; les quatre appels de `atelier.js` ont été relus un
  par un (leçon du badge de fruit : une fonction partagée se casse en silence).
- **16/08 — le vocabulaire suit la peau.** Défaut trouvé par Gwenael dès la fusion de
  la peau : « pour la forêt, ce n'est pas les roches, c'est les fougères ». Relevé
  systématique des trois mondes re-peaus : **six occurrences**, dont deux dataient du
  lot corail et n'avaient jamais été vues. Les quatre CONSIGNES sont corrigées (elles
  n'ont aucun effet sur les sauvegardes) : « roches volcaniques » → patates de corail
  au lagon, « roches » → fougères dans les trois niveaux de la forêt. **Les deux NOMS
  de niveaux — « Zigzag dans les roches » (lagon) et « Le champ de roches » (forêt) —
  sont laissés tels quels : la clé de sauvegarde est `monde:nom`, un renommage rend
  la progression de l'élève inerte (§6, décision 8). C'est un arbitrage pour Gwenael,
  pas une correction.** — *arbitrage rendu au lot H (17/08) : renommés « Zigzag dans
  le corail » et « Le champ de fougères », voir plus bas.* L'atelier suit aussi : les objets s'appellent désormais
  « Patate de corail », « Carreau de cannes », « Fougère » ou « Roche » selon le monde
  du brouillon, et la case y devient « Kiosque » à la forêt (`nomObjet`). **RÈGLE À
  GRAVER : quand on repeint un monde, on relit ses TEXTES dans la foulée — le décor
  et les mots doivent nommer la même chose, sinon le jeu se contredit tout seul.**
- **16/08 — le partage s'enseigne UNE fois, au lagon (lot A).** L'audit d'organisation
  (#385) avait montré le désordre : le lagon enseigne le sixième au 9ᵉ niveau, la canne
  le fait chercher au 18ᵉ, et la forêt le redécouvrait au 22ᵉ — « Des cases à 1/6 ?! » —
  en deux pièces et une seule pose gagnante. Et pendant ce temps 1/8, 1/9 et 1/12,
  servis dès le 16ᵉ, n'avaient **aucun cours**. Le lot ferme les deux trous d'un coup :
  **« Les sixièmes » est retiré** de la forêt (son geste 1/3 ÷ 2 reste joué au « Grand
  réseau » et à « L'entrée du cirque »), et **« La moitié du quart » ferme le lagon**
  avec le point de cours **`recouper`**. Le total reste à **70** : aucun compteur public
  à régénérer. Le niveau a été TAILLÉ puis mesuré, aucune solution dessinée d'abord —
  R = 75, profondeur 3, ingagnable sans ÷2, pas de fruit ni de `solMin` comme les quatre
  autres découvertes. **Le cours est en BANDES SEULES, sans rayons** (`scene.murs`,
  demande de Gwenael) : la cascade de rayons de `sceneCours` ne sait dessiner que deux
  étages, et surtout le rayon sert à jouer quand la bande sert à comprendre. **TROIS
  murs**, et dans chacun une ligne naît de celle qui la surplombe : l'entier coupé
  jusqu'au huitième, puis les neuvièmes sous les tiers, puis les douzièmes sous les
  quarts. **Deux défauts trouvés par Gwenael sur captures**, tous deux devenus des
  contrôles du vérificateur. (1) Un premier jet empilait 1/8, 1/9 et 1/12 dans le même
  mur, ce qui faisait naître les neuvièmes des huitièmes → **dans un mur, une ligne est
  un découpage de celle du dessus.** (2) Le panneau posait les trois murs d'affilée puis
  toutes les explications → **chaque mur est suivi de SES phrases**, sans quoi l'élève
  doit remonter chercher de quelle image parle le texte qu'il lit (`construireCours`
  alterne image et étapes ; chaque mur porte `etapes`, le nombre d'étapes qui le
  suivent, et son `alt`). **RÈGLE À GRAVER : une scène de cours porte une grammaire
  implicite — dès qu'on la découvre, on l'écrit dans le vérificateur, sinon elle se
  reperd.** Le vocabulaire mathématique est dit au passage : « le nombre du bas — le
  dénominateur ». `bandeLbl` prend une taille optionnelle — à douze cases de 25 px,
  « 12 » en 15 px touchait ses voisines.
- **16/08 — chaque part, son cours, là où elle arrive (lot B).** Le cours `recouper` du
  lot A tenait trois murs et cinq phrases dans un seul panneau : les huitièmes, les
  neuvièmes et les douzièmes d'un coup. Verdict de Gwenael sur capture : « ça fait un
  peu beaucoup de choses dans le même truc et ce n'est pas agréable à lire ». La mesure
  a dit où couper — première apparition de chaque dénominateur, lue sur les cases :
  **1/8 au 11ᵉ niveau** (« La moitié du quart », lagon), **1/9 au 18ᵉ** (« La chambre
  close », canne), **1/12 au 19ᵉ** (« Les deux chemins du sixième », canne). `recouper`
  garde donc les huitièmes et la règle générale ; `neuvieme` et `douzieme` naissent, un
  mur et deux phrases chacun, posés sur leur niveau. **Le champ `cours` est né de là** :
  poser un `dec` sur un niveau de la canne aurait fait de ce monde un passage obligé —
  exactement ce que le chemin de l'école a été inventé pour éviter. `cours` ouvre le
  panneau à la première victoire et n'entre PAS dans `decouvertesMonde` ; le badge
  « niveau-découverte » reste réservé à `dec`, seul le bouton « Revoir le cours » est
  partagé. Le vérificateur rejoue `decouvertesMonde` des deux côtés pour les 9 mondes et
  prouve qu'elle est identique : **aucun verrou n'a bougé.** Le blurb de la canne a été
  réécrit dans la foulée — « Rien de neuf à apprendre » devenait faux le jour où deux
  cours sont entrés dans le monde (règle du 15/08 : quand le contenu d'un monde change,
  on relit ses TEXTES). La canne garde ses **0 ligne `CALC`** : le cours explique la
  part, le niveau continue de faire chercher. **RÈGLE À GRAVER : ne jamais renommer
  l'identifiant d'un cours** — `save.cours` est indexé dessus. Preuves : node 1554/1554,
  les 8 validateurs, Playwright tout vert, `verifier-lot-cours-repartis.mjs` 52
  contrôles verts (68 niveaux intacts à l'octet, les 2 hôtes au champ `cours` près,
  `CALC` et `FRW` strictement intacts, les deux hôtes mesurés ingagnables sans ÷3).
- **16/08 — le lagon ne finit plus en marche arrière (lot C).** « La moitié du quart »
  fermait le monde en **R = 75** juste après « Le tiers de la moitié », qui en demande
  **5 534** : une chute d'un facteur 74 au dernier niveau. Verdict de Gwenael sur
  capture : « il est quand même beaucoup trop facile par rapport à tout ce qu'il y a pu
  avoir avant, c'est vraiment bidon ». **Exactement le défaut qui avait déjà coûté sa
  place au « Tour du lagon » le 15/08** — et le lot A ne l'avait pas vu parce qu'il
  s'était comparé aux quatre autres découvertes (5, 5, 19, 51) : mauvaise classe de
  comparaison, celles-là sont INTERCALÉES entre des niveaux durs quand celle-ci FERME
  le monde. **RÈGLE À GRAVER : un niveau se compare à ses VOISINS DE JEU, pas à ses
  cousins de catégorie.** Le recuit de `tailleur-champs` a été essayé puis **écarté**
  (il converge vers prof 6 et R = 58 970 — plus dur que tout le jeu, et son propre
  garde-fou dit qu'un plan minimal de six pièces est un autre défaut). Le levier retenu
  est **géométrique** : les trois prismes étant entièrement consommés par la chaîne
  1/4 · 1/8 · 1/8, tout virage supplémentaire exige un miroir — il a suffi de
  **désaligner une case**. R = 75 → **1 383**, prof 3 → **4**, boîte 4 → 7, champ
  9×6 → 9×7. **Et une découverte porte un fruit pour la première fois**, à la demande
  de Gwenael (« mettre des fruits difficiles à obtenir »). Vérifié avant de le faire :
  le déverrouillage ne lit que `save.done`, donc un fruit n'ôte rien à « une découverte
  se gagne, elle ne se mérite pas » — il n'ajoute qu'une couche d'étoiles. Le fruit a
  été placé par `carte-fruits` sur une case que **5 plans gagnants sur 19** traversent :
  **Rtout = 4 616, soit 3,3 × R** — le fruit n'est pas sur le chemin, c'est précisément
  le défaut « Rtout ≤ R » que la spec range au lot C. Cadeau du champ : la demi-part qui
  « se perdait en chemin », tableau du cours, est exactement celle qu'il faut rattraper
  pour cueillir le letchi. **Deux vérificateurs deviennent des archives** :
  `verifier-lot-recouper.mjs` (il affirmait « aucun fruit, aucun solMin » pour ce niveau)
  et `verifier-lot-cours-repartis.mjs`, qui échoue désormais sur son seul contrôle
  « les 68 autres niveaux sont intacts à l'octet » — précisément parce que ce lot-ci
  retaille celui-là. C'est le fonctionnement prévu des vérificateurs datés (§6,
  décision 9). **Piège appris au passage : les PR de ce dépôt sont fusionnées en SQUASH,
  donc un vérificateur daté doit référencer un commit de `main`, jamais un commit de
  branche — celui-ci disparaît de l'historique.** Preuves : node
  1554/1554, les 8 validateurs, Playwright tout vert,
  `verifier-lot-moitie-du-quart.mjs` 28 contrôles verts (69 niveaux intacts à l'octet,
  COURS/CALC/WORLDS/FRW strictement intacts, tout remesuré dans le vrai moteur).
- **16/08 — la porte s'apprend avant de se subir (lot D).** Trou constaté à l'audit :
  la première case clôturée du jeu était « La croisée des rayons », **un défi à 6 841
  essais**. L'élève SUBISSAIT la règle. « La case qui tourne le dos » entre aux champs
  de canne **juste avant** : une palissade sur trois côtés, le rayon direct meurt sur le
  bois, il faut faire le tour — quatre miroirs, rien d'autre. **Aucune fraction neuve,
  aucune ligne CALC : la canne reste le seul monde sans aide au calcul.** Le contrôle du
  lot n'est pas une pièce mais une contrainte : **avec la porte, profondeur 4 ; sans le
  champ `porte`, profondeur 0** — le rayon du soleil sert la case tout seul. Le niveau
  n'enseigne donc QUE la porte, et il ne se gagne pas sans elle. R = 26, un niveau
  d'école. **Trois nouveautés de moteur** : le champ `intro:`, qui ouvre le panneau à
  l'ARRIVÉE sur le niveau (voir §6) ; la scène `plateau`, **première scène de cours qui
  ne parle pas de fractions** — ni la bande ni la cascade de rayons ne savent dessiner
  une palissade, il fallait montrer le plateau vu de dessus ; et le bandeau « Avant de
  jouer ». **La palissade de la vignette reprend le dessin du jeu au détail près** —
  les barres débordent de leur côté et se recouvrent aux angles, si bien que la
  clôture fait un contour continu ; un premier jet les arrêtait au ras du carré et
  laissait les coins vides (œil de Gwenael sur capture). Le soleil de la vignette est
  agrandi : sans rayon épais pour donner l'échelle, il doit porter seul. La canne passe de 8 à 9 niveaux, son seuil de 5 à 6, et **le jeu de 70 à 71 —
  les compteurs publics et l'annuaire ont été régénérés** (§5 point 12).
- **16/08 — la palissade redessinée, un seul dessin pour le jeu et pour le cours
  (lot P).** Le point de cours des portes montre la case EN GRAND ; c'est là que
  Gwenael a zoomé et vu ce que personne n'avait vu en quarante pixels : la clôture
  était **trois barres qui débordaient et se recouvraient dans les angles** — le
  côté ouvert n'était pas dessiné, d'où trois et non quatre. Mesuré sur l'ancien
  code, pour les quatre orientations : 2 couples de barres superposées,
  32 unités² de bois en double, et le bois sortait de la case.
  **Elle est maintenant construite comme une vraie clôture** — un poteau à chaque
  angle et à chaque bout, les piquets répartis ENTRE les poteaux, le fil du bois
  suivant exactement le chemin de la planche. `palissadeSVG(porte)` vit dans
  `engine.js`, dans le repère de 100 unités du plateau : `render.js` l'appelle pour
  le jeu, `scenePlateau` pour le cours. **Un seul dessin, deux endroits** — demande
  de Gwenael : « mieux dessinée dans le jeu et mieux dessinée aussi dans le cours ».
  **RÈGLE À GRAVER : ce qui est dessiné petit doit être regardé en grand.** Trois
  jets ont raté parce que je rustinais sans regarder ; le défaut est sorti dès que
  j'ai zoomé ×4 sur un angle. Et il a fallu nommer la STRUCTURE (des poteaux, des
  traverses entre) pour que le dessin tombe juste du premier coup.
- **16/08 — les pitons enseignent enfin ce qu'ils font (lot E).** Le monde s'appelle
  « Équivalences et comparaisons » depuis le premier jour et n'avait **aucun point de
  cours** : l'élève lisait 2/4 sur une case sans qu'on lui ait jamais dit pourquoi
  c'est un demi, et il choisissait une passe sans qu'on lui ait jamais dit que 1/4 est
  plus petit que 1/3. Deux cours entrent, **en `cours:` et non en `dec:`** — ces deux
  niveaux ont des roches et des fruits, ils ne sont pas des découvertes « pures », et
  ils n'ont pas à verrouiller le monde suivant. **Aucun niveau n'est ajouté, retiré ni
  déplacé** : les deux blocs touchés ne gagnent qu'un champ. **Scène `parts`** : des
  bandes de même longueur, découpées différemment, dont on peint le début — le support
  historique du projet employé pour ce qu'il montre le mieux, une comparaison de
  LONGUEURS. Les deux cours partagent l'image et disent l'inverse l'un de l'autre :
  à longueur peinte égale l'écriture change (1/2, 2/4, 3/6), à une seule part peinte
  la longueur diminue (1/2, 1/3, 1/4). **RÈGLE À GRAVER : quand une image porte une
  démonstration, le vérificateur doit mesurer L'IMAGE, pas seulement les textes** —
  ici il calcule les longueurs peintes et exige qu'elles soient égales dans un cas,
  strictement décroissantes dans l'autre. Une image qui montrerait l'inverse de ce que
  la phrase dit serait pire que pas d'image du tout.
- **16/08 — le mot juste d'abord (lot F).** Les cours écrits jusque-là disaient
  « le nombre du bas — le dénominateur — » : l'approximation devant, le mot juste
  relégué entre tirets. Règle de Gwenael : **« il faut rester propre
  mathématiquement »**. Les quatre phrases concernées (cours du demi, du recoupage, du
  neuvième, et la carte de la comparaison) disent maintenant **le dénominateur (le
  nombre du bas)**. Lot de TEXTE seul : aucune donnée de jeu ne bouge, et le
  vérificateur le prouve — titres, scènes, écritures `eq` et prédires intacts, seules
  des chaînes `t` changent. Il vérifie aussi que le compte de ces phrases n'a pas
  **baissé** : corriger une phrase ne doit pas revenir à la supprimer.
- **16/08 — la pièce se tire, autant qu'elle se clique (lot G).** Première
  observation d'ÉLÈVES du projet, rapportée par Gwenael : ses petits cousins, sur
  téléphone, ont tous eu le même réflexe — prendre la pièce et la **tirer** sur le
  plateau — alors que le jeu attendait deux clics. Les deux gestes coexistent
  désormais et c'est le **mouvement** qui les départage : sous 10 px, rien ne change
  et le `click` d'origine fait son travail ; au-delà, c'est un glissement, et le clic
  qui suivrait est étouffé par un **drapeau consommé par le premier gestionnaire qui
  le voit** — pas par une minuterie, qui finirait un jour par avaler un vrai clic.
  Pointer Events : souris, doigt et stylet passent par le même chemin. Un fantôme suit
  le doigt, la case visée s'allume en or si la pièce peut s'y poser, en rouge sinon —
  l'élève sait AVANT de lâcher. `touch-action:none` est posé sur la PIÈCE seulement :
  le reste de l'écran garde son défilement. La géométrie écran → case est **sortie en
  fonction** (`caseSous`) et partagée par le clic et le glissement : deux façons
  d'entrer, une seule vérité sur où l'on pose. **T14** entre à la batterie et contrôle
  les quatre choses qui comptent : le glissement pose et gagne, une case occupée
  refuse, **le clic-clic marche exactement comme avant**, et rien ne traîne après le
  geste. Au passage, les **quatre faux rouges du poste Windows** tombent — mais pas
  pour la raison que ce lot annonçait, et la correction vaut d'être lue :
  - la dette du **CRLF est réelle** : `.gitattributes` impose LF partout et retire
    **trois** des quatre rouges. Attention, il ne réécrit PAS les fichiers déjà
    sortis : il faut ré-extraire l'arbre (`git rm --cached -r . && git reset --hard`).
    Effet de bord heureux, `generate-seo --check` devient vert en local — ses « 105
    fichiers désynchronisés » étaient la même dérive ;
  - la dette **`python3` reposait sur un diagnostic FAUX**. Le lot croyait à l'alias
    du Microsoft Store ; mesuré sur le poste le 17/08, `python3` et `python` y sont
    **le même Python 3.14.0** et démarrent tous les deux. Deux vraies causes,
    empilées : (1) **`.pathname` d'une URL `file:` rend `/C:/Users/…`**, forme POSIX
    que `spawnSync` refuse sous Windows — ENOENT, donc `status: null` quel que soit
    le binaire ; il faut **`fileURLToPath`** ; (2) une fois Python lancé, il écrit
    dans la page de code Windows (« d?fis in?dits ») alors qu'on relit en UTF-8 ; il
    faut **`PYTHONIOENCODING: 'utf-8'`** dans l'`env` du spawn. Le repli
    `python3` puis `python` est conservé — il sert sur une machine où l'alias est
    vraiment en tête du PATH — mais il n'a jamais rien réparé ici.

  **RÈGLE À GRAVER : `.pathname` d'une URL `file:` est un piège Windows silencieux —
  dans tout le dépôt, `fileURLToPath` ou rien. Et un « faux rouge » annoncé se
  REMESURE avant d'être cru : trois couches se cachaient sous une seule explication.**
- **17/08 — la case s'allume aussi dans l'atelier (#404).** `ui.js` est chargé par
  **deux** pages, le jeu et l'atelier dont le mode « Jouer » rejoue le vrai moteur ;
  le lot G n'avait posé son `<div id="cible">` que dans `soley.html`. Dans l'atelier
  le glissement marchait donc — fantôme, pièce posée, zéro erreur — mais **la case ne
  s'allumait jamais**, `surlignerCase` sortant sur son `if(!el)return;`. Rien de
  cassé, aucun test rouge, aucun symptôme : **seule la fonctionnalité manquait, en
  silence.** Cinq lignes dans une seule page, aucune CSS ni aucun script à toucher.
  **RÈGLE : pour tout ajout dans un module partagé, lister les PAGES qui chargent le
  module, puis se demander quels ID de la nouveauté manquent à chacune.** C'est la
  variante « élément absent » du piège d'ID déjà connu (le dégradé `sungrad` dupliqué).
- **17/08 — une pièce posée se déplace (#407).** Demande de Gwenael, qui a posé
  lui-même la vraie difficulté : sur le plateau, le clic veut **déjà** dire « enlève-la ».
  **Réponse : ne pas inventer un troisième vocabulaire, réutiliser le discriminateur
  DÉJÀ présent — le mouvement.** Clic net (< 10 px) sur une pièce posée → elle
  s'enlève comme depuis toujours ; la tirer (> 10 px) → elle se décolle et se repose
  ailleurs. Un seul seuil pour les deux gestes (boîte→plateau et case→case), donc rien
  de neuf à apprendre. Elle se **décolle** dès l'activation (sinon un fantôme flotte
  au-dessus de la pièce restée en place et le rayon la traverse encore), avec
  `overlayShown=false` pour réarmer la victoire (T12). Et **elle ne se perd jamais** :
  roche, autre pièce ou hors plateau la remettent d'où elle vient — le retrait a déjà
  son geste, un glissement raté ne doit pas effacer le travail de l'élève.
  `touch-action:none` passe sur `#board` : **mesuré avant d'être posé**, la page du
  jeu ne défile pas d'un pixel en 390×844, 320×700 ni 768×1024, la règle ne retire
  donc rien. **T15** (6 contrôles) entre à la batterie **et a été VU ÉCHOUER dans le
  bon sens : sur `main`, ses 2 contrôles du geste neuf sont rouges et les 4 de
  l'ancien geste verts** — ce qui prouve d'un coup qu'il mesure la nouveauté et que le
  retrait au clic n'a pas bougé. **Patron à refaire pour toute évolution d'une
  interaction existante.** Piège rencontré : « Premier rayon » se gagne en UNE pièce,
  donc la poser lance la célébration et `boardClick` refuse alors TOUT clic — un
  premier test entièrement faux en est sorti. Prendre un niveau à plusieurs pièces.
- **17/08 — lot H : les textes rattrapent les plateaux, et deux niveaux cessent de
  mentir sur leur décor.** Audit des 71 niveaux, mesuré et non deviné. **Ce qui est
  sain :** aucun doublon de clé `monde:nom`, aucun doublon de nom toutes mondes
  confondus (ce qui casserait `CALC`, indexée par le **nom seul** — 53 entrées),
  aucune clé `CALC` orpheline. **Ce qui ne l'était pas :** neuf textes.
  - **Le tutoriel du niveau 1** apprenait le mauvais geste d'abord. Depuis le lot G,
    le glisser est ce que les enfants tentent spontanément ; il passe devant, le
    toucher-toucher devient le repli. Un seul vocabulaire dans tout le jeu — « touche »
    et « tire », **jamais « clique »**, la cible est le téléphone en portrait — et la
    dernière phrase est désormais la seule du jeu qui dise qu'une pièce **posée** se
    déplace (#407).
  - **Le « Nouveau » du 45 mentait** depuis que la canne s'est intercalée : « La
    croisée des rayons » (16) montre déjà deux soleils. Mesure faite avant d'écrire :
    « un soleil qui ne vaut pas 1 » aurait menti à son tour, car « Un soleil qui vaut
    2 » (43) en montre un. Le vrai neuf est un soleil qui vaut **moins** que 1 — c'est
    ce que la consigne dit maintenant. **Ce piège reviendra au déménagement des pitons
    en position 3 : « Nouveau : la passe ! » (38) est juste aujourd'hui, il faudra le
    re-vérifier après.**
  - **Six consignes et un indice décrivaient un autre plateau que le leur** : 24 (les
    quatre cases valent 1/2, 1/8, 1/8, 1/4 — « un huitième par case » était faux),
    59 (huit miroirs en boîte, six dans la solution : le titre comptait la solution),
    32 (quatrième case 1/3 jamais nommée), 26 (un **seul** douzième, et la case 1/2
    passée sous silence), 19 (deux cases, une seule annoncée — vérifié sur la grille :
    la 1/3 est dehors, la 1/9 dedans), 62 (la lentille est **dans la boîte**, or trois
    niveaux du monde ont des pièces scellées — « à poser » lève l'ambiguïté), 12
    (l'indice disait « une seule pièce coupe » alors que la boîte tient un ÷2 **et**
    un ÷3 ; la réécriture ne s'arrête pas à moitié, car « les autres ne font que le
    faire tourner » était faux du même coup).
  - **Les deux derniers noms qui nommaient un décor absent sont renommés** :
    « Zigzag dans les roches » → **« Zigzag dans le corail »**, « Le champ de roches »
    → **« Le champ de fougères »**. `obstacleSVG(w)` (render.js) dessine corail au
    lagon et fougères en forêt ; le 27 contredisait même sa propre consigne. Arbitrage
    laissé ouvert par SPEC-ORDRE-DES-NOTIONS.md §6.3 « à trancher dans le lot G » et
    passé au travers du lot G — tranché ici, en application de la règle du 16/08
    (« quand on repeint un monde, on relit ses TEXTES dans la foulée »). Coût mesuré :
    **aucun des deux n'a de ligne `CALC`**, trois batteries vivantes suivies, et deux
    niveaux perdent leurs petits soleils chez les joueurs actuels (2ᵉ du lagon, 7ᵉ de
    la forêt, rejouables en une minute). **Le coût ne fera que grossir : aujourd'hui
    les seules sauvegardes au monde sont celles de Gwenael et de ses cousins.**
  - **Les deux `verifier-*.mjs` qui citent les anciens noms n'ont PAS été corrigés** —
    voir la règle §6 : ce sont des archives datées, mesurées mortes **avant** ce lot
    (`verifier-lot-canne` sort déjà 71 échecs contre un `origin/main` intact,
    `verifier-lot-niveaux-durs` plante). `verifier-lot-canne` reçoit la bannière
    `ARCHIVE DATÉE` que son aîné portait déjà. Le musée `soley-v1.html` reste intact.
  - **Ce qui a été examiné et volontairement laissé** : le 60 (« ni la déplacer ni la
    reprendre » **dit vrai depuis #407**, et devient un vrai contraste) ; le 68 « Les
    trois cheminées » pour 2 cases (le nom peut désigner le décor, et **ce niveau a
    une ligne `CALC`** — le renommer tuerait son coup de pouce en silence) ; le 6
    (« Regarde la nouvelle couleur ! » alors que le ÷3 traîne déjà dans les boîtes 4
    et 5 — ça se corrige en retirant le ÷3 de ces boîtes, donc lot de **niveaux**) ;
    les 21 et 55, où **le texte ne peut rien** : tous deux ont soleil = 1 et case = 1/1,
    exactement le cas que le §6 interdit d'espérer (« une case qui demande 1/1 quand le
    soleil vaut 1 ne forcera JAMAIS la lentille ») — ce sont deux **cibles à
    redessiner**, et le 21 est le niveau qui *introduit* la lentille ; enfin les 36
    niveaux qui ont des pièces en trop sans le dire (5 seulement l'annoncent : 12, 22,
    27, 33, 69) — ce n'est pas un mensonge mais une règle du jeu que le texte
    n'énonce jamais, **à décider une fois pour toutes, pas niveau par niveau**.
  - **Non vérifié, pour que la prochaine session sache où on n'a pas regardé** : le jeu
    n'a pas été joué à la main, tout vient des données ; les affirmations du type « un
    seul chemin » (57) ou « les deux brèches » (indice du 33) demanderaient un solveur ;
    les 21 et 55 n'ont pas été re-mesurés (chiffres repris : 196 et 275 victoires sans
    la lentille) ; le 68 n'a pas été regardé à l'écran, d'où le refus de trancher.
  - Preuves : `node --test` **1588/1588**, **8/8** validateurs, batterie du jeu **TOUT
    VERT** (T14 et T15 compris), batterie de l'atelier **TOUT VERT**, et diff sémantique
    champ par champ des 71 niveaux : **seuls 9 textes et 2 noms changent, aucune donnée
    de jeu, `CALC` identique à l'octet**.
- **17/08 — le lot vérité : quatre niveaux cessent de mentir.** Gwenael a arbitré au
  vu de l'audit du soir : les cibles se redessinent, les textes ne maquillent pas.
  **« L'addition du marché »** : l'ancien plateau laissait la rangée du soleil libre
  jusqu'à la case 100 % (R = 42, prof 2) et le ×3 « piège » offrait 1/3 × 3 = 1 sans
  lentille. Redessinée au solveur : un mur et deux **passes 2/3** coupent le plateau —
  couper en tiers, doubler, franchir, recoller. Sans lentille, sans ×2 ou sans ÷3 :
  aucune victoire (espaces épuisés, zéro débordement). R = 4 250 entre ses voisins
  6 647 et 225 ; Rtout = 113 886, les mangues exigent le grand détour sud — la couche
  ☀☀☀ flambe, c'est la doctrine (idée 32). Le ×3 sort de la boîte, la première
  `solMin` hors lagon/canne entre, la clé de sauvegarde ne bouge pas.
  **« Recoller les morceaux »** : mesuré dans l'espace éclairé COMPLET (E = 11 056),
  sans lentille AUCUNE victoire ne ramasse les deux goyaviers — la promesse de la
  consigne n'était fausse qu'à la mauvaise couche. Une phrase la déplace sur les
  fruits, le plateau ne bouge pas d'un octet : « Pour gagner, contourne les fougères.
  Mais pour cueillir les deux goyaviers… ». Rtout/R = 130, le vrai travail était là.
  **« Le tour du lagon » et « La part perdue »** : leurs ÷3 pièges montraient le bleu
  du tiers avant « Regarde la nouvelle couleur ! » (et la consigne de « La part
  perdue » jure que « le prisme coupe toujours en deux »). Deux ÷2 d'orientation
  trompeuse les remplacent, compensation MESURÉE avant d'être choisie (R 518 → 371 et
  1 907 → 1 091 ; l'option s2(0,1,3) sur « La part perdue » grimpait à 8 552 —
  écartée, le 5ᵉ niveau d'une école n'a pas à dépasser le sommet du monde). La règle
  entre en **test permanent** : « la couleur neuve est vraiment neuve ». Garde-fous
  mis à jour (15 solMin), `verifier-lot-verite.mjs` 32 contrôles verts. Nuance sur
  le 21, découverte APRÈS l'audit du lot H (qui le rangeait en « cible à
  redessiner ») : le texte ne peut rien pour la VICTOIRE, mais la mesure Gtout = 0
  montre qu'il peut dire vrai sur les FRUITS — c'est l'option retenue, l'autre reste
  ouverte (une passe le forcerait, possible après le déménagement des pitons).
- **17/08 — lot pitons-1 : le monde s'étoffe avant de déménager.** Demande de
  Gwenael : « des niveaux gagnés assez vite sans les fruits, mais avec les fruits ça
  devient plus piquant » — et le monde était le plus plat du jeu (médiane R = 100,
  6 fruits cadeaux sur 7 niveaux, mesure du 17/08). **Deux niveaux neufs**, taillés
  au solveur AVANT d'être posés : « Le sentier des écritures » (3/6 et 2/8 déguisent
  une moitié et un quart ; la passe du bas REFUSE la moitié plausible — règle du
  16/08 ; la part écartée file au fruit puis meurt, la collecte n'exige que la
  traversée ; R = 289, Rtout = 970) et « La crête des passes » (2/12 et 3/9 ; sans ÷3
  aucune victoire, espace épuisé ; L'ENDROIT DE LA COUPE décide du fruit — Gtout 3
  sur G 60 ; R = 513, Rtout = 7 036). **Deux retouches fruits** : le col (l'ananas du
  grand tour nord, 4 miroirs, Rtout = 10 774, ratio 29) et « Égal ou pas ? » (la
  roche (7,4) s'ouvre, branche est coûteuse, R = 3 979 — nouveau sommet avant « Le
  tamis »). Un ananas facile est GARDÉ sur chaque niveau retouché, c'est la demande
  explicite (« il faut des fruits faciles »). « Le tamis » passe en dernier, position
  seule, clé intacte. L'escalier du monde : 5 · 10 · 100 · 43 · 289 · 368 · 513 ·
  3 979 · 30 188. **Et une règle de Gwenael, en relisant le lot : un cours ne montre
  QUE ce que SON niveau affiche.** Le cours `equivalence` (niveau 1) glissait un 3/6
  que « C'est pareil ! » n'affiche nulle part — il se resserre sur 1/2 = 2/4, et le
  cours `ecritures` entre sur « Trois écritures », le niveau qui affiche 3/6 et 2/8
  (deux paires de bandes : 3/6 rejoint le demi, 2/8 rejoint le quart — le test
  permanent des bandes le mesure, paire par paire). La vignette publique disait
  encore « 70 NIVEAUX » depuis le lot D — elle passe à 73, cache `?v=3`. Total 73
  niveaux, 145 fruits — compteurs publics et annuaire régénérés (leçon du lot
  canne), seuil des soleils 5 → 6 (⌈5×9/8⌉), garde-fous 19 solMin. Étape 1 du
  chantier : le déménagement en position 3 est le lot suivant.
- **17/08-18/08 — lot pitons-2 : le monde déménage en position 3.** La décision du
  16/08 exécutée, mesures à l'appui (décision §6.13). L'ordre du jeu devient lagon ·
  canne · **pitons** · forêt · volcan · soleils · marché · tunnels · Mafate. « La
  passe étroite » entre en forêt APRÈS « Deux tiers » — séquence arbitrée par
  Gwenael (18/08, doctrine des additions) : le 21 fait DÉCOUVRIR la lentille (ses
  goyaviers la forcent, lot vérité), « Deux tiers » (dec:somme) l'ENSEIGNE, et la
  passe étroite seulement ensuite l'EXIGE — **on ne force jamais une addition avant
  de l'avoir apprise ; forcer après, c'est un puzzle, plus une leçon sautée.** « Le
  tamis » (R = 30 188) ferme la forêt, qui finit enfin sur son plus dur. Le
  « Nouveau : la passe ! » passe sur « Quel rayon passe ? » (première passe du jeu,
  monde 3) et la consigne de « La passe étroite » annonce désormais la lentille.
  Palier des pitons 5e-4e → 6e-5e. Seuils recalculés [0·7·6·5·7·5·5·4·5] ; le
  chemin de l'école re-testé sur le nouvel ordre (le lagon fini ouvre canne ET
  pitons ; la forêt attend les pitons, ⌈5×7/8⌉ = 5). DEUX clés de sauvegarde
  changent — c'est tout le coût, gravé au §6.13. Batteries : node 1 589/1 589,
  8 validateurs, Playwright jeu + atelier TOUT VERT,
  `verifier-lot-pitons-demenagement.mjs` 16 contrôles.
- **18/08 — lot cueillette : le cours qui célèbre le geste accompli.** Décision de
  Gwenael (§6.14) : ne pas forcer la première addition, l'HONORER. Nouveau
  déclencheur `coursFruits:` dans engine.js — à une victoire qui ramasse TOUS les
  fruits, le cours s'affiche, une seule fois (même registre save.cours). Premier
  porteur : « Recoller les morceaux » → cours `moities` (« Recoller deux
  moitiés », scène somme 1/2 + 1/2). Le bouton « Revoir » de la carte ne l'offre
  qu'une fois mérité — un cours-récompense ne se feuillette pas d'avance (le mode
  classe ouvre tout). Garde-fous : la chaîne des déclencheurs vérifiée au source,
  un seul `coursFruits` pour l'instant, et **T16** à la batterie navigateur — la
  sol de référence (qui cueille tout) fait bien apparaître « Recoller deux
  moitiés », mémorisé dans save.cours. Le panneau du cours existe dans les DEUX
  pages qui chargent le module (règle du §6 : un module partagé se vérifie page
  par page — `courssur` est dans soley.html ET soley-atelier.html, vérifié).
  Retour de Gwenael sur capture, appliqué : **la bande de l'ENTIER se pose
  AU-DESSUS des deux moitiés** (« ça paraît logique ») — option `unite:true` de
  sceneSomme, opt-in : `somme` et `denominateur` gardent leurs deux lignes au
  plus (règle du 15/08), rien ne bouge chez eux. La grammaire des murs s'applique
  aussi ici : le dessous se lit par rapport au dessus.
- **18/08 — les quatre lots posés en quatre PR, et ce que l'exécution a corrigé du
  paquet.** Séance d'application du zip `soley-4-lots-18-08_1.zip` : #417 (pitons-1,
  squash `3b3512f0`), #419 (pitons-2, `b02eb7f5`), #421 (cueillette, `b71e907d`) —
  le lot vérité était **déjà en ligne** à l'ouverture de la séance (#410,
  `ea2406c8`), constaté par le CONTENU de `main` et non par un statut. Aucune PR
  empilée, chacune ouverte seulement après vérification que la précédente était
  entrée. **La base annoncée par le paquet (`02f56216`) était périmée de sept
  commits** : sur les huit fichiers du lot pitons-1, six intacts à l'octet et deux
  dérivés (`catalogue-refonte-data.js` et `toutes-les-ressources.html`, retouchés
  par les PR du jeu du chat) ; `git am -3` a absorbé la dérive **sans conflit sur
  les trois patchs**, contenu des PR intercalées vérifié survivant par comptage
  d'occurrences, diffstats conformes aux listes annoncées. Les trois vérificateurs
  livrés se sont montrés honnêtes : **25, 16 et 13 contrôles, tous vus verts**
  contre le vrai `main`. **Un seul défaut réel dans le paquet, corrigé en second
  commit de #417 : le compteur de la carte du catalogue** (règle passée au §6).
  Rituel fait après CHAQUE fusion : Publication verte, batterie du jeu **TOUT VERT
  sur mathsgo.re** (dont **T16 en production** : le cours « Recoller deux moitiés »
  s'affiche vraiment à la cueillette complète), et **10/10 fichiers servis
  identiques aux octets** d'`origin/main` — les sept de Solèy plus la vignette, le
  catalogue et l'annuaire, comparés au `git show origin/main:<chemin>` et jamais au
  disque (dérive CRLF). Branches locales et distantes supprimées, worktree retiré,
  clone principal jamais touché (il servait une session parallèle).
  **Deux repères pour la prochaine session.** (1) Le compte de référence de
  `node --test` est **1 590** depuis #415 (mode noir et blanc des bandes) : les
  entrées ci-dessus annoncent 1 589, c'est le compte d'avant, pas une régression.
  (2) `levels.js` commence par `"use strict"`, donc ses `const` (`WORLDS`, `LV`,
  `COURS`, `CALC`) **ne sont pas des propriétés du contexte vm** — les relire par
  `vm.runInContext('WORLDS', ctx)`, jamais par `ctx.WORLDS`, qui rend `undefined`.
  **État du jeu en ligne à la fin du 18/08, mesuré sur le `levels.js` SERVI :**
  mondes lagon · canne · pitons · forêt · volcan · soleils · marché · tunnels ·
  Mafate, **73 niveaux, 73 clés de sauvegarde, 145 fruits, 14 points de cours**
  (`moities` est le dernier), un cours à la cueillette. Les cinq compteurs publics
  disent 73. `main` a bougé deux fois pendant la séance (#418 et #420, jeu du
  chat) : zéro fichier en commun avec les lots, donc aucun rebase — le contrôle se
  fait en comparant les deux `git diff --name-only`.
- **19/08 — PR de doc : trois chantiers gravés au dépôt (audit du 19/08).**
  L'audit complet du 19/08 (batteries rejouées sur `49c7b939`, les quatre lots
  contre-vérifiés à leur commit de fusion, harnais indépendant : 73 sol gagnent,
  145/145 fruits, 0 orphelin, compteurs publics justes) n'a trouvé AUCUNE
  casse — mais trois plans récents ne vivaient que dans des fichiers livrés
  hors dépôt, contre la règle « le dépôt est la mémoire officielle ». Les
  voici gravés : `PLAN-COURS.md` (les mondes 5-9 n'enseignent rien — 24 niveaux
  à CALC d'addition pour 3 cours, la loupe jamais enseignée ; 5 cours proposés,
  premier chantier), `SPEC-MONDE-QUANTITE.md` (v0.2 : le pique-nique de
  Grand'Anse, position 7 proposée, arc de 8 niveaux esquissé), `PLAN-FRUITS.md`
  (la grande mesure du 17/08 — 29 niveaux à fruits cadeaux —, le menu 🅐-🅗 des
  difficultés variées, ~20 retouches en 3 PR, en dernier). Contenu marqué
  proposé/décidé ligne par ligne ; fusionner ne vaut pas validation (leçon de
  #390). Aucun code touché. **Contre-mesure de la session Code sur les chiffres du
  paquet (#425) : tout est exact à l'unité — 14 cours tous dans les mondes 1-4,
  24 niveaux à CALC d'addition, 10 niveaux à loupe (`x2`/`x3`) tous dans des mondes
  sans cours, 73/145/67/19 — SAUF deux points, corrigés par #427 :** le « 36 niveaux
  ont du surplus » de PLAN-FRUITS §6 n'était reproductible à aucune date (40
  aujourd'hui, 41 au 17/08, définition « plus de pièces en boîte que la solution de
  référence n'en pose »), et la forme 🅗 renvoyait à l'« idée 26 » (sources en bord de cadre) alors
  qu'aucune des 33 idées ne porte la passe ni la porte — ce sont des mécaniques
  propres à Solèy. **Rappel de méthode : un chiffre reçu se remesure AVANT d'être
  gravé ; celui-là est passé parce que la PR était de la doc pure et que la règle du
  lot interdisait d'y toucher — d'où cette PR de suite, jamais une retouche muette.**
- **17/12/2026 — relance du projet (audit à froid, nouveau modèle).** #1486 plein écran
  = toute la page (le cours restait invisible derrière) et pièces de la boîte à taille
  calculée ; #1487 lot correctifs (victoire enregistrée dès qu'elle est constatée, ✕ de
  plein écran hors du jeu, affichage téléphone) ; lot lisibilité (plaque-fraction,
  fruits) ; niveaux défis (§6). Direction artistique choisie par Gwenael : SVG illustré
  et animé, pas de 3D.
- 2026-12-17 (session Code, lot « atelier élève », étape 1 sans serveur) : page
  cachée `soley-atelier-eleve.html` + `atelier-eleve.js`, `partage-niveau.js`,
  `solveur.js`, `solveur-worker.js`, `qr.js` — tous NOUVEAUX ; seul fichier existant
  touché : `scripts/verifier-navigateur.mjs` (une recette inscrite). Preuves :
  `tests/soley-atelier-eleve.test.mjs` (le solveur rend E, G, R de l'étalon à
  l'identique sur Premier rayon, Les quatre quarts, Zigzag dans le corail, La part
  perdue → Facile, Facile, Moyen, Dur), `test_atelier_eleve.py` 14/14, batteries du
  jeu et de l'atelier TOUT VERT. QR vérifié hors dépôt par le lecteur d'OpenCV : 100 liens
  tirés au hasard (versions 4 à 25, correction L et M), 97 relus ; les 3 rebelles
  sont tous en version 21 (la plupart des liens de cette taille passent). Un lien
  d'élève ordinaire (~320 car.) tient en version 11-13 : 21 liens de 314 à 394
  car. tous relus (à une échelle sur quatre près : lecteur capricieux, pas QR faux). Reste pour l'étape serveur :
  stockage et liste des niveaux de la classe, modération par le professeur,
  recalcul serveur de la difficulté (aujourd'hui le cran du lien est celui calculé
  chez l'auteur), signalement, lien court.
- 2026-12-17 : lot « lisibilité » (branche `soley-lisibilite`, render.js + soley.css,
  ni ui.js ni engine.js ni levels.js, aucune clé de sauvegarde) — voir §6. Mesures
  (police d'une maison, en px d'écran) : 5,9 → 11,8 à 31 px de case, 7,1 → 14,2 à
  37 px, 9,8 → 19,6 en paysage. `tests/soley-public.test.mjs` suit la nouvelle
  géométrie (barre à y = 63, chiffres à 38) et garde l'absence de filtre sur les
  rayons. Batteries test_soley.py (58 contrôles) et test_atelier.py tout vert ;
  captures avant/après (390×844 et 844×390) dans `soley-audit/lot-lisibilite/`.
- 2026-12-17 : lot « décors par monde et mouvement » (branche `soley-decors`, empilée
  sur `soley-lisibilite`) — voir §6. render.js, soley.css, ui.js (bouton, garde pour
  l'atelier), soley.html (un bouton), atelier.js (fond + voisins des murs + noms),
  test_soley.py (T17, 5 contrôles). Perf (Playwright, CPU ×4 via CDP, 390×844) : 60 i/s,
  p95 16,7 ms sur « La galerie scellée », « La fourche », « Les verrous du cirque »,
  « Le labyrinthe des remparts » ; fil principal 33-44 % avec ambiance contre 29-39 %
  sans. node 18/18, tests-cibles 253/253, test_soley.py 63 contrôles et test_atelier.py
  tout vert ; captures dans `soley-audit/lot-decors/`.
- 2026-12-17 : lot « carte des mondes » (branche `soley-carte`, empilée sur
  `soley-decors`) — voir §6. ui.js (`renderHome`, `decorMontee`, `cadrerCarte`,
  `entreeMonde`, icônes `ICONES_MONDES`) et soley.css (accueil) ; ni levels.js ni
  engine.js ni render.js, aucune clé de sauvegarde, `window.SOLEY` inchangé. node
  25/25 (soley-public + pieds-applis), tests-cibles 253/253, test_soley.py et
  test_atelier.py tout vert **sans adapter un seul test** ; captures (neuve,
  mi-parcours, `?classe` × 320×640, 390×844, 844×390, 1366×768, focus clavier,
  transition) dans `soley-audit/lot-carte/`.
- 2026-12-17 (soir) : lot « carte péi » (PR #1504, branche `soley-carte-pei`) — voir §6.
  ui.js (décor `decorMontee` réécrit par zones, icônes pitons/tunnels/mafate,
  `eveillerZones`), soley.css (animations de la carte, zones, `.aile`), soley.html
  (pied : petit logo maths&go). Un test adapté : l'empreinte de l'icône des tunnels
  (soley-public), puisque Gwenael a demandé une grotte naturelle. tests-cibles 240/240,
  node 25/25, test_soley.py tout vert ; captures avant/après dans
  `soley-audit/retouches/carte-pei/`.
- **18/12/2026 — décors de la carte, retours de Gwenael en jouant.** Cascade : elle tombe
  maintenant dans une niche de BASALTE NOIR en orgues (comme la cascade Niagara de
  Sainte-Suzanne), la verdure reste au bord. Coulée de la Fournaise refaite (fini la boucle en
  lasso) : chenal qui s'élargit puis éventail festonné, de plus en plus couvert de croûte noire.
  Plus AUCUNE croix sur la carte, même dans le ciel : la Croix du Sud devient le Triangle
  austral (Atria, β, γ). Les pailles-en-queue (pitons et lagon) battent des ailes : trois coups
  puis plané (`mt-bat`, cycle ≥ 3 s, transform seulement). Marché forain façon Saint-Pierre,
  d'après les photos : barnums et parasols multicolores, sacs en vacoa, cocotiers, plage de
  galets noirs et la mer ; dessinés une fois et reposés par `<use>` (le décor ne gagne que
  ~15 Ko). Captures dans `soley-audit/retouches/carte-decors/`.
- **18/12/2026 — passe de finesse de la carte, lot 1** (relevé monde par monde avec
  Gwenael : rien de trompeur sur La Réunion). Volcan : bouclier large, cratère Dolomieu calme
  au sommet, l'éruption s'ouvre sur le FLANC (fissure, « rideau de feu », gaz blanc), comme à la
  Fournaise. Mafate : remparts en hautes murailles à crête plate (fini les pointes « Alpes »).
  Pitons : La Chapelle (gorge du Bras Rouge) au-dessus de la rivière ; les filets d'eau clairs
  et verticaux de la paroi, qui faisaient « pluie » devant les pitons, ne sont plus dessinés.
- **18/12/2026 — suivi, étape 3 : Solèy ouvert sur le serveur** (voir §7 « Étape 3 ») :
  catalogue, copie du moteur, tuile, onglet de Ma classe, page Infos, et le réglage
  d'ouverture par classe (toujours / après une séance de Défi calcul / à la main), appliqué
  par le serveur. Dépôt FTP de 10 fichiers, aucune migration.
- **23/12/2026 — corriger ce qui était faux** (audit du 23/12). « Le grand marché » : le
  soleil vaut 2, les étiquettes en % se prennent de ce tout (50 % = 1, 25 % = 1/2 ; 0,25 et
  1/4 comptent en rayons), plateau inchangé, cours neuf `pourcentage-tout`. 3e soleil au vrai
  minimum : « Le tour du lagon » 6 → 5, « Le col des comparaisons » 7 → 6, « Égal ou pas ? »
  6 → 4, « Bouquet de neuvièmes » 7 → 5. « Défi du volcan » : la loupe ×3 sort de la boîte
  (1/4 × 3 = 3/4 évitait l'addition annoncée), minimum 9 → 7. Dépôt FTP : `prof/soley-parcours.js`
  et `VERSION`, avec le prochain lot de Défi calcul.
- **23/12/2026 — une passe a un sens** (Gwenael : « Tu traverses les rochers, toi ? »). Le
  moteur laissait passer un rayon vertical entre… les deux roches dessinées en haut et en bas.
  Désormais une passe ne se traverse que dans son sens ; de travers, le rayon s'arrête sur la
  roche. `sens:'v'` = traversée de haut en bas, roches à gauche et à droite, fraction empilée.
  Dans les 12 niveaux à passes, aucune solution ne traversait les roches : plateaux, solutions
  et minimums inchangés (« Le sommet » : vérifié sur sa seule solution de référence). Les deux
  ateliers proposent le sens ; un lien d'élève d'avant le changement est redressé à la lecture
  (`redresserPasses`) si sa solution en a besoin.
- **23/12/2026 — la case sombre, la case claire** (Gwenael : « on voit pas très bien quand
  c'est rouge et quand c'est vert », dans tous les mondes, sans trop accentuer). L'anneau vert
  passait derrière la maison, le cadre rouge se confondait avec le toit du marché. Ses choix,
  après deux essais : la case est un peu SOMBRE tant qu'elle n'a pas son rayon et S'ÉCLAIRCIT
  quand elle l'a, « et c'est tout ». Mauvais rayon : cercle ROUGE derrière, qui reste, et la
  maison fait non une fois. Bon rayon : cercle VERT qui s'efface en 2,2 s. **Refusés** : halo de
  lumière, pastilles ✓ ✕ (« pas joli »), case trop assombrie. À la cérémonie : aucun cercle,
  tout est sombre puis chaque case s'éclaircit à l'arrivée de son rayon. « Animations : non » :
  rien ne bouge. `eteindre`, `signesCases` (render.js) ; les ateliers en héritent en mode jeu.
  **24/12/2026** (Gwenael : « laisse peut-être le truc vert clignoter autour de la maison, en
  plus, parce que c'est peut-être pas assez visible ») : le cercle vert ne s'efface plus, il
  clignote doucement (1,6 s) tant que la case est servie, toutes les cases ensemble ; un peu
  plus franc, comme le rouge. « Animations : non » : il reste, fixe. Toujours rien à la cérémonie.
- **23/12/2026 — deux grimpeurs au rempart de Mafate** (clin d'œil demandé par Gwenael). Une
  fois, ils arrivent des tunnels de lave et entrent dans la case de gauche ; puis en boucle
  (48 s) ils en sortent, marchent jusqu'au pied de la falaise, la montent en relais (l'un
  grimpe, la corde se tend, l'autre le rejoint puis passe devant), sautent de joie et
  disparaissent. Les images clés sont CALCULÉES ensemble (mêmes instants pour les deux
  grimpeurs et la corde) : ne pas en retoucher une seule. Retours de Gwenael : ils
  entrent par une VRAIE porte (qui s'ouvre, et ils rapetissent sur le seuil), sinon « ils
  traversent la maison » ; celui qui attend ASSURE, assis dans son baudrier, longé au relais,
  les mains sur la corde, jamais sur la falaise ; en haut, bras baissés d'abord, puis la joie. La corde est un arc de hauteur 1
  étiré par `skewX` + `scale` : jamais moins de 0,6 de mou, sinon Chrome la dessine trop
  longue. Animations coupées : ils restent encordés dans la paroi. L'hélicoptère passe 20
  unités plus bas (il rasait l'étiquette de Mafate). Les cases de Mafate restent en tôle, mais
  chacune a sa porte ; les spéléos des tunnels sont redessinés au niveau des grimpeurs.
- **23/12/2026 — refonte des pitons** (Gwenael, en jouant : « les ≤ donnent la réponse », « il
  faut plusieurs choix au même endroit »). 1 à 4 inchangés. Neufs : « Quarts ou sixièmes ? »
  (2/4 et 3/6, une seule coupe suffit) et « Huitièmes ou douzièmes ? » (2/8 et 3/12, tourner avant
  de couper), insérés après le 2. Refaits sous le même nom : « Le col des comparaisons » (couper
  avant ou après la passe), « La crête des passes » (la passe devant la case est un piège),
  « Égal ou pas ? » (sans passe). Défis : « Le piton des Neiges » (3/5 et 2/9), « Tout en douzièmes »
  (un soleil, trois parts). RÈGLE : une passe pose une question ; si le niveau serait plus dur sans elle, on
  l'enlève. Partout, l'ananas coûte 1 à 3 pièces de plus que la victoire et n'est sur aucune solution
  la plus courte. Seuil pour ouvrir la forêt : 5 → 6 (9 niveaux hors défis), atteignable avec les
  1 à 6. 77 niveaux, 145 fruits.
- **23/12/2026 — l'étiquette « Défi » au lagon et à la canne** (Gwenael : « mets les défis
  partout »). Cinq niveaux la portent (`MARQUES_DEFI`, ui.js) : « Le tiers de la moitié », « La
  croisée des rayons », « Le tour du champ », « La chambre close », « Les deux chemins du
  sixième ». Rien d'autre ne change : ordre, indices et seuils d'ouverture sont les mêmes.
- **23/12/2026 — la pastille du haut suit de nouveau sur téléphone** (Gwenael, après l'avoir
  essayée posée : « elle était bien là-haut »). Collante partout, posée sous le titre en haut de
  page ; à 620 px et moins elle tient sur une ligne : les dessins remplacent « petits soleils » et
  « fruits péi » (et « niveaux » sous 380 px), mots gardés pour les lecteurs d'écran.
- **23/12/2026 — plus de brume sur les mondes fermés** (Gwenael : « même le ciel est gris »). Le
  voile gris du haut de la carte est retiré ; médaillon gris, cadenas et condition disent seuls qu'un
  monde est fermé. Le parapente passe plus bas, au-dessus du volcan (zone `volcan`).
- **23/12/2026 — détails de la carte** (retours de Gwenael). Proportions : tortue ×0,46 et plus
  loin de la barque, camion de cannes ×1,6, rangée de cannes de devant moins haute. Un pêcheur
  dans chaque barque. Les baleines rentrent leur queue plus longtemps et ressortent à quatre
  endroits (`ailleurs`, `mt-ailleurs` : le saut se fait sous l'eau). Tunnels : un groupe de
  touristes casqués passe en haut, puis dans deux galeries (80 s). Marché : clients, promeneurs,
  deux musiciens (roulèr et kayamb). Un groupe de marcheurs = `marcheurs` : un trajet et deux
  dessins de jambes. Village de Cilaos : cases créoles (toit à quatre pans, lambrequins,
  volets), de part et d'autre d'une rue, plus petites au fond. Route en perspective : `LACETS`
  (ui.js) est son axe, `mt-lacets` (soley.css) est CALCULÉ sur le même axe, le car rapetisse en
  montant. Champs de lentilles (`lentilles`), aucune case dedans. La lumière des spéléos et des
  touristes part de leur lampe (`faisceau`).
- 23/12/2026 (carte, décors vivants) : Gwenael veut que tout ne bouge pas en même temps, avec de vrais
  moments de calme, et que les gens du marché restent toujours là. Les ambiances (mer, lave, étals, pêcheur,
  tortue) restent permanentes ; les autres animations sont des SCÈNES tirées au sort (`evt` dans `decorMontee`,
  moteur `HASARD`, ui.js ; classes `.evt/.joue/.cache/.large`, soley.css) : une seule à la fois sur tout
  l'écran, puis 15 à 50 s de calme, repos plus long pour les grimpeurs. Scènes nouvelles : bouffée de lave, envol d'oiseaux en forêt, fenêtres de Cilaos, endormi qui change de
  couleur, poisson du pêcheur. Le parapente finit derrière le volcan. Au repos, une scène ne coûte aucun
  calque (téléphone : Mafate 90 → 47, marché 123 → 79). Une nouvelle scène = un `evt(nom, durée, dessin)`,
  dessin invisible (opacité 0) hors animation, retards d'animation à 0.
- 23/12/2026 (le monde sous-marin des élèves) : idée de Gwenael. Plus rien d'étalé sous le lagon : UN médaillon
  sous-marin en bas de la carte, et un petit sous-marin à droite dans la bulle du haut (`#hometotsub`), qui y mène de
  partout. TOUJOURS ouvert, même sans niveau, sans code ou serveur muet : « Crée ton niveau » n'est plus que là.
  Le médaillon est AU BOUT DU CHEMIN, son nom dessous. Page `#eaux` (sous-marin.js) : les niveaux en bulles, deux
  onglets (« Mes niveaux », dix places, seulement sous un code), plus d'étiquette de difficulté. Les niveaux se
  BALAYENT « comme sur un iPhone » : 6 par écran (12 sur ordinateur), petits points, bout des voisins qui dépasse,
  flèches ; à essayer d'abord, réussis cochés. « Revenir à la surface » rend la carte là où on l'avait laissée.
  L'auteur lit combien d'élèves ont essayé et réussi son niveau, sans nom. Plus tard : groupes à renommer.
  L'île (`RELIEF`) est tracée par un programme depuis les altitudes satellite, vue du sud ; sous la mer, la pente suit
  deux études (en tête du fichier), hauteurs étirées. NE RIEN REDESSINER AU JUGÉ. Sur téléphone le volcan reste un
  CÔNE entier (jamais une colonne étirée). Animaux au premier plan, donc pas à l'échelle. Aucun édifice religieux.
  Le décor se recalcule à la hauteur de la page ; tous ses mouvements portent `.anim`.
- 23/12/2026 (carte, les petits films) : idées de Gwenael. CIEL : vraie Voie lactée et 1 300 vraies étoiles
  autour du pôle Sud (`ciel-austral.js`, FABRIQUÉ par generer-ciel.py depuis d3-celestial, licence BSD-3 ;
  `voute` dans ui.js), un tour en 10 minutes, bords arrondis pour rester un dessin ; pas de Croix du Sud
  (son choix). MAFATE : cases en tôle (`caseTole`), jardins. CANNE : film de la coupe (scènes `coupe-a/b`,
  100 s : on coupe, on charge le cachalot, il part, ça repousse) ; la frange du carreau filmé est `inverse`
  (cachée pendant la scène). LAGON : file de barques (80 s, le pêcheur remonte un poisson), plage habitée,
  filaos à la lisière. MARCHÉ : boucle de 120 s (glacier, maloya, kitesurf, crêpes), vendeurs. FORÊT :
  tamarins des Hauts, fanjans, papangue mâle, tec-tec, oiseau la vierge, oiseaux blancs. VOLCAN :
  randonneurs vers le Formica Leo, Pas de Bellecombe animé. SOLEILS : ULM au lieu du paille-en-queue.
  Les mouvements longs sont FABRIQUÉS par generer-films.py (bloc « films » de soley.css). Les deux scripts
  sont dans les fichiers du projet, soley-audit/retouches/decors-vivants/.
  Retouche avant mise en ligne (Gwenael, 23/12) : la bande de la Voie lactée d'après les contours relevés a été retirée
  (« une espèce de tache grise, c'est pas joli ») et redessinée : lueurs violettes et roses sur le vrai équateur
  galactique, poussière d'étoiles décorative (version A, choisie en image ; generer-voie-lactee.js). Au Pas de Bellecombe, une barrière en bois DEVANT les visiteurs.
- **23/12/2026 — refonte de la forêt** (tri de Gwenael). Inchangés : « Recoller les morceaux »,
  « Deux tiers », « Trois quarts », « Le tamis » ; « La clairière », facile, remonte au 3ᵉ rang. Refaits
  sous le même nom : « La passe étroite » (trois passes, dont une à 1/4 qui tente ; recoller deux fois
  pour le goyavier), « Les huitièmes » (3/8 = 1/4 + 1/8, rien ne se perd), « Le champ de fougères » (deux
  tiers faciles, mais le goyavier veut un rayon de 2/3). Trois défis : « La forêt de Bélouve » (les demis ne
  passent pas à 2/5 : 1/3 + 1/6, deux fois), « Cinq sixièmes » et « Les douzièmes » (le quart ne passe pas à
  1/5, la lentille est enfin obligatoire). Aucun niveau ordinaire ne demande une somme de dénominateurs
  non multiples. 78 niveaux, 139 fruits. MESURE NEUVE : `court` dans `minimum-pieces.json`, le nombre
  de montages à essayer pour une victoire la plus courte, sans les fruits. Elle suit les verdicts de Gwenael
  mieux que R (« La croisée des rayons » 29 064, « La clairière » 1 761, « Trois quarts » 973).
- **23/12/2026, refonte du VOLCAN (7 → 10 niveaux)** : 1 à 4 inchangés. « Le grand labyrinthe » refait autour de
  l'idée du monde, multiplier avant ou après avoir coupé (cours `avant-apres`). « L'éruption » : même plateau, fruits
  déplacés. « Défi du volcan » devient « La Plaine des Sables » (même plateau, `vo07`). Trois défis : « Le Piton de la
  Fournaise » (×3 avant tout), « Le labyrinthe de lave » (faire grandir une seule part puis additionner), « Le cœur du
  volcan » (additionner avant de multiplier).
- **23/12/2026, refonte des SOLEILS (8 → 11 niveaux, monde de 5e)** : 1 à 5 inchangés. « Le demi et le tiers » (neuf)
  porte le cours `demi-et-tiers` : première somme dont aucun dénominateur n'est multiple de l'autre. « Quatre tiers »,
  « Les soleils jumeaux » et « La passe des soleils » gardent leur calcul sur des plateaux neufs. Défis : « L'éclipse »
  (7/6 = 1/2 + 2/3) et « Le rayon vert » (3/4 ne passe pas à 2/3 ; 3/4 ÷ 3 = 1/4 ; 11/12).
- **23/12/2026, refonte du MARCHÉ (6 → 10 niveaux)** : un même nombre s'écrit avec une fraction, une virgule ou un
  pourcentage, et les trois se mélangent. Les six noms d'origine restent (« Écritures décimales » garde son plateau).
  Neufs : « La balance » (passes à 0,3 : 0,25 passe, 1/3 non), « Le marché rusé » (plateau validé par Gwenael) et les
  défis « Le marché de nuit » (0,625 et 37,5 %) et « Le compte juste » (1,5 = 1,25 + 0,25). Une passe peut porter
  `disp`, comme une case : `gates:[{x,y,max:[3,10],disp:"0,3"}]`.
- **23/12/2026, refonte des TUNNELS (8 → 10 niveaux) et de MAFATE (7 → 8 défis)** : plateaux du fil « concepteur »,
  relus par le fil d'audit. Les tunnels révisent un monde par niveau (lagon, canne, pitons, forêt, volcan, soleils,
  marché, puis un mélange) : faciles à finir, et le fruit demande un AUTRE calcul. Deux défis : « Le prisme pris dans
  la lave » (pièce scellée) et « Il manque un prisme » (3/4 ÷ 3 = 1/4). Mafate : « Le rempart carré » (9 rangées, un
  carré dans un carré), « Les seizièmes », et pour finir « Le tour du cirque » (7/12 et 5/12, deux ananas). Les quinze
  anciens niveaux sont retirés ; leurs identifiants tu01-tu08 et mf01-mf07 restent dans la carte, jamais redonnés.
  Une passe verticale affiche aussi son `disp`. RÈGLE : une passe doit mener quelque part. Contrôle : la changer en
  roche doit supprimer des victoires, l'ouvrir en grand doit en ajouter.
- **23/12/2026, corrections du bilan et de la relecture GPT (accord de Gwenael)** : « Les soleils jumeaux » et « La passe
  des soleils » deviennent des défis (7 ordinaires et 4 défis : 5 victoires ouvrent le marché). « Comparer deux parts »
  gagne une deuxième image, 2/5 < 2/4 : pour comparer, écrire le MÊME NOMBRE EN HAUT (vaut aussi pour 3/5 et 2/9).
  Les millièmes entrent dans le cours des décimales. Les indices des pitons mettent sur la voie sans donner la réponse.
  NE PAS refaire : « Le tamis » reste ordinaire, les portes gauche et bas du « Rempart carré » restent (fausses pistes),
  le cours `avant-apres` garde son exemple ×3 (×2 donnerait la solution du niveau).
- **23/12/2026, 22 h, l'ouverture et la bulle du haut** (Gwenael : « ça commence par sous l'eau, ça remonte, écran bizarre » ;
  « le sous-marin est passé en dessous des soleils »). `#ouverture` (le soleil, « Chargement… ») couvre la page dès le premier
  affichage et ne se lève qu'une fois la carte dessinée et placée (`leverOuverture`) ; les cartes du suivi passent au-dessus.
  Sous un code, la carte n'est plus dessinée qu'UNE fois, quand l'élève est connu (`carteDue`, `surLibre` de suivi.js), son
  paysage se prépare pendant que le serveur répond, et la connexion au serveur s'ouvre dès le <head> (entree.js, jamais pour le
  visiteur). Petit téléphone simulé : 3,4 s → 2,2 s. Pastille sous un code : une grille, compteurs et sous-marin sur UNE ligne
  dès 320 px, un prénom long se coupe. Sous l'eau : plus de chiffres d'altitude, l'île et la mer ne sont pas à la même échelle.
  Au fond, trois étages qui ne se recouvrent jamais : sous-marin, baudroie qui traverse, coffre de La Buse.
- 23/12/2026 (le sous-marin du haut déconnectait) : Gwenael visait le petit sous-marin et c'est « Se déconnecter » qui
  partait. Sa zone de toucher invisible monte de 22 px au-dessus du mot : sur téléphone, elle couvrait 44 à 70 % du sous-marin.
  `#hometotsub` est maintenant un bouton rond de 50 px (46 sous 380 px) HORS de la pastille, à droite, comme la flèche
  à gauche. Règle : aucun bouton dans la pastille au-dessus de « Se déconnecter ».
- 23/12/2026 (la flèche sans code) : Gwenael la veut aussi pour le visiteur. `#retour-site`, même place et même dessin que
  `#lien-retour`, mène aux « Jeux de stratégie » du site ; cachée sous un code (l'élève n'a aucun lien vers le site).
  Sans code, la pastille a deux étages (mots en haut, nombres dessous, même couleur crème).
  Avec ou sans code, flèche, pastille et sous-marin ont la même hauteur (`--h` : 50 px, 46 sous 380 px).
- **24/12/2026, retouches de la carte et du monde sous-marin** (Gwenael). Mondes fermés : l'étiquette ne montre que le NOM, la
  condition s'ouvre quand on touche le monde (`.montre`, une seule à la fois ; toucher de nouveau ou ailleurs la referme),
  « ça cache tout le décor ». Leur décor est GRIS (`GRIS` dans ui.js : les couleurs sont réécrites une fois, pas de filtre ni de
  voile, donc rien à recalculer pendant le défilement) et reprend ses couleurs quand le monde s'ouvre. Le ciel et les nuages
  gardent toujours les leurs : poser `data-ciel` sur tout ciel nouveau. Sous l'eau : tortue à quatre nageoires ; baleine et
  tortue se relaient (`relais`), jamais ensemble à l'écran ; coulée en bandes claires qui descendent sur place ; retour à la
  surface (rond) et onglets sur une seule ligne tout en haut. Forêt : pique-nique dans la clairière à droite du chemin, gecko
  deux fois plus petit que l'oiseau. Objets cachés : le chat était derrière le chemin et la bouteille sous l'étiquette du lagon ;
  les huit de la carte et le coffre sont vérifiés de 320 à 1920 px (ni chemin, ni étiquette, ni médaillon).
- 24/12/2026 : anneau des médaillons = doré pour les niveaux réussis, gris clair pour le reste (choix de Gwenael entre
  trois images ; « une part par niveau » non retenu). Le petit soleil de la carte a ses rayons tout autour.
- **24/12/2026, deuxième tour de retouches de la carte** (Gwenael). Classe `dehors` : ce qui n'est pas là tant que le monde est
  fermé (grimpeurs, spéléologues, marcheurs du volcan) ; `chez-soi` : l'inverse (les deux grimpeurs à leur fenêtre). Le facteur
  reste dehors, à sa demande. Marla : l'herbe monte derrière les cases du fond. Belvédère : personne ne dépasse la barrière.
  Volcan : plus de fissures orange, l'astronaute minuscule sur l'arête droite. Lagon : chaque nageur a sa serviette (`mt-bain`,
  100 s : nage, sort, s'allonge, repart) ; bouteille minuscule coincée dans le corail. Marché : une petite peinture sur le mur
  du front de mer (`fresque`), visible en zoomant ; aucune mention dans « D'où vient Solèy ? », à sa demande. Les gens du marché et les
  marcheurs de toute la carte ont des bras et des cheveux (`bras`, `cheveux`) ; personne au fond n'est coupé par un toit, et le ciel
  d'aube commence sous les pieds du premier plan.
- **23/12/2026, 21 h 30, objets cachés et jambes** (relecture de Gwenael). Pitons : le solitaire est retiré, à la place un
  grimpeur chauve et barbu, minuscule (il faut zoomer). Forêt : gecko redessiné de profil, sans être plus gros ; un
  pique-nique créole (kiosque à six pans, foyer de lave, deux marmites). Volcan : la marmite laisse la place à un petit
  astronaute. JAMBES : plus aucun dessin qui s'allume et s'éteint ; `jambes()` balance deux jambes depuis la hanche
  (`mt-pas`), et elles se posent quand le trajet s'arrête (bloc CSS « haltes », réécrit par haltes.py à partir des trajets).
- **23/12/2026, 21 h, les tunnels de lave refaits d'après les vrais** (Gwenael : « des chemins réalistes, je suis pas sûr
  que ça descende comme ça à pic », « pas autant de personnes en même temps »). Coulée de 2004 : plus de 2 km pour ~300 m
  de dénivelé, donc des galeries longues, en pente douce vers la mer, sur deux niveaux, reliées par de courts ressauts ;
  salles et passages bas, plancher de lave cordée, parois brique, gouttes figées. UN SEUL groupe de deux sous terre à la
  fois (120 s). Les points des galeries (`G` dans `dessinTunnels`) et les pas des visiteurs (`BAS`, `HAU` de
  generer-scenes.py) vont ensemble : changer l'un oblige à changer l'autre.
- **23/12/2026 au soir, le monde sous-marin bouge** (Gwenael : « trop d'immobilité », mais ça reste calme). Baleine,
  tortue, bancs, requin-marteau et baudroie traversent l'écran et font demi-tour hors champ (`traverse`), nageoires et
  queues battent (`bat`) ; méduses, pieuvre, chapelets de bulles. Le SOUS-MARIN RESTE FIXE, il flotte seulement. Il ne
  plonge qu'en venant de la carte : au retour de l'atelier (flèche ou « Précédent »), il est déjà en bas. « Revenir à la
  surface » est centré en haut.
  Lampes : en surface l'ancienne, douce (`faisceauDoux`) ; dans les tunnels la nouvelle, qui éclaire (`faisceau`).
- **23/12/2026 au soir, objets cachés complétés.** Le facteur de Mafate est passé entre les deux premiers îlets, sur un
  sentier : à droite de Marla, il sortait de l'écran d'un téléphone. Le monde sous-marin a le sien : le trésor de La Buse,
  pirate pendu à Saint-Paul en 1730, avec son message secret, posé au fond à gauche.
  Gecko vert des Hauts redessiné vu de dessus (taches rouges, queue bleutée), chauve-souris enroulée dans ses ailes,
  solitaire debout sur ses pattes ; le nuage tortue passe de temps en temps devant le soleil (scène `nuage-tortue`).
- **23/12/2026 au soir, la carte « petite pépite de La Réunion »** (longue relecture de Gwenael). Volcan : cycle de
  4 minutes. La coulée avance par LOBES (`LOBES` dans ui.js) : elle descend vite la pente, ralentit sur le plat, chaque
  lobe gonfle, se couvre d'une peau noire fendue, puis refroidit (Gwenael : « ça va doucement, une coulée »). Randonneurs
  jusqu'au bord du cratère. Forêt : papangue refait (vol en V, il rase la canopée), tec-tec qui change de branche,
  eau de la cascade qui descend vraiment. Mafate : crêtes, plateaux au bord du vide, UN rôle par îlet (Marla et ses
  bœufs, école, gîte, cultures, îlet perché, hélisurface). Tunnels : groupes en route en permanence dans les deux
  sens ; en haut, toujours de GAUCHE À DROITE, lampes douces sans halo. Marché : taille selon la profondeur
  (`prof(y)`), foule au fond, saut du kitesurf AU-DESSUS du panneau. Pitons : le VRAI relief de Cilaos vu du
  village (`CIRQUE`, calculé sur les altitudes ; plus de grand piton isolé, ce n'était pas La Réunion), La Chapelle dans
  son éperon, champs de lentilles à trois saisons. Plage : serviettes, nageurs, paddle. Scènes drôles rares (`HASARD`, une à
  la fois). UN objet caché par monde (commentaires « à trouver » dans ui.js) ; l'endormi ne bouge pas de sa canne.
  Le ciel n'est pas touché. Avant d'ajouter un détail péi : vérifier une source.
- **24/12 — le livre des cours, le même dans tous les mondes.** Gwenael croyait les cours disparus de la canne et des
  pitons : ils marchaient, mais rien ne les annonçait avant la réussite hors du lagon et de la forêt (badge
  « découverte », réservé à `dec`). Désormais tout niveau à cours (`dec`, `cours`, `intro`, `coursFruits`,
  `coursSiAbsent`) montre un livre dès le départ (`coursIco`) : vide = à découvrir, plein = à relire (il se touche).
  Livre vide : le toucher ouvre le niveau. Badge découverte et logo rond retirés ; légende complétée.
- **24/12 : le plateau tremblait à l'ouverture des niveaux.** Vidéo de Gwenael (iPhone) : la secousse de refus
  (`refuser`, classe `shake` sur `#boardbox`) n'était jamais retirée ; une animation CSS se REJOUE quand son élément
  repasse de `display:none` à visible, donc à chaque niveau ouvert après une pose refusée. La classe part maintenant à
  `animationend` et dans `openLevel`. RÈGLE : une classe qui lance une animation d'un coup se retire quand elle finit.
- **24/12 : le prénom de l'élève, jamais coupé** (Gwenael : « c'est coupé et tout… comme ça, il sert à rien »). Écran de
  jeu : `.suivi-pastille` est un bouton transparent posé sur le titre (`.suivi-titre` enveloppe `#pname`), avec un point
  vert ; au toucher, `.suivi-bulle` dit prénom, classe et état. Panne : phrase courte orange à la place du sous-titre
  (`ALERTES`, suivi.js) ; ce qui ne tient pas disparaît en entier. Carte, sur téléphone : « ● Léa · 405 · Se déconnecter »,
  sans « Suivi », la classe entière ou absente (`ajusterClasse`). La coche des compteurs est DESSINÉE (`cocheIco`) : le
  caractère ✔ sort en emoji gris foncé sur iPhone. RÈGLE : pas de ✔ (U+2714) dans un texte affiché.
- **24/12 : la carte vue de près** (Gwenael : « un peu comme si on se rapprochait d'un vrai monde »). PAS DE VISAGES sur les
  personnages (refusés le 24/12 : « tous pareils »). Partout : tissus, savates, clous de la tôle, bois du kiosque, olivine des blocs,
  et des écritures qu'on découvre en zoomant (`panneau`, `ecrit`) : seulement des mots et des lieux qui existent à La Réunion.
  Une vache de Marla relève la tête (`mt-broute`), une personne ramasse les lentilles (`mt-ramasse`). La dame en rouge se promène
  et ne s'arrête JAMAIS devant la fresque : c'est une chose à trouver, rien ne doit la signaler. Marché : prix des étals (relevé DAAF du 19/12/2025), pierres du mur. RÈGLE : un détail fait pour le zoom porte la classe `dt` ;
  il n'est dessiné que de près (`vuDePres`, ui.js ; variable `--dt`, qui passe aussi dans les `<use>`). De loin, rien ne change
  et la carte reste fluide. Ne jamais ajouter de tirage au sort pour un détail : les places bougeraient. Erreurs corrigées :
  pointes du puits, arc-en-ciel, falaise, Trois Salazes, serviette dans l'eau (`eauY`), ombre des spéléologues.
- **24/12 : grand écran sans doubles, et Gwenael caché dans chaque monde.** RÈGLE : sur ordinateur, jamais deux choses
  remarquables pareilles (« il faut pas qu'il y ait des choses de Matrix où il y a deux trucs pareils »), ni deux scènes en même
  temps à gauche et à droite. Classes `grand-ecran` (caché sous 641 px) et `petit-ecran` (l'inverse) : le téléphone, jugé parfait,
  garde ses scènes. Marché : `choisir` donne à chaque étal les produits vendus le plus loin, `pres` le toit le plus loin de son
  semblable. Plage : `COINS`. Ciel : deux dessins. Téléphone (jugé parfait) : la voûte autour du pôle. Grand
  écran (« est-ce que les étoiles pouvaient pas être sur tout l'écran ? ») : la Voie lactée déroulée d'un bord à l'autre
  (`deroule`, ui.js ; `CIEL_AUSTRAL.large`), vraies étoiles, constellations qui la bordent, un tour en 25 minutes ; ni Croix, ni Cygne,
  ni Aigle (des croix). Il monte jusqu'en haut de la page, derrière le soleil et le titre (`HAUT`). Fluidité : jamais d'opacité
  animée en continu au-dessus d'un grand dessin qui bouge.
  La cascade est UNE seule longue chute. Gwenael est dans chaque monde (`data-lui`, `barbe`, `crane`) : tout petit, crâne rasé,
  barbe noire, sans visage ; jamais sous le sentier ni une étiquette. Deuxième passage dessin par dessin : coraux (l'ancien
  ressemblait à une main), écume calée sur le large, rive du bassin, pieds des arbres.
  RÈGLE : jamais de bras tendu en l'air chez un personnage arrêté (« on a l'impression qu'ils font tous des saluts nazis », au Pas
  de Bellecombe) : bras le long du corps, ou occupés. Sa barbe : mâchoire et menton, sous le nez. Escalade : sur la paroi il est
  de dos, casqué, sans barbe ; on ne le reconnaît que quand il marche en bas. ULM : il est dans la cabine, derrière la vitre.
  Champs de canne : l'allée d'origine est préférée, ne pas la refaire. Cascade : l'eau bascule en courbe (`mt-bascule`, `mt-file`).
- **25/12 : le premier geste évident.** Une nouvelle joueuse hésitait à toucher « Les niveaux des élèves », puis, dans le lagon,
  « savait pas sur quoi cliquer ». (1) Le monde sous-marin n'est plus toujours ouvert : il s'ouvre avec le monde 2
  (`eauxOuvertes`, ui.js) ; avant, médaillon gris à cadenas (la condition au toucher, `montrerCondition`), pas de
  `#hometotsub`, et l'or du sentier part du lagon. Le mode classe ouvre tout. (2) Dans la liste d'un monde, le premier niveau
  pas encore réussi est allumé (`.lvcard.ici`) ; tant qu'aucun niveau du jeu n'est réussi, la main du niveau 1 le montre
  (`.lvmain`). Pas de phrase ajoutée. (3) Pour enlever une pièce, elle la ramenait dans la boîte : ce geste marche
  (`surLaBoite`, ui.js ; la boîte s'allume), en plus du toucher. Lâchée ailleurs hors du plateau, la pièce rentre toujours chez
  elle. Aux niveaux 1 et 2 du lagon, la petite main montre ce geste après 4 s sans rien faire, sur une pièce MAL placée
  seulement, tant que l'élève n'a jamais enlevé de pièce (main-guide.js).
- **25/12 : plateaux moins répétitifs** (Gwenael : « les arbres, ils sont tous pareils »). Lagon, forêt et volcan ont plusieurs
  obstacles (coraux massifs et turquoise ; tamarins des Hauts et rochers moussus ; lave cordée et cônes), choisis par la case
  (`sorteObstacle`, render.js), sans animation de plus. Marché : fond violet du soir au lieu du marron, trop proche de la canne.
  Les autres mondes restent tels quels ; la taille du plateau et les niveaux ne changent pas.
- **25/12 : la valeur d'un soleil écrite une seule fois**, sur le rayon, comme pour 1 (Gwenael : « ce que j'aime pas, c'est la
  bille »). Le soleil garde sa taille et son sourire. Pièce collée au soleil : le nombre, réduit, tient entre les deux
  (`valeurCollee`, render.js). Essai refusé : le nombre dans le disque. La bille reste dans les ateliers.
- **25/12 : iPad et iPhone, une seule règle de tailles** (photos de Gwenael). Debout puis couché, l'iPad gardait la page
  agrandie de 4/3 : elle revient à sa taille à la rotation et à l'entrée d'un niveau (`pageATaille`, ui.js ; dans la fenêtre de
  Mon espace, `remettreATaille`, fenetre-applis.js). Le zoom à deux doigts n'est jamais bloqué (règle du site). Tablette debout :
  plateau sur toute la largeur, textes et pièces plus grands. Niveau chargé : l'écran se resserre (`serre`, posé par tailleBoite)
  au lieu de couper les pièces. Le plateau ne rétrécit nulle part. Contrôle : `node tests/soley-tailles-ecrans.cjs`
  (105 niveaux, 19 écrans ; restent quelques pixels à faire défiler sur les plus petits iPhone).
- **25/12 : la carte pleine de détails de La Réunion** (Gwenael : « des arbres différents, des parasols différents, un marché très réel »).
  Le flamboyant quitte la vieille usine ; la cheminée isolée, prise pour une deuxième usine, est partie. Arbres à silhouettes
  propres (`plante(id,x,y,e,m)`, symboles `mt-vacoa`, `mt-letchi`, `mt-goyavier`…), posés à la main, jamais au sort. Plage : pas
  d'arbre sur le sable, seulement en lisière (y ≈ 1806). Coraux SOUS l'eau (teinte du lagon, rides dessus) : c'était l'erreur de
  perspective avec les bateaux. Marché : enseigne unique par étal (`ENSEIGNES`, puis `FAMILLES`), cartons de prix, affiches,
  tenues. Mafate : passerelle, treilles, vergers, sentiers ; les cases n'ont pas bougé. Scènes ajoutées au tirage (`HASARD`) :
  `bouee`, `plongee` (au large, dessinée APRÈS l'océan), `raid`, `car`. Nuages qu'on devine (`nuage-baleine`, `nuage-margouillat`,
  `nuage-oiseau`) : flous, ni œil ni bouche ni contour. Refusés : formes trop nettes, grand panneau d'entrée au marché.
  À chercher : gecko de Manapany sur le vacoa, crabe, savate, souris derrière le chat, casque et nids de salanganes. RÈGLE :
  aucune scène de Gwenael n'est retirée sans son accord. Pas de test de l'appareil : « Animations : non » suffit.
- **25/12, essai de son père.** La petite main montre aussi le lagon sur la carte à la toute première visite (`mainDeLaCarte`,
  main-guide.js) et part dès que l'élève entre dans un monde. La consigne du niveau 1 dit le BUT (« Éclaire la maison… »),
  pas le geste : la main le montre déjà.
- **26/12 : une seule pièce à la fois** (bug trouvé par un élève sur Android). Une deuxième pièce prise avec un autre doigt
  laissait l'image de la première à l'écran, de niveau en niveau. Un second doigt ne prend plus rien (`dejaUnePiece`, ui.js),
  chaque geste suit SON doigt (`tirage.id`), et quitter le niveau lâche la pièce tenue (`show`). Contrôle : T15 « deux doigts ».
- **26/12 : les défis proposés à la fin d'un monde** (essai de la nièce de Gwenael : le lagon fini, seul « Monde suivant »
  s'affichait). Après le dernier niveau ordinaire, la fenêtre des soleils dit combien de défis restent et montre « Essayer les
  défis » en doré, « Monde suivant » à côté (`defisAProposer`, engine.js). Rien n'est imposé : les défis restent hors du seuil.
- (à compléter à chaque session)
