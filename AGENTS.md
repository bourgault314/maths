# Règles de travail du dépôt maths&go

Le dépôt GitHub est la source de vérité. Avant toute tâche concernant
Automatismes V2, lire dans cet ordre :

1. `docs/automatismes-v2/pilotage.md` ;
2. `docs/automatismes-v2/taxonomie-competences.json` ;
3. `docs/automatismes-v2/etat.md` ;
4. `docs/automatismes-v2/decisions.md` ;
5. `docs/automatismes-v2/gabarit-fiche-pedagogique.md` ;
6. `docs/automatismes-v2/inventaire-auto-studio.md` ;
7. la fiche du module concerné, lorsqu'elle existe.

## Règles générales

- Préserver les modifications existantes et travailler sur une branche courte.
- Annoncer l'objectif et le périmètre avant toute modification.
- Une seule tâche V2 est active à la fois ; ne pas ouvrir plusieurs chantiers
  indépendants en parallèle. Pour le contenu pédagogique, l'unité de chantier
  est le module visible. Il peut réunir plusieurs micro-notions proches
  lorsqu'elles forment une seule entrée cohérente pour l'élève.
- Ne jamais fusionner une pull request sans validation explicite de Gwenaël.
- JavaScript moderne, sans dépendance externe ni compilation.
- Toute logique testable doit fonctionner avec `node --test`, sans navigateur.
- Les recettes au navigateur (les `tests/*.cjs` sans « .test. » dans le nom, les
  batteries Python de `tests/soley/`) ne sont pas découvertes par `node --test`.
  Elles sont listées dans `scripts/verifier-navigateur.mjs`, que `npm run verifier`
  lance à la fin pour les applis touchées par la branche (comparée à `origin/main`).
  Une nouvelle recette s'y ajoute, sinon `tests/verifier-navigateur.test.mjs` rougit.
  Passage complet : `npm run verifier:navigateur -- --tout` (≈ 30 min). Playwright
  1.65.0, jsdom 26.1.0 et `@napi-rs/canvas` viennent du dossier `outils-tests` posé à
  côté du dépôt (ou, pour un worktree rangé ailleurs, de `~/Developer/MathsGo-Code/outils-tests`) ;
  s'ils manquent, la suite échoue au lieu de passer en silence. Pas en CI : les
  machines de GitHub n'ont ni navigateur ni les polices de Windows.
- Qui vérifie quoi (depuis le 15/11/2026 ; revu le 21/11/2026, lot « vérifications plus
  rapides »). Un lot préparé par Cowork arrive vérifié : `npm run verifier` complet (tests +
  recettes des applis touchées), sur le main dont le numéro est écrit dans le prompt. La CI
  de GitHub joue ensuite, sur la pull request, les validations rapides, les tests du serveur
  s'il est touché, et les fichiers de `node --test` qui concernent les fichiers changés
  (`scripts/tests-cibles.mjs` : un test tourne s'il nomme un fichier changé ou un fichier qui
  le charge ; tout tourne si la pull request touche l'outillage des tests) — mais PAS les
  recettes au navigateur. La batterie complète tourne UNE fois, sur main, après la fusion
  (seize machines en parallèle, voir `scripts/jouer-tests.mjs`) ; la publication attend qu'elle soit verte et ne rejoue
  rien. Si elle rougit, rien n'est publié : c'est un test que le ciblage n'avait pas choisi,
  à corriger comme un rouge de pull request. Claude Code ne refait donc que ce que personne
  d'autre ne fait :
  - les tests propres au lot : `node scripts/tests-cibles.mjs --lancer` (la copie de
    travail contre origin/main, la même règle que la CI), ou
    `node --test --test-reporter=tap <fichiers du lot>` quand le prompt les nomme ;
  - les recettes des applis touchées : `node scripts/verifier-navigateur.mjs` lancé seul
    (le même choix que `npm run verifier`, sans les ≈ 12 min de `node --test`) ;
  - les écrans demandés par le prompt, sur l'ordinateur de Gwenaël (polices Windows).
  `npm run verifier` complet chez Claude Code seulement si : le diff ne s'applique pas
  tel quel (`--3way` qui fusionne, `--exclude`, conflit), un fichier est retouché à la
  main, le lot touche `package.json` ou `scripts/verifier-navigateur.mjs`, ou la CI ne
  tourne pas. Dans sa réponse, Claude Code rappelle à Gwenaël d'attendre la coche verte de
  la pull request avant de fusionner ; le site est en ligne quand « Publication » est verte
  dans l'onglet Actions (≈ 5 min après la fusion).
  Plusieurs fenêtres de Claude Code tournent en parallèle sur le même ordinateur : une
  batterie complète prend tous les cœurs et ralentit toutes les autres, d'où cette règle.
- Les tests du serveur de suivi (« serveur (SQLite) » et « serveur (MySQL) ») ne
  tournent en CI que si la pull request touche `_serveur/`, les workflows, ou
  l'un des fichiers du dépôt que `_serveur/tests/lancer.php` compare octet pour
  octet — le moteur de Défi tables et les images servies. Ailleurs, les deux
  coches sont sautées, et la fusion reste possible. Le passage complet a lieu
  chaque dimanche à 18:00 UTC (22 h à La Réunion) et à la demande, par « Run
  workflow ». Un lot serveur se vérifie en local avec
  `SUIVI_TESTS_TEMPS=1 php _serveur/tests/lancer.php` : cette variable joue en
  plus les mesures de temps, que les pull requests ne jouent jamais.
- Vérifier les cas limites mathématiques et le déterminisme des générations.

## Navigation du site — règle commune

- Avant de modifier un menu, un niveau du catalogue ou un en-tête, lire le
  bandeau existant et ses styles dans `assets/css/catalogue-refonte.css`, ainsi
  que `renderBreadcrumb` dans `assets/js/catalogue-refonte.js`. Réutiliser ce
  fonctionnement, y compris pour les pages accessibles par un lien direct.
- À 680 px de largeur et moins : un seul retour visible, vers le parent
  immédiat dans le site. Les ancêtres sont masqués, sans seconde flèche ni
  seconde ligne. Exemple : jeu → Jeux courts → Jeux, recherches et explorations
  → Tous les domaines ; Pythagore ou Thalès → Triangles → Espace et géométrie.
- Au-dessus de 680 px : conserver le fil complet ; les liens sont côte à côte
  lorsque la largeur le permet. Le logo reste un lien vers l'accueil.
- Ne pas remplacer le retour au parent par un retour aveugle dans l'historique
  du navigateur : un lien direct doit lui aussi remonter au bon niveau.
- Après un changement de niveau, exécuter le contrôle du bandeau
  `node tests/catalogue-navigation-css-dom.cjs` (jsdom 26.1.0, comme les autres
  contrôles DOM du dépôt) et `node tests/jeux-courts-navigation-dom.cjs` pour les
  jeux. Le premier vérifie les liens visibles, les styles et les destinations
  à 320, 390, 680, 681, 1024 et 1440 px ; il ne mesure pas la mise en page.
- Compléter par un contrôle visuel téléphone/ordinateur lorsque le navigateur
  le permet ; signaler toute taille non observée, sans présenter un test DOM
  comme une vérification visuelle. Actualiser la version de la feuille commune
  dans les pages concernées pour que la correction soit chargée sans vider le cache.

### Exception voulue : le haut de page de Flash Anzan

`outils/calcul_mental/flash_anzan.html` n'a pas de barre du site au-dessus du
cadre, et c'est voulu (choix de Gwenaël, 22/10/2026 : « des boutons tout seuls
là-haut, on perd de la place »). Ne pas la « corriger » vers la règle commune :

- la flèche de retour vers Calcul mental et le bouton plein écran sont DANS le
  cadre blanc, aux places des boutons de la séance ; il n'y a pas de logo (plus
  de pied depuis le 24/10/2026, voir « Pas de pied de page dans les applis ») ;
- le titre « Soroban / Anzan » est centré dans le cadre ; quand le plein
  écran est caché (téléphone), une place vide de 44 px à droite équilibre la
  flèche ;
- `tests/flash-anzan.test.mjs` garde ces trois points. Étendre cette
  disposition aux autres applis est une idée de Gwenaël, pas une décision.
- Depuis le 30/10/2026 (planches validées, maquette « élève connecté » en
  bleu), ces boutons et le titre vivent dans un BANDEAU turquoise pâle
  (`#dff4f2`) en haut du cadre blanc : « Soroban / Anzan » et les onglets
  Flash / Colonne en intercalaires (trait orange `#f58220` sous l'actif, le
  seul orange de la page) sur les réglages, « Calcul 1 / 5 » en séance. Les
  ronds sont à la même place sur tous les écrans (même rangée, mêmes marges).
  Les boutons restent bleus. Défi tables recevra le même bandeau dans un lot à
  part.
- Avec un code (l'élève venu de Mon espace, lot « Qui voit quoi », lot 4a,
  23/10/2026), le modèle commun ci-dessous s'applique : le bloc « Suivi par ton
  professeur » AU-DESSUS du cadre, la flèche du cadre mène à Mon espace (pas de
  « ← Mon espace » en texte, pour ne pas doubler), la pastille « ● prénom » à
  la place du plein écran pendant la séance, le pied « Mon espace ». Sans
  code, rien ne change.

### Mention « Sans cookie ni traceur » : navigation oui, applis non

Décision de Gwenaël du 23/10/2026 : « tant que je suis dans ce qui ressemble à
l'accueil, on laisse ; dès que je rentre dans une appli, on enlève ».

- Seules chargent `assets/js/mention-confidentialite.js` : l'accueil, le
  catalogue (`outils/index.html`), `outils/toutes-les-ressources.html`, les
  trois pages légales, les pages d'entrée encore servies (Addition, Soustraction,
  Multiplication et Division posées, Chat, c'est toi le chat !, et la page des
  fiches du Moulin de Pythagore, remise le 24/10 — les 17 anciens
  index devenus des redirections le 23/10, PR #1047, n'ont ni pied ni mention)
  et, par exception voulue, les deux
  menus des Automatismes (`auto/index.html`, `automatismes-v2/index.html` : ils
  portaient l'ancien lien « Gérer mes cookies », la voir disparaître ferait
  croire que les cookies sont arrivés).
- Exception voulue sur l'accueil (`index.html`, décision de Gwenaël du
  04/09/2026, gardée le 23/10) : il charge le script (qui efface les anciens
  cookies de mesure) mais n'affiche que le lien « Confidentialité » de son pied
  d'une ligne, marqué `data-mathsgo-confidentialite`, sans la phrase.
- `automatismes-v2/menu.css` cache `.mg-mention-slot` : le menu écrit sa propre
  mention, la règle évite un doublon. Elle sert encore, ne pas la retirer.
- Une nouvelle appli, un nouveau jeu ou une nouvelle fiche à jouer ne charge PAS
  ce script et n'écrit pas « Sans cookie ni traceur ».
- `tests/mention-confidentialite.test.mjs` tient la liste exacte des pages
  autorisées et rougit si une appli affiche la mention.

### Pas de pied de page dans les applis

Décision de Gwenaël du 24/10/2026 (« Oui, tout enlever ») : les applis, les
jeux et les fiches à jouer n'ont plus de pied de page du tout, ni pour le
visiteur ni pour l'élève connecté par code.

- « Me contacter · Mentions légales · Confidentialité · Licence » restent sur
  l'accueil, le catalogue, `outils/toutes-les-ressources.html`, les pages
  légales et les pages d'entrée (les pages de navigation). L'élève trouve
  « Infos et confidentialité » sur sa page Mon espace (`suivi.mathsgo.re`).
- La carte des mondes et la page des livrets SPLAT!, très visitées, gardent
  pour le visiteur leur pied entier : crédits et « mathsgo.re · CC BY-NC-SA 4.0
  — libre d'être imprimé, partagé et adapté ». Solèy garde sa ligne de crédits
  et son bouton « D'où vient Solèy ? », sans les liens du site. L'élève à code
  n'a rien en bas, crédits compris. Aucun bouton « Je suis élève » dans le
  pied du visiteur : l'élève entre toujours par son espace sur le serveur,
  jamais par le site (décision de Gwenaël, 18/12/2026).
- Les fiches du Moulin de Pythagore (`moulin_pythagore_fiches.html`) sont une
  page du site (une liste de PDF), pas une appli : elles gardent leur pied.
- Flash Anzan : rien du tout, pas même le logo.
- Une nouvelle appli n'a pas de `<footer class="site-footer">`. Ne pas confondre
  avec la signature imprimée des fiches (« mathsgo.re · CC BY-NC-SA 4.0 »), qui
  reste : c'est la règle des documents.
- Pages hors catalogue (espace d'Axelle, Jacquie, baguette, 405, studio,
  fichiers de travail) : leur petite phrase en bas n'est pas le pied du site,
  on n'y touche pas.
- `tests/pieds-applis.test.mjs` tient la liste des pages et rougit si un pied
  revient.

## Applis suivies — modèle commun

Toute appli branchée sur le serveur de suivi (Défi tables, SPLAT!, Défi calcul,
puis les suivantes) suit ce modèle quand l'élève est connecté par son code.
Défi tables est la référence.

- En-tête commun (variante A, planches du 31/10/2026 ; remplace la barre fine
  au-dessus du cadre du 14/10/2026) : PLUS DE BARRE AU-DESSUS DU CADRE. Sur
  l'ACCUEIL de l'appli, dans le cadre blanc, en haut : la flèche ronde à gauche
  (vers Mon espace), le titre centré (petit sur-titre + grand titre : « Calcul
  mental / Défi tables », « Soroban / Anzan »), le plein écran rond à
  droite (pas au téléphone). Sous le titre, UNE petite ligne centrée :
  « ● Suivi · Rania · 405 · Se déconnecter » — puce verte #147447, prénom en
  gras couleur encre #143451, le reste gris #506b7d, « Se déconnecter »
  souligné (zone de toucher de 44 px), .86rem (.8rem au téléphone), sans fond.
  Le haut du cadre (titre et ligne) reste BLANC, avec un trait fin gris
  #e3ebf0 sous la ligne de suivi, jusqu'aux bords du cadre (planche 16 du
  31/10/2026, « tout blanc » : le bleu très pâle de la planche 5 est
  abandonné) — le bandeau d'Anzan aussi.
  Le mot « Suivi » reste (l'élève sait que son travail remonte au
  professeur) ; les états reprennent les textes du moteur, « Suivi par ton
  professeur » raccourci en « Suivi » : orange (#8a4c0a, puce #d9822b) quand
  rien n'est encore parti, gris sans puce (#3d4a5a) quand le code ne vaut plus
  rien ; un billet refusé dit « … · Mon espace ». La ligne ordinaire ne se
  coupe qu'aux « · » (prénom et classe insécables) ; les états longs passent à
  la ligne, « · Se déconnecter » toujours entier. C'est le MÊME élément `#suivi-repere` (son « Se déconnecter », la
  garde « C'est toujours toi ? ») qu'on déplace et qu'on restyle — jamais une
  copie. Les mêmes règles et valeurs dans toutes les applis (gardé par
  `tests/en-tete-commun.test.mjs`). Dans l'appli, ailleurs que sur l'accueil,
  la règle est la même partout : LE TITRE DE L'ÉCRAN D'ABORD, LA LIGNE DESSOUS
  (31/10/2026, planches 11 et 12, pour téléphone ET ordinateur — un seul
  modèle). Défi tables et Défi calcul rangent la barre (la ligne, et le plein
  écran à droite sur ordinateur) juste sous la barre « ← titre » de l'écran
  (Mon parcours, Les records, la table qu'on lit, la fiche, Comment ça
  marche ?) ou sous le fil de la séance, qui est alors le titre de l'écran de
  jeu : les étapes ①②③④ et le nom de l'activité, CENTRÉS (`placerEnTete`,
  liste `TETES_ECRAN`, `body.ligne-sous-titre`). LA FLÈCHE EST TOUJOURS EN
  HAUT À GAUCHE, sur la ligne du titre : pendant la séance, « ← Ma table »
  (« ← Accueil » dans Défi calcul) monte sur la ligne des étapes (ronde au
  téléphone), comme « ← Mon parcours ⋯ ». Sans titre (une série ou un
  résultat hors séance, « Tu as choisi »), la ligne reste en haut du cadre.
  Le trait fin gris passe sous la ligne. Anzan met la ligne sous le
  titre de Mon historique ; le retour
  au niveau parent reste un bouton en haut à gauche du CADRE BLANC (« ← Niveaux »
  dans Coffres magiques). Pas de logo en haut. La vue du professeur dans Défi
  tables (« Ma classe : le parcours de Léa », lecture seule) garde sa barre
  fine au-dessus du cadre.
- EXCEPTION ÉCRITE : SOLÈY (« version B », choisie par Gwenaël le 18/12/2026).
  Solèy n'a pas de cadre blanc : son accueil est un ciel sombre. La ligne
  « ● Suivi · Léa · 405 · Se déconnecter » y est la SECONDE ligne de la
  pastille des compteurs (`#hometot`), sous un trait fin `#ffffff22` : puce
  `#5fe3a1`, prénom blanc gras, le reste `#d9cff5`, « Se déconnecter »
  souligné (zone de toucher de 44 px), .86rem (.8rem au téléphone). La
  flèche ronde de 44 px est à GAUCHE de la pastille (fond `#1a1438`, bordure
  `#ffc94d55`, flèche `#ffe3c2`), vers `https://suivi.mathsgo.re/?retour=1`.
  C'est le MÊME élément `#suivi-repere` (mêmes morceaux, même bouton, même
  garde) ; seuls la place et les couleurs changent. Pas de titre ni de plein
  écran à ajouter : la pastille en tient lieu. Sur téléphone, « Suivi » ne
  se voit pas et la classe s'affiche entière ou pas du tout (24/12/2026).
  Dans l'écran de jeu, un simple point vert devant le sous-titre, le prénom
  entier au toucher, sans changer la barre ni réduire le plateau. Gardé par les tests « Solèy » de
  `tests/en-tete-commun.test.mjs` (ses valeurs à lui, pas celles des cinq
  applis à cadre blanc) et par `tests/soley-suivi-ecrans.cjs`. Détails du
  branchement : SOLEY.md §7. Seul de son espèce (étape 3, 18/12/2026) :
  Solèy peut être FERMÉ par le réglage d'ouverture de la classe (toujours /
  après une séance de Défi calcul / à la main), appliqué par le serveur
  (`soley_fermeture`, `lib/applis.php`). Fermé, la tuile de Mon espace est
  grisée, sans lien, avec sa phrase ; dans le jeu, une carte « Solèy est fermé
  pour l'instant. » et un seul lien, « ← Mon espace ». Aucune autre appli n'a
  ce réglage : ne pas le recopier sans décision. Depuis la relecture Codex
  de l'étape 2 (18/12/2026), « Se déconnecter » de Solèy passe par le
  circuit commun `https://mathsgo.re/?sortie=1`, et un code sans instant de
  dernier geste valide y pose la garde avant tout appel (SOLEY.md §7).
  Depuis la relecture Codex n°2 (18/12/2026) : sous un code ou un billet, la
  carte des mondes et les liens directs attendent que l'élève soit connu
  (« Chargement… ») ; une entrée refusée (lien expiré, code détaché, serveur
  muet) pose une carte qui BLOQUE, comme « fermé » ; Solèy peut
  se cocher dans « Le travail du jour » (24/12/2026, choix de Gwenaël : un
  niveau gagné ; `seance_du_jour` du catalogue), et son ouverture est un
  réglage de CLASSE seulement (`reglages_de_classe`). Ne pas recopier cette clé ailleurs sans décision.
- Écrans de jeu où la place manque (la séance d'Anzan, les étapes de SPLAT!, le
  mémo et le jeu de Coffres magiques) : la pastille « ● prénom » (avec le plein
  écran) suffit. On ne déplace pas une mise en page de jeu pour y loger la
  ligne ; « Se déconnecter » reste à une flèche, sur l'accueil de l'appli.
- Sans code, rien ne change (en-tête, fil d'Ariane du site). Seul l'habillage
  propre à une appli vaut pour tous (« Anzan adouci » du 31/10/2026 : bandeau
  blanc à trait fin gris, cases blanches à bordure fine, choix en bleu).
- Pas de pied (24/10/2026) : ni « logo + Mon espace », ni crédits, ni liens du
  site. Le retour vers Mon espace est la flèche du haut ; l'information sur la
  confidentialité est sur la page Mon espace. (Avant le 24/10 : le petit logo et
  « Mon espace » en bas.)
- L'ÉLÈVE CONNECTÉ NE RETOMBE JAMAIS SUR LE SITE (règle de Gwenaël du
  08/11/2026, après qu'une maman a dit que sa fille « sortait du suivi ») :
  quand il revient, c'est sur son menu à lui, Mon espace. Dans une appli
  suivie, ses jeux et ses films, aucun lien visible ne mène au site (logo,
  « ← Calcul mental », catalogue, licence, pied) ; la flèche, « Se
  déconnecter », « Non, ce n'est pas moi », un billet expiré ou un serveur
  muet mènent tous à Mon espace. Les pages de navigation du site (celles
  qui chargent `mention-confidentialite.js`) ET les carrefours (page des
  livrets SPLAT!, boîte à jeux courts) chargent
  `assets/js/eleve-retour-espace.js`, premier script du `<head>`, sans
  `defer` : un onglet qui garde le code d'un élève repart vers Mon espace sans
  montrer la page (un Retour de trop, un détour). Jamais dans une appli
  suivie ni dans une page qu'elle ouvre pour l'élève (les films), ni dans
  les pages courtes des QR des livrets (`splat/*/livret/`), qui envoient
  sur un jeu et n'ont aucun lien vers le site.
- « Se déconnecter » de Mon espace passe par `https://mathsgo.re/?sortie=1`,
  qui vide l'onglet côté site (tout le sessionStorage de mathsgo.re ; le
  localStorage, où les parcours sont rangés sous une empreinte, n'est pas
  touché) puis revient sur Mon espace avec `?oublier=1` — deux `replace`,
  aucune entrée en trop dans l'historique. Sans ce passage, le code des
  applis survivait et un Retour rouvrait l'appli au nom de l'élève
  précédent (poste partagé). Toute nouvelle façon de se déconnecter vide
  les DEUX domaines. Une appli suivie ressortie du cache arrière/avant sous
  un code se recharge avant tout autre traitement (SPLAT!, Défi tables,
  Défi calcul : un écouteur « pageshow » posé avant tous les autres).
  Gardé par `tests/eleve-retour-espace.test.mjs`. Une nouvelle appli suivie
  se vérifie élève connecté, au téléphone et à l'ordinateur, liens cachés
  compris.
- Ce que le site ne peut pas régler : le code vit dans la mémoire de
  l'ONGLET. Un onglet vierge (favori, historique, icône sur l'écran du
  téléphone) n'en a pas : l'appli s'ouvre en visiteur, les familles
  repartent toujours de suivi.mathsgo.re. Mais un onglet ouvert par un lien
  depuis l'onglet de l'élève peut en recevoir une copie, et fermer un
  onglet ne déconnecte pas les autres.
- « C'EST TOUJOURS TOI ? » PARTOUT OÙ L'ÉLÈVE EST CONNECTÉ (lot « code en
  cases », novembre 2026, constat F01 de l'audit GPT du 09/11) : les applis
  ET Mon espace posent la question après dix minutes sans geste (>= 10 min ;
  instant du dernier geste rangé dans la mémoire de l'onglet, un F5 ne le
  remet pas à zéro ; un code sans instant valide vaut « trop vieux »). Bon
  code comparé sur place ; « Non » ou trois erreurs = « Se déconnecter ».
  Pendant la question, RIEN NE PART : envoi groupé, relance, envoi de
  fermeture d'onglet, records, évaluation, billet de Mon espace, ouverture de
  fiche notée — le travail reste rangé et part après le bon code. Les gestes
  (pointerdown, touchstart, keydown, click, auxclick, en capture) sont retenus
  hors de la carte. Les liens de RETOUR d'une appli vers Mon espace (flèche,
  logo, « ← Mon espace ») portent `?retour=1` SOUS UN CODE ACTIF seulement
  (`adresseEspace()` des habillages, `RETOUR_ESPACE` de Défi tables / Défi
  calcul ; un billet refusé garde l'adresse nue) : Mon espace ne remet son
  compteur à zéro que si `?retour=1` + navigation « navigate » + page d'avant
  sur https://mathsgo.re. Jamais `?retour=1` ailleurs (accueil du site,
  `eleve-retour-espace.js`, fiches de cours). `direct.php` renvoie à Mon espace
  quand l'absence a duré. Le code se tape TOUJOURS en six cases, avec le module
  commun `assets/js/code-en-cases.js` (copie octet pour octet
  `_serveur/public/code-en-cases.js`, gardée par
  `tests/code-en-cases.test.mjs`) : une nouvelle appli suivie charge le module
  avant son habillage et ne dessine jamais son propre champ de code.
- Mémoire de l'appli (monde ouvert, table choisie…) : celle de l'élève, pas
  celle de l'appareil (clé portant l'empreinte du code, jamais le code en
  clair) ; si l'élève ferme tout, il retrouve tout fermé.
- Tuile dans Mon espace : rien tant qu'aucune réussite, puis une jauge et
  « N … sur M », comptés sur ce que la classe a d'ouvert.
- Réglage par classe (serveur pro, lot 5b, 30/10/2026) : dans Ma classe, EN
  HAUT DE L'ONGLET DE L'APPLI. Une ligne dit qui la voit (« ● Ouvert à toute
  la 405 · mondes 1, 2, 5 · en plus pour 1 élève », ou « ● Ouvert à quelques
  élèves · Rania ») et « Régler … » (propriétaire seulement ; un collègue lit
  la ligne) ouvre une fenêtre : la case « Ouvert à toute la classe », les
  réglages de l'appli pour la classe (déclarés dans `LISTES_PAR_ELEVE` de la
  page et dans `lib/applis.php`), puis ce qui est fermé à la classe, à ouvrir
  EN PLUS à quelques élèves (on ne retire jamais rien à un élève). La classe
  sans l'appli : sous chaque prénom coché, ses mondes (ses niveaux, ses
  opérations), à ouvrir ou fermer un par un (26/12/2026). Rien ne
  part avant « Enregistrer ». Tout ouvert par défaut. Plus de carte
  « Activités » dans ⚙ Réglages, plus de « Ce que voit… » dans Élèves.
  Toute écriture d'accès part avec « avant », l'état que la page croit rangé
  (`eleves.acces` : les ajouts de l'élève ; `classes.modifier` : la liste
  des applis et les réglages de l'appli réglée, correctif du 30/10/2026) :
  si un autre onglet a écrit entre-temps, le serveur refuse (409) avec l'état
  actuel au lieu d'écraser, et la page se remet dessus. La relecture qui suit
  un enregistrement est bornée comme l'écriture (15 s) ; sans relecture, la
  fenêtre se libère et dit que la vérification n'a pas pu se faire.
- Dans Ma classe, l'onglet d'une appli montre sa progression, sans aucun code
  d'élève : les codes ne s'écrivent que dans l'onglet « Élèves » (et sur les
  papiers imprimés), pour qu'une page projetée ne les montre jamais à la
  classe (lot « Ma classe : élèves », 18/10/2026 ; gardé par
  `tests/suivi-ma-classe-eleves.test.mjs`).
- Dans Ma classe, chaque appli a TOUJOURS son onglet (lot 5b) : son nom quand
  la classe l'a ; le nombre d'élèves en pastille quand quelques élèves
  seulement l'ont (« Anzan 1 ») ; grisé quand personne ne l'a, avec dedans la
  carte « … est fermé à la 306 » (« Choisir quelques élèves », « Ouvrir à
  toute la 306 »). Le menu « Défi tables ▾ » du téléphone recopie nom,
  pastille et gris. Dans l'onglet d'une appli que la classe n'a pas, seuls
  les élèves qui la voient (ou qui y ont déjà du travail) sont listés, sans
  carte de classe. Une nouvelle appli suivie : une entrée dans `APPLIS`, son
  onglet, et ses listes dans `LISTES_PAR_ELEVE` si elle se règle (gardé par
  `tests/suivi-serveur-pro-qui-voit-quoi.test.mjs`).
- Le moteur d'une appli suivie est COPIÉ octet pour octet dans
  `_serveur/public/prof/` (gardé par `tests/suivi-moteur-copie.test.mjs`) et
  c'est lui seul qui lit un parcours (`resumeProf`, `resumeTuile`) : la page
  prof et la tuile ne touchent jamais aux données. Défi calcul (lot 2b,
  31/10/2026) en a DEUX : `defi_calcul_core.js` (la carte, les noms, les
  erreurs connues) puis `defi_calcul_mon_parcours.js` ; le noyau se charge
  d'abord (`avant` dans `JAUGES` de l'espace élève, `chargerMoteurCalcul` de
  la page prof). Aucun calcul d'élève n'est enregistré : l'exemple d'une
  erreur est regénéré depuis la fiche du module (`exempleErreur`).
- Le cadre de l'appli tient entier dans l'écran avec le bloc de suivi, sur
  téléphone comme sur ordinateur.
- Sans code, rien ne change : en-tête et fil d'Ariane du site (et pas de pied,
  comme pour toutes les applis).

## L'appli Cours : le livret de cours (depuis le 08/11/2026)

- Le livret de cours de Gwenaël (une fiche par savoir-faire, « Je sais… »)
  est FABRIQUÉ HORS DU DÉPÔT, dans son dossier « Livret de cours\_moteur »
  (`python build.py site <dépôt>`). La commande écrit les pages du dossier
  `cours/` (une par fiche, `cours/<niveau>/<identifiant>.html`, plus
  l'Entraînement brevet et la version imprimable de chaque chapitre) et le
  catalogue du serveur `_serveur/public/lib/cours.json`. Ne pas modifier ces
  fichiers à la main : refaire la commande. Une page qui sort du livret est
  retirée du dossier par la même commande.
- Les pages ne sont PAS publiques au début (choix de Gwenaël) : aucune page
  du site ne les cite (catalogue, plan du site, annuaire, accueil), elles
  portent « noindex », le compteur de visites n'y est pas. On y arrive par
  l'espace élève de suivi.mathsgo.re (tuile « Mes cours », en haut). Un élève
  qui tape l'adresse d'une fiche fermée peut la lire : accepté (un cours sous
  licence libre, aucune donnée d'élève derrière).
- Une seule chose est enregistrée (lot « cours-ouvertures », 10/11/2026) :
  le JOUR de la dernière ouverture de chaque fiche (et de l'Entraînement
  brevet), par élève, table `cours_ouvertures` — ni nombre de fois, ni durée,
  ni heure, jamais le mot « lue ». C'est l'espace élève qui la note, quand
  l'élève touche la fiche dans « Mes cours » (`noterOuverture` → sendBeacon
  vers `api/cours.php` avec le CHEMIN de la page ; le serveur retrouve la
  fiche parmi celles que cet élève voit et prend son propre jour). Les pages
  `cours/` ne savent rien de l'élève et n'envoient rien : un visiteur sans
  code ne laisse rien, et le moteur du livret n'a pas à le savoir. Rien de
  ce que l'élève répond aux questions éclair, rien dans le stockage du
  navigateur. Dans Ma classe, l'onglet Cours montre « Ouverte le » sous
  chaque chapitre. Le bouton « ◀ Mes cours » (barre
  collée en haut de chaque page) ramène au chapitre d'où l'élève vient parce
  que l'adresse le dit (`#ch=3e-PYT`), pas parce que le téléphone l'a retenu.
- Le professeur règle, classe par classe, les chapitres ouverts (rien au
  départ), les fiches fermées et les fiches du nouveau programme ouvertes
  (fermées par défaut) : `classes.reglages.cours`, des identifiants du
  catalogue seulement (`lib/cours.php`). « Nouveau programme » = le champ `nouveau` du
  catalogue, posé par le moteur : en 3e, il est FAUX cette année (lot
  « cours-lot1-b26 », 13/11/2026 : SECONDE_3E du moteur, décision de Gwenaël
  du 12/11 — le nouveau programme de 3e est montré « tout pareil », rangé dans
  « Pour la seconde » et dans le chapitre « Préparer la seconde ») ; en 4e, il
  reste vrai pour les fiches du nouveau programme. Un statut qui CITE le
  nouveau programme (« programme 2020 (retiré du nouveau programme…) ») n'en
  fait pas une fiche nouvelle. Pas de progression (`api/parcours.php` ne
  connaît pas « cours »). Dans Ma classe, l'onglet Cours n'a pas de tableau
  de progression et n'entre pas dans La classe (`sansSuivi`) ; la fiche d'un
  élève montre seulement ses fiches ouvertes (lot « cours-appli-2 »).
- Des chapitres EN PLUS pour quelques élèves (lot « cours-appli-3 »,
  14/11/2026, choix de Gwenaël : « En plus pour quelques élèves », comme
  SPLAT! et Coffres). Dans « Régler les cours », sous les chapitres de la
  classe, une ligne par chapitre FERMÉ à la classe (« Choisir… ») et le
  raccourci « Tout le niveau 4e » ; la classe sans Cours : « Ou seulement
  pour quelques élèves », les mêmes lignes. Rangé dans `eleves.ajouts` :
  `{"cours": {"chapitres": ["4e-PUI"]}}`, des chapitres seulement (jamais
  `{}`, ni « sans » / « avec »), lus strictement. Ce que voit l'élève
  (`acces_de_l_eleve`, `cours_de_classe_et_ajout`) = les chapitres de sa
  classe (si elle a l'appli) ∪ les siens ; les fiches fermées et les fiches
  du nouveau programme ouvertes de la CLASSE valent aussi pour ses chapitres
  en plus (un ajout n'ouvre pas une fiche du nouveau programme). On ajoute,
  on ne retire jamais rien ; un ajout recouvert par la classe est gardé
  (D4). La ligne de l'onglet dit « · en plus pour N élèves » ; l'onglet
  Cours compte un élève sur les chapitres qu'il voit (« ouvert par N élèves
  sur M », M = ceux qui voient le chapitre), qui viennent d'`eleve.acces`.
- Gardé par `tests/cours-appli.test.mjs`, `tests/cours-appli-2.test.mjs`,
  `tests/cours-appli-3.test.mjs` et les tests « cours-appli » et
  « cours-ouvertures » de `_serveur/tests/lancer.php`. Ajouter un chapitre : le refaire avec le
  moteur, puis déposer par FTP `lib/cours.json` et `VERSION`.

## Fusion des données : modèle commun

Quand une appli suivie garde une LISTE d'événements (des séances, des parties),
ces événements arrivent de plusieurs appareils (téléphone, tablette du collège,
le serveur), parfois hors ligne, parfois d'une vieille copie. Le modèle est
celui d'Anzan (`outils/calcul_mental/flash_anzan_parcours.js`, lot 4a, quatre
relectures Codex) ; toute nouvelle appli qui garde une liste le suit.

- Chaque événement porte un **identifiant** tiré par la page au début (entier,
  au hasard, sous la borne des entiers du serveur) et un **ordre** : le plus
  grand ordre connu du parcours, plus un. L'identifiant dit « c'est le même
  événement » ; l'ordre dit « il vient après ».
- **Un seul ordre du temps** : l'ordre, puis l'identifiant (deux appareils hors
  ligne qui ont pris le même ordre). Jamais le jour (l'horloge d'un appareil
  peut mentir), jamais l'heure (on n'en garde pas), jamais le numéro.
- Les **numéros** (les clés « 1 », « 2 »… envoyées au serveur) ne sont que des
  places, refaites à chaque rangement : 1, 2, 3… dans l'ordre du temps. Les
  mêmes événements donnent toujours le même parcours, sur tous les appareils :
  rien à renvoyer quand rien n'a changé.
- **Fusion = union par identifiant** : deux vues du même événement → la plus
  avancée (le plus de travail fait, puis le meilleur score, puis le plus petit
  ordre, puis un choix fixe sur le texte : le même dans les deux sens). Jamais « une copie entière
  remplace l'autre ».
- Relecture GPT du 26/12/2026 (Anzan et Anzan × ÷ seulement, pour l'instant) :
  au moment d'écrire la case, on la RELIT et on la fusionne (`sauverCase` : un
  autre onglet a pu avancer) ; une mémoire pleine ne vide jamais un parcours
  connu (`caseRefusee`) ; deux séances différentes au même identifiant restent
  deux (`uneParSeance`) ; une séance récente par son ordre OU par son jour reste
  sous la borne (`lesPlusRecentes` : le seul endroit où le jour compte) ; une
  séance commencée avant une restauration du professeur s'arrête
  (`parcoursChange`) ; du travail jamais envoyé attend un an, pas 90 jours.
- La **borne** (les N derniers gardés) se prend APRÈS le tri dans l'ordre du
  temps ; un ordre arrivé à la borne des entiers fait d'abord resserrer les
  ordres 1, 2, 3… (sinon tout ce qui suit est jeté à l'entrée).
- Un événement en cours garde son identifiant, son ordre et son jour du début
  à la fin, même s'il sort du parcours entre deux notes (une fusion qui en
  apporte 500 pendant qu'il se joue) : il revient avec SON ordre.
- Avant de livrer, jouer soi-même : deux appareils, une vieille copie, la
  borne, une donnée abîmée, la fusion dans les deux sens, une réouverture qui
  ne doit rien renvoyer, et des identifiants qui ne montent pas dans le sens du
  temps.

## Anzan : les grades et leurs étapes (barème révisé, 22/11/2026)

- Un grade se gagne en réussissant ses **étapes**, dans l'ordre : 10 calculs
  par étape, 7 justes au Flash, 8 en Colonne. 79 étapes au Flash (40 grades,
  numéros 101 … 179 depuis « les marches du Flash » du 28/11/2026 ; 65 avant),
  66 en Colonne (10 kyu puis 10 dan, grades 41 … 60, numéros 201 … 266 depuis
  « les dan de la Colonne » du 26/12/2026 ; 26 avant). Du 10e kyu au 20e dan,
  la dernière étape d'un grade du Flash est toujours l'épreuve japonaise.
- La grille est dans `flash_anzan_core.js` (`LIGNES_FLASH`, `LIGNES_COLONNE`) ;
  `flash_anzan_parcours.js` en recopie le format (grade, chiffres, nombres,
  opérations) et `_serveur/public/prof/flash_anzan_parcours.js` est sa copie.
  `tests/flash-anzan-parcours-etapes.test.mjs` garde les trois d'accord.
- Le parcours garde le **rang** de la plus haute étape réussie (`etapeFlash`,
  `etapeColonne`), pas son numéro. Une fois en ligne, on n'insère donc plus
  d'étape au milieu d'une liste (tous les rangs gardés se décaleraient) : une
  étape nouvelle s'ajoute à la fin, ou le lot dit comment les rangs migrent.
  **Des élèves ont des grades depuis le 23/11/2026** : un test garde
  l'empreinte des 145 étapes en ligne (numéro, grade, rang, seuil, format) ;
  la changer, c'est d'abord écrire et tester la conversion des rangs.
  Un rang plus grand que la liste est ramené à sa dernière étape, jamais à 0.
- **Les marches du Flash (28/11/2026) ont inséré 14 étapes : le parcours est
  passé en VERSION 2.** Un parcours de version 1 (l'entier `version: 1`, que
  l'ancien moteur a toujours écrit ; rien d'autre) est converti à la lecture par
  `RANGS_VERSION_1` (ancien rang → nouveau, la table ne fait que monter ; le
  numéro d'une séance d'étape du Flash suit son rang) : une étape glissée avant
  une étape réussie compte comme réussie, rien d'autre ne change. Le serveur
  refuse la version 1 à l'écriture et à la lecture (`version_min`,
  `version_sans_declaration`, `version_max` de « flash-anzan » dans
  lib/applis.php ; la page dit sa version en lisant, Mon espace aussi), et sa
  réponse de lecture annonce `version_min` : sans cette annonce (serveur d'avant
  le FTP), la page n'envoie rien. **Le FTP passe toujours AVANT la publication
  du site.** La case locale de la version 2 a sa propre clé
  (`mathsgo-anzan-parcours_v2` — le trait bas la met hors du motif des mémoires
  de l'ancien flash_anzan_suivi.js) ; c'est la clé qui dit la version. L'ancienne
  (`mathsgo-anzan-parcours`), qu'un onglet resté sur l'ancien moteur peut encore
  écrire, est relue et fusionnée par `charger` et `sauver` (une époque plus haute
  y est ramenée), jamais retirée par eux ; `effacer` la retire et laisse, pour
  le visiteur, une case vide d'une époque plus haute. Chacun des trois fichiers
  refuse de se charger dans une page dont l'adresse dit un `?v=` d'avant
  20261128 (cache mixte).
- **Les dan de la Colonne (26/12/2026) : le parcours est en VERSION 3.** Même
  recette. Quatre étapes se sont ajoutées à la FIN de quatre kyu (6e, 5e, 3e,
  2e) et ont décalé les suivantes : `NUMEROS_VERSION_2` donne le nouveau numéro
  d'une étape jouée, `RANGS_VERSION_2` le nouveau rang d'un élève — un kyu déjà
  gagné le reste, son rang passe à la nouvelle dernière étape. Le Flash n'a pas
  bougé. Clé locale `mathsgo-anzan-parcours_v3` (celles des versions 1 et 2
  relues et fusionnées), `?v=` d'avant 20261226 refusé, `version_min` et
  `version_max` à 3. Preuves : `tests/flash-anzan-version-3.test.mjs`. Une
  prochaine insertion au milieu fera de même : une version 4, une table depuis
  la version 3, une clé locale de plus, un `?v=` minimal, et les bornes du
  serveur montées ensemble.
- **La feuille japonaise des dan** (`feuille: true`) est la dernière étape de
  chaque dan de la Colonne : 30 colonnes de 10 nombres (10 à 4 chiffres, 10 à 6,
  10 à 8, dans cet ordre) en 4 minutes. Elle se juge au score seul
  (`FEUILLE_JUSTES`, 10 au 1er dan … 29 au 10e), même si le chrono l'arrête :
  passer par `passageValable` et `verdictGrade(…, numero)`, jamais par
  « faits ≥ 10 ». Un passage n'a donc plus toujours 10 calculs : `etape.calculs`.
- **« Nombres très rapides »** : avant un Flash à plus de trois nombres par
  seconde (`CORE.tropRapide` ; grades du 9e au 20e dan et vitesse libre de
  0,3 s ou moins), la page prévient du risque d'épilepsie. Une fois par
  visite, rien n'est enregistré. Tout nouveau départ de série passe par
  `commencer`.
- Une séance d'étape porte son numéro dans le champ « temps » ; un passage a
  10 calculs (30 à la feuille des dan), « M'entraîner » 5 (la moitié du plan, corrigé après chaque
  calcul, jamais de chrono). Tout autre numéro ne se lit pas : l'ancienne
  grille (1 … 53, clés `gradeReussi` et `gradeColonne`) est ignorée sans erreur.
- **Le tirage** : chaque étape a un plan de profils (`PROFILS`). Un profil tire
  des nombres au hasard parmi tous ceux de sa largeur jusqu'au premier calcul
  qui convient ; il ne fabrique jamais un calcul. Six règles d'affichage
  seulement : jamais deux fois le même nombre de suite, jamais deux fois le
  même calcul dans un passage, jamais « 9 + 8 − 9 » à trois nombres, en
  Colonne chaque sous-total vaut au moins 1, et depuis le 23/11/2026 : avec
  des nombres d'un chiffre, jamais un nombre ajouté ET retranché dans le même
  calcul ; au plus « seuil − 1 » fois le même résultat dans un passage (6 au
  Flash, 7 en Colonne : répondre toujours pareil ne réussit jamais).
- Un Flash interrompu (onglet caché) reprend par `CORE.remplacerCalcul` : à
  une étape, un autre calcul **du même profil**, hors du passage ; la page ne
  tire jamais un calcul libre pendant une étape. Ce que le barème ne disait pas
  est écrit dans `_sources/anzan-bareme/PRECISIONS.md`. Les gestes
  viennent du modèle du barème (`_sources/anzan-bareme/soroban.py`, porté dans
  `gestes`).
- Toute étape nouvelle ou modifiée a sa **garantie écrite à part** dans
  `tests/flash-anzan-etapes.test.mjs` (`GARANTIES`, sans se servir de
  `PROFILS`) : le geste annoncé dans chaque calcul, rien de plus difficile.
  Un autre test dit ce qui ne doit pas avoir disparu (toutes les suites de
  signes que la garantie permet).
- En Colonne, une étape chronométrée a UN chrono pour ses dix calculs (la
  pastille), jamais de temps par calcul ; à zéro, le calcul en cours n'est pas
  compté. Chaque premier chrono reprend un tirage déjà réussi en temps libre.
- Tout texte d'étape montré à l'élève (fiche, liste, résumé) vient du moteur
  (`reglesEtape`, `texteEtape`, `texteEtapeCourt`, `texteGrade`) ; un nombre
  et son unité y sont insécables.
- Sur sa ligne de la liste, un grade à plusieurs étapes dit leur nombre
  (« · 3 étapes ») ; le grade en cours garde « Étape k sur n » (27/11/2026).
- **La visite du professeur** (`flash_anzan.html?visite=1`, 27/11/2026) :
  tous les grades et toutes les étapes ouverts, et RIEN d'enregistré — pas de
  suivi (`SUIVI` nul, aucun billet échangé), l'appareil ni lu ni écrit
  (`stockageAppareil()` rend une mémoire de la page). Toute lecture ou
  écriture nouvelle de l'appareil passe par `stockageAppareil()`, jamais par
  `window.localStorage` directement.

## Anzan × ÷ (26/12/2026)

`outils/calcul_mental/anzan_fois.html` : multiplications et divisions de tête, la
petite sœur d'Anzan (mêmes écrans, mêmes gestes, appli à part). Le moteur est
`anzan_fois_core.js`, le parcours `anzan_fois_parcours.js` (modèle commun de
fusion, pas encore branché au serveur de suivi), la page `anzan_fois.js` et
`anzan_fois.css`. Le barème et ses sources : `_sources/anzan-fois-bareme/PRECISIONS.md`.

- Le numéro d'une étape (grade × 100 + 10, 20, 30…) ne change jamais ; une étape
  ne s'ajoute qu'à la fin d'un grade.
- `?visite=1` ouvre tout et n'enregistre rien.
- **Le suivi** (`anzan-fois` au catalogue du serveur) : `_serveur/public/prof/anzan_fois_parcours.js` est la
  copie octet pour octet de `anzan_fois_parcours.js`. L'habillage (la ligne « ● Suivi », la pastille, la garde) est
  celui d'Anzan, `flash_anzan_suivi.js`, avec `PREFIXE_MEMOIRE` pour que chaque appli ne range que ses mémoires.
- Les deux Anzan se ressemblent exprès : un changement d'écran ou de geste dans l'une se reporte dans l'autre. Leurs
  icônes (`boulier-plus.webp`, `boulier-fois.webp`) se refont avec `_sources/anzan-icones/composer.py`.
- « Passer → » : seulement sur la feuille des dan, dans les deux applis. Le chiffre du décompte est centré d'après son
  encre (`centrerChiffre`), quelle que soit la police.

## Épreuves de soroban à imprimer (26/12/2026)

`outils/calcul_mental/epreuves_soroban.html` : les feuilles des kyu officiels, au soroban ou de tête, et leur
corrigé. Moteur `epreuves_soroban_core.js`, page `epreuves_soroban.js`, sources
`_sources/epreuves-soroban/PRECISIONS.md`. Un numéro de feuille donne toujours la même feuille : ne pas toucher au
tirage sans le vouloir. Rien n'est enregistré. On écrit « soroban », pas « boulier ».
On y vient aussi par un lien de l'écran « Les grades » des deux Anzan (`?depuis=anzan` ou `anzan-fois`) : la flèche
ramène alors à l'appli, jamais au site. Pas d'icône à part dans Mon espace (Gwenaël : « trois, c'est trop »).

## Titres pour Google (depuis le 25/12/2026)

- Toute nouvelle appli publiée reçoit dès sa création un titre et, si besoin,
  une description pour Google dans `scripts/lib/seo-textes.mjs`, puis
  `npm run seo:generer` ; sinon `tests/seo-publication.test.mjs` rougit.
- Le titre dit ce qu'un parent ou un enseignant tape (la notion, le matériel,
  la classe, « en ligne » ou « à imprimer »), en 65 caractères au plus. Jamais
  « gratuit » (choix de Gwenaël), jamais une promesse que l'outil ne tient pas.
- Ces textes ne changent rien à l'écran : le nom affiché reste celui du
  catalogue. Une page dont le script change `document.title` garde, en
  français, le titre écrit dans la page.

## Compteur de visites (depuis le 06/11/2026)

- Chaque page HTML du plan du site (`sitemap.xml`) charge
  `assets/js/compteur.js` par une ligne posée avant `</head>`. Après
  `npm run seo:generer` qui ajoute une page, lancer
  `node scripts/injecter-compteur.mjs --apply` ; sinon
  `tests/compteur-visites.test.mjs` rougit.
- Le compteur est écrit pour le site : ne pas le remplacer par le script de
  GoatCounter. Il n'envoie que le chemin (sans « ? » ni « # »), le site
  d'origine réduit à son nom, la largeur d'écran, et le nom d'une fiche PDF
  cliquée. Jamais le titre de la page, ni rien du stockage du navigateur.
- Aucun fichier de `_serveur/` ne le charge : le suivi de classe n'est pas
  compté.
- Toute nouvelle information envoyée se dit d'abord dans `confidentialite.html`
  (section « Hébergement, contact, audience »).
- L'auteur ne compte pas ses visites : `#ne-pas-me-compter` à la fin d'une
  adresse du site, une fois par appareil (`#me-compter` pour annuler).

## Automatismes V2

- **Périmètre immédiat : exclusivement le DNB.** La liste officielle des
  attendus de l'épreuve dit ce qui doit être couvert et quand cette première
  phase est complète. Elle ne fixe pas l'ordre de fabrication, qui relève de la
  carte de pilotage maths&go (D-013, D-014 et D-043).
- L'ancienne banque et la bêta sont des inventaires de notions, jamais des
  sources d'énoncés, de paramètres, de valeurs, de distracteurs ou de code.
- L'ancienne banque s'ouvre en **archive**, notion par notion et seulement au
  moment de traiter cette notion, pour y retrouver les apports de Gwenaël.
- Aucun élément ancien n'entre dans V2 sans provenance identifiée et validation
  explicite de Gwenaël — y compris un élément qu'il a écrit lui-même.
- Les noms `dnb_*`, l'arborescence des 43 modules et leurs identifiants restent
  historiques. V2 utilise des noms français issus du programme et de la
  taxonomie maths&go, sans correspondance un-à-un avec l'ancienne banque.
- Les identifiants canoniques V2 sont descriptifs et stables. Les codes courts
  `NC`, `AL`, `PF`, `GM`, `GE`, `DS` et `PI` sont seulement des alias humains de
  pilotage ; ni un ordre, ni un code DNB n'est déduit de leur numéro.
- La bêta est gelée, sauf correction critique distincte du chantier V2.
- Aucun contenu pédagogique réel n'est programmé avant validation de sa fiche
  par Gwenaël.
- Travailler module visible par module visible, puis micro-notion par
  micro-notion à l'intérieur du module lorsque son découpage l'exige.
- Réutiliser les fondations indépendantes validées ; ne pas refaire les objets
  visuels acquis sans raison établie.
- Tout calcul linéaire, notamment avec une puissance, passe par le rendu HTML
  commun ; les égalités successives utilisent son alignement testé et aucun
  SVG ne compose localement une puissance.
- Ne pas reconduire automatiquement l'interface, les couleurs ou l'organisation
  de la bêta.
- Ne pas introduire GeoGebra sans demande explicite.
- Les états d'avancement sont `a_faire`, `construit` et `valide`.
- Un contenu non `valide` ne doit jamais être exposé aux élèves.
